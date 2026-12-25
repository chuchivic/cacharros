// La órbita de la Soyuz 9 como función pura del minuto de vuelo: despegue de Baikonur el 1 de junio de 1970 a las
// 19:00 UT, inclinación de 51,7° y una vuelta cada 88,6 minutos. De ahí salen el suelo que pasa por debajo y el Sol.
const R = Math.PI / 180, INC = 51.7 * R, SI = Math.sin(INC), CI = Math.cos(INC);
export const VUELTA = 88.6;
const DESPEGUE = Date.UTC(1970, 5, 1, 19, 0), J2000 = Date.UTC(2000, 0, 1, 12);
const dias = (ms) => (ms - J2000) / 864e5, giro = (ms) => (280.46061837 + 360.98564736629 * dias(ms)) % 360;
const U0 = Math.asin(Math.sin(45.96 * R) / SI), NODO = giro(DESPEGUE) + 63.3 - Math.atan2(CI * Math.sin(U0), Math.cos(U0)) / R, REGRESION = -5 / 1440;

const v3 = (la, lo) => [Math.cos(la) * Math.cos(lo), Math.sin(la), -Math.cos(la) * Math.sin(lo)];   // y = eje de la Tierra
export const punto = (a, b, c) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cruz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const uni = (a) => { const l = Math.hypot(...a); return a.map((x) => x / l); };

/** Dirección del Sol, fija a la Tierra. */
function sol(ms) {
  const n = dias(ms), g = (357.528 + 0.9856003 * n) * R, l = (280.46 + 0.9856474 * n + 1.915 * Math.sin(g)) * R, e = 23.44 * R;
  return v3(Math.asin(Math.sin(e) * Math.sin(l)), Math.atan2(Math.cos(e) * Math.sin(l), Math.cos(l)) - giro(ms) * R);
}
function sitio(m) {
  const u = U0 + 2 * Math.PI * m / VUELTA, ms = DESPEGUE + m * 6e4;
  return v3(Math.asin(SI * Math.sin(u)), (NODO + REGRESION * m - giro(ms)) * R + Math.atan2(CI * Math.sin(u), Math.cos(u)));
}
/** Estado a los `m` minutos del despegue: dónde está, hacia dónde va, el Sol y su altura sobre el horizonte del suelo. */
export function estado(m) {
  const p = sitio(m), q = sitio(m + 0.05), s = sol(DESPEGUE + m * 6e4), av = uni(q.map((x, k) => x - p[k])), de = uni(cruz(av, p));
  return { p, avance: uni(cruz(p, de)), derecha: de, sol: s, alturaSol: Math.asin(punto(p, s)) / R, lat: Math.asin(p[1]) / R, lon: Math.atan2(-p[2], p[0]) / R, fecha: new Date(DESPEGUE + m * 6e4) };
}
/** Minutos de entrada y salida de cada uno de los cuatro pasos seguidos sobre la Unión Soviética, el 10 de junio. */
const min = (h, mi) => (Date.UTC(1970, 5, 10, h, mi) - DESPEGUE) / 6e4;
export const PASOS = [[min(14, 5), min(14, 20)], [min(15, 34), min(15, 51)], [min(17, 5), min(17, 23)], [min(18, 34), min(18, 54)]];

/** Orientación de la ventanilla: `rumbo` respecto al avance (0 delante, 90 derecha, 180 atrás) y `baja`, grados que se inclina hacia el suelo.
 *  Devuelve las tres columnas que llevan del espacio de la escena (x derecha, y arriba, -z hacia la ventanilla) al de la Tierra. */
export function orienta(e, rumbo, baja) {
  const r = rumbo * R, b = baja * R, f = e.avance.map((x, k) => x * Math.cos(r) + e.derecha[k] * Math.sin(r));
  const frente = f.map((x, k) => x * Math.cos(b) - e.p[k] * Math.sin(b)), arriba = f.map((x, k) => x * Math.sin(b) + e.p[k] * Math.cos(b));
  return { x: cruz(frente, arriba), y: arriba, z: frente.map((x) => -x) };
}
