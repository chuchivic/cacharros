// Herramientas comunes de los mundos: texturas horneadas en la GPU, materiales con oclusión propia, ojos y geometría.
import * as T from '../vendor/three/three.min.js';
export { T };

export const RUIDO = /* glsl */`
float h11(float p){ p=fract(p*.1031); p*=p+33.33; p*=p+p; return fract(p); }
float h21(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
vec2 h22(vec2 p){ vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973)); q+=dot(q,q.yzx+33.33); return fract((q.xx+q.yz)*q.zy); }
float rv(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y); }
// ruido que se repite cada "per" celdas, para texturas sin costura
float rp(vec2 p, vec2 per){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); vec2 a=mod(i,per),b=mod(i+1.,per); return mix(mix(h21(a),h21(vec2(b.x,a.y)),f.x),mix(h21(vec2(a.x,b.y)),h21(b),f.x),f.y); }
float fbmp(vec2 p, vec2 per){ float s=0.,a=.5; for(int i=0;i<5;i++){ s+=a*rp(p,per); p*=2.; per*=2.; a*=.5; } return s; }
`;

let _r, _cam, _malla;
export function prepararTaller(renderer) {
  _r = renderer; _cam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  _malla = new T.Mesh(new T.PlaneGeometry(2, 2));
}
// Hornea una función GLSL a textura con mipmaps. El cuerpo define: vec4 capa(vec2 uv) → color lineal + altura en alfa.
function pase(fs, w, h, srgb) {
  const rt = new T.WebGLRenderTarget(w, h, { colorSpace: srgb ? T.SRGBColorSpace : T.NoColorSpace, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter, magFilter: T.LinearFilter, wrapS: T.RepeatWrapping, wrapT: T.RepeatWrapping, depthBuffer: false, anisotropy: Math.min(8, _r.capabilities.getMaxAnisotropy()) });
  const m = new T.ShaderMaterial({ vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }', fragmentShader: 'precision highp float; varying vec2 vUv;' + RUIDO + fs, depthTest: false, depthWrite: false, toneMapped: false });
  _malla.material = m; const antes = _r.getRenderTarget(); _r.setRenderTarget(rt); _r.render(_malla, _cam); _r.setRenderTarget(antes); m.dispose();
  return rt.texture;
}
const cache = new Map();
export function hornear(id, w, h, glsl, fuerza = 1) {
  if (cache.has(id)) return cache.get(id);
  const map = pase(glsl + 'void main(){ gl_FragColor=vec4(capa(vUv).rgb,1.); }', w, h, true);
  const normalMap = fuerza ? pase(glsl + `void main(){ vec2 e=vec2(1./${w}.,1./${h}.); float a=capa(vUv).a; float x=capa(vUv+vec2(e.x,0.)).a-a, y=capa(vUv+vec2(0.,e.y)).a-a; vec3 n=normalize(vec3(-x*${fuerza.toFixed(3)}*${(w/512).toFixed(3)}*24.,-y*${fuerza.toFixed(3)}*${(h/512).toFixed(3)}*24.,1.)); gl_FragColor=vec4(n*.5+.5,1.); }`, w, h, false) : null;
  const t = { map, normalMap }; cache.set(id, t); return t;
}
// Repite una textura horneada u×v veces en un material concreto (se usa desde Pintor.mat como `rep`)
export const repetir = (tex, u, v) => ({ ...tex, rep: [u, v] });

// Material estándar con un remate propio del mundo: `glsl` define vec3 ambiente(vec3 p, vec3 n, vec3 c)
// donde se aplica oclusión de contacto, oscuridad con la profundidad, niebla, cáusticas…
export class Pintor {
  constructor(id, glsl, uniformes, fin = '') { this.id = id; this.fin = fin; this.glsl = glsl; this.u = uniformes; this.mats = []; }
  mat({ rep, ...op } = {}, extra = {}) {
    const uRep = { value: new T.Vector2(...(rep || [1, 1])) };
    const Clase = op.clearcoat || op.sheen ? T.MeshPhysicalMaterial : T.MeshStandardMaterial;
    const m = new Clase({ roughness: .8, metalness: 0, ...op });
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, this.u, extra.u || {}, { uRep });
      s.vertexShader = s.vertexShader
        .replace('#include <uv_vertex>', '#include <uv_vertex>\n#ifdef USE_MAP\nvMapUv*=uRep;\n#endif\n#ifdef USE_NORMALMAP\nvNormalMapUv*=uRep;\n#endif')
        .replace('#include <common>', '#include <common>\nuniform vec2 uRep; varying vec3 vPM; varying vec3 vPL;\n' + (extra.vPre || ''))
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvPL=position;\n' + (extra.v || ''))
        .replace('#include <project_vertex>', `vec4 _pm=vec4(transformed,1.);\n#ifdef USE_INSTANCING\n_pm=instanceMatrix*_pm;\n#endif\nvPM=(modelMatrix*_pm).xyz;\n#include <project_vertex>`);
      if (extra.vNormal) s.vertexShader = s.vertexShader.replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n' + extra.vNormal);
      s.fragmentShader = s.fragmentShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vPM; varying vec3 vPL;\n' + RUIDO + this.glsl + (extra.fPre || ''))
        .replace('#include <color_fragment>', '#include <color_fragment>\n' + (extra.color || ''))
        .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + (extra.normal || ''))
        .replace('#include <opaque_fragment>', `outgoingLight=ambiente(vPM,inverseTransformDirection(normal,viewMatrix),outgoingLight);\n${this.fin}\n${extra.fin || ''}\n#include <opaque_fragment>`);
    };
    m.customProgramCacheKey = () => this.id + (extra.id || '');
    this.mats.push(m); return m;
  }
  // Profundidad para sombras cuando el vértice se mueve en el shader
  sombra(extra) {
    const d = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking });
    d.onBeforeCompile = s => { Object.assign(s.uniforms, this.u, extra.u || {}); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + (extra.vPre || '')).replace('#include <begin_vertex>', '#include <begin_vertex>\n' + (extra.v || '')); };
    d.customProgramCacheKey = () => this.id + 'd' + (extra.id || ''); return d;
  }
}

