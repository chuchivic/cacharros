import { programa, textura, marco, media, por, perspectiva, orto, mira } from './gl.js';
import * as X from './sombras.js';
import { NX, NZ, D, X0, LX, LZ, S, mez } from './terreno.js';
import { nevada, VX, VZ } from './fisica.js';
import * as E from './escena.js';
import { sonido } from './sonido.js';

const $ = q => document.querySelector(q), lienzo = $('#escena'), Q = new URLSearchParams(location.search), calma = matchMedia('(prefers-reduced-motion:reduce)').matches, movil = matchMedia('(pointer:coarse)').matches;
const corta = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), az = (a, b) => a + (b - a) * Math.random();
const no = t => { $('#no').textContent = t; $('#no').hidden = false; $('#frase').hidden = true; };
const g = lienzo.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' });
if (!g || !g.getExtension('EXT_color_buffer_float')) { no('Este navegador no puede dibujar la nieve. Prueba con uno más nuevo.'); throw new Error('sin WebGL2'); }
lienzo.addEventListener('webglcontextlost', e => { e.preventDefault(); location.reload(); });

/* ---------- programas y mallas ---------- */
const p = {}; for (const k of ['FONDO', 'CIELO', 'RELIEVE', 'TIENDE', 'SUELO', 'FUERA', 'MALLA', 'BOLA', 'TROZOS', 'ARBOL', 'RUIDO', 'POLVO', 'PONPOLVO', 'MOTAS', 'COPOS', 'REVELA']) p[k] = programa(g, ...X[k]);
p.negroMalla = programa(g, X.MALLA[0], X.NEGRO); p.negroFuera = programa(g, X.FUERA[0], X.NEGRO); p.negroArbol = programa(g, X.ARBOL[0], X.NEGROARBOL);
const nada = g.createVertexArray(), tri = () => { g.bindVertexArray(nada); g.drawArrays(g.TRIANGLES, 0, 3); };
const va = (datos, partes, indices, por1 = 0) => { const v = g.createVertexArray(), b = g.createBuffer(); g.bindVertexArray(v); g.bindBuffer(g.ARRAY_BUFFER, b); g.bufferData(g.ARRAY_BUFFER, datos, g.DYNAMIC_DRAW); const paso = partes.reduce((a, c) => a + c) * 4; let o = 0; partes.forEach((n, i) => { g.enableVertexAttribArray(i); g.vertexAttribPointer(i, n, g.FLOAT, false, paso, o); g.vertexAttribDivisor(i, por1); o += n * 4; });
  if (indices) { g.bindBuffer(g.ELEMENT_ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ELEMENT_ARRAY_BUFFER, indices, g.STATIC_DRAW); } g.bindVertexArray(null); return { v, b, n: indices ? indices.length : datos.byteLength / paso, cabe: datos.byteLength }; };
const echa = (o, datos, n) => { g.bindBuffer(g.ARRAY_BUFFER, o.b); if (datos.byteLength > o.cabe) { g.bufferData(g.ARRAY_BUFFER, datos, g.DYNAMIC_DRAW); o.cabe = datos.byteLength; } else g.bufferSubData(g.ARRAY_BUFFER, 0, datos, 0, n); };
const FM = [3, 3, 2, 3, 1], pu = E.pueblo(), vPueblo = va(pu.malla, FM), al = E.alrededores(), vFuera = va(al.v, [3, 3], al.i), vBola = va(E.esfera(40, 24), [3]);
const arboles = E.bosque(), vArboles = va(arboles, [4, 2], null, 1), viv = E.obra(), vVivo = va(viv.v.slice(), FM);
const vRej = [1, 2].map(k => { const v = g.createVertexArray(), i = E.rejilla(k); g.bindVertexArray(v); g.bindBuffer(g.ELEMENT_ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ELEMENT_ARRAY_BUFFER, i, g.STATIC_DRAW); g.bindVertexArray(null); return { v, n: i.length }; });
const PED = E.pedrusco(), TM = 2200, TB = new Float32Array(TM * 4), vTrozos = (() => { const v = va(PED, [3]), b = g.createBuffer(); g.bindVertexArray(v.v); g.bindBuffer(g.ARRAY_BUFFER, b); g.bufferData(g.ARRAY_BUFFER, TB, g.DYNAMIC_DRAW); g.enableVertexAttribArray(1); g.vertexAttribPointer(1, 4, g.FLOAT, false, 0, 0); g.vertexAttribDivisor(1, 1); g.bindVertexArray(null); return { ...v, i: b }; })();
const MM = 900, MB = new Float32Array(MM * 8), vMotas = va(MB, [4, 4], null, 1), LB = new Float32Array(8 * 160), vTiende = va(LB, [4, 4], null, 1);

/* ---------- texturas que no cambian ---------- */
const tRui = textura(g, 256, 256, g.RGBA8, g.RGBA, g.UNSIGNED_BYTE, { datos: E.grano(), mip: true, repite: true }), tLam = textura(g, E.CW * 4, E.CH, g.RGBA8, g.RGBA, g.UNSIGNED_BYTE, { datos: E.laminas(), mip: true }); { const an = g.getExtension('EXT_texture_filter_anisotropic'); if (an) for (const t of [tRui]) { g.bindTexture(g.TEXTURE_2D, t); g.texParameterf(g.TEXTURE_2D, an.TEXTURE_MAX_ANISOTROPY_EXT, 4); } }
const FO = movil ? [1536, 512] : [2048, 768], tFondo = media(g, ...FO), fFondo = marco(g, [tFondo]); g.disable(g.DEPTH_TEST); g.enable(g.SCISSOR_TEST); g.viewport(0, 0, ...FO); for (let i = 0; i < 8; i++) { g.scissor(FO[0] / 8 * i, 0, FO[0] / 8, FO[1]); p.FONDO.usa({}); tri(); g.flush(); } g.disable(g.SCISSOR_TEST);
const NR = 48, tR3 = g.createTexture(); { g.bindTexture(g.TEXTURE_3D, tR3); g.texStorage3D(g.TEXTURE_3D, 1, g.RGBA8, NR, NR, NR); for (const w of [g.TEXTURE_WRAP_S, g.TEXTURE_WRAP_T, g.TEXTURE_WRAP_R]) g.texParameteri(g.TEXTURE_3D, w, g.REPEAT); g.texParameteri(g.TEXTURE_3D, g.TEXTURE_MIN_FILTER, g.LINEAR); g.texParameteri(g.TEXTURE_3D, g.TEXTURE_MAG_FILTER, g.LINEAR); const f = g.createFramebuffer(); g.bindFramebuffer(g.FRAMEBUFFER, f); g.viewport(0, 0, NR, NR); for (let z = 0; z < NR; z++) { g.framebufferTextureLayer(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, tR3, 0, z); p.RUIDO.usa({ uZ: (z + .5) / NR }); tri(); } g.deleteFramebuffer(f); }
const NS = 2048, tSombra = textura(g, NS, NS, g.DEPTH_COMPONENT24, g.DEPTH_COMPONENT, g.UNSIGNED_INT), fSombra = marco(g, [], tSombra); g.bindTexture(g.TEXTURE_2D, tSombra); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_COMPARE_MODE, g.COMPARE_REF_TO_TEXTURE);
const LU = X.LUNA, LUZ = (() => { const o = [0, 34, -95], d = LU.map(v => -v), v = mira(o.map((q, i) => q - d[i] * 260), d); return por(orto(118, 100, 20, 560), v.m); })();

