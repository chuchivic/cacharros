// Dedo o ratón. Sin cámara mueve y cierra la mano de mentira; con cámara, el
// dedo sobre la pantalla también acaricia.
import * as THREE from './vendor/three/three.module.min.js';
import { clamp } from './util.js';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
export class Pointer {
  constructor(el,view){ this.el=el; this.view=view; this.touch={on:false,dir:V(0,0,-1)}; this.down=null; this.hover=false; this.dbl=0; this.puppets=null; this.mind=null; this.second=false; this.joinT=0; this.hoverT=0;
    const pos=e=>{ const v=this.view; return V((e.clientX/innerWidth*2-1)*v.tan*v.aspect,-(e.clientY/innerHeight*2-1)*v.tan,-1); };
    el.addEventListener('pointerdown',e=>{ if(this.down) return; try{el.setPointerCapture(e.pointerId);}catch(_){} this.start(pos(e),e); }); el.addEventListener('pointermove',e=>{ const d=pos(e); if(this.down&&e.pointerId!==this.down.id) return; this.hover=e.pointerType==='mouse'; this.hoverT=0; this.move(d,e); });
    const end=e=>{ if(this.down&&e.pointerId===this.down.id) this.end(e); }; el.addEventListener('pointerup',end); el.addEventListener('pointercancel',end); el.addEventListener('pointerleave',()=>{ this.hover=false; if(!this.down) this.touch.on=false; });
    el.addEventListener('wheel',e=>{ if(this.puppets){ e.preventDefault(); const p=this.puppets[0]; p.trot[2]=clamp(p.trot[2]+(e.deltaX||e.deltaY)*.0012,-1.1,1.1); } },{passive:false}); }
  near(d,p,r){ return Math.hypot(d.x*-p.z-p.x,d.y*-p.z-p.y)<r; }
  start(d,e){
    const m=this.mind, P=this.puppets; this.touch.dir.copy(d); const D=this.down={id:e.pointerId,t:0,x:e.clientX,y:e.clientY,d0:d.clone(),k:'none'}; const cz=m.d.pos, live=m.d.group.visible;
    if(live&&['chin','head','back'].some(k=>this.near(d,m.d[k](),k==='chin'?.9:1.35))){ D.k='pet'; this.touch.on=true; return; } if(!P) return;
    const i=[0,1].find(i=>this.hands[i].on&&this.near(d,this.hands[i].c,5.2)), j=[0,1].find(i=>this.hands[i].on&&[8,12,16].some(t=>this.near(d,this.hands[i].J[t],2.4)||this.near(d,this.hands[i].J[t-1],1.6)));
    if(j!==undefined){ D.k='tips'; D.i=j; } else if(i!==undefined){ D.k='palm'; D.i=i; } else D.k='air'; D.p0=[0,1].map(k=>P[k].tpos.clone());
  }
  move(d,e){ const D=this.down; this.touch.dir.copy(d); if(!D){ this.touch.on=this.hover; return; } if(D.k==='pet'||D.k==='none') return; D.moved=D.moved||Math.hypot(e.clientX-D.x,e.clientY-D.y)>10; if(!D.moved) return; if(D.t<.2&&D.k!=='air'&&!D.held) D.k2='drag';
    const i=D.i??(this.second?(d.x>0?1:0):0), p=this.puppets[i], z=-p.tpos.z, v=this.view; p.tpos.x=clamp(D.p0[i].x+(d.x-D.d0.x)*z,-v.tan*v.aspect*z*.9,v.tan*v.aspect*z*.9); p.tpos.y=clamp(D.p0[i].y+(d.y-D.d0.y)*z,-v.tan*z*.9,v.tan*z*.7); }
  end(){ const D=this.down; this.down=null; if(!this.hover) this.touch.on=false; const P=this.puppets; if(!P) return; P.forEach(p=>{ p.close=0; p.gather=0; }); if(D.t<.28&&!D.moved){ if(D.k==='tips'){ P[D.i].join=P[D.i].join?0:1; this.joinT=16; } else if(D.k==='air') this.toggle(); } }
  toggle(){ const m=this.mind; this.second=!this.second; const v=this.view, P=this.puppets, keep=this.second?0:m.hi; this.keep=keep; this.layout(); if(this.second){ P[1].place(v.tan*v.aspect*40+12,-6,P[0].tpos.z); this.hands[1].start(); this.layout(); } }
  layout(){ const v=this.view, P=this.puppets, port=v.aspect<.8; const z=this.second?(port?-50:-38):(this.oz?this.oz:port?-29:-28); if(this.second){ P[0].tpos.set(port?-6.6:-9,port?-3:-2,z); P[1].tpos.set(port?6.6:9,port?-3:-2,z); } else { const k=this.keep||0; P[k].tpos.set(this.ox||0,this.oy??(port?.4:-1.5),z); P[1-k].tpos.set((k?-1:1)*(v.tan*v.aspect*-z+16),-9,z); } }
  update(dt){ const D=this.down, P=this.puppets; if(this.hover){ this.hoverT+=dt; if(this.hoverT>4&&!D) this.touch.on=false; } if(P&&this.joinT>0){ this.joinT-=dt; if(this.joinT<=0) P.forEach(p=>p.join=0); } if(!D) return; D.t+=dt; if(!P||D.k2==='drag') return; if(D.t>.2){ if(D.k==='palm'){ P[D.i].close=1; D.held=1; } else if(D.k==='tips'){ P[D.i].gather=1; P[D.i].join=0; D.held=1; } } }
}
