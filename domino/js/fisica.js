// Cajas rígidas en 3D: vuelco, rozamiento y apoyo de una en otra. No sabe nada de fichas, de campanas ni de la pantalla.
// Cómo funciona, en ../README.md, «La física».
const { abs, sqrt, min, max, floor, PI } = Math;
export const PASO = 1 / 240;
const ITER = 7, RELAJA = 2, HOLGURA = .004, CELDA = 6, CORRE = .02, FRENA = 3, LENTA = 8, SUEÑO = .25, BOTA = 6;
// Contacto blando (como Box2D v3): corrige lo que se hunde sin devolver energía
const W = 2 * PI * 60, A1 = 2 * 8 + PASO * W, A2 = PASO * W * A1, BLANDO = { tasa: W / A1, masa: A2 / (1 + A2), suelta: 1 / (1 + A2) };

let serie = 1;
export class Caja {
  // Medidas enteras: ancho (x), alto (y), grueso (z). densidad 0: no se mueve nunca
  constructor({ ancho, alto, grueso, x = 0, y = 0, z = 0, giro = 0, densidad = 1, roce = .5, bota = 0, dato = null }) {
    this.id = serie++; this.hx = ancho / 2; this.hy = alto / 2; this.hz = grueso / 2; this.radio = sqrt(this.hx ** 2 + this.hy ** 2 + this.hz ** 2); this.roce = roce; this.bota = bota; this.dato = dato;
    const m = densidad * ancho * alto * grueso; this.fija = !m; this.im = m ? 1 / m : 0; const k = m / 12;
    this.ix = m ? 1 / (k * (alto * alto + grueso * grueso)) : 0; this.iy = m ? 1 / (k * (ancho * ancho + grueso * grueso)) : 0; this.iz = m ? 1 / (k * (ancho * ancho + alto * alto)) : 0;
    this.R = new Float64Array(9); this.I = new Float64Array(6); this.duerme = true; this.quieta = 0; this.pares = []; this.marca = 0; this.celdas = null; this.c0 = this.c1 = this.d0 = this.d1 = 0; this.coloca(x, y, z, giro);
  }
  // De pie sobre y (la base), mirando hacia giro
  coloca(x, y, z, giro) { this.x = this.ax = x; this.y = this.ay = y + this.hy; this.z = this.az = z; this.qx = this.qz = this.bx = this.bz = 0; this.qy = this.by = Math.fround(Math.sin(giro / 2)); this.qw = this.bw = Math.fround(Math.cos(giro / 2)); /* redondeados: cada navegador calcula el seno a su manera y un dibujo compartido caería distinto */ this.vx = this.vy = this.vz = this.wx = this.wy = this.wz = 0; this.gira(); this.ancla(); }
  ancla() { this.ex = this.x; this.ey = this.y; this.ez = this.z; this.fx = this.qx; this.fy = this.qy; this.fz = this.qz; this.fw = this.qw; }
  corrida() { return abs(this.x - this.ex) + abs(this.y - this.ey) + abs(this.z - this.ez) + 2 * this.radio * sqrt(max(0, 1 - (this.qx * this.fx + this.qy * this.fy + this.qz * this.fz + this.qw * this.fw) ** 2)); }
  gira() {
    const { qx: x, qy: y, qz: z, qw: w, R, I, ix, iy, iz } = this;
    R[0] = 1 - 2 * (y * y + z * z); R[1] = 2 * (x * y - w * z); R[2] = 2 * (x * z + w * y); R[3] = 2 * (x * y + w * z); R[4] = 1 - 2 * (x * x + z * z); R[5] = 2 * (y * z - w * x); R[6] = 2 * (x * z - w * y); R[7] = 2 * (y * z + w * x); R[8] = 1 - 2 * (x * x + y * y);
    I[0] = R[0] * R[0] * ix + R[1] * R[1] * iy + R[2] * R[2] * iz; I[1] = R[0] * R[3] * ix + R[1] * R[4] * iy + R[2] * R[5] * iz; I[2] = R[0] * R[6] * ix + R[1] * R[7] * iy + R[2] * R[8] * iz; I[3] = R[3] * R[3] * ix + R[4] * R[4] * iy + R[5] * R[5] * iz; I[4] = R[3] * R[6] * ix + R[4] * R[7] * iy + R[5] * R[8] * iz; I[5] = R[6] * R[6] * ix + R[7] * R[7] * iy + R[8] * R[8] * iz;
    this.lx = abs(R[0]) * this.hx + abs(R[1]) * this.hy + abs(R[2]) * this.hz; this.ly = abs(R[3]) * this.hx + abs(R[4]) * this.hy + abs(R[5]) * this.hz; this.lz = abs(R[6]) * this.hx + abs(R[7]) * this.hy + abs(R[8]) * this.hz;
  }
  get rapidez() { return sqrt(this.vx ** 2 + this.vy ** 2 + this.vz ** 2) + sqrt(this.wx ** 2 + this.wy ** 2 + this.wz ** 2) * this.radio; }
  get derecha() { return this.R[4]; } // 1, de pie; 0, tumbada
  golpea(px, py, pz, jx, jy, jz) { const { im, I } = this, tx = py * jz - pz * jy, ty = pz * jx - px * jz, tz = px * jy - py * jx; this.vx += jx * im; this.vy += jy * im; this.vz += jz * im; this.wx += I[0] * tx + I[1] * ty + I[2] * tz; this.wy += I[1] * tx + I[3] * ty + I[4] * tz; this.wz += I[2] * tx + I[4] * ty + I[5] * tz; }
}

