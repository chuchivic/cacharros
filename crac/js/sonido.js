// Todo el sonido, calculado: el crac seco, el mismo crac a cámara lenta, el quejido del alambre y la masa que se estira.
const { random, min, max } = Math;
export class Sonido {
  constructor() { this.on = true; this.u = 0; }
  abre() { if (this.c) { if (this.c.state != 'running' && !document.hidden) this.c.resume(); return; } const A = window.AudioContext || window.webkitAudioContext; if (!A) return; const c = this.c = new A, m = this.m = c.createGain(), k = c.createDynamicsCompressor(); k.threshold.value = -14; k.ratio.value = 4; m.gain.value = this.on ? .9 : 0; m.connect(k).connect(c.destination);
    const n = c.sampleRate * 2, b = this.b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = random() * 2 - 1; const L = c.sampleRate * .9 | 0, ir = c.createBuffer(2, L, c.sampleRate); for (let h = 0; h < 2; h++) { const x = ir.getChannelData(h); for (let i = 0; i < L; i++) x[i] = (random() * 2 - 1) * (1 - i / L) ** 4; } this.sala = c.createConvolver(); this.sala.buffer = ir; const g = c.createGain(); g.gain.value = .22; this.sala.connect(g).connect(m);
    // la masa: ruido grave que sigue a lo que se estira
    this.mg = c.createGain(); this.mg.gain.value = 0; this.mf = c.createBiquadFilter(); this.mf.type = 'bandpass'; this.mf.frequency.value = 300; this.mf.Q.value = 2.5; const r = c.createBufferSource(); r.buffer = b; r.loop = true; r.connect(this.mf).connect(this.mg).connect(m); r.start(); }
  cambia() { this.on = !this.on; this.m?.gain.setTargetAtTime(this.on ? .9 : 0, this.c.currentTime, .02); return this.on; }
  tono(f0, f1, a, d, { cu = 0, tipo = 'sine', sube = .002, sala = 0 } = {}) { const c = this.c; if (!c) return; const t = c.currentTime + cu, o = c.createOscillator(), g = c.createGain(); o.type = tipo; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(max(20, f1), t + d); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(a, t + sube); g.gain.exponentialRampToValueAtTime(1e-4, t + sube + d); o.connect(g).connect(this.m); if (sala) g.connect(this.sala); o.start(t); o.stop(t + sube + d + .05); }
  aire(tipo, f0, f1, q, a, d, { cu = 0, sube = .001, sala = 0 } = {}) { const c = this.c; if (!c) return; const t = c.currentTime + cu, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.b; f.type = tipo; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(max(30, f1), t + d); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(a, t + sube); g.gain.exponentialRampToValueAtTime(1e-4, t + sube + d); s.connect(f).connect(g).connect(this.m); if (sala) g.connect(this.sala); s.start(t, random() * 1.5); s.stop(t + sube + d + .05); }

  // el espagueti: k es lo largo del trozo, que da la nota
  crac(cu = 0, k = .5, a = 1) { this.aire('highpass', 2600, 1800, .7, .8 * a, .018, { cu, sala: 1 }); this.aire('bandpass', 1500 + 900 * (1 - k), 900, 3, .9 * a, .035, { cu, sala: 1 }); this.tono(2100 - 900 * k, 1500 - 600 * k, .22 * a, .05, { cu, tipo: 'triangle', sala: 1 }); }
  lento(k) { this.tono(150 - 70 * k, 32, .8, .9, { sala: 1 }); this.aire('lowpass', 1500, 90, 1, .7, .6, { sala: 1 }); this.aire('bandpass', 520 - 240 * k, 180, 5, .5, .5, { cu: .02, sala: 1 }); }
  frena() { this.tono(900, 45, .35, .7, { sala: 1 }); this.aire('lowpass', 2600, 80, 1, .3, 1.1, { sube: .04 }); }
  vuelve(n) { this.aire('lowpass', 200, 5000, .7, .35, .04, { sube: .22 }); for (let i = 0; i < n; i++) this.crac(.24 + i * .011 + random() * .006, random(), .8); }
  cruje(v) { if (random() < v) this.aire('bandpass', 2400 + random() * 2600, 1800, 9, .05 + .1 * random(), .012); }
  palito(f, k) { this.tono(1700 + 1500 * (1 - k), 1500 + 1300 * (1 - k), .16 * f, .05, { tipo: 'triangle', sala: 1 }); this.aire('bandpass', 2600, 1500, 3, .25 * f, .02); }
  // el alambre
  quejido(g, can) { if (!this.c || (this.u += g * 26) < 1) return; this.u = 0; const f = 620 + random() * 240 - can * 160; this.tono(f, f * .94, .05, .05, { tipo: 'sawtooth' }); this.aire('bandpass', f * 3.1, f * 2.7, 14, .22, .04); }
  toing(a) { for (const [m, b] of [[1, .3], [2.76, .16], [5.4, .07]]) this.tono(205 * m, 203 * m, b * a, .5 / m ** .4, { sala: 1 }); }
  tac() { this.aire('highpass', 3200, 2000, .7, .9, .014, { sala: 1 }); this.tono(1250, 700, .5, .05, { tipo: 'square' }); for (const [f, a, d] of [[2310, .3, .35], [5120, .16, .25], [8340, .08, .15]]) this.tono(f, f * .998, a, d, { sala: 1 }); }
  tintin(f) { const k = .9 + random() * .25; for (const [q, a, d] of [[3150, .24, .3], [6870, .13, .2], [10400, .06, .12]]) this.tono(q * k, q * k * .999, a * f, d, { sube: .0005, sala: 1 }); }
  // la masa
  masa(v) { if (!this.c) return; const t = this.c.currentTime; this.mg.gain.setTargetAtTime(min(.16, v * .06), t, .05); this.mf.frequency.setTargetAtTime(220 + min(1, v) * 420, t, .08); }
  seco() { this.aire('bandpass', 1300, 700, 1.4, 1.2, .03, { sala: 1 }); this.tono(420, 120, .8, .07, { sala: 1 }); this.aire('highpass', 3500, 2500, .7, .5, .012); }
  hilo() { this.tono(520, 980, .18, .05); this.aire('bandpass', 1800, 2600, 4, .12, .03); }
  plof(f) { this.tono(130, 48, .7 * f, .14); this.aire('lowpass', 700, 150, 1, .5 * f, .09); }
  aprieta() { this.tono(310, 150, .3, .05, { tipo: 'triangle' }); this.aire('bandpass', 1900, 900, 3, .35, .03, { sala: 1 }); }
}
