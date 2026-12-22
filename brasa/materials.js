// Materiales: piel, ojos, alas. Todos comparten la luz estimada de la escena y
// el recorte de la mano real (los dedos que pasan por delante tapan).
import * as THREE from './vendor/three/three.module.min.js';

export const BONES = 34;
const blank = new THREE.DataTexture(new Uint8Array([0,0,0,0]),1,1); blank.needsUpdate = true;

// Uniforms compartidos por toda la escena
export const U = {
  uRes:{value:new THREE.Vector2(1,1)}, tHand:{value:blank}, tBg:{value:blank}, uBg:{value:new THREE.Vector4(1,1,0,0)},
  uSkin:{value:new THREE.Vector3(.5,.32,.24)}, uOcc:{value:0}, uTime:{value:0},
  uAmb:{value:Array.from({length:6},()=>new THREE.Vector3(.4,.4,.4))}, uKey:{value:new THREE.Vector3(.3,.8,.5)}, uKeyCol:{value:new THREE.Vector3(1,.95,.9)},
  uFire:{value:new THREE.Vector4(0,0,-30,0)}, uFireCol:{value:new THREE.Vector3(1,.42,.1)},
  uFloor:{value:new THREE.Vector4(0,1,0,99)}, uFloorCol:{value:new THREE.Vector3(.4,.25,.18)},
};

export const COMMON = /* glsl */`
precision highp float;
uniform vec2 uRes; uniform sampler2D tHand; uniform sampler2D tBg; uniform vec4 uBg; uniform vec3 uSkin; uniform float uOcc; uniform float uTime;
uniform vec3 uAmb[6]; uniform vec3 uKey; uniform vec3 uKeyCol; uniform vec4 uFire; uniform vec3 uFireCol; uniform vec4 uFloor; uniform vec3 uFloorCol;
vec3 lin(vec3 c){return c*(c*(c*.305306011+.682171111)+.012522878);}
float skinLike(vec3 c){
  float s=c.r+c.g+c.b+.03, q=uSkin.r+uSkin.g+uSkin.b+.03; vec2 d=c.rg/s-uSkin.rg/q; float l=abs(log(s/q));
  return 1.-smoothstep(.055,.13,length(d)+max(0.,l-.9)*.12);
}
// Cuánto tapa la mano real un punto que está a distancia z
float handOcc(float z){
  if(uOcc<.01) return 0.;
  vec2 uv=gl_FragCoord.xy/uRes; vec4 h=texture2D(tHand,uv); if(h.a<.02) return 0.;
  float f=smoothstep(.25,.8,z-h.b); if(f<=0.) return 0.;
  float core=smoothstep(.42,.72,h.a), sk=skinLike(texture2D(tBg,uv*uBg.xy+uBg.zw).rgb);
  return uOcc*f*max(core*mix(.75,1.,sk),sk*smoothstep(.02,.2,h.a));
}
vec3 ambient(vec3 n){ vec3 s=n*n; return s.x*(n.x>0.?uAmb[0]:uAmb[1])+s.y*(n.y>0.?uAmb[2]:uAmb[3])+s.z*(n.z>0.?uAmb[4]:uAmb[5]); }
float floorH(vec3 p){ return dot(uFloor.xyz,p)+uFloor.w; }
vec3 lightAt(vec3 p,vec3 n,float ao,float wrap){
  float h=max(0.,floorH(p)), g=smoothstep(-.1,1.3,h), dn=max(0.,-dot(n,uFloor.xyz)*.5+.5);
  vec3 a=ambient(n)*mix(.35+.35*(1.-dn),1.,g)+uFloorCol*dn*dn*exp(-h*.55)*.8;       // luz rebotada en la palma
  float k=max(0.,(dot(n,uKey)+wrap)/(1.+wrap)); a=a*ao+uKeyCol*k*mix(.55,1.,ao);
  vec3 f=uFire.xyz-p; float d=dot(f,f); a+=uFireCol*uFire.w*max(0.,dot(n,f)/sqrt(d+.01)*.8+.2)/(1.+d*.22)*mix(.6,1.,ao);
  return a;
}`;

