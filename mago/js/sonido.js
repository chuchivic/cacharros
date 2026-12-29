// Tela, loza, cristal y público, sobre el sonido de Tela (ruido filtrado). Nada grabado.
import { Sonido } from '../../tela/js/sonido.js';
const { random, min, max } = Math;
const QUE = { cristal: [[1, 1], [2.32, .55], [4.25, .35], [6.6, .16]], loza: [[1, 1], [2.71, .5], [4.9, .22]], metal: [[1, 1], [2.76, .6], [5.4, .4], [8.9, .2]], madera: [[1, 1], [2.57, .4]], blando: [[1, 1]] }, NOTA = { cristal: 1900, loza: 1050, metal: 2500, madera: 380, blando: 80 }, DURA = { cristal: .8, loza: .16, metal: .42, madera: .06, blando: .09 };
export class Oido extends Sonido {
  constructor() { super(); this.ult = 0; }
  nota(f, vol, dur, cuando = 0, tipo = 'sine') { if (!this.c || !this.on) return; const c = this.c, t = c.currentTime + cuando, o = c.createOscillator(), g = c.createGain(); o.type = tipo; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .003); g.gain.exponentialRampToValueAtTime(.0003, t + dur); o.connect(g); g.connect(this.sal); o.start(t); o.stop(t + dur + .02); }
  toca(son, v, tam = 1) { // dos cosas que se dan, más fuerte cuanto más deprisa
    const t = performance.now(); if (t - this.ult < 22) return; this.ult = t; const k = min(1, v / 2) ** 1.2, a = (.93 + random() * .14) / tam; for (const [m, q] of QUE[son]) this.nota(NOTA[son] * m * a, .11 * q * k, DURA[son] * (1.2 - m * .07) * (.5 + k)); this.golpe(son == 'blando' ? 200 : 1800, .8, .03 + .04 * k, .35 * k, 0, 'lowpass');
  }
  rompe(son) { const c = son == 'cristal'; this.golpe(c ? 5200 : 2600, .5, c ? .35 : .22, .95); this.golpe(700, .6, .12, .6, 0, 'lowpass'); for (let i = 0; i < (c ? 16 : 10); i++) { const t = random() ** 1.7 * .55, f = (c ? 2400 + random() * 4800 : 900 + random() * 2200); this.nota(f, .05 * (1 - t), .06 + random() * (c ? .22 : .07), t); this.nota(f * 2.4, .02 * (1 - t), .05, t); } }
  tiron(v) { this.golpe(2600, .5, .22, min(1.3, .35 + v * .12)); this.golpe(900, .5, .3, .5, .05); this.golpe(420, .7, .28, .5, .16); }
  plof() { this.golpe(160, .7, .25, 1.6, 0, 'lowpass'); this.golpe(900, 1, .16, .5, .02); }
  gota() { this.nota(700 + random() * 900, .012, .05); }
  // redoble mientras se tiene el mantel cogido
  redoble(si) { if (si && this.red) return; clearInterval(this.red); this.red = null; if (!si) return; let i = 0; this.red = setInterval(() => { if (!this.c || !this.on || document.hidden) return; const k = min(1, i++ / 26); for (let j = 0; j < 2; j++) this.golpe(1500 + random() * 500, .8, .05, (.1 + .16 * k) * (j ? .75 : 1), j * .031 + random() * .004); if (i % 2) this.golpe(190, 1, .07, .16 * k + .05, 0, 'lowpass'); }, 62); }
  // voces: una sierra por dos filtros de vocal
  voz(f0, f1, dur, vol, cuando, A, B) { if (!this.c || !this.on) return; const c = this.c, t = c.currentTime + cuando, o = c.createOscillator(), g = c.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(f0, t); o.frequency.linearRampToValueAtTime(f1, t + dur * .3); o.frequency.linearRampToValueAtTime(f0 * .82, t + dur); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + dur * .2); g.gain.linearRampToValueAtTime(0, t + dur); for (const F of [A, B]) { const q = c.createBiquadFilter(); q.type = 'bandpass'; q.Q.value = 5; q.frequency.value = F; o.connect(q); q.connect(g); } g.connect(this.sal); o.start(t); o.stop(t + dur + .02); }
  ooh(k = 1) { for (let i = 0; i < 9; i++) { const f = (i % 2 ? 210 : 118) * (.88 + random() * .28); this.voz(f, f * 1.2, .8 + random() * .4, .06 * k, random() * .14, 430, 800); } }
  risas() { for (let p = 0; p < 6; p++) { const f = (p % 2 ? 270 : 150) * (.85 + random() * .4), t0 = random() * .7, n = 4 + (random() * 4 | 0); for (let i = 0; i < n; i++) this.voz(f * (1.25 - i * .04), f * 1.3, .1, .055, t0 + i * (.15 + random() * .015), 720, 1250); } }
  // cada palmada es un chasquido; muchas, con su propio compás, son un aplauso
  aplauso(k = 1) { if (!this.c || !this.on) return; const dur = 1.8 + 1.9 * k; for (let p = 0; p < 16 + 16 * k; p++) { const cada = .17 + random() * .11, f = 800 + random() * 1300, v = .06 + random() * .11, ini = random() * .5, fin = dur * (.55 + random() * .45); for (let t = ini; t < fin; t += cada * (.93 + random() * .14)) this.golpe(f, 1.3, .028, v * min(1, (t + .1) * 2) * min(1, (fin - t) * 1.6 + .2), t); } if (k > .7) for (const t of [.7, 1.5]) this.voz(950, 1900, .4, .02, t, 1500, 2300); }
  miau(f = 1) { this.voz(520 * f, 780 * f, .5, .3, 0, 1000, 2100); } bufa() { this.golpe(4200, .8, .4, .5); this.miau(1.15); }
  chan() { [262, 330, 392, 523].forEach((f, i) => { this.nota(f, .06, .9, i * .012, 'triangle'); this.nota(f * 2, .02, .5, i * .012, 'sawtooth'); }); this.golpe(6500, .4, .8, .3); }
}
