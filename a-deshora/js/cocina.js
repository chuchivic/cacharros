/* La cocina: se elige una hora en la tira y se pinta con ella.
   El mapa (des) guarda, para cada casilla del cuadro, cuántas horas va adelantada o atrasada respecto a ahora. Así, lo que no tocas sigue en hora solo. */
'use strict';
{
const lz=$('#lienzo'),pincel=$('#pincel'),eh=$('#hora'),voz=$('#voz'),dice=$('#dice'),bd=$('#deshacer'),be=$('#enhora'),tira=$('#tira'),pomo=$('#pomo'),marcas=$('#marcas'),busca=$('#busca'),raiz=document.documentElement;
/* radio del pincel, en anchos del cuadro */
const MODO={ancha:{R:.082},alta:{R:.112}};
const C=new Cuadro(lz);let modo='',D,MH=0,des,antes,peso,pila=[],vuelta=null,listo=false,t0=0,ultimo=0,tocado=false,demo=null,onda=-1,sucio=false;
const fijo=/[?&]hora=(\d+(?:\.\d+)?)/.exec(location.search),nace=performance.now();/* ?hora=7.2 para probar */
const ahora=()=>{if(fijo)return+fijo[1]+(performance.now()-nace)/36e5;const d=new Date;return d.getHours()+d.getMinutes()/60+d.getSeconds()/3600},mod=h=>((h%24)+24)%24;
const cifra=h=>{const m=Math.floor(mod(h)*60+1e-6);return(m/60|0)+':'+String(m%60).padStart(2,'0')},las=h=>(mod(h)>=1&&mod(h)<2?'la ':'las ')+cifra(h),Las=h=>{const s=las(h);return s[0].toUpperCase()+s.slice(1)},son=h=>mod(h)>=1&&mod(h)<2?'Es':'Son';
const en=(x,y)=>des[lim(y*MH|0,0,MH-1)*MW+lim(x*MW|0,0,MW-1)];

/* ---------- lo que se dice ---------- */
let ta=0,espera=0,dicho=new Set,cola=null;
const di=(s,dura=1700,ya)=>{clearTimeout(cola);const t=performance.now();if(!ya&&t<ta){cola=setTimeout(di,ta-t,s,dura);return}ta=t+dura;if(voz.textContent===s)return;voz.textContent=s;voz.classList.remove('cambia');void voz.offsetWidth;voz.classList.add('cambia')};
const unavez=(k,s,d)=>{if(dicho.has(k))return false;dicho.add(k);di(s,d);return true};

/* ---------- qué hay a la vista: se mira la hora de unos cuantos puntos de cada cosa ---------- */
const capa=h=>{const H=D.horas;h=mod(h);let k=H.length-1;for(let i=0;i<H.length;i++)if(h>=H[i])k=i;const s=k===H.length-1?24:H[k+1];return(h-H[k])/(s-H[k])>.5?(k+1)%H.length:k};
const trozo=c=>{const[x0,y0,x1,y1]=c.c,t=ahora();let n=0;for(const u of[.25,.5,.75])for(const v of[.2,.5,.8])n+=c.h.includes(capa(t+en(mez(x0,x1,u),mez(y0,y1,v))));return n};
const vista=c=>trozo(c)>=6;

/* ---------- lo que se busca. h: hora de la marca en la tira; cosa: a qué hora empieza (gatos) o cómo se llama en pintura/ ---------- */
const HUELLA='<ellipse cx="12" cy="16.2" rx="5.4" ry="4.6"/><ellipse cx="4.8" cy="10.6" rx="2.2" ry="2.9"/><ellipse cx="9.3" cy="6" rx="2.2" ry="3"/><ellipse cx="14.7" cy="6" rx="2.2" ry="3"/><ellipse cx="19.2" cy="10.6" rx="2.2" ry="2.9"/>',ABRIGO='<path d="M9.5 3h5l4 3 2.5 9-3 1-1.5-5V22h-9V11L6 16l-3-1L5.5 6Z"/>',TAZA='<path d="M3 6h13v3h2.5a3 3 0 0 1 3 3v1.5a3.5 3.5 0 0 1-3.5 3.5h-2.3A4 4 0 0 1 12 20H7a4 4 0 0 1-4-4Zm13 5.5v3h2a1 1 0 0 0 1-1v-1a1 1 0 0 0-1-1Z"/>',NOTA='<path d="M5 3h10l4 4v14H5Zm3 7v1.8h8V10Zm0 4v1.8h6V14Z"/>',PLATO='<path d="M4.5 15a7.5 7.5 0 0 1 6.3-7.4 1.3 1.3 0 1 1 2.4 0A7.5 7.5 0 0 1 19.5 15ZM1.5 16.5h21L20 20H4Z"/>';
const GATOS=[{c:0,h:3,s:'De madrugada, la mesa es suya.',p:'encima de la mesa'},{c:7.5,h:8.75,s:'En la ventana. Mira la calle. Trabaja de eso.',p:'en la ventana'},{c:11,h:12.75,s:'Durmiendo en el suelo. Hay sillas, pero no.',p:'en el suelo, a la derecha de la mesa'},{c:15.5,h:15.75,s:'De paseo por la alfombra. No va a ningún sitio.',p:'por la alfombra'},{c:17,h:18.25,s:'Delante de la puerta. Sabe quién viene.',p:'junto a la puerta'},{c:20,h:21.5,s:'En la silla. Ya no es tu silla.',p:'en una silla'}].map(o=>({...o,q:'gato',i:HUELLA}));
const COSAS=[{q:'azul',h:22,i:ABRIGO,a:1,n:'el abrigo azul',s:'El abrigo azul. Duerme aquí y se va a las siete.',p:'en el perchero'},{q:'tazaA',h:7.75,i:TAZA,a:1,n:'la taza azul',s:'La taza azul. Desayuno con prisa.',p:'en la mesa, a la izquierda'},{q:'nota',h:10.5,i:NOTA,a:1,n:'la nota',s:'Una nota en la mesa. No es para ti.',p:'en la mesa'},{q:'amarillo',h:12.75,i:ABRIGO,n:'el abrigo amarillo',s:'El abrigo amarillo. Llega cuando el otro sale.',p:'en el perchero'},{q:'tazaB',h:15,i:TAZA,n:'la taza amarilla',s:'La taza amarilla. Desayuna a las tres de la tarde.',p:'en la ventana'},{q:'plato',h:19,i:PLATO,n:'el plato tapado',s:'Un plato tapado. Alguien se ha acordado de alguien.',p:'en la mesa, a la derecha'}];
/* fase 1: el gato, en sus seis sitios; no hace falta que se vean a la vez. Fase 2: las seis cosas, y estas sí, a la vez */
let fase=1,tengo=new Set,gastado=0,intro=0;
const LISTA=()=>fase===1?GATOS:COSAS,cual=o=>D.cosas.find(c=>c.q===o.q&&(o.c===undefined||D.horas[c.h[0]]===o.c));
const dibuja=o=>`<svg viewBox="0 0 24 24" aria-hidden="true">${o.i}</svg>`;
const listas=()=>{const L=LISTA();marcas.innerHTML=L.map(o=>`<i style="--h:${o.h/24}" class="${o.a?'azul':''}">${dibuja(o)}</i>`).join('');busca.innerHTML=L.map(o=>`<i class="${o.a?'azul':''}">${dibuja(o)}</i>`).join('');estado()};
const estado=()=>{const L=LISTA();L.forEach((o,i)=>{const t=tengo.has(o);marcas.children[i].classList.toggle('ya',t);marcas.children[i].classList.toggle('aqui',!t&&!!D&&cual(o).h.includes(capa(hp)));busca.children[i].classList.toggle('ya',t)});busca.setAttribute('aria-label',(fase===1?'Gatos encontrados: ':'Cosas a la vista: ')+tengo.size+' de 6')};
/* un brillo que sale de lo que acabas de encontrar */
const brilla=(x,y,fuerte)=>{if(calma.matches)return;onda=0;C.onda=[x,y,0,fuerte?1:.6]};
const mira=()=>{if(!listo||demo)return;const L=LISTA(),n0=tengo.size;let nuevo=null,perdido=null;
  for(const o of L){const c=cual(o),v=vista(c);if(v&&!tengo.has(o)){tengo.add(o);nuevo=o}else if(!v&&fase>1&&tengo.has(o)){tengo.delete(o);perdido=o}}
  if(!nuevo&&!perdido)return;estado();
  if(nuevo){gastado=0;const c=cual(nuevo),n=tengo.size;
    if(n<6||fase===1){brilla(c.x,c.y);if(tocado){Sonido.halla(n);navigator.vibrate?.(18)}}
    if(fase===1){if(tocado){di(n<6?`Gato ${n} de 6. ${nuevo.s}`:`Gato 6 de 6. ${nuevo.s} Era siempre el mismo.`,n<6?3000:4600,true);if(n===6){clearTimeout(intro);intro=setTimeout(segunda,4700)}}}
    else if(n===6&&fase===2){fase=3;di('Los dos abrigos, las dos tazas, la nota y el plato. Así sería si coincidieran.',9000,true);brilla(modo==='ancha'?.32:.33,.66,true);Sonido.todo();navigator.vibrate?.([12,90,12,90,30])}
    else if(fase===2){const f=6-n;di(nuevo.s+(f===1?' Solo falta '+L.find(o=>!tengo.has(o)).n+'.':''),3000,true)}}
  else if(fase===2)unavez('tapa'+perdido.q,`Has tapado ${perdido.n}. Cada cosa existe solo a su hora.`,2800)};
const segunda=()=>{if(fase!==1)return;fase=2;tengo=new Set;gastado=0;dicho.add('ayuda');for(const o of COSAS)if(vista(cual(o)))tengo.add(o);listas();di('Aquí viven dos personas que apenas coinciden. Pinta sus seis cosas para que se vean a la vez.',6000,true)};
/* si se pinta mucho y no sale nada, una pista */
const ayuda=()=>{if(gastado<1.5||fase>2)return;gastado=0;const L=LISTA().filter(o=>!tengo.has(o)),o=L.find(o=>cual(o).h.includes(capa(hp)));di(o?`${Las(hp)}. Busca ${o.p}.`:fase===1?'A esta hora no queda gato por encontrar. En la tira hay huellas: prueba ahí.':'A esta hora ya no falta nada. Prueba donde hay una marca en la tira.',3600)};

/* ---------- la tira: la hora que lleva el pincel ---------- */
const CIELO=[[0,16,28,62],[5.2,22,38,78],[6.6,112,98,138],[7.3,240,164,110],[8.6,150,198,224],[13,92,166,222],[17.5,130,186,214],[19.3,240,176,104],[20.2,214,98,92],[21.2,58,50,102],[22.5,18,30,66],[24,16,28,62]];
const color=h=>{let i=0;while(CIELO[i+1][0]<h)i++;const a=CIELO[i],b=CIELO[i+1],u=(h-a[0])/(b[0]-a[0]);return[1,2,3].map(k=>Math.round(mez(a[k],b[k],u)))};
$('#cielo').style.background=`linear-gradient(90deg,${CIELO.map(([h,...c])=>`rgb(${c}) calc(var(--m) + (100% - 2*var(--m))*${h/24})`)})`;
let hp=3;const FIN=23+5/6;
const elige=(h,suena)=>{h=lim(Math.round(h*6)/6,0,FIN);if(suena&&h!==hp){Sonido.tic();if(Math.floor(h)!==Math.floor(hp))navigator.vibrate?.(4)}hp=h;tira.style.setProperty('--v',h/24);pomo.textContent=cifra(h);tira.setAttribute('aria-valuenow',h.toFixed(2));tira.setAttribute('aria-valuetext',las(h));raiz.style.setProperty('--ph',color(h));if(D)estado()};
/* lo que hay que sumar a ahora para que sean las h, por el camino corto */
const dif=h=>mod(h-ahora()+12)-12;
let tp=null;const lee=e=>{const r=tira.getBoundingClientRect(),m=parseFloat(getComputedStyle(tira).getPropertyValue('--m'));return(e.clientX-r.left-m)/(r.width-2*m)*24};
tira.addEventListener('pointerdown',e=>{if(tp!==null||e.button>0)return;toca();tp=e.pointerId;try{tira.setPointerCapture(tp)}catch{}elige(lee(e),true)});
tira.addEventListener('pointermove',e=>{if(e.pointerId===tp)elige(lee(e),true)});
/* la hora cede un poco: se puede arrastrar */
window.Amago?.(tira,g=>{pomo.style.marginLeft=g*12+'px'},{puede:()=>listo&&!tocado&&hp<20});
/* al soltar cerca de una marca, se va a ella */
const deja=e=>{if(e.pointerId!==tp)return;tp=null;const o=LISTA().filter(o=>!tengo.has(o)).sort((a,b)=>Math.abs(a.h-hp)-Math.abs(b.h-hp))[0];if(o&&Math.abs(o.h-hp)<.8)elige(o.h);if(!pila.length)di(`Tu pincel lleva ${las(hp)}. Ahora pinta la cocina.`,1500,true)};
for(const n of['pointerup','pointercancel','lostpointercapture'])tira.addEventListener(n,deja);
tira.addEventListener('keydown',e=>{const d={ArrowLeft:-.5,ArrowDown:-.5,ArrowRight:.5,ArrowUp:.5,PageDown:-3,PageUp:3}[e.key];if(d){e.preventDefault();toca();elige(d>0?Math.floor(hp/.5+1e-6)*.5+d:Math.ceil(hp/.5-1e-6)*.5+d,true)}else if(e.key==='Home'||e.key==='End'){e.preventDefault();elige(e.key==='Home'?0:FIN,true)}});

/* ---------- el mapa ---------- */
const lleno=()=>{let m=0;for(const v of des)m=Math.max(m,Math.abs(v));return m>.02};
const botones=()=>{bd.disabled=!pila.length;be.disabled=!lleno()};
/* cuánta cocina está de noche, amaneciendo o de día: de ahí salen los grillos y el color de la pared */
const ambiente=()=>{let n=0,a=0,d=0,t=ahora();for(let i=0;i<des.length;i+=3){const h=mod(t+des[i]);if(h<5.7||h>21.2)n++;else if(h<9.5)a++;if(h>7&&h<20)d++}const k=des.length/3;Sonido.ambiente(n/k,a/k,d/k);
  const m=[[14,34,50],[18,50,58],[26,66,72]],o=n/k,q=d/k,c=[0,1,2].map(i=>Math.round(m[1][i]+(m[0][i]-m[1][i])*o+(m[2][i]-m[1][i])*q*.6));raiz.style.setProperty('--f',`rgb(${c})`)};
const guarda=()=>{pila.push(des.slice());if(pila.length>40)pila.shift()};
/* un trazo: por donde pasa el pincel se pone la hora que lleva. Tocar sin mover también pinta */
let G=null;
const pon=(x,y)=>{const{R}=MODO[modo],a=D.W/D.H,j0=Math.max(0,Math.floor((y-R*a)*MH)),j1=Math.min(MH-1,Math.ceil((y+R*a)*MH)),i0=Math.max(0,Math.floor((x-R)*MW)),i1=Math.min(MW-1,Math.ceil((x+R)*MW));
  for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){const d=Math.hypot((i+.5)/MW-x,((j+.5)/MH-y)/a)/R;if(d>=1)continue;const n=j*MW+i,w=1-sua(.74,1,d);if(w>peso[n]&&!secos?.[n]){peso[n]=w;des[n]=mez(antes[n],G.o,w)}}};
