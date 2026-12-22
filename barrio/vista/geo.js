// Constructor de geometría fundida: casi toda la maqueta es una sola malla.
import * as THREE from '../lib/three.module.min.js';
const lin = c => c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
export const LIN = c => [lin(c[0]), lin(c[1]), lin(c[2])];
// Materiales (los interpreta el sombreador)
export const M = { LISO: 0, REVOCO: 1, SILLAR: 2, PIZARRA: 3, LOSA: 4, ASFALTO: 5, HIERBA: 6, MADERA: 7, TEJA: 8, HOJA: 9, TIERRA: 10, FAROL: 11, VIDRIO: 12, ROCA: 13, ADOQUIN: 14, LUZ: 15, GRAVA: 16 };

export class Geo {
  constructor() { this.p = []; this.n = []; this.c = []; this.i = []; this.x = []; this.bid = -1; this.sala = -1; this.techo = 0; this.col = [1, 1, 1]; this.mat = 0; this.nv = 0; this.fy = null; }
  pinta(col, mat = 0) { this.col = LIN(col); this.mat = mat; return this; }
  v(x, y, z, nx, ny, nz) { this.p.push(x, y, z); this.n.push(nx, ny, nz); this.c.push(this.col[0], this.col[1], this.col[2]); this.i.push(this.mat, this.bid, this.sala, this.techo); return this.nv++; }
  tri(a, b, c) { const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2]; let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l; const i = this.v(...a, nx, ny, nz); this.v(...b, nx, ny, nz); this.v(...c, nx, ny, nz); this.x.push(i, i + 1, i + 2); }
  quad(a, b, c, d) { const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = d[0] - a[0], vy = d[1] - a[1], vz = d[2] - a[2]; let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l; const i = this.v(...a, nx, ny, nz); this.v(...b, nx, ny, nz); this.v(...c, nx, ny, nz); this.v(...d, nx, ny, nz); this.x.push(i, i + 1, i + 2, i, i + 2, i + 3); }
  // caja alineada; caras: cadena con las que se omiten (b=abajo, t=arriba, n,s,e,o)
  caja(x0, y0, z0, x1, y1, z1, sin = 'b') {
    if (!sin.includes('t')) this.quad([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]);
    if (!sin.includes('b')) this.quad([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]);
    if (!sin.includes('s')) this.quad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]);
    if (!sin.includes('n')) this.quad([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0]);
    if (!sin.includes('e')) this.quad([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]);
    if (!sin.includes('o')) this.quad([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]);
  }
  cajaC(cx, cy, cz, w, h, d, sin = '') { this.caja(cx - w / 2, cy - h / 2, cz - d / 2, cx + w / 2, cy + h / 2, cz + d / 2, sin); }
  // caja girada un ángulo a alrededor de Y, base en y
  cajaR(cx, y, cz, w, h, d, a) {
    const c = Math.cos(a), s = Math.sin(a), P = (u, yy, v) => [cx + u * c + v * s, yy, cz - u * s + v * c], W = w / 2, D = d / 2, y1 = y + h;
    this.quad(P(-W, y1, D), P(W, y1, D), P(W, y1, -D), P(-W, y1, -D)); this.quad(P(-W, y, D), P(W, y, D), P(W, y1, D), P(-W, y1, D)); this.quad(P(W, y, -D), P(-W, y, -D), P(-W, y1, -D), P(W, y1, -D)); this.quad(P(W, y, D), P(W, y, -D), P(W, y1, -D), P(W, y1, D)); this.quad(P(-W, y, -D), P(-W, y, D), P(-W, y1, D), P(-W, y1, -D));
  }
  // cilindro o tronco de cono, normales suaves
  cil(cx, y0, cz, r0, r1, h, n = 8, tapa = true, giro = 0) {
    const b = this.nv, k = (r0 - r1) / h, l = Math.hypot(1, k);
    for (let i = 0; i <= n; i++) { const a = i / n * Math.PI * 2 + giro, c = Math.cos(a), s = Math.sin(a); this.v(cx + c * r0, y0, cz + s * r0, c / l, k / l, s / l); this.v(cx + c * r1, y0 + h, cz + s * r1, c / l, k / l, s / l); }
    for (let i = 0; i < n; i++) { const q = b + i * 2; this.x.push(q, q + 1, q + 3, q, q + 3, q + 2); }
    if (tapa && r1 > 0.001) { const t = this.v(cx, y0 + h, cz, 0, 1, 0); for (let i = 0; i <= n; i++) { const a = i / n * Math.PI * 2 + giro; this.v(cx + Math.cos(a) * r1, y0 + h, cz + Math.sin(a) * r1, 0, 1, 0); } for (let i = 0; i < n; i++) this.x.push(t, t + 2 + i, t + 1 + i); }
  }
  // perfil girado: lista de [radio, altura]
  torno(cx, y0, cz, perfil, n = 12) {
    const b = this.nv, m = perfil.length;
    for (let i = 0; i <= n; i++) { const a = i / n * Math.PI * 2, c = Math.cos(a), s = Math.sin(a); for (let j = 0; j < m; j++) { const p = perfil[Math.max(0, j - 1)], q = perfil[Math.min(m - 1, j + 1)]; let nr = q[1] - p[1], ny = p[0] - q[0]; const l = Math.hypot(nr, ny) || 1; nr /= l; ny /= l; this.v(cx + c * perfil[j][0], y0 + perfil[j][1], cz + s * perfil[j][0], c * nr, ny, s * nr); } }
    for (let i = 0; i < n; i++) for (let j = 0; j < m - 1; j++) { const q = b + i * m + j; this.x.push(q, q + 1, q + m + 1, q, q + m + 1, q + m); }
  }
  esfera(cx, cy, cz, r, n = 8, ky = 1) { const p = [], m = Math.max(4, n >> 1); for (let j = 0; j <= m; j++) { const a = -Math.PI / 2 + j / m * Math.PI; p.push([Math.cos(a) * r, Math.sin(a) * r * ky]); } this.torno(cx, cy, cz, p, n); }
  // plancha que se adapta al terreno: y = f(x,z) + alto
  manto(x0, z0, x1, z1, f, alto = 0, falda = 0, paso = 2) {
    const nx = Math.max(1, Math.ceil((x1 - x0) / paso)), nz = Math.max(1, Math.ceil((z1 - z0) / paso)), b = this.nv;
    for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const x = x0 + (x1 - x0) * i / nx, z = z0 + (z1 - z0) * j / nz, e = 0.4, nX = f(x - e, z) - f(x + e, z), nZ = f(x, z - e) - f(x, z + e), l = Math.hypot(nX, 2 * e, nZ); this.v(x, f(x, z) + alto, z, nX / l, 2 * e / l, nZ / l); }
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const q = b + j * (nx + 1) + i; this.x.push(q, q + nx + 1, q + nx + 2, q, q + nx + 2, q + 1); }
    if (falda) {
      const Y = (x, z) => f(x, z) + alto;
      for (let i = 0; i < nx; i++) { const a = x0 + (x1 - x0) * i / nx, c = x0 + (x1 - x0) * (i + 1) / nx; this.quad([a, Y(a, z1) - falda, z1], [c, Y(c, z1) - falda, z1], [c, Y(c, z1), z1], [a, Y(a, z1), z1]); this.quad([c, Y(c, z0) - falda, z0], [a, Y(a, z0) - falda, z0], [a, Y(a, z0), z0], [c, Y(c, z0), z0]); }
      for (let j = 0; j < nz; j++) { const a = z0 + (z1 - z0) * j / nz, c = z0 + (z1 - z0) * (j + 1) / nz; this.quad([x1, Y(x1, c) - falda, c], [x1, Y(x1, a) - falda, a], [x1, Y(x1, a), a], [x1, Y(x1, c), c]); this.quad([x0, Y(x0, a) - falda, a], [x0, Y(x0, c) - falda, c], [x0, Y(x0, c), c], [x0, Y(x0, a), a]); }
    }
  }
  // cinta de ancho a lo largo de puntos [x,z]
  cinta(pts, ancho, f, alto) {
    const b = this.nv, m = pts.length; pts.forEach((p, i) => { const q = pts[Math.min(m - 1, i + 1)], o = pts[Math.max(0, i - 1)], dx = q[0] - o[0], dz = q[1] - o[1], l = Math.hypot(dx, dz) || 1, nx = -dz / l * ancho / 2, nz = dx / l * ancho / 2; this.v(p[0] + nx, f(p[0] + nx, p[1] + nz) + alto, p[1] + nz, 0, 1, 0); this.v(p[0] - nx, f(p[0] - nx, p[1] - nz) + alto, p[1] - nz, 0, 1, 0); });
    for (let i = 0; i < m - 1; i++) { const q = b + i * 2; this.x.push(q, q + 2, q + 3, q, q + 3, q + 1); }
  }
  // prisma: polígono en planta (antihorario visto desde arriba) entre y0 e y1
  prisma(pol, y0, y1, tapa = true) { const n = pol.length; for (let i = 0; i < n; i++) { const a = pol[i], b = pol[(i + 1) % n]; this.quad([a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], y1, b[1]], [a[0], y1, a[1]]); } if (tapa) for (let i = 1; i < n - 1; i++) this.tri([pol[0][0], y1, pol[0][1]], [pol[i][0], y1, pol[i][1]], [pol[i + 1][0], y1, pol[i + 1][1]]); }
  // cubierta a dos aguas (cumbrera a lo largo de x o z) o a cuatro
  tejado(x0, z0, x1, z1, y, alto, tipo, vuelo = 0.16, colH, matH) {
    x0 -= vuelo; x1 += vuelo; z0 -= vuelo; z1 += vuelo; const w = x1 - x0, d = z1 - z0, y1 = y + alto, g = 0.07;
    this.caja(x0, y - g, z0, x1, y, z1, 't');
    if (tipo === 'aguas') { const zm = (z0 + z1) / 2; this.quad([x0, y, z1], [x1, y, z1], [x1, y1, zm], [x0, y1, zm]); this.quad([x1, y, z0], [x0, y, z0], [x0, y1, zm], [x1, y1, zm]); const c = this.col, m = this.mat; if (colH) this.pinta(colH, matH); const o = vuelo * 0.8; this.tri([x1 - o, y, z1 - 0.06], [x1 - o, y, z0 + 0.06], [x1 - o, y1 - 0.04, zm]); this.tri([x0 + o, y, z0 + 0.06], [x0 + o, y, z1 - 0.06], [x0 + o, y1 - 0.04, zm]); this.col = c; this.mat = m; const e = 0.11; this.quad([x1, y - e + g, z1], [x1, y1 - e, zm], [x1, y1, zm], [x1, y, z1]); this.quad([x1, y1 - e, zm], [x1, y - e + g, z0], [x1, y, z0], [x1, y1, zm]); this.quad([x0, y1 - e, zm], [x0, y - e + g, z1], [x0, y, z1], [x0, y1, zm]); this.quad([x0, y - e + g, z0], [x0, y1 - e, zm], [x0, y1, zm], [x0, y, z0]); }
    else if (w >= d) { const r = d / 2, a = [x0 + r, y1, (z0 + z1) / 2], b = [x1 - r, y1, (z0 + z1) / 2]; this.quad([x0, y, z1], [x1, y, z1], b, a); this.quad([x1, y, z0], [x0, y, z0], a, b); this.tri([x1, y, z1], [x1, y, z0], b); this.tri([x0, y, z0], [x0, y, z1], a); }
    else { const r = w / 2, a = [(x0 + x1) / 2, y1, z0 + r], b = [(x0 + x1) / 2, y1, z1 - r]; this.quad([x1, y, z1], [x1, y, z0], a, b); this.quad([x0, y, z0], [x0, y, z1], b, a); this.tri([x0, y, z1], [x1, y, z1], b); this.tri([x1, y, z0], [x0, y, z0], a); }
  }
  geometria() {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(this.p), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(this.n), 3)); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(this.c), 3)); g.setAttribute('info', new THREE.BufferAttribute(new Float32Array(this.i), 4)); g.setIndex(this.nv > 65535 ? new THREE.BufferAttribute(new Uint32Array(this.x), 1) : new THREE.BufferAttribute(new Uint16Array(this.x), 1)); this.tris = this.x.length / 3; this.p = this.n = this.c = this.i = this.x = null; return g;
  }
}
