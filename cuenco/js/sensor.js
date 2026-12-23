// ¿Dónde es arriba? Sale de deviceorientation, que (al revés que el acelerómetro) usa los mismos signos en Safari y en Chrome.
import { unit, clamp } from './util.js';
export class Sensor {
  constructor() { this.mano = null; this.up = null; this.n = 0; this.permiso = '—'; }
  // Hay que llamarla dentro de un toque: Safari no lo permite de otro modo
  async empezar() {
    if (typeof DeviceOrientationEvent === 'undefined') { this.permiso = 'no hay'; return; }
    if (DeviceOrientationEvent.requestPermission) try { this.permiso = await DeviceOrientationEvent.requestPermission(); } catch { this.permiso = 'negado'; }
    addEventListener('deviceorientation', this.f ||= e => this.mide(e));
  }
  mide(e) {
    if (e.beta == null || e.gamma == null) return; const k = Math.PI / 180, b = e.beta * k, c = e.gamma * k, th = ((screen.orientation?.angle ?? window.orientation ?? 0)) * k, x = -Math.cos(b) * Math.sin(c), y = Math.sin(b), z = Math.cos(b) * Math.cos(c);
    const u = [x * Math.cos(th) - y * Math.sin(th), x * Math.sin(th) + y * Math.cos(th), z], t = performance.now(), a = this.up ? 1 - Math.exp(-clamp((t - this.t) / 1000, 0, .2) / .09) : 1; this.t = t; this.n++; this.up = unit(u.map((v, i) => v * a + (this.up ? this.up[i] : 0) * (1 - a)));
  }
  // en ejes de la imagen: x derecha, y arriba, z hacia la cámara. En la frontal se ve como en un espejo: lo que se invierte es la profundidad
  arriba(espejo) { const s = this.up; return s ? [s[0], s[1], espejo ? -s[2] : s[2]] : this.mano || (espejo ? unit([0, 1, .12]) : unit([0, .78, .62])); }
  // Sin sensor (Brave lo bloquea), la gravedad se arrastra con el dedo: hacia donde se mueve, cae
  arrastra(dx, dy, espejo) { const u = this.arriba(espejo), v = unit([u[0] - dx * .006, u[1] + dy * .006, u[2]]); this.mano = v[1] > -.2 ? v : u; }
  get vivo() { return !!this.up && performance.now() - this.t < 3000; }
}
export function ejes(up) { const Y = unit(up), c = Y[0]; let X = [1 - c * Y[0], -c * Y[1], -c * Y[2]]; if (Math.hypot(...X) < .15) X = [Y[1], -Y[0], 0]; X = unit(X); return [X, Y, [X[1] * Y[2] - X[2] * Y[1], X[2] * Y[0] - X[0] * Y[2], X[0] * Y[1] - X[1] * Y[0]]]; }
