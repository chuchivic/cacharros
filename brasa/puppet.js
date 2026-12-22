// La mano de mentira: para jugar con el dedo o el ratón cuando no hay cámara.
// Cinemática directa de una mano izquierda; la malla sale del mismo escultor.
import * as THREE from './vendor/three/three.module.min.js';
import { E, C, sculpt } from './sdf.js';
import { RAD } from './hand.js';
import { Spring, clamp, mix, noise } from './util.js';
import { BONES, SKINNING } from './materials.js';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z), Q=()=>new THREE.Quaternion();
const R=[[0,0,0],[-2.3,.1,-2.2],[-4.6,.5,-4.7],[-6.0,.75,-7.2],[-6.9,.95,-9.5],[-2.6,.1,-8.6],[-3.3,.15,-12.8],[-3.65,.1,-15.3],[-3.9,.05,-17.4],[-.5,.15,-9.0],[-.65,.25,-13.7],[-.7,.2,-16.6],[-.72,.1,-18.9],[1.5,.05,-8.5],[1.95,.15,-12.7],[2.2,.1,-15.5],[2.35,.05,-17.6],[3.2,-.1,-7.5],[4.2,-.05,-10.7],[4.75,-.1,-12.7],[5.15,-.15,-14.5],[.2,-.2,8]].map(a=>V(...a));
const FB=[[1,2,3],[5,6,7],[9,10,11],[13,14,15],[17,18,19]]; // huesos: nacen en estas articulaciones
const bone=(f,k)=>1+f*3+k;
function mesh(){
  const p=[], a=v=>[v.x,v.y,v.z], r=RAD;
  p.push(C([0,-1.2,30],[0,-.1,7.5],3.7,2.5,0,.8),C([0,-.1,7.5],[0,0,-.4],2.5,1.9,0,.8),E([.3,-.15,-4.6],[3.5,.85,4.6],0,.9),E([-2.7,.15,-3.3],[1.6,1.12,2.7],bone(0,0),1.0),E([2.9,.05,-4.4],[1.3,.95,3.2],0,.9));
  for(const i of [5,9,13,17]) p.push(C([R[i].x*.45,0,-2],a(R[i]),1.0,.98,0,.7));
  FB.forEach((f,k)=>{ f.forEach((j,b)=>{ if(k===0&&b===0) p.push(C(a(R[1]),a(R[2]),1.3,1.12,bone(0,0),.6)); else p.push(C(a(R[j]),a(R[j+1]),r[j]*.97,r[j+1]*(b===2?.95:.955),bone(k,b),b===0?.55:.28)); if(k&&b<2) p.push(E([R[j+1].x,R[j+1].y-.12,R[j+1].z],[r[j+1]*.93,r[j+1]*.88,r[j+1]*1.25],bone(k,b),.5)); }); });
  // valle de la palma y pliegues
  p.push(E([.2,1.75,-4.6],[2.3,1.25,3.4],0,.8,0,{sub:1}));
  const crease=(x0,z0,x1,z1,y=.9)=>p.push(C([x0,y,z0],[x1,y-.05,z1],.07,.05,0,.16,0,{sub:1}));
  crease(-1.7,-6.4,1.2,-5.3,.86);crease(1.0,-7.0,3.6,-5.7,.93);crease(-1.9,-6.0,-.4,-2.2,.90);
  FB.forEach((f,k)=>{ if(!k) return; for(const j of [f[0],f[1],f[2]]){ const q=R[j], y=q.y+r[j]*(j===f[0]?.98:.92)+.02, z=j===f[0]?q.z-1.5:q.z; p.push(C([q.x-.55,y,z],[q.x+.55,y,z],.05,.05,bone(k,j-f[0]),.12,0,{sub:1})); } });
  const m=sculpt(p,[-8.2,-5,-20],[6.2,2.7,32],.27,3,.35), g=new THREE.BufferGeometry();
  for(const [k,n,s] of [['position','pos',3],['normal','nor',3],['bi','bi',4],['bw','bw',4],['col','col',4]]) g.setAttribute(k,new THREE.BufferAttribute(m[n],s)); g.setIndex(new THREE.BufferAttribute(m.idx,1)); return g;
}
// Ángulos por dedo: [giro lateral, nudillo, falange media, punta]; pulgar: [x, y, z, medio, punta]
const POSE=/*POSE*/{open:[[0,0,0,0.05,0.08],[0.05,0.1,0.12,0.08],[0,0.09,0.11,0.08],[-0.05,0.12,0.14,0.09],[-0.11,0.17,0.2,0.13]],fist:[[0.275,-0.288,-0.459,0.832,0.397],[-0.1,1.5,1.75,1.1],[0,1.5,1.78,1.1],[0.05,1.5,1.8,1.1],[0.1,1.5,1.75,1.1]],gather:[[0.661,-0.645,-0.395,0.396,0.339],[0.62,1.287,0.947,0.479],[0.62,0.969,1.226,0.685],[-0.191,0.933,1.126,0.617],[-0.55,1.417,0.61,0.254]],join:[[-0.206,-0.038,-0.255,0.43,-0.1],[-0.17,0.09,0.1,0.08],[-0.03,0.08,0.1,0.08],[0.1,0.1,0.12,0.09],[0.28,0.12,0.14,0.1]]}/*END*/;
const TA=V(.25,-.93,-.25).normalize(), ONE=V(1,1,1), UP=V(0,1,0);
export function finger(k,A,P,B){ // cinemática directa de un dedo
  const f=FB[k], tq=Q(), q=Q(); let p=R[f[0]].clone();
  f.forEach((j,b)=>{ if(k){ const ax=V().crossVectors(R[j+1].clone().sub(R[j]),UP).normalize(); tq.setFromAxisAngle(ax,A[b+1]); if(b===0) tq.premultiply(Q().setFromAxisAngle(UP,A[0])); }
    else if(b===0) tq.setFromEuler(new THREE.Euler(A[0],A[1],A[2],'YXZ')); else tq.setFromAxisAngle(TA,A[b+2]);
    q.multiply(tq); if(B) B[bone(k,b)].compose(p,q,ONE).multiply(new THREE.Matrix4().makeTranslation(-R[j].x,-R[j].y,-R[j].z)); P[j]=p.clone(); p.add(R[j+1].clone().sub(R[j]).applyQuaternion(q)); P[j+1]=p.clone(); });
}
let G=null;
export class Puppet {
  constructor(mirror=false){
    this.mirror=mirror; G=G||mesh(); this.u={uB:{value:Array.from({length:BONES},()=>new THREE.Matrix4())},uRoot:{value:new THREE.Matrix4()},uL:{value:V(-.35,.8,.5).normalize()},uFade:{value:1},uK:{value:1}};
    this.mesh=new THREE.Mesh(G,new THREE.ShaderMaterial({uniforms:this.u,side:mirror?THREE.BackSide:THREE.FrontSide,vertexShader:SKINNING+`varying vec3 vP,vN,vR; varying float vA; void main(){ mat4 m=uRoot*boneM(); vec4 p=m*vec4(position,1.); vP=p.xyz; vN=mat3(m)*normal; vR=position; vA=col.w; gl_Position=projectionMatrix*p; }`,
      fragmentShader:`precision highp float; uniform vec3 uL; uniform float uFade,uK; varying vec3 vP,vN,vR; varying float vA; float h(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));} float ns(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z);}
      void main(){ vec3 N=normalize(vN),V=normalize(-vP); if(!gl_FrontFacing) N=N; float d=dot(N,uL); float m=ns(vR*.9)*.5+ns(vR*2.3)*.3+ns(vR*6.)*.2; vec3 al=mix(vec3(.60,.33,.225),vec3(.74,.46,.335),m); float tip=smoothstep(-15.,-17.8,vR.z)*.6+smoothstep(1.8,.0,length(vR.xz-vec2(-2.7,-3.)))*.0; al=mix(al,vec3(.74,.31,.23),tip*.6+.22*smoothstep(.35,.7,ns(vR*.45+4.)));
        vec3 k=smoothstep(vec3(-.42,-.22,-.16),vec3(1.05),vec3(d)); vec3 c=al*(k*vec3(1.18,1.0,.82)*uK*mix(.5,1.,vA)+mix(vec3(.075,.06,.075),vec3(.20,.20,.24),N.y*.5+.5)*vA*(.35+.65*uK)); c+=vec3(.95,.55,.35)*pow(1.-max(0.,dot(N,V)),3.2)*.13; vec3 H=normalize(uL+V); c+=vec3(1.,.9,.8)*pow(max(0.,dot(N,H)),18.)*.045*vA;
        c=mix(c,vec3(.042,.026,.03),smoothstep(4.6,5.4,vR.z+.35*ns(vR*2.))*.97); gl_FragColor=vec4(pow(c,vec3(1./2.2)),uFade); }`})); this.mesh.frustumCulled=false;
    this.pos=V(0,-1.2,-34); this.rot=new THREE.Euler(.62,0,0,'YXZ'); this.tpos=this.pos.clone(); this.trot=[.62,0,0];
    this.close=0; this.gather=0; this.join=0; this.sx=new Spring(0,3.2,.9); this.sy=new Spring(0,3.2,.9); this.sz=new Spring(-34,2,1); this.rx=new Spring(.62,2); this.ry=new Spring(0,2); this.rz=new Spring(0,2); this.kc=new Spring(0,1.1); this.kg=new Spring(0,2.0); this.kj=new Spring(0,2.0); this.t=mirror?9:3; this.live=1;
  }
  place(x,y,z){ this.sx.x=this.tpos.x=x; this.sy.x=this.tpos.y=y; this.sz.x=this.tpos.z=z; this.sx.v=this.sy.v=this.sz.v=0; }
  update(dt,H){
    this.t+=dt; const t=this.t, L=this.live, rq=Q(), J=H.J, s=this.mirror?-1:1;
    const c=this.kc.to(this.close,dt,this.close>this.kc.x?.62:3.4), g=this.kg.to(this.gather,dt,this.gather>this.kg.x?1.5:4), jn=this.kj.to(this.join,dt);
    this.pos.set(this.sx.to(this.tpos.x,dt)+noise(t*.35,1)*.18*L,this.sy.to(this.tpos.y,dt)+noise(t*.31,2)*.18*L,this.sz.to(this.tpos.z,dt));
    rq.setFromEuler(new THREE.Euler(this.rx.to(this.trot[0],dt)+noise(t*.3,3)*.025*L,this.ry.to(this.trot[1],dt)+noise(t*.27,4)*.025*L,this.rz.to(this.trot[2],dt)-this.sx.v*.004+noise(t*.33,5)*.03*L,'YXZ'));
    const B=this.u.uB.value, P=R.map(v=>v.clone()), q0=Q(); B[0].identity();
    FB.forEach((f,k)=>{ const A=POSE.open[k].map((v,i)=>v+(POSE.fist[k][i]-v)*c+(POSE.gather[k][i]-v)*g*(1-c)+(POSE.join[k][i]-v)*jn*(1-c)*(1-g)+(i>(k?0:2)?noise(t*.42,10+k)*.05*L:0)); finger(k,A,P,B); });
    const org=V(0,0,-5.2); const root=this.u.uRoot.value.compose(this.pos,rq,V(s,1,1)).multiply(new THREE.Matrix4().makeTranslation(-org.x,-org.y,-org.z));
    for(let i=0;i<22;i++) J[i].copy(P[i]).applyMatrix4(root); H.chir=-s; H.measure(Math.max(dt,.004)); H.on=true; H.fresh=true; H.lost=0;
  }
}
