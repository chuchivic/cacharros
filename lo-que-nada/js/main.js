import { programa, textura, marco, media, por, perspectiva, orto, mira } from './gl.js';
import * as X from './sombras.js';
import { LADO, X0, Z0, altura, haz, relieve, lejania, laminas, CW, CH, eje } from './mundo.js';
import { humo, NB } from './humo.js';
import { HONDO, PIEL } from './piel.js';
import * as A from './animal.js';

// Prueba: el lomo, la estela y el salto, en bucle. Cómo encaja todo: README.md

const $ = q => document.querySelector(q), lienzo = $('#escena'), Q = new URLSearchParams(location.search), calma = matchMedia('(prefers-reduced-motion:reduce)').matches;
const corta = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), S = (a, b, x) => { x = corta((x - a) / (b - a)); return x * x * (3 - 2 * x); };
const no = t => { $('#no').textContent = t; $('#no').hidden = false; $('#frase').hidden = true; };
const g = lienzo.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' });
if (!g || !g.getExtension('EXT_color_buffer_float')) { no('Este navegador no puede dibujar la niebla. Prueba con uno más nuevo.'); throw new Error('sin WebGL2'); }
lienzo.addEventListener('webglcontextlost', e => { e.preventDefault(); location.reload(); });

/* ---------- programas ---------- */
const p = {}; for (const k of ['CIELO', 'RUIDO', 'MUEVE', 'PLANO', 'SUELO', 'MALLA', 'ARBOL', 'NIEBLA', 'COMPONE', 'VIVO', 'LUCES', 'REVELA']) p[k] = programa(g, ...X[k]);
p.HONDO = programa(g, ...HONDO); p.PIEL = programa(g, ...PIEL); p.negroSuelo = programa(g, X.SUELO[0], X.NEGRO); p.negroMalla = programa(g, X.MALLA[0], X.NEGRO); p.negroArbol = programa(g, X.ARBOL[0], X.NEGROARBOL);
const nada = g.createVertexArray(), tri = () => { g.bindVertexArray(nada); g.drawArrays(g.TRIANGLES, 0, 3); };
const va = (datos, partes, indices, por1 = 0) => { const v = g.createVertexArray(), b = g.createBuffer(); g.bindVertexArray(v); g.bindBuffer(g.ARRAY_BUFFER, b); g.bufferData(g.ARRAY_BUFFER, datos, g.DYNAMIC_DRAW); const paso = partes.reduce((a, c) => a + c) * 4; let o = 0; partes.forEach((n, i) => { g.enableVertexAttribArray(i); g.vertexAttribPointer(i, n, g.FLOAT, false, paso, o); g.vertexAttribDivisor(i, por1); o += n * 4; });
  if (indices) { g.bindBuffer(g.ELEMENT_ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ELEMENT_ARRAY_BUFFER, indices, g.STATIC_DRAW); } g.bindVertexArray(null); return { v, b, n: indices ? indices.length : datos.byteLength / paso }; };

/* ---------- lo que no cambia ---------- */
let semilla = +Q.get('semilla') || 1, m = haz(semilla), cam = m.cam;
const re = relieve(), le = lejania(cam), vSuelo = va(re.v, [3, 3], re.i), vLejos = va(le.v, [3, 3], le.i);
let vMalla, vCables, vArboles, tSuelo, vLuces;
const FM = [3, 3, 2, 3, 1];
function monta() {
  for (const v of [vMalla, vCables, vArboles]) if (v) { g.deleteBuffer(v.b); g.deleteVertexArray(v.v); } if (tSuelo) g.deleteTexture(tSuelo);
  vMalla = va(m.malla, FM); vCables = va(m.cables, FM); vArboles = va(m.arboles, [4, 2], null, 1);
  tSuelo = g.createTexture(); g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D, tSuelo); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA8, g.RGBA, g.UNSIGNED_BYTE, m.suelo); g.generateMipmap(g.TEXTURE_2D); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR_MIPMAP_LINEAR); const an = g.getExtension('EXT_texture_filter_anisotropic'); if (an) g.texParameterf(g.TEXTURE_2D, an.TEXTURE_MAX_ANISOTROPY_EXT, 8);
}
monta();
const tLam = textura(g, CW * 8, CH, g.RGBA8, g.RGBA, g.UNSIGNED_BYTE, { datos: laminas(), mip: true });
const NR = 80, tRuido = g.createTexture(); { g.bindTexture(g.TEXTURE_3D, tRuido); g.texStorage3D(g.TEXTURE_3D, 5, g.RGBA8, NR, NR, NR); for (const w of [g.TEXTURE_WRAP_S, g.TEXTURE_WRAP_T, g.TEXTURE_WRAP_R]) g.texParameteri(g.TEXTURE_3D, w, g.REPEAT); g.texParameteri(g.TEXTURE_3D, g.TEXTURE_MIN_FILTER, g.LINEAR_MIPMAP_LINEAR); g.texParameteri(g.TEXTURE_3D, g.TEXTURE_MAG_FILTER, g.LINEAR);
  const f = g.createFramebuffer(); g.bindFramebuffer(g.FRAMEBUFFER, f); g.viewport(0, 0, NR, NR); for (let z = 0; z < NR; z++) { g.framebufferTextureLayer(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, tRuido, 0, z); p.RUIDO.usa({ uZ: (z + .5) / NR }); tri(); } g.bindTexture(g.TEXTURE_3D, tRuido); g.generateMipmap(g.TEXTURE_3D); g.deleteFramebuffer(f); }
