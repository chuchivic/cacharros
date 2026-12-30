// El obrero de los rebotes. Le llega dónde hay una bombilla y devuelve, para cada punto de recogida, cuánta luz rebotada le ha llegado ya
// en cada momento. No sigue rayos de luz: el taller dejó apuntado qué parche ve a cuál, y aquí solo se reparte, con el retraso de cada trecho.
import { arbol } from './bvh.js';
import { abre } from './datos.js';
export const PASO = .25, CUBOS = 48, ANCHO = 2016; // cada cubo es la luz que llega en un cuarto de metro de camino; 42 puntos por fila
let D, rayo, tarda, peso, tardaR, pesoR, ag;
// Lo que tarda y lo que pesa cada enlace no depende de la bombilla: se calcula una vez
function enlaces() { const { nf, ng, nr, fPos, gPos, rPos, lpIni, lpId, lpW, lrIni, lrId, lrW, fGrupo, fArea } = D, f = (n, ini, id, w, C, min) => { const t = new Uint8Array(id.length), p = new Float32Array(id.length); for (let j = 0; j < n; j++) for (let e = ini[j]; e < ini[j + 1]; e++) { const i = id[e], a = i < nf ? fPos : gPos, q = (i < nf ? i : i - nf) * 3; t[e] = Math.max(min, Math.min(200, Math.round(Math.hypot(a[q] - C[j * 3], a[q + 1] - C[j * 3 + 1], a[q + 2] - C[j * 3 + 2]) / PASO))); p[e] = (w[e] / 255) ** 2; } return [t, p]; };
  [tarda, peso] = f(nf, lpIni, lpId, lpW, fPos, 1); [tardaR, pesoR] = f(nr, lrIni, lrId, lrW, rPos, 0); ag = new Float32Array(ng); for (let j = 0; j < nf; j++) ag[fGrupo[j]] += fArea[j]; }
function reparte(B) { const { nf, ng, nr } = D, K = CUBOS, nt = nf + ng, L = new Float32Array(nt * K * 3), E = new Float32Array(nf * K * 3), mu = D.fMu, col = D.fCol;
  // 1. Lo que cada parche recibe derecho de la bombilla
  for (let j = 0; j < nf; j++) for (let k = 0; k < 4; k++) { const q = (j * 4 + k) * 6, dx = B[0] - mu[q], dy = B[1] - mu[q + 1], dz = B[2] - mu[q + 2], d = Math.hypot(dx, dy, dz), c = (dx * mu[q + 3] + dy * mu[q + 4] + dz * mu[q + 5]) / d; if (c <= 0 || d > K * PASO - 1) continue;
    if (rayo(mu[q], mu[q + 1], mu[q + 2], dx / d, dy / d, dz / d, Math.max(.01, d - .045), true)) continue; const e = c / (d * d + .01) / 4, t = d / PASO, i = t | 0, f = t - i; for (let r = 0; r < 3; r++) { E[(j * K + i) * 3 + r] += e * (1 - f) * col[j * 3 + r]; E[(j * K + i + 1) * 3 + r] += e * f * col[j * 3 + r]; } }
  // 2. De parche en parche. Se avanza cubo a cubo: como todo trecho tarda, cada cubo solo depende de los anteriores y salen todos los rebotes de una pasada
  const { lpIni, lpId, fGrupo, fArea } = D;
  for (let n = 0; n < K; n++) { for (let j = 0; j < nf; j++) { let r = 0, g = 0, b = 0; for (let e = lpIni[j], f = lpIni[j + 1]; e < f; e++) { const a = n - tarda[e]; if (a < 0) continue; const q = (lpId[e] * K + a) * 3, w = peso[e]; r += w * L[q]; g += w * L[q + 1]; b += w * L[q + 2]; }
      const o = (j * K + n) * 3; L[o] = E[o] + r * col[j * 3]; L[o + 1] = E[o + 1] + g * col[j * 3 + 1]; L[o + 2] = E[o + 2] + b * col[j * 3 + 2]; const G = ((nf + fGrupo[j]) * K + n) * 3, w = fArea[j] / ag[fGrupo[j]]; L[G] += L[o] * w; L[G + 1] += L[o + 1] * w; L[G + 2] += L[o + 2] * w; } }
  // 3. Lo que recoge cada punto, sumado desde el principio: así el dibujo solo tiene que mirar «cuánta ha llegado ya»
  const { lrIni, lrId } = D, filas = Math.ceil(nr / (ANCHO / K)), S = new Uint16Array(ANCHO * filas * 4), h = new Float32Array(K * 3);
  for (let j = 0; j < nr; j++) { h.fill(0); for (let e = lrIni[j]; e < lrIni[j + 1]; e++) { const t = tardaR[e], w = pesoR[e], o = lrId[e] * K * 3; for (let n = t * 3, i = o, f = K * 3; n < f; n++, i++) h[n] += w * L[i]; }
    let r = 0, g = 0, b = 0; for (let n = 0; n < K; n++) { r += h[n * 3]; g += h[n * 3 + 1]; b += h[n * 3 + 2]; const o = (j * K + n) * 4; S[o] = media(r); S[o + 1] = media(g); S[o + 2] = media(b); S[o + 3] = 15360; } }
  return { S, filas }; }
// Dónde da el dedo. Si da en el espejo, el rayo sigue por el reflejo
function choca(o, d) { const E = D.espejo, k = (E.z - o[2]) / d[2], x = o[0] + d[0] * k, y = o[1] + d[1] * k; let h = rayo(...o, ...d); if (d[2] < 0 && k > 0 && Math.abs(x - E.x) < E.w / 2 && Math.abs(y - E.y) < E.h / 2 && (!h || h.t > k - .002)) { o = [x, y, E.z + .001]; d = [d[0], d[1], -d[2]]; h = rayo(...o, ...d); } if (!h || h.t > 9) return {};
  const [a, b, c] = [0, 1, 2].map(i => D.tri[h.tri * 3 + i] * 3), P = D.pos, u = [0, 1, 2].map(i => P[b + i] - P[a + i]), v = [0, 1, 2].map(i => P[c + i] - P[a + i]); let n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; const l = Math.hypot(...n) * (n[0] * d[0] + n[1] * d[1] + n[2] * d[2] > 0 ? -1 : 1); n = n.map(q => q / l); return { p: o.map((q, i) => q + d[i] * h.t), nor: n }; }
const f32 = new Float32Array(1), u32 = new Uint32Array(f32.buffer); const media = x => { if (x < 6.2e-5) return 0; f32[0] = Math.min(x, 6e4); const u = u32[0]; return ((u >> 23) - 112 << 10) | (u >> 13 & 1023); };
export async function prepara(buf) { D = abre(buf); const t = performance.now(); enlaces(); rayo = arbol(D.pos, D.tri).rayo; return performance.now() - t; }
export { reparte, D };
if (typeof WorkerGlobalScope != 'undefined') onmessage = async e => { const { tipo, buf, pos, k, n } = e.data; if (tipo == 'datos') { const ms = await prepara(buf); postMessage({ tipo: 'listo', ms }); } else if (tipo == 'rayo') postMessage({ tipo: 'rayo', n, ...choca(e.data.o, e.data.d) }); else { const t = performance.now(), r = reparte(pos); postMessage({ tipo: 'luz', k, n, ...r, ms: performance.now() - t }, [r.S.buffer]); } };
