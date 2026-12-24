/* La mañana y la tarde: las horas, cuatro colores, doce pinceladas y mediodía */
{
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)],{mezcla,lab,css,lineal,lim,mez,azar,PIG}=Pintura,Q=mezcla,calma=matchMedia('(prefers-reduced-motion:reduce)').matches;
const texto=(s,t)=>{const e=$(s);if(e.textContent!==t)e.textContent=t},pulsa=(l,b)=>l.forEach(x=>x.setAttribute('aria-pressed',x===b)),PX=()=>innerWidth<800?.8:1;
/* si el lienzo aún se está preparando, espera a que acabe */
const listo=(m,f)=>{if(!m.S)return;if(m.tapa)m.cola.push({haz:f});else f()};
const aLab=c=>{const[r,g,b]=c.map(v=>{v/=255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4}),f=t=>t>.008856?Math.cbrt(t):7.787*t+16/116,X=f((.4124*r+.3576*g+.1805*b)/.9505),Y=f(.2126*r+.7152*g+.0722*b),Z=f((.0193*r+.1192*g+.9505*b)/1.089);return[116*Y-16,500*(X-Y),200*(Y-Z)]};
/* busca la mezcla de pigmentos que más se parece a un color de pantalla */
let G=null;const tono=c=>{if(!G){const r=azar(4),P=['amarillo','ocre','bermellon','laca','ultramar','cobalto','viridiana','sombra','blanco'];G=[];for(let i=0;i<9000;i++){const o={},k=1+(r()*3|0);for(let j=0;j<k;j++)o[P[r()*P.length|0]]=Math.pow(r(),2.2)+.004;if(r()<.75)o.blanco=(o.blanco||0)+Math.pow(r(),1.3)*3;const q=mezcla(o),l=lab(q);G.push([l.L,l.a,l.b,q])}}
  const l=aLab(c);let b=1e9,m;for(const g of G){const d=(g[0]-l[0])**2+(g[1]-l[1])**2+(g[2]-l[2])**2;if(d<b){b=d;m=g[3]}}return m};
/* carboncillo: oscurece el fondo seco, y la pintura lo tapa */
const carbon=(S,f)=>{for(let y=0;y<S.H;y++)for(let x=0;x<S.W;x++){const a=f(x,y);if(a>.01)for(let b=0,i=(y*S.W+x)*8;b<8;b++)S.sec[i+b]*=1-a}S.sucio(0,0,S.W,S.H)};
const linea=(S,puntos,R=1.6,a=.55)=>{const m=new Float32Array(S.W*S.H),r=azar(3);for(let i=1;i<puntos.length;i++){const[p,q]=[puntos[i-1],puntos[i]],n=Math.ceil(Math.hypot(q[0]-p[0],q[1]-p[1]));for(let k=0;k<=n;k++){const x=mez(p[0],q[0],k/n),y=mez(p[1],q[1],k/n),w=a*(.5+r()*.5);for(let j=Math.floor(y-R-1);j<=y+R+1;j++)for(let i2=Math.floor(x-R-1);i2<=x+R+1;i2++)if(i2>=0&&j>=0&&i2<S.W&&j<S.H){const d=Math.hypot(i2-x,j-y);if(d<R+.5){const c=j*S.W+i2;m[c]=Math.max(m[c],w*lim(R+.5-d,0,1))}}}}carbon(S,(x,y)=>m[y*S.W+x])};

