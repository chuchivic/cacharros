/* El pintor. Cada pincelada está clavada en una superficie 3D (datos/, las hace el taller) y toma una sola luz, la de su centro. Las de la llama las trae js/fuego.js en cada cuadro.
   Sale de pim-pam/js/pintor.js, sin nada del ping-pong. Aquí no hay lámparas: alumbra la llama, partida en tres alturas, y la carne deja pasar parte de esa luz.
   Pasadas: sombra vista desde la llama, capa de debajo, pinceladas, fuego y, al final, el relieve del óleo. */
const f = x => x.toFixed(4);
export const mat = {
  por(a, b) { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) { let s = 0; for (let k = 0; k < 4; k++) s += a[k * 4 + r] * b[c * 4 + k]; o[c * 4 + r] = s } return o },
  persp(f, a, n, l) { const t = 1 / Math.tan(f / 2); return new Float32Array([t / a, 0, 0, 0, 0, t, 0, 0, 0, 0, (l + n) / (n - l), -1, 0, 0, 2 * l * n / (n - l), 0]) },
  mira(e, c, u = [0, 1, 0]) { const z = v3.uni(v3.res(e, c)), x = v3.uni(v3.cruz(u, z)), y = v3.cruz(z, x); return new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -v3.dot(x, e), -v3.dot(y, e), -v3.dot(z, e), 1]) },
  de(x, y, z, p) { return new Float32Array([...x, 0, ...y, 0, ...z, 0, ...p, 1]) },
  /* giro de un ángulo alrededor de un eje, en columnas */
  eje(k, a) { const c = Math.cos(a), s = Math.sin(a), t = 1 - c, [x, y, z] = k; return [[t * x * x + c, t * x * y + s * z, t * x * z - s * y], [t * x * y - s * z, t * y * y + c, t * y * z + s * x], [t * x * z + s * y, t * y * z - s * x, t * z * z + c]] },
  gira(R, v) { return [0, 1, 2].map(i => R[0][i] * v[0] + R[1][i] * v[1] + R[2][i] * v[2]) }
};
export const v3 = { sum: (a, b) => a.map((x, i) => x + b[i]), res: (a, b) => a.map((x, i) => x - b[i]), esc: (a, k) => a.map(x => x * k), dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cruz: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], lar: a => Math.hypot(...a), uni: a => { const l = Math.hypot(...a) || 1; return a.map(x => x / l) }, mez: (a, b, t) => a.map((x, i) => x + (b[i] - x) * t) };

