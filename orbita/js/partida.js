// La partida y el tablero como función pura del tiempo. pose(linea, t) da siempre lo mismo para el mismo t,
// vayas hacia delante o hacia atrás: por eso el scroll es reversible.
import { Chess } from '../lib/chess.min.js';

export const PGN = '1.d4 d5 2.c4 dxc4 3.e3 e5 4.Bxc4 exd4 5.exd4 Nc6 6.Be3 Bd6 7.Nc3 Nf6 8.Nf3 O-O 9.O-O Bg4 10.h3 Bf5 11.Nh4 Qd7 12.Qf3 Ne7 13.g4 Bg6 14.Rae1 Kh8 15.Bg5 Neg8 16.Ng2 Rae8 17.Be3 Bb4 18.a3 Bxc3 19.bxc3 Be4 20.Qg3 c6 21.f3 Bd5 22.Bd3 b5 23.Qh4 g6 24.Nf4 Bc4 25.Bxc4 bxc4 26.Bd2 Rxe1+ 27.Rxe1 Nd5 28.g5 Qd6 29.Nxd5 cxd5 30.Bf4 Qd8 31.Be5+ f6 32.gxf6 Nxf6 33.Bxf6+ Rxf6 34.Re8+ Qxe8 35.Qxf6+ Kg8 1/2-1/2';
export const VALOR = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };
export const LETRA = { k: 'R', q: 'D', r: 'T', b: 'A', n: 'C', p: '' };
export const NOMBRE = { k: 'rey', q: 'dama', r: 'torre', b: 'alfil', n: 'caballo', p: 'peón' };
const INICIO = 'rnbqkbnrpppppppp................................PPPPPPPPRNBQKBNR';

/** Notación algebraica inglesa a española: K→R, Q→D, R→T, B→A, N→C. */
export const espanol = (san) => san.replace(/[KQRBN]/g, (l) => ({ K: 'R', Q: 'D', R: 'T', B: 'A', N: 'C' })[l]);
/** Casilla 0..63 (0 = a8, 63 = h1) y vuelta. */
export const num = (c) => (8 - +c[1]) * 8 + c.charCodeAt(0) - 97;
export const nom = (n) => 'abcdefgh'[n & 7] + (8 - (n >> 3));
export const xz = (n) => [(n & 7) - 3.5, (n >> 3) - 3.5];

export const suave = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const muySuave = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * t * (t * (t * 6 - 15) + 10); };

/** Lista de movimientos de la partida, validada por chess.js: lanza un error si alguno es ilegal. */
export function movimientos() { const c = new Chess(); c.loadPgn(PGN); return c.history(); }

/** Prepara una línea de juego: jugadas, dónde está cada pieza tras cada una y el material que queda. */
export function crearLinea(sans) {
  const juego = new Chess(), piezas = [], en = new Map();
  [...INICIO].forEach((l, k) => { if (l !== '.') { const p = { id: piezas.length, tipo: l.toLowerCase(), color: l === l.toLowerCase() ? 'b' : 'w', casa: k }; en.set(k, p.id); piezas.push(p); } });
  const sitio = [piezas.map((p) => p.casa)], muertas = { w: 0, b: 0 }, jugadas = [], fen = [juego.fen()], material = [{ w: 39, b: 39 }];
  for (const s of sans) {
    const m = juego.move(s), de = num(m.from), a = num(m.to), id = en.get(de), S = sitio[sitio.length - 1].slice(), M = { ...material[material.length - 1] };
    const j = { id, de, a, color: m.color, tipo: m.piece, san: m.san, es: espanol(m.san), jaque: juego.inCheck(), mate: juego.isCheckmate(), promo: m.promotion };
    if (m.captured) {
      const c = m.isEnPassant() ? num(m.to[0] + m.from[1]) : a, v = en.get(c), rival = piezas[v].color;
      j.presa = v; en.delete(c); S[v] = -1 - muertas[rival]++; M[rival] -= VALOR[m.captured];
    }
    if (m.promotion) M[m.color] += VALOR[m.promotion] - 1;
    en.delete(de); en.set(a, id); S[id] = a;
    if (m.isKingsideCastle() || m.isQueensideCastle()) { const f = de & 56, t = m.isKingsideCastle() ? [f + 7, f + 5] : [f, f + 3]; j.torre = en.get(t[0]); en.delete(t[0]); en.set(t[1], j.torre); S[j.torre] = t[1]; }
    jugadas.push(j); sitio.push(S); fen.push(juego.fen()); material.push(M);
  }
  // Tipo de cada pieza tras cada jugada (solo cambia al coronar)
  const tipos = [piezas.map((p) => p.tipo)]; jugadas.forEach((j) => { const T = tipos[tipos.length - 1]; if (j.promo) { const n = T.slice(); n[j.id] = j.promo; tipos.push(n); } else tipos.push(T); });
  return { piezas, sitio, jugadas, fen, material, tipos, sans, total: jugadas.length };
}

