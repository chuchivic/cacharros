// Todos los sombreadores. Los comunes van primero: luz de luna, luz de las ventanas y cómo se ve la nieve.
import { TRI, CAB } from './gl.js';
const f = (x, n = 3) => `(${Number(x).toFixed(n)})`;
export const LUNA = (() => { const e = 41 * Math.PI / 180, a = 60 * Math.PI / 180; return [Math.sin(a) * Math.cos(e), Math.sin(e), -Math.cos(a) * Math.cos(e)]; })();   // de dónde viene la luz
export const FAROL = { x: -72, z: -66, w: 144, h: 90 };                                   // el trozo de suelo al que llega la luz del pueblo
const L = `vec3(${LUNA.map(v => f(v, 5))})`, NX = 256, NZ = 320, LX = 160, LZ = 200;
const COMUN = CAB + `
const vec3 L=${L},CLUNA=vec3(.62,.78,1.06),CALIDA=vec3(1.,.45,.13);
uint rev(uvec3 v){v=v*1664525u+1013904223u;v.x+=v.y*v.z;v.y+=v.z*v.x;v.z+=v.x*v.y;v^=v>>16u;v.x+=v.y*v.z;v.y+=v.z*v.x;v.z+=v.x*v.y;return v.x^v.z;}
vec3 dado3(ivec3 p){uvec3 v=uvec3(p)*uvec3(1597334677u,3812015801u,2798796415u);uint n=(v.x^v.y^v.z)*1597334677u;return vec3((uvec3(n)*uvec3(1u,16807u,48271u))>>8u)/16777215.;}
vec3 cielo(vec3 d){float e=max(d.y,0.);return mix(vec3(.036,.066,.140),vec3(.004,.009,.030),1.-exp(-e*3.6))+vec3(.026,.042,.074)*exp(-e*8.);}
`;
const LUZ = `uniform sampler2DShadow uSo;uniform mat4 uLuz;uniform sampler2D uFaro,uRui;uniform vec3 uCam;uniform float uT;uniform vec4 uFarol;
// El farol del esquiador: sitio y fuerza
float farol(vec3 P,vec3 n){if(uFarol.w<=0.)return 0.;vec3 w=uFarol.xyz-P;float d2=dot(w,w);return uFarol.w*max(0.,dot(n,w)/sqrt(d2+.01)*.75+.25)/(d2+2.2)*smoothstep(900.,300.,d2);}
float sombra(vec3 P,vec3 N){vec4 q=uLuz*vec4(P+N*.25,1);vec3 s=q.xyz*.5+.5;if(any(lessThan(s.xy,vec2(.002)))||any(greaterThan(s.xy,vec2(.998))))return 1.;float r=0.,e=1.1/2048.;s.z-=.0009;for(int i=0;i<4;i++)r+=texture(uSo,s+vec3((i&1)==0?-e:e,(i&2)==0?-e:e,0));return r*.25;}
vec4 faro(vec3 P){vec2 u=(P.xz-vec2(${f(FAROL.x)},${f(FAROL.z)}))/vec2(${f(FAROL.w)},${f(FAROL.h)});if(any(lessThan(u,vec2(0)))||any(greaterThan(u,vec2(1))))return vec4(0);return texture(uFaro,u);}
// Cristales: a cada celdita le toca un espejo mirando a un lado. Se enciende cuando refleja la luna hacia la cámara, así que cambia al moverse
float cristales(vec3 P,vec3 N,vec3 V,float px){vec3 H=normalize(L+V);float n=log2(max(px*1.15,.012)),s=0.;float b=floor(n),fr=n-b;for(int k=0;k<2;k++){float c=exp2(b+float(k));vec2 q=P.xz/c;ivec2 i=ivec2(floor(q));vec3 a=dado3(ivec3(i,int(b)+k+40)),a2=dado3(ivec3(i,int(b)+k+140));vec2 d=q-vec2(i)-.2-.6*a2.xy;vec3 m=normalize(N+(a-.5)*1.7);float g=smoothstep(.9925,.9995,dot(m,H))*step(.5,a2.z);s+=g*smoothstep(.42,.08,length(d))*(k==0?1.-fr:fr);}return s;}
// La nieve. vis: si le da la luna; ao: lo hundido que está; pi: lo pisada que está; cr: cuánto brillan los cristales
vec3 nieve(vec3 P,vec3 N,vec3 V,float vis,float ao,float pi,float cr,float px){
 float nl=dot(N,L),d=max(0.,nl*.90+.10);d=mix(d,d*d*1.15,.25);vec3 alb=mix(vec3(.93,.95,.985),vec3(.76,.845,.95),pi);
 vec3 amb=mix(vec3(.016,.034,.086),vec3(.042,.086,.205),N.y*.5+.5)*ao;vec3 c=alb*(CLUNA*d*vis+amb);
 c+=vec3(.006,.020,.060)*smoothstep(.35,-.2,nl)*ao;                                                 // la luz que se cuela por dentro
 vec4 w=faro(P);if(w.x>.001){vec3 k=normalize(vec3(-w.y,w.x*.55,-w.z));float e=max(0.,dot(N,k)*.8+.2);c+=alb*CALIDA*w.x*e*1.15*mix(.55,1.,ao);}
 c+=alb*CALIDA*vec3(1.,1.15,1.5)*farol(P,N)*mix(.5,1.,ao);
 vec3 H=normalize(L+V);float nh=max(0.,dot(N,H));c+=CLUNA*vis*(pow(nh,mix(9.,34.,pi))*mix(.05,.20,pi));
 c+=(CLUNA*vis*1.1+CALIDA*w.x*.6)*cristales(P,N,V,px)*cr*6.;return c;}
vec3 aire(vec3 c,vec3 P){float d=length(P-uCam);vec3 v=(P-uCam)/d;float k=1.-exp(-d*.0008);return mix(c,cielo(vec3(v.x,abs(v.y)+.02,v.z))*1.5+vec3(.01,.016,.03),k);}
`;