const SEG = 6, CAB = `#version 300 es
precision highp float;precision highp int;precision highp sampler2DShadow;`, CERCA = .35, LEJOS = 26;
const LUZ = `
uniform sampler2DShadow S;uniform sampler2D Z;uniform mat4 SVP;uniform vec3 ojo,sol;uniform vec4 luces[3];uniform float frio,chispa;
/* materias: 0 piel, 1 madera, 2 cabeza de la cerilla, 3 fondo, 4 uña */
float hondo(float d){return ${f(CERCA)}*${f(LEJOS)}/(${f(LEJOS)}-d*${f(LEJOS - CERCA)});}
vec2 sombra(vec3 p,vec3 n){vec4 q=SVP*vec4(p+n*.16,1);vec3 c=q.xyz/q.w*.5+.5;if(q.w<.05||any(lessThan(c,vec3(0)))||any(greaterThan(c,vec3(1))))return vec2(1.,9.);float s=0.;
  for(int i=0;i<9;i++){vec2 d=i==0?vec2(0):vec2(cos(float(i)*2.4),sin(float(i)*2.4))*sqrt(float(i)/8.)*.055/q.w;s+=texture(S,vec3(c.xy+d,c.z-.012/(q.w*q.w)));}
  vec4 r=SVP*vec4(p-n*.05,1);float k=length(p-sol)/max(r.w,.05);return vec2(s/9.,max(r.w-hondo(texture(Z,r.xy/r.w*.5+.5).r),0.)*k);}
vec3 ilumina(vec3 a,vec3 p,vec3 n,float ao,int m){
  vec3 v=normalize(ojo-p);float tot=luces[0].w+luces[1].w+luces[2].w;vec3 cal=mix(vec3(1.,.60,.24),vec3(1.,.86,.72),chispa);
  if(m==3){vec3 l=normalize(sol-ojo);float an=acos(clamp(dot(-v,l),-1.,1.));return a*(cal*tot*(2.6*exp(-an*an*34.)+1.25*exp(-an*5.5)+.17*exp(-an*1.3))+vec3(.030,.050,.105)*(.25+.75*frio));}
  vec3 k=vec3(0),es=vec3(0);vec2 so=tot>.004?sombra(p,n):vec2(1.,9.);bool pi=m==0||m==4;float br=m==4?.42:m==0?.10:m==2?.30:.10,du=m==4?7.:m==0?26.:m==2?14.:10.,en=m==1?.45:m==4?.22:.06;
  for(int i=0;i<3;i++){vec4 L=luces[i];if(L.w<.002)continue;vec3 l=L.xyz-p;float r2=dot(l,l),r=sqrt(r2);l/=r;float at=L.w/(.30+r2/8.),d=dot(n,l),di=max((d+en)/(1.+en),0.);
    k+=cal*di*at*so.x;es+=cal*br*pow(max(dot(n,normalize(l+v)),0.),du)*at*so.x;
    /* la carne se enciende por dentro donde el dedo es fino */
    if(pi)k+=at*(m==4?.45:1.)*(vec3(.30,.065,.02)*smoothstep(-.35,.15,d)*smoothstep(.5,.1,d)*mix(.35,1.,so.x)+vec3(.95,.13,.035)*exp(-so.y*vec3(2.4,4.2,6.))*smoothstep(.40,-.2,d)*(.35+.65*pow(1.-max(dot(n,v),0.),1.5)));}
  /* la luz fría de la noche: manda cuando no hay llama */
  vec3 c3=normalize(vec3(-.80,.50,-.38));float bo=pow(1.-max(dot(n,v),0.),2.2)*max(dot(n,c3)+.3,0.);
  vec3 am=mix(vec3(.030,.014,.012),vec3(.014,.022,.046),.5+.5*n.y)*(.4+.6*frio)+vec3(.060,.105,.21)*(.22+.78*frio)*(.55*max(dot(n,c3),0.)+.9*bo);
  return a*(k*2.5*mix(.45,1.,ao)+am*ao)+es*ao;}
vec3 tono(vec3 c){c=c/(1.+c*.55)*1.28;return pow(clamp(c,0.,1.),vec3(1./2.2));}
/* la cerilla se quema: quema = (hasta dónde ha bajado, cuánto se dobla, brasa, cabeza gastada) */
uniform vec4 quema;uniform int obj;
vec3 dobla(vec3 p){float d=max(p.y-quema.x,0.),c=obj==1?smoothstep(0.,.35,d):0.;if(obj!=1)return p;p.xz*=1.-.24*c-.30*quema.w*smoothstep(3.1,3.3,p.y);p.x+=quema.y*d*d;p.y-=quema.y*quema.y*d*d*d*.66;return p;}
vec3 quemado(vec3 a,vec3 p,float h,out vec3 em){em=vec3(0);if(obj!=1)return a;float y=p.y+(h-.5)*.16,d=y-quema.x,ca=p.y>3.17?1.:0.,n=max(smoothstep(-.03,.07,d)*step(quema.x,3.17),ca*quema.w);
  a=mix(a,a*vec3(.42,.24,.13),smoothstep(-.42,-.02,d)*(1.-ca));a=mix(a,mix(vec3(.010,.009,.010),vec3(.045,.042,.044),step(.86,h)),n);
  em=vec3(2.2,.38,.035)*quema.z*n*(.95*exp(-pow((d-.10)/.11,2.))+smoothstep(.62,1.,fract(h*7.3))*exp(-max(d,0.)*1.1)*.9);em+=vec3(3.,2.3,1.7)*chispa*ca;return a;}
`;
const V_TRAZO = CAB + LUZ + `
layout(location=0)in vec3 ap;layout(location=1)in vec4 an;layout(location=2)in vec4 at;layout(location=3)in vec4 ah;layout(location=4)in vec4 ac;layout(location=5)in vec4 ae;
uniform mat4 VP,M;uniform float pix,gordo,ancho;out vec2 u;out vec3 col;flat out vec4 q;
void main(){gl_Position=vec4(2,2,2,1);col=vec3(0);u=vec2(0);q=vec4(0);
  int i=gl_VertexID;float s=float(i>>1)/${SEG}.*2.-1.,w=float(i&1)*2.-1.;mat3 R=mat3(M);int m=int(ae.x*255.+.5);float ao=ac.a;
  vec3 p=(M*vec4(dobla(ap),1)).xyz,n=normalize(R*an.xyz),t=normalize(R*at.xyz);
  {vec4 k=VP*vec4(p,1);float o=ah.x*2.+ancho;if(k.w<-o||abs(k.x)>k.w*1.2+o*3.||abs(k.y)>k.w*1.2+o*3.)return;}
  vec3 V=ojo-p;float D=length(V);V/=D;float ve=dot(n,V);if(ve<-.12)return;
  float se=ae.y,s2=ae.w,d=max(min(D*pix*gordo,max(an.w*1.27*ancho,D*pix*3.)),ah.y),g=smoothstep(d*.72,d*1.12,ah.x);if(g<=0.)return;
  /* debajo, las primeras pinceladas, anchas; encima, las que van rellenando, cada vez más finas */
  float capa=clamp(ah.x/d,1.,2.7),W=d*(.42+.42*se)*pow(capa,.72)*mix(.5,1.,g),L=W*mix(m==0||m==4?3.4:6.2,m==0||m==4?2.1:3.0,(capa-1.)/1.7)*(.7+.7*s2);
  float kt=clamp(ah.z,-6.,30.),kb=clamp(ah.w,-6.,30.);W=min(W,1.05/max(kb,.01));L=min(L,min(1.15/max(kt,.01),max(an.w*1.27*ancho*3.6,d*2.2)));
  vec3 N=normalize(n+V*.45*(1.-max(ve,0.)));
  /* en el contorno la pincelada corre a lo largo del borde, como quien perfila */
  vec3 co=cross(n,V);float pe=smoothstep(.62,.18,ve)*(m==0||m==4?1.:0.);if(pe>0.){co=normalize(co);t=normalize(mix(t,co*(dot(co,t)<0.?-1.:1.),pe));kt=mix(kt,max(kt,kb)*.6,pe);}t=normalize(t-N*dot(t,N));
  vec3 b=cross(N,t);float x=s*L,y=w*W+(se-.5)*.35*s*s*L;
  vec3 P=p+t*x+b*y-N*.5*(kt*x*x+kb*W*W*w*w*.9)+n*d*(.02+.05*fract(se*7.3+s2)+.10*(2.7-capa)/1.7)+V*d*.06;
  gl_Position=VP*vec4(P,1);u=vec2(s*.5+.5,w*.5+.5);
  vec3 em,a=quemado(ac.rgb*ac.rgb,ap,fract(se*5.7+s2*3.1),em);float j=(se-.5)*(m==0||m==4?.16:.30),h=(s2-.5);a*=(1.+j)*vec3(1.+.16*h,1.,1.-.30*h);
  col=tono(ilumina(a,p,n,ao,m)+em);q=vec4(floor(fract(se*3.7+s2*5.1)*8.),0.,m==0||m==4?.62:m==3?.8:1.,clamp(W/(D*pix*7.),.3,1.15));
}`;
const F_TRAZO = CAB + `
in vec2 u;in vec3 col;flat in vec4 q;uniform sampler2D B;layout(location=0)out vec4 o;layout(location=1)out vec4 h;
void main(){vec3 b=texture(B,vec2(u.x,(q.x+.03+u.y*.94)/8.)).rgb;float a=b.r-.42-q.y*.55,f=max(fwidth(a),.02);a=clamp(a/f+.5,0.,1.);if(a<.06)discard;
  float t=(b.b-.5);o=vec4(clamp(col*(1.+t*.34*q.z)+t*.018,0.,1.),a);float bo=smoothstep(0.,.22,min(u.y,1.-u.y))*smoothstep(0.,.10,u.x)*smoothstep(1.,.72,u.x);h=vec4(.36+(b.g-.42)*.72*q.w*mix(.25,1.,bo),q.z,0,a);}`;
