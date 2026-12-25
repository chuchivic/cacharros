/* La pared y su luz. La altura de la roca, el color y las pinceladas vienen de roca/ (las hace taller/pared.mjs). Cada pincelada toma una sola luz,
   la de su centro, y por eso las sombras avanzan a brochazos. */
'use strict';
const $=s=>document.querySelector(s),lim=(v,a,b)=>v<a?a:v>b?b:v,mez=(a,b,t)=>a+(b-a)*t,sua=(a,b,v)=>{v=lim((v-a)/(b-a),0,1);return v*v*(3-2*v)},calma=matchMedia('(prefers-reduced-motion:reduce)').matches;
/* Dos salas, cada una en dos formatos. bis: dónde está el bisonte (x, y, tamaño), en puntos de la pared; los mismos números que en el taller.
   pan: el hueco de las manos y lo que mide una. mira: qué altura de la pared queda en el centro */
const PARED={'bulto-ancha':{W:1600,H:1000,bis:[360,135,590],mira:.44},'bulto-alta':{W:1000,H:1800,bis:[140,600,480],mira:.475},
  'manos-ancha':{W:1600,H:1000,pan:[867,440,330],mira:.44},'manos-alta':{W:1000,H:1800,pan:[507,850,400],mira:.475}},ALTO=.5;

const VS=`#version 300 es
in vec2 p;uniform vec4 E;out vec2 u;void main(){vec2 q=p*.5+.5;u=E.xy+vec2(q.x,1.-q.y)*E.zw;gl_Position=vec4(p,0,1);}`;
/* primera pasada: cuánta luz llega. Las medidas van en miles de puntos y z sale hacia quien mira */
const LUZ=`#version 300 es
precision highp float;in vec2 u;out vec4 o;uniform sampler2D Z,Q;uniform vec2 t;uniform vec3 L;uniform float fuerza,saca;uniform vec4 foco;
float al(vec2 q){return texture(Z,q).r;}
vec2 mira(vec2 q){vec2 e=vec2(3.)/t,m=t/1000.;float z=al(q);vec3 p=vec3(q*m,z),n=normalize(vec3(saca,saca,1.)*vec3(-(al(q+vec2(e.x,0))-al(q-vec2(e.x,0)))/.006,-(al(q+vec2(0,e.y))-al(q-vec2(0,e.y)))/.006,1.));
  vec3 l=L-p;float D=length(l);l/=D;float k=max(dot(n,l),0.)*fuerza/pow(D*D+.03,.85);
  /* sombra: se camina de la roca a la llama y se mira si algo se pone delante */
  if(k>.002){float s=1.;for(int i=1;i<27;i++){float f=float(i)/27.;f*=f;float d=f*D;vec3 a=p+l*d;float h=a.z-al(a.xy/m)+.0035;s=min(s,1.+h/(d*.085+.004));if(s<=0.)break;}k*=mix(mix(.62,.06,smoothstep(.35,1.1,saca)),1.,smoothstep(0.,1.,s));}
  /* la otra luz es un haz: x, y, radio y fuerza */
  if(foco.w>0.){float r=length(p.xy-foco.xy);k*=foco.w*(smoothstep(foco.z,foco.z*.66,r)*(.62+.6*smoothstep(foco.z*.75,0.,r))+.045*exp(-r*2.2));}
  float b=pow(max(dot(n,normalize(l+vec3(0,0,1))),0.),34.)*min(k,1.);return vec2(k,b);}
void main(){ivec2 s=textureSize(Q,0),i=clamp(ivec2(u*vec2(s)),ivec2(0),s-1);vec2 c=floor(texelFetch(Q,i,0).rg*255.+.5)-128.;
  vec2 r=mix(mira(u),mira((vec2(i)+.5+c)/vec2(s)),.8);o=vec4(sqrt(r.x/6.),sqrt(r.y),0,1);}`;
