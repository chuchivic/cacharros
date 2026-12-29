// Todo el sonido se calcula: el horno, el aire por la caña, el roce en los rodillos y el vidrio.
export class Sonido {
  constructor() { this.on = true; }
  abre() {
    if (this.c) { if (this.c.state == 'suspended') this.c.resume(); return; } const C = window.AudioContext || window.webkitAudioContext; if (!C) return; const c = this.c = new C(); this.m = c.createGain(); this.m.gain.value = this.on ? 1 : 0; const k = c.createDynamicsCompressor(); this.m.connect(k); k.connect(c.destination);
    const n = c.sampleRate * 3, b = this.ruido = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    const capa = (tipo, f, q, v) => { const s = c.createBufferSource(), F = c.createBiquadFilter(), g = c.createGain(); s.buffer = b; s.loop = true; s.playbackRate.value = v; F.type = tipo; F.frequency.value = f; F.Q.value = q; g.gain.value = 0; s.connect(F).connect(g).connect(this.m); s.start(0, Math.random() * 2); return { F, g }; };
    this.horno = capa('lowpass', 130, .6, .5); this.llama = capa('bandpass', 420, .5, .7); this.aire = capa('bandpass', 700, 1.1, 1); this.sise = capa('highpass', 4200, .4, 1); this.roce = capa('bandpass', 1500, 5, .6);
  }
  calla() { this.on = !this.on; if (this.c) this.m.gain.setTargetAtTime(this.on ? 1 : 0, this.c.currentTime, .05); return this.on; }
  ambiente(t, p, soplo, w, tenso, metal = 0) {
    if (!this.c) return; const T = this.c.currentTime, x = Math.sin(t * 5.3) * Math.sin(t * 1.7) * .5 + .5; const pon = (q, v, k) => q.setTargetAtTime(v, T, k);
    pon(this.sise.g.gain, metal * (.012 + Math.min(.02, Math.abs(w) * .003)), .05); pon(this.horno.g.gain, .5 + .55 * p, .15); pon(this.llama.g.gain, Math.max(0, .014 + .06 * p) * (.6 + .6 * x), .1); pon(this.aire.g.gain, soplo * .13, .06); pon(this.aire.F.frequency, 520 + 700 * tenso, .1); pon(this.roce.g.gain, Math.min(.03, Math.abs(w) * .0028), .04); pon(this.roce.F.frequency, 900 + Math.abs(w) * 120, .05);
  }
  nota(f, v, d, cu = 0) { const c = this.c; if (!c) return; const T = c.currentTime + cu, o = c.createOscillator(), g = c.createGain(); o.frequency.value = f; g.gain.setValueAtTime(0, T); g.gain.linearRampToValueAtTime(v, T + .002); g.gain.exponentialRampToValueAtTime(1e-4, T + d); o.connect(g).connect(this.m); o.start(T); o.stop(T + d + .05); }
  golpe(f, v, d, tipo = 'lowpass') { const c = this.c; if (!c) return; const T = c.currentTime, s = c.createBufferSource(), F = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.ruido; F.type = tipo; F.frequency.value = f; g.gain.setValueAtTime(v, T); g.gain.exponentialRampToValueAtTime(1e-4, T + d); s.connect(F).connect(g).connect(this.m); s.start(T, Math.random() * 2, d + .1); }
  // Tocarla: caliente no suena; fría, una copa, más grave cuanto mayor y más fina
  toque(R, h, frio) { if (frio < .35) return this.golpe(240, .25, .09); let f = 330 + 5600 * h / (R * R * 4 + .1); const g = [0, 2, 4, 7, 9], s = 12 * Math.log2(f / 261.63), o = Math.floor(s / 12); f = 261.63 * 2 ** (o + g.reduce((a, b) => Math.abs(b - (s - o * 12)) < Math.abs(a - (s - o * 12)) ? b : a) / 12); /* a la nota más cercana de una escala sin choques: la estantería se puede tocar */ const d = .3 + 1.9 * frio; [[1, .12], [2.32, .06], [4.25, .035], [6.63, .015]].forEach(([k, v], i) => this.nota(f * k, v * frio, d / (1 + i * .7))); }
  chasca() { this.golpe(5200, .3, .05, 'highpass'); this.nota(2900, .08, .18); }
  estalla() { this.golpe(1800, .35, .5, 'highpass'); for (let i = 0; i < 26; i++) this.nota(1800 + Math.random() * 5200, .035, .12 + Math.random() * .4, Math.random() ** 2 * .9); }
  plof() { this.golpe(170, .9, .3); this.golpe(2600, .12, .7, 'bandpass'); }
}
