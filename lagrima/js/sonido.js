// Todo el sonido, calculado: la gota que entra en el agua, el vidrio contra el acero, los alicates y la rotura a cámara lenta.
const { random, min, max } = Math;
export class Sonido {
  constructor() { this.on = true; }
  abre() { if (this.c) { if (this.c.state != 'running' && !document.hidden) this.c.resume(); return; } const A = window.AudioContext || window.webkitAudioContext; if (!A) return;
    const c = this.c = new A, m = this.m = c.createGain(), k = c.createDynamicsCompressor(); k.threshold.value = -14; k.ratio.value = 4; m.gain.value = this.on ? .9 : 0; m.connect(k).connect(c.destination);
    const n = c.sampleRate * 2, b = this.b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = random() * 2 - 1;
    // una sala: un eco corto hecho con ruido que se apaga
    const L = c.sampleRate * 2.2, ir = c.createBuffer(2, L, c.sampleRate); for (let ch = 0; ch < 2; ch++) { const x = ir.getChannelData(ch); for (let i = 0; i < L; i++) x[i] = (random() * 2 - 1) * (1 - i / L) ** 3.2; }
    this.sala = c.createConvolver(); this.sala.buffer = ir; const sg = c.createGain(); sg.gain.value = .45; this.sala.connect(sg).connect(m);
    // el crujido que crece durante la grieta y el zumbido que sube
    this.zum = c.createGain(); this.zum.gain.value = 0; this.zo = c.createOscillator(); this.zo.type = 'sawtooth'; this.zo.frequency.value = 40; this.zf = c.createBiquadFilter(); this.zf.type = 'lowpass'; this.zf.frequency.value = 200; this.zf.Q.value = 6; this.zo.connect(this.zf).connect(this.zum).connect(m); this.zum.connect(this.sala); this.zo.start();
    this.sil = c.createGain(); this.sil.gain.value = 0; const rs = c.createBufferSource(); rs.buffer = b; rs.loop = true; const rf = c.createBiquadFilter(); rf.type = 'bandpass'; rf.frequency.value = 500; rf.Q.value = .7; this.rf = rf; rs.connect(rf).connect(this.sil).connect(m); rs.start(); }
  calla() { this.on = !this.on; this.m?.gain.setTargetAtTime(this.on ? .9 : 0, this.c.currentTime, .02); return this.on; }
  tono(f0, f1, a, d, { cu = 0, tipo = 'sine', sube = .003, sala = 0 } = {}) { const c = this.c; if (!c) return; const t = c.currentTime + cu, o = c.createOscillator(), g = c.createGain(); o.type = tipo; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(max(20, f1), t + d); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(a, t + sube); g.gain.exponentialRampToValueAtTime(1e-4, t + sube + d); o.connect(g).connect(this.m); if (sala) g.connect(this.sala); o.start(t); o.stop(t + sube + d + .05); }
  aire(tipo, f0, f1, q, a, d, { cu = 0, sube = .002, sala = 0 } = {}) { const c = this.c; if (!c) return; const t = c.currentTime + cu, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.b; f.type = tipo; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(max(30, f1), t + d); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(a, t + sube); g.gain.exponentialRampToValueAtTime(1e-4, t + sube + d); s.connect(f).connect(g).connect(this.m); if (sala) g.connect(this.sala); s.start(t, random() * 1.5); s.stop(t + sube + d + .05); }

