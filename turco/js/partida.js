// La línea de tiempo entera como función pura del instante t. Primero el prólogo (dos jugadas, tres trampas, el barrido
// y Mälzel recolocando), luego la partida. pose(t) da siempre lo mismo para el mismo t: por eso el scroll es reversible.
// Unidad: el lado de una casilla (2¼ pulgadas: el tablero del Turco medía 18). y = 0 es la tapa del armario.
import { Chess } from '../lib/chess.min.js';

export const PGN = '1.e4 e5 2.Qf3 Nc6 3.Bc4 Nf6 4.Ne2 Bc5 5.a3 d6 6.O-O Bg4 7.Qd3 Nh5 8.h3 Bxe2 9.Qxe2 Nf4 10.Qe1 Nd4 11.Bb3 Nxh3+ 12.Kh2 Qh4 13.g3 Nf3+ 14.Kg2 Nxe1+ 15.Rxe1 Qg4 16.d3 Bxf2 17.Rh1 Qxg3+ 18.Kf1 Bd4 19.Ke2 Qg2+ 20.Kd1 Qxh1+ 21.Kd2 Qg2+ 22.Ke1 Ng1 23.Nc3 Bxc3+ 24.bxc3 Qe2#';
export const LETRA = { k: 'R', q: 'D', r: 'T', b: 'A', n: 'C', p: '' };
export const NOMBRE = { k: 'rey', q: 'dama', r: 'torre', b: 'alfil', n: 'caballo', p: 'peón' };
export const ALTO = { p: 0.906, r: 1.02, n: 1.262, b: 1.3, q: 1.53, k: 1.84 };
const INICIO = 'rnbqkbnrpppppppp................................PPPPPPPPRNBQKBNR';
/** Alto de la tapa sobre la que caen las capturadas y del suelo del salón. */
export const MESA = -0.1, SUELO = -14.7;

