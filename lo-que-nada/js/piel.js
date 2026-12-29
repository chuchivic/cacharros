// Cómo se dibuja el animal: la postura en el sombreador de vértices y la piel en el de fragmentos.
import { CAB } from './gl.js';
import { COMUN, AIRE, CAPA, JUNTA } from './sombras.js';
import { L, K, RAIZ, LALETA } from './animal.js';
const f = x => x.toFixed(4), v3 = a => `vec3(${a.map(f)})`;
const VERT = CAB + `layout(location=0)in vec3 p;layout(location=1)in vec3 n;layout(location=2)in vec2 t;layout(location=3)in float m;uniform vec4 uP[${K}],uU[${K}],uLa[${K}],uAl[2];uniform float uCola;uniform mat4 uVP;invariant gl_Position;out vec3 P,N,Q;out vec2 T;flat out float M;
void main(){vec3 q=p,k=n;Q=p;
 if(m>.5&&m<2.5){bool d=m<1.5;vec4 A=d?uAl[0]:uAl[1];float l=d?1.:-1.,a=p.x,fi=A.x+A.y*a/${f(LALETA)},se=sin(A.z),ce=cos(A.z);
  vec3 D0=vec3(se*cos(A.x),sin(A.x),l*ce*cos(A.x)),N0=vec3(-se*sin(A.x),cos(A.x),-l*ce*sin(A.x)),D=vec3(se*cos(fi),sin(fi),l*ce*cos(fi)),N1=vec3(-se*sin(fi),cos(fi),-l*ce*sin(fi)),C=vec3(ce,0,-l*se);float tw=A.w*(.3+.7*a/${f(LALETA)}),ct=cos(tw),st=sin(tw);vec3 C1=C*ct+N1*st,N2=N1*ct-C*st;float x=p.z*l;
  q=${v3(RAIZ)}*vec3(1,1,l)+D0*a+N0*(.5*A.y*a*a/${f(LALETA)})+C1*x+N2*p.y;k=D*n.x+N2*n.y+C1*n.z*l;Q=vec3(a+40.,p.y,x);}
 if(m>2.5&&m<3.5){float z=abs(q.z);float c=uCola*z*z*.09;q.y+=c;k=normalize(k-vec3(0,0,sign(q.z)*uCola*z*.18*k.y));}
 float s=clamp(q.x/${f(L / (K - 1))},0.,${f(K - 1.001)});int i=int(s);float h=s-float(i);vec3 U=normalize(mix(uU[i].xyz,uU[i+1].xyz,h)),R=normalize(mix(uLa[i].xyz,uLa[i+1].xyz,h)),A=normalize(cross(R,U)); // A mira hacia la cola
 vec3 w=mix(uP[i].xyz,uP[i+1].xyz,h)+U*q.y+R*q.z;if(q.x>${f(L)})w+=normalize(uP[${K - 1}].xyz-uP[${K - 2}].xyz)*(q.x-${f(L)});
 P=w;vec3 at=normalize(uP[i+1].xyz-uP[i].xyz);N=normalize(at*k.x+U*k.y+R*k.z);T=t;M=m;gl_Position=uVP*vec4(w,1);}`;
