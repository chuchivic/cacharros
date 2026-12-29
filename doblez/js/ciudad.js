// La ciudad quieta: calles, casas, árboles y puentes en una sola malla plana, que dobla pliegue.js.
// Cada punto lleva aF = (a lo largo, a lo alto, tipo, semilla) y las ventanas, tejas y baldosas se pintan en el sombreador.
import * as THREE from 'three';
import { C, L, FIN, W, SUELO, pliega, U, dobla, tramos, GLSL } from './pliegue.js';
const LISO = 0, FACHADA = 1, HOJA = 2, TEJA = 3, LUZ = 4, AGUA = 5, ACERA = 6, DAMERO = 7, HIERBA = 8, CORTE = 9;

// Azoteas donde se puede saltar. x: carril; s: sitio; techo: altura
export const ALTO = 31, SALTO = 6.5;
export const TORRES = {
  ada: { x: -13.5, s: 121.5, color: '#e8553a', c2: '#fff1d6' }, bruno: { x: -13.5, s: 218.5, color: '#2f6fb5', c2: '#fdf3dc' },
  abuela: { x: -13.5, s: 381.5, color: '#e9a92c', c2: '#fff6e2' }, pasarela: { x: 13.5, s: 381.5, color: '#e9a92c', c2: '#fff6e2' }, vecina: { x: 13.5, s: 60, color: '#2f9a6b', c2: '#fdf3dc' },
  // la calle de los tejados, por donde se escapa el gato
  rosa: { x: 53.5, s: 121.5, color: '#d8607e', c2: '#fff1e4' }, morada: { x: 53.5, s: 218.5, color: '#7d5ba6', c2: '#fbf0e6' }, turquesa: { x: 53.5, s: 381.5, color: '#2b9aa0', c2: '#fdf3dc' },
};
const XB = [[-66, -41], [-31, -8], [8, 31], [41, 66]], SB = [[4, 31.75], [40.75, 68.5], [77.5, 105.25], [114.25, 142], [198, 230.5], [239.5, 272], [328, 358], [367, 397], [406, 436]];
export const CALLES = [-36, 0, 36];

let semilla = 7; const az = () => { semilla = semilla + 0x6D2B79F5 | 0; let t = Math.imul(semilla ^ semilla >>> 15, 1 | semilla); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const entre = (a, b) => a + az() * (b - a), uno = l => l[az() * l.length | 0];
const col = new THREE.Color();

export class Obra {
  constructor() { this.p = []; this.n = []; this.c = []; this.f = []; this.i = []; }
  // cuatro puntos en orden contrario al reloj, vistos desde fuera
  cara(a, b, c, d, color, tipo = LISO, uv = [0, 0, 1, 1], sem = 0) {
    const k = this.p.length / 3, e = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], g = [d[0] - a[0], d[1] - a[1], d[2] - a[2]];
    let n = [e[1] * g[2] - e[2] * g[1], e[2] * g[0] - e[0] * g[2], e[0] * g[1] - e[1] * g[0]]; const l = Math.hypot(...n) || 1; n = n.map(v => v / l); col.set(color);
    [a, b, c, d].forEach((q, j) => { this.p.push(...q); this.n.push(...n); this.c.push(col.r, col.g, col.b); this.f.push(j == 0 || j == 3 ? uv[0] : uv[2], j < 2 ? uv[1] : uv[3], tipo, sem); });
    this.i.push(k, k + 1, k + 2, k, k + 2, k + 3);
  }
  // caja recta: x0..x1, y0..y1, s0..s1. op.t tipo de las paredes, op.tapa color de arriba, op.tt su tipo
  caja(x0, x1, y0, y1, s0, s1, color, { t = LISO, tapa = color, tt = LISO, sem = 0, pisos = 1, paso = 1.9, abajo = false } = {}) {
    const z0 = -s0, z1 = -s1, nx = Math.max(1, Math.round((x1 - x0) / paso)), nz = Math.max(1, Math.round((s1 - s0) / paso));
    this.cara([x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0], color, t, [0, 0, nx, pisos], sem); this.cara([x1, y0, z1], [x0, y0, z1], [x0, y1, z1], [x1, y1, z1], color, t, [0, 0, nx, pisos], sem + .13);
    this.cara([x1, y0, z0], [x1, y0, z1], [x1, y1, z1], [x1, y1, z0], color, t, [0, 0, nz, pisos], sem + .29); this.cara([x0, y0, z1], [x0, y0, z0], [x0, y1, z0], [x0, y1, z1], color, t, [0, 0, nz, pisos], sem + .41);
    this.cara([x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1], tapa, tt, [x0, s0, x1, s1], sem); if (abajo) this.cara([x0, y0, z1], [x1, y0, z1], [x1, y0, z0], [x0, y0, z0], color);
  }
  // caja partida a lo largo, para lo que cruza un doblez
  tira(x0, x1, y0, y1, l, color, op = {}) { for (let j = 0; j < l.length - 1; j++) this.caja(x0, x1, y0, y1, l[j], l[j + 1], color, { ...op, abajo: true }); }
  plano(x0, x1, y, s0, s1, color, t = LISO) { this.cara([x0, y, -s0], [x1, y, -s0], [x1, y, -s1], [x0, y, -s1], color, t, [x0, s0, x1, s1]); }
  tejado(x0, x1, y, h, s0, s1, color) { // a cuatro aguas, con alero
    const v = .5; x0 -= v; x1 += v; s0 -= v; s1 += v; const a = (x1 - x0) / 2, b = (s1 - s0) / 2, m = Math.min(a, b), mx = (x0 + x1) / 2, ms = (s0 + s1) / 2, rx = a - m * .85, rs = b - m * .85, l = Math.hypot(m, h);
    const A = [x0, y, -s0], B = [x1, y, -s0], D = [x1, y, -s1], E = [x0, y, -s1], a1 = [mx - rx, y + h, -ms + rs], b1 = [mx + rx, y + h, -ms + rs], d1 = [mx + rx, y + h, -ms - rs], e1 = [mx - rx, y + h, -ms - rs];
    this.cara(A, B, b1, a1, color, TEJA, [x0, 0, x1, l]); this.cara(D, E, e1, d1, color, TEJA, [x0, 0, x1, l]); this.cara(B, D, d1, b1, color, TEJA, [s0, 0, s1, l]); this.cara(E, A, a1, e1, color, TEJA, [s0, 0, s1, l]); if (rx > .2 && rs > .2) this.cara(a1, b1, d1, e1, color, TEJA);
  }
  // cualquier geometría de three, ya colocada en plano
  mete(g, color, tipo = LISO, sem = 0) { g = g.index ? g : g; const k = this.p.length / 3, P = g.attributes.position, Q = g.attributes.normal; col.set(color); for (let j = 0; j < P.count; j++) { this.p.push(P.getX(j), P.getY(j), P.getZ(j)); this.n.push(Q.getX(j), Q.getY(j), Q.getZ(j)); this.c.push(col.r, col.g, col.b); this.f.push(P.getX(j), P.getY(j), tipo, sem); }
    if (g.index) for (const q of g.index.array) this.i.push(k + q); else for (let j = 0; j < P.count; j++) this.i.push(k + j); }
  cil(x, y0, y1, s, r0, r1, color, seg = 8, tipo = LISO, sem = 0) { this.mete(new THREE.CylinderGeometry(r1, r0, y1 - y0, seg, 1).translate(x, (y0 + y1) / 2, -s), color, tipo, sem); }
  bola(x, y, s, r, color, tipo = LISO, det = 1, ay = 1) { this.mete(new THREE.IcosahedronGeometry(r, det).scale(1, ay, 1).translate(x, y, -s), color, tipo, az()); }
  geo() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.setAttribute('aF', new THREE.Float32BufferAttribute(this.f, 4)); g.setIndex(this.i); return g; }
}

