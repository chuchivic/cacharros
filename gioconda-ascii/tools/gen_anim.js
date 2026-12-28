// Genera gioconda_anim.html: la Gioconda en ASCII a color con la mano que sube a acariciarse el pecho
// mientras guina un ojo. Se deforma la propia pintura (mona.jpg) fotograma a fotograma y cada
// fotograma se convierte con el mismo conversor que gioconda_color.html; en el HTML solo van
// los cambios entre fotogramas.
// Uso: node tools/gen_anim.js [--out fichero.html] [--fps 20] [--frames-png dir] [--only N,N,..]
const fs = require('fs');
const zlib = require('zlib');
const sharp = require('sharp');
const { createConverter } = require('./ascii_lib');
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; };

const SRC = arg('src', __dirname + '/../mona.jpg');
const OUT = arg('out', __dirname + '/../gioconda_anim.html');
const FPS = +arg('fps', 20);
const PNGDIR = arg('frames-png', '');
const ONLY = arg('only', '');
const DUR = 11.0;                                   // segundos del bucle
const NF = Math.round(DUR * FPS);
const BGOP = 0.45, GK = 1.3;

// ---------- geometria (px de mona.jpg, 960x1431) ----------
const HAND = JSON.parse(fs.readFileSync(__dirname + '/mano_contorno.json', 'utf8')).mano;   // contorno dibujado a mano
const SLEEVE = [[100,1030],[130,995],[180,990],[235,1005],[262,1040],[250,1085],[250,1125],[225,1150],[165,1135],[115,1095],[98,1060]];
const E = [90, 1080];                               // codo (pivote del antebrazo)
const WR0 = [256, 1100];                            // muneca en reposo (pivote de la mano)
const A0 = Math.atan2(1215 - 1100, 545 - 256);      // eje de la mano en reposo
const WR_T = [292, 962];                            // muneca sobre el pecho
const A_T = -12 * Math.PI / 180, SC_T = 0.88;       // angulo y escala de la mano sobre el pecho
const WX = 40, WY = 780, WW = 600, WH = 520;        // ventana de trabajo
const EYE = { xl: 350, xr: 422, yk: 316, yt: 324, yL: 336, yb: 342, yend: 358 };
const MOUTH = { xl: 398, xr: 472, y: 443 };

const sstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const lerp = (a, b, t) => a + (b - a) * t;
const norm = a => { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; };

// ---------- tiempo ----------
function pose(t) {
  const up = sstep(0.8, 3.0, t) * (1 - sstep(8.0, 10.0, t));
  const envBase = sstep(3.0, 3.9, t) * (1 - sstep(7.1, 8.0, t));
  const ph = 2 * Math.PI * (t - 3.0) / 2.8;
  // punto 2: la mano se calma antes y durante el guino
  const calm = sstep(4.5, 5.0, t) * (1 - sstep(6.2, 6.8, t));
  const env = envBase * (1 - 0.85 * calm);
  // punto 4: guino mas lento, se mantiene mas y rebota al abrir
  const winkBase = sstep(5.0, 5.35, t) * (1 - sstep(5.95, 6.45, t));
  const winkBounce = 0.18 * Math.exp(-Math.pow((t - 6.55) / 0.12, 2));
  const wink = Math.min(1, winkBase + winkBounce);
  // punto 3: anticipacion — inclinacion de cabeza, ceja y sonrisa asimetrica
  const antic = sstep(4.3, 4.9, t) * (1 - sstep(6.5, 7.5, t));
  const tilt = antic * 1.8;                            // px de inclinacion de cabeza hacia el ojo que guina
  const browLift = sstep(4.5, 5.0, t) * (1 - sstep(6.0, 6.8, t));
  const smileL = sstep(3.7, 4.8, t) * (1 - sstep(6.6, 7.9, t));   // comisura del guino lidera
  const smileR = sstep(4.0, 5.1, t) * (1 - sstep(6.6, 7.9, t));
  const smile = Math.max(smileL, smileR);
  const gaze = sstep(4.6, 5.0, t) * (1 - sstep(5.95, 6.5, t));     // las pupilas miran al espectador antes del guino
  return { up, env, ph, wink, smile, tilt, browLift, smileL, smileR, gaze };
}

