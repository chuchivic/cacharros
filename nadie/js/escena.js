// Monta la cabeza, la luz y el revelado final. No sabe nada de cámaras ni de gestos: recibe un estado y lo dibuja.
import * as T from '../vendor/three/three.min.js'; import { uLuz, ponLuz, Sombras } from './luz.js'; import { crearCuerpo } from './piel.js'; import { Ojo } from './ojos.js'; import { Pelo } from './pelo.js'; import { Difusion } from './difusion.js'; import { Bicho } from './bicho.js';

const FINAL = /* glsl */`
precision highp float; uniform sampler2D t; uniform vec2 uTam; uniform float uT, uExpo, uFundido, uFlip; uniform vec2 uPie; in vec2 v; out vec4 o;
float az(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
vec3 tono(vec3 x) { x *= uExpo; const float a = 2.35, b = .06, c = 2.25, d = .62, e = .12; return clamp((x*(a*x+b))/(x*(c*x+d)+e), 0., 1.); }
void main() { vec2 u = vec2(mix(v.x, 1. - v.x, uFlip), v.y); vec3 c = texture(t, u).rgb; { vec2 e = 1. / uTam; vec3 v4 = max(max(texture(t, u + vec2(e.x, 0.)).rgb, texture(t, u - vec2(e.x, 0.)).rgb), max(texture(t, u + vec2(0., e.y)).rgb, texture(t, u - vec2(0., e.y)).rgb)); c = min(c, v4 * 1.25 + .004); } vec2 q = (v - .5) * vec2(uTam.x / uTam.y, 1.); c *= 1. - .30 * smoothstep(.35, 1.05, length(q)); c *= smoothstep(uPie.x, uPie.y, v.y); c = tono(c); c = mix(vec3(dot(c, vec3(.2126, .7152, .0722))), c, 1.06); c = pow(c, vec3(1. / 2.2)); c += (az(gl_FragCoord.xy + fract(uT) * 91.) - .5) * .016; o = vec4(c * uFundido, 1.); }`;

