// ---- Fluido 3D FLIP/PIC ----
// Los pesos de transfer() van escritos dentro del bucle, sin llamadas ni vectores intermedios, porque es lo que más se nota en un móvil.
// Math.fround los redondea como los guardaba un Float32Array: el resultado es el mismo bit a bit.
const FLUID = 0, AIR = 1, SOLID = 2;
class Fluid3D {
  constructor(o) {
    this.W = o.W; this.H = o.H; this.D = o.D;
    const h = o.W / o.res; this.h = h; this.hInv = 1 / h;
    const nx = o.res + 2, ny = Math.round(o.H / h) + 2, nz = Math.round(o.D / h) + 2;
    this.nx = nx; this.ny = ny; this.nz = nz;
    const n = nx * ny * nz; this.n = n;
    const F = () => new Float32Array(n);
    this.u = F(); this.v = F(); this.w = F();
    this.du = F(); this.dv = F(); this.dw = F();
    this.pu = F(); this.pv = F(); this.pw = F();
    this.s = F(); this.dens = F(); this.type = new Uint8Array(n); this.ok = new Uint8Array(n);
    for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      const solid = i == 0 || j == 0 || k == 0 || i == nx - 1 || j == ny - 1 || k == nz - 1;
      this.s[i + nx * (j + ny * k)] = solid ? 0 : 1;
    }
    this.r = (o.spacing || 0.62) * h / 2;
    this.cx = nx * h / 2; this.cy = ny * h / 2; this.cz = nz * h / 2;
    // hash de partículas
    this.pInv = 1 / (2.2 * this.r);
    this.pnx = Math.floor(nx * h * this.pInv) + 1;
    this.pny = Math.floor(ny * h * this.pInv) + 1;
    this.pnz = Math.floor(nz * h * this.pInv) + 1;
    this.pn = this.pnx * this.pny * this.pnz;
    this.cnt = new Int32Array(this.pn + 1);
    this.np = 0; this.rest = 0;
    this.Wt = new Float32Array(8); this.Ni = new Int32Array(8);
  }
  // escenas: devuelve lista de cajas en metros interiores
  reset(scene, budget) {
    const W = this.W, H = this.H, D = this.D, sp = 2 * this.r;
    let boxes;
    const lvl = 0.4 * H;
    if (scene == 'presa') boxes = [[0, 0.42 * W, 0, 0.9 * H, 0, D]];
    else if (scene == 'doble') boxes = [[0, 0.24 * W, 0, 0.82 * H, 0, D], [0.76 * W, W, 0, 0.82 * H, 0, D]];
    else if (scene == 'gota') boxes = [[0, W, 0, 0.24 * H, 0, D], [0.33 * W, 0.67 * W, 0.5 * H, 0.98 * H, 0.18 * D, 0.82 * D]];
    else if (scene == 'torre') boxes = [[0, W, 0, 0.18 * H, 0, D], [0.36 * W, 0.64 * W, 0.18 * H, 0.98 * H, 0.2 * D, 0.8 * D]];
    else boxes = [[0, W, 0, lvl, 0, D]];
    const pts = [];
    const m = this.r + 1e-4;
    for (const b of boxes) {
      for (let x = b[0] + m; x <= b[1] - m; x += sp)
        for (let y = b[2] + m; y <= b[3] - m; y += sp * 0.98)
          for (let z = b[4] + m; z <= b[5] - m; z += sp) pts.push(x, y, z);
    }
    let np = pts.length / 3;
    if (budget && np > budget) np = budget;
    this.np = np;
    this.pos = new Float32Array(3 * np); this.vel = new Float32Array(3 * np);
    this.org = new Float32Array(3 * np); // posición inicial normalizada (para colores)
    this.pcell = new Int32Array(np); this.ids = new Int32Array(np);
    const h = this.h;
    for (let i = 0; i < np; i++) {
      const j = 0.15 * this.r;
      const x = pts[3 * i] + (Math.random() - .5) * j, y = pts[3 * i + 1] + (Math.random() - .5) * j, z = pts[3 * i + 2] + (Math.random() - .5) * j;
      this.pos[3 * i] = x + h; this.pos[3 * i + 1] = y + h; this.pos[3 * i + 2] = z + h;
      this.org[3 * i] = x / W; this.org[3 * i + 1] = y / H; this.org[3 * i + 2] = z / D;
    }
    this.u.fill(0); this.v.fill(0); this.w.fill(0);
    this.rest = 0;
  }
  integrate(dt, f) {
    const { np, pos, vel, cx, cy, cz } = this;
    const gx = f.gx - f.ax, gy = f.gy - f.ay, gz = f.gz - f.az;
    const wx = f.wx, wy = f.wy, wz = f.wz, ax = f.alx, ay = f.aly, az = f.alz;
    const rot = (wx * wx + wy * wy + wz * wz + ax * ax + ay * ay + az * az) > 1e-8;
    const damp = f.damp || 1;
    for (let i = 0; i < np; i++) {
      const i3 = 3 * i;
      let vx = vel[i3], vy = vel[i3 + 1], vz = vel[i3 + 2];
      let fx = gx, fy = gy, fz = gz;
      if (rot) {
        const rx = pos[i3] - cx, ry = pos[i3 + 1] - cy, rz = pos[i3 + 2] - cz;
        // -alfa x r
        fx -= ay * rz - az * ry; fy -= az * rx - ax * rz; fz -= ax * ry - ay * rx;
        // -2 w x v
        fx -= 2 * (wy * vz - wz * vy); fy -= 2 * (wz * vx - wx * vz); fz -= 2 * (wx * vy - wy * vx);
        // -w x (w x r)
        const tx = wy * rz - wz * ry, ty = wz * rx - wx * rz, tz = wx * ry - wy * rx;
        fx -= wy * tz - wz * ty; fy -= wz * tx - wx * tz; fz -= wx * ty - wy * tx;
      }
      vx = (vx + fx * dt) * damp; vy = (vy + fy * dt) * damp; vz = (vz + fz * dt) * damp;
      vel[i3] = vx; vel[i3 + 1] = vy; vel[i3 + 2] = vz;
      pos[i3] += vx * dt; pos[i3 + 1] += vy * dt; pos[i3 + 2] += vz * dt;
    }
  }
  pushApart(iters) {
    const { np, pInv, pnx, pny, pnz, pn, cnt, pcell, ids } = this;
    let pos = this.pos;
    cnt.fill(0);
    for (let i = 0; i < np; i++) {
      let xi = Math.floor(pos[3 * i] * pInv), yi = Math.floor(pos[3 * i + 1] * pInv), zi = Math.floor(pos[3 * i + 2] * pInv);
      xi = xi < 0 ? 0 : xi >= pnx ? pnx - 1 : xi; yi = yi < 0 ? 0 : yi >= pny ? pny - 1 : yi; zi = zi < 0 ? 0 : zi >= pnz ? pnz - 1 : zi;
      const c = xi + pnx * (yi + pny * zi); pcell[i] = c; cnt[c]++;
    }
    let acc = 0;
    for (let c = 0; c < pn; c++) { acc += cnt[c]; cnt[c] = acc; }
    cnt[pn] = acc;
    for (let i = 0; i < np; i++) { const c = pcell[i]; cnt[c]--; ids[cnt[c]] = i; }
    // reordenar partículas por celda: mejora mucho la caché
    if (!this.tmp || this.tmp.length != 3 * np) { this.tmp = new Float32Array(3 * np); this.tmpc = new Int32Array(np); }
    for (const key of ['pos', 'vel', 'org']) {
      const a = this[key], t = this.tmp;
      for (let q = 0; q < np; q++) { const o = 3 * ids[q]; t[3 * q] = a[o]; t[3 * q + 1] = a[o + 1]; t[3 * q + 2] = a[o + 2]; }
      this.tmp = a; this[key] = t;
    }
    for (let q = 0; q < np; q++) this.tmpc[q] = pcell[ids[q]];
    pcell.set(this.tmpc);
    pos = this.pos;
    const md = 2 * this.r, md2 = md * md, sxy = pnx * pny;
    for (let it = 0; it < iters; it++) {
      for (let i = 0; i < np; i++) {
        const i3 = 3 * i;
        let px = pos[i3], py = pos[i3 + 1], pz = pos[i3 + 2];
        const c0 = pcell[i];
        const zi = (c0 / sxy) | 0, rem = c0 - zi * sxy, yi = (rem / pnx) | 0, xi = rem - yi * pnx;
        const x0 = xi > 0 ? xi - 1 : 0, x1 = xi < pnx - 1 ? xi + 1 : xi;
        const y0 = yi > 0 ? yi - 1 : 0, y1 = yi < pny - 1 ? yi + 1 : yi;
        const z0 = zi > 0 ? zi - 1 : 0, z1 = zi < pnz - 1 ? zi + 1 : zi;
        for (let z = z0; z <= z1; z++) for (let y = y0; y <= y1; y++) {
          const base = pnx * (y + pny * z);
          const a = cnt[base + x0], b = cnt[base + x1 + 1];
          for (let q = a; q < b; q++) {
            if (q == i) continue;
            const j3 = 3 * q;
            let dx = pos[j3] - px, dy = pos[j3 + 1] - py, dz = pos[j3 + 2] - pz;
            const d2 = dx * dx + dy * dy + dz * dz;
            if (d2 > md2 || d2 == 0) continue;
            const d = Math.sqrt(d2), s = 0.5 * (md - d) / d;
            dx *= s; dy *= s; dz *= s;
            px -= dx; py -= dy; pz -= dz;
            pos[j3] += dx; pos[j3 + 1] += dy; pos[j3 + 2] += dz;
          }
        }
        pos[i3] = px; pos[i3 + 1] = py; pos[i3 + 2] = pz;
      }
    }
  }
  collide() {
    const { np, pos, vel, h, r, nx, ny, nz } = this;
    const lo = h + r, hx = (nx - 1) * h - r, hy = (ny - 1) * h - r, hz = (nz - 1) * h - r;
    for (let i = 0; i < np; i++) {
      const i3 = 3 * i;
      let x = pos[i3]; if (x < lo) { pos[i3] = lo; vel[i3] = 0; } else if (x > hx) { pos[i3] = hx; vel[i3] = 0; }
      let y = pos[i3 + 1]; if (y < lo) { pos[i3 + 1] = lo; vel[i3 + 1] = 0; } else if (y > hy) { pos[i3 + 1] = hy; vel[i3 + 1] = 0; }
      let z = pos[i3 + 2]; if (z < lo) { pos[i3 + 2] = lo; vel[i3 + 2] = 0; } else if (z > hz) { pos[i3 + 2] = hz; vel[i3 + 2] = 0; }
    }
  }
  // pesos trilineales en una malla desplazada (dx,dy,dz)
  weights(x, y, z, dx, dy, dz) {
    const h = this.h, hInv = this.hInv, nx = this.nx, ny = this.ny, nz = this.nz, Wt = this.Wt, Ni = this.Ni;
    const xm = (nx - 1) * h, ym = (ny - 1) * h, zm = (nz - 1) * h;
    if (x < h) x = h; else if (x > xm) x = xm;
    if (y < h) y = h; else if (y > ym) y = ym;
    if (z < h) z = h; else if (z > zm) z = zm;
    x = (x - dx) * hInv; y = (y - dy) * hInv; z = (z - dz) * hInv;
    let x0 = x | 0, y0 = y | 0, z0 = z | 0;
    if (x0 > nx - 2) x0 = nx - 2; if (y0 > ny - 2) y0 = ny - 2; if (z0 > nz - 2) z0 = nz - 2;
    const tx = x - x0, ty = y - y0, tz = z - z0;
    const SY = nx, SZ = nx * ny;
    const ox = x0 + 1 < nx - 1 ? 1 : 0, oy = y0 + 1 < ny - 1 ? SY : 0, oz = z0 + 1 < nz - 1 ? SZ : 0;
    const sx = 1 - tx, sy = 1 - ty, sz = 1 - tz, b = x0 + SY * y0 + SZ * z0;
    const a0 = sy * sz, a1 = ty * sz, a2 = sy * tz, a3 = ty * tz;
    Wt[0] = sx * a0; Ni[0] = b;
    Wt[1] = tx * a0; Ni[1] = b + ox;
    Wt[2] = sx * a1; Ni[2] = b + oy;
    Wt[3] = tx * a1; Ni[3] = b + ox + oy;
    Wt[4] = sx * a2; Ni[4] = b + oz;
    Wt[5] = tx * a2; Ni[5] = b + ox + oz;
    Wt[6] = sx * a3; Ni[6] = b + oy + oz;
    Wt[7] = tx * a3; Ni[7] = b + ox + oy + oz;
  }
  transfer(toGrid, flip) {
    const { np, pos, vel, h, hInv, nx, ny, nz, type, s, ok } = this;
    const h2 = h / 2, SY = nx, SZ = nx * ny, xm = (nx - 1) * h, ym = (ny - 1) * h, zm = (nz - 1) * h, fr = Math.fround;
    if (toGrid) {
      this.u.fill(0); this.v.fill(0); this.w.fill(0);
      this.du.fill(0); this.dv.fill(0); this.dw.fill(0);
      for (let c = 0; c < this.n; c++) type[c] = s[c] == 0 ? SOLID : AIR;
      for (let i = 0; i < np; i++) {
        let xi = Math.floor(pos[3 * i] * hInv), yi = Math.floor(pos[3 * i + 1] * hInv), zi = Math.floor(pos[3 * i + 2] * hInv);
        xi = Math.max(0, Math.min(nx - 1, xi)); yi = Math.max(0, Math.min(ny - 1, yi)); zi = Math.max(0, Math.min(nz - 1, zi));
        const c = xi + SY * yi + SZ * zi;
        if (type[c] == AIR) type[c] = FLUID;
      }
    }
    const F = [this.u, this.v, this.w], P = [this.pu, this.pv, this.pw], Dd = [this.du, this.dv, this.dw], OFF = [1, SY, SZ];
    for (let comp = 0; comp < 3; comp++) {
      const dx = comp == 0 ? 0 : h2, dy = comp == 1 ? 0 : h2, dz = comp == 2 ? 0 : h2;
      const f = F[comp], pf = P[comp], d = Dd[comp], off = OFF[comp];
      // al leer, sólo cuentan las caras que tocan agua o pared: se marcan una vez para toda la malla
      if (!toGrid) for (let c = 0; c < this.n; c++) ok[c] = type[c] != AIR || type[c - off] != AIR ? 1 : 0;
      for (let i = 0; i < np; i++) {
        const i3 = 3 * i;
        let x = pos[i3], y = pos[i3 + 1], z = pos[i3 + 2];
        if (x < h) x = h; else if (x > xm) x = xm;
        if (y < h) y = h; else if (y > ym) y = ym;
        if (z < h) z = h; else if (z > zm) z = zm;
        x = (x - dx) * hInv; y = (y - dy) * hInv; z = (z - dz) * hInv;
        let x0 = x | 0, y0 = y | 0, z0 = z | 0;
        if (x0 > nx - 2) x0 = nx - 2; if (y0 > ny - 2) y0 = ny - 2; if (z0 > nz - 2) z0 = nz - 2;
        const tx = x - x0, ty = y - y0, tz = z - z0, sx = 1 - tx, sy = 1 - ty, sz = 1 - tz;
        const ox = x0 + 1 < nx - 1 ? 1 : 0, oy = y0 + 1 < ny - 1 ? SY : 0, oz = z0 + 1 < nz - 1 ? SZ : 0;
        const a0 = sy * sz, a1 = ty * sz, a2 = sy * tz, a3 = ty * tz;
        const w0 = fr(sx * a0), w1 = fr(tx * a0), w2 = fr(sx * a1), w3 = fr(tx * a1), w4 = fr(sx * a2), w5 = fr(tx * a2), w6 = fr(sx * a3), w7 = fr(tx * a3);
        const n0 = x0 + SY * y0 + SZ * z0, n1 = n0 + ox, n2 = n0 + oy, n3 = n2 + ox, n4 = n0 + oz, n5 = n4 + ox, n6 = n4 + oy, n7 = n6 + ox;
        const pv = vel[i3 + comp];
        if (toGrid) {
          f[n0] += pv * w0; d[n0] += w0; f[n1] += pv * w1; d[n1] += w1; f[n2] += pv * w2; d[n2] += w2; f[n3] += pv * w3; d[n3] += w3;
          f[n4] += pv * w4; d[n4] += w4; f[n5] += pv * w5; d[n5] += w5; f[n6] += pv * w6; d[n6] += w6; f[n7] += pv * w7; d[n7] += w7;
        } else {
          let sw = 0, pic = 0, corr = 0;
          if (ok[n0]) { const v = f[n0]; sw += w0; pic += w0 * v; corr += w0 * (v - pf[n0]); }
          if (ok[n1]) { const v = f[n1]; sw += w1; pic += w1 * v; corr += w1 * (v - pf[n1]); }
          if (ok[n2]) { const v = f[n2]; sw += w2; pic += w2 * v; corr += w2 * (v - pf[n2]); }
          if (ok[n3]) { const v = f[n3]; sw += w3; pic += w3 * v; corr += w3 * (v - pf[n3]); }
          if (ok[n4]) { const v = f[n4]; sw += w4; pic += w4 * v; corr += w4 * (v - pf[n4]); }
          if (ok[n5]) { const v = f[n5]; sw += w5; pic += w5 * v; corr += w5 * (v - pf[n5]); }
          if (ok[n6]) { const v = f[n6]; sw += w6; pic += w6 * v; corr += w6 * (v - pf[n6]); }
          if (ok[n7]) { const v = f[n7]; sw += w7; pic += w7 * v; corr += w7 * (v - pf[n7]); }
          if (sw > 0) { pic /= sw; corr /= sw; vel[i3 + comp] = (1 - flip) * pic + flip * (pv + corr); }
        }
      }
      if (toGrid) for (let c = 0; c < this.n; c++) if (d[c] > 0) f[c] /= d[c];
    }
    if (toGrid) {
      const { u, v, w } = this;
      for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
        const c = i + SY * j + SZ * k, sol = type[c] == SOLID;
        if (sol || (i > 0 && type[c - 1] == SOLID)) u[c] = 0;
        if (sol || (j > 0 && type[c - SY] == SOLID)) v[c] = 0;
        if (sol || (k > 0 && type[c - SZ] == SOLID)) w[c] = 0;
      }
    }
  }
  density() {
    const { np, pos, h, dens, type, Wt, Ni } = this;
    const h2 = h / 2;
    dens.fill(0);
    for (let i = 0; i < np; i++) {
      this.weights(pos[3 * i], pos[3 * i + 1], pos[3 * i + 2], h2, h2, h2);
      for (let q = 0; q < 8; q++) dens[Ni[q]] += Wt[q];
    }
    if (this.rest == 0) {
      let sum = 0, c = 0;
      for (let n = 0; n < this.n; n++) if (type[n] == FLUID) { sum += dens[n]; c++; }
      if (c > 0) this.rest = sum / c;
    }
  }
  solve(iters, over) {
    const { nx, ny, nz, u, v, w, s, type, dens, rest } = this;
    this.pu.set(u); this.pv.set(v); this.pw.set(w);
    const SY = nx, SZ = nx * ny;
    for (let it = 0; it < iters; it++) {
      for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) {
        let c = 1 + SY * j + SZ * k;
        for (let i = 1; i < nx - 1; i++, c++) {
          if (type[c] != FLUID) continue;
          const a0 = s[c - 1], a1 = s[c + 1], b0 = s[c - SY], b1 = s[c + SY], e0 = s[c - SZ], e1 = s[c + SZ];
          const ss = a0 + a1 + b0 + b1 + e0 + e1;
          if (ss == 0) continue;
          let div = u[c + 1] - u[c] + v[c + SY] - v[c] + w[c + SZ] - w[c];
          if (rest > 0) { const comp = dens[c] - rest; if (comp > 0) div -= comp; }
          const p = -div / ss * over;
          u[c] -= a0 * p; u[c + 1] += a1 * p;
          v[c] -= b0 * p; v[c + SY] += b1 * p;
          w[c] -= e0 * p; w[c + SZ] += e1 * p;
        }
      }
    }
  }
  step(dt, f, o) {
    this.integrate(dt, f);
    this.pushApart(o.sep);
    this.collide();
    this.transfer(true);
    this.density();
    this.solve(o.iters, 1.9);
    this.transfer(false, o.flip);
  }
  // ---- interacciones (velocidades en marco local) ----
  forEachNear(x, y, z, R, fn) {
    const { np, pos } = this, R2 = R * R;
    for (let i = 0; i < np; i++) {
      const dx = pos[3 * i] - x, dy = pos[3 * i + 1] - y, dz = pos[3 * i + 2] - z, d2 = dx * dx + dy * dy + dz * dz;
      if (d2 < R2) fn(i, dx, dy, dz, Math.sqrt(d2));
    }
  }
  swirl(str) {
    const { np, pos, vel, cx, cz } = this;
    for (let i = 0; i < np; i++) {
      const rx = pos[3 * i] - cx, rz = pos[3 * i + 2] - cz, d = Math.hypot(rx, rz) + 0.05;
      const k = str * Math.min(1, d / 0.4);
      vel[3 * i] += -rz / d * k; vel[3 * i + 2] += rx / d * k;
      vel[3 * i] -= rx * 0.6; vel[3 * i + 2] -= rz * 0.6;
    }
  }
  geyser(str, R) {
    const { np, pos, vel, cx, cz, h } = this;
    for (let i = 0; i < np; i++) {
      const rx = pos[3 * i] - cx, rz = pos[3 * i + 2] - cz, d = Math.hypot(rx, rz);
      if (d < R && pos[3 * i + 1] < h + 0.22) { vel[3 * i + 1] += str * (1 - d / R); vel[3 * i] += rx * 2; vel[3 * i + 2] += rz * 2; }
    }
  }
  splash(x, y, z, R, str) {
    const vel = this.vel;
    this.forEachNear(x, y, z, R, (i, dx, dy, dz, d) => {
      const k = str * (1 - d / R) / (d + 0.02);
      vel[3 * i] += dx * k; vel[3 * i + 1] += (dy - 0.6 * d) * k; vel[3 * i + 2] += dz * k;
    });
  }
  topAt(x, z, R) { // altura de la superficie cerca de (x,z)
    const { np, pos } = this; let top = this.h, R2 = R * R;
    for (let i = 0; i < np; i++) {
      const dx = pos[3 * i] - x, dz = pos[3 * i + 2] - z;
      if (dx * dx + dz * dz < R2 && pos[3 * i + 1] > top) top = pos[3 * i + 1];
    }
    return top;
  }
}
