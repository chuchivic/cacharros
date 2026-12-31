// La mano del gigante. Se modela en barro sobre un esqueleto de 25 articulaciones, las mismas que dan las gafas, y se dobla con ellas.
// Con mandos o en pantalla el esqueleto lo pone `postura`. Aquí van también la pérdida de seguimiento, el tope con el suelo y las casas, y el agua de la palma.
import * as THREE from 'three';
import { material } from './luz.js';
import { esculpe } from './obra.js';
import { CASAS, cerro } from './pueblo.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), lim = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), suave = (a, b, x) => { const t = lim((x - a) / (b - a)); return t * t * (3 - 2 * t); }, EX = V(1), EY = V(0, 1), ARRIBA = V(0, 1), FRENTE = V(0, 0, -1);
export const HUESOS = ['wrist', 'thumb-metacarpal', 'thumb-phalanx-proximal', 'thumb-phalanx-distal', 'thumb-tip', ...['index', 'middle', 'ring', 'pinky'].flatMap((d) => [`${d}-finger-metacarpal`, `${d}-finger-phalanx-proximal`, `${d}-finger-phalanx-intermediate`, `${d}-finger-phalanx-distal`, `${d}-finger-tip`])];
/** Por dedo, de la yema hacia la palma. El primero, el índice; el pulgar, al final. */
export const DEDOS = [[9, 8, 7, 6, 5], [14, 13, 12, 11, 10], [19, 18, 17, 16, 15], [24, 23, 22, 21, 20], [4, 3, 2, 1, 0]];
const PUNTAS = [4, 9, 14, 19, 24], GRUESO = [0.021, 0.0135, 0.0122, 0.0106, 0.0085, ...[1, 1.02, 0.98, 0.88].flatMap((k) => [0.0128, 0.0112 * k, 0.0098 * k, 0.0088 * k, 0.0072 * k])];
const sigue = (j) => (j === 0 ? 10 : PUNTAS.includes(j) ? -1 : j + 1), PASO_META = [[-0.012, -0.001, -0.034], [-0.002, 0, -0.034], [0.009, -0.001, -0.033], [0.018, -0.004, -0.031]], NUDILLO = [[-0.025, 0, -0.093], [-0.003, 0.002, -0.097], [0.018, 0, -0.091], [0.037, -0.005, -0.08]], FALANGES = [[0.042, 0.025, 0.021], [0.046, 0.029, 0.022], [0.042, 0.027, 0.022], [0.033, 0.021, 0.019]], GIRO = [0.13, 0.02, -0.1, -0.26];

/** Una mano abierta, con la muñeca en el origen, los dedos hacia -Z y el dorso hacia +Y. abre: 0 dedos juntos, 1 separados. hueco: la palma en cuenco. */
export function postura(P, Q, izquierda, { abre = 0.7, hueco = 0 } = {}) {
  const q = new THREE.Quaternion(), g = new THREE.Quaternion(), d = V(); P[0].set(0, 0, 0); Q[0].identity();
  for (let f = 0; f < 4; f++) {
    const b = 5 + f * 5; P[b].set(...PASO_META[f]); P[b + 1].set(...NUDILLO[f]); P[b + 1].y -= hueco * 0.006 * Math.abs(f - 1.3); Q[b].setFromUnitVectors(FRENTE, d.subVectors(P[b + 1], P[b]).normalize());
    q.setFromAxisAngle(EY, GIRO[f] * abre + (1 - abre) * [-0.05, 0, 0.045, 0.06][f]); q.multiply(g.setFromAxisAngle(EX, 0.03 - 0.34 * hueco)); for (let k = 0; k < 3; k++) { Q[b + 1 + k].copy(q); P[b + 2 + k].copy(P[b + 1 + k]).addScaledVector(d.copy(FRENTE).applyQuaternion(q), FALANGES[f][k]); q.multiply(g.setFromAxisAngle(EX, -0.07 - 0.3 * hueco)); } Q[b + 4].copy(Q[b + 3]);
  }
  const T = [[-0.02, -0.009, -0.026], [-0.047, -0.016, -0.057], [-0.063 - 0.004 * abre, -0.018, -0.087 + 0.004 * abre], [-0.071 - 0.008 * abre, -0.018, -0.112 + 0.006 * abre]]; for (let k = 0; k < 4; k++) { P[1 + k].set(...T[k]); if (k > 0) P[1 + k].x += (1 - abre) * 0.008 * k; }
  for (let k = 0; k < 3; k++) Q[1 + k].setFromUnitVectors(FRENTE, d.subVectors(P[2 + k], P[1 + k]).normalize()); Q[4].copy(Q[3]);
  if (izquierda) for (let j = 0; j < 25; j++) { P[j].x *= -1; Q[j].y *= -1; Q[j].z *= -1; }
}
const nueva = () => [Array.from({ length: 25 }, () => V()), Array.from({ length: 25 }, () => new THREE.Quaternion())];

