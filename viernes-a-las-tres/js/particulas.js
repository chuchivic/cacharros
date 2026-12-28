// Lo que vuela: folios, espuma, chispas y salpicaduras (se mueven solos en el sombreador), rayas de viento y gaviotas.
import * as THREE from 'three';
import { material } from './mundo.js';
import { SALTOS, punto, PISTA, azar } from './pista.js';

const CUADRO = () => new THREE.PlaneGeometry(1, 1);

/** Reserva circular: cada partícula se lanza una vez y el sombreador la mueve a partir de su hora de salida. */
class Reserva {
  constructor(n, mat, nombre) {
    this.n = n; this.i = 0; const g = new THREE.InstancedBufferGeometry(), q = CUADRO(); g.index = q.index; g.setAttribute('position', q.attributes.position); g.instanceCount = n; this.g = g;
    const a = (k) => { const b = new THREE.InstancedBufferAttribute(new Float32Array(n * k), k); b.setUsage(THREE.DynamicDrawUsage); return b; }; this.a = { aP: a(4), aV: a(4), aC: a(4) }; for (let i = 0; i < n; i++) this.a.aP.array[i * 4 + 3] = -100; for (const k in this.a) g.setAttribute(k, this.a[k]);
    this.malla = new THREE.Mesh(g, mat); this.malla.frustumCulled = false; this.malla.name = nombre; this.hasta = -1; this.desde = n; this.malla.visible = false;
  }
  /** p: sitio, t: hora, v: velocidad, tam, c: color lineal, vida (s) */
  echa(p, t, v, tam, c, vida) { const i = this.i; this.i = (i + 1) % this.n; this.a.aP.array.set([p[0], p[1], p[2], t], i * 4); this.a.aV.array.set([v[0], v[1], v[2], tam], i * 4); this.a.aC.array.set([c[0], c[1], c[2], vida], i * 4); this.sucio = true; this.fin = Math.max(this.fin ?? 0, t + vida); }
  actualiza(t) { if (this.sucio) { for (const k in this.a) this.a[k].needsUpdate = true; this.sucio = false; } this.malla.visible = t < (this.fin ?? -1); }
  vacia() { this.a.aP.array.fill(-100); this.fin = -1; this.sucio = true; }
}

const PAPEL = () => material({ side: THREE.DoubleSide,
  vert: /* glsl */`attribute vec4 aP, aV, aC; uniform float uT; varying vec3 vN, vW, vC; varying vec2 vU;
    void main(){ float t = uT - aP.w, k = 1.0 - exp(-t * 0.55), s = fract(aP.x * 7.13 + aP.z * 3.71 + aV.x); vec3 c = aP.xyz + aV.xyz * k / 0.55 + vec3(sin(t * 3.1 + s * 40.0) * 0.5, 0.0, cos(t * 2.3 + s * 30.0) * 0.4) * min(t, 1.5) - vec3(0.0, 1.0, 0.0) * (t * 1.4 + 0.5 * t * t * exp(-t * 0.8));
      float a = t * (4.0 + 7.0 * s) + s * 50.0, b = t * (3.0 + 5.0 * fract(s * 7.0)) + s * 20.0; vec3 X = vec3(cos(a), sin(a) * sin(b), sin(a) * cos(b)), Y = vec3(0.0, cos(b), -sin(b)); float viva = step(0.0, t) * step(t, aC.w) * smoothstep(aC.w, aC.w - 0.4, t); vec2 q = position.xy * vec2(0.21, 0.297) * aV.w * viva;
      vW = c + X * q.x + Y * q.y - cross(X, Y) * 0.35 * q.x * q.x / max(aV.w, 0.1); vN = cross(X, Y); vC = aC.rgb; vU = position.xy; gl_Position = projectionMatrix * (viewMatrix * vec4(vW, 1.0)); }`,
  frag: `varying vec3 vN, vW, vC; varying vec2 vU; void main(){ vec3 n = normalize(vN); if (!gl_FrontFacing) n = -n; float l = step(abs(vU.x), 0.36) * step(0.55, fract(vU.y * 13.0)) * step(abs(vU.y), 0.4); vec3 c = vC * mix(1.0, 0.72, l) * (luz(n, 1.0) + SOLC * 0.35 * max(-dot(n, uSol), 0.0)); gl_FragColor = vec4(revela(bruma(c, cameraPosition, vW)), 1.0); }` });