const CI = [256, 128], tCielo = media(g, ...CI), fCielo = marco(g, [tCielo]); g.bindTexture(g.TEXTURE_2D, tCielo); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, g.REPEAT);
const NS = 2048, tSombra = textura(g, NS, NS, g.DEPTH_COMPONENT24, g.DEPTH_COMPONENT, g.UNSIGNED_INT), fSombra = marco(g, [], tSombra); g.bindTexture(g.TEXTURE_2D, tSombra); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_COMPARE_MODE, g.COMPARE_REF_TO_TEXTURE);
// La niebla vista desde arriba
const N = 320, zD = new Float32Array(N * N * 4); for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) zD[(j * N + i) * 4] = altura(X0 + (i + .5) / N * LADO, Z0 + (j + .5) / N * LADO);
const tZ = textura(g, N, N, g.RGBA16F, g.RGBA, g.FLOAT, { datos: zD }), NIVEL = 39; const sim = [];
{ const d = new Float32Array(N * N * 4); for (let i = 0; i < N * N; i++) d[i * 4] = Math.max(0, NIVEL - zD[i * 4]); for (let i = 0; i < 2; i++) { const s = textura(g, N, N, g.RGBA16F, g.RGBA, g.FLOAT, { datos: d }), o = media(g, N, N); sim.push({ s, o, f: marco(g, [s, o]) }); g.clearBufferfv(g.COLOR, 1, [0, 0, 0, 1]); } }
const tM = media(g, N, N), tA = media(g, N, N), fPlano = marco(g, [tM, tA]);

const ma = A.malla((Q.has('q') ? +Q.get('q') < 2 : matchMedia('(pointer:coarse)').matches) ? .68 : 1), vAnimal = va(ma.v, [3, 3, 2, 1], ma.i), an = A.cuerpo(); an.al.set([-.3, -.3, .7, 0, -.3, -.3, .7, 0]);
const tPiel = g.createTexture(); { g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D, tPiel); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA8, g.RGBA, g.UNSIGNED_BYTE, A.dibujaPiel()); g.generateMipmap(g.TEXTURE_2D); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR_MIPMAP_LINEAR); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE); const x = g.getExtension('EXT_texture_filter_anisotropic'); if (x) g.texParameterf(g.TEXTURE_2D, x.TEXTURE_MAX_ANISOTROPY_EXT, 8); }
const NA = 1024, tSA = textura(g, NA, NA, g.DEPTH_COMPONENT24, g.DEPTH_COMPONENT, g.UNSIGNED_INT), fSA = marco(g, [], tSA); g.bindTexture(g.TEXTURE_2D, tSA); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_COMPARE_MODE, g.COMPARE_REF_TO_TEXTURE);

/* ---------- lo que depende del tamaño ---------- */
let W, H, B = null, nivel = Q.has('q') ? +Q.get('q') : matchMedia('(pointer:coarse)').matches ? 1 : 2;
const CAL = [[.30, 44, 1.1], [.38, 58, 1.5], [.5, 80, 1.6], [.62, 110, 2]];
function mide() {
  const [esc, , dpr] = CAL[nivel], w = lienzo.clientWidth || 1, h = lienzo.clientHeight || 1; let k = Math.min(devicePixelRatio || 1, dpr); k = Math.min(k, Math.sqrt((nivel > 1 ? 2.6e6 : 1.5e6) / (w * h)));
  W = Math.max(2, w * k | 0); H = Math.max(2, h * k | 0); lienzo.width = W; lienzo.height = H;
  if (B) { B.t.forEach(t => g.deleteTexture(t)); B.f.forEach(f => g.deleteFramebuffer(f)); B.r.forEach(r => g.deleteRenderbuffer(r)); }
  const a = textura(g, W, H, g.SRGB8_ALPHA8, g.RGBA, g.UNSIGNED_BYTE, { filtro: g.NEAREST }), b = textura(g, W, H, g.SRGB8_ALPHA8, g.RGBA, g.UNSIGNED_BYTE, { filtro: g.NEAREST }), z = textura(g, W, H, g.DEPTH_COMPONENT24, g.DEPTH_COMPONENT, g.UNSIGNED_INT, { filtro: g.NEAREST });
  const nw = Math.ceil(W * esc), nh = Math.ceil(H * esc), zv = [0, 1].map(() => textura(g, W, H, g.DEPTH_COMPONENT24, g.DEPTH_COMPONENT, g.UNSIGNED_INT, { filtro: g.NEAREST })), n1 = media(g, nw, nh), n2 = media(g, nw, nh), c = media(g, W, H, { mip: true }), ms = Math.min(4, g.getParameter(g.MAX_SAMPLES));
  const fm = g.createFramebuffer(), r = []; g.bindFramebuffer(g.FRAMEBUFFER, fm); [[g.SRGB8_ALPHA8, g.COLOR_ATTACHMENT0], [g.SRGB8_ALPHA8, g.COLOR_ATTACHMENT1], [g.DEPTH_COMPONENT24, g.DEPTH_ATTACHMENT]].forEach(([f, q]) => { const x = g.createRenderbuffer(); r.push(x); g.bindRenderbuffer(g.RENDERBUFFER, x); g.renderbufferStorageMultisample(g.RENDERBUFFER, ms, f, W, H); g.framebufferRenderbuffer(g.FRAMEBUFFER, q, g.RENDERBUFFER, x); }); g.drawBuffers([g.COLOR_ATTACHMENT0, g.COLOR_ATTACHMENT1]);
  B = { a, b, z, n: [n1, n2], c, nw, nh, t: [a, b, z, n1, n2, c, ...zv], r, fm, fg: marco(g, [a, b], z), fn: [marco(g, [n1]), marco(g, [n2])], fc: marco(g, [c]), zv, fz: marco(g, [], z), fzv: zv.map(q => marco(g, [], q)), k: 0 }; B.f = [fm, B.fg, ...B.fn, B.fc, B.fz, ...B.fzv]; vieja = true; olvida = 3;
}
let vieja = true, olvida = 3;

