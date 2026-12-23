import { programa, textura, pieza, mul, mira, orto, uni, cruz } from './gl.js';
import { trama, ruido, arrugas, hojas, jardin } from './texturas.js';
import { lineal } from './materiales.js';

const ANCHO = 128; // puntos por fila en las texturas de datos
const U = { pos: 0, nor: 1, uv: 2, trama: 3, ruido: 4, arr: 5, sombra: 6, deco: 7 };

const LUZ = `
uniform vec3 uSol,uColSol,uCielo,uSuelo,uOjo,uPasaCol;uniform mat4 uLuz;uniform sampler2DShadow uSombra;uniform sampler2D uDeco,uRuido;
uniform int uEsc;uniform float uT,uAbre;uniform vec4 uVano;
const vec2 PS[12]=vec2[12](vec2(-.326,-.406),vec2(-.840,-.074),vec2(-.696,.457),vec2(-.203,.621),vec2(.962,-.195),vec2(.473,-.480),vec2(.519,.767),vec2(.185,-.893),vec2(.507,.064),vec2(.896,.412),vec2(-.322,-.933),vec2(-.792,-.598));
float sombra(vec3 p,float r){vec4 q=uLuz*vec4(p,1.);vec3 s=q.xyz*.5+.5;if(any(lessThan(s,vec3(0.)))||any(greaterThan(s,vec3(1.))))return 1.;float a=0.;for(int i=0;i<12;i++)a+=texture(uSombra,vec3(s.xy+PS[i]*r,s.z));return a/12.;}
// luz que deja pasar lo que no se ve en escena: la parra del patio o la ventana
float recorte(vec3 p){
  if(uEsc==1){vec3 X=normalize(cross(vec3(0.,1.,0.),uSol)),Y=cross(uSol,X);vec2 q=vec2(dot(p,X),dot(p,Y));q+=vec2(.012*sin(uT*.9+q.y*3.),.009*sin(uT*1.3+q.x*4.));
    q=vec2(q.x*.42+.62,1.-(q.y-.12)*.55);if(q.y>1.)return 1.;float h=texture(uDeco,clamp(q,.002,.998),2.6).r;return mix(.18,1.,smoothstep(.25,.8,h));}
  if(uEsc==2){float k=(uVano.w-p.z)/uSol.z;vec2 q=(p+uSol*k).xy;float s=.004+.02*abs(k);if(k<0.)return 1.;
    float a=smoothstep(-s,s,uVano.x-abs(q.x))*smoothstep(-s,s,q.y-uVano.y)*smoothstep(-s,s,uVano.z-q.y);
    float bx=min(abs(q.x),abs(abs(q.x)-uVano.x)),h=(uVano.z-uVano.y)/4.,by=abs(fract((q.y-uVano.y)/h+.5)-.5)*h;
    return a*smoothstep(.016-s,.02+s,bx)*smoothstep(.012-s,.016+s,by);}
  return 1.;}
vec3 ambiente(vec3 n){return mix(uSuelo,uCielo,n.y*.5+.5)*uAbre+(uEsc==2?vec3(1.05,1.1,1.)*max(0.,.15-n.z)*.55:vec3(0.));}
vec3 tono(vec3 c){c*=.92;c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);return pow(clamp(c,0.,1.),vec3(1./2.2));}
float puntea(){return fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))/255.;}
`;

const VS_TELA = sombra => `
layout(location=0) in vec2 aSt;layout(location=1) in ivec4 aEsq;layout(location=2) in vec4 aLados;
uniform sampler2D uPos,uNor,uUv;uniform mat4 uVP;uniform float uCurva;
out vec2 vUv;out vec2 vSt;flat out vec4 vLados;
${sombra ? '' : 'out vec3 vP,vN,vTu;out float vHu;out vec4 vAp;'}
ivec2 c(int i){return ivec2(i&${ANCHO - 1},i>>7);}
void main(){
  vec4 a=texelFetch(uPos,c(aEsq.x),0),b=texelFetch(uPos,c(aEsq.y),0),d=texelFetch(uPos,c(aEsq.z),0),e=texelFetch(uPos,c(aEsq.w),0);
  vec4 na=texelFetch(uNor,c(aEsq.x),0),nb=texelFetch(uNor,c(aEsq.y),0),nd=texelFetch(uNor,c(aEsq.z),0),ne=texelFetch(uNor,c(aEsq.w),0);
  float s=aSt.x,t=aSt.y;vec4 w=vec4((1.-s)*(1.-t),s*(1.-t),(1.-s)*t,s*t);
  vec3 p=a.xyz*w.x+b.xyz*w.y+d.xyz*w.z+e.xyz*w.w;
  // redondea la celda con los planos tangentes de sus esquinas
  vec3 q=(p-dot(p-a.xyz,na.xyz)*na.xyz)*w.x+(p-dot(p-b.xyz,nb.xyz)*nb.xyz)*w.y+(p-dot(p-d.xyz,nd.xyz)*nd.xyz)*w.z+(p-dot(p-e.xyz,ne.xyz)*ne.xyz)*w.w;
  p=mix(p,q,.65);
  vec4 ua=texelFetch(uUv,c(aEsq.x),0),ub=texelFetch(uUv,c(aEsq.y),0),ud=texelFetch(uUv,c(aEsq.z),0),ue=texelFetch(uUv,c(aEsq.w),0);
  vec4 uu=ua*w.x+ub*w.y+ud*w.z+ue*w.w;vUv=uu.xy;vSt=aSt;vLados=aLados;
  ${sombra ? '' : `vP=p;vN=na.xyz*w.x+nb.xyz*w.y+nd.xyz*w.z+ne.xyz*w.w;vTu=mix(b.xyz-a.xyz,e.xyz-d.xyz,t);vHu=dot(vec4(a.w,b.w,d.w,e.w),w);
  vec4 pk=vec4(na.w,nb.w,nd.w,ne.w),cu=floor(pk),cv=fract(pk)/.99;vAp=vec4(dot(cu,w)/255.,dot(cv,w),uu.zw);`}
  gl_Position=uVP*vec4(p,1.);
}`;
// flecos: junto a un borde roto quedan hilos sueltos de largo desigual
const FLECOS = `
uniform float uPunto;uniform vec4 uTela;
float h1(float n){return fract(sin(n*127.1)*43758.5453);}
bool fleco(vec2 uv,vec2 st,vec4 L,out float z){z=0.;for(int i=0;i<4;i++){float k=L[i];if(k<.5||k>2.5)continue;
  float d=i==0?st.y:i==1?1.-st.y:i==2?st.x:1.-st.x,al=(i<2?uv.x:uv.y)*uPunto,id=floor(al),r=h1(id+float(i)*7.),lar=k<1.5?.05:.62*r*r+.1;
  if(d<lar){z=1.-d/lar;if(abs(fract(al+.25*sin(d*7.+r*6.))-.5)>.3)return true;if(d<lar*.5*h1(id+3.))return true;}}return false;}
`;
const FS_SOMBRA = FLECOS + `in vec2 vUv,vSt;flat in vec4 vLados;void main(){float z;if(fleco(vUv,vSt,vLados,z))discard;}`;