const GOTA = () => material({ transparent: true, depthWrite: false,
  vert: /* glsl */`attribute vec4 aP, aV, aC; uniform float uT; varying vec2 vU; varying vec4 vC; varying vec3 vW;
    void main(){ float t = uT - aP.w, u = clamp(t / aC.w, 0.0, 1.0), chispa = step(4.0, aC.r), r = chispa > 0.5 ? 1.5 : 0.9, k = (1.0 - exp(-t * r)) / r; vec3 c = aP.xyz + aV.xyz * k - vec3(0.0, chispa > 0.5 ? 3.0 : 4.9, 0.0) * t * t; float viva = step(0.0, t) * step(t, aC.w), m = aV.w * viva * (chispa > 0.5 ? 1.0 - u : 0.5 + 1.1 * u);
      vec4 q = viewMatrix * vec4(c, 1.0); vec2 e = position.xy; if (chispa > 0.5) { vec3 d = mat3(viewMatrix) * (aV.xyz - vec3(0.0, 6.0 * t, 0.0)); vec2 x = normalize(d.xy + 0.001); e = x * position.x * 5.0 + vec2(-x.y, x.x) * position.y; } q.xy += e * m; vU = position.xy * 2.0; vC = vec4(aC.rgb, chispa > 0.5 ? 1.0 - u * u : 0.75 * (1.0 - u)); vW = c; gl_Position = projectionMatrix * q; }`,
  frag: `varying vec2 vU; varying vec4 vC; varying vec3 vW; void main(){ float r = dot(vU, vU); if (r > 1.0) discard; float b = 0.72 + 0.28 * vU.y; vec3 c = vC.r > 4.0 ? vC.rgb : vC.rgb * b; gl_FragColor = vec4(revela(c), vC.a * smoothstep(1.0, 0.45, r)); }` });

/** Rayas de aire: segmentos finos que pasan alrededor, en el sentido de la marcha. Dan velocidad también en los saltos, donde no hay nada cerca. */
function viento(n = 70) {
  const g = new THREE.InstancedBufferGeometry(), q = CUADRO(), d = new Float32Array(n * 4); g.index = q.index; g.setAttribute('position', q.attributes.position); for (let i = 0; i < n; i++) { const a = azar(i) * 6.283, r = 1.5 + 5 * azar(i + 500); d.set([Math.cos(a) * r, Math.sin(a) * r + 0.6, azar(i + 900), azar(i + 1300)], i * 4); } g.setAttribute('aR', new THREE.InstancedBufferAttribute(d, 4)); g.instanceCount = n;
  const u = { uOjo: { value: new THREE.Vector3() }, uDir: { value: new THREE.Vector3(0, 0, -1) }, uAnda: { value: 0 }, uAlfa: { value: 0 } };
  const m = new THREE.Mesh(g, material({ transparent: true, depthWrite: false, side: THREE.DoubleSide, propios: u,
    vert: `attribute vec4 aR; uniform vec3 uOjo, uDir; uniform float uAnda, uAlfa; varying float vA; void main(){ float z = fract(aR.z + uAnda * (0.7 + 0.6 * aR.w)) * 50.0 - 12.0; vec3 D = -uDir, X = normalize(cross(vec3(0.0, 1.0, 0.0), D)), Y = cross(D, X), c = uOjo + X * aR.x + Y * aR.y - D * (38.0 - z - 12.0), w = c + D * position.y * 2.6; vec3 l = normalize(cross(D, c - uOjo)); w += l * position.x * 0.011; vA = uAlfa * (0.5 - abs(position.y)) * 2.0 * smoothstep(38.0, 20.0, length(c - uOjo)) * smoothstep(0.8, 2.0, length(c - uOjo)); gl_Position = projectionMatrix * (viewMatrix * vec4(w, 1.0)); }`,
    frag: `varying float vA; void main(){ gl_FragColor = vec4(1.0, 1.0, 1.0, vA); }` })); m.frustumCulled = false; m.name = 'viento'; m.renderOrder = 130; return { malla: m, u };
}

/** Gaviotas: en el primer salto y sobre el mar. */
function gaviotas() {
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, -0.3, 0, 0, 0.34, 0.62, 0, 0.02, 1.35, 0, 0.26, 0, 0, -0.3, 0, 0, 0.34, -0.62, 0, 0.02, -1.35, 0, 0.26, 0, 0.09, -0.42, 0.09, 0, 0, -0.09, 0, 0, 0, 0.03, 0.5], 3)); g.setIndex([0, 1, 2, 2, 1, 3, 4, 6, 5, 6, 7, 5, 8, 9, 10, 9, 11, 10]);
  const L = [], a = punto((SALTOS[0].s0 * 0.45 + SALTOS[0].s1 * 0.55)), b = punto(PISTA.largo - 160); for (let i = 0; i < 11; i++) L.push([a.x + (azar(i) - 0.5) * 26 + (i % 2 ? 7 : -7), a.y + (azar(i + 9) - 0.35) * 14, a.z + (azar(i + 20) - 0.5) * 90, 5 + 8 * azar(i + 30)]); for (let i = 0; i < 9; i++) L.push([(azar(i + 60) - 0.5) * 60, 9 + 12 * azar(i + 70), b.z - 40 - 60 * azar(i + 80), 9 + 14 * azar(i + 90)]);
  const m = new THREE.InstancedMesh(g, material({ side: THREE.DoubleSide, vert: `attribute vec4 aG; uniform float uT; varying float vS; void main(){ float f = aG.x * 6.0, a = uT * 9.0 / aG.w + f, alt = sin(uT * (5.0 + aG.x) + f) * smoothstep(-0.2, 0.5, sin(uT * 0.9 + f)); vec3 p = position; float x = abs(p.x); p.y += alt * (x * 0.42 + 0.3 * max(x - 0.6, 0.0)) + 0.08 * x; vec3 q = vec3(cos(a), 0.0, sin(a)); vec3 d = vec3(-sin(a), 0.0, cos(a)), r = vec3(cos(a), -0.45, sin(a)); vec3 w = (instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz + q * aG.w + d * -p.z + normalize(r) * p.x + vec3(0.0, p.y, 0.0); vS = smoothstep(0.95, 1.2, x); gl_Position = projectionMatrix * (viewMatrix * vec4(w, 1.0)); }`, frag: `varying float vS; void main(){ gl_FragColor = vec4(revela(mix(vec3(1.7, 1.75, 1.8), vec3(0.12), vS)), 1.0); }` }), L.length), t = new Float32Array(L.length * 4), M = new THREE.Matrix4(); L.forEach((q, i) => { m.setMatrixAt(i, M.makeTranslation(q[0], q[1], q[2])); t.set([azar(i + 200), 0, 0, q[3]], i * 4); }); g.setAttribute('aG', new THREE.InstancedBufferAttribute(t, 4)); m.frustumCulled = false; m.name = 'gaviotas'; return m;
}

