// De los 21 puntos del modelo a lo que manda cada dedo.
// 1) ángulo con signo de cada articulación, en el plano en que se dobla ese dedo; 2) cinemática directa: cuánto sube la yema con esos
// ángulos; 3) calibración con la mano abierta y cerrada; 4) separación de los dedos que se arrastran; 5) filtro.
import { clamp, mix, suave, hacia, menos, mas, por, dot, cruz, largo, unit, mediana } from './util.js';
import { Eje } from './filtro.js';
export const DEDOS = [[1, 2, 3, 4], [5, 6, 7, 8], [9, 10, 11, 12], [13, 14, 15, 16], [17, 18, 19, 20]];
export const NOMBRE = ['pulgar', 'índice', 'corazón', 'anular', 'meñique'];
const G = 180 / Math.PI, FAL = [[.5, .3, .24], [.56, .34, .25], [.49, .31, .23], [.36, .22, .19]];      // falanges de una mano media, en largos de palma

// El modelo acierta mucho en la imagen (x, y) y poco en la profundidad (z). Por eso el ángulo no se saca de la z: se sabe cuánto mide
// cada falange, se ve cuánto de ella queda a lo largo de la palma, y el ángulo es el arco coseno. Medidas en el LEEME.
export function puntos(h, aspecto, espejo) { return h.l.map(p => [(espejo ? 1 - p[0] : p[0]) * aspecto, 1 - p[1], -p[2] * aspecto]); }      // y hacia arriba, z hacia la cámara, en alturas de vídeo
export function marco(P, der) {      // y: de la muñeca a los nudillos; x: del índice al meñique; n: sale por el dorso. e2, y2: largo y eje de la palma en la imagen
  const c = por(mas(mas(P[5], P[9]), mas(P[13], P[17])), .25), d = menos(c, P[0]), y = unit(d), x0 = menos(P[17], P[5]), x = unit(mas(x0, y, -dot(x0, y))), e2 = Math.hypot(d[0], d[1]) || 1e-6;
  return { x, y, n: por(cruz(x, y), der ? 1 : -1), y2: [d[0] / e2, d[1] / e2], e2, ancho: Math.hypot(x0[0], x0[1]) / e2 };
}
export const proyecta = (P, M) => [1, 2, 3, 4].map(f => [0, 1, 2].map(k => { const a = P[DEDOS[f][k]], b = P[DEDOS[f][k + 1]]; return ((b[0] - a[0]) * M.y2[0] + (b[1] - a[1]) * M.y2[1]) / M.e2; }));
// Ángulos en grados: [pulgar: cierre de la base, 1.ª y 2.ª articulación; resto: nudillo, media, punta]. Crecen hacia la palma. L: largo de tus falanges
export function angulos(P, M, L) {
  const ang = (a, b) => G * Math.acos(clamp(dot(unit(a), unit(b)), -1, 1)), T = menos(P[4], P[1]), A = [[60 - G * Math.atan2(-dot(T, M.x), dot(T, M.y)), ang(menos(P[2], P[1]), menos(P[3], P[2])), ang(menos(P[3], P[2]), menos(P[4], P[3]))]], pr = proyecta(P, M);
  for (let f = 1; f < 5; f++) { let s = 0; A.push(pr[f - 1].map((v, k) => { const t = Math.max(s - 12, G * Math.acos(clamp(v / L[f - 1][k], -1, 1))), a = t - s; s = t; return a; })); } return A;
}
// Un dedo a medio doblar es un hilo a medio subir: altura de la yema (−1 estirado … +) calculada con sus tres ángulos
export function altura(A, L) { return A.map((a, f) => { if (!f) return .6 * a[0] / 46 + .4 * a[1] / 28; const l = L[f - 1], t = l[0] + l[1] + l[2]; let s = 0, h = 0; for (let k = 0; k < 3; k++) { s += a[k]; h -= Math.cos(s / G) * l[k] / t; } return h; }); }

