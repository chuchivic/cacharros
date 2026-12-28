// Un tubo de óleo boca abajo, calculado punto a punto: un relieve de aluminio (sello plano arriba, redondo en los hombros),
// su etiqueta de papel enrollada, la rosca y el tapón. La luz viene de arriba a la izquierda, como la del cuadro.
export const ANCHO = .68;   // del alto
const lim = v => v < 0 ? 0 : v > 1 ? 1 : v, mez = (a, b, t) => a + (b - a) * t, suave = (a, b, v) => { const t = lim((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const gau = (x, s) => Math.exp(-x * x / (s * s));
const L = (() => { const v = [-.55, -.5, .67], n = Math.hypot(...v); return v.map(c => c / n); })();
// Lo que refleja el metal según hacia dónde mira: un ventanal a la izquierda, una raya a la derecha y el taller en penumbra
const entorno = (rx, ry) => .25 + .85 * gau(rx + .52, .2) + .34 * gau(rx - .08, .13) + .62 * gau(rx - .74, .12) - .13 * gau(rx - .42, .16) + .22 * lim(-ry) - .1 * lim(ry);

// La etiqueta, desenrollada: el ancho es media vuelta
function etiqueta(color, nombre, tinta) {
  const c = document.createElement('canvas'); c.width = 384; c.height = 200; const x = c.getContext('2d');
  x.fillStyle = '#efe9da'; x.fillRect(0, 0, 384, 200);
  x.fillStyle = color; x.fillRect(0, 58, 384, 118);
  x.fillStyle = '#2b2a26'; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.font = 'italic 600 34px Georgia,serif'; x.fillText('óleo', 192, 31);
  x.fillRect(96, 185, 192, 3);
  x.fillStyle = tinta; let t = 76; do x.font = `800 ${t}px "Sofia Sans Extra Condensed","Arial Narrow",sans-serif`; while (x.measureText(nombre).width > 232 && (t -= 2) > 30);
  x.fillText(nombre, 192, 120);
  return x.getImageData(0, 0, 384, 200).data;
}

export class Tubo {
  constructor(cv, color, nombre, tinta, semilla) {
    this.cv = cv; this.color = color; this.nombre = nombre; this.tinta = tinta;
    this.rgb = color.match(/\d+/g).map(Number); this.gasto = 0; this.aprieta = 0; this.abierto = false;
    let s = semilla * 977 + 13; const R = () => (s = (s * 16807) % 2147483647) / 2147483647;
    this.golpes = Array.from({ length: 5 }, (_, i) => ({ x: R() * 1.5 - .75, y: i < 2 ? .14 + R() * .12 : .56 + R() * .1, r: .035 + R() * .04, h: .003 + R() * .007 }));
    this.arrugas = Array.from({ length: 4 }, () => ({ x: R() * 1.6 - .8, y: .17 + R() * .48, a: (R() - .5) * 1.3, l: .07 + R() * .12 }));
    new ResizeObserver(() => this.pinta()).observe(cv);
    document.fonts?.ready.then(() => { this.papel = null; this.pinta(); });
  }
  pon(que) { Object.assign(this, que); this.pinta(); }
  pinta() {
    const alto = this.cv.clientHeight; if (!alto) return;
    const d = Math.min(devicePixelRatio || 1, 2), H = Math.round(alto * d), W = Math.round(alto * ANCHO * d);
    if (this.cv.width !== W || this.cv.height !== H) { this.cv.width = W; this.cv.height = H; }
    this.papel ||= etiqueta(this.color, this.nombre, this.tinta);
    const g = this.cv.getContext('2d'), img = g.createImageData(W, H), P = img.data, u = this.gasto, a = this.aprieta;
    // Alturas, en partes del alto del tubo
    const y0 = .012 + .15 * u, rollo = .034 + .026 * u, yc = y0 + (u ? rollo * 2 : .062), yh = .7, yr = .775, yt = .835, yf = .985;
    const Z = new Float32Array(W * H).fill(-1), M = new Uint8Array(W * H), S = new Float32Array(W * H), A = new Float32Array(W * H);
    for (let j = 0; j < H; j++) {
      const y = (j + .5) / H; if (y < y0 || y > yf) continue;
      let w, p, mat;
      if (y < yc) {   // la cola: un sello plano con estrías, o enrollada según se gasta
        mat = u ? 2 : 1; w = .318 - .012 * u; p = u ? Math.sqrt(Math.max(0, 1 - ((y - (y0 + yc) / 2) / ((yc - y0) / 2)) ** 2)) * rollo : .012 + .003 * suave(y0, y0 + .008, y);
      } else if (y < yh) {   // el cuerpo, de plano a redondo
        const t = (y - yc) / (yh - yc); mat = 3; w = mez(.314, .272, suave(0, .8, t)) * (1 - .17 * a * gau(y - .47, .085)); p = mez(.014, .2, Math.pow(t, .62)) * (1 - .45 * a * gau(y - .47, .1));
      } else if (y < yr) {   // los hombros
        const t = (y - yh) / (yr - yh); mat = 3; w = mez(.085, .272, Math.sqrt(Math.max(0, 1 - t * t * .97))); p = w * mez(.735, 1, t);
      } else if (this.abierto && y >= yt) {   // el chorro
        const t = (y - yt) / (.105 + .045 * a); if (t > 1) continue; mat = 6; w = .056 * (1 - .25 * t) + .024 * gau(t - .76, .2); if (t > .82) w *= Math.sqrt(Math.max(0, 1 - ((t - .82) / .18) ** 2)); p = w;
      } else if (y < yt) {   // la rosca
        mat = 4; const rosca = Math.sin((y - yr) * 2 * Math.PI / .019); w = .08 + .009 * rosca; p = w;
      } else {   // el tapón
        mat = 5; const t = (y - yt) / (yf - yt); w = mez(.105, .128, t) - .012 * (suave(.9, 1, t) + suave(.1, 0, t)); p = w;
      }
      const cx = .34 + (mat === 6 ? .006 * Math.sin(y * 70) : 0);
      for (let i = 0; i < W; i++) {
        const x = (i + .5) / H - cx, cubre = lim((w - Math.abs(x)) * H + .5); if (!cubre) continue;
        const s = Math.max(-.992, Math.min(.992, x / w)), n = j * W + i; let z = p * Math.sqrt(1 - s * s);
        if (mat === 1) { z = p * suave(1, .93, Math.abs(s)) + .0028 * Math.sin(x * 520); }
        else if (mat === 2) z = p * suave(1, .9, Math.abs(s)) + .008 + .0025 * Math.sin((y - y0) * 520 + x * 9);
        else if (mat === 3) {
          for (const q of this.golpes) z -= q.h * gau(Math.hypot(x - q.x * w, y - q.y), q.r) * (1 + u);
          for (const q of this.arrugas) { const dx = x - q.x * w, dy = y - q.y - u * .06, c = Math.cos(q.a), sn = Math.sin(q.a), l = dx * c + dy * sn, t = -dx * sn + dy * c; z += .002 * (.5 + 2.2 * u) * gau(l, q.l) * (gau(t, .009) - .7 * gau(t - .012, .01)); }
          if (u) z += .006 * u * Math.sin((y - yc) * 190 + Math.sin(x * 23) * 2) * gau(y - yc - .02, .07);
          if (a) z -= .06 * a * gau(Math.hypot(x * .9, y - .47), .085);
        } else if (mat === 5) z += .0045 * Math.sin(Math.asin(s) * 26) * (y > yt + .025 && y < yf - .015 ? 1 : 0);
        Z[n] = z; M[n] = mat; S[n] = s; A[n] = cubre;
      }
    }
    const papel = this.papel, pa = yc + .1, pb = Math.min(yh - .035, pa + .36), [cr, cg, cb] = this.rgb;
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
      const n = j * W + i, mat = M[n]; if (!mat) continue;
      const z = Z[n], zi = i > 0 && M[n - 1] ? Z[n - 1] : z, zd = i < W - 1 && M[n + 1] ? Z[n + 1] : z, za = j > 0 && M[n - W] ? Z[n - W] : z, zb = j < H - 1 && M[n + W] ? Z[n + W] : z;
      let nx = -(zd - zi) * H / 2, ny = -(zb - za) * H / 2, nz = 1; const s = S[n], k = Math.abs(s);
      if (k > .9) nx += Math.sign(s) * (k - .9) * 14;   // el canto se escapa de la vista
      const l = Math.hypot(nx, ny, nz); nx /= l; ny /= l; nz /= l;
      const luz = Math.max(0, nx * L[0] + ny * L[1] + nz * L[2]), rx = 2 * nz * nx, ry = 2 * nz * ny;
      const hx = L[0], hy = L[1], hz = L[2] + 1, hl = Math.hypot(hx, hy, hz), brillo = Math.max(0, (nx * hx + ny * hy + nz * hz) / hl);
      const y = (j + .5) / H; let r, v, b;
      if (mat === 3 && y > pa && y < pb) {   // papel, que sigue la curva y las abolladuras
        const tu = lim(Math.asin(s) / Math.PI + .5), tv = (y - pa) / (pb - pa), q = ((tv * 199 | 0) * 384 + (tu * 383 | 0)) * 4;
        const sombra = .3 + .82 * luz + .06 * nz, lustre = 34 * brillo ** 24 + 22 * gau(rx + .5, .16);
        r = papel[q] * sombra + lustre; v = papel[q + 1] * sombra + lustre; b = papel[q + 2] * sombra + lustre;
      } else if (mat === 5) {   // plástico negro
        const c = 16 + 46 * luz + 150 * brillo ** 40 + 40 * gau(rx + .6, .14); r = c * .95; v = c; b = c * 1.02;
      } else if (mat === 6) {   // pintura
        const f = .42 + .75 * luz, e = 190 * brillo ** 34; r = cr * f + e; v = cg * f + e; b = cb * f + e;
      } else {
        let e = entorno(rx, ry) * (.78 + .34 * luz) + .5 * brillo ** 50;
        e *= 1 + .035 * Math.sin(j * 2.3 + Math.sin(j * .71) * 3) + .03 * Math.sin(i * .9 + Math.sin(i * .31) * 2);   // el metal no es un espejo
        if (mat === 3) e *= 1 - .3 * gau(y - pa + .004, .004) - .3 * gau(y - pb - .004, .004);
        e = mez(e, .3 + .62 * luz, mat < 3 ? .55 : .38);   // satinado, no cromado
        r = 232 * e; v = 236 * e; b = 231 * e;
      }
      // donde una pieza se mete bajo otra, oscurece
      const boca = 1 - .45 * gau(y - yr, .007) - (u ? .4 * gau(y - yc - .006, .008) : .25 * gau(y - yc - .002, .003)) - (this.abierto ? 0 : .35 * gau(y - yt, .006));
      const q = n * 4; P[q] = r * boca; P[q + 1] = v * boca; P[q + 2] = b * boca; P[q + 3] = 255 * A[n];
    }
    g.putImageData(img, 0, 0);
  }
}
