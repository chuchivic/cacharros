/* Abrir la ventana. Dos cuadros con las mismas pinceladas, noche y día, y un mapa que dice con cuánta
   ventana abierta le da el sol a cada punto. Las texturas las pinta taller/ventana.mjs. */
{
const $=s=>document.querySelector(s),calma=matchMedia('(prefers-reduced-motion:reduce)').matches;
const lim=(v,a,b)=>Math.max(a,Math.min(b,v)),mez=(a,b,t)=>a+(b-a)*t;
const FORMA={
  ancha:{w:1600,h:1000,hueco:[.1625,.0948,.4221,.6063],foco:.56,rayo:[.62,.62],puntos:[['El paño al sol',.355,.79],['El paño en sombra',.80,.905],['Junto al limón',.62,.862],['La pared',.40,.70]]},
  alta:{w:960,h:1700,hueco:[.1346,.0965,.649,.4617],foco:.5,rayo:[.24,.62],puntos:[['El paño al sol',.17,.80],['El paño en sombra',.70,.825],['Junto al limón',.42,.832],['La pared',.2,.60]]}};
const cv=$('#cuadro'),esc=$('#escena'),hoja=$('#hoja');
const VS=`#version 300 es
in vec2 p;uniform vec4 E;out vec2 u;void main(){u=E.xy+vec2(p.x*.5+.5,.5-p.y*.5)*E.zw;gl_Position=vec4(p,0,1);}`;
const FS=`#version 300 es
precision highp float;in vec2 u;out vec4 o;
uniform sampler2D N,D,A,S,HN,HD,HA;uniform vec4 V;uniform vec2 t,R;uniform float a,brillo,vela;
vec3 li(vec3 c){return pow(c,vec3(2.2));}
vec3 noche(vec3 c){return pow(li(c),vec3(1.28))*vec3(1.42,1.22,.96)*vela;}
/* relieve con luz rasante: de noche llega de la derecha, de día de la ventana */
float al(sampler2D s,vec2 q){return texture(s,q).r*3.4;}
vec2 luz(sampler2D s,vec2 q,vec2 e,vec3 L){float h=al(s,q);vec3 n=normalize(vec3(-(al(s,q+vec2(e.x,0))-al(s,q-vec2(e.x,0)))*.45,-(al(s,q+vec2(0,e.y))-al(s,q-vec2(0,e.y)))*.45,1));
  float k=max(dot(n,L),0.)/L.z,z=0.;vec2 d=normalize(L.xy)*e;for(int i=1;i<6;i++){float r=float(i)*1.4;z=max(z,al(s,q+d*r)-h-r*L.z);}
  vec3 m=normalize(L+vec3(0,0,1));return vec2((.5+.5*min(k,1.8))*(1.-.35*smoothstep(0.,1.2,z)),max(pow(max(dot(n,m),0.),40.)-pow(m.z,40.),0.));}
void main(){
  float amb=smoothstep(0.,1.,a)*.75+a*.25,w=V.z-V.x,H=V.w-V.y;
  vec3 Ln=normalize(vec3(.8,.25,.5)),Ld=normalize(vec3(-.8,-.5,.5));vec2 e=1./t;
  vec3 no=noche(texture(N,u).rgb),di=li(texture(D,u).rgb);
  vec2 su=texture(S,u).rg;float T=su.r,es=su.g,ab=a*1.12;
  float sol=smoothstep(T-.02,T+.07,ab);
  float m=mix(amb,max(amb*.55,sol),es);m=mix(m,1.,step(.999,a));
  bool hueco=u.x>V.x&&u.x<V.z&&u.y>V.y&&u.y<V.w;
  vec2 rn=luz(A,u,e,Ln),rd=luz(A,u,e,Ld);
  vec3 c=mix(no*rn.x+vec3(1.,.7,.4)*rn.y*.05,di*rd.x+rd.y*.10*(.4+es),m);
  float borde=V.z-a*w*1.02;                       /* canto de la hoja */
  if(hueco)c=di*rd.x*1.12+rd.y*.1;
  /* polvo en el haz: se busca hacia atrás si viene del hueco abierto */
  float q=0.,az=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453),x0=max(borde,V.x);for(int i=0;i<14;i++){vec2 p=u-R*(float(i)+az)/14.*.9;vec2 s=smoothstep(vec2(x0-.012,V.y-.02),vec2(x0+.012,V.y+.02),p)*smoothstep(vec2(V.z+.012,V.w+.02),vec2(V.z-.012,V.w-.02),p);q+=s.x*s.y*(1.-float(i)/18.);}
  if(!hueco)c+=vec3(1.,.93,.78)*q/14.*(.20-.13*a)*smoothstep(0.,.08,a);
  /* hoja */
  vec2 f=vec2(.012*w/.26,.02),h0=vec2(V.x-f.x-a*w*1.02,V.y-f.y),h1=vec2(V.z+f.x-a*w*1.02,V.w+f.y),k=(u-h0)/(h1-h0);
  float so=smoothstep(.10,0.,(k.x-1.))*smoothstep(-.03,.03,k.y)*smoothstep(1.06,1.,k.y)*step(1.,k.x);if(!hueco)c*=1.-.45*so*amb;
  if(k.x>0.&&k.x<1.&&k.y>0.&&k.y<1.){vec2 eh=e/(h1-h0);vec2 n1=luz(HA,k,eh,Ln),d1=luz(HA,k,eh,normalize(vec3(.7,-.4,.5)));
    c=mix(noche(texture(HN,k).rgb)*n1.x*.8+n1.y*vec3(.05,.03,.015),li(texture(HD,k).rgb)*d1.x*.8+d1.y*.06,amb*.92);
    /* rendijas: la luz de fuera se cuela entre las tablas y por el canto */
    float r=0.;for(int i=1;i<4;i++){float x=abs(k.x-float(i)*.25);r+=exp(-x*420.)*1.1+exp(-x*50.)*.09;}
    float tapa=clamp((V.z-V.x-a*w*1.02)/w,0.,1.);float dentro=step(V.x,u.x);r*=dentro*smoothstep(.03,.08,k.y)*smoothstep(.97,.92,k.y)*(.55+.45*sin(k.y*23.+k.x*9.));
    float ca=(1.-k.x)*(h1.x-h0.x)/w;r+=(exp(-ca*110.)*1.4+exp(-ca*16.)*.16)*smoothstep(-.02,.04,k.y)*smoothstep(1.02,.96,k.y)*tapa;
    c+=max(r,0.)*vec3(1.,.86,.62)*(1.-amb*.8);}
  /* resplandor junto al hueco y ojos que se acostumbran */
  vec2 cx=vec2(max(borde,V.x),V.z);vec2 z=vec2(max(max(cx.x-u.x,u.x-cx.y),0.),max(max(V.y-u.y,u.y-V.w),0.)*t.y/t.x);
  float gl=exp(-length(z)*13.)*a*(cx.y-cx.x)/w;c+=vec3(1.,.95,.86)*gl*(.05+brillo*.55);
  c*=1.+brillo*(.5+1.1*gl);
  c=mix(c,vec3(1.,.97,.90),clamp(brillo*.34,0.,.5));
  o=vec4(pow(clamp(c,0.,1.),vec3(1./2.2)),1);}`;
let gl=null,U={},F=null,forma='',img={},a=0,meta=0,brillo=0,vela=1,vista=[0,0,1,1],listo=false,viva=true,abierta=false,tocada=false,datos=null;

/* por fetch y blob: así las texturas valen también dentro de un marco aislado */
const carga=async s=>{let u='escena/'+s;try{const r=await fetch(u);if(r.ok)u=URL.createObjectURL(await r.blob())}catch{}
  return new Promise((ok,no)=>{const i=new Image;i.onload=()=>ok(i);i.onerror=no;i.src=u})};
function motor(){gl=cv.getContext('webgl2',{alpha:false,antialias:false});if(!gl)return;
  const P=gl.createProgram();for(const[t,s]of[[gl.VERTEX_SHADER,VS],[gl.FRAGMENT_SHADER,FS]]){const h=gl.createShader(t);gl.shaderSource(h,s);gl.compileShader(h);if(!gl.getShaderParameter(h,gl.COMPILE_STATUS))console.error(gl.getShaderInfoLog(h));gl.attachShader(P,h)}
  gl.linkProgram(P);gl.useProgram(P);U={};for(const n of['E','V','t','R','a','brillo','vela'])U[n]=gl.getUniformLocation(P,n);
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);const p=gl.getAttribLocation(P,'p');gl.enableVertexAttribArray(p);gl.vertexAttribPointer(p,2,gl.FLOAT,false,0,0);
  ['N','D','A','S','HN','HD','HA'].forEach((n,i)=>gl.uniform1i(gl.getUniformLocation(P,n),i))}
