// Fluido incompresible con partículas y rejilla (FLIP/PIC), en 2D: el corte del vaso visto de frente.
// Una sola formulación para los seis líquidos: densidad variable, viscosidad implícita y tensión superficial.
//
// Unidades: 1 = una celda. El eje y sube. La fila 0 y las columnas 0 y nx-1 son cristal.
// Todo ocurre en el sistema del vaso: la gravedad, los frenazos y los giros llegan como fuerzas.
const AIRE = 0, LIQ = 1, SOLIDO = 2;
const PPC = 4;                              // partículas por celda con el líquido en reposo

export class Fluido {
  // n: celdas de ancho interior · aspecto: alto/ancho del interior · cm: ancho interior en centímetros
  constructor(n, aspecto, cm) { this.montar(n, aspecto, cm); }

  montar(n, aspecto, cm) {
    this.n = n; this.aspecto = aspecto; this.cm = cm; this.h = cm / n;          // h: cm por celda
    this.nx = n + 2; this.borde = 1 + n * aspecto; this.ny = Math.ceil(this.borde) + 4;
    const S = this.S = this.nx + 1, N = this.N = S * (this.ny + 1);
    const f = () => new Float32Array(N);
    this.u = f(); this.v = f(); this.u0 = f(); this.v0 = f(); this.mu = f(); this.mv = f(); this.ru = f(); this.rv = f();
    this.wu = f(); this.wv = f(); this.pu = f(); this.pv = f();                 // 1/densidad por cara, y empuje de la tensión superficial
    this.den = f(); this.fr = f(); this.vis = f(); this.c = f(); this.c2 = f(); this.kap = f(); this.tmp = f(); this.tmp2 = f();
    this.p = f(); this.div = f(); this.uv0 = f(); this.vv0 = f(); this.hayVisc = false;
    this.tipoC = new Uint8Array(N); this.solido0 = new Uint8Array(N); this.valU = new Uint8Array(N); this.valV = new Uint8Array(N); this.sal = new Uint8Array(N);
    this.vol = f();
    // esquinas de abajo redondeadas
    this.rc = Math.max(3, n * .13);
    for (let j = 0; j <= this.ny; j++) for (let i = 0; i <= this.nx; i++) {
      const k = j * S + i; this.solido0[k] = i < 1 || i >= this.nx - 1 || j < 1 || Math.min(this.fuera(i, j), this.fuera(i + 1, j), this.fuera(i, j + 1), this.fuera(i + 1, j + 1)) > -.03 || j >= this.ny || i >= this.nx ? 1 : 0;
    }
    // qué parte del alcance de cada celda es hueco: para no medir de menos junto al cristal
    for (let j = 1; j < this.ny; j++) for (let i = 1; i < this.nx - 1; i++) {
      let s = 0; for (let a = 0; a < 8; a++) for (let b = 0; b < 8; b++) { const x = (a + .5) / 4 - 1, y = (b + .5) / 4 - 1; if (this.fuera(i + .5 + x, j + .5 + y) <= 0) s += (1 - Math.abs(x)) * (1 - Math.abs(y)) / 16; }
      this.vol[j * S + i] = Math.max(.08, s);
    }
    // fracción abierta de cada cara: así la curva del fondo es curva también para la presión
    const ab = (a, b) => { a = -a; b = -b; if (a >= 0 && b >= 0) return 1; if (a <= 0 && b <= 0) return 0; const m = Math.max(a, b), l = Math.min(a, b); return m / (m - l); };
    this.aU = f(); this.aV = f();
    for (let j = 1; j < this.ny; j++) for (let i = 1; i < this.nx; i++) { const k = j * S + i; this.aU[k] = i > 1 && i < this.nx - 1 ? ab(this.fuera(i, j), this.fuera(i, j + 1)) : 0; this.aV[k] = i < this.nx - 1 && j > 1 ? ab(this.fuera(i, j), this.fuera(i + 1, j)) : 0; }
    this.multimalla(); this.visc = null;
    this.max = Math.ceil(n * n * aspecto * PPC * 1.12) + 200;
    if (!this.px) { this.np = 0; this.reservar(this.max); }
    this.cuerpos ||= [];                    // sólidos que se mueven: dedo y hielo. {x,y,r,vx,vy,w,a,lado}
    this.vmax = 0; this.golpe = 0; this.rompe = 0; this.energia = 0;
  }
  reservar(m) {
    const viejo = this.px ? this : null, np = this.np;
    for (const k of ['px', 'py', 'vx', 'vy', 'at', 'bt', 'mx', 'my']) { const a = new Float32Array(m); if (viejo) a.set(this[k].subarray(0, Math.min(np, m))); this[k] = a; }
    for (const k of ['fase', 'id']) { const a = new Uint8Array(m); if (viejo) a.set(this[k].subarray(0, Math.min(np, m))); this[k] = a; }
    this.np = Math.min(np, m); this.max = m;
  }
  // Distancia hacia fuera del hueco del vaso (>0 es cristal)
  fuera(x, y) {
    const cx = this.nx / 2, r = this.rc, dx = Math.abs(x - cx) - (this.n / 2 - r), dy = (1 + r) - y;
    if (dx > 0 && dy > 0) return Math.hypot(dx, dy) - r;
    return Math.max(dx - r, dy - r);
  }
  get llenoMax() { return this.n * (this.borde - 1) * PPC - (1 - Math.PI / 4) * 2 * this.rc * this.rc * PPC; }
  nivel() { let s = 0; for (let i = 0; i < this.np; i++) s++; return s / this.llenoMax; }