const MUROS = ['#f3e3c6', '#efd2a8', '#e9b48f', '#dd9a7c', '#f6ecd9', '#cfdcd9', '#e6c36f', '#d9826a', '#f0dcd0', '#b9cbd6', '#e8d6b4', '#c96f55'], TEJAS = ['#c4603c', '#b5522f', '#cc7347', '#a84a30', '#bd6a48'], TERRAZAS = ['#c9b79c', '#b8a68e', '#d6c8b0', '#b98a6a', '#a9b0ad'], VERDES = ['#5c8a3a', '#74993f', '#476f38', '#8aa644', '#3f7a4c'], TOLDOS = ['#d9402e', '#1f7a68', '#e6a424', '#2b5c9e', '#f2ead8'];

function arbol(o, x, y, s, k = 1) { const h = entre(1.6, 2.4) * k; o.cil(x, y, y + h, s, .22 * k, .16 * k, '#6b4a34', 5); const c = uno(VERDES); o.bola(x, y + h + 1.1 * k, s, 1.65 * k, c, HOJA, 1, 1.05); o.bola(x + entre(-.9, .9) * k, y + h + 1.9 * k, s + entre(-.9, .9) * k, 1.1 * k, c, HOJA, 1); }
function cipres(o, x, y, s, k = 1) { o.mete(new THREE.ConeGeometry(.75 * k, 5.4 * k, 7).translate(x, y + 2.9 * k, -s), '#33603c', HOJA, az()); }

