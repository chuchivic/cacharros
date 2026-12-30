// El guion: qué se ve, qué se lee y por dónde va la nave en cada tramo de scroll.
// foto = [mira a, azimut, elevación, ancho encuadrado, sigue] y dos ángulos de la ventanilla: `r`, rumbo respecto al avance
// (0 delante, -90 al norte, 180 atrás), y `b`, cuánto se inclina hacia el suelo. Azimut 0 es la silla de los cosmonautas.
import { PASOS } from './orbita.js';
const casilla = (c) => [c.charCodeAt(0) - 100.5, 0.35, 4.5 - +c[1]];
const F = (mira, az, el, ancho, r, b, mas = {}) => ({ mira: typeof mira === 'string' ? casilla(mira) : mira, az, el, ancho, r, b: el < 19 && el > 5 ? Math.max(b, 35 - el) : b, sigue: 0, ...mas });
const SALA = (az, r, b, el = 29, mas = {}) => F([0, 1.1, -2.2], az, el, 14.6, r, b, { cx: 0.13, v: { cx: 0, ancho: 10.3, cy: 0.03, mira: [0, 0.3, -1.6] }, ...mas });   // tablero y ventanilla
const TODO = (az, el, r, b) => ({ ...F([0, 0, 0], az, el, 9.3, r, b), todo: 1 });                                      // tablero entero
const CRISTAL = (x, y, az, el, ancho, r, b, mas = {}) => F([x, y, -4], az, el, ancho, r, b, mas);                    // asomarse

