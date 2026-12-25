/* Alguien estuvo aquí. Una pared con un bulto, un carbón, una sala de manos y lo que pasa cuando se apaga la antorcha.
   La pared y su luz están en pared.js; las manos y el ocre, en mano.js; el sonido, en eco.js. */
'use strict';
/* ---------- la antorcha ---------- */
const cv=$('#pared'),voz=$('#voz'),punta=$('#punta');let q=[.5,.42],p=[...q],modo='luz',encendida=false,meta=1,pid=0,u=0,n0=0;
const di=t=>{if(voz.textContent!==t)voz.textContent=t};
const S=new Pared(cv,()=>pide());
const pide=()=>{if(!pid&&!document.hidden)pid=requestAnimationFrame(paso)};
const cen=()=>{const{W,H,bis:[x,y,k]}=S.D;return[(x+k*.74)/W,(y+k*.47)/H]};
/* de frente al bulto, el brazo se queda más lejos de la pared; hacia los lados se arrima. Así, de frente, la roca parece lisa.
   Es una trampa a medias: además, S.saca aplana o exagera el relieve y aclara u oscurece las sombras según el lado */
const lado=()=>{const{W,H,bis}=S.D,[x,y]=S.aqui(...p),c=cen(),k=bis[2];return sua(.42,.92,Math.hypot((x-c[0])*W/k,(y-c[1])*H/k*1.25))};
const paso=t=>{pid=0;const dt=Math.min(250,t-u||16);if(dt<13&&!calma)return pide();u=t;if(!S.lista)return;const d=Math.min(dt,60)/1000,D=dt/1000;n0+=d;if(encendida&&!calma)S.marcha(dt);
  if(!F)S.viva=!encendida?0:meta?Math.min(1,S.viva+d/(calma?.3:1.6)):Math.max(0,S.viva-d/(calma?.3:1.1));
  const k=calma&&!F?1:1-Math.exp(-d*1000/(F?1500:85));p=p.map((v,i)=>v+(q[i]-v)*k);
  if(cruce)cruza(D);if(F)final(D);if(!S.lista)return;
  const{W,H}=S.D,[x,y]=S.aqui(...p),j=calma?0:1,manos=S.sala==='manos',la=manos?.5:lado(),z=S.altura(x,y)*.4+.06+(manos?.40:mez(1.05,.36,la));
  /* el fuego no se está quieto: tiembla la fuerza y tiembla el sitio, y con él las sombras */
  const a=n0,f=1+j*(.07*Math.sin(a*9.1)+.05*Math.sin(a*23+1)+.06*Math.sin(a*3.7)+.05*Math.sin(a*14.3+2)),s=S.viva*S.viva*(3-2*S.viva);
  if(!S.foco){S.L=[x*W/1000+j*(.006*Math.sin(a*7.3)+.004*Math.sin(a*17)),y*H/1000-.045+j*(.007*Math.sin(a*6.1+1)+.004*Math.sin(a*19)),z+j*.008*Math.sin(a*8.7)];S.saca=manos?1:mez(.32,1.7,la);S.fuerza=(manos?.46:mez(.98,.50,la))*f*(encendida&&s<1?.4+.6*s:1)}
  S.t=calma?2.4:n0;const mueve=manos&&lleva(d,D);S.dibuja();
  if(encendida&&!F){asa(x,y);cuentame(d,la)}
  if(copia(D)||!calma||mueve||F||cruce||S.viva!==meta&&encendida)pide()};
const asa=(x,y)=>{const[a,b]=S.pant(x,y),e=$('#asa').style;e.left=a*100+'%';e.top=b*100+'%'};
document.addEventListener('visibilitychange',()=>{u=0;pide()});

/* ---------- el carbón ---------- */
/* carbón. Cada trazo son puntos de la pared, [x, y, grueso], en puntos de la imagen */
let mios=[],trazos=mios,vivo=null,ej=null,antes=null;/* antes: lo que había al vaciar, por si se deshace */
const mancha=(T,i)=>{const c=S.k2,a=T[Math.max(0,i-1)],b=T[i],l=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.max(1,Math.ceil(l/2));for(let j=1;j<=n;j++){const f=j/n,x=mez(a[0],b[0],f),y=mez(a[1],b[1],f),r=mez(a[2],b[2],f),z=Math.sin(x*12.9898+y*78.233)*43758.5453,m=z-Math.floor(z);
    c.globalAlpha=.34+.3*m;c.fillStyle='#fff';c.beginPath();c.ellipse((x+(m-.5)*r*.5)*.75,(y+(m*7%1-.5)*r*.5)*.75,r*.75*(.7+.4*m),r*.55*(.7+.4*m),m*3,0,7);c.fill()}};