/* ---------- la nieve ---------- */
let semilla = +Q.get('semilla') || 1, s = nevada(semilla, { max: movil ? 4600 : 7000 });
const NB = new Float32Array(NX * NZ * 4), tN = media(g, NX, NZ), tB = textura(g, NX, NZ, g.R32F, g.RED, g.FLOAT, { filtro: g.NEAREST }), tG = media(g, NX, NZ), tF = media(g, s.FX, s.FZ), FB = new Float32Array(s.FX * s.FZ * 4), tRel = media(g, NX * 2, NZ * 2), fRel = marco(g, [tRel]), tSem = textura(g, VX, VZ, g.RG32F, g.RG, g.FLOAT, { filtro: g.NEAREST }), tFaro = media(g, 288, 180), fFaro = marco(g, [tFaro]);
function estrena() { // lo que solo depende de la ladera
  g.bindTexture(g.TEXTURE_2D, tB); g.texSubImage2D(g.TEXTURE_2D, 0, 0, 0, NX, NZ, g.RED, g.FLOAT, s.B); g.bindTexture(g.TEXTURE_2D, tSem); g.texSubImage2D(g.TEXTURE_2D, 0, 0, 0, VX, VZ, g.RG, g.FLOAT, s.sem);
  const G = new Float32Array(NX * NZ * 4), B = s.B; for (let j = 0, k = 0; j < NZ; j++) for (let i = 0; i < NX; i++, k++) { const a = Math.max(0, i - 1), b = Math.min(NX - 1, i + 1), c = Math.max(0, j - 1), d = Math.min(NZ - 1, j + 1); G[k * 4] = (B[j * NX + b] - B[j * NX + a]) / ((b - a) * D); G[k * 4 + 1] = (B[c * NX + i] - B[d * NX + i]) / ((d - c) * D); G[k * 4 + 2] = B[k] + s.H[k]; } g.bindTexture(g.TEXTURE_2D, tG); g.texSubImage2D(g.TEXTURE_2D, 0, 0, 0, NX, NZ, g.RGBA, g.FLOAT, G); s.filas.a = 0; s.filas.b = NZ - 1; }
let corria = true;
function sube() { // al dibujo solo van las filas que han cambiado
  const f = s.filas, corre = s.p.n > 0 || s.bloques.length > 0; if (corre || corria) { for (let k = 0; k < s.FX * s.FZ; k++) { const m = s.FM[k]; FB[k * 4] = s.FH[k]; if (m > 1) { FB[k * 4 + 1] = s.FU[k] / m; FB[k * 4 + 2] = s.FW[k] / m; } else FB[k * 4 + 1] = FB[k * 4 + 2] = 0; } g.bindTexture(g.TEXTURE_2D, tF); g.texSubImage2D(g.TEXTURE_2D, 0, 0, 0, s.FX, s.FZ, g.RGBA, g.FLOAT, FB); corria = corre; }
  if (f.b < f.a) return; const a = Math.max(0, f.a - 1), b = Math.min(NZ - 1, f.b + 1); f.a = NZ; f.b = -1; const { H, M, R, K } = s; for (let k = a * NX, e = (b + 1) * NX; k < e; k++) { const o = k * 4, h = H[k]; NB[o] = h; NB[o + 1] = h > .02 ? M[k] / h / 520 : .24; NB[o + 2] = R[k]; NB[o + 3] = K[k]; }
  g.bindTexture(g.TEXTURE_2D, tN); g.texSubImage2D(g.TEXTURE_2D, 0, 0, a, NX, b - a + 1, g.RGBA, g.FLOAT, NB, a * NX * 4);
  g.disable(g.DEPTH_TEST); g.disable(g.BLEND); g.bindFramebuffer(g.FRAMEBUFFER, fRel); g.viewport(0, 0, NX * 2, NZ * 2); g.enable(g.SCISSOR_TEST); const y0 = Math.max(0, a * 2 - 24), y1 = Math.min(NZ * 2, b * 2 + 24); g.scissor(0, y0, NX * 2, y1 - y0); p.RELIEVE.usa({ uN: tN, uF: tF, uG: tG, uPasos: nivel > 1 ? 11 : 8 }); tri(); g.disable(g.SCISSOR_TEST); }

