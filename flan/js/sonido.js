// Todo el sonido se calcula: el blop del molde, el golpe blando, el chupetón, el plato y la guinda.
export class Sonido {
  constructor() { this.on = true; this.t = {}; }
  abre() {
    if (this.c) { if (this.c.state == 'suspended') this.c.resume(); return; } const C = window.AudioContext || window.webkitAudioContext; if (!C) return; const c = this.c = new C(); this.m = c.createGain(); this.m.gain.value = this.on ? .9 : 0; const k = c.createDynamicsCompressor(); this.m.connect(k); k.connect(c.destination);
    const n = c.sampleRate * 2, b = this.ruido = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
  }
  calla() { this.on = !this.on; if (this.c) this.m.gain.setTargetAtTime(this.on ? .9 : 0, this.c.currentTime, .03); return this.on; }
  libre(q, s) { if (!this.c || this.c.currentTime < (this.t[q] || 0)) return false; this.t[q] = this.c.currentTime + s; return true; } // que no suenen dos iguales pegados
  tono(f0, f1, v, d, { cu = 0, sube = .004, tipo = 'sine', curva = .5 } = {}) { const c = this.c; if (!c) return; const T = c.currentTime + cu, o = c.createOscillator(), g = c.createGain(); o.type = tipo; o.frequency.setValueAtTime(f0, T); o.frequency.exponentialRampToValueAtTime(f1, T + d * curva); g.gain.setValueAtTime(0, T); g.gain.linearRampToValueAtTime(v, T + sube); g.gain.exponentialRampToValueAtTime(1e-4, T + d); o.connect(g).connect(this.m); o.start(T); o.stop(T + d + .05); }
  aire(tipo, f0, f1, q, v, d, { cu = 0, sube = .004 } = {}) { const c = this.c; if (!c) return; const T = c.currentTime + cu, s = c.createBufferSource(), F = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.ruido; F.type = tipo; F.Q.value = q; F.frequency.setValueAtTime(f0, T); F.frequency.exponentialRampToValueAtTime(f1, T + d); g.gain.setValueAtTime(0, T); g.gain.linearRampToValueAtTime(v, T + sube); g.gain.exponentialRampToValueAtTime(1e-4, T + d); s.connect(F).connect(g).connect(this.m); s.start(T, Math.random()); s.stop(T + d + .05); }
  // m: lo que pesa. Cuanto más, más grave
  blop(m = 1) { const k = m ** -.3; this.aire('bandpass', 380 * k, 900 * k, 3, .35, .2, { sube: .12 }); this.tono(130 * k, 430 * k, .7, .17, { cu: .13, curva: .55 }); this.tono(260 * k, 840 * k, .16, .12, { cu: .14 }); }
  golpe(f, m = 1) { if (!this.libre('golpe', .07)) return; const v = Math.min(1, f * .42), k = m ** -.28; if (v < .03) return; this.tono(165 * k, 62 * k, .85 * v, .2 + .1 * v); this.tono(330 * k, 150 * k, .4 * v, .12); this.aire('lowpass', 900 * k * (.5 + v), 180, .7, .8 * v, .13 + .08 * v); this.aire('bandpass', 1500, 700, 2.5, .22 * v, .09, { cu: .012 }); }
  toque(m = 1, f = 1) { const k = m ** -.3; this.tono(300 * k, 170 * k, .7 * f, .14); this.aire('bandpass', 900 * k, 420, 2, .4 * f, .08); this.tono(165 * k, 215 * k, .2 * f, .32, { cu: .05, sube: .05 }); }
  chupeton(m = 1) { if (!this.libre('chup', .2)) return; const k = m ** -.25; this.aire('bandpass', 420 * k, 1900 * k, 7, .75, .17, { sube: .13 }); this.tono(190 * k, 640 * k, .42, .1, { cu: .14, curva: .5 }); this.aire('highpass', 2600, 4200, .7, .10, .035, { cu: .165 }); }
  plato(f) { if (!this.libre('plato', .1)) return; const v = Math.min(1, f * .5) ** 1.3; [[1870, .16, .5], [3120, .10, .38], [4690, .045, .26], [7350, .02, .14]].forEach(([q, a, d], i) => this.tono(q * (1 + (Math.random() - .5) * .006), q, a * v, d, { cu: .008 + i * .002, sube: .002 })); }
  gota() { if (this.libre('gota', .09)) this.tono(620 + Math.random() * 300, 1300, .1, .06); }
  roce(v) { if (this.libre('roce', .12)) this.aire('bandpass', 700, 500, .8, Math.min(.12, v * .02), .16, { sube: .05 }); }
  cuenta(i) { this.tono(1046 * 1.1225 ** (i * 2), 1046 * 1.1225 ** (i * 2), .06, .5, { sube: .002 }); this.tono(2790 * 1.1225 ** (i * 2), 2790 * 1.1225 ** (i * 2), .02, .3, { sube: .002 }); }
  premio(n) { [0, 4, 7, 12, 16].slice(0, Math.min(5, n)).forEach((s, i) => { const f = 784 * 2 ** (s / 12); this.tono(f, f, .09, .7, { cu: i * .085, sube: .002 }); this.tono(f * 2.76, f * 2.76, .02, .4, { cu: i * .085, sube: .002 }); }); }
  guinda(f) { if (this.libre('guinda', .06)) { const v = Math.min(1, f * .1); this.tono(520, 300, .3 * v, .07); this.aire('bandpass', 2400, 1500, 3, .16 * v, .04); } }
}