const r = () => Math.random() - 0.5, BLANCO = [0.92, 0.90, 0.85], TONOS = [BLANCO, BLANCO, BLANCO, [0.95, 0.72, 0.30], [0.55, 0.80, 0.84]];
export class Vuelo {
  constructor() { this.grupo = new THREE.Group(); this.papel = new Reserva(420, PAPEL(), 'folios'); this.gota = new Reserva(480, GOTA(), 'gotas'); this.gota.malla.renderOrder = 125; this.v = viento(); this.gaviotas = gaviotas(); this.grupo.add(this.papel.malla, this.gota.malla, this.v.malla, this.gaviotas); this.anda = 0; }
  vacia() { this.papel.vacia(); this.gota.vacia(); }
  /** Un montón de papeles revienta: p, el sitio; V, velocidad de quien lo atraviesa. Muchos folios acompañan un momento al que pasa. */
  papeles(p, t, V, n = 46) { for (let i = 0; i < n; i++) { const k = 0.75 + 0.75 * Math.random(), a = 5 + 9 * Math.random(); this.papel.echa([p[0] + r() * 0.9, p[1] + 0.3 + Math.random() * 1.1, p[2] + r() * 0.8], t - Math.random() * 0.02, [V[0] * k + r() * a, V[1] * k + 3 + r() * a, V[2] * k + r() * a], 0.9 + 0.35 * Math.random(), TONOS[i % 5], 3 + 2.4 * Math.random()); } }
  espuma(p, t, V, n = 60) { for (let i = 0; i < n; i++) { const k = 0.6 + 0.6 * Math.random(); this.gota.echa([p[0] + r() * 1.6, p[1] + 0.6 + r(), p[2] + r()], t, [V[0] * k + r() * 9, V[1] * k + 5 + r() * 8, V[2] * k + r() * 9], 0.07 + 0.16 * Math.random(), [1.5, 1.55, 1.6], 0.9 + 1.1 * Math.random()); } }
  chispas(p, t, V, n) { for (let i = 0; i < n; i++) { const k = 0.8 + 0.4 * Math.random(); /* acompañan a la silla: si se quedan atrás no las ve nadie */ this.gota.echa([p[0] + r() * 0.1, p[1] + 0.02, p[2] + r() * 0.1], t, [V[0] * k + r() * 3, V[1] * k + 1.5 + Math.random() * 2.5, V[2] * k + r() * 3], 0.012 + 0.014 * Math.random(), [9, 4.6 + 2 * Math.random(), 1.4], 0.25 + 0.4 * Math.random()); } }
  agua(p, t, v, n) { for (let i = 0; i < n; i++) { const l = i % 2 ? 1 : -1; this.gota.echa([p[0] + l * (0.6 + 0.3 * Math.random()), 0.05, p[2] - 0.2 + r() * 1.2], t, [l * (1 + v * 0.10 * Math.random()), 1.5 + v * 0.11 * Math.random(), -v * (0.5 + 0.45 * Math.random())], 0.05 + 0.004 * v + 0.12 * Math.random(), [1.6, 1.7, 1.75], 0.6 + 0.9 * Math.random()); } }
  actualiza(dt, t, ojo, T, v, aire) { this.papel.actualiza(t); this.gota.actualiza(t); const u = this.v.u; this.anda = (this.anda + v * dt / 50) % 1000; u.uAnda.value = this.anda; u.uOjo.value.copy(ojo); u.uDir.value.set(...T); u.uAlfa.value = Math.min(0.34, Math.max(0, (v - 22) / 130)) * (aire ? 1.25 : 1); this.v.malla.visible = u.uAlfa.value > 0.01; }
}
