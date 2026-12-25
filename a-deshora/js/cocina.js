/* La cocina: el mapa de horas, los gestos y lo que se dice.
   El mapa (des) guarda, para cada casilla del cuadro, cuántas horas va adelantada o atrasada respecto a ahora. Así, lo que no tocas sigue en hora solo. */
'use strict';
{
const lz=$('#lienzo'),cuadro=$('#cuadro'),pincel=$('#pincel'),eh=$('#hora'),voz=$('#voz'),dice=$('#dice'),bd=$('#deshacer'),be=$('#enhora'),raiz=document.documentElement;
/* por formato: radio del pincel y horas que caben en un paseo de lado a lado, las dos en anchos del cuadro */
const MODO={ancha:{R:.082,K:15},alta:{R:.105,K:17}},TOPE=40;
const C=new Cuadro(lz);let modo='',D,MH=0,des,antes,peso,pila=[],vuelta=null,listo=false,t0=0,ultimo=0,tocado=false,demo=null,corto=0;
const fijo=/[?&]hora=(\d+(?:\.\d+)?)/.exec(location.search),nace=performance.now();/* ?hora=7.2 para probar */
const ahora=()=>{if(fijo)return+fijo[1]+(performance.now()-nace)/36e5;const d=new Date;return d.getHours()+d.getMinutes()/60+d.getSeconds()/3600},mod=h=>((h%24)+24)%24;
const cifra=h=>{const m=Math.floor(mod(h)*60+1e-6);return(m/60|0)+':'+String(m%60).padStart(2,'0')},las=h=>(mod(h)>=1&&mod(h)<2?'la ':'las ')+cifra(h),Las=h=>{const s=las(h);return s[0].toUpperCase()+s.slice(1)},son=h=>mod(h)>=1&&mod(h)<2?'Es':'Son';
const dia=o=>{const d=Math.floor((ahora()+o)/24);return d===0?'':d===1?'mañana':d===-1?'ayer':d>1?'pasado mañana':'anteayer'};
const en=(x,y)=>des[lim(y*MH|0,0,MH-1)*MW+lim(x*MW|0,0,MW-1)];

/* ---------- lo que se dice ---------- */
let ta=0,espera=0,dicho=new Set,cola=null;
const di=(s,dura=1700)=>{clearTimeout(cola);const t=performance.now();if(t<ta){cola=setTimeout(di,ta-t,s,dura);return}ta=t+dura;if(voz.textContent===s)return;voz.textContent=s;voz.classList.remove('cambia');void voz.offsetWidth;voz.classList.add('cambia')};
/* lo que no corre prisa: no pisa nada */
const comenta=s=>{if(performance.now()>ta)di(s,500)};
const unavez=(k,s,d)=>{if(dicho.has(k))return false;dicho.add(k);di(s,d);return true};

/* ---------- qué hay a la vista: se mira la hora de unos cuantos puntos de cada cosa ---------- */
const capa=h=>{const H=D.horas;h=mod(h);let k=H.length-1;for(let i=0;i<H.length;i++)if(h>=H[i])k=i;const s=k===H.length-1?24:H[k+1];return(h-H[k])/(s-H[k])>.5?(k+1)%H.length:k};
const trozo=c=>{const[x0,y0,x1,y1]=c.c,t=ahora();let n=0;for(const u of[.25,.5,.75])for(const v of[.2,.5,.8])n+=c.h.includes(capa(t+en(mez(x0,x1,u),mez(y0,y1,v))));return n};
const vista=c=>trozo(c)>=6;
let gatos=-1,tuvo='',feliz=false;
const NG=['','','Dos gatos. Es el mismo.','Tres gatos. Sigue siendo el mismo.','Cuatro gatos. El mismo, con la misma hambre.','Cinco gatos y ni uno ha recogido la mesa.','Seis gatos. Uno por cada rato del día. No hay más.'];
const PAR={abrigos:'Los dos abrigos. Cuando cuelga uno, el otro está en la calle.',tazas:'Las dos tazas. Nunca han desayunado a la vez.',papel:'La nota y el plato tapado. Así se hablan.'},FALTA={abrigos:'los abrigos',tazas:'las tazas',papel:'la nota y el plato'};
const mira=()=>{if(!listo||demo)return;const H=new Set,G=[];for(const c of D.cosas)if(vista(c))c.q==='gato'?G.push(c):H.add(c.q);
  const pares=[];if(H.has('azul')&&H.has('amarillo'))pares.push('abrigos');if(H.has('tazaA')&&H.has('tazaB'))pares.push('tazas');if(H.has('nota')&&H.has('plato'))pares.push('papel');
  const clave=pares.join(),nuevo=pares.filter(p=>!tuvo.includes(p));tuvo=clave;
  if(pares.length===3&&!feliz){feliz=true;ta=0;di('Los dos abrigos, las dos tazas, la nota y el plato. Así sería si coincidieran.',9000);if(!calma.matches){onda=0}Sonido.todo();navigator.vibrate?.([12,90,12,90,30]);gatos=G.length;antesV=H;return}
  if(pares.length<3)feliz=false;
  if(nuevo.length){const p=nuevo[0];
    if(p==='abrigos'&&Math.abs(mod(ahora()+en(...centro('azul')))-7.17)<.3&&Math.abs(mod(ahora()+en(...centro('amarillo')))-7.17)<.3){dicho.add('710');di('Las 7:10. Uno llega y el otro se va. Coinciden seis minutos al día.',4500)}
    else if(pares.length===2){const f=Object.keys(PAR).find(k=>!pares.includes(k));di(PAR[p]+' Ya solo faltan '+FALTA[f]+'.',4000)}
    else di(PAR[p],3800)}
  else if(G.length!==gatos&&gatos>=0){if(G.length>1&&(G.length>gatos||!dicho.has('g'+G.length))){dicho.add('g'+G.length);di(NG[G.length],2800)}
    else if(!G.length&&D.cosas.some(c=>c.q==='gato'&&trozo(c)>2))unavez('medio','Medio gato. El otro medio sigue en otra hora.',2800);
    else if(!G.length)unavez('sin','Ahora no hay gato. Tiene sus cosas.',2600);
    else if(G.length===1&&gatos===0){const h=mod(ahora()+en(G[0].x,G[0].y));if(h>16.9&&h<19.4)unavez('puerta','El gato mira la puerta. Sabe quién viene.',3200);else if(h<5.8||h>23.8)unavez('mesa','De madrugada la mesa es suya.',3000);else if(h>7.4&&h<10.4)unavez('ventana','El gato mira la calle. Trabaja de eso.',3000)}}
  else if(H.has('nota')&&!antesV.has('nota'))unavez('nota','Una nota en la mesa. No es para ti.',3000);
  else if(H.has('plato')&&!antesV.has('plato'))unavez('plato','Un plato tapado. Alguien se ha acordado de alguien.',3200);
  gatos=G.length;antesV=H};
let antesV=new Set,onda=-1;
const centro=q=>{const c=D.cosas.find(c=>c.q===q);return[c.x,c.y]};

/* ---------- el mapa ---------- */
const lleno=()=>{let m=0;for(const v of des)m=Math.max(m,Math.abs(v));return m>.02};
const botones=()=>{bd.disabled=!pila.length;be.disabled=!lleno()};
/* cuánta cocina está de noche, amaneciendo o de día: de ahí salen los grillos y el color de la pared */
const ambiente=()=>{let n=0,a=0,d=0,t=ahora();for(let i=0;i<des.length;i+=3){const h=mod(t+des[i]);if(h<5.7||h>21.2)n++;else if(h<9.5)a++;if(h>7&&h<20)d++}const k=des.length/3;Sonido.ambiente(n/k,a/k,d/k);
  const m=[[14,34,50],[18,50,58],[26,66,72]],o=n/k,q=d/k,c=[0,1,2].map(i=>Math.round(m[1][i]+(m[0][i]-m[1][i])*o+(m[2][i]-m[1][i])*q*.6));raiz.style.setProperty('--f',`rgb(${c})`)};
const guarda=()=>{pila.push(des.slice());if(pila.length>40)pila.shift()};
/* un gesto coge la hora que hay donde empieza y la va estirando */
let G=null;
const empieza=(x,y)=>{acaba();if(vuelta){vuelta.fin()}guarda();antes=des.slice();peso=new Float32Array(des.length);G={h0:en(x,y),h:en(x,y),x,y,q:Math.floor((ahora()+en(x,y))*4),movido:0}};
const pon=(x,y,h)=>{const{R}=MODO[modo],a=D.W/D.H,j0=Math.max(0,Math.floor((y-R*a)*MH)),j1=Math.min(MH-1,Math.ceil((y+R*a)*MH)),i0=Math.max(0,Math.floor((x-R)*MW)),i1=Math.min(MW-1,Math.ceil((x+R)*MW));
  for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){const d=Math.hypot((i+.5)/MW-x,((j+.5)/MH-y)/a)/R;if(d>=1)continue;const n=j*MW+i,w=1-sua(.58,1,d);if(w>peso[n])peso[n]=w;des[n]=mez(antes[n],h,peso[n])}};