const limpia=()=>{const c=S.k2;c.globalAlpha=1;c.fillStyle='#000';c.fillRect(0,0,S.k.width,S.k.height)};
const rehaz=()=>{if(S.sala==='manos')return pintaManos();limpia();for(const T of trazos)T.forEach((_,i)=>mancha(T,i));S.tizna();pide()};
/* al girar el móvil cambia la pared: lo dibujado se lleva al bisonte de la otra */
let pm=null;S.nueva=()=>{if(S.sala==='manos'){pintaManos();botones();return}const b=S.D.bis;if(pm&&pm!==b){const f=b[2]/pm[2],v=T=>T.map(([x,y,r])=>[(x-pm[0])*f+b[0],(y-pm[1])*f+b[1],r*f]);mios=mios.map(v);antes&&=antes.map(v);if(ej){ej.quedan=ej.quedan.map(v);trazos=trazos.map(v)}else trazos=mios;vivo=null}pm=b;rehaz();botones()};

/* nuestro ejemplo, sobre el bisonte: ojo, cuerno, y lo justo del contorno. Medidas como en el taller */
const EJ=[[[.215,.30,5],[.17,.26,7],[.135,.20,7],[.135,.14,5],[.16,.105,3]],[[.285,.265,5],[.265,.215,6],[.245,.165,5],[.262,.125,3]],[[.150,.425,6],[.172,.41,8],[.192,.422,6],[.172,.437,6],[.152,.427,5]],
  [[.20,.28,5],[.115,.36,7],[.058,.48,8],[.026,.58,8],[.05,.645,7],[.12,.655,5]],[[.045,.575,5],[.062,.585,5]],[[.12,.655,6],[.155,.72,9],[.19,.785,10],[.235,.795,9],[.28,.71,7],[.32,.64,5]],
  [[.30,.255,7],[.38,.145,10],[.50,.055,12],[.63,.05,11],[.80,.145,8],[1.02,.22,7],[1.22,.22,8],[1.36,.295,9],[1.42,.43,7]],[[1.395,.32,7],[1.455,.40,8],[1.475,.52,8],[1.46,.65,10]],[[.62,.75,6],[.80,.725,9],[1.02,.665,8],[1.16,.655,5]],
  [[.485,.74,7],[.512,.86,8],[.503,.965,8],[.585,.968,7],[.577,.88,7],[.605,.78,6]],[[1.21,.72,6],[1.245,.86,8],[1.25,.968,8],[1.33,.97,7],[1.326,.86,7],[1.305,.76,7],[1.37,.62,6]]];
const suave=T=>{const O=[];for(let i=0;i<T.length-1;i++){const[a,b,c,d]=[T[Math.max(0,i-1)],T[i],T[i+1],T[Math.min(T.length-1,i+2)]];for(let j=0;j<8;j++){const t=j/8;O.push([0,1,2].map(e=>.5*(2*b[e]+(c[e]-a[e])*t+(2*a[e]-5*b[e]+4*c[e]-d[e])*t*t+(3*b[e]-a[e]-3*c[e]+d[e])*t**3)))}}O.push(T.at(-1));return O};
const copia=d=>{if(!ej||!ej.quedan.length)return false;ej.n+=calma?1e9:d*62;while(ej.n>=1&&ej.quedan.length){const T=ej.quedan[0];if(!ej.va){ej.va=[];trazos.push(ej.va)}ej.va.push(T[ej.va.length]);mancha(ej.va,ej.va.length-1);ej.n--;if(ej.va.length===T.length){ej.va=null;ej.quedan.shift();ej.n-=calma?0:7}}S.tizna();
  if(!ej.quedan.length){di('Nosotros vimos un bisonte. Mueve la luz.');return false}return true};

