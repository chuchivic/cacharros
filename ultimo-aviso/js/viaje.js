// El viaje: a qué hora pasa cada cosa, a qué velocidad se va y por dónde. Sin three ni DOM.
// Avisa con this.al(que, datos): 'aviso', 'rueda', 'boca', 'junta', 'marco', 'cruce', 'bandeja', 'manotazo', 'rebote', 'salto', 'aterriza',
// 'portazo', 'vuelta', 'ala', 'sala', 'retraso', 'maleta'.
import { ESCENAS, superficie, punto, velocidad, holgura, acota, suave, seda, PISTA, SALTOS, MOSTRADOR, BOCA, MARCOS, PORTICOS, CRUCES, BANDEJAS, PUERTA_SOL, SALA_NAVE, ALA, SALIDA } from './pista.js';
import { Maletas } from './maletas.js';
import { frenesi, negro, LAZO } from './ritmo.js';

export const MODO = { tope: { ritmo: 1, viñeta: 0 }, calma: { ritmo: 0.5, viñeta: 1 }, frenetico: { ritmo: 1.4, viñeta: 0.35, mas: true, vueltas: 2 } };
/** Por cuánto se multiplica la velocidad del trazado en el metro s. La del frenético, y sus dos vueltas, en js/ritmo.js. */
export const ritmo = (modo, s, vuelta = 1) => (MODO[modo].ritmo <= 1 ? MODO[modo].ritmo : frenesi(s, vuelta));
export const JUNTA = 2.4, GUION = { aviso: 6.5, rueda: 10, sube: SALIDA, marcha: SALIDA - 1, retraso: 3.2, boton: 5, maleta: 8.8 }; // m entre juntas; segundos del principio, y del final
const TOPE_A = 5, ANCHO_BANDEJA = 0.7, ALZA = 3; // m/s² con que se nota perder o recobrar velocidad; medio carrito; m que se gana al planear

