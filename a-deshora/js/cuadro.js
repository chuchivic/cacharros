/* El cuadro. Todas las horas usan las mismas pinceladas; lo que cambia es de qué hora toma el color cada una.
   Primera pasada (ESTADO): una casilla por pincelada, con el color que tenía, el que se le está dando y por dónde va el pincel.
   Segunda (FINAL): pinta la pantalla con eso, el relieve del óleo y las agujas del reloj. */
'use strict';
const $=s=>document.querySelector(s),lim=(v,a,b)=>v<a?a:v>b?b:v,mez=(a,b,t)=>a+(b-a)*t,sua=(a,b,v)=>{v=lim((v-a)/(b-a),0,1);return v*v*(3-2*v)},calma=matchMedia('(prefers-reduced-motion:reduce)');

const VS=`#version 300 es
in vec2 p;out vec2 u;void main(){u=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0,1);}`;
const COMUN=`#version 300 es
precision highp float;precision highp int;
float az(float n){return fract(sin(n*12.9898+4.1)*43758.5453);}
`;
const ESTADO=COMUN+`uniform sampler2D A,B,HO,SI,MA;uniform float horas[64],ahora,dt,aparece,aire;uniform int K,COL,N;layout(location=0)out vec4 a;layout(location=1)out vec4 b;
void main(){ivec2 q=ivec2(gl_FragCoord.xy);int id=q.y*256+q.x;a=texelFetch(A,q,0);b=texelFetch(B,q,0);if(id>=N)return;
  vec3 s0=floor(texelFetch(SI,ivec2(q.x*2,q.y),0).rgb*255.+.5),s1=floor(texelFetch(SI,ivec2(q.x*2+1,q.y),0).rgb*255.+.5);vec2 c=(s0.rg+s1.rg)/510.;
  float r=az(float(id)),t=mod(ahora+texture(MA,c).r,24.);
  /* la hora calculada que le toca. El cambio de una a otra no cae en el mismo minuto para todas */
  int k=K-1;for(int i=0;i<K;i++)if(t>=horas[i])k=i;float f=(t-horas[k])/((k==K-1?24.:horas[k+1])-horas[k]);if(f>.4+.2*r)k=(k+1)%K;
  int de=int(b.a*255.+.5);float av=a.a+dt*mix(.65,1.5,az(float(id)+.5))*(a.a<.5?3.4:.85);
  /* una pincelada empezada se acaba; luego, si hace falta, se da otra */
  if(a.a>=.499&&de!=k&&distance(c,vec2(.42,.42))*.8+r*.28<aparece){vec3 n=texelFetch(HO,ivec2((id%COL)*K+k,id/COL),0).rgb,d=abs(n-b.rgb);a.rgb=b.rgb;b=vec4(n,float(k)/255.);if(de==255||max(d.r,max(d.g,d.b))>.02)av=aire>0.?0.:1.;}
  a.a=min(av,1.);}`;