/** La malla, una vez: la derecha. La izquierda es su espejo. */
let molde = null; function modela() {
  if (molde) return molde; const [P, Q] = nueva(); postura(P, Q, false, { abre: 1 }); const a = (j) => P[j].toArray(), l = [], hu = (i, j, r, r2, funde) => l.push({ a: a(i), b: a(j), r, r2, funde });
  l.push({ a: [-0.0095, -0.001, 0.06], b: [-0.0095, -0.001, -0.012], r: 0.0185 }, { a: [0.0095, -0.001, 0.06], b: [0.0095, -0.001, -0.012], r: 0.018 }); for (let f = 0; f < 4; f++) l.push({ a: [PASO_META[f][0], PASO_META[f][1] - 0.002, -0.014], b: a(6 + f * 5), r: 0.0142, r2: 0.0118, funde: 0.012 });
  l.push({ c: [-0.021, -0.013, -0.042], r: [0.015, 0.0125, 0.024], funde: 0.014 }, { c: [0.021, -0.011, -0.04], r: [0.012, 0.011, 0.027], funde: 0.014 }, { a: [-0.022, -0.009, -0.082], b: [0.03, -0.012, -0.074], r: 0.0078, funde: 0.01 });
  hu(1, 2, 0.0135, 0.0122, 0.012); l.push({ a: [-0.04, -0.012, -0.052], b: [-0.024, -0.004, -0.074], r: 0.0072, funde: 0.012 }); hu(2, 3, 0.0118, 0.0104, 0.006); hu(3, 4, 0.0106, 0.0086, 0.004);
  for (let f = 0; f < 4; f++) { const b = 6 + f * 5, k = [1, 1.02, 0.98, 0.88][f]; hu(b, b + 1, 0.0108 * k, 0.0096 * k, 0.006); hu(b + 1, b + 2, 0.0097 * k, 0.0087 * k, 0.003); hu(b + 2, b + 3, 0.0089 * k, 0.0074 * k, 0.002); }
  l.push({ c: [0.0, -0.0285, -0.058], r: [0.021, 0.0185, 0.027], resta: true, funde: 0.014 });
  const { P: p, N: n, I: i } = esculpe(l, 0.0029, 0.006), pos = [...p], nor = [...n], idx = [...i], tramos = []; for (let j = 0; j < 25; j++) { const s = sigue(j); if (s >= 0) tramos.push([j, j === 0 ? V(0, 0, 0.06) : P[j], j === 0 ? V(0, 0, -0.024) : P[s], j < 5 ? (j === 0 ? -1 : 4) : Math.floor((j - 5) / 5)]); }
  // la manga del impermeable
  const manga0 = pos.length / 3; { const S = 28, perfil = [[0.034, 0.028], [0.0375, 0.026], [0.0395, 0.03], [0.0395, 0.046], [0.0365, 0.05], [0.038, 0.09], [0.0425, 0.14], [0.048, 0.21], [0.055, 0.3], [0.05, 0.302], [0.045, 0.27], [0.001, 0.27]]; perfil.forEach(([r, z], k) => { for (let s = 0; s <= S; s++) { const g = s / S * Math.PI * 2, x = Math.cos(g), y = Math.sin(g), an = 1 + 0.02 * Math.sin(g * 3 + k * 1.3) * (k > 4 ? 1 : 0); pos.push(x * r * 1.08 * an, y * r * 0.88 * an - 0.002, z); nor.push(x, y, k < 1 ? -1 : 0); if (k < perfil.length - 1 && s < S) { const o = manga0 + k * (S + 1) + s; idx.push(o, o + 1, o + S + 1, o + 1, o + S + 2, o + S + 1); } } }); }
  const N = pos.length / 3, hI = new Float32Array(N * 4), hW = new Float32Array(N * 4), col = new Float32Array(N * 4), v = V(), u = V(), piel = new THREE.Color(0xe2a27c), palma = new THREE.Color(0xefb596), una = new THREE.Color(0xefbfaa), rojo = new THREE.Color(0xd98668), c = new THREE.Color(), lona = new THREE.Color(0xf4b41f), puño = new THREE.Color(0xe39a10);
  for (let k = 0; k < N; k++) {
    v.set(pos[k * 3], pos[k * 3 + 1], pos[k * 3 + 2]); if (k >= manga0) { hW[k * 4] = 1; c.copy(v.z < 0.047 ? puño : lona); col.set([c.r, c.g, c.b, k >= manga0 + 9 * 29 ? 2 : 1], k * 4); continue; }
    const D = tramos.map(([j, A, B, f]) => { u.subVectors(B, A); const t = lim(V().subVectors(v, A).dot(u) / u.lengthSq()); return [j, A.clone().addScaledVector(u, t).distanceTo(v) - GRUESO[j] * (j === 0 ? 1 : 1), f]; }).sort((x, y) => x[1] - y[1]), [j0, d0, f0] = D[0], base = j0 === 0 || (j0 >= 5 && (j0 - 5) % 5 === 0) || j0 === 1;
    const w = D.filter(([j, d, f]) => d < d0 + 0.009 && (f === f0 || (base && (j === 0 || (j - 5) % 5 <= 1 || j === 1)))).slice(0, 4).map(([j, d]) => [j, (1 - (d - d0) / 0.009) ** 2]), s = w.reduce((x, y) => x + y[1], 0); w.forEach(([j, x], q) => { hI[k * 4 + q] = j; hW[k * 4 + q] = x / s; });
    c.copy(piel).lerp(palma, suave(0.2, -0.5, nor[k * 3 + 1])); for (let f = 0; f < 5; f++) { const punta = DEDOS[f][0], dist = DEDOS[f][1], nud = DEDOS[f][2]; u.copy(v).sub(P[dist]).applyQuaternion(Q[dist].clone().invert()); const largo = P[punta].distanceTo(P[dist]), r = GRUESO[dist]; if (u.y > r * 0.42 && -u.z > largo * 0.42 && Math.abs(u.x) < r * 0.78 && -u.z < largo + 0.007) c.copy(una); c.lerp(rojo, 0.35 * suave(0.014, 0.003, v.distanceTo(P[nud])) + 0.3 * suave(0.012, 0.002, v.distanceTo(P[punta]))); }
    col.set([c.r, c.g, c.b, 0], k * 4);
  }
  return molde = { pos: new Float32Array(pos), nor: new Float32Array(nor), idx, hI, hW, col };
}
function malla(izquierda, U2) {
  const m = modela(), pos = m.pos.slice(), nor = m.nor.slice(), idx = m.idx.slice(); if (izquierda) { for (let i = 0; i < pos.length; i += 3) { pos[i] *= -1; nor[i] *= -1; } for (let i = 0; i < idx.length; i += 3) [idx[i], idx[i + 1]] = [idx[i + 1], idx[i]]; }
  const g = new THREE.BufferGeometry(), A = (n, a, k) => g.setAttribute(n, new THREE.BufferAttribute(a, k)); A('position', pos, 3); A('normal', nor, 3); A('aCol', m.col, 4); A('aH', m.hI, 4); A('aW', m.hW, 4); g.setIndex(idx);
  const M = new THREE.Mesh(g, material({ propios: U2, transparent: true,
    vert: /* glsl */`uniform mat4 uH[25]; uniform float uManga; attribute vec4 aCol, aH, aW; varying vec4 vC; varying vec3 vN, vP, vO, vB;
      void main(){ mat4 h = uH[int(aH.x)] * aW.x; if (aW.y > 0.0) h += uH[int(aH.y)] * aW.y; if (aW.z > 0.0) h += uH[int(aH.z)] * aW.z; if (aW.w > 0.0) h += uH[int(aH.w)] * aW.w;
        vec4 q = h * vec4(position + vec3(0.0, 0.0, uManga * smoothstep(0.2, 0.28, position.z)), 1.0); q.w = 1.0; vP = q.xyz; vN = mat3(h) * normal; vC = aCol; vB = position; vO = (uInv * vec4(cameraPosition, 1.0)).xyz; gl_Position = projectionMatrix * (modelViewMatrix * q); }`,
    frag: /* glsl */`uniform float uA, uMoja; varying vec4 vC; varying vec3 vN, vP, vO, vB;
      void main(){ vec3 n = normalize(vN), v = normalize(vP - vO);
        // las gotas que se quedan en la piel y en la lona
        vec2 g = vB.xz * 230.0 + (vB.y > 0.0 ? 0.0 : 37.0), c = floor(g), f = fract(g) - 0.5; float az = fract(sin(dot(c, vec2(12.9898, 78.233))) * 43758.5453); vec2 d = f - (vec2(fract(az * 13.0), fract(az * 71.0)) - 0.5) * 0.5; float r = 0.16 + 0.16 * fract(az * 31.0), hay = step(az, uMoja * 0.62) * smoothstep(r, r - 0.09, length(d)) * smoothstep(0.35, 0.7, abs(n.y)); vec3 ng = normalize(n + vec3(d.x, 0.0, d.y) * hay * 2.6);
        float mira = max(dot(-v, n), 0.0); vec3 L = luz(ng, 0.0); vec3 k = vC.rgb * mix(1.0, 0.86, uMoja) * (L + (1.0 - vC.a) * vec3(0.20, 0.05, 0.03) * (uSol * pow(1.0 - mira, 2.0) + uCielo * 0.35));
        vec3 rf = reflect(v, ng); float fr = 0.035 + 0.6 * pow(1.0 - max(dot(-v, ng), 0.0), 5.0); k += boveda(vec3(rf.x, abs(rf.y), rf.z)) * fr * (0.35 + 0.9 * uMoja + 0.7 * hay + 0.3 * vC.a) + (uSol + uCielo * 0.35) * pow(max(dot(rf, normalize(vec3(-0.2, 0.9, -0.3))), 0.0), 40.0) * (0.10 + 0.22 * uMoja + 0.3 * hay);
        if (vC.a > 1.3) k = vC.rgb * 0.06; gl_FragColor = vec4(revela(k), uA); }` })); M.frustumCulled = false; M.name = 'mano'; M.visible = false; return M;
}

