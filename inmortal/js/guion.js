// El guion: qué se ve, qué se lee y cuánta tensión hay en cada tramo de scroll.
// foto = [mira a, azimut, elevación, ancho encuadrado, sigue]. Azimut 0 es detrás de las blancas y crece hacia la columna h;
// los ángulos no se normalizan, así la cámara gira siempre por donde se quiere. `sigue` acerca la mirada a la pieza que mueve.
const casilla = (c) => [c.charCodeAt(0) - 100.5, 0.35, 4.5 - +c[1]];
const F = (mira, az, el, ancho, sigue = 0) => ({ mira: typeof mira === 'string' ? casilla(mira) : mira, az, el, ancho, sigue });
const C0 = [0, 0, 0], TODO = (az, el) => ({ ...F(C0, az, el, 9.3), todo: 1 });   // tablero entero

// [foto, tensión 0..1, frase, largo en pantallas]
const J = [
  [F('e3', 10, 22, 6.6), 0.05, 'Londres, 21 de junio de 1851.'],
  [F('e5', 16, 27, 7), 0.05, ''],
  [F('f4', 28, 20, 6), 0.1, 'Anderssen ofrece el primer peón.'],
  [F('f4', 44, 14, 4.4, 0.4), 0.15, 'Kieseritzky lo acepta y la vela blanca empieza a consumirse.', 0.9],
  [F('d4', 74, 24, 7.2), 0.15, ''],
  [F('g3', 122, 13, 5.6), 0.25, 'Primer jaque.', 0.75],
  [F('f2', 150, 15, 4.8), 0.25, 'El rey blanco se mueve y ya no podrá enrocarse.'],
  [F('c5', 178, 38, 7.6), 0.2, 'Las negras también saben regalar.'],
  [F('c5', 214, 20, 5.2, 0.3), 0.25, '', 0.75],
  [F('e6', 176, 36, 7.8), 0.25, ''],
  [F('g4', 128, 22, 6), 0.3, 'La dama negra tiene que huir.'],
  [F('g5', 66, 34, 7), 0.25, ''],
  [TODO(0, 82), 0.25, ''],
  [TODO(0, 82), 0.3, 'El caballo amenaza jaque en g3.'],
  [TODO(0, 82), 0.3, ''],
  [F('f5', -24, 18, 6), 0.35, 'La dama ataca dos piezas a la vez.'],
  [F('f5', 18, 15, 4.8, 0.3), 0.35, ''],
  [F('c5', -62, 27, 6), 0.4, 'Un peón ataca al alfil.'],
  [F('g4', 36, 14, 5), 0.45, 'Anderssen no lo retira y ataca al caballo.'],
  [F('f5', 61, 27, 6.4), 0.4, ''],
  [F('f3', 14, 14, 6.6), 0.45, 'Deja el alfil a su suerte.'],
  [F('b5', -82, 13, 4.2, 0.2), 0.5, 'Cae el alfil.', 0.95],
  [TODO(0, 78), 0.45, 'A la dama negra se le acaban las casillas.'],
  [TODO(0, 80), 0.45, ''],
  [TODO(0, 80), 0.5, ''],
  [TODO(0, 80), 0.5, ''],
  [F('f4', 16, 34, 7), 0.55, 'Si el alfil toma en f4, la dama negra queda atrapada.'],
  [F('g7', 44, 22, 6), 0.5, 'El caballo vuelve a casa para abrirle paso.'],
  [F('f4', 58, 13, 4.4, 0.3), 0.55, '', 0.75],
  [F('f5', 96, 18, 6.4), 0.5, ''],
  [F('d3', 60, 22, 6.6), 0.5, ''],
  [F('e3', 114, 14, 6.2), 0.55, 'El alfil negro apunta a la torre de g1.'],
  [F('d5', 34, 14, 4.8, 0.3), 0.6, 'El caballo ataca a la dama y deja las torres a tiro.'],
  [F('b2', -58, 14, 4.8, 0.35), 0.65, 'La dama negra entra a por ellas.', 0.8],
  [F('d6', 26, 18, 4.8, 0.35), 0.7, 'Anderssen ofrece las dos torres a cambio de tiempo.', 1],
  [F('g1', 62, 14, 4.6, 0.25), 0.7, 'Cae la primera torre.', 0.95],
  [TODO(0, 76), 0.72, 'Un peón le corta a la dama el camino de vuelta.', 0.8],
  [F('b1', -56, 12, 4.8, 0.25), 0.78, 'Cae la segunda torre, y con jaque.', 1],
  [F('e2', -16, 17, 5.2), 0.75, 'El rey blanco da un paso y espera.'],
  [F('c7', 24, 30, 6.6), 0.78, 'El caballo negro defiende c7, pero ya es tarde.'],
  [F('f7', 48, 13, 4.8, 0.25), 0.85, 'Primer jaque blanco de toda la partida.', 0.9],
  [F('d8', 12, 20, 5), 0.85, ''],
  [F('e6', 32, 11, 4.6, 0.4), 0.93, 'Anderssen entrega la dama.', 1.05],
  [F('f6', 56, 11, 3.9, 0.2), 0.96, 'El caballo la toma y deja e7 sin guardia.', 1.1],
  [F('d7', 16, 17, 4.2, 0.2), 1, 'Un alfil y dos caballos bastan.', 1.15],
];
const PAUSAS = {
  35: { frase: 'Juegan blancas, ¿qué harías tú?', foto: TODO(0, 60), pistas: ['La jugada no salva ninguna de las dos torres.', 'Busca con el alfil de f4.', 'El alfil quiere llegar a d6.'] },
  43: { frase: 'Mate en dos, ¿lo ves?', foto: TODO(0, 60), pistas: ['El caballo de g8 vigila e7 y hay que sacarlo de ahí.', 'La pieza más valiosa puede dar jaque.', 'La dama quiere llegar a f6.'] },
  45: { frase: 'Queda una sola jugada.', foto: TODO(0, 60), pistas: ['Ya nadie vigila e7.', 'Busca con el alfil de d6.', 'El alfil quiere llegar a e7.'] },
};

