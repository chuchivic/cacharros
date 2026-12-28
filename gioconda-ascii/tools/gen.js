// Genera gioconda_color.html desde mona.jpg: glifo elegido por ajuste de forma, pintado en un lienzo por lienzo.js.
// Uso: node tools/gen.js [--cols 200 --gamma 0.62 --gk 1.3 --dens 0.6 --lc 1.4 --out fichero.html]
const fs = require('fs');
const sharp = require('sharp');
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; };

const SRC   = arg('src', __dirname + '/../mona.jpg');
const OUT   = arg('out', __dirname + '/../gioconda_color.html');
const COLS  = +arg('cols', 200);
const CELL  = 1.667;                         // alto/ancho de celda (igual que en la medida de glifos)
const ROWS  = Math.round(COLS * 1.5 / CELL);
const GAMMA = +arg('gamma', 0.62);           // forma: <1 levanta sombras
const CGAM  = +arg('cgamma', 1.0);           // color: gamma (1 = fiel)
const CWH   = +arg('cwhite', 238);           // color: blanco de salida
const CSAT  = +arg('csat', 1.0);
const SAT   = +arg('sat', 1.12);
const GK    = +arg('gk', 1.3);              // brillo de la tinta respecto al color real
const SHARP = +arg('sharp', 1.2);            // realce de bordes para elegir glifo
const DENS  = +arg('dens', 0.6);           // densidad maxima objetivo (los glifos mas densos cubren ~0.6)
const DP    = +arg('dp', 1.35);             // curva de densidad
const LC    = +arg('lc', 1.4);              // contraste local (detalle) sobre el tono
const LCR   = +arg('lcr', 7);               // radio del desenfoque local, en subceldas

const G = JSON.parse(fs.readFileSync(__dirname + '/glyphs.json', 'utf8'));
const GX = G.GX, GY = G.GY, NS = GX * GY;
const chars = Object.keys(G.res), vecs = chars.map(c => G.res[c]);

