// Genera gioconda_dedo.html: la Gioconda en ASCII a color levanta el brazo hacia el espectador y saca el dedo corazon
// (los otros dedos se pliegan en puno). Misma tecnica que gen_anim.js. Se deforma la propia pintura (mona.jpg) fotograma a fotograma y cada
// fotograma se convierte con el mismo conversor que gioconda_color.html; en el HTML solo van
// los cambios entre fotogramas.
// Uso: node tools/gen_dedo.js [--out fichero.html] [--fps 20] [--frames-png dir] [--only N,N,..]
const fs = require('fs');
const zlib = require('zlib');
const sharp = require('sharp');
const { createConverter } = require('./ascii_lib');
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; };

const SRC = arg('src', __dirname + '/../mona.jpg');
const OUT = arg('out', __dirname + '/../gioconda_dedo.html');
const FPS = +arg('fps', 20);
const PNGDIR = arg('frames-png', '');
const ONLY = arg('only', '');
const DUR = 12.0;                                   // segundos del bucle
const NF = Math.round(DUR * FPS);
const BGOP = 0.45, GK = 1.3;

// ---------- geometria (px de mona.jpg, 960x1431) ----------
const HAND = JSON.parse(fs.readFileSync(__dirname + '/mano_contorno.json', 'utf8')).mano;   // contorno dibujado a mano
const SLEEVE = [[100,1030],[130,995],[180,990],[235,1005],[262,1040],[250,1085],[250,1125],[225,1150],[165,1135],[115,1095],[98,1060]];
const E = [90, 1080];                               // codo (pivote del antebrazo)
const WR0 = [256, 1100];                            // muneca en reposo (pivote de la mano)
const A0 = Math.atan2(1215 - 1100, 545 - 256);      // eje de la mano en reposo
const E_SHIFT = [35, -45];                         // el codo sube un poco al levantar el brazo
const D2R = Math.PI / 180;
const ANG_T = -62 * D2R;                            // el antebrazo gira ~70 grados alrededor del codo (casi vertical)
const REL_T = -35 * D2R;                            // la mano respecto al antebrazo: de +14 a -35 (extension de muneca ~50 grados, dentro de los ~70 posibles)
const LEN_T = 0.95, SC_T = 1.10;                    // el antebrazo se acorta un poco (escorzo hacia el espectador) y la mano se acerca
// dedos (px de mona.jpg, medidos sobre el contorno dibujado): base, angulo del eje, semiancho
const FING = {
  pulgar: { B: [436, 1102], a: 25 * D2R, hw: 8 },
  indice: { B: [430, 1111], a: 38 * D2R, hw: 24 },
  corazon: { B: [410, 1154], a: 40 * D2R, hw: 17 },
  anular: { B: [375, 1176], a: 35 * D2R, hw: 16 },
  menique: { B: [339, 1193], a: 33 * D2R, hw: 15 },
};
const TIP = { c0: 2, r: 16, d0: 134, d1: 137, L: 25, W: 0.50 };     // yema del corazon (coords del dedo): eje desplazado, radio, tramo recto y centro del casquete
const CURL = ['pulgar', 'indice', 'anular', 'menique'], KC = 0.46;
const WX = 40, WY = 430, WW = 600, WH = 870;        // ventana de trabajo
const EYE = { xl: 350, xr: 422, yk: 316, yt: 324, yL: 336, yb: 342, yend: 358 };
const MOUTH = { xl: 398, xr: 472, y: 443 };

const sstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const lerp = (a, b, t) => a + (b - a) * t;
const norm = a => { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; };

