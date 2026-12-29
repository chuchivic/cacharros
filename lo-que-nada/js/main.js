import { programa, textura, marco, media, por, perspectiva, orto, mira } from './gl.js';
import * as X from './sombras.js';
import { LADO, X0, Z0, altura, haz, relieve, lejania, laminas, CW, CH, eje } from './mundo.js';
import { humo } from './humo.js';
import { guion, NIVEL } from './guion.js';
import { chorro } from './chorro.js';
import { sonido } from './sonido.js';
import { HONDO, PIEL } from './piel.js';
import * as A from './animal.js';

// Orden de cada cuadro, cámara, sol, dedo y botones. Qué hace el animal: guion.js. Cómo encaja todo: README.md

const $ = q => document.querySelector(q), lienzo = $('#escena'), Q = new URLSearchParams(location.search), calma = matchMedia('(prefers-reduced-motion:reduce)').matches;
const corta = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), S = (a, b, x) => { x = corta((x - a) / (b - a)); return x * x * (3 - 2 * x); };
const no = t => { $('#no').textContent = t; $('#no').hidden = false; $('#frase').hidden = true; };
const g = lienzo.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' });
if (!g || !g.getExtension('EXT_color_buffer_float')) { no('Este navegador no puede dibujar la niebla. Prueba con uno más nuevo.'); throw new Error('sin WebGL2'); }
lienzo.addEventListener('webglcontextlost', e => { e.preventDefault(); location.reload(); });

/* ---------- programas ---------- */
const p = {}; for (const k of ['CIELO', 'RUIDO', 'MUEVE', 'PLANO', 'SUELO', 'MALLA', 'ARBOL', 'NIEBLA', 'COMPONE', 'VIVO', 'LUCES', 'LIMPIA', 'BRILLO', 'REVELA']) p[k] = programa(g, ...X[k]);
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
const N = 320, zD = new Float32Array(N * N * 4), seca = new Float32Array(N * N * 4); for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) zD[(j * N + i) * 4] = altura(X0 + (i + .5) / N * LADO, Z0 + (j + .5) / N * LADO);
const tZ = textura(g, N, N, g.RGBA16F, g.RGBA, g.FLOAT, { datos: zD }), sim = [];
{ const d = seca; for (let i = 0; i < N * N; i++) d[i * 4] = Math.max(0, NIVEL - zD[i * 4]); for (let i = 0; i < 2; i++) { const s = textura(g, N, N, g.RGBA16F, g.RGBA, g.FLOAT, { datos: d }), o = media(g, N, N); sim.push({ s, o, f: marco(g, [s, o]) }); g.clearBufferfv(g.COLOR, 1, [0, 0, 0, 1]); } }
const tM = media(g, N, N), tA = media(g, N, N), fPlano = marco(g, [tM, tA]);

const ma = A.malla((Q.has('q') ? +Q.get('q') < 2 : matchMedia('(pointer:coarse)').matches) ? .68 : 1), vAnimal = va(ma.v, [3, 3, 2, 1], ma.i);
const tPiel = g.createTexture(); { g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D, tPiel); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA8, g.RGBA, g.UNSIGNED_BYTE, A.dibujaPiel()); g.generateMipmap(g.TEXTURE_2D); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR_MIPMAP_LINEAR); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE); const x = g.getExtension('EXT_texture_filter_anisotropic'); if (x) g.texParameterf(g.TEXTURE_2D, x.TEXTURE_MAX_ANISOTROPY_EXT, 8); }
const NA = 1024, tSA = textura(g, NA, NA, g.DEPTH_COMPONENT24, g.DEPTH_COMPONENT, g.UNSIGNED_INT), fSA = marco(g, [], tSA); g.bindTexture(g.TEXTURE_2D, tSA); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_COMPARE_MODE, g.COMPARE_REF_TO_TEXTURE);

