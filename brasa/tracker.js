// Recibe los puntos del modelo, reconstruye la mano en centímetros y la suaviza.
import { OneEuro, clamp } from './util.js';

// Proporciones medias de la palma (cm). El modelo aplana la profundidad; con esto se recupera la inclinación
const PALMA=[[0,5,9.5],[0,9,9.2],[0,13,8.75],[0,17,8.2],[5,17,6.4]];
function fit(A,B,Z,D){ // Gauss-Newton sobre (log D, ganancia de profundidad g)
  let d=Math.log(D), g=1.3; const res=(d,g)=>{ const q=Math.exp(d), J=i=>{ const e=q-g*Z[i]; return [A[i]*e,B[i]*e,-e]; }, r=PALMA.map(([i,j,l])=>{ const a=J(i),b=J(j); return Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2])/l-1; }); r.push((g-1.3)*.045); return r; };
  for(let k=0;k<7;k++){ const r=res(d,g), rd=res(d+1e-3,g), rg=res(d,g+1e-3); let a=1e-5,b=0,c=1e-5,u=0,v=0; r.forEach((x,i)=>{ const p=(rd[i]-x)*1e3, q=(rg[i]-x)*1e3; a+=p*p; b+=p*q; c+=q*q; u-=p*x; v-=q*x; }); const den=a*c-b*b; if(!(Math.abs(den)>1e-12)) break; d+=Math.max(-.4,Math.min(.4,(u*c-v*b)/den)); g=Math.max(.7,Math.min(3.2,g+Math.max(-.6,Math.min(.6,(a*v-b*u)/den)))); }
  return [Math.exp(d),g];
}

// Longitud de cada falange (cm): al exagerar la profundidad, los dedos no pueden estirarse más que esto
const FALANGE=[[1,2,4.3],[2,3,3.4],[3,4,2.8],[5,6,4.3],[6,7,2.6],[7,8,2.2],[9,10,4.7],[10,11,2.9],[11,12,2.3],[13,14,4.3],[14,15,2.8],[15,16,2.2],[17,18,3.4],[18,19,2.1],[19,20,1.9]];
function bones(J){ for(const [a,b,l] of FALANGE){ const P=J[a], R=J[b], L=l*1.06; if(P.distanceTo(R)<=L) continue; // punto de su rayo de visión que queda a la distancia justa
    const q=-R.z, x=R.x/q, y=R.y/q, A=x*x+y*y+1, B=x*P.x+y*P.y-P.z, C=P.lengthSq()-L*L, k=Math.sqrt(Math.max(0,B*B-A*C))/A, m=B/A, t=q>m?m+k:m-k; R.set(x*t,y*t,-t); } }