export class Viaje {
  constructor() { this.al = () => {}; this.modo = 'tope'; this.maletas = new Maletas(); this.maletas.ritmo = (s) => ritmo(this.modo, s, this.vuelta); this.reinicia(); }
  reinicia() {
    this.vuelta = 1; this.desde = -99; this.fase = 'mostrador'; this.t = 0; this.s = 0; this.v = 0; this.x = 0; this.vx = 0; this.r = 1; this.ar = 0; this.pierde = 0; this.empuja = 0; this.freno = 0; this.planea = 0; this.alza = 0; this.sala = 0; this.maxima = 0; this.enAire = false;
    this.hechos = new Set(); this.iP = this.iC = this.iB = 0; this.maletas.mas = !!MODO[this.modo].mas; this.maletas.reinicia(); this.p = {}; this.#situa();
  }
  una(k, fn) { if (!this.hechos.has(k)) { this.hechos.add(k); fn?.(); } }
  /** Salta la espera del mostrador. */
  adelanta() { if (this.fase === 'mostrador' && this.t < GUION.aviso - 0.5) this.t = GUION.aviso - 0.5; }
  /** Para probar: empieza en el metro s, ya en marcha. */
  salta(s, vuelta = 1) {
    this.reinicia(); this.fase = 'rueda'; this.t = 60; this.s = acota(s, 0, PISTA.largo - 1); if (MODO[this.modo].vueltas > 1 && (vuelta > 1 || this.s > LAZO.sale)) { this.vuelta = 2; this.maletas.vuelta(2); } this.v = velocidad(this.s) * ritmo(this.modo, this.s, this.vuelta); for (const [k, a] of [['aviso', 0], ['rueda', 0], ['boca', BOCA], ['portazo', PUERTA_SOL - 45], ['ala', ALA]]) if (this.s >= a) this.hechos.add(k);
    this.enAire = punto(this.s).aire; this.#cuenta(); this.#situa();
  }
  /** Lo que ya quedó atrás no cuenta. */
  #cuenta() { this.iP = this.iC = this.iB = 0; while (PASAN[this.iP]?.s < this.s) this.iP++; while (CRUCES[this.iC]?.s < this.s) this.iC++; while (BANDEJAS[this.iB]?.s < this.s) this.iB++; this.maletas.desde(this.s); }
  /** A oscuras, del túnel de la nave al tobogán: cambia el metro, y nada más. */
  #vuelve() { this.s = LAZO.llega + (this.s - LAZO.sale); this.vuelta = 2; this.desde = this.t; for (const k of [...this.hechos]) if (/^(bandeja|portazo)/.test(k)) this.hechos.delete(k); this.maletas.vuelta(2); this.#cuenta(); this.al('vuelta'); }
  /** ¿Acaba esta vuelta en el túnel, y no al sol? */
  get repite() { return (MODO[this.modo].vueltas ?? 1) > this.vuelta; }
  /** De 0 a 1: lo oscuro que está todo por el túnel de vuelta. */
  get negro() { return (MODO[this.modo].vueltas ?? 1) > 1 && (this.vuelta === 1 ? this.s > LAZO.boca - 5 : this.s < SALA_NAVE) ? negro(this.s, this.vuelta) : 0; }
  /** Lo que le falta al chasis para coger la pendiente nueva después del salto (rad). */
  get cabeceo() { const u = this.t - this.desde; return u < 1.3 ? (punto(LAZO.sale).a - punto(LAZO.llega).a) * (1 - seda(0, 1.3, u)) : 0; }
  /** Hasta dónde se puede ir a los lados: el túnel de vuelta se va estrechando, para llegar al tobogán por su sitio. */
  get lado() { const h = holgura(this.s); if (this.repite && this.s > LAZO.boca) return h + (LAZO.ancho - h) * seda(LAZO.boca, LAZO.sale - 5, this.s); return this.vuelta > 1 && this.s < SALA_NAVE + 20 ? Math.max(h, LAZO.ancho) : h; }
  get escena() { return this.fase === 'mostrador' ? 'facturacion' : this.p.e; }
  /** Listo para volver a empezar: el botón ya responde. */
  get listo() { return this.fase === 'sala' && this.sala > GUION.boton; }
  /** De 0 a 1: cuánto se nota la velocidad. */
  get prisa() { return acota(this.v / 75, 0, 1); }