const T = [{ tipo: 'apertura', id: 'apertura', n: 0, largo: 1.9, tension: 0, frase: '', foto: F([-0.95, 0.1, -0.2], 3, 28, 12.6) }];
J.forEach(([foto, tension, frase, largo = 0.62], k) => {
  const n = k + 1, p = PAUSAS[n];
  if (p) T.push({ tipo: 'pausa', id: 'pausa' + n, n: k, largo: 0.8, tension, ...p });
  T.push({ tipo: 'jugada', id: 'j' + n, n, largo, tension, frase, foto });
});
T.push(
  { tipo: 'mate', id: 'mate1', n: 45, largo: 1, tension: 1, frase: 'El alfil da jaque desde e7 y nadie puede tomarlo.', foto: F([0, 0.2, -3], 4, 34, 5.4) },
  { tipo: 'mate', id: 'mate2', n: 45, largo: 0.9, tension: 1, frase: 'Los caballos guardan c7 y e8.', foto: F([0, 0.2, -3], -16, 44, 5.6) },
  { tipo: 'mate', id: 'mate3', n: 45, largo: 0.9, tension: 1, frase: 'En c8 y d7 le estorban los suyos.', foto: F([0, 0.2, -3.1], -34, 50, 5.4) },
  { tipo: 'mate', id: 'mate4', n: 45, largo: 1.1, tension: 1, frase: '', titulo: 'Jaque mate', foto: F([-0.3, 0.5, -3.2], -8, 24, 5.3) },
  { tipo: 'caidas', id: 'caidas', n: 45, largo: 1.2, tension: 0.3, frase: 'Dos peones, un alfil, dos torres y la dama es lo que costó.', foto: F([6, 0.2, -1.2], 34, 24, 5.4) },
  { tipo: 'final', id: 'final', n: 45, largo: 1, tension: 0.12, frase: '', foto: TODO(9, 48) },
);
let y = 0; for (const t of T) { t.y0 = y; y += t.largo; t.y1 = y; }

export const TRAMOS = T, TOTAL = y;
/** Tramo i y avance u (0..1) en la posición de scroll y, medida en pantallas. */
export function enQueTramo(y) { let i = 0; while (i < T.length - 1 && y >= T[i].y1) i++; return { i, u: Math.min(1, Math.max(0, (y - T[i].y0) / T[i].largo)) }; }
/** Instante de la partida en ese punto. */
export const instante = (i, u) => (T[i].tipo === 'jugada' ? T[i].n - 1 + u : T[i].n);
