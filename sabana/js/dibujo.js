// WebGL 2. Pasadas: la cámara en pequeño (para la luz que atraviesa), la sombra, el fondo contigo, el maniquí, la tela y el agua.
import { GRUESO, ANCHO, ALTO } from './sabana.js';
const CAB = `#version 300 es
precision highp float; precision highp int; precision highp sampler2DShadow;
`;
const COMUN = `
uniform vec2 uMedia, uRes; uniform float uD, uNoche, uT, uAbre, uContra, uMad;
uniform vec3 uL, uClave, uIzq, uDer, uArr, uFocoP, uFocoD; uniform vec3 uOjoI, uOjoD; uniform vec2 uOjoEje;
uniform mat4 uSM; uniform sampler2D uSil, uMini; uniform sampler2DShadow uSombra; uniform float uGrano; uniform vec4 uRec; uniform float uGira; uniform vec3 uCoro;
`, FRA = `
const float G=${GRUESO.toFixed(3)};
float azar(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
vec2 aPlano(vec2 s){return vec2(s.x*2.-1.,1.-s.y*2.)*uMedia;}          // pantalla (0..1, y abajo) a metros en z=0
vec2 aPant(vec3 p){vec2 q=p.xy*uD/(uD-p.z)/uMedia;return vec2(q.x*.5+.5,.5-q.y*.5);}
vec2 aVid(vec2 s){return (s-.5)*uRec.xy+.5+uRec.zw;}                     // de la pantalla a la imagen de la cámara
vec3 mini(vec2 s,float l){vec2 v=aVid(s);float a=smoothstep(.0,.12,-v.y);vec3 c=textureLod(uMini,clamp(v,.01,.99),mix(l,5.,a)).rgb;return mix(c,vec3(dot(c,vec3(.3,.6,.1))),a*.85);}
// fuera de la imagen no hay silueta, salvo por debajo, donde el cuerpo sigue, y por arriba, donde la coronilla se completa con un círculo (uCoro)
float sil(vec2 s){vec2 v=aVid(s),f=max(max(-v,v-1.),0.);if(v.y>1.)f.y=0.;v.x=mix(v.x,1.-v.x,uGira);if(uMad>.5){v=s;f=vec2(0);}float d=(texture(uSil,v).r-.5)*.4-length(f/abs(uRec.xy)*uMedia*2.);if(v.y<0.&&uMad<.5)d=max(uCoro.z-length(aPlano(s)-uCoro.xy),-.2);return d;}
vec3 lin(vec3 c){return pow(c,vec3(2.2));}
vec3 sal(vec3 c){c=max(c,0.);c=mix(c,1.-exp(-c*1.25),smoothstep(.55,1.2,c));return pow(c,vec3(.4545));}
float luzEn(vec3 p,vec3 n,float r){vec4 q=uSM*vec4(p+n*.012,1.);q.xyz=q.xyz/q.w*.5+.5;if(any(lessThan(q.xy,vec2(.002)))||any(greaterThan(q.xy,vec2(.998))))return 1.;q.z-=.0016;
  float a=azar(gl_FragCoord.xy)*6.28,s=texture(uSombra,q.xyz);vec2 e=vec2(cos(a),sin(a))*r;s+=texture(uSombra,vec3(q.xy+e,q.z))+texture(uSombra,vec3(q.xy-e,q.z))+texture(uSombra,vec3(q.xy+vec2(-e.y,e.x),q.z))+texture(uSombra,vec3(q.xy+vec2(e.y,-e.x),q.z));return s*.2;}
vec3 foco(vec3 p,out vec3 l){vec3 d=uFocoP-p;float r=length(d);l=d/r;r*=1.45/uD;float c=dot(-l,uFocoD);float h=smoothstep(.925,.985,c)*.75+smoothstep(.985,.999,c)*.55+smoothstep(.7,.95,c)*.06;return vec3(1.,.93,.8)*h*.52/(r*r+.3);}
vec3 ambiente(vec3 n){return (mix(uIzq,uDer,n.x*.5+.5)*(.62+.2*n.z)+uArr*max(0.,n.y)*.42)*mix(vec3(1),vec3(.03,.045,.085),uNoche);}
// los agujeros de los ojos: menos de 1, dentro
float ojo(vec2 p){float m=9.;for(int i=0;i<2;i++){vec3 o=i==0?uOjoI:uOjoD;vec2 q=p-o.xy;q=vec2(dot(q,vec2(uOjoEje.y,-uOjoEje.x)),dot(q,uOjoEje));float a=atan(q.y,q.x),w=1.+.03*sin(a*2.+float(i)*2.)+.012*sin(a*9.+float(i)*5.);m=min(m,length(q/vec2(.0215,.0255))/(o.z*w*max(uAbre,.001)));}return uAbre<.02?9.:m;}
`;
const POS = `
uniform highp sampler2D uPos; uniform sampler2D uPro; uniform ivec2 uN; uniform int uS;
vec4 lee(int i,int j){return texelFetch(uPos,ivec2(clamp(i,0,uN.x-1),clamp(j,0,uN.y-1)),0);}
`;
const pantalla = `vec4 pro(vec3 p){float w=(uD-p.z)/uD;return vec4(p.xy/uMedia,-p.z*.45*w,w);}`;
const TELA_V = CAB + COMUN + POS + pantalla + `
out vec3 vP,vU,vV;out vec2 vM;out float vH;out vec4 vA;
vec4 pes(float t){float s=1.-t;return vec4(s*s*s,3.*t*t*t-6.*t*t+4.,3.*s*s*s-6.*s*s+4.,t*t*t)/6.;}
vec4 der(float t){float s=1.-t;return vec4(-s*s,3.*t*t-4.*t,-3.*s*s+4.*s,t*t)*.5;}
void main(){int nx=(uN.x-1)*uS+1;ivec2 g=ivec2(gl_VertexID%nx,gl_VertexID/nx);ivec2 c=min(g/uS,uN-2);vec2 t=vec2(g-c*uS)/float(uS);
  vec4 a=pes(t.x),b=pes(t.y),da=der(t.x),db=der(t.y),P=vec4(0);vec3 U=vec3(0),V=vec3(0);
  for(int j=0;j<4;j++){vec4 f=vec4(0);vec3 h=vec3(0);for(int i=0;i<4;i++){vec4 q=lee(c.x+i-1,c.y+j-1);f+=q*a[i];h+=q.xyz*da[i];}P+=f*b[j];U+=h*b[j];V+=f.xyz*db[j];}
  vP=P.xyz;vH=P.w;vU=U;vV=V;vM=(vec2(c)+t)/vec2(uN-1)*vec2(${ANCHO},${ALTO});vA=texture(uPro,(vec2(c)+t+.5)/vec2(uN));gl_Position=pro(vP);}`;