/* ---------- la luz de las ventanas ---------- */
const lz = new Float32Array(16).fill(1); let lzAntes = -1;
function ventanas(dt) { // al apagarse parpadean un momento
  let suma = 0; s.casas.forEach((c, i) => { const q = c.luz, d = q - lz[i]; if (Math.abs(d) > .004) { lz[i] += d * Math.min(1, dt * 3); if (d < 0 && Math.random() < dt * 14) lz[i] = az(q, 1); } else lz[i] = q; suma += lz[i] * (i + 1.37); }); lz[15] = 1; if (Math.abs(suma - lzAntes) < .002) return; lzAntes = suma; let n = 0; for (const l of pu.luces) { const v = l.farola ? 1 : l.corte < lz[l.casa] ? Math.min(1, lz[l.casa] * 1.5) : 0; if (v) LB.set([l.x, l.y, l.z, 0, l.nx, l.nz, l.i * v, l.farola || 0], n++ * 8); }
  echa(vTiende, LB, n * 8); g.bindFramebuffer(g.FRAMEBUFFER, fFaro); g.viewport(0, 0, 288, 180); g.disable(g.DEPTH_TEST); g.clearColor(0, 0, 0, 0); g.clear(g.COLOR_BUFFER_BIT); g.enable(g.BLEND); g.blendFunc(g.ONE, g.ONE); p.TIENDE.usa({}); g.bindVertexArray(vTiende.v); g.drawArraysInstanced(g.TRIANGLE_STRIP, 0, 4, n); g.disable(g.BLEND); }

/* ---------- lo que depende del tamaño ---------- */
let W, H, B = null, nivel = Q.has('q') ? +Q.get('q') : movil ? 2 : 3;
const CAL = [{ dpr: 1, px: .55e6, ms: 0, rej: 1, pol: .26, pasos: 14, copos: 500, tro: 500 }, { dpr: 1.35, px: .9e6, ms: 2, rej: 0, pol: .30, pasos: 18, copos: 900, tro: 900 }, { dpr: 1.8, px: 1.5e6, ms: 4, rej: 0, pol: .34, pasos: 24, copos: 1400, tro: 1500 }, { dpr: 2, px: 2.6e6, ms: 4, rej: 0, pol: .42, pasos: 34, copos: 2200, tro: 2200 }];
const COL = g.R11F_G11F_B10F, MS = Math.max(0, ...(g.getInternalformatParameter(g.RENDERBUFFER, COL, g.SAMPLES) || [0]));
function mide() {
  const c = CAL[nivel], w = lienzo.clientWidth || 1, h = lienzo.clientHeight || 1, k = Math.min(devicePixelRatio || 1, c.dpr, Math.sqrt(c.px / (w * h))); W = Math.max(2, w * k | 0); H = Math.max(2, h * k | 0); lienzo.width = W; lienzo.height = H;
  if (B) { B.t.forEach(t => g.deleteTexture(t)); B.f.forEach(f => g.deleteFramebuffer(f)); B.r.forEach(r => g.deleteRenderbuffer(r)); }
  const a = textura(g, W, H, COL, g.RGB, g.HALF_FLOAT, { mip: true }), z = textura(g, W, H, g.DEPTH_COMPONENT24, g.DEPTH_COMPONENT, g.UNSIGNED_INT, { filtro: g.NEAREST }), nw = Math.ceil(W * c.pol), nh = Math.ceil(H * c.pol), n1 = media(g, nw, nh), n2 = media(g, nw, nh), ms = Math.min(MS, c.ms), fm = g.createFramebuffer(), r = [];
  if (ms > 1) { g.bindFramebuffer(g.FRAMEBUFFER, fm); for (const [f, q] of [[COL, g.COLOR_ATTACHMENT0], [g.DEPTH_COMPONENT24, g.DEPTH_ATTACHMENT]]) { const x = g.createRenderbuffer(); r.push(x); g.bindRenderbuffer(g.RENDERBUFFER, x); g.renderbufferStorageMultisample(g.RENDERBUFFER, ms, f, W, H); g.framebufferRenderbuffer(g.FRAMEBUFFER, q, g.RENDERBUFFER, x); } }
  B = { a, z, n: [n1, n2], nw, nh, ms, t: [a, z, n1, n2], r, fm, fz: marco(g, [a], z), fa: marco(g, [a]), fn: [marco(g, [n1]), marco(g, [n2])], k: 0 }; B.f = [fm, B.fz, B.fa, ...B.fn]; olvida = 2; }
let olvida = 2;

/* ---------- cámara: detrás del pueblo, mirando a la ladera. Se mece un poco y así brillan los cristales ---------- */
const cam = [0, 0, 0]; let VP, INV, V, PR, tiembla = 0, incl = [0, 0], inclQ = [0, 0];
function inversa(P, v) { const a = 1 / P[0], b = 1 / P[5], c = P[10], d = P[14], o = new Float32Array(16), { r, u, d: f } = v; for (let i = 0; i < 3; i++) { o[i] = r[i] * a; o[4 + i] = u[i] * b; o[8 + i] = cam[i] / d; o[12 + i] = f[i] + cam[i] * c / d; } o[11] = 1 / d; o[15] = c / d; return o; }
function encuadra(t) { const asp = W / H, alto = S(1.2, .6, asp), k = calma ? 0 : 1; cam[0] = 1 + k * (1.9 * Math.sin(t * .16) + incl[0] * 3); cam[1] = mez(35, 41, alto) + k * (.6 * Math.sin(t * .11 + 1) + incl[1] * 1.6); cam[2] = mez(56, 62, alto); const ti = tiembla * k, ox = ti * (Math.sin(t * 31) + Math.sin(t * 47.3)) * .0016, oy = ti * (Math.sin(t * 37 + 2) + Math.sin(t * 53)) * .0016, o = [mez(0, 0, alto), mez(33, 33.5, alto), -90], d = o.map((q, i) => q - cam[i]), l = Math.hypot(...d); for (let i = 0; i < 3; i++) d[i] /= l; d[0] += ox; d[1] += oy; const m = Math.hypot(...d);
  V = mira(cam, d.map(q => q / m)); V.f = mez(43, 57, alto) * Math.PI / 180; PR = perspectiva(V.f, asp, 4, 1200); VP = por(PR, V.m); INV = inversa(PR, V); }