export const SKINNING = /* glsl */`
uniform mat4 uB[${BONES}]; uniform mat4 uRoot; attribute vec4 bi; attribute vec4 bw; attribute vec4 col;
mat4 boneM(){ return uB[int(bi.x+.5)]*bw.x+uB[int(bi.y+.5)]*bw.y+uB[int(bi.z+.5)]*bw.z+uB[int(bi.w+.5)]*bw.w; }`;

// Escamas: textura repetible con pendiente (rg), relieve (b) y azar (a)
function scaleTexture(){
  const S=256, N=14, pts=[]; for(let j=0;j<N;j++)for(let i=0;i<N;i++) pts.push([(i+(j%2)*.5+(Math.random()-.5)*.34)/N,(j+.5+(Math.random()-.5)*.34)/N,Math.random()]);
  const h=new Float32Array(S*S), id=new Float32Array(S*S);
  for(let y=0;y<S;y++)for(let x=0;x<S;x++){
    const u=x/S,v=y/S, cj=Math.floor(v*N), ci=Math.floor(u*N); let a=9,b=9,r=0;
    for(let j=-2;j<=2;j++)for(let i=-2;i<=2;i++){ const p=pts[((cj+j+N)%N)*N+(ci+i+N)%N]; let dx=Math.abs(p[0]-u), dy=Math.abs(p[1]-v); dx=Math.min(dx,1-dx); dy=Math.min(dy,1-dy); const d=Math.hypot(dx,dy)*N; if(d<a){b=a;a=d;r=p[2];}else if(d<b) b=d; }
    const e=Math.min(1,(b-a)*2.4); h[y*S+x]=e*(1-a*.35); id[y*S+x]=r;
  }
  const D=new Uint8Array(S*S*4); for(let y=0;y<S;y++)for(let x=0;x<S;x++){ const q=y*S+x, gx=h[y*S+(x+1)%S]-h[y*S+(x+S-1)%S], gy=h[((y+1)%S)*S+x]-h[((y+S-1)%S)*S+x]; D[q*4]=128+gx*200; D[q*4+1]=128+gy*200; D[q*4+2]=h[q]*255; D[q*4+3]=id[q]*255; }
  const t=new THREE.DataTexture(D,S,S); t.wrapS=t.wrapT=THREE.RepeatWrapping; t.minFilter=THREE.LinearMipmapLinearFilter; t.magFilter=THREE.LinearFilter; t.generateMipmaps=true; t.needsUpdate=true; return t;
}
export const SCALES = {value:null};
export const initScales = () => { SCALES.value = scaleTexture(); };

