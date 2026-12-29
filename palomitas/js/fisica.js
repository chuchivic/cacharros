// Bolas que ruedan, se apilan y crecen de golpe, dentro de una cazuela que se mueve. No sabe nada de la pantalla ni de cocinar.
// Una unidad son unos seis centímetros. Cada grano es una bola: la forma de palomita la pone granos.js. Explicado en el README.
const { sqrt, min, max, sin, cos, PI, random, floor, abs, hypot } = Math;
export const MAX = 1300, G = 46, PASOS = 6;
// Perfiles de torno: radio por dentro abajo y arriba, alto y grosor de la chapa
export const CAZUELA = { r0: 1.78, r1: 1.98, h: 1.2, t: .15 }, CUBO = { r0: .98, r1: 1.42, h: 2.35, t: .13 };
export const FUEGO = { r: 1.05, h: .34 }, REPOSO = .68; // el quemador, y a qué altura queda por dentro el fondo de la cazuela
export const TAPA = { alto: .42, r: CAZUELA.r1 + .06, m: 34 };
const CELDA = .5, X0 = -7, Z0 = -4.5, NX = 28, NZ = 21, NY = 18;

export class Fisica {
  constructor() {
    const F = () => new Float32Array(MAX), N = MAX;
    for (const k of ['x', 'y', 'z', 'ax', 'ay', 'az', 'vx', 'vy', 'vz', 'wx', 'wy', 'wz', 'r', 'meta', 'cx', 'cy', 'cz', 'pre', 'ox', 'oy', 'oz', 'oa', 'quieto']) this[k] = F();
    this.q = new Float32Array(N * 4); this.abierta = new Uint8Array(N); this.duerme = new Uint8Array(N); this.fondo = new Uint8Array(N); this.toca = new Uint8Array(N); this.id = new Uint32Array(N); this.n = 0; this.serie = 0;
    this.par = new Uint16Array(N * 40); this.np = 0; this.cab = new Int32Array(NX * NY * NZ + 1); this.lista = new Uint16Array(N); this.celda = new Int32Array(N);
    this.caz = this.vaso(CAZUELA, 0, REPOSO, 0); this.cubo = null; this.fuego = true;
    this.pared = { x: 3, z0: -2.55, z1: 3.3 }; this.barre = null; this.dedo = null;
    this.tapa = { puesta: false, y: 0, a: 0, b: 0, vy: 0, va: 0, vb: 0, golpe: 0 };
    this.golpes = { metal: 0, blando: 0, tapa: 0, roce: 0 }; this.viva = 0;
  }
  vaso(P, x, y, z) { return { P, x, y, z, a: 0, s: 0, c: 1, px: x, py: y, pz: z, ps: 0, pc: 1 }; }

  pon(x, y, z, r, vx = 0, vy = 0, vz = 0) {
    if (this.n >= MAX) return -1; const i = this.n++; this.x[i] = this.ax[i] = x; this.y[i] = this.ay[i] = y; this.z[i] = this.az[i] = z; this.vx[i] = vx; this.vy[i] = vy; this.vz[i] = vz; this.r[i] = this.meta[i] = r;
    for (const k of ['wx', 'wy', 'wz', 'ox', 'oy', 'oz', 'oa', 'quieto']) this[k][i] = 0; this.abierta[i] = this.duerme[i] = this.fondo[i] = this.toca[i] = 0; this.id[i] = this.serie++;
    const a = random() * PI * 2, u = random() * 2 - 1, w = random() * 2 * PI, k = sqrt(1 - u * u); this.q.set([k * cos(a) * sin(w / 2), k * sin(a) * sin(w / 2), u * sin(w / 2), cos(w / 2)], i * 4); return i;
  }
  // Quita uno poniendo el último en su sitio. «extra» son otras tablas por grano que haya que mover igual
  quita(i, extra = []) {
    const u = --this.n; if (i == u) return; for (const k of ['x', 'y', 'z', 'ax', 'ay', 'az', 'vx', 'vy', 'vz', 'wx', 'wy', 'wz', 'r', 'meta', 'ox', 'oy', 'oz', 'oa', 'quieto', 'abierta', 'duerme', 'fondo', 'toca', 'id']) this[k][i] = this[k][u];
    for (const t of extra) t[i] = t[u]; this.q.copyWithin(i * 4, u * 4, u * 4 + 4);
  }
  despierta(i) { this.duerme[i] = 0; this.quieto[i] = 0; }
  despiertaTodo() { this.duerme.fill(0); this.quieto.fill(0); }
  // Dónde cae un punto visto desde un vaso, que puede estar volcado: [distancia al eje, altura]
  dentro(V, i) { const dx = this.x[i] - V.x, dy = this.y[i] - V.y, z = this.z[i] - V.z, lx = V.c * dx - V.s * dy, ly = V.s * dx + V.c * dy; return ly > -.05 && ly < V.P.h + .9 && hypot(lx, z) < V.P.r0 + (V.P.r1 - V.P.r0) * min(1, ly / V.P.h) + .1; }