/* en la segunda parte, lo pequeño que ya se ha encontrado no se borra: está tan junto que con el dedo sería imposible */
let secos=null;const seca=()=>{secos=null;if(fase!==2)return;for(const o of tengo){if(o.i===ABRIGO)continue;secos??=new Uint8Array(des.length);const[x0,y0,x1,y1]=cual(o).c;for(let j=Math.floor(y0*MH);j<=y1*MH;j++)for(let i=Math.floor(x0*MW);i<=x1*MW;i++)secos[j*MW+i]=1}};
const empieza=(x,y,h=hp)=>{acaba();if(vuelta)vuelta.fin();guarda();antes=des.slice();peso=new Float32Array(des.length);seca();G={o:dif(h),x,y};pon(x,y);C.mapa(des,MH);sucio=true};
const lleva=(x,y)=>{if(!G)return;const L=Math.hypot(x-G.x,(y-G.y)*D.H/D.W),n=Math.max(1,Math.ceil(L/(MODO[modo].R*.22)));for(let i=1;i<=n;i++)pon(mez(G.x,x,i/n),mez(G.y,y,i/n));gastado+=L;G.x=x;G.y=y;C.mapa(des,MH);sucio=true};
const acaba=()=>{if(!G)return;G=null;botones();mira();ambiente();if(!demo){if(fase===1&&tengo.size<2&&!dicho.has('ayuda')){dicho.add('ayuda');di(`Ahí son ${las(hp)}. Lo demás sigue en hora.`,2600);di('El gato tiene seis sitios, uno por huella. Cambia la hora en la tira y búscalo.',4500)}else ayuda()}};
/* vuelve a un mapa anterior. ola: segundos que tarda en llegar lejos del reloj */
const regresa=(hasta,dura,ola,alfin)=>{const s=des.slice(),[cx,cy]=D.reloj,t1=performance.now(),a=D.H/D.W;const fin=()=>{des.set(hasta);C.mapa(des,MH);vuelta=null;botones();ambiente();alfin?.()};if(calma.matches||dura<=0){fin();return}
  vuelta={fin,paso(t){const T=(t-t1)/1000;let q=true;for(let j=0;j<MH;j++)for(let i=0;i<MW;i++){const n=j*MW+i,u=sua(0,1,(T-ola*Math.hypot((i+.5)/MW-cx,((j+.5)/MH-cy)*a))/dura);if(u<1)q=false;des[n]=mez(s[n],hasta[n],u)}q?fin():C.mapa(des,MH)}}};


