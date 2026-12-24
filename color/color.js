{
const {GRIS,GL,NEUTRO,NEUTROCSS,hebra,curva,ajusta,anima,tejido,alVer,calma,$}=Taller;
const{Superficie,Pincel,PIG,mezcla,css,lab,azar,lim,mez}=Pintura,C=9;

/* ---- inicio: dos telas ---- */
{
const caja=$('#telas'),cv=caja.querySelector('canvas');let t=0,para=()=>{},elegido=null,vista=false;
const AZUL=tejido(mezcla({ultramar:3,negro:1.2}),3),AMAR=tejido(mezcla({amarillo:1,blanco:2.2}),8);
function pinta(){const[c,W,H]=ajusta(cv);c.fillStyle=NEUTROCSS;c.fillRect(0,0,W,H);
  const g=lim(W*.05,26,46),d=lim(W*.25,70,260),a=W/2-d,b=W/2+d,corte=H*.72,fondo=H*.97-g;
  const U=[[a,-60],[a,corte*.5],[a,corte],...curva([a,corte],[a,fondo+(fondo-corte)*.3],[b,fondo+(fondo-corte)*.3],[b,corte]),[b,corte*.5],[b,-60]];
  hebra(c,U,g,t*260);
  if(t<1){const s=t*(W/2+30);for(const[p,x0,x1,hx]of[[AZUL,-s,W/2-s,a],[AMAR,W/2+s,W+s,b]]){c.save();
      /* la tela tiene un ojal: por encima se ve la hebra, por debajo la tapa */
      c.beginPath();c.rect(x0,0,x1-x0,H);const m=x0-(x0<W/2?0:W/2);
      c.shadowColor='rgba(0,0,0,.35)';c.shadowBlur=14;c.fillStyle=c.createPattern(p,'repeat');c.translate(m,0);c.fillRect(x0-m,0,x1-x0,H);c.translate(-m,0);c.shadowColor='transparent';
      c.beginPath();c.rect(x0,0,x1-x0,corte);c.clip();hebra(c,U,g,t*260);c.restore();
      const o=hx+(x0<W/2?-s:s);c.fillStyle='rgba(0,0,0,.55)';c.beginPath();c.ellipse(o,corte,g*.8,g*.13,0,0,7);c.fill()}}}
const pon=v=>{t=lim(v,0,1);pinta();if(t>.98&&!vista){vista=true;fin()}};
function fin(){$('#preg').textContent='Era la misma hebra';
  $('#dice').textContent=(elegido==='n'?'Tenías razón, aunque tu ojo no lo viera así. ':'')+'Un solo gris, de punta a punta. Devuelve las telas: ya lo sabes y volverá a engañarte.';$('#tira').textContent='Devolver las telas'}
$('#elige').onclick=e=>{const r=e.target.dataset.r;if(!r)return;elegido=r;$('#elige').hidden=true;$('#tira').hidden=false;
  $('#preg').textContent=r==='n'?'¿Seguro?':r==='i'?'La de la izquierda, entonces':'La de la derecha, entonces';$('#dice').textContent='Compruébalo. Tira de la hebra y las telas se apartan.';$('#tira').focus({preventScroll:true})};
$('#tira').onclick=()=>{para();const abre=t<.5;para=anima(t,abre?1:0,1500,pon,()=>{$('#tira').textContent=abre?'Devolver las telas':'Tirar de la hebra'})};
let x0=null,t0;caja.onpointerdown=e=>{if(!elegido)return;para();x0=e.clientX;t0=t;caja.setPointerCapture(e.pointerId)};
caja.onpointermove=e=>{if(x0!=null)pon(t0+(t0>.5?-1:1)*Math.abs(e.clientX-x0)/(caja.clientWidth*.45))};
caja.onpointerup=caja.onpointercancel=()=>{if(x0==null)return;x0=null;if(vista)$('#tira').textContent=t>.5?'Devolver las telas':'Tirar de la hebra'};
new ResizeObserver(pinta).observe(caja);
}

/* ---- óleo ---- */
const vivas=[];
function lienzo(cv,W,H,o){const S=new Superficie(cv,W,H,o);S.ve=true;new ResizeObserver(()=>S.mide()).observe(cv);new IntersectionObserver(e=>{S.ve=e.at(-1).isIntersecting}).observe(cv);S.mide();vivas.push(S);return S}
(function bucle(){requestAnimationFrame(bucle);for(const S of vivas)if(S.ve)S.pinta()})();
const robot=new Pincel;
function trazo(S,q,p,R,carga=1){robot.moja(q,carga,0);robot.baja(S,p[0][0],p[0][1],.75,R);for(const a of p.slice(1))for(let i=1,x=robot.x,y=robot.y;i<=5;i++)robot.mueve(mez(x,a[0],i/5),mez(y,a[1],i/5),.75);robot.sube()}
const zona=(S,f)=>{const Z=new Uint8Array(S.W*S.H);for(let y=0;y<S.H;y++)for(let x=0;x<S.W;x++)Z[y*S.W+x]=f(x,y)?1:0;return Z};
/* una naranja: pinceladas curvas; tinta(luz 0..1) da la pintura */
function fruta(S,cx,cy,r,tinta,s=1){const R=azar(s);S.zona=zona(S,(x,y)=>Math.hypot(x-cx,y-cy)<r);
  for(let capa=0;capa<2;capa++)for(let j=-5;j<=5;j++)for(let i=-3;i<=3;i++){const u=i/3.2+(R()-.5)*.12,v=j/5.3+(R()-.5)*.08;if(u*u+v*v>1.25)continue;
    const z=Math.sqrt(Math.max(0,1-u*u-v*v)),luz=lim(.12+.95*(-.5*u-.55*v+.62*z)+(R()-.5)*.1,0,1),x=cx+u*r,y=cy+v*r,l=r*.27,k=.35*u;
    trazo(S,tinta(luz),[[x-l,y+l*k+l*.25*v],[x,y+l*.12*v],[x+l,y+l*k*-1+l*.25*v]],r*.17,.8)}
  S.zona=null}

/* pincel del visitante, con dedo, ratón o lápiz */
const pincel=new Pincel;
function mano(S,{antes,durante,despues}){const cv=S.cv;let id=null,v,ux,uy,ut;
  const xy=e=>{const r=cv.getBoundingClientRect();return[(e.clientX-r.left)/r.width*S.W,(e.clientY-r.top)/r.height*S.H]};
  cv.addEventListener('pointerdown',e=>{if(e.button||id!=null)return;const[x,y]=xy(e);if(antes(x,y)===false)return;id=e.pointerId;cv.setPointerCapture(id);v=.65;ux=x;uy=y;ut=e.timeStamp;pincel.baja(S,x,y,v,Math.max(26,15*S.W/cv.clientWidth))});
  cv.addEventListener('pointermove',e=>{if(e.pointerId!==id)return;const l=e.getCoalescedEvents?.()||[],esc=S.W/cv.clientWidth;for(const a of l.length?l:[e]){const[x,y]=xy(a),d=Math.hypot(x-ux,y-uy)/esc;if(d<.4)continue;
      const m=a.pointerType==='pen'&&a.pressure?lim(a.pressure*1.25,.1,1):lim(.84-d/Math.max(1,a.timeStamp-ut)*.13,.42,.84);v=mez(v,m,.25);ux=x;uy=y;ut=a.timeStamp;pincel.mueve(x,y,v)}durante&&durante()});
  const fin=e=>{if(e.pointerId!==id)return;pincel.sube();id=null;despues&&despues()};cv.addEventListener('pointerup',fin);cv.addEventListener('pointercancel',fin)}

window.Estudio={lienzo,trazo,zona,mano,pincel};

/* de lana a pintura */
alVer($('#paso'),()=>{const[o,h]=document.querySelectorAll('#paso canvas'),W=1200,H=Math.round(W*o.clientHeight/o.clientWidth),S=lienzo(o,W,H,{fondo:NEUTRO,trama:.55,brillo:.35});
  const lana=()=>{const[c,w,al]=ajusta(h);hebra(c,[[w*.5,-20],[w*.5,al*.2],[w*.5,al*.4]],lim(w*.05,26,46))};new ResizeObserver(lana).observe(h);
  const g=lim(o.clientWidth*.05,26,46)*W/o.clientWidth,p=[...curva([W*.5,H*.36],[W*.5,H*1.05],[W*.2,H*.95],[W*.24,H*.62],30),...curva([W*.24,H*.62],[W*.3,H*.2],[W*.62,H*1.1],[W*.86,H*.5],40).slice(1)];
  const hacer=()=>{robot2.moja(GRIS,1.25,0);robot2.baja(S,...p[0],.8,g*.56);let n=1;anima(1,p.length-1,2200,v=>{while(n<=v+.001)robot2.mueve(...p[n++],.8)},()=>robot2.sube())},robot2=new Pincel;
  const m=new IntersectionObserver(e=>{if(e.some(x=>x.isIntersecting)){m.disconnect();hacer()}},{threshold:.45});m.observe($('#paso'))});

/* 1. juntos */
const TUBOS=[['ultramar','Azul'],['cobalto','Cobalto'],['viridiana','Verde'],['amarillo','Amarillo'],['naranja','Naranja'],['bermellon','Rojo'],['laca','Carmín'],['blanco','Blanco'],['negro','Negro']];
alVer($('#juntos'),()=>{const[o,h]=document.querySelectorAll('#juntos canvas'),W=1000,H=600,S=lienzo(o,W,H,{fondo:NEUTRO,trama:.5,brillo:.35});
  const r=128,cy=300,cs=[250,750],dentro=(x,y)=>cs.some(c=>Math.hypot(x-c,y-cy)<r);let t=0,para=()=>{},tubo=null;
  const libre=zona(S,(x,y)=>!dentro(x,y));
  /* se pinta una naranja y se copia punto por punto: son la misma pintura */
  fruta(S,cs[0],cy,r,l=>mezcla({naranja:1,blanco:.1+.5*l*l,ultramar:.04+.2*(1-l)**2}),4);
  for(let y=cy-r-1;y<=cy+r+1;y++)for(let x=cs[0]-r-1;x<=cs[0]+r+1;x++){const a=y*W+x,b=a+500;S.h[b]=S.h[a];S.k.copyWithin(b*C,a*C,a*C+C)}
  const K=S.k.slice(),A=S.h.slice();
  const llena=(x0,f)=>{const R=azar(21+x0);S.zona=zona(S,(x,y)=>x>=x0&&x<x0+500&&!dentro(x,y));
      for(let v=0;v<2;v++)for(let y=12;y<H+20;y+=34)for(let x=x0-20;x<x0+500;x+=120){const a=(R()-.5)*30;trazo(S,f(R()),[[x,y+a],[x+75,y-a*.4],[x+150,y+a*.5]],29,1.1)};
    S.zona=libre};
  const fondos=()=>{llena(0,q=>mezcla({ultramar:1,blanco:.12+.4*q}));llena(500,q=>mezcla({naranja:1,bermellon:.5+.5*q,amarillo:.3}));S.sucio(0,0,W,H)};
  $('#j-lados').onclick=e=>{const b=e.target.closest('button');if(!b)return;if(!tubo)$('#j-tubos button').click();if(t)va(0);const x0=+b.dataset.x;for(let y=0;y<H;y++)for(let x=x0;x<x0+500;x++)if(!dentro(x,y))S.h[y*W+x]=0;llena(x0,()=>PIG[tubo])};
  const empieza=()=>{S.zona=null;S.k.set(K);S.h.set(A);fondos()};empieza();
  const tapa=()=>{const[c,w,al]=ajusta(h),e=w/W,g=lim(w*.03,14,30),y=mez(-g,al+g,t);if(t<=0)return;
    c.fillStyle=NEUTROCSS;c.beginPath();c.rect(0,0,w,Math.max(0,y));for(const x of cs){c.moveTo((x+r-2)*e,cy*e);c.arc(x*e,cy*e,(r-2)*e,0,Math.PI*2,true)}c.fill('evenodd');if(t<1)hebra(c,[[-20,y],[w/2,y],[w+20,y]],g,t*300)};
  new ResizeObserver(tapa).observe(h);
  const rot=()=>{$('#j-tira').textContent=t>.5?'Destapar los fondos':'Tirar de la hebra'};
  const va=a=>{para();para=anima(t,a,1500,v=>{t=v;tapa()},()=>{rot();if(a){$('#j-voz').textContent='Son la misma naranja, copiada punto por punto. Solo cambiaba el vecino.';$('#j-ley').hidden=false}})};
  $('#j-tira').onclick=()=>va(t>.5?0:1);
  $('#j-otra').onclick=()=>{empieza();va(0);$('#j-voz').textContent='El azul y el rojo han vuelto. ¿Cuál está más viva?'};
  $('#j-tubos').innerHTML=TUBOS.map(([n,x])=>`<button data-n="${n}" aria-pressed="false"><i style="background:${css(PIG[n])}"></i>${x}</button>`).join('');
  $('#j-tubos').onclick=e=>{const b=e.target.closest('button');if(!b)return;tubo=b.dataset.n;for(const x of $('#j-tubos').children)x.setAttribute('aria-pressed',x===b);if(t)va(0);$('#j-voz').textContent='Pinta alrededor de una naranja y compárala con la otra.'};
  mano(S,{antes:()=>{if(!tubo)$('#j-tubos button').click();if(t){va(0)}pincel.moja(PIG[tubo],1.1)}})});

/* 2. mezclados */
alVer($('#mezclados'),()=>{const[o,h]=document.querySelectorAll('#mezclados canvas'),W=1000,H=600,S=lienzo(o,W,H,{fondo:NEUTRO,trama:.1,brillo:.4});
  const M=[['naranja',210],['ultramar',500],['blanco',790]],PY=98,PR=66,Y=400,az=$('#m-azul'),bl=$('#m-blanco');let hecho=false;
  /* la mancha se pinta una vez con el pincel; al mover los mandos cambia la mezcla, no la pincelada */
  const R=azar(9),Q=v=>new Float32Array(C).fill(v);
  for(let v=0;v<2;v++)for(let y=262;y<560;y+=36)for(let x=110;x<800;x+=190){const a=(R()-.5)*26;trazo(S,Q(R()),[[x,y+a],[x+110,y-a*.5],[x+225,y+a*.6]],30,1)}
  const veta=new Float32Array(W*H),alto=S.h.slice();for(let i=0;i<W*H;i++)veta[i]=S.k[i*C];
  const montones=()=>M.forEach(([n,x],i)=>S.monton(x,PY,PR,PIG[n],i+2));
  const mando=()=>{const a=az.value/100,b=bl.value/100*2.5;az.nextElementSibling.value=az.value+' %';bl.nextElementSibling.value=bl.value+' %';
    const L=Array.from({length:32},(_,i)=>{const d=lim(a+(i/31-.5)*.05*Math.min(1,a*8,(1-a)*8),0,1);return mezcla({naranja:1-d,ultramar:d,blanco:b})});
    S.h.set(alto);for(let i=200*W;i<W*H;i++)if(alto[i]>0)S.k.set(L[lim(veta[i]*31.9,0,31)|0],i*C);montones();S.sucio(0,0,W,H);mira()};
  const mira=()=>{let L=0,a=0,b=0,n=0;const q=new Float32Array(C);for(let y=Y-34;y<Y+34;y+=4)for(let x=180;x<820;x+=5){const i=y*W+x;if(S.h[i]>.03){for(let k=0;k<C;k++)q[k]=S.k[i*C+k];const l=lab(q);L+=l.L;a+=l.a;b+=l.b;n++}}
    if(!n)return;const dL=L/n-GL.L,da=a/n-GL.a,db=b/n-GL.b,dc=Math.hypot(da,db),nar=(da*.5+db)>0;let m;
    if(dc<5&&Math.abs(dL)<3.5){m='Ha desaparecido. Un naranja y un azul muy vivos, juntos en el mismo gris: el de la hebra.';hecho=true;$('#m-sala').hidden=false}
    else if(dc>=5)m=nar?(dc>32?'Todavía manda el naranja. Añade azul.':'Se va apagando. Un poco más de azul.'):(dc>25?'Ahora manda el azul. Vuelve hacia el naranja.':'Te has pasado un poco de azul.');
    else m=dL<0?'Ya es gris, pero más oscuro que la hebra. Añade blanco.':'Ya es gris, pero más claro que la hebra. Quita blanco.';
    if($('#m-voz').textContent!==m)$('#m-voz').textContent=m};
  const lana=()=>{const[c,w]=ajusta(h),e=w/W;hebra(c,[[-20,(Y+20)*e],...curva([0,(Y+20)*e],[W*.3*e,(Y-45)*e],[W*.7*e,(Y+45)*e],[w,(Y-20)*e]),[w+20,(Y-20)*e]],lim(w*.045,18,44))};new ResizeObserver(lana).observe(h);
  let toca=false;for(const x of[az,bl])x.oninput=()=>{if(!toca){toca=true;requestAnimationFrame(()=>{toca=false;mando()})}};mando();
  mano(S,{antes:(x,y)=>{for(const[n,mx]of M)if(Math.hypot(x-mx,y-PY)<PR*1.3)pincel.moja(PIG[n],1.15)},despues:()=>{montones();mira()}})});

/* 3. una pizca */
alVer($('#pizca'),()=>{const S=lienzo($('#pizca canvas'),1000,600,{fondo:NEUTRO,trama:.45,brillo:.35}),W=1000,r=135,cy=285,cs=[250,750],R=azar(31),can=$('#p-cant');
  for(let y=10;y<620;y+=30)for(let x=-20;x<1000;x+=165){const m=y>330,a=(R()-.5)*22;trazo(S,mezcla({blanco:9,negro:m?.25:.6,sombra:m?.12:.3}),[[x,y+a],[x+100,y-a*.4],[x+200,y+a*.5]],30,1)}
  for(const x of cs)for(let i=0;i<5;i++)trazo(S,mezcla({blanco:3,negro:.7,sombra:.35}),[[x-60+i*14,cy+r-22+i*9],[x+80,cy+r-14+i*9],[x+205-i*13,cy+r-20+i*8]],15,.8);
  S.seca(.6);
  const sombra=new Float32Array(W*600);
  fruta(S,cs[0],cy,r,l=>new Float32Array(C).fill(lim(1.12-1.5*l,0,1)),6);
  for(let y=cy-r-1;y<=cy+r+1;y++)for(let x=cs[0]-r-1;x<=cs[0]+r+1;x++){const a=y*W+x;S.h[a+500]=S.h[a];if(S.h[a]>0)sombra[a]=sombra[a+500]=S.k[a*C]}
  const cuenta=q=>{const l=lab(q);return`Claridad ${Math.round(l.L)}, saturación ${Math.round(l.C)}`};
  const pon=()=>{const t=can.value/100;can.nextElementSibling.value=can.value+' %';
    const T=['negro','ultramar'].map(p=>Array.from({length:64},(_,i)=>{const d=t*i/63;return mezcla({naranja:1-d,[p]:d,blanco:.12*(1-i/63)})}));
    for(let y=cy-r-1;y<=cy+r+1;y++)for(let x=cs[0]-r-1;x<=cs[0]+r+1;x++){const a=y*W+x;if(S.h[a]>0)for(const j of[0,1])S.k.set(T[j][lim(sombra[a]*63,0,63)|0],(a+j*500)*C)}
    S.sucio(0,cy-r-2,W,cy+r+2);$('#p-n').textContent=cuenta(T[0][63]);$('#p-a').textContent=cuenta(T[1][63]);
    const m=t<.04?'Sin nada de sombra, las dos son iguales. Añade una pizca.':t<.35?'Con la misma cantidad, el negro oscurece más. El azul te deja ir más despacio.':t<.52?'Las dos se apagan. Todavía se parecen mucho.':t<.74?'La de la derecha está cruzando el gris: ya no queda naranja ni azul.':'El negro solo sabe llegar al negro. La otra sombra se ha vuelto azul: tiene color propio.';
    if($('#p-voz').textContent!==m)$('#p-voz').textContent=m};
  let toca=false;can.oninput=()=>{if(!toca){toca=true;requestAnimationFrame(()=>{toca=false;pon()})}};pon()});
}