const FS_TELA = LUZ + FLECOS + `
in vec3 vP,vN,vTu;in vec2 vUv,vSt;in float vHu;in vec4 vAp;flat in vec4 vLados;out vec4 o;
uniform sampler2D uTrama,uArr;uniform vec3 uA,uB,uC;uniform float uBaldosa,uRelieve,uBrillo,uRugoso,uPelusa,uPasa,uPliegues,uFina,uCostura,uAlfa,uMalla;uniform int uDibujo,uTrT;
const float PI=3.14159265;
vec3 estampa(vec2 p,float sg){
  if(uDibujo==9){vec2 q=p/uTela.xy;vec3 c=q.y<.3333?uA:q.y<.6667?uB:uC;float r=length((q-vec2(.36,.5))*vec2(uTela.x/uTela.y,1.));vec2 e=vec2(fwidth(q.y),fwidth(r));c=mix(vec3(.93,.52,.02),c,smoothstep(.2-e.y,.2+e.y,r));return c;}
  if(uDibujo==1){float f=.11,x=fract(p.x/f),w=fwidth(p.x/f)+.01;float a=smoothstep(.5-w,.5+w,x)*(1.-smoothstep(.86-w,.86+w,x)),b=smoothstep(.12-w,.12+w,x)*(1.-smoothstep(.18-w,.18+w,x));return mix(uA,uB,max(a,b));}
  if(uDibujo==2){vec2 x=p/.055,w=fwidth(x)+.01,f=abs(fract(x)-.5);vec2 m=1.-smoothstep(vec2(.25)-w*.5,vec2(.25)+w*.5,f);return mix(uA,uB,(m.x+m.y)*.5);}
  if(uDibujo==3){vec2 x=p/.075;x.x+=step(1.,mod(x.y,2.))*.5;float r=length(fract(x)-.5),w=fwidth(x.y)+.01;return mix(uB,uA,smoothstep(.21-w,.21+w,r));}
  if(uDibujo==4){vec2 x=p/.2,f=fract(x),w=fwidth(x)+.01;vec2 m=smoothstep(vec2(.3)-w,vec2(.3)+w,f)*(1.-smoothstep(vec2(.7)-w,vec2(.7)+w,f)),l=1.-smoothstep(vec2(.012),vec2(.012)+w,abs(f-.1));vec3 c=mix(uA,uB,(m.x+m.y)*.45);return mix(c,vec3(.85,.75,.5),(l.x+l.y)*.4);}
  return uA;}
float ggxA(vec3 h,vec3 n,vec3 t,vec3 b,float ax,float ay){float a=dot(h,t)/ax,c=dot(h,b)/ay,d=dot(h,n),q=a*a+c*c+d*d;return 1./(PI*ax*ay*q*q);}
// lo que se refleja en el satén: cielo, suelo y un par de ventanales borrosos
vec3 entorno(vec3 r){vec3 c=ambiente(r);if(uEsc==4){float k=dot(r,normalize(vec3(-.42,.34,.84))),j=dot(r,normalize(vec3(.6,-.25,.75)));return c*.35+vec3(1.,.95,.86)*(smoothstep(.8,.985,k)*1.7+smoothstep(.86,.99,j)*.55);}float a=smoothstep(.45,.95,dot(r,normalize(vec3(-.65,.45,.6)))),b=smoothstep(.6,.98,dot(r,normalize(vec3(.8,.15,.55))));return c*.55+uCielo*uAbre*(a*1.5+b*.8);}
void main(){
  float z;if(fleco(vUv,vSt,vLados,z))discard;
  float sg=gl_FrontFacing?1.:-1.;
  vec3 V=normalize(uOjo-vP),N0=normalize(vN),T=normalize(vTu-dot(vTu,N0)*N0),B=cross(T,N0); // B apunta hacia abajo de la tela
  vec4 rz=texture(uRuido,vUv*1.7),rg=texture(uRuido,vUv*.6+.3);
  vec4 tr=texture(uTrama,vUv/uBaldosa);
  vec2 n=(tr.rg*2.-1.)*uRelieve;
  // arrugas finas, donde los hilos se encogen; el lino las guarda
  vec4 ar=texture(uArr,vUv*2.3)*2.-1.,ar2=texture(uArr,vUv.yx*5.1+.37)*2.-1.;
  float cu=vAp.x+.05*uFina,cv=vAp.y+.05*uFina;
  n+=((ar.rg+ar2.gr*.45)*cu+(ar.ba+ar2.ab*.45)*cv)*uFina*.8;
  if(uPliegues>0.){vec2 g=vec2(.29,.36),d=(fract(vUv/g+.5)-.5)*g;vec2 q=sign(d)*exp(-abs(d)/.011)*smoothstep(0.,.002,abs(d));n+=q*.13*uPliegues*(.5+rg.r)*vec2(1.,sign(sin(vUv.y/g.y*3.1416)));}
  // dobladillo
  float bo=min(min(vUv.x,uTela.x-vUv.x),min(vUv.y,uTela.y-vUv.y));if(uTela.z>0.)bo=min(bo,abs(vUv.x-uTela.z));
  float an=.02,ho=0.,pu=0.;vec2 bd=(vUv.x<.03||uTela.x-vUv.x<.03||(uTela.z>0.&&abs(vUv.x-uTela.z)<.03))?vec2(1.,0.):vec2(0.,1.);
  if(uTrT!=5&&uTrT!=6){ho=smoothstep(an+.0016,an,bo);float al=bd.x>.5?vUv.y:vUv.x,w=fwidth(bo)+.0004;
    float ln=1.-smoothstep(.0007,.0007+w,abs(bo-an*.86));if(uCostura>0.)ln=max(ln,1.-smoothstep(.0007,.0007+w,abs(bo-an*.5)));pu=ln*smoothstep(.18,.26,abs(fract(al/.0075)-.5));
    n+=bd*sign(bd.x>.5?vUv.x-uTela.x*.5:vUv.y-uTela.y*.5)*(smoothstep(an-.001,an,bo)-smoothstep(an,an+.002,bo))*.5;
    n+=(ar.rg+ar.ba)*ho*.25*uFina;}
  vec3 N=normalize((N0+T*n.x+B*n.y))*sg;
  vec3 Ns=N0*sg;
  float NoV=clamp(dot(Ns,V),.04,1.);
  // color
  vec3 A=estampa(vUv,sg);
  if(uTrT==3){float m=tr.a;if(sg<0.)m=mix(m,1.,.7);m=clamp(m*(.72+.5*rz.r),0.,1.);A=mix(uA*(.75+.55*texture(uRuido,vec2(vUv.x*24.,vUv.y*.7)).r),uB,m*.6);A=mix(A,uB,.09*smoothstep(.45,.75,rg.g));}
  else if(uTrT==2)A*=.8+.42*texture(uRuido,vec2(vUv.x*2.,vUv.y*42.)).r*.5+.42*texture(uRuido,vec2(vUv.x*42.,vUv.y*2.)).g*.5;
  else A*=.93+.14*rz.r;
  A*=mix(1.,.55+.45*tr.b,clamp(uRelieve*.8,0.,1.));
  A=mix(A,uCostura>0.?vec3(.62,.27,.05):A*1.25+.03,pu*(uCostura>0.?.95:.5));
  A=mix(A,mix(A,uTrT==3?uB:A*1.35+.04,.7),z);
  if(ho>0.)A*=mix(1.,.95,ho);
  A*=.88;
  // luz
  float ao=clamp(1.-max(0.,vHu*sg)*1.5,.25,1.);ao*=mix(1.,.72+.28*smoothstep(0.,.02,abs(vHu)+.02),0.);
  float NL=dot(N,uSol),NLs=dot(Ns,uSol);
  vec3 lado=N0*sign(dot(N0,uSol));
  float so=sombra(vP+lado*.007+uSol*.004,.0016)*recorte(vP);
  vec3 S=uColSol*so,am=ambiente(N)*ao;
  float env=.12*(1.-uBrillo);
  float dif=max(0.,(NL+env)/(1.+env))*smoothstep(-.12,.12,NLs);
  vec3 c=A*(S*dif/PI*2.2+am);
  // lo que la atraviesa: el sol por detrás y la claridad del otro lado
  float gr=1.-.55*ho;vec3 Ap=A*mix(vec3(1.),A,.6);
  c+=Ap*uPasa*gr*(S*max(0.,-NLs+.08)*.85*(.7+.3*tr.b)+ambiente(-N)*.35);
  if(uBrillo>.5){ // satén
    vec3 H=normalize(uSol+V),Tn=normalize(T-dot(T,N)*N),Bn=cross(N,Tn);float VH=max(0.,dot(V,H));
    float D=ggxA(H,N,Tn,Bn,.36,.15);vec3 F=mix(vec3(.06),A,.55);F+=(1.-F)*pow(1.-VH,5.);
    c=c*.5+S*F*D*.25*max(0.,NL)/max(.25,NoV)*1.1;
    vec3 R=reflect(-V,N);R=normalize(mix(R,N,.18));c+=entorno(R)*F*(.55+.6*pow(1.-NoV,3.))*ao*1.25;
  }else{vec3 H=normalize(uSol+V);float p=mix(60.,6.,uRugoso);c+=S*uBrillo*pow(max(0.,dot(N,H)),p)*max(0.,NL);}
  if(uPelusa>0.){ // pelo: se enciende de canto; en terciopelo cambia según lo peines
    vec2 pe=vAp.zw+vec2(0.,uPelusa>.8?.3:0.);vec3 Np=normalize(N+(T*pe.x+B*pe.y)*1.05*step(.8,uPelusa));float f=pow(1.-clamp(dot(Np,V),0.,1.),uPelusa>.8?2.:3.);
    if(uPelusa>.8){vec3 pd=T*pe.x+B*pe.y;f=f*.7+.1;f*=clamp(1.-1.5*dot(pd,uSol-N*NL),.18,2.6);}
    vec3 cp=mix(A,vec3(dot(A,vec3(.3,.6,.1)))*1.5+.05,.22);
    if(uPelusa>.8){c*=.5+.3*f;f=f*1.05+.05;c+=cp*f*(S*(.25+.75*max(0.,NLs+.25))*1.35+am*2.1)*(.65+.6*tr.b);}
    else c+=cp*f*uPelusa*(S*max(0.,NLs+.4)*.6+am);
  }
  if(uMalla>0.){vec2 g=min(vSt,1.-vSt)/fwidth(vSt);c=mix(vec3(.02,.03,.05),c,.35+.65*smoothstep(.4,1.4,min(g.x,g.y)));}
  float a=1.;
  if(uAlfa>0.){float h=.62+.5*tr.b;a=1.-pow(1.-uAlfa*h,1./max(.16,NoV));a=mix(a,1.,max(ho*.5,pu*.5));}
  o=vec4(tono(c)+puntea(),a);
}`;

