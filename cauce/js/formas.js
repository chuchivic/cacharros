// Geometría de las piezas pequeñas de la maqueta, hecha a mano. Cada vértice: posición, normal y material.
// Materiales: 0 copa redonda, 1 conífera, 2 tronco, 3 pared, 4 teja, 5 piedra, 6 hormigón, 7 hueco oscuro.
import { cruz, norma, resta } from './mat.js';

class Malla {
  constructor() { this.v = []; }
  tri(a, b, c, m) { const n = norma(cruz(resta(b, a), resta(c, a))); for (const p of [a, b, c]) this.v.push(...p, ...n, m); return this; }
  cuad(a, b, c, d, m) { return this.tri(a, b, c, m).tri(a, c, d, m); }
  caja(x0, y0, z0, x1, y1, z1, m) {
    this.cuad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], m).cuad([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], m);
    this.cuad([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], m).cuad([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], m);
    return this.cuad([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], m);
  }
  datos() { return new Float32Array(this.v); }
}

export function redondo() {
  const m = new Malla(), f = (1 + Math.sqrt(5)) / 2, k = [2.1, 0.62, 1.4, 0.83, 1.9, 1.1, 0.7, 1.6, 0.95, 1.25, 0.8, 1.7];
  const v = [[-1, f, 0], [1, f, 0], [-1, -f, 0], [1, -f, 0], [0, -1, f], [0, 1, f], [0, -1, -f], [0, 1, -f], [f, 0, -1], [f, 0, 1], [-f, 0, -1], [-f, 0, 1]].map((p, i) => { const n = norma(p), e = 0.88 + 0.12 * k[i]; return [n[0] * 0.5 * e, 0.62 + n[1] * 0.42 * e, n[2] * 0.5 * e]; });
  for (const [a, b, c] of [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]]) m.tri(v[a], v[b], v[c], 0);
  // normales suaves: la copa se ilumina como una bola
  for (let i = 0; i < m.v.length; i += 7) { const n = norma([m.v[i], (m.v[i + 1] - 0.55), m.v[i + 2]]); m.v[i + 3] = m.v[i + 3] * 0.45 + n[0] * 0.55; m.v[i + 4] = m.v[i + 4] * 0.45 + n[1] * 0.55; m.v[i + 5] = m.v[i + 5] * 0.45 + n[2] * 0.55; }
  for (let k = 0; k < 3; k++) { const a = k * 2.094, b = a + 2.094, r = 0.07; m.cuad([Math.cos(b) * r, -0.15, Math.sin(b) * r], [Math.cos(a) * r, -0.15, Math.sin(a) * r], [Math.cos(a) * r, 0.35, Math.sin(a) * r], [Math.cos(b) * r, 0.35, Math.sin(b) * r], 2); }
  return m.datos();
}
export function conifera() {
  const m = new Malla(), n = 6;
  for (const [y0, y1, r] of [[0.14, 0.72, 0.3], [0.45, 1.05, 0.22]]) for (let k = 0; k < n; k++) {
    const a = k / n * 6.2832, b = (k + 1) / n * 6.2832;
    m.tri([Math.cos(b) * r, y0, Math.sin(b) * r], [Math.cos(a) * r, y0, Math.sin(a) * r], [0, y1, 0], 1);
  }
  for (let k = 0; k < 3; k++) { const a = k * 2.094, b = a + 2.094, r = 0.05; m.cuad([Math.cos(b) * r, -0.15, Math.sin(b) * r], [Math.cos(a) * r, -0.15, Math.sin(a) * r], [Math.cos(a) * r, 0.2, Math.sin(a) * r], [Math.cos(b) * r, 0.2, Math.sin(b) * r], 2); }
  return m.datos();
}
function tejado(m, x, y, z, h, v = 0.06) {
  m.cuad([-x - v, y, z + v], [x + v, y, z + v], [x + v, y + h, 0], [-x - v, y + h, 0], 4).cuad([x + v, y, -z - v], [-x - v, y, -z - v], [-x - v, y + h, 0], [x + v, y + h, 0], 4);
  m.tri([x, y, z], [x, y, -z], [x, y + h * 0.95, 0], 3).tri([-x, y, -z], [-x, y, z], [-x, y + h * 0.95, 0], 3);
  // alero
  m.cuad([-x - v, y - 0.05, z + v], [x + v, y - 0.05, z + v], [x + v, y, z + v], [-x - v, y, z + v], 4).cuad([x + v, y - 0.05, -z - v], [-x - v, y - 0.05, -z - v], [-x - v, y, -z - v], [x + v, y, -z - v], 4);
}
export function casa() {
  const m = new Malla(); m.caja(-0.5, -0.6, -0.36, 0.5, 0.52, 0.36, 3); tejado(m, 0.5, 0.52, 0.36, 0.36);
  m.caja(0.2, 0.6, -0.2, 0.32, 1.0, -0.08, 3);
  for (const x of [-0.27, 0.27]) for (const s of [1, -1]) { const z = 0.363 * s; const a = [x - 0.06, 0.2, z], b = [x + 0.06, 0.2, z], c = [x + 0.06, 0.38, z], d = [x - 0.06, 0.38, z]; s > 0 ? m.cuad(a, b, c, d, 7) : m.cuad(b, a, d, c, 7); }
  m.cuad([-0.06, 0, 0.363], [0.08, 0, 0.363], [0.08, 0.3, 0.363], [-0.06, 0.3, 0.363], 7);
  return m.datos();
}
export function iglesia() {
  const m = new Malla(); m.caja(-0.8, -0.6, -0.42, 0.6, 0.8, 0.42, 5); tejado(m, 0.7, 0.8, 0.42, 0.42);
  m.caja(0.6, -0.6, -0.3, 1.2, 1.9, 0.3, 5);
  const p = [0.9, 2.65, 0], e = 0.36; const b = [[0.9 - e, 1.9, e], [0.9 + e, 1.9, e], [0.9 + e, 1.9, -e], [0.9 - e, 1.9, -e]];
  for (let k = 0; k < 4; k++) m.tri(b[k], b[(k + 1) % 4], p, 4);
  m.cuad([0.8, 1.35, 0.302], [1.0, 1.35, 0.302], [1.0, 1.7, 0.302], [0.8, 1.7, 0.302], 7); m.cuad([1.202, 1.35, 0.1], [1.202, 1.35, -0.1], [1.202, 1.7, -0.1], [1.202, 1.7, 0.1], 7);
  return m.datos();
}
/** Puente de piedra de x=-0.5 a 0.5, con tres ojos; el alto y el ancho los pone la escala. */
export function puente() {
  const m = new Malla(), z = 0.5, n = 30, techo = (x) => 0.12 + 0.3 * (1 - 4 * x * x);
  const ojo = (x) => { const c = [[-0.29, 0.1], [0, 0.145], [0.29, 0.1]]; let y = -1.6; for (const [cx, r] of c) { const d = Math.abs(x - cx); if (d < r) y = Math.max(y, -0.75 + 0.95 * Math.sqrt(1 - (d / r) ** 2)); } return y; };
  for (let k = 0; k < n; k++) {
    const a = k / n - 0.5, b = (k + 1) / n - 0.5, ta = techo(a), tb = techo(b), oa = ojo(a + 1e-4), ob = ojo(b - 1e-4);
    m.cuad([a, oa, z], [b, ob, z], [b, tb + 0.16, z], [a, ta + 0.16, z], 5).cuad([b, ob, -z], [a, oa, -z], [a, ta + 0.16, -z], [b, tb + 0.16, -z], 5);
    m.cuad([a, ta, z * 0.8], [b, tb, z * 0.8], [b, tb, -z * 0.8], [a, ta, -z * 0.8], 5);
    m.cuad([a, ta + 0.16, z], [b, tb + 0.16, z], [b, tb, z * 0.8], [a, ta, z * 0.8], 5).cuad([b, tb + 0.16, -z], [a, ta + 0.16, -z], [a, ta, -z * 0.8], [b, tb, -z * 0.8], 5);
    if (oa > -1.5 || ob > -1.5) m.cuad([a, oa, -z], [b, ob, -z], [b, ob, z], [a, oa, z], 5);
  }
  return m.datos();
}
export function piedra() { const d = redondo(), o = []; for (let i = 0; i < 20 * 3 * 7; i += 7) o.push(d[i], (d[i + 1] - 0.62), d[i + 2], d[i + 3], d[i + 4], d[i + 5], 5); return new Float32Array(o); }

