// Los programas de la tarjeta gráfica. Coordenadas «g»: anchos de vaso, (0,0) = esquina interior de abajo a la izquierda.
export const COMUN = `#version 300 es
precision highp float; precision highp int; precision highp sampler2D;
uniform vec2 uRes; uniform vec4 uC2G, uG2C; uniform vec2 uC2Go, uG2Co;   // lienzo (0…1) ↔ vaso
uniform float uAsp, uT; uniform vec3 uFondoC, uBorde, uSuelo, uTinta, uAbs, uAbs2; uniform float uBrillo; uniform int uTipo;
vec2 c2g(vec2 c){ return vec2(dot(uC2G.xy,c),dot(uC2G.zw,c))+uC2Go; } vec2 g2c(vec2 g){ return vec2(dot(uG2C.xy,g),dot(uG2C.zw,g))+uG2Co; }
vec2 giraG(vec2 v){ return vec2(dot(uG2C.xy,v),dot(uG2C.zw,v)); }
float h1(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
vec2 h2(vec2 p){ float n=h1(p); return vec2(n,h1(p+n+17.1)); }
float ruido(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y); }
float fbm(vec2 p){ return .5*ruido(p)+.27*ruido(p*2.03+7.)+.15*ruido(p*4.1+3.)+.08*ruido(p*8.3+1.); }
vec3 voro(vec2 p){ vec2 n=floor(p),f=fract(p); float a=8.,b=8.,id=0.; for(int j=-1;j<=1;j++) for(int i=-1;i<=1;i++){ vec2 g=vec2(i,j),o=h2(n+g),r=g+.12+.76*o-f; float d=dot(r,r); if(d<a){ b=a; a=d; id=h1(n+g+3.3); } else if(d<b) b=d; } return vec3(sqrt(a),sqrt(b),id); }
// hueco del vaso (<0 dentro) y su contorno exterior; arriba está abierto
float hueco(vec2 g){ vec2 q=vec2(abs(g.x-.5)-.37,.13-g.y); return (q.x>0.&&q.y>0.)?length(q)-.13:max(q.x-.13,q.y-.13); }
float contorno(vec2 g,float w,float b){ vec2 q=vec2(abs(g.x-.5)-(.5+w-.15),.15-b-g.y); return (q.x>0.&&q.y>0.)?length(q)-.15:max(q.x-.15,q.y-.15); }
float hondo(float x){ x=min(abs(x*2.-1.),1.); return sqrt(1.-pow(x,2.3)); }
`;
const FULL = `#version 300 es
in vec2 aP; out vec2 vC; void main(){ vC=aP*.5+.5; gl_Position=vec4(aP,0,1); }`;
export const PLENO = FULL;

export const P_VS = `#version 300 es
precision highp float; layout(location=0) in vec2 aPos; layout(location=1) in vec3 aAt; uniform vec4 uG2C; uniform vec2 uG2Co, uEsc; uniform float uTam; out vec3 vA;
void main(){ vec2 g=(aPos-1.)*uEsc.x; vec2 c=vec2(dot(uG2C.xy,g),dot(uG2C.zw,g))+uG2Co; vA=aAt; gl_Position=vec4(c*2.-1.,0,1); gl_PointSize=uTam; }`;
export const P_FS = `#version 300 es
precision highp float; in vec3 vA; uniform float uPeso; out vec4 o;
void main(){ vec2 d=gl_PointCoord*2.-1.; float r=1.-dot(d,d); if(r<=0.) discard; float w=r*r*uPeso; o=vec4(w,w*vA); }`;
export const BORRON = `#version 300 es
precision highp float; in vec2 vC; uniform sampler2D uT0; uniform vec2 uD; out vec4 o;
void main(){ o=texture(uT0,vC)*.375+(texture(uT0,vC+uD*1.2)+texture(uT0,vC-uD*1.2))*.3125; }`;