  // ---------- quién está cerca de quién: una vez por cuadro ----------
  vecinos(dt) {
    const { x, y, z, r, meta, vx, vy, vz, cab, lista, celda, par, duerme, n } = this; cab.fill(0);
    for (let i = 0; i < n; i++) { const a = min(NX - 1, max(0, floor((x[i] - X0) / CELDA))), b = min(NY - 1, max(0, floor(y[i] / CELDA))), c = min(NZ - 1, max(0, floor((z[i] - Z0) / CELDA))), k = celda[i] = (b * NZ + c) * NX + a; cab[k]++; if (!duerme[i]) { this.ox[i] = this.oy[i] = this.oz[i] = this.oa[i] = 0; } }
    let s = 0; for (let k = 0; k < cab.length; k++) { s += cab[k]; cab[k] = s; } for (let i = 0; i < n; i++) lista[--cab[celda[i]]] = i;
    let p = 0; const tope = par.length - 2;
    for (let i = 0; i < n; i++) {
      const k = celda[i], a = k % NX, c = floor(k / NX) % NZ, b = floor(k / NX / NZ), si = hypot(vx[i], vy[i], vz[i]);
      for (let B = max(0, b - 1); B <= min(NY - 1, b + 1); B++) for (let C = max(0, c - 1); C <= min(NZ - 1, c + 1); C++) { const f = (B * NZ + C) * NX, fin = cab[f + min(NX - 1, a + 1) + 1];
        for (let m = cab[f + max(0, a - 1)]; m < fin; m++) {
          const j = lista[m]; if (j <= i || duerme[i] && duerme[j]) continue; const dx = x[j] - x[i], dy = y[j] - y[i], dz = z[j] - z[i], d2 = dx * dx + dy * dy + dz * dz, R = max(r[i], meta[i]) + max(r[j], meta[j]), l = R + .03 + min(.3, (si + hypot(vx[j], vy[j], vz[j])) * dt); if (d2 > l * l) continue;
          if (p < tope) { par[p++] = i; par[p++] = j; }
          const d = sqrt(d2) + 1e-6, cerca = 1 - max(0, d - R) / .12; if (cerca > 0) { // lo que se tapan la luz uno a otro, para sombrear
            const u = dx / d, v = dy / d, w = dz / d, ki = cerca * min(1.3, (r[j] / r[i]) ** 2) * .5, kj = cerca * min(1.3, (r[i] / r[j]) ** 2) * .5; if (!duerme[i]) { this.ox[i] += u * ki; this.oy[i] += v * ki; this.oz[i] += w * ki; this.oa[i] += ki; } if (!duerme[j]) { this.ox[j] -= u * kj; this.oy[j] -= v * kj; this.oz[j] -= w * kj; this.oa[j] += kj; }
            if (duerme[i] != duerme[j]) { const o = duerme[i] ? j : i; if (d < R + .02 && hypot(vx[o], vy[o], vz[o]) > .9) this.despierta(duerme[i] ? i : j); }
          }
        } }
    }
    this.np = p;
  }

