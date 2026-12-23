// Sombreadores de Púas. Todo WebGL2, sin bibliotecas.
export const QUAD = `#version 300 es
out vec2 uv; void main(){ vec2 p=vec2((gl_VertexID<<1)&2, gl_VertexID&2); uv=p; gl_Position=vec4(p*2.0-1.0,0.0,1.0); }`;
const CAB = `#version 300 es
precision highp float; precision highp int; precision highp sampler2D;
`;

// 1. De la malla de física a coeficientes B-spline (con un punto de afilado: truco visual)
export const COEF = CAB + `uniform sampler2D uH; uniform float uAfila; uniform int uN, uPer; out vec4 o;
float H(ivec2 p){ if(uPer==1) p.x=(p.x+uN)%uN; return texelFetch(uH, clamp(p, ivec2(0), ivec2(uN-1)), 0).r; }
void main(){ ivec2 p=ivec2(gl_FragCoord.xy); float c=H(p), l=H(p+ivec2(1,0))+H(p-ivec2(1,0))+H(p+ivec2(0,1))+H(p-ivec2(0,1))-4.0*c;
 float d=H(p+ivec2(1,1))+H(p-ivec2(1,1))+H(p+ivec2(1,-1))+H(p+ivec2(-1,1))-4.0*c; l=l*0.6667+d*0.1667;
 float a=1.0/6.0+uAfila*smoothstep(2.0,7.0,c); o=vec4(max(0.0,c-a*l),0.0,0.0,1.0); }`;

// 2. Relieve fino: altura visible, pendiente e inclinación. Interpolación bicúbica: reflejos sin facetas
export const RELIEVE = CAB + `uniform sampler2D uC, uT; uniform float uL, uMin; uniform vec4 uPunta; in vec2 uv; layout(location=0) out vec4 o0; layout(location=1) out vec4 o1;
void pesos(float t,out vec4 w,out vec4 d,out vec4 e){ float t2=t*t,t3=t2*t; w=vec4(1.0-3.0*t+3.0*t2-t3, 4.0-6.0*t2+3.0*t3, 1.0+3.0*t+3.0*t2-3.0*t3, t3)/6.0; d=vec4(-1.0+2.0*t-t2, -4.0*t+3.0*t2, 1.0+2.0*t-3.0*t2, t2)*0.5; e=vec4(1.0-t,3.0*t-2.0,1.0-3.0*t,t); }
void main(){ float n=float(textureSize(uC,0).x), k1=n/uL; vec2 p=uv*n-0.5, fr=fract(p); ivec2 b=ivec2(floor(p)); vec4 wx,dx,ex,wy,dy,ey; pesos(fr.x,wx,dx,ex); pesos(fr.y,wy,dy,ey);
 float h=0.0, lap=0.0; vec2 g=vec2(0.0); int N=int(n);
 for(int j=0;j<4;j++){ vec3 q=vec3(0.0); for(int i=0;i<4;i++) q+=texelFetch(uC,(b+ivec2(i-1,j-1)+N)%N,0).r*vec3(wx[i],dx[i],ex[i]); h+=q.x*wy[j]; g+=vec2(q.y*wy[j],q.x*dy[j]); lap+=q.z*wy[j]+q.x*ey[j]; }
 g*=k1; lap*=k1*k1;
 // Punta: la malla redondea la cima (6 celdas por púa). Con altura, pendiente y curvatura se sabe
 // a qué distancia queda el vértice, y ahí se levanta un cono. Truco visual: no toca la física.
 float K=-lap, w=smoothstep(uPunta.w,uPunta.w*4.0,K)*smoothstep(2.0,6.0,h); if(w>0.0){ float gl=length(g), r=2.0*gl/K, rr=sqrt(r*r+uPunta.z*uPunta.z), x=max(0.0,1.0-rr/uPunta.y), A=uPunta.x*w; h+=A*x*x; g+=2.0*A/uPunta.y*x*(r/rr)*g/max(gl,1e-3); }
 // borde del líquido: por debajo de uMin no se ve; el arranque es redondo, como una gota
 float e=h*h-uMin*uMin, f,k; if(e>0.0){ f=sqrt(e); k=min(h/max(f,1e-3), 7.0); } else { f=(h-uMin)*3.0-0.02; k=3.0; }
 o0=vec4(f, g*k, h);
 float m=float(textureSize(uT,0).x); p=uv*m-0.5; fr=fract(p); b=ivec2(floor(p)); pesos(fr.x,wx,dx,ex); pesos(fr.y,wy,dy,ey); vec2 a=vec2(0.0); N=int(m); for(int j=0;j<4;j++) for(int i=0;i<4;i++) a+=wx[i]*wy[j]*texelFetch(uT,(b+ivec2(i-1,j-1)+N)%N,0).rg; o1=vec4(a,0.0,1.0); }`;

