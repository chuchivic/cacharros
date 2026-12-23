// Todos los sombreadores. Trabajan con el fotograma sin espejar; el espejo se aplica al proyectar.
const CAB = `#version 300 es
precision highp float; precision highp int; precision highp sampler2D; precision highp sampler2DShadow;
`;
const RUIDO = `float h12(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
vec3 lin(vec3 c){ return c*c*(c*.305306011+.682171111)+c*.012522878; } vec3 srgb(vec3 c){ c=max(c,0.); return max(1.055*pow(c,vec3(.416666667))-.055,0.); } float lum(vec3 c){ return dot(c,vec3(.2126,.7152,.0722)); }
`;
export const LLENO = CAB + `out vec2 uv; void main(){ vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2); uv=p; gl_Position=vec4(p*2.-1.,0,1); }`;

// ---- silueta de la mano de verdad: cápsulas. r: lo que se borra; g: lo que no puede entrar en el fondo; b: banda donde aún puede quedar piel
export const CAPS_V = CAB + `layout(location=0) in vec4 A; layout(location=1) in vec4 B; uniform float asp; out vec2 p; flat out vec4 a,b;      // A: x,y,radio,avance  B: x,y,radio,banda extra (en alturas)
void main(){ vec2 d=B.xy-A.xy; float l=length(d); vec2 t=l>1e-5?d/l:vec2(1,0), n=vec2(-t.y,t.x); float R=max(A.z,B.z)*1.9+.012; vec2 c=vec2(gl_VertexID&1,gl_VertexID>>1); p=mix(A.xy-t*R,B.xy+t*R,c.x)+n*(c.y*2.-1.)*R; a=A; b=B; gl_Position=vec4(p.x*2./asp,p.y*2.,0,1); }`;
export const CAPS_F = CAB + `in vec2 p; flat in vec4 a,b; out vec4 o; uniform float blando; void main(){ vec2 d=b.xy-a.xy; float h=clamp(dot(p-a.xy,d)/max(dot(d,d),1e-8),0.,1.), r=mix(a.z,b.z,h), q=length(p-a.xy-d*h)/r; float v=a.w; if(v<=0.) discard; if(b.w>1.5&&b.w<2.5){ o=vec4(0,1.-smoothstep(1.2,1.45,q),0,0); return; } if(b.w>2.5){ float L=length(d), t=dot(p-a.xy,d)/max(L,1e-5); if(t>0.){ q=abs(dot(p-a.xy,vec2(-d.y,d.x)))/max(L,1e-5)/r; v*=1.-smoothstep(L-.05*r,L+.05*r,t); } } o=vec4((1.-smoothstep(1.-blando,1.+blando,q))*v, 1.-smoothstep(1.45,1.78,q), (1.-smoothstep(1.35,1.68,q))*v, 1.-smoothstep(.72,.9,q)); }`;