export const V = (x, y, z) => new T.Vector3(x, y, z);
export function malla(geo, mat, { p, r, s, sombra = 3, padre } = {}) {
  const m = new T.Mesh(geo, mat); if (p) m.position.set(...p); if (r) m.rotation.set(...r); if (s) typeof s === 'number' ? m.scale.setScalar(s) : m.scale.set(...s);
  m.castShadow = !!(sombra & 1); m.receiveShadow = !!(sombra & 2); padre?.add(m); return m;
}
export const torno = (pts, n = 32) => new T.LatheGeometry(pts.map(p => new T.Vector2(...p)), n);
export const curva = (pts, n = 24) => new T.SplineCurve(pts.map(p => new T.Vector2(...p))).getPoints(n).map(p => [Math.max(0, p.x), p.y]);
export function caja(w, h, d, bisel = .04) {   // caja con cantos matados: sin ellos nada parece real
  const b = Math.min(bisel, w/2.01, h/2.01, d/2.01), s = new T.Shape(), x = w/2 - b, y = h/2 - b;
  s.moveTo(-x, -y); s.lineTo(x, -y); s.lineTo(x, y); s.lineTo(-x, y); s.closePath();
  const g = new T.ExtrudeGeometry(s, { depth: Math.max(.001, d - 2*b), bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelSegments: 2, curveSegments: 1 });
  g.translate(0, 0, -(d - 2*b)/2); return g;
}

// Marco invisible que solo da sombra: la luz de la habitación entra por el hueco y dibuja su borde dentro.
export function marcoSombra(W, H, z = .02) {
  const s = new T.Shape(); const g = 60; s.moveTo(-g, -g); s.lineTo(g, -g); s.lineTo(g, g); s.lineTo(-g, g); s.closePath();
  const a = new T.Path(); a.moveTo(-W/2, -H/2); a.lineTo(-W/2, H/2); a.lineTo(W/2, H/2); a.lineTo(W/2, -H/2); a.closePath(); s.holes.push(a);
  const m = new T.Mesh(new T.ShapeGeometry(s), new T.MeshBasicMaterial({ colorWrite: false, depthWrite: false, side: T.DoubleSide })); m.material.shadowSide = T.DoubleSide;
  m.position.z = z; m.castShadow = true; m.frustumCulled = false; return m;
}

