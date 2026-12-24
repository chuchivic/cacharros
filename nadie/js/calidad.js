// Calidad automática: mira lo que tarda de verdad cada imagen y sube o baja resolución, suavizado y sombras.
const med = (l, q = .5) => { const s = [...l].sort((a, b) => a - b); return s[Math.floor((s.length - 1) * q)] || 0; };
//               lado   MSAA sombra mapa  difusión
const NIVELES = [[1,    4,   14,    1024, 512], [.86, 4, 12, 1024, 512], [.74, 4, 10, 1024, 512], [.64, 2, 8, 1024, 384], [.54, 2, 6, 512, 384], [.45, 0, 5, 512, 256]];
export class Calidad {
  constructor() { this.i = 1; this.techo = 0; this.t = []; this.js = []; this.espera = 1500; this.fps = 60; this.holgura = 1; const f = new URLSearchParams(location.search).get('calidad'); if (f !== null) { this.i = Math.min(NIVELES.length - 1, +f || 0); this.fijo = true; } }
  // Píxeles que se pintan: como mucho 2,6 millones, aunque la pantalla tenga más
  aplicar(E, w, h) { const [lado, ms, taps, mapa, dif] = NIVELES[this.i], dpr = Math.min(devicePixelRatio || 1, 2, Math.sqrt(2.6e6 / (w * h))); E.muestras = ms; E.sombras.tam(mapa); E.dif.tam(E.nDif = dif); E.ajusteSombra(taps, mapa); E.medir(w, h, dpr, lado); }
  anotar(dt, js) {
    this.js.push(js); if (this.js.length > 60) this.js.shift(); if (dt > 250) { this.t.length = 0; return false; }
    this.t.push(dt); if (this.t.length > 60) this.t.shift(); this.espera -= dt; if (this.t.length < 40) return false; const m = med(this.t); this.fps = 1000 / m; this.p95 = med(this.t, .95); this.cpu = med(this.js); if (this.fijo || this.espera > 0) return false; const antes = this.i, h = this.holgura;   // el bicho va a doce posturas por segundo: cada una puede tardar más
    // ahorro de energía del iPhone: 30 clavados aunque se baje. Entonces, nítido.
    if (h === 1 && this.previa && m > this.previa.m * .92 && m > 31 && m < 35.5) { this.i = this.previa.i; this.previa = null; this.espera = 6e4; this.t.length = 0; return true; }
    if (m > 20.5*h) { if (this.i < NIVELES.length - 1) { this.previa ||= { m, i: this.i }; this.techo = Math.max(this.techo, this.i + 1); this.i = Math.min(NIVELES.length - 1, this.i + (m > 32*h ? 2 : 1)); this.espera = 1300; } else this.espera = 3000; }
    else { this.previa = null; if (m < (h > 1 ? 22 : 17.6) && this.p95 < 21*h && this.i > this.techo) { this.i--; this.espera = 6000; } else this.espera = 800; }
    if (antes !== this.i) { this.t.length = 0; return true; } return false;
  }
}
