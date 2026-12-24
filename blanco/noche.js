/* La noche: la llama, el foco, la bisagra y el relamido */
{
const $=s=>document.querySelector(s),{mezcla,lim,mez,azar}=Pintura,calma=matchMedia('(prefers-reduced-motion:reduce)').matches,Q=mezcla;
const texto=(s,t)=>{const e=$(s);if(e.textContent!==t)e.textContent=t},pulsa=(l,b)=>l.forEach(x=>x.setAttribute('aria-pressed',x===b));
const PX=()=>innerWidth<800?.8:1;

/* ---------- 1. la llama ---------- */
let dir=[-.62,-.55,.56];
{
  const cv=$('#llama'),asa=$('#asa-llama');let c,p=[.12,.3],q=[...p],tocada=false,ve=false,pid=0,t0=0,u=0;
  const pide=()=>{if(!pid&&ve)pid=requestAnimationFrame(paso)};
  const paso=t=>{pid=0;const dt=Math.min(60,t-u||16);if(dt<14&&!calma)return pide();u=t;t0+=dt/1000;if(!c.listo)return;
    if(!tocada&&!calma){q=[.16+.10*Math.sin(t0*.45),.32+.05*Math.sin(t0*.7)]}
    const k=calma?1:1-Math.exp(-dt/70);p=p.map((v,i)=>v+(q[i]-v)*k);
    const L=c.aqui(...p,2.55);L[1]=Math.max(L[1],.3);c.L=L;c.t=calma?0:t0;c.fuerza=1.55*(calma?1:1+.05*Math.sin(t0*8.3)+.04*Math.sin(t0*21+1)+.03*Math.sin(t0*3.1));c.llama=1;c.dibuja();
    const[x,y]=c.pant(L);asa.style.left=x*100+'%';asa.style.top=y*100+'%';
    const f=c.pant(c.c.limon),dx=(x-f[0])*cv.clientWidth,dy=(y-f[1])*cv.clientHeight,m=Math.hypot(dx,dy)||1;dir=[dx/m*.83,dy/m*.83,.56];
    if(!calma)pide()};
  c=new Cuarto(cv,{al:()=>pide()});
  const a=(e,sube)=>{const r=cv.getBoundingClientRect();tocada=true;$('#aviso-llama').classList.add('mudo');q=[lim((e.clientX-r.left)/r.width,.02,.98),lim((e.clientY-r.top-(sube?58:0))/r.height,.04,.86)];pide()};
  let id=null;
  $('#s-llama').addEventListener('pointermove',e=>{if(e.pointerType==='mouse'){if(!e.target.closest('a,button'))a(e)}else if(e.pointerId===id)a(e,true)});
  const baja=e=>{id=e.pointerId;a(e,e.pointerType!=='mouse');try{e.currentTarget.setPointerCapture(id)}catch{}};for(const el of[asa,cv]){el.addEventListener('pointerdown',baja);el.addEventListener('pointerup',()=>id=null);el.addEventListener('pointercancel',()=>id=null)}
  asa.addEventListener('keydown',e=>{const D={ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0]}[e.key];if(!D)return;e.preventDefault();tocada=true;$('#aviso-llama').classList.add('mudo');q=[lim(q[0]+D[0]*.03,.02,.98),lim(q[1]+D[1]*.04,.04,.86)];pide()});
  if(calma){p=q=[.3,.36]}
  new IntersectionObserver(e=>{ve=e[0].isIntersecting;pide()}).observe(cv);
}
/* el limón, solo con claro y oscuro */
{
  const LISO=Q({ocre:4,amarillo:2.2,sombra:2}),CLARO=Q({blanco:6,amarillo:2.6,ocre:1}),OSCURO=Q({sombra:6,negro:1.6,ocre:.8}),MEDIO=Q({ocre:3,amarillo:3,blanco:1.4,sombra:.4});
  const b={claro:$('#g-claro'),oscuro:$('#g-oscuro')},E=.8;let cual='claro',d=dir,usa={claro:0,oscuro:0};
  const pon=n=>{cual=n;pulsa(Object.values(b),b[n])};
  const llama=()=>{d=[...dir];if(d[1]>-.12)d=[Math.sign(d[0]||-1)*.8,-.2,.56];const i=$('#g-llama').style,k=Math.min(46/Math.abs(d[0]||.01),44/Math.abs(d[1]));i.left=50+d[0]*k+'%';i.top=52+d[1]*k+'%';if(m.S){m.S.luz=[...d];m.S.rever=true}};
  const base=(m)=>{const r=azar(4),S=m.S;S.zona=null;const L=[];
    for(let i=0;i<90;i++){const x=(i*.75488%1)*1100-50,y=(i*.56984%1)*500,a=-.6+r()*.7,l=130;L.push({q:Q({sombra:7,negro:.7+r()*.7,ocre:.6+r()*1.2}),R:52,l:.75,p:[[x-Math.cos(a)*l,y-Math.sin(a)*l,.8],[x,y+8,.8],[x+Math.cos(a)*l,y+Math.sin(a)*l,.7]]})}
    for(let i=0;i<60;i++){const x=(i*.75488%1)*1100-50,y=520+(i*.56984%1)*300;L.push({q:Q({sombra:5,ocre:2.4+r(),blanco:.6+r()*.5,negro:.35}),R:36,l:.8,p:[[x-130,y+r()*14,.8],[x,y,.8],[x+130,y-r()*14,.7]]})}
    L.push({haz:S=>{S.seca(.5);S.zona=zona}});
    for(let i=0;i<17;i++){const v=-.8+i*.1;L.push({q:LISO,R:17,l:.9,p:[-1.1,-.4,.3,1.15].map(u=>[...Limon.mundo(u,v),.75])})}
    L.push({haz:S=>{S.seca(.35);llama()}});m.tapa=true;L.push({haz:()=>{m.tapa=false}});m.cola=L;m.deprisa=true;usa={claro:0,oscuro:0}};
  let zona;
  const juzga=()=>{const S=m.S,A=[],B=[];for(let y=230;y<680;y+=14)for(let x=270;x<760;x+=14){const n=Limon.normal(x,y);if(!n)continue;const i=(Math.round(y*E)*S.W+Math.round(x*E))*4;A.push(Math.max(0,n[0]*d[0]+n[1]*d[1]+n[2]*d[2]));B.push(S.rgb[i]*.3+S.rgb[i+1]*.6+S.rgb[i+2]*.1)}
    const md=a=>a.reduce((s,v)=>s+v,0)/a.length,a=md(A),b2=md(B);let c=0,x=0,y=0;A.forEach((v,i)=>{const p=v-a,q=B[i]-b2;c+=p*q;x+=p*p;y+=q*q});return[c/Math.sqrt(x*y+1e-9),Math.sqrt(y/B.length)]};
  const m=new Mano($('#grisalla'),{W:800,H:640,E,percance:{s:'llama',tipos:['gota','salpica'],libre:true},fondo:Q({sombra:6,ocre:1.2,negro:.9}),ancho:()=>15*PX(),
    prepara:m=>{zona=new Uint8Array(800*640);for(let y=0;y<640;y++)for(let x=0;x<800;x++)zona[y*800+x]=Limon.dentro(x/E,y/E)?1:0;base(m)},
    empieza:m=>{m.pincel.moja(cual==='claro'?CLARO:OSCURO,.8,0);usa[cual]++},
    acaba:m=>{requestAnimationFrame(()=>{const[r,s]=juzga(),n=usa.claro+usa.oscuro;if(n<4)return;
      texto('#g-voz',s<13?'Todavía es una pegatina. Ponle más claro, o más oscuro.':r>.62?'Ya se puede coger con la mano.':r<-.15?'También es un limón, pero su llama está al otro lado.':!usa.oscuro?'Falta el oscuro, en el lado que no ve la llama.':!usa.claro?'Falta el claro, donde da la llama.':'Va cogiendo peso. Mira dónde está la llama.')})}});
  b.claro.onclick=()=>pon('claro');b.oscuro.onclick=()=>pon('oscuro');
  $('#g-otra').onclick=()=>{base(m);texto('#g-voz','Otra vez plano.')};
  $('#g-ver').onclick=()=>{if(!m.S||m.tapa)return;const r=azar(9),L=[],J=a=>(r()-.5)*2*a;for(let i=0;i<120;i++){const s=J(.95),u0=-.95+r()*1.3,u1=Math.min(1.05,u0+.35+r()*.3),um=(u0+u1)/2,P=Limon.mundo(um,s*Limon.radio(um)*.94),n=Limon.normal(...P);if(!n)continue;const k=n[0]*d[0]+n[1]*d[1]+n[2]*d[2]+J(.1);
      L.push({k,q:k>.72?CLARO:k>.42?MEDIO:k>.2?LISO:OSCURO,R:k>.8?10:15,l:.75,p:[0,.33,.66,1].map(t=>{const u=mez(u0,u1,t);return[...Limon.mundo(u,s*Limon.radio(u)*.9),.6]})})}
    L.sort((a,b)=>a.k-b.k);L.push({haz:()=>texto('#g-voz','Claro, medio, oscuro. No hay más truco.')});m.cola=L;m.ritmo=.6;texto('#g-voz','')};
  llama();new IntersectionObserver(e=>{if(e[0].isIntersecting&&!m.n)llama()}).observe($('#grisalla'));window.pruebaG={m,juzga};
}