/* ---------- el pincel y su hora ---------- */
let ancho=1,alto=1;
const marca=(x,y,dedo)=>{eh.textContent=cifra(hp);eh.hidden=false;const w=eh.offsetWidth,h=eh.offsetHeight,R=MODO[modo].R*ancho,X=x*ancho,Y=y*alto,s=dedo?Math.max(R,46)+18:R+8;let ty=Y-s-h;if(ty<6)ty=Y+s;eh.style.transform=`translate(${lim(X-w/2,6,ancho-w-6)}px,${lim(ty,6,alto-h-6)}px)`};
const anillo=(x,y)=>{pincel.style.width=pincel.style.height=MODO[modo].R*2*ancho+'px';pincel.style.left=x*100+'%';pincel.style.top=y*100+'%'};
const ensena=(x,y,dedo,pinta)=>{anillo(x,y);marca(x,y,dedo);pincel.hidden=false;pincel.classList.toggle('pinta',!!pinta)},esconde=()=>{pincel.hidden=eh.hidden=true;pincel.classList.remove('pinta')};

/* ---------- dedo, lápiz y ratón ---------- */
let pid=null,raton=null;const sitio=e=>{const r=lz.getBoundingClientRect();return[lim((e.clientX-r.left)/r.width,0,1),lim((e.clientY-r.top)/r.height,0,1)]};
const toca=()=>{paraDemo();tocado=true;clearTimeout(espera)};
lz.addEventListener('pointerdown',e=>{if(!listo||pid!==null||e.button>0)return;toca();e.preventDefault();lz.focus({preventScroll:true});kb=false;pid=e.pointerId;try{lz.setPointerCapture(pid)}catch{}const[x,y]=sitio(e);empieza(x,y);Sonido.roce(6);ensena(x,y,e.pointerType!=='mouse',true)});
lz.addEventListener('pointermove',e=>{if(!listo)return;const[x,y]=sitio(e);if(e.pointerId===pid&&G){const l=(e.getCoalescedEvents?.()||[]).filter(c=>c.clientX||c.clientY);for(const c of l.length?l:[e])lleva(...sitio(c));Sonido.roce(Math.hypot(e.movementX||0,e.movementY||0));ensena(x,y,e.pointerType!=='mouse',true)}
  else if(pid===null&&e.pointerType==='mouse'){raton=[x,y];kb=false;ensena(x,y)}});
