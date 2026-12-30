// El guion: qué se ve, qué se lee y qué hora es en cada tramo de scroll.
// foto = punto de mira, azimut, elevación y ancho encuadrado. Azimut 0 es tu silla, la de las blancas.
const casilla = (c) => [c.charCodeAt(0) - 100.5, 0.5, 4.5 - +c[1]];
const F = (mira, az, el, ancho, mas = {}) => ({ mira: typeof mira === 'string' ? casilla(mira) : mira, az, el, ancho, ...mas });
const SALA = (az = 0, el = 18, mas = {}) => F([0.4, 1.7, -4.6], az, el, 16.4, { cx: 0.12, v: { cx: 0, ancho: 9.6 }, ...mas });   // tablero, silla y ventana
const TODO = (az, el) => ({ ...F([0, 0, 0], az, el, 9.3), todo: 1 });                                                      // tablero entero

// [última media jugada, foto, frase, largo]. Las de trámite van de dos en dos; las que duelen, de una en una
const JUGADAS = [
  [2, SALA(0, 22), 'Llevas las blancas. Eres José Raúl Capablanca.', 1.1], [4, F('e4', -10, 24, 11), 'Enfrente se sienta Frank Marshall.', 1], [6, F('c5', 8, 24, 11), 'Una apertura española, de las de siempre.', 0.9], [8, F('d4', 14, 25, 11), '', 0.75],
  [10, F('f3', -12, 24, 10.5), 'Tu rey se pone a cubierto.', 0.9], [12, F('d4', -4, 25, 11), '', 0.75], [14, SALA(6, 19), 'Hasta aquí, todo tranquilo.', 0.9], [15, F('d4', 6, 22, 10), '', 0.6],
  [16, F('d5', -14, 16, 8), 'Y entonces Marshall regala un peón.', 1.2], [18, F('d5', 12, 21, 9), '', 0.85], [19, F('e5', 18, 19, 8.6), 'Tú lo aceptas.', 0.7], [20, F('e5', 10, 21, 8.6), '', 0.6], [21, F('e5', -12, 19, 8.6), 'Tienes un peón de más. Él tiene un plan.', 1], [22, F('f5', -8, 22, 9.4), '', 0.6],
  [24, SALA(-6, 18), 'Sus piezas empiezan a mirar a tu rey.', 1], [25, F('g3', -14, 20, 9), '', 0.6], [26, F('g3', -24, 15, 7.6), 'Primero llega el caballo.', 0.9], [27, F('g3', 10, 21, 8.6), '', 0.6], [28, F('g3', -26, 15, 8), 'Después, la dama.', 0.9], [29, F('e3', 6, 22, 9.6), '', 0.6],
  [30, F('f2', -20, 15, 7), 'El caballo revienta la puerta.', 1.1], [31, F('f2', 14, 19, 7.6), 'No lo tomas todavía.', 0.9], [32, F('g3', -18, 17, 8), 'Y ahora se ofrece un alfil.', 0.95],
  [33, F('g3', 14, 18, 7.8), 'Te lo comes. No había otra.', 0.95], [34, F('g2', -22, 15, 7.2), 'Primer jaque.', 0.9], [35, F('f2', -8, 18, 7.4), 'Tu rey da un paso.', 0.7], [36, F('g2', -20, 14, 7), 'Amenaza mate en la siguiente.', 1], [37, F('f2', 24, 18, 7.2), 'Tu torre toma el caballo y deja libre la salida.', 0.95],
  [38, F('g2', -14, 16, 7.4), 'Segundo jaque.', 0.9], [39, F('e2', 6, 18, 7.4), 'Tu rey echa a andar.', 0.8], [40, F('f2', -16, 17, 7.6), 'Marshall se cobra la torre.', 0.8], [41, F('d2', 12, 20, 8.4), 'Tú, por fin, sacas otra pieza.', 0.8], [42, F('g3', -20, 18, 8.4), '', 0.6], [43, F('g3', 14, 20, 8.6), '', 0.6],
  [44, SALA(-5, 17), 'Tercer jaque, con la única pieza que aún no había movido.', 1.1],
  [45, F('d3', -14, 15, 7), 'Tu rey sale al centro, sin nadie delante.', 1.1], [46, F('e2', -14, 18, 7.8), 'Cuarto jaque. Es el último que le queda.', 1.1], [47, SALA(4, 19), 'Y el rey llega a casa.', 1.5],
  [48, F('e2', -20, 23, 9.6), '', 0.65], [49, F('f3', 14, 22, 9), 'Ahora le toca a él defenderse.', 0.85], [50, F('f2', -10, 21, 9), 'Su dama se queda en tu rincón, lejos de su rey.', 0.9],
  [52, F('d5', 6, 24, 10), '', 0.85], [54, F('c5', -8, 24, 10), '', 0.85], [56, F('c4', -16, 25, 10), 'Tus peones empiezan a andar.', 0.85], [58, F('b4', -18, 25, 10), '', 0.8], [60, F('b4', 8, 25, 10), '', 0.8],
  [62, F('b5', -14, 23, 9.4), 'Tu torre se mueve por primera vez desde la esquina.', 0.9], [63, F('c3', 27, 20, 8.4), 'Y el caballo sale de casa en la jugada 32.', 0.85], [64, F('c4', -8, 22, 8.8), '', 0.6], [65, F('b5', 8, 19, 8), 'Un peón se escapa.', 0.8], [66, F('c4', -23, 22, 9), '', 0.6], [68, F('d4', 20, 24, 10.5), '', 0.8],
  [69, F('b7', 14, 17, 8), 'Está a una casilla de ser dama.', 0.95], [70, F('e4', -8, 22, 9.6), '', 0.65], [71, F('f7', -12, 15, 7.4), 'Jaque. Esta vez, el tuyo.', 1.2],
];
/** Jugadas que deciden (jaques, entregas y respuestas de las pausas): plano de las 64 casillas, desde media altura. n: [azimut, elevación] */
const CLAVE = {30: [-6, 46], 32: [6, 46], 33: [-6, 46], 34: [6, 46], 38: [-6, 46], 44: [6, 46], 45: [-6, 46], 46: [6, 46], 71: [-6, 46]};
/** Azimuts retocados para que la cámara no gire más de 30° entre jugadas. */
const GIRO = {4: -7, 25: -11, 27: 4, 29: 3, 36: -5, 42: -14, 48: -14, 62: 25, 64: -2, 66: 22};
/** Tras estas jugadas el scroll se detiene un momento, para que un gesto largo no se las salte. */
const RETIENE = new Set([30, 33, 34, 38, 45, 46, 71]);
const encaja = (n, f) => { const c = CLAVE[n]; if (c) return { ...TODO(c[0], c[1]), az: c[0] }; return GIRO[n] === undefined ? f : { ...f, az: GIRO[n] }; };
const PAUSAS = {
  33: { frase: 'Te toca. Solo una jugada te salva.', foto: TODO(0, 50), pistas: ['Su alfil ataca a tu dama.', 'Ese alfil se puede comer.', 'Tómalo con el peón de h3.'] },
  45: { frase: 'Estás en jaque. Solo una jugada te salva.', foto: TODO(0, 50), pistas: ['Taparlo con un alfil pierde.', 'Tiene que moverse el rey.', 'Hacia delante, a d3.'] },
  71: { frase: 'Ahora atacas tú. Acaba la partida.', foto: TODO(0, 50), pistas: ['Empieza con un jaque.', 'Es cosa del alfil.', 'El alfil toma en f7.'] },
};
export const FIN = 71;