/* ---------- las manos ---------- */
/* las que ya estaban: x, y (en manos, desde el hueco del centro), tamaño, giro, lado, negra y lo que les queda. Nos las hemos inventado. La última, baja y pequeña, es de un niño */
const AJENAS={ancha:[[-1.86,-.52,.95,-.22,1,0,.95],[-1.30,.52,1,.10,-1,0,1],[-.95,-.62,.88,.05,1,1,.62],[.92,-.62,.97,.16,-1,0,.9],[1.68,-.30,.90,-.12,1,0,.55],[1.42,.62,1.02,.30,-1,0,1],[.72,.82,.86,-.10,1,1,.7],[-1.98,.98,.84,-.35,1,0,.45],[-.62,.92,.55,.06,-1,0,1]],
  alta:[[-.80,-1.22,.92,-.14,1,0,.95],[.05,-1.42,.86,.08,-1,0,.6],[.80,-1.05,.96,.18,-1,0,1],[-1.02,-.28,.90,-.26,1,1,.65],[1.03,.0,.92,.22,-1,0,.8],[-.86,.86,1,-.10,1,0,1],[.84,.92,.96,.14,-1,1,.7],[.02,1.13,.55,.05,1,0,1]]};
const mia={x:0,y:0,a:0,l:1,s:1,p:[]};let guardadas=[],velo=null,fondo=null,H=null,niña=null,tic=0,rueda=0,soplando=0,donde=null;
try{const g=JSON.parse(localStorage.getItem('cueva'))?.manos;if(Array.isArray(g))guardadas=g.filter(h=>h&&[h.x,h.y,h.a,h.l,h.s].every(Number.isFinite)&&Array.isArray(h.p)).slice(-6)}catch{}
const guarda=()=>{try{guardadas.length?localStorage.setItem('cueva',JSON.stringify({manos:guardadas})):localStorage.removeItem('cueva')}catch{}};
/* de manos a puntos de la pared, sin que se salga de lo que se ve */
const enPared=h=>{const{W,H:A,pan:[x,y,k]}=S.D,v=S.vista,m=k*.42;return[lim(x+h.x*k,v[0]*W+m,(v[0]+v[2])*W-m),lim(y+h.y*k,v[1]*A+k*.62,(v[1]+v[3])*A-k*.62)]};
const estampa=(c,V,h,f=1)=>{const[x,y]=enPared(h);V.pon(c,x*.75,y*.75,h.a,h.l,f)};
const deLaMano=h=>{const V=new Mano.Velo(S.D.pan[2]*.75,h.s);for(const[x,y]of h.p)V.sopla(x,y);V.tapa();return V};
const pintaManos=()=>{limpia();const c=S.k2,[X,Y,k]=S.D.pan;
  (S.m.endsWith('alta')?AJENAS.alta:AJENAS.ancha).forEach(([x,y,e,a,l,negra,f],i)=>{const V=new Mano.Velo(k*e*.75,i*7+3,negra),r=Mano.azar(i+40);for(let n=0;n<96;n++){const[p,o]=Mano.vuelta(n/96*6.283+r()*.1);V.sopla(p*(1+r()*.16),o*(1+r()*.12))}V.tapa();V.pon(c,(X+x*k)*.75,(Y+y*k)*.75,a,l,f)});
  for(const h of guardadas)estampa(c,deLaMano(h),h,h===guardadas.at(-1)?1:.8);
  fondo??=document.createElement('canvas');fondo.width=S.k.width;fondo.height=S.k.height;fondo.getContext('2d').drawImage(S.k,0,0);
  if(H&&modo==='soplo'){velo=deLaMano(mia);sigue()}else S.tizna();pide()};
