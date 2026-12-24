/* Tu turno: hacer mentir al color. Los ejercicios de papeles siguen a Josef Albers; colores y dibujo son propios. */
{
const{NEUTRO,NEUTROCSS,GRISCSS,hebra,ajusta,anima,alVer,calma,$,labDe,lin,rgbLin}=Taller,{lienzo,trazo,zona,mano,pincel}=Estudio,{PIG,mezcla,css,lab,azar,lim,mez}=Pintura,C=9;
const lch=(L,c,h)=>rgbLin(lin(L,c,h)),escribe=(e,t)=>{if(e.textContent!==t)e.textContent=t},marca=(g,b)=>{for(const x of g.querySelectorAll('button'))x.setAttribute('aria-pressed',x===b)};
const giro=(a,b)=>Math.abs((a-b+540)%360-180);
const mando=(e,f)=>{let q=false;e.addEventListener('input',()=>{if(!q){q=true;requestAnimationFrame(()=>{q=false;f()})}});return e};
/* memoria de esta visita: solo en el dispositivo */
const lee=k=>{try{return JSON.parse(sessionStorage.getItem(k))}catch{return null}},guarda=(k,v)=>{try{sessionStorage.setItem(k,JSON.stringify(v))}catch{}};
const hilos=lee('color-hilos')||{},alTejer=[];
const teje=(id,cols)=>{hilos[id]=cols||hilos[id]||1;guarda('color-hilos',hilos);alTejer.forEach(f=>f())};

/* papeles para los fondos: ocho colores en claro y en oscuro, y tres neutros */
const PAP=[...[[25,'rojo'],[58,'naranja'],[92,'amarillo'],[140,'verde'],[200,'verde azulado'],[268,'azul'],[310,'violeta'],[350,'rosa']].flatMap(([h,n])=>[[82,h===92?70:34,h,n+' claro'],[h===92?52:34,h===92?50:42,h,n+' oscuro']]),[97,0,0,'blanco'],[55,0,0,'gris'],[10,0,0,'negro']].map(([L,c,h,n])=>({L,c,h,n,css:lch(L,c,h)}));
const P=n=>PAP.find(p=>p.n===n);

/* dos fondos y dos parches: al tirar, los fondos se tapan y los parches se juntan */
function dos(id,{parches,inicio,voz,fin}){const s=$('#'+id);alVer(s,()=>{const cv=s.querySelector('canvas'),g=s.querySelector('.papeles'),lad=s.querySelector('.lados'),v=s.querySelector('.voz'),b=s.querySelector('.tirar'),ot=s.querySelector('.otro');let k=0,F=inicio.map(P),lado=0,t=0,para=()=>{};
  const pinta=()=>{const[c,w,h]=ajusta(cv),M=w/2,l=Math.min(w*.17,h*.34),e=lim(t/.55,0,1),j=lim((t-.55)/.45,0,1),u=j*j*(3-2*j),y=(h-l)/2,th=lim(w*.028,14,28),Y=mez(-th,h+th,e);
    F.forEach((f,i)=>{c.fillStyle=f.css;c.fillRect(i*M,0,M+(i?0:1),h)});
    if(e>0){c.fillStyle=NEUTROCSS;c.fillRect(0,0,w,Math.max(0,Y))}
    parches[k].forEach((q,i)=>{c.fillStyle=lch(...q);c.fillRect(Math.round(mez(M*(i+.5)-l/2,M+(i-1)*l,u)),Math.round(y),Math.round(l),Math.round(l))});
    if(e>0&&e<1)hebra(c,[[-20,Y],[w+20,Y]],th,t*300)};
  const va=a=>{para();para=anima(t,a,2100,x=>{t=x;pinta()},()=>{b.textContent=a?'Devolver los fondos':'Tirar de la hebra';if(a)escribe(v,fin(F))})};
  const elige=i=>{lado=i;marca(lad,lad.children[i]);[...g.children].forEach((x,n)=>x.setAttribute('aria-pressed',PAP[n]===F[lado]))};
  const abre=()=>{if(t){para();t=0;b.textContent='Tirar de la hebra'}};
  g.innerHTML=PAP.map((p,i)=>`<button data-n="${i}" aria-label="${p.n}" title="${p.n}" style="background:${p.css}"></button>`).join('');
  g.onclick=e=>{const x=e.target.closest('button');if(!x)return;abre();F[lado]=PAP[+x.dataset.n];elige(lado);pinta();escribe(v,voz(F));teje(id,[F[0].css,lch(...parches[k][0]),F[1].css])};
  lad.onclick=e=>{const x=e.target.closest('button');if(x)elige(+x.dataset.n)};cv.onclick=e=>{abre();elige(e.offsetX>cv.clientWidth/2?1:0);pinta()};
  b.onclick=()=>va(t>.5?0:1);if(ot)ot.onclick=()=>{k=(k+1)%parches.length;abre();pinta()};
  elige(0);escribe(v,voz(F));new ResizeObserver(pinta).observe(cv)})}

/* 1. un color que parezca dos */
dos('mentir',{parches:[[62,24,75],[60,20,300],[58,18,170]].map(q=>[q,q]),inicio:['gris','gris'],
  voz:([a,b])=>{const dL=Math.abs(a.L-b.L),op=a.c>20&&b.c>20&&giro(a.h,b.h)>110;return a===b?'Con el mismo fondo, dicen lo mismo.':dL>=40&&op?'Uno claro y otro oscuro, y además contrarios. Tu ojo recibe dos empujones.':dL>=40?'El tono ya empuja: sobre claro oscurece, sobre oscuro aclara. Prueba también con dos contrarios.':op?'Los contrarios empujan el color. Prueba también uno claro y otro oscuro.':'Los dos fondos se parecen todavía. Sepáralos más.'},
  fin:([a,b])=>a===b?'Es un solo color. Con fondos distintos, no lo parecería.':'Sin fondos no queda ni la junta. Es un solo color, y lo has hecho mentir tú.'});
/* 2. dos colores que parezcan uno */
dos('igualar',{parches:[[[62,8,150],[56,8,10]]],inicio:['gris','gris'],
  voz:([a,b])=>{const dL=a.L-b.L,v=a.c>20&&giro(a.h,150)<65,r=b.c>20&&giro(b.h,10)<65;return dL<-20?'Al revés: así los separas más. El claro pide fondo claro.':dL<25?'El de la izquierda es más claro y tira a verde. El otro, más oscuro y rosado. Que cada fondo les quite lo que les sobra.':v&&r?'Cada fondo le quita al suyo lo que le sobra. ¿Se parecen más? Decide tu ojo.':'El tono ya va bien. Ahora, un fondo verdoso para el verdoso y uno rojizo para el rosado.'},
  fin:()=>'Ahí está la junta: eran dos. Los fondos los acercaban.'});

/* 3. falsa transparencia */
alVer($('#transparencia'),()=>{const cv=$('#transparencia canvas'),v=$('#transparencia .voz'),b=$('#transparencia .tirar'),r=mando($('#tp-entre'),()=>pon()),l=mando($('#tp-luz'),()=>pon()),A=[84,58,88],B=[46,34,250];let t=0,real=false,para=()=>{};
  const ab=([L,c,h])=>[L,c*Math.cos(h*Math.PI/180),c*Math.sin(h*Math.PI/180)],a=ab(A),z=ab(B);
  /* veladura de verdad: la luz atraviesa las dos capas y cada una se queda con su parte */
  const V=(()=>{const f=p=>Array.from({length:8},(_,i)=>{const k=p[i]/p[8];return 1+k-Math.sqrt(k*k+2*k)}),x=f(mezcla({amarillo:1,ocre:.35,blanco:.5})),y=f(mezcla({cobalto:1,blanco:.55})),q=R=>css(Float32Array.from([...R.map(v=>(1-v)**2/(2*v)),1]));return{a:q(x),b:q(y),x:q(x.map((v,i)=>v*y[i]))}})();
  const cruce=()=>{const u=r.value/100,m=a.map((x,i)=>mez(x,z[i],u));m[0]+=(l.value-50)*.7;return lch(lim(m[0],4,98),Math.hypot(m[1],m[2]),(Math.atan2(m[2],m[1])*180/Math.PI+360)%360)};
  const pinta=()=>{const[c,w,h]=ajusta(cv),x1=w*.38,y1=h*.36,aw=w*.24,ah=h*.28;c.fillStyle='#f1f0ec';c.fillRect(0,0,w,h);
    const papel=(x,y,W,H,q,e=0)=>{c.save();c.shadowColor='rgba(0,0,0,.4)';c.shadowBlur=e*20;c.shadowOffsetY=e*9;c.fillStyle=q;c.fillRect(x,y,W,H);c.restore()};
    papel(w*.09,y1,w*.82,ah,real?V.a:lch(...A));papel(x1,h*.07,aw,h*.86,real?V.b:lch(...B));
    if(t<1||!real){if(!real&&t>0){c.fillStyle=lch(...B);c.fillRect(x1,y1,aw,ah)}papel(x1+t*w*.27,y1-t*h*.25,aw,ah,real?V.x:cruce(),real?0:t)}
    if(!real&&t>0)hebra(c,[[x1+t*w*.27+aw*.5,y1-t*h*.25-2],[x1+t*w*.27+aw*.5,-20]],lim(w*.02,10,18),t*200)};
  const suelta=()=>{para();t=0;b.textContent='Tirar de la hebra'};
  const pon=()=>{real=false;$('#tp-real').setAttribute('aria-pressed',false);if(t)suelta();b.disabled=false;const u=r.value/100,q=(l.value-50)*.7;r.nextElementSibling.value=u<.35?'amarillo':u>.65?'azul':'medio';l.nextElementSibling.value=q>4?'claro':q<-4?'oscuro':'medio';pinta();
    escribe(v,Math.abs(q)>19?(q>0?'Tan claro, parece una luz que cae encima. O un simple recorte.':'Tan oscuro, el cruce pesa como dos vidrios. O se vuelve un agujero.'):u<.12?'Es casi amarillo: el papel amarillo pasa por encima y tapa.':u>.88?'Es casi azul: el azul pasa por encima y tapa.':u<.4?'Se parece más al amarillo. ¿Parece que el amarillo está delante?':u>.6?'Se parece más al azul. ¿Parece que el azul está delante?':'A medio camino, el papel parece dejar pasar la luz. ¿Cuál va delante?');teje('transparencia',[lch(...A),cruce(),lch(...B)])};
  b.onclick=()=>{const n=t>.5?0:1;para();para=anima(t,n,1300,x=>{t=x;pinta()},()=>{b.textContent=n?'Devolver el papel':'Tirar de la hebra';if(n)escribe(v,'No había nada transparente. Era un tercer papel, tan opaco como los otros dos.')})};
  $('#tp-real').onclick=e=>{suelta();real=!real;e.currentTarget.setAttribute('aria-pressed',real);if(!real){pon();return}b.disabled=true;pinta();escribe(v,'Esto sí es una veladura: la luz cruza las dos capas y el cruce siempre queda más oscuro. El papel, en cambio, puede mentir como quiera.')};
  r.nextElementSibling.value=l.nextElementSibling.value='';r.value=8;l.value=50;r.nextElementSibling.value='amarillo';l.nextElementSibling.value='medio';escribe(v,'Es casi amarillo: el papel amarillo pasa por encima y tapa.');new ResizeObserver(pinta).observe(cv)});

/* 4. el borde que se borra */
alVer($('#frontera'),()=>{const s=$('#frontera'),cv=s.querySelector('canvas'),v=s.querySelector('.voz'),b=s.querySelector('.tirar'),g=s.querySelector('.tubos'),PA=[['Rosa y violeta',[66,24,5],[24,318],.24],['Verde y azul',[62,24,165],[24,232],.72],['Naranja y verde',[68,32,62],[32,128],.33]],r=mando($('#fr-tono'),()=>{pinta();habla();teje('frontera',[lch(...PA[n][1]),der()])});let n=0,t=0,para=()=>{};
  /* el punto justo no cae en el centro del mando */
  const Lb=()=>PA[n][1][0]+(r.value/100-PA[n][3])*52,der=(gris)=>lch(Lb(),gris?0:PA[n][2][0],PA[n][2][1]);
  const pinta=()=>{const[c,w,h]=ajusta(cv),A=PA[n][1],th=lim(w*.028,14,28),Y=mez(-th,h+th,t);
    const cara=gris=>{c.fillStyle=lch(A[0],gris?0:A[1],A[2]);c.fillRect(0,0,w,h);c.fillStyle=der(gris);c.beginPath();c.moveTo(w,0);for(let i=0;i<=80;i++){const y=i/80*h;c.lineTo(w*(.5+.13*Math.sin(i/80*Math.PI*5)+.035*Math.sin(i/80*Math.PI*13+1)),y)}c.lineTo(w,h);c.fill()};
    cara(false);if(t>0){c.save();c.beginPath();c.rect(0,0,w,Math.max(0,Y));c.clip();cara(true);c.restore()}if(t>0&&t<1)hebra(c,[[-20,Y],[w+20,Y]],th,t*300);r.nextElementSibling.value=t>.9?Math.abs(Lb()-A[0])<1?'igual':(Lb()>A[0]?'+':'−')+Math.abs(Lb()-A[0]).toFixed(0):''};
  const habla=()=>{const d=Lb()-PA[n][1][0],q=Math.abs(d);escribe(v,t<.5?'Mueve el tono del color derecho hasta que el borde se ablande.':q<1?'Mismo tono: sin color no queda borde. Era la claridad la que lo dibujaba.':q<4?`Casi. El derecho es una pizca más ${d>0?'claro':'oscuro'}.`:`El derecho sigue más ${d>0?'claro':'oscuro'}. Muévelo ahora, sin color, hasta que se borre.`)};
  b.onclick=()=>{const a=t>.5?0:1;para();para=anima(t,a,1500,x=>{t=x;pinta()},()=>{b.textContent=a?'Devolver el color':'Tirar de la hebra';pinta();habla()})};
  g.innerHTML=PA.map((p,i)=>`<button data-n="${i}" aria-pressed="${!i}">${p[0]}</button>`).join('');g.onclick=e=>{const x=e.target.closest('button');if(!x)return;n=+x.dataset.n;marca(g,x);para();t=0;b.textContent='Tirar de la hebra';r.value=[58,38,66][n];pinta();habla()};
  r.value=58;habla();new ResizeObserver(pinta).observe(cv)});

/* 5. la escalera de grises */
alVer($('#escalera'),()=>{const s=$('#escalera'),cv=s.querySelector('canvas'),v=s.querySelector('.voz'),b=s.querySelector('.tirar'),r=mando($('#es-reparto'),()=>{if(t){para();t=0;b.textContent='Tirar de la hebra'}pinta();habla();teje('escalera',['#222','#777','#eee'])});let t=0,para=()=>{};
  const luz=()=>{const g=1+r.value/100*4,a=.02**(1/g),z=.92**(1/g);return Array.from({length:10},(_,i)=>(a+(z-a)*i/9)**g)};
  const pinta=()=>{const[c,w,h]=ajusta(cv),L=luz(),p=w/10,H=h*.64,th=lim(w*.034,15,32),e=lim(t*1.02,0,1);c.fillStyle=NEUTROCSS;c.fillRect(0,0,w,h);
    L.forEach((y,i)=>{const x0=Math.round(i*p),x1=Math.round((i+1)*p);c.fillStyle=rgbLin([y,y,y]);c.fillRect(x0,0,x1-x0,H);const q=y/.92*h*.3;c.fillStyle='#1d1d1c';c.fillRect(x0+p*.2,h-q,p*.6,q)});
    if(e>0){c.fillStyle=NEUTROCSS;c.fillRect(0,0,w*e,H)}hebra(c,[[-20,H*.5],[w+20,H*.5]],th,t*300)};
  const habla=()=>{const g=1+r.value/100*4;r.nextElementSibling.value=g<1.6?'igual luz':'';escribe(v,g<1.6?'Cada peldaño suma la misma luz. Pero el primer salto parece enorme y los últimos casi no se ven.':g<2.4?'Va mejor. Los oscuros todavía saltan demasiado.':g<3.7?'¿Se ven iguales? Mira las barras: la luz crece cada vez más deprisa. Por aquí caen los diez tonos que usaste con Sala.':'Te has pasado: ahora los oscuros se amontonan.')};
  b.onclick=()=>{const a=t>.5?0:1;para();para=anima(t,a,1500,x=>{t=x;pinta()},()=>{b.textContent=a?'Devolver la escalera':'Tirar de la hebra';if(a)escribe(v,'La hebra parecía ir de clara a oscura. Es un solo gris: cambiaban los peldaños.');else habla()})};
  r.value=0;habla();new ResizeObserver(pinta).observe(cv)});

/* 6. salvar el cuadro apagado */
const W=800,H=480,foto=S=>{S.pinta();const c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d'),I=x.createImageData(W,H);for(let i=0;i<W*H*4;i++)I.data[i]=i%4===3?255:S.rgb[i];x.putImageData(I,0,0);return c};
const obra={antes:null,ahora:null,tocada:false};
alVer($('#salvar'),()=>{const[o,h]=document.querySelectorAll('#salvar canvas'),v=$('#sv-voz'),b=$('#sv-tira'),S=lienzo(o,W,H,{fondo:NEUTRO,trama:.4,brillo:.16});
  const NZ=['Cielo','Monte','Casa','Tejado','Suelo'],ven=(x,y)=>x>388&&x<472&&y>248&&y<336;
  const parte=(x,y)=>ven(x,y)?5:x>300&&x<560&&y>205&&y<392?2:y<=205&&y>118&&x>278+(205-y)*.62&&x<582-(205-y)*.62?3:y>378+10*Math.sin(x*.012)?4:y>262+34*Math.sin(x*.0085+.6)+12*Math.sin(x*.031)?1:0;
  const Z=[0,1,2,3,4,5].map(n=>zona(S,(x,y)=>parte(x,y)===n)),libre=zona(S,(x,y)=>!ven(x,y)),caja=Z.map(z=>{let y0=H,y1=0,x0=W,x1=0;for(let i=0;i<W*H;i++)if(z[i]){const x=i%W,y=i/W|0;y0=Math.min(y0,y);y1=Math.max(y1,y);x0=Math.min(x0,x);x1=Math.max(x1,x)}return[x0,x1,y0,y1]});
  const VEN=mezcla({blanco:2.3,ocre:1,sombra:.16,ultramar:.05});
  const TU=[['Azul noche',{ultramar:2,negro:.55,blanco:.35}],['Azul gris',{ultramar:1,sombra:.45,blanco:1.5}],['Violeta',{laca:1.5,ultramar:.55,blanco:.6}],['Verde oscuro',{viridiana:1,sombra:.8,negro:.25}],['Verde claro',{viridiana:.5,amarillo:.6,blanco:1.4}],['Tierra',{sombra:1,bermellon:.2,blanco:.2}],['Rojo',{bermellon:1,laca:.3}],['Amarillo',{amarillo:1,blanco:.5}],['Crema',{blanco:3,ocre:.5}],['Gris',{naranja:.37,ultramar:.63,blanco:1.3}]].map(([n,m])=>[n,mezcla(m)]);
  let tubo=0,t=0,para=()=>{},antes=false,s=1;
  const llena=(n,f)=>{const R=azar(40+n*7+s++),[x0,x1,y0,y1]=caja[n],g=n===5?9:n===3||n===2?16:22,l=n===5?16:n===2||n===3?34:60;S.zona=Z[n];for(let i=0;i<W*H;i++)if(Z[n][i])S.h[i]=0;for(let k=0;k<2;k++)for(let y=y0-6;y<y1+g;y+=g*1.2)for(let x=x0-g;x<x1+g;x+=l*1.5){const a=(R()-.5)*g*.8;trazo(S,f(R()),[[x,y+a],[x+l,y-a*.4],[x+l*2,y+a*.5]],g,1)}for(let i=0;i<W*H;i++)if(Z[n][i])S.h[i]*=.5;S.zona=libre};
  const INI=[{blanco:3,ocre:.62,sombra:.22},{blanco:1.7,ocre:.8,sombra:.42},{blanco:2.5,ocre:.8,sombra:.2},{blanco:1.7,ocre:.7,sombra:.42,bermellon:.06},{blanco:2,ocre:.85,sombra:.33}];
  const inicio=()=>{S.zona=null;S.h.fill(0);INI.forEach((m,n)=>llena(n,q=>mezcla({...m,blanco:m.blanco*(.92+.16*q)})));llena(5,()=>VEN);S.zona=libre;S.sucio(0,0,W,H)};
  const media=n=>{let L=0,b=0,A=0,m=0;const q=new Float32Array(C);for(let y=0;y<H;y+=9)for(let x=0;x<W;x+=9){const i=y*W+x;if(Z[n][i]&&S.h[i]>.02){for(let k=0;k<C;k++)q[k]=S.k[i*C+k];const l=lab(q);L+=l.L;A+=l.a;b+=l.b;m++}}return m?{L:L/m,a:A/m,b:b/m}:{L:88,a:0,b:0}};
  const juzga=()=>{const w=lab(VEN),M=[0,1,2,3,4].map(media),P=[1,.7,2.4,.8,.7],T=P.reduce((x,y)=>x+y),L=M.reduce((x,m,i)=>x+m.L*P[i],0)/T,b=M.reduce((x,m,i)=>x+m.b*P[i],0)/T,d=w.L-L;
    escribe(v,!obra.tocada?'Es de noche y esa ventana está encendida, pero nadie lo diría. Su color no se puede tocar. Lo demás, sí.':M[2].b>45?'La casa es más amarilla que la ventana y se la come. Busca su contrario.':d>24&&b<2?'La ventana se ha encendido, y no la has tocado.':d>24?'Ya hay noche. Ahora prueba con azules o violetas: son el contrario de esa luz.':d>10?'Empieza a despertar. Oscurece un poco más lo que la rodea, sobre todo la casa.':'Sigue apagada: lo que la rodea es casi tan claro como ella.')};
  const guardaObra=()=>{obra.ahora=foto(S);teje('salvar',[0,2,4].map(n=>{const m=media(n);return rgbLin(Taller.crudo(m.L,m.a,m.b))}).concat(css(VEN)))};
  const tapa=()=>{const[c,w,al]=ajusta(h),e=w/W,th=lim(w*.028,14,28),y=mez(-th,al+th,t);if(antes&&obra.antes){c.drawImage(obra.antes,0,0,w,al);return}if(t<=0)return;c.fillStyle=NEUTROCSS;c.beginPath();c.rect(0,0,w,Math.max(0,y));c.rect(389*e,249*e,82*e,86*e);c.fill('evenodd');if(t<1)hebra(c,[[-20,y],[w+20,y]],th,t*300)};
  const abre=()=>{antes=false;$('#sv-antes').setAttribute('aria-pressed',false);para();t=0;b.textContent='Tirar de la hebra';tapa()};
  $('#sv-tubos').innerHTML=TU.map(([n,q],i)=>`<button data-n="${i}" aria-pressed="${!i}"><i style="background:${css(q)}"></i>${n}</button>`).join('');$('#sv-tubos').onclick=e=>{const x=e.target.closest('button');if(x){tubo=+x.dataset.n;marca($('#sv-tubos'),x)}};
  $('#sv-zonas').innerHTML=NZ.map((n,i)=>`<button data-n="${i}">${n}</button>`).join('');$('#sv-zonas').onclick=e=>{const x=e.target.closest('button');if(!x)return;abre();const q=TU[tubo][1];llena(+x.dataset.n,()=>q);S.sucio(0,0,W,H);obra.tocada=true;juzga();guardaObra()};
  $('#sv-antes').onclick=e=>{const a=!antes;abre();antes=a;e.currentTarget.setAttribute('aria-pressed',a);tapa()};
  $('#sv-otra').onclick=()=>{abre();inicio();obra.tocada=false;obra.ahora=null;juzga();alTejer.forEach(f=>f())};
  b.onclick=()=>{const a=t>.5?0:1;if(antes)abre();para();para=anima(t,a,1500,x=>{t=x;tapa()},()=>{b.textContent=a?'Devolver el cuadro':'Tirar de la hebra';if(a)escribe(v,'La misma pintura del principio, punto por punto. Solo han cambiado sus vecinos.');else juzga()})};
  mano(S,{antes:(x,y)=>{if(t||antes)abre();if(ven(x,y)){escribe(v,'Esa no. Es la única que no se toca.');return false}pincel.moja(TU[tubo][1],1.15)},despues:()=>{obra.tocada=true;juzga();guardaObra()}});
  inicio();obra.antes=foto(S);juzga();new ResizeObserver(tapa).observe(h)});

/* 7. el tapiz: una banda por parada; el color entra solo donde se ha tocado algo */
const c=n=>css(PIG[n]),COL={caso:['#1c1c22','#2b3a6b'],encajes:['#5b2140','#e9e4da'],vecinos:[c('ultramar'),c('naranja')],fantasma:[c('bermellon'),c('viridiana')],ley:[c('laca'),c('viridiana'),c('amarillo')],tono:['#eee','#888','#222'],ovillo:[c('amarillo'),c('bermellon'),c('ultramar')],tres:[c('bermellon'),c('amarillo'),c('cobalto')],tabla:[c('laca'),c('naranja'),c('viridiana')],cafe:['#6b4a2f','#c9a27a'],escaparate:[c('cobalto'),c('amarillo')],granada:[c('bermellon'),'#7c8f4a','#e6c27a'],juntos:[c('ultramar'),c('naranja'),c('bermellon')],mezclados:[c('naranja'),c('ultramar')],pizca:[c('naranja'),'#4a3a5c'],paleta:[c('laca'),c('amarillo'),c('viridiana')],acordes:['#55708f','#d98a3d'],roto:[c('cobalto'),c('amarillo')],veladuras:[c('laca'),c('viridiana')],halo:['#1f1d2c',c('bermellon')],sombra:['#f1c07a','#7f8fb8'],sorolla:['#f3efe6','#89a3c4','#b98f5f'],delacroix:['#9c2f22','#2f4a30'],vangogh:['#d8ab2c','#8fa3d6'],seurat:['#3a3560','#e39a5a']};
const IDS=[...Object.keys(COL),'mentir','igualar','transparencia','frontera','escalera','salvar'];
for(const id of Object.keys(COL)){const s=document.getElementById(id),f=()=>{if(!hilos[id])teje(id)};s.addEventListener('click',e=>{if(e.target.closest('button,canvas,input,textarea'))f()});s.addEventListener('input',f)}
alVer($('#tapiz'),()=>{const cv=$('#tz-tela'),q=$('#tz-obra'),v=$('#tapiz .voz'),b=$('#tapiz .tirar');let t=0,para=()=>{},tela=null,sucia=true;
  const urde=(w,h)=>{const d=Math.min(devicePixelRatio||1,2),k=document.createElement('canvas');k.width=w*d;k.height=h*d;const x=k.getContext('2d'),R=azar(12),n=IDS.length,p=Math.max(5,w/90),f=Math.max(3.4,h/n/4),filas=Math.ceil(h/f);x.scale(d,d);x.fillStyle='#c4c3bf';x.fillRect(0,0,w,h);
    for(let i=0;i<w/p;i++){x.fillStyle='#a9a7a1';x.fillRect(i*p+p*.3,0,p*.34,h);x.fillStyle='#ffffff40';x.fillRect(i*p+p*.34,0,p*.1,h)}
    for(let j=0;j<filas;j++){const u=j/filas*n,i=Math.min(n-1,u|0),g=hilos[IDS[i]];if(!g)continue;const cs=Array.isArray(g)?g:COL[IDS[i]],m=(u-i)*cs.length;
      for(let e=-1;e<w/p;e++){if((e+j)&1)continue;const a=Math.min(cs.length-1,Math.max(0,Math.floor(m+(R()-.5)*.5)));x.fillStyle=cs[a];x.beginPath();x.roundRect(e*p+.2,j*f,p*2-.4,f*1.12,f*.5);x.fill();x.fillStyle=`rgba(0,0,0,${.05+R()*.16})`;x.fillRect(e*p+.4,j*f+f*.72,p*2-.8,f*.38);x.fillStyle='rgba(255,255,255,.13)';x.fillRect(e*p+p*.4,j*f+f*.16,p*1.1,f*.2)}}
    return k};
  const pinta=()=>{const[x,w,h]=ajusta(cv);if(!w)return;if(sucia||!tela||tela.w!==w){tela={w,k:urde(w,h)};sucia=false}
    x.globalAlpha=1-lim(t*1.6-.2,0,1);x.drawImage(tela.k,0,0,w,h);x.globalAlpha=1;const A=w*.36*(1-t),g=lim(w*.045,13,24),P=[[w/2,-20]];for(let i=0;i<=160;i++)P.push([w/2+A*Math.sin(i/160*Math.PI*7),i/160*h]);P.push([w/2,h+20]);hebra(x,P,g,t*260)};
  const cuadro=()=>{const[x,w,h]=ajusta(q),f=obra.ahora||obra.antes;if(f)x.drawImage(f,0,0,w,h);else{x.fillStyle='#bdbdbb';x.fillRect(0,0,w,h)}$('#tz-pie').textContent=obra.ahora?'Tu cuadro. La ventana sigue siendo la del principio.':'El cuadro sigue apagado. Puedes volver a salvarlo.'};
  const habla=()=>{const n=IDS.filter(i=>hilos[i]).length;escribe(v,n===IDS.length?'Está entero. Has pasado la hebra por todas las paradas.':n?`Has tejido ${n} de ${IDS.length} bandas. Donde se ve la urdimbre, aún no has tocado nada.`:'El telar está vacío. Vuelve arriba y toca algo: aparecerá aquí.')};
  const todo=()=>{sucia=true;pinta();cuadro();if(t<.5)habla()};let pen=0;alTejer.push(()=>{clearTimeout(pen);pen=setTimeout(todo,120)});
  b.onclick=()=>{const a=t>.5?0:1;para();para=anima(t,a,2400,x=>{t=x;pinta()},()=>{b.textContent=a?'Volver a tejer':'Tirar de la hebra';if(a)escribe(v,'Ha pasado por todos los colores y sale como entró.');else habla()})};
  habla();new ResizeObserver(()=>{pinta();cuadro()}).observe(cv)});
}
