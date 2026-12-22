// Taller de formas: perfiles 2D → sólidos con bisel (anglage), torneados y puentes por campos de distancia.
import * as THREE from '../lib/three.module.min.js';
import { TAU, rot } from './perfiles.js';

export const circulo = (r, n = 48, c = [0, 0], a0 = 0) => Array.from({ length: n }, (_, i) => [c[0] + r * Math.cos(a0 + i / n * TAU), c[1] + r * Math.sin(a0 + i / n * TAU)]);
const area = p => { let s = 0; for (let i = 0, j = p.length - 1; i < p.length; j = i++) s += p[j][0] * p[i][1] - p[i][0] * p[j][1]; return s / 2; };

// Redondea las esquinas de un polígono
export function redondear(p, r, n = 5) {
  const o = [];
  for (let i = 0; i < p.length; i++) {
    const a = p[(i + p.length - 1) % p.length], b = p[i], c = p[(i + 1) % p.length];
    const u = [a[0] - b[0], a[1] - b[1]], v = [c[0] - b[0], c[1] - b[1]], lu = Math.hypot(...u), lv = Math.hypot(...v);
    const cos = (u[0] * v[0] + u[1] * v[1]) / lu / lv, t = Math.min(r / Math.tan(Math.acos(Math.max(-1, Math.min(1, cos))) / 2), lu * 0.45, lv * 0.45);
    if (cos < -0.985) { o.push(b); continue; }
    const p0 = [b[0] + u[0] / lu * t, b[1] + u[1] / lu * t], p1 = [b[0] + v[0] / lv * t, b[1] + v[1] / lv * t];
    for (let k = 0; k <= n; k++) { const s = k / n, q = 1 - s; o.push([q * q * p0[0] + 2 * q * s * b[0] + s * s * p1[0], q * q * p0[1] + 2 * q * s * b[1] + s * s * p1[1]]); }
  }
  return o;
}
// Huecos entre radios de una rueda
export function radios(n, r1, r2, ancho, { curva = 0, r = 0.12, a0 = 0 } = {}) {
  const hs = [];
  for (let k = 0; k < n; k++) {
    const p = [], A = a0 + k * TAU / n, B = A + TAU / n, m = 14;
    const d1 = Math.asin(Math.min(0.9, ancho / 2 / r1)), d2 = Math.asin(ancho / 2 / r2);
    for (let i = 0; i <= m; i++) { const a = A + d2 + (B - A - 2 * d2) * i / m + curva; p.push([r2 * Math.cos(a), r2 * Math.sin(a)]); }
    if (curva) for (let i = 1; i < 8; i++) { const t = i / 8, R = r2 + (r1 - r2) * t, a = B - Math.asin(ancho / 2 / R) + curva * (1 - t) * (1 - t); p.push([R * Math.cos(a), R * Math.sin(a)]); }
    for (let i = 0; i <= 5; i++) { const a = B - d1 - (B - A - 2 * d1) * i / 5; p.push([r1 * Math.cos(a), r1 * Math.sin(a)]); }
    if (curva) for (let i = 7; i > 0; i--) { const t = i / 8, R = r2 + (r1 - r2) * t, a = A + Math.asin(ancho / 2 / R) + curva * (1 - t) * (1 - t); p.push([R * Math.cos(a), R * Math.sin(a)]); }
    hs.push(redondear(p, r, 4));
  }
  return hs;
}