// ——— piezas comunes ———
export const COMUN = `
uniform sampler2D uR0, uR1; uniform int uEsc; uniform float uL; uniform vec3 uOjo; uniform mat4 uPV; uniform vec2 uCoc; // coc: escala, foco
uniform vec3 uLC[6], uLU[6], uLV[6]; uniform vec4 uLI[6]; uniform vec3 uFA, uFB, uSuelo; uniform vec4 uCol; uniform float uTiempo, uAmb; uniform int uVar, uDesde;
uniform vec4 uPlato; // radio, alto borde, fuera, ancho
const float PI=3.14159265;
float perfil(float r){ float e=(r-uPlato.x-1.2)/1.5; return uPlato.y*exp(-e*e)+uPlato.z*smoothstep(uPlato.x+1.0,uPlato.x+4.0,r); }
float perfilD(float r){ return (perfil(r+0.05)-perfil(r-0.05))*10.0; }
// Superficie base de cada escena: punto, y ejes (u, v, normal) sobre los que crece el líquido
void base(vec2 c, out vec3 P, out vec3 U, out vec3 V, out vec3 N){
  if(uEsc==2){ // columna: carta (ángulo, longitud de arco), charco → codo → columna
    float R0=uL/(2.0*PI), a=c.x/R0, s=c.y-uCol.x, Rb=R0*0.80, rc=7.0, q=rc*PI/4.0, r, z; vec2 n, t;
    if(s<-q){ r=Rb+rc+(-q-s); z=0.0; n=vec2(0,1); t=vec2(-1,0); }
    else if(s<q){ float th=(s+q)/(2.0*q)*PI*0.5; r=Rb+rc-rc*sin(th); z=rc-rc*cos(th); n=vec2(sin(th),cos(th)); t=vec2(-cos(th),sin(th)); }
    else { float k=(s-q)/(uCol.y-q), top=clamp((s-uCol.y)/9.0,0.0,1.0); r=Rb*(1.0-uCol.z*pow(max(k,0.0),1.15)); float rr=sqrt(max(0.0,1.0-top*top)); z=rc+min(s,uCol.y)-q+r*0.16*sin(min(1.0,top*2.2)*PI*0.5)-r*0.05*smoothstep(0.5,1.0,top); r*=1.0-0.16*(1.0-cos(min(1.0,top*2.2)*PI*0.5))-0.84*smoothstep(0.42,1.0,top); // remate plano con canto vivo
     
      n=normalize(vec2(1.0,0.12+2.5*top*top)); t=vec2(-n.y,n.x); }
    // arista en espiral
    float e=(s-3.0)-c.x/uL*uCol.w; e-=uCol.w*floor(e/uCol.w+0.5); float ar=exp(-e*e/3.2)*smoothstep(q-2.0,q+4.0,s)*(1.0-smoothstep(uCol.y-5.0,uCol.y+1.0,s))*1.5;
    vec2 cs=vec2(cos(a),sin(a)); U=vec3(-cs.y,cs.x,0.0); N=vec3(cs*n.x,n.y); V=vec3(cs*t.x,t.y); P=vec3(cs*r,z)+N*ar;
  } else if(uEsc==3){ P=vec3(c.x-uL*0.5,0.0,c.y-uCol.x); U=vec3(1,0,0); V=vec3(0,0,1); N=vec3(0,-1,0); }
  else { vec2 p=c-uL*0.5; float r=length(p); P=vec3(p,perfil(r)); U=vec3(1,0,0); V=vec3(0,1,0); N=vec3(0,0,1); }
}
vec3 sitio(vec2 c, float f, vec2 T, out vec3 P0){ vec3 U,V,N; base(c,P0,U,V,N); float J=1.0; if(uEsc==2) J=pow(max(length(P0.xy),2.0)*2.0*PI/uL,-0.35); vec3 D=normalize(N+T.x*U+T.y*V); return P0+D*f*J; }

vec3 fondo(vec3 d){ float t=d.z; vec3 c=mix(uFA,uFB,smoothstep(-0.05,0.9,t)); return t<0.0? mix(uFA,uSuelo*0.75,smoothstep(0.0,-0.35,t)) : c; }
float huella=0.0; // ángulo que barre un píxel sobre el estudio: ensancha cada luz sin cambiar su energía
vec3 estudio(vec3 p, vec3 d, float s){
  vec3 c=fondo(d)*uAmb; if(uVar==1||uVar==2){ float l=dot(c,vec3(0.4,0.4,0.2)); c=mix(c,vec3(0.10+l*1.5+0.35*smoothstep(-0.1,0.9,d.z)),uVar==1?0.82:0.5); }
  for(int i=uDesde;i<6;i++){ vec3 n=cross(uLU[i],uLV[i]); float dn=dot(d,n); float t=dot(uLC[i]-p,n)/dn; if(t<=0.0) continue;
    vec3 q=p+d*t-uLC[i]; vec2 a=vec2(dot(q,uLU[i])/dot(uLU[i],uLU[i]), dot(q,uLV[i])/dot(uLV[i],uLV[i])); vec2 w=vec2(uLI[i].w+s)+huella*t/vec2(length(uLU[i]),length(uLV[i]));
    vec2 m=smoothstep(vec2(1.0)+w,vec2(1.0)-w,abs(a))/max(vec2(1.0),w); c+=uLI[i].rgb*m.x*m.y*mix(0.30,1.0,exp(-2.2*a.y*a.y))*(1.0-0.35*a.x*a.x); }
  return c; }
float coc(vec3 P){ float z=(uPV*vec4(P,1.0)).w; return clamp((z-uCoc.y)/max(z,1.0)*uCoc.x,-1.0,1.0); }
vec3 topa(vec3 c){ return min(c, vec3(24.0)); }
`;

