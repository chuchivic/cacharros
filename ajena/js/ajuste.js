// De los 21 puntos del modelo a la mano mecánica. Se busca la postura (28 grados de libertad) que mejor pone cada articulación encima de su punto,
// con tus longitudes fijas y sin salir nunca de los topes. La profundidad del modelo solo decide hacia dónde se dobla; cuánto, lo dicen las longitudes.
import { M3, clamp, mix, suave, mas, menos, por, dot, cruz, largo, unit, mediana, hacia } from './util.js';
import { directa, copia, MEDIA, NP, PUL, DED, MIN, MAX, REPOSO, HOLG, HUECO, G, DEDOS, pivoteMeta } from './esqueleto.js';
import { Eje } from './filtro.js';
import { yemas, contacto } from './gestos.js';
const HUESOS = [[0, 5], [0, 9], [0, 17], [5, 17], [1, 2], [2, 3], [3, 4], [5, 6], [6, 7], [7, 8], [9, 10], [10, 11], [11, 12], [13, 14], [14, 15], [15, 16], [17, 18], [18, 19], [19, 20]];
const S2 = .022, SZ = .26, NR = 42 + HUESOS.length + NP * 2 + 8;
const J = new Float64Array(NR * NP), R = new Float64Array(NR), A = new Float64Array(NP * NP), gr = new Float64Array(NP), L = new Float64Array(NP * NP), tmp = {}, tmp2 = {};

// Cámara: sin saber la lente se supone una normal. x derecha, y arriba, z hacia quien mira; focal en alturas de imagen
export const focal = asp => .86 * Math.max(1, asp);

export class Postura { constructor() { this.th = Float64Array.from(REPOSO); this.R = M3.I(); this.t = [0, 0, -5]; this.s = 1; } copia() { const p = new Postura(); p.th.set(this.th); p.R = [...this.R]; p.t = [...this.t]; p.s = this.s; return p; } }
const aCam = (q, v) => mas(M3.v(q.R, [q.s * v[0], v[1], v[2]]), q.t), dirCam = (q, v) => M3.v(q.R, [q.s * v[0], v[1], v[2]]);
export function puntosCam(q, prop, sal = {}) { directa(prop, q.th, sal); sal.C = sal.P.map(v => aCam(q, v)); return sal; }
export const proyecta = (c, f, asp) => [.5 + f * c[0] / -c[2] / asp, .5 - f * c[1] / -c[2]];

