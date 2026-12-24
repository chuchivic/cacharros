/* Los cuadros, como prueba: aislar un color, mirar a su vecino y quitar el contrario. */
{
const{NEUTROCSS,hebra,ajusta,anima,alVer,nombre,labDe,crudo,rgbLin,D,G}=Taller,{lim,mez}=Pintura;
/* puntos preparados [x,y] en tanto por uno; quita: [matiz, anchura] de lo que se apaga */
const O={
  sorolla:{p:[[.296,.196],[.752,.37],[.276,.577],[.60,.725],[.45,.162]],quita:[270,62]},
  delacroix:{p:[[.558,.689],[.628,.263],[.504,.716],[.454,.925]],quita:[150,72]},
  vangogh:{p:[[.408,.87],[.324,.025],[.424,.58],[.572,.242]],quita:[285,58],quita2:[92,42]},
  seurat:{p:[[.804,.21],[.48,.444],[.632,.589],[.548,.23]],quita:[290,62],zona:[.7565,.117,.2332,.2344],detalle:'obras/seurat-detalle.jpg'}};
/* nombres más finos que en el taller: en un cuadro casi todo son grises que tiran a algo */
const matiz=l=>{if(l.C>=22)return nombre(l)+(l.L<32?' oscuro':'');const b=l.L>80?'blanco':l.L>58?'gris claro':l.L>24?'gris':'casi negro';if(l.C<2.5)return b;const h=l.h;if(l.C>=9&&l.L<=80&&h>40&&h<105)return'pardo';return b+' que tira a '+(h<20||h>=345?'rosa':h<50?'rojo':h<75?'naranja':h<108?'amarillo':h<200?'verde':h<290?'azul':'violeta')};
const carga=src=>new Promise((ok,no)=>{const i=new Image;i.onload=()=>ok(i);i.onerror=no;i.src=src});
/* la misma foto sin un grupo de colores: conserva claridad y matiz, baja la saturación */
const sin=(im,W,H,[h0,an])=>{const c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(im,0,0,W,H);const d=x.getImageData(0,0,W,H),p=d.data,T=Float32Array.from({length:256},(_,v)=>D(v)),memo=new Map;
  for(let i=0;i<p.length;i+=4){const k=(p[i]>>2)<<12|(p[i+1]>>2)<<6|p[i+2]>>2;let f=memo.get(k);if(f===undefined){const l=labDe([T[p[i]],T[p[i+1]],T[p[i+2]]]),q=Math.abs(((l.h-h0+540)%360)-180);f=lim((an+14-q)/28,0,1);memo.set(k,f)}
    if(f>0){const l=labDe([T[p[i]],T[p[i+1]],T[p[i+2]]]),s=1-f,c=crudo(l.L,l.a*s,l.b*s);for(let j=0;j<3;j++)p[i+j]=G(lim(c[j],0,1))}}x.putImageData(d,0,0);return c};
for(const id in O){const s=document.getElementById(id),o=O[id];alVer(s,async()=>{const cv=s.querySelector('canvas'),voz=s.querySelector('.voz'),mu=s.querySelectorAll('.muestras i'),bt=s.querySelector('.tirar'),Q=s.querySelector('.quita'),Q2=s.querySelector('.quita2'),Z=s.querySelector('.lupa');let im,det;
  try{im=await carga(cv.dataset.img);det=o.detalle?await carga(o.detalle):null}catch{voz.textContent='No se ha podido cargar la imagen.';return}
  const W=1000,H=Math.round(W*im.height/im.width),b=document.createElement('canvas');b.width=W;b.height=H;const bx=b.getContext('2d',{willReadFrequently:true});bx.drawImage(im,0,0,W,H);const px=bx.getImageData(0,0,W,H).data;
  let A,B,AB,k=0,punto=o.p[0],t=0,para=()=>{};const R=.015;
  const media=(x,y,r0,r1)=>{const a=[0,0,0];let n=0;x*=W;y*=H;for(let j=Math.floor(y-r1);j<=y+r1;j++)for(let i=Math.floor(x-r1);i<=x+r1;i++){const q=Math.hypot(i-x,j-y);if(i<0||j<0||i>=W||j>=H||q<r0||q>r1)continue;const z=(j*W+i)*4;for(let c=0;c<3;c++)a[c]+=D(px[z+c]);n++}return a.map(v=>v/(n||1))};
  const vista=()=>{const z=Z?Z.value/100:0;if(!z||!o.zona)return[0,0,1,1];const[a,c,w,h]=o.zona,e=z*z*(3-2*z),n=Math.exp(mez(0,Math.log(w),e)),f=(1-n)/(1-w);return[a*f,c*f,n,mez(1,h,(1-n)/(1-w))]};
  const pinta=()=>{const[c,w,h]=ajusta(cv),[vx,vy,vw,vh]=vista(),dib=q=>{c.drawImage(q,vx*q.width,vy*q.height,vw*q.width,vh*q.height,0,0,w,h)};c.imageSmoothingQuality='high';dib(im);
    if(det&&vw<.7){const[a,e,f,g]=o.zona;c.globalAlpha=lim((.7-vw)/.25,0,1);c.drawImage(det,(a-vx)/vw*w,(e-vy)/vh*h,f/vw*w,g/vh*h);c.globalAlpha=1}
    const u=Q.value/100,u2=Q2?Q2.value/100:0;
    if(u){A??=sin(im,W,H,o.quita);c.globalAlpha=u;dib(A);c.globalAlpha=1}if(u2){if(u){AB??=sin(A,W,H,o.quita2);B??=sin(im,W,H,o.quita2);c.globalAlpha=u2;if(u>.99)dib(AB);else{dib(B);c.globalAlpha=u2*u;dib(AB)}}else{B??=sin(im,W,H,o.quita2);c.globalAlpha=u2;dib(B)}c.globalAlpha=1}
    if(Z&&Z.value>2)return;const x=punto[0]*w,y=punto[1]*h,r=Math.max(9,R*w);
    if(t>0){const g=lim(w*.028,14,28),yy=mez(-g,h+g,t);c.fillStyle=NEUTROCSS;c.beginPath();c.rect(0,0,w,Math.max(0,yy));c.moveTo(x+r,y);c.arc(x,y,r,0,Math.PI*2,true);c.fill('evenodd');if(t<1)hebra(c,[[-20,yy],[w+20,yy]],g,t*300)}
    if(t<1){c.lineWidth=4;c.strokeStyle='#fff';c.beginPath();c.arc(x,y,r+2,0,7);c.stroke();c.lineWidth=1.5;c.strokeStyle='#1d1d1c';c.stroke()}};
  const lee=()=>{const a=media(...punto,0,R*W),v=media(...punto,R*W*1.6,R*W*5),na=matiz(labDe(a)),nv=matiz(labDe(v));mu[0].style.background=rgbLin(a);mu[1].style.background=rgbLin(v);voz.textContent=`Este punto, solo, es ${na}. De media, lo que lo rodea es ${nv}.`};
  const va=a=>{para();para=anima(t,a,1300,v=>{t=v;pinta()},()=>{bt.textContent=a?'Devolver el cuadro':'Tirar de la hebra'})};
  bt.onclick=()=>{if(Z&&Z.value>0){Z.value=0;Z.dispatchEvent(new Event('input'))}va(t>.5?0:1)};
  const elige=p=>{punto=p;if(Z&&Z.value>0){Z.value=0;Z.nextElementSibling.value=''}if(t){para();t=0;bt.textContent='Tirar de la hebra'}lee();pinta()};
  s.querySelector('.otro').onclick=()=>{k=(k+1)%o.p.length;elige(o.p[k])};
  cv.onclick=e=>elige([lim(e.offsetX/cv.clientWidth,.02,.98),lim(e.offsetY/cv.clientHeight,.02,.98)]);
  let q=false;for(const m of[Q,Q2,Z])if(m){const n=()=>{m.nextElementSibling.value=m===Z?(m.value>70?'muy cerca':m.value>2?'cerca':'lejos'):m.value+' %'};n();m.addEventListener('input',()=>{n();if(t&&m!==Z){para();t=0;bt.textContent='Tirar de la hebra'}if(!q){q=true;requestAnimationFrame(()=>{q=false;pinta()})}})}
  lee();new ResizeObserver(pinta).observe(cv)})}
}