// ---------- caja contra caja: ejes separadores y recorte de la cara ----------
const M = { n: 0, nx: 0, ny: 0, nz: 0, s: -1e9, p: Array.from({ length: 16 }, () => ({ x: 0, y: 0, z: 0, s: 0 })) }; // la normal va de a hacia b
const C = new Float64Array(9), Q = new Float64Array(9); let P1 = Array.from({ length: 16 }, () => [0, 0, 0]), P2 = Array.from({ length: 16 }, () => [0, 0, 0]);
export function choque(a, b, margen) {
  const A = a.R, B = b.R, dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z, ha = [a.hx, a.hy, a.hz], hb = [b.hx, b.hy, b.hz]; M.n = 0;
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) { const v = A[i] * B[j] + A[3 + i] * B[3 + j] + A[6 + i] * B[6 + j]; C[i * 3 + j] = v; Q[i * 3 + j] = abs(v) + 1e-9; }
  const t0 = dx * A[0] + dy * A[3] + dz * A[6], t1 = dx * A[1] + dy * A[4] + dz * A[7], t2 = dx * A[2] + dy * A[5] + dz * A[8], t = [t0, t1, t2]; let cara = -1e9, k = 0;
  for (let i = 0; i < 3; i++) { const s = abs(t[i]) - ha[i] - hb[0] * Q[i * 3] - hb[1] * Q[i * 3 + 1] - hb[2] * Q[i * 3 + 2]; if (s > margen) return 0; if (s > cara) { cara = s; k = i; } }
  for (let j = 0; j < 3; j++) { const s = abs(dx * B[j] + dy * B[3 + j] + dz * B[6 + j]) - hb[j] - ha[0] * Q[j] - ha[1] * Q[3 + j] - ha[2] * Q[6 + j]; if (s > margen) return 0; if (s > cara + 1e-4) { cara = s; k = 3 + j; } }
  let canto = -1e9, ei = 0, ej = 0;
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) { const c = C[i * 3 + j], l = sqrt(1 - c * c); if (!(l > .05)) continue; const i1 = (i + 1) % 3, i2 = (i + 2) % 3, j1 = (j + 1) % 3, j2 = (j + 2) % 3;
    const s = (abs(t[i2] * C[i1 * 3 + j] - t[i1] * C[i2 * 3 + j]) - ha[i1] * Q[i2 * 3 + j] - ha[i2] * Q[i1 * 3 + j] - hb[j1] * Q[i * 3 + j2] - hb[j2] * Q[i * 3 + j1]) / l; if (s > margen) return 0; if (s > canto) { canto = s; ei = i; ej = j; } }
  if (canto > cara * .95 + .01) { // canto contra canto: un solo punto
    let nx = A[3 + ei] * B[6 + ej] - A[6 + ei] * B[3 + ej], ny = A[6 + ei] * B[ej] - A[ei] * B[6 + ej], nz = A[ei] * B[3 + ej] - A[3 + ei] * B[ej]; const l = 1 / sqrt(nx * nx + ny * ny + nz * nz) * (nx * dx + ny * dy + nz * dz < 0 ? -1 : 1); nx *= l; ny *= l; nz *= l;
    let ax = a.x, ay = a.y, az = a.z, bx = b.x, by = b.y, bz = b.z; for (let i = 0; i < 3; i++) { if (i != ei) { const s = (A[i] * nx + A[3 + i] * ny + A[6 + i] * nz > 0 ? 1 : -1) * ha[i]; ax += A[i] * s; ay += A[3 + i] * s; az += A[6 + i] * s; } if (i != ej) { const s = (B[i] * nx + B[3 + i] * ny + B[6 + i] * nz > 0 ? -1 : 1) * hb[i]; bx += B[i] * s; by += B[3 + i] * s; bz += B[6 + i] * s; } }
    const ux = A[ei], uy = A[3 + ei], uz = A[6 + ei], vx = B[ej], vy = B[3 + ej], vz = B[6 + ej], rx = ax - bx, ry = ay - by, rz = az - bz, c = ux * vx + uy * vy + uz * vz, d = ux * rx + uy * ry + uz * rz, e = vx * rx + vy * ry + vz * rz, q = 1 / (1 - c * c), s = (c * e - d) * q, w = (e - c * d) * q;
    M.nx = nx; M.ny = ny; M.nz = nz; M.s = canto; M.n = 1; const p = M.p[0]; p.x = (ax + ux * s + bx + vx * w) / 2; p.y = (ay + uy * s + by + vy * w) / 2; p.z = (az + uz * s + bz + vz * w) / 2; p.s = canto; return 1;
  }
  // cara contra lo que sea: la cara más enfrentada de la otra, recortada por los lados de esta
  const deB = k > 2, r = deB ? b : a, o = deB ? a : b, RR = r.R, O = o.R, hr = deB ? hb : ha, ho = deB ? ha : hb; k %= 3; const sg = (deB ? -1 : 1) * (dx * RR[k] + dy * RR[3 + k] + dz * RR[6 + k]) < 0 ? -1 : 1, nx = RR[k] * sg, ny = RR[3 + k] * sg, nz = RR[6 + k] * sg;
  let m = 0, mv = 0; for (let i = 0; i < 3; i++) { const v = O[i] * nx + O[3 + i] * ny + O[6 + i] * nz; if (abs(v) > abs(mv)) { mv = v; m = i; } } const so = mv > 0 ? -1 : 1, m1 = (m + 1) % 3, m2 = (m + 2) % 3, k1 = (k + 1) % 3, k2 = (k + 2) % 3; let n = 4;
  for (let q = 0; q < 4; q++) { const s1 = (q == 0 || q == 3 ? 1 : -1) * ho[m1], s2 = (q < 2 ? 1 : -1) * ho[m2], X = o.x + O[m] * so * ho[m] + O[m1] * s1 + O[m2] * s2 - r.x, Y = o.y + O[3 + m] * so * ho[m] + O[3 + m1] * s1 + O[3 + m2] * s2 - r.y, Z = o.z + O[6 + m] * so * ho[m] + O[6 + m1] * s1 + O[6 + m2] * s2 - r.z, p = P1[q]; p[0] = X * RR[k1] + Y * RR[3 + k1] + Z * RR[6 + k1]; p[1] = X * RR[k2] + Y * RR[3 + k2] + Z * RR[6 + k2]; p[2] = X * nx + Y * ny + Z * nz - hr[k]; }
  for (let e = 0; e < 4 && n; e++) { const c = e >> 1, s = e & 1 ? -1 : 1, h = hr[c ? k2 : k1]; let g = 0; for (let i = 0; i < n; i++) { const p = P1[i], q = P1[(i + 1) % n], u = p[c] * s - h, v = q[c] * s - h; if (u <= 0) { const w = P2[g++]; w[0] = p[0]; w[1] = p[1]; w[2] = p[2]; } if (u < 0 && v > 0 || u > 0 && v < 0) { const f = u / (u - v), w = P2[g++]; w[0] = p[0] + (q[0] - p[0]) * f; w[1] = p[1] + (q[1] - p[1]) * f; w[2] = p[2] + (q[2] - p[2]) * f; } } const x = P1; P1 = P2; P2 = x; n = g; }
  let g = 0; for (let i = 0; i < n; i++) if (P1[i][2] <= margen) { const x = P1[g]; P1[g++] = P1[i]; P1[i] = x; } n = g; if (!n) return 0;
  if (n > 4) { // bastan cuatro: la más hundida y las que más abarcan
    const saca = (i, f) => { let j = i, mejor = -1e9; for (let q = i; q < n; q++) { const v = f(P1[q]); if (v > mejor) { mejor = v; j = q; } } const x = P1[i]; P1[i] = P1[j]; P1[j] = x; }; saca(0, p => -p[2]); const p0 = P1[0]; saca(1, p => (p[0] - p0[0]) ** 2 + (p[1] - p0[1]) ** 2); const p1 = P1[1], area = p => (p1[0] - p0[0]) * (p[1] - p0[1]) - (p1[1] - p0[1]) * (p[0] - p0[0]); saca(2, area); saca(3, p => -area(p)); n = 4; }
  const f = deB ? -1 : 1; M.nx = nx * f; M.ny = ny * f; M.nz = nz * f; M.s = cara; M.n = n;
  for (let i = 0; i < n; i++) { const p = P1[i], w = M.p[i], h = hr[k] + p[2] / 2; w.x = r.x + RR[k1] * p[0] + RR[k2] * p[1] + nx * h; w.y = r.y + RR[3 + k1] * p[0] + RR[3 + k2] * p[1] + ny * h; w.z = r.z + RR[6 + k1] * p[0] + RR[6 + k2] * p[1] + nz * h; w.s = p[2]; }
  return n;
}
/** Cuánto se meten dos cajas una en otra (0, si no se tocan) */
export const hundido = (a, b) => choque(a, b, 0) ? max(0, -M.s) : 0;

