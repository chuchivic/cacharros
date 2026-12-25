// Las seis piezas Staunton, modeladas por código. Unidad: el lado de una casilla. Miran hacia +x y se apoyan en y = 0.
// Casi todo es torno (perfiles con filetes y molduras). El caballo y la mitra del alfil salen de una superficie implícita.
import { BufferGeometry, BufferAttribute, Shape, ExtrudeGeometry } from '../lib/three.min.js';

const TAU = Math.PI * 2;
const lim = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const suave = (a, b, x) => { const t = lim((x - a) / (b - a)); return t * t * (3 - 2 * t); };

// ---------- mallas ----------
class Malla {
  constructor() { this.p = []; this.n = []; this.c = []; this.i = []; }
  v(x, y, z, nx, ny, nz, c = 1) { this.p.push(x, y, z); const l = Math.hypot(nx, ny, nz) || 1; this.n.push(nx / l, ny / l, nz / l); this.c.push(c); return this.p.length / 3 - 1; }
  tri(a, b, c) { this.i.push(a, b, c); }
  /** Pasa a BufferGeometry. Las UV son una proyección lineal del bloque de madera, así la veta atraviesa la pieza y no hay costura. */
  geometria(fieltro) {
    const g = new BufferGeometry(), N = this.p.length / 3, uv = new Float32Array(N * 2), col = new Float32Array(N * 3);
    for (let k = 0; k < N; k++) {
      const x = this.p[k * 3], y = this.p[k * 3 + 1], z = this.p[k * 3 + 2], a = this.c[k];
      uv[k * 2] = y * 0.42 + x * 0.05; uv[k * 2 + 1] = x * 0.55 + z * 0.72 + y * 0.03;
      const f = fieltro && y < 0.004 && this.n[k * 3 + 1] < -0.9;
      col[k * 3] = f ? 0.05 : a; col[k * 3 + 1] = f ? 0.13 : a; col[k * 3 + 2] = f ? 0.09 : a;
    }
    g.setAttribute('position', new BufferAttribute(new Float32Array(this.p), 3));
    g.setAttribute('normal', new BufferAttribute(new Float32Array(this.n), 3));
    g.setAttribute('uv', new BufferAttribute(uv, 2));
    g.setAttribute('color', new BufferAttribute(col, 3));
    g.setIndex(new BufferAttribute(new Uint32Array(this.i), 1));
    g.computeBoundingSphere();
    return g;
  }
}

// ---------- torno ----------
/** Perfil [radio, altura] que se va dibujando de abajo arriba. */
class Perfil {
  constructor(r, y) { this.q = [[r, y]]; }
  get fin() { return this.q[this.q.length - 1]; }
  a(r, y) { this.q.push([r, y]); return this; }
  /** Bézier cúbica. */
  c(r1, y1, r2, y2, r, y, n = 12) {
    const [r0, y0] = this.fin;
    for (let k = 1; k <= n; k++) { const t = k / n, s = 1 - t, A = s * s * s, B = 3 * s * s * t, C = 3 * s * t * t, D = t * t * t; this.q.push([A * r0 + B * r1 + C * r2 + D * r, A * y0 + B * y1 + C * y2 + D * y]); }
    return this;
  }
  /** Moldura: media caña que sobresale `s` hasta la altura y. */
  toro(s, y, r = this.fin[0], n = 9) {
    const [r0, y0] = this.fin;
    for (let k = 1; k <= n; k++) { const a = Math.PI * k / n; this.q.push([r0 + (r - r0) * k / n + Math.sin(a) * s, y0 + (y - y0) * (1 - Math.cos(a)) / 2]); }
    return this;
  }
  /** Arco de esfera de radio R centrado en (0, yc), desde donde está hasta el ángulo b (90° = polo). */
  bola(R, yc, b = 90, n = 14) {
    const a = Math.atan2(this.fin[1] - yc, this.fin[0]), z = b * Math.PI / 180;
    for (let k = 1; k <= n; k++) { const t = a + (z - a) * k / n; this.q.push([Math.max(0, Math.cos(t) * R), yc + Math.sin(t) * R]); }
    return this;
  }
}

