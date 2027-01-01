// La varilla: puntos en un plano, unidos por tramos que casi no se estiran y que se resisten a doblarse.
// No sabe nada de la pantalla. Vale para todos los materiales; lo que cambia son los números de materiales.js.
const { abs, sqrt, atan, atan2, sin, cos, sign, min, max, exp, hypot, PI } = Math;
export const azar = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const blando = t => { const q = min(1, (t - .3) / .4); return q * q * (3 - 2 * q); };
export const SUELO = -.72, MORDAZA = .33;   // la mesa y la media anchura del tornillo, cuya boca está en y = 0

export class Varilla {
  constructor(mat, semilla = Math.random() * 1e9) {
    const a = azar(semilla), N = mat.N, n = N + 1, F = () => new Float64Array(n); this.mat = mat; this.N = N; this.n = n; this.ds = mat.L / N; this.t = 0;
    this.x = F(); this.y = F(); this.vx = F(); this.vy = F(); this.fx = F(); this.fy = F(); this.ex = F(); this.ey = F(); this.l = F(); this.l0 = F().fill(this.ds);
    this.th = F(); this.thp = F(); this.k0 = F(); this.cansancio = F(); this.calor = F(); this.limite = F(); this.vol = F(); this.tension = F(); this.temp = F(); this.M = F(); this.lim = F().fill(1); this.s = F(); this.duro = F().fill(1); this.corte = new Uint8Array(n); this.fijo = new Uint8Array(n);
    for (let i = 0; i < n; i++) { this.y[i] = i * this.ds; this.limite[i] = 1 + (a() * 2 - 1) * (mat.dispersion ?? .04); if (mat.tau) this.x[i] = (i / N) ** 2 * .004; if (mat.forma) this.lim[i] = mat.forma.limite(i / N); }
    const cin = .5 + a() * .25; for (let i = 0; i < n; i++) this.vol[i] = 1 - .34 * exp(-(((i / N - cin) / .17) ** 2));
    this.fluye = !!mat.tau; this.prisa = F(); this.suerte = .8 + a() * .45; this.fijos = this.fluye ? 4 : 2; for (let i = 0; i < this.fijos; i++) this.fijo[i] = 1;
    if (this.fluye) { this.dt = 7e-5; } else this.rapidez(mat.cMano || mat.c);
    this.dedo = null; this.roturas = []; this.gasto = 0; this.fuerza = 0; this.gamma = mat.amortigua; this.rota = false; this.lado = a() < .5 ? -1 : 1;
  }
  // En la mano la onda va más lenta: la forma es la misma y cuesta la mitad de pasos. Al romperse, la de verdad
  rapidez(c) { const w = 4 * c / this.ds ** 2; this.w = w; this.dt = 1.35 / w; this.B = c ** 2; this.EA = (1.05 * c / this.ds) ** 2; }
  radio(s) { return !this.fluye ? this.mat.r : this.mat.r * sqrt(this.vol[s] * this.ds / max(this.l[s] || this.ds, 1e-6)); }

  // coger: el dedo no salta a la varilla, arrastra desde donde esté. i es el punto cogido
  coge(i) { const m = this.mat; if (m.agarre != 'punto') i = this.n - 1; i = max(this.fijos + 3, min(this.n - 1, i)); this.dedo = { i, x: this.x[i], y: this.y[i], mx: this.x[i], my: this.y[i], b: this.angulo(), a: 0 };
    if (m.agarre == 'pellizco') { this.pinza = []; for (let j = this.n - 5; j < this.n; j++) { this.fijo[j] = 1; this.pinza.push([j, this.x[j] - this.x[i], this.y[j] - this.y[i]]); } } return this.dedo; }
  mueve(x, y) { const d = this.dedo; if (!d) return; d.mx = x; d.my = max(y, this.mat.agarre == 'punto' ? .035 : this.fluye && abs(x) > MORDAZA + .1 ? SUELO + .12 : .05); }
  suelta() { if (this.pinza) for (const [j] of this.pinza) this.fijo[j] = 0; this.pinza = null; this.dedo = null; this.fuerza = 0; }
  angulo() { return atan2(this.x[this.n - 1], max(this.y[this.n - 1], .001)); }
  // el espagueti se coge con dos dedos, que también lo giran: así la curva es un arco, igual de doblada en todas partes
  // La punta va al sitio del arco que queda más cerca del dedo; si el dedo se pasa, aprieta más
  arco(d) { if (d.ux === d.mx && d.uy === d.my) return d.ub; d.ux = d.mx; d.uy = d.my; const X = abs(d.mx), L = this.mat.L; let m = 9, b = 0; for (let i = 0; i <= 90; i++) { const a = i / 90 * 1.75, c = (i ? sin(a) / a : 1) * L, q = hypot(sin(a) * c - X, cos(a) * c - d.my); if (q < m) { m = q; b = a; } } return d.ub = min(1.75, b * 1.3 + (X > .03 || d.my < L * .9 ? max(0, m - .03) * .8 : 0)) * (X < .03 && d.b ? sign(d.b) : sign(d.mx) || 1); }

