// Todo sintetizado, sobre el sonido de Tela (../../tela/js/sonido.js): el roce sigue a la velocidad de la sábana.
import { Sonido as Base } from '../../tela/js/sonido.js';
export class Sonido extends Base {
  abre() {
    const nuevo = !this.c; super.abre(); if (!nuevo || !this.c) return; const c = this.c;
    const bucle = (tipo, f, q, v) => { const s = c.createBufferSource(), F = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.ruido; s.loop = true; F.type = tipo; F.frequency.value = f; F.Q.value = q; g.gain.value = v; s.connect(F); F.connect(g); g.connect(this.sal); s.start(0, Math.random() * 2); return { F, g }; };
    this.cuarto = bucle('bandpass', 620, .5, 0); this.fuera = bucle('bandpass', 900, 6, 0); this.grillo = c.createOscillator(); this.gGrillo = c.createGain(); this.gGrillo.gain.value = 0; this.grillo.frequency.value = 4300; this.grillo.connect(this.gGrillo); this.gGrillo.connect(this.sal); this.grillo.start(); this.canta = 2;
  }
  // El aire no se pasa a los graves: si no, el micrófono lo tomaría por un soplido
  ambiente(dt, t, noche, meneo, mano, soplo, agua) {
    if (!this.c || !this.on) return; const T = this.c.currentTime, m = Math.max(0, meneo - .12);
    this.roce.F.frequency.setTargetAtTime(1500 + Math.min(1400, m * 700) - 700 * agua, T, .06); this.roce.g.gain.setTargetAtTime(Math.min(.3, m * .11 + mano * .05), T, .05);
    this.aire.F.frequency.setTargetAtTime(900, T, .3); this.aire.g.gain.setTargetAtTime(soplo * .22, T, .1);
    this.cuarto.g.gain.setTargetAtTime(.012, T, 1); this.fuera.F.frequency.setTargetAtTime(760 + 260 * Math.sin(t * .37) + 120 * Math.sin(t * .91), T, .4); this.fuera.g.gain.setTargetAtTime((noche ? .05 : .008) * (.6 + .4 * Math.sin(t * .23)), T, .5);
    if (noche && (this.canta -= dt) < 0) { this.canta = 1.6 + Math.random() * 3; for (let i = 0; i < 9; i++) { const q = T + .05 + Math.floor(i / 3) * .16 + i % 3 * .032; this.gGrillo.gain.setTargetAtTime(.009, q, .004); this.gGrillo.gain.setTargetAtTime(0, q + .016, .005); } if (Math.random() < .3) this.crujido(); }
  }
  crujido() { for (let i = 0; i < 7; i++) this.golpe(420 + Math.random() * 240, 9, .05, .22, i * (.05 + Math.random() * .03)); }
  cae() { this.golpe(620, .5, .55, .5, 0, 'lowpass'); this.golpe(1500, .6, .4, .28, .03); this.golpe(2600, .8, .25, .12, .12); }
  latigazo() { this.golpe(1300, .7, .16, .9); this.golpe(700, .6, .5, .6, .06); this.golpe(2400, .8, .35, .25, .1); }
  cubo() { this.golpe(900, .4, 1.1, .9, .22, 'lowpass'); this.golpe(2400, .5, .8, .45, .25); this.golpe(4800, .6, .5, .2, .3); for (let i = 0; i < 9; i++) this.gota(.9 + i * .17 + Math.random() * .1); }
  gota(cuando = 0) { if (!this.c || !this.on) return; const t = this.c.currentTime + cuando, o = this.c.createOscillator(), g = this.c.createGain(), f = 900 + Math.random() * 900; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * 1.9, t + .05); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.05, t + .004); g.gain.exponentialRampToValueAtTime(.0005, t + .09); o.connect(g); g.connect(this.sal); o.start(t); o.stop(t + .1); }
  clic() { this.golpe(3200, 5, .03, .7); this.golpe(1800, 5, .04, .6, .07); }
}
