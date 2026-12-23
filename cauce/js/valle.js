// Junta las piezas: un paso de años completo, y lo que la mano puede hacer.
import { N, NC, DT_AGUA } from './nucleo.js';
import { creaMundo, disco } from './mundos.js';
import { crece, siembra, pasoPueblo, riadas } from './vida.js';
import { derrumbe, observa } from './sucesos.js';
import { bautiza, rumbo } from './nombres.js';
import { azar } from './azar.js';

/** Un valle listo: con su vegetación, su río corriendo y el libro de cuentas abierto en el año 0. */
export function nuevoValle(tipo, semilla) {
  const v = creaMundo(tipo, semilla);
  v.nombres = bautiza(tipo, semilla);
  v.pasoTierra(0.01); v.anio = 0;
  siembra(v, azar(semilla + 99));
  // Que el río ya corra: se llena el cauce y se deja asentar
  v.arrastre = 0;
  const lluvia = v.lluvia;
  for (const f of v.fuentes) if (f.tipo === 'rio') f.celdas0 = f.celdas;
  ceba(v);
  v.pasoAgua(500);
  v.lluvia = lluvia; v.arrastre = 1;
  v.abreLibro();
  observa(v); v.sucesos.length = 0;
  v.proxima = 8; v.ultPueblo = 0; v.ultObs = 0; v.proxCrecida = 30 + v.rnd() * 40; v.ultDerrumbe = 0;
  return v;
}

/** Reparte por el cauce el agua que llevaría en régimen (Manning/Chézy), para no esperar al frente. */
export function ceba(v) {
  const { Q, F, b, h, esMar } = v;
  for (let i = 0; i < NC; i++) {
    if (esMar[i]) continue;
    const hoyo = F[i] - b[i];
    if (hoyo > 0.05 && Q[i] > 1) { h[i] = Math.max(h[i], hoyo); continue; }
    if (Q[i] < 400) continue;
    const p = v.padre[i]; if (p < 0) continue;
    const s = Math.max(0.004, F[i] - F[p]), q = Q[i] * v.lluvia;
    h[i] = Math.max(h[i], Math.min(1.6, Math.pow(q * q * 0.036 / (9 * s), 1 / 3)));
  }
}

/** Pasan `dt` años. */
export function pasaTierra(v, dt) {
  v.pasoTierra(dt);
  crece(v, dt);
  if (v.anio - v.ultPueblo >= 2) { pasoPueblo(v, v.anio - v.ultPueblo); v.ultPueblo = v.anio; }
  // Las laderas pasadas de rosca se vienen abajo de golpe
  if (v.rnd() < 0.05 * dt) {
    const d = derrumbe(v);
    if (d) {
      v.ultimoDerrumbe = { ...d, anio: v.anio };
      if (d.tapa) v.avisa('derrumbe', `La ladera ${rumbo(d.ox, d.oy)} se ha venido abajo y ha taponado el ${v.nombres.rio}. A ver cuánto aguanta.`, d.x, d.y, 2);
      else if (d.vol > 220 && v.anio - v.ultDerrumbe > 90) { v.ultDerrumbe = v.anio; v.avisa('derrumbe', `Se ha desprendido media ladera ${rumbo(d.ox, d.oy)}. El ruido se ha oído en todo el valle.`, d.x, d.y); }
    }
  }
  // Las crecidas grandes llegan sin avisar, una o dos por siglo
  if (v.anio > v.proxCrecida) { v.crecida = 9; v.proxCrecida = v.anio + 25 + v.rnd() * 110; }
  if (v.anio - v.ultObs >= 3) { observa(v); v.ultObs = v.anio; }
}

/** Corren `n` pasos de agua. */
export function correAgua(v, n) {
  v.pasoAgua(n);
  v.reloj += n * DT_AGUA;
  if (v.crecida > 0) v.crecida -= n * DT_AGUA;
  riadas(v);
}

// ---------- La mano ----------

