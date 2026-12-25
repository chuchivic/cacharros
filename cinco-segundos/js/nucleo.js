// Lo que no toca la pantalla: leer posiciones, repartir al azar, puntuar, encontrar trozos y leer el resultado.
// Un tablero es un Map de casilla a pieza: 'e4' → 'wp' (color y tipo, como en chess.js).
export const COLUMNAS = 'abcdefgh', TIPOS = ['k', 'q', 'r', 'b', 'n', 'p'];
export const CASILLAS = []; for (let f = 8; f; f--) for (const c of COLUMNAS) CASILLAS.push(c + f);
export const LETRA = { k: 'R', q: 'D', r: 'T', b: 'A', n: 'C', p: 'P' };
const NOMBRE = { k: ['rey', 'blanco', 'negro'], q: ['dama', 'blanca', 'negra'], r: ['torre', 'blanca', 'negra'], b: ['alfil', 'blanco', 'negro'], n: ['caballo', 'blanco', 'negro'], p: ['peón', 'blanco', 'negro'] };
export const nombre = (p) => `${NOMBRE[p[1]][0]} ${NOMBRE[p[1]][p[0] === 'w' ? 1 : 2]}`;
/** Las piezas de un juego completo: es lo que hay en la bandeja, para no chivar cuántas tenía la posición. */
export const JUEGO = { k: 1, q: 1, r: 2, b: 2, n: 2, p: 8 };
export const xy = (s) => [COLUMNAS.indexOf(s[0]), +s[1] - 1];
export const casilla = (x, y) => (x < 0 || y < 0 || x > 7 || y > 7 ? null : COLUMNAS[x] + (y + 1));
export const lejos = (a, b) => { const [x, y] = xy(a), [u, v] = xy(b); return Math.max(Math.abs(x - u), Math.abs(y - v)); };

/** Lee la parte del tablero de una FEN. */
export function deFen(fen) {
  const m = new Map(); fen.split(' ')[0].split('/').forEach((fila, k) => { let x = 0; for (const c of fila) if (/\d/.test(c)) x += +c; else m.set(casilla(x++, 7 - k), (c < 'a' ? 'w' : 'b') + c.toLowerCase()); });
  return m;
}

/** Generador con semilla, para poder repetir una sesión en las pruebas. */
export const semilla = (s) => () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
/** Baraja una copia (Fisher-Yates). */
export function baraja(l, azar) { const r = [...l]; for (let k = r.length - 1; k > 0; k--) { const j = Math.floor(azar() * (k + 1)); [r[k], r[j]] = [r[j], r[k]]; } return r; }
/** Las mismas piezas, cada una en una casilla cualquiera de las 64. Sin condiciones: puede haber peones en la primera y la octava. */
export function alAzar(tablero, azar) { const libres = baraja(CASILLAS, azar); return new Map([...tablero.values()].map((p, k) => [libres[k], p])); }

/**
 * Compara la reconstrucción con la verdadera. Un acierto es pieza, color y casilla exactos.
 * Lo que sobra se empareja, de más cerca a más lejos, con lo que falta de la misma pieza y color: eso es «de sitio».
 * Lo que queda por emparejar se escapó (estaba y no lo pusiste) o sobra (lo pusiste y no estaba).
 */
export function puntua(verdad, tuya) {
  const aciertos = [...verdad.keys()].filter((s) => tuya.get(s) === verdad.get(s)), bien = new Set(aciertos);
  const faltan = [...verdad.keys()].filter((s) => !bien.has(s)), ponen = [...tuya.keys()].filter((s) => !bien.has(s)), pares = [];
  for (const de of ponen) for (const a of faltan) if (tuya.get(de) === verdad.get(a)) pares.push({ de, a, d: Math.hypot(xy(de)[0] - xy(a)[0], xy(de)[1] - xy(a)[1]) });
  pares.sort((p, q) => p.d - q.d || (p.de + p.a < q.de + q.a ? -1 : 1));
  const usa = new Set(), llega = new Set(), movidas = [];
  for (const { de, a } of pares) if (!usa.has(de) && !llega.has(a)) { usa.add(de); llega.add(a); movidas.push({ de, a }); }
  return { total: verdad.size, puestas: tuya.size, aciertos, movidas, escapadas: faltan.filter((s) => !llega.has(s)), sobran: ponen.filter((s) => !usa.has(s)) };
}