/* el fuego, las chispas y el humo: pinceladas sueltas, con su propia luz */
const V_FUEGO = CAB + `
layout(location=0)in vec4 a;layout(location=1)in vec4 b;layout(location=2)in vec4 c;layout(location=3)in vec4 d;uniform mat4 VP;uniform vec3 ojo;uniform float pix;out vec2 u;out vec3 col;flat out vec4 q;
void main(){int i=gl_VertexID;float s=float(i>>1)/${SEG}.*2.-1.,w=float(i&1)*2.-1.;vec3 V=normalize(ojo-a.xyz),t=normalize(b.xyz-V*dot(b.xyz,V)),n=cross(V,t);float D=length(ojo-a.xyz),W=max(b.w,D*pix*1.1),x=s*a.w;
  gl_Position=VP*vec4(a.xyz+t*x+n*(w*W+.5*d.x*x*x),1);u=vec2(s*.5+.5,w*.5+.5);vec3 k=c.rgb;k=k/(1.+k*.55)*1.28;col=pow(clamp(k,0.,1.),vec3(1./2.2));q=vec4(floor(d.y*7.99),(1.-c.a)*1.15,d.z,clamp(W/(D*pix*7.),.3,1.));}`;
const V_BASE = CAB + LUZ + `
layout(location=0)in vec3 ap;layout(location=1)in vec4 an;layout(location=2)in vec4 ac;uniform mat4 VP,M;uniform float hunde;out vec3 col;
void main(){vec3 n=normalize(mat3(M)*an.xyz),p=(M*vec4(dobla(ap),1)).xyz,em,a=quemado(ac.rgb*ac.rgb,ap,.5,em);int m=int(an.w*127.+.5);col=tono(ilumina(a*vec3(.62,.52,.50),p,n,.7,m)+em*.6);gl_Position=VP*vec4(p-n*hunde,1);}`;
const F_BASE = CAB + `in vec3 col;layout(location=0)out vec4 o;layout(location=1)out vec4 h;void main(){o=vec4(col,1);h=vec4(.36,1,0,1);}`;
const V_SOMBRA = CAB + `layout(location=0)in vec3 ap;uniform mat4 VP,M;void main(){gl_Position=VP*M*vec4(ap,1);}`, F_SOMBRA = CAB + `void main(){}`;
const V_FIN = CAB + `out vec2 u;void main(){u=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(u*2.-1.,0,1);}`;
const F_FIN = CAB + `
in vec2 u;out vec4 o;uniform sampler2D A,H;uniform vec2 t;uniform vec4 lam;uniform float relieve,esc,brillo,chispa;
float az(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float hh(vec2 q){return texture(H,q).r;}
void main(){vec2 e=esc/t,as=vec2(t.x/t.y,1.);vec3 c=texture(A,u).rgb;float g=texture(H,u).g;
  /* la llama es un palito de luz en la pantalla: lam = base y punta */
  vec2 ab=(lam.zw-lam.xy)*as,ap=(u-lam.xy)*as,v=ab*clamp(dot(ap,ab)/max(dot(ab,ab),1e-5),0.,1.)-ap;float R=length(v);
  vec2 lj=mix(vec2(-.45,.55),v/max(R,.10)*min(1.,R*3.),smoothstep(0.,.25,brillo));vec3 l=normalize(vec3(lj,.62));
  float tr=(sin(u.x*t.x/esc*1.55)*sin(u.y*t.y/esc*1.55))*.006;
  vec3 n=normalize(vec3((hh(u-vec2(e.x,0))-hh(u+vec2(e.x,0)))*relieve+tr,(hh(u-vec2(0,e.y))-hh(u+vec2(0,e.y)))*relieve+tr,1.));
  float r=.5+.5*min(max(dot(n,l),0.)/l.z,1.9);c=mix(c,c*r,g);
  float lu=dot(c,vec3(.3,.6,.1));c+=vec3(1.,.9,.7)*pow(max(dot(n,normalize(l+vec3(0,0,1))),0.),40.)*.14*lu*g*step(.02,length(n.xy));
  c+=brillo*mix(vec3(1.,.52,.17),vec3(1.,.80,.62),chispa)*(exp(-R*11.)*.15+exp(-R*3.6)*.09);
  vec2 w=u-.5;c*=1.-dot(w,w)*.7;c+=(az(u*t)-.5)*.014;o=vec4(c,1);}`;