/* lo que va cayendo mientras soplas, sobre lo que ya había */
const sigue=()=>{const c=S.k2;c.globalAlpha=1;c.globalCompositeOperation='copy';c.drawImage(fondo,0,0);c.globalCompositeOperation='source-over';estampa(c,velo,mia);S.tizna()};
const giro=()=>{const[x]=S.pant((S.D.pan[0]+mia.x*S.D.pan[2])/S.D.W,0);mia.a=(lim(x,0,1)-.5)*.62;aparta()};
/* la antorcha se hace a un lado para no taparla */
const aparta=()=>{const{W,H:A,pan:[,,k]}=S.D,[x,y]=enPared(mia),[a,b]=S.aqui(...q),dx=a*W-x,dy=b*A-y;if(Math.abs(dx)>k*.62||dy<-k*1.1||dy>k*1.2)return;const s=Math.abs(dx)>k*.2?Math.sign(dx):x>W/2?-1:1,cabe=v=>v>.05&&v<.95;let[c]=S.pant((x+s*k*.74)/W,0);if(!cabe(c))[c]=S.pant((x-s*k*.74)/W,0);q=[lim(c,.05,.95),q[1]]};
/* la mano sigue al dedo, se apoya y se levanta poco a poco. Devuelve si algo se mueve */
const lleva=(d,D)=>{if(!H&&!niña)return false;const k=S.D.pan[2]/1000;let m=false;
  if(H){const s=calma?1:1-Math.exp(-d*9),[x,y]=enPared(mia);H.p+=(H.va-H.p)*s;H.alto+=(H.sube-H.alto)*s;H.x+=(mia.x-H.x)*(calma?1:1-Math.exp(-d*16));H.y+=(mia.y-H.y)*(calma?1:1-Math.exp(-d*16));H.a+=(mia.a-H.a)*s;H.l=mia.l;const b=enPared(H);H.v=[b[0]/1000,(b[1]+(H.cae||0)*380)/1000,k,H.a];if(H.quita){H.cae=(H.cae||0)+D*.9;if(H.p<.02)H=null}m=true}
  if(modo==='soplo'){if(micro)oye();if(soplando>0){soplando-=D;tic+=D;while(tic>.05&&mia.p.length<360){tic-=.05;let s;if(donde)s=donde;else{rueda+=2.43;s=Mano.vuelta(rueda)}s=s.map(v=>Math.round(v*100)/100);mia.p.push(s);velo.sopla(...s)}velo.tapa();sigue();if(mia.p.length>=26&&!bQ.dataset.ya){bQ.dataset.ya=1;di('Cuando quieras, quítala.');botones()}}else soplando=0;Eco.soplo(soplando>0)}
  S.manos=[H,niña].filter(Boolean);return m||soplando>0};

/* soplar de verdad: solo se mide el volumen, y al quitar la mano se suelta el micrófono */
let micro=null;const oye=()=>{const{an,b}=micro;an.getFloatTimeDomainData(b);let s=0;for(const v of b)s+=v*v;s=Math.sqrt(s/b.length);micro.base=Math.min(micro.base*1.002+1e-5,s+.002);if(s>Math.max(.045,micro.base*3)){donde=null;soplando=Math.max(soplando,.16)}};
const suelteMicro=()=>{if(micro){micro.st.getTracks().forEach(t=>t.stop());micro.c.close();micro=null}};
const pideMicro=async()=>{try{const st=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:false,noiseSuppression:false,autoGainControl:false}});if(modo!=='soplo'){st.getTracks().forEach(t=>t.stop());return}const c=new AudioContext,an=c.createAnalyser();an.fftSize=1024;c.createMediaStreamSource(st).connect(an);micro={st,c,an,b:new Float32Array(1024),base:.02};di('Sopla cerca del micrófono. No se graba nada.')}catch{sinMicro=true;di('Sin micrófono. Con el botón también vale.')}botones()};
let sinMicro=!navigator.mediaDevices?.getUserMedia;

/* ---------- lo que dice y los botones ---------- */
const B=Object.fromEntries(['carbon','deshacer','ejemplo','vacia','seguir','pon','aqui','otra','sopla','micro','mueve','quita'].map(n=>[n,$('#'+n)])),bC=B.carbon,bE=B.ejemplo,bQ=B.quita;let anda=0,tl=0,tq=0,ofrece=false,fin=false,vueltas=0,lp=1,hueco=false;
const botones=()=>{const M=S.sala==='manos',luz=modo==='luz',ve={
    carbon:M?modo==='mano':modo!=='paso'&&ofrece,ejemplo:!M&&modo!=='paso'&&ofrece&&(modo==='carbon'||ej||mios.length),deshacer:modo==='carbon'&&!ej,vacia:modo==='carbon'&&!ej&&mios.length,
    seguir:!M&&luz&&ofrece&&(mios.length||ej||tq>45),pon:M&&luz&&hueco,aqui:modo==='mano',otra:modo==='mano',sopla:modo==='soplo',micro:modo==='soplo'&&!sinMicro&&!micro,mueve:modo==='soplo'&&mia.p.length<26,quita:modo==='soplo'&&mia.p.length>=26};
  for(const n in B)B[n].hidden=!ve[n];bC.textContent=!M&&luz?'Coger un carbón':'Coger la antorcha';bE.textContent=ej?'Volver a lo mío':'Ver un ejemplo';B.deshacer.disabled=!mios.length&&!antes;cv.dataset.modo=modo;punta.hidden=modo!=='carbon'||!teclas};