export class Mano {
  constructor(izquierda, i) {
    this.i = i; this.izquierda = izquierda; this.lado = izquierda ? 'left' : 'right'; [this.P, this.Q] = nueva(); [this.B, this.BQ] = nueva(); postura(this.B, this.BQ, izquierda, { abre: 1 }); this.desde = nueva(); this.ahora = nueva();
    this.uH = { value: this.B.map(() => new THREE.Matrix4()) }; this.uA = { value: 0 }; this.uMoja = { value: 0 }; this.uManga = { value: 0 }; this.malla = malla(izquierda, { uH: this.uH, uA: this.uA, uMoja: this.uMoja, uManga: this.uManga }); this.inv = this.B.map((p, j) => new THREE.Matrix4().compose(p, this.BQ[j], V(1, 1, 1)).invert());
    this.grupo = new THREE.Group(); this.grupo.add(this.malla); this.charco = this.#charco(); this.chorro = this.#chorro(); this.grupo.add(this.charco, this.chorro);
    this.palma = V(); this.normal = V(0, -1); this.dedos = V(0, 0, -1); this.antes = V(); this.vel = V(); this.empuja = V(); this.empujon = V(); this.m = new THREE.Matrix4(); this.s = V(); this.q = new THREE.Quaternion(); this.cae = { hay: false, x: 0, y: 0, z: 0 }; this.punta = V(); this.pasajeros = []; this.reinicia();
  }
  reinicia() { this.a = 0; this.hay = false; this.mezcla = 1; this.calma = 1; this.quieta = 0; this.v = 0; this.agua = 0; this.caudal = 0; this.goteo = 0; this.moja = 0; this.talla = 1; this.perdida = 0; this.bajo = 9; this.vel.set(0, 0, 0); this.empuja.set(0, 0, 0); this.malla.visible = this.charco.visible = this.chorro.visible = false; this.cae.hay = false; this.uA.value = 0; this.pasajeros.length = 0; }
  /** ¿Hace de techo? Mientras se la vea. */
  get esta() { return this.a > 0.06; }
  /** Si se recoloca la mesa, la mano salta sin que eso asuste a nadie. */
  salta() { this.calma = 0; this.v = 0; this.vel.set(0, 0, 0); this.saltado = true; }

