// Pintado: mano aproximada → fondo (vídeo o mano de mentira) → criatura y fuego → mezcla.
import * as THREE from './vendor/three/three.module.min.js';
import { U, COMMON } from './materials.js';
import { clamp, damp, mix } from './util.js';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
const QUAD=`varying vec2 vU; void main(){ vU=uv; gl_Position=vec4(position.xy,0.,1.); }`;

// Textura de vídeo que sólo se sube cuando se le pide
class FrameTex extends THREE.Texture { constructor(v){ super(v); this.isVideoTexture=true; this.generateMipmaps=false; this.minFilter=this.magFilter=THREE.LinearFilter; this.colorSpace=THREE.NoColorSpace; } update(){} }

export class Stage {
  constructor(canvas){
    const r=this.r=new THREE.WebGLRenderer({canvas,antialias:false,alpha:false,depth:false,stencil:false,powerPreference:'high-performance'}); r.outputColorSpace=THREE.LinearSRGBColorSpace; r.autoClear=false; r.debug.checkShaderErrors=!!location.search.includes('debug');
    this.scene=new THREE.Scene(); this.back=new THREE.Scene(); this.cam=new THREE.PerspectiveCamera(50,1,1,300); this.flat=new THREE.OrthographicCamera(-1,1,1,-1,0,1); this.q=1; this.levels=[[1,4,.5],[.8,4,.5],[.66,2,.5],[.52,2,.45],[.42,0,.4]]; this.level=1; this.ms=16; this.hold=2.5; this.view={tan:.46,aspect:1};
    this.spheres=Array.from({length:10},()=>new THREE.Vector4(0,0,99,0)); this.useVideo=false; this.sky=0;
    const bd=new THREE.Mesh(new THREE.PlaneGeometry(2,2),this.bdm=new THREE.ShaderMaterial({depthTest:false,depthWrite:false,uniforms:{uA:{value:1},uTime:U.uTime},vertexShader:QUAD,fragmentShader:`precision highp float; varying vec2 vU; uniform float uA,uTime; float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
      void main(){ vec2 u=vec2((vU.x-.5)*uA,vU.y-.5); vec3 c=mix(vec3(.085,.022,.016),vec3(.010,.016,.030),smoothstep(-.55,.38,u.y+.25*u.x)); c+=vec3(.40,.105,.022)*exp(-3.4*length((u-vec2(.42*uA,-.42))*vec2(.8,1.2))); c+=vec3(.055,.085,.115)*exp(-3.6*length((u-vec2(-.42*uA,.48))*vec2(.7,1.)));
        for(int i=0;i<16;i++){ float f=float(i); vec2 p=vec2((h(vec2(f,1.))-.5)*uA*1.15,h(vec2(f,2.))*.62-.52); p.x+=.012*sin(uTime*.2+f); float r=mix(.018,.062,h(vec2(f,3.))), d=length(u-p); float k=smoothstep(r,r*.86,d)*(.55+.45*smoothstep(.4*r,r,d))*(.55+.45*sin(uTime*(.5+h(vec2(f,4.)))+f*2.)); c+=mix(vec3(.62,.20,.045),vec3(.70,.40,.16),h(vec2(f,5.)))*k*.26*smoothstep(.35,-.35,p.y-.05); }
        c*=1.-.45*dot(u/vec2(uA,1.),u/vec2(uA,1.))*2.; c+=(h(gl_FragCoord.xy+fract(uTime)*7.)-.5)*.006; gl_FragColor=vec4(pow(max(c,0.),vec3(1./2.2)),1.); }`})); bd.renderOrder=-10; bd.frustumCulled=false; this.back.add(bd);
    this.cu={tScene:{value:null},uSph:{value:this.spheres},uTan:{value:new THREE.Vector2()},uGrain:{value:.012},uGT:{value:0},uHR:{value:new THREE.Vector2(100,100)},uVid:{value:new THREE.Vector2(1280,720)},uE:{value:V(.5,.5,.5)},uSh:{value:1},uShD:{value:V(0,1,0)},uFade:{value:0},uFlash:{value:0},uDbg:{value:0}};
    this.comp=new THREE.Mesh(new THREE.PlaneGeometry(2,2),new THREE.ShaderMaterial({depthTest:false,depthWrite:false,uniforms:{...U,...this.cu},vertexShader:QUAD,fragmentShader:COMMON+`
      varying vec2 vU; uniform sampler2D tScene; uniform vec4 uSph[10]; uniform vec2 uTan,uVid,uHR; uniform float uGrain,uGT,uSh,uFade,uFlash,uDbg; uniform vec3 uE,uShD;
      float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);} float vn(vec2 p){vec2 i=floor(p),f=fract(p);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y)-.5;}
      vec3 enc(vec3 c){ c=clamp(c,0.,1.); return mix(c*12.92,1.055*pow(c,vec3(1./2.4))-.055,step(.0031308,c)); }
      void main(){
        vec2 b=vU*uBg.xy+uBg.zw; vec3 raw=texture2D(tBg,b).rgb, v=lin(raw); vec4 s=texture2D(tScene,vU);
        vec2 e=1.5/uHR; vec4 h=texture2D(tHand,vU), h1=texture2D(tHand,vU+e), h3=texture2D(tHand,vU-e), h4=texture2D(tHand,vU+vec2(e.x,-e.y)), h5=texture2D(tHand,vU+vec2(-e.x,e.y));
        float m=smoothstep(.02,.4,h.a)*uOcc; vec3 E=max(uE,vec3(.02)), alb=clamp(v/E,0.,.95); vec3 ray=vec3((vU*2.-1.)*uTan,-1.);
        if(m>.001){
          vec4 w=vec4(h1.a,h3.a,h4.a,h5.a)*step(.02,vec4(h1.a,h3.a,h4.a,h5.a)); float ws=h.a*2.+dot(w,vec4(1.)); vec2 nn=(h.xy*h.a*2.+h1.xy*w.x+h3.xy*w.y+h4.xy*w.z+h5.xy*w.w)/max(ws,1e-3); float dd=(h.b*h.a*2.+h1.b*w.x+h3.b*w.y+h4.b*w.z+h5.b*w.w)/max(ws,1e-3);
          vec3 N=normalize(vec3(nn,sqrt(max(.05,1.-dot(nn,nn))))), P=ray*dd; float hand=m*max(skinLike(raw),.3*smoothstep(.5,.8,h.a)), ao=0., sh=0.;
          for(int i=0;i<10;i++){ vec4 q=uSph[i]; if(q.w<=0.) continue; vec3 d=q.xyz-P; float l2=dot(d,d), l=sqrt(l2), r=q.w; float nd=clamp(dot(N,d)/l*.65+.35,0.,1.); ao+=nd*r*r/(l2+r*r*.35)*1.15; float t=dot(d,uShD); if(t>0.){ float pd=sqrt(max(0.,l2-t*t)), so=.25+t*.30; sh=max(sh,(1.-smoothstep(r-so*.6,r+so,pd))/(1.+t*.10)); } }
          float k=1.-(1.-min(.84,ao*ao*1.1+ao*.85))*(1.-sh*.58*uSh); k*=hand*uSh; v*=pow(vec3(1.-k),vec3(.80,1.04,1.10));
          vec3 L=uFire.xyz-P; float d2=dot(L,L), lam=max(0.,(dot(N,L)/sqrt(d2+.01)+.35)/1.35); v+=alb*uFireCol*uFire.w*lam*hand*.62/(1.+d2*.045);
        }
        { vec3 L=uFire.xyz-ray*(-uFire.z+5.); float d2=dot(L,L); v+=alb*uFireCol*uFire.w*.16*(1.-m)/(1.+d2*.012); }
        float a=clamp(s.a,0.,1.); vec3 sc=max(s.rgb,0.); { float mx=max(sc.r,max(sc.g,sc.b)); if(mx>.7) sc*=(.7+(1.-exp(-(mx-.7)*.8))*.42)/mx; sc+=vec3(.10,.07,.03)*max(0.,mx-2.2); }
        vec3 c=enc(v*(1.-a)+sc); c=mix(raw,c,step(1e-4,abs(dot(c-enc(lin(raw)),vec3(1.)))+a));
        vec2 g=b*uVid/1.35+uGT*vec2(37.,91.); float L0=dot(c,vec3(.3,.6,.1)), ga=uGrain*2.6*a*mix(1.25,.6,L0); c+=(vn(g)*vec3(.9)+vec3(vn(g*.6+9.),vn(g*.6+31.),vn(g*.6+57.))*.55)*ga;
        if(uDbg>.5&&m>0.) c=mix(c,vec3(h.xy*.5+.5,1.),.30);
        c=mix(c,vec3(.075,.035,.04),uFade); c=mix(c,vec3(1.,.97,.92),uFlash); gl_FragColor=vec4(c,1.); }`})); this.comp.frustumCulled=false; this.cs=new THREE.Scene(); this.cs.add(this.comp);
    this.frames=[]; this.cur=null; this.vw=1280; this.vh=720; this.mirror=false; this.focal=1; this.resize();
  }
  setVideo(v,mirror){ this.frames.forEach(f=>f.dispose()); this.frames=[0,1,2].map(()=>new FrameTex(v)); this.cur=null; this.mirror=mirror; this.useVideo=true; this.video=v; this.size(); }
  size(){ const v=this.video; if(!v||!v.videoWidth) return; if(v.videoWidth!==this.vw||v.videoHeight!==this.vh||v.width!==v.videoWidth){ this.vw=v.width=v.videoWidth; this.vh=v.height=v.videoHeight; this.frames.forEach(f=>f.dispose()); } this.resize(); }
  upload(i){ const t=this.frames[i]; t.needsUpdate=true; this.r.initTexture(t); return t; }
  show(i){ this.cur=this.frames[i]; this.cu.uGT.value=(this.cu.uGT.value+1)%64; }
  resize(px){
    const w=innerWidth,h=innerHeight,[sc,sa,hs]=this.levels[this.level], dpr=px||Math.min(devicePixelRatio||1,this.level>2?1.25:this.level>1?1.5:2); this.r.setPixelRatio(dpr); this.r.setSize(w,h,false); const A=this.view.aspect=w/h; let fw=1,fh=1;
    if(this.useVideo){ const va=this.vw/this.vh; this.focal=.77*Math.max(this.vw,this.vh)/this.vh; if(A>va) fh=va/A; else fw=A/va; this.view.tan=.5*fh/this.focal; } else this.view.tan=A<.8?.50:.42;
    U.uBg.value.set(this.useVideo&&this.mirror?-fw:fw,fh,this.useVideo&&this.mirror?1-(1-fw)/2:(1-fw)/2,(1-fh)/2); this.cu.uVid.value.set(this.useVideo?this.vw:w*1.2,this.useVideo?this.vh:h*1.2);
    this.cam.fov=2*Math.atan(this.view.tan)*180/Math.PI; this.cam.aspect=A; this.cam.updateProjectionMatrix(); this.cu.uTan.value.set(this.view.tan*A,this.view.tan); this.bdm.uniforms.uA.value=A;
    let rw=w*dpr*sc,rh=h*dpr*sc; const mx=px?4096:1500; const k=Math.min(1,mx/Math.max(rw,rh)); rw=Math.max(2,Math.round(rw*k)); rh=Math.max(2,Math.round(rh*k)); const T=(a,b,o)=>new THREE.WebGLRenderTarget(a,b,{minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter,generateMipmaps:false,...o});
    if(this.rt&&this.rt.width===rw&&this.rt.height===rh&&this.rt.samples===sa) return; this.rt&&(this.rt.dispose(),this.hrt.dispose(),this.brt.dispose());
    this.rt=T(rw,rh,{type:THREE.HalfFloatType,samples:sa}); this.hrt=T(Math.max(2,Math.round(rw*hs)),Math.max(2,Math.round(rh*hs)),{type:THREE.HalfFloatType}); this.brt=T(rw,rh,{samples:sa,colorSpace:THREE.NoColorSpace}); U.uRes.value.set(rw,rh); this.cu.uHR.value.set(this.hrt.width,this.hrt.height);
  }
  // Calidad automática: mide el intervalo real entre fotogramas
  adapt(dt){ if(dt>.25||document.hidden) return; this.ms+=(dt*1000-this.ms)*.04; this.hold-=dt; if(this.hold>0) return; if(this.ms>21.5&&this.level<4){ this.level++; this.hold=2.5; this.last=performance.now(); this.resize(); } else if(this.ms<17.4&&this.level>0&&performance.now()-(this.last||0)>25e3){ this.level--; this.hold=3; this.last=performance.now(); this.resize(); } }
  render(proxy,toScreen=true){
    const r=this.r, on=U.uOcc.value>.01; r.setRenderTarget(this.hrt); r.setClearColor(0x000000,0); r.clear(); if(on) r.render(proxy.scene,this.cam);
    if(!this.useVideo||!this.cur){ r.setRenderTarget(this.brt); r.setClearColor(0x120a0d,1); r.clear(); r.render(this.back,this.cam); U.tBg.value=this.brt.texture; } else U.tBg.value=this.cur;
    U.tHand.value=this.hrt.texture; r.setRenderTarget(this.rt); r.setClearColor(0x000000,0); r.clear(); r.render(this.scene,this.cam); this.cu.tScene.value=this.rt.texture; r.setRenderTarget(null); r.render(this.cs,this.flat);
  }
}

