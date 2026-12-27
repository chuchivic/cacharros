// Constructor de mallas con color por vértice, para el mobiliario y los hitos.
import * as THREE from 'three';

export class Malla {
  constructor() { this.p = []; this.n = []; this.c = []; }
  tri(a, b, c, col, na, nb, nc) { if (!na) { const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...n) || 1; na = nb = nc = n.map((x) => x / l); } this.p.push(...a, ...b, ...c); this.n.push(...na, ...nb, ...nc); this.c.push(...col, ...col, ...col); }
  cuad(a, b, c, d, col) { this.tri(a, b, c, col); this.tri(a, c, d, col); }
  /** Caja centrada en x, z y apoyada en y. ex, ez: escala de la cara de arriba. */
  caja(x, y, z, w, h, d, col, { ex = 1, ez = 1, dz = 0, abajo = false, giro = 0 } = {}) {
    const C = Math.cos(giro), S = Math.sin(giro), P = (u, v, k) => [x + u * C + v * S, k, z - u * S + v * C], a = w / 2, b = d / 2, A = a * ex, B = b * ez, B0 = [P(-a, -b, y), P(a, -b, y), P(a, b, y), P(-a, b, y)], T = [P(-A, dz - B, y + h), P(A, dz - B, y + h), P(A, dz + B, y + h), P(-A, dz + B, y + h)];
    for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; this.cuad(B0[i], T[i], T[j], B0[j], col); } this.cuad(T[0], T[3], T[2], T[1], col); if (abajo) this.cuad(B0[0], B0[1], B0[2], B0[3], col); return this;
  }
  /** Tronco de cono entre dos puntos. */
  tubo(a, b, ra, rb, n, col, tapa = false) {
    const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize(), u = new THREE.Vector3(Math.abs(d.y) > 0.9 ? 1 : 0, Math.abs(d.y) > 0.9 ? 0 : 1, 0).cross(d).normalize(), v = d.clone().cross(u), R = (o, r, i) => { const t = i / n * 2 * Math.PI, c = Math.cos(t), s = Math.sin(t), m = [u.x * c + v.x * s, u.y * c + v.y * s, u.z * c + v.z * s]; return [[o[0] + m[0] * r, o[1] + m[1] * r, o[2] + m[2] * r], m]; };
    for (let i = 0; i < n; i++) { const [p, m] = R(a, ra, i), [q, k] = R(a, ra, i + 1), [r] = R(b, rb, i), [s] = R(b, rb, i + 1); this.tri(p, q, s, col, m, k, k); if (rb > 1e-4) this.tri(p, s, r, col, m, k, m); if (tapa) this.tri(b, r, s, col); } return this;
  }
  bola(x, y, z, r, col, det = 1, f = null) { const g = new THREE.IcosahedronGeometry(1, det).attributes.position; for (let i = 0; i < g.count; i += 3) { const V = [0, 1, 2].map((k) => { const n = [g.getX(i + k), g.getY(i + k), g.getZ(i + k)], q = f ? f(...n) : 1; return [[x + n[0] * r * q, y + n[1] * r * q, z + n[2] * r * q], n]; }); this.tri(V[0][0], V[1][0], V[2][0], col, V[0][1], V[1][1], V[2][1]); } return this; }
  get tris() { return this.p.length / 9; }
  geometria(G = THREE.BufferGeometry) { const g = new G(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); return g; }
}
