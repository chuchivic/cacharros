// Los sólidos: vajilla, cubiertos, tarta y gato. Cuerpos rígidos con impulsos, al mismo paso que la tela (600 por segundo).
// Cada cuerpo lleva dos cosas: puntos en su superficie y su campo de distancias. Los puntos de uno chocan con el campo del otro.
// Casi todo es de torno, así que el campo es un corte (radio, altura) y basta una tabla pequeña.
const { sqrt, abs, min, max, hypot, cos, sin, PI, floor } = Math;

// ---------- formas ----------
// perfil: polígono [r, y] cerrado por el eje; anillos: [r, y] de los puntos que tocan
export function torno({ solido, perfil = solido, anillos, masa, carga }) {
  let R = 0, y0 = 9, y1 = -9; for (const [r, y] of solido) { R = max(R, r); y0 = min(y0, y); y1 = max(y1, y); }
  const suma = [0, 0, 0, 0], e = .0008; // masa, momento, inercia en y, inercia en x (respecto a y = 0)
  let V = 0; for (let y = y0 + e / 2; y < y1; y += e) for (let r = e / 2; r < R; r += e) if (dentro(perfil, r, y)) { const m = r; V += m; suma[1] += m * y; suma[2] += m * r * r; suma[3] += m * (r * r / 2 + y * y); }
  for (let i = 1; i < 4; i++) suma[i] *= masa / V; suma[0] = masa;
  if (carga) { const { m, r, y, h } = carga; suma[0] += m; suma[1] += m * y; suma[2] += m * r * r / 2; suma[3] += m * (r * r / 4 + h * h / 12 + y * y); } // el líquido
  const M = suma[0], cy = suma[1] / M, Iy = suma[2], Ix = suma[3] - M * cy * cy;
  const S = solido.map(([r, y]) => [r, y - cy]), vox = .002, mg = .008, nr = Math.ceil((R + mg) / vox) + 2, ny = Math.ceil((y1 - y0 + 2 * mg) / vox) + 2, oy = y0 - cy - mg, d = new Float32Array(nr * ny);
  for (let j = 0; j < ny; j++) for (let i = 0; i < nr; i++) d[j * nr + i] = lejos(S, i * vox, oy + j * vox);
  const pts = [], an = []; for (const [r, y] of anillos) { const n = r < .004 ? 1 : r < .025 ? 8 : 14; an.push([r, y - cy]); for (let k = 0; k < n; k++) { const a = (k + .5 * (an.length & 1)) / n * 2 * PI; pts.push(r * cos(a), y - cy, r * sin(a)); } }
  let radio = 0; for (const [r, y] of S) radio = max(radio, hypot(r, y));
  return { tipo: 'torno', pie: an.reduce((m, [r, y]) => y < y0 - cy + .005 ? max(m, r) : m, 0), masa: M, I: [Ix, Iy, Ix], cy, pts, anillos: an, radio, campo: { d, nr, ny, vox, oy }, R, y0: y0 - cy, y1: y1 - cy };
}
// caja de cantos romos: cubiertos y trozos. puntos: cuántos a lo largo
export function caja({ x, y, z, canto = .0015, masa, largo = 8, lisa = false }) {
  const pts = []; for (let i = 0; i < largo; i++) { const Z = -z + 2 * z * i / (largo - 1); for (const X of [-x, x]) for (const Y of lisa ? [0] : [-y, y]) pts.push(X, Y, Z); }
  return { tipo: 'caja', masa, I: [masa / 3 * (y * y + z * z), masa / 3 * (x * x + z * z), masa / 3 * (x * x + y * y)], cy: 0, pts, anillos: [], radio: hypot(x, y, z), m: [x, y, z], canto, y0: -y, y1: y };
}
function dentro(P, r, y) { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const a = P[i], b = P[j]; if ((a[1] > y) != (b[1] > y) && r < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; }
function lejos(P, r, y) { // el eje no es superficie
  let m = 9; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const a = P[j], b = P[i]; if (a[0] < 1e-6 && b[0] < 1e-6) continue; const ux = b[0] - a[0], uy = b[1] - a[1], t = max(0, min(1, ((r - a[0]) * ux + (y - a[1]) * uy) / (ux * ux + uy * uy + 1e-12))); m = min(m, hypot(r - a[0] - ux * t, y - a[1] - uy * t)); }
  return dentro(P, max(r, 1e-5), y) ? -m : m;
}

