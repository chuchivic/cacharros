// Los mundos de partida. Cada uno es una función del relieve, unos estratos y un río.
import { Valle, N, NC } from './nucleo.js';
import { azar, fbm, crestas, ruido } from './azar.js';

export const MUNDOS = {
  montana: 'Montaña', volcan: 'Volcán', meseta: 'Meseta', isla: 'Isla', azar: 'Al azar',
};

const mezcla = (a, b, t) => a + (b - a) * t;
const paso = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const hipot = Math.hypot;

function capas(r, n, dMin, dMax, gMin, gMax) {
  const v = [];
  for (let i = 0; i < n; i++) {
    const dura = i % 2 === 1;
    v.push({
      grosor: mezcla(gMin, gMax, r()) * (dura ? 0.62 : 1.25),
      dureza: dura ? mezcla(0.62, dMax, r()) : mezcla(dMin, 0.3, r() * r()),
      tono: r(),
    });
  }
  return v;
}

/** Celdas de una entrada de río en el borde, alrededor del punto más bajo cercano. */
function entrada(v, x, y, q, dx, dy, ancho = 2) {
  const celdas = [];
  for (let k = -ancho; k <= ancho; k++) {
    const cx = Math.min(N - 2, Math.max(1, x + (dy ? k : 0)));
    const cy = Math.min(N - 2, Math.max(1, y + (dx ? k : 0)));
    celdas.push(cy * N + cx);
  }
  v.fuentes.push({ x, y, q, dx, dy, celdas, tipo: 'rio' });
  v.cierra(x, y, 45);
}

