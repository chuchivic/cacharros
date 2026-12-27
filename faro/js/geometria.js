// Constructor de mallas sin dependencias: lo usan el navegador y el horneado de luz (Node), que necesita los mismos vértices
// en el mismo orden. Todo en metros. Nada de Math.random(): el azar sale de una semilla.

export function azar(semilla) { // mulberry32
  let a = semilla >>> 0;
  return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const hash3 = (x, y, z) => { let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(z, 1440662683)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
export function ruido3(x, y, z) {
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), s = (t) => t * t * (3 - 2 * t), u = s(x - i), v = s(y - j), w = s(z - k), m = (a, b, t) => a + (b - a) * t;
  const c = (a, b, d) => hash3(i + a, j + b, k + d);
  return m(m(m(c(0, 0, 0), c(1, 0, 0), u), m(c(0, 1, 0), c(1, 1, 0), u), v), m(m(c(0, 0, 1), c(1, 0, 1), u), m(c(0, 1, 1), c(1, 1, 1), u), v), w);
}
export const fbm3 = (x, y, z, n = 4) => { let a = 0.5, s = 0, t = 0; for (let i = 0; i < n; i++) { s += a * ruido3(x, y, z); t += a; a *= 0.5; x = x * 2.03 + 7.1; y = y * 2.03 + 3.7; z = z * 2.03 + 1.9; } return s / t; };

// Capas de la textura en matriz (el orden es el de texturas.js) y metros que ocupa cada una antes de repetirse
export const CAPA = { TABLAS: 0, MADERA: 1, PINTURA: 2, CAL: 3, HIERRO: 4, LATON: 5, LANA: 6, PAPEL: 7, LOZA: 8 };
export const TESELA = [2, 0.6, 1, 2, 0.5, 0.4, 0.25, 0.5, 0.5];

export const v3 = {
  sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], add: (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], por: (a, k) => [a[0] * k, a[1] * k, a[2] * k],
  dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cruz: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  norm: (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }, mix: (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t],
};
const lin = (c) => Math.pow(c, 2.2);
export const hex = (h) => [lin((h >> 16 & 255) / 255), lin((h >> 8 & 255) / 255), lin((h & 255) / 255)];

