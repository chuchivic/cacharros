// Una mano: su esqueleto, cómo se dobla, dónde se paran los dedos y la malla que la enseña. Los dedos de verdad, los mandos y el ratón acaban todos aquí.
// En la muñeca, como en WebXR: los dedos van hacia -Z, el dorso hacia +Y y, en la derecha, el pulgar hacia -X. La izquierda es su espejo en X.
import * as THREE from 'three';
import { solido } from './mundo.js';
import { malla } from './mallas.js';

const V = THREE.Vector3, Q = THREE.Quaternion;
// Cada articulación respecto a la anterior: x, y, z, y el giro. Pulgar, índice, corazón, anular y meñique; la última es la punta. Son medidas de una mano real de Quest.
const RELAJADA = [[[-0.0302, -0.0161, -0.0345, 0.0778, 0.3811, 0.5728, 0.7216], [0, 0, -0.0325, 0.0178, -0.0717, -0.0831, 0.9938], [0, 0, -0.0338, -0.077, 0.0538, 0.0803, 0.9923], [0.0007, 0.001, -0.0246, 0, 0, 0, 1]], [[-0.0236, -0.0073, -0.096, -0.0166, 0.0846, 0.0259, 0.9959], [0, 0, -0.0379, -0.116, -0.0042, -0.0263, 0.9929], [0, 0, -0.0243, -0.0375, -0.0254, -0.0166, 0.9988], [0.0003, 0.001, -0.0224, 0, 0, 0, 1]], [[-0.0017, -0.0025, -0.0956, 0.0104, -0.0605, -0.0057, 0.9981], [0, 0, -0.0429, -0.1549, -0.0026, -0.0121, 0.9879], [0, 0, -0.0275, -0.0135, 0, -0.0449, 0.9989], [0.0003, 0.0011, -0.025, 0, 0, 0, 1]], [[0.0175, -0.0065, -0.0887, 0.0528, -0.115, -0.0425, 0.9911], [0, 0, -0.039, -0.1386, 0.0017, -0.0367, 0.9897], [0, 0, -0.0266, -0.0648, 0.0295, -0.0077, 0.9974], [0.0003, 0.0016, -0.0243, 0, 0, 0, 1]], [[0.0351, -0.0137, -0.0779, 0.054, -0.2078, -0.0897, 0.9726], [0, 0, -0.0307, -0.1606, -0.0356, -0.0524, 0.985], [0, 0, -0.0203, -0.0277, 0.0491, 0.0008, 0.9984], [-0.0002, 0.0012, -0.0219, 0, 0, 0, 1]]];
const PINZA = [[[-0.1923, 0.3561, 0.7243, 0.5583], [-0.1118, -0.0605, -0.0829, 0.9884], [-0.0035, 0.06, 0.0822, 0.9948]], [[-0.5338, 0.0714, 0.0897, 0.8378], [-0.2784, 0.0003, -0.0263, 0.9601], [-0.0724, -0.0248, -0.0168, 0.9969]], [[-0.1679, -0.016, -0.0101, 0.9856], [-0.17, -0.0024, -0.0122, 0.9854], [-0.0078, -0.0002, -0.0444, 0.999]], [[0.0141, -0.0653, -0.05, 0.9965], [-0.1898, 0.0034, -0.0377, 0.9811], [-0.0585, 0.0295, -0.0074, 0.9978]], [[0.0996, -0.1555, -0.0902, 0.9786], [-0.1667, -0.0353, -0.0529, 0.984], [-0.033, 0.0491, 0.0008, 0.9982]]];
const PUÑO = [[[-0.30, 0.33, 0.70, 0.56], [-0.26, -0.06, -0.083, 0.96], [-0.24, 0.06, 0.08, 0.965]], [[-0.5266, 0.04, 0.0, 0.8477], [-0.6565, 0.0041, -0.0127, 0.7542], [-0.4681, 0.02, -0.03, 0.8794]], [[-0.5266, -0.0526, -0.0369, 0.8477], [-0.6565, 0.0041, -0.0127, 0.7542], [-0.4681, 0.02, -0.0844, 0.8794]], [[-0.6007, -0.0579, -0.0994, 0.7912], [-0.6725, 0.0203, -0.0418, 0.7387], [-0.5166, 0.0275, -0.0282, 0.8553]], [[-0.6138, -0.0315, -0.1985, 0.7634], [-0.665, -0.0057, -0.0872, 0.7418], [-0.4983, 0.0423, 0.0023, 0.866]]];
const cinco = (f) => [0, 1, 2, 3, 4].map(f), tres = (f) => [0, 1, 2].map(f);
const LARGOS = RELAJADA.map((d) => d.map((j) => new V(j[0], j[1], j[2]))), giros = (T, k = 0) => T.map((d) => d.slice(0, 3).map((j) => new Q(...j.slice(k)).normalize()));
export const POSE = { relajada: giros(RELAJADA, 3), pinza: giros(PINZA), puño: giros(PUÑO), abierta: giros(RELAJADA, 3) };
POSE.abierta.forEach((d, f) => { if (f) d.forEach((q, j) => { q.x = j ? -0.02 : 0.05; q.normalize(); }); else { d[0].multiply(new Q().setFromAxisAngle(new V(1, 0, 0), 0.12)); d[1].x = d[2].x = 0; } }); // la mano bien abierta: de aquí parten los dedos hasta tocar

