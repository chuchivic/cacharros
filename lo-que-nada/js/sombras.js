// Sombreadores del valle y de la niebla. Salen de mar-de-niebla; aquí la niebla nota además al animal. Cómo encajan: README.md
import { CAB, TRI } from './gl.js';
export const COMUN = CAB + `
const float LADO=2000.;const vec2 ORI=vec2(-1000.,-1440.);
float sat(float x){return clamp(x,0.,1.);}
float h21(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*vn(p);p=mat2(1.6,1.2,-1.2,1.6)*p+7.;a*=.5;}return s;}
`;

/* ---------- el aire: un cielo calculado, no pintado ---------- */
export const CIELO = [TRI, CAB + `in vec2 uv;out vec4 o;uniform vec3 uSol;
const float RT=6360.,RA=6440.;const vec3 BR=vec3(5.8,13.5,33.1)*1e-3,BO=vec3(.65,1.88,.085)*1e-3;const float BM=.0062;
float sale(vec3 p,vec3 d,float R){float b=dot(p,d),c=dot(p,p)-R*R,q=b*b-c;return q<0.?-1.:-b+sqrt(q);}
float choca(vec3 p,vec3 d){float b=dot(p,d),c=dot(p,p)-RT*RT,q=b*b-c;return q<0.||b>0.?-1.:-b-sqrt(q);}
vec3 den(float h){return vec3(exp(-h/8.),exp(-h/1.3),max(0.,1.-abs(h-25.)/15.));}
vec3 T(vec3 t){return exp(-(BR*t.x+BM*1.1*t.y+BO*t.z));}
void main(){float az=uv.x*6.28318,v=uv.y*2.-1.,el=sign(v)*v*v*1.5708;vec3 s=vec3(sqrt(max(0.,1.-uSol.y*uSol.y)),uSol.y,0),d=vec3(cos(el)*cos(az),sin(el),cos(el)*sin(az));
 vec3 p=vec3(0,RT+1.,0);float L=sale(p,d,RA),g=choca(p,d);if(g>0.)L=g;vec3 od=vec3(0),R=vec3(0),M=vec3(0),mu=vec3(0);const int N=28;float t0=0.;
 for(int i=0;i<N;i++){float t1=L*pow(float(i+1)/float(N),1.7),dt=t1-t0;vec3 q=p+d*(t0+t1)*.5;t0=t1;float h=length(q)-RT;vec3 n=den(h);od+=n*dt*.5;
  float ls=sale(q,s,RA)/8.;vec3 ol=vec3(0);for(int j=0;j<8;j++)ol+=den(length(q+s*(float(j)+.5)*ls)-RT)*ls;vec3 a=T(od);float w=smoothstep(-6.,3.,choca(q,s)<0.?3.:-6.);
  vec3 l=a*T(ol)*w;R+=l*n.x*dt;M+=l*n.y*dt;mu+=a*n.x*dt;od+=n*dt*.5;}
 float c=dot(d,s),fr=.0597*(1.+c*c),k=.76,fm=.119*(1.-k*k)*(1.+c*c)/((2.+k*k)*pow(1.+k*k-2.*k*c,1.5));
 vec3 col=20.*(R*BR*fr+M*BM*fm);col+=BR*mu*vec3(.9,1.,1.15)*(.03+.42*smoothstep(-.09,.2,uSol.y)); // lo que rebota más de una vez
 o=vec4(min(col,vec3(60.)),1);}`];

/* ---------- ruido en 3D que se repite ---------- */
export const RUIDO = [TRI, CAB + `in vec2 uv;out vec4 o;uniform float uZ;
vec3 h3(vec3 p,float n){p=mod(p,n);p=fract(p*vec3(.1031,.1030,.0973)+n*.013);p+=dot(p,p.yxz+33.33);return fract((p.xxy+p.yxx)*p.zyx);}
float per(vec3 p,float n){vec3 i=floor(p),f=fract(p),u=f*f*f*(f*(f*6.-15.)+10.);float r=0.;for(int k=0;k<8;k++){vec3 e=vec3(k&1,(k>>1)&1,k>>2);vec3 g=h3(i+e,n)*2.-1.;vec3 w=mix(1.-u,u,e);r+=dot(g,f-e)*w.x*w.y*w.z;}return r;}
float wor(vec3 p,float n){vec3 i=floor(p),f=fract(p);float d=9.;for(int x=-1;x<2;x++)for(int y=-1;y<2;y++)for(int z=-1;z<2;z++){vec3 e=vec3(x,y,z),q=e+h3(i+e,n)-f;d=min(d,dot(q,q));}return 1.-sqrt(d);}
float fp(vec3 p,float n){float s=0.,a=.5;for(int i=0;i<4;i++){s+=a*per(p*n,n);n*=2.;a*=.5;}return s;}
void main(){vec3 p=vec3(uv,uZ);vec3 w=p+.05*vec3(per(p*4.,4.),per(p*4.+1.7,4.),per(p.zxy*4.,4.));
 float a=fp(p,4.)*.9+.5,b=wor(p*5.,5.)*.62+wor(p*10.,10.)*.25+wor(p*20.,20.)*.13,c=1.-abs(fp(w,5.))*3.2;
 o=vec4(clamp(mix(a,b,.36),0.,1.),clamp(fp(w,6.)*1.15+.5,0.,1.),clamp(c,0.,1.),1);}`];

