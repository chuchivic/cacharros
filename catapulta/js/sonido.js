// Todo son osciladores y ruido filtrado; no hay nada grabado.
export class Sonido {
  constructor() { this.on = true; this.nota = 0; }
  abre() {
    if (this.c) { if (this.c.state != 'running') this.c.resume(); return; }
    const A = window.AudioContext || window.webkitAudioContext; if (!A) return;
    const c = this.c = new A(), sr = c.sampleRate; c.resume();
    this.sal = c.createGain(); this.sal.gain.value = this.on ? .8 : 0; const lim = c.createDynamicsCompressor(); this.sal.connect(lim); lim.connect(c.destination);
    const b = this.ruido = c.createBuffer(1, sr * 2, sr), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    // chicharras: ruido agudo a trompicones
    for (const [f, a, l, v] of [[4700, 61, .13, .016], [5600, 74, .09, .01]]) {
      const s = this.bucle('bandpass', f, 9, v), g = c.createGain(), o = c.createOscillator(), og = c.createGain(), o2 = c.createOscillator(), g2 = c.createGain();
      s.g.disconnect(); s.g.connect(g); g.connect(this.sal); g.gain.value = .6; o.type = 'square'; o.frequency.value = a; og.gain.value = .5; o.connect(og); og.connect(g.gain); o.start();
      o2.frequency.value = l; g2.gain.value = v * .7; o2.connect(g2); g2.connect(s.g.gain); o2.start();
    }
    this.tela = this.bucle('bandpass', 700, 1.4, 0); this.aire = this.bucle('bandpass', 900, .8, 0);
  }
  bucle(tipo, f, q, v) { const c = this.c, s = c.createBufferSource(), F = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.ruido; s.loop = true; F.type = tipo; F.frequency.value = f; F.Q.value = q; g.gain.value = v; s.connect(F); F.connect(g); g.connect(this.sal); s.start(0, Math.random()); return { F, g }; }
  calla(v) { this.on = !v; if (this.c) this.sal.gain.setTargetAtTime(v ? 0 : .8, this.c.currentTime, .05); }
  get listo() { return this.c && this.on; }
  tensa(t, mov) { if (!this.listo) return; const n = this.c.currentTime; this.tela.F.frequency.setTargetAtTime(420 + t * 1500, n, .04); this.tela.g.gain.setTargetAtTime(Math.min(.3, mov * (.05 + t * .16)), n, .04); }
  vuela(v) { if (!this.listo) return; const n = this.c.currentTime; this.aire.F.frequency.setTargetAtTime(300 + v * 45, n, .08); this.aire.g.gain.setTargetAtTime(Math.min(.1, v * .0045), n, .08); }
  golpe(f, q, dur, vol, cu = 0, tipo = 'bandpass') { if (!this.listo) return; const c = this.c, t = c.currentTime + cu, s = c.createBufferSource(), F = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.ruido; F.type = tipo; F.frequency.value = f; F.Q.value = q; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0008, t + dur); s.connect(F); F.connect(g); g.connect(this.sal); s.start(t, Math.random(), dur + .05); }
  tono(f, dur, vol, cu = 0, fin = f, tipo = 'sine') { if (!this.listo) return; const c = this.c, t = c.currentTime + cu, o = c.createOscillator(), g = c.createGain(); o.type = tipo; o.frequency.setValueAtTime(f, t); if (fin != f) o.frequency.exponentialRampToValueAtTime(fin, t + dur); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + .004); g.gain.exponentialRampToValueAtTime(.0006, t + dur); o.connect(g); g.connect(this.sal); o.start(t); o.stop(t + dur + .03); }
  suelta(t) { this.tensa(0, 0); this.golpe(260 + t * 260, .8, .2, .9); this.golpe(1500, .7, .09, .5, .07); this.tono(95, .22, .5, 0, 170, 'triangle'); }
  metal(f, dur, vol) { for (const [k, v] of [[1, 1], [2.32, .55], [3.87, .36], [5.13, .2], [7.4, .1]]) this.tono(f * k, dur / (.6 + k * .4), vol * v * .5); this.golpe(f * 6, 2, .04, vol); }
  // las dianas suben por una escala: tres seguidas suenan a melodía
  diana(centro) { const E = [0, 3, 5, 7, 10, 12, 15, 17, 19, 22, 24, 27], f = 196 * Math.pow(2, E[Math.min(11, this.nota++)] / 12); this.metal(f, 1.7, .5); if (centro) { this.tono(f * 4, .5, .16, .1); this.tono(f * 6, .7, .14, .2); } }
  campana() { this.metal(131, 4.5, .8); setTimeout(() => this.metal(131, 4, .45), 900); }
  bote() { this.metal(330, .7, .45); this.golpe(420, 3, .2, .8, .28); this.golpe(380, 3, .15, .5, .5); }
  cazo(f) { this.metal(520 + Math.random() * 160, .35, Math.min(.5, f * .06)); }
  seco(f) { this.golpe(190, 1, .12, Math.min(1.1, f * .12)); this.tono(110, .1, Math.min(.4, f * .04), 0, 60); }
  pelota(f) { this.tono(210, .14, Math.min(.5, f * .06), 0, 120); }
  plof() { this.golpe(420, .7, .35, 1.4, 0, 'lowpass'); this.golpe(1400, 1, .16, .6, .03); this.tono(130, .2, .5, 0, 45); }
  persiana(cu = .12) { for (let i = 0; i < 9; i++) this.golpe(1500 + i * 130, 4, .035, .42, cu + i * .034); }
  queja(cu = .5) { if (!this.listo) return; const f = 105 + Math.random() * 130; for (let i = 0; i < 3; i++) this.voz(f * (1 + Math.random() * .3), .13 + Math.random() * .08, cu + i * .19); }
  voz(f, dur, cu) { const c = this.c, t = c.currentTime + cu, o = c.createOscillator(), F = c.createBiquadFilter(), g = c.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(f * 1.15, t); o.frequency.linearRampToValueAtTime(f * .85, t + dur); F.type = 'bandpass'; F.Q.value = 4; F.frequency.setValueAtTime(500, t); F.frequency.linearRampToValueAtTime(1050, t + dur * .5); F.frequency.linearRampToValueAtTime(600, t + dur); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(.2, t + .03); g.gain.linearRampToValueAtTime(.0001, t + dur); o.connect(F); F.connect(g); g.connect(this.sal); o.start(t); o.stop(t + dur + .02); }
  fin(todos) { (todos ? [0, 4, 7, 12, 16, 19] : [7, 4, 0]).forEach((s, i) => this.tono(262 * Math.pow(2, s / 12), .5, .2, .2 + i * .13, undefined, 'triangle')); }
}