export const FONDO_FS = COMUN + `
in vec2 vC; out vec4 o;
float caja(vec2 p,vec2 c,vec2 s,float b){ vec2 q=abs(p-c)-s; return 1.-smoothstep(-b,b,max(q.x,q.y)); }
void main(){
  float a=uRes.x/uRes.y; vec2 p=vec2((vC.x-.5)*min(a*1.6,1.),vC.y);                    // en vertical, un poco apretado
  vec3 c; float d=length((p-vec2(.0,.60))*vec2(1.25,.95)); c=mix(uFondoC,uBorde,smoothstep(.02,.78,d)); c=mix(c,uBorde*.72,smoothstep(.55,1.1,d));
  // mesa: un horizonte suave detrás del vaso
  float mesa=1.-smoothstep(.15,.235,vC.y); c=mix(c,mix(uSuelo,uFondoC,.35*exp(-p.x*p.x*9.)),mesa*.86); c*=1.-.16*exp(-pow((vC.y-.20)/.035,2.));
  if(uTipo==0){ c+=vec3(.20,.24,.25)*caja(p,vec2(-.27,.62),vec2(.055,.24),.035); c+=vec3(.14,.17,.18)*caja(p,vec2(.30,.60),vec2(.03,.27),.03); c*=1.-.10*caja(p,vec2(.17,.55),vec2(.012,.4),.02); }
  if(uTipo==1){ for(int i=0;i<16;i++){ float f=float(i); vec2 q=vec2(h1(vec2(f,1.7))-.5,.26+.72*h1(vec2(f,9.1))); float r=.022+.04*h1(vec2(f,4.4)),l=length(p-q); float k=(1.-smoothstep(r*.86,r,l))*(.55+.45*smoothstep(r*.4,r,l)); c+=k*mix(vec3(1.,.42,.08),vec3(1.,.78,.36),h1(vec2(f,6.)))*(.10+.32*h1(vec2(f,2.2)))*smoothstep(.05,.36,length(q-vec2(0,.6))); } }
  if(uTipo==2){ c+=vec3(.12,.09,.04)*caja(p,vec2(-.25,.66),vec2(.05,.22),.05); c*=1.-.12*caja(p,vec2(.26,.6),vec2(.02,.4),.05); }
  if(uTipo==3){ c+=vec3(.6,.64,.7)*caja(p,vec2(-.24,.6),vec2(.028,.27),.012); c+=vec3(.32,.35,.4)*caja(p,vec2(.27,.62),vec2(.05,.2),.02); }
  if(uTipo==4){ c+=vec3(.22,.045,.01)*pow(fbm(p*vec2(3.,2.2)+4.),2.5)*1.3*smoothstep(1.,.2,vC.y); }
  if(uTipo==5){ c+=vec3(.16,.15,.12)*caja(p,vec2(-.25,.63),vec2(.05,.23),.04); for(int i=0;i<7;i++){ float f=float(i)+30.; vec2 q=vec2(h1(vec2(f,1.7))-.5,.32+.6*h1(vec2(f,9.1))); float r=.03+.05*h1(vec2(f,4.4)); c+=(1.-smoothstep(r*.8,r,length(p-q)))*.07; } }
  o=vec4(sqrt(clamp(c,0.,4.)*.25),1.);                                                       // raíz y 1/4: cabe el brillo en 8 bits
}`;

