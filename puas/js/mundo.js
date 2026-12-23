// El mundo de Púas: escenas, imanes, gotas al vuelo, coreografía y música.
// Convierte imanes en campo sobre el líquido y hace avanzar el fluido. Sin DOM.
import { Fluido, NC } from './fluido.js';
import { coreografia } from './coreografia.js';

export const L = 110, C0 = L / 2;                 // lado del dominio, en longitudes capilares (≈1,6 mm)
export const BC = Math.sqrt(2 * (1 + 1 / 6));     // campo crítico teórico para χ = 5
export const RITMO = 26;                          // unidades de tiempo por segundo (≈3 veces más lento que el real)
export const PLATO = { r: 43, borde: 3.2, fuera: -1.2 };
export const COL = { v0: 34, alto: 66, estrecha: .5, paso: 14 };
export const BOT = { x0: 23, x1: 87, y0: 10, y1: 98 };
const PEND = .1, MS = 2.3, KW = 1.2, CC = NC + 3, CD = L / NC;
const suave = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
const mez = (a, b, t) => a + (b - a) * t;

// cada tipo es un puñado de polos [dx, dy, carga, profundidad, corrección]
const TIPOS = {
  punta: () => [[0, 0, 1, 21]],
  barra: m => { const c = Math.cos(m.ang) * 18, s = Math.sin(m.ang) * 18; return [[c, s, 1, 16], [-c, -s, -1, 16]]; },
  anillo: () => ANILLO,
  electro: () => [[0, 0, 1.12, 30]],
  aguja: () => [[0, 0, 1, 13]],
};
const ANILLO = Array.from({ length: 14 }, (_, i) => { const a = i / 14 * 2 * Math.PI; return [Math.cos(a) * 20, Math.sin(a) * 20, .27, 11.5]; });

export class Mundo {
  constructor(modulo, n = 256) {
    this.f = new Fluido(modulo, n, L);
    this.fuerza = .55; this.t = 0; this.sinTocar = 99; this.tCoreo = 0; this.mezcla = 1;
    this.imanes = new Map(); this.auto = []; this.Bu = 0; this.gotas = []; this.sig = 1;
    this.mus = { on: 0, g: 0, m: 0, a: 0 }; this.musB = 0;
    this.nac = []; this.previos = new Float32Array(0); this.nPicos = 0; this.energia = 0;
    this.T = new Float32Array(NC * NC * 2); this.bt = new Float32Array(CC * CC * 2);
    this.ondas = null; this.temblor = .03; this.bulle = 5; this.rng = 7;
    this.cc = { s0: .7, s1: 1.2, an: 4, b0: .8, w: 1.5, wr: 2, il: .12, up: .19 };
    this.escena('plato');
  }
  rnd() { this.rng = (this.rng * 1664525 + 1013904223) >>> 0; return this.rng / 4294967296; }