const VS_PIEZA = sombra => `layout(location=0) in vec3 aP;layout(location=1) in vec3 aN;layout(location=2) in vec4 m0;layout(location=3) in vec4 m1;layout(location=4) in vec4 m2;layout(location=5) in vec4 aCol;
uniform mat4 uVP;out vec3 vP,vN,vL;out vec4 vC;void main(){mat3 M=mat3(m0.xyz,m1.xyz,m2.xyz);vec3 T=vec3(m0.w,m1.w,m2.w);vP=M*aP+T;vN=M*(aN/vec3(dot(m0.xyz,m0.xyz),dot(m1.xyz,m1.xyz),dot(m2.xyz,m2.xyz)));vC=aCol;vL=aP;gl_Position=uVP*vec4(vP,1.);}`;
// aCol.a: 0 mate, 1 metal, 2 madera
const FS_PIEZA = LUZ + `in vec3 vP,vN,vL;in vec4 vC;out vec4 o;void main(){vec3 N=normalize(vN),V=normalize(uOjo-vP);vec3 A=vC.rgb;if(vC.a>1.5)A*=.7+.6*texture(uRuido,vec2(vL.y*.23+vL.x*.7,vL.z*.7+vP.x)).r;
 float so=sombra(vP+N*.006,.0016)*recorte(vP),nl=max(0.,dot(N,uSol));vec3 S=uColSol*so,am=ambiente(N),H=normalize(uSol+V);vec3 c;
 if(vC.a>.5&&vC.a<1.5){vec3 R=reflect(-V,N);vec3 e=ambiente(R)*(.5+1.6*smoothstep(.3,.9,R.y));c=A*(e+S*(nl*.2+pow(max(0.,dot(N,H)),90.)*5.));}
 else c=A*(S*nl*.7+am)+S*.05*pow(max(0.,dot(N,H)),40.);
 o=vec4(tono(c)+puntea(),1.);}`;