  // Pone un líquido con sus fases: {rho, nu (cm²/s), sigma (cm³/s², tensión/densidad), moja, pegado}
  liquido(L) {
    this.L = L; this.rho = new Float32Array(L.fases.map(f => f.rho)); this.nus = L.fases.map(f => f.nu * f.rho);
    this.conVisc = L.fases.some(f => f.nu > .5) || L.temperatura; this.p.fill(0); this.uv0.fill(0); this.vv0.fill(0); this.hayVisc = false;
  }
  meter(x, y, vx, vy, fase = 0, at = 0, bt = 0) {
    if (this.np >= this.max) return -1; const i = this.np++;
    this.px[i] = x; this.py[i] = y; this.vx[i] = vx; this.vy[i] = vy; this.fase[i] = fase; this.at[i] = at; this.bt[i] = bt; this.mx[i] = x / this.n; this.my[i] = y / this.n; this.id[i] = Math.random() * 256;
    return i;
  }
  quitar(i) {
    const j = --this.np; if (i === j) return;
    for (const a of [this.px, this.py, this.vx, this.vy, this.at, this.bt, this.mx, this.my, this.fase, this.id]) a[i] = a[j];
  }
  // Llena de una vez hasta una fracción, ya nivelado con la gravedad que haya. partes: fracciones de cada fase, de abajo arriba.
  llenar(frac, gx, gy, partes = [1]) {
    this.np = 0; const L = Math.hypot(gx, gy) || 1; gx /= L; gy /= L; if (!gx && !gy) gy = -1;
    const q = [], s = Math.sqrt(PPC);
    for (let j = 1; j < this.borde; j++) for (let i = 1; i < this.nx - 1; i++) for (let a = 0; a < s; a++) for (let b = 0; b < s; b++) {
      const x = i + (a + .5 + (Math.random() - .5) * .5) / s, y = j + (b + .5 + (Math.random() - .5) * .5) / s;
      if (this.fuera(x, y) > -.1 || y > this.borde) continue; 
      q.push([-(x * gx + y * gy), x, y]);
    }
    q.sort((a, b) => a[0] - b[0]); const tot = Math.min(this.max, Math.round(this.llenoMax * frac), q.length); let ac = 0, k = 0;
    for (let f = 0; f < partes.length; f++) { ac += partes[f]; for (; k < Math.min(tot, Math.round(tot * ac)); k++) this.meter(q[k][1], q[k][2], 0, 0, f, 0, 0); }
    this.p.fill(0);
  }
  // Cambia de resolución sin que se note: misma forma, otra cantidad de partículas.
  remuestrear(n) {
    const e = n / this.n, r = e * e, o = this.np, d = {}; for (const k of ['px', 'py', 'vx', 'vy', 'at', 'bt', 'mx', 'my', 'fase', 'id']) d[k] = this[k].slice(0, o);
    this.px = null; this.montar(n, this.aspecto, this.cm); this.np = 0;
    for (let i = 0; i < o; i++) for (let k = Math.floor(r + Math.random()); k > 0; k--) {
      const j = this.meter((d.px[i] - 1) * e + 1 + (Math.random() - .5) * .6, (d.py[i] - 1) * e + 1 + (Math.random() - .5) * .6, d.vx[i] * e, d.vy[i] * e, d.fase[i], d.at[i], d.bt[i]); if (j < 0) break; this.mx[j] = d.mx[i]; this.my[j] = d.my[i]; this.id[j] = d.id[i];
    }
    for (const c of this.cuerpos) { c.x = (c.x - 1) * e + 1; c.y = (c.y - 1) * e + 1; c.vx *= e; c.vy *= e; c.r *= e; if (c.lado) c.lado *= e; }
  }

  distCuerpo(c, x, y) {
    let dx = x - c.x, dy = y - c.y; if (!c.lado) return Math.hypot(dx, dy) - c.r;
    const s = Math.sin(c.a), k = Math.cos(c.a), qx = Math.abs(dx * k + dy * s) - (c.lado - c.r), qy = Math.abs(-dx * s + dy * k) - (c.lado - c.r);
    return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - c.r;
  }

  // Un paso. gx, gy: aceleración aparente (celdas/s²). w: giro del vaso (rad/s). dw: cuánto ha cambiado el giro.
  paso(dt, gx, gy, w = 0, dw = 0) {
    this.gx = gx; this.gy = gy; this.dt = dt;
    if (w || dw) this.girar(dt, w, dw);
    // Casi en reposo, un vaso tan pequeño se calma por la capa límite, que en 2D no existe: se imita con algo de viscosidad
    if (this.L.calma) { const q = Math.max(0, 1 - this.energia / 30); this.conVisc = q > 0; this.nus[0] = this.L.fases[0].nu + this.L.calma * q * q; if (!q) this.hayVisc = false; }
    this.aRejilla(); this.marcar(); this.tension(dt);
    const { u, v, N, valU, valV } = this;
    this.u0.set(u); this.v0.set(v);
    for (const c of this.cuerpos) if (c.hielo) this.arrastrar(c, dt);
    for (let k = 0; k < N; k++) { if (valU[k]) u[k] += (gx + this.pu[k]) * dt; if (valV[k]) v[k] += (gy + this.pv[k]) * dt; }
    this.paredes();
    // Con viscosidad se proyecta antes y después: si no, el roce con el cristal vería la gravedad entera y la miel en reposo se movería
    if (this.conVisc) { this.presion(dt); this.viscosidad(dt); this.paredes(); if (this.p2?.length !== N) this.p2 = new Float32Array(N); this.presion(dt, this.p2); }
    else this.presion(dt); this.repartir();
    this.extender(u, valU); this.extender(v, valV);
    this.aParticulas(dt);
  }

  girar(dt, w, dw) {
    const { px, py, vx, vy, np } = this, cx = this.nx / 2, cy = this.borde / 2, c2 = 2 * w * dt, ce = w * w * dt;
    for (let i = 0; i < np; i++) { const rx = px[i] - cx, ry = py[i] - cy, a = vx[i], b = vy[i]; vx[i] = a + dw * ry + c2 * b + ce * rx; vy[i] = b - dw * rx - c2 * a + ce * ry; }
  }