const azar = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 };
const lim = (v, a, b) => v < a ? a : v > b ? b : v, sua = (a, b, v) => { v = lim((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v) };
/* ocho pinceladas distintas. Rojo: dónde hay pintura; verde: relieve; azul: tono */
function brochas(tira = false) {
  const w = 512, h = tira ? 128 : 96, K = tira ? 1 : 8, D = new Uint8Array(w * h * K * 4);
  for (let k = 0; k < K; k++) {
    const r = azar(91 + k * 7 + (tira ? 50 : 0)), N = 40, cer = Array.from({ length: N + 1 }, () => [r(), r(), .55 + r() * .4, r() * 9, .02 + r() * .10]), per = w / (tira ? 8 : 1);
    const R1 = Array.from({ length: 65 }, r); const ru = x => { const a = tira ? 32 : 64; x = ((x % a) + a) % a; const i = x | 0, f = x - i, s = f * f * (3 - 2 * f); return R1[i] * (1 - s) + R1[(i + 1) % a] * s };
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const v = y / (h - 1), s = x / w, i = v * N, a = i | 0, f = sua(.15, .85, i - a), A = cer[a], B = cer[Math.min(N, a + 1)], m = (p) => A[p] + (B[p] - A[p]) * f;
      const on = ru(s * (tira ? 32 : 7) + m(3)), on2 = ru(s * (tira ? 64 : 22) + m(3) * 2.3 + v * 3), e = Math.abs(v * 2 - 1), borde = 1 - sua(.74 + .12 * ru(s * (tira ? 32 : 9) + k), 1, e);
      let hay = borde, alto = m(0) * .62 + on2 * .22 + on * .16;
      if (!tira) { const ini = m(4) * .9 + .13 * e * e, fin = .58 + m(1) * .40 - .22 * e * e; hay *= sua(ini, ini + .10, s) * (1 - sua(fin - .26, fin + .03, s)); hay *= 1 - .55 * sua(.35, .95, s) * (1 - on2); alto += .16 * sua(.66, .80, e) * (1 - sua(.84, .98, e)) }
      else { hay = borde * .55 + .45 * (m(1) * .7 + on * .3); alto += .1 }
      const o = ((k * h + y) * w + x) * 4; D[o] = lim(hay, 0, 1) * 255; D[o + 1] = lim(alto, 0, 1) * 255; D[o + 2] = lim(.5 + (m(1) - .5) * .8 + (on - .5) * .35, 0, 1) * 255; D[o + 3] = 255;
    }
  }
  return { w, h: h * K, D };
}