const lleva=(x,y,h)=>{if(!G)return;h=lim(h,-TOPE,TOPE);const L=Math.hypot(x-G.x,(y-G.y)*D.H/D.W),n=Math.max(1,Math.ceil(L/(MODO[modo].R*.22)));for(let i=1;i<=n;i++)pon(mez(G.x,x,i/n),mez(G.y,y,i/n),mez(G.h,h,i/n));
  G.movido+=L+Math.abs(h-G.h);G.x=x;G.y=y;G.h=h;C.mapa(des,MH);const q=Math.floor((ahora()+h)*4);if(q!==G.q){if(!demo){Sonido.tic();if(q>>2!==G.q>>2&&G.dedo)navigator.vibrate?.(5)}G.q=q}sucio=true};
const acaba=()=>{if(!G)return;const g=G;G=null;if(g.movido<.02&&pila.length)pila.pop();botones();mira();ambiente();return g};
/* vuelve a un mapa anterior. ola: segundos que tarda en llegar lejos del reloj */
const regresa=(hasta,dura,ola,alfin)=>{const s=des.slice(),[cx,cy]=D.reloj,t1=performance.now(),a=D.H/D.W;const fin=()=>{des.set(hasta);C.mapa(des,MH);vuelta=null;botones();ambiente();alfin?.()};if(calma.matches||dura<=0){fin();return}
  vuelta={fin,paso(t){const T=(t-t1)/1000;let q=true;for(let j=0;j<MH;j++)for(let i=0;i<MW;i++){const n=j*MW+i,u=sua(0,1,(T-ola*Math.hypot((i+.5)/MW-cx,((j+.5)/MH-cy)*a))/dura);if(u<1)q=false;des[n]=mez(s[n],hasta[n],u)}q?fin():C.mapa(des,MH)}}};