const TELA_F = CAB + COMUN + FRA + `
in vec3 vP,vU,vV;in vec2 vM;in float vH;in vec4 vA;out vec4 o;uniform sampler2D uArru,uVid;
void main(){
  vec2 s=gl_FragCoord.xy/uRes;s.y=1.-s.y;vec2 pl=aPlano(s);float d=sil(s),agua=vA.x;
  float al=1.;if(vP.z<.02)al*=1.-smoothstep(-.004,.006,d)*smoothstep(.02,0.,vP.z);
  float e=vP.z>0.?ojo(pl):9.;al*=smoothstep(.96,1.04,e);if(al<.02)discard;
  vec3 T=normalize(vU),B=normalize(vV),N=normalize(cross(T,B)),V=normalize(vec3(0,0,uD)-vP);if(dot(N,V)<0.)N=-N;vec3 N0=N;
  // arrugas finas donde la tela se encoge, los dobleces de haber estado en el armario y el dobladillo
  vec4 a=texture(uArru,vM*1.7),b=texture(uArru,vM.yx*4.3+.37);float ar=max(vA.y,vA.z);
  vec2 g=(a.xy-.5)*(.34+1.5*ar)*(1.-.3*agua)+(b.xy-.5)*(.2+.5*ar);
  vec2 c=vM/vec2(${(ANCHO / 4).toFixed(4)},${(ALTO / 4).toFixed(4)});vec2 k=(fract(c+.5)-.5)*vec2(${(ANCHO / 4).toFixed(4)},${(ALTO / 4).toFixed(4)});g+=k/.006*exp(-k*k/(2.*.006*.006))*.24*(1.-agua);
  vec2 or=min(vM,vec2(${ANCHO},${ALTO})-vM);float bo=min(or.x,or.y),dob=1.-smoothstep(.0215,.023,bo),pes=smoothstep(.0016,.0004,abs(bo-.0195))*step(.4,fract((or.x<or.y?vM.y:vM.x)*150.));
  g+=(or.x<or.y?vec2(1,0):vec2(0,1))*smoothstep(.003,.0,abs(bo-.0225))*.5;
  N=normalize(N-(T*g.x+B*g.y)*1.05);
  vec3 alb=mix(vec3(.9,.885,.86),vec3(.62,.64,.655),agua*.75)*(.97+.05*b.z);
  float ao=clamp(1.-max(0.,vH)*5.,.16,1.)*(vP.z<0.?.72:1.);
  float som=luzEn(vP,N0,.0035),nl=dot(N,uL);
  vec3 dia=ambiente(N)*ao+uClave*(1.-uNoche)*(max(0.,nl*.92+.08)*som);
  // a contraluz: lo que hay detrás entra por la tela, menos donde estás tú
  float yo=smoothstep(-.05,.055,d),fina=(1.-.45*dob)*(.55+.45*ao);
  vec3 tras=mini(s+N.xy*.03,1.6);tras=tras*tras;
  vec3 pasa=tras*(1.-.86*yo)*(.22+.62*uContra)*(1.+.5*agua)*fina*mix(vec3(1.03,1.,.94),vec3(.05,.07,.12),uNoche);
  pasa+=uClave*(1.-uNoche)*max(0.,-nl)*.34*som*fina;
  vec3 col=alb*(dia+pasa);
  vec3 H=normalize(uL+V);float br=mix(18.,90.,agua);col+=uClave*(1.-uNoche)*pow(max(0.,dot(N,H)),br)*mix(.02,.5,agua)*som;
  if(uNoche>.01){vec3 l;vec3 f=foco(vP,l)*uNoche;float n=dot(N,l);col+=alb*f*(max(0.,n*.9+.1)*som*2.1+max(0.,-n)*.5*som)*(.35+.65*ao);col+=f*pow(max(0.,dot(N,normalize(l+V))),br)*mix(.03,.9,agua)*som;}
  col*=1.-.35*pes-.05*dob;
  // mojada y pegada, se te ve por debajo
  float q=max(0.,G-d),cz=sqrt(max(0.,G*G-q*q)),pega=agua*smoothstep(.055,.012,vP.z-cz)*smoothstep(0.,.02,d)*step(0.,vP.z);
  pega*=smoothstep(-.01,.09,aVid(s).y);if(pega>.01){vec3 piel=uMad>.5?vec3(.42,.22,.1):lin(texture(uVid,aVid(s+N.xy*.006)).rgb);col=mix(col,piel*(dia*.8+.25*(1.-uNoche)+.03)*1.25+col*.25,pega*.62);}
  float fl=smoothstep(1.3,1.02,e);col*=1.-.42*fl*(.6+.4*sin(atan(pl.y,pl.x)*90.));
  o=vec4(sal(col)+(azar(gl_FragCoord.xy+fract(uT)*91.)-.5)*uGrano,al);
}`;
const TODO_V = CAB + `out vec2 s;void main(){vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);s=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,.9999,1);}`;
// Donde no llega la cámara, la habitación sigue: el borde de la imagen, cada vez más desenfocado
const FONDO_F = CAB + COMUN + FRA + `in vec2 s;out vec4 o;uniform sampler2D uVid;
vec3 camara(vec2 s){vec2 v=aVid(s),f=max(max(-v,v-1.),0.);float l=max(f.x,f.y);vec3 c=texture(uVid,clamp(v,.002,.998)).rgb;vec2 b=min(v,1.-v);float dentro=smoothstep(0.,.05,min(uRec.w==0.&&abs(uRec.y)<=1.?1.:b.y,abs(uRec.x)<=1.001?1.:b.x));if(dentro>=1.)return c;
  float r=.03+l*.5;vec3 k=vec3(0);float a=azar(gl_FragCoord.xy)*.7,t=0.;bool ar=v.y<.06;if(ar)r+=.12;for(int i=0;i<16;i++){float g=(float(i)+.5)/16.,h=float(i)*2.4+a;vec2 q=clamp(v,.03,.97)+vec2(cos(h),sin(h))*sqrt(g)*r*(ar?vec2(4.,.7):vec2(1));q=clamp(q,.02,.98);
    float w=1.;if(ar){vec2 z=vec2(mix(q.x,1.-q.x,uGira),q.y);w=(1.-smoothstep(.4,.55,texture(uSil,z).r))*exp(-abs(q.x-v.x)*5.)+1e-4;}k+=textureLod(uMini,q,2.2+min(l*2.,1.)).rgb*w;t+=w;}k=pow(k/t,vec3(1./1.1)); // por arriba, solo pared
  if(ar&&uCoro.z>0.){float p=smoothstep(-.012,.012,uCoro.z-length(aPlano(s)-uCoro.xy));vec2 q=vec2(clamp(v.x,.02,.98),clamp(.006-v.y*.25,.006,.05));vec3 pelo=texture(uVid,q).rgb*.5+textureLod(uMini,vec2(q.x,.02),1.).rgb*.4;k=mix(k,pelo,p);} // y la coronilla, con el pelo del borde
  return mix(k*(1.-.35*smoothstep(0.,.6,l)),c,dentro);}
void main(){vec3 c=lin(camara(s));vec2 pl=aPlano(s);float d=sil(s),m=smoothstep(-.006,.008,d)*(1.-uMad);
  float q=max(0.,G-d),z=sqrt(max(0.,G*G-q*q));vec2 h=vec2(.012)/uMedia*.5;vec2 gr=vec2(sil(s+vec2(h.x,0))-sil(s-vec2(h.x,0)),sil(s-vec2(0,h.y))-sil(s+vec2(0,h.y)))/.024;
  vec3 n=normalize(vec3(-gr*q/G,z/G+.12)),P=vec3(pl*(uD-z)/uD,z),W=vec3(pl*(uD+.5)/uD,-.5);
  float e=ojo(pl),sY=mix(luzEn(P,vec3(0,0,1),.012),1.,smoothstep(1.1,.7,e)*.85),sP=luzEn(W,vec3(0,0,1),.03);
  float dia=mix(mix(.66,1.,sP),mix(.36,1.,sY),m);
  vec3 r=c*dia*mix(vec3(1),vec3(.022,.034,.07),uNoche);
  if(uNoche>.01){vec3 l,l2;vec3 f=foco(P,l),f2=foco(W,l2);vec3 k=pow(c,vec3(.8));r+=k*mix(f2*sP*.85,f*sY*(max(0.,dot(n,l))*1.5+.1),m)*uNoche*1.35;}
  if(e<1.15)r*=mix(uMad>.5?.05:.82,.12,smoothstep(.45,1.,e));
  o=vec4(sal(r)+(azar(gl_FragCoord.xy+fract(uT)*37.)-.5)*uGrano*uMad,1);}`;
