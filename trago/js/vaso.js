// El vaso: el fluido y todo lo que vive en él (hielo, burbujas, espuma, costra, gotas en el cristal),
// más lo que se le hace (volcar, llenar, beber, meter el dedo). No sabe nada de pantallas ni de sensores.
import { Fluido } from './fluido.js';
import { Gotas } from './gotas.js';
const G = 981, azar = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a), corta = (x, a, b) => x < a ? a : x > b ? b : x, suave = (a, b, x) => { x = corta((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
export const CM = 8.5;                       // ancho interior del vaso, en centímetros
export const FONDO = .30;                    // profundidad del vaso respecto a su ancho (sección ovalada)

export class Vaso {
  constructor(n, aspecto, cm = CM) {
    this.f = new Fluido(n, aspecto, cm); this.gotas = new Gotas(); this.fuerza = [0, -G, 0]; this.w = 0; this.w0 = 0;
    this.dedo = { on: false, x: 0, y: 0, r: 0, vx: 0, vy: 0, margen: .5 }; this.llenando = 0; this.chorroX = .5; this.sorbo = 0;
    this.inclZ = 0; this.vInclZ = 0; this.libres = []; this.ev = this.sinEventos(); this.t = 0; this.derramadas = 0; this.bebidas = 0;
    this.pelis();
  }
  sinEventos() { return { golpe: 0, rompe: 0, energia: 0, vmax: 0, hielo: [], burbujas: 0, derrame: 0, trago: 0, chorro: 0, grieta: 0, estela: 0 }; }
  pelis() { const N = this.f.N; this.peli = new Uint8Array(N * 4); this.film = new Float32Array(N); this.vaho = new Float32Array(N); this.encaje = new Float32Array(N); this.tension = new Float32Array(N); this.vel = new Float32Array(N * 2); }

  poner(L, frac = L.lleno) {
    this.L = L; const f = this.f; f.topeSigma = L.topeSigma ?? .3; f.itPres = L.itPres; f.cuerpos.length = 0; f.liquido(L); this.libres.length = 0; this.chorro = null; this.nHilo = 0; this.burb = []; this.derramadas = 0; this.bebidas = 0; this.film.fill(0); this.encaje.fill(0); this.gas = 1;
    if (L.hielo) for (let i = 0; i < L.hielo; i++) this.cubito((i % 2 ? .68 : .3) + azar(-.04, .04), (frac * f.aspecto) - .1 - .33 * (i >> 1));
    const [x, y] = this.fuerza; const partes = L.partes || (L.espuma ? [1 - L.espuma.inicial, L.espuma.inicial] : [1]);
    f.llenar(frac, x, y, partes); this.lleno0 = f.np; this.vaho.fill(L.frio ? .9 : 0); this.gotas.reiniciar(L, f.aspecto);
    if (L.temperatura) for (let i = 0; i < f.np; i++) { f.at[i] = .86; f.bt[i] = azar(.72, .95); }
    this.copiarPelis();
  }
  cubito(x, y) { const f = this.f; f.cuerpos.push({ hielo: true, x: 1 + x * f.n, y: 1 + y * f.n, lado: f.n * azar(.122, .142), r: f.n * .035, a: azar(-.18, .18), w: 0, vx: 0, vy: 0, margen: .9, giro: [azar(.35, .6) * (Math.random() < .5 ? -1 : 1), azar(.3, .6) * (Math.random() < .5 ? -1 : 1)], semilla: azar(100) }); }
  get nivel() { return this.f.np / this.f.llenoMax; }
  remuestrear(n) { this.chorro = null; this.nHilo = 0; const d = this.f.cuerpos.indexOf(this.dedo); if (d >= 0) this.f.cuerpos.splice(d, 1); this.libres.length = 0; const e = n / this.f.n; for (const b of this.burb) { b.x *= e; b.y *= e; } this.f.remuestrear(n); this.pelis(); this.vaho.fill(this.L.frio ? .8 : 0); this.vInclZ = 0; }

  // El vaso cambia de forma (sin sensor, o al girar una tableta): el líquido se conserva al mismo nivel, en reposo
  reformar(aspecto, cm) {
    const f = this.f, nivel = this.nivel, e = aspecto / f.aspecto; this.soltar(); f.aspecto = aspecto; f.cm = cm; f.montar(f.n, aspecto, cm); this.pelis(); this.libres.length = 0; this.burb = []; this.chorro = null; this.nHilo = 0;
    const tope = Math.round(nivel * f.llenoMax); if (tope > f.np) this.poner(this.L, nivel); else { while (f.np > tope) f.quitar(Math.random() * f.np | 0); for (let i = 0; i < f.np; i++) { f.py[i] = 1.02 + (f.py[i] - 1) * e; f.vx[i] = f.vy[i] = 0; } for (const c of f.cuerpos) { c.y = 1 + (c.y - 1) * e; c.vx = c.vy = c.w = 0; } }
    this.vaho.fill(this.L.frio ? .9 : 0); this.gotas.reiniciar(this.L, aspecto); this.derramadas = 0;
  }

  // x, y en anchos de vaso (0…1, 0…aspecto); la velocidad se deduce
  tocar(x, y, dt) {
    const d = this.dedo, f = this.f, X = 1 + x * f.n, Y = 1 + y * f.n; d.r = f.n * .062;
    if (!d.on) { d.on = true; d.x = X; d.y = Y; d.vx = d.vy = 0; f.cuerpos.push(d); } d.dx = X; d.dy = Y;
  }
  soltar() { const d = this.dedo; if (!d.on) return; d.on = false; const i = this.f.cuerpos.indexOf(d); if (i >= 0) this.f.cuerpos.splice(i, 1); }

  // fuerza: gravedad aparente en cm/s², ejes del vaso (x derecha, y hacia la boca, z hacia quien mira)
  paso(dt) {
    const f = this.f, L = this.L, ev = this.ev = this.sinEventos(), h = f.h; let [fx, fy, fz] = this.fuerza; this.t += dt; dt = Math.min(dt, 1 / 30);
    const plano = Math.hypot(fx, fy), tot = Math.hypot(plano, fz) || 1;
    // La superficie en profundidad: un péndulo amortiguado que busca la horizontal de verdad
    const quiere = corta(fz / Math.max(plano, .3 * G * .3 + 1), -2.4, 2.4), nu = L.fases[0].nu, om = nu > 50 ? 4 : 17, z = nu > 50 ? 1.1 : L.tipo === 3 ? .1 : .2;
    for (let k = 0; k < 3; k++) { const q = dt / 3; this.vInclZ += (om * om * (quiere - this.inclZ) - 2 * z * om * this.vInclZ) * q; this.inclZ += this.vInclZ * q; } this.inclZ = corta(this.inclZ, -2.6, 2.6);
    // Tumbado del todo, el líquido corre hacia la boca del vaso, que es el lado abierto
    const tumbado = suave(.93, .995, Math.abs(fz) / tot) * suave(.3, .8, tot / G); if (tumbado) { fy += G * .32 * tumbado; fx *= 1 - .5 * tumbado; }
    if (this.sorbo > 0) fy += G * .5 * this.sorbo;
    const m = Math.hypot(fx, fy); if (m > 5 * G) { fx *= 5 * G / m; fy *= 5 * G / m; }
    const w = corta(this.w, -14, 14), dw = w - this.w0; this.w0 = w;
    // pasos por fotograma según lo rápido que va
    const n = Math.max(Math.ceil(dt / .0175 - .05), L.pasos || corta(Math.ceil((f.vmax / h * dt + m / h * dt * dt) / 5.5), 1, Math.ceil(dt / .0115))), q = dt / n; this.pasos = n;
    this.verter(dt, fx, fy);
    for (let k = 0; k < n; k++) {
      const d = this.dedo; if (d.on) { const mx = corta(d.dx - d.x, -5, 5), my = corta(d.dy - d.y, -5, 5), c = 1 / (n - k); d.vx = mx * c / q; d.vy = my * c / q; d.x += mx * c; d.y += my * c; }
      this.moverHielo(q, fx / h, fy / h);
      f.paso(q, fx / h, fy / h, w, k ? 0 : dw);
      ev.golpe = Math.max(ev.golpe, f.golpe); ev.vmax = Math.max(ev.vmax, f.vmax); ev.energia = Math.max(ev.energia, f.energia);
    }
    this.salir(dt, fx, fy); this.vida(dt, fx, fy); this.burbujear(dt, fx, fy); this.cristal(dt, fx, fy);
    this.gotas.paso(dt, fx, fy, this); this.volar(dt);
    if (this.dedo.on) ev.estela = Math.hypot(this.dedo.vx, this.dedo.vy) * h * (f.den[(this.dedo.y | 0) * f.S + S1(this.dedo.x + this.dedo.r + 1, f)] > .3 ? 1 : 0);
  }

  // El chorro es un hilo continuo que cae en parábola; se convierte en partículas al tocar el líquido o el fondo
  verter(dt, fx, fy) {
    const f = this.f, L = this.L, c = L.chorro, n = f.n, h = f.h; if (this.llenando > 0 && f.np >= (L.lleno + .02) * f.llenoMax) { this.llenando = 0; this.alLlenar?.(); }
    if (fy > .2 * G) this.llenando = 0;                                  // boca abajo no se puede llenar
    const da = this.llenando > 0; let H = this.chorro; if (!da && !H) { this.nHilo = 0; return; }
    if (!H) H = this.chorro = { cola: 0, pie: 0, x: this.chorroX }; if (da && H.cola > 0) H.cola = 0; H.x += (this.chorroX - H.x) * (1 - Math.exp(-dt * 12));
    const v0 = c.vel / h, gx = fx / h, gy = fy / h, x0 = 1 + corta(H.x, .12, .88) * n, y0 = f.borde + 2, D = this.hilo ||= new Float32Array(5 * 4200), miel = L.fases[0].nu > 50;
    H.pie += dt * 1.0; if (!da) H.cola += dt; let k = 0, s = H.cola, x = x0, y = y0, toca = false, vx = 0, vy = -v0, largo = 0; const pts = [];
    for (let q = 0; q < 400 && s < H.pie; q++) { vx = gx * s; vy = -v0 + gy * s; x = x0 + .5 * gx * s * s; y = y0 - v0 * s + .5 * gy * s * s; const I = x | 0, J = y | 0; if (y < 1.6 || x < 1.4 || x > f.nx - 1.4 || J < f.ny && f.den[J * f.S + I] > .55 && f.den[Math.max(1, J - 3) * f.S + I] > .55 && f.den[Math.max(1, J - 7) * f.S + I] > .5) { toca = true; H.pie = s; break; } const v = Math.hypot(vx, vy) || 1; pts.push(x, y, vx / v, vy / v, Math.max(miel ? 1.1 : .9, .5 * c.ancho * n * Math.sqrt(v0 / v))); s += .5 / v; }
    const N = pts.length / 5; for (let i = 0; i < N && k < D.length - 60; i++) { const X = pts[i * 5], Y = pts[i * 5 + 1], a = pts[i * 5 + 2], b = pts[i * 5 + 3], r = pts[i * 5 + 4], hasta = (N - i) * .5; const ola = toca ? (miel ? .030 * n * Math.exp(-hasta / (.10 * n)) * Math.sin(this.t * 15 + hasta * .75) : .006 * n * Math.sin(this.t * 31 + hasta * .32) * (1 - Math.exp(-(i * .5) / n))) : 0, m = Math.max(2, Math.round(r * 4)); for (let j = 0; j < m; j++) { const o = ((j + .5) / m * 2 - 1) * r + ola; D[k++] = X - b * o; D[k++] = Y + a * o; D[k++] = L.partes ? o - ola > r * (1 - 2 * L.partes[1]) ? 1 : 0 : 0; D[k++] = L.temperatura ? .1 : 0; D[k++] = L.temperatura ? 1 : 0; } }
    this.nHilo = k / 5; if (H.cola >= H.pie) { this.chorro = null; this.nHilo = 0; return; } if (!toca) return;
    const ancho = c.ancho * n, v = Math.hypot(vx, vy) || 1, e = miel ? Math.min(1, 16 / (v * h)) : .8; let cant = Math.floor(ancho * v0 * dt * 4 + Math.random()); const r = miel ? ancho * .5 : Math.max(1, .5 * ancho * Math.sqrt(v0 / v)), pl = miel ? Math.sin(this.t * 15) * .03 * n : 0;
    while (cant-- > 0) { const o = azar(-r, r), i = f.meter(corta(x + pl + o, 1.1, f.nx - 1.1), corta(y + azar(-.8, miel ? .6 : 1), 1.1, f.borde), vx * e, vy * e, 0, L.temperatura ? 1 : 0, 0); if (i < 0) break; if (L.partes && o > r * (1 - 2 * L.partes[1])) f.fase[i] = 1; if (L.espuma) f.bt[i] = .36; f.mx[i] = f.px[i] / n; f.my[i] = f.py[i] / n + this.t * ancho * v0 / (n * n) % 50; }
    this.gas = Math.min(1, this.gas + dt * .3); this.ev.chorro = 1; if (da) this.derramadas = 0;
    if (L.hielo && !this.hayHielo && this.nivel > .4 && this.nivel < .45) for (let i = 0; i < L.hielo; i++) this.cubito(i % 2 ? .68 : .3, f.aspecto - .1 + .3 * (i >> 1));
  }
  get hayHielo() { return this.f.cuerpos.some(c => c.hielo); }

  // Lo que pasa del borde. En el plano lo echa el propio fluido; en profundidad, el borde de delante o el de detrás queda más bajo.
  salir(dt, fx, fy) {
    const f = this.f, ev = this.ev, e = f.escapadas; let fuera = e.length / 6;
    if (e.length) { if (this.guardarLibres) for (let i = 0; i < e.length; i += 6) if (this.libres.length < 1500) this.libres.push({ x: (e[i] - 1) / f.n, y: (e[i + 1] - 1) / f.n, vx: e[i + 2] / f.n, vy: e[i + 3] / f.n, fase: e[i + 4], at: e[i + 5], nuevo: true }); e.length = 0; }
    const baja = FONDO * .42 * f.n * Math.min(2.2, Math.abs(this.inclZ)), labio = f.borde - baja;
    if (baja > .5) for (let i = f.np - 1; i >= 0; i--) if (f.py[i] > labio && Math.random() < dt * 9 * corta((f.py[i] - labio) / 4, .1, 1)) { if (this.guardarLibres && this.libres.length < 1500) this.libres.push({ x: (f.px[i] - 1) / f.n, y: f.aspecto + .01, vx: f.vx[i] / f.n, vy: .4, fase: f.fase[i], at: f.at[i], nuevo: true }); f.quitar(i); fuera++; }
    if (this.sorbo > 0) {                                               // beber: la boca se lleva lo de arriba, a tragos
      let k = Math.ceil(this.sorbo * dt * .16 * f.llenoMax), alto = 0; for (let i = 0; i < f.np; i += 7) if (f.py[i] > alto) alto = f.py[i];
      for (let v = 0; v < 6 && k > 0; v++) for (let i = f.np - 1; i >= 0 && k > 0; i--) if (f.py[i] > alto - 2.5 - v * 2) { f.quitar(i); k--; this.bebidas++; ev.trago++; if (Math.random() < .5) i--; }
      this.derramadas = 0;
    } else { ev.derrame = fuera; this.derramadas += fuera; }
  }
  volar(dt) { for (let i = this.libres.length - 1; i >= 0; i--) { const l = this.libres[i]; if (l.muerta) { this.libres[i] = this.libres[this.libres.length - 1]; this.libres.pop(); } } }

  // ---- Hielo: cuadrados rígidos con flotación, rozamiento y choques ----
  moverHielo(dt, gx, gy) {
    const f = this.f, C = f.cuerpos, S = f.S; let hay = false; const rho = .86;   // flota un poco más que el hielo real (0,92): si no, apenas asoma
    for (const c of C) {
      if (!c.hielo) continue; hay = true; let s = 0, par = 0; const o = Math.cos(c.a), z = Math.sin(c.a), q = c.lado * .4;
      for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) { const ox = (a * o - b * z) * q, oy = (a * z + b * o) * q, x = c.x + ox, y = c.y + oy; if (x < 1 || x > f.nx - 1 || y < 1 || y > f.ny - 2) { s += 1 / 25; continue; } const d = f.tipoC[(y | 0) * S + (x | 0)] === 1 ? suave(.1, .6, f.den[(y | 0) * S + (x | 0)]) / 25 : 0; s += d; par += d * (ox * -gy - oy * -gx); }
      // Arquímedes, con la masa del agua que el cubo mueve consigo. El roce con el agua lo pone el fluido (arrastrar)
      c.sum = s; const im = 1 / (1 + .35 * s); c.vx += gx * (1 - s / rho) * im * dt; c.vy += gy * (1 - s / rho) * im * dt; c.w += par / (c.lado * c.lado * .67) * im * dt; c.w *= Math.exp(-dt * (.3 + 1.5 * s)); { const q = Math.exp(-dt * 7 * Math.min(1, s * 2) * Math.max(0, 1 - f.energia / 45)); c.vx *= q; c.vy *= q; c.w *= q * q; }
      const v = Math.hypot(c.vx, c.vy), vm = 7 / dt * .3; if (v > vm) { c.vx *= vm / v; c.vy *= vm / v; }
      c.x += c.vx * dt; c.y += c.vy * dt; c.a += c.w * dt;
    }
    if (!hay) return;
    const esq = (c, k) => { const q = c.lado - c.r, x = k & 1 ? q : -q, y = k & 2 ? q : -q, s = Math.sin(c.a), o = Math.cos(c.a); return [c.x + x * o - y * s, c.y + x * s + y * o]; };
    const impulso = (a, b, px, py, nx, ny, hondo) => {                 // n apunta de b hacia a
      const ma = 1 / (a.lado * a.lado), mb = b ? 1 / (b.lado * b.lado) : 0, ia = ma * 1.5 / (a.lado * a.lado), ib = b ? mb * 1.5 / (b.lado * b.lado) : 0, rx = px - a.x, ry = py - a.y, qx = b ? px - b.x : 0, qy = b ? py - b.y : 0;
      let vx = a.vx - a.w * ry, vy = a.vy + a.w * rx; if (b) { vx -= b.vx - b.w * qy; vy -= b.vy + b.w * qx; } const vn = vx * nx + vy * ny, ra = rx * ny - ry * nx, rb = qx * ny - qy * nx, K = ma + mb + ia * ra * ra + ib * rb * rb;
      const mt = ma + mb, t = hondo * .5 / mt; a.x += nx * t * ma; a.y += ny * t * ma; if (b) { b.x -= nx * t * mb; b.y -= ny * t * mb; } if (vn >= 0) return;
      const j = -(1 + (vn < -20 ? .38 : 0)) * vn / K; a.vx += j * nx * ma; a.vy += j * ny * ma; a.w += ia * ra * j; if (b) { b.vx -= j * nx * mb; b.vy -= j * ny * mb; b.w -= ib * rb * j; }
      const vc = -vn * f.h; if (vc > 3.5) this.ev.hielo.push({ v: vc, x: (px - 1) / f.n, tam: a.lado / f.n, cristal: !b });
    };
    for (const c of C) {
      if (!c.hielo) continue;
      for (let k = 0; k < 4; k++) { const [x, y] = esq(c, k), d = f.fuera(x, y) + c.r; if (d > 0) { const e = .5, gx1 = f.fuera(x + e, y) - f.fuera(x - e, y), gy1 = f.fuera(x, y + e) - f.fuera(x, y - e), m = Math.hypot(gx1, gy1) || 1; impulso(c, null, x + gx1 / m * c.r, y + gy1 / m * c.r, -gx1 / m, -gy1 / m, d * 1.6); } }
      for (const b of C) { if (b === c || !b.hielo) continue; if (Math.hypot(b.x - c.x, b.y - c.y) > (b.lado + c.lado) * 1.42) continue; for (let k = 0; k < 4; k++) { const [x, y] = esq(c, k), d = f.distCuerpo(b, x, y) - c.r; if (d < 0) { const e = .4, n1 = f.distCuerpo(b, x + e, y) - f.distCuerpo(b, x - e, y), n2 = f.distCuerpo(b, x, y + e) - f.distCuerpo(b, x, y - e), m = Math.hypot(n1, n2) || 1; impulso(c, b, x - n1 / m * c.r, y - n2 / m * c.r, n1 / m, n2 / m, -d); } } }
      if (c.y > f.borde + c.lado * .3 && !this.llenando && gy > 0) c.fuera = true;
      if (c.y > f.borde + c.lado * 4) c.y = f.borde + c.lado * 4;
    }
    for (let i = C.length - 1; i >= 0; i--) if (C[i].fuera) { this.ev.derrame += 200; if (this.guardarLibres) this.alPerderHielo?.(C[i]); C.splice(i, 1); }
  }

  // ---- Lo que cambia con el tiempo: hielo que se funde, espuma, costra ----
  vida(dt, fx, fy) {
    const f = this.f, L = this.L, S = f.S, { px, py, at, bt, fase, den, tipoC, u, v } = f;
    if (L.hielo) for (let i = f.cuerpos.length - 1; i >= 0; i--) { const c = f.cuerpos[i]; if (!c.hielo) continue; const a0 = c.lado; c.lado -= f.n * dt * (.00055 + .00035 * Math.min(3, Math.hypot(c.vx, c.vy) * f.h / 20)) * (.25 + c.sum || .3); c.r = Math.min(c.lado * .8, f.n * (.035 + .02 * (1 - c.lado / (f.n * .13)))); c.deuda = (c.deuda || 0) + (a0 * a0 - c.lado * c.lado) * 4 * .92 * 4;
      while (c.deuda > 1) { c.deuda--; const an = azar(6.283); f.meter(corta(c.x + Math.cos(an) * c.lado * 1.3, 1.1, f.nx - 1.1), corta(c.y + Math.sin(an) * c.lado * 1.3, 1.1, f.borde), c.vx, c.vy); } if (c.lado < f.n * .03) f.cuerpos.splice(i, 1); }
    if (L.espuma) {
      const sitio = 1.22 * f.llenoMax, viva = dt / L.espuma.vida, g = this.gas; let hecha = 0;
      for (let i = f.np - 1; i >= 0; i--) {
        if (fase[i]) { if (Math.random() < viva * (py[i] > f.borde - 2 ? 1 : 1)) { if (Math.random() < .25) { fase[i] = 0; bt[i] = 0; } else f.quitar(i); } continue; }
        const b = bt[i]; if (b > .28 && g > .02 && Math.random() < dt * 1.5 * b * g && f.np < sitio) { fase[i] = 1; bt[i] = 0; hecha++; for (let k = 0; k < 3; k++) f.meter(corta(px[i] + azar(-.6, .6), 1.05, f.nx - 1.05), py[i] + azar(-.3, .6), f.vx[i], f.vy[i], 1); }
      }
      this.gas = Math.max(0, g - hecha / f.llenoMax * 2.2); this.ev.burbujas += hecha;
    }
    if (L.temperatura) {
      // cuánto se estira la lava en cada celda: ahí se rompe la costra
      const T = this.tension; let grieta = 0; for (let j = 1; j < f.ny - 1; j++) for (let k = j * S + 1, e = j * S + f.nx - 1; k < e; k++) { if (tipoC[k] !== 1) { T[k] *= .9; continue; } const a = u[k + 1] - u[k], b = .25 * (u[k + S] + u[k + S + 1] - u[k - S] - u[k - S + 1] + v[k + 1] + v[k + 1 + S] - v[k - 1] - v[k - 1 + S]), s = Math.sqrt(2 * a * a + b * b); T[k] += (Math.min(1, s * .16) - T[k]) * (s * .16 > T[k] ? .35 : dt * .55); }
      const e1 = 1 - Math.exp(-dt / 7), aire = 1 - Math.exp(-dt / 5), dentro = 1 - Math.exp(-dt / 14);
      for (let i = 0; i < f.np; i++) { const k = (py[i] | 0) * S + (px[i] | 0), t = T[k], sup = den[k] < .85; at[i] += sup ? (.3 - at[i]) * aire : (.86 - at[i]) * dentro; const c = bt[i]; let d = (1 - c) * e1 * (sup ? 1.6 : 1); if (t > .06) { const r = c * Math.min(1, (t - .06) * dt * 9); d -= r; grieta += r; } bt[i] = c + d; }
      this.ev.grieta = grieta / (f.np || 1) / dt;
    }
    if (L.temperatura || L.espuma) { const n = f.n, r = dt * .06; for (let i = 0; i < f.np; i++) { f.mx[i] += (px[i] / n - f.mx[i]) * r; f.my[i] += (py[i] / n - f.my[i]) * r; } }
  }

  // ---- Burbujas: suben, crecen y revientan arriba ----
  burbujear(dt, fx, fy) {
    const f = this.f, L = this.L, S = f.S, B = this.burb, n = f.n, m = Math.hypot(fx, fy) || 1, ux = -fx / m, uy = -fy / m, fuerza = m / G;
    const max = L.burbujas || (L.tipo === 0 || L.tipo === 5 ? 70 : 0); if (!max) { B.length = 0; return; }
    if (L.burbujaLenta) { while (B.length < max && this.nivel > .1) B.push({ x: 1 + azar(.08, .92) * n, y: 1 + azar(.1, .75) * f.aspecto * n * this.nivel, r: azar(.004, .014), s: azar(6.28), lenta: 1 }); }
    else if (L.espuma) {                                                 // hilos de burbujas desde puntos fijos del cristal
      this.fuentes ||= Array.from({ length: 9 }, () => ({ x: azar(.1, .9), y: azar(.01, .1) + (Math.random() < .3 ? azar(.6) : 0), p: azar(.09, .3), t: 0 }));
      if (this.nivel > .05) for (const q of this.fuentes) { q.t -= dt * (.4 + this.gas); if (q.t < 0 && B.length < max * 2) { q.t = q.p * azar(.8, 1.2); B.push({ x: 1 + q.x * n, y: 1 + q.y * n, r: azar(.0032, .0048), s: azar(6.28) }); } }
    }
    if (!L.burbujaLenta && this.ev.energia > 250 && B.length < max * 3) {  // aire atrapado al chapotear
      const k = Math.min(6, this.ev.energia / 400); for (let q = 0; q < k; q++) { const i = Math.random() * f.np | 0, c = (f.py[i] | 0) * S + (f.px[i] | 0); if (f.bt[i] > .1 && f.den[c] > .75) { B.push({ x: f.px[i], y: f.py[i], r: azar(.003, .011), s: azar(6.28) }); this.ev.rompe += 1; } }
    }
    for (let i = B.length - 1; i >= 0; i--) {
      const b = B[i], I = b.x | 0, J = b.y | 0, k = J * S + I, d = f.den[k] || 0; b.s += dt * 9;
      const sub = b.lenta ? 2200 * b.r * b.r : 3.2 + 1150 * b.r, vb = sub / f.h * fuerza, vx = .5 * (f.u[k] + f.u[k + 1]) || 0, vy = .5 * (f.v[k] + f.v[k + S]) || 0;
      b.x += (vx + ux * vb + (b.lenta ? 0 : Math.sin(b.s) * vb * .16 * uy)) * dt; b.y += (vy + uy * vb + (b.lenta ? 0 : Math.sin(b.s) * vb * .16 * ux)) * dt; if (L.espuma) b.r = Math.min(.011, b.r + dt * .0011);
      b.x = corta(b.x, 1.3, f.nx - 1.3); if (b.y < 1.2) b.y = 1.2;
      if (d < .55 || f.fr[k] > .45 && L.espuma || b.y > f.borde) { b.fin = (b.fin || 0) + dt; if (b.fin > .06 || d < .2) { B[i] = B[B.length - 1]; B.pop(); this.ev.burbujas++; if (L.espuma && Math.random() < .10 && f.np < 1.1 * f.llenoMax && this.fraccionEspuma < .06) f.meter(b.x, b.y, 0, 0, 1); } } else b.fin = 0;
    }
    if (L.espuma && (this.cuentaE = (this.cuentaE || 0) + 1) % 12 === 0) { let e = 0; for (let i = 0; i < f.np; i++) e += f.fase[i]; this.fraccionEspuma = e / f.llenoMax; }
  }

  // ---- Película que queda en el cristal, vaho por fuera y encaje de espuma ----
  cristal(dt, fx, fy) {
    const f = this.f, L = this.L, S = f.S, { film, vaho, encaje } = this, den = f.den, fr = f.fr, seca = L.pelicula ? Math.exp(-dt / L.pelicula) : 0, frio = L.frio || 0, m = Math.hypot(fx, fy) || 1, cae = dt * .9 / (1 + L.fases[0].nu * .02) / f.h * 6, sx = corta(-fx / m * cae, -.9, .9), sy = corta(-fy / m * cae, -.9, .9);
    const d = this.dedo, gx = sx > 0 ? 1 : -1, gy = sy > 0 ? S : -S, ax = Math.abs(sx), ay = Math.abs(sy) * (1 - ax);
    for (let j = 1; j < f.ny - 1; j++) for (let i = 1; i < f.nx - 1; i++) {
      const k = j * S + i, q = den[k]; let a = film[k] * seca; if (a > .003) a += (film[k + gx] * seca - a) * ax * .5 + (film[k + gy] * seca - a) * ay * .5; film[k] = q > .7 ? L.pelicula ? 1 : 0 : a;
      if (L.espuma) { let e = encaje[k] * (1 - dt / 26); if (q > .5 && fr[k] > .5) e = Math.min(1, e + dt * 5); else if (q > .6) e *= 1 - dt * 6; encaje[k] = e; }
      if (frio) { const t = q > .5 ? 1 : .35; vaho[k] += (t - vaho[k]) * dt / 30; }
    }
    if (d.on && frio) { const R = d.r * 1.1; for (let j = Math.max(1, d.y - R | 0); j <= Math.min(f.ny - 2, d.y + R); j++) for (let i = Math.max(1, d.x - R | 0); i <= Math.min(f.nx - 2, d.x + R); i++) if (Math.hypot(i + .5 - d.x, j + .5 - d.y) < R) vaho[j * S + i] *= .55; }
    this.copiarPelis();
  }
  copiarPelis() {
    const f = this.f, p = this.peli, V = this.vel, S = f.S, h = f.h, { film, vaho, encaje, tension } = this, t = this.L?.temperatura;
    for (let k = 0, q = 0; k < f.N; k++, q += 4) { p[q] = film[k] * 255; p[q + 1] = vaho[k] * 255; p[q + 2] = encaje[k] * 255; p[q + 3] = t ? tension[k] * 255 : 0; }
    for (let j = 0; j < f.ny; j++) for (let i = 0; i < f.nx; i++) { const k = j * S + i, l = f.tipoC[k] === 1 ? .5 * h : 0; V[k * 2] = l * (f.u[k] + f.u[k + 1]); V[k * 2 + 1] = l * (f.v[k] + f.v[k + S]); }
  }
}
const S1 = (x, f) => Math.min(f.nx - 2, Math.max(1, x | 0));