// ---------- utilidades de imagen ----------
function boxBlur(src, w, h, ch, r) {                // 3 pasadas de caja ~ gaussiana
  let a = Float32Array.from(src), b = new Float32Array(src.length);
  for (let pass = 0; pass < 3; pass++) {
    for (let y = 0; y < h; y++) for (let c = 0; c < ch; c++) {       // horizontal
      let s = 0, n = 0;
      for (let x = 0; x <= r && x < w; x++) { s += a[(y * w + x) * ch + c]; n++; }
      for (let x = 0; x < w; x++) {
        b[(y * w + x) * ch + c] = s / n;
        const xa = x + r + 1, xr = x - r;
        if (xa < w) { s += a[(y * w + xa) * ch + c]; n++; }
        if (xr >= 0) { s -= a[(y * w + xr) * ch + c]; n--; }
      }
    }
    for (let x = 0; x < w; x++) for (let c = 0; c < ch; c++) {       // vertical
      let s = 0, n = 0;
      for (let y = 0; y <= r && y < h; y++) { s += b[(y * w + x) * ch + c]; n++; }
      for (let y = 0; y < h; y++) {
        a[(y * w + x) * ch + c] = s / n;
        const ya = y + r + 1, yr = y - r;
        if (ya < h) { s += b[(ya * w + x) * ch + c]; n++; }
        if (yr >= 0) { s -= b[(yr * w + x) * ch + c]; n--; }
      }
    }
  }
  return a;
}
async function polyMask(polys, feather) {           // mascara 0..1 de la ventana
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${WW}" height="${WH}"><rect width="100%" height="100%" fill="#000"/>` +
    polys.map(P => `<polygon fill="#fff" points="${P.map(p => (p[0] - WX) + ',' + (p[1] - WY)).join(' ')}"/>`).join('') + '</svg>';
  let im = sharp(Buffer.from(svg)).removeAlpha().greyscale();
  if (feather > 0) im = im.blur(feather);
  const raw = await im.raw().toBuffer();
  const m = new Float32Array(WW * WH);
  for (let i = 0; i < m.length; i++) m[i] = raw[i] / 255;
  return m;
}