const MAD_V = CAB + COMUN + pantalla + `layout(location=0)in vec4 v;uniform vec4 uA,uB;uniform vec3 uX,uY,uZ,uC;uniform int uModo;uniform mat4 uSM2;uniform bool uSom;out vec3 vP,vN,vO;
void main(){vec3 p,n;if(uModo==0){float r=mix(uA.w,uB.w,v.w);n=uX*v.x+uY*v.y+uZ*v.z;p=mix(uA.xyz,uB.xyz,v.w)+n*r;vO=vec3(v.x*r,v.y*r+v.w*length(uB.xyz-uA.xyz),v.z*r);}
  else{float y=v.y,t=y/.62;float an=mix(.185,.128,smoothstep(0.,.62,t))+.035*smoothstep(.62,1.,t);float ho=1.-smoothstep(.0,.1,.04-y);an*=sqrt(clamp((y+.045)/.1,0.,1.));float f=.08*sqrt(clamp((y+.045)/.09,0.,1.));p=vec3(v.x*an,-y,v.z*f-.01);n=normalize(vec3(v.x/an,.55*(1.-smoothstep(-.04,.09,y)),v.z/f)*vec3(1.,9.,1.)*vec3(1.,.9,1.));vO=p;p=uC+uX*p.x+uY*p.y+uZ*p.z;n=uX*n.x+uY*n.y+uZ*n.z;}
  vP=p;vN=n;gl_Position=uSom?uSM2*vec4(p,1.):pro(p);}`;