/** Oscurece los rincones entre molduras: mide cuánto se hunde cada punto respecto a sus vecinos de perfil. */
function rincones(q) {
  const L = [0]; for (let k = 1; k < q.length; k++) L.push(L[k - 1] + Math.hypot(q[k][0] - q[k - 1][0], q[k][1] - q[k - 1][1]));
  const en = (s) => { s = lim(s, 0, L[L.length - 1]); let k = 1; while (k < L.length - 1 && L[k] < s) k++; const t = (s - L[k - 1]) / (L[k] - L[k - 1] || 1); return [q[k - 1][0] + (q[k][0] - q[k - 1][0]) * t, q[k - 1][1] + (q[k][1] - q[k - 1][1]) * t]; };
  return q.map((p, k) => {
    let h = 0;
    for (const d of [0.025, 0.055, 0.1]) { const a = en(L[k] - d), b = en(L[k] + d), tx = b[0] - a[0], ty = b[1] - a[1], l = Math.hypot(tx, ty) || 1; h += Math.max(0, ((a[0] + b[0]) / 2 - p[0]) * ty / l - ((a[1] + b[1]) / 2 - p[1]) * tx / l) / d; }
    return 1 - lim(h * 0.62, 0, 0.72);
  });
}

function torno(m, perfil, N, deforma) {
  const q = perfil.q.filter((p, k, t) => !k || Math.hypot(p[0] - t[k - 1][0], p[1] - t[k - 1][1]) > 1e-5), ao = rincones(q);
  // Normales por tramo; donde el perfil quiebra más de 32° se duplica el punto y la arista queda viva
  const nt = []; for (let k = 0; k < q.length - 1; k++) { const dr = q[k + 1][0] - q[k][0], dy = q[k + 1][1] - q[k][1], l = Math.hypot(dr, dy); nt.push([dy / l, -dr / l]); }
  const filas = [];
  q.forEach((p, k) => {
    const a = nt[k - 1], b = nt[k];
    if (a && b && a[0] * b[0] + a[1] * b[1] < 0.848) filas.push([p, a, ao[k], true], [p, b, ao[k], false]);
    else { const n = a && b ? [a[0] + b[0], a[1] + b[1]] : a || b; filas.push([p, n, ao[k], false]); }
  });
  const ini = m.p.length / 3;
  for (const [p, n, c] of filas) for (let s = 0; s <= N; s++) {
    const t = TAU * s / N, x = Math.cos(t), z = Math.sin(t);
    let r = p[0], y = p[1], nx = x * n[0], ny = n[1], nz = z * n[0];
    if (deforma) { const e = 1e-3, f = deforma(r, y, t), g = deforma(r, y, t + e); const dy = (g[1] - f[1]) / e; r = f[0]; y = f[1]; if (dy) { ny -= 0; nx += -z * -dy * 0.5 * Math.abs(n[1]) / (r || 1) * 0.2; nz += x * -dy * 0.5 * Math.abs(n[1]) / (r || 1) * 0.2; } }
    m.v(x * r, y, z * r, nx, ny, nz, c);
  }
  for (let f = 0; f < filas.length - 1; f++) {
    if (filas[f][3]) continue;
    for (let s = 0; s < N; s++) { const a = ini + f * (N + 1) + s, b = a + 1, c = a + N + 1, d = c + 1; m.tri(a, c, b); m.tri(b, c, d); }
  }
}