export const VASO_FS = COMUN + `
in vec2 vC; out vec4 o;
uniform sampler2D uCampo,uMat,uPeli,uVel,uFondo,uTexto,uVideo; uniform vec2 uAbajo; uniform float uIncl,uOpTexto,uHayVideo,uEscVideo,uN,uTexY; uniform vec4 uGrid; uniform vec2 uParalaje; uniform vec4 uTexCaja; uniform float uMarco,uVacio,uDedoL;
vec3 lee(vec2 c){ vec3 t=texture(uFondo,clamp(c+uParalaje*.02,.002,.998)).rgb; return t*t*4.; }
vec3 detras(vec2 lejos,vec2 cerca){                                                          // fondo lejano y, pegado al vaso, el rótulo
  vec3 c=lee(g2c(lejos)); vec2 t=(g2c(cerca)-uTexCaja.xy)/uTexCaja.zw; if(uOpTexto>0.&&t.x>0.&&t.x<1.&&t.y>0.&&t.y<1.) c=mix(c,uTinta,texture(uTexto,t).r*uOpTexto); return c; }
bool gDentro=false;
vec4 campo(vec2 g){ float s=hueco(g); if(gDentro&&s>-.022){ g.x=clamp(g.x,.022,.978); g.y=max(g.y,.022); vec2 q=vec2(abs(g.x-.5)-.37,.13-g.y); if(q.x>0.&&q.y>0.){ float l=length(q); if(l>.108){ q*=.108/l; g=vec2(.5+sign(g.x-.5)*(.37+q.x),.13-q.y); } } } return texture(uCampo,g2c(g)); }
vec4 suaveTex(sampler2D t,vec2 u,vec2 n){ u=u*n-.5; vec2 f=fract(u); u+=.5-f; f=f*f*(3.-2.*f); return texture(t,(u+f)/n); }
vec4 anchoTex(vec2 g){ vec2 n=vec2(textureSize(uCampo,3)); vec2 u=g2c(g)*n-.5,f=fract(u); u+=.5-f; f=f*f*(3.-2.*f); return textureLod(uCampo,(u+f)/n,3.); }
vec2 rej(vec2 g){ return (g*uN+1.)/uGrid.xy; }
// el estudio visto desde el líquido: dos ventanas de luz, un techo claro y la sala a oscuras
vec3 sala(vec3 r){
  float y=r.y,x=r.x; vec3 c=mix(vec3(.018,.02,.026),vec3(.20,.22,.26),smoothstep(-.5,.9,y)); c=mix(c,mix(vec3(.045,.045,.052),vec3(.34,.36,.40),smoothstep(-.06,-.62,y)),smoothstep(.03,-.05,y));
  float v=smoothstep(-.90,-.80,x)*smoothstep(-.36,-.50,x)*smoothstep(-.75,-.45,y)*smoothstep(.86,.66,y); c+=v*mix(vec3(1.2,1.3,1.5),vec3(2.4,2.5,2.7),smoothstep(-.6,.7,y));
  c+=smoothstep(.60,.70,x)*smoothstep(.90,.80,x)*smoothstep(-.8,-.45,y)*smoothstep(.88,.66,y)*vec3(1.25,1.18,1.08); c+=smoothstep(.74,.97,y)*vec3(1.5,1.6,1.75); c+=exp(-pow((x-.08)/.30,2.)-pow((y-.35)/.55,2.))*vec3(.16,.18,.22);
  if(uHayVideo>.5){ vec2 u=vec2(.5+x*.62,.52+y*.62/uEscVideo); if(u.x>0.&&u.x<1.&&u.y>0.&&u.y<1.){ vec3 f=texture(uVideo,vec2(1.-u.x,1.-u.y)).rgb; f*=f; vec2 b=smoothstep(vec2(0),vec2(.2),u)*smoothstep(vec2(1),vec2(.8),u); c=mix(c,c*.35+f*1.15*vec3(.92,.97,1.05),b.x*b.y*.85); } }
  return c; }
vec3 brasa(float t){ return vec3(1.,.0,.0)*smoothstep(.0,.35,t)*1.3+vec3(.9,.36,.0)*smoothstep(.25,.75,t)*1.6+vec3(.5,.7,.32)*smoothstep(.7,1.15,t)*1.6; }
vec3 tono(vec3 c){ c*=1.02; vec3 a=c*(c*.22+.03)+.002, b=c*(c*.2+.3)+.06; vec3 f=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14); return pow(clamp(mix(min(c,1.),f,smoothstep(.45,1.2,max(c.r,max(c.g,c.b)))),0.,1.),vec3(1./2.2)); }
void main(){
  vec2 g=c2g(vC); float px=1./(uRes.x*length(uG2C.xz)); float sI=hueco(g),sO=contorno(g,.052,.15); bool abierto=g.y>uAsp;
  float x=clamp(g.x,0.,1.)*2.-1., hz=hondo(clamp(g.x,0.,1.)); vec2 e1=vec2(.011,0);
  vec3 bg=detras(g,g), col=bg; vec2 arriba=-uAbajo;
  float enVaso=1.-smoothstep(-px,px,sI); if(abierto) enVaso=0.;
  gDentro=sI<.03&&g.y<uAsp+.02;
  // ---- líquido (dentro del vaso, o cayendo por fuera) ----
  vec2 sh=uAbajo*uIncl*.13*hz*enVaso;                                                       // desfase entre el cristal de delante y el de detrás
  vec4 Ff=campo(g+sh), Fb=campo(g-sh), Fm=campo(g); float l3=textureLod(uCampo,g2c(g),3.).r;
  vec2 dF=vec2(campo(g+sh+e1).r-campo(g+sh-e1).r,campo(g+sh+e1.yx).r-campo(g+sh-e1.yx).r)/(2.*e1.x); float gl=length(dF)+4.;
  float df=(Ff.r-.5)/gl, db=(Fb.r-.5)/gl, aa=px*1.1; float af=smoothstep(-aa,aa,df), ab=smoothstep(-aa,aa,db), am=smoothstep(-aa,aa,(Fm.r-.5)/gl), hay=max(af,ab);
  vec2 vel=suaveTex(uVel,rej(g),uGrid.xy).rg; vec4 pel=suaveTex(uPeli,rej(g),uGrid.xy); if(enVaso<.5){ vel=vec2(0); pel=vec4(0); }
  vec2 nb=-dF/(gl+8.)*(1.-smoothstep(.5,1.02,Ff.r)); if(enVaso>.5) { float w=smoothstep(.0,.05,-sI); nb.x*=mix(.2,1.,w); }
  float canto=smoothstep(.45,1.,abs(x));
  // cristal vacío: apenas desvía, salvo junto a las paredes
  if(enVaso>0.){
    vec2 lj=vec2(.5+(g.x-.5)*(1.-.10*pow(abs(x),6.)),g.y), film=vec2(0); float fl=pel.r*(1.-hay); 
    if(uTipo!=3&&uTipo!=4&&fl>.004){ vec2 u=rej(g),q=1.2/uGrid.xy; film=vec2(suaveTex(uPeli,u+vec2(q.x,0),uGrid.xy).r-suaveTex(uPeli,u-vec2(q.x,0),uGrid.xy).r,suaveTex(uPeli,u+vec2(0,q.y),uGrid.xy).r-suaveTex(uPeli,u-vec2(0,q.y),uGrid.xy).r); }
    vec3 v=detras(lj-film*.035,mix(lj,g,.5)-film*.05); v*=mix(vec3(1.),vec3(.90,.94,.95),pow(abs(x),5.)); v*=exp(-uAbs*fl*.16); v+=max(0.,dot(film,vec2(-.6,.8)))*.25*uFondoC;
    if(uTipo==1){ float en=pel.b*(.35+.65*smoothstep(.35,.7,fbm(g*vec2(26.,17.)))); v=mix(v,vec3(1.,.90,.70)*(.25+.75*uFondoC),en*.55); }
    col=mix(col,v,enVaso);
  }
  if(hay>.001){
    vec3 c; float grosor=(af+2.*am+ab)*.25*mix(1.,hz,enVaso); if(enVaso<.5) grosor=.25*smoothstep(.45,1.1,Ff.r)+.08;
    if(uTipo==3){                                                                           // ---- mercurio: un espejo
      vec2 w3=vec2(anchoTex(g+vec2(.05,0)).r-anchoTex(g-vec2(.05,0)).r,anchoTex(g+vec2(0,.05)).r-anchoTex(g-vec2(0,.05)).r); if(enVaso>.5) w3.x*=smoothstep(.0,.16,-sI);
      float dome=1.-smoothstep(.5,1.0,Ff.r); float alt=dot(g-vec2(.5,uAsp*.36),arriba); vec2 n=vec2(sign(x)*pow(abs(x),1.7)*.62,.0)+arriba*(.02+.46*alt/(.45+abs(alt)))*(enVaso>.5?1.:0.)-w3*.34+nb*2.1*(.35+dome)+vel*.0016; n+=.035*vec2(fbm(g*7.+uT*.05)-.5,fbm(g*6.+9.-uT*.04)-.5); float m=length(n); if(m>.985) n*=.985/m; vec3 N=vec3(n,sqrt(1.-dot(n,n))); vec3 R=reflect(vec3(0,0,-1),N);
      R.xy=vec2(R.x*uAbajo.y*-1.+R.y*uAbajo.x,-R.x*uAbajo.x-R.y*uAbajo.y);                  // la sala no gira con el móvil
      c=sala(R)*vec3(.93,.96,1.)*mix(.92,1.05,N.z); float bor=smoothstep(.012,.0,df); c*=1.-.55*bor*af; c+=bor*smoothstep(-.2,.9,dot(nb,arriba))*.6;
      if(uIncl<0.){ float cara=(1.-af)*ab; c=mix(c,mix(vec3(.5,.54,.6),vec3(.12,.13,.15),smoothstep(0.,.10,db)),cara*.85); }
    } else if(uTipo==4){                                                                    // ---- lava: brasa bajo una costra
      vec4 M=texture(uMat,g2c(g)); vec2 m=M.xy/max(M.z,.001); float T=Ff.a/max(Ff.r,.05), costra=clamp(Ff.b/max(Ff.r,.05),0.,1.), est=pel.a;
      vec2 q=m*vec2(7.5,7.5)+.55*vec2(fbm(m*9.),fbm(m*9.+4.)); vec3 v1=voro(q), v2=voro(q*2.7+5.); float gr=v1.y-v1.x, gr2=v2.y-v2.x;
      float abre=.025+.10*(1.-costra)+.42*est; float g1=1.-smoothstep(abre*.35,abre+.06,gr), g2=(1.-smoothstep(0.,.05+.35*est+.3*(1.-costra),gr2))*.55*smoothstep(.12,.5,est+1.-costra);
      float piel=fbm(m*46.)*.6+.4*fbm(m*120.); vec3 roca=mix(vec3(.013,.010,.010),vec3(.062,.048,.045),piel*(.5+.8*v1.z)); vec2 gn=vec2(fbm(m*46.+vec2(.1,0))-fbm(m*46.),fbm(m*46.+vec2(0,.1))-fbm(m*46.)); roca*=1.+5.*dot(gn,vec2(-.5,.9)); roca+=vec3(.05,.045,.05)*pow(max(0.,dot(normalize(vec3(gn*6.+vec2(x*.5,0),1.)),normalize(vec3(-.5,.75,.6)))),14.);
      float rota=smoothstep(.62,.10,costra)*.80, placa=smoothstep(.10,.34,gr)*smoothstep(.30,.62,v1.z+.35*costra); float viva=clamp(max(g1,g2)+rota*(1.-placa*.72),0.,1.); float vena=fbm(m*vec2(9.,13.)+1.6*fbm(m*6.-uT*.02)); float cal=T*(.40+.62*smoothstep(.25,.75,vena))+.10*est*g1;
      float halo=exp(-gr*(9.-5.*est))*.36*T; c=mix(roca+brasa(halo*.9)*.30,brasa(cal*(.66+.34*viva))*1.12,viva*(.86+.14*piel)); c*=mix(1.,.55,canto*.7);
      float bor=smoothstep(.028,.0,df); c+=brasa(.75*T)*bor*.55*(1.-.6*costra); if(uIncl<0.) c=mix(c,brasa(.52+.3*fbm(g*14.))*.8,(1.-af)*ab*.8);
    } else {                                                                                // ---- transparentes
      float mez=clamp(Fm.g/max(Fm.r,.05),0.,1.), aire=clamp(Fm.b/max(Fm.r,.05),0.,1.);
      float fina=0., oil=0.; vec3 ab1=uAbs; vec2 nf=vec2(0);
      if(uTipo==5){ float a1=campo(g+e1).g/max(campo(g+e1).r,.05),a2=campo(g+e1.yx).g/max(campo(g+e1.yx).r,.05); oil=smoothstep(.40,.60,mez); fina=4.*mez*(1.-mez); fina=smoothstep(.35,1.,fina)*smoothstep(.02,.35,aire); nf=-vec2(a1-mez,a2-mez)*1.0; ab1=mix(uAbs,uAbs2,mix(oil,mez,fina)); }
      vec2 d=nb*vec2(.16,.16)+vel*.0012+nf*.10;
      // un vaso lleno es una lupa: lo lejano sale del revés y lo cercano, más grande
      vec2 lj=vec2(.5-(g.x-.5)*mix(.55,.95,abs(x)),g.y+.02), cj=vec2(.5+(g.x-.5)*(.80+.16*x*x),g.y-.012); float dentro=enVaso*am; vec2 L=mix(g,lj,dentro)+d*1.2, C=mix(g,cj,dentro)+d*.75; L+=(vec2(fbm(g*5.+uT*.12),fbm(g*5.-uT*.1+8.))-.5)*.02;
      vec3 v; if(uTipo==0||uTipo==5){ vec3 k1=detras(L-vec2(.006,0),C-vec2(.0035,0)),k2=detras(L,C),k3=detras(L+vec2(.006,0),C+vec2(.0035,0)); v=vec3(k1.r,k2.g,k3.b); } else v=detras(L,C);
      float luz=1.+.42*exp(-x*x*2.6); c=v*exp(-ab1*grosor*1.5)*mix(1.,luz,enVaso)*uBrillo;
      c*=exp(-ab1*.75*pow(abs(x),4.)*enVaso)*(1.-.34*pow(abs(x),7.)*enVaso); c+=uFondoC*exp(-ab1*(.6+grosor))*.10*pow(abs(x),3.)*enVaso;       // el borde del cilindro oscurece y luego brilla
      float cau=pow(clamp(1.-abs(fbm(vec2(g.x*3.4+vel.x*.004,g.y*1.6-uT*.10)+vel*.006)-.47)*5.5,0.,1.),3.); c*=1.+cau*.20*(1.-fina)*smoothstep(1.7,.2,g.y);
      if(uTipo==5){ vec3 leche=mix(vec3(.93,.93,.90),vec3(.98,.86,.50),mez)*(.40+.72*exp(-x*x*1.4))*mix(uFondoC,vec3(1.),.5); float gr=voro(g*64.).x; c=mix(c,leche*(.86+.22*gr),fina*.80); float inter=length(nf); c*=1.-.35*smoothstep(.10,.32,inter)*(1.-fina); c+=smoothstep(.02,.22,dot(nf,vec2(-.5,.85)))*.35*uFondoC*(1.-fina); }
      else c=mix(c,mix(uFondoC,vec3(1.),.4)*(.45+.6*exp(-x*x)),clamp(aire*(uTipo==1?1.25:.95),0.,uTipo==1?.80:.62));
      if(uTipo==1){                                                                         // espuma
        vec4 M=texture(uMat,g2c(g)); vec2 m=M.xy/max(M.z,.001); float es=smoothstep(.20,.56,mez+.10*(fbm(m*16.)-.5)); if(es>0.){ vec3 b1=voro(m*46.),b2=voro(m*88.+3.),b3=voro(m*21.+9.); float gd=smoothstep(.62,.9,fbm(m*6.)); float bu=mix(mix(b1.x,b2.x,.5),b3.x*.9,gd*.7); float hd=smoothstep(.0,.16,df); vec3 cr=mix(vec3(1.05,.93,.74),vec3(.92,.66,.34),hd*.75*(1.-.4*exp(-x*x*3.)))*(.80+.34*(1.-bu)); cr*=.52+.62*exp(-x*x*1.5); cr+=.10*smoothstep(.2,.02,bu); cr*=mix(vec3(1.),uFondoC*1.1,.35); c=mix(c,cr*1.12,es); }
        c+=vec3(.5,.22,.03)*exp(-pow((mez-.3)/.12,2.))*.25; }
      // la superficie vista en profundidad: desde arriba es un espejo del estudio; desde abajo, reflexión total
      float cara=abs(af-ab)*enVaso; if(cara>0.){ float t=clamp(abs(df)/(abs(df)+abs(db)+1e-4),0.,1.); vec3 s=uIncl<0.?mix(c*.55+uFondoC*.55,c*1.08+uFondoC*.14,smoothstep(0.,1.,1.-t)):c*mix(.62,1.25,t)+uFondoC*.10; if(uTipo==1){ float eb=smoothstep(.3,.6,(af>ab?Ff:Fb).g/max((af>ab?Ff:Fb).r,.05)); s=mix(s,vec3(1.04,.95,.80)*(.78+.24*t)*mix(vec3(1.),uFondoC,.22)*(.86+.2*voro(g*60.).x),eb); } c=mix(c,s,cara*.9); }
      // línea de contacto: sombra debajo, filo de luz encima
      float lf=exp(-pow(df/.0045,2.)), lb=exp(-pow(db/.0035,2.)), so=exp(-pow((df-.013)/.009,2.)); float hc=smoothstep(-.1,.9,dot(normalize(nb+1e-5),arriba)); if(uTipo!=1||mez<.4){ c*=1.-(.34*so+.10*so*hc)*mix(1.,.6,float(uTipo==2)); c+=uFondoC*lf*(.30+.55*hc)*(uTipo==2?1.4:1.); c+=uFondoC*lb*.28*(1.-lf)*enVaso; }
      // brillos de las ventanas en los cantos vivos
      vec3 N=normalize(vec3(nb*2.6+vel*.003,.8)); float sp=pow(max(0.,dot(N,normalize(vec3(-.55,.55,.62)))),46.)+.5*pow(max(0.,dot(N,normalize(vec3(.62,.25,.7)))),60.); c+=sp*step(.05,length(nb))*vec3(1.1)*(1.-.7*fina);
    }
    col=mix(col,c,uIncl<0.||enVaso<.5?max(af,ab*enVaso):hay);
  }
  if(uTipo==4){ float gl2=textureLod(uCampo,g2c(g),4.).a*.7+textureLod(uCampo,g2c(g),5.).a*.5; col+=vec3(1.,.22,.03)*gl2*.11*(1.-hay); }
  // ---- vaho por fuera ----
  if(enVaso>0.&&pel.g>.01){ float v=pel.g*(.55+.45*smoothstep(.3,.7,fbm(g*vec2(9.,7.)+2.))); vec3 mi=voro(g*110.); float gt=smoothstep(.42,.2,mi.x)*step(.35,mi.z); col=mix(col,col*.90+uFondoC*.10+.015,v*.55); col+=(gt*(.5-mi.x)*.30-gt*.045)*v*mix(uFondoC,vec3(1.),.3)*.55; }
  // ---- cristal: paredes, base y borde ----
  float pared=(1.-smoothstep(-px,px,sO))*(1.-enVaso); if(g.y>uAsp) pared=0.;
  if(pared>0.){
    float base=smoothstep(.02,-.05,g.y); vec2 u=vec2(clamp((g.x<.5?-g.x:g.x-1.)/.052,0.,1.),0); float k=u.x; gDentro=true; vec4 Fc=campo(clamp(g,vec2(.03,.03),vec2(.97,9.))); float moj=smoothstep(.45,.6,Fc.r);
    vec3 v=lee(g2c(vec2(g.x<.5?.10+k*.55:.90-k*.55,g.y+.03))); vec3 tl=uTipo==3?vec3(.35,.37,.4):uTipo==4?brasa(.55)*.8:exp(-mix(uAbs,uAbs2,uTipo==5?smoothstep(.4,.6,Fc.g/max(Fc.r,.05)):0.)*.62)*uFondoC*1.15; if(uTipo==1) tl=mix(tl,vec3(1.,.88,.66)*.8,smoothstep(.35,.6,Fc.g/max(Fc.r,.05)));
    v=mix(v*vec3(.86,.92,.93),tl,moj*(.62-.42*k)); v*=.80+.55*exp(-pow((k-.30)/.16,2.))-.55*exp(-pow((k-.82)/.13,2.)); v+=uFondoC*(.55*exp(-pow((k-.97)/.05,2.))+.30*exp(-pow((k-.05)/.06,2.)));
    if(g.y<.13){ // base maciza: una lente gruesa que recoge el color del líquido
      float yb=clamp((-g.y)/.15,0.,1.), xb=(g.x-.5)*2.; vec2 r=vec2(.5-xb*.62,.10+yb*.35+.10*xb*xb); vec4 Fd=campo(vec2(clamp(g.x,.05,.95),.05)); float mo=smoothstep(.4,.6,Fd.r); vec3 tb=uTipo==3?sala(normalize(vec3(xb*.8,.5-yb,.6)))*.28+.03:uTipo==4?brasa(.35+.35*fbm(vec2(xb*3.,yb*2.)))*.9:exp(-uAbs*(.35+.5*yb))*uFondoC*1.2;
      vec3 b=mix(lee(g2c(r)),tb,mo*.70*(1.-yb*.45)); float arco=yb-.55+.30*xb*xb; b*=.78+.75*exp(-pow(arco/.10,2.))-.42*exp(-pow((arco-.24)/.09,2.)); b+=uFondoC*(.38*exp(-pow((yb-.97)/.045,2.))+.45*exp(-pow((sI-.006)/.005,2.))); b*=1.-.35*pow(abs(xb),6.);
      v=mix(v,b,smoothstep(.10,-.03,g.y-.02*xb*xb)); }
    col=mix(col,v,pared);
    col=mix(col,col*.45,exp(-pow(sI/.0032,2.))*.55*step(0.,sI)); }
  // borde de arriba: el labio del vaso, un aro muy abierto visto casi de canto
  if(g.x>-.06&&g.x<1.06){ float cx=(g.x-.5)/.552, al=.018*sqrt(max(0.,1.-cx*cx))*(1.+min(1.6,abs(uIncl))), r1=abs(g.y-uAsp-al), r2=abs(g.y-uAsp+al); float l=exp(-pow(r1/.0042,2.))*.55+exp(-pow(r2/.0055,2.)); col=mix(col,col*.7,.5*exp(-pow((g.y-uAsp+al+.010)/.006,2.))); col+=mix(uFondoC,vec3(1.),.45)*l*(.35+.5*exp(-pow((cx+.55)/.22,2.))+.35*exp(-pow((cx-.62)/.12,2.)))*(uTipo==4?.5:1.); }
  // ---- reflejos en el cristal de delante ----
  if(sO<0.&&g.y<uAsp){ float lx=x+uParalaje.x*.10, dy=smoothstep(-.02,.10,g.y)*smoothstep(uAsp,uAsp-.16,g.y); float v1=smoothstep(-.89,-.865,lx)*smoothstep(-.715,-.745,lx)*(1.-.75*smoothstep(.0,.010,.010-abs(g.y-uAsp*.52-uParalaje.y*.1))), v2=smoothstep(.86,.875,lx)*smoothstep(.93,.915,lx); float des=.35+.65*smoothstep(.1,uAsp,g.y); col+=(v1*.17*des+v2*.20)*dy*mix(vec3(1.),uFondoC,.25)*(uTipo==4||uTipo==3?.55:1.); }
  col*=1.-.16*pow(length((vC-.5)*vec2(1.,1.1)),2.)*2.; if(uMarco>0.){ float s=exp(-pow(max(0.,sO)/.09,1.))*step(0.,sO)*smoothstep(-.05,-.20,g.y); col*=1.-.42*s*uMarco; }
  o=vec4(tono(col)+(h1(gl_FragCoord.xy+fract(uT))-.5)/160.,1.);
}`;