function sube(){if(!gl)return;gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL,gl.NONE);['noche','dia','relieve','sol','hn','hd','hr'].forEach((n,i)=>{gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,img[n]);
  for(const f of[gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,f,gl.LINEAR);for(const f of[gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,f,gl.CLAMP_TO_EDGE)})}
async function elige(){const f=esc.clientWidth/esc.clientHeight<.95?'alta':'ancha';if(f===forma)return;forma=f;
  const n=[f+'-noche.webp',f+'-dia.webp',f+'-relieve.webp',f+'-sol.png','hoja-noche.webp','hoja-dia.webp','hoja-relieve.webp'],r=await Promise.all(n.map(carga));if(f!==forma)return;
  ['noche','dia','relieve','sol','hn','hd','hr'].forEach((k,i)=>img[k]=r[i]);F=FORMA[f];sube();
  datos=['noche','dia'].map(k=>{const c=document.createElement('canvas');c.width=F.w/4;c.height=F.h/4;const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(img[k],0,0,c.width,c.height);return x.getImageData(0,0,c.width,c.height)});
  $('.chips').innerHTML=F.puntos.map((p,i)=>`<button data-i="${i}" aria-pressed="false">${p[0]}</button>`).join('');listo=true;mide()}
function mide(){if(!F)return;const W=esc.clientWidth,H=esc.clientHeight,d=Math.min(devicePixelRatio||1,2);cv.width=Math.round(W*d);cv.height=Math.round(H*d);
  /* cubrir la pantalla; si sobra alto se recorta por arriba y por abajo, y el foco no se pierde */
  const k=Math.max(W/F.w,H/F.h)*1.012,w=W/F.w/k,h=H/F.h/k;vista=[lim(F.foco-w/2,.006,.994-w),.006+(.988-h)*.62,w,h];pide()}