let hayGL=false;
/* ---------- 6. las horas ---------- */
{
  const W=720,H=576,cv=$('#horas'),mo=$('#h-modelo'),reloj=$('#h-hora'),bt=$('#h-pausa'),DURA=90,NUM=['','una','dos','tres','cuatro','cinco','seis','siete','ocho','nueve','diez','once','doce'];
  /* hora, sol, sombra */
  const LUZ=[[7,[.95,.46,.26],[.17,.19,.33]],[9,[.98,.75,.48],[.20,.25,.39]],[13,[.70,.65,.56],[.25,.29,.38]],[17,[1.04,.73,.38],[.23,.25,.42]],[19.4,[1.12,.40,.15],[.19,.15,.32]],[20.4,[.22,.07,.05],[.10,.11,.24]],[21,[0,0,0],[.055,.075,.17]]];
  let h=9,anda=false,empezado=false,ant=0,foto=null,fh=-9,hechas=new Float32Array(180*144),R=20,fin=false,guiada=false;
  const rot=t=>{bt.textContent=calma?'Lienzo limpio':t};
  const nombra=x=>{const n=Math.floor(x+.25),k=n%12||12;return(k===1?'la ':'las ')+NUM[k]+(n<12?' de la mañana':n<14?' del mediodía':n<20?' de la tarde':' de la noche')};
  const pinta=()=>{if(!c.listo)return;let i=0;while(i<LUZ.length-2&&LUZ[i+1][0]<h)i++;const[a,b]=[LUZ[i],LUZ[i+1]],t=lim((h-a[0])/(b[0]-a[0]),0,1);c.tinte=a[1].map((v,j)=>mez(v,b[1][j],t));c.amb=a[2].map((v,j)=>mez(v,b[2][j],t));
    const f=(h-13.6)/7*1.25,s=[Math.sin(f)*1.05,.2+.8*Math.max(0,Math.cos(f)),.5],m=Math.hypot(...s),p=c.c.limon;c.L=p.map((v,j)=>v+s[j]/m*9);c.X=s.map(v=>-v/m);c.ancho=3;foto=c.foto();fh=h};
  const dime=()=>{reloj.value=h;reloj.setAttribute('aria-valuetext','Son '+nombra(h));texto('#h-son','Son '+nombra(h)+'.')};
  const c=new Cuarto(mo,{recorte:[.40,.215,.547,.70],al:()=>{pinta();if(m?.S&&!m.dib)dibujo()}});
  const color=(x,y)=>{if(!foto||Math.abs(fh-h)>(guiada?.3:.08))pinta();if(!foto)return Q({ocre:1});const X=lim(x*foto.w|0,2,foto.w-3),Y=lim(y*foto.h|0,2,foto.h-3),o=[0,0,0];for(let j=-2;j<3;j++)for(let i=-2;i<3;i++)for(let b=0;b<3;b++)o[b]+=foto.D[((Y+j)*foto.w+X+i)*4+b]/25;return tono(o)};
  const marca=(x,y,R)=>{const r=R/4*.8,X=x/4,Y=y/4;for(let j=Math.max(0,Y-r|0);j<Math.min(144,Y+r);j++)for(let i=Math.max(0,X-r|0);i<Math.min(180,X+r);i++)if((i-X)**2+(j-Y)**2<r*r)hechas[j*180+i]=h};
  const dibujo=()=>{if(!c.listo)return;m.dib=true;const id=new Uint8Array(W*H);for(let y=0;y<H;y++)for(let x=0;x<W;x++)id[y*W+x]=c.cosa(x/W,y/H);const r=azar(2);carbon(m.S,(x,y)=>{if(x<2||y<2||x>W-3||y>H-3)return 0;const v=id[y*W+x];return v!==id[y*W+x+2]||v!==id[(y+2)*W+x]||v!==id[y*W+x-1]?.35+r()*.3:0})};
  const cuenta=()=>{const s={};for(let j=0;j<144;j+=2)for(let i=0;i<180;i+=2){const v=hechas[j*180+i];if(!v)continue;const k=c.cosa(i/180,j/144);(s[k]||=[]).push(v)}const md=k=>s[k]?.length>12?s[k].sort((a,b)=>a-b)[s[k].length>>1]:0,L=md(2),J=md(3),P=md(1);
    const p=[L&&`Tu limón es de ${nombra(L)}`,J&&`${L?'la':'La'} jarra, de ${nombra(J)}`,P&&`${L||J?'el':'El'} paño, de ${nombra(P)}`].filter(Boolean);return p.length>1?p.join('; ')+'. Y caben en la misma mesa.':p.length?p[0].replace('jarra, de','jarra es de').replace('paño, de','paño es de')+'.':'Se ha hecho de noche y el lienzo sigue vacío. A Monet también le pasaría algún día.'};
  const acaba=()=>{anda=false;fin=true;rot('Otro día');texto('#h-voz',cuenta())};
  const tic=t=>{if(!anda)return;const d=Math.min(400,t-ant);ant=t;h=Math.min(21,h+d/1000*14/DURA);dime();if(Math.abs(h-fh)>.045)pinta();if(h>=21)acaba();else requestAnimationFrame(tic)};
  const corre=()=>{if(anda||calma)return;anda=true;fin=false;rot('Parar el reloj');ant=performance.now();requestAnimationFrame(tic)};
  const m=new Mano(cv,{W,H,percance:{s:'horas',tipos:['gota','salpica','manga']},fondo:Q({blanco:7,ocre:2.2,sombra:.6}),ancho:()=>+$('#h-ancho').value*PX(),prepara:m=>{m.S.luz=[-.6,-.5,.6];dibujo()},
    empieza:(m,x,y)=>{if(!c.listo)return false;if(guiada){guiada=false;texto('#h-voz','');corre()}if(!empezado){empezado=true;corre()}R=m.R();m.pincel.moja(color(x/W,y/H),1,0)},
    gesto:{baja:(x,y,p,r)=>{marca(x,y,r);m.pincel.baja(m.S,x,y,p,r,0)},mueve:(x,y,p)=>{marca(x,y,R);m.pincel.mueve(x,y,p)},sube:()=>m.pincel.sube()},acaba:()=>{if((calma||fin)&&!guiada)texto('#h-voz',cuenta())}});
  const nuevo=()=>{m.cola=[];m.S?.limpia();hechas.fill(0);h=7;fin=false;empezado=false;guiada=false;anda=false;rot('Poner el reloj');texto('#h-voz','');dime();pinta()};
  bt.onclick=()=>{if(guiada){guiada=false;m.cola=[];rot('Seguir');texto('#h-voz','');return}if(fin){nuevo();return}if(anda){anda=false;rot('Seguir')}else{empezado=true;corre()}};if(calma){rot();bt.onclick=nuevo;texto('#h-dice','Mueve la hora cuando quieras. El pincel coge el color que hay en ese sitio a esa hora. Tú eliges dónde y cuándo.')}
  reloj.oninput=()=>{h=+reloj.value;if(anda){anda=false;rot('Seguir')}empezado=true;fin=false;dime();pinta()};
  /* el pincel pinta solo, de fuera adentro, mientras pasa un día corto */
  $('#h-ver').onclick=()=>{if(!m.S||!c.listo)return;nuevo();guiada=true;empezado=true;const r=azar(8),L=[],E=c.im[0];const manda=[[0,30,1],[1,30,1],[3,17,2],[1,16,2],[2,12,3],[3,9,3]];
    for(const[k,R0,orden]of manda){const n={0:60,1:70,2:70,3:90}[k]*(R0>20?1:.9);let puestas=0,int=0;while(puestas<n&&int++<4000){const x=r()*W,y=r()*H;if(c.cosa(x/W,y/H)!==k)continue;const an=k===0?-.7+r()*.6:k===1?-.25+r()*.5:k===2?-.2+(r()-.5)*.5:1.2+(r()-.5)*.8,l=R0*(1.2+r()*.9),p=[];for(const t of[-1,-.4,.3,1]){let X=x+Math.cos(an)*l*t,Y=y+Math.sin(an)*l*t;if(c.cosa(lim(X/W,0,.999),lim(Y/H,0,.999))===k)p.push([X,Y,.6])}if(p.length<2)continue;puestas++;L.push({haz:(S,me)=>{const[a,b]=p[p.length>>1];p.forEach(q=>marca(q[0],q[1],R0));me.pon({q:color(a/W,b/H),R:R0,l:.95,p})}})}}
    /* el día avanza con las pinceladas, vaya el aparato como vaya */
    const N=L.length;L.forEach((s,i)=>{const f=s.haz;s.haz=(S,me)=>{h=7+13.9*(calma?Math.floor(i/N*6)/6:i/N);if(i%4===0)dime();if(Math.abs(h-fh)>.16)pinta();f(S,me)}});L.push({haz:()=>{h=21;dime();pinta();guiada=false;acaba()}});
    m.cola=L;m.ritmo=.62;rot('Parar');texto('#h-voz','Un día corto.')};
  hayGL=!!c.gl;dime();window.pruebaH={m,c,cuenta,get h(){return h},set h(v){h=v;dime();pinta()}};
}