const VS_FONDO = `out vec2 vQ;void main(){vQ=vec2((gl_VertexID<<1)&2,gl_VertexID&2)*2.-1.;gl_Position=vec4(vQ,0.,1.);}`;
const FONDOS = {
  1: `vec3 fondo(vec3 ro,vec3 rd){float zw=-.75,k=(zw-ro.z)/rd.z;vec3 P=ro+rd*k,N=vec3(0.,0.,1.),A;float cont=1.;
    if(P.y>0.){vec4 r=texture(uRuido,P.xy*.55),q=texture(uRuido,P.xy*2.3);vec2 e=vec2(.004,0.);float h=texture(uRuido,P.xy*1.3).g+.4*q.r,hx=texture(uRuido,(P.xy+e)*1.3).g+.4*texture(uRuido,(P.xy+e)*2.3).r,hy=texture(uRuido,(P.xy+e.yx)*1.3).g+.4*texture(uRuido,(P.xy+e.yx)*2.3).r;
      N=normalize(vec3((h-hx)*2.2,(h-hy)*2.2,1.));float b=.4+.006*sin(P.x*9.)+.012*(r.g-.5);
      A=mix(vec3(.60,.27,.13),vec3(.72,.38,.2),smoothstep(.3,.7,r.r));A=mix(A,vec3(.82,.6,.42),.3*smoothstep(.5,.85,q.g*.6+r.b*.4));A=mix(vec3(.07,.13,.3)*(.8+.5*q.r),A,smoothstep(b-.004,b+.004,P.y));cont=.55+.45*smoothstep(0.,.35,P.y);}
    else{k=-ro.y/rd.y;P=ro+rd*k;N=vec3(0.,1.,0.);vec2 g=P.xz/.24;g=mat2(.7071,.7071,-.7071,.7071)*g;vec2 f=abs(fract(g)-.5),i=floor(g);float w=fwidth(g.x)+.01;float j=smoothstep(.46-w,.475,max(f.x,f.y));vec4 r=texture(uRuido,P.xz*.8);
      A=mix(vec3(.34,.13,.07),vec3(.45,.2,.11),fract(sin(dot(i,vec2(12.9,78.2)))*43758.5))*(.75+.5*r.r);A=mix(A,vec3(.4,.34,.28),j*.8);cont=.5+.5*smoothstep(0.,.5,P.z-zw);}
    float so=sombra(P+N*.01,.006)*recorte(P);return A*(mix(uPasaCol,vec3(1.),so)*uColSol*recorte(P)*max(0.,dot(N,uSol))*.72+ambiente(N)*cont);}`,
  2: `vec3 fondo(vec3 ro,vec3 rd){float zw=uVano.w,k=(zw-ro.z)/rd.z;vec3 P=ro+rd*k,N=vec3(0.,0.,1.),A;float cont=1.,br=0.;
    if(P.y>0.){float dx=uVano.x-abs(P.x),dy=min(P.y-uVano.y,uVano.z-P.y),d=min(dx,dy);
      if(d>0.){float h=(uVano.z-uVano.y)/4.,m=min(min(abs(P.x)-.018,d-.022),abs(fract((P.y-uVano.y)/h+.5)-.5)*h-.013);
        if(m>0.){vec3 G=ro+rd*((-5.-ro.z)/rd.z);vec2 q=vec2(G.x/7.+.5,1.-(G.y+1.2)/7.);vec3 c=texture(uDeco,clamp(q,.01,.99)).rgb;return pow(c,vec3(2.2))*2.3;}
        return vec3(.42,.41,.38)*(.75+.5*smoothstep(-.012,0.,m))*uAbre*1.2;}
      float mo=smoothstep(-.075,-.07,d);A=mix(vec3(.13,.24,.23)*(.94+.12*texture(uRuido,P.xy*.7).r),vec3(.62,.6,.54)*(.8+.2*smoothstep(-.01,-.02,d)),mo);if(P.y<.13)A=vec3(.62,.6,.54)*(.7+.3*smoothstep(.13,.12,P.y));cont=.6+.4*smoothstep(0.,.5,P.y);
      return A*ambiente(N)*cont*(.8+.5*exp(-max(0.,-d)*2.));}
    k=-ro.y/rd.y;P=ro+rd*k;N=vec3(0.,1.,0.);float t=P.x/.11,i=floor(t),of=fract(sin(i*91.7)*437.5);float l=P.z/.9+of*7.,jj=floor(l);float w=fwidth(t)+.005,j=max(smoothstep(.485-w,.5,abs(fract(t)-.5)),smoothstep(.496-w*.3,.5,abs(fract(l)-.5)));float g=texture(uRuido,vec2(P.x*3.+i*.37,P.z*.24+jj*.31)).r,to=fract(sin(i*13.1+jj*71.3)*917.3);
    A=mix(vec3(.2,.095,.04),vec3(.36,.19,.085),clamp(g*1.3-.15+to*.35,0.,1.))*(1.-.65*j);
    float so=sombra(P+N*.01,.004);vec3 c=A*(mix(uPasaCol,vec3(1.),so)*uColSol*recorte(P)*uSol.y*1.1+ambiente(N)*(.45+.55*smoothstep(0.,.5,P.z-zw)));
    // el barniz devuelve la ventana
    vec3 R=reflect(rd,N);float kk=(zw-P.z)/R.z;vec3 Q=P+R*kk;float d=min(uVano.x-abs(Q.x),min(Q.y-uVano.y,uVano.z-Q.y));float fr=.04+.5*pow(1.-max(0.,-rd.y),5.);c+=vec3(.9,.95,.85)*smoothstep(-.12,.12,d)*fr*(uAbre-.35)*.9*(kk>0.?1.:0.)*(.7+.6*g);
    return c;}`,
  3: `vec3 fondo(vec3 ro,vec3 rd){float y=rd.y;vec3 c=mix(vec3(.62,.78,.92),vec3(.1,.3,.68),pow(clamp(y*1.25+.05,0.,1.),.62));
    if(y>-.02){vec2 q=rd.xz/(y+.32);vec2 w=vec2(uT*.006,uT*.002);float f=texture(uRuido,q*vec2(.16,.24)+w).r*.62+texture(uRuido,q*vec2(.5,.7)+w*1.7).g*.28+texture(uRuido,q*1.7+w*2.).r*.1;float n=smoothstep(.5,.72,f),s=texture(uRuido,(q+uSol.xz*.18)*vec2(.16,.24)+w).r*.7+.3*texture(uRuido,q*vec2(.5,.7)+w*1.7).g;vec3 nu=mix(vec3(1.02,1.,.97),vec3(.62,.7,.8),smoothstep(.45,.75,s)*.8);c=mix(c,nu,n*.88*smoothstep(-.02,.12,y));}
    float mar=smoothstep(.0015,-.0015,y+.035);if(mar>0.){float t=1./max(.004,-(y+.035)+.004);vec2 q=vec2(rd.x*t,t);float r=texture(uRuido,q*vec2(.05,.12)+uT*.01).g+texture(uRuido,q*vec2(.13,.4)-uT*.013).r;c=mix(c,mix(vec3(.05,.22,.36),vec3(.22,.45,.58),clamp(r-.5,0.,1.)*.9+.25*exp(-t*.02)),mar);}
    return c*1.05;}`,
  4: `vec3 fondo(vec3 ro,vec3 rd){vec3 P=ro+rd*(-ro.z/rd.z),N=vec3(0.,0.,1.);float t=P.x/.19+.5,i=floor(t),of=fract(sin(i*91.7)*437.5);float w=fwidth(t)+.004,j=smoothstep(.488-w,.5,abs(fract(t)-.5));
    vec2 q=vec2(P.x*2.2+i*.41,P.y*.22+of*3.);q.x+=.05*texture(uRuido,vec2(P.x*.8,P.y*.5+of)).g;float g=texture(uRuido,q).r,f=texture(uRuido,vec2(P.x*13.,P.y*.7+of)).g;
    vec3 A=mix(vec3(.1,.05,.026),vec3(.3,.165,.085),clamp(g*1.5-.3+of*.25,0.,1.))*(.78+.44*f)*(1.-.75*j);
    float so=sombra(P+N*.006,.003);vec3 V=-rd,H=normalize(uSol+V);return A*(uColSol*so*uSol.z*1.1+ambiente(N))+uColSol*so*.03*pow(max(0.,dot(N,H)),14.);}`,
  5: `vec3 fondo(vec3 ro,vec3 rd){float zw=-1.5,r=.9;float kf=-ro.y/rd.y,kw=(zw-ro.z)/rd.z;vec3 P=ro+rd*(kf>0.&&kf<kw?kf:kw),N=kf>0.&&kf<kw?vec3(0.,1.,0.):vec3(0.,0.,1.);
    float a=smoothstep(zw+r,zw,P.z)*.5+.5*smoothstep(0.,r,P.y);N=normalize(mix(vec3(0.,1.,0.),vec3(0.,0.,1.),a));
    vec3 A=vec3(.075,.16,.19)*(.97+.06*texture(uRuido,P.xz*.5+P.y).r);float so=sombra(P+N*.01,.009),l=1.15-.33*length((P-vec3(-.35,.9,-.8))*vec3(.8,.7,.4));
    float ap=1.-.45*exp(-dot(P.xz,P.xz)*22.)*step(P.y,.02);return A*(uColSol*mix(uPasaCol,vec3(1.),so)*(.38+.35*max(0.,dot(N,uSol)))*max(.12,l)+ambiente(N)*ap);}`
};
const FS_FONDO = e => LUZ + `in vec2 vQ;out vec4 o;uniform vec3 uDx,uDy,uDz;` + FONDOS[e] + `void main(){vec3 rd=normalize(uDz+uDx*vQ.x+uDy*vQ.y);vec3 c=fondo(uOjo,rd);float v=1.-.16*dot(vQ,vQ)*.5;o=vec4(tono(c*v)+puntea(),1.);}`;

