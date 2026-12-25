// Las partidas de cuatro jugadas, contadas con chess.js. El orden es el de las casillas: primero por la de salida y luego por la de llegada.
import { Chess } from '../lib/chess.min.js';
export { Chess };
export const uci = (m) => m.from + m.to + (m.promotion || '');
export const jugadas = (j) => j.moves({ verbose: true }).sort((a, b) => (uci(a) < uci(b) ? -1 : 1));
const LETRA = { K: 'R', Q: 'D', R: 'T', B: 'A', N: 'C' };
export const enEspanol = (san) => san.replace(/[KQRBN]/g, (l) => LETRA[l]);
export const miles = (n) => String(n).replace(/\B(?=(\d{3})+$)/g, '.');

/** Sitio de una partida en cada nivel del árbol: [0..19, 0..399, 0..8901, 0..197280]. `hijos[k]` son los hijos de cada nodo del nivel k. */
export function sitio(hijos, linea) {
  const j = new Chess(), r = [], san = []; let i = 0;
  linea.forEach((u, k) => {
    const l = jugadas(j), n = l.findIndex((m) => uci(m) === u); if (n < 0) throw new Error('jugada ilegal: ' + u);
    let antes = 0; for (let q = 0; q < i; q++) antes += hijos[k][q];
    i = antes + n; r.push(i); san.push(enEspanol(l[n].san)); j.move(l[n]);
  });
  return { indices: r, san };
}
