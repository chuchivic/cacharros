// La vuelta vista de lado: la tortilla, la sartén, el plato, la mano y la cocina. En metros y segundos, sin pantalla. Cómo funciona, en el README.
// El giro va en el plano de la pantalla (el mango apunta hacia quien mira), así que basta un corte por el diámetro.
import { MESAS, RHO } from './mesas.js';
const { sin, cos, abs, min, max, hypot, sqrt, exp, PI } = Math, lim = (v, a, b) => v < a ? a : v > b ? b : v, suave = t => (t = lim(t, 0, 1), t * t * (3 - 2 * t));
export const G = 9.81, PASO = 1 / 2000, NC = 29, NR = 3, RP = .004, TM = .004, TP = .006;
// la cocina: la parrilla del fuego, la encimera (acaba en CANTO), la campana, el techo y el perro
export const FUEGO = .93, ENCIMERA = .9, CANTO = .52, CAMPANA = { x0: -.34, x1: .34, y: 1.62 }, TECHO = 2.42, PERRO = { x: 1.08, boca: [.95, .52], alcance: .25 }, NEVERA = [1.7, 1.85]; // la nevera: dónde empieza y lo alta que es
// la mano: «vuelta», lo que sube el dedo (en pantallas) para media vuelta. La muñeca es un muelle con tope; el brazo sigue al dedo hacia arriba.
export const MANO = { vuelta: .22, eje: -.055, wn: 30, z: .8, wmax: 30, w0: 6, wk: 5, amax: 1000, remate: 2.4, brazo: .9, bwn: 22, baja: 8, bz: .9, btope: .3, agarre: 22, aguante: .08, cede: .06, sigue: .8 };

// ---------- los sólidos: una línea quebrada con grosor, en sus propios ejes ----------
const H = { d: 0, nx: 0, ny: 1 };
function cerca(P, px, py) {
  let D = 1e9, qx = 0, qy = 0;
  for (let k = 0; k < P.length - 2; k += 2) { const ax = P[k], ay = P[k + 1], ex = P[k + 2] - ax, ey = P[k + 3] - ay, t = lim(((px - ax) * ex + (py - ay) * ey) / (ex * ex + ey * ey), 0, 1), x = ax + ex * t, y = ay + ey * t, d = (px - x) ** 2 + (py - y) ** 2; if (d < D) { D = d; qx = x; qy = y; } }
  D = sqrt(D); H.d = D; if (D > 1e-9) { H.nx = (px - qx) / D; H.ny = (py - qy) / D; } else { H.nx = 0; H.ny = 1; } return H;
}
export class Solido {
  constructor(nombre, P, grueso, roce, { m = 0, I = 0, pega = 0 } = {}) { Object.assign(this, { nombre, P: Float64Array.from(P), g: grueso, roce, m, I, pega }); this.x = this.y = this.a = this.ax = this.ay = this.aa = 0; this.c = 1; this.s = 0; this.vx = this.vy = this.w = 0; this.libre = false; this.activo = true; let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (let k = 0; k < P.length; k += 2) { a = min(a, P[k]); b = min(b, P[k + 1]); c = max(c, P[k]); d = max(d, P[k + 1]); } const e = grueso / 2 + RP + .003; this.bb = [a - e, b - e, c + e, d + e]; this.rad = Math.max(...[a, c].flatMap(x => [b, d].map(y => hypot(x, y)))) + e; this.ca = 1; this.sa = 0; }
  pon(x, y, a) { this.ax = this.x; this.ay = this.y; this.aa = this.a; this.ca = this.c; this.sa = this.s; this.x = x; this.y = y; this.a = a; this.c = cos(a); this.s = sin(a); }
  fija(x, y, a) { this.pon(x, y, a); this.ax = x; this.ay = y; this.aa = a; this.ca = this.c; this.sa = this.s; }
  mundo(lx, ly) { return [this.x + lx * this.c - ly * this.s, this.y + lx * this.s + ly * this.c]; }
  local(x, y) { const dx = x - this.x, dy = y - this.y; return [dx * this.c + dy * this.s, -dx * this.s + dy * this.c]; }
  antes(lx, ly) { const c = this.ca, s = this.sa; return [this.ax + lx * c - ly * s, this.ay + lx * s + ly * c]; }
  // libre: cae con su peso y gira
  suelta(h) { this.vy -= G * h; this.pon(this.x + this.vx * h, this.y + this.vy * h, this.a + this.w * h); }
  cierra(h) { this.vx = (this.x - this.ax) / h; this.vy = (this.y - this.ay) / h; this.w = (this.a - this.aa) / h; }
  // mueve el sólido libre como un cuerpo rígido: el punto (px, py) avanza d por n. Devuelve lo que pesa ahí (1/masa efectiva)
  peso(px, py, nx, ny) { const rn = (px - this.x) * ny - (py - this.y) * nx; return 1 / this.m + rn * rn / this.I; }
  empuja(px, py, nx, ny, l) { const rn = (px - this.x) * ny - (py - this.y) * nx; this.x += nx * l / this.m; this.y += ny * l / this.m; this.a += l * rn / this.I; this.c = cos(this.a); this.s = sin(this.a); }
}
const sarten = S => { const { Rb, Rr, H: h } = S; return new Solido('sarten', [-Rr - .004, h + .004, -Rr, h, -Rb, -TM / 2, Rb, -TM / 2, Rr, h, Rr + .004, h + .004], TM, .22); };
// el plato, derecho: la cara de comer en y = 0 en el centro y el ala que sube hasta el borde. La línea va por el medio de la loza
export const alaPlato = (P, r) => { const Rf = P.R * .56; return .02 * (P.R / .155) * max(0, (abs(r) - Rf) / (P.R - Rf)) ** 1.7; };
const plato = P => { const pt = []; for (let k = 0; k <= 16; k++) { const x = (k / 8 - 1) * P.R; pt.push(x, alaPlato(P, x) - TP / 2); } return new Solido('plato', pt, TP, .45, { m: P.m, I: P.m * P.R * P.R / 3 }); };
const cocina = () => [new Solido('encimera', [-3, ENCIMERA, CANTO, ENCIMERA, CANTO, 0], .004, .5), new Solido('suelo', [-3, 0, 3.5, 0], .004, .6), new Solido('techo', [-3, TECHO, 3.5, TECHO], .004, .6, { pega: 3 }), new Solido('campana', [CAMPANA.x0, CAMPANA.y + .25, CAMPANA.x0, CAMPANA.y, CAMPANA.x1, CAMPANA.y, CAMPANA.x1, CAMPANA.y + .25], .006, .6, { pega: 2 }), new Solido('nevera', [NEVERA[0], 0, NEVERA[0], NEVERA[1], NEVERA[0] + .7, NEVERA[1]], .004, .5), new Solido('pared', [-3, 0, -3, TECHO], .004, .5), new Solido('pared', [3.5, 0, 3.5, TECHO], .004, .5)];