/** Lo doblado que está un dedo, en radianes, sumando sus tres articulaciones. */
export const dobla = (g) => { let s = 0; for (const q of g) s += q.w < 0 ? 2 * Math.atan2(q.x, -q.w) : 2 * Math.atan2(-q.x, q.w); return s; }; // q y -q son el mismo giro: las gafas dan cualquiera de los dos
const espeja = (q, l) => { if (l < 0) { q.y = -q.y; q.z = -q.z; } return q; }, RADIO = [0.0098, 0.0086, 0.0088, 0.0083, 0.0074]; // el grueso de cada dedo al tocar

const q1 = new Q(), q2 = new Q(), v1 = new V(), v2 = new V();
export class Esqueleto {
  constructor(lado) { // -1 izquierda, 1 derecha
    this.l = lado; this.p = new V(); this.q = new Q(); this.largo = LARGOS.map((d) => d.map((v) => new V(v.x * lado, v.y, v.z))); this.abierta = POSE.abierta.map((d) => d.map((q) => espeja(q.clone(), lado)));
    this.real = this.abierta.map((d) => d.map((q) => q.clone())); this.ve = this.abierta.map((d) => d.map((q) => q.clone())); // real: lo que hace la mano; ve: lo que se dibuja
    this.t = [1, 1, 1, 1, 1]; this.R = cinco(() => tres(() => new V()).concat(new V())); this.D = cinco(() => [0, 1, 2, 3].map(() => ({ p: new V(), q: new Q() }))); this.pp = new V(); this.pq = new Q();
  }
  /** Postura inventada, para mandos y ratón. puño: cinco cierres de 0 a 1; pinza de 0 a 1. */
  postura(puño, pinza, k = 1) { for (let f = 0; f < 5; f++) for (let j = 0; j < 3; j++) { q1.copy(POSE.relajada[f][j]).slerp(POSE.puño[f][j], puño[f]); if (pinza > 0) q1.slerp(POSE.pinza[f][j], pinza * (f < 2 ? 1 : 0.6)); this.real[f][j].slerp(espeja(q1, this.l), k); } this.puntas(); }
  /** Postura de verdad: las articulaciones que dan las gafas (grupos de three, en su espacio). */
  copia(J) { const W = J.wrist; q2.copy(W.quaternion).invert(); for (let f = 0; f < 5; f++) { let p = W.position, q = W.quaternion; for (let j = 0; j < 4; j++) { const o = J[NOMBRES[f][j]]; this.largo[f][j].copy(o.position).sub(p).applyQuaternion(q1.copy(q).invert()); if (j < 3) this.real[f][j].copy(q1).multiply(o.quaternion).normalize(); p = o.position; q = o.quaternion; } } this.puntas(); }
  /** Dónde están de verdad las yemas y nudillos, en el mundo. */
  puntas() { for (let f = 0; f < 5; f++) this.#dedo(f, this.real[f], this.p, this.q, (j, p) => this.R[f][j].copy(p)); }
  #dedo(f, g, p, q, da) { v1.copy(p); q1.copy(q); for (let j = 0; j < 4; j++) { v1.add(v2.copy(this.largo[f][j]).applyQuaternion(q1)); if (j < 3) q1.multiply(g[j]); da(j, v1, q1); } }
  /** Entre pulgar e índice, y el hueco de la palma. */
  entre(v) { return v.addVectors(this.R[0][3], this.R[1][3]).multiplyScalar(0.5); }
  palma(v) { return v.set(0.002 * this.l, -0.036, -0.078).applyQuaternion(this.q).add(this.p); }
  get junta() { return this.R[0][3].distanceTo(this.R[1][3]); }
  get cierre() { let s = 0; for (const f of [2, 3, 4]) s += Math.min(1, Math.max(0, (dobla(this.real[f]) - 0.45) / 3.1)); return s / 3; }
  /**
   * Dobla cada dedo hacia donde lo lleva la mano, pero sólo hasta que toca. dista(p): a qué distancia está un punto de la superficie de lo que se sujeta, o null si no hay nada.
   * aparta: lo que se ha movido la mano dibujada para no separarse de lo que sujeta.
   */
  dibuja(dt, dista, aparta) {
    this.pp.copy(this.p); if (aparta) this.pp.add(aparta); this.pq.copy(this.q); const G = this.g ??= tres(() => new Q()), k = 1 - Math.exp(-dt * 30);
    for (let f = 0; f < 5; f++) {
      let t = 1; if (dista) {
        const hondo = (t) => { for (let j = 0; j < 3; j++) G[j].slerpQuaternions(this.abierta[f][j], this.real[f][j], t); let d = 9, i = 0; const r = RADIO[f]; this.#dedo(f, G, this.pp, this.pq, (j, p) => { if (j === 0) { ant.copy(p); return; } medio.addVectors(ant, p).multiplyScalar(0.5); const a = dista(medio) - r, b = dista(p) - r * (j === 3 ? 0.8 : 1); ant.copy(p); if (!(tapa0[i] = t === 0 ? a < 0 : tapa0[i])) d = Math.min(d, a); i++; if (!(tapa0[i] = t === 0 ? b < 0 : tapa0[i])) d = Math.min(d, b); i++; }); return d; }; // lo que ya estaba dentro con la mano abierta no cuenta
        hondo(0); let a = 0; t = 1; for (let i = 1; i <= 8; i++) { if (hondo(i / 8) < 0) { let b = i / 8; for (let n = 0; n < 5; n++) { const m = (a + b) / 2; if (hondo(m) < 0) b = m; else a = m; } t = a; break; } a = i / 8; }
      }
      this.t[f] += (t - this.t[f]) * (t < this.t[f] ? 1 : k); for (let j = 0; j < 3; j++) this.ve[f][j].slerpQuaternions(this.abierta[f][j], this.real[f][j], this.t[f]); this.#dedo(f, this.ve[f], this.pp, this.pq, (j, p, q) => { this.D[f][j].p.copy(p); this.D[f][j].q.copy(q); });
    }
  }
}
const ant = new V(), medio = new V(), tapa0 = [];
export const NOMBRES = [['thumb-metacarpal', 'thumb-phalanx-proximal', 'thumb-phalanx-distal', 'thumb-tip'], ...['index', 'middle', 'ring', 'pinky'].map((n) => [`${n}-finger-phalanx-proximal`, `${n}-finger-phalanx-intermediate`, `${n}-finger-phalanx-distal`, `${n}-finger-tip`])];

// ---- la malla: un guante de algodón y la manga del uniforme, con un hueso por falange (taller/guante.mjs) ----
const HUESOS = /* glsl */'attribute vec4 aX; uniform mat4 uH[16];', uno = new V(1, 1, 1), m4 = new THREE.Matrix4();
/** La malla de una mano. ve: cuánto se ve; al perderla de vista se deshace en un grano fino. */
export class MallaMano {
  constructor(lado) {
    const { g, extra } = malla('guante'); this.H = Array.from({ length: 16 }, () => new THREE.Matrix4()); this.ve = { value: 0 }; this.inv = extra.inv.map((m) => new THREE.Matrix4().fromArray(m));
    if (lado < 0) { for (const k of ['position', 'normal']) { const a = g.attributes[k]; for (let i = 0; i < a.count; i++) a.setX(i, -a.getX(i)); } const I = g.index.array; for (let i = 0; i < I.length; i += 3) [I[i + 1], I[i + 2]] = [I[i + 2], I[i + 1]]; const S = new THREE.Matrix4().makeScale(-1, 1, 1); this.inv.forEach((m) => m.premultiply(S).multiply(S)); }
    this.malla = new THREE.Mesh(g, solido({ cabeza: HUESOS + ' varying vec3 vP, vN0;', propios: { uH: { value: this.H }, uVe: this.ve }, antes: 'vP = p; vN0 = n; mat4 B = uH[int(aX.x)] * aX.z + uH[int(aX.y)] * (1.0 - aX.z); p = (B * vec4(p, 1.0)).xyz; n = mat3(B) * n;', cabezaF: `uniform float uVe; varying vec3 vP, vN0; const float LADO = ${lado < 0 ? '-1.0' : '1.0'};`, tinta: 'if (vP.z < -0.030 && vP.z > -0.080 && vN0.y > 0.4) { float k = min(1.0, -vP.z / 0.085), x = vP.x * LADO, d = min(min(abs(x - (-0.0126) * k), abs(x - 0.0079 * k)), abs(x - 0.0263 * k)); c *= 1.0 - 0.30 * (1.0 - smoothstep(0.0007, 0.0015, d)) * smoothstep(-0.030, -0.036, vP.z) * smoothstep(-0.080, -0.074, vP.z); } ' /* los tres pespuntes del dorso */ + 'if (uVe < 0.999 && h21(gl_FragCoord.xy + floor(uT * 72.0) * 0.37) >= uVe) discard;' }));
    this.malla.frustumCulled = false; this.malla.name = lado < 0 ? 'mano izquierda' : 'mano derecha'; this.malla.matrixAutoUpdate = false; this.malla.visible = false;
  }
  pon(E) { this.H[0].compose(E.pp, E.pq, uno).multiply(this.inv[0]); for (let f = 0; f < 5; f++) for (let j = 0; j < 3; j++) { const i = 1 + f * 3 + j; this.H[i].compose(E.D[f][j].p, E.D[f][j].q, uno).multiply(this.inv[i]); } this.malla.visible = this.ve.value > 0.01; }
}
