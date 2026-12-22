// El cuerpo de Brasa: escultura, esqueleto y animación por muelles.
// No hay ni un clip: cada fotograma sale de resolver la postura que «quiere».
import * as THREE from './vendor/three/three.module.min.js';
import { E, C, sculpt, merge, rigid } from './sdf.js';
import { skinMaterial, wingMaterial, eyeMaterial, BONES } from './materials.js';
import { Spring, clamp, mix, smooth, damp, noise, rand, wrap, TAU } from './util.js';

const V = (x=0,y=0,z=0) => new THREE.Vector3(x,y,z), Q = () => new THREE.Quaternion();
const PEL=0, BEL=1, CHE=2, NEC=3, HEA=4, TAI=5, LEG=12, EAR=24, JAW=26, LID=27, TOE=31;
const TN=7, TL=.41;
const REST = [ V(0,1.02,-.72), V(0,1.08,-.08), V(0,1.2,.45), V(0,1.50,.76), V(0,2.0,1.02) ];
for(let i=0;i<TN;i++) REST.push(V(0,1.0-i*.035,-1.12-i*TL));
// patas: [delantera izq, delantera der, trasera izq, trasera der] × [arriba, abajo, garra]
const legRest = s => [[V(s*.44,1.12,.5),V(s*.62,.64,.34),V(s*.6,.2,.52)],[V(s*.46,.95,-.68),V(s*.74,.62,-.34),V(s*.66,.2,-.72)]];
for(const f of [0,1]) for(const s of [1,-1]) REST.push(...legRest(s)[f]);
REST.push(V(.6,2.86,.78),V(-.6,2.86,.78), V(0,2.14,1.2));
const EYE = [V(.43,2.5,1.42),V(-.43,2.5,1.42)], ER=.335;
REST.push(EYE[0],EYE[0],EYE[1],EYE[1]); while(REST.length<BONES) REST.push(V());

