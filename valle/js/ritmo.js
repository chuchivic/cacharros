// La calidad adaptable: mira cuánto tarda cada cuadro y sube o baja un peldaño para no perder el paso.

// De más a menos. Primero se pinta más pequeño, que casi no se nota; después se dibujan menos hojas, hierba y nubes.
export const PELDANOS = [['alta', 1], ['alta', .86], ['alta', .74], ['media', .84], ['media', .70], ['ligera', .85], ['ligera', .70], ['ligera', .55]];

/** Peldaño de salida según el aparato. */
export function peldanoInicial(gl, tactil) {
  const x = gl.getExtension('WEBGL_debug_renderer_info'), n = x ? String(gl.getParameter(x.UNMASKED_RENDERER_WEBGL)) : '';
  if (/swiftshader|llvmpipe|software|basic render/i.test(n)) return 7; if (tactil) return /apple/i.test(n) ? 3 : 4; return /intel|uhd|iris|mali|adreno|powervr/i.test(n) ? 3 : 0;
}

export class Ritmo {
  /** meta: milisegundos por cuadro (16,7 en ordenador, 33,3 en tableta). aplica(nivel, escala) cambia el pintor. */
  constructor(meta, i, aplica) { Object.assign(this, { meta, i, aplica, n: 0, suma: 0, calma: 0, espera: 2, fallo: PELDANOS.map(() => -1e9), t: 0 }); }
  cuadro(dt) {
    this.t += dt; if (dt > .25) return; if ((this.espera -= dt) > 0) return; this.n++; this.suma += dt * 1000; if (this.suma < 1100 || this.n < 12) return;
    const m = this.suma / this.n; this.n = this.suma = 0; this.media = m;
    if (m > this.meta * 1.13 && this.i < PELDANOS.length - 1) { this.fallo[this.i] = this.t; this.calma = 0; this.va(this.i + (m > this.meta * 1.9 ? 2 : 1)); }
    else if (m < this.meta * 1.04) { this.calma++; if (this.calma > 7 && this.i > 0 && this.t - this.fallo[this.i - 1] > 90) { this.calma = 0; this.va(this.i - 1); } } else this.calma = 0;
  }
  va(i) { this.i = Math.min(PELDANOS.length - 1, Math.max(0, i)); this.espera = .8; this.aplica(...PELDANOS[this.i]); }
}
