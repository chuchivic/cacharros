// Arranque, bucle y cámara. Nada de lo que ve la cámara sale de esta página.
import * as THREE from './vendor/three/three.module.min.js';
import { U, initScales } from './materials.js';
import { Dragon } from './dragon.js';
import { Egg } from './egg.js';
import { Fire } from './fire.js';
import { Hand, HandProxy } from './hand.js';
import { Puppet } from './puppet.js';
import { Tracker } from './tracker.js';
import { Stage, LightProbe } from './scene.js';
import { Sound, Ear } from './sound.js';
import { Mind } from './mind.js';
import { Pointer } from './pointer.js';
import { clamp, damp, mix, noise } from './util.js';

const $=id=>document.getElementById(id), V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z), Q=new URLSearchParams(location.search), DEBUG=Q.has('debug');
const ios=/iP(hone|ad|od)/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1), tactil=matchMedia('(pointer:coarse)').matches;
let stage; try{ stage=new Stage($('gl')); }catch(e){ $('info').innerHTML='<h1>Brasa</h1><p>Este navegador no puede dibujar en 3D (WebGL 2). Prueba con una versión reciente de Safari o Chrome.</p>'; throw e; }
initScales();
const hands=[new Hand(),new Hand()], proxy=new HandProxy(), probe=new LightProbe(stage), snd=new Sound(), ear=new Ear(snd), dragon=new Dragon(), egg=new Egg(), fire=new Fire();
stage.scene.add(dragon.group,egg.mesh,fire.group);
const hintEl=$('hint'); let hintNow='', hintEnd=0; const say=(t,s=3)=>{ if(state==='intro') return; if(busy) return; const now=performance.now(); if(t===hintNow){ hintEnd=now+s*1000; return; } if(!t&&now<hintEnd) return; hintNow=t; hintEnd=now+s*1000; if(t) hintEl.textContent=t; hintEl.classList.toggle('on',!!t); };
const mind=new Mind(dragon,egg,fire,snd,say), ptr=new Pointer($('gl'),stage.view); ptr.mind=mind; ptr.hands=hands;
const world={hands,up:V(0,1,0),view:stage.view,touch:ptr.touch,ear,pointer:true};
let state='intro', busy=false, puppets=null, tracker=null, stream=null, facing=tactil?'environment':'user', last=0, fadeT=0, flash=0;
const S={fps:60,lat:0,e2e:0,trk:0,sync:true,ids:0,frames:0,jit:[0,0],lag:0,drops:0,log:[]};

// ---------- Mano de mentira ----------
function usePuppets(){
  if(!puppets){ puppets=[new Puppet(false),new Puppet(true)]; puppets.forEach(p=>stage.back.add(p.mesh)); } ptr.puppets=puppets; stage.useVideo=false; stage.resize(); world.pointer=true; probe.studio(); world.up.set(0,.9,.42).normalize(); layout(); puppets.forEach(p=>{p.place(p.tpos.x,p.tpos.y-(state==='intro'?0:8),p.tpos.z); p.u.uK.value=state==='intro'?.42:1;}); hands.forEach(h=>{h.on=false;h.alpha=0;h.depthShift=0;});
}
function layout(){ const v=stage.view, wide=v.aspect>1; ptr.ox=state==='intro'?(wide?Math.min(6.4,v.aspect*3.9):0):0; ptr.oy=state==='intro'?(wide?-1.6:3.6):(v.aspect<.8?-2.8:-2.4); ptr.oz=state==='intro'?(wide?-24:-23):0; ptr.puppets&&ptr.layout(); }

