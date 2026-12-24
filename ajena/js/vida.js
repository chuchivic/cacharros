// Lo que cada mano recuerda. La porcelana, cuánto se ha doblado cada articulación; las raíces, cuánto llevas quieto.
import { M3, clamp, suave, mas, menos, por, largo, unit, azar, hacia } from './util.js';
import { DED, PUL, G } from './esqueleto.js';
// Grietas: se abren al doblar, tanto más cuanto más; al soltar se van cerrando y donde la rotura fue grande queda una costura de oro
export class Grietas {
  constructor() { this.d = new Float32Array(21); this.o = new Float32Array(21); this.ant = null; this.J = new Float32Array(21); this.raja = 0; this.ac = 0; }
  // un golpe la agrieta entera
  sopla(f = 1) { for (let j = 1; j < 21; j++) this.d[j] = Math.max(this.d[j], f * (.78 + .35 * Math.random())); }
  paso(th, s, dt, viva) {
    const J = this.J, fl = i => Math.max(0, th[i]) / G; J[1] = Math.abs(th[PUL] / G) * 1.4; J[2] = fl(PUL + 3) * 1.4; J[3] = fl(PUL + 5) * 1.2; for (let f = 0; f < 4; f++) { const a = 5 + 4 * f, k = DED(f); J[a] = fl(k); J[a + 1] = fl(k + 2); J[a + 2] = fl(k + 3) * 1.35; J[a + 3] = 0; } if (!viva) { this.ant = null; return; }
    const A = this.ant; for (let j = 1; j < 21; j++) { const q = suave(14, 82, J[j]), v = A ? Math.min(60, Math.abs(J[j] - A[j])) : 0; let d = this.d[j]; if (q > d) d = hacia(d, q, dt, .10); else d = hacia(d, q * .8, dt, 2.6); d = clamp(d + v * q * .0012); if (d > this.d[j]) this.ac += d - this.d[j]; this.d[j] = d; if (d > .55) this.o[j] = Math.max(this.o[j], clamp((d - .45) * 1.9)); this.o[j] = hacia(this.o[j], 0, dt, 75); } this.ant = J.slice(); this.ac *= Math.exp(-dt * 1.5); if (this.ac > .55) { this.raja = clamp(this.ac / 2); this.ac = 0; }
  }
  hoja() { return null; }
  dato(i, p, A, k) { const h = p.hueso, d = this.d, o = this.o; let a = 0, b = 0, s = 0; if (h >= 1 && h <= 20) { a = d[h]; b = h % 4 === 0 ? 0 : d[h + 1] * (h % 4 === 3 && h < 4 ? 1 : 1); if (h === 3 || h > 4 && (h - 5) % 4 === 2) b = 0; s = Math.max(o[h], b ? o[h + 1] : 0); } else if (h === 0) { b = (d[5] + d[9] + d[13] + d[17]) / 4; a = 0; s = (o[5] + o[9] + o[13] + o[17]) / 4; } else if (h === 25) { a = b = d[1]; s = o[1]; } A[k] = a; A[k + 1] = b; A[k + 2] = s; }
}
// Brotes: con la mano quieta salen hojas, y luego flores, de la muñeca a las yemas. Al moverla se sueltan y caen cada una por su lado
const EMPIEZA = .5, LLENA = 6.5;
export class Brotes {
  constructor(piezas) { const r = azar(57); this.L = piezas.map(p => p.brote ? { g: 0, cae: null, t: p.brote.t * .55 + p.orden * .45 + (p.brote.flor ? .35 : 0), a: r(), b: r(), c: r() } : null); this.quieto = 0; this.vel = 0; this.ant = null; this.caidas = 0; }
  paso(th, s, dt, viva, abre) {
    const C = [0, 4, 8, 12, 16, 20].map(i => s.C[i]); let v = 0; if (this.ant && dt > 0) for (let i = 0; i < 6; i++) { const d = menos(C[i], this.ant[i]); v = Math.max(v, Math.hypot(d[0], d[1], d[2] * .35) / dt); } this.ant = C.map(c => [...c]); this.dt = dt; this.vel += (v - this.vel) * clamp(dt / .09); this.quieto = !viva ? 0 : this.vel < .34 ? this.quieto + dt : Math.max(0, this.quieto - dt * 2.5); this.viva = viva; this.caidas = 0; this.vuela = false;
    const suelta = viva ? clamp((this.vel - .9) / 3.2) * 9 * dt + (abre > .3 ? dt * 3 : 0) : 0; for (const h of this.L) { if (!h) continue; if (h.cae) { this.vuela = true; h.cae.t += dt; if (h.cae.t > 2.6) { h.cae = null; h.g = 0; } continue; } if (viva && this.quieto > EMPIEZA + h.t * LLENA) h.g = Math.min(1, h.g + dt / 1.5); if (h.g > .15 && suelta > 0 && Math.random() < suelta) h.pide = true; if (!viva) h.g = Math.max(0, h.g - dt * 2); }
  }
  // sopla: caen todas, con un golpe desde un punto
  sopla(f = 1) { for (const h of this.L) if (h && h.g > .1 && !h.cae && Math.random() < f) h.pide = true; }
  hoja(i, p, R, c, s) {
    const h = this.L[i], o = p.brote.o; if (h.pide && !h.cae) { h.pide = false; if (h.g > .1) { const w = mas(c, M3.v(R, o)); h.cae = { t: 0, p: w, v: h.p ? por(menos(w, h.p), .35 / Math.max(.008, this.dt)) : [0, 0, 0], R, w: unit([h.a - .5, h.b - .5, h.c - .5]), g: h.g }; const l = largo(h.cae.v); if (l > 2.4) h.cae.v = por(h.cae.v, 2.4 / l); this.caidas++; } } h.p = mas(c, M3.v(R, o));
    if (h.cae) { const f = h.cae, d = this.dt || 0; f.v = [hacia(f.v[0], .55 * Math.sin(f.t * 5 + h.a * 6), d, .35), hacia(f.v[1], -1.25 + .55 * Math.cos(f.t * 10 + h.a * 12), d, .30), hacia(f.v[2], .3 * Math.cos(f.t * 4 + h.b * 6), d, .4)]; f.p = mas(f.p, f.v, d); f.R = M3.por(M3.eje(f.w, d * (2.2 + 3 * h.b)), f.R); const e = f.g * (1 - suave(1.9, 2.55, f.t)); return { R: f.R.map(v => v * e), c: mas(f.p, M3.v(f.R, o), -e), e }; }
    const g = h.g, e = g <= 0 ? .0001 : g < 1 ? 1 - (1 - g) ** 2.2 * (1 + 1.2 * g) : 1, R2 = R.map(v => v * Math.max(.0001, e)); return { R: R2, c: mas(mas(c, M3.v(R, o)), M3.v(R2, o), -1), e };
  }
  dato(i, p, A, k) { const h = this.L[i]; A[k] = h ? h.a : 0; A[k + 1] = h ? h.g : 0; A[k + 2] = h?.cae ? 1 : 0; }
}