  escena(id) {
    const f = this.f; this.esc = id; this.gotas = []; this.imanes.clear(); this.auto = []; this.t = 0; this.tCoreo = 0; this.duo = null;
    for (const a of ['ux', 'uy', 'fz', 'h', 'b', 'W', 'P', 'il']) f[a].fill(0);
    f.ajustar({ g: 1, S: 1.3, gam0: .25, gam1: 1.1, noise: .0005, w0: .6 });
    const pared = (x, y) => { const e = Math.min(x, y, L - x, L - y); return e < 1 ? 40 : 0; };
    if (id === 'columna') {
      f.ajustar({ w0: 1, gam1: .8 });
      f.celdas((i, x, y) => {
        const v = y - COL.v0;
        f.b[i] = (v > 0 ? PEND * v : 0) + (y < 2.6 ? 40 * (2.6 - y) : 0) + (y > L - 2.5 ? 40 : 0);
        f.h[i] = 3.6 * suave(2.6, 4, y) * (1 - suave(COL.v0 - 1, COL.v0 + 1.5, y));
      });
    } else if (id === 'botella') {
      f.ajustar({ g: .9, S: 1.5, gam0: .5, gam1: .8, w0: 1 });
      f.celdas((i, x, y) => {
        const dx = Math.max(BOT.x0 - x, x - BOT.x1), dy = Math.max(BOT.y0 - y, y - BOT.y1);
        const r = 4, qx = Math.max(dx + r, 0), qy = Math.max(dy + r, 0), d = Math.hypot(qx, qy) + Math.min(Math.max(dx, dy) + r, 0) - r;
        f.b[i] = .075 * (y - BOT.y0) + (d > -1.2 ? Math.min(60, (d + 1.2) * 14) : 0);
        const q = Math.hypot(x - C0, y - 30) / 17; f.h[i] = q < 1 ? 5 * Math.sqrt(1 - q * q) : 0;
      });
    } else {
      f.celdas((i, x, y) => {
        const r = Math.hypot(x - C0, y - C0), e = (r - PLATO.r - 1.2) / 1.5;
        f.b[i] = PLATO.borde * Math.exp(-e * e) + PLATO.fuera * suave(PLATO.r + 1, PLATO.r + 4, r) + pared(x, y);
        if (id === 'duo') { const q = Math.min(Math.hypot(x - C0 + 21, y - C0) / 17, Math.hypot(x - C0 - 21, y - C0) / 17); f.h[i] = 3.1 * suave(1.02, .9, q); }
        else f.h[i] = 2.5 * suave(32, 30, r + .6 * Math.sin(3 * Math.atan2(y - C0, x - C0)));
      });
    }
    f.w.refrescar(); this.v0 = f.w.volumen(); this.previos = new Float32Array(0);
    if (id === 'duo') this.duo = { a: [{ x: C0 - 21, y: C0, vx: 0, vy: 0, pol: 1 }, { x: C0 + 21, y: C0, vx: 0, vy: 0, pol: -1 }], fase: 'lejos', t: 0 };
  }
  volumen() { let v = this.f.w.volumen(); for (const g of this.gotas) v += g.vol; return v; }

  // ——— dedos ———
  dedo(id, x, y, tipo, pol, fijo) {
    this.sinTocar = 0;
    let m = this.imanes.get(id);
    if (!m) { m = { x, y, vx: 0, vy: 0, amp: 0, tipo, pol, ang: 0, viva: true, edad: 0 }; this.imanes.set(id, m); }
    m.tx = x; m.ty = y; m.tipo = tipo; m.pol = pol; m.viva = true; if (fijo !== undefined) m.fijo = fijo;
    return m;
  }
  soltar(id) { const m = this.imanes.get(id); if (m && !m.fijo) m.viva = false; }

