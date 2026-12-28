// Los programas de la tarjeta gráfica. El borrón y el cuadrado son los de Trago.
export { PLENO, BORRON } from '../../trago/js/sombras.js';
const CAB = `#version 300 es
precision highp float; precision highp int; precision highp sampler2D;
float h1(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float ruido(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y); }
float fbm(vec2 p){ return .5*ruido(p)+.27*ruido(p*2.03+7.)+.15*ruido(p*4.1+3.)+.08*ruido(p*8.3+1.); }
`;
// Del blanco al azul casi negro, por baños
export const TONOS = [[0, .957, .961, .929], [.10, .79, .875, .90], [.24, .52, .72, .83], [.42, .235, .49, .72], [.60, .125, .30, .575], [.78, .082, .175, .42], [1, .055, .095, .255]];
const RAMPA = `vec3 tono(float a){ vec3 c=vec3(${TONOS[0].slice(1).join(',')}); ${TONOS.slice(1).map((t, i) => `c=mix(c,vec3(${t.slice(1).join(',')}),clamp((a-${TONOS[i][0].toFixed(3)})/${(t[0] - TONOS[i][0]).toFixed(3)},0.,1.));`).join(' ')} return c; }
`;

// ---- El paquete, visto de frente: trozos de tela, sombras de una capa sobre otra y cantos ----
export const PAQ_VS = `#version 300 es
precision highp float; layout(location=0) in vec4 aP; layout(location=1) in vec3 aQ; uniform vec4 uReg; out vec2 vT,vP; out vec3 vQ;
void main(){ vT=aP.zw; vQ=aQ; vP=aP.xy; gl_Position=vec4((aP.xy-uReg.xy)/uReg.z*2.-1.,0,1); }`;
export const PAQ_FS = CAB + RAMPA + `
in vec2 vT,vP; in vec3 vQ; out vec4 o; uniform sampler2D uTinte; uniform float uMojado,uSombra,uSeco;
void main(){
  if(vQ.x>.5){ float a=vQ.z*vQ.z*(vQ.y<.0?uSombra:1.); o=vec4(vec3(max(vQ.y,0.))*a,a); return; }
  vec4 t=texture(uTinte,vT); float v=t.g*uSeco; vec3 c=tono(t.r);
  c*=mix(vec3(1.),vec3(.70,.78,.24),smoothstep(0.,.75,v)); c=mix(c,vec3(.42,.47,.13),smoothstep(.45,1.,v)*.35);             // el verde de la tina, antes de que le dé el aire
  vec2 e=vec2(1.4/512.,0); float gx=texture(uTinte,vT+e.xy).b-texture(uTinte,vT-e.xy).b, gy=texture(uTinte,vT+e.yx).b-texture(uTinte,vT-e.yx).b; c*=1.+(gx*.7-gy*.7)*.26;   // marcas de los dobleces
  vec2 h=vT*230.; float px=fwidth(h.x)+fwidth(h.y), tr=(sin(h.x*6.283)*step(.0,sin(h.y*3.1416))+sin(h.y*6.283)*step(sin(h.y*3.1416),.0))*.5; c*=1.+tr*.055*smoothstep(1.1,.3,px)+(ruido(vT*vec2(230.,9.))+ruido(vT*vec2(9.,230.))-1.)*.05;
  float ar=fbm(vT*3.2+4.), ar2=fbm(vT*3.2+4.+vec2(.05,-.05)); c*=1.+(ar-ar2)*1.5; c*=mix(1.,.80,uMojado); c*=vQ.y; o=vec4(c,1.);
}`;

