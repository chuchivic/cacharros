// Gotas sueltas: las de la manguera, las que chorrean y las que salen en la sacudida. Vuelan y caen; no sabe nada de la pantalla.
import { GRAV } from './pelo.js';
export const TIPO = { chorro: 0, goteo: 1, sacude: 2, salpica: 3 };
export class Gotas {
  constructor(max = 2600) { this.max = max; this.n = 0; this.d = new Float32Array(max * 10); this.cristal = null; this.golpes = []; this.suelo = []; this.vidrio = []; } // x y z vx vy vz m barro tipo edad
  echa(x, y, z, vx, vy, vz, m, barro, tipo) { if (this.n >= this.max) return false; this.d.set([x, y, z, vx, vy, vz, m, barro, tipo, 0], this.n++ * 10); return true; }
  // cuerpo: un Bulto. cristal: { p, n } un plano; se apunta lo que lo cruza por el lado de n
  paso(dt, cuerpo) {
    const { d, cristal: c } = this; this.golpes.length = this.suelo.length = this.vidrio.length = 0; const roce = Math.exp(-dt * .5);
    for (let i = 0; i < this.n; i++) {
      const o = i * 10, t = d[o + 8]; d[o + 4] -= GRAV * dt; d[o + 3] *= roce; d[o + 4] *= roce; d[o + 5] *= roce; const x0 = d[o], y0 = d[o + 1], z0 = d[o + 2], x = d[o] += d[o + 3] * dt, y = d[o + 1] += d[o + 4] * dt, z = d[o + 2] += d[o + 5] * dt; d[o + 9] += dt; let fuera = false;
      if (y < 0) { this.suelo.push({ x, z, m: d[o + 6], barro: d[o + 7], tipo: t, v: -d[o + 4] }); fuera = true; }
      else if (t == TIPO.chorro && y < 3.4 && cuerpo.dist(x, y, z) < .1) { this.golpes.push({ x, y, z, vx: d[o + 3], vy: d[o + 4], vz: d[o + 5], m: d[o + 6], n: [...cuerpo.N] }); fuera = true; }
      else if (c && t >= TIPO.sacude) { const a = (x0 - c.p[0]) * c.n[0] + (y0 - c.p[1]) * c.n[1] + (z0 - c.p[2]) * c.n[2], b = (x - c.p[0]) * c.n[0] + (y - c.p[1]) * c.n[1] + (z - c.p[2]) * c.n[2]; if (a > 0 && b <= 0) { const u = a / (a - b); this.vidrio.push({ x: x0 + (x - x0) * u, y: y0 + (y - y0) * u, z: z0 + (z - z0) * u, m: d[o + 6], barro: d[o + 7] }); } }
      if (fuera || d[o + 9] > 4) { this.n--; d.copyWithin(o, this.n * 10, this.n * 10 + 10); i--; }
    }
  }
}
// Con qué velocidad sale la manguera de «a» para pasar por «b»
export function apunta(a, b, v = 17) { const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], t = Math.max(.12, Math.hypot(dx, dy, dz) / v); return [dx / t, dy / t + GRAV * t / 2, dz / t]; }