const foca=()=>$('#asa').focus({preventScroll:true});
const coge=m=>{modo=m;teclas=false;if(m==='carbon')di(mios.length?'Lo tuyo sigue ahí.':'Con poco basta. Un ojo, un cuerno, el lomo.');else di('Mueve la luz.');vueltas=0;botones();foca();pide()};
/* sin prisa: primero se busca, luego se sugiere el lado y al final se ofrece el carbón */
const cuentame=(d,la)=>{if(modo!=='luz')return;tq+=d;
  if(S.sala==='manos'){if(!hueco&&(tq>7&&anda>.5||tq>16)){hueco=true;di('Busca un hueco.');botones()}return}
  if(la>.6)tl+=d;
  if(!ofrece){if(tl>5&&anda>.6||tq>26&&anda>.3){ofrece=true;di('Si ves algo, ponle un ojo.');botones();trae(S.m.replace('bulto','manos')).catch(()=>{})}else if(tq>8&&tl<1.5)di('Prueba a alumbrar desde un lado.')}
  /* dibujado algo, la luz vuelve a ponerse de frente: ahora sí se ve */
  else if(!fin&&(mios.length||ej&&!ej.quedan.length)){if((la>.6)!==(lp>.6)){vueltas++}if(vueltas>1&&la<.25){fin=true;di('De frente tampoco se va. Ya no puedes dejar de verlo.')}}
  else if(tq>45&&B.seguir.hidden)botones();lp=la};
bC.onclick=()=>{if(S.sala==='manos'){H.quita=true;H.va=0;coge('luz');return}if(ej&&modo==='luz')vuelve();coge(modo==='luz'?'carbon':'luz')};
const vuelve=()=>{ej=null;trazos=mios;rehaz()};
bE.onclick=()=>{if(ej){vuelve();coge(mios.length?modo:'carbon')}else{const[x,y,k]=S.D.bis;ej={n:0,quedan:EJ.map(T=>suave(T).map(([a,b,r])=>[x+a*k,y+b*k,r*k/590]))};trazos=[];limpia();modo='luz';di('Mira qué poco hace falta.');vueltas=0;fin=false;botones();foca();pide()}};
const deshaz=()=>{if(ej||modo!=='carbon'||!mios.length&&!antes)return;if(mios.length)mios.pop();else{trazos=mios=antes;antes=null}rehaz();botones()};B.deshacer.onclick=deshaz;
B.vacia.onclick=()=>{antes=mios;trazos=mios=[];rehaz();di('La roca, como estaba.');botones()};

/* de una sala a otra se va a oscuras: la luz baja, unos pasos y se abre la siguiente */
let cruce=null;B.seguir.onclick=()=>{modo='paso';di('');botones();meta=0;cruce={t:0};Eco.pasos();foca();pide()};
const cruza=D=>{cruce.t+=D;if(cruce.t<3.4||S.viva>0)return;if(S.sala!=='manos'){S.sala='manos';S.mide();return}if(!S.lista)return;cruce=null;llega()};
const llega=()=>{meta=1;modo='luz';tq=anda=0;p=[.24,.62];q=[.3,.4];di(guardadas.length?'Tu mano sigue ahí.':'Aquí no hay animales.');botones();pide()};
S.falla=()=>{di('La cueva no ha cargado. Vuelve a entrar.');$('#mandos').hidden=false};

