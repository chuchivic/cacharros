// El cometa Swift-Tuttle en 1479, cerca del Sol: un núcleo oscuro con chorros de gas por el lado del sol, la coma y dos colas.
// Se dibuja a 1.600 m y se encoge para alejarse: así no hace falta un plano lejano enorme.
import * as THREE from 'three';
import { material, brilla, U } from './mundo.js';

const LEJOS = 1600, HACIA0 = new THREE.Vector3(-0.72, 0.2, -0.66).normalize(), HACIA1 = new THREE.Vector3(-0.9, 0.32, 0.3).normalize();

function nucleo() {
  const g = new THREE.SphereGeometry(1, 64, 40), p = g.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const k = 1 + 0.16 * Math.sin(v.x * 3.1 + 1) * Math.sin(v.y * 2.3) + 0.08 * Math.sin(v.z * 7 + v.x * 4) + 0.05 * Math.sin(v.y * 13 + v.z * 9); v.multiplyScalar(k); v.x *= 1.35; p.setXYZ(i, v.x, v.y, v.z); } // alargado, como una patata
  g.computeVertexNormals(); return g;
}
// una lámina que siempre da la cara a quien mira y se estira a lo largo de un eje; s va de 0 (cabeza) a 1 (punta)
const LAMINA = /* glsl */`uniform vec3 uEje; uniform float uLargo, uAncho, uCurva; varying vec2 vU;
void main(){ vec3 c = (modelMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz, e = normalize(uEje), w = normalize(cross(e, c - cameraPosition)); float s = uv.y, k = length((modelMatrix * vec4(1.0, 0.0, 0.0, 0.0)).xyz);
  vec3 p = c + e * s * uLargo * k + w * (uv.x - 0.5) * uAncho * k * (0.25 + s) + w * uCurva * s * s * uLargo * k; vU = uv; gl_Position = projectionMatrix * (viewMatrix * vec4(p, 1.0)); }`;

