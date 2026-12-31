// Física propia para una docena de cosas. Cómo va, en fisica.md. No usa gráficos: se prueba desde Node.
import { Vector3, Quaternion } from 'three';

const G = 9.8, lim = (x, a, b) => Math.min(b, Math.max(a, x)), N = [0, 0, 0];
/** Distancia de un punto a una forma, en el espacio de la cosa. Deja en N hacia dónde se sale. Negativa: dentro. */
export function distancia(f, x, y, z) {
  if (f.t === 'esfera') { x -= f.c[0]; y -= f.c[1]; z -= f.c[2]; const l = Math.sqrt(x * x + y * y + z * z) || 1e-9; N[0] = x / l; N[1] = y / l; N[2] = z / l; return l - f.r; }
  if (f.t === 'capsula') { const a = f.a, b = f.b, bx = b[0] - a[0], by = b[1] - a[1], bz = b[2] - a[2], h = lim(((x - a[0]) * bx + (y - a[1]) * by + (z - a[2]) * bz) / (bx * bx + by * by + bz * bz), 0, 1); x -= a[0] + bx * h; y -= a[1] + by * h; z -= a[2] + bz * h; const l = Math.sqrt(x * x + y * y + z * z) || 1e-9; N[0] = x / l; N[1] = y / l; N[2] = z / l; return l - (f.r + ((f.r2 ?? f.r) - f.r) * h); }
  if (f.t === 'cilindro') { // de pie, a lo largo de Y
    x -= f.c[0]; y -= f.c[1]; z -= f.c[2]; const l = Math.hypot(x, z) || 1e-9, dr = l - f.r, dy = Math.abs(y) - f.h, s = y < 0 ? -1 : 1;
    if (dr > 0 && dy > 0) { const m = Math.hypot(dr, dy); N[0] = x / l * dr / m; N[1] = s * dy / m; N[2] = z / l * dr / m; return m; }
    if (dr > dy) { N[0] = x / l; N[1] = 0; N[2] = z / l; return dr; } N[0] = N[2] = 0; N[1] = s; return dy;
  }
  x -= f.c[0]; y -= f.c[1]; z -= f.c[2]; const r = f.r ?? 0, dx = Math.abs(x) - f.h[0] + r, dy = Math.abs(y) - f.h[1] + r, dz = Math.abs(z) - f.h[2] + r, sx = x < 0 ? -1 : 1, sy = y < 0 ? -1 : 1, sz = z < 0 ? -1 : 1;
  const ax = Math.max(dx, 0), ay = Math.max(dy, 0), az = Math.max(dz, 0), l = Math.sqrt(ax * ax + ay * ay + az * az);
  if (l > 1e-7) { N[0] = sx * ax / l; N[1] = sy * ay / l; N[2] = sz * az / l; return l - r; }
  N[0] = N[1] = N[2] = 0; if (dx > dy && dx > dz) { N[0] = sx; return dx - r; } if (dy > dz) { N[1] = sy; return dy - r; } N[2] = sz; return dz - r;
}
export const salida = N;

const v = new Vector3(), qi = new Quaternion(), w1 = new Vector3();
/** Puntos de apoyo de cada forma: bolitas que tocan a las demás. */
function apoyos(formas) {
  const l = []; for (const f of formas) {
    if (f.sinApoyo) continue;
    if (f.t === 'esfera') l.push([...f.c, f.r]); else if (f.t === 'capsula') { const n = Math.max(1, Math.ceil(Math.hypot(...f.a.map((k, i) => f.b[i] - k)) / 0.09)); for (let i = 0; i <= n; i++) { const h = i / n; l.push([...f.a.map((k, j) => k + (f.b[j] - k) * h), f.r + ((f.r2 ?? f.r) - f.r) * h]); } }
    else if (f.t === 'cilindro') { const b = Math.min(0.004, f.h * 0.5); for (let i = 0; i < 16; i++) for (const s of [-1, 1]) l.push([f.c[0] + Math.cos(i * Math.PI / 8) * (f.r - b), f.c[1] + s * (f.h - b), f.c[2] + Math.sin(i * Math.PI / 8) * (f.r - b), b]); if (f.h > f.r) for (const s of [-1, 1]) l.push([f.c[0], f.c[1] + s * (f.h - f.r), f.c[2], f.r]); } // y dos bolas por dentro, para que tumbado ruede liso
    else { const b = Math.max(f.r ?? 0, Math.min(0.003, ...f.h)); for (const i of [-1, 1]) for (const j of [-1, 1]) for (const k of [-1, 1]) l.push([f.c[0] + i * (f.h[0] - b), f.c[1] + j * (f.h[1] - b), f.c[2] + k * (f.h[2] - b), b]); }
  } return l;
}

