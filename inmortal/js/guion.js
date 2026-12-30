// El guion: qué se ve, qué se lee y cuánta tensión hay en cada tramo de scroll.
// foto = [mira a, azimut, elevación, ancho encuadrado, sigue]. Azimut 0 es detrás de las blancas y crece hacia la columna h;
// la cámara se queda siempre del lado de las blancas y gira como mucho 30° entre jugadas, para no perder el tablero. `sigue` acerca la mirada a la pieza que mueve.
const casilla = (c) => [c.charCodeAt(0) - 100.5, 0.35, 4.5 - +c[1]];
const F = (mira, az, el, ancho, sigue = 0) => ({ mira: typeof mira === 'string' ? casilla(mira) : mira, az, el, ancho, sigue });
const C0 = [0, 0, 0], TODO = (az, el) => ({ ...F(C0, az, el, 9.3), todo: 1 });   // tablero entero

// En las jugadas que deciden (jaques, entregas y todo el remate) la foto es siempre TODO: las 64 casillas a la vista, desde media altura.
// [foto, tensión 0..1, frase, largo en pantallas]
const J = [
  [F('e3', 9, 22, 6.6), 0.05, 'Londres, 21 de junio de 1851.'],
  [F('e5', 12, 27, 7), 0.05, ''],
  [F('f4', 18, 20, 6), 0.1, 'Anderssen ofrece el primer peón.'],
  [F('f4', 33, 14, 4.4, 0.4), 0.15, 'Kieseritzky lo acepta y la vela blanca empieza a consumirse.', 0.9],
  [F('d4', 36, 24, 8.3), 0.15, ''],
  [TODO(24, 44), 0.25, 'Primer jaque.', 1],
  [F('f2', 18, 15, 4.8), 0.25, 'El rey blanco se mueve y ya no podrá enrocarse.'],
  [F('c5', 0, 38, 7.6), 0.2, 'Las negras también saben regalar.'],
  [F('c5', -21, 20, 5.2, 0.3), 0.25, '', 0.75],
  [F('e6', 3, 36, 7.8), 0.25, ''],
  [F('g4', 30, 22, 6), 0.3, 'La dama negra tiene que huir.'],
  [F('g5', 30, 34, 7), 0.25, ''],
  [TODO(0, 82), 0.25, ''],
  [TODO(0, 82), 0.3, 'El caballo amenaza jaque en g3.'],
  [TODO(0, 82), 0.3, ''],
  [F('f5', -15, 18, 6), 0.35, 'La dama ataca dos piezas a la vez.'],
  [F('f5', 12, 15, 4.8, 0.3), 0.35, ''],
  [F('c5', -12, 27, 6), 0.4, 'Un peón ataca al alfil.'],
  [F('g4', 18, 14, 5), 0.45, 'Anderssen no lo retira y ataca al caballo.'],
  [F('f5', 33, 27, 6.4), 0.4, ''],
  [F('f3', 9, 14, 6.6), 0.45, 'Deja el alfil a su suerte.'],
  [TODO(-12, 46), 0.5, 'Cae el alfil.', 1.1],
  [TODO(0, 78), 0.45, 'A la dama negra se le acaban las casillas.'],
  [TODO(0, 80), 0.45, ''],
  [TODO(0, 80), 0.5, ''],
  [TODO(0, 80), 0.5, ''],
  [F('f4', 9, 34, 7), 0.55, 'Si el alfil toma en f4, la dama negra queda atrapada.'],
  [F('g7', 27, 22, 6), 0.5, 'El caballo vuelve a casa para abrirle paso.'],
  [F('f4', 24, 20, 7, 0.3), 0.55, '', 0.75],
  [F('f5', 36, 18, 6.4), 0.5, ''],
  [F('d3', 33, 22, 6.6), 0.5, ''],
  [F('e3', 27, 18, 6.2), 0.55, 'El alfil negro apunta a la torre de g1.'],
  [F('d5', 21, 14, 4.8, 0.3), 0.6, 'El caballo ataca a la dama y deja las torres a tiro.'],
  [F('b2', -9, 14, 4.8, 0.35), 0.65, 'La dama negra entra a por ellas.', 0.8],
  [TODO(10, 46), 0.7, 'Anderssen ofrece las dos torres a cambio de tiempo.', 1],
  [TODO(16, 42), 0.7, 'Cae la primera torre.', 0.95],
  [TODO(4, 58), 0.72, 'Un peón le corta a la dama el camino de vuelta.', 0.8],
  [TODO(10, 44), 0.78, 'Cae la segunda torre, y con jaque.', 1],
  [TODO(5, 46), 0.75, 'El rey blanco da un paso y espera.', 0.75],
  [TODO(4, 48), 0.78, 'El caballo negro defiende c7, pero ya es tarde.', 0.75],
  [TODO(14, 43), 0.85, 'Primer jaque blanco de toda la partida.', 0.9],
  [TODO(8, 46), 0.85, '', 0.75],
  [TODO(8, 44), 0.93, 'Anderssen entrega la dama.', 1.05],
  [TODO(14, 42), 0.96, 'El caballo la toma y deja e7 sin guardia.', 1.1],
  [TODO(7, 42), 1, 'Un alfil y dos caballos bastan.', 1.15],
];
/** Tras estas jugadas el scroll se detiene un momento, para que un gesto largo no se las salte. Antes de una pausa no hace falta. */
const RETIENE = new Set([6, 22, 35, 36, 38, 41, 43, 45]);
const PAUSAS = {
  35: { frase: 'Juegan blancas, ¿qué harías tú?', foto: TODO(0, 60), pistas: ['La jugada no salva ninguna de las dos torres.', 'Busca con el alfil de f4.', 'El alfil quiere llegar a d6.'] },
  43: { frase: 'Mate en dos, ¿lo ves?', foto: TODO(0, 60), pistas: ['El caballo de g8 vigila e7 y hay que sacarlo de ahí.', 'La pieza más valiosa puede dar jaque.', 'La dama quiere llegar a f6.'] },
  45: { frase: 'Queda una sola jugada.', foto: TODO(0, 60), pistas: ['Ya nadie vigila e7.', 'Busca con el alfil de d6.', 'El alfil quiere llegar a e7.'] },
};