/** Muros de las presas, enteras o reventadas, en coordenadas del mundo. */
export function presas(lista, suelo) {
  const m = new Malla();
  for (const p of lista) {
    const l = Math.hypot(p.x1 - p.x0, p.y1 - p.y0), ux = (p.x1 - p.x0) / l, uz = (p.y1 - p.y0) / l, nx = -uz, nz = ux;
    const n = Math.max(4, Math.round(l / 1.2)), e0 = 0.7;
    let bajo = 1e9, tb = 0; for (let k = 0; k <= n; k++) { const s = suelo(p.x0 + ux * l * k / n, p.y0 + uz * l * k / n); if (s < bajo) { bajo = s; tb = k / n; } }
    p.tb ??= tb;
    const hueco = Math.max(3.5, l * 0.28) / l;
    const punto = (t, y, lado) => { const g = e0 + (p.corona - y) * 0.13; const a = Math.min(1, Math.max(0, t)) * l; return [p.x0 + ux * a + nx * g * lado, y, p.y0 + uz * a + nz * g * lado]; };
    const alto = (t) => { if (p.entera) return p.corona; const d = Math.abs(t - p.tb) - hueco; if (d < 0) return -1e9; const q = ((Math.round(t * n) * 7919) % 97) / 97; return p.corona - (0.45 * q + Math.max(0, 0.5 - d * 6)) * (p.corona - p.fondo) * 0.6; };
    for (let k = 0; k < n; k++) {
      const a = k / n, b = (k + 1) / n, ha = alto(a), hb = alto(b); if (ha < -1e8 || hb < -1e8) continue;
      const fa = Math.min(ha, suelo(...punto(a, 0, 0).filter((_, i) => i !== 1))) - 3, fb = Math.min(hb, suelo(...punto(b, 0, 0).filter((_, i) => i !== 1))) - 3;
      m.cuad(punto(a, fa, 1), punto(a, ha, 1), punto(b, hb, 1), punto(b, fb, 1), 6).cuad(punto(b, fb, -1), punto(b, hb, -1), punto(a, ha, -1), punto(a, fa, -1), 6);
      m.cuad(punto(a, ha, 1), punto(a, ha, -1), punto(b, hb, -1), punto(b, hb, 1), 6);
      const va = alto(a - 1 / n), vb = alto(b + 1 / n);
      if (k === 0 || va < -1e8) m.cuad(punto(a, fa, -1), punto(a, ha, -1), punto(a, ha, 1), punto(a, fa, 1), 6);
      if (k === n - 1 || vb < -1e8) m.cuad(punto(b, fb, 1), punto(b, hb, 1), punto(b, hb, -1), punto(b, fb, -1), 6);
    }
  }
  return m.datos();
}

