// El minuto: quién bosteza y cuándo. No sabe nada de la pantalla.
// La primera mitad está escrita, con algo de azar; en la segunda, le toca a quien lleva más rato sin hacerlo, cada vez más seguido, y al final van todos a la vez.
import { planea, azar, mez } from './gesto.js';
export const META = 60, ORDEN = ['bicho', 'gato', 'hipo', 'bebe', 'perro'], CORO = 52.8;
export class Reto {
  constructor(semilla = Math.random() * 4294967296 >>> 0) {
    const r = this.r = azar(semilla), j = k => (r() * 2 - 1) * k; this.t = 0; this.hechos = []; this.ultimo = {}; this.coro = {}; this.libreEn = {}; this.sigue = 40.5;
    this.entra = { bicho: -9, gato: 99, hipo: 20.9 + j(.5), bebe: 27.6 + j(.5), perro: 33.6 + j(.5) }; const e = this.entra;
    this.guion = [[1.9 + j(.3), 'bicho', .16], [5.2 + j(.3), 'bicho', .36 + .1 * r()], [8.9 + j(.4), 'bicho', 0], [21 + j(.4), 'bicho', .5 + .15 * r()], [e.hipo + 2.5, 'hipo', 0], [25.6 + j(.5), 'bicho', 0], [e.bebe + 2.3, 'bebe', 0], [31.9 + j(.4), 'gato', 0], [e.perro + 2.0, 'perro', 0], [35.4 + j(.4), 'hipo', 0], [37.6 + j(.3), 'bicho', 0], [39.2 + j(.3), 'bebe', 0]];
  }
  dentro(q) { return this.t >= this.entra[q] + 1.3; }
  libre(q) { return this.t >= (this.libreEn[q] ?? -9); }
  // Avanza el reloj y devuelve los bostezos que empiezan ahora
  pasa(dt) { const t = this.t += dt, sale = []; while (this.guion.length && this.guion[0][0] <= t) { const [t0, q, a] = this.guion.shift(); if (!this.libre(q)) { this.guion.push([this.libreEn[q] + .1, q, a]); this.guion.sort((x, y) => x[0] - y[0]); } else sale.push(this.#empieza(q, a, a ? 1 : mez(1, .9, t0 / 40))); }
    if (t > this.sigue && t < CORO) { const c = ORDEN.filter(q => this.libre(q) && this.dentro(q)).sort((a, b) => (this.ultimo[a] ?? -9) - (this.ultimo[b] ?? -9)); for (const q of c) { const p = this.#plan(q, 0, mez(.9, .72, (t - 40) / 13)); if (t + p.dura - .6 > CORO + 1.2) continue; sale.push(this.#empieza(q, 0, 0, p)); this.sigue = t + mez(1.7, .75, (t - 40) / 12) * (.8 + .4 * this.r()); break; } }
    if (t >= CORO && t < META - 3.4) for (const q of ORDEN) { this.coro[q] ??= CORO + this.r() * 1.0 - (q == 'hipo' ? .9 : 0); if (this.coro[q] <= t && this.coro[q] > 0 && this.libre(q)) { this.coro[q] = -1; sale.push(this.#empieza(q, 0, q == 'bicho' || q == 'hipo' ? .74 : .86)); } }
    return sale; }
  #plan(q, amago, prisa) { const semilla = this.r() * 4294967296 >>> 0, p = planea(q, azar(semilla), amago, prisa); p.pide = { quien: q, semilla, amago, prisa }; return p; }
  #empieza(q, amago, prisa, p = this.#plan(q, amago, prisa)) { p.t0 = this.t; this.ultimo[q] = this.t; this.libreEn[q] = this.t + p.dura - (amago ? 0 : .5); if (!amago && !this.hechos.length) { const f = this.t + p.ti + p.tp + p.te * .7; this.entra.gato = f; this.guion.push([f + 1.9, 'gato', 0]); this.guion.sort((x, y) => x[0] - y[0]); }   // el gato espera a que el primero termine
    if (!amago) this.hechos.push([this.t, q, p]); return p; }
  suelto(q, prisa = 1) { return this.#empieza(q, 0, prisa); }
  // De quién te has contagiado: el último que ya iba abriendo la boca
  culpable() { for (let i = this.hechos.length - 1; i >= 0; i--) { const [t0, q, p] = this.hechos[i]; if (this.t - t0 > p.ti * .5) return q; } return null; }
}