// Lo que se arrastra cada dedo cuando doblas el de al lado, en una mano media. Se afina solo mientras juegas.
//            quien se mueve → [pul, ind, cor, anu, meñ]
const ARRASTRE = [[1, 0, 0, 0, 0], [0, 1, .1, .03, 0], [0, .1, 1, .22, .06], [0, .03, .22, 1, .42], [0, 0, .06, .45, 1]];
const POR_DEFECTO = { k0: [.38, -.97, -.97, -.97, -.97], k1: [1.32, .32, .36, .36, .36], L: FAL, esc: .2, a0: null, a1: null, propia: false };
function resuelve(M, b) { const n = 5, A = M.map((r, i) => [...r, b[i]]); for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) { const q = A[j][i] / A[i][i]; for (let k = i; k <= n; k++) A[j][k] -= q * A[i][k]; } const x = Array(n).fill(0); for (let i = n - 1; i >= 0; i--) { let s = A[i][n]; for (let k = i + 1; k < n; k++) s -= A[i][k] * x[k]; x[i] = s / A[i][i]; } return x; }
export class Separa {
  constructor() { this.R = ARRASTRE.map(r => [...r]); this.y = null; this.n = { 34: 0, 43: 0 }; this.pon(); }
  pon() { this.T = this.R.map((_, i) => this.R.map(r => r[i])); this.puno = resuelve(this.T, [1, 1, 1, 1, 1]).map(v => Math.max(.4, v)); }
  // Aprende de tu mano: si el anular manda y el meñique solo lo sigue, la proporción entre los dos es tu arrastre
  aprende(u) { const p = this.y; this.y = [...u]; if (!p) return; for (const [a, b] of [[3, 4], [4, 3]]) { const da = u[a] - p[a], db = u[b] - p[b], otros = Math.abs(u[1] - p[1]); if (Math.abs(da) < .035 || otros > .5 * Math.abs(da)) continue; const q = db / da; if (q < -.05 || q > .92) continue; const k = 10 * a + b, g = .05 / (1 + this.n[k] * .004); this.n[k]++; this.R[a][b] = clamp(this.R[a][b] + (clamp(q, .1, .8) - this.R[a][b]) * g * clamp(Math.abs(da) / .1), .1, .72); this.pon(); } }
  // El puño entero sigue siendo 1 en todos; un dedo solo llega también a 1
  pasa(u) { const v = resuelve(this.T, u); const s = clamp((u[1] + u[2] + u[3] + u[4]) / 4); return v.map((x, i) => i ? x / mix(1, this.puno[i], suave(.35, .95, s)) : x); }
}
// deja quietos los hilos con la mano relajada, sin escalón: los primeros grados cuentan poco
const curva = x => x <= 0 ? 0 : Math.min(1.25, 1.05 * x * x / (x + .05));