/* ---------- el fondo: cielo, montañas y nubes. Se calcula una vez ---------- */
export const FONDO = [TRI, COMUN + `in vec2 uv;out vec4 o;
float h1(vec2 p){return dado3(ivec3(ivec2(floor(p)),3)).x;}float n2(vec2 p){vec2 i=floor(p),q=fract(p);q=q*q*(3.-2.*q);return mix(mix(h1(i),h1(i+vec2(1,0)),q.x),mix(h1(i+vec2(0,1)),h1(i+1.),q.x),q.y);}
float cr(vec2 p){float s=0.,a=.5,w=1.;for(int i=0;i<8;i++){float v=1.-sqrt(pow(2.*n2(p)-1.,2.)+.004);v*=v;s+=a*v*w;w=min(1.,v*1.5);a*=.46;p=mat2(1.6,1.2,-1.2,1.6)*p+vec2(5.7,31.1);}return s;}
float fb(vec2 p){float s=0.,a=.5;for(int i=0;i<6;i++){s+=a*n2(p);a*=.5;p=mat2(1.6,1.2,-1.2,1.6)*p+9.;}return s;}
float monte(vec2 p){float r=length(p);return -200.+(2050.*smoothstep(1500.,5200.,r)+900.*smoothstep(5000.,9000.,r))*cr(p/2600.+vec2(3.31,.87));}
void main(){float a=(uv.x-.5)*1.7,e=uv.y*.62-.04;vec3 d=vec3(sin(a)*cos(e),sin(e),-cos(a)*cos(e)),c=vec3(0);float tapa=0.;
 float t=1400.,pas=0.;bool da=false;for(int i=0;i<420;i++){vec3 p=d*t;float h=p.y+60.-monte(p.xz);if(h<t*.0004){da=true;break;}t+=max(5.,h*.22);if(t>13000.)break;}
 vec3 M=normalize(vec3(.42,.27,-.86));float an=dot(d,M);
 float nu=smoothstep(.46,.82,fb(vec2(a*2.2+3.,e*7.+1.)))*smoothstep(-.02,.12,e)*(.35+.65*smoothstep(.75,.2,e));vec3 cn=cielo(d)*1.35+vec3(.16,.20,.29)*(.16+.55*pow(max(an,0.),22.)+.10*fb(vec2(a*6.,e*15.)));
 c=cn*nu;tapa=nu*.82;
 if(da){vec3 p=d*t;float k=t*.0025+4.;vec3 n=normalize(vec3(monte(p.xz-vec2(k,0))-monte(p.xz+vec2(k,0)),2.*k,monte(p.xz-vec2(0,k))-monte(p.xz+vec2(0,k))));float so=1.;for(int i=1;i<9;i++){vec3 q=p+L*float(i*i)*13.;so=min(so,smoothstep(-20.,30.,q.y+60.-monte(q.xz)));}
  float ro=smoothstep(.68,.52,n.y+.10*n2(p.xz/90.));vec3 al=mix(vec3(.86,.90,.96),vec3(.10,.115,.14),ro);vec3 m=al*(CLUNA*max(0.,dot(n,L)*.9+.1)*so+vec3(.05,.092,.19));float ne=1.-exp(-t*.00011);c=mix(m,cielo(vec3(d.x,abs(d.y),d.z))*1.6+vec3(.012,.018,.032),ne);tapa=1.;}
 o=vec4(c,tapa);}`];