const aPant=(x,y)=>[(x-vista[0])/vista[2]*esc.clientWidth,(y-vista[1])/vista[3]*esc.clientHeight];
function coloca(){const[x0,y0,x1,y1]=F.hueco,d=a*(x1-x0)*1.02,A=aPant(x0-d,y0),B=aPant(x1-d,y1),x=Math.min(A[0],esc.clientWidth-60),w=Math.max(B[0],52)-x;hoja.style.cssText=`left:${x}px;top:${A[1]}px;width:${w}px;height:${B[1]-A[1]}px`}
/* la página entera cambia de luz */
const rgb=(p,q,t)=>'rgb('+p.map((v,i)=>Math.round(mez(v,q[i],t))).join()+')';
function pagina(){const s=document.documentElement.style,t=lim(a*1.15-.05,0,1);s.setProperty('--f',rgb([21,16,11],[219,217,234],t));s.setProperty('--t',t>.45?rgb([20,18,40],[36,34,74],t):rgb([239,224,198],[255,244,225],t))}
function dibuja(){if(!gl){const c=cv.getContext('2d'),v=[vista[0]*F.w,vista[1]*F.h,vista[2]*F.w,vista[3]*F.h,0,0,cv.width,cv.height];c.globalAlpha=1;c.drawImage(img.noche,...v);c.globalAlpha=a;c.drawImage(img.dia,...v);
    const[x0,y0,x1,y1]=F.hueco,kx=cv.width/vista[2],ky=cv.height/vista[3],X=x=>(x-vista[0])*kx,Y=y=>(y-vista[1])*ky;c.globalAlpha=1;c.drawImage(img.dia,x0*F.w,y0*F.h,(x1-x0)*F.w,(y1-y0)*F.h,X(x0),Y(y0),(x1-x0)*kx,(y1-y0)*ky);const d=a*(x1-x0);c.drawImage(a>.5?img.hd:img.hn,X(x0-d),Y(y0),(x1-x0)*kx,(y1-y0)*ky);return}
  gl.viewport(0,0,cv.width,cv.height);gl.uniform4f(U.E,...vista);gl.uniform4f(U.V,...F.hueco);gl.uniform2f(U.t,F.w,F.h);gl.uniform2f(U.R,...F.rayo);gl.uniform1f(U.a,a);gl.uniform1f(U.brillo,brillo);gl.uniform1f(U.vela,vela);gl.drawArrays(gl.TRIANGLES,0,3)}