export class Malla {
  constructor(nombre, semilla = 1) {
    this.nombre = nombre; this.p = []; this.n = []; this.t = []; this.uv = []; this.c = []; this.i = [];
    this.pila = [[1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0]]; this.capa = 0; this.tinte = [1, 1, 1]; this.rnd = azar(semilla); this.du = 0; this.dv = 0;
  }
  get vertices() { return this.p.length / 3; }
  /** Material de lo que se dibuje a continuación: capa y tinte (multiplica a la textura, en lineal, 0..2). */
  mat(capa, tinte = [1, 1, 1]) { this.capa = capa; this.tinte = typeof tinte === 'number' ? hex(tinte) : tinte; return this; }
  /** Dibuja dentro de un sistema girado (radianes, orden Y·X·Z) y desplazado. */
  en(x, y, z, fn, ry = 0, rx = 0, rz = 0) {
    const cy = Math.cos(ry), sy = Math.sin(ry), cx = Math.cos(rx), sx = Math.sin(rx), cz = Math.cos(rz), sz = Math.sin(rz);
    // columnas de Ry·Rx·Rz
    const r = [cy * cz + sy * sx * sz, cx * sz, -sy * cz + cy * sx * sz, -cy * sz + sy * sx * cz, cx * cz, sy * sz + cy * sx * cz, sy * cx, -sx, cy * cx];
    const a = this.pila[this.pila.length - 1], col = (q) => [a[0] * q[0] + a[3] * q[1] + a[6] * q[2], a[1] * q[0] + a[4] * q[1] + a[7] * q[2], a[2] * q[0] + a[5] * q[1] + a[8] * q[2]];
    const c0 = col(r.slice(0, 3)), c1 = col(r.slice(3, 6)), c2 = col(r.slice(6, 9)), o = col([x, y, z]);
    this.pila.push([...c0, ...c1, ...c2, o[0] + a[9], o[1] + a[10], o[2] + a[11]]); fn(this); this.pila.pop(); return this;
  }
  /** Cada objeto toma un trozo distinto de la textura. */
  otro() { this.du = this.rnd(); this.dv = this.rnd(); return this; }
  dir(v) { const a = this.pila[this.pila.length - 1]; return [a[0] * v[0] + a[3] * v[1] + a[6] * v[2], a[1] * v[0] + a[4] * v[1] + a[7] * v[2], a[2] * v[0] + a[5] * v[1] + a[8] * v[2]]; }
  /** u, v en metros. t: dirección en la que crece u; s: signo del bitangente. */
  v(p, n, t, s, u, v, brillo = 1) {
    const a = this.pila[this.pila.length - 1], q = this.dir(p), nn = v3.norm(this.dir(n)), tt = v3.norm(this.dir(t)), k = TESELA[this.capa];
    this.p.push(q[0] + a[9], q[1] + a[10], q[2] + a[11]); this.n.push(...nn); this.t.push(...tt, s); this.uv.push(u / k + this.du, v / k + this.dv);
    this.c.push(this.tinte[0] * brillo, this.tinte[1] * brillo, this.tinte[2] * brillo, this.capa); return this.p.length / 3 - 1;
  }
  /** Triángulo orientado hacia donde miran sus normales. */
  tri(a, b, c) {
    const P = (i) => [this.p[i * 3], this.p[i * 3 + 1], this.p[i * 3 + 2]], N = (i) => [this.n[i * 3], this.n[i * 3 + 1], this.n[i * 3 + 2]];
    const pa = P(a), g = v3.cruz(v3.sub(P(b), pa), v3.sub(P(c), pa)); if (v3.dot(g, g) < 1e-16) return;
    if (v3.dot(g, v3.add(v3.add(N(a), N(b)), N(c))) >= 0) this.i.push(a, b, c); else this.i.push(a, c, b);
  }
  cuad(a, b, c, d) { this.tri(a, b, c); this.tri(a, c, d); }

