// Los sombreadores. La sala se pinta una vez, en una textura redonda; el horno, la caña y el vidrio, en cada cuadro.
export const PANTALLA = `#version 300 es
out vec2 uv;void main(){uv=vec2(gl_VertexID&1,gl_VertexID>>1)*2.;gl_Position=vec4(uv*2.-1.,0,1);}`;

const COMUN = `#version 300 es
precision highp float;precision highp int;
#define S(a,b,x) smoothstep(a,b,x)
float az(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float ru(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(az(i),az(i+vec2(1,0)),f.x),mix(az(i+vec2(0,1)),az(i+1.),f.x),f.y);}
float fb(vec2 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*ru(p);p=p*2.03+17.1;a*=.5;}return s;}
vec3 brasa(float T){float k=clamp((T-545.)/600.,0.,1.25);return vec3(1.,.04+.135*k*k,.003+.022*k*k*k*k)*pow(k,2.4)*2.9;}
`;

// ---------- la sala: un taller al anochecer, vista desde la punta de la caña ----------
export const SALA = COMUN + `in vec2 uv;out vec4 o;
// Perfiles de las piezas del alféizar: radio según la altura (0 a 1)
float pieza(int j,float y){if(y<0.||y>1.)return -1.;
 if(j==0)return y<.55?.34*sqrt(max(0.,1.-pow((y-.27)/.29,2.))):.055+.05*S(.9,1.,y);
 if(j==1)return .17+.05*sin(y*5.+.6)+.07*S(.8,1.,y);
 if(j==2)return y<.42?.4*sqrt(max(0.,1.-pow((y-.2)/.23,2.))):.05+.13*S(.75,1.,y);
 if(j==3)return .1+.2*y*y+.12*S(.12,.0,y);
 return y<.7?.23:mix(.23,.07,S(.7,.82,y));}
vec3 cielo(vec2 p){float y=p.y;vec3 c=mix(vec3(1.1,.42,.17),vec3(.2,.29,.56),S(-.5,.75,y));c=mix(c,vec3(.045,.09,.26),S(.5,2.4,y));
 c*=.8+.45*fb(p*vec2(.7,2.4)+3.);float m=-.16+.2*fb(vec2(p.x*1.4,2.));c=mix(vec3(.035,.045,.085),c,S(-.02,.03,y-m));
 vec2 g=floor(p*9.),f=fract(p*9.)-.5;if(y<m-.03&&az(g)>.75)c+=vec3(1.6,.8,.25)*S(.2,.05,length(f));return c;}
void main(){float a=(uv.x-.5)*6.28318,b=(uv.y-.5)*3.14159;vec3 d=vec3(cos(a)*cos(b),sin(b),sin(a)*cos(b));
 vec3 A=vec3(-4.6,-1.55,-4.2),B=vec3(6.,3.,4.6),q=mix(A,B,step(0.,d))/d;float t=min(q.x,min(q.y,q.z));vec3 p=d*t,n=t==q.x?vec3(-sign(d.x),0,0):t==q.y?vec3(0,-sign(d.y),0):vec3(0,0,-sign(d.z));
 vec3 al,c=vec3(0);
 if(n.y>.5){vec2 z=p.xz*vec2(1.,3.);al=vec3(.2,.12,.07)*(.45+.8*fb(vec2(z.x*1.3,floor(z.y)*7.+z.y*.3)))*S(.0,.06,abs(fract(z.y)-.5)*-1.+.5);}
 else if(n.y<-.5){al=vec3(.06,.045,.04)*(1.-.6*S(.36,.3,abs(fract(p.x*.7)-.5)));}
 else{vec2 w=n.x!=0.?p.zy:p.xy;vec2 r=w*vec2(3.2,8.);r.x+=.5*mod(floor(r.y),2.);vec2 f=abs(fract(r)-.5);float j=S(.5,.44,f.x)*S(.5,.4,f.y);al=mix(vec3(.13,.11,.1),vec3(.24,.11,.075)*(.55+.9*az(floor(r))),j)*(.5+fb(w*3.));}
 vec3 L=vec3(1.1,.0,.4)-p;float D=length(L);L/=D;c=al*vec3(3.,1.35,.5)*max(dot(n,L),0.)*.75/(1.+D*D*.55);
 vec3 L2=vec3(1.7,1.,-3.7)-p;float D2=length(L2);c+=al*vec3(.3,.42,.75)*max(dot(n,L2/D2),0.)*1.9/(1.+D2*D2*.4);c+=al*vec3(.03,.035,.06);
 // la ventana del fondo, con piezas acabadas en el alféizar
 if(n.z>.5){vec2 w=p.xy,m=w-vec2(1.35,.95);vec2 h=vec2(1.5,1.3);float en=S(.0,.02,h.x-abs(m.x))*S(.0,.02,h.y-abs(m.y));
  vec3 v=cielo(w);vec2 g=abs(fract((m/h*.5+.5)*vec2(4.,3.))-.5);float barra=S(.485,.46,g.x)*S(.482,.455,g.y);v*=mix(.03,1.,barra);
  for(int j=0;j<6;j++){float x0=.12+float(j)*.5,H=.52+.34*az(vec2(j,3.)),y=(w.y+.35)/H,r=pieza(j%5,y)*.62;float x=w.x-x0;
   if(r>0.&&abs(x)<r){float e=abs(x)/r;vec3 ti=j==0?vec3(.08,.35,1.):j==1?vec3(1.,.42,.06):j==2?vec3(.15,.8,.42):j==3?vec3(.95,.12,.16):j==4?vec3(.55,.75,.8):vec3(.62,.2,.9);
    v=cielo(vec2(x0-x*3.,.3+y*1.6))*pow(ti,vec3(.6+1.6*e*e*e))*(1.-.55*S(.8,1.,e))+ti*.12+vec3(.9,.8,.7)*S(.12,.0,abs(x/r+.55))*.5;}}
  c=mix(c,v*1.15,en);if(abs(m.x)<h.x+.15&&abs(w.y+.4)<.05)c=vec3(.16,.09,.055)*(1.+.8*fb(w*vec2(3.,30.)));}
 // detrás de la cámara: dos ventanales, que son los que se reflejan en el vidrio
 if(n.z<-.5){for(int j=0;j<2;j++){vec2 m=p.xy-vec2(j==0?-2.2:.7,1.15),h=vec2(.85,1.35);float e=S(0.,.03,h.x-abs(m.x))*S(0.,.03,h.y-abs(m.y));vec2 g=abs(fract((m/h*.5+.5)*vec2(2.,3.))-.5);e*=S(.485,.46,g.x)*S(.485,.465,g.y);c=mix(c,mix(vec3(1.5,1.35,1.3),vec3(.9,1.35,2.3),S(-1.,1.,m.y))*1.5,e);}}
 // bombillas
 for(int j=0;j<5;j++){vec3 l=j==0?vec3(-.4,1.35,-2.9):j==1?vec3(.55,1.75,-3.4):j==2?vec3(-2.6,1.4,-1.8):j==3?vec3(-1.5,2.,2.6):vec3(2.4,2.2,1.6);float k=acos(clamp(dot(normalize(l),d),-1.,1.))*length(l);c+=vec3(16.,8.,2.6)*S(.075,.05,k)+vec3(.5,.22,.07)*exp(-k*k*14.);}
 o=vec4(min(c,vec3(20)),1);}`;

