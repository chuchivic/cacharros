// La sábana: la tela de Tela (../../tela/js/fisica.js, sin tocar) que además choca con un cuerpo que se mueve.
// El cuerpo llega de dos maneras a la vez:
//  - palos: cápsulas (cabeza, cuello, tronco, brazos, manos), con su sitio de antes y de ahora para que arrastren la tela.
//  - silueta: el recorte de la persona inflado, para que la tela se apoye en el pelo y en los hombros de verdad.
import { Tela, H } from '../../tela/js/fisica.js';

export const ANCHO = 1.62, ALTO = 1.72, DELANTE = .98;   // metros; DELANTE: lo que queda por delante de la coronilla
export const GRUESO = .095;                              // medio grosor de la silueta inflada
const HOLGURA = .012;
const ALGODON = { peso: .15, hilo: .92, encoge: .32, sesgo: .045, dobla: .007, cede: 1.05, roce: 1.1, aguanta: 1e6, memoria: .97 };

export class Sabana extends Tela {
  constructor(lado, coloca) {
    const cols = lado, rows = Math.round(lado * ALTO / ANCHO);
    super({ cols, rows, ancho: ANCHO, alto: ALTO, coloca });
    this.lado = lado; this.mojado = new Float32Array(this.cap); this.cerca = new Uint32Array(this.cap);
    this.mat = { ...ALGODON }; this.resto = 0; this.roza = 1; this.hueca = false; this.golpes = 0;
  }
  // Otra malla con la misma forma: así se puede bajar la calidad sin que se note
  static desde(t, lado) {
    const lee = (A, u, v, m) => { const a = Math.min(t.cols - 1.001, u / t.ancho * (t.cols - 1)), b = Math.min(t.rows - 1.001, v / t.alto * (t.rows - 1)), i = a | 0, j = b | 0, x = a - i, y = b - j, k = j * t.cols + i;
      return Array.from({ length: m }, (_, d) => (A[k * m + d] * (1 - x) + A[(k + 1) * m + d] * x) * (1 - y) + (A[(k + t.cols) * m + d] * (1 - x) + A[(k + t.cols + 1) * m + d] * x) * y); };
    const s = new Sabana(lado, (u, v) => lee(t.x, u, v, 3));
    for (let k = 0; k < s.N; k++) { const u = s.uv[k * 2], v = s.uv[k * 2 + 1]; s.v.set(lee(t.v, u, v, 3), k * 3); s.mojado[k] = lee(t.mojado, u, v, 1)[0]; }
    s.normales(); return s;
  }
  // Extendida en el aire, encima de la cabeza y algo ahuecada, con el largo de los hilos casi intacto
  lanza(x, y, z = 0) {
    const g = (Math.random() - .5) * .3, c = Math.cos(g), s = Math.sin(g), f1 = Math.random() * 6, f2 = Math.random() * 6;
    for (let k = 0; k < this.N; k++) {
      const u = this.uv[k * 2] - ANCHO / 2, v = this.uv[k * 2 + 1] - (ALTO - DELANTE), p = k * 3;
      this.x[p] = x + (u * c - v * s) * .97; this.x[p + 2] = z + (u * s + v * c) * .97;
      this.x[p + 1] = y + .035 * Math.sin(u * 6 + f1) + .035 * Math.sin(v * 5 + f2) + .1 * (u * u + v * v) - v * .12;
      this.v[p] = 0; this.v[p + 1] = -.4; this.v[p + 2] = 0;
    }
    this.ant.set(this.x); this.mojado.fill(0); this.arruga.fill(0); this.hueco.fill(0); this.dano.fill(0); this.agarres.clear(); this.anclas(); this.roza = 1; this.hueca = false; this.tiro = null; this.normales();
  }

