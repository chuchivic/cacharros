// La receta: el calor, cuándo revienta cada grano, la tapa, volcar en el cubo y contar. Tampoco sabe nada de la pantalla.
import { Fisica, CAZUELA, CUBO, REPOSO, TAPA, MAX } from './fisica.js';
const { min, max, random, sin, cos, PI, exp, sqrt, log, hypot } = Math, lim = (v, a, b) => v < a ? a : v > b ? b : v, normal = () => sqrt(-2 * log(1 - random())) * cos(2 * PI * random()), suave = t => { t = lim(t, 0, 1); return t * t * (3 - 2 * t); };
export const PUNADO = 150, LLENO = 240, FRIA = 22, FUERTE = 262, QUEMADA = .75;

export class Cocina {
  constructor() {
    const f = this.f = new Fisica; this.T = new Float32Array(MAX); this.umbral = new Float32Array(MAX); this.prisa = new Float32Array(MAX); this.tueste = new Float32Array(MAX); this.extra = [this.T, this.umbral, this.prisa, this.tueste];
    this.sucesos = []; f.despierto = i => this.fase == 'sirve' || this.temp > 95 && this.enCaz(i); this.limpia();
  }
  limpia() {
    const f = this.f; f.n = 0; f.cubo = null; f.barre = null; Object.assign(f.caz, { x: 0, y: REPOSO, z: 0, a: 0, s: 0, c: 1 }); Object.assign(f.tapa, { puesta: false, y: 0, a: 0, b: 0, vy: 0, va: 0, vb: 0 });
    this.fase = 'fuego'; this.t = 0; this.dado = false; this.llama = 0; this.temp = 85; this.reventadas = 0; this.ritmo = 0; this.cae = []; this.punados = 0; this.mano = [0, 0]; this.vCaz = [0, 0]; this.tapa = { como: 'fuera', t: 0 }; this.humo = 0; this.cuenta = null; this.guion = 0;
  }
  enCaz(i) { return this.f.dentro(this.f.caz, i); }
  suceso(q, i, k = {}) { const f = this.f; this.sucesos.push({ q, x: f.x[i], y: f.y[i], z: f.z[i], ...k }); }

  // Un puñado cae del bote. La tapa se aparta sola y vuelve
  maiz() { if (this.fase != 'fuego' || this.cae.length > 40 || this.f.n + this.cae.length + PUNADO > MAX) return false; this.punados++; for (let k = 0; k < PUNADO; k++) this.cae.push(.75 + k * .0062 + random() * .05); this.bote = 0; if (this.tapa.como == 'puesta') { this.f.tapa.puesta = false; this.tapa = { como: 'aparta', t: 0 }; } else if (this.tapa.como == 'vuelve') this.tapa = { como: 'aparta', t: max(0, .45 - this.tapa.t * .9) }; /* si estaba volviendo, se da la vuelta */ return true; }
  granea(x, y, z, vx, vy, vz) { const i = this.f.pon(x, y, z, .062 + random() * .016, vx, vy, vz); if (i < 0) return; this.T[i] = FRIA; this.umbral[i] = random() < .035 ? 1e4 : 172 + normal() * 6; this.prisa[i] = .17 + .4 * random() ** 1.5; this.tueste[i] = 0; }

  revienta(i) {
    const f = this.f; f.abierta[i] = 1; f.meta[i] = lim(.192 + normal() * .017, .155, .235); f.despierta(i); const a = random() * 2 * PI, l = 1 + random() * 2.6, tapada = f.oy[i] > .5 ? .55 : 1; f.vy[i] += (6.5 + random() * 6.5) * tapada; f.vx[i] += cos(a) * l; f.vz[i] += sin(a) * l; for (const w of ['wx', 'wy', 'wz']) f[w][i] = normal() * 14;
    this.reventadas++; this.ritmo += 1; this.tueste[i] = random() * .1; this.suceso('pop', i, { dentro: this.enCaz(i) });
  }