export const LIQ_V = `#version 300 es
precision highp float; precision highp sampler2D;
layout(location=0) in vec2 a; uniform int uSolido; centroid out vec2 c; centroid out vec3 P;
` + COMUN + `
void main(){ c=a*uL; vec2 T=textureLod(uR1,a,0.0).xy; float f=uSolido==1?0.0:textureLod(uR0,a,0.0).x; vec3 P0; P=sitio(c,f,T,P0);
  gl_Position=uPV*vec4(P,1.0); }`;

// Luz que llega a un punto del plato: sombra y oclusión sacadas del propio relieve
const REFLEJO = `
uniform int uPasos; uniform vec3 uF0; uniform float uIrid;
float alt(vec2 c, float l){ return max(0.0,textureLod(uR0,c/uL,l).x); }
vec3 iris(float cosT, vec2 c, float h){
  float n=0.0; vec2 q=c*0.05+vec2(uTiempo*0.02,-uTiempo*0.013); for(int i=0;i<3;i++){ q+=0.9*sin(q.yx*1.7+vec2(1.3,2.1)*float(i)+uTiempo*0.05); n+=sin(q.x+q.y*0.7); }
  float d=330.0+105.0*n-10.0*h; vec3 lam=vec3(640.0,540.0,455.0); vec3 f=4.0*PI*1.45*d*sqrt(1.0-(1.0-cosT*cosT)/2.1)/lam; return 0.5-0.5*cos(f); }
vec3 fresnel(float cosT, vec2 c, float h){ float k=pow(1.0-clamp(cosT,0.0,1.0),5.0); vec3 F=uF0+(1.0-uF0)*k; if(uIrid>0.0){ vec3 i=iris(cosT,c,h); F+= uIrid*(i*i*vec3(1.0,0.95,1.1)-0.12)*(1.0-k)*0.32; F=max(F,vec3(0.012)); } return F; }
// color del plato visto en un reflejo
vec3 platoVisto(vec2 c){ vec3 uS=uVar==1?mix(uSuelo,vec3(0.16),0.75):uSuelo; float o=alt(c,4.0)*0.10+alt(c,5.5)*0.10; return uS*0.62*(uVar==1||uVar==2?1.0:0.6)/(1.0+o*1.4); }
// Reflejo con el relieve de por medio: camina por la carta (u,v) y altura
vec3 refleja(vec3 P, vec2 c, float f, vec2 T, vec3 U, vec3 V, vec3 N, vec3 R, float s, vec3 n0){
  float J=1.0; if(uEsc==2) J=length(P.xy)*2.0*PI/uL;
  float dn=dot(R,N); vec2 dc=vec2(dot(R,U)/max(J,0.2)-dn*T.x*0.8, dot(R,V)-dn*T.y*0.8);
  // arranca un poco separado de la superficie, en la dirección de la normal: así no choca consigo mismo
  c+=vec2(dot(n0,U),dot(n0,V))*0.42; f+=max(dot(n0,N),0.0)*0.42+0.03;
  float t=0.30, vis=1.0, th=0.0; bool toca=false; float paso=0.42;
  for(int i=0;i<uPasos;i++){ float z=f+dn*t; if(z>19.0||(dn>0.0&&t>34.0)) break; float h=textureLod(uR0,(c+dc*t)/uL,0.0).x; float g=z-h;
    if(z<0.0&&h<0.0){ th=t; toca=false; vis=-1.0; break; }
    if(g<0.0){ float a=t-paso, b=t; for(int k=0;k<4;k++){ float m=(a+b)*0.5; if(f+dn*m<textureLod(uR0,(c+dc*m)/uL,0.0).x) b=m; else a=m; } th=b; toca=true; break; }
    if(t>0.8) vis=min(vis,0.25+g*2.6/(0.35+t*0.3)); paso=0.34+t*0.10+g*0.18; t+=paso; }
  if(toca){ huella=huella*4.0+0.10; vec2 q=c+dc*th; // el segundo cono multiplica lo que barre el píxel
    vec3 g=textureLod(uR0,q/uL,0.0).xyz; vec3 n=normalize(N-g.y*U-g.z*V); vec3 R2=reflect(R,n); float ct=abs(dot(R,n)); vec3 F=fresnel(ct,q,g.x);
    float cielo=smoothstep(-0.15,0.5,dot(R2,N)); vec3 e=mix(uEsc==3?fondo(R2)*0.4:platoVisto(q)*0.5, estudio(P+R*th,R2,s+0.10), cielo); return e*F*(0.35+0.65*smoothstep(0.0,5.0,g.x)); }
  if(vis<0.0&&uEsc!=3){ return platoVisto(c+dc*th); }
  vec3 e=estudio(P,R,s); if(dn<0.0&&uEsc<2) e=platoVisto(c+dc*min(40.0,f/max(0.02,-dn)));
  return e*clamp(vis,0.12,1.0); }
`;
export const LIQ_F = CAB + `centroid in vec2 c; centroid in vec3 P; uniform float uPix; out vec4 o;` + COMUN + REFLEJO + `
// Lectura cúbica en 4 tomas: la pendiente cambia sin quiebros y los reflejos finos salen de un solo trazo
vec4 cubica(sampler2D s, vec2 u){ float n=float(textureSize(s,0).x); vec2 p=u*n-0.5, f=fract(p), f2=f*f, f3=f2*f; p-=f; vec2 w0=(1.0-3.0*f+3.0*f2-f3)/6.0, w1=(4.0-6.0*f2+3.0*f3)/6.0, w3=f3/6.0, g0=w0+w1, g1=1.0-g0, a=(p-0.5+w1/g0)/n, b=(p+1.5+w3/g1)/n;
  return g0.y*(g0.x*textureLod(s,a,0.0)+g1.x*textureLod(s,vec2(b.x,a.y),0.0))+g1.y*(g0.x*textureLod(s,vec2(a.x,b.y),0.0)+g1.x*textureLod(s,b,0.0)); }
void main(){
  vec2 t=c/uL; vec4 r=cubica(uR0,t); if(uEsc==3&&r.x<0.0) discard; vec2 T=texture(uR1,t).xy; float f=max(r.x,0.0); vec3 P0,U,V,N; base(c,P0,U,V,N);
  float e=1.0; vec2 Tu=(texture(uR1,(c+vec2(e,0))/uL).xy-T)/e, Tv=(texture(uR1,(c+vec2(0,e))/uL).xy-T)/e;
  float il=inversesqrt(1.0+dot(T,T)); vec3 D=(N+T.x*U+T.y*V)*il; float J=1.0,Jh=1.0; if(uEsc==2){ J=length(P0.xy)*2.0*PI/uL; Jh=pow(J,-0.35); }
  vec3 bu=U*J, bv=V; if(uEsc==2) bu+=D*0.0; if(uEsc<2){ vec2 q=c-uL*0.5; float R=max(length(q),0.01), pd=perfilD(R); bu.z+=pd*q.x/R; bv.z+=pd*q.y/R; }
  vec3 du=U, su=bu+D*r.y*Jh+f*Jh*il*(Tu.x*U+Tu.y*V), sv=bv+D*r.z*Jh+f*Jh*il*(Tv.x*U+Tv.y*V);
  if(uEsc==2) su+=D*0.0+f*Jh*(N.x*N.x+N.y*N.y>0.0? U*length(N.xy)*(2.0*PI/uL):vec3(0.0));
  vec3 n=normalize(cross(su,sv)); vec3 v=normalize(uOjo-P); if(dot(n,v)<0.0) n=normalize(n-1.02*dot(n,v)*v);
  // suavizado especular donde la curvatura cabe en menos de un píxel
  // La huella del píxel se calcula con la pendiente vecina, no con derivadas de pantalla: los triángulos de los flancos son más finos que un píxel
  vec2 gr=r.yz; float gm=length(gr), hu=uPix*length(uOjo-P); vec2 e1=gm>1e-3?gr/gm:vec2(1,0), e2=vec2(-e1.y,e1.x); float in_=inversesqrt(1.0+gm*gm);
  vec3 n0=vec3(-gr,1.0)*in_; vec2 ga=textureLod(uR0,(c+e1*hu*in_)/uL,0.0).yz, gb=textureLod(uR0,(c+e2*hu)/uL,0.0).yz;
  vec3 a=normalize(vec3(-ga,1.0))-n0, b=normalize(vec3(-gb,1.0))-n0; huella=min(1.2,sqrt(dot(a,a)+dot(b,b))*1.1); float s=0.02;
  vec3 R=reflect(-v,n); float ct=max(dot(n,v),0.0); vec3 F=fresnel(ct,c,f);
  vec3 col=refleja(P+n*0.05,c,f,T,U,V,N,R,s,n); float km=smoothstep(0.25,0.9,huella); if(km>0.0) col=mix(col,estudio(P,R,s)*(0.25+0.5*smoothstep(0.0,8.0,f)),km); col*=F;
  // el líquido negro deja pasar un poco de color en los bordes finos
  if(uVar==0||uVar==3) col+=vec3(0.0022,0.0018,0.0018)*(0.4+0.6*n.z)+uSuelo*0.05*exp(-f*3.0);
  o=vec4(topa(col),coc(P)); }`;

