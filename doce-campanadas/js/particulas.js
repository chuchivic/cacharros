// Lo que vuela: chispas del cohete, confeti, rayas de viento, los fuegos artificiales de la ciudad y el tuyo.
// Se mueve todo en el sombreador. Nada centellea: cada chispa se apaga despacio.
import * as THREE from 'three';
import { material } from './mundo.js';
import { azar } from './ritmo.js';

const cuadros = (n, atributos) => { const g = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(1, 1); g.index = q.index; g.setAttribute('position', q.attributes.position); g.instanceCount = n; for (const [k, a, t] of atributos) g.setAttribute(k, new THREE.InstancedBufferAttribute(a, t)); return g; };
// raya entre dos puntos de la vista: A la cabeza y B la cola; e, medio ancho
const RAYA = /* glsl */`varying vec2 vU; varying float vR; varying vec3 vC;
  vec4 raya(vec4 A, vec4 B, float e, vec2 c){ vec2 b = B.xy * (A.z / min(B.z, -0.05)), t = b - A.xy; float s = length(t); t = s > 0.0001 ? t / s : vec2(1.0, 0.0); vec2 o = vec2(-t.y, t.x); vR = min(s / e, 60.0); vU = vec2(c.x * 2.0, (c.y + 0.5) * (vR + 2.0) - 1.0); vec4 q = A; q.xy += o * vU.x * e + t * vU.y * e; return q; }`;
const CHISPA = `varying vec2 vU; varying float vR; varying vec3 vC; void main(){ float k = clamp(vU.y, 0.0, vR), r = length(vec2(vU.x, vU.y - k)); if (r > 1.0) discard; float cola = 1.0 - 0.85 * k / max(vR, 0.001); gl_FragColor = vec4((vC * (1.0 - r) * (1.0 - r) + mix(vC, vec3(max(vC.r, max(vC.g, vC.b))), 0.20) * smoothstep(0.55, 0.12, r)) * cola, 1.0); }`;
const SUMA = { transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending };
const malla = (n, g, m, o = 125) => { const x = new THREE.Mesh(g, m); x.name = n; x.frustumCulled = false; x.renderOrder = o; return x; };

/** Reserva circular de chispas: cada una se lanza una vez y el sombreador la mueve desde su hora de salida. */
class Chispas {
  constructor(n) {
    this.n = n; this.i = 0; this.fin = -1; this.b = ['aP', 'aV', 'aC'].map((k) => [k, new Float32Array(n * 4), 4]); for (let i = 0; i < n; i++) this.b[0][1][i * 4 + 3] = -100; const g = cuadros(n, this.b); this.at = this.b.map(([k]) => g.attributes[k]); this.at.forEach((a) => a.setUsage(THREE.DynamicDrawUsage));
    this.malla = malla('chispas', g, material({ ...SUMA, vert: RAYA + /* glsl */`attribute vec4 aP, aV, aC; vec3 sitio(float t){ float k = (1.0 - exp(-t * 2.2)) / 2.2; return aP.xyz + aV.xyz * k - vec3(0.0, 2.6, 0.0) * t * t; }
      void main(){ float t = uT - aP.w, u = t / aC.w; if (u < 0.0 || u > 1.0) { gl_Position = vec4(0.0, 0.0, 5.0, 1.0); return; } vec3 w = sitio(t); vec4 A = viewMatrix * vec4(w, 1.0), B = viewMatrix * vec4(sitio(max(t - 0.035, 0.0)) + vec3(0.0, uMov.y, -uMov.x) * 0.03, 1.0); float d = -A.z; vC = aC.rgb * (1.0 - u * u) * smoothstep(0.25, 0.7, d); gl_Position = projectionMatrix * raya(A, B, max(aV.w, d * 0.0016), position.xy); }`, frag: CHISPA }));
  }
  echa(p, t, v, r, c, vida) { const i = this.i * 4; this.i = (this.i + 1) % this.n; this.b[0][1].set([p[0], p[1], p[2], t], i); this.b[1][1].set([v[0], v[1], v[2], r], i); this.b[2][1].set([c[0], c[1], c[2], vida], i); this.sucio = true; this.fin = Math.max(this.fin, t + vida); }
  actualiza(t) { if (this.sucio) { for (const a of this.at) a.needsUpdate = true; this.sucio = false; } this.malla.visible = t < this.fin; }
  vacia() { const a = this.b[0][1]; for (let i = 3; i < a.length; i += 4) a[i] = -100; this.fin = -1; this.sucio = true; }
}

