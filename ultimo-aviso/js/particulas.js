// Rayas de aire: segmentos finos que pasan alrededor, en el sentido de la marcha. Dan velocidad también en los saltos, donde no hay nada cerca.
import * as THREE from 'three';
import { material } from './mundo.js';
import { azar } from './pista.js';

export class Viento {
  constructor(n = 60) {
    const g = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(1, 1), d = new Float32Array(n * 4); g.index = q.index; g.setAttribute('position', q.attributes.position); for (let i = 0; i < n; i++) { const a = azar(i) * 6.283, r = 1.7 + 5 * azar(i + 500); d.set([Math.cos(a) * r, Math.sin(a) * r + 0.6, azar(i + 900), azar(i + 1300)], i * 4); } g.setAttribute('aR', new THREE.InstancedBufferAttribute(d, 4)); g.instanceCount = n;
    this.u = { uOjo: { value: new THREE.Vector3() }, uDir: { value: new THREE.Vector3(0, 0, -1) }, uAnda: { value: 0 }, uAlfa: { value: 0 } }; this.anda = 0;
    this.malla = new THREE.Mesh(g, material({ transparent: true, depthWrite: false, side: THREE.DoubleSide, propios: this.u,
      vert: `attribute vec4 aR; uniform vec3 uOjo, uDir; uniform float uAnda, uAlfa; varying float vA; void main(){ float z = fract(aR.z + uAnda * (0.7 + 0.6 * aR.w)) * 50.0 - 12.0; vec3 D = -uDir, X = normalize(cross(vec3(0.0, 1.0, 0.0), D)), Y = cross(D, X), c = uOjo + X * aR.x + Y * aR.y - D * (26.0 - z), w = c + D * position.y * 2.6; vec3 l = normalize(cross(D, c - uOjo)); w += l * position.x * 0.011; vA = uAlfa * (0.5 - abs(position.y)) * 2.0 * smoothstep(38.0, 20.0, length(c - uOjo)) * smoothstep(0.8, 2.0, length(c - uOjo)); gl_Position = projectionMatrix * (viewMatrix * vec4(w, 1.0)); }`,
      frag: 'varying float vA; void main(){ gl_FragColor = vec4(0.9, 0.92, 0.95, vA); }' })); this.malla.frustumCulled = false; this.malla.name = 'viento'; this.malla.renderOrder = 130;
  }
  actualiza(dt, ojo, T, v, aire) { const u = this.u; this.anda = (this.anda + v * dt / 50) % 1000; u.uAnda.value = this.anda; u.uOjo.value.copy(ojo); u.uDir.value.set(...T); u.uAlfa.value = Math.min(0.3, Math.max(0, (v - 20) / 130)) * (aire ? 1.3 : 1); this.malla.visible = u.uAlfa.value > 0.01; }
}