export class Mano {
  constructor(id = 0) { this.id = id; this.cal = structuredClone(POR_DEFECTO); this.sep = new Separa(); this.compensa = true;
    this.f = [0, 1, 2, 3, 4].map(() => new Eje({ ruido: .012, calma: .5, brio: 90, v0: .8 })); this.fx = new Eje({ ruido: .0012, calma: .06, brio: 14, v0: .1 }); this.fy = new Eje({ ruido: .0012, calma: .06, brio: 14, v0: .1 });
    this.fa = new Eje({ ruido: .8, calma: 30, brio: 2600, v0: 40 }); this.fc = new Eje({ ruido: 1.6, calma: 20, brio: 1200, v0: 60 }); this.fg = new Eje({ ruido: 1.6, calma: 20, brio: 1200, v0: 60 }); this.fe = [1, 1, 1, 1, 1]; this.suelto = [0, 0, 0, 0, 0]; this.olvida(); }
  olvida() { this.on = false; this.voto = 0; this.t = -1e9; for (const e of [...this.f, this.fx, this.fy, this.fa, this.fc, this.fg]) e.olvida(); this.sep.y = null; this.fe.fill(1); this.suelto.fill(0); this.P = null; this.inq = [0, 0, 0, 0, 0]; this.sal = null; this.base = [0, 0, 0, 0, 0]; this.crudo = null; this.up = null; this.sos = [null, null, null, null, null]; }
  // h: una mano del modelo. ts: instante de la imagen (ms). Devuelve la lectura en bruto
  mide(h, ts, aspecto = 4 / 3, espejo = true) {
    const P = puntos(h, aspecto, espejo), nueva = !this.on, dt = clamp((ts - this.t) / 1000, .001, .25);
    // ¿Izquierda o derecha? Un puño visto por el dorso parece la mano contraria: con la mano cerrada no se vota
    const cerrada = this.uu ? (this.uu[1] + this.uu[2] + this.uu[3] + this.uu[4]) / 4 : 0, dice = (h.left ? -1 : 1) * clamp((h.score - .5) * 2);
    if (nueva) this.voto = 6 * (h.left ? -1 : 1); else this.voto = clamp(this.voto + dice * (1 - suave(.2, .4, cerrada)) * dt * 12, -8, 8);
    this.der = this.der === undefined || nueva ? this.voto > 0 : this.der ? this.voto > -4 : this.voto > 4;
    const M = marco(P, this.der !== espejo); this.M = M; this.dorso = M.n[2];      // > 0: vemos el dorso
    const C = this.cal, A = angulos(P, M, C.L), k = altura(A, C.L), b = this.base, u = k.map((v, i) => { const q = (v - C.k0[i]) / (C.k1[i] - C.k0[i]);      // al inclinar la muñeca cambia lo que parece «estirado»: esa línea base se sigue, deprisa hacia abajo y muy despacio hacia arriba
      b[i] = clamp(q < b[i] ? hacia(b[i], q, dt, .35) : hacia(b[i], q, dt, q < .15 ? 3 : 40), -.3, .3); return (q - b[i]) / (1 - b[i]); }); this.k = k; this.uu = u;
    this.confia(P, M, h, dt, aspecto);
    // Tapar un dedo estirado lo «encoge» en un solo fotograma y ahí se queda clavado. Un dedo de verdad pasa por el camino
    const quietos = i => !this.up || u.every((v, j) => !j || j === i || Math.abs(v - this.up[j]) < .1);
    for (let i = 1; i < 5; i++) { const p = this.up ? this.up[i] : u[i], c = this.sos[i]; if (!c && dt < .045 && p < .1 && u[i] - p > .3 && u[i] < .75 && quietos(i)) this.sos[i] = { v: u[i], n: 0 }; else if (c) { c.n++; if (u[i] < .15 || u[i] > .8 || c.n > 45 || Math.abs(u[i] - c.v) > (c.n > 3 ? .22 : .12)) this.sos[i] = null; } if (this.sos[i]?.n > 1) this.fe[i] = Math.min(this.fe[i], .3); } this.up = u;
    if (!nueva) this.sep.aprende(u); const s = (this.compensa ? this.sep.pasa(u) : u).map(curva); this.crudo = s;
    for (let i = 0; i < 5; i++) if (this.fe[i] > .5) this.f[i].mide(s[i], ts, this.sos[i] ? .6 : this.fe[i]);
    let cx = 0, cy = 0; for (const i of [0, 5, 9, 13, 17]) { cx += P[i][0] / 5; cy += P[i][1] / 5; } this.fx.mide(cx, ts); this.fy.mide(cy, ts);
    const ali = G * Math.atan2(M.y[0], -M.y[1]); this.fa.mide(ali, ts); this.fc.mide(G * Math.asin(clamp(M.y[2], -1, 1)), ts); this.fg.mide(G * Math.atan2(M.n[0], Math.max(.05, M.n[2])), ts);
    this.esc = nueva ? M.e2 : hacia(this.esc, M.e2, dt, .25); this.A = A; this.P = P; this.t = ts; this.on = true; this.nota = h.score; return { A, k, u, s };
  }
  // Confianza por dedo: puntos fuera del cuadro, puntos que bailan solos o un pulgar que apunta a la cámara
  confia(P, M, h, dt, asp) {
    for (let f = 0; f < 5; f++) { const c = DEDOS[f], ab = 1 - suave(.45, .75, this.crudo ? this.crudo[f] : 0); let q = 1;
      for (const i of c.slice(1)) { const m = Math.min(P[i][0] / asp, 1 - P[i][0] / asp, P[i][1], 1 - P[i][1]); q = Math.min(q, suave(-.02, .015, m)); }
      if (this.P) { let e = 0; for (const i of [c[2], c[3]]) { const a = this.P[i], b = this.P2 ? this.P2[i] : a; e += Math.hypot(P[i][0] - 2 * a[0] + b[0], P[i][1] - 2 * a[1] + b[1]) / 2; } e /= M.e2; this.inq[f] = hacia(this.inq[f], Math.min(e, 1), dt, .09); q *= 1 - ab * suave(.4, .7, this.inq[f]); }
      if (!f) q *= 1 - suave(.38, .55, -M.x[2]);
      q *= suave(.35, .6, h.score); this.fe[f] = q < this.fe[f] ? hacia(this.fe[f], q, dt, .025) : hacia(this.fe[f], q, dt, .22); } this.P2 = this.P;
  }
  // Estado en el instante t (ms), ya filtrado y algo adelantado para compensar lo que ha tardado la cámara
  lee(t, dt, maxH = .09) {
    const h = clamp((t - this.t) / 1000, 0, maxH), cierre = this.crudo ? (this.crudo[1] + this.crudo[2] + this.crudo[3] + this.crudo[4]) / 4 : 0, viva = this.on && t - this.t < (this.margen || 280) + 350 * suave(.5, .8, cierre);      // el puño visto de dorso se pierde a ratos: se le da más margen
    for (let i = 0; i < 5; i++) this.suelto[i] = this.fe[i] > .4 && viva ? hacia(this.suelto[i], 0, dt, .18) : hacia(this.suelto[i], 1, dt, .45);      // tapado: el hilo se afloja despacio; al volver, se recoge sin tirón
    const n = { tira: this.f.map((e, i) => mix(clamp(e.x + clamp(e.lee(h) - e.x, -.4, .4), 0, 1.12), 0, this.suelto[i])), x: this.fx.lee(h), y: this.fy.lee(h), ali: this.fa.lee(h), cab: this.fc.lee(h), gui: this.fg.lee(h), viva, esc: this.esc, der: this.der, dorso: this.dorso };
    // las correcciones entran repartidas en un par de fotogramas, no de golpe
    if (this.sal) { const s = this.sal, k = 1 - Math.exp(-dt / .012); for (const c of ['x', 'y', 'ali', 'cab', 'gui']) n[c] = mix(s[c], n[c], k); n.tira = n.tira.map((v, i) => mix(s.tira[i], v, k)); } return this.sal = n;
  }
}