  _imanes(ds) {
    const v = [...this.imanes.values()];
    for (const [id, m] of this.imanes) {
      m.edad += ds;
      m.amp += ((m.viva ? 1 : 0) - m.amp) * (1 - Math.exp(-ds * (m.viva ? 9 : 5)));
      if (!m.viva && m.amp < .02) { this.imanes.delete(id); continue; }
      // muelle hacia el dedo + fuerza entre imanes: polos iguales se repelen, distintos se atraen
      let ax = (m.tx - m.x) * 420 - m.vx * 34, ay = (m.ty - m.y) * 420 - m.vy * 34;
      for (const o of v) if (o !== m) {
        const dx = m.x - o.x, dy = m.y - o.y, r2 = dx * dx + dy * dy + 14, k = 52000 * m.pol * o.pol * m.amp * o.amp * this.fuerza / (r2 * Math.sqrt(r2));
        ax += dx * k; ay += dy * k;
      }
      m.vx += ax * ds; m.vy += ay * ds; m.x += m.vx * ds; m.y += m.vy * ds;
      const vv = Math.hypot(m.vx, m.vy); if (vv > 6) { let a = Math.atan2(m.vy, m.vx) - m.ang; a -= Math.PI * Math.round(a / Math.PI); m.ang += a * Math.min(1, ds * 4); }
    }
  }
  _duo(ds) {
    // dos imanes con vida propia bajo el plato: se acechan, se lanzan, se funden y se rechazan
    const d = this.duo, [A, B] = d.a; d.t += ds;
    const dx = B.x - A.x, dy = B.y - A.y, r = Math.hypot(dx, dy) || 1, nx = dx / r, ny = dy / r;
    let obj, giro;
    if (d.fase === 'lejos') { obj = 44 - 7 * suave(1, 6, d.t) - 2 * Math.sin(d.t * 2.2) * suave(1.5, 4, d.t); giro = .2; if (d.t > 7.5) { d.fase = 'busca'; d.t = 0; } }
    else if (d.fase === 'busca') { obj = 37 - 28 * suave(0, 1.8, d.t); giro = .7; if (d.t > 2.4) { d.fase = 'juntos'; d.t = 0; } }
    else if (d.fase === 'juntos') { obj = 10 + 3 * Math.sin(d.t * 3.1); giro = 1.1; if (d.t > 5.5) { d.fase = 'rompe'; d.t = 0; } }
    else { obj = 10 + 34 * suave(0, 2.4, d.t); giro = .4; if (d.t > 3.6) { d.fase = 'lejos'; d.t = 0; } }
    // al fundirse uno cambia de polo; al romper se repelen con el mismo signo
    const pol = d.fase === 'rompe' || (d.fase === 'juntos' && d.t > 4.6) ? 1 : -1;
    B.pol += (pol - B.pol) * (1 - Math.exp(-ds * 5));
    const mx = (A.x + B.x) / 2 - C0, my = (A.y + B.y) / 2 - C0;
    for (const [m, s] of [[A, -1], [B, 1]]) {
      const e = (obj - r) * .5 * s; let ax = nx * e * 26 - m.vx * 7 - mx * 9, ay = ny * e * 26 - m.vy * 7 - my * 9;
      ax += -ny * s * giro * r * 3.2; ay += nx * s * giro * r * 3.2;
      // si un dedo anda cerca, tira de ellos
      for (const q of this.imanes.values()) { const ex = q.x - m.x, ey = q.y - m.y, l2 = ex * ex + ey * ey; if (l2 < 900) { const k = 110 * q.amp * Math.exp(-l2 / 320); ax += ex * k; ay += ey * k; } }
      m.vx += ax * ds; m.vy += ay * ds; m.x += m.vx * ds; m.y += m.vy * ds;
    }
  }

