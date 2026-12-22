// Fuego, chispas y humo: partículas simuladas aquí y pintadas como láminas con ruido.
import * as THREE from './vendor/three/three.module.min.js';
import { U, COMMON } from './materials.js';
import { clamp, mix, rand, smooth, noise } from './util.js';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z), N=420, FLAME=0, SPARK=1, SMOKE=2, EMBER=3;
const NOISE=`float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);} float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);} float fb(vec2 p){return n2(p)*.55+n2(p*2.1+3.1)*.3+n2(p*4.3+7.7)*.15;}
vec3 hot(float t){ return vec3(1.,.11,.008)*smoothstep(0.,.4,t)*1.1+vec3(1.,.40,.035)*smoothstep(.3,.75,t)*1.1+vec3(1.,.78,.36)*smoothstep(.78,1.05,t)*1.5; }`;

export class Fire {
  constructor(){
    this.P=Array.from({length:N},()=>({life:0,p:V(),v:V(),s:1,t:0,max:1,seed:0})); this.i=0; this.group=new THREE.Group(); this.heat=0; this.breathT=0; this.limit=N; this.flash=0;
    const g=this.g=new THREE.InstancedBufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3)); g.setIndex([0,1,2,0,2,3]);
    this.a=[3,3,4].map((n,i)=>{ const a=new THREE.InstancedBufferAttribute(new Float32Array(N*n),n); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(['ip','iv','ia'][i],a); return a; });
    const blend={transparent:true,depthWrite:false,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor,blendSrcAlpha:THREE.OneFactor,blendDstAlpha:THREE.OneMinusSrcAlphaFactor};
    const m=new THREE.ShaderMaterial({uniforms:U,...blend,
      vertexShader:`attribute vec3 ip,iv; attribute vec4 ia; varying vec2 vU; varying vec4 vA; varying float vZ,vS; void main(){ vU=position.xy; vA=ia; vec2 d=iv.xy; float sp=length(d); d=sp>.01?d/sp:vec2(0.,1.); float st=ia.z<.5?1.+min(sp*.05,1.0):ia.z<1.5?1.+min(sp*.20,7.):1.; vS=st; vec2 q=position.xy*ia.x; vec2 o=vec2(d.y,-d.x)*q.x+d*q.y*st; vec3 p=ip+vec3(o,0.); vZ=-ip.z; gl_Position=projectionMatrix*vec4(p,1.); }`,
      fragmentShader:COMMON+NOISE+`varying vec2 vU; varying vec4 vA; varying float vZ,vS; void main(){ float r=length(vU); if(r>1.) discard; float t=vA.y, occ=handOcc(vZ-.3), k=1.-occ; vec4 c;
        if(vA.z<.5){ float n=fb(vU*vec2(1.7,1.2)+vec2(vA.w*31.,-uTime*3.4+vA.w*9.)); float f=(1.-r*r)*(1.15-t*.55)-(1.-n)*mix(.55,1.25,t); f=smoothstep(.0,.62,f); float heat=f*mix(1.05,.42,smoothstep(0.,.8,t)); c=vec4(hot(heat)*f*.40*(1.-smoothstep(.75,1.,t)),f*.30*(1.-t)); }
        else if(vA.z<1.5){ float f=pow(1.-r,1.6); c=vec4(mix(vec3(3.2,2.3,1.1),vec3(2.6,.55,.06),t)*f*1.7*(1.-t*t),0.); }
        else if(vA.z<2.5){ float n=fb(vU*1.5+vec2(vA.w*17.,t*1.5+vA.w*5.)); float f=smoothstep(.25,.9,(1.-r)*1.5*n*1.5)*smoothstep(0.,.12,t)*pow(1.-t,1.5)*.42; vec3 a=(uAmb[2]+uAmb[4]+uKeyCol*.7)*.33; float d=distance(vec3(0.),vec3(0.)); c=vec4((a*vec3(.62,.60,.62)+uFireCol*uFire.w*.05)*f,f); }
        else { float f=pow(1.-r,2.2); c=vec4(vec3(2.4,.62,.08)*f*(.55+.45*sin(uTime*17.+vA.w*40.))*sin(3.14*min(1.,t*1.02)),0.); }
        gl_FragColor=c*k; }`});
    this.mesh=new THREE.Mesh(g,m); this.mesh.frustumCulled=false; this.mesh.renderOrder=5; this.group.add(this.mesh);
    // Halo de luz en el aire y bola
    const quad=new THREE.PlaneGeometry(2,2), vs=`uniform vec4 uC; varying vec2 vU; varying float vZ; void main(){ vU=position.xy; vZ=-uC.z; gl_Position=projectionMatrix*vec4(uC.xyz+vec3(position.xy*uC.w,0.),1.); }`;
    this.hu={uC:{value:new THREE.Vector4(0,0,-30,6)},uK:{value:0}}; this.halo=new THREE.Mesh(quad,new THREE.ShaderMaterial({uniforms:{...U,...this.hu},...blend,depthTest:false,vertexShader:vs,fragmentShader:`precision highp float; uniform float uK; varying vec2 vU; void main(){ float r=length(vU); float f=pow(max(0.,1.-r),2.6)*.6+pow(max(0.,1.-r*2.2),2.)*.5; gl_FragColor=vec4(vec3(1.,.36,.08)*f*uK,0.); }`})); this.halo.renderOrder=4; this.halo.frustumCulled=false; this.group.add(this.halo);
    this.bu={uC:{value:new THREE.Vector4(0,0,-30,1)},uK:{value:0},uV:{value:new THREE.Vector2()}}; this.ballM=new THREE.Mesh(quad,new THREE.ShaderMaterial({uniforms:{...U,...this.bu},...blend,vertexShader:vs,
      fragmentShader:COMMON+NOISE+`uniform float uK; uniform vec2 uV; varying vec2 vU; varying float vZ; void main(){ vec2 u=vU*1.7; float r=length(u); vec2 q=u+uV*r*.35; float n=fb(q*2.3/(.55+r)+vec2(uTime*.7,-uTime*2.1)), m=fb(q*4.1+vec2(-uTime*1.3,uTime*.8)); float core=smoothstep(1.,.15,r+(m-.5)*.45), sh=smoothstep(1.55,.55,r+(1.-n)*.95); float h=core*mix(.62,1.05,smoothstep(.35,.75,m))+sh*.42*n*1.5; vec3 c=hot(clamp(h,0.,1.1))*(.55+.35*core)*uK; gl_FragColor=vec4(c,core*.55*uK)*(1.-handOcc(vZ-1.)); }`})); this.ballM.renderOrder=6; this.ballM.frustumCulled=false; this.group.add(this.ballM);
    this.ball=null; this.light=V(0,0,-30); this.lw=0; this.events=[];
  }
  add(t,p,v,s,max){ const q=this.P[this.i=(this.i+1)%this.limit]; q.t=t; q.p.copy(p); q.v.copy(v); q.s=s; q.max=max; q.life=1e-4; q.seed=Math.random(); return q; }
  // soplo continuo desde la boca (power 0..1)
  breathe(p,d,power,dt,scale=1){ this.breathT+=dt*mix(50,150,power)*(this.limit/N); const n=Math.floor(this.breathT); this.breathT-=n; for(let i=0;i<n;i++){ const v=d.clone().multiplyScalar(mix(9,23,power)*rand(.75,1.15)*scale); v.x+=rand(-1,1)*2.2*scale; v.y+=rand(-1,1)*2.2*scale; v.z+=rand(-1,1)*1.6*scale; this.add(FLAME,p.clone().addScaledVector(d,rand(.1,.5)*scale),v,rand(.32,.62)*mix(.6,1.25,power)*scale,rand(.26,.52)*mix(.7,1.2,power)); } if(Math.random()<power*dt*22) this.spark(p,d,1,18); this.heat=Math.max(this.heat,power); this.src=p.clone().addScaledVector(d,2.2*scale); }
  spark(p,d,n=8,sp=14,sc=1){ for(let i=0;i<n;i++) this.add(SPARK,p,d.clone().multiplyScalar(sp*rand(.35,1.1)).add(V(rand(-1,1),rand(-.6,1),rand(-1,1)).multiplyScalar(sp*.38)),rand(.045,.10)*sc,rand(.35,.95)); this.flash=Math.max(this.flash,Math.min(.9,n*.05)); this.src=this.src&&this.heat>.1?this.src:p.clone(); }
  smoke(p,d,n=3,s=.5,sp=2){ for(let i=0;i<n;i++) this.add(SMOKE,p.clone().add(V(rand(-.15,.15),rand(-.1,.2),rand(-.15,.15))),d.clone().multiplyScalar(sp*rand(.4,1.1)).add(V(rand(-.5,.5),rand(0,.6),rand(-.4,.4))),s*rand(.6,1.2),rand(1.1,2.5)); }
  ember(p,n=1,r=1){ for(let i=0;i<n;i++) this.add(EMBER,p.clone().add(V(rand(-r,r),rand(-r,r)*.4,rand(-r,r))),V(rand(-.6,.6),rand(.6,1.8),rand(-.6,.6)),rand(.06,.12),rand(1.2,2.8)); }
  clear(){ for(const q of this.P) if(q.life>0&&q.t===FLAME){ if(Math.random()<.35){ q.t=SMOKE; q.max=rand(.9,1.8); q.life=1e-4; q.v.multiplyScalar(.3); } else q.max=Math.min(q.max,q.life+.1); } }
  throwBall(v){ const b=this.ball; if(!b) return; b.free=true; b.v.copy(v); b.age=0; }
  burstBall(k=1){ const b=this.ball; if(!b) return; for(let i=0;i<26*k;i++){ const d=V(rand(-1,1),rand(-.7,1),rand(-1,1)).normalize(); this.add(FLAME,b.p,d.clone().multiplyScalar(rand(4,15)),rand(.4,.9)*(.5+b.r*.6),rand(.25,.6)); } this.spark(b.p,V(0,.5,0),24,20,1.2); this.smoke(b.p,V(0,1,0),4,.9,2); this.flash=1.5; this.src=b.p.clone(); this.ball=null; }
  update(dt,up){
    let c=0,sum=0; const A=this.a[0].array,B=this.a[1].array,C=this.a[2].array, lp=V();
    const b=this.ball; if(b){ b.age+=dt; b.k=mix(b.k,1,1-Math.exp(-dt*6)); if(b.free){ b.v.addScaledVector(up,-9*dt); b.v.multiplyScalar(Math.exp(-dt*.35)); b.p.addScaledVector(b.v,dt); if(Math.random()<dt*70) this.add(FLAME,b.p.clone().add(V(rand(-.3,.3),rand(-.3,.3),rand(-.3,.3))),b.v.clone().multiplyScalar(.15),b.r*rand(.4,.8),rand(.2,.42)); if(Math.random()<dt*20) this.spark(b.p,V(0,1,0),1,6); if(b.age>b.ttl){ this.events.push({k:'pop',p:b.p.clone()}); this.burstBall(); } } else if(Math.random()<dt*24) this.add(FLAME,b.p.clone(),up.clone().multiplyScalar(rand(2,5)),b.r*rand(.35,.7),rand(.2,.4)); }
    for(const q of this.P){ if(q.life<=0) continue; q.life+=dt; const t=q.life/q.max; if(t>=1){ q.life=0; continue; }
      if(q.t===FLAME){ q.v.addScaledVector(up,dt*17); q.v.multiplyScalar(Math.exp(-dt*3.4)); const w=(1-t)*q.s; lp.addScaledVector(q.p,w); sum+=w; }
      else if(q.t===SPARK){ q.v.addScaledVector(up,-dt*26); q.v.multiplyScalar(Math.exp(-dt*1.1)); }
      else if(q.t===SMOKE){ q.v.addScaledVector(up,dt*2.2); q.v.multiplyScalar(Math.exp(-dt*1.5)); q.v.x+=noise(q.life*1.3,q.seed*9)*dt*3; }
      else { q.v.x+=noise(q.life*1.1,q.seed*9)*dt*5; q.v.z+=noise(q.life*1.1,q.seed*7)*dt*5; q.v.multiplyScalar(Math.exp(-dt*.6)); }
      q.p.addScaledVector(q.v,dt); const s=q.t===FLAME?q.s*(.45+1.5*Math.sqrt(t)):q.t===SMOKE?q.s*(.6+2.6*t):q.s; q.p.toArray(A,c*3); q.v.toArray(B,c*3); C[c*4]=s; C[c*4+1]=t; C[c*4+2]=q.t; C[c*4+3]=q.seed; c++; }
    this.g.instanceCount=c; this.mesh.visible=c>0; for(const a of this.a){ a.needsUpdate=true; a.clearUpdateRanges(); a.addUpdateRange(0,Math.max(1,c)*a.itemSize); }
    // una sola luz que resume todo el fuego
    this.heat*=Math.exp(-dt*5); this.flash*=Math.exp(-dt*7); const T=U.uTime.value, fl=1+.16*noise(T*13,4)+.09*noise(T*29,5);
    let w=Math.min(3.4,sum*.34)+this.flash*2.2, p=sum>.2?lp.divideScalar(sum):(this.src||this.light); if(b){ const bw=b.r*b.k*2.4; p=p.clone().multiplyScalar(w).addScaledVector(b.p,bw).divideScalar(w+bw+1e-4); w+=bw; }
    this.lw+=(w-this.lw)*(1-Math.exp(-dt*16)); if(w>.02) this.light.lerp(p,this.lw<.08?1:1-Math.exp(-dt*14)); U.uFire.value.set(this.light.x,this.light.y,this.light.z,this.lw*fl);
    this.hu.uC.value.set(this.light.x,this.light.y,this.light.z,6+this.lw*2.2); this.hu.uK.value=this.lw*.055*fl; this.halo.visible=this.lw>.02;
    this.ballM.visible=!!b; if(b){ this.bu.uC.value.set(b.p.x,b.p.y,b.p.z,b.r*1.7*(1+.05*noise(T*9,8))); this.bu.uK.value=b.k; const v=b.v; this.bu.uV.value.set(clamp(v.x*.03,-1,1),clamp(v.y*.03,-1,1)); }
  }
}