(async () => {
  const meta = await sharp(SRC).metadata();
  console.log('src', meta.width, meta.height, ' grid', COLS, 'x', ROWS);

  // 1) color por celda (promedio en luz lineal) y fondo suave
  const cellRGB = await sharp(SRC).gamma().resize(COLS, ROWS, { fit: 'fill', kernel: 'lanczos3' }).removeAlpha().raw().toBuffer();
  // 2) muestras para forma: GX x GY por celda, luminancia
  const subW = COLS * GX, subH = ROWS * GY;
  let subPipe = sharp(SRC).gamma().resize(subW, subH, { fit: 'fill', kernel: 'lanczos3' }).removeAlpha();
  const subRGB = await subPipe.raw().toBuffer();

  // niveles globales (percentiles de la luminancia por celda)
  const Y = (r, g, b) => 0.2126 * r + 0.7152 * g + 0.0722 * b;
  const lumCell = new Float32Array(COLS * ROWS);
  for (let i = 0; i < COLS * ROWS; i++) lumCell[i] = Y(cellRGB[i * 3], cellRGB[i * 3 + 1], cellRGB[i * 3 + 2]);
  const sorted = Float32Array.from(lumCell).sort();
  const lo = sorted[Math.floor(sorted.length * 0.005)], hi = sorted[Math.floor(sorted.length * 0.997)];
  console.log('niveles', lo.toFixed(1), hi.toFixed(1));

  // tono: misma ganancia en los 3 canales (conserva tono), gamma sobre la luminancia, saturacion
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

  // luminancia tonal de las submuestras (con realce de bordes)
  const tl = new Float32Array(subW * subH);
  for (let i = 0; i < subW * subH; i++) {
    const [r, g, b] = tone(subRGB[i * 3], subRGB[i * 3 + 1], subRGB[i * 3 + 2], GAMMA, 255, 1);
    tl[i] = Y(r, g, b) / 255;
  }
  const blurBuf = await sharp(Buffer.from(tl.map(v => Math.round(v * 255))), { raw: { width: subW, height: subH, channels: 1 } }).blur(LCR).raw().toBuffer();
  // unsharp 3x3
  const tl2 = new Float32Array(tl.length);
  for (let y = 0; y < subH; y++) for (let x = 0; x < subW; x++) {
    let s = 0, n = 0;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      const xx = x + dx, yy = y + dy; if (xx < 0 || yy < 0 || xx >= subW || yy >= subH) continue;
      s += tl[yy * subW + xx]; n++;
    }
    const base = tl[y * subW + x];
    let v = base + SHARP * (base - s / n) + LC * (base - blurBuf[y * subW + x] / 255);
    v = DENS * Math.pow(v < 0 ? 0 : v > 1.2 ? 1.2 : v, DP);
    tl2[y * subW + x] = v < 0 ? 0 : v > 1 ? 1 : v;
  }

  // 3) glifo por celda
  const CHB = Buffer.alloc(COLS * ROWS), RGB = Buffer.alloc(COLS * ROWS * 3);
  const hex = v => Math.min(255, Math.max(0, Math.round(v))) & 0xF8;
  const esc = c => c === '&' ? '&amp;' : c === '<' ? '&lt;' : c === '>' ? '&gt;' : c;
  const t = new Float32Array(NS);
  let used = {};
  for (let cy = 0; cy < ROWS; cy++) {
    let line = '', cur = null;
    for (let cx = 0; cx < COLS; cx++) {
      for (let sy = 0; sy < GY; sy++) for (let sx = 0; sx < GX; sx++)
        t[sy * GX + sx] = tl2[(cy * GY + sy) * subW + cx * GX + sx];
      let best = 0, be = 1e9;
      for (let k = 0; k < vecs.length; k++) {
        const v = vecs[k]; let e = 0;
        for (let i = 0; i < NS; i++) { const d = v[i] - t[i]; e += d * d; }
        if (e < be) { be = e; best = k; }
      }
      const ch = chars[best]; used[ch] = (used[ch] || 0) + 1;
      const i = cy * COLS + cx;
      const [r, g, b] = tone(cellRGB[i * 3], cellRGB[i * 3 + 1], cellRGB[i * 3 + 2], CGAM, CWH, CSAT);
      CHB[i] = best; RGB.set([hex(r * GK), hex(g * GK), hex(b * GK)], i * 3);
    }
  }

  const html = `<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<title>La Gioconda en ASCII a color (Leonardo da Vinci)</title>
<style>
  html,body{margin:0;padding:0;height:100%;background:#000;overflow:hidden}
  #wrap{position:fixed;inset:0;display:flex;align-items:center;justify-content:center}
  #stage{flex:none}
  #hint{position:fixed;bottom:5px;left:50%;transform:translateX(-50%);
        font:10px/1 monospace;color:#4a4438;letter-spacing:.18em;white-space:nowrap}
</style>
<script data-goatcounter="https://cacharros.goatcounter.com/count"
        async src="//gc.zgo.at/count.js"></script>
</head>
<body>
<div id="wrap"><div id="stage"></div></div>
<div id="hint">F = PANTALLA COMPLETA &nbsp;/&nbsp; C = CUBRIR TODO &nbsp;/&nbsp; ESC = SALIR</div>
<script src="lienzo.js"></script>
<script>
var COLS = ${COLS}, ROWS = ${ROWS};
var CHARS = ${JSON.stringify(chars)};
function bytes(s){ var b = atob(s), u = new Uint8Array(b.length); for (var i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; }
var lienzo = Lienzo(document.getElementById('stage'), COLS, ROWS, CHARS,
  bytes("${CHB.toString('base64')}"),
  bytes("${RGB.toString('base64')}"));
var cover = false;
function fit(){ lienzo.ajusta(cover); }
addEventListener('resize', fit);
addEventListener('keydown', function(e){
  var k = e.key.toLowerCase();
  if (k === 'f') {
    if (!document.fullscreenElement) { document.documentElement.requestFullscreen && document.documentElement.requestFullscreen(); }
    else { document.exitFullscreen(); }
  } else if (k === 'c') { cover = !cover; fit(); }
});
lienzo.todo();
fit();
</script>
</body>
</html>
`;
  fs.writeFileSync(OUT, html);
  console.log('escrito', OUT, (html.length / 1024).toFixed(0), 'KB');
  console.log('glifos:', Object.entries(used).sort((a, b) => b[1] - a[1]).slice(0, 12).map(e => JSON.stringify(e[0]) + e[1]).join(' '));
})();
