// Monta la cabeza, la luz y el revelado final. No sabe nada de cámaras ni de gestos: recibe un estado y lo dibuja.
import * as T from '../vendor/three/three.min.js'; import { uLuz, ponLuz, Sombras } from './luz.js'; import { crearCuerpo } from './piel.js'; import { Ojo } from './ojos.js'; import { Pelo } from './pelo.js';

const FINAL = /* glsl */`
precision highp float; uniform sampler2D t; uniform vec2 uTam; uniform float uT, uExpo, uFundido, uFlip; uniform vec2 uPie; in vec2 v; out vec4 o;
float az(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
vec3 tono(vec3 x) { x *= uExpo; const float a = 2.35, b = .06, c = 2.25, d = .62, e = .12; return clamp((x*(a*x+b))/(x*(c*x+d)+e), 0., 1.); }
void main() { vec2 u = vec2(mix(v.x, 1. - v.x, uFlip), v.y); vec3 c = texture(t, u).rgb; { vec2 e = 1. / uTam; vec3 v4 = max(max(texture(t, u + vec2(e.x, 0.)).rgb, texture(t, u - vec2(e.x, 0.)).rgb), max(texture(t, u + vec2(0., e.y)).rgb, texture(t, u - vec2(0., e.y)).rgb)); c = min(c, v4 * 1.25 + .004); } vec2 q = (v - .5) * vec2(uTam.x / uTam.y, 1.); c *= 1. - .30 * smoothstep(.35, 1.05, length(q)); c *= smoothstep(uPie.x, uPie.y, v.y); c = tono(c); c = mix(vec3(dot(c, vec3(.2126, .7152, .0722))), c, 1.06); c = pow(c, vec3(1. / 2.2)); c += (az(gl_FragCoord.xy + fract(uT) * 91.) - .5) * .016; o = vec4(c * uFundido, 1.); }`;

export class Escena {
  constructor(lienzo, m, def, gesto, carne, ao) {
    const r = this.r = new T.WebGLRenderer({ canvas: lienzo, antialias: false, alpha: false, powerPreference: 'high-performance', preserveDrawingBuffer: false }); r.autoClear = false; r.outputColorSpace = T.LinearSRGBColorSpace; r.setClearColor(0x000000, 1);
    this.m = m; this.carne = carne; this.cam = new T.PerspectiveCamera(20, 1, 10, 260); this.s = new T.Scene(); this.centro = new T.Vector3(0, -1.2, 3);
    const fondo = new T.Mesh(new T.PlaneGeometry(400, 300), new T.ShaderMaterial({ depthWrite: false, vertexShader: 'varying vec2 u; void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 u; void main(){vec2 q=(u-vec2(.53,.49))*vec2(4.,3.); float d=length(q); gl_FragColor=vec4(mix(vec3(.0155,.0165,.0195),vec3(.0022,.0022,.0028),smoothstep(0.,.85,d)),1.);}' })); fondo.position.z = -75; this.fondo = fondo; this.s.add(fondo);
    this.poner(m, def, gesto, carne, ao);
    this.sombras = new Sombras(1024); this.sombras2 = new Sombras(512, 1); this.uF = { t: { value: null }, uTam: { value: new T.Vector2() }, uT: uLuz.uT, uExpo: { value: 1.15 }, uFundido: { value: 1 }, uFlip: { value: 1 }, uPie: { value: new T.Vector2(-.03, .3) } };
    this.sf = new T.Scene(); const tri = new T.BufferGeometry(); tri.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)); const q = new T.Mesh(tri, new T.RawShaderMaterial({ glslVersion: T.GLSL3, uniforms: this.uF, depthTest: false, depthWrite: false, vertexShader: 'in vec3 position; out vec2 v; void main(){v=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: FINAL })); q.frustumCulled = false; this.sf.add(q); this.cf = new T.Camera();
    this.luz = { az: -.58, el: .40 }; this.escala = 1; this.muestras = 4; this.enc = { x: 0, y: -.6, d: 1.42, zoom: 1, sube: .3 }; this.fov = 20;
  }
  // Cambia de persona sin tocar la luz ni la cámara
  poner(m, def, gesto, carne, ao) {
    for (const x of this.suyo || []) { this.s.remove(x); x.geometry.dispose(); for (const n of ['uIris', 'uBlanco']) x.material.uniforms[n]?.value.dispose(); x.material.dispose(); }
    this.m = m; this.carne = carne; this.cuerpo = crearCuerpo(m, def, gesto, ao); this.ojos = { I: new Ojo(m, 'I'), D: new Ojo(m, 'D') }; this.pelo = new Pelo(m, def, gesto); this.suyo = [...this.cuerpo.partes.map(p => p.me), this.ojos.I.malla, this.ojos.D.malla, this.pelo.malla]; this.s.add(...this.suyo);
  }
  ajusteSombra(taps, mapa) { uLuz.uSombraP.value.x = 1/mapa; uLuz.uSombraP.value.w = taps; }
  medir(w, h, dpr, escala = this.escala) { this.escala = escala; const W = Math.max(2, Math.round(w*dpr*escala)), H = Math.max(2, Math.round(h*dpr*escala)); if (this.W === W && this.H === H && this.rt?.samples === this.muestras) return; this.W = W; this.H = H; this.r.setSize(W, H, false); this.rt?.dispose(); this.rt = new T.WebGLRenderTarget(W, H, { type: T.HalfFloatType, samples: this.muestras, minFilter: T.LinearFilter, magFilter: T.LinearFilter, generateMipmaps: false }); this.uF.t.value = this.rt.texture; this.uF.uTam.value.set(W, H); this.cam.aspect = W/H; }
  // Encuadre: cabeza y cuello, tanto en vertical como en apaisado
  encuadrar() { const c = this.cam, a = c.aspect, t0 = Math.tan(this.fov*Math.PI/360), d = Math.max(15.6/t0, 10.6/(t0*a)) * this.enc.d, t = t0 * this.enc.zoom; c.fov = Math.atan(t)*360/Math.PI; const y = this.enc.y - (this.enc.sube || 0)*t*d; c.position.set(this.enc.x, y, 5 + d); c.lookAt(this.enc.x, y, 0); c.updateProjectionMatrix(); c.updateMatrixWorld(); uLuz.uCam.value.copy(c.position); this.pelo.uPx.value = 2*t / this.H * 1.05; this.fondo.position.y = y; const v = h => .5 + (h - y) / (2*t*d); this.uF.uPie.value.set(v(-16.6), v(-9.6)); }   // el busto se pierde en lo negro antes de acabarse
  // e: estado ya resuelto (ver carne.construir) + pupila
  dibujar(e, t) {
    const P = this.carne.construir(e); this.encuadrar(); const a = e.abre ?? 0; this.cuerpo.uAbre.value = a; this.cuerpo.actualizar(P); this.pelo.actualizar(P); for (const k of 'ID') this.ojos[k].actualizar(this.carne, e.ojos[k], e.pupila[k]);
    uLuz.uT.value = t/1000 % 100; ponLuz(this.luz.az, this.luz.el, this.centro); const r = this.r; this.fondo.visible = false; this.pelo.malla.visible = false; this.sombras.dibujar(r, this.s, this.centro); this.sombras2.dibujar(r, this.s, this.centro, uLuz.uRecorte.value); this.fondo.visible = this.pelo.malla.visible = true;
    r.setRenderTarget(this.rt); r.clear(); r.render(this.s, this.cam); r.setRenderTarget(null); r.render(this.sf, this.cf);
  }
}