/* ---------- lo que depende del tamaño ---------- */
let W, H, B = null, nivel = Q.has('q') ? +Q.get('q') : matchMedia('(pointer:coarse)').matches ? 1 : 2;
const CAL = [[.30, 42, 1], [.38, 58, 1.5], [.5, 80, 1.6], [.62, 110, 2]];
function mide() {
  const [esc, , dpr] = CAL[nivel], w = lienzo.clientWidth || 1, h = lienzo.clientHeight || 1; let k = Math.min(devicePixelRatio || 1, dpr); k = Math.min(k, Math.sqrt((nivel > 1 ? 2.6e6 : 1.5e6) / (w * h)));
  W = Math.max(2, w * k | 0); H = Math.max(2, h * k | 0); lienzo.width = W; lienzo.height = H;
  if (B) { B.t.forEach(t => g.deleteTexture(t)); B.f.forEach(f => g.deleteFramebuffer(f)); B.r.forEach(r => g.deleteRenderbuffer(r)); }
  const a = textura(g, W, H, g.SRGB8_ALPHA8, g.RGBA, g.UNSIGNED_BYTE, { filtro: g.NEAREST }), b = textura(g, W, H, g.SRGB8_ALPHA8, g.RGBA, g.UNSIGNED_BYTE, { filtro: g.NEAREST }), z = textura(g, W, H, g.DEPTH_COMPONENT24, g.DEPTH_COMPONENT, g.UNSIGNED_INT, { filtro: g.NEAREST });
  const nw = Math.ceil(W * esc), nh = Math.ceil(H * esc), [zp, ...zv] = [0, 1, 2].map(() => textura(g, W, H, g.DEPTH_COMPONENT24, g.DEPTH_COMPONENT, g.UNSIGNED_INT, { filtro: g.NEAREST })), n1 = media(g, nw, nh), n2 = media(g, nw, nh), nl = media(g, nw, nh), bw = Math.ceil(W / 8), bh = Math.ceil(H / 8), br = media(g, bw, bh), c = media(g, W, H, { mip: true }), ms = Math.min(4, g.getParameter(g.MAX_SAMPLES));
  const fm = g.createFramebuffer(), r = []; g.bindFramebuffer(g.FRAMEBUFFER, fm); [[g.SRGB8_ALPHA8, g.COLOR_ATTACHMENT0], [g.SRGB8_ALPHA8, g.COLOR_ATTACHMENT1], [g.DEPTH_COMPONENT24, g.DEPTH_ATTACHMENT]].forEach(([f, q]) => { const x = g.createRenderbuffer(); r.push(x); g.bindRenderbuffer(g.RENDERBUFFER, x); g.renderbufferStorageMultisample(g.RENDERBUFFER, ms, f, W, H); g.framebufferRenderbuffer(g.FRAMEBUFFER, q, g.RENDERBUFFER, x); }); g.drawBuffers([g.COLOR_ATTACHMENT0, g.COLOR_ATTACHMENT1]);
  B = { a, b, z, n: [n1, n2], nl, br, bw, bh, c, nw, nh, fl: marco(g, [nl]), fb: marco(g, [br]), t: [a, b, z, n1, n2, nl, br, c, zp, ...zv], r, fm, fg: marco(g, [a, b], z), fn: [marco(g, [n1]), marco(g, [n2])], fc: marco(g, [c], zp), zv, fz: marco(g, [], z), fzv: zv.map(q => marco(g, [], q)), k: 0 }; B.f = [fm, B.fg, ...B.fn, B.fl, B.fb, B.fc, B.fz, ...B.fzv]; vieja = true; olvida = 3;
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
const HORA = Q.has('hora') ? +Q.get('hora') : .36; let hora = HORA, sol, cSol, amb, nivelAhora = NIVEL, espeso, expo, luces, LUZ, solPintado = null;
function atenua(y, d) { let o = [0, 0, 0]; const RT = 6360, RA = 6440, py = RT + y, b = py * d, L = -b + Math.sqrt(b * b - py * py + RA * RA), n = 40; for (let i = 0; i < n; i++) { const t = L * ((i + .5) / n) ** 2, dt = 2 * L * (i + .5) / n / n, h = Math.sqrt(py * py + t * t + 2 * py * t * d) - RT; o[0] += Math.exp(-h / 8) * dt; o[1] += Math.exp(-h / 1.3) * dt; o[2] += Math.max(0, 1 - Math.abs(h - 25) / 15) * dt; } return [[5.8, .65], [13.5, 1.88], [33.1, .085]].map(([r, z]) => Math.exp(-(r * o[0] + 6.8 * o[1] + z * o[2]) * 1e-3)); }
function astro() {
  const e = (-1.2 + 23 * Math.pow(hora, 1.25)) * Math.PI / 180, lado = Math.min(.36, Math.atan(Math.tan(abre() / 2) * W / H) * .62), a = rumbo0 + lado + .12 * hora, c = Math.cos(e); sol = [Math.sin(a) * c, Math.sin(e), -Math.cos(a) * c];
  const T = atenua(1, Math.max(.0, sol[1])), sale = S(-.022, .018, sol[1]); cSol = T.map(t => 20 * t * sale);
  const dia = S(-.05, .22, sol[1]); amb = [.36 + .74 * dia, .47 + .98 * dia, .70 + 1.30 * dia].map(q => q * .62); amb = amb.map((q, i) => q + cSol[i] * .035);
  const seva = 0;  espeso = window.nada?.limpio ? 0 : .052; luces = 1 - S(.16, .42, hora);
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


/* ---------- el animal ---------- */
const G = guion(cam, calma), an = G.an, gotas = chorro(g, va), punto = (x, y, z) => A.punto(an, x, y, z), son = sonido({ get si() { return suena; } }); let suena = true, hum;
function pintaSombraAnimal() { const c = A.punto(an, .47 * A.L, 0, 0), l = Math.hypot(...sol), d = sol.map(q => -q / l), v = mira(c.map((q, i) => q - d[i] * 400), d); LUZA = por(orto(94, 94, 10, 800), v.m); g.bindFramebuffer(g.FRAMEBUFFER, fSA); g.viewport(0, 0, NA, NA); g.enable(g.DEPTH_TEST); g.depthMask(true); g.clear(g.DEPTH_BUFFER_BIT); g.enable(g.POLYGON_OFFSET_FILL); g.polygonOffset(1.5, 2); p.HONDO.usa({ ...post(), uVP: LUZA }); g.bindVertexArray(vAnimal.v); g.drawElements(g.TRIANGLES, vAnimal.n, g.UNSIGNED_INT, 0); g.disable(g.POLYGON_OFFSET_FILL); }
let LUZA; const post = () => ({ uP: an.P, uU: an.U, uLa: an.R, uAl: an.al, uCola: an.cola });

/* ---------- el dedo ---------- */
const dedos = new Map(); let trazo = null, usado = 0, pellizco = 0, arrastra = null;
const ancla = e => { const r = lienzo.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
const radio = t => corta(t * V.f * Math.sqrt(zoom) * (lienzo.clientHeight < 500 ? .2 : W > H ? .175 : .125), 12, 130);
lienzo.addEventListener('pointerdown', e => { try { lienzo.setPointerCapture(e.pointerId); } catch { } const q = ancla(e); if (e.button === 2) { arrastra = q; return; } dedos.set(e.pointerId, q); if (dedos.size === 1) trazo = { a: toca(...q), b: null, v: [0, 0], q }; else { trazo = null; pellizco = 0; } });
lienzo.addEventListener('pointermove', e => { const q = ancla(e); if (arrastra) { const k = V.f / lienzo.clientHeight; giro -= (q[0] - arrastra[0]) * k; cabeceo += (q[1] - arrastra[1]) * k; arrastra = q; limita(); return; } if (!dedos.has(e.pointerId)) return; dedos.set(e.pointerId, q);
  if (dedos.size === 2) { const [a, b] = [...dedos.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]), c = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; if (pellizco) { const k = V.f / lienzo.clientHeight; giro -= (c[0] - pellizco.c[0]) * k; cabeceo += (c[1] - pellizco.c[1]) * k; acerca(d / pellizco.d, ...c); } pellizco = { d, c }; } else if (trazo) { trazo.largo = (trazo.largo || 0) + Math.hypot(q[0] - trazo.q[0], q[1] - trazo.q[1]) / lienzo.clientHeight; trazo.q = q; } });
const suelta = e => { dedos.delete(e.pointerId); arrastra = null; pellizco = 0; if (!dedos.size) trazo = null; }; for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) lienzo.addEventListener(t, suelta);
lienzo.addEventListener('contextmenu', e => e.preventDefault());
lienzo.addEventListener('wheel', e => { e.preventDefault(); acerca(Math.exp(-corta(e.deltaY * (e.deltaMode ? 16 : 1), -120, 120) * .0022), ...ancla(e)); }, { passive: false });

/* ---------- cada cuadro ---------- */
let cual = 0, tiempo = 0, cuadro = 0; const VIENTO = [1.05, -.53];
const debe = { plano: 0, caja: 0 }; let turno = 0, aLaVez = false, acabado = false;   // la niebla en planta y la de la caja se turnan: un cuadro una, otro la otra
let duro = 1 / 60;
function dedoAhora() { // qué le cuenta el dedo al animal: dónde está y cuántas pantallas por segundo recorre
  if (!trazo) return null; trazo.v0 = (trazo.v0 || 0) + ((trazo.largo || 0) / duro - (trazo.v0 || 0)) * (1 - Math.exp(-duro * 14)); trazo.largo = 0; const b = toca(...trazo.q), d = rayo(...trazo.q); return b && { x: b[0], z: b[1], v: trazo.v0 || 0, mundo: [cam[0] + d[0] * 30, cam[1] + d[1] * 30, cam[2] + d[2] * 30] }; }
let T = [0, 0, 0, 0], D = [0, 0, 0, 1];
function mueve(dt, llena) {
  if (!llena) { const q0 = dedoAhora(); G.paso(dt, q0); G.dedoCorre = q0 && q0.v > .1; if (G.muda) { hum.limpia(G.alto); gotas.limpia(); G.muda = false; } hum.peso = G.peso; hora = HORA + .27 * G.hora; gotas.paso(dt, G, punto, VIENTO); for (const q of G.sucesos) suceso(q); son.paso(dt, G); if (G.fin && !acabado) { acabado = true; $("#fin").hidden = false; } }
  debe.plano += dt; debe.caja += dt; turno = 1 - turno; const plano = llena || aLaVez || !turno, caja = !llena && G.activa && (aLaVez || turno); if (!G.activa) debe.caja = 0;
  const c = d => ({ uZ: tZ, dt: d, uNivel: nivelAhora, uT: tiempo, uTrazo: T, uDedo: D, uViento: VIENTO });
  if (plano) { const d = Math.min(1 / 12, debe.plano); debe.plano = 0; T = [0, 0, 0, 0]; D = [0, 0, 0, 1];
    if (trazo) { const b = toca(...trazo.q), a = trazo.a; if (b) { const e = a && Math.hypot(a[0] - b[0], a[1] - b[1]) < 500 ? a : b, v = [(b[0] - e[0]) / d, (b[1] - e[1]) / d], l = Math.hypot(...v), k = l > 60 ? 60 / l : 1; for (const i of [0, 1]) trazo.v[i] += (v[i] * k - trazo.v[i]) * Math.min(1, d * 14); T = [e[0], e[1], b[0], b[1]]; D = [...trazo.v, 1, radio(b[2])]; } trazo.a = b; }
    const s = sim[cual], o = sim[1 - cual]; g.disable(g.DEPTH_TEST); g.bindFramebuffer(g.FRAMEBUFFER, o.f); g.viewport(0, 0, N, N); p.MUEVE.usa({ ...c(d), uS: s.s, uD: s.o, uN: N, uAnsia: llena ? 3 : .06, uBi: G.Bi, uBv: G.Bv, uOla: G.ola, uCanto: G.canto, uMarea: G.marea }); tri(); cual = 1 - cual;
    g.bindFramebuffer(g.FRAMEBUFFER, fPlano); p.PLANO.usa({ uS: sim[cual].s, uD: sim[cual].o, uZ: tZ, uSol: sol, uNivel: nivelAhora }); tri(); }
  if (caja) { const d = Math.min(1 / 12, debe.caja); debe.caja = 0; hum.paso(d, G.caja, G.base, G, { ...c(d), uM: tM, uA: tA, uR: tRuido, uSal: G.sal, uPrisa: G.domo ? 1.3 : G.ola[3] ? 1.1 : G.escena === 3 ? .5 : .22 }); }
}
function pinta(dt) {
  cuadro++; astro(); encuadra(); const mov = solPintado ? Math.hypot(sol[0] - solPintado[0], sol[1] - solPintado[1], sol[2] - solPintado[2]) : 1;
  if (mov > (G.hora > 0 && G.hora < 1 ? .0035 : .0014)) { solPintado = sol; pintaCielo(); pintaSombra(); vieja = true; } if (vieja) { pintaValle(); vieja = false; }
  pintaSombraAnimal();
  // El valle ya está pintado: se copia su fondo y encima va el animal
  const k = B.k = 1 - B.k, zv = B.zv[k]; g.bindFramebuffer(g.READ_FRAMEBUFFER, B.fz); g.bindFramebuffer(g.DRAW_FRAMEBUFFER, B.fzv[k]); g.blitFramebuffer(0, 0, W, H, 0, 0, W, H, g.DEPTH_BUFFER_BIT, g.NEAREST);
  g.bindFramebuffer(g.FRAMEBUFFER, B.fzv[k]); g.viewport(0, 0, W, H); g.enable(g.DEPTH_TEST); g.depthMask(true); p.HONDO.usa({ ...post(), uVP: VP }); g.bindVertexArray(vAnimal.v); g.drawElements(g.TRIANGLES, vAnimal.n, g.UNSIGNED_INT, 0);
  g.disable(g.DEPTH_TEST); g.disable(g.BLEND);
  const C = { uSol: sol, uCSol: cSol, uAmb: amb, uCam: cam, uCielo: tCielo, uNivel: nivelAhora, uEspeso: espeso, uM: tM, uA: tA, uZb: zv, uInv: INV, uT: tiempo, uVP: VP, uSo: tSombra, uLuz: LUZ, uSA: tSA, uLuzA: LUZA, uR: tRuido };
  g.bindFramebuffer(g.FRAMEBUFFER, B.fn[k]); g.viewport(0, 0, B.nw, B.nh); p.NIEBLA.usa({ ...C, ...hum.u(), uAntes: B.n[1 - k], uZa: B.zv[1 - k], uTapa: G.tapa, uCuadro: cuadro, uMemoria: olvida > 0 ? (olvida--, 0) : Math.exp(-dt * 13), uPasos: CAL[nivel][1] + (nivel < 2 ? 8 : G.escena === 3 ? 20 : G.alto > 120 ? 12 : 0), uViento: VIENTO }); tri();
  g.bindFramebuffer(g.FRAMEBUFFER, B.fl); p.LIMPIA.usa({ uN: B.n[k], uZb: zv, uLimpia: 60 }); tri();
  g.bindFramebuffer(g.FRAMEBUFFER, B.fc); g.viewport(0, 0, W, H); const R = { ...C, uN: B.nl, uTN: [B.nw, B.nh], uRes: [W, H] }; p.COMPONE.usa({ ...R, u0: B.a, u1: B.b, uNoche: .12 + .88 * luces }); tri();
  // la piel, con la profundidad ya sabida: así solo se calcula lo que se ve
  g.bindFramebuffer(g.READ_FRAMEBUFFER, B.fzv[k]); g.bindFramebuffer(g.DRAW_FRAMEBUFFER, B.fc); g.blitFramebuffer(0, 0, W, H, 0, 0, W, H, g.DEPTH_BUFFER_BIT, g.NEAREST); g.bindFramebuffer(g.FRAMEBUFFER, B.fc); g.enable(g.DEPTH_TEST); g.depthMask(false); g.depthFunc(g.LEQUAL);
  p.PIEL.usa({ ...R, ...post(), uPi: tPiel, uMoja: G.moja, uMira: G.mira, uTomas: nivel > 1 ? 8 : 4 }); g.bindVertexArray(vAnimal.v); g.drawElements(g.TRIANGLES, vAnimal.n, g.UNSIGNED_INT, 0);
  g.disable(g.DEPTH_TEST); g.depthMask(true); g.depthFunc(g.LESS); vive(dt, tiempo); g.bindBuffer(g.ARRAY_BUFFER, vVivo.b); g.bufferSubData(g.ARRAY_BUFFER, 0, VB, 0, nv * 12); p.VIVO.usa(R); g.bindVertexArray(vVivo.v); g.drawArrays(g.TRIANGLES, 0, nv);
  gotas.pinta({ ...R, uEsc: 1 / Math.tan(V.f / 2) });
  if (nl) { g.bindBuffer(g.ARRAY_BUFFER, vLuces.b); g.bufferSubData(g.ARRAY_BUFFER, 0, LB, 0, nl * 8); g.enable(g.BLEND); g.blendFunc(g.ONE, g.ONE); p.LUCES.usa({ ...R, uEsc: 1 / Math.tan(V.f / 2) }); g.bindVertexArray(vLuces.v); g.drawArraysInstanced(g.TRIANGLE_STRIP, 0, 4, nl); g.disable(g.BLEND); }
  g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D, B.c); g.generateMipmap(g.TEXTURE_2D); g.bindFramebuffer(g.FRAMEBUFFER, B.fb); g.viewport(0, 0, B.bw, B.bh); p.BRILLO.usa({ uC: B.c }); tri(); g.bindFramebuffer(g.FRAMEBUFFER, null); g.viewport(0, 0, W, H); p.REVELA.usa({ uC: B.c, uB: B.br, uExp: expo, uT: tiempo, uTiembla: G.tiembla }); tri();
}

