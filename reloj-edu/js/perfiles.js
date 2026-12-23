// Perfiles 2D de las piezas dentadas. Todo en milímetros y radianes.
// Este módulo no sabe nada de 3D: lo comparten la física, el dibujo y las pruebas.

export const TAU = Math.PI * 2;
export const rot = (p, a) => { const c = Math.cos(a), s = Math.sin(a); return [p[0] * c - p[1] * s, p[0] * s + p[1] * c]; };

/* ---------- Dentado cicloidal ----------
   Relojería usa cicloides, no evolventes: con piñones de 7 a 12 alas la evolvente
   quedaría socavada. La cabeza del diente es una epicicloide generada por un círculo
   de la mitad del radio primitivo del compañero; con ese círculo la hipocicloide del
   pie degenera en un radio recto. Cabeza de uno y pie del otro son conjugados, así que
   la relación de velocidades es constante en todo el engrane. */

function epicicloide(r, rho, u) {
  const k = (r + rho) / rho;
  return [(r + rho) * Math.cos(u) - rho * Math.cos(k * u), (r + rho) * Math.sin(u) - rho * Math.sin(k * u)];
}
// Punto de la epicicloide a radio dado (bisección) → ángulo polar
function epiAngulo(r, rho, R) {
  let a = 0, b = Math.PI * rho / r;
  for (let i = 0; i < 50; i++) { const m = (a + b) / 2, p = epicicloide(r, rho, m); (Math.hypot(p[0], p[1]) < R) ? a = m : b = m; }
  const p = epicicloide(r, rho, (a + b) / 2);
  return Math.atan2(p[1], p[0]);
}

export function engranaje({ N, m, Nc, grosor, cabeza, pie, punta = 0.28, puntos = 7 }) {
  const r = N * m / 2, rho = Nc * m / 4;           // rho = mitad del radio primitivo del compañero
  const semi = grosor * m / r / 2;                  // semiángulo del diente en el primitivo
  // altura de cabeza: la pedida, o la que deja una meseta mínima en la punta
  let ra = r + cabeza * m;
  while (semi - epiAngulo(r, rho, ra) < punta * m / ra / 2) ra -= 0.004 * m;
  const rf = r - pie * m, fil = Math.min(0.32 * m, (TAU / N - 2 * semi) * rf * 0.42);
  const flanco = [];                                // de la raíz a la punta, flanco derecho (ángulo negativo)
  const da = fil / rf;
  for (let i = 0; i <= 3; i++) {                    // acuerdo redondeado en la raíz
    const t = i / 3 * Math.PI / 2;
    flanco.push([rf + fil * (1 - Math.cos(t)), -semi - da * (1 - Math.sin(t))]);
  }
  flanco.push([r - 0.02 * m, -semi], [r, -semi]);
  for (let i = 1; i <= puntos; i++) {
    const R = r + (ra - r) * Math.pow(i / puntos, 1.25);
    flanco.push([R, -semi + epiAngulo(r, rho, R)]);
  }
  const diente = [...flanco, ...flanco.slice().reverse().map(([R, a]) => [R, -a])];
  const pts = [];
  for (let k = 0; k < N; k++) for (const [R, a] of diente) { const b = a + k * TAU / N; pts.push([R * Math.cos(b), R * Math.sin(b)]); }
  return { N, m, r, ra, rf, semi, pts, porDiente: diente.length };
}

// Par conjugado. El que impulsa va primero; `sentido` es su giro (+1 antihorario).
// Devuelve además las fases de montaje: con ellas los flancos de trabajo se tocan en la línea de centros.
export function par(N1, N2, m, { sentido, gamma, g1 = 1.53, g2 = 1.49, c1, c2, ...resto }) {
  const cab = N => N > 20 ? 1.45 : 0.75;
  c1 ??= cab(N1); c2 ??= cab(N2);
  const A = engranaje({ N: N1, m, Nc: N2, grosor: g1, cabeza: c1, pie: c2 + 0.35, ...resto });
  const B = engranaje({ N: N2, m, Nc: N1, grosor: g2, cabeza: c2, pie: c1 + 0.35, ...resto });
  // el pie real se ajusta a la cabeza real del otro
  const fA = gamma - sentido * A.semi, fB = gamma + Math.PI - sentido * B.semi;
  return { A, B, a: (N1 + N2) * m / 2, gamma, sentido, fA, fB };
}
