// Qué instante del surco se está OYENDO ahora mismo. De aquí sale la posición de todo; nadie más lleva la cuenta.
// El plato dice por dónde va lo que está calculando; eso tarda en salir por el altavoz (la latencia), así que se busca en lo ya dicho.
const N = 512;
export class Reloj {
  constructor(ctx) { this.ctx = ctx; this.h = Array.from({ length: N }, () => ({ t: 0, p: 0, r: 0 })); this.i = 0; this.gen = 0; this.vacia(0); }
  vacia(T) { this.i = 0; this.T = T; this.r = 0; this.nuevo = true; this.error = 0; }
  apunta(m) { if (m.gen !== this.gen) return; const h = this.h[this.i++ % N]; h.t = m.t; h.p = m.p; h.r = m.r; }
  /** Hora del sonido que sale ahora por el altavoz. ahora: performance.now() */
  altavoz(ahora) {
    const c = this.ctx, o = c.getOutputTimestamp?.(); if (o?.performanceTime > 0 && o.contextTime > 0) return Math.min(c.currentTime, o.contextTime + (ahora - o.performanceTime) / 1000);
    return c.currentTime - (c.outputLatency || c.baseLatency || 0);
  }
  /** Segundo de surco que se calculó a la hora tc. */
  busca(tc) {
    if (!this.i) return null; const ult = this.h[(this.i - 1) % N]; if (tc >= ult.t) return { p: ult.p + Math.min(tc - ult.t, 0.25) * ult.r, r: ult.r }; // si la página se atasca, lo último que se sabe del plato puede ser viejo: se sigue a esa velocidad
    for (let k = this.i - 2; k >= Math.max(0, this.i - N); k--) { const a = this.h[k % N]; if (a.t <= tc) { const b = this.h[(k + 1) % N], f = (tc - a.t) / (b.t - a.t); return { p: a.p + (b.p - a.p) * f, r: a.r + (b.r - a.r) * f }; } }
    const a = this.h[Math.max(0, this.i - N) % N]; return { p: a.p, r: 0 }; // aún no ha sonado nada
  }
  /** Avanza dt segundos. adelanta: lo que tardará en verse este fotograma. */
  actualiza(dt, ahora, adelanta = 0) {
    const m = this.busca(this.altavoz(ahora) + adelanta); if (!m) return this.T;
    // la medida tiembla unos milisegundos: se avanza a la velocidad del disco y se corrige poco a poco
    const T = this.T + dt * (this.nuevo ? m.r : (m.r + this.r) / 2), e = this.error = m.p - T; if (this.nuevo || Math.abs(e) > 0.08) { this.T = m.p; this.nuevo = false; } else this.T = Math.max(this.T, T + e * Math.min(1, dt * 6)); this.r = m.r; return this.T;
  }
}