/* ---------- la niebla que se mueve: grosor y viento, vistos desde arriba ---------- */
export const MUEVE = [TRI, COMUN + `in vec2 uv;layout(location=0)out vec4 oS;layout(location=1)out vec4 oD;
uniform sampler2D uS,uD,uZ;uniform float dt,uNivel,uT,uN,uAnsia;uniform vec4 uTrazo;uniform vec4 uDedo;uniform vec2 uViento;uniform vec4 uBi[8],uBv[8],uOla,uCanto,uMarea;
void main(){float px=1./uN,m=LADO/uN;vec2 x=ORI+uv*LADO;vec4 s0=texture(uS,uv);vec2 ant=uv-s0.yz*dt/LADO;vec4 s=texture(uS,ant);vec2 v=s.yz;float z=texture(uZ,uv).r;
 vec2 ex=vec2(px,0),ey=vec2(0,px);vec4 l=texture(uS,uv-ex),r=texture(uS,uv+ex),b=texture(uS,uv-ey),a=texture(uS,uv+ey);
 float zl=texture(uZ,uv-ex).r,zr=texture(uZ,uv+ex).r,zb=texture(uZ,uv-ey).r,za=texture(uZ,uv+ey).r,H=z+s0.x;
 // un vecino seco y más alto es una pared: no empuja
 #define AL(q,zz) (q.x<.4&&zz>H?H:zz+q.x)
 vec2 gr=vec2(AL(r,zr)-AL(l,zl),AL(a,za)-AL(b,zb))/(2.*m);
 float n=vn(x/210.+uT*.012)+.5*vn(x/90.-uT*.02);vec4 dv=texture(uD,ant),dl=texture(uD,uv-ex),dr=texture(uD,uv+ex),db=texture(uD,uv-ey),da=texture(uD,uv+ey);float surco=mix(dv.z,(dl.z+dr.z+db.z+da.z)*.25,.10);
 float su=uMarea.w*exp(-dot(x-uMarea.xy,x-uMarea.xy)/(uMarea.z*uMarea.z)),eq=max(0.,uNivel+su+(n-.75)*9.-z);
 float ansia=mix(uAnsia,.9,sat(su/12.));
 // la ola: un muro de niebla que corre hacia fuera y deja el suelo limpio detrás
 float od=distance(x,uOla.xy),dentro=smoothstep(uOla.z-10.,uOla.z-85.,od)*uOla.w,banda=exp(-pow((od-uOla.z+18.)/27.,2.))*min(1.,uOla.w*1.2)*exp(-max(0.,z-uNivel+6.)/16.);float eq0=eq;eq*=1.-dentro;ansia=mix(ansia,2.6,dentro);
 // el animal levanta la superficie al pasar por debajo
 float sube=0.,arr=0.,raja=0.;vec2 va=vec2(0);for(int i=0;i<8;i++){vec2 q=(x-uBi[i].xy)/uBi[i].w;float r2=dot(q,q),k=exp(-r2)*uBi[i].z;sube=max(sube,k);va+=uBv[i].xy*k;arr+=k;raja=max(raja,exp(-r2*.75)*uBv[i].z);}
 surco=max(surco*exp(-.035*dt),raja);
 // detrás queda un surco: hondo en el centro y con un cordón a cada lado, que se va abriendo
 float hay=smoothstep(3.,14.,eq);eq+=hay*(20.*smoothstep(.04,.20,surco)*smoothstep(.55,.28,surco)-24.*smoothstep(.34,.66,surco))*(1.-sat(sube*1.2));ansia=mix(ansia,3.,smoothstep(.03,.15,surco));
 eq+=sube*27.*hay;ansia=mix(ansia,4.,sat(sube*1.5));eq=max(eq,0.);
 float h=mix(s.x,(l.x+r.x+a.x+b.x)*.25,.03);h-=h*clamp((r.y-l.y+a.z-b.z)/(2.*m),-3.,3.)*dt;h+=(eq-h)*(1.-exp(-ansia*dt));
 {float cs=(distance(x,uCanto.xy)-uCanto.z)/17.;h=max(0.,h+uCanto.w*hay*30.*cs*exp(-cs*cs)*dt);}   // el canto riza la superficie
 v-=1.5*clamp(gr,-1.6,1.6)*(1.-.85*sat(sube+surco*1.6))*dt;v=mix(v,(l.yz+r.yz+a.yz+b.yz)*.25,.02);
 float rot=(r.z-l.z-a.y+b.y)/(2.*m);vec2 gc=vec2(abs(r.w)-abs(l.w),abs(a.w)-abs(b.w));gc/=length(gc)+1e-4;v+=vec2(gc.y,-gc.x)*s0.w*m*.55*dt;   // que los remolinos no se borren
 v=mix(uViento*.5,v,exp(-.22*dt));if(arr>0.)v+=(va/max(arr,.001)*.62-v)*sat(arr)*(1.-exp(-3.*dt));
 if(uOla.w>0.){vec2 e=(x-uOla.xy)/max(od,1.);float ru=.45+1.1*fb(x/64.+uT*.15);v=mix(v,e*58.*ru,banda*(1.-exp(-9.*dt)));h+=(max(eq0,h)*.4+max(0.,eq0)*.6+17.*ru*(1.-.6*smoothstep(150.,600.,uOla.z))-h)*banda*(1.-exp(-7.*dt));}
 if(uDedo.z>0.){vec2 A=uTrazo.xy,B=uTrazo.zw,e=B-A,q=x-A;float k=sat(dot(q,e)/max(dot(e,e),1e-4));vec2 d=q-e*k;float R=uDedo.w,rr=length(d)/R,G=exp(-rr*rr*1.3);
  v+=(uDedo.xy*.55-v)*G*(1.-exp(-9.*dt))*step(1.,length(uDedo.xy));v+=d/max(length(d),1.)*rr*exp(-rr*rr)*R*2.2*dt*uDedo.z;h*=exp(-G*13.*dt*uDedo.z);}
 float V=length(v);v*=min(1.,62./max(V,.01));float bo=smoothstep(.5,.47,max(abs(uv.x-.5),abs(uv.y-.5)));h=mix(eq,clamp(h,0.,260.),bo);v*=bo;
 vec2 d=dv.xy;d+=(v-uViento*.5)*dt;d*=exp(-(.05+9.*banda+.8*dentro)*dt);d*=min(1.,mix(75.,36.,sat(uOla.w))/max(length(d),1.));
 oS=vec4(h,v,rot);oD=vec4(d,surco*bo*(1.-sat(dentro+banda)),1);}`];