/* ---------- 2. el foco ---------- */
{
  const cv=$('#foco'),asa=$('#asa-foco'),an=$('#f-angulo'),aa=$('#f-ancho');let ve=false,pid=0,uv=null,modo='';
  const pide=()=>{if(!pid&&ve)pid=requestAnimationFrame(()=>{pid=0;pinta()})};
  const pinta=()=>{if(!c.listo)return;if(!uv||modo!==c.m){modo=c.m;uv=c.pant([c.c.limon[0]-.2,c.c.limon[1],c.c.limon[2]])}
    const T=c.toca(...uv);
    const g=an.value*Math.PI/180,s=[Math.sin(g)*.95,.62,Math.cos(g)*.55+.28],m=Math.hypot(...s);c.mira=T;c.X=s.map(v=>-v/m);c.L=T.map((v,i)=>v+s[i]/m*7);c.ancho=aa.value/100*.16;c.dibuja();asa.style.left=uv[0]*100+'%';asa.style.top=uv[1]*100+'%'};
  const c=new Cuarto(cv,{al:()=>pide()});Object.assign(c,{llama:0,tinte:[1.02,.80,.52]});
  const a=e=>{const r=cv.getBoundingClientRect();uv=[lim((e.clientX-r.left)/r.width,.02,.98),lim((e.clientY-r.top)/r.height,.05,.95)];pide()};let id=null;
  for(const el of[asa,cv]){el.addEventListener('pointerdown',e=>{if(e.button)return;id=e.pointerId;a(e);try{el.setPointerCapture(id)}catch{}});el.addEventListener('pointermove',e=>{if(e.pointerId===id)a(e)});el.addEventListener('pointerup',()=>id=null);el.addEventListener('pointercancel',()=>id=null)}
  asa.addEventListener('keydown',e=>{const D={ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0]}[e.key];if(!D||!uv)return;e.preventDefault();uv=[lim(uv[0]+D[0]*.025,.02,.98),lim(uv[1]+D[1]*.035,.05,.95)];pide()});
  an.oninput=aa.oninput=pide;
  const oscuro=x=>{const t=document.createElement('canvas');t.width=200;t.height=146;const k=t.getContext('2d',{willReadFrequently:true});k.drawImage(x,0,0,200,146);const d=k.getImageData(0,0,200,146).data;let n=0;for(let i=0;i<d.length;i+=4)if(d[i]*.2126+d[i+1]*.7152+d[i+2]*.0722<40)n++;return Math.round(n/292)};
  $('#f-fija').onclick=async()=>{pinta();const f=$('#f-tuya'),W=cv.width,H=cv.height,w=Math.min(W,H*1.366),h=w/1.366,x=lim(uv[0]*W-w/2,0,W-w),y=lim(uv[1]*H-h/2,0,H-h);f.width=1000;f.height=732;f.getContext('2d').drawImage(cv,x,y,w,h,0,0,1000,732);
    const mio=oscuro(f),ca=$('#caravaggio');$('#f-par').classList.add('dos');$('#f-mia').hidden=false;try{await ca.decode()}catch{}let suyo=96;try{suyo=oscuro(ca)}catch{}
    texto('#f-cuenta',`Tú has dejado casi a oscuras el ${mio} % del cuadro. Caravaggio, en esta foto, el ${suyo} %.`+(mio>suyo?' Le has ganado.':mio===suyo?' Empate.':mio<60?' Se te ve casi toda la habitación.':''));$('#f-par').scrollIntoView({behavior:calma?'auto':'smooth',block:'center'})};
  new IntersectionObserver(e=>{ve=e[0].isIntersecting;pide()},{rootMargin:'100px'}).observe(cv);
}

