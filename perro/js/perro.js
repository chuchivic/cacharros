// El perro: su cuerpo (cápsulas y huesos), de dónde le sale cada pelo, cómo se mueve y qué humor tiene. No sabe nada de la pantalla.
// Mira hacia +x, y es arriba, +z es su costado izquierdo... el que da a la cámara. Unidad: medio metro.
import { Bulto, azar } from './bulto.js';
import { Pelo } from './pelo.js';
const { sin, cos, PI, min, max, hypot, atan2, exp, abs } = Math, lim = (v, a, b) => v < a ? a : v > b ? b : v, suave = t => { t = lim(t, 0, 1); return t * t * (3 - 2 * t); };
export const H = { suelo: 0, cadera: 1, lomo: 2, pecho: 3, cuello: 4, cabeza: 5, boca: 6, ojI1: 7, ojI2: 8, ojD1: 9, ojD2: 10, cola1: 11, cola2: 12, cola3: 13, pata: 14 }, NH = 15;
export const EJE = { cadera: [-.78, 1.24, 0], lomo: [-.25, 1.26, 0], pecho: [.35, 1.24, 0], cuello: [.66, 1.42, 0], cabeza: [1.06, 1.84, 0], boca: [1.26, 1.82, 0], cola1: [-1.06, 1.4, 0], cola2: [-1.36, 1.6, 0], cola3: [-1.62, 1.9, 0], pata: [-.76, 1.02, .24], oj1: [1.13, 2.13, .25], oj2: [1.1, 1.92, .37] };
const C = (z, ha, hb, a, ra, b, rb, g = 0, q = {}) => ({ zona: z, ha: H[ha], hb: H[hb], a, ra, b, rb, g, L: .36, d: 1, ...q });
const dos = (z, ha, hb, a, ra, b, rb, q) => [1, -1].map(s => C(z, typeof ha == 'string' ? ha : ha[s > 0 ? 0 : 1], typeof hb == 'string' ? hb : hb[s > 0 ? 0 : 1], [a[0], a[1], a[2] * s], ra, [b[0], b[1], b[2] * s], rb, 0, q));
export const CAPS = [
  C('grupa', 'cadera', 'lomo', [-.78, 1.22, 0], .4, [-.25, 1.24, 0], .4, 0, { L: .4 }), C('lomo', 'lomo', 'pecho', [-.25, 1.24, 0], .4, [.38, 1.17, 0], .46, 0, { L: .4 }), C('pecho', 'pecho', 'pecho', [.38, 1.17, 0], .46, [.66, 1.2, 0], .37, 0, { L: .42 }),
  C('cuello', 'pecho', 'cuello', [.58, 1.32, 0], .34, [.86, 1.62, 0], .28, 0, { L: .4 }), C('cuello', 'cuello', 'cabeza', [.86, 1.62, 0], .28, [1.08, 1.86, 0], .25, 0, { L: .34 }),
  C('craneo', 'cabeza', 'cabeza', [1.1, 1.99, 0], .285, [1.3, 1.99, 0], .27, 0, { L: .24, d: 1.2 }), C('hocico', 'cabeza', 'cabeza', [1.42, 1.9, 0], .18, [1.74, 1.86, 0], .13, 0, { L: .16, d: 1.7 }), ...dos('carrillo', 'cabeza', 'cabeza', [1.26, 1.86, .12], .17, [1.4, 1.83, .08], .15, { L: .26, d: 1.2 }),
  C('barba', 'boca', 'boca', [1.34, 1.76, 0], .1, [1.64, 1.72, 0], .075, 1, { L: .2, d: 1.5 }),
  ...dos('mano', 'pecho', 'suelo', [.44, .98, .21], .2, [.5, .4, .25], .115, { L: .26 }), ...dos('mano', 'suelo', 'suelo', [.5, .4, .25], .115, [.53, .12, .26], .11, { L: .2 }), ...dos('pie', 'suelo', 'suelo', [.53, .1, .26], .1, [.68, .09, .26], .1, { L: .12 }),
  ...dos('muslo', 'cadera', ['pata', 'suelo'], [-.8, 1.04, .19], .29, [-.62, .64, .25], .18, { L: .32 }), ...dos('pata', ['pata', 'suelo'], ['pata', 'suelo'], [-.62, .64, .25], .17, [-.95, .4, .26], .105, { L: .24 }), ...dos('pata', ['pata', 'suelo'], ['pata', 'suelo'], [-.95, .4, .26], .105, [-.88, .12, .26], .1, { L: .18 }), ...dos('pie', ['pata', 'suelo'], ['pata', 'suelo'], [-.88, .1, .26], .1, [-.72, .09, .26], .1, { L: .12 }),
  ...[1, -1].flatMap(s => { const n = s > 0 ? ['ojI1', 'ojI2'] : ['ojD1', 'ojD2'], g = s > 0 ? 2 : 3; return [C('oreja', n[0], n[1], [1.12, 2.14, .24 * s], .07, [1.09, 1.94, .37 * s], .085, g, { L: .24, d: 1.4 }), C('oreja', n[1], n[1], [1.09, 1.94, .37 * s], .085, [1.09, 1.7, .4 * s], .07, g, { L: .3, d: 1.4 })]; }),
  C('cola', 'cola1', 'cola2', [-1.04, 1.38, 0], .1, [-1.36, 1.6, 0], .085, 4, { L: .34, d: 1.4 }), C('cola', 'cola2', 'cola3', [-1.36, 1.6, 0], .085, [-1.62, 1.9, 0], .07, 4, { L: .42, d: 1.7 }), C('cola', 'cola3', 'cola3', [-1.62, 1.9, 0], .07, [-1.68, 2.2, 0], .045, 4, { L: .4, d: 1.7 })
].sort((a, b) => a.g - b.g);
export const OJO = [1.475, 2.04, .115], NARIZ = [1.875, 1.9, 0], RO = .08;
// Donde le encanta que le rasquen: en el sistema de su hueso
export const GUSTOS = [{ q: 'oreja', h: 'cabeza', p: [1.0, 2.0, .3], r: .36 }, { q: 'grupa', h: 'cadera', p: [-.95, 1.6, .1], r: .42 }, { q: 'pecho', h: 'pecho', p: [.75, 1.05, .15], r: .4 }];
const ruido = (x, y, z) => .5 + .25 * (sin(x * 5.1 + 2 * sin(z * 3.7)) + sin(y * 6.3 + 1.3 + 2 * sin(x * 2.9)));
const cerca = (p, q, r) => hypot(p[0] - q[0], p[1] - q[1], abs(p[2]) - abs(q[2])) < r;
// El pelo de cada sitio: largo, hacia dónde cae y color
function hebra(q) {
  const c = CAPS[q.cap], [x, y, z] = q.p, s = z < 0 ? -1 : 1; let L = c.L, cae = [-.55, -1, 0], tono = [.86, .73, .53]; let mulle = 1; const osc = [.44, .245, .115], blanco = [.93, .86, .74];
  if (c.zona == 'hocico') { const u = lim((x - 1.4) / .4, 0, 1); L = .17 - .11 * u + (y < 1.86 ? .1 : 0); cae = [-1, y < 1.9 ? -1.1 : -.2, s * .5]; tono = blanco; } else if (c.zona == 'craneo') { L = x > 1.36 ? .13 : .24; cae = x > 1.25 ? [-.2, y > 2.1 ? .5 : -.3, s * 1.4] : [-.8, -.5, s * .8]; } else if (c.zona == 'carrillo') cae = [-.5, -1, s * .25]; else if (c.zona == 'barba') { cae = [.25, -1, 0]; tono = blanco; }
  else if (c.zona == 'oreja') { cae = [-.1, -1, s * .1]; tono = osc; mulle = .3; } else if (c.zona == 'cola') { cae = y > 1.75 ? [-.3, .9, 0] : [-.7, .35, 0]; if (y > 2.05) tono = blanco; } else if (c.zona == 'cuello') { cae = [-.35, -1, 0]; if (x > .85 && y < 1.6 || x > .8 && y < 1.4) tono = blanco; } else if (c.zona == 'pecho') { if (x > .74) tono = blanco; } else if (c.zona == 'pie') { cae = [.3, -1, 0]; tono = blanco; } else if (c.zona == 'mano' || c.zona == 'pata') { cae = [-.25, -1, 0]; if (y < .55) tono = blanco; }
  if ((c.zona == 'lomo' || c.zona == 'grupa' || c.zona == 'muslo') && y > 1.18 + .16 * sin(x * 4 + s) + .1 * ruido(x, y, z)) tono = osc; if (c.zona == 'craneo' && y > 2.02 && abs(z) > .1 && x < 1.42) tono = osc; // la capa del lomo y el antifaz
  // la cara, corta y apartada de los ojos: tienen que verse siempre
  const de = [x - OJO[0], y - OJO[1], abs(z) - OJO[2]], d = hypot(...de); if (c.g == 0 && x > 1.15 && y > 1.7) { mulle = lim((d - .12) * 2.2, .1, 1) * (x > 1.4 ? .5 : 1); if (d < .3) { L = min(L, .05 + max(0, d - .1) * .75); const k = lim((.3 - d) * 5, 0, 1), f = [de[0] - .25, de[1] + .02, de[2] * s]; const l = hypot(...f); cae = cae.map((v, i) => v * (1 - k) + f[i] / l * 1.5 * k); } }
  if (y < .75 && (c.zona == 'lomo' || c.zona == 'pecho')) L *= 1.15; return { L, cae, tono, mulle };
}
const densidad = (p, n, cap) => { const c = CAPS[cap], [x, y] = p; if (cerca(p, OJO, .1) || hypot(x - 1.86, y - 1.89, p[2]) < .085) return 0; if (y < .02 || c.zona == 'barba' && n[1] > .5) return 0; if (c.zona == 'carrillo' && y < 1.74 && n[1] < -.7 && x > 1.34) return .2; return min(1, c.d / 1.7); };

