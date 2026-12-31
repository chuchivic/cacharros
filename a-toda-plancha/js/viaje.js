// El viaje: marchas, velocidad, forma de la tela, salto y pinzas. Sin three ni DOM, para poder medirlo con node.
// Quien va sentado no se mueve nunca: `s` es lo recorrido y la tela se dibuja alrededor según `s`.
// Avisa con this.al(que, dato): 'marcha', 'boom', 'pinza', 'salta', 'posa', 'puf', 'para'.
export const acota = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const suave = (a, b, x) => { const t = acota((x - a) / (b - a)); return t * t * (3 - 2 * t); };

export const MARCHAS = [ // v: m/s. a: lo más que empuja al subir a ella (m/s²)
  { n: 'Seda', v: 100 / 3.6, a: 9 },
  { n: 'Lana', v: 300 / 3.6, a: 18 },
  { n: 'Algodón', v: 700 / 3.6, a: 26 },
  { n: 'Lino', v: 1235 / 3.6, a: 34 },
  { n: 'Vapor', v: 2000 / 3.6, a: 55 },
];
// contraste: el de lo que pasa corriendo. Está medido para que no haya destellos (README): no subirlo sin volver a medir
export const MODO = { tope: { k: 1, empuje: 1, viñeta: 0, holgura: 0, contraste: 0.45 }, calma: { k: 0.5, empuje: 0.4, viñeta: 1, holgura: 0.5, contraste: 0.25 } };
export const SONIDO = 340, FRENA = 30, VAPOR = 5, VUELO = 13, ALTO = 120, FRENADA = 55; // m/s; m/s²; segundos a tope antes del salto; segundos en el aire; metros; metros desde que se posa hasta la ropa

// La tela según la velocidad: medio ancho del suelo, anchura y alto de la pared, altura del techo y tueste
const CLAVES = [
  { v: 0, w: 5, d: 7, h: 0.5, t: 45, c: 0 },
  { v: 28, w: 4.2, d: 6, h: 0.8, t: 45, c: 0 },
  { v: 84, w: 1.9, d: 2.4, h: 4.5, t: 45, c: 0.12 },
  { v: 194, w: 1.25, d: 1.5, h: 6, t: 3, c: 0.42 },
  { v: 343, w: 0.98, d: 1.1, h: 6, t: 1.95, c: 0.85 },
  { v: 556, w: 0.86, d: 1, h: 6, t: 1.85, c: 1 },
];
export function perfil(v, o = {}) {
  let i = 0; while (i < CLAVES.length - 2 && v > CLAVES[i + 1].v) i++; const a = CLAVES[i], b = CLAVES[i + 1], f = suave(a.v, b.v, v);
  for (const k of ['w', 'd', 'h', 't', 'c']) o[k] = a[k] + (b[k] - a[k]) * f; return o;
}

// Las curvas: tres ondas, cada una solo a las velocidades en las que no empuja demasiado de lado.
export const ONDAS = [{ l: 220, x: 2.2, y: 0.8, v0: 34, v1: 62 }, { l: 800, x: 6, y: 2.2, v0: 105, v1: 170 }, { l: 3000, x: 13, y: 4.5, v0: 380, v1: 540, queda: 0.4 }];
export const amplitud = (o, v) => { const q = o.queda ?? 0; return 1 - (1 - q) * suave(o.v0, o.v1, v); };

export class Viaje {
  constructor(azar = Math.random) { this.al = () => {}; this.azar = azar; this.modo = 'tope'; this.alto = 1.2; this.reinicia(); }
  reinicia() {
    this.fase = 'espera'; this.marcha = -1; this.s = 0; this.v = 0; this.a = 0; this.t = 0; this.tVapor = 0; this.tVuelo = 0; this.h = 0; this.maxima = 0; this.sono = false; this.tMarcha = 0; this.respiro = 0; this.sRopa = 0; this.quieto = this.hundido = false;
    this.forma = perfil(0); this.pinzas = Array.from({ length: 8 }, (_, i) => ({ s: 40 + i * 16, l: i % 2 ? 1 : -1, giro: 0 })); this.ultima = this.pinzas.at(-1).s; this.lado = -1;
  }
  get M() { return MODO[this.modo]; }
  meta() { return this.marcha < 0 || this.fase === 'fin' ? 0 : MARCHAS[this.marcha].v * this.M.k; }
  sube() {
    if (this.fase === 'fin') { if (this.quieto) { this.reinicia(); return this.sube(); } return false; }
    if (this.fase === 'vuelo' || this.marcha >= MARCHAS.length - 1) return false; this.fase = 'rueda'; this.marcha++; this.tMarcha = this.tVapor = 0; this.al('marcha', 1); return true;
  }
  baja() { if (this.fase !== 'rueda' || this.marcha <= 0) return false; this.marcha--; this.tMarcha = this.tVapor = 0; this.al('marcha', -1); return true; }