// ---- Hielo: cubo redondeado trazado de verdad (cara de delante y cara de detrás) ----
export const HIELO_VS = `#version 300 es
precision highp float; layout(location=0) in vec2 aQ; uniform vec4 uCubo; uniform vec4 uG2C; uniform vec2 uG2Co; out vec2 vQ,vG;
void main(){ vQ=aQ*1.75; vG=uCubo.xy+vQ*uCubo.z; vec2 c=vec2(dot(uG2C.xy,vG),dot(uG2C.zw,vG))+uG2Co; gl_Position=vec4(c*2.-1.,0,1); }`;
export const HIELO_FS = COMUN + `
in vec2 vQ,vG; out vec4 o; uniform sampler2D uFondo,uCampo,uTexto; uniform vec4 uTexCaja; uniform float uOpTexto; uniform vec4 uGiro; uniform float uRc; uniform vec2 uParalaje;
mat3 R; float cubo(vec3 p){ p=R*p; vec3 q=abs(p)-(1.-uRc); return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.)-uRc+.035*sin(p.x*3.+uGiro.w)*sin(p.y*2.7+uGiro.w)*sin(p.z*3.1); }
vec3 nor(vec3 p){ vec2 e=vec2(.03,0); return normalize(vec3(cubo(p+e.xyy)-cubo(p-e.xyy),cubo(p+e.yxy)-cubo(p-e.yxy),cubo(p+e.yyx)-cubo(p-e.yyx))); }
vec3 lee(vec2 c){ vec3 t=texture(uFondo,clamp(c+uParalaje*.02,.002,.998)).rgb; return t*t*4.; }
void main(){
  float a=uGiro.x,b=uGiro.y,c=uGiro.z; R=mat3(1,0,0,0,cos(b),-sin(b),0,sin(b),cos(b))*mat3(cos(c),0,sin(c),0,1,0,-sin(c),0,cos(c))*mat3(cos(a),-sin(a),0,sin(a),cos(a),0,0,0,1);
  vec3 p=vec3(vQ,2.); float t=0.,d=1.,mn=9.; for(int i=0;i<22;i++){ d=cubo(p); mn=min(mn,d); if(d<.006||p.z<-2.) break; p.z-=d*.95; } float px=fwidth(vQ.x)*1.3; float al=1.-smoothstep(0.,px*1.6,mn); if(al<=0.) discard;
  vec3 n=nor(p); vec3 r=refract(vec3(0,0,-1),n,.78),q=p+r*.12; for(int i=0;i<16;i++){ d=-cubo(q); if(d<.008) break; q+=r*d*.95; } vec3 m=nor(q); float largo=length(q-p);
  vec2 g=vG; vec4 F=texture(uCampo,g2c(g)); float agua=smoothstep(.45,.55,F.r); vec2 des=(n.xy*.10+m.xy*.13)*mix(.55,.62,agua); vec2 L=vec2(.5-(g.x-.5)*.7,g.y); L=mix(g,L,agua)-des*1.3; vec3 k=lee(g2c(L)); vec2 tx=(g2c(g-des*.8)-uTexCaja.xy)/uTexCaja.zw; if(tx.x>0.&&tx.x<1.&&tx.y>0.&&tx.y<1.) k=mix(k,uTinta,texture(uTexto,tx).r*uOpTexto*.8);
  float ar1=1.-abs(n.z), ar2=1.-abs(m.z); vec3 Q=R*mix(p,q,.5); float nub=smoothstep(.30,.75,fbm(Q.xy*2.3+Q.z*1.7+uGiro.w))*smoothstep(1.1,.2,length(Q)); float gri=pow(1.-abs(fbm(Q.xy*1.9+Q.zz*1.3+uGiro.w*2.)-.5)*2.,14.);
  vec3 col=k*mix(vec3(.93,.98,1.),vec3(.80,.93,.97),min(1.,largo*.4))*1.05; col*=1.-mix(.12,.30,agua)*pow(ar1,1.6)-mix(.10,.22,agua)*smoothstep(.25,.8,ar2); col=mix(col,vec3(.93,.98,1.)*(.55+.55*uFondoC),nub*.30+gri*.20); 
  float esp=pow(max(0.,dot(reflect(vec3(0,0,-1),n),normalize(vec3(-.5,.62,.62)))),34.)+.5*pow(max(0.,dot(reflect(vec3(0,0,-1),n),normalize(vec3(.65,.2,.7)))),40.); col+=esp*mix(1.15,.42,agua); float can=smoothstep(.10,.32,ar1)*smoothstep(.75,.40,ar1); col+=can*.20*uFondoC*mix(1.,.7,agua); col+=smoothstep(.3,.6,m.y)*.10;
  col=mix(col,col*exp(-uAbs*.35),agua); float lin=exp(-pow((F.r-.5)/.12,2.)); col+=lin*.22*uFondoC; vec3 f=pow(clamp(col,0.,1.),vec3(1./2.2)); o=vec4(f,al*.93);
}`;

