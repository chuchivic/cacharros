// Las formas de las que sale el cuarto: cajas redondeadas, tornos, tubos, paños y bultos (campos de distancia hechos malla).
// Todas son sólidos cerrados, con la normal hacia fuera: así un rayo que da en un dorso sabe que ha nacido dentro de algo.
import { Matrix4, Vector3, Matrix3 } from '../../vendor/three-0.180.0/three.core.min.js';
const V = (x, y, z) => new Vector3(x, y, z);
const nueva = () => ({ p: [], n: [], uv: [], t: [], c: null });

export const M = (x = 0, y = 0, z = 0, ry = 0, rx = 0, rz = 0, s = 1) => { const a = new Matrix4().makeTranslation(x, y, z), e = new Matrix4(); if (ry) a.multiply(e.makeRotationY(ry)); if (rx) a.multiply(e.makeRotationX(rx)); if (rz) a.multiply(e.makeRotationZ(rz)); const [sx, sy, sz] = Array.isArray(s) ? s : [s, s, s]; return a.multiply(e.makeScale(sx, sy, sz)); };

const tramos = (a, b, paso) => { const n = Math.max(1, Math.round((b - a) / paso)), r = []; for (let i = 0; i <= n; i++) r.push(a + (b - a) * i / n); return r; };
export function plano(o, du, dv, { paso = .1, huecos = [], cortesU = [], cortesV = [] } = {}) { // o + u·du + v·dv; huecos en metros sobre u y v
  const L = V(...du).length(), H = V(...dv).length(), U = V(...du).normalize(), W = V(...dv).normalize(), N = U.clone().cross(W), g = nueva();
  const lista = (T, c) => { const s = [...new Set([0, T, ...c.filter(x => x > 0 && x < T)])].sort((a, b) => a - b), r = [0]; for (let i = 1; i < s.length; i++) r.push(...tramos(s[i - 1], s[i], paso).slice(1)); return r; };
  const us = lista(L, [...cortesU, ...huecos.flatMap(h => [h[0], h[2]])]), vs = lista(H, [...cortesV, ...huecos.flatMap(h => [h[1], h[3]])]);
  for (const v of vs) for (const u of us) { g.p.push(o[0] + U.x * u + W.x * v, o[1] + U.y * u + W.y * v, o[2] + U.z * u + W.z * v); g.n.push(N.x, N.y, N.z); g.uv.push(u / L, v / H); }
  const w = us.length; for (let j = 0; j + 1 < vs.length; j++) for (let i = 0; i + 1 < w; i++) { const u = (us[i] + us[i + 1]) / 2, v = (vs[j] + vs[j + 1]) / 2; if (huecos.some(h => u > h[0] && u < h[2] && v > h[1] && v < h[3])) continue; const a = j * w + i; g.t.push(a, a + 1, a + w + 1, a, a + w + 1, a + w); }
  return g; }

export function caja(w, h, d, { r = .004, paso = .12, curva = 1 } = {}) { const g = nueva(), S = [w / 2, h / 2, d / 2]; r = Math.min(r, ...S.map(s => s * .999));
  const ls = S.map(s => { const c = []; for (let i = 0; i < curva; i++) c.push(-s + r * (1 - Math.cos(i / curva * Math.PI / 2)) * .75); const m = tramos(-s + r, s - r, paso); return [...c, ...m, ...c.map(x => -x).reverse()]; });
  for (let e = 0; e < 3; e++) for (const sg of [-1, 1]) { const a = (e + 1) % 3, b = (e + 2) % 3, A = ls[a], B = ls[b], o = g.p.length / 3;
    for (const v of B) for (const u of A) { const q = [0, 0, 0]; q[e] = sg * S[e]; q[a] = u; q[b] = v; const i = q.map((x, k) => Math.max(-S[k] + r, Math.min(S[k] - r, x))), n = V(q[0] - i[0], q[1] - i[1], q[2] - i[2]).normalize(); g.p.push(i[0] + n.x * r, i[1] + n.y * r, i[2] + n.z * r); g.n.push(n.x, n.y, n.z); g.uv.push(sg > 0 ? u / 2 / S[a] + .5 : .5 - u / 2 / S[a], v / 2 / S[b] + .5); }
    for (let j = 0; j + 1 < B.length; j++) for (let i = 0; i + 1 < A.length; i++) { const k = o + j * A.length + i; g.t.push(k, k + 1, k + A.length + 1, k, k + A.length + 1, k + A.length); } }
  return g; }

