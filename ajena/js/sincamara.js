// Sin cámara: la mano hace gestos por su cuenta y se puede girar con el dedo.
import { postura, orienta } from './posturas.js';
import { clamp, mix, suave } from './util.js';
import { PUL, DED, G as GR } from './esqueleto.js';
// el pulgar en cada yema: ángulos en que se tocan de verdad (pulgar ×5, nudillo, media, punta)
const TOCA = [[19, 9, -27, 12, 26, 34, 58, 32], [38, -3, -18, 9, 18, 30, 63, 39], [48, -4, -10, 23, 18, 22, 72, 45], [52, 2, -5, 47, 33, 19, 85, 51]], IDX = f => [PUL, PUL + 1, PUL + 2, PUL + 3, PUL + 5, DED(f), DED(f) + 2, DED(f) + 3];
//          segundos, dedos (pulgar…meñique), opone, abre, giro
const G = [[1.6, [.2, .14, .18, .24, .32], 0, .7, 0], [1.1, [0, 0, 0, 0, 0], 0, 1.7, 0], [.9, [.1, .1, .1, .1, .1], 0, .4, 0], [.5, [.3, .2, .4, .7, .95], 0, .4, 0], [.5, [.5, .55, .8, 1, 1], .4, .3, 0], [1.3, [.85, 1, 1, 1, 1], .5, 0, 8], [.45, [.8, .7, .95, 1, 1], .5, 0, 8], [.45, [.7, .1, .5, .9, 1], .5, .3, 0], [.7, [.7, 0, 1, 1, 1], .6, .3, -10], [.6, [.7, 0, 0, 1, 1], .7, .9, -10], [.6, [.7, 0, 0, 0, 1], .8, .9, -6], [.6, [.7, 0, 0, 0, 0], .9, .8, 0], [1, [0, 0, 0, 0, 0], 0, 1.5, 0], [1.4, [.45, .52, .16, .1, .08], 1, .6, 24, 0], [.75, [.4, .15, .56, .15, .1], 1.05, .5, 24, 1], [.75, [.45, .1, .2, .62, .2], 1.1, .5, 24, 2], [.95, [.5, .1, .12, .3, .72], 1.15, .5, 20, 3], [1.2, [.3, .42, .42, .42, .42], .2, 1.3, 0]], T = G.reduce((s, g) => s + g[0], 0);
const en = (t, f) => { t = ((t % T) + T) % T; let i = 0; while (t > G[i][0]) t -= G[i++][0]; const a = G[(i + G.length - 1) % G.length], b = G[i], u = suave(0, Math.min(.62, b[0] * .85), t); return f(a, b, u); };
export class SinCamara {
  constructor() { this.gx = 0; this.gy = 0; this.vx = 0; this.zoom = 1; this.t = 0; this.toca = 0; }
  arrastra(dx, dy) { this.gx += dx * .45; this.gy = clamp(this.gy + dy * .3, -55, 55); this.vx = dx * .45; this.toca = 1; }
  acerca(k) { this.zoom = clamp(this.zoom * k, .7, 3.2); }
  lee(dt, o) { this.t += dt; this.gx += this.toca ? 0 : this.vx; this.vx *= Math.exp(-dt * 3); const t = this.t, c = [0, 1, 2, 3, 4].map(f => clamp(en(t - f * .045, (a, b, u) => mix(a[1][f], b[1][f], u)) + .018 * Math.sin(t * 1.3 + f * 1.7))), q = postura(c, { opone: en(t, (a, b, u) => mix(a[2], b[2], u)), abre: en(t, (a, b, u) => mix(a[3], b[3], u)) }), g = en(t, (a, b, u) => mix(a[4], b[4], u)); this.dedo = -1; const T4 = [0, 1, 2, 3].map(f => en(t, (a, b, u) => (a[5] === f ? 1 - u : 0) + (b[5] === f ? u : 0))); T4.forEach((k, f) => { if (k > 0) { IDX(f).forEach((i, n) => { q.th[i] = mix(q.th[i], TOCA[f][n] * GR, k); }); if (k > .93) this.dedo = f; } });
    return orienta(q, o.gui + this.gx + g + 9 * Math.sin(t * .37), -6 + this.gy + 4 * Math.sin(t * .29), 3 * Math.sin(t * .23), o.centro, o.z / this.zoom); }
}
// Un taller a oscuras: lo que hay detrás y lo que se refleja en el latón
export function taller(W, H) {
  const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'), m = Math.max(W, H), L = g.createLinearGradient(0, 0, W * .8, H); L.addColorStop(0, '#2b3335'); L.addColorStop(.45, '#171b1c'); L.addColorStop(1, '#0a0b0b'); g.fillStyle = L; g.fillRect(0, 0, W, H); const luz = (x, y, r, col) => { const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, col); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(0, 0, W, H); };
  luz(W * .06, H * .1, m * .6, 'rgba(176,196,204,.55)'); luz(W * .02, H * .05, m * .24, 'rgba(236,244,246,.75)'); luz(W * .95, H * .75, m * .42, 'rgba(140,84,40,.30)'); let s = 5; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 26; i++) luz(W * (.5 + r() * .55), H * (.35 + r() * .5), m * (.008 + r() * .028), `rgba(${210 + r() * 40 | 0},${140 + r() * 50 | 0},${70 + r() * 40 | 0},${.06 + r() * .14})`);
  const y = H * .86, M = g.createLinearGradient(0, y, 0, H); M.addColorStop(0, 'rgba(58,40,26,0)'); M.addColorStop(.3, 'rgba(46,32,22,.7)'); M.addColorStop(1, 'rgba(16,11,8,.95)'); g.fillStyle = M; g.fillRect(0, y, W, H - y); return c;
}
