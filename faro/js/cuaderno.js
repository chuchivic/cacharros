// El cuaderno de guardia. Se levanta cogiéndolo con el puño y se lee; las hojas se pasan a mano, con la pinza (el gatillo).
// Cada hoja suelta es un ángulo sobre el lomo (0: del lado norte, la izquierda de quien lee; π: a su derecha, sin leer) con su peso y el viento
// que entra; el sombreador la dobla. El viento viene del norte y las revuelve.
import * as THREE from 'three';
import { geometria, matInterior } from './interior.js';
import { CUADERNO, MESA, RADIO, alturaPagina } from './sala.js';
import { CAPA } from './geometria.js';
import { COLUMNAS, HOJA_PX } from './diario.js';
import { Suelto } from './sueltos.js';

const N = CUADERNO.sueltas, f = (x) => x.toFixed(5), CO = Math.cos(CUADERNO.giro), SE = Math.sin(CUADERNO.giro), LOMO = alturaPagina(0), MEDIO = CUADERNO.medio;
const ANCHO = 0.159, LARGO = 0.111, GRUESO = 0.018, BORDE = 0.104; // medio ancho y medio largo de las tapas; lo que abulta; medio largo de una página
const lim = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), v = new THREE.Vector3(), g = new THREE.Vector3(), m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion();
const enX = (x, z) => x * CO - z * SE, enZ = (x, z) => x * SE + z * CO; // de la pieza al cuaderno: x a lo ancho desde el lomo, z hacia el borde de arriba según se lee
/** Atributo de un vértice de papel: dónde cae en su página (de izquierda a derecha y de arriba abajo, según se lee) y qué página es. izq: página de la izquierda. */
const enPagina = (r, z, izq, pag) => [izq ? 1 - r / MEDIO : r / MEDIO, (BORDE - z) / (2 * BORDE), pag];
const TINTA = { varia: 'varying vec3 vPag;', declara: 'uniform sampler2D tPaginas;', tinta: `if (vPag.z > -0.5) { float q = floor(vPag.z + 0.5); vec2 c = (vec2(mod(q, ${COLUMNAS.toFixed(1)}), floor((q + 0.5) / ${COLUMNAS.toFixed(1)})) + clamp(vPag.xy, 0.005, 0.995)) * vec2(${f(1 / COLUMNAS)}, ${f(HOJA_PX[1] / 2048)}); alb *= mix(vec3(0.07, 0.08, 0.14), vec3(1.0), texture2D(tPaginas, c, -0.7).r); }` };