// ---- fondo aprendido. a = cuánto se sabe de ese punto
export const FONDO_F = CAB + RUIDO + `in vec2 uv; out vec4 o; uniform sampler2D fondo,cuadro,masc; uniform mat3 mueve; uniform vec2 res; uniform vec3 piel; uniform float olvida,ritmo; uniform bool quieto; vec2 cro(vec3 c){ float s=c.r+c.g+c.b+.05; return c.rg/s; }
vec4 cr(sampler2D t,vec2 u){ vec2 p=u*res-.5,f=fract(p); p=floor(p)+.5; vec2 w0=f*(-.5+f*(1.-.5*f)),w1=1.+f*f*(-2.5+1.5*f),w2=f*(.5+f*(2.-1.5*f)),w3=f*f*(-.5+.5*f),w12=w1+w2; vec2 a=(p-1.)/res,b=(p+w2/w12)/res,c=(p+2.)/res; vec4 s=texture(t,vec2(b.x,a.y))*w12.x*w0.y+texture(t,vec2(a.x,b.y))*w0.x*w12.y+texture(t,b)*w12.x*w12.y+texture(t,vec2(c.x,b.y))*w3.x*w12.y+texture(t,vec2(b.x,c.y))*w12.x*w3.y; float w=w12.x*w0.y+w0.x*w12.y+w12.x*w12.y+w3.x*w12.y+w12.x*w3.y; return s/w; }
void main(){ vec2 u=quieto?uv:(mueve*vec3(uv,1.)).xy; bool den=all(greaterThan(u,vec2(.001)))&&all(lessThan(u,vec2(.999))); vec4 f=den?(quieto?texelFetch(fondo,ivec2(gl_FragCoord.xy),0):vec4(cr(fondo,u).rgb,texture(fondo,u).a)):vec4(0); f.a*=olvida; vec4 m=texture(masc,uv); float libre=1.-smoothstep(.02,.35,m.g); vec3 c=texture(cuadro,uv).rgb;
 // si en pleno centro de la mano lo aprendido es piel y es igual que lo que se ve, lo que se aprendió era la mano: fuera, con sus alrededores
 if(m.g>.05&&f.a>.02){ float y=0.; for(int i=0;i<17;i++){ float an=float(i)*2.39996, ra=i==0?0.:(.006+.0022*float(i)); vec2 q=uv+vec2(cos(an),sin(an))*ra*vec2(res.y/res.x,1.); vec4 g=texture(fondo,q); vec3 w=textureLod(cuadro,q,1.).rgb; y=max(y,texture(masc,q).a*g.a*(1.-smoothstep(.06,.12,distance(w,g.rgb)))*(1.-smoothstep(.03,.06,distance(cro(g.rgb),cro(piel))))); } f.a*=1.-.35*smoothstep(.15,.5,y); } float k=f.a<.06?1.:ritmo; o=libre>.5?vec4(mix(f.rgb,c,k),min(1.,f.a+max(.34*ritmo,.02)+(f.a<.06?.3:0.))):f; }`;
// ---- relleno: pirámide que se encoge ignorando la mano y se vuelve a abrir. Dos cosas a la vez: el color de alrededor y cuánto ha cambiado la luz respecto al fondo aprendido
export const BASE_F = CAB + `in vec2 uv; layout(location=0) out vec4 o; layout(location=1) out vec4 d; uniform sampler2D fondo,cuadro,masc; void main(){ float w=1.-smoothstep(.02,.3,textureLod(masc,uv,0.).g); vec3 c=textureLod(cuadro,uv,2.).rgb; vec4 f=texture(fondo,uv); o=vec4(c*w,w); float k=w*smoothstep(.2,.6,f.a); vec3 e=clamp(c-f.rgb,-.25,.25); k*=1.-smoothstep(.1,.24,length(e)); d=vec4(e*k,k); }`;
export const BAJA_F = CAB + `in vec2 uv; layout(location=0) out vec4 o; layout(location=1) out vec4 d; uniform sampler2D a,b; uniform vec2 px; vec4 j(sampler2D t){ vec4 s=vec4(0); for(int y=0;y<4;y++) for(int x=0;x<4;x++){ vec2 q=vec2(x,y)-1.5; float w=(abs(q.x)<1.?.375:.125)*(abs(q.y)<1.?.375:.125); s+=textureLod(t,uv+q*px,0.)*w; } return s; } void main(){ vec4 s=j(a); float w=min(1.,s.a*2.2); o=s.a>1e-5?s/s.a*w:vec4(0); s=j(b); w=min(1.,s.a*2.2); d=s.a>1e-5?s/s.a*w:vec4(0); }`;
export const SUBE_F = CAB + `in vec2 uv; layout(location=0) out vec4 o; layout(location=1) out vec4 d; uniform sampler2D a,b,A,B; uniform vec2 PX; vec4 g(sampler2D t){ vec4 s=textureLod(t,uv,0.)*.25; for(int i=0;i<4;i++){ vec2 e=vec2(i<2?-1:1,(i&1)==0?-1:1); s+=textureLod(t,uv+e*PX*.75,0.)*.1875; } return s; } void main(){ vec4 f=textureLod(a,uv,0.); o=f+(1.-f.a)*g(A); f=textureLod(b,uv,0.); d=f+(1.-f.a)*g(B); }`;
// ---- recorte fino: a la silueta se le suma lo que en su borde sigue pareciendo mano
export const RECORTE_F = CAB + `in vec2 uv; out vec4 o; uniform sampler2D fondo,cuadro,masc,cambio,color; uniform vec3 piel; uniform vec2 px; uniform float fia; float roja(vec3 c){ return (c.r-.5*(c.g+c.b))/(c.r+c.g+c.b+.12); } vec2 cro(vec3 c){ float s=c.r+c.g+c.b+.05; return c.rg/s; }
void main(){ vec4 m=texture(masc,uv); if(m.b<.01){ o=vec4(m.r); return; } vec4 f=texture(fondo,uv); vec3 ca=texture(cambio,uv).rgb, l=texture(color,uv).rgb; float s=smoothstep(.3,.8,f.a), k=0.; for(int i=0;i<5;i++){ vec2 q=uv+(i==0?vec2(0):vec2(i<3?1:-1,(i&1)==0?1:-1))*px*1.3; vec3 c=textureLod(cuadro,q,1.).rgb; float dif=smoothstep(.06,.14,length(c-texture(fondo,q).rgb-ca));
  // sin fondo aprendido: ¿es del color de tu piel, o más rojizo que lo que hay alrededor? La piel lo es en todos los tonos, y más en la sombra
  float pl=max(fia*(1.-smoothstep(.02,.055,distance(cro(c),cro(piel)))), smoothstep(.08,.18,distance(c,l))*smoothstep(.015,.05,roja(c)-roja(l))); k=max(k,mix(pl,dif,s)); } o=vec4(max(m.r,smoothstep(0.,.6,m.b)*k)); }`;
