// La cabeza de Brasa. Cuatro estados internos (confianza, energía, miedo y
// curiosidad) puntúan lo que le apetece hacer; tus manos y tu voz lo cambian.
import * as THREE from './vendor/three/three.module.min.js';
import { clamp, mix, smooth, damp, rand, pick, wrap, noise } from './util.js';
import { U } from './materials.js';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z), Q=()=>new THREE.Quaternion(), KEY='brasa', SIZE=1.14;   // con esto mide unos 4 cm: una nuez
const REST={sit:0,lie:0,curl:0,cling:0,crouch:0,rear:0,fly:0,wing:0,mouth:0,lidU:.8,lidL:.85,brow:0,ears:.4,earTwist:0,pupil:.6,glow:.15,throat:0,roll:0,neck:0,wag:0,tailUp:.25,tailCurl:0,lean:0,shiver:0,breath:1,pawUp:0,scratch:0,stretch:0,puff:0,bodyYaw:0};

export class Mind {
  constructor(d,egg,fire,snd,say){
    Object.assign(this,{d,egg,fire,snd,say}); let m={}; try{ m=JSON.parse(localStorage.getItem(KEY))||{}; }catch(e){}
    this.mem={born:false,trust:.12,energy:.8,visits:0,last:0,seen:{},fire:0,...m}; this.fear=0; this.curio=.6; this.energy=clamp(Math.max(this.mem.energy,.6)); this.away=m.last?(Date.now()-m.last)/36e5:0; this.mem.visits++;
    this.mode=this.mem.born?'air':'egg'; this.why='arrive'; this.hi=0; this.x=0; this.z=0; this.yaw=0; this.ty=0; this.climb=0; this.goal=null; this.act=null; this.actT=0; this.modeT=0; this.t=0; this.idle=0; this.relax=0; this.sleeping=false;
    this.pos=V(14,4,-34); this.vel=V(); this.offP=V(); this.offQ=Q(); this.gaze=V(0,0,0); this.gazeT=0; this.gz={k:'cam'}; this.F=new THREE.Matrix4(); this.pet=0; this.petV=0; this.zone=null; this.touchP=null; this.cand=new Map(); this.sc=1; this.grow=1; this.calm=0; this.pose=0; this.lastFlap=0; this.hintT=6; this.hinted={}; this.cool={}; this.noHand=0; this.seenHand=false; this.eggP=V(0,-2,-30); this.eggQ=Q(); this.hatchW=0; this.nearT=9; this.saveT=0; this.held=null; this.log=''; this.grumpy=0; this.pinchT=0; this.lastFire=0;
    d.group.visible=this.mem.born; egg.mesh.visible=!this.mem.born; d.onStep=e=>{ if(this.mode==='perch'&&this.t>.5) snd.step(clamp(e*1.5,.3,1)); };
  }
  get trust(){ return this.mem.trust; } set trust(v){ this.mem.trust=clamp(v); }
  get stage(){ return this.trust<.30?0:this.trust<.52?1:2; }
  save(){ try{ this.mem.last=Date.now(); this.mem.energy=this.energy; localStorage.setItem(KEY,JSON.stringify(this.mem)); }catch(e){} }
  see(k){ if(!this.mem.seen[k]){ this.mem.seen[k]=1; this.save(); } }
  ready(k,s){ if((this.cool[k]||0)>this.t) return false; this.cool[k]=this.t+s; return true; }

  // ---------- Acciones ----------
  do(n,data={}){ if(this.act&&this.act.end) this.act.end(); this.act={n,t:0,...data,dur:data.dur||ACTS[n].dur||2}; this.log=n; const s=ACTS[n].start; s&&s(this,this.act); }
  is(...n){ return this.act&&n.includes(this.act.n); }
  choose(w){
    if(this.sleeping) return; const o=[], calm=1-this.fear, r=this.relax, add=(n,s,data)=>{ if(s>0&&(this.cool['a'+n]||0)<this.t) o.push([n,s*rand(.55,1.45),data]); }, H=w.hands[this.hi], C=this.curio*calm, E=this.energy;
    if(this.fear>.45){ add('spooked',2); }
    else if(this.climb>.5){ add('look',1.2); add('beg',.3*C); add('sneeze',.15); add('sit',.6); if(H.together<.4||this.modeT>14) add('descend',2); }
    else { add('look',1.1); add('sit',.7+r); add('wander',(1.15*C+.3)*(1-r)*(this.x*this.x+this.z*this.z>1.5?1.2:.9)); add('scratch',.32*(1-r*.5)); add('stretch',.12+.5*r+(1-E)*.3); add('tail',.30*E*calm*(1-r)*(.4+this.trust)); add('peek',.42*C*(1-r)); add('wobble',.20*(1-r)); add('beg',.45*this.trust*C*(1-r*.6)); add('sneeze',.22*(1-r)*(this.stage<2?1:.5)); add('practice',.30*this.trust*E*(1-r)); add('tips',.55*C*(1-r)*(this.mem.seen.ball?.4:1)); add('knead',.4*this.trust*r);
      if(H&&H.together>.7&&H.still>.5) add('climb',2.6*C*(.5+this.trust));
      if(r>.62) add('settle',2.4*r+(1-E)); }
    if(!o.length) return; o.sort((a,b)=>b[1]-a[1]); const [n,,data]=o[0]; this.cool['a'+n]=this.t+({look:0,sit:2,wander:1.5}[n]??rand(9,22)); this.do(n,data);
  }
  look(k,p,s=1.2){ this.gz={k,p}; this.gazeT=s; }
  gazeAt(w,dt){
    let g=this.gz; this.gazeT-=dt; const b=this.fire.ball; let t=V(0,1.5,0);
    if(this.pose>0) t.set(0,.4,0); else if(b) t.copy(b.p); else if(this.touchP&&!this.sleeping&&this.zone!=='chin') t.copy(this.touchP); else if(g.k==='p') t.copy(g.p); else if(g.k==='fn') t.copy(g.p()); else if(g.k==='cam') t.set(0,1,0);
    if(this.gazeT<0&&!this.act?.hold){ const H=w.hands[this.hi], O=w.hands[1-this.hi], r=Math.random(); this.gazeT=rand(.7,3.2)*(1+this.relax);
      if(O.on&&O.alpha>.5&&r<.45) this.look('fn',()=>O.c,this.gazeT); else if(r<.30+.28*this.trust) this.look('cam',null,this.gazeT*1.3); else if(H.on&&r<.66){ const k=pick([4,8,12,16,20]); this.look('fn',()=>H.J[k],this.gazeT); } else { const a=rand(-1.3,1.3); this.look('p',this.d.toWorld(V(Math.sin(a)*9,rand(.4,4.5),Math.cos(a)*9)),this.gazeT); } }
    this.gaze.lerp(t,1-Math.exp(-dt*22)); this.d.look.copy(this.gaze);
  }

