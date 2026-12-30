// Por dónde va la tubería, en metros: del grifo baja, pasa por detrás de las piernas, sube, da un rizo y llega a la alcachofa.
// Es el mismo recorrido para la cuenta y para el dibujo: los segundos que tarda el agua salen de aquí.
const { hypot, PI, sin, cos, ceil } = Math;
export const AZULEJO = .14, GRIFO = [.49, .91], ALCACHOFA = [-.07, 2.06, .4], FONDO = -.055;
const [gx, gy] = GRIFO, [ax, ay, az] = ALCACHOFA, IZQ = -.63, BAJO = .35, ALTO = 2.17, RIZO = .105, YR = 1.33;

function traza() {
  const P = [[gx, gy, FONDO]], fin = () => P[P.length - 1];
  const recta = (x, y, z) => { const [a, b, c] = fin(), n = ceil(hypot(x - a, y - b, z - c) / .015); for (let i = 1; i <= n; i++) P.push([a + (x - a) * i / n, b + (y - b) * i / n, c + (z - c) * i / n]); };
  // va hacia la esquina c, la redondea con radio r y sale mirando a s
  const codo = (c, s, r = .06) => { const a = fin(), d = hypot(...c.map((v, i) => v - a[i])), e = hypot(...s.map((v, i) => v - c[i])), A = c.map((v, i) => v + (a[i] - v) * r / d), B = c.map((v, i) => v + (s[i] - v) * r / e); recta(...A); for (let i = 1; i <= 8; i++) { const t = i / 8; P.push(c.map((v, k) => (1 - t) ** 2 * A[k] + 2 * t * (1 - t) * v + t * t * B[k])); } };
  codo([gx, BAJO, FONDO], [IZQ, BAJO, FONDO]); codo([IZQ, BAJO, FONDO], [IZQ, YR, FONDO - .025]); recta(IZQ, YR, FONDO - .025);
  for (let i = 1; i <= 44; i++) { const t = i / 44 * 2 * PI; P.push([IZQ + RIZO - RIZO * cos(t), YR + RIZO * sin(t), FONDO - .025 + .055 * i / 44]); }
  recta(IZQ, YR + .2, FONDO); codo([IZQ, ALTO, FONDO], [ax, ALTO, FONDO]); const pared = () => P.length - 1;
  codo([ax, ALTO, FONDO], [ax, ALTO, az]); const k = pared(); codo([ax, ALTO, az], [ax, ay, az], .05); recta(ax, ay, az);
  const S = [0]; for (let i = 1; i < P.length; i++) S.push(S[i - 1] + hypot(...P[i].map((v, j) => v - P[i - 1][j]))); return { P, S, pared: S[k] };
}
const { P, S, pared } = traza();
export const LARGO = S[S.length - 1], EN_PARED = pared; // metros en total, y hasta donde sale de la pared
// El punto que está a s metros del grifo
export function punto(s) { let a = 0, b = S.length - 1; if (s <= 0) return P[0]; if (s >= LARGO) return P[b]; while (b - a > 1) { const m = a + b >> 1; S[m] > s ? b = m : a = m; } const k = (s - S[a]) / (S[b] - S[a]); return P[a].map((v, i) => v + (P[b][i] - v) * k); }