// Lo que hay en las azoteas: es lo que más se ve cuando la ciudad se te pone encima
function azotea(o, x0, x1, y, s0, s1) {
  const p = .25, h = .75, c = uno(['#efe2cb', '#e2cdb0', '#d9d4c7']), w = x1 - x0, l = s1 - s0;
  o.caja(x0, x1, y, y + h, s0, s0 + p, c); o.caja(x0, x1, y, y + h, s1 - p, s1, c); o.caja(x0, x0 + p, y, y + h, s0, s1, c); o.caja(x1 - p, x1, y, y + h, s0, s1, c);
  const hx = entre(x0 + 1, x1 - 3.4), hs = az() < .5 ? s0 + .8 : s1 - 3.2; o.caja(hx, hx + 2.4, y, y + 2.1, hs, hs + 2.4, uno(MUROS), { tapa: '#b9a68c' }); o.caja(hx + .8, hx + 1.6, y, y + 1.6, hs - .05, hs + 2.45, '#6d4a3a');
  const otra = hs < (s0 + s1) / 2 ? s1 - l * .42 : s0 + .6, q = az(), mx = (x0 + x1) / 2;
  if (q < .28) { const a = x0 + 1, b = x1 - 1, z = otra + l * .2; for (const x of [a, b]) o.cil(x, y, y + 1.9, z, .07, .07, '#8b8478', 4); let x = a + .3; while (x < b - .8) { const n = entre(.6, 1.2); o.caja(x, x + n, y + 1.75 - entre(.8, 1.2), y + 1.8, z - .03, z + .03, uno(['#ffffff', '#f4d35e', '#e4572e', '#76b1c9', '#f7f0e0', '#e79ab0'])); x += n + .15; } }
  else if (q < .45) { o.caja(mx - 2, mx + 2, y, y + .12, otra + .3, otra + 2.8, '#6e9a48', { tt: HIERBA }); for (let i = 0; i < 4; i++) o.bola(mx - 1.6 + i * 1.05, y + .5, otra + entre(.8, 2.2), .5, uno(VERDES), HOJA); }
  else if (q < .58) { o.caja(mx - 1.9, mx + 1.9, y, y + .35, otra + .3, otra + 2.6, '#f4efe2', { tapa: '#3fb6c4', tt: AGUA }); o.caja(mx - 2.8, mx - 2.1, y, y + .3, otra + .5, otra + 2, '#f2ead8'); }
  else if (q < .74) { o.cil(mx, y + .9, y + 2.7, otra + 1.4, 1.05, 1.05, '#a9764c', 10); o.mete(new THREE.ConeGeometry(1.2, .7, 10).translate(mx, y + 3.05, -otra - 1.4), '#7d5336'); for (const [a, b] of [[-.7, -.7], [.7, -.7], [-.7, .7], [.7, .7]]) o.cil(mx + a, y, y + .9, otra + 1.4 + b, .08, .08, '#5f5850', 4); }
  else if (q < .87) { const t = uno(TOLDOS); o.mete(new THREE.ConeGeometry(1.7, .7, 8).translate(mx, y + 2.3, -otra - 1.4), t); o.cil(mx, y, y + 2.3, otra + 1.4, .06, .06, '#efe7d6', 4); o.cil(mx, y, y + .8, otra + 1.4, .55, .55, '#efe7d6', 8); }
  else for (let i = 0; i < 3; i++) o.caja(mx - 2 + i * 1.4, mx - 1 + i * 1.4, y, y + .8, otra + .6, otra + 1.5, '#cfd2d0');
  if (az() < .5) { const a = entre(x0 + .6, x1 - .6), b = entre(s0 + .6, s1 - .6); o.cil(a, y, y + 2.8, b, .04, .04, '#55524e', 4); o.caja(a - .7, a + .7, y + 2.5, y + 2.56, b - .03, b + .03, '#55524e'); o.caja(a - .5, a + .5, y + 2.15, y + 2.2, b - .03, b + .03, '#55524e'); }
}
function casa(o, techos, x0, x1, s0, s1, f, calleX) {
  const P = 2.4, h = f * P, c = uno(MUROS), sem = az() * 50 + 1, w = x1 - x0, l = s1 - s0, y = .3; techos.push({ x0, x1, s0, s1, h: h + y + 2 });
  o.caja(x0, x1, y, y + h, s0, s1, c, { t: FACHADA, pisos: f, sem, tapa: uno(TERRAZAS), tt: DAMERO });
  const v = .22; if (az() < .6) o.caja(x0 - v, x1 + v, y + h - .3, y + h, s0 - v, s1 + v, '#f4ead6', { tapa: '#d8c8ac' });
  if (az() < .5) { o.tejado(x0, x1, y + h, Math.min(w, l) * .27, s0, s1, uno(TEJAS)); if (az() < .7) { const a = entre(x0 + 1.5, x1 - 1.5), b = entre(s0 + 1.5, s1 - 1.5); o.caja(a - .4, a + .4, y + h, y + h + 2.4, b - .4, b + .4, '#e3cfae', { tapa: '#5b3a2c' }); } }
  else azotea(o, x0, x1, y + h, s0, s1);
  // toldos de las tiendas, en la acera
  if (az() < .75) { const t = uno(TOLDOS), a = s0 + entre(.6, 1.2), b = s1 - entre(.6, 1.2), k = calleX > 0 ? x1 : x0, e = calleX > 0 ? 1.3 : -1.3; const A = [k, y + 2.15, -a], B = [k, y + 2.15, -b], D = [k + e, y + 1.65, -b], E = [k + e, y + 1.65, -a]; e > 0 ? o.cara(E, D, B, A, t) : o.cara(D, E, A, B, t); e > 0 ? o.cara(A, B, D, E, t) : o.cara(B, A, E, D, t); }
}
function torre(o, techos, t) {
  const { x, s, color, c2 } = t, r = 4.5, f = 12, y = .3, h = ALTO - y; techos.push({ x0: x - r, x1: x + r, s0: s - r, s1: s + r, h: ALTO, torre: true });
  o.caja(x - r - .5, x + r + .5, y, 3.2, s - r + .02, s + r - .02, c2, { t: FACHADA, pisos: 1, sem: 3 }); o.caja(x - r, x + r, y, ALTO, s - r, s + r, color, { t: FACHADA, pisos: f, sem: 61 + x * .01 + s, tapa: '#f1e0c0', tt: DAMERO });
  for (const a of [-1, 1]) for (const b of [-1, 1]) o.caja(x + a * r - .45, x + a * r + .45, y, ALTO + .4, s + b * r - .45, s + b * r + .45, c2);
  o.caja(x - r - .6, x + r + .6, ALTO - 1, ALTO - .3, s - r - .6, s + r + .6, c2); for (const k of [8, 15.5, 23]) o.caja(x - r - .2, x + r + .2, k, k + .35, s - r - .2, s + r + .2, c2);
  // azotea: barandilla, una diana de baldosa y macetas
  for (const a of [-1, 1]) { o.caja(x - r, x + r, ALTO + .75, ALTO + .9, s + a * r - .08, s + a * r + .08, c2); o.caja(x + a * r - .08, x + a * r + .08, ALTO + .75, ALTO + .9, s - r, s + r, c2); for (let k = -3; k <= 3; k += 1.5) { o.caja(x + k - .05, x + k + .05, ALTO, ALTO + .8, s + a * r - .05, s + a * r + .05, c2); o.caja(x + a * r - .05, x + a * r + .05, ALTO, ALTO + .8, s + k - .05, s + k + .05, c2); } }
  [[3.3, color], [2.6, c2], [1.9, color], [1.1, c2]].forEach(([q, c], i) => o.mete(new THREE.CircleGeometry(q, 28).rotateX(-Math.PI / 2).translate(x, ALTO + .04 + i * .03, -s), c));
  for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { o.cil(x + a * 3.7, ALTO, ALTO + .6, s + b * 3.7, .35, .5, '#b5623f', 7); o.bola(x + a * 3.7, ALTO + 1.05, s + b * 3.7, .65, uno(VERDES), HOJA); }
}
function parque(o, x0, x1, s0, s1, tipo) {
  const mx = (x0 + x1) / 2, ms = (s0 + s1) / 2, y = .3;
  if (tipo == 'plaza') { // iglesia con cúpula
    o.plano(x0, x1, y + .03, s0, s1, '#dfcba6', DAMERO); const w = 5; o.caja(mx - w, mx + w, y, 9, ms - 7, ms + 8, '#f3e2c2', { t: FACHADA, pisos: 2, paso: 3.4, sem: 90 }); o.tejado(mx - w, mx + w, 9, 2.6, ms + 2, ms + 8, '#b5522f'); o.cil(mx, 9, 11.6, ms - 1.5, 4.1, 4.1, '#f7ecd4', 16); o.mete(new THREE.SphereGeometry(4.1, 18, 9, 0, 7, 0, Math.PI / 2).translate(mx, 11.6, -ms + 1.5), '#3f8f8b'); o.cil(mx, 15.5, 17.2, ms - 1.5, .6, .5, '#f7ecd4', 8); o.mete(new THREE.ConeGeometry(.7, 1.4, 8).translate(mx, 17.9, -ms + 1.5), '#3f8f8b');
    for (const a of [-7.6, 7.6]) for (const b of [-9, -4, 1, 6]) arbol(o, mx + a, y, ms + b, .8); return { x0: mx - w, x1: mx + w, s0: ms - 7, s1: ms + 8, h: 18.6 }; }
  if (tipo == 'campo') { o.plano(x0, x1, y + .03, s0, s1, '#b7633f'); o.plano(mx - 7, mx + 7, y + .07, ms - 10, ms + 10, '#5f9a45', HIERBA); const l = '#f7f4e6', e = .13; for (const q of [-9.4, 0, 9.4]) o.plano(mx - 6.4, mx + 6.4, y + .13, ms + q - e, ms + q + e, l); for (const q of [-6.4, 6.4]) o.plano(mx + q - e, mx + q + e, y + .13, ms - 9.4, ms + 9.4, l); o.mete(new THREE.RingGeometry(2, 2.25, 24).rotateX(-Math.PI / 2).translate(mx, y + .13, -ms), l);
    for (const q of [-9.4, 9.4]) { for (const a of [-1.6, 1.6]) o.cil(mx + a, y, y + 1.7, ms + q, .08, .08, '#ffffff', 4); o.caja(mx - 1.6, mx + 1.6, y + 1.6, y + 1.75, ms + q - .07, ms + q + .07, '#ffffff'); } for (const q of [-8.6, 8.6]) for (let i = 0; i < 3; i++) o.caja(mx + q + (q > 0 ? i : -i) * .8 - .4, mx + q + (q > 0 ? i : -i) * .8 + .4, y, y + .5 + i * .5, ms - 6, ms + 6, '#e8dcc4'); return null; }
  o.plano(x0, x1, y + .03, s0, s1, '#7fa24c', HIERBA); o.plano(mx - .9, mx + .9, y + .07, s0, s1, '#e2cd9f'); o.plano(x0, x1, y + .08, ms - .9, ms + .9, '#e2cd9f');
  o.mete(new THREE.CircleGeometry(4.6, 26).rotateX(-Math.PI / 2).translate(mx, y + .12, -ms), '#e9dcc0'); o.mete(new THREE.CircleGeometry(3.7, 26).rotateX(-Math.PI / 2).translate(mx, y + .2, -ms), '#3fa9b8', AGUA); o.cil(mx, y, y + 1.6, ms, .5, .3, '#f1e6cf', 8); o.cil(mx, y + 1.5, y + 1.8, ms, 1, 1.3, '#f1e6cf', 10);
  for (let i = 0; i < 26; i++) { const a = entre(x0 + 1.5, x1 - 1.5), b = entre(s0 + 1.5, s1 - 1.5); if (Math.hypot(a - mx, b - ms) < 6 || Math.abs(a - mx) < 2 || Math.abs(b - ms) < 2) continue; az() < .25 ? cipres(o, a, y, b, .9) : arbol(o, a, y, b, entre(.8, 1.2)); } return null;
}