/* ---------- cámara ---------- */
const rumbo0 = Math.atan2(-46 - cam[0], cam[2] + 60); let ojo = null, zoom = 1, giro = 0, cabeceo = 0, VP, INV, V;
function inversa(P, v) { // de pantalla a mundo, sabiendo cómo están hechas las dos
  const a = 1 / P[0], b = 1 / P[5], c = P[10], d = P[14], o = new Float32Array(16), { r, u, d: f } = v; for (let i = 0; i < 3; i++) { o[i] = r[i] * a; o[4 + i] = u[i] * b; o[8 + i] = cam[i] / d; o[12 + i] = f[i] + cam[i] * c / d; } o[11] = 1 / d; o[15] = c / d; return o; }
const abre = () => (W / H > 1 ? 40 : 40 + 14 * S(1, .5, W / H)) * Math.PI / 180;
const direc = (a, b) => { const c = Math.cos(b); return [Math.sin(a) * c, Math.sin(b), -Math.cos(a) * c]; };
function encuadra() { const f = 2 * Math.atan(Math.tan(abre() / 2) / zoom); V = mira(cam, ojo ? ojo : direc(rumbo0 + giro, (W / H > 1 ? -.145 : -.16) + cabeceo)); const P = perspectiva(f, W / H, 3, 20000); VP = por(P, V.m); INV = inversa(P, V); V.f = f; }
const rayo = (x, y) => { const t = Math.tan(V.f / 2), a = (x / lienzo.clientWidth * 2 - 1) * t * W / H, b = (1 - y / lienzo.clientHeight * 2) * t, d = [0, 1, 2].map(i => V.d[i] + V.r[i] * a + V.u[i] * b), l = Math.hypot(...d); return d.map(q => q / l); };
const toca = (x, y) => { const d = rayo(x, y); for (let t = 20; t < 2600; t += 4 + t * .006) { const q = [cam[0] + d[0] * t, cam[1] + d[1] * t, cam[2] + d[2] * t]; if (q[1] < Math.max(nivelAhora - 4, altura(q[0], q[2]) + 1)) return [q[0], q[2], t]; } return null; };
function acerca(k, x, y) { const a = rayo(x, y); zoom = corta(zoom * k, 1, 6); encuadra(); const b = rayo(x, y); giro += Math.atan2(a[0], -a[2]) - Math.atan2(b[0], -b[2]); cabeceo += Math.asin(a[1]) - Math.asin(b[1]); limita(); }
function limita() { const m = .1 + .5 * (1 - 1 / zoom); giro = corta(giro, -m, m); cabeceo = corta(cabeceo, -m * .6, m * .35); vieja = true; olvida = 2; }

/* ---------- el sol ---------- */
let hora = Q.has('hora') ? +Q.get('hora') : .36, sol, cSol, amb, nivelAhora = NIVEL, espeso, expo, luces, LUZ, solPintado = null;
function atenua(y, d) { let o = [0, 0, 0]; const RT = 6360, RA = 6440, py = RT + y, b = py * d, L = -b + Math.sqrt(b * b - py * py + RA * RA), n = 40; for (let i = 0; i < n; i++) { const t = L * ((i + .5) / n) ** 2, dt = 2 * L * (i + .5) / n / n, h = Math.sqrt(py * py + t * t + 2 * py * t * d) - RT; o[0] += Math.exp(-h / 8) * dt; o[1] += Math.exp(-h / 1.3) * dt; o[2] += Math.max(0, 1 - Math.abs(h - 25) / 15) * dt; } return [[5.8, .65], [13.5, 1.88], [33.1, .085]].map(([r, z]) => Math.exp(-(r * o[0] + 6.8 * o[1] + z * o[2]) * 1e-3)); }
function astro() {
  const e = (-1.2 + 23 * Math.pow(hora, 1.25)) * Math.PI / 180, lado = Math.min(.36, Math.atan(Math.tan(abre() / 2) * W / H) * .62), a = rumbo0 + lado + .12 * hora, c = Math.cos(e); sol = [Math.sin(a) * c, Math.sin(e), -Math.cos(a) * c];
  const T = atenua(1, Math.max(.0, sol[1])), sale = S(-.022, .018, sol[1]); cSol = T.map(t => 20 * t * sale);
  const dia = S(-.05, .22, sol[1]); amb = [.36 + .74 * dia, .47 + .98 * dia, .70 + 1.30 * dia].map(q => q * .62); amb = amb.map((q, i) => q + cSol[i] * .035);
  const seva = 0;  espeso = window.nada?.limpio ? 0 : .052 * (1 - .72 * S(.70, 1, hora)); luces = 1 - S(.16, .42, hora);
  const l = v => .2126 * v[0] + .7152 * v[1] + .0722 * v[2]; expo = (.66 + .42 * seva) / Math.pow(l(amb) * .75 + l(cSol) * .075, .86);
}
function pintaCielo() { g.disable(g.DEPTH_TEST); g.bindFramebuffer(g.FRAMEBUFFER, fCielo); g.viewport(0, 0, ...CI); p.CIELO.usa({ uSol: sol }); tri(); }
function pintaSombra() {
  const s = [sol[0], Math.max(sol[1], .03), sol[2]], l = Math.hypot(...s), d = s.map(q => -q / l), o = [0, 45, -300], v = mira(o.map((q, i) => q - d[i] * 3000), d); LUZ = por(orto(880, 500, 10, 5200), v.m);
  g.bindFramebuffer(g.FRAMEBUFFER, fSombra); g.viewport(0, 0, NS, NS); g.enable(g.DEPTH_TEST); g.depthMask(true); g.clear(g.DEPTH_BUFFER_BIT); g.enable(g.POLYGON_OFFSET_FILL); g.polygonOffset(2, 3);
  p.negroSuelo.usa({ uVP: LUZ }); g.bindVertexArray(vSuelo.v); g.drawElements(g.TRIANGLES, vSuelo.n, g.UNSIGNED_INT, 0);
  p.negroMalla.usa({ uVP: LUZ }); g.bindVertexArray(vMalla.v); g.drawArrays(g.TRIANGLES, 0, vMalla.n);
  p.negroArbol.usa({ uVP: LUZ, uOjo: cam, uDir: s, uPlana: 1, uLam: tLam }); g.bindVertexArray(vArboles.v); g.drawArraysInstanced(g.TRIANGLE_STRIP, 0, 4, vArboles.n); g.disable(g.POLYGON_OFFSET_FILL);
}
function pintaValle() {
  g.bindFramebuffer(g.FRAMEBUFFER, B.fm); g.viewport(0, 0, W, H); g.enable(g.DEPTH_TEST); g.depthMask(true); g.clearColor(0, 0, 0, 0); g.clear(g.COLOR_BUFFER_BIT | g.DEPTH_BUFFER_BIT); const s = { uVP: VP, uSol: sol, uCam: cam, uSo: tSombra, uLuz: LUZ, uSuelo: tSuelo };
  p.MALLA.usa(s); g.bindVertexArray(vMalla.v); g.drawArrays(g.TRIANGLES, 0, vMalla.n); g.bindVertexArray(vCables.v); g.drawArrays(g.LINES, 0, vCables.n);
  p.SUELO.usa({ ...s, uLejos: 0 }); g.bindVertexArray(vSuelo.v); g.drawElements(g.TRIANGLES, vSuelo.n, g.UNSIGNED_INT, 0); p.SUELO.usa({ uLejos: 1 }); g.bindVertexArray(vLejos.v); g.drawElements(g.TRIANGLES, vLejos.n, g.UNSIGNED_INT, 0);
  g.enable(g.SAMPLE_ALPHA_TO_COVERAGE); p.ARBOL.usa({ ...s, uOjo: cam, uDir: sol, uPlana: 0, uLam: tLam }); g.bindVertexArray(vArboles.v); g.drawArraysInstanced(g.TRIANGLE_STRIP, 0, 4, vArboles.n); g.disable(g.SAMPLE_ALPHA_TO_COVERAGE);
  g.bindFramebuffer(g.READ_FRAMEBUFFER, B.fm); g.bindFramebuffer(g.DRAW_FRAMEBUFFER, B.fg);
  g.readBuffer(g.COLOR_ATTACHMENT0); g.drawBuffers([g.COLOR_ATTACHMENT0, g.NONE]); g.blitFramebuffer(0, 0, W, H, 0, 0, W, H, g.COLOR_BUFFER_BIT, g.NEAREST); g.readBuffer(g.COLOR_ATTACHMENT1); g.drawBuffers([g.NONE, g.COLOR_ATTACHMENT1]); g.blitFramebuffer(0, 0, W, H, 0, 0, W, H, g.COLOR_BUFFER_BIT, g.NEAREST); g.blitFramebuffer(0, 0, W, H, 0, 0, W, H, g.DEPTH_BUFFER_BIT, g.NEAREST);
}