const MAD_F = CAB + COMUN + FRA + `in vec3 vP,vN,vO;out vec4 o;
void main(){vec3 N=normalize(vN),V=normalize(vec3(0,0,uD)-vP);float r=length(vO.xz+vec2(.05,.02)+.008*sin(vO.y*22.))*150.,v=sin(r+sin(vO.y*31.)*1.3)*.5+.5;vec3 a=mix(vec3(.50,.27,.115),vec3(.66,.40,.19),v*.6+.25*azar(floor(vO.xz*900.)));
  float s=luzEn(vP,N,.004),nl=dot(N,uL),es=pow(max(0.,dot(N,normalize(uL+V))),38.);vec3 c=a*(ambiente(N)*.95+uClave*(1.-uNoche)*max(0.,nl)*s)+uClave*(1.-uNoche)*es*.2*s+ambiente(N)*pow(1.-max(0.,dot(N,V)),4.)*.3;
  if(uNoche>.01){vec3 l;vec3 f=foco(vP,l)*uNoche;c+=a*f*max(0.,dot(N,l))*s*2.1+f*pow(max(0.,dot(N,normalize(l+V))),38.)*.25*s;}
  vec2 p=gl_FragCoord.xy/uRes;p.y=1.-p.y;float e=ojo(aPlano(p));if(e<1.15&&vP.z>0.)c*=.03;o=vec4(sal(c),1);}`;
const SOM_V = CAB + POS + `uniform mat4 uSM;void main(){ivec2 g=ivec2(gl_VertexID%uN.x,gl_VertexID/uN.x);gl_Position=uSM*vec4(lee(g.x,g.y).xyz,1.);}`;
const NADA_F = CAB + `void main(){}`;
const COPIA_F = CAB + `in vec2 s;out vec4 o;uniform sampler2D uVid;void main(){o=vec4(pow(texture(uVid,vec2(s.x,1.-s.y)).rgb,vec3(1.1)),1);}`;
const GOTA_V = CAB + COMUN + pantalla + `layout(location=0)in vec4 g;layout(location=1)in vec4 w;out vec2 q;out vec3 vP;out float vF;
void main(){q=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;vec2 v=w.xy;float l=length(v);vec2 d=l>.01?v/l:vec2(0,1),n=vec2(-d.y,d.x);float r=g.w,L=r+min(.045,l*.01);vec3 p=g.xyz+vec3(d*q.y*L+n*q.x*r,0);vP=g.xyz;vF=w.w;gl_Position=pro(p);}`;
const GOTA_F = CAB + COMUN + FRA + `in vec2 q;in vec3 vP;in float vF;out vec4 o;void main(){float r=dot(q,q);if(r>1.)discard;vec3 n=vec3(q,sqrt(1.-r));vec2 s=gl_FragCoord.xy/uRes;s.y=1.-s.y;vec3 c=mini(s-q*.09,1.);c=c*c*mix(vec3(1),vec3(.05,.08,.15),uNoche);
  float b=pow(max(0.,dot(n,normalize(vec3(-.4,.7,.6)))),9.);vec3 l,f=foco(vP,l)*uNoche;c=c*(1.05+.5*n.y)+b*(uClave*(1.-uNoche)*1.3+f*3.)+f*.12+.02;o=vec4(sal(c),(.35+.6*b+.3*r)*vF);}`;