export class Cuerpo {
  /** estado: 'libre' (se mueve), 'quieto' (dormido, hasta que algo lo toque), 'mano' (lo lleva alguien), 'fuera' (no existe). */
  constructor({ formas, masa = 0.2, rebote = 0.25, roce = 0.55, rueda = 1.2 }) {
    this.p = new Vector3(); this.q = new Quaternion(); this.v = new Vector3(); this.w = new Vector3(); this.masa = masa; this.rebote = rebote; this.roce = roce; this.rueda = rueda; this.estado = 'quieto'; this.sueño = 0; this.dueño = null; this.toca = 0; this.golpeT = 0; this.pon(formas);
  }
  pon(formas) {
    this.formas = formas; this.puntos = apoyos(formas); this.radio = Math.max(...this.puntos.map((a) => Math.hypot(a[0], a[1], a[2]) + a[3])); const m = [0, 1, 2].map((k) => Math.max(...this.puntos.map((a) => Math.abs(a[k]) + a[3])));
    this.im = 1 / this.masa; this.ii = [m[1] ** 2 + m[2] ** 2, m[0] ** 2 + m[2] ** 2, m[0] ** 2 + m[1] ** 2].map((s) => 1 / (this.masa * Math.max(s, 0.0006) / 3)); this.R = new Float64Array(9);
  }
  gira() { const { x, y, z, w } = this.q, R = this.R; R[0] = 1 - 2 * (y * y + z * z); R[1] = 2 * (x * y - z * w); R[2] = 2 * (x * z + y * w); R[3] = 2 * (x * y + z * w); R[4] = 1 - 2 * (x * x + z * z); R[5] = 2 * (y * z - x * w); R[6] = 2 * (x * z - y * w); R[7] = 2 * (y * z + x * w); R[8] = 1 - 2 * (x * x + y * y); }
  get movil() { return this.estado === 'libre'; }
  despierta() { if (this.estado === 'quieto') { this.estado = 'libre'; this.sueño = 0; this.mueve = 0.02; } }
  /** Distancia de un punto del mundo a la cosa, y su salida en el espacio de la cosa (en `salida`). */
  dista(p) { v.copy(p).sub(this.p).applyQuaternion(qi.copy(this.q).invert()); let d = 9, a = 0, b = 0, c = 0; for (const f of this.formas) { const e = distancia(f, v.x, v.y, v.z); if (e < d) { d = e; a = N[0]; b = N[1]; c = N[2]; } } N[0] = a; N[1] = b; N[2] = c; return d; }
  /** Multiplica por la inversa de la inercia, en el mundo. */
  giro(x, y, z, s) { const R = this.R, I = this.ii, a = (R[0] * x + R[3] * y + R[6] * z) * I[0], b = (R[1] * x + R[4] * y + R[7] * z) * I[1], c = (R[2] * x + R[5] * y + R[8] * z) * I[2]; s[0] = R[0] * a + R[1] * b + R[2] * c; s[1] = R[3] * a + R[4] * b + R[5] * c; s[2] = R[6] * a + R[7] * b + R[8] * c; return s; }
}