// Calibración de 5 segundos: mano abierta y mano cerrada. Usa medianas, así que un parpadeo no la estropea
export class Calibra {
  constructor() { this.a = []; this.b = []; }
  // fase 0: abierta, 1: cerrada
  suma(fase, m) { (fase ? this.b : this.a).push({ A: m.A, P: m.P, M: m.M, p: proyecta(m.P, m.M).flat() }); }
  cierra(cal) {
    if (this.a.length < 4 || this.b.length < 4) return { ok: false, por: 'pocos' }; const L = FAL.map((l, f) => l.map((v, k) => clamp(1.03 * mediana(this.a.map(x => x.p[f * 3 + k])), v * .72, v * 1.35))), med = (Q, f, i) => mediana(Q.map(x => x[f][i]));      // largo de tus falanges, con la mano abierta
    for (const x of [...this.a, ...this.b]) { x.A = angulos(x.P, x.M, L); x.k = altura(x.A, L); x.A = x.A.flat(); }
    const k0 = [0, 1, 2, 3, 4].map(i => med(this.a, 'k', i)), k1 = [0, 1, 2, 3, 4].map(i => med(this.b, 'k', i)), D = POR_DEFECTO, falla = [];
    // un dedo que no ha llegado a cerrarse se queda con el recorrido medio
    for (let i = 0; i < 5; i++) { const r = k1[i] - k0[i], m = D.k1[i] - D.k0[i]; if (!(r > .45 * m)) { falla.push(i); if (Math.abs(k0[i] - D.k0[i]) > .5 * m) k0[i] = D.k0[i]; k1[i] = k0[i] + m; } }
    if (falla.length > 2) return { ok: false, por: 'cierra', falla };
    Object.assign(cal, { k0, k1, L, a0: [...Array(15)].map((_, i) => med(this.a, 'A', i)), a1: [...Array(15)].map((_, i) => med(this.b, 'A', i)), esc: mediana(this.a.map(x => x.M.e2)), propia: true }); return { ok: true, falla };
  }
}