const cruz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], uni = a => { const l = Math.hypot(...a) || 1; return a.map(v => v / l); }, pto = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const por = (A, B) => { const C = new Float32Array(16); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) for (let k = 0; k < 4; k++) C[i * 4 + j] += A[k * 4 + j] * B[i * 4 + k]; return C; };
const mira = (o, a) => { const z = uni(o.map((v, i) => v - a[i])), x = uni(cruz([0, 1, .01], z)), y = cruz(z, x); return [x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -pto(x, o), -pto(y, o), -pto(z, o), 1]; };

export class Dibujo {
  constructor(lienzo) {
    this.lienzo = lienzo; const gl = this.gl = lienzo.getContext('webgl2', { antialias: true, alpha: false, powerPreference: 'high-performance' }); if (!gl) throw Error('sin webgl2');
    const prog = (v, f) => { const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(x)); gl.attachShader(p, x); } gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(p)); const u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); for (let i = 0; i < n; i++) { const k = gl.getActiveUniform(p, i).name; u[k] = gl.getUniformLocation(p, k); } return { p, u }; };
    this.P = { tela: prog(TELA_V, TELA_F), fondo: prog(TODO_V, FONDO_F), mad: prog(MAD_V, MAD_F), som: prog(SOM_V, NADA_F), copia: prog(TODO_V, COPIA_F), gota: prog(GOTA_V, GOTA_F) };
    const tex = (min, mag = min, wrap = gl.CLAMP_TO_EDGE) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, min); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, mag); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap); return t; };
    this.vacio = gl.createVertexArray(); this.tVid = tex(gl.LINEAR); this.tPos = tex(gl.NEAREST); this.tPro = tex(gl.LINEAR); this.tSil = tex(gl.LINEAR);
    this.tMini = tex(gl.LINEAR_MIPMAP_LINEAR, gl.LINEAR); gl.texStorage2D(gl.TEXTURE_2D, 6, gl.RGBA8, 48, 64); this.fMini = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, this.fMini); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, this.tMini, 0);
    this.tSom = tex(gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, 768, 768); this.fSom = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, this.fSom); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, this.tSom, 0); gl.drawBuffers([gl.NONE]); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    this.tArr = tex(gl.LINEAR_MIPMAP_LINEAR, gl.LINEAR, gl.REPEAT); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 256, 256, 0, gl.RGBA, gl.UNSIGNED_BYTE, arrugas(256)); gl.generateMipmap(gl.TEXTURE_2D);
    this.iTela = gl.createBuffer(); this.iSom = gl.createBuffer(); this.#palos(); this.#gotas();
    this.V = { luz: null, noche: 0, foco: [0, 0], ojos: 0 }; this.silB = null; this.fondoFijo = null;
  }
  #palos() { // una bola partida por la mitad (w: a qué extremo pertenece) y un busto
    const gl = this.gl, v = [], ix = [], n = 22, m = 14; for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) { const f = j < m / 2 ? j / (m - 1) * Math.PI * (m - 1) / m : j / m * Math.PI, a = i / n * 6.2832; v.push(Math.sin(f) * Math.cos(a), Math.cos(f), Math.sin(f) * Math.sin(a), f < 1.5708 ? 1 : 0); }
    const teje = (o, n, m) => { for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const k = o + j * (n + 1) + i; ix.push(k, k + 1, k + n + 1, k + 1, k + n + 2, k + n + 1); } }; teje(0, n, m); this.nBola = ix.length; const o = v.length / 4, M = 26; for (let j = 0; j <= M; j++) for (let i = 0; i <= n; i++) { const a = i / n * 6.2832; v.push(Math.cos(a), -.045 + .9 * (j / M) ** 1.6, Math.sin(a), 0); } teje(o, n, M); this.nTodo = ix.length;
    this.vMad = gl.createVertexArray(); gl.bindVertexArray(this.vMad); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(ix), gl.STATIC_DRAW); gl.bindVertexArray(null);
  }
  #gotas() { const gl = this.gl; this.vGota = gl.createVertexArray(); this.bGota = gl.createBuffer(); gl.bindVertexArray(this.vGota); gl.bindBuffer(gl.ARRAY_BUFFER, this.bGota); for (let i = 0; i < 2; i++) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 4, gl.FLOAT, false, 32, i * 16); gl.vertexAttribDivisor(i, 1); } gl.bindVertexArray(null); }
  mide(px) { const c = this.lienzo, w = Math.round(c.clientWidth * px), h = Math.round(c.clientHeight * px); if (c.width != w || c.height != h) { c.width = w; c.height = h; } }
  malla(t, S) { // los triángulos solo dependen de la malla
    if (this.mCols == t.cols && this.mS == S) return; const gl = this.gl; this.mCols = t.cols; this.mS = S; gl.bindVertexArray(this.vacio);
    const hace = (b, s) => { const nx = (t.cols - 1) * s + 1, ny = (t.rows - 1) * s + 1, I = new Uint32Array((nx - 1) * (ny - 1) * 6); let m = 0; for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) { const k = j * nx + i; I[m++] = k; I[m++] = k + 1; I[m++] = k + nx; I[m++] = k + 1; I[m++] = k + nx + 1; I[m++] = k + nx; } gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, b); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, I, gl.STATIC_DRAW); return m; };
    this.nTela = hace(this.iTela, S); this.nSom = hace(this.iSom, 1);
    const n = t.cols * t.rows; this.aPos = new Float32Array(n * 4); this.aPro = new Uint8Array(n * 4);
  }
  // E: { fuente, fw, fh, espejo, cubre y baja (dónde queda la imagen de la cámara), alto (metros que se ven), luz, noche, foco, focoAlto, ojos, cuerpo, tela, gotas, mad, t, S }
  pinta(E) {
    const gl = this.gl, { P } = this, W = this.lienzo.width, H = this.lienzo.height, A = W / H, my = E.alto / 2, mx = my * A, D = this.D = Math.max(1.15, my * 2.5), C = E.cuerpo, t = E.tela; this.media = [mx, my];
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    // texturas de este fotograma
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.tVid); if (!E.mad || this.fondoFijo != E.fuente) { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, E.fuente); this.fondoFijo = E.mad ? E.fuente : null; }
    const fa = E.fw / E.fh, rec = fa > A ? [A / fa, 1, 0, 0] : [1, fa / A, 0, 0]; if (E.cubre) { rec[0] = 1 / E.cubre[0]; rec[1] = 1 / E.cubre[1]; rec[3] = (.5 - E.baja) * rec[1]; } if (E.espejo) rec[0] *= -1; // de la pantalla a la imagen: escala y sitio
    this.malla(t, E.S); const { aPos, aPro } = this, n = t.cols * t.rows; for (let k = 0; k < n; k++) { aPos[k * 4] = t.x[k * 3]; aPos[k * 4 + 1] = t.x[k * 3 + 1]; aPos[k * 4 + 2] = t.x[k * 3 + 2]; aPos[k * 4 + 3] = t.hueco[k]; aPro[k * 4] = t.mojado[k] * 255; aPro[k * 4 + 1] = Math.min(1, t.arruga[k * 2]) * 255; aPro[k * 4 + 2] = Math.min(1, t.arruga[k * 2 + 1]) * 255; }
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, this.tPos); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, t.cols, t.rows, 0, gl.RGBA, gl.FLOAT, aPos);
    gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, this.tPro); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, t.cols, t.rows, 0, gl.RGBA, gl.UNSIGNED_BYTE, aPro);
    gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, this.tSil); const S = C.silueta;
    if (S) { const m = S.d.length; if (this.silB?.length != m) this.silB = new Uint8Array(m); const b = this.silB; for (let i = 0; i < m; i++) { const v = 127.5 + S.d[i] * 637.5; b[i] = v < 0 ? 0 : v > 255 ? 255 : v; } gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, S.w, S.h, 0, gl.RED, gl.UNSIGNED_BYTE, b); } else gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, 1, 1, 0, gl.RED, gl.UNSIGNED_BYTE, new Uint8Array(1));
    gl.activeTexture(gl.TEXTURE5); gl.bindTexture(gl.TEXTURE_2D, this.tArr);
    // la cámara en pequeño
    gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST); gl.bindVertexArray(this.vacio); gl.activeTexture(gl.TEXTURE4); gl.bindTexture(gl.TEXTURE_2D, null); gl.activeTexture(gl.TEXTURE6); gl.bindTexture(gl.TEXTURE_2D, null);
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.fMini); gl.viewport(0, 0, 48, 64); gl.useProgram(P.copia.p); gl.uniform1i(P.copia.u.uVid, 0); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.bindTexture(gl.TEXTURE_2D, this.tMini); gl.generateMipmap(gl.TEXTURE_2D);
    // la sombra: del sol de la habitación o de la linterna
    const L = uni(E.luz.dir), c = C.cabeza || [0, .1, 0], noche = E.noche, fo = [E.foco[0] * .35, E.foco[1] * .3 - .1, D * .8], fd = uni([E.foco[0] - fo[0], E.foco[1] - fo[1], -fo[2]]); let SM;
    if (noche < .5) { const q = [c[0], c[1] - .15, 0], r = 1.02; SM = por([1 / r, 0, 0, 0, 0, 1 / r, 0, 0, 0, 0, -1 / 1.8, 0, 0, 0, 0, 1], mira(q.map((v, i) => v + L[i] * 1e-3), q)); }
    else { const f = 1 / Math.tan(.62), a = .25, b = 5; SM = por([f, 0, 0, 0, 0, f, 0, 0, 0, 0, (a + b) / (a - b), -1, 0, 0, 2 * a * b / (a - b), 0], mira(fo, fo.map((v, i) => v + fd[i]))); }
    gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LESS); gl.bindFramebuffer(gl.FRAMEBUFFER, this.fSom); gl.viewport(0, 0, 768, 768); gl.clear(gl.DEPTH_BUFFER_BIT); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.5, 2);
    gl.useProgram(P.som.p); gl.uniform1i(P.som.u.uPos, 1); gl.uniform2i(P.som.u.uN, t.cols, t.rows); gl.uniformMatrix4fv(P.som.u.uSM, false, SM); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.iSom); gl.drawElements(gl.TRIANGLES, this.nSom, gl.UNSIGNED_INT, 0);
    // El ojo corrige el color de la luz y la tela blanca tiene que seguir pareciendo blanca: se queda con algo menos de la mitad del tono
    const Z = E.luz, gris = o => { const y = o[0] * .3 + o[1] * .6 + o[2] * .1; return o.map(v => y + (v - y) * .45); }, brillo = Math.max(.62, Math.min(2.4, .42 / (Z.tod[0] * .3 + Z.tod[1] * .6 + Z.tod[2] * .1 + .05))), cl = gris(Z.tod.map((v, i) => (v * .75 + Z.arr[i] * .75) * brillo * (1.42 - .75 * Z.contra) + .02)), am = o => gris(o.map((v, i) => (v * .7 + Z.tod[i] * .3) * brillo * (.47 - .06 * Z.contra) + .008));
    const oj = C.ojos, ej = C.arriba || [0, 1, 0], ver = o => o ? [o[0] * D / (D - o[2]), o[1] * D / (D - o[2]), 1] : [9, 9, 1], esp = E.mad ? ver : o => o ? [o[0], o[1], 1] : [9, 9, 1]; // en la cámara, los ojos ya vienen en pantalla
    const usa = q => { gl.useProgram(q.p); const u = q.u, f = (k, g, ...v) => { if (u[k]) gl[g](u[k], ...v); }; f('uMedia', 'uniform2f', mx, my); f('uRes', 'uniform2f', W, H); f('uD', 'uniform1f', D); f('uNoche', 'uniform1f', noche); f('uT', 'uniform1f', E.t % 1000); f('uAbre', 'uniform1f', E.ojos); f('uContra', 'uniform1f', Z.contra); f('uMad', 'uniform1f', E.mad ? 1 : 0); f('uL', 'uniform3f', ...L); f('uClave', 'uniform3f', ...cl); f('uIzq', 'uniform3f', ...am(Z.izq)); f('uDer', 'uniform3f', ...am(Z.der)); f('uArr', 'uniform3f', ...am(Z.arr)); f('uFocoP', 'uniform3f', ...fo); f('uFocoD', 'uniform3f', ...fd); f('uOjoI', 'uniform3f', ...esp(oj?.[0])); f('uOjoD', 'uniform3f', ...esp(oj?.[1])); f('uOjoEje', 'uniform2f', ej[0], ej[1]); f('uSM', 'uniformMatrix4fv', false, SM); f('uGrano', 'uniform1f', noche > .5 ? .035 : .018); f('uRec', 'uniform4f', ...rec); f('uGira', 'uniform1f', E.espejo ? 1 : 0); f('uCoro', 'uniform3f', ...(C.cabeza ? [C.cabeza[0] + ej[0] * .035, C.cabeza[1] + ej[1] * .035, C.hay ? .098 : -1] : [0, 0, -1]));
      f('uVid', 'uniform1i', 0); f('uPos', 'uniform1i', 1); f('uPro', 'uniform1i', 2); f('uSil', 'uniform1i', 3); f('uSombra', 'uniform1i', 4); f('uArru', 'uniform1i', 5); f('uMini', 'uniform1i', 6); return u; };
    if (E.mad) { usa(P.mad); this.#madera(C, true, SM); } gl.disable(gl.POLYGON_OFFSET_FILL);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, H); gl.activeTexture(gl.TEXTURE4); gl.bindTexture(gl.TEXTURE_2D, this.tSom); gl.clear(gl.DEPTH_BUFFER_BIT); gl.bindVertexArray(this.vacio);
    gl.depthMask(false); usa(P.fondo); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.depthMask(true);
    if (E.mad) { usa(P.mad); this.#madera(C, false, SM); gl.bindVertexArray(this.vacio); }
    const u = usa(P.tela); gl.uniform2i(u.uN, t.cols, t.rows); gl.uniform1i(u.uS, E.S); gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.iTela); gl.drawElements(gl.TRIANGLES, this.nTela, gl.UNSIGNED_INT, 0); gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE);
    if (E.gotas.n) { usa(P.gota); gl.bindVertexArray(this.vGota); gl.bindBuffer(gl.ARRAY_BUFFER, this.bGota); gl.bufferData(gl.ARRAY_BUFFER, E.gotas.datos.subarray(0, E.gotas.n * 8), gl.DYNAMIC_DRAW); gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, E.gotas.n); gl.depthMask(true); gl.disable(gl.BLEND); gl.bindVertexArray(this.vacio); }
  }
  #madera(C, som, SM) {
    const gl = this.gl, u = this.P.mad.u; gl.bindVertexArray(this.vMad); gl.uniform1i(u.uSom, som ? 1 : 0); gl.uniformMatrix4fv(u.uSM2, false, SM); gl.uniform1i(u.uModo, 0);
    const pon = (a, b, ra, rb) => { const y = uni([b[0] - a[0], b[1] - a[1], b[2] - a[2]]), x = uni(cruz(y, Math.abs(y[2]) > .9 ? [1, 0, 0] : [0, 0, 1])), z = cruz(x, y); gl.uniform4f(u.uA, ...a, ra); gl.uniform4f(u.uB, ...b, rb); gl.uniform3f(u.uX, ...x); gl.uniform3f(u.uY, ...y); gl.uniform3f(u.uZ, ...z); gl.drawElements(gl.TRIANGLES, this.nBola, gl.UNSIGNED_SHORT, 0); };
    const Q = {}; for (const q of C.palos) { Q[q.nombre] = q; if (!q.on || q.nombre.startsWith('cos') || q.nombre == 'hombros') continue; const k = q.nombre.startsWith('mano') ? .72 : .86, h = q.nombre == 'cuello' ? .62 : q.nombre == 'cabeza' ? .95 : k; const c = .16, corta = /brazo|ante/.test(q.nombre) ? [0, 1, 2].map(i => q.a[i] + (q.b[i] - q.a[i]) * c) : q.a, fin = /brazo|ante/.test(q.nombre) ? [0, 1, 2].map(i => q.b[i] - (q.b[i] - q.a[i]) * c) : q.b; pon(corta, fin, q.ra * h * (q.nombre == 'cabeza' ? .86 : 1), q.rb * h); }
    const bola = (p, r) => pon([p[0], p[1] - .001, p[2]], p, r, r); for (const l of ['I', 'D']) if (Q['brazo' + l].on) { bola(Q['brazo' + l].a, .056); bola(Q['ante' + l].a, .037); bola(Q['mano' + l].a, .027); }
    if (Q.hombros.on) { const a = Q.hombros.a, b = Q.hombros.b, x = uni([b[0] - a[0], b[1] - a[1], b[2] - a[2]]), y = uni([-x[1], x[0], 0]); gl.uniform1i(u.uModo, 1); gl.uniform3f(u.uC, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 0); gl.uniform3f(u.uX, ...x); gl.uniform3f(u.uY, ...y); gl.uniform3f(u.uZ, ...cruz(x, y)); gl.drawElements(gl.TRIANGLES, this.nTodo - this.nBola, gl.UNSIGNED_SHORT, this.nBola * 2); }
  }
  // De la pantalla (píxeles CSS) a metros, a la profundidad z, y al revés para toda la tela
  aMetros(px, py, z = 0) { const c = this.lienzo, k = (this.D - z) / this.D; return [(px / c.clientWidth * 2 - 1) * this.media[0] * k, (1 - py / c.clientHeight * 2) * this.media[1] * k, z]; }
  aPantalla(t) { const p = new Float32Array(t.n * 3), D = this.D, w = this.lienzo.clientWidth, h = this.lienzo.clientHeight; for (let k = 0; k < t.n * 3; k += 3) { const q = D / (D - t.x[k + 2]); p[k] = (t.x[k] * q / this.media[0] * .5 + .5) * w; p[k + 1] = (.5 - t.x[k + 1] * q / this.media[1] * .5) * h; p[k + 2] = -t.x[k + 2]; } return p; }
}