// ---- El paquete puesto en su sitio, con lo que aprietan los atados ----
export const SITIO_VS = `#version 300 es
precision highp float; layout(location=0) in vec2 aP; uniform vec4 uReg,uVista; uniform vec2 uRes,uCentro; uniform float uAng,uMargen; out vec2 vP;
void main(){ vP=uReg.xy+uReg.z*.5+aP*(uReg.z*.5+uMargen); vec2 d=(vP-uCentro)*uVista.z; float s=sin(uAng),c=cos(uAng); vec2 q=uVista.xy+vec2(d.x*c-d.y*s,d.x*s+d.y*c); gl_Position=vec4(q/uRes*2.-1.,0,1); }`;
export const SITIO_FS = CAB + `
in vec2 vP; out vec4 o; uniform sampler2D uPaq; uniform vec4 uReg,uAt[12],uAtB[12]; uniform int uNum; uniform float uPx;
void encima(inout vec4 c,vec3 k,float a){ c=vec4(k*a+c.rgb*(1.-a),a+c.a*(1.-a)); }
void main(){
  vec2 p=vP; float luz=1.;
  for(int i=0;i<uNum;i++){ vec4 A=uAt[i],B=uAtB[i]; vec2 r=vP-A.xy; if(B.x<.5){ float s=dot(r,vec2(-A.w,A.z)),t=dot(r,A.zw),e=exp(-pow(s/.042,2.))*B.w; p+=A.zw*t*.5*e; float k=clamp(t*(1.+.5*e)/B.y,-1.,1.); luz*=1.-e*(.10+.50*k*k); float f=ruido(vec2(t*(1.+.5*e)*75.+B.z,s*7.)); luz*=1.+exp(-abs(s)/.05)*B.w*(f-.5)*.75; }
    else if(B.x>1.5){ float d=length(r),R=B.y,e=B.w; p-=r*.20*e*exp(-pow(d/R,2.)); vec2 n=r/max(d,1e-4); if(d<R*1.12){ float q=d/(R*1.12); luz*=mix(1.,.62+.62*dot(normalize(vec3(n*q,sqrt(max(0.,1.-q*q))+.25)),normalize(vec3(-.5,.65,.8))),e); } else { float an=atan(r.y,r.x),f=ruido(vec2(an*5.+20.,B.z))*.6+.4*ruido(vec2(an*11.+50.,B.z+3.)); luz*=1.+e*exp(-(d-R*1.12)/(R*1.1))*(f-.55)*1.1; } } }
  vec2 u=(p-uReg.xy)/uReg.z; vec4 c=texture(uPaq,clamp(u,0.,1.)); if(u.x<0.||u.y<0.||u.x>1.||u.y>1.) c=vec4(0); c.rgb*=luz;
  for(int i=0;i<uNum;i++){ vec4 A=uAt[i],B=uAtB[i]; vec2 r=vP-A.xy; float op=smoothstep(0.,.35,B.w), sal=(1.-B.w);
    if(B.x<.5){ float s=dot(r,vec2(-A.w,A.z)),t=dot(r,A.zw),L=B.y/1.5+.006+sal*.05; s-=sal*.0; float w=.0125, q=max(abs(s)-w,abs(t)-L); float a=1.-smoothstep(-uPx,uPx,q); float hi=s/w*1.5+.35*sin(t*60.+B.z), v=fract(hi*.5+.5)*2.-1.; vec3 k=mix(vec3(.55,.13,.10),vec3(.93,.38,.27),sqrt(max(0.,1.-v*v))); k*=1.-.45*pow(abs(t/L),4.); encima(c,vec3(.03,.04,.10),(1.-smoothstep(0.,.012,q))*.35*op); encima(c,k,a*op); }
    else if(B.x<1.5){ r+=A.zw*sal*.22; float h=dot(r,A.zw),w=dot(r,vec2(-A.w,A.z)),x=abs(w); vec2 b=abs(vec2(h+.030,w))-vec2(.128,.0215); float q=length(max(b,0.))+min(max(b.x,b.y),0.)-.004; encima(c,vec3(.03,.04,.10),(1.-smoothstep(0.,.016,q))*.30*op);
      float a=1.-smoothstep(-uPx,uPx,q); float ve=ruido(vec2(h*22.,w*260.+B.z))*.6+.4*ruido(vec2(h*60.,w*500.)); vec3 k=mix(vec3(.66,.47,.27),vec3(.91,.76,.52),ve); k*=1.+.20*smoothstep(.022,-.022,w)-.12; k*=1.-.75*(1.-smoothstep(.0008,.0032,abs(w-.001)))*step(h,.03)*.0; k*=1.-.35*exp(-pow((h-.062)/.004,2.))-.3*exp(-pow((h+.105)/.0035,2.));
      encima(c,k,a*op); float m=max(abs(h+.028)-.013,x-.0275); float am=1.-smoothstep(-uPx,uPx,m); float es=sin((h+.028)*900.); encima(c,mix(vec3(.30,.32,.36),vec3(.93,.95,.97),.5+.5*es)*(1.-.5*pow(x/.0275,3.)),am*op); }
    else { float d=length(r),R=B.y*1.17,q=abs(d-R)-.0055; float an=atan(r.y,r.x); encima(c,vec3(.03,.04,.10),(1.-smoothstep(0.,.010,q))*.30*op); vec3 k=mix(vec3(.50,.11,.09),vec3(.93,.38,.27),.5+.5*sin((d-R)*700.+an*3.)); k*=.8+.35*dot(r/max(d,1e-4),vec2(-.6,.75)); encima(c,k,(1.-smoothstep(-uPx,uPx,q))*op); }
  }
  o=c;
}`;