const arco = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => a + (b - a) * i / n);

export function ciudad(limita) {
  const o = new Obra(), techos = [], farolas = [], torres = Object.values(TORRES);
  const toca = (x0, x1, s0, s1) => torres.some(t => x0 < t.x + 5.6 && x1 > t.x - 5.6 && s0 < t.s + 5.6 && s1 > t.s - 5.6);
  const ESPECIAL = { '0,1': 'parque', '3,2': 'plaza', '0,3': 'campo', '3,0': 'campo', '2,5': 'parque', '2,4': 'plaza', '0,5': 'campo', '1,6': 'plaza', '0,7': 'parque', '2,8': 'parque', '3,8': 'plaza' };
  XB.forEach(([x0, x1], i) => SB.forEach(([s0, s1], j) => {
    o.caja(x0, x1, 0, .3, s0, s1, '#d8c7a8', { tapa: '#dccbad', tt: ACERA }); const e = ESPECIAL[i + ',' + j], b = 2.1;
    if (e) { const t = parque(o, x0 + b, x1 - b, s0 + b, s1 - b, e); if (t) techos.push(t); }
    else { const X0 = x0 + b, X1 = x1 - b, S0 = s0 + b, S1 = s1 - b, n = S1 - S0 > 25 ? 3 : S1 - S0 > 21 ? 3 : 2, cortes = [S0]; for (let q = 1; q < n; q++) cortes.push(S0 + (S1 - S0) * q / n + entre(-1, 1)); cortes.push(S1); const fondo = (X1 - X0) * .4;
      for (const lado of [0, 1]) for (let q = 0; q < n; q++) { const a = lado ? X1 - fondo : X0, c = a + fondo, d = cortes[q], g = cortes[q + 1]; if (toca(a, c, d, g)) continue; let f = 3 + (az() * 3.4 | 0); const cand = { x0: a, x1: c, s0: d, s1: g }; while (f && limita({ ...cand, h: f * 2.4 + 4.6 })) f--; if (!f) { o.plano(a, c, .36, d, g, '#7fa24c', HIERBA); if (!limita({ ...cand, h: 5 })) for (let q = 0; q < 3; q++) arbol(o, entre(a + 1, c - 1), .36, entre(d + 1, g - 1), .7); else for (let q = 0; q < 4; q++) o.bola(entre(a + 1, c - 1), .7, entre(d + 1, g - 1), .7, uno(VERDES), HOJA); continue; } casa(o, techos, a, c, d, g, f, lado ? 1 : -1); }
      for (let q = 0; q < 3; q++) { const a = (X0 + X1) / 2, c = S0 + (S1 - S0) * (q + .5) / 3; if (!toca(a - 1.5, a + 1.5, c - 1.5, c + 1.5)) az() < .3 ? cipres(o, a, .3, c, 1.1) : arbol(o, a, .3, c, 1); } o.plano(X0 + fondo, X1 - fondo, .34, S0, S1, '#8aa158', HIERBA); }
    // árboles y farolas en las aceras
    for (const x of [x0 + .8, x1 - .8]) for (let s = s0 + 3; s < s1 - 1; s += 7) { if (Math.abs(x) < 9 && torres.some(t => Math.sign(t.x) == Math.sign(x) && Math.abs(t.s - s) < 6)) continue; if ((s - s0 | 0) % 2) farola(o, farolas, x, .3, s); else arbol(o, x, .3, s, .62); }
  }));
  torres.forEach(t => torre(o, techos, t));
  // la pasarela entre las dos torres de la abuela
  { const a = TORRES.abuela, y = ALTO; o.caja(-9, 9, y - .7, y - .05, a.s - 1.5, a.s + 1.5, '#fff1d6', { tapa: '#d9402e', abajo: true }); for (const q of [-1.45, 1.45]) { o.caja(-9, 9, y + .75, y + .9, a.s + q - .07, a.s + q + .07, '#fff6e2'); for (let x = -8; x < 9; x += 2) o.caja(x - .05, x + .05, y, y + .8, a.s + q - .05, a.s + q + .05, '#fff6e2'); } }
  // el mirador de la punta: césped y bancos, todo bajo, para que las dos puntas puedan juntarse
  for (const [a, b] of [[-66, -9], [9, 66]]) { o.caja(a, b, 0, .3, 440, 457, '#d8c7a8', { tapa: '#dccbad', tt: ACERA }); o.plano(a + 2, b - 2, .34, 442, 455, '#7fa24c', HIERBA); for (let x = a + 5; x < b - 3; x += 7) { o.bola(x, .8, 446, .8, uno(VERDES), HOJA); o.caja(x + 2, x + 5, .3, .8, 450, 451, '#a9764c'); } }
  // paseo del borde, marcas de la calzada y pasos de cebra
  const PASO = 9, largos = []; for (let s = 0; s < FIN - 1; s += PASO) largos.push(s);
  for (const s of largos) { if (C.some(c => s > c - 9 && s < c + L + 1)) continue; for (const x of [-36, 36]) o.plano(x - .1, x + .1, .07, s + 2, s + 5, '#f2e6c8'); for (const x of [-3.9, 3.9]) o.plano(x - .1, x + .1, .07, s + 2, s + 5, '#f2e6c8'); for (const x of [-68, 68]) if (!((s / 9 | 0) % 2) && s > 12 && s < FIN - 20) arbol(o, x * 1.02, .05, s + 4, .85); }
  const vias = l => { for (const x of [-2.3, -1.1, 1.1, 2.3]) o.tira(x - .07, x + .07, .02, .1, l, '#8d8a86'); };
  vias([0, 50, 100, 150]); for (const c of C) vias(arco(c, c + L, 26)); vias([190, 235, 280]); vias([320, 365, 410, FIN]);
  SB.forEach(([s0, s1]) => { for (const s of [s0 - 1.6, s1 + 1.6]) { if (s < 2 || s > FIN - 2 || C.some(c => s > c - 9 && s < c + L + 9)) continue; for (const c of CALLES) { const w = c ? 4.6 : 7.4; for (let x = c - w; x < c + w; x += 1.25) if (c || Math.abs(Math.abs(x + .3) - 1.7) > 1) o.plano(x, x + .65, .075, s - .9, s + .9, '#f4ecd8'); } } });
  // muelles, puentes y barandillas de los ríos
  for (const c of C) { const o0 = c + 5, o1 = c + L - 5, l = arco(o0 - 1, o1 + 1, 24);
    for (const x of CALLES) { const w = x ? 6 : 9.6; o.tira(x - w, x + w, -.9, .02, l, '#e6cfa6', { tapa: '#6a6470' }); for (const q of [-1, 1]) { const a = x + q * (w - 1.1), b = x + q * w; o.tira(Math.min(a, b), Math.max(a, b), 0, .25, l, '#e9d8b6'); const z = x + q * w; o.tira(z - .22, z + .22, 0, 1.05, l, '#f1e2c4'); for (let k = 0; k < l.length; k += 4) { o.cil(z, 0, 1.7, l[k], .35, .3, '#f7ecd4', 6); if (k % 8 == 4) farola(o, farolas, z, 1.5, l[k], 2.1); } }
      for (const k of [o0 + 8, (o0 + o1) / 2, o1 - 8]) o.caja(x - w + .4, x + w - .4, -2.6, -.8, k - 1, k + 1, '#cdb48b'); }
    for (const [s, d] of [[o0 - 1, -1], [o1 + 1, 1]]) { for (const [a, b] of [[-W, -42], [-30, -9.6], [9.6, 30], [42, W]]) { o.caja(a, b, 0, .9, s - .2, s + .2, '#f1e2c4'); for (let x = a + 3; x < b - 1; x += 7) { arbol(o, x, 0, s + d * 2.6, .8); if (x + 3.5 < b) farola(o, farolas, x + 3.5, .02, s + d * 1.2, 2.6); } } }
    for (let i = 0; i < 7; i++) { const x = entre(-70, 70), s = c + entre(11, L - 11); if (CALLES.some(k => Math.abs(k - x) < 12)) continue; barca(o, x, s); } }
  return { geo: o.geo(), techos, farolas };
}
function farola(o, l, x, y, s, h = 2.9) { o.cil(x, y, y + h, s, .09, .06, '#3b3f45', 5); o.bola(x, y + h + .15, s, .26, '#fff0c8', LUZ, 0); l.push(x, y + h + .15, -s); }
function barca(o, x, s) { const g = new THREE.SphereGeometry(1, 10, 5, 0, 7, Math.PI / 2, Math.PI / 2).scale(1.9, .8, .75).translate(x, -1.75, -s); o.mete(g, uno(TOLDOS)); o.caja(x - 1.5, x + 1.5, -2.1, -1.95, s - .5, s + .5, '#8d5f3d'); o.caja(x - .2, x + .2, -1.95, -1.65, s - .55, s + .55, '#e8d3a4'); }

