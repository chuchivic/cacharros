// Todo el sonido, sintetizado: la canica rodando (madera, cartón, plástico, metal, alfombra), el xilófono, el gato y las otras canicas.
import { acota as lim } from './ruta.js';
/** Cómo suena rodar por cada cosa: graves, agudos, tono del canal y lo que resuena. */
const RUEDA = { madera: [1, 0.55, 520, 0.35], carton: [1, 0.25, 260, 0.9], plastico: [0.7, 0.75, 980, 0.45], xilofono: [0.7, 0.5, 640, 0.3], metal: [0.55, 1, 1900, 0.8], embudo: [0.8, 0.9, 1250, 1], cano: [1.1, 0.4, 210, 1.3], manguera: [0.8, 0.45, 400, 0.9], alfombra: [0.8, 0.10, 170, 0.1], aire: [0, 0, 300, 0] };
const hz = (n) => 440 * 2 ** ((n - 69) / 12);

export class Sonido {
  constructor(ctx) {
    this.ctx = ctx; this.con = true; const C = ctx, comp = C.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 5; comp.connect(C.destination); this.sale = this.#g(0.85, comp); this.sofa = this.#f('lowpass', 18000, 0.3); this.sofa.connect(this.sale); this.fuera = this.#g(1, this.sofa);
    const n = C.sampleRate * 3; this.ruido = C.createBuffer(1, n, C.sampleRate); const d = this.ruido.getChannelData(0); let r = 1; for (let i = 0; i < n; i++) { r = (Math.imul(r, 1664525) + 1013904223) | 0; d[i] = r / 2147483648; }
    { const s = C.createConvolver(), l = Math.floor(C.sampleRate * 1.3), b = C.createBuffer(2, l, C.sampleRate); for (let c = 0; c < 2; c++) { const x = b.getChannelData(c); let q = 0; for (let i = 0; i < l; i++) { q += ((Math.random() * 2 - 1) - q) * 0.45; x[i] = q * Math.exp(-i / l * 6.5); } } s.buffer = b; s.connect(this.#g(0.42, this.sofa)); this.sala = this.#g(1, s); } // la casa contesta un poco
    const bucle = (tipo, f0, q, pan = 0) => { const s = this.#ruido(true), f = this.#f(tipo, f0, q), g = this.#g(0), p = C.createStereoPanner(); p.pan.value = pan; s.connect(f).connect(g).connect(p); p.connect(this.fuera); return { f, g, p, s }; }; this.bajo = bucle('lowpass', 130, 0.9); this.roce = bucle('bandpass', 600, 1.2); this.hueco = bucle('bandpass', 300, 9); this.viento = [-1, 1].map((l) => bucle('bandpass', 500, 0.6, l * 0.85)); this.hueco.g.connect(this.sala);
    { this.ron = this.#g(0, this.fuera); const p = C.createStereoPanner(), a = this.#g(0.5), o = C.createOscillator(), h = this.#g(0.5, a.gain), s = this.#ruido(true), f = this.#f('bandpass', 170, 1.4), v = C.createOscillator(), vg = this.#g(0.20, a), vf = this.#f('lowpass', 260, 1); o.type = 'sawtooth'; o.frequency.value = 24; o.connect(h); s.connect(f).connect(a); v.type = 'sawtooth'; v.frequency.value = 52; v.connect(vf).connect(vg); a.connect(p).connect(this.ron); o.start(); v.start(); this.ronP = p; } // el ronroneo
    this.sigR = 0;
  }
  #g(v, a) { const g = this.ctx.createGain(); g.gain.value = v; if (a) g.connect(a); return g; }
  #f(t, f, q) { const b = this.ctx.createBiquadFilter(); b.type = t; b.frequency.value = f; b.Q.value = q; return b; }
  #ruido(bucle, a = 0) { const s = this.ctx.createBufferSource(); s.buffer = this.ruido; s.loop = bucle; s.start(a || this.ctx.currentTime, Math.random() * 2); return s; }
  #sopla(t, { f0, f1, q = 1, v, dura, sube = 0.005, pan = 0, tipo = 'bandpass', a = this.fuera }) { const s = this.#ruido(true, t), f = this.#f(tipo, f0, q), g = this.#g(0), p = this.ctx.createStereoPanner(); p.pan.value = pan; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + dura); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + sube); g.gain.exponentialRampToValueAtTime(0.0005, t + dura); s.connect(f).connect(g).connect(p).connect(a); s.stop(t + dura + 0.02); }
  #nota(t, f, { tipo = 'sine', v = 0.1, dura = 0.3, f1 = null, sube = 0.002, pan = 0, sala = 0 }) { const o = this.ctx.createOscillator(), g = this.#g(0), p = this.ctx.createStereoPanner(); p.pan.value = pan; g.connect(p); p.connect(this.fuera); if (sala) p.connect(this.#g(sala, this.sala)); o.type = tipo; o.frequency.setValueAtTime(f, t); if (f1) o.frequency.exponentialRampToValueAtTime(f1, t + dura * 0.6); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + sube); g.gain.exponentialRampToValueAtTime(0.0004, t + dura); o.connect(g); o.start(t); o.stop(t + dura + 0.03); }
  get t() { return this.ctx.currentTime + 0.004; }

  /** Una lámina de madera: el tono, su cuarto armónico y el golpe del cristal. */
  lamina(n) { const t = this.t, f = hz(72 + n); this.#nota(t, f, { v: 0.42, dura: 1.0, sala: 0.8 }); this.#nota(t, f * 3.93, { v: 0.13, dura: 0.28, sala: 0.5 }); this.#nota(t, f * 9.2, { v: 0.05, dura: 0.07 }); this.#sopla(t, { f0: 3200, f1: 1500, q: 1.2, v: 0.22, dura: 0.03 }); }
  /** Cristal contra cristal. */
  clac(v, pan, sube = 0) { const t = this.t, k = 0.25 + 0.5 * lim(v / 30); for (const [f, g, d] of [[2350, 0.30, 0.10], [3870, 0.24, 0.07], [5610, 0.16, 0.05], [1180, 0.12, 0.12]]) this.#nota(t, f * 1.03 ** sube, { v: g * k, dura: d, pan, sala: 0.5 }); this.#sopla(t, { f0: 6000, f1: 2500, q: 0.8, v: 0.25 * k, dura: 0.02, pan }); }
  junta(v, tipo) { const [, a, f] = RUEDA[tipo] ?? RUEDA.madera; this.#nota(this.t, f * 0.42, { v: 0.05 + 0.10 * lim(v / 35), dura: 0.07, f1: f * 0.26 }); this.#sopla(this.t, { f0: f * 2.4, f1: f, q: 1.4, v: 0.06 + 0.10 * a * lim(v / 35), dura: 0.04 }); }
  ficha(k) { this.#sopla(this.t + 0.02 * Math.random(), { f0: 2300 + 900 * Math.random(), f1: 1200, q: 3, v: 0.20, dura: 0.035, pan: 0.4 - 0.5 * k }); this.#nota(this.t, 640 + 80 * Math.random(), { v: 0.07, dura: 0.05, pan: 0.4 - 0.5 * k }); }
  /** La almohadilla en el cristal. */
  toque(k, pan = -0.5) { const t = this.t; this.#nota(t, 330, { v: 0.35 * k, dura: 0.13, f1: 210, pan, sala: 0.5 }); this.#nota(t, 1450, { v: 0.10 * k, dura: 0.09, pan }); this.#sopla(t, { f0: 420, f1: 160, q: 0.8, v: 0.5 * k, dura: 0.08, pan }); }
  zarpa() { this.toque(1.3, 0); this.#sopla(this.t, { f0: 260, f1: 1500, q: 0.8, v: 0.5, dura: 0.5, sube: 0.12 }); }
  miau(pan, tono = 1, v = 0.20) { const t = this.t, C = this.ctx, o = C.createOscillator(), g = this.#g(0), a = this.#f('bandpass', 700, 2.4), b = this.#f('bandpass', 1500, 4), p = C.createStereoPanner(), f = 330 * tono; p.pan.value = pan; o.type = 'sawtooth'; o.frequency.setValueAtTime(f, t); o.frequency.linearRampToValueAtTime(f * 1.55, t + 0.24); o.frequency.linearRampToValueAtTime(f * 1.4, t + 0.45); o.frequency.linearRampToValueAtTime(f * 0.86, t + 0.85); a.frequency.setValueAtTime(420, t); a.frequency.linearRampToValueAtTime(1150, t + 0.28); a.frequency.linearRampToValueAtTime(520, t + 0.85); b.frequency.setValueAtTime(2300, t); b.frequency.linearRampToValueAtTime(1500, t + 0.4); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 0.12); g.gain.setValueAtTime(v, t + 0.4); g.gain.linearRampToValueAtTime(0, t + 0.88); o.connect(a).connect(g); o.connect(b).connect(g); g.connect(p); p.connect(this.fuera); p.connect(this.sala); o.start(t); o.stop(t + 0.9); }
  cae(v) { const t = this.t; this.#nota(t, 150, { v: 0.6, dura: 0.3, f1: 60 }); for (const f of [780, 1330, 2110]) this.#nota(t, f, { v: 0.10, dura: 0.7, sala: 1 }); this.#sopla(t, { f0: 2600, f1: 500, q: 0.7, v: 0.3 * lim(v / 30, 0.3, 1), dura: 0.12 }); }
  /** Se cae del canal a la pared del embudo. */
  entra(v) { const t = this.t; this.#nota(t + 0.25, 190, { v: 0.30, dura: 0.25, f1: 95, sala: 0.6 }); this.#nota(t + 0.25, 2350, { v: 0.08, dura: 0.10, sala: 0.6 }); this.#sopla(t, { f0: 700, f1: 260, q: 0.8, v: 0.10 + 0.2 * lim(v / 35), dura: 0.5, sube: 0.2 }); }
  /** El agujero se te traga: todo el aire hacia abajo. */
  traga() { const t = this.t; this.#sopla(t, { f0: 1900, f1: 150, q: 1.4, v: 0.75, dura: 1.5, sube: 0.12 }); this.#nota(t, 210, { v: 0.30, dura: 1.3, f1: 48, sube: 0.08, sala: 0.8 }); }
  llega() { this.#sopla(this.t, { f0: 300, f1: 110, q: 0.7, v: 0.3, dura: 0.5, tipo: 'lowpass' }); }

  /** gira: por qué lado queda la pared del embudo, de -1 a 1. hondo: cuánto has bajado de él; cuanto más, más agudo y más hueco. cerca: cuánto ronronea el gato y por qué lado. */
  actualiza(dt, v, tipo, gira, hondo, cerca, lado, tapado) {
    const T = this.ctx.currentTime, pon = (p, x, k = 0.05) => p.setTargetAtTime(x, T, k), [g, a, f, h] = RUEDA[tipo] ?? RUEDA.madera, k = lim(v / 38), q = this.con ? Math.min(1, v / 5) : 0, e = tipo === 'embudo' ? gira * 0.75 : 0;
    pon(this.bajo.g.gain, q * g * (0.20 + 0.75 * k)); pon(this.bajo.f.frequency, 70 + 190 * k); pon(this.roce.g.gain, q * a * (0.05 + 0.42 * k)); pon(this.roce.f.frequency, f * (0.55 + 1.3 * k)); pon(this.hueco.g.gain, q * h * (0.10 + 0.55 * k) * (1 + 0.6 * hondo)); pon(this.hueco.f.frequency, f * (0.62 + 0.5 * k) * (1 + 0.10 * gira) * (1 + 0.9 * hondo * hondo)); for (const x of [this.bajo, this.roce, this.hueco]) pon(x.p.pan, e, 0.08);
    const aire = tipo === 'aire' ? 1.6 : 1; for (const x of this.viento) { pon(x.g.gain, (this.con ? 1 : 0) * aire * 0.30 * k ** 1.6); pon(x.f.frequency, 300 + 1100 * k); } pon(this.ron.gain, (this.con ? 1 : 0) * cerca * 0.9, 0.3); pon(this.ronP.pan, lado, 0.2); pon(this.sofa.frequency, tapado ? 2600 : 18000, 0.3);
    if (this.con && !tapado && T > this.sigR) { this.#sopla(T + 0.02, { f0: 2600, f1: 1900, q: 9, v: 0.035, dura: 0.03, a: this.sala }); this.sigR = T + 1; } // un reloj, por alguna habitación
  }
}
