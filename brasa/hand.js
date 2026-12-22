// Una mano: 21 articulaciones en centímetros, en el espacio de la cámara
// (x derecha, y arriba, z hacia quien mira). De ahí salen el marco de la palma,
// los rasgos (abierta, puño, yemas juntas…) y la geometría que tapa y recibe luz.
import * as THREE from './vendor/three/three.module.min.js';
import { clamp, mix, smooth, damp, TAU } from './util.js';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
export const RAD=[1.55,1.35,1.2,1.0,.82, .92,.88,.76,.68, .92,.88,.78,.70, .90,.84,.75,.66, .85,.75,.66,.58, 2.1];
const FING=[[1,2,3,4],[5,6,7,8],[9,10,11,12],[13,14,15,16],[17,18,19,20]];
export const TIPS=[4,8,12,16,20];
export const FLOOR=.72;

export class Hand {
  constructor(){
    this.J=Array.from({length:22},()=>V()); this.chir=1; this.on=false; this.fresh=false; this.alpha=0; this.lost=9; this.age=0;
    this.c=V(); this.n=V(0,1,0); this.along=V(0,0,-1); this.across=V(1,0,0); this.scale=1; this.vel=V(); this.acc=V(); this.pv=V(); this.side=1;
    this.ext=[1,1,1,1,1]; this.open=1; this.fist=0; this.pinch=0; this.together=0; this.spread=1; this.tips=V(); this.lift=0; this.still=0; this.jerk=0; this.spin=0;
    this.tClosed=9; this.tOpen=9; this.tPinch=9; this.closing=0; this.ev=null; this.mat=new THREE.Matrix4(); this.pn=V(0,1,0); this.tipV=TIPS.map(()=>V()); this.tipP=TIPS.map(()=>V()); this.depthShift=0;
  }
  start(){ this.age=0; this.vel.set(0,0,0); this.acc.set(0,0,0); this.open=this.fist=this.pinch=0; this.still=0; this.jerk=0; this.tClosed=this.tOpen=this.tPinch=9; this.started=true; this.side=0; }
  // Se llama con cada medida nueva (dt = tiempo entre medidas)
  measure(dt){
    const J=this.J, w=J[0]; const a=V().add(J[5]).add(J[9]).add(J[13]).add(J[17]).multiplyScalar(.25);
    this.along.copy(a).sub(w); const L=this.along.length(); this.along.divideScalar(L||1); this.scale=clamp(L/8.6,.5,1.6);
    this.across.copy(J[17]).sub(J[5]); this.across.addScaledVector(this.along,-this.across.dot(this.along)).normalize();
    this.n.crossVectors(this.along,this.across).multiplyScalar(this.chir).normalize();
    const c=V().copy(w).multiplyScalar(.36).addScaledVector(a,.64);
    J[21].copy(w).addScaledVector(this.along,-7*this.scale);
    if(this.started){ this.pv.copy(c); this.pn.copy(this.n); this.tipP.forEach((p,i)=>p.copy(J[TIPS[i]])); }
    const v=c.clone().sub(this.pv).divideScalar(dt), k=1-Math.exp(-dt*14), ov=this.vel.clone(); this.vel.lerp(v,k); this.acc.lerp(this.vel.clone().sub(ov).divideScalar(dt),1-Math.exp(-dt*16)); this.pv.copy(c); this.c.copy(c);
    this.spin=mix(this.spin,Math.acos(clamp(this.pn.dot(this.n),-1,1))/dt,k); this.pn.copy(this.n);
    TIPS.forEach((t,i)=>{ this.tipV[i].lerp(J[t].clone().sub(this.tipP[i]).divideScalar(dt),1-Math.exp(-dt*18)); this.tipP[i].copy(J[t]); });
    // extensión de los dedos
    const d=(p,q)=>J[q].clone().sub(J[p]).normalize();
    FING.forEach((f,i)=>{ const p=d(f[0],f[1]), m=d(f[1],f[2]), t=d(f[2],f[3]); let e=i? (p.dot(t)*.6+m.dot(p)*.4)*.65+d(0,f[0]).dot(p)*.35 : p.dot(t)*.5+d(0,2).dot(d(2,4))*.5; e=smooth(.05,.88,e); this.ext[i]=this.started?e:mix(this.ext[i],e,1-Math.exp(-dt*24)); });
    const e4=(this.ext[1]+this.ext[2]+this.ext[3]+this.ext[4])/4, po=this.open; this.open=e4; let td=0; for(let i=1;i<5;i++) td+=J[TIPS[i]].distanceTo(c)/(4*this.scale); this.tipd=td; this.fist=smooth(.42,.16,e4)*smooth(6.0,4.7,td);
    const s=this.scale, tc=V(); for(const t of TIPS) tc.add(J[t]); tc.multiplyScalar(.2); this.tips.copy(tc); let sp=0; for(const t of TIPS) sp+=Math.hypot(J[t].x-tc.x,J[t].y-tc.y,(J[t].z-tc.z)*.25); sp/=5*s;   // la profundidad de las yemas es lo menos fiable: casi sólo cuenta la imagen
    const far=tc.distanceTo(c)/s; this.pinch=smooth(2.7,2.0,sp)*smooth(3.4,4.8,far)*smooth(.12,.32,e4)*smooth(1,.95,e4); this.fist*=1-this.pinch; this.open=Math.min(this.open,mix(1,.55,this.pinch));
    let g=0; for(let i=1;i<4;i++) g+=Math.abs(J[FING[i+1][3]].clone().sub(J[FING[i][3]]).dot(this.across)); g/=3*s; this.spread=g; this.together=smooth(2.5,1.95,g)*smooth(.72,.9,Math.min(this.ext[1],this.ext[2],this.ext[3]))*(1-this.pinch);
    // tiempos para distinguir «de golpe» de «despacio»
    const T=this; T.tClosed+=dt; T.tOpen+=dt; T.tPinch+=dt; this.ev=null;
    if(this.open>.74&&this.age>.3){ if(po<=.74){ if(T.tPinch<.4) this.ev='release'; else if(T.tClosed<.34) this.ev='burst'; } T.tOpen=0; }
    if(this.fist>.6){ if(!this.wasFist){ this.wasFist=true; if(T.tOpen>.55&&T.tOpen<6) this.ev='snuff'; } T.tClosed=0; } else if(this.fist<.3) this.wasFist=false;
    if(this.pinch>.5) T.tPinch=0;
    const sp2=this.vel.length()+this.spin*3; this.still=sp2<8?this.still+dt:sp2<15?Math.max(0,this.still-dt*.5):Math.max(0,this.still-dt*4); this.jerk=sp2;
    this.age+=dt; this.started=false;
  }
  // Adelanta la mano entera (sólo cuando el vídeo va por delante de las medidas)
  shift(v){ const d=v.clone().sub(this.sh||(this.sh=V())); this.sh.copy(v); for(const j of this.J) j.add(d); this.c.add(d); this.tips.add(d); }
  // ¿Qué lado queda arriba? (palma o dorso) con histéresis para no dudar
  pickSide(up){ const d=this.n.z*.6+this.n.dot(up)*.6; if(this.side===0) this.side=d>-.15?1:-1; else if(this.side>0&&d<-.32) this.side=-1; else if(this.side<0&&d>.12) this.side=1; return this.side; }
  // Suelo de la palma: x lateral, y normal, z hacia la muñeca. Si cierra el puño, el suelo sube
  floor(out,dt){
    const s=this.scale, n=V().copy(this.n).multiplyScalar(this.side||1), z=this.along.clone().negate(), x=n.clone().cross(z).normalize(); let h=0;
    if(this.fist>.05) for(const i of [6,7,10,11,14,15,18,8,12,16]) h=Math.max(h,this.J[i].clone().sub(this.c).dot(n)); const tgt=(FLOOR+smooth(.1,.75,this.fist)*(h+.1*s))*s; this.lift=dt?damp(this.lift||tgt,tgt,16,dt):tgt;
    out.makeBasis(x,n,z); out.setPosition(this.c.clone().addScaledVector(n,this.lift)); return out;
  }
  // Camino de subida por los dedos juntos: t=0 palma, t=1 yemas
  path(t,out,up){
    const J=this.J, mid=(a,b)=>J[a].clone().lerp(J[b],.45), P=[this.c.clone(),mid(9,13),mid(10,14),mid(11,15),mid(12,16)], s=this.scale, n=V().copy(this.n).multiplyScalar(this.side||1);
    const x=clamp(t,0,1)*4, i=Math.min(3,Math.floor(x)), f=x-i, p=P[i].clone().lerp(P[i+1],f); const d0=P[i+1].clone().sub(P[i]).normalize(), d1=P[Math.min(4,i+2)].clone().sub(P[Math.min(3,i+1)]).normalize(), d=d0.lerp(d1,f*.6).normalize();
    const nf=n.clone().addScaledVector(d,-n.dot(d)).normalize(); p.addScaledVector(nf,mix(FLOOR,.72,t)*s); const y=nf.clone().lerp(up,smooth(.8,1,t)*.35).normalize(), z=d.clone().negate(); z.addScaledVector(y,-z.dot(y)).normalize(); const xx=y.clone().cross(z);
    out.makeBasis(xx,y,z); out.setPosition(p); return out;
  }
}