// El suelo y el canto de la hoja: asfalto arriba, capas de tierra a los lados y roca debajo
export function suelo() {
  const o = new Obra(), l = [0]; for (const c of C) { const a = l.at(-1); for (let i = 1; i <= 12; i++) l.push(a + (c - a) * i / 12); for (let i = 1; i <= 32; i++) l.push(c + L * i / 32); } const l0 = C[1] + L; for (let i = 1; i <= 12; i++) l.push(l0 + (FIN - l0) * i / 12);
  const rio = s => C.some(c => s > c + 5 - .01 && s < c + L - 5 + .01);
  for (let j = 0; j < l.length - 1; j++) { const a = l[j], b = l[j + 1], m = (a + b) / 2, y = rio(m) ? -3.2 : 0, B = -SUELO;
    o.cara([-W, y, -a], [W, y, -a], [W, y, -b], [-W, y, -b], rio(m) ? '#3d4a4a' : '#6a6470', y ? LISO : 10, [-W, a, W, b]);
    o.cara([W, B, -a], [W, B, -b], [W, y, -b], [W, y, -a], '#a8714c', CORTE, [a, B, b, y]); o.cara([-W, B, -b], [-W, B, -a], [-W, y, -a], [-W, y, -b], '#a8714c', CORTE, [b, B, a, y]);
    o.cara([-W, B, -b], [W, B, -b], [W, B, -a], [-W, B, -a], '#5b4038', CORTE, [-W, b * .1 - 30, W, a * .1 - 30]); }
  for (const c of C) for (const [s, d] of [[c + 5, 1], [c + L - 5, -1]]) d > 0 ? o.cara([W, -3.2, -s], [-W, -3.2, -s], [-W, 0, -s], [W, 0, -s], '#cdb48b') : o.cara([-W, -3.2, -s], [W, -3.2, -s], [W, 0, -s], [-W, 0, -s], '#cdb48b');
  o.cara([-W, -SUELO, 0], [W, -SUELO, 0], [W, 0, 0], [-W, 0, 0], '#a8714c', CORTE, [-W, -SUELO, W, 0]); o.cara([W, -SUELO, -FIN], [-W, -SUELO, -FIN], [-W, 0, -FIN], [W, 0, -FIN], '#a8714c', CORTE, [-W, -SUELO, W, 0]);
  return o.geo();
}

