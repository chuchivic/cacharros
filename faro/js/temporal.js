// El tiempo que hace: el temporal y sus calmas, rachas de viento, lluvia y relámpagos. Como la oleada con los golpes, es quien decide cuándo cae un rayo y
// cuándo llega su trueno; el sonido, el cielo, los vidrios y la vibración sólo lo siguen.
import { U } from './mundo.js';

export const SONIDO = 0.343; // km por segundo
const PASO = 80; // segundos que tarda en amainar o en arreciar
const lim = (x) => Math.min(1, Math.max(0, x));

/** Fuerza de un trueno (0 a 1) según lo lejos que cayó el rayo, en km. */
export const fuerzaDe = (d) => Math.min(1, Math.pow(0.8 / Math.max(d, 0.1), 0.62));

export class Temporal {
  /** primero: segundos hasta el primer relámpago. calma: segundos hasta que empieza a amainar por primera vez. */
  constructor({ primero, calma, azar = Math.random } = {}) {
    this.k = 1; this.va = 1; this.paso = PASO; this.gira = calma ?? 270 + 150 * azar(); this.clima = 1; this.mar = 1; this.moja = 1; // clima: 1 temporal, 0 calma. mar: lo mismo, con el retraso del agua. moja: lo mojados que siguen los vidrios
    this.azar = azar; this.sig = primero ?? 25 + 20 * azar(); this.t = null; this.lluvia = 1; this.racha = 0.4; this.meta = 0.4; this.cambia = 0; this.rapidez = 1; this.rayos = []; this.luz = 0; this.ojo = 1; this.trueno = null; // ojo: cuánto deslumbra dentro un relámpago; a oscuras, más
    this.alCaer = () => {}; this.alOir = () => {}; this.alLlegar = () => {};
  }
  /** Un relámpago ahora mismo. d: distancia en km; az: rumbo desde el norte hacia el este (rad). */
  relampago({ d, az } = {}) {
    const z = this.azar; d ??= 0.8 + 7.2 * Math.pow(z(), 1.4); az ??= z() < 0.62 ? 0.12 + (z() + z() - 1) * 0.75 : z() * 2 * Math.PI;
    // de uno a tres destellos y nunca más de tres por segundo: así no molesta a quien es sensible a los parpadeos
    const f = fuerzaDe(d), n = 1 + Math.floor(z() * 2.99), trazos = []; let q = 0; for (let i = 0; i < n; i++) { trazos.push([q, (i ? 0.55 + 0.45 * z() : 0.8 + 0.2 * z()), 0.07 + 0.11 * z()]); q += 0.17 + 0.2 * z(); }
    const r = { t: this.t ?? 0, d, az, f, trazos, semilla: z(), seVe: z() < 0.72, x: Math.sin(az), z: -Math.cos(az), alto: Math.min(0.95, Math.max(0.12, Math.atan(1.15 / d))), dura: 4 + 1.1 * Math.min(d, 6) + 2 * z(), fuerza: 0.8 + 1.7 * f, pedido: false };
    r.llega = r.t + d / SONIDO; this.rayos.push(r); this.alCaer(r); return r;
  }
  /** Cambia de temporal a calma o al revés sin esperar (tecla C). paso: segundos que tarda. */
  alterna(paso = 14) { this.va = this.va ? 0 : 1; this.paso = paso; this.gira = (this.t ?? 0) + paso + this.#dura(); }
  #dura() { return this.va ? 260 + 260 * this.azar() : 200 + 200 * this.azar(); }
  #cambia(t, dt) { // amaina y arrecia despacio: más de un minuto cada vez, y el mar todavía más tarde que el viento
    if (t >= this.gira) { this.va = this.va ? 0 : 1; this.paso = PASO * (0.85 + 0.5 * this.azar()); this.gira = t + this.paso + this.#dura(); }
    const d = this.va - this.k; if (d) this.k += Math.sign(d) * Math.min(Math.abs(d), dt / this.paso); const c = this.clima = this.k * this.k * (3 - 2 * this.k);
    this.mar += (c - this.mar) * (1 - Math.exp(-dt / (this.paso * 0.3))); this.lluvia = 0.05 + 0.95 * Math.pow(c, 1.3); this.moja += (Math.max(0.5, this.lluvia) - this.moja) * (1 - Math.exp(-dt / (this.lluvia > this.moja ? 6 : 60)));
  }
  /** antes: adelanto con que se pide el trueno al sonido. */
  actualiza(t, antes, dt) {
    const z = this.azar; if (this.t !== null && (t < this.t || t - this.t > 0.5)) { this.rayos.length = 0; this.trueno = null; this.cambia = t; if (this.sig < t) this.sig = t + 20; } this.t = t; this.#cambia(t, dt); const c = this.clima;
    if (t >= this.cambia) { const v = z(); this.meta = v * v * 0.35 + v * 0.65; this.rapidez = 1 / (0.35 + 0.9 * z()); this.cambia = t + 1.4 + 3 * z(); } // la racha entra deprisa o despacio, nunca igual
    this.racha += (this.meta * (0.2 + 0.8 * c) - this.racha) * (1 - Math.exp(-dt * this.rapidez));
    if (t >= this.sig) { if (c < 0.4) this.sig = t + 15 + 20 * z(); else { this.relampago(c < 0.9 ? { d: 0.8 + 7.2 * Math.pow(z(), 1.4 * c) } : {}); this.sig = t + (z() < 0.2 ? 5 + 6 * z() : 24 + 48 * z()) / c; } } // al amainar se alejan, y en calma no hay
    let luz = 0, gana = null, pico = 0;
    for (const r of this.rayos) {
      const d = t - r.t; let e = 0, linea = 0; for (const [q, a, tau] of r.trazos) if (d >= q) { const s = d - q, v = a * Math.min(1, s / 0.02) * Math.exp(-Math.max(0, s - 0.03) / tau); e += v; linea = Math.max(linea, a * Math.exp(-s / 0.06)); }
      if (e * r.fuerza > pico) { pico = e * r.fuerza; gana = r; r.linea = linea; } luz += e * r.fuerza;
      if (!r.pedido && r.llega - t <= antes) { r.pedido = true; this.alOir(r); } if (!r.sono && t >= r.llega) { r.sono = true; if (!this.trueno || r.f * Math.exp(-(t - r.llega)) >= this.trueno.f * Math.exp(-(t - this.trueno.llega) / 2)) this.trueno = r; this.alLlegar(r); }
    }
    while (this.rayos.length && t > this.rayos[0].llega + this.rayos[0].dura && t > this.rayos[0].t + 3) this.rayos.shift();
    this.luz = luz = luz < 0.004 ? 0 : Math.min(luz, 3); U.uDestello.value = luz;
    if (gana && luz) { const c = Math.max(0, -gana.z); U.uRayo.value.set(gana.x, gana.z, luz, gana.seVe ? gana.linea : 0); U.uRayoF.value.set(gana.alto, 0.0016 + 0.0036 * gana.f, 0.1 + 0.8 * gana.semilla); const s = luz * 0.62 * this.ojo; U.uDestV.value.set(s * (0.25 + 1.1 * c), s * (0.3 + 1.0 * (1 - c)), s * lim((c - 0.25) * 2)); } else U.uDestV.value.set(0, 0, 0);
    U.uLluvia.value = this.lluvia; U.uMoja.value = this.moja; U.uBruma.value = 0.0052 - 0.0012 * (1 - c);
  }
}