/* ---------- 3. la bisagra ---------- */
{
  const s=$('#v-lupa'),i=$('#v-dentro'),r=$('#v-dist'),VOZ=['Una niña con lazos en el pelo.','Se acerca. Los lazos siguen siendo lazos.','Aquí ya son abanicos de gris.','Manchas, y unos toques blancos sueltos.'];
  const pon=v=>{v=lim(v,0,100);r.value=v;const k=v/100,z=Math.exp(k*Math.log(s.clientWidth<600?5.2:4));i.style.transform=`scale(${z})`;$('#v-cerca').style.opacity=lim((k-.35)*4,0,1);const n=k<.12?0:k<.5?1:k<.85?2:3;texto('#v-voz',VOZ[n]);r.setAttribute('aria-valuetext',VOZ[n])};
  r.oninput=()=>pon(+r.value);let id=null,x0,v0,mov;
  s.addEventListener('pointerdown',e=>{if(e.button)return;id=e.pointerId;x0=e.clientX;v0=+r.value;mov=0;try{s.setPointerCapture(id)}catch{}});
  s.addEventListener('pointermove',e=>{if(e.pointerId!==id)return;const d=e.clientX-x0;mov=Math.max(mov,Math.abs(d));pon(v0+d/s.clientWidth*150)});
  s.addEventListener('pointerup',e=>{if(e.pointerId!==id)return;id=null;if(mov<5){const a=+r.value,b=a>50?0:100;if(calma)return pon(b);const t=performance.now();(function f(n){const k=lim((n-t)/1100,0,1);pon(mez(a,b,k*k*(3-2*k)));if(k<1)requestAnimationFrame(f)})(t)}});s.addEventListener('pointercancel',()=>id=null);new ResizeObserver(()=>pon(+r.value)).observe(s);
}
{
  const T=[['gris oscuro',{blanco:3,sombra:2,ultramar:.35,negro:.3}],['gris claro',{blanco:7,sombra:.7,ocre:.4,ultramar:.1}],['casi blanco',{blanco:12,ocre:.35}]].map(([n,o])=>[n,Q(o)]),FONDO=Q({sombra:6,ocre:1.7,negro:1.1,blanco:.35});let k=0,fuera=false;
  const e=$('#m-escena'),cv=$('#manchas'),copia=$('#m-copia');
  const dime=()=>{texto('#m-voz',k<3?`Mancha ${k+1} de 3: ${T[k][0]}.`:'');pulsa(document.querySelectorAll('#m-tres i'),null);document.querySelectorAll('#m-tres i').forEach((x,i)=>x.classList.toggle('ya',i<k))};
  const lejos=()=>{if(fuera||!m.S)return;fuera=true;const S=m.S;S.pinta();copia.width=S.W;copia.height=S.H;const x=copia.getContext('2d'),I=x.createImageData(S.W,S.H),D=I.data,l=S.luz,n=Math.hypot(...l);
    for(let j=1;j<S.H-1;j++)for(let i=1;i<S.W-1;i++){const p=j*S.W+i,h=S.h[p];if(h<.01)continue;const g=1+lim(((S.h[p-1]-S.h[p+1])*-l[0]+(S.h[p-S.W]-S.h[p+S.W])*-l[1])/n*.5,-.3,.3);for(let c=0;c<3;c++)D[p*4+c]=S.rgb[p*4+c]*g;D[p*4+3]=255*(1-Math.exp(-h*22))}
    x.putImageData(I,0,0);e.classList.add('lejos');$('#m-aleja').textContent='Acercarse';texto('#m-voz',k?'Tres manchas. O un paño que alguien dejó en la mesa.':'La mesa está vacía. Prueba a mancharla.')};
  const cerca=()=>{fuera=false;e.classList.remove('lejos');$('#m-aleja').textContent='Alejarse';dime()};
  const m=new Mano(cv,{W:960,H:600,fondo:FONDO,ancho:()=>38*PX(),prepara:m=>{m.S.luz=[.6,-.55,.6]},empieza:m=>{if(fuera||k>=3)return false;m.pincel.moja(T[k][1],1.15,0)},acaba:()=>{k++;dime();if(k===3)setTimeout(lejos,calma?300:750)}});
  $('#m-aleja').onclick=()=>fuera?cerca():lejos();
  $('#m-otra').onclick=()=>{k=0;m.cola=[];m.S?.limpia();cerca()};
  $('#m-ver').onclick=()=>{if(!m.S)return;k=0;m.S.limpia();cerca();const pz=[[[150,330,.7],[300,430,.95],[520,460,.95],[760,380,.6]],[[170,250,.6],[330,300,.95],[520,330,.95],[740,290,.7]],[[230,200,.5],[360,215,.9],[500,250,.8],[610,225,.4]]];m.ritmo=.03;m.resto=1;m.cola=pz.flatMap((p,i)=>[{q:T[i][1],R:[62,56,40][i],l:1.2,p},{haz:()=>{k=i+1;dime();if(k===3)setTimeout(lejos,900)}}])};
  dime();window.pruebaM={m,lejos};
}