// Plato, mesa y cuerpo de la columna: esmalte del color del fondo, brillante
export const SOL_F = CAB + `centroid in vec2 c; centroid in vec3 P; out vec4 o; uniform vec4 uLente;` + COMUN + REFLEJO + `
void main(){ vec3 v=normalize(uOjo-P), n; vec2 q=c; vec3 P0,U,V,N; float luz=1.0; vec3 Lk=normalize(vec3(-0.35,0.45,0.85));
  bool col=uEsc==2&&P.z>-0.5&&length(P.xy)<uPlato.x-0.5;
  if(uEsc==2&&!col){ q=vec2(0.0); }
  if(col){ base(c,P0,U,V,N); vec3 A,B,C2,P1,P2; base(c+vec2(0.15,0),P1,A,B,C2); base(c+vec2(0,0.15),P2,A,B,C2); n=normalize(cross(P1-P0,P2-P0)); }
  else { float r=length(P.xy); float d=perfilD(r); n=normalize(vec3(-d*P.xy/max(r,0.01),1.0)); U=vec3(1,0,0);V=vec3(0,1,0);N=vec3(0,0,1); if(uEsc!=2) q=P.xy+uL*0.5; }
  bool en=all(greaterThan(q,vec2(0.5)))&&all(lessThan(q,vec2(uL-0.5)));
  float ao=1.0, so=1.0;
  if(en&&uEsc!=3){ float k=0.0; k+=alt(q,2.0)*0.10+alt(q,3.5)*0.16+alt(q,5.0)*0.16; ao=1.0/(1.0+k*0.9);
    vec2 l=vec2(dot(Lk,U),dot(Lk,V)); float lz=max(dot(Lk,N),0.25); for(int i=1;i<7;i++){ float t=float(i)*1.9; float h=alt(q+l*t,1.0+float(i)*0.45); so=min(so,1.0-smoothstep(-1.0-t*0.15,2.0+t*0.2,h-lz*t)); } }
  float d=max(dot(n,Lk),0.0), r0=length(P.xy); vec3 amb=mix(uSuelo*0.55,vec3(1.0),0.5+0.5*n.z);
  vec3 base_=uSuelo; vec3 difu=base_*(amb*0.52*ao+d*0.62*mix(0.35,1.0,so)*mix(0.7,1.0,ao));
  vec3 R=reflect(-v,n); float ct=max(dot(n,v),0.0), F=0.035+0.965*pow(1.0-ct,5.0); F*=0.75;
  vec3 re; if(en&&uEsc!=3) re=refleja(P+n*0.05,q,0.02,vec2(0.0),U,V,N,R,0.45,n); else re=estudio(P,R,0.4);
  float mate=(uEsc==2?1.0:1.0)*smoothstep(uPlato.x+2.0,uPlato.x+5.0,length(P.xy)); vec3 col2=difu+min(re,vec3(uEsc==2?5.0:2.6))*F*(1.0-mate)+fondo(R)*F*mate*0.35;
  // la mesa se funde con el papel de fondo: ciclorama
  vec2 sc=gl_FragCoord.xy*uLente.xy; float lej=smoothstep(uPlato.x*1.25,uPlato.x*4.6,length(P.xy-uOjo.xy*0.12)); vec3 fp=mix(uFA,uFB,smoothstep(0.30,1.05,sc.y))*1.0;
  col2=mix(col2,fp,lej);
  o=vec4(topa(col2),coc(P)); }`;
