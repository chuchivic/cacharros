// Filtro y predicción del movimiento, eje a eje.
// Kalman de velocidad constante cuya agilidad se adapta: quieto filtra mucho, en marcha casi nada.
export class FiltroEje {
  // ruido: temblor típico de la medida (cm). calma/brio: aceleración supuesta en reposo y en movimiento (cm/s²)
  // adelanto: el modelo de cara reacciona unos ms tarde en ese eje (medido con pruebas/); se compensa
  constructor({ ruido, calma, brio, adelanto = 0 }) { this.r = this.r0 = ruido; this.adelanto = adelanto; this.calma = calma; this.brio = brio; this.reiniciar(); }
  reiniciar() { this.t = null; this.x = 0; this.v = 0; this.a = this.b = this.c = 0; this.act = 0; this.z1 = this.z2 = null; this.rm = this.r0; }
  medir(z, t) {
    t -= this.adelanto;
    // temblor real de esta cámara con esta luz: la segunda diferencia borra el movimiento y deja el ruido
    if (this.z2 !== null) { const e = Math.abs(z - 2*this.z1 + this.z2) / 2.45 / .8; this.rm += (e - this.rm) * (e < this.rm ? .12 : .035); this.r = Math.min(this.r0 * 6, Math.max(this.r0, 1.5 * this.rm)); }
    this.z2 = this.z1; this.z1 = z;
    if (this.t === null) { this.t = t; this.x = z; this.v = 0; this.a = this.r**2; this.b = 0; this.c = 25; return; }
    const dt = Math.min(.25, Math.max(.001, (t - this.t) / 1000)); this.t = t;
    // movimiento: ¿las sorpresas van todas hacia el mismo lado? El ruido se anula consigo mismo; un gesto, no.
    const xp = this.x + this.v*dt, inn = z - xp;
    this.act += (inn/this.r - this.act) * (1 - Math.exp(-dt / .08));
    const m = Math.min(1, Math.max(0, (Math.abs(this.act) - 1) / 1.4) + Math.min(1, Math.max(0, Math.abs(this.v) - 1.2) / 8));
    const q = (this.calma + (this.brio - this.calma) * m) ** 2;
    let a = this.a + 2*dt*this.b + dt*dt*this.c + q*dt**4/4, b = this.b + dt*this.c + q*dt**3/2, c = this.c + q*dt*dt;
    const s = a + this.r**2, k1 = a/s, k2 = b/s;
    this.x = xp + k1*inn; this.v += k2*inn;
    this.a = (1-k1)*a; this.b = (1-k1)*b; this.c = c - k2*b;
  }
  // posición dentro de h segundos. A baja velocidad no se predice: predecir ruido es temblar.
  predecir(h) {
    const s = Math.abs(this.v), g = Math.min(1, Math.max(0, (s - .6) / 2.4));
    return this.x + this.v * h * g;
  }
}

export class FiltroOjo {
  constructor() {
    // la profundidad se mide peor que la posición lateral, así que se le exige más calma
    this.ejes = [new FiltroEje({ ruido: .07, calma: 3, brio: 160 }), new FiltroEje({ ruido: .07, calma: 3, brio: 160, adelanto: 12 }), new FiltroEje({ ruido: .3, calma: 10, brio: 110, adelanto: 75 })];
    this.reiniciar();
  }
  reiniciar() { this.ejes.forEach(e => e.reiniciar()); this.sal = null; this.tSal = 0; this.err = [0, 0, 0]; this.pend = false; }
  medir(p, t) { this.ejes.forEach((e, i) => e.medir(p[i], t)); this.pend = true; }
  get activo() { return this.ejes[0].t !== null; }
  // Estado estimado en el instante t (ms). Las correcciones entran repartidas en ~2 fotogramas, no de golpe.
  leer(t, maxH = .14) {
    const h = Math.min(maxH, Math.max(0, (t - this.ejes[0].t) / 1000));
    const p = this.ejes.map(e => e.predecir(h + e.adelanto / 1000));
    const dt = Math.max(0, (t - this.tSal) / 1000);
    if (this.sal) {
      if (this.pend) { this.pend = false; for (let i = 0; i < 3; i++) this.err[i] = this.previsto(i, t) - p[i]; }
      const k = Math.exp(-dt / .014);
      for (let i = 0; i < 3; i++) { this.err[i] *= k; if (Math.abs(this.err[i]) > 12) this.err[i] = 0; p[i] += this.err[i]; }
    }
    this.vSal = this.ejes.map(e => e.v); this.sal = p; this.tSal = t;
    return p;
  }
  previsto(i, t) { return this.sal[i] + (this.vSal[i] || 0) * Math.min(.05, (t - this.tSal) / 1000); }
}