/* ---------- la hora, junto al dedo ---------- */
let ancho=1,alto=1,sucio=false;
const marca=(x,y,o,dedo)=>{const d=dia(o);eh.replaceChildren(...d?[Object.assign(document.createElement('small'),{textContent:d}),cifra(ahora()+o)]:[cifra(ahora()+o)]);eh.hidden=false;const w=eh.offsetWidth,h=eh.offsetHeight,R=MODO[modo].R*ancho,X=x*ancho,Y=y*alto,s=dedo?Math.max(R,46)+22:R+10;let ty=Y-s-h;if(ty<6)ty=Y+s>alto-h-6?6:Y+s;eh.style.transform=`translate(${lim(X-w/2,6,ancho-w-6)}px,${lim(ty,6,alto-h-6)}px)`};
const anillo=(x,y)=>{const d=MODO[modo].R*2*ancho;pincel.style.setProperty('--d',d+'px');pincel.style.width=pincel.style.height=d+'px';pincel.style.left=x*100+'%';pincel.style.top=y*100+'%'};

/* ---------- dedo, lápiz y ratón ---------- */
let pid=null,px=0,raton=null;const sitio=e=>{const r=lz.getBoundingClientRect();return[lim((e.clientX-r.left)/r.width,0,1),lim((e.clientY-r.top)/r.height,0,1)]};
const toca=()=>{paraDemo();tocado=true;clearTimeout(espera)};
lz.addEventListener('pointerdown',e=>{if(!listo||pid!==null||e.button>0)return;toca();e.preventDefault();lz.focus({preventScroll:true});kb=false;pid=e.pointerId;try{lz.setPointerCapture(pid)}catch{}const[x,y]=sitio(e);empieza(x,y);G.dedo=e.pointerType!=='mouse';px=x;anillo(x,y);pincel.hidden=false;pincel.classList.add('pinta');marca(x,y,G.h,G.dedo)});
lz.addEventListener('pointermove',e=>{if(!listo)return;const[x,y]=sitio(e);if(e.pointerId===pid&&G){const l=(e.getCoalescedEvents?.()||[]).filter(c=>c.clientX||c.clientY),K=MODO[modo].K;for(const c of l.length?l:[e]){const[a,b]=sitio(c);lleva(a,b,G.h0+(a-px)*K)}const o=G.h-G.h0;Sonido.roce(Math.hypot(e.movementX||0,e.movementY||0));anillo(x,y);marca(x,y,G.h,G.dedo);
    if(Math.abs(o)>1.2&&!dicho.has('uno'))unavez('uno',o>0?'Ahí ya es más tarde. Lo demás ni se ha enterado.':'Ahí vuelve a ser antes. No suele poder hacerse.',2600);
    else if(Math.abs(o)>1.2&&dicho.size>1&&!dicho.has(o>0?'der':'izq'))comenta(Las(ahora()+G.h)+' ahí. '+Las(ahora())+' en lo demás.');
    if(Math.abs(G.h)>=TOPE)unavez('tope',G.h>0?'Más tarde ya no se puede. Mañana, si eso.':'Más atrás no llega. Hay cosas que se quedan como están.',2600)}
  else if(pid===null&&e.pointerType==='mouse'){raton=[x,y];kb=false;pincel.hidden=false;pincel.classList.remove('pinta');anillo(x,y);marca(x,y,en(x,y))}});