  // cuerpo: { palos: [{a, b, a0, b0, ra, rb, on}], silueta: {d, w, h, x0, y0, paso, vx, vy} | null }
  mueve(dt, cuerpo, { soplo = 0, brisa = 0, t = 0 } = {}) {
    this.resto = Math.min(.034, this.resto + dt); const n = Math.min(20, Math.floor(this.resto / H)); if (n < 1) return 0; this.resto -= n * H;
    this.cuerpo = cuerpo; this.pasos = n;
    let agua = 0; const { mojado, N } = this, seca = Math.exp(-dt / 38); for (let k = 0; k < N; k++) agua += (mojado[k] *= seca); agua /= N; this.agua = agua;
    const M = this.mat; M.peso = ALGODON.peso * (1 + 2.6 * agua); M.dobla = ALGODON.dobla * (1 - .6 * agua); M.roce = ALGODON.roce * (1 + agua);
    this.viento(soplo, brisa, t, cuerpo); this.busca(n);
    if (this.tiro) { const { d, t } = this.tiro, q = Math.min(1, dt * 9), v = this.v; for (let p = 0; p < N * 3; p += 3) { v[p] += (d[0] - v[p]) * q; v[p + 1] += (d[1] - v[p + 1]) * q; v[p + 2] += (d[2] - v[p + 2]) * q * .5; } if ((this.tiro.t = t - dt) < 0) this.tiro = null; }
    this.avanza({ n, g: [0, -8.4, 0], mat: M, dedos: [], choque: true, vmax: 7, fuerza: 1 });
    return n;
  }
  // El aire que rodea cada punto. Soplar la infla desde dentro y la levanta.
  viento(soplo, brisa, t, cuerpo) {
    const { x, aire, N, uv } = this, c = cuerpo.cabeza || [0, 0, 0];
    let mx = 0, my = 0, mz = 0; if (soplo > 0) { for (let p = 0; p < N * 3; p += 3) { mx += x[p]; my += x[p + 1]; mz += x[p + 2]; } mx = (mx / N - c[0]) * 7; my = my / N - c[1]; mz = (mz / N - c[2] - .1) * 7; }
    const alza = 3.3 * Math.max(-.2, Math.min(1, 1 - (my + .3) / .42)); // cuanto más sube, menos la empuja: flota encima de ti
    for (let k = 0, p = 0; k < N; k++, p += 3) {
      const a = Math.sin(t * 1.3 + uv[k * 2] * 4 + uv[k * 2 + 1] * 2.3), b = Math.sin(t * 2.1 - uv[k * 2] * 3 + uv[k * 2 + 1] * 5);
      let X = brisa * a, Y = 0, Z = brisa * b;
      if (soplo > 0) {
        const dx = x[p] - c[0], dz = x[p + 2] - c[2], r = Math.sqrt(dx * dx + dz * dz) + .08, q = soplo * (1 + .35 * a + .25 * Math.sin(t * 17 + uv[k * 2 + 1] * 9));
        X += dx / r * 2.3 * q - mx; Z += dz / r * 2.3 * q - mz; Y += alza * q;
      }
      aire[p] = X; aire[p + 1] = Y; aire[p + 2] = Z;
    }
  }
  vecinos() { if (this.turno = !this.turno) super.vecinos(); } // quién roza con quién, un fotograma sí y otro no
  // Una vez por fotograma: qué palos le quedan cerca a cada punto (un bit por palo)
  busca() {
    const { x, v, N, cerca, cuerpo } = this, P = cuerpo.palos; cerca.fill(0, 0, N); if (this.hueca) return;
    for (let i = 0; i < P.length; i++) {
      const q = P[i]; if (!q.on) continue; const R = Math.max(q.ra, q.rb) + .07 + Math.max(dist(q.a, q.a0), dist(q.b, q.b0));
      const x0 = Math.min(q.a[0], q.b[0]) - R, x1 = Math.max(q.a[0], q.b[0]) + R, y0 = Math.min(q.a[1], q.b[1]) - R, y1 = Math.max(q.a[1], q.b[1]) + R, z0 = Math.min(q.a[2], q.b[2]) - R, z1 = Math.max(q.a[2], q.b[2]) + R;
      for (let k = 0, p = 0; k < N; k++, p += 3) if (x[p] > x0 && x[p] < x1 && x[p + 1] > y0 - 0 && x[p + 1] < y1 + Math.max(0, -v[p + 1] * .035) && x[p + 2] > z0 && x[p + 2] < z1) cerca[k] |= 1 << i;
    }
  }
  choques(f, M) {
    if (this.hueca) { this.paso_ = 0; return; }
    const { x, ant, we, N, cerca, mojado, cuerpo, pasos } = this, P = cuerpo.palos, S = cuerpo.silueta, s = this.paso_ = (this.paso_ || 0) % pasos + 1, e = s / pasos, mu = M.roce * this.roza, pg = Math.min(1, this.roza), ip = 1 / pasos;
    for (let i = 0; i < P.length; i++) {
      const q = P[i]; if (!q.on) continue; const { a, b, a0, b0, ra, rb } = q, bit = 1 << i;
      const ax = a0[0] + (a[0] - a0[0]) * e, ay = a0[1] + (a[1] - a0[1]) * e, az = a0[2] + (a[2] - a0[2]) * e;
      const bx = b0[0] + (b[0] - b0[0]) * e - ax, by = b0[1] + (b[1] - b0[1]) * e - ay, bz = b0[2] + (b[2] - b0[2]) * e - az, l2 = 1 / (bx * bx + by * by + bz * bz + 1e-9);
      const ux = (a[0] - a0[0]) * ip, uy = (a[1] - a0[1]) * ip, uz = (a[2] - a0[2]) * ip, wx = (b[0] - b0[0]) * ip - ux, wy = (b[1] - b0[1]) * ip - uy, wz = (b[2] - b0[2]) * ip - uz;
      for (let k = 0, p = 0; k < N; k++, p += 3) {
        if (!(cerca[k] & bit) || we[k] == 0) continue;
        const X = x[p] - ax, Y = x[p + 1] - ay, Z = x[p + 2] - az; let t = (X * bx + Y * by + Z * bz) * l2; t = t < 0 ? 0 : t > 1 ? 1 : t;
        const dx = X - bx * t, dy = Y - by * t, dz = Z - bz * t, d2 = dx * dx + dy * dy + dz * dz, r = ra + (rb - ra) * t + HOLGURA, pega = mojado[k] * .035 * pg; if (d2 > (r + pega) * (r + pega)) continue;
        const d = Math.sqrt(d2) + 1e-9, nx = dx / d, ny = dy / d, nz = dz / d; let pen = r - d;
        if (pen < 0) pen = Math.max(pen, -.0006 * mojado[k] * pg); else if (pen > .02) pen = .02;
        x[p] += nx * pen; x[p + 1] += ny * pen; x[p + 2] += nz * pen;
        const c = (pen > 0 ? pen : .0002) * mu + mojado[k] * 4e-4 * pg, vx = x[p] - ant[p] - ux - wx * t, vy = x[p + 1] - ant[p + 1] - uy - wy * t, vz = x[p + 2] - ant[p + 2] - uz - wz * t, vn = vx * nx + vy * ny + vz * nz, tx = vx - vn * nx, ty = vy - vn * ny, tz = vz - vn * nz, tt = Math.sqrt(tx * tx + ty * ty + tz * tz);
        if (tt > 1e-9) { const m = Math.min(1, c / tt); x[p] -= tx * m; x[p + 1] -= ty * m; x[p + 2] -= tz * m; }
      }
    }
    if (!S || (s & 1)) return; // la silueta, cada dos pasos
    const { d: D, w, h, x0, y0, paso } = S, ih = 1 / paso, G = GRUESO + HOLGURA, vx0 = S.vx * H * 2, vy0 = S.vy * H * 2;
    for (let k = 0, p = 0; k < N; k++, p += 3) {
      const Z = x[p + 2]; if (Z > G || Z < -G || we[k] == 0) continue;
      const a = (x[p] - x0) * ih, b = (y0 - x[p + 1]) * ih; if (a < 0 || b < 0 || a >= w - 1.01) continue; const B = Math.min(b, h - 1.01); // por debajo de la pantalla el cuerpo sigue
      const i = a | 0, j = B | 0, u = a - i, v = B - j, o = j * w + i, d0 = D[o], d1 = D[o + 1], d2 = D[o + w], d3 = D[o + w + 1];
      const dd = (d0 + (d1 - d0) * u) * (1 - v) + (d2 + (d3 - d2) * u) * v + HOLGURA; if (dd <= 0) continue;
      let gx = ((d1 - d0) * (1 - v) + (d3 - d2) * v) * ih, gy = -((d2 - d0) * (1 - u) + (d3 - d1) * u) * ih; const gl = Math.sqrt(gx * gx + gy * gy) + 1e-6; gx /= gl; gy /= gl;
      const q = Math.max(0, G - dd), r = Math.sqrt(q * q + Z * Z); if (r >= G) continue;
      const pen = Math.min(.01, G - r), ir = 1 / (r + 1e-6), nx = -gx * q * ir, ny = -gy * q * ir, nz = r < 1e-4 ? 1 : Z * ir;
      x[p] += nx * pen; x[p + 1] += ny * pen; x[p + 2] += nz * pen;
      const X = x[p] - ant[p] - vx0 * .5, Y = x[p + 1] - ant[p + 1] - vy0 * .5, W = x[p + 2] - ant[p + 2], vn = X * nx + Y * ny + W * nz, tx = X - vn * nx, ty = Y - vn * ny, tz = W - vn * nz, tt = Math.sqrt(tx * tx + ty * ty + tz * tz);
      if (tt > 1e-9) { const m = Math.min(1, pen * mu * .8 / tt); x[p] -= tx * m; x[p + 1] -= ty * m; x[p + 2] -= tz * m; }
    }
  }