/* ---------- lo que se mueve ---------- */
const vv = []; let nv = 0; const VB = new Float32Array(12 * 4000), vVivo = va(VB, FM); vLuces = va(new Float32Array(8 * 80), [4, 4], null, 1); const LB = new Float32Array(8 * 80); let nl = 0;
const cubo = (x, y, z, a, w, h, d, c, mat = 0, incl = 0) => { const s = Math.sin(a), k = Math.cos(a), P = (i, j, l) => { const X = i * w / 2, Y = j * h, Z = l * d / 2 + incl * j * h; return [x + X * k + Z * s, y + Y, z - X * s + Z * k]; }; for (const [q, n] of [[[[-1, 0, 1], [1, 0, 1], [1, 1, 1], [-1, 1, 1]], [0, 0, 1]], [[[1, 0, -1], [-1, 0, -1], [-1, 1, -1], [1, 1, -1]], [0, 0, -1]], [[[1, 0, 1], [1, 0, -1], [1, 1, -1], [1, 1, 1]], [1, 0, 0]], [[[-1, 0, -1], [-1, 0, 1], [-1, 1, 1], [-1, 1, -1]], [-1, 0, 0]], [[[-1, 1, 1], [1, 1, 1], [1, 1, -1], [-1, 1, -1]], [0, 1, 0]]]) { const v = q.map(e => P(...e)), m = [n[0] * k + n[2] * s, n[1], -n[0] * s + n[2] * k]; for (const i of [0, 1, 2, 0, 2, 3]) { VB.set([...v[i], ...m, 0, 0, ...c, mat], nv * 12); nv++; } } };
const foco = (x, y, z, r, c, i) => { if (nl < 80) LB.set([x, y, z, r, ...c, i], nl++ * 8); };
const va_por = (c, s) => { const i = corta(Math.floor(s), 0, c.length - 2), f = s - i, a = c[i], b = c[i + 1]; return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, Math.atan2(b[0] - a[0], b[1] - a[1])]; };
const coches = [{ s: 330, v: 1, c: [.45, .05, .04] }, { s: 40, v: -1, c: [.5, .52, .55] }, { s: 120, v: 1, c: [.09, .13, .22] }]; let paseo = 40, pv = 1;
function vive(dt, t) {
  nv = 0; nl = 0; const C = m.carretera, on = .15 + .85 * luces;
  for (const f of m.farolas) foco(f[0], f[1], f[2], 1.5, [1, .56, .22], luces * 5.5);
  for (const k of coches) { k.s += k.v * dt * 10 / 3; if (k.s < 1 || k.s > C.length - 3) { k.s = k.v > 0 ? 1 : C.length - 3; } const [x, z, a0] = va_por(C, k.s), a = a0 + (k.v < 0 ? Math.PI : 0), s = Math.sin(a), c = Math.cos(a), x1 = x - c * 1.6, z1 = z + s * 1.6, y = altura(x1, z1) + .25;
    cubo(x1, y + .1, z1, a, 1.75, .72, 4.2, k.c); cubo(x1 - s * .3, y + .8, z1 - c * .3, a, 1.5, .58, 2.1, [.05, .06, .07]); cubo(x1 - s * .3, y + 1.36, z1 - c * .3, a, 1.42, .06, 1.9, k.c); for (const i of [-1, 1]) for (const j of [-1.3, 1.3]) cubo(x1 + c * .8 * i + s * j, y - .22, z1 - s * .8 * i + c * j, a, .24, .62, .62, [.015, .015, .015]);
    const e = Math.hypot(cam[0] - x1, cam[2] - z1), mir = ((cam[0] - x1) * s + (cam[2] - z1) * c) / e; for (const i of [-.65, .65]) { if (mir > -.25) foco(x1 + s * 2.2 + c * i, y + .6, z1 + c * 2.2 - s * i, 1.0, [1, .92, .76], on * (1 + 9 * S(.3, 1, mir))); else foco(x1 - s * 2.2 + c * i, y + .7, z1 - c * 2.2 - s * i, .6, [1, .07, .03], on * 2.2); } foco(x1 + s * 8, y + .4, z1 + c * 8, 2.2, [1, .9, .7], on * .7); }
  // Alguien pasea al perro junto al río
  { const D = m.sendero; paseo += pv * dt * 1.25 / 3; if (paseo < 20 || paseo > D.length - 12) pv = -pv; const [x, z, a0] = va_por(D, paseo), a = a0 + (pv < 0 ? Math.PI : 0), y = altura(x, z), w = Math.sin(t * 5.6) * .42, s = Math.sin(a), c = Math.cos(a); for (const i of [-1, 1]) cubo(x + c * .11 * i + s * w * .35 * i, y, z - s * .11 * i + c * w * .35 * i, a, .17, .88, .2, [.04, .05, .09], 0, -w * .4 * i); cubo(x, y + .84, z, a, .46, .66, .28, [.62, .10, .05]); for (const i of [-1, 1]) cubo(x + c * .29 * i, y + .85, z - s * .29 * i, a, .13, .6, .15, [.55, .09, .05], 0, w * .3 * i); cubo(x, y + 1.52, z, a, .22, .26, .24, [.35, .22, .16]);
    const u = t * .45, px = x + s * (4 + 3 * Math.sin(u)) + c * 3.4 * Math.sin(u * 1.7), pz = z + c * (4 + 3 * Math.sin(u)) - s * 3.4 * Math.sin(u * 1.7), pa = a + 1.1 * Math.cos(u * 1.7), py = altura(px, pz), sa = Math.sin(pa), ca = Math.cos(pa), M = [.13, .075, .035]; cubo(px, py + .3 + .05 * Math.abs(Math.sin(t * 9)), pz, pa, .24, .28, .75, M); cubo(px + sa * .46, py + .5, pz + ca * .46, pa, .19, .22, .32, M); cubo(px - sa * .48, py + .5, pz - ca * .48, pa, .05, .3, .05, M, 0, -.3); for (const i of [-.25, .25]) for (const j of [-.08, .08]) cubo(px + sa * i + ca * j, py, pz + ca * i - sa * j, pa, .06, .34, .07, M); }
  // Grajos alrededor de la torre
  for (let i = 0; i < 11; i++) { const f = t * (.20 + .012 * (i % 5)) + i * 1.9 + Math.sin(i * 7), r = 17 + 11 * Math.sin(i * 3.1) + 6 * Math.sin(t * .13 + i), x = m.torre[0] + Math.cos(f) * r * 1.5, z = m.torre[2] + Math.sin(f) * r, y = m.torre[1] + 24 + 7 * Math.sin(i * 5.3) + 3 * Math.sin(t * .4 + i * 2), a = -f, s = Math.sin(a), c = Math.cos(a), al = Math.sin(t * 9 + i * 2.4) * (Math.sin(t * .7 + i * 1.3) > -.2 ? .75 : .12), K = [.012, .012, .015]; const q = [[0, 0, .34], [0, 0, -.42]], P = e => [x + e[0] * c + e[2] * s, y + e[1], z - e[0] * s + e[2] * c]; for (const l of [-1, 1]) for (const v of [q[0], q[1], [l * .85, al * .6, -.08]]) { VB.set([...P(v), 0, 1, 0, 0, 0, ...K, 7], nv * 12); nv++; } }
}