  // ---------- Bucle ----------
  update(dt,w){
    this.t+=dt; this.modeT+=dt; this.w=w; const {d,fire,snd}=this, W=d.want; Object.assign(W,REST); this.pose=Math.max(0,this.pose-dt); this.saveT+=dt; if(this.saveT>8){ this.saveT=0; this.save(); }
    if(w.hands.some(h=>h.on)){ this.noHand=0; this.seenHand=true; } else this.noHand+=dt;
    if(!this.intro) this.gestures(dt,w);
    if(this.mode==='egg'){ this.eggUpdate(dt,w); return; }
    if(this.intro&&this.mode!=='perch'){ if(!w.hands[0].on) return; this.hi=0; this.to('perch'); this.swap=false; this.sleeping=true; w.hands[0].pickSide(w.up); w.hands[0].floor(this.F,0); this.yaw=this.ty=this.yawCam(this.F); for(const k of ['lie','curl']) this.d.s[k].x=1; }
    if(this.intro) this.energy=Math.min(this.energy,.9);
    // emociones
    const H=w.hands[this.hi], held=this.mode==='perch', ear=w.ear;
    this.fear=Math.max(0,this.fear-dt*(.10+.16*this.trust)*(this.touchP?1.6:1)); this.curio=clamp(this.curio+dt*(.012+.03*noise(this.t*.1,31))); this.energy=clamp(this.energy+dt*(this.sleeping?.022:-.0022-(this.mode==='air'?.004:0)));
    const cap=held&&H.on?H.still:0; this.relax=damp(this.relax,held&&!this.climb?smooth(9+10*this.energy,20+16*this.energy,cap)*(1-this.fear):0,cap>1?.5:3,dt); if(held&&cap>2&&this.fear<.2) this.trust+=dt*.0028;
    if(ear&&ear.on){ if(ear.loud>.3){ this.scare(ear.loud*.75,'voz'); this.see('voice'); } else if(ear.soft>.3&&!this.sleeping){ this.curio=clamp(this.curio+dt*.25); W.earTwist=noise(this.t*2,3); this.hear=1.2; if(this.gz.k!=='cam'&&Math.random()<dt*1.2) this.look('cam',null,2.5); this.trust+=dt*.002; } } this.hear=Math.max(0,(this.hear||0)-dt);
    const f=this.fear, drowsy=smooth(.5,1,this.relax)*.4+smooth(.3,.05,this.energy)*.3, dark=1-clamp((U.uAmb.value[2].x+U.uAmb.value[4].x)*1.4);
    W.ears=.38+.42*this.curio*(1-f)-1.1*f+(this.hear?.35:0)-drowsy*.4; W.lidU=.82+.26*f-drowsy; W.lidL=.86-drowsy*.3; W.brow=f*.55-.1*(1-f); W.pupil=.46+.22*this.trust+.18*dark-.42*f+(this.touchP?.12:0); W.glow=.10+.22*this.trust+.12*(1-this.relax); W.breath=1+1.6*f-.5*this.relax; W.crouch=f*.55; W.tailCurl=f*.8; W.tailUp=.2+.4*this.curio-.5*f; W.shiver=smooth(.55,.9,f); W.wag=.10*this.trust; W.wing=.10+.05*noise(this.t*.5,40);
    this.touching(dt,w);
    if(held) this.perch(dt,w); else if(this.mode==='edge') this.edge(dt,w); else if(this.mode==='hop') this.hop(dt,w); else this.air(dt,w);
    if(this.pose>0){ W.ears=.95; W.lidU=.95; W.lidL=.95; W.pupil=.85; W.roll=.16; W.wag=.6; W.mouth=.22; W.lie=Math.min(W.lie,.3); W.curl=0; }
    this.gazeAt(w,dt); const F=this.mode==='perch'||this.mode==='edge'?this.F:null; d.update(dt,F,held?H.acc:null);
    if(this.egg.hat) this.egg.wear(new THREE.Matrix4().compose(d.pos,d.quat,V(1,1,1).multiplyScalar(d.scale)).multiply(new THREE.Matrix4().compose(d.local(4,0,3.0,1.0),d.q[4].clone().multiply(Q().setFromEuler(new THREE.Euler(-.12,.4,.16))),V(.92,.92,.92))));
    if(this.egg.open) this.egg.update(dt,this.eggP,this.eggQ,this.sc,V(),w.up);
    // sonidos continuos
    const pur=clamp(this.pet*1.2)*(this.zone||this.pet>.2?1:0)+(this.sleeping?.12:0); snd.purr(pur*(held?1:0),d.inhale||0); if(d.flapSin<-.6&&this.lastFlap>=-.6&&(d.sv.fly>.4||d.sv.wing>.7)) snd.flap(clamp(d.sv.fly*.7+.2)); this.lastFlap=d.flapSin;
    // suelo para la luz de contacto
    const up=V(0,1,0).applyQuaternion(d.quat), fl=held||this.mode==='edge'?0:60; U.uFloor.value.set(up.x,up.y,up.z,-up.dot(d.pos)+fl);
  }
  // Coloca el cuerpo; los saltos de un sitio a otro se funden en vez de cortarse
  place(p,q,dt){ if(this.swap){ this.offP.copy(this.d.pos).sub(p); this.offQ.copy(q).invert().premultiply(this.d.quat); this.swap=false; } const k=Math.exp(-dt*9); this.offP.multiplyScalar(k); this.offQ.slerp(Q(),1-k); this.d.setRoot(p.clone().add(this.offP),this.offQ.clone().multiply(q),this.sc*this.grow*SIZE); }
  to(mode,why=''){ this.mode=mode; this.why=why; this.modeT=0; this.swap=true; this.act=null; this.d.plant(); this.sleeping=false; if(mode==='air') this.vel.set(0,0,0); }
  root(F,x,z,yaw,lean=.3){ const p=V(x,0,z).applyMatrix4(F), n=V().setFromMatrixColumn(F,1).normalize(), up=this.standUp(n,p,lean), f=V(Math.sin(yaw),0,Math.cos(yaw)).transformDirection(F); f.addScaledVector(up,-f.dot(up)).normalize(); return [p,Q().setFromRotationMatrix(new THREE.Matrix4().makeBasis(up.clone().cross(f),up,f)),n]; }
  // De pie sobre la palma, pero nunca visto a plomo: si la palma mira a la cámara, se incorpora
  standUp(n,p,lean){ const up=n.clone().add(V(0,.62,.35).addScaledVector(this.w.up,.6).multiplyScalar(lean)).normalize(), c=p.clone().negate().normalize(), a=Math.acos(clamp(up.dot(c),-1,1)), egg=this.mode==='egg', need=clamp((egg?1.3:.98)-a,0,egg?1.25:.86); this.rise=damp(this.rise||0,need,5,.016); if(need>.01){ const s=V(0,1,0).addScaledVector(this.w.up,.6).addScaledVector(up,-V(0,1,0).addScaledVector(this.w.up,.6).dot(up)); if(s.lengthSq()>1e-4) up.multiplyScalar(Math.cos(need)).addScaledVector(s.normalize(),Math.sin(need)); } return up.normalize(); }
  yawTo(F,p){ const v=p.clone().applyMatrix4(F.clone().invert()); return Math.atan2(v.x-this.x,v.z-this.z); }
  yawCam(F){ const v=V(0,-.55,.85).transformDirection(F.clone().invert()); v.x-=this.x*.05; return Math.atan2(v.x,v.z+.15); }

