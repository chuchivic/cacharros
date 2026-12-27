// La cámara: un encuadre por forma de pantalla y un margen pequeño alrededor, para mirar sin romper el cuadro.
import { perspectiva, hacia, por, inversa } from './mat.js';
import { OJO } from './terreno.js';

const RAD = Math.PI / 180, lim = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x), mez = (a, b, t) => a + (b - a) * t;

/** Encuadre en reposo para una proporción de pantalla. */
export function encuadre(a) {
  const alto = lim((1.45 - a) / .9), m = lim((.74 - a) / .28), fy = lim((2 * Math.atan(Math.tan(31.4 * RAD) / a)) / RAD, 36, mez(58, 71, m));
  return { ojo: [mez(mez(OJO[0], 2.2, alto), -3.6, m), mez(mez(OJO[1], 12.4, alto), 15, m), mez(OJO[2], 9, alto)], giro: mez(mez(0, .4, alto), 1.8, m), alza: mez(mez(2.7, 1.5, alto), -4.5, m), fy };
}

export class Camara {
  constructor() { this.meta = { x: 0, y: 0, z: 0 }; this.v = { x: 0, y: 0, z: 0 }; this.aspecto = 16 / 9; this.respira = 0; }
  /** Mueve la meta: x a los lados (-1..1), y arriba y abajo (-1..1), z acercarse (-.4..1). */
  mueve(dx, dy, dz = 0) { const m = this.meta; m.x = lim(m.x + dx, -1, 1); m.y = lim(m.y + dy, -1, 1); m.z = lim(m.z + dz, -.35, 1); }
  centra() { this.meta = { x: 0, y: 0, z: 0 }; }
  avanza(dt, t, calma) {
    const k = 1 - Math.exp(-dt * 3.2); for (const q of ['x', 'y', 'z']) this.v[q] += (this.meta[q] - this.v[q]) * k;
    this.respira = 1 - calma; this.t = t;
  }
  salta() { Object.assign(this.v, this.meta); }
  /** ¿El rayo que sale por un punto del cuadro (-1..1) da en la copa o en el tronco? */
  toca(x, y, arbol) {
    const m = this.ultima; if (!m || !arbol) return false; const I = m.inv, w = I[3] * x + I[7] * y + I[11] + I[15], d = [0, 1, 2].map((i) => (I[i] * x + I[4 + i] * y + I[8 + i] + I[12 + i]) / w - m.ojo[i]);
    const da = (c, r) => { const o = [0, 1, 2].map((i) => (m.ojo[i] - c[i]) / r[i]), v = [0, 1, 2].map((i) => d[i] / r[i]), A = v[0] ** 2 + v[1] ** 2 + v[2] ** 2, B = o[0] * v[0] + o[1] * v[1] + o[2] * v[2], C = o[0] ** 2 + o[1] ** 2 + o[2] ** 2 - 1; return B * B - A * C > 0 && B < 0; };
    const p = arbol.pie; return arbol.masas.some(([a, b, c, u, v, t]) => da([p[0] + a, p[1] + b, p[2] + c], [u, v, t])) || da([p[0] + .3, p[1] + 2, p[2]], [.9, 2.8, .9]);
  }
  matrices(quieta = false) {
    const b = encuadre(this.aspecto), v = this.v, r = quieta ? 0 : this.respira, sx = v.x + r * .035 * Math.sin((this.t || 0) * .13), sy = v.y + r * .05 * Math.sin((this.t || 0) * .097 + 1);
    const giro = (b.giro + sx * 8.5) * RAD, alza = (b.alza - sy * 3.2) * RAD, fy = b.fy * (1 - .30 * v.z) * RAD;
    const ojo = [b.ojo[0] - sx * 3.4, b.ojo[1] + sy * 1.5 + v.z * .4, b.ojo[2] - v.z * 3];    // al girar se desplaza al revés: el árbol se mueve sobre el fondo
    const d = [Math.sin(giro) * Math.cos(alza), Math.sin(alza), -Math.cos(giro) * Math.cos(alza)];
    const V = hacia(ojo, d), P = perspectiva(fy, this.aspecto, .6, 14000), VP = por(P, V);
    return (this.ultima = { aspecto: this.aspecto, ojo, V, P, VP, inv: inversa(VP), fy });
  }
}
