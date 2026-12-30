// Lo que sale al reventar: cáscaras, pulpa, gotas y manchas. Tampoco sabe nada de la pantalla.
import { G, MESA, YUNQUE, PLANCHA } from './fisica.js'; import { SANDIA, esfera } from './cosas.js';
export const PARED = -2.55, GROSOR = .16, MANCHAS = 260;
const { random, hypot, min, max, abs, PI, sign } = Math, az = (a, b) => a + random() * (b - a);

export class Trozos {
  constructor() { this.p = []; this.gotas = []; this.manchas = []; this.sucesos = []; this.im = 0; }
  // Parte la sandía tal como está de chafada: la cáscara en pedazos y, dentro, pulpa
  parte(c, reposo) {
    const { x, tri, n } = c, K = 24, S = Array.from({ length: K }, () => { const i = random() * n | 0; return [reposo[i * 3], reposo[i * 3 + 1], reposo[i * 3 + 2]]; }), de = new Int8Array(tri.length / 3), C = c.c; this.p = [];
    for (let t = 0; t < de.length; t++) { const m = [0, 1, 2].map(k => (reposo[tri[t * 3] * 3 + k] + reposo[tri[t * 3 + 1] * 3 + k] + reposo[tri[t * 3 + 2] * 3 + k]) / 3); let b = 1e9; S.forEach((s, i) => { const d = hypot(m[0] - s[0], m[1] - s[1], m[2] - s[2]); if (d < b) { b = d; de[t] = i; } }); }
    for (let k = 0; k < K; k++) {
      const T = []; for (let t = 0; t < de.length; t++) if (de[t] == k) T.push(t); if (!T.length) continue; const usa = new Map, o = [0, 0, 0], pos = [], rep = [], idx = [];
      for (const t of T) for (let j = 0; j < 3; j++) { const v = tri[t * 3 + j]; if (!usa.has(v)) { usa.set(v, usa.size); for (let q = 0; q < 3; q++) o[q] += x[v * 3 + q]; } } for (let q = 0; q < 3; q++) o[q] /= usa.size;
      const N = usa.size, hondo = az(.8, 1.5) * GROSOR; let r = 0; for (const f of [1, 0]) for (const v of usa.keys()) { const h = f ? 0 : hondo * az(.7, 1.3), d = [x[v * 3] - C[0], x[v * 3 + 1] - C[1], x[v * 3 + 2] - C[2]], l = hypot(...d) || 1; for (let q = 0; q < 3; q++) { pos.push(x[v * 3 + q] - o[q] - d[q] / l * h); rep.push((reposo[v * 3 + q] - (q == 1 ? SANDIA[1] : 0)) * (f ? 1 : .8) + (q == 1 ? SANDIA[1] : 0)); } r = max(r, hypot(pos.at(-1), pos.at(-2), pos.at(-3))); }
      const B = new Map; for (const t of T) { const [a, b, d] = [0, 1, 2].map(j => usa.get(tri[t * 3 + j])); idx.push(a, b, d, a + N, d + N, b + N); for (const [e, f] of [[a, b], [b, d], [d, a]]) { const y = f * 4096 + e; if (B.has(y)) B.delete(y); else B.set(e * 4096 + f, [e, f]); } } for (const [e, f] of B.values()) idx.push(e, e + N, f, f, e + N, f + N);
      const d = [o[0] - C[0], o[1] - C[1], o[2] - C[2]], l = hypot(...d) || 1; this.p.push(this.pieza({ cascara: true, x: o[0], y: o[1], z: o[2], e: hondo * .8, r: min(.32, r * .55), n: d.map(a => a / l), geo: { pos, rep, idx } }, d[0] / l, d[1] / l, d[2] / l, az(4, 9.5)));
    }
    for (let i = 0; i < 40; i++) { // la pulpa
      const g = i < 9, r = g ? az(.24, .34) : az(.09, .19), a = random() * 2 * PI, k = Math.sqrt(random()) * .75, X = C[0] + Math.cos(a) * k * SANDIA[0], Z = C[2] + Math.sin(a) * k * SANDIA[2], Y = C[1] + az(-.4, .4) * c.alto(), E = esfera(g ? 2 : 1), f = [az(2, 5), az(2, 5), az(2, 5)], pos = E.P.flatMap(p => { const b = r * (1 + .22 * Math.sin(p[0] * f[0] * 2 + i) + .18 * Math.sin(p[1] * f[1] * 2.3) + .12 * Math.sin(p[2] * f[2] * 3)); return p.map(q => q * b); }), c0 = [az(-.6, .6), SANDIA[1] + az(-.5, .5), az(-.6, .6)];
      this.p.push(this.pieza({ x: X, y: Y, z: Z, e: r * .8, r: r * .9, geo: { pos, rep: pos.map((q, j) => q + c0[j % 3]), idx: [...E.tri] } }, Math.cos(a), az(-.1, .5), Math.sin(a), az(1, g ? 4 : 9)));
    }
  }
  pieza(o, a, b, c, v) { return { vx: a * v, vy: b * v * .7 + az(0, 2.5), vz: c * v * .8, q: [0, 0, 0, 1], w: [az(-9, 9), az(-9, 9), az(-9, 9)], sy: 1, quieta: 0, ...o }; }
  chorro(x, y, z, n, v, o = {}) { for (let i = 0; i < n; i++) { const a = random() * 2 * PI, s = Math.sqrt(random()) * (o.abre ?? 1), d = o.dir || [0, 0, 0]; if (this.gotas.length > 420) this.gotas.shift(); const f = az(.35, 1); this.gotas.push({ x: x + az(-.1, .1), y: y + az(-.1, .1), z: z + az(-.1, .1), vx: (d[0] + Math.cos(a) * s) * v * f, vy: (d[1] + az(-.2, 1) * s) * v * f, vz: (d[2] + Math.sin(a) * s) * v * f, r: az(.025, .085) * (o.r || 1), c: o.c || 0, t: 0 }); } }
  mancha(x, y, z, eje, r, c) { const m = { x, y, z, eje, r: r * az(1.6, 4), c, t: 0, giro: random() * 7, baja: eje == 'z' && r > .05 ? az(.2, 1.6) : 0, se: random() }; if (this.manchas.length < MANCHAS) this.manchas.push(m); else this.manchas[this.im++ % MANCHAS] = m; }
  paso(dt, pl, barre) {
    const P = this.p, S = 4, h = dt / S; for (let s = 0; s < S; s++) {
      const Y = pl.y + pl.vy * h * (s + 1); for (let i = 0; i < P.length; i++) {
        const a = P[i]; if (a.quieta > .5 && barre == null && !(abs(a.x) < PLANCHA.x && a.y + a.e * a.sy > Y - .1)) continue; const bajo = abs(a.x) < PLANCHA.x + .1 && abs(a.z) < PLANCHA.z + .1; a.vy -= G * h; a.x += a.vx * h; a.y += a.vy * h; a.z += a.vz * h;
        const piso = abs(a.x) < YUNQUE.x && abs(a.z) < YUNQUE.z ? 0 : MESA; let e = a.e * a.sy;
        if (bajo && a.y + e > Y && a.y - e < Y + .3) { if (Y - piso < 2 * e) { if (a.cascara) e = (Y - piso) / 2; else { const n = max(.12, (Y - piso) / 2 / a.e); if (n < a.sy - .02 && random() < .5) this.chorro(a.x, a.y, a.z, 2, 5, { abre: 1 }); if (n < a.sy) { this.sucesos.push({ q: 'chof', f: (a.sy - n) * a.r }); a.sy = n; } e = a.e * a.sy; } } a.y = min(a.y, Y - e); a.vy = min(a.vy, pl.vy); a.quieta = 0; a.vx *= .9; a.vz *= .9; tumba(a, h * 30); }
        if (a.y < piso + e) { if (piso - a.y > .35 && piso == 0) { a.x = sign(a.x) * max(abs(a.x), YUNQUE.x + .05); } else { if (a.vy < -3) { this.sucesos.push({ q: 'cae', f: -a.vy * a.r }); if (random() < .4) this.mancha(a.x, piso, a.z, 'y', a.r * .3, 0); } a.y = piso + e; a.vy *= -.18; const k = Math.exp(-h * 9); a.vx *= k; a.vz *= k; for (let j = 0; j < 3; j++) a.w[j] *= Math.exp(-h * 7); tumba(a, h * 9); } }
        if (a.z < PARED + a.r * .6) { a.z = PARED + a.r * .6; if (a.vz < -2) this.mancha(a.x, a.y, PARED, 'z', a.r * .5, 0); a.vz *= -.25; } if (a.z > 3.2) a.vz = min(a.vz, 0); if (barre != null && a.x - a.r < barre) { a.x = barre + a.r; a.vx = max(a.vx, 3); a.quieta = 0; }
        gira(a.q, a.w, h); a.quieta = hypot(a.vx, a.vy, a.vz) < .35 ? a.quieta + h : 0;
      }
      for (let i = 0; i < P.length; i++) for (let j = i + 1; j < P.length; j++) { const a = P[i], b = P[j]; if (a.quieta > .5 && b.quieta > .5) continue; const x = b.x - a.x, z = b.z - a.z, y = (b.y - a.y) * 1.5, R = (a.r + b.r) * .85, d = x * x + y * y + z * z; if (d > R * R || d < 1e-8) continue; const l = Math.sqrt(d), k = (R - l) / l * .12, ma = b.r / (a.r + b.r), mb = 1 - ma; a.x -= x * k * ma; a.y -= y * k * ma; a.z -= z * k * ma; b.x += x * k * mb; b.y += y * k * mb; b.z += z * k * mb; a.vx -= x * k * ma * 14; a.vz -= z * k * ma * 14; b.vx += x * k * mb * 14; b.vz += z * k * mb * 14; }
    }
    this.gotas = this.gotas.filter(g => { g.t += dt; g.vy -= G * .8 * dt; const y0 = g.y; g.x += g.vx * dt; g.y += g.vy * dt; g.z += g.vz * dt; if (g.z < PARED) { this.mancha(g.x, g.y, PARED, 'z', g.r, g.c); return false; } const y = abs(g.x) < YUNQUE.x && abs(g.z) < YUNQUE.z && y0 > -.1 ? 0 : MESA; if (g.y < y) { this.mancha(g.x, y, g.z, 'y', g.r, g.c); return false; } if (g.z > 6) { this.sucesos.push({ q: 'cristal', c: g.c }); return false; } return g.t < 3; });
    for (const m of this.manchas) { m.t += dt; if (barre != null && m.x < barre + (m.eje == 'z' ? 2 : 0)) m.r *= Math.exp(-dt * 9); }
  }
  limpia() { this.p = []; this.gotas = []; this.manchas = []; this.im = 0; }
}
// Al tocar el suelo, un trozo de cáscara acaba tumbado: su cara busca la vertical más cercana
function tumba(a, k) { if (!a.cascara) return; const n = rota(a.q, a.n), s = n[1] < 0 ? -1 : 1, x = n[2] * s, z = -n[0] * s; giraEje(a.q, [-x * min(1, k), 0, -z * min(1, k)]); }
const rota = ([x, y, z, w], v) => { const tx = 2 * (y * v[2] - z * v[1]), ty = 2 * (z * v[0] - x * v[2]), tz = 2 * (x * v[1] - y * v[0]); return [v[0] + w * tx + y * tz - z * ty, v[1] + w * ty + z * tx - x * tz, v[2] + w * tz + x * ty - y * tx]; };
const gira = (q, w, h) => giraEje(q, [w[0] * h, w[1] * h, w[2] * h]);
function giraEje(q, [a, b, c]) { const [x, y, z, w] = q; a /= 2; b /= 2; c /= 2; q[0] += a * w + b * z - c * y; q[1] += b * w + c * x - a * z; q[2] += c * w + a * y - b * x; q[3] += -a * x - b * y - c * z; const l = 1 / hypot(...q); for (let i = 0; i < 4; i++) q[i] *= l; }
