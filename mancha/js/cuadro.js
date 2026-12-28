// El tablero, pintado con el motor de «Aprender a mirar» (pintura.js). Cada jugada es una onda de pinceladas que sale de la esquina:
// el pincel llega con el color del tubo, arrastra lo que había y luego cada casilla se funde hasta su mezcla.
import { N, CASILLAS } from './juego.js';
const { Superficie, Pincel, mezcla, css, lineal, azar, lim, mez } = window.Pintura;
const BANDAS = 9, L = 44, BORDE = 11, T = 11;   // T: cuadrito que se repinta; cuatro justos por casilla
export const LADO = N * L + BORDE * 2;

// ── Los tres tubos y sus mezclas. A partes iguales el naranja sale rojo y el violeta, azul: cada pareja lleva su proporción ──
const TUBOS = [{ amarillo: 1 }, { laca: .945, bermellon: .055 }, { ultramar: 1, blanco: .22 }];
const junta = (a, b, t) => { const o = {}; for (const [q, w] of [[a, t], [b, 1 - t]]) for (const n in q) o[n] = (o[n] || 0) + q[n] * w; return o; };
const RECETAS = [...TUBOS, junta(TUBOS[0], TUBOS[1], .8), junta(TUBOS[0], TUBOS[2], .76), junta(TUBOS[1], TUBOS[2], .74)];
export const COLOR = RECETAS.map(mezcla), CSS = COLOR.map(css);
// De bandas a rojo, verde y azul: la tabla del motor, sacada con una banda encendida cada vez, y su curva
const MATRIZ = Array.from({ length: 8 }, (_, b) => { const o = [0, 0, 0], v = c => { const k = new Float32Array(BANDAS).fill(c); k[8] = 1; return k; }, base = v(.0125), alta = v(.0125); alta[b] = .2;
  const R = k => 1 + k - Math.sqrt(k * k + 2 * k), p = lineal(base), q = lineal(alta); return o.map((_, i) => (q[i] - p[i]) / (R(.2) - R(.0125))); });
const CURVA = Uint8Array.from({ length: 4097 }, (_, i) => { const v = i / 4096; return Math.round(255 * (v <= .0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - .055)); });
const IMPRIMACION = mezcla({ sombra: 1, blanco: 1.6, ocre: .5 });

// ── Cada color, su gesto: se distinguen también sin ver el color. En casillas, de -.5 a .5 ──
const recta = (ax, ay, bx, by) => Array.from({ length: 8 }, (_, i) => [mez(ax, bx, i / 7), mez(ay, by, i / 7)]);
const arco = (cx, cy, r, a, b, n = 12) => Array.from({ length: n }, (_, i) => { const t = mez(a, b, i / (n - 1)); return [cx + Math.cos(t) * r, cy + Math.sin(t) * r]; });
const GESTO = [
  { r: 13, t: [recta(-.52, -.25, .52, -.25), recta(-.52, .25, .52, .25)] },                       // amarillo: tumbado
  { r: 13, t: [recta(-.25, -.52, -.25, .52), recta(.25, -.52, .25, .52)] },                       // rojo: de pie
  { r: 14, t: [recta(-.5, -.42, .5, -.42), recta(.5, .42, -.5, .42), arco(0, 0, .25, 0, 7.6, 20)] }, // azul: en redondo
  { r: 13, t: [recta(-.5, .02, .02, -.5), recta(-.5, .5, .5, -.5), recta(-.02, .5, .5, -.02)] },  // naranja: al bies
  { r: 13, t: [arco(-.5, .5, .95, -1.57, 0), arco(-.5, .5, .5, -1.57, 0), arco(-.5, .5, .15, -1.57, 0, 6)] }, // verde: en abanico
  { r: 12, t: [recta(-.5, -.5, 0, .1), recta(0, .1, .5, -.5), recta(-.5, 0, 0, .55), recta(0, .55, .5, 0), recta(-.25, -.5, .25, -.5)] } // violeta: en uve
];