  perch(dt,w){
    const H=w.hands[this.hi], W=this.d.want;
    if(!H.on||H.alpha<.05){ this.fearless=1; this.climb=0; this.to('air','lost'); this.pos.copy(this.d.pos); this.vel.set(0,6,0); this.snd.say('ask',.8); return; }
    const oside=H.side; H.pickSide(w.up); if(oside&&oside!==H.side){ this.swap=true; this.d.plant(); this.d.kick(V(rand(-1,1),2.5,rand(-1,1))); this.climb=0; if(this.fear<.5) this.do('wobble'); this.snd.say('squeak',.7); }
    this.sc=damp(this.sc,clamp(H.scale,.72,1.3),3,dt); const stim=smooth(this.trust*26+34,this.trust*60+105,H.jerk), n=V().copy(H.n).multiplyScalar(H.side), side=smooth(.38,.75,Math.abs(H.across.dot(w.up))), tilt=w.gravity||w.pointer?Math.max(1-smooth(.35,.8,n.dot(w.up)),side):Math.max((1-smooth(-.1,.45,n.dot(w.up)))*.8,side*.6), age=this.modeT>.8;
    if(age&&stim>.05) this.scare(stim*(1.05-.4*this.trust),'mano');
    if(this.mode!=='perch') return;
    // se agarra: por inclinación o por sacudida
    const grip=Math.max(tilt*.9,smooth(18,60,H.jerk),this.fear>.6?.6:0); this.tipT=tilt>.5?(this.tipT||0)+dt:0; if(this.sleeping&&!this.intro&&(grip>.3&&H.jerk>22||this.tipT>.45)) this.wake('susto');
    if(H.fist>.55&&this.modeT>1&&this.climb===0){ W.crouch=Math.max(W.crouch,.2); }
    // elección
    if(!this.act&&!this.sleeping){ this.actT-=dt; if(this.actT<0){ this.choose(w); this.actT=rand(.25,1.6)*(1+this.relax*2); } }
    if(this.climb>0&&H.together<.2&&!this.is('descend','hopReady')){ this.snd.say('squeak',.6); this.do('descend',{fast:1}); }
    const A=this.act; if(A){ A.t+=dt; ACTS[A.n].run(this,A,clamp(A.t/A.dur),W,dt,w); if(this.act===A&&A.t>=A.dur){ this.act=null; A.end&&A.end(); if(A.next) this.do(A.next,A.nd||{}); } }
    if(this.mode!=='perch') return;
    if(this.sleeping) this.sleep(dt,W,H);
    if(this.climb>0){ H.path(this.climb,this.F,w.up); const k=1-clamp(this.climb*5); this.x*=k<1?Math.exp(-dt*6):1; this.z*=k<1?Math.exp(-dt*6):1; } else H.floor(this.F,dt);
    // camina hacia su meta
    if(this.goal&&!this.climb){ const dx=this.goal[0]-this.x, dz=this.goal[1]-this.z, l=Math.hypot(dx,dz), sp=(this.goal[2]||2.0)*this.sc; if(l<.18) this.goal=null; else { this.ty=Math.atan2(dx,dz); const al=Math.max(0,Math.cos(wrap(this.ty-this.yaw))); const s=Math.min(l,sp*al*dt); this.x+=dx/l*s; this.z+=dz/l*s; W.neck=.25; } }
    else if((!A||!A.turn)&&!this.sleeping){ const yc=this.climb>0&&this.climb<.97?(this.climbD<0?0:Math.PI):this.yawCam(this.F)+(A&&A.off||0); if(Math.abs(wrap(yc-this.ty))>.5||this.climb>0) this.ty=yc; }
    const lim=2.5*this.sc; const r=Math.hypot(this.x,this.z); if(r>lim){ this.x*=lim/r; this.z*=lim/r; }
    const dy=wrap(this.ty-this.yaw); this.yaw=wrap(this.yaw+clamp(dy*4.2,-3.4,3.4)*dt); W.bodyYaw=0; if(Math.abs(dy)>.4) W.lean=clamp(dy,-1,1)*.3;
    W.cling=Math.max(W.cling,grip*(1-W.lie*.6)); W.sit=Math.max(W.sit,(this.rise||0)*.8*(1-W.lie)); if(grip>.4){ W.lidU=Math.max(W.lidU,.95); W.wing=Math.max(W.wing,.35*grip); }
    const [p,q]=this.root(this.F,this.x,this.z,this.yaw,.30*(1-W.lie)*(1-this.climb*.5)); this.place(p,q,dt); this.pos.copy(this.d.pos);
    // otra mano cerca y abierta: ¿salto?
    const O=w.hands[1-this.hi]; if(O.on&&O.alpha>.9&&O.open>.62&&O.pinch<.2&&O.still>.55&&O.age>.8&&!this.sleeping&&this.fear<.4&&!this.touchP&&!this.is('hopReady','flare','puff','sneeze','born','feed')){ const D=O.c.distanceTo(H.c), sd=V().copy(O.n).multiplyScalar(O.side||1); this.hopT=(this.hopT||0)+dt*(D<20?1:D<28?.4:0)*(.35+this.curio*.5+this.trust*.5); O.pickSide(w.up); if(this.hopT>.6&&this.gz.k!=='fn') this.look('fn',()=>O.c,1.5); if(this.hopT>2.0){ this.hopT=-3; this.do('hopReady',{to:1-this.hi}); } } else this.hopT=Math.min(0,(this.hopT||0)+dt*.5);
    this.hints(dt,w,H);
  }
  sleep(dt,W,H){ this.curlS=this.curlS||1; this.ty=wrap(this.yawCam(this.F)-this.curlS*1.45); W.lie=1; W.curl=this.curlS; W.lidU=0; W.lidL=.25; W.breath=.38; W.ears=.08+(this.hear?.4:0); W.glow=.24; W.sit=0; W.wing=0; W.tailUp=0; W.wag=0; W.crouch=0; this.see('sleep'); const inh=this.d.br%1; if(inh<.02&&this.ready('snore',2)) this.snd.snore(.8); if(Math.random()<dt*.10&&this.d.inhale<.3) this.fire.smoke(this.d.mouth(),this.w.up,1,.18,.8); if(Math.random()<dt*.05) this.dream=1; this.dream=Math.max(0,(this.dream||0)-dt*.7); if(this.dream){ W.earTwist=Math.sin(this.t*20)*this.dream; W.wag=.2*this.dream; }
    if(this.energy>.97&&Math.random()<dt*.04) this.wake('solo'); }
  wake(why){ if(!this.sleeping) return; this.sleeping=false; this.relax=0; if(why==='solo') this.do('stretch'); else if(why==='susto') this.snd.say('squeak',.7); }
  scare(a,why){
    if(this.intro) return;
    if(this.sleeping&&a>.18){ this.wake('susto'); a+=.2; } this.fear=clamp(Math.max(this.fear,Math.min(1,a+.12*this.fear))); if(a>.12){ this.d.doBlink(); this.curio=Math.max(.2,this.curio-a*.3); }
    if(a>.60&&this.mode==='perch'&&!this.is('born')&&this.ready('flee',3)){ this.trust-=.008; this.flee(); } else if(a>.22&&this.ready('eek',1.3)){ this.snd.say(a>.4?'fear':'squeak',.7); this.d.kick(V(rand(-1.5,1.5),2,rand(-1.5,1.5))); if(this.mode==='perch'&&!this.is('born','spooked','hopReady')) this.do('spooked'); }
  }
  flee(){ const s=this.d.pos.x>0?1:-1, v=this.w.view, z=clamp(-this.d.pos.z*1.06,22,60); this.climb=0; this.to('air','fear'); this.pos.copy(this.d.pos); this.vel.set(s*10,24,2); this.tgt=V(s*v.tan*v.aspect*z*.58,v.tan*z*.60,-z); this.snd.say('fear',1); this.snd.whoosh(.35); this.calm=0; this.need=3.2+5.5*(1-this.trust); this.see('flee'); }

