// La mano como mecanismo: huesos de longitud fija y articulaciones con topes humanos.
// Se describe siempre como mano derecha, en largos de palma (muñeca → nudillo del corazón = 1): +x hacia el meñique, +y hacia las yemas, +z sale por el dorso.
// La izquierda es la misma con x cambiada de signo.
import { M3, unit, cruz, dot, mas, menos, por } from './util.js';
export const G = Math.PI / 180;
export const DEDOS = [[1, 2, 3, 4], [5, 6, 7, 8], [9, 10, 11, 12], [13, 14, 15, 16], [17, 18, 19, 20]], NOMBRE = ['pulgar', 'índice', 'corazón', 'anular', 'meñique'];
// proporciones de una mano media; la calibración pone las tuyas
export const MEDIA = { cmc: [-.29, .29, -.19], nud: [[-.26, 1.02, -.07], [0, 1, 0], [.23, .93, -.02], [.43, .77, -.08]], fal: [[.42, .36, .30], [.50, .31, .25], [.56, .35, .26], [.51, .33, .26], [.38, .24, .22]] };
export const copia = p => ({ cmc: [...p.cmc], nud: p.nud.map(v => [...v]), fal: p.fal.map(v => [...v]) });
// Parámetros: 0-2 sitio, 3-5 giro (incremento), 6 hueco de la palma, 7-12 pulgar, 13+4f dedos (nudillo dobla, nudillo separa, media, punta)
export const NP = 29, PUL = 7, DED = f => 13 + 4 * f;      // f: 0 índice … 3 meñique
export const ANG = ['hueco', 'pul base', 'pul abre', 'pul gira', 'pul nud', 'pul abre2', 'pul punta', ...['ind', 'cor', 'anu', 'meñ'].flatMap(d => [d + ' nud', d + ' abre', d + ' media', d + ' punta'])];
export const MIN = new Float64Array(NP).fill(-1e9), MAX = new Float64Array(NP).fill(1e9), REPOSO = new Float64Array(NP), HOLG = new Float64Array(NP).fill(1e9);
const pon = (i, a, b, r, s) => { MIN[i] = a * G; MAX[i] = b * G; REPOSO[i] = r * G; HOLG[i] = s * G; };
MIN[6] = 0; MAX[6] = 1; REPOSO[6] = .15; HOLG[6] = .35;
pon(7, -32, 52, 0, 40); pon(8, -42, 40, 0, 32); pon(9, -40, 40, 0, 14); pon(10, -8, 62, 12, 35); pon(11, -10, 10, 0, 5); pon(12, -14, 85, 12, 40);
export const SEP = [9, 1, -8, -18];      // separación natural de cada dedo con la mano abierta: rayos que salen de la muñeca
for (let f = 0; f < 4; f++) { const k = DED(f); pon(k, -22, 95, 15, 60); pon(k + 1, -24, 24, 0, 10); pon(k + 2, 0, 116, 15, 70); pon(k + 3, -3, 82, 10, 45); }
// base del pulgar: hacia dónde apunta con la mano abierta y hacia dónde se dobla
const dp = unit([-.56, .74, -.36]), zp0 = [-.75, -.35, .55], zp = unit(mas(zp0, dp, -dot(zp0, dp))); export const BPUL = M3.cols(cruz(dp, zp), dp, zp);
const X = [1, 0, 0], Y = [0, 1, 0], Z = [0, 0, 1], rx = a => M3.eje(X, a), ry = a => M3.eje(Y, a), rz = a => M3.eje(Z, a);
const TUERCE = [6, 0, -5, -11];      // al cerrar el puño los dedos convergen hacia el escafoides
const BDED = [0, 1, 2, 3].map(f => M3.por(rz(SEP[f] * G), ry(TUERCE[f] * G))), HUECO = [0, 0, 9 * G, 20 * G];
export const pivoteMeta = (p, f) => [p.nud[f][0] * .45, .12, -.04];

// θ → 21 puntos y el marco de cada hueso, en el espacio de la palma. ejes: por cada ángulo, [eje, origen, primer punto que mueve, último]
export function directa(p, th, sal = {}) {
  const P = sal.P || (sal.P = Array.from({ length: 21 }, () => [0, 0, 0])), F = sal.F || (sal.F = new Array(21)), E = sal.E || (sal.E = new Array(NP)), Q = sal.M || (sal.M = new Array(4)); P[0] = [0, 0, 0]; F[0] = M3.I();
  sal.B = BPUL; { let B = BPUL, k = PUL; P[1] = p.cmc; E[k] = [por(M3.col(B, 0), -1), P[1], 2, 4]; B = M3.por(B, rx(-th[k])); E[k + 1] = [M3.col(B, 2), P[1], 2, 4]; B = M3.por(B, rz(th[k + 1])); E[k + 2] = [M3.col(B, 1), P[1], 3, 4]; B = M3.por(B, ry(th[k + 2])); F[1] = B; P[2] = mas(P[1], M3.col(B, 1), p.fal[0][0]);
    E[k + 3] = [por(M3.col(B, 0), -1), P[2], 3, 4]; B = M3.por(B, rx(-th[k + 3])); E[k + 4] = [M3.col(B, 2), P[2], 3, 4]; B = M3.por(B, rz(th[k + 4])); F[2] = B; P[3] = mas(P[2], M3.col(B, 1), p.fal[0][1]);
    E[k + 5] = [por(M3.col(B, 0), -1), P[3], 4, 4]; B = M3.por(B, rx(-th[k + 5])); F[3] = B; P[4] = mas(P[3], M3.col(B, 1), p.fal[0][2]); F[4] = B; }
  for (let f = 0; f < 4; f++) {
    const a = 5 + 4 * f, k = DED(f), l = p.fal[f + 1]; let B = BDED[f];
    if (HUECO[f]) { const c = pivoteMeta(p, f), R = rx(-HUECO[f] * th[6]); P[a] = mas(c, M3.v(R, menos(p.nud[f], c))); B = M3.por(R, B); } else P[a] = p.nud[f];
    Q[f] = B;    E[k] = [por(M3.col(B, 0), -1), P[a], a + 1, a + 3]; B = M3.por(B, rx(-th[k])); E[k + 1] = [M3.col(B, 2), P[a], a + 1, a + 3]; B = M3.por(B, rz(th[k + 1])); F[a] = B; P[a + 1] = mas(P[a], M3.col(B, 1), l[0]);
    E[k + 2] = [por(M3.col(B, 0), -1), P[a + 1], a + 2, a + 3]; B = M3.por(B, rx(-th[k + 2])); F[a + 1] = B; P[a + 2] = mas(P[a + 1], M3.col(B, 1), l[1]);
    E[k + 3] = [por(M3.col(B, 0), -1), P[a + 2], a + 3, a + 3]; B = M3.por(B, rx(-th[k + 3])); F[a + 2] = B; P[a + 3] = mas(P[a + 2], M3.col(B, 1), l[2]); F[a + 3] = B;
  }
  return sal;
}
export { HUECO };
