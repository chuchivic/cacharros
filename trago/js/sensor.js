// El acelerómetro da, en una sola medida, la gravedad y los empujones: justo lo que siente el líquido.
// Todo sale en cm/s², en los ejes del vaso: x derecha, y hacia la boca, z hacia quien mira.
const G = 981;
export const esIOS = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
export const anguloPantalla = () => ((screen.orientation?.angle ?? window.orientation ?? 0) % 360 + 360) % 360;

export class Sensor {
  constructor() {
    this.f = [0, -G, 0]; this.cruda = [0, -G, 0]; this.w = 0; this.vivo = false; this.n = 0; this.base = 0; this.signo = esIOS ? 1 : -1; this.votos = 0; this.cand = [[0, 0], [0, 0], [0, 0]]; this.eje = 2; this.sEje = 1;
    this.edad = []; this.hist = []; this.t = 0; this.hz = 0; this.vert = 0;
  }
  static get existe() { return typeof DeviceMotionEvent !== 'undefined'; }
  static get pide() { return typeof DeviceMotionEvent !== 'undefined' && typeof DeviceMotionEvent.requestPermission === 'function'; }
  // Hay que llamarla dentro de un toque: Safari no lo permite de otro modo
  async empezar() {
    if (!Sensor.existe) return false;
    if (Sensor.pide) { try { const p = [DeviceMotionEvent.requestPermission()]; if (typeof DeviceOrientationEvent !== 'undefined' && DeviceOrientationEvent.requestPermission) p.push(DeviceOrientationEvent.requestPermission().catch(() => '')); if ((await p[0]) !== 'granted') { this.negado = true; return false; } } catch { this.negado = true; return false; } }
    addEventListener('devicemotion', this.mov ||= e => this.medir(e)); addEventListener('deviceorientation', this.ori ||= e => this.orientar(e));
    return new Promise(ok => { const t0 = performance.now(), m = () => this.vivo ? ok(true) : performance.now() - t0 > 900 ? ok(false) : setTimeout(m, 40); m(); });
  }
  // Safari y Chrome dan el acelerómetro con signos opuestos. En vez de fiarse del navegador, se compara con la orientación.
  orientar(e) {
    if (e.beta == null || this.votos > 40) return; const b = e.beta * Math.PI / 180, c = e.gamma * Math.PI / 180, a = this.bruto; if (!a) return;
    const d = a[0] * -Math.cos(b) * Math.sin(c) + a[1] * Math.sin(b) + a[2] * Math.cos(b) * Math.cos(c); if (Math.abs(d) < 6) return;
    this.votos++; this.pref = (this.pref || 0) + Math.sign(d); if (this.votos > 5) this.signo = this.pref > 0 ? -1 : 1;
  }
  medir(e) {
    const a = e.accelerationIncludingGravity; if (!a || a.x == null || (a.x === 0 && a.y === 0 && a.z === 0)) return; const t = e.timeStamp || performance.now();
    this.bruto = [a.x, a.y, a.z]; const dt = Math.min(.1, Math.max(.001, (t - this.t) / 1000)); this.t = t; this.llega = performance.now(); if (this.vivo) this.hz += (1 / dt - this.hz) * .05; else this.hz = 60;
    const k = this.signo * 100, th = this.base * Math.PI / 180, c = Math.cos(th), s = Math.sin(th), x = a.x * k, y = a.y * k, z = a.z * k, q = this.cruda = [x * c - y * s, x * s + y * c, z];
    // Filtro que solo frena el temblor: quieto suaviza, y en cuanto hay un cambio de verdad deja pasar la medida tal cual
    const f = this.f; if (!this.vivo) { this.f = [...q]; } else { const d = Math.hypot(q[0] - f[0], q[1] - f[1], q[2] - f[2]); this.act = Math.max(d, (this.act || 0) * Math.exp(-dt / .08)); const r = Math.min(1, Math.max(0, (this.act - 14) / 45)), al = r + (1 - r) * (1 - Math.exp(-dt / .045)); for (let i = 0; i < 3; i++) f[i] += (q[i] - f[i]) * al; }
    // Giro sobre el eje de la pantalla. Los navegadores no se ponen de acuerdo en cuál de los tres valores es:
    // se elige el que más se parece al giro que se ve en la gravedad.
    const R = e.rotationRate; if (R && R.alpha != null) {
      const v = [R.alpha, R.beta, R.gamma].map(v => (v || 0) * Math.PI / 180), p = Math.hypot(this.f[0], this.f[1]), an = Math.atan2(this.f[0], -this.f[1]);
      if (p > .5 * G && this.anA != null) { let da = an - this.anA; if (da > Math.PI) da -= 2 * Math.PI; if (da < -Math.PI) da += 2 * Math.PI; const wg = -da / dt; if (Math.abs(wg) > .4 && Math.abs(wg) < 12) { let mej = -1, val = 0; this.cand.forEach((q, i) => { q[0] = q[0] * .995 + v[i] * wg; q[1] = q[1] * .995 + v[i] * v[i]; const c = q[0] / Math.sqrt(q[1] + .5); if (Math.abs(c) > val) { val = Math.abs(c); mej = i; } }); if (val > 2 && mej >= 0) { this.eje = mej; this.sEje = Math.sign(this.cand[mej][0]); } } } this.anA = an;
      this.w = this.sEje * v[this.eje]; if (Math.abs(this.w) < .03) this.w = 0;
    } else this.w = 0;
    // pasos al caminar: el vaivén vertical, sin la gravedad
    const g = Math.hypot(q[0], q[1], q[2]); this.lento = (this.lento ?? g) + (g - (this.lento ?? g)) * (1 - Math.exp(-dt / .8)); this.vert += ((g - this.lento) - this.vert) * (1 - Math.exp(-dt / .06)); this.contarPaso(t);
    this.hist.push(Math.atan2(q[0], -q[1]), Math.atan2(this.f[0], -this.f[1])); if (this.hist.length > 240) this.hist.splice(0, 2); this.vivo = true; this.n++;
  }
  // Un paso: sube por encima de 0,7 m/s² y baja por debajo de −0,4, entre 0,28 y 1,2 s después del anterior
  contarPaso(t) { if (this.vert > 70 && !this.arriba) this.arriba = true; else if (this.vert < -40 && this.arriba) { this.arriba = false; if (t - (this.tPaso || 0) > 280) { this.tPaso = t; this.alPaso?.(t); } } }
  temblor() { const h = this.hist, n = h.length / 2; if (n < 30) return [0, 0]; return [0, 1].map(k => { let s = 0; for (let i = 1; i < n - 1; i++) { const d = h[i * 2 + k] - (h[i * 2 - 2 + k] + h[i * 2 + 2 + k]) / 2; s += d * d; } return Math.sqrt(s / (n - 2) / 1.5) * 180 / Math.PI; }); }
}
