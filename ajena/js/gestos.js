// Los gestos: yema con yema (una nota), pellizcar y tirar (se abre en piezas), chasquido y palmada.
// Se miran los puntos del modelo, no los de la mano dibujada: en un contacto son más de fiar.
import { clamp, suave, menos, largo } from './util.js';
const d3 = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
// c: distancia de la yema del pulgar a cada una de las otras, en palmas (imagen y profundidad juntas); r: de cada yema a su nudillo
export function yemas(h, asp, esc) {
  const { l, w } = h, pw = d3(w[0], w[9]) || 1e-6, c = [8, 12, 16, 20].map(j => Math.hypot(Math.hypot((l[4][0] - l[j][0]) * asp, l[4][1] - l[j][1]) / esc, Math.max(0, d3(w[4], w[j]) / pw - .2))), r = [0, 1, 2, 3].map(f => d3(w[8 + 4 * f], w[5 + 4 * f]) / pw); let k = 0; for (let i = 1; i < 4; i++) if (c[i] < c[k]) k = i;
  const seg = Math.min(...c.filter((_, i) => i !== k)), sola = seg - c[k], otras = r.reduce((s, v, i) => s + (i === k ? 0 : v / 3), 0);
  // en el puño el pulgar también queda cerca de una yema, pero están todas juntas y recogidas
  return { c, r, k, sola, otras, vale: sola > .28 && r[k] > [.5, .48, .4, .28][k] && otras > .42 };
}
export const contacto = y => y.vale ? suave(.50, .30, y.c[y.k]) * suave(.26, .42, y.sola) : 0;
export class Gestos {
  constructor() { this.dedo = -1; this.n = 0; this.t = 0; this.carga = null; this.pel = null; this.chas = -1e9; this.ab = 0; this.v = 0; this.meta = 0; }
  olvida() { this.dedo = -1; this.n = 0; this.carga = null; this.pel = null; this.meta = 0; }
  // m: la mano recién medida; otra: la otra, si está. Devuelve lo que acaba de pasar
  mide(m, otra, ts) {
    const y = yemas({ l: m.O.x.map((v, i) => [v, -m.O.y[i], 0]), w: m.crudo.w }, 1, m.O.esc), sal = [], cerca = y.vale && y.c[y.k] < .36 ? y.k : -1; this.y = y;
    if (this.dedo >= 0) { if (y.c[this.dedo] > .52 || (cerca >= 0 && cerca !== this.dedo && y.c[this.dedo] > .4)) { this.suelta = { k: this.dedo, t: this.ts, r: this.r0 }; this.dedo = -1; this.n = 0; if (this.pel) { this.pel = null; sal.push({ q: 'suelta' }); } } }
    if (this.dedo < 0) { if (cerca >= 0 && cerca === this.cand) this.n++; else this.n = cerca >= 0 ? 1 : 0; this.cand = cerca; if (this.n && (this.n > 1 || (y.c[cerca] < .26 && y.sola > .5 && m.act < .5))) { this.dedo = cerca; this.r0 = y.r; sal.push({ q: 'toca', k: cerca }); if (!cerca) { const P = this.sitio(m); let sobre = null; if (otra?.hay && otra.J) { const f = m.f; let b = 9; for (const c of otra.J.C) b = Math.min(b, Math.hypot(f * c[0] / -c[2] - P[0], f * c[1] / -c[2] - P[1]) / otra.esc); if (b < .32) sobre = otra; } this.pel = { P, de: sobre || m, esc: sobre ? otra.esc : m.esc, z: m.J.C[0][2] }; } } }
    if (this.dedo >= 0) { this.ts = ts; this.r0 = y.r; }
    // pellizcar y tirar: cuánto se ha alejado la pinza de donde se cerró
    if (this.pel) { const p = this.pel, P = this.sitio(m), d = Math.hypot(P[0] - p.P[0], P[1] - p.P[1]) / p.esc, z = Math.abs(m.J.C[0][2] - p.z) / 5; this.tira = Math.hypot(d, z > .25 ? z : 0); } else this.tira = 0;
    // chasquido: el corazón (o el anular) se escapa del pulgar y cae en la palma él solo
    const s = this.suelta; if (s && ts - s.t < 420) { const k = s.k; if (k && k < 3 && ts - this.chas > 500) { const cae = s.r[k] - y.r[k], ind = s.r[0] - y.r[0]; if (cae > .26 && ind < cae * .45 && y.c[k] > .4) { this.chas = ts; this.suelta = null; sal.push({ q: 'chasquido', k }); } } } else this.suelta = null;
    return sal;
  }
  sitio(m) { return [(m.O.x[4] + m.O.x[8]) / 2, (m.O.y[4] + m.O.y[8]) / 2]; }
  // la mano que se abre lo hace como si las piezas colgaran de muelles
  mueve(dt) { const n = Math.max(1, Math.ceil(dt / .008)), h = dt / n, k = this.meta > this.ab ? 60 : 130, r = this.meta > this.ab ? 11 : 13; for (let i = 0; i < n; i++) { this.v += ((this.meta - this.ab) * k - this.v * r) * h; this.ab += this.v * h; if (this.ab < 0) { this.ab = 0; this.v = Math.abs(this.v) * .25; } } if (!this.meta && this.ab < .004 && Math.abs(this.v) < .05) this.ab = this.v = 0; return clamp(this.ab, 0, 1.15); }
}
// La palmada: dos manos que se juntan deprisa. A menudo el modelo pierde una justo al tocarse: vale igual si iban lanzadas
export class Palmada {
  constructor() { this.h = []; this.ult = -1e9; }
  mide(M, ts) {
    if (M.length > 1) { const [a, b] = M, e = (a.esc + b.esc) / 2, d = Math.hypot(a.cen[0] - b.cen[0], a.cen[1] - b.cen[1]) / e, z = Math.abs(Math.log(a.esc / b.esc)); this.h.push({ t: ts, d, z, c: [(a.cen[0] + b.cen[0]) / 2, (a.cen[1] + b.cen[1]) / 2] }); }
    this.h = this.h.filter(q => ts - q.t < 450); if (!this.h.length || ts - this.ult < 650) return null; const u = this.h.at(-1), lejos = this.h.reduce((m, q) => q.d > m.d ? q : m), va = lejos.t < u.t ? (lejos.d - u.d) / ((u.t - lejos.t) / 1000) : 0, falta = M.length < 2 && ts - u.t < 260;
    if (u.z < .5 && lejos.d - u.d > .5 && va > 2.2 && (u.d < 1.05 || (falta && u.d - va * (ts - u.t) / 1000 < 1.05))) { this.ult = ts; this.h = []; return { c: u.c, fza: clamp(va / 9, .4, 1) }; } return null;
  }
}
