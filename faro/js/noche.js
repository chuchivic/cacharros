// La noche. En media hora, el resto de luz que queda fuera se apaga hasta que sólo alumbran el quinqué y el haz del faro.
// Sólo toca los tres colores de los que sale toda la claridad de fuera (y la que entra por las ventanas). El haz, los rayos y la llama tienen luz propia y siguen igual.
import { U } from './mundo.js';

export const DURA = 1800, QUEDA = 0.013; // segundos; la parte de la claridad que queda al final: lo justo para adivinar el horizonte
const P = 0.3, FIN = Math.pow(QUEDA, P);
/** Claridad de fuera, de 1 a QUEDA, a los s segundos. No va en línea recta sino como la nota el ojo: así cae al mismo ritmo de principio a fin. */
export const claridad = (s) => Math.pow(1 - (1 - FIN) * Math.min(1, Math.max(0, s / DURA)), 1 / P);

export class Noche {
  /** desde: minutos de anochecer que ya han pasado al entrar (?noche=20). */
  constructor({ desde = 0 } = {}) { this.desde = desde * 60; this.t0 = null; this.k = 1; this.base = [U.uHorizonte, U.uClaro, U.uCenit].map((u) => [u.value, u.value.clone()]); }
  /** Se entra: empieza a caer. Sin nadie dentro (null), vuelve al principio. */
  sesion(t) { this.t0 = t; }
  /** Después de Temporal.actualiza, que pone el destello de este fotograma. */
  actualiza(t) {
    const k = this.k = claridad(this.desde + (this.t0 === null ? 0 : Math.max(0, t - this.t0))); for (const [c, b] of this.base) c.copy(b).multiplyScalar(k); U.uNoche.value.set((1 - k) / (1 - QUEDA), (1 - k) / k); // x: 0 al entrar, 1 de noche cerrada; y: la luz perdida, en veces la que queda
    if (U.uDestello.value > 0) { U.uDestello.value /= k; U.uRayo.value.z /= k; U.uDestV.value.divideScalar(k); } // los sombreadores multiplican por la claridad: así un relámpago alumbra de noche lo mismo que al principio
  }
  /** Lo que entra por la ventana norte cuando pasa el haz (f: de 0 a 1): también es luz del faro, y no baja. */
  ventana(f) { U.uVentN.value = 1 + 0.45 * f / this.k; }
}