// ---- lo que se refleja: el vídeo doblado en una bola, con la luz principal y un suelo oscuro. Centro = hacia quien mira
export const ENT_F = CAB + RUIDO + `in vec2 uv; out vec4 o; uniform sampler2D cuadro; uniform vec3 luz,cluz; uniform float exp0,ventana,cupula; void main(){ vec2 q=uv*2.-1.; float r2=min(dot(q,q),.999); vec3 d=vec3(q*2.*sqrt(1.-r2),1.-2.*r2); vec2 u=.5+vec2(-d.x,d.y)*(d.z>0.?.42:.42)*(1.1-.25*abs(d.z)); vec3 c=lin(textureLod(cuadro,clamp(u,.02,.98),4.5).rgb), c2=lin(textureLod(cuadro,clamp(u,.05,.95),6.5).rgb); c=mix(c2,c,d.z>0.?.75:.85); float l=lum(c); c*=.55+1.9*l*l/(l*l+.12); c*=mix(.34,1.12,smoothstep(-.75,.55,d.y)); 
 vec3 L=normalize(luz),X=normalize(cross(vec3(0,1,.01),L)),Y=cross(L,X); vec2 w=vec2(dot(d,X),dot(d,Y)); float z=dot(d,L), v=smoothstep(.36,.27,abs(w.x))*smoothstep(.46,.36,abs(w.y))*step(0.,z)*(1.-.75*smoothstep(.022,.012,abs(w.x)))*(1.-.75*smoothstep(.022,.012,abs(w.y+.04))); c+=cluz*v*ventana; vec3 B=normalize(vec3(-L.x*1.2,.15,.35)); c+=cluz*.10*ventana*smoothstep(.75,.97,dot(d,B)); 
 // sin cámara no hay habitación que reflejar: una cúpula de estudio, con dos paneles a los lados
 c+=cupula*(vec3(.26,.28,.30)*smoothstep(-.7,.9,d.y)+vec3(.9,.88,.84)*smoothstep(.5,.62,d.x)*smoothstep(.35,.0,abs(d.z-.45))*smoothstep(.8,.3,abs(d.y))+vec3(.5,.42,.34)*smoothstep(.62,.78,-d.x)*smoothstep(.5,.1,abs(d.z-.2))); o=vec4(c*exp0,1); }`;

