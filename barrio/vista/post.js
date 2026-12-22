// Acabado de fotografía de maqueta: desenfoque selectivo, resplandor leve, viñeta y grano
import * as THREE from '../lib/three.module.min.js';
import { U } from './material.js';
const V = 'varying vec2 u; void main(){ u=position.xy*.5+.5; gl_Position=vec4(position.xy,0.,1.); }';
export class Post {
  constructor(r) {
    this.r = r; this.esc = new THREE.Scene(); this.cam = new THREE.Camera(); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)); this.q = new THREE.Mesh(g); this.q.frustumCulled = false; this.esc.add(this.q);
    const m = (f, un) => new THREE.ShaderMaterial({ vertexShader: V, fragmentShader: f, uniforms: un, depthTest: false, depthWrite: false });
    this.mB = m('varying vec2 u; uniform sampler2D a; uniform vec2 d; uniform float br; vec3 q(vec2 p){ vec3 c=texture2D(a,p).rgb; if(br>0.){ float l=max(c.r,max(c.g,c.b)); c*=smoothstep(.72,1.,l); } return c; } void main(){ vec3 c=q(u)*.227; c+=(q(u+d*1.385)+q(u-d*1.385))*.3162; c+=(q(u+d*3.231)+q(u-d*3.231))*.0703; gl_FragColor=vec4(c,1.); }', { a: { value: null }, d: { value: new THREE.Vector2() }, br: { value: 0 } });
    this.mF = m(`varying vec2 u; uniform sampler2D a,b,b2,n; uniform vec2 t; uniform float k,r,g,asp; void main(){ float y=abs(u.y-.5); float c=smoothstep(r,r+.34,y)*k; vec3 s=texture2D(a,u).rgb, m=texture2D(b,u).rgb, x=mix(s,m,c); vec3 l=texture2D(b2,u).rgb; x+=l*l*g*(1.-x*.6); vec2 v=(u-.5)*vec2(min(asp,1.6)*.8,1.); x*=1.-.34*smoothstep(.3,1.05,length(v)*1.25); x+=(texture2D(n,gl_FragCoord.xy/256.).b-.5)*.016; gl_FragColor=vec4(x,1.); }`, { a: { value: null }, b: { value: null }, b2: { value: null }, n: U.uRuido, t: { value: new THREE.Vector2() }, k: { value: 1 }, r: { value: .2 }, g: { value: .3 }, asp: { value: 1 } });
  }
  tam(w, h, m) { this.libera(); const o = { depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }; this.A = new THREE.WebGLRenderTarget(w, h, { samples: m, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }); const w2 = w >> 1, h2 = h >> 1, w4 = w >> 2, h4 = h >> 2; this.B1 = new THREE.WebGLRenderTarget(w2, h2, o); this.B2 = new THREE.WebGLRenderTarget(w2, h2, o); this.C1 = new THREE.WebGLRenderTarget(w4, h4, o); this.C2 = new THREE.WebGLRenderTarget(w4, h4, o); this.w = w; this.h = h; }
  libera() { for (const k of ['A', 'B1', 'B2', 'C1', 'C2']) this[k]?.dispose(); }
  pasa(m, t) { this.q.material = m; this.r.setRenderTarget(t); this.r.render(this.esc, this.cam); }
  desde(a, b, dx, dy, br = 0) { const u = this.mB.uniforms; u.a.value = a.texture; u.d.value.set(dx / a.width, dy / a.height); u.br.value = br; this.pasa(this.mB, b); }
  compon(zoom, noche) {
    const e = this.h / 1000; this.desde(this.A, this.B1, 1.5 * e, 0); this.desde(this.B1, this.B2, 0, 1.1 * e); this.desde(this.B2, this.B1, 1.9 * e, 0); this.desde(this.B1, this.B2, 0, 1.9 * e);
    this.desde(this.B2, this.C1, 1.6, 0, 1); this.desde(this.C1, this.C2, 0, 1.6); this.desde(this.C2, this.C1, 3 * e, 0); this.desde(this.C1, this.C2, 0, 3 * e);
    const u = this.mF.uniforms; u.a.value = this.A.texture; u.b.value = this.B2.texture; u.b2.value = this.C2.texture; u.k.value = Math.max(.3, Math.min(.62, .8 - zoom / 60)); u.r.value = .24 + Math.min(.1, zoom / 300); u.g.value = .22 + noche * .5; u.asp.value = this.w / this.h; this.pasa(this.mF, null);
  }
}