  // ——— campo ———
  _campo(ds) {
    const S = this.fuerza, polos = [];
    const mete = (x, y, tipo, pol, amp, ang = 0, prof = 1) => {
      if (tipo === 'electro') { const w = .5 + .5 * Math.sin(this.t * 2 * Math.PI * 1.15), p = w * w * (3 - 2 * w); amp *= .3 + .95 * p; }
      for (const [dx, dy, q, d] of TIPOS[tipo]({ ang })) polos.push(x + dx, y + dy, q * pol * amp, d * prof);
    };
    const F = (this.kF ?? 3.2) * BC;  // campo en la superficie, justo sobre el imán, con la fuerza al máximo
    for (const m of this.imanes.values()) {
      // dos polos opuestos juntos se anulan: el imán se arrima al líquido para que cada uno conserve sus púas
      let pr = 1; for (const o of this.imanes.values()) if (o !== m && o.pol * m.pol < 0) pr = Math.min(pr, 1 - o.amp * (1 - Math.max(.74, Math.min(1, Math.hypot(o.x - m.x, o.y - m.y) / 36))));
      if (m.tipo === 'anillo') pr = 1; mete(m.x, m.y, m.tipo, m.pol, m.amp * S * F / pr, m.ang, pr);   // más cerca, más campo
    }
    if (this.duo) for (const m of this.duo.a) mete(m.x, m.y, 'punta', m.pol, .6 * mez(.8, 1.4, S) * F);
    let Bu = this.Bu;
    const cm = this.mezcla;
    if (cm > .003) for (const m of this.auto) mete(m.x, m.y, m.tipo, m.pol || 1, m.f * F * cm, m.ang || 0, m.prof || 1);
    Bu *= cm;
    // graves: bobina bajo todo el plato. Ataque inmediato, caída viva
    const mu = this.mus;
    if (mu.on) {
      const obj = mu.g; this.musB += (obj - this.musB) * (obj > this.musB ? 1 - Math.exp(-ds * 60) : 1 - Math.exp(-ds * 11));
      Bu = Math.hypot(Bu, BC * (.62 + .95 * this.musB));
      polos.push(C0, C0, (.25 + 1.0 * this.musB) * BC, 13);
    } else this.musB = 0;
    const { cW, cP, cI } = this.f, bt = this.bt, np = polos.length, col = this.esc === 'columna';
    const nucleo = col ? this._nucleo() : null;
    for (let j = 0, o = 0; j < CC; j++) for (let i = 0; i < CC; i++, o++) {
      const x = (i - 1) * CD, y = (j - 1) * CD;
      let bx = 0, by = 0, bz = Bu, gx = 0, gy = 0, gz = 0;
      for (let k = 0; k < np; k += 4) {
        let ex = x - polos[k]; const ey = y - polos[k + 1], d = polos[k + 3];
        if (col) ex -= L * Math.round(ex / L);
        const r2 = ex * ex + ey * ey + d * d, ir2 = 1 / r2, q = polos[k + 2] * d * d * ir2 * Math.sqrt(ir2), s = -3 * d * ir2 * q;
        bx += q * ex; by += q * ey; bz += q * d; gx += s * ex; gy += s * ey; gz += q + s * d;
      }
      let extraW = 0, extraI = 0;
      if (nucleo) { const c = nucleo(x, y); bz = Math.hypot(bz, c[0]) * (bz < 0 ? -1 : 1); extraW = c[1]; extraI = c[2]; }
      const B2 = bx * bx + by * by + bz * bz + 1e-9, M2 = (this.MS ?? MS) ** 2, sat = 1 / (1 + B2 / M2);
      cW[o] = (this.kW ?? KW) * M2 * (Math.sqrt(1 + B2 / M2) - 1) * 2 + extraW;
      cP[o] = .5 * bz * bz * sat;
      const il = -(bx * gx + by * gy + bz * gz) / B2 * (this.kil ?? 1) + extraI; cI[o] = il > 1 ? 1 : il < -.25 ? -.25 : il;
      const w = bz / B2 * (B2 / (B2 + .6)); bt[o * 2] = bx * w; bt[o * 2 + 1] = by * w;
    }
    this.f.w.campo();
  }
  // Columna: núcleo de hierro con una arista en espiral que concentra el campo
  _nucleo() {
    const f = mez(this.fuerza, this.nucleoAuto ?? this.fuerza, this.mezcla), t = this.t, mb = this.mus.on ? this.musB : 0, c = this.cc;
    const alto = COL.alto * suave(.05, .9, f + .3 * mb) * 1.1, S = BC * (c.s0 + c.s1 * f + .5 * mb);
    return (x, y) => {
      const v = y - COL.v0; if (v < -12) return [0, 0, 0];
      let e = (v - 3) - x / L * COL.paso; e -= COL.paso * Math.round(e / COL.paso);     // distancia a la arista
      const ar = Math.exp(-e * e / (c.an * c.an)), vivo = 1 - suave(alto - 3, alto + 3, v), base = suave(-12, 1, v);
      const lat = 1 + .1 * Math.sin(v * .3 - t * 2.6 + x / L * 6.283);                   // una onda que sube por la espiral
      const s = S * lat * vivo * base;
      // la energía compensa el peso hasta la altura que permite la fuerza: por eso trepa
      return [s * (c.b0 + (1 - c.b0) * ar), vivo * base * ((PEND + c.up * f) * Math.max(0, v) + c.w * f + c.wr * ar * f), c.il * base];
    };
  }
  // Presiones que no vienen de los imanes: un temblor de fondo muy leve, siempre vivo (rompe
  // simetrías y deja que las púas se recoloquen), y los agudos, ondas cortas a su frecuencia propia.
  _presion() {
    const z = this.f.fz, a = this.mus.on ? this.mus.a : 0, q = this.temblor * (.2 + .8 * Math.min(1, this.agita || 0));
    if (!this.ondas) {
      const nueva = (lam, num, p0) => {
        const A = new Float32Array(z.length);
        for (let k = 0; k < num; k++) { const g = (k + this.rnd() * .7) / num * Math.PI * 2, n = L / (lam * (.8 + .4 * this.rnd())), kx = Math.round(Math.cos(g) * n) * 6.28318 / L, ky = Math.round(Math.sin(g) * n) * 6.28318 / L, p = p0 + this.rnd() * 6.28; this.f.celdas((i, x, y) => { A[i] += Math.cos(kx * x + ky * y + p); }); }
        const e = Math.sqrt(2 / num); for (let i = 0; i < A.length; i++) A[i] *= e; return A;
      };
      this.ondas = [nueva(5.2, 9, 0), nueva(5.6, 9, 1), nueva(5, 9, 2), nueva(3.4, 5, 3), nueva(3.4, 5, 4)];
    }
    const [A, B, C, D, E] = this.ondas, t = this.t, w = t * 2 * Math.PI * 8.5;
    const c1 = q * Math.sin(t * 1.9), c2 = q * Math.sin(t * 2.7 + 1), c3 = q * Math.sin(t * 1.3 + 2), d = Math.cos(w) * a * 6, e = Math.sin(w) * a * 6;
    // justo pasado el umbral la agitación crece: rompe las crestas y anillos en púas sueltas, y lo llano sigue liso
    const P = this.f.P, ip = 2 / (BC * BC), ex = this.bulle;
    for (let i = 0; i < z.length; i++) { const u = P[i] * ip - .8, r = 1 + (u > 0 && u < 2 ? ex * (u < .6 ? u * 1.6667 : (2 - u) * .7143) : 0); z[i] = (A[i] * c1 + B[i] * c2 + C[i] * c3) * r; }
    if (a > .01) for (let i = 0; i < z.length; i++) z[i] += D[i] * d + E[i] * e;
  }

