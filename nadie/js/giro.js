// El giro. Durante el primer minuto es un espejo exacto. Después, de tarde en tarde, casi nada:
//  · te sostiene la mirada un momento cuando tú la apartas      · tarda un instante en dejar de sonreír (los ojos dejan de hacerlo antes que la boca)
//  · más adelante, si llevas un rato con la cara quieta, un asomo de sonrisa que no es tuyo
// Con el bicho es otra cosa: mientras no miras, alguien ha tocado la plastilina. Un ojo un poco más arriba, un botón que falta…
// Nunca dos seguidos, nunca al hablar y nunca algo que no pudiera ser cosa de la cámara.
import { FORMAS } from './gesto.js';
const lim = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), suave = (a, b, x) => { x = lim((x-a)/(b-a)); return x*x*(3-2*x); }, ix = l => l.map(n => FORMAS.indexOf(n)).filter(i => i >= 0);
const SON = ix(['mouthSmile_L', 'mouthSmile_R']), BOCA = ix(['mouthSmile_L', 'mouthSmile_R', 'mouthDimple_L', 'mouthDimple_R', 'mouthStretch_L', 'mouthStretch_R', 'mouthUpperUp_L', 'mouthUpperUp_R']);
export const ESPEJO = 60;         // segundos de espejo exacto