export const MESA_V = `#version 300 es
precision highp float; precision highp sampler2D;
layout(location=0) in vec2 a; centroid out vec2 c; centroid out vec3 P;` + COMUN + `
uniform vec2 uRad; void main(){ float k=a.y, m=max(uPlato.x,24.0)+6.0, r=k<0.6? mix(uRad.x,m,k/0.6): mix(m,uRad.y,pow((k-0.6)/0.4,2.2)); float t=a.x*2.0*PI; P=vec3(cos(t)*r,sin(t)*r,perfil(r)); c=P.xy+uL*0.5; gl_Position=uPV*vec4(P,1.0); }`;

export const FONDO_F = CAB + `in vec2 uv; out vec4 o; uniform vec4 uLente;` + COMUN + `
void main(){ vec3 c=mix(uFA,uFB,smoothstep(0.30,1.05,uv.y)); if(uEsc==3){ vec2 q=(uv-vec2(0.5,0.46))*vec2(uLente.z,1.0); c=mix(uFB*0.8,uFA*1.18,exp(-dot(q,q)*3.2)); } o=vec4(c,1.0); }`;

export const GOTA_V = `#version 300 es
precision highp float; precision highp sampler2D;
layout(location=0) in vec3 a; layout(location=1) in vec4 i0; layout(location=2) in vec3 i1; out vec3 P, n;` + COMUN + `
void main(){ vec3 v=i1; float s=length(v), k=1.0+min(s*0.012,0.7); vec3 d=s>0.1?v/s:vec3(0,0,1); vec3 q=a; float m=dot(q,d); vec3 l=q-d*m; vec3 g=l/sqrt(k)+d*m*k; float r=i0.w; P=vec3(i0.xy-uL*0.5,i0.z+0.6)+g*r; n=normalize(l*sqrt(k)+d*m/k); gl_Position=uPV*vec4(P,1.0); }`;
export const GOTA_F = CAB + `in vec3 P, n; out vec4 o;` + COMUN + REFLEJO + `
void main(){ vec3 N=normalize(n), v=normalize(uOjo-P), R=reflect(-v,N); vec3 F=fresnel(max(dot(N,v),0.0),P.xy,4.0); vec3 e=R.z<0.0?mix(estudio(P,R,0.05),platoVisto(P.xy+uL*0.5),smoothstep(0.0,-0.15,R.z)):estudio(P,R,0.05); o=vec4(topa(e*F),coc(P)); }`;

