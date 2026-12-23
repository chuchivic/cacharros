export const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, mix = (a, b, t) => a + (b - a) * t, suave = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
export const hacia = (a, b, dt, tau) => b + (a - b) * Math.exp(-dt / tau);
export const mas = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], menos = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], por = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cruz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], largo = a => Math.hypot(a[0], a[1], a[2]);
export const unit = a => { const l = largo(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }, mezcla3 = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];
export const mediana = a => { if (!a.length) return 0; const b = Float64Array.from(a).sort(); return b[b.length >> 1]; };
export const percentil = (a, p) => { if (!a.length) return 0; const b = Float64Array.from(a).sort(); return b[Math.min(b.length - 1, Math.floor(b.length * p))]; };
// matrices 3×3 por filas
export const M3 = {
  por: (A, B) => { const C = new Array(9); for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) C[i * 3 + j] = A[i * 3] * B[j] + A[i * 3 + 1] * B[3 + j] + A[i * 3 + 2] * B[6 + j]; return C; },
  v: (A, v) => [A[0] * v[0] + A[1] * v[1] + A[2] * v[2], A[3] * v[0] + A[4] * v[1] + A[5] * v[2], A[6] * v[0] + A[7] * v[1] + A[8] * v[2]],
  tv: (A, v) => [A[0] * v[0] + A[3] * v[1] + A[6] * v[2], A[1] * v[0] + A[4] * v[1] + A[7] * v[2], A[2] * v[0] + A[5] * v[1] + A[8] * v[2]],
  col: (A, j) => [A[j], A[3 + j], A[6 + j]], cols: (x, y, z) => [x[0], y[0], z[0], x[1], y[1], z[1], x[2], y[2], z[2]],
  eje: (w, a) => { const c = Math.cos(a), s = Math.sin(a), t = 1 - c, [x, y, z] = w; return [t * x * x + c, t * x * y - s * z, t * x * z + s * y, t * x * y + s * z, t * y * y + c, t * y * z - s * x, t * x * z - s * y, t * y * z + s * x, t * z * z + c]; },
  I: () => [1, 0, 0, 0, 1, 0, 0, 0, 1], T: A => [A[0], A[3], A[6], A[1], A[4], A[7], A[2], A[5], A[8]],
  orto: A => { const x = unit(M3.col(A, 0)); let y = M3.col(A, 1); y = unit(mas(y, x, -dot(x, y))); return M3.cols(x, y, cruz(x, y)); },
};
export const azar = s => () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