// ---------- Cámara ----------
const video=$('cam'); const busySlot=[0,0,0]; let slot=0, small=null, sx=null, pending=null, lastVT=-1, rv=0, motion=null;
async function openCamera(){
  if(!navigator.mediaDevices?.getUserMedia) throw Object.assign(new Error('sin cámara'),{name:'NotFoundError'});
  stream&&stream.getTracks().forEach(t=>t.stop());
  stream=await navigator.mediaDevices.getUserMedia({audio:false,video:{facingMode:facing,width:{ideal:1280},height:{ideal:720},frameRate:{ideal:30,max:60}}});
  const set=stream.getVideoTracks()[0].getSettings?.()||{}; const front=set.facingMode?set.facingMode==='user':facing==='user'; video.srcObject=stream; await video.play().catch(()=>{}); if(!video.videoWidth) await new Promise(r=>video.addEventListener('loadeddata',r,{once:true}));
  stage.setVideo(video,front); hands.forEach(h=>{h.on=false;h.alpha=0;}); probe.first=true; world.pointer=false; if(puppets){ ptr.puppets=null; } pending=null; S.shown=false; lastVT=-1; world.up.copy(front?V(0,1,.05):V(0,.86,.5)).normalize(); pump(++rv); stream.getVideoTracks()[0].addEventListener('ended',()=>{ if(!document.hidden) fallback('La cámara se ha parado.'); });
}
function pump(id){ const cb=(now,m)=>{ if(id!==rv) return; onFrame(m); video.requestVideoFrameCallback?video.requestVideoFrameCallback(cb):requestAnimationFrame(t=>cb(t)); }; video.requestVideoFrameCallback?video.requestVideoFrameCallback(cb):requestAnimationFrame(t=>cb(t)); }
function onFrame(meta){
  if(!video.videoWidth||video.readyState<2||document.hidden) return; if(!meta){ if(video.currentTime===lastVT) return; lastVT=video.currentTime; } stage.size(); S.frames++; const now=performance.now(), free=tracker?.ready&&!tracker.busy;
  if(!free&&S.sync&&tracker?.ready&&S.shown){ S.drops++; return; }
  slot=(slot+1)%3; const mine=slot; stage.upload(mine); if(!S.sync||!tracker?.ready||!S.shown){ stage.show(mine); S.shown=true; S.showT=now; }
  const k=Math.min(1,512/Math.max(stage.vw,stage.vh)), w=Math.round(stage.vw*k), h=Math.round(stage.vh*k); if(!small||small.width!==w||small.height!==h){ small=typeof OffscreenCanvas!=='undefined'?new OffscreenCanvas(w,h):Object.assign(document.createElement('canvas'),{width:w,height:h}); sx=small.getContext('2d',{alpha:false}); }
  if(!free&&S.frames%5) return; sx.drawImage(video,0,0,w,h); probe.up=world.up; probe.frame(small,w,h,hands,stage.mirror);
  if(free){ const ts=now, id=++S.ids; pending={id,slot:mine,ts,cap:meta?.captureTime||now}; tracker.busy=true; if(small.transferToImageBitmap) tracker.send(small.transferToImageBitmap(),ts,id); else createImageBitmap(small).then(b=>tracker.send(b,ts,id)); }
}
function onTrack(res){
  if(!pending||res.id!==pending.id) return; const p=pending, now=performance.now(); pending=null; S.lat+=((now-p.ts)-S.lat)*.12; const dtT=now-(S.lastT||now); S.lastT=now; if(dtT>0&&dtT<500) S.trk+=((1000/dtT)-S.trk)*.08;
  // Si el análisis va rápido, enseña justo el fotograma analizado: criatura y mano nunca se separan
  if(S.force!==undefined) S.sync=S.force; else if(S.sync&&S.lat>85) S.sync=false; else if(!S.sync&&S.lat<62) S.sync=true; if(S.sync){ stage.show(p.slot); S.showT=now; } S.e2e=mix(S.e2e||now-p.cap,now-p.cap,.1); S.poseT=p.ts;
  if(world.pointer) return; tracker.apply(res,p.ts,{aspect:stage.vw/stage.vh,f:stage.focal,mirror:stage.mirror,up:world.up}); measure(res);
}
// Temblor (lo que vibra respecto a sus vecinos) y retraso del filtro
const hist=[]; function measure(){ const H=hands[0].on?hands[0]:hands[1], F=tracker.f[hands.indexOf(H)]; if(!H.on||!F.raw){ hist.length=0; return; } const f=stage.focal*stage.vh, pt=i=>[H.J[i].x/-H.J[i].z*f,H.J[i].y/-H.J[i].z*f], ids=[0,5,9,13,17]; let a=[0,0],b=[0,0]; for(const i of ids){ const q=pt(i); a[0]+=q[0]/5; a[1]+=q[1]/5; b[0]+=F.raw[i*2]/1000*f/5; b[1]+=F.raw[i*2+1]/1000*f/5; } hist.push({a,b,t:performance.now()}); if(hist.length>45) hist.shift(); if(hist.length<12) return;
  const hp=k=>{ let s=0,n=0; for(let i=1;i<hist.length-1;i++) for(const d of [0,1]){ const e=hist[i][k][d]-(hist[i-1][k][d]+hist[i+1][k][d])/2; s+=e*e; n++; } return Math.sqrt(s/n/1.5); }; let nu=0,de=0; for(let i=1;i<hist.length;i++){ const dt=(hist[i].t-hist[i-1].t)/1000; for(const d of [0,1]){ const v=(hist[i].a[d]-hist[i-1].a[d])/dt; nu+=(hist[i].b[d]-hist[i].a[d])*v; de+=v*v; } } S.speed=Math.sqrt(de/hist.length); if(S.speed<30) S.jit=[hp('b'),hp('a')]; S.lag=de/hist.length>2500?nu/de*1000:S.lag; }

