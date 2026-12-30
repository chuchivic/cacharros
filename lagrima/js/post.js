// El acabado: la escena se dibuja en una textura con luz de sobra y aquí se le pone resplandor, desenfoque de lo que no está a la distancia
// de enfoque, onda de choque, estallido radial, colores separados, viñeta y grano.
import * as THREE from 'three';
const V = `varying vec2 v; void main(){ v = position.xy*.5 + .5; gl_Position = vec4(position.xy, 0., 1.); }`;
const BAJA = `uniform sampler2D a; uniform vec2 p; varying vec2 v; void main(){ vec3 c = texture2D(a, v).rgb*4.; c += texture2D(a, v + p*vec2(1.,1.)).rgb + texture2D(a, v + p*vec2(-1.,1.)).rgb + texture2D(a, v + p*vec2(1.,-1.)).rgb + texture2D(a, v - p).rgb; gl_FragColor = vec4(min(c/8., 30.), 1.); }`;
const SUBE = `uniform sampler2D a, b; uniform vec2 p; varying vec2 v; void main(){ vec3 c = texture2D(b, v).rgb*4.; c += (texture2D(b, v + vec2(p.x,0.)).rgb + texture2D(b, v - vec2(p.x,0.)).rgb + texture2D(b, v + vec2(0.,p.y)).rgb + texture2D(b, v - vec2(0.,p.y)).rgb)*2.; c += texture2D(b, v + p).rgb + texture2D(b, v - p).rgb + texture2D(b, v + vec2(p.x,-p.y)).rgb + texture2D(b, v + vec2(-p.x,p.y)).rgb; gl_FragColor = vec4(texture2D(a, v).rgb + c/16., 1.); }`;
const FIN = `uniform sampler2D a, d1, d2, d3, br, z; uniform vec2 cen, lej; uniform float foco, coc, ab, onda, fuerza, radial, vin, t, asp, exp0, gr; varying vec2 v;
float prof(vec2 q){ float d = texture2D(z, q).r; return lej.x*lej.y/(lej.y - d*(lej.y - lej.x)); }
vec3 mira(vec2 q, float n){ if (coc <= 0.) return texture2D(a, q).rgb; float w = prof(q), k = clamp(abs(w - foco)/max(w, .02)*coc, 0., 3.); vec3 c = texture2D(a, q).rgb; c = mix(c, texture2D(d1, q).rgb, clamp(k, 0., 1.)); c = mix(c, texture2D(d2, q).rgb, clamp(k - 1., 0., 1.)); return mix(c, texture2D(d3, q).rgb, clamp(k - 2., 0., 1.)); }
void main(){ vec2 q = v, r = (v - cen)*vec2(asp, 1.); float l = length(r), h = (l - onda)*9.; q -= (v - cen)/max(l, .02)*exp(-h*h)*fuerza*-h*.12;
  vec2 e = (q - .5)*ab*(.3 + dot(q - .5, q - .5)*3.); vec3 c;
  if (radial > .01) { c = vec3(0.); vec2 g = (q - cen)*radial*.22; for (int i = 0; i < 8; i++) { float k = float(i)/8.; c += vec3(texture2D(a, q - g*k + e).r, texture2D(a, q - g*k).g, texture2D(a, q - g*k - e).b); } c /= 8.; }
  else if (ab > .0005) c = vec3(mira(q + e, 0.).r, mira(q, 0.).g, mira(q - e, 0.).b); else c = mira(q, 0.);
  c = c*.93 + texture2D(br, q).rgb*.05; c += exp(-h*h*1.5)*fuerza*vec3(.35,.5,.8)*.5; vec2 u = (v - .5)*vec2(min(asp, 1.2), 1.); c *= 1. - vin*smoothstep(.15, .85, length(u)); c *= exp0;
  c = (c*(2.51*c + .03))/(c*(2.43*c + .59) + .14); c = clamp(c, 0., 1.); c = mix(c*12.92, 1.055*pow(c, vec3(1./2.4)) - .055, step(.0031308, c));
  c += (fract(sin(dot(gl_FragCoord.xy + t*61., vec2(12.9898,78.233)))*43758.5453) - .5)*gr; gl_FragColor = vec4(c, 1.); }`;
export class Post {
  constructor(r) { this.r = r; const u = o => Object.fromEntries(Object.entries(o).map(([k, value]) => [k, { value }])), m = (f, o) => new THREE.ShaderMaterial({ vertexShader: V, fragmentShader: f, uniforms: u(o), depthTest: false, depthWrite: false, toneMapped: false });
    this.baja = m(BAJA, { a: null, p: new THREE.Vector2 }); this.sube = m(SUBE, { a: null, b: null, p: new THREE.Vector2 }); this.fin = m(FIN, { a: null, d1: null, d2: null, d3: null, br: null, z: null, cen: new THREE.Vector2(.5, .5), lej: new THREE.Vector2(.02, 90), foco: 5, coc: 0, ab: 0, onda: 0, fuerza: 0, radial: 0, vin: .45, t: 0, asp: 1, exp0: 1, gr: .025 });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)); this.q = new THREE.Mesh(g, this.fin); this.q.frustumCulled = false; this.s = new THREE.Scene; this.s.add(this.q); this.c = new THREE.Camera; this.D = []; this.S = []; }
  mide(W, H, msaa) { for (const x of [this.rt, ...this.D, ...this.S]) x?.dispose(); const o = { type: THREE.HalfFloatType, depthBuffer: false }; this.rt = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: msaa }); this.rt.depthTexture = new THREE.DepthTexture(W, H, THREE.UnsignedIntType); this.D = []; this.S = [];
    for (let i = 1; i < 8 && Math.min(W, H) >> i > 4; i++) { this.D.push(new THREE.WebGLRenderTarget(W >> i, H >> i, o)); this.S.push(new THREE.WebGLRenderTarget(W >> i, H >> i, o)); } this.fin.uniforms.asp.value = W / H; }
  pasa(m, a) { this.q.material = m; this.r.setRenderTarget(a); this.r.render(this.s, this.c); }
  pinta(s, cam) { const r = this.r, D = this.D, S = this.S, n = D.length; r.setRenderTarget(this.rt); r.render(s, cam); const b = this.baja.uniforms, u = this.sube.uniforms, f = this.fin.uniforms; let a = this.rt; for (const d of D) { b.a.value = a.texture; b.p.value.set(1 / a.width, 1 / a.height); this.pasa(this.baja, d); a = d; }
    for (let i = n - 2; i >= 0; i--) { const x = i == n - 2 ? D[n - 1] : S[i + 1]; u.a.value = D[i].texture; u.b.value = x.texture; u.p.value.set(1 / x.width, 1 / x.height); this.pasa(this.sube, S[i]); }
    f.a.value = this.rt.texture; f.d1.value = D[0].texture; f.d2.value = D[1].texture; f.d3.value = D[2].texture; f.br.value = S[0].texture; f.z.value = this.rt.depthTexture; f.lej.value.set(cam.near, cam.far); this.pasa(this.fin, null); }
}