/* ---------- 7. cuatro colores ---------- */
{
  const O=[['blanco','Blanco'],['ocre','Ocre'],['bermellon','Bermellón'],['negro','Negro']],W=700,PR=W/4*.27,PY=PR*1.5,H=430;
  const PIEL={infanta:['La mejilla de la infanta',[244,186,176]],bacon:['La señora Bacon, junto a la nariz',[177,141,110]],pareja:['La frente de Juan de Pareja',[159,106,83]],zorn:['Zorn, en la sombra',[138,93,82]]};
  let cual='bacon',llena=false,receta=null;
  const montones=S=>O.forEach(([n],i)=>S.monton((i+.5)*W/4,PY,PR,PIG[n],i+1));
  const mira=()=>{const k=m.pincel.color(),e=$('#z-mio');if(!llena){e.style.background='';e.textContent='Tu pincel, limpio';texto('#z-voz','');return}
    const l=lab(k),t=aLab(PIEL[cual][1]),d=[t[0]-l.L,t[1]-l.a,t[2]-l.b],D=Math.hypot(...d);e.style.background=css(k);e.style.color=l.L>55?'#2a1c12':'#fff6e8';e.textContent='Tu mezcla';
    const A=[[Math.abs(d[0]),d[0]>0?'Está oscura. Pide blanco.':'Está clara. Un poco de negro, con cuidado.'],[Math.abs(d[1])*1.15,d[1]>0?'Le falta rojo.':'Demasiado rojo. Tápalo con ocre o blanco.'],[Math.abs(d[2]),d[2]>0?'Le falta ocre.':'Demasiado fría. Un poco de ocre.']].sort((a,b)=>b[0]-a[0]);
    texto('#z-voz',D<6?'Esa es. Con cuatro tubos.':(D<13?'Muy cerca. ':'')+A[0][1])};
  const m=new Mano($('#z-paleta'),{W,H,fondo:Q({ocre:5,sombra:3,bermellon:.5,blanco:.7}),trama:.12,brillo:.6,ancho:()=>17*PX(),
    prepara:m=>{const S=m.S,v=(x,y)=>.86+.09*Math.sin(y*.16+2.2*Math.sin(x*.006+y*.011)+.8*Math.sin(x*.017))+.05*Math.sin(y*.9+x*.01);carbon(S,(x,y)=>1-Math.sqrt(v(x,y)));montones(S);mira()},
    empieza:(m,x,y)=>{const i=Math.floor(x/W*4);if(y<PY+PR*1.2&&Math.hypot(x-(i+.5)*W/4,y-PY)<PR*1.3){llena?m.pincel.pizca(PIG[O[i][0]],.45):m.pincel.moja(PIG[O[i][0]],1,0);llena=true}},
    acaba:m=>{montones(m.S);if(m.pincel.carga>.02)llena=true;mira()}});
  $('#z-tubos').innerHTML=O.map(([n,t])=>`<button data-n="${n}" class="tarro" style="--c:${css(PIG[n])}">${t}</button>`).join('');
  const echa=(n,t=.16)=>{llena?m.pincel.pizca(PIG[n],t):m.pincel.moja(PIG[n],1,0);llena=true;mira()};
  $('#z-tubos').onclick=e=>{const b=e.target.closest('button');if(b){m.cola=[];echa(b.dataset.n)}};
  $('#z-trapo').onclick=()=>{m.pincel.trapo();llena=false;m.cola=[];mira()};
  const elige=n=>{cual=n;const[t,c]=PIEL[n];$('#z-suyo').style.background=`rgb(${c})`;$('#z-suyo').style.color=c[1]>120?'#2a1c12':'#fff6e8';texto('#z-suyo',t);pulsa($$('#z-pieles button'),$(`#z-pieles [data-p=${n}]`));mira()};
  $('#z-pieles').onclick=e=>{const b=e.target.closest('button');if(b)elige(b.dataset.p)};
  /* la receta: se prueba con partes enteras y se echa de verdad en el pincel */
  const busca=()=>{const t=aLab(PIEL[cual][1]);let b=1e9,o;for(let w=1;w<=20;w++)for(let y=0;y<=8;y++)for(let r=0;r<=6;r++)for(let k=0;k<=3;k++){const l=lab(Q({blanco:w,ocre:y,bermellon:r,negro:k})),d=Math.hypot(l.L-t[0],l.a-t[1],l.b-t[2])+(w+y+r+k)*.05;if(d<b){b=d;o=[w,y,r,k]}}return o};
  $('#z-ver').onclick=()=>{if(!m.S)return;const p=busca();m.pincel.trapo();llena=false;m.S.limpia();montones(m.S);const L=[],y0=PY+PR*1.2+(H-PY-PR*1.2)/2;let s=0;
    p.forEach((n,i)=>{if(!n)return;const q=PIG[O[i][0]];s+=n;const t=n/s;L.push({haz:()=>{echa(O[i][0],t);texto('#z-voz','')}});const c=m.pincel;L.push({haz:S=>{const x0=(i+.5)*W/4;c.baja(S,x0,PY+PR*.5,.5,22,0);for(let k=1;k<=8;k++)c.mueve(mez(x0,W/2,k/8),mez(PY+PR*.5,y0,k/8),.5);c.sube();c.moja(suma(p,i),1,0)}});for(let g=0;g<5;g++)L.push({haz:S=>{c.moja(suma(p,i),1,0);c.baja(S,W/2-90,y0+g*13-26,.75,26,0);for(let k=1;k<=10;k++)c.mueve(W/2-90+18*k,y0+g*13-26+16*Math.sin(k*.9+g),.75);c.sube()}})});
    L.push({haz:S=>{montones(S);llena=true;mira();const N=['de blanco','de ocre','de bermellón','de negro'];texto('#z-voz','Partes: '+p.map((n,i)=>n?n+' '+N[i]:'').filter(Boolean).join(', ')+'.')}});m.cola=L;m.ritmo=.07;m.resto=1};
  const suma=(p,i)=>Q(Object.fromEntries(O.slice(0,i+1).map(([n],j)=>[n,p[j]+1e-6])));
  $('#z-gris').style.setProperty('--gris',css(Q({negro:1,blanco:4,ocre:.45})));$('#z-tapa').onclick=e=>{const t=$('#z-gris').classList.toggle('solo');e.target.textContent=t?'Volver a ponerlos':'Tapar el ocre y el rojo';texto('#z-gvoz',t?'Gris. Sin más.':'')};
  elige('bacon');window.pruebaZ={m,busca,elige};
}

