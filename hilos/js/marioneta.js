// La marioneta: piezas de madera, juntas con topes y siete hilos. Aquí no hay ninguna animación: lo único que la mueve son los hilos.
import { Mundo } from './fisica.js';
import { clamp, mix, suave, hacia } from './util.js';
const G = Math.PI / 180;
export const PERSONAJE = { madera: { nombre: 'Aprendiz', masa: 1, freno: 1 } };
// Hilos: qué dedo tira (−1 = la muñeca), cuánto recorre y dónde está el dedo respecto a la mano (x hacia el lado del pulgar en −, z hacia delante)
export const HILOS = [
  { id: 'manoP', dedo: 0, tira: .52, x: -.27, z: .14, flojo: .05, k: 60, tope: 2.4 }, { id: 'rodP', dedo: 1, tira: .2, x: -.075, z: .17, flojo: .015, k: 170, tope: 4.6 }, { id: 'cabeza', dedo: 2, tira: .17, x: 0, z: .03, flojo: .004, k: 260, tope: 14 },
  { id: 'rodM', dedo: 3, tira: .2, x: .075, z: .17, flojo: .015, k: 170, tope: 4.6 }, { id: 'manoM', dedo: 4, tira: .52, x: .27, z: .14, flojo: .05, k: 60, tope: 2.4 }, { id: 'homP', dedo: -1, tira: 0, x: -.115, z: -.01, flojo: 0 }, { id: 'homM', dedo: -1, tira: 0, x: .115, z: -.01, flojo: 0 },
];
export const ALTO = 1.78;      // altura de la mano sobre las tablas en reposo