export class Perro {
  constructor({ guias = 640, paso = .055 } = {}) {
    const b = this.b = new Bulto(CAPS, NH, .1); b.malla(paso); const R = azar(7); this.pelo = new Pelo(b, b.siembra(guias, R, (p, n, c) => densidad(p, n, c), true).map(q => ({ ...q, ...hebra(q) })));
    this.t = 0; this.ganas = 0; this.fase = 'calma'; this.tf = 0; this.veces = 0; this.giro = new Float32Array(4); this.giroV = 0; this.mira = [4, 1.6, 5]; this.cab = { y: .5, p: 0, r: 0, vy: 0, vp: 0, vr: 0 }; this.gusto = 0; this.donde = ''; this.placer = 0; this.susto = 0; this.jadeo = 0; this.aire = 0; this.cola = { a: 0, f: 0, alza: .5 }; this.colaA = 0; this.pataK = 0; this.parpa = 0; this.tp = 2; this.ladea = 0; this.agacha = 0; this.tenso = 0; this.ojos = { y: 0, p: 0, abre: 1 }; this.boca = 0; this.lengua = 0; this.contento = 0;
    this.orejas = [1, -1].map(s => ({ s, a: [0, 0], v: [0, 0], b: [0, 0], w: [0, 0], fx: 0, golpe: 0 })); this.cabV = [0, 0, 0]; this.cabP = null; this.sucesos = []; this.mo = 0; this.postura(1 / 60); b.pon(); b.E0.set(b.E1); this.pelo.sigue(); this.pelo.estira(); for (let i = 0; i < 30; i++) { this.postura(1 / 60); b.pon(); this.pelo.paso(1 / 60); }
  }
  pelos(n) { const R = azar(11); return this.b.siembra(n, R, densidad).map(q => ({ ...q, tono: hebra(q).tono })); }
  tonoPiel() { const m = this.b.piel, o = new Float32Array(m.n * 3); for (let i = 0; i < m.n; i++) { const p = [m.P[i * 3], m.P[i * 3 + 1], m.P[i * 3 + 2]]; let c = 0, mejor = 1e9; for (const [k, q] of CAPS.entries()) { if (q.g != m.g[i]) continue; const l = [0, 1, 2].map(f => q.b[f] - q.a[f]), t = lim(l.reduce((s, v, f) => s + v * (p[f] - q.a[f]), 0) / (l.reduce((s, v) => s + v * v, 0) || 1), 0, 1), d = hypot(...p.map((v, f) => v - q.a[f] - l[f] * t)) - q.ra - (q.rb - q.ra) * t; if (d < mejor) { mejor = d; c = k; } } const T = cerca(p, OJO, .115) ? [.1, .06, .045] : p[1] < .04 ? [.12, .09, .08] : hebra({ cap: c, p }).tono; o.set(T, i * 3); } return o; }
  // Barro a manchas: patas, barriga y un par de revolcones
  embarra(R = Math.random) { const p = this.pelo, a = R() * 6; this.lodo = new Float32Array(p.n); for (let g = 0; g < p.n; g++) { const [x, y, z] = [0, 1, 2].map(f => p.P0[g * 3 + f]), r = ruido(x * 1.1 + a, y * 1.2, z * 1.6 + a); let b = lim((1.1 - y) * 1.7, 0, 1) * (.5 + r) + (z > 0 && hypot(x + .5, y - 1.25) < .4 ? 1 : 0) + (z > .1 && hypot(x - .5, y - 1.35) < .26 ? .9 : 0) + (r > .72 ? .7 : 0) + (x > .95 && z > .1 && hypot(x - 1.2, y - 1.98) < .2 ? .8 : 0); if (x > 1.35 || x < -1.25) b *= .3; if (p.N0[g * 3] * .6 + p.N0[g * 3 + 1] * .25 + p.N0[g * 3 + 2] * .77 < .08) b = 0; /* solo donde llega la mano */ this.lodo[g] = b > .28 ? min(1, b) : 0; } p.blando.fill(0); p.hueco.fill(0); p.agua.fill(0); p.gota.fill(0); p.barro.set(this.lodo); p.barro0 = p.barro.reduce((s, v) => s + v, 0) || 1; }
  get limpio() { return 1 - this.pelo.barro.reduce((s, v) => s + v, 0) / (this.pelo.barro0 || 1); }
  mide() { let s = 0; for (const v of this.pelo.mojado) s += v; return this.mo = s / this.pelo.n; }
  gustoEn(p) { for (const g of GUSTOS) for (const s of [1, -1]) { const q = [0, 0, 0]; this.b.punto(H[g.h], [g.p[0], g.p[1], g.p[2] * s], q, 0); if (hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]) < g.r + .12) return g.q; } return ''; }
  // Un punto y una dirección del hueso, en el mundo
  en(h, p) { const q = [0, 0, 0]; this.b.punto(H[h], p, q, 0); return q; }

  // ---------- humor ----------
  // m: { dedo:[x,y,z]|null, frota: velocidad del dedo sobre el pelo, moja: agua que le está cayendo, mojaCara, ocupado }
  vive(dt, m = {}) {
    this.t += dt; this.tf += dt; const mo = this.mide(), toca = m.frota > .4 && m.dedo; const g = toca ? this.gustoEn(m.dedo) : ''; this.donde = g; this.gusto += ((g ? 1 : toca ? .35 : 0) - this.gusto) * (1 - exp(-dt * (g ? 3 : 1.6))); if (g) this.placer += dt; this.susto += ((m.mojaCara ? 1 : 0) - this.susto) * (1 - exp(-dt * (m.mojaCara ? 9 : 2)));
    if (m.dedo) this.mira = m.dedo;
    if (this.fase == 'calma') { // rascarle donde le gusta le quita las ganas; el agua en la cara se las da
      this.ganas += dt * (mo > .025 ? .1 + .22 * min(1, mo * 2) : -.05) + dt * this.susto * .12 - dt * (g ? .13 : 0); this.ganas = max(0, this.ganas); if (!m.quieto && this.ganas > (m.ocupado ? 1 : 1.3) && this.tf > 3) this.pasa('aviso');
    } else if (this.fase == 'aviso') { if (this.tf > (this.veces ? 1.35 : 1.9)) this.pasa('sacude'); } else if (this.fase == 'sacude') { if (this.tf > 1.75) { this.pasa('calma'); this.ganas = 0; this.veces++; } }
  }
  pasa(f) { this.fase = f; this.tf = 0; this.sucesos.push(f); }
  // Cuánto gira cada trozo en la sacudida: una onda que nace en la cabeza y llega a la cola unas décimas después
  onda(retraso, fuerza) { if (this.fase != 'sacude' && !(this.fase == 'calma' && this.veces && this.tf < .5)) return 0; const t = (this.fase == 'sacude' ? this.tf : 1.75 + this.tf) - retraso, d = 1.45; if (t < 0 || t > d) return 0; return fuerza * sin(t * 2 * PI * 4.7) * min(1, t * 3.4) * suave((d - t) / .45); }

  postura(dt) {
    const M = this.b.M, t = this.t, c = this.cab, av = this.fase == 'aviso', sa = this.fase == 'sacude', a = (v, d, k) => v + (d - v) * (1 - exp(-dt * k)); this.tenso = a(this.tenso, av ? 1 : 0, av ? 9 : 14); const T = this.tenso;
    // jadeo y respiración: en el aviso se le corta
    this.jadeo += dt * 2 * PI * (this.contento > .5 ? 3.4 : 2.7) * (1 - T); const jad = (1 - T) * (sa ? 0 : 1), res = sin(this.jadeo) * .006 * jad; this.boca = a(this.boca, sa ? .5 : av ? 0 : .55 + .45 * max(this.gusto, this.contento) - .5 * this.susto, 10); this.lengua = a(this.lengua, this.boca > .35 && !sa ? 1 : sa ? .7 : 0, 7);
    // la cabeza busca lo que mira; en el aviso se queda tiesa y solo mueve los ojos
    const q = this.en('cuello', EJE.cabeza), dx = this.mira[0] - q[0], dy = this.mira[1] - q[1], dz = this.mira[2] - q[2], ym = atan2(dz, dx), pm = atan2(dy, hypot(dx, dz)); let yo = lim(ym * .8, -.2, 1.15), po = lim(pm * .5, -.45, .4), ro = this.gusto * .22 * (this.donde == 'oreja' ? 1.5 : .7) + .05 * sin(t * .9); if (av || sa) { yo = av ? .08 : .3; po = -.1; ro = 0; } if (this.susto > .3) { yo -= .5 * this.susto; po -= .25; }
    for (const [k, v, d] of [['y', 'vy', yo], ['p', 'vp', po], ['r', 'vr', ro]]) { c[v] += ((d - c[k]) * 90 - c[v] * 15) * dt; c[k] += c[v] * dt; }
    const O = this.ojos, yq = av ? .95 : ym - c.y, pq = av ? .1 : pm - c.p; O.y = a(O.y, lim(yq, -.4, av ? .95 : .3), 16); O.p = a(O.p, lim(pq, -.45, .4), 16); this.tp -= dt; if (this.tp < 0) { this.parpa = 1; this.tp = 1.6 + 3.2 * ((t * 7.31) % 1); } this.parpa = max(0, this.parpa - dt * 6.5); O.abre = a(O.abre, sa ? .06 : av ? .72 : lim(1 - this.gusto * (this.donde ? .72 : .2) - this.susto * .85, .06, 1), 12);
    this.agacha = a(this.agacha, sa ? .055 : av ? .03 : this.susto * .03, 8); this.ladea = a(this.ladea, this.gusto * .1 * (this.donde ? 1 : .3), 5); const baja = -this.agacha + res * 1.5;
    // la onda
    const G = [this.onda(0, 1.15), this.onda(.05, .8), this.onda(.12, .98), this.onda(.2, .9), this.onda(.27, .82), this.onda(.36, 1.3)];
    const eje = (h, padre, pv, rx, ry, rz, tx = 0, ty = 0, tz = 0) => { const o = H[h] * 12, p = padre == null ? null : H[padre] * 12, a = cos(rx), b = sin(rx), e = cos(ry), f = sin(ry), g = cos(rz), i = sin(rz); /* Ry·Rz·Rx */ const r = [e * g, -e * i * a + f * b, e * i * b + f * a, i, g * a, -g * b, -f * g, f * i * a + e * b, -f * i * b + e * a], q = [0, 1, 2].map(k => pv[k] - r[k * 3] * pv[0] - r[k * 3 + 1] * pv[1] - r[k * 3 + 2] * pv[2] + [tx, ty, tz][k]); for (let k = 0; k < 3; k++) { const A = p == null ? [k == 0, k == 1, k == 2, 0] : [M[p + k * 4], M[p + k * 4 + 1], M[p + k * 4 + 2], M[p + k * 4 + 3]]; for (let j = 0; j < 3; j++) TMP[k * 4 + j] = A[0] * r[j] + A[1] * r[3 + j] + A[2] * r[6 + j]; TMP[k * 4 + 3] = A[0] * q[0] + A[1] * q[1] + A[2] * q[2] + +A[3]; } M.set(TMP, o); };
    const lad = this.ladea; eje('cadera', null, EJE.cadera, G[4] - lad * (this.donde == 'grupa' ? 1.4 : .4), 0, 0, 0, baja, lad * .3); eje('lomo', 'cadera', EJE.lomo, G[3] - G[4], 0, res * .6); eje('pecho', 'lomo', EJE.pecho, G[2] - G[3], .05 * lad, -res * .6, 0, res);
    const cy = c.y, cp = c.p; eje('cuello', 'pecho', EJE.cuello, G[1] - G[2], -cy * .45, cp * .4 - .12 * T - (sa ? .2 : 0) + .02 * sin(this.jadeo) * jad, 0, 0, 0); eje('cabeza', 'cuello', EJE.cabeza, G[0] - G[1] + c.r, -cy * .55, cp * .6 + .08 * T); eje('boca', 'cabeza', EJE.boca, 0, 0, -.06 - this.boca * .3 - .05 * sin(this.jadeo) * jad * this.boca);
    // las orejas pesan: péndulos colgados de una cabeza que se mueve
    for (const o of this.orejas) this.oreja(o, dt, eje);
    // la cola lo cuenta todo
    const an = this.contento > .3 ? 1 : this.gusto, C2 = this.cola; C2.a = a(C2.a, av || sa ? 0 : .12 + .62 * an - .1 * this.susto, 6); C2.f = a(C2.f, 1.6 + 2.8 * an, 4); C2.alza = a(C2.alza, av ? .75 : .15 + .75 * an - .75 * this.susto - .45 * min(1, this.mo * 1.3), 4); this.colaA += dt * C2.f * 2 * PI; const s = k => C2.a * sin(this.colaA - k), alz = -.95 * (1 - C2.alza); eje('cola1', 'cadera', EJE.cola1, (G[5] - G[4]) * .6, s(0) * .7, -alz * 1.0, 0, 0, 0); eje('cola2', 'cola1', EJE.cola2, (G[5] - G[4]) * .5, s(.7), -alz * .5); eje('cola3', 'cola2', EJE.cola3, 0, s(1.4), -alz * .35);
    // si le rascas la grupa, la pata va sola
    const rasca = this.donde == 'grupa' || this.donde == 'pecho' ? suave((this.gusto - .55) * 3) : 0; this.pataK = a(this.pataK, rasca, 6); const k = this.pataK; eje('pata', null, EJE.pata, 0, 0, k * (.5 + .2 * sin(t * 40)), .1 * k, .12 * k, .05 * k);
  }
  oreja(o, dt, eje) {
    const s = o.s, b1 = s > 0 ? 'ojI1' : 'ojD1', b2 = s > 0 ? 'ojI2' : 'ojD2', o1 = [EJE.oj1[0], EJE.oj1[1], EJE.oj1[2] * s], o2 = [EJE.oj2[0], EJE.oj2[1], EJE.oj2[2] * s], M = this.b.M, h = H.cabeza * 12;
    // aceleración del sitio donde nace, vista desde la cabeza
    const P = this.en('cabeza', o1); if (!o.p || dt <= 0) { o.p = P; o.vp = [0, 0, 0]; } const v = P.map((x, i) => (x - o.p[i]) / max(dt, 1e-4)), A = v.map((x, i) => lim((x - o.vp[i]) / max(dt, 1e-4), -420, 420)); o.p = P; o.vp = v; A[1] += 19.6; const L = [0, 1, 2].map(j => -(M[h + j] * A[0] + M[h + 4 + j] * A[1] + M[h + 8 + j] * A[2])); // la gravedad que nota
    const mo = 1 + this.mo * .8, tenso = this.tenso; for (const [k, ang, w, l, rig] of [[0, 'a', 'v', .42, 26], [1, 'b', 'w', .28, 46]]) { // x: se abre hacia fuera; z: adelante y atrás
      const ab = o[ang][0], ad = o[ang][1], fx = (L[2] * cos(ab) * s + (L[1] + 19.6) * -sin(ab)) / l * .55, fz = L[0] / l * .5, gx = -19.6 * sin(ab) / l * .4; o[w][0] += (fx + gx - ab * rig + (k ? 0 : (tenso * 14 - this.gusto * 3))) * dt / mo; o[w][1] += (fz - ad * (rig + 26) - (k ? 0 : tenso * 10)) * dt / mo; for (const j of [0, 1]) o[w][j] *= exp(-dt * 5.5); const an = o[ang][0]; o[ang][0] += o[w][0] * dt; o[ang][1] += o[w][1] * dt; const lo = k ? -.5 : -.12, hi = k ? 1.1 : 2.1; if (o[ang][0] < lo) { if (!k && o[w][0] < -5) o.golpe = max(o.golpe, -o[w][0]); o[ang][0] = lo; o[w][0] *= -.25; } if (o[ang][0] > hi) { if (!k && o[w][0] > 5) o.golpe = max(o.golpe, o[w][0]); o[ang][0] = hi; o[w][0] *= -.25; } o[ang][1] = lim(o[ang][1], -.7, .7); }
    eje(b1, 'cabeza', o1, -o.a[0] * s, 0, o.a[1]); eje(b2, b1, o2, -o.b[0] * s, 0, o.b[1]);
  }
  paso(dt, m) { this.vive(dt, m); this.postura(dt); this.b.pon(); this.pelo.ritmo = this.fase == 'sacude' || this.veces && this.tf < .8 ? 230 : 120; this.pelo.paso(dt); } // tranquilo, basta con la mitad de pasos: el reposo es el mismo
}
const TMP = new Float32Array(12);