// ---- Gotas en el cristal: lentes diminutas que dan la vuelta al fondo ----
export const GOTA_VS = `#version 300 es
precision highp float; layout(location=0) in vec2 aQ; layout(location=1) in vec4 aG; layout(location=2) in vec4 aD; uniform vec4 uG2C; uniform vec2 uG2Co; out vec2 vQ,vG; out float vR; flat out float vF;
void main(){ vQ=aQ*1.12; vec2 d=aD.xy,n=vec2(-d.y,d.x); float e=aG.w; vG=aG.xy+(n*vQ.x/sqrt(e)*aD.z+d*vQ.y*e)*aG.z; vR=aG.z; vF=aD.w; vec2 c=vec2(dot(uG2C.xy,vG),dot(uG2C.zw,vG))+uG2Co; gl_Position=vec4(c*2.-1.,0,1); }`;
export const GOTA_FS = COMUN + `
in vec2 vQ,vG; in float vR; flat in float vF; out vec4 o; uniform sampler2D uFondo,uCampo; uniform vec2 uParalaje;
vec3 lee(vec2 c){ vec3 t=texture(uFondo,clamp(c+uParalaje*.02,.002,.998)).rgb; return t*t*4.; }
void main(){
  vec2 q=vQ; q.x*=1.+.20*max(0.,-q.y); float r=length(q); float px=fwidth(r); float al=1.-smoothstep(1.-px*1.6,1.,r); if(al<=0.) discard; float z=sqrt(max(0.,1.-r*r)); vec2 n=(vG-(vG-vQ*vR))/vR; n=vQ;
  vec4 F=texture(uCampo,g2c(vG)); float dentro=smoothstep(.45,.55,F.r)*vF; vec3 tinte=mix(vec3(1.),exp(-uAbs*.95),dentro); vec2 L=vec2(vG.x-n.x*.34,vG.y-n.y*.42+.12); vec3 c=lee(g2c(L))*mix(vec3(1.),tinte,.92)*1.10; if(vF<.5) c*=exp(-uAbs*.30);
  if(uTipo==1&&vF>.5) c=mix(c,vec3(1.,.9,.7)*.75,smoothstep(.4,.6,F.g/max(F.r,.05))*.6*dentro);
  float bor=smoothstep(.55,1.,r); vec2 lz=normalize(vec2(-.45,.8)); c*=1.-.62*bor*(.45+.55*smoothstep(-.4,.9,dot(normalize(n+1e-4),lz))); c+=mix(uFondoC,vec3(1.),.4)*.55*smoothstep(.55,.95,r)*smoothstep(.2,1.,dot(normalize(n+1e-4),-lz));
  float s=smoothstep(.20,.09,length(n-lz*.52)); c+=s*1.1; o=vec4(pow(clamp(c,0.,1.),vec3(1./2.2)),al*.96);
}`;