// ---------- superficie implícita ----------
/** Surface nets de F > 0 en una caja. Las normales salen del gradiente de F, así que se ve lisa con pocos triángulos. */
function red(m, F, caja, h, sombra) {
  const [x0, y0, z0, x1, y1, z1] = caja, X = Math.ceil((x1 - x0) / h) + 1, Y = Math.ceil((y1 - y0) / h) + 1, Z = Math.ceil((z1 - z0) / h) + 1;
  const v = new Float32Array(X * Y * Z), id = new Int32Array(X * Y * Z).fill(-1), I = (i, j, k) => i + X * (j + Y * k);
  for (let j = 0; j < Y; j++) for (let i = 0; i < X; i++) { const f = F(x0 + i * h, y0 + j * h); for (let k = 0; k < Z; k++) v[I(i, j, k)] = f(z0 + k * h); }
  const ar = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]], e = h * 0.35, g = new Float32Array(8);
  for (let k = 0; k < Z - 1; k++) for (let j = 0; j < Y - 1; j++) for (let i = 0; i < X - 1; i++) {
    let d = 0; for (let n = 0; n < 8; n++) { g[n] = v[I(i + (n & 1), j + (n >> 1 & 1), k + (n >> 2))]; if (g[n] > 0) d++; }
    if (!d || d === 8) continue;
    let x = 0, y = 0, z = 0, c = 0;
    for (const [a, b] of ar) if (g[a] > 0 !== g[b] > 0) { const t = g[a] / (g[a] - g[b]), s = 1 - t; x += (a & 1) * s + (b & 1) * t; y += (a >> 1 & 1) * s + (b >> 1 & 1) * t; z += (a >> 2) * s + (b >> 2) * t; c++; }
    x = x0 + (i + x / c) * h; y = y0 + (j + y / c) * h; z = z0 + (k + z / c) * h;
    const f = F(x, y), nx = F(x - e, y)(z) - F(x + e, y)(z), ny = F(x, y - e)(z) - F(x, y + e)(z), nz = f(z - e) - f(z + e);
    id[I(i, j, k)] = m.v(x, y, z, nx, ny, nz, sombra ? sombra(x, y, z) : 1);
  }
  const cara = (a, b, c, d, r) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; if (r) { m.tri(a, b, c); m.tri(a, c, d); } else { m.tri(a, c, b); m.tri(a, d, c); } };
  for (let k = 1; k < Z - 1; k++) for (let j = 1; j < Y - 1; j++) for (let i = 1; i < X - 1; i++) {
    const s = v[I(i, j, k)] > 0;
    if (s !== v[I(i + 1, j, k)] > 0) cara(id[I(i, j - 1, k - 1)], id[I(i, j, k - 1)], id[I(i, j, k)], id[I(i, j - 1, k)], s);
    if (s !== v[I(i, j + 1, k)] > 0) cara(id[I(i - 1, j, k - 1)], id[I(i - 1, j, k)], id[I(i, j, k)], id[I(i, j, k - 1)], s);
    if (s !== v[I(i, j, k + 1)] > 0) cara(id[I(i - 1, j - 1, k)], id[I(i, j - 1, k)], id[I(i, j, k)], id[I(i - 1, j, k)], s);
  }
}

// ---------- pedestal común ----------
/** Base Staunton: zócalo, media caña, escalón y campana hasta el cuello [r, y]. e = escala del radio. */
function pedestal(R, y1, r2, y2) {
  return new Perfil(0, 0).a(R * 0.93, 0).a(R * 0.955, 0.012)
    .toro(0.028, 0.115, R * 0.945)
    .a(R * 0.885, 0.122).a(R * 0.885, 0.14)
    .c(R * 0.87, 0.2, R * 0.62, 0.2, R * 0.585, y1 - 0.045, 12)
    .a(R * 0.64, y1 - 0.042).toro(0.016, y1, R * 0.62, 7).a(R * 0.55, y1 + 0.004)
    .c(R * 0.47, y1 + 0.06, r2, y1 + (y2 - y1) * 0.42, r2, y2, 16);
}

function peon(N) {
  const m = new Malla(), R = 0.275;
  torno(m, pedestal(R, 0.27, 0.083, 0.5).c(0.083, 0.545, 0.1, 0.56, 0.118, 0.572, 5)
    .a(0.165, 0.578).toro(0.014, 0.61, 0.158, 7).c(0.13, 0.624, 0.1, 0.63, 0.092, 0.645, 5).bola(0.146, 0.76), N);
  return m;
}

