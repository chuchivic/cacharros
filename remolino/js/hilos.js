// Los hilos de óleo que se estiran al despegar la espátula o el dedo. Aquí van su forma, cuándo se rompen y cómo caen; la pintura que llevan
// la quita y la devuelve pasta.js (`saca`, `tira` y `cae`), así que no aparece ni se pierde nada. Coordenadas de la losa, en metros.
import * as THREE from 'three';
import { MM } from './pasta-medidas.js'; import { oleo } from './cosas.js';
const N = 48, AROS = 12, LADOS = 7, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), mez = (a, b, t) => a + (b - a) * t;
export class Hilos {
  /** manda: encargos al obrero · altura(x, z) en mm · punto(x, z) en la rejilla, y sitio(i, j) al revés · ancla(u, local, sale): dónde está ahora ese punto del utensilio · alRomper(u) */
  constructor(o) {
    Object.assign(this, o); this.L = []; this.id = 0; const n = N * AROS * LADOS, id = []; this.p = new Float32Array(n * 3); this.n = new Float32Array(n * 3); this.c = new Float32Array(n * 3);
    for (let h = 0; h < N; h++) for (let j = 0; j < AROS - 1; j++) for (let i = 0; i < LADOS; i++) { const a = (h * AROS + j) * LADOS + i, b = (h * AROS + j) * LADOS + (i + 1) % LADOS; id.push(a, b, a + LADOS, b, b + LADOS, a + LADOS); }
    const g = this.g = new THREE.BufferGeometry(); g.setIndex(id); for (const [k, a] of [['position', this.p], ['normal', this.n], ['color', this.c]]) g.setAttribute(k, new THREE.BufferAttribute(a, 3).setUsage(THREE.DynamicDrawUsage)); g.setDrawRange(0, 0);
    this.malla = new THREE.Mesh(g, oleo({ side: THREE.DoubleSide })); this.malla.frustumCulled = false; this.t1 = V(); this.t2 = V(); this.t3 = V(); this.q = V();
  }
  /** Al despegarse. x, z: último sitio donde tocó; giro y ancho: los del filo. */
  nace(u, { x, z, giro, ancho, largo }, dureza) {
    const dedo = ancho < 20, n = dedo ? 3 : 8, c = Math.cos(giro), s = Math.sin(giro), m = MM / 1000;
    for (let i = 0; i < n && this.L.length < N / 2; i++) {
      const p = ((i + 0.5) / n * 2 - 1) * 0.92 + (Math.random() - 0.5) * 0.16, q = (Math.random() - 0.5) * 1.5, a = p * ancho * m, b = q * largo * m, X = x + a * c - b * s, Z = z + a * s + b * c, mm = this.altura(X, Z); if (mm < 0.2) continue;
      const f = Math.min(1, 0.3 + mm / 3.5) * mez(0.75, 1.1, Math.random()), id = ++this.id, [px, py] = this.punto(X, Z), local = dedo ? V(p * 0.004, 0.001, 0) : V(p * 0.0145, 0.0015, 0.003 + Math.random() * 0.007);
      this.L.push({ id, u, local, x: X, z: Z, px, py, dur: dureza, da: f * mez(0.075, 0.02, dureza) * mez(0.55, 1.3, Math.random()), pico: f * (3 + 7 * dureza), hecho: 0, r: 0, max: 0, t: 0, donde: mez(0.4, 0.68, Math.random()), col: Math.min(47, Math.max(0, (p * 0.5 + 0.5) * 48 | 0)), rota: null });
      this.manda({ que: 'saca', id, x: px, y: py, util: u.id, col: this.L.at(-1).col, v: 260 * f });
    }
  }
  /** Lo que contesta el obrero: de cuánta pintura es cada hilo y de qué color abajo y arriba. */
  llega(R) { for (const { id, v, abajo, arriba } of R) { const h = this.L.find((x) => x.id === id); if (h) { h.abajo = abajo; h.arriba = arriba; h.r = Math.min(0.0017, 1.3 * Math.sqrt(v * MM * MM / Math.PI / Math.max(8, h.da * 1000)) / 1000); } } }
  /** El utensilio vuelve a tocar, o desaparece: sus hilos caen ya donde están. */
  corta(u) { this.L = this.L.filter((h) => { if (h.u !== u) return true; this.cae(h, h.px, h.py, 1); return false; }); }
  vacia() { this.L = []; }
  cae(h, x2, y2, parte) { this.manda({ que: 'cae', id: h.id, x: h.px, y: h.py, x2, y2, parte, util: h.u.id, col: h.col }); }
  actualiza(dt) {
    let k = 0; this.L = this.L.filter((h) => {
      [h.x, h.z] = this.sitio(h.px, h.py); /* la losa puede estar girando */ h.t += dt; const A = this.t1.set(h.x, this.altura(h.x, h.z) / 1000 - 0.0006, h.z), B = this.ancla(h.u, h.local, this.t2), d = A.distanceTo(B); h.max = Math.max(h.max, d);
      if (!h.rota) {
        // la base sube con el tirón, hasta donde aguante
        const va = h.pico * Math.min(1, d * 1000 / (h.pico * 1.5 + 0.1)); if (va - h.hecho > 0.2) { this.manda({ que: 'tira', x: h.px, y: h.py, mm: va - h.hecho, r: mez(10, 5.5, h.dur) }); h.hecho = va; }
        const vida = mez(1.6, 5, h.dur); if (d < h.da && h.t < vida) { if (h.abajo) this.dibuja(k++, h, A, B, 0, 1, h.r, Math.sqrt(Math.max(0, h.max * h.max - d * d)) * 0.45); return true; }
        if (h.hecho < h.pico * 0.8) this.manda({ que: 'tira', x: h.px, y: h.py, mm: h.pico * 0.8 - h.hecho, r: mez(10, 5.5, h.dur) });
        const M = V().lerpVectors(A, B, h.donde), dx = B.x - A.x + (Math.random() - 0.5) * 0.01, dz = B.z - A.z + (Math.random() - 0.5) * 0.01, l = Math.hypot(dx, dz) || 1, cae = d * h.donde * mez(0.75, 0.16, h.dur); h.rota = { t: 0, M, fin: V(h.x + dx / l * cae, 0, h.z + dz / l * cae) }; this.alRomper(h.u, h.r);
      }
      // roto: abajo se vence hacia un lado y arriba se encoge hacia la hoja
      const R = h.rota; R.t += dt / mez(0.26, 0.34, h.dur); const e = Math.min(1, R.t), f = this.t3; if (h.abajo) {
        const alto = Math.max(A.y + 0.001, this.altura(R.fin.x, R.fin.z) / 1000 + 0.001); f.set(mez(R.M.x, R.fin.x, e * e), mez(R.M.y, alto, e * e), mez(R.M.z, R.fin.z, e * e)); this.dibuja(k++, h, A, f, 0, 0.5, h.r, -0.25 * A.distanceTo(f) * e * (1 - e)); const F = V(B.x, B.y - 0.003, B.z).sub(R.M).multiplyScalar(1 - (1 - e) ** 2).add(R.M); this.dibuja(k++, h, F, B, 0.5, 1, h.r, 0); }
      if (R.t < 1) return true; const [x2, y2] = this.punto(R.fin.x, R.fin.z); this.cae(h, x2, y2, h.donde); return false;
    });
    this.g.setDrawRange(0, k * (AROS - 1) * LADOS * 6); if (k) for (const a of ['position', 'normal', 'color']) this.g.attributes[a].needsUpdate = true;
  }
  /** Un tubo de A a B. s0..s1 es la parte del hilo que se ve: ancho en las puntas pegadas (0 y 1) y fino por el medio. */
  dibuja(k, h, A, B, s0, s1, r, comba) {
    if (k >= N) return; const D = this.q.subVectors(B, A), l = D.length() || 1e-4, fino = Math.min(1, Math.sqrt(0.012 / Math.max(l / (s1 - s0), 0.004))), { p, n, c } = this, dx = D.x / l, dy = D.y / l, dz = D.z / l; let ax = dz, az = -dx, q = Math.hypot(ax, az); if (q < 1e-3) { ax = 1; az = 0; } else { ax /= q; az /= q; } const bx = dy * az, by = dz * ax - dx * az, bz = -dy * ax;
    for (let j = 0; j < AROS; j++) {
      const t = j / (AROS - 1), s = mez(s0, s1, t), X = A.x + D.x * t, Y = A.y + D.y * t - comba * 4 * t * (1 - t), Z = A.z + D.z * t, m = l / (s1 - s0) * 1000, punta = (s0 > 0 ? Math.min(1, t * 5 + 0.05) : 1) * (s1 < 1 ? Math.min(1, (1 - t) * 5 + 0.05) : 1), R = r * (fino * 0.7 + 1.7 * Math.exp(-s * m / 3.2) + 1.2 * Math.exp(-(1 - s) * m / 2.6)) * punta;
      for (let i = 0; i < LADOS; i++) { const w = i / LADOS * 6.2832, C = Math.cos(w), S = Math.sin(w), nx = ax * C + bx * S, ny = by * S, nz = az * C + bz * S, o = ((k * AROS + j) * LADOS + i) * 3; p[o] = X + nx * R; p[o + 1] = Y + ny * R; p[o + 2] = Z + nz * R; n[o] = nx; n[o + 1] = ny; n[o + 2] = nz; for (let b = 0; b < 3; b++) c[o + b] = mez(h.abajo[b], h.arriba[b], s); }
    }
  }
}