  avanza(t) { const k = max(1, Math.round(t / this.dt)), h = min(this.dt, t / k); const q = this.roturas.length; for (let i = 0; i < k; i++) { this.paso(h); if (this.roturas.length > q) { if (this.mat.cMano) this.rapidez(this.mat.c); return (i + 1) * h; } } if (this.mat.kCede) this.enfria(t); return t; }

  paso(h) { const { n, N, x, y, vx, vy, fx, fy, ex, ey, l, l0, corte, th, thp, ds, fluye, fijo, mat } = this; this.t += h; fx.fill(0); fy.fill(0);
    const mas = fluye ? 1 : ds, g = fluye ? (this.suelto ? 26 : 9) : 0, funde = mat.fuego == 'funde', recuece = mat.fuego == 'recuece', recuerda = mat.fuego == 'recuerda', { duro, lim, temp } = this;
    for (let s = 0; s < N; s++) { if (corte[s]) continue; const dx = x[s + 1] - x[s], dy = y[s + 1] - y[s], q = sqrt(dx * dx + dy * dy) + 1e-12, ux = dx / q, uy = dy / q; ex[s] = ux; ey[s] = uy; l[s] = q; let T;
      if (fluye) { // estirar: un muelle que se va olvidando de cuánto medía
        const e = q / l0[s] - 1, v = this.vol[s], A = v * ds / q, rel = (vx[s + 1] - vx[s]) * ux + (vy[s + 1] - vy[s]) * uy, lam = q / (ds * v); T = mat.E / ds * A * e + 30 / ds * .01 * A * rel / q;
        l0[s] += l0[s] * e * h * (1 + mat.ablanda * max(0, lam - 1)) / mat.tau; this.tension[s] = e; if (q < ds * .25) T -= mat.E / ds * (ds * .25 / q - 1);
        if (e > mat.tiron * this.limite[s] && lam < 2.6 && !(fijo[s] && fijo[s + 1])) { this.parte(s, 'seco'); continue; }
        if (this.radio(s) < mat.hilo) { this.parte(s, 'hilo'); continue; }
      } else T = this.EA * (q / ds - 1);
      fx[s] += T * ux; fy[s] += T * uy; fx[s + 1] -= T * ux; fy[s + 1] -= T * uy; }
    const am = fluye ? 0 : .3 / this.w;
    for (let i = 1; i < N; i++) { if (corte[i - 1] || corte[i]) { th[i] = 0; continue; } const ax = ex[i - 1], ay = ey[i - 1], bx = ex[i], by = ey[i], cr = ax * by - ay * bx, q = 2 * cr / max(.08, 1 + ax * bx + ay * by), q2 = q * q, a = q2 < .6 ? q * (1 - q2 / 12 + q2 * q2 / 80) : 2 * atan(q / 2), da = (a - th[i]) / h; th[i] = a; let M;
      if (fluye) { const r = this.radio(i), B = mat.E * r * r * .05 / l[i]; M = B / ds * (a - thp[i]) + B / ds * 1e-5 * da; thp[i] += (a - thp[i]) * h / mat.tau * .6; }
      else { const s = this.s[i]; let Bi = this.B;
        // el fuego: el chocolate se vuelve blando y fluye, al cobre se le va la dureza y el nitinol vuelve a su forma
        if (s) { if (funde) { Bi *= 1 - .96 * s; thp[i] += ((a - thp[i]) * s * 26 + .03 * this.lado) * s * h; } else { this.cansancio[i] *= 1 - h * s * 7; if (recuerda) { const q = thp[i], v = (7 * abs(q) + .35) * s * h; thp[i] = abs(q) < v ? 0 : q - sign(q) * v; } } }
        M = Bi / ds * (a - thp[i]);
        if (mat.kCede) { const c = this.cansancio[i], My = this.B * mat.kCede * lim[i] * (recuece ? 1 - .5 * s : recuerda ? 1 + 1.5 * s : 1) * duro[i] * (c > .55 && !recuerda ? 1 - .75 * (c - .55) / .45 : 1);
          if (abs(M) > My) { const d = (abs(M) - My) * ds / this.B; thp[i] += sign(M) * d; M = sign(M) * My; this.cansancio[i] += d / (mat.aguante * this.suerte); this.calor[i] += d * .9; this.gasto += d; duro[i] = this.dureza(i); if (this.cansancio[i] > 1 && !recuerda) { this.parte(i, 'cansado'); continue; } } }
        else { const e = abs(a - thp[i]) / (mat.kRota * ds * this.limite[i] * lim[i] * (1 + 60 * s)) - 1; if (e > 0) { if ((this.prisa[i] += e * h) > mat.tarda && !this.cerca(i)) { this.parte(i, 'seco'); continue; } } else if (this.prisa[i]) this.prisa[i] = 0; }
        this.M[i] = M; M += Bi / ds * am * da; }
      const p0 = M / l[i - 1], p1 = M / l[i], x0 = -ay * p0, y0 = ax * p0, x1 = -by * p1, y1 = bx * p1; fx[i + 1] -= x1; fy[i + 1] -= y1; fx[i - 1] -= x0; fy[i - 1] -= y0; fx[i] += x0 + x1; fy[i] += y0 + y1; }
    const d = this.dedo; if (d) this.tira(d, h);
    const k = exp(-this.gamma * h), im = h / mas; for (let i = 0; i < n; i++) { if (fijo[i]) continue; vx[i] = (vx[i] + fx[i] * im) * k; vy[i] = (vy[i] + fy[i] * im - (funde ? 7 * this.s[i] : g) * h) * k; x[i] += vx[i] * h; y[i] += vy[i] * h; }
    if (fluye || funde) { this.hh = h; this.choca(); } }

