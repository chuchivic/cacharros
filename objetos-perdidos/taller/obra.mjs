// Mallas hechas de piezas sueltas. Cada vértice lleva su color, lo que luce por sí mismo y de qué está hecho (DE, en mundo.js).
// Viene de Canica; aquí, además, se apuntan huesos y otros datos por vértice (marca).
import * as THREE from 'three';
import { DE } from '../js/mundo.js';

export function redonda(w, h, d, r, n = 4) { // caja con los cantos redondeados
  const g = new THREE.BoxGeometry(w, h, d, n * 2, n * 2, n * 2), p = g.attributes.position, q = g.attributes.normal, v = new THREE.Vector3(), c = new THREE.Vector3(), m = new THREE.Vector3(w / 2 - r, h / 2 - r, d / 2 - r);
  const mueve = (x, t, k) => { const u = x / (t / 2), a = Math.abs(u), corte = k / (t / 2); return Math.sign(u) * (a > 0.501 ? corte + (1 - corte) * (a - 0.5) * 2 : a * 2 * corte) * t / 2; }; // los cortes, juntos en las esquinas
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); v.set(mueve(v.x, w, m.x), mueve(v.y, h, m.y), mueve(v.z, d, m.z)); c.copy(v).clamp(m.clone().negate(), m); v.sub(c); if (v.lengthSq() < 1e-12) v.fromBufferAttribute(q, i); v.normalize(); q.setXYZ(i, v.x, v.y, v.z); v.multiplyScalar(r).add(c); p.setXYZ(i, v.x, v.y, v.z); }
  return g;
}
export class Obra {
  constructor() { this.p = []; this.n = []; this.c = []; this.d = []; this.i = []; this.x = []; this.marca4 = [0, 0, 0, 0]; }
  /** Lo que se ponga a partir de ahora lleva estos cuatro números (atributo aX): el hueso, o lo que cada malla quiera. */
  marca(a = 0, b = 0, c = 0, d = 0) { this.marca4 = [a, b, c, d]; return this; }
  /** Añade una geometría con su sitio, su color, su materia y lo que luce. */
  pon(g, { en = [0, 0, 0], giro = [0, 0, 0], escala = [1, 1, 1], color = 0xffffff, emite = 0, tono = null, de = DE.liso, x = null } = {}) {
    const m = new THREE.Matrix4().compose(new THREE.Vector3(...en), new THREE.Quaternion().setFromEuler(new THREE.Euler(...giro)), new THREE.Vector3(...escala)), nm = new THREE.Matrix3().getNormalMatrix(m), v = new THREE.Vector3(), P = g.attributes.position, N = g.attributes.normal, b = this.p.length / 3, k = new THREE.Color(color), t = new THREE.Color();
    for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i); t.copy(k); if (tono) t.set(tono(v)); v.applyMatrix4(m); this.p.push(v.x, v.y, v.z); v.fromBufferAttribute(N, i).applyMatrix3(nm).normalize(); this.n.push(v.x, v.y, v.z); this.c.push(t.r, t.g, t.b, emite); this.d.push(de); const X = x ? x(P.getX(i), P.getY(i), P.getZ(i)) : this.marca4; this.x.push(X[0], X[1], X[2], X[3]); }
    if (g.index) for (const j of g.index.array) this.i.push(b + j); else for (let j = 0; j < P.count; j++) this.i.push(b + j); return this;
  }
  caja(w, h, d, op) { return this.pon(new THREE.BoxGeometry(w, h, d), op); }
  /** Caja por sus esquinas. */
  entre(x0, x1, y0, y1, z0, z1, op) { return this.caja(x1 - x0, y1 - y0, z1 - z0, { ...op, en: [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2] }); }
  blanda(w, h, d, r, op, n) { return this.pon(redonda(w, h, d, r, n), op); }
  tubo(r0, r1, l, op, seg = 16) { return this.pon(new THREE.CylinderGeometry(r0, r1, l, seg), op); }
  bola(r, op, seg = 16) { return this.pon(new THREE.SphereGeometry(r, seg, Math.ceil(seg * 0.7)), op); }
  aro(R, r, op, a = 8, b = 32) { return this.pon(new THREE.TorusGeometry(R, r, a, b), op); }
  torno(pts, op, seg = 28) { return this.pon(new THREE.LatheGeometry(pts.map((p) => new THREE.Vector2(...p)), seg), op); }
  barra(a, b, r, op, seg = 8) { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize()), e = new THREE.Euler().setFromQuaternion(q); return this.tubo(r, r, d.length(), { ...op, en: A.add(B).multiplyScalar(0.5).toArray(), giro: [e.x, e.y, e.z] }, seg); }
  geometria() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('aCol', new THREE.Float32BufferAttribute(this.c, 4)); g.setAttribute('aDe', new THREE.Float32BufferAttribute(this.d, 1)); if (this.x.some((e) => e)) g.setAttribute('aX', new THREE.Float32BufferAttribute(this.x, 4)); g.setIndex(this.i); g.computeBoundingSphere(); return g; }
  malla(mat, nombre) { const m = new THREE.Mesh(this.geometria(), mat); m.name = nombre; return m; }
}
/** Ejemplares de una geometría: lista de { m: Matrix4, tinte?: hex }. */
export function serie(g, mat, lista) {
  const M = new THREE.InstancedMesh(g, mat, lista.length), t = new Float32Array(lista.length * 4), c = new THREE.Color(); lista.forEach((e, i) => { M.setMatrixAt(i, e.m); c.set(e.tinte ?? 0xffffff); t.set([c.r, c.g, c.b, e.w ?? 0], i * 4); }); g.setAttribute('aTinte', new THREE.InstancedBufferAttribute(t, 4)); M.computeBoundingSphere(); return M;
}