const lunaVe = () => { const a = W / H < .9 ? .125 : .20, e = W / H < .9 ? .285 : .285; return [Math.sin(a) * Math.cos(e), Math.sin(e), -Math.cos(a) * Math.cos(e)]; };
const rayo = (x, y) => { const t = Math.tan(V.f / 2), a = (x / lienzo.clientWidth * 2 - 1) * t * W / H, b = (1 - y / lienzo.clientHeight * 2) * t, d = [0, 1, 2].map(i => V.d[i] + V.r[i] * a + V.u[i] * b), l = Math.hypot(...d); return d.map(q => q / l); };
const toca = (x, y) => { const d = rayo(x, y); let t = 25, ant = t; for (; t < 420; ant = t, t += 1.6) if (cam[1] + d[1] * t < s.suelo(cam[0] + d[0] * t, cam[2] + d[2] * t)) break; if (t >= 420) return null; for (let i = 0, a = ant, b = t; i < 7; i++) { const m = (a + b) / 2; if (cam[1] + d[1] * m < s.suelo(cam[0] + d[0] * m, cam[2] + d[2] * m)) b = m; else a = m; t = b; } return [cam[0] + d[0] * t, cam[2] + d[2] * t, t]; };
const enPantalla = (x, y, z) => { const o = [0, 1, 3].map(i => VP[i] * x + VP[4 + i] * y + VP[8 + i] * z + VP[12 + i]); return [(o[0] / o[2] * .5 + .5) * lienzo.clientWidth, (.5 - o[1] / o[2] * .5) * lienzo.clientHeight, o[2]]; };
const metros = t => t * 2 * Math.tan(V.f / 2) / lienzo.clientHeight;   // lo que mide un píxel a esa distancia

/* ---------- el dedo: decide lo que hay debajo ---------- */
const dedos = new Map(), quiere = { si: true }, son = sonido(quiere); let usado = 0, rodado = 0, quieta = 0, vistas = 0, dejaSurco = 0;
const ancla = e => { const r = lienzo.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }, lado = x => corta(enPantalla(x, 30, -80)[0] / lienzo.clientWidth * 2 - 1, -1, 1);
function empieza(id, q) { quieta = 0; const a = toca(...q); let b = null, m = 1e9; for (const o of s.bolas) { const c = enPantalla(o.x, o.y, o.z), l = Math.hypot(c[0] - q[0], c[1] - q[1]), r = o.r / metros(c[2]); if (l < Math.max(26, r + 12) && l < m) { m = l; b = o; } } if (b) { b.dedo = [b.x, b.z]; b.quieta = 0; } else if (a) b = s.coge(a[0], a[1], 13 * metros(a[2])); if (!a && !b) return; if (!b && a) s.insiste(a[0], a[1], .16, 6); dedos.set(id, { q, a: a || [b.x, b.z, 100], b }); }
lienzo.addEventListener('pointerdown', e => { son.arranca(); if (e.button) return; try { lienzo.setPointerCapture(e.pointerId); } catch { } $('#panel').hidden = true; $('#ajustes').setAttribute('aria-expanded', false); empieza(e.pointerId, ancla(e)); });
lienzo.addEventListener('pointermove', e => { const d = dedos.get(e.pointerId); if (d) d.q = ancla(e); else if (e.pointerType === 'mouse') inclQ = [e.clientX / innerWidth * 2 - 1, .5 - e.clientY / innerHeight]; });
const suelta = id => { const d = dedos.get(id); if (!d) return; if (d.b) { d.b.dedo = null; } s.suelta(id); dedos.delete(id); }; for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) lienzo.addEventListener(t, e => suelta(e.pointerId));
lienzo.addEventListener('contextmenu', e => e.preventDefault());
addEventListener('deviceorientation', e => { if (e.gamma == null) return; const a = corta(e.gamma / 40, -1, 1), b = corta((e.beta - 45) / 60, -1, 1); inclQ = [a, b]; });
// Con teclado: las flechas llevan un dedo por la nieve y el espacio insiste en el sitio
const teclas = new Set(), punta = { q: null }; lienzo.addEventListener('keydown', e => { if (!/^Arrow|^ $/.test(e.key)) return; e.preventDefault(); son.arranca(); teclas.add(e.key); punta.q ??= [lienzo.clientWidth / 2, lienzo.clientHeight * .5]; if (!dedos.has('teclas')) empieza('teclas', punta.q); }); addEventListener('keyup', e => { teclas.delete(e.key); if (!teclas.size) suelta('teclas'); }); addEventListener('blur', () => { teclas.clear(); suelta('teclas'); });
let suenaDedo = null, suenaBola = null;
function mueveDedos(dt) { suenaDedo = null;
  if (teclas.size && punta.q) { const v = lienzo.clientHeight * .32 * dt; if (teclas.has('ArrowLeft')) punta.q[0] -= v; if (teclas.has('ArrowRight')) punta.q[0] += v; if (teclas.has('ArrowUp')) punta.q[1] -= v; if (teclas.has('ArrowDown')) punta.q[1] += v; punta.q[0] = corta(punta.q[0], 10, lienzo.clientWidth - 10); punta.q[1] = corta(punta.q[1], 60, lienzo.clientHeight - 60); const d = dedos.get('teclas'); if (d) d.q = [...punta.q]; }
  for (const [id, d] of dedos) { quieta = 0; const b = toca(...d.q); if (d.b) { if (d.b.muerta) { dedos.delete(id); continue; } if (b) d.b.dedo = [b[0], b[1]]; rodado += Math.hypot(d.b.vx, d.b.vz) * dt; continue; } if (!b) continue; const a = Math.hypot(b[0] - d.a[0], b[1] - d.a[1]) < 45 ? d.a : b, R = corta(17 * metros(b[2]), 1.25, 2.7), o = s.surca(id, a[0], a[1], b[0], b[1], R, dt); s.ultimo = [b[0], b[1]]; const v = Math.hypot(b[0] - a[0], b[1] - a[1]) / dt; usado += dt * Math.min(1, v / 6); d.v = (d.v || 0) + (v - (d.v || 0)) * .3; suenaDedo = { v: d.v, kg: o.kg, dura: o.dura, pan: lado(b[0]) }; d.a = b;
    // La nieve más fina se queda flotando
    if (v > 2) for (let n = Math.min(4, o.kg * .022 + Math.random() * .8); n > Math.random(); n--) { const x = b[0] + az(-R, R), z = b[1] + az(-R, R); mota(x, s.suelo(x, z) + .3, z, (b[0] - a[0]) / dt * .12 + az(-.6, .6), az(.3, 1.6), (b[1] - a[1]) / dt * .12 + az(-.6, .6), az(.35, .9), az(.5, 1.2), az(.7, 1.7), az(.10, .28)); } } }