/* ---------- 8. doce pinceladas ---------- */
{
  const E=.72,W=720,H=576,T=[['sombra','Sombra',{sombra:4,laca:.7,ultramar:.7,ocre:.6}],['hondo','Limón en sombra',{ocre:4.5,sombra:1.1,amarillo:2.2}],['limon','Limón',{amarillo:7,ocre:1.6,blanco:.3}],['claro','Limón al sol',{amarillo:6,blanco:4.5}],['luz','Luz',{blanco:12,amarillo:.7}]].map(([n,t,o])=>[n,t,Q(o)]);
  let serie=[],act=null,cual='limon',modo='pinta',ulti=[],secO=null,vx,vy,vR;const X=Limon.mundo;
  const cuenta=()=>{const n=modo==='pinta'?12-serie.length:0;$('#d-puntos').innerHTML=Array.from({length:12},(_,i)=>`<i class="${i<serie.length?'ya':''}"></i>`).join('');texto('#d-quedan',serie.length>=12?'Doce.':n===1?'Te queda una.':`Te quedan ${n}.`)};
  $('#d-colores').innerHTML=T.map(([n,t,q])=>`<button data-n="${n}" class="tarro" style="--c:${css(q)}" aria-pressed="${n===cual}">${t}</button>`).join('');
  $('#d-colores').onclick=e=>{const b=e.target.closest('button');if(b){cual=b.dataset.n;pulsa($$('#d-colores button'),b)}};
  const m=new Mano($('#doce'),{W,H,E,fondo:Q({sombra:4,viridiana:1.4,ultramar:.7,ocre:.8}),ancho:()=>+$('#d-ancho').value*PX(),
    prepara:m=>{const r=azar(6),L=[];for(let i=0;i<70;i++){const x=(i*.75488%1)*1100-50,y=(i*.56984%1)*490;L.push({q:Q({sombra:4,viridiana:1+r(),ultramar:.5+r()*.4,ocre:.6+r()*.6,blanco:r()*.5}),R:46,l:.8,p:[[x-100,y+50,.8],[x,y,.8],[x+100,y-40,.7]]})}
      for(let i=0;i<60;i++){const x=(i*.75488%1)*1100-50,y=525+(i*.56984%1)*300;L.push({q:Q({blanco:7,ocre:.7+r()*.5,sombra:.5+r()*.5,viridiana:.12}),R:36,l:.85,p:[[x-120,y+r()*16,.8],[x,y,.8],[x+120,y-r()*16,.7]]})}
      L.push({haz:S=>{S.seca(.5);linea(S,[...Limon.contorno(),Limon.contorno()[0]].map(p=>[p[0]*E,p[1]*E]),1.5,.75);m.tapa=false}});m.tapa=true;m.deprisa=true;m.cola=L},
    empieza:(m,x,y)=>{if(modo==='bordes')return true;if(modo!=='pinta')return false;if(serie.length>=12){texto('#d-voz','Ya van doce. Manos quietas.');return false}const q=T.find(t=>t[0]===cual)[2];act={q,R:m.R(),l:1.15,p:[]};m.pincel.moja(q,1.15,0)},
    gesto:{baja:(x,y,p,R)=>{if(modo==='bordes'){vx=x;vy=y;vR=34*m.S.W/m.cv.clientWidth*PX();ablanda(m.S,x,y,vR,.35);return}act.p.push([x/E,y/E,p]);act.R=R/E;m.pincel.baja(m.S,x,y,p,R,0)},mueve:(x,y,p)=>{if(modo==='bordes'){const d=Math.hypot(x-vx,y-vy),n=Math.min(8,Math.floor(d/(vR*.3)));if(!n)return;for(let i=1;i<=n;i++)ablanda(m.S,mez(vx,x,i/n),mez(vy,y,i/n),vR,.5);vx=x;vy=y;return}act.p.push([x/E,y/E,p]);m.pincel.mueve(x,y,p)},sube:()=>{if(modo==='bordes')return;m.pincel.sube();serie.push(act)}},
    acaba:()=>{if(modo==='bordes'){requestAnimationFrame(mira);return}cuenta();texto('#d-voz','');if(serie.length===12){modo='fin';texto('#d-voz','No se toca más. Mira cómo lo has hecho.');setTimeout(()=>repite(serie),1100)}}});
  const exacto=s=>S=>{const b=m.robot;b.moja(s.q,s.l,0);const[a,...c]=s.p;b.baja(S,a[0]*E,a[1]*E,a[2],s.R*E,0);for(const d of c)b.mueve(d[0]*E,d[1]*E,d[2]);b.sube()};
  const repite=(l,voz)=>{if(!l.length||!m.S)return;m.cola=[];m.deprisa=false;repon();m.S.limpia();modo='mira';m.ritmo=.028;m.resto=.4;m.cola=l.map((s,i)=>({haz:S=>{exacto(s)(S);texto('#d-n',i+1+'')}}));m.cola.push({haz:()=>{texto('#d-n','');modo=serie.length>=12?'fin':'nuestra';ulti=l;$('#d-bordes').hidden=l.length<12;texto('#d-voz',voz||'Doce, en orden. Ninguna se ha arrepentido.')}});};
  $('#d-raspa').onclick=()=>{if(!m.S||m.tapa)return;m.cola=[];repon();$('#d-bordes').hidden=true;if(modo==='nuestra'||modo==='mira'||modo==='bordes')m.S.limpia();else{m.S.raspa();window.Sonido?.raspa()}serie=[];modo='pinta';texto('#d-n','');cuenta();texto('#d-voz','Raspado. Vuelves a tener doce.')};
  const f=(q,R,p,a=.75)=>{const c=T.find(t=>t[0]===q)[2],o=[];for(let i=1;i<p.length;i++)for(let k=i===1?0:1;k<=6;k++)o.push([mez(p[i-1][0],p[i][0],k/6),mez(p[i-1][1],p[i][1],k/6),a]);return{q:c,R,l:1.2,p:o}};
  const NUESTRA=[f('sombra',34,[[480,606],[640,612],[800,556]]),f('hondo',78,[X(-.72,.2),X(0,.36),X(.72,.12)]),f('limon',80,[X(-.74,-.1),X(0,-.22),X(.74,-.08)]),f('limon',44,[X(-.42,-.46),X(.1,-.55),X(.5,-.36)]),f('hondo',30,[X(-.62,.44),X(0,.62),X(.56,.44)]),f('limon',24,[X(.6,.02),X(.85,.02),X(1.08,.01)],.7),f('hondo',20,[X(-.72,.12),X(-1.02,.03)],.6),f('claro',40,[X(-.62,-.26),X(-.15,-.4),X(.3,-.4)]),f('limon',26,[X(-.45,.14),X(.15,.2),X(.66,.1)],.65),f('claro',11,[X(.72,-.07),X(1.02,-.05)],.6),f('sombra',10,[X(-.3,.78),X(.12,.79),X(.52,.64)],.55),f('luz',18,[X(-.44,-.4),X(-.14,-.46)],.8)];
  $('#d-ver').onclick=()=>listo(m,()=>{serie=[];cuenta();repite(NUESTRA,'Estas son las nuestras. Raspa y haz las tuyas.')});$('#d-otra').onclick=()=>repite(serie);
  /* los bordes: un pincel seco y blando mezcla la pintura con lo que tiene al lado, también el fondo */
  const ablanda=(S,cx,cy,R,f)=>{const{W,H,k,h,sec}=S,s=R*(.14+.22*Math.random()),g=Math.random()*3.14,a=Math.round(Math.cos(g)*s),c=Math.round(Math.sin(g)*s),V=[[a,c],[-a,-c],[-c,a],[c,-a]],x0=Math.max(1,cx-R|0),x1=Math.min(W-2,cx+R|0),y0=Math.max(1,cy-R|0),y1=Math.min(H-2,cy+R|0),v=new Float32Array(9);
    for(let Y=y0;Y<=y1;Y++)for(let X=x0;X<=x1;X++){const d=((X-cx)**2+(Y-cy)**2)/(R*R);if(d>=1)continue;const w=f*(1-d),n=Y*W+X,N=V.map(([i,j])=>lim(Y+j,0,H-1)*W+lim(X+i,0,W-1));let q=0;for(const j of N)q+=h[j];
      for(let b=0;b<8;b++){const l=(sec[N[0]*8+b]+sec[N[1]*8+b]+sec[N[2]*8+b]+sec[N[3]*8+b])/4;sec[n*8+b]=Math.round(mez(sec[n*8+b],l,w))}
      const l=q/4,nh=mez(h[n],l,w);if(nh<.003){h[n]=nh;continue}v.fill(0);for(const j of N)for(let b=0;b<9;b++)v[b]+=k[j*9+b]*h[j]/4;for(let b=0;b<9;b++)k[n*9+b]=(k[n*9+b]*h[n]*(1-w)+v[b]*w)/nh;h[n]=nh}
    S.sucio(cx-R-2,cy-R-2,cx+R+2,cy+R+2)};
  const repon=()=>{if(secO&&m.S){m.S.sec.set(secO);m.S.sucio(0,0,W,H)}secO=null;$('#d-ablanda').setAttribute('aria-pressed',false)};
  /* qué borde del limón corta más, en ocho direcciones */
  const DIR=['de la derecha','de abajo a la derecha','de abajo','de abajo a la izquierda','de la izquierda','de arriba a la izquierda','de arriba','de arriba a la derecha'];
  const nitidez=()=>{const S=m.S,A=DIR.map(()=>[0,0]),cx=505*E,cy=455*E,Lu=(x,y)=>{const i=(lim(y|0,0,H-1)*W+lim(x|0,0,W-1))*4;return S.rgb[i]*.3+S.rgb[i+1]*.6+S.rgb[i+2]*.1};
    for(const[px,py]of Limon.contorno()){const x=px*E,y=py*E,an=Math.atan2(y-cy,x-cx),c=Math.cos(an),s=Math.sin(an),o=A[(Math.round(an/.7854)+8)%8];let g=0;for(let d=-34;d<34;d+=2){let u=0,v=0;for(const t of[-4,0,4]){u+=Lu(x+c*d-s*t,y+s*d+c*t);v+=Lu(x+c*(d+7)-s*t,y+s*(d+7)+c*t)}g=Math.max(g,Math.abs(u-v)/3)}o[0]+=g;o[1]++}return A.map(o=>o[1]?o[0]/o[1]:0)};
  let ini=null;const mira=()=>{m.S.pinta();const a=nitidez(),bl=a.filter((v,i)=>v<ini[i]*.62).length,i=a.indexOf(Math.max(...a));texto('#d-bvoz',bl<2?'Sigue. Pasa por donde el limón toca el fondo.':a[i]<Math.max(...ini)*.45?'Todo blando. Ahora la vista no sabe dónde pararse.':`El que más corta es el ${DIR[i]}. Mira a ver si se te van ahí los ojos.`)};
  $('#d-ablanda').onclick=()=>{if(modo==='mira'||!m.S)return;m.cola=[];if(modo!=='bordes'){m.S.pinta();if(!secO)secO=m.S.sec.slice();ini=nitidez();modo='bordes';$('#d-ablanda').setAttribute('aria-pressed',true);texto('#d-bvoz','El pincel va seco. Frota los bordes y deja uno sin tocar.')}};
  $('#d-vuelve').onclick=()=>{if(modo==='mira'||!m.S)return;m.cola=[];repon();m.S.limpia();for(const s of ulti)exacto(s)(m.S);modo=serie.length>=12?'fin':'nuestra';texto('#d-bvoz','Bordes como estaban.')};
  cuenta();window.pruebaD={m,get serie(){return serie},NUESTRA};
}