/** Rayas de aire alrededor, en el sentido de la marcha. */
function viento(n = 56) {
  const d = new Float32Array(n * 4); for (let i = 0; i < n; i++) { const a = azar(i) * 6.283, r = 1.6 + 5 * azar(i + 500); d.set([Math.cos(a) * r, Math.sin(a) * r, azar(i + 900), azar(i + 1300)], i * 4); } const u = { uDir: { value: new THREE.Vector3(0, 0, -1) }, uAnda: { value: 0 }, uAlfa: { value: 0 } };
  return { u, malla: malla('viento', cuadros(n, [['aR', d, 4]]), material({ ...SUMA, propios: u, vert: `attribute vec4 aR; uniform vec3 uDir; uniform float uAnda, uAlfa; varying float vA; void main(){ vec3 ojo = uJugador + vec3(0.0, 1.2, 0.0), D = -uDir, X = normalize(cross(abs(D.y) > 0.9 ? vec3(0.0, 0.0, 1.0) : vec3(0.0, 1.0, 0.0), D)), Y = cross(D, X); float z = fract(aR.z + uAnda * (0.7 + 0.6 * aR.w)) * 50.0 - 38.0; vec3 c = ojo + X * aR.x + Y * aR.y + D * z, w = c + D * position.y * 2.8, l = normalize(cross(D, c - ojo)); w += l * position.x * 0.012; float k = length(c - ojo); vA = uAlfa * (0.5 - abs(position.y)) * 2.0 * smoothstep(38.0, 20.0, k) * smoothstep(1.0, 2.2, k); gl_Position = projectionMatrix * (viewMatrix * vec4(w, 1.0)); }`, frag: 'varying float vA; void main(){ gl_FragColor = vec4(vec3(1.0, 0.82, 0.60) * vA, 1.0); }' }), 130) };
}

/** Confeti: una caja de papelitos que se repite alrededor de quien mira, sólo donde toca. */
function confeti(n = 420) {
  const a = new Float32Array(n * 4), c = new Float32Array(n * 3), T = [[1, 0.24, 0.24], [1, 0.72, 0.12], [0.2, 0.75, 0.35], [0.2, 0.5, 1], [1, 0.4, 0.75], [0.95, 0.93, 0.85]]; for (let i = 0; i < n; i++) { a.set([azar(i), azar(i + 999), azar(i + 1999), azar(i + 2999)], i * 4); c.set(T[i % 6], i * 3); } const u = { uCaja: { value: new THREE.Vector3(26, 16, 40) }, uBase: { value: 0 }, uHay: { value: 0 } };
  const m = malla('confeti', cuadros(n, [['aA', a, 4], ['aT', c, 3]]), material({ side: THREE.DoubleSide, propios: u, vert: /* glsl */`attribute vec4 aA; attribute vec3 aT; uniform vec3 uCaja; uniform float uBase, uHay; varying vec3 vC, vN; void main(){ vec3 q = aA.xyz * uCaja + vec3(sin(uT * 0.7 + aA.w * 30.0) * 0.4, -uT * (0.7 + 0.5 * aA.w), cos(uT * 0.6 + aA.w * 20.0) * 0.4), o = vec3(uJugador.x, uBase + uCaja.y * 0.5, uJugador.z - uCaja.z * 0.35); q = mod(q - o + uCaja * 0.5, uCaja) - uCaja * 0.5 + o; float a = uT * (1.5 + 2.0 * aA.w) + aA.x * 40.0, b = uT * (1.1 + aA.y) + aA.z * 30.0; vec3 X = vec3(cos(a), sin(a) * sin(b), sin(a) * cos(b)), Y = vec3(0.0, cos(b), -sin(b)); float l = length(q - uJugador - vec3(0.0, 1.2, 0.0)), s = 0.05 * step(aA.w, uHay) * smoothstep(0.6, 1.3, l); vec3 w = q + X * position.x * s * 1.5 + Y * position.y * s; vN = cross(X, Y); vC = aT; gl_Position = projectionMatrix * (viewMatrix * vec4(w, 1.0)); }`, frag: 'varying vec3 vC, vN; void main(){ gl_FragColor = vec4(revela(vC * (0.35 + 0.65 * abs(normalize(vN).y))), 1.0); }' }), 60); return { malla: m, u };
}

