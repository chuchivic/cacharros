/* El golpe de la prueba. Todo es función pura del instante t, en segundos; t = 0 es el centro del contacto.
   Los números del rebote y la salida son los del punto elegido en TT4D. La pala lleva un gesto provisional: el real entra en la fase 3. Decímetros. */
import { mat, v3 } from './pintor.js';
const G = 98, CON = .00075, TB = -.13, ENTRA = [92, 13.4, 0], SALE = [-165, 10, 6], BOTE = [-11.96, -2.6, 0];
const giroIn = 31 * 2 * Math.PI, giroOut = 56 * 2 * Math.PI;
export function pelota(t) {
  if (t < TB) { const d = t - TB; return [BOTE[0] + 105 * d, BOTE[1] - 38 * d - 90 * d * d, 0] }
  if (t < -CON) { const d = t - TB; return [92 * d - 11.96, -2.6 + 26.37 * d - G / 2 * d * d, 0] }
  if (t < CON) { const u = (t + CON) / (2 * CON), a = pelota(-CON - 1e-9), b = [SALE[0] * CON, SALE[1] * CON, 0], h = 2 * CON, m0 = v3.esc(ENTRA, h), m1 = v3.esc(SALE, h), k = [2 * u ** 3 - 3 * u * u + 1, u ** 3 - 2 * u * u + u, -2 * u ** 3 + 3 * u * u, u ** 3 - u * u]; return a.map((x, i) => k[0] * x + k[1] * m0[i] + k[2] * b[i] + k[3] * m1[i]) }
  const tb = .191, A = 124; if (t < tb) return [SALE[0] * t, SALE[1] * t - A * t * t, SALE[2] * t];
  const d = t - tb; return [SALE[0] * tb - 150 * d, SALE[1] * tb - A * tb * tb + 30 * d - 90 * d * d, SALE[2] * t];
}
/* ángulo girado: llega con un sentido, se para a mitad del contacto y sale con el contrario */
export function angulo(t) { if (t < -CON) return -giroIn * t; if (t > CON) return giroOut * t; const u = (t + CON) / (2 * CON), h = 2 * CON; return (2 * u ** 3 - 3 * u * u + 1) * giroIn * CON + (u ** 3 - 2 * u * u + u) * -giroIn * h + (-2 * u ** 3 + 3 * u * u) * giroOut * CON + (u ** 3 - u * u) * giroOut * h }
/* la pala en el contacto: la goma mira a la mesa y un poco abajo, el antebrazo queda casi horizontal */
const Z = v3.uni([-.95, -.31, .03]), H = (() => { const h = v3.uni([.05, .30, .95]); return v3.uni(v3.res(h, v3.esc(Z, v3.dot(h, Z)))) })(), K = v3.cruz(Z, H), fi = 48.7 * Math.PI / 180, c = Math.cos(fi), s = Math.sin(fi);
const X = v3.sum(v3.esc(H, c), v3.esc(K, s)), Y = v3.sum(v3.esc(H, -s), v3.esc(K, c)), P0 = v3.sum(v3.sum(v3.esc(Z, -.262), v3.esc(X, .10)), v3.esc(Y, -.08));
const PIV = [2.2, 1.6, 6.2], r = v3.esc(PIV, -1), VP = [-98, 104, 0], w = v3.esc(v3.cruz(r, VP), 1 / v3.dot(r, r)), W = v3.lar(w), EJE = v3.uni(w), AM = .8;
export function estado(t) {
  const a = AM * Math.tanh(W * t / AM), va = W * (1 - Math.tanh(W * t / AM) ** 2), R = mat.eje(EJE, a), G = v => mat.gira(R, v);
  const brazo = { M: mat.de(G(X), G(Y), G(Z), v3.sum(PIV, G(v3.res(P0, PIV)))), vel: [0, 0, 0], giro: v3.esc(EJE, va), cen: PIV };
  const p = pelota(t), h = 2e-5, v = v3.esc(v3.res(pelota(t + h), pelota(t - h)), 1 / (2 * h)), B = mat.eje([0, 0, 1], angulo(t)), vb = (angulo(t + h) - angulo(t - h)) / (2 * h);
  return { brazo, pelota: { M: mat.de(...B, p), vel: v, giro: [0, 0, vb], cen: p }, p, v, vb };
}
/* camino recorrido, para sujetar las cerdas de la estela */
const T0 = -.34, T1 = .34, NN = 1360, LON = new Float32Array(NN + 1); for (let i = 1; i <= NN; i++) LON[i] = LON[i - 1] + v3.lar(v3.res(pelota(T0 + (T1 - T0) * i / NN), pelota(T0 + (T1 - T0) * (i - 1) / NN)));
export const camino = t => { const x = Math.min(NN - .001, Math.max(0, (t - T0) / (T1 - T0) * NN)), i = x | 0; return LON[i] + (LON[i + 1] - LON[i]) * (x - i) };
/* cuánto corre el tiempo en cada instante: 1 es de verdad */
export const INI = -.20, FIN = .13, ritmo = t => Math.exp(-7.5 * Math.exp(-((Math.abs(t) / .022) ** .85)));