  // la gota: se despega de la caña, cae al agua y hierve
  despega() { this.tono(240, 120, .12, .25, { tipo: 'triangle' }); }
  chof() { this.aire('lowpass', 1200, 300, 1, .5, .12); this.aire('highpass', 4200, 1800, .6, .55, 2.4, { sube: .02 }); this.tono(90, 50, .4, .2); for (let i = 0; i < 40; i++) this.aire('bandpass', 600 + random() * 2400, 300 + random() * 300, 8, .05 + random() * .12, .04, { cu: .05 + random() ** 1.6 * 3 }); }
  hierve(v) { if (random() < v * .5) this.aire('bandpass', 700 + random() * 2600, 400, 9, .02 + .08 * v * random(), .03); }
  saca() { this.aire('bandpass', 900, 400, 2, .2, .2); this.tono(2800, 2790, .05, .3, { cu: .25, sala: 1 }); }
  // vidrio contra acero: el tin del vidrio, el clang del taco y el golpe
  golpe(maza) { const k = maza ? .62 : 1; this.tono(55 * k, 35, .9, .25); this.aire('lowpass', 2400, 300, 1, .5, .09);
    for (const [f, a, d] of [[2950, .16, .5], [4610, .11, .4], [7130, .07, .25], [9800, .04, .15]]) this.tono(f, f * .998, a, d, { sube: .001, sala: 1 });
    for (const [f, a, d] of [[612, .2, 1.8], [1450, .16, 1.4], [2480, .1, 1.1], [3730, .06, .8]]) this.tono(f * k, f * k * .995, a * (maza ? 1.4 : 1), d, { sube: .001, sala: 1 }); }
  aprieta(d) { const c = this.c; if (!c) return; const t = c.currentTime, o = c.createOscillator(), f = c.createBiquadFilter(), g = c.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(90, t); o.frequency.linearRampToValueAtTime(140, t + d); f.type = 'bandpass'; f.frequency.setValueAtTime(1800, t); f.frequency.linearRampToValueAtTime(3200, t + d); f.Q.value = 7; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.12, t + d * .8); g.gain.linearRampToValueAtTime(0, t + d); o.connect(f).connect(g).connect(this.m); o.start(t); o.stop(t + d + .05); }
  // el chasquido y el frenazo del tiempo
  chasca() { this.aire('highpass', 6000, 3000, 1, .7, .02); this.tono(3400, 2600, .25, .05, { sala: 1 }); this.tono(1400, 40, .5, 1.3, { cu: .05, sala: 1 }); this.aire('lowpass', 3000, 60, 1, .45, 1.4, { cu: .04, sube: .05, sala: 1 }); this.tono(60, 30, .6, 1.6, { cu: .05 }); }
  // k: de 0 a 1, lo que lleva recorrido el frente
  grieta(k, dt) { const c = this.c; if (!c) return; const T = c.currentTime; this.zum.gain.setTargetAtTime(.04 + k * .16, T, .05); this.zo.frequency.setTargetAtTime(38 + k * k * 90, T, .05); this.zf.frequency.setTargetAtTime(160 + k * k * 1900, T, .05); this.sil.gain.setTargetAtTime(.03 + k * .14, T, .05); this.rf.frequency.setTargetAtTime(300 + k * 1500, T, .05);
    const n = dt * (30 + k * 220); for (let i = 0; i < n; i++) if (random() < n - i) { const f = 300 + random() * (700 + k * 3800); this.aire('bandpass', f, f * .7, 4, (.04 + random() * .12) * (.4 + k), .02 + random() * .04, { cu: random() * dt, sube: .001, sala: random() < .3 ? 1 : 0 }); } }
  calma() { const c = this.c; if (!c) return; const T = c.currentTime; this.zum.gain.setTargetAtTime(0, T, .02); this.sil.gain.setTargetAtTime(0, T, .02); }
  // la cabeza revienta, a cámara lenta: todo grave y largo
  pum() { this.calma(); this.tono(95, 22, 1.2, 2.2, { sube: .001 }); this.tono(48, 20, .8, 2.6, { sube: .01 }); this.aire('lowpass', 5000, 90, .6, 1, 1.9, { sube: .002, sala: 1 }); this.aire('bandpass', 1800, 260, .8, .5, 1.4, { sube: .004, sala: 1 }); for (let i = 0; i < 26; i++) { const f = 500 + random() * 1600; this.tono(f, f * .8, .02 + random() * .04, .4 + random() * .8, { cu: random() * 1.3, sube: .02, sala: 1 }); } this.aire('highpass', 500, 5000, .7, .3, .5, { cu: 1.2, sube: .45 }); }
  // y el tiempo vuelve de golpe: el estallido de verdad y la lluvia de cristal
  vuelve() { this.tono(140, 34, 1, .5, { sube: .001 }); this.aire('highpass', 1800, 5000, .6, 1, .35, { sube: .001, sala: 1 }); this.aire('lowpass', 9000, 500, .5, .9, .4, { sube: .001, sala: 1 }); for (let i = 0; i < 110; i++) { const f = 2600 + random() * 7400; this.tono(f, f * .99, .015 + random() * .06, .04 + random() * .22, { cu: .06 + random() ** 1.7 * 2.6, sube: .001, sala: random() < .4 ? 1 : 0 }); } }
  // al rebobinar, el estallido al revés
  sorbe() { this.aire('lowpass', 200, 6000, .6, .7, .06, { sube: .5, sala: 1 }); this.tono(40, 160, .6, .06, { sube: .45 }); }
  sigue() { this.tono(660, 880, .1, .09, { tipo: 'triangle' }); }
}
