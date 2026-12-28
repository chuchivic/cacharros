// La losa donde se mezcla. Se guarda cuántas gotas hay de cada tubo; remover las lleva a su mezcla exacta.
import { Lienzo } from './lienzo.js';
import { TUBOS, junta } from './color.js';
const { Pincel, mezcla } = globalThis.Pintura, ANCHO = 380, MAX = 44;
export class Mesa {
  constructor(cv) { this.cv = cv; const H = Math.round(ANCHO * cv.clientHeight / Math.max(1, cv.clientWidth)) || 130; this.S = new Lienzo(cv, ANCHO, H, { fondo: mezcla({ blanco: 9, negro: .1, sombra: .12 }), trama: 0, brillo: .5 }); this.p = new Pincel; this.limpia(); }
  limpia() { this.gotas = TUBOS.map(() => 0); this.vetas = 0; this.S.h.fill(0); this.S.todo(); this.n = 0; }
  get total() { return this.gotas.reduce((a, b) => a + b, 0); }
  get color() { return junta(this.gotas); }
  echa(t) {
    // Con la losa llena se retira de todo por igual: la proporción no cambia y cada gota sigue contando
    if (this.total >= MAX) this.gotas = this.gotas.map(g => g * .8);
    const { W, H } = this.S; this.gotas[t]++; const n = this.n++, a = n * 2.4 + .6, d = Math.min(1, .18 + n * .07) * .62, r = 15;
    const x = W * .47 + Math.cos(a) * d * H * .75, y = H * .5 + Math.sin(a) * d * H * .42; this.S.monton(x, y, r, TUBOS[t].k, n + 3);
    this.vetas = this.gotas.filter(g => g > 0).length < 2 ? 0 : Math.min(1, this.vetas + Math.max(.3, 2 / this.total));
  }
  punto(e) { const r = this.cv.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * this.S.W, (e.clientY - r.top) / r.height * this.S.H]; }
  baja(x, y) { this.p.L.fill(.25); if (this.total) { const q = this.color; for (let i = 0; i < this.p.L.length; i++) this.p.q.set(q, i * 9); } else this.p.L.fill(0); this.x = x; this.y = y; if (this.total) this.p.baja(this.S, x, y, .8, 15); }
  mueve(x, y) {
    if (!this.total) return 0; const d = Math.hypot(x - this.x, y - this.y); this.x = x; this.y = y; this.p.mueve(x, y, .8); const ya = !this.vetas;
    this.vetas *= Math.exp(-d / 330); if (this.vetas < .07) this.vetas = 0;
    const { k, h, W, H } = this.S, q = this.color, lejos = Math.min(.25, d / 700), R = 46, charco = Math.min(H * .43, 24 + 5.5 * Math.sqrt(this.total));
    for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) { const i = Y * W + X, u = (X - W * .47) / 1.55, v = Y - H * .5, r = Math.hypot(u, v) * (1 + .06 * Math.sin(3 * Math.atan2(v, u) + 1) + .035 * Math.sin(7 * Math.atan2(v, u)));
      if (r < charco) { const f = lejos * .5; if (h[i] < .01) { for (let b = 0; b < 9; b++) k[i * 9 + b] = q[b]; } h[i] += (.62 * Math.min(1, (charco - r) / 5) - h[i]) * f; } if (h[i] < .01) continue; const c = 1 - Math.hypot(X - x, Y - y) / R, a = this.vetas ? lejos * (.35 + (c > 0 ? c * 2.2 : 0)) : 1, j = i * 9; for (let b = 0; b < 9; b++) k[j + b] += (q[b] - k[j + b]) * Math.min(1, a); }
    if (!ya || d > .5) this.S.todo(); return d;
  }
  sube() { this.p.sube(); }
  // Lo que se lleva la brocha: la mezcla, o sus vetas si no se ha removido
  cerdas() { const q = this.color; if (!this.vetas) return () => q; const { k, h } = this.S, hay = []; for (let i = 0; i < h.length; i += 7) if (h[i] > .1) hay.push(i);
    return i => { if (!hay.length) return q; const j = hay[(i / 6 | 0) * 7919 % hay.length] * 9, v = Math.min(1, this.vetas * 1.3); return q.map((c, b) => c + (k[j + b] - c) * v); }; }
}