B.pon.onclick=()=>{modo='mano';Object.assign(mia,{x:0,y:0,l:1,p:[],s:Math.random()*1e9|0});giro();H={x:.05,y:.7,a:mia.a,p:0,va:1,alto:.6,sube:.32};di('Arrástrala hasta tu sitio.');botones();foca();pide()};
B.otra.onclick=()=>{mia.l*=-1;pide()};
B.aqui.onclick=()=>{modo='soplo';H.sube=0;velo=new Mano.Velo(S.D.pan[2]*.75,mia.s);donde=null;delete bQ.dataset.ya;di('Sopla. O pasa el dedo alrededor de la mano.');botones();foca();pide()};
B.mueve.onclick=()=>{suelteMicro();modo='mano';mia.p=[];soplando=0;Eco.soplo(false);H.sube=.32;S.k2.drawImage(fondo,0,0);S.tizna();di('Arrástrala hasta tu sitio.');botones();pide()};
/* mantener pulsado sopla sin parar; un toque o una tecla, un soplido */
B.sopla.addEventListener('pointerdown',e=>{if(e.button)return;donde=null;soplando=1e9;pide()});for(const n of['pointerup','pointercancel','pointerleave'])B.sopla.addEventListener(n,()=>{if(soplando>1e6)soplando=.35});
B.sopla.onclick=()=>{donde=null;soplando=Math.max(soplando,.9);pide()};
B.micro.onclick=pideMicro;
B.quita.onclick=()=>{suelteMicro();soplando=0;Eco.soplo(false);const h={...mia,p:mia.p.slice()};const{pan:[x,y,k]}=S.D,[a,b]=enPared(mia);h.x=+((a-x)/k).toFixed(3);h.y=+((b-y)/k).toFixed(3);h.a=+h.a.toFixed(3);guardadas=[...guardadas,h].slice(-6);guarda();fondo.getContext('2d').drawImage(S.k,0,0);H.quita=true;H.va=0;H.sube=.5;modo='final';F={t:0,h};di('Ahí está.');botones();foca();pide()};

/* ---------- el final: se acaba la antorcha, pasan los años y entra otra luz, que ya no llevas tú ---------- */
let F=null;const AÑOS=[[17,'Pasan mil años.'],[20.5,'Diez mil.'],[24,'Y otros diez mil.'],[27.5,'']],LUZ2=31;
/* por dónde anda la otra luz: segundo, y sitio de la pantalla o distancia a tu mano (en manos). Pasa a su lado, no la ve, se va y vuelve */
const RUTA=[[0,1.25,.05],[2.6,.72,.24],[4.4,.80,.44],[6.6,'h',.75,-.35],[7.5,'h',.42,.25],[8.6,'h',-1.1,.5],[10.6,-.35,.62],[13.2,-.35,.40],[15.4,'h',-1.15,-.2],[17,'h',-.35,.12],[18.6,'h',0,-.04]];
const sitioRuta=([,a,b,c])=>{const{W,H:A,pan}=S.D;if(a==='h'){const[x,y]=enPared(F.h);return[(x+b*pan[2])/1000,(y+c*pan[2])/1000]}const[x,y]=S.aqui(a,b);return[x*W/1000,y*A/1000]};
const final=D=>{F.t+=D;const t=F.t,h=F.h,j=calma?0:1;let[x,y]=enPared(h);const k=S.D.pan[2];
  /* la antorcha se acerca a tu mano y se apaga, a tirones */
  if(t<15){const[a,b]=S.pant((x+(x>S.D.W/2?-1:1)*k*.72)/S.D.W,(y+k*.42)/S.D.H);if(t>3)q=[lim(a,.05,.95),lim(b,.1,.9)];const f=lim((t-4.5)/10,0,1);S.viva=lim(Math.pow(1-f,.75)*(1-j*.45*f*Math.pow(.5+.5*Math.sin(t*5.3+Math.sin(t*2.1)*2),3))*(1-f*f*.2),0,1);if(t>4.5&&!F.a){F.a=1;di('La antorcha se acaba.')}if(t>11.5&&F.a<2){F.a=2;di('')}return}
  if(!F.n){F.n=1;S.viva=0;Eco.fuego(false);$('main').classList.add('negro')}
  const A=AÑOS.filter(v=>t>=v[0]).at(-1);if(t<LUZ2){if(A)di(A[1]);S.vejez=1;return}
  const r=t-LUZ2;if(!F.l){F.l=1;Eco.chasquido()}
  let i=0;while(i<RUTA.length-2&&RUTA[i+1][0]<=r)i++;const a=sitioRuta(RUTA[i]),b=sitioRuta(RUTA[i+1]),f=sua(RUTA[i][0],RUTA[i+1][0],r),ti=j*(r>18?.35:1);
  const X=mez(a[0],b[0],f)+ti*(.018*Math.sin(r*2.3)+.008*Math.sin(r*6.1)),Y=mez(a[1],b[1],f)+ti*(.015*Math.sin(r*1.9+1)+.007*Math.sin(r*7.3));
  S.foco=[X,Y,mez(.36,.30,sua(16,20,r))*(k/330),lim(r*4,0,1)*(j&&(r>.25&&r<.4||r>12.9&&r<13)?.2:1)];S.L=[X-.5,Y-.36,1.15];S.saca=1;S.fuerza=1.35;
  if(r>20.4&&!F.v){F.v=1;voz.classList.add('niña');di('«Papá, mira».')}
  /* una mano pequeña se acerca a la tuya y se para antes de tocarla */
  if(r>22.5){const e=sua(22.5,27,r),s=x>S.D.W*.62?-1:1;niña={v:[(x+s*mez(.95,.36,e)*k+j*2*Math.sin(r*1.7))/1000,(y+mez(1.9,.40,e)*k+j*2*Math.sin(r*2.3))/1000,k*.62/1000,-s*.30],l:s,p:sua(22.5,23.6,r),alto:.30,luz:2.3}}
  if(r>31&&!F.f){F.f=1;di('');$('#luego').hidden=false;$('main').classList.remove('negro');$('#luego h2').focus({preventScroll:true})}};