function torre(N) {
  const m = new Malla(), R = 0.335;
  torno(m, pedestal(R, 0.31, 0.155, 0.62).c(0.155, 0.66, 0.165, 0.675, 0.185, 0.69, 5)
    .a(0.222, 0.695).toro(0.014, 0.727, 0.216, 7).a(0.196, 0.733)
    .c(0.19, 0.77, 0.212, 0.8, 0.238, 0.825, 8).a(0.243, 0.835).a(0.243, 0.92).a(0.168, 0.92).a(0.163, 0.86).c(0.12, 0.85, 0.05, 0.846, 0, 0.845, 5), N);
  // Seis almenas
  for (let k = 0; k < 6; k++) almena(m, 0.168, 0.243, 0.92, 1.02, TAU * (k + 0.17) / 6, TAU * (k + 0.83) / 6, Math.max(5, N / 8 | 0));
  return m;
}
function almena(m, r0, r1, y0, y1, a, b, n) {
  const b0 = 0.008, P = (r, y, t) => [Math.cos(t) * r, y, Math.sin(t) * r];
  const tira = (f, nor, c = 1) => { const q = []; for (let k = 0; k <= n; k++) { const t = a + (b - a) * k / n, [A, B] = f(t), N = nor(t); q.push([m.v(...A, ...N, c), m.v(...B, ...N, 1)]); } for (let k = 0; k < n; k++) { m.tri(q[k][0], q[k][1], q[k + 1][0]); m.tri(q[k + 1][0], q[k][1], q[k + 1][1]); } };
  const da = b0 / r1;
  tira((t) => [P(r1, y0, t), P(r1, y1 - b0, t)], (t) => [Math.cos(t), 0, Math.sin(t)], 0.75);
  tira((t) => [P(r1, y1 - b0, t), P(r1 - b0, y1, t)], (t) => [Math.cos(t), 1, Math.sin(t)]);
  tira((t) => [P(r1 - b0, y1, t), P(r0 + b0, y1, t)], () => [0, 1, 0]);
  tira((t) => [P(r0 + b0, y1, t), P(r0, y1 - b0, t)], (t) => [-Math.cos(t), 1, -Math.sin(t)]);
  tira((t) => [P(r0, y1 - b0, t), P(r0, y0, t)], (t) => [-Math.cos(t), 0, -Math.sin(t)], 0.7);
  for (const [t, s] of [[a, 1], [b, -1]]) {
    const nx = Math.sin(t) * s, nz = -Math.cos(t) * s, q = [P(r0, y0, t), P(r1, y0, t), P(r1, y1 - b0, t), P(r1 - b0, y1, t), P(r0 + b0, y1, t), P(r0, y1 - b0, t)].map((v, k) => m.v(...v, nx, 0, nz, k < 2 ? 0.5 : 0.9));
    for (let k = 1; k < 5; k++) s > 0 ? m.tri(q[0], q[k + 1], q[k]) : m.tri(q[0], q[k], q[k + 1]);
  }
}

function alfil(N, nivel) {
  const m = new Malla(), R = 0.315;
  torno(m, pedestal(R, 0.3, 0.088, 0.68).c(0.088, 0.73, 0.1, 0.75, 0.118, 0.764, 6)
    .a(0.186, 0.77).toro(0.015, 0.803, 0.18, 7).a(0.14, 0.812).a(0.15, 0.818).toro(0.011, 0.842, 0.146, 6).c(0.12, 0.852, 0.098, 0.862, 0.09, 0.885, 5).a(0, 0.9), N);
  // Mitra: huevo con el corte inclinado y su bolita
  const huevo = (y) => { const t = lim((y - 0.865) / 0.345); return 0.158 * Math.sqrt(Math.max(0, 1 - Math.pow(Math.abs(t - 0.4) / (t < 0.4 ? 0.5 : 0.6), 2.15))); };
  const nx = Math.cos(0.72), ny = Math.sin(0.72);
  red(m, (x, y) => {
    const r = huevo(y), d = Math.abs((x - 0.03) * -ny * -1 + (y - 1.095) * nx * -1), prof = suave(-0.035, 0.01, x * nx + (y - 1.06) * ny);
    return (z) => { const A = r - Math.hypot(x, z), B = d - 0.0165 * prof + (1 - prof) * 0.06, k = 0.006, h = lim(0.5 + 0.5 * (B - A) / k); return y > 1.212 || y < 0.86 ? Math.min(A, -1e-3) : B * (1 - h) + A * h - k * h * (1 - h); };
  }, [-0.18, 0.84, -0.18, 0.18, 1.23, 0.18], [0.0155, 0.0125, 0.0085][nivel], (x, y, z) => { const d = Math.hypot(x, z), r = huevo(y); return d < r - 0.012 ? 0.35 : 1; });
  torno(m, new Perfil(0.05, 1.188).c(0.036, 1.198, 0.028, 1.202, 0.027, 1.208, 4).bola(0.05, 1.25), N * 0.6 | 0);
  return m;
}