const TINTES = [[1, 0.58, 0.10], [1, 0.12, 0.10], [0.15, 1, 0.25], [0.15, 0.45, 1], [1, 0.20, 0.65], [0.60, 0.30, 1], [1, 0.90, 0.55], [0.10, 0.90, 0.95]];
/** Los fuegos de la ciudad: diez focos que se turnan, uno cada 0,9 s; nunca más de tres por segundo. */
export const CADENCIA = 0.9; const FOCOS = 10;
function fuegos(n = 110) {
  const N = n * FOCOS, d = new Float32Array(N * 4), g = Math.PI * (3 - Math.sqrt(5)); for (let j = 0; j < FOCOS; j++) for (let i = 0; i < n; i++) { const y = 1 - 2 * (i + 0.5) / n, r = Math.sqrt(1 - y * y), k = 0.86 + 0.14 * azar(i + j * 300); d.set([Math.cos(i * g) * r * k, y * k, Math.sin(i * g) * r * k, j], (j * n + i) * 4); } const u = { uDesde: { value: 1e9 }, uSitio: { value: new THREE.Vector3() } };
  const m = malla('fuegos', cuadros(N, [['aD', d, 4]]), material({ ...SUMA, propios: u, vert: RAYA + /* glsl */`attribute vec4 aD; uniform float uDesde; uniform vec3 uSitio; const float P = ${(CADENCIA * FOCOS).toFixed(2)};
    void main(){ float g = uT - uDesde - aD.w * ${CADENCIA.toFixed(2)}, t = mod(g, P), v = floor(g / P); vec3 h = h23(vec2(aD.w * 7.0 + 1.0, v * 13.0 + 3.0)), H = h23(vec2(v * 5.0 + 11.0, aD.w * 3.0 + 2.0)); if (g < 0.0 || t > 3.4) { gl_Position = vec4(0.0, 0.0, 5.0, 1.0); return; }
      vec3 c = uSitio + vec3((h.x - 0.5) * 460.0, 80.0 + 75.0 * h.y, -210.0 - 220.0 * h.z); float R = 34.0 + 24.0 * H.x, a = R * (1.0 - exp(-1.9 * t)), b = R * (1.0 - exp(-1.9 * max(t - 0.30, 0.0))); vec3 w = c + aD.xyz * a - vec3(0.0, 2.8 * t * t, 0.0), z = c + aD.xyz * b - vec3(0.0, 2.8 * max(t - 0.30, 0.0) * max(t - 0.30, 0.0), 0.0);
      vec3 col = H.y < 0.3 ? vec3(1.0, 0.56, 0.10) : H.y < 0.5 ? vec3(1.0, 0.12, 0.10) : H.y < 0.68 ? vec3(0.15, 1.0, 0.28) : H.y < 0.84 ? vec3(0.15, 0.45, 1.0) : vec3(1.0, 0.20, 0.70); vC = col * smoothstep(0.0, 0.18, t) * pow(1.0 - t / 3.4, 1.1) * 1.1; vec4 A = viewMatrix * vec4(w, 1.0); gl_Position = projectionMatrix * raya(A, viewMatrix * vec4(z, 1.0), max(0.5, -A.z * 0.0034), position.xy); }`, frag: CHISPA })); return { malla: m, u };
}

/** El tuyo: doce anillos, uno por uva comida (los otros salen pálidos), y una palmera dorada que cae contigo. */
function estallido() {
  const A = 12, B = 72, C = 820, N = A * B + C, d = new Float32Array(N * 4), c = new Float32Array(N * 4), v = new THREE.Vector3(), q = new THREE.Quaternion(); for (let k = 0; k < A; k++) { q.setFromEuler(new THREE.Euler(k * 1.1 + 0.4, k * 2.3, k * 0.7)); for (let i = 0; i < B; i++) { const a = i / B * 6.2832; v.set(Math.cos(a), 0, Math.sin(a)).applyQuaternion(q); d.set([v.x, v.y, v.z, 26 + 3.2 * k], (k * B + i) * 4); c.set([...TINTES[k % 8], k], (k * B + i) * 4); } }
  const g = Math.PI * (3 - Math.sqrt(5)); for (let i = 0; i < C; i++) { const y = 1 - 2 * (i + 0.5) / C, r = Math.sqrt(1 - y * y); d.set([Math.cos(i * g) * r, y, Math.sin(i * g) * r, 15 + 16 * azar(i)], (A * B + i) * 4); c.set([1, 0.48 + 0.24 * azar(i + 7), 0.10, 20 + azar(i + 90)], (A * B + i) * 4); } const u = { uE: { value: -1 }, uCentro: { value: new THREE.Vector3() }, uUvas: { value: 0 } };
  const m = malla('estallido', cuadros(N, [['aD', d, 4], ['aC', c, 4]]), material({ ...SUMA, propios: u, vert: RAYA + /* glsl */`attribute vec4 aD, aC; uniform float uE, uUvas; uniform vec3 uCentro;
    vec3 sitio(float t){ float oro = step(15.0, aC.w), f = mix(1.35, 0.85, oro), cae = mix(1.5, 1.05, oro) * t * t / (1.0 + 0.10 * t); return uCentro + aD.xyz * (1.6 + aD.w * (1.0 - exp(-f * t))) - vec3(0.0, cae, 0.0); }
    void main(){ float oro = step(15.0, aC.w), vida = mix(5.0, 9.0 + 4.0 * fract(aC.w), oro), u = uE / vida; if (uE < 0.0 || u > 1.0) { gl_Position = vec4(0.0, 0.0, 5.0, 1.0); return; } vec4 A = viewMatrix * vec4(sitio(uE), 1.0), B = viewMatrix * vec4(sitio(max(uE - mix(0.26, 0.55, oro), 0.0)), 1.0); float d = max(-A.z, 0.1);
      vC = mix(aC.rgb * step(aC.w + 0.5, uUvas) + vec3(0.16, 0.14, 0.20) * step(uUvas, aC.w + 0.5), aC.rgb * 0.95, oro) * smoothstep(0.0, 0.10, uE) * pow(1.0 - u, 1.1) * smoothstep(0.6, 3.5, d) * 1.15; gl_Position = projectionMatrix * raya(A, B, max(mix(0.17, 0.10, oro), d * 0.0034), position.xy); }`, frag: CHISPA })); m.visible = false; return { malla: m, u };
}