const suelta=e=>{if(e.pointerId!==pid)return;pid=null;pincel.classList.remove('pinta');const g=acaba();if(e.pointerType!=='mouse'){pincel.hidden=true;eh.hidden=true}if(g&&Math.abs(g.h-g.h0)>1){const[cx,cy]=D.reloj;if(Math.abs(en(cx,cy)-g.h)<3&&Math.abs(en(cx,cy))>1&&Math.hypot(g.x-cx,(g.y-cy)*D.H/D.W)<.2)unavez('reloj','Has cambiado la hora del reloj. Solo la del reloj.',2800)}};
for(const n of['pointerup','pointercancel','lostpointercapture'])lz.addEventListener(n,suelta);
lz.addEventListener('pointerleave',()=>{if(pid===null&&!kb&&!demo){pincel.hidden=true;eh.hidden=true;raton=null}});
lz.addEventListener('contextmenu',e=>e.preventDefault());
/* iOS: ni desplazar ni lupa mientras se pinta */
lz.addEventListener('touchstart',e=>e.preventDefault(),{passive:false});
/* rueda: media hora por muesca, donde esté el ratón */
let tw=0;lz.addEventListener('wheel',e=>{e.preventDefault();if(!listo||pid!==null)return;toca();const[x,y]=sitio(e),v=(e.deltaY||e.deltaX)*(e.deltaMode===1?30:e.deltaMode===2?300:1);if(!G||Math.hypot(x-G.x,y-G.y)>.03)empieza(x,y);lleva(x,y,G.h+v/200);marca(x,y,G.h);clearTimeout(tw);tw=setTimeout(acaba,420)},{passive:false});