export const CIELO = [TRI, COMUN + `in vec2 uv;out vec4 o;uniform mat4 uInv;uniform vec3 uLunaVe;uniform vec3 uCam;uniform sampler2D uFondo,uRui;uniform float uT;
void main(){vec4 q=uInv*vec4(uv*2.-1.,1,1);vec3 d=normalize(q.xyz/q.w-uCam),c=cielo(d);float a=atan(d.x,-d.z),e=asin(d.y);
 float an=acos(clamp(dot(d,uLunaVe),-1.,1.)),R=.0185;c+=vec3(.30,.37,.50)*(.30*exp(-an*30.)+.085*exp(-an*7.)+.02*exp(-an*2.4));
 { vec2 g=vec2(a*cos(e),e)*150.;for(int k=0;k<2;k++){ivec2 i=ivec2(floor(g));vec3 h=dado3(ivec3(i,k)),h2=dado3(ivec3(i,k+9));float r=length(fract(g)-.2-.6*h.xy);float b=pow(h.z,18.)*step(.35,h2.x);c+=mix(vec3(.7,.8,1.),vec3(1.,.87,.7),h2.y*h2.y)*b*smoothstep(.10+.12*h2.z*h2.z,0.,r)*1.6*(.75+.25*sin(uT*(2.+4.*h2.z)+h.x*60.))*smoothstep(R,R*4.,an);g*=.61;} }
 if(an<R*1.06){vec3 x=normalize(cross(uLunaVe,vec3(0,1,0))),y=cross(x,uLunaVe);vec2 p=vec2(dot(d,x),dot(d,y))/R;float z=sqrt(max(0.,1.-dot(p,p))),m=texture(uRui,p*.055+.31).b*.6+texture(uRui,p*.14+.7).b*.4;vec3 l=vec3(1.05,1.,.90)*(1.55-1.15*smoothstep(.44,.62,m))*(.55+.45*z);c=mix(c,l*1.5,smoothstep(1.05,.95,length(p)));}
 vec4 f=texture(uFondo,vec2(a/1.7+.5,(e+.04)/.62));c=mix(c,vec3(0),f.a)+f.rgb;o=vec4(c,1);}`];

/* ---------- el relieve fino del manto: pendiente, sombra propia y hondura. Solo donde ha cambiado ---------- */
export const RELIEVE = [TRI, COMUN + `in vec2 uv;out vec4 o;uniform sampler2D uN,uF,uG;uniform float uPasos;const vec2 T=vec2(${NX},${NZ}),M=vec2(${f(LX)},-${f(LZ)});
float g(vec2 u){return texture(uN,u).r+texture(uF,u).r;}
float sp(vec2 u){vec2 p=u*T-.5,i=floor(p),q=p-i,q2=q*q,q3=q2*q;vec2 w0=(1.-3.*q+3.*q2-q3)/6.,w1=(4.-6.*q2+3.*q3)/6.,w3=q3/6.,w2=1.-w0-w1-w3,a=w0+w1,b=w2+w3;vec2 u0=(i-.5+w1/a)/T,u1=(i+1.5+w3/b)/T;return a.y*(a.x*texture(uN,u0).r+b.x*texture(uN,vec2(u1.x,u0.y)).r)+b.y*(a.x*texture(uN,vec2(u0.x,u1.y)).r+b.x*texture(uN,u1).r);}
void main(){vec2 e=.55/T;float dx=(sp(uv+vec2(e.x,0))-sp(uv-vec2(e.x,0))+texture(uF,uv+vec2(e.x*2.,0)).r-texture(uF,uv-vec2(e.x*2.,0)).r)/(2.*e.x*M.x),dz=(sp(uv+vec2(0,e.y))-sp(uv-vec2(0,e.y))+texture(uF,uv+vec2(0,e.y*2.)).r-texture(uF,uv-vec2(0,e.y*2.)).r)/(2.*e.y*M.y);
 float h=g(uv);vec2 b=texture(uG,uv).rg,l=normalize(L.xz);float ta=L.y/length(L.xz),oc=-1.,t=.42;for(float i=0.;i<uPasos;i++){vec2 u=uv+l*t/M;float q=(g(u)-h+dot(b,l)*t-ta*t)/(t*.16+.10);oc=max(oc,q);t*=1.34;}
 float s=0.;for(int i=0;i<8;i++){float a=float(i)*.785+.3,r=(i&1)==0?1.1:2.9;vec2 k=vec2(cos(a),sin(a))*r;s+=max(-.12,(g(uv+k/M)-h))/r;}
 o=vec4(dx,dz,1.-smoothstep(-.9,.25,oc),1./(1.+max(0.,s*.42)*1.5));}`];

/* ---------- la luz de las ventanas, tendida en el suelo ---------- */
export const TIENDE = [COMUN + `layout(location=0)in vec4 a;layout(location=1)in vec4 b;out vec2 P;flat out vec4 A,B;void main(){vec2 q=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;A=a;B=b;P=a.xz+q*17.;gl_Position=vec4((P-vec2(${f(FAROL.x)},${f(FAROL.z)}))/vec2(${f(FAROL.w)},${f(FAROL.h)})*2.-1.,0,1);}`,
  COMUN + `in vec2 P;flat in vec4 A,B;out vec4 o;void main(){vec2 v=P-A.xz;float d2=dot(v,v),h=A.y,d=sqrt(d2+h*h);float c=B.w>.5?1.:max(0.,dot(v,B.xy)/d+.04);if(B.w<.5)c*=smoothstep(-.1,.8,dot(v,B.xy));float i=B.z*c*(h+.5)/(d*d2*.55+h*h*.9+2.2)*smoothstep(17.,7.,sqrt(d2));vec2 u=v/max(d,.1);o=vec4(i,u*i,1);}`];

