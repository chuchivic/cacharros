/* El pintor. Cada pincelada está clavada en una superficie 3D (datos/, las hace el taller) y toma una sola luz, la de su centro.
   Su tamaño sale de `gordo`: de brochazo suelto a pincelada fina, sin saltos, porque las pinceladas van en orden progresivo.
   Pasadas: sombra de la lámpara, capa de debajo, pinceladas, estela y, al final, el relieve del óleo. */
import { MESA } from './punto.js';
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
precision highp float;precision highp int;precision highp sampler2DShadow;`;
/* la luz: dos lámparas cálidas, una sobre cada mitad de la pista, un contraluz frío y lo que rebota del suelo y de la mesa */
const LUZ = `
uniform sampler2DShadow S,S2;uniform mat4 SVP,SVP2;uniform vec3 foco,foco2,ojo;uniform float nivel,sesgo,sesgo2;
/* remo: el remolino (cuánto se han soltado, giro, hasta dónde llega el fuego, empujón). faro: cuánto alumbran las lámparas. rC: centro y fuerza de la luz del remolino. fue: la pelota en llamas y su fuerza */
uniform vec4 remo,rC,fue;uniform float faro;
vec3 fuegos(vec3 p,vec3 n,vec3 v){vec3 k=vec3(0);
  if(rC.w>.002){vec3 d=p-rC.xyz;float r=length(d),ba=.5+.5*sin(atan(n.y,n.x+1e-4)*2.+remo.y*1.6+r*1.2),ca=smoothstep(r*.75,r*1.05+.05,remo.z),di=.22+.78*max(dot(n,normalize(rC.xyz+vec3(-1.9,.8,-.3)-p)),0.)+1.1*pow(1.-max(dot(n,v),0.),2.);
    k+=mix(mix(vec3(.05,.17,.75),vec3(.24,.80,1.05),ba),mix(vec3(.72,.13,.03),vec3(1.30,.78,.26),ba),ca)*di*rC.w*1.9/(1.+r*r/11.);}
  if(fue.w>.002){vec3 l=fue.xyz-p;float r=dot(l,l);k+=vec3(1.7,.66,.15)*(.18+.82*max(dot(n,l/sqrt(r+.01)),0.))*fue.w*7./(1.+r/7.);}
  return k;}
float sombra(sampler2DShadow S,mat4 A,vec3 p,float ra){vec4 q=A*vec4(p,1);vec3 c=q.xyz/q.w*.5+.5;if(q.w<0.||any(lessThan(c,vec3(0)))||any(greaterThan(c,vec3(1))))return 1.;float s=0.;for(int i=0;i<5;i++){vec2 d=i==0?vec2(0):vec2(cos(float(i)*1.571+.6),sin(float(i)*1.571+.6))*ra;s+=texture(S,vec3(c.xy+d,c.z-.00025));}return s/5.;}
/* la mesa tapa la lámpara a lo que tiene debajo */
float mesa(vec3 p,vec3 F){if(p.y>${f(MESA.y - .1)})return 1.;vec3 d=F-p;vec3 h=p+d*((${f(MESA.y)}-p.y)/d.y);h.xz=mat2(${f(Math.cos(MESA.giro))},${f(-Math.sin(MESA.giro))},${f(Math.sin(MESA.giro))},${f(Math.cos(MESA.giro))})*h.xz;vec2 e=min(h.xz-vec2(${f(MESA.x[0])},${f(MESA.z[0])}),vec2(${f(MESA.x[1])},${f(MESA.z[1])})-h.xz);return 1.-smoothstep(-.35,.35,min(e.x,e.y));}
vec3 ilumina(vec3 a,vec3 p,vec3 n,float ao,int m){
  if(m==8)return vec3(1.6,1.32,.86)*nivel*(.05+.95*faro);
  /* el corte se ilumina como un dibujo: de frente y parejo */
  if(m>9&&m<15)return a*(vec3(1.,.80,.54)*1.35*ao+vec3(.03,.04,.06))*nivel;
  vec3 v=normalize(ojo-p);float br=m==4?.55:m==1?.30:m==2?.22:m==3?.16:m==0?.10:m==5?.06:m==18?.14:m==17?.08:m==16?.03:.0,du=m==4?70.:m==1?26.:m==2?22.:m==5?30.:18.;vec3 k=vec3(0),es=vec3(0),br7=vec3(0);
  if(faro>.01)for(int i=0;i<2;i++){vec3 F=i==0?foco:foco2,l=F-p;float D=length(l);l/=D;vec3 h=normalize(l+v);
    float cono=smoothstep(.10,.62,l.y),at=min(300./(D*D),1.9)*cono,en=m==0?.18:m>14?.10:.02,di=max((dot(n,l)+en)/(1.+en),0.);
    if(m==9)di=.35+.65*abs(dot(n,l));if(m==7)br7+=exp(-D/21.);if(at*di<.012)continue;
    float s=mesa(p,F);if(s>.01)s*=i==0?sombra(S,SVP,p+n*sesgo,.0016):sombra(S2,SVP2,p+n*sesgo2,.0012);
    k+=vec3(1.,.77,.47)*2.75*pow(di,1.15)*at*s;
    /* en la piel la frontera de la sombra se enrojece */
    if(m==0)k+=vec3(.30,.05,.015)*smoothstep(.0,.25,di)*smoothstep(.6,.2,di)*s*at;
    es+=vec3(1.,.86,.62)*br*pow(max(dot(n,h),0.),du)*s*at*1.6;}
  k*=faro;es*=faro;br7*=faro;
  /* a la goma, que mira hacia abajo, le llega lo que rebota del suelo */
  if(m==1)k+=vec3(.95,.66,.44)*(.55*max(-n.y,0.)*faro);
  float cie=.5+.5*n.y;vec3 am=mix(vec3(.066,.028,.018),vec3(.020,.025,.042),cie)*(.25+.75*ao);
  vec3 c3=normalize(vec3(.75,.42,-.62));float con=pow(1.-max(dot(n,v),0.),2.2)*max(dot(n,c3)+.25,0.);
  vec3 c=a*(k*mix(.55,1.,ao)+fuegos(p,n,v)*mix(.5,1.,ao)+am*(.35+.65*faro)*(m==7?.55:m>14?1.5:1.)+vec3(.16,.24,.40)*(.35+.65*faro)*(.16*max(dot(n,c3),0.)+(m<5||m>14?.75*con:0.))*ao)+es;
  if(m==7)c+=a*vec3(1.,.52,.20)*1.5*br7;
  return c*nivel;}
vec3 tono(vec3 c){c=c/(1.+c*.55)*1.28;return pow(clamp(c,0.,1.),vec3(1./2.2));}
`;
/* la goma y la pelota, deformadas. dA: pelota vista desde la goma (a lo largo, a lo ancho, alto del centro) y tope del hundimiento.
   dQ: estirón, hoyo que queda, altura y fase de la onda. plano: por dónde corta el corte */
const GOMA = `
uniform vec3 dC,dN,dT,dM;uniform vec4 dA,dQ,cX;uniform float plano;uniform int obj;
float hoyo(vec2 q){float r=length(q-dA.xy),b=min(max(dA.z-sqrt(max(.04-r*r,0.)),dA.w),.2),k=.0035,g=-k*log(1.+exp(-b/k));g=min(g,-dQ.y*exp(-r*r/.012));
  return g+dQ.z*cos(r*62.-dQ.w)*exp(-r*5.)*smoothstep(.0,.10,r)+.10*max(-dA.w,0.)*exp(-pow((r-.19)/.035,2.));}
vec3 dobla(vec3 p){vec3 e=p-dC;float z=dot(e,dN);vec2 q=vec2(dot(e,dT),dot(e,dM));float r=length(q-dA.xy),w=z>-.0172?1.:clamp((z+.038)/.0208,0.,1.),t=z>-.008?1.:z>-.0172?mix(.45,1.,(z+.0172)/.0092):.45*w;
  return p+dN*hoyo(q)*w+dT*dQ.x*t*exp(-max(r-.09,0.)/.05);}