// ---------- tiempo ----------
function pose(t) {
  const bell = (c, w) => Math.exp(-Math.pow((t - c) / w, 2));
  const up = sstep(0.8, 3.3, t) * (1 - sstep(8.0, 10.4, t));      // el antebrazo sube y baja (el codo manda)
  const sw = Math.min(1, Math.max(0, (t - 1.3) / 2.2)), c1 = 1.1, c3 = c1 + 1;   // la muneca llega despues y sobrepasa un poco (easeOutBack)
  const wr = (1 + c3 * Math.pow(sw - 1, 3) + c1 * Math.pow(sw - 1, 2)) * (1 - sstep(7.7, 9.9, t));
  const fist = sstep(1.7, 3.1, t) * (1 - sstep(7.0, 8.2, t));     // los cuatro dedos se pliegan
  const ext = sstep(2.9, 3.5, t) * (1 - sstep(6.9, 7.6, t));      // el corazon se estira
  const pop = ext * (1 + 0.10 * bell(3.55, 0.22));                // pequeno "latigazo" al sacarlo
  const env = sstep(3.7, 4.1, t) * (1 - sstep(6.8, 7.2, t));
  const jig = env * Math.sin(2 * Math.PI * (t - 3.7) * 1.7);      // el gesto se remarca con vaivenes
  // cara: sonrisa torcida, ceja, guino complice y mirada al espectador
  const smileL = sstep(2.6, 3.5, t) * (1 - sstep(7.0, 8.5, t));     // comisura del guino lidera
  const smileR = sstep(3.0, 4.0, t) * (1 - sstep(7.0, 8.5, t));
  const smile = Math.max(smileL, smileR);
  const antic = sstep(3.3, 4.0, t) * (1 - sstep(5.8, 6.8, t));
  const tilt = antic * 1.5;
  const browLift = sstep(3.0, 3.6, t) * (1 - sstep(6.0, 7.0, t));
  const winkBase = sstep(4.0, 4.3, t) * (1 - sstep(5.2, 5.6, t));
  const winkBounce = 0.15 * Math.exp(-Math.pow((t - 5.7) / 0.12, 2));
  const wink = Math.min(1, winkBase + winkBounce);
  const gaze = sstep(3.5, 4.0, t) * (1 - sstep(5.5, 6.5, t));
  return { up, wr, fist, ext, pop, env, jig, ph: 0, wink, smile, tilt, browLift, smileL, smileR, gaze };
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
  const mHandS = boxBlur(mHand, WW, WH, 1, 2);
  for (let i = 0; i < mHand.length; i++) mHand[i] = sstep(0.18, 0.82, mHandS[i]);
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
  {
    const MY = 1046;                                   // la tela oscura sobre la mano se refleja hacia abajo para dar grano y pliegues al hueco
    const refl = new Float32Array(WW * WH * 3);
    for (let y = 0; y < WH; y++) for (let x = 0; x < WW; x++) {
      const Y = y + WY, Yr = Math.min(H - 1, Math.max(0, 2 * MY - Y)) | 0, o = (Yr * W + x + WX) * 3;
      for (let c = 0; c < 3; c++) refl[(y * WW + x) * 3 + c] = org[o + c];
    }
    const reflLo = boxBlur(refl, WW, WH, 3, 7);
    for (let y = 0; y < WH; y++) for (let x = 0; x < WW; x++) {
      const i = y * WW + x, Y = y + WY;
      if (holeD[i] <= 0.02 || Y <= MY + 4) continue;
      const k = sstep(MY + 4, MY + 40, Y) * Math.min(1, holeD[i] * 1.5);
      for (let c = 0; c < 3; c++) bgSm[i * 3 + c] += (refl[i * 3 + c] - reflLo[i * 3 + c]) * 0.9 * k;
    }
  }
  let seed = 12345; const rnd = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;
  for (let i = 0; i < WW * WH; i++) if (holeD[i] > 0.02) { const n = (rnd() - 0.5) * 10; for (let c = 0; c < 3; c++) bg[i * 3 + c] = Math.max(0, bgSm[i * 3 + c] + n); }

  // ---------- composicion de un fotograma ----------
  const L0 = Math.hypot(WR0[0] - E[0], WR0[1] - E[1]), ang0 = Math.atan2(WR0[1] - E[1], WR0[0] - E[0]);
  const dir0 = [(WR0[0] - E[0]) / L0, (WR0[1] - E[1]) / L0];
  const a0x = Math.cos(A0), a0y = Math.sin(A0);
  const tmp = [0, 0, 0], tmp2 = [0, 0, 0];

  function render(t) {
    const P = pose(t);
    const moving = P.up > 0.0005 || P.fist > 0.0005 || P.smile > 0.0005 || P.wink > 0.0005 || P.tilt > 0.001 || P.browLift > 0.001 || P.gaze > 0.001;
    const img = Buffer.from(org);
    if (!moving) return { data: img, width: W, height: H, rest: true };
    const eu = P.up;
    const Et = [E[0] + E_SHIFT[0] * eu, E[1] + E_SHIFT[1] * eu];
    const EF = [E[0] + E_SHIFT[0], E[1] + E_SHIFT[1]];
    const ang = lerp(ang0, ANG_T, eu), len = lerp(L0, L0 * LEN_T, eu);
    const wx = Et[0] + len * Math.cos(ang) + 3 * P.env * Math.sin(2 * Math.PI * (t - 3.7) * 0.85);
    const wy = Et[1] + len * Math.sin(ang) - 7 * P.jig * P.env - 4 * P.jig;
    const fs_ = Math.hypot(wx - Et[0], wy - Et[1]) / L0, fth = Math.atan2(wy - Et[1], wx - Et[0]) - ang0;
    const cf = Math.cos(-fth), sf = Math.sin(-fth);
    const rel0 = A0 - ang0, rel = lerp(rel0, REL_T, P.wr);          // giro de la muneca respecto al antebrazo
    const dA = (ang + rel) - A0 + 0.05 * P.jig;
    const hs = lerp(1, SC_T, eu);
    const ch_ = Math.cos(-dA), sh_ = Math.sin(-dA);
    const shadowK = 0.5 * sstep(0.35, 1, eu);
    const kc = lerp(1, KC, P.fist), km = 1 + 0.12 * (P.pop - 1) + 0.0;
    const memb = (F, qx, qy, d0) => {                // [d, pertenencia] de un punto al dedo F
      const dx = qx - F.B[0], dy = qy - F.B[1], ax = Math.cos(F.a), ay = Math.sin(F.a);
      const d = dx * ax + dy * ay, c = Math.abs(dx * ay - dy * ax);
      return [d, sstep(F.hw + 6, F.hw - 3, c) * sstep(d0 - 12, d0 + 6, d)];
    };

    for (let y = 0; y < WH; y++) for (let x = 0; x < WW; x++) {
      const X = x + WX, Y = y + WY, i = y * WW + x;
      let r = bg[i * 3], g = bg[i * 3 + 1], b = bg[i * 3 + 2];
      if (eu > 0.0005) {
        const wUp = sstep(780, 880, Y) * (1 - sstep(1090, 1180, Y)) * (1 - sstep(250, 370, X)) * sstep(40, 140, X);
        const wSh = Math.exp(-(Math.pow((X - 215) / 70, 2) + Math.pow((Y - 775) / 55, 2)));
        const bx = X - eu * E_SHIFT[0] * wUp, by = Y - eu * (E_SHIFT[1] * wUp - 7 * wSh);
        if (wUp > 0.002 || wSh > 0.002) {
          const fx = Math.min(WW - 1.001, Math.max(0, bx - WX)), fy = Math.min(WH - 1.001, Math.max(0, by - WY));
          const x0 = fx | 0, y0 = fy | 0, ax = fx - x0, ay = fy - y0, j = y0 * WW + x0;
          for (let c = 0; c < 3; c++) {
            const v = (bg[j * 3 + c] * (1 - ax) + bg[(j + 1) * 3 + c] * ax) * (1 - ay) + (bg[(j + WW) * 3 + c] * (1 - ax) + bg[(j + WW + 1) * 3 + c] * ax) * ay;
            if (c === 0) r = v; else if (c === 1) g = v; else b = v;
          }
        }
      }
      // ----- antebrazo y manga
      const ma0 = mSleeve[i];
      if (eu > 0.0005 && (ma0 > 0.003 || true)) {
        const proj = (X - E[0]) * dir0[0] + (Y - E[1]) * dir0[1];
        const w = sstep(5, 100, proj);
        const dx = X - Et[0], dy = Y - Et[1];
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
      let dark = 0;
      if (P.fist > 0.001 || P.pop > 1.0001) {
        const q0x = qx, q0y = qy;
        for (const nme of CURL) {                    // los dedos plegados se acortan hacia su nudillo
          const F = FING[nme], d0 = 26, [d, m] = memb(F, q0x, q0y, d0);
          if (m > 0.001) {
            const dp = d0 + (d - d0) / kc, sh2 = (dp - d) * m;
            qx += Math.cos(F.a) * sh2; qy += Math.sin(F.a) * sh2;
            dark = Math.max(dark, m * P.fist * sstep(20, 60, d));
          }
        }
        const Fm = FING.corazon, [dm, mm] = memb(Fm, q0x, q0y, 26);   // el corazon se alarga un poco al sacarlo
        if (P.ext > 0.001) {                           // la pintura afila el dedo hacia la punta: se ensancha el ultimo tramo para que no sea un cono
          const dq = (qx - Fm.B[0]) * Math.cos(Fm.a) + (qy - Fm.B[1]) * Math.sin(Fm.a);
          const cq = (qx - Fm.B[0]) * -Math.sin(Fm.a) + (qy - Fm.B[1]) * Math.cos(Fm.a) - TIP.c0;
          const wide = sstep(40, 110, dq) * P.ext * (1 - sstep(TIP.r + 2, TIP.r + 9, Math.abs(cq)));
          const dc = cq * (TIP.W - 1) * wide;          // sample mas cerca del eje = dedo mas ancho
          qx += -Math.sin(Fm.a) * dc; qy += Math.cos(Fm.a) * dc;
        }
        if (mm > 0.001 && km !== 1) { const sh3 = (26 + (dm - 26) / km - dm) * mm; qx += Math.cos(Fm.a) * sh3; qy += Math.sin(Fm.a) * sh3; }
      }
      let ah = sampM(mHand, qx, qy);
      if (P.ext > 0.001) {                            // la yema del corazon es roma: se redondea la punta que en la pintura se afila
        const Fc = FING.corazon, cax = Math.cos(Fc.a), cay = Math.sin(Fc.a);
        const ddx = qx - Fc.B[0], ddy = qy - Fc.B[1];
        const dd = ddx * cax + ddy * cay, cc = ddx * -cay + ddy * cax - TIP.c0;
        if (dd > TIP.d0 - 14 && dd < TIP.d1 + TIP.L + 3 && Math.abs(cc) < TIP.r + 3) {
          const dist = dd <= TIP.d1 ? Math.abs(cc) : Math.hypot((dd - TIP.d1) * TIP.r / TIP.L, cc);     // distancia al eje de la capsula
          const cap = sstep(TIP.r + 1.5, TIP.r - 1.5, dist) * sstep(TIP.d0 - 14, TIP.d0, dd) * P.ext;
          if (dd > TIP.d1 - 2) ah = ah * (1 - P.ext);   // pasado el arranque del casquete manda solo la yema redondeada, no el pico original
          if (cap > ah) {
            const dc = Math.min(dd, TIP.d0 + 2), cl = Math.max(-TIP.r + 3, Math.min(TIP.r - 3, cc)) + TIP.c0;   // color de la propia yema, sin pico
            samp(Fc.B[0] + cax * dc - cay * cl, Fc.B[1] + cay * dc + cax * cl, tmp2);
            ah = cap; qx = NaN;                        // qx = NaN: el color ya esta en tmp2
          }
        }
      }
      if (ah > 0.003) {
        if (qx === qx) samp(qx, qy, tmp2);
        // al salir de debajo de la otra mano y de la manga recibe mas luz: se levantan las sombras (gamma) y un poco los altos
        const lift = 1 / (1 + 0.28 * eu), hg = 1 + 0.04 * eu;
        for (let c = 0; c < 3; c++) tmp2[c] = Math.min(255, 255 * Math.pow(tmp2[c] / 255, lift) * hg);
        if (dark > 0) for (let c = 0; c < 3; c++) tmp2[c] *= 1 - 0.18 * dark;
        r = r + (tmp2[0] - r) * ah; g = g + (tmp2[1] - g) * ah; b = b + (tmp2[2] - b) * ah;
      }
      const o = (Y * W + X) * 3;
      img[o] = r < 0 ? 0 : r > 255 ? 255 : r; img[o + 1] = g < 0 ? 0 : g > 255 ? 255 : g; img[o + 2] = b < 0 ? 0 : b > 255 ? 255 : b;
    }

    // ----- guino complice, sonrisa torcida, inclinacion, ceja y mirada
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
      const faceXc = 435, faceHw = 80;
      for (let y = ey0; y < ey1; y++) for (let x = ex0; x < ex1; x++) {
        let qx = x, qy = y;
        let lash = 0;
        if (P.tilt > 0.001) {
          qy += P.tilt * (x - faceXc) / faceHw;
        }
        if (P.browLift > 0.001) {
          const browG = Math.exp(-(Math.pow((x - xc) / 22, 2) + Math.pow((y - 308) / 10, 2)));
          qy += P.browLift * 2.5 * browG;
        }
        if (P.gaze > 0.001) {
          const pupL = Math.exp(-(Math.pow((x - 386) / 10, 2) + Math.pow((y - 332) / 7, 2)));
          qx -= P.gaze * 2.0 * pupL;
          const pupR = Math.exp(-(Math.pow((x - 472) / 10, 2) + Math.pow((y - 328) / 7, 2)));
          qx += P.gaze * 1.5 * pupR;
        }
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
  const rowSplit = Math.round(ROWS * 500 / H);      // por encima: cara; por debajo: mano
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
<title>La Gioconda en ASCII - saca el dedo</title>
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