  aRejilla() {
    const { S, u, v, mu, mv, ru, rv, den, fr, vis, px, py, vx, vy, fase, rho, np, at } = this;
    u.fill(0); v.fill(0); mu.fill(0); mv.fill(0); ru.fill(0); rv.fill(0); den.fill(0); fr.fill(0); vis.fill(0);
    const multi = rho.length > 1, conV = this.conVisc, nus = this.nus, temp = this.L.temperatura, uno = !multi;
    for (let i = 0; i < np; i++) {
      const x = px[i], y = py[i], f = fase[i], r = rho[f];
      let i0 = x | 0, yy = y - .5, j0 = yy | 0, fx = x - i0, fy = yy - j0, k = j0 * S + i0;
      let a = (1 - fx) * (1 - fy), b = fx * (1 - fy), c = (1 - fx) * fy, d = fx * fy, q = vx[i];
      if (uno) { mu[k] += a; mu[k + 1] += b; mu[k + S] += c; mu[k + S + 1] += d; u[k] += a * q; u[k + 1] += b * q; u[k + S] += c * q; u[k + S + 1] += d * q; }
      else { mu[k] += a; mu[k + 1] += b; mu[k + S] += c; mu[k + S + 1] += d; a *= r; b *= r; c *= r; d *= r; ru[k] += a; ru[k + 1] += b; ru[k + S] += c; ru[k + S + 1] += d; u[k] += a * q; u[k + 1] += b * q; u[k + S] += c * q; u[k + S + 1] += d * q; }
      const xx = x - .5, i1 = xx | 0, j1 = y | 0, gx = xx - i1, gy = y - j1; k = j1 * S + i1; q = vy[i];
      a = (1 - gx) * (1 - gy); b = gx * (1 - gy); c = (1 - gx) * gy; d = gx * gy;
      if (uno) { mv[k] += a; mv[k + 1] += b; mv[k + S] += c; mv[k + S + 1] += d; v[k] += a * q; v[k + 1] += b * q; v[k + S] += c * q; v[k + S + 1] += d * q; }
      else { mv[k] += a; mv[k + 1] += b; mv[k + S] += c; mv[k + S + 1] += d; a *= r; b *= r; c *= r; d *= r; rv[k] += a; rv[k + 1] += b; rv[k + S] += c; rv[k + S + 1] += d; v[k] += a * q; v[k + 1] += b * q; v[k + S] += c * q; v[k + S + 1] += d * q; }
      // densidad en el centro de las celdas
      k = j0 * S + i1; a = (1 - gx) * (1 - fy); b = gx * (1 - fy); c = (1 - gx) * fy; d = gx * fy;
      den[k] += a; den[k + 1] += b; den[k + S] += c; den[k + S + 1] += d;
      if (f) { fr[k] += a; fr[k + 1] += b; fr[k + S] += c; fr[k + S + 1] += d; }
      if (conV) { const m = temp ? nus[f] * Math.exp(temp.k * (1 - at[i])) : nus[f], kk = j1 * S + i0; vis[kk] += m; this.tmp[kk] += 1; }
    }
    const N = this.N;
    if (uno) for (let k = 0; k < N; k++) { if (mu[k] > 1e-6) { u[k] /= mu[k]; ru[k] = 1; } if (mv[k] > 1e-6) { v[k] /= mv[k]; rv[k] = 1; } }
    else for (let k = 0; k < N; k++) { if (mu[k] > 1e-6) { u[k] /= ru[k]; ru[k] /= mu[k]; } if (mv[k] > 1e-6) { v[k] /= rv[k]; rv[k] /= mv[k]; } }
    if (uno && rho[0] !== 1) { /* una sola fase: la densidad se simplifica en las ecuaciones */ }
    if (conV) { const t = this.tmp, r0 = uno ? 1 / rho[0] : 1; for (let k = 0; k < N; k++) if (t[k]) { vis[k] *= r0 / t[k]; t[k] = 0; } }
    const vol = this.vol, e = 1 / PPC; for (let k = 0; k < N; k++) if (den[k] > 0) { if (f0(fr[k])) fr[k] /= den[k]; if (vol[k]) den[k] *= e / vol[k]; }
  }

  marcar() {
    if (this.junto?.length !== this.N) this.junto = new Uint8Array(this.N); else this.junto.fill(0);
    const { S, N, nx, ny, tipoC, solido0, px, py, np, valU, valV, wu, wv, ru, rv } = this;
    for (let k = 0; k < N; k++) tipoC[k] = solido0[k] ? SOLIDO : AIRE;
    for (let i = 0; i < np; i++) { const k = (py[i] | 0) * S + (px[i] | 0); if (tipoC[k] === AIRE) tipoC[k] = LIQ; }
    for (let q = 0; q < this.cuerpos.length; q++) {
      const c = this.cuerpos[q]; if (c.hielo) continue; const R = (c.lado ? c.lado * 1.42 : c.r) + 1, a0 = Math.max(1, Math.floor(c.x - R)), a1 = Math.min(nx - 2, Math.ceil(c.x + R)), b0 = Math.max(1, Math.floor(c.y - R)), b1 = Math.min(ny - 2, Math.ceil(c.y + R)), m = 0, ju = this.junto;
      for (let j = b0; j <= b1; j++) for (let i = a0; i <= a1; i++) { const D = this.distCuerpo(c, i + .5, j + .5), k = j * S + i; if (D < -m) { if (!solido0[k]) tipoC[k] = 3 + q; } else if (D < 1.1) ju[k] = 1; }
    }
    // un hueco suelto de una celda dentro del líquido no es aire: si lo fuera, la presión se escaparía por él
    const hu = this.huecos ||= new Int32Array(4096); let nh = 0;
    for (let j = 1; j < ny - 2; j++) for (let k = j * S + 1, e = j * S + nx - 1; k < e; k++) if (tipoC[k] === AIRE) {
      const a = tipoC[k - 1], b = tipoC[k + 1], c = tipoC[k - S], d = tipoC[k + S], l = (a === LIQ) + (b === LIQ) + (c === LIQ) + (d === LIQ); if (!l) continue;
      if ((a !== AIRE) + (b !== AIRE) + (c !== AIRE) + (d !== AIRE) === 4) { if (nh < 4096) hu[nh++] = k; } else if ((this.vol[k] < .97 && j < this.rc + 2) || (this.junto[k] && (l > 1 || d !== LIQ && c === LIQ))) tipoC[k] = LIQ;
    }
    for (let q = 0; q < nh; q++) tipoC[hu[q]] = LIQ;
    valU.fill(0); valV.fill(0);
    for (let j = 0; j < ny; j++) for (let i = 1; i < nx; i++) { const k = j * S + i, a = tipoC[k - 1], b = tipoC[k]; if ((a === LIQ || b === LIQ)) { valU[k] = 1; wu[k] = a > 1 || b > 1 || !this.aU[k] ? 0 : 1 / (ru[k] || 1); } }
    for (let j = 1; j < ny; j++) for (let i = 0; i < nx; i++) { const k = j * S + i, a = tipoC[k - S], b = tipoC[k]; if ((a === LIQ || b === LIQ)) { valV[k] = 1; wv[k] = a > 1 || b > 1 || !this.aV[k] ? 0 : 1 / (rv[k] || 1); } }
  }