// O: {x, y: imagen centrada en alturas (y arriba), z: seno de la inclinación de cada hueso, w: confianza por punto, esc: palma en alturas}
function evalua(q, prop, O, f, ref, der) {
  const s = puntosCam(q, prop, der ? tmp : tmp2), C = s.C, e = 1 / (S2 * O.esc); let n = 0, c = 0; if (der) { J.fill(0); }
  const dP = der ? s.D || (s.D = Array.from({ length: 21 }, () => new Float64Array(NP * 3))) : null;
  if (der) for (let i = 0; i < 21; i++) { const D = dP[i]; D.fill(0); D[0] = 1; D[NP + 1] = 1; D[2 * NP + 2] = 1; const r = menos(C[i], q.t); for (let k = 0; k < 3; k++) { const w = [+(k === 0), +(k === 1), +(k === 2)], v = cruz(w, r); D[3 + k] = v[0]; D[NP + 3 + k] = v[1]; D[2 * NP + 3 + k] = v[2]; } }
  if (der) { const pon = (i, k, v) => { const u = dirCam(q, v), D = dP[i]; D[k] = u[0]; D[NP + k] = u[1]; D[2 * NP + k] = u[2]; };
    for (let k = PUL; k < NP; k++) { const [w, o, a, b] = s.E[k]; for (let i = a; i <= b; i++) pon(i, k, cruz(w, menos(s.P[i], o))); }
    for (let g = 2; g < 4; g++) { const o = pivoteMeta(prop, g); for (let i = 5 + 4 * g; i < 9 + 4 * g; i++) pon(i, 6, cruz([-HUECO[g], 0, 0], menos(s.P[i], o))); } }
  for (let i = 0; i < 21; i++) {      // encaje en la imagen, sin que un punto disparatado mande
    const z = Math.min(-.2, C[i][2]), iz = -1 / z, u = f * C[i][0] * iz, v = f * C[i][1] * iz, ru = (u - O.x[i]) * e, rv = (v - O.y[i]) * e, m = Math.hypot(ru, rv), w = O.w[i] * (m > 5 ? Math.sqrt(5 / m) : 1); R[n] = ru * w; R[n + 1] = rv * w; c += O.w[i] ** 2 * (m > 5 ? 10 * m - 25 : m * m);
    if (der) { const D = dP[i]; for (let k = 0; k < NP; k++) { const dz = D[2 * NP + k]; J[n * NP + k] = (f * D[k] * iz + u * iz * dz) * e * w; J[(n + 1) * NP + k] = (f * D[NP + k] * iz + v * iz * dz) * e * w; } } n += 2;
  }
  for (let h = 0; h < HUESOS.length; h++) { const [a, b] = HUESOS[h], d = menos(C[b], C[a]), l = largo(d) || 1, w = O.wz[h] / SZ, r = (d[2] / l - O.z[h]); const m = Math.abs(r * w), k2 = m > 1.6 ? Math.sqrt(1.6 / m) : 1; R[n] = r * w * k2; c += m > 1.6 ? 3.2 * m - 2.56 : m * m; if (der) for (let k = 0; k < NP; k++) J[n * NP + k] = (dP[b][2 * NP + k] - dP[a][2 * NP + k]) / l * w * k2; n++; }
  for (let k = 6; k < NP; k++) { const w = 1 / HOLG[k]; let r = (q.th[k] - REPOSO[k]) * w; R[n] = r; c += r * r; if (der) J[n * NP + k] = w; n++; if (ref) { const v = ref.w[k]; r = (q.th[k] - ref.th[k]) * v; R[n] = r; c += r * r; if (der) J[n * NP + k] = v; n++; } }
  for (let g = 0; g < 4; g++) { const k = DED(g), w = 1 / (14 * G), r = (q.th[k + 3] - .62 * q.th[k + 2]) * w; R[n] = r; c += r * r; if (der) { J[n * NP + k + 3] = w; J[n * NP + k + 2] = -.62 * w; } n++;      // la punta no se dobla sola: sigue a la media
    { const m = q.th[k], w2 = 1 / (42 * G), a = m > 0 ? 1.05 : 0, r2 = (q.th[k + 2] - a * m) * w2; R[n] = r2; c += r2 * r2; if (der) { J[n * NP + k + 2] = w2; J[n * NP + k] = -a * w2; } n++; } }      // al empezar a cerrar no se ve cuál de las dos dobla: van juntas
  if (O.toca) {      // el pulgar toca una yema: en la mano dibujada también, aunque la profundidad del modelo diga otra cosa
    const i = O.toca.i, d = menos(C[4], C[i]), l = largo(d) || 1e-6, w = O.toca.w / .035, r = (l - .175) * w, m = Math.abs(r), k2 = m > 6 ? Math.sqrt(6 / m) : 1; R[n] = r * k2; c += m > 6 ? 12 * m - 36 : r * r; if (der) for (let k = 0; k < NP; k++) J[n * NP + k] = (d[0] * (dP[4][k] - dP[i][k]) + d[1] * (dP[4][NP + k] - dP[i][NP + k]) + d[2] * (dP[4][2 * NP + k] - dP[i][2 * NP + k])) / l * w * k2; n++; }
  return { c, n };
}
function chol(N, idx, lam, x) {
  for (let i = 0; i < N; i++) for (let j = 0; j <= i; j++) { let s = A[idx[i] * NP + idx[j]]; if (i === j) s += lam * (s + 1e-3); for (let k = 0; k < j; k++) s -= L[i * NP + k] * L[j * NP + k]; if (i === j) { if (s <= 1e-12) return false; L[i * NP + i] = Math.sqrt(s); } else L[i * NP + j] = s / L[j * NP + j]; }
  for (let i = 0; i < N; i++) { let s = -gr[idx[i]]; for (let k = 0; k < i; k++) s -= L[i * NP + k] * x[k]; x[i] = s / L[i * NP + i]; } for (let i = N - 1; i >= 0; i--) { let s = x[i]; for (let k = i + 1; k < N; k++) s -= L[k * NP + i] * x[k]; x[i] = s / L[i * NP + i]; } return true;
}
const xs = new Float64Array(NP);
export function ajusta(q, prop, O, f, ref, vueltas = 6) {
  let lam = 1e-3, { c, n } = evalua(q, prop, O, f, ref, true), it = 0;
  for (; it < vueltas; it++) {
    A.fill(0); gr.fill(0); for (let r = 0; r < n; r++) { const o = r * NP, v = R[r]; for (let i = 0; i < NP; i++) { const a = J[o + i]; if (!a) continue; gr[i] += a * v; for (let j = 0; j <= i; j++) A[i * NP + j] += a * J[o + j]; } }
    const idx = []; for (let i = 0; i < NP; i++) { if (i > 5 && ((q.th[i] <= MIN[i] + 1e-6 && gr[i] > 0) || (q.th[i] >= MAX[i] - 1e-6 && gr[i] < 0))) continue; idx.push(i); }      // articulación en su tope: ahí se queda
    let ok = false; for (let k = 0; k < 6; k++) { if (!chol(idx.length, idx, lam, xs)) { lam = Math.max(lam * 8, 1e-3); continue; }
      const p = q.copia(); const g = [0, 0, 0]; idx.forEach((i, m) => { const v = xs[m]; if (i < 3) p.t[i] += clamp(v, -1.5, 1.5); else if (i < 6) g[i - 3] = v; else p.th[i] = clamp(p.th[i] + clamp(v, -.7, .7), MIN[i], MAX[i]); }); const a = largo(g); if (a > 1e-9) p.R = M3.orto(M3.por(M3.eje(por(g, 1 / a), Math.min(a, .8)), p.R)); if (p.t[2] > -1.1) p.t[2] = -1.1;
      const e = evalua(p, prop, O, f, ref, false); if (e.c < c) { const mejora = c - e.c; q.th.set(p.th); q.R = p.R; q.t = p.t; ok = mejora > 1e-4 * c; c = e.c; lam = Math.max(lam * .2, 1e-6); break; } lam *= 6; }
    if (!ok) break; ({ c, n } = evalua(q, prop, O, f, ref, true));
  }
  return { c, it };
}
// Lo que ve el modelo, en las unidades del ajuste
export function observa(h, asp, conf) {
  const x = h.l.map(p => (p[0] - .5) * asp), y = h.l.map(p => .5 - p[1]), z = h.l.map(p => -p[2] * asp), O = { x, y, z: [], wz: [], w: conf || new Array(21).fill(1) };
  const d = (a, b) => Math.hypot(x[a] - x[b], y[a] - y[b], z[a] - z[b]); O.esc = Math.max(.03, (d(0, 9) + d(0, 5) / 1.05 + d(0, 13) / .96 + d(0, 17) / .88) / 4);
  for (const [a, b] of HUESOS) { const l = d(a, b) || 1e-6, w = h.w, wl = Math.hypot(w[b][0] - w[a][0], w[b][1] - w[a][1], w[b][2] - w[a][2]) || 1e-6, zi = (z[b] - z[a]) / l, zw = -(w[b][2] - w[a][2]) / wl; O.z.push(clamp(.75 * zi + .25 * zw, -.98, .98)); O.wz.push(Math.min(O.w[a], O.w[b]) > .5 ? 1 : .35); }
  return O;
}
// Primera postura, sin nada previo: la palma da el sitio y el giro; los dedos arrancan de dos posturas y gana la que mejor encaja
export function arranca(h, prop, O, f, s) {
  const p = i => [O.x[i], O.y[i], -h.l[i][2] * O.asp], y = unit(menos(p(9), p(0))), x0 = menos(p(17), p(5)), xu = unit(mas(x0, y, -dot(x0, y))), x = por(xu, s); let mejor = null;
  for (const c of [.1, .75]) for (const gira of [0, 1]) { const q = new Postura(); q.s = s; q.R = M3.cols(x, y, cruz(x, y)); if (gira) { if (c > .5) continue; const n = M3.col(q.R, 2); if (Math.abs(n[2]) > .85) continue; }      // la inclinación de la palma admite dos soluciones casi iguales
    q.t = [O.x[0] / O.esc, O.y[0] / O.esc, -f / O.esc]; for (let g = 0; g < 4; g++) { const k = DED(g); q.th[k] = c * 80 * G; q.th[k + 2] = c * 95 * G; q.th[k + 3] = c * 55 * G; } const r = ajusta(q, prop, O, f, null, 24); if (!mejor || r.c < mejor.c) mejor = { q, c: r.c }; }
  return mejor;
}

