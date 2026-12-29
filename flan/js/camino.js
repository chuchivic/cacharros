// El viaje del camarero, sin pantalla: la bandeja, el pasillo y lo que cuenta como llegar.
// Todo se ve desde la bandeja, que está siempre en el origen: lo que corre es el mundo, y sus acelerones les llegan a los postres como inercia.
import { Cuerpo, Mundo, PLATO, G } from './fisica.js';
const { min, max, abs, sin, cos, sign, hypot, PI } = Math, lim = (v, a, b) => v < a ? a : v > b ? b : v, suave = u => { u = lim(u, 0, 1); return u * u * u * (10 + u * (6 * u - 15)); };
export const BANDEJA = { r: 1.55, fondo: .07, hondo: 1.3, borde: .13 }, ALTO = 3.1; // la bandeja, y a qué altura del suelo va
export const PASO = { v: 9, a: 34, vence: .013, muneca: 10, amansa: .32, tira: 6, suelta: 9, bota: .035, zona: 1.25, quieto: .55 }; // velocidad y acelerón máximos · lo que se vence la bandeja, lo deprisa que vuelve y lo que tarda en pararse · lo que obedece · cómo frena si se suelta · el bote al andar · la meta y lo que hay que parar en ella
export const VIAJES = [
  { piezas: ['flan'], fin: 56, escalones: [], limite: 14, tira: 4.4 },
  { piezas: ['flan', 'flan'], fin: 68, escalones: [[17, -.5], [33, .5], [50, -.5]], limite: 20 }, // [dónde, cuánto sube] · tira: lo que obedece, si no es lo normal
];
export class Viaje {
  constructor(n) {
    Object.assign(PLATO, BANDEJA); const V = this.V = VIAJES[n], m = this.m = new Mundo; this.n = n; m.paredes = null; m.resbala = .35; m.pringue = .05; m.piso = { en: x => (this.suelo(this.x + x) - ALTO - this.y - x * sin(this.th)) / cos(this.th), v: [0, 0, 0] };
    this.x = this.y = this.vx = this.vy = this.ax = this.th = this.vth = this.fase = this.t = this.listo = 0; this.estado = 'sale'; this.sucesos = [];
    let y = BANDEJA.fondo + .02; this.piezas = V.piezas.map((t, i) => { const c = m.pon(new Cuerpo(t, 1, (i % 2 ? .05 : -.03), y, 0)); for (let k = 0; k < 50; k++) m.paso(1 / 60); y = c.caja[4] + .03; return c; }); m.sucesos.length = 0;
  }
  suelo(x) { let y = 0; for (const [a, h] of this.V.escalones) if (x > a) y += h; return y; }
  nivel(x) { let y = 0; for (const [a, h] of this.V.escalones) y += h * suave((x - a) / 1.2 + .5); return y; } // las piernas suavizan el escalón
  // Lo que le pasa a cada postre: en su sitio, volcado o en el suelo
  como(c) { return c.c[1] < 0 || hypot(c.c[0], c.c[2]) > BANDEJA.r + .5 ? 'suelo' : c.eje()[1] < .6 || c.nivel < this.piezas.indexOf(c) + 1 ? 'volcado' : 'bien'; }
  // Lo que ya no está en la bandeja no se inclina con ella: gira con el mundo. Sin esto, el suelo inclinado le da una patada
  gira(a) {
    if (!a) return; const s = sin(a), c = cos(a), da = v => { for (let q = 0; q < v.length; q += 3) { const x = v[q], y = v[q + 1]; v[q] = x * c - y * s; v[q + 1] = x * s + y * c; } };
    for (const b of this.m.cuerpos) if (b.c[1] < 0 || hypot(b.c[0], b.c[2]) > BANDEJA.r + .5) { da(b.x); da(b.v); b.mide?.(); }
  }
  // meta: a qué velocidad se quiere ir; null si nadie lleva la bandeja
  paso(dt, meta) {
    const m = this.m, anda = this.estado == 'anda' || this.estado == 'sale'; if (!anda) meta = null; if (meta && this.estado == 'sale' && abs(meta) > .3) this.estado = 'anda'; if (this.estado == 'anda') this.t += dt;
    const vt = lim(meta ?? 0, -PASO.v, PASO.v); let a = lim((vt - this.vx) * (this.V.tira || PASO.tira), -PASO.a, PASO.a); if (meta == null) { const S = this.estado == 'suelo' ? 15 : PASO.suelta; a = lim(-this.vx * PASO.tira, -S, S); /* si ya no queda nada, se para a mirarlo */ } this.ax += (a - this.ax) * min(1, dt * 22);
    let v = this.vx + this.ax * dt; if (meta == null && (v * this.vx < 0 || abs(v) < .04)) { v = 0; this.ax = 0; } const x = this.x + v * dt; // el tope del fondo es una pared: se para en seco
    for (const [lado, tope] of [[-1, -2.2], [1, this.V.fin + 5]]) if ((x - tope) * lado > 0 && v * lado > 0) { if (abs(v) > 1.5) this.sucesos.push({ q: 'pared', f: abs(v) }); v = abs(v) > 3 ? v * .45 : 0; this.ax = 0; if (abs(v) < 1) v = 0; }
    const ax = (v - this.vx) / dt; this.vx = v; this.x += v * dt; const antes = this.fase; this.fase += v * dt * 2.1; if ((antes / PI | 0) != (this.fase / PI | 0)) this.sucesos.push({ q: 'pisa', f: abs(v) / PASO.v });
    const y = this.nivel(this.x) + PASO.bota * min(1, abs(v) / 2) / max(1, v * v / 4) * sin(this.fase * 2), vy = (y - this.y) / dt, ay = (vy - this.vy) / dt; this.y = y; this.vy = vy;
    // la bandeja va sobre una mano: con el acelerón se vence hacia atrás y tarda en volver. Inclinada, el peso tira de lado
    const w = PASO.muneca, k = 4, th0 = this.th; for (let i = 0; i < k; i++) { this.vth += (w * w * (lim(ax, -60, 60) * PASO.vence - this.th) - 2 * PASO.amansa * w * this.vth) * dt / k; this.th = lim(this.th + this.vth * dt / k, -.5, .5); }
    this.gira(th0 - this.th); const s = sin(this.th), c = cos(this.th), gy = G + ay; m.inercia[0] = -ax * c - gy * s; m.inercia[1] = G - gy * c + ax * s; m.piso.v[0] = -v; m.piso.v[1] = -vy; for (const c of m.cuerpos) if (v || ax || abs(this.vth) > .02) c.despierta(); m.paso(dt); for (const c of m.cuerpos) if (c.x[0] < -40) { m.quita(c); }
    if (this.estado == 'anda') { const q = this.piezas.map(c => this.como(c)); if (q.every(s => s == 'suelo')) { this.estado = 'suelo'; } else { this.listo = abs(this.x - this.V.fin) < PASO.zona && abs(v) < .35 ? this.listo + dt : 0; if (this.listo > PASO.quieto) { this.estado = 'llega'; this.nota = q.every(s => s == 'bien') ? this.t <= this.V.limite ? 'bien' : 'tarde' : q.includes('suelo') ? 'falta' : 'volcado'; } } }
  }
}
