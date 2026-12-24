/* La pregunta, al entrar y al salir, y los blancos de los maestros */
{
const $=s=>document.querySelector(s),{lim,mez,azar}=Pintura,calma=matchMedia('(prefers-reduced-motion:reduce)').matches;
const rgb=([L,a,b])=>{const y=(L+16)/116,f=t=>t>.2069?t**3:(t-16/116)/7.787,X=.9505*f(y+a/500),Y=f(y),Z=1.089*f(y-b/200),g=v=>255*(v<=.0031308?12.92*Math.max(0,v):1.055*Math.min(1,v)**(1/2.4)-.055);return[3.2406*X-1.5372*Y-.4986*Z,-.9689*X+1.8758*Y+.0415*Z,.0557*X-.204*Y+1.057*Z].map(v=>Math.round(g(v)))};
const lab=c=>{const[r,g,b]=c.map(v=>{v/=255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4}),f=t=>t>.008856?Math.cbrt(t):7.787*t+16/116,X=f((.4124*r+.3576*g+.1805*b)/.9505),Y=f(.2126*r+.7152*g+.0722*b),Z=f((.0193*r+.1192*g+.9505*b)/1.089);return[116*Y-16,500*(X-Y),200*(Y-Z)]};
const css=l=>`rgb(${rgb(l)})`,tinta=l=>l[0]>56?'#1c1512':'#fff6e8';
const nombre=([L,a,b])=>{const c=Math.hypot(a,b),h=(Math.atan2(b,a)*57.296+360)%360;if(c<3.5)return L>92?'blanco':L>72?'gris claro':'gris';const n=h<35?'rosa':h<62?'salmón':h<82?'arena':h<106?(L<74&&c>14?'ocre claro':'crema'):h<128?'verde amarillo':h<165?'verde':h<190?'verde agua':h<235?'azul verdoso':h<272?'azul':h<292?'azul violeta':h<322?'violeta':'malva';return(c<9?(L>86?'blanco ':'gris '):'')+n+(L<62&&c>=9&&n!=='ocre claro'?' oscuro':'')};
const Mayus=s=>s[0].toUpperCase()+s.slice(1);

/* paleta continua: de lado cambia el tono; hacia abajo pesa más */
const enXY=(x,y)=>{const h=(x*360+40)/57.296,c=1+33*y**.85;return[98-52*y,Math.cos(h)*c,Math.sin(h)*c]};
const paleta=(sec,dice)=>{const caja=sec.querySelector('.paleta'),ok=sec.querySelector('.ok'),voz=sec.querySelector('.dicho'),cv=document.createElement('canvas'),p=document.createElement('i');let xy=[.5,.3],tocada=false,id=null;
  cv.tabIndex=0;cv.setAttribute('role','application');cv.setAttribute('aria-label','Paleta. Con las flechas cambias de color.');p.className='gota';p.hidden=true;caja.append(cv,p);
  const pinta=()=>{const w=cv.width=Math.min(1600,caja.clientWidth*2),h=cv.height=caja.clientHeight*2,g=cv.getContext('2d'),r=azar(9);if(!w||!h)return;for(let i=0;i<w;i+=12)for(let j=0;j<h;j+=12){g.fillStyle=css(enXY((i+6)/w,Math.min(1,(j+6)/h)));g.fillRect(i,j,12,12)}
    g.lineCap='round';for(let i=0;i<2600;i++){const x=r()*w,y=r()*h,l=enXY(x/w,y/h),d=(r()-.5)*3,a=-.35+(r()-.5)*.9,n=18+r()*34;g.strokeStyle=css([l[0]+d,l[1],l[2]+d*.5]);g.lineWidth=5+r()*13;g.globalAlpha=.75;g.beginPath();g.moveTo(x-Math.cos(a)*n,y-Math.sin(a)*n);g.lineTo(x+Math.cos(a)*n,y+Math.sin(a)*n);g.stroke()}g.globalAlpha=1};
  const pon=(x,y)=>{xy=[lim(x,0,1),lim(y,0,1)];tocada=true;const l=enXY(...xy);p.hidden=false;p.style.left=xy[0]*100+'%';p.style.top=xy[1]*100+'%';p.style.background=css(l);p.style.borderColor=tinta(l);sec.style.setProperty('--fondo',css(l));sec.style.setProperty('--tinta',tinta(l));voz.textContent=Mayus(nombre(l))+'.';ok.disabled=false};
  const de=e=>{const r=cv.getBoundingClientRect();pon((e.clientX-r.left)/r.width,(e.clientY-r.top)/r.height)};
  cv.addEventListener('pointerdown',e=>{id=e.pointerId;try{cv.setPointerCapture(id)}catch{}de(e)});cv.addEventListener('pointermove',e=>{if(e.pointerId===id)de(e)});for(const n of['pointerup','pointercancel'])cv.addEventListener(n,()=>id=null);
  cv.addEventListener('keydown',e=>{const D={ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0]}[e.key];if(!D)return;e.preventDefault();const k=e.shiftKey?.08:.025;pon((xy[0]+D[0]*k+1)%1,xy[1]+D[1]*k*1.6)});
  ok.disabled=true;ok.onclick=()=>dice(enXY(...xy),nombre(enXY(...xy)));
  new ResizeObserver(()=>{if(Math.abs(cv.width-Math.min(1600,caja.clientWidth*2))>3)pinta()}).observe(caja);
  return{pon}};