/* ---------- el suelo ---------- */
export const SUELO = [COMUN + `uniform mat4 uVP;uniform highp sampler2D uB;uniform sampler2D uN,uF;out vec3 P;out vec2 U;
void main(){ivec2 c=ivec2(gl_VertexID%${NX},gl_VertexID/${NX});vec4 n=texelFetch(uN,c,0);U=(vec2(c)+.5)/vec2(${NX},${NZ});P=vec3(${f(-80)}+(float(c.x)+.5)*.625,texelFetch(uB,c,0).r+n.r+texture(uF,U).r,-(float(c.y)+.5)*.625);gl_Position=uVP*vec4(P,1);}`,
  COMUN + LUZ + `in vec3 P;in vec2 U;out vec4 o;uniform sampler2D uN,uF,uG,uRel;uniform highp sampler2D uSem;uniform vec4 uBola[4];uniform float uDet;
vec3 roc(vec2 p,float r){vec4 a=texture(uRui,p/r);return vec3(a.rg*2.-1.,a.b);}
void main(){vec4 n=texture(uN,U),fl=texture(uF,U),r=texture(uRel,U);vec2 g=r.rg+texture(uG,U).rg;vec3 V=normalize(uCam-P);float dist=length(uCam-P),px=dist*uDet;
 float pi=smoothstep(.36,.78,n.g),re=clamp(n.b,0.,1.),co=smoothstep(.02,.35,fl.r);
 // Grano: suave en la nieve en calma, terrones donde se ha revuelto y bultos que viajan donde corre
 vec2 q=P.xz;vec3 a=roc(q,31.),b=roc(q.yx+3.,8.3),c=roc(q+7.,2.6);g+=a.rg*.055+b.rg*mix(.035,.30,re)*(1.-.6*pi)+c.rg*mix(.018,.42,re)*(1.-.5*pi)*smoothstep(1.1,.2,px);
 float bul=(b.b-.5)*re;
 if(co>.01){vec2 v=fl.gb;float f0=fract(uT*.7),f1=fract(uT*.7+.5),k=abs(f0*2.-1.);vec3 x=mix(roc(q-v*(f0-.5)*1.4,6.5),roc(q+13.-v*(f1-.5)*1.4,6.5),k),y=mix(roc(q-v*(f0-.5)*1.4,2.2),roc(q+5.-v*(f1-.5)*1.4,2.2),k);g+=(x.rg*.75+y.rg*.6)*co;bul+=(x.b-.45)*co*1.4;}
 float ao=r.a*clamp(1.+bul*.55,.4,1.25),vis=r.b,gr=n.a,li=0.;
 // Las grietas siguen el borde de los bloques en que se va a partir
 if(gr>.02){vec2 z=P.xz+(texture(uRui,P.xz/14.).rg-.5)*1.5+(texture(uRui,P.xz/3.7).rg-.5)*.5;ivec2 i0=ivec2(floor(vec2(z.x+80.,-z.y)/5.));float m1=1e9;vec2 s1;ivec2 b1;for(int j=-1;j<2;j++)for(int i=-1;i<2;i++){ivec2 i2=i0+ivec2(i,j);if(any(lessThan(i2,ivec2(0)))||i2.x>31||i2.y>39)continue;vec2 s=texelFetch(uSem,i2,0).rg-z;float d=dot(s,s);if(d<m1){m1=d;s1=s;b1=i2;}}float e=1e9;for(int j=-2;j<3;j++)for(int i=-2;i<3;i++){ivec2 i2=i0+ivec2(i,j);if(any(lessThan(i2,ivec2(0)))||i2.x>31||i2.y>39)continue;vec2 s=texelFetch(uSem,i2,0).rg-z,w=s-s1;if(dot(w,w)>.001){float h=dado3(ivec3(i2+b1,i2.x*b1.x+i2.y*b1.y)).x,ab=clamp(gr*1.6-h*1.1,0.,1.);e=min(e,dot((s+s1)*.5,normalize(w))/(.05+.95*ab));}}
  li=(1.-smoothstep(.08,.30+px*.6,e))*smoothstep(.02,.3,gr);}
 vec3 N=normalize(vec3(-g.x,1.,-g.y));vis*=sombra(P,vec3(0,1,0));
 for(int i=0;i<4;i++){vec4 s=uBola[i];if(s.w<=0.)continue;vec3 w=s.xyz-P;float t=dot(w,L),d=length(w-L*t);if(t>0.)vis*=1.-smoothstep(s.w*1.08,s.w*.85,d);float l=length(w);ao*=1.-.75*pow(clamp(s.w/l,0.,1.),4.)*max(0.,dot(N,w/l)*.6+.4);}
 vec3 k=nieve(P,N,V,vis,ao,pi*(1.-co),(1.-.8*re)*(1.-.55*pi)*(1.-co),px);k*=mix(vec3(1),vec3(.16,.25,.42),li*.92);
 o=vec4(aire(k,P),1);}`];
export const FUERA = [COMUN + `layout(location=0)in vec3 p;layout(location=1)in vec3 n;uniform mat4 uVP;out vec3 P,N;void main(){P=p;N=n;gl_Position=uVP*vec4(p,1);}`,
  COMUN + LUZ + `in vec3 P,N;out vec4 o;uniform float uDet;void main(){vec3 V=normalize(uCam-P);float px=length(uCam-P)*uDet;vec2 g=(texture(uRui,P.xz/31.).rg*2.-1.)*.055+(texture(uRui,P.zx/8.3).rg*2.-1.)*.035;vec3 n=normalize(N+vec3(-g.x,0,-g.y));o=vec4(aire(nieve(P,n,V,sombra(P,vec3(0,1,0)),1.,0.,1.,px),P),1);}`];