/* Sólido entre z0 y z1 con bisel a 45°. Normales lisas en las curvas y vivas en las aristas. */
export function solido(borde, huecos = [], z0, z1, { bisel = 0.03, biselAbajo = 0, viva = 0.6 } = {}) {
  const pos = [], nor = [], idx = [];
  const lazos = [borde, ...huecos].map((p, i) => { const a = area(p); return (i === 0) === (a > 0) ? p : p.slice().reverse(); });
  const datos = lazos.map(p => {
    const n = p.length, e = [];
    for (let i = 0; i < n; i++) { const a = p[i], b = p[(i + 1) % n], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1e-9; e.push([dy / l, -dx / l]); }
    const v = p.map((q, i) => {
      const a = e[(i + n - 1) % n], b = e[i], c = a[0] * b[0] + a[1] * b[1]; let m = [a[0] + b[0], a[1] + b[1]]; const l = Math.hypot(...m) || 1; m = [m[0] / l, m[1] / l];
      return { a, b, m, liso: c > Math.cos(viva), k: Math.min(1 / Math.max(0.35, Math.sqrt(Math.max(0, (1 + c) / 2))), 1.8) };
    });
    const des = b => p.map((q, i) => [q[0] - v[i].m[0] * b * v[i].k, q[1] - v[i].m[1] * b * v[i].k]);
    return { p, v, des };
  });
  const tapa = (z, b, s) => {
    const ls = datos.map(d => b ? d.des(b) : d.p), base = pos.length / 3;
    const tr = THREE.ShapeUtils.triangulateShape(ls[0].map(q => new THREE.Vector2(...q)), ls.slice(1).map(h => h.map(q => new THREE.Vector2(...q))));
    for (const l of ls) for (const q of l) { pos.push(q[0], q[1], z); nor.push(0, 0, s); }
    for (const t of tr) s > 0 ? idx.push(base + t[0], base + t[1], base + t[2]) : idx.push(base + t[0], base + t[2], base + t[1]);
  };
  tapa(z1, bisel, 1); tapa(z0, biselAbajo, -1);
  const banda = (d, bA, zA, bB, zB, nz) => {               // de abajo (A) a arriba (B)
    const A = bA ? d.des(bA) : d.p, B = bB ? d.des(bB) : d.p, n = A.length, h = Math.sqrt(1 - nz * nz);
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n, ni = d.v[i].liso ? d.v[i].m : d.v[i].b, nj = d.v[j].liso ? d.v[j].m : d.v[j].a, b = pos.length / 3;
      pos.push(...A[i], zA, ...A[j], zA, ...B[j], zB, ...B[i], zB);
      nor.push(ni[0] * h, ni[1] * h, nz, nj[0] * h, nj[1] * h, nz, nj[0] * h, nj[1] * h, nz, ni[0] * h, ni[1] * h, nz);
      idx.push(b, b + 1, b + 2, b, b + 2, b + 3);
    }
  };
  for (const d of datos) {
    banda(d, 0, z0 + biselAbajo, 0, z1 - bisel, 0);
    if (bisel) banda(d, 0, z1 - bisel, bisel, z1, Math.SQRT1_2);
    if (biselAbajo) banda(d, biselAbajo, z0, 0, z0 + biselAbajo, -Math.SQRT1_2);
  }
  return geo(pos, nor, idx);
}
function geo(pos, nor, idx) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setIndex(idx);
  return g;
}
// Torneado alrededor de z. perfil: [[r,z],…] de abajo arriba por fuera. Aristas vivas salvo entre segmentos casi alineados.
export function torno(perfil, n = 48, c = [0, 0]) {
  const pos = [], nor = [], idx = [], m = perfil.length, sn = [];
  for (let i = 0; i < m - 1; i++) { const dr = perfil[i + 1][0] - perfil[i][0], dz = perfil[i + 1][1] - perfil[i][1], l = Math.hypot(dr, dz) || 1; sn.push([dz / l, -dr / l]); }
  for (let i = 0; i < m - 1; i++) {
    const a = perfil[i], b = perfil[i + 1], s = sn[i];
    const liso = (u, v) => { if (!u || !v || u[0] * v[0] + u[1] * v[1] < 0.8) return s; const x = [u[0] + v[0], u[1] + v[1]], l = Math.hypot(...x); return [x[0] / l, x[1] / l]; };
    const na = liso(sn[i - 1], s), nb = liso(s, sn[i + 1]), base = pos.length / 3;
    for (let k = 0; k <= n; k++) { const t = k / n * TAU, C = Math.cos(t), S = Math.sin(t); pos.push(c[0] + a[0] * C, c[1] + a[0] * S, a[1], c[0] + b[0] * C, c[1] + b[0] * S, b[1]); nor.push(na[0] * C, na[0] * S, na[1], nb[0] * C, nb[0] * S, nb[1]); }
    for (let k = 0; k < n; k++) { const q = base + k * 2; idx.push(q, q + 2, q + 3, q, q + 3, q + 1); }
  }
  return geo(pos, nor, idx);
}
export const eje = (tramos, c, n = 20) => {                // árbol escalonado: [[r,z0,z1],…]
  const p = []; tramos.forEach(([r, a, b], i) => { const k = Math.min(0.04, r * 0.3); if (!i) p.push([0, a]); p.push([r - k, a], [r, a + k], [r, b - k], [r - k, b]); if (i === tramos.length - 1) p.push([0, b]); });
  return torno(p, n, c);
};
export const aroRubi = (r, ri, z, c, n = 28) => torno([[r, z - 0.3], [r, z - 0.02], [r - 0.03, z], [ri * 2.0, z], [ri * 1.7, z - 0.03], [ri * 1.25, z - 0.12], [ri, z - 0.17], [ri, z - 0.3]], n, c);

