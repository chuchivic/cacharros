// Cuentas pequeñas que usan todos. Sin three ni DOM.
export const acota = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const suave = (a, b, x) => { const t = acota((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const mezcla = (a, b, t) => a + (b - a) * t;
/** Azar repetible: el mismo i da siempre el mismo número de 0 a 1. */
export const azar = (i) => {
  let x = Math.imul(i ^ 0x9e3779b9, 0x85ebca6b); x ^= x >>> 13; x = Math.imul(x, 0xc2b2ae35);
  return ((x ^ (x >>> 16)) >>> 0) / 4294967296;
};
/** Valor por debajo del cual queda la fracción q de la lista. */
export const percentil = (lista, q) => {
  const o = Float32Array.from(lista).sort(); return o.length ? o[Math.min(o.length - 1, Math.floor(q * o.length))] : 0;
};
/** Suaviza sin retrasar (tres medias móviles centradas, casi una gaussiana). sigma, en muestras. */
export function suaviza(a, sigma) {
  const r = Math.max(0, Math.round((Math.sqrt(4 * sigma * sigma + 1) - 1) / 2)); let x = Float32Array.from(a); if (!r) return x;
  const n = x.length; for (let v = 0; v < 3; v++) {
    const y = new Float32Array(n); let s = 0;
    for (let i = -r; i <= r; i++) s += x[acota(i, 0, n - 1)];
    for (let i = 0; i < n; i++) { y[i] = s / (2 * r + 1); s += x[Math.min(n - 1, i + r + 1)] - x[Math.max(0, i - r)]; }
    x = y;
  }
  return x;
}
