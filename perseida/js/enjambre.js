// No vas sola: el cometa soltó millones de granos que viajan en paralelo. En el espacio son destellos que giran al sol; al entrar en el
// aire, unos cuantos se encienden a tu lado, cada uno con su estela, y como todos van a la misma velocidad parecen quietos.
import * as THREE from 'three';
import { brilla } from './mundo.js';
import { DIR } from './mota.js';

export class Enjambre {
  constructor() {
    this.grupo = new THREE.Group(); this.grupo.name = 'enjambre'; this.uVe = { value: 1 }; this.uArde = { value: 0 }; this.uDeriva = { value: 0 };
    // granos al sol
    const N = 260, P = new Float32Array(N * 3), S = new Float32Array(N * 4); for (let i = 0; i < N; i++) { const r = 5 + 240 * Math.pow(Math.random(), 1.6), d = new THREE.Vector3().randomDirection().multiplyScalar(r); P.set([d.x, d.y, d.z], i * 3); S.set([Math.random(), Math.random(), Math.random(), Math.random()], i * 4); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aS', new THREE.Float32BufferAttribute(S, 4));
    this.granos = new THREE.Points(g, brilla({ propios: { uVe: this.uVe, uDeriva: this.uDeriva },
      vert: /* glsl */`uniform float uVe, uDeriva; attribute vec4 aS; varying float vB;
      void main(){ vec3 p = position + (vec3(aS.x, aS.y, aS.z) - 0.5) * uDeriva * 6.0; vec4 m = viewMatrix * vec4(p, 1.0); float gira = pow(0.5 + 0.5 * sin(uT * (0.6 + 1.4 * aS.w) + aS.x * 40.0), 6.0);
        vB = uVe * (0.12 + 0.9 * gira) * (0.5 + aS.z); gl_PointSize = clamp(60.0 * (0.4 + aS.y) / -m.z, 1.0, 6.0); gl_Position = projectionMatrix * m; }`,
      frag: 'varying float vB; void main(){ vec2 p = gl_PointCoord - 0.5; gl_FragColor = vec4(vec3(1.0, 0.95, 0.85) * vB * smoothstep(0.5, 0.0, length(p)), 1.0); }' }));
    this.granos.frustumCulled = false;
    // otros meteoros: una lámina cada uno, con la cabeza delante y la estela atrás
    const M = 16, q = new THREE.PlaneGeometry(1, 1), gi = new THREE.InstancedBufferGeometry(); gi.index = q.index; gi.setAttribute('position', q.attributes.position); gi.setAttribute('uv', q.attributes.uv);
    const A = new Float32Array(M * 4), B = new Float32Array(M * 4), x = new THREE.Vector3().crossVectors(DIR, new THREE.Vector3(0, 1, 0)).normalize(), y = new THREE.Vector3().crossVectors(x, DIR);
    for (let i = 0; i < M; i++) { const a = i / M * Math.PI * 2 + Math.random() * 0.4, r = 25 + 260 * Math.pow(Math.random(), 1.3), c = x.clone().multiplyScalar(Math.cos(a) * r).addScaledVector(y, Math.sin(a) * r * 0.7).addScaledVector(DIR, (Math.random() - 0.3) * 160); A.set([c.x, c.y, c.z, Math.random()], i * 4); B.set([Math.random(), Math.random(), Math.random(), Math.random()], i * 4); }
    gi.setAttribute('aA', new THREE.InstancedBufferAttribute(A, 4)); gi.setAttribute('aB', new THREE.InstancedBufferAttribute(B, 4)); gi.instanceCount = M;
    this.otros = new THREE.Mesh(gi, brilla({ propios: { uD: { value: DIR }, uArde: this.uArde }, side: THREE.DoubleSide,
      vert: /* glsl */`uniform vec3 uD; uniform float uArde; attribute vec4 aA, aB; varying vec2 vU; varying float vB, vL;
      void main(){
        float largo = 90.0 + 420.0 * aB.x, ancho = 1.0 + 2.2 * aB.y, en = smoothstep(aA.w * 0.55, aA.w * 0.55 + 0.25, uArde) * smoothstep(1.0, 0.82 + 0.15 * aB.z, uArde);
        vec3 c = aA.xyz + uD * (uArde * 40.0 * (aB.w - 0.5)), w = normalize(cross(uD, c - cameraPosition)); float s = uv.y; // s = 1: la cabeza
        float a = mix(-largo * en, ancho * 2.0, s), x = (uv.x - 0.5) * ancho * 4.0; vec3 p = c + uD * a + w * x; vU = vec2(x / ancho, a / ancho); vB = en * (0.6 + 0.6 * aB.z); vL = largo / ancho;
        gl_Position = projectionMatrix * (viewMatrix * vec4(p, 1.0));
      }`,
      frag: 'varying vec2 vU; varying float vB, vL; void main(){ float x = vU.x, a = vU.y, cab = exp(-(a * a + x * x) / 0.35), atras = a < 0.0 ? exp(a / vL * 3.0) : 0.0, cola = atras * exp(-x * x / (0.08 + 0.5 * (1.0 - atras))); vec3 c = fuego(0.95) * cab * 2.2 + fuego(0.5) * cola * 0.55 + vec3(0.2, 0.9, 0.45) * 0.18 * cola * (1.0 - atras); gl_FragColor = vec4(c * vB, 1.0); }' }));
    this.otros.frustumCulled = false; this.otros.renderOrder = 4;
    this.grupo.add(this.granos, this.otros);
  }
  /** ve: los granos al sol (0-1); arde: lo avanzada que va la entrada (0-1); deriva: segundos de años que pasan. */
  actualiza(ve, arde, deriva) { this.uVe.value = ve; this.granos.visible = ve > 0.01; this.uArde.value = arde; this.otros.visible = arde > 0.01 && arde < 1; this.uDeriva.value = deriva; }
}
