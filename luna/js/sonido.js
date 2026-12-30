// Todo calculado: el fondo del espacio, una nota por Tierra, el destello, el mar y la campana.
const { random, min, max } = Math, ESCALA = [0, 2, 4, 7, 9];
export class Sonido {
  constructor() { this.on = true; }
  abre() {
    if (this.c) { if (this.c.state == 'suspended') this.c.resume(); return; } const C = window.AudioContext || window.webkitAudioContext; if (!C) return; const c = this.c = new C(); this.m = c.createGain(); this.m.gain.value = this.on ? .85 : 0; const k = c.createDynamicsCompressor(); k.threshold.value = -16; this.m.connect(k); k.connect(c.destination);
    const n = c.sampleRate * 3, b = this.ruido = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = random() * 2 - 1;
    this.fondo = c.createGain(); this.fondo.gain.value = 0; this.fondo.connect(this.m); for (const [f, v] of [[65.4, .5], [98, .3], [130.9, .22], [196.3, .08]]) { const o = c.createOscillator(), g = c.createGain(), l = c.createOscillator(), lg = c.createGain(); o.frequency.value = f; g.gain.value = v; l.frequency.value = .05 + random() * .09; lg.gain.value = v * .5; l.connect(lg).connect(g.gain); o.connect(g).connect(this.fondo); o.start(); l.start(); }
    const s = c.createBufferSource(), F = this.fMar = c.createBiquadFilter(), g = this.mar = c.createGain(), l = c.createOscillator(), lg = this.vaiven = c.createGain(); s.buffer = b; s.loop = true; F.type = 'lowpass'; F.frequency.value = 480; g.gain.value = 0; l.frequency.value = .13; lg.gain.value = 0; l.connect(lg).connect(g.gain); s.connect(F).connect(g).connect(this.m); s.start(); l.start();
  }
  calla() { this.on = !this.on; if (this.c) this.m.gain.setTargetAtTime(this.on ? .85 : 0, this.c.currentTime, .03); return this.on; }
  tono(f0, f1, v, d, { cu = 0, sube = .003, tipo = 'sine' } = {}) { const c = this.c; if (!c) return; const T = c.currentTime + cu, o = c.createOscillator(), g = c.createGain(); o.type = tipo; o.frequency.setValueAtTime(f0, T); o.frequency.exponentialRampToValueAtTime(f1, T + d * .6); g.gain.setValueAtTime(0, T); g.gain.linearRampToValueAtTime(v, T + sube); g.gain.exponentialRampToValueAtTime(1e-4, T + d); o.connect(g).connect(this.m); o.start(T); o.stop(T + d + .05); }
  aire(tipo, f0, f1, q, v, d, { cu = 0, sube = .003 } = {}) { const c = this.c; if (!c) return; const T = c.currentTime + cu, s = c.createBufferSource(), F = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.ruido; F.type = tipo; F.Q.value = q; F.frequency.setValueAtTime(f0, T); F.frequency.exponentialRampToValueAtTime(f1, T + d); g.gain.setValueAtTime(0, T); g.gain.linearRampToValueAtTime(v, T + sube); g.gain.exponentialRampToValueAtTime(1e-4, T + d); s.connect(F).connect(g).connect(this.m); s.start(T, random()); s.stop(T + d + .05); }
  // espacio: 0 a 1; agua: 0 a 1, cuánto ha subido; corre: lo deprisa que sube
  sigue(espacio, agua, corre) { const c = this.c; if (!c) return; const T = c.currentTime, v = (1 - espacio) * (.10 + .10 * agua + min(.22, corre * .05)); this.fondo.gain.setTargetAtTime(.075 * espacio + .02, T, .6); this.mar.gain.setTargetAtTime(v, T, .3); this.vaiven.gain.setTargetAtTime(v * .55, T, .3); this.fMar.frequency.setTargetAtTime(420 + 500 * agua + min(700, corre * 160), T, .3); }
  nota(k) { const f = 220 * 2 ** ((ESCALA[k % 5] + 12 * (k / 5 | 0)) / 12 * .62); this.tono(f, f, .2, .5); this.tono(f * 2.01, f * 2, .05, .25); this.aire('bandpass', f * 4, f * 2, 3, .06, .03); }
  bota() { this.tono(420, 130, .25, .4, { tipo: 'triangle' }); }
  coge() { this.tono(330, 440, .09, .12); }
  suelta() { this.tono(440, 330, .09, .16); }
  llega() { [0, 7, 12, 16].forEach((s, i) => { const f = 392 * 2 ** (s / 12); this.tono(f, f, .1, 1.3, { cu: i * .1, sube: .02 }); }); }
  destello() { this.tono(1900, 2400, .06, .18); }
  toca() { this.tono(2400, 2390, .08, .7); }
  rompe() { this.aire('lowpass', 700, 60, .8, .8, 2.4); this.tono(70, 28, .7, 1.6); for (let k = 0; k < 9; k++) this.aire('bandpass', 300 + random() * 900, 150, 1.5, .2 * random() + .08, .25, { cu: .1 + random() * 1.1 }); }
  campana() { for (const [f, v, d] of [[523, .12, 2.6], [628, .06, 1.8], [1046, .05, 1.4], [1571, .025, .8]]) this.tono(f, f, v, d, { sube: .004 }); }
}