// Mira el vídeo en miniatura: color y dirección de la luz, tono de la piel y grano
export class LightProbe {
  constructor(stage){ this.s=stage; this.c=document.createElement('canvas'); this.x=this.c.getContext('2d',{willReadFrequently:true}); this.g=document.createElement('canvas'); this.g.width=this.g.height=32; this.gx=this.g.getContext('2d',{willReadFrequently:true}); this.n=0; this.prev=null; this.grain=.012; this.lum=.3; this.first=true; this.t={amb:Array.from({length:6},()=>V(.3,.3,.3)),key:V(-.35,.8,.5).normalize(),kc:V(1,.9,.8),skin:V(.6,.42,.34),E:V(.6,.6,.6)}; }
  studio(){ const a=[[.30,.17,.13],[.17,.18,.23],[.30,.31,.38],[.25,.12,.08],[.34,.27,.25],[.16,.09,.08]]; a.forEach((q,i)=>this.t.amb[i].set(...q)); this.t.key.set(-.35,.8,.5).normalize(); this.t.kc.set(1.18,1.0,.82); this.t.skin.set(.80,.60,.50); this.t.E.set(.85,.75,.68); this.grain=.006; this.ease(1); }
  frame(src,w,h,hands,mirror){
    this.n++; const v=this.s.video; if(this.n%40<2&&v){ const x=(this.s.vw-32)>>1,y=(this.s.vh-32)>>1; this.gx.drawImage(v,x,y,32,32,0,0,32,32); const d=this.gx.getImageData(0,0,32,32).data; if(this.n%40===1&&this.prev){ const L=[]; for(let i=0;i<d.length;i+=4) L.push(Math.abs(d[i+1]-this.prev[i+1])); L.sort((a,b)=>a-b); const q=L[L.length*.5|0]+.5*(L[L.length*.7|0]-L[L.length*.5|0]); const s=clamp(q/255*1.05,.003,.05); this.grain=s<this.grain?mix(this.grain,s,.5):mix(this.grain,s,.12); this.prev=null; } else this.prev=d; }
    if(this.n%5!==1) return; const W=32,H=Math.max(8,Math.round(32*h/w)); if(this.c.width!==W||this.c.height!==H){ this.c.width=W; this.c.height=H; } this.x.drawImage(src,0,0,W,H); const D=this.x.getImageData(0,0,W,H).data, lin=i=>Math.pow(D[i]/255,2.2);
    const S=Array.from({length:5},()=>[0,0,0,0]), add=(q,i,w)=>{ q[0]+=lin(i)*w; q[1]+=lin(i+1)*w; q[2]+=lin(i+2)*w; q[3]+=w; }; let hi=[0,0,0,0], gx=0,gy=0,gs=0;
    for(let y=0;y<H;y++)for(let x=0;x<W;x++){ const i=(y*W+x)*4, u=x/(W-1),t=1-y/(H-1), l=.3*lin(i)+.6*lin(i+1)+.1*lin(i+2); add(S[0],i,u*u*u); add(S[1],i,(1-u)**3); add(S[2],i,t**3); add(S[3],i,(1-t)**3); add(S[4],i,1); gx+=(u-.5)*l; gy+=(t-.5)*l; gs+=l; add(hi,i,l*l*l+1e-6); }
    const av=q=>V(q[0]/q[3],q[1]/q[3],q[2]/q[3]), all=av(S[4]), lum=all.x*.3+all.y*.6+all.z*.1; this.lum=lum; const sk=V(); let n=0;
    for(const K of hands) if(K.on&&K.lost<.1) for(const j of [0,9,13,-1]){ const p=j<0?K.c:K.J[j], f=this.s.focal, a=this.s.vw/this.s.vh, u=.5+p.x/-p.z*f/a, t=.5-p.y/-p.z*f; const X=Math.round(u*(W-1)),Y=Math.round(t*(H-1)); if(X>=0&&X<W&&Y>=0&&Y<H){ const i=(Y*W+X)*4; sk.x+=D[i];sk.y+=D[i+1];sk.z+=D[i+2]; n++; } }
    const T=this.t; let E=lum/.24; if(n){ sk.divideScalar(n*255); if(sk.x>sk.z*.9) T.skin.copy(sk); const sl=Math.pow(sk.y,2.2)*.6+Math.pow(sk.x,2.2)*.4; E=mix(E,clamp(sl/.30,E*.5,E*2.2),.6); } E=clamp(E,.05,1.7); const ch=all.clone().divideScalar(lum+.01).lerp(V(1,1,1),.45); const am=E*.62;
    [0,1,2,3].forEach(k=>T.amb[k].copy(av(S[k]).divideScalar(lum+.02).clampScalar(.35,2.2)).multiplyScalar(am)); T.amb[4].copy(ch).multiplyScalar(am*.95); T.amb[5].copy(ch).multiplyScalar(am*.6); T.amb[2].multiplyScalar(1.18); T.amb[3].multiplyScalar(.75);
    const k=1/(gs+.01); T.key.set(clamp(gx*k*7,-1,1),clamp(.75+gy*k*5,.15,1.4),.62).addScaledVector(this.up||V(0,1,0),.35).normalize(); const hc=av(hi), hl=hc.x*.3+hc.y*.6+hc.z*.1+.01; T.kc.copy(hc).divideScalar(hl).lerp(V(1,1,1),.4).multiplyScalar(E*.85); T.E.copy(ch).multiplyScalar(E); if(this.first){ this.first=false; this.ease(1); }
  }
  ease(k){ const T=this.t; T.amb.forEach((a,i)=>U.uAmb.value[i].lerp(a,k)); U.uKey.value.lerp(T.key,k).normalize(); U.uKeyCol.value.lerp(T.kc,k); U.uSkin.value.lerp(T.skin,k); this.s.cu.uE.value.lerp(T.E,k); U.uFloorCol.value.copy(V(Math.pow(U.uSkin.value.x,2.2),Math.pow(U.uSkin.value.y,2.2),Math.pow(U.uSkin.value.z,2.2))).multiplyScalar(.9); this.s.cu.uShD.value.copy(U.uKey.value); this.s.cu.uGrain.value=this.grain; }
}
