// El trazado: por dónde va la silla en cada segundo de vuelo `u`. Siempre hacia -Z; las curvas son desplazamientos de lado.
// d = -z, metros hacia delante. La altura `y` es la del suelo de la silla (la cabeza va 1,2 m por encima). Sin three ni DOM.
import { adelante, arriba, hunde, toque, SUBIDA, REVIENTA, CAIDA, LLEGA, PRIMERA, acota, suave } from './ritmo.js';

export const PISO = 3.6, AZOTEA = 26, TERRAZA = 24;               // alto de una planta; tejado de salida; suelo de la terraza de la familia
export const SALON = { u0: 12.05, u1: 13.55, suelo: 7.2, alto: 3.4, medio: 3.5, puerta: 1.55, dintel: 2.95 };
export const PLAZA = { u0: SALON.u1, u1: 17.3, medio: 31 };
const H = 1 / 240, N = Math.round(LLEGA / H) + 1;

// [u, metros]: entre punto y punto, una curva sin tirones
const LADO = [[0, 0], [2.4, 0], [5.6, -9], [8.8, 4], [11.6, -4], [14.2, -4], [16.8, 3], [19.6, -6], [22.6, 2], [LLEGA, 2]];
const ALTO = [[0, AZOTEA], [0.1, AZOTEA], [1.75, 29.6], [5.2, 8.6], [7.2, 11.4], [9.4, 7.2], [11.7, SALON.suelo + 0.62], [13.6, SALON.suelo + 0.62], [15.6, 3.0], [16.7, 3.0], [19, 9], [21, 6.6], [SUBIDA, 8.4]];
const curva = (P, u) => { for (let i = 1; i < P.length; i++) if (u <= P[i][0]) { const [a, p] = P[i - 1], [b, q] = P[i], t = acota((u - a) / (b - a), 0, 1); return p + (q - p) * t * t * t * (t * (t * 6 - 15) + 10); } return P.at(-1)[1]; };

const D = new Float64Array(N), Y = new Float64Array(N);
{
  let forma = 0; for (let i = 1; i < N; i++) { const c = i * H - REVIENTA; if (c > 0) forma += hunde(c) * H; }
  let cima = curva(ALTO, SUBIDA); for (let i = 1; i < N; i++) cima += arriba(i * H) * H; const V = (cima - TERRAZA) / forma;
  Y[0] = AZOTEA; for (let i = 1; i < N; i++) { const u = i * H; D[i] = D[i - 1] + (adelante(u) + adelante(u - H)) / 2 * H; Y[i] = u <= SUBIDA ? curva(ALTO, u) : Y[i - 1] + (u <= REVIENTA ? arriba(u) : -V * hunde(u - REVIENTA)) * H; }
}
export const CIMA = Y[Math.round(REVIENTA / H)], LARGO = D[N - 1];
// entre muestra y muestra, una cúbica: con rectas, la aceleración iría a saltitos
const pasos = (P) => P.map((_, i) => { const a = Math.max(0, i - 1), b = Math.min(N - 1, i + 1); return (P[b] - P[a]) / (b - a); }), VD = pasos(D), VY = pasos(Y);
const entre = (P, V, i, f) => { const g = 1 - f; return (P[i] * (1 + 2 * f) + V[i] * f) * g * g + (P[i + 1] * (3 - 2 * f) - V[i + 1] * g) * f * f; };
/** Sitio en el segundo u: { x, y, z, d, vy, vz (hacia delante) }. */
export function punto(u, o = {}) {
  const q = acota(u / H, 0, N - 1.000001), i = Math.floor(q), f = q - i; o.d = entre(D, VD, i, f); o.z = -o.d; o.y = entre(Y, VY, i, f); o.x = curva(LADO, u); o.vz = u >= LLEGA ? 0 : adelante(u); o.vy = u > 0 && u < LLEGA ? (VY[i] + (VY[i + 1] - VY[i]) * f) / H : 0; return o;
}
/** En qué segundo se pasa por el metro d. */
export function cuando(d) { if (d <= 0) return 0; let a = 0, b = N - 1; while (b - a > 1) { const m = (a + b) >> 1; if (D[m] < d) a = m; else b = m; } return a * H; }
export const en = (u) => punto(u).d, desvio = (d) => curva(LADO, cuando(d));

/** Hacia dónde apunta el cohete, en radianes sobre la horizontal: sale casi de pie, se tuerce y sigue la marcha. */
export function morro(u) {
  const de = (w) => { const p = punto(Math.max(w, 0.02)); return Math.atan2(p.vy, Math.max(p.vz, 4)); };
  let m = 0; for (const k of [-0.2, -0.1, 0, 0.1, 0.2]) m += de(u + k) / 5; const q = suave(0.5, 2.6, u), sube = suave(SUBIDA + 0.6, SUBIDA + 3.4, u); return (1.2 * (1 - q) + m * q) * (1 - sube) + 1.42 * sube;
}
/** Frente de luz: hasta qué metro está encendida la ciudad después de la campanada k. */
export const FRENTE = [14, ...Array.from({ length: 11 }, (_, i) => en(toque(i + 2) + 0.9)), 6000];