/* segunda: color, relieve del óleo, carbón y la antorcha */
const FIN=`#version 300 es
precision highp float;in vec2 u;out vec4 o;uniform sampler2D C,O,I,K,M,Q;uniform vec2 t,P,LP,pie;uniform vec3 fue;uniform vec4 V,mano[2],como[2];uniform float viva,tiempo,pasa,vejez;
float az(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float ru(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(az(i),az(i+vec2(1,0)),f.x),mix(az(i+vec2(0,1)),az(i+1.),f.x),f.y);}
vec3 li(vec3 c){return pow(c,vec3(2.2));}
float ol(vec2 q){return texture(O,q).r*3.2;}
/* una mano sobre la pared. h: x, y, tamaño y giro; s: lado, presencia y lo que se despega. Devuelve altura y silueta */
vec2 gira(vec2 w,vec4 h,float l){vec2 d=(w-h.xy)/h.z;float c=cos(h.w),s=sin(h.w);d=vec2(c*d.x+s*d.y,c*d.y-s*d.x);d.x*=l;return d;}
vec2 ma(vec2 d){vec2 q=vec2(d.x+.5,(d.y+.6)*.5);return q.x<0.||q.x>1.||q.y<0.||q.y>1.?vec2(0):texture(M,q).rg*vec2(1.,smoothstep(1.36,.62,d.y));}
/* la llama, en su sitio: x de lado, y hacia arriba, 1 de alto más o menos */
float fuego(vec2 q){float y=q.y+.16,v=tiempo*2.1;if(y<0.||y>1.7)return 0.;
  q.x+=(ru(vec2(y*2.3-v,3.+tiempo*.3))-.5)*.62*y+(ru(vec2(y*6.-v*1.9,9.))-.5)*.17*y;
  float a=.42*pow(smoothstep(0.,.34,y),.7)*pow(max(1.-y/1.45,0.),.72),d=1.-abs(q.x)/max(a,.001);
  return d*.9+.15-(ru(vec2(q.x*7.,y*3.4-v*1.6))-.32)*1.25*smoothstep(.12,.9,y);}
void main(){vec2 e=1./t,m=t/1000.,v=(LP-u)*m;vec3 l=normalize(vec3(v/max(length(v),.1)*min(1.,length(v)*2.6),.55));
  vec2 s=texture(I,(u-V.xy)/V.zw).rg;s*=s;s.x*=6.;vec3 a=li(texture(C,u).rgb);
  vec3 n=normalize(vec3((ol(u-vec2(e.x,0))-ol(u+vec2(e.x,0)))*.5,(ol(u-vec2(0,e.y))-ol(u+vec2(0,e.y)))*.5,1));float r=.5+.5*min(max(dot(n,l),0.)/l.z,1.9);
  /* el carbón se agarra a lo que sobresale y deja limpio el surco */
  vec3 kk=texture(K,u).rgb;float k=kk.r,g=texture(O,u).r*.55+ru(u*t*.42)*.30+ru(u*t*.16)*.15;k=smoothstep(g-.12,g+.26,k*1.12)*min(1.,k*3.);a=mix(a,vec3(.0075,.0065,.006),k*.95);
  /* el ocre soplado: polvo que tiñe y deja ver la roca */
  float go=ru(u*t*.45)*.5+ru(u*t*.12)*.5,d=clamp(kk.g*1.12+(go-.5)*.62*min(1.,kk.g*2.),0.,1.);d*=mix(1.,.62+.38*go,vejez);a=mix(a,vec3(.235,.034,.011)*(.75+.5*go),d*.96);
  d=clamp(kk.b*1.12+(go-.5)*.62*min(1.,kk.b*2.),0.,1.)*mix(1.,.62+.38*go,vejez);a=mix(a,vec3(.020,.016,.014),d*.88);
  /* los años: un velo de cal que baja por la pared */
  a=mix(a,vec3(.60,.55,.46),vejez*.34*smoothstep(.42,.85,ru(vec2(u.x*m.x*9.+ru(u*m*3.)*1.5,u.y*m.y*1.3))*.75+ru(u*m*14.)*.25));
  vec3 c=a*s.x*fue*r+s.y*fue*.055*(1.-k)*r;
  /* las manos: primero la sombra que echan y luego ellas, también a pinceladas */
  for(int i=0;i<2;i++)if(como[i].y>.004){vec4 h=mano[i],f=como[i];vec2 w=u*m,di=w-LP*m;di/=max(length(di),.05);float se=.010+f.z*.10,so=0.;for(int j=-2;j<3;j++)for(int n=-1;n<2;n++)so+=ma(gira(w-di*(se+float(j)*(.004+f.z*.018))+vec2(-di.y,di.x)*float(n)*(.004+f.z*.02),h,f.x)).g;c*=1.-.8*so/15.*f.y;
    vec2 dl=gira(w,h,f.x),ce=(floor(texture(Q,u).rg*255.+.5)-128.)/1000.;float si=smoothstep(.3,.62,texture(M,vec2(dl.x+.5,(dl.y+.6)*.5)).g*step(abs(dl.x),.5)*step(-.6,dl.y))*f.y*smoothstep(1.36,.62,dl.y);
    if(si>0.){vec2 x=w+ce*.09;float ep=.0075;vec3 no=normalize(vec3(ma(gira(x-vec2(ep,0),h,f.x)).r-ma(gira(x+vec2(ep,0),h,f.x)).r,ma(gira(x-vec2(0,ep),h,f.x)).r-ma(gira(x+vec2(0,ep),h,f.x)).r,.34));
      vec3 lu=normalize(vec3((LP*m-w)*1.4,.42));float di2=max(dot(no,lu),0.);vec3 pi=mix(vec3(.205,.100,.055),vec3(.30,.165,.10),ru(w*46.))*(.72+.5*texture(O,u).r);
      c=mix(c,pi*f.w*max(s.x,.02)*fue*(.16+1.5*di2)*r+fue*pow(di2,14.)*.05*min(s.x,1.),si);}}
  vec2 q=(u-P)*m/.185;q.y=-q.y;
  /* humo: ensucia un poco lo que hay encima */
  float hu=smoothstep(.55,1.6,q.y)*smoothstep(5.,1.8,q.y)*exp(-pow(q.x/(.32+.24*q.y),2.))*ru(vec2(q.x*1.6+sin(q.y+tiempo*.6),q.y*1.1-tiempo*1.1));c*=1.-.38*hu*viva;
  c=c/(1.+c*.42);
  /* el haz de ramas: baja desde el fuego hacia la mano, que queda fuera */
  vec2 dir=normalize(vec2((pie.x-P.x)*m.x,(pie.y-P.y)*m.y));vec2 w=(u-P)*m/.185;float lo=dot(w,dir),la=dot(w,vec2(-dir.y,dir.x)),an=.155-.018*min(lo,3.)+.02*(ru(vec2(lo*3.,la*9.))-.5);
  if(lo>-.1&&abs(la)<an){float h=la/an,ra=floor((h+1.)*2.5+.35*sin(lo*1.2)),fr=fract((h+1.)*2.5+.35*sin(lo*1.2)),re=1.-pow(abs(fr-.5)*2.,3.),vet=ru(vec2(lo*2.5+ra*7.,h*9.));
    float at=max(smoothstep(.075,.05,abs(lo-.62-.05*h)),smoothstep(.06,.04,abs(lo-.82+.06*h)));vec3 ma=mix(vec3(.17,.085,.04),vec3(.34,.20,.10),vet)*(.35+.65*re);ma=mix(ma,vec3(.42,.32,.19)*(.7+.3*sin(h*22.)),at);
    float cer=exp(-max(lo-.05,0.)*1.25);ma=mix(vec3(.012,.008,.006),ma,smoothstep(.05,.42,lo+.12*vet));float bra=smoothstep(.34,0.,lo)*pow(ru(vec2(h*6.,lo*9.+tiempo*.4)),2.2);
    c=mix(c,ma*fue*cer*2.1*viva*sqrt(max(1.-h*h,0.))+vec3(1.6,.34,.04)*bra*viva,smoothstep(1.,.86,abs(h))*smoothstep(-.1,.02,lo)*smoothstep(3.6,1.9,lo));}
  /* resplandor */
  float R=length(q-vec2(0,.3));c+=vec3(1.,.44,.12)*(exp(-R*1.15)*.30+exp(-R*.33)*.035)*viva;
  /* el fuego también va a pinceladas: cada una sube con él y lleva un solo tono */
  if(abs(q.x)<1.&&q.y>-.4&&q.y<1.9&&viva>.01){for(int cp=0;cp<2;cp++){vec2 ce=cp==0?vec2(.13,.42):vec2(.07,.30),b=vec2(q.x,q.y-tiempo*(cp==0?.9:1.25)+float(cp)*7.);b+=(vec2(ru(b*vec2(5.,3.)),ru(b*vec2(4.,3.)+9.))-.5)*vec2(.16,.2);vec2 i=floor(b/ce);float md=9.;vec2 mc=vec2(0);
      for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 j=i+vec2(x,y),z=(j+.5+(vec2(az(j+3.1),az(j+8.7))-.5)*.8);float d=length((b/ce-z)*vec2(1.,.9));if(d<md){md=d;mc=z*ce;}}
      mc.y+=tiempo*(cp==0?.9:1.25)-float(cp)*7.;float me=(1.-viva)*.9+(cp==0?.0:.20),fp=fuego(mc)-me,f=mix(fp,fuego(q)-me,.78);float to=lim1(mix(fp,f,.5)-.42*smoothstep(.25,1.35,mc.y));
      vec3 co=mix(vec3(.72,.10,.012),vec3(1.,.36,.045),smoothstep(.0,.26,to));co=mix(co,vec3(1.,.70,.20),smoothstep(.22,.50,to));co=mix(co,vec3(1.,.93,.66),smoothstep(.46,.80,to));
      c=mix(c,co*1.12,smoothstep(.02,.12,f)*smoothstep(-.2,-.1,q.y)*(cp==0?.94:.9));}}
  /* chispas */
  for(int i=0;i<7;i++){float f=float(i),vd=.35+.3*az(vec2(f,2.)),h=tiempo*vd+az(vec2(f,5.)),ci=floor(h);h=fract(h);float on=step(.45,az(vec2(ci,f)));vec2 z=vec2((az(vec2(f,ci))-.5)*.5+sin(h*7.+f*2.)*.16*h+(az(vec2(ci,f+4.))-.5)*h*1.5,.5+h*3.);c+=vec3(1.,.5,.12)*on*(1.-h)*smoothstep(.038,.008,length((q-z)*vec2(1.,.6)))*viva*pasa*1.4;}
  o=vec4(pow(clamp(c,0.,1.),vec3(1./2.2)),1);}`.replace('void main','float lim1(float x){return clamp(x,0.,1.);}\nvoid main');

