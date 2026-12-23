// Gotas que cuelgan de las yemas: la rejilla no puede hacerlas (miden menos que una celda), así que se llevan aparte.
// Una yema que ha tocado agua queda mojada; el agua escurre hacia ella, la gota engorda y, cuando pesa demasiado, cae y vuelve a la simulación.
import { clamp, suave } from './util.js';
export const COLGAR = 16;      // esferas que se pueden dibujar (dos por gota, las ocho mayores)
export class Gotas {
  constructor() { this.vacia(); this.caidas = 0; }
  vacia() { this.G = Array.from({ length: 10 }, () => ({ moja: 0, ml: 0, tope: .08, p: null, v: [0, 0, 0] })); }
  // caps: por mano, las cápsulas en el mundo (cm); toca: partículas que rozan cada yema; suelta(p, v, ml): devuelve la gota al fluido
  paso(dt, caps, toca, suelta) {
    this.L = []; for (let i = 0; i < 10; i++) {
      const g = this.G[i], C = caps[i / 5 | 0]; if (!C) { g.ml = g.moja = 0; g.p = null; continue; }
      const q = (i % 5 * 3 + 2) * 8, a = [C[q], C[q + 1], C[q + 2]], b = [C[q + 4], C[q + 5], C[q + 6]], r = C[q + 7], l = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) || 1, baja = (a[1] - b[1]) / l;      // 1 = la yema apunta al suelo
      const p = [b[0], b[1] - r, b[2]], v = g.p ? p.map((x, k) => clamp((x - g.p[k]) / dt, -260, 260)) : [0, 0, 0], ac = Math.hypot(...v.map((x, k) => x - g.v[k])); g.v = g.v.map((x, k) => x + (v[k] - x) * .4); g.p = p;
      g.moja = toca[i] > 1 ? Math.min(1, g.moja + dt * 4) : g.moja * Math.exp(-dt / 7); const cuelga = suave(-.75, .1, baja), lleno = g.ml / g.tope; g.ml += dt * .075 * g.moja * cuelga * (1.15 - .5 * lleno);
      if (cuelga < .05) g.ml *= Math.exp(-dt * 3); const R = Math.cbrt(g.ml * .2387), y = p[1] - R * (.15 + .9 * lleno * lleno);      // al llenarse se descuelga
      if (g.ml > g.tope || (g.ml > .02 && ac > 90)) { suelta([p[0], p[1] - R * 1.1, p[2]], g.v.map((x, k) => x * .9 - (k === 1 ? 4 : 0)), g.ml); this.caidas++; g.ml = .006; g.tope = .055 + Math.random() * .05; continue; }
      if (g.ml > .008) this.L.push([p[0], y, p[2], R], [p[0], p[1] + r * .12, p[2], R * (1 - .45 * lleno)]);
    }
    return this.L;
  }
}
