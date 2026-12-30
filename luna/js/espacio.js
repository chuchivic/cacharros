// El espacio visto de lado, con los tamaños de verdad. Una unidad es una Tierra. `A` es hacia dónde queda la Luna: arriba en vertical, a la derecha en apaisado.
import * as T from 'three';
import { RADIO_L, REAL } from './cuentas.js';
const { sin, cos, PI, min, max, random, exp } = Math;
export const CUANTAS = 30;
const halo = color => new T.ShaderMaterial({ uniforms: { c: { value: new T.Color(color) } }, transparent: true, depthWrite: false, side: T.BackSide, blending: T.AdditiveBlending, vertexShader: 'varying vec3 n;void main(){n=normalize(normalMatrix*normal);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec3 n;uniform vec3 c;void main(){float a=pow(clamp(-n.z*1.75,0.,1.),3.2);float luz=smoothstep(-.7,.7,dot(n,normalize(vec3(-.75,.45,.5))));gl_FragColor=vec4(c*a*(.12+luz),1.);\n#include <colorspace_fragment>\n}' });

export class Espacio {
  constructor(mapas) {
    const s = this.s = new T.Scene(); s.background = new T.Color('#05070f'); this.cam = new T.OrthographicCamera(-1, 1, 1, -1, .1, 200); this.cam.position.z = 60;
    const sol = new T.DirectionalLight('#fff4e2', 3.6); sol.position.set(-7.5, 4.5, 6); s.add(sol, new T.AmbientLight('#7f95c8', .16));
    const g = new T.SphereGeometry(.5, 96, 64), m = this.mT = new T.MeshStandardMaterial({ map: mapas.tierra, roughness: .8 });
    this.tierra = new T.Mesh(g, m); this.eje = new T.Group; this.eje.rotation.set(.38, 0, -.3); this.eje.add(this.tierra); this.tierra.rotation.y = -1.45; s.add(this.eje); this.aire = new T.Mesh(new T.SphereGeometry(.56, 64, 48), halo('#4f9dff')); s.add(this.aire);
    const gl = new T.SphereGeometry(RADIO_L, 64, 48), ml = new T.MeshStandardMaterial({ map: mapas.luna, bumpMap: mapas.relieve, bumpScale: 2, roughness: 1, color: '#e9e6df' }); this.luna = new T.Mesh(gl, ml); this.luna.rotation.y = -PI / 2; s.add(this.luna);
    this.buena = new T.Mesh(gl, ml); this.buena.rotation.y = -PI / 2; this.buena.visible = false; s.add(this.buena);
    // el tren de Tierras: treinta, y la última no cabe
    this.tren = new T.InstancedMesh(new T.SphereGeometry(.5, 48, 32), new T.MeshStandardMaterial({ map: mapas.tierra, roughness: .8 }), CUANTAS); this.tren.frustumCulled = false; this.tren.count = 0; s.add(this.tren);
    // un destello que va de una a otra a la velocidad de la luz
    const gr = document.createElement('canvas'); gr.width = 256; gr.height = 32; const c = gr.getContext('2d'), l = c.createLinearGradient(0, 0, 256, 0); l.addColorStop(0, 'rgba(255,235,170,0)'); l.addColorStop(.9, 'rgba(255,240,190,.9)'); l.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = l; c.beginPath(); c.ellipse(128, 16, 128, 7, 0, 0, 7); c.fill(); const d = c.createRadialGradient(236, 16, 0, 236, 16, 16); d.addColorStop(0, '#fff'); d.addColorStop(.3, 'rgba(255,246,215,.9)'); d.addColorStop(1, 'rgba(255,230,160,0)'); c.fillStyle = d; c.fillRect(0, 0, 256, 32);
    const t = new T.CanvasTexture(gr); t.colorSpace = T.SRGBColorSpace; this.rayo = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, depthTest: false, blending: T.AdditiveBlending })); this.rayo.renderOrder = 5; this.rayo.visible = false; s.add(this.rayo); this.brillo = 0;
    // estrellas en coordenadas de pantalla, a distintas profundidades
    const N = 700, P = new Float32Array(N * 3), C = new Float32Array(N * 3); this.est = Array.from({ length: N }, () => ({ x: random(), y: random(), z: .02 + random() ** 3 * .3 })); for (let i = 0; i < N; i++) { const k = .22 + random() ** 4 * 1.2, w = random(); C.set([k * (w < .25 ? .75 : 1), k * .92, k * (w > .8 ? .7 : 1)], i * 3); }
    this.gE = new T.BufferGeometry; this.gE.setAttribute('position', new T.BufferAttribute(P, 3)); this.gE.setAttribute('color', new T.BufferAttribute(C, 3)); this.pE = new T.Points(this.gE, new T.PointsMaterial({ size: 1.6, sizeAttenuation: false, vertexColors: true, depthWrite: false })); this.pE.frustumCulled = false; this.pE.renderOrder = -1; s.add(this.pE); this.A = new T.Vector2(0, 1); this.ancla = [0, 0]; this.px = 100; this.c = 0;
  }
  // punto a lo largo del eje y a lo ancho → mundo, y mundo → pantalla
  mundo(u, v = 0) { return [this.A.x * u + this.A.y * v, this.A.y * u - this.A.x * v]; }
  pantalla(u, v = 0) { const [x, y] = this.mundo(u - this.c, v); return [this.ancla[0] + x * this.px, this.ancla[1] - y * this.px]; }
  deDedo(x, y) { const X = (x - this.ancla[0]) / this.px, Y = (this.ancla[1] - y) / this.px; return [X * this.A.x + Y * this.A.y + this.c, X * this.A.y - Y * this.A.x]; }
  pon(o, u, v = 0, z = 0) { const [x, y] = this.mundo(u, v); o.position.set(x, y, z); }
  vagon(k, u, v, esc, giro) { const o = this._o ??= new T.Object3D; const [x, y] = this.mundo(u, v); o.position.set(x, y, 0); o.rotation.set(.38, -1.45 + giro, -.3); o.scale.setScalar(max(1e-4, esc)); o.updateMatrix(); this.tren.setMatrixAt(k, o.matrix); this.tren.instanceMatrix.needsUpdate = true; }
  cuadra(W, H, dt, q) {
    const k = this.cam, [ax, ay] = this.ancla, p = this.px, [cx, cy] = this.mundo(this.c); k.position.x = cx + (W / 2 - ax) / p; k.position.y = cy - (H / 2 - ay) / p; k.left = -W / 2 / p; k.right = W / 2 / p; k.top = H / 2 / p; k.bottom = -H / 2 / p; k.updateProjectionMatrix();
    this.tierra.rotation.y += dt * .06; const P = this.gE.attributes.position.array, L = max(W, H), z = Math.log(p) * .12; this.est.forEach((e, i) => { const f = 1 + e.z * z, ox = this.A.x * this.c * p / L * e.z, oy = this.A.y * this.c * p / L * e.z, X = (((e.x - ox - .5) * f + .5) % 1 + 1) % 1, Y = (((e.y - oy - .5) * f + .5) % 1 + 1) % 1; P[i * 3] = k.position.x + (X - .5) * W / p; P[i * 3 + 1] = k.position.y + (Y - .5) * H / p; P[i * 3 + 2] = -40; }); this.gE.attributes.position.needsUpdate = true; this.pE.material.size = 1.6 * q;
  }
  destello(u0, u1, f) { const r = this.rayo; r.visible = f != null; if (f == null) return; const u = u0 + (u1 - u0) * f, largo = min(u - u0, 70 / this.px) + 6 / this.px; r.scale.set(largo, 13 / this.px, 1); const [x, y] = this.mundo(u - largo / 2 + 4 / this.px); r.position.set(x, y, 5); r.rotation.z = this.A.y ? PI / 2 : 0; }
}