export function torno(perfil, n = 24, { pico = .75 } = {}) { // perfil [[radio, y]…] recorriendo el sólido por fuera, de abajo arriba y (si es hueco) de vuelta por dentro
  const g = nueva(), seg = []; for (let i = 0; i + 1 < perfil.length; i++) { const [a, b] = perfil[i], [c, d] = perfil[i + 1], l = Math.hypot(c - a, d - b) || 1; seg.push([(d - b) / l, -(c - a) / l]); }
  for (let i = 0; i + 1 < perfil.length; i++) { const o = g.p.length / 3; for (const k of [0, 1]) { const q = i + k, vec = seg[k ? i + 1 : i - 1], s = seg[i]; let nn = s; if (vec && vec[0] * s[0] + vec[1] * s[1] > pico) nn = [vec[0] + s[0], vec[1] + s[1]]; const l = Math.hypot(...nn) || 1;
      for (let j = 0; j <= n; j++) { const a = j / n * Math.PI * 2; g.p.push(perfil[q][0] * Math.cos(a), perfil[q][1], perfil[q][0] * Math.sin(a)); g.n.push(nn[0] / l * Math.cos(a), nn[1] / l, nn[0] / l * Math.sin(a)); g.uv.push(j / n, q / (perfil.length - 1)); } }
    for (let j = 0; j < n; j++) { const a = o + j; g.t.push(a, a + n + 1, a + 1, a + 1, a + n + 1, a + n + 2); } }
  return g; }

export function curva(pts, n) { const P = pts.map(p => V(...p)), r = [], N = P.length - 1; for (let i = 0; i <= n; i++) { const x = i / n * N, k = Math.min(N - 1, x | 0), f = x - k, a = P[Math.max(0, k - 1)], b = P[k], c = P[k + 1], d = P[Math.min(N, k + 2)]; const q = e => .5 * (2 * b[e] + (c[e] - a[e]) * f + (2 * a[e] - 5 * b[e] + 4 * c[e] - d[e]) * f * f + (3 * b[e] - a[e] - 3 * c[e] + d[e]) * f * f * f); r.push([q('x'), q('y'), q('z')]); } return r; }
export function tubo(pts, radio, n = 8) { const g = nueva(), P = pts.map(p => V(...p)), R = typeof radio == 'function' ? radio : () => radio; let u = null;
  P.forEach((p, i) => { const t = P[Math.min(P.length - 1, i + 1)].clone().sub(P[Math.max(0, i - 1)]).normalize(); if (!u) u = Math.abs(t.y) < .9 ? V(0, 1, 0) : V(1, 0, 0); u.sub(t.clone().multiplyScalar(u.dot(t))).normalize(); const v = t.clone().cross(u), r = R(i / (P.length - 1)); for (let j = 0; j <= n; j++) { const a = j / n * 2 * Math.PI, d = u.clone().multiplyScalar(Math.cos(a)).addScaledVector(v, Math.sin(a)); g.p.push(p.x + d.x * r, p.y + d.y * r, p.z + d.z * r); g.n.push(d.x, d.y, d.z); g.uv.push(j / n, i / (P.length - 1)); } });
  for (let i = 0; i + 1 < P.length; i++) for (let j = 0; j < n; j++) { const a = i * (n + 1) + j; g.t.push(a, a + 1, a + n + 1, a + 1, a + n + 2, a + n + 1); }
  for (const [i, s] of [[0, -1], [P.length - 1, 1]]) { const t = (i ? P[i].clone().sub(P[i - 1]) : P[1].clone().sub(P[0])).normalize().multiplyScalar(s), o = g.p.length / 3; g.p.push(P[i].x, P[i].y, P[i].z); g.n.push(t.x, t.y, t.z); g.uv.push(0, 0); for (let j = 0; j <= n; j++) { const k = (i * (n + 1) + j) * 3; g.p.push(g.p[k], g.p[k + 1], g.p[k + 2]); g.n.push(t.x, t.y, t.z); g.uv.push(0, 0); if (j < n) g.t.push(o, o + 1 + j, o + 2 + j); } }
  return g; }