export function luzSol(color, fuerza, de, a, { W, H, fondo, mapa = 1024, radio = 3, sesgo = -.0006 }) {
  const l = new T.DirectionalLight(color, fuerza); l.position.set(...de); l.target.position.set(...a); l.castShadow = true;
  l.shadow.mapSize.set(mapa, mapa); l.shadow.radius = radio; l.shadow.bias = sesgo; l.shadow.normalBias = .04;
  // caja de sombra ajustada a lo que se ve
  l.updateMatrixWorld(); l.target.updateMatrixWorld(); const c = l.shadow.camera; c.position.copy(l.position); c.lookAt(l.target.position); c.updateMatrixWorld();
  const inv = c.matrixWorld.clone().invert(), b = new T.Box3();
  for (const x of [-W/2, W/2]) for (const y of [-H/2, H/2]) for (const z of [2.5, -fondo]) b.expandByPoint(V(x, y, z).applyMatrix4(inv));
  c.left = b.min.x - .5; c.right = b.max.x + .5; c.bottom = b.min.y - .5; c.top = b.max.y + .5; c.near = Math.max(.1, -b.max.z - 8); c.far = -b.min.z + 2; c.updateProjectionMatrix();
  return l;
}

// Un ojo que sabe dónde estás. Gira de verdad, con los pequeños saltos (sacadas) de un ojo vivo, y parpadea.
const _m = new T.Matrix4(), _q = new T.Quaternion(), _a = new T.Vector3(), _b = new T.Vector3(), _up = V(0, 1, 0);
export class Ojo extends T.Group {
  constructor(radio, { blanco, iris, pupila, parpado, tamIris = .56, tamPupila = .3, tope = .75 }) {
    super(); this.radio = radio; this.tope = tope;
    this.globo = new T.Group(); this.add(this.globo);
    malla(new T.SphereGeometry(radio, 20, 14), blanco, { padre: this.globo, sombra: 2 });
    const casq = (ang, r, mat) => malla(new T.SphereGeometry(radio * r, 20, 6, 0, Math.PI*2, 0, ang).rotateX(Math.PI/2), mat, { padre: this.globo, sombra: 0 });
    if (iris) casq(tamIris, 1.015, iris);
    casq(tamPupila, 1.03, pupila);
    casq(.075, 1.045, Ojo.brillo).rotation.set(-.2, -.16, 0);
    if (parpado) { this.par = malla(new T.SphereGeometry(radio * 1.09, 20, 10, 0, Math.PI*2, 0, Math.PI/2), parpado, { padre: this, sombra: 0 }); this.par.rotation.x = -.75; }
    this.prox = 1 + Math.random() * 4; this.cierre = 0; this.reposo = -.75; this.meta = new T.Quaternion();
  }
  mirar(objetivo, dt, viveza = 14) {
    this.updateWorldMatrix(true, false);
    _a.setFromMatrixPosition(this.matrixWorld); _b.set(objetivo.x, objetivo.y, objetivo.z);
    this.worldToLocal(_b); const l = _b.length() || 1; _b.divideScalar(l);
    // no puede mirar más allá de su órbita
    const ang = Math.acos(Math.min(1, Math.max(-1, _b.z))), k = ang > this.tope ? this.tope / ang : 1;
    _q.setFromUnitVectors(_a.set(0, 0, 1), _b); this.meta.identity().slerp(_q, k);
    const d = this.globo.quaternion.angleTo(this.meta); if (d > .035 || this.salto) { this.salto = d > .006; this.globo.quaternion.slerp(this.meta, 1 - Math.exp(-dt * viveza)); }
    if (this.par) { this.prox -= dt; if (this.prox < 0) this.prox = 2 + Math.random() * 5; const c = this.prox < .16 ? Math.sin(this.prox / .16 * Math.PI) : 0; this.par.rotation.x = this.reposo + c * 1.35 + this.cierre; }
  }
}
Ojo.brillo = new T.MeshBasicMaterial({ color: 0xffffff, toneMapped: false });

