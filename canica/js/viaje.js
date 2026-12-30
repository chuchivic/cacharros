// El viaje: el gato, el empujón, cómo rueda la canica y con qué choca. Sin three ni DOM.
// Avisa con this.al(que, dato): 'gato', 'toque', 'zarpa', 'zona', 'nota', 'suelta', 'junta', 'entra', 'traga', 'salta', 'cae', 'sofa', 'llega', 'una', 'ojos'.
import { G, BRAZO, META, LUGARES, LAMINAS, CANICAS, punto, pieza, empuje, llegando, en, acota } from './ruta.js';

export const MODO = { tope: { ritmo: 1, cuerpo: 6.2, vineta: 0.35 }, calma: { ritmo: 0.55, cuerpo: 6.2, vineta: 1 } }; // con calma pasa todo igual, a la mitad de velocidad y con la tercera parte de fuerza
export const GUION = { mira: 1.6, alza: 3.0, toque: 4.1, otro: 5.3, zarpa: 7.6 }; // segundos: cuándo te mira el gato, cuándo te toca y cuándo te tira
export const FINAL = { ojos: 3.2, listo: 5.5 }; // segundos desde que se para
const LIM = 0.56, JUNTA = 24; // hasta dónde se sube por el canal; metros entre tramos

export class Viaje {
  constructor() { this.al = () => {}; this.modo = 'tope'; this.reinicia(); }
  reinicia() {
    this.fase = 'espera'; this.t = 0; this.s = META.sale; this.v = 0; this.psi = 0; this.w = 0; this.toque = 0; this.parado = 0; this.lado = 0; this.lugar = LUGARES[0][1]; this.iL = 1; this.iN = this.iC = 0; this.hechos = new Set(); this.sueltas = []; this.rueda = 0; this.golpe = this.zarpazo = 0; this.p = punto(this.s); this.tipo = 'madera'; this.maxima = 0; this.fuerza = 0;
  }
  una(k, d) { if (!this.hechos.has(k)) { this.hechos.add(k); this.al(k, d); } }
  adelanta() { if (this.fase === 'espera' && this.t < GUION.zarpa - 1.2) { this.t = GUION.zarpa - 1.2; } }
  get listo() { return this.fase === 'fin' && this.parado > FINAL.listo; }
  /** De 0 a 1: cuánto se nota la velocidad. */
  get prisa() { return acota(this.v / 40); }
  /** Cuánto se ha recorrido, de 0 a 1. */
  get parte() { return acota((this.s - META.sale) / (META.llega - META.sale)); }

  /** quiere: hacia dónde te echas, de -1 (izquierda) a 1 (derecha). */
  actualiza(dt, quiere = 0) {
    const M = MODO[this.modo]; this.lado = quiere;
    if (this.fase === 'espera') { this.t += dt; this.#espera(); }
    else if (this.fase === 'rueda') for (let q = dt * M.ritmo; q > 1e-6 && this.fase === 'rueda'; q -= 1 / 120) this.#rueda(Math.min(q, 1 / 120), quiere, M);
    else { this.parado += dt; if (this.parado > FINAL.ojos) this.una('ojos'); this.w += (-this.psi * 7 - this.w * 4.2) * dt; this.psi += this.w * dt; }
    return punto(this.s, this.psi, this.p);
  }
  #espera() {
    const t = this.t; if (t > GUION.mira) this.una('gato'); for (const [k, a] of [['toque', GUION.toque], ['toque2', GUION.otro]]) if (t > a) this.una(k);
    const mece = (a) => (t > a ? (1 - Math.exp(-(t - a) * 9)) * Math.exp(-(t - a) * 2.6) * Math.sin((t - a) * 5) : 0); this.psi = 0.045 * (mece(GUION.toque) + 1.4 * mece(GUION.otro)); // se mece en el canal
    if (t > GUION.zarpa) { this.fase = 'rueda'; this.v = 0.3; this.zarpazo = 3.4; this.golpe = 0.10; this.al('zarpa'); }
  }
  #rueda(h, quiere, M) {
    const s0 = this.s, q = pieza(s0), aire = q.tipo === 'aire', embudo = q.tipo === 'embudo' || q.tipo === 'cano', suelo = q.tipo === 'alfombra';
    if (q.tipo !== this.tipo) { if (aire) this.al('salta', this.v); else if (q.tipo === 'embudo') this.al('entra', this.v); else if (q.tipo === 'cano') this.al('traga', this.v); else if (this.tipo === 'aire') { this.al('cae', this.v); this.golpe += 0.1 * Math.sign(this.psi || 1); } this.tipo = q.tipo; }
    // hacia los lados: un péndulo dentro del canal, que en las curvas se va hacia fuera
    const ah = this.v * this.v * en('kh', s0), av = this.v * this.v * en('kv', s0), sn = Math.sin(this.psi), cs = Math.cos(this.psi); this.fuerza = ah;
    if (aire || embudo || suelo) { const c = suelo ? quiere * 0.12 : embudo ? quiere * 0.10 * (q.tipo === 'cano' ? 0 : acota((q.s1 - 30 - s0) / 30)) : 0; this.w += ((c - this.psi) * 4 - this.w * 3.6) * h; }
    else { let a = (-(G + av) * sn - ah * cs + quiere * M.cuerpo * cs) / BRAZO - this.w * 0.85; const th = this.psi - en('ladeo', s0), pasa = Math.abs(th) - (LIM - 0.1); if (pasa > 0) a -= Math.sign(th) * pasa * 90 + (Math.sign(th) === Math.sign(this.w) ? this.w * 6 : 0); this.w += a * h; } // el borde aparta, no golpea
    { const k = this.golpe * Math.min(1, 7 * h); this.w += k; this.golpe -= k; } // los golpes, repartidos en un par de décimas
    this.psi = acota(this.psi + this.w * h, -1.05, 1.05);
    // hacia delante
    { const k = this.zarpazo * Math.min(1, 5 * h); this.v += k; this.zarpazo -= k; }
    let a = empuje(s0, this.v); if (!aire && !embudo) a -= acota(G * BRAZO * sn * this.w / Math.max(6, this.v), -3, 3); this.v = acota(this.v + a * h, 0.3, llegando(s0) + 0.05); this.maxima = Math.max(this.maxima, this.v);
    this.s = Math.min(META.llega, s0 + this.v * h); const s = this.s; this.rueda += this.v * h;
    // lo que se cruza
    while (this.iL < LUGARES.length && LUGARES[this.iL][0] <= s) { this.lugar = LUGARES[this.iL++][1]; this.al('zona', this.lugar); if (this.lugar === 'bajo el sofá') this.al('sofa'); }
    while (this.iN < LAMINAS.length && LAMINAS[this.iN].s <= s) this.al('nota', { i: this.iN, ...LAMINAS[this.iN++] });
    while (this.iC < CANICAS.length && CANICAS[this.iC].s <= s) { const c = CANICAS[this.iC++]; if (Math.abs(this.psi - c.psi) * BRAZO < 1.5) { this.sueltas.push(c.i); this.golpe -= c.lado * 0.12; this.al('suelta', { ...c, v: this.v, n: this.sueltas.length }); } }
    if (!aire && !embudo && !suelo && Math.floor((s0 - q.s0) / JUNTA) !== Math.floor((s - q.s0) / JUNTA)) this.al('junta', this.v);
    if (s >= META.llega - 0.12) { this.fase = 'fin'; this.v = 0; this.al('llega', this.sueltas.length); }
  }
}