export function unir(gs) {
  let nv = 0, ni = 0; for (const g of gs) { nv += g.attributes.position.count; ni += g.index.count; }
  const p = new Float32Array(nv * 3), n = new Float32Array(nv * 3), x = new Uint32Array(ni); let v = 0, i = 0;
  for (const g of gs) { p.set(g.attributes.position.array, v * 3); n.set(g.attributes.normal.array, v * 3); const s = g.index.array; for (let k = 0; k < s.length; k++) x[i + k] = s[k] + v; i += s.length; v += g.attributes.position.count; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(n, 3)); g.setIndex(new THREE.BufferAttribute(x, 1));
  return g;
}

/* ---------- Puentes: contornos por campos de distancia ----------
   Uniones suaves de brazos y discos: así salen los cuellos cóncavos que un relojero limaría a mano. */
export const D = {
  disco: (c, r) => (x, y) => Math.hypot(x - c[0], y - c[1]) - r,
  brazo: (a, b, ra, rb = ra) => { const dx = b[0] - a[0], dy = b[1] - a[1], l = dx * dx + dy * dy || 1e-9; return (x, y) => { const t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / l)); return Math.hypot(x - a[0] - dx * t, y - a[1] - dy * t) - (ra + (rb - ra) * t); }; },
  semi: (p, a) => { const n = [Math.cos(a), Math.sin(a)]; return (x, y) => (x - p[0]) * n[0] + (y - p[1]) * n[1]; },      // interior: lado opuesto a la normal
  poli: P => (x, y) => { let d = 1e9, s = 1; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const ex = P[j][0] - P[i][0], ey = P[j][1] - P[i][1], wx = x - P[i][0], wy = y - P[i][1], t = Math.max(0, Math.min(1, (wx * ex + wy * ey) / (ex * ex + ey * ey))), bx = wx - ex * t, by = wy - ey * t; d = Math.min(d, bx * bx + by * by); const a = y >= P[i][1], b = y < P[j][1], c = ex * wy > ey * wx; if ((a && b && c) || (!a && !b && !c)) s = -s; } return s * Math.sqrt(d); },
  u: (k, ...f) => (x, y) => { let d = f[0](x, y); for (let i = 1; i < f.length; i++) { const e = f[i](x, y), h = Math.max(k - Math.abs(d - e), 0) / k; d = Math.min(d, e) - h * h * k / 4; } return d; },
  i: (k, ...f) => (x, y) => { let d = f[0](x, y); for (let i = 1; i < f.length; i++) { const e = f[i](x, y), h = Math.max(k - Math.abs(d - e), 0) / k; d = Math.max(d, e) + h * h * k / 4; } return d; },
  menos: (k, a, ...f) => (x, y) => { let d = a(x, y); for (const g of f) { const e = -g(x, y), h = Math.max(k - Math.abs(d - e), 0) / k; d = Math.max(d, e) + h * h * k / 4; } return d; },
};
export function contornos(f, [x0, y0, x1, y1], paso = 0.09) {
  const nx = Math.ceil((x1 - x0) / paso), ny = Math.ceil((y1 - y0) / paso), v = new Float32Array((nx + 1) * (ny + 1));
  for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) v[j * (nx + 1) + i] = f(x0 + i * paso, y0 + j * paso) || 1e-6;
  const seg = new Map(), pt = new Map();
  const borde = (i, j, d) => { // d 0: horizontal, 1: vertical
    const k = (j * (nx + 1) + i) * 2 + d; if (!pt.has(k)) { const a = v[j * (nx + 1) + i], b = d ? v[(j + 1) * (nx + 1) + i] : v[j * (nx + 1) + i + 1], t = a / (a - b); pt.set(k, d ? [x0 + i * paso, y0 + (j + t) * paso] : [x0 + (i + t) * paso, y0 + j * paso]); } return k;
  };
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const a = v[j * (nx + 1) + i] < 0, b = v[j * (nx + 1) + i + 1] < 0, c = v[(j + 1) * (nx + 1) + i + 1] < 0, d = v[(j + 1) * (nx + 1) + i] < 0, s = a | b << 1 | c << 2 | d << 3;
    if (!s || s === 15) continue;
    const B = () => borde(i, j, 0), R = () => borde(i + 1, j, 1), T = () => borde(i, j + 1, 0), L = () => borde(i, j, 1);
    const L_ = { 1: [B, L], 2: [R, B], 3: [R, L], 4: [T, R], 5: [B, L, T, R], 6: [T, B], 7: [T, L], 8: [L, T], 9: [B, T], 10: [L, T, R, B], 11: [R, T], 12: [L, R], 13: [B, R], 14: [L, B] }[s];
    for (let q = 0; q < L_.length; q += 2) seg.set(L_[q](), L_[q + 1]());
  }
  const lazos = [];
  while (seg.size) {
    const ini = seg.keys().next().value; let k = ini; const l = [];
    while (seg.has(k)) { l.push(pt.get(k)); const s = seg.get(k); seg.delete(k); k = s; }
    if (l.length < 12) continue;
    let p = l;                                               // un suavizado leve y aligerado según curvatura
    for (let r = 0; r < 2; r++) p = p.map((q, i) => { const a = p[(i + p.length - 1) % p.length], b = p[(i + 1) % p.length]; return [(a[0] + 2 * q[0] + b[0]) / 4, (a[1] + 2 * q[1] + b[1]) / 4]; });
    const o = [p[0]]; for (let i = 1; i < p.length; i++) { const u = o[o.length - 1], q = p[i], w = p[(i + 1) % p.length], a = [q[0] - u[0], q[1] - u[1]], b = [w[0] - q[0], w[1] - q[1]], l = Math.hypot(...a); if (l < paso * 0.6) continue; const s = Math.abs(a[0] * b[1] - a[1] * b[0]) / l / (Math.hypot(...b) || 1); if (s > 0.05 || l > 0.55) o.push(q); }
    lazos.push(o);
  }
  lazos.sort((a, b) => Math.abs(area(b)) - Math.abs(area(a)));
  return lazos;
}