export function skinMaterial(u){
  return new THREE.ShaderMaterial({ uniforms:{...U,tScale:SCALES,...u}, side:THREE.FrontSide,
    vertexShader:SKINNING+/* glsl */`
    varying vec3 vP,vN,vR,vRN; varying vec4 vC;
    void main(){ mat4 m=uRoot*boneM(); vec4 p=m*vec4(position,1.); vP=p.xyz; vN=mat3(m)*normal; vR=position; vRN=normal; vC=col; gl_Position=projectionMatrix*p; }`,
    fragmentShader:COMMON+/* glsl */`
    uniform sampler2D tScale; uniform float uGlow,uThroat,uBlush; varying vec3 vP,vN,vR,vRN; varying vec4 vC;
    void main(){
      float occ=handOcc(-vP.z);
      vec3 N=normalize(vN), V=normalize(-vP), w=pow(abs(normalize(vRN)),vec3(4.)); w/=w.x+w.y+w.z;
      vec3 q=vR*.80; vec4 s=texture2D(tScale,q.zy)*w.x+texture2D(tScale,q.xz)*w.y+texture2D(tScale,q.xy)*w.z;
      vec2 g=s.xy*2.-1.; float belly=smoothstep(.2,.8,vC.x), acc=vC.y, ker=smoothstep(.3,.7,vC.z), hide=(1.-ker)*(1.-acc*.8);
      vec3 T=normalize(cross(N,vec3(.13,.97,.21))), Bt=cross(N,T); N=normalize(N+(T*g.x+Bt*g.y)*.42*hide*(1.-belly*.45));
      float up=normalize(vRN).y*.5+.5, m=texture2D(tScale,vR.xz*.13+vR.y*.07).b;
      vec3 back=mix(vec3(.105,.072,.118),vec3(.036,.032,.058),smoothstep(.35,.95,up)); back*=.72+.5*s.a*.6+.35*m;
      back=mix(back,vec3(.30,.105,.075),.35*smoothstep(.62,.2,up));
      vec3 bel=mix(vec3(.60,.36,.215),vec3(.74,.53,.36),s.b)*(.85+.2*s.a);
      vec3 c=mix(back,bel,belly); c=mix(c,mix(vec3(.60,.12,.045),vec3(.88,.36,.11),.25+up*.5),acc); c=mix(c,vec3(.50,.40,.31)*(.8+.3*m),ker);
      float ton=step(.95,vC.x)*step(.95,vC.y); c=mix(c,vec3(.50,.10,.085),ton); acc*=1.-ton; c*=mix(.66,1.,s.b*hide+(1.-hide));
      vec3 L=lightAt(vP,N,vC.w,.25)*c;
      // cera/membrana: la luz atraviesa las partes finas
      float back2=max(0.,dot(-N,uKey)); L+=uKeyCol*back2*acc*vec3(.75,.17,.05)*.55;
      vec3 F=uFire.xyz-vP; float fd=dot(F,F); L+=uFireCol*uFire.w*max(0.,dot(-N,normalize(F)))*acc*.5/(1.+fd*.25);
      vec3 H=normalize(uKey+V); float nv=max(0.,dot(N,V)), fr=pow(1.-nv,4.);
      L+=uKeyCol*pow(max(0.,dot(N,H)),mix(26.,60.,ker))*mix(.16,.35,ker)*vC.w*(.4+.6*s.b);
      L+=ambient(reflect(-V,N))*(.035+.42*fr)*vC.w*smoothstep(-.2,1.2,floorH(vP));
      vec3 Hf=normalize(normalize(F)+V); L+=uFireCol*uFire.w*pow(max(0.,dot(N,Hf)),24.)*.22/(1.+fd*.22);
      // brasa interior: asoma entre las escamas de la garganta y el pecho
      s.b=mix(s.b,.8,acc); float seam=1.-smoothstep(.12,.62,s.b), th=smoothstep(.25,.75,belly)*smoothstep(-1.4,1.,vR.z);
      L+=vec3(1.,.27,.045)*uGlow*(seam*th*1.6+th*.16)+vec3(1.,.30,.05)*uThroat*th*smoothstep(.2,1.3,vR.z)*(.35+seam);
      L+=vec3(1.,.36,.07)*step(3.02,-vR.z)*smoothstep(3.0,4.3,-vR.z)*(uGlow*1.5+.25)*(.6+seam);
      gl_FragColor=vec4(L*(1.-occ),1.-occ);
    }` });
}

export function wingMaterial(u){
  return new THREE.ShaderMaterial({ uniforms:{...U,...u}, side:THREE.DoubleSide,
    vertexShader:/* glsl */`uniform mat4 uRoot; attribute vec3 w; varying vec3 vP,vN,vW; void main(){ vec4 p=uRoot*vec4(position,1.); vP=p.xyz; vN=mat3(uRoot)*normal; vW=w; gl_Position=projectionMatrix*p; }`,
    fragmentShader:COMMON+/* glsl */`varying vec3 vP,vN,vW;
    void main(){ // vW: x = a lo largo, y = entre dedos, z = 1 si es hueso
      float occ=handOcc(-vP.z); vec3 N=normalize(vN), V=normalize(-vP); if(dot(N,V)<0.) N=-N;
      float vein=smoothstep(.10,.0,abs(fract(vW.x*3.2+vW.y*1.7)-.5)*(.4+vW.y*(1.-vW.y)*4.))*.35, edge=smoothstep(.8,1.,vW.x);
      vec3 mem=mix(vec3(.50,.085,.035),vec3(.92,.36,.10),smoothstep(.1,1.,vW.x))*(1.-vein), c=mix(mem,vec3(.055,.045,.075),vW.z); c=mix(c,c*.45,edge*(1.-vW.z));
      vec3 L=lightAt(vP,N,1.,.4)*c; float t=(1.-vW.z);
      L+=uKeyCol*max(0.,dot(-N,uKey))*mem*t*.95+ambient(-N)*mem*t*.35;
      vec3 F=uFire.xyz-vP; L+=uFireCol*uFire.w*max(0.,dot(-N,normalize(F)))*mem*t/(1.+dot(F,F)*.22);
      vec3 H=normalize(uKey+V); L+=uKeyCol*pow(max(0.,dot(N,H)),30.)*.12;
      gl_FragColor=vec4(L*(1.-occ),1.-occ); }` });
}

