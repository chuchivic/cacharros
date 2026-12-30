// Todo calculado: el mar, las gaviotas de día, los grillos de noche, una nota al llegar la pleamar, los muelles y el Sol.
const { random, min, max } = Math;
export class Sonido {
  constructor() { this.on = true; this.g = 3; }
  abre() {
    if (this.c) { if (this.c.state == 'suspended') this.c.resume(); return; } const C = window.AudioContext || window.webkitAudioContext; if (!C) return; const c = this.c = new C(); this.m = c.createGain(); this.m.gain.value = this.on ? .85 : 0; const k = c.createDynamicsCompressor(); k.threshold.value = -16; this.m.connect(k); k.connect(c.destination);
    const n = c.sampleRate * 3, b = this.ruido = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = random() * 2 - 1;
    this.fondo = c.createGain(); this.fondo.gain.value = 0; this.fondo.connect(this.m); for (const [f, v] of [[65.4, .5], [98, .3], [130.9, .22], [196.3, .08]]) { const o = c.createOscillator(), g = c.createGain(), l = c.createOscillator(), lg = c.createGain(); o.frequency.value = f; g.gain.value = v; l.frequency.value = .05 + random() * .09; lg.gain.value = v * .5; l.connect(lg).connect(g.gain); o.connect(g).connect(this.fondo); o.start(); l.start(); }
    const s = c.createBufferSource(), F = this.fMar = c.createBiquadFilter(), g = this.mar = c.createGain(), l = c.createOscillator(), lg = this.vaiven = c.createGain(); s.buffer = b; s.loop = true; F.type = 'lowpass'; F.frequency.value = 480; g.gain.value = 0; l.frequency.value = .16; lg.gain.value = 0; l.connect(lg).connect(g.gain); s.connect(F).connect(g).connect(this.m); s.start(); l.start();
    const gr = this.grillos = c.createGain(), o = c.createOscillator(), p = c.createGain(), t = c.createOscillator(), q = c.createGain(), r = c.createOscillator(); gr.gain.value = 0; o.frequency.value = 4300; p.gain.value = .5; t.type = 'square'; t.frequency.value = 17; q.gain.value = .5; r.frequency.value = .9; const rg = c.createGain(), e = c.createGain(); rg.gain.value = .5; e.gain.value = .5; t.connect(q).connect(p.gain); r.connect(rg).connect(e.gain); o.connect(p).connect(e).connect(gr).connect(this.m); o.start(); t.start(); r.start();
  }
  calla() { this.on = !this.on; if (this.c) this.m.gain.setTargetAtTime(this.on ? .85 : 0, this.c.currentTime, .03); return this.on; }
  tono(f0, f1, v, d, { cu = 0, sube = .003, tipo = 'sine' } = {}) { const c = this.c; if (!c) return; const T = c.currentTime + cu, o = c.createOscillator(), g = c.createGain(); o.type = tipo; o.frequency.setValueAtTime(f0, T); o.frequency.exponentialRampToValueAtTime(f1, T + d * .6); g.gain.setValueAtTime(0, T); g.gain.linearRampToValueAtTime(v, T + sube); g.gain.exponentialRampToValueAtTime(1e-4, T + d); o.connect(g).connect(this.m); o.start(T); o.stop(T + d + .05); }
  aire(tipo, f0, f1, q, v, d, { cu = 0, sube = .003 } = {}) { const c = this.c; if (!c) return; const T = c.currentTime + cu, s = c.createBufferSource(), F = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.ruido; F.type = tipo; F.Q.value = q; F.frequency.setValueAtTime(f0, T); F.frequency.exponentialRampToValueAtTime(f1, T + d); g.gain.setValueAtTime(0, T); g.gain.linearRampToValueAtTime(v, T + sube); g.gain.exponentialRampToValueAtTime(1e-4, T + d); s.connect(F).connect(g).connect(this.m); s.start(T, random()); s.stop(T + d + .05); }
  // cerca: 1 en el puerto, 0 en el espacio; n: altura del agua de 0 a 1; corre: lo deprisa que cambia; noche: 0 a 1
  sigue(dt, cerca, n, corre, noche) {
    const c = this.c; if (!c) return; const T = c.currentTime, k = .35 + .65 * cerca, v = k * (.07 + .07 * n + min(.16, corre * .10)); this.fondo.gain.setTargetAtTime(.075 * (1 - cerca) + .006, T, .6); this.mar.gain.setTargetAtTime(v, T, .25); this.vaiven.gain.setTargetAtTime(v * .55, T, .3); this.fMar.frequency.setTargetAtTime(420 + 420 * n + min(800, corre * 420), T, .25); this.grillos.gain.setTargetAtTime(.011 * noche * cerca, T, .4);
    this.g -= dt; if (this.g < 0) { this.g = 4 + random() * 7; if (noche < .3 && cerca > .5) this.gaviota(); }
  }
  gaviota() { const n = 2 + (random() * 3 | 0), f = 900 + random() * 250; for (let i = 0; i < n; i++) { this.tono(f * 1.25, f * .82, .022, .3, { cu: i * .27, sube: .05, tipo: 'sawtooth' }); this.tono(f * 2.5, f * 1.66, .012, .26, { cu: i * .27, sube: .05 }); } }
  hora(k) { this.tono(k ? 760 : 620, k ? 700 : 560, .035, .07, { tipo: 'triangle' }); }
  pleamar(alta) { (alta ? [0, 7, 12] : [0, -5]).forEach((s, i) => { const f = 392 * 2 ** (s / 12); this.tono(f, f, .085, 1.4, { cu: i * .11, sube: .015 }); this.tono(f * 2, f * 2, .02, .9, { cu: i * .11, sube: .01 }); }); }
  cruje() { this.tono(150, 96, .06, .28, { tipo: 'sawtooth', sube: .03 }); this.aire('bandpass', 700, 380, 6, .10, .22); }
  coge() { this.tono(330, 440, .08, .12); }
  suelta() { this.tono(440, 330, .08, .16); }
  muelle(v) { this.tono(120 + 90 * v, 210 + 170 * v, .07, .45, { tipo: 'triangle', sube: .01 }); }
  junta() { this.aire('lowpass', 900, 200, .8, .25, .5); this.tono(190, 90, .2, .4); }
  sol() { [0, 4, 7, 11].forEach((s, i) => { const f = 196 * 2 ** (s / 12); this.tono(f, f, .06, 2.6, { cu: i * .09, sube: .5 }); }); }
}
