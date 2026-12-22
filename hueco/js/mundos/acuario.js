// 3 · Acuario. El cristal es la pantalla. Los peces te reconocen, se acercan a mirarte y se asustan si haces un gesto brusco.
import { T, Pintor, hornear, repetir, malla, torno, curva, Ojo, Muelle, V, lim, paso, mezcla, azar, entorno, luzSol } from '../taller.js';
import { Raton } from '../raton.js';

const AMB = /* glsl */`
uniform vec3 uSala; uniform float uLuz, uT; uniform vec3 uFaro;
// red de luz del agua: dos capas de ondas dobladas sobre sí mismas
float red(vec2 p, float t){ mat2 m=mat2(.8,-.6,.6,.8); float c=1.; vec2 q=p; for(int i=0;i<3;i++){ q=m*q+.7*sin(q.yx*1.25+t*vec2(.9,1.1)+float(i)*2.1); c=min(c,abs(sin(q.x)*.5+sin(q.y)*.5)+.02); } return pow(clamp(1.-c*1.7,0.,1.),3.2); }
vec3 agua(float z){ return mix(vec3(.030,.235,.265),vec3(.004,.075,.125),smoothstep(0.,-26.,z)); }
vec3 ambiente(vec3 p, vec3 n, vec3 c){
  float sup=uSala.y-p.y; float hondo=max(0.,-p.z);
  float cau=red(p.xz*.62+p.y*.25,uT)+.6*red(p.xz*.41-p.y*.18+4.,uT*.8);
  c*=.62+cau*2.7*smoothstep(-.15,.75,n.y)*exp(-sup*.035);
  c*=mix(1.12,.62,smoothstep(0.,2.*uSala.y,sup));
  float fuera=smoothstep(uSala.x+.1,uSala.x+3.,abs(p.x)); c*=mix(1.,.42,fuera);
  vec3 q=p-uFaro; c+=vec3(1.,.66,.30)*.16/(1.+1.1*dot(q,q));
  float cam=length(cameraPosition-p)*hondo/max(.5,cameraPosition.z-p.z);              // solo cuenta el agua atravesada
  vec3 tr=exp(-cam*vec3(.075,.028,.024));
  vec3 lejos=agua(p.z)*(1.25-.55*sup/(2.*uSala.y));
  return (c*tr+lejos*(1.-exp(-cam*.052)))*uLuz;
}`;
const ARENA = /* glsl */`
vec4 capa(vec2 uv){ float a=fbmp(uv*vec2(6.),vec2(6.)); float g=rp(uv*vec2(420.),vec2(420.)), g2=h21(floor(uv*512.)); float on=.5+.5*sin((uv.y*14.+a*1.6)*6.2831);
 vec3 c=mix(vec3(.50,.36,.20),vec3(.68,.53,.33),g*.6+a*.4); c*=mix(.72,1.06,on*.5+.5*g2); c=mix(c,vec3(.32,.25,.18),step(.965,g2)*.7); return vec4(c,.18*on+.05*g+.09*a); }`;
const ROCA = /* glsl */`
vec4 capa(vec2 uv){ float a=fbmp(uv*vec2(5.),vec2(5.)), b=fbmp(uv*vec2(14.)+a*3.,vec2(14.)), v=1.-abs(2.*fbmp(uv*vec2(7.)+4.,vec2(7.))-1.);
 vec3 c=mix(vec3(.16,.15,.17),vec3(.42,.38,.36),b); float al=smoothstep(.50,.64,a); c=mix(c,vec3(.18,.27,.12)*(.6+b),al*.75); c*=.6+.6*smoothstep(.2,.9,b); c*=1.-.45*pow(v,9.); return vec4(c,.6*b+.3*a-.4*pow(v,9.)); }`;