// Suavizado crítico: llega sin rebotar y sin escalones aunque cambie el objetivo
export class Muelle {
  constructor(x = 0, w = 6) { this.x = x; this.v = 0; this.w = w; }
  a(meta, dt) { const w = this.w; dt = Math.min(dt, .05); const f = this.x - meta, e = Math.exp(-w*dt), j = (this.v + w*f) * dt; this.v = (this.v - w*j) * e; this.x = meta + (f + j) * e; return this.x; }
}
export const lim = (x, a, b) => Math.min(b, Math.max(a, x));
export const paso = (a, b, x) => { x = lim((x-a)/(b-a), 0, 1); return x*x*(3-2*x); };
export const mezcla = (a, b, k) => a + (b-a)*k;
export function azar(sem) { let s = sem >>> 0 || 1; return () => { s = Math.imul(s ^ s >>> 15, 0x2c1b3c6d); s = Math.imul(s ^ s >>> 12, 0x297a2d39); s ^= s >>> 15; s = (s + 0x9e3779b9) >>> 0; return (s >>> 0) / 4294967296; }; }

// Une en una sola malla las piezas rígidas de un grupo que comparten material: menos órdenes a la GPU, misma imagen.
export function fundir(grupo, mat) {
  const lotes = new Map();
  for (const m of [...grupo.children]) if (m.isMesh && m.material === mat && !m.userData.suelto) { const k = +m.castShadow; lotes.has(k) || lotes.set(k, []); lotes.get(k).push(m); }
  for (const [k, l] of lotes) { if (l.length < 2) continue; const gs = l.map(m => { m.updateMatrix(); const g = m.geometry.applyMatrix4(m.matrix); grupo.remove(m); if (m.matrix.determinant() < 0) for (const a of Object.values(g.attributes)) for (let i = 0; i < a.count; i += 3) for (let c = 0; c < a.itemSize; c++) { const x = a.array[(i+1)*a.itemSize + c]; a.array[(i+1)*a.itemSize + c] = a.array[(i+2)*a.itemSize + c]; a.array[(i+2)*a.itemSize + c] = x; } return g; }); malla(T.mergeGeometries(gs), mat, { padre: grupo, sombra: k ? 3 : 2 }); gs.forEach(g => g.dispose()); }
}

export function soltar(escena) {
  escena.traverse(o => { o.geometry?.dispose(); for (const m of [].concat(o.material || [])) m.dispose(); o.shadow?.dispose?.(); o.customDepthMaterial?.dispose(); if (o.isInstancedMesh) o.dispose(); });
}
// Mapa de entorno sencillo: una habitación con una ventana y una lámpara. Da reflejos creíbles a barnices y metales.
export function entorno(arriba, medio, abajo, ventana = 5) {
  const e = new T.Scene();
  const m = new T.ShaderMaterial({ side: T.BackSide, uniforms: { a: { value: new T.Color(arriba) }, b: { value: new T.Color(medio) }, c: { value: new T.Color(abajo) }, k: { value: ventana } },
    vertexShader: 'varying vec3 d; void main(){ d=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `varying vec3 d; uniform vec3 a,b,c; uniform float k; void main(){ vec3 n=normalize(d); vec3 col=mix(b,n.y>0.?a:c,smoothstep(0.,.9,abs(n.y)));
      vec2 w=vec2(atan(n.x,n.z)+.6,n.y-.35); float v=smoothstep(.36,.3,abs(w.x))*smoothstep(.34,.28,abs(w.y))*smoothstep(.012,.03,abs(w.x))*smoothstep(.012,.03,abs(w.y-.02)); gl_FragColor=vec4(col+k*v*vec3(1.,.96,.9),1.); }` });
  e.add(new T.Mesh(new T.SphereGeometry(10, 32, 16), m));
  const p = new T.PMREMGenerator(_r), t = p.fromScene(e, .02).texture; p.dispose(); m.dispose(); return t;
}