export class Cuaderno extends Suelto {
  /** p: la pieza 'hojas'; tapas: la pieza 'cuaderno', cuya malla es M.cuaderno; paginas: la textura de js/diario.js. */
  constructor(M, manos, p, tapas, paginas) {
    super(M.cuaderno, manos, { radio: 0.12, cierre: [0.6, 0.7, 0.74], puntos: [[-1, -1], [1, -1], [1, 1], [-1, 1], [0, 0]].map(([a, b]) => new THREE.Vector3(a * ANCHO * CO + b * LARGO * SE, 0, -a * ANCHO * SE + b * LARGO * CO)) });
    this.h = Array.from({ length: N }, (_, i) => ({ a: Math.PI, v: 0, fase: i * 2.4, peso: 1 + 0.16 * (N - 1 - i) })); this.pag = Array.from({ length: N }, () => new THREE.Vector2()); this.ruido = 0; this.pasa = null; this.mando = null; this.cae = -1; this.tapado = () => false;
    const propios = { tPaginas: { value: paginas } }, cara = p.n / N / 2, id = new Float32Array(p.n), pg = new Float32Array(p.n * 3);
    for (let i = 0; i < N; i++) for (let k = 0; k < cara * 4; k++) p.luz[(i * 2 + 1) * cara * 4 + k] = p.luz[i * 2 * cara * 4 + k]; // el revés se horneó contra el papel de debajo: lleva la luz del derecho
    for (let i = 0; i < p.n; i++) { const k = id[i] = Math.floor(i / cara / 2), izq = Math.floor(i / cara) % 2 === 0, x = p.pos[i * 3], z = p.pos[i * 3 + 2]; pg.set(enPagina(enX(x, z), enZ(x, z), izq, 2 * k + (izq ? 2 : 1)), i * 3); }
    const geo = geometria(p); geo.setAttribute('aHoja', new THREE.BufferAttribute(id, 1)); geo.setAttribute('aPag', new THREE.BufferAttribute(pg, 3));
    this.hojas = new THREE.Mesh(geo, matInterior({ ...TINTA, propios: { ...propios, uPag: { value: this.pag } }, atributos: `attribute float aHoja; attribute vec3 aPag; uniform vec2 uPag[${N}]; uniform float uAire, uT;`, deforma: `{ vPag = aPag;
      vec2 l = vec2(p.x * ${f(CO)} - p.z * ${f(SE)}, p.x * ${f(SE)} + p.z * ${f(CO)}), m = vec2(n.x * ${f(CO)} - n.z * ${f(SE)}, n.x * ${f(SE)} + n.z * ${f(CO)}); // en el cuaderno: x a lo ancho de la página, y a lo largo del lomo
      vec2 pg = uPag[int(aHoja + 0.5)]; float r = l.x, u = r / ${f(MEDIO)}, sube = sin(pg.x), th = pg.x + pg.y * (u - 0.35) * sube + uAire * 0.12 * u * sube * sin(u * 6.0 + l.y * 9.0 - uT * 21.0 + aHoja * 1.7), c = cos(th), s = sin(th);
      float orden = mix(aHoja, ${f(N - 1)} - aHoja, clamp(pg.x / 3.14159, 0.0, 1.0)) * 0.0007; l.x = r * c; p.y = ${f(LOMO)} + (p.y - ${f(LOMO)}) * abs(c) + r * max(s, 0.0) + orden; float nx = m.x * c - n.y * s; n.y = m.x * s + n.y * c; m.x = nx;
      p.xz = vec2(l.x * ${f(CO)} + l.y * ${f(SE)}, -l.x * ${f(SE)} + l.y * ${f(CO)}); n.xz = vec2(m.x * ${f(CO)} + m.y * ${f(SE)}, -m.x * ${f(SE)} + m.y * ${f(CO)}); }` })); this.hojas.frustumCulled = false; this.hojas.name = 'hojas'; this.malla.add(this.hojas);
    // las dos páginas fijas son parte de las tapas: papel que mira hacia arriba, primero la de la derecha de quien lee y luego la otra, con los mismos vértices
    const tp = new Float32Array(tapas.n * 3).fill(-1), papel = []; for (let i = 0; i < tapas.n; i++) if (tapas.col[i * 4 + 3] === CAPA.PAPEL && tapas.nor[i * 4 + 1] > 50) papel.push(i);
    papel.forEach((i, q) => { const izq = q >= papel.length / 2, x = tapas.pos[i * 3], z = tapas.pos[i * 3 + 2]; tp.set(enPagina(Math.abs(enX(x, z)), enZ(x, z), izq, izq ? 0 : 2 * N + 1), i * 3); });
    this.malla.geometry.setAttribute('aPag', new THREE.BufferAttribute(tp, 3)); this.malla.material = matInterior({ ...TINTA, propios, atributos: 'attribute vec3 aPag;', deforma: 'vPag = aPag;' });
    this.hoja_ = { // las hojas, como cosa que se coge aparte
      alcance: (L) => this.#cual(L), coge: (L, a) => { this.pasa = { L, ...a }; this.mando = null; this.alTocar(L, 0.2, 0.03); }, suelta: (L) => { this.cae = this.pasa.i; this.quien = L; this.pasa = null; },
      perdida: (L) => { const [x, y, z] = this.#local(this.manos.punta(L, v)); return Math.abs(z) > 0.26 || y > 0.32 || y < -0.15 || Math.abs(x) > 0.34; },
    };
  }
  /** Un punto del mundo, en el cuaderno: a lo ancho desde el lomo, altura y a lo largo. */
  #local(p) { this.malla.updateWorldMatrix(true, false); p.applyMatrix4(m4.copy(this.malla.matrixWorld).invert()); return [enX(p.x, p.z), p.y, enZ(p.x, p.z)]; }
  alcance(L) { // el cuaderno entero, con el puño
    if (this.lado || L.pinza || this.tapado()) return null; const [x, y, z] = this.#local(this.manos.puño(L, v)), a = lim(x, -ANCHO, ANCHO), b = lim(z, -LARGO, LARGO), d = Math.hypot(x - a, y - 0.01, z - b) / 0.085; if (d > 1) return null;
    const s = L.fuente.handedness === 'left' ? -1 : 1; return { d: 0.3 + 0.7 * d, asa: new THREE.Vector3(a * CO + b * SE, 0.008, -a * SE + b * CO), mano: new THREE.Vector3(-0.012 * s, -0.045, -0.004) };
  }
  #cual(L) { // la de encima del montón que toca la mano
    if (this.pasa || !L.pinza || this.tapado()) return null; const [x, y, z] = this.#local(this.manos.punta(L, v)); if (Math.abs(z) > 0.135 || Math.abs(x) < 0.012 || Math.abs(x) > 0.2 || y < -0.05 || y > 0.075) return null;
    let i = -1; this.h.forEach((o, k) => { if (x > 0 ? o.a < 1.2 : o.a > 1.95 && i < 0) i = k; }); return i < 0 ? null : { i, R: Math.max(Math.abs(x), 0.05), d: 0.1, cierre: [0.5, 0.42, 0.4] };
  }
  /** Sin gafas: pasa una hoja, hacia delante (1) o hacia atrás (-1). */
  hoja(s) { if (this.pasa) return; let i = -1; this.h.forEach((o, k) => { if (s > 0 ? o.a > 1.95 && i < 0 : o.a < 1.2) i = k; }); if (i >= 0) this.mando = { i, meta: s > 0 ? 0 : Math.PI }; }
  /** Páginas a la vista: [izquierda, derecha], según se lee. */
  get abiertas() { const n = this.h.filter((o) => o.a < Math.PI / 2).length; return [2 * n, 2 * n + 1]; }

