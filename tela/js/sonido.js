// Ruido filtrado, nada grabado. El roce sigue a la velocidad de la tela; el desgarro es un clic por hilo.
export class Sonido {
  constructor() { this.on = true; }
  abre() {
    if (this.c) { if (this.c.state == 'suspended') this.c.resume(); return; }
    const A = window.AudioContext || window.webkitAudioContext; if (!A) return;
    const c = this.c = new A(), sr = c.sampleRate; this.sal = c.createGain(); this.sal.gain.value = this.on ? .8 : 0;
    const lim = c.createDynamicsCompressor(); this.sal.connect(lim); lim.connect(c.destination);
    const b = this.ruido = c.createBuffer(1, sr * 3, sr), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const bucle = (tipo, f, q) => { const s = c.createBufferSource(), F = c.createBiquadFilter(), g = c.createGain(); s.buffer = b; s.loop = true; s.loopStart = Math.random(); F.type = tipo; F.frequency.value = f; F.Q.value = q; g.gain.value = 0; s.connect(F); F.connect(g); g.connect(this.sal); s.start(0, Math.random() * 2); return { F, g }; };
    this.roce = bucle('bandpass', 1800, .7); this.aire = bucle('lowpass', 380, .3); this.barra = bucle('bandpass', 5200, 3);
  }
  calla(v) { this.on = !v; if (this.c) this.sal.gain.setTargetAtTime(v ? 0 : .8, this.c.currentTime, .05); }
  sigue(mov, mano, viento, anillas, tono) {
    if (!this.c || !this.on) return; const t = this.c.currentTime;
    this.roce.F.frequency.setTargetAtTime(tono[0] * (1 + Math.min(1, mano) * .5), t, .06); this.roce.F.Q.setTargetAtTime(tono[1], t, .1);
    this.roce.g.gain.setTargetAtTime(Math.min(.22, mov * .05 + mano * .1), t, .05);
    this.aire.g.gain.setTargetAtTime(Math.min(.3, viento * .11), t, .25); this.aire.F.frequency.setTargetAtTime(220 + viento * 260, t, .3);
    this.barra.g.gain.setTargetAtTime(Math.min(.12, anillas * .12), t, .03);
  }
  golpe(f, q, dur, vol, cuando = 0, tipo = 'bandpass') {
    if (!this.c || !this.on) return; const c = this.c, t = c.currentTime + cuando, s = c.createBufferSource(), F = c.createBiquadFilter(), g = c.createGain();
    s.buffer = this.ruido; F.type = tipo; F.frequency.value = f; F.Q.value = q; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0008, t + dur); s.connect(F); F.connect(g); g.connect(this.sal); s.start(t, Math.random() * 2, dur + .05);
  }
  rasga(n, tono) { for (let i = 0; i < Math.min(n * 2, 8); i++) this.golpe(tono[0] * (1.1 + Math.random() * 1.3), 1.2, .018 + Math.random() * .035, .5 + Math.random() * .4, Math.random() * .03); }
  tijera() { this.golpe(5200, 4, .05, .35); this.golpe(7400, 6, .035, .3, .045); this.golpe(2600, 1, .06, .16, .01); }
  pinza(c = 0) { this.golpe(1500, 7, .05, 1.4, c); this.golpe(2700, 9, .04, .9, c + .012); }
  vuelo() { this.golpe(700, .6, .4, .55); this.golpe(420, .5, .5, .5, .3); }
  alfiler() { this.golpe(3800, 5, .025, .5); }
}