// ---------- ladrillo del horno: color y altura ----------
export const LADRILLO = COMUN + `in vec2 uv;out vec4 o;
void main(){vec2 r=uv*vec2(4.,10.);r.x+=.5*mod(floor(r.y),2.);vec2 i=mod(floor(r),vec2(4.,10.)),f=abs(fract(r)-.5);float n=fb(uv*22.),j=S(.5,.46,f.x+n*.025)*S(.5,.4,f.y+n*.05);
 vec3 c=mix(vec3(.2,.17,.15),mix(vec3(.4,.2,.13),vec3(.5,.36,.25),az(i+3.))*(.55+.7*az(i)),j)*(.55+.8*fb(uv*40.+7.));o=vec4(c,j*(.7+.3*n));}`;

// ---------- las cuatro caras del vidrio, a texturas ----------
export const CARA_V = `#version 300 es
layout(location=0)in vec3 p;layout(location=1)in vec2 q;layout(location=2)in vec3 n;layout(location=3)in float g;
uniform mat3 uVista,uRot;uniform vec3 uOjo;uniform vec4 uLente,uSitio;uniform float uZ;out vec3 N;out float Z;out vec3 D;
void main(){vec3 v=(uRot*p*uSitio.w+uSitio.xyz-uOjo)*uVista;N=uRot*n*uVista;Z=-v.z-uZ;D=vec3(q.x/1300.,q.y,g);gl_Position=vec4(v.x*uLente.x+uLente.z*v.z*-1.,v.y*uLente.y+uLente.w*v.z*-1.,(-v.z-uZ)*.18*-v.z,-v.z);}`;
export const CARA_F = `#version 300 es
precision highp float;in vec3 N;in float Z;in vec3 D;uniform vec4 uHilos;uniform float uId;layout(location=0)out vec4 a;layout(location=1)out vec4 b;
void main(){vec3 n=normalize(N);float s=.5+.5*cos(D.z*6.28318*uHilos.x+D.y*uHilos.y),h=smoothstep(uHilos.z,uHilos.z+.3,s);a=vec4(n.xy,Z,1);b=vec4(D.x,h,uId/15.,1);}`;