/* ---------- casas, coches, vallas, vecinos y bloques ---------- */
export const MALLA = [COMUN + `layout(location=0)in vec3 p;layout(location=1)in vec3 n;layout(location=2)in vec2 u;layout(location=3)in vec3 c;layout(location=4)in float m;uniform mat4 uVP;out vec3 P,N,C;out vec2 U;flat out float M;void main(){P=p;N=n;U=u;C=c;M=m;gl_Position=uVP*vec4(p,1);}`,
  COMUN + LUZ + `in vec3 P,N,C;in vec2 U;flat in float M;out vec4 o;uniform float uLuces[16],uDet;uniform sampler2D uN;uniform float uSombra;
void main(){vec3 n=normalize(N),V=normalize(uCam-P);float px=length(uCam-P)*uDet;int m=int(M+.5);vec3 k;float vis=uSombra>.5?sombra(P,n):1.;
 if(m==2||m==7){vec3 q=abs(n);vec2 w=q.y>.6?P.xz:q.x>q.z?P.zy:P.xy;if(m==7)w=U;vec2 g=(texture(uRui,w/(m==7?3.1:4.)).rg*2.-1.)*(m==7?.32:.12);n=normalize(n+vec3(g.x,0,g.y));k=nieve(P,n,V,vis,m==7?mix(.55,1.,C.r):1.,m==7?.12:0.,m==7?.25:.8,px);}
 else if(m==3){int id=int(C.r+.5);float en=step(C.g,uLuces[id])*(uLuces[id]>0.?1.:0.),pa=min(1.,uLuces[id]*1.5);vec2 u=U;float cu=smoothstep(.30,.20,abs(u.x-.5))+.55,lu=.75+.55*exp(-6.*dot(u-vec2(.5,.75),u-vec2(.5,.75)));vec3 in_=CALIDA*vec3(1.,1.06,1.25)*cu*lu*(.75+.6*C.b);vec3 r=reflect(-V,n);vec3 ap=vec3(.014,.022,.04)+cielo(r)*.25;k=mix(ap,in_*2.3*pa,en);}
 else if(m==5)k=C*uLuces[15];
 else{vec3 a=C;if(m==1){float t=U.y*3.1,b=fract(t);float ve=texture(uRui,vec2(U.x*.11,floor(t)*.137+U.y*.35)).b;a*=.62+.7*ve;a*=mix(.45,1.,smoothstep(0.,.10+px*2.,b)*smoothstep(0.,.05,1.-b));}else if(m==0){a*=.82+.36*texture(uRui,U*.21).b;}else if(m==6){vec2 t=vec2(U.x*1.4+.5*floor(U.y*2.4),U.y*2.4),b=fract(t);float h=dado3(ivec3(floor(t),5)).x;a*=(.6+.7*h)*mix(.5,1.,smoothstep(0.,.13,b.x)*smoothstep(0.,.13,b.y));}
  float d=max(0.,dot(n,L));vec3 am=mix(vec3(.040,.060,.105),vec3(.075,.130,.26),n.y*.5+.5);k=a*(CLUNA*d*vis+am);vec4 w=faro(P);vec3 kd=normalize(vec3(-w.y,w.x*.4,-w.z)+1e-5);k+=a*CALIDA*w.x*(.45+.55*max(0.,dot(n,kd)))*2.;k+=a*vec3(1.,.72,.42)*min(farol(P,n),1.6)*1.5;
  if(m==4){vec3 r=reflect(-V,n);k+=cielo(vec3(r.x,abs(r.y),r.z))*.5*pow(1.-max(0.,dot(n,V)),3.)+CLUNA*pow(max(0.,dot(r,L)),60.)*vis;}}
 o=vec4(aire(k,P),1);}`];
export const NEGRO = CAB + `void main(){}`;
export const BOLA = [COMUN + `layout(location=0)in vec3 p;uniform mat4 uVP;uniform vec4 uC,uQ;uniform sampler2D uRui;out vec3 P,N,Q;vec3 gi(vec3 v){return v+2.*cross(uQ.xyz,cross(uQ.xyz,v)+uQ.w*v);}
float al(vec3 d){return (texture(uRui,d.xy*.37+d.z*.21).b-.5)*.16+(texture(uRui,d.zy*.9+d.x*.4+.3).b-.5)*.07;}
void main(){vec3 t=normalize(cross(p,abs(p.y)>.9?vec3(1,0,0):vec3(0,1,0))),b=cross(p,t);float h=al(p);vec3 a=normalize(p+t*.09),c=normalize(p+b*.09);vec3 q0=p*(1.+h),q1=a*(1.+al(a)),q2=c*(1.+al(c));Q=p;N=gi(normalize(cross(q1-q0,q2-q0)));if(dot(N,gi(p))<0.)N=-N;P=uC.xyz+gi(q0)*uC.w;gl_Position=uVP*vec4(P,1);}`,
  COMUN + LUZ + `in vec3 P,N,Q;out vec4 o;uniform float uDet;uniform vec4 uC;void main(){vec3 V=normalize(uCam-P),n=normalize(N);vec2 g=texture(uRui,Q.xy*uC.w*.3+Q.z).rg*2.-1.;n=normalize(n+vec3(g,g.x)*.16);float ao=smoothstep(-1.15,.2,(P.y-uC.y)/uC.w);o=vec4(aire(nieve(P,n,V,1.,(.5+.5*ao),.08,.7,length(uCam-P)*uDet),P),1);}`];