// Tornillo: cabeza con ranura de verdad (dos medias lunas sobre un disco)
export function tornillo(r, z, c, giro = 0, alto = 0.28) {
  const w = r * 0.17, prof = alto * 0.45, a0 = Math.asin(w / r), n = 18, gs = [];
  for (const s of [0, 1]) { const p = []; for (let i = 0; i <= n; i++) { const a = a0 + (Math.PI - 2 * a0) * i / n + s * Math.PI; p.push([r * Math.cos(a), r * Math.sin(a)]); } gs.push(solido(p.map(q => { const t = rot(q, giro); return [t[0] + c[0], t[1] + c[1]]; }), [], z + alto - prof, z + alto, { bisel: r * 0.13 })); }
  gs.push(torno([[r, z - 0.02], [r, z + alto - prof], [0, z + alto - prof]], 36, c));
  return unir(gs);
}

/* Cinta: banda de sección rectangular que sigue una curva (espiral y muelle). Se recalcula cada fotograma. */
export class Cinta {
  constructor(n, grueso, z0, z1) {
    this.n = n; this.g = grueso; const g = this.geo = new THREE.BufferGeometry(), V = n * 8;
    this.p = new Float32Array(V * 3); this.q = new Float32Array(V * 3); const idx = [];
    for (let i = 0; i < n; i++) for (let k = 0; k < 8; k++) { this.p[(i * 8 + k) * 3 + 2] = [z1, z1, z1, z0, z0, z0, z0, z1][k]; this.q[(i * 8 + k) * 3 + 2] = [1, 1, 0, 0, -1, -1, 0, 0][k]; }
    for (let i = 0; i < n - 1; i++) for (let k = 0; k < 8; k += 2) { const a = i * 8 + k, b = a + 1, c = a + 8, d = c + 1; idx.push(a, b, d, a, d, c); }
    g.setAttribute('position', new THREE.BufferAttribute(this.p, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('normal', new THREE.BufferAttribute(this.q, 3).setUsage(THREE.DynamicDrawUsage)); g.setIndex(idx);
  }
  poner(x, y) {
    const { n, p, q } = this, h = this.g / 2;
    for (let i = 0; i < n; i++) {
      const a = Math.max(0, i - 1), b = Math.min(n - 1, i + 1); let tx = x[b] - x[a], ty = y[b] - y[a]; const l = Math.hypot(tx, ty) || 1; tx /= l; ty /= l;
      const nx = ty, ny = -tx;                               // hacia fuera
      const X = [x[i] - nx * h, x[i] + nx * h], Y = [y[i] - ny * h, y[i] + ny * h];
      // vértices: tapa(in,out) · fuera(out arriba, out abajo) · fondo(out,in) · dentro(in abajo, in arriba)
      const L = [0, 1, 1, 1, 1, 0, 0, 0];
      for (let k = 0; k < 8; k++) { const o = (i * 8 + k) * 3, w = L[k]; p[o] = X[w]; p[o + 1] = Y[w]; const s = k === 2 || k === 3 ? 1 : k === 6 || k === 7 ? -1 : 0; q[o] = nx * s; q[o + 1] = ny * s; }
    }
    this.geo.attributes.position.needsUpdate = true; this.geo.attributes.normal.needsUpdate = true;
  }
}
