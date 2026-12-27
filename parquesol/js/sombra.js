// Sombras nítidas alrededor de quien mira: el barrio visto desde el sol, en un mapa de profundidad de 4 cm por punto.
// Como nada se mueve, sólo se rehace al andar unos metros o cambiar la hora: en cada fotograma no cuesta más que leerlo.
// Más allá de RADIO, y para el gigante, siguen valiendo las sombras calculadas en luz.png.
import * as THREE from 'three';
import { U } from './horas.js';

export const RADIO = 42; const N = 2048, ATRAS = 460, DELANTE = 90;
const FRAG = 'void main() { gl_FragColor = vec4(1.0); }', prof = (vertexShader, op = {}) => new THREE.ShaderMaterial({ vertexShader, fragmentShader: FRAG, side: THREE.DoubleSide, colorWrite: false, polygonOffset: true, polygonOffsetFactor: 1.5, polygonOffsetUnits: 2, ...op });
/** Coloca una pieza repetida. La misma cuenta en el dibujo, en la sombra y en el retrato de lejos. */
export const COLOCA = /* glsl */`attribute vec4 iPos, iCol; vec3 gira(vec3 v) { float c = cos(iPos.w), s = sin(iPos.w); return vec3(v.x * c - v.z * s, v.y, v.x * s + v.z * c); } float estira(vec2 q) { return 0.86 + 0.34 * fract(q.x * 0.731 + q.y * 0.317); }`; // estira: cada árbol, más alto o más bajo

export class Sombra {
  constructor(renderer) {
    const d = new THREE.DepthTexture(N, N, THREE.UnsignedIntType); d.compareFunction = THREE.LessEqualCompare; d.minFilter = d.magFilter = THREE.LinearFilter;
    this.rt = new THREE.WebGLRenderTarget(N, N, { depthTexture: d, format: THREE.RedFormat, generateMipmaps: false }); this.renderer = renderer; this.escena = new THREE.Scene(); this.escena.matrixWorldAutoUpdate = false; this.listas = [];
    const c = this.cam = new THREE.OrthographicCamera(-RADIO, RADIO, RADIO, -RADIO, 0, ATRAS + DELANTE); c.matrixAutoUpdate = false; U.tSombra.value = d;
    this.fijo = prof('void main() { gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }'); this.suelto = prof(COLOCA + 'void main() { gl_Position = projectionMatrix * viewMatrix * vec4(gira(position * iCol.a) + iPos.xyz, 1.0); }');
  }
  hojas(atlas) { return new THREE.ShaderMaterial({ uniforms: { tAtlas: { value: atlas } }, side: THREE.DoubleSide, colorWrite: false, polygonOffset: true, polygonOffsetFactor: 1.5, polygonOffsetUnits: 2,
    vertexShader: COLOCA + 'varying vec2 vUv; void main() { vUv = uv; vec3 p = position * iCol.a; p.y *= estira(iPos.xz); gl_Position = uv.y > 1.5 ? vec4(2.0, 2.0, 2.0, 1.0) : projectionMatrix * viewMatrix * vec4(gira(p) + iPos.xyz, 1.0); }', // lo macizo de la copa no: por los claros pasa el sol
    fragmentShader: 'uniform sampler2D tAtlas; varying vec2 vUv; void main() { if (vUv.x >= 0.0 && texture2D(tAtlas, vUv).r < 0.45) discard; gl_FragColor = vec4(1.0); }' }); }
  /** Mallas que no se mueven. */
  anade(...L) { for (const m of L) { const o = new THREE.Mesh(m.geometry, this.fijo); o.matrixAutoUpdate = false; o.userData.de = m.userData.balcon ? m : null; this.escena.add(o); } }
  /** Lo repetido. alto: hasta dónde llega, para saber cuáles echan la sombra aquí aunque estén lejos. */
  repite(geo, datos, max, alto, mat = this.suelto) {
    const g = new THREE.InstancedBufferGeometry(); for (const k of ['position', 'uv']) if (geo.attributes[k]) g.setAttribute(k, geo.attributes[k]); const a = new THREE.InstancedBufferAttribute(new Float32Array(max * 4), 4), b = new THREE.InstancedBufferAttribute(new Float32Array(max * 4), 4); g.setAttribute('iPos', a); g.setAttribute('iCol', b); g.instanceCount = 0;
    const m = new THREE.Mesh(g, mat); m.frustumCulled = false; m.matrixAutoUpdate = false; this.escena.add(m); this.listas.push({ g, a, b, datos, max, alto, m });
  }
  quita() { U.uCerco.value.w = 0; }
  hace(x, y, z, sol) {
    const c = this.cam, dx = -sol.x / sol.y, dz = -sol.z / sol.y; for (const L of this.listas) { let n = 0; for (const d of L.datos) { const u = d[0] - x, v = d[2] - z; if (Math.abs(u) > 130 || Math.abs(v) > 130) continue; const h = L.alto * d[7], lx = dx * h, lz = dz * h, t = Math.min(1, Math.max(0, -(u * lx + v * lz) / (lx * lx + lz * lz))); if (Math.hypot(u + lx * t, v + lz * t) > RADIO + 3) continue; L.a.array.set([d[0], d[1], d[2], d[3]], n * 4); L.b.array.set([d[4], d[5], d[6], d[7]], n * 4); if (++n === L.max) break; } L.g.instanceCount = n; L.m.visible = n > 0; L.a.needsUpdate = L.b.needsUpdate = true; }
    // el centro, a saltos de un punto entero: si no, los bordes de las sombras bailarían cada vez que se rehace
    const Z = sol.clone().normalize(), X = new THREE.Vector3(0, 1, 0).cross(Z).normalize(), Y = Z.clone().cross(X), p = new THREE.Vector3(x, y + RADIO * 0.25 * Y.y, z), paso = RADIO * 2 / N, u = Math.round(p.dot(X) / paso) * paso, v = Math.round(p.dot(Y) / paso) * paso, w = Math.round(p.dot(Z));
    p.copy(X).multiplyScalar(u).addScaledVector(Y, v).addScaledVector(Z, w + ATRAS); c.matrix.makeBasis(X, Y, Z).setPosition(p); c.matrixWorld.copy(c.matrix); c.matrixWorldInverse.copy(c.matrix).invert(); c.updateProjectionMatrix();
    for (const o of this.escena.children) if (o.userData.de) o.visible = o.userData.de.visible;
    const r = this.renderer, rt = r.getRenderTarget(), xr = r.xr.enabled; r.xr.enabled = false; r.setRenderTarget(this.rt); r.clear(); r.render(this.escena, c); r.setRenderTarget(rt); r.xr.enabled = xr;
    U.mSombra.value.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(c.projectionMatrix).multiply(c.matrixWorldInverse); U.uCerco.value.set(x, z, RADIO, 1);
  }
}