  calor(dt) {
    const f = this.f, { T, umbral, prisa, tueste } = this; this.llama += ((this.dado && this.fase == 'fuego' ? 1 : 0) - this.llama) * min(1, dt * 7); this.temp += (FRIA + (FUERTE - FRIA) * this.llama - this.temp) * dt * (this.llama > .5 ? .65 : .32); const P = this.temp, aire = FRIA + .6 * (P - FRIA); this.ritmo *= exp(-dt * 1.1); let humo = 0;
    for (let i = 0; i < f.n; i++) {
      const caz = this.enCaz(i), alFuego = !caz && this.llama > .3 && f.y[i] < .75 && hypot(f.x[i], f.z[i]) < 1.75;
      if (!f.abierta[i]) {
        if (caz) { const y = f.y[i] - f.caz.y; T[i] += f.fondo[i] ? prisa[i] * (P - T[i]) * dt : prisa[i] * (aire * exp(-max(0, y - .3) * 1.2) - T[i]) * dt * .55; if (f.fondo[i] && P > 105 && random() < dt * (P - 100) * .035) { f.vy[i] += 1.2 + random() * 2.4; f.vx[i] += normal() * .5; f.vz[i] += normal() * .5; } } else if (alFuego) T[i] += 90 * dt; else T[i] += (FRIA - T[i]) * dt * .5;
        if (T[i] > umbral[i]) this.revienta(i); else if (T[i] > 195) tueste[i] += dt * .16;
      } else if (caz && P > 150) tueste[i] += (P - 150) / 112 * dt * (f.fondo[i] ? .095 : .05 * exp(-max(0, f.y[i] - f.caz.y - .3) * 2.2)); else if (alFuego) tueste[i] += dt * .5;
      if (tueste[i] > QUEMADA) { if (tueste[i] < 1.3 && (caz && P > 150 || alFuego)) { humo++; if (random() < dt * 1.3) this.suceso('humo', i); } if (tueste[i] - dt * .5 <= QUEMADA && !(this.avisada > this.t - 1)) { this.avisada = this.t; this.suceso('quema', i); } }
    } this.humo += (humo - this.humo) * min(1, dt * 3);
  }

  pasoTapa(dt) {
    const K = this.tapa, T = this.f.tapa, C = this.f.caz; K.t += dt;
    if (K.como == 'fuera' && this.punados == 1 && !this.perdida && this.fase == 'fuego' && !this.cae.length && this.f.n) { K.como = 'vuelve'; K.t = 0; }
    if (K.como == 'quita' && K.t > 1.1) K.como = 'fuera';
    if (K.como == 'aparta' && !this.cae.length && K.t > .5) { K.como = 'vuelve'; K.t = 0; }
    if (K.como == 'vuelve' && K.t > .5) { K.como = 'puesta'; Object.assign(T, { puesta: true, y: .02, a: .012, b: -.01, vy: -2, va: 0, vb: 0 }); }
    if (K.como == 'puesta' && T.y > .62) { T.puesta = false; this.perdida = true; K.como = 'vuela'; K.t = 0; K.p = [C.x, C.y + CAZUELA.h + T.y, C.z]; const s = T.a > 0 ? -1 : 1; K.v = [s * 6.5, 15, -.5]; K.g = [T.b, 0, -T.a]; K.w = [2, 0, s * -4.5]; this.sucesos.push({ q: 'tapa' }); }
    if (K.como == 'vuela') { K.v[1] -= 30 * dt; for (let a = 0; a < 3; a++) { K.p[a] += K.v[a] * dt; K.g[a] += K.w[a] * dt; } if (K.t > 1.25) { K.como = 'fuera'; this.sucesos.push({ q: 'tapaCae' }); } }
  }

