// Lo que hay en la mesa: tubos, espátula, trapo, lámpara, manos y la tarjeta con las cuentas.
import * as THREE from 'three';
const M = (o) => new THREE.MeshStandardMaterial(o), V = (x, y, z) => new THREE.Vector3(x, y, z);

export function lienzo(w, h, f) { const c = Object.assign(document.createElement('canvas'), { width: w, height: h }), x = c.getContext('2d'), t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.pinta = (g) => { g(x, w, h); t.needsUpdate = true; }; t.pinta(f); return t; }

/** Tubo de óleo tumbado sobre −z: la boca en el origen, la cola plana detrás (+z). */
export function tubo(color, nombre, tinta) {
  const g = new THREE.Group(), N = 28, K = 14, p = [], uv = [], id = [];
  for (let k = 0; k <= K; k++) { const t = k / K, a = 0.0155 + 0.006 * t * t, b = 0.0155 * Math.sqrt(Math.max(0, 1 - t ** 2.4)) + 0.0009; for (let i = 0; i <= N; i++) { const q = i / N * Math.PI * 2; p.push(Math.cos(q) * a, Math.sin(q) * b, 0.024 + t * 0.105); uv.push(i / N, t); if (k < K && i < N) { const n = k * (N + 1) + i; id.push(n, n + 1, n + N + 1, n + 1, n + N + 2, n + N + 1); } } }
  const cuerpo = new THREE.BufferGeometry(); cuerpo.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); cuerpo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); cuerpo.setIndex(id); cuerpo.computeVertexNormals();
  const eti = lienzo(1024, 512, (x) => {
    x.fillStyle = '#c9ccd0'; x.fillRect(0, 0, 1024, 512); for (let i = 0; i < 90; i++) { x.fillStyle = `rgba(${i % 2 ? '255,255,255' : '90,95,105'},.10)`; x.fillRect(0, (i * 97) % 512, 1024, 2 + i % 4); }
    x.fillStyle = '#f3eee2'; x.fillRect(0, 150, 1024, 250); x.fillStyle = color; x.fillRect(0, 60, 1024, 90); x.fillStyle = '#2a2522'; x.textAlign = 'center'; for (const c of [256, 768]) { x.save(); x.translate(c, 290); x.rotate(Math.PI); x.scale(-1, 1); x.scale(-1, 1); x.font = '600 74px Georgia, serif'; x.fillText(nombre, 0, 0, 430); x.font = '34px Georgia, serif'; x.fillText('óleo fino', 0, 52); x.restore(); } x.fillStyle = tinta; });
  g.add(new THREE.Mesh(cuerpo, M({ map: eti, metalness: 0.35, roughness: 0.38, side: THREE.DoubleSide })));
  const metal = M({ color: 0xb8bcc2, metalness: 0.7, roughness: 0.35 }), eje = (r1, r2, l, z, m) => { const c = new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, l, 24, 1).rotateX(-Math.PI / 2), m); c.position.z = z; g.add(c); };
  eje(0.0065, 0.0155, 0.008, 0.02, metal); eje(0.0062, 0.0062, 0.016, 0.008, metal); eje(0.0046, 0.0046, 0.003, -0.0005, M({ color, roughness: 0.3 })); g.color = color; return g;
}
/** Espátula: la punta de la hoja en el origen, el mango hacia +z y arriba. El filo va de lado a lado (x). */
export function espatula() {
  const g = new THREE.Group(), f = new THREE.Shape(); f.moveTo(-0.008, 0); f.quadraticCurveTo(0, -0.004, 0.008, 0); f.quadraticCurveTo(0.0185, 0.012, 0.015, 0.035); f.quadraticCurveTo(0.008, 0.062, 0.004, 0.072); f.lineTo(-0.004, 0.072); f.quadraticCurveTo(-0.008, 0.062, -0.015, 0.035); f.quadraticCurveTo(-0.0185, 0.012, -0.008, 0);
  const G = new THREE.ShapeGeometry(f, 16).rotateX(Math.PI / 2), hoja = new THREE.Mesh(G, M({ color: 0xd6dadf, metalness: 0.75, roughness: 0.24, side: THREE.DoubleSide })), P = G.attributes.position; G.scale(1, 1, 1);
  const alza = (z) => 0.004 + z * 0.32; for (let i = 0; i < P.count; i++) P.setY(i, alza(P.getZ(i)) - 0.003); G.computeVertexNormals(); g.add(hoja);
  g.pasta = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 12).scale(0.0145, 0.0045, 0.013), M({ color: 0xffffff, roughness: 0.25 })); g.pasta.position.set(0, 0.0045, 0.012); g.pasta.visible = false; g.add(g.pasta);
  const curva = new THREE.CatmullRomCurve3([V(0, alza(0.068), 0.068), V(0, 0.034, 0.088), V(0, 0.052, 0.098), V(0, 0.06, 0.118)]); g.add(new THREE.Mesh(new THREE.TubeGeometry(curva, 18, 0.0028, 8), M({ color: 0xc4c8ce, metalness: 0.8, roughness: 0.3 })));
  const mango = new THREE.Mesh(new THREE.LatheGeometry([[0.0045, 0], [0.0065, 0.002], [0.0065, 0.016], [0.0082, 0.02], [0.0105, 0.05], [0.0095, 0.085], [0.0105, 0.108], [0.006, 0.118], [0.0001, 0.119]].map(([x, y]) => new THREE.Vector2(x, y)), 24).rotateX(Math.PI / 2), M({ color: 0x7a3f22, roughness: 0.42 })); mango.position.set(0, 0.06, 0.112); mango.rotation.x = -0.28; g.add(mango); return g;
}
export function mesa() {
  const g = new THREE.Group(), madera = lienzo(1024, 1024, (x) => { x.fillStyle = '#4a2c1b'; x.fillRect(0, 0, 1024, 1024); for (let i = 0; i < 520; i++) { const y = (i * 611) % 1024, a = 3 + (i * 37) % 22; x.strokeStyle = `rgba(${i % 3 ? '20,9,4' : '150,92,52'},${0.05 + (i % 7) * 0.02})`; x.lineWidth = 1 + i % 4; x.beginPath(); for (let u = 0; u <= 1024; u += 32) x.lineTo(u, y + Math.sin(u * 0.006 + i) * a); x.stroke(); } for (let i = 1; i < 4; i++) { x.fillStyle = 'rgba(8,3,1,.8)'; x.fillRect(0, i * 256, 1024, 4); } });
  const t = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.04, 0.95).translate(0, -0.047, -0.05), M({ map: madera, roughness: 0.6 })); g.add(t);
  for (const x of [-0.68, 0.68]) for (const z of [-0.46, 0.36]) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.2, 0.06).translate(x, -0.66, z), M({ color: 0x2c1910 })); g.add(p); } return g;
}
export function trapo() {
  const G = new THREE.PlaneGeometry(0.16, 0.2, 40, 50).rotateX(-Math.PI / 2), P = G.attributes.position; for (let i = 0; i < P.count; i++) { const x = P.getX(i), z = P.getZ(i); P.setY(i, 0.012 + 0.007 * Math.sin(x * 62 + Math.sin(z * 34) * 1.7) + 0.005 * Math.sin(z * 51 + x * 40)); P.setX(i, x * (1 + 0.07 * Math.sin(z * 38))); } G.computeVertexNormals();
  const t = lienzo(512, 512, (x) => { x.fillStyle = '#d9cfba'; x.fillRect(0, 0, 512, 512); x.strokeStyle = '#8d3a30'; x.lineWidth = 12; for (const a of [40, 70, 442, 472]) { x.strokeRect(-20, a, 560, 0.1); } for (const [c, a, b, r] of [['#e8c21c', 150, 200, 40], ['#1c4f9c', 330, 300, 34], ['#2d6b4c', 230, 350, 46], ['#eee', 380, 160, 30]]) { x.fillStyle = c; x.globalAlpha = 0.55; x.beginPath(); x.ellipse(a, b, r, r * 0.6, a, 0, 7); x.fill(); x.globalAlpha = 1; } });
  return new THREE.Mesh(G, M({ map: t, roughness: 0.95, side: THREE.DoubleSide }));
}
export function lampara(luz) {
  const g = new THREE.Group(), L = new THREE.Mesh(new THREE.LatheGeometry([[0.022, 0.13], [0.03, 0.125], [0.05, 0.09], [0.115, 0], [0.118, -0.004]].map(([x, y]) => new THREE.Vector2(x, y)), 48), M({ color: 0x1f4a3d, roughness: 0.35, metalness: 0.3, side: THREE.DoubleSide, emissive: 0x2a1c0a })); g.add(L);
  const b = new THREE.Mesh(new THREE.SphereGeometry(0.034, 24, 16), new THREE.MeshBasicMaterial({ color: 0xffe2b0 })); b.position.y = 0.03; g.add(b); const h = new THREE.Mesh(new THREE.CylinderGeometry(0.003, 0.003, 1.6, 8).translate(0, 0.93, 0), M({ color: 0x15100d })); g.add(h);
  const P = new THREE.PointLight(0xffd9a8, 1.5, 6, 2); P.position.y = -0.03; g.add(P); g.position.copy(luz); g.position.y += 0.02; g.bombilla = P; g.tulipa = [L, b, h]; return g;
}
export function sala() {
  const g = new THREE.Group(); g.add(new THREE.Mesh(new THREE.SphereGeometry(7, 32, 20), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, vertexShader: 'varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*(viewMatrix*(modelMatrix*vec4(position,1.)));}', fragmentShader: 'varying vec3 v;void main(){vec3 d=normalize(v);float r=fract(sin(dot(gl_FragCoord.xy,vec2(12.9,78.2)))*43758.5);gl_FragColor=vec4(mix(vec3(.075,.045,.032),vec3(.012,.012,.018),smoothstep(-.25,.55,d.y))+r*.006,1.);\n#include <colorspace_fragment>\n}' })));
  const s = new THREE.Mesh(new THREE.CircleGeometry(3, 48).rotateX(-Math.PI / 2), M({ color: 0x2a1a12, roughness: 0.9 })); g.add(s); return g;
}
const HUESOS = [['wrist', 'thumb-metacarpal', 11], ['thumb-metacarpal', 'thumb-phalanx-proximal', 11], ['thumb-phalanx-proximal', 'thumb-phalanx-distal', 9.5], ['thumb-phalanx-distal', 'thumb-tip', 8.5], ...['index', 'middle', 'ring', 'pinky'].flatMap((d, i) => { const r = [8.5, 8.5, 8, 7][i], f = (x) => `${d}-finger-${x}`; return [['wrist', f('phalanx-proximal'), r + 3], [f('phalanx-proximal'), f('phalanx-intermediate'), r], [f('phalanx-intermediate'), f('phalanx-distal'), r - 0.8], [f('phalanx-distal'), f('tip'), r - 1.6]]; })];
/** Mano sin mandos: una cápsula por hueso, como un guante. */
export class Guante {
  constructor() { this.m = new THREE.InstancedMesh(new THREE.CapsuleGeometry(1, 1, 6, 12), M({ color: 0x8f6f62, roughness: 0.7 }), HUESOS.length); this.m.frustumCulled = false; this.m.visible = false; this.a = V(); this.b = V(); this.d = V(); this.q = new THREE.Quaternion(); this.s = V(); this.t = new THREE.Matrix4(); }
  pon(J) { HUESOS.forEach(([a, b, r], i) => { const A = J[a], B = J[b]; if (!A || !B) return; this.a.copy(A.position); this.b.copy(B.position); this.d.subVectors(this.b, this.a); const l = this.d.length() || 0.001; r /= 1000; this.q.setFromUnitVectors(V(0, 1, 0), this.d.divideScalar(l)); this.s.set(r, l / 3 + r * 0.66, r); this.a.add(this.b).multiplyScalar(0.5); this.m.setMatrixAt(i, this.t.compose(this.a, this.q, this.s)); }); this.m.instanceMatrix.needsUpdate = true; }
}