const masa = (a, b, ax, ay, az, bx, by, bz, x, y, z) => { // lo que cuesta mover ese punto en esa dirección
  let k = a.im + b.im; for (const [c, rx, ry, rz] of [[a, ax, ay, az], [b, bx, by, bz]]) { if (!c.im) continue; const I = c.I, u = ry * z - rz * y, v = rz * x - rx * z, w = rx * y - ry * x; k += u * (I[0] * u + I[1] * v + I[2] * w) + v * (I[1] * u + I[3] * v + I[4] * w) + w * (I[2] * u + I[4] * v + I[5] * w); } return k > 0 ? 1 / k : 0; };

export class Mundo {
  constructor({ g = 981 } = {}) { this.g = g; this.cajas = []; this.fijas = []; this.despiertas = []; this.rejilla = new Map; this.activos = []; this.golpes = []; this.sello = 0; this.vez = 0; this.t = 0; this.congela = false; }
  // ---------- quién está y dónde ----------
  pon(c) { if (c.fija) { this.fijas.push(c); return c; } this.cajas.push(c); this.situa(c); return c; }
  quita(c) { const l = c.fija ? this.fijas : this.cajas, i = l.indexOf(c); if (i < 0) return; l.splice(i, 1); for (const p of [...c.pares]) { const o = p.a == c ? p.b : p.a; this.rompe(p); if (!o.fija) this.despierta(o); } if (!c.fija) { this.saca(c); const d = this.despiertas.indexOf(c); if (d >= 0) this.despiertas.splice(d, 1); c.duerme = true; } }
  situa(c) { const a = floor((c.x - c.lx) / CELDA), b = floor((c.x + c.lx) / CELDA), d = floor((c.z - c.lz) / CELDA), e = floor((c.z + c.lz) / CELDA); if (c.celdas && a == c.c0 && b == c.c1 && d == c.d0 && e == c.d1) return; this.saca(c); c.c0 = a; c.c1 = b; c.d0 = d; c.d1 = e; c.celdas = []; for (let i = a; i <= b; i++) for (let j = d; j <= e; j++) { const k = i * 8192 + j; let l = this.rejilla.get(k); if (!l) this.rejilla.set(k, l = []); l.push(c); c.celdas.push(l); } }
  saca(c) { if (c.celdas) for (const l of c.celdas) { const i = l.indexOf(c); l[i] = l[l.length - 1]; l.pop(); } c.celdas = null; }
  // ---------- dormir y despertar ----------
  despierta(c, por = null) { if (c.fija || !c.duerme) return; c.duerme = false; c.quieta = 0; c.ancla(); this.despiertas.push(c); c.ax = c.x; c.ay = c.y; c.az = c.z; c.bx = c.qx; c.by = c.qy; c.bz = c.qz; c.bw = c.qw; this.alDespertar?.(c, por); }
  duerme(c) { c.duerme = true; c.vx = c.vy = c.vz = c.wx = c.wy = c.wz = 0; c.ax = c.x; c.ay = c.y; c.az = c.z; c.bx = c.qx; c.by = c.qy; c.bz = c.qz; c.bw = c.qw; }
  empuja(c, dx, dz, v) { this.despierta(c); const h = c.hy * .8, m = 1 / c.im; c.golpea(c.R[1] * h, c.R[4] * h, c.R[7] * h, dx * v * m, 0, dz * v * m); }
  // ---------- pares que se tocan ----------
  rompe(p) { for (const c of [p.a, p.b]) { const i = c.pares.indexOf(p); if (i >= 0) c.pares.splice(i, 1); } }
  toca(a, b) {
    if (a.id > b.id) { const x = a; a = b; b = x; } const n = choque(a, b, .03 + (a.rapidez + b.rapidez) * PASO * 1.2); let p = null; const l = a.fija ? b.pares : a.pares; for (const q of l) if (q.a == a && q.b == b) { p = q; break; } if (p?.vez == this.vez) return;
    if (!n) { if (p) this.rompe(p); return; } if (!p) { p = { a, b, nx: 0, ny: 0, nz: 0, tx: 0, ty: 0, tz: 0, sx: 0, sy: 0, sz: 0, p: [], tocado: false, carga: 0, vez: 0, roce: sqrt(a.roce * b.roce), bota: a.bota * b.bota }; a.pares.push(p); b.pares.push(p); } const viejos = p.p, lejos = (min(a.radio, b.radio) * .12) ** 2, giro = p.nx * M.nx + p.ny * M.ny + p.nz * M.nz > .9; p.nx = M.nx; p.ny = M.ny; p.nz = M.nz; p.p = []; p.carga = 0; for (const w of viejos) p.carga += w.j;
    for (let i = 0; i < n; i++) { const m = M.p[i], q = { ax: m.x - a.x, ay: m.y - a.y, az: m.z - a.z, bx: m.x - b.x, by: m.y - b.y, bz: m.z - b.z, x: m.x, y: m.y, z: m.z, s: m.s, j: 0, u: 0, v: 0, fx: 0, fy: 0, fz: 0, e: 0, vez: 0, mn: 0, mu: 0, mv: 0 }; if (giro) { let mejor = lejos, o = null; for (const w of viejos) { if (w.vez) continue; const d = (w.x - m.x) ** 2 + (w.y - m.y) ** 2 + (w.z - m.z) ** 2; if (d < mejor) { mejor = d; o = w; } } if (o) { o.vez = 1; /* cada impulso se hereda una vez: repetido, daría energía */ q.j = o.j; q.fx = p.tx * o.u + p.sx * o.v; q.fy = p.ty * o.u + p.sy * o.v; q.fz = p.tz * o.u + p.sz * o.v; } } p.p.push(q); }
    if (!p.tocado) { // el primer golpe suena y despierta, un instante antes de tocarse: si no, rebotaría en algo que aún cuenta como fijo
      const A = a.duerme ? NADA : a, B = b.duerme ? NADA : b; let g = null, v = 0; p.A = A; p.B = B; for (const q of p.p) { const w = -acerca(p, q); if (q.s - w * PASO < .012 && (!g || w > v)) { g = q; v = w; } }
      if (g) { p.tocado = true; if (v > 1) this.golpes.push({ a, b, v, x: g.x, y: g.y, z: g.z }); if (a.duerme) this.despierta(a, b); if (b.duerme) this.despierta(b, a); } }
    p.vez = this.vez; this.activos.push(p);
  }
  paso() {
    const D = this.despiertas, h = PASO, g = this.g; this.t += h; if (!D.length) return;
    // quien se mueve despierta a lo que apoya en él o lo sostiene
    for (let i = 0; i < D.length; i++) { const c = D[i]; if (c.corrida() > min(.15, CORRE * c.radio)) { c.ancla(); c.quieta = 0; for (const p of c.pares) { const o = p.a == c ? p.b : p.a; if (o.duerme && !o.fija && p.tocado) this.despierta(o, c); } } }
    this.activos.length = 0; this.vez++;
    for (let i = 0; i < D.length; i++) { const c = D[i]; c.ax = c.x; c.ay = c.y; c.az = c.z; c.bx = c.qx; c.by = c.qy; c.bz = c.qz; c.bw = c.qw; c.vy -= g * h; const f = 1 - (c.rapidez < LENTA ? FRENA : .25) * h; c.vx *= f; c.vy *= f; c.vz *= f; c.wx *= f; c.wy *= f; c.wz *= f; this.situa(c); }
    for (let i = 0; i < D.length; i++) { const c = D[i], s = ++this.sello, m = .05 + c.rapidez * h * 1.3, rx = c.lx + m, ry = c.ly + m, rz = c.lz + m; c.marca = s;
      for (const p of [...c.pares]) { const o = p.a == c ? p.b : p.a; if (o.fija ? abs(o.x - c.x) > o.lx + rx || abs(o.y - c.y) > o.ly + ry || abs(o.z - c.z) > o.lz + rz : abs(o.x - c.x) > o.lx + rx + 1 || abs(o.y - c.y) > o.ly + ry + 1 || abs(o.z - c.z) > o.lz + rz + 1) this.rompe(p); }
      for (const o of this.fijas) if (abs(o.x - c.x) < o.lx + rx && abs(o.y - c.y) < o.ly + ry && abs(o.z - c.z) < o.lz + rz) this.toca(c, o);
      for (const l of c.celdas) for (let q = 0; q < l.length; q++) { const o = l[q]; if (o.marca == s) continue; o.marca = s; if (!o.duerme && o.id < c.id) continue; const e = o.duerme ? 0 : o.rapidez * h * 1.3; if (abs(o.x - c.x) < o.lx + rx + e && abs(o.y - c.y) < o.ly + ry + e && abs(o.z - c.z) < o.lz + rz + e) this.toca(c, o); } }
    // lo que duerme cuenta como fijo mientras duerma
    const K = this.activos; for (const p of K) { const { a, b, nx, ny, nz } = p, ma = a.im, mb = b.im; p.da = a.fija || a.duerme; p.db = b.fija || b.duerme; const A = p.da ? NADA : a, B = p.db ? NADA : b; p.A = A; p.B = B; if (abs(nx) > .7) { const l = 1 / sqrt(nx * nx + ny * ny); p.tx = -ny * l; p.ty = nx * l; p.tz = 0; } else { const l = 1 / sqrt(ny * ny + nz * nz); p.tx = 0; p.ty = -nz * l; p.tz = ny * l; } p.sx = ny * p.tz - nz * p.ty; p.sy = nz * p.tx - nx * p.tz; p.sz = nx * p.ty - ny * p.tx;
      for (const q of p.p) { q.u = q.fx * p.tx + q.fy * p.ty + q.fz * p.tz; q.v = q.fx * p.sx + q.fy * p.sy + q.fz * p.sz; q.e = 0; if (p.bota && !p.carga) { const w = acerca(p, q); if (w < -BOTA && q.s < -w * h) q.e = p.bota * w; } q.mn = masa(A, B, q.ax, q.ay, q.az, q.bx, q.by, q.bz, nx, ny, nz); q.mu = masa(A, B, q.ax, q.ay, q.az, q.bx, q.by, q.bz, p.tx, p.ty, p.tz); q.mv = masa(A, B, q.ax, q.ay, q.az, q.bx, q.by, q.bz, p.sx, p.sy, p.sz); aplica(p, q, q.j, q.u, q.v); } }
    for (let i = 0; i < ITER; i++) this.resuelve(K, true);
    for (const c of D) { c.x += c.vx * h; c.y += c.vy * h; c.z += c.vz * h; const { qx, qy, qz, qw } = c, x = c.wx * h / 2, y = c.wy * h / 2, z = c.wz * h / 2; let X = qx + x * qw + y * qz - z * qy, Y = qy + y * qw + z * qx - x * qz, Z = qz + z * qw + x * qy - y * qx, U = qw - x * qx - y * qy - z * qz; const l = 1 / sqrt(X * X + Y * Y + Z * Z + U * U); c.qx = X * l; c.qy = Y * l; c.qz = Z * l; c.qw = U * l; }
    for (let i = 0; i < RELAJA; i++) this.resuelve(K, false);
    let n = 0; for (const c of D) { c.gira(); c.quieta += h; if (c.quieta > SUEÑO) this.duerme(c); else D[n++] = c; } D.length = n;
  }
  resuelve(K, hunde) {
    for (const p of K) { const { A, B, nx, ny, nz, tx, ty, tz, sx, sy, sz, roce } = p; for (const q of p.p) { // primero el roce, luego el apoyo: así manda no hundirse
      let X = B.vx + B.wy * q.bz - B.wz * q.by - A.vx - A.wy * q.az + A.wz * q.ay, Y = B.vy + B.wz * q.bx - B.wx * q.bz - A.vy - A.wz * q.ax + A.wx * q.az, Z = B.vz + B.wx * q.by - B.wy * q.bx - A.vz - A.wx * q.ay + A.wy * q.ax; const u0 = q.u, v0 = q.v, tope = roce * q.j; let u = u0 - q.mu * (X * tx + Y * ty + Z * tz), v = v0 - q.mv * (X * sx + Y * sy + Z * sz); const l = sqrt(u * u + v * v); if (l > tope) { const f = tope / l; u *= f; v *= f; } q.u = u; q.v = v; aplica(p, q, 0, u - u0, v - v0); }
      for (const q of p.p) { const X = B.vx + B.wy * q.bz - B.wz * q.by - A.vx - A.wy * q.az + A.wz * q.ay, Y = B.vy + B.wz * q.bx - B.wx * q.bz - A.vy - A.wz * q.ax + A.wx * q.az, Z = B.vz + B.wx * q.by - B.wy * q.bx - A.vz - A.wx * q.ay + A.wy * q.ax, vn = X * nx + Y * ny + Z * nz; let dv = 0, m = 1, s = 0; if (q.e) dv = q.e; /* el primer golpe rebota: sin eso, una ficha no tumba a otra vez y media mayor */ else if (q.s > 0) dv = q.s / PASO; else if (hunde) { dv = max(BLANDO.tasa * min(0, q.s + HOLGURA), -60); m = BLANDO.masa; s = BLANDO.suelta; } const j = max(0, q.j - q.mn * m * (vn + dv) - s * q.j), d = j - q.j; q.j = j; aplica(p, q, d, 0, 0); } }
  }
}
const acerca = ({ A, B, nx, ny, nz }, q) => (B.vx + B.wy * q.bz - B.wz * q.by - A.vx - A.wy * q.az + A.wz * q.ay) * nx + (B.vy + B.wz * q.bx - B.wx * q.bz - A.vy - A.wz * q.ax + A.wx * q.az) * ny + (B.vz + B.wx * q.by - B.wy * q.bx - A.vz - A.wx * q.ay + A.wy * q.ax) * nz; // a qué velocidad se acercan (negativa) o se separan
const NADA = { im: 0, I: new Float64Array(6), vx: 0, vy: 0, vz: 0, wx: 0, wy: 0, wz: 0 };
function aplica(p, q, j, u, v) { const x = p.nx * j + p.tx * u + p.sx * v, y = p.ny * j + p.ty * u + p.sy * v, z = p.nz * j + p.tz * u + p.sz * v, { A, B } = p;
  if (A.im) { const I = A.I, a = q.ay * z - q.az * y, b = q.az * x - q.ax * z, c = q.ax * y - q.ay * x; A.vx -= x * A.im; A.vy -= y * A.im; A.vz -= z * A.im; A.wx -= I[0] * a + I[1] * b + I[2] * c; A.wy -= I[1] * a + I[3] * b + I[4] * c; A.wz -= I[2] * a + I[4] * b + I[5] * c; }
  if (B.im) { const I = B.I, a = q.by * z - q.bz * y, b = q.bz * x - q.bx * z, c = q.bx * y - q.by * x; B.vx += x * B.im; B.vy += y * B.im; B.vz += z * B.im; B.wx += I[0] * a + I[1] * b + I[2] * c; B.wy += I[1] * a + I[3] * b + I[4] * c; B.wz += I[2] * a + I[4] * b + I[5] * c; } }