/* ---------- polvillo, humo y halos ---------- */
const motas = []; const mota = (x, y, z, u, v, w, r, crece, vida, a, tipo = 0) => { if (motas.length < 620) motas.push({ x, y, z, u, v, w, r, crece, vida, a, tipo, t: 0, s: Math.random() }); };
function flotan(dt) { for (let i = motas.length - 1; i >= 0; i--) { const m = motas[i]; m.t += dt; if (m.t > m.vida) { motas[i] = motas[motas.length - 1]; motas.pop(); continue; } const k = Math.exp(-dt * (m.tipo ? .25 : 1.7)); m.u = m.u * k + .5 * dt; m.w *= k; m.v = m.tipo ? m.v * k + .1 * dt : m.v * k - .9 * dt; m.x += m.u * dt; m.y += m.v * dt; m.z += m.w * dt; m.r += m.crece * dt; }
  for (const h of pu.humos) if ((h.t -= dt) < 0) { h.t = az(.45, .8); if (lz[h.casa] > .1) mota(h.p[0] + az(-.1, .1), h.p[1] + .2, h.p[2], az(.2, .5), az(.8, 1.2), az(-.1, .2), .3, .33, az(5, 8), .20, 1); }
  for (const b of s.bolas) { const v = Math.hypot(b.vx, b.vz); if (v > 3 && Math.random() < dt * v * 2.2) { const a = az(-1.2, 1.2) * b.r * .8; mota(b.x + a, b.y - b.r * .7, b.z + az(-.5, .5), b.vx * .3 + az(-1, 1), az(.6, 2.2), b.vz * .3 + az(-1, 1), az(.4, .9), 1, az(.7, 1.6), .22); } }
  if (s.p.n) for (let k = 0; k < 5; k++) { const i = Math.random() * s.p.n | 0, v = Math.hypot(s.p.vx[i], s.p.vz[i]); if (v > 5) mota(s.p.x[i], s.suelo(s.p.x[i], s.p.z[i]) + 1, s.p.z[i], s.p.vx[i] * .8, az(1, 5), s.p.vz[i] * .9, az(.6, 1.4), 1.8, az(.7, 1.5), .22); } }
function escucha() { for (const q of s.sucesos.splice(0)) { son.suena(q, lado(q.x)); if (q.tipo === 'whumpf') { tiembla = 1; navigator.vibrate?.([30, 40, 90]); } else if (q.tipo === 'cruje' && dedos.size) navigator.vibrate?.(8); const y = s.suelo(q.x, q.z), n = { grieta: 1, cruje: 3, parte: 4, rompe: 3, golpe: 12, whumpf: 10, pala: 1 }[q.tipo] || 0; for (let i = 0; i < n; i++) mota(q.x + az(-1.5, 1.5), y + .4, q.z + az(-1, 1), az(-1.5, 1.5), az(.6, 2.6), az(-.5, 1.8), az(.4, 1), 1.2, az(.8, 1.8), q.tipo === 'pala' ? .1 : .24); } }

/* ---------- el polvo, a una caja de 64 × 16 × 96 ---------- */
const VO = X.VOL, nV = VO.nx * VO.ny * VO.nz, vd = new Float32Array(nV), vl = new Float32Array(VO.nx * VO.nz * 2), vb = new Uint8Array(nV * 2), tV = g.createTexture(); g.bindTexture(g.TEXTURE_3D, tV); g.texStorage3D(g.TEXTURE_3D, 1, g.RG8, VO.nx, VO.ny, VO.nz); for (const w of [g.TEXTURE_WRAP_S, g.TEXTURE_WRAP_T, g.TEXTURE_WRAP_R]) g.texParameteri(g.TEXTURE_3D, w, g.CLAMP_TO_EDGE); g.texParameteri(g.TEXTURE_3D, g.TEXTURE_MIN_FILTER, g.LINEAR); g.texParameteri(g.TEXTURE_3D, g.TEXTURE_MAG_FILTER, g.LINEAR);
const desp = [0, 0, 0], caja = { a: [0, 0, 0], b: [0, 0, 0], hay: false }; let limpio = true;
function polvo(dt) { const n = s.n, N = n.n; caja.hay = false; let su = 0, sw = 0, sd = 0; for (let i = 0; i < N; i++) { su += n.u[i] * n.d[i]; sw += n.w[i] * n.d[i]; sd += n.d[i]; } if (sd > .5) { desp[0] += su / sd * dt * .8; desp[2] += sw / sd * dt * .8; desp[1] += dt * .9; } if (sd < .05) return; if (cuadro % (nivel > 2 ? 1 : 2) && caja.visto) { caja.hay = true; return; }
  vd.fill(0); const { nx, ny, nz } = VO, ex = VO.w / nx, ey = VO.h / ny, ez = VO.d / nz, a = caja.a = [1e9, 1e9, 1e9], b = caja.b = [-1e9, -1e9, -1e9];
  for (let i = 0; i < N; i++) { const o = n.d[i]; if (o < .02) continue; const R = n.r[i] * 1.3 + 1, x = n.x[i], z = n.z[i], su1 = s.suelo(corta(x, X0 + 1, X0 + LX - 1), corta(z, -LZ + 1, -1)), y = n.y[i] - su1, am = o * corta(3.6 / n.r[i], .5, 1) * .9, i0 = Math.max(0, Math.ceil((x - R - VO.x) / ex - .5)), i1 = Math.min(nx - 1, Math.floor((x + R - VO.x) / ex - .5)), j0 = Math.max(0, Math.ceil((y - R) / ey - .5)), j1 = Math.min(ny - 1, Math.floor((y + R) / ey - .5)), k0 = Math.max(0, Math.ceil((z - R - VO.z) / ez - .5)), k1 = Math.min(nz - 1, Math.floor((z + R - VO.z) / ez - .5)), q = 1 / (R * R);
    a[0] = Math.min(a[0], x - R); b[0] = Math.max(b[0], x + R); a[2] = Math.min(a[2], z - R); b[2] = Math.max(b[2], z + R); a[1] = Math.min(a[1], su1 - R * .8 - 1); b[1] = Math.max(b[1], su1 + y + R * 1.8);
    for (let k = k0; k <= k1; k++) { const dz = (k + .5) * ez + VO.z - z; for (let j = j0; j <= j1; j++) { const dy = (j + .5) * ey - y, r2 = dz * dz + dy * dy; if (r2 >= R * R) continue; let c = (k * ny + j) * nx + i0; for (let l = i0; l <= i1; l++, c++) { const dx = (l + .5) * ex + VO.x - x, d = 1 - (dx * dx + r2) * q; if (d > 0) vd[c] += am * d * d; } } } }
  // Cuánta luna llega a cada celda: se baja capa a capa, mirando la de encima hacia la luna
  const sx = LU[0] / LU[1] * ey / ex, sz = LU[2] / LU[1] * ey / ez; let ar = 0, ab = nx * nz; vl.fill(1); const fx = sx - Math.floor(sx), ix = Math.floor(sx), fz = sz - Math.floor(sz), iz = Math.floor(sz); for (let j = ny - 1; j >= 0; j--) { for (let k = 0; k < nz; k++) for (let i = 0; i < nx; i++) { const I = Math.min(nx - 2, Math.max(0, i + ix)), K = Math.min(nz - 2, Math.max(0, k + iz)), u = ar + K * nx + I, T = (vl[u] * (1 - fx) + vl[u + 1] * fx) * (1 - fz) + (vl[u + nx] * (1 - fx) + vl[u + nx + 1] * fx) * fz, c = (k * ny + j) * nx + i, d = vd[c]; vl[ab + k * nx + i] = d > .001 ? T * Math.exp(-d * .85) : T; vb[c * 2] = d > 1 ? 255 : d * 255; vb[c * 2 + 1] = T * 255; } [ar, ab] = [ab, ar]; }
  g.bindTexture(g.TEXTURE_3D, tV); g.texSubImage3D(g.TEXTURE_3D, 0, 0, 0, 0, nx, ny, nz, g.RG, g.UNSIGNED_BYTE, vb); caja.hay = caja.visto = true; }