function buildBody(){
  const p=[], b=(...a)=>p.push(...a);
  // tronco
  b(E([0,1.02,-.74],[.6,.58,.62],PEL,.2),E([0,1.0,-.08],[.74,.68,.70],BEL,.3),E([0,1.2,.45],[.54,.54,.5],CHE,.3));
  b(E([0,.82,.0],[.54,.50,.90],BEL,.12,1),E([0,1.12,.72],[.36,.44,.32],CHE,.14,1));
  b(C([0,1.38,.62],[0,2.1,1.0],.46,.42,NEC,.25),C([0,1.30,.90],[0,1.98,1.22],.27,.25,NEC,.12,1));
  // cabeza: cráneo ancho, hocico corto y respingón, mofletes
  b(E([0,2.56,1.0],[.84,.70,.74],HEA,.2),E([.42,2.24,1.32],[.36,.30,.36],HEA,.2),E([-.42,2.24,1.32],[.36,.30,.36],HEA,.2));
  b(E([0,2.32,1.66],[.41,.265,.38],HEA,.22),E([0,2.42,1.88],[.27,.17,.18],HEA,.12));
  b(E([.14,2.52,1.96],[.085,.07,.08],HEA,.07),E([-.14,2.52,1.96],[.085,.07,.08],HEA,.07),E([.155,2.515,2.06],[.032,.026,.05],HEA,.02,0,{sub:1}),E([-.155,2.515,2.06],[.032,.026,.05],HEA,.02,0,{sub:1}));
  b(E([.43,2.86,1.36],[.30,.11,.22],HEA,.12),E([-.43,2.86,1.36],[.30,.11,.22],HEA,.12));
  // cuernecillos: el izquierdo todavía está saliendo
  b(C([.30,3.08,.78],[.42,3.46,.52],.125,.045,HEA,.07,3),C([-.30,3.08,.78],[-.36,3.29,.62],.125,.075,HEA,.07,3));
  // cresta
  const sp=(x,y,z,h,bo)=>b(C([x,y,z],[x,y+h,z-h*.75],.1*h*3.2,.022,bo,.05,2));
  sp(0,3.14,.62,.24,HEA);sp(0,2.86,.30,.27,HEA);sp(0,2.35,.36,.25,NEC);sp(0,1.86,.30,.27,CHE);sp(0,1.66,-.08,.30,BEL);sp(0,1.58,-.5,.29,PEL);sp(0,1.46,-.92,.26,PEL);
  // cola
  for(let i=0;i<TN;i++){ const a=REST[TAI+i], r=.36*Math.pow(1-i/(TN+.6),1.15)+.035, r2=.36*Math.pow(1-(i+1)/(TN+.6),1.15)+.035; b(C([0,a.y,a.z],[0,a.y-.035,a.z-TL],r,r2,TAI+i,.12)); if(i<4) sp(0,a.y+r*.8,a.z-.18,.23-.03*i,TAI+i); }
  const te=REST[TAI+TN-1]; b(E([0,te.y+.02,te.z-TL-.12],[.21,.075,.30],TAI+TN-1,.08,2),C([0,te.y+.03,te.z-TL-.2],[0,te.y+.05,te.z-TL-.56],.09,.012,TAI+TN-1,.1,2));
  // patas
  for(const s of [1,-1]){ const k=s>0?0:1, [f,h]=legRest(s), a=v=>[v.x,v.y,v.z];
    let L=LEG+k*3; b(C(a(f[0]),a(f[1]),.27,.19,L,.16),C(a(f[1]),a(f[2]),.19,.145,L+1,.1),E([f[2].x,.15,f[2].z+.09],[.215,.15,.255],L+2,.1));
    for(const t of [-1,0,1]){ b(E([f[2].x+t*.13,.115,f[2].z+.29-Math.abs(t)*.05],[.085,.095,.115],L+2,.05),C([f[2].x+t*.145,.13,f[2].z+.36-Math.abs(t)*.05],[f[2].x+t*.155,.05,f[2].z+.47-Math.abs(t)*.05],.042,.014,L+2,.02,3)); }
    L=LEG+6+k*3; b(E([s*.5,.92,-.62],[.33,.44,.44],L,.2),C(a(h[0]),a(h[1]),.32,.22,L,.18),C(a(h[1]),a(h[2]),.2,.14,L+1,.1),E([h[2].x,.15,h[2].z+.2],[.235,.15,.35],L+2,.1));
    for(const t of [-1,0,1]){ b(E([h[2].x+t*.145,.115,h[2].z+.48-Math.abs(t)*.05],[.09,.1,.12],L+2,.05),C([h[2].x+t*.16,.13,h[2].z+.56-Math.abs(t)*.05],[h[2].x+t*.17,.05,h[2].z+.68-Math.abs(t)*.05],.044,.014,L+2,.02,3)); }
  }
  // cuencas de los ojos y boca
  for(const e of EYE) b(E([e.x,e.y,e.z],[ER*1.035,ER*1.035,ER*1.035],HEA,.05,0,{sub:1}));
  b(E([0,2.10,1.62],[.33,.085,.36],HEA,.03,0,{sub:1}),C([.30,2.135,1.72],[.45,2.23,1.52],.022,.012,HEA,.03,0,{sub:1}),C([-.30,2.135,1.72],[-.45,2.23,1.52],.022,.012,HEA,.03,0,{sub:1}));
  const body=sculpt(p,[-1.12,-.13,-4.75],[1.12,3.55,2.35],.056);
  // mandíbula aparte, con hueso propio
  const jaw=sculpt([E([0,2.12,1.50],[.33,.115,.375],JAW,.05,0,{rx:.12}),E([0,2.05,1.42],[.26,.09,.33],JAW,.05,1),E([0,2.235,1.56],[.27,.075,.36],JAW,.02,0,{sub:1})],[-.6,1.8,.9],[.6,2.4,2.2],.042);
  const inside=sculpt([E([0,2.145,1.48],[.15,.04,.31],JAW,.02,2)],[-.3,2.0,1.1],[.3,2.32,2.05],.032);
  for(let i=0;i<inside.col.length;i+=4){ inside.col[i]=1; inside.col[i+1]=1; inside.col[i+3]=.6; }
  const parts=[body,jaw,inside];
  // orejas en abanico: tres nervios y membrana
  for(const s of [1,-1]){ const P=[],N=[],I=[],col=[], nu=24,nv=8, P0=REST[s>0?EAR:EAR+1];
    for(let side=0;side<2;side++){ const base=P.length/3; for(let v=0;v<=nv;v++)for(let u=0;u<=nu;u++){ const a=u/nu,t=v/nv, ang=mix(-.62,.95,a), rib=Math.abs(Math.cos(a*Math.PI*3)), len=1.02*(.60+.40*Math.sin(a*2.5+.25))*(1-.15*Math.pow(1-rib,1.4));
        const r=t*len, th=(1-t)*.05+.010+.030*Math.pow(rib,6)*(1-t*.7); P.push(P0.x+s*r*Math.cos(ang), P0.y+r*Math.sin(ang)*.9+.04, P0.z-r*.42-.12*Math.sin(t*3)*(1-rib*.4)+(side?-th:th)); N.push(0,0,side?-1:1); col.push([0,smooth(.05,.4,t)*(1-.55*Math.pow(rib,10)*(1-t)),.0,mix(.55,1,t)*(.8+.2*rib)]); }
      for(let v=0;v<nv;v++)for(let u=0;u<nu;u++){ const q=base+v*(nu+1)+u, fl=(side===1)!==(s<0); fl?I.push(q,q+nu+1,q+1,q+1,q+nu+1,q+nu+2):I.push(q,q+1,q+nu+1,q+1,q+nu+2,q+nu+1); } }
    const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(P,3)); g.setIndex(I); g.computeVertexNormals();
    parts.push(rigid(P,g.attributes.normal.array,I,s>0?EAR:EAR+1,i=>col[i])); }
  // párpados: casquetes que giran sobre el ojo
  for(let k=0;k<4;k++){ const top=k%2===0, c=EYE[k>>1], g=new THREE.SphereGeometry(ER*1.075,22,10,0,TAU,0,Math.PI*.5), n=g.attributes.normal, q=g.attributes.position;
    if(!top){ g.rotateX(Math.PI); } g.translate(c.x,c.y,c.z);
    parts.push(rigid(q.array,n.array,[...g.index.array],LID+k,[0,0,0,1])); }
  const m=merge(parts), g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.BufferAttribute(m.pos,3)); g.setAttribute('normal',new THREE.BufferAttribute(m.nor,3));
  g.setAttribute('bi',new THREE.BufferAttribute(m.bi,4)); g.setAttribute('bw',new THREE.BufferAttribute(m.bw,4)); g.setAttribute('col',new THREE.BufferAttribute(m.col,4)); g.setIndex(new THREE.BufferAttribute(m.idx,1));
  return g;
}