// distancia de un punto (en el sistema del cuerpo) a su superficie y hacia dónde crece; se deja en S
export const S = { d: 0, x: 0, y: 0, z: 0 };
export function mira(f, x, y, z) {
  if (f.tipo == 'torno') {
    const { d, nr, ny, vox, oy } = f.campo, r = sqrt(x * x + z * z), a = r / vox, b = (y - oy) / vox; if (a > nr - 1.01 || b < 0 || b > ny - 1.01) return S.d = 9;
    const i = a | 0, j = b | 0, u = a - i, v = b - j, q = j * nr + i, d0 = d[q], d1 = d[q + 1], d2 = d[q + nr], d3 = d[q + nr + 1];
    let gr = (d1 - d0) * (1 - v) + (d3 - d2) * v, gy = (d2 - d0) * (1 - u) + (d3 - d1) * u; const g = sqrt(gr * gr + gy * gy); if (g < .15 * vox) return S.d = 9; /* en la arista de en medio no hay hacia dónde */ const l = 1 / g; gr *= l; gy *= l; const ir = r > 1e-6 ? 1 / r : 0;
    S.x = gr * x * ir; S.y = gy; S.z = gr * z * ir; return S.d = (d0 * (1 - u) + d1 * u) * (1 - v) + (d2 * (1 - u) + d3 * u) * v;
  }
  const m = f.m, c = f.canto, qx = abs(x) - m[0] + c, qy = abs(y) - m[1] + c, qz = abs(z) - m[2] + c; if (qx > .02 || qy > .02 || qz > .02) return S.d = 9; return redonda(x, y, z, qx, qy, qz, c);
}
function redonda(x, y, z, qx, qy, qz, c) {
  S.x = S.y = S.z = 0; const o = max(qx, qy, qz);
  if (o <= 0) { if (o == qy) S.y = y < 0 ? -1 : 1; else if (o == qx) S.x = x < 0 ? -1 : 1; else S.z = z < 0 ? -1 : 1; return S.d = o - c; }
  const a = max(qx, 0), b = max(qy, 0), e = max(qz, 0), l = sqrt(a * a + b * b + e * e); S.x = (x < 0 ? -a : a) / l; S.y = (y < 0 ? -b : b) / l; S.z = (z < 0 ? -e : e) / l; return S.d = l - c;
}

export const MESA = { x: .43, z: .29, y: .74, g: .036, canto: .012 };
export const BATIDERO = .92; // el listón de las candilejas: nada rueda más acá
export const FONDO = -1.36;    // el telón
export function miraMesa(x, y, z) { const { x: a, z: b, y: Y, g, canto: c } = MESA, yy = y - Y + g / 2, qx = abs(x) - a + c, qy = abs(yy) - g / 2 + c, qz = abs(z) - b + c; if (qx > .03 || qy > .03 || qz > .03) return S.d = 9; return redonda(x, yy, z, qx, qy, qz, c); }

// ---------- el mundo ----------
const TOPE = 900, NP = 128;
const nuevoC = () => ({ a: null, b: null, ax: 0, ay: 0, az: 0, bx: 0, by: 0, bz: 0, nx: 0, ny: 0, nz: 0, ux: 0, uy: 0, uz: 0, wx: 0, wy: 0, wz: 0, pen: 0, mu: 0, sx: 0, sy: 0, sz: 0, mn: 0, mu1: 0, mu2: 0, ln: 0, l1: 0, l2: 0, vb: 0, id: 0, cubre: 0, px: 0, pz: 0 });