function dama(N) {
  const m = new Malla(), R = 0.355;
  torno(m, pedestal(R, 0.33, 0.1, 0.86).c(0.1, 0.92, 0.112, 0.95, 0.135, 0.966, 6)
    .a(0.214, 0.973).toro(0.017, 1.01, 0.207, 8).a(0.158, 1.02).a(0.17, 1.027).toro(0.012, 1.054, 0.166, 7).c(0.135, 1.064, 0.118, 1.07, 0.114, 1.09, 5), N);
  // Corona: se abre en nueve puntas
  const muesca = (r, y, t) => { const k = suave(1.23, 1.37, y); const s = Math.abs(Math.sin(t * 4.5)); return [r, y - 0.043 * k * Math.pow(s, 0.85)]; };
  torno(m, new Perfil(0.114, 1.085).c(0.118, 1.2, 0.155, 1.29, 0.217, 1.375, 14).a(0.21, 1.383).a(0.19, 1.379).c(0.17, 1.345, 0.165, 1.335, 0.16, 1.33, 4), Math.max(64, N), muesca);
  torno(m, new Perfil(0.172, 1.31).c(0.165, 1.37, 0.11, 1.405, 0.052, 1.418, 9).c(0.038, 1.422, 0.032, 1.424, 0.03, 1.432, 3).bola(0.054, 1.476), N);
  return m;
}

function rey(N) {
  const m = new Malla(), R = 0.375;
  torno(m, pedestal(R, 0.345, 0.112, 0.96).c(0.112, 1.03, 0.124, 1.06, 0.148, 1.076, 6)
    .a(0.226, 1.083).toro(0.018, 1.122, 0.219, 8).a(0.168, 1.132).a(0.181, 1.139).toro(0.013, 1.168, 0.177, 7).c(0.145, 1.178, 0.128, 1.184, 0.124, 1.205, 5)
    .c(0.128, 1.32, 0.16, 1.42, 0.212, 1.5, 14).toro(0.008, 1.525, 0.205, 6).a(0.194, 1.53)
    .c(0.17, 1.575, 0.08, 1.59, 0.052, 1.604, 9).a(0.056, 1.608).toro(0.01, 1.63, 0.05, 6).a(0.034, 1.634).a(0.034, 1.66).a(0, 1.665), N);
  // Cruz patada
  const s = new Shape(), a = 0.022, b = 0.05, L = 0.088; s.moveTo(-b * 0.9, -L);
  s.lineTo(b * 0.9, -L); s.quadraticCurveTo(a, -L * 0.5, a, -a); s.quadraticCurveTo(L * 0.5, -a, L, -b); s.lineTo(L, b); s.quadraticCurveTo(L * 0.5, a, a, a); s.quadraticCurveTo(a, L * 0.5, b, L); s.lineTo(-b, L); s.quadraticCurveTo(-a, L * 0.5, -a, a); s.quadraticCurveTo(-L * 0.5, a, -L, b); s.lineTo(-L, -b); s.quadraticCurveTo(-L * 0.5, -a, -a, -a); s.quadraticCurveTo(-a, -L * 0.5, -b * 0.9, -L);
  const g = new ExtrudeGeometry(s, { depth: 0.032, bevelEnabled: true, bevelThickness: 0.009, bevelSize: 0.009, bevelSegments: 2, curveSegments: 6 }), P = g.attributes.position, Nn = g.attributes.normal, o = m.p.length / 3;
  for (let k = 0; k < P.count; k++) m.v(P.getZ(k) - 0.016, P.getY(k) + 1.745, -P.getX(k), Nn.getZ(k), Nn.getY(k), -Nn.getX(k), 1);
  for (let k = 0; k < P.count; k++) m.i.push(g.index ? g.index.getX(k) + o : k + o);
  g.dispose();
  return m;
}

