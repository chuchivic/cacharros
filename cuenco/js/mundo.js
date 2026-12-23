// Une la mano con el agua: pasa las cápsulas al mundo (gravedad hacia abajo), calcula sus velocidades,
// centra la rejilla y mueve el chorro. Nada de lo que haga el seguimiento puede dar a la mano más de VMAX.
import { NCAP } from './mano.js';
import { MAXPASOS, G } from './fluido.js';
import { clamp } from './util.js';
const VMAX = 260, SALTO = 8;      // cm/s; cm en un fotograma

export class Mundo {
  constructor(fl) { this.fl = fl; this.R = [[1, 0, 0], [0, 1, 0], [0, 0, 1]]; this.ant = [null, null]; this.c = null; this.o = [0, 0, 0]; this.sx = null; this.resto = 0; this.caudal = 0; this.rad = .62; this.v0 = 55; this.alto = 15; this.deuda = 0; this.gota = 0; this.lim = { ymin: -40, ymax: 40, ancho: 45 }; this.vmano = 0; this.saltos = 0; }
  cambia(fl) { this.fl = fl; this.ant = [null, null]; }
  // manos: [{id, caps (cm, cámara), grupo, c (cámara)}]. dtReal: segundos desde el fotograma anterior. Devuelve cuántos subpasos hay que codificar.
  prepara(manos, dtReal, maxPasos = MAXPASOS) {
    const { fl, R } = this, dt = fl.dt; this.resto += dtReal; let n = Math.floor(this.resto / dt); if (n > maxPasos) { n = maxPasos; this.resto = 0; } else this.resto -= n * dt; if (!n) return 0;
    const giro = (C, i) => [R[0][0] * C[i] + R[0][1] * C[i + 1] + R[0][2] * C[i + 2], R[1][0] * C[i] + R[1][1] * C[i + 1] + R[1][2] * C[i + 2], R[2][0] * C[i] + R[2][1] * C[i + 1] + R[2][2] * C[i + 2]];
    // cápsulas en el mundo; si la mano ha saltado, reaparece quieta en su sitio nuevo en vez de barrer el agua
    const act = [], desde = []; this.vmano = 0;
    for (let m = 0; m < 2; m++) {
      const M = manos.find(q => q.id === m); if (!M) { this.ant[m] = null; continue; }
      const W = new Float32Array(NCAP * 8); let mx = 0; for (let i = 0; i < NCAP * 8; i += 4) { const p = giro(M.caps, i); W[i] = p[0]; W[i + 1] = p[1]; W[i + 2] = p[2]; W[i + 3] = M.caps[i + 3]; }
      let A = this.ant[m]; if (A) { for (let i = 0; i < 15 * 8; i += 4) mx = Math.max(mx, Math.hypot(W[i] - A[i], W[i + 1] - A[i + 1], W[i + 2] - A[i + 2])); if (mx > SALTO) { A = null; this.saltos++; } }
      if (!A) A = W; const k = Math.min(1, VMAX * n * dt / (mx || 1)), F = k < 1 && A !== W ? W.map((v, i) => A[i] + (v - A[i]) * k) : W; this.vmano = Math.max(this.vmano, Math.min(mx, VMAX * n * dt) / (n * dt)); if (A === W) this.vmano = 0;
      act.push({ caps: F, grupo: M.grupo, id: m, cc: giro(M.c, 0), pc: giro(M.p || M.c, 0) }); desde.push(A); this.ant[m] = F;
    }
    // centro: la media de las manos si están juntas; si no, la primera
    if (act.length) { let c = act[0].cc, b = act[0].pc; if (act.length > 1 && Math.hypot(...act[1].cc.map((v, i) => v - c[i])) < 17) { c = c.map((v, i) => (v + act[1].cc[i]) / 2); b = b.map((v, i) => (v + act[1].pc[i]) / 2); } c = [c[0], c[1] + 1.2, c[2]]; this.meta = c; this.blanco = b; if (!this.c) { this.c = [...c]; this.sx = [b[0], b[2]]; } }
    if (!this.c) return n = 0;
    const L = fl.g.map(v => v * fl.h), T = n * dt; this.yMano = this.meta[1] - 5;
    const kc = 1 - Math.exp(-dt * 14), ks = 1 - Math.exp(-dt * 3.2);
    for (let i = 0; i < n; i++) {
      const o = this.c.map((v, j) => v - L[j] / 2), d = this.meta.map((v, j) => (v - this.c[j]) * kc); this.c = this.c.map((v, j) => v + d[j]); this.o = this.c.map((v, j) => v - L[j] / 2);
      this.sx[0] += (this.blanco[0] - this.sx[0]) * ks; this.sx[1] += (this.blanco[2] - this.sx[1]) * ks;
      const f = (i + 1) / n, ms = act.map((M, j) => { const A = desde[j], caps = new Float32Array(NCAP * 8), vel = new Float32Array(NCAP * 8); for (let q = 0; q < NCAP * 8; q++) { const D = M.caps[q] - A[q]; caps[q] = A[q] + D * f; vel[q] = D / T; } return { caps, vel, grupo: M.grupo }; });
      const op = { o, despl: d, manos: ms, ...this.lim, ymin: this.meta[1] + this.lim.ymin, ymax: this.meta[1] + this.lim.ymax, yMano: this.yMano, src: [this.sx[0], this.meta[1] + this.alto, this.sx[1]] };
      if (this.gota > 0) { op.nacen = Math.round(this.gota / fl.mlParte); op.tipo = 3; op.rad = Math.cbrt(this.gota * .75 / Math.PI); op.vsrc = [0, -20, 0]; op.src[1] = this.meta[1] + 8; this.gota = 0; }
      else if (this.caudal > 0) { this.deuda += this.caudal * dt / fl.mlParte; op.nacen = Math.floor(this.deuda); this.deuda -= op.nacen; op.vsrc = [0, -this.v0, 0]; op.rad = Math.sqrt(this.caudal / this.v0 / Math.PI); }
      fl.paso(i, op);
    }
    return n;
  }
}