// De lo anterior, lo que hace falta para pintar: techo, grosor, y hasta qué altura no llega el sol
export const PLANO = [TRI, COMUN + `in vec2 uv;layout(location=0)out vec4 oM;layout(location=1)out vec4 oA;uniform sampler2D uS,uD,uZ;uniform vec3 uSol;uniform float uNivel;
float techo(vec2 q){if(q.x<0.||q.y<0.||q.x>1.||q.y>1.)return uNivel;float h=textureLod(uS,q,0.).x;return textureLod(uZ,q,0.).r+h-16.*(1.-sat(h/12.));}
void main(){float h=texture(uS,uv).x,z=texture(uZ,uv).r;oM=vec4(z+h,h,texture(uD,uv).xy);
 vec2 d=normalize(uSol.xz);float te=max(.05,uSol.y/length(uSol.xz)),A=-99.,s=0.,sm=0.;for(int i=0;i<26;i++){float T=techo(uv+d*s/LADO)-s*te;A=max(A,T);s+=5.+s*.13;}float al=z+h;for(int i=0;i<8;i++){float a=float(i)*.785;al=max(al,techo(uv+vec2(cos(a),sin(a))*(i%2==0?20.:38.)/LADO));}
 // hacia dónde cae la superficie: 1 si mira al sol, -1 si le da la espalda. Sin esto, un bulto blanco sobre blanco no se ve
 vec2 e=d/LADO;float w=(techo(uv-e*13.)-techo(uv+e*13.))/26.+(techo(uv-e*30.)-techo(uv+e*30.))/60.;oA=vec4(A,al,texture(uD,uv).z,clamp(w*1.55,-1.,1.));}`];

/* ---------- el valle ---------- */
export const SOMBRA = `uniform sampler2DShadow uSo;uniform mat4 uLuz;
float sombra(vec3 p,vec3 n){vec4 q=uLuz*vec4(p+n*.7,1);vec3 s=q.xyz*.5+.5;if(any(lessThan(s,vec3(.001)))||any(greaterThan(s,vec3(.999))))return 1.;s.z-=.00025;vec2 e=1.1/vec2(textureSize(uSo,0));float r=0.;for(int i=0;i<4;i++)r+=texture(uSo,vec3(s.xy+e*vec2(i<2?-.5:.5,(i&1)==0?-.5:.5)*(i<2?1.3:.8),s.z));return r*.25;}
`;
// Se guarda sin luz: en uno, el color a la sombra (luz del cielo); en otro, el color al sol; aparte, lo que alumbra solo
const SALIDA = `layout(location=0)out vec4 o0;layout(location=1)out vec4 o1;
void pon(vec3 c,vec3 n,float ao,float sol,float luz,float a){o0=vec4(c*mix(.42,1.,n.y*.5+.5)*ao,a);o1=vec4(c*sol,luz);}
`;
export const SUELO = [CAB + `layout(location=0)in vec3 p;layout(location=1)in vec3 n;out vec3 P,N;uniform mat4 uVP;void main(){P=p;N=n;gl_Position=uVP*vec4(p,1);}`,
  COMUN + SOMBRA + SALIDA + `in vec3 P,N;uniform sampler2D uSuelo;uniform vec3 uSol,uCam;uniform float uLejos;
void main(){vec2 u=(P.xz-ORI)/LADO;bool d=all(greaterThan(u,vec2(.004)))&&all(lessThan(u,vec2(.996)));if(uLejos>.5&&d)discard;float D=distance(P,uCam),k=1./(1.+D*.004);vec3 n=normalize(N);
 float f1=fb(P.xz*.35),f2=vn(P.xz*2.7),f3=fb(P.xz*.012);n=normalize(n+vec3(vn(P.xz*.9)-.5,0,vn(P.xz*.9+40.)-.5)*.5*k+vec3(fb(P.xz*.02)-.5,0,fb(P.xz*.02+9.)-.5)*uLejos*.9);vec3 c;
 if(uLejos<.5){c=pow(texture(uSuelo,u).rgb,vec3(2.2));c*=mix(1.,.55+.9*f1,.75);c*=1.+(f2-.5)*.7*k;}
 else{c=mix(vec3(.030,.042,.020),vec3(.075,.075,.035),smoothstep(.42,.62,f3));c=mix(c,vec3(.19,.17,.15),smoothstep(.70,.55,N.y+.16*(f1-.5)));c*=.6+.8*vn(P.xz*.07);}
 float s=max(0.,dot(n,uSol));pon(c,n,.85,s*(uLejos>.5?1.:sombra(P,normalize(N))),0.,1.);}`];