// ── La superficie: la del motor, pero apuntando qué cuadritos han cambiado en vez de un solo recuadro ──
class Lienzo extends Superficie {
  sucio(x0, y0, x1, y1) {
    const w = this.tw = Math.ceil(this.W / T), a = Math.ceil(this.H / T), t = this.tocado ??= new Uint8Array(w * a);
    x0 = Math.max(0, x0 / T | 0); y0 = Math.max(0, y0 / T | 0); x1 = Math.min(w - 1, x1 / T | 0); y1 = Math.min(a - 1, y1 / T | 0);
    for (let y = y0; y <= y1; y++) t.fill(1, y * w + x0, y * w + x1 + 1);
    this.hay = true;
  }
  // Donde la pintura es gruesa no se ve el fondo, y la cuenta larga del motor sobra
  colorea(x0, y0, x1, y1) {
    const { W, h, hs, k, alto, rgb } = this;
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
      const i = y * W + x, n = i * 4; if (h[i] < .42) { super.colorea(x, y, x + 1, y + 1); continue; }
      const j = i * BANDAS, s = 1 / k[j + 8]; let r = 0, v = 0, a = 0;
      for (let b = 0; b < 8; b++) { const q = k[j + b] * s, R = 1 + q - Math.sqrt(q * q + 2 * q), m = MATRIZ[b]; r += m[0] * R; v += m[1] * R; a += m[2] * R; }
      alto[i] = h[i] + hs[i]; rgb[n] = CURVA[r <= 0 ? 0 : r >= 1 ? 4096 : r * 4096 | 0]; rgb[n + 1] = CURVA[v <= 0 ? 0 : v >= 1 ? 4096 : v * 4096 | 0]; rgb[n + 2] = CURVA[a <= 0 ? 0 : a >= 1 ? 4096 : a * 4096 | 0]; rgb[n + 3] = 255;
    }
  }
  pinta() {
    if (!this.hay && !this.rever) return;
    const g = this.gl, { W, H, tw, tocado: t } = this;
    if (this.hay) {
      if (g) g.pixelStorei(g.UNPACK_ROW_LENGTH, W);
      for (let j = 0; j * T < H; j++) for (let i = 0; i < tw; i++) {
        if (!t[j * tw + i]) continue; let k = i; while (k < tw && t[j * tw + k]) k++;
        const x = i * T, y = j * T, X = Math.min(W, k * T), Y = Math.min(H, y + T); this.colorea(x, y, X, Y); i = k;
        if (!g) continue;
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
}

// ── Bordes a mano: cuánto se tuerce la cuadrícula en cada punto ──
const RUIDO = Float32Array.from({ length: 4096 }, (r => () => r() * 2 - 1)(azar(21)));
const ruido = (x, y, o) => { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, s = u * u * (3 - 2 * u), t = v * v * (3 - 2 * v), q = (a, b) => RUIDO[(a * 61 + b * 157 + o) & 4095]; return mez(mez(q(i, j), q(i + 1, j), s), mez(q(i, j + 1), q(i + 1, j + 1), s), t); };
const tuerce = (x, y) => [4.2 * ruido(x / 24, y / 19, 0) + 1.3 * ruido(x / 6, y / 6, 900), 4.2 * ruido(x / 19, y / 24, 1800) + 1.3 * ruido(x / 6, y / 6, 2700)];
const PINCELADA = 270, FUNDE = 520;

export class Cuadro {
  constructor(cv, calma) {
    this.calma = calma; this.S = new Lienzo(cv, LADO, LADO, { fondo: IMPRIMACION, trama: .45, brillo: .42 });
    const D = this.duena = new Uint8Array(LADO * LADO).fill(255), P = this.puntos = Array.from({ length: CASILLAS }, () => []);
    for (let y = 0; y < LADO; y++) for (let x = 0; x < LADO; x++) { const [u, v] = tuerce(x, y), i = Math.floor((x + u - BORDE) / L), j = Math.floor((y + v - BORDE) / L);
      if (i >= 0 && j >= 0 && i < N && j < N) { D[y * LADO + x] = j * N + i; P[j * N + i].push(y * LADO + x); } }
    this.obras = []; this.ultima = new Int32Array(CASILLAS); this.turno = 0; this.libres = []; this.cuadro = 0;
  }
  zonaDe(dentro) { const z = new Uint8Array(LADO * LADO); for (let i = 0; i < CASILLAS; i++) if (dentro(i)) for (const p of this.puntos[i]) z[p] = 1; return z; }
  // Tablero entero, de esquina a esquina
  empieza(g) {
    this.obras = []; this.S.mete(this.S.nuevo()); const t = performance.now(), zonas = COLOR.map((_, c) => this.zonaDe(i => g[i] === c)), turno = ++this.turno;
    for (let i = 0; i < CASILLAS; i++) this.obra(i, g[i], COLOR[g[i]], zonas[g[i]], t + (i % N + (i / N | 0)) * 45, turno);
    if (this.calma) this.acaba();
  }
  // La mancha cambia a color con un tubo recién abierto
  onda({ cola, lejos }, color, tubo) {
    const antes = this.calma && this.foto(), t = performance.now(), turno = ++this.turno, zona = this.zonaDe(i => lejos[i] >= 0), paso = Math.min(48, 850 / (lejos[cola.at(-1)] || 1));
    for (const i of cola) this.obra(i, color, COLOR[tubo], zona, t + lejos[i] * paso, turno);
    if (antes) { this.acaba(); antes(); }
  }
  obra(i, color, carga, zona, t0, turno) { this.obras.push({ i, color, carga, zona, t0, turno, hecho: 0, tr: 0, n: 0 }); }
  get quieto() { return !this.obras.length; }
  // Sin movimiento: todo de golpe y un fundido
  acaba() { let t = performance.now(); for (let v = 0; v < 400 && this.obras.length; v++) this.avanza(t += 40); this.S.pinta(); }
  foto() { const cv = this.S.cv, f = document.createElement('canvas'); this.S.pinta(); f.width = cv.width; f.height = cv.height; f.getContext('2d').drawImage(cv, 0, 0); f.className = 'antes'; f.setAttribute('aria-hidden', 'true');
    return () => { cv.after(f); f.animate({ opacity: [1, 0] }, 260).onfinish = () => f.remove(); }; }

  avanza(t) {
    const S = this.S; this.cuadro++; let k = 0;
    for (const o of this.obras) {
      if (t < o.t0) continue;
      if (this.ultima[o.i] > o.turno) { o.fin = true; this.suelta(o); continue; }   // ya ha llegado una jugada posterior
      this.ultima[o.i] = o.turno;
      const u = (t - o.t0) / PINCELADA; if (!o.seco) this.pincelada(o, Math.min(1, u));
      const f = (t - o.t0 - PINCELADA * .6) / FUNDE;
      if (f > 0 && (f >= 1 || (this.cuadro + k++) % 3 === 0)) { this.funde(o, f >= 1 ? .8 : .24); if (f >= 1) o.fin = true; }
    }
    this.obras = this.obras.filter(o => !o.fin);
  }
  suelta(o) { if (o.p) { o.p.S = null; this.libres.push(o.p); o.p = null; } o.seco = true; }
  pincelada(o, u) {
    const S = this.S, { r, t } = GESTO[o.color], total = t.reduce((s, q) => s + q.length, 0), hasta = Math.ceil(u * total), cx = BORDE + (o.i % N + .5) * L, cy = BORDE + ((o.i / N | 0) + .5) * L;
    const R = azar(o.i * 31 + o.turno); if (!o.p) { o.p = this.libres.pop() || new Pincel; o.p.moja(o.carga, 1, 0); o.dx = (R() - .5) * 9; o.dy = (R() - .5) * 9; const g = (R() - .5) * .34; o.c = Math.cos(g) * 1.08; o.s = Math.sin(g) * 1.08; }
    S.zona = o.zona;
    while (o.hecho < hasta) {
      const q = t[o.tr], [x, y] = q[o.n], X = cx + (x * o.c - y * o.s) * L + o.dx, Y = cy + (x * o.s + y * o.c) * L + o.dy;
      if (!o.n) { if (o.tr) o.p.moja(o.carga, 1, .35); o.p.baja(S, X, Y, .85, r); } else o.p.mueve(X, Y, .85);
      o.hecho++; if (++o.n === q.length) { o.p.sube(); o.n = 0; o.tr++; }
    }
    S.zona = null; if (o.hecho >= total) this.suelta(o);
  }
  // La pintura se asienta: el color va hacia su mezcla y el grosor se iguala un poco, sin borrar el surco
  funde(o, a) {
    const { k, h } = this.S, q = COLOR[o.color];
    for (const p of this.puntos[o.i]) { const j = p * BANDAS; for (let b = 0; b < BANDAS; b++) k[j + b] += (q[b] - k[j + b]) * a; if (h[p] < .5) h[p] += (.5 - h[p]) * a * .5; else if (h[p] > 1.1) h[p] += (1.1 - h[p]) * a; }
    const x = BORDE + (o.i % N) * L, y = BORDE + (o.i / N | 0) * L; this.S.sucio(x - 4, y - 4, x + L + 4, y + L + 4);
  }
  // El contorno de la mancha, con la misma mano que los bordes
  contorno(lejos) {
    let d = ''; const lado = (ax, ay, bx, by) => { for (let s = 0; s <= 9; s++) { const x = BORDE + mez(ax, bx, s / 9) * L, y = BORDE + mez(ay, by, s / 9) * L, [u, v] = tuerce(x, y); d += (s ? 'L' : 'M') + (x - u).toFixed(1) + ' ' + (y - v).toFixed(1); } };
    const es = (x, y) => x >= 0 && y >= 0 && x < N && y < N && lejos[y * N + x] >= 0;
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (es(x, y)) { if (!es(x - 1, y)) lado(x, y, x, y + 1); if (!es(x + 1, y)) lado(x + 1, y, x + 1, y + 1); if (!es(x, y - 1)) lado(x, y, x + 1, y); if (!es(x, y + 1)) lado(x, y + 1, x + 1, y + 1); }
    return d;
  }
}

// ── Las seis gotas de debajo de los tubos: pintadas una vez, con el gesto de su color ──
export function gotas() {
  const D = 96, cv = document.createElement('canvas'); cv.width = D * 6; cv.height = D;
  const S = new Superficie(cv, D * 6, D, { fondo: IMPRIMACION, trama: 0, brillo: .5 }), p = new Pincel;
  COLOR.forEach((q, c) => { const cx = (c + .5) * D; S.zona = new Uint8Array(D * D * 6); for (let y = 0; y < D; y++) S.zona.fill(1, y * D * 6 + c * D, y * D * 6 + (c + 1) * D);
    for (const t of GESTO[c].t) { p.moja(q, 1.1, 0); t.forEach(([x, y], n) => n ? p.mueve(cx + x * 88, D / 2 + y * 88, .9) : p.baja(S, cx + x * 88, D / 2 + y * 88, .9, GESTO[c].r * 2)); p.sube(); }
    for (let y = 0; y < D; y++) for (let x = c * D; x < (c + 1) * D; x++) { const n = y * D * 6 + x; S.h[n] = Math.max(.45, S.h[n]); for (let b = 0; b < BANDAS; b++) S.k[n * BANDAS + b] = q[b]; } });
  S.zona = null; S.sucio(0, 0, D * 6, D); S.pinta();
  const r = COLOR.map((_, c) => { const f = document.createElement('canvas'); f.width = f.height = D; const x = f.getContext('2d'); x.beginPath();
    for (let i = 0; i <= 60; i++) { const a = i / 60 * Math.PI * 2, d = D / 2 * (.9 + .045 * Math.sin(a * 3 + c) + .03 * Math.sin(a * 5 + c * 2)); x.lineTo(D / 2 + Math.cos(a) * d, D / 2 + Math.sin(a) * d); }
    x.clip(); x.drawImage(cv, -c * D, 0); return f.toDataURL(); });
  S.gl?.getExtension('WEBGL_lose_context')?.loseContext();
  return r;
}