  // Volcar: el cubo entra por la derecha, la cazuela sube, se vuelca encima y vuelve a su sitio
  sirve() { if (this.fase != 'fuego' || this.cae.length) return false; this.fase = 'sirve'; this.guion = 0; this.dado = false; const f = this.f; if (f.tapa.puesta) { f.tapa.puesta = false; } if (this.tapa.como != 'vuela' && this.tapa.como != 'fuera') this.tapa = { como: 'quita', t: 0 }; f.despiertaTodo(); this.van = new Set; for (let i = 0; i < f.n; i++) if (this.enCaz(i)) this.van.add(f.id[i]); return true; }
  mueve(h) {
    const f = this.f, C = f.caz;
    if (this.fase == 'fuego') { for (const [k, a] of [['x', 0], ['z', 1]]) { this.vCaz[a] += ((this.mano[a] - C[k]) * 260 - this.vCaz[a] * 26) * h; C[k] += this.vCaz[a] * h; } return; }
    if (this.fase != 'sirve') return; const t = this.guion += h, B = this.sitio ?? [1.45, 1.55], F = this.fin ?? [1.25, 3.45], ade = suave((t - 5.1) / 1.1);
    f.cubo ??= f.vaso(CUBO, 9, .07, B[1]); f.cubo.x = B[0] + (F[0] - B[0]) * ade + (1 - suave((t - .3) / .9)) ** 1.5 * 6; f.cubo.z = B[1] + (F[1] - B[1]) * ade; // lleno, el cubo se adelanta y deja sitio
    // sube, se vuelca, se endereza subiendo, vuelve por arriba y baja recta. «bajo» es lo que cuelga por debajo de su centro, asa incluida: así nunca roza el cubo
    const vuelve = suave((t - 4.9) / .8), sube = suave(t / .8), baja = suave((t - 6) / .8), a = (suave((t - .85) / 2.3) * 1.75 + suave((t - 2.7) / 1) * .55) * (1 - vuelve), S = sin(a), K = cos(a), r = CAZUELA.r1, H = CAZUELA.h, golpe = t > 3.5 && t < 4.7 ? max(0, sin((t - 3.5) * 5 * PI)) * .14 : 0;
    const bajo = min(-2.56 * S + min(.7 * K, .96 * K), -(r + CAZUELA.t) * S + H * K, -(CAZUELA.r0 + CAZUELA.t) * S - CAZUELA.t * K), Y = CUBO.h + .22 - bajo + golpe, X = B[0] - .75 - (r * K + H * S) * .97, k = sube * (1 - suave((t - 5.1) / .8)); C.x = X * k; C.z = B[1] * k; C.y = REPOSO + (Y - REPOSO) * sube * (1 - baja); C.a = a;
  }
  guia(dt) { // lo que cae hacia el cubo se junta un poco: es ayuda, no física
    const f = this.f, B = f.cubo; if (this.fase != 'sirve' || !B || this.guion < 1) return; for (let i = 0; i < f.n; i++) if (f.y[i] > 2.2 && this.van.has(f.id[i]) && f.x[i] > B.x - 1.7) { const k = f.y[i] > B.y + CUBO.h - .1 ? 1 : 0; if (!k) continue; const dx = f.x[i] - B.x, dz = f.z[i] - B.z, l = hypot(dx, dz); if (l > .75) { f.vx[i] -= dx / l * 34 * dt * (l - .5); f.vz[i] -= dz / l * 42 * dt * (l - .5); } }
  }
  recuento() { const f = this.f, B = f.cubo, c = { buenas: 0, quemadas: 0, duras: 0, fuera: 0 }; for (let i = 0; i < f.n; i++) if (B && f.dentro(B, i)) c[!f.abierta[i] ? 'duras' : this.tueste[i] > QUEMADA ? 'quemadas' : 'buenas']++; else if (f.abierta[i]) c.fuera++; c.lleno = min(100, Math.round(c.buenas / LLENO * 100)); return c; }

  recoge() { if (this.fase != 'fin') return false; this.fase = 'recoge'; this.guion = 0; this.f.despiertaTodo(); this.f.barre = { x: -this.f.pared.x - .5, v: 13 }; return true; }

  paso(dt) {
    const f = this.f; this.t += dt; if (this.bote != null) { this.bote += dt; if (this.bote > 2.4) this.bote = null; }
    for (let k = 0; k < this.cae.length; k++) if ((this.cae[k] -= dt) <= 0) { this.cae.splice(k--, 1); const a = random() * 2 * PI, l = random() * .22; this.granea(-.35 + cos(a) * l, 3.3 + random() * .35, sin(a) * l, 1 + normal() * .7, -5, normal() * .8); }
    this.calor(dt); this.pasoTapa(dt); this.guia(dt); if (f.barre) { f.barre.x += f.barre.v * dt; if (f.cubo) f.cubo.x += 15 * dt; }
    f.paso(dt, h => this.mueve(h)); for (let i = f.n - 1; i >= 0; i--) if (f.y[i] < -2 || f.barre && f.x[i] > f.pared.x + 1.2) f.quita(i, this.extra);
    if (this.fase == 'sirve' && this.guion > 6.9) { this.fase = 'fin'; this.cuenta = this.recuento(); this.sucesos.push({ q: 'fin' }); }
    if (this.fase == 'recoge' && (this.guion += dt) > .95) { this.perdida = false; this.limpia(); this.sucesos.push({ q: 'limpia' }); }
  }
}
export { CAZUELA, CUBO, REPOSO, TAPA };