export const MALLA = [CAB + `layout(location=0)in vec3 p;layout(location=1)in vec3 n;layout(location=2)in vec2 t;layout(location=3)in vec3 c;layout(location=4)in float m;out vec3 P,N,C;out vec2 U;flat out float M;uniform mat4 uVP;void main(){P=p;N=n;C=c;U=t;M=m;gl_Position=uVP*vec4(p,1);}`,
  COMUN + SOMBRA + SALIDA + `in vec3 P,N,C;in vec2 U;flat in float M;uniform vec3 uSol,uCam;
float ca(vec2 q,vec2 r,float s){vec2 d=abs(q)-r;return 1.-smoothstep(-s,s,max(d.x,d.y));}
void main(){vec3 n=normalize(N),c=C;if(!gl_FrontFacing&&M<3.5&&M>2.5)n=-n;float luz=0.,g=length(fwidth(U)),ao=1.,man=fb(P.xz*.6+P.y*.8);
 if(M<.5){c*=.72+.5*man;c*=.93+.14*vn(vec2(P.x+P.z,P.y)*5.);vec2 f=fract(U),i=floor(U);float s=max(g,.012),r=h21(i+floor(U.x*.1)*3.7);bool pu=i.y<.5&&h21(vec2(i.x,3.))<.24;vec2 q=pu?f-vec2(.5,.36):f-vec2(.5,.50),w=pu?vec2(.21,.37):vec2(.17,.25);
  c=mix(c,c*.62+.1,ca(q,w+.05,s)*.6);float v=ca(q,w,s);vec3 cr=pu?vec3(.10,.055,.03):vec3(.035,.04,.045);bool con=!pu&&r<.35;c=mix(c,con?vec3(.10,.13,.09):cr,v);
  if(!pu&&!con){float ma=1.-smoothstep(.012,.012+s,min(abs(q.x),abs(q.y+.03)));c=mix(c,vec3(.42,.38,.32),ma*v*.8);luz=r>.80?v*(1.-ma*.7)*(.5+.5*fract(r*91.)):0.;}
  ao=.72+.28*smoothstep(0.,.8,U.y);c*=mix(1.,.86,smoothstep(.25,0.,U.y));}
 else if(M<1.5){float t=.5+.5*cos(U.x*20.),fi=.5+.5*cos(U.y*17.),k=1.-smoothstep(.1,.5,g);c*=.62+.75*man;c*=mix(.85,.55+.5*t,k)*mix(1.,.82+.22*fi,k);c=mix(c,vec3(.17,.17,.09),smoothstep(.58,.8,fb(P.xz*.45+20.))*.5);}
 else if(M<2.5)c*=.7+.55*man;
 else if(M>3.5&&M<4.5){c*=.66+.6*man;c*=.9+.16*vn(vec2(P.x+P.z,P.y)*vec2(1.2,2.6)*1.6);vec2 q=vec2(U.x-.5,U.y);float a=ca(q-vec2(0,.845),vec2(.17,.055),.006);a=max(a,1.-smoothstep(.155,.18,length((q-vec2(0,.9))*vec2(1.,4.2))));c=mix(c,vec3(.02),a);c*=1.-.35*(ca(q-vec2(0,.76),vec2(.6,.006),.003)+ca(q-vec2(0,.42),vec2(.6,.005),.003));c=mix(c,vec3(.02),ca(q-vec2(0,.56),vec2(.04,.05),.006));}
 else if(M>4.5&&M<5.5)c*=.7+.5*man;
 else if(M>5.5){c*=.7+.55*man;}
 float s=max(0.,dot(n,uSol));pon(c,n,ao,s*sombra(P,n),luz,1.);}`];
export const ARBOL = [CAB + `layout(location=0)in vec4 a;layout(location=1)in vec2 b;uniform mat4 uVP;uniform vec3 uOjo,uDir;uniform float uPlana;out vec2 U;out vec3 P,R,F;flat out vec2 B;
void main(){vec2 q=vec2(float(gl_VertexID&1),float(gl_VertexID>>1));vec3 f=uPlana>.5?vec3(uDir.x,0,uDir.z):vec3(uOjo.x-a.x,0,uOjo.z-a.z);f=normalize(f);vec3 r=vec3(f.z,0,-f.x);float an=a.w*.5*(b.x>5.5?1.35:1.);float es=fract(b.y*7.3)<.5?-1.:1.;
 P=a.xyz+r*(q.x-.5)*an*es+vec3(0,q.y*a.w,0);R=r*es;F=f;U=vec2((b.x+q.x)/8.,1.-q.y);B=b;gl_Position=uVP*vec4(P,1);}`,
  COMUN + SOMBRA + SALIDA + `in vec2 U;in vec3 P,R,F;flat in vec2 B;uniform sampler2D uLam;uniform vec3 uSol;
void main(){vec4 t=texture(uLam,U);vec2 tx=vec2(textureSize(uLam,0)),dx=dFdx(U*tx),dy=dFdy(U*tx);float l=max(0.,.5*log2(max(dot(dx,dx),dot(dy,dy))));float a=t.a*(1.+l*.11);a=sat((a-.5)/max(fwidth(a),.08)+.5);if(a<.06)discard;
 vec2 q=t.rg*2.-1.;vec3 n=normalize(R*q.x+vec3(0,q.y+.12,0)+F*sqrt(max(.05,1.-dot(q,q))));vec3 c;float v=B.y;
 if(B.x<3.5)c=mix(vec3(.026,.052,.024),vec3(.050,.072,.026),v);else if(B.x<5.5)c=mix(mix(vec3(.26,.135,.035),vec3(.20,.17,.045),sat(v*2.)),vec3(.20,.085,.03),sat(v*3.-2.));else c=mix(vec3(.05,.07,.025),vec3(.13,.09,.035),v*v);
 float s=t.b;if(B.x>3.5&&B.x<5.5)c=mix(vec3(.075,.062,.05),c,smoothstep(.18,.34,s));c*=.55+s*1.5;float d=dot(n,uSol),tr=pow(sat(-dot(F,uSol)),2.)*.55;   // a contraluz, las hojas dejan pasar algo
 pon(c,n,.35+.75*s,(max(0.,d*.8+.2)+tr*s)*(.35+.9*s)*sombra(P+uSol*2.5,uSol),0.,a);}`];
export const NEGRO = CAB + `void main(){}`;
export const NEGROARBOL = CAB + `in vec2 U;in vec3 P,R,F;flat in vec2 B;uniform sampler2D uLam;void main(){if(texture(uLam,U).a<.4)discard;}`;