  // Un grano contra algo que no cede: lo saca, lo frena de lado y lo hace rodar. m es lo que se ha movido ese algo en el paso
  choca(i, nx, ny, nz, d, mx, my, mz, mu, h) {
    const { x, y, z, ax, ay, az, wx, wy, wz } = this, r = this.r[i]; x[i] += nx * d; y[i] += ny * d; z[i] += nz * d;
    let tx = x[i] - ax[i] - mx - r * h * (wy[i] * nz - wz[i] * ny), ty = y[i] - ay[i] - my - r * h * (wz[i] * nx - wx[i] * nz), tz = z[i] - az[i] - mz - r * h * (wx[i] * ny - wy[i] * nx); const k = tx * nx + ty * ny + tz * nz; tx -= k * nx; ty -= k * ny; tz -= k * nz;
    const l = sqrt(tx * tx + ty * ty + tz * tz); if (l > 1e-7) { const f = min(1, 3.5 * mu * d / l) / 3.5; tx *= -f; ty *= -f; tz *= -f; x[i] += tx; y[i] += ty; z[i] += tz; const g = -2.5 / (r * h); wx[i] += g * (ny * tz - nz * ty); wy[i] += g * (nz * tx - nx * tz); wz[i] += g * (nx * ty - ny * tx); }
    if (this.abierta[i]) { wx[i] *= .9; wy[i] *= .9; wz[i] *= .9; } else { wx[i] *= .994; wy[i] *= .994; wz[i] *= .994; }
    this.cx[i] = nx; this.cy[i] = ny; this.cz[i] = nz; this.toca[i] = 1;
  }

  enVaso(i, V, h) {
    const P = V.P, r = this.r[i], dx = this.x[i] - V.x, dy = this.y[i] - V.y, lz = this.z[i] - V.z, lx = V.c * dx - V.s * dy, ly = V.s * dx + V.c * dy, t = P.t / 2, R = sqrt(lx * lx + lz * lz) + 1e-6;
    if (ly < -r - P.t || ly > P.h + r + t || R > P.r1 + P.t + r) return;
    const prueba = (nr, na, d) => { // de (hacia fuera, hacia arriba) en el vaso a la cocina
      const nx = nr * lx / R, nz = nr * lz / R, X = V.c * nx + V.s * na, Y = -V.s * nx + V.c * na, qx = V.px + V.pc * lx + V.ps * ly, qy = V.py - V.ps * lx + V.pc * ly; this.choca(i, X, Y, nz, d, V.x + dx - qx, V.y + dy - qy, V.z - V.pz, this.abierta[i] ? .5 : .28, h); };
    let a = min(R, P.r0), er = R - a, ea = ly + t, d = sqrt(er * er + ea * ea) + 1e-6; if (d < r + t) { prueba(er / d, ea / d, r + t - d); if (ly > 0) this.fondo[i] = 1; }
    const A = P.r0 + t, sr = P.r1 - P.r0, u = min(1, max(0, ((R - A) * sr + ly * P.h) / (sr * sr + P.h * P.h))); er = R - A - sr * u; ea = ly - P.h * u; d = sqrt(er * er + ea * ea) + 1e-6; if (d < r + t) prueba(er / d, ea / d, r + t - d);
  }

  enTapa(i) { // la tapa sube, baja y se ladea: la empujan los granos desde abajo
    const T = this.tapa, C = this.caz, r = this.r[i], lx = this.x[i] - C.x, lz = this.z[i] - C.z, R2 = (lx * lx + lz * lz) / (TAPA.r * TAPA.r); if (R2 > 1.05) return; const techo = C.y + CAZUELA.h + T.y + TAPA.alto * (1 - R2) + T.a * lx + T.b * lz, d = this.y[i] + r - techo; if (d < 0 || d > .5) return;
    const w = 1 / TAPA.m, wi = 4 * w / (TAPA.r * TAPA.r), k = d / (1 + w + (lx * lx + lz * lz) * wi); this.y[i] -= k; T.y += k * w; T.a += k * wi * lx; T.b += k * wi * lz; this.toca[i] = 1; const v = this.vy[i]; if (v > 3) this.golpes.tapa = max(this.golpes.tapa, v);
  }
  pasoTapa(h) {
    const T = this.tapa; T.py = T.y; T.pa = T.a; T.pb = T.b; T.vy -= G * h; T.va *= 1 - 3 * h; T.vb *= 1 - 3 * h; T.y += T.vy * h; T.a += T.va * h; T.b += T.vb * h; }
  posaTapa(h) {
    const T = this.tapa, R = TAPA.r, l = hypot(T.a, T.b), d = R * l - T.y; let vio = false; if (d > 0) { const w = 1, wi = 4 / (R * R), k = d / (w + R * R * wi); T.y += k; if (l > 1e-6) { const q = min(1, k * wi * R / l); T.a -= T.a * q; T.b -= T.b * q; } if (T.vy < -.8) { vio = true; T.golpe = max(T.golpe, -T.vy); } }
    const v = T.vy; T.vy = (T.y - T.py) / h; T.va = (T.a - T.pa) / h; T.vb = (T.b - T.pb) / h; if (vio) T.vy = -v * .25; T.vy = min(9, T.vy);
  }

