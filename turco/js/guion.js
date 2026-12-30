// El guion: qué se ve, qué se lee y qué hace el armario en cada tramo de scroll.
// foto = punto de mira, azimut, elevación y ancho encuadrado. Azimut 0 mira desde la silla del emperador (blancas);
// el público está a su derecha, por eso casi todo se ve con azimut negativo.
import { PRE, PARTIDA } from './partida.js';
const casilla = (c) => [c.charCodeAt(0) - 100.5, 0.5, 4.5 - +c[1]];
const F = (mira, az, el, ancho, mas = {}) => ({ mira: typeof mira === 'string' ? casilla(mira) : mira, az, el, ancho, ...mas });
const SALA = (az = -38, el = 9, mas = {}) => F([-1, -3, 1], az, el, 50, { cx: 0.1, v: { ancho: 30, cx: 0 }, ...mas });       // el armario, el Turco, el emperador y el público
const TURCO = (az = -42, el = 14, mas = {}) => F([0.5, 2.6, -1.5], az, el, 25, { v: { ancho: 17.5 }, ...mas });               // el tablero con el Turco detrás
const TODO = (az, el) => ({ ...F([0, 0, 0], az, el, 9.3), todo: 1 });                                                          // tablero entero

// ---------- el prólogo: [paso final, foto, frase, frase desde dentro, largo] ----------
const PROLOGO = [
  [2, TURCO(-36, 16), 'El emperador juega con blancas, y empieza él.', 'Arriba levantan una pieza y aquí abajo cae su disco.', 1.1],
  [4, F('e5', -30, 24, 12), '', 'Él copia la jugada en su tablero de clavijas, y el brazo del Turco la repite arriba.', 0.95],
  [5, F('e3', -40, 20, 10), 'Y hace trampa: el caballo no puede ir ahí.', 'Un disco sube donde no puede llegar ningún caballo.', 1.15],
  [6, TURCO(-30, 16), 'El Turco saluda y lo devuelve a su sitio.', 'Él lo ve enseguida, y lo devuelve.', 1.1],
  [7, F('a3', -50, 20, 10), 'Otra vez: la torre salta por encima de su peón.', 'Otra vez.', 1],
  [8, TURCO(-26, 15), '«Así me gusta», dice el emperador. El Turco se queda la torre.', 'Esta vez se queda la pieza.', 1.15],
  [9, F('e4', -44, 22, 11), 'Y una tercera.', 'Y una tercera.', 0.9],
  [10, TURCO(-38, 13, { mira: [-2, 1.5, 1], ancho: 31 }), 'A la tercera, el Turco lo tira todo.', 'A la tercera, lo tira todo.', 1.4],
  [11, SALA(-30, 11), 'Vuelven a colocar las piezas. Ahora en serio.', 'Ahora, en serio.', 1.2],
];
// ---------- la partida: [media jugada, foto, frase, frase desde dentro, largo]. Las de trámite van de dos en dos ----------
const JUGADAS = [
  [2, F('e4', -30, 24, 11), 'Empiezan otra vez, como antes.', '', 0.9], [3, F('f3', -42, 22, 10.5), 'El emperador saca la dama enseguida.', 'La dama blanca, otra vez fuera.', 0.85],
  [5, F('c4', -24, 25, 11), '', '', 0.75], [7, F('e2', -40, 24, 11), '', '', 0.75], [9, F('c5', -30, 25, 11), '', '', 0.75], [11, F('f4', -44, 26, 12.5), 'El emperador enroca.', '', 0.8],
  [13, F('d3', -34, 24, 11), '', 'Abajo, nadie habla. Arriba, se oye la maquinaria.', 0.8], [15, F('h4', -48, 22, 10.5), 'Los caballos negros van hacia su rey.', '', 0.85],
  [16, F('e2', -40, 20, 9.4), 'El alfil del Turco se cambia por un caballo.', '', 0.75], [18, F('f4', -30, 23, 10), '', '', 0.7], [20, F('d4', -38, 24, 10.5), '', '', 0.7], [21, F('b3', -26, 22, 10), '', '', 0.6],
  [22, null, 'Primer jaque. El Turco lo avisa dando golpes en la caja.', 'Primer jaque. Arriba, el Turco golpea la caja.', 1.15],
  [23, F('h2', -44, 19, 8.6), '', '', 0.6], [24, F('f6', -34, 26, 12), 'Llega la dama negra.', '', 0.75], [25, F('g3', -46, 20, 9), '', '', 0.6],
  [26, null, 'Otro jaque. Y detrás del rey está su dama.', 'Otro jaque.', 1],
  [27, F('g2', -40, 20, 9), '', '', 0.6], [28, null, 'Se queda sin dama.', 'Se queda sin dama.', 1.15],
  [30, F('f3', -34, 24, 11), '', '', 0.7], [31, F('d3', -26, 23, 10), '', '', 0.6], [32, F('e3', -40, 23, 11), 'El alfil se come un peón y amenaza la torre.', '', 0.85], [33, F('h1', -48, 19, 9), '', '', 0.6],
  [34, null, 'Jaque.', '', 0.9],
  [35, F('f1', -40, 19, 8.8), 'El rey del emperador sale corriendo.', '', 0.8], [37, F('e2', -30, 22, 9.5), '', '', 0.75], [38, F('g2', -42, 20, 9.4), '', '', 0.6], [39, F('d1', -28, 20, 9), '', '', 0.6],
  [40, null, 'Ahora, la torre.', 'Ahora, la torre.', 1.05],
  [42, F('g2', -38, 22, 9.6), '', '', 0.7], [43, F('e1', -30, 20, 9), '', '', 0.6], [44, F('g1', -46, 20, 9), 'El caballo vuelve atrás y cierra la última salida.', '', 0.9], [45, F('c3', -24, 21, 9.2), '', '', 0.6],
  [46, null, '', '', 0.85], [47, F('c3', -34, 21, 9.2), '', '', 0.6],
  [48, null, 'Mate.', 'Mate.', 1.3],
];
/** Jugadas que deciden: plano de las 64 casillas, desde media altura. n: [azimut, elevación] */
const CLAVE = { 22: [-34, 48], 26: [-28, 48], 28: [-34, 48], 34: [-28, 48], 40: [-34, 48], 46: [-28, 48], 48: [-32, 50] };
/** Tras estas jugadas (y pasos del prólogo) el scroll se detiene un momento, para que un gesto largo no se las salte. */
const RETIENE = new Set(['p5', 'p8', 'p10', 'm22', 'm28', 'm40', 'm48']);