/** Modela en barro: bultos que se funden unos con otros. pellas: { c: [x,y,z], r: [a,b,c] } o { a, b, r, r2 }, con `resta` para vaciar. Devuelve una geometría con normales. */
export function esculpe(pellas, paso, funde = 1) {
  const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (const q of pellas) { if (q.resta) continue; const pts = q.c ? [[q.c, Math.max(...q.r)]] : [[q.a, q.r], [q.b, q.r2 ?? q.r]]; for (const [c, r] of pts) for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], c[k] - r - funde * 0.5 - paso * 2); hi[k] = Math.max(hi[k], c[k] + r + funde * 0.5 + paso * 2); } }
  const dist = (x, y, z) => {
    let d = 1e9; for (const q of pellas) {
      let e; if (q.c) { const X = (x - q.c[0]) / q.r[0], Y = (y - q.c[1]) / q.r[1], Z = (z - q.c[2]) / q.r[2], k0 = Math.sqrt(X * X + Y * Y + Z * Z), k1 = Math.hypot(X / q.r[0], Y / q.r[1], Z / q.r[2]); e = k1 < 1e-9 ? -Math.min(...q.r) : k0 * (k0 - 1) / k1; } else { const bx = q.b[0] - q.a[0], by = q.b[1] - q.a[1], bz = q.b[2] - q.a[2], px = x - q.a[0], py = y - q.a[1], pz = z - q.a[2], h = Math.min(1, Math.max(0, (px * bx + py * by + pz * bz) / (bx * bx + by * by + bz * bz))); e = Math.hypot(px - bx * h, py - by * h, pz - bz * h) - (q.r + ((q.r2 ?? q.r) - q.r) * h); }
      const f = q.funde ?? funde; if (q.resta) { const h = Math.max(f - Math.abs(-e - d), 0) / f; d = Math.max(d, -e) + h * h * f / 4; } else { const h = Math.max(f - Math.abs(d - e), 0) / f; d = Math.min(d, e) - h * h * f / 4; }
    } return d;
  };
  const n = [0, 1, 2].map((k) => Math.ceil((hi[k] - lo[k]) / paso) + 1), [A, B, C] = n, F = new Float32Array(A * B * C), id = (i, j, k) => (k * B + j) * A + i; for (let k = 0; k < C; k++) for (let j = 0; j < B; j++) for (let i = 0; i < A; i++) F[id(i, j, k)] = dist(lo[0] + i * paso, lo[1] + j * paso, lo[2] + k * paso);
  const V = new Int32Array(A * B * C).fill(-1), P = [], I = [], N = []; // redes de superficie: un vértice por celda que corta
  for (let k = 0; k < C - 1; k++) for (let j = 0; j < B - 1; j++) for (let i = 0; i < A - 1; i++) {
    let s = 0, x = 0, y = 0, z = 0; const v = (a, b, c) => F[id(i + a, j + b, k + c)], cruza = (a, b, c, d, e, f) => { const p = v(a, b, c), q = v(d, e, f); if ((p < 0) === (q < 0)) return; const t = p / (p - q); s++; x += a + (d - a) * t; y += b + (e - b) * t; z += c + (f - c) * t; };
    for (const a of [0, 1]) for (const b of [0, 1]) { cruza(0, a, b, 1, a, b); cruza(a, 0, b, a, 1, b); cruza(a, b, 0, a, b, 1); } if (!s) continue; V[id(i, j, k)] = P.length / 3; const X = lo[0] + (i + x / s) * paso, Y = lo[1] + (j + y / s) * paso, Z = lo[2] + (k + z / s) * paso; P.push(X, Y, Z);
    const h = paso * 0.5, a = dist(X + h, Y, Z) - dist(X - h, Y, Z), b = dist(X, Y + h, Z) - dist(X, Y - h, Z), c = dist(X, Y, Z + h) - dist(X, Y, Z - h), l = Math.hypot(a, b, c) || 1; N.push(a / l, b / l, c / l);
  }
  const cara = (a, b, c, d, dentro) => { if (dentro) I.push(a, b, c, a, c, d); else I.push(a, c, b, a, d, c); };
  for (let k = 1; k < C - 1; k++) for (let j = 1; j < B - 1; j++) for (let i = 1; i < A - 1; i++) { const f = F[id(i, j, k)] < 0; if (f !== F[id(i + 1, j, k)] < 0) cara(V[id(i, j - 1, k - 1)], V[id(i, j, k - 1)], V[id(i, j, k)], V[id(i, j - 1, k)], f); if (f !== F[id(i, j + 1, k)] < 0) cara(V[id(i - 1, j, k - 1)], V[id(i - 1, j, k)], V[id(i, j, k)], V[id(i, j, k - 1)], f); if (f !== F[id(i, j, k + 1)] < 0) cara(V[id(i - 1, j - 1, k)], V[id(i, j - 1, k)], V[id(i, j, k)], V[id(i - 1, j, k)], f); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setIndex(I); return g;
}