/* ---------- el animal: qué hace en cada momento ---------- */
// Primero pasa por delante, saca el lomo, resopla y se hunde enseñando la cola. Luego se calla. Y salta detrás del campanario.
const RUTA = A.camino([[112, 10, -470], [122, 12, -330], [126, 11, -210], [112, 15, -100], [80, 28, -14], [30, 40, 34], [-32, 45, 47], [-92, 33, 42], [-138, -1, 24], [-160, -44, 2], [-168, -110, -20], [-172, -200, -30], [-174, -330, -36], [-174, -480, -36]]);
const VEL = 17, D0 = RUTA.marca(3) - 10, SALTO = 29, CAE = SALTO + 9.1, FIN = 66, GR = 9.8;
const piezas = { A: new Float32Array(NB * 4), B: new Float32Array(NB * 4), VA: new Float32Array(NB * 4), VB: new Float32Array(NB * 4) }, Bi = new Float32Array(32), Bv = new Float32Array(32); let hum, reloj = Q.has('t') ? +Q.get('t') : 0, sitioCaja = null, moja = 0, tiembla = [0, 0], OLA = [0, 0, 0, 0], CHO = new Float32Array(8), SAL = [0, 0, 0, 0], DOMO = 0;
const vuelo = u => { const p = [-90 + 11.4 * u, 22 + (u < 0 ? 47 * u : 47 * u - GR * u * u / 2), -86 + 2.2 * u]; if (u > 8.9) { const w = u - 8.9, y = 22 + 47 * 8.9 - GR * 8.9 * 8.9 / 2; p[1] = y - 40 * w - 3 * w * w; p[0] -= 6 * w; } return p; };
function postura(t) {
  const pega = (k, v, r) => { for (let i = 0; i < 4; i++) an.al[k * 4 + i] += (v[i] - an.al[k * 4 + i]) * r; };
  if (t < SALTO - 4.1) { const s = Math.sin(t * .8); A.sigue(an, RUTA, D0 + VEL * t, t, { brio: .8, ladeo: -.14 * S(2, 8, t) }); an.al.set([-.34 + .12 * s, -.35, .75, .1, -.34 + .12 * s, -.35, .75, .1]); }
  else { const u = t - SALTO, w = Math.max(0, u), sal = S(-.4, 2.6, u), cae = S(5.8, 9.2, u);
    A.vuela(an, { p: vuelo(u), cabeceo: (69 - 8.8 * w) * Math.PI / 180, rumbo: .16, giro: -.25 - 2.15 * S(-.2, 8.4, u), arco: -.30 * S(-2, .6, u) + .95 * S(.6, 4, u) - .30 * cae, comba: .28 * S(.5, 3, u) - .2 * cae, retuerce: .75 * S(0, 2.4, u) * (1 - .6 * cae) });
    const a = [-.9 + 1.25 * sal + .28 * Math.sin(u * 1.1), -.55 + 1.0 * S(.8, 4.4, u) - .7 * cae, .95 - .75 * sal + .2 * cae, .25 * sal], b = [-1.0 + 1.05 * S(.3, 3.4, u) + .2 * Math.sin(u * 1.0 + 1), -.6 + .9 * S(1.4, 5, u) - .5 * cae, 1.0 - .6 * S(.3, 3.4, u) + .1 * cae, .2 * sal]; an.al.set([...a, ...b]); an.cola = .22 * Math.cos(u * 1.3) - .12; }
  return an; }