export const HONDO = [VERT, CAB + `void main(){}`];
export const PIEL = [VERT, COMUN + AIRE + CAPA + JUNTA + `in vec3 P,N,Q;in vec2 T;flat in float M;out vec4 o;precision highp sampler3D;uniform sampler3D uR;uniform sampler2D uPi;uniform sampler2DShadow uSo,uSA;uniform mat4 uLuz,uLuzA;uniform vec2 uRes;uniform float uT,uMoja;uniform vec3 uMira;uniform int uTomas;
float mapa(sampler2DShadow m,mat4 l,vec3 p,float b,float e){vec4 q=l*vec4(p,1);vec3 s=q.xyz*.5+.5;if(any(lessThan(s,vec3(.001)))||any(greaterThan(s,vec3(.999))))return 1.;float r=0.;float N=float(uTomas),g=6.28*fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));for(int i=0;i<uTomas;i++){float a=float(i)*2.4+g;r+=texture(m,vec3(s.xy+e*sqrt((float(i)+.5)/N)*vec2(cos(a),sin(a)),s.z-b));}return r/N;}
void main(){vec2 u=gl_FragCoord.xy/uRes;float z=texelFetch(uZb,ivec2(gl_FragCoord.xy),0).r;
 vec3 n=normalize(N),V=normalize(uCam-P);float pie=length(fwidth(Q))+.02,s=Q.x/${f(L)},la=min(T.y,1.-T.y);bool cu=M<.5,al=M>.5&&M<2.5,co=M>2.5&&M<3.5,ojo=M>3.5;
 vec3 r1=textureLod(uR,Q/47.,0.).rgb,r2=texture(uR,Q/14.3).rgb,r3=texture(uR,Q/3.7).rgb,r4=texture(uR,Q/1.1).rgb;
 vec2 tu=cu?T:al?vec2(.36+Q.x*.0068,.62+Q.z*.012):vec2(.55+Q.z*.006,.6+fract(Q.x*.01)*.3);vec4 pi=texture(uPi,tu);
 // relieve, en metros
 float a=(pi.r-.5)*.62+(r2.g-.5)*.32+(r3.g-.5)*.13+(r4.g-.5)*.05,plie=0.,mp=0.;
 if(cu){float lim=mix(.262,.20,smoothstep(.20,.31,s))*smoothstep(.60,.40,s+(la-.1)*.4)+.0*s;mp=smoothstep(lim+.008,lim-.004,la)*smoothstep(.004,.03,s);float g=abs(fract(la*37.+.5+(r1.g-.5)*.35)-.5)*2.;float ve=smoothstep(.95,.42,pie);plie=mix(.22,smoothstep(.58,1.,g),ve)*mp;a-=plie*.8*ve;a+=(1.-g*g)*mp*.2*ve;}
 if(co||al){a+=(r2.r-.5)*.12;}
 {vec3 dx=dFdx(P),dy=dFdy(P);float da=dFdx(a),db=dFdy(a);vec3 x=cross(dy,n),y=cross(n,dx);float d=dot(dx,x);vec3 gr=sign(d)*(da*x+db*y);vec3 nn=normalize(abs(d)*n+n*1e-7-gr*smoothstep(2.2,.25,pie));n=normalize(mix(n,nn,.9));}
 if(dot(n,V)<0.)n=normalize(n-V*dot(n,V)*1.02);
 // color
 float ru=(r1.g-.5)*.9+(r2.g-.5)*.55+(r3.g-.5)*.28;vec3 osc=mix(vec3(.030,.035,.042),vec3(.060,.063,.064),sat(.5+ru*1.6)),cl=vec3(.34,.335,.315)*(.62+.7*r3.g)*(.75+.5*r2.r);osc=mix(osc,vec3(.066,.060,.043),smoothstep(.55,.75,r1.b)*.45);float bl=0.;
 if(cu){float b=la+ru*.30;bl=smoothstep(.135,.045,b)*smoothstep(.74,.40,s+ru*.45);bl=max(bl,smoothstep(.10,.02,b)*.4*smoothstep(.95,.8,s));}
 if(al){float ab=smoothstep(.10,-.10,dot(normalize(N),normalize(N))*0.+(T.y<.5?1.:-1.)*1.);bl=T.y<.5?smoothstep(.12,.36,r1.g*.5+r2.g*.5-.18)*.55:.9-.75*smoothstep(.56,.68,r1.r+.35*(r2.g-.5));bl=max(bl,smoothstep(.10,.0,min(T.y,1.-T.y))*.55*r2.g*1.6);}
 if(co){bl=T.y>.5?smoothstep(.40,.52,r1.g*.6+r2.r*.4)*.8:.06;}
 bl=sat(bl);vec3 c=mix(osc,cl,bl);c=mix(c,c*vec3(.42,.36,.36),plie*.8);c=mix(c,mix(c*1.8+.03,vec3(.40,.40,.38),.55),pi.g*(cu?.75:.6)*(1.-bl*.7));c*=.82+.36*pi.r;float pe=pi.b;c=mix(c,vec3(.44,.42,.35)*(.45+.9*r4.g),pe*.92);
 float ao=sat(1.-plie*.55)*sat(.55+pi.r*.9);float vidrio=0.;if(ojo){n=normalize(N);vec2 e=T;float ar=1.-uMira.z,arr=mix(-.22,.46-.50*e.x*e.x+.10*e.x,ar)+.02*(r4.g-.5),aba=mix(-.26,-.44+.46*e.x*e.x,ar);
  // iris, pupila tumbada como la de las ballenas, y los párpados por encima
  vec2 h=e-uMira.xy*.55;float ri=length(h),an=atan(h.y,h.x);float fib=vn(vec2(an*9.,ri*5.))*.6+vn(vec2(an*23.+4.,ri*3.))*.4;vec3 ir=mix(vec3(.105,.050,.018),vec3(.30,.175,.065),fib*smoothstep(.52,.26,ri))*(1.-.75*smoothstep(.40,.53,ri));
  float pu=smoothstep(1.08,.92,length(h*vec2(1./.30,1./.175))+.10*smoothstep(0.,.3,h.y)*exp(-h.x*h.x*40.));c=mix(ir,vec3(.045,.040,.040),smoothstep(.50,.56,ri));c=mix(c,vec3(.0015),pu);
  float la=max(smoothstep(arr-.02,arr+.02,e.y),smoothstep(aba+.02,aba-.02,e.y));vidrio=1.-la;ao=mix(.9,1.,la)*(1.-.62*vidrio*smoothstep(arr-.34,arr,e.y));
  float pl=.5+.5*sin((e.y-arr)*46.+e.x*e.x*5.+r3.g*3.);c=mix(c,osc*(.75+.55*pl)*(.8+.5*r3.g),la);c=mix(c,vec3(.085,.055,.048),la*exp(-abs(e.y-(e.y>.0?arr:aba))*30.)*.7);n=normalize(n+la*vec3(0,(pl-.5)*.35,0));ao*=mix(1.,smoothstep(1.02,.72,length(e))*.6+.4,la);}
 else if(cu){float q=length((vec2(s,Q.y/165.)-vec2(.212,-.0175))/.0106);float ce=smoothstep(2.6,1.05,q);float pl=.5+.5*sin(q*15.+r3.g*4.+r2.g*5.);c=mix(c,osc*(.45+.55*pl),ce*.8);ao*=1.-.5*ce*smoothstep(1.7,1.,q);}
 // luz
 float so=mapa(uSo,uLuz,P+n*.7,.0004,.0007)*mapa(uSA,uLuzA,P+normalize(N)*.7,.0035,.0045);float nl=dot(n,uSol),te=llega(tapaSol(P.xz)-P.y);vec4 cp=capa(P.xz);float hd=max(0.,cp.x-P.y)*smoothstep(0.,14.,cp.y);
 float ab=.5-.5*n.y;vec3 nieb=(uAmb*.62+uCSol*(.03+.16*max(uSol.y,0.)))*smoothstep(0.,14.,cp.y);vec3 hem=mix(uAmb*.92,nieb+uAmb*.12,ab*ab*(3.-2.*ab))*(.35+.65*exp(-hd*.028));
 vec3 lz=c*(hem*ao+uCSol*.318*so*te*(max(0.,nl)*.94+.06*sat(nl+.35)));
 // brillo: piel húmeda, desigual, nunca un espejo
 float ro=vidrio>.5?.10:mix(.62,.34,uMoja*sat(.35+r2.g*.9))+pe*.3+bl*.05;ro=clamp(ro+(r3.r-.5)*.22,.12,.95);float a2=ro*ro*ro*ro;vec3 H=normalize(V+uSol);float nh=sat(dot(n,H)),nv=sat(dot(n,V))+.02,l0=max(nl,0.),d=nh*nh*(a2-1.)+1.,kk=ro*ro*.5,g=1./((nv*(1.-kk)+kk)*(l0*(1.-kk)+kk)*4.),fr=.028+.972*pow(1.-sat(dot(V,H)),5.);
 vec3 es=uCSol*min(12.,a2/(3.1416*d*d)*g*fr)*l0*so*te*ao;vec3 rr=reflect(-V,n);float fv=(.028+.55*pow(sat(1.-nv),5.))*(1.-ro*.62)*(ojo?.25+.35*vidrio:1.);vec3 am=rr.y>0.?mix(cielo(normalize(vec3(rr.x,max(rr.y,.03)+ro*.25,rr.z))),uAmb,ro*.7):nieb;es+=min(am,uAmb*4.+uCSol*.05)*fv*ao*(.4+.6*exp(-hd*.03));
 if(ojo){vec3 rf=normalize(reflect(-V,normalize(N+(r3-.5)*.02)));float v=smoothstep(.10,.42,rf.y)*smoothstep(.80,.45,abs(dot(rf,normalize(cross(uSol,vec3(0,1,0))))-.25));es+=vidrio*(uAmb*.16*v+(uAmb*1.6+uCSol*.10)*smoothstep(.985,.992,dot(rf,normalize(vec3(uSol.x*-.25,.62,.72)))));}   // el valle, reflejado en lo mojado
 vec3 x=lz+es;float D=distance(P,uCam);vec3 qd=queda(D);x=x*qd+bruma(-V)*(1.-qd);if(any(isnan(x)))x=uAmb*.03;vec4 ni=nieblaEn(u,z);o=vec4(x*ni.a+ni.rgb,1);}`];