(async () => {
  const meta = await sharp(SRC).metadata();
  const W = meta.width, H = meta.height;
  const org = await sharp(SRC).removeAlpha().raw().toBuffer();
  const base = { data: org, width: W, height: H };
  const px = (x, y, c) => org[(y * W + x) * 3 + c];
  function samp(x, y, out) {                        // bilinear sobre el original
    if (x < 0) x = 0; else if (x > W - 1.001) x = W - 1.001;
    if (y < 0) y = 0; else if (y > H - 1.001) y = H - 1.001;
    const x0 = x | 0, y0 = y | 0, fx = x - x0, fy = y - y0;
    for (let c = 0; c < 3; c++) {
      const a = px(x0, y0, c), b = px(x0 + 1, y0, c), d = px(x0, y0 + 1, c), e = px(x0 + 1, y0 + 1, c);
      out[c] = (a + (b - a) * fx) * (1 - fy) + (d + (e - d) * fx) * fy;
    }
  }
  function sampM(m, x, y) {                         // mascara en coordenadas de imagen
    x -= WX; y -= WY;
    if (x < 0 || y < 0 || x > WW - 1.001 || y > WH - 1.001) return 0;
    const x0 = x | 0, y0 = y | 0, fx = x - x0, fy = y - y0, i = y0 * WW + x0;
    return (m[i] * (1 - fx) + m[i + 1] * fx) * (1 - fy) + (m[i + WW] * (1 - fx) + m[i + WW + 1] * fx) * fy;
  }

  // ---------- mascaras y relleno del hueco ----------
  const mSleeve = await polyMask([SLEEVE], 1.3);
  const mHand = new Float32Array(WW * WH);
  {
    // el contorno dibujado es aproximado: en una banda de +-6 px cada pixel se asigna a la mano o al fondo
    // segun el color medio cercano de dentro y de fuera; si ambos se parecen (piel sobre piel) manda el dibujo
    const crisp = await polyMask([HAND], 0), soft = await polyMask([HAND], 1.3);
    const near = boxBlur(crisp, WW, WH, 1, 4);
    const col = new Float32Array(WW * WH * 3);
    for (let y = 0; y < WH; y++) for (let x = 0; x < WW; x++) for (let c = 0; c < 3; c++) col[(y * WW + x) * 3 + c] = org[((y + WY) * W + x + WX) * 3 + c];
    const colS = boxBlur(col, WW, WH, 3, 1);
    const sIn = new Float32Array(WW * WH), sOut = new Float32Array(WW * WH);
    const cIn = new Float32Array(WW * WH * 3), cOut = new Float32Array(WW * WH * 3);
    for (let i = 0; i < WW * WH; i++) {
      sIn[i] = near[i] > 0.995 ? 1 : 0; sOut[i] = near[i] < 0.005 ? 1 : 0;
      for (let c = 0; c < 3; c++) { cIn[i * 3 + c] = colS[i * 3 + c] * sIn[i]; cOut[i * 3 + c] = colS[i * 3 + c] * sOut[i]; }
    }
    const R = 9;
    const bIn = boxBlur(cIn, WW, WH, 3, R), bInW = boxBlur(sIn, WW, WH, 1, R);
    const bOut = boxBlur(cOut, WW, WH, 3, R), bOutW = boxBlur(sOut, WW, WH, 1, R);
    for (let i = 0; i < WW * WH; i++) {
      if (sIn[i]) { mHand[i] = 1; continue; }
      if (sOut[i]) { mHand[i] = 0; continue; }
      let a = soft[i];
      if (bInW[i] > 0.01 && bOutW[i] > 0.01) {
        let dIn = 0, dOut = 0;
        for (let c = 0; c < 3; c++) {
          const v = colS[i * 3 + c];
          dIn += Math.pow(v - bIn[i * 3 + c] / bInW[i], 2); dOut += Math.pow(v - bOut[i * 3 + c] / bOutW[i], 2);
        }
        dIn = Math.sqrt(dIn); dOut = Math.sqrt(dOut);
        const conf = Math.min(1, Math.abs(dOut - dIn) / 30);
        const cls = sstep(-10, 10, dOut - dIn);
        a = a + (cls - a) * conf;
      }
      mHand[i] = a;
    }
  }
  const mHandS = boxBlur(mHand, WW, WH, 1, 1);
  for (let i = 0; i < mHand.length; i++) mHand[i] = mHandS[i];
  if (arg('dump-mask', '')) {                        // depuracion: mascara de la mano sobre el original
    const dm = Buffer.from(org.subarray(0)), out = Buffer.alloc(WW * WH * 3);
    for (let y = 0; y < WH; y++) for (let x = 0; x < WW; x++) {
      const o = ((y + WY) * W + x + WX) * 3, a = mHand[y * WW + x];
      out[(y * WW + x) * 3] = org[o] * (1 - a) + 255 * a * 0.0 + 255 * (1 - a) * 0; out[(y * WW + x) * 3 + 1] = org[o + 1] * (0.35 + 0.65 * a);
      out[(y * WW + x) * 3 + 2] = org[o + 2] * (0.35 + 0.65 * (1 - a)) + 80 * a;
      out[(y * WW + x) * 3] = org[o] * (0.35 + 0.65 * (1 - a)) + 120 * a;
    }
    await sharp(out, { raw: { width: WW, height: WH, channels: 3 } }).resize(WW * 2).png().toFile(arg('dump-mask', ''));
  }
  const mHandBlur = boxBlur(mHand, WW, WH, 1, 5);
  const holeSrc = await polyMask([HAND, SLEEVE], 0);
  const holeD = boxBlur(holeSrc, WW, WH, 1, 3);               // dilatada ~ 3 px
  const valid = new Float32Array(WW * WH), vdata = new Float32Array(WW * WH * 3);
  for (let i = 0; i < valid.length; i++) {
    const o = ((Math.floor(i / WW) + WY) * W + (i % WW) + WX) * 3;
    // el relleno solo se alimenta de la tela oscura de alrededor (no de la piel ni de la manga dorada)
    valid[i] = (holeD[i] > 0.02 || 0.299 * org[o] + 0.587 * org[o + 1] + 0.114 * org[o + 2] > 70) ? 0 : 1;
    for (let c = 0; c < 3; c++) vdata[i * 3 + c] = org[o + c] * valid[i];
  }
  const radii = [3, 6, 12, 24, 48, 96];
  const BD = radii.map(r => boxBlur(vdata, WW, WH, 3, r)), BV = radii.map(r => boxBlur(valid, WW, WH, 1, r));
  const bg = new Float32Array(WW * WH * 3);
  for (let i = 0; i < WW * WH; i++) {
    const o = ((Math.floor(i / WW) + WY) * W + (i % WW) + WX) * 3;
    if (valid[i] === 1 || holeD[i] <= 0.02) { for (let c = 0; c < 3; c++) bg[i * 3 + c] = org[o + c]; continue; }
    let k = 0; while (k < radii.length - 1 && BV[k][i] < 0.2) k++;
    for (let c = 0; c < 3; c++) bg[i * 3 + c] = BD[k][i * 3 + c] / Math.max(1e-3, BV[k][i]);
  }
  // detras de la mano estaba el antebrazo (manga dorada) que llega hasta la otra mano: se prolonga hacia la izquierda
  const SHIFT = 215, ftmp = [0, 0, 0];
  for (let y = 0; y < WH; y++) for (let x = 0; x < WW; x++) {
    const i = y * WW + x, X = x + WX, Y = y + WY;
    if (holeD[i] <= 0.02) continue;
    const a = sstep(335, 400, X) * (1 - sstep(515, 560, X)) * sstep(1118, 1138, Y) * (1 - sstep(1262, 1280, Y)) * Math.min(1, holeD[i] * 1.5);
    if (a <= 0.003) continue;
    samp(X + SHIFT, Y, ftmp);
    for (let c = 0; c < 3; c++) bg[i * 3 + c] += (ftmp[c] - bg[i * 3 + c]) * a;
  }
  // el fondo relleno debe ser suave pero con algo de la textura oscura de alrededor
  const bgSm = boxBlur(bg, WW, WH, 3, 2);
  let seed = 12345; const rnd = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;
  for (let i = 0; i < WW * WH; i++) if (holeD[i] > 0.02) { const n = (rnd() - 0.5) * 10; for (let c = 0; c < 3; c++) bg[i * 3 + c] = Math.max(0, bgSm[i * 3 + c] + n); }

  // ---------- composicion de un fotograma ----------
  const L0 = Math.hypot(WR0[0] - E[0], WR0[1] - E[1]), ang0 = Math.atan2(WR0[1] - E[1], WR0[0] - E[0]);
  const dir0 = [(WR0[0] - E[0]) / L0, (WR0[1] - E[1]) / L0];
  const LT = Math.hypot(WR_T[0] - E[0], WR_T[1] - E[1]), angT = Math.atan2(WR_T[1] - E[1], WR_T[0] - E[0]);
  const a0x = Math.cos(A0), a0y = Math.sin(A0);
  const tmp = [0, 0, 0], tmp2 = [0, 0, 0];

  function render(t) {
    const P = pose(t);
    const moving = P.up > 0.0005 || P.wink > 0.0005 || P.smile > 0.0005 || P.tilt > 0.001 || P.browLift > 0.001 || P.gaze > 0.001;
    const img = Buffer.from(org);
    if (!moving) return { data: img, width: W, height: H, rest: true };
    const eu = P.up;
    // muneca: interpola en polares alrededor del codo (arco natural) + caricia circular
    const ang = lerp(ang0, angT, eu), len = lerp(L0, LT, eu);
    const cr = P.env * 1.0;
    const wx = E[0] + len * Math.cos(ang) + cr * 15 * Math.cos(P.ph);
    const wy = E[1] + len * Math.sin(ang) + cr * 10 * Math.sin(P.ph);
    const fs_ = Math.hypot(wx - E[0], wy - E[1]) / L0, fth = Math.atan2(wy - E[1], wx - E[0]) - ang0;
    const cf = Math.cos(-fth), sf = Math.sin(-fth);
    const dA = lerp(0, A_T - A0, eu) + cr * 0.06 * Math.sin(P.ph + 0.9);
    const hs = lerp(1, SC_T, eu) * (1 + cr * 0.025 * Math.sin(2 * P.ph));
    const ch_ = Math.cos(-dA), sh_ = Math.sin(-dA);
    const rip = cr;                                  // ondulacion de los dedos
    const shadowK = 0.55 * sstep(0.35, 1, eu);
    const wTime = t * 2 * Math.PI / 1.4;

    for (let y = 0; y < WH; y++) for (let x = 0; x < WW; x++) {
      const X = x + WX, Y = y + WY, i = y * WW + x;
      let r = bg[i * 3], g = bg[i * 3 + 1], b = bg[i * 3 + 2];
      // ----- antebrazo y manga
      const ma0 = mSleeve[i];
      if (eu > 0.0005 && (ma0 > 0.003 || true)) {
        const proj = (X - E[0]) * dir0[0] + (Y - E[1]) * dir0[1];
        const w = sstep(10, 125, proj);
        const dx = X - E[0], dy = Y - E[1];
        const qx = E[0] + (cf * dx - sf * dy) / fs_, qy = E[1] + (sf * dx + cf * dy) / fs_;
        const sx = lerp(X, qx, w), sy = lerp(Y, qy, w);
        const a = sampM(mSleeve, sx, sy);
        if (a > 0.003) {
          samp(sx, sy, tmp);
          r = r + (tmp[0] - r) * a; g = g + (tmp[1] - g) * a; b = b + (tmp[2] - b) * a;
        }
      } else if (ma0 > 0.003) {
        const o = (Y * W + X) * 3;
        r += (org[o] - r) * ma0; g += (org[o + 1] - g) * ma0; b += (org[o + 2] - b) * ma0;
      }
      // ----- sombra de la mano sobre el vestido
      let hxp = X - wx, hyp = Y - wy;
      const sh = (ox, oy) => {
        const ux = (hxp - ox) , uy = (hyp - oy);
        const qx = WR0[0] + (ch_ * ux - sh_ * uy) / hs, qy = WR0[1] + (sh_ * ux + ch_ * uy) / hs;
        return sampM(mHandBlur, qx, qy);
      };
      if (shadowK > 0.001) {
        const s = sh(6, 9) * shadowK;
        if (s > 0.003) { r *= 1 - s; g *= 1 - s; b *= 1 - s; }
      }
      // ----- mano
      let ux = hxp, uy = hyp;
      let qx = WR0[0] + (ch_ * ux - sh_ * uy) / hs, qy = WR0[1] + (sh_ * ux + ch_ * uy) / hs;
      const u = (qx - WR0[0]) * a0x + (qy - WR0[1]) * a0y;
      if (rip > 0.001 && u > 100) {
        const amp = 4.5 * rip * sstep(100, 200, u);
        const d = amp * Math.sin(wTime - u / 38);
        qx += -a0y * d; qy += a0x * d;
      }
      const ah = sampM(mHand, qx, qy);
      if (ah > 0.003) {
        samp(qx, qy, tmp2);
        // al salir de debajo de la otra mano y de la manga recibe mas luz: se levantan las sombras (gamma) y un poco los altos
        const lift = 1 / (1 + 0.28 * eu), hg = 1 + 0.04 * eu;
        for (let c = 0; c < 3; c++) tmp2[c] = Math.min(255, 255 * Math.pow(tmp2[c] / 255, lift) * hg);
        r = r + (tmp2[0] - r) * ah; g = g + (tmp2[1] - g) * ah; b = b + (tmp2[2] - b) * ah;
      }
      const o = (Y * W + X) * 3;
      img[o] = r < 0 ? 0 : r > 255 ? 255 : r; img[o + 1] = g < 0 ? 0 : g > 255 ? 255 : g; img[o + 2] = b < 0 ? 0 : b > 255 ? 255 : b;
    }

    // ----- guino, sonrisa, inclinacion de cabeza y ceja
    if (P.wink > 0.0005 || P.smile > 0.0005 || P.tilt > 0.001 || P.browLift > 0.001 || P.gaze > 0.001) {
      const c = P.wink;
      const ex0 = 310, ex1 = 520, ey0 = 280, ey1 = 470;
      const snap = Buffer.from(img);
      const sp = (x, y, out) => {
        if (x < 0) x = 0; else if (x > W - 1.001) x = W - 1.001;
        if (y < 0) y = 0; else if (y > H - 1.001) y = H - 1.001;
        const x0 = x | 0, y0 = y | 0, fx = x - x0, fy = y - y0;
        for (let k = 0; k < 3; k++) {
          const a = snap[(y0 * W + x0) * 3 + k], b = snap[(y0 * W + x0 + 1) * 3 + k], d = snap[((y0 + 1) * W + x0) * 3 + k], e = snap[((y0 + 1) * W + x0 + 1) * 3 + k];
          out[k] = (a + (b - a) * fx) * (1 - fy) + (d + (e - d) * fx) * fy;
        }
      };
      const xc = (EYE.xl + EYE.xr) / 2, hw = (EYE.xr - EYE.xl) / 2;
      const faceXc = 435, faceHw = 80;                  // centro y semiancho de la cara para la inclinacion
      for (let y = ey0; y < ey1; y++) for (let x = ex0; x < ex1; x++) {
        let qx = x, qy = y;
        let lash = 0;
        // punto 3: inclinacion de cabeza hacia el ojo que guina (lado izq del cuadro baja)
        if (P.tilt > 0.001) {
          qy += P.tilt * (x - faceXc) / faceHw;
        }
        // punto 3: la ceja del ojo que guina sube un poco antes del guino
        if (P.browLift > 0.001) {
          const browG = Math.exp(-(Math.pow((x - xc) / 22, 2) + Math.pow((y - 308) / 10, 2)));
          qy += P.browLift * 2.5 * browG;
        }
        // punto 1: las pupilas miran al espectador antes del guino
        if (P.gaze > 0.001) {
          const pupL = Math.exp(-(Math.pow((x - 386) / 10, 2) + Math.pow((y - 332) / 7, 2)));
          qx -= P.gaze * 2.0 * pupL;                    // pupila izq se centra (hacia la derecha)
          const pupR = Math.exp(-(Math.pow((x - 472) / 10, 2) + Math.pow((y - 328) / 7, 2)));
          qx += P.gaze * 1.5 * pupR;                    // pupila der se centra (hacia la izquierda)
        }
        // guino
        const wx_ = c > 0.0005 ? sstep(0, 1, 1 - Math.abs(x - xc) / (hw + 6)) : 0;
        if (wx_ > 0) {
          const ylash = lerp(EYE.yt, EYE.yL + 2.5 * (1 - Math.pow((x - xc) / hw, 2)), c);
          const s = lerp(EYE.yt, EYE.yb, c);
          let yp;
          if (y <= EYE.yk) yp = y;
          else if (y < ylash) yp = EYE.yk + (y - EYE.yk) * (EYE.yt - EYE.yk) / (ylash - EYE.yk);
          else if (y < EYE.yend) yp = s + (y - ylash) * (EYE.yend - s) / (EYE.yend - ylash);
          else yp = y;
          qy += (yp - y) * wx_;
          const dl = (y - ylash) / 1.8;
          lash = c * wx_ * Math.exp(-dl * dl);
        }
        // punto 3: sonrisa asimetrica — la comisura del lado del guino sube antes
        if (P.smileL > 0 || P.smileR > 0) {
          const gL = Math.exp(-Math.pow((x - MOUTH.xl) / 13, 2) - Math.pow((y - MOUTH.y) / 11, 2));
          qy += P.smileL * 4.2 * gL;
          const gR = Math.exp(-Math.pow((x - MOUTH.xr) / 13, 2) - Math.pow((y - MOUTH.y) / 11, 2));
          qy += P.smileR * 4.2 * gR;
        }
        if (qy === y && qx === x && lash === 0) continue;
        sp(qx, qy, tmp);
        const k = 1 - 0.5 * lash;
        const o = (y * W + x) * 3;
        img[o] = tmp[0] * k; img[o + 1] = tmp[1] * k; img[o + 2] = tmp[2] * k;
      }
    }
    return { data: img, width: W, height: H, rest: false };
  }

  // ---------- conversion ----------
  const conv = await createConverter(base, {});
  const COLS = conv.COLS, ROWS = conv.ROWS, N = COLS * ROWS;
  const baseCV = await conv.convert(base);
  const times = [];
  for (let f = 0; f < NF; f++) times.push(f / FPS);
  const only = ONLY ? ONLY.split(',').map(Number) : null;
  const frames = [];
  for (let f = 0; f < NF; f++) {
    if (only && !only.includes(f)) { frames.push(null); continue; }
    const im = render(times[f]);
    if (PNGDIR) {
      fs.mkdirSync(PNGDIR, { recursive: true });
      await sharp(im.data, { raw: { width: W, height: H, channels: 3 } }).extract({ left: 40, top: 280, width: 560, height: 1030 }).resize(+arg('png-width', 280)).png().toFile(PNGDIR + '/f' + String(f).padStart(3, '0') + '.png');
    }
    frames.push(im.rest ? baseCV : await conv.convert(im));
    if (f % 10 === 0) console.log('fotograma', f, '/', NF);
  }
  if (only) { console.log('solo fotogramas de prueba, no se escribe HTML'); return; }

  // ---------- ventanas: celdas que cambian alguna vez ----------
  const ever = new Uint8Array(N);
  for (const fr of frames) for (let i = 0; i < N; i++)
    if (fr.ch[i] !== baseCV.ch[i] || fr.rgb[i * 3] !== baseCV.rgb[i * 3] || fr.rgb[i * 3 + 1] !== baseCV.rgb[i * 3 + 1] || fr.rgb[i * 3 + 2] !== baseCV.rgb[i * 3 + 2]) ever[i] = 1;
  const rowSplit = Math.round(ROWS * 640 / H);      // por encima: cara; por debajo: mano
  function bbox(y0, y1) {
    let x0 = 1e9, x1 = -1, ya = 1e9, yb = -1;
    for (let y = y0; y < y1; y++) for (let x = 0; x < COLS; x++) if (ever[y * COLS + x]) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); ya = Math.min(ya, y); yb = Math.max(yb, y); }
    return x1 < 0 ? null : [Math.max(0, x0 - 1), Math.max(0, ya - 1), Math.min(COLS, x1 + 2), Math.min(ROWS, yb + 2)];
  }
  const wins = [bbox(0, rowSplit), bbox(rowSplit, ROWS)].filter(Boolean);
  console.log('ventanas (x0,y0,x1,y1 en celdas):', JSON.stringify(wins));

  // ---------- empaquetado ----------
  const parts = [Buffer.from(baseCV.ch), Buffer.from(baseCV.rgb)];
  const lens = [];
  let prev = baseCV, totalChanged = 0;
  for (let f = 0; f < NF; f++) {
    const fr = frames[f], list = [];
    for (let i = 0; i < N; i++)
      if (fr.ch[i] !== prev.ch[i] || fr.rgb[i * 3] !== prev.rgb[i * 3] || fr.rgb[i * 3 + 1] !== prev.rgb[i * 3 + 1] || fr.rgb[i * 3 + 2] !== prev.rgb[i * 3 + 2]) list.push(i);
    const b = Buffer.alloc(list.length * 6);
    list.forEach((i, k) => { b.writeUInt16LE(i, k * 6); b[k * 6 + 2] = fr.ch[i]; b[k * 6 + 3] = fr.rgb[i * 3]; b[k * 6 + 4] = fr.rgb[i * 3 + 1]; b[k * 6 + 5] = fr.rgb[i * 3 + 2]; });
    parts.push(b); lens.push(list.length); totalChanged += list.length;
    prev = fr;
  }
  const blob = zlib.deflateSync(Buffer.concat(parts), { level: 9 });
  console.log('celdas cambiadas por fotograma (media):', (totalChanged / NF).toFixed(0), ' blob', (blob.length / 1024).toFixed(0), 'KB');
  const ramp = JSON.stringify(conv.chars);

  const html = `<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>La Gioconda en ASCII - se acaricia y guina</title>
<style>
  html,body{margin:0;padding:0;height:100%;background:#000;overflow:hidden}
  #wrap{position:fixed;inset:0;display:flex;align-items:center;justify-content:center}
  #stage{position:relative;width:max-content;font-family:"Cascadia Mono",Consolas,"DejaVu Sans Mono","Courier New",monospace;
         letter-spacing:0;font-size:16px;font-weight:600}
  #bg{position:absolute;left:0;top:0;width:100%;height:100%;opacity:0}
  #art{position:relative;margin:0;display:block;width:max-content;white-space:pre}
  .ov{position:absolute;margin:0;white-space:pre}
  .ov div{white-space:pre}
  #hint{position:fixed;bottom:5px;left:50%;transform:translateX(-50%);font:10px/1 monospace;color:#4a4438;
        letter-spacing:.18em;white-space:nowrap;transition:opacity .6s}
</style>
<script data-goatcounter="https://cacharros.goatcounter.com/count"
        async src="//gc.zgo.at/count.js"></script>
</head>
<body>
<div id="wrap"><div id="stage"><canvas id="bg"></canvas><pre id="art"></pre></div></div>
<div id="hint">ESPACIO = PAUSA &nbsp;/&nbsp; &larr; &rarr; = FOTOGRAMA &nbsp;/&nbsp; F = PANTALLA COMPLETA &nbsp;/&nbsp; C = CUBRIR &nbsp;/&nbsp; B = FONDO</div>
<script>
var COLS = ${COLS}, ROWS = ${ROWS}, N = COLS * ROWS, NF = ${NF}, FPS = ${FPS};
var CHARS = ${ramp};
var WINS = ${JSON.stringify(wins)};
var LENS = ${JSON.stringify(lens)};
var BLOB = "${blob.toString('base64')}";
var stage = document.getElementById('stage'), art = document.getElementById('art'), bgc = document.getElementById('bg'), hint = document.getElementById('hint');
var CH = new Uint8Array(N), RGB = new Uint8Array(N * 3), DATA, OFF = [], ovs = [], dirty = [];
var cover = false, playing = true, fi = 0, acc = 0, last = 0, cw = 8, lh = 12;
var bgLevels = [0, ${BGOP}, 0.9], bgI = 0, GK = ${GK};
var bctx = bgc.getContext('2d'); bgc.width = COLS; bgc.height = ROWS;
var bimg = bctx.createImageData(COLS, ROWS);

function esc(c){ return c === '&' ? '&amp;' : c === '<' ? '&lt;' : c === '>' ? '&gt;' : c; }
function hx(v){ return (v < 16 ? '0' : '') + v.toString(16); }
// fila y, columnas x0..x1-1; las celdas de 'skip' (ventanas) se dejan en blanco
function rowHtml(y, x0, x1, skip){
  var s = '', run = '', cur = -1, b = y * COLS;
  for (var x = x0; x < x1; x++){
    var i = b + x, blank = false;
    if (skip) for (var k = 0; k < skip.length; k++){ var w = skip[k]; if (y >= w[1] && y < w[3] && x >= w[0] && x < w[2]) blank = true; }
    var c = CHARS[CH[i]];
    if (blank || c === ' '){ if (run){ s += '<span style="color:#' + cur + '">' + run + '</span>'; run = ''; cur = -1; } s += ' '; continue; }
    var col = hx(RGB[i * 3]) + hx(RGB[i * 3 + 1]) + hx(RGB[i * 3 + 2]);
    if (col !== cur){ if (run) s += '<span style="color:#' + cur + '">' + run + '</span>'; cur = col; run = esc(c); }
    else run += esc(c);
  }
  if (run) s += '<span style="color:#' + cur + '">' + run + '</span>';
  return s;
}
function paintBg(i){
  var o = i * 4;
  bimg.data[o] = Math.min(255, RGB[i * 3] / GK); bimg.data[o + 1] = Math.min(255, RGB[i * 3 + 1] / GK);
  bimg.data[o + 2] = Math.min(255, RGB[i * 3 + 2] / GK); bimg.data[o + 3] = 255;
}
function applyFrame(f){
  var p = OFF[f], n = LENS[f];
  for (var k = 0; k < n; k++, p += 6){
    var i = DATA[p] | (DATA[p + 1] << 8);
    CH[i] = DATA[p + 2]; RGB[i * 3] = DATA[p + 3]; RGB[i * 3 + 1] = DATA[p + 4]; RGB[i * 3 + 2] = DATA[p + 5];
    paintBg(i);
    var y = (i / COLS) | 0, x = i - y * COLS;
    for (var w = 0; w < WINS.length; w++){ var W = WINS[w]; if (x >= W[0] && x < W[2] && y >= W[1] && y < W[3]) dirty[w][y - W[1]] = 1; }
  }
  bctx.putImageData(bimg, 0, 0);
  for (var w2 = 0; w2 < WINS.length; w2++){
    var Wn = WINS[w2];
    for (var r = 0; r < dirty[w2].length; r++) if (dirty[w2][r]){ ovs[w2].children[r].innerHTML = rowHtml(Wn[1] + r, Wn[0], Wn[2]); dirty[w2][r] = 0; }
  }
}
function buildStatic(){
  var rows = [];
  for (var y = 0; y < ROWS; y++) rows.push(rowHtml(y, 0, COLS, WINS));
  art.innerHTML = rows.join('\\n');
  for (var w = 0; w < WINS.length; w++){
    var W = WINS[w], pre = document.createElement('pre'); pre.className = 'ov';
    for (var r = 0; r < W[3] - W[1]; r++){ var d = document.createElement('div'); d.innerHTML = rowHtml(W[1] + r, W[0], W[2]); pre.appendChild(d); }
    stage.appendChild(pre); ovs.push(pre); dirty.push(new Uint8Array(W[3] - W[1]));
  }
}
function fit(){
  stage.style.fontSize = '100px'; art.style.lineHeight = '1';
  cw = art.getBoundingClientRect().width / COLS;
  var lhr = COLS * cw * 1.5 / ROWS / 100;
  stage.style.lineHeight = lhr.toFixed(5); art.style.lineHeight = lhr.toFixed(5);
  var r = art.getBoundingClientRect();
  var s = cover ? Math.max(innerWidth / r.width, innerHeight / r.height) : Math.min(innerWidth / r.width, innerHeight / r.height);
  stage.style.fontSize = (100 * s * 0.996) + 'px';
  r = art.getBoundingClientRect();
  cw = r.width / COLS; lh = r.height / ROWS;
  for (var w = 0; w < WINS.length; w++){ ovs[w].style.left = (WINS[w][0] * cw) + 'px'; ovs[w].style.top = (WINS[w][1] * lh) + 'px'; }
}
function setBg(){ bgc.style.opacity = bgLevels[bgI]; stage.style.filter = bgLevels[bgI] === 0 ? 'brightness(1.45) saturate(1.1)' : ''; }
function step(d){
  // los fotogramas son diferencias: solo se avanza hacia delante; hacia atras se recorre el bucle entero
  if (d > 0){ applyFrame(fi); fi = (fi + 1) % NF; }
  else { var t = (fi - 2 + NF * 2) % NF; reset(); for (var k = 0; k <= t; k++) applyFrame(k); fi = (t + 1) % NF; }
}
function reset(){
  CH.set(DATA.subarray(0, N)); RGB.set(DATA.subarray(N, N * 4));
  for (var i = 0; i < N; i++) paintBg(i);
  bctx.putImageData(bimg, 0, 0);
  for (var w = 0; w < WINS.length; w++){ var W = WINS[w]; for (var r = 0; r < W[3] - W[1]; r++) ovs[w].children[r].innerHTML = rowHtml(W[1] + r, W[0], W[2]); }
}
function loop(ts){
  if (!last) last = ts;
  acc += ts - last; last = ts;
  var spf = 1000 / FPS;
  if (acc > spf * 4) acc = spf * 4;
  while (playing && acc >= spf){ acc -= spf; step(1); }
  if (!playing) acc = 0;
  requestAnimationFrame(loop);
}
addEventListener('resize', fit);
addEventListener('keydown', function(e){
  var k = (e.key || '').toLowerCase();
  if (e.key === ' '){ playing = !playing; e.preventDefault(); }
  else if (e.key === 'ArrowRight'){ playing = false; step(1); e.preventDefault(); }
  else if (e.key === 'ArrowLeft'){ playing = false; step(-1); e.preventDefault(); }
  else if (k === 'f'){ if (!document.fullscreenElement) document.documentElement.requestFullscreen && document.documentElement.requestFullscreen(); else document.exitFullscreen(); }
  else if (k === 'c'){ cover = !cover; fit(); }
  else if (k === 'b'){ bgI = (bgI + 1) % bgLevels.length; setBg(); }
  hint.style.opacity = 0;
});
// controles tactiles (movil): tap = pausa, swipe = fotograma, doble tap = pantalla completa
var txS = 0, tyS = 0, ttS = 0, lastTap = 0;
addEventListener('touchstart', function(e){ txS = e.touches[0].clientX; tyS = e.touches[0].clientY; ttS = Date.now(); e.preventDefault(); }, {passive:false});
addEventListener('touchend', function(e){
  var dx = e.changedTouches[0].clientX - txS, dy = e.changedTouches[0].clientY - tyS, dt = Date.now() - ttS;
  if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)){ playing = false; step(dx > 0 ? 1 : -1); }
  else if (dt < 300 && Math.abs(dx) < 20 && Math.abs(dy) < 20){
    var now = Date.now();
    if (now - lastTap < 350){ if (!document.fullscreenElement) document.documentElement.requestFullscreen && document.documentElement.requestFullscreen(); else document.exitFullscreen(); }
    else { playing = !playing; }
    lastTap = now;
  }
  hint.style.opacity = 0; e.preventDefault();
}, {passive:false});
function b64bytes(s){ var b = atob(s), u = new Uint8Array(b.length); for (var i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; }
new Response(new Blob([b64bytes(BLOB)]).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer().then(function(ab){
  DATA = new Uint8Array(ab);
  var p = N * 4; for (var f = 0; f < NF; f++){ OFF.push(p); p += LENS[f] * 6; }
  CH.set(DATA.subarray(0, N)); RGB.set(DATA.subarray(N, N * 4));
  for (var i = 0; i < N; i++) paintBg(i);
  bctx.putImageData(bimg, 0, 0);
  buildStatic(); setBg(); fit();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(fit);
  setTimeout(function(){ hint.style.opacity = 0; }, 6000);
  var m = /^#f=(\\d+)$/.exec(location.hash);          // #f=N: pausa en el fotograma N
  if (m){ playing = false; for (var k = 0; k <= +m[1] % NF; k++) applyFrame(k); fi = (+m[1] + 1) % NF; }
  requestAnimationFrame(loop);
});
</script>
</body>
</html>
`;
  fs.writeFileSync(OUT, html);
  console.log('escrito', OUT, (html.length / 1024).toFixed(0), 'KB');
})();
