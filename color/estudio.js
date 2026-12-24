/* El óleo, segunda parte: acordes, color roto, veladuras, halo y sombra de color. */
{
const{NEUTRO,NEUTROCSS,hebra,ajusta,anima,alVer,$}=Taller,{lienzo,trazo,zona}=Estudio,{PIG,mezcla,css,lab,lineal,azar,lim,mez}=Pintura;
const C=9,B=8,W=800,H=480,marca=(g,b)=>{for(const x of g.querySelectorAll('button'))x.setAttribute('aria-pressed',x===b)},escribe=(e,t)=>{if(e.textContent!==t)e.textContent=t};
const mando=(s,f)=>{const e=$(s);let q=false;e.addEventListener('input',()=>{if(!q){q=true;requestAnimationFrame(()=>{q=false;f()})}});return e},sale=(e,t)=>{e.nextElementSibling.value=t};
const oye=(g,f)=>{g.onclick=e=>{const b=e.target.closest('button');if(b)f(b.dataset.n,b)}};
const Q=v=>new Float32Array(C).fill(v);
/* color de la tela seca, en una parte */
const imprima=(S,q,dentro)=>{const t=Uint8Array.from({length:B},(_,b)=>{const k=q[b]/q[B];return Math.round(255*Math.sqrt(1+k-Math.sqrt(k*k+2*k)))});for(let y=0;y<S.H;y++)for(let x=0;x<S.W;x++)if(dentro(x,y))S.sec.set(t,(y*S.W+x)*B);S.sucio(0,0,S.W,S.H)};
/* llena una zona con pinceladas tumbadas */
const llena=(S,Z,f,{R=22,paso=27,largo=60,s=1,x0=0,x1=S.W,y0=0,y1=S.H,ang=0}={})=>{const r=azar(s);S.zona=Z;for(let v=0;v<2;v++)for(let y=y0-10;y<y1+20;y+=paso)for(let x=x0-20;x<x1;x+=largo*1.55){const a=(r()-.5)*R*.7,k=ang*largo;trazo(S,f(r()),[[x,y+a-k],[x+largo,y-a*.4],[x+largo*2,y+a*.5+k]],R,1)}S.zona=null};

/* 4. por acordes: el mismo color, con y sin vecinos */
alVer($('#acordes'),()=>{const[o,h]=document.querySelectorAll('#acordes canvas'),S=lienzo(o,W,H,{fondo:NEUTRO,trama:.5,brillo:.35}),M=W/2;
  const N=['pared','mesa','sombra','fruta','ladoOscuro'],TX=['La pared','La mesa','La sombra de la mesa','La luz de la naranja','La sombra de la naranja'],cx=190,cy=235,r=92;
  const parte=(x,y)=>{if(x<0||x>=M-5||y<0)return-1;const d=Math.hypot(x-cx,y-cy);if(d<r)return Math.hypot(x-cx+r*.42,y-cy+r*.5)>r*1.12?4:3;if(((x-cx-62)/128)**2+((y-cy-82)/32)**2<1)return 2;return y<250?0:1};
  const COL=[q=>mezcla({blanco:2.6,ultramar:.75+.25*q,naranja:.3}),q=>mezcla({blanco:4,ocre:.9+.4*q,amarillo:.15}),q=>mezcla({blanco:1.5,ultramar:.75,laca:.42+.1*q,naranja:.28}),q=>mezcla({naranja:1,amarillo:.45+.3*q,blanco:.35*q}),q=>mezcla({naranja:1,ultramar:.3+.1*q,laca:.22})];
  const Z=COL.map((_,i)=>zona(S,(x,y)=>parte(x,y)===i));[0,1,2,3,4].forEach(i=>llena(S,Z[i],COL[i],{s:i+3,x1:M,R:i>1?13:21,paso:i>1?15:25,largo:i>1?26:55,ang:i>2?.35:0,y0:i===1?240:i===2?270:i>2?135:0,y1:i===0?260:i===2?355:i>2?335:H}));
  const K=S.k.slice(),A=S.h.slice(),puestas=new Set,FONDO={blanco:['Blanco',mezcla({blanco:9,ocre:.12})],tierra:['Tierra roja',mezcla({bermellon:1,sombra:1.1,ocre:.8})],gris:['Gris',NEUTRO]};let t=0,para=()=>{},prim='blanco',ultima=null;
  const der=(x,y)=>x>=M+5,tela=()=>imprima(S,FONDO[prim][1],der);tela();
  /* copia punto por punto la pintura del modelo */
  const pon=i=>{if(puestas.has(i))return;puestas.add(i);ultima=i;let hecho=0;const z=Z[i];anima(0,M,650,v=>{const a=Math.floor(hecho),b=Math.floor(v);for(let y=0;y<H;y++)for(let x=a;x<b;x++){const n=y*W+x;if(z[n]){const m=n+M+5;if(x+M+5>=W)continue;S.h[m]=A[n];for(let k=0;k<C;k++)S.k[m*C+k]=K[n*C+k]}}S.sucio(a+M,0,b+M+8,H);hecho=v});
    for(const b of $('#q-partes').children)if(+b.dataset.n===i)b.setAttribute('aria-pressed',true);const n=puestas.size;
    escribe($('#q-voz'),n===1?'Es exactamente el color del modelo. ¿A que no lo parece?':n<5?`Ya hay ${n} colores. Mira cómo cambia el primero que pusiste.`:'Con todos sus vecinos, cada color ocupa su sitio. No has corregido ninguno.');if(n>1)$('#q-sala').hidden=false};
  const tapa=()=>{const[c,w,al]=ajusta(h);if(t<=0)return;const e=w/W,g=lim(w*.028,14,28),y=mez(-g,al+g,t),i=ultima??2,q=[[190+62,235+88,18],[60,430,24],[285,325,17],[150,200,26],[222,285,17]][i]||[285,325,17],P=[[60,70,26],[70,420,26],[285,325,17],[155,200,26],[228,288,17]][i];
    c.fillStyle=NEUTROCSS;c.beginPath();c.rect(0,0,w,Math.max(0,y));for(const d of[0,M+5]){c.moveTo((P[0]+d+P[2])*e,P[1]*e);c.arc((P[0]+d)*e,P[1]*e,P[2]*e,0,Math.PI*2,true)}c.fill('evenodd');if(t<1)hebra(c,[[-20,y],[w+20,y]],g,t*300)};new ResizeObserver(tapa).observe(h);
  const va=a=>{para();para=anima(t,a,1400,v=>{t=v;tapa()},()=>{$('#q-tira').textContent=a?'Destapar':'Tirar de la hebra'})};
  $('#q-tira').onclick=()=>{if(!puestas.size){escribe($('#q-voz'),'Pon antes algún color en tu tela.');return}va(t>.5?0:1);if(t<.5)escribe($('#q-voz'),`${TX[ultima]}, aquí y allí: el mismo color.`)};
  const vacia=()=>{puestas.clear();ultima=null;for(let y=0;y<H;y++)S.h.fill(0,y*W+M+5,(y+1)*W);for(const b of $('#q-partes').children)b.setAttribute('aria-pressed',false);tela();if(t)va(0)};
  $('#q-otra').onclick=()=>{vacia();escribe($('#q-voz'),'Tela limpia. Prueba con otro fondo u otro primer color.')};
  $('#q-fondo').innerHTML=Object.entries(FONDO).map(([k,[n,q]])=>`<button data-n="${k}" aria-pressed="${k===prim}"><i style="background:${css(q)}"></i>${n}</button>`).join('');
  oye($('#q-fondo'),(n,b)=>{prim=n;marca($('#q-fondo'),b);tela();if(t)va(0);escribe($('#q-voz'),puestas.size?'Mismos colores, otro fondo. ¿Han cambiado?':'La tela también es un vecino.')});
  $('#q-partes').innerHTML=TX.map((x,i)=>`<button data-n="${i}" aria-pressed="false">${x}</button>`).join('');oye($('#q-partes'),n=>{if(t)va(0);pon(+n)});
  o.addEventListener('click',e=>{if(t)va(0);let x=e.offsetX/o.clientWidth*W;const y=e.offsetY/o.clientHeight*H;if(x>=M)x-=M+5;const i=parte(x,y);if(i>=0)pon(i)});o.style.cursor='pointer';o.style.touchAction='pan-y'});

/* 5. romper el color */
alVer($('#roto'),()=>{const[o,h]=document.querySelectorAll('#roto canvas'),S=lienzo(o,W,H,{fondo:NEUTRO,trama:.4,brillo:.35}),M=W/2,P=[['Azul y amarillo','cobalto','amarillo',.42],['Carmín y azul','laca','cobalto',.5],['Naranja y azul','naranja','cobalto',.6]],r=mando('#r-lejos',()=>lejos(true));let n=0,L=null;
  const marco=(x,y)=>y>24&&y<H-24&&(x>24&&x<M-14||x>M+14&&x<W-24);
  const pinta=()=>{const[,a,b,p]=P[n],bl=.35,A=mezcla({[a]:1,blanco:bl}),D=mezcla({[b]:1,blanco:bl}),R=azar(7);S.h.fill(0);L=null;
    llena(S,zona(S,(x,y)=>x<M&&marco(x,y)),q=>mezcla({[a]:1-p+.05*q,[b]:p,blanco:bl}),{x1:M,s:5});
    S.zona=zona(S,(x,y)=>x>M&&marco(x,y));
    /* toques sueltos, mitad y mitad, sin repasar */
    const T=[];for(let y=22;y<H;y+=15)for(let x=M+6;x<W;x+=23)T.push([x+R()*9,y+R()*7,(Math.round(x/23)+Math.round(y/15))&1]);for(let i=T.length-1;i;i--){const j=R()*(i+1)|0;[T[i],T[j]]=[T[j],T[i]]}
    for(const[x,y,k]of T){const g=(R()-.5)*8;trazo(S,k?A:D,[[x-11,y+g],[x+13,y-g]],8.5,1.1)}S.zona=null;S.sucio(0,0,W,H);lejos()};
  /* al alejarse, cada punto de la retina promedia la luz de varios toques */
  const lineales=()=>{L=new Float32Array(W*H*3);const T=Float32Array.from({length:256},(_,v)=>{v/=255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4});for(let i=0;i<W*H;i++)for(let k=0;k<3;k++)L[i*3+k]=T[S.rgb[i*4+k]]};
  const tmp=document.createElement('canvas');
  const lejos=habla=>{const u=r.value/100,[c,w,al]=ajusta(h);sale(r,u>.75?'muy lejos':u>.35?'lejos':u?'un paso':'cerca');if(u<=0)return;if(!L){S.pinta();lineales()}
    const f=mez(1,.15,Math.sqrt(u)),d=Math.min(devicePixelRatio||1,2),tw=Math.max(24,Math.round(w*f*d)),th=Math.round(tw*H/W);tmp.width=tw;tmp.height=th;const x=tmp.getContext('2d'),I=x.createImageData(tw,th),G=v=>255*(v<=.0031308?12.92*v:1.055*v**(1/2.4)-.055);
    const sx=W/tw,sy=H/th;for(let j=0;j<th;j++)for(let i=0;i<tw;i++){const x0=i*sx|0,x1=Math.max(x0+1,Math.min(W,(i+1)*sx|0)),y0=j*sy|0,y1=Math.max(y0+1,Math.min(H,(j+1)*sy|0));let a=0,b=0,g=0,m=0;for(let q=y0;q<y1;q++)for(let p=x0;p<x1;p++){const z=(q*W+p)*3;a+=L[z];b+=L[z+1];g+=L[z+2];m++}const z=(j*tw+i)*4;I.data[z]=G(a/m);I.data[z+1]=G(b/m);I.data[z+2]=G(g/m);I.data[z+3]=255}
    x.putImageData(I,0,0);c.fillStyle='#bdbdbb';c.fillRect(0,0,w,al);const W1=tw/d,H1=th/d,X=(w-W1)/2,Y=(al-H1)*.46;c.fillStyle='rgba(0,0,0,.25)';c.fillRect(X+3,Y+4,W1,H1);c.drawImage(tmp,X,Y,W1,H1);
    if(habla){escribe($('#r-voz'),u<.5?'Los toques empiezan a fundirse.':['De lejos, el campo de toques se ve gris verdoso y claro. El de la paleta sigue siendo verde.','De lejos, los toques dan un violeta más claro que el de la paleta.','De lejos, los toques casi se apagan en un gris rosado. Juntos vibran; fundidos, se anulan.'][n]);if(u>.5)$('#r-sala').hidden=false}};
  $('#r-par').innerHTML=P.map((p,i)=>`<button data-n="${i}" aria-pressed="${!i}">${p[0]}</button>`).join('');oye($('#r-par'),(k,b)=>{n=+k;marca($('#r-par'),b);r.value=0;pinta();escribe($('#r-voz'),'De cerca, los toques vibran. ¿Y de lejos?')});
  o.style.touchAction='pan-y';o.style.cursor='default';new ResizeObserver(()=>lejos()).observe(h);pinta();
  Estudio.roto=()=>{S.pinta();lineales();const m=(x0,x1)=>{const v=[0,0,0];let q=0;for(let y=60;y<H-60;y++)for(let x=x0;x<x1;x++,q++)for(let k=0;k<3;k++)v[k]+=L[(y*W+x)*3+k];return v.map(x=>Math.round(255*(1.055*(x/q)**(1/2.4)-.055)))};return[m(60,M-60),m(M+60,W-60)]}});

/* 6. veladuras */
alVer($('#veladuras'),()=>{const o=$('#veladuras canvas'),S=lienzo(o,W,H,{fondo:NEUTRO,trama:.4,brillo:.4}),M=W/2,r=mando('#w-capa',()=>pon(true)),TU={laca:['Carmín','viridiana'],ultramar:['Azul','naranja'],viridiana:['Verde','laca']};let tubo='laca',base='gris';
  /* luz del paño: pliegues */
  const luz=(x,y)=>{x=x>=M?x-M:x;const f=Math.sin(x*.041+Math.sin(y*.011)*1.3)+.45*Math.sin(x*.093-y*.008+1);return lim(.52+.36*f-.12*(y/H),0,1)};
  let forma,TRZ;{const R=azar(4);S.zona=zona(S,x=>Math.abs(x-M)>5);for(let v=0;v<2;v++)for(let x=6;x<M+10;x+=11)for(let y=-10;y<H;y+=62){const l=luz(x,y+30),j=(R()-.5)*6;for(const d of[0,M])trazo(S,Q(lim(l+(R()-.5)*.08,0,1)),[[x+d+j,y],[x+d-j*.4,y+38],[x+d+j*.6,y+76]],9,.9)}S.zona=null;TRZ=new Float32Array(W*H);for(let i=0;i<W*H;i++)TRZ[i]=S.h[i]>0?S.k[i*C]:-1;forma=S.h.slice()}
  /* grosor de la capa nueva: pinceladas anchas, algo desiguales */
  const G=new Float32Array(W*H);{S.h.fill(0);llena(S,zona(S,x=>Math.abs(x-M)>5),()=>Q(.5),{s:8,R:26,paso:30,largo:90});let s=0,n=0;for(let i=0;i<W*H;i++){G[i]=S.h[i];if(G[i]>0){s+=G[i];n++}}for(let i=0;i<W*H;i++)G[i]=G[i]>0?mez(1,G[i]/(s/n),.45):0;S.h.fill(0)}
  const seco=()=>{const con=TU[tubo][1],LUT=Array.from({length:48},(_,i)=>{const l=i/47;return base==='gris'?mezcla({blanco:.12+5*l*l,negro:.8*(1-l)+.05,sombra:.3*(1-l)+.02}):mezcla({[con]:.9,blanco:.05+3.4*l*l,negro:.14*(1-l)})}),k=LUT.map(q=>Uint8Array.from({length:B},(_,b)=>{const z=q[b]/q[B];return Math.round(255*Math.sqrt(1+z-Math.sqrt(z*z+2*z)))}));
    for(let i=0;i<W*H;i++)if(TRZ[i]>=0){S.sec.set(k[lim(TRZ[i]*47,0,47)|0],i*B);S.hs[i]=forma[i]*.5}};
  const pon=habla=>{const u=r.value/100,vel=PIG[tubo].slice(),op=mezcla({[tubo]:1,blanco:.8});vel[B]=.045;sale(r,Math.round(u*100)+' %');
    for(let y=0;y<H;y++)for(let x=0;x<W;x++){const i=y*W+x,g=G[i]*u;if(x<M){S.h[i]=g*.055;S.k.set(vel,i*C)}else{S.h[i]=g*.3;S.k.set(op,i*C)}}S.sucio(0,0,W,H);
    if(habla)escribe($('#w-voz'),u<.12?'Sube la pintura poco a poco.':u<.55?'A la izquierda, los pliegues siguen ahí: la luz entra, rebota en el paño y sale teñida.':base==='gris'?'La veladura se oscurece, pero deja ver el paño. La pintura con blanco lo tapa. Prueba ahora sobre el color contrario.':'Sobre su contrario, la veladura se vuelve honda y casi neutra en las sombras. Con blanco, lo de debajo ya da igual.')};
  $('#w-tubo').innerHTML=Object.entries(TU).map(([k,[n]])=>`<button data-n="${k}" aria-pressed="${k===tubo}"><i style="background:${css(PIG[k])}"></i>${n}</button>`).join('');
  oye($('#w-tubo'),(n,b)=>{tubo=n;marca($('#w-tubo'),b);seco();pon(true)});oye($('#w-base'),(n,b)=>{base=n;marca($('#w-base'),b);seco();pon(true)});o.style.touchAction='pan-y';o.style.cursor='default';seco();pon()});

/* 7. el halo */
alVer($('#halo'),()=>{const o=$('#halo canvas'),S=lienzo(o,W,H,{fondo:NEUTRO,trama:.4,brillo:.3}),X=W/2,Y=H*.5;let halo='no',fondo='oscuro';
  /* se pinta una vez con pinceladas cortas; el trazador solo desordena un poco la distancia a la brasa */
  const D=560,T=new Float32Array(W*H);llena(S,null,q=>Q(q),{s:3,R:15,paso:17,largo:30,ang:.12});
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){const i=y*W+x,j=S.h[i]>0?S.k[i*C]-.5:0,d=Math.hypot(x-X,(y-Y)*1.08);T[i]=lim((d+j*mez(8,34,lim((d-60)/60,0,1)))/D,0,1);if(!(S.h[i]>.15))S.h[i]=.15}
  const pon=()=>{const osc=fondo==='oscuro',F=osc?mezcla({sombra:1,ultramar:.8,negro:.6}):mezcla({blanco:5,ocre:.5,negro:.05}),brasa=PIG.bermellon,nuc=mezcla({bermellon:1,naranja:1.2,amarillo:.3}),col=halo==='rojo'?mezcla({bermellon:1,laca:.35}):mezcla({viridiana:1,blanco:osc?.45:.5});
    const LUT=Array.from({length:256},(_,i)=>{const d=i/255*D,h=halo==='no'||d<62?0:(osc?.62:.24)*Math.exp(-(d-62)/62),q=new Float32Array(C),m=lim((d-56)/9,0,1),n=lim(1-d/46,0,1);for(let b=0;b<C;b++)q[b]=mez(mez(brasa[b],nuc[b],n),mez(F[b],col[b],h),m);return q});
    for(let i=0;i<W*H;i++)S.k.set(LUT[lim(T[i]*255,0,255)|0],i*C);S.sucio(0,0,W,H)};
  const voz=()=>escribe($('#b-voz'),halo==='no'?'Un rojo vivo, pero pegado a la tela.':fondo==='oscuro'?(halo==='rojo'?'Es la receta de Sala: sobre oscuro, la luz tiñe lo que la rodea de su propio color.':'Sala discutía con quienes hacían esto sobre fondos oscuros en nombre de Chevreul. ¿Le das la razón?'):(halo==='rojo'?'Sobre claro, el halo del mismo color ensucia más que ilumina, según Sala. ¿Lo ves así?':'Sobre claro sí: aquí Sala aconseja el contrario, tan suave que nadie lo descubra.'));
  oye($('#b-halo'),(n,b)=>{halo=n;marca($('#b-halo'),b);pon();voz()});oye($('#b-fondo'),(n,b)=>{fondo=n;marca($('#b-fondo'),b);pon();voz()});o.style.touchAction='pan-y';o.style.cursor='default';pon()});