const COLOR = /* glsl */`
int k=int(vF.z+.5); vec2 q=vF.xy; float se=floor(vF.w*32.+.5)/32.;
if(k==1){ vec2 c=floor(q), f=fract(q), w=max(fwidth(q),vec2(1e-4)); float lejos=smoothstep(.22,.6,max(w.x,w.y)), h=azar(c+se*7.), h2=azar(c*1.7+se*3.+9.);
  #define CAJA(a,b,c2,d) (smoothstep(a-w.x,a+w.x,f.x)*smoothstep(b+w.x,b-w.x,f.x)*smoothstep(c2-w.y,c2+w.y,f.y)*smoothstep(d+w.y,d-w.y,f.y))
  vec3 muro=diffuseColor.rgb*(.93+.1*ruido(q*3.+se)), contra=mix(vec3(.16,.36,.30),mix(vec3(.17,.30,.46),vec3(.48,.24,.16),step(.66,fract(se*3.1))),step(.33,fract(se*3.1)));
  float baja=step(q.y,1.), marco=CAJA(.25,.75,.16,.86), hueco=CAJA(.30,.70,.20,.82), hojas=(CAJA(.10,.27,.17,.85)+CAJA(.73,.90,.17,.85))*step(.35,fract(se*5.7)), tienda=CAJA(.06,.94,.08,.72);
  float on=step(h,mix(.05,.72,osc)); vec3 cris=mix(vec3(.10,.15,.20),vec3(.42,.52,.60),clamp(vN.y*.5+.25+.35*h2,0.,1.)), calida=mix(vec3(1.,.62,.26),vec3(1.,.84,.55),h2);
  vec3 g=mix(muro,vec3(.95,.90,.80),marco*(1.-baja)); g=mix(g,contra*(.8+.2*step(.5,fract(q.y*14.))),hojas*(1.-baja)); g=mix(g,cris,mix(hueco,tienda,baja));
  g=mix(g,vec3(.23,.21,.22),step(.5,h2)*(1.-baja)*CAJA(.18,.82,.12,.17)); g=mix(g,contra*1.2,baja*smoothstep(.78,.80,f.y));
  g=mix(g,mix(muro,cris,.24),lejos); diffuseColor.rgb=g*mix(.72,1.,smoothstep(0.,.8,q.y));
  float luz=mix(hueco,tienda,baja)*max(on,baja*step(.25,h)*smoothstep(.2,.6,osc)); luz=mix(luz,.22*osc,lejos); brillo=calida*luz*mix(.5,1.5,osc)*(.75+.5*f.y); }
else if(k==2){ diffuseColor.rgb*=.78+.5*ruido(vP.xz*2.3+vP.y*3.); }
else if(k==3){ vec2 w=fwidth(q); float a=abs(fract(q.x*1.7)-.5)*2., b=fract(q.y*1.5); diffuseColor.rgb*=mix(.70+.38*a-.18*step(b,.16),.86,smoothstep(.15,.5,max(w.x*1.7,w.y*1.5)))*(.85+.3*azar(floor(q*vec2(1.7,1.5)))); }
else if(k==4){ brillo=vec3(1.,.78,.45)*mix(.1,2.6,smoothstep(.15,.6,osc)); }
else if(k==5){ diffuseColor.rgb*=.85+.4*smoothstep(.45,.8,ruido(vP.xz*1.6+uTiempo*.7)); brillo=vec3(.1,.5,.6)*osc*.8; }
else if(k==6){ vec2 f=abs(fract(vP.xz*.9)-.5), w=fwidth(vP.xz)*.9; diffuseColor.rgb*=mix(1.-.13*smoothstep(.44,.48,max(f.x,f.y)),.96,smoothstep(.2,.5,max(w.x,w.y))); }
else if(k==7){ vec2 c=floor(q*.85); diffuseColor.rgb*=mix(.9+.14*mod(c.x+c.y,2.),.97,smoothstep(.3,.7,fwidth(q.x)*.85)); }
else if(k==8){ diffuseColor.rgb*=.82+.36*ruido(q*2.1); }
else if(k==9){ float y=q.y+1.1*ruido(vec2(q.x*.12,1.))-.5; vec3 g=mix(vec3(.36,.22,.17),vec3(.66,.43,.27),smoothstep(-4.6,-4.2,y)); g=mix(g,vec3(.80,.60,.38),smoothstep(-2.6,-2.3,y)); g=mix(g,vec3(.42,.38,.40),smoothstep(-.7,-.55,q.y)); diffuseColor.rgb=g*(.75+.45*ruido(vec2(q.x*.5,q.y*2.))); }
else if(k==10){ diffuseColor.rgb*=.86+.2*ruido(vP.xz*.35)+.06*ruido(vP.xz*4.);
  // el río del que se va a doblar se ilumina
  }
`;
export const COLOR_COMUN = COLOR;
export const material = op => pliega(new THREE.MeshLambertMaterial({ vertexColors: true }), { color: COLOR, ...op });
export const profundidad = op => pliega(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }), op);

