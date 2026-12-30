// Dibuja el pelo: miles de pelos que siguen a los mechones del motor, y la piel de debajo. La luz se calcula en cada vértice.
import * as T from 'three';
import { K } from './pelo.js';
export const LUZ = `
uniform vec3 sol, solC, cielo, rebote, ojo; uniform float vela;
// la luz de un pelo: difusa a lo largo, brillo de Kajiya y la que lo atraviesa a contraluz
vec3 alumbra(vec3 base,vec3 P,vec3 N,vec3 Tg,float s,float moj,float suelto){
  vec3 V=normalize(ojo-P); float nl=dot(N,sol),tl=dot(Tg,sol),sin1=sqrt(max(0.,1.-tl*tl));
  float da=smoothstep(-.25,.55,nl+.12*s), hondo=mix(mix(.2,.42,moj),1.,pow(s,mix(.75,.6,suelto)));
  vec3 amb=mix(rebote,cielo,.5+.5*N.y)*(.75+.25*dot(N,V)), c=base*(amb+solC*da*sin1*.55)*hondo;
  vec3 H=normalize(sol+V); float th=dot(Tg,H),br=sqrt(max(0.,1.-th*th));
  c+=solC*da*(pow(br,18.)*.05*(1.-moj)*base*4.+pow(br,90.)*moj*.55)*hondo;
  // reflejo del cielo en el pelo mojado
  vec3 H2=normalize(normalize(vec3(V.x*.4,1.4,V.z*.4))+V); float t2=dot(Tg,H2); c+=cielo*pow(max(0.,1.-t2*t2),26.)*moj*.38*hondo;
  // contraluz: solo en el borde, donde hay poco pelo detrás
  float canto=pow(1.-abs(dot(N,V)),1.7), tras=pow(max(0.,dot(-V,sol)),2.)*.8+.2;
  c+=solC*sqrt(max(base,vec3(0.)))*tras*canto*smoothstep(-.55,.5,nl)*(.1+.9*s*s)*mix(1.9,1.,moj);
  return c*vela; }
vec3 pinta(vec3 tono,float moj,float barro,float az,float s){
  vec3 c=tono*(.8+.36*az); c=mix(c,c*c*vec3(.34,.29,.24)+c*.07,moj*.95);
  float b=smoothstep(az*.75,az*.75+.3,barro*1.12); vec3 lodo=mix(vec3(.105,.058,.03),vec3(.043,.022,.011),moj)*(.65+.8*fract(az*7.3));
  return mix(c,lodo,b*(.94-.2*s*(1.-moj))); }`;
export const luces = () => ({ sol: { value: new T.Vector3(-.3, .5, -.8).normalize() }, solC: { value: new T.Color(6.4, 3.9, 1.9) }, cielo: { value: new T.Color(.5, .52, .68) }, rebote: { value: new T.Color(.4, .24, .15) }, ojo: { value: new T.Vector3 }, vela: { value: 1 } });