function gravity(){ if(motion) return; motion=e=>{ const a=e.accelerationIncludingGravity; if(!a||a.x==null||world.pointer) return; const k=ios?-1:1, th=((screen.orientation?.angle??window.orientation??0)*Math.PI)/180, x=a.x*k,y=a.y*k,z=a.z*k; const u=V(x*Math.cos(th)-y*Math.sin(th),x*Math.sin(th)+y*Math.cos(th),stage.mirror?-z:z); if(u.length()<4) return; world.up.lerp(u.normalize(),.08).normalize(); S.grav=world.gravity=true; }; addEventListener('devicemotion',motion); }

// ---------- Pantallas ----------
function enter(){ egg.warm=.04; document.body.dataset.state=state; $('info').inert=true; $('ui').inert=false; fadeT=1; try{ navigator.wakeLock?.request('screen').catch(()=>{}); }catch(e){} }
async function withCamera(){
  if(busy) return; busy=true; $('go').disabled=true; $('msg').textContent=''; snd.start(); try{ screen.orientation; if(ios&&typeof DeviceMotionEvent!=='undefined'&&DeviceMotionEvent.requestPermission) await DeviceMotionEvent.requestPermission().catch(()=>{}); }catch(e){} gravity();
  try{ await openCamera(); }catch(e){ console.warn(e); busy=false; $('go').disabled=false; return fallback(e.name==='NotAllowedError'?'Sin permiso no puedo ver tu mano. No pasa nada: aquí tienes otra.':e.name==='NotFoundError'||e.name==='OverconstrainedError'?'No encuentro ninguna cámara. Aquí tienes una mano prestada.':'La cámara no arranca. Aquí tienes una mano prestada.'); }
  state='camera'; enter(); mind.intro=false; restart(); const pt=(t)=>{ hintEl.textContent=t; hintEl.classList.add('on'); }; hintNow='…';
  if(!tracker?.ready){ pt('Abriendo los ojos…'); try{ tracker=tracker||new Tracker(hands); tracker.onframe=onTrack; await preload(p=>state==='camera'&&busy&&pt(p<1?`Abriendo los ojos… ${Math.round(p*100)} %`:'Abriendo los ojos… ya casi')); }catch(e){ console.warn(e); busy=false; tracker=null; pre=null; return fallback('Este navegador no puede seguir la mano. Aquí tienes una prestada.'); } }
  busy=false; $('go').disabled=false; hintEl.classList.remove('on'); hintNow=''; $('flip').hidden=!(await cams());
}
let pre=null, preP=()=>{}; function preload(f){ preP=f||preP; if(!pre){ tracker=tracker||new Tracker(hands); tracker.onframe=onTrack; pre=tracker.load(p=>preP(p)); } return pre; }
async function cams(){ try{ return (await navigator.mediaDevices.enumerateDevices()).filter(d=>d.kind==='videoinput').length>1; }catch(e){ return false; } }
function fallback(t){ rv++; stream&&stream.getTracks().forEach(t=>t.stop()); stream=null; state='pointer'; usePuppets(); enter(); mind.intro=false; restart(); $('flip').hidden=true; hintNow=''; say(t,5.5); mind.landT=-6; }
function restart(){ mind.fear=0; mind.sleeping=false; mind.relax=0; hands.forEach(h=>{h.start();}); if(mind.mem.born){ mind.to('air','arrive'); mind.pos.set(stage.view.tan*stage.view.aspect*34+5,5,-34); mind.swap=false; mind.offP.set(0,0,0); mind.offQ.identity(); mind.d.setRoot(mind.pos,new THREE.Quaternion(),1); } }
$('go').onclick=withCamera; $('no').onclick=()=>{ snd.start(); state='pointer'; layout(); enter(); mind.intro=false; if(mind.mem.born){ mind.wake('solo'); mind.do('greet'); } };
$('flip').onclick=async()=>{ if(busy) return; busy=true; facing=facing==='user'?'environment':'user'; fadeT=1; try{ await openCamera(); }catch(e){ facing=facing==='user'?'environment':'user'; try{ await openCamera(); }catch(_){ busy=false; return fallback('La cámara no arranca. Aquí tienes una mano prestada.'); } } busy=false; };
const tog=(b,on,a,z)=>{ b.setAttribute('aria-pressed',on); b.setAttribute('aria-label',on?a:z); b.title=on?a:z; };
$('snd').onclick=()=>{ snd.start(); snd.mute(snd.on); tog($('snd'),snd.on,'Silenciar','Activar el sonido'); };
$('ear').onclick=async()=>{ snd.start(); if(ear.on){ ear.stop(); say('Ya no te oye',2.5); } else try{ await ear.start(); hintNow=''; say('Ahora te oye. Habla bajito. El sonido tampoco sale de aquí',5); mind.see('voice'); }catch(e){ say('Sin permiso para el micrófono',3); } tog($('ear'),ear.on,'Que no me oiga','Que me oiga'); };
// ---------- Foto ----------
let shot=null, shotURL=''; $('shoot').onclick=()=>{ if(shot) return; mind.pose=1.5; if(mind.sleeping) mind.pose=0; snd.start(); setTimeout(()=>{ shot='take'; },mind.pose?620:60); };
function take(){ shot=null; const f=stage.cu.uFlash.value; stage.cu.uFlash.value=0; const lv=stage.level; stage.level=0; stage.resize(Math.min(3,Math.max(2,devicePixelRatio||1))); frameRender(); $('gl').toBlob(b=>{ if(!b) return; URL.revokeObjectURL(shotURL); shotURL=URL.createObjectURL(b); $('pic').src=shotURL; const n=`brasa-${new Date().toISOString().slice(0,10)}.jpg`; $('save').href=shotURL; $('save').download=n; let file=null; try{ file=new File([b],n,{type:'image/jpeg'}); }catch(e){} const can=!!(file&&navigator.canShare?.({files:[file]})); $('share').hidden=!can; $('share').onclick=()=>navigator.share({files:[file],title:'Brasa'}).catch(()=>{}); $('photo').showModal(); },'image/jpeg',.93); stage.level=lv; stage.resize(); stage.cu.uFlash.value=f; flash=.9; snd.shutter(); }
$('back').onclick=()=>$('photo').close();

