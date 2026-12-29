// ---- Fluido estable (Jos Stam) con temperatura y humo ----
class Fire {
  constructor(nx, ny) {
    this.nx = nx; this.ny = ny;
    const n = nx * ny, F = () => new Float32Array(n);
    this.u = F(); this.v = F(); this.u0 = F(); this.v0 = F();
    this.T = F(); this.T0 = F(); this.D = F(); this.D0 = F();
    this.p = F(); this.dv = F(); this.curl = F(); this.noise = F();
    this.solid = new Uint8Array(n);
    this.P = { buoy: 1, vort: 1, cool: 1, wind: 0 };
    this.emitters = []; this.t = 0;
    for (let i = 0; i < n; i++) this.noise[i] = Math.random();
    this.floor();
  }
  floor() { const { nx, ny } = this; for (let i = 0; i < nx; i++) this.solid[i + (ny - 1) * nx] = 1; }
  clear() {
    for (const a of [this.u, this.v, this.T, this.D, this.p]) a.fill(0);
    this.solid.fill(0); this.floor(); this.emitters = []; this.t = 0;
  }
  rect(x0, y0, x1, y1, val = 1) { // coordenadas normalizadas (y hacia abajo)
    const { nx, ny } = this;
    const i0 = Math.max(1, Math.round(x0 * nx)), i1 = Math.min(nx - 2, Math.round(x1 * nx));
    const j0 = Math.max(1, Math.round(y0 * ny)), j1 = Math.min(ny - 1, Math.round(y1 * ny));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) this.solid[i + j * nx] = val;
  }
  disc(cx, cy, r, fn) { // cx,cy,r en celdas
    const { nx, ny } = this;
    const i0 = Math.max(1, Math.floor(cx - r)), i1 = Math.min(nx - 2, Math.ceil(cx + r));
    const j0 = Math.max(1, Math.floor(cy - r)), j1 = Math.min(ny - 2, Math.ceil(cy + r));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const d = Math.hypot(i - cx, j - cy); if (d <= r) fn(i + j * nx, 1 - d / r, i - cx, j - cy);
    }
  }
  emit(dt) {
    const { nx, ny, T, D, v, u, solid, noise } = this;
    for (const e of this.emitters) {
      let k = e.k ?? 1;
      if (e.decay) { k = Math.max(0, 1 - (this.t - (e.t0 || 0)) / e.decay); k = k * k; if (k <= 0) continue; }
      const i0 = Math.max(1, Math.round((e.x - e.w / 2) * nx)), i1 = Math.min(nx - 2, Math.round((e.x + e.w / 2) * nx));
      const j0 = Math.max(1, Math.round((e.y - e.h) * ny)), j1 = Math.min(ny - 2, Math.round(e.y * ny));
      const wspan = Math.max(1, i1 - i0);
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
        const c = i + j * nx; if (solid[c]) continue;
        const edge = Math.sin(Math.PI * (i - i0 + 0.5) / (wspan + 1));
        const fl = (0.55 + 0.45 * Math.sin(this.t * (6 + 9 * noise[c]) + noise[c] * 40)) * (e.steady ? 0.4 : 1) + (e.steady ? 0.6 : 0);
        const tt = e.T * k * edge * fl;
        if (T[c] < tt) T[c] = tt;
        D[c] += e.D * k * edge * dt;
        const up = e.up * k * edge;
        if (v[c] > -up) v[c] = -up;
        if (e.side) u[c] += e.side * dt;
      }
    }
  }
  forces(dt) {
    const { nx, ny, u, v, T, D, solid, curl, P } = this;
    const bf = 60 * P.buoy, wf = P.wind * 45, eps = 7 * P.vort;
    for (let j = 1; j < ny - 1; j++) {
      const air = 1 - j / ny; // el viento sopla más arriba
      for (let i = 1; i < nx - 1; i++) {
        const c = i + j * nx; if (solid[c]) continue;
        v[c] -= dt * (bf * T[c] - 6 * D[c]);
        if (wf) u[c] += (wf * (0.35 + 0.65 * air) - u[c]) * 0.6 * dt;
        curl[c] = 0.5 * ((v[c + 1] - v[c - 1]) - (u[c + nx] - u[c - nx]));
      }
    }
    if (eps > 0) for (let j = 2; j < ny - 2; j++) for (let i = 2; i < nx - 2; i++) {
      const c = i + j * nx; if (solid[c]) continue;
      const gx = 0.5 * (Math.abs(curl[c + 1]) - Math.abs(curl[c - 1])), gy = 0.5 * (Math.abs(curl[c + nx]) - Math.abs(curl[c - nx]));
      const l = Math.hypot(gx, gy) + 1e-5, w = curl[c];
      u[c] += dt * eps * (gy / l) * w;
      v[c] -= dt * eps * (gx / l) * w;
    }
  }
  border(a, zero) {
    const { nx, ny } = this;
    for (let i = 0; i < nx; i++) a[i] = zero ? 0 : a[i + nx];
    for (let j = 0; j < ny; j++) { a[j * nx] = zero ? 0 : a[j * nx + 1]; a[j * nx + nx - 1] = zero ? 0 : a[j * nx + nx - 2]; }
  }
  advect(dst, src, dt, zero) {
    const { nx, ny, u, v, solid } = this;
    const xm = nx - 1.5, ym = ny - 1.5;
    for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
      const c = i + j * nx;
      if (solid[c]) { dst[c] = 0; continue; }
      let x = i - dt * u[c], y = j - dt * v[c];
      if (x < 0.5) x = 0.5; else if (x > xm) x = xm;
      if (y < 0.5) y = 0.5; else if (y > ym) y = ym;
      const i0 = x | 0, j0 = y | 0, tx = x - i0, ty = y - j0, b = i0 + j0 * nx;
      dst[c] = (1 - ty) * ((1 - tx) * src[b] + tx * src[b + 1]) + ty * ((1 - tx) * src[b + nx] + tx * src[b + nx + 1]);
    }
    this.border(dst, zero);
  }
  project(iters) {
    const { nx, ny, u, v, p, dv, solid } = this;
    for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
      const c = i + j * nx;
      dv[c] = solid[c] ? 0 : -0.5 * (u[c + 1] - u[c - 1] + v[c + nx] - v[c - nx]);
    }
    for (let it = 0; it < iters; it++) {
      for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
        const c = i + j * nx; if (solid[c]) continue;
        let s = 0, k = 4;
        if (solid[c - 1]) k--; else s += p[c - 1];
        if (solid[c + 1]) k--; else s += p[c + 1];
        if (solid[c - nx]) k--; else s += p[c - nx];
        if (solid[c + nx]) k--; else s += p[c + nx];
        if (k) p[c] = (dv[c] + s) / k;
      }
    }
    for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
      const c = i + j * nx;
      if (solid[c]) { u[c] = 0; v[c] = 0; continue; }
      const pc = p[c];
      const pl = solid[c - 1] ? pc : p[c - 1], pr = solid[c + 1] ? pc : p[c + 1];
      const pu = solid[c - nx] ? pc : p[c - nx], pd = solid[c + nx] ? pc : p[c + nx];
      u[c] -= 0.5 * (pr - pl); v[c] -= 0.5 * (pd - pu);
      if (solid[c - 1] && u[c] < 0) u[c] = 0; if (solid[c + 1] && u[c] > 0) u[c] = 0;
      if (solid[c - nx] && v[c] < 0) v[c] = 0; if (solid[c + nx] && v[c] > 0) v[c] = 0;
    }
    this.border(u); this.border(v);
  }
  step(dt, iters = 20) {
    const { P } = this;
    this.t += dt;
    this.emit(dt);
    this.forces(dt);
    this.project(Math.ceil(iters / 2));
    this.u0.set(this.u); this.v0.set(this.v);
    this.advect(this.u, this.u0, dt); this.advect(this.v, this.v0, dt);
    this.project(iters);
    this.T0.set(this.T); this.D0.set(this.D);
    this.advect(this.T, this.T0, dt, true); this.advect(this.D, this.D0, dt, true);
    // enfriamiento: el fuego que se enfría deja humo
    const { T, D } = this, n = T.length;
    const kc = Math.exp(-1.25 * P.cool * dt), kd = Math.exp(-0.07 * dt);
    for (let c = 0; c < n; c++) {
      const t0 = T[c];
      if (t0 > 0.002) { const t1 = t0 * kc; T[c] = t1; D[c] += (t0 - t1) * 0.32; } else T[c] = 0;
      const d = D[c] * kd; D[c] = d > 4 ? 4 : d;
    }
  }
}