const sa = [0, 0, 0], sb = [0, 0, 0];
export class Fisica {
  constructor(fijos) { this.fijos = fijos.map((f) => ({ ...f, co: Math.cos(f.yaw), se: Math.sin(f.yaw), radio: Math.hypot(...f.h), forma: { t: 'caja', c: [0, 0, 0], h: f.h } })); this.cuerpos = []; this.C = []; this.n = 0; this.alGolpe = () => {}; }
  mete(c) { if (!this.cuerpos.includes(c)) this.cuerpos.push(c); return c; }
  /** Despierta lo que esté tocando a este cuerpo: al quitarlo, lo de encima tiene que caer. */
  avisa(c) { for (const o of this.cuerpos) if (o !== c && o.p.distanceTo(c.p) < o.radio + c.radio + 0.01) o.despierta(); }
  #contacto(A, B, x, y, z, nx, ny, nz, hondo, de) {
    const c = (this.C[this.n++] ??= {}); c.A = A; c.B = B; c.nx = nx; c.ny = ny; c.nz = nz; c.de = de; c.ax = x - A.p.x; c.ay = y - A.p.y; c.az = z - A.p.z; if (B) { c.bx = x - B.p.x; c.by = y - B.p.y; c.bz = z - B.p.z; } c.jn = c.jt = 0;
    c.kn = this.#masa(c, nx, ny, nz); const u = this.#vel(c), vn = u[0] * nx + u[1] * ny + u[2] * nz; c.sesgo = Math.min(1.2, Math.max(0, hondo - 0.0006) * 28) + (vn < -0.35 ? -vn * Math.min(A.rebote, B?.rebote ?? 1) : 0); c.choca = -vn; c.hondo = hondo;
    c.roce = B ? Math.sqrt(A.roce * B.roce) : A.roce; A.toca++; if (B) B.toca++;
  }
  #masa(c, x, y, z) { const { A, B } = c; let k = 0; if (A.movil) { A.giro(c.ay * z - c.az * y, c.az * x - c.ax * z, c.ax * y - c.ay * x, sa); k += A.im + (sa[1] * c.az - sa[2] * c.ay) * x + (sa[2] * c.ax - sa[0] * c.az) * y + (sa[0] * c.ay - sa[1] * c.ax) * z; } if (B?.movil) { B.giro(c.by * z - c.bz * y, c.bz * x - c.bx * z, c.bx * y - c.by * x, sb); k += B.im + (sb[1] * c.bz - sb[2] * c.by) * x + (sb[2] * c.bx - sb[0] * c.bz) * y + (sb[0] * c.by - sb[1] * c.bx) * z; } return k > 0 ? 1 / k : 0; }
  #u = [0, 0, 0];
  #vel(c) { const { A, B } = c, u = this.#u; u[0] = A.v.x + A.w.y * c.az - A.w.z * c.ay; u[1] = A.v.y + A.w.z * c.ax - A.w.x * c.az; u[2] = A.v.z + A.w.x * c.ay - A.w.y * c.ax; if (B) { u[0] -= B.v.x + B.w.y * c.bz - B.w.z * c.by; u[1] -= B.v.y + B.w.z * c.bx - B.w.x * c.bz; u[2] -= B.v.z + B.w.x * c.by - B.w.y * c.bx; } return u; }
  #empuja(c, x, y, z) { const { A, B } = c; if (A.movil) { A.v.x += x * A.im; A.v.y += y * A.im; A.v.z += z * A.im; A.giro(c.ay * z - c.az * y, c.az * x - c.ax * z, c.ax * y - c.ay * x, sa); A.w.x += sa[0]; A.w.y += sa[1]; A.w.z += sa[2]; } if (B?.movil) { B.v.x -= x * B.im; B.v.y -= y * B.im; B.v.z -= z * B.im; B.giro(c.by * z - c.bz * y, c.bz * x - c.bx * z, c.bx * y - c.by * x, sb); B.w.x -= sb[0]; B.w.y -= sb[1]; B.w.z -= sb[2]; } }
  /** Contactos de un cuerpo con lo que no se mueve. */
  #conFijos(A, margen = 0.0015) {
    for (const F of this.fijos) {
      const dx = A.p.x - F.c[0], dy = A.p.y - F.c[1], dz = A.p.z - F.c[2]; if (Math.abs(dy) > F.h[1] + A.radio) continue; const lx = dx * F.co - dz * F.se, lz = dx * F.se + dz * F.co; if (Math.abs(lx) > F.h[0] + A.radio || Math.abs(lz) > F.h[2] + A.radio) continue;
      for (const a of A.puntos) { const R = A.R, x = R[0] * a[0] + R[1] * a[1] + R[2] * a[2] + dx, y = R[3] * a[0] + R[4] * a[1] + R[5] * a[2] + dy, z = R[6] * a[0] + R[7] * a[1] + R[8] * a[2] + dz, d = distancia(F.forma, x * F.co - z * F.se, y, x * F.se + z * F.co) - a[3]; if (d < margen) { const nx = N[0] * F.co + N[2] * F.se, nz = -N[0] * F.se + N[2] * F.co, ny = N[1]; this.#contacto(A, null, x + F.c[0] - nx * a[3], y + F.c[1] - ny * a[3], z + F.c[2] - nz * a[3], nx, ny, nz, -d, F.de); } }
    }
  }
  #entre(A, B) { // las bolitas de A contra las formas de B
    const S = B.R, R = A.R, dx = A.p.x - B.p.x, dy = A.p.y - B.p.y, dz = A.p.z - B.p.z;
    for (const a of A.puntos) {
      const x = R[0] * a[0] + R[1] * a[1] + R[2] * a[2] + dx, y = R[3] * a[0] + R[4] * a[1] + R[5] * a[2] + dy, z = R[6] * a[0] + R[7] * a[1] + R[8] * a[2] + dz; if (x * x + y * y + z * z > (B.radio + a[3]) ** 2) continue;
      const lx = S[0] * x + S[3] * y + S[6] * z, ly = S[1] * x + S[4] * y + S[7] * z, lz = S[2] * x + S[5] * y + S[8] * z; for (const f of B.formas) { const d = distancia(f, lx, ly, lz) - a[3]; if (d < 0.0015) { const nx = S[0] * N[0] + S[1] * N[1] + S[2] * N[2], ny = S[3] * N[0] + S[4] * N[1] + S[5] * N[2], nz = S[6] * N[0] + S[7] * N[1] + S[8] * N[2]; this.#contacto(A, B, x + B.p.x - nx * a[3], y + B.p.y - ny * a[3], z + B.p.z - nz * a[3], nx, ny, nz, -d, B.de); } }
    }
  }
  paso(dt) {
    let rapido = 0; for (const c of this.cuerpos) if (c.estado === 'libre') rapido = Math.max(rapido, c.v.length()); const n = lim(Math.ceil(rapido * dt / 0.011), 2, 8), h = dt / n; for (let i = 0; i < n; i++) this.#sub(h);
    for (const c of this.cuerpos) { c.golpeT -= dt; if (c.estado !== 'libre') continue; c.mueve = (c.mueve ?? 1) * 0.85 + (c.v.lengthSq() + c.w.lengthSq() * 0.01) * 0.15; if (c.mueve < 0.0022) { if (c.toca) c.sueño += dt; if (c.sueño > 0.35) { c.estado = 'quieto'; c.v.set(0, 0, 0); c.w.set(0, 0, 0); } } else c.sueño = 0; }
  }
  #sub(h) {
    const L = this.cuerpos; this.n = 0; for (const c of L) { c.gira(); c.toca = 0; if (c.estado === 'libre') c.v.y -= G * h; }
    for (let i = 0; i < L.length; i++) { const A = L[i]; if (A.estado === 'fuera') continue; if (A.movil) this.#conFijos(A);
      for (let j = i + 1; j < L.length; j++) { const B = L[j]; if (B.estado === 'fuera' || (!A.movil && !B.movil && !(A.estado === 'mano' && B.estado === 'quieto') && !(B.estado === 'mano' && A.estado === 'quieto')) || A.sin === B || B.sin === A) continue; const r = A.radio + B.radio; if (A.p.distanceToSquared(B.p) > r * r) continue; const n0 = this.n; this.#entre(A, B); this.#entre(B, A);
        if (this.n > n0) { // algo que se mueve despierta a lo que duerme
          const mueve = (c) => (c.estado === 'mano' ? c.v.lengthSq() > 0.002 : (c.mueve ?? 1) > 0.004); if (A.estado === 'quieto' && mueve(B)) A.despierta(); if (B.estado === 'quieto' && mueve(A)) B.despierta(); } } }
    for (let i = 0; i < this.n; i++) { const c = this.C[i]; if (c.choca > 0.12 && c.hondo > -0.0005) for (const X of [c.A, c.B]) if (X && X.golpeT <= 0) { X.golpeT = 0.07; this.alGolpe(X, c.choca, c.de, X === c.A ? c.B : c.A); } }
    for (let k = 0; k < 8; k++) for (let i = 0; i < this.n; i++) {
      const c = this.C[i]; if (!c.kn) continue; let u = this.#vel(c), vn = u[0] * c.nx + u[1] * c.ny + u[2] * c.nz, j = (c.sesgo - vn) * c.kn; const a = c.jn; c.jn = Math.max(0, a + j); j = c.jn - a; this.#empuja(c, c.nx * j, c.ny * j, c.nz * j);
      u = this.#vel(c); vn = u[0] * c.nx + u[1] * c.ny + u[2] * c.nz; const tx = u[0] - vn * c.nx, ty = u[1] - vn * c.ny, tz = u[2] - vn * c.nz, t = Math.sqrt(tx * tx + ty * ty + tz * tz); if (t < 1e-6) continue; const ex = tx / t, ey = ty / t, ez = tz / t, tope = Math.max(0, c.roce * c.jn - c.jt), f = Math.min(t * this.#masa(c, ex, ey, ez), tope); c.jt += f; this.#empuja(c, -ex * f, -ey * f, -ez * f);
    }
    for (const c of L) if (c.estado === 'libre') {
      const m = c.v.length(); if (m > 7) c.v.multiplyScalar(7 / m); const g = c.w.length(); if (g > 25) c.w.multiplyScalar(25 / g); c.p.addScaledVector(c.v, h); const { x, y, z, w } = c.q, W = c.w, k = h / 2; c.q.set(x + k * (W.x * w + W.y * z - W.z * y), y + k * (W.y * w + W.z * x - W.x * z), z + k * (W.z * w + W.x * y - W.y * x), w - k * (W.x * x + W.y * y + W.z * z)).normalize();
      c.v.multiplyScalar(Math.exp(-h * 0.12)); c.w.multiplyScalar(Math.exp(-h * (c.toca ? c.rueda : 0.3)));
    }
  }
  /** Lo que lleva la mano no atraviesa la mesa ni las baldas: lo saca. Devuelve lo que lo ha movido. */
  separa(c, s = w1.set(0, 0, 0)) {
    s.set(0, 0, 0); for (let k = 0; k < 5; k++) { this.n = 0; c.gira(); this.#conFijos(c, 0); let peor = null; for (let i = 0; i < this.n; i++) if (!peor || this.C[i].hondo > peor.hondo) peor = this.C[i]; if (!peor || peor.hondo < 0.0004) break; const d = peor.hondo; c.p.x += peor.nx * d; c.p.y += peor.ny * d; c.p.z += peor.nz * d; s.x += peor.nx * d; s.y += peor.ny * d; s.z += peor.nz * d; } this.n = 0; return s;
  }
}
