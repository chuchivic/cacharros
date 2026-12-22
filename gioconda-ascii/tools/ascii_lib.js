// Nucleo de la conversion imagen -> ASCII a color (compartido por gen.js y gen_anim.js).
// createConverter(base, opts) fija los niveles de tono con la imagen base y devuelve convert(img),
// que da por celda el indice de glifo y el color (RGB ya cuantizado a 5 bits) de cualquier fotograma.
const fs = require('fs');
const sharp = require('sharp');

const DEFAULTS = { cols: 200, gamma: 0.62, cgamma: 1.0, cwhite: 238, csat: 1.0, gk: 1.3, sharp: 1.2,
                   dens: 0.6, dp: 1.35, lc: 1.4, lcr: 7 };
const CELL = 1.667;                          // alto/ancho de celda (igual que en la medida de glifos)
const Y = (r, g, b) => 0.2126 * r + 0.7152 * g + 0.0722 * b;

// img = { data: Buffer RGB, width, height }
async function createConverter(base, o) {
  o = Object.assign({}, DEFAULTS, o);
  const COLS = o.cols, ROWS = Math.round(COLS * 1.5 / CELL);
  const G = JSON.parse(fs.readFileSync(__dirname + '/glyphs.json', 'utf8'));
  const GX = G.GX, GY = G.GY, NS = GX * GY;
  const chars = Object.keys(G.res), vecs = chars.map(c => G.res[c]);
  const subW = COLS * GX, subH = ROWS * GY;
  const raw = im => sharp(im.data, { raw: { width: im.width, height: im.height, channels: 3 } });
  const cells = im => raw(im).gamma().resize(COLS, ROWS, { fit: 'fill', kernel: 'lanczos3' }).removeAlpha().raw().toBuffer();

  const baseCells = await cells(base);
  const lum = new Float32Array(COLS * ROWS);
  for (let i = 0; i < lum.length; i++) lum[i] = Y(baseCells[i * 3], baseCells[i * 3 + 1], baseCells[i * 3 + 2]);
  const sorted = Float32Array.from(lum).sort();
  const lo = sorted[Math.floor(sorted.length * 0.005)], hi = sorted[Math.floor(sorted.length * 0.997)];

  function tone(r, g, b, GAM, WH, SA) {
    const y = Y(r, g, b);
    let t = (y - lo) / (hi - lo); t = t < 0 ? 0 : t > 1 ? 1 : t;
    const y2 = Math.pow(t, GAM) * WH;
    const k = y > 1 ? y2 / y : 1;
    r *= k; g *= k; b *= k;
    const yy = Y(r, g, b);
    r = yy + (r - yy) * SA; g = yy + (g - yy) * SA; b = yy + (b - yy) * SA;
    r = Math.max(0, r); g = Math.max(0, g); b = Math.max(0, b);
    const mx = Math.max(r, g, b); if (mx > 255) { const q = 255 / mx; r *= q; g *= q; b *= q; }
    return [r, g, b];
  }
  const q5 = v => (Math.min(255, Math.max(0, Math.round(v))) & 0xF8);

  async function convert(im) {
    const cellRGB = await cells(im);
    const subRGB = await raw(im).gamma().resize(subW, subH, { fit: 'fill', kernel: 'lanczos3' }).removeAlpha().raw().toBuffer();
    const tl = new Float32Array(subW * subH);
    for (let i = 0; i < subW * subH; i++) {
      const [r, g, b] = tone(subRGB[i * 3], subRGB[i * 3 + 1], subRGB[i * 3 + 2], o.gamma, 255, 1);
      tl[i] = Y(r, g, b) / 255;
    }
    const blurBuf = await sharp(Buffer.from(tl.map(v => Math.round(v * 255))), { raw: { width: subW, height: subH, channels: 1 } }).blur(o.lcr).raw().toBuffer();
    const tl2 = new Float32Array(tl.length);
    for (let y = 0; y < subH; y++) for (let x = 0; x < subW; x++) {
      let s = 0, n = 0;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const xx = x + dx, yy = y + dy; if (xx < 0 || yy < 0 || xx >= subW || yy >= subH) continue;
        s += tl[yy * subW + xx]; n++;
      }
      const b0 = tl[y * subW + x];
      let v = b0 + o.sharp * (b0 - s / n) + o.lc * (b0 - blurBuf[y * subW + x] / 255);
      v = o.dens * Math.pow(v < 0 ? 0 : v > 1.2 ? 1.2 : v, o.dp);
      tl2[y * subW + x] = v < 0 ? 0 : v > 1 ? 1 : v;
    }
    const ch = new Uint8Array(COLS * ROWS), rgb = new Uint8Array(COLS * ROWS * 3);
    const t = new Float32Array(NS);
    for (let cy = 0; cy < ROWS; cy++) for (let cx = 0; cx < COLS; cx++) {
      for (let sy = 0; sy < GY; sy++) for (let sx = 0; sx < GX; sx++)
        t[sy * GX + sx] = tl2[(cy * GY + sy) * subW + cx * GX + sx];
      let best = 0, be = 1e9;
      for (let k = 0; k < vecs.length; k++) {
        const v = vecs[k]; let e = 0;
        for (let i = 0; i < NS; i++) { const d = v[i] - t[i]; e += d * d; }
        if (e < be) { be = e; best = k; }
      }
      const i = cy * COLS + cx;
      ch[i] = best;
      const [r, g, b] = tone(cellRGB[i * 3], cellRGB[i * 3 + 1], cellRGB[i * 3 + 2], o.cgamma, o.cwhite, o.csat);
      rgb[i * 3] = q5(r * o.gk); rgb[i * 3 + 1] = q5(g * o.gk); rgb[i * 3 + 2] = q5(b * o.gk);
    }
    return { ch, rgb };
  }

  // fondo suave: imagen tonal a BGRES x resolucion de celda
  async function background(im, bgres) {
    const bgW = COLS * bgres, bgH = ROWS * bgres;
    const bgRaw = await raw(im).gamma().resize(bgW, bgH, { fit: 'fill', kernel: 'lanczos3' }).removeAlpha().raw().toBuffer();
    const out = Buffer.alloc(bgRaw.length);
    for (let i = 0; i < bgW * bgH; i++) {
      const [r, g, b] = tone(bgRaw[i * 3], bgRaw[i * 3 + 1], bgRaw[i * 3 + 2], o.cgamma, o.cwhite, o.csat);
      out[i * 3] = r; out[i * 3 + 1] = g; out[i * 3 + 2] = b;
    }
    return sharp(out, { raw: { width: bgW, height: bgH, channels: 3 } }).blur(0.8).jpeg({ quality: 88, chromaSubsampling: '4:4:4' }).toBuffer();
  }
  return { COLS, ROWS, chars, convert, background, lo, hi, tone };
}
module.exports = { createConverter, CELL };