  // Un manotazo: empuja lo que hay alrededor de la mano. Si es fuerte, la sábana deja de agarrarse al cuerpo y sale volando.
  manotazo(c, vel, fuerte) {
    const { x, v, N } = this, R = fuerte ? .6 : .24, l = Math.hypot(...vel) || 1, m = Math.min(4.2, l), d = vel.map(q => q / l * m); if (fuerte) { d[1] = Math.max(d[1], 0) + 1.7; d[2] += .9; this.roza = .02; this.tiro = { d, t: .3 }; }
    for (let k = 0, p = 0; k < N; k++, p += 3) { const q = Math.exp(-((x[p] - c[0]) ** 2 + (x[p + 1] - c[1]) ** 2 + (x[p + 2] - c[2]) ** 2) / (R * R)) * (fuerte ? 1 : .5), s = fuerte ? .45 + .55 * q : q; for (let i = 0; i < 3; i++) v[p + i] += (d[i] - v[p + i]) * s; }
  }
  // Cuánta tela tapa la cara (0 a 1)
  tapa(c, r = .085) { const { x, N } = this; let n = 0; for (let p = 0; p < N * 3; p += 3) if (x[p + 2] > c[2] && (x[p] - c[0]) ** 2 + (x[p + 1] - c[1]) ** 2 < r * r) n++; return Math.min(1, n * (ANCHO / this.cols) ** 2 / (Math.PI * r * r * .8)); }
  empapa(X, Y, r, q) { const { x, mojado, N } = this; for (let k = 0, p = 0; k < N; k++, p += 3) { const d = ((x[p] - X) ** 2 + (x[p + 1] - Y) ** 2) / (r * r); if (d < 1) mojado[k] = Math.min(1, mojado[k] + q * (1 - d)); } }
  meneo() { const { v, N } = this; let s = 0; for (let p = 0; p < N * 3; p += 9) s += Math.min(6, Math.sqrt(v[p] ** 2 + v[p + 1] ** 2 + v[p + 2] ** 2)); return s / (N / 3); }
}
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