// Los dos ríos. Corren a lo ancho, brillan con el sol y se caen por los bordes
export function rios(sol) {
  const g = new THREE.Group(), geo = []; const mat = new THREE.ShaderMaterial({ uniforms: { ...U, uSol: { value: sol } }, vertexShader: `${GLSL}\nvarying vec3 vP,vN,vM; varying float vC; void main(){ float a; vP=position; vec3 w=doblar(position,a); vN=girar(vec3(0,1,0),a); vM=w; vC=cielo(-position.z); gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }`,
    fragmentShader: `${GLSL}\nvarying vec3 vP,vN,vM; varying float vC; uniform vec3 uSol; float h(vec2 p){return fract(sin(dot(p,vec2(12.9,78.2)))*4375.5);} float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float ola(vec2 p){ return n(p*vec2(.32,.8)-vec2(uTiempo*.9,0))*.6+n(p*vec2(.9,2.)-vec2(uTiempo*1.5,uTiempo*.2))*.3; }
void main(){ vec2 p=vP.xz; float e=.25,a=ola(p),dx=ola(p+vec2(e,0))-a,dz=ola(p+vec2(0,e))-a; float osc=clamp(max(1.15-vC*1.25,uNoche),0.,1.); vec3 v=normalize(cameraPosition-vM), N=normalize(vN+vec3(-dx*.9,0,-dz*.9)); float fr=pow(1.-max(dot(N,v),0.),3.);
 vec3 r=reflect(-v,N), ref=mix(mix(vec3(.95,.62,.45),vec3(.45,.66,.92),clamp(r.y*1.3+.35,0.,1.)),vec3(.05,.07,.18),uNoche); vec3 c=mix(vec3(.05,.24,.28),vec3(.10,.42,.44),a)*mix(.35,1.,vC); c=mix(c,ref*mix(.45,1.,vC),.22+.6*fr); c+=vec3(1.,.8,.5)*pow(max(dot(r,uSol),0.),60.)*1.6*(1.-uNoche)*vC;
 c+=vec3(1.,.65,.3)*osc*smoothstep(.62,.8,n(p*vec2(1.2,.25)+vec2(0,uTiempo*.4)))*.35; float s=-vP.z, k=s<${C[1] - 40}.?uAgarra.x:uAgarra.y; c+=vec3(1.,.72,.25)*k*(.25+.5*smoothstep(.5,.9,a+.2)); gl_FragColor=vec4(c,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }` });
  const o = new Obra(); for (const c of C) { const l = arco(c + 5, c + L - 5, 24); for (let j = 0; j < 24; j++) o.plano(-W, W, -2.1, l[j], l[j + 1], '#fff'); }
  const m = new THREE.Mesh(o.geo(), mat); m.frustumCulled = false; g.add(m);
  // cascadas: salen por los dos bordes y caen siempre hacia el suelo de verdad
  const P = [], I = []; for (const c of C) for (const x of [-W, W]) for (let j = 0; j < 12; j++) { const k = P.length / 4; for (let i = 0; i <= 14; i++) for (const e of [0, 1]) P.push(x, c + 5 + (L - 10) * (j + e) / 12, i / 14, j + e); for (let i = 0; i < 14; i++) { const q = k + i * 2; I.push(q, q + 1, q + 3, q, q + 3, q + 2); } }
  const cg = new THREE.BufferGeometry(); cg.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(P.length / 4 * 3), 3)); cg.setAttribute('aC', new THREE.Float32BufferAttribute(P, 4)); cg.setIndex(I);
  const cm = new THREE.Mesh(cg, new THREE.ShaderMaterial({ uniforms: U, transparent: true, side: THREE.DoubleSide, depthWrite: false, vertexShader: `${GLSL}\nattribute vec4 aC; varying vec2 vQ; varying float vT,vC; void main(){ float a; vec3 w=doblar(vec3(aC.x,-2.1,-aC.y),a); float t=aC.z; w.x+=sign(aC.x)*sqrt(t)*7.; w.y-=t*t*78.; vT=t; vC=cielo(aC.y); vQ=vec2(aC.y,t); gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }`,
    fragmentShader: `${GLSL}\nvarying vec2 vQ; varying float vT,vC; float h(vec2 p){return fract(sin(dot(p,vec2(12.9,78.2)))*4375.5);} float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
void main(){ float y=sqrt(vQ.y)*9.-uTiempo*2.2, a=n(vec2(vQ.x*1.3,y))*.6+n(vec2(vQ.x*3.,y*2.))*.4; vec3 c=mix(vec3(.35,.62,.68),vec3(1.),smoothstep(.3,.75,a+vT*.3))*mix(1.,.35,uNoche)*mix(.5,1.,vC); gl_FragColor=vec4(c,(1.-smoothstep(.35,1.,vT))*smoothstep(.1+vT*.45,.5+vT*.4,a+.25));
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }` })); cm.frustumCulled = false; cm.renderOrder = 3; g.add(cm); return g;
}

