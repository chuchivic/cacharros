// Cámara lenta: se guardan tres segundos (el vídeo ya sin tu mano, y las posturas) y se vuelven a dibujar a la cuarta parte. La mano no se congela entre fotogramas: se calcula de nuevo en cada instante.
import { puntosCam } from './ajuste.js';
import { Montaje } from './montaje.js';
import { M3, clamp, mix } from './util.js';
import { NP } from './esqueleto.js';
export const DURA = 3, FRENO = 4;
const cub = (a, b, c, d, t) => { const m = (c - a) / 2, n = (d - b) / 2, t2 = t * t, t3 = t2 * t; return (2 * t3 - 3 * t2 + 1) * b + (t3 - 2 * t2 + t) * m + (3 * t2 - 2 * t3) * c + (t3 - t2) * n; };
export class Lenta {
  constructor() { this.modo = null; }
  empieza(ahora) { this.modo = 'graba'; this.t0 = ahora; this.F = []; this.P = []; this.ev = []; }
  suceso(ts, e) { if (this.modo === 'graba') this.ev.push({ ts, ...e }); }
  // un fotograma medido: q son las manos que se han dibujado
  guarda(L, ts, manos, esc, luz) {
    if (this.modo !== 'graba') return; this.F.push({ ts, luz: { ...luz }, M: manos.map(({ q, des, brazo }) => ({ id: q.id, tipo: q.tipo, prop: q.prop, th: Float64Array.from(q.vis.th), R: [...q.vis.R], t: [...q.vis.t], s: q.vis.s, des: des || [0, 0, 0], brazo: [...brazo], cam: q.cam, de: q.cam !== undefined ? q.viejo?.g.tipo : null, monta: q.monta, cae: q.cae, ab: q.ab || 0 })) }); if (!this.P.length || ts - this.P.at(-1).ts > 62) this.P.push({ ts, l: L.lamina(esc) });
  }
  repite() { this.modo = 'repite'; this.tl = this.F[0].ts; this.i = 0; this.nE = 0; this.ma = new Map(); }
  get fin() { return this.F.at(-1).ts; }
  // dt real; devuelve lo que hay que dibujar en ese instante
  lee(dt, malla) {
    this.tl += dt * 1000 / FRENO; const F = this.F; while (this.i < F.length - 2 && F[this.i + 1].ts <= this.tl) this.i++; const i = this.i, A = F[i], B = F[Math.min(F.length - 1, i + 1)], k = clamp((this.tl - A.ts) / Math.max(1, B.ts - A.ts)), Z = F[Math.max(0, i - 1)], Y = F[Math.min(F.length - 1, i + 2)], sal = [];
    for (const a of A.M) { const b = B.M.find(m => m.id === a.id && m.s === a.s) || a, z = Z.M.find(m => m.id === a.id && m.s === a.s) || a, y = Y.M.find(m => m.id === a.id && m.s === a.s) || b, q = { th: new Float64Array(NP), s: a.s, R: M3.orto(a.R.map((v, j) => mix(v, b.R[j], k))), t: a.t.map((v, j) => cub(z.t[j], v, b.t[j], y.t[j], k)) }; for (let j = 0; j < NP; j++) q.th[j] = mix(a.th[j], b.th[j], k) * .4 + cub(z.th[j], a.th[j], b.th[j], y.th[j], k) * .6;
      const g = malla(a.tipo); if (!g) continue; let e = this.ma.get(a.id); if (!e || e.tipo !== a.tipo || !e.mont.g.gl) { e = { id: a.id, tipo: a.tipo, viejo: a.de && e ? e.mont : a.de && malla(a.de) ? new Montaje(malla(a.de), a.prop) : null, mont: new Montaje(g, a.prop) }; this.ma.set(a.id, e); } e.cam = a.cam === undefined ? undefined : mix(a.cam, b.cam ?? 1, k); const m = (p) => mix(a[p], b[p], k); sal.push({ e, vis: q, J: puntosCam(q, a.prop, {}), brazo: a.brazo.map((v, j) => mix(v, b.brazo[j], k)), des: a.des.map((v, j) => mix(v, b.des[j], k)), monta: m('monta'), cae: m('cae'), ab: m('ab') }); }
    const P = this.P; let p = 0; while (p < P.length - 1 && P[p + 1].ts <= this.tl) p++; const pa = P[p], pb = P[Math.min(P.length - 1, p + 1)], ev = []; while (this.nE < this.ev.length && this.ev[this.nE].ts <= this.tl) ev.push(this.ev[this.nE++]);
    return { manos: sal, luz: A.luz, a: pa.l, b: pb.l, k: clamp((this.tl - pa.ts) / Math.max(1, pb.ts - pa.ts)), ev, acaba: this.tl >= this.fin, va: (this.tl - F[0].ts) / Math.max(1, this.fin - F[0].ts) };
  }
  acaba(L) { this.P?.forEach(p => L.borra(p.l)); this.P = []; this.F = []; this.ma = null; this.modo = null; }
}