export class Cometa {
  constructor() {
    this.grupo = new THREE.Group(); this.grupo.name = 'cometa'; this.uA = { value: 1 };
    const roca = new THREE.Mesh(nucleo(), material({ propios: { uA: this.uA },
      vert: 'varying vec3 vN, vL; void main(){ vL = position; vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * (viewMatrix * (modelMatrix * vec4(position, 1.0))); }',
      frag: /* glsl */`uniform float uA; varying vec3 vN, vL; void main(){ vec3 n = normalize(vN); float a = texture2D(tRuido, vL.xy * 0.8 + vL.z * 0.3).r, b = texture2D(tRuido, vL.zy * 2.0).b;
        float l = max(dot(n, uSol), 0.0); vec3 c = vec3(0.04, 0.036, 0.032) * (0.4 + a) * (l * 2.2 + 0.01) + vec3(0.6, 0.65, 0.7) * smoothstep(0.7, 0.74, b) * l * 0.25; gl_FragColor = vec4(revela(c * uA), 1.0); }` }));
    // los chorros: conos de luz por el lado del sol
    const chorro = new THREE.ConeGeometry(0.22, 1.6, 20, 1, true); chorro.translate(0, -0.8, 0); chorro.rotateX(Math.PI); // la punta en el núcleo
    const mc = brilla({ propios: { uA: this.uA }, side: THREE.DoubleSide, vert: 'varying vec2 vU; varying vec3 vN, vW; void main(){ vU = uv; vec4 q = modelMatrix * vec4(position, 1.0); vW = q.xyz; vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * (viewMatrix * q); }',
      frag: 'uniform float uA; varying vec2 vU; varying vec3 vN, vW; void main(){ float c = pow(abs(dot(normalize(vN), normalize(vW - cameraPosition))), 2.0), f = texture2D(tRuido, vec2(vU.x * 2.0, vU.y * 1.5 - uT * 0.4)).r; gl_FragColor = vec4(vec3(0.75, 0.8, 0.9) * c * (1.0 - vU.y) * vU.y * 3.0 * (0.3 + 0.8 * f) * 0.35 * uA, 1.0); }' });
    this.chorros = [[0.9, 0.3, 0.2], [0.7, -0.4, 0.5], [0.8, 0.5, -0.4]].map((d) => { const m = new THREE.Mesh(chorro, mc); m.lookAt(new THREE.Vector3(...d)); m.rotateX(Math.PI / 2); m.position.set(...d).normalize().multiplyScalar(0.85); return m; });
    const quad = () => { const g = new THREE.PlaneGeometry(1, 1); g.translate(0.5, 0.5, 0); return g; };
    // la coma y las colas: láminas que dan la cara; la de gas, recta y azul; la de polvo, ancha y curva
    const cola = (largo, ancho, curva, color, f) => { const m = new THREE.Mesh(quad(), brilla({ propios: { uEje: { value: new THREE.Vector3() }, uLargo: { value: largo }, uAncho: { value: ancho }, uCurva: { value: curva }, uA: this.uA }, side: THREE.DoubleSide, vert: LAMINA,
      frag: `uniform float uA; varying vec2 vU; void main(){ float x = abs(vU.x - 0.5) * 2.0, n = texture2D(tRuido, vec2(vU.x * 3.0, vU.y * 2.0 - uT * 0.05)).r; gl_FragColor = vec4(vec3(${color}) * pow(1.0 - vU.y, 1.5) * smoothstep(1.0, 0.0, x) * smoothstep(0.0, 0.06, vU.y) * (0.6 + 0.6 * n) * ${f} * uA, 1.0); }` })); m.frustumCulled = false; return m; };
    this.gas = cola(14, 0.8, 0, '0.35, 0.6, 1.3', '0.55'); this.polvo = cola(10, 2.6, 0.25, '1.2, 1.0, 0.75', '0.4');
    this.coma = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), brilla({ propios: { uA: this.uA }, side: THREE.DoubleSide,
      vert: 'varying vec2 vU; void main(){ vU = uv - 0.5; vec3 c = (modelMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz; float k = length((modelMatrix * vec4(1.0, 0.0, 0.0, 0.0)).xyz) * 7.0; vec3 f = normalize(cameraPosition - c), x = normalize(cross(vec3(0.0, 1.0, 0.0), f)), y = cross(f, x); gl_Position = projectionMatrix * (viewMatrix * vec4(c + (x * vU.x + y * vU.y) * k, 1.0)); }',
      frag: 'uniform float uA; varying vec2 vU; void main(){ float r = length(vU) * 2.0; gl_FragColor = vec4(vec3(0.75, 0.85, 1.0) * (exp(-r * 3.2) * 0.75 + exp(-r * 9.0) * 1.1) * (1.0 - smoothstep(0.75, 1.0, r)) * uA, 1.0); }' }));
    this.coma.frustumCulled = false; for (const o of [this.gas, this.polvo, this.coma]) o.renderOrder = 3;
    this.cuerpo = new THREE.Group(); this.cuerpo.add(roca, ...this.chorros); this.grupo.add(this.cuerpo, this.coma, this.gas, this.polvo); this.v = new THREE.Vector3();
  }
  /** a: 1 al principio y 0 cuando ya no se ve. Se encoge para irse lejos. */
  actualiza(a, t) {
    this.grupo.visible = a > 0.001; if (!this.grupo.visible) return; const ida = 1 - a, k = 1 / (1 + 40 * ida * ida * ida) ; // se aleja deprisa al principio de los años
    this.v.copy(HACIA0).lerp(HACIA1, THREE.MathUtils.smoothstep(ida, 0, 1)).normalize().multiplyScalar(LEJOS); this.grupo.position.copy(this.v); const r = 430 * k; this.cuerpo.scale.setScalar(r); this.cuerpo.rotation.set(0.3, t * 0.03, 0.1);
    this.coma.scale.setScalar(r); this.uA.value = Math.min(1, a * 3);
    const anti = U.uSol.value.clone().negate(); for (const c of [this.gas, this.polvo]) { c.scale.setScalar(r); c.material.uniforms.uEje.value.copy(anti); }
  }
}
