// La tostada vista de lado: un rectángulo rígido, el canto de la mesa y el suelo. En metros y segundos, sin pantalla.
// Nadie le dice cuánto girar: vuelca porque se queda sin mesa debajo, y gira lo que le da tiempo.
const { sin, cos, abs, min, max, hypot, PI } = Math;
export const LARGO = .11, GRUESO = .014, G = 9.81, MESA = .75, BAJA = .16, ALTA = 3.2;
const A = LARGO / 2, B = GRUESO / 2, I = (LARGO ** 2 + GRUESO ** 2) / 12, PASO = 1 / 3000, TABLA = .035;
const ROCE = { mesa: .24, pan: .4, mantequilla: .85 };

export class Tostada {
  constructor(h = MESA, x = -.17) { this.h = h; this.x = x; this.y = h + B; this.g = 0; this.vx = this.vy = this.w = 0; this.empuje = null; this.fase = 'mesa'; this.t = 0; this.aire = 0; this.golpes = []; this.quieta = 0; this.toca = 0; }
  // g es el giro: 0, mantequilla arriba; crece al volcar hacia fuera
  get vueltas() { return this.g / (2 * PI); }
  get buena() { return cos(this.g) > 0; }
  // de la tostada al mundo. El giro va en el sentido del reloj, que es como cae por la derecha
  punto(u, v) { const c = cos(this.g), s = sin(this.g); return [this.x + u * c + v * s, this.y - u * s + v * c]; }
  choca(px, py, nx, ny, hondo, roce, bote, pega = 0) {
    const rx = px - this.x, ry = py - this.y, vx = this.vx + this.w * ry, vy = this.vy - this.w * rx, vn = vx * nx + vy * ny, tx = ny, ty = -nx, vt = vx * tx + vy * ty;
    const kn = ry * nx - rx * ny, kt = ry * tx - rx * ty, golpe = -vn;
    let jn = (-(1 + (vn < -.25 ? bote : 0)) * vn + min(.4, max(0, hondo - 1e-4) * 60)) / (1 + kn * kn / I); if (jn < -pega) jn = -pega; if (!pega && jn < 0) return 0;
    const lim = roce * (abs(jn) + pega), jt = max(-lim, min(lim, -vt / (1 + kt * kt / I)));
    this.vx += jn * nx + jt * tx; this.vy += jn * ny + jt * ty; this.w += (jn * kn + jt * kt) / I; return golpe;
  }
  paso(dt) { for (this.resto = (this.resto || 0) + dt; this.resto >= PASO; this.resto -= PASO) if (this.fase != 'quieta') this.micro(); }
  micro() {
    const d = PASO, h = this.h; this.t += d; this.vy -= G * d; let apoyos = 0;
    // la mesa: sus esquinas contra el tablero, y el canto del tablero contra la tostada
    if (this.fase != 'suelo') {
      for (const u of [-A, A]) for (const v of [-B, B]) { const [px, py] = this.punto(u, v); if (px < 0 && py < h && py > h - TABLA) { if (h - py < -px + .002) { this.choca(px, py, 0, 1, h - py, ROCE.mesa, 0); apoyos++; } else this.choca(px, py, 1, 0, -px, .1, 0); } }
      const c = cos(this.g), s = sin(this.g), X = -this.x, Y = h - this.y, u = X * c - Y * s, v = X * s + Y * c;
      if (abs(u) < A && abs(v) < B) { const abajo = v < 0; this.choca(0, h, (abajo ? 1 : -1) * s, (abajo ? 1 : -1) * c, B - abs(v), ROCE.mesa, 0); apoyos++; }
      if (this.empuje != null && this.fase == 'mesa' && this.g < .06) { const f = (this.empuje - this.vx) / .025; this.vx += max(-90, min(90, f)) * d; if (abs(this.g) < .02) this.w *= .98; }
      if (this.fase == 'mesa' && this.x > 0 && !apoyos || this.fase == 'mesa' && this.g > .12) { this.fase = 'cae'; this.empuje = null; }
    }
    if (this.fase == 'cae') this.aire += d;
    // el suelo: la mantequilla se pega y no bota; el pan, un poco
    let baja = 0, pegada = 0;
    for (const u of [-A, A]) for (const v of [-B, B]) { const [px, py] = this.punto(u, v); if (py < 0) { baja++; const unta = v > 0; if (unta) pegada++; const golpe = this.choca(px, py, 0, 1, -py, unta ? ROCE.mantequilla : ROCE.pan, unta ? 0 : .08, unta ? .0006 : 0); if (golpe > .25) this.golpes.push({ x: px, fuerza: golpe, unta }); } }
    if (baja && this.fase != 'suelo') { this.fase = 'suelo'; this.alLlegar = this.g; }
    this.x += this.vx * d; this.y += this.vy * d; this.g += this.w * d;
    if (this.fase == 'suelo') { // el pan es blando y aplasta aire al caer plano: no rebota como una tabla. Y ni de canto ni eternamente
      if (this.y < A * .75) this.w *= 1 - 45 * d;
      const canto = abs(cos(this.g)) < .13 && abs(this.w) < .4; if (canto) this.w += (sin(this.g) * cos(this.g) > 0 ? -1 : 1) * 4 * d;
      if (baja > 1 && abs(sin(this.g)) < .05) { this.w *= 1 - 30 * d; this.vx *= 1 - (pegada ? 25 : 4) * d; }
      this.quieta = hypot(this.vx, this.vy) < .03 && abs(this.w) < .3 && abs(sin(this.g)) < .05 ? this.quieta + d : 0; if (this.quieta > .06) { this.fase = 'quieta'; this.g = Math.round(this.g / PI) * PI; this.y = B; this.vx = this.vy = this.w = 0; }
    }
  }
}
// Una caída entera de una vez, a un empuje constante: para las pruebas
export function tira(h, v = .2) { const t = new Tostada(h); t.empuje = v; for (let i = 0; i < 12000 && t.fase != 'quieta'; i++) t.paso(1 / 600); return t; }
