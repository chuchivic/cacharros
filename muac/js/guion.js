/* La película, función pura del segundo t: dónde están los labios, cuánto sopla, por dónde va el rubor, qué mira la cámara y qué se lee.
   Nada se acumula: se puede ir adelante y atrás. */
import * as T from 'three';
import { lim, sua, mez } from './comun.js';
export const ASOMA = 16, TOCA = 34, MUAC = 40.5, CAE = 51.5, ALEJA = 59, DURA = 78;
/* curva suave por puntos [t, ...valores], sin pasarse */
export function curva(P, t) {
  let i = 1; while (i < P.length - 1 && P[i][0] < t) i++; const g = k => P[lim(k, 0, P.length - 1)], a = g(i - 1), b = g(i), h = b[0] - a[0] || 1, u = lim((t - a[0]) / h), o = [];
  const pen = (k, j) => { const x = g(k - 1), y = g(k), z = g(k + 1), m = (y[j] - x[j]) / (y[0] - x[0] || 1e9), n = (z[j] - y[j]) / (z[0] - y[0] || 1e9); return m * n <= 0 ? 0 : 2 * m * n / (m + n); };
  for (let j = 1; j < a.length; j++) o.push((2 * u ** 3 - 3 * u * u + 1) * a[j] + (u ** 3 - 2 * u * u + u) * h * pen(i - 1, j) + (3 * u * u - 2 * u ** 3) * b[j] + (u ** 3 - u * u) * h * pen(i, j)); return o;
}
/* los labios: de detrás de la nariz al cielo del pueblo, y al suelo. q: cuánto se ha girado la cabeza (0, de frente como una luna; 1, boca abajo) */
const LABIOS = [[ASOMA - 1, -120, -420, 1700, 0], [ASOMA + 3, -60, 60, 1250, 0], [ASOMA + 7, -20, 330, 850, .12], [TOCA - 7, 0, 430, 480, .42], [TOCA - 3.6, 0, 330, 150, .82], [TOCA - 1.3, 0, 120, 18, .99], [TOCA, 0, 0, 0, 1], [MUAC, 0, 0, 0, 1], [MUAC + .35, 0, 46, 2, 1], [MUAC + 1.6, 0, 105, 8, 1], [CAE - 2, 0, 190, 20, 1], [CAE + 5, 0, 340, 40, 1], [ALEJA + 6, 0, 430, 60, .97], [DURA, 0, 450, 70, .96]];
export const labios = t => curva(LABIOS, t);
/* el reloj de lo que vuela: arranca de golpe, casi se para y al final cae a su velocidad. De 0 a 1 */
const VUELO = [[MUAC, 0], [MUAC + .5, .17], [MUAC + 2, .30], [CAE - 3, .60], [CAE - 1.2, .76], [CAE, 1]];
export const vuelo = t => t <= MUAC ? 0 : t >= CAE ? 1 : curva(VUELO, t)[0];
export function estado(t) {
  const aprieta = sua(TOCA - .15, TOCA + .5, t) * (1 - sua(MUAC - .05, MUAC + .25, t)), chupa = sua(MUAC - .7, MUAC, t) * (1 - sua(MUAC, MUAC + .25, t)), reb = t > MUAC + .1 ? Math.exp(-(t - MUAC) * 1.5) * Math.sin((t - MUAC) * 7) : 0;
  const r = t < CAE - 1.6 ? 0 : t - CAE + 1.6;
  return { labios: labios(t), cupula: sua(TOCA - .5, TOCA + .1, t) * (1 - sua(MUAC, MUAC + .22, t)), hunde: 15 * aprieta - 9 * chupa - 6 * reb, vuelo: vuelo(t),
    rubor: [r <= 0 ? 0 : 14 + r * r * 5 + r * 26, sua(0, 2, r) * mez(1, .8, sua(DURA - 12, DURA, t)), r > 0 ? Math.exp(-r * .34) * sua(0, .6, r) : 0], viento: .12 + .9 * sua(ASOMA - 1, ASOMA + 3, t) * (1 - sua(TOCA - .6, TOCA, t)) + 1.7 * (t > MUAC ? Math.exp(-(t - MUAC) * 1.3) : 0),
    faroles: .16 + .34 * sua(ASOMA + 3, TOCA - 5, t) + .75 * sua(TOCA + .6, TOCA + 2.6, t) * (1 - sua(MUAC - .1, MUAC + .4, t) * .5) + 0.85 * sua(CAE - .5, CAE + 4, t), color: .48 + .30 * sua(TOCA + .5, TOCA + 3, t) + .55 * sua(CAE - 1.5, CAE + 4, t), sonrie: sua(CAE + 2, ALEJA + 6, t), sonrieN: sua(ALEJA + 1, ALEJA + 7, t), temblor: (t > TOCA && t < TOCA + 1.2 ? Math.exp(-(t - TOCA) * 4) * 1.2 : 0) + (t > MUAC ? Math.exp(-(t - MUAC) * 3) * 1.6 : 0) + .25 * sua(TOCA - 4, TOCA, t) * (t < TOCA ? 1 : 0),
    negro: Math.max(1 - sua(0, 2.2, t), .0) };
}
/* los planos: [desde, hasta, puntos [t, ojo xyz, a dónde xyz, ángulo, foco, abertura]]. De uno a otro se corta */
const PLANOS = [
  [0, 8.6, [[0, 64, 38, -104, 0, 4, 0, 34, 112, 1.0], [8.6, 31, 15, -56, 0, 6, 4, 38, 56, .9]]],
  [8.6, ASOMA, [[8.6, 10.5, 2.3, -14, -2, 3.6, 3, 36, 13, .8], [ASOMA, 7.5, 2.2, -11.5, -2, 4.0, 3, 36, 12, .8]]],
  [ASOMA, ASOMA + 9.4, [[ASOMA, -4, 2.0, -27, 0, 9, 10, 46, 26, .45], [ASOMA + 4, -4, 2.1, -29, -4, 17, 20, 50, 40, .4], [ASOMA + 9.4, -3, 2.0, -31, -2, 25, 20, 56, 60, .35]]],
  [ASOMA + 9.4, TOCA - 3.9, [[ASOMA + 9.4, -300, 90, -640, 0, 300, 210, 56, 760, .3], [TOCA - 3.9, -190, 95, -470, 0, 215, 80, 54, 520, .35]]],
  [TOCA - 3.9, TOCA + .35, [[TOCA - 3.9, 5, 1.5, -15, 0, 17, 6, 66, 60, .3], [TOCA - 1.2, 4, 1.4, -15, 0, 22, 2, 70, 40, .3], [TOCA + .35, 4, 1.4, -16, 0, 15, 4, 70, 24, .3]]],
  [TOCA + .35, MUAC - .5, [[TOCA + .35, 33, 7, -27, 0, 10, 0, 52, 40, .6], [MUAC - .5, 13, 3.4, -30, 0, 11, 2, 50, 30, .6]]],
  [MUAC - .5, MUAC + 1.7, [[MUAC - .5, -205, 24, -150, 0, 24, 0, 34, 250, .7], [MUAC + 1.7, -165, 27, -122, 0, 32, 0, 36, 205, .7]]],
  [MUAC + 1.7, CAE - .7, [[MUAC + 1.7, 30, 6, -42, 0, 16, 0, 48, 34, .9], [MUAC + 5, 17, 15, -21, -3, 19, 3, 50, 20, 1], [MUAC + 8, -15, 20, -19, 2, 17, 2, 50, 20, 1], [CAE - .7, -34, 15, -38, 0, 9, 0, 48, 42, .8]]],
  [CAE - .7, 1e9, [[CAE - .7, -30, 14, -40, 0, 6, 0, 46, 44, .7], [CAE + 3, -42, 27, -56, 0, 8, 0, 46, 66, .6], [ALEJA, -56, 44, -84, 0, 7, 0, 42, 108, .5]]]
];
const lin = (a, b, k) => a.map((v, i) => mez(v, b[i], k));
/* fin: el plano final, de las dos caras, que depende de la forma de la pantalla */
export function camara(t, fin) {
  const p = PLANOS.find(p => t < p[1]) || PLANOS.at(-1), c = curva(p[2], t); let ojo = c.slice(0, 3), mira = c.slice(3, 6), [, , , , , , fov, foco, abre] = c;
  if (t > ALEJA) { // de la plaza al cuarto: la distancia crece por igual en proporción, y el giro va aparte
    const k = sua(ALEJA - 1.2, DURA - 5, t), a = PLANOS.at(-1)[2].at(-1), m0 = a.slice(4, 7), d0 = a.slice(1, 4).map((v, i) => v - m0[i]), d1 = fin.ojo.map((v, i) => v - fin.mira[i]), L = Math.hypot(...d0), M = Math.hypot(...d1), l = L * (M / L) ** k, q = new T.Vector3(...d0).normalize(), w = new T.Vector3(...d1).normalize(), g = new T.Quaternion().setFromUnitVectors(q, w), d = q.clone().applyQuaternion(new T.Quaternion().slerp(g, sua(.12, .95, k)));
    const km = lim((l - L) / (M - L)); mira = lin(m0, fin.mira, km); ojo = [mira[0] + d.x * l, mira[1] + d.y * l, mira[2] + d.z * l]; fov = mez(40, fin.fov, k); foco = mez(l, l * fin.foco, km); abre = mez(.5, .55, k);
  }
  return { ojo, mira, fov, foco, abre, arriba: sua(ALEJA + 1, DURA - 7, t) };
}
/* con «reducir movimiento», un plano fijo por escena, y del pueblo al cuarto se corta */
export const quieto = t => { if (t > ALEJA + 2) return DURA; const p = PLANOS.find(p => t < p[1]) || PLANOS.at(-1); return p[0] + (Math.min(p[1], ALEJA) - p[0]) * .6; };
export const FRASES = [[1.6, 7.6, 'En la mejilla de la abuela hay un pueblo.'], [9.4, 15.2, 'Hace mucho que no pasa nada.'], [CAE + 2.2, CAE + 7, 'Dura un segundo.'], [ALEJA + 1.4, ALEJA + 8, 'Allí lo cuentan todo el año.']];