const PASOS = { r: [[1, 0], [0, 1], [-1, 0], [0, -1]], b: [[1, 1], [1, -1], [-1, 1], [-1, -1]] }; PASOS.q = PASOS.k = [...PASOS.r, ...PASOS.b];
/** ¿La pieza de `a` defiende o ataca la casilla `b`? */
export function alcanza(t, a, b) {
  const p = t.get(a), [x, y] = xy(a), [u, v] = xy(b), dx = u - x, dy = v - y;
  if (p[1] === 'n') return Math.abs(dx * dy) === 2;
  if (p[1] === 'p') return Math.abs(dx) === 1 && dy === (p[0] === 'w' ? 1 : -1);
  for (const [i, j] of PASOS[p[1]]) for (let k = 1; k < 8; k++) { const s = casilla(x + i * k, y + j * k); if (!s) break; if (s === b) return true; if (t.has(s) || p[1] === 'k') break; }
  return false;
}
/** Dos piezas van juntas si son del mismo color y se tocan, o si una defiende a la otra a dos casillas. */
export const juntas = (t, a, b) => t.get(a)[0] === t.get(b)[0] && (lejos(a, b) === 1 || (lejos(a, b) === 2 && (alcanza(t, a, b) || alcanza(t, b, a))));

/**
 * Trozos: piezas acertadas que se colocaron seguidas y van juntas, de tres en adelante.
 * `tuya` conserva el orden en que se posaron. Un fallo en medio corta el trozo.
 */
export function trozos(verdad, tuya, minimo = 3) {
  const r = []; let g = [];
  const cierra = () => { if (g.length >= minimo) r.push({ casillas: g, tipo: tipoDeTrozo(verdad, g) }); g = []; };
  for (const [s, p] of tuya) { if (verdad.get(s) !== p) { cierra(); continue; } if (g.length && !g.some((q) => juntas(verdad, q, s))) cierra(); g.push(s); }
  cierra(); return r;
}
export function tipoDeTrozo(t, g) {
  const de = (x) => g.filter((s) => t.get(s)[1] === x), rey = de('k')[0];
  if (rey && de('r').length && de('p').length && /[abcgh]/.test(rey[0]) && rey[1] === (t.get(rey)[0] === 'w' ? '1' : '8')) return 'enroque';
  if (de('p').length === g.length) return g.some((a) => g.some((b) => alcanza(t, a, b))) ? 'cadena de peones' : 'fila de peones';
  return 'grupo';
}
/** Parejas que se unen con el trazo: el árbol más corto que enlaza todas las casillas del trozo. */
export function enlaces(g) {
  const dentro = [g[0]], fuera = g.slice(1), r = [];
  while (fuera.length) { let m = null; for (const a of dentro) for (const b of fuera) { const d = Math.hypot(xy(a)[0] - xy(b)[0], xy(a)[1] - xy(b)[1]); if (!m || d < m.d) m = { a, b, d }; } r.push([m.a, m.b]); dentro.push(m.b); fuera.splice(fuera.indexOf(m.b), 1); }
  return r;
}

/** Datos publicados. Procedencia y dudas, en el README. */
export const ESTUDIO = {
  maestros: { real: 0.93, dice: '93 %' },            // De Groot, citado por Simon y Chase (1973)
  principiantes: { real: 0.33, dice: '8 piezas' },   // Simon y Chase (1973): «about eight pieces (about 33%)»
  azar: { de: 3, a: 4, dice: '3 o 4 piezas' },       // Simon y Chase (1973): de maestros a principiantes, «three or four pieces»
};

export const EFECTO = 2; // piezas de diferencia a partir de las que se habla de efecto
const media = (l) => l.reduce((a, b) => a + b, 0) / l.length;
/** Junta las rondas de cada tipo. */
export function resume(rondas) {
  const de = (tipo) => { const r = rondas.filter((x) => x.tipo === tipo); return { rondas: r.length, piezas: media(r.map((x) => x.nota.aciertos.length)), total: media(r.map((x) => x.nota.total)), parte: media(r.map((x) => x.nota.aciertos.length / x.nota.total)) }; };
  const real = de('real'), azar = de('azar'), dif = real.piezas - azar.piezas;
  return { real, azar, dif, efecto: dif >= EFECTO ? 'si' : dif <= -EFECTO ? 'reves' : 'no' };
}
export const num = (x) => (Number.isInteger(x) ? String(x) : x.toFixed(1).replace('.', ','));
/** La frase que explica el resultado, sin forzarlo si no sale. */
export function lectura({ efecto }, juega) {
  if (efecto === 'si') return 'Tu memoria era la misma en las dos: lo que se perdió al barajar las piezas fueron los dibujos que podías reconocer.';
  if (efecto === 'reves') return 'Te ha salido al revés que en el estudio, y puede pasar: con tan pocas rondas pesa mucho la suerte.';
  return juega === 'nada' ? 'A ti no te sale el efecto, y encaja: sin haber jugado hay pocos dibujos que reconocer, y con tan pocas rondas pesa mucho la suerte.' : 'Esta vez no te sale el efecto: con tan pocas rondas pesa mucho la suerte.';
}
