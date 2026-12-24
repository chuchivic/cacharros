// Lo que salta al chasquear los dedos o dar una palmada: chispas, polvo de hueso, astillas, esquirlas u hojas.
import { clamp, mix, hacia } from './util.js';
export const TOPE = 260, PASOP = 12;
//        clase: 0 chispa, 1 polvo, 2 astilla, 3 esquirla, 4 hoja, 5 pétalo
const K = [{ g: -4.2, roce: 1.1, vida: [.35, .95] }, { g: .10, roce: .22, vida: [.7, 1.7] }, { g: -4.6, roce: 1.6, vida: [.8, 1.5] }, { g: -5.2, roce: 2.4, vida: [.8, 1.5] }, { g: -1.7, roce: .30, vida: [1.8, 3] }, { g: -1.3, roce: .28, vida: [1.8, 3] }];
//               [clase, cuántas, tamaño, velocidad, color (lineal)]
const SALTA = { relojeria: [[0, 34, [.010, .022], [1.4, 6], [1, .62, .2]], [1, 3, [.16, .3], [.2, .7], [.34, .33, .31]]], hueso: [[1, 13, [.14, .34], [.3, 2.2], [.62, .56, .46]], [3, 17, [.014, .038], [1, 4.2], [.62, .53, .38]]], madera: [[2, 26, [.030, .080], [1.2, 4.8], [.46, .26, .11]], [1, 7, [.10, .24], [.3, 1.6], [.40, .27, .15]]], porcelana: [[3, 24, [.016, .052], [1.1, 4.8], [.80, .79, .77]], [0, 12, [.007, .014], [.8, 3.4], [1, .5, .12]], [1, 6, [.10, .22], [.3, 1.4], [.70, .69, .67]]], raices: [[4, 15, [.045, .085], [1, 3.4], [.16, .30, .05]], [5, 12, [.032, .055], [.8, 2.8], [.85, .60, .60]], [1, 5, [.10, .20], [.2, 1.1], [.55, .46, .14]]] };
export class Particulas {
  constructor() { this.L = []; this.datos = new Float32Array(TOPE * PASOP); this.n = 0; }
  // c: punto en el espacio de la cámara, en palmas; fza 0..1
  estalla(tipo, c, fza = 1, cuantas = 1) {
    for (const [k, n, tam, vel, col] of SALTA[tipo]) for (let i = 0; i < Math.ceil(n * cuantas); i++) { const a = Math.random() * 6.283, z = Math.random() * 1.5 - .5, h = Math.sqrt(Math.max(0, 1 - z * z)), v = mix(vel[0], vel[1], Math.random() ** 1.6) * mix(.5, 1, fza), t = k === 1 ? .75 + .5 * Math.random() : 1, m = .82 + .36 * Math.random(); if (this.L.length >= TOPE) this.L.shift(); const vd = K[k].vida; this.L.push({ k, p: [c[0] + (Math.random() - .5) * .1, c[1] + (Math.random() - .5) * .1, c[2] + .05 + (Math.random() - .5) * .1], v: [Math.cos(a) * h * v, Math.sin(a) * h * v + (k > 1 ? .9 : .3) * fza, z * v * .7], s: mix(tam[0], tam[1], Math.random()) * t, a: Math.random() * 6.283, w: (Math.random() - .5) * (k > 3 ? 7 : 22), t: 0, d: mix(vd[0], vd[1], Math.random()) * (k === 0 ? mix(.6, 1, fza) : 1), r: Math.random(), col: col.map(x => x * m) }); }
  }
  paso(dt) {
    const L = this.L; for (const q of L) { const f = K[q.k]; q.t += dt; for (let i = 0; i < 3; i++) q.v[i] = hacia(q.v[i], 0, dt, f.roce); q.v[1] += f.g * dt; if (q.k > 3) { q.v[0] += Math.sin(q.t * 5 + q.r * 9) * 2.4 * dt; q.v[1] += Math.cos(q.t * 9 + q.r * 5) * 2 * dt; } if (q.k === 1) q.s += dt * .16 * (1 - q.t / q.d); for (let i = 0; i < 3; i++) q.p[i] += q.v[i] * dt; q.a += q.w * dt; }
    this.L = L.filter(q => q.t < q.d && q.p[2] < -.6); const D = this.datos; this.n = this.L.length; this.L.forEach((q, i) => { const o = i * PASOP; D[o] = q.p[0]; D[o + 1] = q.p[1]; D[o + 2] = q.p[2]; D[o + 3] = q.s; D[o + 4] = q.v[0]; D[o + 5] = q.v[1]; D[o + 6] = q.a; D[o + 7] = q.k + clamp(q.t / q.d, 0, .999); D[o + 8] = q.col[0]; D[o + 9] = q.col[1]; D[o + 10] = q.col[2]; D[o + 11] = q.r; });
  }
  vacia() { this.L = []; this.n = 0; }
}