export class Tracker {
  constructor(hands){ this.hands=hands; this.busy=false; this.ready=false; this.stat={ms:0,delegate:'—'}; this.f=hands.map(()=>({p:new OneEuro(42,1.3,.03,1.6),z:new OneEuro(21,.9,.05),d:new OneEuro(2,.6,.045),t:0,vote:0,raw:null})); this.onframe=null; }
  async sample(){ const i=new Image(); i.src=new URL('./mano.jpg',import.meta.url).href; await i.decode(); return createImageBitmap(i); }
  got(m,progress,ok,ko){
    if(m.type==='progress') progress(m.p); else if(m.type==='ready'){ this.ready=true; Object.assign(this.stat,{delegate:m.delegate,ms:m.ms,where:this.w?'hilo':'página'}); ok(m); }
    else if(m.type==='error') ko(new Error(m.error));
    else if(m.type==='result'){ this.busy=false; this.stat.ms+=(m.ms-this.stat.ms)*.1; if(m.error) this.stat.error=m.error; this.onframe&&this.onframe(m); }
  }
  async load(progress){
    const url=new URL('./tracker-worker.js',import.meta.url).href;
    try { const s=await this.sample(); await new Promise((ok,ko)=>{ this.w=new Worker(url); this.w.onerror=e=>ko(new Error(e.message||'No arranca el hilo de seguimiento')); this.w.onmessage=e=>this.got(e.data,progress,ok,ko); this.w.postMessage({type:'init',sample:s},[s]); }); }
    catch(e){ console.warn('Seguimiento en la página principal:',e.message); this.w&&this.w.terminate(); this.w=null;
      await new Promise((ok,ko)=>{ const t=document.createElement('script'); t.src=url; t.onload=ok; t.onerror=()=>ko(new Error('No se pudo cargar el seguimiento')); document.head.append(t); });
      const sample=await this.sample(); await new Promise((ok,ko)=>self.brasaTrack.init({sample},m=>this.got(m,progress,ok,ko)).catch(ko)); }
  }
  send(bmp,ts,id){ this.busy=true; const m={type:'frame',bmp,ts,id}; if(this.w) this.w.postMessage(m,[bmp]); else setTimeout(()=>self.brasaTrack.run(m,r=>this.got(r)),0); }
  // cam: {aspect: ancho/alto del vídeo, f: focal en alturas de vídeo, mirror}
  apply(res,ts,cam){
    const list=res.hands.map(h=>this.solve(h,cam)).filter(Boolean), used=new Set();
    // cada detección va a la mano que ya estaba más cerca
    const pairs=[]; this.hands.forEach((H,i)=>{ if(!H.on) return; list.forEach((d,j)=>pairs.push([Math.hypot(d.u-this.f[i].u,d.v-this.f[i].v),i,j])); }); pairs.sort((a,b)=>a[0]-b[0]);
    const take=new Map(); for(const [q,i,j] of pairs){ if(take.has(i)||used.has(j)||q>.55) continue; take.set(i,j); used.add(j); }
    list.forEach((d,j)=>{ if(used.has(j)) return; const i=this.hands.findIndex((H,i)=>!H.on&&!take.has(i)); if(i>=0){ take.set(i,j); used.add(j); } });
    this.hands.forEach((H,i)=>{ if(take.has(i)) this.feed(H,this.f[i],list[take.get(i)],ts,cam.up); });
  }
  solve(h,cam){
    const A=[],B=[],X=[],Y=[],Z=[], s=cam.mirror?-1:1;
    for(let i=0;i<21;i++){ A.push(s*(h.l[i][0]-.5)*cam.aspect/cam.f); B.push(-(h.l[i][1]-.5)/cam.f); X.push(s*h.w[i][0]*100); Y.push(-h.w[i][1]*100); Z.push(-h.w[i][2]*100); }
    // el modelo duda con el tamaño absoluto: se lleva a una mano de referencia, y Brasa mide siempre una nuez respecto a la tuya
    let len=0; for(const [i,j] of [[0,5],[0,9],[0,17],[5,17]]) len+=Math.hypot(X[i]-X[j],Y[i]-Y[j],Z[i]-Z[j])/4; if(!(len>1)) return null; const K=8.4/len; for(let i=0;i<21;i++){ X[i]*=K; Y[i]*=K; Z[i]*=K; }
    // mínimos cuadrados: traslación (tx, ty, D) que hace coincidir la mano en cm con la imagen
    let n=0,sa=0,sb=0,sq=0,p=0,q=0,r=0; for(let i=0;i<21;i++){ const w=[0,1,5,9,13,17].includes(i)?1:.25, a=A[i],b=B[i], e=-a*Z[i]-X[i], g=-b*Z[i]-Y[i]; n+=w; sa+=w*a; sb+=w*b; sq+=w*(a*a+b*b); p+=w*e; q+=w*g; r-=w*(a*e+b*g); }
    const den=sq-(sa*sa+sb*sb)/n; if(den<1e-9) return null; const D=(r+(sa*p+sb*q)/n)/den; if(!(D>5&&D<250)) return null; const [D2,g]=fit(A,B,Z,D); if(!(D2>5&&D2<250)) return null;
    let u=0,v=0; for(const i of [0,5,9,13,17]){ u+=A[i]/5; v+=B[i]/5; }
    return {A,B,Z,D:D2,g,u,v,left:h.left!==cam.mirror};
  }
  // Con la mano plana, la misma imagen vale para dos inclinaciones opuestas y el modelo a veces elige la que mira
  // al suelo. Si la contraria deja la palma hacia arriba, es la buena: ahí se puede posar alguien.
  untwist(H,F,d,up){
    const zc=(d.Z[0]+d.Z[5]+d.Z[9]+d.Z[17])/4, dot=f=>{ const p=[0,5,9,17].map(i=>{ const q=d.D-(f?2*zc-d.Z[i]:d.Z[i])*d.g; return [d.A[i]*q,d.B[i]*q,-q]; }), s=(a,b)=>a.map((v,k)=>v-b[k]), a=s(p[2],p[0]), b=s(p[3],p[1]), n=[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]], l=Math.hypot(...n)||1; return (n[0]*up.x+n[1]*up.y+n[2]*up.z)/l*(n[0]*p[2][0]+n[1]*p[2][1]+n[2]*p[2][2]<0?1:-1); };
    const im=(i,j)=>Math.hypot(d.A[i]-d.A[j],d.B[i]-d.B[j]); let flat=0; for(const m of [5,9,13]) flat+=im(m,m+3)/(im(0,m)+1e-6)/3;   // dedos estirados: tan largos como la palma
    const now=dot(false), alt=dot(true); if(F.flip){ if(now>.12||alt<.35||flat<.6) F.flip=false; } else if(now<-.05&&alt>.5&&flat>.72) F.flip=true;
    if(!F.flip) return; for(let i=0;i<21;i++) d.Z[i]=2*zc-d.Z[i];
    for(const m of [5,9,13,17]){ const s=(d.Z[m]-d.Z[0])/(im(0,m)+1e-6); for(let j=m+1;j<m+4;j++) d.Z[j]=.2*d.Z[j]+.8*(d.Z[m]+s*im(m,j)); }   // y siguen el plano de la palma
  }
  feed(H,F,d,ts,up){
    const isNew=!H.on; let dt=(ts-F.t)/1000; if(!(dt>.001)) dt=.033; if(isNew||dt>.6){ F.p.reset(); F.z.reset(); F.d.reset(); F.vote=0; H.start(); dt=.033; F.flip=false; } F.t=ts; if(up) this.untwist(H,F,d,up);
    const v=new Float64Array(42); for(let i=0;i<21;i++){ v[i*2]=d.A[i]*1000; v[i*2+1]=d.B[i]*1000; } const p=F.p.run(v,dt,2), z=F.z.run(d.Z,dt), D=F.d.run([Math.log(d.D)*40,d.g*8],dt), dist=Math.exp(D[0]/40), gz=D[1]/8;
    F.raw=v; F.dist=dist; F.g=gz; F.u=d.u; F.v=d.v; F.vote=clamp(F.vote+(d.left?1:-1),-12,12); H.chir=F.vote>0?1:-1;
    for(let i=0;i<21;i++){ const q=dist-z[i]*gz; H.J[i].set(p[i*2]*q/1000,p[i*2+1]*q/1000,-q); }
    bones(H.J); H.sh&&H.sh.set(0,0,0); H.measure(dt); H.on=true; H.fresh=true; H.lost=0;
  }
}