  // ---------- un cuadro ----------
  paso(dt, mueve) {
    const h = dt / PASOS, F = this, { x, y, z, ax, ay, az, vx, vy, vz, wx, wy, wz, r, meta, duerme, toca, abierta, fondo, cx, cy, cz, pre, par } = this; this.vecinos(dt); fondo.fill(0); const n = this.n, np = this.np, W = this.pared, quem = this.fuego;
    for (let s = 0; s < PASOS; s++) {
      for (const V of [this.caz, this.cubo]) if (V) { V.px = V.x; V.py = V.y; V.pz = V.z; V.ps = V.s; V.pc = V.c; } mueve?.(h); for (const V of [this.caz, this.cubo]) if (V) { V.s = sin(V.a); V.c = cos(V.a); } const T = this.tapa.puesta; if (T) this.pasoTapa(h);
      for (let i = 0; i < n; i++) {
        toca[i] = 0; if (duerme[i]) { ax[i] = x[i]; ay[i] = y[i]; az[i] = z[i]; continue; } if (r[i] < meta[i]) r[i] = min(meta[i], r[i] + h * 3.2); // reventar es esto: crecer en cuatro centésimas
        const k = 1 - (abierta[i] ? 1.1 : .15) * h; vx[i] *= k; vz[i] *= k; vy[i] = vy[i] * k - G * h; ax[i] = x[i]; ay[i] = y[i]; az[i] = z[i]; x[i] += vx[i] * h; y[i] += vy[i] * h; z[i] += vz[i] * h; }
      for (let p = 0; p < np; p += 2) {
        const i = par[p], j = par[p + 1], dx = x[j] - x[i], dy = y[j] - y[i], dz = z[j] - z[i], R = r[i] + r[j], d2 = dx * dx + dy * dy + dz * dz; if (d2 >= R * R) continue; const d = sqrt(d2) + 1e-6, nx = dx / d, ny = dy / d, nz = dz / d, wi = duerme[i] ? 0 : 1, wj = duerme[j] ? 0 : 1, w = wi + wj; if (!w) continue; const c = min(.03, (R - d) * .7) / w;
        x[i] -= nx * c * wi; y[i] -= ny * c * wi; z[i] -= nz * c * wi; x[j] += nx * c * wj; y[j] += ny * c * wj; z[j] += nz * c * wj;
        const ri = r[i] * h, rj = r[j] * h, sx = wx[i] * ri + wx[j] * rj, sy = wy[i] * ri + wy[j] * rj, sz = wz[i] * ri + wz[j] * rj; let tx = x[i] - ax[i] - x[j] + ax[j] + sy * nz - sz * ny, ty = y[i] - ay[i] - y[j] + ay[j] + sz * nx - sx * nz, tz = z[i] - az[i] - z[j] + az[j] + sx * ny - sy * nx; const k = tx * nx + ty * ny + tz * nz; tx -= k * nx; ty -= k * ny; tz -= k * nz;
        const l = sqrt(tx * tx + ty * ty + tz * tz); if (l > 1e-7) { const mu = abierta[i] && abierta[j] ? .75 : .3, f = min(1 / (3.5 * w), mu * c / l); tx *= f; ty *= f; tz *= f; x[i] -= tx * wi; y[i] -= ty * wi; z[i] -= tz * wi; x[j] += tx * wj; y[j] += ty * wj; z[j] += tz * wj; const gx = ny * tz - nz * ty, gy = nz * tx - nx * tz, gz = nx * ty - ny * tx, a = 2.5 / ri * wi, b = 2.5 / rj * wj; wx[i] -= gx * a; wy[i] -= gy * a; wz[i] -= gz * a; wx[j] -= gx * b; wy[j] -= gy * b; wz[j] -= gz * b; }
        if (abierta[i] && abierta[j]) { wx[i] *= .96; wy[i] *= .96; wz[i] *= .96; wx[j] *= .96; wy[j] *= .96; wz[j] *= .96; }
      }
      for (let i = 0; i < n; i++) {
        if (duerme[i]) continue; const R = r[i]; if (T) this.enTapa(i); this.enVaso(i, this.caz, h); if (this.cubo) this.enVaso(i, this.cubo, h);
        if (y[i] < R) this.choca(i, 0, 1, 0, R - y[i], 0, 0, 0, .5, h); if (z[i] < W.z0 + R) this.choca(i, 0, 0, 1, W.z0 + R - z[i], 0, 0, 0, .3, h); if (z[i] > W.z1 - R) this.choca(i, 0, 0, -1, z[i] - W.z1 + R, 0, 0, 0, .1, h);
        if (x[i] < -W.x + R) this.choca(i, 1, 0, 0, -W.x + R - x[i], 0, 0, 0, .1, h); if (x[i] > W.x - R && !this.barre) this.choca(i, -1, 0, 0, x[i] - W.x + R, 0, 0, 0, .1, h);
        if (this.barre && x[i] < this.barre.x + R && y[i] < 3) this.choca(i, 1, 0, 0, this.barre.x + R - x[i], this.barre.v * h, 0, 0, .2, h);
        if (quem && y[i] < FUEGO.h + R) { const l = hypot(x[i], z[i]) + 1e-6; if (l < FUEGO.r + R) { const lado = FUEGO.r + R - l, alto = FUEGO.h + R - y[i]; if (alto < lado) this.choca(i, 0, 1, 0, alto, 0, 0, 0, .4, h); else this.choca(i, x[i] / l, 0, z[i] / l, lado, 0, 0, 0, .4, h); } }
        const D = this.dedo; if (D && y[i] < 1.4) { const ex = x[i] - D.x, ez = z[i] - D.z, l = hypot(ex, ez) + 1e-6; if (l < D.r + R) this.choca(i, ex / l, 0, ez / l, min(.05, D.r + R - l), 0, 0, 0, .2, h); }
      }
      if (T) this.posaTapa(h);
      for (let i = 0; i < n; i++) {
        if (duerme[i]) continue; const v0 = toca[i] ? vx[i] * cx[i] + vy[i] * cy[i] + vz[i] * cz[i] : 0; vx[i] = (x[i] - ax[i]) / h; vy[i] = (y[i] - ay[i]) / h; vz[i] = (z[i] - az[i]) / h;
        if (v0 < -1.2 && (cx[i] || cy[i] || cz[i])) { const e = abierta[i] ? .16 : .42, m = -e * v0 - (vx[i] * cx[i] + vy[i] * cy[i] + vz[i] * cz[i]); if (m > 0) { vx[i] += m * cx[i]; vy[i] += m * cy[i]; vz[i] += m * cz[i]; } if (abierta[i]) F.golpes.blando = max(F.golpes.blando, -v0); else F.golpes.metal = max(F.golpes.metal, -v0); }
        cx[i] = cy[i] = cz[i] = 0; const l = sqrt(vx[i] * vx[i] + vy[i] * vy[i] + vz[i] * vz[i]); if (l > 15) { const k = 15 / l; vx[i] *= k; vy[i] *= k; vz[i] *= k; }
      }
    }
    let viva = 0; const q = this.q;
    for (let i = 0; i < n; i++) { // girar, y dormirse lo que lleva un rato quieto
      if (duerme[i]) continue; const l = sqrt(wx[i] * wx[i] + wy[i] * wy[i] + wz[i] * wz[i]); if (l > .05) { if (l > 40) { const k = 40 / l; wx[i] *= k; wy[i] *= k; wz[i] *= k; } const a = min(l, 40) * dt / 2, s = sin(a) / l * (l > 40 ? l / 40 : 1), X = wx[i] * s, Y = wy[i] * s, Z = wz[i] * s, C = cos(a), o = i * 4, A = q[o], B = q[o + 1], D = q[o + 2], E = q[o + 3]; let e = C * A + X * E + Y * D - Z * B, f = C * B - X * D + Y * E + Z * A, g = C * D + X * B - Y * A + Z * E, w = C * E - X * A - Y * B - Z * D; const m = 1 / sqrt(e * e + f * f + g * g + w * w); q[o] = e * m; q[o + 1] = f * m; q[o + 2] = g * m; q[o + 3] = w * m; }
      const v = hypot(vx[i], vy[i], vz[i]); viva += v; if (v < .22 && r[i] >= meta[i]) { this.quieto[i] += dt; if (this.quieto[i] > .5 && !this.despierto?.(i)) { duerme[i] = 1; vx[i] = vy[i] = vz[i] = wx[i] = wy[i] = wz[i] = 0; } } else this.quieto[i] = 0;
    }
    this.viva = viva;
  }
}