export function creaMundo(tipo, semilla) {
  const v = new Valle();
  const r = azar(semilla * 7919 + 13);
  const s = (semilla * 131) | 0;
  v.tipo = tipo; v.semilla = semilla; v.rnd = azar(semilla ^ 0x5bd1e995);
  const z = new Float64Array(NC), sube = new Float64Array(NC), O = v.O, L = v.L;
  let suelo = () => 0.6;

  if (tipo === 'montana') {
    v.ponEstratos(capas(r, 14, 0, 0.95, 5, 10));
    v.base = 9;
    const f1 = r() * 6, f2 = r() * 6, am = 20 + r() * 14;
    const eje = (y) => 128 + am * Math.sin(y * 0.021 + f1) + 9 * Math.sin(y * 0.052 + f2);
    const incX = (r() - 0.5) * 0.12, incY = -0.05 - r() * 0.06;
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const i = y * N + x, d = Math.abs(x - eje(y) + 7 * fbm(x * 0.03, y * 0.03, s + 5, 3));
      const c = crestas(x * 0.0125 + 7, y * 0.0125, s, 6);
      const alto = mezcla(1.12, 0.55, y / N);
      const fondo = mezcla(38, 11, Math.pow(y / N, 0.85));
      const lado = 1 - Math.exp(-Math.pow(d / 46, 1.5));
      z[i] = fondo + lado * alto * (10 + 46 * c) + 1.6 * fbm(x * 0.05, y * 0.05, s + 9, 4) * (0.3 + lado);
      sube[i] = lado * alto * (0.35 + 1.5 * c);
      O[i] = incX * (x - 128) + incY * (y - 128) + 9 * fbm(x * 0.009, y * 0.009, s + 21, 3);
    }
    suelo = (i, x, y) => 0.4 + 2.4 * Math.exp(-Math.pow((x - eje(y)) / 22, 2));
    entrada(v, Math.round(eje(0)), 1, 6.5, 0, 1);
    madura(v, z, sube, 40, 0.02); acota(z, 12, 84);
    v.cotaNieve = 66;
  } else if (tipo === 'volcan') {
    v.ponEstratos(capas(r, 16, 0, 0.85, 3, 7));
    v.base = 7;
    const cx = 122 + r() * 16, cy = 112 + r() * 12;
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const i = y * N + x;
      const dd = hipot(x - cx, y - cy) * (1 + 0.07 * fbm(x * 0.02, y * 0.02, s, 3));
      const cono = 74 * Math.exp(-Math.pow(dd / 62, 1.15));
      const crater = 17 * (1 - paso(9, 17, dd));
      const muesca = 6 * Math.exp(-Math.pow((x - cx - 12) / 5, 2)) * paso(-26, -8, cy - y - 4 - 20) * (1 - paso(17, 30, dd));
      const llano = 12 + 15 * (1 - (0.45 * x + 0.55 * y) / N) + 3.5 * fbm(x * 0.018, y * 0.018, s + 4, 4) + 6 * paso(100, 150, dd) - 5 * Math.exp(-Math.pow((dd - 90) / 11, 2));
      z[i] = llano + cono - crater - muesca + 1.2 * fbm(x * 0.06, y * 0.06, s + 8, 4) * paso(10, 40, dd);
      O[i] = cono * 0.92 - 30 * (1 - paso(6, 15, dd)) + 2 * fbm(x * 0.03, y * 0.03, s + 31, 3);
      // la chimenea es un tapón de roca dura
      v.D[i] = 0.9 * (1 - paso(5, 9, dd));
    }
    suelo = (i, x, y) => 0.7 + 1.8 * paso(60, 110, hipot(x - cx, y - cy));
    entrada(v, 1, 62, 5, 1, 0);
    for (let i = 0; i < NC; i++) sube[i] = 0.02 * (z[i] - 12);
    madura(v, z, sube, 10, 0.006); acota(z, 12, 88);
    v.fuentes.push({ x: Math.round(cx), y: Math.round(cy), q: 0.35, dx: 0, dy: 0, celdas: disco(cx, cy, 3), tipo: 'manantial' });
    v.cotaNieve = 72;
  } else if (tipo === 'meseta') {
    v.ponEstratos(capas(r, 12, 0, 1, 6, 11));
    v.base = 6;
    const f1 = r() * 6, eje = (y) => 128 + 26 * Math.sin(y * 0.026 + f1) + 10 * Math.sin(y * 0.06 + f1 * 2);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const i = y * N + x, d = x - eje(y);
      const borde = 182 + 26 * fbm(x * 0.018, 3, s + 2, 4) - 52 * Math.exp(-Math.pow(d / 20, 2));
      const alto = 58 + 2.2 * fbm(x * 0.02, y * 0.02, s, 4) - 0.03 * y - 4.5 * Math.exp(-Math.pow(d / 9, 2));
      const bajo = 11 + 2.5 * fbm(x * 0.03, y * 0.03, s + 7, 4) + 8 * Math.exp(-(y - borde) / 14) - 2 * Math.exp(-Math.pow(d / 14, 2));
      z[i] = y < borde ? mezcla(alto, bajo, paso(borde - 5, borde, y)) : bajo;
      O[i] = 1.2 * fbm(x * 0.008, y * 0.008, s + 40, 2) + 0.012 * (x - 128);
    }
    suelo = () => 0.35;
    entrada(v, Math.round(eje(0)), 1, 6, 0, 1);
  } else if (tipo === 'isla') {
    v.ponEstratos(capas(r, 14, 0, 0.9, 4, 9));
    v.mar = 13; v.base = 13;
    const cx = 128 + (r() - 0.5) * 30, cy = 118 + (r() - 0.5) * 24;
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const i = y * N + x;
      const dd = hipot((x - cx) * 1.0, (y - cy) * 1.12) + 26 * fbm(x * 0.017, y * 0.017, s, 4);
      const t = paso(112, 30, dd) ;
      const c = crestas(x * 0.014, y * 0.014, s + 3, 6);
      z[i] = 4 + 11 * paso(124, 92, dd) + t * (8 + 40 * c * (0.35 + 0.65 * t)) + 0.8 * fbm(x * 0.06, y * 0.06, s + 9, 3);
      sube[i] = t * (0.25 + 1.7 * c * t);
      O[i] = 0.1 * (x - cx) + 8 * t + 6 * fbm(x * 0.012, y * 0.012, s + 21, 3);
    }
    madura(v, z, sube, 40, 0.024); acota(z, 13, 72);
    suelo = (i) => 0.5 + 1.4 * paso(30, 12, z[i]);
  } else {
    v.ponEstratos(capas(r, 10 + (r() * 8 | 0), 0, 1, 4, 11));
    v.base = 6 + r() * 5;
    const ang = r() * 6.28, relieve = 22 + 50 * r() * r() + 18 * r(), esc = 0.008 + r() * 0.009;
    const tajo = r() < 0.45, cota = 26 + r() * 26, m = r(), f1 = r() * 6, am = 14 + r() * 26;
    const eje = (y) => 128 + am * Math.sin(y * (0.015 + 0.02 * m) + f1) + 8 * Math.sin(y * 0.057 + f1);
    const hoya = r() < 0.5 ? { x: 128 + (r() - 0.5) * 40, y: 90 + r() * 80, r: 26 + r() * 24, p: 8 + r() * 8 } : null;
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const i = y * N + x, d = Math.abs(x - eje(y));
      const c = mezcla(crestas(x * esc * 1.3, y * esc * 1.3, s, 6), 0.5 + 0.5 * fbm(x * esc * 1.6, y * esc * 1.6, s + 1, 6), m);
      const lado = 1 - Math.exp(-Math.pow(d / (28 + 34 * m), 1.6));
      let q = mezcla(32, 10, y / N) + lado * relieve * c * 1.25 + 1.4 * fbm(x * 0.05, y * 0.05, s + 9, 4);
      if (tajo && q > cota) q = cota + (q - cota) * mezcla(0.25, 1, paso(0, 26, q - cota));
      if (hoya) q -= hoya.p * Math.exp(-Math.pow(hipot(x - hoya.x, y - hoya.y) / hoya.r, 2));
      z[i] = q; sube[i] = lado * relieve * 0.022 * (0.4 + c);
      O[i] = 0.13 * m * ((x - 128) * Math.cos(ang) + (y - 128) * Math.sin(ang)) + 10 * fbm(x * 0.009, y * 0.009, s + 21, 3);
    }
    suelo = (i, x, y) => 0.4 + 2.2 * Math.exp(-Math.pow((x - eje(y)) / 24, 2));
    entrada(v, Math.round(eje(0)), 1, 4 + r() * 4, 0, 1);
    madura(v, z, sube, 8 + (r() * 32 | 0), 0.02); acota(z, 10, 40 + 45 * r());
    if (r() < 0.6) v.cotaNieve = 55 + r() * 20;
  }

  for (let i = 0; i < NC; i++) {
    const x = i % N, y = (i / N) | 0;
    const li = Math.max(0.05, suelo(i, x, y) * (0.7 + 0.5 * ruido(x * 0.07, y * 0.07, s + 60)));
    L[i] = li; v.R[i] = Math.max(2.5, z[i]) - li;
    if (v.mar > 0 && z[i] < v.mar) v.h[i] = v.mar - Math.max(2.5, z[i]);
  }
  v.abreLibro();
  v.nombraFuentes?.();
  return v;
}