// ---------- Bucle ----------
function frameRender(){ stage.render(proxy); }
function tick(t){
  requestAnimationFrame(tick); const raw=Math.min(.5,(t-last)/1000||.016); last=t; let dt=Math.min(raw,.05); S.fps+=(1/Math.max(raw,.001)-S.fps)*.05; if(raw<.25) stage.adapt(raw); fire.limit=stage.level>2?220:420; if(!S.frozen) advance(dt);
  frameRender(); if(shot==='take') take(); if(DEBUG){ S.hook&&S.hook(t); debug(dt); }
}
function advance(dt){
  U.uTime.value=(U.uTime.value+dt)%1000;
  if(ptr.puppets){ ptr.update(dt); puppets.forEach((p,i)=>{ const H=hands[i], vis=i===0?ptr.keep!==1||ptr.second||p.sx.x>-60:ptr.second||p.sx.x<stage.view.tan*stage.view.aspect*-p.sz.x+12; p.update(dt,H); const out=Math.abs(p.sx.x)>stage.view.tan*stage.view.aspect*-p.sz.x+9; p.mesh.visible=!out; if(out){ H.on=false; H.lost=9; } }); }
  else hands.forEach(H=>{ H.lost+=dt; if(H.lost>.3) H.on=false; else if(!S.sync&&H.on) H.shift(H.vel.clone().multiplyScalar(clamp((S.showT-S.poseT)/1000,0,.17))); });
  hands.forEach(H=>{ H.alpha=damp(H.alpha,H.on?1:0,H.on?10:16,dt); }); U.uOcc.value=Math.max(hands[0].alpha,hands[1].alpha); if(!ptr.puppets) probe.ease(1-Math.exp(-dt*2.5)); ear.update(dt);
  mind.intro=state==='intro'; if(puppets) for(const p of puppets) p.u.uK.value=damp(p.u.uK.value,mind.intro?.42:1,2.5,dt); mind.update(dt,world); fire.update(dt,world.up); proxy.update(hands);
  if(mind.mode==='egg'){ const n=V(0,1,0).applyQuaternion(mind.eggQ); [[.9,1.05],[1.9,1.1],[2.7,.7]].forEach(([y,r],i)=>{ const p=mind.eggP.clone().addScaledVector(n,y*mind.sc); stage.spheres[i].set(p.x,p.y,p.z,r*mind.sc); }); for(let i=3;i<10;i++) stage.spheres[i].w=0; } else dragon.spheres(stage.spheres);
  const fl=mind.mode==='air'?.75:1; stage.cu.uSh.value=damp(stage.cu.uSh.value,fl,4,dt); fadeT=Math.max(0,fadeT-dt*(busy&&!stage.cur?0:1.6)); stage.cu.uFade.value=fadeT; flash=Math.max(0,flash-dt*3); stage.cu.uFlash.value=flash; if(hintNow&&performance.now()>hintEnd&&!busy){ hintNow=''; hintEl.classList.remove('on'); }
}
addEventListener('resize',()=>{ stage.resize(); layout(); }); document.addEventListener('visibilitychange',()=>{ if(document.hidden){ mind.save(); snd.ctx?.suspend(); } else { last=performance.now(); snd.ctx?.resume(); video.srcObject&&video.play().catch(()=>{}); try{ navigator.wakeLock?.request('screen').catch(()=>{}); }catch(e){} } }); addEventListener('pagehide',()=>mind.save());
$('gl').addEventListener('webglcontextlost',e=>{ e.preventDefault(); mind.save(); $('lost').hidden=false; }); $('reload').onclick=()=>location.reload();