  /** fuente: { P, Q } en coordenadas del pueblo, o null si se ha perdido el seguimiento o no hay mano. */
  actualiza(dt, fuente) {
    const { P, Q } = this, [A, AQ] = this.ahora, [D, DQ] = this.desde; this.calma += dt;
    if (fuente) {
      if (!this.hay) { this.hay = true; this.perdida = 0; if (this.a > 0.05) { this.mezcla = 0; for (let j = 0; j < 25; j++) { D[j].copy(P[j]).sub(this.empuja); DQ[j].copy(Q[j]); } } else this.mezcla = 1; this.calma = 0; this.saltado = true; }
      this.mezcla = Math.min(1, this.mezcla + dt / 0.45); const k = suave(0, 1, this.mezcla); for (let j = 0; j < 25; j++) { if (k < 1) { A[j].lerpVectors(D[j], fuente.P[j], k); AQ[j].slerpQuaternions(DQ[j], fuente.Q[j], k); } else { A[j].copy(fuente.P[j]); AQ[j].copy(fuente.Q[j]); } }
      this.a = Math.min(1, this.a + dt / 0.35);
    } else { this.hay = false; this.perdida += dt; const suelo = this.pasajeros.length ? 0.4 : 0; if (this.a > suelo) this.a = Math.max(suelo, this.a - dt / 4.5); } // se queda donde estaba y se desvanece; con alguien encima, no del todo
    if (this.a <= 0) { this.malla.visible = this.charco.visible = this.chorro.visible = false; this.cae.hay = false; this.v = 0; this.quieta = 0; this.agua = 0; this.moja = Math.max(0, this.moja - dt / 8); return; }
    // la palma, y a qué velocidad va
    const c = this.s.copy(A[0]).add(A[6]).add(A[21]).add(A[11]).multiplyScalar(0.25); if (this.saltado || !this.hay) { this.antes.copy(c); this.saltado = false; } this.vel.lerp(V().subVectors(c, this.antes).divideScalar(dt), 1 - Math.exp(-dt / 0.07)); if (!this.hay) this.vel.multiplyScalar(0.8); this.antes.copy(c); this.v = this.calma < 0.7 ? 0 : this.vel.length(); this.quieta = this.v < 0.032 ? this.quieta + dt : 0; this.talla = lim(A[0].distanceTo(A[11]) / 0.097, 0.7, 1.35);
    this.#topa(dt, A); for (let j = 0; j < 25; j++) { P[j].copy(A[j]).add(this.empuja); Q[j].copy(AQ[j]); }
    this.palma.copy(c).add(this.empuja); this.normal.set(0, -1, 0).applyQuaternion(Q[10]); this.dedos.subVectors(P[11], P[0]).normalize(); this.bajo = 9; this.punta.copy(P[14]); for (const j of PUNTAS) { const y = P[j].y - GRUESO[j] * this.talla; if (y < this.bajo) this.bajo = y; if (j !== 4 && P[j].y < this.punta.y - 0.004) this.punta.copy(P[j]); }
    this.#huesos(); this.malla.visible = true; this.uA.value = suave(0, 1, this.a); this.malla.material.depthWrite = true; this.uMoja.value = this.moja; this.#agua(dt);
  }
  /** No atraviesa ni el suelo ni las casas: se apoya en ellos. */
  #topa(dt, A) {
    const e = this.empujon.set(0, 0, 0), k = this.talla, l = V(), w = V(); for (let vuelta = 0; vuelta < 2; vuelta++) {
      let peor = 0; const saca = V(); for (let j = 0; j < 25; j++) { const r = GRUESO[j] * k; w.copy(A[j]).add(e); if (w.y > 0.2 || Math.abs(w.x) > 0.5 || w.z < -0.36) continue;
        for (const h of CASAS) { const dx = w.x - h.x + h.n[0] * h.d / 2, dz = w.z - h.z + h.n[1] * h.d / 2; if (dx * dx + dz * dz > 0.012) continue; l.copy(w).applyMatrix4(h.inv); const px = h.w / 2 + r - Math.abs(l.x), pf = h.d / 2 + r - l.z, pa = h.h + 0.03 * Math.max(0, 1 - Math.abs(l.z) / (h.d / 2)) + 0.003 + r - l.y; if (px <= 0 || pf <= 0 || pa <= 0 || l.z < -h.d / 2) continue; const m = Math.min(px, pf, pa); if (m > peor) { peor = m; if (m === pa) saca.set(0, m, 0); else { const s = m === pf ? 1 : Math.sign(l.x), n = m === pf ? h.n : [h.n[1], -h.n[0]]; saca.set(n[0] * m * s, 0, n[1] * m * s); } } } }
      if (!peor) break; e.add(saca); }
    let sube = 0; for (let j = 0; j < 25; j++) sube = Math.max(sube, cerro(A[j].x + e.x, A[j].z + e.z) + GRUESO[j] * k * 0.94 - A[j].y - e.y); e.y += Math.min(sube, 0.25); this.empuja.lerp(e, 1 - Math.exp(-dt / (e.y > this.empuja.y ? 0.035 : 0.09)));
  }
  #huesos() {
    const { P, Q, B, BQ, q, s, m, talla: k } = this, d = V(), e = V(), qb = new THREE.Quaternion(); for (let j = 0; j < 25; j++) {
      const n = sigue(j); let z = k; q.copy(Q[j]); if (n >= 0 && j > 0) { d.subVectors(P[n], P[j]); const l = d.length() || 1e-6; e.copy(FRENTE).applyQuaternion(q); q.premultiply(qb.setFromUnitVectors(e, d.divideScalar(l))); d.subVectors(B[n], B[j]); const lb = d.length(); z = lim(l / lb, 0.5, 1.8); }
      this.uH.value[j].compose(P[j], q, s.set(k, k, z)).multiply(this.inv[j]);
    }
  }
  /** La calca en el techo: palma cerrada, dedos sueltos y manga. */
  calca(techo) {
    if (!this.esta) return; const { P, talla: k, i } = this, f = suave(0, 0.5, this.a), b = (a, c, ra, rc) => { const A = P[a], C = P[c]; techo.capsula(A.x, A.y, A.z, ra * k, C.x, C.y, C.z, rc * k, i, 0.004 + lim(A.y, 0, 0.3) * 0.075, f); };
    for (let d = 0; d < 4; d++) { const o = 5 + d * 5; b(0, o + 1, 0.016, 0.0122); b(o + 1, o + 2, 0.0106, 0.0096); b(o + 2, o + 3, 0.0096, 0.0086); b(o + 3, o + 4, 0.0088, 0.0074); } b(1, 2, 0.014, 0.0122); b(2, 3, 0.0115, 0.0102); b(3, 4, 0.0102, 0.0084); b(2, 6, 0.008, 0.009);
    const w = V(0, 0, 0.27).applyQuaternion(this.Q[0]).add(P[0]); techo.capsula(P[0].x, P[0].y, P[0].z, 0.026 * k, w.x, w.y, w.z, 0.047 * k, i, 0.012, f);
  }
  /** Un punto del dedo d, a s metros de la yema, por encima: donde pisa quien va montado. */
  sobre(d, s, sale, n = null) {
    const { P } = this, h = DEDOS[d]; let k = 0, r = s; for (; k < 3; k++) { const l = P[h[k]].distanceTo(P[h[k + 1]]); if (r <= l || k === 2) { r = lim(r / l); break; } r -= l; } const a = P[h[k]], b = P[h[k + 1]], g = (GRUESO[h[k]] + (GRUESO[h[k + 1]] - GRUESO[h[k]]) * r) * this.talla; sale.lerpVectors(a, b, r);
    const u = V().subVectors(b, a).normalize(), x = V(0, 1).addScaledVector(u, -u.y); if (x.lengthSq() < 0.06) x.addScaledVector(V(0, 1).applyQuaternion(this.Q[h[1]]), 0.3); x.normalize(); sale.addScaledVector(x, g * 0.95); n?.copy(x).lerp(ARRIBA, 0.6).normalize(); return u; // u: hacia dónde queda la palma
  }

  // ---- el agua ----
  /** Le cae una gota encima. */
  recibe(x, z) { this.moja = Math.min(1, this.moja + 0.0007); if (this.normal.y > 0.55 && Math.hypot(x - this.palma.x, z - this.palma.z) < 0.04 * this.talla) this.agua = Math.min(1.1, this.agua + 0.0038); else this.goteo = Math.min(6, this.goteo + 0.07); }
  #agua(dt) {
    const n = this.normal, k = this.talla, cabe = suave(0.80, 0.975, n.y), sobra = this.agua - cabe; this.caudal += ((sobra > 0 ? lim(0.25 + sobra * 2.2) : 0) - this.caudal) * Math.min(1, dt * 9); if (this.caudal < 0.02) this.caudal = 0; if (sobra > 0) this.agua = Math.max(cabe, this.agua - dt * (0.12 + 0.55 * this.caudal));
    const ve = this.agua > 0.03 && n.y > 0.5; this.charco.visible = ve; const c = V().copy(this.palma).addScaledVector(this.dedos, -0.004 * k); if (ve) { const h = lim(this.agua), R = (0.011 + 0.0165 * Math.sqrt(h)) * k; this.charco.position.copy(c).addScaledVector(n, (0.0068 + 0.0052 * h) * k); const x = V(this.dedos.x, 0, this.dedos.z).normalize(); this.charco.quaternion.setFromRotationMatrix(this.m.makeBasis(V(-x.z, 0, x.x), ARRIBA, V().copy(x).negate())); this.charco.scale.set(R * 0.92, 1, R * 1.12); this.charco.material.uniforms.uA.value = this.uA.value; }
    const F = this.cae; F.hay = this.caudal > 0.05; this.chorro.visible = F.hay; if (!F.hay) return; const d = V(n.x, 0, n.z); if (d.lengthSq() < 1e-4) d.copy(this.dedos).setY(0); d.normalize(); const t = d.clone().addScaledVector(n, -d.dot(n)).normalize(), p = c.addScaledVector(t, 0.041 * k).addScaledVector(n, 0.004 * k), v = t.multiplyScalar(0.16 + 0.16 * this.caudal), g = 3.2, y0 = p.y, fin = (Math.min(0, v.y) + Math.sqrt(v.y * v.y + 2 * g * Math.max(0.002, y0))) / g;
    F.x = p.x + v.x * fin; F.y = 0; F.z = p.z + v.z * fin; const u = this.chorro.material.uniforms; u.uP.value.copy(p); u.uV.value.copy(v); u.uG.value.set(g, fin, 0.0012 + 0.0031 * this.caudal, this.uA.value);
  }
  #charco() { // agua quieta: siempre a nivel, aunque la palma se incline; la orilla la pone la propia piel
    const m = new THREE.Mesh(new THREE.CircleGeometry(1, 40).rotateX(-Math.PI / 2), material({ propios: { uA: { value: 1 } }, transparent: true, depthWrite: false, vert: 'varying vec3 vO; varying vec2 vU; void main(){ vU = position.xz; vO = normalize(mat3(uInv) * ((modelMatrix * vec4(position, 1.0)).xyz - cameraPosition)); gl_Position = projectionMatrix * (modelViewMatrix * vec4(position, 1.0)); }',
      frag: 'uniform float uA; varying vec3 vO; varying vec2 vU; void main(){ float r = length(vU); vec2 o = vec2(0.0); for (int i = 0; i < 4; i++) { float f = float(i), t = uT * 1.7 + f * 0.27, k = floor(t); vec2 c = vec2(fract(sin(k * 12.9 + f * 3.1) * 437.5), fract(sin(k * 78.2 + f * 7.7) * 437.5)) * 1.3 - 0.65; vec2 d = vU - c; float l = length(d) + 1e-4, e = fract(t); o += d / l * sin((l - e * 1.1) * 26.0) * exp(-abs(l - e * 1.1) * 9.0) * (1.0 - e); } vec3 n = normalize(vec3(o.x * 0.38 * uLluvia, 1.0, o.y * 0.38 * uLluvia)); n = normalize(n + vec3(vU.x, 0.0, vU.y) * smoothstep(0.8, 1.0, r) * 1.2); vec3 q = reflect(vO, n); float f = 0.06 + 0.94 * pow(1.0 - max(dot(-vO, n), 0.0), 4.0); vec3 c = boveda(vec3(q.x, abs(q.y), q.z)) * (0.35 + f) + (uSol * 0.6 + uCielo * 0.7) * pow(max(dot(q, normalize(vec3(-0.2, 0.9, -0.3))), 0.0), 90.0) * 2.0; gl_FragColor = vec4(revela(c + vec3(0.01, 0.06, 0.09) + uCielo * 0.5 * smoothstep(0.80, 0.97, r)), (0.34 + 0.6 * f) * smoothstep(1.0, 0.93, r) * uA); }' })); m.renderOrder = 3; m.visible = false; m.name = 'charco'; m.frustumCulled = false; return m;
  }
  #chorro() {
    const g = new THREE.CylinderGeometry(1, 1, 1, 9, 22, true).translate(0, 0.5, 0), m = new THREE.Mesh(g, material({ propios: { uP: { value: V() }, uV: { value: V() }, uG: { value: new THREE.Vector4() } }, transparent: true, depthWrite: false,
      vert: 'uniform vec3 uP, uV; uniform vec4 uG; varying vec3 vN, vD; varying float vH; void main(){ float t = position.y * uG.y; vH = position.y; vec3 v = uV - vec3(0.0, uG.x * t, 0.0), p = uP + uV * t - vec3(0.0, 0.5 * uG.x * t * t, 0.0), d = normalize(v), x = normalize(cross(d, vec3(0.31, 0.1, 0.95))), y = cross(x, d); float r = uG.z * mix(1.0, 0.55, vH) * (1.0 + 0.24 * sin(vH * 24.0 - uT * 34.0) * vH) * mix(1.6, 1.0, smoothstep(0.0, 0.16, vH)); vN = x * position.x + y * position.z; p += vN * r + x * 0.0012 * sin(vH * 9.0 - uT * 17.0) * vH; vec4 w = modelMatrix * vec4(p, 1.0); vD = normalize((uInv * w).xyz - (uInv * vec4(cameraPosition, 1.0)).xyz); gl_Position = projectionMatrix * (viewMatrix * w); }',
      frag: 'uniform vec4 uG; varying vec3 vN, vD; varying float vH; void main(){ vec3 n = normalize(vN); float f = pow(1.0 - abs(dot(vD, n)), 2.0); vec3 r = reflect(vD, n), c = boveda(vec3(r.x, abs(r.y), r.z)) * (0.45 + f) + (uSol * 0.5 + uCielo * 0.5) * pow(max(dot(r, normalize(vec3(-0.2, 0.9, -0.3))), 0.0), 24.0) * 1.5; gl_FragColor = vec4(revela(c + uCielo * 0.08), (0.34 + 0.62 * f) * uG.w); }' })); m.frustumCulled = false; m.renderOrder = 4; m.visible = false; m.name = 'chorro'; return m;
  }
}