export const mano = {
  /** Levanta (alto>0) o hunde (alto<0) la roca entera, con sus estratos. */
  relieve(v, { x, y, r, alto }) {
    const { R, O, h, b, L } = v; let suma = 0;
    pinta(x, y, r, (i, p) => {
      let d = alto * p;
      if (R[i] + d < 1.5) d = Math.min(0, 1.5 - R[i]);
      if (b[i] + d > 125) d = Math.max(0, 125 - b[i]);
      R[i] += d; O[i] += d; b[i] += d; suma += d; v.Z0[i] += d;
    });
    v.libro.tierraMano += suma; v.sucio = 1;
  },
  roca(v, { x, y, r }) {
    const { R, L, D, O } = v;
    pinta(x, y, r, (i, p) => {
      D[i] = Math.min(1, D[i] + p * 0.5);
      // la roca aflora: la tierra de encima se queda, pero se levanta un poco
      const d = p * 0.12; if (v.b[i] < 120) { R[i] += d; O[i] += d; v.b[i] += d; v.libro.tierraMano += d; }
      v.T[i] *= 1 - p; v.V[i] *= 1 - p * 0.7;
    });
    v.sucio = 1;
  },
  tala(v, { x, y, r }) { let n = 0; pinta(x, y, r, (i, p) => { n += v.T[i] * p; v.herida[i] = Math.min(1, v.herida[i] + v.T[i] * p * 2); v.T[i] *= 1 - p; v.V[i] *= 1 - 0.85 * p; }); return n; },
  planta(v, { x, y, r }) { pinta(x, y, r, (i, p) => { if (v.h[i] < 0.1 && v.b[i] < v.cotaNieve && !v.P[i]) { v.T[i] = Math.min(1, v.T[i] + p * 0.4); v.V[i] = Math.min(1, v.V[i] + p * 0.5); } }); },
  manantial(v, { x, y }) {
    const k = v.fuentes.findIndex((f) => f.tipo === 'manantial' && Math.hypot(f.x - x, f.y - y) < 7);
    if (k >= 0) { v.fuentes.splice(k, 1); v.sucio = 1; return 'cerrado'; }
    v.fuentes.push({ x: Math.round(x), y: Math.round(y), q: 1.8, dx: 0, dy: 0, celdas: disco(x, y, 1.6), tipo: 'manantial' });
    v.sucio = 1; return 'abierto';
  },
  /** Muro de punta a punta. La cota la ponen los apoyos: la del más bajo. */
  presa(v, { x0, y0, x1, y1 }) {
    const { R, L, P, b } = v, largo = Math.hypot(x1 - x0, y1 - y0);
    if (largo < 3) return null;
    const cota = (x, y) => b[vec(x, y)] - P[vec(x, y)];
    let fondo = 1e9; const n = Math.ceil(largo * 2);
    for (let k = 0; k <= n; k++) fondo = Math.min(fondo, cota(x0 + (x1 - x0) * k / n, y0 + (y1 - y0) * k / n));
    const corona = Math.min(fondo + 16, Math.max(fondo + 4.5, Math.min(cota(x0, y0), cota(x1, y1)) + 0.3));
    const celdas = [], nx = (x1 - x0) / largo, ny = (y1 - y0) / largo;
    for (let y = Math.max(1, Math.min(y0, y1) - 3 | 0); y <= Math.min(N - 2, Math.max(y0, y1) + 3); y++) for (let x = Math.max(1, Math.min(x0, x1) - 3 | 0); x <= Math.min(N - 2, Math.max(x0, x1) + 3); x++) {
      const al = (x - x0) * nx + (y - y0) * ny, la = Math.abs((x - x0) * ny - (y - y0) * nx);
      if (al < -0.5 || al > largo + 0.5 || la > 1.05) continue;
      const i = y * N + x, p = corona - (R[i] + L[i]);
      if (p > P[i]) { b[i] += p - P[i]; P[i] = p; celdas.push(i); v.T[i] = 0; v.V[i] = 0; }
    }
    if (!celdas.length) return null;
    const presa = { id: ++v.numPresas, x0, y0, x1, y1, corona, fondo, celdas, entera: 1 };
    v.presas.push(presa); v.sucio = 1;
    return presa;
  },
  /** Revienta la presa más cercana: se va el tercio central y el resto queda de recuerdo. */
  revienta(v, { x, y }) {
    let m = null, dm = 14;
    for (const p of v.presas) if (p.entera) {
      const L2 = (p.x1 - p.x0) ** 2 + (p.y1 - p.y0) ** 2;
      const t = Math.max(0, Math.min(1, ((x - p.x0) * (p.x1 - p.x0) + (y - p.y0) * (p.y1 - p.y0)) / L2));
      const d = Math.hypot(p.x0 + (p.x1 - p.x0) * t - x, p.y0 + (p.y1 - p.y0) * t - y);
      if (d < dm) { dm = d; m = p; }
    }
    if (!m) return null;
    let cx = 0, cy = 0, cn = 1e9;
    for (const i of m.celdas) { const s = v.R[i] + v.L[i]; if (s < cn) { cn = s; cx = i % N; cy = (i / N) | 0; } }
    const ancho = Math.max(3.5, Math.hypot(m.x1 - m.x0, m.y1 - m.y0) * 0.28);
    for (const i of m.celdas) {
      const d = Math.hypot(i % N - cx, ((i / N) | 0) - cy);
      const queda = d < ancho ? 0 : v.P[i] * Math.min(1, 0.55 + 0.45 * ((i * 7919) % 97) / 97);
      v.b[i] -= v.P[i] - queda; v.P[i] = queda;
    }
    m.entera = 0; v.sucio = 1;
    return { x: cx, y: cy };
  },
  clima(v, { clima }) { v.clima = clima; v.climaDesde = v.reloj; v.sucio = 1; },
};

const vec = (x, y) => Math.min(N - 2, Math.max(1, Math.round(y))) * N + Math.min(N - 2, Math.max(1, Math.round(x)));
function pinta(x, y, r, f) {
  for (let yy = Math.max(0, Math.floor(y - r)); yy <= Math.min(N - 1, y + r); yy++) for (let xx = Math.max(0, Math.floor(x - r)); xx <= Math.min(N - 1, x + r); xx++) {
    const d = ((xx - x) ** 2 + (yy - y) ** 2) / (r * r);
    if (d < 1) f(yy * N + xx, (1 - d) * (1 - d));
  }
}
