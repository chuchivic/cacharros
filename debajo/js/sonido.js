// El sonido, sobre el de Tela (ruido filtrado). Aquí se añade a qué suena lo que hay debajo. Nada grabado.
import { Sonido } from '../../tela/js/sonido.js';
const { random } = Math;
const CUERPOS = { // parciales [veces la nota, volumen], nota, cuánto dura
  metal: [[[1, 1], [2.76, .6], [5.4, .35], [8.9, .15]], 620, .5], cristal: [[[1, 1], [2.32, .5], [4.25, .3]], 2100, .75], loza: [[[1, 1], [2.3, .5], [4.1, .2]], 1250, .1],
  madera: [[[1, 1], [2.57, .4]], 260, .055], carton: [[[1, 1], [1.8, .4]], 150, .07], blando: [[[1, 1]], 75, .07], campana: [[[1, .8], [2, 1], [2.4, .7], [3, .5], [4.1, .35], [5.4, .2]], 540, 2.4]
};
export class Oido extends Sonido {
  constructor() { super(); this.lista = {}; }
  nota(f, vol, dur, cuando = 0, tipo = 'sine', baja) {
    if (!this.c || !this.on) return; const c = this.c, t = c.currentTime + cuando, o = c.createOscillator(), g = c.createGain(); o.type = tipo; o.frequency.setValueAtTime(f, t); if (baja) o.frequency.exponentialRampToValueAtTime(baja, t + dur);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .004); g.gain.exponentialRampToValueAtTime(.0004, t + dur); o.connect(g); g.connect(this.sal); o.start(t); o.stop(t + dur + .02);
  }
  toque(que, k = 1) { // un nudillo a través de la tela
    if (que == 'nada') return this.golpe(240, .5, .16, .12 * k, 0, 'lowpass');
    const [P, f, d] = CUERPOS[que] || CUERPOS.madera, a = .94 + random() * .12; for (const [m, v] of P) this.nota(f * m * a, .085 * v * k, d * (1.15 - m * .06));
    this.golpe(que == 'blando' ? 160 : 420, .6, .05, .3 * k, 0, 'lowpass');
  }
  tictac(k, par) { this.golpe(par ? 2900 : 3600, 9, .022, .9 * k); this.nota(par ? 1500 : 1900, .03 * k, .02); }
  timbre() { for (let i = 0; i < 12; i++) { this.nota(i % 2 ? 1480 : 1180, .035, .16, i * .045); } }
  // tres compases de un vals que nadie ha escuchado en ochenta años
  vals(i) { const M = [392, 494, 587, 587, 659, 587, 494, 440, 392, 440, 494, 392], f = M[i % 12] * (1 + .006 * Math.sin(i * 2.1)); this.nota(f, .035, .42, 0, 'triangle'); this.nota(f * 2.003, .012, .3, 0, 'sine'); if (i % 3 == 0) this.nota(f / 4, .03, .3, 0, 'triangle'); this.golpe(4200, 2, .02, .12 * random(), random() * .2); }
  ronca(k) { // ronroneo: ruido grave a golpes de 24 por segundo
    if (!this.c) return; if (!this.gato) { const c = this.c, s = c.createBufferSource(), F = c.createBiquadFilter(), g = c.createGain(), a = c.createGain(), l = c.createOscillator(); s.buffer = this.ruido; s.loop = true; F.type = 'lowpass'; F.frequency.value = 230; g.gain.value = 0; a.gain.value = .5; l.type = 'triangle'; l.frequency.value = 24; const h = c.createGain(); h.gain.value = .5; l.connect(h); h.connect(a.gain); s.connect(F); F.connect(a); a.connect(g); g.connect(this.sal); s.start(); l.start(); this.gato = g; }
    this.gato.gain.setTargetAtTime(this.on ? k * .9 : 0, this.c.currentTime, .15);
  }
  voz(f0, f1, dur, vol, cuando = 0, A = 900, B = 1500) { // una sierra por un filtro que se abre: vale de maullido, de risa y de uuuh
    if (!this.c || !this.on) return; const c = this.c, t = c.currentTime + cuando, o = c.createOscillator(), F = c.createBiquadFilter(), g = c.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(f0, t); o.frequency.linearRampToValueAtTime(f1, t + dur * .35); o.frequency.linearRampToValueAtTime(f0 * .8, t + dur);
    F.type = 'bandpass'; F.Q.value = 3; F.frequency.setValueAtTime(A, t); F.frequency.linearRampToValueAtTime(B, t + dur * .4); F.frequency.linearRampToValueAtTime(A * .8, t + dur); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + dur * .15); g.gain.setValueAtTime(vol, t + dur * .6); g.gain.linearRampToValueAtTime(0, t + dur); o.connect(F); F.connect(g); g.connect(this.sal); o.start(t); o.stop(t + dur + .02);
  }
  miau() { this.voz(560, 760, .55, .16, 0, 1000, 2100); }
  risa() { for (let i = 0; i < 4; i++) this.voz(520 + i * 30, 640 + i * 30, .085, .1, i * .115, 1500, 2300); }
  uuh() { this.voz(230, 420, 1.5, .16, 0, 380, 620); this.voz(233, 424, 1.5, .1, .03, 380, 620); }
  bien() { [523, 659, 784].forEach((f, i) => this.nota(f, .05, .5, .05 + i * .07, 'triangle')); }
  mal() { this.nota(330, .05, .22, .05, 'triangle'); this.nota(262, .05, .4, .2, 'triangle'); }
}
