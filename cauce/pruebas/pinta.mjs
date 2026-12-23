// Dibuja un valle en PNG sin navegador: relieve sombreado, agua y barro. Solo para mirar.
import { deflateSync } from 'node:zlib';
import { writeFileSync } from 'node:fs';
import { N } from '../js/nucleo.js';

function crc(b) { let c, r = -1; for (const x of b) { c = (r ^ x) & 255; for (let k = 0; k < 8; k++) c = c & 1 ? (c >>> 1) ^ 0xedb88320 : c >>> 1; r = (r >>> 8) ^ c; } return (r ^ -1) >>> 0; }
export function png(ruta, w, h, rgb) {
  const t = (n, d) => { const b = Buffer.alloc(12 + d.length); b.writeUInt32BE(d.length); b.write(n, 4); d.copy(b, 8); b.writeUInt32BE(crc(b.subarray(4, 8 + d.length)), 8 + d.length); return b; };
  const ih = Buffer.alloc(13); ih.writeUInt32BE(w); ih.writeUInt32BE(h, 4); ih[8] = 8; ih[9] = 2;
  const f = Buffer.alloc(h * (w * 3 + 1));
  for (let y = 0; y < h; y++) Buffer.from(rgb.buffer, y * w * 3, w * 3).copy(f, y * (w * 3 + 1) + 1);
  writeFileSync(ruta, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), t('IHDR', ih), t('IDAT', deflateSync(f)), t('IEND', Buffer.alloc(0))]));
}
export function lienzo(col, fil, e = 2) { const w = N * e * col, h = N * e * fil; return { w, h, e, rgb: new Uint8Array(w * h * 3) }; }
export function dibuja(v, c, cx, cy, modo = 'agua') {
  const { e, w, rgb } = c;
  for (let y = 0; y < N * e; y++) for (let x = 0; x < N * e; x++) {
    const X = Math.min(N - 2, Math.max(1, (x / e) | 0)), Y = Math.min(N - 2, Math.max(1, (y / e) | 0)), i = Y * N + X;
    const gx = (v.b[i + 1] - v.b[i - 1]) / 2, gy = (v.b[i + N] - v.b[i - N]) / 2, m = Math.hypot(gx, gy, 1);
    const l = Math.max(0.12, (gx * 0.55 + gy * 0.45 + 0.7) / m), a = v.b[i] / 90;
    const d = v.tablaDura[v.capa(i)];
    let r = 150 + 90 * a, g = 130 + 90 * a, b = 100 + 90 * a;
    if (v.L[i] < 0.12) { r = 175 - 70 * d; g = 130 - 50 * d; b = 95 - 20 * d; }
    const ve = v.V[i]; r += (95 - r) * ve * 0.7; g += (125 - g) * ve * 0.7; b += (60 - b) * ve * 0.7;
    if (v.T[i] > 0.3) { r *= 0.6; g *= 0.75; b *= 0.6; }
    r *= l; g *= l; b *= l;
    if (modo === 'agua') { const h = v.h[i]; if (h > 0.03) { const t = Math.min(0.95, 0.45 + h * 0.4), mu = Math.min(1, v.s[i] / h * 8); r += (40 + 130 * mu - r) * t; g += (95 + 20 * mu - g) * t; b += (150 - 80 * mu - b) * t; } }
    else { const q = Math.min(1, Math.log10(1 + v.Q[i]) / 5); r += (20 - r) * q; g += (60 - g) * q; b += (200 - b) * q; }
    const p = ((cy * N * e + y) * w + cx * N * e + x) * 3;
    rgb[p] = Math.max(0, Math.min(255, r)); rgb[p + 1] = Math.max(0, Math.min(255, g)); rgb[p + 2] = Math.max(0, Math.min(255, b));
  }
}