/**
 * Envejece el relieve de partida: unas decenas de pasadas de erosión fluvial implícita
 * (Braun y Willett 2013) mientras la montaña se levanta. Deja valles que se ramifican,
 * como los de verdad, en vez de bultos de ruido. Solo se usa antes del año 0.
 */
function madura(v, z, sube, pasadas, k) {
  const { b, F, orden, padre } = v, A = new Float64Array(NC), dist = new Float64Array(NC);
  for (let p = 0; p < pasadas; p++) {
    for (let i = 0; i < NC; i++) b[i] = z[i];
    v.rellena();
    A.fill(1);
    for (const f of v.fuentes) for (const c of f.celdas) A[c] += f.q / v.lluvia / f.celdas.length * 0.25;
    for (let n = NC - 1; n >= 0; n--) {
      const i = orden[n]; let j = padre[i];
      if (j < 0) continue;
      // la bajada más empinada sobre el relieve rellenado
      const x = i % N, y = (i / N) | 0; let mejor = 0;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const X = x + dx, Y = y + dy; if ((!dx && !dy) || X < 0 || Y < 0 || X >= N || Y >= N) continue;
        const c = Y * N + X, s = (F[i] - F[c]) * (dx && dy ? 0.7071 : 1);
        if (s > mejor && v.rango[c] < n) { mejor = s; j = c; }
      }
      padre[i] = j; dist[i] = (Math.abs(j - i) === 1 || Math.abs(j - i) === N) ? 1 : 1.414;
      A[j] += A[i];
    }
    for (let n = 0; n < NC; n++) {
      const i = orden[n], j = padre[i];
      if (j < 0) continue;
      if (z[i] < v.mar) continue;
      const f = k * Math.sqrt(A[i]) / dist[i], zr = Math.max(z[j], v.mar > 0 ? v.mar : -1e9);
      z[i] += sube[i];
      z[i] = (z[i] + f * zr) / (1 + f);
    }
    // laderas
    const t = z.slice();
    for (let y = 1; y < N - 1; y++) for (let x = 1; x < N - 1; x++) {
      const i = y * N + x; if (z[i] < v.mar) continue;
      z[i] = t[i] + 0.07 * (t[i - 1] + t[i + 1] + t[i - N] + t[i + N] - 4 * t[i]);
    }
    // el corte del bloque no es un acantilado: el borde sigue a su vecino de dentro
    for (let k = 1; k < N - 1; k++) { z[k] = z[k + N]; z[NC - N + k] = Math.min(z[NC - N + k], z[NC - 2 * N + k]); z[k * N] = z[k * N + 1]; z[k * N + N - 1] = z[k * N + N - 2]; }
    z[0] = z[N + 1]; z[N - 1] = z[2 * N - 2]; z[NC - N] = z[NC - 2 * N + 1]; z[NC - 1] = z[NC - N - 2];
  }
}

/** Baja las cumbres a una altura de maqueta sin tocar los fondos de valle. */
function acota(z, suelo, tope) {
  let m = 0; for (let i = 0; i < NC; i++) if (z[i] > m) m = z[i];
  const f = Math.min(1, (tope - suelo) / (m - suelo));
  for (let i = 0; i < NC; i++) if (z[i] > suelo) z[i] = suelo + (z[i] - suelo) * f;
}

export function disco(cx, cy, r) {
  const c = [];
  for (let y = Math.ceil(cy - r); y <= cy + r; y++) for (let x = Math.ceil(cx - r); x <= cx + r; x++) {
    if (x > 0 && y > 0 && x < N - 1 && y < N - 1 && hipot(x - cx, y - cy) <= r) c.push(y * N + x);
  }
  return c;
}
