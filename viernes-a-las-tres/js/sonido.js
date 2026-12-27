// Todo el sonido, sintetizado: oficina, viento, ruedas contra las juntas, música que crece con la velocidad y se calla en los saltos, y mar.
const CORCHEA = 60 / 128 / 2, ACORDES = [[45, 57, 60, 64, 67], [41, 53, 57, 60, 64], [48, 55, 60, 64, 67], [43, 55, 59, 62, 69]]; // la menor, fa, do, sol
const hz = (n) => 440 * 2 ** ((n - 69) / 12), lim = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));

export class Sonido {
  constructor(ctx, { musica = true } = {}) {
    this.ctx = ctx; this.con = musica; const C = ctx, comp = C.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 5; comp.connect(C.destination); this.sale = this.#g(0.9, comp);
    const n = C.sampleRate * 3; this.ruido = C.createBuffer(1, n, C.sampleRate); const d = this.ruido.getChannelData(0); let r = 1; for (let i = 0; i < n; i++) { r = (Math.imul(r, 1664525) + 1013904223) | 0; d[i] = r / 2147483648; }
    // viento: dos oídos con filtros distintos, para que envuelva
    this.viento = [-1, 1].map((l) => { const s = this.#ruido(true), f = this.#f('bandpass', 300, 0.6), g = this.#g(0), p = C.createStereoPanner(); p.pan.value = l * 0.8; s.connect(f).connect(g).connect(p).connect(this.sale); s.playbackRate.value = l < 0 ? 1 : 0.93; return { f, g }; });
    { const s = this.#ruido(true), f = this.#f('lowpass', 90, 0.7); this.grave = this.#g(0); s.connect(f).connect(this.grave).connect(this.sale); }
    { const s = this.#ruido(true), f = this.#f('bandpass', 900, 1.4); this.rueda = { f, g: this.#g(0) }; s.connect(f).connect(this.rueda.g).connect(this.sale); }
    { const s = this.#ruido(true), f = this.#f('bandpass', 2600, 7); this.freno = { f, g: this.#g(0) }; s.connect(f).connect(this.freno.g).connect(this.sale); }
    { const s = this.#ruido(true), f = this.#f('lowpass', 520, 0.4); this.mar = { f, g: this.#g(0) }; s.connect(f).connect(this.mar.g).connect(this.sale); }
    // oficina: fluorescente y aire acondicionado
    this.oficina = this.#g(0, this.sale); for (const [t, a] of [[100, 0.012], [200, 0.007], [50, 0.02]]) { const o = C.createOscillator(); o.frequency.value = t; o.connect(this.#g(a, this.oficina)); o.start(); } { const s = this.#ruido(true); s.connect(this.#f('lowpass', 420, 0.3)).connect(this.#g(0.03, this.oficina)); this.oficina.gain.value = 0; } this.oficina.gain.setTargetAtTime(1, C.currentTime, 0.8);
    // música
    this.mus = this.#g(0, this.sale); this.filtro = this.#f('lowpass', 400, 1.1); this.filtro.connect(this.mus); this.colchon = this.#g(0, this.sale); this.paso = -1; this.sig = 0; this.tecla = 0; this.duerme = false;
  }
  #g(v, a) { const g = this.ctx.createGain(); g.gain.value = v; if (a) g.connect(a); return g; }
  #f(t, f, q) { const b = this.ctx.createBiquadFilter(); b.type = t; b.frequency.value = f; b.Q.value = q; return b; }
  #ruido(bucle, a = 0) { const s = this.ctx.createBufferSource(); s.buffer = this.ruido; s.loop = bucle; s.start(a || this.ctx.currentTime, Math.random() * 2); return s; }
  #sopla(t, { f0, f1, q = 1, v, dura, sube = 0.005, pan = 0, tipo = 'bandpass' }) { const s = this.#ruido(true, t), f = this.#f(tipo, f0, q), g = this.#g(0), p = this.ctx.createStereoPanner(); p.pan.value = pan; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + dura); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + sube); g.gain.exponentialRampToValueAtTime(0.0005, t + dura); s.connect(f).connect(g).connect(p).connect(this.sale); s.stop(t + dura + 0.02); }
  #nota(t, f, { tipo = 'triangle', v = 0.1, dura = 0.3, a = null, f1 = null, sube = 0.004 }) { const o = this.ctx.createOscillator(), g = this.#g(0, a ?? this.sale); o.type = tipo; o.frequency.setValueAtTime(f, t); if (f1) o.frequency.exponentialRampToValueAtTime(f1, t + dura * 0.6); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + sube); g.gain.exponentialRampToValueAtTime(0.0005, t + dura); o.connect(g); o.start(t); o.stop(t + dura + 0.03); }
  get t() { return this.ctx.currentTime + 0.004; }

  tic(n) { this.#sopla(this.t, { f0: n % 2 ? 2100 : 2700, f1: 1500, q: 9, v: 0.30, dura: 0.05 }); }
  tecleo() { this.#sopla(this.t, { f0: 1800 + Math.random() * 1600, f1: 900, q: 3, v: 0.035 + 0.03 * Math.random(), dura: 0.035, pan: Math.random() * 1.6 - 0.8 }); }
  tres() { for (const k of [0, 0.18]) { this.#nota(this.t + k, 1318, { tipo: 'square', v: 0.045, dura: 0.12 }); } this.#nota(this.t + 0.9, 880, { tipo: 'sine', v: 0.12, dura: 1.2 }); this.#nota(this.t + 1.15, 1108, { tipo: 'sine', v: 0.10, dura: 1.4 }); }
  cruje() { for (let i = 0; i < 9; i++) { const t = this.t + i * 0.5 + Math.random() * 0.3; this.#nota(t, 70 + 50 * Math.random(), { tipo: 'sawtooth', v: 0.05 + 0.02 * i * 0.5, dura: 0.5, f1: 40 + 30 * Math.random(), sube: 0.05 }); this.#sopla(t, { f0: 300, f1: 140, q: 6, v: 0.25, dura: 0.6, sube: 0.08 }); } this.#sopla(this.t, { f0: 60, f1: 110, q: 1, v: 0.7, dura: 5.5, sube: 3, tipo: 'lowpass' }); }
  ventana() { this.#sopla(this.t, { f0: 1800, f1: 300, q: 2, v: 0.4, dura: 0.25 }); this.#sopla(this.t + 0.1, { f0: 250, f1: 1100, q: 0.6, v: 0.4, dura: 2.4, sube: 1.1 }); this.oficina.gain.setTargetAtTime(0, this.t + 1, 1.2); }
  arco(v) { const f = lim(v / 80); this.#sopla(this.t, { f0: 900 + 900 * f, f1: 160, q: 0.8, v: 0.16 + 0.34 * f, dura: 0.42 - 0.2 * f, sube: 0.012 }); }
  papeles(v, pan) { this.#sopla(this.t, { f0: 3800, f1: 900, q: 0.7, v: 0.42, dura: 0.5, pan }); this.#sopla(this.t, { f0: 260, f1: 80, q: 1, v: 0.6, dura: 0.16, pan }); const A = ACORDES[Math.floor(Math.max(0, this.paso) / 16) % 4], n = A[1 + (this.tecla++ % 4)] + 24; for (const [k, x] of [[0, n], [CORCHEA, n + 12]]) this.#nota(this.t + k, hz(x), { v: 0.13, dura: 0.7 }); }
  gondola() { this.#nota(this.t, 420, { tipo: 'square', v: 0.09, dura: 0.5, f1: 300 }); this.#nota(this.t, 633, { tipo: 'triangle', v: 0.16, dura: 0.9 }); this.#sopla(this.t, { f0: 1600, f1: 400, q: 0.6, v: 0.5, dura: 0.6 }); }
  aterriza(v) { this.#nota(this.t, 120, { tipo: 'sine', v: 0.7, dura: 0.5, f1: 34 }); this.#sopla(this.t, { f0: 900, f1: 120, q: 0.6, v: 0.6, dura: 0.35 }); this.sig = 0; this.paso = -1; }
  agua(v) { this.#sopla(this.t, { f0: 2400, f1: 300, q: 0.4, v: 0.95, dura: 1.8, tipo: 'lowpass' }); this.#sopla(this.t + 0.05, { f0: 5000, f1: 1500, q: 0.5, v: 0.4, dura: 2.6 }); this.#nota(this.t, 90, { tipo: 'sine', v: 0.6, dura: 0.7, f1: 30 }); }
  flotador() { this.#sopla(this.t, { f0: 700, f1: 2600, q: 1.5, v: 0.28, dura: 0.55, sube: 0.4 }); this.#nota(this.t + 0.5, 300, { tipo: 'sine', v: 0.3, dura: 0.12, f1: 620 }); }
  gaviota() { const p = 900 + 250 * Math.random(); for (let i = 0; i < 3; i++) this.#nota(this.t + i * 0.26, p * 1.25, { tipo: 'sawtooth', v: 0.012, dura: 0.24, f1: p * 0.8, sube: 0.03 }); }
  /** Una junta del cristal bajo las ruedas. */
  junta(v) { const f = lim(v / 80), t = this.t; this.#sopla(t, { f0: 500 + 900 * f, f1: 200, q: 2.4, v: 0.30 * (1 - 0.62 * f), dura: 0.045 }); if (v < 40) this.#sopla(t + Math.min(0.09, 0.42 / Math.max(v, 1)), { f0: 420 + 700 * f, f1: 180, q: 2.4, v: 0.20 * (1 - 0.6 * f), dura: 0.045 }); }

  #compas(t, n, e) { // un dieciseisavo por paso: bombo, charles, bajo, arpegio
    const A = ACORDES[Math.floor(n / 16) % 4], k = n % 16, d = CORCHEA / 2; if (k % 4 === 0) this.#nota(t, 150, { tipo: 'sine', v: 0.62, dura: 0.22, f1: 42, a: this.mus });
    if (k % 4 === 2 && e > 0.3) this.#charles(t, 0.10 * e); if (k % 8 === 4 && e > 0.45) this.#palma(t, 0.24 * e);
    if (k % 4 !== 0) this.#nota(t, hz(A[0] - (k % 8 === 7 ? 0 : 12)), { tipo: 'sawtooth', v: 0.20, dura: d * 1.1, a: this.filtro }); const o = [1, 3, 2, 4, 3, 2, 4, 1][k % 8]; this.#nota(t, hz(A[o] + (k % 3 === 0 ? 24 : 12)), { tipo: 'sawtooth', v: 0.075, dura: d * 1.7, a: this.filtro });
  }
  #charles(t, v) { const s = this.#ruido(true, t), f = this.#f('highpass', 7500, 0.7), g = this.#g(0, this.mus); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0005, t + 0.06); s.connect(f).connect(g); s.stop(t + 0.08); }
  #palma(t, v) { const s = this.#ruido(true, t), f = this.#f('bandpass', 1700, 0.9), g = this.#g(0, this.mus); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0005, t + 0.16); s.connect(f).connect(g); s.stop(t + 0.18); }
  #acorde(t, n, dura, v) { for (const x of ACORDES[n % 4].slice(1)) for (const d of [-3, 3]) { const o = this.ctx.createOscillator(), g = this.#g(0, this.colchon); o.type = 'triangle'; o.frequency.value = hz(x + 12); o.detune.value = d * 2; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 1.2); g.gain.linearRampToValueAtTime(0, t + dura); o.connect(g); o.start(t); o.stop(t + dura + 0.05); } }

  /** v: el viaje. mira: hacia qué lado se mira (-1..1). */
  actualiza(dt, v, mira = 0) {
    const T = this.ctx.currentTime, e = lim(v.v / 80), pon = (p, x, k = 0.06) => p.setTargetAtTime(x, T, k), aire = v.enAire, cae = v.fase === 'rueda', agua = v.hechos.has('agua');
    const w = Math.pow(e, 1.5) * (aire ? 0.34 : v.enTunel ? 0.85 : 0.62) * (agua ? 0.5 : 1) * (1 - 0.2 * v.planea) + 0.10 * v.abre * (v.fase === 'flota' ? 0.25 : 1); this.viento.forEach((o, i) => { const l = i ? 1 : -1; pon(o.g.gain, w * (1 + 0.45 * l * mira)); pon(o.f.frequency, 260 + 1500 * e * (v.enTunel ? 0.6 : 1) * (aire ? 0.55 : 1) + 120 * Math.sin(T * 1.7 + i * 2)); });
    pon(this.grave.gain, aire ? 0.06 : 0.75 * e * (agua ? 0.3 : 1)); pon(this.rueda.g.gain, cae && !aire && !agua ? 0.05 + 0.20 * e : 0, 0.03); pon(this.rueda.f.frequency, 380 + 1500 * e); pon(this.freno.g.gain, 0.55 * v.freno * lim(v.v / 30), 0.03); pon(this.freno.f.frequency, 1500 + 2200 * e);
    pon(this.mar.g.gain, v.fase === 'flota' ? 0.16 + 0.10 * Math.sin(T * 0.75) : agua ? 0.28 : 0, 0.4);
    // ---- música: arranca al pasar el borde, desaparece en el aire y vuelve con el golpe del aterrizaje ----
    const toca = this.con && cae && v.s > 26 && !aire && !agua; pon(this.mus.gain, toca ? 0.50 + 0.12 * e : 0, toca ? 0.02 : 0.12); pon(this.filtro.frequency, 260 + 5200 * e * e * (v.enTunel ? 0.35 : 1), 0.1); pon(this.colchon.gain, this.con ? 1 : 0, 0.3);
    if (toca) { if (this.sig < T) { this.sig = T + 0.03; if (this.paso < 0) this.paso = -1; } while (this.sig < T + 0.13) { this.paso++; this.#compas(this.sig, this.paso, e); this.sig += CORCHEA / 2; } }
    if (this.con && (aire || v.fase === 'flota') && T > (this.sigA ?? 0)) { const l = aire ? 3.2 : 7; this.nA = (this.nA ?? 0) + 1; this.#acorde(T + 0.02, this.nA, l + 1, aire ? 0.022 : 0.012); this.sigA = T + l; }
    if (v.fase === 'oficina' && v.inclina === 0 && Math.random() < dt * 5) this.tecleo(); if ((v.fase === 'flota' || agua) && Math.random() < dt * 0.22) this.gaviota();
  }
}