const entra=manos=>{encendida=true;$('#entrada').classList.add('fuera');$('#mandos').hidden=false;$('#asa').hidden=false;setTimeout(()=>$('#entrada').hidden=true,calma?0:900);foca();Eco.fuego(true);if(manos){S.sala='manos';modo='paso';meta=0;cruce={t:9};S.mide()}else di('Mueve la antorcha.');pide()};
$('#enciende').onclick=()=>entra(false);$('#ver').onclick=()=>entra(true);$('#ver').hidden=!guardadas.length;
$('#otravez').onclick=()=>location.reload();$('#borra').onclick=e=>{guardadas=[];guarda();e.currentTarget.disabled=true;e.currentTarget.textContent='Borrada'};

/* ---------- el dedo ---------- */
let id=null,que=null,teclas=false,kp=[.5,.45],baja=false;
const sitio=e=>{const r=cv.getBoundingClientRect();return[(e.clientX-r.left)/r.width,(e.clientY-r.top)/r.height]};
const llevaLuz=(x,y)=>{x=lim(x,.02,.98);y=lim(y,.06,.95);anda+=Math.hypot(x-q[0],y-q[1]);q=[x,y];pide()};
/* la mano, a un sitio de la pantalla; y un sitio de la pantalla, visto desde la mano */
const llevaMano=(x,y)=>{const{W,H:A,pan:[X,Y,k]}=S.D,[a,b]=S.aqui(x,y);mia.x=(a*W-X)/k;mia.y=(b*A-Y)/k;const[m,n]=enPared(mia);mia.x=(m-X)/k;mia.y=(n-Y)/k;giro();pide()};
const desdeMano=(x,y)=>{const{W,H:A,pan:[,,k]}=S.D,[a,b]=S.aqui(x,y),[m,n]=enPared(mia),d=[(a*W-m)/k,(b*A-n)/k],c=Math.cos(mia.a),s=Math.sin(mia.a);return[lim((c*d[0]+s*d[1])*mia.l,-1,1),lim(c*d[1]-s*d[0],-1,1)]};
const pon=(x,y,g)=>{const{W,H}=S.D,[a,b]=S.aqui(x,y),P=[a*W,b*H,g*S.D.bis[2]/590],u=vivo.at(-1);if(u){const l=Math.hypot(P[0]-u[0],P[1]-u[1]);if(l<3)return;P[2]=mez(u[2],P[2]*lim(1.15-l/160,.6,1.1),.4);Eco.roce(l)}vivo.push(P);mancha(vivo,vivo.length-1);S.tizna();pide()};
const grueso=e=>e.pointerType==='pen'&&e.pressure?3+11*e.pressure:7.5;
cv.addEventListener('pointerdown',e=>{if(!encendida||id!==null||e.button||modo==='final'||modo==='paso')return;id=e.pointerId;try{cv.setPointerCapture(id)}catch{}const[x,y]=sitio(e),r=cv.getBoundingClientRect(),h=e.pointerType==='touch'?62/r.height:0;teclas=false;punta.hidden=true;
  if(modo==='mano'){que='mano';H.sube=.5;llevaMano(x,y);return}
  /* con el carbón en la mano, la antorcha sigue clavada: si la tocas, la mueves. Soplando no: la tiene demasiado cerca */
  const cerca=modo!=='soplo'&&Math.hypot((x-p[0])*r.width,(y-p[1])*r.height)<(h?46:34);
  if(modo==='luz'||cerca){que=[0,h];llevaLuz(x,y-h)}else if(modo==='soplo'){que='soplo';donde=desdeMano(x,y);soplando=1e9;pide()}else{que=null;vivo=[];mios.push(vivo);pon(x,y,grueso(e))}});