// ---- tus proporciones -------------------------------------------------------------------------------------------------------------
// Con unas cuantas vistas de la mano abierta se alterna: postura con estas longitudes → longitudes que mejor explican esas posturas
export function mideProporciones(muestras, f, s, base = MEDIA, vueltas = 9) {
  const p = copia(base), qs = muestras.map(O => arranca(O.h, p, O, f, s).q), lim = (v, m, a) => clamp(v, m * (1 - a), m * (1 + a));
  for (let it = 0; it < vueltas; it++) {
    const loc = Array.from({ length: 21 }, () => [[], []]), lar = Array.from({ length: 5 }, () => [[], [], []]);
    muestras.forEach((O, m) => { const q = qs[m]; ajusta(q, p, O, f, null, 5); const s3 = puntosCam(q, p), D = s3.C.map((c, i) => { const k = -c[2] / f; return [O.x[i] * k - c[0], O.y[i] * k - c[1], 0]; });
      for (const i of [0, 1, 5, 9, 13, 17]) { const v = M3.tv(q.R, menos(D[i], D[0])); loc[i][0].push(v[0] * q.s); loc[i][1].push(v[1]); }
      DEDOS.forEach((d, g) => { for (let k = 0; k < 3; k++) { const a = d[k], b = d[k + 1], u = unit(menos(s3.C[b], s3.C[a])), pl = 1 - u[2] * u[2]; if (pl > .55) lar[g][k].push(dot(menos(D[b], D[a]), u) / pl); } }); });
    const r = .75; for (const [i, v, m] of [[1, p.cmc, base.cmc], ...[0, 1, 2, 3].map(g => [5 + 4 * g, p.nud[g], base.nud[g]])]) for (const e of [0, 1]) v[e] = clamp(v[e] + r * mediana(loc[i][e]), m[e] - .16, m[e] + .16);
    DEDOS.forEach((d, g) => { for (let k = 0; k < 3; k++) if (lar[g][k].length > 2) p.fal[g][k] = lim(p.fal[g][k] + r * mediana(lar[g][k]), base.fal[g][k], .32); });
    const esc = 1 / Math.hypot(...p.nud[1]); for (const v of [p.cmc, ...p.nud]) for (let e = 0; e < 3; e++) v[e] *= esc; for (const l of p.fal) for (let k = 0; k < 3; k++) l[k] *= esc;
  }
  return p;
}
// ¿Está abierta y de frente? De eso depende que se pueda medir. Cada dedo se compara con lo que mide ese dedo, no con la palma: el meñique nunca llega.
// Con la palma a la cámara los dedos se vencen un poco hacia ella y se ven más cortos: así todavía se miden bien. Una vez empezado se perdona algo más, para que no vaya y venga
const LARGO = [.9, 1, .93, .75];
export function apertura(O, midiendo) {
  const d = (a, b) => Math.hypot(O.x[a] - O.x[b], O.y[a] - O.y[b]); let r = 0; for (let g = 1; g < 5; g++) { const [a, b, c, e] = DEDOS[g]; r += d(a, e) / (d(a, b) + d(b, c) + d(c, e) + 1e-6) * clamp(d(a, e) / O.esc / LARGO[g - 1]) / 4; } const ancho = d(5, 17) / O.esc; return { recta: r, ancho, ok: r > (midiendo ? .68 : .75) && ancho > .5 };
}