  /** m: { gira: -1..1, freno: 0..1, frenoLado: -1..1, brazos: 0..1, manos: [...] (ver maletas.js) } */
  actualiza(dt, m) {
    this.t += dt; if (this.t >= GUION.aviso) this.una('aviso', () => this.al('aviso')); if (this.t >= GUION.rueda) this.una('rueda', () => this.al('rueda'));
    if (this.fase === 'mostrador' && this.t >= GUION.marcha) this.fase = 'rueda';
    if (this.fase === 'rueda') for (let h = dt; h > 1e-6; h -= 1 / 120) this.#rueda(Math.min(h, 1 / 120), m);
    if (this.fase === 'sala') { this.sala += dt; if (this.sala > GUION.retraso) this.una('retraso', () => this.al('retraso')); if (this.sala > GUION.maleta) this.una('maleta', () => this.al('maleta')); }
    this.maletas.actualiza(dt, this, m.manos, (q, d) => { if (q === 'rebote') this.#tropieza(0.13); this.al(q, d); });
    return this.#situa();
  }
  #situa() {
    superficie(this.s, this.x, this.p); this.p.py += this.alza;
    const b = 1 - seda(GUION.rueda, GUION.sube, this.t); if (b > 0) { this.p.px += MOSTRADOR.x * b; this.p.pz += MOSTRADOR.z * b; this.p.py += MOSTRADOR.y * suave(0.1, 0.45, b); } // del mostrador a la cinta, por una rampa
    return this.p;
  }
  #tropieza(cuanto) { this.pierde = Math.min(0.32, this.pierde + cuanto); }

  #rueda(h, m) {
    const K = ritmo(this.modo, this.s, this.vuelta), p = punto(this.s, this.p), s0 = this.s, aire = p.aire, resta = PISTA.largo - s0, prevista = Math.min(velocidad(s0), 0.03 + resta * 1.5) * K; // al asiento se llega posándose
    if (aire !== this.enAire) { this.enAire = aire; this.al(aire ? 'salto' : 'aterriza', this.v); }

    // ---- hacia delante: la cinta manda y r es la parte de esa velocidad que llevas. Cambia siempre poco a poco ----
    this.freno += ((aire ? 0 : m.freno * suave(5, 11, prevista)) - this.freno) * Math.min(1, h * 8); this.planea += ((aire ? m.brazos : 0) - this.planea) * Math.min(1, h * 2.5); this.pierde *= Math.exp(-h / 2.2);
    const quiere = (1 - this.pierde) * (1 - 0.45 * this.freno) * (1 - 0.22 * this.planea), a = (aire ? 3.5 : MODO[this.modo].mas ? 4.2 : TOPE_A) / Math.max(prevista, 1); this.ar += (acota((quiere - this.r) * 2, -a, a * 0.6) - this.ar) * Math.min(1, h * 7);
    this.r = acota(this.r + this.ar * h, 0.4, 1); this.v = Math.max(prevista * this.r, 0.05) * suave(GUION.marcha, GUION.marcha + 1.4, this.t); this.maxima = Math.max(this.maxima, this.v); this.s = Math.min(this.s + this.v * h, PISTA.largo);
    if (this.repite && this.s >= LAZO.sale) this.#vuelve();

    // ---- a los lados ----
    const lim = this.lado, va = m.gira * Math.min(9, lim * 2) * (0.55 + 0.45 * Math.min(K, 1.5)); let ax = (va - this.vx) * (aire ? 2 : 3.2) + (m.frenoLado ?? 0) * this.freno * 6; ax = acota(ax, -16, 16) + this.empuja; this.empuja *= Math.exp(-h / 0.2);
    const pasa = Math.abs(this.x) - Math.max(0, lim - 0.5); if (pasa > 0) { const l = Math.sign(this.x); ax = Math.min(ax * l, 0) * l - l * pasa * 24 - this.vx * 5; } // borde blando: aparta, no golpea
    this.vx += acota(ax, -24, 24) * h; this.x += this.vx * h;

    // ---- en los saltos, con los brazos abiertos, se sube un poco; siempre se cae en el mismo sitio ----
    const S = aire && SALTOS.find((q) => s0 >= q.s0 - 1 && s0 <= q.s1 + 1); this.alza = S ? ALZA * this.planea * Math.sin(Math.PI * acota((this.s - S.s0) / (S.s1 - S.s0), 0, 1)) ** 2 : 0;

    // ---- lo que se cruza ----
    if (!aire && Math.floor(this.s / JUNTA) !== Math.floor(s0 / JUNTA)) this.al('junta', this.v);
    if (this.s > BOCA) this.una('boca', () => this.al('boca')); if (this.s > PUERTA_SOL - 45) this.una('portazo', () => this.al('portazo')); if (this.s > ALA) this.una('ala', () => this.al('ala', this.v));
    while (PASAN[this.iP]?.s < this.s) { const q = PASAN[this.iP++]; if (this.vuelta === 1 || q.s > SALA_NAVE) this.al('marco', q); } while (CRUCES[this.iC]?.s < this.s) this.al('cruce', CRUCES[this.iC++]);
    while (BANDEJAS[this.iB]?.s < this.s) { const k = this.iB++, q = BANDEJAS[k]; if (this.x * q.lado > q.dentro - ANCHO_BANDEJA) { this.#tropieza(0.15); this.empuja = -q.lado * 13; this.hechos.add('bandeja' + k); this.al('bandeja', { k, ...q }); } }
    if (this.s >= PISTA.largo - 0.03) { this.fase = 'sala'; this.v = 0; this.al('sala'); }
  }
}
const PASAN = [...MARCOS, ...PORTICOS].map((s) => ({ s })).sort((a, b) => a.s - b.s);
