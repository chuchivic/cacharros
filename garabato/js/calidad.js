// Ajusta la resolución y las sombras para que siempre vaya fluido.
const N = [[2, 2048, 2], [1.7, 1536, 2], [1.4, 1536, 2], [1.15, 1024, 2], [.95, 1024, 1], [.75, 768, 1]];
export class Calidad {
  constructor(E, M) { this.E = E; this.M = M; const d = devicePixelRatio || 1; this.max = N.findIndex(n => n[0] <= d); if (this.max < 0) this.max = N.length - 1; if (d < 1.15) this.max = 3; const m = matchMedia('(pointer:coarse)').matches; this.n = Math.max(this.max, m ? 1 : 0); this.dt = []; this.js = []; this.bien = 0; this.subidas = 0; this.pon(); }
  get dpr() { return this.fijo || Math.min(N[this.n][0], devicePixelRatio || 1); }
  pon() { const [, s, it] = N[this.n]; if (this.E.tamS !== s) { this.E.tamS = s; this.E.fbo(); } this.iter = it; for (const b of this.M.b) b.c.iter = it; if (this.E.w) this.E.talla(this.E.w, this.E.h, this.dpr); }
  mide(d, js, quieto) { for (const b of this.M.b) b.c.iter = this.iter; if (d > 90) return; this.dt.push(d); this.js.push(js); if (this.dt.length > 60) { this.dt.shift(); this.js.shift(); } if (this.fijo || this.dt.length < 50) return; const m = this.mediana(this.dt); if (m > 21.5 && this.n < N.length - 1) { this.n++; this.dt.length = 0; this.bien = 0; this.pon(); } else if (m < 17.6 && !quieto && this.n > this.max && this.subidas < 2) { if (++this.bien > 420) { this.n--; this.subidas++; this.bien = 0; this.dt.length = 0; this.pon(); } } else this.bien = 0; }
  mediana(a) { const b = a.slice().sort((x, y) => x - y); return b[b.length >> 1] || 0; } p95(a) { const b = a.slice().sort((x, y) => x - y); return b[b.length * .95 | 0] || 0; }
}
