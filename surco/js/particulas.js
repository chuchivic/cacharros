// Lo que vuela: pelusa y polvo que revientan, chispas de la mano contra la pared y motas de polvo a la luz de la lámpara.
import * as THREE from 'three';
import { material, U } from './mundo.js'; import { azar } from './util.js';

const r = () => Math.random() - 0.5;
/** Reserva circular: cada partícula se lanza una vez y el sombreador la mueve a partir de su hora de salida.
 *  z y x se guardan en metros de surco, así que el polvo se queda atrás al avanzar (y espera si el disco se para). */
class Reserva {
  constructor(n, mat, nombre) {
    this.n = n; this.i = 0; this.fin = -1; const g = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(1, 1); g.index = q.index; g.setAttribute('position', q.attributes.position); g.instanceCount = n;
    const a = () => { const b = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4); b.setUsage(THREE.DynamicDrawUsage); return b; }; this.a = { aP: a(), aV: a(), aC: a() }; for (const k in this.a) g.setAttribute(k, this.a[k]); this.malla = new THREE.Mesh(g, mat); this.malla.frustumCulled = false; this.malla.name = nombre; this.vacia();
  }
  echa(p, t, v, tam, c, vida) { const i = this.i; this.i = (i + 1) % this.n; this.a.aP.array.set([p[0] + U.uX.value, p[1], p[2] - U.uSr.value, t], i * 4); this.a.aV.array.set([...v, tam], i * 4); this.a.aC.array.set([...c, vida], i * 4); this.sucio = true; this.fin = Math.max(this.fin, t + vida); }
  actualiza(t) { if (this.sucio) { for (const k in this.a) this.a[k].needsUpdate = true; this.sucio = false; } this.malla.visible = t < this.fin; }
  vacia() { this.a.aP.array.fill(-100); this.fin = -1; this.sucio = true; }
}
const MOTA = () => material({ transparent: true, depthWrite: false,
  vert: /* glsl */`attribute vec4 aP, aV, aC; uniform float uT, uX, uSr; varying vec2 vU; varying vec4 vC;
    void main(){ float t = uT - aP.w, u = clamp(t / aC.w, 0.0, 1.0), chispa = step(4.0, aC.r), k = (1.0 - exp(-t * 1.6)) / 1.6; vec3 c = vec3(aP.x - uX, aP.y, aP.z + uSr) + aV.xyz * k - vec3(0.0, chispa > 0.5 ? 3.0 : 0.5, 0.0) * t * t; float viva = step(0.0, t) * step(t, aC.w), m = aV.w * viva * (chispa > 0.5 ? 1.0 - u : 0.6 + 1.5 * u); vec4 q = viewMatrix * vec4(c, 1.0); vec2 e = position.xy; if (chispa > 0.5) { vec3 d = mat3(viewMatrix) * (aV.xyz - vec3(0.0, 6.0 * t, 0.0)); vec2 x = normalize(d.xy + 0.001); e = x * position.x * 5.0 + vec2(-x.y, x.x) * position.y; } q.xy += e * m; vU = position.xy * 2.0; vC = vec4(aC.rgb, chispa > 0.5 ? 1.0 - u * u : 0.8 * (1.0 - u)); gl_Position = projectionMatrix * q; }`,
  frag: 'varying vec2 vU; varying vec4 vC; void main(){ float r = dot(vU, vU); if (r > 1.0) discard; float f = vC.r > 4.0 ? 1.0 : 0.45 + 0.75 * texture2D(tRuido, vU * 0.35 + vC.a).r; gl_FragColor = vec4(revela(vC.rgb * (vC.r > 4.0 ? 0.42 : 0.8 + 0.3 * vU.y)), vC.a * f * smoothstep(1.0, 0.3, r)); }' });

