// Lo justo de matrices 4x4 en columnas, como las quiere WebGL.
export const resta = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const cruz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const punto = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const norma = (a) => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
export function mira(ojo, a, arriba = [0, 1, 0]) {
  const z = norma(resta(ojo, a)), x = norma(cruz(arriba, z)), y = cruz(z, x);
  return new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -punto(x, ojo), -punto(y, ojo), -punto(z, ojo), 1]);
}
export function perspectiva(fov, asp, n, f) {
  const t = 1 / Math.tan(fov / 2);
  return new Float32Array([t / asp, 0, 0, 0, 0, t, 0, 0, 0, 0, (f + n) / (n - f), -1, 0, 0, 2 * f * n / (n - f), 0]);
}
export function orto(r, n, f) { return new Float32Array([1 / r, 0, 0, 0, 0, 1 / r, 0, 0, 0, 0, -2 / (f - n), 0, 0, 0, -(f + n) / (f - n), 1]); }
export function por(a, b) {
  const o = new Float32Array(16);
  for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3];
  return o;
}
export function inversa(m) {
  const o = new Float32Array(16), s = [];
  const a = m;
  s[0] = a[0] * a[5] - a[1] * a[4]; s[1] = a[0] * a[6] - a[2] * a[4]; s[2] = a[0] * a[7] - a[3] * a[4]; s[3] = a[1] * a[6] - a[2] * a[5]; s[4] = a[1] * a[7] - a[3] * a[5]; s[5] = a[2] * a[7] - a[3] * a[6];
  s[6] = a[8] * a[13] - a[9] * a[12]; s[7] = a[8] * a[14] - a[10] * a[12]; s[8] = a[8] * a[15] - a[11] * a[12]; s[9] = a[9] * a[14] - a[10] * a[13]; s[10] = a[9] * a[15] - a[11] * a[13]; s[11] = a[10] * a[15] - a[11] * a[14];
  const d = 1 / (s[0] * s[11] - s[1] * s[10] + s[2] * s[9] + s[3] * s[8] - s[4] * s[7] + s[5] * s[6]);
  o[0] = (a[5] * s[11] - a[6] * s[10] + a[7] * s[9]) * d; o[1] = (a[2] * s[10] - a[1] * s[11] - a[3] * s[9]) * d; o[2] = (a[13] * s[5] - a[14] * s[4] + a[15] * s[3]) * d; o[3] = (a[10] * s[4] - a[9] * s[5] - a[11] * s[3]) * d;
  o[4] = (a[6] * s[8] - a[4] * s[11] - a[7] * s[7]) * d; o[5] = (a[0] * s[11] - a[2] * s[8] + a[3] * s[7]) * d; o[6] = (a[14] * s[2] - a[12] * s[5] - a[15] * s[1]) * d; o[7] = (a[8] * s[5] - a[10] * s[2] + a[11] * s[1]) * d;
  o[8] = (a[4] * s[10] - a[5] * s[8] + a[7] * s[6]) * d; o[9] = (a[1] * s[8] - a[0] * s[10] - a[3] * s[6]) * d; o[10] = (a[12] * s[4] - a[13] * s[2] + a[15] * s[0]) * d; o[11] = (a[9] * s[2] - a[8] * s[4] - a[11] * s[0]) * d;
  o[12] = (a[5] * s[7] - a[4] * s[9] - a[6] * s[6]) * d; o[13] = (a[0] * s[9] - a[1] * s[7] + a[2] * s[6]) * d; o[14] = (a[13] * s[1] - a[12] * s[3] - a[14] * s[0]) * d; o[15] = (a[8] * s[3] - a[9] * s[1] + a[10] * s[0]) * d;
  return o;
}
export function aplica(m, p) {
  const w = m[3] * p[0] + m[7] * p[1] + m[11] * p[2] + m[15];
  return [(m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12]) / w, (m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13]) / w, (m[2] * p[0] + m[6] * p[1] + m[10] * p[2] + m[14]) / w, w];
}