// Frasco de vidrio: se traza en el sombreador y refracta lo ya dibujado
export const VIDRIO_V = `#version 300 es
precision highp float; precision highp sampler2D;
layout(location=0) in vec3 a; out vec3 P;` + COMUN + `
void main(){ P=a*vec3(47.0,20.0,74.0)+vec3(0.0,-13.0,52.0); gl_Position=uPV*vec4(P,1.0); }`;
export const VIDRIO_F = CAB + `in vec3 P; out vec4 o; uniform sampler2D uEscena; uniform vec4 uLente; uniform vec4 uBot;` + COMUN + `
float caja(vec3 p, vec3 b, float r){ vec3 q=abs(p)-b+r; return length(max(q,0.0))+min(max(q.x,max(q.y,q.z)),0.0)-r; }
const vec3 CE=vec3(0.0,-11.0,0.0);
float fuera(vec3 p){ vec3 q=p-CE; float a=caja(q-vec3(0,0,uBot.z*0.5-3.0),vec3(uBot.x+6.0,15.0,uBot.z*0.5+9.0),7.0); float c=max(length(q.xy)-9.5,abs(q.z-(uBot.z+9.0))-5.0); float k=5.0, h=clamp(0.5+0.5*(c-a)/k,0.0,1.0); return mix(c,a,h)-k*h*(1.0-h); }
float dentro(vec3 p){ vec3 q=p-CE; return caja(q-vec3(0,0,uBot.z*0.5),vec3(uBot.x+0.8,11.2,uBot.z*0.5+0.8),5.0); }
float tapon(vec3 p){ vec3 q=p-CE; vec2 d=vec2(length(q.xy)-12.0,abs(q.z-(uBot.z+22.5))-9.0); return min(max(d.x+0.8,d.y+0.8),0.0)+length(max(d+0.8,0.0))-0.8; }
#define NOR(f,p) normalize(vec3(f(p+vec3(.05,0,0))-f(p-vec3(.05,0,0)),f(p+vec3(0,.05,0))-f(p-vec3(0,.05,0)),f(p+vec3(0,0,.05))-f(p-vec3(0,0,.05))))
void main(){ vec3 d=normalize(P-uOjo); vec2 px=gl_FragCoord.xy*uLente.xy; float t=max(0.0,length(P-uOjo)-70.0); vec3 p; float g=1.0; bool tp=false; float mn=1e3;
  for(int i=0;i<70;i++){ p=uOjo+d*t; float a=fuera(p), b=tapon(p); g=min(a,b); tp=b<a; mn=min(mn,g); if(g<0.03) break; t+=g*0.95; if(t>420.0) break; }
  vec4 e0=textureLod(uEscena,px,0.0);
  if(g>=0.2){ o=e0; return; }
  vec3 v=-d;
  if(tp){ vec3 n=NOR(tapon,p); vec3 R=reflect(d,n); float F=0.05+0.95*pow(1.0-max(dot(n,v),0.0),5.0); float s=max(dot(n,normalize(vec3(-0.4,-0.5,0.7))),0.0); o=vec4(topa(vec3(0.012)+estudio(p,R,0.06)*F),coc(p)); return; }
  vec3 n=NOR(fuera,p); float ct=max(dot(n,v),0.0), F=0.04+0.96*pow(1.0-ct,5.0); vec3 R=reflect(d,n);
  // refracción: el grosor de vidrio desplaza lo que hay detrás; en las aristas se dispara
  vec3 r1=refract(d,n,1.0/1.47); vec3 p2=p+r1*2.0; float gr=0.0; vec3 q=p+r1*0.6; bool cav=false; for(int i=0;i<18;i++){ float b=dentro(q); if(b<0.05){ cav=true; break; } if(fuera(q)>0.1) break; q+=r1*max(b,0.35); gr+=max(b,0.35); }
  vec3 w; if(cav){ vec3 m=NOR(dentro,q); vec3 r2=refract(r1,m,1.47/1.36); if(dot(r2,r2)<0.01) r2=reflect(r1,m); float k=(0.0-q.y)/max(r2.y,0.08); w=q+r2*clamp(k,0.0,40.0); }
  else w=q+r1*14.0;
  vec4 h=uPV*vec4(w,1.0); vec2 s=h.xy/h.w*0.5+0.5; vec4 e=textureLod(uEscena,clamp(s,0.002,0.998),0.0);
  vec3 tr=e.rgb; if(!cav){ vec3 r3=r1; vec3 lz=estudio(p,normalize(r1+n*-0.5+vec3(0,0,r1.z)),0.25); tr=mix(e.rgb*0.72,lz*0.30+uFA*0.25,0.55); }
  tr*=mix(vec3(1.0),vec3(0.90,0.96,0.97),clamp(gr*0.07,0.0,1.0)); tr*=cav?vec3(0.965,0.975,0.97):vec3(0.94);
  // línea de menisco y cara interior
  float en=cav?smoothstep(0.9,0.0,abs(dentro(p+r1*3.0)))*0.0:0.0;
  vec3 c=tr*(1.0-F)+min(estudio(p,R,0.05),vec3(11.0))*F*0.8+en;
  o=vec4(topa(c),cav?e.a:mix(coc(p),e.a,0.35)); }`;

