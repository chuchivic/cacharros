/* El golpe. Todo es función pura del instante t, en segundos; t = 0 es cuando la pelota toca la goma. Decímetros.
   La pelota llega como en el punto elegido de TT4D y sale a la misma velocidad, 23 m/s, pero con el efecto de un topspin de verdad: 117 vueltas por segundo.
   La pala va muy tumbada, 52° pasada la vertical, y barre hacia delante y hacia arriba por encima de la pelota. pala(t) solo vale alrededor del contacto; el resto del tiempo la pala la lleva la mano (js/escena.js). */
import { mat, v3 } from './pintor.js';
import { NUDOS } from './punto.js';
const PI2 = 2 * Math.PI, lim = (v, a, b) => v < a ? a : v > b ? b : v, sua = (a, b, v) => { v = lim((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v) };
/* ---- contacto: muelle con amortiguador hacia dentro y otro a lo largo, que solo agarra hasta donde da el rozamiento.
   brazo: la pelota se hunde y el borde del hoyo también la empuja, sin hacerla girar; de lo que tira la goma, solo esta parte se vuelve giro. Unidades del SI ---- */
export const FIS = { m: .0027, R: .02, cierre: 52, palaN: 6.0654, palaT: 19.5261, brazo: .5502, entra: [5.31, -.50], giro: -32 * PI2, kn: .729e5, cn: .018, kt: 2.5e4, ct: 2.6, mu: 1.6 };
const ce = FIS.cierre * Math.PI / 180, Nn = [-Math.cos(ce), -Math.sin(ce), 0], Tt = [-Math.sin(ce), Math.cos(ce), 0];
export function choca(f = FIS) {
  const I = 2 / 3 * f.m * f.R ** 2, rb = f.R * f.brazo, dt = 1e-6, V = v3.sum(v3.esc(Nn, f.palaN), v3.esc(Tt, f.palaT)), u = v3.res([...f.entra, 0], V), H = [];
  let vn = v3.dot(u, Nn), vt = v3.dot(u, Tt), w = f.giro, z = 0, x = 0, s = 0, a = 0, t = 0, Fa = 0, Ta = 0;
  while (t < .004) {
    H.push([z, x, s, w, a, Fa, Ta]); const d = -z, F = d > 0 ? f.kn * d ** 1.35 * (1 - f.cn * vn) : 0; if (t > 2e-5 && (d <= 0 || F <= 0 && vn > 0)) break;
    const vs = vt + rb * w, L = f.mu * Math.max(F, 0); let T = -f.kt * s - f.ct * vs; if (Math.abs(T) > L) { T = Math.sign(T) * L; s = lim(-(T + f.ct * vs) / f.kt, -.004, .004) } else s += vs * dt;
    vn += F / f.m * dt; vt += T / f.m * dt; w += rb * T / I * dt; z += vn * dt; x += vt * dt; a += w * dt; t += dt; Fa = F; Ta = T;
  }
  return { H, dura: t, sale: v3.sum(V, v3.sum(v3.esc(Nn, vn), v3.esc(Tt, vt))), giro: w, pala: V, dt };
}
const SIM = choca(), n = SIM.H.length - 1; export const CON = SIM.dura, SALE = v3.esc(SIM.sale, 10);
const lee = t => { const x = lim(t / SIM.dt, 0, n - .001), i = x | 0, f = x - i; return SIM.H[i].map((v, k) => v + (SIM.H[i + 1][k] - v) * f) };
export const PARA = SIM.H.findIndex(h => h[3] > 0) * SIM.dt; const A0 = lee(PARA)[4], A1 = lee(CON)[4];
/* ---- la pala: un giro que en el contacto lleva justo la velocidad que pide la simulación ---- */
const Z = Nn, H = (() => { const h = [.05, .30, .95]; return v3.uni(v3.res(h, v3.esc(Z, v3.dot(h, Z)))) })(), K = v3.cruz(Z, H), fi = 50 * Math.PI / 180, c = Math.cos(fi), s = Math.sin(fi);
const X = v3.sum(v3.esc(H, c), v3.esc(K, s)), Y = v3.sum(v3.esc(H, -s), v3.esc(K, c));
/* CL: dónde pega, en la hoja. Tl y Ml: hacia arriba y hacia el jugador, vistos desde la pala */
export const CL = [-.10, .08, .072], Tl = [v3.dot(X, Tt), v3.dot(Y, Tt), 0], Ml = [X[2], Y[2], 0]; const R = .2;
const P0 = v3.res(v3.esc(Z, -R), v3.sum(v3.sum(v3.esc(X, CL[0]), v3.esc(Y, CL[1])), v3.esc(Z, CL[2])));
/* GIRA: cómo gira la mano al pegar (rad/s), de taller/gesto.py. De ahí sale el eje: el que da en la goma la velocidad de la simulación */
const GIRA = [20.5, 41, 30.7], VP = v3.esc(SIM.pala, 10), w = v3.res(GIRA, v3.esc(VP, v3.dot(GIRA, VP) / v3.dot(VP, VP))), W = v3.lar(w), EJE = v3.uni(w), PIV = v3.res(v3.esc(Z, -R), v3.esc(v3.cruz(VP, w), 1 / (W * W))), AM = .8;
export function pala(t) { const a = AM * Math.tanh(W * t / AM), G = mat.eje(EJE, a), g = v => mat.gira(G, v), x = g(X), y = g(Y), z = g(Z), p = v3.sum(PIV, g(v3.res(P0, PIV))); return { x, y, z, p, va: W * (1 - Math.tanh(W * t / AM) ** 2), en: q => v3.sum(p, v3.sum(v3.sum(v3.esc(x, q[0]), v3.esc(y, q[1])), v3.esc(z, q[2]))) } }
const loc = (a, b) => [CL[0] + Tl[0] * a, CL[1] + Tl[1] * a, CL[2] + b];
/* lo que se hunde la goma y lo que se aplasta la pelota; el resto lo cede la madera */
const hunde = d => .0185 * (1 - Math.exp(-d / .03)), FIN_P = pala(CON).en(loc(lee(CON)[1] * 10, R));
/* ---- la pelota: entre golpe y golpe vuela con rozamiento y efecto desde cada nudo; al final bota en el suelo ---- */
const PASO = 1 / 2000, T0 = -1.42, T1 = 1.7, VUE = [], SUELOS_ = []; let DESDE = 0; const ac = (v, w) => { const f = -.1407 * v3.lar(v) / 10, m = v3.esc(v3.cruz(w, v), 1.8e-3); return [f * v[0] + m[0], f * v[1] + m[1] - 98.1, f * v[2] + m[2]] };
{
  const NU = NUDOS.map(n => ({ ...n })), suelo = -11.1; let i = 0, p, v, w; const pon = n => { p = [...n.p]; v = [...n.v]; w = n.w };
  /* antes del primer dato la pelota ya venía: se deshace el bote y se vuela hacia atrás (inventado) */
  { const n = NU[0]; p = [...n.p]; v = [n.v[0] * 1.15, -n.v[1] / .9, n.v[2] * 1.15]; const at = []; for (let t = n.t; t > T0 - .02; t -= PASO) { const a = ac(v, n.w); p = v3.res(p, v3.esc(v, PASO)); v = v3.res(v, v3.esc(a, PASO)); at.push(p) } VUE.push(...at.reverse()) }
  DESDE = VUE.length; pon(NU[0]); for (let t = NU[0].t; t < T1; t += PASO) {
    while (i + 1 < NU.length && t >= NU[i + 1].t) pon(NU[++i]);
    VUE.push(p); const a = ac(v, w), vm = v3.sum(v, v3.esc(a, PASO / 2)), b = ac(vm, w); p = v3.sum(p, v3.esc(vm, PASO)); v = v3.sum(v, v3.esc(b, PASO));
    if (p[1] < suelo && v[1] < 0) { SUELOS_.push(t); p[1] = suelo; v = [v[0] * .8, -v[1] * .72, v[2] * .8]; w = v3.esc(w, .6) }
  }
}
const V0 = NUDOS[0].t - PASO * DESDE, vuelo = t => { const x = lim((t - V0) / PASO, 1, VUE.length - 3), i = x | 0, f = x - i; return v3.mez(VUE[i], VUE[i + 1], f) };
/* cuándo bota y cuándo la golpean, para el sonido */
export const SUELOS = SUELOS_, BOTES = NUDOS.filter(n => n.tipo === 'm').map(n => n.t), GOLPES = NUDOS.filter(n => n.tipo === 'h').map(n => n.t);
/* junto al contacto, las rectas de la simulación; lejos, el vuelo */
const VIN = [FIS.entra[0] * 10, FIS.entra[1] * 10, 0];
export function pelota(t) {
  if (t >= 0 && t < CON) { const [z, x] = lee(t), d = -z * 10, h = hunde(d), pl = Math.min(d * .60, d - h); return pala(t).en(loc(x * 10, R - h - pl)) }
  const u = t < 0 ? t : t - CON, k = sua(.001, .03, Math.abs(u)), recta = t < 0 ? [VIN[0] * u, VIN[1] * u - 49 * u * u, 0] : v3.sum(FIN_P, v3.sum(v3.esc(SALE, u), v3.esc(ac(SALE, [0, 0, SIM.giro]), u * u / 2)));
  return k <= 0 ? recta : v3.mez(recta, vuelo(u), k);
}
/* cuánto ha girado; cero en el instante en que se para */
export const angulo = t => t < 0 ? FIS.giro * t - A0 : t < CON ? lee(t)[4] - A0 : A1 - A0 + SIM.giro * (t - CON);
/* el brochazo que la goma le deja a la pelota: entre qué ángulos, vistos desde la pelota, la ha rozado hasta ahora */
export function roce(t) { if (t <= 0) return [0, 0, 0]; const b = Math.min(t, CON); let m = 9, M = -9; for (let i = 0; i <= 12; i++) { const k = b * i / 12, z = pala(k).z, a = Math.atan2(-z[1], -z[0]) - angulo(k); m = Math.min(m, a); M = Math.max(M, a) } return [m, M, sua(0, .0005, t)] }
/* el roce, de 0 a 1: cuánto aprieta la pelota, cuánto tira la goma de ella (con signo) y a qué giro va (1, el de salida) */
const FM = Math.max(...SIM.H.map(h => h[5])), TM = Math.max(...SIM.H.map(h => Math.abs(h[6])));
export const fuerzas = t => { const h = lee(t), k = t > 0 && t < CON ? 1 : 0; return [k * h[5] / FM, k * h[6] / TM, (t < 0 ? FIS.giro : t < CON ? h[3] : SIM.giro) / SIM.giro] };
export const vueltas = t => (t < 0 ? FIS.giro : t < CON ? lee(t)[3] : SIM.giro) / PI2;
export function estado(t, q = pala(t)) {
  const p = pelota(t), h = 2e-6, v = v3.esc(v3.res(pelota(t + h), pelota(t - h)), 1 / (2 * h)), B = mat.eje([0, 0, 1], angulo(t));
  /* la deformación, en el marco de la goma: C, el punto de contacto; N, T y M, fuera, arriba y hacia el jugador */
  const C = q.en(CL), N = q.z, T = v3.sum(v3.esc(q.x, Tl[0]), v3.esc(q.y, Tl[1])), M = v3.sum(v3.esc(q.x, Ml[0]), v3.esc(q.y, Ml[1])), e = v3.res(p, C), zb = v3.dot(e, N), en = t > 0 && t < CON, d = en ? -lee(t)[0] * 10 : 0, u = Math.max(0, t - CON);
  /* la goma tarda en volver: queda un hoyo que se cierra y una onda que se va */
  let res = 0; if (t > 0) for (let i = 0; i <= 24; i++) { const a = Math.min(t, CON) * i / 24; res = Math.max(res, hunde(-lee(a)[0] * 10) * Math.exp(-(t - a) / .00042)) }
  const s1 = lee(CON)[2] * 10, est = en ? lee(t)[2] * 10 : t <= 0 ? 0 : s1 * Math.exp(-u / .0009) * Math.cos(u * PI2 / .0011);
  return { pelota: { M: mat.de(...B, p), vel: v, giro: [0, 0, vueltas(t) * PI2], cen: p }, p, v, goma: { C, N, T, M, bola: [v3.dot(e, T), v3.dot(e, M), zb, en ? -hunde(d) : Math.max(-.0001, zb - R)], est, res: res * .92, onda: t < CON ? 0 : .0055 * Math.exp(-u / .0014), fase: u * 5200, t } };
}
/* camino recorrido, para sujetar las cerdas de la estela */
const NN = 6300, LON = new Float32Array(NN + 1); for (let i = 1; i <= NN; i++) LON[i] = LON[i - 1] + v3.lar(v3.res(pelota(T0 + (T1 - T0) * i / NN), pelota(T0 + (T1 - T0) * (i - 1) / NN)));
export const camino = t => { const x = lim((t - T0) / (T1 - T0) * NN, 0, NN - .001), i = x | 0; return LON[i] + (LON[i + 1] - LON[i]) * (x - i) };
/* ---- el tiempo: cuánto corre en cada instante. 1 es de verdad ---- */
export const INI = -1.4, FIN = 1.3;
/* arranca casi parado, mientras se enciende la luz, y al final se va parando */
const NUD = [[0, 2700], [CON / 2, 2700], [.0024, 700], [.005, 300], [.0095, 170], [.018, 55], [.036, 14], [.075, 4.5], [.15, 1], [9, 1]];
export function ritmo(t) {
  const u = Math.abs(t - CON / 2); let i = 1; while (NUD[i][0] < u) i++; const [a, x] = NUD[i - 1], [b, y] = NUD[i], k = a ? lim(Math.log(u / a) / Math.log(b / a), 0, 1) : 0;
  /* el viaje con la pelota, de una pala a la otra, y la vuelta por encima de la mesa van unas cinco y ocho veces más lentos */
  const ex = t < 0 ? 1.65 * sua(-.80, -.655, t) : 2.6 * (1 - sua(.14, .36, t));
  return Math.exp(-3 * (1 - sua(INI, INI + .11, t)) - 1.6 * sua(FIN - .14, FIN, t) - Math.max(ex, Math.log(x) + (Math.log(y) - Math.log(x)) * k) - 1.5 * Math.exp(-(((t - PARA) / .00009) ** 2)));
}