const T = [{ tipo: 'apertura', id: 'apertura', de: 0, n: 0, largo: 1.5, frase: '', foto: SALA(-34, 7, { mira: [-2, -1, 1], ancho: 58 }) }];
// El acto primero: Mälzel enseña el armario, le da cuerda y el emperador se sienta
T.push(
  { tipo: 'escena', id: 'muestra', de: 0, n: 0, largo: 2.6, frase: 'Antes de jugar, Mälzel abre el armario puerta a puerta. Dentro no hay nadie.', dentro: 'Mientras Mälzel abre puertas, él se va apartando de cada una.', foto: F([-1.5, -6, 2], -24, 8, 33, { v: { ancho: 23 } }), retiene: true },
  { tipo: 'escena', id: 'cuerda', de: 0, n: 0, largo: 1.1, frase: 'Y le da cuerda con una llave.', dentro: 'La cuerda no mueve nada. Solo suena.', foto: F([-9.3, -6.5, 1], -74, 9, 17, { v: { ancho: 13 } }) },
  { tipo: 'escena', id: 'emperador', de: 0, n: 0, largo: 1.2, frase: '«Vamos, camarada, estamos listos.»', dentro: 'Arriba se sienta el emperador. Aquí abajo, una vela.', foto: F([0, 4, 5], -48, 10, 25, { v: { ancho: 17 } }) },
);
let m = 0;
for (const [n, foto, frase, dentro, largo] of PROLOGO) { T.push({ tipo: 'jugada', id: 'p' + n, de: m, n, largo, frase, dentro, foto, retiene: RETIENE.has('p' + n) }); m = n; }
const encaja = (n, f) => { const c = CLAVE[n]; return c ? TODO(c[0], c[1]) : f; };
for (const [n, foto, frase, dentro, largo] of JUGADAS) { const f = encaja(n, foto); T.push({ tipo: 'jugada', id: 'm' + n, de: m, n: PRE + n, largo: largo * 0.88, frase, dentro, foto: f, retiene: RETIENE.has('m' + n), quieta: !!(f.todo && T.at(-1).foto.todo) }); m = PRE + n; }
export const FIN = PRE + PARTIDA.total;
// El cierre: lo que se sabe. Desde dentro, otra cosa
T.push(
  { tipo: 'cierre', id: 'fin', de: FIN, n: FIN, largo: 1.4, titulo: 'Mate', frase: 'En 24 jugadas. Otras versiones dicen que el emperador se rindió en la 19.', dentroTitulo: 'Mate', dentro: 'Y quien lo ha dado no es una máquina.', foto: TURCO(-36, 12), levanta: true },
  { tipo: 'cierre', id: 'duda', de: FIN, n: FIN, largo: 1.3, frase: 'Esta partida no la apuntó nadie aquel día. Apareció en un periódico de Londres en 1844.', dentro: 'Quién iba aquí en 1809 no lo apuntó nadie. Se suele decir que Johann Allgaier.', foto: F([0, 0, 0], -30, 40, 13) },
  { tipo: 'cierre', id: 'inventor', de: FIN, n: FIN, largo: 1.2, frase: 'El emperador felicitó mucho al inventor.', dentro: 'El Turco ardió en Filadelfia el 5 de julio de 1854.', foto: SALA(-44, 9) },
  { tipo: 'cierre', id: 'no', de: FIN, n: FIN, largo: 1.3, frase: 'Pero Mälzel no lo había inventado. Kempelen lo construyó en 1770 y llevaba cinco años muerto.', dentro: 'Tres años después, el hijo de su último dueño contó cómo funcionaba.', foto: SALA(-20, 6, { ancho: 44 }) },
  { tipo: 'final', id: 'armario', de: FIN, n: FIN, largo: 1, frase: '', foto: F([-0.5, -5.5, 1], -26, 9, 31, { v: { ancho: 23 } }) },
);
let y = 0; for (const t of T) { t.y0 = y; y += t.largo; t.y1 = y; }
export const TRAMOS = T, TOTAL = y;
/** Tramo i y avance u (0..1) en la posición de scroll y, medida en pantallas. */
export function enQueTramo(y) { let i = 0; while (i < T.length - 1 && y >= T[i].y1) i++; return { i, u: Math.min(1, Math.max(0, (y - T[i].y0) / T[i].largo)) }; }
/** Instante de la línea de tiempo en ese punto. Un tramo con dos pasos los reparte a medias. */
export const instante = (i, u) => T[i].de + (T[i].n - T[i].de) * (T[i].tipo === 'jugada' ? avance(T[i], u) : 0);
// Cámara y pieza se turnan en los planos de tablero entero (como en La Inmortal)
const avance = (t, u) => (!t.foto.todo || t.n - (t.de ?? t.n - 1) > 1 ? u : t.quieta ? Math.min(1, u / 0.72) : u < 0.36 ? u / 0.36 * 0.24 : Math.min(1, 0.24 + (u - 0.36) / 0.5 * 0.76));
export const viajeCamara = (t) => (t.tipo !== 'jugada' || !t.foto.todo ? null : t.quieta ? [0.72, 0.97] : [0, 0.36]);
/** Puntos de reposo dentro del tramo: tras cada paso. */
export const reposos = (t) => (t.tipo !== 'jugada' ? [1 - 0.02 / t.largo] : t.n - t.de === 2 ? [0.5, 0.97] : [0.97]);

const s = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** Lo que pasa fuera del tablero en ese punto: el armario (paso 0..6 y cierre 0..1), la llave, el emperador y la persona de dentro. */
export function escena(i, u) {
  const t = T[i];
  const e = { paso: 0, cierra: 0, llave: 0, sentado: 1, juega: 1, levanta: 0 };
  if (t.tipo === 'apertura') Object.assign(e, { juega: 0, sentado: 0 });
  else if (t.id === 'muestra') Object.assign(e, { paso: 6 * s(0.06, 0.74, u), cierra: s(0.78, 0.98, u), juega: 0, sentado: 0 });
  else if (t.id === 'cuerda') Object.assign(e, { llave: s(0.15, 0.9, u), juega: 0, sentado: 0 });
  else if (t.id === 'emperador') Object.assign(e, { sentado: s(0.02, 0.88, u), juega: s(0.4, 0.95, u) });
  if (t.tipo === 'cierre' || t.tipo === 'final') e.levanta = t.id === 'fin' ? s(0.3, 0.9, u) : 1;
  return e;
}
