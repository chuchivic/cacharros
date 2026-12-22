// Calidad automática: mira cuánto tarda de verdad cada fotograma y sube o baja la resolución.
export class Calidad {
  constructor() {
    this.dprMax = Math.min(devicePixelRatio || 1, 2.25);
    this.nivel = 1; this.niveles = [1, .84, .7, .58, .48, .4];            // fracción de la resolución máxima
    this.i = Math.min(devicePixelRatio, 3) > 2 ? 1 : 0; this.t = []; this.espera = 0; this.techo = 0; this.fijo = null;
    this.js = []; this.fps = 60;
  }
  get dpr() { return this.fijo || Math.max(.7, this.dprMax * this.niveles[this.i]); }
  // Devuelve true si hay que cambiar la resolución
  anotar(dt, js) {
    this.js.push(js); if (this.js.length > 90) this.js.shift();
    if (dt > 250) return false;                                       // pestaña dormida: no cuenta
    this.t.push(dt); if (this.t.length > 90) this.t.shift();
    this.espera -= dt; if (this.t.length < 45) return false;
    const m = this.mediana(this.t); this.fps = 1000 / m; this.p95 = this.mediana(this.t, .95); if (this.espera > 0 || this.fijo) return false;
    const antes = this.i;
    // iPhone en ahorro de energía: 30 fps clavados aunque bajemos la resolución. Entonces se deja nítido.
    if (this.previa && m > this.previa.m * .92 && m > 31 && m < 35.5) { this.i = this.previa.i; this.techo = 0; this.t30 = true; this.previa = null; this.espera = 1e9; this.t.length = 0; return true; }
    if (m > 20.5 && !this.previa) this.previa = { m, i: this.i }; else if (m <= 20.5) this.previa = null;
    if (m > 20.5 && this.i < this.niveles.length - 1) { this.techo = Math.max(this.techo, this.i + 1); this.i += m > 32 ? 2 : 1; this.i = Math.min(this.i, this.niveles.length - 1); this.espera = 1400; }
    else if (m < 17.6 && this.p95 < 21 && this.i > this.techo) { this.i--; this.espera = 6000; }
    else this.espera = 800;
    if (antes !== this.i) { this.t.length = 0; return true; }
    return false;
  }
  mediana(l, q = .5) { if (!l.length) return 0; const s = [...l].sort((a, b) => a - b); return s[Math.floor((s.length - 1) * q)]; }
  get sombraMapa() { return 1024; }
}