export class Giro {
  constructor(semilla = Math.random() * 1e9) { this.s = semilla >>> 0; this.activo = true; this.barro = false; this.prisa = 1; this.hechos = []; this.empezar(); }
  #azar(a, b) { this.s = (this.s * 1664525 + 1013904223) >>> 0; return a + (b-a) * this.s / 4294967296; }
  empezar() { this.t = 0; this.toques = 0; this.lejos = 0; this.sin = 0; this.prox = ESPEJO / this.prisa + this.#azar(3, 22) / this.prisa; this.ev = null; this.mira = 0; this.son = 0; this.asomo = 0; this.ult = ''; this.quieta = 0; this.riendo = 0; this.antes = false; this.abre = this.cierra = -9; }
  #hecho(que) { this.ult = que; this.hechos.push([+this.t.toFixed(1), que]); this.prox = this.t + (this.t < 240 ? this.#azar(34, 78) : this.#azar(24, 60)) / this.prisa; }
  // o: lo que haces tú ahora mismo · devuelve nada: deja en mira, son y asomo cuánto se aparta del espejo
  paso(dt, o, fuera) {
    if (this.barro) return this.#barro(dt, o, fuera);
    if (!o) { this.sin += dt; this.mira = this.son = this.asomo = 0; this.ev = null; this.riendo = 0; if (this.sin > 8 && this.t) this.empezar(); return; }      // si te vas, quien vuelva tiene otra vez su minuto
    this.sin = 0; this.t += dt; const s = (o.w[SON[0]] + o.w[SON[1]]) / 2, vel = (o.h[0] - (this.h0 ?? o.h[0])) / Math.max(dt, .008); this.h0 = o.h[0]; const ya = this.t; if (vel > 2.5) this.abre = ya; if (vel < -2.5) this.cierra = ya; this.voz = Math.max(ya - (this.abre ?? -9) < .55 && ya - (this.cierra ?? -9) < .55 ? 1 : 0, (this.voz || 0) - dt / .6);   // hablar es abrir y cerrar seguido
    this.quieta = s < .12 && !fuera && this.voz < .1 && o.h[0] < .1 ? this.quieta + dt : 0; if (s > .42) { this.riendo += dt; } else if (!this.ev) this.riendo = Math.max(0, this.riendo - dt*4);
    this.pico = Math.max(s, (this.pico || 0) - dt*.25); const toca = this.activo && this.t > this.prox && !this.ev && this.voz < .3;
    if (toca && fuera && !this.antes && (this.ult !== 'mirada' || this.#azar(0, 1) < .5)) { this.ev = { que: 'mirada', t: 0, dura: this.#azar(.7, 1.9) }; this.#hecho('mirada'); }
    else if (toca && this.riendo > .6 && this.pico > .42 && s < this.pico * .84) { this.foto = null; this.ev = { que: 'sonrisa', t: 0, dura: this.#azar(.28, .75) }; this.#hecho('sonrisa'); }
    else if (toca && this.t > this.prox + 25 / this.prisa && this.t > 170 / this.prisa && this.quieta > 9 && this.ult !== 'asomo') { this.ev = { que: 'asomo', t: 0, dura: this.#azar(1.4, 2.6), lado: this.#azar(0, 1) < .5 ? 0 : 1 }; this.#hecho('asomo'); }
    this.antes = fuera; this.mira = this.son = this.asomo = 0; const e = this.ev; if (!e) return; e.t += dt; if (!this.activo) { this.ev = null; return; }
    if (e.que === 'mirada') { this.mira = 1; if (e.t > e.dura || !fuera) this.ev = null; }
    else if (e.que === 'sonrisa') { this.son = e.t < e.dura ? 1 : Math.exp(-(e.t - e.dura) / (this.voz > .3 ? .07 : .34)); if (this.foto && s > this.foto.s * .97 && e.t > .15 || this.son < .02) { this.ev = null; this.son = 0; this.riendo = 0; } }
    else { this.asomo = .13 * suave(0, 1.3, e.t) * (1 - suave(e.dura + 1.3, e.dura + 3.1, e.t)); if (s > .15 || this.voz > .3 || e.t > e.dura + 3.1) e.fin ??= [e.t, this.asomo]; if (e.fin) { this.asomo = e.fin[1] * Math.exp(-(e.t - e.fin[0]) / .15); if (this.asomo < .004) { this.ev = null; this.asomo = 0; } } }
  }
  // Solo cuando no puedes verlo: miras a otro lado, tienes los ojos cerrados o te has ido. Si no apartas la vista en mucho rato, basta un parpadeo
  #barro(dt, o, fuera) {
    this.mira = this.son = this.asomo = 0; this.ev = null; const listo = this.activo && this.t > this.prox; if (!o) { this.sin += dt; if (listo && this.sin > .6) this.#toque(); if (this.sin > 8 && this.t) this.empezar(); return; }
    this.sin = 0; this.t += dt; const cerrado = o.ab.I < .2 && o.ab.D < .2; this.lejos = fuera || cerrado ? this.lejos + dt : 0; if (listo && (this.lejos > .4 || cerrado && this.t > this.prox + 35 / this.prisa)) this.#toque();
  }
  #toque() { this.toques++; this.#hecho('toque'); }
  // Aplica la sonrisa que se queda. deBoca: cuánto pertenece a la boca cada punto de control
  boca(w, r, c, deBoca) {
    if (this.son) { const k = this.son, f = this.foto ||= { w: BOCA.map(i => w[i]), r: Float32Array.from(r), c: [...c], s: (w[SON[0]] + w[SON[1]]) / 2 };   // se queda con la sonrisa que ya tenía puesta, así que no hay salto
      BOCA.forEach((i, j) => { w[i] = Math.max(w[i], w[i] + (f.w[j] - w[i]) * k); }); for (let i = 0; i < deBoca.length; i++) { const q = k * deBoca[i]; if (q) for (let j = 0; j < 3; j++) r[i*3+j] += (f.r[i*3+j] - r[i*3+j]) * q; } if (f.c && c) for (let i = 0; i < 4; i++) c[i] += (f.c[i] - c[i]) * k; }
    if (this.asomo) { const l = this.ev?.lado ?? 0; w[SON[l]] += this.asomo; w[SON[1-l]] += this.asomo * .45; if (c) { c[l ? 0 : 2] += (l ? -1 : 1) * this.asomo * .55; c[l ? 1 : 3] += this.asomo * .75; } }
  }
}