export const TROZOS = [COMUN + `layout(location=0)in vec3 p;layout(location=1)in vec4 a;uniform mat4 uVP;out vec3 P;out float K;void main(){vec3 e=.72+.4*fract(vec3(a.w*7.3,a.w*13.1,a.w*29.7));float t=a.x*.9+a.w*9.,u=a.z*1.1;vec3 q=p*e;q=vec3(q.x*cos(t)-q.z*sin(t),q.y,q.x*sin(t)+q.z*cos(t));q=vec3(q.x,q.y*cos(u)-q.z*sin(u),q.y*sin(u)+q.z*cos(u));q+=sin(q.yzx*2.4+a.w*41.)*.24;q.y*=.8;K=q.y;P=a.xyz+q*a.w;gl_Position=uVP*vec4(P,1);}`,
  COMUN + LUZ + `in vec3 P;in float K;out vec4 o;uniform float uDet;void main(){vec3 n=normalize(cross(dFdx(P),dFdy(P))),V=normalize(uCam-P);if(dot(n,V)<0.)n=-n;n=normalize(n+vec3(0,.8,.1)+(texture(uRui,P.xz*.6+P.y*.4).rgb-.5)*.8);o=vec4(aire(nieve(P,n,V,1.,.62+.38*smoothstep(-1.,.4,K),.0,.0,1.)*1.2,P),1);}`];
export const ARBOL = [COMUN + `layout(location=0)in vec4 a;layout(location=1)in vec2 b;uniform mat4 uVP;uniform vec3 uOjo,uDir;uniform float uPlana,uT;out vec2 U;out vec3 P,R,F;flat out vec2 B;
void main(){vec2 q=vec2(gl_VertexID&1,gl_VertexID>>1);vec3 d=uPlana>.5?vec3(uDir.x,0,uDir.z):vec3(uOjo.x-a.x,0,uOjo.z-a.z);F=normalize(d);R=vec3(F.z,0,-F.x);float w=a.w*.5;P=a.xyz+R*(q.x-.5)*w+vec3(0,1,0)*q.y*a.w;P+=R*sin(uT*.8+a.x)*.05*q.y*q.y;U=vec2((q.x*.98+.01+b.x)/4.,1.-q.y);B=b;gl_Position=uVP*vec4(P,1);}`,
  COMUN + LUZ + `in vec2 U;in vec3 P,R,F;flat in vec2 B;uniform sampler2D uLam;out vec4 o;void main(){vec4 t=texture(uLam,U);if(t.a<.12)discard;{float al=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))));vec3 e=uFarol.xyz-uCam,q=P-uCam;float l=length(e),x=dot(q,e/l);if(length(q)<11.*al)discard;if(l<45.&&x<l-.8&&mix(.22,1.,smoothstep(1.2,3.4,length(q-e/l*x)))<al)discard;}vec2 n2=t.rg*2.-1.;vec3 n=normalize(R*n2.x+vec3(0,1,0)*n2.y+F*sqrt(max(.05,1.-dot(n2,n2))));float ni=smoothstep(.42,.62,t.b),s=t.b<.5?t.b*2.:t.b;float vis=sombra(P+F*1.2+L*.8,vec3(0));vec3 V=normalize(uCam-P);
 vec3 h=vec3(.018,.030,.026)*(.5+1.2*B.y)*s*4.*(CLUNA*max(0.,dot(n,L)*.7+.3)*vis+vec3(.10,.17,.30));vec3 k=vec3(.90,.94,1.)*(CLUNA*max(0.,dot(n,L)*.8+.2)*vis+vec3(.075,.135,.27)*(n.y*.4+.7))*s;vec4 w=faro(P);vec3 c=mix(h,k,ni)+mix(vec3(.05,.06,.04),vec3(.9),ni)*CALIDA*(w.x*.7*exp(-max(0.,P.y-6.)*.15)+farol(P,n));
 o=vec4(aire(c,P),clamp((t.a-.45)/max(fwidth(t.a),.0001)+.5,0.,1.));}`];
export const NEGROARBOL = CAB + `in vec2 U;uniform sampler2D uLam;void main(){if(texture(uLam,U).a<.4)discard;}`;