/* ---------- dibujar ---------- */
let sombraVieja = true;
function pintaSombra() { sombraVieja = false; g.bindFramebuffer(g.FRAMEBUFFER, fSombra); g.viewport(0, 0, NS, NS); g.enable(g.DEPTH_TEST); g.depthMask(true); g.clear(g.DEPTH_BUFFER_BIT); g.enable(g.POLYGON_OFFSET_FILL); g.polygonOffset(1.5, 2); p.negroMalla.usa({ uVP: LUZ }); g.bindVertexArray(vPueblo.v); g.drawArrays(g.TRIANGLES, 0, vPueblo.n); const n = haceCoches(); if (n) { g.bindVertexArray(vVivo.v); g.drawArrays(g.TRIANGLES, 0, n); } p.negroArbol.usa({ uVP: LUZ, uOjo: cam, uDir: LU, uPlana: 1, uLam: tLam, uT: 0 }); g.bindVertexArray(vArboles.v); g.drawArraysInstanced(g.TRIANGLE_STRIP, 0, 4, vArboles.n); g.disable(g.POLYGON_OFFSET_FILL); }
const sinNieve = (x, z) => s.suelo(x, z) - s.H[corta(-z / D | 0, 0, NZ - 1) * NX + corta((x - X0) / D | 0, 0, NX - 1)];
function haceCoches() { viv.limpia(); for (const c of s.coches) E.coche(viv, c, sinNieve(c.x, c.z) + .28 + (c.sube || 0)); echa(vVivo, viv.v, viv.n * 12); return viv.n; }
function haceVivos() { viv.limpia(); for (const c of s.coches) E.coche(viv, c, sinNieve(c.x, c.z) + .28); for (const v of s.vecinos) if (v.t > 0) E.vecino(viv, v, s.suelo(v.x, v.z) - .12, tiempo);
  for (const b of s.bloques) { const c = Math.cos(b.giro), k = Math.sin(b.giro), gi = (x, z, y) => [b.x + x * c + z * k, b.y - .1 + y + x * b.lad + z * b.cab, b.z - x * k + z * c], n = b.p.length, [gx, gz] = s.grad(b.x, b.z), pen = q => { q[1] += (q[0] - b.x) * gx + (q[2] - b.z) * gz; return q; }, ar = b.p.map(q => pen(gi(q[0] * .955, q[1] * .955, b.h))), ab = b.p.map(q => pen(gi(q[0] * .985, q[1] * .985, 0))), m = pen(gi(0, 0, b.h)), l = Math.hypot(gx, 1, gz), nu = [-gx / l, 1 / l, -gz / l]; for (let i = 0; i < n; i++) { const j = (i + 1) % n; viv.pon(m, nu, m[0], m[2], [1, 1, 1], 7); viv.pon(ar[i], nu, ar[i][0], ar[i][2], [1, 1, 1], 7); viv.pon(ar[j], nu, ar[j][0], ar[j][2], [1, 1, 1], 7); viv.cara(ab[j], ab[i], ar[i], ar[j], [.35, 0, 0], 7, [0, 0, 2, 0, 2, 1, 0, 1]); } }
  echa(vVivo, viv.v, viv.n * 12); return viv.n; }