export class Escena {
  constructor(lienzo, m, def, gesto, carne, ao, bicho = false) {
    const r = this.r = new T.WebGLRenderer({ canvas: lienzo, antialias: false, alpha: false, powerPreference: 'high-performance', preserveDrawingBuffer: false }); r.autoClear = false; r.outputColorSpace = T.LinearSRGBColorSpace; r.setClearColor(0x000000, 1);
    this.m = m; this.carne = carne; this.cam = new T.PerspectiveCamera(20, 1, 10, 260); this.s = new T.Scene(); this.centro = new T.Vector3(0, -1.2, 3);
    const fondo = new T.Mesh(new T.PlaneGeometry(400, 300), new T.ShaderMaterial({ depthWrite: false, vertexShader: 'varying vec2 u; void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 u; void main(){vec2 q=(u-vec2(.53,.49))*vec2(4.,3.); float d=length(q); gl_FragColor=vec4(mix(vec3(.0155,.0165,.0195),vec3(.0022,.0022,.0028),smoothstep(0.,.85,d)),1.);}' })); fondo.position.z = -75; this.fondo = fondo; this.s.add(fondo);
    this.dif = new Difusion(); this.dif.tam(512); this.texturas = this.r.capabilities.maxTextureSize < 4096 || (navigator.deviceMemory || 8) < 4 ? 1024 : 2048; this.poner(m, def, gesto, carne, ao, bicho);
    this.sombras = new Sombras(1024); this.sombras2 = new Sombras(512, 1); this.uF = { t: { value: null }, uTam: { value: new T.Vector2() }, uT: uLuz.uT, uExpo: { value: 1.15 }, uFundido: { value: 1 }, uFlip: { value: 1 }, uPie: { value: new T.Vector2(-.03, .3) } };
    this.sf = new T.Scene(); const tri = new T.BufferGeometry(); tri.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)); const q = new T.Mesh(tri, new T.RawShaderMaterial({ glslVersion: T.GLSL3, uniforms: this.uF, depthTest: false, depthWrite: false, vertexShader: 'in vec3 position; out vec2 v; void main(){v=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: FINAL })); q.frustumCulled = false; this.sf.add(q); this.cf = new T.Camera();
    this.luz = { az: -.58, el: .40 }; this.escala = 1; this.muestras = 4; this.enc = { x: 0, y: -.6, d: 1.42, zoom: 1, sube: .3 }; this.fov = 20;
  }
  // Cambia de persona sin tocar la luz ni la cámara
  poner(m, def, gesto, carne, ao, bicho = false) {
    if (this.bicho) { this.s.remove(...this.suyo); this.bicho.dispose(); this.suyo = []; this.bicho = null; } for (const x of this.suyo || []) { this.s.remove(x); x.geometry.dispose(); for (const n of ['uIris', 'uBlanco']) for (const q of [x.material].flat()) q.uniforms[n]?.value.dispose(); for (const q of [x.material].flat()) q.dispose(); }
    this.m = m; this.carne = carne; this.cuerpo?.dispose(); this.cuerpo = null; this.fondo.visible = !bicho; this.ult = null;
    if (bicho) { this.bicho = new Bicho(this, m, def, gesto, carne); this.suyo = this.bicho.suyo; this.s.add(...this.suyo); return; }
    this.cuerpo = crearCuerpo(this.r, m, def, gesto, ao, this.dif, this.texturas); this.gestoZona = new Zonas(gesto, carne); this.ojos = { I: new Ojo(m, 'I'), D: new Ojo(m, 'D') }; this.pelo = new Pelo(m, def, gesto); this.suyo = [...this.cuerpo.partes.map(p => p.me), this.ojos.I.malla, this.ojos.D.malla, this.pelo.malla]; this.s.add(...this.suyo); if (this.que) this.material(this.que);
  }
  rehacer(...a) { this.dif.n = 0; this.dif.tam(this.nDif || 512); this.poner(...a); }
  // piel, porcelana o bronce: cambia la materia; los ojos siguen siendo ojos
  material(que) { if (this.bicho) return this.bicho.color(que); this.que = que; this.cuerpo.vestir(que); this.pelo.tinte(que); }
  ajusteSombra(taps, mapa) { uLuz.uSombraP.value.x = 1/mapa; uLuz.uSombraP.value.w = taps; }
  medir(w, h, dpr, escala = this.escala) { this.escala = escala; const W = Math.max(2, Math.round(w*dpr*escala)), H = Math.max(2, Math.round(h*dpr*escala)); if (this.W === W && this.H === H && this.rt?.samples === this.muestras) return; this.W = W; this.H = H; this.r.setSize(W, H, false); this.rt?.dispose(); this.rt = new T.WebGLRenderTarget(W, H, { type: T.HalfFloatType, samples: this.muestras, minFilter: T.LinearFilter, magFilter: T.LinearFilter, generateMipmaps: false }); this.uF.t.value = this.rt.texture; this.uF.uTam.value.set(W, H); this.cam.aspect = W/H; }
  // Encuadre: cabeza y cuello, tanto en vertical como en apaisado
  encuadrar() { const c = this.cam, a = c.aspect, t0 = Math.tan(this.fov*Math.PI/360), d = Math.max(15.6/t0, 10.6/(t0*a)) * this.enc.d, t = t0 * this.enc.zoom; c.fov = Math.atan(t)*360/Math.PI; const y = this.enc.y - (this.enc.sube || 0)*t*d; c.position.set(this.enc.x, y, 5 + d); c.lookAt(this.enc.x, y, 0); c.updateProjectionMatrix(); c.updateMatrixWorld(); uLuz.uCam.value.copy(c.position); if (this.bicho) { this.uF.uPie.value.set(-2, -1); return; } this.pelo.uPx.value = 2*t / this.H * 1.05; this.fondo.position.y = y; const v = h => .5 + (h - y) / (2*t*d); this.uF.uPie.value.set(v(-16.6), v(-9.6)); }   // el busto se pierde en lo negro antes de acabarse
  // e: estado ya resuelto (ver carne.construir) + pupila
  dibujar(e, t) {
    if (this.bicho) return this.#plastilina(e, t); this.uF.uExpo.value = 1.15;
    const P = this.carne.construir(e); this.encuadrar(); const a = e.abre ?? 0; this.cuerpo.uAbre.value = a; this.gestoZona.leer(this.cuerpo.u); this.cuerpo.actualizar(P); this.pelo.actualizar(P); for (const k of 'ID') this.ojos[k].actualizar(this.carne, e.ojos[k], e.pupila[k]);
    uLuz.uT.value = t/1000 % 100; ponLuz(this.luz.az, this.luz.el, this.centro); const r = this.r; this.fondo.visible = false; this.pelo.malla.visible = false; this.sombras.dibujar(r, this.s, this.centro); this.sombras2.dibujar(r, this.s, this.centro, uLuz.uRecorte.value); this.fondo.visible = this.pelo.malla.visible = true; this.dif.dibujar(r);
    r.setRenderTarget(this.rt); r.clear(); r.render(this.s, this.cam); r.setRenderTarget(null); r.render(this.sf, this.cf); return true;
  }
  // El bicho se anima toma a toma: entre una y otra no se dibuja nada, salvo que muevas la luz o la cámara. Devuelve si ha dibujado
  #plastilina(e, t) {
    const B = this.bicho, toca = B.toca(e, t), l = [this.luz.az, this.luz.el, this.enc.x, this.enc.y, this.enc.d, this.enc.sube, this.enc.zoom, this.W, this.H]; if (!toca && this.ult && l.every((v, i) => Math.abs(v - this.ult[i]) < 1e-3)) return false; this.ult = l; this.encuadrar(); if (toca) { B.posar(e, t); uLuz.uT.value = t/1000 % 100; }
    this.uF.uExpo.value = 1.0; ponLuz(this.luz.az, Math.max(.12, this.luz.el), this.centro); const r = this.r; this.sombras.dibujar(r, this.s, this.centro); B.mesa.visible = false; this.sombras2.dibujar(r, this.s, this.centro, uLuz.uRecorte.value); B.mesa.visible = true;
    r.setRenderTarget(this.rt); r.clear(); r.render(this.s, this.cam); r.setRenderTarget(null); r.render(this.sf, this.cf); return true;
  }
  // Rayo desde la cámara hasta un punto de la pantalla (la imagen es un espejo) y cuánto mide un píxel a un centímetro
  rayo(x, y) { const c = this.cam, d = new T.Vector3(1 - 2*x/innerWidth, 1 - 2*y/innerHeight, .5).unproject(c).sub(c.position).normalize(); return { o: c.position.toArray(), d: d.toArray(), px: 2*Math.tan(c.fov*Math.PI/360) / innerHeight }; }
}