  dureza(i) { return 1 + this.mat.dura * (1 - exp(-this.cansancio[i] * (this.mat.acritud || 6))); }

  tira(d, h) { const { x, y, vx, vy, fx, fy, n, ds, mat } = this;
    if (mat.agarre == 'pellizco') { const f = 1 - exp(-h * 45), ox = d.x, oy = d.y; d.x += (d.mx - d.x) * f; d.y += (d.my - d.y) * f; for (const [j, px, py] of this.pinza) { vx[j] = (d.x - ox) / h; vy[j] = (d.y - oy) / h; x[j] = d.x + px; y[j] = d.y + py; } return; }
    if (mat.agarre == 'arco') { const meta = this.quieto ? d.b : this.arco(d), v = max(-5 * h, min(5 * h, (meta - d.b) * (1 - exp(-h * 30)))); d.b += v; const b = d.b, c = (abs(b) < .001 ? 1 : sin(b) / b) * (mat.L - ds), X = sin(b) * c, Y = cos(b) * c + ds, k = this.B * 60000, kd = .9 * sqrt(k * ds); d.x = X; d.y = Y;
      for (const [j, q] of [[n - 1, 0], [n - 2, ds]]) { const tx = X - sin(2 * b) * q, ty = Y - cos(2 * b) * q; fx[j] += (tx - x[j]) * k - vx[j] * kd; fy[j] += (ty - y[j]) * k - vy[j] * kd; } this.fuerza = abs(b); return; }
    const i = d.i, al = i * ds, r = hypot(d.mx, d.my), e = r > al * .995 ? al * .995 / r : 1, f = 1 - exp(-h * 40), ox = d.x, oy = d.y; d.x += (d.mx * e - d.x) * f; d.y += (d.my * e - d.y) * f; const k = this.B * 900, kd = 2.2 * sqrt(k * ds * 4); let qx = (d.x - x[i]) * k + ((d.x - ox) / h - vx[i]) * kd, qy = (d.y - y[i]) * k + ((d.y - oy) / h - vy[i]) * kd; const q = hypot(qx, qy), tope = this.B * (mat.kCede * (1 + mat.dura * .5) || mat.kRota * 2) / al * 9; if (q > tope) { qx *= tope / q; qy *= tope / q; } fx[i] += qx; fy[i] += qy; this.fuerza = q / tope; }