const imagen=s=>new Promise((ok,no)=>{const i=new Image;i.onload=()=>ok(i);i.onerror=no;i.src='roca/'+s+'.webp'}),cache={},trae=m=>cache[m]||=Promise.all(['altura','trazo','color','oleo'].map(n=>imagen(m+'-'+n))).catch(e=>{delete cache[m];throw e});

/* ---------- la pared ---------- */
class Pared{
  constructor(cv,al){Object.assign(this,{cv,al,L:[.8,.5,.6],fuerza:1,saca:1,viva:0,t:0,finura:.62,sala:'bulto',vejez:0,foco:null,manos:[]});this.k=document.createElement('canvas');this.k2=this.k.getContext('2d');
    this.gl=cv.getContext('webgl2',{alpha:false,antialias:false});if(!this.gl)return;this.prepara();
    cv.addEventListener('webglcontextlost',e=>{e.preventDefault();this.lista=false});cv.addEventListener('webglcontextrestored',()=>{this.prepara();this.m='';this.mide()});
    new ResizeObserver(()=>this.mide()).observe(cv);this.mide()}
  prepara(){const g=this.gl,pr=f=>{const P=g.createProgram();for(const[t,s]of[[g.VERTEX_SHADER,VS],[g.FRAGMENT_SHADER,f]]){const h=g.createShader(t);g.shaderSource(h,s);g.compileShader(h);if(!g.getShaderParameter(h,g.COMPILE_STATUS))console.error(g.getShaderInfoLog(h));g.attachShader(P,h)}g.bindAttribLocation(P,0,'p');g.linkProgram(P);const u={};return[P,n=>u[n]??=g.getUniformLocation(P,n)]};
    this.p1=pr(LUZ);this.p2=pr(FIN);this.T=[];this.fb=null;g.bindBuffer(g.ARRAY_BUFFER,g.createBuffer());g.bufferData(g.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),g.STATIC_DRAW);g.enableVertexAttribArray(0);g.vertexAttribPointer(0,2,g.FLOAT,false,0,0);g.pixelStorei(g.UNPACK_COLORSPACE_CONVERSION_WEBGL,g.NONE);g.pixelStorei(g.UNPACK_ALIGNMENT,1)}
  async mide(){const cv=this.cv,w=cv.clientWidth,h=cv.clientHeight;if(!w||!h)return;const d=Math.min(devicePixelRatio||1,1.75),m=this.sala+(w/h<.95?'-alta':'-ancha'),{W,H,mira}=PARED[m];
    if(cv.width!==Math.round(w*d)||cv.height!==Math.round(h*d)){cv.width=Math.round(w*d);cv.height=Math.round(h*d)}
    const k=Math.max(w/W,h/H),vw=w/W/k,vh=h/H/k;this.vista=[.5-vw/2,lim(mira-vh/2,0,1-vh),vw,vh];
    if(m!==this.m){this.m=m;this.lista=false;let im;try{im=await trae(m)}catch{if(m===this.m){this.m='';this.falla?.()}return}if(m!==this.m)return;this.D=PARED[m];this.sube(im);this.lista=true;this.nueva?.()}
    if(this.lista)this.al()}
  textura(u,f){const g=this.gl;g.activeTexture(g.TEXTURE0+u);if(this.T[u])g.deleteTexture(this.T[u]);g.bindTexture(g.TEXTURE_2D,this.T[u]=g.createTexture());for(const q of[g.TEXTURE_MIN_FILTER,g.TEXTURE_MAG_FILTER])g.texParameteri(g.TEXTURE_2D,q,f);for(const q of[g.TEXTURE_WRAP_S,g.TEXTURE_WRAP_T])g.texParameteri(g.TEXTURE_2D,q,g.CLAMP_TO_EDGE)}
  sube([al,tr,co,ol]){const g=this.gl,{W,H}=this.D,w=al.width,h=al.height;
    /* la altura viene en dos bytes; se pasa a números y se queda también aquí, para saber dónde está la roca bajo la mano */
    const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(al,0,0);const D=x.getImageData(0,0,w,h).data;this.z=new Float32Array(w*h);for(let i=0;i<w*h;i++)this.z[i]=(D[i*4]*256+D[i*4+1])/65535*ALTO;this.zw=w;this.zh=h;
    this.textura(0,g.LINEAR);g.texImage2D(g.TEXTURE_2D,0,g.R16F,w,h,0,g.RED,g.FLOAT,this.z);
    this.textura(1,g.NEAREST);g.texImage2D(g.TEXTURE_2D,0,g.RGBA8,g.RGBA,g.UNSIGNED_BYTE,tr);
    this.textura(2,g.LINEAR);g.texImage2D(g.TEXTURE_2D,0,g.RGBA8,g.RGBA,g.UNSIGNED_BYTE,co);this.textura(3,g.LINEAR);g.texImage2D(g.TEXTURE_2D,0,g.RGBA8,g.RGBA,g.UNSIGNED_BYTE,ol);
    this.k.width=W*.75;this.k.height=H*.75;this.tizna();
    this.textura(6,g.LINEAR);g.texImage2D(g.TEXTURE_2D,0,g.RGBA8,g.RGBA,g.UNSIGNED_BYTE,Mano.relieve())}
  /* lo dibujado con carbón, a la tarjeta */
  tizna(){const g=this.gl;if(!g||!this.D)return;if(this.kw!==this.k.width||!this.T[5]){this.kw=this.k.width;this.textura(5,g.LINEAR)}g.activeTexture(g.TEXTURE5);g.bindTexture(g.TEXTURE_2D,this.T[5]);g.texImage2D(g.TEXTURE_2D,0,g.RGBA8,g.RGBA,g.UNSIGNED_BYTE,this.k)}
  altura(x,y){const X=lim(x*this.zw|0,0,this.zw-1),Y=lim(y*this.zh|0,0,this.zh-1);return this.z[Y*this.zw+X]}
  /* de la pantalla (0..1) a la pared (0..1), y al revés */
  aqui(x,y){const v=this.vista;return[v[0]+x*v[2],v[1]+y*v[3]]}
  pant(x,y){const v=this.vista;return[(x-v[0])/v[2],(y-v[1])/v[3]]}
  /* si el aparato va justo, la luz se calcula con menos puntos */
  marcha(dt){if(dt>200)return;this.dt=mez(this.dt??16,dt,.06);if(this.dt>30&&this.finura>.3&&++this.lento>40){this.finura-=.1;this.lento=0;this.dt=16}else if(this.dt<=30)this.lento=0}
  dibuja(){if(!this.lista)return;const g=this.gl,{cv,D:{W,H},vista:v,foco:F}=this,lw=Math.round(Math.min(cv.width,v[2]*W*1.2)*this.finura),lh=Math.round(lw*cv.height/cv.width);
    if(lw!==this.lw||lh!==this.lh||!this.fb){this.lw=lw;this.lh=lh;this.textura(4,g.LINEAR);g.texImage2D(g.TEXTURE_2D,0,g.RGBA8,lw,lh,0,g.RGBA,g.UNSIGNED_BYTE,null);this.fb??=g.createFramebuffer();g.bindFramebuffer(g.FRAMEBUFFER,this.fb);g.framebufferTexture2D(g.FRAMEBUFFER,g.COLOR_ATTACHMENT0,g.TEXTURE_2D,this.T[4],0)}
    let[P,U]=this.p1;g.useProgram(P);g.activeTexture(g.TEXTURE4);g.bindTexture(g.TEXTURE_2D,null);g.bindFramebuffer(g.FRAMEBUFFER,this.fb);g.viewport(0,0,lw,lh);
    /* esta pasada cubre solo lo que se ve, con la v hacia abajo */
    g.uniform4f(U('E'),v[0],v[1]+v[3],v[2],-v[3]);g.uniform1i(U('Z'),0);g.uniform1i(U('Q'),1);g.uniform2f(U('t'),W,H);g.uniform3fv(U('L'),this.L);g.uniform1f(U('fuerza'),this.fuerza*(F?1:this.viva));g.uniform4f(U('foco'),...F||[0,0,1,0]);g.uniform1f(U('saca'),this.saca);g.drawArrays(g.TRIANGLES,0,3);
    [P,U]=this.p2;g.useProgram(P);g.bindTexture(g.TEXTURE_2D,this.T[4]);g.bindFramebuffer(g.FRAMEBUFFER,null);g.viewport(0,0,cv.width,cv.height);g.uniform4f(U('E'),...v);g.uniform4f(U('V'),...v);
    [['C',2],['O',3],['I',4],['K',5],['M',6],['Q',1]].forEach(([n,i])=>g.uniform1i(U(n),i));g.uniform2f(U('t'),W,H);const lx=this.L[0]*1000/W,ly=this.L[1]*1000/H;g.uniform2f(U('LP'),lx,ly);g.uniform2f(U('P'),...F?[-50,-50]:[lx,ly]);g.uniform3f(U('fue'),...F?[.80,.92,1.0]:[1.30,.60,.205]);g.uniform1f(U('viva'),F?0:this.viva);g.uniform1f(U('vejez'),this.vejez);
    for(let i=0;i<2;i++){const h=this.manos[i];g.uniform4f(U(`mano[${i}]`),...h?h.v:[0,0,1,0]);g.uniform4f(U(`como[${i}]`),...h?[h.l,h.p,h.alto,h.luz||1]:[1,0,0,1])}
   g.uniform1f(U('tiempo'),this.t);g.uniform1f(U('pasa'),calma?0:1);
    g.uniform2f(U('pie'),...F?[-50,-40]:[mez(v[0]+v[2]*.5,lx,.55),v[1]+v[3]*1.5]);g.drawArrays(g.TRIANGLES,0,3)}
}
