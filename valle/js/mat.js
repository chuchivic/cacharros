// Matrices 4×4 por columnas y vectores, lo justo.
export const resta = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], suma = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], esc = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
export const punto = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cruz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const largo = (a) => Math.hypot(a[0], a[1], a[2]), norma = (a) => { const l = largo(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

export function por(a, b) {
  const r = new Float32Array(16);
  for (let c = 0; c < 4; c++) for (let f = 0; f < 4; f++) r[c * 4 + f] = a[f] * b[c * 4] + a[4 + f] * b[c * 4 + 1] + a[8 + f] * b[c * 4 + 2] + a[12 + f] * b[c * 4 + 3];
  return r;
}
export function perspectiva(fovY, aspecto, n, l) {
  const t = 1 / Math.tan(fovY / 2);
  return new Float32Array([t / aspecto, 0, 0, 0, 0, t, 0, 0, 0, 0, (l + n) / (n - l), -1, 0, 0, (2 * l * n) / (n - l), 0]);
}
export function orto(i, d, b, a, n, l) {
  return new Float32Array([2 / (d - i), 0, 0, 0, 0, 2 / (a - b), 0, 0, 0, 0, -2 / (l - n), 0, -(d + i) / (d - i), -(a + b) / (a - b), -(l + n) / (l - n), 1]);
}
/** Vista desde ojo, mirando en la dirección d. */
export function hacia(ojo, d, arriba = [0, 1, 0]) {
  const z = norma(esc(d, -1)), x = norma(cruz(arriba, z)), y = cruz(z, x);
  return new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -punto(x, ojo), -punto(y, ojo), -punto(z, ojo), 1]);
}
export function inversa(m) {
  const [a, b, c, d, e, f, g, h, i, j, k, l, n, o, p, q] = m, r = new Float32Array(16);
  const s0 = a * f - b * e, s1 = a * g - c * e, s2 = a * h - d * e, s3 = b * g - c * f, s4 = b * h - d * f, s5 = c * h - d * g;
  const t0 = i * o - j * n, t1 = i * p - k * n, t2 = i * q - l * n, t3 = j * p - k * o, t4 = j * q - l * o, t5 = k * q - l * p;
  const D = 1 / (s0 * t5 - s1 * t4 + s2 * t3 + s3 * t2 - s4 * t1 + s5 * t0);
  r[0] = (f * t5 - g * t4 + h * t3) * D; r[1] = (c * t4 - b * t5 - d * t3) * D; r[2] = (o * s5 - p * s4 + q * s3) * D; r[3] = (k * s4 - j * s5 - l * s3) * D;
  r[4] = (g * t2 - e * t5 - h * t1) * D; r[5] = (a * t5 - c * t2 + d * t1) * D; r[6] = (p * s2 - n * s5 - q * s1) * D; r[7] = (i * s5 - k * s2 + l * s1) * D;
  r[8] = (e * t4 - f * t2 + h * t0) * D; r[9] = (b * t2 - a * t4 - d * t0) * D; r[10] = (n * s4 - o * s2 + q * s0) * D; r[11] = (j * s2 - i * s4 - l * s0) * D;
  r[12] = (f * t1 - e * t3 - g * t0) * D; r[13] = (a * t3 - b * t1 + c * t0) * D; r[14] = (o * s1 - n * s3 - p * s0) * D; r[15] = (i * s3 - j * s1 + k * s0) * D;
  return r;
}
export const aplica = (m, v) => { const [x, y, z, w = 1] = v; return [0, 1, 2, 3].map((i) => m[i] * x + m[4 + i] * y + m[8 + i] * z + m[12 + i] * w); };