/* ---------- teclado ---------- */
let kb=false,kx=.5,ky=.5,tk=0;
/* paradas: cada media hora y las 7:10 */
const salto=(h,s)=>{const a=h+(s>0?.02:-.02),b=Math.floor(a/24)*24,L=[];for(let i=-1;i<50;i++)L.push(b+i/2);L.push(b+7+1/6,b+31+1/6);L.sort((a,b)=>a-b);return s>0?L.find(v=>v>a):L.findLast(v=>v<a)};
const ensena=()=>{anillo(kx,ky);pincel.hidden=false;pincel.classList.remove('pinta');marca(kx,ky,en(kx,ky))};
const donde=()=>{const c=D.cosas.find(c=>kx>c.c[0]-.02&&kx<c.c[2]+.02&&ky>c.c[1]-.02&&ky<c.c[3]+.02&&vista(c)),[a,b,r,s]=D.reloj;if(Math.abs(kx-a)<r*1.2&&Math.abs(ky-b)<s*1.2)return'El reloj';if(c)return{gato:'El gato',azul:'El abrigo azul',amarillo:'El abrigo amarillo',tazaA:'La taza azul',tazaB:'La taza amarilla',nota:'La nota',plato:'El plato tapado'}[c.q];return ky<.2?'Arriba':ky>.75?'El suelo':kx<.33?'A la izquierda':kx>.66?'A la derecha':'En el centro'};
const canta=()=>dice.textContent=`${donde()}, ${las(ahora()+en(kx,ky))}`;
lz.addEventListener('keydown',e=>{if(!listo||e.ctrlKey||e.metaKey||e.altKey)return;const f={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];
  if(f){e.preventDefault();toca();clearTimeout(tk);acaba();kb=true;kx=lim(kx+f[0]*.05,.02,.98);ky=lim(ky+f[1]*.05*D.W/D.H,.02,.98);ensena();canta()}
  else if(e.key===' '){e.preventDefault();toca();kb=true;if(!G)empieza(kx,ky);const t=ahora();lleva(kx,ky,salto(t+G.h,e.shiftKey?-1:1)-t);ensena();canta();clearTimeout(tk);tk=setTimeout(acaba,900)}});
/* el marco de foco y el pincel del teclado, solo si se llega con el teclado */
let conTecla=false;addEventListener('keydown',()=>{conTecla=true;raiz.dataset.tecla=1},true);addEventListener('pointerdown',()=>{conTecla=false;delete raiz.dataset.tecla},true);
lz.addEventListener('focus',()=>{if(listo&&conTecla){kb=true;paraDemo();clearTimeout(espera);ensena();if(!dicho.has('teclas'))unavez('teclas','Las flechas mueven el pincel. Espacio es más tarde. Con Mayúsculas, más temprano.',2500)}});
lz.addEventListener('blur',()=>{if(kb){clearTimeout(tk);acaba();kb=false;pincel.hidden=true;eh.hidden=true}});
addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&!e.shiftKey&&e.key.toLowerCase()==='z'){e.preventDefault();if(!bd.disabled)bd.click()}});

/* ---------- los botones ---------- */
bd.onclick=()=>{toca();if(vuelta)vuelta.fin();acaba();const m=pila.pop();if(!m)return;regresa(m,.45,0,mira);ta=0;di('Deshecho. Aquí se puede.',900);botones();if(bd.disabled)lz.focus({preventScroll:true})};
be.onclick=()=>{toca();if(vuelta)vuelta.fin();acaba();if(!lleno())return;guarda();const f=feliz||dicho.has('fin');if(feliz)dicho.add('fin');regresa(new Float32Array(des.length),1.1,1.3,()=>{gatos=-1;tuvo='';feliz=false;mira()});ta=0;di(feliz?`${Las(ahora())} otra vez. Cada uno a su hora.`:`${Las(ahora())} en todas partes. Qué descanso.`,2600);botones();lz.focus({preventScroll:true})};

/* ---------- si nadie toca nada, una pincelada de muestra, y se deshace ---------- */
const paraDemo=()=>{if(!demo)return;demo=null;G=null;const m=pila.pop();if(m){des.set(m);C.mapa(des,MH)}pincel.hidden=true;eh.hidden=true;botones()};
const muestra=()=>{if(tocado||demo||!listo||document.hidden)return;di('Arrastra a la derecha y ahí será más tarde. A la izquierda, más temprano.',2500);if(calma.matches)return;const[x0,x1,y]=modo==='ancha'?[.24,.56,.42]:[.22,.66,.47];empieza(x0,y);demo={t:performance.now(),x0,x1,y}};
const pasoDemo=t=>{const T=(t-demo.t)/1000,u=sua(0,1,T/2.1),x=mez(demo.x0,demo.x1,u),y=demo.y+.012*Math.sin(u*9);if(T<2.1&&G){lleva(x,y,G.h0+(x-demo.x0)*MODO[modo].K*1.5);anillo(x,y);pincel.hidden=false;pincel.classList.add('pinta');marca(x,y,G.h,true)}else if(T>3.4){const m=pila.pop();demo=null;G=null;pincel.hidden=true;eh.hidden=true;pincel.classList.remove('pinta');if(m)regresa(m,.7,0)}};

