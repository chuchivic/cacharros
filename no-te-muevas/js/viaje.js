// El viaje: cuándo se suelta la Tierra, a qué velocidad pasa y cuánto la frena que te muevas. Sin three ni DOM.
// Avisa con this.al(que, dato): 'segundo', 'arranca', 'pared', 'fuera', 'puerta', 'tunel', 'zona', 'mach', 'oye', 'manana', 'llega'.
import { vel, sitio, FIN, LARGO, SONIDO, PAREDES, PUERTAS, TUNELES, SITIOS, Z, pared, VECINOS, GRANDES, acota, suave } from './ruta.js';

export const MODO = { // ritmo: a qué parte de la velocidad prevista se va estando quieto
  tope: { ritmo: 1, minimo: 0.4, vineta: 0 },
  calma: { ritmo: 0.5, minimo: 0.25, vineta: 1 },
};
export const ESPERA = { minima: 7, quieto: 2.5, tope: 24 }; // segundos: lo que dura la tele, lo que hay que estar quieto y cuándo arranca de todas formas
const DENTRO = [[-9, pared(VECINOS)], [pared(13), pared(GRANDES.at(-1)[0] + GRANDES.at(-1)[1] - 1)], [LARGO + pared(-VECINOS - 1), LARGO + 99]];

export class Viaje {
  constructor() { this.al = () => {}; this.modo = 'tope'; this.reinicia(); }
  reinicia() { this.fase = 'salon'; this.t = 0; this.tau = 0; this.s = 0; this.v = 0; this.r = MODO[this.modo].ritmo; this.quieto = 1; this.calma = 0; this.maxima = 0; this.sordo = false; this.manana = false; this.tunel = null; this.parado = 0; this.dentro = 1; this.iP = this.iA = this.iZ = 0; this.salta = false; this.ultimo = -1; }
  /** Salta la espera del principio. */
  adelanta() { this.salta = true; }
  /** Metros antes de llegar a los que se empieza a abrir una pared: a más velocidad, antes. */
  get abre() { return acota(this.v * 0.35, 0.9, 10); }
  get lugar() { return SITIOS[Math.max(0, this.iZ - 1)][1]; }
  /** De 0 a 1: cuánto se nota la velocidad. */
  get prisa() { return acota(this.v / 347); }

  /** mueve: 0 quieto, 1 moviéndose mucho. */
  actualiza(dt, mueve) {
    this.t += dt; const n = Math.floor(this.t); if (n !== this.ultimo) { this.ultimo = n; this.al('segundo', n); }
    this.quieto += (1 - mueve - this.quieto) * Math.min(1, dt * 5);
    if (this.fase === 'salon') { this.calma = mueve < 0.2 ? this.calma + dt : 0; if (this.salta || this.t > ESPERA.tope || (this.t > ESPERA.minima && this.calma > ESPERA.quieto)) { this.fase = 'anda'; this.al('arranca'); } }
    if (this.fase === 'anda') this.#anda(dt); if (this.fase === 'vuelta') this.parado += dt;
    const d = DENTRO.some(([a, b]) => this.s > a - 1.2 && this.s < b - 0.6) ? 1 : 0; this.dentro += (d - this.dentro) * Math.min(1, dt * (2 + this.v * 0.5));
  }
  #anda(dt) {
    const M = MODO[this.modo], quiere = M.minimo + (M.ritmo - M.minimo) * suave(0.15, 0.9, this.quieto), tope = (0.42 - 0.30 * vel(this.tau) / 347) * dt; // cuanto más deprisa, más despacio cambia
    this.r += acota(quiere - this.r, -tope, tope); this.tau = Math.min(FIN, this.tau + dt * this.r); const s = sitio(this.tau); this.v = vel(this.tau) * this.r; this.s = s; this.maxima = Math.max(this.maxima, this.v);
    while (this.iZ < SITIOS.length && SITIOS[this.iZ][0] <= s) this.al('zona', SITIOS[this.iZ++][1]);
    while (this.iP < PAREDES.length && PAREDES[this.iP] - this.abre - 0.7 < s) { const p = PAREDES[this.iP++]; if (Math.abs(p - LARGO - pared(0)) > 0.1 && p < LARGO) this.al('pared', p); }
    while (this.iA < PUERTAS.length && PUERTAS[this.iA] < s) this.al('puerta', PUERTAS[this.iA++]);
    const tu = TUNELES.find(([a, b]) => s > a && s < b)?.[2] ?? null; if (tu !== this.tunel) { this.tunel = tu; this.al('tunel', tu); }
    if (!this.sordo && this.v > SONIDO) { this.sordo = true; this.al('mach'); } if (this.sordo && this.v < SONIDO - 6) { this.sordo = false; this.al('oye'); }
    if (!this.manana && s > Z.fecha) { this.manana = true; this.al('manana'); }
    if (this.tau >= FIN - 0.02) { this.tau = FIN; this.s = LARGO; this.v = 0; this.fase = 'vuelta'; this.al('llega'); }
  }
}
