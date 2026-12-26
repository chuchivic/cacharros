// La partida y el tablero como función pura del tiempo. pose(linea, t) da siempre lo mismo para el mismo t,
// vayas hacia delante o hacia atrás: por eso el scroll es reversible.
import { Chess } from '../lib/chess.min.js';

export const PGN = '1.e4 e5 2.Nf3 Nc6 3.Bb5 a6 4.Ba4 Nf6 5.O-O Be7 6.Re1 b5 7.Bb3 O-O 8.c3 d5 9.exd5 Nxd5 10.Nxe5 Nxe5 11.Rxe5 Nf6 12.Re1 Bd6 13.h3 Ng4 14.Qf3 Qh4 15.d4 Nxf2 16.Re2 Bg4 17.hxg4 Bh2+ 18.Kf1 Bg3 19.Rxf2 Qh1+ 20.Ke2 Bxf2 21.Bd2 Bh4 22.Qh3 Rae8+ 23.Kd3 Qf1+ 24.Kc2 Bf2 25.Qf3 Qg1 26.Bd5 c5 27.dxc5 Bxc5 28.b4 Bd6 29.a4 a5 30.axb5 axb4 31.Ra6 bxc3 32.Nxc3 Bb4 33.b6 Bxc3 34.Bxc3 h6 35.b7 Re3 36.Bxf7+ 1-0';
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

/** Cuántas piezas de cada bando atacan cada casilla. */
export function control(fen) {
  const c = new Chess(fen), w = new Uint8Array(64), b = new Uint8Array(64);
  for (let n = 0; n < 64; n++) { const s = nom(n); w[n] = c.attackers(s, 'w').length; b[n] = c.attackers(s, 'b').length; }
  return { w, b };
}
export { Chess };