/* ---------- 9. mediodía ---------- */
{
  const W=600,H=720,izq=v=>.15+.035*Math.sin(v*4+.4)-.02*v,der=v=>.87-.05*v+.04*Math.sin(v*5+1),sup=u=>.09+.022*Math.sin(u*Math.PI)*1.6,inf=u=>.88+.022*Math.sin(u*8+.6)-.05*u;
  const uv=(x,y)=>{x/=W;y/=H;const v0=lim((y-.09)/.79,0,1),u=(x-izq(v0))/(der(v0)-izq(v0));return[u,(y-sup(u))/(inf(u)-sup(u))]},dentro=(x,y)=>{const[u,v]=uv(x,y);return u>0&&u<1&&v>0&&v<1};
  const C={sol:['Al sol','crema',[252,243,216]],sombra:['En sombra','azul violeta',[158,170,214]],mar:['Hacia el mar','azul verdoso',[170,205,212]],arena:['Cerca de la arena','rosa tostado',[222,186,166]],trasluz:['Al trasluz','dorado',[243,214,150]]};
  /* la sábana: pliegues que bajan desde las pinzas, con el sol a la derecha */
  const mira=(x,y)=>{const[u,v]=uv(x,y),f=u*3.1+.32*Math.sin(v*2.4+u*2)-v*.55,s=Math.cos(f*Math.PI*2)+.35*Math.cos(f*Math.PI*4+1.3*v+.7);
    if(s>.42)return'sol';if(s>.12)return'trasluz';if(v>.70+.05*Math.sin(u*9))return'arena';if(u<.34&&s<-.35)return'mar';return'sombra'};
  let cual='sol',busco=false,vacio=null,marea=null;const cv=$('#mediodia'),vt=$('#s-viento');let zona,mascara;
  const pal=()=>{pulsa($$('#s-colores button'),busco?$('#s-puro'):$(`#s-colores [data-n=${cual}]`))};
  $('#s-colores').innerHTML=Object.entries(C).map(([n,[t,k,c]])=>`<button data-n="${n}" class="tarro" style="--c:rgb(${c})" aria-pressed="false">${t}<small>${k}</small></button>`).join('')+'<button id="s-puro" class="tarro" style="--c:#fff" aria-pressed="false">Blanco puro<small>&nbsp;</small></button>';
  $('#s-colores').onclick=e=>{const b=e.target.closest('button');if(!b)return;calla();if(b.id==='s-puro'){busco=true;texto('#s-voz','De ese no queda. Toca la sábana donde lo pondrías y miramos.')}else{busco=false;cual=b.dataset.n;texto('#s-voz','')}pal()};
  const Tn={},q=n=>Tn[n]||=tono(C[n][2]);
  const m=new Mano(cv,{W,H,percance:{s:'mediodia',tipos:['gota','manga']},fondo:Q({ocre:4,blanco:5,sombra:.8}),ancho:()=>+$('#s-ancho').value*PX(),
    prepara:m=>{zona=new Uint8Array(W*H);for(let y=0;y<H;y++)for(let x=0;x<W;x++)zona[y*W+x]=dentro(x,y)?1:0;const r=azar(12),L=[],J=a=>(r()-.5)*2*a;m.S.luz=[.62,-.5,.6];
      for(let i=0;i<200;i++){const y=(i*.56984%1)*H*.80,x=(i*.75488%1)*W*1.1-30,t=y/H/.8,c=t<.12?[150+J(8),196+J(8),226]:[mez(38,96,t)+J(16),mez(104,168,t)+J(16),mez(168,186,t)+J(12)];L.push({q0:c,R:t<.12?24:15,l:.9,p:[[x-60,y+J(5),.7],[x,y+J(4),.8],[x+60,y+J(5),.6]]})}
      for(let i=0;i<34;i++){const y=H*(.14+r()*.6),x=r()*W;L.push({q0:[236,240,232],R:5+y/H*6,l:1.1,p:[[x-16-r()*24,y,.4],[x,y+J(2),.7],[x+16+r()*20,y+J(3),.3]]})}
      for(let i=0;i<60;i++){const y=H*(.78+(i*.56984%1)*.24),x=(i*.75488%1)*W*1.1-30;L.push({q0:[226+J(10),194+J(12),150+J(12)],R:22,l:.9,p:[[x-70,y+J(6),.8],[x,y,.8],[x+70,y+J(6),.6]]})}
      for(let i=0;i<16;i++){const x=110+r()*400,y=H*(.905+r()*.045);L.push({q0:[150+J(8),128+J(8),148+J(8)],R:10,l:.8,p:[[x-50,y,.5],[x,y+J(2),.8],[x+50,y,.4]]})}
      L.push({q0:[92,66,52],R:4,l:1.2,p:[[0,H*.085,.8],[W*.25,H*.1,.8],[W*.5,H*.108,.8],[W*.75,H*.1,.8],[W,H*.08,.8]]});
      const X=L.map(s=>({haz:(S,me)=>me.pon({...s,q:tono(s.q0.map(v=>lim(v,0,255)))})}));
      X.push({haz:S=>{S.seca(.5);S.colorea(0,0,W,H);vacio=new Uint8ClampedArray(S.rgb);S.zona=zona}});
      /* imprimación: los pliegues, apenas dichos */
      const I={sol:[214,212,214],trasluz:[206,202,200],sombra:[176,180,200],mar:[180,188,202],arena:[190,180,186]};
      for(let i=0;i<330;i++){const x=(i*.75488%1)*W,y=(i*.56984%1)*H;if(!dentro(x,y))continue;X.push({haz:(S,me)=>me.pon({q:tono(I[mira(x,y)]),R:13,l:.7,p:caida(x,y,26)})})}
      X.push({haz:S=>{S.seca(.3);const A=[];for(let i=0;i<=40;i++)A.push([mez(izq(0),der(0),i/40)*W,sup(i/40)*H]);for(let i=0;i<=40;i++){const v=i/40;A.push([der(v)*W,mez(sup(1),inf(1),v)*H])}for(let i=40;i>=0;i--)A.push([mez(izq(1),der(1),i/40)*W,inf(i/40)*H]);for(let i=40;i>=0;i--){const v=i/40;A.push([izq(v)*W,mez(sup(0),inf(0),v)*H])}linea(S,A,1,.3);m.tapa=false}});
      m.tapa=true;m.deprisa=true;m.cola=X;if(!calma&&hayGL)$('#s-aire').hidden=false},
    empieza:(m,x,y)=>{calla();if(!dentro(x,y)){texto('#s-voz','Fuera de la sábana ya está pintado.');return false}if(busco){busco=false;cual=mira(x,y);pal();texto('#s-voz',`Ahí yo veo ${C[cual][1]}. Te lo he puesto en el pincel.`)}m.pincel.moja(q(cual),1.05,0)}});
  const caida=(x,y,l)=>{const p=[],[u0]=uv(x,y);for(const t of[-1,-.35,.35,1]){const Y=lim(y+t*l,H*.08,H*.93),v=lim((Y/H-.09)/.79,0,1);p.push([(izq(v)+u0*(der(v)-izq(v)))*W+t*l*.10,Y,.6])}return p};
  $('#s-ver').onclick=()=>listo(m,()=>{m.deprisa=false;calla();busco=false;pal();const r=azar(5),L=[];for(const[R,n,l]of[[17,230,34],[10,260,24]])for(let i=0;i<n;i++){const x=((i+R*7)*.75488%1)*W,y=((i+R*3)*.56984%1)*H;if(!dentro(x,y))continue;const k=mira(x,y);L.push({k,q:q(k),R:R*(.8+r()*.4),l:k==='sol'?1.15:.85,p:caida(x,y,l*(.7+r()*.6))})}
    L.push({haz:()=>texto('#s-voz','Cinco blancos, y ninguno es blanco. Dale aire.')});m.cola=L;m.ritmo=1.6;texto('#s-voz','')});
  $('#s-otra').onclick=()=>{if(!m.S||m.tapa)return;calla();m.cola=[];m.S.limpia();texto('#s-voz','')};

  /* el aire mueve lo que has pintado */
  let g=null,U,corre=false,t0=0,fuerza=0,va=0;
  const calla=()=>{if(!va)return;va=0;corre=false;fuerza=0;window.Sonido?.viento(false);vt.style.opacity=0;texto('#s-aire','Que le dé el aire')};
  const sopla=()=>{const S=m.S;if(!S||m.tapa)return;S.pinta();const w=cv.width,h=cv.height;vt.width=w;vt.height=h;
    if(!g){g=vt.getContext('webgl2',{alpha:false,antialias:false});if(!g)return;const P=g.createProgram();for(const[t,s]of[[g.VERTEX_SHADER,`#version 300 es
in vec2 p;out vec2 u;void main(){u=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0,1);}`],[g.FRAGMENT_SHADER,`#version 300 es
precision highp float;in vec2 u;out vec4 o;uniform sampler2D A,V,M;uniform float t,f;
vec2 mueve(vec2 p){float v=clamp((p.y-.1)/.8,0.,1.),a=f*pow(v,1.25);return vec2(a*(-.055+.03*sin(v*7.-t*3.1+p.x*4.)+.014*sin(v*15.-t*5.3+p.x*9.)),a*(.012+.016*sin(p.x*8.-t*2.6)));}
void main(){vec2 q=u-mueve(u);q=u-mueve(q);float m=smoothstep(.35,.65,texture(M,q).r),v=clamp((q.y-.1)/.8,0.,1.);
  float s=1.+f*v*(.13*sin(v*7.-t*3.1+q.x*13.)+.06*sin(v*15.-t*5.3+q.x*22.));vec3 b=texture(V,u).rgb;
  float so=smoothstep(.35,.65,texture(M,q+vec2(-.02,-.012)).r)*(1.-m);b*=1.-.16*so;vec3 c=texture(A,q).rgb*s;o=vec4(mix(b,c,m),1.);}`]]){const e=g.createShader(t);g.shaderSource(e,s);g.compileShader(e);if(!g.getShaderParameter(e,g.COMPILE_STATUS))console.error(g.getShaderInfoLog(e));g.attachShader(P,e)}
      g.linkProgram(P);g.useProgram(P);U=n=>g.getUniformLocation(P,n);g.bindBuffer(g.ARRAY_BUFFER,g.createBuffer());g.bufferData(g.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),g.STATIC_DRAW);g.enableVertexAttribArray(0);g.bindAttribLocation(P,0,'p');g.vertexAttribPointer(g.getAttribLocation(P,'p'),2,g.FLOAT,false,0,0);g.enableVertexAttribArray(g.getAttribLocation(P,'p'));
      g.pixelStorei(g.UNPACK_ALIGNMENT,1);const tx=(i,n)=>{g.activeTexture(g.TEXTURE0+i);g.bindTexture(g.TEXTURE_2D,g.createTexture());g.uniform1i(U(n),i);for(const k of[g.TEXTURE_MIN_FILTER,g.TEXTURE_MAG_FILTER])g.texParameteri(g.TEXTURE_2D,k,g.LINEAR);for(const k of[g.TEXTURE_WRAP_S,g.TEXTURE_WRAP_T])g.texParameteri(g.TEXTURE_2D,k,g.CLAMP_TO_EDGE)};
      tx(0,'A');tx(1,'V');g.texImage2D(g.TEXTURE_2D,0,g.RGBA,W,H,0,g.RGBA,g.UNSIGNED_BYTE,new Uint8Array(vacio.buffer));tx(2,'M');g.texImage2D(g.TEXTURE_2D,0,g.R8,W,H,0,g.RED,g.UNSIGNED_BYTE,zona.map(v=>v*255))}
    g.activeTexture(g.TEXTURE0);g.texImage2D(g.TEXTURE_2D,0,g.RGBA,g.RGBA,g.UNSIGNED_BYTE,cv);va=1;window.Sonido?.viento(true);t0=performance.now();corre=true;texto('#s-aire','Parar el aire');requestAnimationFrame(aire)};
  const aire=n=>{if(!corre)return;const t=(n-t0)/1000;fuerza=lim(t/1.6,0,1)*(.82+.22*Math.sin(t*.9)+.12*Math.sin(t*2.3));g.viewport(0,0,vt.width,vt.height);g.uniform1f(U('t'),t);g.uniform1f(U('f'),fuerza);g.drawArrays(g.TRIANGLES,0,3);vt.style.opacity=1;requestAnimationFrame(aire)};
  new IntersectionObserver(e=>{if(!e[0].isIntersecting)calla()}).observe(cv);
  $('#s-aire').onclick=()=>va?calla():sopla();pal();window.pruebaS={m,mira,get va(){return va}};
}
}