// ---- la mano
const PIEZA = `uniform highp sampler2D mats; uniform int fila; void mat(int p,int f,out vec4 a,out vec4 b,out vec4 c){ a=texelFetch(mats,ivec2(p*4,f),0); b=texelFetch(mats,ivec2(p*4+1,f),0); c=texelFetch(mats,ivec2(p*4+2,f),0); }
`;
export const SOMBRA_V = CAB + PIEZA + `layout(location=0) in vec3 P; layout(location=3) in vec3 D; uniform mat4 LVP; uniform bool suelta; void main(){ vec3 q=P; if(!suelta){ vec4 a,b,c; mat(int(D.x+.5),fila,a,b,c); vec4 v=vec4(P,1); q=vec3(dot(a,v),dot(b,v),dot(c,v)); } gl_Position=D.y>9.5?vec4(9,9,9,1):LVP*vec4(q,1); }`;
export const SOMBRA_F = CAB + `void main(){}`;
export const MANO_V = CAB + PIEZA + `layout(location=0) in vec3 P; layout(location=1) in vec3 N; layout(location=2) in vec2 T; layout(location=3) in vec3 D; layout(location=4) in vec3 Q;
uniform mat4 VP,VPa; uniform bool suelta; uniform vec4 cA[44]; uniform vec4 cB[44]; uniform int nc; out vec3 vP,vN,vL,vLN; out vec2 vT; flat out int vM; flat out int vI; out float vH; out vec2 vAO; out vec4 v0,v1; flat out float vS;
void main(){ vec4 a=vec4(1,0,0,0),b=vec4(0,1,0,0),c=vec4(0,0,1,0); vec4 v=vec4(P,1); vec3 q=P,qa=Q; vI=0; float hu=-1.; if(!suelta){ int p=int(D.x+.5); mat(p,fila,a,b,c); vec4 e=texelFetch(mats,ivec2(p*4+3,fila),0); hu=e.x; vI=p; q=vec3(dot(a,v),dot(b,v),dot(c,v)); vec4 a2,b2,c2; mat(p,fila+1,a2,b2,c2); qa=vec3(dot(a2,v),dot(b2,v),dot(c2,v)); } vS=length(vec3(a.x,b.x,c.x));
 vP=q; vN=vec3(dot(a.xyz,N),dot(b.xyz,N),dot(c.xyz,N)); vN=normalize(vN); vL=P; vLN=N; vT=T; vM=int(D.y+.5); vH=D.z; v0=VP*vec4(q,1); v1=VPa*vec4(qa,1); gl_Position=v0;
 // oclusión de los demás dedos y de la palma, tratados como cápsulas
 float o=1.; for(int i=0;i<nc;i++){ if(abs(cB[i].w-hu)<.5) continue; vec3 A=cA[i].xyz,B=cB[i].xyz-A,w=q-A; float h=clamp(dot(w,B)/dot(B,B),0.,1.); vec3 e=B*h-w; float d2=dot(e,e),r=cA[i].w, l=sqrt(d2); float k=clamp(dot(vN,e/l)*.6+.4,0.,1.); o*=1.-clamp(r*r/max(d2,r*r)*k,0.,.92)*smoothstep(r*.6,r*1.1,l); } vAO=vec2(o,0); }`;
