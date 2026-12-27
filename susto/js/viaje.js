// El viaje: por dónde vas, el pulso, los empujones, cómo te apartas del centro y con quién chocas. Sin three ni DOM.
// Avisa con this.al(que, dato): 'late', 'mira', 'susto', 'valvula', 'blanco', 'plaqueta', 'zona', 'aire', 'aortica', 'sonrie', 'llega'.
import { trazado, RECTO, LARGO, S, SITIOS, VALVULAS, BLANCOS, PLAQUETAS, hueco, dentroDe, acota, suave } from './ruta.js';

export const MODO = { // ritmo: parte de la velocidad prevista · empuje: m/s² de cada latido de lado · cuerpo: m/s² al inclinarse
  tope: { ritmo: 1, empuje: 2.1, cuerpo: 2.6, tope: 9.0, vineta: 0, gira: false },
  calma: { ritmo: 0.5, empuje: 0.9, cuerpo: 1.2, tope: 4.2, vineta: 1, gira: false },
  rusa: { ritmo: 0.92, empuje: 2.1, cuerpo: 2.6, tope: 17, vineta: 0, gira: true },
};
const DOS = Math.PI * 2;
/** Empujón de cada latido: sube deprisa y afloja despacio. Suma cero, y su pendiente máxima es 1,7·2π·hz. */
const onda = (f) => Math.sin(DOS * f) + 0.35 * Math.sin(2 * DOS * f);
/** De 0 a 1: el latido visto, siempre redondo, sin destellos. */
export const bombeo = (f) => { const c = 0.5 + 0.5 * Math.cos(DOS * (f - 0.12)); return c * c; };

export class Viaje {
  constructor() { this.al = () => {}; this.modo = 'tope'; this.reinicia(); }
  reinicia() {
    this.M = MODO[this.modo]; this.tr = trazado(this.M.gira); this.fase = 'anda'; this.t = 0; this.s = 0; this.v = 0; this.lat = 60; this.f = 0; this.parado = 0; this.giro = 0; this.vgiro = 0;
    this.lx = this.ly = this.vx = this.vy = 0; this.cx = this.cy = 0; this.ox = this.oy = 0; this.ventaja = 0; this.freno = this.frena = 0; this.iZ = this.iB = this.iP = 0; this.abre = VALVULAS.map(() => 0); this.avisada = VALVULAS.map(() => false); this.hechos = new Set(); this.dentro = { x: 0, y: 0 }; this.adrenalina = -999; this.sonrisa = 0; this.golpes = 0;
  }
  get lugar() { return SITIOS[Math.max(0, this.iZ - 1)][1]; }
  /** Segundo del viaje previsto, a tope y por el centro. */
  get tau() { return this.tr.en('t', this.s); }
  /** De 0 a 1: cuánto se nota la velocidad. */
  get prisa() { return acota(this.v / 26); }
  una(que, si, d) { if (si && !this.hechos.has(que)) { this.hechos.add(que); this.al(que, d); } }

