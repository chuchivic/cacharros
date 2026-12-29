// El vidrio en la punta de la caña. Cómo funciona, en ../README.md.
// Todo va en el sistema de la caña, que gira con ella: x a lo largo, Y y Z a lo ancho. Es la gravedad la que da vueltas.
export const N = 80, M = 64, K = 48;          // anillos de vidrio, puntos por anillo, tramos del eje
export const TUBO = .075, XH = 1.6;           // radio de la caña, dónde está la boca del horno
const X0 = -.13, R0 = .104, PESO = .13, TENSION = .0016, SOPLO = .0085, CENTRIFUGA = 5e-4, MIN = .0135;
const blando = mu => 1 / (1 + .12 * mu);         // cuánto cede a una herramienta, que aprieta mucho más que el aire
const lim = (v, a, b) => v < a ? a : v > b ? b : v, F = n => new Float64Array(n);

// Viscosidad del vidrio de ventana (ley de Vogel-Fulcher-Tammann), 1 a 1100 °C. El exponente va algo rebajado para que dé tiempo a jugar.
export const viscosidad = T => Math.pow(10, .75 * (4215 / (Math.max(T, 420) - 263) - 5.036));

export class Vidrio {
  constructor() {
    const n = N + 1; this.x = F(n); this.r = F(n); this.v = F(n); this.T = F(n); this.h = F(n); this.A = F(n); this.mu = F(n);
    this.nx = F(n); this.nr = F(n); this.kS = F(n); this.kT = F(n);
    this.e = [F(n), F(n)]; this.d = [F(n), F(n)]; this.o = [F(n), F(n)];   // burbuja descentrada, panza de lado, ovalado
    this.gx = F(n); this.gr = F(n); this.vx = F(n); this.vr = F(n);
    this.t = F(3 * (K + 1)); this.u = F(3 * (K + 1)); this.c = F(3 * (K + 1)); this.tira = F(K + 1);
    this.empieza();
  }
  empieza() {
    // Una gota recién cogida del horno, con la primera burbuja ya dentro
    const R = .285, cx = .36, P = []; for (let i = 0; i <= 600; i++) { const x = X0 + (cx + R - X0) * i / 600, b = x > cx - R ? Math.sqrt(Math.max(0, R * R - (x - cx) ** 2)) : 0, k = TUBO + (R0 - TUBO) * Math.sqrt(Math.min(1, (x - X0) / .05)) + .03 * Math.exp(-(((x + .01) / .06) ** 2)), s = x < cx ? Math.pow(k ** 5 + b ** 5, .2) : b; P.push([x, s]); }
    const L = [0]; for (let i = 1; i < P.length; i++) L.push(L[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
    for (let i = 0, j = 0; i <= N; i++) { const s = L.at(-1) * i / N; while (j < L.length - 2 && L[j + 1] < s) j++; const k = lim((s - L[j]) / (L[j + 1] - L[j]), 0, 1); this.x[i] = P[j][0] + (P[j + 1][0] - P[j][0]) * k; this.r[i] = P[j][1] + (P[j + 1][1] - P[j][1]) * k; }
    this.r[N] = 0; for (const q of [...this.e, ...this.d, ...this.o]) q.fill(0);
    this.geometria();
    for (let i = 0; i <= N; i++) { const h = this.x[i] < .1 ? this.r[i] * .8 : .2, H = (this.kS[i] + this.kT[i]) / 2; this.v[i] = this.A[i] * (h - H * h * h + this.kS[i] * this.kT[i] * h * h * h / 3); this.T[i] = 1130 - 110 * Math.exp(-(this.x[i] - X0) / .12); }
    for (let k = 0; k <= K; k++) { this.t.set([1, 0, 0], 3 * k); this.u.set([0, 1, 0], 3 * k); }
    this.V = this.volumen(); this.V0 = this.V; this.masa = this.v.reduce((a, b) => a + b); this.roto = null; this.corte = 0; this.labio = 0; this.pin = null; this.aire = 0; this.grosor(); this.eje();
  }
  volumen() { const { x, r } = this; let V = 0; for (let i = 0; i < N; i++) V += (r[i] * r[i] + r[i] * r[i + 1] + r[i + 1] * r[i + 1]) * (x[i + 1] - x[i]); return V * Math.PI / 3; }
  geometria() { // normales, curvaturas y área de cada anillo
    const { x, r, nx, nr, kS, kT, A } = this; this.largo = 0;
    for (let i = 0; i <= N; i++) { const a = Math.max(0, i - 1), b = Math.min(N, i + 1); let tx = x[b] - x[a], tr = r[b] - r[a]; if (i == N) { tx = 0; tr = -1; } const l = Math.hypot(tx, tr) || 1; nx[i] = -tr / l; nr[i] = tx / l; }
    A.fill(0);
    for (let i = 0; i < N; i++) { const l = Math.hypot(x[i + 1] - x[i], r[i + 1] - r[i]), a = Math.PI * l; this.largo += l; A[i] += a * (.75 * r[i] + .25 * r[i + 1]); A[i + 1] += a * (.25 * r[i] + .75 * r[i + 1]); }
    for (let i = 1; i < N; i++) { const l = Math.hypot(x[i + 1] - x[i - 1], r[i + 1] - r[i - 1]) || 1e-6, a = Math.atan2(nx[i + 1], nr[i + 1]) - Math.atan2(nx[i - 1], nr[i - 1]); kS[i] = lim(a / l, -12, 12); kT[i] = nr[i] / Math.max(r[i], .01); }
    kS[0] = kS[1]; kT[0] = kT[1]; kS[N] = kT[N] = kT[N - 1] = kS[N - 1];
  }
  grosor() { // el vidrio que le toca a cada anillo, repartido hacia dentro
    const { h, v, A, kS, kT, r, T, mu } = this; let min = 9;
    for (let i = 0; i <= N; i++) { const ks = Math.max(kS[i], -1.5), H = (ks + kT[i]) / 2, G = Math.max(0, ks * kT[i]), q = v[i] / Math.max(A[i], 1e-7), tope = .9 / Math.max(kS[i], kT[i], 1.2); let g = Math.min(q, tope); for (let n = 0; n < 5; n++) { const f = g - H * g * g + G * g * g * g / 3 - q, df = 1 - 2 * H * g + G * g * g; g = lim(g - f / Math.max(df, .15), .002, tope); } h[i] += ((g - h[i]) || 0) * (h[i] ? .4 : 1); mu[i] = viscosidad(T[i]); }
    for (let n = 0; n < 2; n++) for (let i = 1; i < N; i++) h[i] += .25 * (h[i - 1] + h[i + 1] - 2 * h[i]);
    h[N] = h[N - 1]; for (let i = 12; i <= N; i++) if (h[i] < min && r[i] > .12) { min = h[i]; this.fino = i; } this.hMin = min;
  }
  eje() { // del giro de cada tramo, dónde queda el centro
    const { c, t, tira } = this, L = this.x[N] - X0, l = L / K; c[0] = X0; c[1] = c[2] = 0;
    for (let k = 0; k < K; k++) for (let j = 0; j < 3; j++) c[3 * k + 3 + j] = c[3 * k + j] + l * (t[3 * k + j] + t[3 * k + 3 + j]) / 2;
  }
  // w: vueltas de la caña (rad/s), th: ángulo, soplo: 0 a 1, p: cuánto está empujada hacia el horno
  paso(dt, { w = 0, th = 0, soplo = 0, p = 0 } = {}) {
    if (this.roto) return; const n = Math.ceil(dt / .006); for (let i = 0; i < n && !this.roto; i++) this.pasito(dt / n, w, th, soplo, p);
    const s = this; let a = 9, b = 0; for (let i = 0; i < N; i++) { const l = Math.hypot(s.x[i + 1] - s.x[i], s.r[i + 1] - s.r[i]); a = Math.min(a, l); b = Math.max(b, l); } if (b > 1.9 * a) this.reparte();
  }
  pasito(dt, w, th, soplo, p) {
    this.th = th;
    const { x, r, v, T, h, mu, nx, nr, A, e, d, o, gx, gr, vx, vr, t, u, c, tira } = this, gy = -Math.cos(th), gz = Math.sin(th);
    if (this.pin) this.herramienta(dt, w); this.geometria(); this.grosor();
    // ---------- calor: radia por la superficie, así que lo fino se enfría antes ----------
    let suma = 0;
    for (let i = 0; i <= N; i++) {
      const X = x[i] + p - XH, f = 1 / (1 + Math.exp(-(X + .02) * 9)), k = (T[i] + 273) / 1000, q = f * 3.4 * (5.7 - k ** 4) - (1 - f) * (k ** 4 - .0075) * (1 - .3 * Math.exp(-((X / .6) ** 2)));
      T[i] = lim(T[i] + dt * (1.55 * q / (h[i] + .1) - (x[i] < .06 ? (T[i] - 700) * .03 : 0) - (1 - f) * 14 * lim((890 - T[i]) / 80, 0, 1) * lim(T[i] / 400, 0, 1)), 25, 1180); suma += T[i] * v[i];
    }
    this.media = suma / this.masa;
    for (let i = 1; i < N; i++) vx[i] = T[i - 1] + T[i + 1] - 2 * T[i]; for (let i = 1; i < N; i++) T[i] += Math.min(.4, dt * 5) * vx[i]; T[0] = T[1]; T[N] = T[N - 1];
    // ---------- la piel: presión de dentro contra tensión de la superficie ----------
    gx.fill(0); gr.fill(0); vx.fill(0); vr.fill(0);
    for (let i = 0; i < N; i++) {
      const a = r[i], b = r[i + 1], X = x[i + 1] - x[i], l = Math.hypot(X, b - a) || 1e-6, s = Math.PI * (a + b) / l; // g: cómo cambia el área; v: cómo cambia el volumen
      gx[i] -= s * X; gx[i + 1] += s * X; gr[i] += Math.PI * l - s * (b - a); gr[i + 1] += Math.PI * l + s * (b - a);
      const q = Math.PI / 3 * (a * a + a * b + b * b); vx[i] -= q; vx[i + 1] += q; vr[i] += Math.PI / 3 * (2 * a + b) * X; vr[i + 1] += Math.PI / 3 * (a + 2 * b) * X;
    }
    let S = 0, D = 0; const m = this.m ??= F(N + 1), a = this.a ??= F(N + 1);
    for (let i = 1; i <= N; i++) {
      const pared = 1 / (1 + Math.exp((x[i] - .1) * 45)), l = i == N ? Math.abs(vx[i]) : Math.hypot(vx[i], vr[i]) || 1e-9; m[i] = x[i] < 0 ? 0 : 1 / (mu[i] * (h[i] + .05)) * (1 - pared * .96);
      const g = i == N ? gx[i] * Math.sign(vx[i]) : (gx[i] * vx[i] + gr[i] * vr[i]) / l; a[i] = -TENSION * lim(g / l, -14, 14) + CENTRIFUGA * w * w * r[i] * r[i]; S += m[i] * a[i] * l; D += m[i] * l;
    }
    const dV = soplo * SOPLO * D * dt, P = ((this.V - this.volumen()) / Math.max(dt, .02) - S) / Math.max(D, 1e-9) + (dt ? dV / dt / Math.max(D, 1e-9) : 0); this.V += dV; this.aire = dV / Math.max(dt, 1e-6);
    for (let i = 1; i <= N; i++) {
      const s = lim(m[i] * (lim(P, -.2, .2) + a[i]), -.16, .16) * dt, l = i == N ? Math.abs(vx[i]) : Math.hypot(vx[i], vr[i]) || 1e-9;
      if (i < N) { x[i] += s * vx[i] / l; r[i] = Math.max(.012, r[i] + s * vr[i] / l); } else x[i] += s;
      // Lo que no es redondo: la burbuja sube, la panza sale por lo fino y lo blando se aplasta. Si gira, se compensa solo.
      const f = x[i] < .02 ? 0 : 1 / mu[i], tope = .62 * h[i], g = Math.max(0, s) / (h[i] + .02), re = Math.min(.5, m[i] * TENSION * 9 * dt / Math.max(r[i] ** 2, .02));
      for (let j = 0; j < 2; j++) { e[j][i] = lim(e[j][i] - (j ? gz : gy) * .05 * f * dt, -tope, tope); d[j][i] += e[j][i] * g * .8 - d[j][i] * re * .3; }
      const y = .035 * f * dt * r[i] / (h[i] + .06); o[0][i] = lim(o[0][i] * (1 - re) - y * (gy * gy - gz * gz), -.32, .32); o[1][i] = lim(o[1][i] * (1 - re) - y * 2 * gy * gz, -.32, .32);
    }
    for (const q of [...e, ...d, ...o]) { for (let i = 1; i < N; i++) q[i] += .1 * (q[i - 1] + q[i + 1] - 2 * q[i]); q[N] = q[N - 1]; }
    // ---------- el eje: una viga que cede. Se dobla más donde es delgada y está caliente ----------
    const L = x[N] - X0, l = L / K, peso = this.peso ??= F(K + 1), area = this.area ??= F(K + 1), I = this.I ??= F(K + 1), mk = this.mk ??= F(K + 1); peso.fill(0);
    for (let i = 0; i <= N; i++) { const q = lim((x[i] - nx[i] * h[i] * .4 - X0) / l, 0, K - .001), k = q | 0; peso[k] += v[i] * (1 - q + k); peso[k + 1] += v[i] * (q - k); }
    for (let k = 0, i = 0; k <= K; k++) { const X = X0 + l * k; while (i < N - 1 && x[i + 1] < X) i++; const f = lim((X - x[i]) / Math.max(x[i + 1] - x[i], 1e-5), 0, 1), R = Math.max(.012, r[i] + (r[i + 1] - r[i]) * f), g = Math.max(R - h[i], 0); area[k] = Math.PI * (R * R - g * g * .95) + 1e-5; I[k] = Math.PI / 4 * (R ** 4 - g ** 4 * .97) + 1e-8; mk[k] = mu[i] + (mu[i + 1] - mu[i]) * f; }
    const pz = this.pin?.tipo == 'pinza' ? this.pin : null, kp = pz ? (this.enX(pz.i) - X0) / l : -1, tiron = pz ? (x[N] > 1.45 && pz.d > 0 ? 0 : 1) * lim(pz.d * .4, -.02, .045) : 0;
    let fy = 0, fz = 0, mx = 0, my = 0, mz = 0, peor = 1e9; const giro = this.giro ??= F(3 * (K + 1));
    for (let k = K; k >= 0; k--) { // de la punta hacia la caña: fuerza y momento que aguanta cada tramo
      const j = 3 * k, cy = w * w * .012; if (k < K) { const ax = c[j + 3] - c[j], ay = c[j + 4] - c[j + 1], az = c[j + 5] - c[j + 2]; mx += ay * fz - az * fy; my += az * 0 - ax * fz; mz += ax * fy; }
      fy += PESO * peso[k] * (gy + cy * c[j + 1]); fz += PESO * peso[k] * (gz + cy * c[j + 2]);
      const X = X0 + l * k, b = X < .015 ? 0 : 1 / (3 * mk[k] * I[k]), s = Math.min(1, 7 / (Math.hypot(mx, my, mz) * b + 1e-9)) * b * l * dt; const sj = k < kp ? s * .3 : s; giro[j] = mx * sj; giro[j + 1] = my * sj; giro[j + 2] = mz * sj; // la pinza también sujeta
      tira[k] = X < .015 ? 0 : lim(9 * (fy * t[j + 1] + fz * t[j + 2]) / (3 * mk[k] * area[k]), -.15, 2.5) * dt; if (k < kp && X >= .015) tira[k] += lim(9 * tiron / (3 * mk[k] * area[k]), -.5, 1.5) * dt;
    }
    let a0 = 0, a1 = 0, a2 = 0; for (let k = 0; k <= K; k++) { const j = 3 * k; a0 += giro[j]; a1 += giro[j + 1]; a2 += giro[j + 2]; for (const q of [t, u]) { const X = q[j], Y = q[j + 1], Z = q[j + 2]; q[j] += a1 * Z - a2 * Y; q[j + 1] += a2 * X - a0 * Z; q[j + 2] += a0 * Y - a1 * X; } const n = Math.hypot(t[j], t[j + 1], t[j + 2]); t[j] /= n; t[j + 1] /= n; t[j + 2] /= n; const s = u[j] * t[j] + u[j + 1] * t[j + 1] + u[j + 2] * t[j + 2]; u[j] -= s * t[j]; u[j + 1] -= s * t[j + 1]; u[j + 2] -= s * t[j + 2]; const z = Math.hypot(u[j], u[j + 1], u[j + 2]); u[j] /= z; u[j + 1] /= z; u[j + 2] /= z; }
    // Colgando, su propio peso la estira y adelgaza el cuello
    let suma2 = 0, xa = x[0]; for (let i = 1; i <= N; i++) { const q = lim((x[i] - X0) / l, 0, K), s = tira[q | 0], D = x[i] - xa; xa = x[i]; suma2 += D * s; x[i] += suma2; if (i < N) r[i] *= 1 - s / 2; if (i > 4 && i < N * .7 && x[i] > .02 && r[i] < peor) { peor = r[i]; this.cuello = i; } }
    this.rCuello = peor; this.eje();
    if (peor < .034 && T[this.cuello] > 700) { this.roto = 'cae'; this.corte = x.findIndex(q => q > .02); } else if (soplo > .05 && this.hMin < MIN && T[this.fino] > 560) this.roto = 'revienta';
  }
  enX(i) { const a = lim(i | 0, 0, N - 1); return this.x[a] + (this.x[a + 1] - this.x[a]) * (i - a); }
  // La pinza agarra en el anillo i (vale con decimales); la paleta empuja la punta. Quien lleva el dedo pone pin.d: cuánto tira, a lo largo.
  agarra(tipo, i) { i = lim(i, 6, N - 5); this.pin = { tipo, i, d: 0, R: this.r[i | 0], x0: this.x[N], xp: this.x[N], t: 0 }; }
  suelta() { this.pin = null; }
  herramienta(dt, w) {
    const { x, r, mu, T, o } = this, q = this.pin; q.t += dt;
    if (q.tipo == 'paleta') { // un plano que aplasta la punta
      const b = blando(mu[N - 6]); q.xp = Math.max(q.x0 - .2, Math.min(q.xp, x[N]) - dt * b * (.05 + lim(-q.d, 0, .3)));
      for (let i = N; i > N / 2; i--) if (x[i] > q.xp) { x[i] -= (x[i] - q.xp) * Math.min(1, dt * 40 * b); T[i] -= dt * 14; } this.alivia(dt); return;
    }
    let X = this.enX(q.i); const b = blando(mu[q.i | 0]), gira = Math.min(1, Math.abs(w) / 2.5), ra = r[q.i | 0];
    q.R = Math.max(.06, ra - .05, Math.min(q.R, ra) - dt * .24 * b);
    for (let i = 3; i < N - 1; i++) { const D = x[i] - X; if (Math.abs(D) > .26 || x[i] < .02) continue; const ex = r[i] - q.R - D * D / .3; T[i] -= dt * 26 * Math.exp(-((D / .05) ** 2)); if (ex <= 0) continue;
      const k = ex * Math.min(1, dt * 16 * blando(mu[i])); r[i] -= k * (.3 + .7 * gira); const th = this.th, a = Math.min(1, dt * 9 * b); // girando sale redondo; parada, aplastado entre las dos hojas
      o[0][i] += (1 - gira) * -k / r[i] * Math.cos(2 * th) * 1.1 - o[0][i] * a * gira; o[1][i] += (1 - gira) * k / r[i] * Math.sin(2 * th) * 1.1 - o[1][i] * a * gira; }
    const { h, v, A } = this; for (let n = 0; n < 6; n++) for (let i = 6; i < N - 4; i++) { const D = Math.abs(x[i] - X); if (D > .5) continue; const f = lim((v[i] / A[i] - v[i + 1] / A[i + 1]) * Math.min(A[i], A[i + 1]) * Math.min(.3, dt * 40 * b), -.2 * v[i + 1], .2 * v[i]); v[i] -= f; v[i + 1] += f; } // la herramienta reparte el vidrio a los lados
    let xa = x[4], rb = r[4]; for (let i = 5; i < N - 3; i++) { const D = Math.abs(x[i] - X), xi = x[i], ri = r[i], k = D > .5 || xi < .06 ? 0 : Math.min(.35, dt * 45 * b) * (1 - D / .5) ** .5; x[i] += k * ((xa + x[i + 1]) / 2 - xi); r[i] += k * ((rb + r[i + 1]) / 2 - ri); xa = xi; rb = ri; } // y la piel tensa quita los escalones
    if (Math.abs(q.d) > .05) { const D = Math.sign(q.d) * (Math.abs(q.d) - .05) * (.35 + 2.4 * (1 - b) ** 2) * dt, i = q.i | 0; q.i = lim(q.i + D / Math.max(x[i + 1] - x[i], .003), 8, N - 7); } // si no cede, resbala
    if (this.enX(q.i) < .05) while (this.enX(q.i) < .05) q.i += .5; this.alivia(dt);
  }
  alivia(dt) { this.V += (this.volumen() - this.V) * Math.min(1, dt * 9); } // al apretar, el aire que sobra vuelve por la caña
  // Para guardarla: se separa pegada a la caña, por lo más estrecho que haya ahí, y se le cierra el borde. Lo que se haya hecho con la pinza se queda
  separa() { let k = -1, m = 9; for (let i = 4; i < N * .6; i++) if (this.x[i] > .03 && (k < 0 || this.x[i] < .13) && this.r[i] < m) { m = this.r[i]; k = i; } this.labio = k; this.pin = null; }
  guarda() { const n = (q, k = 1e5) => Array.from(q, v => Math.round(v * k)); return { l: this.labio, x: n(this.x), r: n(this.r), h: n(this.h), q: [...this.e, ...this.d, ...this.o].map(q => n(q)), t: n(this.t), u: n(this.u) }; }
  static de(g) { const v = new Vidrio, p = (a, b) => b.forEach((n, i) => a[i] = n / 1e5); p(v.x, g.x); p(v.r, g.r); p(v.h, g.h); [...v.e, ...v.d, ...v.o].forEach((a, i) => p(a, g.q[i])); p(v.t, g.t); p(v.u, g.u); v.T.fill(20); v.labio = g.l; v.geometria(); v.eje(); return v; }
  reparte() { // vuelve a espaciar los anillos por igual, sin perder vidrio
    const s = [0]; for (let i = 1; i <= N; i++) s.push(s[i - 1] + Math.hypot(this.x[i] - this.x[i - 1], this.r[i] - this.r[i - 1]));
    this.geometria(); const dens = this.v.map((v, i) => v / Math.max(this.A[i], 1e-7)); dens[N] = dens[N - 1];
    for (const q of [this.x, this.r, this.T, this.h, dens, ...this.e, ...this.d, ...this.o]) { const b = q.slice(); for (let i = 1, j = 0; i < N; i++) { const S = s[N] * i / N; while (s[j + 1] < S) j++; q[i] = b[j] + (b[j + 1] - b[j]) * (S - s[j]) / (s[j + 1] - s[j]); } }
    this.geometria(); let m = 0; for (let i = 0; i <= N; i++) m += this.v[i] = dens[i] * this.A[i]; for (let i = 0; i <= N; i++) this.v[i] *= this.masa / m;
  }
  // Las dos caras, por fuera y por dentro: x y z, normal, temperatura y sitio a lo largo. En el mundo, ya girado y empujado.
  malla(P, Q, th, p, cae = 0) {
    const { x, r, h, nx, nr, T, e, d, o, t, u, c } = this, L = x[N] - X0, l = L / K, ct = Math.cos(th), st = Math.sin(th), f = 5, n = (N + 1) * (M + 1);
    for (let lado = 0; lado < 2; lado++) for (let i1 = 0; i1 <= N; i1++) {
      const i = Math.max(i1, this.labio), cara = i1 < this.labio ? 1 : lado; // separada de la caña, la cara de fuera se une a la de dentro en el borde
      let X = x[i], R = r[i], Y = d[0][i], Z = d[1][i], g = 1; if (cara) { X -= nx[i] * h[i]; R = Math.max(R - nr[i] * h[i], i == N ? 0 : .02 * Math.min(1, (N - i) / 6)); Y += e[0][i]; Z += e[1][i]; g = .6; if (X < .0) R = Math.min(R, .03); }
      if (this.corte && Math.abs(i - this.corte) < 2) R = 0;
      const q = lim((X - X0) / l, 0, K - .0001), k = q | 0, s = q - k, j = 3 * k, mez = (w, a) => w[j + a] + (w[j + 3 + a] - w[j + a]) * s, tx = mez(t, 0), ty = mez(t, 1), tz = mez(t, 2), ux = mez(u, 0), uy = mez(u, 1), uz = mez(u, 2), wx = ty * uz - tz * uy, wy = tz * ux - tx * uz, wz = tx * uy - ty * ux, D = X - X0 - q * l, cae1 = this.corte && i >= this.corte ? cae : 0;
      for (let a = 0; a <= M; a++) {
        const A = a / M * 2 * Math.PI, ca = Math.cos(A), sa = Math.sin(A), rr = R * (1 + g * (o[0][i] * Math.cos(2 * A) + o[1][i] * Math.sin(2 * A))), y = Y + rr * ca, z = Z + rr * sa, px = mez(c, 0) + D * tx + y * ux + z * wx, py = mez(c, 1) + D * ty + y * uy + z * wy, pz = mez(c, 2) + D * tz + y * uz + z * wz, b = ((lado * (N + 1) + i1) * (M + 1) + a) * f;
        P[b] = px + p; P[b + 1] = py * ct - pz * st - cae1; P[b + 2] = py * st + pz * ct; P[b + 3] = T[i]; P[b + 4] = i / N;
      }
    }
    for (let cara = 0; cara < 2; cara++) for (let i = 0; i <= N; i++) for (let a = 0; a <= M; a++) {
      const B = cara * n, w = M + 1, i0 = Math.max(0, i - 1), i1 = Math.min(N, i + 1), a0 = (a + M - 1) % M, a1 = (a + 1) % M, b = (B + i * w + a) * 3; let X, Y, Z;
      const g = i > N - 2 ? N - 2 : i, A0 = (B + Math.max(0, g - 1) * w + a) * f, A1 = (B + (g + 1) * w + a) * f, B0 = (B + g * w + a0) * f, B1 = (B + g * w + a1) * f, ax = P[A1] - P[A0], ay = P[A1 + 1] - P[A0 + 1], az = P[A1 + 2] - P[A0 + 2], bx = P[B1] - P[B0], by = P[B1 + 1] - P[B0 + 1], bz = P[B1 + 2] - P[B0 + 2];
      X = by * az - bz * ay; Y = bz * ax - bx * az; Z = bx * ay - by * ax;
      if (i > N - 2) { const j = 3 * K, m = (N - i) / 2, ty = t[j + 1] * ct - t[j + 2] * st, tz = t[j + 1] * st + t[j + 2] * ct, z = Math.hypot(X, Y, Z) || 1; X = X / z * m + t[j] * (1 - m); Y = Y / z * m + ty * (1 - m); Z = Z / z * m + tz * (1 - m); }
      const z = Math.hypot(X, Y, Z) || 1; Q[b] = X / z; Q[b + 1] = Y / z; Q[b + 2] = Z / z;
    }
  }
  // Un punto del eje, a la altura X, en el mundo: sitio, hacia dónde va el eje y la perpendicular más vertical
  punto(X, th, p) { const l = (this.x[N] - X0) / K, q = lim((X - X0) / l, 0, K - .001), k = q | 0, f = q - k, ct = Math.cos(th), st = Math.sin(th), m = (w, a) => w[3 * k + a] + (w[3 * k + 3 + a] - w[3 * k + a]) * f, g = w => [m(w, 0), m(w, 1) * ct - m(w, 2) * st, m(w, 1) * st + m(w, 2) * ct], c = g(this.c), t = g(this.t), n = [-t[0] * t[1], 1 - t[1] * t[1], -t[2] * t[1]], z = Math.hypot(...n) || 1; c[0] += p; return { c, t, n: n.map(v => v / z) }; }
  centro(th, p) { let X = 0, Y = 0, Z = 0, m = 0; for (let k = 0; k <= K; k++) { const q = this.peso?.[k] || 0; X += this.c[3 * k] * q; Y += this.c[3 * k + 1] * q; Z += this.c[3 * k + 2] * q; m += q; } if (!m) return [p + .3, 0, 0]; X /= m; Y /= m; Z /= m; return [X + p, Y * Math.cos(th) - Z * Math.sin(th), Y * Math.sin(th) + Z * Math.cos(th)]; }
}
