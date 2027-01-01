// Un trozo suelto: un palo en el espacio. Son dos puntos a distancia fija, más la forma que traía, que vuelve a recta si el material es elástico.
import { SUELO, MORDAZA } from './varilla.js';
const { hypot, max, min, exp, sign, random } = Math, G = 32;
export class Palo {
  constructor(v, a, b, empuje = .3) { const n = b - a + 1, r = v.mat.r; this.a = a; this.b = b; this.r = r; this.pin = null; this.recto = !v.mat.kCede; this.s = new Float64Array(n); this.o = new Float64Array(n);
    const ax = v.x[a], ay = v.y[a], dx = v.x[b] - ax, dy = v.y[b] - ay, L = max(1e-4, hypot(dx, dy)), ux = dx / L, uy = dy / L; this.L = L; this.Lf = this.recto ? max(1e-3, (b - a) * v.ds) : L;
    let mx = 0, my = 0, cx = 0, cy = 0, w = 0, I = 1e-9; for (let i = a; i <= b; i++) { const px = v.x[i] - ax, py = v.y[i] - ay; this.s[i - a] = (px * ux + py * uy) / L; this.o[i - a] = -px * uy + py * ux; mx += v.vx[i] / n; my += v.vy[i] / n; cx += v.x[i] / n; cy += v.y[i] / n; }
    for (let i = a; i <= b; i++) { const px = v.x[i] - cx, py = v.y[i] - cy; w += px * (v.vy[i] - my) - py * (v.vx[i] - mx); I += px * px + py * py; } w = max(-14, min(14, w / I * empuje)); const q = min(1, 4.5 / (hypot(mx, my) * empuje + 1e-6)) * empuje; mx *= q; my *= q;
    const z = .25 + random() * .5, gz = (random() - .5) * 2.4; this.p = [[ax, ay, 0], [v.x[b], v.y[b], 0]]; this.v = [[mx - w * (ay - cy), my + w * (ax - cx), z - gz * L], [mx - w * (v.y[b] - cy), my + w * (v.x[b] - cx), z + gz * L]]; this.quieto = 0; }
  // suena(fuerza) avisa de cada golpe con la mesa
  paso(t, suena) { const { p, v, r } = this, k = 4, h = t / k; if (this.recto) { const q = exp(-t * 16), n = this.o.length; for (let i = 0; i < n; i++) { this.o[i] *= q; this.s[i] += ((n > 1 ? i / (n - 1) : 0) - this.s[i]) * (1 - q); } this.L += (this.Lf - this.L) * (1 - q); }
    for (let j = 0; j < k; j++) { const a0 = [...p[0]], b0 = [...p[1]], q0 = [a0, b0];
      for (let e = 0; e < 2; e++) { v[e][1] -= G * h; for (let c = 0; c < 3; c++) { v[e][c] *= 1 - .25 * h; p[e][c] += v[e][c] * h; } }
      for (let z = 0; z < 3; z++) { const d = [0, 1, 2].map(c => p[1][c] - p[0][c]), q = hypot(...d) || 1e-6, f = (q - this.L) / q / 2; for (let c = 0; c < 3; c++) { p[0][c] += d[c] * f; p[1][c] -= d[c] * f; }
        if (this.pin) { const { s, x, y } = this.pin, w0 = 1 - s, w1 = s, ww = w0 * w0 + w1 * w1, m = [x, y, .12]; for (let c = 0; c < 3; c++) { const g = (m[c] - p[0][c] * w0 - p[1][c] * w1) / ww; p[0][c] += g * w0; p[1][c] += g * w1; } } }
      for (let e = 0; e < 2; e++) { const P = p[e], Q = q0[e]; let toca = 0; if (P[1] < SUELO + r) { P[1] = SUELO + r; toca = 1; } else if (!this.pin && P[1] < r && Math.abs(P[0]) < MORDAZA && Math.abs(P[2]) < .3) { if (Q[1] >= r - .03) { P[1] = r; toca = 1; } else P[2] = .3; }
        for (let c = 0; c < 3; c++) v[e][c] = (P[c] - Q[c]) / h; if (toca) { const w = this.cae?.[e] ?? 0; if (w < -.5) { suena?.(min(1, -w / 6)); v[e][1] = -w * .32; } v[e][0] *= .93; v[e][2] *= .93; } (this.cae ??= [0, 0])[e] = v[e][1]; } } }
  pon(X, Y, Z) { const { p, s, o, a } = this, t = [0, 1, 2].map(c => (p[1][c] - p[0][c]) / this.L), bx = -t[2] * t[0], by = -t[2] * t[1], bz = 1 - t[2] * t[2], q = hypot(bx, by, bz) || 1, nx = (by * t[2] - bz * t[1]) / q, ny = (bz * t[0] - bx * t[2]) / q, nz = (bx * t[1] - by * t[0]) / q;
    for (let i = 0; i < s.length; i++) { const u = s[i] * this.L; X[a + i] = p[0][0] + t[0] * u + nx * o[i]; Y[a + i] = p[0][1] + t[1] * u + ny * o[i]; Z[a + i] = p[0][2] + t[2] * u + nz * o[i]; } }
}