// ---------- la tortilla: un corte por el diámetro, NC columnas por NR filas, en triángulos ----------
export class Tortilla {
  constructor(M, x0, yb, azar = Math.random, suelo = () => 0) {
    const n = this.n = NC * NR, R = M.R, t = M.grueso; this.M = M; this.R = R;
    this.x = new Float64Array(n * 2); this.p = new Float64Array(n * 2); this.v = new Float64Array(n * 2); this.va = new Float64Array(n * 2); this.m = new Float64Array(n); this.w = new Float64Array(n); this.X0 = new Float64Array(n * 2);
    this.en = new Array(n).fill(null); this.ax = new Float64Array(n); this.ay = new Float64Array(n); this.anx = new Float64Array(n); this.any = new Float64Array(n).fill(1); this.pega = new Float64Array(n); this.toca = new Uint8Array(n); this.quieta = false; this.comida = new Uint8Array(NC);
    this.u = new Float64Array(NC); this.cuerda = new Float64Array(NC); this.grueso = new Float64Array(NC);
    for (let i = 0; i < NC; i++) { const u = this.u[i] = (2 * i / (NC - 1) - 1) * R * .985, f = .62 + .38 * sqrt(max(0, 1 - (u / R) ** 8)), s0 = suelo(u), y0 = yb + s0 + t * (1 - f) * .3, y1 = yb + s0 * .5 + t * (1 - (1 - f) * .7); this.cuerda[i] = 2 * sqrt(max(R * R - u * u, (.16 * R) ** 2)); this.grueso[i] = y1 - y0; for (let r = 0; r < NR; r++) { const k = i * NR + r; this.x[k * 2] = x0 + u; this.x[k * 2 + 1] = y0 + (y1 - y0) * r / (NR - 1); } }
    this.X0.set(this.x); this.p.set(this.x);
    // cuajada: más por fuera y por abajo. De ahí la dureza y lo que estira antes de romperse
    const tri = [], jun = []; for (let i = 0; i < NC - 1; i++) for (let r = 0; r < NR - 1; r++) { const a = i * NR + r, b = a + NR, c = a + 1, d = b + 1; for (const q of (i + r) % 2 ? [[a, b, d], [a, d, c]] : [[a, b, c], [b, d, c]]) { tri.push(q); jun.push(i); } }
    const nt = this.nt = tri.length; this.t = new Uint16Array(nt * 3); this.j = Uint16Array.from(jun); this.iD = new Float64Array(nt * 4); this.V = new Float64Array(nt); this.mu = new Float64Array(nt); this.la = new Float64Array(nt); this.lim = new Float64Array(nt); this.ten = new Float64Array(nt); this.vivo = new Uint8Array(nt).fill(1); this.k = new Float64Array(nt);
    const X = this.x, ka = r => r ? 1 : M.fondo;
    tri.forEach(([a, b, c], e) => {
      let D = (X[a * 2] - X[c * 2]) * (X[b * 2 + 1] - X[c * 2 + 1]) - (X[b * 2] - X[c * 2]) * (X[a * 2 + 1] - X[c * 2 + 1]); if (D < 0) { [a, b] = [b, a]; D = -D; } this.t.set([a, b, c], e * 3);
      const m00 = X[a * 2] - X[c * 2], m01 = X[b * 2] - X[c * 2], m10 = X[a * 2 + 1] - X[c * 2 + 1], m11 = X[b * 2 + 1] - X[c * 2 + 1]; this.iD.set([m11 / D, -m01 / D, -m10 / D, m00 / D], e * 4);
      const uc = (X[a * 2] + X[b * 2] + X[c * 2]) / 3 - x0, fila = (a % NR + b % NR + c % NR) / 3 > (NR - 1) / 2 ? 1 : 0, prof = 2 * sqrt(max(R * R - uc * uc, (.16 * R) ** 2));
      const crudo = (1 - M.cuaje) * exp(-((uc / (.6 * R)) ** 2)) * ka(fila), kk = this.k[e] = 1 - crudo, E = M.E[1] + (M.E[0] - M.E[1]) * kk, nu = .42;
      this.V[e] = D / 2 * prof; this.mu[e] = E / (2 * (1 + nu)); this.la[e] = E * nu / ((1 + nu) * (1 - 2 * nu)); this.lim[e] = 1 + M.rompe[1] + (M.rompe[0] - M.rompe[1]) * kk;
      for (const i of [a, b, c]) this.m[i] += RHO * this.V[e] / 3;
    });
    this.masa = 0; for (let i = 0; i < n; i++) { this.w[i] = 1 / this.m[i]; this.masa += this.m[i]; }
    // las columnas no se rompen por dentro: así un trozo suelto sigue siendo tortilla
    this.col = new Float64Array(NC * (NR - 1)); for (let i = 0; i < NC; i++) for (let r = 0; r < NR - 1; r++) { const a = (i * NR + r) * 2; this.col[i * (NR - 1) + r] = hypot(X[a + 2] - X[a], X[a + 3] - X[a + 1]); }
    // lo crudo que queda arriba en cada columna: de ahí salen las gotas
    this.jugo = new Float64Array(NC); let sj = 0; for (let i = 0; i < NC; i++) { const c = (1 - M.cuaje) * exp(-((this.u[i] / (.6 * R)) ** 2)); this.jugo[i] = c * this.cuerda[i]; sj += this.jugo[i]; } for (let i = 0; i < NC; i++) this.jugo[i] *= M.jugo / (sj || 1);
    // pegada por abajo: poco en general y mucho en una zona, en veces el peso de cada columna
    const u0 = (azar() < .5 ? -1 : 1) * (.45 + azar() * .2), [base, pico] = M.pega; this.pegaTotal = 0;
    for (let i = 0; i < NC; i++) { let mc = 0; for (let r = 0; r < NR; r++) mc += this.m[i * NR + r]; const u = this.u[i] / R; this.pega[i * NR] = (base + pico * exp(-(((u - u0) / .35) ** 2))) * mc * G; this.pegaTotal += this.pega[i * NR]; }
    this.pega0 = Float64Array.from(this.pega); this.dant = new Float64Array(n); this.suelta = new Float64Array(n).fill(.005); for (let i = 0; i < NC; i++) { let mc = 0; for (let r = 0; r < NR; r++) mc += this.m[i * NR + r]; this.suelta[i * NR] = min(M.suelta ?? .009, .005 * Math.sqrt(1 + this.pega[i * NR] / (mc * G))); } /* lo muy pegado estira más antes de soltarse */ this.corte = new Float64Array(n); for (let i = 0; i < NC; i++) { let mc = 0; for (let r = 0; r < NR; r++) mc += this.m[i * NR + r]; this.corte[i * NR] = M.corte * mc * G; }
    this.piezas = new Int16Array(NC); this.rotos = 0; this.trozos();
  }
  junta(i) { for (let e = i * 2 * (NR - 1); e < (i + 1) * 2 * (NR - 1); e++) if (this.vivo[e]) return true; return false; }
  // los trozos son tiras de columnas seguidas
  trozos() { let p = 0; this.piezas[0] = 0; for (let i = 1; i < NC; i++) this.piezas[i] = this.junta(i - 1) ? p : ++p; this.np = p + 1; this.lista = Array.from({ length: this.np }, () => []); for (let i = 0; i < NC; i++) this.lista[this.piezas[i]].push(i); }
  centro(cols) { let X = 0, Y = 0, M = 0; for (const i of cols) for (let r = 0; r < NR; r++) { const k = i * NR + r; X += this.x[k * 2] * this.m[k]; Y += this.x[k * 2 + 1] * this.m[k]; M += this.m[k]; } return [X / M, Y / M, M]; }
  velocidad(cols) { let X = 0, Y = 0, M = 0; for (const i of cols) for (let r = 0; r < NR; r++) { const k = i * NR + r; X += this.v[k * 2] * this.m[k]; Y += this.v[k * 2 + 1] * this.m[k]; M += this.m[k]; } return [X / M, Y / M]; }
  // Neo-Hooke en dos dimensiones (Macklin y Müller 2021), como los postres de flan/: uno guarda la forma y otro el área
  elastico(h) {
    const { x, w, t, iD, V, mu, la, vivo, ten, lim: L } = this; let roto = false;
    for (let e = 0; e < this.nt; e++) {
      if (!vivo[e]) continue; const q = e * 3, A = t[q], B = t[q + 1], C = t[q + 2], a = A * 2, b = B * 2, c = C * 2, wa = w[A], wb = w[B], wc = w[C]; if (wa + wb + wc == 0) continue;
      const i0 = iD[e * 4], i1 = iD[e * 4 + 1], i2 = iD[e * 4 + 2], i3 = iD[e * 4 + 3], h2 = h * h;
      let ax = x[a] - x[c], ay = x[a + 1] - x[c + 1], bx = x[b] - x[c], by = x[b + 1] - x[c + 1];
      const f0 = ax * i0 + bx * i2, f1 = ax * i1 + bx * i3, f2 = ay * i0 + by * i2, f3 = ay * i1 + by * i3, s2 = f0 * f0 + f1 * f1 + f2 * f2 + f3 * f3;
      // ¿se rompe? lo más que estira, sacado de FᵀF
      const c0 = f0 * f0 + f2 * f2, c1 = f1 * f1 + f3 * f3, c2 = f0 * f1 + f2 * f3, est = sqrt((c0 + c1 + sqrt((c0 - c1) ** 2 + 4 * c2 * c2)) / 2);
      const J0 = (ax * by - bx * ay) * (i0 * i3 - i1 * i2); if (J0 < .25) { vivo[e] = 0; roto = true; this.rotos++; continue; } // aplastado del todo, o del revés: se rompe
      if (est > L[e]) { ten[e] += h; if (ten[e] > .004) { vivo[e] = 0; roto = true; this.rotos++; continue; } } else if (ten[e] > 0) ten[e] = max(0, ten[e] - h * .5);
      let gax = f0 * i0 + f1 * i1, gay = f2 * i0 + f3 * i1, gbx = f0 * i2 + f1 * i3, gby = f2 * i2 + f3 * i3, gcx = -gax - gbx, gcy = -gay - gby;
      let W = wa * (gax * gax + gay * gay) + wb * (gbx * gbx + gby * gby) + wc * (gcx * gcx + gcy * gcy), l = -s2 / (W + s2 / (mu[e] * V[e] * h2));
      x[a] += l * wa * gax; x[a + 1] += l * wa * gay; x[b] += l * wb * gbx; x[b + 1] += l * wb * gby; x[c] += l * wc * gcx; x[c + 1] += l * wc * gcy;
      ax = x[a] - x[c]; ay = x[a + 1] - x[c + 1]; bx = x[b] - x[c]; by = x[b + 1] - x[c + 1];
      const iA = i0 * i3 - i1 * i2, J = (ax * by - bx * ay) * iA, gam = 1 + mu[e] / la[e]; gax = by * iA; gay = -bx * iA; gbx = -ay * iA; gby = ax * iA; gcx = -gax - gbx; gcy = -gay - gby;
      W = wa * (gax * gax + gay * gay) + wb * (gbx * gbx + gby * gby) + wc * (gcx * gcx + gcy * gcy); l = -(J - gam) / (W + 1 / (la[e] * V[e] * h2));
      x[a] += l * wa * gax; x[a + 1] += l * wa * gay; x[b] += l * wb * gbx; x[b + 1] += l * wb * gby; x[c] += l * wc * gcx; x[c + 1] += l * wc * gcy;
    }
    // las columnas, casi rígidas
    for (let i = 0; i < NC; i++) for (let r = 0; r < NR - 1; r++) { const A = i * NR + r, B = A + 1, a = A * 2, b = B * 2, dx = x[b] - x[a], dy = x[b + 1] - x[a + 1], d = hypot(dx, dy), W = w[A] + w[B]; if (!W || d < 1e-9) continue; const l = (d - this.col[i * (NR - 1) + r]) / (W + 1e-9 / (h * h)) / d; x[a] += dx * l * w[A]; x[a + 1] += dy * l * w[A]; x[b] -= dx * l * w[B]; x[b + 1] -= dy * l * w[B]; }
    if (roto) this.trozos(); return roto;
  }
  // lo que se mueve de más dentro de cada trozo se frena; avanzar y girar, no
  calma(h) {
    const { x, v, m } = this, k = 1 - exp(-this.M.freno * h);
    for (const cols of this.lista) {
      let X = 0, Y = 0, VX = 0, VY = 0, M = 0; for (const i of cols) for (let r = 0; r < NR; r++) { const q = i * NR + r, o = q * 2; X += x[o] * m[q]; Y += x[o + 1] * m[q]; VX += v[o] * m[q]; VY += v[o + 1] * m[q]; M += m[q]; } X /= M; Y /= M; VX /= M; VY /= M;
      let L = 0, I = 0; for (const i of cols) for (let r = 0; r < NR; r++) { const q = i * NR + r, o = q * 2, rx = x[o] - X, ry = x[o + 1] - Y; L += m[q] * (rx * (v[o + 1] - VY) - ry * (v[o] - VX)); I += m[q] * (rx * rx + ry * ry); } const om = I > 0 ? L / I : 0;
      for (const i of cols) for (let r = 0; r < NR; r++) { const o = (i * NR + r) * 2, rx = x[o] - X, ry = x[o + 1] - Y; v[o] += (VX - om * ry - v[o]) * k; v[o + 1] += (VY + om * rx - v[o + 1]) * k; }
    }
  }
}