// ---- Burbujas ----
export const BURB_VS = `#version 300 es
precision highp float; layout(location=0) in vec2 aQ; layout(location=1) in vec4 aG; uniform vec4 uG2C; uniform vec2 uG2Co; uniform float uMin; out vec2 vQ; out float vA;
void main(){ float r=max(aG.z,uMin); vA=min(1.,aG.z/uMin); vQ=aQ*1.1; vec2 g=aG.xy+vQ*r; vec2 c=vec2(dot(uG2C.xy,g),dot(uG2C.zw,g))+uG2Co; gl_Position=vec4(c*2.-1.,0,1); }`;
export const BURB_FS = COMUN + `
in vec2 vQ; in float vA; out vec4 o;
void main(){ float r=length(vQ),px=fwidth(r); float al=1.-smoothstep(1.-px,1.+px*.2,r); if(al<=0.) discard; float aro=smoothstep(.45,.98,r); vec2 lz=normalize(vec2(-.4,.85)); float s=smoothstep(.36,.12,length(vQ-lz*.45)); float ab=smoothstep(.1,.9,dot(vQ,-lz)); vec3 luz=mix(uFondoC,vec3(1.),.45); vec3 c=mix(luz*.95,uBorde*.45*exp(-uAbs*.5),aro*(1.-ab)); c+=s+ab*aro*luz*.8; o=vec4(pow(clamp(c,0.,1.),vec3(1./2.2)),al*vA*clamp(.16+.72*aro+s,0.,1.)); }`;

// ---- Pasar de un vaso a otro: el anterior sale empujado ----
export const PASE_FS = `#version 300 es
precision highp float; in vec2 vC; uniform sampler2D uT0; uniform float uX; out vec4 o; void main(){ float x=vC.x+uX; if(x<0.||x>1.) discard; o=vec4(texture(uT0,vec2(x,vC.y)).rgb*(1.-.35*abs(uX)),1.); }`;