// Cuerpo de pez: secciones elípticas a lo largo de x (nariz en +x). perfil: [x, arriba, abajo, medio ancho]
function cuerpo(perfil, n = 26) {
  const cu = new T.CatmullRomCurve3(perfil.map(p => V(p[0], p[1], p[2]))), an = new T.CatmullRomCurve3(perfil.map(p => V(p[0], p[3], 0))), m = 40, pos = [], uv = [], idx = [];
  for (let i = 0; i <= m; i++) { const a = cu.getPoint(i/m), b = an.getPoint(i/m); for (let j = 0; j <= n; j++) { const t = j/n*Math.PI*2, s = Math.sin(t), c = Math.cos(t); pos.push(a.x, s > 0 ? s*Math.max(0, a.y) : s*Math.max(0, a.z), c*Math.max(0, b.y)); uv.push(i/m, j/n); if (i < m && j < n) { const k = i*(n+1)+j; idx.push(k, k+n+1, k+1, k+1, k+n+1, k+n+2); } } }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
const aletaG = (pts, seg = 10) => { const s = new T.Shape(); pts.forEach((p, i) => i ? (p.length === 2 ? s.lineTo(...p) : p.length === 4 ? s.quadraticCurveTo(...p) : s.bezierCurveTo(...p)) : s.moveTo(...p)); const g = new T.ShapeGeometry(s, seg); return g; };

export function crear({ W, H, sombraMapa }) {
  const esc = new T.Scene(), D = 22, L = 6, ap = W > H, pi = Math.PI, r = azar(7); esc.background = new T.Color(0x021019);
  const mrx = -W/2 - (ap ? 3.7 : 2.05), mrz = -6.3, suelo = -H/2 + .75;
  const u = { uSala: { value: V(W/2, H/2, D) }, uLuz: { value: 1 }, uT: { value: 0 }, uFaro: { value: V(mrx - .75, suelo + 2.1, mrz + 1.7) } };
  const P = new Pintor('acuario', AMB, u); esc.environment = entorno(0xbfeef2, 0x2a6b78, 0x3a3a2a, 2); esc.environmentIntensity = .85;
  const arena = hornear('arena', 512, 512, ARENA, .7), roca = hornear('roca', 512, 512, ROCA, 1.1);

  // ── arena en cuesta: contra el cristal se ve su corte
  const alt = (x, z) => suelo + .10*(-z) + .28*Math.sin(x*.55 + z*.3) + .16*Math.sin(x*1.3 - z*.7) - .25*Math.exp(z*1.2);
  { const g = new T.PlaneGeometry(W + 2*L, D, 70, 60); g.rotateX(-pi/2); g.translate(0, 0, -D/2); const a = g.attributes.position; for (let i = 0; i < a.count; i++) a.setY(i, alt(a.getX(i), a.getZ(i))); g.computeVertexNormals(); malla(g, P.mat({ ...repetir(arena, 3.2, 3), roughness: 1 }), { padre: esc, sombra: 2 });
    const f = new T.Shape(), n = 60; f.moveTo(-W/2 - 1, -H/2 - 1); for (let i = 0; i <= n; i++) { const x = -W/2 - 1 + (W+2)*i/n; f.lineTo(x, alt(x, 0)); } f.lineTo(W/2 + 1, -H/2 - 1); f.closePath(); const c = new T.ShapeGeometry(f); const uv = c.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i)*.2, uv.getY(i)*.2);
    malla(c, P.mat({ ...repetir(arena, 1, 1), roughness: 1 }, { id: 'corte', color: 'float _p=vPM.y+uSala.y; vec2 _gq=vPM.xy*vec2(4.2,5.6),_gi=floor(_gq); float _gd=9.,_gh=0.; for(int a=-1;a<2;a++)for(int b=-1;b<2;b++){ vec2 o=vec2(a,b),h=h22(_gi+o+31.); float d=length((o+.2+.6*h-fract(_gq))*vec2(.85,1.)); if(d<_gd){_gd=d;_gh=h.x;} } vec3 _gr=mix(vec3(.20,.17,.15),vec3(.52,.45,.37),_gh)*smoothstep(.62,.18,_gd); float _gm=smoothstep(.52,.44,_p+.06*sin(vPM.x*3.)); diffuseColor.rgb*=mix(.42,.95,smoothstep(0.,.9,_p+.12*sin(vPM.x*2.))); diffuseColor.rgb=mix(diffuseColor.rgb,_gr,_gm);' }), { padre: esc, p: [0, 0, -.004], sombra: 0 }); }
  // paredes y fondo: agua que se pierde
  const agu = P.mat({ color: 0x0d4552, roughness: 1, side: T.DoubleSide }); malla(new T.PlaneGeometry(W + 2*L, H + 8), agu, { p: [0, -(ap ? .55 : .7) - 4, -D], padre: esc, sombra: 0 }); for (const s of [-1, 1]) malla(new T.PlaneGeometry(D, H + 8), agu, { p: [s*(W/2 + L), -(ap ? .55 : .7) - 4, -D/2], r: [0, -s*pi/2, 0], padre: esc, sombra: 0 });

  // ── superficie: por debajo es un espejo que tiembla; por encima, un brillo
  const ys = H/2 - (ap ? .55 : .7); const supM = new T.ShaderMaterial({ side: T.DoubleSide, uniforms: { uT: u.uT, uLuz: u.uLuz }, vertexShader: 'varying vec3 p; uniform float uT; void main(){ p=(modelMatrix*vec4(position,1.)).xyz; vec3 q=position; q.y+=.05*sin(q.x*1.7+uT*1.6)+.035*sin(q.x*3.1-q.z*2.3+uT*2.1); gl_Position=projectionMatrix*modelViewMatrix*vec4(q,1.); }',
    fragmentShader: `varying vec3 p; uniform float uT,uLuz; void main(){ vec2 g=vec2(0.); float a=1.; vec2 q=p.xz*.9; for(int i=0;i<4;i++){ g+=a*vec2(cos(q.x*1.3+uT*1.2+float(i)),cos(q.y*1.5-uT*.9+float(i)*2.)); q=mat2(.8,-.6,.6,.8)*q*1.7+g*.4; a*=.62; } vec3 n=normalize(vec3(g.x*.16,1.,g.y*.16)); vec3 v=normalize(cameraPosition-p); float c=abs(dot(v,n)); vec3 abajo=mix(vec3(.02,.20,.24),vec3(.55,.95,.90),smoothstep(.30,.80,c+.12*g.x)); abajo+=vec3(.30,.55,.50)*pow(max(0.,sin(g.x*2.2+g.y*1.7)),10.); vec3 arr=mix(vec3(.03,.24,.27),vec3(.8,.9,.9),pow(1.-c,3.)); vec3 col=cameraPosition.y<p.y?abajo:arr; float d=length(p-cameraPosition)*max(0.,-p.z)/max(1.,cameraPosition.z-p.z); col=mix(col,vec3(.02,.17,.20),1.-exp(-d*.045)); gl_FragColor=vec4(col*uLuz,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}` });
  { const g = new T.PlaneGeometry(W + 2*L, D, 60, 30); g.rotateX(-pi/2); g.translate(0, 0, -D/2); malla(g, supM, { padre: esc, p: [0, ys, 0], sombra: 0 }).frustumCulled = false; }
  malla(new T.PlaneGeometry(W + 14*L, 14), new T.MeshBasicMaterial({ color: 0x9fc4bf }), { padre: esc, p: [0, ys + 7, -D - .1], sombra: 0 });
  // junta de silicona en el borde
  const goma = P.mat({ color: 0x05080a, roughness: .35 }); for (const [w, p, ro] of [[H, [-W/2, 0, -.14], [0, pi/2, pi/2]], [H, [W/2, 0, -.14], [0, -pi/2, pi/2]], [W, [0, H/2, -.14], [pi/2, 0, 0]], [W, [0, -H/2, -.14], [-pi/2, 0, 0]]]) malla(new T.PlaneGeometry(w, .28), goma, { p, r: ro, padre: esc, sombra: 0 });

  // ── rocas
  const rocaM = P.mat({ ...repetir(roca, 1.6, 1.1), roughness: .95 }), piedra = (x, z, s, sy = 1, gi = 0, sem = 1) => { const g = new T.IcosahedronGeometry(1, s < .5 ? 3 : s < 1.5 ? 7 : 11), a = g.attributes.position, v = V(); for (let i = 0; i < a.count; i++) { v.fromBufferAttribute(a, i); const n = Math.sin(v.x*2.3 + sem) * Math.sin(v.y*2.9 + sem*2) * Math.sin(v.z*2.1 + sem*3), m = Math.sin(v.x*6.1 + sem*4) * Math.sin(v.y*5.3) * Math.sin(v.z*6.7 + sem); v.multiplyScalar(1 + n*.30 + m*.10 - .12*Math.max(0, Math.abs(v.y) - .6)); a.setXYZ(i, v.x, v.y, v.z); } g.deleteAttribute('normal'); const w = T.mergeVertices(g, 1e-3); w.computeVertexNormals(); return malla(w, rocaM, { padre: esc, p: [x, alt(x, z) + s*sy*.45, z], s: [s, s*sy, s*.9], r: [0, gi, 0] }); };
  const esq = ap ? 1.25 : 1;
  piedra(W*.41, -10.5, (ap ? 2.7 : 2.25)*esq, 1.2, .5, 2); piedra(W*.18, -11.5, 1.9*esq, .9, 1.2, 5); piedra(-W*.30, -14.5, 3.0, 1.15, 2, 9); piedra(W*.45, -4.4, 1.15, .8, 2.2, 4); piedra(-W*.42, -3.4, .85, .7, .3, 6); piedra(-W*.05, -17, 2.1, 1.3, .7, 3);
  for (let i = 0; i < 9; i++) piedra((r()-.5)*W*1.1, -1.4 - r()*9, .16 + r()*.24, .7, r()*6, i + 11);

  // ── plantas: cintas que ondean en el shader
  const hoja = (n, lx, lz, dx, dz, alto, ancho, c1, c2, amp) => { const g = new T.PlaneGeometry(1, 1, 1, 12); g.translate(0, .5, 0); const a = g.attributes.position; for (let i = 0; i < a.count; i++) { const y = a.getY(i); a.setX(i, a.getX(i) * Math.sin(Math.min(1, .16 + y*1.6) * pi/2) * (1 - Math.pow(y, 4))); a.setZ(i, .22*a.getX(i)*a.getX(i)); } g.computeVertexNormals();
    const ex = { id: 'hoja', u: { uAmp: { value: amp } }, vPre: 'uniform float uT,uAmp;', v: 'vec4 _o=instanceMatrix*vec4(0.,0.,0.,1.); float _y=position.y; transformed.x+=uAmp*_y*_y*sin(uT*.9+_o.x*1.1+_o.z*.7+_y*2.6); transformed.z+=uAmp*.7*_y*_y*cos(uT*.7+_o.x*.9+_y*2.);', color: 'diffuseColor.rgb*=mix(.35,1.2,vPL.y)*(.82+.36*smoothstep(.0,.05,abs(vPL.x)));' };
    const m = new T.InstancedMesh(g, P.mat({ color: 0xffffff, roughness: .6, side: T.DoubleSide }, ex), n), o = new T.Object3D(), k1 = new T.Color(c1), k2 = new T.Color(c2); for (let i = 0; i < n; i++) { const x = lx + (r()-.5)*dx, z = lz + (r()-.5)*dz, h = alto*(.55 + .55*r()); o.position.set(x, alt(x, z) - .1, z); o.scale.set(ancho*(.7 + .6*r()), h, ancho); o.rotation.set((r()-.5)*.35, r()*pi, (r()-.5)*.35); o.updateMatrix(); m.setMatrixAt(i, o.matrix); m.setColorAt(i, k1.clone().lerp(k2, r())); } m.castShadow = true; m.receiveShadow = true; m.customDepthMaterial = P.sombra({ id: 'hoja', u: { uAmp: { value: amp } }, vPre: 'uniform float uT,uAmp;', v: ex.v }); m.frustumCulled = false; esc.add(m); return m; };
  hoja(46, -W*.36, -11, 4, 4, H*(ap ? .72 : .52), .42, 0x2f7d2a, 0x7fae35, .9); hoja(26, W*.46, -13, 3.6, 3, H*(ap ? .66 : .44), .40, 0x3d8a3a, 0x9bbf45, .9); hoja(30, W*.12, -7.2, 2.0, 1.6, 2.2, .30, 0xa8324a, 0xd8583f, .45); hoja(44, -W*.12, -4.6, W*.8, 2.4, .95, .13, 0x4f9a34, 0x8fc44a, .22);

  // ── haces de luz
  const hazM = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, uniforms: { uT: u.uT, uLuz: u.uLuz }, vertexShader: 'varying vec2 v; varying float f; void main(){ v=uv; f=position.z; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec2 v; varying float f; uniform float uT,uLuz; void main(){ float a=sin(v.x*21.+uT*.31+f)*.5+.5, b=sin(v.x*37.-uT*.23+f*2.)*.5+.5, c=sin(v.x*9.+uT*.13)*.5+.5; float k=pow(a*b,1.6)*c*pow(v.y,1.5)*smoothstep(0.,.12,v.x)*smoothstep(1.,.88,v.x); gl_FragColor=vec4(vec3(.42,.80,.72)*k*.34*uLuz,1.); }' });
  for (const z of [-4, -8.5, -14]) { const g = new T.PlaneGeometry(W + 9, H*1.25); g.translate(0, 0, z); const m = malla(g, hazM, { padre: esc, sombra: 0, r: [0, 0, .16], p: [-1, 0, 0] }); m.renderOrder = 5; }
  // motas en suspensión
  { const n = 160, a = new Float32Array(n*3); for (let i = 0; i < n; i++) { a[i*3] = (r()-.5)*(W + 4); a[i*3+1] = (r()-.5)*H; a[i*3+2] = -r()*13 - .3; } const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(a, 3)); const m = new T.Points(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uT: u.uT, uLuz: u.uLuz, uPx: { value: 1 } }, vertexShader: 'uniform float uT,uPx; void main(){ vec3 p=position; p+=.35*vec3(sin(uT*.21+p.y*3.),sin(uT*.17+p.x*2.),cos(uT*.19+p.y)); vec4 q=modelViewMatrix*vec4(p,1.); gl_Position=projectionMatrix*q; gl_PointSize=uPx*.055*projectionMatrix[1][1]/-q.z; }', fragmentShader: 'uniform float uLuz; void main(){ float d=length(gl_PointCoord-.5); gl_FragColor=vec4(vec3(.75,.95,.88)*uLuz,smoothstep(.5,.1,d)*.38); }' })); m.frustumCulled = false; esc.add(m); esc.userData.motas = m.material; }

  // ── peces
  const NADO = { id: 'nado', vPre: 'uniform float uFase,uBrio,uLargo; varying float vL;', v: 'float _k=clamp((.35*uLargo-position.x)/(1.35*uLargo),0.,1.); transformed.z+=uBrio*uLargo*(_k*_k*.26+.012)*sin(uFase-_k*3.6);' };
  const matPez = (id, op, color, uf, extra = {}) => P.mat({ roughness: .38, ...op }, { id: 'pez' + id, u: uf, vPre: NADO.vPre, v: NADO.v, color, ...extra });
  const mAleta = (c, uf, op = .86) => P.mat({ color: c, roughness: .5, side: T.DoubleSide, transparent: true, opacity: op }, { id: 'aleta', u: uf, vPre: NADO.vPre, v: NADO.v, color: 'diffuseColor.rgb*=.78+.42*pow(.5+.5*sin(atan(vPL.y,abs(vPL.x)+.12)*34.),2.);' });
  const negro = P.mat({ color: 0x05070a, roughness: .06 }), blanco = P.mat({ color: 0xfbf7e8, roughness: .15 });
  class Pez extends T.Group {
    constructor(def) {
      super(); this.d = def; const uf = this.uf = { uFase: { value: r()*9 }, uBrio: { value: 1 }, uLargo: { value: def.largo } }; this.cuerpo = new T.Group(); this.add(this.cuerpo); this.scale.setScalar(def.esc || 1);
      const m = malla(cuerpo(def.perfil), matPez(def.id, def.mat || {}, def.color, uf, def.extra), { padre: this.cuerpo }); m.customDepthMaterial = P.sombra({ id: 'nado', u: uf, ...{ vPre: NADO.vPre, v: NADO.v } });
      for (const [pts, c, pos, rot] of def.aletas) malla(aletaG(pts), mAleta(c, uf), { padre: this.cuerpo, p: pos, r: rot, sombra: 0 });
      this.pec = def.pec ? [-1, 1].map(s => { const g = new T.Group(); g.position.set(def.pec.p[0], def.pec.p[1], s*def.pec.p[2]); this.cuerpo.add(g); malla(aletaG(def.pec.f), mAleta(def.pec.c, uf), { padre: g, sombra: 0 }); g.s = s; return g; }) : [];
      const [ox, oy, oz, or, ir] = def.ojo; this.ojos = [-1, 1].map(s => { const o = new Ojo(or, { blanco, iris: P.mat({ color: ir, roughness: .2 }), pupila: negro, parpado: def.parp ? P.mat({ color: def.parp, roughness: .5 }) : null, tamIris: .98, tamPupila: .66, tope: def.tope || .85 }); o.position.set(ox, oy, s*oz); o.rotation.y = pi/2 - s*(def.abre ?? .9); o.reposo = -.95; this.cuerpo.add(o); return o; });
      this.v = V(.3, 0, 0); this.meta = V(); this.rumbo = r()*6; this.cab = 0; this.susto = 0; this.valor = 0; this.turno = 0; esc.add(this);
    }
    // Nada hacia `meta` con inercia; mira hacia donde va, o hacia ti cuando está curioseando
    nadar(dt, vel, mirando, ojo) {
      const a = this.meta.clone().sub(this.position), d = a.length(); a.multiplyScalar(Math.min(1, vel*1.3 / (d + .001)) * Math.min(1, d*.8) * (d > .001 ? 1 : 0) * Math.max(1, vel*.5)); if (a.length() > vel) a.setLength(vel);
      this.v.lerp(a, 1 - Math.exp(-dt * (this.susto > .1 ? 6 : 1.9))); this.position.addScaledVector(this.v, dt); const s = this.v.length();
      let ry = Math.atan2(-this.v.z, this.v.x), rz = lim(this.v.y * .5, -.5, .5); if (mirando > 0) { const l = V(ojo.x, ojo.y, ojo.z).sub(this.position), ty = Math.atan2(-l.z, l.x); ry = this.rumbo + Math.atan2(Math.sin(ty - this.rumbo), Math.cos(ty - this.rumbo)) * mirando + Math.atan2(Math.sin(ry - this.rumbo), Math.cos(ry - this.rumbo)) * (1 - mirando) * (s > .12 ? 1 : 0); rz = mezcla(rz, lim(Math.atan2(l.y, Math.hypot(l.x, l.z)), -.5, .5), mirando); } else if (s < .12) ry = this.rumbo;
      const dr = Math.atan2(Math.sin(ry - this.rumbo), Math.cos(ry - this.rumbo)); this.rumbo += dr * (1 - Math.exp(-dt * (this.susto > .1 ? 9 : 2.6))); this.cab += (rz - this.cab) * (1 - Math.exp(-dt * 3)); this.rotation.set(0, this.rumbo, this.cab, 'YXZ');
      const br = lim(.35 + s * .45 + Math.abs(dr) * .5, .35, 1.6); this.uf.uBrio.value += (br - this.uf.uBrio.value) * (1 - Math.exp(-dt * 4)); this.uf.uFase.value += dt * (3 + s * 5.5 + this.susto * 8);
      for (const p of this.pec) { p.rotation.y = p.s * (-.7 - .45 * Math.sin(this.uf.uFase.value * .8 + p.s)); p.rotation.x = p.s * .3; } this.ojos.forEach(o => o.mirar(ojo, dt, 12)); if (this.ojos[0].par) this.ojos[1].prox = this.ojos[0].prox;
    }
  }
  // globo: el curioso, ojos grandes, sale a mirarte
  const globo = new Pez({ id: 'globo', largo: 1.5, esc: ap ? 1.15 : 1.05, perfil: [[1.42, .10, .12, .12], [1.28, .42, .46, .44], [.75, .82, .86, .84], [0, .92, 1.02, .92], [-.7, .58, .62, .5], [-1.25, .22, .22, .15], [-1.5, .16, .16, .07]], mat: { color: 0xffffff, roughness: .5 }, color: 'float _y=vPL.y; vec3 _a=vec3(.86,.56,.12), _b=vec3(.80,.76,.62); diffuseColor.rgb=mix(_b,_a,smoothstep(-.35,.18,_y+.08*sin(vPL.x*7.))); vec2 _q=vec2(vPL.x*2.6+20.,atan(vPL.z,vPL.y)*2.6+20.); vec2 _i=floor(_q); float _r=length(fract(_q)-.5-.22*(h22(_i)-.5)); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.16,.09,.04),(1.-smoothstep(.24,.33,_r))*smoothstep(-.2,.15,_y)); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.80,.36,.28),(1.-smoothstep(.10,.16,length(vec2(vPL.y+.12,vPL.z*.8))))*smoothstep(1.2,1.34,vPL.x));',
    aletas: [[[[-1.42, .14], [-1.7, .55, -2.15, .5], [-2.25, 0, -2.15, -.5], [-1.7, -.55, -1.42, -.14]], 0xe8a02c, [0, 0, 0], [0, 0, 0]], [[[-.55, .55], [-.75, 1.15, -1.15, 1.1], [-1.1, .7, -.95, .4]], 0xe8a02c, [0, 0, 0], [0, 0, 0]], [[[-.6, -.6], [-.8, -1.05, -1.1, -.95], [-1.05, -.6, -.95, -.36]], 0xe8a02c, [0, 0, 0], [0, 0, 0]]],
    pec: { p: [.28, -.12, .84], f: [[0, .22], [-.4, .42, -.72, .2], [-.8, -.05, -.66, -.3], [-.3, -.4, 0, -.18]], c: 0xf3c566 }, ojo: [.90, .42, .60, .30, 0x2f8f8a], parp: 0xd98d22, abre: .55, tope: 1.0 });
  // payasos
  const payDef = () => ({ id: 'payaso', largo: 1.0, esc: .82, perfil: [[1, .05, .05, .04], [.82, .26, .24, .17], [.35, .48, .46, .27], [-.2, .46, .46, .24], [-.7, .22, .22, .11], [-.95, .16, .16, .05]], color: 'float _x=vPL.x+.05*sin(vPL.y*6.); vec3 _c=mix(vec3(.96,.25,.02),vec3(1.,.42,.05),smoothstep(-.3,.4,vPL.y)); float _d=min(min(abs(_x-.47)-.10,abs(_x+.10+.05*vPL.y)-.115),abs(_x+.74)-.06); _c=mix(_c,vec3(.02,.015,.02),1.-smoothstep(.03,.05,_d)); _c=mix(_c,vec3(.96,.96,.93),1.-smoothstep(0.,.015,_d)); diffuseColor.rgb=_c;',
    aletas: [[[[-.9, .14], [-1.15, .42, -1.42, .3], [-1.52, 0, -1.42, -.3], [-1.15, -.42, -.9, -.14]], 0xf26a12, [0, 0, 0], [0, 0, 0]], [[[.32, .44], [.1, .82, -.25, .62], [-.55, .74, -.68, .22], [-.2, .42, .32, .44]], 0xf26a12, [0, 0, 0], [0, 0, 0]], [[[-.12, -.44], [-.35, -.78, -.6, -.6], [-.6, -.4, -.66, -.22]], 0xf26a12, [0, 0, 0], [0, 0, 0]]], pec: { p: [.28, -.08, .26], f: [[0, .1], [-.2, .26, -.42, .14], [-.48, -.08, -.4, -.2], [-.2, -.24, 0, -.1]], c: 0xf47a1c }, ojo: [.68, .12, .145, .085, 0xb04a10], abre: .25 });
  const pay = [new Pez(payDef()), new Pez(payDef()), new Pez(payDef())]; pay[1].scale.setScalar(.7); pay[2].scale.setScalar(.6);
  // escalar: alto y ceremonioso
  const escalar = new Pez({ id: 'escalar', largo: 1.05, esc: ap ? 1.5 : 1.35, perfil: [[1.05, .05, .05, .03], [.78, .28, .26, .11], [.2, .72, .70, .17], [-.35, .66, .64, .13], [-.8, .24, .24, .06], [-1, .17, .17, .03]], mat: { roughness: .28, metalness: .15 }, color: 'vec3 _c=mix(vec3(.80,.84,.80),vec3(.92,.80,.42),smoothstep(.1,.8,vPL.y)); float _d=min(min(abs(vPL.x-.70)-.055,abs(vPL.x-.18)-.10),abs(vPL.x+.52)-.12); _c=mix(_c,vec3(.03,.035,.05),1.-smoothstep(0.,.05,_d)); diffuseColor.rgb=_c*(.9+.2*rv(vPL.xy*22.));',
    aletas: [[[[.25, .68], [-.35, 1.2, -1.15, 1.95], [-.95, 1.1, -.86, .22], [-.4, .6, .25, .68]], 0xd8cc94, [0, 0, 0], [0, 0, 0]], [[[.2, -.66], [-.35, -1.25, -1.2, -2.0], [-1.0, -1.1, -.86, -.22], [-.4, -.55, .2, -.66]], 0xd8cc94, [0, 0, 0], [0, 0, 0]], [[[-.95, .15], [-1.35, .55, -1.75, .62], [-1.55, 0, -1.75, -.62], [-1.35, -.55, -.95, -.15]], 0xcfd4c8, [0, 0, 0], [0, 0, 0]], [[[.42, -.5], [.35, -1.2, .02, -1.95], [.22, -1.1, .28, -.56]], 0xe9e4c8, [0, 0, .06], [0, 0, 0]]], pec: { p: [.36, -.1, .16], f: [[0, .08], [-.3, .16, -.46, 0], [-.3, -.2, 0, -.08]], c: 0xe9e4c8 }, ojo: [.72, .1, .085, .095, 0xc23a1c], abre: .15 });
  // banco de neones: instancias, cada una con su fase
  const NN = 34, neon = (() => { const g = T.mergeGeometries([cuerpo([[1, .04, .04, .03], [.7, .2, .2, .13], [.1, .27, .27, .15], [-.6, .13, .13, .07], [-.9, .08, .08, .02]], 10).toNonIndexed(), aletaG([[-.85, .07], [-1.3, .32], [-1.15, 0], [-1.3, -.32], [-.85, -.07]], 2).toNonIndexed()].map(x => { x.deleteAttribute('uv'); return x; })); const m = new T.InstancedMesh(g, P.mat({ color: 0xffffff, roughness: .25, side: T.DoubleSide }, { id: 'neon', vPre: 'uniform float uT;', v: 'float _k=clamp((.4-position.x)/1.7,0.,1.); transformed.z+=.42*_k*_k*sin(uT*13.+float(gl_InstanceID)*1.7-_k*3.);', color: 'float _b=smoothstep(.02,.07,vPL.y)*smoothstep(.19,.14,vPL.y); vec3 _c=mix(vec3(.30,.31,.30),vec3(.04,.07,.08),smoothstep(.05,.22,vPL.y)); _c=mix(_c,vec3(1.,.04,.03),smoothstep(.25,.05,vPL.x)*smoothstep(.05,.0,vPL.y)); if(abs(vPL.x-.72)<.075&&length(vPL.xy-vec2(.72,.06))<.075) _c=vec3(.01); diffuseColor.rgb=_c;', fin: 'outgoingLight+=(vec3(.02,.85,1.15)*smoothstep(-.01,.05,vPL.y)*smoothstep(.22,.15,vPL.y)*step(-.8,vPL.x)*.8+vec3(1.1,.03,.02)*smoothstep(.25,.05,vPL.x)*smoothstep(.03,-.03,vPL.y)*.7)*uLuz;' }), NN); m.frustumCulled = false; m.castShadow = true; esc.add(m); return { m, p: Array.from({ length: NN }, () => V((r()-.5)*W, (r()-.5)*4, -9 - r()*3)), v: Array.from({ length: NN }, () => V(1, 0, 0)), s: Array.from({ length: NN }, () => .20 + r()*.07), o: new T.Object3D(), c: V(0, 0, -9) }; })();

  // ── burbujas. Algunas atraviesan el cristal, flotan un momento delante de la pantalla y estallan
  const NB = 34, bur = new T.InstancedMesh(new T.SphereGeometry(1, 18, 12), new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uLuz: u.uLuz }, vertexShader: 'varying vec3 n; varying vec3 v; void main(){ vec4 q=modelViewMatrix*instanceMatrix*vec4(position,1.); n=normalize(normalMatrix*mat3(instanceMatrix)*normal); v=-q.xyz; gl_Position=projectionMatrix*q; }', fragmentShader: 'varying vec3 n; varying vec3 v; uniform float uLuz; void main(){ vec3 N=normalize(n),V=normalize(v); float f=pow(1.-max(0.,dot(N,V)),2.2); vec3 h=normalize(V+normalize(vec3(-.4,.8,.5))); float s=pow(max(0.,dot(N,h)),90.)*2.2+pow(max(0.,dot(N,normalize(V+vec3(.5,-.8,.3)))),24.)*.35; gl_FragColor=vec4((vec3(.62,.93,.92)*(f*1.1+.05)+s)*uLuz,clamp(f*.85+s+.05,0.,1.)); }' }), NB); bur.frustumCulled = false; bur.renderOrder = 6; esc.add(bur); const obj = new T.Object3D();
  const bb = Array.from({ length: NB }, (_, i) => ({ p: V(0, 99, 0), r: 0, f: r()*9, sale: false, i })); let proxB = 1, proxS = 4;
  const soltarB = (x, y, z, rr, sale) => { const b = bb.find(b => b.p.y > 90); if (b) { b.p.set(x, y, z); b.r = rr; b.sale = sale; b.t = 0; } };

  // ── ánfora tras el borde izquierdo: dentro, el ratón buzo con su casco
  const barro = P.mat({ ...repetir(roca, 1, .6), color: 0xd98a5a, roughness: .9, side: T.DoubleSide }); const anf = malla(torno([[1.05, 0], [1.2, .1], [1.05, .3], [.95, .5], [1.35, 1.2], [1.7, 2.3], [1.55, 3.6], [.9, 4.8], [.0, 5.4]], 36), barro, { padre: esc, p: [mrx - .55, alt(mrx, mrz) + 1.45, mrz + .1], r: [0, 0, pi/2 + .06] }); anf.rotation.set(0, -.5, pi/2 + .05);
  const raton = new Raton(P, { pelo: 0x9d8f80 }); raton.scale.setScalar(1.0); raton.position.set(mrx + .35, alt(mrx, mrz) + .35, mrz + .6); raton.rotation.y = .55; esc.add(raton);
  malla(new T.SphereGeometry(.68, 32, 20), P.mat({ color: 0xcfeef0, roughness: .02, transparent: true, opacity: .3, depthWrite: false, envMapIntensity: 3 }), { padre: raton, p: [0, 1.22, .12], sombra: 0 }).renderOrder = 4; malla(new T.TorusGeometry(.46, .09, 12, 32).rotateX(pi/2), P.mat({ color: 0xc9973c, metalness: .9, roughness: .3 }), { padre: raton, p: [0, .76, .1] });
  for (const s of [-1, 1]) malla(new T.CapsuleGeometry(.14, .4, 4, 12), P.mat({ color: 0xd8b02c, roughness: .4 }), { padre: raton, p: [s*.17, .6, -.5] });
  malla(new T.SphereGeometry(.17, 14, 10), new T.MeshBasicMaterial({ color: 0xffd792, toneMapped: false }), { padre: esc, p: [mrx - .75, alt(mrx, mrz) + 1.75, mrz + 1.7], sombra: 0 }); malla(new T.CylinderGeometry(.03, .03, 1.7, 6), P.mat({ color: 0x3a2f28 }), { padre: esc, p: [mrx - .75, alt(mrx, mrz) + .8, mrz + 1.7] });

  const sol = luzSol(0xfff6dc, 2.7, [-3, 17, 5], [.6, -4, -6], { W: W + 3, H, fondo: D, mapa: sombraMapa, radio: 4 }); esc.add(sol, sol.target); const relleno = new T.DirectionalLight(0xcdeff0, 1.05); relleno.position.set(2, 3, 14); esc.add(relleno); esc.add(new T.HemisphereLight(0x9fe0e0, 0x5a5236, .5));

  let t = 0, quieto = 0, ox = 0, oy = 0, vista = V(), curioso = 0, humor = 0; const vm = V(), hog = V();
  globo.position.set(W*.2, 0, -9); escalar.position.set(-W*.2, H*.14, -10); pay.forEach((p, i) => p.position.set(W*.2 + i*.6, suelo + 2.5, -6)); 
  return {
    esc, D, expo: 1.12, fuentes: { burbujas: V(W*.3, suelo, -7), filtro: V(-W*.3, H/2, -10), secreto: V(mrx, suelo + 1, mrz), pez: globo.position },
    actualizar(c) {
      const { dt, ojo, ventana } = c; t += dt; u.uT.value = t; u.uLuz.value = c.luz; esc.userData.motas.uniforms.uPx.value = ventana.h * (window.hueco?.calidad.dpr || 1);
      // tu mirada en el cristal, y la brusquedad de tus gestos
      const ang = Math.hypot(ojo.x/ojo.z - ox, ojo.y/ojo.z - oy) / Math.max(dt, .004); ox = ojo.x/ojo.z; oy = ojo.y/ojo.z; humor += (Math.min(6, ang) - humor) * (1 - Math.exp(-dt * 5)); if (c.asoma > .8 && humor > 1.7) { for (const p of [globo, escalar, ...pay]) if (p.position.z > -7 && p.susto < .2) p.susto = 1; if (quieto > 1) c.suena?.('susto', { fuente: 'pez' }); quieto = -1; } quieto += dt * (humor < .5 ? 1 : -.6); quieto = lim(quieto, -2, 12);
      const cx = lim(ojo.x * .22, -W*.28, W*.28), cy = lim(ojo.y * .22, -H*.26, H*.3); vista.set(cx, cy, 0);
      // globo: viene a verte si llevas un rato quieto
      globo.susto *= Math.exp(-dt * .9); curioso += ((quieto > .5 && globo.susto < .25 ? 1 : 0) - curioso) * (1 - Math.exp(-dt * .55)); const s1 = t * .23;
      hog.set(Math.sin(s1) * W*.30, H*.10 + Math.sin(s1*1.7) * H*.13, -5.4 + 1.6*Math.cos(s1*.8)); vm.set(vista.x + Math.sin(t*.5)*.7, vista.y - .4 + Math.sin(t*.8)*.25, -2.0 + 2.0 * paso(.75, 1, curioso) * c.asoma); vm.z = ventana.asomo(vm.x, vm.y, 1.35*globo.scale.x, vm.z, ojo, -2.4, .3); globo.meta.lerpVectors(hog, vm, globo.susto > .25 ? 0 : curioso); if (globo.susto > .25) globo.meta.set(globo.position.x + Math.sign(globo.position.x - cx || 1)*4, globo.position.y, -11); globo.nadar(dt, globo.susto > .25 ? 6 : 1.7, globo.susto > .25 ? 0 : paso(.55, .95, curioso), ojo); if (globo.position.z > vm.z + .02 && curioso > .5) globo.position.z += (vm.z - globo.position.z) * (1 - Math.exp(-dt * 8)); globo.cuerpo.scale.set(1, 1 + .035*Math.sin(t*2.1), 1 + .035*Math.sin(t*2.1));
      // escalar y payasos
      escalar.susto *= Math.exp(-dt); const s2 = t * .16 + 2, va = paso(6, 9, quieto); escalar.meta.set(mezcla(Math.sin(s2)*W*.36, cx - W*.25, va), mezcla(H*.12 + Math.sin(s2*1.4)*H*.14, cy + H*.12, va), mezcla(-9.5 + 3.2*Math.sin(s2*.7), -3.4, va)); if (escalar.susto > .3) escalar.meta.z = -14; escalar.nadar(dt, escalar.susto > .3 ? 4.5 : 1.0, va * .75 * (escalar.susto < .3 ? 1 : 0), ojo);
      pay.forEach((p, i) => { p.susto *= Math.exp(-dt); const q = t * (.42 + i*.05) + i*2.1, vv = paso(2 + i*2.2, 4.5 + i*2.2, quieto) * (.5 + .5*Math.sin(t*.21 + i*2.2)); p.meta.set(mezcla(W*.16 + Math.sin(q)*W*.24, cx + (i - 1)*1.7, vv), mezcla(suelo + 2.4 + i*.7 + Math.sin(q*1.6)*.7, cy - 1.7 + i*.5, vv), mezcla(-6.2 + Math.cos(q*.9)*2.4, -1.5 - i*.4, vv)); if (p.susto > .3) p.meta.set(W*.2, suelo + 1.3, -10); p.nadar(dt, p.susto > .3 ? 5.5 : 1.9, p.susto > .3 ? 0 : vv * .8, ojo); });
      // banco: cohesión, alineación y distancia, con un centro que pasea
      const N = neon; N.c.set(Math.sin(t*.21)*W*.42, H*.10 + Math.sin(t*.33)*H*.16, -8.5 + Math.cos(t*.17)*3.6); const h = V(); for (let i = 0; i < NN; i++) { const p = N.p[i], v = N.v[i]; h.copy(N.c).sub(p).multiplyScalar(.55); for (let k = 1; k < 6; k++) { const q = N.p[(i + k*5) % NN], dx = p.x - q.x, dy = p.y - q.y, dz = p.z - q.z, d2 = dx*dx + dy*dy + dz*dz + .02; if (d2 < 1.1) { h.x += dx/d2*.5; h.y += dy/d2*.35; h.z += dz/d2*.5; } h.addScaledVector(N.v[(i + k*5) % NN], .10); } const gx = p.x - globo.position.x, gy = p.y - globo.position.y, gz = p.z - globo.position.z, gd = gx*gx + gy*gy + gz*gz; if (gd < 5) { h.x += gx/gd*5; h.y += gy/gd*5; h.z += gz/gd*5; } h.x += Math.sin(t*1.3 + i)*.35; h.y *= .8; v.addScaledVector(h, dt*1.7); const s = v.length(); if (s > 2.1) v.multiplyScalar(2.1/s); if (s < .9) v.multiplyScalar(1 + dt); p.addScaledVector(v, dt); if (p.z > -1.2) p.z = -1.2; const o = N.o; o.position.copy(p); o.rotation.set(0, Math.atan2(-v.z, v.x), lim(v.y*.35, -.5, .5), 'YXZ'); o.scale.setScalar(N.s[i]*1.75); o.updateMatrix(); N.m.setMatrixAt(i, o.matrix); } N.m.instanceMatrix.needsUpdate = true;
      // burbujas
      proxB -= dt; if (proxB < 0) { proxB = r() < .7 ? .12 : 2 + r()*3; soltarB(W*.30 + (r()-.5)*.3, alt(W*.3, -7) + .2, -7, .07 + r()*.12, false); if (r() < .2) c.suena?.('burbuja', { fuente: 'burbujas', fuerza: .5 }); }
      proxS -= dt; if (proxS < 0 && c.asoma > .9 && curioso > .7) { proxS = 5 + r()*4; soltarB(globo.position.x + .1, globo.position.y - .1, Math.min(.2, globo.position.z + 1.2), .20 + r()*.12, true); c.suena?.('burbuja', { fuente: 'pez' }); }
      for (const b of bb) { if (b.p.y > 90) { obj.scale.setScalar(0); } else { b.t += dt; const w = Math.sin(t*5 + b.f); if (b.sale) { b.p.y += dt*(.75 - .25*Math.min(2, b.t)); b.p.z += dt*(1.15*Math.exp(-b.t*.5)); b.p.x += w*dt*.25; const zm = ventana.asomo(b.p.x, b.p.y, b.r, b.p.z, ojo); if (b.t > 4.2 || zm < b.p.z - .05) { b.p.y = 99; c.suena?.('plop', { fuente: 'pez' }); } } else { b.p.y += dt*(1.7 + b.r*4); b.p.x += w*dt*.5; if (b.p.y > ys - .05) b.p.y = 99; } obj.position.copy(b.p); const k = b.r * Math.min(1, b.t*5); obj.scale.set(k*(1 + .08*w), k*(1 - .08*w), k); } obj.updateMatrix(); bur.setMatrixAt(b.i, obj.matrix); } bur.instanceMatrix.needsUpdate = true;
      // el ratón buzo
      const mr = raton.position, k = ojo.z / (ojo.z - mr.z), xb = ojo.x + (mr.x - ojo.x) * k; raton.position.y = alt(mrx, mrz) + .35 + .05*Math.sin(t*1.1); if (raton.vivir(dt, ojo, xb > -W/2 + .05, (q) => { q.brazoD.rotation.x = -.7 + .2*Math.sin(t*1.3); q.brazoI.rotation.x = -.7 - .2*Math.sin(t*1.3); })) { c.suena?.('hallazgo', { fuente: 'secreto' }); for (let i = 0; i < 5; i++) soltarB(mr.x + .4 + r()*.3, mr.y + 1.7 + i*.2, mr.z + .4, .06 + r()*.08, false); }
    },
    toque(c) { for (const p of [globo, escalar, ...pay]) if (p.position.z > -8) p.susto = 1; quieto = -1.5; c.suena?.('cristal', {}); },
  };
}