function piezasDe(o, X, Y) { const g = A.bultos(o); g.forEach((q, i) => { X.set(q.slice(0, 4), i * 4); Y.set(q.slice(4), i * 4); }); for (let i = g.length; i < NB; i++) { X.set([0, -900, 0, .1], i * 4); Y.set([0, -900, 0, .1], i * 4); } }
const xA = new Float32Array(NB * 4), xB = new Float32Array(NB * 4), OCHO = [1, 3, 5, 7, 9, 11, 12, 13];
function guion(dt) { // avanza el reloj y prepara todo lo que la niebla tiene que notar
  const t0 = reloj; reloj += dt; if (reloj > FIN) { reloj -= FIN; } const t = reloj;
  postura(t - dt); piezasDe(an, xA, xB); postura(t); piezasDe(an, piezas.A, piezas.B); for (let i = 0; i < NB * 4; i++) if (i % 4 < 3) { piezas.VA[i] = corta((piezas.A[i] - xA[i]) / dt, -60, 60); piezas.VB[i] = corta((piezas.B[i] - xB[i]) / dt, -60, 60); }
  DOMO = t > SALTO - 3.4 && t < SALTO - .3 ? S(SALTO - 3.4, SALTO - .8, t) : 0;
  for (let i = 0; i < 8; i++) { const j = OCHO[i] * 4, y = piezas.A[j + 1] + piezas.A[j + 3] * .5, k = S(NIVEL - 34, NIVEL - 8, y) * S(NIVEL + 24, NIVEL + 6, y); Bi.set([piezas.A[j], piezas.A[j + 2], k, piezas.A[j + 3] + 9], i * 4); Bv.set([piezas.VA[j], piezas.VA[j + 2], 0, 0], i * 4); }
  if (DOMO) { const v = vuelo(-.3); Bi.set([v[0] + 12, v[2], DOMO * 1.7, 34], 0); Bv.fill(0, 0, 4); }
  const f = vuelo(9.1), u = t - CAE; SAL = u > -.25 && u < 1.2 ? [f[0] + 4, f[2], 12 + 34 * S(-.25, 1.2, u), .95 * S(1.2, .5, u)] : t > SALTO - .9 && t < SALTO + .5 ? [-82, -84, 9 + 8 * S(-.9, .5, t - SALTO), .55 * S(.5, -.2, t - SALTO)] : [0, 0, 0, 0];
  OLA = u > .2 && t < 62 ? [f[0], f[2], 18 + 60 * (u - .2) - .6 * Math.max(0, u - 2) ** 2, S(.2, .7, u) * S(61, 54, t)] : [0, 0, 0, 0]; if (OLA[3]) OLA[2] = Math.min(900, Math.max(OLA[2], u > 12 ? 900 : 0));
  CHO.fill(0); { const so = t - 10.3; if (so > 0 && so < 1.5) { for (const l of [0, 1]) CHO.set([...A.punto(an, .165 * A.L, .058 * A.L, l ? .7 : -.7), S(1.5, .7, so)], l * 4); } }
  const te = u > 0 ? Math.exp(-u * 1.1) * .0075 : t > SALTO - 1 && t < SALTO + 2 ? .0012 : 0; tiembla = calma ? [0, 0] : [te * Math.sin(u * 31) * .6, te * Math.sin(u * 37 + 1)];
  // La caja va con él; entre una escena y otra se apaga, se muda y se enciende
  const medio = A.punto(an, .46 * A.L, 0, 0); let c; if (t < 24.8) { c = t < 16 ? [medio[0], 0, medio[2]] : null; } else c = [-34, 0, -78]; if (c) { if (!sitioCaja || Math.hypot(c[0] - sitioCaja[0], c[2] - sitioCaja[2]) > 90) hum.limpia(); sitioCaja = c; }
  hum.peso = S(0, 1.2, t) * S(24.7, 23.4, t) + S(24.9, 25.9, t) * S(53, 51, t); moja = t < SALTO ? 1 : 1 - .45 * S(1, 7, t - SALTO); }