const suelta=e=>{if(e.pointerId!==pid)return;pid=null;acaba();pincel.classList.remove('pinta');if(e.pointerType!=='mouse')esconde()};
for(const n of['pointerup','pointercancel','lostpointercapture'])lz.addEventListener(n,suelta);
lz.addEventListener('pointerleave',()=>{if(pid===null&&!kb&&!demo){esconde();raton=null}});
lz.addEventListener('contextmenu',e=>e.preventDefault());
/* iOS: ni desplazar ni lupa mientras se pinta o se elige la hora */
for(const z of[lz,tira])z.addEventListener('touchstart',e=>e.preventDefault(),{passive:false});
/* la rueda cambia la hora del pincel */
let ru=0;for(const z of[lz,tira])z.addEventListener('wheel',e=>{e.preventDefault();if(!listo||pid!==null)return;toca();ru+=(e.deltaY||e.deltaX)*(e.deltaMode===1?30:e.deltaMode===2?300:1);const n=Math.trunc(ru/50);if(n){ru-=n*50;elige(hp+n/4,true);if(raton)marca(...raton)}},{passive:false});

/* ---------- teclado: flechas mueven, Espacio pinta; la hora, en la tira o con + y - ---------- */
let kb=false,kx=.5,ky=.5;
const donde=()=>{const c=D.cosas.find(c=>kx>c.c[0]-.02&&kx<c.c[2]+.02&&ky>c.c[1]-.02&&ky<c.c[3]+.02&&vista(c)),[a,b,r,s]=D.reloj;if(Math.abs(kx-a)<r*1.2&&Math.abs(ky-b)<s*1.2)return'El reloj';if(c)return c.q==='gato'?'El gato':COSAS.find(o=>o.q===c.q).n.replace(/^./,l=>l.toUpperCase());return ky<.2?'Arriba':ky>.75?'El suelo':kx<.33?'A la izquierda':kx>.66?'A la derecha':'En el centro'};
const canta=()=>dice.textContent=`${donde()}, ${las(ahora()+en(kx,ky))}`;
lz.addEventListener('keydown',e=>{if(!listo||e.ctrlKey||e.metaKey||e.altKey)return;const f={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];
  if(f){e.preventDefault();toca();kb=true;kx=lim(kx+f[0]*.05,.02,.98);ky=lim(ky+f[1]*.05*D.W/D.H,.02,.98);ensena(kx,ky);canta()}
  else if(e.key===' '||e.key==='Enter'){e.preventDefault();if(e.repeat)return;toca();kb=true;empieza(kx,ky);gastado+=.12;acaba();ensena(kx,ky);canta()}
  else if(e.key==='+'||e.key==='-'){e.preventDefault();toca();kb=true;elige(hp+(e.key==='+'?.5:-.5),true);ensena(kx,ky);dice.textContent='Pincel a '+las(hp)}});
