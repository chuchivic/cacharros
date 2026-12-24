/* El caso: la queja de los negros y las pruebas que llevan a la ley del contraste. */
{
const{GRISCSS,NEUTROCSS,hebra,ajusta,anima,tejido,alVer,$}=Taller,{mezcla,css,azar,lim,mez}=Pintura;
const T={ // telas y lanas, de los mismos pigmentos que el óleo
  azul:mezcla({ultramar:3,blanco:.5}),violeta:mezcla({ultramar:1,laca:1.3,blanco:.45}),amarillo:mezcla({amarillo:1,blanco:.5}),naranja:mezcla({naranja:1,amarillo:.5}),
  rojo:mezcla({bermellon:1,laca:.4}),verde:mezcla({viridiana:1,amarillo:.25,blanco:.3})};
const NOM={azul:'Azul',violeta:'Violeta',amarillo:'Amarillo',naranja:'Naranja',rojo:'Rojo',verde:'Verde'};
const TELA=Object.fromEntries(Object.entries(T).map(([n,q],i)=>[n,tejido(q,i+20)]));
const NEGRO='#2b2b2b',BLANCO='#f4f4f1';
const boton=(n,p)=>`<button data-n="${n}"${p==null?'':` aria-pressed="${p}"`}><i style="background:${css(T[n])}"></i>${NOM[n]}</button>`;
const marca=(g,b)=>{for(const x of g.querySelectorAll('button'))x.setAttribute('aria-pressed',x===b)};
const llena=(c,n,x,y,w,h)=>{c.fillStyle=c.createPattern(TELA[n],'repeat');c.fillRect(x,y,w,h)};
/* tirar: una hebra baja y deja a su paso un papel que tapa los colores */
function tirador(b,cv,pinta,{no='Tirar de la hebra',si='Devolver los colores',fin}={}){let t=0,para=()=>{};
  const va=a=>{para();para=anima(t,a,1500,v=>{t=v;pinta()},()=>{b.textContent=a?si:no;a&&fin&&fin()})};
  b.onclick=()=>va(t>.5?0:1);new ResizeObserver(()=>pinta()).observe(cv);
  return{get t(){return t},va,cinta(c,w,h){if(t<=0||t>=1)return;const g=lim(w*.028,14,28);hebra(c,[[-20,mez(-g,h+g,t)],[w+20,mez(-g,h+g,t)]],g,t*300)},y:h=>{const g=28;return t<=0?0:mez(-g,h+g,t)}}}

/* 1. la queja */
alVer($('#caso'),()=>{const cv=$('#caso canvas'),g=$('#c-vecino');let vecino='azul',lana=0;const vistas=new Set([0]),vec=new Set;
  /* pliegues: franjas de paño con la sombra negra en medio. El negro es siempre el mismo. */
  const pano=(c,x,w,h,a,b)=>{const n=3,p=w/n,s=new Path2D;llena(c,a,x,0,w,h);
    for(let i=0;i<n;i++){const f=y=>x+p*(i+.5)+Math.sin(y/h*3.1+i*1.7)*p*.1;if(i%2){c.save();c.beginPath();c.rect(x+p*i,0,p,h);c.clip();llena(c,b,x+p*i,0,p,h);c.restore()}
      const L=[],R=[];for(let k=0;k<=30;k++){const y=k/30*h,q=p*(.15+.045*Math.sin(k*.35+i*2));L.push([f(y)-q,y]);R.push([f(y)+q,y])}
      [...L,...R.reverse()].forEach((v,k)=>k?s.lineTo(...v):s.moveTo(...v));s.closePath()}return s};
  const PAR={azul:['azul','violeta'],amarillo:['amarillo','amarillo'],naranja:['naranja','naranja'],verde:['verde','verde']};
  const pinta=()=>{const[c,w,h]=ajusta(cv),m=w/2,gap=Math.max(4,w*.008);c.fillStyle=NEUTROCSS;c.fillRect(0,0,w,h);
    const A=pano(c,0,m-gap,h,'azul','violeta'),B=pano(c,m+gap,m-gap,h,...PAR[vecino]);const y=tira.y(h);if(y>0){c.fillStyle=NEUTROCSS;c.fillRect(0,0,w,y)}
    c.fillStyle=NEGRO;c.fill(A);c.fill(B);
    /* canutillo del tapiz, igual en todo */
    c.fillStyle='rgba(0,0,0,.10)';for(let q=0;q<h;q+=6)c.fillRect(0,q,w,1.5);tira.cinta(c,w,h)};
  const voz=t=>{$('#c-voz').textContent=t};
  g.innerHTML=['azul','amarillo','naranja','verde'].map((n,i)=>boton(n,!i)).join('');g.firstChild.lastChild.textContent='Azul y violeta';
  const tira=tirador($('#c-tira'),cv,pinta,{fin:()=>voz('Los seis negros son el mismo. La lana nunca tuvo la culpa.')});
  $('#c-lana').onclick=e=>{const b=e.target.closest('button');if(!b)return;lana=+b.dataset.n;vistas.add(lana);marca($('#c-lana'),b);if(tira.t)tira.va(0);pinta();voz(lana?'Lana nueva, y el negro sigue igual. Chevreul también hizo traer lanas de otros talleres: no eran mejores.':'La lana de siempre. ¿Has probado a cambiar los vecinos?')};
  g.onclick=e=>{const b=e.target.closest('button');if(!b)return;vecino=b.dataset.n;vec.add(vecino);marca(g,b);if(tira.t)tira.va(0);pinta();voz(vecino==='azul'?'Otra vez la queja: los dos paños son iguales.':'Compara los negros de los dos paños. Solo han cambiado los vecinos.')};pinta()});

/* 2. los encajes */
alVer($('#encajes'),()=>{const cv=$('#encajes canvas'),L=['rojo','amarillo','azul'],D={
    rojo:'Mala elección, según Emilio Sala: sobre rojo, el negro se ve desteñido y verdoso.',amarillo:'Es el truco del oficio, según Emilio Sala: sobre amarillo, el negro parece más intenso y azulado.',azul:'Sala no te lo aconseja: sobre azul, el negro tira a amarillento.'};let sel=null;
  function encaje(c,w,h){const p=w/12,y0=h*.24,y1=h*.76;c.strokeStyle=c.fillStyle=NEGRO;c.lineCap='round';
    c.lineWidth=Math.max(.7,p*.022);c.beginPath();for(let x=-h;x<w+h;x+=p*.17){c.moveTo(x,y0);c.lineTo(x+(y1-y0),y1);c.moveTo(x+(y1-y0),y0);c.lineTo(x,y1)}c.save();const m=new Path2D;m.moveTo(0,y0);for(let i=0;i<12;i++)m.quadraticCurveTo((i+.5)*p,y0-p*.5,(i+1)*p,y0);m.lineTo(w,y1);for(let i=11;i>=0;i--)m.quadraticCurveTo((i+.5)*p,y1+p*.75,i*p,y1);m.closePath();c.clip(m);c.stroke();c.restore();
    c.lineWidth=p*.08;c.stroke(m);
    for(let i=0;i<12;i++){const x=(i+.5)*p,y=(y0+y1)/2;for(let k=0;k<6;k++){c.save();c.translate(x,y);c.rotate(k*Math.PI/3+(i%2)*.52);c.beginPath();c.ellipse(p*.25,0,p*.2,p*.1,0,0,7);c.fill();c.restore()}c.beginPath();c.arc(x,y,p*.07,0,7);c.fill();
      for(const s of[-1,1]){const yy=y+s*(y1-y0)*.36;c.beginPath();c.arc(x,yy,p*.17,0,7);c.fill();for(const q of[-1,1]){c.beginPath();c.ellipse(x+q*p*.3,yy+s*p*.05,p*.16,p*.075,q*s*.5,0,7);c.fill()}}
      c.beginPath();c.arc(i*p,y,p*.1,0,7);c.fill();c.beginPath();c.arc(x,y1+p*.2,p*.08,0,7);c.fill()}}
  const pinta=()=>{const[c,w,h]=ajusta(cv);L.forEach((n,i)=>llena(c,n,Math.floor(i*w/3),0,Math.ceil(w/3)+1,h));const y=tira.y(h);if(y>0){c.fillStyle=BLANCO;c.fillRect(0,0,w,y)}encaje(c,w,h);tira.cinta(c,w,h)};
  const b=$('#e-tira'),tira=tirador(b,cv,pinta,{no:'Tapar las telas con papel blanco',si:'Destapar las telas',fin:()=>{$('#e-voz').textContent='Es una sola tira de encaje, del mismo negro de lado a lado.';$('#e-pleito').hidden=false}});b.textContent='Tapar las telas con papel blanco';
  const elige=n=>{sel=n;marca($('#e-tela'),$(`#e-tela [data-n=${n}]`));if(tira.t)tira.va(0);$('#e-voz').textContent=D[n]+' ¿Lo ves tú así?';b.hidden=false};
  $('#e-tela').innerHTML=L.map(n=>boton(n,false)).join('');$('#e-tela').onclick=e=>{const x=e.target.closest('button');x&&elige(x.dataset.n)};
  cv.onclick=e=>elige(L[lim(Math.floor(e.offsetX/cv.clientWidth*3),0,2)]);pinta()});

/* 3. el gris que se tiñe */
alVer($('#vecinos'),()=>{const mesa=$('#v-mesa'),cv=mesa.querySelector('canvas'),L=['rojo','verde','azul','amarillo'],S=[[.27,.33],[.73,.33]],CASA=i=>[.14+i*.24,.83],sitio=[null,null];
  const TIRA={rojo:['v','verdoso'],verde:['r','rojizo'],azul:['a','amarillento'],amarillo:['z','azulado o violáceo']};let ultimo=null;
  /* las madejas van siempre encima, siempre del mismo gris */
  const pinta=()=>{const[c,w,h]=ajusta(cv),y=tira.y(h*.62),g=w*.021;
    if(y>0){c.fillStyle=NEUTROCSS;c.fillRect(0,0,w,Math.min(y,h*.62))}
    for(const[x,yy]of S){for(let i=-2;i<=2;i++)hebra(c,[[x*w+i*g,yy*h-h*.125+Math.abs(i)*g*.3],[x*w+i*g,yy*h+h*.125-Math.abs(i)*g*.3]],g*1.12,i*9);hebra(c,[[x*w-g*2.7,yy*h],[x*w+g*2.7,yy*h]],g*.9)}
    if(tira.t<1)tira.t>0&&hebra(c,[[-20,Math.min(y,h*.62)],[w+20,Math.min(y,h*.62)]],lim(w*.028,14,28),tira.t*300)};
  const b=$('#v-tira'),tira=tirador(b,cv,pinta,{si:'Devolver las telas',fin:()=>{$('#v-preg').hidden=true;$('#v-voz').textContent='El mismo gris, la misma lana. Cada tela lo empujaba hacia el contrario de su color.'}});
  const bs=L.map((n,i)=>{const e=document.createElement('button');e.setAttribute('aria-label','Tela '+NOM[n].toLowerCase());e.dataset.n=n;e.style.background=`url(${TELA[n].toDataURL()})`;mesa.append(e);return e});
  const pon=(e,p,mini)=>{e.style.left=p[0]*100+'%';e.style.top=p[1]*100+'%';e.style.scale=mini?.5:1;e.style.zIndex=mini?1:0};
  const casa=n=>{const i=L.indexOf(n);pon(bs[i],CASA(i),true)};L.forEach(casa);
  const suelta=(n,s)=>{const de=sitio.indexOf(n);if(de>=0)sitio[de]=null;if(s==null)casa(n);else{if(sitio[s]&&sitio[s]!==n)casa(sitio[s]);sitio[s]=n;pon(bs[L.indexOf(n)],S[s]);ultimo=n}
    const q=s!=null;$('#v-preg').hidden=!q;if(q){$('#v-q').textContent=`¿Hacia dónde tira el gris sobre el ${NOM[n].toLowerCase()}?`;$('#v-voz').textContent='Míralo un momento.'}b.hidden=!sitio[0]&&!sitio[1]};
  $('#v-resp').onclick=e=>{const r=e.target.dataset.r;if(!r||!ultimo)return;const[k,t]=TIRA[ultimo];$('#v-preg').hidden=true;
    $('#v-voz').textContent=(r===k?'Eso es lo que suele verse. ':r==='n'?'Puede pasar: depende de la pantalla, de la luz y de cada ojo. ':'Tu ojo dice otra cosa, y vale. ')+`Lo esperado sobre el ${NOM[ultimo].toLowerCase()} es un gris ${t}. `+(sitio[0]&&sitio[1]?'Ahora tira de la hebra.':'Pon otra tela bajo la otra madeja y compara.')};
  for(const e of bs){let d=null,mov=false;const n=e.dataset.n;
    e.onpointerdown=v=>{if(v.button)return;if(tira.t)tira.va(0);const r=mesa.getBoundingClientRect();d=[v.clientX,v.clientY,r,parseFloat(e.style.left)/100,parseFloat(e.style.top)/100];mov=false;e.setPointerCapture(v.pointerId)};
    e.onpointermove=v=>{if(!d)return;const x=(v.clientX-d[0])/d[2].width,y=(v.clientY-d[1])/d[2].height;if(!mov&&Math.hypot(v.clientX-d[0],v.clientY-d[1])<5)return;mov=true;pon(e,[lim(d[3]+x,0,1),lim(d[4]+y,0,1)]);e.style.zIndex=1};
    e.onpointerup=()=>{if(!d)return;d=null;if(!mov)return;const x=parseFloat(e.style.left)/100,y=parseFloat(e.style.top)/100;suelta(n,y>.62?null:x<.5?0:1)};
    e.onpointercancel=()=>{d=null;mov=false;const s=sitio.indexOf(n);s<0?casa(n):pon(e,S[s])};
    /* toque o Intro: izquierda, derecha y vuelta a la mesa */
    e.onclick=()=>{if(mov){mov=false;return}if(tira.t)tira.va(0);const s=sitio.indexOf(n);suelta(n,s===0?1:s===1?null:sitio[0]&&!sitio[1]?1:0)}}
  pinta()});

/* 4. el color que no está: contraste sucesivo y mixto */
alVer($('#fantasma'),()=>{const cv=$('#fantasma canvas'),P={rojo:['un azul verdoso','un verde'],verde:['un rosa','un naranja'],azul:['un amarillo','un amarillo más vivo'],amarillo:['un azul violáceo','un gris apagado']},va=$('#f-va');
  let papel='rojo',bajo='gris',t=0,sale=0,fase='quieto',id=0,t0;const DURA=20000;
  const pinta=()=>{const[c,w,h]=ajusta(cv);if(bajo==='gris'){c.fillStyle=NEUTROCSS;c.fillRect(0,0,w,h)}else{c.fillStyle=css(mezcla({amarillo:1,blanco:3}));c.fillRect(0,0,w,h)}
    const g=lim(w*.02,9,18),x=w/2,y=h*.45,r=h*.3,dy=sale*h*1.1;
    if(sale<1){hebra(c,[[x,y+r*.9+dy],[x,h*.9+dy]],g);c.fillStyle=css(T[papel]);c.beginPath();c.arc(x,y+dy,r,0,7);c.fill()}
    if(fase==='mira')hebra(c,[[w*.5-w*.42*(1-t),h*.95],[w*.5+w*.42*(1-t),h*.95]],g);
    c.fillStyle='#fff';c.strokeStyle='#1d1d1c';c.lineWidth=1.5;c.beginPath();c.arc(x,y,Math.max(4,w*.005),0,7);c.fill();c.stroke()};
  const para=()=>{id++;fase='quieto';t=sale=0;va.textContent='Empezar a mirar';pinta()};
  const voz=x=>{$('#f-voz').textContent=x};
  function tira(){const yo=++id;fase='ido';va.textContent='Otra vez';anima(0,1,260,v=>{if(yo===id){sale=v;pinta()}});voz('Sigue mirando el punto…');
    setTimeout(()=>{if(yo!==id)return;const s=P[papel];voz(bajo==='gris'?`¿Ha aparecido un círculo de otro color? Suele verse ${s[0]}. No está en la pantalla: lo pone tu ojo.`:`¿Ha cambiado el amarillo en el centro? Suele verse ${s[1]}: el fantasma se suma a lo que hay debajo.`);$('#f-sala').hidden=false},6000)}
  va.onclick=()=>{if(fase!=='quieto'){para();voz('Son veinte segundos.');return}const yo=++id;fase='mira';t0=null;sale=0;va.textContent='Parar';voz('Mira el punto. No muevas los ojos.');cv.scrollIntoView({block:'center'});
    requestAnimationFrame(function p(n){if(yo!==id)return;t0??=n;t=lim((n-t0)/DURA,0,1);pinta();t<1?requestAnimationFrame(p):tira()})};
  const g=$('#f-papel');g.innerHTML=['rojo','verde','azul','amarillo'].map((n,i)=>boton(n,!i)).join('');
  g.onclick=e=>{const b=e.target.closest('button');if(!b)return;papel=b.dataset.n;marca(g,b);para();voz('Son veinte segundos.')};
  $('#f-bajo').onclick=e=>{const b=e.target.closest('button');if(!b)return;bajo=b.dataset.n;marca($('#f-bajo'),b);para();voz(bajo==='gris'?'Son veinte segundos.':'Ahora el fantasma caerá sobre una tela amarilla.')};
  new ResizeObserver(pinta).observe(cv)});

/* 5. la ley */
{const a=$('#l-tuya'),K='color-inocente-ley';try{a.value=sessionStorage.getItem(K)||''}catch{}
  a.oninput=()=>{try{sessionStorage.setItem(K,a.value)}catch{}};
  $('#l-ver').onclick=()=>{const s=$('#l-suya');s.hidden=false;s.focus({preventScroll:true});s.scrollIntoView({block:'nearest'})}}
}