export const espanol = (san) => san.replace(/[KQRBN]/g, (l) => ({ K: 'R', Q: 'D', R: 'T', B: 'A', N: 'C' })[l]);
/** Casilla 0..63 (0 = a8, 63 = h1) y vuelta. */
export const num = (c) => (8 - +c[1]) * 8 + c.charCodeAt(0) - 97;
export const nom = (n) => 'abcdefgh'[n & 7] + (8 - (n >> 3));
export const xz = (n) => [(n & 7) - 3.5, (n >> 3) - 3.5];
const lim = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const suave = (a, b, x) => { const t = lim((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const muySuave = (a, b, x) => { const t = lim((x - a) / (b - a)); return t * t * t * (t * (t * 6 - 15) + 10); };
const azar = (n) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };

/** Lista de movimientos de la partida, validada por chess.js: lanza un error si alguno es ilegal. */
export function movimientos() { const c = new Chess(); c.loadPgn(PGN); return c.history(); }

/** Prepara la partida: jugadas, dónde está cada pieza tras cada una y su FEN. */
export function crearLinea(sans) {
  const juego = new Chess(), piezas = [], en = new Map();
  [...INICIO].forEach((l, k) => { if (l !== '.') { const p = { id: piezas.length, tipo: l.toLowerCase(), color: l === l.toLowerCase() ? 'b' : 'w', casa: k }; en.set(k, p.id); piezas.push(p); } });
  const sitio = [piezas.map((p) => p.casa)], muertas = { w: 0, b: 0 }, jugadas = [], fen = [juego.fen()];
  for (const s of sans) {
    const m = juego.move(s), de = num(m.from), a = num(m.to), id = en.get(de), S = sitio[sitio.length - 1].slice();
    const j = { id, de, a, color: m.color, tipo: m.piece, san: m.san, es: espanol(m.san), jaque: juego.inCheck(), mate: juego.isCheckmate() };
    if (m.captured) { const v = en.get(a); j.presa = v; en.delete(a); S[v] = -1 - muertas[piezas[v].color]++; }
    en.delete(de); en.set(a, id); S[id] = a;
    if (m.isKingsideCastle() || m.isQueensideCastle()) { const f = de & 56, t = m.isKingsideCastle() ? [f + 7, f + 5] : [f, f + 3]; j.torre = en.get(t[0]); en.delete(t[0]); en.set(t[1], j.torre); S[j.torre] = t[1]; }
    jugadas.push(j); sitio.push(S); fen.push(juego.fen());
  }
  return { piezas, sitio, jugadas, fen, sans, total: jugadas.length };
}
export const PARTIDA = crearLinea(movimientos()), PIEZAS = PARTIDA.piezas;

// ---------- piezas fuera del tablero: tumbadas sobre la tapa, a la izquierda del Turco (x positivo) ----------
export function lecho(color, n) {
  const w = color === 'w';
  return { x: 5.5 + (n >> 2) * 1.05 + azar(n + (w ? 3 : 40)) * 0.25, z: w ? -2.2 + (n & 3) * 0.95 : 4.3 - (n & 3) * 0.8, giro: (azar(n * 3 + (w ? 1 : 9)) - 0.5) * 0.6 };
}

// ---------- el prólogo ----------
// Constant: «hizo dos o tres jugadas y movió mal a propósito». Las jugadas y las trampas son inventadas: no se apuntaron.
// [qué, de, a]. Las del Turco son las negras y las de vuelta.
export const PROLOGO = [
  ['jugada', 'e2', 'e4'], ['jugada', 'e7', 'e5'], ['jugada', 'd1', 'f3'], ['jugada', 'b8', 'c6'],
  ['trampa', 'g1', 'e3'], ['devuelve', 'e3', 'g1'],
  ['trampa', 'a1', 'a4'], ['quita', 'a4'],
  ['trampa', 'c1', 'g5'], ['barre'], ['recoloca'],
];
export const PRE = PROLOGO.length, TOTAL_T = PRE + PARTIDA.total;
/** Quién mueve en cada paso del prólogo: 'w' el emperador, 'b' el Turco, 'm' Mälzel. */
const QUIEN = PROLOGO.map(([q, de]) => (q === 'recoloca' ? 'm' : q === 'barre' || q === 'devuelve' || q === 'quita' ? 'b' : num(de) < 32 ? 'b' : 'w'));

// Estados del prólogo: por pieza { x, z, base, cae, giro }. base: altura de apoyo (0 tablero, MESA tapa, SUELO suelo)
const enCasilla = (n) => { const [x, z] = xz(n); return { x, z, base: 0, cae: 0, giro: 0, c: n }; };
const ESTADOS = [PIEZAS.map((p) => enCasilla(p.casa))], MOVIDA = [];
/** Dónde cae cada pieza barrida: unas en la tapa, a la derecha del Turco, la mayoría en el suelo, hacia el emperador. */
export const caida = (id) => { const a = azar(id * 7 + 1), b = azar(id * 13 + 5), c = azar(id * 3 + 11); return a < 0.22 ? { x: -5.6 - b * 3.2, z: -3.5 + c * 8, base: MESA, cae: 1, giro: c * 6.28 } : { x: -7 - b * 13, z: -3 + c * 19 + (b - 0.5) * 4, base: SUELO, cae: 1, giro: a * 12.6 }; };
for (const [q, de, a] of PROLOGO) {
  const S = ESTADOS.at(-1).map((s) => ({ ...s })), id = de ? S.findIndex((s) => s.c === num(de)) : -1;
  if (q === 'jugada' || q === 'trampa' || q === 'devuelve') S[id] = enCasilla(num(a));
  else if (q === 'quita') { const l = lecho('w', 0); S[id] = { x: l.x, z: l.z, base: MESA, cae: 1, giro: l.giro, c: -1 }; }
  else if (q === 'barre') S.forEach((s, k) => { if (s.c >= 0) S[k] = { ...caida(k), c: -2 }; });
  else S.forEach((s, k) => { S[k] = enCasilla(PIEZAS[k].casa); });
  MOVIDA.push(id); ESTADOS.push(S);
}
/** Cuándo pasa la mano del Turco por encima de cada pieza al barrer (0..1 del paso): de su izquierda a su derecha. */
export const golpe = (x) => 0.3 + 0.42 * (4.6 - x) / 9.2;

/** Rellena o con la pose de la pieza id en el instante t: x, y, z, base, cae (0 de pie, 1 tumbada), giro y tipo. */
export function pose(t, id, o) {
  t = lim(t, 0, TOTAL_T); o.tipo = PIEZAS[id].tipo;
  if (t >= PRE) return poseJuego(t - PRE, id, o);
  const k = Math.floor(t), u = t - k, A = ESTADOS[k][id], B = ESTADOS[k + 1]?.[id] ?? A, q = PROLOGO[k]?.[0];
  Object.assign(o, { x: A.x, y: 0, z: A.z, base: A.base, cae: A.cae, giro: A.giro });
  if (!u || A === B || (A.x === B.x && A.z === B.z && A.base === B.base)) return o;
  if (q === 'barre') {
    const h = golpe(A.x), f = lim((u - h) / 0.2); if (f <= 0) return o; const ar = f * f * (3 - 2 * f) * 0.35 + f * 0.65;
    o.x = A.x + (B.x - A.x) * ar; o.z = A.z + (B.z - A.z) * ar; o.y = (B.base - A.base) * f * f + 1.6 * 4 * f * (1 - f); o.base = A.base; o.cae = suave(0, 0.7, f); o.giro = B.giro * f;
    if (f >= 1) { o.y = 0; o.base = B.base; }
    return o;
  }
  if (q === 'recoloca') {
    const s = 0.04 + 0.58 * (((id * 11) % 32) / 31), f = muySuave(s, s + 0.32, u); if (f <= 0) return o;
    const y0 = A.base, alto = (y0 < -1 ? 3 : 2.2);
    o.x = A.x + (B.x - A.x) * f; o.z = A.z + (B.z - A.z) * f; o.base = 0; o.y = (y0) * (1 - f) + alto * Math.sin(Math.PI * f) * (y0 < -1 ? 1 + (1 - f) * 1.5 : 1); o.cae = A.cae * (1 - suave(0.1, 0.6, f)); o.giro = A.giro * (1 - f); return o;
  }
  const e = muySuave(0.24, 0.7, u), d = Math.hypot(B.x - A.x, B.z - A.z);
  o.x = A.x + (B.x - A.x) * e; o.z = A.z + (B.z - A.z) * e;
  if (q === 'quita') { o.y = 2.4 * Math.sin(Math.PI * e) + (B.base - A.base) * e; o.cae = suave(0.55, 0.9, u); o.giro = B.giro * e; return o; }
  o.y = (o.tipo === 'n' ? 1.55 : 0.13 + 0.05 * d) * Math.pow(Math.sin(Math.PI * e), o.tipo === 'n' ? 0.8 : 0.6); return o;
}

function poseJuego(t, id, o) {
  const L = PARTIDA, k = Math.min(L.total, Math.floor(t)), u = t - k, s = L.sitio[k][id], p = L.piezas[id];
  o.y = 0; o.cae = 0; o.giro = 0; o.base = 0;
  if (s >= 0) { const c = xz(s); o.x = c[0]; o.z = c[1]; } else { const c = lecho(p.color, -1 - s); o.x = c.x; o.z = c.z; o.giro = c.giro; o.cae = 1; o.base = MESA; }
  if (!u) return o;
  const j = L.jugadas[k];
  if (j.id === id || j.torre === id) {
    const d = xz(L.sitio[k + 1][id]), e = muySuave(0.24, 0.7, u), salto = j.tipo === 'n' || j.torre === id ? 1.55 : 0.13 + 0.05 * Math.hypot(d[0] - o.x, d[1] - o.z);
    o.x += (d[0] - o.x) * e; o.z += (d[1] - o.z) * e; o.y = salto * Math.pow(Math.sin(Math.PI * e), j.tipo === 'n' ? 0.8 : 0.6);
  } else if (j.presa === id) {
    const c = lecho(p.color, -1 - L.sitio[k + 1][id]), e = suave(0.44, 0.95, u), w = suave(0.4, 0.95, u);
    o.x += (c.x - o.x) * e; o.z += (c.z - o.z) * e; o.y = 2.5 * Math.sin(Math.PI * Math.pow(w, 0.62)) * (1 - 0.15 * w); o.cae = suave(0.5, 0.93, u); o.giro = c.giro * e; o.base = MESA * suave(0.5, 0.93, u);
  }
  return o;
}

/** Qué se mueve en el paso k (0..TOTAL_T-1): { quien: 'w'|'b'|'m', id, tipo, jaque, mate, presa, que }. */
export function paso(k) {
  if (k < 0 || k >= TOTAL_T) return null;
  if (k < PRE) return { quien: QUIEN[k], id: MOVIDA[k], que: PROLOGO[k][0], tipo: MOVIDA[k] >= 0 ? PIEZAS[MOVIDA[k]].tipo : null };
  const j = PARTIDA.jugadas[k - PRE]; return { quien: j.color, id: j.id, que: 'jugada', tipo: j.tipo, jaque: j.jaque, mate: j.mate, presa: j.presa, j };
}

// ---------- las manos ----------
// El Turco juega con la izquierda (Poe). La mano sale del cojín, coge la pieza por arriba, la lleva y vuelve.
// Devuelve { x, y, z, cierra (0 abierta, 1 agarra) } o null si descansa. Lo mismo para la derecha del emperador.
export const COJIN = [6.1, 0.55, -4.6], REPOSO_N = [2.9, 0.55, 7.2];
const mezcla = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
export function mano(t, quien) {
  t = lim(t, 0, TOTAL_T); const k = Math.min(TOTAL_T - 1, Math.floor(t)), u = t - k, p = paso(k), casa = quien === 'b' ? COJIN : REPOSO_N;
  if (!p || p.quien !== quien || u === 0) return { x: casa[0], y: casa[1], z: casa[2], cierra: 0, reposo: 1 };
  if (p.que === 'barre') {
    const ida = suave(0.04, 0.28, u), barre = suave(0.28, 0.74, u), vuelta = suave(0.8, 1, u), x = 5 - 10.5 * barre, z = -1.8 + 3.6 * Math.sin(barre * Math.PI) * 0.6 + barre * 1.5;
    const P = mezcla(mezcla(casa, [5.2, 0.9, -2], ida), [x, 0.75, z], suave(0.2, 0.3, u)), F = mezcla(P, casa, vuelta); return { x: F[0], y: F[1], z: F[2], cierra: 0, reposo: 0 };
  }
  const o = pose(k + Math.max(u, 0.24), p.id, {}), arriba = [o.x, o.y + ALTO[o.tipo] * 0.92 + 0.08, o.z];
  const lleva = u < 0.24 ? mezcla(casa, [arriba[0], arriba[1] + 0.9 * (1 - suave(0.12, 0.24, u)), arriba[2]], suave(0.02, 0.22, u)) : u < 0.72 ? arriba : mezcla([arriba[0], arriba[1] + 0.5 * suave(0.72, 0.8, u), arriba[2]], casa, suave(0.76, 0.98, u));
  // Al quitar la torre, la mano la acompaña hasta la tapa
  return { x: lleva[0], y: lleva[1], z: lleva[2], cierra: suave(0.17, 0.24, u) * (1 - suave(0.7, 0.76, u)), reposo: 0 };
}
/** El Turco golpea la caja con la derecha tras dar jaque (como con Kempelen): 0..1, tres golpes. */
export function golpea(t) { const k = Math.floor(t), u = t - k, p = paso(k); if (!p || p.quien !== 'b' || !p.jaque || u < 0.74) return 0; const v = (u - 0.74) / 0.24; return v > 1 ? 0 : Math.max(0, Math.sin(v * Math.PI * 3)) ** 2; }
/** Saluda con la cabeza: cuando devuelve la pieza, cuando se la queda y al dar mate. */
export function saluda(t) { const k = Math.floor(t), u = t - k, p = paso(k); if (!p) return 0; if (p.que === 'devuelve' || p.que === 'quita') return Math.sin(Math.PI * suave(0, 0.22, u)); if (p.mate) return Math.sin(Math.PI * suave(0.74, 1, u)); return 0; }
/** Instantes que importan para el sonido: cuándo se posa cada pieza en el paso k. */
export const contacto = 0.68;
export { Chess };