export function eyeMaterial(u){
  return new THREE.ShaderMaterial({ uniforms:{...U,...u},
    vertexShader:/* glsl */`uniform mat4 uM; varying vec3 vP,vN,vL,vV; void main(){ vec4 p=uM*vec4(position,1.); vP=p.xyz; vN=normalize(mat3(uM)*normal); vL=normal; vV=normalize(-vP)*mat3(uM); gl_Position=projectionMatrix*p; }`,
    fragmentShader:COMMON+/* glsl */`uniform float uPupil,uSide,uEmber; varying vec3 vP,vN,vL,vV;
    void main(){
      float occ=handOcc(-vP.z); vec3 N=normalize(vN), V=normalize(-vP), n=normalize(vL), v=normalize(vV);
      vec3 r=normalize(n-v*.16*smoothstep(.55,1.,n.z));               // el iris queda hundido tras la córnea
      float a=atan(length(r.xy),r.z), th=atan(r.y,r.x); vec2 pu=r.xy*vec2(1.16,1.); float pa=atan(length(pu),r.z);
      float ir=1.-smoothstep(.80,.87,a), pr=.20+.42*uPupil, pup=1.-smoothstep(pr-.025,pr+.03,pa);
      float fib=sin(th*23.+sin(th*7.)*2.)*.5+.5, t=clamp((a-pr)/(.86-pr),0.,1.);
      vec3 iris=mix(vec3(1.,.70,.17),vec3(.86,.22,.025),smoothstep(.1,.85,t)); iris*=.72+.42*fib*(1.-t)+.35*smoothstep(.3,-.75,r.y); iris*=1.-.75*smoothstep(.72,.98,t);
      vec3 c=mix(vec3(.12,.06,.05),iris,ir); c=mix(c,vec3(.006,.004,.006),pup);
      vec3 L=(lightAt(vP,N,1.,.7)*.8+.10*dot(uAmb[2],vec3(.33)))*c+iris*ir*(1.-pup)*(.05+uEmber*.55);
      L*=mix(.42,1.,smoothstep(.75,.0,n.y));                             // sombra del párpado
      vec3 R=reflect(-V,N); float fr=.04+.5*pow(1.-max(0.,dot(N,V)),4.);
      vec3 env=lin(texture2D(tBg,clamp(vec2(.5)+R.xy*.42,.02,.98)).rgb); L+=env*fr*1.6;
      float k=pow(max(0.,dot(R,normalize(uKey+vec3(0.,.1,.35)))),130.); L+=(uKeyCol+.25)*k*1.5;
      L+=vec3(.75)*dot(uAmb[2]+uAmb[4],vec3(.33))*smoothstep(.115,.075,length(n.xy-vec2(-.24,.36)))*smoothstep(0.,.5,n.z);
      L+=vec3(.25)*dot(uAmb[2]+uAmb[4],vec3(.33))*smoothstep(.05,.0,length(n.xy-vec2(.24,-.32)))*.7;
      vec3 F=normalize(uFire.xyz-vP); L+=uFireCol*uFire.w*pow(max(0.,dot(R,F)),60.)*.8;
      gl_FragColor=vec4(L*(1.-occ),1.-occ);
    }` });
}