const r = () => Math.random() - 0.5;
export class Vuelo {
  constructor() { this.grupo = new THREE.Group(); this.chispas = new Chispas(520); this.v = viento(); this.confeti = confeti(); this.fuegos = fuegos(); this.yo = estallido(); this.grupo.add(this.chispas.malla, this.v.malla, this.confeti.malla, this.fuegos.malla, this.yo.malla); this.anda = 0; this.resto = 0; this.vacia(); }
  vacia() { this.chispas.vacia(); this.yo.u.uE.value = -1; this.yo.malla.visible = false; this.fuegos.u.uDesde.value = 1e9; this.fuegos.malla.visible = false; this.hay = 0; this.confeti.u.uHay.value = 0; this.confeti.malla.visible = false; }
  /** Chorro del cohete: p, la boca; D, hacia dónde sopla; V, velocidad de la silla. */
  chorro(dt, t, p, D, V, fuerza) { this.resto += dt * 150 * fuerza; while (this.resto > 1) { this.resto--; const k = 0.75 + 0.35 * Math.random(), e = 5 + 9 * Math.random(); this.chispas.echa([p.x + r() * 0.06, p.y + r() * 0.06, p.z + r() * 0.06], t - Math.random() * dt, [V[0] * k + D.x * e + r() * 5, V[1] * k + D.y * e + r() * 5, V[2] * k + D.z * e + r() * 5], 0.010 + 0.014 * Math.random(), [1, 0.55 + 0.3 * Math.random(), 0.16], 0.3 + 0.6 * Math.random()); } }
  /** Un puñado que revienta y acompaña un momento. */
  puñado(p, t, V, n, c = [1, 0.75, 0.3], e = 9) { for (let i = 0; i < n; i++) { const k = 0.9 + 0.35 * Math.random(); this.chispas.echa([p.x + r() * 0.1, p.y + r() * 0.1, p.z + r() * 0.1], t, [V[0] * k + r() * e, V[1] * k + r() * e, V[2] * k + r() * e], 0.012 + 0.012 * Math.random(), c, 0.5 + 0.7 * Math.random()); } }
  revienta(p, uvas, t) { const u = this.yo.u; u.uE.value = 0; u.uCentro.value.set(p.x, p.y + 0.9, p.z); u.uUvas.value = uvas; this.yo.malla.visible = true; this.fuegos.u.uDesde.value = t + 4.2; this.fuegos.malla.visible = true; }
  actualiza(dt, t, viaje, V) {
    this.chispas.actualiza(t); if (this.yo.malla.visible) { this.yo.u.uE.value += dt; if (this.yo.u.uE.value > 13) this.yo.malla.visible = false; }
    const f = this.v.u, v = viaje.v; this.anda = (this.anda + v * dt / 50) % 1000; f.uAnda.value = this.anda; if (v > 2) f.uDir.value.set(V[0], V[1], V[2]).normalize(); f.uAlfa.value = viaje.fase === 'vuelo' ? Math.min(0.22, Math.max(0, (v - 12) / 130)) : 0; this.v.malla.visible = f.uAlfa.value > 0.01;
    const meta = viaje.enPlaza ? 1 : viaje.fase === 'mesa' ? 0.45 : 0; this.hay += (meta - this.hay) * Math.min(1, dt * (meta > this.hay ? 2.5 : 1.5)); this.confeti.u.uHay.value = this.hay; this.confeti.u.uBase.value = viaje.fase === 'mesa' ? 24 : 0; this.confeti.malla.visible = this.hay > 0.02;
  }
}
