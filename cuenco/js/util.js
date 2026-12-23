export const clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x;
export const mix = (a, b, t) => a + (b - a) * t;
export const suave = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
// vectores como listas de tres números
export const mas = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
export const menos = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const por = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cruz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const largo = a => Math.hypot(a[0], a[1], a[2]);
export const unit = a => { const l = largo(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
export const entre = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];
// matriz 3×3 guardada por filas
export const rota = (R, p) => [dot(R[0], p), dot(R[1], p), dot(R[2], p)];
export const rotaT = (R, p) => [R[0][0] * p[0] + R[1][0] * p[1] + R[2][0] * p[2], R[0][1] * p[0] + R[1][1] * p[1] + R[2][1] * p[2], R[0][2] * p[0] + R[1][2] * p[1] + R[2][2] * p[2]];

// One Euro: quieto cuando la señal está quieta, rápido cuando se mueve. (De Brasa.)
export class UnEuro {
  constructor(n, min = 1, beta = .02, dc = 1) { this.n = n; this.min = min; this.beta = beta; this.dc = dc; this.x = null; this.d = new Float64Array(n); }
  olvida() { this.x = null; this.d.fill(0); }
  pasa(v, dt, grupo = 1) {
    if (!this.x) { this.x = Float64Array.from(v); return this.x; }
    const T = Math.PI * 2, ad = 1 / (1 + 1 / (T * this.dc * dt));
    for (let i = 0; i < this.n; i += grupo) {
      let s = 0;
      for (let k = 0; k < grupo; k++) { const dv = (v[i + k] - this.x[i + k]) / dt; this.d[i + k] += (dv - this.d[i + k]) * ad; s += this.d[i + k] ** 2; }
      const a = 1 / (1 + 1 / (T * (this.min + this.beta * Math.sqrt(s)) * dt));
      for (let k = 0; k < grupo; k++) this.x[i + k] += (v[i + k] - this.x[i + k]) * a;
    }
    return this.x;
  }
}