// ---------- la mano: la muñeca gira lo que sube el dedo; el brazo lo sigue hacia arriba ----------
export class Mano {
  constructor(x0, y0, sube = 0) { this.x0 = x0; this.y0 = y0; this.sube = sube; this.th = this.w = this.thT = 0; this.dir = -1; this.bx = this.by = this.vx = this.vy = this.bxT = this.byT = 0; this.remate = false; this.wr = 0; this.al = 0; this.vs = 0; }
  paso(h) {
    const M = MANO, K = M.wn * M.wn, C = 2 * M.z * M.wn, tope = this.remate ? max(M.remate, this.wr) : min(M.wmax, M.w0 + M.wk * this.vs); let a = lim(K * (this.thT - this.th) - C * this.w, -M.amax, M.amax); this.w = lim(this.w + a * h, -tope, tope); this.th += this.w * h; this.al = a;
    const wb = this.byT < this.by - .002 ? M.baja : M.bwn, k = wb * wb, c = 2 * M.bz * wb; this.vx += (k * (this.bxT - this.bx) - c * this.vx) * h; this.vy += (k * (this.byT - this.by) - c * this.vy) * h; this.bx += this.vx * h; this.by += this.vy * h;
  }
  // dónde está el eje de la muñeca
  get px() { return this.x0 + this.bx; }
  get py() { return this.y0 + this.by + this.sube * (1 - cos(this.th)) / 2; } // al girar se levanta lo justo para que el plato, boca abajo, no dé en el fuego
}