vec3 normalG(vec3 p){vec3 e=p-dC;vec2 q=vec2(dot(e,dT),dot(e,dM));float h=.006;return normalize(dN-dT*(hoyo(q+vec2(h,0))-hoyo(q-vec2(h,0)))/(2.*h)-dM*(hoyo(q+vec2(0,h))-hoyo(q-vec2(0,h)))/(2.*h));}
vec3 aplasta(vec3 p,inout vec3 n){vec3 e=p-dC;float z=dot(e,dN),k=.006,x=(z-dA.w)/k;if(dA.w>=-.0002||x>30.)return p;float a=max(.2-dA.z+dA.w,0.),nz=dA.w+k*log(1.+exp(x));vec3 c=e-dN*z-dT*dA.x-dM*dA.y;
  n=normalize(mix(-dN,n,1.-1./(1.+exp(x))));return p+dN*(nz-z)+c*1.5*a*exp(-pow((nz-dA.w)/.10,2.));}
/* el corte: a: a lo largo; -z: hondura. Fuera de la hoja no hay nada */
vec3 encorte(vec3 a){return dC+dT*a.x+dM*(plano+a.y)+dN*a.z;}
vec3 cascara(vec3 a){float h=plano-dA.y,k=sqrt(max(.04-h*h,0.))/.2;return dC+dT*(dA.x+a.x*k)+dN*(dA.z+a.z*k)+dM*plano;}
float hoja(float x){vec2 b=(cX.xy+cX.zw*x)/vec2(.745,.78);return dot(b,b);}
bool cortado(vec3 p,int m){return m>0&&m<4&&dot(p-dC,dM)<plano;}`;
/* los huesos: cada pincelada del cuerpo cuelga de hasta cuatro. Ha: ahora; Hb: un momento antes, para saber hacia dónde corre */
const HUESOS = `
layout(location=6)in vec4 aj;layout(location=7)in vec4 aw;uniform vec4 Ha[72],Hb[72];uniform vec3 tinte[6];uniform vec4 lejos;
#define PENUMBRA(p) mix(1.,.16,lejos.w*smoothstep(1.7,4.2,length(p-lejos.xyz)))
#define FILA(H,r) (H[3*j.x+r]*aw.x+H[3*j.y+r]*aw.y+H[3*j.z+r]*aw.z+H[3*j.w+r]*aw.w)
`;
const V_TRAZO = CAB + LUZ + GOMA + `
layout(location=0)in vec3 ap;layout(location=1)in vec4 an;layout(location=2)in vec4 at;layout(location=3)in vec4 ah;layout(location=4)in vec4 ac;layout(location=5)in vec4 ae;
uniform mat4 VP,M;uniform vec3 vel,giro,cen,roce;uniform float pix,gordo,obtura,corte;uniform vec4 come;uniform vec3 via[24];uniform float fino;
/* cerca del contacto la pincelada se afina poco a poco */
float afina(float r){return mix(1.,.24+.76*smoothstep(.04,1.5,r),fino);}
float az(float n){return fract(sin(dot(ap,vec3(12.9,78.2,37.7))+n*4.13)*43758.5453);}
out vec2 u;out vec3 col;flat out vec4 q;out float fu;
void main(){gl_Position=vec4(2,2,2,1);col=vec3(0);u=vec2(0);q=vec4(0);fu=-1.;
  int i=gl_VertexID;float s=float(i>>1)/${SEG}.*2.-1.,w=float(i&1)*2.-1.;mat3 R=mat3(M);
  vec3 p=(M*vec4(ap,1)).xyz,n=normalize(R*an.xyz),t=normalize(R*at.xyz);int m=int(ae.x*255.+.5);float ao=ac.a;vec3 luzr=vec3(0),z=vel+cross(giro,p-cen);
#ifdef PIEL
  {ivec4 j=ivec4(aj*255.+.5);vec4 q=vec4(ap,1),a=FILA(Ha,0),b=FILA(Ha,1),c=FILA(Ha,2);p=vec3(dot(a,q),dot(b,q),dot(c,q));n=normalize(vec3(dot(a.xyz,an.xyz),dot(b.xyz,an.xyz),dot(c.xyz,an.xyz)));t=vec3(dot(a.xyz,at.xyz),dot(b.xyz,at.xyz),dot(c.xyz,at.xyz));t=normalize(t-n*dot(t,n));z=(p-vec3(dot(FILA(Hb,0),q),dot(FILA(Hb,1),q),dot(FILA(Hb,2),q)))*vel.x;}
#endif
#ifndef PIEL
  /* el remolino: parte de las pinceladas de la sala se suelta y gira alrededor del golpe, en embudo, con unos cuantos ojos.
     Después, la mitad estalla y la otra mitad se va detrás de la pelota, como la cola de un cometa, y cada una cae en su sitio cuando la pelota pasa por allí.
     come: cuánto se ha estirado el remolino en cola, por dónde va la pelota y cuánto queda de las huellas */
  if(obj==2&&remo.x>0.&&az(0.)<.46){float h=az(1.),cola=az(8.)<.40?1.:0.,m1=cola*smoothstep(h*.5,h*.5+.5,come.x),ret=mix(smoothstep(h*.6,h*.6+.4,come.x),smoothstep(0.,9.,come.y-max(-ap.x,0.)-h*16.),cola),k=smoothstep(h*.6,h*.6+.4,remo.x)*(1.-ret);if(k>0.){
    float h1=az(2.),h2=az(3.),h3=az(4.),h4=az(5.),ro=.34*exp(h1*2.75),fi=h2*6.2832,ba=.5+.5*sin(fi*2.+5.5*log(ro)+h4*1.1),gi=1.5/(.55+ro),luzo=0.,cu=ro;vec2 c,ta;
    if(h3<.40){float e=floor(h3/.40*11.),Rc=.34*exp((.20+.070*e)*2.75),f2=e*2.4+2.6+remo.y*1.5/(.55+Rc)+(1.-k)*2.2,r=sqrt(h1);cu=Rc*.27*r+.02;float a=fi+remo.y*2.6*(1.3-r);c=Rc*(1.+remo.w)*vec2(cos(f2),sin(f2))+cu*vec2(cos(a),sin(a));ta=vec2(-sin(a),cos(a));luzo=1.-smoothstep(.12,.62,r+h4*.14);ba=.35+.6*step(.5,fract(r*2.6+h4*.25));}
    else{float a=fi+remo.y*gi+(1.-k)*2.2;c=ro*(1.+remo.w)*vec2(cos(a),sin(a));ta=vec2(-sin(a),cos(a));}
    float ra=length(c);vec3 T=dC+vec3(c,.30+.50*ra+(h4-.5)*.22*ra),ho=p,ej=vec3(0);
    if(m1>0.){float g=pow(h1,1.4),f=g*22.98;int j=int(f);vec3 q=mix(via[j],via[j+1],f-float(j));ej=normalize(via[0]-via[23]+vec3(-1e-3,0,0));vec3 e1=normalize(cross(ej,vec3(0,1,.01))),e2=cross(ej,e1);float an=fi+g*11.+remo.y*1.2,rr=(.13+.95*g*(1.-.35*g))*(.30+.70*h4);T=mix(T,q-ej*.24+(e1*cos(an)+e2*sin(an))*rr,m1);ba=mix(ba,1.-g*1.15,m1);luzo*=1.-m1;luzo=max(luzo,m1*(1.-smoothstep(.0,.22,g)));}
p=mix(p,T,k*k*(3.-2.*k));vec3 V=ojo-p;float D=length(V);V/=D;
    float vu=4.*k*(1.-k)*(1.-.5*m1);t=mix(vec3(ta,0),normalize(T-ho),smoothstep(.1,.7,vu));t=mix(t,ej,m1*(1.-.6*vu));t=normalize(t-V*dot(t,V)+vec3(1e-4));vec3 b=cross(V,t),de=vec3(-c/max(ra,.01),0);
    float s2=ae.w,W=min(D*pix*gordo*(.30+.42*h4*h4),.30*cu+.02),L=min(W*(3.4+3.2*s2)*(1.+1.4*vu+1.2*m1),mix(.95*cu,1.6,m1)+vu*D*.2),x=s*L;W*=1.-.38*m1;if(m1>0.)W=min(W,mix(1.,.035+.16*pow(h1,1.4),m1));
    if(h3<.40){float a=atan(ta.y,ta.x);de=vec3(-sin(a),cos(a),0);}
    vec3 P=p+t*x+de*(x*x/(2.*max(cu,.05)))*(1.-smoothstep(.1,.6,vu))*(1.-m1)+b*w*W;gl_Position=VP*vec4(P,1);u=vec2(s*.5+.5,w*.5+.5);
    vec3 fr=mix(vec3(.006,.013,.070),vec3(.014,.085,.290),smoothstep(.1,.65,ba));fr=mix(fr,vec3(.085,.36,.44),smoothstep(.74,1.,ba)*.85);fr=mix(fr,vec3(1.,.72,.24),luzo);
    vec3 ca=mix(vec3(.085,.008,.012),vec3(.48,.060,.012),smoothstep(.05,.5,ba));ca=mix(ca,vec3(.95,.30,.030),smoothstep(.5,.85,ba));ca=mix(ca,vec3(1.,.60,.13),smoothstep(.86,1.,ba));ca=mix(ca,vec3(1.,.86,.50),luzo);if(h1*h2>.52&&luzo<.2)ca=vec3(.012,.050,.15);
    float fu2=max(m1,smoothstep(remo.z*1.02+.001,remo.z*.72,ra+h4*.12)),fre=exp(-pow((ra-remo.z*.86)/(.05+.06*ra),2.))*step(.001,remo.z)*(1.-m1);
    vec3 a=ac.rgb*ac.rgb*.5;a=mix(a,mix(fr,ca,fu2)*1.2*mix(mix(1.,.45,smoothstep(1.2,4.5,ra)),1.5,m1)+vec3(1.,.62,.20)*fre*.8,smoothstep(.0,.55,k))*(.82+.36*s2);col=tono(a);q=vec4(floor(h2*7.99),.10+.25*(1.-smoothstep(0.,.2,k)),1.,1.);return;}}
#endif
  if(obj==3&&ap.y>.5){if(abs(plano-dA.y)>.195)return;vec3 z=n;p=aplasta(cascara(ap),z)-dM*.001;n=-dM;t=normalize(dT*at.x+dN*at.z);}
  else if(obj==3){if(hoja(ap.x)>.985)return;p=dobla(encorte(ap));n=-dM;t=normalize(dT*at.x+dN*at.z);vec2 q=vec2(ap.x,plano);if(ap.z>-.018&&abs(at.z)>.5)t=normalize(t+dT*dQ.x*60.*exp(-max(length(q-dA.xy)-.09,0.)/.05));}
  else if(obj==0){if(cortado(p,m))return;if(m==1){vec3 e=p-dC;vec2 q=vec2(dot(e,dT),dot(e,dM));float r=length(q-dA.xy);n=normalG(p);ao*=mix(.22,1.,smoothstep(.0,.075,dA.z-sqrt(max(.04-r*r,0.))-hoyo(q)+smoothstep(.12,.2,r)*.05));p=dobla(p);t=normalize(t-n*dot(t,n));}}
  else if(obj==1){vec3 e=p-dC;if(dot(e,dM)<plano)return;float z=dot(e,dN);p=aplasta(p,n);t=normalize(t-n*dot(t,n));luzr=vec3(.62,.085,.035)*smoothstep(.26,.0,z)*max(-dot(n,dN),0.);}
  /* lo que cae fuera del cuadro no se ilumina: es lo que más ahorra de cerca */
  if(obj!=3){vec4 k=VP*vec4(p,1);float o=ah.x*8.+length(z)*obtura;if(k.w<-o||abs(k.x)>k.w*1.25+o*3.||abs(k.y)>k.w*1.25+o*3.)return;}
  vec3 V=ojo-p;float D=length(V);V/=D;
  /* con la pelota abierta se ve por dentro */
  if(obj==1&&plano>-.21&&dot(n,V)<0.){n=-n;ao=.34;luzr=vec3(.10,.045,.02);}
  float ve=dot(n,V);if(ve<-.12||ae.z<.02||ae.z<ae.y*.8)return;
  float se=ae.y,s2=ae.w,d=max(min(D*pix*gordo*afina(length(p-dC)),max(an.w*.508,D*pix*3.2)),ah.y),g=smoothstep(d*.72,d*1.12,ah.x);if(g<=0.)return;
  /* debajo, las primeras pinceladas, anchas; encima, las que van rellenando, cada vez más finas */
  float capa=clamp(ah.x/d,1.,2.7),W=d*(.42+.42*se)*pow(capa,.72)*mix(.5,1.,g),L=W*mix(6.2,3.0,(capa-1.)/1.7)*(.7+.7*s2);
  float kt=clamp(ah.z,-6.,30.),kb=clamp(ah.w,-6.,30.);W=min(W,1.05/max(kb,.01));L=min(L,min(1.15/max(kt,.01),max(an.w*.508*3.6,d*(obj==4?1.5:2.2))));if(m==7)L*=1.35;
  vec3 N=normalize(n+V*.45*(1.-max(ve,0.)));
  /* en el contorno la pincelada corre a lo largo del borde, como quien perfila */
  vec3 co=cross(n,V);float pe=smoothstep(.62,.18,ve)*((m<5||m>14)&&!(m==1&&obj==0)?1.:0.);if(pe>0.){co=normalize(co);t=normalize(mix(t,co*(dot(co,t)<0.?-1.:1.),pe));kt=mix(kt,max(kt,kb)*.6,pe);}t=normalize(t-N*dot(t,N));
  /* lo que corre se arrastra: la pincelada se alarga hacia atrás por donde ha venido */
  vec3 zz=z-V*dot(z,V);float ar=length(zz)*obtura,mo=smoothstep(.35,2.2,ar/max(L,.01)*2.);vec3 c0=p;
  if(ar>1e-4){vec3 zh=zz/max(length(zz),1e-5);t=normalize(mix(t*(dot(t,zh)<0.?-1.:1.),zh,mo));N=normalize(mix(N,V,mo*.8));t=normalize(t-N*dot(t,N));c0-=zh*ar*.5*(.2+1.1*s2);L+=ar*.5*(.4+.6*se);kt=mix(kt,0.,mo);}
  vec3 b=cross(N,t);float x=s*L,y=w*W+(se-.5)*.35*s*s*L*(1.-mo);
  vec3 P=c0+t*x+b*y-N*.5*(kt*x*x+kb*W*W*w*w*.9)+n*d*(.02+.05*fract(se*7.3+s2)+.10*(2.7-capa)/1.7)+V*d*.06;
  if(obj==1||obj==0&&m>0&&m<4)fu=plano-dot(P-dC,dM)+.002;
  /* que las patas no asomen por encima de la mesa */
  if(obj==2&&m!=8&&p.y<${f(MESA.y - .4)})P.y=min(P.y,${f(MESA.y - .36)});
  gl_Position=VP*vec4(P,1);u=vec2(s*.5+.5,w*.5+.5);
  vec3 a=ac.rgb*ac.rgb;
#ifndef PIEL
  /* el brochazo rojo que la goma le deja a la pelota al rozarla, y que luego gira con ella */
  if(obj==1&&roce.z>0.){float A=atan(ap.y,ap.x),me=.5*(roce.x+roce.y),la=.5*(roce.y-roce.x)+.30,x=abs(mod(A-me+3.14159,6.28318)-3.14159)-la-(az(11.)-.5)*.35,y=abs(ap.z)-.135-(az(12.)-.5)*.05;if(length(ap.xy)>.06)a=mix(a,vec3(.74,.055,.025),roce.z*step(max(x*.2,y),0.));}
#endif
#ifdef PIEL
  a*=(m==0?tinte[0]:tinte[m-14]*1.8)*PENUMBRA(p);
#endif
  vec3 oro=vec3(0);
#ifndef PIEL
  /* la huella: por donde pasó la pelota quedan pinceladas de oro */
  if(obj==2&&come.z>0.&&m!=8&&n.y>.8&&ap.y<${f(MESA.y + .1)}&&mesa(ap-vec3(0,.2,0),ap+vec3(0,24,0))+step(${f(MESA.y - .1)},ap.y)>.5){float g=-ap.x,q=come.y-g,ca=(ap.z-(g<0.?0.:g*g*.0022))/(3.2+g*.05);if(q>0.&&g>-9.&&az(9.)<(ap.y>${f(MESA.y - .1)}?.42:.22)*exp(-ca*ca)){oro=mix(vec3(.80,.26,.03),vec3(1.,.66,.20),az(10.))*come.z*smoothstep(0.,2.,q)*(.42+1.5*exp(-q/16.));a*=.4;}}
#endif
  float j=(se-.5)*.34,h=(s2-.5);a*=(1.+j)*vec3(1.+.16*h,1.,1.-.34*h);
  col=tono((ilumina(a,p,n,ao,m)+a*luzr+oro)*mix(.35,1.,smoothstep(.1,.9,ae.z)));
  q=vec4(floor(fract(se*3.7+s2*5.1)*8.),clamp(.8-ae.z,0.,1.)*1.05+corte+mo*.12,m==8?.3:1.,clamp(W/(D*pix*7.),.3,1.15));
}`;
const F_TRAZO = CAB + `
in vec2 u;in vec3 col;in float fu;flat in vec4 q;uniform sampler2D B;layout(location=0)out vec4 o;layout(location=1)out vec4 h;
void main(){if(fu>0.)discard;vec3 b=texture(B,vec2(u.x,(q.x+.03+u.y*.94)/8.)).rgb;float a=b.r-.42-q.y*.55,f=max(fwidth(a),.02);a=clamp(a/f+.5,0.,1.);if(a<.06)discard;
  float t=(b.b-.5);o=vec4(clamp(col*(1.+t*.34*q.z)+t*.018,0.,1.),a);float bo=smoothstep(0.,.22,min(u.y,1.-u.y))*smoothstep(0.,.10,u.x)*smoothstep(1.,.72,u.x);h=vec4(.36+(b.g-.42)*.72*q.w*mix(.25,1.,bo),q.z,0,a);}`;
const V_BASE = CAB + LUZ + GOMA + `
layout(location=0)in vec3 ap;layout(location=1)in vec4 an;layout(location=2)in vec4 ac;uniform mat4 VP,M;uniform float hunde;out vec3 col,lo;out float pr,fu;
void main(){mat3 R=mat3(M);vec3 n=normalize(R*an.xyz),p=(M*vec4(ap,1)).xyz,a=ac.rgb*ac.rgb;int m=int(an.w*127.+.5);pr=ac.a;lo=ap;fu=-1.;
#ifdef PIEL
  {ivec4 j=ivec4(aj*255.+.5);vec4 q=vec4(ap,1),A=FILA(Ha,0),B=FILA(Ha,1),C=FILA(Ha,2);p=vec3(dot(A,q),dot(B,q),dot(C,q));n=normalize(vec3(dot(A.xyz,an.xyz),dot(B.xyz,an.xyz),dot(C.xyz,an.xyz)));a*=(m==0?tinte[0]:tinte[m-14]*1.8)*PENUMBRA(p);}
#endif
  if(obj==3){vec3 z=n;if(ap.y>.5){fu=abs(plano-dA.y)-.195;p=aplasta(cascara(ap),z);}else{fu=hoja(ap.x)-.985;p=dobla(encorte(ap+vec3(0,.0006,0)));}n=-dM;}else if(obj==0){if(m>0&&m<4)fu=plano-dot(p-dC,dM);if(m==1){n=normalG(p);p=dobla(p);}}else if(obj==1){fu=plano-dot(p-dC,dM);p=aplasta(p,n);}
  col=tono(ilumina(a*vec3(.62,.52,.50),p,n,.7,m)*mix(.35,1.,smoothstep(.1,.9,ac.a)));gl_Position=VP*vec4(p-n*hunde,1);}`;
const F_BASE = CAB + `
in vec3 col,lo;in float pr,fu;uniform int obj;layout(location=0)out vec4 o;layout(location=1)out vec4 h;float az(vec3 p){return fract(sin(dot(floor(p),vec3(12.9,78.2,37.7)))*43758.5);}
void main(){if(fu>0.||pr<.62+.12*sin(lo.x*9.)*sin(lo.z*11.+lo.y*7.))discard;o=vec4(col*(obj==1&&!gl_FrontFacing?.42:1.),1);h=vec4(.36,1,0,1);}`;
const V_SOMBRA = CAB + `layout(location=0)in vec3 ap;uniform mat4 VP,M;void main(){vec4 p=M*vec4(ap,1);
#ifdef PIEL
  {ivec4 j=ivec4(aj*255.+.5);vec4 q=vec4(ap,1);p=vec4(dot(FILA(Ha,0),q),dot(FILA(Ha,1),q),dot(FILA(Ha,2),q),1);}
#endif
  gl_Position=VP*p;}`, F_SOMBRA = CAB + `void main(){}`;
/* la estela: una única pincelada. `x` del pincel va sujeta al camino recorrido, así que las cerdas no resbalan */
const V_ESTELA = CAB + LUZ + `
layout(location=0)in vec4 a;layout(location=1)in vec4 b;uniform mat4 VP;uniform vec3 cen;uniform float ancho;out vec2 u;out vec3 col;flat out vec4 q;out float ed,fu;
void main(){vec3 V=normalize(ojo-a.xyz),l=normalize(cross(b.xyz,V));float w=float(gl_VertexID&1)*2.-1.;ed=b.w;u=vec2(a.w,w*.5+.5);col=mix(vec3(.97,.90,.72),vec3(.80,.42,.16),smoothstep(0.,.75,ed))*mix(1.,.55,ed);q=vec4(0,0,1,1);
  gl_Position=VP*vec4(a.xyz+l*w*ancho*mix(1.,.62,ed)-V*.12,1);fu=.185-length(a.xyz-cen);}`;
const F_ESTELA = CAB + `
in vec2 u;in vec3 col;in float ed,fu;uniform sampler2D C;uniform float fuerza;layout(location=0)out vec4 o;layout(location=1)out vec4 h;
void main(){if(fu>0.)discard;vec3 b=texture(C,vec2(u.x*.22,u.y)).rgb;float bo=smoothstep(0.,.16,min(u.y,1.-u.y)),a=b.r*(.35+.65*bo)-(.18+ed*.70+(1.-fuerza)*.9),f=max(fwidth(a),.03);a=clamp(a/f+.5,0.,1.);if(a<.06)discard;
  o=vec4(col*(1.+(b.b-.5)*.5),a);h=vec4(.25+.7*b.g,1,0,a);}`;
/* lo que va por el aire: el frente de sonido (las primeras 150) y el polvo que salta de la goma */
const V_AIRE = CAB + `
uniform mat4 VP;uniform vec3 ojo,dC,dN,dT,dM;uniform vec4 dA;uniform float t,con,pix,plano;out vec2 u;out vec3 col;flat out vec4 q;out float fu;
float az(float n){return fract(sin(n*127.1+11.7)*43758.5453);}
void main(){gl_Position=vec4(2,2,2,1);u=vec2(0);col=vec3(0);q=vec4(0);fu=-1.;int i=gl_VertexID;float s=float(i>>1)/3.*2.-1.,w=float(i&1)*2.-1.,k=float(gl_InstanceID);vec3 c=dC+dT*dA.x,P,a,b;float W,L;
  if(gl_InstanceID<150){float R=3430.*t;if(t<=0.||R>9.)return;vec3 V=normalize(ojo-c);a=normalize(cross(V,dT));b=cross(V,a);float f=az(k)*6.2832,eco=floor(az(k+7.)*2.6);R-=eco*.16;if(R<.17)return;R*=1.+(az(k+3.)-.5)*.02;vec3 h=a*cos(f)+b*sin(f);if(dot(h,dN)<.02)return;vec3 g=-a*sin(f)+b*cos(f);
    W=.0045+.010*R*(1.-.25*eco);L=W*(6.+4.*az(k+5.));float x=s*L;P=c+h*(R-x*x/(2.*R))+g*x+h*w*W;col=mix(vec3(.93,.90,.80),vec3(.52,.62,.72),smoothstep(.15,2.,R))*(1.-.22*eco);q=vec4(floor(az(k+2.)*8.),smoothstep(.25,3.2,R)*1.0+eco*.12,.6,.8);
  }else{float sale=k<230.?.00012+az(k)*.0002:con-.00012*az(k),e=t-sale;if(e<=0.||e>.05)return;float f=az(k+1.)*6.2832,v=pow(az(k+2.),1.6)*(k<230.?20.:34.)+3.;vec3 h=dT*cos(f)+dM*sin(f),d=normalize(dN*(.35+az(k+4.)*1.2)+h*(.5+az(k+6.))+dT*.35);float r=.010*(1.-exp(-e/.010))*(.35+1.3*az(k+13.));
    P=c+h*(.06+.11*sqrt(az(k+8.)))+d*v*r+vec3(0,-49.*e*e,0);vec3 V=normalize(ojo-P);W=(.0011+.0030*pow(az(k+9.),3.));W=max(W,length(ojo-P)*pix*.9);L=W*(1.6+2.2*exp(-e/.0016));a=normalize(d-V*dot(d,V));b=cross(V,a);P+=a*s*L+b*w*W;col=mix(vec3(.98,.88,.66),vec3(.86,.40,.22),step(.72,az(k+10.)))*(.65+.4*az(k+11.));q=vec4(floor(az(k+2.)*8.),smoothstep(.018,.05,e)*.9-.35,.5,.6);}
  if(k>=150.&&(length(P-dC-dT*dA.x-dM*dA.y-dN*dA.z)<.2||dot(P-dC,dM)<plano))return;
  gl_Position=VP*vec4(P,1);u=vec2(s*.5+.5,w*.5+.5);}`;
/* los hilos: pinceladas curvas que rodean la pelota. Cuanto más gira, más largas; azules al llegar, de fuego cuando la goma le da la vuelta.
   gi: ángulo, giro (1 es a tope, con signo), fuerza y segundos que lleva volando */
const V_HILOS = CAB + `
uniform mat4 VP;uniform vec3 ojo,cen,vel;uniform vec4 gi;uniform float nivel,pix;out vec2 u;out vec3 col;flat out vec4 q;out float fu;
float az(float n){return fract(sin(n*91.7+3.1)*43758.5453);}
void main(){gl_Position=vec4(2,2,2,1);u=vec2(0);col=vec3(0);q=vec4(0);fu=-1.;int i=gl_VertexID;float s=float(i>>1)/27.,w=float(i&1)*2.-1.,k=float(gl_InstanceID),g=abs(gi.y),sg=gi.y<0.?-1.:1.;
  float h1=az(k),h2=az(k+31.),h3=az(k+57.),h4=az(k+83.),fz=gi.z*smoothstep(.0,.55,g);if(h4>fz)return;
  /* la cabeza (s = 1) va con la pelota; la cola se abre y se queda atrás */
  float ab=pow(g,.65)*(1.3+3.1*h2),co=1.-s,h=(h3-.5)*.30,ro=sqrt(max(.04-h*h,.001))*(1.05+1.15*h1*h1)+co*co*(.02+.12*h1)*(.4+g),A=k*2.39996+gi.x-sg*co*ab;
  vec3 c=cen-vel*min(gi.w,co*ab/735./max(g,.05))*.42,e=vec3(cos(A),sin(A),0),P=c+e*ro+vec3(0,0,h),V=normalize(ojo-P),t=normalize(vec3(-sin(A),cos(A),0)),b=normalize(cross(V,t));
  float W=max((.006+.020*h2*h2)*(.45+.55*h1+.5*g),length(ojo-P)*pix*1.3)*mix(.45,1.,s);
  P+=b*w*W;vec3 fr=mix(vec3(.10,.30,.78),vec3(.62,.90,.98),h3),ca=h3<.22?vec3(.93,.20,.07):h3<.66?vec3(1.,.60,.14):h3<.90?vec3(1.,.90,.60):vec3(.10,.24,.55);
  col=(sg<0.?fr:ca)*mix(.72,1.05,s)*nivel;q=vec4(floor(h2*7.99),.05+.30*h1,1.,1.);gl_Position=VP*vec4(P,1);u=vec2(1.-s,w*.5+.5);}`;
/* el roce por dentro: miles de pinceladas diminutas en el plano del corte, procedurales. Las de la goma se tumban y se encienden con lo que tira de la pelota;
   las de la pelota giran con ella, se quedan en puntos cuando se para y prenden desde el contacto hacia fuera; las últimas saltan por la rendija.
   fri: cuánto se ven, cuánto aprieta, cuánto tira (con signo) y a qué giro va. remo.y: el giro acumulado; fase: el reloj de pantalla */
const GRANOS = 15000, V_GRANO = CAB + GOMA + `
uniform mat4 VP;uniform vec3 ojo;uniform vec4 remo,fri;uniform float pix,fase;out vec2 u;out vec3 col;flat out vec4 q;out float fu;
uint hu;float az(){hu=hu*747796405u+2891336453u;uint x=((hu>>((hu>>28u)+4u))^hu)*277803737u;return float((x>>22u)^x)/4294967295.;}
vec3 brasa(float x){vec3 c=mix(vec3(.20,.012,.020),vec3(.74,.075,.018),smoothstep(0.,.34,x));c=mix(c,vec3(1.,.42,.05),smoothstep(.30,.62,x));return mix(c,vec3(1.,.93,.70),smoothstep(.60,1.,x));}
vec3 hielo(float x){vec3 c=mix(vec3(.018,.045,.20),vec3(.045,.23,.56),smoothstep(0.,.45,x));c=mix(c,vec3(.22,.62,.74),smoothstep(.40,.80,x));return mix(c,vec3(.86,.93,.86),smoothstep(.86,1.,x));}
void main(){gl_Position=vec4(2,2,2,1);u=vec2(0);col=vec3(0);q=vec4(0);fu=-1.;int i=gl_VertexID,k=gl_InstanceID;hu=uint(k)*2654435761u+977u;az();
  float s=float(i>>1)/3.*2.-1.,w=float(i&1)*2.-1.,h1=az(),h2=az(),h3=az(),h4=az(),h5=az(),h6=az(),tira=abs(fri.z),W,L,cu=0.;vec3 P,t,n;int gr=k%16;
  if(gr<4){
    /* la goma: más juntas cuanto más cerca del contacto */
    float x=dA.x+(h1<.5?-1.:1.)*.40*pow(h2,1.7),z=-.0008-.0365*h3,r=abs(x-dA.x),ro=length(vec2(r,z*1.6));if(hoja(x)>.97)return;
    float on=.5+.5*sin(ro*95.-fase*7.+h4*1.6),I=exp(-pow(r/(.075+.07*fri.y),2.))*(.30*fri.y+.85*tira)*(.62+.38*on)*mix(1.,.62,-z/.038);
    if(h5>fri.x*smoothstep(.03,.40,I+.10*exp(-r*9.)))return;
    P=dobla(encorte(vec3(x,-.004,z)));n=-dM;float ca=dQ.x*60.*exp(-max(r-.09,0.)/.05);t=normalize(mix(dT,normalize(dN+dT*ca*1.7),smoothstep(.004,.016,-z)));
    W=mix(.0011,.0026,smoothstep(.02,.30,r))*(.7+.6*h6);L=W*(2.2+5.5*tira*exp(-r*7.));col=brasa(clamp(I*1.15+(h4-.5)*.22,0.,1.));
  }else if(gr<15){
    /* la pelota: un disco entero que gira; cada una se hace pequeña al pasar por el contacto */
    float r=.190*sqrt(h1),A=h2*6.2832+remo.y*(.55+.5*(1.-r/.19))*1.25,g=abs(fri.w);vec2 c=r*vec2(cos(A),sin(A)),e=c-vec2(0,-.2);float dc=length(e),le=smoothstep(.02,.30,dc);
    if(h5>fri.x*mix(1.,.34,le))return;float ho=sqrt(max(.0361-r*r,0.))*h3*h3*.8;
    vec3 N0=dN;P=dC+dT*(dA.x+c.x)+dM*(plano-.004+ho)+dN*(dA.z+c.y);n=-dM;P=aplasta(P,N0);t=normalize(dT*-sin(A)+dN*cos(A));cu=1./max(r,.02);
    float ba=.5+.5*sin(A*2.+log(r+.03)*7.+h4*1.3),fr=.46*pow(clamp(fri.w,0.,1.),.75),ya=fri.w<=0.?0.:smoothstep(fr+.012,fr-.03,dc+(h4-.5)*.035),bo=fri.w<=0.?0.:exp(-pow((dc-fr)/.016,2.))*(1.-smoothstep(.30,.42,fr)),ro=exp(-pow(dc/(.030+.045*fri.y),2.))*tira;
    W=mix(.0013,.0068,le)*(.65+.7*h6);L=W*(1.05+5.6*pow(g,.6)*mix(.75,1.,le));
    col=mix(hielo(ba*.92+(h4-.5)*.2),brasa(.16+ba*.74+(h4-.5)*.2),ya);col=mix(col,vec3(1.,.90,.62),clamp(bo*.8,0.,1.));col=mix(col,brasa(clamp(.45+ro*.6+(h4-.5)*.2,0.,1.)),clamp(ro*1.5,0.,1.));col*=1.-.45*ho/.15;
  }else{
    /* lo que salta por la rendija, hacia donde tira la goma */
    float vi=fract(h1+fase*(.35+.55*h2)),di=dQ.x<0.?-1.:1.,x0=(h3-.5)*.17*sqrt(fri.y+.001),x=dA.x+x0+di*vi*(.05+.24*h4);if(h5>fri.x*tira*1.3||hoja(x)>.97)return;
    vec2 e=vec2(x,plano);float al=.0025+vi*vi*.075*h6;P=dC+dT*x+dM*(plano-.006)+dN*(hoyo(e)+al);n=-dM;t=normalize(dT*di+dN*vi*.55*h6);
    W=.0013*(1.-.5*vi)*(.7+.8*h2);L=W*(5.+9.*h3);col=brasa(1.-.62*vi);
  }
  vec3 V=ojo-P;float D=length(V);W=max(W,D*pix*1.15);L=max(L,W*1.05);vec3 b=normalize(cross(n,t));float x=s*L;
  P+=t*x+b*(w*W-(cu>0.?.5*cu*x*x:0.))-dM*.002*h6;gl_Position=VP*vec4(P,1);u=vec2(s*.5+.5,w*.5+.5);
  col=pow(clamp(col*(.88+.26*h6),0.,1.),vec3(.62));q=vec4(floor(h4*7.99),.02+.10*h3,1.,.8);}`;
const V_FIN = CAB + `out vec2 u;void main(){u=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(u*2.-1.,0,1);}`;
const F_FIN = CAB + `
in vec2 u;out vec4 o;uniform sampler2D A,H;uniform vec2 t;uniform vec3 lam;uniform float relieve,esc,luz,faro;
float az(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float hh(vec2 q){return texture(H,q).r;}
void main(){vec2 e=esc/t;vec3 c=texture(A,u).rgb;float g=texture(H,u).g;
  vec2 v=(lam.xy-u)*vec2(t.x/t.y,1.);vec3 l=normalize(vec3(v/max(length(v),.12)*min(1.,length(v)*2.6)*sign(lam.z+.001),.62));
  float tr=(sin(u.x*t.x/esc*1.55)*sin(u.y*t.y/esc*1.55))*.006;
  vec3 n=normalize(vec3((hh(u-vec2(e.x,0))-hh(u+vec2(e.x,0)))*relieve+tr,(hh(u-vec2(0,e.y))-hh(u+vec2(0,e.y)))*relieve+tr,1.));
  float r=.5+.5*min(max(dot(n,l),0.)/l.z,1.9);c=mix(c,c*r,g);
  float lu=dot(c,vec3(.3,.6,.1));c+=vec3(1.,.9,.7)*pow(max(dot(n,normalize(l+vec3(0,0,1))),0.),40.)*.16*lu*g*step(.02,length(n.xy));
  if(lam.z>0.){float R=length(v);c+=faro*vec3(1.,.62,.26)*(exp(-R*5.)*.30+exp(-R*1.5)*.10);}
  vec2 w=u-.5;c*=1.-dot(w,w)*.62;c=c*luz*mix(vec3(1.,.72,.5),vec3(1),luz)+(az(u*t)-.5)*.012;o=vec4(c,1);}`;

const azar = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 };
const lim = (v, a, b) => v < a ? a : v > b ? b : v, sua = (a, b, v) => { v = lim((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v) };
/* ocho pinceladas distintas, y una tira sin fin para la estela. Rojo: dónde hay pintura; verde: relieve; azul: tono */
function brochas(tira) {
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
    this.cv = cv; const g = this.g = cv.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'high-performance' }); if (!g) throw new Error('sin WebGL2');
    this.ind = ind; this.nivel = 1; this.tope = 1;
    const pr = (v, f) => { const P = g.createProgram(); for (const [t, s] of [[g.VERTEX_SHADER, v], [g.FRAGMENT_SHADER, f]]) { const h = g.createShader(t); g.shaderSource(h, s); g.compileShader(h); if (!g.getShaderParameter(h, g.COMPILE_STATUS)) throw new Error(g.getShaderInfoLog(h)); g.attachShader(P, h) } g.linkProgram(P); if (!g.getProgramParameter(P, g.LINK_STATUS)) throw new Error(g.getProgramInfoLog(P)); const u = {}; return { P, u: n => u[n] ??= g.getUniformLocation(P, n) } };
    const piel = v => v.replace(CAB, CAB + '\n#define PIEL\n' + HUESOS); this.pT = pr(V_TRAZO, F_TRAZO); this.pB = pr(V_BASE, F_BASE); this.pS = pr(V_SOMBRA, F_SOMBRA); this.pTh = pr(piel(V_TRAZO), F_TRAZO); this.pBh = pr(piel(V_BASE), F_BASE); this.pSh = pr(piel(V_SOMBRA), F_SOMBRA); this.pE = pr(V_ESTELA, F_ESTELA); this.pF = pr(V_FIN, F_FIN); this.pA = pr(V_AIRE, F_TRAZO); this.pG = pr(V_HILOS, F_TRAZO); this.pR = pr(V_GRANO, F_TRAZO);
    this.O = {};
    for (const k of ['brazo', 'cuerpo', 'pelota', 'quieto', 'sala', 'corte']) {
      const d = ind[k], o = this.O[k] = { n: d.trazos[1], tris: d.tris[1] }, buf = (T, a, l) => { const b = g.createBuffer(); g.bindBuffer(T, b); g.bufferData(T, new Uint8Array(bin, a, l), g.STATIC_DRAW); return b };
      const hu = k === 'cuerpo' ? 8 : 0; if (hu || k === 'brazo') { const v = new DataView(bin, d.trazos[0], d.trazos[1] * (36 + hu)); o.r = Float32Array.from({ length: d.trazos[1] >> 7 }, (_, i) => { const x = v.getUint16((i << 7) * (36 + hu) + 20, true), e = x >> 10; return e ? 2 ** (e - 15) * (1 + (x & 1023) / 1024) : x * 2 ** -24 }) }
      const pon = (L, paso, div) => L.forEach(([i, c, t, n, f]) => { g.enableVertexAttribArray(i); g.vertexAttribPointer(i, c, t, n, paso, f); g.vertexAttribDivisor(i, div) }), H = f => hu ? [[6, 4, g.UNSIGNED_BYTE, true, f], [7, 4, g.UNSIGNED_BYTE, true, f + 4]] : [];
      o.vt = g.createVertexArray(); g.bindVertexArray(o.vt); buf(g.ARRAY_BUFFER, d.trazos[0], d.trazos[1] * (36 + hu));
      pon([[0, 3, g.FLOAT, false, 0], [1, 4, g.BYTE, true, 12], [2, 4, g.BYTE, true, 16], [3, 4, g.HALF_FLOAT, false, 20], [4, 4, g.UNSIGNED_BYTE, true, 28], [5, 4, g.UNSIGNED_BYTE, true, 32], ...H(36)], 36 + hu, 1);
      o.vb = g.createVertexArray(); g.bindVertexArray(o.vb); buf(g.ARRAY_BUFFER, d.verts[0], d.verts[1] * (20 + hu)); buf(g.ELEMENT_ARRAY_BUFFER, d.tris[0], d.tris[1] * 2);
      pon([[0, 3, g.FLOAT, false, 0], [1, 4, g.BYTE, true, 12], [2, 4, g.UNSIGNED_BYTE, true, 16], ...H(20)], 20 + hu, 0);
    }
    this.nE = 90; this.dE = new Float32Array(this.nE * 16); this.vE = g.createVertexArray(); g.bindVertexArray(this.vE); this.bE = g.createBuffer(); g.bindBuffer(g.ARRAY_BUFFER, this.bE); g.bufferData(g.ARRAY_BUFFER, this.dE.byteLength, g.DYNAMIC_DRAW); for (const i of [0, 1]) { g.enableVertexAttribArray(i); g.vertexAttribPointer(i, 4, g.FLOAT, false, 32, i * 16) }
    this.vv = g.createVertexArray(); g.bindVertexArray(null);
    const tex = (b, rep) => { const t = g.createTexture(); g.bindTexture(g.TEXTURE_2D, t); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA8, b.w, b.h, 0, g.RGBA, g.UNSIGNED_BYTE, b.D); g.generateMipmap(g.TEXTURE_2D); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR_MIPMAP_LINEAR); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MAX_LOD, 4); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, rep ? g.REPEAT : g.CLAMP_TO_EDGE); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE); const x = g.getExtension('EXT_texture_filter_anisotropic'); if (x) g.texParameterf(g.TEXTURE_2D, x.TEXTURE_MAX_ANISOTROPY_EXT, 4); return t };
    this.tB = tex(brochas(false)); this.tC = tex(brochas(true), true);
    const n = this.nS = 2048; this.som = [0, 1].map(() => {
      const t = g.createTexture(); g.bindTexture(g.TEXTURE_2D, t); g.texStorage2D(g.TEXTURE_2D, 1, g.DEPTH_COMPONENT24, n, n); for (const [a, b] of [[g.TEXTURE_COMPARE_MODE, g.COMPARE_REF_TO_TEXTURE], [g.TEXTURE_COMPARE_FUNC, g.LEQUAL], [g.TEXTURE_MIN_FILTER, g.LINEAR], [g.TEXTURE_MAG_FILTER, g.LINEAR], [g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE]]) g.texParameteri(g.TEXTURE_2D, a, b);
      const f = g.createFramebuffer(); g.bindFramebuffer(g.FRAMEBUFFER, f); g.framebufferTexture2D(g.FRAMEBUFFER, g.DEPTH_ATTACHMENT, g.TEXTURE_2D, t, 0); g.drawBuffers([g.NONE]); return { t, f };
    });
  }
  mide(w, h) {
    const g = this.g; if (this.w === w && this.h === h) return; this.w = this.cv.width = w; this.h = this.cv.height = h; for (const k of ['rA', 'rH', 'rZ']) this[k] && g.deleteRenderbuffer(this[k]); for (const k of ['tA', 'tH']) this[k] && g.deleteTexture(this[k]); for (const k of ['fM', 'fA', 'fH']) this[k] && g.deleteFramebuffer(this[k]);
    const s = Math.min(4, g.getParameter(g.MAX_SAMPLES)), rb = f => { const r = g.createRenderbuffer(); g.bindRenderbuffer(g.RENDERBUFFER, r); g.renderbufferStorageMultisample(g.RENDERBUFFER, s, f, w, h); return r }; this.rA = rb(g.RGBA8); this.rH = rb(g.RGBA8); this.rZ = rb(g.DEPTH_COMPONENT24);
    this.fM = g.createFramebuffer(); g.bindFramebuffer(g.FRAMEBUFFER, this.fM); g.framebufferRenderbuffer(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.RENDERBUFFER, this.rA); g.framebufferRenderbuffer(g.FRAMEBUFFER, g.COLOR_ATTACHMENT1, g.RENDERBUFFER, this.rH); g.framebufferRenderbuffer(g.FRAMEBUFFER, g.DEPTH_ATTACHMENT, g.RENDERBUFFER, this.rZ);
    const t = () => { const t = g.createTexture(); g.bindTexture(g.TEXTURE_2D, t); g.texStorage2D(g.TEXTURE_2D, 1, g.RGBA8, w, h); for (const a of [g.TEXTURE_MIN_FILTER, g.TEXTURE_MAG_FILTER]) g.texParameteri(g.TEXTURE_2D, a, g.LINEAR); for (const a of [g.TEXTURE_WRAP_S, g.TEXTURE_WRAP_T]) g.texParameteri(g.TEXTURE_2D, a, g.CLAMP_TO_EDGE); return t }, f = x => { const f = g.createFramebuffer(); g.bindFramebuffer(g.FRAMEBUFFER, f); g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.TEXTURE_2D, x, 0); return f };
    this.tA = t(); this.tH = t(); this.fA = f(this.tA); this.fH = f(this.tH);
  }
  /* e: {vista, proy, ojo, fov, gordo (separación entre pinceladas, en píxeles), obtura (segundos de arrastre), esc, luz, palas:[{M,vel,giro,cen}…], pelota:{…},
     cuerpos:[{Ha, Hb, ritmo (1/s entre Hb y Ha), tinte, cen}…], estela:{p(i)→[x,y,z], fuerza}}. La primera pala es la del contacto: su goma se deforma */
  pinta(e) {
    const g = this.g, VP = mat.por(e.proy, e.vista), I = mat.de([1, 0, 0], [0, 1, 0], [0, 0, 1], [0, 0, 0]), F = this.ind.focos, quieto = { M: I, vel: e.viento || [0, 0, 0], giro: [0, 0, 0], cen: [0, 0, 0] };
    const G = e.goma, ce = e.cerca, ab = Math.exp(Math.log(1.95) * (1 - ce) + Math.log(.13) * ce), cen = v3.mez([-6, -11, 9], G.C, ce), arriba = [0, 0, 1], corta = e.plano > -90;
    /* lo que no se ve no se pinta: una esfera alrededor de cada jugador contra los lados del cuadro */
    const fila = r => [VP[r], VP[4 + r], VP[8 + r], VP[12 + r]], w = fila(3), lados = [0, 1].flatMap(r => { const f = fila(r); return [w.map((x, i) => x + f[i]), w.map((x, i) => x - f[i])] }).concat([w]), seve = (c, R) => lados.every(l => v3.dot(l, c) + l[3] > -R * v3.lar(l.slice(0, 3)));
    const ve = e.cuerpos.map(c => seve(c.cen, 11)), cosas = [['brazo', e.palas[0], 0], ['cuerpo', e.cuerpos[0], 4, ve[0]], ['brazo', e.palas[1], 5, ve[1]], ['cuerpo', e.cuerpos[1], 4, ve[1]], ['pelota', e.pelota, 1], ['quieto', quieto, 2], ['sala', quieto, 2], ...(corta ? [['corte', quieto, 3]] : [])].filter(c => c[3] !== false);
    const SV = [mat.por(mat.persp(ab, 1, 4 + 2 * ce, 60), mat.mira(F[0], cen, arriba)), mat.por(mat.persp(1.75, 1, 4, 60), mat.mira(F[1], [-55, -11, -9], arriba))], ses = [.045 * Math.min(ab, 1.4) / .72, .07];
    const pega = (p, o) => { const f = (n, v) => g.uniform3fv(p.u(n), v); f('dC', G.C); f('dN', G.N); f('dT', G.T); f('dM', G.M); g.uniform4fv(p.u('dA'), G.bola); if (o) return; g.uniform4f(p.u('dQ'), G.est, G.res, G.onda, G.fase); g.uniform4fv(p.u('cX'), e.cX); g.uniform1f(p.u('plano'), e.plano) };
    const hue = (p, c) => { g.uniform4fv(p.u('Ha'), c.Ha); if (p === this.pTh) { g.uniform4fv(p.u('Hb'), c.Hb); g.uniform3f(p.u('vel'), c.ritmo, 0, 0) } if (p !== this.pSh) { g.uniform3fv(p.u('tinte'), c.tinte); g.uniform4f(p.u('lejos'), ...G.C, 1 - sua(2.5, 9, e.lejos)) } };
    g.enable(g.DEPTH_TEST); g.depthMask(true); g.disable(g.CULL_FACE); g.disable(g.BLEND); g.disable(g.SAMPLE_ALPHA_TO_COVERAGE); g.viewport(0, 0, this.nS, this.nS); g.enable(g.POLYGON_OFFSET_FILL); g.polygonOffset(1.5, 2);
    this.som.forEach((s, i) => {
      g.bindFramebuffer(g.FRAMEBUFFER, s.f); g.clear(g.DEPTH_BUFFER_BIT); if (i && !ve[1] && e.cerca > .5) return;
      for (const [k, c, o] of cosas) { if (o === 2 || o === 3) continue; const p = o === 4 ? this.pSh : this.pS; g.useProgram(p.P); g.uniformMatrix4fv(p.u('VP'), false, SV[i]); if (o === 4) hue(p, c); else g.uniformMatrix4fv(p.u('M'), false, c.M); g.bindVertexArray(this.O[k].vb); g.drawElements(g.TRIANGLES, this.O[k].tris, g.UNSIGNED_SHORT, 0) }
    });
    g.bindFramebuffer(g.FRAMEBUFFER, this.fM); g.viewport(0, 0, this.w, this.h); g.drawBuffers([g.COLOR_ATTACHMENT0, g.COLOR_ATTACHMENT1]); g.clearColor(.04, .025, .02, 1); g.clear(g.COLOR_BUFFER_BIT | g.DEPTH_BUFFER_BIT);
    [this.som[0].t, this.tB, this.tC, this.som[1].t].forEach((t, i) => { g.activeTexture(g.TEXTURE0 + i); g.bindTexture(g.TEXTURE_2D, t) });
    /* de lejos las pinceladas más finas no llegan a verse: ni se mandan */
    const pix = 2 * Math.tan(e.fov / 2) / this.h * (e.esc || 1), cuantas = (k, c) => { const o = this.O[k]; if (!o.r) return o.n; const D = Math.max(.5, v3.lar(v3.res(c.cen, e.ojo)) - (k === 'cuerpo' ? 10 : 2)), m = .72 * 3.2 * pix * D; let a = 0, b = o.r.length; while (a < b) { const i = a + b >> 1; o.r[i] > m ? a = i + 1 : b = i } return Math.min(o.n, (a + 1) << 7) };
    const pon = p => { g.useProgram(p.P); g.uniform1i(p.u('S'), 0); g.uniform1i(p.u('S2'), 3); g.uniform1i(p.u('B'), 1); g.uniform1i(p.u('C'), 2); g.uniformMatrix4fv(p.u('SVP'), false, SV[0]); g.uniformMatrix4fv(p.u('SVP2'), false, SV[1]); g.uniformMatrix4fv(p.u('VP'), false, VP); g.uniform3fv(p.u('foco'), F[0]); g.uniform3fv(p.u('foco2'), F[1]); g.uniform3fv(p.u('ojo'), e.ojo); g.uniform1f(p.u('faro'), e.faro ?? 1); g.uniform4fv(p.u('remo'), e.remo); g.uniform4f(p.u('rC'), ...G.C, e.brillo || 0); g.uniform4f(p.u('fue'), ...e.pelota.cen, e.fuego || 0); g.uniform1f(p.u('sesgo'), ses[0]); g.uniform1f(p.u('sesgo2'), ses[1]); pega(p) }, luz = (p, k) => g.uniform1f(p.u('nivel'), k === 'sala' || k === 'quieto' ? 1 - .62 * e.cerca : 1);
    g.polygonOffset(2, 8); let en = null; const usa = p => { if (en !== p) pon(p); en = p };
    for (const [k, c, o] of cosas) { const p = o === 4 ? this.pBh : this.pB; usa(p); luz(p, k); g.uniform1i(p.u('obj'), o); if (o === 4) hue(p, c); g.uniformMatrix4fv(p.u('M'), false, c.M || I); g.uniform1f(p.u('hunde'), k === 'brazo' ? .012 : k === 'cuerpo' ? .02 : k === 'pelota' && e.plano < -.21 ? .006 : 0); g.bindVertexArray(this.O[k].vb); g.drawElements(g.TRIANGLES, this.O[k].tris, g.UNSIGNED_SHORT, 0) }
    g.disable(g.POLYGON_OFFSET_FILL); g.enable(g.SAMPLE_ALPHA_TO_COVERAGE);
    for (const [k, c, o] of cosas) {
      const p = o === 4 ? this.pTh : this.pT; if (en !== p) { usa(p); g.uniform1f(p.u('pix'), pix); g.uniform1f(p.u('obtura'), e.obtura); g.uniform1f(p.u('corte'), 0); g.uniform1f(p.u('fino'), e.fino || 0); if (o !== 4) { g.uniform3fv(p.u('roce'), e.roce); g.uniform4fv(p.u('come'), e.come); g.uniform3fv(p.u('via'), e.via) } }
      luz(p, k); g.uniform1i(p.u('obj'), o); g.uniform1f(p.u('gordo'), e.gordo * (k === 'sala' ? 2.1 : k === 'quieto' ? 1.35 : k === 'pelota' ? .72 : 1)); g.uniformMatrix4fv(p.u('M'), false, c.M || I); if (o === 4) hue(p, c); else { g.uniform3fv(p.u('vel'), c.vel); g.uniform3fv(p.u('giro'), c.giro); g.uniform3fv(p.u('cen'), c.cen) } g.bindVertexArray(this.O[k].vt); g.drawArraysInstanced(g.TRIANGLE_STRIP, 0, (SEG + 1) * 2, Math.min(cuantas(k, c), Math.round(this.O[k].n * this.tope)));
    }
    if (e.estela && e.estela.fuerza > .02) {
      const n = this.nE, d = this.dE, P = Array.from({ length: n + 1 }, (_, i) => e.estela.p(i / n)); let l = e.estela.s0; for (let i = 0; i < n; i++) { const a = P[i], t = v3.res(P[Math.max(0, i - 1)], P[i + 1]); if (i) l -= v3.lar(v3.res(P[i - 1], a)); for (const k of [0, 8]) d.set([...a, l, ...t, i / (n - 1)], i * 16 + k) }
      const p = this.pE; pon(p); g.uniform1f(p.u('nivel'), 1); g.uniform3fv(p.u('cen'), e.pelota.cen); g.uniform1f(p.u('ancho'), e.estela.ancho || .175); g.uniform1f(p.u('fuerza'), e.estela.fuerza); g.bindVertexArray(this.vE); g.bindBuffer(g.ARRAY_BUFFER, this.bE); g.bufferSubData(g.ARRAY_BUFFER, 0, d); g.drawArrays(g.TRIANGLE_STRIP, 0, n * 2);
    }
    if (corta && e.fri[0] > .01) { const p = this.pR; g.useProgram(p.P); g.uniform1i(p.u('B'), 1); g.uniformMatrix4fv(p.u('VP'), false, VP); g.uniform3fv(p.u('ojo'), e.ojo); pega(p); g.uniform4fv(p.u('remo'), e.remo); g.uniform4fv(p.u('fri'), e.fri); g.uniform1f(p.u('fase'), e.fase); g.uniform1f(p.u('pix'), 2 * Math.tan(e.fov / 2) / this.h); g.bindVertexArray(this.vv); g.drawArraysInstanced(g.TRIANGLE_STRIP, 0, 8, Math.round(GRANOS * this.tope)) }
    if (e.hilos.fuerza > .01) { const p = this.pG, H = e.hilos; g.useProgram(p.P); g.uniform1i(p.u('B'), 1); g.uniformMatrix4fv(p.u('VP'), false, VP); g.uniform3fv(p.u('ojo'), e.ojo); g.uniform3fv(p.u('cen'), e.pelota.cen); g.uniform3fv(p.u('vel'), e.pelota.va); g.uniform4f(p.u('gi'), H.ang, H.gira, H.fuerza, H.atras); g.uniform1f(p.u('nivel'), 1); g.uniform1f(p.u('pix'), pix); g.bindVertexArray(this.vv); g.drawArraysInstanced(g.TRIANGLE_STRIP, 0, 56, 64) }
    if (G.t > 0 && G.t < .055) { const p = this.pA; g.useProgram(p.P); g.uniform1i(p.u('B'), 1); g.uniformMatrix4fv(p.u('VP'), false, VP); g.uniform3fv(p.u('ojo'), e.ojo); pega(p, 1); g.uniform1f(p.u('t'), G.t); g.uniform1f(p.u('con'), e.con); g.uniform1f(p.u('plano'), corta ? e.plano : -99); g.uniform1f(p.u('pix'), 2 * Math.tan(e.fov / 2) / this.h); g.bindVertexArray(this.vv); g.drawArraysInstanced(g.TRIANGLE_STRIP, 0, 8, 620) }
    g.disable(g.SAMPLE_ALPHA_TO_COVERAGE); g.disable(g.DEPTH_TEST); g.bindVertexArray(this.vv);
    g.bindFramebuffer(g.READ_FRAMEBUFFER, this.fM); for (const [a, f] of [[g.COLOR_ATTACHMENT0, this.fA], [g.COLOR_ATTACHMENT1, this.fH]]) { g.readBuffer(a); g.bindFramebuffer(g.DRAW_FRAMEBUFFER, f); g.blitFramebuffer(0, 0, this.w, this.h, 0, 0, this.w, this.h, g.COLOR_BUFFER_BIT, g.NEAREST) }
    g.bindFramebuffer(g.FRAMEBUFFER, null); g.viewport(0, 0, this.w, this.h); const q = this.pF; g.useProgram(q.P); g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D, this.tA); g.activeTexture(g.TEXTURE1); g.bindTexture(g.TEXTURE_2D, this.tH); g.uniform1i(q.u('A'), 0); g.uniform1i(q.u('H'), 1);
    const L = [0, 1, 2, 3].map(r => VP[r] * F[0][0] + VP[4 + r] * F[0][1] + VP[8 + r] * F[0][2] + VP[12 + r]); g.uniform3f(q.u('lam'), L[0] / L[3] * .5 + .5, L[1] / L[3] * .5 + .5, L[3] > 0 ? 1 : -1); g.uniform1f(q.u('luz'), e.luz ?? 1); g.uniform1f(q.u('faro'), e.faro ?? 1); g.uniform2f(q.u('t'), this.w, this.h); g.uniform1f(q.u('relieve'), 1.5); g.uniform1f(q.u('esc'), Math.max(1, (e.esc || 1) * .8)); g.drawArrays(g.TRIANGLES, 0, 3);
  }
}