/* el marco de foco y el pincel del teclado, solo si se llega con el teclado */
let conTecla=false;addEventListener('keydown',()=>{conTecla=true;raiz.dataset.tecla=1},true);addEventListener('pointerdown',()=>{conTecla=false;delete raiz.dataset.tecla},true);
lz.addEventListener('focus',()=>{if(listo&&conTecla){kb=true;paraDemo();clearTimeout(espera);ensena(kx,ky);unavez('teclas','Las flechas mueven el pincel y Espacio pinta. Con más y menos cambias la hora.',3000)}});
lz.addEventListener('blur',()=>{if(kb){kb=false;esconde()}});
addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&!e.shiftKey&&e.key.toLowerCase()==='z'){e.preventDefault();if(!bd.disabled)bd.click()}});

/* ---------- los botones ---------- */
bd.onclick=()=>{const foco=document.activeElement===bd;toca();if(vuelta)vuelta.fin();acaba();const m=pila.pop();if(!m)return;regresa(m,.45,0,mira);botones();if(foco&&bd.disabled)tira.focus({preventScroll:true})};
be.onclick=()=>{toca();if(vuelta)vuelta.fin();acaba();if(!lleno())return;guarda();const f=fase===3;if(f)fase=2;dicho.add('tapaazul').add('tapaamarillo').add('tapatazaA').add('tapatazaB').add('tapanota').add('tapaplato');if(!intro||fase>1)di(f?`${Las(ahora())} otra vez. Cada uno a su hora.`:`${Las(ahora())} en todas partes. Qué descanso.`,2600,true);regresa(new Float32Array(des.length),1.1,1.3,mira);botones();tira.focus({preventScroll:true})};

