/* Pintar con dedo, ratón, lápiz o teclado sobre una Superficie. Cada lienzo se prepara al acercarse y solo trabaja a la vista. */
window.Mano=(()=>{
const{Superficie,Pincel,lim,mez}=Pintura,calma=matchMedia('(prefers-reduced-motion:reduce)').matches,vivos=new Set;let pid=0;
const bucle=()=>{pid=0;for(const m of vivos)m.paso();if(vivos.size)pid=requestAnimationFrame(bucle)};
return class Mano{
  /* o: W, H, fondo, ancho (px de pantalla), prepara(m), empieza(m,x,y), acaba(m), gesto {baja,mueve,sube} */
  constructor(cv,o){Object.assign(this,{cv,o,pincel:new Pincel,robot:new Pincel,cola:[],n:0,ritmo:.5,listo:false});
    new IntersectionObserver(e=>{if(e[e.length-1].isIntersecting){if(!this.S)this.nace();vivos.add(this);if(!pid)pid=requestAnimationFrame(bucle)}else vivos.delete(this)},{rootMargin:'500px 0px'}).observe(cv)}
  nace(){const{cv,o}=this;this.S=new Superficie(cv,o.W,o.H,{fondo:o.fondo,trama:o.trama??.5,brillo:o.brillo??.5});new ResizeObserver(()=>this.S.mide()).observe(cv);this.S.mide();this.escucha();o.prepara(this);this.listo=true}
  paso(){const S=this.S;if(this.cola.length){const t=performance.now();let k=calma||this.deprisa?1e9:this.ritmo+(this.resto||0);while(this.cola.length&&k>=1&&performance.now()-t<(this.deprisa||calma?22:10)){this.pon(this.cola.shift());k--;if(!this.deprisa&&!calma&&!this.tapa)window.Sonido?.roce(.7)}this.resto=k<1e8?Math.min(k,2):0;if(!this.cola.length){this.deprisa=false}}
    if(!(this.cola.length&&(calma||this.tapa)))S.pinta()}
  /* una pincelada escrita: {q, R, l, p:[[x,y,presión]…]} o {haz:función} */
  pon(s){if(s.haz)return s.haz(this.S,this);const b=this.robot,E=this.o.E||1;b.moja(s.q,s.l,0);const[a,...c]=s.p;b.baja(this.S,a[0]*E,a[1]*E,a[2],s.R*E);for(const d of c){const u=[b.x,b.y,b.p];for(let i=1;i<=6;i++)b.mueve(mez(u[0],d[0]*E,i/6),mez(u[1],d[1]*E,i/6),mez(u[2],d[2],i/6))}b.sube()}
  R(){return this.o.ancho()*this.S.W/this.cv.clientWidth}
  escucha(){const{cv,o}=this,S=this.S;let id=null,v=0,ux,uy,ut,k=null,tecla=false;
    const punta=document.createElement('i');punta.className='punta';cv.parentNode.append(punta);
    const g=o.gesto||{baja:(x,y,p,R)=>this.pincel.baja(S,x,y,p,R,0),mueve:(x,y,p)=>this.pincel.mueve(x,y,p),sube:()=>this.pincel.sube()};
    const xy=e=>{const r=cv.getBoundingClientRect();return[(e.clientX-r.left)/r.width*S.W,(e.clientY-r.top)/r.height*S.H]};
    const abre=(x,y,p)=>{if(this.cola.length){if(o.espera){this.deprisa=true;o.espera();return false}if(this.deprisa||this.tapa)return false;this.cola=[]}if(o.empieza&&o.empieza(this,x,y)===false)return false;g.baja(x,y,p,this.R());v=p;ux=x;uy=y;ut=performance.now();return true};
    const sigue=(x,y,e,esc)=>{const t=e.timeStamp||performance.now(),d=Math.hypot(x-ux,y-uy)/esc;if(d<.4)return;const vel=d/Math.max(1,t-ut),m=e.pointerType==='pen'&&e.pressure?lim(e.pressure*1.25,.1,1):lim(.82-vel*.13,.4,.82);v=mez(v,m,.25);ux=x;uy=y;ut=t;window.Sonido?.roce(vel*1.6);g.mueve(x,y,v)};
    const cierra=()=>{g.sube();id=null;tecla=false;this.n++;o.acaba?.(this);if(o.percance)Percance.mira(this,o.percance,ux,uy)};
    cv.addEventListener('pointerdown',e=>{if(e.button||id!=null)return;if(tecla)cierra();const p=e.pointerType==='pen'&&e.pressure?lim(e.pressure*1.25,.1,1):.62;if(abre(...xy(e),p)){id=e.pointerId;try{cv.setPointerCapture(id)}catch{}}punta.style.opacity=0});
    cv.addEventListener('pointermove',e=>{if(e.pointerId!==id)return;const l=e.getCoalescedEvents?.()||[],s=S.W/cv.clientWidth;for(const x of l.length?l:[e])sigue(...xy(x),x,s)});
    const fin=e=>{if(e.pointerId===id)cierra()};cv.addEventListener('pointerup',fin);cv.addEventListener('pointercancel',fin);
    const pinta=()=>{const q=punta.style,d=Math.max(12,o.ancho()*2);q.left=k[0]/S.W*100+'%';q.top=k[1]/S.H*100+'%';q.width=q.height=d+'px';q.opacity=1};
    cv.addEventListener('focus',()=>{if(cv.matches(':focus-visible')){k=k||[S.W/2,S.H/2];pinta()}});
    cv.addEventListener('keydown',e=>{const D={ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0]}[e.key];if(!D&&e.key!==' ')return;e.preventDefault();k=k||[S.W/2,S.H/2];
      if(e.key===' '){if(e.repeat)return;if(tecla)cierra();else tecla=abre(...k,.65)}
      else{const g2=e.shiftKey?30:11;k=[lim(k[0]+D[0]*g2,0,S.W),lim(k[1]+D[1]*g2,0,S.H)];if(tecla)g.mueve(...k,.65)}pinta()});
    cv.addEventListener('blur',()=>{if(tecla)cierra();punta.style.opacity=0})}
}})();
