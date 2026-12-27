// El viaje: en qué momento está la tarde, a qué velocidad se baja y por dónde. Sin three ni DOM.
// Avisa de lo que pasa con this.al(que, datos): 'segundo', 'tres', 'inclina', 'ventana', 'rueda', 'borde', 'junta', 'arco',
// 'papeles', 'gondola', 'salto', 'aterriza', 'tunel', 'agua', 'flota'.
import { superficie, punto, seccionD, acota, suave, OFICINA, SALTOS, AGUA, TUNEL, ARCOS, MONTONES, GONDOLAS, PISTA, G_AIRE } from './pista.js';

export const MODO = { // roza: rozamiento del aire, que fija la velocidad máxima
  gas: { roza: 0.00092, tope: 88, viñeta: 0 },
  calma: { roza: 0.0029, tope: 48, viñeta: 1 },
};
export const JUNTA = 3.6, GUION = { tres: 9, inclina: 11.5, dura: 5.5, ventana: 14.5, abre: 2.4 }; // m entre juntas del cristal; segundos del principio
const G = 9.8, ORILLA = 9.6;

export class Viaje {
  constructor() { this.al = () => {}; this.modo = 'gas'; this.reinicia(); }
  reinicia() {
    this.fase = 'oficina'; this.t = 0; this.s = 0; this.v = 0; this.x = 0; this.vx = 0; this.inclina = 0; this.abre = 0; this.freno = 0; this.planea = 0; this.flota = 0; this.maxima = 0; this.enAire = false; this.enTunel = false;
    this.hechos = new Set(); this.iA = this.iM = this.iG = 0; this.golpeado = new Set(); this.rodando = 0; this.p = superficie(0, 0);
  }
  una(k, fn) { if (!this.hechos.has(k)) { this.hechos.add(k); fn(); } }
  /** Salta la espera hasta las tres. */
  adelanta() { if (this.fase === 'oficina' && this.t < GUION.tres - 0.6) this.t = GUION.tres - 0.6; }
  /** Segundos del reloj de la pared, contados desde las 15:00:00. */
  get reloj() { return this.t - GUION.tres; }

  /** m: { gira: -1..1, freno: 0..1, frenoLado: -1..1, brazos: 0..1 } */
  actualiza(dt, m) {
    this.t += dt; const n = Math.floor(this.reloj); if (n !== this.ultimo) { this.ultimo = n; if (this.fase === 'oficina') this.al('segundo', n); }
    if (this.fase === 'oficina') this.#oficina(); if (this.fase === 'rueda') for (let h = dt; h > 1e-6; h -= 1 / 120) this.#rueda(Math.min(h, 1 / 120), m); if (this.fase === 'flota') this.flota += dt;
    superficie(this.s, this.x, this.p); return this.p;
  }
  #oficina() {
    const t = this.t; if (t >= GUION.tres) this.una('tres', () => this.al('tres'));
    if (t >= GUION.inclina) this.una('inclina', () => this.al('inclina')); this.inclina = suave(GUION.inclina, GUION.inclina + GUION.dura, t);
    if (t >= GUION.ventana) this.una('ventana', () => this.al('ventana')); this.abre = suave(GUION.ventana, GUION.ventana + GUION.abre, t);
    if (t >= GUION.inclina + GUION.dura) { this.fase = 'rueda'; this.v = 0.05; this.al('rueda'); }
  }
  #rueda(h, m) {
    const M = MODO[this.modo], p = punto(this.s, this.p), s0 = this.s; this.rodando += h;
    const aire = p.tipo === 'aire', agua = p.tipo === 'agua';
    if (aire !== this.enAire) { this.enAire = aire; if (aire) this.al('salto', this.v); else if (!agua) this.al('aterriza', this.v); }
    if (agua) this.una('agua', () => this.al('agua', this.v)); const tun = this.s > TUNEL.s0 && this.s < TUNEL.s1; if (tun !== this.enTunel) { this.enTunel = tun; this.al('tunel', tun); }

    // ---- hacia delante ----
    this.freno += ((aire || agua || s0 < 45 ? 0 : m.freno) - this.freno) * Math.min(1, h * 9); this.planea += ((aire ? m.brazos : 0) - this.planea) * Math.min(1, h * 3);
    let a = aire ? G_AIRE * Math.sin(p.a) * (this.modo === 'calma' ? 0.35 : 1) : G * Math.sin(p.a) - 0.12;
    if (!aire) a -= M.roza * this.v * this.v; if (agua) a = -0.52 * this.v - 0.35; a -= this.freno * 11 * suave(9, 20, this.v);
    const minima = agua || s0 < 45 ? 0 : 17; if (this.v < minima) a = Math.max(a, 4); // nadie se queda parado en el trampolín
    this.v = Math.max(agua ? 0 : 0.05, Math.min(this.v + a * h, aire ? 95 : Math.max(M.tope, this.v - 6 * h))); this.maxima = Math.max(this.maxima, this.v);
    this.s = Math.min(this.s + this.v * (1 - 0.42 * this.planea) * h, PISTA.largo - 1);

    // ---- a los lados ----
    const suelto = suave(20, 60, this.s), quiere = m.gira * (aire ? 9 : 15) * suave(4, 30, this.v) * suelto;
    let ax = (quiere - this.vx) * (aire ? 1.4 : 2.6) + (m.frenoLado ?? 0) * this.freno * 14; if (!aire && !agua) ax -= seccionD(this.x) * 7;
    const lim = ORILLA - (ORILLA - 3.9) * suave(TUNEL.s0 - 150, TUNEL.s0 - 25, this.s) * (1 - suave(TUNEL.s1, TUNEL.s1 + 40, this.s)); // el edificio lleva a la puerta
    const pasa = Math.abs(this.x) - (lim - 1.2); if (pasa > 0) ax = Math.min(ax * Math.sign(this.x), 0) * Math.sign(this.x) - Math.sign(this.x) * pasa * 26 - this.vx * 5; // borde blando: aparta, no golpea
    if (agua) { ax = -this.vx * 1.5; } ax = acota(ax, -34, 34); this.vx += ax * h; this.x += this.vx * h;

    // ---- lo que se cruza ----
    if (!aire && !agua) { const j0 = Math.floor(s0 / JUNTA), j1 = Math.floor(this.s / JUNTA); if (j1 > j0 && this.s > OFICINA.hasta) this.al('junta', this.v); }
    if (this.s > OFICINA.hasta + 2) this.una('borde', () => this.al('borde'));
    while (this.iA < ARCOS.length && ARCOS[this.iA] < this.s) this.al('arco', ARCOS[this.iA++]);
    while (this.iM < MONTONES.length && MONTONES[this.iM].s < this.s + 0.6) { const k = this.iM++, q = MONTONES[k]; if (Math.abs(q.x - this.x) < 1.5) { this.golpeado.add(k); this.al('papeles', { k, ...q }); } }
    while (this.iG < GONDOLAS.length && GONDOLAS[this.iG].s < this.s + 0.6) { const q = GONDOLAS[this.iG++]; if (Math.abs(q.x - this.x) < 2.1) { this.v *= 0.72; this.al('gondola', q); } }
    if (agua && this.v < 0.25) { this.fase = 'flota'; this.v = 0; this.al('flota'); }
  }
  /** De 0 a 1: cuánto se nota la velocidad. */
  get prisa() { return acota(this.v / 80, 0, 1.1); }
}
export { SALTOS, AGUA };