/* reloj: la madera pesa, la vela tiembla y los ojos tardan en acostumbrarse */
let pid=0,ant=0,t0=0,par=0;const pide=()=>{if(!pid&&viva)pid=requestAnimationFrame(paso)};
function paso(t){pid=0;if(!listo)return;const dt=Math.min(50,t-ant||16);ant=t;t0+=dt;const a0=a;
  if(calma){a=meta;brillo=0;vela=1}else{
    const guiño=!tocada&&a<.05?Math.max(0,Math.sin(t0/900)-.55)*.10:0;
    a+=((tocada?meta:guiño)-a)*(1-Math.exp(-dt/(tocada?95:160)));if(Math.abs(meta-a)<.0008&&tocada)a=meta;
    brillo=lim(brillo*Math.exp(-dt/520)+Math.max(0,a-a0)*1.5,0,1);vela=mez(1+.035*Math.sin(t0/130)+.03*Math.sin(t0/47+1)+.02*Math.sin(t0/310),1,a)}
  if(tocada||calma||(par^=1))dibuja();coloca();if(a!==a0)pagina();
  if(a>.97&&!abierta){abierta=true;$('#luego').classList.remove('mudo');cv.setAttribute('aria-label','El mismo bodegón a la luz de la mañana. Las sombras del paño blanco son azules y violetas.')}
  if(a<.9&&abierta){abierta=false;$('#luego').classList.add('mudo');oculta()}
  if(!calma&&(a<.995||brillo>.003||a!==meta))pide()}
function pon(v){tocada=true;$('#antes').classList.toggle('mudo',v>.02);if(v<=.02)$('#antes').classList.remove('mudo');meta=lim(v,0,1);const p=Math.round(meta*100);hoja.setAttribute('aria-valuenow',p);hoja.setAttribute('aria-valuetext',p<1?'Cerrada':p>98?'Abierta':p+' % abierta');pide()}

/* gesto: el dedo empuja la hoja hacia la izquierda */
let id=null,x0,m0,mov;
const baja=e=>{if(e.button||id!=null||!listo)return;id=e.pointerId;x0=e.clientX;m0=tocada?meta:a;mov=0;try{e.currentTarget.setPointerCapture(id)}catch{}};
const mueve=e=>{if(e.pointerId!==id)return;const w=(F.hueco[2]-F.hueco[0])/vista[2]*esc.clientWidth,d=x0-e.clientX;mov=Math.max(mov,Math.abs(d));if(mov>4){oculta();pon(m0+d/w)}};
const suelta=e=>{if(e.pointerId!==id)return;id=null;if(mov>4){if(meta>.68)pon(1);else if(meta<.05)pon(0)}else if(e.type==='pointerup'&&a>.9)toca(e)};
for(const el of[hoja,cv]){el.addEventListener('pointerdown',baja);el.addEventListener('pointermove',mueve);el.addEventListener('pointerup',suelta);el.addEventListener('pointercancel',suelta)}
hoja.addEventListener('keydown',e=>{const v={ArrowLeft:.08,ArrowUp:.08,ArrowRight:-.08,ArrowDown:-.08,PageUp:.25,PageDown:-.25}[e.key];if(v)pon(meta+v);else if(e.key==='Home')pon(0);else if(e.key==='End')pon(1);else return;e.preventDefault()});
let auto=0;$('#abrir').onclick=()=>{hoja.focus({preventScroll:true});if(calma)return pon(1);const t=performance.now();cancelAnimationFrame(auto);(function f(n){const k=lim((n-t)/4200,0,1);pon(k*k*(3-2*k));if(k<1&&id==null)auto=requestAnimationFrame(f)})(t)};