// ——— revelado ———
export const BAJA = CAB + `in vec2 uv; out vec4 o; uniform sampler2D uS; uniform vec2 uPx; uniform float uU;
void main(){ vec4 c=vec4(0); float w=0.0; for(int j=-1;j<2;j+=2) for(int i=-1;i<2;i+=2){ vec4 s=texture(uS,uv+vec2(i,j)*uPx*0.5); s.rgb=min(s.rgb,vec3(24.0)); if(uU>0.0){ float l=max(s.r,max(s.g,s.b)); s.rgb*=max(0.0,l-uU)/max(l,1e-3); } c+=s; } o=c*0.25; }`;
export const SUBE = CAB + `in vec2 uv; out vec4 o; uniform sampler2D uS; uniform vec2 uPx; uniform float uK;
void main(){ vec3 c=vec3(0); for(int j=-1;j<2;j++) for(int i=-1;i<2;i++){ float w=(2.0-abs(float(i)))*(2.0-abs(float(j)))/16.0; c+=w*texture(uS,uv+vec2(i,j)*uPx).rgb; } o=vec4(c*uK,1.0); }`;
export const BOKEH = CAB + `in vec2 uv; out vec4 o; uniform sampler2D uS; uniform vec2 uPx; uniform float uRad; uniform int uM;
void main(){ vec4 c=texture(uS,uv); float r0=abs(c.a); vec3 s=c.rgb; float w=1.0, mc=r0; float g=2.39996323; ivec2 px=ivec2(gl_FragCoord.xy)&1; int k4=px.x+2*px.y, N=uM*4; // cada píxel de un 2×2 toma un cuarto del mismo disco; FINAL los promedia
  for(int i=1;i<uM;i++){ float j=float(i*4+k4), r=sqrt(j/float(N)), a=j*g; vec4 q=texture(uS,uv+vec2(cos(a),sin(a))*r*uRad*uPx); float rc=abs(q.a); if(q.a>c.a) rc=min(rc,r0*1.6+0.02);
    float k=smoothstep(r-0.12,r+0.06,rc); s+=q.rgb*k; w+=k; mc+=rc*k; } o=vec4(s/w,mc/w); }`;
