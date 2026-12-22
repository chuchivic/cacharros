// Geometría del escape de áncora suizo, construida a partir de los ángulos de proyecto.
// Marco local: eje de la rueda en el origen, eje del áncora en (0, d). La rueda gira en
// sentido antihorario; φ es el giro del áncora y ψ el de la rueda.
import { TAU, rot } from './perfiles.js';

const G = Math.PI / 180;
export const ESC = {
  N: 15, R: 2.7,               // dientes y radio de la esquina de reposo
  fb: 5.0 * G,                 // tope de los pasadores de limitación
  fu: 3.0 * G,                 // ángulo al que el diente libra el plano de reposo
  fr: 4.55 * G,                // ángulo al que el talón suelta la piedra
  ancho: 6.5 * G,              // anchura de la piedra vista desde la rueda
  diente: 3.7 * G,             // anchura del plano de impulso del diente
  tiro: 13 * G,                // ángulo de tiro de los planos de reposo
  mu: 0.10,                    // rozamiento acero-rubí engrasado
};
ESC.d = ESC.R / Math.cos(30 * G);
ESC.paso = TAU / ESC.N;

const P = [0, ESC.d];
const enP = (p, f) => { const q = rot([p[0] - P[0], p[1] - P[1]], f); return [q[0] + P[0], q[1] + P[1]]; };
const pol = (R, a) => [R * Math.cos(a), R * Math.sin(a)];

function piedra(lado) {
  // lado +1: entrada (se libera al crecer φ) · lado -1: salida
  const a0 = lado > 0 ? 60 * G : 120 * G;
  const L = enP(pol(ESC.R, a0), lado * ESC.fu);              // esquina reposo/impulso, en el marco del áncora
  // tras cruzar el ancho de la piedra, la esquina del diente llega a la esquina de salida D
  const enD = pol(ESC.R, a0 + ESC.ancho);
  let D, fi;
  if (lado > 0) { fi = 1.85 * G; D = enP(enD, -fi); }
  else {
    let lo = 0, hi = ESC.fr;                                  // el talón debe tener el mismo radio en las dos piedras
    for (let i = 0; i < 60; i++) {
      fi = (lo + hi) / 2; D = enP(enD, fi);
      const h = enP(D, -ESC.fr);
      (Math.hypot(h[0], h[1]) < ESC.Rt) ? hi = fi : lo = fi;
    }
  }
  const h = enP(D, lado * ESC.fr);
  if (lado > 0) ESC.Rt = Math.hypot(h[0], h[1]);
  // plano de reposo: tangente a un arco con centro en el áncora, inclinado el ángulo de tiro
  const v = [L[0] - P[0], L[1] - P[1]], n = Math.hypot(v[0], v[1]);
  let t = [-v[1] / n, v[0] / n]; if (t[0] * L[0] + t[1] * L[1] < 0) t = [-t[0], -t[1]];
  const mov = [-Math.sin(a0), Math.cos(a0)];
  const s = Math.sign(t[0] * mov[1] - t[1] * mov[0]);
  const e = rot(t, s * ESC.tiro), largo = 1.15;
  return { lado, L, D, e, fi, pts: [L, D, [D[0] + e[0] * largo, D[1] + e[1] * largo], [L[0] + e[0] * largo, L[1] + e[1] * largo]] };
}
export const entrada = piedra(1), salida = piedra(-1);

/* Diente de maza: esquina de reposo en ángulo 0, talón detrás y algo más alto. */
export const diente = (() => {
  const a = pol(ESC.R, 0), b = pol(ESC.Rt, -ESC.diente);
  const rf = ESC.R * 0.735;
  return {
    esquina: a, talon: b,
    cara: pol(ESC.R * 0.86, -3.4 * G),                       // cara delantera, vencida hacia atrás: solo toca la punta
    pts: [pol(rf, -9.4 * G), pol(rf + 0.03, -7.4 * G), pol(ESC.R * 0.80, -5.0 * G), pol(ESC.R * 0.86, -3.4 * G), a, b,
      pol(ESC.Rt * 0.985, -ESC.diente - 0.35 * G), pol(ESC.R * 0.90, -7.3 * G), pol(ESC.R * 0.82, -9.9 * G), pol(rf + 0.05, -13.2 * G), pol(rf, -15.2 * G)].reverse(),
  };
})();
export const ruedaEscape = (() => { const o = []; for (let k = 0; k < ESC.N; k++) for (const p of diente.pts) o.push(rot(p, k * ESC.paso)); return o; })();

