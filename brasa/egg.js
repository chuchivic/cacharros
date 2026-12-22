// El huevo: una piedra tibia partida en trozos que aún no se han separado.
import * as THREE from './vendor/three/three.module.min.js';
import { U, COMMON, SCALES } from './materials.js';
import { Spring, clamp, mix, rand, smooth, noise } from './util.js';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z), NF=16;
export class Egg {
  constructor(){
    const g=new THREE.SphereGeometry(1,60,44).toNonIndexed(), p=g.attributes.position, n=p.count, seeds=[V(0,1,0)]; let s=0; while(seeds.length<NF){ const y=1-(seeds.length+.3)/(NF-.2)*1.95, a=seeds.length*2.4+rand(-.25,.25), r=Math.sqrt(Math.max(0,1-y*y)); seeds.push(V(r*Math.cos(a),y,r*Math.sin(a))); }
    const id=new Float32Array(n), ed=new Float32Array(n), v=V(); this.cen=seeds.map(()=>V()); const cnt=new Array(NF).fill(0);
    const warp=u=>u.clone().add(V(Math.sin(u.y*9+u.z*5),Math.sin(u.z*8+u.x*6),Math.sin(u.x*9+u.y*7)).multiplyScalar(.085)).normalize();
    for(let i=0;i<n;i+=3){ const c=V(); for(let k=0;k<3;k++) c.add(v.fromBufferAttribute(p,i+k)); const w=warp(c.normalize()); let b=0,bd=9; seeds.forEach((q,j)=>{ const d=q.distanceTo(w); if(d<bd){bd=d;b=j;} }); for(let k=0;k<3;k++){ id[i+k]=b; const u=warp(v.fromBufferAttribute(p,i+k).normalize()), ds=seeds.map(q=>q.distanceTo(u)), me=ds[b], ot=Math.min(...ds.filter((_,j)=>j!==b)); ed[i+k]=Math.max(0,ot-me); } }
    for(let i=0;i<n;i++){ v.fromBufferAttribute(p,i); const y=v.y, k=1.26*(1-.13*y-.05*y*y); p.setXYZ(i,v.x*k,(y+1)*1.62,v.z*k); this.cen[id[i]].add(v.fromBufferAttribute(p,i)); cnt[id[i]]++; } this.cen.forEach((c,i)=>c.divideScalar(cnt[i]||1));
    // normales analíticas aproximadas
    const nr=g.attributes.normal; for(let i=0;i<n;i++){ v.fromBufferAttribute(p,i); nr.setXYZ(i,...V(v.x*1.5,(v.y-1.5)*.92,v.z*1.5).normalize().toArray()); }
    g.setAttribute('fid',new THREE.BufferAttribute(id,1)); g.setAttribute('edge',new THREE.BufferAttribute(ed,1));
    this.u={uF:{value:Array.from({length:NF},()=>new THREE.Matrix4())},uRoot:{value:new THREE.Matrix4()},uCrack:{value:0},uWarm:{value:0},uIn:{value:0},uA:{value:1}};
    this.mesh=new THREE.Mesh(g,new THREE.ShaderMaterial({uniforms:{...U,...this.u,tScale:SCALES},side:THREE.DoubleSide,transparent:false,
      vertexShader:`uniform mat4 uF[${NF}]; uniform mat4 uRoot; attribute float fid,edge; varying vec3 vP,vN,vR; varying float vE,vI; void main(){ mat4 m=uRoot*uF[int(fid+.5)]; vec4 p=m*vec4(position,1.); vP=p.xyz; vN=mat3(m)*normal; vR=position; vE=edge; vI=fid; gl_Position=projectionMatrix*p; }`,
      fragmentShader:COMMON+`uniform sampler2D tScale; uniform float uCrack,uWarm,uIn; varying vec3 vP,vN,vR; varying float vE,vI;
      void main(){ float occ=handOcc(-vP.z); vec3 N=normalize(vN),V=normalize(-vP); bool in_=!gl_FrontFacing; if(in_) N=-N; float a=atan(vR.z,vR.x)/6.2832; vec4 s=texture2D(tScale,vec2(a*2.,vR.y*.20)), s2=texture2D(tScale,vec2(a*1.+.3,vR.y*.11+.2));
        float big=smoothstep(.30,.75,s2.b*.7+s.a*.4+.12*sin(vR.y*3.)); vec3 c=mix(vec3(.052,.043,.068),vec3(.23,.14,.135),big*.6*smoothstep(3.3,.6,vR.y)); c=mix(c,vec3(.62,.40,.27),smoothstep(.93,.99,s.a)*.8*smoothstep(.55,.8,s.b)); c*=.7+.45*s.b;
        vec2 g=s.xy*2.-1.; vec3 T=normalize(cross(N,vec3(.1,1.,.2))); N=normalize(N+(T*g.x+cross(N,T)*g.y)*.30);
        if(in_) c=vec3(.55,.30,.18); vec3 L=lightAt(vP,N,in_?.5:1.,.25)*c; vec3 H=normalize(uKey+V); if(!in_) L+=uKeyCol*pow(max(0.,dot(N,H)),40.)*.30+ambient(reflect(-V,N))*(.05+.45*pow(1.-max(0.,dot(N,V)),4.));
        float on=step(vI*.0625+.03,uCrack*1.12), cr=(1.-smoothstep(.0,.055,vE))*on; float seam=1.-smoothstep(.1,.55,s.b), pulse=.75+.25*sin(uTime*(2.+uWarm*5.)); float low=smoothstep(3.4,.2,vR.y);
        L+=vec3(1.,.25,.035)*(seam*uWarm*uWarm*(.35+1.1*low)*pulse+uWarm*uWarm*.10*(.3+low)); L=mix(L,vec3(3.2,1.15,.22)*(.35+uWarm),cr*.92); if(in_) L+=vec3(1.,.35,.07)*uIn; gl_FragColor=vec4(L*(1.-occ),1.-occ); }` })); this.mesh.frustumCulled=false;
    this.reset();
  }
  reset(){ this.warm=0; this.crack=0; this.rx=new Spring(0,1.7,.13); this.rz=new Spring(0,1.7,.13); this.fr=this.cen.map(()=>({p:V(),v:V(),q:new THREE.Quaternion(),w:V(),on:false})); this.open=false; this.t=0; this.m=new THREE.Matrix4(); this.drop=1; this.mesh.visible=true; this.next=2; }
  knock(a){ this.rx.v+=rand(-a,a); this.rz.v+=rand(-a,a); }
  // floor: matriz de la palma; acc: aceleración en espacio de cámara
  update(dt,pos,quat,sc,acc,up){
    this.t+=dt; const iq=quat.clone().invert(), a=acc.clone().applyQuaternion(iq), u=up.clone().applyQuaternion(iq); this.rx.to(clamp(-a.z*.0016-u.z*.10,-.6,.6),dt); this.rz.to(clamp(a.x*.0016+u.x*.10,-.6,.6),dt);
    const e=new THREE.Quaternion().setFromEuler(new THREE.Euler(this.rx.x,0,this.rz.x)), root=this.u.uRoot.value; const off=V(this.rz.x*-1.1,.02+Math.abs(this.rz.x)*.05,this.rx.x*1.1).multiplyScalar(sc).applyQuaternion(quat);
    if(!this.open) root.compose(pos.clone().add(off),quat.clone().multiply(e),V(sc,sc,sc));
    this.glow=mix(this.warm,this.glow??this.warm,Math.exp(-dt*1.6)); this.u.uWarm.value=this.glow; this.u.uCrack.value=this.crack; this.u.uIn.value=this.open?Math.max(0,1.2-this.t):0;
    if(this.open){ let alive=false; const ul=up.clone().transformDirection(root.clone().invert()); this.fr.forEach((f,i)=>{ if(!f.on) return; f.v.addScaledVector(ul,-22*dt); f.p.addScaledVector(f.v,dt); f.q.premultiply(new THREE.Quaternion().setFromAxisAngle(f.w.clone().normalize(),f.w.length()*dt)); f.life-=dt; const k=clamp(f.life*2); if(k>0) alive=true; this.u.uF.value[i].compose(this.cen[i].clone().add(f.p),f.q,V(k,k,k)).multiply(new THREE.Matrix4().makeTranslation(-this.cen[i].x,-this.cen[i].y,-this.cen[i].z)); }); if(!alive&&!this.hat) this.mesh.visible=false; }
    else for(const m of this.u.uF.value) m.identity();
  }
  hatch(){ this.open=true; this.t=0; this.hat=true; this.fr.forEach((f,i)=>{ f.on=true; f.life=i?rand(1.0,1.7):99; const c=this.cen[i]; f.v.set(c.x*rand(5,9),rand(3,10),c.z*rand(5,9)); f.w.set(rand(-9,9),rand(-9,9),rand(-9,9)); if(i===0) f.on=false; }); }
  // el casquete se queda de sombrero hasta que lo sacude
  wear(m){ if(this.hat) this.u.uF.value[0].copy(this.u.uRoot.value).invert().multiply(m).multiply(new THREE.Matrix4().makeTranslation(0,-2.62,0)); }
  shake(){ if(!this.hat) return; this.hat=false; const f=this.fr[0], q=new THREE.Quaternion(), s=V(), p=V(); this.u.uF.value[0].decompose(p,q,s); f.q.copy(q); f.p.copy(this.cen[0].clone().applyQuaternion(q).multiply(s).add(p).sub(this.cen[0])); f.v.set(rand(-6,6),7,4); f.w.set(5,2,7); f.on=true; f.life=1.3; this.mesh.visible=true; }
}
