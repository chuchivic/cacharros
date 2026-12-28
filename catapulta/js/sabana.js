// La sábana: pocos puntos y pocos hilos, prima pequeña de la de Tela. Cuatro esquinas atadas y un puño que
// envuelve lo que lleva dentro. Al soltar, el puño acelera en línea recta y la tela se queda atrás dando el latigazo.
export class Sabana {
  constructor({ cols = 15, rows = 13, ancho = 1.72, alto = 1.34, esquinas }) {
    const n = this.n = cols * rows; Object.assign(this, { cols, rows, ancho, alto, esquinas });
    this.x = new Float32Array(n * 3); this.ant = new Float32Array(n * 3); this.uv = new Float32Array(n * 2); this.w = new Float32Array(n).fill(1);
    const [A, B, C, D] = esquinas; // lejos-izq, lejos-der, cerca-izq, cerca-der
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
      const k = j * cols + i, u = i / (cols - 1), v = j / (rows - 1); this.uv[k * 2] = u; this.uv[k * 2 + 1] = 1 - v;
      for (let d = 0; d < 3; d++) this.x[k * 3 + d] = (A[d] * (1 - u) + B[d] * u) * (1 - v) + (C[d] * (1 - u) + D[d] * u) * v;
      this.x[k * 3 + 1] -= .5 * Math.sin(u * Math.PI) * Math.sin(v * Math.PI);
    }
    this.ant.set(this.x);
    this.esq = [0, cols - 1, (rows - 1) * cols, n - 1]; for (const k of this.esq) this.w[k] = 0;
    const H = [], une = (a, b, f) => H.push([a, b, Math.hypot((this.uv[a * 2] - this.uv[b * 2]) * ancho, (this.uv[a * 2 + 1] - this.uv[b * 2 + 1]) * alto), f]);
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
      const k = j * cols + i;
      if (i < cols - 1) une(k, k + 1, 0); if (j < rows - 1) une(k, k + cols, 0);
      if (i < cols - 1 && j < rows - 1) { une(k, k + cols + 1, 1); une(k + 1, k + cols, 1); }
      if (i < cols - 2) une(k, k + 2, 2); if (j < rows - 2) une(k, k + 2 * cols, 2);
    }
    this.h = H; this.puno = [];
    for (let k = 0; k < n; k++) { const a = (this.uv[k * 2] - .5) * ancho, b = (this.uv[k * 2 + 1] - .5) * alto, l = Math.hypot(a, b); if (l < .3) this.puno.push([k, a, b, l]); }
  }
  // bola: { p, r } o null; f: hacia dónde sale (el puño va por detrás); cogida: si el puño la envuelve
  avanza(dt, bola, f, cogida, aire) {
    const { x, ant, w, n } = this, S = 8, h = dt / S, fr = Math.exp(-1.6 * h);
    let e1, e2; if (cogida) { e1 = Math.hypot(f[0], f[2]) > .01 ? [-f[2], 0, f[0]] : [1, 0, 0]; const l = Math.hypot(...e1); e1 = e1.map(q => q / l); e2 = [e1[1] * f[2] - e1[2] * f[1], e1[2] * f[0] - e1[0] * f[2], e1[0] * f[1] - e1[1] * f[0]]; }
    for (let s = 0; s < S; s++) {
      for (let k = 0, p = 0; k < n; k++, p += 3) {
        if (!w[k]) continue;
        for (let d = 0; d < 3; d++) {
          let v = (x[p + d] - ant[p + d]) * fr; const m = 30 * h; if (v > m) v = m; else if (v < -m) v = -m;
          ant[p + d] = x[p + d]; x[p + d] += v + (d == 1 ? -9.8 : d == 2 ? aire * Math.sin(k * .31 + aire * 3) : 0) * h * h;
        }
      }
      if (cogida) for (const [k, a, b, l] of this.puno) { // cada punto del puño se pega a la parte de atrás
        const g = Math.min(1.12, l / bola.r), c = -Math.cos(g) * (bola.r + .03), q = l > 1e-5 ? Math.sin(g) * (bola.r + .03) / l : 0, p = k * 3;
        for (let d = 0; d < 3; d++) x[p + d] = bola.p[d] + f[d] * c + e1[d] * a * q + e2[d] * b * q;
      }
      for (let i = 0; i < 4; i++) { // las gomas de las esquinas ceden hacia donde se tira
        const p = this.esq[i] * 3, E = this.esquinas[i], c = bola && cogida ? bola.p : E, dx = c[0] - E[0], dy = c[1] - E[1], dz = c[2] - E[2], l = Math.hypot(dx, dy, dz) + 1e-6, q = Math.max(0, l - .95) * .42 / l;
        x[p] = E[0] + dx * q; x[p + 1] = E[1] + dy * q; x[p + 2] = E[2] + dz * q;
      }
      const H = this.h;
      for (let i = 0, m = H.length; i < m; i++) {
        const e = H[s & 1 ? m - 1 - i : i], a = e[0], b = e[1], W = w[a] + w[b]; if (!W) continue;
        const p = a * 3, q = b * 3, dx = x[q] - x[p], dy = x[q + 1] - x[p + 1], dz = x[q + 2] - x[p + 2], l = Math.sqrt(dx * dx + dy * dy + dz * dz) + 1e-9, C = l - e[2];
        const k = (e[3] == 0 ? (C > 0 ? .9 : .35) : e[3] == 1 ? .12 : .05) * C / (l * W), ca = k * w[a], cb = k * w[b];
        x[p] += dx * ca; x[p + 1] += dy * ca; x[p + 2] += dz * ca; x[q] -= dx * cb; x[q + 1] -= dy * cb; x[q + 2] -= dz * cb;
      }
      if (bola) { const r = bola.r + .03; for (let k = 0, p = 0; k < n; k++, p += 3) {
        if (!w[k]) continue; const dx = x[p] - bola.p[0], dy = x[p + 1] - bola.p[1], dz = x[p + 2] - bola.p[2], l = Math.sqrt(dx * dx + dy * dy + dz * dz);
        if (l < r && l > 1e-6) { const q = r / l; x[p] = bola.p[0] + dx * q; x[p + 1] = bola.p[1] + dy * q; x[p + 2] = bola.p[2] + dz * q; }
      } }
    }
  }
}