/** Motas doradas alrededor: quietas en el disco, así que pasan a la velocidad de la marcha. Deprisa, son rayas. */
function motas(n = 130) {
  const g = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(1, 1), d = new Float32Array(n * 4); g.index = q.index; g.setAttribute('position', q.attributes.position); for (let i = 0; i < n; i++) { const a = azar(i) * 6.283, R = 1.3 + 8 * azar(i + 500); d.set([Math.cos(a) * R, Math.sin(a) * R * 0.7 + 1.6, azar(i + 900) * 64, azar(i + 1300)], i * 4); } g.setAttribute('aR', new THREE.InstancedBufferAttribute(d, 4)); g.instanceCount = n;
  const m = new THREE.Mesh(g, material({ transparent: true, depthWrite: false, side: THREE.DoubleSide, propios: { uOjo: { value: new THREE.Vector3() } },
    vert: /* glsl */`attribute vec4 aR; uniform vec3 uOjo; uniform float uS, uVel, uT; varying float vA; varying vec2 vU; void main(){ float z = mod(uS - aR.z, 64.0) - 52.0, l = 0.016 + 0.02 * aR.w; vec3 c = vec3(aR.x + 0.2 * sin(uT * 0.7 + aR.w * 30.0), aR.y + uOjo.y - 1.2 + 0.2 * sin(uT * 0.5 + aR.w * 50.0), z), D = vec3(0.0, 0.0, 1.0), ve = c - uOjo; float L = l + uVel / 72.0 * 0.9; vec3 lad = normalize(cross(D, ve)), arr = normalize(cross(ve, lad)); vec3 w = c + D * position.y * L + lad * position.x * l + arr * position.y * l; float dist = length(ve); vA = smoothstep(52.0, 26.0, dist) * smoothstep(0.7, 1.6, dist) * (l / mix(l, L, 0.6)) * (0.5 + 0.5 * aR.w); vA = max(vA, 0.16 * smoothstep(46.0, 20.0, dist) * smoothstep(0.7, 2.0, dist) * smoothstep(8.0, 30.0, uVel)); vU = position.xy * 2.0; gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0); }`,
    frag: 'varying float vA; varying vec2 vU; void main(){ float r = dot(vU, vU); gl_FragColor = vec4(1.0, 0.86, 0.62, vA * smoothstep(1.0, 0.1, r)); }' })); m.frustumCulled = false; m.name = 'motas'; m.renderOrder = 130; return m;
}

const PELUSA = [0.62, 0.54, 0.50], CLARA = [0.95, 0.82, 0.68];
export class Vuelo {
  constructor() { this.grupo = new THREE.Group(); this.r = new Reserva(520, MOTA(), 'polvo'); this.r.malla.renderOrder = 125; this.m = motas(); this.grupo.add(this.r.malla, this.m); }
  vacia() { this.r.vacia(); }
  /** Las velocidades son respecto al disco; las que llevan v acompañan un rato a quien pasa, que si no no las ve nadie. */
  revienta(p, t, v, n = 60, fuerza = 1, vy = 0) { for (let i = 0; i < n; i++) { const k = 0.45 + 0.75 * Math.random(); this.r.echa([p[0] + r() * 0.8, p[1] + 0.2 + Math.random() * 0.8, p[2] + r() * 0.8], t, [r() * 9 * fuerza, (1 + 6 * Math.random()) * fuerza + vy, -v * k + r() * 5], 0.10 + 0.34 * Math.random() ** 2, i % 4 ? PELUSA : CLARA, 0.7 + 1.3 * Math.random()); } }
  chispas(p, t, v, n) { for (let i = 0; i < n; i++) this.r.echa([p[0] + r() * 0.04, p[1] + r() * 0.05, p[2] + r() * 0.06], t, [-Math.sign(p[0]) * Math.random() * 1.6 + r(), 0.6 + 2 * Math.random(), -v * (0.55 + 0.5 * Math.random()) + r() * 2], 0.008 + 0.012 * Math.random(), [5.5, 1.7 + 1.1 * Math.random(), 0.35], 0.22 + 0.4 * Math.random()); }
  actualiza(t, ojo) { this.r.actualiza(t); this.m.material.uniforms.uOjo.value.copy(ojo); }
}