const T = [{ tipo: 'apertura', id: 'apertura', n: 0, largo: 1.9, tension: 0, frase: '', foto: F([-0.95, 0.1, -0.2], 3, 28, 12.6) }];
J.forEach(([foto, tension, frase, largo = 0.62], k) => {
  const n = k + 1, p = PAUSAS[n];
  if (p) T.push({ tipo: 'pausa', id: 'pausa' + n, n: k, largo: 0.8, tension, ...p });
  T.push({ tipo: 'jugada', id: 'j' + n, n, largo, tension, frase, foto, retiene: RETIENE.has(n), quieta: !!(foto.todo && T.at(-1).foto.todo) });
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
export const instante = (i, u) => (T[i].tipo === 'jugada' ? T[i].n - 1 + avance(T[i], u) : T[i].n);
// Cámara y pieza se turnan en los planos de tablero entero. Si el anterior ya lo era (`quieta`), primero la pieza y luego la cámara;
// si no, la cámara llega antes de que la pieza salga (en 0.24 de su jugada).
const avance = (t, u) => (!t.foto.todo ? u : t.quieta ? Math.min(1, u / 0.72) : u < 0.36 ? u / 0.36 * 0.24 : Math.min(1, 0.24 + (u - 0.36) / 0.5 * 0.76));
/** Entre qué avances del tramo viaja la cámara. */
export const viajeCamara = (t) => (t.tipo !== 'jugada' ? [0, 0.62] : !t.foto.todo ? [0, 0.5] : t.quieta ? [0.72, 0.97] : [0, 0.36]);