// una bola de fuego que se abre (cx, cy en celdas)
function revienta(f, cx, cy) {
  f.disc(cx, cy, Math.min(f.nx, f.ny) * 0.14, (c, w, dx, dy) => { if (f.solid[c]) return; f.T[c] = 2.0 * w + 0.4; f.D[c] = 2.2 * w; const l = Math.hypot(dx, dy) + 1e-3; f.u[c] = dx / l * 70 * w; f.v[c] = dy / l * 50 * w - 40 * w; });
}
const SCENES = {
  hoguera: { name: 'Hoguera', la: 'la hoguera', pot: [0.5, 0.67], P: { wind: 0, buoy: 1, vort: 1, cool: 1 }, setup(f) {
    f.rect(0.36, 0.93, 0.64, 0.955); f.rect(0.41, 0.9, 0.59, 0.925);
    f.emitters.push({ x: 0.5, y: 0.9, w: 0.22, h: 0.07, T: 1.35, D: 0.45, up: 26 });
  } },
  vela: { name: 'Vela', la: 'la vela', P: { wind: 0, buoy: 0.8, vort: 0.25, cool: 1.6 }, setup(f) {
    f.rect(0.475, 0.62, 0.525, 1);
    f.emitters.push({ x: 0.5, y: 0.605, w: 0.028, h: 0.045, T: 1.25, D: 0.05, up: 15, steady: true });
  } },
  chimenea: { name: 'Chimenea', la: 'la chimenea', P: { wind: 0.45, buoy: 0.9, vort: 1.1, cool: 1.4 }, setup(f) {
    f.rect(0.18, 0.42, 0.25, 1); f.rect(0.0, 0.9, 1, 1);
    f.emitters.push({ x: 0.215, y: 0.41, w: 0.05, h: 0.03, T: 0.6, D: 4, up: 18, steady: true });
  } },
  explosion: { name: 'Explosión', la: 'la explosión', P: { wind: 0, buoy: 1.2, vort: 1.4, cool: 0.8 }, setup(f) {
    revienta(f, f.nx * 0.5, f.ny * 0.84);
  } },
  dos: { name: 'Dos fuegos', la: 'dos fuegos', P: { wind: 0, buoy: 1, vort: 1.2, cool: 1 }, setup(f) {
    f.emitters.push({ x: 0.36, y: 0.97, w: 0.12, h: 0.04, T: 1.1, D: 0.2, up: 20 });
    f.emitters.push({ x: 0.64, y: 0.97, w: 0.12, h: 0.04, T: 1.1, D: 0.2, up: 20 });
  } },
  cerilla: { name: 'Cerilla', la: 'la cerilla', P: { wind: 0.05, buoy: 0.9, vort: 0.8, cool: 1.2 }, setup(f) {
    f.rect(0.495, 0.66, 0.505, 1);
    f.emitters.push({ x: 0.5, y: 0.65, w: 0.042, h: 0.055, T: 1.4, D: 0.4, up: 16, decay: 7 });
  } }
};