/* ---------- lo que se oye y lo que se toca ---------- */
function suceso(q) { son[q.q]?.(q); if (suena && usado && !calma && q.q === 'canto' && q.fuerza > .6) navigator.vibrate?.([60, 40, 90, 40, 140, 50, 220]); if (q.q === 'cae' && suena && usado && !calma) navigator.vibrate?.(500); }
const toque = () => { if (suena) son.arranca(); }; for (const t of ['pointerdown', 'pointerup', 'keydown']) addEventListener(t, toque, { capture: true, passive: true });
lienzo.addEventListener('pointerdown', () => { usado = 1; });
$('#son').onclick = () => { suena = !suena; $('#son').setAttribute('aria-pressed', suena); son.pon(); if (suena) son.arranca(); };
// Otra vez: la niebla vuelve a su sitio y todo empieza de cero
function otra() { $('#fin').hidden = true; acabado = false; for (const x of sim) { g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D, x.s); g.texSubImage2D(g.TEXTURE_2D, 0, 0, 0, N, N, g.RGBA, g.FLOAT, seca); g.bindFramebuffer(g.FRAMEBUFFER, x.f); g.clearBufferfv(g.COLOR, 1, [0, 0, 0, 1]); } G.empieza(); G.paso(1e-3, null); for (let i = 0; i < 40; i++) mueve(1 / 30, true); hora = HORA; olvida = 3; vieja = true; }
$('#otra').onclick = () => { document.body.classList.remove('lista'); setTimeout(() => { otra(); document.body.classList.add('lista'); }, 900); };