// ---------- el vidrio, igual en el taller y en la estantería. Lo que cambia es lo que hay alrededor: fondo() ----------
const CABEZA = COMUN + `in vec2 uv;out vec4 o;
uniform sampler2D uSala,uLad,A0,B0,A1,B1,A2,B2,A3,B3;
uniform mat3 uVista;uniform vec3 uOjo,uLuzP,uLuzC,uTin[12];uniform vec4 uLente;uniform float uZ,uP,uTh,uT,uTubo,uFuego,uHay;uniform float uBase[12];vec3 uTinte;float gBase;
const float XH=1.6,RB=.64,PI=3.14159;
vec3 sala(vec3 d,float l){return textureLod(uSala,vec2(atan(d.z,d.x)/6.28318+.5,asin(clamp(d.y,-1.,1.))/PI+.5),l).rgb;}
`;
const TALLER = `uniform vec4 uPin,uPal;uniform vec3 uPinN,uPalN;
float palo(vec3 o,vec3 d,vec3 a,vec3 b,float r,out vec3 q){vec3 ba=b-a,oa=o-a;float bb=dot(ba,ba),bd=dot(ba,d),bo=dot(ba,oa),A=bb-bd*bd,B=bb*dot(d,oa)-bo*bd,C=bb*dot(oa,oa)-bo*bo-r*r*bb,h=B*B-A*C;q=a;if(h<0.)return 1e3;float t=(-B-sqrt(h))/A,y=bo+t*bd;if(t>.001&&y>0.&&y<bb){q=a+ba*y/bb;return t;}vec3 oc=y<=0.?oa:o-b;q=y<=0.?a:b;B=dot(d,oc);C=dot(oc,oc)-r*r;h=B*B-C;if(h>0.){t=-B-sqrt(h);if(t>.001)return t;}return 1e3;}
vec3 fuego(vec3 p,vec3 d){ // el hueco del horno: una bóveda al rojo blanco
 vec3 c=vec3(XH+.75,.0,0.),m=p-c;float b=dot(m,d),k=b*b-dot(m,m)+1.05;vec3 q=m+d*(-b+sqrt(max(k,0.)));vec2 w=vec2(atan(q.z,q.y)*1.6,q.x*1.7);
 float l=texture(uLad,w*.35).a,f=fb(vec2(w.x*1.5,q.x*2.-uT*1.3)+fb(w*2.-uT*.5)),h=S(-.95,.5,q.x);
 return mix(vec3(.4,.035,.002),vec3(2.3,.56,.07),clamp(h*.62+1.25*f-.5,0.,1.25))*(.5+.6*l)*(.6+.8*f)*uFuego*(q.y<-.45?.85:1.);}
vec3 obra(vec3 p,vec3 n,vec3 d){ // la fachada del horno, con la luz de la boca, la de la ventana y la del vidrio
 vec2 w=abs(n.x)>.5?p.zy:abs(n.y)>.5?p.xz:p.xy;w=w*.62+.13;vec4 l=texture(uLad,w);vec2 e=vec2(1./512.,0);vec2 g=vec2(texture(uLad,w+e).a-l.a,texture(uLad,w+e.yx).a-l.a)*.9;
 vec3 t=abs(n.x)>.5?vec3(0,0,1):vec3(1,0,0),b=abs(n.y)>.5?vec3(0,0,1):vec3(0,1,0);n=normalize(n-t*g.x-b*g.y);
 vec3 c=l.rgb*(vec3(.035,.045,.085)+vec3(.24,.33,.6)*max(dot(n,normalize(vec3(-.5,.6,.9))),0.)*.5+vec3(.12,.05,.015)*max(dot(n,normalize(vec3(-.6,-.8,.1))),0.)*uFuego);
 vec3 L=uLuzP-p;float D=dot(L,L);c+=l.rgb*uLuzC*max(dot(n,L/sqrt(D)),0.)*.5/(.12+D);
 return c;}
vec3 fondo(vec3 o,vec3 d,float l,out float t){t=1e3;vec3 c=vec3(-1);
 // la caña
 float a=d.y*d.y+d.z*d.z,b=o.y*d.y+o.z*d.z,k=b*b-a*(o.y*o.y+o.z*o.z-uTubo*uTubo);
 if(k>0.&&a>1e-5){float s=(-b-sqrt(k))/a;vec3 p=o+d*s;if(s>.001&&p.x<uP){t=s;vec3 n=vec3(0,p.yz/uTubo),r=reflect(d,n);float x=p.x-uP,g=atan(p.z,p.y)-uTh;
   float m=fb(vec2(g*2.2+10.,x*3.)),y=fb(vec2(g*14.,x*1.5+4.)),f=.55+.45*pow(1.-abs(dot(n,d)),4.),ca=S(-.55,-.02,x);
   vec3 ac=mix(vec3(.42,.4,.39),vec3(.2,.13,.1),S(.42,.62,m))*(.6+.6*y);float an=S(.012,.008,abs(fract(x*2.5+.5)-.5)*.4)*step(x,-.25);
   c=ac*(sala(r,3.5)*1.3*f+vec3(.03,.035,.05)+sala(n,6.)*.5)*(1.-.75*an);
   float pu=S(.12,.06,abs(sin(g*1.5)))*S(.02,.0,abs(fract(x*5.)-.5)-.2)*step(x,-.3);c*=1.-.65*pu;
   vec3 L=uLuzP-p;float D=dot(L,L);c+=ac*uLuzC*(max(dot(n,L/sqrt(D)),0.)+.12)*.4/(.06+D);c+=ac*vec3(1.6,.6,.15)*uFuego*max(dot(n,normalize(vec3(.6,0,0)-vec3(0,p.yz))),0.)*.6;
   c+=brasa(545.+330.*ca*ca*S(.0,1.2,uLuzC.r));}}
 // los rodillos donde se apoya
 for(int j=0;j<2;j++){vec3 q=o-vec3(-.42,-.135,j==0?-.095:.095);float B=dot(q,d),K=B*B-dot(q,q)+.0064;if(K>0.){float s=-B-sqrt(K);if(s>.001&&s<t){t=s;vec3 n=(q+d*s)/.08,r=reflect(d,n);c=vec3(.3,.29,.3)*sala(r,2.)*1.4+vec3(.012);vec3 L=uLuzP-(o+d*s);float D=dot(L,L);c+=uLuzC*.06*max(dot(n,L/sqrt(D)),0.)/(.1+D);}}}
 {vec2 q=o.xz-vec2(-.42,0.),e=d.xz;float A=dot(e,e),B=dot(q,e),K=B*B-A*(dot(q,q)-.0016);if(K>0.){float s=(-B-sqrt(K))/A;vec3 p=o+d*s;if(s>.001&&s<t&&p.y<-.17){t=s;vec3 n=vec3((q+e*s)/.04,0.).xzy;c=vec3(.16)*sala(reflect(d,n),3.);vec3 L=uLuzP-p;float D=dot(L,L);c+=uLuzC*.05*max(dot(n,L/sqrt(D)),0.)/(.1+D);}}}
 // la pinza: dos hojas de acero, una por encima y otra por debajo; la paleta, una tabla con mango
 if(uPin.w>0.)for(int j=0;j<2;j++){vec3 a=uPin.xyz+uPinN*(j==0?1.:-1.)*uPin.w,m=uPin.xyz+vec3(-.1,-1.05,2.3);vec3 q;float s=palo(o,d,a+normalize(a-m)*.1,m,.024,q);if(s<t){t=s;vec3 n=normalize(o+d*s-q),r=reflect(d,n);c=vec3(.7,.7,.74)*sala(r,2.)*2.2+vec3(.05,.052,.06)+vec3(.5,.18,.05)*max(n.x,0.);vec3 L=uLuzP-(o+d*s);float D=dot(L,L);c+=uLuzC*.16*(max(dot(n,L/sqrt(D)),0.)+.1)/(.05+D);}}
 if(uPal.w>0.){vec3 m=uPal.xyz+uPalN*.05,q;float s=palo(o,d,m+vec3(0,-.1,.1),m+vec3(.25,-1.9,1.9),.035,q),b=dot(d,uPalN);vec3 n=normalize(o+d*s-q);
  for(int j=0;j<2;j++){float k=dot(uPal.xyz+uPalN*(j==0?0.:.06)-o,uPalN)/b;vec3 p=o+d*k-uPal.xyz;if(k>.001&&k<s&&length(p-uPalN*dot(p,uPalN))<.3){s=k;n=uPalN*(j==0?-1.:1.);}}
  {vec3 w=o-uPal.xyz,e=d-uPalN*b,g=w-uPalN*dot(w,uPalN);float A=dot(e,e),B=dot(g,e),K=B*B-A*(dot(g,g)-.09);if(K>0.){float k=(-B-sqrt(K))/A,h=dot(w+d*k,uPalN);if(k>.001&&k<s&&h>0.&&h<.06){s=k;n=(g+e*k)/.3;}}}
  if(s<t){t=s;vec3 p=o+d*s,z=p-uPal.xyz;float v=fb(vec2(dot(z,vec3(1,0,1))*22.,z.y*3.));vec3 al=mix(vec3(.24,.13,.06),vec3(.42,.26,.13),v)*(1.-.7*S(.22,.0,length(z)));vec3 L=uLuzP-p;float D=dot(L,L);c=al*(vec3(.1,.12,.2)+vec3(.5,.24,.08)*max(n.x,0.)+uLuzC*(max(dot(n,L/sqrt(D)),0.)+.15)*.7/(.08+D));}}
 // el horno
 vec3 A=(vec3(XH,-1.7,-1.55)-o)/d,B=(vec3(4.6,1.35,1.25)-o)/d,mi=min(A,B),ma=max(A,B);float s=max(mi.x,max(mi.y,mi.z)),u=min(ma.x,min(ma.y,ma.z));
 if(s<u&&u>0.){if(s<0.){if(t>100.)c=fuego(o,d);}
  else if(s<t){vec3 p=o+d*s,n=s==mi.x?vec3(-1,0,0):s==mi.y?vec3(0,-sign(d.y),0):vec3(0,0,-sign(d.z));float r=length(p.yz);
   if(n.x<-.5&&r<RB){ // por la boca: el canto del muro y, detrás, el fuego
    float aa=dot(d.yz,d.yz),bb=dot(p.yz,d.yz),q=(-bb+sqrt(max(bb*bb-aa*(r*r-RB*RB),0.)))/max(aa,1e-6);vec3 z=p+d*q;bool canto=z.x<XH+.2;float s2=canto?s+q:s+(.2/d.x)+.9;
    if(s2<t){t=s2;float h=S(XH,XH+.2,z.x);if(canto){c=mix(vec3(.35,.05,.005),vec3(1.5,.33,.04),h)*(.65+.5*texture(uLad,vec2(atan(z.z,z.y)*.8,z.x)).a)*uFuego;}else c=fuego(p,d);}}
   else{t=s;c=obra(p,n,d);if(n.x<-.5){float q=r-RB,ar=S(.17,.16,q);float g=atan(p.z,p.y)*3.5;vec3 pi=vec3(.3,.22,.17)*(.7+.5*fb(p.yz*12.))*S(.0,.05,abs(fract(g)-.5));
     c=mix(c,pi*(c/(texture(uLad,p.zy*.62+.13).rgb+.02)),ar);c+=vec3(1.3,.26,.03)*exp(-q*11.)*uFuego*(.7+.5*fb(p.yz*9.));}}}}
 if(t>100.)c=sala(d,l);return c;}
vec3 fondo(vec3 o,vec3 d,float l){float t;return fondo(o,d,l,t);}
float tuboDe(vec3 o,vec3 d){float a=dot(d.yz,d.yz),b=dot(o.yz,d.yz),k=b*b-a*(dot(o.yz,o.yz)-uTubo*uTubo);if(k<0.||a<1e-5)return 9.;float s=(-b-sqrt(k))/a;return s>.0&&o.x+d.x*s<uP?s:9.;}
vec3 claro(vec3 p){return vec3(.05,.06,.09)+vec3(.35,.16,.06)*S(1.8,.2,length(p-vec3(XH,0,0)));}
`;
// ---------- la estantería: baldas de madera delante de una ventana, con el sol detrás ----------
const ESTANTE = `uniform vec4 uEst,uPie[12];uniform sampler2D uPerf;uniform vec3 uSol;uniform float uAlza;
float barra(vec2 p){vec2 g=abs(fract(p/vec2(uEst.z*1.5,uEst.w*2.)+vec2(.5,.27))-.5)*vec2(uEst.z*1.5,uEst.w*2.);return S(.03,.05,min(g.x,g.y));}
vec3 cielo(vec3 d){float z=max(-d.z,.06);d=normalize(d+vec3(0,uAlza*z,0));z=max(-d.z,.06);float y=d.y/z,x=d.x/z,al=S(.1,.32,uSol.y/-uSol.z),k=max(dot(d,uSol),0.);
 vec3 c=mix(mix(vec3(.95,.34,.12),vec3(.86,.55,.33),al),mix(vec3(.13,.16,.36),vec3(.13,.27,.56),al),S(-.1,.36,y));
 c*=.85+.35*fb(vec2(x*1.6,y*6.)+4.);c+=mix(vec3(1.,.42,.12),vec3(1.,.75,.42),al)*(pow(k,40.)*.3+pow(k,700.)*.6);c+=vec3(15,9.5,4.6)*S(.9991,.9996,k);
 float m=-.12+.15*fb(vec2(x*2.6,1.)),n=-.21+.1*fb(vec2(x*6.+9.,2.));vec3 le=mix(vec3(.3,.15,.16),vec3(.2,.24,.3),al),ce=mix(vec3(.05,.035,.04),vec3(.045,.075,.05),al);
 c=mix(c,le*(1.+pow(k,30.)),S(.012,-.012,y-m));return mix(c,ce*(1.+.7*fb(vec2(x,y)*14.)),S(.014,-.014,y-n));}
vec3 madera(vec2 p){float v=fb(vec2(p.x*1.6,p.y*26.)+fb(p*vec2(1.,5.))*1.6);return mix(vec3(.2,.11,.055),vec3(.42,.26,.14),v);}
// Lo que llega del sol a la balda después de cruzar las piezas: su sombra es de color y con el centro encendido
vec3 sombra(vec3 p,int fila){vec3 l=vec3(1);float A=dot(uSol.xz,uSol.xz);int n=int(uEst.x);
 for(int i=0;i<n;i++){int k=fila*n+i;if(k>11||uPie[k].x<=0.)continue;vec3 q=p-vec3((float(i)-float(n-1)*.5)*uEst.z,p.y,0.);float s=-dot(q.xz,uSol.xz)/A;if(s<0.)s=0.;float v=(uSol.y*s-uPie[k].z*.05)/uPie[k].x;if(v>1.)continue;v=max(v,.02);
  vec2 f=textureLod(uPerf,vec2(v,(float(k)+.5)/16.),0.).rg;float e=length(q.xz+uSol.xz*s)/max(f.x,.01);if(e<1.1){float g=2.*f.y/sqrt(max(1.-e*e,.05));vec3 c=exp(-uTin[k]*min(g,.5)*1.2)*(.42+1.5*exp(-e*e*9.)+.5*S(.7,.95,e));l*=mix(c,vec3(1),S(.96,1.06,e));}}
 float w=(p.z+1.5)/-uSol.z;return l*mix(.25,1.,barra(p.xy+uSol.xy*w));}
vec3 luzSol(){float al=S(.1,.32,uSol.y/-uSol.z);return mix(vec3(3.6,1.7,.7),vec3(3.6,2.9,2.),al);}
vec3 fondo(vec3 o,vec3 d,float l,out float t){t=1e3;vec3 c=vec3(0);int n=int(uEst.x),m=int(uEst.y);float X=uEst.x*uEst.z*.5+.06;vec3 iv=1./d;
 for(int j=-1;j<m;j++){float y=(uEst.y*.5-float(j)-1.)*uEst.w;vec3 A=(vec3(-X,y-.075,-.42)-o)*iv,B=(vec3(X,y,.42)-o)*iv,mi=min(A,B),ma=max(A,B);float s=max(mi.x,max(mi.y,mi.z)),u=min(ma.x,min(ma.y,ma.z));
  if(s<u&&s>.001&&s<t){t=s;vec3 p=o+d*s;if(s==mi.y&&d.y<0.){c=madera(p.xz+float(j)*3.7)*(vec3(.16,.2,.3)*S(-.6,.5,-p.z+.2)+luzSol()*(.3+uSol.y)*1.1*sombra(p,j)*(j<0?0.:1.)+vec3(.03,.025,.02));float a=0.;if(j>=0)for(int i=0;i<n;i++){int k=j*n+i;if(k<12&&uPie[k].x>0.)a+=.55*exp(-pow(length(p.xz-vec2((float(i)-float(n-1)*.5)*uEst.z,0.))/(uPie[k].y+.03),2.)*1.6);}c*=1.-min(a,.6)*.5;}
   else if(s==mi.y)c=madera(p.xz+float(j)*3.7)*vec3(.12,.1,.09);else c=madera(vec2(p.x,p.y*1.3+float(j)))*(vec3(.17,.13,.1)+vec3(.1,.07,.04)*S(-.03,.0,p.y-y));}}
 for(int j=0;j<2;j++){float x=(j==0?-1.:1.)*(X+.04);vec3 A=(vec3(x-.04,-9.,-.42)-o)*iv,B=(vec3(x+.04,uEst.y*.5*uEst.w,.42)-o)*iv,mi=min(A,B),ma=max(A,B);float s=max(mi.x,max(mi.y,mi.z)),u=min(ma.x,min(ma.y,ma.z));if(s<u&&s>.001&&s<t){t=s;vec3 p=o+d*s;c=madera(vec2(p.y,p.x+p.z))*(s==mi.x?vec3(.2,.19,.2):vec3(.15,.12,.09));}}
 // el aro de corcho de las que no tienen base plana
 {vec3 p=o+d*(-o.z/d.z);vec2 g=vec2(floor(p.x/uEst.z+uEst.x*.5),floor(uEst.y*.5-p.y/uEst.w));if(g.x>=0.&&g.x<uEst.x&&g.y>=0.&&g.y<uEst.y){int k=int(g.y)*n+int(g.x);if(k<12&&uPie[k].x>0.&&uPie[k].z>0.){float R=uPie[k].z,y=(uEst.y*.5-g.y-1.)*uEst.w;vec2 q=o.xz-vec2((g.x-(uEst.x-1.)*.5)*uEst.z,0.);float a=dot(d.xz,d.xz),b=dot(q,d.xz),K=b*b-a*(dot(q,q)-R*R),s=(-b-sqrt(max(K,0.)))/a;vec3 w=o+d*s;vec3 co=vec3(.5,.34,.2)*(.55+.6*ru(vec2(atan(w.z,w.x)*20.,w.y*60.)));
   if(K>0.&&s>.001&&s<t&&w.y>y&&w.y<y+.08){t=s;c=co*(vec3(.2,.17,.15)+.12*S(y,y+.08,w.y));}else{s=(y+.08-o.y)*iv.y;w=o+d*s;if(s>.001&&s<t&&length(q+d.xz*s)<R){t=s;c=co*vec3(.35,.3,.27);}}}}}
 if(t>100.){if(d.z>-.03)c=sala(d,max(l,1.))+vec3(.16,.17,.22);else{vec3 p=o+d*((-1.5-o.z)/d.z);c=cielo(d);float b=barra(p.xy);c=mix(vec3(.05,.04,.045),c,b);}}return c;}
vec3 fondo(vec3 o,vec3 d,float l){float t;return fondo(o,d,l,t);}
float tuboDe(vec3 o,vec3 d){return 9.;}
vec3 claro(vec3 p){return luzSol()*.085+vec3(.04,.05,.07);}
`;
const VIDRIO = `vec2 enp(vec3 v){return vec2(v.x*uLente.x/-v.z+uLente.z,v.y*uLente.y/-v.z+uLente.w)*.5+.5;}
bool cara(sampler2D A,vec2 p,out vec3 n,out float z,float s){vec4 a=textureLod(A,p,0.);if(a.w<.35)return false;a/=a.w;z=a.z+uZ;float k=dot(a.xy,a.xy);n=vec3(k>.998?a.xy*sqrt(.998/k):a.xy,0);n.z=s*sqrt(1.-min(k,.998));return true;}
vec3 datos(sampler2D B,vec2 p){vec4 b=textureLod(B,p,0.);return b.w>.2?b.xyz/b.w:vec3(0);}
float fr(float c){c=1.-clamp(c,0.,1.);return .04+.96*c*c*c*c*c;}
vec3 mundo(vec3 d){return uVista*d;}
vec3 absorbe(float l,float h){return exp(-l*uTinte*(gBase+(1.-gBase)*h*2.));}
void main(){
 vec3 v=vec3((uv*2.-1.-uLente.zw)/uLente.xy,-1.),dv=normalize(v),d=mundo(dv);float tf;vec3 c=fondo(uOjo,d,2.6,tf);
 vec3 n1;float z1;if(uHay>.5&&cara(A0,uv,n1,z1,1.)&&z1/-dv.z<tf){
  vec3 P=dv*(z1/-dv.z),D1=datos(B0,uv);int id=clamp(int(D1.z*15.+.5),0,11);uTinte=uTin[id];gBase=uBase[id];float F=fr(-dot(dv,n1));vec3 rf=reflect(dv,n1),R=fondo(uOjo+mundo(P),mundo(rf),.6)*F;
  vec3 e=refract(dv,n1,1./1.5),n2,n3,n4,q;float z2,z3,z4,l1,l2=0.,T2,h2=D1.y;vec3 br=vec3(0);bool hueco=cara(A1,uv,n2,z2,1.);vec3 s=e,O;
  if(hueco){float t=max(z2-z1,0.)/-e.z;q=P+e*t;for(int i=0;i<3;i++){float z;vec3 n;if(!cara(A1,enp(q),n,z,1.)){hueco=i>0;break;}n2=n;t=clamp(t+(z+q.z)/max(-e.z,.3)*.8,0.,1.);q=P+e*t;}l1=t;}
  T2=D1.x;
  if(hueco){
   vec3 g=refract(e,n2,1.5);br+=sala(mundo(reflect(dv,n2)),1.)*fr(-dot(dv,n2))*.8;
   if(dot(g,g)<.1){s=reflect(e,n2);O=q;l1*=2.;}
   else{float t=.2;cara(A2,enp(q),n3,z3,-1.);t=max((z3+q.z)/max(-g.z,.2),.0);vec3 w=q+g*t;bool ok=false;for(int i=0;i<3;i++){float z;vec3 n;if(!cara(A2,enp(w),n,z,-1.))break;ok=true;n3=n;t=clamp(t+(z+w.z)/max(-g.z,.3)*.8,0.,2.);w=q+g*t;}
    if(!ok)n3=-n2;br+=sala(mundo(reflect(dv,-n3)),1.)*fr(dot(dv,n3))*.6;
    vec3 f=refract(g,-n3,1./1.5);if(dot(f,f)<.1)f=g;t=.03;ok=false;O=w;n4=n3;
    for(int i=0;i<3;i++){float z;vec3 n;if(!cara(A3,enp(O),n,z,-1.))break;ok=true;n4=n;t=clamp(t+(z+O.z)/max(-f.z,.3)*.8,0.,1.);O=w+f*t;}
    l2=ok?t:.02;vec3 D4=datos(B3,enp(O));if(ok){T2=D4.x;h2=D4.y;}s=refract(f,-n4,1.5);if(dot(s,s)<.1)s=reflect(f,-n4);}
  }else{ // macizo: del primer cristal al último, que le da la vuelta a la imagen
   float t=.1;if(cara(A3,uv,n4,z4,-1.))t=max(z4-z1,0.)/-e.z;O=P+e*t;bool ok=false;for(int i=0;i<4;i++){float z;vec3 n;if(!cara(A3,enp(O),n,z,-1.))break;ok=true;n4=n;t=clamp(t+(z+O.z)/max(-e.z,.3)*.8,0.,2.);O=P+e*t;}
   if(!ok)n4=-n1;l1=t;vec3 D4=datos(B3,enp(O));if(ok&&D4.x>0.){T2=D4.x;h2=D4.y;}s=refract(e,-n4,1.5);if(dot(s,s)<.1)s=reflect(e,-n4);}
  float tu=tuboDe(uOjo+mundo(P),mundo(e));if(tu<l1+.05){l1=tu;l2=0.;O=P;s=e;br=vec3(0);}
  vec3 a1=absorbe(l1,D1.y),a2=absorbe(l2,h2);
  vec3 tr=(fondo(uOjo+mundo(O),mundo(s),1.4)+br*.5)*a1*a2;
  // el vidrio caliente luce por dentro: cuanto más grueso, más
  float Ta=D1.x*1300.,Tb=T2*1300.;vec3 lu=mix(.5,1.,S(.0,.9,n1.z))*(brasa(Ta)*(1.-exp(-l1*5.5))+brasa(Tb)*(1.-exp(-l2*5.5))*mix(vec3(1),a1,.5));
  lu+=exp(-uTinte*.16)*(1.-exp(-(l1*D1.y+l2*h2)*5.))*claro(uOjo+mundo(P));
  float ca=S(620.,1050.,Ta);tr*=mix(vec3(1),exp(-(l1+l2)*vec3(.6,2.2,4.5)),ca);
  c=tr*(1.-F)+lu*(1.-F*.6)+R+br*.25;}
 o=vec4(min(c,vec3(24)),1);}`;