/* ---------- si nadie toca nada, una pincelada de muestra, y se deshace ---------- */
const paraDemo=()=>{if(!demo)return;demo=null;G=null;const m=pila.pop();if(m){des.set(m);C.mapa(des,MH)}esconde();botones()};
const muestra=()=>{if(tocado||demo||!listo||document.hidden)return;di(`Tu pincel lleva ${las(hp)}. Pinta donde quieras y ahí serán ${las(hp)}.`,2500);if(calma.matches)return;const[x0,x1,y]=modo==='ancha'?[.26,.56,.40]:[.24,.62,.42];demo={t:performance.now(),x0,x1,y};empieza(x0,y)};
const pasoDemo=t=>{const T=(t-demo.t)/1000,u=sua(0,1,T/1.7),x=mez(demo.x0,demo.x1,u),y=demo.y+.05*Math.sin(u*9);if(T<1.7&&G){lleva(x,y);ensena(x,y,true,true)}else if(T>3.2){const m=pila.pop();demo=null;G=null;gastado=0;esconde();if(m)regresa(m,.7,0)}};

/* ---------- tamaño y formato ---------- */
let pide=0,fina=1,lento=0;
const mide=async()=>{const w=innerWidth,h=innerHeight,m=w/h<.95?'alta':'ancha',forma=m==='alta'?'pie':h<520?'lado':'mesa';raiz.dataset.forma=forma;raiz.style.setProperty('--ar',COCINA[m].W/COCINA[m].H);raiz.style.setProperty('--pie',m==='alta'?(w<600?'290px':'262px'):'214px');
  if(m!==modo){const n=++pide;paraDemo();acaba();pid=null;listo=false;pincel.hidden=eh.hidden=true;let ok;try{ok=await C.pon(m)}catch{if(n===pide){modo='';voz.textContent='No ha llegado la pintura. Prueba a recargar la página.'}return}if(!ok||n!==pide)return;
    /* al girar el aparato se conserva lo pintado, aunque los muebles cambien de sitio */
    const v=des,vh=MH;modo=m;D=COCINA[m];MH=Math.round(MW*D.H/D.W);const cam=a=>{const b=new Float32Array(MW*MH);if(a)for(let j=0;j<MH;j++)for(let i=0;i<MW;i++)b[j*MW+i]=a[Math.min(vh-1,(j+.5)/MH*vh|0)*MW+i];return b};des=cam(v);pila=pila.map(cam);vuelta=null;C.mapa(des,MH);C.aparece=v?9:-.1;t0=performance.now();listo=true;botones();ambiente();if(v)estado();else abre()}
  ancho=lz.clientWidth;alto=lz.clientHeight;const d=Math.min(devicePixelRatio||1,2)*fina,W=Math.round(Math.min(ancho*d,1900)),H=Math.round(W*alto/ancho);if(lz.width!==W||lz.height!==H){lz.width=W;lz.height=H;C.vivo=1}};