/* ---------- el polvo del alud, con volumen ---------- */
export const RUIDO = [TRI, COMUN + `in vec2 uv;out vec4 o;uniform float uZ;
float wo(vec3 p,float n){p*=n;ivec3 i=ivec3(floor(p));vec3 q=fract(p);float m=9.;for(int z=-1;z<2;z++)for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){ivec3 k=ivec3(x,y,z);vec3 d=vec3(k)+dado3((i+k+int(n)*4)%int(n)+17*int(n))-q;m=min(m,dot(d,d));}return 1.-min(1.,sqrt(m));}
void main(){vec3 p=vec3(uv,uZ);float a=wo(p,4.),b=wo(p,8.),c=wo(p,14.),d=wo(p,24.);o=vec4(a*.62+b*.26+c*.12,b*.6+c*.4,c*.6+d*.4,1);}`];
export const VOL = { x: -80, z: -200, w: 160, h: 28, d: 240, nx: 64, ny: 16, nz: 96 };   // la caja del polvo, en metros sobre el suelo
export const POLVO = [TRI, COMUN + `in vec2 uv;out vec4 o;uniform mat4 uInv;uniform vec3 uCam,uMin,uMax,uDesp;uniform sampler2D uG,uFaro,uAntes;uniform highp sampler2D uZb;uniform sampler3D uV,uR;uniform float uPasos,uCuadro,uT,uMezcla;uniform vec4 uFarol;
// Entre la cámara y el esquiador el polvo se aparta, y su farol lo enciende por dentro
float claro(vec3 p){vec3 e=uFarol.xyz-uCam;float l=length(e);e/=l;float t=dot(p-uCam,e),r=length(p-uCam-e*min(t,l));return mix(1.,smoothstep(1.6,5.5,r+max(0.,t-l)*.9),step(.001,uFarol.w));}
void main(){vec4 q=uInv*vec4(uv*2.-1.,1,1);vec3 d=q.xyz/q.w-uCam;float l=length(d);d/=l;float zb=texture(uZb,uv).r;vec4 w=uInv*vec4(vec3(uv,zb)*2.-1.,1);float tf=zb>=1.?1e5:length(w.xyz/w.w-uCam);
 vec3 a=(uMin-uCam)/d,b=(uMax-uCam)/d,m0=min(a,b),m1=max(a,b);float t0=max(max(m0.x,m0.y),max(m0.z,1.)),t1=min(min(m1.x,m1.y),min(m1.z,tf));vec4 s=vec4(0,0,0,1);
 if(t1>t0){float n=uPasos,dt=max((t1-t0)/n,.9);float j=fract(52.9829189*fract(dot(gl_FragCoord.xy+uCuadro*5.588238,vec2(.06711056,.00583715))));float t=t0+dt*j;float mu=dot(d,L),fa=.75+.55*pow(max(0.,mu*.5+.5),4.);
  for(float i=0.;i<n;i++){if(t>t1||s.a<.02)break;vec3 p=uCam+d*t;vec2 ug=vec2((p.x+80.)/160.,-p.z/200.);float al=p.y-texture(uG,clamp(ug,.004,.996)).b;vec3 v=vec3((p.x-${f(VOL.x)})/${f(VOL.w)},al/${f(VOL.h)},(p.z-${f(VOL.z)})/${f(VOL.d)});
   if(al>-2.&&v.y<1.&&v.x>0.&&v.x<1.&&v.z<1.){vec4 k=texture(uV,vec3(v.x,max(v.y,.03),v.z));if(k.r>.012){vec3 c=p-uDesp;float r1=texture(uR,c/21.).r,r2=texture(uR,c/7.6+vec3(0,uT*.03,0)).g,r3=texture(uR,c/3.1).b;float e=k.r*1.95-(1.-r1)*.76-(1.-r2)*.36-(1.-r3)*.16;float de=smoothstep(0.,.34,e)*(.25+.75*min(1.,k.r*2.2));if(de>.003)de*=claro(p);
     if(de>.003){float T=k.g,hu=smoothstep(-.05,.5,e);vec3 c1=CLUNA*(T*T*.95+.06)*fa*mix(.62,1.22,smoothstep(.35,.85,r1*.55+r2*.45))+vec3(.085,.145,.285)*mix(1.,.55,(1.-T)*hu);vec2 uf=(p.xz-vec2(${f(FAROL.x)},${f(FAROL.z)}))/vec2(${f(FAROL.w)},${f(FAROL.h)});if(all(greaterThan(uf,vec2(0)))&&all(lessThan(uf,vec2(1))))c1+=CALIDA*texture(uFaro,uf).r*1.5*exp(-max(0.,al)*.20);
      if(uFarol.w>0.){vec3 w=uFarol.xyz-p;c1+=vec3(1.,.50,.17)*uFarol.w*1.5/(dot(w,w)+9.);}
      float x=exp(-de*dt*.62);s.rgb+=s.a*(1.-x)*c1;s.a*=x;}}}t+=dt;}}
 vec4 z=texture(uAntes,uv);o=mix(s,z,uMezcla);}`];
export const PONPOLVO = [TRI, CAB + `in vec2 uv;out vec4 o;uniform sampler2D uP;uniform vec2 uTam;void main(){vec2 e=.6/uTam;vec4 s=(texture(uP,uv+e)+texture(uP,uv-e)+texture(uP,uv+vec2(e.x,-e.y))+texture(uP,uv+vec2(-e.x,e.y)))*.25;o=vec4(s.rgb,s.a);}`];

