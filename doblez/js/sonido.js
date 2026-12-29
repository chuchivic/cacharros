// Todo sintetizado, nada grabado: el rumor de la ciudad, el crujido al doblarla, el golpe al encajar y las notas del salto.
export class Sonido {
  constructor() { this.on = true; this.cr = 0; }
  abre() { if (this.c) { if (this.c.state != 'running') this.c.resume(); return; } const A = window.AudioContext || window.webkitAudioContext; if (!A) return; const c = this.c = new A(), sr = c.sampleRate; c.resume();
    this.sal = c.createGain(); this.sal.gain.value = this.on ? .8 : 0; const lim = c.createDynamicsCompressor(); this.sal.connect(lim); lim.connect(c.destination); const b = this.r = c.createBuffer(1, sr * 2, sr), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    // eco largo: la ciudad doblada suena a cañón
    const ir = c.createBuffer(2, sr * 2.6, sr); for (let k = 0; k < 2; k++) { const q = ir.getChannelData(k); for (let i = 0; i < q.length; i++) q[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / q.length, 2.6); } this.eco = c.createConvolver(); this.eco.buffer = ir; const e = c.createGain(); e.gain.value = .45; this.eco.connect(e); e.connect(this.sal);
    this.calle = this.bucle('lowpass', 380, .5, .05); this.aire = this.bucle('bandpass', 420, .8, .012); this.piedra = this.bucle('lowpass', 95, 1.2, 0); this.roce = this.bucle('bandpass', 260, 1.1, 0);
    this.bajo = [41.2, 61.7, 82.4].map((f, i) => { const o = c.createOscillator(), F = c.createBiquadFilter(), g = c.createGain(); o.type = 'sawtooth'; o.frequency.value = f; F.type = 'lowpass'; F.frequency.value = 160; g.gain.value = 0; o.connect(F); F.connect(g); g.connect(this.sal); g.connect(this.eco); o.start(); return { o, F, g, f, i }; }); }
  bucle(t, f, q, v) { const c = this.c, s = c.createBufferSource(), F = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.r; s.loop = true; F.type = t; F.frequency.value = f; F.Q.value = q; g.gain.value = v; s.connect(F); F.connect(g); g.connect(this.sal); s.start(0, Math.random()); return { F, g }; }
  calla(v) { this.on = !v; if (this.c) this.sal.gain.setTargetAtTime(v ? 0 : .8, this.c.currentTime, .05); }
  get listo() { return this.c && this.on; }
  tono(f, dur, vol, cu = 0, tipo = 'sine', fin = f, eco = true) { if (!this.listo) return; const c = this.c, t = c.currentTime + cu, o = c.createOscillator(), g = c.createGain(); o.type = tipo; o.frequency.setValueAtTime(f, t); if (fin != f) o.frequency.exponentialRampToValueAtTime(fin, t + dur); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + .008); g.gain.exponentialRampToValueAtTime(.0005, t + dur); o.connect(g); g.connect(this.sal); if (eco) g.connect(this.eco); o.start(t); o.stop(t + dur + .05); }
  ruido(f, q, dur, vol, cu = 0, tipo = 'bandpass', eco = true) { if (!this.listo) return; const c = this.c, t = c.currentTime + cu, s = c.createBufferSource(), F = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.r; F.type = tipo; F.frequency.value = f; F.Q.value = q; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0006, t + dur); s.connect(F); F.connect(g); g.connect(this.sal); if (eco) g.connect(this.eco); s.start(t, Math.random(), dur + .05); }
  // vel: rad/s; f: cuánto está doblada (0..1); osc: cuánto tapa
  dobla(vel, f, dt, osc, noche) { if (!this.c) return; const n = this.c.currentTime, v = Math.min(1, vel * 1.6), p = (g, x, k = .08) => g.setTargetAtTime(x, n, k); p(this.piedra.g.gain, v * 1.1); p(this.piedra.F.frequency, 70 + v * 90); p(this.roce.g.gain, v * .10); p(this.roce.F.frequency, 200 + f * 420); p(this.calle.g.gain, .05 * (1 - noche * .5) * (1 + osc * .6), .4); p(this.aire.g.gain, .012 + v * .05 + f * .012, .3);
    for (const b of this.bajo) { p(b.g.gain, v * .05 + f * .006, .15); p(b.F.frequency, 90 + v * 260 + f * 160, .15); p(b.o.frequency, b.f * (1 + f * .335), .2); }
    // crujidos a golpes, más seguidos cuanto más deprisa
    this.cr -= v * dt * 9; if (this.cr < 0 && v > .05) { this.cr = .3 + Math.random() * 1.3; const a = 90 + Math.random() * 260; this.ruido(a * 3, 9, .09 + Math.random() * .16, .5 * v); this.tono(a, .12, .07 * v, 0, 'triangle', a * .7); } }
  golpe(k = 1) { this.tono(58, .7, .8 * k, 0, 'sine', 30); this.ruido(170, .8, .45, 1.1 * k, 0, 'lowpass'); this.ruido(900, .7, .3, .22 * k, .03); }
  encaja() { this.golpe(1); for (const [f, v] of [[41.2, .3], [61.7, .22], [82.4, .2], [123.5, .1]]) this.tono(f, 2.8, v, 0, 'sawtooth'); [0, 4, 7, 11, 14].forEach((s, i) => this.tono(329.6 * 2 ** (s / 12), 1.7, .1, .25 + i * .11, 'triangle')); }
  salta() { this.ruido(700, 1, .5, .2); [0, 2, 4, 7, 9, 12, 14, 16].forEach((s, i) => this.tono(440 * 2 ** (s / 12), .7, .07, i * .2)); }
  aterriza() { this.ruido(240, 1, .12, .6); this.tono(130, .15, .3, 0, 'sine', 70); }
  habla(f, n) { for (let i = 0; i < n; i++) { const t = i * .105; this.tono(f * (1 + Math.random() * .35), .09, .085, t, 'triangle', f * (.85 + Math.random() * .3), false); } }
  rueda(v) { if (!this.c) return; this.pel ||= this.bucle('lowpass', 210, 2, 0); const n = this.c.currentTime; this.pel.g.gain.setTargetAtTime(Math.min(.5, v * .014), n, .06); this.pel.F.frequency.setTargetAtTime(110 + v * 7, n, .06); }
  nana() { [7, 4, 7, 4, 9, 7, 5, 2].forEach((s, i) => this.tono(392 * 2 ** (s / 12), 1.1, .09, .2 + i * .34, 'sine')); }
  miau() { this.tono(520, .22, .12, 0, 'sawtooth', 820, false); this.tono(820, .38, .12, .2, 'sawtooth', 430, false); }
  petardo() { this.tono(300, .5, .05, 0, 'sine', 1200); this.ruido(140, .8, .8, .9, .5, 'lowpass'); for (let i = 0; i < 9; i++) this.ruido(2500 + Math.random() * 2500, 3, .06, .10, .65 + Math.random() * .8); }
  palomas() { for (let i = 0; i < 16; i++) this.ruido(1300 + Math.random() * 900, 2, .05, .11, i * .045 + Math.random() * .03); }
  campana() { for (const [k, v] of [[1, 1], [2.4, .5], [3.9, .3]]) this.tono(1050 * k, 1.1 / k, .09 * v); }
  fin() { [0, 7, 12, 16, 19, 24].forEach((s, i) => this.tono(220 * 2 ** (s / 12), 2.6, .09, i * .19, 'triangle')); }
}
