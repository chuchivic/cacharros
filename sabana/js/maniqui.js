// Quien hace de ti cuando no hay cámara: un maniquí articulado de madera en un dormitorio pintado con código.
import { resume } from './cuerpo.js';
const mas = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], lim = (v, a, b) => v < a ? a : v > b ? b : v;
export const ALTO_VISTA = 1.16;

export class Maniqui {
  constructor() { this.t = 0; this.mano = [[-.27, -.42, .05], [.27, -.42, .05]]; this.gesto = 0; this.dedo = null; this.gira = 0; this.fondo = pinta(); const c = document.createElement('canvas'); c.width = 12; c.height = 16; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(this.fondo, 0, 0, 12, 16); this.luz = resume(x.getImageData(0, 0, 12, 16).data, null); this.luz.contra = .45; this.luz.dir = [-.62, .7, .72]; }
  // dedo: a dónde señalas en el aire (metros), o null. Alarga la mano hacia ahí.
  cuerpo(C, dt, asp) {
    const t = this.t += dt, s = Math.sin, y = .0 + .006 * s(t * 1.7), g = t % 11, sube = g > 6.5 && g < 9.6 ? Math.sin((g - 6.5) / 3.1 * Math.PI) ** .7 : 0;
    this.gira += ((this.dedo ? lim(this.dedo[0] * .9, -.35, .35) : .12 * s(t * .53)) - this.gira) * Math.min(1, dt * 3);
    const lado = .035 * s(t * .61), cab = [lado + this.gira * .16, .19 + y + .008 * s(t * 1.1), .015], a = this.gira * .8, arriba = [s(a), Math.cos(a), 0], J = { cab, arriba, ve: { brazoI: true, brazoD: true } };
    J.hI = [lado - .172, -.055 + y - lado * .25, -.01]; J.hD = [lado + .172, -.055 + y + lado * .25, -.01];
    [-1, 1].forEach((sg, i) => {
      const h = i ? J.hD : J.hI; let q = [h[0] + sg * (.07 + .015 * s(t + i)), -.5 + .01 * s(t * 1.3 + i), .06];
      q = mezcla(q, [sg * (.34 + .03 * s(t * 7 + i)), .22 + .03 * s(t * 6 + i * 2), .2], sube);
      if (this.dedo && Math.sign(this.dedo[0] || 1) == sg) q = [this.dedo[0], this.dedo[1], .16];
      const m = this.mano[i], k = Math.min(1, dt * 5), sin = [...m]; for (let d = 0; d < 3; d++) m[d] += lim((q[d] - m[d]) * k, -2.2 * dt, 2.2 * dt);
      const [c, w] = codo(h, m, .27, .24, [sg * .7, -.8, -.25]), n = lejos(c, w), f = [(w[0] - c[0]) / n, (w[1] - c[1]) / n, (w[2] - c[2]) / n], L = i ? 'D' : 'I'; J['c' + L] = c; J['m' + L] = w; J['d' + L] = mas(w, f, .085);
    });
    const lat = [arriba[1], -arriba[0], 0]; J.ojos = [-1, 1].map(sg => mas(mas(cab, lat, sg * .031), arriba, .012).map((v, i) => i == 2 ? .1 : v));
    C.pon(J, dt); this.recorte(C, asp);
  }
  recorte(C, A) { // la silueta, sacada de los mismos palos
    const h = 96, w = Math.max(24, Math.round(h * A)), paso = ALTO_VISTA / h; if (!C.silueta || C.silueta.w != w || C.silueta.h != h) C.silueta = { d: new Float32Array(w * h), w, h, vx: 0, vy: 0 };
    const S = C.silueta, d = S.d; S.paso = paso; S.x0 = -(w - 1) / 2 * paso; S.y0 = ALTO_VISTA / 2 - paso / 2; d.fill(-.3);
    for (const q of C.palos) { const { a, b, ra, rb } = q, bx = b[0] - a[0], by = b[1] - a[1], l = 1 / (bx * bx + by * by + 1e-9), R = Math.max(ra, rb) + .1;
      const i0 = Math.max(0, Math.floor((Math.min(a[0], b[0]) - R - S.x0) / paso)), i1 = Math.min(w - 1, Math.ceil((Math.max(a[0], b[0]) + R - S.x0) / paso)), j0 = Math.max(0, Math.floor((S.y0 - Math.max(a[1], b[1]) - R) / paso)), j1 = Math.min(h - 1, Math.ceil((S.y0 - Math.min(a[1], b[1]) + R) / paso));
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const X = S.x0 + i * paso - a[0], Y = S.y0 - j * paso - a[1], t = lim((X * bx + Y * by) * l, 0, 1), v = ra + (rb - ra) * t - Math.hypot(X - bx * t, Y - by * t), k = j * w + i; if (v > d[k]) d[k] = v; } }
  }
}
const mezcla = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t), lejos = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
function codo(h, m, A, B, polo) { // dos huesos hasta la mano
  let d = [m[0] - h[0], m[1] - h[1], m[2] - h[2]], L = Math.hypot(...d) || 1e-4; d = d.map(v => v / L); const l = Math.min(L, (A + B) * .985), x = (A * A - B * B + l * l) / (2 * l), y = Math.sqrt(Math.max(0, A * A - x * x)), pd = polo[0] * d[0] + polo[1] * d[1] + polo[2] * d[2]; let p = polo.map((v, i) => v - d[i] * pd); const n = Math.hypot(...p) || 1; p = p.map(v => v / n);
  return [h.map((v, i) => v + d[i] * x + p[i] * y), h.map((v, i) => v + d[i] * l)];
}