// ---------- la partida: una tortilla, su sartén, el plato y lo que pasa ----------
export class Vuelta {
  constructor(n = 0, { azar = Math.random } = {}) {
    const M = this.M = MESAS[n]; this.n = n; this.azar = azar; this.S = M.sarten; this.P = M.plato;
    this.sarten = sarten(this.S); this.plato = plato(this.P); this.cocina = cocina(); this.solidos = [this.sarten, this.plato, ...this.cocina];
    this.yPiv = MANO.eje; this.y0 = FUEGO + TM; this.Y0 = this.S.H + TM / 2 + alaPlato(this.P, this.S.Rr) + .0008; // el plato boca abajo, apoyado en el borde
    this.mano = new Mano(0, this.y0 + this.yPiv, 2 * abs(this.yPiv) + this.Y0 + .03); this.sarten.fija(0, this.y0, 0);
    this.platoX = -(this.S.Rr + this.P.R + .1); this.plato.fija(this.platoX, ENCIMERA + TP + .006, 0);
    this.tor = new Tortilla(M, 0, this.y0 + RP, azar, u => { const k = this.S.H / (this.S.Rr - this.S.Rb), d = abs(u) - this.S.Rb; return d > 0 ? d * k + min(1, d / .004) * (TM / 2 + RP) * (Math.hypot(1, k) - 1) : 0; }); for (let i = 0; i < NC; i++) { const k = i * NR; if (abs(this.tor.u[i]) < this.S.Rb + .01) { this.tor.en[k] = this.sarten; [this.tor.ax[k], this.tor.ay[k]] = this.sarten.local(this.tor.x[k * 2], this.tor.x[k * 2 + 1]); } } this.gotas = []; this.manchas = [];
    this.fase = 'cuaja'; this.t = 0; this.tf = 0; this.sucesos = []; this.carga = 0; this.agarre = MANO.agarre; this.ft = [0, 0]; this.hist = []; this.dedo = null; this.llevo = null; this.tostado = 0; this.quema = M.quema || 0;
    this.toco = {}; this.resultado = null; this.perro = null; this.quieto = 0; this.cogido = false;
    // que se asiente antes de que nadie la vea
    for (let k = 0; k < 120; k++) this.paso(1 / 240);
    this.t = 0; this.tf = 0; this.sucesos.length = 0;
  }
  // ---------- lo que hace el dedo ----------
  coge() { if (this.fase != 'cuaja') return false; this.fase = 'lleva'; this.tf = 0; this.llevo = { x: this.plato.x, y: this.plato.y, a: 0 }; return true; }
  lleva(x, y) { if (this.fase != 'lleva') return; const S = this.S, sobre = abs(x) < S.Rr + this.P.R + .02; this.llevo.x = lim(x, -1.2, .45); this.llevo.y = lim(y, sobre ? this.y0 + S.H + .05 : ENCIMERA + .03, 1.45); }
  // suelta el plato: si está encima de la sartén, se queda boca abajo en el borde
  deja() { if (this.fase != 'lleva') return false; const ok = abs(this.plato.x) < this.S.Rr * .9 && this.plato.y < this.y0 + .42; this.fase = ok ? 'tapa' : 'vuelve'; this.tf = 0; this.desde = [this.plato.x, this.plato.y, this.plato.a]; if (ok) this.sucesos.push({ q: 'tapa' }); return ok; }
  sujeta() { if (this.fase != 'tapada') return false; this.cogido = true; this.mano.byT = .012; this.sucesos.push({ q: 'sujeta' }); return true; }
  // s: lo que ha subido el dedo desde que sujeta, en pantallas. dx: lo que se ha ido de lado
  tira(s, dx = 0, ahora = this.t) { // ahora: el reloj del dedo, en segundos; de ahí lo rápido que sube
    const m = this.mano; if (this.fase == 'tapada' && this.cogido && s > .015) { this.fase = 'vuelta'; this.tf = 0; m.dir = dx > .01 ? -1 : dx < -.01 ? 1 : -1; this.sucesos.push({ q: 'vuelta' }); }
    if (this.fase != 'vuelta' || m.remate) return; if (this._ts != null && ahora > this._ts + 1e-4) m.vs = max(m.vs, (s - this._s) / (ahora - this._ts)); this._s = s; this._ts = ahora; const k = lim(s / MANO.vuelta, 0, 1); m.thT = m.dir * PI * max(k, abs(m.thT) / PI); m.byT = .012 + min(MANO.btope, max(0, s) * MANO.brazo); m.bxT = lim(dx * MANO.brazo * .5, -.15, .15);
  }
  // se levanta el dedo: si no ha llegado, la muñeca acaba la vuelta como puede (o vuelve atrás); el brazo frena y baja
  suelta() {
    const m = this.mano; if (this.fase == 'tapada') { this.cogido = false; m.byT = 0; return; } if (this.fase != 'vuelta') return;
    if (abs(m.thT) < PI - 1e-6) { if (abs(m.th) > PI * .42 || m.vs > MANO.sigue) { m.thT = m.dir * PI; m.remate = true; m.wr = min(MANO.wmax, MANO.w0 + MANO.wk * m.vs); } else { m.thT = 0; } } // con el impulso que lleva, la muñeca acaba la vuelta a esa velocidad
    m.byT = m.by; this.baja = .22;
  }
  // ---------- un cuadro ----------
  paso(dt) {
    this.t += dt; this.tf += dt; const n = max(1, Math.round(dt / PASO)), h = dt / n, T = this.tor; this.sucesos.push(...(this._antes || [])); this._antes = null;
    if (this.quema && ['cuaja', 'lleva', 'tapa', 'vuelve', 'tapada'].includes(this.fase)) { this.tostado = min(1, this.t / this.quema); if (this.tostado >= 1 && !this.resultado) this.acaba('quemada'); }
    if (this.quema) { const k = 1 + 1.6 * this.tostado ** 2; for (let i = 0; i < NC; i++) T.pega[i * NR] = T.pega0[i * NR] * k; }
    if (this.baja > 0) { this.baja -= dt; if (this.baja <= 0) { this.mano.byT = 0; this.mano.bxT = 0; } }
    const P0 = [this.plato.x, this.plato.y, this.plato.a], S0 = [this.sarten.x, this.sarten.y, this.sarten.a]; this.guion(dt);
    for (let s = 0; s < n; s++) this.micro(h, (s + 1) / n, P0, S0);
    this.gotea(dt); T.va.set(T.v); this.mueveGotas(dt); this.cuenta(dt);
  }
  // lo que pasa solo: la mano lleva el plato, lo asienta, levanta la sartén y devuelve la tortilla
  guion(dt) {
    const f = this.fase, u = this.tf, P = this.plato, S = this.S;
    if (f == 'lleva') { const L = this.llevo, k = 1 - exp(-dt * 26), x = P.x + (L.x - P.x) * k, y = P.y + (L.y - P.y) * k, a = P.a + (PI * suave((u - .04) / .3) - P.a) * min(1, dt * 30); this.dPlato = [x, y, a]; }
    else if (f == 'tapa' || f == 'vuelve') { const [x0, y0, a0] = this.desde, d = f == 'tapa' ? .16 : .4, k = suave(u / d), dest = f == 'tapa' ? this.asiento() : [this.platoX, ENCIMERA + TP + .006, 0]; this.dPlato = [x0 + (dest[0] - x0) * k, y0 + (dest[1] - y0) * k + (f == 'vuelve' ? sin(k * PI) * .08 : 0), a0 + (dest[2] - a0) * k]; if (u >= d) { this.fase = f == 'tapa' ? 'tapada' : 'cuaja'; this.tf = 0; this.sucesos.push({ q: f == 'tapa' ? 'clac' : 'deja' }); } }
    else if (f == 'vuelta') { const m = this.mano; if (abs(abs(m.th) - PI) < .09 && abs(m.w) < 1.6 && abs(m.thT) >= PI - 1e-6) { this.fase = 'asienta'; this.tf = 0; } else if (abs(m.th) < .05 && abs(m.w) < .5 && m.thT == 0 && u > .2) { this.fase = 'tapada'; this.tf = 0; } }
    else if (f == 'asienta' && u > .3) { this.fase = 'levanta'; this.tf = 0; this.desdeS = [this.sarten.x, this.sarten.y, this.sarten.a]; this.desde = [P.x, P.y, P.a]; this.dPlato = [...this.desde]; this.dSarten = [...this.desdeS]; } // el destino viejo del plato no vale: venía de antes de la vuelta
    else if (f == 'levanta') {
      const [sx, sy, sa] = this.desdeS, [px, py, pa] = this.desde, k1 = suave(u / .3), hueco = -(S.Rr + this.P.R + .03), sa0 = Math.round(sa / (2 * PI)) * 2 * PI, pa0 = Math.round(pa / (2 * PI)) * 2 * PI;
      if (u >= .45 && !this.resultado) this.evalua();
      let k2 = suave((u - 1.05) / .4), k3 = suave((u - .5) / .6);
      if (this.resultado && this.resultado != 'bien' && this.resultado != 'rota') { k2 = 0; k3 = 0; this.ensena = min(1, (this.ensena || 0) + dt * 2.5); } // si algo se queda pegado, la sartén se queda arriba y se gira hacia quien mira, enseñándolo (eso solo se dibuja)
      const top = sy + .17 * k1; this.dSarten = [sx, top + (this.y0 - top) * k2, sa + (sa0 - sa) * k2];
      this.dPlato = [px + (hueco - px) * k3, py + (this.y0 + S.H + .045 - py) * k3, pa + (pa0 - pa) * k3];
      if (u > 1.5) { this.fase = this.resultado == 'bien' ? 'devuelve' : 'fin'; this.tf = 0; this.desde = [...this.dPlato]; }
    } else if (f == 'devuelve') {
      // el borde del plato se apoya en el de la sartén y se inclina de una vez: la tortilla resbala dentro
      const [px, py, pa] = this.desde, k = suave(u / .4), inc = suave((u - .42) / .35) * .78, a = pa + (0 - pa) * k - inc, bx = this.P.R, by = alaPlato(this.P, this.P.R), ex = -S.Rr + .006, ey = this.y0 + S.H + TM + .003, c = cos(a), s = sin(a), cx = ex - (bx * c - by * s), cy = ey - (bx * s + by * c);
      this.dPlato = [px + (cx - px) * k, py + (cy - py) * k, a]; const [tx, ty] = this.tor.centro(this.tor.lista[0] || []); if (u > .55 && abs(tx) < S.Rb && ty < this.y0 + .05 && !this.metida) { this.metida = true; this.sucesos.push({ q: 'dentro' }); } if (this.metida && u > 1.2 || u > 2.6) { this.fase = 'recoge'; this.tf = 0; this.desde = [...this.dPlato]; }
    } else if (f == 'recoge') { const [x0, y0, a0] = this.desde, k = suave(u / .35); this.dPlato = [x0 + (this.platoX - x0) * k, y0 + (ENCIMERA + TP + .006 - y0) * k + sin(k * PI) * .05, a0 * (1 - k)]; if (u > .45) { this.fase = 'hecha'; this.tf = 0; } }
  }
  asiento() { const m = this.mano, sa = this.sarten.a, [x, y] = this.sarten.mundo(0, this.Y0); return [x, y, sa + PI]; }
  micro(h, k = 1, P0, S0) {
    const entre = (A, B) => [A[0] + (B[0] - A[0]) * k, A[1] + (B[1] - A[1]) * k, A[2] + (B[2] - A[2]) * k];
    const T = this.tor, m = this.mano, S = this.sarten, P = this.plato, f = this.fase;
    // la sartén va en la mano; el plato también, mientras la mano pueda
    if (!this.dSarten && !['cuaja', 'lleva', 'tapa', 'vuelve'].includes(f)) { m.paso(h); const c = cos(m.th), s = sin(m.th); S.pon(m.px + this.yPiv * s, m.py - this.yPiv * c, m.th); }
    else if (this.dSarten) S.pon(...(S0 ? entre(S0, this.dSarten) : this.dSarten)); else S.pon(S.x, S.y, S.a);
    if (P.libre) P.suelta(h); else if (['tapada', 'vuelta', 'asienta'].includes(f)) P.pon(...this.asiento()); else if (this.dPlato) P.pon(...(P0 ? entre(P0, this.dPlato) : this.dPlato)); else P.pon(P.x, P.y, P.a);
    if (P.libre && P.activo) this.platoChoca(h);
    // la tortilla
    const { x, p, v, w } = T, N = T.n;
    for (let i = 0; i < N; i++) { if (!w[i]) continue; const o = i * 2; v[o + 1] -= G * h; p[o] = x[o]; p[o + 1] = x[o + 1]; x[o] += v[o] * h; x[o + 1] += v[o + 1] * h; }
    if (T.elastico(h)) { this.sucesos.push({ q: 'rompe', n: T.np }); (this.rotura ??= {})[f] = (this.rotura[f] || 0) + 1; }
    this.ft[0] = this.ft[1] = 0; T.toca.fill(0);
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (let i = 0; i < N; i++) { const a = x[i * 2], b = x[i * 2 + 1]; if (a < x0) x0 = a; if (a > x1) x1 = a; if (b < y0) y0 = b; if (b > y1) y1 = b; }
    const cand = this._cand ??= []; cand.length = 0; for (let k = 0; k < this.solidos.length; k++) { const B = this.solidos[k]; if (!B.activo || B == P && (f == 'cuaja' || f == 'lleva' || f == 'vuelve')) continue; if (B.m || B.nombre == 'sarten') { if (B.x + B.rad < x0 || B.x - B.rad > x1 || B.y + B.rad < y0 || B.y - B.rad > y1) continue; } else { const q = B.bb; if (q[2] < x0 || q[0] > x1 || q[3] < y0 || q[1] > y1) continue; } cand.push(k); }
    for (let i = 0; i < N; i++) { if (!w[i]) continue; if (T.en[i]) this.pegada(i, h); for (const k of cand) this.choca(i, this.solidos[k], k, h); }
    this.entreSi(h);
    // lo que está apoyado en el plato (y no en la sartén) lo sostiene la mano con él
    let mc = 0; for (let i = 0; i < N; i++) if (T.toca[i] & 2 && !(T.toca[i] & 1)) mc += T.m[i]; this.mc = mc;
    for (let i = 0; i < N; i++) { const o = i * 2; if (!w[i]) { v[o] = v[o + 1] = 0; continue; } v[o] = (x[o] - p[o]) / h; v[o + 1] = (x[o + 1] - p[o + 1]) / h; }
    T.calma(h);
    if (P.libre && P.activo) P.cierra(h);
    if ((f == 'tapada' || f == 'vuelta') && abs(m.th) < PI * .88) this.aguanta(h);
  }
  // un punto pegado: vuelve a su sitio con una fuerza que tiene tope; si se aparta más de la cuenta, se despega
  // un punto pegado vuelve a su sitio con una fuerza que tiene tope: mucho si tiran de él hacia fuera y menos de lado (un pegote de huevo cede antes a un golpe de lado). Si se aparta más de la cuenta, se despega
  pegada(i, h) {
    const T = this.tor, B = T.en[i], lx = T.ax[i], ly = T.ay[i], wx = B.x + lx * B.c - ly * B.s, wy = B.y + lx * B.s + ly * B.c, o = i * 2, dx = wx - T.x[o], dy = wy - T.x[o + 1], d = hypot(dx, dy);
    const vd = (d - (T.dant[i] || 0)) / h; T.dant[i] = d; // lo deprisa que se aparta: un tirón seco arranca el huevo pegado; uno lento, no
    if (d > (B.nombre == 'sarten' ? T.suelta[i] : .005) || B.nombre == 'sarten' && vd > (this.M.arranca ?? 9) || !B.activo) { T.en[i] = null; T.dant[i] = 0; if (B.nombre == 'sarten') this.sucesos.push({ q: 'despega' }); return; } if (d < 1e-9) return;
    const nx = T.anx[i] * B.c - T.any[i] * B.s, ny = T.anx[i] * B.s + T.any[i] * B.c, dn = dx * nx + dy * ny, tx = dx - dn * nx, ty = dy - dn * ny, tl = hypot(tx, ty), k = T.w[i] * h * h, an = abs(dn) > 1e-12 ? min(abs(dn), T.pega[i] * k) / abs(dn) : 0, at = tl > 1e-12 ? min(tl, (T.corte[i] || T.pega[i]) * k) / tl : 0;
    T.x[o] += dn * nx * an + tx * at; T.x[o + 1] += dn * ny * an + ty * at;
  }
  choca(i, B, kb, h) {
    const T = this.tor, x = T.x, o = i * 2, dx = x[o] - B.x, dy = x[o + 1] - B.y, lx = dx * B.c + dy * B.s, ly = -dx * B.s + dy * B.c, bb = B.bb; if (lx < bb[0] || lx > bb[2] || ly < bb[1] || ly > bb[3]) return;
    cerca(B.P, lx, ly); const pen = B.g / 2 + RP - H.d; if (pen <= 0) return;
    const nx = H.nx * B.c - H.ny * B.s, ny = H.nx * B.s + H.ny * B.c, qx = B.ax + lx * B.ca - ly * B.sa, qy = B.ay + lx * B.sa + ly * B.ca;
    // lo que se ha movido el punto respecto del sólido en este paso
    const bwx = B.x + lx * B.c - ly * B.s - qx, bwy = B.y + lx * B.s + ly * B.c - qy; let rx = x[o] - T.p[o] - bwx, ry = x[o + 1] - T.p[o + 1] - bwy;
    const vn = -(rx * nx + ry * ny) / h, nuevo = !(T.toca[i] & (1 << kb)) && !((T.tocaA?.[i] ?? 0) & (1 << kb)); T.toca[i] |= 1 << kb;
    let wb = 0; if (B.libre) wb = B.peso(x[o], x[o + 1], nx, ny); const wi = T.w[i], s = wi / (wi + wb), cx0 = x[o], cy0 = x[o + 1];
    x[o] += nx * pen * s; x[o + 1] += ny * pen * s; rx += nx * pen; ry += ny * pen;
    const rn = rx * nx + ry * ny, tx = rx - rn * nx, ty = ry - rn * ny, tl = hypot(tx, ty), mu = B.roce * (B.nombre == 'sarten' && this.tostado ? 1 + this.tostado : 1), fr = tl > 1e-12 ? min(1, mu * pen / tl) * s : 0; x[o] -= tx * fr; x[o + 1] -= ty * fr;
    const ddx = x[o] - cx0, ddy = x[o + 1] - cy0;
    if (B.libre) { B.empuja(cx0, cy0, nx, ny, -pen * (1 - s) / wb); }
        if (vn > .35 && nuevo) { const g = this.toco[B.nombre] ??= { f: 0, m: 0 }; g.f = max(g.f, vn); g.m += T.m[i]; }
    // lo que toca el techo o la campana se queda pegado, a ratos
    if (B.pega && !T.en[i] && vn > .8) { const [ax, ay] = B.local(x[o], x[o + 1]); T.en[i] = B; T.ax[i] = ax; T.ay[i] = ay; T.pega[i] = B.pega * T.m[i] * G * (.6 + (1 - T.k[min(T.nt - 1, (i / NR | 0) * 4)]) * .8); }
  }
  // los trozos no se atraviesan entre sí, ni la tortilla si se dobla sobre sí misma
  entreSi(h) {
    const T = this.tor, x = T.x, w = T.w, D = .011;
    for (let i = 0; i < NC; i++) for (const ri of [0, NR - 1]) { const a = i * NR + ri; if (!w[a]) continue; for (let j = i + 3; j < NC; j++) { if (T.piezas[i] == T.piezas[j] && j - i < 5) continue; for (const rj of [0, NR - 1]) { const b = j * NR + rj; if (!w[b]) continue; const dx = x[b * 2] - x[a * 2], dy = x[b * 2 + 1] - x[a * 2 + 1], d2 = dx * dx + dy * dy; if (d2 > D * D || d2 < 1e-12) continue; const d = sqrt(d2), l = (D - d) / (w[a] + w[b]) / d; x[a * 2] -= dx * l * w[a]; x[a * 2 + 1] -= dy * l * w[a]; x[b * 2] += dx * l * w[b]; x[b * 2 + 1] += dy * l * w[b]; } } }
  }
  // el plato suelto contra la cocina; si da fuerte, se rompe
  platoChoca(h) {
    const P = this.plato, Q = P.P; let golpe = 0;
    for (let k = 0; k < Q.length; k += 4) { const lx = Q[k], ly = Q[k + 1]; for (const B of this.cocina) { const [px, py] = P.mundo(lx, ly); cerca(B.P, px, py); const pen = B.g / 2 + P.g / 2 - H.d; if (pen <= 0) continue; const [ax, ay] = P.antes(lx, ly), vx = (px - ax) / h, vy = (py - ay) / h, vn = -(vx * H.nx + vy * H.ny); golpe = max(golpe, vn); const nx = H.nx, ny = H.ny, wb = P.peso(px, py, nx, ny); P.empuja(px, py, nx, ny, pen / wb); const tx = vx - (vx * nx + vy * ny) * nx, ty = vy - (vx * nx + vy * ny) * ny, tl = hypot(tx, ty); if (tl > 1e-9) { const d = min(tl * h, .5 * pen), l = d / P.peso(px, py, tx / tl, ty / tl); P.empuja(px, py, -tx / tl, -ty / tl, l); } } }
    if (golpe > 2.2 && !this.platoRoto) { this.platoRoto = true; P.activo = false; this._antes = [{ q: 'platoRoto', x: P.x, y: P.y, f: golpe }]; } else if (golpe > .5) (this._antes ??= []).push({ q: 'golpe', en: 'loza', f: golpe, m: P.m });
  }
  // ¿puede la mano con el plato? Lo que hace falta para que siga a la sartén: su peso, lo que acelera y lo que empuja la tortilla
  aguanta(h) {
    const P = this.plato, hs = this.hist; hs.push(P.x, P.y); if (hs.length > 6) hs.splice(0, 2); if (hs.length < 6) return;
    const ax = (hs[4] - 2 * hs[2] + hs[0]) / (h * h), ay = (hs[5] - 2 * hs[3] + hs[1]) / (h * h), m = this.P.m, k = 1 - exp(-h / MANO.cede); this.fa = this.fa || [0, 0]; const mm = m + this.mc; this.fa[0] += (mm * ax - this.fa[0]) * k; this.fa[1] += (mm * (ay + G) - this.fa[1]) * k;
    const th = this.sarten.a, nx = -sin(th), ny = cos(th), Fn = this.fa[0] * nx + this.fa[1] * ny, Ft = abs(this.fa[0] * ny - this.fa[1] * nx), tira = max(0, -Fn), lado = Ft - (.8 * this.agarre + .5 * max(0, Fn)), sobra = max(0, tira - this.agarre, lado);
    this.esfuerzo = max(tira / this.agarre, Ft / (.8 * this.agarre + .5 * max(0, Fn))); this.carga = this.carga * exp(-h / .2) + sobra * h; this.maxE = max(this.maxE || 0, this.esfuerzo); this.maxC = max(this.maxC || 0, this.carga);
    // y la mano no sigue a una muñeca demasiado rápida: pasado lo que aguanta cada mesa, el plato se escapa. Así más deprisa es siempre más riesgo
    if (this.carga > MANO.aguante || abs(this.mano.w) > (this.M.escapa ?? 99) && abs(th) > .25 * PI) this.abre();
  }
  // la mano no puede: el plato se suelta con lo que llevaba
  abre() {
    const P = this.plato, hs = this.hist, h = PASO; P.libre = true; P.vx = (hs[4] - hs[2]) / h; P.vy = (hs[5] - hs[3]) / h; P.w = this.mano.w; this.fase = 'vuela'; this.tf = 0; this.abierto = { th: this.mano.th, w: this.mano.w }; this.sucesos.push({ q: 'abre', th: this.mano.th });
    // la muñeca, sin el plato, vuelve despacio a poner la sartén derecha
    this.mano.thT = 0; this.mano.remate = true; this.mano.byT = 0; this.mano.bxT = 0;
  }
  // ---------- las gotas de lo crudo ----------
  gotea(dt) {
    const T = this.tor, { x, v, va } = T; if (this.gotas.length > 140) return;
    for (let i = 0; i < NC; i++) {
      if (T.jugo[i] < 1 || T.comida[i]) continue; const a = (i * NR + NR - 1) * 2, b = a - 2;
      let nx = x[a] - x[b], ny = x[a + 1] - x[b + 1]; const l = hypot(nx, ny); nx /= l; ny /= l;
      const gx = -(v[a] - va[a]) / dt, gy = -G - (v[a + 1] - va[a + 1]) / dt, s = (gx * nx + gy * ny) / G, rotaAqui = (i > 0 && !T.junta(i - 1)) || (i < NC - 1 && !T.junta(i)), q = max(0, s - .3) * 4 + (rotaAqui ? .8 : 0);
      if (this.azar() < q * dt * T.jugo[i] / 4) { T.jugo[i] -= 1; this.gotas.push({ x: x[a] + nx * .004, y: x[a + 1] + ny * .004, vx: v[a] + nx * .15, vy: v[a + 1] + ny * .15, en: null, r: .003 + this.azar() * .004 }); }
    }
  }
  salpica(n, f) { const T = this.tor; for (let k = 0; k < n; k++) { const i = (this.azar() * NC) | 0; if (T.jugo[i] < 1) continue; T.jugo[i]--; const a = (i * NR + NR - 1) * 2, an = this.azar() * PI; this.gotas.push({ x: T.x[a], y: T.x[a + 1] + .005, vx: cos(an) * f * .4, vy: sin(an) * f * .5, en: null, r: .003 + this.azar() * .004 }); } }
  mueveGotas(dt) {
    const n = 4, h = dt / n;
    for (const g of this.gotas) { if (g.en) continue; for (let s = 0; s < n && !g.en; s++) { g.vy -= G * h; g.x += g.vx * h; g.y += g.vy * h; for (const B of this.solidos) { if (!B.activo) continue; const [lx, ly] = B.local(g.x, g.y), bb = B.bb; if (lx < bb[0] || lx > bb[2] || ly < bb[1] || ly > bb[3]) continue; cerca(B.P, lx, ly); if (H.d < B.g / 2 + .002) { const lnx = H.nx, lny = H.ny; g.en = B; g.lx = lx + lnx * (B.g / 2 + .001 - H.d); g.ly = ly + lny * (B.g / 2 + .001 - H.d); g.nx = lnx; g.ny = lny; this.sucesos.push({ q: 'gota', en: B.nombre }); break; } } } }
    if (this.gotas.length > 160) this.gotas.splice(0, this.gotas.length - 160);
  }
  // ---------- lo que ha pasado ----------
  cuenta(dt) {
    const T = this.tor; T.tocaA = Uint8Array.from(T.toca);
    for (const [en, g] of Object.entries(this.toco)) { this.sucesos.push({ q: 'golpe', en, f: g.f, m: g.m }); if (g.f > 1.3 && (en == 'plato' || en == 'suelo' || en == 'encimera' || en == 'techo' || en == 'campana' || en == 'nevera')) this.salpica(min(8, g.f * 3 | 0), g.f); this.toco[en] = null; delete this.toco[en]; }
    if (this.fase == 'vuela' && !this.resultado) {
      for (const cols of T.lista) {
        if (T.comida[cols[0]]) continue; const [cx, cy, mm] = T.centro(cols), [vx, vy] = T.velocidad(cols), toca = cols.some(i => [0, 1, 2].some(r => T.toca[i * NR + r] || T.tocaA[i * NR + r]));
        const b = PERRO.boca; if (mm > .08 * T.masa && hypot(cx - b[0], cy - b[1]) < PERRO.alcance && (cy > .06 || !toca)) { for (const i of cols) T.comida[i] = 1; for (const i of cols) for (let r = 0; r < NR; r++) T.w[i * NR + r] = 0; this.perro = { cols, x: cx, y: cy }; this.sucesos.push({ q: 'perro', x: cx, y: cy }); this.marca('perro'); }
      }
      for (const n of ['techo', 'campana', 'nevera', 'suelo', 'encimera']) if (this.tocado(n)) this.marca(n);
      let rapido = 0; for (let i = 0; i < T.n; i++) if (T.w[i]) rapido = max(rapido, hypot(T.v[i * 2], T.v[i * 2 + 1])); this.quieto = rapido < .08 && !T.en.some(e => e && e.pega) ? this.quieto + dt : 0;
      if (this.quieto > .5 || this.tf > 6 || this.perro && this.tf > 1.2) this.acaba(this.peor());
    }
  }
  tocado(nombre) { const k = this.solidos.findIndex(b => b.nombre == nombre), T = this.tor; return T.toca.some(t => t & (1 << k)); }
  marca(n) { (this.donde ??= new Set).add(n); }
  peor() { const d = this.donde || new Set; return d.has('perro') ? 'perro' : d.has('techo') || d.has('campana') ? 'techo' : d.has('nevera') ? 'nevera' : d.has('suelo') ? 'suelo' : d.has('encimera') ? 'encimera' : this.platoRoto ? 'suelo' : 'plato'; }
  acaba(q) { if (this.resultado) return; this.resultado = q; if (this.fase != 'levanta') { this.fase = 'fin'; this.tf = 0; } this.sucesos.push({ q: 'fin', r: q, donde: [...(this.donde || [])] }); }
  // al levantar la sartén: ¿qué hay en el plato y qué se ha quedado pegado?
  evalua() {
    const T = this.tor, P = this.plato, S = this.sarten; let enPlato = 0, enSarten = 0, mayor = 0;
    for (const cols of T.lista) { let a = 0, b = 0, mm = 0; for (const i of cols) for (let r = 0; r < NR; r++) { const k = i * NR + r, [lx, ly] = P.local(T.x[k * 2], T.x[k * 2 + 1]), dp = abs(lx) < this.P.R + .01 ? (cerca(P.P, lx, ly), H.d) : 9, [sx, sy] = S.local(T.x[k * 2], T.x[k * 2 + 1]); mm += T.m[k]; if (T.en[k] == S || sy < this.S.H && abs(sx) < this.S.Rr && sy > -.01) b += T.m[k]; else if (dp < .05) a += T.m[k]; } if (b > a) enSarten += mm; else { enPlato += mm; mayor = max(mayor, mm); } }
    this.reparto = { plato: enPlato / T.masa, sarten: enSarten / T.masa, entera: mayor / T.masa, trozos: T.np };
    this.acaba(enSarten > .85 * T.masa ? 'pegada' : enSarten > .06 * T.masa ? 'mitad' : mayor > .93 * T.masa ? 'bien' : 'rota');
  }
}
export { MESAS };
// Para las pruebas y el teclado: el plato, ya puesto
Vuelta.prototype.tapaYa = function () { if (this.fase != 'cuaja') return; this.fase = 'tapada'; this.tf = 0; this.plato.fija(...this.asiento()); };