/* ---------- la niebla, a pasos por el rayo ---------- */
export const AIRE = `uniform sampler2D uCielo;uniform vec3 uSol,uCSol,uAmb,uCam;
vec3 cielo(vec3 d){float el=asin(clamp(d.y,-1.,1.)),v=sign(el)*sqrt(abs(el)/1.5708);float a=atan(d.z,d.x)-atan(uSol.z,uSol.x);return textureLod(uCielo,vec2(fract(a/6.28318),v*.5+.5),0.).rgb;}
vec3 bruma(vec3 d){return cielo(normalize(vec3(d.x,max(d.y,.0)*.3+.035,d.z)));}
vec3 queda(float t){return exp(-vec3(.62,.95,1.55)*1e-4*t*t/(t+1100.));}
`;
export const CAPA = `uniform sampler2D uM,uA;uniform float uNivel,uEspeso;
vec2 aP(vec2 x){return (x-ORI)/LADO;}
float den0(vec2 u){vec2 a=abs(u-.5);return step(max(a.x,a.y),.4985);}
vec4 capa(vec2 x){vec2 u=aP(x);return den0(u)>.5?textureLod(uM,u,0.):vec4(uNivel,60.,0,0);}
float tapaSol(vec2 x){vec2 u=aP(x);return den0(u)>.5?textureLod(uA,u,0.).r:uNivel;}
// lo que llega del sol bajo la niebla: rebota tanto que apaga mucho menos de lo que tapa
float llega(float hondo){float c=min(3.2,1./max(uSol.y,.05));return exp(-max(0.,hondo)*uEspeso*.30*c)*.86+.14*exp(-max(0.,hondo)*uEspeso*.06*c);}
`;
// La caja de niebla en 3D que acompaña al animal (humo.js). Guarda x: cuánta niebla hay (la misma cuenta que densa), yzw: cuánto se ha arrastrado.
export const CAJA = `uniform vec3 uVO;uniform float uVC,uVW;uniform ivec3 uNN;uniform ivec2 uTT;
vec4 lee3(sampler2D s,vec3 q){vec3 n=vec3(uNN);q=clamp(q,vec3(.5),n-.5);float y=q.y-.5,y0=floor(y),f=y-y0,y1=min(y0+1.,n.y-1.),t=float(uTT.x);vec2 A=n.xz*vec2(uTT);vec2 a=vec2(mod(y0,t),floor(y0/t)),b=vec2(mod(y1,t),floor(y1/t));return mix(textureLod(s,(a*n.xz+q.xz)/A,0.),textureLod(s,(b*n.xz+q.xz)/A,0.),f);}
// una celda suelta, sin interpolar: la mitad de lecturas que lee3
vec4 c3(sampler2D s,ivec3 i){i=clamp(i,ivec3(0),uNN-1);return texelFetch(s,ivec2(i.y%uTT.x,i.y/uTT.x)*uNN.xz+i.xz,0);}
float peso3(vec3 q){vec3 n=vec3(uNN);vec2 b=clamp(min(q.xz,n.xz-q.xz)/7.-.1,0.,1.);float a=clamp((n.y-q.y)/8.-.1,0.,1.);b=b*b*(3.-2.*b);return b.x*b.y*a;}
`;
export const FONDO = `
// Cuánta niebla toca en un punto según la rejilla en planta: 0 en la superficie, más hacia abajo
float toca2(vec3 p,vec4 M,vec3 ar,out float al){float g=sat(M.y/30.);vec3 q=vec3(p.xz-ar.xz-uViento*uT,p.y-ar.y+uT*.55).xzy;float n1=textureLod(uR,q*vec3(1.,1.4,1.)/330.,0.).r;al=M.x+(n1-.47)*46.*mix(.25,1.,g);return (al-p.y)/mix(7.,13.,g);}
`;
export const NIEBLA = [TRI, COMUN + AIRE + CAPA + CAJA + `in vec2 uv;out vec4 o;precision highp sampler3D;uniform sampler3D uR;uniform sampler2D uZb,uAntes,uZa,uVol,uVT;uniform sampler2DShadow uSo,uSA;uniform mat4 uInv,uLuz,uLuzA;uniform float uT,uCuadro,uMemoria,uTapa;uniform int uPasos;uniform vec2 uViento;` + FONDO + `
float hg(float c,float g){return .0796*(1.-g*g)/pow(1.+g*g-2.*g*c,1.5);}
float mapa(vec3 p){vec4 q=uLuz*vec4(p,1);vec3 s=q.xyz*.5+.5;float r=1.;if(!(any(lessThan(s,vec3(.001)))||any(greaterThan(s,vec3(.999)))))r=texture(uSo,vec3(s.xy,s.z-.0006));
 q=uLuzA*vec4(p,1);s=q.xyz*.5+.5;if(!(any(lessThan(s,vec3(.001)))||any(greaterThan(s,vec3(.999)))))r*=texture(uSA,vec3(s.xy,s.z-.004));return r;}
vec4 M;float alto,W3,E3,RJ,CU;
float densa(vec3 p,float t,bool fino){vec3 q3=(p-uVO)/uVC;W3=uVW>0.?peso3(q3)*uVW:0.;vec3 ar=vec3(M.z,0,M.w);float e=-9.,ro=1.,g=sat(M.y/30.);
 e=toca2(p,M,ar,alto);if(W3>0.){vec4 v=lee3(uVol,q3);E3=v.x;e=mix(max(e,-2.),v.x,W3);ar=mix(ar,v.yzw,W3);}else E3=e;
 if(e<-1.1)return 0.;vec3 q=vec3(p.x-ar.x-uViento.x*uT,p.y-ar.y+uT*.55,p.z-ar.z-uViento.y*uT);
 float d=e,k=(1.-sat(e*.22))*(1.+.8*RJ);float n2=textureLod(uR,q*vec3(1.,1.6,1.)/104.+vec3(.3,uT*.0011,.1),0.).g;d+=(n2-.5)*3.1*k;
 if(fino&&k>0.&&t<1500.){vec4 n=textureLod(uR,q*vec3(1.,1.3,1.)/33.+vec3(0,uT*.004,.5),0.);d+=((n.g-.5)*1.7+(n.b-.62)*.55)*k*smoothstep(1500.,500.,t);if(W3>0.)d+=(textureLod(uR,q/13.,0.).g-.5)*1.3*k*W3;}
 d=sat(d);return d*d*(3.-2.*d)*mix(smoothstep(0.,14.,M.y+(n2-.5)*8.),1.,W3)*(.72+.56*n2);}
float lin(float z){return 2.*3.*20000./(20003.-(z*2.-1.)*19997.);}
void main(){vec4 q=uInv*vec4(uv*2.-1.,1,1);vec3 d=normalize(q.xyz/q.w-uCam);ivec2 iz=ivec2(uv*vec2(textureSize(uZb,0)));float z=texelFetch(uZb,iz,0).r;float D=1e5;if(z<1.){vec4 w=uInv*vec4(uv*2.-1.,z*2.-1.,1);D=distance(w.xyz/w.w,uCam);}
 float Y=uTapa,c=dot(d,uSol),t=0.;vec3 S=vec3(0);float Tr=1.;
 float fin=min(D,15000.);
 // Por encima de Y solo hay niebla dentro de la caja: el rayo salta directo a una o a otra
 float tp=uCam.y>Y?(d.y<-.0005?(uCam.y-Y)/-d.y:1e6):0.,te0=1e6,te1=-1.;if(uVW>0.){vec3 a=(uVO-uCam)/d,b=(uVO+vec3(uNN)*uVC-uCam)/d,lo=min(a,b),hi=max(a,b);te0=max(0.,max(lo.x,max(lo.y,lo.z)));te1=min(hi.x,min(hi.y,hi.z));if(te1<te0)te0=1e6;}t=min(tp,te0);
 float j=fract(52.9829189*fract(dot(gl_FragCoord.xy+5.588238*mod(uCuadro,64.),vec2(.06711056,.00583715))));
 float ru=fract(52.9829189*fract(dot(gl_FragCoord.yx+31.7+5.588238*mod(uCuadro,64.),vec2(.06711056,.00583715))));vec3 uLado=normalize(vec3(uSol.z,.6,-uSol.x));float f0=mix(hg(c,.80),hg(c,-.15),.30),f1=mix(hg(c,.42),.0796,.35),f2=.0796;vec3 br=bruma(d);bool pri=true;vec3 nn=vec3(uNN)*uVC;float largo=1.;
 for(int i=0;i<uPasos;i++){if(t>=fin||Tr<.012)break;largo=1.+max(0.,float(i)-float(uPasos)*.45)*.07;vec3 p=uCam+d*t;if(p.y>Y+.05&&!(t>te0-.01&&t<te1)){float q=d.y<0.?tp:1e6;if(t<te0)q=min(q,te0);if(q<t||q>=fin)break;t=q+.02;continue;}M=capa(p.xz);vec2 up=aP(p.xz);vec4 A4=den0(up)>.5?textureLod(uA,up,0.):vec4(uNivel,M.x,0,0);RJ=A4.z;CU=A4.w*exp(-max(0.,p.y-M.x)/40.);float te=max(M.x,A4.g)+24.;vec3 b=(p-uVO)/nn;if(uVW>0.&&b.x>0.&&b.x<1.&&b.z>0.&&b.z<1.)te=max(te,textureLod(uVT,b.xz,0.).r);float sobre=p.y-te;
  if(sobre>0.){t+=largo*clamp(sobre*.6/max(-d.y,.06),5.,(t>te0&&t<te1?18.:60.)+t*.05)*(pri?.6+.4*j:.72+.5*fract(j+float(i)*.618));pri=false;continue;}
  float ds=(4.2+t*.0085)*(1.+1.1*(1.-Tr))*largo;p+=d*ds*j;float n=densa(p,t,true);
  if(n>.003){ds=min(ds,fin-t);float al=alto,w3=W3,alza=w3*sat((p.y-al)/14.);n*=1.+.9*w3+.8*alza;float s=n*uEspeso,h=mix(tapaSol(p.xz),al,.35)-p.y+(al-M.x)*.4;vec3 pl=p+uSol*13.;float cer=densa(pl,t,false),mas=0.;
   if(w3>.01){vec3 u=(uSol*34.)/uVC,q0=(p-uVO)/uVC;mas=(sat(lee3(uVol,q0+u).x*.5+.4)*30.+sat(lee3(uVol,q0+u*2.1).x*.5+.4)*36.)*alza;}
   float ta=max(0.,h)*uEspeso*min(3.2,1./max(uSol.y,.05))+cer*uEspeso*11.+mas*uEspeso;float so=mapa(p+uLado*(fract(ru+float(i)*.618)-.5)*min(46.,t*.07));
   vec3 L=uCSol*so*(f0*exp(-ta*.55)+.62*f1*exp(-ta*.17)+.42*f2*exp(-ta*.045))*(1.+(CU>0.?.9:.88)*CU)*(1.-.58*smoothstep(.3,.75,RJ));
   float hd=max(0.,al-p.y);L+=uAmb*(1.+.26*CU-.26*smoothstep(.3,.75,RJ))*(.24+.76*exp(-hd*.045))*(.80+.20*(1.-cer))*.98*(1.-.25*sat(mas/50.));
   vec3 qd=queda(t);L=L*qd+br*(1.-qd);float a=exp(-s*ds);S+=Tr*L*(1.-a);Tr*=a;}
  t+=ds;}
 Tr=Tr<.012?0.:Tr;vec4 r=vec4(S,Tr);if(any(isnan(r)))r=vec4(0,0,0,1);float la=lin(z),lb=lin(texelFetch(uZa,iz,0).r);o=mix(r,texture(uAntes,uv),uMemoria*(abs(la-lb)>.02*la?.25:1.));}`];

