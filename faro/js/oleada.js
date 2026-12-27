// La oleada: sabe cuándo llega cada cresta a la roca y avisa una sola vez. De ese aviso salen la espuma, el golpe, el tintineo,
// el balanceo de la lámpara, el polvo y la vibración: nadie más decide cuándo hay un golpe.
import { OLAS, RUMBO, radioRoca, altoDe } from './mar.js';
import { SALA } from './sala.js';

const FRENTE = [0, -15], LARGAS = OLAS.slice(0, 5).map(([l, a, d, f]) => { const k = 2 * Math.PI / l; return { x: Math.cos(RUMBO + d) * k, z: Math.sin(RUMBO + d) * k, a, w: Math.sqrt(9.81 * k), f }; });
const DIR = [Math.cos(RUMBO), Math.sin(RUMBO)], LLEGA = DIR[0] * FRENTE[0] + DIR[1] * FRENTE[1];
const SALE = -430, VEL = 15, ALTA = 8.8, EMPINA = 8.4, REPOSO = 2.6, MINIMA = 0.9; // ALTA: lo que levanta la grande al llegar a la roca. EMPINA: lo que sube de más al pisar fondo, a unos 45 m, y pierde al romper
const BRAVA = 0.6; // por debajo de este estado de la mar no hay olas grandes
const lim = (x) => Math.min(1, Math.max(0, x)), paso = (a, b, x) => { const u = lim((x - a) / (b - a)); return u * u * (3 - 2 * u); };

export class Oleada {
  /** primera: segundos hasta que asoma la primera ola grande. */
  constructor({ primera, azar = Math.random } = {}) {
    this.azar = azar; this.sale = primera ?? 50 + 30 * azar(); this.antes = 0; this.cola = []; this.ultimo = -9; this.t = null; this.h1 = this.h0 = 0; this.mar = 1; // de 0, calma, a 1, temporal: lo pone js/temporal.js
    this.visto = null; this.alOir = () => {}; this.alVer = () => {};
  }
  /** Dónde va la ola grande y cuánto levanta en el instante t. A lo lejos es una raya; al pisar fondo se levanta por encima del horizonte, y se derrumba contra la roca. */
  grande(t) {
    const s = SALE + VEL * (t - this.sale), a = s < SALE ? 0 : (ALTA * (0.32 + 0.68 * paso(-400, -60, s)) + EMPINA * paso(-170, -55, s) * (1 - paso(-34, -13, s))) * paso(SALE, SALE + 45, s) * (1 - paso(10, 90, s));
    return { x: DIR[0], z: DIR[1], s, a };
  }
  /** Altura del agua en la cara norte de la roca; la misma suma que hace el sombreador, sin las olas cortas. */
  altura(t) {
    let h = 0; LARGAS.forEach((o, i) => { h += altoDe(i, this.mar) * Math.sin(o.x * FRENTE[0] + o.z * FRENTE[1] - (o.w * t + o.f)); });
    const g = this.grande(t), u = LLEGA - g.s; return h + g.a * (Math.exp(-u * u / (u > 0 ? 150 : 620)) - 0.35 * Math.exp(-((u - 30) ** 2) / 484));
  }
  /** Hace asomar la ola grande ahora mismo. */
  provoca() { if (this.t !== null && this.grande(this.t).a === 0) this.sale = this.t; }
  /** Fuerza un golpe (pruebas). */
  golpe(f, grande = f > 0.85) { this.#avisa((this.t ?? 0) + this.antes, f, grande, Math.min(f / 0.115, 8)); }
  #avisa(t, f, grande, h) {
    const an = -Math.PI / 2 + (this.azar() - 0.5) * (grande ? 0.3 : 0.9), r = radioRoca(an) + 0.5;
    const ev = { t, f, grande, x: Math.cos(an) * r, y: SALA.mar + Math.min(h, 7), z: Math.sin(an) * r }; this.ultimo = t; this.cola.push(ev); this.alOir(ev);
  }
  /** antes: segundos de adelanto con que se avisa al sonido, para que llegue al oído a la vez que la imagen. */
  actualiza(t, antes = 0) {
    const salto = this.t === null || t < this.t || t - this.t > 0.5; this.t = t; this.antes = antes; const ta = t + antes, h = this.altura(ta);
    if (salto) { this.h0 = this.h1 = h; this.ultimo = Math.min(this.ultimo, ta - REPOSO); this.cola.length = 0; if (this.visto && this.visto.t > t) this.visto = null; }
    else {
      const g = this.grande(ta), viene = g.a > 3 && Math.abs(g.s - LLEGA) < 14;
      if (this.h1 > this.h0 && this.h1 >= h && this.h1 > MINIMA && ta - this.ultimo > (viene ? 0.8 : REPOSO)) this.#avisa(ta, viene ? Math.max(0.9, lim(this.h1 * 0.115)) : Math.min(0.8, this.h1 * 0.115), viene, this.h1);
      if (h !== this.h1) { this.h0 = this.h1; this.h1 = h; }
    }
    if (this.mar < BRAVA && t < this.sale && this.sale - t < 1) this.sale = t + 30 + 40 * this.azar(); // en calma, la grande espera
    if (this.grande(t).s > 100) this.sale = t + 100 + 100 * this.azar();
    while (this.cola.length && this.cola[0].t <= t) { this.visto = this.cola.shift(); this.alVer(this.visto); }
  }
  /** 0..1: lo que queda de la última subida de agua por la roca. */
  get subida() { if (!this.visto) return 0; const d = this.t - this.visto.t; return d < 0 ? 0 : this.visto.f * paso(0, 0.35, d) * Math.exp(-Math.max(0, d - 0.35) / 1.3); }
}