  // ——— gotas que saltan ———
  _gotas(ds, picos) {
    const f = this.f, top = Math.max(0, (this.fuerza - .84) / .16), plano = this.esc === 'plato' || this.esc === 'duo';
    if (plano && top > 0 && this.gotas.length < 60) for (const m of this.imanes.values()) {
      if (m.amp < .5) continue;
      const cerca = []; for (let k = 0; k < picos; k++) { const x = f.pk[k * 4], y = f.pk[k * 4 + 1], v = f.pk[k * 4 + 2]; if (Math.hypot(x - m.x, y - m.y) < 13 && v > 5) cerca.push(k); }
      if (!cerca.length || this.rnd() > ds * (2 + 16 * top)) continue;
      const k = cerca[Math.floor(this.rnd() * cerca.length)], x = f.pk[k * 4], y = f.pk[k * 4 + 1], z = f.pk[k * 4 + 2];
      const vol = f.w.quitar(x, y, 1.5 + this.rnd() * .9, .8); if (vol < .8) continue;
      const a = Math.atan2(y - m.y, x - m.x) + (this.rnd() - .5) * 1.4, vh = 6 + this.rnd() * 17 * (.5 + top);
      this.gotas.push({ id: this.sig++, x, y, z: z + 1, vx: Math.cos(a) * vh, vy: Math.sin(a) * vh, vz: 26 + this.rnd() * 24 * (.4 + top), vol });
      this.saltos = (this.saltos || 0) + 1;
    }
    for (let i = this.gotas.length - 1; i >= 0; i--) {
      const g = this.gotas[i]; g.vz -= 78 * ds; g.x += g.vx * ds; g.y += g.vy * ds; g.z += g.vz * ds;
      const lim = 3.2; if (g.x < lim || g.x > L - lim) { g.vx *= -.4; g.x = Math.min(L - lim, Math.max(lim, g.x)); } if (g.y < lim || g.y > L - lim) { g.vy *= -.4; g.y = Math.min(L - lim, Math.max(lim, g.y)); }
      const c = f.i(Math.floor(g.x / f.dx), Math.floor(g.y / f.dx));
      if (g.vz < 0 && g.z < f.h[c] + Math.max(0, f.b[c]) + .4) { f.w.poner(g.x, g.y, Math.cbrt(g.vol) * .85 + .4, g.vol, g.vx * .015, g.vy * .015); this.gotas.splice(i, 1); this.golpes = (this.golpes || 0) + 1; }
    }
  }
  _nacimientos(np) {
    // empareja las púas de ahora con las de antes: las que no tenían a nadie cerca acaban de nacer
    const f = this.f, ant = this.previos, act = new Float32Array(np * 2), cel = new Map(), R = 1.7, K = 40;
    for (let i = 0; i < ant.length; i += 2) { const k = Math.floor(ant[i] / R) * K + Math.floor(ant[i + 1] / R); const l = cel.get(k); l ? l.push(i) : cel.set(k, [i]); }
    this.nac.length = 0;
    for (let i = 0; i < np; i++) {
      const x = f.pk[i * 4], y = f.pk[i * 4 + 1]; act[i * 2] = x; act[i * 2 + 1] = y; let ok = false;
      const cx = Math.floor(x / R), cy = Math.floor(y / R);
      for (let a = -1; a < 2 && !ok; a++) for (let b = -1; b < 2 && !ok; b++) { const l = cel.get((cx + a) * K + cy + b); if (l) for (const j of l) if ((ant[j] - x) ** 2 + (ant[j + 1] - y) ** 2 < R * R) { ok = true; break; } }
      if (!ok) this.nac.push(x / L, y / L, f.pk[i * 4 + 2]);
    }
    this.previos = act; this.nPicos = np;
  }