const T = [{ tipo: 'apertura', id: 'apertura', de: 0, n: 0, largo: 1.5, frase: '', foto: F([-3, 4.2, -8], 0, 9.5, 22, { cx: 0, v: { mira: [0, 4.2, -8], el: 10.7, ancho: 14.5, cx: 0, cy: -0.07 } }) }];
let m = 0;
for (const [n, foto, frase, largo] of JUGADAS) { const p = PAUSAS[n]; if (p) T.push({ tipo: 'pausa', id: 'pausa' + n, de: n - 1, n: n - 1, largo: 0.8, ...p }); const f = encaja(n, foto); T.push({ tipo: 'jugada', id: 'm' + n, de: m, n, largo: largo * 0.86, frase, foto: f, retiene: RETIENE.has(n), quieta: !!(f.todo && T.at(-1).foto.todo) }); m = n; }
T.push(
  { tipo: 'cierre', id: 'rinde', de: FIN, n: FIN, largo: 1.4, titulo: 'Se rinde', frase: 'Faltaban cinco jugadas para el mate.', foto: F('g7', -10, 15, 8.2) },
  { tipo: 'cierre', id: 'leyenda', de: FIN, n: FIN, largo: 1.2, frase: 'Se dijo que Marshall llevaba nueve años guardando esta trampa para ti.', foto: SALA(-7, 17) },
  { tipo: 'cierre', id: 'verdad', de: FIN, n: FIN, largo: 1.2, frase: 'Es una gran historia, pero los datos no la sostienen.', foto: SALA(7, 15) },
  { tipo: 'cierre', id: 'hoy', de: FIN, n: FIN, largo: 1.3, frase: 'La trampa sí es de verdad. Se llama ataque Marshall y todavía se juega.', foto: SALA(0, 21) },
  { tipo: 'final', id: 'final', de: FIN, n: FIN, largo: 1, frase: '', foto: TODO(0, 46) },
);
let y = 0; for (const t of T) { t.y0 = y; y += t.largo; t.y1 = y; }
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
/** Puntos de reposo dentro del tramo: tras cada jugada. */
export const reposos = (t) => (t.tipo !== 'jugada' ? [1 - 0.02 / t.largo] : t.n - t.de === 2 ? [0.5, 0.97] : [0.97]);