/* ---------- tamaño y formato ---------- */
let pide=0,fina=1,lento=0;
const mide=async()=>{const w=innerWidth,h=innerHeight,m=w/h<.95?'alta':'ancha',forma=m==='alta'?'pie':h<520?'lado':'mesa';raiz.dataset.forma=forma;raiz.style.setProperty('--ar',COCINA[m].W/COCINA[m].H);raiz.style.setProperty('--pie',m==='alta'?(w<600?'150px':'206px'):'138px');
  if(m!==modo){const n=++pide;paraDemo();acaba();pid=null;listo=false;pincel.hidden=eh.hidden=true;let ok;try{ok=await C.pon(m)}catch{if(n===pide){modo='';voz.textContent='No ha llegado la pintura. Prueba a recargar la página.'}return}if(!ok||n!==pide)return;
    /* al girar el aparato se conserva lo pintado, aunque los muebles cambien de sitio */
    const v=des,vh=MH;modo=m;D=COCINA[m];MH=Math.round(MW*D.H/D.W);const cam=a=>{const b=new Float32Array(MW*MH);if(a)for(let j=0;j<MH;j++)for(let i=0;i<MW;i++)b[j*MW+i]=a[Math.min(vh-1,(j+.5)/MH*vh|0)*MW+i];return b};des=cam(v);pila=pila.map(cam);vuelta=null;C.mapa(des,MH);C.aparece=v?9:-.1;t0=performance.now();listo=true;gatos=-1;botones();ambiente();if(!v)abre()}
  ancho=lz.clientWidth;alto=lz.clientHeight;const d=Math.min(devicePixelRatio||1,2)*fina,W=Math.round(Math.min(ancho*d,1900)),H=Math.round(W*alto/ancho);if(lz.width!==W||lz.height!==H){lz.width=W;lz.height=H;C.vivo=1}};
const abre=()=>{const t=ahora();di(`${son(t)} ${las(t)}. Aquí también.`,2600);mira();espera=setTimeout(()=>{if(!tocado)muestra()},4200)};

/* ---------- cada fotograma ---------- */
let tm=0,tr=0;
const paso=t=>{requestAnimationFrame(paso);const dt=Math.min(.1,(t-ultimo)/1000);ultimo=t;if(!listo)return;
  if(C.aparece<1.6){C.aparece=calma.matches?9:(t-t0)/1000*.62-.05;C.vivo=2}
  if(vuelta)vuelta.paso(t);if(demo)pasoDemo(t);
  if(onda>=0){onda+=dt;C.onda=[modo==='ancha'?.32:.33,.66,onda*.62,Math.max(0,1-onda/2.4)];C.vivo=1;if(onda>2.4){onda=-1;C.onda[3]=0}}
  if(sucio&&t-tm>140){tm=t;sucio=false;mira();ambiente()}
  /* quieto, basta con mirar el reloj de vez en cuando */
  if(t-tr>5000){tr=t;C.vivo=Math.max(C.vivo,.5);if(raton&&pid===null&&!kb)marca(...raton,en(...raton))}
  if(C.vivo>0){C.dibuja(ahora(),dt);
    /* si el aparato va justo, menos puntos */
    if(!navigator.webdriver&&fina>.55){lento=dt>.034&&dt<.1?lento+1:Math.max(0,lento-.5);if(lento>24){fina*=.8;lento=0;mide()}}}};

if(!C.gl)voz.textContent='Este navegador no puede pintar la cocina. Prueba con otro más reciente.';
else{addEventListener('resize',mide);lz.addEventListener('webglcontextrestored',()=>{if(listo){C.mapa(des,MH);C.vivo=3}});mide();requestAnimationFrame(paso)}
window.pruebaD={get mapa(){return des},get modo(){return modo},get listo(){return listo&&C.aparece>1.3},cosas:()=>D.cosas.filter(vista).map(c=>c.q+'@'+c.x.toFixed(2)),en,D:()=>D,pinta(x,y,h){toca();empieza(x,y);lleva(x,y,h-ahora());acaba()},C};
}