export const ESCENA = CABEZA + TALLER + VIDRIO, VITRINA = CABEZA + ESTANTE + VIDRIO;

export const BAJA = `#version 300 es
precision highp float;in vec2 uv;out vec4 o;uniform sampler2D uA;uniform vec2 uPx;uniform float uPrimero;
void main(){vec3 c=vec3(0);float w=0.;for(int i=0;i<4;i++){vec2 d=vec2(i&1,i>>1)*2.-1.;vec3 s=texture(uA,uv+d*uPx).rgb;float k=uPrimero>.5?1./(1.+max(s.r,max(s.g,s.b))):1.;c+=s*k;w+=k;}c/=w;if(uPrimero>.5)c*=smoothstep(.5,2.2,max(c.r,max(c.g,c.b)));o=vec4(c,1);}`;
export const SUBE = `#version 300 es
precision highp float;in vec2 uv;out vec4 o;uniform sampler2D uA;uniform vec2 uPx;
void main(){vec3 c=texture(uA,uv).rgb*4.;for(int i=0;i<4;i++){vec2 d=vec2(i&1,i>>1)*2.-1.;c+=texture(uA,uv+d*uPx).rgb*2.;vec2 e=i<2?vec2(i*2-1,0):vec2(0,i*2-5);c+=texture(uA,uv+e*uPx*1.6).rgb;}o=vec4(c/16.*.86,1);}`;
export const REVELA = `#version 300 es
precision highp float;in vec2 uv;out vec4 o;uniform sampler2D uA,uB;uniform vec2 uBoca;uniform float uT,uAsp,uVelo;
vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
void main(){vec2 p=uv,b=(p-uBoca)*vec2(uAsp,1.);float k=exp(-dot(b-vec2(-.05,.12),b-vec2(-.05,.12))*9.);p+=k*.0016*vec2(sin(p.y*70.-uT*7.)+sin(p.y*41.-uT*4.+p.x*30.),0.);
 vec3 c=texture(uA,p).rgb+texture(uB,uv).rgb*.2;c=aces(c*.95*uVelo);vec2 v=uv-.5;c*=1.-dot(v,v)*.55;c=pow(c,vec3(1./2.2));float l=dot(c,vec3(.3,.59,.11));o=vec4(c+(fract(sin(dot(uv*917.+uT,vec2(12.9898,78.233)))*43758.5)-.5)*.018,l);}`;