export function pano(f, nu, nv, grosor = .003) { // un paño fino: f(u, v) da el punto; por los dos lados y con canto
  const g = nueva(), P = [], N = []; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) P.push(V(...f(i / nu, j / nv))); const w = nu + 1, at = (i, j) => P[Math.max(0, Math.min(nv, j)) * w + Math.max(0, Math.min(nu, i))];
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) N.push(at(i + 1, j).clone().sub(at(i - 1, j)).cross(at(i, j + 1).clone().sub(at(i, j - 1))).normalize());
  for (const s of [1, -1]) P.forEach((p, k) => { const n = N[k]; g.p.push(p.x + n.x * s * grosor / 2, p.y + n.y * s * grosor / 2, p.z + n.z * s * grosor / 2); g.n.push(n.x * s, n.y * s, n.z * s); g.uv.push((k % w) / nu, (k / w | 0) / nv); });
  const Q = P.length; for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * w + i; g.t.push(a, a + 1, a + w + 1, a, a + w + 1, a + w); const b = Q + a; g.t.push(b, b + w + 1, b + 1, b, b + w, b + w + 1); }
  const canto = (ks) => { for (let i = 0; i + 1 < ks.length; i++) { const a = ks[i], b = ks[i + 1], d = P[b].clone().sub(P[a]), n = d.cross(N[a]).normalize(), c = P[(nv / 2 | 0) * w + (nu / 2 | 0)]; if (n.dot(P[a].clone().sub(c)) < 0) n.negate(); const o = g.p.length / 3; for (const k of [a, b, Q + b, Q + a]) { g.p.push(g.p[k * 3], g.p[k * 3 + 1], g.p[k * 3 + 2]); g.n.push(n.x, n.y, n.z); g.uv.push(g.uv[k * 2], g.uv[k * 2 + 1]); } g.t.push(o, o + 1, o + 2, o, o + 2, o + 3); } };
  const fila = (n, k) => Array.from({ length: n + 1 }, (_, i) => k(i)); canto(fila(nu, i => i)); canto(fila(nu, i => nv * w + i)); canto(fila(nv, j => j * w)); canto(fila(nv, j => j * w + nu)); return g; }

// ── Bultos: un campo de distancia hecho malla con «surface nets». f(x,y,z) da la distancia; pinta(x,y,z,n) da [r,g,b] (0-1, sRGB) y, si hace falta, material ──
export function bulto(f, min, max, celda, pinta) { const g = nueva(), n = min.map((m, k) => Math.ceil((max[k] - m) / celda) + 1), [X, Y, Z] = n, D = new Float32Array(X * Y * Z), id = new Int32Array(X * Y * Z).fill(-1), at = (i, j, k) => i + X * (j + Y * k);
  for (let k = 0; k < Z; k++) for (let j = 0; j < Y; j++) for (let i = 0; i < X; i++) D[at(i, j, k)] = f(min[0] + i * celda, min[1] + j * celda, min[2] + k * celda);
  const e = celda * .4, grad = (x, y, z) => { const a = f(x + e, y - e, z - e), b = f(x - e, y - e, z + e), c = f(x - e, y + e, z - e), d = f(x + e, y + e, z + e), v = [a - b - c + d, -a - b + c + d, -a + b - c + d], l = Math.hypot(...v) || 1; return v.map(q => q / l); };
  if (pinta) { g.c = []; g.mm = []; }
  for (let k = 0; k < Z - 1; k++) for (let j = 0; j < Y - 1; j++) for (let i = 0; i < X - 1; i++) { let s = [0, 0, 0], c = 0; const q = (a, b, d) => D[at(i + a, j + b, k + d)]; let m = 0; for (let b = 0; b < 8; b++) if (q(b & 1, b >> 1 & 1, b >> 2) < 0) m |= 1 << b; if (!m || m == 255) continue;
    for (let a = 0; a < 8; a++) for (const b of [1, 2, 4]) if (!(a & b)) { const u = m >> a & 1, v = m >> (a | b) & 1; if (u == v) continue; const da = q(a & 1, a >> 1 & 1, a >> 2), z = a | b, db = q(z & 1, z >> 1 & 1, z >> 2), h = da / (da - db); s[0] += (a & 1) + (b == 1 ? h : 0); s[1] += (a >> 1 & 1) + (b == 2 ? h : 0); s[2] += (a >> 2) + (b == 4 ? h : 0); c++; }
    let x = min[0] + (i + s[0] / c) * celda, y = min[1] + (j + s[1] / c) * celda, z = min[2] + (k + s[2] / c) * celda; for (let r = 0; r < 2; r++) { const G = grad(x, y, z), d = Math.max(-celda * .5, Math.min(celda * .5, f(x, y, z))); x -= G[0] * d; y -= G[1] * d; z -= G[2] * d; }
    const N = grad(x, y, z); id[at(i, j, k)] = g.p.length / 3; g.p.push(x, y, z); g.n.push(...N); g.uv.push(0, 0); if (pinta) { const v = pinta(x, y, z, N); g.c.push(v[0], v[1], v[2]); g.mm.push(v[3] ?? -1); } }
  const cara = (a, b, c, d) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; g.t.push(a, b, c, a, c, d); };
  for (let k = 1; k < Z - 1; k++) for (let j = 1; j < Y - 1; j++) for (let i = 1; i < X - 1; i++) { const s = D[at(i, j, k)] < 0; if (s != D[at(i + 1, j, k)] < 0) cara(id[at(i, j, k)], id[at(i, j - 1, k)], id[at(i, j - 1, k - 1)], id[at(i, j, k - 1)]); if (s != D[at(i, j + 1, k)] < 0) cara(id[at(i, j, k)], id[at(i - 1, j, k)], id[at(i - 1, j, k - 1)], id[at(i, j, k - 1)]); if (s != D[at(i, j, k + 1)] < 0) cara(id[at(i, j, k)], id[at(i - 1, j, k)], id[at(i - 1, j - 1, k)], id[at(i, j - 1, k)]); }
  return g; }