// ---- seguimiento ------------------------------------------------------------------------------------------------------------------
let serie = 0;
export class Mano {
  constructor(prop) { this.id = ++serie; this.prop = prop; this.q = null; this.voto = 0; this.contra = 0; this.n = 0; this.t = -1e9; this.act = 0; this.ref = { th: new Float64Array(NP), w: new Float64Array(NP) };
    const e = r => new Eje({ ruido: r, calma: .035, brio: 22, v0: .1 }); this.fx = Array.from({ length: 21 }, () => e(.0009)); this.fy = Array.from({ length: 21 }, () => e(.0009)); this.fz = Array.from({ length: 21 }, () => new Eje({ ruido: .004, calma: .05, brio: 8, v0: .35 })); this.sos = [0, 0, 0, 0, 0]; }
  // h: puntos del modelo; ts: instante de la imagen (ms)
  mide(h, ts, asp, filtra = true, f = focal(asp)) {
    this.f = f; const dt = clamp((ts - this.t) / 1000, .004, .25); this.crudo = h; this.asp = asp;
    if (filtra) { const l = h.l.map((p, i) => { this.fx[i].mide(p[0] * asp, ts); this.fy[i].mide(p[1], ts); this.fz[i].mide(p[2] * asp, ts); return [this.fx[i].x / asp, this.fy[i].x, this.fz[i].x / asp]; }); h = { ...h, l }; }
    const conf = this.confia(h, asp), O = observa(h, asp, conf); O.asp = asp; O.h = h; this.O = O; this.esc = O.esc; const ye = yemas(h, asp, O.esc), kt = contacto(ye); O.toca = kt > .02 ? { i: 8 + 4 * ye.k, w: kt } : null;
    // ¿izquierda o derecha? Votan la etiqueta y, sobre todo, qué mano explica mejor lo que se ve sin salirse de los topes
    // La etiqueta casi nunca falla tres veces seguidas: si contradice a la mano que se lleva, puede ser la otra, y se vuelve a examinar por muy seguro que estuviera
    this.contra = this.q && h.score > .7 && (h.left ? -1 : 1) !== this.q.s ? this.contra + 1 : 0; if (this.contra === 3) this.voto = clamp(this.voto, -1, 1);
    const duda = this.n < 4 || this.contra === 3 || (this.contra > 3 && this.n % 2 === 0) || (this.n % 9 === 0 && Math.abs(this.voto) < 14); if (duda) { const a = arranca(h, this.prop, O, f, 1), b = arranca(h, this.prop, O, f, -1), r = Math.log(b.c / a.c); this.voto = clamp(this.voto + clamp(r * 3, -3, 3) + (h.left ? -1 : 1) * clamp((h.score - .5) * 2) * 1.2, -16, 16); const gana = this.voto >= 0 ? a : b; if (!this.q || (this.q.s > 0) !== this.voto >= 0) { if (!this.q || this.n < 4 || Math.abs(this.voto) > 3) { this.q = gana.q; this.salto = true; } } }
    const q = this.q; let ref = null; if (this.n && !this.salto) { ref = this.ref; ref.th.set(q.th); const s = mix(5, 45, this.act) * G * Math.sqrt(dt / .033); for (let k = 6; k < NP; k++) ref.w[k] = 1 / s; ref.w[6] = 1 / mix(.05, .4, this.act); }
    let r = ajusta(q, this.prop, O, f, ref, 7); const e = this.error();
    if (e > .06 || (this.n % 5 === 0 && e > .035) || (O.toca?.w > .8 && this.sepa(O.toca.i) > .34)) { const o = arranca(h, this.prop, O, f, q.s); let sal = 0; if (ref) for (let k = 7; k < NP; k++) sal += ((o.q.th[k] - ref.th[k]) / (40 * G)) ** 2; if ((this.error(o.q) < e * .75 || O.toca?.w > .8) && o.c + sal < r.c * .8) { this.q = o.q; r = ajusta(this.q, this.prop, O, f, ref, 3); } }      // atascado en una postura mala: se vuelve a empezar
    // actividad: 0 en reposo, 1 en un gesto rápido
    if (this.ant) { let v = 0; for (let i = 0; i < 21; i++) v = Math.max(v, Math.hypot(O.x[i] - this.ant[0][i], O.y[i] - this.ant[1][i])); v /= O.esc * dt; const a = suave(.35, 2.2, v); this.act = a > this.act ? a : hacia(this.act, a, dt, .12); } this.ant = [O.x, O.y];
    this.salto = false; this.t = ts; this.n++; this.c = r.c;
    // lo que se dibuja: la misma postura, con cada articulación a velocidad humana. El modelo a veces pasa de abierto a cerrado en un fotograma
    if (!this.vis || this.n < 2) this.vis = this.q.copia(); else { const v = this.vis, d = 1050 * G * dt; for (let k = 6; k < NP; k++) v.th[k] += k === 6 ? (this.q.th[k] - v.th[k]) * .5 : clamp(this.q.th[k] - v.th[k], -d, d); v.R = this.q.R; v.t = this.q.t; v.s = this.q.s; }
    this.J = puntosCam(this.vis, this.prop); return this;
  }
  // tras una ausencia puede volver la otra mano: se empieza sin dar nada por sabido
  olvida() { for (const f of [...this.fx, ...this.fy, ...this.fz]) f.olvida(); this.q = this.vis = this.ant = this.brazo2 = null; this.voto = this.contra = this.n = 0; }
  confia(h, asp) { const w = new Array(21); for (let i = 0; i < 21; i++) { const p = h.l[i], m = Math.min(p[0], 1 - p[0], p[1], 1 - p[1]); w[i] = mix(.12, 1, suave(-.03, .012, m)); } return w; }
  sepa(i) { const C = puntosCam(this.q, this.prop, {}).C; return largo(menos(C[4], C[i])); }
  // distancia media entre lo dibujado y lo medido, en largos de palma
  error(q = this.q) { const C = puntosCam(q, this.prop, {}).C, O = this.O; let s = 0, n = 0; for (let i = 0; i < 21; i++) { const [u, v] = proyecta(C[i], this.f, 1); s += O.w[i] * Math.hypot(u - .5 - O.x[i], .5 - v - O.y[i]); n += O.w[i]; } return s / n / O.esc; }
}
