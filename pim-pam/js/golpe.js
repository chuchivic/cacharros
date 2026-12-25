/* El golpe. Todo es función pura del instante t, en segundos; t = 0 es cuando la pelota toca la goma. Decímetros.
   La pelota llega como en el punto elegido de TT4D. El contacto se simula aquí, y las constantes están ajustadas para que salga como en ese punto:
   19,3 m/s y 56 vueltas por segundo. El gesto del brazo es provisional: el real entra en la fase 3. */
import { mat, v3 } from './pintor.js';
const PI2 = 2 * Math.PI, lim = (v, a, b) => v < a ? a : v > b ? b : v, sua = (a, b, v) => { v = lim((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v) };
/* ---- contacto: muelle con amortiguador hacia dentro y otro a lo largo, que solo agarra hasta donde da el rozamiento. Unidades del SI ---- */
export const FIS = { m: .0027, R: .02, cierre: 16.1, palaN: 5.70, palaT: 17.0, entra: [9.2, 1.34], giro: -31 * PI2, kn: .73e5, cn: .018, kt: 2.5e4, ct: 2.6, mu: 1.2 };
const ce = FIS.cierre * Math.PI / 180, Nn = [-Math.cos(ce), -Math.sin(ce), 0], Tt = [-Math.sin(ce), Math.cos(ce), 0];
export function choca(f = FIS) {
  const I = 2 / 3 * f.m * f.R ** 2, dt = 1e-6, V = v3.sum(v3.esc(Nn, f.palaN), v3.esc(Tt, f.palaT)), u = v3.res([...f.entra, 0], V), H = [];
  let vn = v3.dot(u, Nn), vt = v3.dot(u, Tt), w = f.giro, z = 0, x = 0, s = 0, a = 0, t = 0;
  while (t < .004) {
    H.push([z, x, s, w, a]); const d = -z, F = d > 0 ? f.kn * d ** 1.35 * (1 - f.cn * vn) : 0; if (t > 2e-5 && (d <= 0 || F <= 0 && vn > 0)) break;
    const vs = vt + f.R * w, L = f.mu * Math.max(F, 0); let T = -f.kt * s - f.ct * vs; if (Math.abs(T) > L) { T = Math.sign(T) * L; s = lim(-(T + f.ct * vs) / f.kt, -.004, .004) } else s += vs * dt;
    vn += F / f.m * dt; vt += T / f.m * dt; w += f.R * T / I * dt; z += vn * dt; x += vt * dt; a += w * dt; t += dt;
  }
  return { H, dura: t, sale: v3.sum(V, v3.sum(v3.esc(Nn, vn), v3.esc(Tt, vt))), giro: w, pala: V, dt };
}
const SIM = choca(), n = SIM.H.length - 1; export const CON = SIM.dura, SALE = v3.esc(SIM.sale, 10);
const lee = t => { const x = lim(t / SIM.dt, 0, n - .001), i = x | 0, f = x - i; return SIM.H[i].map((v, k) => v + (SIM.H[i + 1][k] - v) * f) };
export const PARA = SIM.H.findIndex(h => h[3] > 0) * SIM.dt; const A0 = lee(PARA)[4], A1 = lee(CON)[4];
/* ---- la pala: un giro alrededor del hombro que en el contacto lleva justo la velocidad que pide la simulación ---- */
const Z = Nn, H = (() => { const h = [.05, .30, .95]; return v3.uni(v3.res(h, v3.esc(Z, v3.dot(h, Z)))) })(), K = v3.cruz(Z, H), fi = 48.7 * Math.PI / 180, c = Math.cos(fi), s = Math.sin(fi);
const X = v3.sum(v3.esc(H, c), v3.esc(K, s)), Y = v3.sum(v3.esc(H, -s), v3.esc(K, c));
/* CL: dónde pega, en la hoja. Tl y Ml: hacia arriba y hacia el jugador, vistos desde la pala */
export const CL = [-.10, .08, .072], Tl = [v3.dot(X, Tt), v3.dot(Y, Tt), 0], Ml = [X[2], Y[2], 0]; const R = .2;
const P0 = v3.res(v3.esc(Z, -R), v3.sum(v3.sum(v3.esc(X, CL[0]), v3.esc(Y, CL[1])), v3.esc(Z, CL[2])));
const PIV = [2.2, 1.6, 6.2], r = v3.esc(PIV, -1), w = v3.esc(v3.cruz(r, v3.esc(SIM.pala, 10)), 1 / v3.dot(r, r)), W = v3.lar(w), EJE = v3.uni(w), AM = .8;
function pala(t) { const a = AM * Math.tanh(W * t / AM), G = mat.eje(EJE, a), g = v => mat.gira(G, v), x = g(X), y = g(Y), z = g(Z), p = v3.sum(PIV, g(v3.res(P0, PIV))); return { x, y, z, p, va: W * (1 - Math.tanh(W * t / AM) ** 2), en: q => v3.sum(p, v3.sum(v3.sum(v3.esc(x, q[0]), v3.esc(y, q[1])), v3.esc(z, q[2]))) } }
const loc = (a, b) => [CL[0] + Tl[0] * a, CL[1] + Tl[1] * a, CL[2] + b];
/* lo que se hunde la goma y lo que se aplasta la pelota; el resto lo cede la madera */
const hunde = d => .0185 * (1 - Math.exp(-d / .03)), FIN_P = pala(CON).en(loc(lee(CON)[1] * 10, R));
/* ---- la pelota ---- */
export const TB = -.13;
const G = 98, bote = [-92 * -TB, 0, 0];
export function pelota(t) {
  if (t <= 0) { const d = t - TB; if (d > 0) return [92 * t, 13.4 * t - G / 2 * t * t, 0]; const y = 13.4 * TB - G / 2 * TB * TB; return [92 * TB + 105 * d, y - 38 * d - 90 * d * d, 0] }
  if (t < CON) { const [z, x] = lee(t), d = -z * 10, h = hunde(d), pl = Math.min(d * .60, d - h); return pala(t).en(loc(x * 10, R - h - pl)) }
  const d = t - CON, tb = .186, f = d => [SALE[0] * d + 240 * d * d, SALE[1] * d - 110 * d * d, SALE[2] * d]; if (d < tb) return v3.sum(FIN_P, f(d));
  const q = f(tb), e = d - tb; return v3.sum(FIN_P, [q[0] - 95 * e, q[1] + 30 * e - 90 * e * e, 0]);
}
/* cuánto ha girado; cero en el instante en que se para */
export const angulo = t => t < 0 ? FIS.giro * t - A0 : t < CON ? lee(t)[4] - A0 : A1 - A0 + SIM.giro * (t - CON);
export const vueltas = t => (t < 0 ? FIS.giro : t < CON ? lee(t)[3] : SIM.giro) / PI2;
export function estado(t) {
  const q = pala(t), brazo = { M: mat.de(q.x, q.y, q.z, q.p), vel: [0, 0, 0], giro: v3.esc(EJE, q.va), cen: PIV };
  const p = pelota(t), h = 2e-6, v = v3.esc(v3.res(pelota(t + h), pelota(t - h)), 1 / (2 * h)), B = mat.eje([0, 0, 1], angulo(t));
  /* la deformación, en el marco de la goma: C, el punto de contacto; N, T y M, fuera, arriba y hacia el jugador */
  const C = q.en(CL), N = q.z, T = v3.sum(v3.esc(q.x, Tl[0]), v3.esc(q.y, Tl[1])), M = v3.sum(v3.esc(q.x, Ml[0]), v3.esc(q.y, Ml[1])), e = v3.res(p, C), zb = v3.dot(e, N), en = t > 0 && t < CON, d = en ? -lee(t)[0] * 10 : 0, u = Math.max(0, t - CON);
  /* la goma tarda en volver: queda un hoyo que se cierra y una onda que se va */
  let res = 0; if (t > 0) for (let i = 0; i <= 24; i++) { const a = Math.min(t, CON) * i / 24; res = Math.max(res, hunde(-lee(a)[0] * 10) * Math.exp(-(t - a) / .00042)) }
  const s1 = lee(CON)[2] * 10, est = en ? lee(t)[2] * 10 : t <= 0 ? 0 : s1 * Math.exp(-u / .0009) * Math.cos(u * PI2 / .0011);
  return { brazo, pelota: { M: mat.de(...B, p), vel: v, giro: [0, 0, vueltas(t) * PI2], cen: p }, p, v, goma: { C, N, T, M, bola: [v3.dot(e, T), v3.dot(e, M), zb, en ? -hunde(d) : Math.max(-.0001, zb - R)], est, res: res * .92, onda: t < CON ? 0 : .0055 * Math.exp(-u / .0014), fase: u * 5200, t } };
}
/* camino recorrido, para sujetar las cerdas de la estela */
const T0 = -.30, T1 = .34, NN = 1280, LON = new Float32Array(NN + 1); for (let i = 1; i <= NN; i++) LON[i] = LON[i - 1] + v3.lar(v3.res(pelota(T0 + (T1 - T0) * i / NN), pelota(T0 + (T1 - T0) * (i - 1) / NN)));
export const camino = t => { const x = lim((t - T0) / (T1 - T0) * NN, 0, NN - .001), i = x | 0; return LON[i] + (LON[i + 1] - LON[i]) * (x - i) };
/* ---- el tiempo: cuánto corre en cada instante. 1 es de verdad ---- */
export const INI = -.24, FIN = .20;
const NUD = [[0, 12200], [CON / 2, 12200], [.0021, 1500], [.008, 260], [.03, 45], [.075, 9], [.15, 1], [9, 1]];
export function ritmo(t) {
  const u = Math.abs(t - CON / 2); let i = 1; while (NUD[i][0] < u) i++; const [a, x] = NUD[i - 1], [b, y] = NUD[i], k = a ? lim(Math.log(u / a) / Math.log(b / a), 0, 1) : 0;
  return Math.exp(-(Math.log(x) + (Math.log(y) - Math.log(x)) * k) - .8 * Math.exp(-(((t - PARA) / .00007) ** 2)));
}