export class Marioneta {
  constructor(P = PERSONAJE.madera, x = 0, M = new Mundo()) {
    this.P = P; this.M = M; const m = P.masa, f = P.freno, c = (n, y, masa, caja, X = 0, Z = 0) => M.cuerpo(n, [x + X, y, Z], masa * m, caja), B = this.b = {}, J = this.j = {};
    B.cadera = c('cadera', .485, .17, [.17, .1, .11]); B.pecho = c('pecho', .635, .24, [.2, .2, .12]); B.cabeza = c('cabeza', .885, .15, [.17, .22, .17], 0, .005);
    for (const s of [-1, 1]) { const k = s < 0 ? 'P' : 'M';      // P: lado del pulgar; M: lado del meñique
      B['brazo' + k] = c('brazo', .635, .04, [.05, .16, .05], s * .135); B['mano' + k] = c('mano', .47, .055, [.05, .2, .05], s * .135); B['muslo' + k] = c('muslo', .355, .075, [.07, .2, .07], s * .055); B['pierna' + k] = c('pierna', .155, .06, [.06, .2, .06], s * .055); B['pie' + k] = c('pie', .025, .075, [.07, .05, .15], s * .055, .025);
      J['hombro' + k] = M.junta(B.pecho, B['brazo' + k], [x + s * .125, .705, 0], { freno: .0022 * f, cono: [{ eje: 'y', g: 172 }] }); J['codo' + k] = M.junta(B['brazo' + k], B['mano' + k], [x + s * .135, .56, 0], { bisagra: [-2, 138], freno: .0014 * f });
      J['ingle' + k] = M.junta(B.cadera, B['muslo' + k], [x + s * .055, .455, 0], { cono: [{ eje: 'x', g: 24 }], flex: [-22, 112], freno: .0045 * f }); J['rodilla' + k] = M.junta(B['muslo' + k], B['pierna' + k], [x + s * .055, .255, 0], { bisagra: [-132, 0], freno: .0035 * f }); J['tobillo' + k] = M.junta(B['pierna' + k], B['pie' + k], [x + s * .055, .05, 0], { bisagra: [-28, 32], freno: .0022 * f });
      const p = B['pie' + k]; this['pies' + k] = [[-.03, -.05], [.03, -.05], [-.03, .075], [.03, .075]].map(([a, b]) => M.contacto(p, [a, -.025, b], 0, 1));
      M.contacto(B['muslo' + k], [0, -.1, .01], .035, .6); M.contacto(B['mano' + k], [0, -.085, 0], .03, .5); M.contacto(B['brazo' + k], [0, -.075, 0], .025, .5); M.contacto(B.pecho, [s * .09, .07, 0], .05, .7); M.contacto(B.cadera, [s * .05, -.01, -.02], .055, .8);
      M.pares.push({ a: B['mano' + k], la: [0, -.085, 0], b: B.pecho, l0: [0, -.12, 0], l1: [0, .06, 0], r: .115 }, { a: B['mano' + k], la: [0, .06, 0], b: B.pecho, l0: [0, -.12, 0], l1: [0, .06, 0], r: .105 }, { a: B['mano' + k], la: [0, -.085, 0], b: B.cabeza, l0: [0, -.02, 0], l1: [0, .03, 0], r: .115 }); }
    J.cintura = M.junta(B.cadera, B.pecho, [x, .535, 0], { cono: [{ eje: 'y', g: 24 }, { eje: 'x', g: 26 }], freno: .012 * f }); J.cuello = M.junta(B.pecho, B.cabeza, [x, .755, 0], { cono: [{ eje: 'y', g: 40 }, { eje: 'x', g: 60 }], freno: .006 * f });
    M.contacto(B.cabeza, [0, .03, 0], .09, .5); M.pares.push({ a: B.musloP, la: [0, -.09, 0], b: B.musloM, l0: [0, -.09, 0], l1: [0, .05, 0], r: .066 }, { a: B.pieP, la: [0, 0, .02], b: B.pieM, l0: [0, 0, -.04], l1: [0, 0, .06], r: .068 });
    const ata = { cabeza: [B.cabeza, [0, .115, 0]], homP: [B.pecho, [-.115, .085, -.01]], homM: [B.pecho, [.115, .085, -.01]], rodP: [B.musloP, [0, -.085, .035]], rodM: [B.musloM, [0, -.085, .035]], manoP: [B.manoP, [0, -.06, .02]], manoM: [B.manoM, [0, -.06, .02]] };
    this.h = HILOS.map(d => { const [b, l] = ata[d.id], h = M.hilo({ b, l, d, id: d.id, da: 1 / ((d.k || 420) * m), tope: (d.tope || 60) * m, amort: d.dedo < 0 ? 9 : 14 }), p = b.punto(l), C = this.cima(d, { x, y: ALTO, ali: 0, cab: 0, gir: 0 }, 0); h.cima = [...C]; h.largo = Math.hypot(C[0] - p[0], C[1] - p[1], C[2] - p[2]) + d.flojo - (d.dedo < 0 ? .011 * m : 0); h.l0 = h.largo; return h; });
    this.mano = { x, y: ALTO, ali: 0, cab: 0, gir: 0, tira: [0, 0, 0, 0, 0] }; this.obj = structuredClone(this.mano); this.ant = structuredClone(this.mano); this.agarre = 1; this.sujeta = true; this.ayuda = 1; this.gir = 0; this.vx = 0; this.resto = 0; this.est = { pasos: 0, buenos: 0, x0: x, avance: 0, tiempo: 0, enPie: 1, racha: 0 }; this.pie = { P: { aire: 0, x, tiro: 0 }, M: { aire: 0, x, tiro: 0 } }; this.ult = null; this.eventos = [];
  }
  // dónde está la yema de cada hilo, colgada de la cruceta invisible que es la mano
  cima(d, m, tira) { const g = m.gir, X = d.x, Z = d.z, a = m.ali * G, c = m.cab * G, y = tira * d.tira + X * Math.sin(a) + Z * Math.sin(c); return [m.x + X * Math.cos(g) * Math.cos(a) + Z * Math.sin(g), m.y + y, -X * Math.sin(g) + Z * Math.cos(g)]; }
  // mano: { x, y, ali, cab, gui, tira[5] } en unidades de escena; sujeta: hay mano
  manda(mano, sujeta = true) { Object.assign(this.obj, mano); this.sujeta = sujeta; }
  avanza(dt) {      // dt de pantalla; la física va siempre a 600 pasos por segundo
    this.resto = Math.min(this.resto + dt, .05); const T = 1 / 120, n = Math.floor(this.resto / T); this.resto -= n * T; Object.assign(this.ant, this.mano, { tira: [...this.mano.tira] });
    for (let i = 0; i < n; i++) { const q = 1 / (n - i), m = this.mano, o = this.obj; for (const k of ['x', 'y', 'ali', 'cab']) m[k] += (o[k] - m[k]) * q; for (let f = 0; f < 5; f++) m.tira[f] += (o.tira[f] - m.tira[f]) * q; this.tic(T, 5); }
    return n;
  }
  tic(T, sub) {
    const m = this.mano, B = this.b, M = this.M, a = this.ayuda, h = T / sub;
    // al soltarla se desploma; al volver la mano, los hilos se recogen poco a poco
    this.agarre = this.sujeta ? Math.min(1, this.agarre + T / 1.7) : Math.max(0, this.agarre - T / .16); const ag = suave(0, 1, this.agarre);
    // la cruceta gira hacia donde va: una marioneta anda de frente, no de lado
    const v = (m.x - (this.xp ?? m.x)) / T; this.xp = m.x; this.vx = hacia(this.vx, v, T, .16); const quiere = clamp(1.15 * Math.sign(this.vx) * suave(.07, .3, Math.abs(this.vx)) + (this.obj.gui || 0) * G * .8, -1.25, 1.25); this.gir = hacia(this.gir, quiere, T, Math.abs(quiere) > Math.abs(this.gir) ? .22 : .8); m.gir = this.gir;
    for (const H of this.h) { const d = H.d, C = this.cima(d, m, d.dedo < 0 ? 0 : m.tira[d.dedo]); for (let i = 0; i < 3; i++) { H.cimaV[i] = clamp((C[i] - H.cima[i]) / T, -9, 9); H.p0 = H.p0 || [...H.cima]; H.p0[i] = H.cima[i]; H.p1 = C; } H.flojo = (1 - ag) * 1.1; }
    for (let s = 1; s <= sub; s++) {
      for (const H of this.h) for (let i = 0; i < 3; i++) H.cima[i] = H.p0[i] + (H.p1[i] - H.p0[i]) * s / sub;
      this.sosten(m, a, ag, h); M.paso(h);
    }
    this.mira(T, ag);
  }
  // Fuerzas suaves: lo que la cruceta orienta (siempre) y la ayuda al equilibrio (a, de 1 a 0)
  sosten(m, a, ag, h) {
    const B = this.b; for (const b of this.M.c) { b.f[0] = b.f[1] = b.f[2] = b.t[0] = b.t[1] = b.t[2] = 0; } if (ag < .01) { for (const k of ['P', 'M']) { this.j['rodilla' + k].muelle = 0; this.j['ingle' + k].muelle = 0; this.j['tobillo' + k].muelle = 0; } return; }
    const g = m.gir, inX = m.ali * G * .9, inZ = -m.cab * G * .8, P = this.P.masa, arriba = [-Math.sin(inX), Math.cos(inX) * Math.cos(inZ), 0], u = [arriba[0] * Math.cos(g) + Math.sin(inZ) * Math.sin(g), arriba[1], -arriba[0] * Math.sin(g) + Math.sin(inZ) * Math.cos(g)];
    const endereza = (b, k, c, kg) => { const y = b.eje([0, 1, 0]), z = b.eje([0, 0, 1]), t = b.t, e = [y[1] * u[2] - y[2] * u[1], y[2] * u[0] - y[0] * u[2], y[0] * u[1] - y[1] * u[0]]; for (let i = 0; i < 3; i++) t[i] += (k * e[i] - c * b.w[i]) * ag * P; let d = g - Math.atan2(z[0], z[2]); d = Math.atan2(Math.sin(d), Math.cos(d)); t[1] += (kg * d - kg * .12 * b.w[1]) * ag * P; };
    endereza(B.pecho, .95 * a + .02, .022 * a + .003, .16); endereza(B.cadera, .5 * a, .014 * a + .002, .13); endereza(B.cabeza, .16 * a + .05, .007 * a + .002, .05);
    const c = (1.7 * a + .15) * P * ag, w = [clamp(this.vx, -3, 3), 0, 0]; for (const b of [B.pecho, B.cadera]) { b.f[0] -= c * (b.v[0] - w[0]) * .5; b.f[2] -= c * b.v[2] * .5 + (1.2 * a + .3) * ag * P * b.x[2]; b.f[1] -= .5 * c * b.v[1] * .5; }
    for (const [k, r, i] of [['P', 1, 1], ['M', 3, 3]]) { const libre = 1 - suave(.06, .3, m.tira[i]); this.j['rodilla' + k].muelle = (.12 * a + .004) * libre * ag * P; this.j['ingle' + k].muelle = (.1 * a + .004) * libre * ag * P; this.j['tobillo' + k].muelle = (.03 * a + .012) * ag * P; }
  }
  // Mira lo que pasa: pisadas, si está en pie, avance
  mira(T, ag) {
    const e = this.est, B = this.b; e.tiempo += T; e.enPie = hacia(e.enPie, B.pecho.eje([0, 1, 0])[1] > .75 && B.cadera.x[1] > .36 ? 1 : 0, T, .3);
    for (const k of ['P', 'M']) { const F = this.pie[k], b = B['pie' + k], toca = this['pies' + k].some(p => p.toca); F.tiro = Math.max(F.tiro - T * 1.5, this.mano.tira[k === 'P' ? 1 : 3]); if (!toca) { F.aire += T; F.alto = Math.max(F.alto || 0, b.x[1] - .025); } else { if (F.aire > .07 && F.alto > .02) { const d = b.x[0] - F.x, bien = this.ult !== k && Math.abs(d) > .03 && F.tiro > .2 && ag > .9; e.pasos++; if (bien) { e.buenos++; e.racha++; } else e.racha = Math.max(0, e.racha - 1); this.ult = k; this.eventos.push({ tipo: 'paso', k, d, bien, v: Math.min(2, F.alto * 6) }); } if (F.aire > 0) { F.x = b.x[0]; F.alto = 0; } F.aire = 0; } }
  }
  get x() { return this.b.cadera.x[0]; }
}