// Qué arrugas tocan ahora y cuánta sangre hay en cada sitio. Se mide en la cara ya movida, no en los coeficientes
class Zonas {
  constructor(g, c) { this.g = g; this.c = c; this.R = this.#mide(c.def.base); this.a = new Float32Array(14); this.t = 0; }
  #mide(P) { const at = this.g.atado, L = (i, e) => at[i][3]*P[at[i][0]*3+e] + at[i][4]*P[at[i][1]*3+e] + at[i][5]*P[at[i][2]*3+e], y = (...l) => l.reduce((s, i) => s + L(i, 1), 0) / l.length, d = (a, b) => Math.hypot(L(a, 0)-L(b, 0), L(a, 1)-L(b, 1), L(a, 2)-L(b, 2)); return [y(336, 285), y(334, 293), y(107, 55), y(105, 63), d(107, 336) + d(55, 285), d(291, 0), d(61, 0), y(291), y(61), d(61, 291), d(358, 291), d(129, 61)]; }
  leer(u) {
    const M = this.#mide(this.c.def.pos), R = this.R, w = this.c.w, id = this.c.def.id, W = n => Math.max(0, w[id[n]]), s = (a, b, x) => { x = Math.min(1, Math.max(0, (x-a)/(b-a))); return x*x*(3-2*x); }, sub = i => s(.08, .85, M[i]-R[i]), baj = i => s(.05, .55, R[i]-M[i]), jun = s(.12, .85, R[4]-M[4]), t = performance.now(), dt = Math.min(200, t - this.t) / 1000; this.t = t;
    const son = [W('mouthSmile_L'), W('mouthSmile_R')], sq = [Math.max(W('eyeSquint_L')*.8, W('cheekSquint_L')), Math.max(W('eyeSquint_R')*.8, W('cheekSquint_R'))], ap = Math.max(W('mouthPress_L'), W('mouthPress_R'), W('mouthRollLower'), W('mouthRollUpper')), mor = W('mouthPucker'), tri = [W('mouthFrown_L'), W('mouthFrown_R')];
    const v = [sub(0), sub(1), Math.min(1, sq[0]*.75 + son[0]*.45), s(.15, .9, son[0])*.8, sub(2), sub(3), Math.min(1, sq[1]*.75 + son[1]*.45), s(.15, .9, son[1])*.8, Math.min(1, Math.max(jun, .6*(baj(0)+baj(2)))), Math.min(1, .35*(son[0]+son[1])*Math.max(sq[0], sq[1]) + W('noseSneer_L')*.6 + W('noseSneer_R')*.6 + .35*jun), s(.1, .7, tri[0]), s(.1, .7, tri[1]), Math.min(1, s(.2, .8, mor) + .45*ap), 0];
    u.uAi.value.set(v[0], v[1], v[2], v[3]); u.uAd.value.set(v[4], v[5], v[6], v[7]); u.uBi.value.set(v[8], v[9], v[10], v[12]); u.uBd.value.set(v[8], v[9], v[11], v[12]);
    // el rubor llega tarde y se va despacio, como la sangre; lo apretado blanquea al momento
    const so = (son[0]+son[1])/2, sa = u.uSangre.value, meta = .34*s(.15, .9, so); sa.x += (meta - sa.x) * (1 - Math.exp(-dt / (meta > sa.x ? .9 : 3.2))); sa.y += (.4*so - sa.y) * (1 - Math.exp(-dt / 1.2)); sa.z = .5*jun; u.uPrieto.value = s(.12, .75, ap);
  }
}