  // Velocidad en las caras que tocan un sólido
  paredes() {
    const { S, nx, ny, u, v, tipoC, valU, valV, cuerpos } = this;
    for (let j = 0; j < ny; j++) for (let i = 1; i < nx; i++) { const k = j * S + i; if (!valU[k]) continue; const a = tipoC[k - 1], b = tipoC[k], t = a > 2 ? a : b > 2 ? b : a > 1 || b > 1 || !this.aU[k] ? SOLIDO : 0; if (t) { if (t === SOLIDO) u[k] = 0; else { const c = cuerpos[t - 3]; u[k] = c.vx - (c.w || 0) * (j + .5 - c.y); } } }
    for (let j = 1; j < ny; j++) for (let i = 0; i < nx; i++) { const k = j * S + i; if (!valV[k]) continue; const a = tipoC[k - S], b = tipoC[k], t = a > 2 ? a : b > 2 ? b : a > 1 || b > 1 || !this.aV[k] ? SOLIDO : 0; if (t) { if (t === SOLIDO) v[k] = 0; else { const c = cuerpos[t - 3]; v[k] = c.vy + (c.w || 0) * (i + .5 - c.x); } } }
  }

  // Un cuerpo que flota reparte su impulso con el líquido que tiene en su sitio
  arrastrar(c, dt) {
    const { S, u, v, valU, valV, nx, ny } = this, R = c.lado * 1.42, k = 1 - Math.exp(-dt * 45), a0 = Math.max(1, c.x - R | 0), a1 = Math.min(nx - 2, c.x + R + 1), b0 = Math.max(1, c.y - R | 0), b1 = Math.min(ny - 2, c.y + R + 1); let sx = 0, sy = 0, sw = 0, n = 0, ar = 0;
    for (let j = b0; j <= b1; j++) for (let i = a0; i <= a1; i++) {
      const q = j * S + i, ox = i + .5 - c.x, oy = j + .5 - c.y; if (this.distCuerpo(c, i + .5, j + .5) > 0) continue; ar++;
      if (valU[q]) { const d = c.vx - c.w * oy - u[q]; u[q] += d * k; sx += d; sw -= d * oy; n++; } if (valV[q]) { const d = c.vy + c.w * ox - v[q]; v[q] += d * k; sy += d; sw += d * ox; }
    }
    if (!n) return; const m = k / Math.max(ar, 1); c.vx -= sx * m; c.vy -= sy * m; c.w -= sw * m / (c.lado * c.lado * .67); c.w = c.w > 12 ? 12 : c.w < -12 ? -12 : c.w;
  }