export class Pintor {
  constructor(cv, ind, bin) {
    this.cv = cv; const g = this.g = cv.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'high-performance' }); if (!g) throw new Error('sin WebGL2'); this.tope = 1;
    const pr = (v, f) => { const P = g.createProgram(); for (const [t, s] of [[g.VERTEX_SHADER, v], [g.FRAGMENT_SHADER, f]]) { const h = g.createShader(t); g.shaderSource(h, s); g.compileShader(h); if (!g.getShaderParameter(h, g.COMPILE_STATUS)) throw new Error(g.getShaderInfoLog(h)); g.attachShader(P, h) } g.linkProgram(P); if (!g.getProgramParameter(P, g.LINK_STATUS)) throw new Error(g.getProgramInfoLog(P)); const u = {}; return { P, u: n => u[n] ??= g.getUniformLocation(P, n) } };
    this.pT = pr(V_TRAZO, F_TRAZO); this.pB = pr(V_BASE, F_BASE); this.pS = pr(V_SOMBRA, F_SOMBRA); this.pL = pr(V_FUEGO, F_TRAZO); this.pF = pr(V_FIN, F_FIN); this.O = {};
    const pon = (L, paso, div) => L.forEach(([i, c, t, n, f]) => { g.enableVertexAttribArray(i); g.vertexAttribPointer(i, c, t, n, paso, f); g.vertexAttribDivisor(i, div) });
    for (const k of ['mano', 'cerilla', 'fondo']) {
      const d = ind[k], o = this.O[k] = { n: d.trazos[1], tris: d.tris[1] }, buf = (T, a, l) => { const b = g.createBuffer(); g.bindBuffer(T, b); g.bufferData(T, new Uint8Array(bin, a, l), g.STATIC_DRAW) };
      o.vt = g.createVertexArray(); g.bindVertexArray(o.vt); buf(g.ARRAY_BUFFER, d.trazos[0], d.trazos[1] * 36); pon([[0, 3, g.FLOAT, false, 0], [1, 4, g.BYTE, true, 12], [2, 4, g.BYTE, true, 16], [3, 4, g.HALF_FLOAT, false, 20], [4, 4, g.UNSIGNED_BYTE, true, 28], [5, 4, g.UNSIGNED_BYTE, true, 32]], 36, 1);
      o.vb = g.createVertexArray(); g.bindVertexArray(o.vb); buf(g.ARRAY_BUFFER, d.verts[0], d.verts[1] * 20); buf(g.ELEMENT_ARRAY_BUFFER, d.tris[0], d.tris[1] * 2); pon([[0, 3, g.FLOAT, false, 0], [1, 4, g.BYTE, true, 12], [2, 4, g.UNSIGNED_BYTE, true, 16]], 20, 0);
    }
    this.nL = 1200; this.dL = new Float32Array(this.nL * 16); this.vL = g.createVertexArray(); g.bindVertexArray(this.vL); this.bL = g.createBuffer(); g.bindBuffer(g.ARRAY_BUFFER, this.bL); g.bufferData(g.ARRAY_BUFFER, this.dL.byteLength, g.DYNAMIC_DRAW); pon([0, 1, 2, 3].map(i => [i, 4, g.FLOAT, false, i * 16]), 64, 1);
    this.vv = g.createVertexArray(); g.bindVertexArray(null);
    { const b = brochas(), t = this.tB = g.createTexture(); g.bindTexture(g.TEXTURE_2D, t); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA8, b.w, b.h, 0, g.RGBA, g.UNSIGNED_BYTE, b.D); g.generateMipmap(g.TEXTURE_2D); for (const [a, v] of [[g.TEXTURE_MIN_FILTER, g.LINEAR_MIPMAP_LINEAR], [g.TEXTURE_MAX_LOD, 4], [g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE]]) g.texParameteri(g.TEXTURE_2D, a, v); const x = g.getExtension('EXT_texture_filter_anisotropic'); if (x) g.texParameterf(g.TEXTURE_2D, x.TEXTURE_MAX_ANISOTROPY_EXT, 4) }
    /* la sombra se mira de dos maneras: comparada (hay o no hay luz) y tal cual (cuánta carne atraviesa) */
    const n = this.nS = 1024, t = this.tS = g.createTexture(); g.bindTexture(g.TEXTURE_2D, t); g.texStorage2D(g.TEXTURE_2D, 1, g.DEPTH_COMPONENT24, n, n); for (const a of [g.TEXTURE_WRAP_S, g.TEXTURE_WRAP_T]) g.texParameteri(g.TEXTURE_2D, a, g.CLAMP_TO_EDGE); for (const a of [g.TEXTURE_MIN_FILTER, g.TEXTURE_MAG_FILTER]) g.texParameteri(g.TEXTURE_2D, a, g.NEAREST);
    const sa = (c, f) => { const s = g.createSampler(); g.samplerParameteri(s, g.TEXTURE_COMPARE_MODE, c); g.samplerParameteri(s, g.TEXTURE_COMPARE_FUNC, g.LEQUAL); for (const a of [g.TEXTURE_MIN_FILTER, g.TEXTURE_MAG_FILTER]) g.samplerParameteri(s, a, f); for (const a of [g.TEXTURE_WRAP_S, g.TEXTURE_WRAP_T]) g.samplerParameteri(s, a, g.CLAMP_TO_EDGE); return s }; this.sC = sa(g.COMPARE_REF_TO_TEXTURE, g.LINEAR); this.sZ = sa(g.NONE, g.NEAREST);
    this.fS = g.createFramebuffer(); g.bindFramebuffer(g.FRAMEBUFFER, this.fS); g.framebufferTexture2D(g.FRAMEBUFFER, g.DEPTH_ATTACHMENT, g.TEXTURE_2D, t, 0); g.drawBuffers([g.NONE]);
  }
  mide(w, h) {
    const g = this.g; if (this.w === w && this.h === h) return; this.w = this.cv.width = w; this.h = this.cv.height = h; for (const k of ['rA', 'rH', 'rZ']) this[k] && g.deleteRenderbuffer(this[k]); for (const k of ['tA', 'tH']) this[k] && g.deleteTexture(this[k]); for (const k of ['fM', 'fA', 'fH']) this[k] && g.deleteFramebuffer(this[k]);
    const s = Math.min(4, g.getParameter(g.MAX_SAMPLES)), rb = f => { const r = g.createRenderbuffer(); g.bindRenderbuffer(g.RENDERBUFFER, r); g.renderbufferStorageMultisample(g.RENDERBUFFER, s, f, w, h); return r }; this.rA = rb(g.RGBA8); this.rH = rb(g.RGBA8); this.rZ = rb(g.DEPTH_COMPONENT24);
    this.fM = g.createFramebuffer(); g.bindFramebuffer(g.FRAMEBUFFER, this.fM); g.framebufferRenderbuffer(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.RENDERBUFFER, this.rA); g.framebufferRenderbuffer(g.FRAMEBUFFER, g.COLOR_ATTACHMENT1, g.RENDERBUFFER, this.rH); g.framebufferRenderbuffer(g.FRAMEBUFFER, g.DEPTH_ATTACHMENT, g.RENDERBUFFER, this.rZ);
    const t = () => { const t = g.createTexture(); g.bindTexture(g.TEXTURE_2D, t); g.texStorage2D(g.TEXTURE_2D, 1, g.RGBA8, w, h); for (const a of [g.TEXTURE_MIN_FILTER, g.TEXTURE_MAG_FILTER]) g.texParameteri(g.TEXTURE_2D, a, g.LINEAR); for (const a of [g.TEXTURE_WRAP_S, g.TEXTURE_WRAP_T]) g.texParameteri(g.TEXTURE_2D, a, g.CLAMP_TO_EDGE); return t }, f = x => { const f = g.createFramebuffer(); g.bindFramebuffer(g.FRAMEBUFFER, f); g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.TEXTURE_2D, x, 0); return f };
    this.tA = t(); this.tH = t(); this.fA = f(this.tA); this.fH = f(this.tH);
  }
  /* e: {vista, proy, ojo, fov, gordo (separación entre pinceladas, en píxeles), esc, M (mano y cerilla), luces [[x,y,z,f] x3], sol (el centro de la llama), base y punta (de la llama), frio, chispa, brillo, quema, fuego [pinceladas]} */
  pinta(e) {
    const g = this.g, VP = mat.por(e.proy, e.vista), I = mat.de([1, 0, 0], [0, 1, 0], [0, 0, 1], [0, 0, 0]), cosas = [['fondo', I, 2], ['mano', e.M, 0], ['cerilla', e.M, 1]];
    const mira = v3.uni(v3.res(e.mano, e.sol)), SV = mat.por(mat.persp(2.5, 1, CERCA, LEJOS), mat.mira(e.sol, v3.sum(e.sol, mira), Math.abs(mira[1]) > .9 ? [0, 0, 1] : [0, 1, 0]));
    g.enable(g.DEPTH_TEST); g.depthMask(true); g.disable(g.CULL_FACE); g.disable(g.BLEND); g.disable(g.SAMPLE_ALPHA_TO_COVERAGE); g.viewport(0, 0, this.nS, this.nS); g.bindFramebuffer(g.FRAMEBUFFER, this.fS); g.clear(g.DEPTH_BUFFER_BIT);
    if (e.brillo > .003) { const p = this.pS; g.useProgram(p.P); g.uniformMatrix4fv(p.u('VP'), false, SV); g.uniformMatrix4fv(p.u('M'), false, e.M); g.bindVertexArray(this.O.mano.vb); g.drawElements(g.TRIANGLES, this.O.mano.tris, g.UNSIGNED_SHORT, 0) }
    g.bindFramebuffer(g.FRAMEBUFFER, this.fM); g.viewport(0, 0, this.w, this.h); g.drawBuffers([g.COLOR_ATTACHMENT0, g.COLOR_ATTACHMENT1]); g.clearColor(.02, .02, .03, 1); g.clear(g.COLOR_BUFFER_BIT | g.DEPTH_BUFFER_BIT);
    [[this.tS, this.sC], [this.tB, null], [this.tS, this.sZ]].forEach(([t, s], i) => { g.activeTexture(g.TEXTURE0 + i); g.bindTexture(g.TEXTURE_2D, t); g.bindSampler(i, s) });
    const pix = 2 * Math.tan(e.fov / 2) / this.h * (e.esc || 1), pon = p => { g.useProgram(p.P); g.uniform1i(p.u('S'), 0); g.uniform1i(p.u('B'), 1); g.uniform1i(p.u('Z'), 2); g.uniformMatrix4fv(p.u('SVP'), false, SV); g.uniformMatrix4fv(p.u('VP'), false, VP); g.uniform3fv(p.u('ojo'), e.ojo); g.uniform3fv(p.u('sol'), e.sol); g.uniform4fv(p.u('luces'), e.luces.flat()); g.uniform1f(p.u('frio'), e.frio); g.uniform1f(p.u('chispa'), e.chispa); g.uniform4fv(p.u('quema'), e.quema); g.uniform1f(p.u('pix'), pix) };
    g.enable(g.POLYGON_OFFSET_FILL); g.polygonOffset(2, 8); let p = this.pB; pon(p); for (const [k, M, o] of cosas) { g.uniform1i(p.u('obj'), o); g.uniformMatrix4fv(p.u('M'), false, M); g.uniform1f(p.u('hunde'), o === 2 ? .6 : o ? .012 : .035); g.bindVertexArray(this.O[k].vb); g.drawElements(g.TRIANGLES, this.O[k].tris, g.UNSIGNED_SHORT, 0) }
    g.disable(g.POLYGON_OFFSET_FILL); g.enable(g.SAMPLE_ALPHA_TO_COVERAGE); p = this.pT; pon(p);
    for (const [k, M, o] of cosas) { g.uniform1i(p.u('obj'), o); g.uniformMatrix4fv(p.u('M'), false, M); g.uniform1f(p.u('gordo'), e.gordo * (o === 2 ? 2.6 : o ? .7 : 1.6)); g.uniform1f(p.u('ancho'), o === 2 ? 6 : 1); g.bindVertexArray(this.O[k].vt); g.drawArraysInstanced(g.TRIANGLE_STRIP, 0, (SEG + 1) * 2, Math.round(this.O[k].n * this.tope)) }
    const n = Math.min(this.nL, e.fuego.length); if (n) { for (let i = 0; i < n; i++) { const q = e.fuego[i], d = this.dL, j = i * 16; d[j] = q.p[0]; d[j + 1] = q.p[1]; d[j + 2] = q.p[2]; d[j + 3] = q.L; d[j + 4] = q.t[0]; d[j + 5] = q.t[1]; d[j + 6] = q.t[2]; d[j + 7] = q.W; d[j + 8] = q.c[0]; d[j + 9] = q.c[1]; d[j + 10] = q.c[2]; d[j + 11] = q.pr; d[j + 12] = q.k || 0; d[j + 13] = q.s; d[j + 14] = q.r ?? .5 }
      p = this.pL; pon(p); g.depthMask(false); g.bindVertexArray(this.vL); g.bindBuffer(g.ARRAY_BUFFER, this.bL); g.bufferSubData(g.ARRAY_BUFFER, 0, this.dL, 0, n * 16); g.drawArraysInstanced(g.TRIANGLE_STRIP, 0, (SEG + 1) * 2, n); g.depthMask(true) }
    for (const i of [0, 1, 2]) g.bindSampler(i, null); g.disable(g.SAMPLE_ALPHA_TO_COVERAGE); g.disable(g.DEPTH_TEST); g.bindVertexArray(this.vv);
    g.bindFramebuffer(g.READ_FRAMEBUFFER, this.fM); for (const [a, f] of [[g.COLOR_ATTACHMENT0, this.fA], [g.COLOR_ATTACHMENT1, this.fH]]) { g.readBuffer(a); g.bindFramebuffer(g.DRAW_FRAMEBUFFER, f); g.blitFramebuffer(0, 0, this.w, this.h, 0, 0, this.w, this.h, g.COLOR_BUFFER_BIT, g.NEAREST) }
    g.bindFramebuffer(g.FRAMEBUFFER, null); g.viewport(0, 0, this.w, this.h); const q = this.pF; g.useProgram(q.P); g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D, this.tA); g.activeTexture(g.TEXTURE1); g.bindTexture(g.TEXTURE_2D, this.tH); g.uniform1i(q.u('A'), 0); g.uniform1i(q.u('H'), 1);
    const pt = c => { const L = [0, 1, 3].map(r => VP[r] * c[0] + VP[4 + r] * c[1] + VP[8 + r] * c[2] + VP[12 + r]); return [L[0] / L[2] * .5 + .5, L[1] / L[2] * .5 + .5] }; g.uniform4f(q.u('lam'), ...pt(e.base), ...pt(e.punta)); g.uniform1f(q.u('brillo'), e.brillo); g.uniform1f(q.u('chispa'), e.chispa); g.uniform2f(q.u('t'), this.w, this.h); g.uniform1f(q.u('relieve'), 1.5); g.uniform1f(q.u('esc'), Math.max(1, (e.esc || 1) * .8)); g.drawArrays(g.TRIANGLES, 0, 3);
  }
}