// El grano que queda se quita mezclando cada punto con sus vecinos, sin pasar de un borde a otro
export const LIMPIA = [TRI, CAB + `in vec2 uv;out vec4 o;uniform sampler2D uN,uZb;uniform float uLimpia;float lin(float z){return 2.*3.*20000./(20003.-(z*2.-1.)*19997.);}
void main(){ivec2 i=ivec2(gl_FragCoord.xy),n=textureSize(uN,0)-1;vec2 zt=vec2(textureSize(uZb,0)),q=1./vec2(n+1);float l=lin(texelFetch(uZb,ivec2(uv*zt),0).r),W=0.;vec4 s=vec4(0);
 for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){ivec2 e=clamp(i+ivec2(x,y),ivec2(0),n);float lz=lin(texelFetch(uZb,ivec2((vec2(e)+.5)*q*zt),0).r),w=((x==0?2.:1.)*(y==0?2.:1.))/(1.+uLimpia*abs(lz-l)/l);s+=w*texelFetch(uN,e,0);W+=w;}o=s/W;}`];

/* ---------- juntarlo todo ---------- */
export const JUNTA = `uniform sampler2D uN,uZb;uniform mat4 uInv;uniform vec2 uTN;
float lin(float z){return 2.*3.*20000./(20003.-(z*2.-1.)*19997.);}
vec4 nieblaEn(vec2 u,float z){vec2 q=u*uTN-.5,i=floor(q),f=q-i;float l=lin(z),W=0.;vec4 s=vec4(0);ivec2 zt=textureSize(uZb,0);for(int k=0;k<4;k++){vec2 e=vec2(k&1,k>>1),c=(i+e+.5)/uTN;float w=mix(1.-f.x,f.x,e.x)*mix(1.-f.y,f.y,e.y),lz=lin(texelFetch(uZb,ivec2(clamp(c,vec2(0),vec2(.9999))*vec2(zt)),0).r);w*=1./(.02+abs(lz-l)/l);w+=1e-5;s+=w*texture(uN,c);W+=w;}return s/W;}
`;
export const COMPONE = [TRI, COMUN + AIRE + CAPA + JUNTA + `in vec2 uv;out vec4 o;uniform sampler2D u0,u1;uniform float uNoche,uT;
void main(){float z=texelFetch(uZb,ivec2(gl_FragCoord.xy),0).r;vec4 q=uInv*vec4(uv*2.-1.,z*2.-1.,1);vec3 p=q.xyz/q.w,d=normalize(p-uCam);vec3 c;
 if(z>=1.){c=cielo(d);float m=dot(d,uSol);vec2 k=d.xz/(d.y+.09);float n=fb(k*vec2(.55,1.5)+vec2(uT*.0015,0)+fb(k*1.3)*.9);n=smoothstep(.50,.86,n)*smoothstep(.015,.16,d.y);
  c=mix(c,uAmb*.55+uCSol*(.034+.30*pow(sat(m),14.)),n*.42);c+=uCSol*(smoothstep(.99994,.99997,m)*60.*smoothstep(-.004,.004,d.y)+.35*pow(sat(m),900.));}
 else{vec4 a=texelFetch(u0,ivec2(gl_FragCoord.xy),0),b=texelFetch(u1,ivec2(gl_FragCoord.xy),0);float D=distance(p,uCam);vec4 M=capa(p.xz);float hd=max(0.,M.x-p.y)*smoothstep(0.,14.,M.y),l=llega((tapaSol(p.xz)-p.y));
  vec3 am=uAmb*(.35+.65*exp(-hd*.028))+uCSol*.05*(1.-exp(-hd*.05))*exp(-hd*.012);c=a.rgb*am+b.rgb*uCSol*.318*l+b.a*vec3(1.,.50,.17)*3.2*uNoche;vec3 h=queda(D);c=c*h+bruma(d)*(1.-h);}
 vec4 n=nieblaEn(uv,z);o=vec4(c*n.a+n.rgb,1);}`];