  air(dt,w){
    const W=this.d.want, v=w.view, H=w.hands.map((h,i)=>({h,i})).filter(o=>o.h.on&&o.h.alpha>.8&&o.h.age>.35).sort((a,b)=>b.h.open-a.h.open)[0]; W.fly=1; W.wing=1; W.lidU=.95; W.pupil=Math.min(W.pupil,.62); this.climb=0; this.relax=0;
    const z=H?-H.h.c.z:clamp(-this.pos.z,24,46); let T=V();
    if(this.why==='fear'){ T.copy(this.tgt); if(H){ if(H.h.still>.3&&this.fear<.75) this.calm+=dt; else if(H.h.jerk>35) this.calm=Math.max(0,this.calm-dt*2); const k=smooth(.25,1,this.calm/this.need)*.75; T.lerp(V().copy(H.h.c).addScaledVector(w.up,6),k); this.look('fn',()=>H.h.c,1); } W.ears=.0; }
    else { const h=v.tan*z; T.set(clamp(this.pos.x,-h*v.aspect*.45,h*v.aspect*.45),clamp(this.pos.y,-h*.35,h*.42),-z); if(H) T.copy(H.h.c).addScaledVector(w.up,6.5*H.h.scale); if(this.modeT<1.2) W.ears=.1; }
    T.x+=noise(this.t*.7,51)*1.6; T.y+=noise(this.t*.8,52)*1.2; T.z+=noise(this.t*.5,53)*1.0;
    const a=T.sub(this.pos).multiplyScalar(this.why==='fear'?9:7.5).addScaledVector(this.vel,-4.6); const al=a.length(); if(al>150) a.multiplyScalar(150/al); this.vel.addScaledVector(a,dt); this.pos.addScaledVector(this.vel,dt); this.d.flapRate=clamp(21+this.vel.y*.5+al*.03,17,33);
    const f=V(clamp(this.gaze.x-this.pos.x,-12,12)*.7+this.vel.x*1.1,0,14); const yaw=Math.atan2(f.x,f.z); this.yaw=damp(this.yaw,yaw,4,dt); const up=V(clamp(this.vel.x*.012,-.5,.5),1,.18).normalize(); const fw=V(Math.sin(this.yaw),0,Math.cos(this.yaw)); fw.addScaledVector(up,-fw.dot(up)).normalize(); this.sc=damp(this.sc,H?clamp(H.h.scale,.72,1.3):1,2,dt); this.place(this.pos,Q().setFromRotationMatrix(new THREE.Matrix4().makeBasis(up.clone().cross(fw),up,fw)),dt);
    W.roll=clamp(-this.vel.x*.02,-.4,.4);
    const okT=this.why==='fear'?this.calm>this.need:this.why==='arrive'?this.modeT>1.1:this.modeT>.55; if(H&&okT&&(H.h.still>.3||this.modeT>(this.why==='fear'?this.need+2:2.2)&&H.h.jerk<24)&&H.h.open>.45&&H.h.pinch<.3){ const was=this.why, ar=was==='arrive'; H.h.pickSide(w.up); this.jump(H.i,.62,3.2,()=>{ if(ar) this.do('greet'); else if(was==='fear') this.do('forgive'); else this.do('look'); }); return; }
    if(!H&&this.why!=='fear'&&this.modeT>(this.seenHand?8:4.5)){ this.to('edge'); this.pos.copy(this.d.pos); this.x=this.z=0; this.ex=clamp(this.pos.x*.4,-4,4); }
    if(!H&&this.modeT>2&&this.ready('call',rand(3.5,6))) this.snd.say(pick(['ask','chirp','coo']),.7);
  }
  // Sin mano a la vista: se posa en el borde de la pantalla y espera
  edge(dt,w){ const W=this.d.want, v=w.view, z=30, h=v.tan*z; const p=V(this.ex*.8+(this.ex2||0),-h-.55,-z); this.F.makeBasis(V(1,0,0),V(0,1,0),V(0,0,1)); this.F.setPosition(p); W.sit=.75; W.pawUp=this.modeT%9>7.2?.9:0; W.ears=.6; if(this.modeT>18){ W.lie=.5; W.lidU=.45; } this.yaw=damp(this.yaw,clamp(-this.ex*.05,-.3,.3),4,dt); this.sc=damp(this.sc,1.15,2,dt); const [P,q]=this.root(this.F,0,0,this.yaw,.1); this.place(P,q,dt); this.pos.copy(this.d.pos); if(this.ready('call2',rand(5,9))) this.snd.say(pick(['coo','ask']),.5);
    const i=w.hands.findIndex(o=>o.on&&o.age>.5&&o.open>.45&&o.jerk<40); if(i>=0){ w.hands[i].pickSide(w.up); this.snd.say('happy',.7); this.jump(i,.95,5,()=>this.do(this.mem.met?'look':'greet')); } }
  jump(i,dur,h,then){ this.hj={i,dur,h,then,from:this.d.pos.clone(),q:this.d.quat.clone(),t:0}; this.to('hop'); this.hi=i; this.x=0; this.z=.2; this.d.flapRate=30; this.snd.flap(1); }
  hop(dt,w){ const j=this.hj, H=w.hands[j.i], W=this.d.want; j.t+=dt; const u=clamp(j.t/j.dur); if(!H.on){ this.to('air','lost'); this.pos.copy(this.d.pos); return; } H.pickSide(w.up); H.floor(this.F,dt); const yaw=this.yawCam(this.F); const [p,q]=this.root(this.F,this.x,this.z,yaw), e=u*u*(3-2*u); const P=j.from.clone().lerp(p,e).addScaledVector(w.up,Math.sin(u*Math.PI)*j.h*.9); W.fly=u<.82?1:.2; W.wing=1; W.lidU=1; W.ears=-.1; this.sc=damp(this.sc,clamp(H.scale,.72,1.3),4,dt); this.offP.set(0,0,0); this.swap=false; this.offQ.identity(); this.d.setRoot(P,j.q.clone().slerp(q,e),this.sc*this.grow*SIZE); this.pos.copy(P);
    if(u>=1){ this.to('perch'); this.swap=false; this.yaw=this.ty=yaw; this.d.kick(V(rand(-2,2),-5,rand(1,3))); this.snd.step(2); this.snd.say('grunt',.5); this.fire.smoke(this.d.pos,w.up,1,.25,.6); j.then&&j.then(); } }

  // ---------- Dedos que tocan ----------
  touching(dt,w){
    const d=this.d, dz=-d.pos.z, list=[]; const H=w.hands[this.hi], O=w.hands[1-this.hi]; let near=9;
    if(w.touch.on) list.push(['t',w.touch.dir.clone().multiplyScalar(dz-1),0]);
    if(this.mode==='perch'){ if(O.on&&O.alpha>.5) [8,12,4,16].forEach(k=>list.push(['o'+k,O.J[k].clone(),k])); if(H.on&&H.J[4].distanceTo(H.c)<6.2*H.scale) list.push(['h4',H.J[4].clone(),4]); }
    let best=null; const live=new Set(), hp=d.head(), ch=d.chin(), bk=d.back(), mo=d.mouth();
    for(const [id,p0] of list){ const own=id==='h4', p=own?p0:p0.multiplyScalar(clamp((dz-1)/-p0.z,.5,2)); live.add(id); let c=this.cand.get(id); if(!c){ c={p:p.clone(),v:V()}; this.cand.set(id,c); } c.v.lerp(p.clone().sub(c.p).divideScalar(Math.max(dt,.004)),1-Math.exp(-dt*10)); c.p.copy(p); const D=q=>Math.hypot(p.x-q.x,p.y-q.y)/this.sc, s=[['chin',D(ch)-.15],['nose',D(mo)],['head',D(hp)-.62],['back',D(bk)-.55]].sort((a,b)=>a[1]-b[1])[0]; if(own&&Math.abs(p.z-hp.z)>3) continue; if(!best||s[1]<best.d) best={d:s[1],zone:s[0],p:p.clone(),sp:c.v.length(),id}; }
    for(const k of this.cand.keys()) if(!live.has(k)) this.cand.delete(k);
    // la mano que acaricia se coloca en profundidad justo delante de él
    if(O.on){ const tz=best&&best.id[0]==='o'&&best.d<2.2?(d.pos.z+1.6)-O.J[+best.id.slice(1)].z:0; O.depthShift=damp(O.depthShift,clamp(tz,-14,14),7,dt); } H.depthShift=0;
    const W=d.want; this.zone=null; this.touchP=null; if(!best||this.mode==='hop'||this.mode==='air'&&best.id!=='t'){ this.pet=damp(this.pet,0,2.2,dt); return; }
    if(best.d<5&&!this.sleeping) this.touchP=best.p; near=best.d;
    if(best.sp>70&&best.d<4&&best.d>.2&&this.trust<.75&&this.ready('flinch',2)){ this.scare(.30,'dedo'); return; }
    if(best.d<.62){ this.zone=best.zone; const stroke=smooth(.6,3,best.sp)*(1-smooth(38,70,best.sp)); this.pet=damp(this.pet,stroke>.1?1:.35,stroke>.1?1.6:.8,dt); this.trust+=dt*.019*stroke*(1.15-this.trust); this.fear=Math.max(0,this.fear-dt*.3); this.see('pet'); if(this.is('look','wander','sit','tail','peek','beg','scratch','tips','practice')){ this.act=null; this.goal=null; } if(!this.act) this.actT=1.2;
      const side=d.toLocal(best.p.clone()); W.sit=Math.max(W.sit,.55); W.wag=.45*this.pet; W.ears=mix(W.ears,.12,this.pet);
      if(this.zone==='chin'||this.zone==='nose'){ W.neck=-.35*this.pet; W.lidU=mix(W.lidU,.06,this.pet); W.lidL=.55; W.mouth=.12*this.pet; W.scratch=0; W.roll=.10*Math.sin(this.t*1.3); this.look('p',d.toWorld(V(0,9,6)),.3); this.gz={k:'p',p:d.toWorld(V(side.x*.5,8,6))}; if(this.pet>.85&&noise(this.t*.6,77)>.15) W.pawUp=.7; this.see('chin'); }
      else { W.lean=clamp(side.x,-1,1)*.55*this.pet; W.roll=clamp(-side.x,-1,1)*.30*this.pet; W.lidU=mix(W.lidU,.22,this.pet); W.lidL=.6; W.lie=this.pet>.8&&this.zone==='back'?.55:0; }
      if(this.pet>.6&&this.ready('coo',rand(2.5,6))) this.snd.say('coo',.8);
      if(this.pet>.9&&this.stage>=2&&Math.random()<dt*.12) this.fire.smoke(d.mouth(),w.up,2,.2,1);
      if(this.stage>this.mem.fire){ this.mem.fire=this.stage; this.save(); this.grownT=1.2; } }
    else { this.pet=damp(this.pet,0,1.2,dt); if(near<3.0&&best.sp<16&&!this.sleeping&&this.mode==='perch'&&!this.is('sniff','born','flare','puff','feed','hopReady','climb')&&this.ready('sniff',5)){ this.do('sniff',{id:best.id}); this.see('sniff'); } }
    if(this.grownT>0){ this.grownT-=dt; if(this.grownT<=0&&!this.act) this.do(this.stage===2?'flare':'puff',{own:1}); }
  }