export const FINAL = CAB + `in vec2 uv; out vec4 o; uniform sampler2D uS, uB, uG; uniform vec4 uAj; uniform vec2 uTam; uniform float uSem, uDof;
vec3 curva(vec3 x){ x*=uAj.x; x=max(x-0.0012,0.0); return (x*(2.51*x+0.03))/(x*(2.43*x+0.59)+0.14); }
float ruido(vec2 p){ vec3 q=fract(vec3(p.xyx)*0.1031+uSem); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
void main(){ vec4 n=texture(uS,uv); vec3 c=n.rgb; if(uDof>0.0){ vec2 h=1.0/uTam; vec4 b=0.25*(texture(uB,uv+h)+texture(uB,uv-h)+texture(uB,uv+vec2(h.x,-h.y))+texture(uB,uv+vec2(-h.x,h.y))); c=mix(c,b.rgb,smoothstep(0.03,0.16,max(b.a,abs(n.a)))); }
  c+=texture(uG,uv).rgb*uAj.y; vec2 q=(uv-0.5)*vec2(min(1.0,uTam.x/uTam.y),min(1.0,uTam.y/uTam.x)+0.2); c*=1.0-uAj.z*smoothstep(0.12,0.75,dot(q,q)*1.6);
  c=curva(c); c=mix(vec3(dot(c,vec3(0.3,0.59,0.11))),c,uAj.w); c=pow(clamp(c,0.0,1.0),vec3(1.0/2.2)); c+=(ruido(gl_FragCoord.xy)-0.5)*0.014; o=vec4(c,1.0); }`;
export const SUMA = CAB + `in vec2 uv; out vec4 o; uniform sampler2D uS; uniform float uK; void main(){ o=vec4(texture(uS,uv).rgb*uK,1.0); }`;
// Una toma de la foto: nítida donde está en foco y, fuera, con el desenfoque justo para llegar a la toma vecina
export const TOMA = CAB + `in vec2 uv; out vec4 o; uniform sampler2D uS, uB; uniform vec2 uTam;
void main(){ vec4 n=texture(uS,uv); vec2 h=1.0/uTam; vec4 b=0.25*(texture(uB,uv+h)+texture(uB,uv-h)+texture(uB,uv+vec2(h.x,-h.y))+texture(uB,uv+vec2(-h.x,h.y))); o=vec4(mix(n.rgb,b.rgb,smoothstep(0.03,0.16,max(b.a,abs(n.a)))),1.0); }`;