  actualiza(dt) {
    this.t += dt; this.tMarcha += dt; for (let h = dt; h > 1e-6; h -= 1 / 180) this.#paso(Math.min(h, 1 / 180));
    this.maxima = Math.max(this.maxima, this.v); this.#tela(dt); this.#pinzas();
  }
  #paso(h) {
    if (this.fase === 'fin') { this.#llega(h); return; }
    const vuela = this.fase === 'vuelo', meta = vuela ? MARCHAS[0].v * this.M.k : this.meta(), fre = (vuela ? 47 : FRENA) * (this.modo === 'calma' ? 0.5 : 1), emp = this.marcha < 0 ? 5 : MARCHAS[this.marcha].a * this.M.empuje;
    const quiere = acota((meta - this.v) * 1.1, -fre, emp), tiron = 45 * h; this.a += acota(quiere - this.a, -tiron, tiron); // sin tirones: el empujón entra en medio segundo largo
    this.v = Math.max(0, this.v + this.a * h); if (this.v === 0 && this.a < 0) this.a = 0; this.s += this.v * h;
    if (!this.sono && this.v > SONIDO) { this.sono = true; this.al('boom'); } else if (this.sono && this.v < SONIDO * 0.85) this.sono = false;
    if (this.fase === 'rueda' && this.marcha === MARCHAS.length - 1 && this.v > meta * 0.96) { this.tVapor += h; if (this.tVapor > VAPOR) { this.fase = 'vuelo'; this.tVuelo = 0; this.al('salta'); } }
    if (vuela) { this.tVuelo += h; const u = this.tVuelo / VUELO; this.h = ALTO * Math.sin(Math.PI * Math.min(1, u)) ** 2; if (u >= 1) { this.h = 0; this.fase = 'fin'; this.sRopa = this.s + FRENADA; this.al('posa'); } }
  }
  #llega(h) { // frena siempre igual y se para justo dentro de la ropa
    const queda = this.sRopa - this.s; if (this.quieto) return; const quiere = -this.v * this.v / (2 * Math.max(queda, 0.01)), tiron = 45 * h; this.a += acota(quiere - this.a, -tiron, tiron); this.v = Math.max(queda > 0.02 ? 0.12 : 0, this.v + this.a * h); this.s = Math.min(this.sRopa, this.s + this.v * h);
    if (!this.hundido && queda < 2.2) { this.hundido = true; this.al('puf'); } if (queda <= 0.02) { this.quieto = true; this.v = this.a = 0; this.al('para'); }
  }
  #tela(dt) {
    // la tela sigue a la velocidad con algo de retraso; en marcha se abre un momento cada ocho segundos, que a lo constante uno se acostumbra
    const T = this.tMarcha % 8, abre = this.fase === 'rueda' && this.marcha >= 2 && this.tMarcha > 5 ? suave(5.2, 6.2, T) * (1 - suave(6.8, 7.9, T)) : 0; this.respiro += (abre - this.respiro) * Math.min(1, dt * 4);
    const v = this.fase === 'vuelo' || this.fase === 'fin' ? Math.min(this.v, 28) : this.v / this.M.k, p = perfil(v), f = this.forma, k = Math.min(1, dt * (this.fase === 'vuelo' ? 2.4 : 3)); p.t = Math.max(p.t, this.alto + 0.45) + this.M.holgura + this.respiro * 3.5; p.w += this.M.holgura * 0.6 + this.respiro * 0.8;
    for (const q in p) f[q] += (p[q] - f[q]) * k;
  }
  #pinzas() { // nunca más de dos por segundo: más seguidas serían destellos
    for (const p of this.pinzas) if (!p.pasada && p.s < this.s) { p.pasada = true; if (this.v > 3 && this.h < 3) this.al('pinza', p.l); }
    if (this.fase === 'fin') return; for (const p of this.pinzas) if (p.s < this.s - 60 - this.v * 0.3) { this.ultima = Math.max(this.ultima + Math.max(16, this.v * 0.64 + Math.max(0, this.a) * 0.7), this.s + 90); this.lado = -this.lado; p.s = this.ultima; p.l = this.lado; p.pasada = false; }
  }
}