// Por cada paso con radio: jugadas completas [foto, frase, largo], con blancas y negras en el mismo tramo
const JUGADAS = [[
  [SALA(0, -20, 17), 'El espacio lleva las blancas y mueve primero.', 1.05],
  [F('d4', -14, 24, 9.4, -24, 17), 'La Tierra acepta el gambito de dama.', 0.85],
  [F('e4', 12, 24, 9.4, -30, 17), ''],
  [F('d4', 26, 22, 9, -34, 17), 'El espacio recupera el peón.'],
  [F('d5', 4, 22, 9, -38, 16), ''],
  [SALA(-7, -14, 16), 'Cada jugada baja por radio y la respuesta sube.', 0.9],
  [F('d4', -20, 25, 9.6, -28, 16), ''],
  [F('f5', -8, 24, 10, -44, 15), 'La Tierra pone a salvo a su rey.', 0.85],
  [SALA(8, -64, 15), 'El espacio hace lo mismo. Abajo ya es de noche.', 0.9],
], [
  [SALA(5, -20, 17), 'Vuelve la señal.', 1.2],
  [F('f5', 24, 21, 9, -26, 17), 'El caballo ataca al alfil.'],
  [F('f5', 14, 21, 9, -32, 16), 'La dama también, y la Tierra lo defiende.'],
  [F('g5', -16, 20, 8.6, -38, 16), 'Un peón echa al alfil.'],
  [SALA(-8, -46, 16), 'Una torre del espacio busca la columna abierta.', 0.85],
  [F('g6', 18, 23, 9.4, -30, 15), 'Un caballo rojo retrocede junto a su rey.'],
  [F('f5', -19, 25, 10.4, -34, 15), ''],
  [F('d4', -18, 24, 9.8, -32, 15), 'El alfil blanco da media vuelta.'],
  [SALA(6, -46, 15), 'La Tierra se come un caballo justo antes de perder la radio.', 1],
], [
  [SALA(-6, -15, 17), 'La respuesta ha tardado más de una hora.', 1.2],
  [F('e4', 18, 22, 9.4, -22, 17), 'La dama se aparta del alfil.'],
  [F('e4', 8, 23, 9.4, -28, 16), ''],
  [F('c4', -16, 23, 9.4, -34, 16), ''],
  [F('g5', 16, 19, 8.6, -42, 16), 'La dama y el alfil apuntan a h7, y un peón cierra la diagonal.', 0.95],
  [F('e4', 0, 24, 9.8, -50, 15), ''],
  [F('c4', -20, 21, 8.6, -56, 15), 'Las piezas van dejando el tablero.'],
  [F('e4', -10, 24, 10, -62, 15), ''],
  [SALA(7, -70, 15), 'Queda una torre por bando.', 0.9],
], [
  [SALA(15, -14, 17), 'Última vuelta.', 1.2],
  [F('d5', -16, 20, 8.4, -8, 16), 'El espacio se queda sin caballos.', 0.85],
  [F('e6', 14, 20, 8.8, -2, 16), 'El alfil ataca a la dama.', 0.85],
]];
// Lo que se piensa sin radio: dos planos por vuelta
const SILENCIOS = [
  [[CRISTAL(-0.6, 3.4, -9, 4, 7.6, -34, 26), 'Se acaba el país y se corta la radio.', 1.15], [CRISTAL(0.5, 4.0, 8, 1, 7, 26, 38), 'Al otro lado del planeta nadie los oye.', 1.5]],
  [[F('c3', -26, 11, 6, -40, 16), 'Le toca al espacio, que ahora tiene una hora para pensar.', 1.15], [CRISTAL(0, 4.0, -6, 2, 7.4, 34, 36), 'Amanece dieciséis veces al día.', 1.5]],
  [[CRISTAL(1.6, 3.4, 16, 5, 8, -34, 27), 'Las piezas capturadas se quedan donde las sueltas.', 1.15], [CRISTAL(-0.6, 4.1, -8, 0, 6.8, 40, 42), 'Medio mundo pasa por debajo sin saber que hay partida.', 1.5]],
];
// Las últimas, de una en una: [jugada, foto, frase, largo]
const REMATE = [
  [61, F('e5', -30, 11, 6.4, -36, 16), 'Jaque desde la órbita.', 1.2], [62, F('f6', -14, 17, 7.4, -40, 16), 'La Tierra lo tapa con un peón.', 0.8],
  [63, F('f6', 16, 16, 7, -44, 16), '', 0.65], [64, F('f6', 24, 17, 7, -46, 16), '', 0.65],
  [65, F('f6', -20, 12, 6, -50, 16), 'Segundo jaque.', 0.8], [66, F('f6', 12, 16, 6.6, -54, 16), '', 0.65],
  [67, F('e8', -22, 7, 6.2, -60, 15), 'Tercer jaque: el espacio entrega la torre.', 1.2], [68, F('e8', 14, 12, 6.4, -63, 15), 'La dama la toma y deja sola a su torre.', 0.9],
  [69, F('f6', -16, 9, 6, -66, 15), 'Cuarto jaque.', 1], [70, F('g8', 10, 13, 6.8, -69, 15), 'Al rey solo le queda una casilla.', 1],
];
/** Jugadas que deciden (jaques, entregas y respuestas de las pausas): plano de las 64 casillas, desde media altura. n: [azimut, elevación] */
const CLAVE = {61: [-6, 46], 65: [6, 46], 67: [-6, 46], 68: [6, 46], 69: [-6, 46], 70: [6, 46]};
/** Azimuts retocados para que la cámara no gire más de 30° entre jugadas. */
const GIRO = {30: 9, 40: 24, 46: 13, 56: 12};
/** Tras estas jugadas el scroll se detiene un momento, para que un gesto largo no se las salte. */
const RETIENE = new Set([61, 65, 67, 68, 69, 70]);
const encaja = (n, f) => { const c = CLAVE[n]; if (c) return { ...TODO(c[0], c[1], f.r, f.b), az: c[0] }; return GIRO[n] === undefined ? f : { ...f, az: GIRO[n] }; };
const PAUSAS = {
  61: { frase: 'Te toca. Da jaque sin perder nada.', foto: TODO(0, 56, -34, 16), pistas: ['La diagonal que acaba en el rey está vacía.', 'Es cosa del alfil.', 'El alfil quiere llegar a e5.'] },
  67: { frase: 'Entrega algo para ganar una torre.', foto: TODO(0, 56, -58, 16), pistas: ['La dama roja defiende a su torre. Hay que distraerla.', 'La torre puede dar jaque.', 'La torre quiere llegar a e8.'] },
};
export const FIN = 70;