  /** Caja con cantos matados. La veta (eje v de la textura) sigue el lado más largo. seg: lado máximo de las celdas, para la luz por vértice. */
  caja(cx, cy, cz, sx, sy, sz, { b = 0.004, seg = 0.14, veta = null, sin = '' } = {}) {
    this.otro();
    const S = [sx, sy, sz], C = [cx, cy, cz], e = Math.min(b, sx / 2.5, sy / 2.5, sz / 2.5), h = S.map((s) => s / 2), g = h.map((s) => s - e), num = S.map((s) => Math.max(1, Math.min(40, Math.ceil(s / seg))));
    const L = veta ?? S.indexOf(Math.max(...S)), NOM = ['x', 'y', 'z'], caras = {}, brillo = 0.86 + 0.28 * this.rnd();
    for (let a = 0; a < 3; a++) for (const s of [1, -1]) {
      if (sin.includes((s > 0 ? '+' : '-') + NOM[a])) continue; // caras que nadie ve
      const p = (a + 1) % 3, q = (a + 2) % 3, V = L === p ? p : L === q ? q : (S[p] > S[q] ? p : q), U = V === p ? q : p;
      const n = [0, 0, 0], t = [0, 0, 0], bt = [0, 0, 0]; n[a] = s; t[U] = 1; bt[V] = 1; const sg = v3.dot(v3.cruz(n, t), bt) > 0 ? 1 : -1, ids = [];
      for (let j = 0; j <= num[q]; j++) for (let i = 0; i <= num[p]; i++) {
        const o = [0, 0, 0]; o[a] = s * h[a]; o[p] = -g[p] + 2 * g[p] * i / num[p]; o[q] = -g[q] + 2 * g[q] * j / num[q];
        ids.push(this.v(v3.add(C, o), n, t, sg, C[U] + o[U] + a * 0.37, C[V] + o[V] + s * 0.21, brillo));
      }
      const at = (i, j) => ids[j * (num[p] + 1) + i]; caras[a + ',' + s] = { p, q, at };
      for (let j = 0; j < num[q]; j++) for (let i = 0; i < num[p]; i++) this.cuad(at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1));
    }
    const borde = (a, s, lado, sl, eje, k) => { const f = caras[a + ',' + s], fin = sl > 0 ? num[lado] : 0; return f.p === lado ? f.at(fin, k) : f.at(k, fin); };
    for (const [a, c] of [[0, 1], [1, 2], [2, 0]]) { const eje = 3 - a - c; for (const s of [1, -1]) for (const r of [1, -1]) if (caras[a + ',' + s] && caras[c + ',' + r])
      for (let k = 0; k < num[eje]; k++) this.cuad(borde(a, s, c, r, eje, k), borde(a, s, c, r, eje, k + 1), borde(c, r, a, s, eje, k + 1), borde(c, r, a, s, eje, k)); }
    if (!sin) for (const x of [1, -1]) for (const y of [1, -1]) for (const z of [1, -1]) {
      const esq = (a, s, o) => { const f = caras[a + ',' + s]; return f.at(o[f.p] > 0 ? num[f.p] : 0, o[f.q] > 0 ? num[f.q] : 0); }, o = [x, y, z];
      this.tri(esq(0, x, o), esq(1, y, o), esq(2, z, o));
    }
    return this;
  }

  /** Superficie de revolución alrededor de Y. perfil: [[radio, altura], ...] de abajo arriba por fuera; las aristas de más de 35° quedan vivas. */
  torno(perfil, { seg = 24, dentro = false, arco = 2 * Math.PI } = {}) {
    this.otro();
    const N = perfil.length, nor = []; // normal de cada tramo
    for (let i = 0; i < N - 1; i++) { const dr = perfil[i + 1][0] - perfil[i][0], dy = perfil[i + 1][1] - perfil[i][1], l = Math.hypot(dr, dy) || 1; nor.push([dy / l, -dr / l]); }
    const rm = Math.max(...perfil.map((q) => q[0])), sg = dentro ? -1 : 1; let largo = 0;
    for (let i = 0; i < N - 1; i++) {
      const suave = (a, b) => (a && b && a[0] * b[0] + a[1] * b[1] > 0.82 ? [a[0] + b[0], a[1] + b[1]] : a), n0 = suave(nor[i], nor[i - 1]), n1 = suave(nor[i], nor[i + 1]);
      const l = Math.hypot(perfil[i + 1][0] - perfil[i][0], perfil[i + 1][1] - perfil[i][1]), f = [[], []];
      [[perfil[i], n0, largo], [perfil[i + 1], n1, largo + l]].forEach(([q, n, w], k) => { for (let j = 0; j <= seg; j++) { const a = arco * j / seg, c = Math.cos(a), s = Math.sin(a); f[k].push(this.v([q[0] * c, q[1], q[0] * s], [n[0] * c * sg, n[1] * sg, n[0] * s * sg], [-s, 0, c], -sg, a * rm, w)); } });
      for (let j = 0; j < seg; j++) this.cuad(f[0][j], f[0][j + 1], f[1][j + 1], f[1][j]);
      largo += l;
    }
    return this;
  }

  /** Tubo por una lista de puntos. */
  tubo(pts, r, { seg = 10, tapas = true } = {}) {
    this.otro();
    const N = pts.length, tan = pts.map((_, i) => v3.norm(v3.sub(pts[Math.min(N - 1, i + 1)], pts[Math.max(0, i - 1)])));
    let u = v3.norm(v3.cruz(tan[0], Math.abs(tan[0][1]) < 0.9 ? [0, 1, 0] : [1, 0, 0])), largo = 0; const R = typeof r === 'function' ? r : () => r, an = [];
    for (let i = 0; i < N; i++) {
      u = v3.norm(v3.sub(u, v3.por(tan[i], v3.dot(u, tan[i])))); const w = v3.cruz(tan[i], u), ra = R(i / (N - 1)); if (i) largo += Math.hypot(...v3.sub(pts[i], pts[i - 1]));
      an.push([]); for (let j = 0; j <= seg; j++) { const a = 2 * Math.PI * j / seg, n = v3.add(v3.por(u, Math.cos(a)), v3.por(w, Math.sin(a))), t = v3.add(v3.por(u, -Math.sin(a)), v3.por(w, Math.cos(a))); an[i].push(this.v(v3.add(pts[i], v3.por(n, ra)), n, t, 1, a * ra, largo)); }
    }
    for (let i = 0; i < N - 1; i++) for (let j = 0; j < seg; j++) this.cuad(an[i][j], an[i][j + 1], an[i + 1][j + 1], an[i + 1][j]);
    if (tapas) for (const [k, s] of [[0, -1], [N - 1, 1]]) { const n = v3.por(tan[k], s), c = this.v(pts[k], n, u, 1, 0, 0), w = v3.cruz(tan[k], u), b = []; for (let j = 0; j < seg; j++) { const a = 2 * Math.PI * j / seg; b.push(this.v(v3.add(pts[k], v3.add(v3.por(u, Math.cos(a) * R(k / (N - 1))), v3.por(w, Math.sin(a) * R(k / (N - 1))))), n, u, 1, Math.cos(a) * R(0), Math.sin(a) * R(0))); } for (let j = 0; j < seg; j++) this.tri(c, b[j], b[(j + 1) % seg]); }
    return this;
  }
  barra(a, b, r, op) { return this.tubo([a, b], r, op); }

  /** Superficie paramétrica: fn(u, v) → [x, y, z], u y v en 0..1. Normales por diferencias. */
  tela(nu, nv, fn, { inv = false, ancho = 1, alto = 1, brillo = null } = {}) {
    this.otro(); const ids = [], e = 1e-3;
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
      const u = i / nu, v = j / nv, der = (q) => [v3.sub(fn(u + e, q), fn(u - e, q)), v3.sub(fn(u, q + e), fn(u, q - e))]; let [tu, tv] = der(v), n = v3.cruz(tu, tv); if (!(Math.hypot(...tu) >= 1e-7 && Math.hypot(...n) >= 1e-13)) { [tu, tv] = der(v + (0.5 - v) * 0.04); n = v3.cruz(tu, tv); } /* donde se cierra en un punto no hay tangente: vale la de al lado */ n = v3.norm(n); if (inv) n = v3.por(n, -1);
      ids.push(this.v(fn(u, v), n, v3.norm(tu), inv ? -1 : 1, u * ancho, v * alto, brillo ? brillo(u, v) : 1));
    }
    const at = (i, j) => ids[j * (nu + 1) + i]; for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) this.cuad(at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1));
    return this;
  }

  /** Paño plano o + U·u + V·v con huecos rectangulares [u0, v0, u1, v1]; la normal es U × V. capaDe(u, v) puede cambiar el material por celda. */
  pano(o, U, V, lu, lv, { seg = 0.09, huecos = [], cortes = [], celda = null, quita = null } = {}) {
    const lineas = (l, x) => { const m = [0, l, ...x.filter((q) => q > 0 && q < l)].sort((a, b) => a - b).filter((q, i, w) => !i || q - w[i - 1] > 1e-6), r = [0]; for (let i = 1; i < m.length; i++) { const n = Math.max(1, Math.round((m[i] - m[i - 1]) / seg)); for (let k = 1; k <= n; k++) r.push(m[i - 1] + (m[i] - m[i - 1]) * k / n); } return r; };
    const us = lineas(lu, huecos.flatMap((h) => [h[0], h[2]])), vs = lineas(lv, [...huecos.flatMap((h) => [h[1], h[3]]), ...cortes]), n = v3.norm(v3.cruz(U, V)), ids = new Map(); this.otro();
    for (let j = 0; j < vs.length - 1; j++) for (let i = 0; i < us.length - 1; i++) {
      const cu = (us[i] + us[i + 1]) / 2, cv = (vs[j] + vs[j + 1]) / 2; if (huecos.some((h) => cu > h[0] && cu < h[2] && cv > h[1] && cv < h[3]) || quita?.(cu, cv)) continue;
      const m = celda ? celda(cu, cv) : 0; if (celda) this.mat(m[0], m[1]);
      const at = (a, b) => { const k = a + ',' + b + ',' + this.capa; if (!ids.has(k)) ids.set(k, this.v(v3.add(o, v3.add(v3.por(U, us[a]), v3.por(V, vs[b]))), n, U, 1, us[a], vs[b])); return ids.get(k); };
      this.cuad(at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1));
    }
    return this;
  }

  /** Rueda dentada en el plano XY, centrada, con eje Z. */
  rueda(r, dientes, grosor, radios = 5, rb = 0.018) {
    const h = grosor / 2, ri = r * 0.8, paso = 2 * Math.PI / dientes; this.otro();
    const anillo = []; for (let d = 0; d < dientes; d++) for (const [f, k] of [[0, 0.93], [0.3, 0.93], [0.42, 1.05], [0.72, 1.05]]) anillo.push([(d + f) * paso, r * k]);
    for (const s of [1, -1]) { const a = [], b = []; for (let j = 0; j <= anillo.length; j++) { const [g, q] = anillo[j % anillo.length], w = j === anillo.length ? 2 * Math.PI : g; for (const [l, z] of [[a, ri], [b, q]]) l.push(this.v([Math.cos(w) * z, Math.sin(w) * z, s * h], [0, 0, s], [1, 0, 0], s, Math.cos(w) * z, Math.sin(w) * z)); } for (let j = 0; j < anillo.length; j++) this.cuad(a[j], b[j], b[j + 1], a[j + 1]); }
    for (let j = 0; j < anillo.length; j++) { const [g0, q0] = anillo[j], [g1, q1] = anillo[(j + 1) % anillo.length], p0 = [Math.cos(g0) * q0, Math.sin(g0) * q0], p1 = [Math.cos(g1) * q1, Math.sin(g1) * q1], n = v3.norm([p1[1] - p0[1], p0[0] - p1[0], 0]); this.cuad(...[[p0, -h], [p1, -h], [p1, h], [p0, h]].map(([p, z]) => this.v([p[0], p[1], z], n, [0, 0, 1], 1, z, j * 0.01))); }
    { const m = 36, f = [[], []]; for (let j = 0; j <= m; j++) { const a = 2 * Math.PI * j / m, c = Math.cos(a), s = Math.sin(a); [-h, h].forEach((z, k) => f[k].push(this.v([c * ri, s * ri, z], [-c, -s, 0], [0, 0, 1], 1, z, a * ri))); } for (let j = 0; j < m; j++) this.cuad(f[0][j], f[0][j + 1], f[1][j + 1], f[1][j]); }
    for (let k = 0; k < radios; k++) { const a = 2 * Math.PI * k / radios; this.en(0, 0, 0, (m) => m.caja((ri + rb) / 2, 0, 0, ri - rb + 0.012, r * 0.09, grosor * 0.7, { b: 0.002 }), 0, 0, a); }
    this.en(0, 0, 0, (m) => m.torno([[0, -h * 1.8], [rb, -h * 1.8], [rb, h * 1.8], [0, h * 1.8]], { seg: 14 }), 0, Math.PI / 2);
    return this;
  }

  /** Matrices compactas para la tarjeta gráfica. */
  datos() {
    const N = this.vertices, pos = new Float32Array(this.p), uv = new Float32Array(this.uv), nor = new Int8Array(N * 4), tan = new Int8Array(N * 4), col = new Uint8Array(N * 4), q = (x) => Math.max(-127, Math.min(127, Math.round(x * 127)));
    for (let i = 0; i < N; i++) { for (let k = 0; k < 3; k++) { nor[i * 4 + k] = q(this.n[i * 3 + k]); tan[i * 4 + k] = q(this.t[i * 4 + k]); col[i * 4 + k] = Math.max(0, Math.min(255, Math.round(Math.sqrt(this.c[i * 4 + k] / 2) * 255))); } tan[i * 4 + 3] = this.t[i * 4 + 3] < 0 ? -127 : 127; col[i * 4 + 3] = this.c[i * 4 + 3]; }
    return { nombre: this.nombre, n: N, pos, uv, nor, tan, col, ind: new Uint32Array(this.i) };
  }
}