// Piezas para los campos
export const F = {
  bola: (x, y, z, r) => Math.hypot(x, y, z) - r,
  huevo: (x, y, z, a, b, c) => { const k = Math.hypot(x / a, y / b, z / c), q = Math.hypot(x / a / a, y / b / b, z / c / c); return q < 1e-9 ? -Math.min(a, b, c) : k * (k - 1) / q; },
  palo: (x, y, z, a, b, r, s = r) => { const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], px = x - a[0], py = y - a[1], pz = z - a[2], h = Math.max(0, Math.min(1, (px * ux + py * uy + pz * uz) / (ux * ux + uy * uy + uz * uz))); return Math.hypot(px - ux * h, py - uy * h, pz - uz * h) - (r + (s - r) * h); },
  caja: (x, y, z, a, b, c, r = 0) => { const u = Math.abs(x) - a + r, v = Math.abs(y) - b + r, w = Math.abs(z) - c + r; return Math.hypot(Math.max(u, 0), Math.max(v, 0), Math.max(w, 0)) + Math.min(Math.max(u, v, w), 0) - r; },
  une: (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k / 4; },
  quita: (a, b, k) => -F.une(-a, b, k),
  gira: (x, z, a) => { const c = Math.cos(a), s = Math.sin(a); return [c * x - s * z, s * x + c * z]; },
};
export const hex = h => [h >> 16 & 255, h >> 8 & 255, h & 255].map(x => x / 255);

export class Malla { constructor() { this.p = []; this.n = []; this.c = []; this.m = []; this.uv = []; this.t = []; this.rec = []; this.pieza = []; this.np = 0; this.partes = {}; this.trozos = []; }
  // a partir de aquí, otro trozo: lo que se dibuja (o no) de una vez
  trozo(nombre) { this.trozos.push({ nombre, de: this.t.length }); return this; }
  // rec: cada cuánto (m) se pone un punto que recoge rebotes. zona: trozo del atlas [x, y, w, h] para las uv.
  pon(g, { color = 0xbbbbbb, mat = 0, en = null, rec = .16, zona = null, nombre = null, sinLuz = false } = {}) { const o = this.p.length / 3, m = en || new Matrix4(), nm = new Matrix3().getNormalMatrix(m), q = V(), c = hex(color), espejo = m.determinant() < 0, n = g.p.length / 3, a0 = this.t.length;
    for (let i = 0; i < n; i++) { q.set(g.p[i * 3], g.p[i * 3 + 1], g.p[i * 3 + 2]).applyMatrix4(m); this.p.push(q.x, q.y, q.z); q.set(g.n[i * 3], g.n[i * 3 + 1], g.n[i * 3 + 2]).applyMatrix3(nm).normalize(); this.n.push(q.x, q.y, q.z); if (g.c) this.c.push(g.c[i * 3], g.c[i * 3 + 1], g.c[i * 3 + 2]); else this.c.push(...c); this.m.push(g.mm && g.mm[i] >= 0 ? g.mm[i] : mat); const u = g.uv[i * 2] ?? 0, v = g.uv[i * 2 + 1] ?? 0; if (zona) this.uv.push(zona[0] + u * zona[2], zona[1] + v * zona[3]); else this.uv.push(0, 0); this.rec.push(rec); this.pieza.push(this.np); } this.np++;
    const P = this.p, N = this.n; for (let i = 0; i < g.t.length; i += 3) { let a = o + g.t[i], b = o + g.t[i + 1], d = o + g.t[i + 2]; const e = k => [P[b * 3 + k] - P[a * 3 + k], P[d * 3 + k] - P[a * 3 + k]], [x1, x2] = e(0), [y1, y2] = e(1), [z1, z2] = e(2), nx = y1 * z2 - z1 * y2, ny = z1 * x2 - x1 * z2, nz = x1 * y2 - y1 * x2; if (nx * nx + ny * ny + nz * nz < 1e-18) continue; const s = nx * (N[a * 3] + N[b * 3] + N[d * 3]) + ny * (N[a * 3 + 1] + N[b * 3 + 1] + N[d * 3 + 1]) + nz * (N[a * 3 + 2] + N[b * 3 + 2] + N[d * 3 + 2]); if (s < 0) [b, d] = [d, b]; this.t.push(a, b, d); }
    if (nombre) (this.partes[nombre] ??= []).push([a0, this.t.length, o, o + n]); return this; } }
