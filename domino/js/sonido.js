// Todo calculado: un clic por ficha, más grave cuanto más grande; de seguido, un traqueteo. Campanas y el retumbar de la última.
const { random, exp, sin, PI, min, max } = Math;
export class Sonido {
  constructor() { this.on = true; this.t = {}; this.voces = 0; }
  abre() {
    if (this.c) { if (this.c.state == 'suspended') this.c.resume(); return; } const C = window.AudioContext || window.webkitAudioContext; if (!C) return; const c = this.c = new C(); this.m = c.createGain(); this.m.gain.value = this.on ? .9 : 0; const k = c.createDynamicsCompressor(); k.threshold.value = -14; k.ratio.value = 6; this.m.connect(k); k.connect(c.destination);
    const buf = (s, f) => { const n = c.sampleRate * s | 0, b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = f(i / c.sampleRate); return b; }; this.ruido = buf(2, () => random() * 2 - 1);
    // un clic: chasquido, dos modos de madera lacada y un golpe seco debajo
    this.clics = Array.from({ length: 8 }, () => { const a = 2500 + random() * 700, b = a * (1.62 + random() * .2), g = 620 + random() * 120; let lp = 0; return buf(.09, t => { lp += (random() * 2 - 1 - lp) * .6; return (sin(2 * PI * a * t) * exp(-t * 150) * .5 + sin(2 * PI * b * t) * exp(-t * 260) * .28 + sin(2 * PI * g * t) * exp(-t * 95) * .4 + lp * exp(-t * 700) * .9) * min(1, t * 9000); }); });
    // la sala: el traqueteo deja una cola corta
    const eco = c.createConvolver(), largo = c.sampleRate * .9 | 0, ir = c.createBuffer(2, largo, c.sampleRate); for (const q of [0, 1]) { const d = ir.getChannelData(q); let lp = 0; for (let i = 0; i < largo; i++) { lp += (random() * 2 - 1 - lp) * .35; d[i] = lp * exp(-i / largo * 6.5); } } eco.buffer = ir; this.eco = c.createGain(); this.eco.gain.value = .22; this.eco.connect(eco).connect(this.m);
  }
  calla() { this.on = !this.on; if (this.c) this.m.gain.setTargetAtTime(this.on ? .9 : 0, this.c.currentTime, .03); return this.on; }
  libre(q, s) { if (!this.c || this.c.currentTime < (this.t[q] || 0)) return false; this.t[q] = this.c.currentTime + s; return true; }
  tono(f0, f1, v, d, { cu = 0, sube = .003, tipo = 'sine' } = {}) { const c = this.c; if (!c) return; const T = c.currentTime + cu, o = c.createOscillator(), g = c.createGain(); o.type = tipo; o.frequency.setValueAtTime(f0, T); o.frequency.exponentialRampToValueAtTime(f1, T + d * .6); g.gain.setValueAtTime(0, T); g.gain.linearRampToValueAtTime(v, T + sube); g.gain.exponentialRampToValueAtTime(1e-4, T + d); o.connect(g); g.connect(this.m); g.connect(this.eco); o.start(T); o.stop(T + d + .05); }
  aire(tipo, f0, f1, q, v, d, { cu = 0, sube = .003 } = {}) { const c = this.c; if (!c) return; const T = c.currentTime + cu, s = c.createBufferSource(), F = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.ruido; F.type = tipo; F.Q.value = q; F.frequency.setValueAtTime(f0, T); F.frequency.exponentialRampToValueAtTime(f1, T + d); g.gain.setValueAtTime(0, T); g.gain.linearRampToValueAtTime(v, T + sube); g.gain.exponentialRampToValueAtTime(1e-4, T + d); s.connect(F).connect(g).connect(this.m); s.start(T, random()); s.stop(T + d + .05); }
  // k: tamaño. La frecuencia baja con él, como en las de verdad, aunque menos: si no, las grandes no se oirían en un móvil
  clic(k, fuerza, suelo, lento = 1) {
    if (!this.libre(suelo ? 'suelo' : 'clic', .009) || this.voces > 26) return; const c = this.c, s = c.createBufferSource(), g = c.createGain(), v = min(1, .12 + fuerza / (70 * k ** .5)) * min(1.6, k ** .3); s.buffer = this.clics[random() * 8 | 0]; s.playbackRate.value = k ** -.62 * (suelo ? .62 : 1) * (.93 + random() * .14) * (lento < .7 ? .8 : 1); g.gain.value = v * (suelo ? .28 : .5); s.connect(g); g.connect(this.m); g.connect(this.eco); this.voces++; s.onended = () => this.voces--; s.start();
    if (k > 3 && !suelo) this.tono(260 / k ** .55, 150 / k ** .55, min(.5, .07 * k ** .5), .12 * k ** .4); }
  pon(i) { if (!this.libre('pon', .02)) return; const c = this.c, s = c.createBufferSource(), g = c.createGain(); s.buffer = this.clics[i % 8]; s.playbackRate.value = .8 + (i % 12) * .025; g.gain.value = .2; s.connect(g); g.connect(this.m); g.connect(this.eco); s.start(c.currentTime + .1); /* cuando toca la mesa */ }
  campana(k, i = 0) { const f = 1180 * k ** -.8 * (i ? 1.189 : 1), d = k > 5 ? 5 : 2.2; [[1, .3, 1], [2.01, .16, .7], [2.76, .14, .5], [4.1, .07, .3], [5.43, .05, .2], [.5, k > 5 ? .22 : .03, 1.2]].forEach(([q, v, l]) => this.tono(f * q, f * q * .999, v, d * l, { sube: .002 })); this.aire('highpass', 3500, 2500, .7, .12, .03); }
  retumba() { this.tono(74, 31, .95, 2.1, { sube: .004 }); this.tono(140, 52, .5, .9); this.aire('lowpass', 900, 90, .7, 1, 1.1); this.aire('bandpass', 1500, 400, .8, .4, .25); for (let k = 0; k < 9; k++) this.aire('bandpass', 900 + random() * 1500, 500, 3, .13 * random(), .06, { cu: .12 + k * .06 + random() * .05 }); } // y lo que tiembla en la mesa
  levanta(n) { const m = min(14, n); for (let i = 0; i < m; i++) this.aire('bandpass', 1300 + i * 90, 1700 + i * 90, 4, .1, .04, { cu: .15 + i * .05 }); }
  quita() { this.aire('bandpass', 1800, 700, 2, .25, .09); }
}