  // ---------- Fuego ----------
  gestures(dt,w){
    const {fire,d,snd}=this, egg=this.mode==='egg', up=w.up; let P=null;
    for(const H of w.hands){ if(!H.on||H.alpha<.6) continue; const e=H.fresh?H.ev:null; H.fresh=false; const mine=this.mode==='perch'&&H===w.hands[this.hi];
      if(H.pinch>.55&&(!P||H.pinch>P.pinch)) P=H;
      if(e==='burst'&&!egg){ this.see('burst'); this.burstFrom(H,mine); }
      if(e==='snuff'){ if(fire.lw>.15||fire.ball||this.is('flare','puff','feed')||d.want.throat>.2||this.t-this.lastFire<4){ this.see('snuff'); fire.clear(); snd.hiss(); if(fire.ball){ fire.smoke(fire.ball.p,up,8,1,3); fire.ball=null; } fire.smoke(H.c.clone().addScaledVector(H.n,H.lift+1),up,7,1.0,3); if(this.is('flare','puff','feed')) this.act=null; if(this.mode==='perch') this.do('cough'); } } }
    // yemas juntas: la bola nace entre los dedos y él la alimenta
    const B=fire.ball; if(P&&!egg){ this.pinchT+=dt; const tip=P.tips.clone().addScaledVector(P.tips.clone().sub(P.c).normalize(),.9);
      if(this.stage>=1){ if(!B&&this.pinchT>.22&&this.t-(this.lastBall||-9)>.8){ fire.ball={p:tip.clone(),v:V(),r:.35,k:0,age:0,free:false,ttl:1.5}; this.held=P; this.see('ball'); snd.whoosh(.35); this.trust+=.006; if(this.mode==='perch'&&!this.is('born')) this.do('feed'); } else if(B&&!B.free&&this.held===P){ B.p.lerp(tip,1-Math.exp(-dt*22)); B.r=Math.min(mix(1.0,1.65,this.trust),B.r+dt*(this.is('feed')?.62:.25)); if(P.vel.length()>75&&B.age>.4) this.launch(P,up); } }
      else { if(Math.random()<dt*16) fire.ember(tip,1,.5); if(this.pinchT>.6&&this.mode==='perch'&&!this.act&&this.ready('want',5)) this.do('sneeze',{at:()=>P.tips}); } }
    else { this.pinchT=0; if(B&&!B.free){ B.lose=(B.lose||0)+dt; const H=this.held; if(H&&H.on&&(H.ev==='release'||H.open>.5||B.lose>.16)) this.launch(H,up); else if(!H||!H.on||B.lose>.5) this.launch(null,up); } }
    if(B&&P) B.lose=0;
    for(const e of fire.events.splice(0)){ snd.pop(); if(this.mode!=='egg'){ if(this.trust<.45) this.scare(.28,'bola'); else { this.do(this.mode==='perch'?'cheer':'look'); this.snd.say('happy',.9); } this.trust+=.008; } }
    snd.fire(clamp((fire.heat>.05?fire.heat*.8:0)+(fire.ball?.22+(fire.ball.free?.25:0):0)));
  }
  launch(H,up){ const v=V(); if(H){ for(const t of H.tipV) v.addScaledVector(t,.2); v.lerp(H.vel,.35).multiplyScalar(1.25); } const s=v.length(); if(s<20) v.addScaledVector(up,13); else { if(s>95) v.multiplyScalar(95/s); v.addScaledVector(up,5); } v.z-=Math.min(12,s*.2); this.fire.throwBall(v); this.lastBall=this.t; this.lastFire=this.t; this.snd.whoosh(.9); this.see('throw'); }
  burstFrom(H,mine){ this.energy-=.01; this.curio=clamp(this.curio+.1); this.trust+=.005; const at=mine?null:()=>H.c; if(this.sleeping) return this.wake('susto'); if(this.mode==='perch'&&!this.is('born','hopReady')){ this.climb=0; this.do(['sneeze','puff','flare'][this.stage],{at}); } if(!mine&&this.stage>0){ const p=H.c.clone().addScaledVector(H.n,1.5*H.side||1.5); this.fire.src=p; this.fire.spark(p,H.n,10,16); for(let i=0;i<8;i++) this.fire.breathe(p,H.n.clone().multiplyScalar(H.side||1),.45,.016); } else this.fire.ember(H.c.clone().addScaledVector(H.n,1.4),6,2.4); this.lastFire=this.t; }

