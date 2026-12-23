// Sin cámara: cada tecla dobla un dedo, las flechas mueven la mano y los hilos se pueden arrastrar con el ratón o varios dedos a la vez.
import { clamp, hacia } from './util.js';
import { HILOS, ALTO } from './marioneta.js';
const TECLA = { a: 0, s: 1, d: 2, f: 3, g: 4 };
export class SinCamara {
  constructor(lienzo, esc, dame) {
    this.esc = esc; this.dame = dame; this.t = new Set(); this.on = false; this.x = 0; this.y = ALTO; this.vx = 0; this.vy = 0; this.ali = 0; this.tira = [0, 0, 0, 0, 0]; this.pun = new Map(); this.uso = 0;
    addEventListener('keydown', e => { if (!this.on || e.ctrlKey || e.metaKey || e.altKey || e.target.closest?.('button') && (e.key === ' ' || e.key === 'Enter')) return; const k = e.key.toLowerCase(); if (k in TECLA || /^arrow|^[qe]$/.test(k)) { this.t.add(k); this.uso++; e.preventDefault(); } });
    addEventListener('keyup', e => this.t.delete(e.key.toLowerCase())); addEventListener('blur', () => this.t.clear());
    lienzo.addEventListener('pointerdown', e => { if (!this.on) return; lienzo.setPointerCapture?.(e.pointerId); const q = this.coge(e); this.uso++; this.pun.set(e.pointerId, { ...q, x: e.clientX, y: e.clientY, ox: e.clientX, oy: e.clientY, hy: this.y }); });
    lienzo.addEventListener('pointermove', e => { const p = this.pun.get(e.pointerId); if (!p) { if (this.on && e.pointerType === 'mouse') lienzo.style.cursor = this.coge(e).dedo >= 0 ? 'ns-resize' : 'grab'; return; } const k = esc.alto / esc.h, dx = (e.clientX - p.x) * k; p.x = e.clientX; p.y = e.clientY; this.x += dx; if (p.dedo < 0) this.y = clamp(p.hy - (e.clientY - p.oy) * k, ALTO - .3, ALTO + .42); });
    for (const n of ['pointerup', 'pointercancel']) lienzo.addEventListener(n, e => this.pun.delete(e.pointerId));
  }
  // el hilo más cercano al puntero; si no hay ninguno, la mano entera
  coge(e) { const { hv } = this.esc; let m = [e.pointerType === 'mouse' ? 26 : 44, -1]; hv.forEach((V, i) => { if (HILOS[i].dedo < 0) return; V.p.forEach((p, k) => { if (k < 1) return; const [x, y] = this.esc.aPantalla(p), d = Math.hypot(x - e.clientX, y - e.clientY) - (k > 11 ? 8 : 0); if (d < m[0]) m = [d, HILOS[i].dedo]; }); }); return { dedo: m[1] }; }
  lee(dt) {
    const T = this.t, q = (a, b) => (T.has(a) ? 1 : 0) - (T.has(b) ? 1 : 0), o = [0, 0, 0, 0, 0]; for (const k in TECLA) if (T.has(k)) o[TECLA[k]] = 1;
    let arr = false; for (const p of this.pun.values()) if (p.dedo >= 0) { o[p.dedo] = Math.max(o[p.dedo], clamp((p.oy - p.y) * this.esc.alto / this.esc.h / .24, 0, 1.05)); } else arr = true;
    for (let i = 0; i < 5; i++) this.tira[i] = hacia(this.tira[i], o[i], dt, o[i] > this.tira[i] ? .06 : .075);
    this.vx = hacia(this.vx, q('arrowright', 'arrowleft') * .42, dt, .14); this.x = clamp(this.x + this.vx * dt, -this.esc.mx, this.esc.mx); const v = q('arrowup', 'arrowdown'); if (!arr) this.y = hacia(this.y, ALTO + v * (v > 0 ? .34 : .24), dt, .11); this.ali = hacia(this.ali, q('q', 'e') * 26, dt, .14);
    return { x: this.x, y: this.y, ali: this.ali, cab: 0, gui: 0, tira: this.tira };
  }
}
