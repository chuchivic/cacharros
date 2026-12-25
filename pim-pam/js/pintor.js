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
/* la luz: una lámpara cálida, un contraluz frío y lo que rebota del suelo y de la mesa */
const LUZ = `
uniform sampler2DShadow S;uniform mat4 SVP;uniform vec3 foco,ojo;uniform float nivel,sesgo;
float sombra(vec3 p,vec3 n){vec4 q=SVP*vec4(p+n*sesgo,1);vec3 c=q.xyz/q.w*.5+.5;if(q.w<0.||any(lessThan(c,vec3(0)))||any(greaterThan(c,vec3(1))))return 1.;float s=0.;for(int i=0;i<5;i++){vec2 d=i==0?vec2(0):vec2(cos(float(i)*1.571+.6),sin(float(i)*1.571+.6))*.0016;s+=texture(S,vec3(c.xy+d,c.z-.00025));}return s/5.;}
/* la mesa tapa la lámpara a lo que tiene debajo */
float mesa(vec3 p){if(p.y>${f(MESA.y - .1)})return 1.;vec3 d=foco-p;vec3 h=p+d*((${f(MESA.y)}-p.y)/d.y);h.xz=mat2(${f(Math.cos(MESA.giro))},${f(-Math.sin(MESA.giro))},${f(Math.sin(MESA.giro))},${f(Math.cos(MESA.giro))})*h.xz;vec2 e=min(h.xz-vec2(${f(MESA.x[0])},${f(MESA.z[0])}),vec2(${f(MESA.x[1])},${f(MESA.z[1])})-h.xz);return 1.-smoothstep(-.35,.35,min(e.x,e.y));}
vec3 ilumina(vec3 a,vec3 p,vec3 n,float ao,int m){
  if(m==8)return vec3(1.6,1.32,.86)*nivel;
  vec3 l=foco-p;float D=length(l);l/=D;vec3 v=normalize(ojo-p),h=normalize(l+v);
  float cono=smoothstep(.10,.62,l.y),at=min(300./(D*D),1.9)*cono,en=m==0?.18:.02,di=max((dot(n,l)+en)/(1.+en),0.);
  if(m==9)di=.35+.65*abs(dot(n,l));
  /* el corte se ilumina como un dibujo: de frente y parejo */
  if(m>9)return a*(vec3(1.,.80,.54)*1.35*ao+vec3(.03,.04,.06))*nivel;
  float s=sombra(p,n)*mesa(p);vec3 k=vec3(1.,.77,.47)*2.75*pow(di,1.15)*at*s;
  /* en la piel la frontera de la sombra se enrojece */
  if(m==0)k+=vec3(.30,.05,.015)*smoothstep(.0,.25,di)*smoothstep(.6,.2,di)*s*at;
  float cie=.5+.5*n.y;vec3 am=mix(vec3(.066,.028,.018),vec3(.020,.025,.042),cie)*(.25+.75*ao);
  vec3 c3=normalize(vec3(.75,.42,-.62));float con=pow(1.-max(dot(n,v),0.),2.2)*max(dot(n,c3)+.25,0.);
  vec3 c=a*(k*mix(.55,1.,ao)+am*(m==7?.55:1.)+vec3(.16,.24,.40)*(.16*max(dot(n,c3),0.)+(m<5?.75*con:0.))*ao);
  float br=m==4?.55:m==1?.30:m==2?.22:m==3?.16:m==0?.10:m==5?.06:.0,du=m==4?70.:m==1?26.:m==2?22.:m==5?30.:18.;
  c+=vec3(1.,.86,.62)*br*pow(max(dot(n,h),0.),du)*s*at*1.6;
  if(m==7)c+=a*vec3(1.,.52,.20)*1.5*exp(-D/21.);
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
const V_TRAZO = CAB + LUZ + GOMA + `
layout(location=0)in vec3 ap;layout(location=1)in vec4 an;layout(location=2)in vec4 at;layout(location=3)in vec4 ah;layout(location=4)in vec4 ac;layout(location=5)in vec4 ae;
uniform mat4 VP,M;uniform vec3 vel,giro,cen;uniform float pix,gordo,obtura,corte;
out vec2 u;out vec3 col;flat out vec4 q;out float fu;
void main(){gl_Position=vec4(2,2,2,1);col=vec3(0);u=vec2(0);q=vec4(0);fu=-1.;
  int i=gl_VertexID;float s=float(i>>1)/${SEG}.*2.-1.,w=float(i&1)*2.-1.;mat3 R=mat3(M);
  vec3 p=(M*vec4(ap,1)).xyz,n=normalize(R*an.xyz),t=normalize(R*at.xyz);int m=int(ae.x*255.+.5);float ao=ac.a;vec3 luzr=vec3(0);
  if(obj==3&&ap.y>.5){if(abs(plano-dA.y)>.195)return;vec3 z=n;p=aplasta(cascara(ap),z)-dM*.001;n=-dM;t=normalize(dT*at.x+dN*at.z);}
  else if(obj==3){if(hoja(ap.x)>.985)return;p=dobla(encorte(ap));n=-dM;t=normalize(dT*at.x+dN*at.z);vec2 q=vec2(ap.x,plano);if(ap.z>-.018&&abs(at.z)>.5)t=normalize(t+dT*dQ.x*60.*exp(-max(length(q-dA.xy)-.09,0.)/.05));}
  else if(obj==0){if(cortado(p,m))return;if(m==1){vec3 e=p-dC;vec2 q=vec2(dot(e,dT),dot(e,dM));float r=length(q-dA.xy);n=normalG(p);ao*=mix(.22,1.,smoothstep(.0,.075,dA.z-sqrt(max(.04-r*r,0.))-hoyo(q)+smoothstep(.12,.2,r)*.05));p=dobla(p);t=normalize(t-n*dot(t,n));}}
  else if(obj==1){vec3 e=p-dC;if(dot(e,dM)<plano)return;float z=dot(e,dN);p=aplasta(p,n);t=normalize(t-n*dot(t,n));luzr=vec3(.62,.085,.035)*smoothstep(.26,.0,z)*max(-dot(n,dN),0.);}
  vec3 V=ojo-p;float D=length(V);V/=D;
  /* con la pelota abierta se ve por dentro */
  if(obj==1&&plano>-.21&&dot(n,V)<0.){n=-n;ao=.34;luzr=vec3(.10,.045,.02);}
  float ve=dot(n,V);if(ve<-.12||ae.z<.02||ae.z<ae.y*.8)return;
  float se=ae.y,s2=ae.w,d=max(min(D*pix*gordo,max(an.w*.508,D*pix*3.2)),ah.y),g=smoothstep(d*.72,d*1.12,ah.x);if(g<=0.)return;
  /* debajo, las primeras pinceladas, anchas; encima, las que van rellenando, cada vez más finas */
  float capa=clamp(ah.x/d,1.,2.7),W=d*(.42+.42*se)*pow(capa,.72)*mix(.5,1.,g),L=W*mix(6.2,3.0,(capa-1.)/1.7)*(.7+.7*s2);
  float kt=clamp(ah.z,-6.,30.),kb=clamp(ah.w,-6.,30.);W=min(W,1.05/max(kb,.01));L=min(L,min(1.15/max(kt,.01),max(an.w*.508*3.6,d*2.2)));if(m==7)L*=1.35;
  vec3 N=normalize(n+V*.45*(1.-max(ve,0.)));
  /* en el contorno la pincelada corre a lo largo del borde, como quien perfila */
  vec3 co=cross(n,V);float pe=smoothstep(.62,.18,ve)*(m<5&&!(m==1&&obj==0)?1.:0.);if(pe>0.){co=normalize(co);t=normalize(mix(t,co*(dot(co,t)<0.?-1.:1.),pe));kt=mix(kt,max(kt,kb)*.6,pe);}t=normalize(t-N*dot(t,N));
  /* lo que corre se arrastra: la pincelada se alarga hacia atrás por donde ha venido */
  vec3 z=vel+cross(giro,p-cen);vec3 zz=z-V*dot(z,V);float ar=length(zz)*obtura,mo=smoothstep(.35,2.2,ar/max(L,.01)*2.);vec3 c0=p;
  if(ar>1e-4){vec3 zh=zz/max(length(zz),1e-5);t=normalize(mix(t*(dot(t,zh)<0.?-1.:1.),zh,mo));N=normalize(mix(N,V,mo*.8));t=normalize(t-N*dot(t,N));c0-=zh*ar*.5*(.2+1.1*s2);L+=ar*.5*(.4+.6*se);kt=mix(kt,0.,mo);}
  vec3 b=cross(N,t);float x=s*L,y=w*W+(se-.5)*.35*s*s*L*(1.-mo);
  vec3 P=c0+t*x+b*y-N*.5*(kt*x*x+kb*W*W*w*w*.9)+n*d*(.02+.05*fract(se*7.3+s2)+.10*(2.7-capa)/1.7)+V*d*.06;
  if(obj==1||obj==0&&m>0&&m<4)fu=plano-dot(P-dC,dM)+.002;
  gl_Position=VP*vec4(P,1);u=vec2(s*.5+.5,w*.5+.5);
  vec3 a=ac.rgb*ac.rgb;float j=(se-.5)*.34,h=(s2-.5);a*=(1.+j)*vec3(1.+.16*h,1.,1.-.34*h);
  col=tono((ilumina(a,p,n,ao,m)+a*luzr)*mix(.35,1.,smoothstep(.1,.9,ae.z)));
  q=vec4(floor(fract(se*3.7+s2*5.1)*8.),clamp(.8-ae.z,0.,1.)*1.05+corte+mo*.12,m==8?.3:1.,clamp(W/(D*pix*7.),.3,1.15));
}`;
const F_TRAZO = CAB + `
in vec2 u;in vec3 col;in float fu;flat in vec4 q;uniform sampler2D B;layout(location=0)out vec4 o;layout(location=1)out vec4 h;
void main(){if(fu>0.)discard;vec3 b=texture(B,vec2(u.x,(q.x+.03+u.y*.94)/8.)).rgb;float a=b.r-.42-q.y*.55,f=max(fwidth(a),.02);a=clamp(a/f+.5,0.,1.);if(a<.06)discard;
  float t=(b.b-.5);o=vec4(clamp(col*(1.+t*.34*q.z)+t*.018,0.,1.),a);float bo=smoothstep(0.,.22,min(u.y,1.-u.y))*smoothstep(0.,.10,u.x)*smoothstep(1.,.72,u.x);h=vec4(.36+(b.g-.42)*.72*q.w*mix(.25,1.,bo),q.z,0,a);}`;
const V_BASE = CAB + LUZ + GOMA + `
layout(location=0)in vec3 ap;layout(location=1)in vec4 an;layout(location=2)in vec4 ac;uniform mat4 VP,M;uniform float hunde;out vec3 col,lo;out float pr,fu;
void main(){mat3 R=mat3(M);vec3 n=normalize(R*an.xyz),p=(M*vec4(ap,1)).xyz;int m=int(an.w*127.+.5);pr=ac.a;lo=ap;fu=-1.;
  if(obj==3){vec3 z=n;if(ap.y>.5){fu=abs(plano-dA.y)-.195;p=aplasta(cascara(ap),z);}else{fu=hoja(ap.x)-.985;p=dobla(encorte(ap+vec3(0,.0006,0)));}n=-dM;}else if(obj==0){if(m>0&&m<4)fu=plano-dot(p-dC,dM);if(m==1){n=normalG(p);p=dobla(p);}}else if(obj==1){fu=plano-dot(p-dC,dM);p=aplasta(p,n);}
  col=tono(ilumina(ac.rgb*ac.rgb*vec3(.62,.52,.50),p,n,.7,m)*mix(.35,1.,smoothstep(.1,.9,ac.a)));gl_Position=VP*vec4(p-n*hunde,1);}`;
const F_BASE = CAB + `
in vec3 col,lo;in float pr,fu;uniform int obj;layout(location=0)out vec4 o;layout(location=1)out vec4 h;float az(vec3 p){return fract(sin(dot(floor(p),vec3(12.9,78.2,37.7)))*43758.5);}
void main(){if(fu>0.||pr<.62+.12*sin(lo.x*9.)*sin(lo.z*11.+lo.y*7.))discard;o=vec4(col*(obj==1&&!gl_FrontFacing?.42:1.),1);h=vec4(.36,1,0,1);}`;
const V_SOMBRA = CAB + `layout(location=0)in vec3 ap;uniform mat4 VP,M;void main(){gl_Position=VP*M*vec4(ap,1);}`, F_SOMBRA = CAB + `void main(){}`;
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
const V_FIN = CAB + `out vec2 u;void main(){u=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(u*2.-1.,0,1);}`;
const F_FIN = CAB + `
in vec2 u;out vec4 o;uniform sampler2D A,H;uniform vec2 t;uniform vec3 lam;uniform float relieve,esc;
float az(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float hh(vec2 q){return texture(H,q).r;}
void main(){vec2 e=esc/t;vec3 c=texture(A,u).rgb;float g=texture(H,u).g;
  vec2 v=(lam.xy-u)*vec2(t.x/t.y,1.);vec3 l=normalize(vec3(v/max(length(v),.12)*min(1.,length(v)*2.6)*sign(lam.z+.001),.62));
  float tr=(sin(u.x*t.x/esc*1.55)*sin(u.y*t.y/esc*1.55))*.006;
  vec3 n=normalize(vec3((hh(u-vec2(e.x,0))-hh(u+vec2(e.x,0)))*relieve+tr,(hh(u-vec2(0,e.y))-hh(u+vec2(0,e.y)))*relieve+tr,1.));
  float r=.5+.5*min(max(dot(n,l),0.)/l.z,1.9);c=mix(c,c*r,g);
  float lu=dot(c,vec3(.3,.6,.1));c+=vec3(1.,.9,.7)*pow(max(dot(n,normalize(l+vec3(0,0,1))),0.),40.)*.16*lu*g*step(.02,length(n.xy));
  if(lam.z>0.){float R=length(v);c+=vec3(1.,.62,.26)*(exp(-R*5.)*.30+exp(-R*1.5)*.10);}
  vec2 w=u-.5;c*=1.-dot(w,w)*.62;c+=(az(u*t)-.5)*.012;o=vec4(c,1);}`;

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
    this.pT = pr(V_TRAZO, F_TRAZO); this.pB = pr(V_BASE, F_BASE); this.pS = pr(V_SOMBRA, F_SOMBRA); this.pE = pr(V_ESTELA, F_ESTELA); this.pF = pr(V_FIN, F_FIN); this.pA = pr(V_AIRE, F_TRAZO);
    this.O = {};
    for (const k of ['brazo', 'pelota', 'quieto', 'sala', 'corte']) {
      const d = ind[k], o = this.O[k] = { n: d.trazos[1], tris: d.tris[1] }, buf = (T, a, l) => { const b = g.createBuffer(); g.bindBuffer(T, b); g.bufferData(T, new Uint8Array(bin, a, l), g.STATIC_DRAW); return b };
      o.vt = g.createVertexArray(); g.bindVertexArray(o.vt); buf(g.ARRAY_BUFFER, d.trazos[0], d.trazos[1] * 36);
      [[3, g.FLOAT, false, 0], [4, g.BYTE, true, 12], [4, g.BYTE, true, 16], [4, g.HALF_FLOAT, false, 20], [4, g.UNSIGNED_BYTE, true, 28], [4, g.UNSIGNED_BYTE, true, 32]].forEach(([c, t, n, f], i) => { g.enableVertexAttribArray(i); g.vertexAttribPointer(i, c, t, n, 36, f); g.vertexAttribDivisor(i, 1) });
      o.vb = g.createVertexArray(); g.bindVertexArray(o.vb); buf(g.ARRAY_BUFFER, d.verts[0], d.verts[1] * 20); buf(g.ELEMENT_ARRAY_BUFFER, d.tris[0], d.tris[1] * 2);
      [[3, g.FLOAT, false, 0], [4, g.BYTE, true, 12], [4, g.UNSIGNED_BYTE, true, 16]].forEach(([c, t, n, f], i) => { g.enableVertexAttribArray(i); g.vertexAttribPointer(i, c, t, n, 20, f) });
    }
    this.nE = 90; this.dE = new Float32Array(this.nE * 16); this.vE = g.createVertexArray(); g.bindVertexArray(this.vE); this.bE = g.createBuffer(); g.bindBuffer(g.ARRAY_BUFFER, this.bE); g.bufferData(g.ARRAY_BUFFER, this.dE.byteLength, g.DYNAMIC_DRAW); for (const i of [0, 1]) { g.enableVertexAttribArray(i); g.vertexAttribPointer(i, 4, g.FLOAT, false, 32, i * 16) }
    this.vv = g.createVertexArray(); g.bindVertexArray(null);
    const tex = (b, rep) => { const t = g.createTexture(); g.bindTexture(g.TEXTURE_2D, t); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA8, b.w, b.h, 0, g.RGBA, g.UNSIGNED_BYTE, b.D); g.generateMipmap(g.TEXTURE_2D); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR_MIPMAP_LINEAR); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MAX_LOD, 4); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, rep ? g.REPEAT : g.CLAMP_TO_EDGE); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE); const x = g.getExtension('EXT_texture_filter_anisotropic'); if (x) g.texParameterf(g.TEXTURE_2D, x.TEXTURE_MAX_ANISOTROPY_EXT, 4); return t };
    this.tB = tex(brochas(false)); this.tC = tex(brochas(true), true);
    const n = this.nS = 2048; this.tS = g.createTexture(); g.bindTexture(g.TEXTURE_2D, this.tS); g.texStorage2D(g.TEXTURE_2D, 1, g.DEPTH_COMPONENT24, n, n); for (const [a, b] of [[g.TEXTURE_COMPARE_MODE, g.COMPARE_REF_TO_TEXTURE], [g.TEXTURE_COMPARE_FUNC, g.LEQUAL], [g.TEXTURE_MIN_FILTER, g.LINEAR], [g.TEXTURE_MAG_FILTER, g.LINEAR], [g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE]]) g.texParameteri(g.TEXTURE_2D, a, b);
    this.fS = g.createFramebuffer(); g.bindFramebuffer(g.FRAMEBUFFER, this.fS); g.framebufferTexture2D(g.FRAMEBUFFER, g.DEPTH_ATTACHMENT, g.TEXTURE_2D, this.tS, 0); g.drawBuffers([g.NONE]);
  }
  mide(w, h) {
    const g = this.g; if (this.w === w && this.h === h) return; this.w = this.cv.width = w; this.h = this.cv.height = h; for (const k of ['rA', 'rH', 'rZ']) this[k] && g.deleteRenderbuffer(this[k]); for (const k of ['tA', 'tH']) this[k] && g.deleteTexture(this[k]); for (const k of ['fM', 'fA', 'fH']) this[k] && g.deleteFramebuffer(this[k]);
    const s = Math.min(4, g.getParameter(g.MAX_SAMPLES)), rb = f => { const r = g.createRenderbuffer(); g.bindRenderbuffer(g.RENDERBUFFER, r); g.renderbufferStorageMultisample(g.RENDERBUFFER, s, f, w, h); return r }; this.rA = rb(g.RGBA8); this.rH = rb(g.RGBA8); this.rZ = rb(g.DEPTH_COMPONENT24);
    this.fM = g.createFramebuffer(); g.bindFramebuffer(g.FRAMEBUFFER, this.fM); g.framebufferRenderbuffer(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.RENDERBUFFER, this.rA); g.framebufferRenderbuffer(g.FRAMEBUFFER, g.COLOR_ATTACHMENT1, g.RENDERBUFFER, this.rH); g.framebufferRenderbuffer(g.FRAMEBUFFER, g.DEPTH_ATTACHMENT, g.RENDERBUFFER, this.rZ);
    const t = () => { const t = g.createTexture(); g.bindTexture(g.TEXTURE_2D, t); g.texStorage2D(g.TEXTURE_2D, 1, g.RGBA8, w, h); for (const a of [g.TEXTURE_MIN_FILTER, g.TEXTURE_MAG_FILTER]) g.texParameteri(g.TEXTURE_2D, a, g.LINEAR); for (const a of [g.TEXTURE_WRAP_S, g.TEXTURE_WRAP_T]) g.texParameteri(g.TEXTURE_2D, a, g.CLAMP_TO_EDGE); return t }, f = x => { const f = g.createFramebuffer(); g.bindFramebuffer(g.FRAMEBUFFER, f); g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.TEXTURE_2D, x, 0); return f };
    this.tA = t(); this.tH = t(); this.fA = f(this.tA); this.fH = f(this.tH);
  }
  /* e: {vista, proy, ojo, fov, gordo (separación entre pinceladas, en píxeles), obtura (segundos de arrastre), esc, brazo:{M,vel,giro,cen}, pelota:{…}, estela:{p(i)→[x,y,z], fuerza}} */
  pinta(e) {
    const g = this.g, VP = mat.por(e.proy, e.vista), I = mat.de([1, 0, 0], [0, 1, 0], [0, 0, 1], [0, 0, 0]), foco = this.ind.foco, cen = [1.2, 0, 1.2], quieto = { M: I, vel: [0, 0, 0], giro: [0, 0, 0], cen: [0, 0, 0] };
    const G = e.goma, ce = e.cerca, ab = .72 + (.13 - .72) * ce, SVP = mat.por(mat.persp(ab, 1, 6, 48), mat.mira(foco, v3.mez(cen, G.C, ce), [0, 0, 1])), corta = e.plano > -90, cosas = [['brazo', e.brazo, 0], ['pelota', e.pelota, 1], ['quieto', quieto, 2], ['sala', quieto, 2], ...(corta ? [['corte', quieto, 3]] : [])];
    const pega = (p, o) => { const f = (n, v) => g.uniform3fv(p.u(n), v); f('dC', G.C); f('dN', G.N); f('dT', G.T); f('dM', G.M); g.uniform4fv(p.u('dA'), G.bola); if (o) return; g.uniform4f(p.u('dQ'), G.est, G.res, G.onda, G.fase); g.uniform4fv(p.u('cX'), e.cX); g.uniform1f(p.u('plano'), e.plano) };
    g.enable(g.DEPTH_TEST); g.depthMask(true); g.disable(g.CULL_FACE); g.disable(g.BLEND); g.disable(g.SAMPLE_ALPHA_TO_COVERAGE);
    g.bindFramebuffer(g.FRAMEBUFFER, this.fS); g.viewport(0, 0, this.nS, this.nS); g.clear(g.DEPTH_BUFFER_BIT); g.useProgram(this.pS.P); g.uniformMatrix4fv(this.pS.u('VP'), false, SVP); g.enable(g.POLYGON_OFFSET_FILL); g.polygonOffset(1.5, 2);
    for (const [k, c] of cosas.slice(0, 2)) { g.uniformMatrix4fv(this.pS.u('M'), false, c.M); g.bindVertexArray(this.O[k].vb); g.drawElements(g.TRIANGLES, this.O[k].tris, g.UNSIGNED_SHORT, 0) }
    g.bindFramebuffer(g.FRAMEBUFFER, this.fM); g.viewport(0, 0, this.w, this.h); g.drawBuffers([g.COLOR_ATTACHMENT0, g.COLOR_ATTACHMENT1]); g.clearColor(.04, .025, .02, 1); g.clear(g.COLOR_BUFFER_BIT | g.DEPTH_BUFFER_BIT);
    g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D, this.tS); g.activeTexture(g.TEXTURE1); g.bindTexture(g.TEXTURE_2D, this.tB); g.activeTexture(g.TEXTURE2); g.bindTexture(g.TEXTURE_2D, this.tC);
    const pon = p => { g.useProgram(p.P); g.uniform1i(p.u('S'), 0); g.uniform1i(p.u('B'), 1); g.uniform1i(p.u('C'), 2); g.uniformMatrix4fv(p.u('SVP'), false, SVP); g.uniformMatrix4fv(p.u('VP'), false, VP); g.uniform3fv(p.u('foco'), foco); g.uniform3fv(p.u('ojo'), e.ojo); g.uniform1f(p.u('sesgo'), .045 * ab / .72); pega(p) }, luz = (p, k) => g.uniform1f(p.u('nivel'), k === 'sala' || k === 'quieto' ? 1 - .62 * e.cerca : 1);
    g.polygonOffset(2, 8); pon(this.pB); for (const [k, c, o] of cosas) { luz(this.pB, k); g.uniform1i(this.pB.u('obj'), o); g.uniformMatrix4fv(this.pB.u('M'), false, c.M); g.uniform1f(this.pB.u('hunde'), k === 'brazo' ? .012 : k === 'pelota' && e.plano < -.21 ? .006 : 0); g.bindVertexArray(this.O[k].vb); g.drawElements(g.TRIANGLES, this.O[k].tris, g.UNSIGNED_SHORT, 0) }
    g.disable(g.POLYGON_OFFSET_FILL); g.enable(g.SAMPLE_ALPHA_TO_COVERAGE); pon(this.pT); const p = this.pT; g.uniform1f(p.u('pix'), 2 * Math.tan(e.fov / 2) / this.h * (e.esc || 1)); g.uniform1f(p.u('obtura'), e.obtura); g.uniform1f(p.u('corte'), 0);
    for (const [k, c, o] of cosas) { luz(p, k); g.uniform1i(p.u('obj'), o); g.uniform1f(p.u('gordo'), e.gordo * (k === 'sala' ? 2.1 : k === 'quieto' ? 1.35 : k === 'pelota' ? .72 : 1)); g.uniformMatrix4fv(p.u('M'), false, c.M); g.uniform3fv(p.u('vel'), c.vel); g.uniform3fv(p.u('giro'), c.giro); g.uniform3fv(p.u('cen'), c.cen); g.bindVertexArray(this.O[k].vt); g.drawArraysInstanced(g.TRIANGLE_STRIP, 0, (SEG + 1) * 2, Math.round(this.O[k].n * this.tope)) }
    if (e.estela && e.estela.fuerza > .02) {
      const n = this.nE, d = this.dE, P = Array.from({ length: n + 1 }, (_, i) => e.estela.p(i / n)); let l = e.estela.s0; for (let i = 0; i < n; i++) { const a = P[i], t = v3.res(P[Math.max(0, i - 1)], P[i + 1]); if (i) l -= v3.lar(v3.res(P[i - 1], a)); for (const k of [0, 8]) d.set([...a, l, ...t, i / (n - 1)], i * 16 + k) }
      const p = this.pE; pon(p); g.uniform1f(p.u('nivel'), 1); g.uniform3fv(p.u('cen'), e.pelota.cen); g.uniform1f(p.u('ancho'), .175); g.uniform1f(p.u('fuerza'), e.estela.fuerza); g.bindVertexArray(this.vE); g.bindBuffer(g.ARRAY_BUFFER, this.bE); g.bufferSubData(g.ARRAY_BUFFER, 0, d); g.drawArrays(g.TRIANGLE_STRIP, 0, n * 2);
    }
    if (G.t > 0 && G.t < .055) { const p = this.pA; g.useProgram(p.P); g.uniform1i(p.u('B'), 1); g.uniformMatrix4fv(p.u('VP'), false, VP); g.uniform3fv(p.u('ojo'), e.ojo); pega(p, 1); g.uniform1f(p.u('t'), G.t); g.uniform1f(p.u('con'), e.con); g.uniform1f(p.u('plano'), corta ? e.plano : -99); g.uniform1f(p.u('pix'), 2 * Math.tan(e.fov / 2) / this.h); g.bindVertexArray(this.vv); g.drawArraysInstanced(g.TRIANGLE_STRIP, 0, 8, 620) }
    g.disable(g.SAMPLE_ALPHA_TO_COVERAGE); g.disable(g.DEPTH_TEST); g.bindVertexArray(this.vv);
    g.bindFramebuffer(g.READ_FRAMEBUFFER, this.fM); for (const [a, f] of [[g.COLOR_ATTACHMENT0, this.fA], [g.COLOR_ATTACHMENT1, this.fH]]) { g.readBuffer(a); g.bindFramebuffer(g.DRAW_FRAMEBUFFER, f); g.blitFramebuffer(0, 0, this.w, this.h, 0, 0, this.w, this.h, g.COLOR_BUFFER_BIT, g.NEAREST) }
    g.bindFramebuffer(g.FRAMEBUFFER, null); g.viewport(0, 0, this.w, this.h); const q = this.pF; g.useProgram(q.P); g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D, this.tA); g.activeTexture(g.TEXTURE1); g.bindTexture(g.TEXTURE_2D, this.tH); g.uniform1i(q.u('A'), 0); g.uniform1i(q.u('H'), 1);
    const F = [0, 1, 2, 3].map(r => VP[r] * foco[0] + VP[4 + r] * foco[1] + VP[8 + r] * foco[2] + VP[12 + r]); g.uniform3f(q.u('lam'), F[0] / F[3] * .5 + .5, F[1] / F[3] * .5 + .5, F[3] > 0 ? 1 : -1); g.uniform2f(q.u('t'), this.w, this.h); g.uniform1f(q.u('relieve'), 1.5); g.uniform1f(q.u('esc'), Math.max(1, (e.esc || 1) * .8)); g.drawArrays(g.TRIANGLES, 0, 3);
  }
}