function pintaSombraAnimal() { const c = A.punto(an, .47 * A.L, 0, 0), l = Math.hypot(...sol), d = sol.map(q => -q / l), v = mira(c.map((q, i) => q - d[i] * 400), d); LUZA = por(orto(94, 94, 10, 800), v.m); g.bindFramebuffer(g.FRAMEBUFFER, fSA); g.viewport(0, 0, NA, NA); g.enable(g.DEPTH_TEST); g.depthMask(true); g.clear(g.DEPTH_BUFFER_BIT); g.enable(g.POLYGON_OFFSET_FILL); g.polygonOffset(1.5, 2); p.HONDO.usa({ ...post(), uVP: LUZA }); g.bindVertexArray(vAnimal.v); g.drawElements(g.TRIANGLES, vAnimal.n, g.UNSIGNED_INT, 0); g.disable(g.POLYGON_OFFSET_FILL); }
let LUZA; const post = () => ({ uP: an.P, uU: an.U, uLa: an.R, uAl: an.al, uCola: an.cola });

/* ---------- el dedo ---------- */
const dedos = new Map(); let trazo = null, usado = 0, soplo = 0, pellizco = 0, arrastra = null;
const ancla = e => { const r = lienzo.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
const radio = t => corta(t * V.f * Math.sqrt(zoom) * (lienzo.clientHeight < 500 ? .2 : W > H ? .175 : .125), 12, 130);
lienzo.addEventListener('pointerdown', e => { try { lienzo.setPointerCapture(e.pointerId); } catch { } const q = ancla(e); if (e.button === 2) { arrastra = q; return; } dedos.set(e.pointerId, q); if (dedos.size === 1) trazo = { a: toca(...q), b: null, v: [0, 0], q }; else { trazo = null; pellizco = 0; } });
lienzo.addEventListener('pointermove', e => { const q = ancla(e); if (arrastra) { const k = V.f / lienzo.clientHeight; giro -= (q[0] - arrastra[0]) * k; cabeceo += (q[1] - arrastra[1]) * k; arrastra = q; limita(); return; } if (!dedos.has(e.pointerId)) return; dedos.set(e.pointerId, q);
  if (dedos.size === 2) { const [a, b] = [...dedos.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]), c = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; if (pellizco) { const k = V.f / lienzo.clientHeight; giro -= (c[0] - pellizco.c[0]) * k; cabeceo += (c[1] - pellizco.c[1]) * k; acerca(d / pellizco.d, ...c); } pellizco = { d, c }; } else if (trazo) trazo.q = q; });
const suelta = e => { dedos.delete(e.pointerId); arrastra = null; pellizco = 0; if (!dedos.size) trazo = null; }; for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) lienzo.addEventListener(t, suelta);
lienzo.addEventListener('contextmenu', e => e.preventDefault());
lienzo.addEventListener('wheel', e => { e.preventDefault(); acerca(Math.exp(-corta(e.deltaY * (e.deltaMode ? 16 : 1), -120, 120) * .0022), ...ancla(e)); }, { passive: false });

