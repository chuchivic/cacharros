// El gato: sentado en la estantería y, al final, asomado por debajo del sofá. La cabeza te sigue y una pata se estira hasta donde haga falta.
import * as THREE from 'three';
import { DE, solido, material } from './mundo.js';
import { Obra, esculpe } from './obra.js';

const NARANJA = new THREE.Color(0xd9813a), OSCURO = new THREE.Color(0xa24c1c), CREMA = new THREE.Color(0xf6e2c4), aux = new THREE.Color(), acota = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), suave = (a, b, x) => { const t = acota((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const mezcla = (k, crema) => aux.copy(NARANJA).lerp(OSCURO, k).lerp(CREMA, crema).getHex();
const HOMBRO = [2.7, 12.6, 3.4], CUELLO = [0, 16.6, 4.4], BRAZO = 12.4;

function cabeza() { // mira hacia +Z; el origen, en el cuello
  const y = 3.4, z = 1.6, p = [{ c: [0, y, z], r: [5.1, 4.4, 4.5] }, { c: [2.7, y - 1.5, z + 2.0], r: [2.5, 2.1, 2.3] }, { c: [-2.7, y - 1.5, z + 2.0], r: [2.5, 2.1, 2.3] }, { c: [0, y - 0.7, z + 3.9], r: [1.5, 1.4, 1.5] }, { c: [1.0, y - 1.55, z + 4.4], r: [1.35, 1.05, 1.2], funde: 0.5 }, { c: [-1.0, y - 1.55, z + 4.4], r: [1.35, 1.05, 1.2], funde: 0.5 }, { c: [0, y - 2.7, z + 3.7], r: [1.1, 0.8, 1.0], funde: 0.6 }];
  for (const l of [-1, 1]) { for (let i = 0; i < 4; i++) p.push({ a: [l * (1.5 + i * 0.9), y + 3.1 - i * 0.35, z - 0.3], b: [l * 3.9, y + 7.6, z - 0.5], r: 0.75, r2: 0.28, funde: 0.7 }); p.push({ c: [l * 3.35, y + 4.9, z + 0.75], r: [0.95, 1.7, 0.75], resta: true, funde: 0.5 }); p.push({ c: [l * 2.05, y + 0.75, z + 4.1], r: [1.35, 1.2, 0.9], resta: true, funde: 1.0 }); } // orejas, su hueco y las cuencas
  const o = new Obra(); o.pon(esculpe(p, 0.36, 1.6), { de: DE.pelo, tono: (v) => { const X = v.x, Y = v.y - y, Z = v.z - z, crema = suave(1.6, 0.2, Math.hypot(X * 0.42, (Y + 1.9) * 0.62, (Z - 4.4) * 0.45)), oreja = suave(1.7, 0.9, Math.hypot((Math.abs(X) - 3.35) * 1.4, (Y - 4.9) * 0.75, (Z - 0.6) * 1.1)); if (oreja > 0.3 && Z > 0) return aux.copy(NARANJA).lerp(new THREE.Color(0xe9a493), oreja).getHex(); const frente = Z > 0 && Y > 1.6 ? suave(0.25, 0.7, Math.sin(X * 2.6 + Math.PI / 2)) * suave(1.4, 2.4, Y) : 0, lado = suave(0.2, 0.7, Math.sin(Y * 2.0 + Math.abs(X) * 0.8)) * suave(2.6, 3.8, Math.abs(X)), nuca = suave(0.2, 0.8, Math.sin(Z * 2.2)) * suave(0, -2, Z); return mezcla(Math.max(frente, lado, nuca) * (1 - crema), crema); } });
  o.bola(0.62, { en: [0, y - 0.62, z + 5.35], escala: [1.15, 0.72, 0.7], color: 0xd9776e, de: DE.plastico }, 14); for (const l of [-1, 1]) for (let i = 0; i < 4; i++) o.barra([l * 1.5, y - 1.2 - i * 0.28, z + 5.0], [l * (7.4 - i * 0.5), y - 0.2 - i * 1.05, z + 4.2 - i * 0.2], 0.045, { color: 0xfff6e6 }, 5);
  o.barra([0, y - 1.05, z + 5.55], [0, y - 1.9, z + 5.5], 0.07, { color: 0x6b2a1a }, 6); for (const l of [-1, 1]) o.barra([0, y - 1.95, z + 5.48], [l * 1.0, y - 2.45, z + 5.05], 0.07, { color: 0x6b2a1a }, 6); return o.geometria();
}
function cuerpo() {
  const p = [{ c: [0, 6.6, -4.2], r: [6.4, 6.6, 6.2] }, { a: [0, 8, -3], b: [0, 15.4, 3.0], r: 5.6, r2: 3.8 }, { c: [0, 12.2, 2.9], r: [4.0, 4.2, 3.1] }, { c: [5.0, 4.2, -1.2], r: [2.7, 4.2, 5.0] }, { c: [-5.0, 4.2, -1.2], r: [2.7, 4.2, 5.0] }, { c: [5.2, 1.3, 4.0], r: [1.7, 1.3, 2.8], funde: 0.8 }, { c: [-5.2, 1.3, 4.0], r: [1.7, 1.3, 2.8], funde: 0.8 }, { a: [-2.5, 12, 3.4], b: [-2.2, 2.0, 5.2], r: 1.9, r2: 1.35, funde: 1.2 }, { c: [-2.2, 1.15, 6.0], r: [1.7, 1.2, 2.1], funde: 0.8 }];
  let a = [0, 1.8, -9.5]; for (let i = 1; i <= 9; i++) { const g = -Math.PI / 2 - i * 0.26, b = [Math.cos(g) * -(9.6 + i * 0.05), 1.55, -1.0 + Math.sin(g) * 9.2]; p.push({ a, b, r: 1.45 - i * 0.03, r2: 1.42 - i * 0.03, funde: 0.5 }); a = b; }
  const o = new Obra(); o.pon(esculpe(p, 0.55, 2.2), { de: DE.pelo, tono: (v) => { const crema = Math.max(suave(3.2, 1.2, Math.abs(v.x)) * suave(2.0, 4.0, v.z) * suave(7, 10, v.y), suave(2.0, 1.2, v.y) * suave(2.5, 4, v.z)), r = Math.sin(v.y * 1.15 + Math.abs(v.x) * 0.35 - v.z * 0.35), cola = v.y < 3.4 && v.z < -3; return mezcla(suave(0.25, 0.75, cola ? Math.sin((v.x - v.z) * 0.9) : r) * (1 - crema), crema); } }); return o.geometria();
}
function pata() { // cuelga hacia -Y desde el hombro
  const p = [{ a: [0, 0.6, 0], b: [0, -5.5, 0.3], r: 2.2, r2: 1.6 }, { a: [0, -5.5, 0.3], b: [0, -BRAZO + 1.4, 0], r: 1.6, r2: 1.3 }, { c: [0, -BRAZO + 0.6, 0.5], r: [1.75, 1.35, 1.9] }]; for (const x of [-1.05, -0.36, 0.36, 1.05]) p.push({ c: [x, -BRAZO + 0.05, 1.7 - Math.abs(x) * 0.3], r: [0.52, 0.72, 0.75], funde: 0.25 });
  const o = new Obra(); o.pon(esculpe(p, 0.3, 0.9), { de: DE.pelo, tono: (v) => { const crema = suave(-BRAZO + 4.5, -BRAZO + 2.5, v.y); return mezcla(suave(0.2, 0.7, Math.sin(v.y * 1.7)) * (1 - crema), crema); } }); return o.geometria();
}
const ojo = (U) => material({ propios: U, vert: 'varying vec3 vN, vW; varying vec3 vP; void main(){ vP = position; vN = mat3(modelMatrix) * normal; vec4 q = modelMatrix * vec4(position, 1.0); vW = q.xyz; gl_Position = projectionMatrix * (viewMatrix * q); }',
  frag: /* glsl */`uniform float uLuce, uParp, uPup; uniform vec2 uMira; varying vec3 vN, vW, vP; void main(){ vec3 n = normalize(vN), v = normalize(vW - cameraPosition), q = normalize(vP); vec2 a = q.xy - uMira * 0.35; float d = length(a), pup = 1.0 - smoothstep(-0.04, 0.04, abs(a.x) / uPup + pow(abs(a.y) / 0.72, 2.0) - 1.0);
    vec3 c = mix(vec3(0.62, 0.72, 0.20), vec3(0.86, 0.62, 0.16), 1.0 - smoothstep(0.25, 0.75, d)) * (0.75 + 0.5 * texture2D(tRuido, vec2(atan(a.y, a.x) * 0.9, d * 0.4)).r); c = mix(c, vec3(0.012), pup); vec3 l = c * (vec3(0.75, 0.66, 0.55) + SOLC * 0.4 * max(dot(n, uSol), 0.0) * ventana(vW, uSol, 0.02)) + c * uLuce * 1.6 + vec3(0.35, 0.75, 0.55) * uLuce * pup * 0.12;
    vec3 r = reflect(v, n); l += vec3(2.4) * smoothstep(0.86, 0.90, dot(r, normalize(vec3(0.7, 0.62, 0.2)))); float par = abs(q.y - 0.06) - (1.0 - uParp) * 0.95; l = mix(l, vec3(0.62, 0.30, 0.12), smoothstep(-0.02, 0.02, par)); gl_FragColor = vec4(revela(bruma(l, cameraPosition, vW)), 1.0); }` });

export class Gato {
  constructor() {
    this.grupo = new THREE.Group(); this.grupo.name = 'gato'; const mat = solido(), gC = cabeza(); this.u = { uLuce: { value: 0 }, uParp: { value: 0 }, uPup: { value: 0.32 }, uMira: { value: new THREE.Vector2() } }; const mo = ojo(this.u), gO = new THREE.SphereGeometry(1.42, 24, 18);
    this.cuerpo = new THREE.Mesh(cuerpo(), mat); this.cabeza = new THREE.Group(); this.cabeza.add(new THREE.Mesh(gC, mat)); for (const l of [-1, 1]) { const m = new THREE.Mesh(gO, mo); m.position.set(l * 2.05, 4.1, 4.55); m.rotation.y = l * 0.24; m.scale.set(1, 0.98, 0.85); this.cabeza.add(m); }
    this.pata = new THREE.Mesh(pata(), mat); this.grupo.add(this.cuerpo, this.cabeza, this.pata); this.q = new THREE.Quaternion(); this.qp = new THREE.Quaternion(); this.a = new THREE.Vector3(); this.b = new THREE.Vector3(); this.m = new THREE.Matrix4(); this.sig = 2; this.pat = 0; this.sitio = new THREE.Vector3(); this.sentado();
  }
  /** En la estantería, a tu izquierda. */
  sentado() { this.bajo = false; this.grupo.position.copy(this.sitio.set(-17, 428, -5)); this.grupo.rotation.y = 0.78; this.cuerpo.visible = true; this.cabeza.position.set(...CUELLO); this.hombro = HOMBRO; this.u.uLuce.value = 0; this.u.uPup.value = 0.32; this.pata.position.set(...HOMBRO); this.asoma = 1; }
  /** Tumbado al otro lado del sofá: sólo la cabeza y una pata. */
  tumbado() { this.bajo = true; this.grupo.position.copy(this.sitio.set(-3.5, 0.4, -1871)); this.grupo.rotation.y = 0.05; this.cuerpo.visible = false; this.hombro = [7.5, 3.4, -3]; this.pata.position.set(...this.hombro); this.u.uPup.value = 0.62; this.asoma = 0; }
  /** ojos: a quién mira. pata: dónde poner la punta de la pata, en el mundo (o null). k: cuánto, de 0 a 1. */
  actualiza(dt, t, ojos, pata, k) {
    const G = this.grupo; G.position.copy(this.sitio); if (pata && !this.bajo) G.position.add(this.a.copy(pata).sub(this.sitio).setY(0).normalize().multiplyScalar(4.5 * k)); if (this.bajo) { this.cabeza.position.set((1 - this.asoma) * -16, 2.0, 0); this.u.uLuce.value = 0.55 * this.asoma; } G.updateMatrixWorld(true);
    this.a.copy(ojos); G.worldToLocal(this.a).sub(this.cabeza.position); const gy = acota(Math.atan2(this.a.x, this.a.z), -1.1, 1.1), gx = acota(-Math.atan2(this.a.y - 3.5, Math.hypot(this.a.x, this.a.z)), -0.7, this.bajo ? 0.12 : 0.85); this.q.setFromEuler(new THREE.Euler(gx, gy, (this.bajo ? 0.14 : 0.10) * Math.sin(t * 0.5), 'YXZ')); this.cabeza.quaternion.slerp(this.q, 1 - Math.exp(-dt * 3.2));
    this.sig -= dt; if (this.sig < 0) this.sig = 2.2 + 3 * Math.random(); this.u.uParp.value = this.sig < 0.32 ? Math.sin(this.sig / 0.32 * Math.PI) : 0;
    this.b.set(this.bajo ? 7.5 : 2.4, 1.0, this.bajo ? 7 : 6.0); if (pata) { this.a.copy(pata); G.worldToLocal(this.a); this.b.lerp(this.a, k); } this.a.set(...this.hombro); this.b.sub(this.a); const l = this.b.length(); this.pata.scale.set(1, l / BRAZO, 1); this.qp.setFromUnitVectors(new THREE.Vector3(0, -1, 0), this.b.normalize()); this.pata.quaternion.copy(this.qp);
  }
}
