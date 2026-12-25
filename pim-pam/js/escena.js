/* Todo lo que hay en la pista en el instante t: los dos jugadores, sus palas, la pelota y la goma. Función pura de t. */
import { mat, v3 } from './pintor.js';
import { estado, pala } from './golpe.js';
const sua = (a, b, v) => { v = Math.max(0, Math.min(1, (v - a) / (b - a))); return v * v * (3 - 2 * v) };
/* tinte de piel, camiseta, pantalón, zapatillas, pelo y calcetín: primero quien devuelve, después el rival */
const COLOR = [[[1, .97, .92], [.82, .47, .085], [.040, .050, .075], [.62, .57, .48], [.060, .030, .018], [.75, .70, .60]], [[.80, .74, .70], [.050, .150, .300], [.42, .39, .34], [.50, .10, .05], [.018, .015, .016], [.70, .66, .58]]].map(c => new Float32Array(c.flat()));
export class Escena {
  constructor(cuerpos) { this.c = cuerpos }
  /* la pala que devuelve: pegada al contacto manda la simulación; lejos, la mano */
  devuelve(t) {
    const H = this.c.huesos(1, t), m = this.c.pala(1, t, H), k = 1 - sua(.003, .014, Math.abs(t)); if (k <= 0) return { H, q: m };
    const s = pala(t), x = v3.uni(v3.mez(m.x, s.x, k)), y0 = v3.mez(m.y, s.y, k), z = v3.uni(v3.cruz(x, y0)), q = { x, y: v3.cruz(z, x), z, p: v3.mez(m.p, s.p, k) }; q.en = u => v3.sum(q.p, v3.sum(v3.sum(v3.esc(q.x, u[0]), v3.esc(q.y, u[1])), v3.esc(q.z, u[2]))); return { H: this.c.manoDe(H, q), q };
  }
  ataca(t) { const H = this.c.huesos(0, t); return { H, q: this.c.pala(0, t, H) } }
  en(t) {
    const cuerpos = [], palas = []; let goma;
    [this.devuelve, this.ataca].forEach((f, i) => {
      const h = i || Math.abs(t) > .02 ? .002 : .0001, a = f.call(this, t), b = f.call(this, t - h), q = a.q, o = b.q; q.en ??= u => v3.sum(q.p, v3.sum(v3.sum(v3.esc(q.x, u[0]), v3.esc(q.y, u[1])), v3.esc(q.z, u[2])));
      const giro = v3.esc(['x', 'y', 'z'].reduce((s, e) => v3.sum(s, v3.cruz(o[e], q[e])), [0, 0, 0]), .5 / h);
      palas.push({ M: mat.de(q.x, q.y, q.z, q.p), vel: v3.esc(v3.res(q.p, o.p), 1 / h), giro, cen: q.p }); cuerpos.push({ Ha: this.c.filas(a.H), Hb: this.c.filas(b.H), ritmo: 1 / h, tinte: COLOR[i], cen: a.H.X[0], cabeza: a.H.X[15] }); if (!i) goma = q;
    });
    return { palas, cuerpos, ...estado(t, goma) };
  }
}
