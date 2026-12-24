// El taller: torno, chapa recortada con bisel, engranajes, tornillos y tubos. Todo acaba en una sola malla;
// cada vértice sabe a qué pieza pertenece y de qué está hecho.
import earcut from '../vendor/earcut/earcut.js';
import { unit, cruz, mas, menos, por, dot, largo } from './util.js';
export const MAT = { laton: 0, acero: 1, azul: 2, pavon: 3, rubi: 4, cuero: 5, oro: 6, cable: 7, geneva: 8, perla: 9, hueso: 11, tendon: 12, venda: 13, madera: 14, nogal: 15, sombra: 16, porcelana: 17, pintada: 18, corteza: 20, hoja: 21, petalo: 22, polen: 23 };
const T2 = Math.PI * 2;
export const PASO = 11;      // pos3 nor3 uv2 pieza mat hueco(0 = metido, 1 = a la vista; +2 = canto pulido)
export class Taller {
  constructor(calidad = 1) { this.v = []; this.i = []; this.piezas = []; this.q = calidad; this.M = null; this.pieza = -1; this.mat = 0; this.ao = 1; }
  // nueva pieza rígida. hueso: a qué va sujeta. orden 0..1: de la muñeca a las yemas. gira: {o, w, ley} eje propio y de qué articulación toma el giro
  nueva(hueso, o = {}) { this.piezas.push({ hueso, orden: o.orden ?? 0, gira: o.gira || null, c: null, ...(o.brote && { brote: o.brote }) }); this.pieza = this.piezas.length - 1; this.en(); return this.pieza; }
  // dónde se trabaja: origen, eje z local, eje x local
  en(o = [0, 0, 0], z = [0, 0, 1], x = null) { z = unit(z); x ||= Math.abs(z[0]) < .9 ? [1, 0, 0] : [0, 1, 0]; x = unit(mas(x, z, -dot(x, z))); this.M = { o, x, y: cruz(z, x), z }; return this; }
  de(mat, ao = 1) { if (mat === 10) this.piezas[this.pieza].sombra = true; this.mat = mat; this.ao = ao; return this; }
  p(p, n, u, w, ao = this.ao) { const { o, x, y, z } = this.M, v = this.v; for (let k = 0; k < 3; k++) v.push(o[k] + x[k] * p[0] + y[k] * p[1] + z[k] * p[2]); for (let k = 0; k < 3; k++) v.push(x[k] * n[0] + y[k] * n[1] + z[k] * n[2]); v.push(u, w, this.pieza, this.mat, ao); return v.length / PASO - 1; }
  t(a, b, c) { this.i.push(a, b, c); }
  // perfil [[radio, altura, hueco?], …] girado sobre z. Los ángulos vivos se quedan vivos
  torno(perf, seg = 24, o = {}) {
    seg = Math.max(8, Math.round(seg * this.q)); const ex = o.ovalo || 1, a0 = o.a0 || 0, a1 = o.a1 || T2, n = perf.length, S = []; for (let k = 0; k < n - 1; k++) { const d = [perf[k + 1][0] - perf[k][0], perf[k + 1][1] - perf[k][1]], l = Math.hypot(...d) || 1; S.push([d[1] / l, -d[0] / l, l]); }
    let len = 0; for (let k = 0; k < n - 1; k++) {
      const junta = (a, b) => b && a[0] * b[0] + a[1] * b[1] > .72 ? [(a[0] + b[0]), (a[1] + b[1])] : a, na = junta(S[k], S[k - 1]), nb = junta(S[k], S[k + 1]), fila = [];
      for (const [q, m, l] of [[perf[k], na, len], [perf[k + 1], nb, len + S[k][2]]]) { const f = [], h = Math.hypot(...m) || 1; for (let i = 0; i <= seg; i++) { const a = a0 + (a1 - a0) * i / seg, c = Math.cos(a), s = Math.sin(a), nn = unit([c * m[0] / h * ex, s * m[0] / h, m[1] / h * ex]); f.push(this.p([c * q[0], s * q[0] * ex, q[1]], nn, a * (o.ru || q[0] || .02), l, (q[2] ?? 1) * this.ao)); } fila.push(f); } len += S[k][2];
      for (let i = 0; i < seg; i++) { const [a, b, c, d] = [fila[0][i], fila[0][i + 1], fila[1][i], fila[1][i + 1]]; if (perf[k][0] > 1e-6) this.t(a, b, d); if (perf[k + 1][0] > 1e-6) this.t(a, d, c); }
    } return this;
  }
  // contorno plano (antihorario) con agujeros, extruido entre z0 y z1 con canto biselado
  placa(cont, agus = [], z0 = 0, z1 = .01, bis = .003, o = {}) {
    const an = p => p.reduce((s, a, i) => { const b = p[(i + 1) % p.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0), aros = [an(cont) < 0 ? [...cont].reverse() : cont, ...agus.map(h => an(h) > 0 ? [...h].reverse() : h)], datos = aros.map(r => {
      const n = r.length, N = r.map((a, i) => { const b = r[(i + 1) % n], d = [b[0] - a[0], b[1] - a[1]], l = Math.hypot(...d) || 1; return [d[1] / l, -d[0] / l]; });
      const dentro = r.map((p, i) => { const a = N[(i + n - 1) % n], b = N[i], c = 1 + a[0] * b[0] + a[1] * b[1], k = bis / Math.max(.45, c); return [p[0] - (a[0] + b[0]) * k, p[1] - (a[1] + b[1]) * k]; }); return { r, N, dentro, n }; });
    const caras = [[z1, 1], ...(o.sinFondo ? [] : [[z0, -1]])];
    for (const [z, sg] of caras) { const plano = [], hs = [], ids = []; datos.forEach((d, k) => { if (k) hs.push(plano.length / 2); for (const p of d.dentro) { plano.push(p[0], p[1]); ids.push(this.p([p[0], p[1], z], o.domo ? unit([(p[0] - (o.cx || 0)) * o.domo, (p[1] - (o.cy || 0)) * o.domo, sg]) : [0, 0, sg], p[0], p[1])); } }); const T = earcut(plano, hs); if (sg > 0 && Taller.espia) { let q = 0; for (let k = 0; k < T.length; k += 3) { const [a, b, c] = [T[k] * 2, T[k + 1] * 2, T[k + 2] * 2]; q += Math.abs((plano[b] - plano[a]) * (plano[c + 1] - plano[a + 1]) - (plano[c] - plano[a]) * (plano[b + 1] - plano[a + 1])) / 2; } Taller.espia(datos[0].dentro, datos.slice(1).map(d => d.dentro), q); } for (let k = 0; k < T.length; k += 3) sg > 0 ? this.t(ids[T[k]], ids[T[k + 2]], ids[T[k + 1]]) : this.t(ids[T[k]], ids[T[k + 1]], ids[T[k + 2]]); }
    for (const [k, d] of datos.entries()) { let len = 0; const ao = k ? .55 : 1; for (let i = 0; i < d.n; i++) { const j = (i + 1) % d.n, m = d.N[i], pr = d.N[(i + d.n - 1) % d.n], si = d.N[j], l = Math.hypot(d.r[j][0] - d.r[i][0], d.r[j][1] - d.r[i][1]), jn = (a, b) => a[0] * b[0] + a[1] * b[1] > .8 ? unit([a[0] + b[0], a[1] + b[1], 0]) : [a[0], a[1], 0], na = jn(m, pr), nb = jn(m, si), quad = (A, B, C, D, NA, NB, NC, ND, cant) => { const q = [this.p(A, NA, len, A[2], cant), this.p(B, NB, len + l, B[2], cant), this.p(C, NC, len + l, C[2], cant), this.p(D, ND, len, D[2], cant)]; this.t(q[0], q[1], q[2]); this.t(q[0], q[2], q[3]); };
      const a = d.r[i], b = d.r[j], ai = d.dentro[i], bi = d.dentro[j], s = Math.SQRT1_2, up = v => [v[0] * s, v[1] * s, s], dn = v => [v[0] * s, v[1] * s, -s], za = z0 + (o.sinFondo ? 0 : bis), zb = z1 - bis;
      quad([a[0], a[1], za], [b[0], b[1], za], [b[0], b[1], zb], [a[0], a[1], zb], na, nb, nb, na, ao * .8 * this.ao); quad([a[0], a[1], zb], [b[0], b[1], zb], [bi[0], bi[1], z1], [ai[0], ai[1], z1], up(na), up(nb), up(nb), up(na), 2 + ao * this.ao); if (!o.sinFondo) quad([ai[0], ai[1], z0], [bi[0], bi[1], z0], [b[0], b[1], za], [a[0], a[1], za], dn(na), dn(nb), dn(nb), dn(na), 2 + ao * this.ao); len += l; } }
    return this;
  }
  tubo(P, r, seg = 8, o = {}) {
    seg = Math.max(5, Math.round(seg * this.q)); const n = P.length, filas = []; let nor = null, len = 0;
    for (let k = 0; k < n; k++) { const t = unit(menos(P[Math.min(n - 1, k + 1)], P[Math.max(0, k - 1)])); nor = nor ? unit(mas(nor, t, -dot(nor, t))) : unit(cruz(t, Math.abs(t[2]) < .9 ? [0, 0, 1] : [1, 0, 0])); const b = cruz(t, nor), R = typeof r === 'function' ? r(k / (n - 1)) : r, f = []; if (k) len += largo(menos(P[k], P[k - 1])); for (let i = 0; i <= seg; i++) { const a = i / seg * T2, c = Math.cos(a), s = Math.sin(a), d = [nor[0] * c + b[0] * s, nor[1] * c + b[1] * s, nor[2] * c + b[2] * s]; f.push(this.p(mas(P[k], d, R), d, i / seg, len / (o.paso || .02))); } filas.push(f); }
    for (let k = 0; k < n - 1; k++) for (let i = 0; i < seg; i++) { const a = filas[k][i], b = filas[k][i + 1], c = filas[k + 1][i], d = filas[k + 1][i + 1]; this.t(a, b, d); this.t(a, d, c); } return this;
  }
  muelle(a, b, R, r, vueltas, seg = 14) { const d = menos(b, a), l = largo(d), t = unit(d), n = unit(cruz(t, Math.abs(t[2]) < .9 ? [0, 0, 1] : [1, 0, 0])), u = cruz(t, n), N = Math.round(vueltas * seg * Math.max(.7, this.q)), P = []; for (let k = 0; k <= N; k++) { const s = k / N, g = s * vueltas * T2; P.push(mas(mas(mas(a, t, l * s), n, Math.cos(g) * R), u, Math.sin(g) * R)); } return this.tubo(P, r, 6); }
  esfera(r, seg = 20, o = {}) { const n = Math.max(6, Math.round(seg * .5)), P = []; for (let k = 0; k <= n; k++) { const a = -Math.PI / 2 + Math.PI * k / n; P.push([Math.max(0, Math.cos(a) * r), Math.sin(a) * r]); } return this.torno(P, seg, o); }
  // tornillo de relojero: cabeza pulida con su ranura. z local = hacia fuera
  tornillo(r, mat = MAT.azul, ang = .6) { const m = this.mat, h = r * .42, w = r * .17, media = s => { const P = [], a0 = Math.asin(w / r), n = Math.max(6, Math.round(9 * this.q)); for (let k = 0; k <= n; k++) { const a = a0 + (Math.PI - 2 * a0) * k / n; P.push([Math.cos(a) * r * s, Math.sin(a) * r * s]); } return P.map(p => [p[0] * Math.cos(ang) - p[1] * Math.sin(ang), p[0] * Math.sin(ang) + p[1] * Math.cos(ang)]); }; this.de(mat); this.placa(media(1), [], h * .25, h, r * .16, { sinFondo: true }); this.placa(media(-1), [], h * .25, h, r * .16, { sinFondo: true }); this.de(mat, .35).torno([[r * .99, 0], [r * .99, h * .3], [0, h * .3]], 16); this.de(m); return this; }
  // cojinete de rubí con su casquillo dorado
  cojinete(r) { const m = this.mat; this.de(MAT.oro).torno([[r * 1.55, -r * .2], [r * 1.55, r * .3], [r * 1.35, r * .48], [r * 1.12, r * .42], [r, r * .1]], 22); this.de(MAT.rubi).torno([[r * 1.02, r * .05], [r * .8, r * .3], [r * .34, r * .34], [r * .26, r * .12]], 18); this.de(MAT.acero).torno([[r * .27, r * .02], [r * .27, r * .5], [r * .12, r * .62], [0, r * .62]], 10); this.de(m); return this; }
  // rueda dentada en el plano xy. radios: cuántos brazos (0 = maciza)
  engranaje(R, dientes, z0, z1, o = {}) {
    const alto = o.alto ?? R * 3.1 / dientes, P = [], pun = o.punta ?? .34, D = this.q < .8 ? [[.0, 0], [.3, 0], [.42, 1], [.42 + pun * .62, 1]] : [[0, 0], [.27, 0], [.36, .55], [.45, 1], [.45 + pun * .55, 1], [.45 + pun * .55 + .09, .55]];
    for (let k = 0; k < dientes; k++) for (const [u, h] of D) { const a = (k + u + (o.fase || 0)) / dientes * T2, r = R - alto + alto * h; P.push([Math.cos(a) * r, Math.sin(a) * r]); }
    const H = [], b = o.brazos ?? 5, ri = R - alto - (o.aro ?? R * .15), rm = o.cubo ?? R * .3; if (b && ri > rm * 1.35) { const w = o.brazo ?? R * .075; for (let k = 0; k < b; k++) { const a0 = k / b * T2, a1 = (k + 1) / b * T2, h = [], n = Math.max(3, Math.round(8 * this.q)); for (let i = 0; i <= n; i++) { const d = Math.asin(w / ri), a = a0 + d + (a1 - a0 - 2 * d) * i / n; h.push([Math.cos(a) * ri, Math.sin(a) * ri]); } for (let i = n >> 1; i >= 0; i--) { const d = Math.asin(Math.min(.95, w / rm)), a = a0 + d + (a1 - a0 - 2 * d) * i / (n >> 1); h.push([Math.cos(a) * rm, Math.sin(a) * rm]); } H.push(h); } }
    this.placa(P, H, z0, z1, o.bisel ?? Math.min((z1 - z0) * .22, alto * .16)); if (o.eje !== false) { const e = o.eje ?? R * .16, m = this.mat; this.de(MAT.acero).torno([[e * 1.5, z1 - .001], [e * 1.5, z1 + e * .5], [e, z1 + e * .7], [e * .4, z1 + e * 1.1], [0, z1 + e * 1.1]], 14); if (o.dos) { const M = this.M; this.torno([[0, z0 - e * 1.1], [e * .4, z0 - e * 1.1], [e, z0 - e * .7], [e * 1.5, z0 - e * .5], [e * 1.5, z0 + .001]], 14); this.M = M; } this.de(m); } return this;
  }
  fin() { const V = new Float32Array(this.v), I = new Uint32Array(this.i), n = V.length / PASO; const s = this.piezas.map(() => [0, 0, 0, 0]); for (let k = 0; k < n; k++) { const o = k * PASO, c = s[V[o + 8]]; c[0] += V[o]; c[1] += V[o + 1]; c[2] += V[o + 2]; c[3]++; } this.piezas.forEach((p, i) => p.c = s[i][3] ? [s[i][0] / s[i][3], s[i][1] / s[i][3], s[i][2] / s[i][3]] : [0, 0, 0]); return { V, I, piezas: this.piezas, n }; }
}
// contornos
export const circulo = (r, n = 28, c = [0, 0], a0 = 0) => Array.from({ length: n }, (_, k) => [c[0] + Math.cos(a0 + k / n * T2) * r, c[1] + Math.sin(a0 + k / n * T2) * r]);
// polígono con las esquinas redondeadas: pts [[x, y, radio], …]
export function redondea(pts, rd = .02, n = 5) { const N = pts.length, S = []; pts.forEach((p, i) => { const a = pts[(i + N - 1) % N], b = pts[(i + 1) % N], u = [a[0] - p[0], a[1] - p[1]], v = [b[0] - p[0], b[1] - p[1]], lu = Math.hypot(...u), lv = Math.hypot(...v), r = Math.min(p[2] ?? rd, lu * .48, lv * .48); if (r < 1e-4) { S.push([p[0], p[1]]); return; } const A = [p[0] + u[0] / lu * r, p[1] + u[1] / lu * r], B = [p[0] + v[0] / lv * r, p[1] + v[1] / lv * r]; for (let k = 0; k <= n; k++) { const t = k / n, s = 1 - t; S.push([s * s * A[0] + 2 * s * t * p[0] + t * t * B[0], s * s * A[1] + 2 * s * t * p[1] + t * t * B[1]]); } }); return S; }
export const caja = (x0, y0, x1, y1, r = .01, n = 4) => redondea([[x0, y0], [x1, y0], [x1, y1], [x0, y1]], r, n);