// Ala: puntos clave en su plano (u = afuera, v = atrás), abierta y plegada
const WO = {E:[.52,-.12],W:[1.0,-.42],F:[[2.15,-.22],[2.0,.62],[1.35,1.12]],B:[.05,.92]}, WF = {E:[.34,.22],W:[.62,-.10],F:[[.98,1.22],[.74,1.36],[.42,1.30]],B:[.02,.85]};
class Wing {
  constructor(s,mat){
    this.s=s; const seg=7, row=5; this.seg=seg; this.row=row; this.P=[]; const I=[], w=[]; let n=0;
    const patch=()=>{ const b=n; for(let j=0;j<=row;j++)for(let i=0;i<=seg;i++){ w.push(i/seg,j/row,0); n++; } for(let j=0;j<row;j++)for(let i=0;i<seg;i++){ const q=b+j*(seg+1)+i; I.push(q,q+1,q+seg+1,q+1,q+seg+2,q+seg+1); } return b; };
    this.patches=[patch(),patch(),patch(),patch()];
    this.tubes=[]; for(let t=0;t<5;t++){ const b=n; for(let r=0;r<3;r++)for(let i=0;i<6;i++){ w.push(r/2,0,1); n++; } for(let r=0;r<2;r++)for(let i=0;i<6;i++){ const q=b+r*6+i, q2=b+r*6+(i+1)%6; I.push(q,q2,q+6,q2,q2+6,q+6); } this.tubes.push(b); }
    const g=this.g=new THREE.BufferGeometry(); this.pos=new Float32Array(n*3); g.setAttribute('position',new THREE.BufferAttribute(this.pos,3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('normal',new THREE.BufferAttribute(new Float32Array(n*3),3)); g.setAttribute('w',new THREE.Float32BufferAttribute(w,3)); g.setIndex(I);
    this.mesh=new THREE.Mesh(g,mat); this.mesh.frustumCulled=false;
  }
  // q,p: pecho; open 0..1; flap: ángulo de batida; bill: panza de la membrana
  update(p,q,open,flap,bill){
    const s=this.s, S=V(s*.30,.44,-.10), ang=mix(.72,flap,smooth(0,.8,open)), c=Math.cos(ang), n=Math.sin(ang), back=mix(-.10,.12,open);
    const at=(a,h=0)=>V(s*(a[0]*c-h*n),a[0]*n+h*c-a[1]*back*(1-open)*.6-(1-open)*a[1]*.22,-a[1]).add(S).applyQuaternion(q).add(p);
    const L=(a,b,t)=>[mix(a[0],b[0],t),mix(a[1],b[1],t)], K=k=>L(WF[k],WO[k],open), F=[0,1,2].map(i=>L(WF.F[i],WO.F[i],open)), e=K('E'), w=K('W'), b=K('B'), o=[0,0];
    const put=(i,v)=>{ this.pos[i*3]=v.x; this.pos[i*3+1]=v.y; this.pos[i*3+2]=v.z; }, {seg,row}=this;
    const fan=(k,A0,A1,B0,B1)=>{ for(let j=0;j<=row;j++)for(let i=0;i<=seg;i++){ const v=j/row, sc=1-.17*Math.sin(v*Math.PI)*open, u=i/seg*sc, a=L(A0,A1,u), z=L(B0,B1,u); put(this.patches[k]+j*(seg+1)+i,at(L(a,z,v),bill*Math.sin(v*Math.PI)*u*.5-.012)); } };
    fan(0,w,F[0],w,F[1]); fan(1,w,F[1],w,F[2]); fan(2,w,F[2],e,b); fan(3,e,b,o,L(o,b,.96));
    const tube=(t,A,B,r0,r1)=>{ const a=at(A,.01), z=at(B,.01), d=z.clone().sub(a).normalize(), x=V(.3,.9,.2).cross(d).normalize(), y=d.clone().cross(x); for(let r=0;r<3;r++)for(let i=0;i<6;i++){ const f=i/6*TAU, R=mix(r0,r1,r/2), h=r===1?.02:0; put(this.tubes[t]+r*6+i,a.clone().lerp(z,r/2).addScaledVector(x,Math.cos(f)*R).addScaledVector(y,Math.sin(f)*R+h)); } };
    tube(0,o,e,.085,.06);tube(1,e,w,.06,.045);tube(2,w,F[0],.045,.012);tube(3,w,F[1],.038,.01);tube(4,w,F[2],.038,.01);
    this.g.attributes.position.needsUpdate=true; this.g.computeVertexNormals();
  }
}

const Y=V(0,1,0), Xx=V(1,0,0), Zz=V(0,0,1), eul=new THREE.Euler(), tq=Q(), tv=V();
const yp=(q,yaw,pitch,roll=0)=>q.setFromEuler(eul.set(-pitch,yaw,roll,'YXZ'));

export class Dragon {
  constructor(){
    const u=this.u={uB:{value:Array.from({length:BONES},()=>new THREE.Matrix4())},uRoot:{value:new THREE.Matrix4()},uGlow:{value:.2},uThroat:{value:0},uBlush:{value:0}};
    this.group=new THREE.Group();
    this.body=new THREE.Mesh(buildBody(),skinMaterial(u)); this.body.frustumCulled=false; this.group.add(this.body);
    const wm=wingMaterial({uRoot:u.uRoot}); this.wings=[new Wing(1,wm),new Wing(-1,wm)]; this.wings.forEach(w=>this.group.add(w.mesh));
    this.eu={uPupil:{value:.5},uSide:{value:0},uEmber:{value:.1}};
    const eg=new THREE.SphereGeometry(ER,28,20); this.eyes=[0,1].map(()=>{ const m=new THREE.Mesh(eg,eyeMaterial({...this.eu,uM:{value:new THREE.Matrix4()}})); m.frustumCulled=false; this.group.add(m); return m; });
    this.p=REST.map(v=>v.clone()); this.q=REST.map(()=>Q());
    this.pos=V(); this.quat=Q(); this.scale=1; this.vis=1;
    // lo que quiere (lo escribe la mente) y lo que tiene (lo mueven los muelles)
    this.want={sit:0,lie:0,curl:0,cling:0,crouch:0,rear:0,fly:0,wing:0,mouth:0,lidU:.78,lidL:.8,brow:0,ears:.3,earTwist:0,pupil:.72,glow:.2,throat:0,roll:0,neck:0,wag:0,tailUp:.1,tailCurl:0,lean:0,shiver:0,breath:1,pawUp:0,scratch:0,stretch:0,puff:0,bodyYaw:0};
    const F={sit:1.6,lie:1.0,curl:.7,cling:4,crouch:3,rear:2.2,fly:3,wing:3.2,mouth:6,lidU:9,lidL:9,brow:4,ears:3.2,pupil:2.2,glow:1.2,throat:3,roll:2,neck:2,pawUp:3,scratch:3,stretch:1.6,puff:4,lean:2.4,bodyYaw:1.2,shiver:5};
    this.s={}; for(const k in this.want) this.s[k]=new Spring(this.want[k],F[k]||2.5,k==='ears'?.45:k==='roll'?.7:k==='rear'?.75:1);
    this.look=V(0,2,6); this.hy=new Spring(0,2.1,.82); this.hp=new Spring(0,2.1,.82); this.ey=new Spring(0,9); this.ep=new Spring(0,9);
    this.swx=new Spring(0,1.9,.38); this.swz=new Spring(0,1.9,.38); this.swy=new Spring(0,3.2,.45); this.br=0; this.flap=0; this.flapRate=9; this.phase=0; this.blink=0; this.nextBlink=2; this.dbl=0;
    this.tail=Array.from({length:TN},()=>[new Spring(0,2.4,.5),new Spring(0,2.4,.5)]); this.wagP=0;
    this.feet=[0,1,2,3].map(i=>({w:null,from:V(),to:V(),t:1,lift:.3,cur:V(),air:V()})); this.floor=null; // función palma: (v local raíz) → suelo
    this.spin=V(); this.lastQ=Q(); this.acc=V(); this.t=rand(100); this.steps=0; this.onStep=null; this.eyeJ=[0,0]; this.nextJ=0;
  }
  // El suelo es un marco (matriz) donde las huellas quedan plantadas
  setRoot(p,q,sc){ this.pos.copy(p); this.quat.copy(q); this.scale=sc; }
  plant(){ this.feet.forEach(f=>{f.w=null;}); }
  toWorld(v){ return v.multiplyScalar(this.scale).applyQuaternion(this.quat).add(this.pos); }
  toLocal(v){ return v.sub(this.pos).applyQuaternion(tq.copy(this.quat).invert()).divideScalar(this.scale); }
  local(bone,x,y,z){ return V(x,y,z).sub(REST[bone]).applyQuaternion(this.q[bone]).add(this.p[bone]); }
  mouth(){ return this.toWorld(this.local(HEA,0,2.2,2.2)); }
  mouthDir(){ return V(0,-.05,1).applyQuaternion(this.q[HEA]).applyQuaternion(this.quat).normalize(); }
  head(){ return this.toWorld(this.local(HEA,0,2.5,1.1)); }
  chin(){ return this.toWorld(this.local(HEA,0,1.98,1.55)); }
  back(){ return this.toWorld(this.local(BEL,0,1.6,-.2)); }
  // Esferas que lo aproximan: sombra en la mano y zonas de caricia
  spheres(out){
    const S=[[PEL,0,1.0,-.75,.62],[BEL,0,1.0,-.05,.66],[CHE,0,1.2,.5,.52],[HEA,0,2.5,1.05,.82],[TAI+1,0,.95,-1.6,.26],[TAI+4,0,.9,-3.1,.16],[LEG+2,.6,.15,.62,.24],[LEG+5,-.6,.15,.62,.24],[LEG+8,.66,.15,-.5,.27],[LEG+11,-.66,.15,-.5,.27]];
    S.forEach((s,i)=>{ const v=this.toWorld(this.local(s[0],s[1],s[2],s[3])); out[i].set(v.x,v.y,v.z,s[4]*this.scale); }); return S.length;
  }
  kick(v){ this.swx.v+=v.x; this.swz.v+=v.z; this.swy.v+=v.y||0; }

  // floorM: matriz del suelo (palma) en el espacio de la cámara; null si vuela
  update(dt,floorM,accel){
    const w=this.want, s={}; this.t+=dt; const T=this.t;
    for(const k in w) s[k]=this.s[k].to(w[k],dt);
    const D=this.p, R=this.q, air=clamp(s.fly);
    // respiración: ritmo y profundidad propios, nunca idénticos
    this.br+=dt*(.32+.38*s.breath)*(1+.18*noise(T*.4,1)); const bp=(this.br%1), inh=bp<.42?smooth(0,.42,bp):1-smooth(.42,1,bp), breath=(inh-.4)*(.6+.4*s.breath+s.puff*1.5);
    // inercia: el cuerpo se queda atrás cuando la mano se mueve
    const a=this.acc.copy(accel||V()).applyQuaternion(tq.copy(this.quat).invert()).divideScalar(this.scale); const g=.0042*(1-.75*s.cling)*(1-.8*s.lie);
    const lim=.42; this.swx.to(clamp(-a.x*g,-lim,lim)+noise(T*.45,2)*.035*(1-s.lie),dt); this.swz.to(clamp(-a.z*g,-lim,lim)+noise(T*.38,3)*.03*(1-s.lie),dt); this.swy.to(clamp(-a.y*g*.7,-.3,.3),dt);
    // batida de alas
    this.phase+=dt*this.flapRate*(.35+.65*clamp(s.wing)); const fl=Math.sin(this.phase), flapA=(.18+.72*fl)*air+(1-air)*(.42+.20*Math.sin(this.phase)*s.wing), bob=-Math.cos(this.phase)*.11*air;
    const sh=s.shiver*Math.sin(T*61)*.02, ground=1-air;
    // pelvis → tronco → cuello
    let h=1.02-.40*s.sit-.47*s.lie-.30*s.crouch-.42*s.cling-.22*s.rear*(1-s.sit)-.12*s.stretch*0; h=Math.max(h,.52);
    const pit=.62*s.sit+.95*s.rear*(1-.35*s.sit)-.05*s.crouch+air*.72-.22*s.stretch, roll=this.swx.x*-.35+s.lean*.22;
    const cz=.30*s.sit+.28*s.rear;
    D[PEL].set(this.swx.x*.55+sh+s.lean*.12,h+breath*.012+this.swy.x*.5+bob,-.72+this.swz.x*.55+cz-.1*s.stretch);
    const yb=s.bodyYaw+s.curl*-.95; yp(R[PEL],yb,pit*ground+pit*air,roll+sh);
    const chain=(b,par,yaw,pitch,rol=0)=>{ D[b].copy(REST[b]).sub(REST[par]).applyQuaternion(R[par]).add(D[par]); R[b].copy(R[par]).multiply(yp(tq,yaw,pitch,rol)); };
    chain(BEL,PEL,s.curl*.62,-.18*s.sit-.30*s.rear+.06*s.lie-.12*s.stretch,-roll*.4+this.swx.x*.1);
    chain(CHE,BEL,s.curl*.72,-.22*s.sit-.30*s.rear-air*.25-.42*s.stretch+.10*s.crouch-.05*s.lie+breath*.02,-roll*.5+this.swx.x*.18);
    const minY=.56-.05*s.lie; if(D[CHE].y<minY) D[CHE].y=minY;
    // mirada: el ojo salta primero, la cabeza llega después
    const lk=tv.copy(this.look); this.toLocal(lk); const from=D[HEA]; const dx=lk.x-from.x, dy=lk.y-(from.y+.35), dz=lk.z-from.z-.3, ty=clamp(Math.atan2(dx,Math.max(dz,-2.2)),-1.75,1.75), tp=clamp(Math.atan2(dy,Math.hypot(dx,dz)),-.85,1.02);
    const asleep=clamp(s.lie*s.curl*1.2)*smooth(.5,.15,s.lidU), hyT=mix(ty*.86,s.curl*2.35,asleep), hpT=mix(tp*.82,-.28,asleep);
    const f=mix(2.1,.9,Math.max(s.lie*.7,asleep)); this.hy.to(hyT,dt,f); this.hp.to(hpT,dt,f);
    if(T>this.nextJ){ this.nextJ=T+rand(.35,2.1); this.eyeJ=[rand(-.07,.07),rand(-.05,.05)]; }
    const pe=this.ey.x; this.ey.to(clamp(wrap(ty-this.hy.x)+this.eyeJ[0],-.5,.5),dt); this.ep.to(clamp(tp-this.hp.x+this.eyeJ[1],-.38,.42),dt); if(Math.abs(this.ey.v)>7&&this.blink<=0&&Math.random()<.12) this.doBlink();
    const hq=yp(Q(),this.hy.x,this.hp.x+s.neck*-.15+breath*.025,s.roll+this.swx.x*-.25+noise(T*.5,5)*.03);
    // el cuello reparte el giro entre pecho y cabeza
    const nb=s.neck+s.lie*1.05+s.crouch*.45+s.cling*.55+s.stretch*.6-air*.15-.10*s.sit;
    D[NEC].copy(REST[NEC]).sub(REST[CHE]).applyQuaternion(R[CHE]).add(D[CHE]);
    R[NEC].copy(R[CHE]).slerp(hq,.42).multiply(yp(tq,s.curl*.55*s.lie,-nb));
    D[HEA].copy(REST[HEA]).sub(REST[NEC]).applyQuaternion(R[NEC]).add(D[NEC]); R[HEA].copy(hq);
    const hm=mix(.72,.50,s.lie)+Math.max(0,-this.hp.x)*.35; if(D[HEA].y<hm&&ground>.5) D[HEA].y=damp(D[HEA].y,hm,30,.1);
    // mandíbula, orejas, párpados
    const mo=clamp(s.mouth,0,1.2); D[JAW].copy(this.local(HEA,...REST[JAW])); R[JAW].copy(R[HEA]).multiply(yp(tq,0,-mo*.62));
    for(const k of [0,1]){ const sd=k?-1:1, e=s.ears+noise(T*.8,7+k)*.12+s.earTwist*sd*.4-Math.abs(this.hy.v)*.03-air*.25; D[EAR+k].copy(this.local(HEA,...REST[EAR+k])); R[EAR+k].copy(R[HEA]).multiply(tq.setFromEuler(eul.set(-.2+(.5-e)*.35,sd*((1-e)*.75-.15),sd*(e*.75-.42)+this.swx.v*.03,'XYZ'))); }
    this.nextBlink-=dt; if(this.nextBlink<0){ this.doBlink(); } if(this.blink>0) this.blink-=dt; const bk=this.blink>0?smooth(0,.05,this.blink)*(1-smooth(.10,.17,this.blink)):0; if(this.blink<=0&&this.dbl){ this.dbl=0; this.blink=.17; }
    const up=mix(mix(-.42,1.06,clamp(s.lidU,0,1.1)),-.42,bk), lo=mix(mix(-.40,.92,clamp(s.lidL,0,1.1)),-.30,bk*.5);
    for(const k of [0,1]){ const sd=k?-1:1; for(const j of [0,1]){ const b=LID+k*2+j; D[b].copy(this.local(HEA,...EYE[k])); R[b].copy(R[HEA]).multiply(tq.setFromEuler(eul.set(j?lo:-up,sd*.38,sd*(j?-.3:1)*(s.brow*.42)+(j?0:sd*-.06),'YXZ'))); }
      const m=this.eyes[k].material.uniforms.uM.value, q=R[HEA].clone().multiply(yp(tq,this.ey.x*.95+sd*.27,this.ep.x+.02)); m.compose(D[LID+k*2],q,V(1,1,1)); }
    // cola: cada vértebra persigue a la anterior con retraso
    this.wagP+=dt*(2.2+s.wag*7); tq.copy(this.lastQ).invert().multiply(this.quat); const wy=clamp(2*tq.y/Math.max(dt,.004),-9,9); this.lastQ.copy(this.quat);
    let par=PEL; for(let i=0;i<TN;i++){ const b=TAI+i, [y,p]=this.tail[i], t=i/(TN-1);
      const ty2=-s.curl*.66*(.6+.5*t)+Math.sin(this.wagP-i*.75)*(.035+.22*s.wag)*(1-.6*s.lie)+noise(T*.33-i*.21,9)*.16*(1-s.lie*.7)+s.tailCurl*.34;
      const tp2=(i===0?-(pit)*.92-.12:0)+(i===0?-.18*(1-s.tailUp):0)+(s.tailUp*.26-.06)*Math.sin(t*3.0)+air*(i===0?-.5:-.04+.06*Math.sin(this.phase-i*.8));
      const lag=1+i*.12; y.to(ty2-wy*.05*lag+clamp(a.x*.0012,-.2,.2)*t,dt,2.7-t); p.to(tp2,dt,3-t);
      D[b].copy(REST[b]).sub(REST[par]).applyQuaternion(R[par]).add(D[par]); R[b].copy(R[par]).multiply(yp(tq,y.x,-p.x)); 
      if(ground>.4){ const r=.30*(1-t)+.09, e=tv.set(0,0,-TL).applyQuaternion(R[b]), low=D[b].y+e.y-r; if(low<0){ const k=Math.asin(clamp(e.y/TL,-1,1)), nk=Math.asin(clamp((r-D[b].y)/TL,-1,1)); tq.setFromAxisAngle(tv.set(-e.z,0,e.x).normalize(),0); const ax=V(e.x,0,e.z).normalize().cross(Y).normalize(); R[b].premultiply(tq.setFromAxisAngle(ax,(nk-k)*ground)); } }
      par=b; }
    this.solveLegs(dt,floorM,s,air,breath,T);
    // matrices
    this.u.uRoot.value.compose(this.pos,this.quat,tv.setScalar(this.scale));
    for(let i=0;i<BONES;i++) this.u.uB.value[i].compose(D[i],R[i],V(1,1,1)).multiply(M.makeTranslation(-REST[i].x,-REST[i].y,-REST[i].z));
    const bs=1+breath*.045+s.puff*.12; for(const b of [BEL,CHE]) this.u.uB.value[b].compose(D[b],R[b],V(bs,1+(bs-1)*.8,1)).multiply(M.makeTranslation(-REST[b].x,-REST[b].y,-REST[b].z));
    for(const e of this.eyes) e.material.uniforms.uM.value.premultiply(this.u.uRoot.value);
    const op=clamp(Math.max(air,s.wing*.62)); this.wings.forEach((g,k)=>g.update(D[CHE],R[CHE],op,flapA+(k?1:-1)*this.swx.x*.5*(op>.1?1:0),Math.cos(this.phase)*.5*air));
    this.u.uGlow.value=Math.max(0,s.glow*(.72+.5*inh)); this.u.uThroat.value=Math.max(0,s.throat); this.eu.uPupil.value=clamp(s.pupil); this.eu.uEmber.value=clamp(.05+s.throat*.5+s.glow*.1);
    this.flapSin=fl; this.inhale=inh; this.sv=s;
  }
  doBlink(){ this.blink=.17; this.nextBlink=rand(1.4,5.5); if(Math.random()<.18) this.dbl=1; }

  solveLegs(dt,floorM,s,air,breath,T){
    const D=this.p, R=this.q, planted=floorM&&air<.5; let moving=0; for(const f of this.feet) if(f.t<1) moving++;
    const inv=planted?M2.copy(floorM).invert():null, root=M3.compose(this.pos,this.quat,tv.setScalar(this.scale)), rinv=M4.copy(root).invert();
    for(let i=0;i<4;i++){ const f=this.feet[i], front=i<2, sd=i%2?-1:1, L=LEG+i*3, par=front?CHE:PEL, r=[REST[L],REST[L+1],REST[L+2]];
      const hip=r[0].clone().sub(REST[par]).applyQuaternion(R[par]).add(D[par]);
      // posición de reposo de la garra según la postura
      const home=V(r[2].x*(1+.34*s.cling-.1*s.sit*(front?1:-1.4)),.2,r[2].z+(front?-.16*s.sit+.22*s.stretch+.16*s.cling:.52*s.sit-.18*s.cling+.1*s.rear));
      if(s.lie>.01){ const t=V(sd*(front?.52:.74),.17,front?.86:-.30); t.applyAxisAngle(Y,front?s.curl*.45:-s.curl*.95); home.lerp(t,s.lie); }
      let foot;
      if(planted){
        const goal=home.clone().applyMatrix4(root).applyMatrix4(inv); goal.y=.2*this.scale;   // la garra siempre apoya en la palma
        if(!f.w){ f.w=goal.clone(); f.t=1; }
        const err=Math.hypot(goal.x-f.w.x,goal.z-f.w.z)/this.scale, pair=this.feet[[3,2,1,0][i]], opp=this.feet[i^1];
        if(f.t>=1&&((err>.30&&opp.t>=1&&moving<2)||err>1.0)){ f.from.copy(f.w); f.to.copy(goal).addScaledVector(goal.clone().sub(f.w),.28); f.to.y=goal.y; f.t=0; f.lift=.16+Math.min(.3,err*.25); moving++; this.steps++; this.onStep&&this.onStep(err); }
        if(f.t<1){ f.t=Math.min(1,f.t+dt/clamp(.24-err*.05,.12,.24)); const u=smooth(0,1,f.t); f.w.lerpVectors(f.from,f.to,u); f.w.y=mix(f.from.y,goal.y,u)+Math.sin(f.t*Math.PI)*f.lift*this.scale; } else f.w.y=damp(f.w.y,goal.y,14,dt);
        foot=f.w.clone().applyMatrix4(floorM).applyMatrix4(rinv);
      } else { f.w=null; }
      // colgando en el aire (o garra levantada)
      const hang=hip.clone().add(V(sd*.12,front?-.46:-.62,front?.36:.06).applyQuaternion(R[par])); hang.x+=noise(T*1.3,20+i)*.06; hang.y+=Math.sin(this.phase-.9)*.05; f.air.x=damp(f.air.x,this.swx.x*.6-this.acc.x*.0006,6,dt);
      hang.x+=f.air.x;
      if(!foot) foot=hang.clone();
      let free=air; const rearF=front?clamp(s.rear*1.25-.1):0;
      if(rearF>0){ foot.lerp(hip.clone().add(V(sd*-.10,-.34,.44).applyQuaternion(R[CHE])),rearF); free=Math.max(free,rearF); }
      if(i===0&&s.pawUp>.02){ foot.lerp(V(.34,1.05+.1*Math.sin(T*3.1),1.35),clamp(s.pawUp)); free=Math.max(free,s.pawUp); }
      if(i===2&&s.scratch>.02){ const e=this.local(HEA,.86,2.35,.75); e.y+=Math.sin(T*46)*.10; e.z+=Math.cos(T*46)*.05; foot.lerp(e,clamp(s.scratch)); free=Math.max(free,s.scratch); }
      f.cur.copy(foot);
      // dos huesos: cadera → rodilla → tobillo
      const l1=r[0].distanceTo(r[1]), l2=r[1].distanceTo(r[2]); let d=foot.clone().sub(hip), len=d.length(); const mx=(l1+l2)*.985*(s.scratch>.1&&i===2?1.5:1.12), st=clamp(len/(l1+l2)*1.02,1,1.6); if(len>mx){ foot.copy(hip).addScaledVector(d,mx/len); d=foot.clone().sub(hip); len=mx; }
      const L1=l1*st,L2=l2*st; d.normalize(); const ca=clamp((L1*L1+len*len-L2*L2)/(2*L1*len),-1,1), sa=Math.sqrt(1-ca*ca);
      const pole=V(sd*(front?.55+.6*s.cling:.75+.5*s.lie),front?.1:.25,front?-1:1).applyQuaternion(R[par]); pole.addScaledVector(d,-pole.dot(d)).normalize();
      const knee=hip.clone().addScaledVector(d,L1*ca).addScaledVector(pole,L1*sa);
      const set=(b,p0,p1,r0,r1)=>{ D[b].copy(p0); const rd=r1.clone().sub(r0).normalize(), nd=p1.clone().sub(p0).normalize(); R[b].copy(R[par]); const cur=rd.clone().applyQuaternion(R[par]); R[b].premultiply(tq.setFromUnitVectors(cur,nd)); };
      set(L,hip,knee,r[0],r[1]); set(L+1,knee,foot,r[1],r[2]);
      D[L+2].copy(foot); const flat=yp(Q(),sd*(.12+.25*s.cling)+(front?s.curl*.45:-s.curl*.9)*s.lie+s.bodyYaw*(front?.3:1),0); const drop=R[L+1].clone().multiply(yp(tq,0,front?-.5:-.7)); R[L+2].copy(flat).slerp(drop,clamp(free+(f.t<1?Math.sin(f.t*Math.PI)*.35:0)));
    }
  }
}
const M=new THREE.Matrix4(), M2=new THREE.Matrix4(), M3=new THREE.Matrix4(), M4=new THREE.Matrix4();