cv.addEventListener('pointermove',e=>{if(!encendida)return;const[x,y]=sitio(e);if(id===null){if(modo==='luz'&&e.pointerType==='mouse')llevaLuz(x,y);return}if(e.pointerId!==id)return;if(que==='mano')llevaMano(x,y);else if(que==='soplo')donde=desdeMano(x,y);else if(que)llevaLuz(x,y-que[1]);else if(vivo)for(const c of e.getCoalescedEvents?.()||[e]){const s=sitio(c);pon(...s,grueso(c))}});
const suelta=()=>{id=null;if(que==='mano'&&H)H.sube=.32;if(que==='soplo')soplando=Math.min(soplando,.12);que=null;if(vivo){if(vivo.length===1){const[x,y,g]=vivo[0];vivo.push([x+2,y+1,g*1.25]);mancha(vivo,1);S.tizna()}vivo=null;if(mios.length===1)di('Coge la antorcha cuando quieras y mira.');botones();pide()}};
for(const n of['pointerup','pointercancel'])cv.addEventListener(n,e=>{if(e.pointerId===id)suelta()});
/* con teclado: flechas para mover; con el carbón, Espacio lo apoya y lo levanta; con la mano, la deja y luego sopla */
$('#asa').addEventListener('keydown',e=>{const D={ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0]}[e.key],si=e.key===' '||e.key==='Enter';
  if(modo==='luz'){if(D){e.preventDefault();llevaLuz(q[0]+D[0]*.03,q[1]+D[1]*.04)}return}
  if(modo==='mano'){if(D){e.preventDefault();const{W,H:A,pan:[X,Y,k]}=S.D,[a,b]=S.pant((X+(mia.x+D[0]*.09)*k)/W,(Y+(mia.y+D[1]*.09)*k)/A);llevaMano(a,b)}else if(si){e.preventDefault();B.aqui.click()}return}
  if(modo==='soplo'){if(si){e.preventDefault();B.sopla.click()}return}
  if(modo!=='carbon')return;
  const c=()=>{punta.hidden=false;punta.style.left=kp[0]*100+'%';punta.style.top=kp[1]*100+'%';punta.classList.toggle('baja',baja)};
  if(D){e.preventDefault();teclas=true;const f=innerHeight/innerWidth;kp=[lim(kp[0]+D[0]*.012*Math.min(1,f*1.4),.02,.98),lim(kp[1]+D[1]*.014,.04,.95)];if(baja&&vivo)pon(...kp,7.5);c()}
  else if(si){e.preventDefault();teclas=true;baja=!baja;if(baja){vivo=[];mios.push(vivo);pon(...kp,7.5)}else suelta();c()}});
$('#asa').addEventListener('blur',()=>{if(baja){baja=false;suelta()}punta.hidden=true});
addEventListener('keydown',e=>{if((e.key==='z'||e.key==='Z')&&!e.altKey&&!vivo){e.preventDefault();deshaz()}});
addEventListener('pagehide',suelteMicro);
if(!S.gl){$('#enciende').hidden=$('#ver').hidden=true;$('#lema').textContent='Este navegador no puede encender la antorcha: le falta WebGL2.'}
/* para mirar por dentro */
window.pruebaC={S,ir:(x,y)=>{q=[x,y];p=[x,y];pide()},salta:t=>{F.t=t;pide()},sala:()=>B.seguir.onclick(),get modo(){return modo},get mios(){return mios},get mia(){return mia},get F(){return F}};
