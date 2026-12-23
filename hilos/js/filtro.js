// Quita el temblor sin añadir retraso: Kalman de velocidad constante cuya agilidad se adapta.
// Quieto filtra mucho; en cuanto el movimiento va en serio, casi nada. Viene de Hueco, aquí con las unidades de cada señal.
import { clamp } from './util.js';
export class Eje {
  // ruido: temblor típico de la medida. calma/brio: aceleración supuesta en reposo y en marcha. v0: velocidad a partir de la cual es un gesto
  constructor({ ruido, calma, brio, v0 }) { Object.assign(this, { r0: ruido, calma, brio, v0 }); this.olvida(); }
  olvida() { this.t = null; this.x = 0; this.v = 0; this.a = this.b = this.c = 0; this.act = 0; this.z1 = this.z2 = null; this.r = this.rm = this.r0; }
  mide(z, t, fe = 1) {      // fe: confianza 0..1 en esta medida
    // temblor real de esta cámara con esta luz: la segunda diferencia borra el movimiento y deja el ruido
    if (this.z2 !== null) { const e = Math.min(this.r0 * 12, Math.abs(z - 2 * this.z1 + this.z2) / 1.96); this.rm += (e - this.rm) * (e < this.rm ? .12 : .03); this.r = clamp(1.4 * this.rm, this.r0, this.r0 * 6); }
    this.z2 = this.z1; this.z1 = z;
    if (this.t === null) { this.t = t; this.x = z; this.v = 0; this.a = this.r ** 2; this.b = 0; this.c = (this.v0 * 4) ** 2; return; }
    const dt = clamp((t - this.t) / 1000, .001, .25); this.t = t; const R = this.r / clamp(fe, .05, 1);
    const xp = this.x + this.v * dt, inn = z - xp;      // ¿las sorpresas van todas hacia el mismo lado? El ruido se anula solo; un gesto, no
    this.act += (inn / R - this.act) * (1 - Math.exp(-dt / .06));
    const m = Math.min(1, clamp((Math.abs(this.act) - 1) / 1.2) + clamp((Math.abs(this.v) / this.v0 - 1) / 4) + clamp((Math.abs(inn) / R - 3) / 3)), q = (this.calma + (this.brio - this.calma) * m) ** 2;
    const a = this.a + 2 * dt * this.b + dt * dt * this.c + q * dt ** 4 / 4, b = this.b + dt * this.c + q * dt ** 3 / 2, c = this.c + q * dt * dt, s = a + R * R, k1 = a / s, k2 = b / s;
    this.x = xp + k1 * inn; this.v += k2 * inn; this.a = (1 - k1) * a; this.b = (1 - k1) * b; this.c = c - k2 * b; this.m = m;
  }
  // valor dentro de h segundos. Despacio no se adelanta: adelantar ruido es temblar
  lee(h) { return this.x + this.v * h * clamp((Math.abs(this.v) / this.v0 - .5) / 1.5); }
}
