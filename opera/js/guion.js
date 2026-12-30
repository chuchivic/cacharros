// El guion: qué se ve, qué se lee y cuánta tensión hay en cada tramo de scroll.
// foto = [mira a, azimut, elevación, ancho encuadrado, sigue]. Azimut 180 es la silla de los dos aliados, con el escenario enfrente;
// azimut 0 es la de Morphy, que le da la espalda. Los ángulos no se normalizan, así la cámara gira siempre por donde se quiere.
const casilla = (c) => [c.charCodeAt(0) - 100.5, 0.35, 4.5 - +c[1]];
const F = (mira, az, el, ancho, sigue = 0, mas = {}) => ({ mira: typeof mira === 'string' ? casilla(mira) : mira, az, el, ancho, sigue, ...mas });
const C0 = [0, 0, 0], TODO = (az, el) => ({ ...F(C0, az, el, 9.3), todo: 1 });   // tablero entero
const PALCO = F([0, 1.6, 2], 184, 9, 17, 0, { cy: 0.1, v: { ancho: 11.6, cy: 0.05 } });

// [foto, tensión 0..1, frase, largo en pantallas]
const J = [
  [F([0, 0.9, 0.6], 170, 14, 9.6), 0.05, 'París, otoño de 1858: a Paul Morphy lo invitan a la ópera.', 0.8],
  [F('e5', 190, 16, 7), 0.08, 'Juega contra un duque y un conde que deciden juntos cada jugada.'],
  [F('f3', 205, 13, 6.4), 0.1, 'Sale el primer caballo y entra el primer instrumento.', 0.75],
  [F('d6', 222, 24, 7.4), 0.1, ''],
  [F('d4', 187, 12, 7), 0.15, 'Le ha tocado sentarse de espaldas al escenario.', 0.75],
  [F('g4', 158, 13, 6), 0.2, 'El alfil negro clava el caballo.'],
  [F('e5', 140, 20, 6), 0.2, '', 0.7],
  [F('f3', 150, 13, 5, 0.3), 0.3, 'Los aliados cambian la única pieza que habían sacado.', 0.8],
  [F('f3', 183, 13, 5.6, 0.2), 0.3, 'Con la dama blanca entra la soprano.', 1],
  [F('e5', 214, 22, 6.6), 0.25, ''],
  [F('d3', 172, 14, 6.6, 0.2), 0.35, 'Amenaza mate en f7.'],
  [F('f6', 146, 18, 6.4), 0.3, 'El caballo se cruza a tiempo.'],
  [F('d4', 206, 14, 7), 0.4, 'La dama ataca dos peones a la vez.'],
  [F('e7', 224, 20, 6), 0.4, 'La negra defiende uno y encierra a su propio alfil.'],
  [F('c3', 203, 13, 6), 0.4, 'Morphy podía comerse un peón y prefiere sacar otra pieza.'],
  [TODO(180, 74), 0.4, ''],
  [F('f5', 152, 13, 6.6, 0.2), 0.45, 'Morphy ya tiene cuatro piezas en juego, y ellos dos.'],
  [F('b5', 214, 20, 6), 0.5, 'Un peón intenta echar al alfil.'],
  [F('b5', 222, 13, 4.8, 0.3), 0.6, 'Morphy entrega el caballo por dos peones.', 0.95],
  [F('b5', 206, 16, 5, 0.2), 0.6, '', 0.7],
  [F('c6', 197, 13, 5.4, 0.3), 0.65, 'Jaque, y la diagonal queda abierta hasta el rey.', 0.8],
  [F('d7', 166, 20, 5.8), 0.6, 'El caballo se interpone y queda clavado.'],
  [F('c2', 176, 14, 6.4), 0.65, 'De una vez esconde al rey y trae una torre.', 0.85],
  [F('d7', 212, 24, 6.4), 0.65, 'Los aliados acuden a defender d7.'],
  [F('d6', 195, 15, 5.4, 0.35), 0.75, 'Morphy da la torre por el caballo.', 0.95],
  [F('d7', 158, 16, 5), 0.72, '', 0.7],
  [F('d2', 184, 12, 6.6), 0.75, 'Sale la última pieza y la orquesta ya está completa.', 0.8],
  [F('e6', 204, 22, 6.4), 0.75, 'La dama negra se aparta y ofrece el cambio.'],
  [F('d7', 190, 13, 5, 0.3), 0.85, 'El alfil toma la torre con jaque.', 0.9],
  [F('d7', 164, 17, 5.2), 0.85, 'El caballo lo toma y tapa la columna.', 0.75],
  [F([-2.5, 0.95, -3.5], 176.3, -4, 4.6, 0, { cx: 0.07, cy: 0.06, v: { ancho: 3.4, cy: 0.02 } }), 0.95, 'Morphy entrega la dama y la orquesta calla.', 1.5],
  [F('b8', 190, 10, 4.4, 0.1), 0.95, 'El caballo la toma y la columna queda abierta.', 1.1],
  [F('d7', 172, 12, 5.4, 0.2), 1, 'Una torre y un alfil bastan.', 1.2],
];
/** Jugadas que deciden (jaques, entregas y respuestas de las pausas): plano de las 64 casillas, desde media altura. n: [azimut, elevación] */
const CLAVE = {19: [174, 46], 21: [186, 46], 25: [174, 46], 29: [186, 46], 31: [174, 46], 33: [186, 46]};
/** Azimuts retocados para que la cámara no gire más de 30° entre jugadas. */
const GIRO = {4: 216, 9: 180, 10: 202, 12: 176, 18: 181, 20: 203, 24: 203};
/** Tras estas jugadas el scroll se detiene un momento, para que un gesto largo no se las salte. */
const RETIENE = new Set([19, 21, 25, 29, 31, 33]);
const encaja = (n, f) => { const c = CLAVE[n]; if (c) return { ...TODO(c[0], c[1]), az: c[0] }; return GIRO[n] === undefined ? f : { ...f, az: GIRO[n] }; };
const PAUSAS = {
  31: { frase: 'Mate en dos, ¿lo ves?', foto: TODO(180, 58), pistas: ['El caballo de d7 tapa la columna de la torre.', 'Hay que obligarlo a moverse, cueste lo que cueste.', 'La dama quiere llegar a b8.'] },
  33: { frase: 'Queda una sola jugada.', foto: TODO(180, 58), pistas: ['Ya nadie tapa la columna de la torre.', 'Busca con la torre de d1.', 'La torre quiere llegar a d8.'] },
};
const FIN = J.length, MATE = [0.4, 0.55, -3];