export class Mundo {
  constructor() { this.cuerpos = []; this.trozos = []; this.C = Array.from({ length: TOPE }, nuevoC); this.n = 0; this.memo = new Map(); this.mantel = null; this.golpes = []; this.serie = 0; this.reloj = 0; this.vela = false; /* vela: con el mantel en marcha no se duerme nadie */ }
  pon(forma, p, { yaw = 0, mu = .4, muTela = .3, bota = .15, dato = null, quieto = false, trozo = false } = {}) {
    const c = { id: this.serie++, f: forma, p: [p[0], p[1], p[2]], q: [0, sin(yaw / 2), 0, cos(yaw / 2)], v: [0, 0, 0], w: [0, 0, 0], im: 1 / forma.masa, ii: forma.I.map(i => 1 / i), M: new Float64Array(9), J: new Float64Array(6), W: new Float32Array(forma.pts.length), mu, muTela, bota, dato, quieto, trozo, sueno: 0, toca: 0 };
    this.gira(c); (trozo ? this.trozos : this.cuerpos).push(c); return c;
  }
  quita(c) { for (const l of [this.cuerpos, this.trozos]) { const i = l.indexOf(c); if (i >= 0) l.splice(i, 1); } }
  gira(c) { // matriz de giro, inercia inversa en el mundo y puntos girados
    const [x, y, z, w] = c.q, M = c.M, J = c.J, [a, b, e] = c.ii;
    M[0] = 1 - 2 * (y * y + z * z); M[1] = 2 * (x * y - z * w); M[2] = 2 * (x * z + y * w); M[3] = 2 * (x * y + z * w); M[4] = 1 - 2 * (x * x + z * z); M[5] = 2 * (y * z - x * w); M[6] = 2 * (x * z - y * w); M[7] = 2 * (y * z + x * w); M[8] = 1 - 2 * (x * x + y * y);
    J[0] = a * M[0] * M[0] + b * M[1] * M[1] + e * M[2] * M[2]; J[1] = a * M[0] * M[3] + b * M[1] * M[4] + e * M[2] * M[5]; J[2] = a * M[0] * M[6] + b * M[1] * M[7] + e * M[2] * M[8]; J[3] = a * M[3] * M[3] + b * M[4] * M[4] + e * M[5] * M[5]; J[4] = a * M[3] * M[6] + b * M[4] * M[7] + e * M[5] * M[8]; J[5] = a * M[6] * M[6] + b * M[7] * M[7] + e * M[8] * M[8];
    const P = c.f.pts, W = c.W; for (let i = 0; i < P.length; i += 3) { const X = P[i], Y = P[i + 1], Z = P[i + 2]; W[i] = M[0] * X + M[1] * Y + M[2] * Z; W[i + 1] = M[3] * X + M[4] * Y + M[5] * Z; W[i + 2] = M[6] * X + M[7] * Y + M[8] * Z; }
  }
  impulso(c, rx, ry, rz, jx, jy, jz) { if (c.quieto) return; const J = c.J, k = c.im, v = c.v, w = c.w, tx = ry * jz - rz * jy, ty = rz * jx - rx * jz, tz = rx * jy - ry * jx; v[0] += jx * k; v[1] += jy * k; v[2] += jz * k; w[0] += J[0] * tx + J[1] * ty + J[2] * tz; w[1] += J[1] * tx + J[3] * ty + J[4] * tz; w[2] += J[2] * tx + J[4] * ty + J[5] * tz; c.sueno = min(c.sueno, 60); }
  inercia(c, rx, ry, rz, nx, ny, nz) { if (!c || c.quieto) return 0; const J = c.J, tx = ry * nz - rz * ny, ty = rz * nx - rx * nz, tz = rx * ny - ry * nx; return c.im + tx * (J[0] * tx + J[1] * ty + J[2] * tz) + ty * (J[1] * tx + J[3] * ty + J[4] * tz) + tz * (J[2] * tx + J[4] * ty + J[5] * tz); }