/* ---------- cada cuadro ---------- */
let cual = 0, tiempo = 0, cuadro = 0; const VIENTO = [1.05, -.53];
function mueve(dt, llena) {
  let T = [0, 0, 0, 0], D = [0, 0, 0, 1];
  if (trazo) { const b = toca(...trazo.q), a = trazo.a; if (b) { const c = a && Math.hypot(a[0] - b[0], a[1] - b[1]) < 500 ? a : b, v = [(b[0] - c[0]) / dt, (b[1] - c[1]) / dt], l = Math.hypot(...v), k = l > 60 ? 60 / l : 1; for (const i of [0, 1]) trazo.v[i] += (v[i] * k - trazo.v[i]) * Math.min(1, dt * 14); T = [c[0], c[1], b[0], b[1]]; D = [...trazo.v, 1, radio(b[2])]; } trazo.a = b; }
  if (!llena) guion(dt);
  const s = sim[cual], o = sim[1 - cual], c = { uZ: tZ, dt, uNivel: nivelAhora, uT: tiempo, uTrazo: T, uDedo: D, uViento: VIENTO }; g.disable(g.DEPTH_TEST); g.bindFramebuffer(g.FRAMEBUFFER, o.f); g.viewport(0, 0, N, N); p.MUEVE.usa({ ...c, uS: s.s, uD: s.o, uN: N, uAnsia: llena ? 3 : reloj > 54 ? .5 : .06, uBi: Bi, uBv: Bv, uOla: OLA }); tri(); cual = 1 - cual;
  g.bindFramebuffer(g.FRAMEBUFFER, fPlano); p.PLANO.usa({ uS: sim[cual].s, uD: sim[cual].o, uZ: tZ, uSol: sol, uNivel: nivelAhora }); tri();
  if (!llena && sitioCaja) hum.paso(dt, sitioCaja, piezas, { ...c, uM: tM, uA: tA, uR: tRuido, uSal: SAL, uCho: CHO, uPrisa: DOMO ? 1.3 : OLA[3] ? 1.1 : .22 });
}
function pinta(dt) {
  cuadro++; astro(); encuadra(); const mov = solPintado ? Math.hypot(sol[0] - solPintado[0], sol[1] - solPintado[1], sol[2] - solPintado[2]) : 1;
  if (mov > .0014) { solPintado = sol; pintaCielo(); pintaSombra(); vieja = true; } if (vieja) { pintaValle(); vieja = false; }
  pintaSombraAnimal();
  // El valle ya está pintado: se copia su fondo y encima va el animal
  const k = B.k = 1 - B.k, zv = B.zv[k]; g.bindFramebuffer(g.READ_FRAMEBUFFER, B.fz); g.bindFramebuffer(g.DRAW_FRAMEBUFFER, B.fzv[k]); g.blitFramebuffer(0, 0, W, H, 0, 0, W, H, g.DEPTH_BUFFER_BIT, g.NEAREST);
  g.bindFramebuffer(g.FRAMEBUFFER, B.fzv[k]); g.viewport(0, 0, W, H); g.enable(g.DEPTH_TEST); g.depthMask(true); p.HONDO.usa({ ...post(), uVP: VP }); g.bindVertexArray(vAnimal.v); g.drawElements(g.TRIANGLES, vAnimal.n, g.UNSIGNED_INT, 0);
  g.disable(g.DEPTH_TEST); g.disable(g.BLEND);
  const G = { uSol: sol, uCSol: cSol, uAmb: amb, uCam: cam, uCielo: tCielo, uNivel: nivelAhora, uEspeso: espeso, uM: tM, uA: tA, uZb: zv, uInv: INV, uT: tiempo, uVP: VP, uSo: tSombra, uLuz: LUZ, uSA: tSA, uLuzA: LUZA, uR: tRuido };
  const alto = hum.peso > 0 && reloj > SALTO - 1.5 && reloj < CAE + 9;
  g.bindFramebuffer(g.FRAMEBUFFER, B.fn[k]); g.viewport(0, 0, B.nw, B.nh); p.NIEBLA.usa({ ...G, ...hum.u(), uAntes: B.n[1 - k], uZa: B.zv[1 - k], uTapa: alto ? 128 : nivelAhora + 48, uCuadro: cuadro, uMemoria: olvida > 0 ? (olvida--, 0) : Math.exp(-dt * 16), uPasos: CAL[nivel][1] + (alto ? 24 : 0), uViento: VIENTO }); tri();
  g.bindFramebuffer(g.FRAMEBUFFER, B.fc); g.viewport(0, 0, W, H); const R = { ...G, uN: B.n[k], uTN: [B.nw, B.nh], uRes: [W, H] }; p.COMPONE.usa({ ...R, u0: B.a, u1: B.b, uNoche: .12 + .88 * luces }); tri();
  p.PIEL.usa({ ...R, ...post(), uPi: tPiel, uMoja: moja }); g.bindVertexArray(vAnimal.v); g.drawElements(g.TRIANGLES, vAnimal.n, g.UNSIGNED_INT, 0);
  vive(dt, tiempo); g.bindBuffer(g.ARRAY_BUFFER, vVivo.b); g.bufferSubData(g.ARRAY_BUFFER, 0, VB, 0, nv * 12); p.VIVO.usa(R); g.bindVertexArray(vVivo.v); g.drawArrays(g.TRIANGLES, 0, nv);
  if (nl) { g.bindBuffer(g.ARRAY_BUFFER, vLuces.b); g.bufferSubData(g.ARRAY_BUFFER, 0, LB, 0, nl * 8); g.enable(g.BLEND); g.blendFunc(g.ONE, g.ONE); p.LUCES.usa({ ...R, uEsc: 1 / Math.tan(V.f / 2) }); g.bindVertexArray(vLuces.v); g.drawArraysInstanced(g.TRIANGLE_STRIP, 0, 4, nl); g.disable(g.BLEND); }
  g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D, B.c); g.generateMipmap(g.TEXTURE_2D); g.bindFramebuffer(g.FRAMEBUFFER, null); g.viewport(0, 0, W, H); p.REVELA.usa({ uC: B.c, uExp: expo, uT: tiempo, uTiembla: tiembla }); tri();
}
let antes = 0, lentos = 0, cuenta = 0, suma = 0; const ver = document.body.appendChild(Object.assign(document.createElement('div'), { id: 'fps' }));
function cuadra(t) {
  requestAnimationFrame(cuadra); if (Q.has('para')) return; const real = (t - antes) / 1000; antes = t; if (real > .5) return; const dt = Math.min(1 / 20, Math.max(1 / 144, real)); tiempo += dt;
  suma += real; if (++cuenta === 45) { const f = 45 / suma; ver.textContent = `${Math.round(f)} fps · calidad ${nivel} · ${W}×${H}`; (window.nada.fps ||= []).push([+reloj.toFixed(1), +f.toFixed(1), nivel]); if (!Q.has('q') && f < 34 && nivel > 0 && ++lentos > 1) { nivel--; lentos = 0; mide(); hum.baja(nivel); } cuenta = suma = 0; }
  soplo *= Math.exp(-dt * 3); mueve(dt); pinta(dt);
}
addEventListener('resize', mide); mide(); astro(); encuadra(); hum = humo(g, nivel, tri); for (let i = 0; i < 60; i++) mueve(1 / 30, true);
// Para las pruebas: nada.foto([t1, t2, …]) avanza a pasos de 1/30 y devuelve una imagen de cada instante
window.nada = { zoom(z, a = 0, b = 0) { zoom = z; giro = a; cabeceo = b; vieja = true; }, trazo: null,
  // el animal solo, sin niebla, desde cualquier sitio
  ver(t, desde, hacia, z = 1) { this.limpio = true; reloj = t; postura(t); sitioCaja = null; hum.peso = 0; for (let i = 0; i < 3; i++) cam[i] = desde[i]; const d = hacia.map((q, i) => q - desde[i]), l = Math.hypot(...d); ojo = d.map(q => q / l); zoom = z; vieja = true; for (let i = 0; i < 4; i++) pinta(1 / 60); return lienzo.toDataURL('image/jpeg', .92); },
  foto(ts, desde = 0) { reloj = desde; sitioCaja = null; const o = []; for (const t of ts) { while (reloj < t - 1e-6) { tiempo += 1 / 30; if (this.trazo) { const q = this.trazo(reloj); if (q) { trazo ??= { a: null, v: [0, 0] }; trazo.q = q; } else trazo = null; } mueve(1 / 30); } olvida = 1; for (let i = 0; i < 8; i++) pinta(1 / 60); o.push(lienzo.toDataURL('image/jpeg', .92)); } const e = g.getError(); if (e) console.log('error GL', e); return o; } };
document.body.classList.add('lista'); requestAnimationFrame(t => { antes = t; requestAnimationFrame(cuadra); });
