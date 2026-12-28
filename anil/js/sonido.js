// El agua suena como en Trago. Lo demás (tela, gomas, pinzas y canicas) se fabrica aquí con ruido y notas cortas.
import { Sonido as Agua } from '../../trago/js/sonido.js';
const az = (a, b) => a + Math.random() * (b - a), LIQ = { tipo: 0 };
export class Sonido extends Agua {
  agua_(ev, dt, nivel) { this.paso(ev, dt, LIQ, nivel, 0); for (const g of ev.gotas.slice(0, 2)) this.gota(az(2.2, 5.5), az(.05, .13), g.x); }
  callarAgua() { if (this.ctx) for (const c of [this.agua, this.cuerpo, this.caer]) c.g.gain.setTargetAtTime(0, this.ctx.currentTime, .1); }
  pliegue(v = 1) { for (let i = 0; i < 7; i++) this.chasca(az(.05, .13) * v, az(900, 3200), az(.05, .13), az(.3, .7), i * az(.018, .034)); }
  roce(v) { this.chasca(.035 * v, az(1400, 3000), .06, az(.3, .7)); }
  goma() { this.nota(190, 150, .22, .16, 'triangle'); this.nota(385, 300, .12, .07, 'triangle', .5, .015); this.chasca(.16, 2400, .03); }
  pinza() { this.chasca(.24, 1700, .03); this.nota(820, 610, .05, .12, 'triangle', .5, .05); this.chasca(.2, 2600, .02, .5, .055); }
  canica() { for (const [k, v] of [[1, .10], [2.7, .05], [4.9, .02]]) this.nota(2150 * k, 2140 * k, .14, v); this.goma(); }
  suelta() { this.nota(240, 520, .10, .10, 'triangle'); this.chasca(.12, 3000, .03); }
}