export class Pelaje {
  // pelos: [{ p, n, g, tono:[r,g,b] }]. Cada uno se cose a los tres mechones más cercanos de su grupo
  constructor(escena, pelo, pelos, u) {
    this.pelo = pelo; const n = this.total = pelos.length, G = pelo.n, F = this.F = K + 1; this.dato = new Float32Array(G * F * 4); this.tex = new T.DataTexture(this.dato, G, F, T.RGBAFormat, T.FloatType); this.tex.needsUpdate = true; this.B = new Float32Array(pelo.b.nh * 12);
    this.u = { ...u, datos: { value: this.tex }, B: { value: this.B }, ancho: { value: .0112 }, pix: { value: 1 / 300 }, espesor: { value: 1 } };
    const g = new T.InstancedBufferGeometry, pos = [], idx = []; for (let i = 0; i < K; i++) { const s = i / (K - 1); pos.push(-1, s, i, 1, s, i); if (i) { const a = i * 2 - 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } } g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
    const A = k => new Float32Array(n * k), raiz = A(3), norm = A(3), guia = A(3), peso = A(3), tono = A(3), pesoH = A(4), az = A(4), hueso = new Float32Array(n * 4), P0 = pelo.P0, N0 = pelo.N0, H0 = Math.random;
    pelos.forEach((q, i) => {
      const [x, y, z] = q.p, [a, b, c] = q.n; let m = [[1e9, 0], [1e9, 0], [1e9, 0]]; for (let o = 0; o < G; o++) { if (pelo.grupo[o] != q.g) continue; const k = o * 3, d = (P0[k] - x) ** 2 + (P0[k + 1] - y) ** 2 + (P0[k + 2] - z) ** 2 + .06 * (1 - N0[k] * a - N0[k + 1] * b - N0[k + 2] * c); if (d < m[2][0]) { m[2] = [d, o]; if (d < m[1][0]) { [m[1], m[2]] = [m[2], m[1]]; if (d < m[0][0]) [m[0], m[1]] = [m[1], m[0]]; } } }
      const w = m.map(([d]) => d > 1e8 ? 0 : 1 / (d + .002)), S = w[0] + w[1] + w[2], h = pelo.b.pesos(x, y, z, q.g); raiz.set(q.p, i * 3); norm.set(q.n, i * 3); guia.set(m.map(a => a[1]), i * 3); peso.set(w.map(a => a / S), i * 3); tono.set(q.tono, i * 3); hueso.set(h.h, i * 4); pesoH.set(h.w, i * 4); az.set([H0(), H0(), H0(), H0()], i * 4);
    });
    const P = (k, a, c) => g.setAttribute(k, new T.InstancedBufferAttribute(a, c)); P('raiz', raiz, 3); P('normR', norm, 3); P('guia', guia, 3); P('peso', peso, 3); P('tono', tono, 3); P('hueso', hueso, 4); P('pesoH', pesoH, 4); P('azar', az, 4); g.instanceCount = n; this.g = g;
    const datos = `uniform highp sampler2D datos; vec4 D(float g,int f){return texelFetch(datos,ivec2(int(g+.5),f),0);}`;
    this.mat = new T.ShaderMaterial({ uniforms: this.u, side: T.DoubleSide, vertexShader: `precision highp float; ${datos} uniform vec4 B[${pelo.b.nh * 3}]; uniform float ancho,pix,espesor;
attribute vec3 raiz,normR,guia,peso,tono; attribute vec4 hueso,pesoH,azar; varying vec3 col; ${LUZ}
void main(){
  int f=int(position.z+.5); float s=position.y; vec4 a=vec4(0.),b=vec4(0.),c=vec4(0.);
  for(int i=0;i<4;i++){int h=int(hueso[i]+.5)*3; float w=pesoH[i]; a+=B[h]*w; b+=B[h+1]*w; c+=B[h+2]*w;}
  vec4 r=vec4(raiz,1.); vec3 R=vec3(dot(a,r),dot(b,r),dot(c,r)),N=normalize(vec3(dot(a.xyz,normR),dot(b.xyz,normR),dot(c.xyz,normR)));
  vec4 E=D(guia.x,${K})*peso.x+D(guia.y,${K})*peso.y+D(guia.z,${K})*peso.z; float moj=E.x,suelto=E.z*(1.-moj);
  vec3 d1=f==0?vec3(0.):D(guia.x,f).xyz, g1=D(guia.x,0).xyz, dm=f==0?vec3(0.):d1*peso.x+D(guia.y,f).xyz*peso.y+D(guia.z,f).xyz*peso.z;
  // seco, cada pelo va por su lado; mojado, todos se juntan en la punta de su mechón
  float junta=mix(mix(.5,.12,suelto),.95,smoothstep(.12,.6,moj))*(.75+.25*azar.w), q=smoothstep(0.,mix(1.1,.75,moj),s)*junta, largo=mix(.72+.4*azar.x,1.,moj*.7);
  vec3 loco=(azar.xyz-.5)*(s*s*(.12+.16*suelto)*(1.-moj*.93)); loco+=sin(s*vec3(9.,7.,11.)+azar.yzx*6.28)*(.018+.03*suelto)*s*(1.-moj);
  vec3 p=R+mix(dm*largo,g1+d1*largo-R,q)+loco;
  int f0=max(f-1,0),f1=min(f+1,${K - 1}); vec3 t=(f1==0?vec3(0.):D(guia.x,f1).xyz)-(f0==0?vec3(0.):D(guia.x,f0).xyz); t=normalize(t*largo+loco*.4+N*.0005);
  vec3 V=ojo-p; float lejos=length(V); vec3 lado=normalize(cross(t,V)+vec3(1e-5)); float w=ancho*espesor*(.7+.6*azar.z)*(1.-.82*s*s)*mix(1.+.55*suelto,.85,moj); w=max(w,pix*lejos*(1.-.45*s));
  p+=lado*position.x*w*.5;
  col=alumbra(pinta(tono,moj,E.y,azar.w,s),p,N,t,s,moj,suelto);
  gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`, fragmentShader: `varying vec3 col; void main(){gl_FragColor=vec4(col,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` });
    this.o = new T.Mesh(g, this.mat); this.o.frustumCulled = false; escena.add(this.o);
    // la piel: se mueve aquí, no en la tarjeta, y así vale para la sombra
    const m = pelo.b.piel, gp = this.gp = new T.BufferGeometry; this.Pp = new Float32Array(m.n * 3); this.Np = new Float32Array(m.n * 3); this.Ps = new Float32Array(m.n * 3); const dyn = (a, k) => { const b = new T.BufferAttribute(a, k); b.setUsage(T.DynamicDrawUsage); return b; };
    this.cerca = new Float32Array(m.n); this.tonoP = new Float32Array(m.n * 3); for (let i = 0; i < m.n; i++) { let mejor = 1e9, j = 0; const x = m.P[i * 3], y = m.P[i * 3 + 1], z = m.P[i * 3 + 2]; for (let o = 0; o < G; o++) { if (pelo.grupo[o] != m.g[i]) continue; const d = (P0[o * 3] - x) ** 2 + (P0[o * 3 + 1] - y) ** 2 + (P0[o * 3 + 2] - z) ** 2; if (d < mejor) { mejor = d; j = o; } } this.cerca[i] = j; }
    gp.setAttribute('position', dyn(this.Pp, 3)); gp.setAttribute('normal', dyn(this.Np, 3)); gp.setAttribute('guia', new T.BufferAttribute(this.cerca, 1)); gp.setAttribute('tono', new T.BufferAttribute(this.tonoP, 3)); gp.setIndex(new T.BufferAttribute(m.I, 1));
    this.piel = new T.Mesh(gp, new T.ShaderMaterial({ uniforms: this.u, vertexShader: `precision highp float; ${datos} attribute float guia; attribute vec3 tono; varying vec3 col; ${LUZ}
void main(){vec4 E=D(guia,${K}); vec3 t=normalize(cross(normal,vec3(.3,.2,1.))); col=alumbra(pinta(tono,E.x*.8,E.y,.45,0.)*.85,position,normal,t,.12,E.x*.6,0.); gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`, fragmentShader: this.mat.fragmentShader })); this.piel.frustumCulled = false; escena.add(this.piel);
    const gs = this.gs = new T.BufferGeometry; gs.setAttribute('position', dyn(this.Ps, 3)); gs.setIndex(gp.index); this.sombra = new T.Mesh(gs, new T.MeshBasicMaterial({ colorWrite: false, depthWrite: false })); this.sombra.castShadow = true; this.sombra.frustumCulled = false; escena.add(this.sombra);
    this.volumen = .2; this.pon();
  }
  pon() {
    const { pelo: p, dato: d } = this, G = p.n, X = p.X, m = p.b.piel, M = p.b.M; this.B.set(M);
    for (let g = 0; g < G; g++) { const o = g * K * 3, x = X[o], y = X[o + 1], z = X[o + 2]; d[g * 4] = x; d[g * 4 + 1] = y; d[g * 4 + 2] = z; for (let i = 1; i < K; i++) { const k = o + i * 3, t = (i * G + g) * 4; d[t] = X[k] - x; d[t + 1] = X[k + 1] - y; d[t + 2] = X[k + 2] - z; } const t = (K * G + g) * 4; d[t] = p.mojado[g]; d[t + 1] = p.barro[g]; d[t + 2] = p.hueco[g]; d[t + 3] = p.blando[g]; } this.tex.needsUpdate = true;
    const { Pp, Np, Ps } = this, v = this.volumen; for (let i = 0; i < m.n; i++) { let a = 0, b = 0, c = 0, e = 0, f = 0, g = 0; const k = i * 3, x = m.P[k], y = m.P[k + 1], z = m.P[k + 2], nx = m.N[k], ny = m.N[k + 1], nz = m.N[k + 2]; for (let q = 0; q < 4; q++) { const w = m.w[i * 4 + q]; if (!(w > 0)) continue; const h = m.h[i * 4 + q] * 12; a += w * (M[h] * x + M[h + 1] * y + M[h + 2] * z + M[h + 3]); b += w * (M[h + 4] * x + M[h + 5] * y + M[h + 6] * z + M[h + 7]); c += w * (M[h + 8] * x + M[h + 9] * y + M[h + 10] * z + M[h + 11]); e += w * (M[h] * nx + M[h + 1] * ny + M[h + 2] * nz); f += w * (M[h + 4] * nx + M[h + 5] * ny + M[h + 6] * nz); g += w * (M[h + 8] * nx + M[h + 9] * ny + M[h + 10] * nz); } const l = 1 / (Math.hypot(e, f, g) || 1); Pp[k] = a; Pp[k + 1] = b; Pp[k + 2] = c; Np[k] = e *= l; Np[k + 1] = f *= l; Np[k + 2] = g *= l; const s = v; Ps[k] = a + e * s; Ps[k + 1] = Math.max(.01, b + f * s); Ps[k + 2] = c + g * s; }
    this.gp.attributes.position.needsUpdate = this.gp.attributes.normal.needsUpdate = this.gs.attributes.position.needsUpdate = true;
  }
  // Menos pelos, más gordos: para el móvil que vaya justo
  cuantos(k) { this.g.instanceCount = this.total * k | 0; this.u.espesor.value = 1 / Math.sqrt(k); }
}