// Coche, persona, perro y pájaros: se pintan encima con la niebla que tienen delante
export const VIVO = [CAB + `layout(location=0)in vec3 p;layout(location=1)in vec3 n;layout(location=2)in vec2 t;layout(location=3)in vec3 c;layout(location=4)in float m;uniform mat4 uVP;out vec3 P,N,C;out float M;void main(){P=p;N=n;C=c;M=m;gl_Position=uVP*vec4(p,1);}`,
  COMUN + AIRE + CAPA + JUNTA + `in vec3 P,N,C;in float M;out vec4 o;uniform vec2 uRes;void main(){vec2 u=gl_FragCoord.xy/uRes;float z=texelFetch(uZb,ivec2(gl_FragCoord.xy),0).r;if(gl_FragCoord.z>z+2e-6)discard;vec3 n=normalize(N);if(!gl_FrontFacing)n=-n;
  vec3 c=C*(uAmb*mix(.35,.9,n.y*.5+.5)+uCSol*.318*max(0.,dot(n,uSol))*llega(tapaSol(P.xz)-P.y));if(M<6.5){vec4 f=nieblaEn(u,z);c=c*f.a+f.rgb;}else{vec3 h=queda(distance(P,uCam));c=c*h+bruma(normalize(P-uCam))*(1.-h);}o=vec4(c,1);}`];