  // ---------- Huevo ----------
  eggUpdate(dt,w){
    const [A,B]=w.hands, e=this.egg, on=w.hands.filter(h=>h.on&&h.alpha>.05), H=on.length?w.hands[this.hi].on?w.hands[this.hi]:(this.hi=1-this.hi,this.eggSwap=1,w.hands[this.hi]):null; let T=null,q=Q(),acc=V(), w1=0,w2=0;
    const near=A.on&&B.on&&A.c.distanceTo(B.c)<15*A.scale; if(near) this.nearT=0; else this.nearT+=dt;
    if(H){ H.pickSide(w.up); H.floor(this.F,dt); const l=H.fist>.3?(H.lift-.72*H.scale)*.85:0; const n=V().setFromMatrixColumn(this.F,1); const [p,qq]=this.root(this.F,0,.25,this.yawCam(this.F),.35); const ax=V(0,1,0).applyQuaternion(qq), co=clamp(ax.dot(n),-1,1), s=clamp(H.scale,.72,1.3); T=p.addScaledVector(n,Math.hypot(1.62*co,1.26*Math.sqrt(1-co*co))*s-l).addScaledVector(ax,-1.62*s); q=qq; acc=H.acc; this.sc=damp(this.sc,clamp(H.scale,.72,1.3),4,dt); w1=smooth(.88,.55,H.open)*(H.pinch>.5?.7:1); } else { const v=w.view, z=30; T=V(noise(this.t*.3,61)*.8,-v.tan*z*(this.seenHand?.12:.28)+noise(this.t*.4,62)*.5,-z); q=Q().setFromEuler(new THREE.Euler(.25,this.t*.35,0)); }
    if(near||(!H&&this.nearT<7)) w2=1; if(w.touch.on&&w.touch.dir.clone().multiplyScalar(-this.eggP.z).distanceTo(this.eggP)<3.4) w1=Math.max(w1,.8);
    const k=1-Math.exp(-dt*(H?(this.landT=(this.landT||0)+dt)<.7?7:60:(this.landT=0,3))); this.eggP.lerp(T,k); this.eggQ.slerp(q,k);
    const g=Math.max(w1*.085,w2*.15)+(H?.006:-.004); if(this.intro) e.warm=.66+.09*Math.sin(this.t*1.1); else if(!this.hatchW) e.warm=clamp(e.warm+g*dt); this.warming=w1>.3||w2>0; const x=e.warm; e.crack=damp(e.crack,this.intro?0:smooth(.5,1,x)*.72,2,dt);
    e.next-=dt*(1+x*3)*(this.warming?1.5:.7); if(e.next<0){ e.next=rand(1.6,3); e.knock(1+x*3.5); if(x>.5) this.snd.crack(.3+.5*x); else if(x>.12) this.snd.burst(700,400,.04,.12); if(x>.3) this.snd.voice([[0,900],[.5,1300],[1,1000]],.12,{vol:.025+.04*x}); if(x>.6) this.fire.ember(this.eggP.clone().addScaledVector(w.up,1.5),2,.8); }
    if(this.warming&&this.ready('heart',1.05-.5*x)) this.snd.heart(.25+.6*x);
    e.update(dt,this.eggP,this.eggQ,this.sc,acc,w.up); U.uFloor.value.set(...V(0,1,0).applyQuaternion(this.eggQ).toArray(),-V(0,1,0).applyQuaternion(this.eggQ).dot(this.eggP)+(H?0:60));
    const gl=x*x*1.5; if(gl>.03){ this.fire.src=this.eggP.clone().addScaledVector(V(0,1,0).applyQuaternion(this.eggQ),1.2); this.fire.flash=Math.max(this.fire.flash,gl*(this.intro?.75:.3)*(.8+.2*Math.sin(this.t*(3+4*x)))); }
    if(x>=1&&H){ this.hatchW+=dt; if((H.open>.6&&!near)||this.hatchW>14) this.hatch(w); else if(this.ready('shk',.3)) e.knock(6); }
    // pistas
    const S=this.say; if(!H&&!this.seenHand) S(w.pointer?'':'Enséñale la palma de la mano',.4); else if(H&&x<.25&&!this.warming&&this.landT>1.6) S(w.pointer?'Está frío. Mantén pulsado para arroparlo':'Está frío. Arrópalo entre las manos',.4); else if(x>=.25&&x<.6&&this.warming) S('Algo se mueve dentro',.4); else if(x>=1) S('Abre la mano',.4); else S('',0);
  }
  hatch(w){ this.egg.crack=1; this.egg.u.uCrack.value=1; this.egg.hatch(); this.snd.crack(1.4); this.snd.pop(); const p=this.eggP.clone().addScaledVector(w.up,1.5); this.fire.spark(p,w.up,26,16); this.fire.ember(p,14,1.2); this.fire.smoke(p,w.up,5,.8,2.5); this.fire.flash=2; this.fire.src=p;
    this.mem.born=true; this.mem.met=true; this.mem.trust=Math.max(.12,this.mem.trust); this.mem.bornAt=Date.now(); this.save(); this.d.group.visible=true; this.to('perch'); this.swap=false; this.x=0; this.z=.25; this.w.hands[this.hi].floor(this.F,0); this.yaw=this.ty=this.yawCam(this.F); this.grow=.8; this.energy=1; this.do('born'); this.say('',0); }
  hints(dt,w,H){
    this.hintT-=dt; const s=this.mem.seen; if(this.hintT>0||this.act||this.fear>.2||this.sleeping||this.touchP||this.relax>.7) return; const p=w.pointer, L=[
      ['pet',p?'Acarícialo':'Acércale un dedo, despacio',1],['burst',p?'Mantén pulsada la palma y suelta de golpe':'¿Y si abres la mano de golpe?',this.trust>.2],['ball',p?'Mantén pulsadas las yemas':'¿Y si juntas las yemas?',this.stage>=1&&s.burst],['climb',p?'Toca la punta de los dedos':'Le gustan las alturas. Junta los dedos',this.trust>.3],['hop',p?'Toca fuera de la mano':'¿Y con la otra mano?',this.trust>.36],['snuff',p?'':'Cierra el puño despacio',this.stage>=2&&s.ball],['voice',p?'':'Con el oído encendido, también te escucha',this.trust>.4]];
    const h=L.find(([k,t,c])=>t&&c&&!s[k]&&(this.hinted[k]||0)<2); this.hintT=h?24:15; if(h){ this.hinted[h[0]]=(this.hinted[h[0]]||0)+1; this.say(h[1],4.5); }
  }
}

