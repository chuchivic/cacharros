/* La llama. Debajo hay física: el aire en un plano vertical que mira a la cámara, con el gas que suelta la madera, el hollín y el calor.
   La llama está donde el gas y el aire se encuentran en su justa medida (JUSTO). El hollín que brilla ahí dentro es lo amarillo; donde aún no hay hollín, es azul.
   Encima, las pinceladas: cada una va agarrada a una capa de la llama, sube despacio por ella y la sigue cuando se dobla. Centímetros y segundos. */
const lim = (v, a, b) => v < a ? a : v > b ? b : v, sua = (a, b, v) => { v = lim((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v) };
export const JUSTO = .13;
const calor = z => z < JUSTO ? z / JUSTO : 1 - .8 * (z - JUSTO) / (1 - JUSTO);
export class Fuego {
  constructor(nx = 64, ny = 104, dx = .086) {
    Object.assign(this, { nx, ny, dx, x0: -nx * dx / 2, y0: -1.5 }); const n = nx * ny, F = () => new Float32Array(n);
    /* velocidades en el centro de cada casilla (u, v), gas, hollín, humo, presión y brillo */
    for (const k of ['u', 'v', 'z', 's', 'p', 'd', 'l', 'a', 'b']) this[k] = F(); this.uc = new Float32Array((nx + 1) * ny); this.vc = new Float32Array(nx * (ny + 1)); this.w = [0, 0]; this.fuerza = 0; this.trozos = [0, 1, 2].map(() => ({ x: 0, y: 1, f: 0 }));
  }
  /* valor de un campo en un punto del plano */
  de(c, x, y, fuera = 0) {
    const { nx, ny, dx } = this; x = (x - this.x0) / dx - .5; y = (y - this.y0) / dx - .5; const i = Math.floor(x), j = Math.floor(y); if (i < 0 || j < 0 || i > nx - 2 || j > ny - 2) return fuera; const f = x - i, g = y - j, k = j * nx + i;
    return (c[k] * (1 - f) + c[k + 1] * f) * (1 - g) + (c[k + nx] * (1 - f) + c[k + nx + 1] * f) * g;
  }
  lleva(o, c, dt, fuera) {
    const { nx, ny, dx, u, v } = this, e = dt / dx; for (let j = 0, k = 0; j < ny; j++) for (let i = 0; i < nx; i++, k++) {
      const x = i - u[k] * e, y = j - v[k] * e, a = Math.floor(x), b = Math.floor(y); if (a < 0 || b < 0 || a > nx - 2 || b > ny - 2) { o[k] = fuera; continue } const f = x - a, g = y - b, q = b * nx + a;
      o[k] = (c[q] * (1 - f) + c[q + 1] * f) * (1 - g) + (c[q + nx] * (1 - f) + c[q + nx + 1] * f) * g;
    }
  }
  /* se reparte hacia los lados (implícito, unas pocas vueltas) */
  reparte(c, a, vueltas, fuera) { const { nx, ny } = this, b = this.b; b.set(c); const q = 1 / (1 + 4 * a); for (let r = 0; r < vueltas; r++) for (let j = 1, k; j < ny - 1; j++) { k = j * nx + 1; for (let i = 1; i < nx - 1; i++, k++) c[k] = (b[k] + a * (c[k - 1] + c[k + 1] + c[k - nx] + c[k + nx])) * q } for (let i = 0; i < nx; i++) c[i] = c[nx * (ny - 1) + i] = fuera; }
  /* o: aire [x, y] (viento visto desde la cerilla), gas [{x, y, r, f, e}] (de dónde sale, cuánto y con qué empuje) */
  paso(dt, o) {
    const { nx, ny, dx, u, v, z, s, p, d, a } = this, n = nx * ny, wx = o.aire[0], wy = o.aire[1], du = wx - this.w[0], dv = wy - this.w[1]; this.w = [wx, wy];
    for (let k = 0; k < n; k++) { u[k] += du; v[k] += dv + dt * (o.sube ?? 600) * calor(z[k]) * (z[k] > .002 ? 1 : 0) }
    /* ráfaga: de un lado, más fuerte a la altura de la llama */
    if (o.soplo) for (let j = 0, k = 0; j < ny; j++) { const y = this.y0 + j * dx, g = Math.exp(-(((y - 1.8) / 3.2) ** 2)); for (let i = 0; i < nx; i++, k++) u[k] += (o.soplo * g - u[k]) * Math.min(1, dt * 26) * g }
    d.fill(0);
    for (const q of o.gas) { const r = q.r + dx, i0 = Math.max(1, Math.floor((q.x - r - this.x0) / dx)), i1 = Math.min(nx - 2, Math.ceil((q.x + r - this.x0) / dx)), j0 = Math.max(1, Math.floor((q.y - r - this.y0) / dx)), j1 = Math.min(ny - 2, Math.ceil((q.y + r - this.y0) / dx));
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const k = j * nx + i, e = 1 - sua(q.r - dx * .5, q.r + dx * .7, Math.hypot(this.x0 + (i + .5) * dx - q.x, this.y0 + (j + .5) * dx - q.y)); if (e <= 0) continue; z[k] += (Math.max(z[k], q.f) - z[k]) * e; d[k] = Math.max(d[k], e * q.e); const fr = 1 - Math.min(1, dt * 60) * e * .6; u[k] *= fr; v[k] *= fr } }
    const nu = o.espeso ?? 1.3; this.reparte(u, nu * dt / dx / dx, 3, wx); this.reparte(v, nu * dt / dx / dx, 3, wy);
    /* que no se cree ni se pierda aire: presión */
    const { uc, vc } = this, nu1 = nx + 1; for (let j = 0; j < ny; j++) for (let i = 0; i <= nx; i++) uc[j * nu1 + i] = i === 0 ? u[j * nx] : i === nx ? u[j * nx + nx - 1] : .5 * (u[j * nx + i - 1] + u[j * nx + i]);
    for (let j = 0; j <= ny; j++) for (let i = 0; i < nx; i++) vc[j * nx + i] = j === 0 ? v[i] : j === ny ? v[(ny - 1) * nx + i] : .5 * (v[(j - 1) * nx + i] + v[j * nx + i]);
    for (let j = 0, k = 0; j < ny; j++) for (let i = 0; i < nx; i++, k++) d[k] = (uc[j * nu1 + i + 1] - uc[j * nu1 + i] + vc[k + nx] - vc[k]) / dx - d[k];
    const h = dx * dx, W = 1.72; for (let r = 0; r < (o.vueltas ?? 16); r++) for (let c = 0; c < 2; c++) for (let j = 1; j < ny - 1; j++) { let k = j * nx + 1 + (j + c & 1); for (; k < (j + 1) * nx - 1; k += 2) p[k] += W * ((p[k - 1] + p[k + 1] + p[k - nx] + p[k + nx] - h * d[k]) * .25 - p[k]) }
    for (let j = 1; j < ny - 1; j++) for (let i = 1, k = j * nx + 1; i < nx - 1; i++, k++) { u[k] -= (p[k + 1] - p[k - 1]) * .5 / dx; v[k] -= (p[k + nx] - p[k - nx]) * .5 / dx }
    this.lleva(a, u, dt, wx); const b = this.b; this.lleva(b, v, dt, wy); u.set(a); v.set(b); this.lleva(a, z, dt, 0); z.set(a); this.lleva(a, s, dt, 0); s.set(a);
    this.reparte(z, (o.mezcla ?? 2.2) * dt / dx / dx, 3, 0);
    /* el gas también se mezcla con el aire de delante y de detrás del plano: por eso la llama acaba en punta */
    { const e = Math.exp(-dt * (o.huye ?? 22)); for (let k = 0; k < n; k++) z[k] *= e }
    const l = this.l; for (let k = 0; k < n; k++) { const q = z[k], t = q < .003 ? 0 : calor(q); if (q > JUSTO) s[k] += (1 - s[k]) * Math.min(1, dt * (o.tizna ?? 26) * t * sua(JUSTO, JUSTO * 1.9, q)); else s[k] *= Math.max(0, 1 - dt * 120 * (1 - q / JUSTO) ** .7 * (q > .004 ? 1 : .3)); l[k] = s[k] * t * t }
  }
  /* cuánta luz da, repartida en tres alturas */
  mide(dt) {
    const { nx, ny, dx, l } = this; let t = 0, y0 = 99, y1 = -99; for (let j = 0; j < ny; j++) { let f = 0; for (let i = 0; i < nx; i++) f += l[j * nx + i]; if (f > .4) { const y = this.y0 + (j + .5) * dx; y0 = Math.min(y0, y); y1 = Math.max(y1, y) } t += f } t *= dx * dx;
    const k = 1 - Math.exp(-dt / .035); this.fuerza += (t - this.fuerza) * k; this.alto = y1 - y0; if (t > .01) for (let c = 0; c < 3; c++) { let f = 0, x = 0, y = 0; const a = y0 + (y1 - y0) * c / 3, b = y0 + (y1 - y0) * (c + 1) / 3; for (let j = Math.max(0, Math.floor((a - this.y0) / dx)); j < Math.min(ny, Math.ceil((b - this.y0) / dx)); j++) for (let i = 0; i < nx; i++) { const q = l[j * nx + i]; f += q; x += q * (this.x0 + (i + .5) * dx); y += q * (this.y0 + (j + .5) * dx) } const T = this.trozos[c]; if (f > .01) { T.x += (x / f - T.x) * k; T.y += (y / f - T.y) * k } T.f += (f * dx * dx - T.f) * k } else for (const T of this.trozos) T.f *= 1 - k;
  }
}
/* de qué color se pinta cada brillo: del rojo pardo de la orilla al limón casi blanco del cuerpo */
const TONOS = [[.50, .055, .006], [.80, .12, .009], [1.15, .26, .018], [1.8, .66, .05], [2.4, 1.35, .17], [3.0, 2.25, .72]], AZUL = [.035, .13, .75];
const tono = (q, o) => { q = lim(q, 0, .999) * 5; const i = q | 0, f = q - i; for (let c = 0; c < 3; c++) o[c] = TONOS[i][c] + (TONOS[i + 1][c] - TONOS[i][c]) * f };
/* la orilla azul: por fuera se corta en seco */
const azul = q => Math.exp(-((q / (q < 0 ? .22 : .6)) ** 2));
export class Pinceladas {
  constructor(n = 720) { this.n = n; this.P = Array.from({ length: n }, (_, i) => ({ viva: false, espera: Math.random() * .3, c: (i + .5) / n, s: Math.random(), s2: Math.random(), s3: Math.random() })); this.cas = new Int32Array(8000) }
  /* se: de 0 a 1, lo que se ve la llama en una casilla */
  se(f, k) { const z = f.z[k], q = (z - JUSTO) / JUSTO; return Math.max(f.l[k] * 1.6, .55 * azul(q) * Math.max(0, 1 - f.s[k] * 3.5) * (1 - sua(.5, 1.3, f.y0 + (k / f.nx) * f.dx))) }
  mueve(f, dt, calma, chispa = 0) {
    this.chispa = chispa;
    /* una llamarada se pinta con brocha más ancha */
    this.ancho = lim(Math.sqrt(f.fuerza / 2), .85, 1.9);
    const { nx, ny, dx } = f, n = nx * ny; let m = 0; for (let k = nx; k < n - nx; k++) if (m < 8000 && this.se(f, k) > .10) this.cas[m++] = k;
    for (const p of this.P) {
      if (!p.viva) {
        if ((p.espera -= dt) > 0 || !m) continue; let mejor = 9, k0 = 0; for (let r = 0; r < (p.c < .16 ? 9 : 4); r++) { const k = this.cas[Math.random() * m | 0], d = p.c < .16 ? 1 - azul((f.z[k] - JUSTO) / JUSTO) * Math.max(0, 1 - f.s[k] * 4) : Math.abs(lim(f.l[k] * 1.15, 0, 1) - p.c) + Math.random() * .1; if (d < mejor) { mejor = d; k0 = k } }
        p.x = f.x0 + ((k0 % nx) + Math.random()) * dx; p.y = f.y0 + ((k0 / nx | 0) + Math.random()) * dx; p.z = f.de(f.z, p.x, p.y); p.viva = true; p.edad = 0; p.vida = (.30 + .55 * p.s3) * (calma ? 1.6 : 1); p.l = f.de(f.l, p.x, p.y); p.az = 0; p.tx = 0; p.ty = 1; p.k = 0; p.nueva = true; p.mal = 0; p.lado = Math.random() < .5 ? -1 : 1;
      }
      p.edad += dt; let u = f.de(f.u, p.x, p.y), v = f.de(f.v, p.x, p.y) + 4, q = Math.hypot(u, v) || 1; u /= q; v /= q;
      /* corre a lo largo de su capa, hacia donde va el aire */
      const h = dx, gx = (f.de(f.z, p.x + h, p.y) - f.de(f.z, p.x - h, p.y)) / 2 / h, gy = (f.de(f.z, p.x, p.y + h) - f.de(f.z, p.x, p.y - h)) / 2 / h, g2 = gx * gx + gy * gy, G = Math.sqrt(g2);
      const w = sua(.08, .5, G) * .75; let cx = -gy / (G || 1), cy = gx / (G || 1); if (cx * u + cy * v < 0) { cx = -cx; cy = -cy } let tx = u + (cx - u) * w, ty = v + (cy - v) * w; q = Math.hypot(tx, ty) || 1; tx /= q; ty /= q;
      const a = p.nueva ? 1 : 1 - Math.exp(-dt * 14); p.nueva = false; p.tx += (tx - p.tx) * a; p.ty += (ty - p.ty) * a; q = Math.hypot(p.tx, p.ty) || 1; p.tx /= q; p.ty /= q;
      const ve = (3.2 + 3.5 * p.s) * (calma ? .5 : 1); p.x += p.tx * ve * dt; p.y += p.ty * ve * dt; p.z *= 1 - dt * .55;
      /* y no se suelta de ella: si la llama se dobla, la pincelada va detrás */
      const z = f.de(f.z, p.x, p.y); if (g2 > .0016) { const e = lim((p.z - z) / g2, -.5, .5), r = Math.min(1, dt * 30); p.x += lim(e * gx * r, -40 * dt, 40 * dt); p.y += lim(e * gy * r, -40 * dt, 40 * dt) }
      const L = .55, u1 = f.de(f.u, p.x + p.tx * L, p.y + p.ty * L), v1 = f.de(f.v, p.x + p.tx * L, p.y + p.ty * L) + 4, q1 = Math.hypot(u1, v1) || 1; p.k += (lim((p.tx * v1 - p.ty * u1) / q1 / L, -1.2, 1.2) * .7 - p.k) * a;
      const l = f.de(f.l, p.x, p.y), hs = f.de(f.s, p.x, p.y), az = azul((z - JUSTO) / JUSTO) * Math.max(0, 1 - hs * 3.2) * (1 - sua(.5, 1.3, p.y)), b = 1 - Math.exp(-dt * 16); p.l += (l - p.l) * b; p.az += (az - p.az) * b;
      if (Math.max(p.l * 1.6, p.az) < .07) p.mal += dt; else p.mal = Math.max(0, p.mal - dt); if (p.edad > p.vida || p.mal > .09) { p.viva = false; p.espera = Math.random() * .05; }
    }
  }
  /* para el pintor: dónde, hacia dónde, tamaño, color, cuánto se ve y curva */
  lista() {
    const o = [], col = [0, 0, 0]; for (const p of this.P) { if (!p.viva) continue; const pr = sua(0, .10, p.edad) * (1 - sua(p.vida - .16, p.vida, p.edad)) * (1 - sua(.02, .09, p.mal)); if (pr < .05) continue; const ve = Math.max(sua(.03, .22, p.l), sua(.15, .5, p.az)); const br = lim(p.l * 1.12 + (p.s - .5) * .24 + this.chispa * (.18 + .42 * p.s2), 0, 1), azu = sua(.18, .6, p.az) * (1 - sua(.10, .3, p.l)); tono(br, col); const os = 1 - .55 * (1 - sua(.02, .14, p.l)) * (1 - azu);
      o.push({ x: p.x, y: p.y, h: p.lado * (.05 + .20 * p.s2), tx: p.tx, ty: p.ty, k: p.k, L: (.26 + .32 * p.s2) * (azu > .5 ? .8 : 1) * (.55 + .45 * pr) * this.ancho, W: (.048 + .040 * p.s3 + .030 * br) * (azu > .5 ? .6 : 1) * (.4 + .6 * pr) * this.ancho, c: [0, 1, 2].map(i => (col[i] * (1 - azu) + AZUL[i] * azu) * os * (.9 + .2 * p.s3)), pr: pr * (.35 + .65 * ve), s: p.s }) } return o;
  }
}
