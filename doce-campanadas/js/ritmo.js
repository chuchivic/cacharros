// La partitura: a qué hora pasa cada cosa. Sin three ni DOM.
// Hay dos relojes: `t`, segundos de verdad desde que se empieza, y `u`, segundos de vuelo «a tope». En calma, `u` va a la mitad.
export const acota = (x, a, b) => Math.min(b, Math.max(a, x)), suave = (a, b, x) => { const t = acota((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export const azar = (i) => { let x = Math.imul(i ^ 0x9e3779b9, 0x85ebca6b); x ^= x >>> 13; x = Math.imul(x, 0xc2b2ae35); return ((x ^ (x >>> 16)) >>> 0) / 4294967296; };

export const CAMPANADAS = 12, CADA = 2, PRIMERA = 1.3;           // la música va a 120: cuatro golpes por campanada
export const toque = (k) => PRIMERA + (k - 1) * CADA;             // u de la campanada k (1..12)
export const SUBIDA = toque(12), REVIENTA = SUBIDA + 6, CAIDA = 15.3, LLEGA = REVIENTA + CAIDA, BRINDIS = 6.42;
export const GUION = { cuartos: [1.8, 2.9, 4.0, 5.1], mecha: 3.4, sale: 9 }; // t: la mecha se enciende en mitad de los cuartos
export const MODO = { tope: { ritmo: 1, viñeta: 0 }, calma: { ritmo: 0.5, viñeta: 1 } };

/** Segundos que faltan (negativo) o han pasado desde las doce en punto, que son en la primera campanada. */
export const reloj = (t, modo) => t - GUION.sale - PRIMERA / MODO[modo].ritmo;

// ---- velocidad hacia delante, m/s: con qué se llega a cada campanada, hasta dónde empuja y en qué se queda ----
const SIERRA = [[7, 15, 13], [13, 21, 19], [19, 27, 24], [24, 31, 28], [28, 34, 31], [31, 35, 21], [21, 30, 27], [27, 36, 33], [33, 41, 38], [38, 46, 42], [42, 49, 41]];
const SOBRA = 9, AVANZA = 7.5; // lo que queda al subir, y al caer
export function adelante(u) {
  if (u <= 0) return 0; if (u < PRIMERA) return SIERRA[0][0] * suave(0, PRIMERA, u);
  if (u < SUBIDA) { const k = Math.floor((u - PRIMERA) / CADA), e = u - PRIMERA - k * CADA, [a, b, c] = SIERRA[k], m = k === 5 ? 0.6 : 1; return e < m ? a + (b - a) * suave(0, m, e) : b + (c - b) * suave(m, CADA, e); }
  if (u < REVIENTA) return SIERRA[10][2] + (SOBRA - SIERRA[10][2]) * suave(SUBIDA, SUBIDA + 4.2, u);
  const c = u - REVIENTA; return SOBRA * (1 - suave(0, 3.5, c)) + AVANZA * suave(1, 6, c) * (1 - suave(8.5, 13.6, c));
}
// ---- velocidad hacia arriba en la subida y en la caída (antes, la altura va por puntos: js/pista.js) ----
export const TREPA = 32, BAJA = { a: 1.5, b: 6, c: 8.2, d: CAIDA };
export const arriba = (u) => (u < SUBIDA ? 0 : u < REVIENTA ? TREPA * suave(SUBIDA, SUBIDA + 3.2, u) * (1 - suave(SUBIDA + 3.2, REVIENTA, u)) : 0);
export const hunde = (c) => suave(BAJA.a, BAJA.b, c) * (1 - suave(BAJA.c, BAJA.d, c)); // forma de la caída, de 0 a 1