// Un dibujo de arrugas que se repite sin costuras: rg, hacia dónde cae; b, la altura
function arrugas(n) {
  const h = new Float32Array(n * n); let s = 7; const r = () => (s = s * 16807 % 2147483647) / 2147483647;
  for (let q = 0; q < 170; q++) { let x = r() * n, y = r() * n, a = r() * 6.28; const l = 20 + r() * 70, w = 2 + r() * r() * 9, f = (r() - .35) * (.4 + w * .09); for (let i = 0; i < l; i++) { a += (r() - .5) * .28; x += Math.cos(a); y += Math.sin(a); const e = f * Math.sin(i / l * 3.14), R = Math.ceil(w * 2); for (let v = -R; v <= R; v++) for (let u = -R; u <= R; u++) h[((y + v + 2 * n | 0) % n) * n + (x + u + 2 * n | 0) % n] += e * Math.exp(-(u * u + v * v) / (w * w)) / w; } }
  const o = new Uint8Array(n * n * 4), c = v => Math.max(0, Math.min(255, 127.5 + v * 260)); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const k = j * n + i; o[k * 4] = c(h[j * n + (i + 1) % n] - h[j * n + (i + n - 1) % n]); o[k * 4 + 1] = c(h[(j + 1) % n * n + i] - h[(j + n - 1) % n * n + i]); o[k * 4 + 2] = c(h[k] * .25); o[k * 4 + 3] = 255; }
  return o;
}