const T = [{ tipo: 'apertura', id: 'apertura', de: 0, n: 0, largo: 2.4, frase: '', foto: SALA(0, -20, 17), paso: 0 }];
let m = 0;
JUGADAS.forEach((js, p) => {
  for (const [foto, frase, largo = 0.72] of js) { m++; T.push({ tipo: 'jugada', id: 'j' + m, de: 2 * m - 2, n: 2 * m, largo, frase, foto: encaja(2 * m, foto), paso: p }); }
  if (SILENCIOS[p]) SILENCIOS[p].forEach(([foto, frase, largo], k) => T.push({ tipo: 'silencio', id: 's' + (p + 1) + 'ab'[k], de: 2 * m, n: 2 * m, largo, frase, foto, paso: p, parte: k }));
});
for (const [n, foto, frase, largo] of REMATE) { const p = PAUSAS[n]; if (p) T.push({ tipo: 'pausa', id: 'pausa' + n, de: n - 1, n: n - 1, largo: 0.8, paso: 3, ...p }); const f = encaja(n, foto); T.push({ tipo: 'jugada', id: 'm' + n, de: n - 1, n, largo, frase, foto: f, paso: 3, retiene: RETIENE.has(n), quieta: !!(f.todo && T.at(-1).foto.todo) }); }
T.push(
  { tipo: 'cierre', id: 'recuento', de: FIN, n: FIN, largo: 1.1, frase: 'A cada bando le quedan la dama y cinco peones.', foto: TODO(0, 52, -72, 15), paso: 3 },
  { tipo: 'cierre', id: 'tablas', de: FIN, n: FIN, largo: 1.3, titulo: 'Tablas', frase: 'Seis horas y cuatro vueltas a la Tierra después, no gana nadie.', foto: SALA(0, -76, 14, 26), paso: 3 },
  { tipo: 'salida', id: 'salida', de: FIN, n: FIN, largo: 2.4, frase: 'Fue la primera partida entre el espacio y la Tierra.', foto: CRISTAL(0, 4.1, 0, 0, 5, -60, 30), paso: 3 },
  { tipo: 'final', id: 'final', de: FIN, n: FIN, largo: 1, frase: '', foto: TODO(0, 44, 10, 16), paso: 3 },
);
let y = 0; for (const t of T) { if (t.tipo === 'jugada' || t.tipo === 'silencio') t.largo *= 0.83; t.y0 = y; y += t.largo; t.y1 = y; }
// Minuto de vuelo de cada tramo. Con radio, el paso se reparte entre sus jugadas; sin ella, corre casi una vuelta entera
PASOS.forEach(([a, b], p) => {
  const G = T.filter((t) => t.paso === p && !['apertura', 'silencio', 'salida', 'final'].includes(t.tipo)), l = G.reduce((s, t) => s + t.largo, 0); let c = 0; for (const t of G) { t.m0 = a + (b - a) * c / l; c += t.largo; t.m1 = a + (b - a) * c / l; }
  const S = T.filter((t) => t.paso === p && t.tipo === 'silencio'); if (S.length) { const e = PASOS[p + 1][0]; S[0].m0 = b; S[0].m1 = S[1].m0 = b + (e - b) * 0.36; S[1].m1 = e; }
});
{ const a = T[0], [s, f] = T.slice(-2), k = PASOS[3][1]; a.m0 = PASOS[0][0] - 3.2; a.m1 = PASOS[0][0]; s.m0 = k; s.m1 = k + 25.5; f.m0 = s.m1; f.m1 = s.m1 + 1; }

export const TRAMOS = T, TOTAL = y;
/** Tramo i y avance u (0..1) en la posición de scroll y, medida en pantallas. */
export function enQueTramo(y) { let i = 0; while (i < T.length - 1 && y >= T[i].y1) i++; return { i, u: Math.min(1, Math.max(0, (y - T[i].y0) / T[i].largo)) }; }
/** Instante de la partida en ese punto. Un tramo con dos jugadas las reparte a medias. */
export const instante = (i, u) => T[i].de + (T[i].n - T[i].de) * (T[i].tipo === 'jugada' ? avance(T[i], u) : 0);
// Cámara y pieza se turnan en los planos de tablero entero. Si el anterior ya lo era (`quieta`), primero la pieza y luego la cámara;
// si no, la cámara llega antes de que la pieza salga (en 0.24 de su jugada).
const avance = (t, u) => (!t.foto.todo || t.n - (t.de ?? t.n - 1) > 1 ? u : t.quieta ? Math.min(1, u / 0.72) : u < 0.36 ? u / 0.36 * 0.24 : Math.min(1, 0.24 + (u - 0.36) / 0.5 * 0.76));
/** Entre qué avances del tramo viaja la cámara; null, el de siempre. */
export const viajeCamara = (t) => (t.tipo !== 'jugada' || !t.foto.todo ? null : t.quieta ? [0.72, 0.97] : [0, 0.36]);
/** Minuto de vuelo. En el silencio arranca y frena, para que el planeta no dé un tirón. */
export function minuto(i, u) { const t = T[i]; let e = u; if (t.tipo === 'silencio') e = t.parte ? 1 - (1 - u) ** 1.7 : u ** 1.7; if (t.tipo === 'salida') e = u * u * (3 - 2 * u); return t.m0 + (t.m1 - t.m0) * e; }
/** Puntos de reposo dentro del tramo: tras cada jugada. */
export const reposos = (t) => (t.tipo !== 'jugada' ? [1 - 0.02 / t.largo] : t.n - t.de === 2 ? [0.5, 0.97] : [0.97]);
/** Si hay radio en ese punto (0..1). */
export function radio(i, u) { const t = T[i], s = (a, b, x) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); }; if (t.tipo === 'silencio') return t.parte ? s(0.93, 1, u) : 1 - s(0.05, 0.3, u); if (t.tipo === 'apertura') return s(0.7, 0.95, u); if (t.tipo === 'salida') return 1 - s(0.1, 0.4, u); return t.tipo === 'final' ? 0 : 1; }