  // Tensión superficial: curvatura de la frontera con el aire (entra como presión) y entre dos líquidos (como fuerza)
  tension(dt) {
    const { S, N, nx, ny, den, c, c2, kap, tipoC, pu, pv, L } = this; pu.fill(0); pv.fill(0); kap.fill(0);
    const h3 = this.h ** 3, tope = (this.topeSigma ?? .3) / (dt * dt), sig = Math.min(L.sigma / h3, tope); this.sig = sig;
    const curva = (src, fondo, dst) => {
      for (let k = 0; k < N; k++) c[k] = tipoC[k] === SOLIDO ? fondo : Math.min(1, src[k]);
      for (let r = 0; r < (L.suaviza || 2); r++) {
        for (let j = 0; j < ny; j++) for (let k = j * S + 1, e = j * S + nx - 1; k < e; k++) c2[k] = .25 * (c[k - 1] + 2 * c[k] + c[k + 1]);
        for (let j = 1; j < ny - 1; j++) for (let k = j * S + 1, e = j * S + nx - 1; k < e; k++) c[k] = .25 * (c2[k - S] + 2 * c2[k] + c2[k + S]);
      }
      const gx = this.tmp, gy = this.tmp2;
      for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) { const k = j * S + i, x = c[k + 1] - c[k - 1], y = c[k + S] - c[k - S], m = Math.sqrt(x * x + y * y) + 1e-3; gx[k] = x / m; gy[k] = y / m; }
      for (let j = 2; j < ny - 2; j++) for (let i = 2; i < nx - 2; i++) { const k = j * S + i; let q = -.5 * (gx[k + 1] - gx[k - 1] + gy[k + S] - gy[k - S]); dst[k] = q > 1 ? 1 : q < -1 ? -1 : q; }
      gx.fill(0); gy.fill(0);
    };
    if (sig > 0) curva(den, L.moja, kap);
    if (L.sigmaFases) {
      const s = Math.min(L.sigmaFases / h3, tope * .3), kf = this.kf ||= new Float32Array(N); if (kf.length !== N) this.kf = new Float32Array(N); this.kf.fill(0); curva(this.fr, .5, this.kf); const K = this.kf;
      for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) { const k = j * S + i; if (tipoC[k] !== LIQ) continue;
        if (tipoC[k - 1] === LIQ) pu[k] += s * .5 * (K[k] + K[k - 1]) * (c[k] - c[k - 1]); if (tipoC[k - S] === LIQ) pv[k] += s * .5 * (K[k] + K[k - S]) * (c[k] - c[k - S]); }
    }
  }

  // Viscosidad implícita con el tensor completo: así la miel se pliega en vez de solo frenarse.
  viscosidad(dt) {
    const { S, N, nx, ny, u, v, vis, tipoC, valU, valV, ru, rv, L } = this;
    const V = this.visc ||= { n: new Float32Array(N), c: new Float32Array(N), du: new Float32Array(N), dv: new Float32Array(N), ru: new Float32Array(N), rv: new Float32Array(N), zu: new Float32Array(N), zv: new Float32Array(N), qu: new Float32Array(N), qv: new Float32Array(N), au: new Float32Array(N), av: new Float32Array(N), fu: new Uint8Array(N), fv: new Uint8Array(N), lu: new Int32Array(N), lv: new Int32Array(N) };
    const e = dt / (this.h * this.h), C = V.c, M = V.n; let mm = 0;
    for (let k = 0; k < N; k++) { C[k] = tipoC[k] === LIQ ? vis[k] * e : 0; if (C[k] > mm) mm = C[k]; }
    if (mm < .05) return;
    const pega = L.pegado;
    for (let j = 1; j < ny; j++) for (let i = 1; i < nx; i++) { const k = j * S + i; let s = 0, n = 0, so = 0; for (const q of [k, k - 1, k - S, k - S - 1]) if (tipoC[q] === LIQ) { s += C[q]; n++; } else if (tipoC[q] !== AIRE) so++; M[k] = n + so >= 3 && n ? (so ? pega : 1) * s / n : 0; }
    let nu = 0, nv = 0; const lu = V.lu, lv = V.lv, wu = this.wu, wv = this.wv;
    V.fu.fill(0); V.fv.fill(0);
    for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx; i++) { const k = j * S + i; if (valU[k] && wu[k] > 0 && i > 1) { lu[nu++] = k; V.fu[k] = 1; V.du[k] = ru[k] + 2 * (C[k] + C[k - 1]) + M[k + S] + M[k]; } if (valV[k] && wv[k] > 0) { lv[nv++] = k; V.fv[k] = 1; V.dv[k] = rv[k] + 2 * (C[k] + C[k - S]) + M[k + 1] + M[k]; } }
    // A·(a,b) → (oa,ob)
    const A = (a, b, oa, ob) => {
      for (let q = 0; q < nu; q++) { const k = lu[q], x = a[k]; oa[k] = ru[k] * x - 2 * (C[k] * (a[k + 1] - x) - C[k - 1] * (x - a[k - 1])) - M[k + S] * (a[k + S] - x + b[k + S] - b[k + S - 1]) + M[k] * (x - a[k - S] + b[k] - b[k - 1]); }
      for (let q = 0; q < nv; q++) { const k = lv[q], y = b[k]; ob[k] = rv[k] * y - 2 * (C[k] * (b[k + S] - y) - C[k - S] * (y - b[k - S])) - M[k + 1] * (b[k + 1] - y + a[k + 1] - a[k + 1 - S]) + M[k] * (y - b[k - 1] + a[k] - a[k - S]); }
    };
    const Ru = V.ru, Rv = V.rv, Zu = V.zu, Zv = V.zv, Qu = V.qu, Qv = V.qv, Au = V.au, Av = V.av, pu = this.uv0, pv = this.vv0;
    // Se arranca desde la velocidad del paso anterior: la miel cambia poco de un instante a otro
    const mezcla = this.hayVisc ? Math.min(1, mm / 4) : 0; Qu.fill(0); Qv.fill(0); Ru.fill(0); Rv.fill(0);
    for (let q = 0; q < nu; q++) { const k = lu[q]; Zu[k] = u[k]; if (mezcla && pu[k] !== 0) u[k] += (pu[k] - u[k]) * mezcla; }
    for (let q = 0; q < nv; q++) { const k = lv[q]; Zv[k] = v[k]; if (mezcla && pv[k] !== 0) v[k] += (pv[k] - v[k]) * mezcla; }
    A(u, v, Au, Av); let g = 0, g0 = 0;
    for (let q = 0; q < nu; q++) { const k = lu[q], r = Ru[k] = ru[k] * Zu[k] - Au[k], z = r / V.du[k]; Qu[k] = z; g += r * z; g0 += ru[k] * Zu[k] * Zu[k]; }
    for (let q = 0; q < nv; q++) { const k = lv[q], r = Rv[k] = rv[k] * Zv[k] - Av[k], z = r / V.dv[k]; Qv[k] = z; g += r * z; g0 += rv[k] * Zv[k] * Zv[k]; }
    const itMax = L.itVisc || 14, tope = Math.max(1e-9, g0 * 1e-6); let it = 0;
    for (; it < itMax && g > tope; it++) {
      A(Qu, Qv, Au, Av); let d = 0; for (let q = 0; q < nu; q++) { const k = lu[q]; d += Qu[k] * Au[k]; } for (let q = 0; q < nv; q++) { const k = lv[q]; d += Qv[k] * Av[k]; }
      if (!(d > 0)) break; const al = g / d; let g1 = 0;
      for (let q = 0; q < nu; q++) { const k = lu[q]; u[k] += al * Qu[k]; const r = Ru[k] -= al * Au[k]; g1 += r * r / V.du[k]; }
      for (let q = 0; q < nv; q++) { const k = lv[q]; v[k] += al * Qv[k]; const r = Rv[k] -= al * Av[k]; g1 += r * r / V.dv[k]; }
      const be = g1 / g; g = g1; for (let q = 0; q < nu; q++) { const k = lu[q]; Qu[k] = Ru[k] / V.du[k] + be * Qu[k]; } for (let q = 0; q < nv; q++) { const k = lv[q]; Qv[k] = Rv[k] / V.dv[k] + be * Qv[k]; }
    }
    this.itV = it; pu.fill(0); pv.fill(0); for (let q = 0; q < nu; q++) pu[lu[q]] = u[lu[q]]; for (let q = 0; q < nv; q++) pv[lv[q]] = v[lv[q]]; this.hayVisc = true;
  }

  // ---- Presión: gradiente conjugado con una multimalla de agregación como precondicionador ----
  multimalla() {
    this.niv = []; let a = this.nx, b = this.ny;
    for (;;) { const S = a + 1, N = S * (b + 1), f = () => new Float32Array(N); this.niv.push({ nx: a, ny: b, S, N, ax: f(), ay: f(), d: f(), id: f(), x: f(), b: f() }); if (Math.min(a, b) <= 6 || this.niv.length > 6) break; a = ((a - 1) >> 1) + 2; b = ((b - 1) >> 1) + 2; }
    const N = this.N; this.r = new Float32Array(N); this.s = new Float32Array(N); this.As = new Float32Array(N);
  }
  presion(dt, p = this.p) {
    const { S, N, nx, ny, u, v, tipoC, wu, wv, den, div, kap, r, s, As, niv } = this, L0 = niv[0], { ax, ay, d, id } = L0, sg = p === this.p ? this.sig * dt : 0; if (p !== this.p) p.fill(0);
    ax.fill(0); ay.fill(0); d.fill(0); div.fill(0); (this.exc ||= new Float32Array(N)).fill(0); const ex = this.exc ||= new Float32Array(N), thU = this.thU ||= new Float32Array(N), thV = this.thV ||= new Float32Array(N); if (thU.length !== N) { this.thU = this.thV = this.exc = null; return this.presion(dt, p); }
    // ax[k]: enlace entre la celda k y la de su izquierda. Con aire al lado, la frontera cae a una fracción θ de celda.
    const fr = (a, b) => { const x = a - .5, y = b - .5; if (y >= 0) return 1; const t = x <= 0 ? .2 : x / (x - y); return t < .2 ? .2 : t; };
    const { aU, aV } = this;
    for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
      const k = j * S + i; if (tipoC[k] !== LIQ) { p[k] = 0; continue; }
      let dd = 0, b = -(aU[k + 1] * u[k + 1] - aU[k] * u[k] + aV[k + S] * v[k + S] - aV[k] * v[k]), aire = false, t; const dk = den[k];
      t = tipoC[k - 1]; if (t === LIQ) { const q = wu[k] * aU[k]; ax[k] = q; dd += q; } else if (t === AIRE) { const e = wu[k] / fr(dk, den[k - 1]), q = e * aU[k]; thU[k] = e; dd += q; b += q * sg * kap[k]; aire = true; }
      t = tipoC[k + 1]; if (t === LIQ) dd += wu[k + 1] * aU[k + 1]; else if (t === AIRE) { const e = wu[k + 1] / fr(dk, den[k + 1]), q = e * aU[k + 1]; thU[k + 1] = e; dd += q; b += q * sg * kap[k]; aire = true; }
      t = tipoC[k - S]; if (t === LIQ) { const q = wv[k] * aV[k]; ay[k] = q; dd += q; } else if (t === AIRE) { const e = wv[k] / fr(dk, den[k - S]), q = e * aV[k]; thV[k] = e; dd += q; b += q * sg * kap[k]; aire = true; }
      t = tipoC[k + S]; if (t === LIQ) dd += wv[k + S] * aV[k + S]; else if (t === AIRE) { const e = wv[k + S] / fr(dk, den[k + S]), q = e * aV[k + S]; thV[k + S] = e; dd += q; b += q * sg * kap[k]; aire = true; }
      // cuánto sobra o falta de líquido aquí: se corrige aparte, moviendo posiciones y no velocidades
      ex[k] = dk > 1 ? Math.min(1.5, dk - 1) : aire || this.junto[k] ? 0 : dk - 1;
      if (dd > 0) { d[k] = dd; id[k] = 1 / d[k]; div[k] = b; } else p[k] = 0;
    }
    for (let l = 1; l < niv.length; l++) this.engrosar(niv[l - 1], niv[l]);
    this.itP = this.conjugado(p, div, this.itPres || 8, 1e-6); this.res = this.resid;
    // resta el gradiente
    for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx; i++) {
      const k = j * S + i, c = tipoC[k];
      if (wu[k] > 0 && this.valU[k]) { const a = tipoC[k - 1]; if (a === LIQ && c === LIQ) u[k] -= wu[k] * (p[k] - p[k - 1]); else if (c === LIQ && a === AIRE) u[k] -= thU[k] * (p[k] - sg * kap[k]); else if (a === LIQ && c === AIRE) u[k] += thU[k] * (p[k - 1] - sg * kap[k - 1]); }
      if (wv[k] > 0 && this.valV[k]) { const a = tipoC[k - S]; if (a === LIQ && c === LIQ) v[k] -= wv[k] * (p[k] - p[k - S]); else if (c === LIQ && a === AIRE) v[k] -= thV[k] * (p[k] - sg * kap[k]); else if (a === LIQ && c === AIRE) v[k] += thV[k] * (p[k - S] - sg * kap[k - S]); }
    }
  }
  // Resuelve A·p = b0 partiendo de lo que haya en p
  conjugado(p, b0, itM, tol) {
    const { S, N, nx, ny, r, s, As } = this, { ax, ay, d } = this.niv[0];
    // residuo inicial con la presión anterior
    let bb = 0, rr = 0; for (let j = 1; j < ny - 1; j++) for (let k = j * S + 1, e = j * S + nx - 1; k < e; k++) if (d[k] > 0) { const q = r[k] = b0[k] - (d[k] * p[k] - ax[k] * p[k - 1] - ax[k + 1] * p[k + 1] - ay[k] * p[k - S] - ay[k + S] * p[k + S]); bb += b0[k] * b0[k]; rr += q * q; } else r[k] = 0;
    if (rr > bb) { p.fill(0); r.set(b0); rr = bb; }
    const meta = Math.max(bb * tol, 1e-8 * N); let it = 0;
    if (rr > meta) {
      let z = this.ciclo(r), g = 0; for (let k = 0; k < N; k++) { s[k] = z[k]; g += z[k] * r[k]; }
      const itMax = itM;
      for (; it < itMax;) {
        let q = 0; for (let j = 1; j < ny - 1; j++) for (let k = j * S + 1, e = j * S + nx - 1; k < e; k++) if (d[k] > 0) { const y = As[k] = d[k] * s[k] - ax[k] * s[k - 1] - ax[k + 1] * s[k + 1] - ay[k] * s[k - S] - ay[k + S] * s[k + S]; q += y * s[k]; }
        if (!(q > 0)) break; const al = g / q; rr = 0; for (let k = 0; k < N; k++) if (d[k] > 0) { p[k] += al * s[k]; const y = r[k] -= al * As[k]; rr += y * y; }
        it++; if (rr <= meta || it >= itMax) break;
        z = this.ciclo(r); let g1 = 0; for (let k = 0; k < N; k++) g1 += z[k] * r[k]; const be = g1 / g; g = g1; for (let k = 0; k < N; k++) s[k] = z[k] + be * s[k];
      }
    }
    if (!(rr < bb * 4)) p.fill(0);       // bolsa cerrada sin solución: mejor nada que un reventón
    this.resid = Math.sqrt(rr / (bb || 1)); return it;
  }
  // Segunda proyección: reparte las partículas para que el volumen no cambie, sin tocar su velocidad (no añade energía)
  repartir() {
    const { S, N, nx, ny, wu, wv, tipoC, exc, thU, thV } = this, q = this.q ||= new Float32Array(N), U = this.du ||= new Float32Array(N), V = this.dv ||= new Float32Array(N);
    if (q.length !== N) { this.q = this.du = this.dv = null; return this.repartir(); }
    let e = 0; for (let k = 0; k < N; k++) { exc[k] *= .5 * Math.min(1, this.vol[k] || 1); e += Math.abs(exc[k]); } this.desvio = e; q.fill(0); this.itD = this.conjugado(q, exc, 4, 1e-3); U.fill(0); V.fill(0);
    for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx; i++) {
      const k = j * S + i, c = tipoC[k]; let a = tipoC[k - 1], m = 0;
      if (wu[k] > 0 && this.valU[k] === 1) { m = a === LIQ ? (c === LIQ ? -wu[k] * (q[k] - q[k - 1]) : thU[k] * q[k - 1]) : -thU[k] * q[k]; U[k] = m > .5 ? .5 : m < -.5 ? -.5 : m; }
      if (wv[k] > 0 && this.valV[k] === 1) { a = tipoC[k - S]; m = a === LIQ ? (c === LIQ ? -wv[k] * (q[k] - q[k - S]) : thV[k] * q[k - S]) : -thV[k] * q[k]; V[k] = m > .5 ? .5 : m < -.5 ? -.5 : m; }
    }
  }
  engrosar(f, c) {
    const { ax, ay, d } = f, S = f.S, Sc = c.S, X = c.ax, Y = c.ay, D = c.d; X.fill(0); Y.fill(0); D.fill(0);
    for (let j = 1; j < f.ny; j++) { const J = ((j + 1) >> 1) * Sc; for (let i = 1; i < f.nx; i++) { const k = j * S + i; if (!(d[k] > 0)) continue; const K = J + ((i + 1) >> 1); D[K] += d[k]; if (ax[k]) { if (!(i & 1)) D[K] -= 2 * ax[k]; else X[K] += ax[k]; } if (ay[k]) { if (!(j & 1)) D[K] -= 2 * ay[k]; else Y[K] += ay[k]; } } }
    // la agregación constante corrige de menos: se aflojan los enlaces gruesos
    const I = c.id; for (let k = 0; k < c.N; k++) { if (X[k]) { const q = X[k] * .45; X[k] -= q; D[k] -= q; D[k - 1] -= q; } if (Y[k]) { const q = Y[k] * .45; Y[k] -= q; D[k] -= q; D[k - Sc] -= q; } }
    for (let k = 0; k < c.N; k++) I[k] = D[k] > 1e-7 ? 1 / D[k] : 0;
  }
  ciclo(r) {
    const nv = this.niv, m = nv.length; nv[0].b.set(r);
    for (let l = 0; l < m - 1; l++) {
      const { nx, ny, S, ax, ay, d, id, x, b } = nv[l], c = nv[l + 1], B = c.b, Sc = c.S; x.fill(0); B.fill(0);
      for (let j = 1; j < ny; j++) for (let k = j * S + 1, e = j * S + nx; k < e; k++) if (d[k] > 1e-7) x[k] = (b[k] + ax[k] * x[k - 1] + ay[k] * x[k - S]) * id[k];
      for (let j = 1; j < ny; j++) { const J = ((j + 1) >> 1) * Sc; for (let i = 1; i < nx; i++) { const k = j * S + i; if (d[k] > 1e-7) B[J + ((i + 1) >> 1)] += ax[k + 1] * x[k + 1] + ay[k + S] * x[k + S]; } }
    }
    { const { nx, ny, S, ax, ay, d, id, x, b } = nv[m - 1]; x.fill(0); for (let q = 0; q < 6; q++) { for (let j = 1; j < ny; j++) for (let k = j * S + 1, e = j * S + nx; k < e; k++) if (d[k] > 1e-7) x[k] = (b[k] + ax[k] * x[k - 1] + ax[k + 1] * x[k + 1] + ay[k] * x[k - S] + ay[k + S] * x[k + S]) * id[k]; for (let j = ny - 1; j > 0; j--) for (let k = j * S + nx - 1, e = j * S; k > e; k--) if (d[k] > 1e-7) x[k] = (b[k] + ax[k] * x[k - 1] + ax[k + 1] * x[k + 1] + ay[k] * x[k - S] + ay[k + S] * x[k + S]) * id[k]; } }
    for (let l = m - 2; l >= 0; l--) {
      const { nx, ny, S, ax, ay, d, id, x, b } = nv[l], c = nv[l + 1], X = c.x, Sc = c.S;
      for (let j = 1; j < ny; j++) { const J = ((j + 1) >> 1) * Sc; for (let i = 1; i < nx; i++) { const k = j * S + i; if (d[k] > 1e-7) x[k] += X[J + ((i + 1) >> 1)]; } }
      for (let j = ny - 1; j > 0; j--) for (let k = j * S + nx - 1, e = j * S; k > e; k--) if (d[k] > 1e-7) x[k] = (b[k] + ax[k] * x[k - 1] + ax[k + 1] * x[k + 1] + ay[k] * x[k - S] + ay[k + S] * x[k + S]) * id[k];
    }
    return nv[0].x;
  }

  // Lleva la velocidad unas celdas más allá de la superficie
  extender(a, val) {
    const { S, nx, ny } = this;
    for (let q = 1; q <= 2; q++) for (let j = 1; j < ny; j++) for (let k = j * S + 1, e = j * S + nx; k < e; k++) if (!val[k]) { let s = 0, n = 0; const f = i => { const t = val[i]; if (t && t <= q) { s += a[i]; n++; } }; f(k - 1); f(k + 1); f(k - S); f(k + S); if (n) { a[k] = s / n; val[k] = q + 1; } else a[k] = 0; }
  }

  aParticulas(dt) {
    const { S, nx, ny, u, v, u0, v0, px, py, vx, vy, fase, fr, den, tipoC, L, at, bt } = this, calma = L.roce ? Math.max(0, 1 - this.energia / 30) : 0, flip = L.flip - .35 * calma * calma, esc = this.escapadas ||= [], techo = this.borde + 1.2;
    const maxX = nx - 1.02, r = this.rc, cx = nx / 2, ex = this.n / 2 - r, gm = Math.hypot(this.gx, this.gy) || 1, ux = this.gx / gm, uy = this.gy / gm, desl = (L.deslizo || 0) / this.h * dt * Math.min(1.5, gm * this.h / 981), multi = this.rho.length > 1;
    const roza = Math.exp(-dt * ((L.roce || 0) + (L.roce ? 3.2 * Math.max(0, 1 - this.energia / 45) : 0)));   // las ondas pequeñas mueren antes: la capa límite pesa más
    const DU = this.du, DV = this.dv, idt = 1 / dt; let vm = 0, golpe = 0, rompe = 0, en = 0, airea = L.airea || 0; const kd = Math.exp(-dt / (L.vidaAire || .8)), lim = 14 / dt, hs = this.h;
    for (let i = this.np - 1; i >= 0; i--) {
      let x = px[i], y = py[i];
      // velocidad de la rejilla (PIC) y cambio de la rejilla (FLIP)
      let i0 = x | 0, yy = y - .5, j0 = yy | 0, fx = x - i0, fy = yy - j0, k = j0 * S + i0, a = (1 - fx) * (1 - fy), b = fx * (1 - fy), c = (1 - fx) * fy, d = fx * fy;
      let pu = a * u[k] + b * u[k + 1] + c * u[k + S] + d * u[k + S + 1], qu = a * u0[k] + b * u0[k + 1] + c * u0[k + S] + d * u0[k + S + 1];
      const xx = x - .5, i1 = xx | 0, j1 = y | 0, gx = xx - i1, gy = y - j1; k = j1 * S + i1; a = (1 - gx) * (1 - gy); b = gx * (1 - gy); c = (1 - gx) * gy; d = gx * gy;
      let pv = a * v[k] + b * v[k + 1] + c * v[k + S] + d * v[k + S + 1], qv = a * v0[k] + b * v0[k + 1] + c * v0[k + S] + d * v0[k + S + 1];
      const kc = j1 * S + i0, solo = den[kc] < .3;
      let nvx, nvy;
      if (solo) { nvx = vx[i] + (pu - qu); nvy = vy[i] + (pv - qv); pu = nvx; pv = nvy; }        // gota suelta: cae por su cuenta
      else { nvx = pu + flip * (vx[i] - qu); nvy = pv + flip * (vy[i] - qv); }
      if (!solo) { nvx *= roza; nvy *= roza; }
      if (nvx > lim) nvx = lim; else if (nvx < -lim) nvx = -lim; if (nvy > lim) nvy = lim; else if (nvy < -lim) nvy = -lim;
      const e2 = nvx * nvx + nvy * nvy; en += e2; if (e2 > vm) vm = e2;
      let mx = pu, my = pv;
      if (!solo) {                                                                               // punto medio
        const X = x + pu * dt * .5, Y = y + pv * dt * .5;
        if (X > 1 && X < nx - 1 && Y > 1 && Y < ny - 2 && tipoC[(Y | 0) * S + (X | 0)] === LIQ) {
          i0 = X | 0; yy = Y - .5; j0 = yy | 0; fx = X - i0; fy = yy - j0; k = j0 * S + i0; mx = (1 - fy) * ((1 - fx) * u[k] + fx * u[k + 1]) + fy * ((1 - fx) * u[k + S] + fx * u[k + S + 1]);
          const X2 = X - .5; i0 = X2 | 0; j0 = Y | 0; fx = X2 - i0; fy = Y - j0; k = j0 * S + i0; my = (1 - fy) * ((1 - fx) * v[k] + fx * v[k + 1]) + fy * ((1 - fx) * v[k + S] + fx * v[k + S + 1]);
        }
      }
      if (desl && multi) { const q = fr[kc], orden = -(ux * (fr[kc + 1] - fr[kc - 1]) + uy * (fr[kc + S] - fr[kc - S])), s = desl * (fase[i] ? -(1 - q) : q) * (orden > .5 ? 0 : orden < 0 ? 1 : 1 - 2 * orden); if (q > .02 && q < .98) { x += ux * s; y += uy * s; } }   // lo ligero sube entre lo pesado
      if (airea) { let q = bt[i] * kd; if (e2 * hs * hs > 900 && den[kc] < .8 && den[kc] > .25) q = Math.min(1, q + dt * airea); bt[i] = q; }
      if (!solo) { i0 = x | 0; yy = y - .5; j0 = yy | 0; fx = x - i0; fy = yy - j0; k = j0 * S + i0; const X = x - .5, I = X | 0, J = y | 0, K = J * S + I, FX = X - I, FY = y - J; mx += ((1 - fy) * ((1 - fx) * DU[k] + fx * DU[k + 1]) + fy * ((1 - fx) * DU[k + S] + fx * DU[k + S + 1])) * idt; my += ((1 - FY) * ((1 - FX) * DV[K] + FX * DV[K + 1]) + FY * ((1 - FX) * DV[K + S] + FX * DV[K + S + 1])) * idt; }
      x += mx * dt; y += my * dt;
      // cristal
      if (x < 1.02) { if (nvx < 0) { golpe += -nvx; nvx = 0; } x = 1.02 + Math.random() * .02; } else if (x > maxX) { if (nvx > 0) { golpe += nvx; nvx = 0; } x = maxX - Math.random() * .02; }
      if (y < 1.02) { if (nvy < 0) { golpe += -nvy; nvy = 0; } y = 1.02 + Math.random() * .02; }
      const dx = Math.abs(x - cx) - ex, dy = 1 + r - y; if (dx > 0 && dy > 0) { const m = Math.sqrt(dx * dx + dy * dy); if (m > r - .02) { const sx = x > cx ? 1 : -1, q = (r - .02) / m, nx1 = sx * dx / m, ny1 = -dy / m, vn = nvx * nx1 + nvy * ny1; x = cx + sx * (ex + dx * q); y = 1 + r - dy * q; if (vn > 0) { nvx -= vn * nx1; nvy -= vn * ny1; } } }
      for (let q = 0; q < this.cuerpos.length; q++) {                                             // dedo y hielo
        const o = this.cuerpos[q]; if (o.hielo) continue; const R = o.lado ? o.lado * 1.42 : o.r, ax = x - o.x, ay = y - o.y; if (ax > R || ax < -R || ay > R || ay < -R) continue;
        const D = this.distCuerpo(o, x, y); if (D < 0) { const g1 = this.distCuerpo(o, x + .1, y) - D, g2 = this.distCuerpo(o, x, y + .1) - D, m = Math.hypot(g1, g2) || 1, n1 = g1 / m, n2 = g2 / m; x -= n1 * D; y -= n2 * D; const wx = o.vx - (o.w || 0) * ay, wy = o.vy + (o.w || 0) * ax, vn = (nvx - wx) * n1 + (nvy - wy) * n2; if (vn < 0) { nvx -= vn * n1; nvy -= vn * n2; } if (x < 1.02) x = 1.02; else if (x > maxX) x = maxX; if (y < 1.02) y = 1.02; }
      }
      px[i] = x; py[i] = y; vx[i] = nvx; vy[i] = nvy;
      if (!(x + y + nvx + nvy < 1e9)) { this.quitar(i); continue; }
      if (y > techo) { esc.push(x, y, nvx, nvy, fase[i], at[i]); this.quitar(i); }
    }
    const n = this.np || 1; this.vmax = Math.sqrt(vm) * hs; this.golpe = golpe * hs / n; this.energia = en / n * hs * hs;   // cm/s, cm²/s²
  }
}
const f0 = x => x > 0;