// ---------- la luz ----------
// La hora es función de la partida: [media jugada, altura del sol, tarde 0..1, noche 0..1, lámpara 0..1]
const HORAS = [[0, 40, 0, 0, 0], [15, 37, 0.15, 0, 0], [24, 33, 0.35, 0, 0], [30, 29, 0.55, 0, 0], [36, 21, 0.8, 0, 0], [44, 12, 1, 0, 0], [46, 9.5, 1, 0, 0], [46.35, 9, 1, 0.15, 0], [47, 7, 1, 0.6, 0.6], [50, 5, 1, 1, 1], [72, 5, 1, 1, 1]];
// Dónde se inclina Marshall: con cada golpe suyo la sombra entra en el tablero y con cada buena defensa se aparta. [media jugada, x, inclinación]
const SOMBRA = [[0, 1, 0.03], [14, 2, 0.03], [16, -1, 0.12], [21, 4, 0.04], [24, 0, 0.1], [25, 3, 0.05], [26, 0, 0.12], [27, 4, 0.05], [28, 0, 0.12], [29, 5, 0.05], [30, -1, 0.15], [31, 4, 0.06], [32, -2, 0.15], [33, 5, 0.05], [34, 0, 0.14], [35, 4, 0.06], [36, -2, 0.16], [37, 6, 0.06], [38, 1, 0.14], [39, 7, 0.06], [40, 3, 0.12], [41, 8, 0.06], [42, 5, 0.1], [43, 10, 0.06], [44, 6, 0.12], [45, 12, 0.06], [46, 9, 0.1], [47, 18, 0], [50, 40, 0], [72, 40, 0]];
const lee = (L, t) => { let k = 1; while (k < L.length - 1 && t > L[k][0]) k++; const a = L[k - 1], b = L[k], q = Math.min(1, Math.max(0, (t - a[0]) / (b[0] - a[0]))), e = q * q * (3 - 2 * q); return a.map((v, i) => v + (b[i] - v) * e); };
export function luz(t) { const [, alto, tarde, noche, lampara] = lee(HORAS, t), [, x, inclina] = lee(SOMBRA, t); return { alto, lado: -12 - 4 * tarde, tarde, noche, lampara, rival: [x, -13, inclina, 0] }; }
/** Cuánto aprieta el ataque (0..1): crece hasta la jugada 23 y se deshace cuando se acaban los jaques. */
export const aprieto = (t) => Math.min(1, Math.max(0, (t - 14) / 30)) * (1 - Math.min(1, Math.max(0, (t - 46.3) / 1.6)));
