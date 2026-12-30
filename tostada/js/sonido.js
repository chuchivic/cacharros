// Todo calculado: la tostadora, el roce, el aire de la caída, el plof de la mantequilla y el ratón.
const { random, min, max } = Math;
export class Sonido {
  constructor() { this.on = true; }
  abre() {
    if (this.c) { if (this.c.state == 'suspended') this.c.resume(); return; } const C = window.AudioContext || window.webkitAudioContext; if (!C) return; const c = this.c = new C(); this.m = c.createGain(); this.m.gain.value = this.on ? .85 : 0; const k = c.createDynamicsCompressor(); k.threshold.value = -16; this.m.connect(k); k.connect(c.destination);
    const n = c.sampleRate * 2, b = this.ruido = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = random() * 2 - 1;
    const lazo = (f, q) => { const s = c.createBufferSource(), F = c.createBiquadFilter(), g = c.createGain(); s.buffer = b; s.loop = true; F.type = 'bandpass'; F.frequency.value = f; F.Q.value = q; g.gain.value = 0; s.connect(F).connect(g).connect(this.m); s.start(0, random()); return { g: g.gain, f: F.frequency }; }; this.roce = lazo(2300, .8); this.viento = lazo(300, 1.4);
  }
  calla() { this.on = !this.on; if (this.c) this.m.gain.setTargetAtTime(this.on ? .85 : 0, this.c.currentTime, .03); return this.on; }
  tono(f0, f1, v, d, { cu = 0, sube = .003, tipo = 'sine' } = {}) { const c = this.c; if (!c) return; const T = c.currentTime + cu, o = c.createOscillator(), g = c.createGain(); o.type = tipo; o.frequency.setValueAtTime(f0, T); o.frequency.exponentialRampToValueAtTime(f1, T + d * .6); g.gain.setValueAtTime(0, T); g.gain.linearRampToValueAtTime(v, T + sube); g.gain.exponentialRampToValueAtTime(1e-4, T + d); o.connect(g).connect(this.m); o.start(T); o.stop(T + d + .05); }
  aire(tipo, f0, f1, q, v, d, { cu = 0, sube = .003 } = {}) { const c = this.c; if (!c) return; const T = c.currentTime + cu, s = c.createBufferSource(), F = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.ruido; F.type = tipo; F.Q.value = q; F.frequency.setValueAtTime(f0, T); F.frequency.exponentialRampToValueAtTime(f1, T + d); g.gain.setValueAtTime(0, T); g.gain.linearRampToValueAtTime(v, T + sube); g.gain.exponentialRampToValueAtTime(1e-4, T + d); s.connect(F).connect(g).connect(this.m); s.start(T, random()); s.stop(T + d + .05); }
  sigue(roza, cae) { const c = this.c; if (!c) return; const T = c.currentTime; this.roce.g.setTargetAtTime(min(.16, roza * .35), T, .03); this.viento.g.setTargetAtTime(min(.3, cae * .07), T, .06); this.viento.f.setTargetAtTime(220 + cae * 130, T, .06); }
  clac() { this.aire('highpass', 2500, 1800, .8, .3, .04); this.tono(1650, 1600, .12, .22, { sube: .001 }); this.tono(2480, 2400, .07, .3, { sube: .001 }); this.tono(170, 90, .4, .09); }
  posa() { this.aire('bandpass', 1500, 700, 1, .25, .05); this.tono(210, 120, .2, .06); }
  unta() { this.aire('bandpass', 700, 1300, 2, .1, .16, { sube: .05 }); }
  // por la mantequilla: un golpe sordo y húmedo; por el pan: seco y crujiente
  plof(f) { const v = min(1, .35 + f * .12); this.tono(190, 48, .75 * v, .2); this.aire('lowpass', 900, 160, 1.2, .7 * v, .16); this.aire('bandpass', 420, 1500, 5, .32 * v, .13, { cu: .035, sube: .03 }); }
  crac(f) { const v = min(1, .3 + f * .12); this.tono(320, 130, .35 * v, .07); for (let k = 0; k < 6; k++) this.aire('bandpass', 1500 + random() * 2600, 900, 1.6, v * (.12 + random() * .25), .03, { cu: k * .014 + random() * .012, sube: .001 }); }
  sube(alto) { this.tono(150 + alto * 95, 165 + alto * 100, .1, .07, { tipo: 'triangle' }); this.aire('bandpass', 900 + alto * 300, 700, 3, .09, .035); }
  premio() { [0, 4, 7, 12].forEach((s, i) => { const f = 587 * 2 ** (s / 12); this.tono(f, f, .11, .6, { cu: i * .09, tipo: 'triangle' }); }); }
  chilla() { for (const cu of [0, .11]) this.tono(2900 + random() * 300, 3700, .05, .07, { cu, sube: .012 }); }
  pasitos() { this.aire('highpass', 3500, 3000, 1, .045, .012); }
}