  // en la plastilina: la mesa y el tornillo
  choca() { const { n, x, y, vx, vy, fijo, l } = this; for (let i = this.fijos; i < n; i++) { if (fijo[i]) continue; const r = this.radio(min(i, this.N - 1)) * .9, enc = abs(x[i]) < MORDAZA; let s = SUELO + r; if (enc && y[i] > -.12) s = !this.rota && abs(x[i]) < .13 || i < this.fijos + 6 ? -9 : r; else if (enc && y[i] < 0) { x[i] = sign(x[i]) * MORDAZA; vx[i] = 0; } if (y[i] < s) { if (vy[i] < -1.2) this.golpe = max(this.golpe || 0, -vy[i]); y[i] += min(s - y[i], max(.9, -vy[i]) * this.hh); if (vy[i] < 0) vy[i] = 0; vx[i] *= .97; } } }

  cerca(i) { for (let j = max(0, i - 3); j < min(this.N, i + 3); j++) if (this.corte[j]) return true; return false; }
  parte(s, como) { if (this.corte[s]) return; if (!this.rota) { this.k0.set(this.th); this.rota = true; } this.corte[s] = 1; this.th[s] = this.th[s + 1] = 0; this.roturas.push({ s, t: this.t, como }); }
  // el mechero: calienta lo que tiene a menos de un palmo de la llama
  calienta(x, y, t) { let m = 0; for (let i = 0; i < this.n; i++) { const q = exp(-(((this.x[i] - x) ** 2 + (this.y[i] - y) ** 2) / .0075)); this.temp[i] = min(1, this.temp[i] + q * t * 2.6); m = max(m, q); } return m; }
  entibia(t) { const c = this.temp, k = min(.24, t * 6), q = exp(-t / (this.mat.guarda || 3)); for (let i = 1; i < this.n; i++) c[i] = (c[i] + k * ((c[i - 1] + c[min(this.N, i + 1)]) / 2 - c[i])) * q; c[0] = c[1]; for (let i = 0; i < this.n; i++) { this.s[i] = c[i] > .3 ? blando(c[i]) : 0; if (this.mat.kCede) this.duro[i] = this.dureza(i); } }
  // lo que mide la máquina de ensayos: cuánto está doblado (o estirado) y cuánta fuerza hace, 1 = la de partirse o ceder
  medida() { const m = this.mat; if (this.fluye) { let e = 0, k = 0; for (let s = this.fijos; s < this.n - 6; s++) if (!this.corte[s]) { e += this.tension[s] * this.vol[s] * this.ds / this.l[s]; k++; } const d = this.dedo; return [d ? max(0, hypot(d.x, d.y) / m.L - 1) : 0, e / max(1, k) / m.tiron * 1.5]; }
    // fuerza, la del punto que más hace. Doblez, el que multiplicado por esa fuerza da el trabajo que se está poniendo: así vale aunque se doble por varios sitios
    const { M, th } = this, u = this.antes ??= new Float64Array(this.n); let j = this.j || 1, w = 0; for (let i = 1; i < this.N; i++) { if (abs(M[i]) > abs(M[j]) * (j == this.j ? 1.25 : 1)) j = i; } this.j = j; for (let i = 1; i < this.N; i++) { w += M[i] * (th[i] - u[i]); u[i] = th[i]; } if (abs(M[j]) > this.B * .02) this.doblez = (this.doblez || 0) + w / M[j]; return [-(this.doblez || 0), -M[j] / this.B / (m.kCede ? m.kCede * (1 + m.dura) : m.kRota)]; }
  // cuánto queda torcido, sumando a un lado y a otro, y cuánto de lado
  torcido() { let a = 0; for (const q of this.thp) a += abs(q); return a; }
  // el calor del doblez se reparte y se va
  enfria(t) { const c = this.calor, k = min(.2, t * 3), q = exp(-t / 3.2); for (let i = 1; i < this.N; i++) c[i] = (c[i] + k * ((c[i - 1] + c[i + 1]) / 2 - c[i])) * q; }
  // los trozos, de abajo arriba: [primero, último]
  trozos() { const r = []; let a = 0; for (let s = 0; s < this.N; s++) if (this.corte[s]) { r.push([a, s]); a = s + 1; } r.push([a, this.N]); return r; }
}