// ---------- piezas capturadas, tumbadas sobre la mesa a la derecha del tablero ----------
const azar = (n) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
export function lecho(color, n) {
  const col = n / 8 | 0, f = n % 8, w = color === 'w';
  return { x: 5.28 + col * 2.1 + azar(n + (w ? 3 : 40)) * 0.3, z: w ? -3.35 + f * 0.83 : 3.62 - f * 0.62 + (n > 3 ? -9 : 0) * 0, giro: (azar(n * 3 + (w ? 1 : 9)) - 0.5) * 0.5 };
}

/** Rellena `o` con la pose de la pieza `id` en el instante t: x, y, z, caída (0 de pie, 1 tumbada), giro y tipo. */
export function pose(L, t, id, o) {
  t = Math.min(L.total, Math.max(0, t));
  const k = Math.min(L.total, Math.floor(t)), u = t - k, s = L.sitio[k][id], p = L.piezas[id];
  o.tipo = L.tipos[k][id]; o.y = 0; o.cae = 0; o.giro = 0;
  if (s >= 0) { const c = xz(s); o.x = c[0]; o.z = c[1]; } else { const c = lecho(p.color, -1 - s); o.x = c.x; o.z = c.z; o.giro = c.giro; o.cae = 1; }
  if (!u) return o;
  const j = L.jugadas[k];
  if (j.id === id || j.torre === id) {
    const d = xz(L.sitio[k + 1][id]), e = muySuave(0.24, 0.7, u), salto = j.tipo === 'n' || j.torre === id ? 1.55 : 0.13 + 0.05 * Math.hypot(d[0] - o.x, d[1] - o.z);
    o.x += (d[0] - o.x) * e; o.z += (d[1] - o.z) * e; o.y = salto * Math.pow(Math.sin(Math.PI * e), j.tipo === 'n' ? 0.8 : 0.6);
    if (j.promo && e > 0.98) o.tipo = j.promo;
  } else if (j.presa === id) {
    const c = lecho(p.color, -1 - L.sitio[k + 1][id]), e = suave(0.44, 0.95, u), w = suave(0.4, 0.95, u);
    o.x += (c.x - o.x) * e; o.z += (c.z - o.z) * e; o.y = 2.5 * Math.sin(Math.PI * Math.pow(w, 0.62)) * (1 - 0.15 * w); o.cae = suave(0.5, 0.93, u); o.giro = c.giro * e;
  }
  return o;
}
/** Material que queda en el instante t, con la caída repartida mientras sale la pieza. */
export function materialEn(L, t, color) {
  t = Math.min(L.total, Math.max(0, t)); const k = Math.min(L.total, Math.floor(t)), a = L.material[k][color], b = L.material[Math.min(L.total, k + 1)][color];
  return a + (b - a) * suave(0.42, 0.95, t - k);
}

/** Las siete piezas de cada bando (sin rey ni peones) por casilla de salida, y si ya se han movido en el instante t. */
export const COMPANIA = { w: ['g1', 'd1', 'f1', 'b1', 'c1', 'a1', 'h1'], b: ['c8', 'g8', 'd8', 'b8', 'a8', 'f8', 'h8'] };
export function enEscena(L, t, color) {
  const k = Math.min(L.total, Math.max(0, Math.floor(t - 0.3) + 1)), ha = new Set(); for (let i = 0; i < k; i++) { const j = L.jugadas[i]; ha.add(L.piezas[j.id].casa); if (j.torre !== undefined) ha.add(L.piezas[j.torre].casa); }
  return COMPANIA[color].map((c) => ha.has(num(c)));
}

/** Cuántas piezas de cada bando atacan cada casilla. */
export function control(fen) {
  const c = new Chess(fen), w = new Uint8Array(64), b = new Uint8Array(64);
  for (let n = 0; n < 64; n++) { const s = nom(n); w[n] = c.attackers(s, 'w').length; b[n] = c.attackers(s, 'b').length; }
  return { w, b };
}
/** Las casillas que encierran al rey en jaque mate: en cuáles manda el rival y cuáles tapa su propia gente. */
export function cerco(fen) {
  const c = new Chess(fen), yo = c.turn(), el = yo === 'w' ? 'b' : 'w', r = num(c.findPiece({ type: 'k', color: yo })[0]), L = [];
  for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
    const x = (r & 7) + dx, y = (r >> 3) + dy; if ((!dx && !dy) || x < 0 || y < 0 || x > 7 || y > 7) continue;
    const n = y * 8 + x, p = c.get(nom(n)); L.push({ n, casilla: nom(n), propia: p?.color === yo, guardas: c.attackers(nom(n), el) });
  }
  return { rey: r, casillas: L };
}
export { Chess };
