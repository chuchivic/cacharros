// La luz dentro de la carne. Se calcula cuánta luz llega a cada punto de la piel desplegada y se deja correr: el rojo lejos, el verde poco, el azul casi nada.
// También mide cuánta carne atraviesa la luz que viene por detrás: así se encienden las orejas y las aletas de la nariz.
import * as T from '../vendor/three/three.min.js'; import { GLSL_LUZ, uLuz } from './luz.js';
const VS = 'attribute vec4 aCol; attribute vec3 aMas; varying vec3 vW, vN; varying vec3 vA; void main(){ vW=position; vN=normal; vA=vec3(aCol.a, aMas.z, aMas.z < .5 ? aMas.z*2.5 : 0.); gl_Position=vec4(uv*2.-1.,0.,1.); }';
const FS_LUZ = GLSL_LUZ + /* glsl */`varying vec3 vW, vN; varying vec3 vA; uniform float uCub;
float linea(float d) { return 3900. / (130. - d * 100.); }
float grosor(sampler2D m, mat4 M, vec3 P, vec3 N, float g) { vec4 q = M * vec4(P - N * .04, 1.); vec3 s = q.xyz / q.w * .5 + .5; float a = ruidoP(gl_FragCoord.xy) * 6.28, t = 0.; for (int i = 0; i < 4; i++) { float f = a + float(i) * 1.5708; t += exp(-max(0., linea(s.z) - linea(texture(m, s.xy + vec2(cos(f), sin(f)) * .004).r)) * g); } return t * .25; }
void main() { if (uCub > .5) { gl_FragColor = vec4(1.); return; } vec3 N = normalize(vN), L = normalize(uCaja - vW), R = normalize(uRecorte - vW); float ao = clamp(vA.x, .004, 1.), s = sombra(vW, N), nl = dot(N, L), nr = dot(N, R);
  float t = vA.z < .01 ? 0. : smoothstep(.15, -.5, nl) * grosor(uSombra, uSombraM, vW, N, 1.9) * .85 + smoothstep(.15, -.5, nr) * grosor(uSombra2, uSombraM2, vW, N, 1.9) * .62;
  t *= vA.z; float er = nr > -.2 ? cosArea(nr, .10) * sombraRecorte(vW, N) * smoothstep(.1, .6, ao) : 0.; gl_FragColor = vec4(cosArea(nl, .12) * s, er, t, s); }`;
const VSP = 'varying vec2 v; void main(){ v=position.xy*.5+.5; gl_Position=vec4(position.xy,0.,1.); }';
const FS_BLUR = 'precision highp float; varying vec2 v; uniform sampler2D t; uniform vec2 uD; void main(){ gl_FragColor = texture2D(t, v)*.2042 + (texture2D(t, v+uD*1.4074)+texture2D(t, v-uD*1.4074))*.3012 + (texture2D(t, v+uD*3.2942)+texture2D(t, v-uD*3.2942))*.0967; }';
const FS_JUNTA = GLSL_LUZ + /* glsl */`varying vec2 v; uniform sampler2D t0, t1, t2, tCob; uniform float uCub; void main() {
  if (uCub > .5) { gl_FragColor = vec4(texture2D(t0, v).r, texture2D(t1, v).r, texture2D(t2, v).r, 1.); return; }
  vec3 c = texture2D(tCob, v).rgb; vec4 c2 = texture2D(t2, v) / max(c.b, .004), c1 = c.g > .02 ? texture2D(t1, v) / c.g : c2, c0 = c.r > .5 ? texture2D(t0, v) / c.r : c1;
  const vec3 w0 = vec3(.20, .50, .68), w1 = vec3(.32, .38, .28), w2 = vec3(.48, .12, .04); vec3 k = c0.r*w0 + c1.r*w1 + c2.r*w2, r = c0.g*w0 + c1.g*w1 + c2.g*w2; float tr = max(0., mix(c1.b, c2.b, .35));
  vec3 c4 = k * uClave + r * uRecorteC + pow(vec3(tr), vec3(1.15, 3.1, 4.2)) * vec3(3.3, 2.1, 1.7) * .75; gl_FragColor = vec4(c4, mix(c0.a, c1.a, .6)); }`;

export class Difusion {
  constructor() {
    this.uD = { value: new T.Vector2() }; this.uCub = { value: 0 }; this.u = { t: { value: null }, t0: { value: null }, t1: { value: null }, t2: { value: null }, tCob: { value: null } }; this.cam = new T.Camera(); this.sale = { value: null };
    this.mLuz = new T.ShaderMaterial({ uniforms: { ...uLuz, uCub: this.uCub, uSombraP: { value: new T.Vector4(1/1024, .05, 60, 6) } }, vertexShader: VS, fragmentShader: FS_LUZ, side: T.DoubleSide, depthTest: false, depthWrite: false }); const m = (f, u) => new T.ShaderMaterial({ uniforms: u, vertexShader: VSP, fragmentShader: f, depthTest: false, depthWrite: false });
    this.mBlur = m(FS_BLUR, { t: this.u.t, uD: this.uD }); this.mJunta = m(FS_JUNTA, { ...uLuz, ...this.u, uCub: this.uCub }); this.s = new T.Scene(); this.s2 = new T.Scene(); const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)); this.q = new T.Mesh(g, this.mBlur); this.q.frustumCulled = false; this.s2.add(this.q);
  }
  // La misma geometría de la piel, solo el trozo de la cara
  poner(geo, corte) { if (this.malla) { this.s.remove(this.malla); this.g.dispose(); } const g = this.g = new T.BufferGeometry(); g.index = geo.index; g.attributes = geo.attributes; g.setDrawRange(0, corte); this.malla = new T.Mesh(g, this.mLuz); this.malla.frustumCulled = false; this.s.add(this.malla); this.cob = false; }
  tam(n) { if (n === this.n) return; this.n = n; for (const k of ['a', 'b', 'c', 'd', 'e', 'f', 'h']) { this[k]?.dispose(); this[k] = new T.WebGLRenderTarget(n, n, { type: k === 'h' ? T.UnsignedByteType : T.HalfFloatType, depthBuffer: false, minFilter: T.LinearFilter, magFilter: T.LinearFilter, generateMipmaps: false }); } this.sale.value = this.f.texture; this.cob = false; }
  #pasa(r, mat, de, a, x = 0, y = 0) { this.q.material = mat; this.u.t.value = de?.texture ?? null; this.uD.value.set(x / this.n, y / this.n); r.setRenderTarget(a); r.render(this.s2, this.cam); }
  #todo(r, fin) { const { a, b, c, d, e, u } = this, k = this.n / 512; r.setClearColor(0, 0); r.setRenderTarget(a); r.clear(); r.render(this.s, this.cam); this.#pasa(r, this.mBlur, a, d, .85*k); this.#pasa(r, this.mBlur, d, b, 0, .85*k); this.#pasa(r, this.mBlur, b, d, 2.1*k); this.#pasa(r, this.mBlur, d, e, 0, 2.1*k); this.#pasa(r, this.mBlur, e, d, 2.6*k); this.#pasa(r, this.mBlur, d, c, 0, 2.6*k); u.t0.value = a.texture; u.t1.value = b.texture; u.t2.value = c.texture; u.tCob.value = fin === this.h ? null : this.h.texture; this.#pasa(r, this.mJunta, null, fin); r.setRenderTarget(null); r.setClearColor(0, 1); }
  dibujar(r) { if (!this.cob) { this.uCub.value = 1; this.#todo(r, this.h); this.uCub.value = 0; this.cob = true; } this.#todo(r, this.f); }
}