export const MANO_F = CAB + RUIDO + `in vec3 vP,vN,vL,vLN; in vec2 vT; flat in int vM; flat in int vI; in float vH; in vec2 vAO; in vec4 v0,v1; flat in float vS; layout(location=0) out vec4 o; layout(location=1) out vec4 ve;
uniform sampler2D ent,gasto; uniform sampler2DShadow som; uniform mat4 LVP; uniform vec3 luz,cluz; uniform float expo,nivel,polvo,tiempo; uniform vec4 cA[44]; uniform vec4 cB[44]; uniform int nc; uniform vec3 ambiente;
vec3 env(vec3 d,float r){ vec2 u=d.xy/sqrt(max(2.*(1.+d.z),1e-3))*.5+.5; return textureLod(ent,u,r*6.2).rgb; }
float ggx(float nh,float a){ float a2=a*a,d=nh*nh*(a2-1.)+1.; return a2/(3.14159*d*d); } float vis(float nl,float nv,float a){ float k=a*.5; return .25/((nl*(1.-k)+k)*(nv*(1.-k)+k)); }
float sombra(vec3 p,vec3 n){ vec4 q=LVP*vec4(p+n*.008,1); vec3 s=q.xyz*.5+.5; if(any(lessThan(s.xy,vec2(0)))||any(greaterThan(s.xy,vec2(1)))) return 1.; vec2 px=1./vec2(textureSize(som,0)); float t=0.,a=h12(gl_FragCoord.xy)*6.283; int n0=nivel>1.5?10:nivel>.5?6:3; for(int i=0;i<n0;i++){ float r=sqrt((float(i)+.5)/float(n0))*(nivel>.5?3.2:1.6),g=a+float(i)*2.39996; t+=texture(som,vec3(s.xy+vec2(cos(g),sin(g))*r*px,s.z-.0012)); } return t/float(n0); }
void main(){
 ve=vec4((v0.xy/v0.w-v1.xy/v1.w)*.5,0,1);
 if(vM==10){ float y=-vL.y-.70; float k=(exp(-max(y,0.)*13.)*.78+exp(-max(y,0.)*60.)*.2)*smoothstep(.12,.55,abs(dot(normalize(vN),normalize(vP)))); o=vec4(0,0,0,clamp(k,0.,.93)); return; }
 vec3 n=normalize(vN),V=normalize(-vP); vec3 ln=normalize(vLN); bool rev=dot(n,V)<0.; if(rev) n=-n; float hu=vH; bool canto=hu>1.5; if(canto) hu-=2.;
 // textura en el espacio de la pieza: rayas del cepillado, arañazos, huellas y polvo
 vec3 an=abs(ln); vec2 q=an.z>max(an.x,an.y)?vL.xy:an.x>an.y?vL.yz:vL.zx; vec2 azP=vec2(float(vI)*.371,float(vI)*.713); vec4 g1=texture(gasto,q*2.6+azP), g2=texture(gasto,q*9.+azP.yx); float cerca=clamp(1.-fwidth(q.x+q.y)*140.,0.,1.); float ray=(g2.r*.55+g1.r*.75); 
 vec3 F0; float ro; vec3 dif=vec3(0); float metal=1.; vec3 tang=vec3(0);
 if(vM==0||vM==9){ F0=vec3(.83,.60,.27); ro=.27; } else if(vM==1){ F0=vec3(.58,.575,.56); ro=.24; } else if(vM==2){ F0=vec3(.022,.045,.17)+vec3(.05,.03,.10)*pow(1.-max(dot(n,V),0.),2.); ro=.13; } else if(vM==3){ F0=vec3(.055,.052,.05); ro=.46; } else if(vM==6){ F0=vec3(.93,.62,.30); ro=.22; } else if(vM==7){ F0=vec3(.52,.50,.47); ro=.30; } else if(vM==8){ F0=vec3(.60,.595,.58); ro=.2; } else if(vM==4){ F0=vec3(.09); ro=.05; metal=0.; dif=vec3(.42,.004,.03); } else { F0=vec3(.035); ro=.62; metal=0.; dif=vec3(.060,.024,.012); }
 // dibujo propio de cada acabado
 float fino=clamp(1.-fwidth(vT.x+vT.y)*70.,0.,1.); vec3 tx=normalize(dFdx(vP)*dFdy(vT.y)-dFdy(vP)*dFdx(vT.y)+1e-7), ty=normalize(cross(n,tx));
 if(vM==8&&an.z>.8){ float s=fract((vT.x+vT.y*.55)*23.); float w=clamp(1.-fwidth((vT.x+vT.y*.55)*23.)*1.6,0.,1.); n=normalize(n+tx*(s-.5)*.34*w); ro+=.05*texture(gasto,vec2(vT.x*30.,vT.y*1.5)).b; }
 if(vM==9&&an.z>.8){ vec2 c=vT*34.; c.x+=.5*mod(floor(c.y),2.); float w=clamp(1.-fwidth(c.x+c.y)*.9,0.,1.); vec2 e=fract(c)-.5; float l=length(e); vec2 dr=l>1e-3?e/l:vec2(0); n=normalize(n+(tx*dr.x+ty*dr.y)*.20*w*smoothstep(.72,.1,l)*(.5+.5*sin(l*46.))); ro+=.07; }
 if(vM==7){ float s=sin((vT.x*3.+vT.y)*6.283); float w=clamp(1.-fwidth(vT.x*3.+vT.y)*1.5,0.,1.); n=normalize(n+normalize(cross(n,V)+1e-4)*s*.45*w); F0*=mix(.75,.55+.45*s*.5+.25,w); }
 if(vM==5){ vec4 c=texture(gasto,vL.xy*vec2(5.,7.)+vL.z*3.); vec4 c2=texture(gasto,(vL.xy+vL.z)*17.); n=normalize(n+(vec3(dFdx(c.g+c2.g*.5),dFdy(c.g+c2.g*.5),0.))*1.2); dif*=.7+.7*c.g; ro=mix(.7,.45,c.a); }
 if(metal>.5&&vM!=7){ float b=texture(gasto,vec2(vT.x*3.,vT.y*70.)).b-.5; n=normalize(n+ty*b*.05*cerca*(vM==2?.3:1.)); ro+=.10*g1.g*(canto?.3:1.); ro=mix(ro,ro*1.5+.05,g1.a*.6); ro=mix(ro,.46,ray*.55*cerca*(vM==3?.4:1.)); n=normalize(n+(tx*(g2.r-.2)+ty*(g1.r-.2))*.10*cerca); if(canto){ ro=max(.12,ro*.62); F0=mix(F0,vec3(.9,.86,.78)*max(max(F0.r,F0.g),F0.b)*1.15,vM==2||vM==3?.45:.18); }
  // pátina y suciedad en lo hundido
  float hon=1.-clamp(hu,0.,1.), pat=clamp(hon*.85+(g1.g-.52)*.7,0.,1.); vec3 suc=vM==1||vM==8||vM==7?vec3(.35,.30,.24):vec3(.42,.27,.13); F0*=mix(vec3(1),suc,pat*.62); ro=mix(ro,.62,pat*.55); }
 float r2=max(ro,.06); vec3 dn=fwidth(n); r2=clamp(sqrt(r2*r2+min(.18,dot(dn,dn)*.6)),.06,1.);      // sin chispas al alejarse
 float ao=vAO.x*mix(.35,1.,clamp(hu,0.,1.)); vec3 R=reflect(-V,n); float nv=max(dot(n,V),1e-3), nl=max(dot(n,luz),0.); float sh=nl>0.?sombra(vP,vN*(rev?-1.:1.)):0.;
 // los otros dedos también se reflejan: tapan el entorno con su propio metal
 float tap=1.; if(nivel>1.5){ for(int i=0;i<nc;i++){ vec3 A=cA[i].xyz,B=cB[i].xyz-A; vec3 w=vP-A; float b=dot(B,R),d=dot(w,R),e=dot(B,B),f=dot(B,w),D=e-b*b; float s=clamp((f-b*d)/max(D,1e-5),0.,1.), t=b*s-d; if(t<cA[i].w*1.1) continue; float l=length(w+R*t-B*s), rr=cA[i].w; tap*=1.-.78*smoothstep(rr*(1.+r2*1.5+t*.6),rr*(.55-.3*r2),l); } }
 float so=clamp(pow(nv+ao,exp2(-6.*r2-1.))-1.+ao,0.,1.);
 vec3 H=normalize(luz+V); float nh=max(dot(n,H),0.),vh=max(dot(V,H),0.); vec3 F=F0+(1.-F0)*pow(1.-vh,5.); float a=r2*r2; vec3 esp=F*ggx(nh,max(a,.006))*vis(nl,nv,a)*nl*sh*cluz*3.1;
 vec3 fe=F0+(max(vec3(1.-r2),F0)-F0)*pow(1.-nv,5.); vec2 ab=vec2(-1.04,1.04)*(min(r2*r2*0.+pow(1.-r2,2.),exp2(-9.28*nv))*(1.-r2)+(-.0275*r2+.0425))+vec2(r2*-.572+1.04,r2*.022-.04); ab=clamp(ab,0.,1.);
 vec3 ent0=env(R,r2)*mix(1.,.0,0.); vec3 vecino=ambiente*.30*vec3(1.,.8,.55); esp+=(F0*ab.x+ab.y)*mix(vecino,ent0,tap)*so;
 vec3 irr=env(n,1.)*.9+ambiente*.35; vec3 col=esp+dif*(irr*ao+cluz*nl*sh);
 if(vM==4){ float t=pow(1.-nv,2.); col+=vec3(.5,.012,.03)*(cluz*.25*(.3+sh)+irr*.45)*(.35+t)*ao; }
 // polvo: se posa en lo que mira al techo y se queda en las juntas
 float pz=clamp(n.y*.8+.1,0.,1.)*smoothstep(.55,.85,g2.g*.55+g1.g*.55)+(1.-clamp(hu,0.,1.))*.35*g2.g; pz=clamp(pz*polvo,0.,.5)*(canto?.25:1.); col=mix(col,vec3(.40,.36,.30)*(irr*ao+cluz*nl*sh*.8),pz);
 col*=expo; col=col*(1.+col*.12)/(1.+col*.62); o=vec4(srgb(col),1); }`;
