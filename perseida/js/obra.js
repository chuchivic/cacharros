// Mallas de color liso hechas de piezas sueltas, y el material que las pinta. Las manos, el reloj, la silla, la niña y el pueblo.
import * as THREE from 'three';
import { material } from './mundo.js';

const lineal = (h) => new THREE.Color(h); // three pasa los colores de pantalla a lineal
export function redonda(w, h, d, r, n = 4) { // caja con los cantos redondeados
  const g = new THREE.BoxGeometry(w, h, d, n * 2, n * 2, n * 2), p = g.attributes.position, q = g.attributes.normal, v = new THREE.Vector3(), c = new THREE.Vector3(), m = new THREE.Vector3(w / 2 - r, h / 2 - r, d / 2 - r);
  const mueve = (x, t, k) => { const u = x / (t / 2), a = Math.abs(u), corte = k / (t / 2); return Math.sign(u) * (a > 0.501 ? corte + (1 - corte) * (a - 0.5) * 2 : a * 2 * corte) * t / 2; }; // los cortes, juntos en las esquinas
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); v.set(mueve(v.x, w, m.x), mueve(v.y, h, m.y), mueve(v.z, d, m.z)); c.copy(v).clamp(m.clone().negate(), m); v.sub(c); if (v.lengthSq() < 1e-12) v.fromBufferAttribute(q, i); v.normalize(); q.setXYZ(i, v.x, v.y, v.z); v.multiplyScalar(r).add(c); p.setXYZ(i, v.x, v.y, v.z); }
  return g;
}

export class Obra {
  constructor() { this.p = []; this.n = []; this.c = []; this.i = []; }
  /** Añade una geometría con su sitio, su color y lo que brilla por sí misma. */
  pon(g, { en = [0, 0, 0], giro = [0, 0, 0], escala = [1, 1, 1], color = 0xffffff, emite = 0, tono = null } = {}) {
    const m = new THREE.Matrix4().compose(new THREE.Vector3(...en), new THREE.Quaternion().setFromEuler(new THREE.Euler(...giro)), new THREE.Vector3(...escala)), nm = new THREE.Matrix3().getNormalMatrix(m), v = new THREE.Vector3(), P = g.attributes.position, N = g.attributes.normal, b = this.p.length / 3, k = lineal(color);
    for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i); const t = tono ? lineal(tono(v)) : k; v.applyMatrix4(m); this.p.push(v.x, v.y, v.z); v.fromBufferAttribute(N, i).applyMatrix3(nm).normalize(); this.n.push(v.x, v.y, v.z); this.c.push(t.r, t.g, t.b, emite); }
    if (g.index) for (const j of g.index.array) this.i.push(b + j); else for (let j = 0; j < P.count; j++) this.i.push(b + j); return this;
  }
  caja(w, h, d, op) { return this.pon(new THREE.BoxGeometry(w, h, d), op); }
  blanda(w, h, d, r, op, n) { return this.pon(redonda(w, h, d, r, n), op); }
  tubo(r0, r1, l, op, seg = 12) { return this.pon(new THREE.CylinderGeometry(r0, r1, l, seg), op); }
  bola(r, op, seg = 12) { return this.pon(new THREE.SphereGeometry(r, seg, Math.ceil(seg * 0.7)), op); }
  barra(a, b, r, op, seg = 8) { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize()), e = new THREE.Euler().setFromQuaternion(q); return this.tubo(r, r, d.length(), { ...op, en: A.add(B).multiplyScalar(0.5).toArray(), giro: [e.x, e.y, e.z] }, seg); }
  geometria() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('aCol', new THREE.Float32BufferAttribute(this.c, 4)); g.setIndex(this.i); g.computeBoundingSphere(); return g; }
}

/** Material de color liso con la luz de cada momento. brillo: cuánto refleja. El cuarto canal del color es lo que brilla por sí mismo. */
export function solido({ brillo = 0, ...op } = {}) {
  return material({ ...op,
    vert: 'attribute vec4 aCol; varying vec3 vN, vW; varying vec4 vC; void main(){ vC = aCol; vec4 q = modelMatrix * vec4(position, 1.0); vW = q.xyz; vN = mat3(modelMatrix) * normal; gl_Position = projectionMatrix * (viewMatrix * q); }',
    frag: `varying vec3 vN, vW; varying vec4 vC; void main(){ vec3 n = normalize(vN), v = normalize(vW - cameraPosition); if (!gl_FrontFacing) n = -n; vec3 c = vC.rgb * luz(n, vW) + vC.rgb * vC.a * 1.6; vec3 r = reflect(v, n); c += float(${brillo}) * (uSolC * pow(max(dot(r, uSol), 0.0), 30.0) + uFuego * 0.15 * pow(max(dot(r, normalize(uFuegoP - vW)), 0.0), 12.0)); gl_FragColor = vec4(revela(c), 1.0); }` });
}
