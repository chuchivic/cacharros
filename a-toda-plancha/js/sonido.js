// Todo sintetizado: viento en los dos oídos, un grave que se siente, un tono que sube sin acabar de subir nunca mientras se acelera,
// el roce de la mano en la tela, las pinzas al pasar, el estampido y el silencio de después.
const lim = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export class Sonido {
  constructor(ctx) {
    this.ctx = ctx; this.con = true; const C = ctx, comp = C.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 6; comp.connect(C.destination); this.volumen = this.#g(1, comp); this.sale = this.#g(0.9, this.volumen); this.fuera = this.#g(1, this.sale); // `fuera` es lo que calla tras el estampido y en el aire
    const n = C.sampleRate * 3; this.ruido = C.createBuffer(1, n, C.sampleRate); const d = this.ruido.getChannelData(0); let r = 1; for (let i = 0; i < n; i++) { r = (Math.imul(r, 1664525) + 1013904223) | 0; d[i] = r / 2147483648; }
    this.viento = [-1, 1].map((l) => { const s = this.#ruido(), f = this.#f('bandpass', 300, 0.6), g = this.#g(0), p = C.createStereoPanner(); p.pan.value = l * 0.85; s.playbackRate.value = l < 0 ? 1 : 0.93; s.connect(f).connect(g).connect(p).connect(this.fuera); return { f, g }; });
    { const s = this.#ruido(), f = this.#f('lowpass', 80, 0.8); this.grave = this.#g(0, this.fuera); s.connect(f).connect(this.grave); }
    { const s = this.#ruido(); this.roceF = this.#f('bandpass', 1800, 1.2); this.roce = this.#g(0, this.sale); s.connect(this.roceF).connect(this.roce); }
    { const s = this.#ruido(); this.calma = this.#g(0, this.sale); s.connect(this.#f('bandpass', 420, 0.5)).connect(this.calma); }
    this.tono = this.#g(0, this.fuera); this.voces = Array.from({ length: 6 }, () => { const o = C.createOscillator(), g = this.#g(0, this.tono); o.type = 'triangle'; o.connect(g); o.start(); return { o, g }; }); this.fase = 0;
  }
  #g(v, a) { const g = this.ctx.createGain(); g.gain.value = v; if (a) g.connect(a); return g; }
  #f(t, f, q) { const b = this.ctx.createBiquadFilter(); b.type = t; b.frequency.value = f; b.Q.value = q; return b; }
  #ruido(a = 0) { const s = this.ctx.createBufferSource(); s.buffer = this.ruido; s.loop = true; s.start(a || this.ctx.currentTime, Math.random() * 2); return s; }
  #sopla({ f0, f1, q = 1, v, dura, sube = 0.005, pan = 0, tipo = 'bandpass', en = 0, a = this.sale }) { const t = this.ctx.currentTime + 0.004 + en, s = this.#ruido(t), f = this.#f(tipo, f0, q), g = this.#g(0), p = this.ctx.createStereoPanner(); p.pan.value = pan; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + dura); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + sube); g.gain.exponentialRampToValueAtTime(0.0005, t + dura); s.connect(f).connect(g).connect(p).connect(a); s.stop(t + dura + 0.02); }
  #nota(f, { tipo = 'sine', v = 0.1, dura = 0.3, f1 = null, en = 0 }) { const t = this.ctx.currentTime + 0.004 + en, o = this.ctx.createOscillator(), g = this.#g(0, this.sale); o.type = tipo; o.frequency.setValueAtTime(f, t); if (f1) o.frequency.exponentialRampToValueAtTime(f1, t + dura * 0.7); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0005, t + dura); o.connect(g); o.start(t); o.stop(t + dura + 0.03); }
  marcha(l, n) { this.#sopla({ f0: 2600, f1: 1400, q: 7, v: 0.35, dura: 0.05 }); if (l > 0) { this.#sopla({ f0: 5200, f1: 2400, q: 0.7, v: 0.16 + 0.05 * n, dura: 0.9, sube: 0.05, en: 0.05 }); this.#nota(70, { v: 0.4, dura: 0.6, f1: 38 + 6 * n, en: 0.03 }); } else this.#sopla({ f0: 900, f1: 200, q: 1, v: 0.25, dura: 0.5 }); }
  pinza(l, v) { const f = lim(v / 340); this.#sopla({ f0: 700 + 1500 * f, f1: 130, q: 0.9, v: 0.18 + 0.30 * f, dura: 0.42 - 0.22 * f, sube: 0.01, pan: l * 0.9, a: this.fuera }); }
  boom() { this.#nota(95, { v: 0.95, dura: 1.1, f1: 24 }); this.#sopla({ f0: 1400, f1: 60, q: 0.4, v: 0.9, dura: 0.7, tipo: 'lowpass' }); this.#calla(0.05, 1.0, 1.3); }
  salta() { this.#sopla({ f0: 300, f1: 3800, q: 0.7, v: 0.6, dura: 1.0, sube: 0.12 }); this.#calla(0.03, 11.2, 1.8); }
  posa() { this.#nota(80, { v: 0.7, dura: 0.7, f1: 30 }); this.#sopla({ f0: 900, f1: 120, q: 0.5, v: 0.5, dura: 0.9 }); }
  puf() { this.#sopla({ f0: 700, f1: 90, q: 0.4, v: 0.85, dura: 1.1, sube: 0.03, tipo: 'lowpass' }); this.#sopla({ f0: 2600, f1: 900, q: 0.6, v: 0.12, dura: 1.6, sube: 0.2, en: 0.1 }); }
  para() { [523, 659, 784].forEach((f, i) => this.#nota(f, { tipo: 'triangle', v: 0.12, dura: 0.9, en: i * 0.11 })); }
  #calla(a, dura, vuelve) { const g = this.fuera.gain, t = this.ctx.currentTime; g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.linearRampToValueAtTime(a, t + 0.07); g.setValueAtTime(a, t + 0.07 + dura); g.linearRampToValueAtTime(1, t + 0.07 + dura + vuelve); }
  reinicia() { const g = this.fuera.gain, t = this.ctx.currentTime; g.cancelScheduledValues(t); g.setValueAtTime(1, t); }
  /** V: el viaje. mira: hacia qué lado (-1..1). roza: cuánto toca la mano la tela. */
  actualiza(dt, V, mira, roza) {
    const T = this.ctx.currentTime, pon = (p, x, k = 0.06) => p.setTargetAtTime(x, T, k), e = lim(V.v / 340), f = lim(V.v / 560), tubo = lim(1 - (V.forma.t - 2) / 9);
    this.volumen.gain.setTargetAtTime(this.con ? 1 : 0, T, 0.05); this.viento.forEach((o, i) => { const l = i ? 1 : -1; pon(o.g.gain, (0.04 + 0.62 * Math.pow(e, 0.8)) * Math.min(1, V.v / 6) * (1 + 0.4 * l * mira)); pon(o.f.frequency, 240 + 2100 * f * (1 - 0.35 * tubo) + 130 * Math.sin(T * 1.9 + i * 2)); });
    pon(this.grave.gain, 0.95 * e * (0.7 + 0.5 * tubo)); pon(this.roce.gain, 0.45 * roza * lim(V.v / 80), 0.03); pon(this.roceF.frequency, 700 + 3200 * f); pon(this.calma.gain, V.fase === 'vuelo' ? 0.05 : 0, 0.5);
    this.fase += dt * lim(V.a / 20, -0.5, 1.3) * 0.22; pon(this.tono.gain, 0.11 * lim(Math.abs(V.a) / 14) * lim(V.v / 20), 0.15); this.voces.forEach((o, i) => { const u = (((i + this.fase) % 6) + 6) % 6; o.o.frequency.value = 45 * 2 ** u; o.g.gain.value = Math.sin(Math.PI * u / 6) ** 2 * 0.55; });
  }
}