const FINAL=COMUN+`in vec2 u;out vec4 o;uniform sampler2D A,B,ID,SI,OL,MA;uniform vec2 t;uniform vec4 reloj,onda;uniform float ahora,luzma;
float ol(vec2 q){return texture(OL,q).r;}
/* color de la pincelada que hay en un punto, y cuánto brilla de fresca */
vec4 pin(ivec2 p,out float id){p=clamp(p,ivec2(0),ivec2(t)-1);vec2 w=floor(texelFetch(ID,p,0).rg*255.+.5);int i=int(w.x)*256+int(w.y);id=float(i);ivec2 q=ivec2(i&255,i>>8);vec4 a=texelFetch(A,q,0),b=texelFetch(B,q,0);
  if(a.a>=.999)return vec4(b.rgb,0);
  vec3 s0=floor(texelFetch(SI,ivec2(q.x*2,q.y),0).rgb*255.+.5),s1=floor(texelFetch(SI,ivec2(q.x*2+1,q.y),0).rgb*255.+.5);
  vec2 e0=(s0.rg*16.+vec2(floor(s0.b/16.),mod(s0.b,16.)))/4095.*t,e1=(s1.rg*16.+vec2(floor(s1.b/16.),mod(s1.b,16.)))/4095.*t,d=e1-e0;
  float al=clamp(dot(vec2(p)+.5-e0,d)/max(dot(d,d),1.),-.25,1.25),hasta=a.a*2.*1.75-.3,ya=smoothstep(hasta+.06,hasta-.06,al),dif=length(a.rgb-b.rgb);
  return vec4(mix(a.rgb,b.rgb,ya),ya*(a.a<.5?1.:2.-2.*a.a)*min(1.,dif*2.4));}
float aguja(vec2 d,float g,float largo,float gordo){vec2 v=vec2(sin(g),-cos(g));float l=dot(d,v),k=abs(dot(d,vec2(-v.y,v.x)));return smoothstep(gordo,gordo*.45,k)*smoothstep(-.16,-.10,l)*smoothstep(largo,largo-.07,l);}
void main(){vec2 p=u*t-.5,f=fract(p);ivec2 i=ivec2(floor(p));float a,b,c,d;vec4 k=mix(mix(pin(i,a),pin(i+ivec2(1,0),b),f.x),mix(pin(i+ivec2(0,1),c),pin(i+1,d),f.x),f.y);
  vec2 e=1.1/t;float al=ol(u);vec2 g=vec2(ol(u-vec2(e.x,0))-ol(u+vec2(e.x,0)),ol(u-vec2(0,e.y))-ol(u+vec2(0,e.y)));vec3 n=normalize(vec3(g*1.25,1.));
  float di=dot(n,normalize(vec3(-.45,-.62,.72)))/.72;vec3 co=k.rgb*(.985+.10*al)*mix(1.,di,.23);
  /* las agujas marcan la hora que haya en el reloj, y no otra */
  vec2 r=(u-reloj.xy)/reloj.zw;if(dot(r,r)<1.){float h=mod(ahora+texture(MA,reloj.xy).r,24.)+.0001,G=6.28318;vec2 z=r+(al-.5)*.05;float m=0.,an=atan(z.x,-z.y),ra=length(z);
    float w=abs(fract(an/G*12.+.5)-.5)/12.*G*ra;bool gr=mod(floor(an/G*12.+12.5),3.)<.5;m=smoothstep(gr?.055:.036,.012,w)*smoothstep(gr?.68:.76,gr?.73:.80,ra)*smoothstep(.95,.90,ra)*.85;
    m=max(m,aguja(z,h/12.*G,.55,.098));m=max(m,aguja(z,fract(h)*G,.82,.066));m=max(m,smoothstep(.10,.07,ra));co=mix(co,co*vec3(.13,.10,.10),m);}
  /* la pintura fresca brilla */
  float es=pow(max(dot(n,normalize(vec3(-.40,-.55,1.25))),0.),26.),on=onda.w*exp(-pow((length((u-onda.xy)*vec2(t.x/t.y,1.))-onda.z)*9.,2.));co+=(es*.20+.035)*k.a*(.35+co)+vec3(1.,.82,.5)*on*(.10+.5*es*al);
  /* el borde: cada pincelada acaba donde le parece */
  vec2 bo=min(u,1.-u)*t;float m=smoothstep(-.8,.8,min(bo.x,bo.y)-1.5-9.*az(a+.3)*az(a+.7));o=vec4(clamp(co,0.,1.)*m,m);}`;

const MW=64,imagen=s=>new Promise((ok,no)=>{const i=new Image;i.onload=()=>ok(i);i.onerror=no;i.src='pintura/'+s+'.webp'}),cache={},trae=m=>cache[m]||=Promise.all(['trazos','horas','sitio','oleo'].map(n=>imagen(m+'-'+n))).catch(e=>{delete cache[m];throw e});

