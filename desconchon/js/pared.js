// La pared, con su relieve de brocha vieja, y el trozo que ha saltado.
import { Lienzo } from './lienzo.js';
import { PARED } from './color.js';
const { Pincel, mezcla, azar } = globalThis.Pintura;
export const P = 480;
const AZAR = Float32Array.from({ length: 4096 }, (r => () => r() * 2 - 1)(azar(8)));
const ruido = (x, y, o = 0) => { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, s = u * u * (3 - 2 * u), t = v * v * (3 - 2 * v), q = (a, b) => AZAR[(a * 61 + b * 157 + o) & 4095]; const a = q(i, j) + (q(i + 1, j) - q(i, j)) * s, b = q(i, j + 1) + (q(i + 1, j + 1) - q(i, j + 1)) * s; return a + (b - a) * t; };
const CX = 236, CY = 268;

export class Pared {
  constructor(cv) {
    const S = this.S = new Lienzo(cv, P, P, { fondo: mezcla({ blanco: 9, sombra: .5, ocre: .25 }), trama: .12, brillo: .16 });
    this.p = new Pincel; this.zona = new Uint8Array(P * P); this.dentro = []; this.liso = new Float32Array(P * P); this.pasado = new Uint8Array(P * P);
    for (let y = 0; y < P; y++) for (let x = 0; x < P; x++) { const i = y * P + x, a = Math.atan2(y - CY, x - CX), d = Math.hypot((x - CX) / 1.12, y - CY) + ruido(Math.cos(a) * 2.2 + 9, Math.sin(a) * 2.2 + 9, 40) * 26 + ruido(x / 13, y / 13, 700) * 8 + ruido(x / 4, y / 4, 90) * 2;
      this.liso[i] = .78 + .13 * ruido(x / 2.3 + ruido(x / 60, y / 70) * .7, y / 34, 300) + .07 * ruido(x / 9, y / 26, 1200) + .05 * ruido(x / 3, y / 3, 2100) + .05 * ruido(x / 30, y / 30, 55);
      if (d < 84) { this.zona[i] = 1; this.dentro.push(i); } }
    // Grietas que salen del desconchón
    const r = azar(4); for (const [ang, largo] of [[-2.5, 120], [-.5, 95], [.75, 150], [2.6, 80]]) { let a = ang, x = CX + Math.cos(a) * 78, y = CY + Math.sin(a) * 74; for (let s = 0; s < largo; s++) { a += (r() - .5) * .55 + (ang - a) * .06; x += Math.cos(a); y += Math.sin(a);
      for (const [u, v] of [[0, 0], [1, 0]]) { const i = (y + v | 0) * P + (x + u | 0); if (!this.zona[i]) this.liso[i] *= .5 + .5 * s / largo; } } }
    this.salta();
  }
  // Recién saltada: el yeso a la vista
  salta() { const { S, zona, liso } = this; for (let i = 0; i < P * P; i++) { for (let b = 0; b < 9; b++) S.k[i * 9 + b] = PARED[b]; S.h[i] = zona[i] ? 0 : liso[i]; S.hs[i] = zona[i] ? .1 + .05 * AZAR[i * 7 & 4095] * .5 + .07 * ruido((i % P) / 7, (i / P) / 7, 77) : 0; } this.pasado.fill(0); S.todo(); }
  punto(e) { const r = this.S.cv.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * P, (e.clientY - r.top) / r.height * P]; }
  // cerda(i): el color con que va cargada cada cerda
  baja(x, y, cerda) { const p = this.p; for (let i = 0; i < p.L.length; i++) { p.L[i] = 1.05; p.q.set(cerda(i), i * 9); } this.S.zona = this.zona; p.baja(this.S, x, y, .9, 21); this.marca(x, y); this.ux = x; this.uy = y; }
  mueve(x, y) { const n = Math.ceil(Math.hypot(x - this.ux, y - this.uy) / 8), a = this.ux, b = this.uy; for (let i = 0; i < this.p.L.length; i++) this.p.L[i] = Math.max(this.p.L[i], .75); this.p.mueve(x, y, .9); for (let i = 1; i <= n; i++) this.marca(a + (x - a) * i / n, b + (y - b) * i / n); this.ux = x; this.uy = y; }
  sube() { this.p.sube(); this.S.zona = null; }
  marca(x, y) { const R = 21; for (let v = -R; v <= R; v++) for (let u = -R; u <= R; u++) if (u * u + v * v < R * R) { const X = x + u | 0, Y = y + v | 0; if (X >= 0 && Y >= 0 && X < P && Y < P) this.pasado[Y * P + X] = 1; } }
  get cubierto() { let n = 0; for (const i of this.dentro) n += this.pasado[i]; return n / this.dentro.length; }
  // Al secar, el grosor se iguala con el de alrededor: lo único que puede delatar el parche es el color
  seca(q, a, vetas) { const { k, h, hs } = this.S, c = a * (vetas ? .35 : 1); for (const i of this.dentro) { const j = i * 9, f = h[i] < .1 ? 1 : c; for (let b = 0; b < 9; b++) k[j + b] += (q[b] - k[j + b]) * f; h[i] += (this.liso[i] - h[i]) * a; hs[i] *= 1 - a; } this.S.sucio(CX - 130, CY - 130, CX + 130, CY + 130); if (a === 1) this.pasado.fill(0); }
}