// ---- velocidad mayor de cada zona, para el desenfoque de movimiento
export const VELMAX_F = CAB + `in vec2 uv; out vec4 o; uniform sampler2D v; uniform vec2 px; uniform int n; void main(){ vec2 m=vec2(0); float k=0.; for(int y=0;y<n;y++) for(int x=0;x<n;x++){ vec2 q=(vec2(x,y)+.5-float(n)*.5)*px; vec4 t=textureLod(v,uv+q,0.); float l=dot(t.xy,t.xy)*t.w; if(l>k){ k=l; m=t.xy; } } o=vec4(m,0,k>0.?1.:0.); }`;
// ---- mezcla final
export const MEZCLA_F = CAB + RUIDO + `in vec2 uv; out vec4 o; uniform sampler2D cuadro,fondo,color,cambio,recorte,mano,vel; uniform vec4 enc; uniform float espejo,grano,obt,ver,desvan; uniform vec2 rv,rc; uniform float semilla; uniform int pasos; uniform float suaviza;
float gr(vec2 p){ vec2 i=floor(p),f=p-i; f=f*f*(3.-2.*f); float s=semilla; return mix(mix(h12(i+s),h12(i+vec2(1,0)+s),f.x),mix(h12(i+vec2(0,1)+s),h12(i+vec2(1,1)+s),f.x),f.y)-.5; }
vec4 M(vec2 u){ if(suaviza<.2) return textureLod(mano,u,0.); vec2 e=suaviza/rc; return textureLod(mano,u,0.)*.4+(textureLod(mano,u+vec2(e.x,0),0.)+textureLod(mano,u-vec2(e.x,0),0.)+textureLod(mano,u+vec2(0,e.y),0.)+textureLod(mano,u-vec2(0,e.y),0.))*.15; }
void main(){ vec2 c=(uv-.5)*enc.xy; vec2 u=vec2(c.x*espejo,c.y)+.5; if(any(lessThan(u,vec2(0)))||any(greaterThan(u,vec2(1)))){ o=vec4(0,0,0,1); return; }
 vec3 f=texture(cuadro,u).rgb; float m=texture(recorte,u).r*ver; vec2 pv=u*rv*.8; vec3 g=vec3(gr(pv),gr(pv+37.),gr(pv+71.)); g=mix(vec3(g.x),g,.45)*grano*2.6;
 if(m>.002){ vec4 b=texture(fondo,u); vec3 sabe=b.rgb+texture(cambio,u).rgb, liso=texture(color,u).rgb+g; f=mix(f,mix(liso,sabe,smoothstep(.12,.55,b.a)),m); }
 vec4 h=vec4(0); vec2 w=textureLod(vel,uv,0.).xy*obt; float l=length(w*rc); if(l<1.2||pasos<2) h=M(uv); else { float j=h12(gl_FragCoord.xy)-.5; for(int i=0;i<pasos;i++) h+=textureLod(mano,uv+w*((float(i)+.5+j*.8)/float(pasos)-.5),0.); h/=float(pasos); }
 h*=desvan; f=f*(1.-h.a)+h.rgb; f+=g*min(1.,h.a*(.4+.9*(1.-lum(h.rgb)))); o=vec4(f,1); }`;
