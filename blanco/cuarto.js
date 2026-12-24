/* La habitación del bodegón, con una luz que se mueve. El taller deja la profundidad, las normales y el volumen
   de la escena; aquí se calcula la luz en directo. Cada pincelada toma una sola luz, la de su centro, y por eso
   sigue pareciendo pintada. */
window.Cuarto=(()=>{
const VS=`#version 300 es
in vec2 p;uniform vec4 E;out vec2 u;void main(){vec2 q=p*.5+.5;u=E.xy+vec2(q.x,1.-q.y)*E.zw;gl_Position=vec4(p,0,1);}`;
const LUZ=`#version 300 es
precision highp float;precision highp sampler3D;in vec2 u;out vec4 o;
uniform sampler2D F,NO,Q;uniform sampler3D V;uniform vec3 cam,ad,de,ar,O,T,L,X;uniform float ancho,fuerza;
float vol(vec3 p){vec3 q=(p-O)/T,e=max(max(-q,q-1.),0.)*T;return texture(V,clamp(q,0.,1.)).r*.6-.1+length(e);}
vec3 mira(ivec2 i,vec2 t){vec4 f=texelFetch(F,i,0);float z=3.+12.*(f.r*65280.+f.g*255.)/65535.,v=floor(f.b*255.+.5),id=mod(v,8.),oc=floor(v/8.)/31.;
  vec2 q=(vec2(i)+.5)/t;vec3 d=normalize(ad+de*(q.x-.5)+ar*(.5-q.y)),p=cam+d*z,n=normalize(texelFetch(NO,i,0).rgb*255./127.-128./127.);if(id>3.5)n=vec3(0,0,1);
  vec3 l=L-p;float D=length(l);l/=D;float k=max(dot(n,l),0.);
  if(ancho>0.)k*=2.6*smoothstep(ancho,ancho*.72,acos(clamp(dot(-l,X),-1.,1.)));else k*=fuerza/pow(max(D,.45),2.1);
  if(k>.004){float s=1.,r=.05;vec3 a=p+n*.035;for(int j=0;j<26;j++){vec3 b=a+l*r;float h=vol(b);s=min(s,10.*h/r+.35);if(s<.02||r>D)break;r+=clamp(h,.03,.35);}k*=mix(.03,1.,smoothstep(0.,1.,s));}
  float g=pow(max(dot(n,normalize(l-d)),0.),id>2.5?55.:24.)*(id<1.5?0.:id<2.5?.22:id<3.5?.38:0.)*min(1.,k*2.);
  return vec3(k+.006*oc,g,oc);}
void main(){ivec2 s=textureSize(F,0),i=min(ivec2(u*vec2(s)),s-1);vec3 c=floor(texelFetch(Q,i,0).rgb*255.+.5);ivec2 q=ivec2(c.r+mod(c.b,16.)*256.,c.g+floor(c.b/16.)*256.);
  vec3 r=mira(q,vec2(s))*.6+mira(i,vec2(s))*.4;o=vec4(sqrt(r.x/4.),sqrt(r.y),r.z,1);}`;
const FIN=`#version 300 es
precision highp float;in vec2 u;out vec4 o;uniform sampler2D C,A,I,HC,HA;uniform vec4 H;uniform vec2 t,P;uniform vec3 tinte,amb;uniform float llama,tiempo,asp;
vec3 li(vec3 c){return pow(c,vec3(2.2));}float al(sampler2D s,vec2 q){return texture(s,q).r*3.4;}
float rel(sampler2D s,vec2 q,vec2 e,vec3 L){vec3 n=normalize(vec3(-(al(s,q+vec2(e.x,0))-al(s,q-vec2(e.x,0)))*.42,-(al(s,q+vec2(0,e.y))-al(s,q-vec2(0,e.y)))*.42,1));return .55+.45*min(max(dot(n,L),0.)/L.z,1.9);}
void main(){vec2 e=1./t,v=(P-u)*vec2(asp,1.);vec3 L=normalize(vec3(v/max(length(v),.12)*min(1.,length(v)*2.),.6));
  vec3 l=texture(I,u).rgb;l.xy*=l.xy;l.x*=4.;vec3 a=li(texture(C,u).rgb);float r=rel(A,u,e,L);
  vec2 f=vec2(.012*(H.z-H.x)/.26,.02),k=(u-(H.xy-f))/(H.zw-H.xy+2.*f);
  if(k.x>0.&&k.x<1.&&k.y>0.&&k.y<1.){a=li(texture(HC,k).rgb)*.42;r=rel(HA,k,e/(H.zw-H.xy+2.*f),L);}
  vec3 c=a*(l.x*tinte*r+amb*l.z*(.7+.3*r))+l.y*tinte*vec3(1.,1.05,1.1);c=c/(1.+c*.35);
  if(llama>0.){vec2 q=(u-P)*vec2(asp,1.)/.052;float y=-q.y,on=sin(tiempo*5.+y*2.)*.05*max(y,0.);
    /* cirio */
    float cu=step(abs(q.x),.26)*step(.62,q.y)*step(q.y,7.);vec3 ce=vec3(.75,.52,.27)*(exp(-(q.y-.6)*.9)*.9+.012)*(1.-.5*abs(q.x)/.26);c=mix(c,ce,cu*exp(-max(q.y-3.,0.)*.7));
    c=mix(c,vec3(.01),step(abs(q.x),.035)*step(.2,q.y)*step(q.y,.64));
    float an=.36*sqrt(clamp((y+.55)/.5,0.,1.))*pow(clamp((1.35-y)/1.5,0.,1.),.85),d=abs(q.x-on)-an,ll=smoothstep(.09,-.06,d)*step(-.6,y)*step(y,1.4);
    vec3 fu=mix(vec3(1.,.93,.66),vec3(1.,.62,.18),clamp(y*.75-.1,0.,1.));fu=mix(vec3(.30,.32,.75),fu,smoothstep(-.55,-.1,y));c=mix(c,fu*1.1,ll*llama);
    c+=vec3(1.,.52,.18)*(exp(-length(q)*.75)*.34+exp(-length(q)*.17)*.045)*llama;}
  o=vec4(pow(clamp(c,0.,1.),vec3(1./2.2)),1);}`;
const HUECO={ancha:[.1625,.0948,.4221,.6063],alta:[.1346,.0965,.649,.4617]},TAM={ancha:[1600,1000],alta:[960,1700]};
const cache={};
const imagen=async s=>{let q='escena/'+s;try{const r=await fetch(q);if(r.ok)q=URL.createObjectURL(await r.blob())}catch{}return new Promise((ok,no)=>{const i=new Image;i.onload=()=>ok(i);i.onerror=no;i.src=q})};
const CAM={ancha:{cam:[-.25,2.05,7.4],ad:[-.02278775,-.12466242,-.9919374],de:[.9873938,0,-.02268337],ar:[-.00176735,.61246865,-.07693181],O:[-.67,-.02,.35],T:[3,1.5,2.1],limon:[.28,.306,1.5]},
  alta:{cam:[.05,2.7,8.6],ad:[-.00805059,-.14721077,-.98907238],de:[.40321245,0,-.00328196],ar:[-.00085556,.70626627,-.10511174],O:[-1.33,-.02,.35],T:[3,1.68,2.1],limon:[-.38,.341,1.62]}};
const trae=m=>cache[m]||=Promise.all(['fondo','normal','trazo','volumen','color','relieve'].map(n=>imagen(`${m}-${n}.webp`)).concat(imagen('hoja-dia.webp'),imagen('hoja-relieve.webp')));
class C{
  constructor(cv,o){Object.assign(this,{cv,L:[0,1,2.6],X:[0,0,-1],ancho:0,fuerza:3.4,tinte:[1.05,.62,.27],amb:[0,0,0],llama:0,t:0,al:o.al,recorte:o.recorte});this.gl=cv.getContext('webgl2',{alpha:false,antialias:false});
    if(this.gl)this.prepara();cv.addEventListener('webglcontextlost',e=>{e.preventDefault();this.listo=false});cv.addEventListener('webglcontextrestored',()=>{this.prepara();this.m='';this.mide()});
    new ResizeObserver(()=>this.mide()).observe(cv);this.mide()}
  prepara(){const g=this.gl,pr=f=>{const P=g.createProgram();for(const[t,s]of[[g.VERTEX_SHADER,VS],[g.FRAGMENT_SHADER,f]]){const h=g.createShader(t);g.shaderSource(h,s);g.compileShader(h);if(!g.getShaderParameter(h,g.COMPILE_STATUS))console.error(g.getShaderInfoLog(h));g.attachShader(P,h)}g.bindAttribLocation(P,0,'p');g.linkProgram(P);const u={};return[P,n=>u[n]??=g.getUniformLocation(P,n)]};
    this.p1=pr(LUZ);this.p2=pr(FIN);g.bindBuffer(g.ARRAY_BUFFER,g.createBuffer());g.bufferData(g.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),g.STATIC_DRAW);g.enableVertexAttribArray(0);g.vertexAttribPointer(0,2,g.FLOAT,false,0,0);g.pixelStorei(g.UNPACK_COLORSPACE_CONVERSION_WEBGL,g.NONE)}
  async mide(){const cv=this.cv,W=cv.clientWidth,H=cv.clientHeight;if(!W||!H)return;const d=Math.min(devicePixelRatio||1,1.75),m=!this.recorte&&W/H<.95?'alta':'ancha';
    if(cv.width!==Math.round(W*d)||cv.height!==Math.round(H*d)){cv.width=Math.round(W*d);cv.height=Math.round(H*d)}
    const[w,h]=TAM[m],k=Math.max(W/w,H/h)*1.012,vw=W/w/k,vh=H/h/k;this.vista=[Math.max(.006,Math.min(.994-vw,(m==='alta'?.5:.56)-vw/2)),.006+(.988-vh)*.62,vw,vh];if(this.recorte)this.vista=this.recorte;
    if(m!==this.m){this.m=m;let im;try{im=await trae(m)}catch{return}if(m!==this.m)return;this.c=CAM[m];this.im=im;if(this.gl)this.sube(im,m)}
    if(this.im){this.listo=true;this.al?.()}}
  sube(im,m){const g=this.gl,tx=(u,s,f)=>{g.activeTexture(g.TEXTURE0+u);g.bindTexture(g.TEXTURE_2D,g.createTexture());if(s)g.texImage2D(g.TEXTURE_2D,0,g.RGBA8,g.RGBA,g.UNSIGNED_BYTE,s);for(const q of[g.TEXTURE_MIN_FILTER,g.TEXTURE_MAG_FILTER])g.texParameteri(g.TEXTURE_2D,q,f);for(const q of[g.TEXTURE_WRAP_S,g.TEXTURE_WRAP_T])g.texParameteri(g.TEXTURE_2D,q,g.CLAMP_TO_EDGE)};
    tx(0,im[0],g.NEAREST);tx(1,im[1],g.NEAREST);tx(2,im[2],g.NEAREST);tx(4,im[4],g.LINEAR);tx(5,im[5],g.LINEAR);tx(6,im[6],g.LINEAR);tx(7,im[7],g.LINEAR);
    /* volumen: 80 × 40 × 50, guardado en una lámina de 10 × 5 cortes */
    const c=document.createElement('canvas');c.width=800;c.height=200;const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(im[3],0,0);const D=x.getImageData(0,0,800,200).data,v=new Uint8Array(160000);
    for(let k=0;k<50;k++)for(let j=0;j<40;j++)for(let i=0;i<80;i++)v[(k*40+j)*80+i]=D[(((k/10|0)*40+j)*800+(k%10)*80+i)*4];
    g.activeTexture(g.TEXTURE8);g.bindTexture(g.TEXTURE_3D,g.createTexture());g.pixelStorei(g.UNPACK_ALIGNMENT,1);g.texImage3D(g.TEXTURE_3D,0,g.R8,80,40,50,0,g.RED,g.UNSIGNED_BYTE,v);for(const q of[g.TEXTURE_MIN_FILTER,g.TEXTURE_MAG_FILTER])g.texParameteri(g.TEXTURE_3D,q,g.LINEAR);for(const q of[g.TEXTURE_WRAP_S,g.TEXTURE_WRAP_T,g.TEXTURE_WRAP_R])g.texParameteri(g.TEXTURE_3D,q,g.CLAMP_TO_EDGE);
    const[w,h]=TAM[m],n=m==='alta'?.27:.36;this.lw=Math.round(w*n);this.lh=Math.round(h*n);tx(3,null,g.LINEAR);g.texImage2D(g.TEXTURE_2D,0,g.RGBA8,this.lw,this.lh,0,g.RGBA,g.UNSIGNED_BYTE,null);this.fb=g.createFramebuffer();g.bindFramebuffer(g.FRAMEBUFFER,this.fb);g.framebufferTexture2D(g.FRAMEBUFFER,g.COLOR_ATTACHMENT0,g.TEXTURE_2D,g.getParameter(g.TEXTURE_BINDING_2D),0)}
  /* los colores que se ven ahora mismo, de arriba abajo */
  foto(){this.dibuja();const{cv,gl:g}=this,w=cv.width,h=cv.height,D=new Uint8ClampedArray(w*h*4);if(!g)return{w,h,D:cv.getContext('2d').getImageData(0,0,w,h).data};g.readPixels(0,0,w,h,g.RGBA,g.UNSIGNED_BYTE,D);const f=new Uint8ClampedArray(w*h*4);for(let j=0;j<h;j++)f.set(D.subarray((h-1-j)*w*4,(h-j)*w*4),j*w*4);return{w,h,D:f}}
  /* qué hay en un punto: 0 pared, 1 paño, 2 limón, 3 jarra */
  cosa(x,y){this.toca(x,y);const i=this.im[0],X=Math.min(i.width-1,(this.vista[0]+x*this.vista[2])*i.width|0),Y=Math.min(i.height-1,(this.vista[1]+y*this.vista[3])*i.height|0);return this.dz[(Y*i.width+X)*4+2]&7}
  /* de pantalla (0..1) a la habitación, sobre el plano z, y al revés */
  aqui(x,y,z){const{cam,ad,de,ar}=this.c,u=this.vista[0]+x*this.vista[2]-.5,v=.5-this.vista[1]-y*this.vista[3],d=[0,1,2].map(i=>ad[i]+de[i]*u+ar[i]*v),k=(z-cam[2])/d[2];return cam.map((c,i)=>c+d[i]*k)}
  /* qué se toca al señalar un punto de la pantalla */
  toca(x,y){const i=this.im[0];if(this.mz!==this.m){this.mz=this.m;const c=document.createElement('canvas');c.width=i.width;c.height=i.height;const k=c.getContext('2d',{willReadFrequently:true});k.drawImage(i,0,0);this.dz=k.getImageData(0,0,c.width,c.height).data}
    const u=this.vista[0]+x*this.vista[2],v=this.vista[1]+y*this.vista[3],X=Math.min(i.width-1,u*i.width|0),Y=Math.min(i.height-1,v*i.height|0),n=(Y*i.width+X)*4,{cam,ad,de,ar}=this.c,d=[0,1,2].map(j=>ad[j]+de[j]*(u-.5)+ar[j]*(.5-v)),z=(3+12*(this.dz[n]*256+this.dz[n+1])/65535)/Math.hypot(...d);return cam.map((c,j)=>c+d[j]*z)}
  uv(p){const{cam,ad,de,ar}=this.c,q=p.map((v,i)=>v-cam[i]),D=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],z=D(q,ad);return[D(q,de)/z/D(de,de)+.5,.5-D(q,ar)/z/D(ar,ar)]}
  pant(p){const[u,v]=this.uv(p);return[(u-this.vista[0])/this.vista[2],(v-this.vista[1])/this.vista[3]]}
  dibuja(){if(!this.listo)return;const g=this.gl,{cv,m}=this;if(!g){const x=cv.getContext('2d'),i=this.im[4],v=this.vista;x.drawImage(i,v[0]*i.width,v[1]*i.height,v[2]*i.width,v[3]*i.height,0,0,cv.width,cv.height);if(this.ancho>=1){x.globalCompositeOperation='multiply';x.fillStyle=`rgb(${this.tinte.map((v,j)=>Math.min(255,Math.sqrt(v*.9+this.amb[j])*245|0))})`;x.fillRect(0,0,cv.width,cv.height);x.globalCompositeOperation='source-over';return}const[a,b]=this.pant(this.ancho?this.mira:this.L),R=cv.height*(this.ancho?this.ancho*4:.75),G=x.createRadialGradient(a*cv.width,b*cv.height,0,a*cv.width,b*cv.height,R);G.addColorStop(0,'#c06a20');G.addColorStop(1,'#050302');x.globalCompositeOperation='multiply';x.fillStyle=G;x.fillRect(0,0,cv.width,cv.height);x.globalCompositeOperation='source-over';return}
    const[w,h]=TAM[m],c=this.c;let[P,U]=this.p1;g.useProgram(P);g.bindFramebuffer(g.FRAMEBUFFER,this.fb);g.viewport(0,0,this.lw,this.lh);
    /* esta pasada se guarda con la v hacia abajo, como las demás texturas */
    g.uniform4f(U('E'),0,1,1,-1);[['F',0],['NO',1],['Q',2],['V',8]].forEach(([n,i])=>g.uniform1i(U(n),i));for(const n of['cam','ad','de','ar','O','T'])g.uniform3fv(U(n),c[n]);g.uniform3fv(U('L'),this.L);g.uniform3fv(U('X'),this.X);g.uniform1f(U('ancho'),this.ancho);g.uniform1f(U('fuerza'),this.fuerza);
    g.activeTexture(g.TEXTURE3);const t3=g.getParameter(g.TEXTURE_BINDING_2D);g.bindTexture(g.TEXTURE_2D,null);g.drawArrays(g.TRIANGLES,0,3);g.bindTexture(g.TEXTURE_2D,t3);
    [P,U]=this.p2;g.useProgram(P);g.bindFramebuffer(g.FRAMEBUFFER,null);g.viewport(0,0,cv.width,cv.height);g.uniform4f(U('E'),...this.vista);[['C',4],['A',5],['I',3],['HC',6],['HA',7]].forEach(([n,i])=>g.uniform1i(U(n),i));
    g.uniform4f(U('H'),...HUECO[m]);g.uniform2f(U('t'),w,h);g.uniform2f(U('P'),...this.uv(this.L));g.uniform3fv(U('tinte'),this.tinte);g.uniform3fv(U('amb'),this.amb);g.uniform1f(U('llama'),this.llama);g.uniform1f(U('tiempo'),this.t);g.uniform1f(U('asp'),w/h);g.drawArrays(g.TRIANGLES,0,3)}
}
return C})();