  // ---- como apoyo de la taza ----
  #gira(dx, dz) { v.set(1, 0, 0).applyQuaternion(this.q); const a = CUADERNO.giro + Math.atan2(-v.z, v.x), c = Math.cos(a), s = Math.sin(a); return [dx * c - dz * s, dx * s + dz * c, c, s]; }
  /** La tapa como superficie que recibe sombras: centro, medio ancho, medio largo, giro y altura. Sólo posado. */
  tapa(o) { if (this.estado !== 'quieto') return false; const [, , c, s] = this.#gira(0, 0); o.x = this.p.x; o.z = this.p.z; o.hx = ANCHO; o.hz = LARGO; o.c = c; o.s = s; o.y = this.p.y + GRUESO; return true; }
  encima(x, z) { if (this.estado !== 'quieto') return -1; const [a, b] = this.#gira(x - this.p.x, z - this.p.z); return Math.abs(a) < ANCHO && Math.abs(b) < LARGO ? this.p.y + GRUESO : -1; }
  /** Si lo que hay en p (de radio r) ha quedado metido en el cuaderno ya posado, por dónde sacarlo. */
  empuja(p, r, sal) {
    if (this.estado !== 'quieto' || p.y > this.p.y + GRUESO - 0.004 || p.y < this.p.y - 0.05) return null; const [x, z, c, s] = this.#gira(p.x - this.p.x, p.z - this.p.z), X = ANCHO + r, Z = LARGO + r; if (Math.abs(x) > X || Math.abs(z) > Z) return null;
    const vale = ([a, b]) => { const px = p.x + a * c + b * s, pz = p.z - a * s + b * c; return px > MESA.x[0] + 0.04 && px < MESA.x[1] - 0.04 && pz > RADIO.lugar[2] + 0.235 && pz < MESA.z[1] - 0.04; }, t = [[X - x, 0], [-X - x, 0], [0, Z - z], [0, -Z - z]].sort((a, b) => Math.hypot(...a) - Math.hypot(...b)), [a, b] = t.find(vale) ?? t[0]; return sal.set(a * c + b * s, 0, -a * s + b * c);
  }
  /** Soltado sobre la mesa, queda entero en ella y sin meterse en la radio. */
  asienta() { const p = this.p; if (p.y > MESA.y - 0.06 && p.x > MESA.x[0] - 0.13 && p.z > MESA.z[0] && p.z < MESA.z[1] + 0.13) { p.x = lim(p.x, MESA.x[0] + 0.115, MESA.x[1] - 0.12); p.z = lim(p.z, RADIO.lugar[2] + 0.355, MESA.z[1] - 0.165); this.vel.x = this.vel.z = 0; } }

  /** Lo mueve a él y a sus hojas. */
  pasaTiempo(dt, t, aire, mira) {
    this.actualiza(dt, null, mira); let mov = 0; const sub = Math.max(1, Math.ceil(dt / 0.012)), h = dt / sub; g.set(0, -1, 0).applyQuaternion(q4.copy(this.q).invert()); const gx = enX(g.x, g.z) * 0.55, gy = g.y; // hacia dónde pesan, si el cuaderno está en la mano
    let guia = -1, meta = 0;
    if (this.pasa) { const { L, i, R } = this.pasa, [x, y] = this.#local(this.manos.punta(L, v)), r = Math.max(R, Math.hypot(x, Math.max(0, y - 0.012))); guia = i; meta = Math.acos(lim(x / r, -1, 1)); }
    else if (this.mando) { guia = this.mando.i; meta = this.mando.meta; if (Math.abs(this.h[guia].a - meta) < 0.03) { this.mando = null; guia = -1; } }
    if (guia >= 0 && dt) {
      const o = this.h[guia], a = o.a + (this.mando ? Math.sign(meta - o.a) * Math.min(Math.abs(meta - o.a), dt * (1.2 + 5 * Math.sin(o.a))) : (meta - o.a) * (1 - Math.exp(-dt * 22))); o.v = lim((a - o.a) / dt, -14, 14); o.a = a; this.h.forEach((x, i) => { x.a = i > guia ? Math.max(x.a, a) : Math.min(x.a, i < guia ? a : x.a); }); // las demás no la atraviesan
      if (this.pasa && Math.abs(o.v) > 0.6) this.alTocar(this.pasa.L, Math.min(0.14, 0.05 + 0.02 * Math.abs(o.v)), 0.02);
    }
    this.h.forEach((o, i) => {
      if (i !== guia) for (let q = 0; q < sub; q++) {
        const w = aire * (1.35 + 0.75 * Math.sin(t * 6.1 + o.fase) * Math.sin(t * 2.3 + o.fase * 1.7)), c = Math.cos(o.a), s = Math.sin(o.a), G = 16 * o.peso;
        const alza = o.a < 1.6 ? 72 * Math.max(0, w - 0.16 - 0.05 * (N - 1 - i)) * (0.5 + 0.5 * Math.sin(t * 17 + o.fase * 3)) : -(74 - 11 * i) * Math.max(0, w - 0.3) * (0.5 + 0.5 * Math.sin(t * 19 + o.fase * 2)); // de un lado la levanta; pasada, la bate
        o.v += (G * (c * gy - s * gx) + alza + 15 * w * s - 4.2 * o.v) * h; o.a += o.v * h; const tope = i < N - 1 ? this.h[i + 1].a : Math.PI, bajo = guia >= 0 && i > guia ? this.h[guia].a : 0; if (o.a > tope) { o.a = tope; o.v = Math.min(o.v, 0) * 0.2; } if (o.a < bajo) { o.a = bajo; o.v *= -0.15; } // no adelanta a la de encima
      }
      if (this.cae === i && i !== guia && (o.a < 0.02 || o.a > 3.12)) { this.cae = -1; this.alTocar(this.quien, 0.16, 0.03); }
      if (aire < 0.01 && Math.abs(o.v) < 0.02 && (o.a < 0.01 || o.a > 3.13)) o.v = 0; this.pag[i].set(o.a, lim(-o.v * 0.09, -0.9, 0.9)); mov += Math.abs(o.v) * Math.sin(o.a);
    });
    this.ruido += (Math.min(1, mov * 0.12) - this.ruido) * (1 - Math.exp(-dt * 12)); // lo que suena el papel
  }
}
