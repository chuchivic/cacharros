// Cámara isométrica: arrastrar, girar, acercar, seguir
import * as THREE from '../lib/three.module.min.js';
const lerp = (a, b, k) => a + (b - a) * k, clamp = (x, a, b) => Math.max(a, Math.min(b, x));
export class Camara {
  constructor(el) {
    this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 700); this.el = el; this.t = new THREE.Vector3(); this.o = new THREE.Vector3(); this.s = this.so = 24; this.az = this.azo = .72; this.inc = this.inco = .6; this.asp = 1; this.vx = this.vz = 0; this.p = new Map(); this.sigue = null; this.intro = null; this.lim = null; this.min = 2.1; this.max = 74; this.ray = { o: new THREE.Vector3(), d: new THREE.Vector3() }; this.off = 0; this.offo = 0; this.offy = this.offyo = 0;
    el.addEventListener('pointerdown', e => this.baja(e)); addEventListener('pointermove', e => this.mueve(e)); addEventListener('pointerup', e => this.sube(e)); addEventListener('pointercancel', e => { this.p.delete(e.pointerId); });
    el.addEventListener('wheel', e => { e.preventDefault(); this.toca(); const f = Math.exp(clamp(e.deltaY * (e.deltaMode ? 24 : 1), -240, 240) * (e.ctrlKey ? .008 : .0014)); this.acerca(f, e.clientX, e.clientY); }, { passive: false }); el.addEventListener('contextmenu', e => e.preventDefault());
  }
  toca() { this.intro = null; this.alTocar?.(); }
  acerca(f, cx, cy) { const a = this.so; this.so = clamp(this.so * f, this.min, this.max); if (this.sigue) return; const r = this.el.getBoundingClientRect(), x = ((cx - r.left) / r.width * 2 - 1) * this.asp, y = 1 - (cy - r.top) / r.height * 2, d = a - this.so; this.pan(x * d, y * d); }
  // desplaza el objetivo en unidades de pantalla (mundo)
  pan(dx, dy) { const c = Math.cos(this.azo), s = Math.sin(this.azo), v = dy / Math.sin(this.inco); this.o.x += dx * c - v * s; this.o.z += -dx * s - v * c; this.topa(); }
  topa() { const L = this.lim; if (!L) return; this.o.x = clamp(this.o.x, L.x0 + 4, L.x1 - 4); this.o.z = clamp(this.o.z, L.z0 + 4, L.z1 - 2); }
  baja(e) { this.toca(); this.p.set(e.pointerId, { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, t: performance.now(), b: e.button, n: 0 }); this.vx = this.vz = 0; this.pinza = null; this.multi = this.p.size > 1 || this.multi && this.p.size > 1; try { this.el.setPointerCapture(e.pointerId); } catch { } }
  mueve(e) {
    const q = this.p.get(e.pointerId); if (!q) { this.alPasar?.(e); return; } const dx = e.clientX - q.x, dy = e.clientY - q.y; q.x = e.clientX; q.y = e.clientY; q.n = Math.max(q.n, Math.hypot(q.x - q.x0, q.y - q.y0)); const u = 2 * this.so / this.el.clientHeight;
    if (this.p.size === 1) { if (q.n < (e.pointerType === 'mouse' ? 4 : 9)) return; if (q.b === 2 || e.shiftKey || q.b === 1) { this.azo -= dx * .0055; this.inco = clamp(this.inco + dy * .003, .34, 1.15); return; } if (this.sigue) this.alSoltar?.(); this.pan(-dx * u, dy * u); const t = performance.now(), dt = Math.max(1, t - (q.tm || t - 16)); q.tm = t; q.vx = lerp(q.vx || 0, -dx * u / dt, .5); q.vy = lerp(q.vy || 0, dy * u / dt, .5); }
    else if (this.p.size === 2) { const [a, b] = [...this.p.values()], d = Math.hypot(a.x - b.x, a.y - b.y), an = Math.atan2(b.y - a.y, b.x - a.x), mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2; const P = this.pinza; if (P) { this.acerca(clamp(P.d / d, .7, 1.4), mx, my); let g = an - P.an; if (g > Math.PI) g -= 2 * Math.PI; if (g < -Math.PI) g += 2 * Math.PI; this.azo += g; if (!this.sigue) this.pan(-(mx - P.mx) * u, (my - P.my) * u); } this.pinza = { d, an, mx, my }; this.multi = true; }
  }
  sube(e) { const q = this.p.get(e.pointerId); if (!q) return; this.p.delete(e.pointerId); this.pinza = null; const t = performance.now(); if (q.n < (e.pointerType === 'mouse' ? 5 : 11) && t - q.t < 600 && !this.multi && q.b !== 2) this.alPulsar?.(e.clientX, e.clientY, e.pointerType !== 'mouse'); else if (this.p.size === 0 && q.tm && t - q.tm < 60 && !this.multi && q.b === 0) { this.ix = q.vx; this.iy = q.vy; } if (!this.p.size) this.multi = false; }
  va(x, z, s, az, inc) { this.o.set(x, 0, z); if (s) this.so = s; if (az !== undefined) { let d = (az - this.azo) % (2 * Math.PI); if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI; this.azo += d; } if (inc) this.inco = inc; }
  tam(w, h) { this.asp = w / h; }
  paso(dt, alturaDe) {
    if (this.intro) { const I = this.intro; I.t += dt; const k = clamp(I.t / I.dur, 0, 1), e = k * k * k * (k * (6 * k - 15) + 10), a = I.a, b = I.b, f = lerp(e, Math.pow(e, .8), .5); this.t.set(lerp(a.x, b.x, f), 0, lerp(a.z, b.z, f)); this.s = Math.exp(lerp(Math.log(a.s), Math.log(b.s), e)); this.az = lerp(a.az, b.az, e); this.inc = lerp(a.inc, b.inc, e); this.y = lerp(a.y ?? 0, b.y ?? 0, e); this.o.copy(this.t); this.so = this.s; this.azo = this.az; this.inco = this.inc; this.ym = this.y; if (k >= 1) this.intro = null; }
    else {
      if (this.ix || this.iy) { this.pan((this.ix || 0) * dt * 1000, (this.iy || 0) * dt * 1000); const f = Math.exp(-dt * 5); this.ix *= f; this.iy *= f; if (Math.abs(this.ix) + Math.abs(this.iy) < 1e-4) this.ix = this.iy = 0; }
      if (this.sigue) { const q = this.sigue(); if (q) { this.o.set(q.x, 0, q.z); this.yo = q.y; } } else this.yo = undefined;
      const k = 1 - Math.exp(-dt * (this.sigue ? 4.5 : 9)); this.t.x += (this.o.x - this.t.x) * k; this.t.z += (this.o.z - this.t.z) * k; this.s = Math.exp(lerp(Math.log(this.s), Math.log(this.so), 1 - Math.exp(-dt * 5))); this.az = lerp(this.az, this.azo, 1 - Math.exp(-dt * 8)); this.inc = lerp(this.inc, this.inco, 1 - Math.exp(-dt * 6)); const y = this.yo ?? alturaDe(this.t.x, this.t.z); this.ym = lerp(this.ym ?? y, y, 1 - Math.exp(-dt * 4));
    }
    this.off = lerp(this.off, this.offo, 1 - Math.exp(-dt * 5)); this.offy = lerp(this.offy, this.offyo, 1 - Math.exp(-dt * 5));
    const c = this.cam, s = this.s, ci = Math.cos(this.inc); c.top = s * (1 + this.offy); c.bottom = -s * (1 - this.offy); c.left = -s * this.asp + this.off * s; c.right = s * this.asp + this.off * s; c.position.set(this.t.x + Math.sin(this.az) * ci * 260, this.ym + Math.sin(this.inc) * 260, this.t.z + Math.cos(this.az) * ci * 260); c.lookAt(this.t.x, this.ym, this.t.z); c.updateProjectionMatrix(); c.updateMatrixWorld();
  }
  rayo(cx, cy) { const r = this.el.getBoundingClientRect(), x = (cx - r.left) / r.width * 2 - 1, y = 1 - (cy - r.top) / r.height * 2; this.ray.o.set(x, y, -1).unproject(this.cam); this.cam.getWorldDirection(this.ray.d); return this.ray; }
}