  /** qx, qy: hacia dónde te inclinas (derecha y arriba, de -1 a 1). */
  actualiza(dt, qx = 0, qy = 0) {
    this.t += dt; const { M, tr } = this, s = this.s;
    const hz = tr.en('lat', s) / 60; this.lat = hz * 60; const f0 = this.f; this.f += hz * dt; if (Math.floor(this.f) > Math.floor(f0)) this.al('late', this.lat);
    // el empujón: cuanto más torcido va el tubo, más flojo, para que de lado no pase de lo previsto
    const ladeo = Math.hypot(tr.en('dx', s), tr.en('dy', s)), a = Math.min(26 * M.ritmo, M.empuje / Math.max(0.05, tr.f === 1 ? ladeo : Math.abs(tr.en('dy', s)))), pulso = onda(this.f) * a / (1.7 * DOS * hz);
    dentroDe(s, this.dentro); const quiere = 0.10 * acota(this.lx * this.dentro.x + this.ly * this.dentro.y, -1, 1); this.ventaja += (quiere - this.ventaja) * Math.min(1, dt * 1.6); this.frena *= Math.exp(-dt * 1.2); this.freno += (this.frena - this.freno) * Math.min(1, dt * 2);
    if (this.fase === 'anda') { const v = tr.en('v', s) * M.ritmo * suave(-0.6, 2, this.t) * (1 + this.ventaja) * (1 - this.freno); this.v = Math.max(0.2, v + Math.min(pulso, v * 0.5) * suave(0.5, 4, v)); } else { this.parado += dt; this.v *= Math.exp(-dt * 1.2); }
    this.s = s + this.v * dt; this.#cuerpo(dt, qx, qy); const g = tr.en('mira', this.s); this.vgiro += ((g - this.giro) / Math.max(dt, 1e-3) - this.vgiro) * Math.min(1, dt * 8); this.giro = g; this.#pasa(dt);
  }
  /** Cómo se aparta uno del centro: un muelle con la fuerza limitada, para que no haya tirones. */
  #cuerpo(dt, qx, qy) {
    const h = hueco(this.s), W = 2.6, n = Math.hypot(qx, qy); if (n > 1) { qx /= n; qy /= n; } this.cx *= Math.exp(-dt * 5); this.cy *= Math.exp(-dt * 5);
    let ax = (W * W * (qx - this.lx) - 2 * W * this.vx) * h, ay = (W * W * (qy - this.ly) - 2 * W * this.vy) * h; const m = Math.hypot(ax, ay), k = m > this.M.cuerpo ? this.M.cuerpo / m : 1; ax = ax * k + this.cx; ay = ay * k + this.cy; const q = this.#cabe(ax, ay); ax *= q; ay *= q;
    this.vx += ax / h * dt; this.vy += ay / h * dt; this.lx += this.vx * dt; this.ly += this.vy * dt; this.ox = this.lx * h; this.oy = this.ly * h;
  }
  /** Qué parte de esa aceleración cabe, contando con la que ya da la curva, sin pasar de la que admite el modo. */
  #cabe(ax, ay) {
    const { tr, s } = this, e = 0.75, w = this.v * this.v / Math.max(0.1, tr.en('v', s)) / (2 * e), d = (c) => (tr.en('v', s + e) * tr.en(c, s + e) - tr.en('v', s - e) * tr.en(c, s - e)) * w, px = d('dx'), py = d('dy'), L = this.M.tope;
    if (Math.hypot(px + ax, py + ay) <= L) return 1; const a = ax * ax + ay * ay, b = px * ax + py * ay, c = px * px + py * py - L * L; if (c >= 0) return b > 0 ? 0.15 : 1; return acota((-b + Math.sqrt(b * b - a * c)) / Math.max(a, 1e-6), 0.15, 1);
  }
  #rebota(o, fuerza) { let x = this.ox - o.x, y = this.oy - o.y; const l = Math.hypot(x, y) || 1; x /= l; y /= l; const f = fuerza * this.M.ritmo * Math.min(1, hueco(this.s) / 1.4); this.cx += x * f; this.cy += y * f; return { x, y }; }
  #pasa(dt) {
    const s = this.s; while (this.iZ < SITIOS.length && SITIOS[this.iZ][0] <= s) this.al('zona', SITIOS[this.iZ++][1]);
    this.una('mira', s > S.mira); if (s > S.susto - 2 && !this.hechos.has('susto')) { this.una('susto', true); this.adrenalina = -26; } if (this.adrenalina > -900 && this.adrenalina < 400) this.adrenalina += dt * 42;
    this.una('aire', s > S.pulmon); this.una('aortica', s > S.aortica - 6); this.una('sonrie', s > S.fin - 1.2); if (this.hechos.has('sonrie')) this.sonrisa = Math.min(1, this.sonrisa + dt / 2.6);
    VALVULAS.forEach((q, i) => { const falta = (q.s - s) / Math.max(4, this.v); if (falta < 1.15 && !this.avisada[i]) { this.avisada[i] = true; this.al('valvula', i); } if (this.avisada[i]) this.abre[i] = Math.min(1, this.abre[i] + dt / 0.75); });
    while (this.iB < BLANCOS.length && BLANCOS[this.iB].s - 1.2 < s) { const i = this.iB++, b = BLANCOS[i]; if (Math.hypot(this.ox - b.x, this.oy - b.y) < b.tam + 0.85) { this.golpes++; const d = this.#rebota(b, 3.2); this.frena = Math.max(this.frena, 0.10); this.al('blanco', { i, x: -d.x, y: -d.y, choca: true }); } }
    while (this.iP < PLAQUETAS.length && PLAQUETAS[this.iP].s - 0.8 < s) { const i = this.iP++, b = PLAQUETAS[i]; if (Math.hypot(this.ox - b.x, this.oy - b.y) < b.tam + 0.85) { const d = this.#rebota(b, 0.6); this.al('plaqueta', { i, x: -d.x, y: -d.y }); } }
    if (this.fase === 'anda' && s >= LARGO - 0.3) { this.fase = 'fin'; this.al('llega'); }
  }
}
export { RECTO, LARGO };