// ---------- caballo ----------
// Silueta de perfil. El tercer número marca la crin.
const SILUETA = [
  [0.215, 0.33], [0.235, 0.42], [0.222, 0.52], [0.17, 0.62], [0.118, 0.7], [0.112, 0.755], [0.15, 0.772], [0.215, 0.752], [0.275, 0.722], [0.328, 0.712], [0.352, 0.738],
  [0.338, 0.772], [0.3, 0.787], [0.345, 0.79], [0.382, 0.806], [0.392, 0.85], [0.368, 0.905], [0.312, 0.97], [0.252, 1.045], [0.2, 1.105], [0.158, 1.135],
  [0.142, 1.2], [0.108, 1.262], [0.07, 1.205], [0.045, 1.15], [-0.02, 1.142, 1], [-0.105, 1.105, 1], [-0.185, 1.03, 1], [-0.24, 0.92, 1], [-0.268, 0.79, 1], [-0.272, 0.66, 1], [-0.255, 0.53, 1], [-0.235, 0.42, 1], [-0.225, 0.33]];
function curva() {
  const S = SILUETA, n = S.length, q = [], VIVO = new Set([12, 22, 24]);
  for (let k = 0; k < n; k++) {
    const a = S[(k + n - 1) % n], b = S[k], c = S[(k + 1) % n], d = S[(k + 2) % n];
    if (k === n - 1) { q.push([b[0], b[1], 0]); continue; }        // fondo recto
    const t1 = VIVO.has(k) || !k ? [0, 0] : [(c[0] - a[0]) / 2, (c[1] - a[1]) / 2], t2 = VIVO.has(k + 1) || k + 1 === n - 1 ? [0, 0] : [(d[0] - b[0]) / 2, (d[1] - b[1]) / 2];
    for (let j = 0; j < 5; j++) { const t = j / 5, t2_ = t * t, t3 = t2_ * t, h = [2 * t3 - 3 * t2_ + 1, t3 - 2 * t2_ + t, -2 * t3 + 3 * t2_, t3 - t2_]; q.push([h[0] * b[0] + h[1] * t1[0] + h[2] * c[0] + h[3] * t2[0], h[0] * b[1] + h[1] * t1[1] + h[2] * c[1] + h[3] * t2[1], b[2] && c[2] ? 1 : 0]); }
  }
  return q;
}
function caballo(N, nivel) {
  const m = new Malla(), R = 0.335;
  torno(m, new Perfil(0, 0).a(R * 0.93, 0).a(R * 0.955, 0.012).toro(0.028, 0.115, R * 0.945).a(R * 0.885, 0.122).a(R * 0.885, 0.14)
    .c(R * 0.88, 0.19, R * 0.76, 0.2, R * 0.74, 0.262, 10).a(R * 0.79, 0.266).toro(0.017, 0.305, R * 0.77, 7).a(R * 0.68, 0.312).c(R * 0.5, 0.33, R * 0.2, 0.335, 0, 0.335, 6), N);
  const q = curva(), n = q.length, L = [0]; for (let k = 0; k < n; k++) { const b = q[(k + 1) % n]; L.push(L[k] + Math.hypot(b[0] - q[k][0], b[1] - q[k][1])); }
  const gau = (x, y, a, b, s) => Math.exp(-((x - a) ** 2 + (y - b) ** 2) / (s * s));
  const memo = new Map();
  /** Medio grosor al cuadrado y hundido de la talla en (x, y). */
  const relieve = (x, y) => {
    const cl = Math.round(x * 4e4) * 1e6 + Math.round(y * 4e4); let g = memo.get(cl); if (g) return g;
    let d = 1e9, dentro = false, s = 0, crin = 1e9, sc = 0;
    for (let k = 0; k < n; k++) {
      const a = q[k], b = q[(k + 1) % n], ex = b[0] - a[0], ey = b[1] - a[1], t = lim(((x - a[0]) * ex + (y - a[1]) * ey) / (ex * ex + ey * ey || 1)), h = Math.hypot(x - a[0] - ex * t, y - a[1] - ey * t);
      if (k < n - 1 && h < d) { d = h; s = L[k] + (L[k + 1] - L[k]) * t; }
      if (a[2] && h < crin) { crin = h; sc = L[k] + (L[k + 1] - L[k]) * t; }
      if (a[1] > y !== b[1] > y && x < ex * (y - a[1]) / ey + a[0]) dentro = !dentro;
    }
    if (!dentro) { g = [-d * 0.62, 1, 0]; memo.set(cl, g); return g; }
    // Grosor del bloque: ancho en el pecho, fino en el hocico
    let T = 0.232 - 0.062 * suave(0.4, 0.75, y) - 0.03 * suave(0.75, 1.05, y) - 0.052 * suave(0.1, 0.33, x) * suave(0.6, 0.72, y) - 0.035 * suave(1.1, 1.24, y), h = 0;
    T += 0.024 * suave(0.125, 0.07, Math.hypot(x - 0.12, (y - 0.865) * 0.92));                         // quijada
    T += 0.013 * gau(x, y, 0.235, 0.985, 0.05);                                                        // arco del ojo
    h += 0.022 * gau(x, y, 0.262, 0.9, 0.05);                                                          // mejilla hundida
    const o = Math.hypot(x - 0.2, y - 0.985); h += 0.021 * suave(0.056, 0.03, o) - 0.03 * suave(0.032, 0.004, o);   // ojo
    h += 0.022 * gau(x, y, 0.352, 0.862, 0.02);                                                        // ollar
    const bo = Math.hypot(lim(x, 0.225, 0.3) - x, 0.787 - (0.3 - lim(x, 0.225, 0.3)) * -0.06 - y); h += 0.016 * suave(0.02, 0.002, bo);   // boca
    h += 0.03 * gau(x, y, 0.107, 1.185, 0.024);                                                        // oreja
    const an = 0.135 - 0.03 * suave(0.6, 1.1, y);                                                      // crin tallada en mechones
    if (crin < an + 0.02) { const e = suave(an, an - 0.022, crin), f = (sc * 11.5 + crin * 4.4) % 1, w = 0.5 + 0.5 * Math.cos(f * TAU); T += 0.014 * e; h += e * 0.03 * w * w; }
    h += 0.01 * suave(0.024, 0.002, Math.abs(crin - an));
    const Rb = 0.125, u = lim(d / Rb), p = 1 - (1 - u) * (1 - u);
    const f = Math.max(T * Math.sqrt(p) * 0.3, T * Math.sqrt(p) - h * suave(0, 0.05, d));
    g = [f * f, 1 - lim(h * 22, 0, 0.62), y > 1.13 ? suave(1.13, 1.17, y) : 0]; memo.set(cl, g); return g;
  };
  const e = 1e-4;
  red(m, (x, y) => {
    const g = relieve(x, y); if (g[0] <= 0) return (z) => g[0] - e - z * z;
    return (z) => { const f = g[0] - z * z; return g[2] ? Math.min(f, (Math.abs(z) - 0.024 * g[2] * suave(1.275, 1.2, y)) * 0.12) : f; };
  }, [-0.3, 0.3, -0.27, 0.42, 1.29, 0.27], [0.02, 0.0162, 0.0125][nivel], (x, y, z) => relieve(x, y)[1] * (0.72 + 0.28 * suave(0.33, 0.45, y)));
  return m;
}

export const ALTO = { p: 0.906, r: 1.02, n: 1.262, b: 1.3, q: 1.53, k: 1.84 };
export const PIE = { p: 0.29, r: 0.35, n: 0.35, b: 0.33, q: 0.37, k: 0.39 };
/** Radio y altura del punto donde la pieza tumbada vuelve a tocar la mesa. */
export const APOYO = { p: [0.146, 0.76], r: [0.243, 0.98], n: [0.2, 1.0], b: [0.16, 1.03], q: [0.217, 1.35], k: [0.215, 1.5] };

/** nivel 0..2: del móvil modesto al escritorio. */
export function hazPiezas(nivel = 2) {
  const N = [26, 36, 48][nivel];
  return Object.fromEntries(Object.entries({ p: peon(N), r: torre(N), n: caballo(N, nivel), b: alfil(N, nivel), q: dama(N), k: rey(N) }).map(([k, m]) => [k, m.geometria(true)]));
}
export { Malla, Perfil, torno };