/* ---------- lo suelto: polvillo, humo, copos y halos ---------- */
export const MOTAS = [COMUN + `layout(location=0)in vec4 a;layout(location=1)in vec4 b;uniform mat4 uVP;uniform vec2 uEsc;out vec2 Q;out vec3 P;flat out vec4 A;flat out float Z;void main(){Q=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;P=a.xyz;A=b;vec4 c=uVP*vec4(P,1);Z=c.w;float t=b.y+b.x*3.;mat2 r=mat2(cos(t),-sin(t),sin(t),cos(t));c.xy+=(r*Q)*uEsc*a.w;gl_Position=c;}`,
  COMUN + `in vec2 Q;in vec3 P;flat in vec4 A;flat in float Z;out vec4 o;uniform sampler2D uRui,uFaro;uniform highp sampler2D uZb;uniform vec2 uTam,uLen;
void main(){float r=length(Q);if(r>1.)discard;float zb=texelFetch(uZb,ivec2(gl_FragCoord.xy),0).r,zl=uLen.y/(uLen.x+zb*2.-1.);float bl=clamp((zl-Z)/1.2+.4,0.,1.);
 if(A.w>1.5){float g=exp(-r*r*7.)*.5+exp(-r*r*60.);o=vec4(CALIDA*g*A.z*(1.-smoothstep(.75,1.,r))*bl,0.);return;}
 float n=texture(uRui,Q*.13+A.x*7.).b*.65+texture(uRui,Q*.31+A.x*3.).b*.35;float a=smoothstep(1.,.15,r+(.5-n)*1.15)*A.z*bl;vec2 u=(P.xz-vec2(${f(FAROL.x)},${f(FAROL.z)}))/vec2(${f(FAROL.w)},${f(FAROL.h)});float w=all(greaterThan(u,vec2(0)))&&all(lessThan(u,vec2(1)))?texture(uFaro,u).r:0.;
 vec3 c=(A.w>.5?vec3(.20,.225,.27):vec3(.52,.62,.80))*(.75+.5*n)+CALIDA*w*(A.w>.5?.10:.6);o=vec4(c*a,a);}`];
export const COPOS = [COMUN + `uniform mat4 uVP;uniform vec3 uCam;uniform vec2 uEsc,uPix;uniform float uT,uNieva;uniform sampler2D uFaro;out vec2 Q;flat out vec4 C;
void main(){vec3 h=dado3(ivec3(gl_InstanceID,7,1)),g=dado3(ivec3(gl_InstanceID,3,2));vec3 B=vec3(84,60,110);float v=1.4+1.5*g.x;vec3 p=h*B+vec3(uT*(.9+.7*uNieva)+sin(uT*(.5+g.y)+g.z*6.)*.9,-uT*v,uT*.5+cos(uT*(.6+g.z)+g.x*6.)*.7);p=mod(p,B)+vec3(-42.,uCam.y-46.,uCam.z-114.);
 vec4 c=uVP*vec4(p,1);Q=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;float s=.034+.05*g.y*g.y,m=c.w*uPix.y*1.05;float k=max(s,m);vec2 u=(p.xz-vec2(${f(FAROL.x)},${f(FAROL.z)}))/vec2(${f(FAROL.w)},${f(FAROL.h)});float w=all(greaterThan(u,vec2(0)))&&all(lessThan(u,vec2(1)))?textureLod(uFaro,u,0.).r*exp(-max(0.,p.y-3.)*.22):0.;
 C=vec4(vec3(.42,.52,.70)+CALIDA*w*2.,.85*min(1.,s*s/(m*m)*2.2)*smoothstep(1.5,7.,c.w)*step(h.x*.999,1.));c.xy+=Q*uEsc*k;gl_Position=c;}`,
  COMUN + `in vec2 Q;flat in vec4 C;out vec4 o;void main(){float a=smoothstep(1.,.2,length(Q))*C.a;o=vec4(C.rgb*a,a);}`];
export const REVELA = [TRI, COMUN + `in vec2 uv;out vec4 o;uniform sampler2D uC;uniform float uExp,uT,uVelo;uniform vec2 uTam;
vec3 tono(vec3 x){x*=uExp;x=mix(vec3(dot(x,vec3(.2126,.7152,.0722))),x,1.08);return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
void main(){vec3 c=texture(uC,uv).rgb,b=vec3(0);float s=0.;for(int i=0;i<6;i++){float l=float(i)+1.5,w=1./(1.+float(i)*.55);vec2 e=exp2(l)*.5/uTam;b+=w*.25*(textureLod(uC,uv+e,l).rgb+textureLod(uC,uv-e,l).rgb+textureLod(uC,uv+vec2(e.x,-e.y),l).rgb+textureLod(uC,uv+vec2(-e.x,e.y),l).rgb);s+=w;}
 b/=s;c=mix(c,b,.11)+max(b-.35,0.)*.18;c=mix(c,vec3(.34,.44,.62)*(.8+.4*texture(uC,uv).b),uVelo);vec2 v=uv-.5;c*=1.-.45*dot(v,v);c=tono(c);c=pow(c,vec3(1./2.2));float g=fract(sin(dot(gl_FragCoord.xy+fract(uT)*61.,vec2(12.9898,78.233)))*43758.5453);o=vec4(c+(g-.5)*.014,1);}`];