// ---- Las partículas del agua, en su propia ventana (x 0…1, y 0…uAlto) ----
export const P_VS = `#version 300 es
precision highp float; layout(location=0) in vec3 aP; uniform float uAlto,uTam; out float vK;
void main(){ vK=aP.z; gl_Position=vec4(aP.x*2.-1.,aP.y/uAlto*2.-1.,0,1); gl_PointSize=uTam*(aP.z>1.?.8*sqrt(aP.z):1.); }`;
export const P_FS = `#version 300 es
precision highp float; in float vK; uniform float uPeso; out vec4 o;
void main(){ vec2 d=gl_PointCoord*2.-1.; float r=1.-dot(d,d); if(r<=0.) discard; o=vec4(r*r*uPeso*(vK>1.?7.:1.)); }`;

// ---- Todo junto ----
export const ESCENA_FS = CAB + `
in vec2 vC; out vec4 o; uniform sampler2D uCampo,uEsc; uniform vec2 uRes; uniform vec4 uTina; uniform vec3 uCuerda; uniform float uT,uAlto,uFlor,uLuz,uPx;
vec4 paq(vec2 p){ vec4 c=texture(uEsc,p/uRes); if(uCuerda.z>0.&&p.y>uCuerda.y){ float x=p.x-uCuerda.x, w=1.7, a=(1.-smoothstep(w-uPx,w+uPx,abs(x)))*uCuerda.z*(1.-c.a); float t=fract((p.y-uCuerda.y)*.13+x*.22); c+=vec4(mix(vec3(.55,.47,.33),vec3(.95,.90,.76),smoothstep(0.,.5,t)*smoothstep(1.,.6,t))*a,a); } return c; }
float campo(vec2 g){ g.x=clamp(g.x,.015,.985); g.y=max(g.y,.012); return texture(uCampo,vec2(g.x,g.y/uAlto)).r; }
vec3 suelo(vec2 p){ vec2 q=p/min(uRes.x,uRes.y); vec3 c=mix(vec3(.800,.812,.420),vec3(.742,.762,.352),fbm(q*1.7+3.)); float v=length((p/uRes-vec2(.42,.62))*vec2(.9,1.)); c*=1.03-.26*v*v; c*=1.+.022*(ruido(p*vec2(.02,.9))-.5)+.02*(h1(p)-.5); return c; }
void main(){
  vec2 p=vC*uRes; vec3 col=suelo(p); vec2 g=(p-uTina.xy)/uTina.z; float asp=uTina.w, px=uPx/uTina.z;
  // la sombra de la tina y la luz verde que deja pasar
  { vec2 s=(g-vec2(.60,-.055))/vec2(.72,.085); float d=length(s); col*=1.-.42*(1.-smoothstep(.45,1.,d)); col+=vec3(.12,.13,.0)*(1.-smoothstep(.0,.55,length((g-vec2(.78,-.065))/vec2(.42,.05)))); }
  float X=g.x*2.-1., hz=sqrt(max(0.,1.-X*X)), banda=.036*hz; vec2 q0=vec2(abs(g.x-.5)-.40,.10-g.y); float hueco=(q0.x>0.&&q0.y>0.)?length(q0)-.10:max(q0.x-.10,q0.y-.10); vec2 q1=vec2(abs(g.x-.5)-.40,.10-g.y-.0); float fuera=(q1.x>0.&&q1.y>0.)?length(q1)-.128:max(q1.x-.128,q1.y-.128); if(g.y<.10) fuera=max(max(abs(g.x-.5)-.528,-.055-g.y),0.)>0.?1.:min(fuera,(length(max(vec2(abs(g.x-.5)-.47,-g.y+.003),0.))-.058));
  float labio=asp+.0; bool alto=g.y>labio+banda; float dentro=alto?0.:1.-smoothstep(-px,px,hueco), vidrio=(1.-smoothstep(-px,px,fuera))*(alto?0.:1.);
  vec4 P=paq(p);
  if(vidrio>0.){                                                                                  // cristal vacío
    vec3 v=col*mix(vec3(.93,.96,.93),vec3(.70,.78,.66),pow(abs(X),6.)*dentro); v+=.05*smoothstep(labio-.0,labio-.3,g.y); col=mix(col,v,vidrio); }
  if(dentro<.99||g.y>labio-.02) { }
  float fF=campo(g+vec2(0,banda)), fB=campo(g-vec2(0,banda)), fM=campo(g); float gr=max(length(vec2(campo(g+vec2(.012,banda))-campo(g+vec2(-.012,banda)),campo(g+vec2(0,banda+.012))-campo(g+vec2(0,banda-.012))))/.024,5.);
  float en=dentro*step(g.x,1.)*step(0.,g.x); float aF=smoothstep(-px,px,(fF-.5)/gr)*en, aB=smoothstep(-px,px,(fB-.5)/gr)*en, aM=smoothstep(-px,px,(fM-.5)/gr)*en;
  float gota=smoothstep(.42,.52,campo(g))*step(.0,g.x)*step(g.x,1.)*step(labio,g.y);
  float tira=clamp(aB-aF,0.,1.);
  // la flor: la espuma azul cobriza que hace el añil al aire
  float n1=fbm(vec2(g.x*7.+sin(uT*.07)*.6,(g.y-uT*.0)*24.)), n2=ruido(vec2(g.x*48.+uT*.15,g.y*150.)); vec3 flor=mix(vec3(.10,.17,.40),vec3(.23,.27,.43),smoothstep(.40,.75,n1)); flor=mix(flor,vec3(.40,.44,.13),smoothstep(.55,.35,n1)*.75); flor+=vec3(.55,.58,.62)*smoothstep(.70,1.,n2)*smoothstep(.45,.70,n1)*.45; flor*=.85+.4*hz;
  float mar=smoothstep(.35,.6,campo(g-vec2(0,banda+.055))); flor=mix(vec3(.66,.69,.24),flor,mar); col=mix(col,flor,tira);
  vec4 Q=P; float cubre=clamp(max(aM,aF),0.,1.)*en;
  if(cubre>.001){                                                                                 // el líquido, por delante del paño
    vec2 dF=vec2(campo(g+vec2(.012,0))-campo(g-vec2(.012,0)),0.); vec2 re=vec2(ruido(g*vec2(9.,14.)+uT*.5)-.5,ruido(g*vec2(11.,9.)-uT*.4)-.5)*.010-dF*.01; Q=paq(p+re*uTina.z);
    float hondo=clamp((asp*.66-g.y)/(asp*.66),0.,1.); vec3 liq=mix(vec3(.640,.655,.150),vec3(.300,.350,.060),pow(hondo,.8)); liq*=.80+.32*hz; liq+=.10*vec3(.9,.95,.3)*pow(fbm(vec2(g.x*5.+g.y*1.5,uT*.05+2.)),2.)*(1.-hondo)*2.; liq*=1.+.10*(fbm(g*5.+vec2(uT*.06,-uT*.09))-.5);
    float turbio=.40+.14*hondo; vec3 tela=Q.rgb*vec3(.86,.92,.48); vec3 c=liq*(1.-Q.a*(1.-turbio))+tela*(1.-turbio);
    float cau=pow(clamp(1.-abs(fbm(vec2(g.x*7.+uT*.13,g.y*4.-uT*.22))-.47)*6.,0.,1.),3.); c+=vec3(.16,.17,.05)*cau*(1.-hondo)*(.4+.6*Q.a);
    float bajoF=(fF-.5)/gr; c+=vec3(.50,.52,.30)*exp(-pow(bajoF/.0045,2.))*.55*aF; c*=1.-.22*exp(-pow((bajoF-.015)/.010,2.))*aF; c*=1.-.40*pow(abs(X),7.); c+=vec3(.16,.18,.06)*exp(-pow((abs(X)-.93)/.035,2.));
    float a=aF; col=mix(col,c,a); vec3 enFlor=mix(flor,Q.rgb,Q.a*.28); col=mix(col,enFlor,clamp(aM-aF,0.,1.)); }
  // lo que asoma del paño va por delante de la superficie del fondo
  col=mix(col,P.rgb+col*(1.-P.a),1.-cubre);
  if(gota>0.&&aF<.5){ vec3 k=mix(vec3(.45,.49,.10),vec3(.86,.88,.52),smoothstep(1.6,.5,campo(g))); col=mix(col,k,gota*.9); }
  if(vidrio>0.){                                                                                  // cristal de delante: cantos, base y brillos
    float pared=vidrio*(1.-dentro), k=clamp(hueco/.028,0.,1.); vec3 v=mix(suelo(p)*vec3(.80,.87,.80),vec3(.52,.56,.16),smoothstep(.45,.6,campo(vec2(clamp(g.x,.03,.97),g.y)))*.7); v*=.82+.5*exp(-pow((k-.35)/.2,2.)); v+=.35*exp(-pow((k-.95)/.08,2.)); if(g.y<.06){ float yb=clamp((-g.y)/.055,0.,1.); v=mix(v,mix(vec3(.40,.45,.09),vec3(.80,.84,.46),yb),.75*smoothstep(.06,.0,g.y)); v+=.28*exp(-pow((yb-.9)/.10,2.)); }
    col=mix(col,v,pared*.92);
    float br=smoothstep(.055,.062,g.x)*smoothstep(.115,.105,g.x)+.45*smoothstep(.128,.132,g.x)*smoothstep(.143,.139,g.x)+.55*smoothstep(.925,.932,g.x)*smoothstep(.952,.946,g.x); br*=smoothstep(.07,.16,g.y)*smoothstep(labio-.05,labio-.10,g.y); col+=br*.20; }
  { float cx=(g.x-.5)/.528; if(abs(cx)<1.){ float e=.040*sqrt(1.-cx*cx); float r1=abs(g.y-labio-e),r2=abs(g.y-labio+e); float w=.0052; col=mix(col,vec3(.93,.95,.82),(exp(-pow(r2/w,2.))*.80+exp(-pow(r1/(w*.8),2.))*.45*(1.-P.a))*(.65+.35*exp(-pow((cx+.45)/.3,2.)))); col*=1.-.20*exp(-pow((g.y-labio+e+.011)/.006,2.)); } }
  o=vec4(clamp(col,0.,1.)+(h1(gl_FragCoord.xy)-.5)/200.,1.);
}`;
