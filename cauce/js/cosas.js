// Dónde va cada árbol, casa y puente. Sale de los campos del valle, con un azar fijo por celda.
import { hash2 } from './azar.js';
const N = 256;

export class Cosas {
  constructor() { this.casas = new Map(); }

  arboles(A, B, tope, cota) {
    const re = [], co = []; let total = 0;
    for (let i = 0; i < N * N; i++) total += Math.max(0, B[i * 4 + 2] - 0.12);
    const f = Math.min(1.5, tope / Math.max(1, total));
    for (let y = 1; y < N - 1; y++) for (let x = 1; x < N - 1; x++) {
      const i = y * N + x, t = B[i * 4 + 2]; if (t < 0.13) continue;
      const h = hash2(x, y, 11); const p = (t - 0.12) * f; if (h > p) continue;
      if (A[i * 4 + 1] > 0.15) continue;
      const jx = hash2(x, y, 12), jy = hash2(x, y, 13), k = hash2(x, y, 14);
      const px = x + jx, py = y + jy, z = suelo(A, px, py);
      const nace = Math.min(1, (p - h) * 6 + 0.35);
      const alto = (1.15 + 0.9 * k) * (0.6 + 0.4 * t) * nace;
      const frio = z > cota - 22 + 8 * jx || (cota > 500 && k < 0.22);
      (frio ? co : re).push(px, z - 0.05, py, k * 6.28, alto * (frio ? 1.15 : 1.0), alto * (frio ? 1.5 : 1.1), alto * (frio ? 1.15 : 1.0), hash2(x, y, 15));
    }
    return { redondo: new Float32Array(re), conifera: new Float32Array(co) };
  }

  pueblo(p, ruinas, A, fuentes) {
    const casas = [], iglesia = [], puentes = [], piedras = [];
    if (p) {
      let primera = true;
      for (const c of p.casas) {
        if (!c.vivo) continue; const X = c.x + 0.5, Y = c.y + 0.5, z = suelo(A, X, Y);
        if (primera && p.hito >= 60) { iglesia.push(X, z, Y, -c.a, 1.15, 1.2, 1.15, c.t); primera = false; continue; }
        primera = false; const e = 0.95 + 0.4 * c.t; casas.push(X, z, Y, -c.a + 1.5708, e * (0.95 + 0.35 * ((c.t * 7) % 1)), e * (0.9 + 0.5 * ((c.t * 13) % 1)), e, c.t);
      }
      for (const q of p.puentes) if (q.vivo) { const l = Math.hypot(q.x1 - q.x0, q.y1 - q.y0); puentes.push((q.x0 + q.x1) / 2 + 0.5, Math.max(q.z0, q.z1) - 0.05, (q.y0 + q.y1) / 2 + 0.5, Math.atan2(q.y1 - q.y0, q.x1 - q.x0), l + 0.8, Math.max(1.4, l * 0.24), 1.15, 0.5); }
    }
    for (const c of ruinas || []) { const z = suelo(A, c.x, c.y); for (let k = 0; k < 3; k++) piedras.push(c.x + (hash2(k, c.x * 9, 3) - 0.5), z, c.y + (hash2(k, c.y * 9, 4) - 0.5), k, 0.5, 0.45, 0.5, 0.5); }
    for (const f of fuentes || []) if (f.tipo === 'manantial') for (let k = 0; k < 9; k++) { const a = k * 0.698 + 0.2, r = 2.1 + 0.5 * hash2(k, 1, 5), x = f.x + 0.5 + Math.cos(a) * r, y = f.y + 0.5 + Math.sin(a) * r, e = 0.7 + 0.6 * hash2(k, 2, 5); piedras.push(x, suelo(A, x, y) + 0.05, y, k * 2, e, e * 0.9, e, 0.4); }
    return { casa: new Float32Array(casas), iglesia: new Float32Array(iglesia), puente: new Float32Array(puentes), piedra: new Float32Array(piedras) };
  }
}

/** Altura del suelo en un punto, con la misma suavidad que la malla. */
export function suelo(A, x, y, c = 0) {
  const X = Math.min(N - 2.001, Math.max(1, x - 0.5)), Y = Math.min(N - 2.001, Math.max(1, y - 0.5)), i = X | 0, j = Y | 0, t = X - i, u = Y - j;
  const w = (t) => [(1 - t) ** 3 / 6, (4 - 6 * t * t + 3 * t ** 3) / 6, (1 + 3 * t + 3 * t * t - 3 * t ** 3) / 6, t ** 3 / 6], a = w(t), b = w(u); let s = 0;
  for (let q = 0; q < 4; q++) for (let p = 0; p < 4; p++) s += a[p] * b[q] * A[(Math.min(N - 1, j + q - 1) * N + Math.min(N - 1, i + p - 1)) * 4 + c];
  return s;
}
