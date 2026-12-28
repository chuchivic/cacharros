// La superficie del motor de óleo, mirada con la luz que haya y repintando solo los cuadritos que cambian.
import { CURVA, MATRIZ } from './color.js';
const { Superficie } = globalThis.Pintura, T = 16;
export class Lienzo extends Superficie {
  sucio(x0, y0, x1, y1) {
    const w = this.tw = Math.ceil(this.W / T), a = Math.ceil(this.H / T), t = this.tocado ??= new Uint8Array(w * a);
    x0 = Math.max(0, x0 / T | 0); y0 = Math.max(0, y0 / T | 0); x1 = Math.min(w - 1, x1 / T | 0); y1 = Math.min(a - 1, y1 / T | 0);
    for (let y = y0; y <= y1; y++) t.fill(1, y * w + x0, y * w + x1 + 1); this.hay = true;
  }
  todo() { this.sucio(0, 0, this.W, this.H); }
  colorea(x0, y0, x1, y1) {
    const { W, h, hs, k, alto, rgb } = this, M = this.M || MATRIZ.dia, lim = v => CURVA[v <= 0 ? 0 : v >= 1 ? 4096 : v * 4096 | 0];
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
      const i = y * W + x, n = i * 4, j = i * 9, fino = h[i] < .42, s = 1 / k[j + 8]; let r = 0, v = 0, a = 0;
      for (let b = 0; b < 8; b++) { let R; if (fino) R = this.capa(i, b); else { const q = k[j + b] * s; R = 1 + q - Math.sqrt(q * q + 2 * q); } const m = M[b]; r += m[0] * R; v += m[1] * R; a += m[2] * R; }
      alto[i] = h[i] + hs[i]; rgb[n] = lim(r); rgb[n + 1] = lim(v); rgb[n + 2] = lim(a); rgb[n + 3] = 255;
    }
  }
  pinta() {
    if (!this.hay && !this.rever) return; const g = this.gl, { W, H, tw, tocado: t } = this;
    if (this.hay) {
      if (g) g.pixelStorei(g.UNPACK_ROW_LENGTH, W);
      for (let j = 0; j * T < H; j++) for (let i = 0; i < tw; i++) {
        if (!t[j * tw + i]) continue; let k = i; while (k < tw && t[j * tw + k]) k++;
        const x = i * T, y = j * T, X = Math.min(W, k * T), Y = Math.min(H, y + T); this.colorea(x, y, X, Y); i = k; if (!g) continue;
        g.pixelStorei(g.UNPACK_SKIP_PIXELS, x); g.pixelStorei(g.UNPACK_SKIP_ROWS, y);
        g.activeTexture(g.TEXTURE0); g.texSubImage2D(g.TEXTURE_2D, 0, x, y, X - x, Y - y, g.RGBA, g.UNSIGNED_BYTE, this.rgb);
        g.activeTexture(g.TEXTURE1); g.texSubImage2D(g.TEXTURE_2D, 0, x, y, X - x, Y - y, g.RED, g.FLOAT, this.alto);
      }
      if (g) for (const p of [g.UNPACK_ROW_LENGTH, g.UNPACK_SKIP_PIXELS, g.UNPACK_SKIP_ROWS]) g.pixelStorei(p, 0);
      t.fill(0); this.hay = false;
    }
    this.rever = false;
    if (!g) { this.c2.putImageData(new ImageData(new Uint8ClampedArray(this.rgb.buffer), W, H), 0, 0); return; }
    g.viewport(0, 0, this.cv.width, this.cv.height); const l = Math.hypot(...this.luz);
    g.uniform3f(this.U('L'), ...this.luz.map(v => v / l)); g.uniform1f(this.U('trama'), this.trama); g.uniform1f(this.U('brillo'), this.brillo); g.drawArrays(g.TRIANGLES, 0, 3);
  }
  // Una copia de lo que se ve ahora, encima, que se va borrando: así cambia la luz sin saltos
  funde(ms) { const cv = this.cv, f = document.createElement('canvas'); this.pinta(); if (!cv.width) return; f.width = cv.width; f.height = cv.height; f.getContext('2d').drawImage(cv, 0, 0); f.className = 'antes'; f.setAttribute('aria-hidden', 'true'); cv.after(f);
    f.animate({ opacity: [1, 0] }, { duration: ms, easing: 'ease-in-out' }).onfinish = () => f.remove(); }
}