const abre=()=>{const t=ahora();
  /* el pincel empieza con la hora más distinta a la de ahora: el primer toque se tiene que notar */
  listas();elige(t>6.7&&t<19.7?3:12.75);di(`${son(t)} ${las(t)}. Aquí también.`,2300);mira();espera=setTimeout(muestra,2600)};

/* ---------- cada fotograma ---------- */
let tm=0,tr=0;
const paso=t=>{requestAnimationFrame(paso);const dt=Math.min(.1,(t-ultimo)/1000);ultimo=t;if(!listo)return;
  if(C.aparece<1.6){C.aparece=calma.matches?9:(t-t0)/1000*.62-.05;C.vivo=2}
  if(vuelta)vuelta.paso(t);if(demo)pasoDemo(t);
  if(onda>=0){onda+=dt;const f=C.onda[3]||.01;C.onda[2]=onda*.62;C.onda[3]=Math.max(0,f-dt*(fase===3?.42:.5));C.vivo=1;if(onda>2.4){onda=-1;C.onda[3]=0}}
  if(sucio&&t-tm>140){tm=t;sucio=false;mira();ambiente()}
  /* quieto, basta con mirar el reloj de vez en cuando */
  if(t-tr>5000){tr=t;C.vivo=Math.max(C.vivo,.5);}
  if(C.vivo>0){C.dibuja(ahora(),dt);
    /* si el aparato va justo, menos puntos */
    if(!navigator.webdriver&&fina>.55){lento=dt>.034&&dt<.1?lento+1:Math.max(0,lento-.5);if(lento>24){fina*=.8;lento=0;mide()}}}};

if(!C.gl)voz.textContent='Este navegador no puede pintar la cocina. Prueba con otro más reciente.';
else{addEventListener('resize',mide);lz.addEventListener('webglcontextrestored',()=>{if(listo){C.mapa(des,MH);C.vivo=3}});mide();requestAnimationFrame(paso)}
window.pruebaD={get mapa(){return des},get modo(){return modo},get listo(){return listo&&C.aparece>1.3},get fase(){return fase},get tengo(){return tengo.size},get hp(){return hp},cosas:()=>D.cosas.filter(vista).map(c=>c.q+'@'+c.x.toFixed(2)),en,hora:(x,y)=>mod(ahora()+en(x,y)),D:()=>D,elige,L:LISTA,cual,C};
}