function haceTrozos() { let n = 0; const mx = CAL[nivel].tro, P = s.p, G = s.g; for (let i = 0; i < G.n && n < mx; i++) { const r = Math.cbrt(G.m[i] / G.d[i] * .24); TB[n * 4] = G.x[i]; TB[n * 4 + 1] = G.y[i] + r * .4; TB[n * 4 + 2] = G.z[i]; TB[n++ * 4 + 3] = r * 1.1; } for (let i = 0; i < P.n && n < mx; i++) { if (P.r[i] < .26) continue; const x = P.x[i], z = P.z[i]; TB[n * 4] = x; TB[n * 4 + 1] = s.suelo(x, z) + s.FH[corta(-z / s.FD | 0, 0, s.FZ - 1) * s.FX + corta((x - X0) / s.FD | 0, 0, s.FX - 1)] * .8 + P.r[i] * .25; TB[n * 4 + 2] = z; TB[n++ * 4 + 3] = P.r[i] * .8; } const T = s.restos; for (let i = 0; i < T.n && n < mx; i++) { const r = T.r[i]; if (r < .1) continue; TB[n * 4] = T.x[i]; TB[n * 4 + 1] = s.suelo(T.x[i], T.z[i]) + r * .15; TB[n * 4 + 2] = T.z[i]; TB[n++ * 4 + 3] = r * .85; } if (n) { g.bindBuffer(g.ARRAY_BUFFER, vTrozos.i); g.bufferSubData(g.ARRAY_BUFFER, 0, TB, 0, n * 4); } return n; }
const uBola = new Float32Array(16);
function pinta(dt) {
  cuadro++; encuadra(tiempo); ventanas(dt); if (sombraVieja) pintaSombra(); sube(); polvo(dt); const C = CAL[nivel], det = 2 * Math.tan(V.f / 2) / H, com = { uVP: VP, uCam: cam, uT: tiempo, uSo: tSombra, uLuz: LUZ, uFaro: tFaro, uRui: tRui, uDet: det };
  g.bindFramebuffer(g.FRAMEBUFFER, B.ms > 1 ? B.fm : B.fz); g.viewport(0, 0, W, H); g.disable(g.BLEND); g.enable(g.DEPTH_TEST); g.depthMask(true); g.clearColor(0, 0, 0, 1); g.clear(g.COLOR_BUFFER_BIT | g.DEPTH_BUFFER_BIT);
  uBola.fill(0); s.bolas.forEach((b, i) => i < 4 && uBola.set([b.x, b.y, b.z, b.r], i * 4));
  { const n = haceVivos(); p.MALLA.usa({ ...com, uSombra: 1, uLuces: lz }); g.bindVertexArray(vPueblo.v); g.drawArrays(g.TRIANGLES, 0, vPueblo.n); p.MALLA.usa({ uSombra: 0 }); g.bindVertexArray(vVivo.v); g.drawArrays(g.TRIANGLES, 0, n); }
  g.bindVertexArray(vBola.v); for (const b of s.bolas) { p.BOLA.usa({ ...com, uC: [b.x, b.y, b.z, b.r], uQ: b.q }); g.drawArrays(g.TRIANGLES, 0, vBola.n); }
  { const n = haceTrozos(); if (n) { p.TROZOS.usa(com); g.bindVertexArray(vTrozos.v); g.drawArraysInstanced(g.TRIANGLES, 0, vTrozos.n, n); } }
  p.SUELO.usa({ ...com, uB: tB, uN: tN, uF: tF, uG: tG, uRel: tRel, uSem: tSem, uBola }); { const r = vRej[C.rej]; g.bindVertexArray(r.v); g.drawElements(g.TRIANGLES, r.n, g.UNSIGNED_INT, 0); }
  p.FUERA.usa(com); g.bindVertexArray(vFuera.v); g.drawElements(g.TRIANGLES, vFuera.n, g.UNSIGNED_INT, 0);
  if (B.ms > 1) g.enable(g.SAMPLE_ALPHA_TO_COVERAGE); p.ARBOL.usa({ ...com, uOjo: cam, uDir: LU, uPlana: 0, uLam: tLam }); g.bindVertexArray(vArboles.v); g.drawArraysInstanced(g.TRIANGLE_STRIP, 0, 4, vArboles.n); g.disable(g.SAMPLE_ALPHA_TO_COVERAGE);
  g.depthFunc(g.LEQUAL); g.depthMask(false); p.CIELO.usa({ ...com, uInv: INV, uLunaVe: lunaVe(), uFondo: tFondo }); g.depthRange(1, 1); tri(); g.depthRange(0, 1); g.depthFunc(g.LESS); g.depthMask(true);
  if (B.ms > 1) { g.bindFramebuffer(g.READ_FRAMEBUFFER, B.fm); g.bindFramebuffer(g.DRAW_FRAMEBUFFER, B.fz); g.blitFramebuffer(0, 0, W, H, 0, 0, W, H, g.COLOR_BUFFER_BIT, g.NEAREST); g.blitFramebuffer(0, 0, W, H, 0, 0, W, H, g.DEPTH_BUFFER_BIT, g.NEAREST); }
  g.disable(g.DEPTH_TEST);
  if (caja.hay) { const k = B.k = 1 - B.k; g.bindFramebuffer(g.FRAMEBUFFER, B.fn[k]); g.viewport(0, 0, B.nw, B.nh); p.POLVO.usa({ uInv: INV, uCam: cam, uMin: caja.a, uMax: caja.b, uDesp: desp, uG: tG, uFaro: tFaro, uAntes: B.n[1 - k], uZb: B.z, uV: tV, uR: tR3, uPasos: C.pasos, uCuadro: cuadro % 64, uT: tiempo, uMezcla: olvida > 0 ? 0 : .5 }); tri(); olvida = Math.max(0, olvida - 1); } else olvida = 2;
  g.bindFramebuffer(g.FRAMEBUFFER, B.fa); g.viewport(0, 0, W, H); g.enable(g.BLEND);
  if (caja.hay) { g.blendFunc(g.ONE, g.SRC_ALPHA); p.PONPOLVO.usa({ uP: B.n[B.k], uTam: [B.nw, B.nh] }); tri(); }
  g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA); let n = 0; for (const h of pu.halos) MB.set([...h, 3.2, 0, 0, .55, 2], n++ * 8); for (const m of motas) { if (n >= MM) break; const k = m.t / m.vida; MB.set([m.x, m.y, m.z, m.r, m.s, m.t * .2, m.a * Math.min(1, k * 6) * (1 - k), m.tipo], n++ * 8); } echa(vMotas, MB, n * 8);
  p.MOTAS.usa({ uVP: VP, uEsc: [PR[0], PR[5]], uRui: tRui, uFaro: tFaro, uZb: B.z, uTam: [W, H], uLen: [PR[10], PR[14]] }); g.bindVertexArray(vMotas.v); g.drawArraysInstanced(g.TRIANGLE_STRIP, 0, 4, n);
  p.COPOS.usa({ uVP: VP, uCam: cam, uEsc: [PR[0], PR[5]], uPix: [0, det], uT: tCopos, uNieva: s.nieva, uFaro: tFaro }); g.bindVertexArray(nada); g.drawArraysInstanced(g.TRIANGLE_STRIP, 0, 4, C.copos * corta(.10 + s.nieva * .95) | 0); g.disable(g.BLEND);
  g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D, B.a); g.generateMipmap(g.TEXTURE_2D); g.bindFramebuffer(g.FRAMEBUFFER, null); p.REVELA.usa({ uC: B.a, uExp: .84, uT: tiempo, uTam: [W, H] }); tri(); }