/** Peana con bordes biselados, placa y mesa. */
export const FONDO = -13;
export function mueble() {
  const m = new Malla(), a = -7, b = 263, y1 = FONDO, y0 = -24, bi = 1.6;
  const p = (x0, z0, x1, z1, ya, yb, x2, z2, x3, z3) => m.cuad([x0, ya, z0], [x1, ya, z1], [x3, yb, z3], [x2, yb, z2], 1);
  const ani = (e0, ya, e1, yb) => { p(a - e0, b + e0, b + e0, b + e0, ya, yb, a - e1, b + e1, b + e1, b + e1); p(b + e0, a - e0, a - e0, a - e0, ya, yb, b + e1, a - e1, a - e1, a - e1); p(b + e0, b + e0, b + e0, a - e0, ya, yb, b + e1, b + e1, b + e1, a - e1); p(a - e0, a - e0, a - e0, b + e0, ya, yb, a - e1, a - e1, a - e1, b + e1); };
  ani(0, y0, 0, y1 - bi); ani(0, y1 - bi, -bi, y1);
  m.cuad([a + bi, y1, b - bi], [b - bi, y1, b - bi], [b - bi, y1, a + bi], [a + bi, y1, a + bi], 1);
  m.cuad([90, -20.6, b + 0.25], [166, -20.6, b + 0.25], [166, -15.4, b + 0.25], [90, -15.4, b + 0.25], 2);
  const M = 1700; m.cuad([128 - M, y0, 128 + M], [128 + M, y0, 128 + M], [128 + M, y0, 128 - M], [128 - M, y0, 128 - M], 0);
  return m.datos();
}
