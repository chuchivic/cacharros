// Mano de mentira para probar sin cámara: 21 puntos por cinemática directa (cm). Mano derecha, palma hacia +z local, dedos hacia +y.
import { mas, por, mix, unit, menos, largo, clamp, suave, rota, rotaT } from './util.js';
const NUD = [[2.9, 9.05, 0], [.75, 9.17, 0], [-1.3, 8.65, 0], [-3.3, 7.5, 0]];
const FAL = [[4.3, 2.6, 2.2], [4.7, 2.9, 2.3], [4.3, 2.8, 2.2], [3.4, 2.1, 1.9]], PUL = [4.3, 3.4, 2.8];
// posturas: abre = grados de separación, dob = flexión de las tres articulaciones, arco = cuánto suben los lados de la palma, pul = pulgar 0 abierto … 1 pegado
export const POSTURA = {
  plana: { abre: 1, dob: [2, 4, 3], arco: 0, pul: 0 },
  junta: { abre: 0, dob: [4, 6, 4], arco: .15, pul: .9 },
  cuenco: { abre: 0, dob: [38, 34, 18], arco: 1, pul: 1 },
  garra: { abre: 1, dob: [38, 34, 18], arco: .8, pul: .35 },      // como el cuenco, con los dedos separados
  puno: { abre: 0, dob: [85, 95, 60], arco: .6, pul: .8 },
};
export function mezcla(a, b, t) { return { abre: mix(a.abre, b.abre, t), dob: a.dob.map((v, i) => mix(v, b.dob[i], t)), arco: mix(a.arco, b.arco, t), pul: mix(a.pul, b.pul, t) }; }
export function puntos(P) {
  const J = Array.from({ length: 21 }, () => [0, 0, 0]), g = Math.PI / 180;
  const cerr = [2, 0, -4, -15], abi = [-13, -2, 9, 22];      // giro de cada dedo sobre la palma (grados, + = hacia el meñique… con signo de x)
  for (let f = 0; f < 4; f++) {
    const lado = [.55, 0, .12, .95][f] * P.arco, m = mas(NUD[f], [f === 0 ? -.15 * P.arco : f === 3 ? .35 * P.arco : 0, 0, lado]); let q = m, ang = 0; const giro = mix(cerr[f], abi[f], P.abre) * g;
    J[5 + f * 4] = m;
    // al cerrar en cuenco, los dedos de los lados se inclinan hacia el centro
    for (let k = 0; k < 3; k++) { ang += P.dob[k] * g * (1 + (f === 3 ? .06 : 0)); const c = Math.cos(ang), s = Math.sin(ang), inc = [-.10, 0, .03, .14][f] * P.arco * (1 - P.abre); q = mas(q, unit([-Math.sin(giro) * c + inc * s, Math.cos(giro) * c, s]), FAL[f][k]); J[6 + f * 4 + k] = q; }
  }
  const A = [[2.2, 2.1, .5], [5.0, 4.9, 1.2], [7.4, 7.2, 1.5], [9.2, 9.2, 1.6]], B = [[2.0, 2.1, .9], [3.95, 5.9, 1.6], [3.75, 9.1, 2.1], [3.1, 11.3, 3.3]];
  let q = A[0].map((v, i) => mix(v, B[0][i], P.pul)); J[1] = q; for (let k = 1; k < 4; k++) { const d = unit(menos(A[k].map((v, i) => mix(v, B[k][i], P.pul)), A[k - 1].map((v, i) => mix(v, B[k - 1][i], P.pul)))); q = mas(q, d, PUL[k - 1]); J[k + 1] = q; }
  return J;
}
// Giros en grados aplicados en orden: alrededor de los ejes de la cámara
export function giro(ax, ay, az) { const [a, b, c] = [ax, ay, az].map(v => v * Math.PI / 180), X = [[1, 0, 0], [0, Math.cos(a), -Math.sin(a)], [0, Math.sin(a), Math.cos(a)]], Y = [[Math.cos(b), 0, Math.sin(b)], [0, 1, 0], [-Math.sin(b), 0, Math.cos(b)]], Z = [[Math.cos(c), -Math.sin(c), 0], [Math.sin(c), Math.cos(c), 0], [0, 0, 1]];
  const m = (A, B) => A.map(r => [0, 1, 2].map(j => r[0] * B[0][j] + r[1] * B[1][j] + r[2] * B[2][j])); return m(Z, m(Y, X)); }
export function coloca(J, R, T) { return J.map(p => mas(rota(R, p), T)); }

// Guiones: t (s) → puntos en el sistema «mundo» de la cámara con la gravedad hacia −y. La palma mira arriba y los dedos se alejan de quien mira.
const PALMA_ARRIBA = giro(-90, 0, 0);
export const T0 = 2.6;
const pieza = (t, a, b) => suave(a, b, t);
export const GUION = {
  // nombre: [postura(t), giro extra(t) en grados (x, y, z), desplazamiento(t) en cm]
  plana: { p: () => POSTURA.plana }, junta: { p: () => POSTURA.junta }, cuenco: { p: () => POSTURA.cuenco }, garra: { p: () => POSTURA.garra },
  // se llena y, en T0, pasa algo
  separa: { p: t => mezcla(POSTURA.cuenco, POSTURA.garra, pieza(t, T0, T0 + .8)) },
  gira: { p: () => POSTURA.cuenco, g: t => [0, 0, 150 * pieza(t, T0, T0 + .8)] },
  sacude: { p: () => POSTURA.cuenco, d: t => { const e = pieza(t, T0, T0 + .1) * (1 - pieza(t, T0 + 1, T0 + 1.1)); return [2.5 * e * Math.sin((t - T0) * 2 * Math.PI * 4), 0, 0]; } },
  levanta: { p: () => POSTURA.cuenco, d: t => [0, 9 * pieza(t, T0, T0 + .16), 0] },      // 9 cm hacia arriba en 0,16 s y en seco
};
export function pose(nombre, t, { incl = 12, dist = 42, mundo = false, up = null } = {}) {
  const G = GUION[nombre], g = G.g ? G.g(t) : [0, 0, 0], d = G.d ? G.d(t) : [0, 0, 0];
  let J = coloca(puntos(G.p(t)), PALMA_ARRIBA, [0, 0, 0]).map(p => mas(p, [0, 0, 7]));       // centro de la palma cerca del origen
  J = coloca(J, giro(incl + g[0], g[1], g[2]), d);                                           // dedos algo levantados: la muñeca queda más baja
  return J;
}