// ---------- Geometría aproximada: cápsulas y losa de la palma ----------
const CAPS=[[0,1],[1,2],[2,3],[3,4],[0,5],[5,6],[6,7],[7,8],[0,9],[9,10],[10,11],[11,12],[0,13],[13,14],[14,15],[15,16],[0,17],[17,18],[18,19],[19,20],[5,9],[9,13],[13,17],[1,5],[2,5],[21,0]];
const PALM=(a,b)=>a===0||a===21||b-a===4||b===5;   // tramos de la palma: sin inflar, para no tapar las patas
const TRI=[[0,1,5],[1,2,5],[0,5,9],[0,9,13],[0,13,17]];
export class HandProxy {
  constructor(){
    const A=[],D=[],I=[]; let n=0; const seg=10,rg=4;
    for(let h=0;h<2;h++){ const o=h*22;
      for(const [a,b] of CAPS){ const base=n; for(let e=0;e<2;e++)for(let r=0;r<=rg;r++)for(let s=0;s<=seg;s++){ const th=e?r/rg*Math.PI/2:(rg-r)/rg*Math.PI/2, f=s/seg*TAU, y=(e?1:-1)*Math.sin(th), c=Math.cos(th); A.push(a+o,b+o,e,PALM(a,b)?.25:0); D.push(c*Math.cos(f),y,c*Math.sin(f)); n++; }
        for(let r=0;r<rg*2+1;r++)for(let s=0;s<seg;s++){ const q=base+r*(seg+1)+s; I.push(q,q+seg+1,q+1,q+1,q+seg+1,q+seg+2); } }
      for(const t of TRI)for(const sd of [1,-1]){ for(const k of t){ A.push(k+o,h,0,1); D.push(0,sd,0); n++; } I.push(n-3,n-2,n-1); }
    }
    const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(D,3)); g.setAttribute('ab',new THREE.Float32BufferAttribute(A,4)); g.setIndex(I);
    this.u={uJ:{value:Array.from({length:44},()=>new THREE.Vector4(0,0,50,0))},uN:{value:[V(0,1,0),V(0,1,0)]},uInf:{value:1.22}};
    this.mat=new THREE.ShaderMaterial({uniforms:this.u,side:THREE.DoubleSide,
      vertexShader:`uniform vec4 uJ[44]; uniform vec3 uN[2]; uniform float uInf; attribute vec4 ab; varying vec3 vP,vN; varying float vK;
      void main(){ vec4 a=uJ[int(ab.x+.5)]; vec3 p,n; vK=ab.w;
        if(ab.w>.5){ n=uN[int(ab.y+.5)]*position.y; p=a.xyz+n*a.w*.97; }
        else { vec4 b=uJ[int(ab.y+.5)]; vec3 d=normalize(b.xyz-a.xyz+1e-5), x=normalize(cross(d,abs(d.y)<.9?vec3(0.,1.,0.):vec3(1.,0.,0.))), z=cross(x,d); vec4 q=ab.z>.5?b:a; n=x*position.x+d*position.y+z*position.z; p=q.xyz+n*q.w*(ab.w>.1?.80:uInf); }
        vP=p; vN=n; gl_Position=projectionMatrix*vec4(p,1.); if(a.w<=0.) gl_Position=vec4(2.,2.,2.,1.); }`,
      fragmentShader:`precision highp float; varying vec3 vP,vN; varying float vK; void main(){ vec3 n=normalize(vN), v=normalize(-vP); float d=dot(n,v); if(d<0.){n=-n;d=-d;} gl_FragColor=vec4(n.xy,-vP.z+(vK>.5?0.:(1.-d)*.12),vK>.5?1.:max(d,.03)); }`});
    this.mesh=new THREE.Mesh(g,this.mat); this.mesh.frustumCulled=false; this.scene=new THREE.Scene(); this.scene.add(this.mesh);
    // fondo algo más lejos que la mano: si quedara a 0, al interpolar los bordes parecería estar delante y rayaría a la criatura
    const bg=new THREE.Mesh(new THREE.PlaneGeometry(2,2),new THREE.ShaderMaterial({uniforms:this.fu={uFar:{value:50}},depthTest:false,depthWrite:false,vertexShader:'void main(){ gl_Position=vec4(position.xy,0.,1.); }',fragmentShader:'precision highp float; uniform float uFar; void main(){ gl_FragColor=vec4(0.,0.,uFar,0.); }'})); bg.frustumCulled=false; bg.renderOrder=-1; this.scene.add(bg);
  }
  update(hands){ let z=0; for(const H of hands) if(H.on) z=Math.max(z,-H.c.z); this.fu.uFar.value=(z||40)+7; hands.forEach((H,h)=>{ const on=H.on&&H.alpha>.05; for(let i=0;i<22;i++){ const j=H.J[i]; this.u.uJ.value[h*22+i].set(j.x,j.y,j.z+H.depthShift,on?RAD[i]*H.scale:0); } this.u.uN.value[h].copy(H.n); }); }
}
