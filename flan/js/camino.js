// El viaje del camarero, sin pantalla: la bandeja, el pasillo y lo que cuenta como llegar.
// Todo se ve desde la bandeja, que está siempre en el origen: lo que corre es el mundo, y sus acelerones les llegan a los postres como inercia.
import { Cuerpo, Mundo, PLATO, G } from './fisica.js';
const { min, max, abs, sin, cos, sign, hypot, PI } = Math, lim = (v, a, b) => v < a ? a : v > b ? b : v, suave = u => { u = lim(u, 0, 1); return u * u * u * (10 + u * (6 * u - 15)); };
export const BANDEJA = { r: 1.55, fondo: .07, hondo: 1.3, borde: .13 }, ALTO = 3.1; // la bandeja, y a qué altura del suelo va
export const PASO = { v: 9, a: 34, vence: .013, muneca: 10, amansa: .32, tira: 6, suelta: 9, bota: .035, zona: 1.25, quieto: .55 }; // velocidad y acelerón máximos · lo que se vence la bandeja, lo deprisa que vuelve y lo que tarda en pararse · lo que obedece · cómo frena si se suelta · el bote al andar · la meta y lo que hay que parar en ella
// escalones: [dónde, cuánto sube] · puertas: [dónde, cada cuánto va y viene, por dónde empieza] · gatos: dónde cruzan · tira: lo que obedece, si no es lo normal
export const VIAJES = [
  { piezas: ['flan'], fin: 56, escalones: [], limite: 14, tira: 4.4 },
  { piezas: ['flan', 'flan'], fin: 68, escalones: [[17, -.5], [33, .5], [50, -.5]], limite: 20 },
  { piezas: ['gelatina'], fin: 62, escalones: [], puertas: [[20, 6, .1], [42, 5.2, .55]], limite: 23 },
  { piezas: ['pudin', 'flan', 'gelatina'], fin: 70, escalones: [[48, -.45]], gatos: [22, 60], limite: 24 },
];
export const PUERTA = { z: -2.35, largo: 3.3, abre: 1.42, muelle: 6, amansa: .7, pega: .42 }, GATO = { ve: 12, anda: 3.6, sienta: 1.5, z0: -5.1 };
// La puerta va y viene sola, movida por un muelle. No es una pared: se puede empujar, pero el golpe se lo lleva la bandeja
class Puerta {
  constructor([x, cada, fase]) { this.x = x; this.cada = cada; this.t = cada * fase; this.a = this.meta(); this.va = 0; }
  meta() { return PUERTA.abre * Math.tanh(2 * sin(2 * PI * this.t / this.cada)) / .964; }
  paso(dt) { this.t += dt; const w = PUERTA.muelle; for (let i = 0; i < 4; i++) { this.va += (w * w * (this.meta() - this.a) - 2 * PUERTA.amansa * w * this.va) * dt / 4; this.a += this.va * dt / 4; } }
  // Si toca una bandeja que está en x y va a v, devuelve lo que se aparta y su velocidad nueva
  choca(x, v) {
    const X = x - this.x, Z = -PUERTA.z, s = sin(this.a), c = cos(this.a), u = lim(X * s + Z * c, 0, PUERTA.largo), dx = X - u * s, dz = Z - u * c, d = hypot(dx, dz), R = BANDEJA.r + .09; if (d >= R) return null;
    const lado = abs(dx) > .02 ? sign(dx) : -sign(v) || 1, vs = u * c * this.va, rel = v - vs, hondo = min(.3, (R - d) * d / max(.25, abs(dx))); let f = 0; if (rel * lado < 0) { f = abs(rel); v -= rel * PUERTA.pega; if (abs(c) > .15) this.va = lim(this.va + rel * .9 / (u * c || 1), -14, 14); } this.a -= lado * hondo * .5 / max(1, u); return { x: x + lado * hondo * .6, v, f };
  }
}
// El gato espera junto a la pared, cruza cuando te ve venir y se sienta en medio
class Gato {
  constructor(x) { this.x = x; this.z = GATO.z0; this.hace = 'espera'; this.t = 0; this.sentado = 1; }
  paso(dt, x) {
    this.t += dt; const va = (q) => { this.hace = q; this.t = 0; }; if (this.hace == 'espera' && x > this.x - GATO.ve) va('cruza'); else if (this.hace == 'cruza') { this.z += GATO.anda * dt; if (this.z > -.1) va('sienta'); } else if (this.hace == 'sienta' && this.t > GATO.sienta) va('sigue'); else if (this.hace == 'sigue') this.z += GATO.anda * dt; else if (this.hace == 'huye') this.z += 9 * dt;
    this.sentado += ((this.hace == 'espera' || this.hace == 'sienta' ? 1 : 0) - this.sentado) * min(1, dt * 9);
  }
  estorba() { return abs(this.z) < .85 && this.hace != 'huye'; }
}
export class Viaje {
  constructor(n) {
    Object.assign(PLATO, BANDEJA); const V = this.V = VIAJES[n], m = this.m = new Mundo; this.n = n; m.paredes = null; m.resbala = .35; m.pringue = .05; m.piso = { en: x => (this.suelo(this.x + x) - ALTO - this.y - x * sin(this.th)) / cos(this.th), v: [0, 0, 0] };
    this.x = this.y = this.vx = this.vy = this.ax = this.th = this.vth = this.fase = this.t = this.listo = 0; this.estado = 'sale'; this.sucesos = []; this.brinco = 0; this.puertas = (V.puertas || []).map(p => new Puerta(p)); this.gatos = (V.gatos || []).map(x => new Gato(x));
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
    for (const p of this.puertas) { p.paso(dt); const c = p.choca(this.x + v * dt, v); if (c) { if (c.f > 1) this.sucesos.push({ q: 'puerta', f: c.f }); v = c.v; this.ax *= .5; this.x = c.x - v * dt; } }
    for (const g of this.gatos) { const antes = g.hace; g.paso(dt, this.x); if (antes == 'espera' && g.hace == 'cruza') this.sucesos.push({ q: 'sale el gato', f: 1 }); if (g.estorba() && abs(this.x + v * dt - g.x) < .95 && (g.x - this.x) * v > 0) { this.sucesos.push({ q: 'gato', f: abs(v) }); g.hace = 'huye'; g.t = 0; v *= -.25; this.ax = 0; this.brinco = 1; } }
    const ax = (v - this.vx) / dt; this.vx = v; this.x += v * dt; this.brinco = max(0, this.brinco - dt * 4); const antes = this.fase; this.fase += v * dt * 2.1; if ((antes / PI | 0) != (this.fase / PI | 0)) this.sucesos.push({ q: 'pisa', f: abs(v) / PASO.v });
    const y = this.nivel(this.x) + PASO.bota * min(1, abs(v) / 2) / max(1, v * v / 4) * sin(this.fase * 2) + .1 * sin(this.brinco * PI) ** 2, vy = (y - this.y) / dt, ay = (vy - this.vy) / dt; this.y = y; this.vy = vy;
    // la bandeja va sobre una mano: con el acelerón se vence hacia atrás y tarda en volver. Inclinada, el peso tira de lado
    const w = PASO.muneca, k = 4, th0 = this.th; for (let i = 0; i < k; i++) { this.vth += (w * w * (lim(ax, -60, 60) * PASO.vence - this.th) - 2 * PASO.amansa * w * this.vth) * dt / k; this.th = lim(this.th + this.vth * dt / k, -.5, .5); }
    this.gira(th0 - this.th); const s = sin(this.th), c = cos(this.th), gy = G + ay; m.inercia[0] = -ax * c - gy * s; m.inercia[1] = G - gy * c + ax * s; m.piso.v[0] = -v; m.piso.v[1] = -vy; for (const c of m.cuerpos) if (v || ax || abs(this.vth) > .02) c.despierta(); m.paso(dt); for (const c of m.cuerpos) if (c.x[0] < -40) { m.quita(c); }
    if (this.estado == 'anda') { const q = this.piezas.map(c => this.como(c)); if (q.every(s => s == 'suelo')) { this.estado = 'suelo'; } else { this.listo = abs(this.x - this.V.fin) < PASO.zona && abs(v) < .35 ? this.listo + dt : 0; if (this.listo > PASO.quieto) { this.estado = 'llega'; this.nota = q.every(s => s == 'bien') ? this.t <= this.V.limite ? 'bien' : 'tarde' : q.includes('suelo') ? 'falta' : 'volcado'; } } }
  }
}