  contacto(a, b, id, X, Y, Z, nx, ny, nz, d, cubre) {
    if (this.n >= TOPE) return; const c = this.C[this.n++]; c.a = a; c.b = b; c.id = id; c.ax = X - a.p[0]; c.ay = Y - a.p[1]; c.az = Z - a.p[2]; if (b) { c.bx = X - b.p[0]; c.by = Y - b.p[1]; c.bz = Z - b.p[2]; }
    c.nx = nx; c.ny = ny; c.nz = nz; c.pen = -d; c.cubre = 0; c.sx = c.sy = c.sz = 0; c.mu = b ? sqrt(a.mu * b.mu) * .8 : a.mu;
    if (cubre) { c.cubre = cubre.c; c.sx = cubre.x; c.sz = cubre.z; c.sy = 0; c.mu = a.muTela * cubre.c + a.mu * (1 - cubre.c); c.px = X; c.pz = Z; }
    // dos direcciones a lo largo de la superficie
    if (abs(nx) > .7) { const l = 1 / hypot(nx, ny); c.ux = -ny * l; c.uy = nx * l; c.uz = 0; } else { const l = 1 / hypot(ny, nz); c.ux = 0; c.uy = -nz * l; c.uz = ny * l; }
    c.wx = ny * c.uz - nz * c.uy; c.wy = nz * c.ux - nx * c.uz; c.wz = nx * c.uy - ny * c.ux;
    c.mn = 1 / (this.inercia(a, c.ax, c.ay, c.az, nx, ny, nz) + this.inercia(b, c.bx, c.by, c.bz, nx, ny, nz)); c.mu1 = 1 / (this.inercia(a, c.ax, c.ay, c.az, c.ux, c.uy, c.uz) + this.inercia(b, c.bx, c.by, c.bz, c.ux, c.uy, c.uz)); c.mu2 = 1 / (this.inercia(a, c.ax, c.ay, c.az, c.wx, c.wy, c.wz) + this.inercia(b, c.bx, c.by, c.bz, c.wx, c.wy, c.wz));
    const vn = this.rel(c, nx, ny, nz), bota = b ? (a.bota + b.bota) / 2 : a.bota; c.vb = vn < -.25 ? -vn * bota : 0; const m = this.memo.get(id); if (m && m.t == this.reloj - 1) { c.ln = m.n; c.l1 = m.u; c.l2 = m.w; } else c.ln = c.l1 = c.l2 = 0;
    if (vn < -.12 && !m) this.golpes.push({ a, b, v: -vn, p: [X, Y, Z], suelo: !b && Y < .1 });
    if (vn < -.5) { a.choque = max(a.choque || 0, -vn); if (b) b.choque = max(b.choque || 0, -vn * .8); }
  }
  rel(c, nx, ny, nz) { const a = c.a, v = a.v, w = a.w; let x = v[0] + w[1] * c.az - w[2] * c.ay - c.sx, y = v[1] + w[2] * c.ax - w[0] * c.az - c.sy, z = v[2] + w[0] * c.ay - w[1] * c.ax - c.sz; const b = c.b; if (b) { const V = b.v, W = b.w; x -= V[0] + W[1] * c.bz - W[2] * c.by; y -= V[1] + W[2] * c.bx - W[0] * c.bz; z -= V[2] + W[0] * c.by - W[1] * c.bx; } return x * nx + y * ny + z * nz; }
  da(c, l, x, y, z) { this.impulsoC(c.a, c.ax, c.ay, c.az, x * l, y * l, z * l); if (c.b) this.impulsoC(c.b, c.bx, c.by, c.bz, -x * l, -y * l, -z * l); }
  impulsoC(c, rx, ry, rz, jx, jy, jz) { if (c.quieto) return; const J = c.J, k = c.im, v = c.v, w = c.w, tx = ry * jz - rz * jy, ty = rz * jx - rx * jz, tz = rx * jy - ry * jx; v[0] += jx * k; v[1] += jy * k; v[2] += jz * k; w[0] += J[0] * tx + J[1] * ty + J[2] * tz; w[1] += J[1] * tx + J[3] * ty + J[4] * tz; w[2] += J[2] * tx + J[4] * ty + J[5] * tz; }