const T = [{ tipo: 'apertura', id: 'apertura', n: 0, largo: 1.9, tension: 0, frase: '', foto: PALCO }];
J.forEach(([foto, tension, frase, largo = 0.62], k) => {
  const n = k + 1, p = PAUSAS[n];
  if (p) T.push({ tipo: 'pausa', id: 'pausa' + n, n: k, largo: 0.8, tension, ...p });
  const f = encaja(n, foto); T.push({ tipo: 'jugada', id: 'j' + n, n, largo, tension, frase, foto: f, retiene: RETIENE.has(n), quieta: !!(f.todo && T.at(-1).foto.todo) });
});
T.push(
  { tipo: 'mate', id: 'mate1', n: FIN, largo: 1, tension: 1, frase: 'La torre da jaque en d8 y el alfil la protege.', foto: F(MATE, 176, 20, 6.2) },
  { tipo: 'mate', id: 'mate2', n: FIN, largo: 0.9, tension: 1, frase: 'Entre los dos cierran también d7 y e7.', foto: F(MATE, 190, 34, 5.6) },
  { tipo: 'mate', id: 'mate3', n: FIN, largo: 0.9, tension: 1, frase: 'En f7 y f8 le estorban los suyos.', foto: F(MATE, 162, 30, 5.6) },
  { tipo: 'mate', id: 'mate4', n: FIN, largo: 1.2, tension: 1, frase: 'Cae el telón.', titulo: 'Jaque mate', foto: F([0, 0.9, -2.6], 180, 8, 6.4, 0, { cy: 0.04, v: { ancho: 5, cy: -0.02 } }) },
  { tipo: 'plantados', id: 'plantados', n: FIN, largo: 1.2, tension: 0.3, frase: 'La torre y el alfil de este lado no llegaron a moverse.', foto: F([2.1, 0.6, -3.3], 160, 17, 4.6) },
  { tipo: 'final', id: 'final', n: FIN, largo: 1, tension: 0.12, frase: '', foto: TODO(9, 48) },
);
let y = 0; for (const t of T) { t.y0 = y; y += t.largo; t.y1 = y; }

export const TRAMOS = T, TOTAL = y;
/** Tramo i y avance u (0..1) en la posición de scroll y, medida en pantallas. */
export function enQueTramo(y) { let i = 0; while (i < T.length - 1 && y >= T[i].y1) i++; return { i, u: Math.min(1, Math.max(0, (y - T[i].y0) / T[i].largo)) }; }
/** Instante de la partida en ese punto. */
export const instante = (i, u) => (T[i].tipo === 'jugada' ? T[i].n - 1 + avance(T[i], u) : T[i].n);
// Cámara y pieza se turnan en los planos de tablero entero. Si el anterior ya lo era (`quieta`), primero la pieza y luego la cámara;
// si no, la cámara llega antes de que la pieza salga (en 0.24 de su jugada).
const avance = (t, u) => (!t.foto.todo || t.n - (t.de ?? t.n - 1) > 1 ? u : t.quieta ? Math.min(1, u / 0.72) : u < 0.36 ? u / 0.36 * 0.24 : Math.min(1, 0.24 + (u - 0.36) / 0.5 * 0.76));
/** Entre qué avances del tramo viaja la cámara; null, el de siempre. */
export const viajeCamara = (t) => (t.tipo !== 'jugada' || !t.foto.todo ? null : t.quieta ? [0.72, 0.97] : [0, 0.36]);