let antes = 0, lentos = 0, cuenta = 0, suma = 0; const ver = Q.has('fps') && document.body.appendChild(Object.assign(document.createElement('div'), { id: 'fps' })), fija = Q.has('q') || Q.has('mide');
function baja() { if (nivel > 0) { nivel--; mide(); hum.baja(nivel); aLaVez = nivel > 2; } }
function cuadra(t) {
  requestAnimationFrame(cuadra); if (Q.has('para') || window.nada.ocupada) return; const real = (t - antes) / 1000; antes = t; if (real > .5) return; const dt = Math.min(1 / 20, Math.max(1 / 144, real)); tiempo += dt; duro = real;
  // Si no llega, baja la calidad; nunca sube
  suma += real; if (++cuenta === 30) { const f = 30 / suma; if (ver) ver.textContent = `${Math.round(f)} fps · calidad ${nivel} · ${W}×${H} · escena ${G.escena}`; if (!fija && f < 40 && ++lentos > 1) { lentos = 0; baja(); } else if (f >= 40) lentos = 0; cuenta = suma = 0; }
  if (G.total > 9 || usado && G.total > 4) $('#frase').classList.add('ida'); mueve(dt); pinta(dt);
}
addEventListener('resize', mide); mide(); astro(); encuadra(); hum = humo(g, nivel, tri); aLaVez = nivel > 2 || Q.has('para'); for (let i = 0; i < 60; i++) mueve(1 / 30, true);
if (Q.has('escena')) G.salta(+Q.get('escena'), +Q.get('t') || 0);
// Para las pruebas. nada.foto(escena, [t1, t2…], desde) avanza a pasos de 1/30 y devuelve una imagen de cada instante
const espera = new Uint8Array(4), acaba = () => { g.bindFramebuffer(g.FRAMEBUFFER, null); g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, espera); };
window.nada = { G, trazo: null, otra, info: () => ({ nivel, W, H, nw: B.nw, nh: B.nh }), pon(q) { nivel = q; mide(); hum = humo(g, nivel, tri); },
  // un cuadro entero, esperando a que la gráfica acabe: lo que cuesta de verdad, sin el tope de la pantalla
  cuadro(dt = 1 / 60) { const t = performance.now(); tiempo += dt; mueve(dt); pinta(dt); acaba(); return performance.now() - t; },
  // lo que guarda la niebla en planta en una línea este-oeste: [x, techo, surco]
  corte(z, x0 = -200, x1 = 100, n = 16) { const o = [], q = new Float32Array(4); g.bindFramebuffer(g.FRAMEBUFFER, fPlano); for (let i = 0; i <= n; i++) { const x = x0 + (x1 - x0) * i / n, u = (x - X0) / LADO * N | 0, v = (z - Z0) / LADO * N | 0; g.readBuffer(g.COLOR_ATTACHMENT0); g.readPixels(u, v, 1, 1, g.RGBA, g.FLOAT, q); const h = q[0]; g.readBuffer(g.COLOR_ATTACHMENT1); g.readPixels(u, v, 1, 1, g.RGBA, g.FLOAT, q); o.push([x | 0, +h.toFixed(1), +q[2].toFixed(2)]); } return o; },
  // el animal solo, sin niebla, desde cualquier sitio
  ver(i, t, desde, hacia, z = 1) { this.limpio = true; G.salta(i, Math.max(0, t - 8)); while (G.t < t) G.paso(1 / 30, null); hum.peso = 0; for (let i = 0; i < 3; i++) cam[i] = desde[i]; const d = hacia.map((q, i) => q - desde[i]), l = Math.hypot(...d); ojo = d.map(q => q / l); zoom = z; vieja = true; for (let i = 0; i < 4; i++) pinta(1 / 60); return lienzo.toDataURL('image/jpeg', .92); },
  foto(i, ts, desde = 0, paso = 1 / 30) { G.salta(i, desde); const o = []; for (const t of ts) { while (G.t < t - 1e-6 && G.escena === i) { tiempo += paso; if (this.trazo) { const q = this.trazo(G.t); if (q) { trazo ??= { a: null, v: [0, 0], q }; trazo.largo = Math.hypot(q[0] - trazo.q[0], q[1] - trazo.q[1]) / lienzo.clientHeight; duro = paso; trazo.q = q; } else trazo = null; } mueve(paso); } olvida = 1; for (let i = 0; i < 6; i++) pinta(1 / 60); o.push(lienzo.toDataURL('image/jpeg', .92)); } const e = g.getError(); if (e) console.log('error GL', e); return o; } };
if (Q.has('mide')) import('./mide.js').then(m => m.mide(window.nada, Q));
document.body.classList.add('lista'); requestAnimationFrame(t => { antes = t; requestAnimationFrame(cuadra); });