/* ---------- Función de contacto ----------
   Para cada φ, ángulo ψ al que el primer diente que llega toca la piedra, con el punto y
   la normal del toque. Sale de intersecar el diente real con la piedra real; de aquí
   nacen solos el reposo, el tiro, el impulso en la piedra, el impulso en el talón y la caída. */
const DP = [diente.cara, diente.esquina, diente.talon];
function toque(pd, f) {
  const S = pd.pts.map(p => enP(p, f)), a0 = pd.lado > 0 ? 60 * G : 120 * G;
  let mejor = null;
  const corte = (A, B, r) => {                               // corte de un segmento con un círculo centrado en la rueda
    const dx = B[0] - A[0], dy = B[1] - A[1], a = dx * dx + dy * dy, b = 2 * (A[0] * dx + A[1] * dy), c = A[0] * A[0] + A[1] * A[1] - r * r;
    const q = b * b - 4 * a * c; if (q < 0) return [];
    return [(-b - Math.sqrt(q)) / 2 / a, (-b + Math.sqrt(q)) / 2 / a].filter(t => t >= -1e-9 && t <= 1 + 1e-9).map(t => [A[0] + dx * t, A[1] + dy * t]);
  };
  const cand = [];
  const caras = [[S[3], S[0], 'reposo'], [S[0], S[1], 'piedra']];
  for (const v of [diente.esquina, diente.talon]) {
    const r = Math.hypot(v[0], v[1]), av = Math.atan2(v[1], v[0]);
    for (const [A, B, tipo] of caras) for (const p of corte(A, B, r)) {
      const l = Math.hypot(B[0] - A[0], B[1] - A[1]);
      cand.push({ ps: Math.atan2(p[1], p[0]) - av, tipo, p, n: [-(B[1] - A[1]) / l, (B[0] - A[0]) / l] });
    }
  }
  for (const v of [S[0], S[1]]) {
    const r = Math.hypot(v[0], v[1]), av = Math.atan2(v[1], v[0]);
    for (const [A, B, tipo] of [[DP[0], DP[1], 'reposo'], [DP[1], DP[2], 'diente']]) for (const q of corte(A, B, r)) {
      const ps = av - Math.atan2(q[1], q[0]), l = Math.hypot(B[0] - A[0], B[1] - A[1]);
      cand.push({ ps, tipo, p: v, n: rot([-(B[1] - A[1]) / l, (B[0] - A[0]) / l], ps) });
    }
  }
  for (const c of cand) { if (c.ps < a0 - 14 * G || c.ps > a0 + 16 * G) continue; if (!mejor || c.ps < mejor.ps) mejor = c; }
  if (!mejor) return null;
  // la normal se orienta en el sentido en que la rueda empuja
  const { p, n } = mejor, giro = p[0] * n[1] - p[1] * n[0];
  if (giro < 0) mejor.n = [-n[0], -n[1]];
  return mejor;
}

export const TABLA = (() => {
  const paso = 0.01 * G, max = 6 * G, n = Math.round(2 * max / paso) + 1;
  const TIPOS = ['reposo', 'piedra', 'diente'];
  const hacer = pd => {
    const C = new Float64Array(n).fill(Infinity), T = new Int8Array(n).fill(-1);
    // jacobianos: normal y tangente, sobre φ y sobre ψ
    const Jfn = new Float64Array(n), Jwn = new Float64Array(n), Jft = new Float64Array(n), Jwt = new Float64Array(n);
    for (let i = 0; i < n; i++) {
      const f = -max + i * paso, c = toque(pd, f);
      if (!c) continue;
      C[i] = c.ps; T[i] = TIPOS.indexOf(c.tipo);
      const [px, py] = c.p, [nx, ny] = c.n, tx = -ny, ty = nx;
      Jfn[i] = (px - P[0]) * ny - (py - P[1]) * nx; Jwn[i] = px * ny - py * nx;
      Jft[i] = (px - P[0]) * ty - (py - P[1]) * tx; Jwt[i] = px * ty - py * tx;
    }
    return { C, T, Jfn, Jwn, Jft, Jwt };
  };
  return { paso, max, n, E: hacer(entrada), S: hacer(salida) };
})();

// Polígonos en posición, para dibujar y para comprobar colisiones
export const piedraEn = (pd, f) => pd.pts.map(p => enP(p, f));
export const ruedaEn = psi => ruedaEscape.map(p => rot(p, psi));