/* comparar un punto de noche y de día */
const muestra=(D,x,y)=>{const w=D.width,h=D.height,o=[0,0,0];let n=0;for(let j=-3;j<4;j++)for(let i=-3;i<4;i++){const X=lim(Math.round(x*w)+i,0,w-1),Y=lim(Math.round(y*h)+j,0,h-1),k=(Y*w+X)*4;for(let b=0;b<3;b++)o[b]+=D.data[k+b];n++}return o.map(v=>v/n)};
const deNoche=c=>c.map((v,i)=>255*Math.min(1,Math.pow(v/255,2.2*1.28)*[1.42,1.22,.96][i])**(1/2.2));
function nombre([r,g,b]){const M=Math.max(r,g,b),m=Math.min(r,g,b),l=(M+m)/510,c=(M-m)/255;let h=0;if(M>m){h=M===r?(g-b)/(M-m):M===g?2+(b-r)/(M-m):4+(r-g)/(M-m);h=(h*60+360)%360}
  if(l<.13)return'negro';if(l<.2&&c<.12)return'casi negro';
  const t=c<.06&&l>.8?'casi blanco':c<.045?'gris':h<14||h>=335?(l>.55?'rosa':'rojo tierra'):h<30?(l<.35?'pardo rojizo':'naranja'):h<48?(l<.36?'pardo':l>.72?'crema':'ocre'):h<68?(l<.35?'pardo verdoso':'amarillo'):h<165?'verde':h<200?'verde azulado':h<232?'azul':h<275?'violeta':'malva';
  return c<.16&&c>=.045&&l>.35&&!['crema','violeta','malva'].includes(t)?'gris '+({azul:'azulado',verde:'verdoso',rosa:'rosado',amarillo:'amarillento',ocre:'cálido',naranja:'cálido','rojo tierra':'rosado'}[t]||t):t+(l>.72&&t!=='crema'&&t!=='casi blanco'?' claro':'')}
const oculta=()=>{$('#par').classList.add('mudo');document.querySelectorAll('.chips button').forEach(b=>b.setAttribute('aria-pressed',false))};
function compara(x,y){const[X,Y]=aPant(x,y),W=esc.clientWidth,[h0,h1,h2,h3]=F.hueco;if(x>h0&&x<h2&&y>h1&&y<h3){oculta();return}
  const n=deNoche(muestra(datos[0],x,y)),d=muestra(datos[1],x,y),p=$('#par');
  for(const[el,c,t]of[['#pn',n,'De noche'],['#pd',d,'De día']]){const s=$(el);s.style.background='rgb('+c.map(Math.round)+')';s.style.color=c[0]*.3+c[1]*.59+c[2]*.11>125?'#1d1b3d':'#fff5e2';s.textContent=t;const b=document.createElement('b');b.textContent=nombre(c);s.append(b)}
  const cx=lim(X,138,W-138),arriba=Y>esc.clientHeight*.5;p.style.left=cx+'px';p.style.top=(arriba?Y-128:Y+24)+'px';const i=p.querySelector('i').style;i.left=126+X-cx+'px';i.top=arriba?'118px':'-34px';p.classList.remove('mudo');$('#luego p').classList.add('mudo')}
const toca=e=>{const r=cv.getBoundingClientRect();oculta();compara(vista[0]+(e.clientX-r.left)/r.width*vista[2],vista[1]+(e.clientY-r.top)/r.height*vista[3])};
$('.chips').onclick=e=>{const b=e.target.closest('button');if(!b)return;const on=b.getAttribute('aria-pressed')==='true';oculta();if(!on){compara(...F.puntos[b.dataset.i].slice(1));b.setAttribute('aria-pressed',true)}};

motor();cv.addEventListener('webglcontextlost',e=>{e.preventDefault();listo=false});cv.addEventListener('webglcontextrestored',()=>{motor();sube();listo=true;pide()});
/* las texturas se piden al acercarse */
let cercana=false;new IntersectionObserver((e,o)=>{if(e.some(x=>x.isIntersecting)){cercana=true;o.disconnect();elige().catch(()=>{})}},{rootMargin:'1800px 0px'}).observe(esc);
new ResizeObserver(()=>{oculta();if(cercana)elige().catch(()=>{});mide()}).observe(esc);
new IntersectionObserver(e=>{viva=e[0].isIntersecting;pide()}).observe(esc);
window.prueba={pon,fija:v=>{tocada=true;meta=a=v;brillo=0;pagina();pide()},get a(){return a},get listo(){return listo}};
}