// Farolas y faros: un punto que alumbra y el halo que le hace la niebla
export const LUCES = [COMUN + CAPA.replace('uniform sampler2D', 'uniform vec3 uSol;uniform sampler2D') + `layout(location=0)in vec4 a;layout(location=1)in vec4 b;uniform mat4 uVP;uniform vec3 uCam;uniform vec2 uRes;uniform float uEsc;uniform sampler2D uZb;out vec2 q;out vec3 C;out float H,K;
void main(){K=1.;vec2 e=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;vec4 p=uVP*vec4(a.xyz,1);vec3 d=a.xyz-uCam;float D=length(d),ta=0.;d/=D;float t0=max(0.,(uCam.y-uNivel-14.)/max(-d.y,.02));t0=min(t0,D);float ds=(D-t0)/14.;for(int i=0;i<14;i++){vec3 s=uCam+d*(t0+ds*(float(i)+.5));vec4 M=capa(s.xz);ta+=sat((M.x-s.y)/12.)*smoothstep(0.,14.,M.y)*ds;}
 vec4 M=capa(a.xz);H=smoothstep(2.,24.,M.y);float R=mix(a.w*1.4,a.w*7.,H);vec2 pp=p.xy/p.w*.5+.5;float z=texelFetch(uZb,ivec2(pp*uRes),0).r;float v=z<p.z/p.w*.5+.5-6e-5?0.:1.;if(any(lessThan(pp,vec2(0)))||any(greaterThan(pp,vec2(1))))v=0.;
 C=b.rgb*b.a*exp(-ta*uEspeso*.55)*v;K=exp(-ta*uEspeso*.9);q=e;float px=max(R*uEsc/p.w,2.2/uRes.y*2.);gl_Position=vec4(p.xy+e*px*vec2(uRes.y/uRes.x,1.)*p.w,p.z,p.w);}`,
  CAB + `in vec2 q;in vec3 C;in float H,K;out vec4 o;void main(){float r=length(q);if(r>1.)discard;float f=(1.-r);float k=mix(.18,.05,H);o=vec4(C*(exp(-r*r/(k*k))*5.*K+.10*H*f*f/(r+.09)+.05*f*f*(1.-H)),0);}`];
// El resplandor, a un octavo: antes se calculaba en cada punto de la pantalla y era lo más caro de todo
export const BRILLO = [TRI, CAB + `in vec2 uv;out vec4 o;uniform sampler2D uC;void main(){vec3 b=vec3(0);for(int i=0;i<4;i++){float l=3.+float(i);vec2 e=exp2(l)/vec2(textureSize(uC,0));b+=textureLod(uC,uv+e*vec2(.5,.2),l).rgb+textureLod(uC,uv+e*vec2(-.2,.5),l).rgb+textureLod(uC,uv+e*vec2(-.5,-.2),l).rgb+textureLod(uC,uv+e*vec2(.2,-.5),l).rgb;}o=vec4(b/16.,1);}`];
export const REVELA = [TRI, COMUN + `in vec2 uv;out vec4 o;uniform sampler2D uC,uB;uniform float uExp,uT;uniform vec2 uTiembla;
float lu(vec3 c){float l=dot(c,vec3(.3,.6,.1))*uExp;return l/(.35+l);}
vec3 borde(vec2 u){vec2 e=1./vec2(textureSize(uC,0));vec3 m=textureLod(uC,u,0.).rgb;float a=lu(textureLod(uC,u+e*vec2(-.5,-.5)*1.4,0.).rgb),b=lu(textureLod(uC,u+e*vec2(.5,-.5)*1.4,0.).rgb),c=lu(textureLod(uC,u+e*vec2(-.5,.5)*1.4,0.).rgb),d=lu(textureLod(uC,u+e*vec2(.5,.5)*1.4,0.).rgb),l=lu(m),mi=min(l,min(min(a,b),min(c,d))),ma=max(l,max(max(a,b),max(c,d)));if(ma-mi<.05)return m;
 vec2 t=vec2(-((a+b)-(c+d)),(a+c)-(b+d));t=clamp(t/(min(abs(t.x),abs(t.y))+.02),-6.,6.)*e;vec3 A=.5*(textureLod(uC,u-t/6.,0.).rgb+textureLod(uC,u+t/6.,0.).rgb),B=A*.5+.25*(textureLod(uC,u-t*.5,0.).rgb+textureLod(uC,u+t*.5,0.).rgb);float k=lu(B);return k<mi||k>ma?A:B;}
vec3 lee(vec2 u){return mix(borde(u),textureLod(uB,u,0.).rgb,.085);}
vec3 tono(vec3 x){ // AgX, que no quema los dorados
 x=mat3(.842479,.0423282,.0423757,.0784336,.878469,.0784336,.0792237,.0791661,.879143)*x;x=clamp((log2(max(x,1e-6))+12.47393)/16.5,0.,1.);vec3 a=x*x,b=a*a;x=15.5*b*a-40.14*b*x+31.96*b-6.868*a*x+.4298*a+.1191*x-.00232;
 float l=dot(x,vec3(.2126,.7152,.0722));x=pow(max(x,0.),vec3(1.20));x=mix(vec3(dot(x,vec3(.2126,.7152,.0722))),x,1.20);
 x=mat3(1.19688,-.0528969,-.0529716,-.0980209,1.15190,-.0980434,-.0990297,-.0989612,1.15107)*x;return clamp(x,0.,1.);}
void main(){vec3 c=lee(uv+uTiembla)*uExp;vec2 v=(uv-.5)*vec2(.9,.8);c*=1.-.55*dot(v,v);c=tono(c);c+=(h21(gl_FragCoord.xy+fract(uT)*71.)-.5)*.016;o=vec4(c,1);}`];