// El resplandor de las farolas, un punto por cada una
export function resplandor(l) {
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(l, 3));
  const m = new THREE.Points(g, new THREE.ShaderMaterial({ uniforms: { ...U, uAlto: { value: 800 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: `${GLSL}\nuniform float uAlto; varying float vL; void main(){ float a; vec4 p=viewMatrix*vec4(doblar(position,a),1.); vL=smoothstep(.2,.65,max(1.15-cielo(-position.z)*1.25,uNoche)); gl_Position=projectionMatrix*p; gl_PointSize=min(uAlto*3.4/-p.z*projectionMatrix[1][1]*.5,120.)*step(.01,vL); }`,
    fragmentShader: `varying float vL; void main(){ float d=length(gl_PointCoord-.5)*2.; float a=pow(max(1.-d,0.),2.6); gl_FragColor=vec4(vec3(1.,.62,.26)*a*vL*.85,1.); }` })); m.frustumCulled = false; m.renderOrder = 4; return m;
}

// ── Choques: ¿se mete alguna casa dentro de otra con estos ángulos? ──
const NX = 50, NS = 170, mapa = new Float32Array(NX * NS); let PUNTAS = [];
export function preparaChoques(techos) {
  mapa.fill(.5); PUNTAS = []; for (const t of techos) { for (let i = Math.floor((t.x0 + W) / 3); i <= (t.x1 + W) / 3; i++) for (let j = Math.floor(t.s0 / 3); j <= t.s1 / 3; j++) { const k = i * NS + j; mapa[k] = Math.max(mapa[k], t.h); } for (const x of [t.x0 + .5, (t.x0 + t.x1) / 2, t.x1 - .5]) for (const s of [t.s0, (t.s0 + t.s1) / 2, t.s1]) PUNTAS.push(x, t.h, s); }
  for (let s = 10; s < FIN - 5; s += 10) if (!C.some(c => s > c - 6 && s < c + L + 6)) for (const x of [-60, -20, 20, 60]) PUNTAS.push(x, 0, s);
}
export function choca(t, puntas = PUNTAS) {
  const r = tramos(t); for (let i = 0; i < puntas.length; i += 3) { const x = puntas[i], h = puntas[i + 1], s = puntas[i + 2], k = s < C[0] ? 0 : s < C[1] ? 1 : 2, p = dobla(s, h, t);
    for (let j = 0; j < 3; j++) { if (j == k) continue; const q = r[j], c = Math.cos(q.a), n = Math.sin(q.a), du = p.u - q.u, dv = p.v - q.v, S = q.s0 + du * c + dv * n, H = -du * n + dv * c; if (S < q.s0 || S > q.s1 || H < -SUELO) continue; const i2 = Math.min(NX - 1, Math.max(0, Math.floor((x + W) / 3))); if (H < mapa[i2 * NS + Math.floor(S / 3)]) return { x, h, s }; } }
  return null;
}