  // Avanza `ds` segundos en `pasos` pasos de fluido
  avanza(ds, pasos) {
    this.t += ds; this.sinTocar += ds;
    const activo = this.imanes.size > 0 || this.sinTocar < 9 || this.mus.on;
    this.mezcla += ((activo ? 0 : 1) - this.mezcla) * (1 - Math.exp(-ds * (activo ? 3.5 : .8)));
    if (!activo) { if (this.mezcla < .05) this.tCoreo = 0; this.tCoreo += ds; }
    coreografia(this, this.tCoreo);
    this._imanes(ds); if (this.duo) this._duo(ds);
    this._campo(ds); this._presion();
    const w = this.f.w; let u = 0;
    for (let i = 0; i < pasos; i++) { w.paso(ds * RITMO / pasos); u = Math.max(u, w.maxu()); }
    this.energia = u; this.agita = Math.min(1, (this.nPicos || 0) / 8);
    const np = w.picos(1.2, .55); this._gotas(ds, np); this._nacimientos(np);
    w.monticulo(5);
    const { cGx, cGy } = this.f, bt = this.bt, T = this.T;
    for (let j = 0, o = 0; j < NC; j++) for (let i = 0; i < NC; i++, o++) {
      const a = (j + 1) * CC + i + 1, m = (bt[a * 2] + bt[a * 2 + 2] + bt[(a + CC) * 2] + bt[(a + CC) * 2 + 2]) * .25, k = (bt[a * 2 + 1] + bt[a * 2 + 3] + bt[(a + CC) * 2 + 1] + bt[(a + CC) * 2 + 3]) * .25;
      let tx = m * .8 - cGx[o] * .8, ty = k * .8 - cGy[o] * .8; const l = Math.hypot(tx, ty), q = 1 / Math.sqrt(1 + l * l * .7);
      T[o * 2] = tx * q; T[o * 2 + 1] = ty * q;
    }
  }
}