export const FXAA = `#version 300 es
precision highp float;in vec2 uv;out vec4 o;uniform sampler2D uA;uniform vec2 uPx;
void main(){vec4 m=texture(uA,uv);float a=texture(uA,uv+vec2(-1,-1)*uPx).a,b=texture(uA,uv+vec2(1,-1)*uPx).a,c=texture(uA,uv+vec2(-1,1)*uPx).a,d=texture(uA,uv+uPx).a,mi=min(m.a,min(min(a,b),min(c,d))),ma=max(m.a,max(max(a,b),max(c,d)));
 if(ma-mi<.06){o=vec4(m.rgb,1);return;}vec2 g=vec2(-((a+b)-(c+d)),(a+c)-(b+d));float r=max((a+b+c+d)*.03,.008);g=clamp(g/(min(abs(g.x),abs(g.y))+r),-8.,8.)*uPx;
 vec3 A=.5*(texture(uA,uv-g/6.).rgb+texture(uA,uv+g/6.).rgb),B=A*.5+.25*(texture(uA,uv-g*.5).rgb+texture(uA,uv+g*.5).rgb);float l=dot(B,vec3(.3,.59,.11));o=vec4(l<mi||l>ma?A:B,1);}`;
// ---------- cascos ----------
export const CASCO_V = `#version 300 es
layout(location=0)in vec4 a;layout(location=1)in vec4 b;uniform mat3 uVista;uniform vec3 uOjo;uniform vec4 uLente;out float T;out float B;
void main(){int i=gl_VertexID%3;float s=b.x,g=b.y;vec2 q=vec2(cos(g+float(i)*2.1),sin(g+float(i)*2.1))*s*(i==0?1.4:.8);float c=cos(b.z),d=sin(b.z);vec3 p=a.xyz+vec3(q.x,q.y*c,q.y*d),v=(p-uOjo)*uVista;T=a.w;B=pow(abs(sin(b.z*1.7+g)),8.);gl_Position=vec4(v.x*uLente.x-uLente.z*v.z,v.y*uLente.y-uLente.w*v.z,0,-v.z);}`;
export const CASCO_F = COMUN + `in float T;in float B;out vec4 o;void main(){o=vec4(brasa(T)*1.5+vec3(.5,.6,.8)*(.08+B*1.2),.6);}`;