// ---------- ?debug ----------
let dc=null, dn=0; function debug(dt){
  if(!dc){ const b=$('debug'); b.hidden=false; dc=$('dbg').getContext('2d'); $('trust').oninput=e=>{ mind.trust=+e.target.value; }; $('again').onclick=()=>{ localStorage.removeItem('brasa'); mind.save=()=>{}; location.reload(); }; $('mesh').onchange=e=>{ stage.cu.uDbg.value=e.target.checked?1:0; }; }
  const c=$('dbg'), w=innerWidth,h=innerHeight; if(c.width!==w||c.height!==h){ c.width=w; c.height=h; } dc.clearRect(0,0,w,h); const P=p=>[(p.x/-p.z/(stage.view.tan*stage.view.aspect)*.5+.5)*w,(.5-p.y/-p.z/stage.view.tan*.5)*h];
  hands.forEach((H,i)=>{ if(!H.on) return; dc.strokeStyle=i?'#7fe3ff':'#ffd27f'; dc.lineWidth=1.5; dc.beginPath(); for(const [a,b] of [[0,1],[1,2],[2,3],[3,4],[0,5],[5,6],[6,7],[7,8],[5,9],[9,10],[10,11],[11,12],[9,13],[13,14],[14,15],[15,16],[13,17],[17,18],[18,19],[19,20],[0,17]]){ dc.moveTo(...P(H.J[a])); dc.lineTo(...P(H.J[b])); } dc.stroke(); dc.fillStyle=dc.strokeStyle; for(let k=0;k<21;k++){ const [x,y]=P(H.J[k]); dc.fillRect(x-2,y-2,4,4); } const n=P(H.c), m=P(H.c.clone().addScaledVector(H.n,4)); dc.strokeStyle='#fff'; dc.beginPath(); dc.moveTo(...n); dc.lineTo(...m); dc.stroke(); });
  if((dn+=dt)<.2) return; dn=0; const m=mind, f=(x,n=0)=>Number(x||0).toFixed(n), H=hands[mind.hi]; if(document.activeElement!==$('trust')) $('trust').value=m.trust; const tr=tracker?.stat||{};
  $('dt').textContent=`imagen     ${f(S.fps)} fps · ${f(1000/S.fps,1)} ms · calidad ${stage.level}/4 (${stage.rt.width}×${stage.rt.height})
seguimiento ${f(S.trk)} fps · modelo ${f(tr.ms,1)} ms · ${tr.delegate||'—'} en ${tr.where||'—'}
retardo    ${f(S.lat)} ms captura→imagen · ${S.sync?'sincronizado':'vídeo en directo'}
temblor    ${f(S.jit[0],2)} px crudo → ${f(S.jit[1],2)} px filtrado (de ${stage.vh})
filtro     ${f(S.lag)} ms de retraso · mano a ${f(-H.c.z)} cm · tamaño ${f(H.scale,2)}
cámara     ${stage.useVideo?stage.vw+'×'+stage.vh:'—'} · grano ${f(probe.grain*255,1)}/255 · luz ${f(probe.lum,2)} · gravedad ${S.grav?'sensor':'supuesta'}
gesto      abierta ${f(H.open,2)} puño ${f(H.fist,2)} yemas ${f(H.pinch,2)} juntos ${f(H.together,2)} quieta ${f(H.still,1)} s · ${f(H.jerk)} cm/s
brasa      ${m.mode}${m.why?'/'+m.why:''} · ${m.sleeping?'duerme':m.act?m.act.n:'—'} · fuego ${m.stage}/2
           confianza ${f(m.trust,2)} energía ${f(m.energy,2)} miedo ${f(m.fear,2)} curiosidad ${f(m.curio,2)}`;
}
if(DEBUG) window.brasa={S,advance,mind,hands,stage,tracker:()=>tracker,ptr,probe,fire,egg,dragon,U,world,puppets:()=>puppets,THREE};

usePuppets(); document.body.dataset.state='intro'; last=performance.now(); requestAnimationFrame(t=>{ last=t; tick(t); requestAnimationFrame(()=>document.body.classList.add('on')); });
if(mind.mem.born){ $('lead').textContent='Te estaba esperando. Enséñale la palma y volverá a tu mano.'; }
if(ios) $('iosn').hidden=false;
if(!navigator.connection?.saveData) setTimeout(()=>{ if(!pre) preload().catch(()=>{ pre=null; tracker=null; }); },1500);
