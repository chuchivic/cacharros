// ---- Polvo de derrumbe: fluido 2D de baja resolución (fluidos estables de Stam) ----
// La rejilla cubre el mundo desde (x0, y0) con celdas de lado cw; la fila de abajo apoya en el suelo.
// Campos: velocidad (u, v; v positivo hacia abajo), densidad de polvo d, calor q (explosiones) y textura n.
class DustField {
  constructor(nx, ny, x0, y0, cw) {
    this.nx = nx; this.ny = ny; this.x0 = x0; this.y0 = y0; this.cw = cw;
    const N = nx * ny, F = () => new Float32Array(N);
    this.u = F(); this.v = F(); this.u0 = F(); this.v0 = F();
    this.d = F(); this.d0 = F(); this.q = F(); this.q0 = F(); this.n = F(); this.n0 = F();
    this.p = F(); this.div = F(); this.cu = F(); this.sh = F(); this.sm = F();
    this.n.fill(0.5);
    this.wind = 0.15; this.heavy = 1; this.iters = 14; this.kH = 0.045; this.keep = 0.9992;
  }
  clear() { for (const k of ['u', 'v', 'd', 'q']) this[k].fill(0); this.n.fill(0.5); }
  // coordenadas del mundo → celda (fraccionaria)
  gx(x) { return (x - this.x0) / this.cw; }
  gy(y) { return (y - this.y0) / this.cw; }
  // nube: densidad con textura turbulenta y velocidad inicial (en unidades del mundo por paso)
  puff(x, y, amount, vx, vy, r, heat = 0) {
    const { nx, ny, d, u, v, q, n, cw } = this;
    const cx = this.gx(x), cy = this.gy(y), R = Math.max(1.2, r / cw), R2 = R * R;
    const i0 = Math.max(0, (cx - R * 2) | 0), i1 = Math.min(nx - 1, Math.ceil(cx + R * 2));
    const j0 = Math.max(0, (cy - R * 2) | 0), j1 = Math.min(ny - 1, Math.ceil(cy + R * 2));
    const ux = vx / cw, vy2 = vy / cw;
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const dx = i + 0.5 - cx, dy = j + 0.5 - cy, r2 = (dx * dx + dy * dy) / R2;
      if (r2 > 4) continue;
      const k = Math.exp(-r2 * 1.6), c = i + j * nx, rnd = Math.random();
      d[c] += amount * k * (0.55 + 0.9 * rnd);
      n[c] = n[c] * (1 - k) + rnd * k;
      u[c] += ux * k; v[c] += vy2 * k;
      if (heat) q[c] += heat * k;
    }
  }
  // onda expansiva: empuja el aire hacia fuera y levanta un anillo de polvo caliente
  blast(x, y, R, amount) {
    const { nx, ny, u, v, d, q, n, cw } = this;
    const cx = this.gx(x), cy = this.gy(y), Rc = R / cw;
    const i0 = Math.max(0, (cx - Rc) | 0), i1 = Math.min(nx - 1, Math.ceil(cx + Rc)), j0 = Math.max(0, (cy - Rc) | 0), j1 = Math.min(ny - 1, Math.ceil(cy + Rc));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const dx = i + 0.5 - cx, dy = j + 0.5 - cy, dd = Math.hypot(dx, dy) + 0.3;
      if (dd > Rc) continue;
      const f = 1 - dd / Rc, c = i + j * nx;
      u[c] += dx / dd * f * 3.2; v[c] += dy / dd * f * 3.2 - f * 0.6;
      const core = Math.exp(-(dd * dd) / (Rc * Rc * 0.08));
      d[c] += amount * (0.6 * core + 0.5 * f * f) * (0.6 + 0.8 * Math.random());
      q[c] += 1.6 * core;
      n[c] = Math.random();
    }
  }
  // un cuerpo en movimiento arrastra el aire que tiene debajo
  drag(x, y, r, vx, vy) {
    const { nx, ny, u, v, cw } = this;
    const cx = this.gx(x), cy = this.gy(y), R = Math.max(1, r / cw);
    const i0 = Math.max(0, (cx - R) | 0), i1 = Math.min(nx - 1, Math.ceil(cx + R)), j0 = Math.max(0, (cy - R) | 0), j1 = Math.min(ny - 1, Math.ceil(cy + R));
    const ux = vx / cw, vy2 = vy / cw;
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const dx = i + 0.5 - cx, dy = j + 0.5 - cy; if (dx * dx + dy * dy > R * R) continue;
      const c = i + j * nx; u[c] += (ux - u[c]) * 0.35; v[c] += (vy2 - v[c]) * 0.35;
    }
  }
  bnd(f, kind) { // 1: u, 2: v, 0: escalar. Suelo abajo; lados y cielo abiertos
    const { nx, ny } = this;
    for (let i = 0; i < nx; i++) {
      f[i] = f[i + nx]; // cielo
      const b = i + (ny - 1) * nx, a = b - nx;
      f[b] = kind == 2 ? 0 : kind == 1 ? f[a] * 0.6 : f[a];
    }
    for (let j = 0; j < ny; j++) { f[j * nx] = f[j * nx + 1]; f[j * nx + nx - 1] = f[j * nx + nx - 2]; }
  }
  advect(dst, src, u, v, kind) {
    const { nx, ny } = this;
    for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
      const c = i + j * nx;
      let x = i - u[c], y = j - v[c];
      if (x < 0.5) x = 0.5; else if (x > nx - 1.5) x = nx - 1.5;
      if (y < 0.5) y = 0.5; else if (y > ny - 1.5) y = ny - 1.5;
      const i0 = x | 0, j0 = y | 0, s1 = x - i0, t1 = y - j0, s0 = 1 - s1, t0 = 1 - t1, b = i0 + j0 * nx;
      dst[c] = s0 * (t0 * src[b] + t1 * src[b + nx]) + s1 * (t0 * src[b + 1] + t1 * src[b + nx + 1]);
    }
    this.bnd(dst, kind);
  }
  project() {
    const { nx, ny, u, v, p, div } = this;
    for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) { const c = i + j * nx; div[c] = -0.5 * (u[c + 1] - u[c - 1] + v[c + nx] - v[c - nx]); p[c] = 0; }
    this.bnd(div, 0); this.bnd(p, 0);
    for (let k = 0; k < this.iters; k++) {
      for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) { const c = i + j * nx; p[c] = (div[c] + p[c - 1] + p[c + 1] + p[c - nx] + p[c + nx]) * 0.25; }
      this.bnd(p, 0);
    }
    for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) { const c = i + j * nx; u[c] -= 0.5 * (p[c + 1] - p[c - 1]); v[c] -= 0.5 * (p[c + nx] - p[c - nx]); }
    this.bnd(u, 1); this.bnd(v, 2);
  }
  step() {
    const { nx, ny, u, v, d, q, cu } = this;
    const N = nx * ny, wind = this.wind / this.cw * 4, hv = this.heavy;
    // fuerzas: polvo denso que pesa (se arrastra por el suelo), polvo diluido que sube un poco, calor que sube, viento
    for (let j = 1; j < ny - 1; j++) {
      const alt = 1 - j / ny, wf = 0.25 + 0.75 * alt; // el viento sopla más fuerte en altura
      for (let i = 1; i < nx - 1; i++) {
        const c = i + j * nx, dd = d[c];
        v[c] += this.kH * hv * dd * (dd - 0.1) / (1 + 0.5 * dd) - 0.035 * q[c] - 0.0015 * Math.min(dd, 0.1);
        u[c] += (wind * wf - u[c]) * 0.0035 * (0.3 + Math.min(1, dd * 2));
        u[c] *= 0.997; v[c] *= 0.995;
      }
    }
    // confinamiento de vorticidad: mantiene los remolinos que dan textura a la nube
    for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) { const c = i + j * nx; cu[c] = 0.5 * (v[c + 1] - v[c - 1] - u[c + nx] + u[c - nx]); }
    const eps = 0.11;
    for (let j = 2; j < ny - 2; j++) for (let i = 2; i < nx - 2; i++) {
      const c = i + j * nx;
      if (d[c] < 0.01 && q[c] < 0.01) continue;
      const gxv = 0.5 * (Math.abs(cu[c + 1]) - Math.abs(cu[c - 1])), gyv = 0.5 * (Math.abs(cu[c + nx]) - Math.abs(cu[c - nx]));
      const L = Math.hypot(gxv, gyv) + 1e-5, w = cu[c];
      u[c] += eps * (gyv / L) * w; v[c] -= eps * (gxv / L) * w;
    }
    this.bnd(u, 1); this.bnd(v, 2);
    this.project();
    this.u0.set(u); this.v0.set(v);
    this.advect(u, this.u0, this.u0, this.v0, 1); this.advect(v, this.v0, this.u0, this.v0, 2);
    this.project();
    // transporta polvo, calor y textura
    this.d0.set(d); this.q0.set(q); this.n0.set(this.n);
    this.advect(d, this.d0, u, v, 0); this.advect(q, this.q0, u, v, 0); this.advect(this.n, this.n0, u, v, 0);
    // se diluye y se posa: lento cuando es denso, el calor se enfría deprisa
    let total = 0;
    for (let c = 0; c < N; c++) {
      const x = d[c] * this.keep - 0.00002; d[c] = x > 0 ? (x < 6 ? x : 6) : 0; q[c] *= 0.95; total += d[c];
      if (!(u[c] === u[c])) { u[c] = 0; v[c] = 0; d[c] = 0; } // NaN de seguridad
    }
    // difusión ligera: bordes suaves
    const sm = this.sm;
    sm.set(d);
    for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) { const c = i + j * nx; d[c] = sm[c] + 0.02 * (sm[c - 1] + sm[c + 1] + sm[c - nx] + sm[c + nx] - 4 * sm[c]); }
    this.total = total;
  }
  // pinta en un ImageData: sol desde la izquierda y autosombra. tono: color a la luz y color a la sombra
  render(img, [lr, lg, lb, sr, sg, sb]) {
    const { nx, ny, d, q, n, sh } = this, px = img.data;
    // sombra acumulada hacia el sol (arriba a la izquierda): barrido en diagonal
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      const c = i + j * nx;
      sh[c] = (i > 0 && j > 0) ? sh[c - nx - 1] * 0.9 + d[c - nx - 1] * 0.45 + (i > 1 ? d[c - 2] * 0.15 : 0) : d[c] * 0.3;
    }
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      const c = i + j * nx, o = c * 4;
      // densidad suavizada 3×3 con la textura turbulenta
      let dd = d[c];
      if (i > 0 && j > 0 && i < nx - 1 && j < ny - 1) dd = (4 * d[c] + d[c - 1] + d[c + 1] + d[c - nx] + d[c + nx]) * 0.125;
      const tex = 0.62 + 0.76 * n[c];
      const dens = dd * tex;
      if (dens < 0.004 && q[c] < 0.02) { px[o + 3] = 0; continue; }
      const light = Math.exp(-sh[c] * 0.42) * (0.8 + 0.4 * n[c]);
      const alt = j / ny, thin = Math.exp(-dens * 1.3);
      const m = light * (0.86 + 0.14 * thin); // el polvo fino deja pasar más luz
      let r = sr + (lr - sr) * m + 8 * alt * light, g = sg + (lg - sg) * m, b = sb + (lb - sb) * m;
      const h = q[c];
      if (h > 0.02) { const k = Math.min(1, h); r += 255 * k; g += 140 * k * k; b += 40 * k * k * k; }
      px[o] = r > 255 ? 255 : r; px[o + 1] = g > 255 ? 255 : g; px[o + 2] = b > 255 ? 255 : b;
      const a = (1 - Math.exp(-dens * 2.2) + Math.min(0.6, h * 0.5)) * Math.min(1, j / (ny * 0.2), i / 6 + 0.1, (nx - 1 - i) / 6 + 0.1); // arriba y a los lados se deshace: si no, se ve dónde acaba la rejilla
      px[o + 3] = (a > 0.96 ? 0.96 : a) * 255;
    }
  }
}
