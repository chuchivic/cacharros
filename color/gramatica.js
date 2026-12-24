/* La gramática, en el orden de Emilio Sala: tono, color, sumas, modalidad y armonía. */
{
const{NEUTROCSS,hebra,ajusta,anima,tejido,alVer,$}=Taller,{PIG,mezcla,css,lab,azar,lim,mez}=Pintura;
const marca=(g,b)=>{for(const x of g.querySelectorAll('button'))x.setAttribute('aria-pressed',x===b)};
const escribe=(e,t)=>{if(e.textContent!==t)e.textContent=t};
const mando=(s,f)=>{const e=$(s);let q=false;e.addEventListener('input',()=>{if(!q){q=true;requestAnimationFrame(()=>{q=false;f()})}});return e};
const sale=(e,t)=>{e.nextElementSibling.value=t};
/* color en claridad, saturación y matiz; si la pantalla no llega, baja la saturación */
const G=v=>Math.round(255*(v<=.0031308?12.92*v:1.055*v**(1/2.4)-.055)),D=v=>{v/=255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4};
const crudo=(L,a,b)=>{const y=(L+16)/116,f=t=>t>.2069?t**3:(t-16/116)/7.787,X=.9505*f(y+a/500),Y=f(y),Z=1.089*f(y-b/200);return[3.2406*X-1.5372*Y-.4986*Z,-.9689*X+1.8758*Y+.0415*Z,.0557*X-.204*Y+1.057*Z]};
const cabe=c=>c.every(v=>v>-.002&&v<1.002),rgbLin=c=>`rgb(${c.map(v=>G(lim(v,0,1))).join()})`;
const lin=(L,C,h)=>{const r=h*Math.PI/180,f=c=>crudo(L,c*Math.cos(r),c*Math.sin(r));let k=f(C);if(cabe(k))return k;let a=0,b=C;for(let i=0;i<9;i++){const m=(a+b)/2;cabe(f(m))?a=m:b=m}return f(a)};
const lch=(L,C,h)=>rgbLin(lin(L,C,h));
const labDe=([r,g,b])=>{const f=t=>t>.008856?Math.cbrt(t):7.787*t+16/116,X=f((.4124*r+.3576*g+.1805*b)/.9505),Y=f(.2126*r+.7152*g+.0722*b),Z=f((.0193*r+.1192*g+.9505*b)/1.089),A=500*(X-Y),B=200*(Y-Z);return{L:116*Y-16,a:A,b:B,C:Math.hypot(A,B),h:(Math.atan2(B,A)*180/Math.PI+360)%360}};
/* tono de Sala: 1 claro, 10 negro, a pasos iguales de claridad */
const deTono=t=>96-(t-1)*80/9,aTono=L=>lim(1+(96-L)*9/80,1,10),medio=t=>{const r=Math.round(t*2)/2;return Number.isInteger(r)?''+r:Math.floor(r)+'½'};
const nombre=q=>{if(q.C<9)return q.L>88?'blanco':q.L<25?'casi negro':'gris';const n=[[20,'rosado'],[48,'rojo'],[75,'naranja'],[105,'amarillo'],[135,'verde amarillento'],[185,'verde'],[240,'azul verdoso'],[292,'azul'],[330,'violeta'],[361,'rosado']].find(x=>q.h<x[0])[1];return q.C<22?(q.h>40&&q.h<110?'pardo':'gris '+({azul:'azulado',verde:'verdoso',violeta:'violáceo','azul verdoso':'azulado',rojo:'rojizo','verde amarillento':'verdoso'}[n]||n)):n};

Object.assign(Taller,{nombre,labDe,lin,crudo,rgbLin,D,G,medio,aTono});

/* 1. tono */
alVer($('#tono'),()=>{const cv=$('#tono canvas'),L=[['amarillo','Cadmio claro','2½'],['bermellon','Bermellón','5'],['cobalto','Cobalto','8'],['laca','Carmín','9']];let n=1,gris=0,para=()=>{};
  const q=()=>lab(PIG[L[n][0]]),r=mando('#t-gris',()=>{quita(0);sale(r,medio(+r.value));pinta()}),b=$('#t-tira');
  const pinta=()=>{const[c,w,h]=ajusta(cv),p=w/10,l=q(),v=+r.value;for(let i=0;i<10;i++){c.fillStyle=lch(deTono(i+1),0,0);c.fillRect(Math.floor(i*p),0,Math.ceil(p)+1,h);c.fillStyle=i<5?'#1d1d1c':'#eee';c.font=`${lim(p*.3,14,22)}px "EB Garamond",serif`;c.textAlign='center';c.fillText(i+1,(i+.5)*p,h*.95)}
    c.fillStyle=lch(l.L,l.C*(1-gris),l.h);c.fillRect(0,h*.36,w,h*.28);
    const x=(v-.5)*p;c.strokeStyle='#1d1d1c';c.lineWidth=5;c.strokeRect(x-p/2+3,h*.06,p-6,h*.8);c.strokeStyle='#fff';c.lineWidth=2;c.strokeRect(x-p/2+3,h*.06,p-6,h*.8)};
  const quita=a=>{if(a===gris)return;para();para=anima(gris,a,700,v=>{gris=v;pinta()},()=>{b.textContent=a?'Devolver el color':'Quitar el color'})};
  const g=$('#t-lana');g.innerHTML=L.map(([k,t],i)=>`<button data-n="${i}" aria-pressed="${i===1}"><i style="background:${css(PIG[k])}"></i>${t}</button>`).join('');
  g.onclick=e=>{const x=e.target.closest('button');if(!x)return;n=+x.dataset.n;marca(g,x);gris=0;para();b.textContent='Quitar el color';pinta();escribe($('#t-voz'),'¿Dónde pesa lo mismo que el gris?')};
  cv.onclick=e=>{r.value=Math.floor(e.offsetX/cv.clientWidth*10)+1;sale(r,medio(+r.value));quita(0);pinta()};
  b.onclick=()=>{if(gris>.5){quita(0);return}const t=aTono(q().L),d=r.value-t,[,nom,s]=L[n];quita(1);
    escribe($('#t-voz'),(Math.abs(d)<=.75?'Buen ojo. ':d<0?'Era más oscuro de lo que creías. ':'Era más claro de lo que creías. ')+`Este ${nom.toLowerCase()} está en el tono ${medio(t)}. Sala le daba al suyo el ${s}`+(Math.abs(t-({'2½':2.5}[s]||+s))>1?': su tubo y esta pantalla no son iguales.':'.'))};
  sale(r,'5');new ResizeObserver(pinta).observe(cv)});

/* 2. ovillo: claridad en vertical, matiz alrededor, saturación hacia fuera. Abierto por el matiz elegido */
alVer($('#ovillo'),()=>{const cv=$('#ovillo canvas'),H=$('#o-h'),Lz=$('#o-l'),Cz=$('#o-c'),R=azar(5);let giro=-.6,alza=.3;
  const P=[],tope=(L,h)=>{let a=0,b=135;const r=h*Math.PI/180;for(let i=0;i<9;i++){const m=(a+b)/2;cabe(crudo(L,m*Math.cos(r),m*Math.sin(r)))?a=m:b=m}return a};
  /* bola: la saturación se mide sobre la máxima que admite la pantalla con ese matiz y esa claridad */
  const y1=L=>(L-52)/48,L1=y=>52+48*y;
  for(let v=0;v<27;v++){const y=Math.cos((v+.5)/27*Math.PI)*.985;for(let h=(v*47)%8;h<360;h+=8){const L=L1(y);P.push([y,1,h,rgbLin(lin(L,tope(L,h)*.97,h).map(x=>x*(.9+R()*.16))),R()])}}
  const pinta=()=>{const[c,w,al]=ajusta(cv),e=Math.min(w*.4,al*.44),h0=+H.value,L0=+Lz.value,tp=tope(L0,h0),C0=tp*Cz.value/100;c.fillStyle=NEUTROCSS;c.fillRect(0,0,w,al);
    const pr=(y,s,h)=>{const a=h*Math.PI/180+giro,q=s*Math.sqrt(Math.max(0,1-y*y)),x=q*Math.cos(a),z=q*Math.sin(a);return[w/2+x*e,al*.49-(y*Math.cos(alza)-z*Math.sin(alza))*e,z*Math.cos(alza)+y*Math.sin(alza)]};
    const dif=h=>Math.abs(((h-h0+540)%360)-180),Q=[],AB=42;
    c.fillStyle='rgba(0,0,0,.15)';c.beginPath();c.ellipse(w/2+e*.08,al*.49+e*1.02,e*.8,e*.07,0,0,7);c.fill();
    for(const[y,s,h,col,r]of P){if(dif(h+4)<AB+3)continue;const t=(r-.5)*.09;Q.push([pr(y,s,h+4)[2],pr(y-t,s,h-1),pr(y+t,s,h+9),col,.115])}
    for(const s of[-AB,AB])for(let y=-.94;y<.97;y+=.068)for(let q=0;q<1;q+=.1){const L=L1(y),h=h0+s;Q.push([pr(y,q,h)[2]-.02,pr(y,q,h),pr(y,Math.min(1,q+.1),h),rgbLin(lin(L,tope(L,h)*(q+.05),h)),.078])}
    Q.sort((a,b)=>a[0]-b[0]);c.lineCap='round';const cuenta=pr(y1(L0),Cz.value/100,h0);
    const bola=()=>{const p=pr(y1(L0),0,h0);c.strokeStyle='#1d1d1c';c.lineWidth=1.5;c.beginPath();c.moveTo(p[0],p[1]);c.lineTo(cuenta[0],cuenta[1]);c.stroke();c.fillStyle=lch(L0,C0,h0);c.beginPath();c.arc(cuenta[0],cuenta[1],e*.065,0,7);c.fill();c.strokeStyle='#fff';c.lineWidth=3;c.stroke();c.strokeStyle='#1d1d1c';c.lineWidth=1.2;c.stroke()};
    for(const[z,p,q,col,g]of Q){c.strokeStyle=col;c.lineWidth=g*e;c.beginPath();c.moveTo(p[0],p[1]);c.lineTo(q[0],q[1]);c.stroke()}bola();
    c.fillStyle=lch(L0,C0,h0);const s=lim(w*.12,44,110);c.fillRect(0,al-s,s,s)};
  const pon=()=>{const h=+H.value,L=+Lz.value,C=tope(L,h)*Cz.value/100;sale(H,h+'°');sale(Lz,L);sale(Cz,Math.round(C));pinta();const n=nombre({L,C,h});escribe($('#o-voz'),C<9?`Sin saturación no hay matiz: queda un ${n==='gris'?'gris':n}. El eje del ovillo es la hebra gris.`:`Ahora mismo es un ${n}${L>78?' claro':L<38?' oscuro':''}. ${tope(L,h)<45?'A esta claridad, la pantalla no puede darlo más vivo.':''}`)};
  mando('#o-h',pon);mando('#o-l',pon);mando('#o-c',pon);
  /* abre el corte hacia quien mira al cambiar el matiz */
  H.addEventListener('input',()=>{giro=Math.PI*.5-H.value*Math.PI/180-.2});giro=Math.PI*.5-H.value*Math.PI/180-.2;
  let d=null;cv.onpointerdown=e=>{d=[e.clientX,e.clientY,giro,alza];cv.setPointerCapture(e.pointerId)};cv.onpointermove=e=>{if(!d)return;giro=d[2]-(e.clientX-d[0])*.008;if(e.pointerType==='mouse')alza=lim(d[3]+(e.clientY-d[1])*.005,-.2,1.1);pinta()};cv.onpointerup=cv.onpointercancel=()=>{d=null};
  new ResizeObserver(pinta).observe(cv);pon()});

/* 3. tres sumas */
alVer($('#tres'),()=>{const cv=$('#tres canvas'),P=[
    {t:'Azul y amarillo',a:'ultramar',b:'amarillo',A:[.05,.15,1],B:[1,.85,0]},{t:'Rojo y verde',a:'bermellon',b:'viridiana',A:[1,.07,.05],B:[0,.68,.12]},{t:'Naranja y azul',a:'naranja',b:'cobalto',A:[1,.42,0],B:[0,.5,1]}];let n=0;
  const col=k=>css(PIG[k]).match(/\d+/g).map(v=>D(+v)),r=mando('#s-une',()=>pinta(true));
  const pinta=habla=>{const[c,w,h]=ajusta(cv),u=r.value/100,p=P[n],R=Math.min(w/6*.82,h*.34),y=h*.44,A=col(p.a),B=col(p.b);sale(r,r.value+' %');
    c.fillStyle='#161616';c.fillRect(0,0,w/3,h);c.fillStyle=NEUTROCSS;c.fillRect(w/3,0,w,h);
    /* luz: se añade */
    const luz=[A,B].length&&[p.A,p.B],d=R*.62,x1=w/6-d*mez(1,.0,u)*.62,x2=w/6+d*mez(1,.0,u)*.62,rl=R*.72,S=p.A.map((v,i)=>v+p.B[i]);
    /* sectores ajustados, como en los discos de Maxwell: el reparto que deja menos color */
    let al=.5,mn=1e9;for(let q=.15;q<=.85;q+=.01){const C=labDe(A.map((v,i)=>v*q+B[i]*(1-q))).C;if(C<mn){mn=C;al=q}}
    c.save();c.beginPath();c.rect(0,0,w/3,h);c.clip();for(const[x,k]of[[x1,p.A],[x2,p.B]]){c.fillStyle=rgbLin(k);c.beginPath();c.arc(x,y,rl,0,7);c.fill()}
    c.beginPath();c.arc(x1,y,rl,0,7);c.clip();c.fillStyle=rgbLin(S);c.beginPath();c.arc(x2,y,rl,0,7);c.fill();c.restore();
    /* giro: media en el tiempo. El desenfoque se calcula, no parpadea */
    const X=w/2;c.fillStyle=rgbLin(A.map((v,k)=>v*al+B[k]*(1-al)));c.beginPath();c.arc(X,y,R-.5,0,7);c.fill();const N=180,sec=6;for(let i=0;i<N;i++){const m=u*2;let s=0;const M=24;for(let j=0;j<M;j++){const f=((i/N*sec+(j/M-.5)*m)%2+2)%2;s+=f<2*al?1:0}s/=M;if(u>.99)s=al;const a=i/N*Math.PI*2,b=(i+1.6)/N*Math.PI*2;c.fillStyle=rgbLin(A.map((v,k)=>v*s+B[k]*(1-s)));c.beginPath();c.moveTo(X,y);c.arc(X,y,R,a,b);c.fill()}
    c.fillStyle='#1d1d1c';c.beginPath();c.arc(X,y,R*.05,0,7);c.fill();
    /* pintura: vetas que se van mezclando */
    const Y=w*5/6;c.save();c.beginPath();for(let i=0;i<=60;i++){const a=i/60*Math.PI*2,q=R*(1+.05*Math.sin(a*3+1)+.03*Math.sin(a*5));c.lineTo(Y+q*Math.cos(a),y+q*Math.sin(a))}c.clip();
    const V=u*u*(3-2*u),z=44;for(let i=0;i<z;i++){const f=i/(z-1),base=lim((f-.5)*mez(9,1.2,Math.min(1,u*1.6))+.5+Math.sin(i*2.4)*.55*Math.sin(Math.PI*Math.min(1,u*1.05)),0,1),m=mez(base,.5,V);c.strokeStyle=css(mezcla({[p.a]:1-m,[p.b]:m}));c.lineWidth=R*2.3/z+1.5;c.beginPath();for(let k=0;k<=14;k++)c.lineTo(Y-R*1.12+f*R*2.24+Math.sin(k*.55+i*.12)*R*.13*u,y-R*1.1+k/14*R*2.2);c.stroke()}c.restore();
    c.textAlign='center';c.font=`${lim(w*.022,16,22)}px "EB Garamond",serif`;['Luz','Giro','Pintura'].forEach((t,i)=>{c.fillStyle=i?'#1d1d1c':'#eee';c.fillText(t,w*(i+.5)/3,h*.93)});
    if(habla){if(u>.97){const f=S.map(v=>lim(v,0,1)),g=A.map((v,i)=>v*al+B[i]*(1-al));escribe($('#s-voz'),`Con luz, ${nombre(labDe(f))}. Girando, ${nombre(labDe(g))}. Con pintura, ${nombre(lab(mezcla({[p.a]:1,[p.b]:1})))}. Los mismos dos nombres, tres sumas.`);$('#s-sala').hidden=false}else escribe($('#s-voz'),'Sigue hasta el final.')}};
  const g=$('#s-par');g.innerHTML=P.map((p,i)=>`<button data-n="${i}" aria-pressed="${!i}">${p.t}</button>`).join('');g.onclick=e=>{const b=e.target.closest('button');if(!b)return;n=+b.dataset.n;marca(g,b);r.value=0;pinta();escribe($('#s-voz'),'¿Qué saldrá esta vez?')};
  new ResizeObserver(()=>pinta()).observe(cv)});

/* 4. tabla de sumas */
alVer($('#tabla'),()=>{const cv=$('#tabla canvas'),hx=r=>{const q=Array.from(r,R=>(1-R)**2/(2*R));return Float32Array.from([...q.map(k=>k*.6),.6])};
  /* cenizas verdes y violeta de cobalto: curvas aproximadas, solo para esta tabla */
  const T=[['Carmín',PIG.laca,9],['Bermellón',PIG.bermellon,5],['Cadmio oscuro',PIG.naranja,4],['Cadmio claro',PIG.amarillo,2.5],['Cenizas verdes',hx([.28,.42,.60,.62,.42,.25,.20,.22]),4],['Verde esmeralda',PIG.viridiana,9],['Cobalto',PIG.cobalto,8],['Violeta',hx([.30,.32,.15,.07,.08,.15,.32,.50]),8.5],['Negro',PIG.negro,10]],Lb=T.map(t=>lab(t[1]));
  /* a partes iguales para el ojo, no para la balanza: tan lejos de un color como del otro */
  const suma=(i,j)=>{const m=t=>T[i][1].map((v,k)=>mez(v,T[j][1][k],t)),d=(p,q)=>Math.hypot(p.L-q.L,p.a-q.a,p.b-q.b);let a=0,b=1;for(let k=0;k<14;k++){const t=(a+b)/2,q=lab(m(t));d(q,Lb[i])<d(q,Lb[j])?a=t:b=t}return m((a+b)/2)};
  const M={};T.forEach((_,i)=>T.forEach((_,j)=>{if(i<j){const k=suma(i,j);M[i+'-'+j]={c:css(k),q:lab(k)}}}));
  const on=new Set,sueltas=new Set;let sel=null,solo=false;
  const ve=(i,j)=>on.has(i)&&on.has(j)||sueltas.has(i+'-'+j);
  const pinta=()=>{const[c,w]=ajusta(cv),p=w/10,g=Math.max(1,p*.04);c.fillStyle=NEUTROCSS;c.fillRect(0,0,w,w);
    for(const i of on){c.globalAlpha=.16;c.fillStyle=css(T[i][1]);c.fillRect((i+1)*p,p,p,i*p);c.fillRect(p,(i+1)*p,0,p);c.fillRect((i+2)*p,(i+1)*p,(8-i)*p,p);c.globalAlpha=1}
    T.forEach((t,i)=>{c.fillStyle=css(t[1]);c.fillRect((i+1)*p+g,g,p-2*g,p-2*g);if(i<8)c.fillRect(g+i*p,(i+1)*p+g,p-2*g,p-2*g)});
    for(let i=0;i<9;i++)for(let j=i+1;j<9;j++){const x=(j+1)*p,y=(i+1)*p,m=M[i+'-'+j];if(ve(i,j)){const ap=solo&&m.q.C>=13;c.globalAlpha=ap?.1:1;c.fillStyle=m.c;c.fillRect(x+g,y+g,p-2*g,p-2*g);c.globalAlpha=1}else{c.strokeStyle='rgba(0,0,0,.3)';c.lineWidth=1;c.strokeRect(x+g,y+g,p-2*g,p-2*g)}
      if(sel===i+'-'+j){c.strokeStyle='#1d1d1c';c.lineWidth=4;c.strokeRect(x+g,y+g,p-2*g,p-2*g);c.strokeStyle='#fff';c.lineWidth=1.5;c.strokeRect(x+g,y+g,p-2*g,p-2*g)}}};
  const di=(i,j)=>{sel=i+'-'+j;const q=M[sel].q,s=(T[i][2]+T[j][2])/2;escribe($('#n-voz'),`${T[i][0]} con ${T[j][0].toLowerCase()}: ${nombre(q)}, tono ${medio(aTono(q.L))}. La regla de Sala, el punto medio de sus dos tonos, da ${medio(s)}.`)};
  const g=$('#n-tubos');g.innerHTML=T.map((t,i)=>`<button data-n="${i}" aria-pressed="false"><i style="background:${css(t[1])}"></i>${t[0]}</button>`).join('');
  const boton=()=>{for(const b of g.children)b.setAttribute('aria-pressed',on.has(+b.dataset.n));$('#n-todo').textContent=on.size===9?'Vaciar la tabla':'Llenar la tabla'};
  g.onclick=e=>{const b=e.target.closest('button');if(!b)return;const i=+b.dataset.n;if(on.has(i))on.delete(i);else{const o=[...on].at(-1);on.add(i);if(o!=null)di(Math.min(i,o),Math.max(i,o));else escribe($('#n-voz'),'Una banda sola no se mezcla. Tiende otra.')}boton();pinta()};
  cv.onclick=e=>{const p=cv.clientWidth/10,j=Math.floor(e.offsetX/p)-1,i=Math.floor(e.offsetY/p)-1;if(i>=0&&j>i&&j<9){sueltas.add(i+'-'+j);di(i,j);pinta()}else if(i<0&&j>=0)g.children[j].click()};
  $('#n-todo').onclick=()=>{if(on.size===9){on.clear();sueltas.clear();sel=null;solo=false;$('#n-gris').setAttribute('aria-pressed',false)}else T.forEach((_,i)=>on.add(i));boton();pinta()};
  $('#n-gris').onclick=e=>{solo=!solo;e.currentTarget.setAttribute('aria-pressed',solo);if(solo){T.forEach((_,i)=>on.add(i));boton();const k=Object.keys(M).filter(k=>M[k].q.C<13&&!k.endsWith('-8')).map(k=>k.split('-').map(i=>T[i][0].toLowerCase()).join(' con '));escribe($('#n-voz'),`Sin contar el negro, ${k.length===1?'una pareja da':k.length+' parejas dan'} casi gris: ${k.join('; ')}.`)}pinta()};
  new ResizeObserver(pinta).observe(cv)});

/* 5. café: con agua deja pasar la luz; con leche la dispersa */
alVer($('#cafe'),()=>{const cv=$('#cafe canvas'),r=mando('#k-cla',()=>pinta(true)),K=[.42,1.25,3.6];
  const agua=x=>K.map(k=>.93*Math.exp(-k*x)),B=[.115,.030,.008],leche=x=>{const L=[.90,.86,.76];return L.map((l,i)=>{const q=mez((1-B[i])**2/(2*B[i]),(1-l)**2/(2*l),x);return 1+q-Math.sqrt(q*q+2*q)})};
  const busca=(f,L,a,b)=>{for(let i=0;i<24;i++){const m=(a+b)/2;labDe(f(m)).L<L?a=m:b=m}return f((a+b)/2)};
  const L0=labDe(leche(0)).L;
  function vaso(c,x,y,w,h,col,claro){const t=w*.09;c.beginPath();c.moveTo(x-w/2,y);c.lineTo(x-w/2+t,y+h);c.lineTo(x+w/2-t,y+h);c.lineTo(x+w/2,y);c.closePath();c.save();c.clip();c.fillStyle='#e6e6e4';c.fillRect(x-w/2,y,w,h);c.fillStyle=col;c.fillRect(x-w/2,y+h*.16,w,h*.76);if(claro){c.fillStyle='rgba(255,255,255,.13)';c.fillRect(x-w/2,y+h*.16,w,h*.018)}c.restore();c.strokeStyle='#5a5a58';c.lineWidth=2;c.stroke()}
  const pinta=habla=>{const[c,w,h]=ajusta(cv),u=r.value/100,L=mez(L0,80,u);sale(r,'tono '+medio(aTono(L)));c.fillStyle='#ececea';c.fillRect(0,0,w,h);c.fillStyle='#cfcfcd';c.fillRect(0,h*.8,w,h);
    const A=busca(x=>agua(6-x),L,0,6),M=busca(leche,L,0,1);for(const[x,q,t]of[[w*.28,A,'Con agua'],[w*.72,M,'Con leche']]){c.fillStyle='rgba(0,0,0,.14)';c.beginPath();c.ellipse(x+w*.02,h*.83,w*.12,h*.03,0,0,7);c.fill();vaso(c,x,h*.12,Math.min(w*.3,h*.56),h*.71,rgbLin(q));c.fillStyle='#1d1d1c';c.textAlign='center';c.font=`${lim(w*.022,16,22)}px "EB Garamond",serif`;c.fillText(t,x,h*.94)}
    if(habla){const a=labDe(A),m=labDe(M);escribe($('#k-voz'),u<.08?'Casi negros los dos.':`Mismo tono, ${medio(aTono(L))}. Con agua, saturación ${Math.round(a.C)}; con leche, ${Math.round(m.C)}. El blanco aclara, pero se come el color.`);if(u>.4)$('#k-sala').hidden=false}};
  new ResizeObserver(()=>pinta()).observe(cv)});

/* rueda de los pintores: rojo, naranja, amarillo, verde, azul, violeta */
const RUEDA=[[44,62,25],[64,82,58],[86,84,92],[50,50,150],[42,50,272],[36,46,312]];
const rueda=g=>{g=((g%360)+360)%360/60;const i=Math.floor(g),t=g-i,a=RUEDA[i],b=RUEDA[(i+1)%6];let d=((b[2]-a[2]+540)%360)-180;return[mez(a[0],b[0],t),mez(a[1],b[1],t),a[2]+d*t]};
const nomRueda=g=>['rojo','naranja','amarillo','verde','azul','violeta'][Math.round((((g%360)+360)%360)/60)%6];

/* 6. el escaparate */
alVer($('#escaparate'),()=>{const cv=$('#escaparate canvas'),g=$('#a-modo'),H=mando('#a-h',()=>pon()),V=mando('#a-m',()=>pon());let modo='azar';
  const AZAR=[[10,1],[95,.95],[250,.9],[40,1.05],[170,.9],[320,1.1]],VAR=[[0,1,0],[24,.5,8],[-14,.9,-10],[36,.28,14],[10,.75,-14],[-24,.6,6]];
  /* seis telas: [ancho, color] */
  const telas=()=>{const h=+H.value,v=V.value/100,b=rueda(h);
    if(modo==='melodia')return VAR.map(([l,s,m])=>[1,lin(lim(b[0]+l*v*1.25,14,94),b[1]*mez(1,s,v),b[2]+m*v)]);
    if(modo==='acorde'){const m=mez(1/3,.8,v),q=[m,(1-m)*.68,(1-m)*.32],k=[0,120,240].map(d=>lin(...rueda(h+d)));return[[q[0]*.55,k[0]],[q[1]*.6,k[1]],[q[2],k[2]],[q[0]*.45,k[0]],[q[1]*.4,k[1]]].map(([a,c])=>[a*6,c])}
    const base=AZAR.map(([d,s])=>{const q=rueda(d);return lin(q[0]*s,q[1],q[2])});if(modo==='azar')return base.map(c=>[1,c]);
    const f=lin(lim(b[0]+18,0,90),b[1],b[2]),mx=Math.max(...f);return base.map(c=>[1,c.map((x,i)=>{const gr=.2126*c[0]+.7152*c[1]+.0722*c[2],t=f[i]/mx;return mez(lim(x,0,1),lim((x*.35+gr*.65+.05)*t*1.25,0,1),v)})])};
  const pinta=()=>{const[c,w,h]=ajusta(cv),T=telas(),s=T.reduce((a,t)=>a+t[0],0),m=w*.035,W=w-2*m;c.fillStyle='#8d8d8b';c.fillRect(0,0,w,h);c.fillStyle='#c4c4c2';c.fillRect(m,m,W,h-2*m);let x=m;
    T.forEach(([a,k],i)=>{const an=a/s*W,y=m+h*.045,al=h*(.7+.09*Math.sin(i*2.3)),n=Math.max(2,Math.round(an/(w*.034)));
      for(let j=0;j<n;j++){const x0=x+an*j/n,x1=x+an*(j+1)/n+.6,gr=c.createLinearGradient(x0,0,x1,0);for(const[t,f]of[[0,.58],[.35,1],[.6,1],[1,.62]])gr.addColorStop(t,rgbLin(k.map(v=>lim(v,0,1)*f)));c.fillStyle=gr;const b=y+al;c.beginPath();c.moveTo(x0,y);c.lineTo(x1,y);c.lineTo(x1,b);c.quadraticCurveTo((x0+x1)/2,b+h*.045,x0,b);c.fill()}
      x+=an});
    c.fillStyle='#4a4a48';c.fillRect(m,m+h*.03,W,h*.022);c.strokeStyle='#3a3a38';c.lineWidth=m*.5;c.strokeRect(m*.75,m*.75,w-m*1.5,h-m*1.5)};
  const pon=()=>{sale(H,nomRueda(+H.value));sale(V,V.value+' %');pinta()};
  const D={azar:['','Seis telas, cada una por su lado. ¿Te molesta o te divierte?'],melodia:['Variedad','Melodía: un solo color con todas sus variantes, claras, oscuras, vivas y apagadas. Con la variedad a cero, aburre.'],gama:['Tamiz','Gama: caben todos los colores, pero vistos a través de un mismo cristal. Sube el tamiz y se ponen de acuerdo.'],acorde:['Uno manda','Acorde: tres colores repartidos por la rueda. Bájalo a cero y discuten; súbelo y uno lleva la voz.']};
  g.onclick=e=>{const b=e.target.closest('button');if(!b)return;modo=b.dataset.n;marca(g,b);$('#a-regla').hidden=modo==='azar';$('#a-ml').textContent=D[modo][0];escribe($('#a-voz'),D[modo][1]);V.value=60;pon()};
  new ResizeObserver(pon).observe(cv)});

/* 7. la granada */
alVer($('#granada'),()=>{const cv=$('#granada canvas'),H=mando('#g-h',()=>pinta(true)),T=mando('#g-t',()=>pinta(true)),R=azar(12);
  const G0=[];for(let y=-1;y<=1;y+=.105)for(let x=-1;x<=1;x+=.115){const X=x+(Math.round(y/.105)&1?.057:0)+(R()-.5)*.03,Y=y+(R()-.5)*.03,r=Math.hypot(X,Y),a=Math.atan2(Y,X);if(r>.83||r<.13)continue;const g=((a/(Math.PI*2)*6+6.2)%1);if(Math.abs(g-.5)>.5-.055/r*.9)continue;G0.push([X,Y,.05+R()*.014,a,R()])}
  const pinta=habla=>{const[c,w,h]=ajusta(cv),u=H.value/100,t=T.value/100,x=w/2,y=h/2,r=Math.min(w*.42,h*.44);sale(H,H.value+' %');sale(T,T.value+' %');
    const grano=[mez(68,27,t),mez(74,58,u),mez(62,20,u)],piel=[mez(74,91,t),mez(66,30,Math.max(u,t)*.9),mez(84,106,u)];c.fillStyle=NEUTROCSS;c.fillRect(0,0,w,h);
    c.fillStyle='rgba(0,0,0,.16)';c.beginPath();c.ellipse(x+r*.1,y+r*.96,r*.85,r*.09,0,0,7);c.fill();
    c.fillStyle=lch(...grano);c.beginPath();for(let i=0;i<=80;i++){const a=i/80*Math.PI*2,q=r*(1+.02*Math.sin(a*6));c.lineTo(x+q*Math.cos(a),y+q*Math.sin(a))}c.fill();
    c.fillStyle=lch(...piel);c.beginPath();c.arc(x,y,r*.94,0,7);c.fill();
    for(const[X,Y,s,a,k]of G0){c.save();c.translate(x+X*r,y+Y*r);c.rotate(a);c.fillStyle=lch(grano[0]+(k-.5)*7,grano[1],grano[2]);c.beginPath();c.ellipse(0,0,s*r*1.05,s*r*.85,0,0,7);c.fill();c.fillStyle=lch(grano[0]+16,grano[1]*.8,grano[2]);c.beginPath();c.ellipse(-s*r*.2,-s*r*.25,s*r*.26,s*r*.15,0,0,7);c.fill();c.restore()}
    if(habla)escribe($('#g-voz'),u>.7&&t>.7?'Una granada abierta. Es el ejemplo de Sala: granos oscuros y rojos, piel clara y algo verdosa. ¿Casan mejor?':u>.7?'Los colores ya se distinguen, pero pesan parecido. Separa también los tonos.':t>.7?'Uno claro y otro oscuro: ya se leen. Separa también los colores.':'Sigue separándolos. Fíjate en cuándo dejan de pelearse.')};
  new ResizeObserver(()=>pinta()).observe(cv)});
}