  // un punto contra la mesa, el suelo y las candilejas
  entorno(a, k, X, Y, Z) {
    const M = this.mantel, base = a.id * 65536;
    if (Y < MESA.y + .012 && miraMesa(X, Y, Z) < .008) { const nx = S.x, ny = S.y, nz = S.z, d = S.d; let q = null, g = 0; if (M && ny > .5) { q = M.cubre(X, Z); if (q) g = M.grosor * q.c; } if (d < g) this.contacto(a, null, base + k, X, Y, Z, nx, ny, nz, d - g, q); }
    if (Y < 0) this.contacto(a, null, base + 256 + k, X, Y, Z, 0, 1, 0, Y, null);
    if (Z < FONDO) this.contacto(a, null, base + 768 + k, X, Y, Z, 0, 0, 1, Z - FONDO, null);
    if (Z > BATIDERO && Y < .2) this.contacto(a, null, base + 512 + k, X, Y, Z, 0, 0, -1, BATIDERO - Z, null);
  }
  busca() {
    this.n = 0; const L = this.cuerpos;
    for (const l of [L, this.trozos]) for (const a of l) {
      if (a.quieto || a.sueno > 200) continue; const W = a.W, p = a.p, f = a.f, r = f.radio; if (p[1] - r > MESA.y + .01 || p[1] - r > .01 && p[1] + r < MESA.y - MESA.g - .01 && p[2] + r < BATIDERO && p[2] - r > FONDO) continue;
      for (let i = 0, k = 0; i < W.length; i += 3, k++) this.entorno(a, k, p[0] + W[i], p[1] + W[i + 1], p[2] + W[i + 2]);
      const ex = a.M[1], ey = a.M[4], ez = a.M[7], h = sqrt(ex * ex + ez * ez); // el punto más bajo de cada anillo: así rueda redondo
      if (h > .004) for (let i = 0; i < f.anillos.length; i++) { const [R, y] = f.anillos[i]; if (R < .004) continue; const s = ey / h * R; this.entorno(a, 200 + i, p[0] + ex * y + ex * s, p[1] + ey * y - h * R, p[2] + ez * y + ez * s); }
    }
    for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) {
      const a = L[i], b = L[j]; if (a.quieto && b.quieto || a.sueno > 200 && b.sueno > 200) continue; const dx = a.p[0] - b.p[0], dy = a.p[1] - b.p[1], dz = a.p[2] - b.p[2], R = a.f.radio + b.f.radio + .004; if (dx * dx + dy * dy + dz * dz > R * R) continue;
      this.par(a, b); this.par(b, a);
    }
  }
  par(a, b) { // los puntos de a contra el campo de b
    const W = a.W, M = b.M, f = b.f, ox = a.p[0] - b.p[0], oy = a.p[1] - b.p[1], oz = a.p[2] - b.p[2], base = a.id * 65536 + 1280 + b.id % 200 * 256, r2 = f.radio * f.radio;
    for (let i = 0, k = 0; i < W.length; i += 3, k++) { const X = ox + W[i], Y = oy + W[i + 1], Z = oz + W[i + 2]; if (X * X + Y * Y + Z * Z > r2) continue; const d = mira(f, M[0] * X + M[3] * Y + M[6] * Z, M[1] * X + M[4] * Y + M[7] * Z, M[2] * X + M[5] * Y + M[8] * Z); if (d > 0) continue;
      const nx = M[0] * S.x + M[1] * S.y + M[2] * S.z, ny = M[3] * S.x + M[4] * S.y + M[5] * S.z, nz = M[6] * S.x + M[7] * S.y + M[8] * S.z; this.contacto(a, b, base + k, X + b.p[0], Y + b.p[1], Z + b.p[2], nx, ny, nz, d, null); }
  }
  paso(h) {
    this.reloj++; const G = -9.8 * h, todos = this.todos ??= []; todos.length = 0; for (const c of this.cuerpos) if (!c.quieto) todos.push(c); for (const c of this.trozos) todos.push(c);
    this.busca();
    for (const c of todos) if (c.sueno <= 200) c.v[1] += G;
    const { C, n } = this; for (let i = 0; i < n; i++) { const c = C[i]; if (c.ln) { this.da(c, c.ln, c.nx, c.ny, c.nz); this.da(c, c.l1, c.ux, c.uy, c.uz); this.da(c, c.l2, c.wx, c.wy, c.wz); } }
    for (let it = 0; it < 6; it++) for (let q = 0; q < n; q++) {
      const c = C[it & 1 ? n - 1 - q : q], sesgo = max(c.vb, min(.6, .12 * max(0, c.pen - .0002) / h)); let l = (sesgo - this.rel(c, c.nx, c.ny, c.nz)) * c.mn, v = max(0, c.ln + l); l = v - c.ln; c.ln = v; if (l) this.da(c, l, c.nx, c.ny, c.nz);
      const t = c.mu * c.ln; let a = c.l1 - this.rel(c, c.ux, c.uy, c.uz) * c.mu1, b = c.l2 - this.rel(c, c.wx, c.wy, c.wz) * c.mu2; const m = sqrt(a * a + b * b); if (m > t) { const k = t / (m + 1e-15); a *= k; b *= k; } const e = a - c.l1, f = b - c.l2; c.l1 = a; c.l2 = b; if (e) this.da(c, e, c.ux, c.uy, c.uz); if (f) this.da(c, f, c.wx, c.wy, c.wz);
    }
    for (const c of todos) c.toca = max(0, c.toca - 1);
    for (let i = 0; i < n; i++) { const c = C[i]; let m = this.memo.get(c.id); if (!m) this.memo.set(c.id, m = { n: 0, u: 0, w: 0, t: 0 }); m.n = c.ln * .95; m.u = c.l1 * .95; m.w = c.l2 * .95; m.t = this.reloj; c.a.toca = 30; if (c.b) c.b.toca = 30; if (c.cubre && this.mantel) this.mantel.arrastra(c.px, c.pz, -(c.l1 * c.ux + c.l2 * c.wx), -(c.l1 * c.uz + c.l2 * c.wz), c.ln); }
    if (this.memo.size > 4000) for (const [k, m] of this.memo) if (m.t < this.reloj - 2) this.memo.delete(k);
    for (const c of todos) this.mueve(c, h);
  }
  mueve(c, h) {
    const { v, w, p, q } = c; const E = v[0] * v[0] + v[1] * v[1] + v[2] * v[2] + .003 * (w[0] * w[0] + w[1] * w[1] + w[2] * w[2]);
    if (E < 1.5e-5 && c.toca && !this.vela) { if (++c.sueno > 200) { v[0] = v[1] = v[2] = w[0] = w[1] = w[2] = 0; return; } } else c.sueno = 0;
    const roza = c.toca ? 1 - .5 * h : 1; for (let i = 0; i < 3; i++) { v[i] *= 1 - .05 * h; w[i] *= roza; p[i] += v[i] * h; }
    // giro: se conserva el momento, no la velocidad; por eso una copa ladeada baila en redondo
    const M = c.M, I = c.f.I, a = M[0] * w[0] + M[3] * w[1] + M[6] * w[2], b = M[1] * w[0] + M[4] * w[1] + M[7] * w[2], e = M[2] * w[0] + M[5] * w[1] + M[8] * w[2], La = a * I[0], Lb = b * I[1], Le = e * I[2], X = M[0] * La + M[1] * Lb + M[2] * Le, Y = M[3] * La + M[4] * Lb + M[5] * Le, Z = M[6] * La + M[7] * Lb + M[8] * Le;
    const [x, y, z, W] = q, k = h / 2; q[0] += k * (w[0] * W + w[1] * z - w[2] * y); q[1] += k * (w[1] * W + w[2] * x - w[0] * z); q[2] += k * (w[2] * W + w[0] * y - w[1] * x); q[3] += k * (-w[0] * x - w[1] * y - w[2] * z); const l = 1 / hypot(...q); for (let i = 0; i < 4; i++) q[i] *= l;
    this.gira(c); const J = c.J; w[0] = J[0] * X + J[1] * Y + J[2] * Z; w[1] = J[1] * X + J[3] * Y + J[4] * Z; w[2] = J[2] * X + J[4] * Y + J[5] * Z; const g = hypot(w[0], w[1], w[2]); if (g > 60) for (let i = 0; i < 3; i++) w[i] *= 60 / g;
  }
  despierta() { for (const c of this.cuerpos) c.sueno = 0; }
}
export const derecho = c => c.M[4]; // 1 si está de pie