const VS_HILO = `layout(location=0) in vec4 aP;layout(location=1) in vec2 aX;uniform mat4 uVP;uniform float uPx;out vec2 vX;void main(){gl_Position=uVP*vec4(aP.xyz,1.);gl_PointSize=max(2.5,uPx*aP.w/gl_Position.w);vX=aX;}`;
const FS_HILO = `in vec2 vX;out vec4 o;uniform vec3 uA;void main(){vec2 p=gl_PointCoord*2.-1.;float c=cos(vX.x),s=sin(vX.x);p=mat2(c,s,-s,c)*p;float d=abs(p.y-.35*(p.x*p.x)+.12);float a=smoothstep(.17,.05,d)*smoothstep(.95,.8,abs(p.x));if(a<.02)discard;o=vec4(pow(uA*.8+.05,vec3(.4545)),a*vX.y);}`;

const TIPO = { tafetan: 1, lino: 2, sarga: 3, raso: 4, pelo: 5, punto: 6 };

export class Dibujo {
  constructor(cv, movil) {
    const gl = this.gl = cv.getContext('webgl2', { antialias: true, alpha: false, powerPreference: 'high-performance' });
    if (!gl) throw new Error('sin webgl2');
    this.cv = cv; this.tr = {}; this.fondos = {};
    this.pTela = programa(gl, VS_TELA(false), FS_TELA); this.pTelaS = programa(gl, VS_TELA(true), FS_SOMBRA);
    this.pPieza = programa(gl, VS_PIEZA(false), FS_PIEZA); this.pPiezaS = programa(gl, VS_PIEZA(true), 'void main(){}'); this.pHilo = programa(gl, VS_HILO, FS_HILO);
    textura(gl, U.ruido, { w: 256, h: 256, datos: ruido() }); textura(gl, U.arr, { w: 256, h: 256, datos: arrugas() });
    this.hojas = textura(gl, U.deco, { img: hojas(), repite: false }); this.jardin = textura(gl, U.deco, { img: jardin(), repite: false, mip: false });
    // mapa de sombras
    const R = this.R = movil ? 1280 : 2048, t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + U.sombra); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, R, R);
    for (const [a, b] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE], [gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL]]) gl.texParameteri(gl.TEXTURE_2D, a, b);
    this.fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, this.fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, t, 0); gl.drawBuffers([gl.NONE]); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    // rejillita que se repite en cada celda
    this.vao = gl.createVertexArray(); this.bEsq = gl.createBuffer(); this.bLad = gl.createBuffer(); this.bSt = gl.createBuffer(); this.bIx = gl.createBuffer();
    this.division(3);
    // piezas
    this.pz = {}; this.bIns = gl.createBuffer();
    for (const k of ['caja', 'bola', 'tubo', 'aro']) {
      const g = pieza(k), v = gl.createVertexArray(), a = gl.createBuffer(), b = gl.createBuffer(); gl.bindVertexArray(v); gl.bindBuffer(gl.ARRAY_BUFFER, a); gl.bufferData(gl.ARRAY_BUFFER, g.v, gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 24, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 24, 12);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, b); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, g.ix, gl.STATIC_DRAW);
      for (let i = 2; i < 6; i++) { gl.enableVertexAttribArray(i); gl.vertexAttribDivisor(i, 1); }
      this.pz[k] = { v, n: g.ix.length, L: [] };
    }
    this.vHilo = gl.createVertexArray(); this.bHilo = gl.createBuffer(); gl.bindVertexArray(this.vHilo); gl.bindBuffer(gl.ARRAY_BUFFER, this.bHilo); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 24, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 24, 16);
    this.vNada = gl.createVertexArray(); gl.bindVertexArray(null);
    gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL);
  }
  division(d) {
    if (d == this.div) return; this.div = d; const gl = this.gl, v = [], ix = [], a = d + 1;
    for (let j = 0; j <= d; j++) for (let i = 0; i <= d; i++) v.push(i / d, j / d);
    for (let j = 0; j < d; j++) for (let i = 0; i < d; i++) { const k = j * a + i; ix.push(k, k + a, k + 1, k + 1, k + a, k + a + 1); }
    gl.bindVertexArray(this.vao); gl.bindBuffer(gl.ARRAY_BUFFER, this.bSt); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.bIx); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(ix), gl.STATIC_DRAW); this.nIx = ix.length;
    gl.bindBuffer(gl.ARRAY_BUFFER, this.bEsq); gl.enableVertexAttribArray(1); gl.vertexAttribIPointer(1, 4, gl.INT, 0, 0); gl.vertexAttribDivisor(1, 1);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.bLad); gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 4, gl.UNSIGNED_BYTE, false, 0, 0); gl.vertexAttribDivisor(2, 1); gl.bindVertexArray(null);
  }
  escena(S, E) { // S: descripción, E: lo montado
    const gl = this.gl, t = E.t; this.S = S; this.E = E; this.alto = Math.ceil(t.cap / ANCHO);
    for (const k of ['pos', 'nor', 'uv']) { if (this[k]) gl.deleteTexture(this[k]); this[k] = textura(gl, U[k], { w: ANCHO, h: this.alto, fmt: 'RGBA32F', repite: false, mip: false }); }
    this.dPos = new Float32Array(ANCHO * this.alto * 4); this.dNor = new Float32Array(ANCHO * this.alto * 4); this.dUv = new Float32Array(ANCHO * this.alto * 4); this.ver = -1; this.te = t;
    if (!this.fondos[S.num]) this.fondos[S.num] = programa(gl, VS_FONDO, FS_FONDO(S.num));
    gl.activeTexture(gl.TEXTURE0 + U.deco); gl.bindTexture(gl.TEXTURE_2D, S.num == 2 ? this.jardin : this.hojas);
  }
  material(M, tinte) {
    const gl = this.gl; if (!this.tr[M.trama]) { const datos = trama(M.trama); this.tr[M.trama] = { datos, t: textura(gl, U.trama, { w: 256, h: 256, datos }) }; }
    gl.activeTexture(gl.TEXTURE0 + U.trama); gl.bindTexture(gl.TEXTURE_2D, this.tr[M.trama].t);
    const A = lineal(tinte.a), B = lineal(tinte.b), b = this.S.bandera; this.M = M; this.colA = A;
    this.uM = { uA: A, uB: b ? [.86, .82, .7] : B, uC: b ? [.68, .06, .05] : A, uDibujo: b ? 9 : M.trama == 'sarga' ? 0 : tinte.d, uTrT: TIPO[M.trama], uBaldosa: M.baldosa, uRelieve: M.relieve, uBrillo: M.brillo, uRugoso: M.rugoso, uPelusa: M.pelusa, uPasa: M.pasa, uPliegues: M.pliegues, uFina: M.fina, uCostura: M.costura, uAlfa: M.alfa || 0 };
    const p = M.alfa ? .62 : M.pasa * .34; this.pasaCol = A.map(c => p * (.12 + .88 * c));
  }
  datosDe(tipo) { return (this.tr[tipo] || (this.tr[tipo] = (() => { const datos = trama(tipo); return { datos, t: textura(this.gl, U.trama, { w: 256, h: 256, datos }) }; })())).datos; }

  sube(t) {
    const gl = this.gl, { dPos, dNor, dUv } = this;
    for (let k = 0, p = 0, q = 0; k < t.n; k++, p += 3, q += 4) {
      dPos[q] = t.x[p]; dPos[q + 1] = t.x[p + 1]; dPos[q + 2] = t.x[p + 2]; dPos[q + 3] = t.hueco[k];
      dNor[q] = t.nor[p]; dNor[q + 1] = t.nor[p + 1]; dNor[q + 2] = t.nor[p + 2]; dNor[q + 3] = Math.floor(Math.min(1, t.arruga[k * 2]) * 255) + Math.min(1, t.arruga[k * 2 + 1]) * .99;
      dUv[q] = t.uv[k * 2]; dUv[q + 1] = t.uv[k * 2 + 1]; dUv[q + 2] = t.pelo[k * 2]; dUv[q + 3] = t.pelo[k * 2 + 1];
    }
    const f = Math.min(this.alto, Math.ceil(t.n / ANCHO));
    for (const [k, d] of [['pos', dPos], ['nor', dNor], ['uv', dUv]]) { gl.activeTexture(gl.TEXTURE0 + U[k]); gl.bindTexture(gl.TEXTURE_2D, this[k]); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, ANCHO, f, gl.RGBA, gl.FLOAT, d); }
    const orden = !!this.M.alfa;
    if (orden) { // la gasa se pinta de atrás hacia delante
      const nq = t.nq, o = this.ojo, x = t.x, D = this.dd && this.dd.length == nq ? this.dd : (this.dd = new Float32Array(nq)); if (!this.oo || this.oo.length != nq) { this.oo = new Uint32Array(nq); this.eo = new Int32Array(nq * 4); this.lo = new Uint8Array(nq * 4); }
      let a = 1e9, b = -1e9; for (let q = 0; q < nq; q++) { const i = t.esq[q * 4] * 3, j = t.esq[q * 4 + 3] * 3, X = (x[i] + x[j]) / 2 - o[0], Y = (x[i + 1] + x[j + 1]) / 2 - o[1], Z = (x[i + 2] + x[j + 2]) / 2 - o[2], d = D[q] = X * X + Y * Y + Z * Z; if (d < a) a = d; if (d > b) b = d; }
      const C = new Uint32Array(4097), e = 4095 / (b - a + 1e-6); for (let q = 0; q < nq; q++) C[4096 - ((D[q] - a) * e | 0)]++; for (let i = 0; i < 4096; i++) C[i + 1] += C[i];
      for (let q = 0; q < nq; q++) { const r = C[4095 - ((D[q] - a) * e | 0)]++; for (let c = 0; c < 4; c++) { this.eo[r * 4 + c] = t.esq[q * 4 + c]; this.lo[r * 4 + c] = t.lados[q * 4 + c]; } }
    }
    if (orden || this.ver != t.version || this.eraOrden != orden) {
      gl.bindBuffer(gl.ARRAY_BUFFER, this.bEsq); gl.bufferData(gl.ARRAY_BUFFER, orden ? this.eo : t.esq, gl.DYNAMIC_DRAW); gl.bindBuffer(gl.ARRAY_BUFFER, this.bLad); gl.bufferData(gl.ARRAY_BUFFER, orden ? this.lo : t.lados, gl.DYNAMIC_DRAW); this.ver = t.version; this.eraOrden = orden;
    }
  }

  // ---------- piezas ----------
  limpia() { for (const k in this.pz) this.pz[k].L.length = 0; }
  pon(tipo, X, Y, Z, P, col, mat = 0) { this.pz[tipo].L.push(X[0], X[1], X[2], P[0], Y[0], Y[1], Y[2], P[1], Z[0], Z[1], Z[2], P[2], col[0], col[1], col[2], mat); }
  tubo(a, b, r, col, mat) { const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], u = uni(d), v = uni(cruz(u, Math.abs(u[1]) > .9 ? [1, 0, 0] : [0, 1, 0])), w = cruz(v, u); this.pon('tubo', v.map(c => c * r), d, w.map(c => c * r), [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], col, mat); }
  esfera(p, r, col, mat) { this.pon('bola', [r, 0, 0], [0, r, 0], [0, 0, r], p, col, mat); }
  pintaPiezas() {
    const gl = this.gl; for (const k in this.pz) { const z = this.pz[k]; if (!z.L.length) continue; gl.bindVertexArray(z.v); gl.bindBuffer(gl.ARRAY_BUFFER, this.bIns); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(z.L), gl.STREAM_DRAW); for (let i = 0; i < 4; i++) gl.vertexAttribPointer(2 + i, 4, gl.FLOAT, false, 64, i * 16); gl.drawElementsInstanced(gl.TRIANGLES, z.n, gl.UNSIGNED_SHORT, 0, z.L.length / 16); }
  }

  // cam: { ojo, vp, dx, dy, dz }
  dibuja(cam, { T, abre = 1, malla = 0, hilos = null, sol }) {
    const gl = this.gl, t = this.te, S = this.S, E = this.E; this.ojo = cam.ojo; this.sube(t);
    const c = E.caja, R = S.num == 4 ? Math.hypot(c.w, c.h) * .56 : Math.hypot(c.w, c.h) * .5 + (S.num == 2 ? .25 : .32), ct = [c.x, c.y, S.num == 1 ? -.2 : 0];
    const s = S.sol, L = mul(orto(R, .1, R * 2 + 6), mira([ct[0] + s[0] * (R + 3), ct[1] + s[1] * (R + 3), ct[2] + s[2] * (R + 3)], ct, Math.abs(s[1]) > .95 ? [1, 0, 0] : [0, 1, 0]));
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.fb); gl.viewport(0, 0, this.R, this.R); gl.clear(gl.DEPTH_BUFFER_BIT); gl.disable(gl.BLEND); gl.depthMask(true);
    gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.6, 3);
    const tel = { uPos: U.pos, uNor: U.nor, uUv: U.uv, uPunto: 1 / (t.paso * .105), uTela: [t.ancho, t.alto, t.abierta > 0 ? t.abierta * t.paso : 0, 0] };
    this.pTelaS.usa({ uVP: L, ...tel }); gl.bindVertexArray(this.vao); gl.drawElementsInstanced(gl.TRIANGLES, this.nIx, gl.UNSIGNED_SHORT, 0, t.nq);
    this.pPiezaS.usa({ uVP: L }); this.pintaPiezas();
    gl.disable(gl.POLYGON_OFFSET_FILL); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, this.cv.width, this.cv.height);
    const K = LUCES[S.num], v = E.vano || 1;
    const luz = { uSol: s, uColSol: K.sol, uCielo: K.cielo, uSuelo: K.suelo, uOjo: cam.ojo, uLuz: L, uSombra: U.sombra, uDeco: U.deco, uRuido: U.ruido, uEsc: S.num, uT: T, uAbre: abre, uPasaCol: this.pasaCol, uVano: [v / 2 - .02, .16, 1.98, -.3] };
    gl.disable(gl.DEPTH_TEST); gl.depthMask(false); this.fondos[S.num].usa({ ...luz, uDx: cam.dx, uDy: cam.dy, uDz: cam.dz }); gl.bindVertexArray(this.vNada); gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.depthMask(true); gl.enable(gl.DEPTH_TEST); gl.clear(gl.DEPTH_BUFFER_BIT);
    this.pPieza.usa({ ...luz, uVP: cam.vp }); this.pintaPiezas();
    if (this.M.alfa) { gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); }
    this.pTela.usa({ ...luz, ...this.uM, ...tel, uVP: cam.vp, uTrama: U.trama, uArr: U.arr, uMalla: malla }); gl.bindVertexArray(this.vao); gl.drawElementsInstanced(gl.TRIANGLES, this.nIx, gl.UNSIGNED_SHORT, 0, t.nq);
    if (hilos && hilos.length) { gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); this.pHilo.usa({ uVP: cam.vp, uPx: cam.px, uA: this.colA }); gl.bindVertexArray(this.vHilo); gl.bindBuffer(gl.ARRAY_BUFFER, this.bHilo); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(hilos), gl.STREAM_DRAW); gl.drawArrays(gl.POINTS, 0, hilos.length / 6); }
    gl.disable(gl.BLEND); gl.depthMask(true); gl.bindVertexArray(null);
  }
}
const LUCES = {
  1: { sol: [2.35, 2.05, 1.6], cielo: [.34, .43, .58], suelo: [.3, .2, .14] },
  2: { sol: [3.6, 3.0, 2.2], cielo: [.42, .44, .42], suelo: [.34, .28, .21] },
  3: { sol: [2.5, 2.3, 1.95], cielo: [.5, .62, .82], suelo: [.3, .38, .45] },
  4: { sol: [2.7, 2.35, 1.85], cielo: [.36, .38, .42], suelo: [.26, .24, .24] },
  5: { sol: [2.3, 2.15, 1.95], cielo: [.34, .4, .46], suelo: [.14, .2, .23] }
};