class Cuadro{
  constructor(cv){Object.assign(this,{cv,aparece:-1,onda:[.3,.7,0,0],lista:false,vivo:0});this.gl=cv.getContext('webgl2',{alpha:true,premultipliedAlpha:true,antialias:false});if(!this.gl)return;this.prepara();
    cv.addEventListener('webglcontextlost',e=>{e.preventDefault();this.lista=false});cv.addEventListener('webglcontextrestored',()=>{this.prepara();if(this.im)this.sube()})}
  prepara(){const g=this.gl,pr=f=>{const P=g.createProgram();for(const[t,s]of[[g.VERTEX_SHADER,VS],[g.FRAGMENT_SHADER,f]]){const h=g.createShader(t);g.shaderSource(h,s);g.compileShader(h);if(!g.getShaderParameter(h,g.COMPILE_STATUS)&&!g.isContextLost())console.error(g.getShaderInfoLog(h));g.attachShader(P,h)}g.bindAttribLocation(P,0,'p');g.linkProgram(P);const u={};return[P,n=>u[n]??=g.getUniformLocation(P,n)]};
    this.p1=pr(ESTADO);this.p2=pr(FINAL);this.T=[];this.E=null;g.bindBuffer(g.ARRAY_BUFFER,g.createBuffer());g.bufferData(g.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),g.STATIC_DRAW);g.enableVertexAttribArray(0);g.vertexAttribPointer(0,2,g.FLOAT,false,0,0);g.pixelStorei(g.UNPACK_COLORSPACE_CONVERSION_WEBGL,g.NONE);g.pixelStorei(g.UNPACK_ALIGNMENT,1)}
  async pon(m){this.modo=m;const im=await trae(m);if(m!==this.modo)return false;this.D=COCINA[m];this.im=im;this.sube();return true}
  textura(f){const g=this.gl,t=g.createTexture();g.activeTexture(g.TEXTURE0);g.bindTexture(g.TEXTURE_2D,t);for(const q of[g.TEXTURE_MIN_FILTER,g.TEXTURE_MAG_FILTER])g.texParameteri(g.TEXTURE_2D,q,f);for(const q of[g.TEXTURE_WRAP_S,g.TEXTURE_WRAP_T])g.texParameteri(g.TEXTURE_2D,q,g.CLAMP_TO_EDGE);return t}
  sube(){const g=this.gl,{N}=this.D;for(const t of this.T)g.deleteTexture(t);if(this.E)for(const e of this.E){g.deleteFramebuffer(e.f);e.t.forEach(t=>g.deleteTexture(t))}
    this.T=this.im.map((im,i)=>{const t=this.textura(i===3?g.LINEAR:g.NEAREST);g.texImage2D(g.TEXTURE_2D,0,g.RGBA8,g.RGBA,g.UNSIGNED_BYTE,im);if(i===3){g.generateMipmap(g.TEXTURE_2D);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.LINEAR_MIPMAP_LINEAR)}return t});this.tm=this.T[4]=this.textura(g.LINEAR);this.mh=0;
    const al=this.EH=Math.ceil(N/256);this.E=[0,1].map(()=>{const t=[0,1].map(()=>{const t=this.textura(g.NEAREST);g.texImage2D(g.TEXTURE_2D,0,g.RGBA8,256,al,0,g.RGBA,g.UNSIGNED_BYTE,null);return t}),f=g.createFramebuffer();g.bindFramebuffer(g.FRAMEBUFFER,f);t.forEach((t,i)=>g.framebufferTexture2D(g.FRAMEBUFFER,g.COLOR_ATTACHMENT0+i,g.TEXTURE_2D,t,0));g.drawBuffers([g.COLOR_ATTACHMENT0,g.COLOR_ATTACHMENT1]);
      /* al empezar, lienzo sin pintar (hora 255) */g.clearBufferfv(g.COLOR,0,[.115,.235,.265,1]);g.clearBufferfv(g.COLOR,1,[.115,.235,.265,1]);return{t,f}});this.lista=true;this.vivo=3}
  /* mapa: horas de diferencia con ahora, MW × alto casillas */
  mapa(M,h){const g=this.gl;if(!this.lista)return;g.activeTexture(g.TEXTURE0);g.bindTexture(g.TEXTURE_2D,this.tm);if(this.mh!==h){this.mh=h;g.texImage2D(g.TEXTURE_2D,0,g.R16F,MW,h,0,g.RED,g.FLOAT,M)}else g.texSubImage2D(g.TEXTURE_2D,0,0,0,MW,h,g.RED,g.FLOAT,M);this.vivo=2.2}
  ata(U,L){const g=this.gl;L.forEach(([n,t],i)=>{g.activeTexture(g.TEXTURE0+i);g.bindTexture(g.TEXTURE_2D,t);g.uniform1i(U(n),i)})}
  dibuja(ahora,dt){if(!this.lista||!this.mh)return;const g=this.gl,{W,H,N,COL,horas,reloj}=this.D,cv=this.cv,[tr,ho,si,ol]=this.T;this.vivo-=dt;
    let[P,U]=this.p1;g.useProgram(P);const[a,b]=this.E;g.bindFramebuffer(g.FRAMEBUFFER,b.f);g.viewport(0,0,256,this.EH);this.ata(U,[['A',a.t[0]],['B',a.t[1]],['HO',ho],['SI',si],['MA',this.tm]]);this.hf??=new Float32Array(64);this.hf.set(horas);g.uniform1fv(U('horas'),this.hf);g.uniform1f(U('ahora'),ahora);g.uniform1f(U('dt'),Math.min(dt,.05));g.uniform1f(U('aparece'),this.aparece);g.uniform1f(U('aire'),calma.matches?0:1);g.uniform1i(U('K'),horas.length);g.uniform1i(U('COL'),COL);g.uniform1i(U('N'),N);g.drawArrays(g.TRIANGLES,0,3);this.E=[b,a];
    [P,U]=this.p2;g.useProgram(P);g.bindFramebuffer(g.FRAMEBUFFER,null);g.viewport(0,0,cv.width,cv.height);this.ata(U,[['A',b.t[0]],['B',b.t[1]],['ID',tr],['SI',si],['OL',ol],['MA',this.tm]]);g.uniform2f(U('t'),W,H);g.uniform4fv(U('reloj'),reloj);g.uniform1f(U('ahora'),ahora);g.uniform4fv(U('onda'),this.onda);g.drawArrays(g.TRIANGLES,0,3)}
}