const p1=$('#s-pregunta'),p2=$('#s-vuelta');let ahora=null;
paleta(p1,(l,n)=>{Memoria.pon('antes',l);p1.querySelector('.dicho').textContent=`${Mayus(n)}. Apuntado en este aparato. Al final te lo vuelvo a preguntar.`;p1.querySelector('a').textContent='Seguir';compara()});
paleta(p2,(l)=>{ahora=l;Memoria.pon('ahora',l);compara();$('#q-par').scrollIntoView({block:'center',behavior:calma?'auto':'smooth'})});
const compara=()=>{if(!ahora)return;const a=Memoria.get('antes'),par=$('#q-par');par.hidden=false;const f=(e,l,t)=>{e.hidden=!l;if(!l)return;e.style.background=css(l);e.style.color=tinta(l);e.innerHTML=`<small>${t}</small>${Mayus(nombre(l))}`};f($('#q-antes'),a,'Al entrar');f($('#q-ahora'),ahora,'Ahora');
  const d=a&&Math.hypot(a[0]-ahora[0],a[1]-ahora[1],a[2]-ahora[2]);$('#q-dice').textContent=!a?'Al entrar no dijiste nada. También valía.':d<9?'Dices lo mismo que al entrar. Es tu tela.':'La tela no ha cambiado. Le has puesto otra luz.'};
{const a=Memoria.get('antes');if(a)p1.querySelector('.dicho').textContent=`La última vez dijiste: ${nombre(a)}.`}

/* tus accidentes */
const DONDE={llama:'en el limón de la llama',horas:'pintando las horas',mediodia:'en la sábana'},QUE={gota:'Un goteo',salpica:'Una salpicadura',manga:'Un mangazo'};
const guardados=()=>{const L=Memoria.get('percances')||[];$('#q-percances').hidden=!L.length;$('#q-lista').replaceChildren(...L.map(p=>{const f=document.createElement('figure'),i=new Image,c=document.createElement('figcaption');i.src=p.i;i.alt='';i.width=i.height=360;c.textContent=`${QUE[p.t]||'Algo'}, ${DONDE[p.s]||'por ahí'}.`;f.append(i,c);return f}))};
addEventListener('percance',guardados);guardados();

/* los blancos de los maestros: imagen, ancho/alto, punto y color medido en la foto */
const M=[['latour',1200,1721,.41,.324,[208,188,133],'Georges de La Tour','La Magdalena penitente','la camisa'],['velazquez-infanta',1500,1283,.465,.935,[189,176,168],'Diego Velázquez','La infanta María Teresa','el vestido'],['monet-almiares',1600,1118,.354,.85,[153,154,186],'Claude Monet','Almiares','la nieve'],['monet-ruan',1000,1537,.21,.455,[171,164,154],'Claude Monet','La catedral de Ruan','la piedra al sol'],['zorn-bacon',1100,1742,.617,.594,[188,169,124],'Anders Zorn','Mrs. Walter Rathbone Bacon','la falda'],['sargent',1300,1786,.65,.72,[191,173,139],'John Singer Sargent','Las hermanas Wyndham','la seda'],['sorolla-paseo',1280,1296,.575,.64,[219,217,218],'Joaquín Sorolla','Paseo a orillas del mar','el vestido'],['sorolla-bata',1280,2017,.15,.465,[193,185,191],'Joaquín Sorolla','La bata rosa','la sábana']];
$('#q-blancos').replaceChildren(...M.map(([f,w,h,x,y,c,quien,que,cosa])=>{const b=document.createElement('button'),l=lab(c),n=Mayus(nombre(l)),r=w/h,W=Math.min(1,r/.75),H=Math.min(1,.75/r);
  b.className='blanco';b.style.setProperty('--c',`rgb(${c})`);b.setAttribute('aria-expanded','false');
  /* el punto elegido, en el centro de la ficha y muy cerca */
  b.innerHTML=`<span class="marco"><img src="obras/${f}.webp" width="${w}" height="${h}" loading="lazy" alt="" style="width:${W*100}%;height:${H*100}%;--x:${((.5-x)*100).toFixed(2)}%;--y:${((.5-y)*100).toFixed(2)}%"></span><span class="pie-b"><b>${n}</b><span class="de" hidden>Es ${cosa}. ${quien}, <cite>${que}</cite>.</span></span>`;
  b.onclick=()=>{const a=b.getAttribute('aria-expanded')!=='true';b.setAttribute('aria-expanded',a);b.querySelector('.de').hidden=!a};return b}));
/* borrar: dos toques, y la página empieza de cero */
{const b=$('#borra'),t=b.textContent;let id=0;b.onclick=()=>{if(!id){b.textContent='¿Seguro? Toca otra vez';id=setTimeout(()=>{id=0;b.textContent=t},4000);return}Memoria.borra();if(location.hash)history.replaceState(null,'',location.pathname+location.search);scrollTo({top:0,behavior:'instant'});setTimeout(()=>location.reload(),120)}}
window.pruebaF={nombre,lab,enXY,rgb,M};
}