const up=m=>m.w.up;
const ACTS={
  look:{dur:2.4,start(m,a){ a.dur=rand(1.4,3.6); a.r=rand(-.4,.4)*(Math.random()<.45?1:.2); a.s=m.relax>.2||Math.random()<.4?1:0; a.off=rand(-.35,.35); if(Math.random()<.3) m.snd.say(pick(['chirp','coo','ask']),.6); },run(m,a,u,W){ W.roll=a.r*m.curio; W.sit=a.s; W.ears+=.15; }},
  sit:{dur:4,start(m,a){ a.dur=rand(2.5,6); a.off=rand(-.4,.4); },run(m,a,u,W){ W.sit=1; W.wag=.2; W.lidU-=.08*m.relax; }},
  wander:{dur:6,start(m,a){ const r=rand(.8,2.3)*m.sc, g=rand(6.28); m.goal=[Math.cos(g)*r,Math.sin(g)*r,rand(1.5,3)]; a.turn=1; m.gazeT=0; },run(m,a,u,W,dt){ W.ears+=.1; W.tailUp+=.2; if(!m.goal) a.t=a.dur; if(Math.random()<dt*.13&&m.energy>.3){ m.goal=null; a.next='wobble'; a.t=a.dur; } }},
  scratch:{dur:2.2,start(m,a){ a.dur=rand(1.6,2.8); },run(m,a,u,W){ const k=smooth(0,.15,u)*smooth(1,.85,u); W.sit=1; W.scratch=k; W.roll=.5*k; W.lean=-.35*k; W.lidU=mix(W.lidU,.12,k); W.ears=.2; if(k>.7&&m.ready('scr',.14)) m.snd.burst(1800,900,.03,.03); }},
  stretch:{dur:2.6,run(m,a,u,W){ const k=Math.sin(u*Math.PI); W.stretch=k; W.wing=.9*k; W.mouth=smooth(.3,.5,u)*smooth(.8,.65,u)*1.1; W.lidU=mix(W.lidU,.05,k); W.ears=-.3*k+.3; W.tailUp=1; if(u>.3&&!a.y){ a.y=1; m.snd.say('yawn'); } }},
  tail:{dur:2.9,start(m,a){ a.turn=1; a.d=Math.random()<.5?1:-1; m.snd.say('chirp',.8); },run(m,a,u,W,dt){ if(u<.75) m.ty=wrap(m.yaw+a.d*1.4); else if(!a.z){ a.z=1; m.d.kick(V(a.d*7,0,2)); m.snd.say('grunt',.7); } W.crouch=.3; W.wag=.9; W.tailCurl=-a.d*1.1; W.curl=a.d*.35*(u<.75?1:0); m.look('fn',()=>m.d.toWorld(m.d.local(5+5,0,.8,-3)),.2); if(u>.75){ W.lidU=.6; W.roll=.3*Math.sin(a.t*9)*(1-u)*4; W.sit=1; } }},
  peek:{dur:5,start(m,a){ const s=Math.random()<.5?1:-1; a.turn=1; a.s=s; m.goal=[2.45*s*m.sc,rand(-.6,.8),1.7]; },run(m,a,u,W){ if(m.goal&&u<.5) return; m.goal=null; if(u<.72){ m.ty=a.s*Math.PI/2; m.look('p',m.d.toWorld(V(0,-7,4)),.3); W.neck=.5; W.crouch=.4; W.tailUp=.9; W.ears=.9; } else { if(!a.b){ a.b=1; m.d.kick(V(0,3,-6)); m.snd.say('squeak',.6); m.goal=[0,.2,3.6]; m.fear=Math.max(m.fear,.25); } W.crouch=.35; W.wing=.4; } }},
  wobble:{dur:1.5,start(m,a){ a.s=Math.random()<.5?1:-1; m.d.kick(V(a.s*9,0,rand(-3,3))); m.snd.say('squeak',.5); m.see('wobble'); },run(m,a,u,W){ const k=(1-u)*(1-u); W.wing=.95*k; W.lean=a.s*.7*Math.sin(a.t*11)*k; W.lidU=1; W.ears=-.1; W.mouth=.35*k; W.tailCurl=-a.s*k; if(u>.7&&!a.c){ a.c=1; m.look('cam',null,1.6); } }},
  beg:{dur:3.2,start(m){ m.look('cam',null,3); m.snd.say('ask',.8); },run(m,a,u,W){ const k=smooth(0,.12,u)*smooth(1,.88,u); W.rear=.9*k; W.sit=.4; W.wing=.35*k+.2*k*Math.max(0,noise(a.t*3,4)); W.ears=.9; W.wag=.6; W.roll=.22*Math.sin(a.t*1.7); a.hold=1; }},
  tips:{dur:3.4,start(m,a){ const H=m.w.hands[m.hi], k=pick([8,12,16]); m.look('fn',()=>H.J[k],3.2); a.hold=1; a.k=k; },run(m,a,u,W){ W.sit=.8; W.pawUp=smooth(.3,.45,u)*smooth(.9,.8,u); W.ears=.9; W.roll=.2; if(u>.6&&!a.z){ a.z=1; m.snd.say('ask',.7); if(m.stage) m.fire.ember(m.d.mouth(),2,.2); } }},
  knead:{dur:3.5,run(m,a,u,W){ W.sit=.35; W.crouch=.25; W.lidU=.35; W.pawUp=Math.max(0,Math.sin(a.t*4))*.35; W.sway=0; W.lean=.25*Math.sin(a.t*4); W.wag=.3; m.pet=Math.max(m.pet,.35); }},
  sneeze:{dur:1.5,start(m,a){ m.snd.sneeze(); m.see('sneeze'); if(a.at) m.look('fn',a.at,1); },run(m,a,u,W,dt){ const pre=a.t<.36; if(pre){ const k=a.t/.36; W.neck=-.5*k; W.lidU=mix(.8,.1,k); W.mouth=.35*k; W.puff=k; W.ears=.6; } else { const k=Math.exp(-(a.t-.36)*5); W.neck=.8*k; W.mouth=.7*k; W.lidU=a.t<.55?0:.9; W.ears=-.8*k+.3; W.puff=-.3*k; if(!a.z){ a.z=1; m.d.kick(V(rand(-2,2),2,-7)); const p=m.d.mouth(), d=m.d.mouthDir(); m.fire.spark(p,d,m.stage?20:13,16); m.fire.smoke(p,d,2,.28,4); m.snd.spark(1); m.lastFire=m.t; } if(a.t>.75){ W.roll=.35*Math.sin(a.t*28)*Math.max(0,1.2-a.t)*2; if(!a.c&&a.t>1){ a.c=1; m.look('cam',null,1.5); } } } }},
  practice:{dur:2.4,start(m,a){ m.look('p',m.d.toWorld(V(rand(-4,4),5,8)),2); a.hold=1; },run(m,a,u,W,dt){ const st=m.stage; W.puff=smooth(0,.35,u)*(u<.4?1:0); W.throat=u<.4?u*1.5:smooth(.8,.4,u); W.neck=u<.4?-.35:.15; if(u>.4&&u<(st===2?.62:.5)){ W.mouth=.8; if(st) m.fire.breathe(m.d.mouth(),m.d.mouthDir(),st===2?.4:.14,dt,m.sc*.8); if(!a.z){ a.z=1; m.fire.spark(m.d.mouth(),m.d.mouthDir(),st?5:9,12); m.snd.spark(.7); m.snd.whoosh(st*.2); m.lastFire=m.t; } } if(u>.7){ W.sit=.7; W.roll=.25; if(!a.c){ a.c=1; m.look('cam',null,1.6); m.snd.say(st?'proud':'sad',.6); } } }},
  puff:{dur:2.3,start(m,a){ if(a.at) m.look('fn',a.at,1.4); else m.look('p',m.d.toWorld(V(rand(-2,2),7,6)),1.4); a.hold=1; },run(m,a,u,W,dt){ if(a.t<.3){ W.puff=1; W.throat=a.t*2.4; W.neck=-.4; W.rear=.3; } else if(a.t<.75){ W.mouth=.9; W.throat=.8; W.rear=.35; W.wing=.4; m.fire.breathe(m.d.mouth(),m.d.mouthDir(),.32*(1-(a.t-.3)*1.2),dt,m.sc*.9); if(!a.z){ a.z=1; m.d.kick(V(0,1,-5)); m.snd.whoosh(.5); m.see('puff'); m.lastFire=m.t; } } else { if(!a.s){ a.s=1; m.fire.smoke(m.d.mouth(),up(m),4,.35,2.5); m.snd.voice([[0,420],[1,260]],.1,{vol:.1,type:'sawtooth',form:900}); m.snd.voice([[0,400],[1,240]],.1,{vol:.09,type:'sawtooth',form:900,delay:.17}); } const k=smooth(1.6,.8,a.t); W.neck=.35*k*Math.abs(Math.sin(a.t*13)); W.lidU=a.t<1.2?.35:1; if(a.t>1.3&&!a.c){ a.c=1; m.look('cam',null,1.6); m.snd.say('proud',.7); m.trust+=.01; } } }},
  flare:{dur:2.5,start(m,a){ if(a.at) m.look('fn',a.at,1.9); else { const s=rand(-1,1)<0?-1:1; m.look('p',m.d.toWorld(V(s*rand(2,4),8,5)),1.9); } a.hold=1; a.first=!m.mem.seen.flare; },run(m,a,u,W,dt){ const t=a.t; if(t<.26){ W.puff=1.2; W.throat=t*4; W.rear=.5; W.neck=-.45; W.wing=.6; W.lidU=.5; } else if(t<1.45){ const k=smooth(.26,.36,t)*smooth(1.45,1.1,t); W.mouth=1.15; W.throat=1; W.rear=.8; W.wing=1; W.lidU=.6; W.brow=-.5; W.ears=-.2; W.puff=-.4*(t-.26); W.shiver=.4; m.fire.breathe(m.d.mouth(),m.d.mouthDir(),mix(.35,1,k),dt,m.sc); m.lastFire=m.t; if(!a.z){ a.z=1; m.d.kick(V(0,0,-6)); m.snd.whoosh(1); m.see('flare'); } } else { if(!a.s){ a.s=1; m.fire.smoke(m.d.mouth(),up(m),4,.4,2); m.look('cam',null,2); if(a.first){ m.snd.say('squeak'); m.d.kick(V(0,5,-3)); m.trust+=.03; } else m.snd.say('proud'); } W.ears=.9; W.wag=.8; W.sit=.6; W.lidU=a.first?1.1:.9; W.pupil=.9; } }},
  feed:{dur:3.6,start(m,a){ a.hold=1; m.snd.say('ask',.8); },run(m,a,u,W,dt){ const b=m.fire.ball; if(!b||b.free){ W.ears=1; W.rear=.5; W.wag=.8; W.wing=.4; if(!b||a.t>a.dur-.2) a.t=a.dur; return; } a.t=Math.min(a.t,2.6); const c=(a.t%1.3)/1.3; W.sit=.5; W.rear=.35; W.ears=.6; if(c<.3){ W.puff=1; W.throat=c*3; } else if(c<.8){ W.mouth=.7; W.throat=.8; const p=m.d.mouth(), d=b.p.clone().sub(p); const l=d.length(); d.normalize(); m.fire.breathe(p,d,clamp(l*.03,.16,.4)*(.5+.5*m.trust),dt*.6,m.sc*.8); m.lastFire=m.t; } }},
  cheer:{dur:1.8,start(m){ m.d.kick(V(0,7,0)); },run(m,a,u,W){ const k=1-u; W.rear=.7*Math.abs(Math.sin(a.t*7))*k; W.wing=.8*k; W.wag=1; W.ears=1; W.mouth=.3*k; }},
  cough:{dur:1.7,start(m){ m.look('cam',null,2); m.fire.smoke(m.d.mouth(),up(m),4,.35,2); m.snd.voice([[0,440],[1,260]],.1,{vol:.1,type:'sawtooth',form:900}); },run(m,a,u,W){ W.sit=.7; W.neck=.4*Math.abs(Math.sin(a.t*12))*(1-u); W.lidU=u<.5?.4:.95; W.throat=0; W.glow=.04; if(u>.35&&!a.z){ a.z=1; m.fire.smoke(m.d.mouth(),up(m),3,.3,1.6); } }},
  sniff:{dur:2.4,start(m,a){ a.hold=1; m.curio=clamp(m.curio+.1); },run(m,a,u,W,dt){ const p=m.touchP; if(!p){ a.t+=dt*2; return; } W.neck=.55*smooth(0,.25,u)*smooth(1,.8,u); W.stretch=.25; W.ears=.95; W.tailUp=.8; W.lidU=.95; W.pupil=.85; W.crouch=.1; W.puff=.35*Math.max(0,Math.sin(a.t*18)); if(m.ready('snf',.52)) m.snd.sniff(); if(u>.85&&!a.z){ a.z=1; m.snd.say(m.trust>.3?'happy':'chirp',.7); m.trust+=.008; } }},
  spooked:{dur:2.4,start(m,a){ a.dur=rand(1.6,3); a.off=0; },run(m,a,u,W){ const k=1-u*.6; W.cling=.7*k; W.crouch=.7*k; W.ears=-.7*k; W.lidU=1.08; W.pupil=.12; W.wing=.3*k; if(m.ready('dart',.55)) m.look('p',m.d.toWorld(V(rand(-9,9),rand(0,6),rand(1,9))),.5); }},
  forgive:{dur:3,start(m){ m.look('cam',null,2.5); },run(m,a,u,W){ W.crouch=.5*(1-u); W.ears=mix(-.2,.6,u); W.sit=smooth(.5,.8,u); W.lidU=.9; if(u>.5&&!a.z){ a.z=1; m.snd.say('coo'); m.fear=Math.min(m.fear,.15); } }},
  greet:{dur:4.4,start(m,a){ a.long=m.away>20; m.mem.met=true; const H=m.w.hands[m.hi]; m.look('fn',()=>H.J[9],1.3); if(m.mem.visits>1) m.say('Se acuerda de ti',3); m.energy=1; },run(m,a,u,W){ const t=a.t; if(t<1.3){ W.neck=.6; W.crouch=.3; W.ears=.8; if(m.ready('snf',.45)) m.snd.sniff(); } else { if(!a.z){ a.z=1; m.snd.say('happy',1.1); m.look('cam',null,3); m.d.kick(V(0,6,0)); a.turn=1; m.trust+=.01; } const k=1-u; W.wag=1; W.ears=1; W.pupil=.9; W.wing=.7*Math.abs(Math.sin(t*6))*k*1.6; W.rear=.6*Math.max(0,Math.sin((t-1.3)*3.2)); if(a.long&&t<3) m.ty=wrap(m.yaw+1.6); else a.turn=0; } }},
  settle:{dur:5.2,start(m,a){ m.curlS=Math.random()<.5?1:-1; a.turn=1; a.y0=m.yaw; },run(m,a,u,W){ if(u<.45){ m.ty=wrap(m.yaw+m.curlS*1.0); W.crouch=.35; W.neck=.4; W.lidU=.45; W.curl=m.curlS*.3; } else { W.lie=1; m.ty=wrap(m.yawCam(m.F)-m.curlS*1.45); W.curl=m.curlS*smooth(.45,.75,u); W.lidU=mix(.4,0,smooth(.6,.95,u)); W.mouth=u>.55&&u<.75?Math.sin((u-.55)/.2*Math.PI)*.9:0; if(u>.55&&!a.z){ a.z=1; m.snd.say('yawn',.7); } } if(u>=.99) m.sleeping=true; }},
  hopReady:{dur:.75,start(m,a){ const O=m.w.hands[a.to]; m.look('fn',()=>O.c,2); a.hold=1; a.turn=1; m.snd.say('ask',.7); },run(m,a,u,W){ const O=m.w.hands[a.to]; if(!O.on){ m.act=null; return; } m.ty=m.yawTo(m.F,O.c); W.crouch=.9*u; W.wing=.4*u; W.ears=.7; W.wag=.9; W.lean=.3*Math.sin(a.t*26)*u; W.tailUp=1; if(u>=1){ const D=O.c.distanceTo(m.w.hands[m.hi].c); m.see('hop'); m.trust+=.006; m.jump(a.to,clamp(.34+D*.014,.4,.85),clamp(D*.22,2.4,5.5),()=>m.do(Math.random()<.5?'wobble':'look')); } }},
  climb:{dur:9,start(m,a){ m.goal=[0,-.3,2.4]; a.turn=1; m.climbD=1; const H=m.w.hands[m.hi]; m.look('fn',()=>H.J[12],4); m.snd.say('chirp'); },run(m,a,u,W,dt){ if(m.goal&&a.t<2){ return; } m.goal=null; a.turn=0; const st=Math.floor(a.t*2.6)%4===3?.25:1; m.climb=Math.min(1,Math.max(m.climb,.001)+dt*.30*st); W.neck=.35; W.cling=.35; W.tailUp=.5; W.ears=.7; if(Math.random()<dt*.18&&m.climb<.9){ m.d.kick(V(rand(-1,1)<0?-8:8,0,0)); W.wing=.8; } if(m.climb>=1){ a.t=a.dur; m.modeT=1; m.see('climb'); m.trust+=.02; m.snd.say('proud'); m.look('cam',null,2.5); a.next='beg'; } }},
  descend:{dur:9,start(m,a){ m.climbD=-1; },run(m,a,u,W,dt){ m.climb=Math.max(0,m.climb-dt*(a.fast?1.8:.34)); W.neck=.3; W.cling=.4; if(a.fast){ W.wing=.9; W.ears=-.2; W.lidU=1; } if(m.climb<=0){ m.z=-1.2; m.x=0; m.swap=true; a.t=a.dur; m.climbD=1; } }},
  born:{dur:6.2,start(m,a){ a.hold=1; m.look('cam',null,7); },run(m,a,u,W,dt){ const t=a.t; m.grow=damp(m.grow,1,.8,dt); m.fear=0; W.crouch=smooth(2.6,1.2,t); W.lie=smooth(1.8,.6,t)*.7; W.lidU=t<1.5?0:t<2.1?.35:t<2.4?.1:.95; W.ears=t<2?-.6:.7; W.shiver=smooth(2.5,1.5,t); W.pupil=.8; W.wing=.1; if(t>1&&!a.a){ a.a=1; m.snd.say('coo',.6); } if(t>2.5&&!a.b){ a.b=1; m.snd.say('baby'); } W.roll=t>2.7&&t<3.7?.38*smooth(2.7,2.9,t):0; if(t>4&&t<4.7){ W.roll=.55*Math.sin(t*34); W.ears=.2; W.lidU=.1; if(t>4.35&&!a.c){ a.c=1; m.egg.shake(); m.snd.crack(.5); } } if(t>5&&t<5.3) W.wing=.7; W.sit=t>2.4&&t<4?.7:0; if(t>4.9&&!a.d){ a.d=1; a.next='sneeze'; m.d.kick(V(5,0,0)); m.see('born'); } }},
};
