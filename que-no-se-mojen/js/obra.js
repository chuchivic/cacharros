// Mallas hechas de piezas sueltas: cada vértice lleva su color y, en el cuarto valor, si luce (1 + el número de casa; 0, no). Viene de Canica.
import * as THREE from 'three';

export class Obra {
  constructor() { this.p = []; this.n = []; this.c = []; this.i = []; this.base = new THREE.Matrix4(); }
  /** Añade una geometría con su sitio, su color y lo que luce. tono(v): color según el punto, antes de colocarlo. */
  pon(g, { en = [0, 0, 0], giro = [0, 0, 0], escala = [1, 1, 1], color = 0xffffff, luce = 0, tono = null } = {}) {
    const m = new THREE.Matrix4().compose(new THREE.Vector3(...en), new THREE.Quaternion().setFromEuler(new THREE.Euler(...giro)), new THREE.Vector3(...escala)).premultiply(this.base), nm = new THREE.Matrix3().getNormalMatrix(m), v = new THREE.Vector3(), P = g.attributes.position, N = g.attributes.normal, b = this.p.length / 3, k = new THREE.Color(color), t = new THREE.Color();
    for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i); t.copy(k); if (tono) tono(v, t); v.applyMatrix4(m); this.p.push(v.x, v.y, v.z); v.fromBufferAttribute(N, i).applyMatrix3(nm).normalize(); this.n.push(v.x, v.y, v.z); this.c.push(t.r, t.g, t.b, luce); }
    if (g.index) for (const j of g.index.array) this.i.push(b + j); else for (let j = 0; j < P.count; j++) this.i.push(b + j); return this;
  }
  caja(w, h, d, op) { return this.pon(new THREE.BoxGeometry(w, h, d), op); }
  tubo(r0, r1, l, op, seg = 12, abierto = false) { return this.pon(new THREE.CylinderGeometry(r0, r1, l, seg, 1, abierto), op); }
  bola(r, op, seg = 12) { return this.pon(new THREE.SphereGeometry(r, seg, Math.ceil(seg * 0.7)), op); }
  torno(pts, op, seg = 14) { return this.pon(new THREE.LatheGeometry(pts.map((p) => new THREE.Vector2(...p)), seg), op); }
  geometria() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('aCol', new THREE.Float32BufferAttribute(this.c, 4)); g.setIndex(this.i); g.computeBoundingSphere(); return g; }
}

/** Modela en barro: bultos que se funden unos con otros. pellas: { c: [x,y,z], r: [a,b,c] } o { a, b, r, r2 }, con `resta` para vaciar. Devuelve { P, N, I }. */
export function esculpe(pellas, paso, funde = 1) {
  const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (const q of pellas) { if (q.resta) continue; const pts = q.c ? [[q.c, Math.max(...q.r)]] : [[q.a, q.r], [q.b, q.r2 ?? q.r]]; for (const [c, r] of pts) for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], c[k] - r - funde * 0.5 - paso * 2); hi[k] = Math.max(hi[k], c[k] + r + funde * 0.5 + paso * 2); } }
  const dist = (x, y, z) => {
    let d = 1e9; for (const q of pellas) {
      let e; if (q.c) { const X = (x - q.c[0]) / q.r[0], Y = (y - q.c[1]) / q.r[1], Z = (z - q.c[2]) / q.r[2], k0 = Math.sqrt(X * X + Y * Y + Z * Z), k1 = Math.hypot(X / q.r[0], Y / q.r[1], Z / q.r[2]); e = k1 < 1e-9 ? -Math.min(...q.r) : k0 * (k0 - 1) / k1; } else { const bx = q.b[0] - q.a[0], by = q.b[1] - q.a[1], bz = q.b[2] - q.a[2], px = x - q.a[0], py = y - q.a[1], pz = z - q.a[2], h = Math.min(1, Math.max(0, (px * bx + py * by + pz * bz) / (bx * bx + by * by + bz * bz))), u = px - bx * h, v = py - by * h, w = pz - bz * h; e = Math.sqrt(u * u + v * v + w * w) - (q.r + ((q.r2 ?? q.r) - q.r) * h); }
      const f = q.funde ?? funde; if (q.resta) { const h = Math.max(f - Math.abs(-e - d), 0) / f; d = Math.max(d, -e) + h * h * f / 4; } else { const h = Math.max(f - Math.abs(d - e), 0) / f; d = Math.min(d, e) - h * h * f / 4; }
    } return d;
  };
  const [A, B, C] = [0, 1, 2].map((k) => Math.ceil((hi[k] - lo[k]) / paso) + 1), F = new Float32Array(A * B * C), id = (i, j, k) => (k * B + j) * A + i; for (let k = 0; k < C; k++) for (let j = 0; j < B; j++) for (let i = 0; i < A; i++) F[id(i, j, k)] = dist(lo[0] + i * paso, lo[1] + j * paso, lo[2] + k * paso);
  const V = new Int32Array(A * B * C).fill(-1), P = [], I = [], N = []; // redes de superficie: un vértice por celda que corta
  for (let k = 0; k < C - 1; k++) for (let j = 0; j < B - 1; j++) for (let i = 0; i < A - 1; i++) {
    let s = 0, x = 0, y = 0, z = 0; const v = (a, b, c) => F[id(i + a, j + b, k + c)], cruza = (a, b, c, d, e, f) => { const p = v(a, b, c), q = v(d, e, f); if ((p < 0) === (q < 0)) return; const t = p / (p - q); s++; x += a + (d - a) * t; y += b + (e - b) * t; z += c + (f - c) * t; };
    for (const a of [0, 1]) for (const b of [0, 1]) { cruza(0, a, b, 1, a, b); cruza(a, 0, b, a, 1, b); cruza(a, b, 0, a, b, 1); } if (!s) continue; V[id(i, j, k)] = P.length / 3; const X = lo[0] + (i + x / s) * paso, Y = lo[1] + (j + y / s) * paso, Z = lo[2] + (k + z / s) * paso; P.push(X, Y, Z);
    const h = paso * 0.5, a = dist(X + h, Y, Z) - dist(X - h, Y, Z), b = dist(X, Y + h, Z) - dist(X, Y - h, Z), c = dist(X, Y, Z + h) - dist(X, Y, Z - h), l = Math.hypot(a, b, c) || 1; N.push(a / l, b / l, c / l);
  }
  const cara = (a, b, c, d, dentro) => { if (dentro) I.push(a, b, c, a, c, d); else I.push(a, c, b, a, d, c); };
  for (let k = 1; k < C - 1; k++) for (let j = 1; j < B - 1; j++) for (let i = 1; i < A - 1; i++) { const f = F[id(i, j, k)] < 0; if (f !== F[id(i + 1, j, k)] < 0) cara(V[id(i, j - 1, k - 1)], V[id(i, j, k - 1)], V[id(i, j, k)], V[id(i, j - 1, k)], f); if (f !== F[id(i, j + 1, k)] < 0) cara(V[id(i - 1, j, k - 1)], V[id(i - 1, j, k)], V[id(i, j, k)], V[id(i, j, k - 1)], f); if (f !== F[id(i, j, k + 1)] < 0) cara(V[id(i - 1, j - 1, k)], V[id(i, j - 1, k)], V[id(i, j, k)], V[id(i - 1, j, k)], f); }
  return { P, N, I };
}