// Una pared al atardecer, con la ventana dibujada en la luz, una lámina y una lámpara
function pinta() {
  const c = document.createElement('canvas'); c.width = 720; c.height = 1080; const x = c.getContext('2d'), R = (a, b, w, h, f) => { x.fillStyle = f; x.fillRect(a, b, w, h); };
  let g = x.createLinearGradient(0, 0, 720, 900); g.addColorStop(0, '#8d7a68'); g.addColorStop(.5, '#6f6159'); g.addColorStop(1, '#40383c'); R(0, 0, 720, 1080, g);
  x.filter = 'blur(9px)'; x.save(); x.transform(1, -.16, .12, 1, 60, 170); g = x.createLinearGradient(0, 0, 560, 0); g.addColorStop(0, '#ffd39a'); g.addColorStop(1, '#e79a6a'); x.globalAlpha = .62; for (let i = 0; i < 2; i++) for (let j = 0; j < 3; j++) R(-20 + i * 205, j * 205, 185, 185, g); x.restore();
  x.filter = 'blur(5px)'; R(520, 215, 150, 200, '#2c2529'); R(532, 227, 126, 176, '#c9b79f'); x.fillStyle = '#4d6673'; x.beginPath(); x.arc(595, 300, 38, 0, 7); x.fill(); R(552, 345, 86, 34, '#8f4a3c');
  R(0, 905, 720, 175, '#33282b'); R(0, 893, 720, 14, '#7a675b');
  R(612, 800, 12, 100, '#231d20'); x.fillStyle = '#e8b06d'; x.beginPath(); x.moveTo(575, 805); x.lineTo(661, 805); x.lineTo(642, 720); x.lineTo(594, 720); x.fill(); x.filter = 'none';
  g = x.createRadialGradient(618, 780, 10, 618, 780, 260); g.addColorStop(0, '#ffc98066'); g.addColorStop(1, '#ffc98000'); R(0, 0, 720, 1080, g);
  const n = x.getImageData(0, 0, 720, 1080), d = n.data; for (let i = 0; i < d.length; i += 4) { const r = (Math.random() - .5) * 9; d[i] += r; d[i + 1] += r; d[i + 2] += r; } x.putImageData(n, 0, 0);
  return c;
}