/* 8. la sombra de color: vela y luz de día */
alVer($('#sombra'),()=>{const cv=$('#sombra canvas'),r=mando('#z-vela',()=>pinta()),LZ=[[1,.63,.30],[1,.36,.26],[.42,1,.42],[.45,.62,1]],CONT=['azulada','verdosa','rosada','amarillenta'];let n=0,t=0,para=()=>{};
  const G=v=>Math.round(255*(v<=.0031308?12.92*v:1.055*Math.min(1,v)**(1/2.4)-.055)),col=a=>`rgb(${a.map(G).join()})`,DIA=[.27,.27,.27];
  const pinta=()=>{const[c,w,h]=ajusta(cv),L=LZ[n],k=.68,PAP=L.map((v,i)=>v*k+DIA[i]),VEL=L.map(v=>v*k+.02),u=r.value/100,px=w*.5,py=h*.62,vx=mez(w*.08,w*.92,u),vy=h*.17;sale(r,u<.4?'izquierda':u>.6?'derecha':'centro');
    c.fillStyle=col(PAP);c.fillRect(0,0,w,h);
    /* sombras: del pie del lápiz hacia el lado contrario de cada luz */
    const som=(lx,ly,l,g)=>{const a=Math.atan2(py-ly,px-lx),q=(s,e)=>[px+Math.cos(a)*s-Math.sin(a)*e,py+Math.sin(a)*s*.75+Math.cos(a)*e],p=new Path2D;[[0,-g*.45],[l,-g*.9],[l+g*.8,0],[l,g*.9],[0,g*.45]].forEach((v,i)=>i?p.lineTo(...q(...v)):p.moveTo(...q(...v)));p.closePath();return p};
    const g=w*.035,sv=som(vx,vy,h*.5,g),sd=som(w*1.25-vx*.5,h*.05,h*.42,g);
    c.fillStyle=col(VEL);c.fill(sd);c.fillStyle=col(DIA);c.fill(sv);c.save();c.clip(sd);c.fillStyle=col([.02,.02,.02]);c.fill(sv);c.restore();
    const cen=(()=>{const a=Math.atan2(py-vy,px-vx),s=h*.33;return[px+Math.cos(a)*s,py+Math.sin(a)*s*.75]})();
    if(t>0){const y=mez(-28,h+28,t);c.save();c.beginPath();c.rect(0,0,w,y);c.clip();c.fillStyle='#fff';c.globalAlpha=1;c.fillStyle=NEUTROCSS;c.fillRect(0,0,w,h);c.fillStyle=col(DIA);c.fill(sv);c.restore()}
    /* lápiz de pie y vela */
    const lw=w*.02,al=h*.4;c.fillStyle='#3b3b3a';c.beginPath();c.ellipse(px,py,lw*.8,lw*.35,0,0,7);c.fill();c.fillStyle='#55554f';c.fillRect(px-lw*.7,py-al,lw*.5,al);c.fillStyle='#6d6d66';c.fillRect(px-lw*.2,py-al,lw*.5,al);c.fillStyle='#474742';c.fillRect(px+lw*.3,py-al,lw*.4,al);c.fillStyle='#cdb999';c.beginPath();c.moveTo(px-lw*.7,py-al);c.lineTo(px,py-al-lw*2.2);c.lineTo(px+lw*.7,py-al);c.fill();c.fillStyle='#222';c.beginPath();c.moveTo(px-lw*.22,py-al-lw*1.5);c.lineTo(px,py-al-lw*2.2);c.lineTo(px+lw*.22,py-al-lw*1.5);c.fill();
    if(t<1){c.save();c.globalAlpha=1-t;const b=w*.022;c.fillStyle='#efe9da';c.fillRect(vx-b,vy+b*.2,b*2,h*.15);c.fillStyle='#222';c.fillRect(vx-1,vy-b*.3,2,b*.6);c.fillStyle='#fff3c4';c.beginPath();c.moveTo(vx,vy-b*2.6);c.bezierCurveTo(vx+b*1.3,vy-b,vx+b*.7,vy,vx,vy);c.bezierCurveTo(vx-b*.7,vy,vx-b*1.3,vy-b,vx,vy-b*2.6);c.fill();if(n){c.fillStyle=col(L);c.globalAlpha=.75*(1-t);c.fillRect(vx-b*2,vy-b*3.4,b*4,h*.13+b*2);c.strokeStyle='#0005';c.strokeRect(vx-b*2,vy-b*3.4,b*4,h*.13+b*2)}c.restore()}
    if(t>0&&t<1){const y=mez(-28,h+28,t);hebra(c,[[-20,y],[w+20,y]],lim(w*.028,14,28),t*300)}return cen};
  const b=$('#z-tira'),va=a=>{para();para=anima(t,a,1500,v=>{t=v;pinta()},()=>{b.textContent=a?'Devolver la luz':'Tirar de la hebra';if(a){escribe($('#z-voz'),'Es un gris sin nada de color. Tu ojo lo teñía con el contrario de la vela.');$('#z-mas').hidden=false}})};b.onclick=()=>va(t>.5?0:1);
  oye($('#z-cristal'),(k,x)=>{n=+k;marca($('#z-cristal'),x);if(t)va(0);pinta();escribe($('#z-voz'),`Lo esperado es una sombra ${CONT[n]}. ¿La ves así?`)});
  let d=false;const mueve=e=>{r.value=lim((e.offsetX/cv.clientWidth-.08)/.84,0,1)*100;pinta()};cv.onpointerdown=e=>{d=true;cv.setPointerCapture(e.pointerId);if(t)va(0);mueve(e)};cv.onpointermove=e=>{if(d)mueve(e)};cv.onpointerup=cv.onpointercancel=()=>{d=false};
  new ResizeObserver(pinta).observe(cv)});
}
