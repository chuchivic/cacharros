// La pasta: el óleo de Aprender a mirar (la copia de Mancha, sin tocar) con otra manera de moverlo.
// Los pigmentos, la mezcla (Kubelka-Munk, ocho bandas) y el color de una capa fina son los del motor. Su pincel no sirve para remover:
// cada cerda tiene un tope de carga y en un pegote gordo se perdería pintura. Aquí la espátula arrastra la pasta con un flujo sin divergencia,
// carga un poco en el filo y empuja el resto por delante; la cantidad total no cambia. Sin three ni DOM: corre en un obrero y en las pruebas de Node.
import './ventana.js';
import '../../mancha/js/pintura.js';
import { W, H } from './pasta-medidas.js';
const { PIG, Superficie, azar, lim } = globalThis.Pintura, C = 9, B = 8;

/** Más empinada que esto (mm por punto), la pasta cede y se asienta. */
const CEDE = 0.62, FINA = 1e-4;

const nada = { getContext: () => null, addEventListener() {} };
const RAYAS = (() => { const r = azar(23), a = Float32Array.from({ length: 256 }, () => r()); return (x) => { const i = Math.floor(x), t = x - i; return a[i & 255] * (1 - t) + a[(i + 1) & 255] * t; }; })();

export class Pasta {
  constructor() {
    this.S = new Superficie({ ...nada, getContext: (t) => (t === '2d' ? {} : null) }, W, H, { fondo: PIG.blanco }); this.marmol();
    this.psi = new Float32Array(0); this.nh = new Float32Array(0); this.nk = new Float32Array(0); this.rects = []; this.utiles = {}; this.flujo = 0.5;
  }
  /** Mármol oscuro con vetas claras, para que el blanco destaque. Va en el fondo: así se ve también debajo de las capas finas. */
  marmol() {
    const r = azar(4), G = 64, a = Float32Array.from({ length: G * G }, () => r()), n = (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, s = u * u * (3 - 2 * u), t = v * v * (3 - 2 * v), q = (p, o) => a[((o % G + G) % G) * G + (p % G + G) % G]; return (q(i, j) * (1 - s) + q(i + 1, j) * s) * (1 - t) + (q(i, j + 1) * (1 - s) + q(i + 1, j + 1) * s) * t; };
    const f = (x, y) => n(x, y) * 0.5 + n(x * 2.1, y * 2.1) * 0.27 + n(x * 4.3, y * 4.3) * 0.15 + n(x * 9, y * 9) * 0.08, { sec } = this.S;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const u = x / 190, v = y / 190, c = f(u + 9, v + 3), d = Math.abs(f(u * 0.8 + c * 1.6, v * 0.8 + c * 1.1) - 0.5), e = Math.abs(f(u * 1.7 + 30 + c, v * 1.7 + 11) - 0.5);
      const g = 0.085 + 0.05 * c + 0.30 * Math.exp(-d * 60) * c * c * 1.8 + 0.05 * Math.exp(-e * 90);
      for (let b = 0; b < B; b++) sec[(y * W + x) * B + b] = Math.round(255 * Math.sqrt(lim(g * (1.04 - 0.012 * b), 0.03, 0.9)));
    }
  }
  toca(x0, y0, x1, y1) {
    let r = [Math.max(0, Math.floor(x0)), Math.max(0, Math.floor(y0)), Math.min(W, Math.ceil(x1)), Math.min(H, Math.ceil(y1))]; if (r[2] <= r[0] || r[3] <= r[1]) return;
    // los que se pisan se juntan; dos manos separadas van en dos trozos y no en uno enorme
    for (let i = 0; i < this.rects.length;) { const q = this.rects[i]; if (q[0] <= r[2] && r[0] <= q[2] && q[1] <= r[3] && r[1] <= q[3]) { r = [Math.min(q[0], r[0]), Math.min(q[1], r[1]), Math.max(q[2], r[2]), Math.max(q[3], r[3])]; this.rects.splice(i, 1); i = 0; } else i++; }
    this.rects.push(r);
  }
  /** Lo que ha cambiado, ya en color: [{ x, y, w, h, rgb, alto }]. */
  recoge() {
    const { S } = this, L = this.rects.map(([x, y, X, Y]) => {
      S.colorea(x, y, X, Y); const w = X - x, h = Y - y, rgb = new Uint8Array(w * h * 4), alto = new Float32Array(w * h);
      for (let j = 0; j < h; j++) { const p = (y + j) * W + x; rgb.set(S.rgb.subarray(p * 4, (p + w) * 4), j * w * 4); alto.set(S.h.subarray(p, p + w), j * w); } return { x, y, w, h, rgb, alto };
    }); this.rects = []; return L;
  }
  limpia() { this.S.h.fill(0); for (const i in this.utiles) this.utiles[i].v.fill(0); this.toca(0, 0, W, H); }

  /** De qué color va el filo, en sRGB lineal, y cuánto lleva (0..1). */
  tinte(id) { const U = this.utiles[id]; if (!U) return null; const k = new Float32Array(C); let s = 0; for (let m = 0; m < U.v.length; m++) { s += U.v[m]; for (let b = 0; b < C; b++) k[b] += U.q[m * C + b] * U.v[m]; } if (s < 0.5) return { c: [0, 0, 0], v: 0 }; for (let b = 0; b < C; b++) k[b] /= s; return { c: globalThis.Pintura.lineal(k), v: lim(s / U.v.length / 12, 0, 1) }; }

  /** Un trozo de chorro: `mm` de altura en el centro. Cae encima, así que tapa el color que hubiera. */
  chorro(x, y, r, color, mm) {
    const { h, k } = this.S, q = PIG[color], x0 = Math.max(0, Math.ceil(x - r)), x1 = Math.min(W - 1, Math.floor(x + r)), y0 = Math.max(0, Math.ceil(y - r)), y1 = Math.min(H - 1, Math.floor(y + r));
    for (let j = y0; j <= y1; j++) for (let i = x0; i <= x1; i++) { const d = ((i - x) ** 2 + (j - y) ** 2) / (r * r); if (d >= 1) continue; const n = j * W + i, m = mm * Math.sqrt(1 - d), t = m / (m + Math.min(h[n], 0.34) * 0.55 + 1e-5); for (let b = 0; b < C; b++) k[n * C + b] += (q[b] - k[n * C + b]) * t; h[n] += m; }
    this.cede(x - r * 2, y - r * 2, x + r * 2, y + r * 2, 2); this.toca(x - r * 2, y - r * 2, x + r * 2, y + r * 2);
  }

  /** De (ax, ay) a (bx, by). o: ancho y largo del filo (en puntos, la mitad), giro del filo y aprieta (0..1). */
  arrastra(ax, ay, bx, by, o) {
    const l = Math.hypot(bx - ax, by - ay); if (l < 0.05) return; const n = Math.max(1, Math.ceil(l / (Math.min(o.ancho, o.largo) * 0.42)));
    for (let i = 0; i < n; i++) this.paso(ax + (bx - ax) * i / n, ay + (by - ay) * i / n, (bx - ax) / n, (by - ay) / n, o);
  }
  paso(x, y, dx, dy, o) {
    const { ancho, largo, giro } = o, { h, k } = this.S, c = Math.cos(giro), s = Math.sin(giro), E = Math.max(ancho, largo) * 2.1 + 3, x0 = Math.max(0, Math.floor(x - E)), y0 = Math.max(0, Math.floor(y - E)), x1 = Math.min(W - 1, Math.ceil(x + E)), y1 = Math.min(H - 1, Math.ceil(y + E)), w = x1 - x0 + 1, a = y1 - y0 + 1, n = w * a;
    if (w < 3 || a < 3) return; if (this.nh.length < n) { this.psi = new Float32Array(n * 2); this.nh = new Float32Array(n * 2); this.nk = new Float32Array(n * 2 * C); } const { psi, nh, nk } = this;
    let hay = 0; for (let j = y0; j <= y1; j++) for (let i = x0, p = j * W + x0; i <= x1; i++, p++) if (h[p] > hay) hay = h[p]; if (hay < 0.004) return;
    // el flujo sale de una función de corriente: por eso ni crea ni pierde pasta. Junto al canto de la losa se apaga y nada se sale.
    for (let j = 0; j < a; j++) for (let i = 0; i < w; i++) { const X = x0 + i, Y = y0 + j, u = X - x, v = Y - y, p = (u * c + v * s) / ancho, q = (-u * s + v * c) / largo, m = Math.min(X, W - 1 - X, Y, H - 1 - Y) / 10, z = p * p + q * q; psi[j * w + i] = z > 9 ? 0 : this.flujo * (dx * v - dy * u) * Math.exp(-Math.pow(z, 1.25) * 0.8) * (m < 1 ? m * m * (3 - 2 * m) : 1); }
    for (let j = 0; j < a; j++) for (let i = 0; i < w; i++) {
      const n0 = j * w + i, p0 = (y0 + j) * W + x0 + i; let vx = 0, vy = 0; if (i && j && i < w - 1 && j < a - 1) { vx = (psi[n0 + w] - psi[n0 - w]) / 2; vy = -(psi[n0 + 1] - psi[n0 - 1]) / 2; }
      if (vx * vx + vy * vy < 1e-6) { nh[n0] = h[p0]; for (let b = 0; b < C; b++) nk[n0 * C + b] = k[p0 * C + b]; continue; }
      const X = lim(i - vx, 0, w - 1.001), Y = lim(j - vy, 0, a - 1.001), I = X | 0, J = Y | 0, fx = X - I, fy = Y - J, q = (y0 + J) * W + x0 + I, h0 = h[q] * (1 - fx) * (1 - fy), h1 = h[q + 1] * fx * (1 - fy), h2 = h[q + W] * (1 - fx) * fy, h3 = h[q + W + 1] * fx * fy, T = h0 + h1 + h2 + h3; nh[n0] = T;
      if (T > FINA) { const Z = 1 / T, Q = q * C, V = (q + W) * C; for (let b = 0; b < C; b++) nk[n0 * C + b] = (k[Q + b] * h0 + k[Q + C + b] * h1 + k[V + b] * h2 + k[V + C + b] * h3) * Z; } else for (let b = 0; b < C; b++) nk[n0 * C + b] = k[p0 * C + b];
    }
    // lo poco que se gana o se pierde al interpolar se devuelve, para que la cuenta salga siempre
    let antes = 0, luego = 0; for (let j = 0; j < a; j++) for (let i = 0, p = (y0 + j) * W + x0, q = j * w; i < w; i++) { antes += h[p + i]; luego += nh[q + i]; } const aj = luego > FINA ? antes / luego : 1;
    for (let j = 0; j < a; j++) { const p = (y0 + j) * W + x0, q = j * w; for (let i = 0; i < w; i++) h[p + i] = nh[q + i] * aj; k.set(nk.subarray(q * C, (q + w) * C), p * C); }
    this.raspa(x + dx, y + dy, dx, dy, o); this.cede(x0, y0, x1, y1, 1); this.toca(x0, y0, x1 + 1, y1 + 1);
  }
  /** El filo, en columnas. Cada una lleva pasta (en mm·punto) y su color: recoge lo que sobra de la capa que cabe debajo, la va dejando donde falta
      y cambia un poco con lo que pisa. Lo que ya no le cabe lo empuja por delante. El filo tiene mellas, que dejan rayas. */
  raspa(x, y, dx, dy, o) {
    const { h, k } = this.S, { ancho, largo, giro, aprieta } = o, c = Math.cos(giro), s = Math.sin(giro), N = 48, U = this.utiles[o.id ?? 0] ??= { v: new Float32Array(N), q: new Float32Array(N * C) }, d = Math.hypot(dx, dy), ux = dx / d, uy = dy / d, f = Math.min(1, d / largo), E = Math.max(ancho, largo), hueco = 3 * (1 - aprieta) ** 2 + 0.2, CABE = 60;
    const ul = (ux * c + uy * s) / ancho, vl = (-ux * s + uy * c) / largo, A = ul * ul + vl * vl;
    for (let j = Math.max(1, Math.floor(y - E)); j <= Math.min(H - 2, y + E); j++) for (let i = Math.max(1, Math.floor(x - E)); i <= Math.min(W - 2, x + E); i++) {
      const u = i - x, v = j - y, p = (u * c + v * s) / ancho, q = (-u * s + v * c) / largo, z = p * p + q * q; if (z >= 1) continue;
      const n = j * W + i, K = n * C, m = Math.min(N - 1, (p * 0.5 + 0.5) * N | 0), M = m * C, tope = hueco * (0.4 + 1.2 * RAYAS(p * ancho * 0.36 + 60)) * (1 + 0.5 * z), g = f * (1 - z * z);
      if (h[n] > tope) {
        let sobra = (h[n] - tope) * 0.55 * g; const coge = Math.min(sobra, Math.max(0, CABE - U.v[m]) * 0.12);
        if (coge > 0) { const t = coge / (U.v[m] + coge); for (let b = 0; b < C; b++) U.q[M + b] += (k[K + b] - U.q[M + b]) * t; U.v[m] += coge; h[n] -= coge; sobra -= coge; }
        if (sobra > 1e-4) { // hasta el canto de delante y un poco más, abriéndose algo hacia los lados
          const B2 = p * ul + q * vl, l = (-B2 + Math.sqrt(Math.max(0, B2 * B2 - A * (z - 1)))) / A + 1.5 + 5 * RAYAS(p * 40 + q * 13 + x), abre = p * ancho * 0.16, X = i + ux * l + c * abre, Y = j + uy * l + s * abre;
          if (X >= 1 && Y >= 1 && X < W - 3 && Y < H - 3) { h[n] -= sobra; this.suma((Y | 0) * W + (X | 0), sobra, n, h, k); }
        }
      } else if (U.v[m] > 0.02) { const deja = Math.min((tope - h[n]) * 0.5 * g, U.v[m] * 0.07); if (deja > 1e-5) { const t = deja / (h[n] + deja); for (let b = 0; b < C; b++) k[K + b] += (U.q[M + b] - k[K + b]) * t; h[n] += deja; U.v[m] -= deja; } }
      const e = Math.min(h[n] * 0.3, U.v[m] * 0.09) * g; if (e > 1e-5) { const t1 = e / h[n], t2 = e / U.v[m]; for (let b = 0; b < C; b++) { const D = U.q[M + b] - k[K + b]; k[K + b] += D * t1; U.q[M + b] -= D * t2; } }
    }
  }
  suma(m, v, n, h, k) { if (v <= 0) return; const t = v / (h[m] + v), M = m * C, N = n * C; for (let b = 0; b < C; b++) k[M + b] += (k[N + b] - k[M + b]) * t; h[m] += v; }
  /** El óleo aguanta una cuesta; a partir de ahí, cae al punto de al lado. */
  cede(x0, y0, x1, y1, veces) {
    const { h, k } = this.S; x0 = Math.max(0, Math.floor(x0)); y0 = Math.max(0, Math.floor(y0)); x1 = Math.min(W - 2, Math.ceil(x1)); y1 = Math.min(H - 2, Math.ceil(y1));
    while (veces--) for (let j = y0; j <= y1; j++) for (let i = x0; i <= x1; i++) { const n = j * W + i; for (const m of [n + 1, n + W]) { const d = h[n] - h[m]; if (d > CEDE) { const v = (d - CEDE) * 0.3; h[n] -= v; this.suma(m, v, n, h, k); } else if (d < -CEDE) { const v = (-d - CEDE) * 0.3; h[m] -= v; this.suma(n, v, m, h, k); } } }
  }
  /** Con lo que se empieza: tres chorros en zigzag que se cruzan en el centro. */
  empieza() {
    const L = [['ultramar', 330, 300, -0.5], ['amarillo', 512, 440, 0.15], ['blanco', 690, 300, 0.5]];
    for (const [q, x, y, g] of L) for (let t = 0; t <= 1; t += 0.003) { const u = (t - 0.5) * 210, v = Math.sin(t * 21) * 62 * (1 - 0.25 * t); this.chorro(x + u * Math.cos(g) - v * Math.sin(g), y + u * Math.sin(g) + v * Math.cos(g), 15, q, 0.53); }
  }
  get cantidad() { let s = 0; for (const v of this.S.h) s += v; for (const i in this.utiles) for (const v of this.utiles[i].v) s += v; return s; }
}
