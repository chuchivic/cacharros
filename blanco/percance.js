/* Accidentes: gotas, salpicaduras y mangas. Uno por sección como mucho. Se tapan o se guardan en este aparato. */
window.Memoria=(()=>{const K='blanco';let d={};try{d=JSON.parse(localStorage.getItem(K))||{}}catch{}
return{get:n=>d[n],pon(n,v){d[n]=v;try{localStorage.setItem(K,JSON.stringify(d))}catch{}},borra(){d={};try{localStorage.removeItem(K)}catch{}}}})();
window.Percance=(()=>{
const{Pincel,lim,mez}=Pintura,calma=matchMedia('(prefers-reduced-motion:reduce)').matches,C=9,F=Math.random,hechos=new Set;
const DICE={gota:'Ha goteado.',salpica:'Ha salpicado.',manga:'¡La manga!'};
/* cada tipo devuelve su recuadro y los pasos que lo pintan */
const TIPOS={
  gota(S,x,y,q){const u=S.W/720,n=30,l=(95+F()*80)*u,Y=Math.min(S.H-12*u,y+l),b=new Pincel,R=6.5*u,f=F()*6;b.moja(q,1.3,0);let k=0;
    return{caja:[x-34*u,y-16*u,x+34*u,Y+24*u],paso(){if(!k)b.baja(S,x,y,.95,R,0);k++;const t=k/n,v=1-(1-t)**2;b.mueve(x+2.2*u*Math.sin(t*5+f),mez(y,Y,v),.8+.2*t);if(k<n)return true;b.sube();b.moja(q,1.3,0);b.baja(S,x+2.2*u*Math.sin(5+f),Y,1,R*1.35,0);b.mueve(x,Y+3*u,1);b.sube()}}},
  salpica(S,x,y,q){const u=S.W/720,b=new Pincel,a=F()*6.28,L=[];for(let i=0;i<17;i++){const d=(18+90*F()**1.5)*u,g=a+(F()-.5)*1.5;L.push([lim(x+Math.cos(g)*d,8,S.W-8),lim(y+Math.sin(g)*d,8,S.H-8),(1.8+5.5*F()**2.5)*u,g])}
    const X=L.map(p=>p[0]),Y=L.map(p=>p[1]),m=16*u;let k=0;return{caja:[Math.min(...X)-m,Math.min(...Y)-m,Math.max(...X)+m,Math.max(...Y)+m],paso(){const[c,d,r,g]=L[k++];b.moja(q,1.3,0);b.baja(S,c,d,1,r,0);b.mueve(c+Math.cos(g)*r*1.6,d+Math.sin(g)*r*1.6,.8);b.sube();return k<L.length}}},
  manga(S,x,y,q){const u=S.W/720,b=new Pincel,R=27*u,d=x>S.W/2?-1:1,x0=lim(x-d*70*u,R,S.W-R),x1=lim(x+d*150*u,R,S.W-R),h=(F()-.5)*50*u,n=22;b.moja(q,.8,0);let k=0;const Y=t=>lim(y+h*t+12*u*Math.sin(t*3),R,S.H-R);
    return{caja:[Math.min(x0,x1)-R*1.7,Math.min(y,Y(1),Y(.5))-R*1.8,Math.max(x0,x1)+R*1.7,Math.max(y,Y(1),Y(.5))+R*1.8],paso(){if(!k)b.baja(S,x0,Y(0),.9,R,0);k++;b.mueve(mez(x0,x1,k/n),Y(k/n),.9);if(k<n)return true;b.sube()}}}};
const copia=(S,[a,b,c,d])=>{const w=c-a,k=new Float32Array(w*(d-b)*C),h=new Float32Array(w*(d-b));for(let y=b;y<d;y++){const i=y*S.W+a,j=(y-b)*w;h.set(S.h.subarray(i,i+w),j);k.set(S.k.subarray(i*C,(i+w)*C),j*C)}return{k,h}};
const pasa=(m,sec,tipo,x,y,q,libre)=>{const S=m.S,p=TIPOS[tipo](S,x,y,q),R=p.caja.map((v,i)=>Math.round(lim(v,0,i%2?S.H:S.W))),antes=copia(S,R);let despues;hechos.add(sec);
  const suelta=f=>{const z=S.zona;if(libre)S.zona=null;const r=f();S.zona=z;return r};
  if(tipo!=='manga')window.Sonido?.gota();
  const paso=()=>{let r=true;for(let i=0;i<(calma?1e3:1)&&r;i++)r=suelta(p.paso);if(r)requestAnimationFrame(paso);else{despues=copia(S,R);ofrece()}};
  const ofrece=()=>{const e=document.createElement('div');e.className='percance';if((R[1]+R[3])/2>S.H/2)e.classList.add('arriba');e.innerHTML='<span role="status"></span><button>Taparlo</button><button>Me lo quedo</button>';m.cv.parentNode.append(e);
    const[t,no,si]=e.children;requestAnimationFrame(()=>t.textContent=DICE[tipo]);const adios=s=>{const f=e.contains(document.activeElement);no.remove();si.remove();t.textContent=s;if(f)m.cv.focus({preventScroll:true});setTimeout(()=>e.remove(),2600)};
    /* tapar devuelve solo lo que no hayas repintado después */
    no.onclick=()=>{const[a,b,c,d]=R,w=c-a;for(let Y=b;Y<d;Y++)for(let X=a;X<c;X++){const i=Y*S.W+X,j=(Y-b)*w+X-a;if(S.h[i]!==despues.h[j]||antes.h[j]===despues.h[j]&&antes.k[j*C]===despues.k[j*C])continue;S.h[i]=antes.h[j];for(let o=0;o<C;o++)S.k[i*C+o]=antes.k[j*C+o]}S.sucio(...R);adios('Tapado. Aquí no ha pasado nada.')};
    si.onclick=()=>{S.pinta();const s=m.cv.width/S.W,l=Math.min(Math.max(R[2]-R[0],R[3]-R[1],150*S.W/720),S.H),cx=lim((R[0]+R[2])/2,l/2,S.W-l/2),cy=lim((R[1]+R[3])/2,l/2,S.H-l/2),c=document.createElement('canvas');c.width=c.height=360;c.getContext('2d').drawImage(m.cv,(cx-l/2)*s,(cy-l/2)*s,l*s,l*s,0,0,360,360);
      const L=(Memoria.get('percances')||[]).filter(v=>v.s!==sec);L.push({s:sec,t:tipo,i:c.toDataURL('image/jpeg',.82)});Memoria.pon('percances',L);dispatchEvent(new Event('percance'));adios('Guardado. Lo verás al final.')}};
  paso()};
return{pasa,
  /* se llama al levantar el pincel; de vez en cuando, algo cae */
  mira(m,{s,tipos,libre},x,y){m.dados=(m.dados||0)+1;if(hechos.has(s)||m.dados<4||F()>.3)return;pasa(m,s,tipos[F()*tipos.length|0],x,y,m.pincel.color(),libre)}}})();
