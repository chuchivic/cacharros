// Luz del día, luces de la noche, tiempo atmosférico y mesa donde descansa la maqueta
import * as THREE from '../lib/three.module.min.js';
import { M, Geo } from './geo.js';
import { U } from './material.js';
import { azar } from '../sim/azar.js';
import { COL } from './terreno.js';

const PI = Math.PI, C3 = (r, g, b) => new THREE.Color().setRGB(r, g, b), lerp = (a, b, k) => a + (b - a) * k, sat = x => Math.max(0, Math.min(1, x)), suav = (a, b, x) => { const t = sat((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const ORTO = 7.55, OCASO = 20.35;
// Claves de color: hora → sol, cielo, rebote, mesa (lineales)
const K = [
  // h     sol(r,g,b)·int      hemi cielo·int         hemi suelo           mesa                exp   cielo reflejo
  [0,    [.5, .62, .95], .75,  [.155, .19, .29], 1.0,  [.09, .075, .10], [.024, .025, .036], 1.3, [.05, .075, .14]],
  [5.6,  [.5, .62, .95], .75,  [.155, .19, .29], 1.0,  [.09, .075, .10], [.024, .025, .036], 1.3, [.05, .075, .14]],
  [6.7,  [.42, .5, .8],   .1,  [.36, .35, .52], 1.4, [.2, .15, .16],  [.085, .074, .088], 1.2,  [.3, .28, .4]],
  [7.4,  [1, .45, .22],   2.2, [.6, .5, .6], 1.5,     [.36, .24, .2],  [.27, .19, .155],   1.28, [.9, .58, .46]],
  [8.1,  [1, .6, .33],    6.0, [.62, .58, .7], 1.45,  [.46, .32, .24], [.44, .315, .235],  1.24, [.95, .74, .58]],
  [9.6,  [1, .77, .53],   5.2, [.66, .69, .79], 1.7, [.52, .42, .33], [.55, .455, .35],  1.12, [.74, .78, .82]],
  [13.5, [1, .92, .78],   4.9, [.68, .74, .84], 1.8, [.54, .47, .38],  [.62, .55, .45],   1.05, [.68, .78, .88]],
  [17.4, [1, .81, .56],   5.1, [.68, .68, .76], 1.7,  [.54, .43, .33], [.58, .475, .36],   1.1, [.76, .75, .76]],
  [19.2, [1, .57, .28],   6.3, [.6, .53, .66], 1.45,  [.5, .32, .24], [.46, .30, .205],    1.24, [1, .68, .44]],
  [20.1, [1, .36, .15],   4.2, [.5, .4, .58], 1.45, [.38, .21, .19], [.27, .155, .14],   1.42, [.98, .48, .34]],
  [20.8, [.8, .3, .25],   .08, [.33, .3, .5], 1.4,  [.2, .14, .17], [.095, .074, .1],  1.22, [.42, .3, .42]],
  [21.9, [.5, .62, .95], .6,   [.175, .2, .32], 1.1,   [.1, .08, .11], [.03, .03, .045],  1.28, [.07, .1, .18]],
  [24,   [.5, .62, .95], .75,  [.155, .19, .29], 1.0,  [.09, .075, .10], [.024, .025, .036], 1.3, [.05, .075, .14]],
];
const mz = (a, b, k) => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];

export class Ambiente {
  constructor(B, H, V, escena, mats, renderer) {
    Object.assign(this, { B, H, V, escena, renderer }); const L = B.C.limites, C = B.C;
    this.sol = new THREE.DirectionalLight(0xffffff, 3); this.sol.castShadow = true; const s = this.sol.shadow; s.mapSize.set(2048, 2048); s.bias = -.0006; s.normalBias = .035; s.radius = 2; escena.add(this.sol, this.sol.target);
    this.hemi = new THREE.HemisphereLight(0xffffff, 0x888888, 1); escena.add(this.hemi); this.dir = new THREE.Vector3(0, 1, 0); this.noche = 0;
    // ── Mapa de oclusión y altura ──
    const W = 512, x0 = L.x0, z0 = L.z0, w = L.x1 - L.x0, d = L.z1 - L.z0, oc = new Float32Array(W * W); U.uRect.value.set(x0, z0, 1 / w, 1 / d);
    for (let j = 0; j < W; j++) for (let i = 0; i < W; i++) oc[j * W + i] = C.superficie(x0 + (i + .5) / W * w, z0 + (j + .5) / W * d) === 4 ? 1 : 0;
    for (const a of V.ocupa) { const i = Math.floor((a[0] - x0) / w * W), j = Math.floor((a[1] - z0) / d * W); for (let q = -2; q <= 2; q++) for (let r = -2; r <= 2; r++) { const k = (j + q) * W + i + r; if (k >= 0 && k < W * W && q * q + r * r < 6) oc[k] = Math.max(oc[k], .55); } }
    for (const a of C.arboles) { const i = Math.floor((a.x - x0) / w * W), j = Math.floor((a.z - z0) / d * W); for (let q = -2; q <= 2; q++) for (let r = -2; r <= 2; r++) { const k = (j + q) * W + i + r; if (k >= 0 && k < W * W && q * q + r * r < 6) oc[k] = Math.max(oc[k], .45); } }
    const des = (src, R) => { const t = new Float32Array(W * W), o = new Float32Array(W * W); for (let j = 0; j < W; j++) { let a = 0; for (let i = -R; i < W; i++) { if (i + R < W) a += src[j * W + i + R]; if (i - R - 1 >= 0) a -= src[j * W + i - R - 1]; if (i >= 0) t[j * W + i] = a / (2 * R + 1); } } for (let i = 0; i < W; i++) { let a = 0; for (let j = -R; j < W; j++) { if (j + R < W) a += t[(j + R) * W + i]; if (j - R - 1 >= 0) a -= t[(j - R - 1) * W + i]; if (j >= 0) o[j * W + i] = a / (2 * R + 1); } } return o; };
    const a = des(des(oc, 2), 2), b = des(des(oc, 7), 7), px = new Uint8Array(W * W * 4); let y0 = 1e9, y1 = -1e9; const hs = new Float32Array(W * W); for (let j = 0; j < W; j++) for (let i = 0; i < W; i++) { const y = H(x0 + (i + .5) / W * w, z0 + (j + .5) / W * d); hs[j * W + i] = y; y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    for (let i = 0; i < W * W; i++) { px[i * 4] = 255 * sat(1 - .62 * a[i] - .52 * b[i]); px[i * 4 + 1] = 255 * (hs[i] - y0) / (y1 - y0); px[i * 4 + 3] = 255; }
    const t = new THREE.DataTexture(px, W, W); t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; U.uMapa.value = t; U.uAltos.value.set(y0, y1 - y0);
    // ── Mapa de luces nocturnas, pintado en planta ──
    const hf = renderer.extensions.has('EXT_color_buffer_half_float') || renderer.extensions.has('EXT_color_buffer_float'); this.rtL = new THREE.WebGLRenderTarget(768, 768, { type: hf ? THREE.HalfFloatType : THREE.UnsignedByteType, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }); U.uLuces.value = this.rtL.texture;
    const N = this.maxF = V.focos.length + 90, q = new THREE.InstancedBufferGeometry(); q.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); q.setIndex([0, 1, 2, 0, 2, 3]); this.fA = new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 4); this.fB = new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 4); q.setAttribute('a', this.fA); q.setAttribute('b', this.fB); this.geoF = q;
    this.escL = new THREE.Scene(); this.camL = new THREE.Camera(); const mf = new THREE.ShaderMaterial({ blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, depthTest: false, depthWrite: false, side: THREE.DoubleSide, uniforms: { r: U.uRect }, vertexShader: 'attribute vec4 a,b; uniform vec4 r; varying vec2 q; varying vec4 c; void main(){ q=position.xy; c=b; vec2 p=q*a.z; if(b.w>.5){ float s=sin(a.w), k=cos(a.w); vec2 l=vec2(q.x*a.z*.62, (q.y*.5+.5)*a.z*1.5+.4); p=vec2(k*l.x+s*l.y, -s*l.x+k*l.y); } vec2 u=(a.xy+p-r.xy)*r.zw; gl_Position=vec4(u*2.-1.,0.,1.); }', fragmentShader: 'varying vec2 q; varying vec4 c; void main(){ float i; if(c.w>.5){ float f=q.y*.5+.5; float w=.16+.8*f; i=exp(-q.x*q.x/(w*w)*3.)*smoothstep(0.,.06,f)*pow(1.-f,1.4)*smoothstep(1.,.75,abs(q.x)); } else { float d=dot(q,q); i=max(0.,1.-d); i=i*i*(.35+.65*i); } gl_FragColor=vec4(c.rgb*i,1.); }' }); this.mF = new THREE.Mesh(q, mf); this.mF.frustumCulled = false; this.escL.add(this.mF);
    // ── Luz de cada cuarto ──
    const n = C.unidades.length * 2; this.ns = n; this.salaO = new Float32Array(n * 3); this.salaA = new Float32Array(n * 3); this.salaD = new Uint8Array(n * 4); this.tS = new THREE.DataTexture(this.salaD, n, 1); this.tS.magFilter = this.tS.minFilter = THREE.NearestFilter; U.uSalas.value = this.tS; this.gentePor = new Uint8Array(n);
    this.mesa(H.marco); this.lluvia(); this.humo(V); this.aves(V, mats); this.verbena(C, H, V, mats);
  }
  // Superficie de trabajo bajo la maqueta
  mesa(m) {
    this.uM = { c: { value: C3(1, 1, 1) }, r: { value: new THREE.Vector4(m.x0 - .3, m.z0 - .3, m.x1 + .3, m.z1 + .3) }, s: { value: new THREE.Vector3() }, n: U.uRuido, e: U.uExpo, k: { value: 1 } };
    const mt = new THREE.ShaderMaterial({ uniforms: this.uM, vertexShader: 'varying vec2 p; void main(){ p=position.xz; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }', fragmentShader: `varying vec2 p; uniform vec3 c,s; uniform vec4 r; uniform sampler2D n; uniform float e,k; 
      float caja(vec2 q, float b){ vec2 a=smoothstep(r.xy-b,r.xy+b,q), d=1.-smoothstep(r.zw-b,r.zw+b,q); return a.x*a.y*d.x*d.y; }
      void main(){ vec3 a=c; float f=texture2D(n,p*vec2(.006,.05)).a-.5, g=texture2D(n,p*.09).r-.5; float tabla=abs(fract(p.y/21.)-.5); a*=1.+f*.10+g*.05; a*=1.-.22*(1.-smoothstep(.0,.004,.5-tabla)); float so=caja(p-s.xy*3.4, 5.)*.55*s.z+caja(p,2.2)*.4; a*=1.-min(.8,so); 
      vec2 ce=(r.xy+r.zw)*.5; float d=length((p-ce)/90.); a*=mix(1.12,.62,smoothstep(.4,2.6,d)); a*=e; gl_FragColor=vec4(mix(12.92*a,1.055*pow(max(a,vec3(0.)),vec3(1./2.4))-.055,step(.0031308,a)),1.); }` });
    const g = new THREE.BufferGeometry(), y = m.yb, R = 900; g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-R, y, R, R, y, R, R, y, -R, -R, y, -R]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); const o = new THREE.Mesh(g, mt); o.frustumCulled = false; this.escena.add(o);
  }
  lluvia() {
    const n = 2600, p = new Float32Array(n * 6), r = azar('gotas'); for (let i = 0; i < n; i++) { const a = [r(), r(), r()]; for (let k = 0; k < 2; k++) { p[i * 6 + k * 3] = a[0]; p[i * 6 + k * 3 + 1] = a[1]; p[i * 6 + k * 3 + 2] = a[2] + k * 2; } }
    this.uR = { c: { value: new THREE.Vector3() }, t: { value: new THREE.Vector4(60, 20, 60, 0) }, T: U.uT, a: { value: 0 }, col: { value: C3(1, 1, 1) }, l: { value: .8 }, z: { value: 1 } };
    const comun = 'uniform vec3 c; uniform vec4 t; uniform float T,l,z; vec3 pon(vec3 q, float v, float vi){ vec3 b=q*t.xyz; b.y=mod(b.y-T*v*(1.+.3*fract(q.x*37.)),t.y); b.x+=(t.y-b.y)*vi; vec3 o=c-t.xyz*.5; o.y=c.y-1.; b.x=mod(b.x-o.x,t.x)+o.x; b.z=mod(b.z-o.z,t.z)+o.z; b.y+=o.y; return b; }';
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); this.gotas = new THREE.LineSegments(g, new THREE.ShaderMaterial({ uniforms: this.uR, transparent: true, depthWrite: false, vertexShader: comun + 'varying float k; void main(){ vec3 q=position; k=q.z>=2.?1.:0.; q.z-=k*2.; vec3 p=pon(q,26.,.12); p+=vec3(-.12,1.,0.)*l*k; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }', fragmentShader: 'uniform vec3 col; uniform float a; varying float k; void main(){ gl_FragColor=vec4(col,a*(1.-k*.75)); }' })); this.gotas.frustumCulled = false; this.gotas.renderOrder = 5; this.escena.add(this.gotas);
    const m = 3600, s = new Float32Array(m * 3); for (let i = 0; i < m * 3; i++) s[i] = r(); const g2 = new THREE.BufferGeometry(); g2.setAttribute('position', new THREE.BufferAttribute(s, 3)); this.uN = { ...this.uR, a: { value: 0 } };
    this.copos = new THREE.Points(g2, new THREE.ShaderMaterial({ uniforms: this.uN, transparent: true, depthWrite: false, vertexShader: comun + 'void main(){ vec3 p=pon(position,2.6,.25); p.x+=sin(T*1.1+position.y*40.)*.35; p.z+=cos(T*.9+position.x*50.)*.3; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); gl_PointSize=max(1.6,z*(.05+.05*fract(position.z*91.))); }', fragmentShader: 'uniform vec3 col; uniform float a; void main(){ float d=length(gl_PointCoord-.5); gl_FragColor=vec4(col,a*smoothstep(.5,.25,d)); }' })); this.copos.frustumCulled = false; this.copos.renderOrder = 5; this.escena.add(this.copos);
  }
  humo(V) {
    const n = V.chimeneas.length * 7, p = new Float32Array(n * 3), k = this.hK = new Float32Array(n), f = new Float32Array(n), r = azar('humo'); V.chimeneas.forEach((c, i) => { for (let q = 0; q < 7; q++) { const j = i * 7 + q; p.set([c.x, c.y, c.z], j * 3); f[j] = q / 7 + r() * .05; } });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('f', new THREE.BufferAttribute(f, 1)); this.hA = new THREE.BufferAttribute(k, 1); g.setAttribute('k', this.hA); this.uH = { T: U.uT, z: this.uR.z, col: { value: C3(1, 1, 1) } };
    this.humos = new THREE.Points(g, new THREE.ShaderMaterial({ uniforms: this.uH, transparent: true, depthWrite: false, vertexShader: 'attribute float f,k; uniform float T,z; varying float a; void main(){ float s=fract(f+T*.13); vec3 p=position; p.y+=s*1.7; p.x+=s*s*1.1+sin(T*.8+f*20.+position.x)*.1*s; p.z+=s*.35; a=k*smoothstep(0.,.12,s)*(1.-s)*.42; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); gl_PointSize=k<.01?0.:z*(.13+s*.55); }', fragmentShader: 'uniform vec3 col; varying float a; void main(){ float d=length(gl_PointCoord-.5); gl_FragColor=vec4(col,a*smoothstep(.5,.05,d)); }' })); this.humos.frustumCulled = false; this.humos.renderOrder = 4; this.escena.add(this.humos);
  }
  aves(V, mats) { const g = new Geo(); g.pinta([.17, .16, .19], M.LISO); for (const s of [-1, 1]) { const a = [0, 0, .06], b = [s * .24, .05, -.05], c = [0, 0, -.06]; g.tri(a, b, c); g.tri(c, b, a); } const geo = g.geometria(); this.nAves = 26; geo.setAttribute('iCol', new THREE.InstancedBufferAttribute(new Float32Array(this.nAves * 4).fill(1), 4)); this.ave = new THREE.InstancedMesh(geo, mats.OBJETO, this.nAves); this.ave.frustumCulled = false; this.escena.add(this.ave);
    const c = V.ciguena, n = new Geo(); n.bid = c.b; n.techo = 1; n.pinta([.5, .4, .28], M.MADERA); n.torno(c.x, c.y - .1, c.z, [[.12, 0], [.36, .12], [.38, .2], [.2, .15], [0, .14]], 10); n.pinta([.95, .94, .9], M.LISO); n.esfera(c.x, c.y + .33, c.z, .12, 8, .9); n.pinta([.13, .12, .13], M.LISO); n.cajaC(c.x - .12, c.y + .33, c.z, .1, .06, .13); n.pinta([.95, .94, .9], M.LISO); n.cil(c.x + .08, c.y + .38, c.z, .035, .028, .2, 6); n.esfera(c.x + .09, c.y + .6, c.z, .045, 6); n.pinta([.8, .3, .18], M.LISO); n.cajaC(c.x + .2, c.y + .585, c.z, .2, .022, .022); n.cajaC(c.x, c.y + .12, c.z + .03, .015, .2, .015); this.nido = new THREE.Mesh(n.geometria(), mats.ESTATICO); this.nido.castShadow = true; this.nido.customDepthMaterial = mats.ESTATICO.prof; this.escena.add(this.nido); }
  // Guirnaldas de la fiesta
  verbena(C, H, V, mats) {
    const P = C.zonas.plaza, t = C.templete, y0 = C.altura(t.x, t.z) + .12, g = new Geo(), bom = [], r = azar('verbena'), post = []; for (const [x, z] of [[P.x0 + .5, P.z0 + 3.1], [P.x0 + .5, P.z1 - .4], [t.x - 1.6, P.z1 - .3], [t.x + 1.6, P.z1 - .3], [P.x1 - .5, P.z1 - .4], [P.x1 - .5, P.z0 + 3.1], [t.x + 2.2, P.z0 + .3], [t.x - 2.2, P.z0 + .3]]) post.push([x, z]);
    const CO = [[.85, .3, .22], [.95, .75, .35], [.35, .5, .42], [.9, .86, .74], [.34, .42, .55]];
    for (const [x, z] of post) { const y = C.altura(x, z) + .12, cima = 2.55; g.pinta([.5, .36, .25], M.MADERA); g.cil(x, y, z, .035, .028, cima, 6); const n = 18, b = [t.x, y0 + 2.75, t.z], a = [x, y + cima, z]; let ant = a; for (let i = 1; i <= n; i++) { const k = i / n, q = [lerp(a[0], b[0], k), lerp(a[1], b[1], k) - Math.sin(k * PI) * .5, lerp(a[2], b[2], k)]; g.pinta([.25, .22, .2], M.LISO); g.quad([ant[0], ant[1] - .008, ant[2]], [q[0], q[1] - .008, q[2]], [q[0], q[1] + .008, q[2]], [ant[0], ant[1] + .008, ant[2]]); g.quad([q[0], q[1] - .008, q[2]], [ant[0], ant[1] - .008, ant[2]], [ant[0], ant[1] + .008, ant[2]], [q[0], q[1] + .008, q[2]]); if (i < n) { if (i % 2) bom.push([q[0], q[1] - .05, q[2], CO[(i >> 1) % 5]]); else { g.pinta(CO[i % 5], M.LISO); const dx = (b[0] - a[0]) / n * .32, dz = (b[2] - a[2]) / n * .32; const A = [q[0] - dx, q[1], q[2] - dz], D = [q[0] + dx, q[1], q[2] + dz], E = [q[0], q[1] - .2, q[2]]; g.tri(A, E, D); g.tri(D, E, A); } } ant = q; } }
    this.fiesta = new THREE.Group(); const m = new THREE.Mesh(g.geometria(), mats.ESTATICO); m.castShadow = true; m.customDepthMaterial = mats.ESTATICO.prof; this.fiesta.add(m); const e = new Geo(); e.pinta([1, 1, 1], M.LUZ); e.esfera(0, 0, 0, .045, 6); const eg = e.geometria(), ic = new Float32Array(bom.length * 4); bom.forEach((b, i) => { const c = [lerp(b[3][0], 1, .35), lerp(b[3][1], .7, .35), lerp(b[3][2], .35, .35)]; ic.set([c[0], c[1], c[2], 1], i * 4); }); eg.setAttribute('iCol', this.bomA = new THREE.InstancedBufferAttribute(ic, 4)); const I = new THREE.InstancedMesh(eg, mats.OBJETO, bom.length), mm = new THREE.Matrix4(); bom.forEach((b, i) => I.setMatrixAt(i, mm.makeTranslation(b[0], b[1], b[2]))); I.frustumCulled = false; this.fiesta.add(I); this.nBom = bom.length; this.fiesta.visible = false; this.escena.add(this.fiesta); this.postes = post;
  }

  // ── Por fotograma ──
  hora(h) {
    let i = 0; while (i < K.length - 2 && K[i + 1][0] <= h) i++; const a = K[i], b = K[i + 1], k = suav(a[0], b[0], h); const B = this.B;
    const sol = mz(a[1], b[1], k); let is = lerp(a[2], b[2], k); let hc = mz(a[3], b[3], k), ih = lerp(a[4], b[4], k), hs = mz(a[5], b[5], k), me = mz(a[6], b[6], k), ex = lerp(a[7], b[7], k), ci = mz(a[8], b[8], k);
    const dia = suav(6.6, 8.4, h) * (1 - suav(19.8, 21.2, h)), nub = B.nubes, nv = Math.max(B.nieve * .7, B.nevando); this.noche = 1 - suav(6.9, 7.9, h) * (1 - suav(19.9, 20.8, h));
    // con nubes: menos sol, más cielo gris
    is *= 1 - .93 * nub; const gr = hc[0] * .3 + hc[1] * .5 + hc[2] * .2; hc = mz(hc, [gr * .92, gr * .98, gr * 1.08], nub * .8); ih *= 1 + nub * .32 * dia; const gm = (me[0] + me[1] + me[2]) / 3; me = mz(me, [gm * .8, gm * .84, gm * .9], nub * .75); ci = mz(ci, [gr * 1.05, gr * 1.1, gr * 1.18], nub * .85); hs = mz(hs, [hs[1] * 1.6, hs[1] * 1.7, hs[1] * 1.9], B.nieve * .6);
    if (!B.luz && this.noche > .5) ex *= 1.12;
    this.oscuro = Math.max(this.noche, nub * .5 * dia); const lu = Math.max(is, .001), esSol = h > 6.9 && h < 20.95; const t = (h - ORTO) / (OCASO - ORTO); let el = .235 + Math.sin(PI * sat(t)) * .7 - .1 * (sat(-t * 9) + sat((t - 1) * 9)), az = lerp(.12, 2.4, t); if (!esSol) { el = .95; az = 2.15; } this.dir.set(Math.cos(az) * Math.cos(el), Math.sin(el), Math.sin(az) * Math.cos(el)); this.dir.normalize();
    this.sol.color.setRGB(...sol); this.sol.intensity = lu; this.hemi.color.setRGB(...hc); this.hemi.groundColor.setRGB(...hs); this.hemi.intensity = ih * 1.55; this.uM.c.value.setRGB(...me); const L = 1 / Math.max(.18, this.dir.y); this.uM.s.value.set(-this.dir.x * Math.min(2.2, L), -this.dir.z * Math.min(2.2, L), sat(is / 2)); U.uExpo.value = ex; U.uCielo.value.set(...ci); U.uSol.value.copy(this.dir); U.uSolCol.value.set(sol[0] * is * .32, sol[1] * is * .32, sol[2] * is * .32);
    U.uNubes.value = .5 * (1 - nub) * dia; U.uNoche.value = this.noche; U.uNieve.value = B.nieve; U.uMojado.value = B.mojado; U.uLluvia.value = B.lluvia; this.dia = dia;
    this.farol = lerp(this.farol ?? 0, B.luz && (this.noche > .45 || nub > .9 && dia < .7) ? 1 : 0, .12); U.uFarol.value = this.farol;
    this.uR.col.value.setRGB(lerp(.55, .88, dia), lerp(.62, .92, dia), lerp(.75, .97, dia)); this.uR.a.value = B.lluvia * lerp(.3, .42, dia); this.uN.a.value = Math.min(1, B.nevando * 1.2) * .92; this.gotas.visible = B.lluvia > .02; this.copos.visible = B.nevando > .02; const hg = lerp(.24, .86, dia); this.uH.col.value.setRGB(hg, hg * .98, hg * .97);
  }
  salas(dt) {
    const B = this.B, C = B.C, O = this.salaO, A = this.salaA, osc = Math.max(this.noche, B.nubes * .6), t = U.uT.value; this.cont = (this.cont || 0) + 1;
    if (this.cont % 4 === 1) { O.fill(0); this.gentePor.fill(0); const pon = (i, c, k) => { i *= 3; O[i] = Math.max(O[i], c[0] * k); O[i + 1] = Math.max(O[i + 1], c[1] * k); O[i + 2] = Math.max(O[i + 2], c[2] * k); };
      for (const p of B.gente) { if (p.b < 0 || p.u < 0) continue; const u = C.unidades[p.u]; let r = 0; const s = p.est === 'quieto' ? p.sitio : null; if (u.clase === 'aulas') r = s?.aula !== undefined ? s.aula % 2 : 0; else if (u.clase === 'vivienda' || u.clase === 'convento') r = s ? s.cuarto || 0 : u.doble && p.f === 1 ? 1 : 0; const i = p.u * 2 + r; this.gentePor[i]++; if (p.dormido) continue; const a = p.act?.tipo;
        if (!B.luz) { if (osc > .3) pon(i, [.95, .42, .1], .26 + .06 * Math.sin(t * 9 + i) + .04 * Math.sin(t * 23 + i * 2)); continue; }
        const dia = .25 + .75 * osc; if (u.clase === 'oficina' || u.clase === 'aulas' || u.clase === 'consulta' || u.clase === 'biblioteca') pon(i, [.92, .78, .5], .58 * dia); else if (u.clase === 'tienda') pon(i, [1, .7, .38], .72 * dia); else if (u.clase === 'bar') pon(i, [1, .54, .2], .8 * dia); else if (u.clase === 'basilica') pon(i, [1, .66, .3], .6 * dia); else if (u.clase === 'teatro') pon(i, [1, .55, .28], .55 * dia); else if (a === 'tele') { const f = .5 + .3 * Math.sin(t * 5.3 + i) * Math.sin(t * 2.1 + i * 3); pon(i, [.45, .6, .95], .34 * f * osc); pon(i, [1, .62, .32], .2 * osc); } else { const v = .86 + .14 * Math.sin(i * 7.3); pon(i, [1, .58 + .06 * Math.sin(i * 3.1), .22 + .08 * Math.sin(i * 5.7)], .7 * v * (a === 'leer' ? .75 : 1) * (.12 + .88 * osc)); } } }
    const k = 1 - Math.exp(-dt * 9), D = this.salaD; for (let i = 0; i < this.ns; i++) for (let q = 0; q < 3; q++) { const j = i * 3 + q; A[j] += (O[j] - A[j]) * k; D[i * 4 + q] = Math.min(255, A[j] * 127.5 * 1.1); } this.tS.needsUpdate = true;
  }
  luces(vivos) {
    const a = this.fA.array, b = this.fB.array, V = this.V, S = this.salaA; let n = 0; const mete = (x, z, r, w, c, k, tipo) => { if (n >= this.maxF) return; const o = n++ * 4; a[o] = x; a[o + 1] = z; a[o + 2] = r; a[o + 3] = w; b[o] = c[0] * k; b[o + 1] = c[1] * k; b[o + 2] = c[2] * k; b[o + 3] = tipo; };
    const N = this.noche, act = N > .02 || this.oscuro > .35;
    if (act) { for (const f of V.focos) { if (f.farol) { if (this.farol > .02) mete(f.x, f.z, f.r, 0, [1, .56, .2], 1.05 * f.k * this.farol * Math.max(N, .4), 0); } else { const i = f.sala * 3, l = S[i] + S[i + 1] + S[i + 2]; if (l > .02) mete(f.x, f.z, f.r, 0, [S[i], S[i + 1], S[i + 2]], 1.25 * f.k * Math.max(N, .25), 0); } }
      for (const h of vivos.haces) if (h[3] === 0) mete(h[0] + Math.sin(h[2]) * .6, h[1] + Math.cos(h[2]) * .6, 2.9, h[2], [1, .86, .6], 1.35 * Math.max(N, .3), 1); else { mete(h[0], h[1], 1.9, 0, [1, .68, .34], .55 * N, 0); if (h[3] === 1) mete(h[0] + Math.sin(h[2]) * .8, h[1] + Math.cos(h[2]) * .8, 3.4, h[2], [1, .84, .55], 1.3 * N, 1); }
    }
    if (this.fiesta.visible && this.B.luz) { const t = U.uT.value, c = this.B.C.templete; mete(c.x, c.z, 7.5, 0, [1, .55, .22], .5 * Math.max(.15, N), 0); this.postes.forEach((p, i) => { const f = .55 + .45 * Math.sin(t * 2.2 + i * 1.7); mete(lerp(p[0], c.x, .45), lerp(p[1], c.z, .45), 2.4, 0, [[1, .3, .2], [1, .7, .25], [.3, .85, .55], [.45, .55, 1]][i % 4], .42 * f * N, 0); }); }
    if (n || !this.vacio) { this.geoF.instanceCount = n; this.fA.needsUpdate = this.fB.needsUpdate = true; const r = this.renderer, p = r.getRenderTarget(); r.setRenderTarget(this.rtL); r.setClearColor(0, 1); r.clear(); if (n) r.render(this.escL, this.camL); r.setRenderTarget(p); this.vacio = !n; }
  }
  menudo(dt) {
    const B = this.B, V = this.V, t = U.uT.value; if (this.cont % 30 === 0) { const co = new Set(); for (const p of B.gente) if (p.b >= 0 && p.est === 'quieto' && !p.dormido && (p.act?.tipo === 'cocinar' || p.oficio === 'cocina' && p.act?.tipo === 'trabajo' || B.nieve > .2 && p.u === p.casa)) co.add(p.b); this.coc = co; }
    if (this.coc) V.chimeneas.forEach((c, i) => { for (let q = 0; q < 7; q++) { const j = i * 7 + q; this.hK[j] = lerp(this.hK[j], this.coc.has(c.b) ? 1 : 0, Math.min(1, dt * .8)); } }); this.hA.needsUpdate = true;
    const F = B.sucesos.some(e => e.tipo === 'fiesta' && e.activo); this.fiesta.visible = F; if (F) { for (let i = 0; i < this.nBom; i++) this.bomA.array[i * 4 + 3] = B.luz ? (.25 + .75 * this.noche) * (.7 + .3 * Math.sin(t * 3 + i * 1.9)) : 0; this.bomA.needsUpdate = true; }
    // vencejos: adorno, no simulación
    const hay = B.lluvia < .1 && B.nevando < .1 && this.dia > .35; this.ave.visible = hay; if (hay) { const c = V.cupula, m = this.ave.instanceMatrix.array; for (let i = 0; i < this.nAves; i++) { const w = .42 + (i % 5) * .05, f = t * w + i * .55 + Math.sin(t * .13 + i) * 1.2, R = 5 + (i % 7) * 1.5 + 2.5 * Math.sin(t * .21 + i * 1.7), x = c.x + Math.cos(f) * R * 1.5, z = c.z + Math.sin(f) * R, y = c.y + 1.2 + 1.6 * Math.sin(t * .35 + i * 2.1), an = Math.atan2(-Math.sin(f) * 1.5, Math.cos(f)), al = Math.sin(f * 2) * .3 + .4, s = 1, fl = 1 + Math.sin(t * 17 + i * 3) * .9 * (Math.sin(t * .8 + i) > 0 ? 1 : .1); const co = Math.cos(an), si = Math.sin(an), o = i * 16; m[o] = co * s; m[o + 1] = al * .4; m[o + 2] = -si * s; m[o + 4] = 0; m[o + 5] = fl; m[o + 6] = 0; m[o + 8] = si; m[o + 9] = 0; m[o + 10] = co; m[o + 12] = x; m[o + 13] = y; m[o + 14] = z; m[o + 15] = 1; } this.ave.instanceMatrix.needsUpdate = true; }
  }
  // Ajusta la sombra a lo que se ve
  sombra(cam, foco, medioX, medioY) {
    const d = this.dir, L = this.B.C.limites, up = Math.abs(d.y) > .98 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0), X = this._x ??= new THREE.Vector3(), Y = this._y ??= new THREE.Vector3(), P = this._p ??= new THREE.Vector3(), D = this._d ??= new THREE.Vector3(); X.crossVectors(up, d).normalize(); Y.crossVectors(d, X); cam.getWorldDirection(D);
    let a0 = 1e9, a1 = -1e9, b0 = 1e9, b1 = -1e9; for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const y of [-1, 9]) { P.set(sx, sy, -1).unproject(cam); const t = (y - P.y) / D.y; P.addScaledVector(D, t); P.x = Math.max(L.x0 - 1, Math.min(L.x1 + 1, P.x)); P.z = Math.max(L.z0 - 1, Math.min(L.z1 + 1, P.z)); const u = P.dot(X), v = P.dot(Y); a0 = Math.min(a0, u); a1 = Math.max(a1, u); b0 = Math.min(b0, v); b1 = Math.max(b1, v); }
    let w = Math.max(a1 - a0, b1 - b0) + 1; w = Math.pow(1.12, Math.ceil(Math.log(w) / Math.log(1.12))); const px = w / this.sol.shadow.mapSize.x, cu = Math.round((a0 + a1) / 2 / px) * px, cv = Math.round((b0 + b1) / 2 / px) * px, c = this.sol.shadow.camera; c.left = c.bottom = -w / 2; c.right = c.top = w / 2; c.near = 1; c.far = 330; c.updateProjectionMatrix();
    P.set(0, 0, 0).addScaledVector(X, cu).addScaledVector(Y, cv); this.sol.target.position.copy(P); this.sol.position.copy(P).addScaledVector(d, 165); this.sol.target.updateMatrixWorld(); this.sol.shadow.normalBias = .02 + w * .00055; this.sol.shadow.bias = -.0004 - w * .000006;
  }
}