/* ---------- la frase: una a la vista, y cambia cuando ya se ha hecho ---------- */
let guia = 0, hecho = 0; const di = t => { const f = $('#frase'); f.classList.add('ida'); if (t) setTimeout(() => { f.textContent = t; f.classList.remove('ida'); }, 700); };
function guiar(dt) { if (s.fase === 'alud' && guia < 3) { guia = 3; di(''); } hecho += dt; if (guia === 0 && usado > 2.6) { guia = 1; hecho = 0; di('Empuja un montoncito.'); } else if (guia === 1 && (rodado > 14 || hecho > 26 && usado > 9)) { guia = 2; di('Insiste en lo alto de la ladera.'); } }

/* ---------- ajustes ---------- */
$('#ajustes').onclick = e => { const o = $('#panel').hidden; $('#panel').hidden = !o; e.currentTarget.setAttribute('aria-expanded', o); };
$('#cae').oninput = e => { s.fondo = +e.target.value * .4; };
$('#son').onclick = e => { quiere.si = !quiere.si; e.currentTarget.setAttribute('aria-pressed', quiere.si); son.arranca(); son.pon(); };
$('#nueva').onclick = () => { $('#panel').hidden = true; $('#ajustes').setAttribute('aria-expanded', false); document.body.classList.remove('lista'); setTimeout(() => { for (const k of [...dedos.keys()]) suelta(k); const f = s.fondo; s = nevada(++semilla, { max: movil ? 4600 : 7000 }); s.fondo = f; motas.length = 0; lzAntes = -1; corria = true; sombraVieja = true; estrena(); document.body.classList.add('lista'); }, 750); };

/* ---------- cada cuadro ---------- */
let tiempo = 0, tCopos = 50, cuadro = 0, antes = 0, lentos = 0, cuenta = 0, suma = 0, sumaF = 0, cocheX = 0; const ver = Q.has('fps') && document.body.appendChild(Object.assign(document.createElement('div'), { style: 'position:fixed;left:12px;bottom:12px;pointer-events:none' }));
function avanza(dt) { tiempo += dt; tCopos += dt * (.75 + .5 * s.nieva); const t = performance.now(); mueveDedos(dt); s.paso(dt); sumaF += performance.now() - t; flotan(dt); escucha(); guiar(dt);
  for (let i = 0; i < 2; i++) incl[i] += (inclQ[i] - incl[i]) * Math.min(1, dt * 1.5); const a = s.alud, f = corta(a.enMarcha / 9e5 || 0) * corta((a.media || 0) / 9), cerca = S(-165, -45, a.frente); if (!s.p.n) a.enMarcha = 0; tiembla = Math.max(tiembla * Math.exp(-dt * 2.6), f * (.25 + .75 * cerca)); let b = null; for (const o of s.bolas) { const v = Math.hypot(o.vx, o.vz); if (!b || v > b.v) b = { v, r: o.r, pan: lado(o.x) }; } son.paso(dt, suenaDedo, b, { fuerza: f, cerca, x: lado(a.x || 0) });
  const q = s.coches.reduce((m, c) => m + c.x + c.z * 1.7, 0); if (Math.abs(q - cocheX) > .15 && !(cuadro % 3)) { cocheX = q; sombraVieja = true; }
  // Si nadie toca, un montoncito se suelta solo y rueda: se entiende sin decirlo
  if (!dedos.size) quieta += dt; if (!calma && s.fase === 'calma' && vistas < 3 && !s.bolas.length && quieta > (vistas ? 16 : 1.1) && usado < 6) { quieta = 0; const m = s.montones.filter(o => o.vivo && Math.abs(o.x) < 24 * Math.max(.6, W / H) && o.z < -80); if (m.length) { const o = vistas ? m[Math.random() * m.length | 0] : m.sort((a, b) => a.z - b.z)[0], k = s.coge(o.x, o.z, 1); if (k) { k.dedo = null; k.vz = 3.2; k.vx = o.x > 0 ? -1.2 : 1.2; } } vistas++; } }
function cuadra(t) { requestAnimationFrame(cuadra); if (window.nevada?.para) return; const real = (t - antes) / 1000; antes = t; if (real > .5 || real <= 0) return;
  // Si el aparato no llega, baja la calidad; nunca la sube, para que no baile
  suma += real; if (++cuenta === 40) { const f = 40 / suma; if (ver) ver.textContent = `${f.toFixed(0)} fps · calidad ${nivel} · ${W}×${H} · física ${(sumaF / 40).toFixed(1)} ms`; if (!Q.has('q') && f < 38 && nivel > 0 && ++lentos > (f < 24 ? 0 : 1)) { nivel--; lentos = 0; mide(); } cuenta = suma = sumaF = 0; }
  avanza(Math.min(1 / 24, Math.max(1 / 144, real))); pinta(real); }
addEventListener('resize', mide); mide(); estrena(); encuadra(0);
// Para las pruebas: con ?para no corre solo. nevada.corre(segundos, cada paso) adelanta y nevada.pinta() dibuja
window.nevada = { para: Q.has('para'), get s() { return s; }, get nivel() { return nivel; }, enPantalla, toca: (x, y) => toca(x, y), empieza, suelta, dedos, corre(seg, f, paso = 1 / 30) { for (let i = 0, n = Math.round(seg / paso); i < n; i++) { f?.(i * paso, paso); avanza(paso); } }, pinta() { olvida = 0; for (let i = 0; i < 3; i++) pinta(1 / 60); const px = new Uint8Array(4); g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, px); return g.getError(); }, mota, mira(t) { tiempo = t; } };
pinta(1 / 60); document.body.classList.add('lista'); requestAnimationFrame(t => { antes = t; requestAnimationFrame(cuadra); });