/* ---------- 4. el relamido ---------- */
{
  const E=.8,C=9,TOQUE=Q({blanco:7,amarillo:3.2});let modo='suave',ini=null,x,y,R,avisa=0,desp=0;const b={suave:$('#r-suave'),fresca:$('#r-fresca')},pon=n=>{modo=n;pulsa(Object.values(b),b[n])};
  /* pincel de pelo blando: promedia el color con el de alrededor y tumba el relieve */
  const funde=(S,cx,cy,R,f)=>{const{W,H,k,h}=S,x0=Math.max(2,cx-R|0),x1=Math.min(W-3,cx+R|0),y0=Math.max(2,cy-R|0),y1=Math.min(H-3,cy+R|0),s=Math.max(2,R*(.16+.24*Math.random())),g=Math.random()*3.14,a=Math.round(Math.cos(g)*s),c=Math.round(Math.sin(g)*s);
    for(let Y=y0;Y<=y1;Y++)for(let X=x0;X<=x1;X++){const d=((X-cx)**2+(Y-cy)**2)/(R*R);if(d>=1)continue;const w=f*(1-d)*(1-d),n=Y*W+X,N=[];let t=h[n]+.02,sh=h[n];
      const p=(u,v)=>{u=u<1?1:u>W-2?W-2:u;v=v<1?1:v>H-2?H-2:v;return v*W+u},A=p(X+a,Y+c),B=p(X-a,Y-c),D=p(X-c,Y+a),F=p(X+c,Y-a),ha=h[A]+.02,hb=h[B]+.02,hd=h[D]+.02,hf=h[F]+.02,q=ha+hb+hd+hf,j=n*C;
      for(let o=0;o<C;o++){const v=(k[A*C+o]*ha+k[B*C+o]*hb+k[D*C+o]*hd+k[F*C+o]*hf)/q;k[j+o]+=(v-k[j+o])*w}
      const l=(q-.08)/4;h[n]+=(l-h[n])*w;h[n]+=(.2-h[n])*w*.12}
    S.sucio(cx-R-2,cy-R-2,cx+R+2,cy+R+2)};
  const mide=()=>{const S=m.S;let s=0,s2=0,n=0,g=0;for(let Y=200;Y<540;Y+=3)for(let X=220;X<600;X+=3){const i=Y*S.W+X,l=S.rgb[i*4]*.3+S.rgb[i*4+1]*.6+S.rgb[i*4+2]*.1;s+=l;s2+=l*l;n++;g+=Math.abs(S.h[i]-S.h[i+1])+Math.abs(S.h[i]-S.h[i+S.W])}return[Math.sqrt(s2/n-(s/n)**2),g/n]};
  const juzga=()=>{if(!ini)return;const[c,r]=mide(),C2=c/ini[0],R2=r/ini[1];
    if(avisa<1&&R2<.85){avisa=1;texto('#r-voz','Da gusto. Se cierran los surcos y la cáscara parece porcelana.')}
    if(avisa<2&&(R2<.62||C2<.88)){avisa=2;texto('#r-voz','Aquí sabría parar Cabanel.')}
    if(avisa<3&&(R2<.42||C2<.74)){avisa=3;texto('#r-voz','Ya es de jabón. Dale una sola pincelada fresca, donde brilla.');b.fresca.classList.add('llama')}};
  const m=new Mano($('#relamido'),{W:800,H:640,E,fondo:Q({sombra:5,ocre:3,blanco:1.6}),ancho:()=>modo==='suave'?46*PX():11,
    espera:()=>texto('#r-voz','Un segundo, que lo termino.'),prepara:m=>nuevo(m),empieza:m=>{if(modo==='fresca')m.pincel.moja(TOQUE,1.3,0);if(!ini)ini=mide()},
    acaba:()=>{requestAnimationFrame(()=>{if(modo==='fresca'){b.fresca.classList.remove('llama');texto('#r-voz',avisa>1?'Ha vuelto a despertar. Ahora no la repases.':'Una pincelada encima de otras. Se nota menos cuando ya hay muchas.')}else juzga()})},
    gesto:{baja:(a,c,p,r)=>{x=a;y=c;R=r;desp=0;modo==='suave'?funde(m.S,x,y,R,.3):m.pincel.baja(m.S,a,c,p,r,0)},
      mueve:(a,c,p)=>{if(modo!=='suave')return m.pincel.mueve(a,c,p);const d=Math.hypot(a-x,c-y),n=Math.min(8,Math.floor(d/(R*.3)));if(!n)return;for(let i=1;i<=n;i++)funde(m.S,mez(x,a,i/n),mez(y,c,i/n),R,.42);x=a;y=c;if(++desp%12===0)requestAnimationFrame(juzga)},sube:()=>{if(modo!=='suave')m.pincel.sube()}}});
  const nuevo=m=>{ini=null;avisa=0;b.fresca.classList.remove('llama');m.S.limpia();m.S.luz=[-.62,-.5,.5];m.ritmo=1.4;m.deprisa=calma;m.cola=Limon.limon().map(s=>s.reserva?{haz:S=>{S.reserva((x,y)=>Limon.dentro(x/E,y/E),200,180,620,560)}}:s);m.cola.push({haz:()=>{requestAnimationFrame(()=>{ini=mide();if(avisa<1&&$('#r-voz').textContent.startsWith('Un segundo'))texto('#r-voz','Listo. Todo tuyo.')})}})};
  b.suave.onclick=()=>pon('suave');b.fresca.onclick=()=>pon('fresca');$('#r-otra').onclick=()=>{if(m.S){nuevo(m);pon('suave');texto('#r-voz','Limón nuevo, con todas sus pinceladas.')}};window.pruebaR={m,mide,get avisa(){return avisa}};
}
}
