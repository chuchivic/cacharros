// El plató: luces, mesa, cámara con profundidad de campo y calidad que se adapta al equipo.
import * as THREE from '../lib/three.module.min.js';

export const FONDO = new THREE.Color(0xe4571f);
const TAU = Math.PI * 2;

// Sombra de caja de luz: la penumbra crece con la distancia entre la pieza y la superficie, como en un plató.
THREE.ShaderChunk.shadowmap_pars_fragment = THREE.ShaderChunk.shadowmap_pars_fragment
  .replace('float getShadow( sampler2D shadowMap', 'float gSombra = -1.;\n\tfloat getShadow( sampler2D shadowMap')
  .replace(/float shadow = 1\.0;\s*shadowCoord\.xyz/, 'if( gSombra >= 0. ) return gSombra;\n\t\tvec3 sdx=dFdx(shadowCoord.xyz), sdy=dFdy(shadowCoord.xyz); float sdet=sdx.x*sdy.y-sdx.y*sdy.x; vec2 plano=abs(sdet)<1e-14?vec2(0.):clamp(vec2(sdy.y*sdx.z-sdx.y*sdy.z, sdx.x*sdy.z-sdy.x*sdx.z)/sdet,-2.5,2.5);\n\t\tfloat shadow = 1.0;\n\t\tshadowCoord.xyz')
  .replace('return mix( 1.0, shadow, shadowIntensity );', 'gSombra = mix( 1.0, shadow, shadowIntensity ); return gSombra;')
  .replace('#if defined( SHADOWMAP_TYPE_PCF )', `#if defined( SHADOWMAP_TYPE_PCF )
      { float g = fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))))*6.2832; float zr = shadowCoord.z, zb = 0., nb = 0.;
        float busca = shadowRadius*.09;
        for(int i=0;i<12;i++){ float r=sqrt((float(i)+.5)/12.), a=g+float(i)*2.39996323; vec2 o=vec2(cos(a),sin(a))*r*busca; float d=unpackRGBAToDepth(texture2D(shadowMap,shadowCoord.xy+o)); if(d<zr+min(0.,dot(plano,o))-.0007){ zb+=d; nb+=1.; } }
        if(nb>.5){ float pen = clamp((zr-zb/nb)*shadowRadius, 1.2/shadowMapSize.x, busca*1.3); shadow=0.;
          for(int i=0;i<16;i++){ float r=sqrt((float(i)+.5)/16.), a=g+float(i)*2.39996323; vec2 o=vec2(cos(a),sin(a))*r*pen; shadow+=texture2DCompare(shadowMap,shadowCoord.xy+o,zr+dot(plano,o)-.0004); } shadow/=16.; shadow=mix(1.,shadow,min(1.,nb/4.)); } }
    #elif defined( CUARZO_NUNCA )`);

// Entorno de estudio pintado a mano en alta gama dinámica: cajas de luz grandes, tiras laterales y banderas negras
function entorno(renderer) {
  const W = 512, H = 256, d = new Float32Array(W * H * 4), s = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  // el reloj mira a +z; se describe cada luz por dirección, tamaño y borde
  const luces = [
    { d: [-0.74, 0.70, 0.36], u: 0.60, v: 0.34, b: 0.15, c: [3.4, 3.35, 3.25] },     // caja principal, arriba a la izquierda
    { d: [0.86, 0.12, 0.45], u: 0.16, v: 0.85, b: 0.08, c: [3.9, 4.1, 4.5] },      // tira fría a la derecha
    { d: [-0.95, -0.25, 0.12], u: 0.12, v: 0.7, b: 0.07, c: [3.2, 3.0, 2.7] },     // contra izquierda
    { d: [0.18, -0.86, 0.42], u: 0.7, v: 0.13, b: 0.1, c: [2.6, 2.35, 2.0] },      // rebote cálido inferior
    { d: [0.32, 0.28, 0.92], u: 0.20, v: 0.12, b: 0.12, c: [1.0, 1.0, 1.0] },      // relleno alto
  ].map(l => { const n = new THREE.Vector3(...l.d).normalize(), r = new THREE.Vector3(0, 0, 1).cross(n).normalize(), t = n.clone().cross(r); return { ...l, n, r, t }; });
  const v = new THREE.Vector3();
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const ph = (i + 0.5) / W * TAU - Math.PI, th = (0.5 - (j + 0.5) / H) * Math.PI;
    v.set(Math.cos(th) * Math.cos(ph), Math.sin(th), Math.cos(th) * Math.sin(ph));
    const arriba = v.z, g = s(-0.62, 0.55, -0.62 * v.x + 0.66 * v.y - 0.12), base = 0.13 + s(-0.1, 0.9, arriba) * (0.10 + 0.86 * g * g) - 0.06 * s(0.55, 0.95, v.y) * (1 - s(0.4, 0.8, arriba));
    let c = [base * 1.0, base * 0.99, base * 0.965];
    if (arriba < -0.1) c = [0.62, 0.20, 0.07].map(q => q * (0.5 + 0.5 * s(-1, -0.1, arriba)));
    for (const l of luces) { const k = v.dot(l.n); if (k <= 0) continue; const a = Math.abs(v.dot(l.r) / k), b = Math.abs(v.dot(l.t) / k), m = (1 - s(l.u - l.b, l.u + l.b, a)) * (1 - s(l.v - l.b, l.v + l.b, b)) * (0.8 + 0.2 * (v.dot(l.t) / k / l.v)); for (let q = 0; q < 3; q++) c[q] += l.c[q] * m; }
    const o = ((H - 1 - j) * W + i) * 4; d[o] = c[0]; d[o + 1] = c[1]; d[o + 2] = c[2]; d[o + 3] = 1;
  }
  const t = new THREE.DataTexture(d, W, H, THREE.RGBAFormat, THREE.FloatType); t.mapping = THREE.EquirectangularReflectionMapping; t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true;
  const p = new THREE.PMREMGenerator(renderer), e = p.fromEquirectangular(t).texture; p.dispose(); t.dispose(); return e;
}

const VS = `varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }`;
const PROF = /* glsl */`
uniform sampler2D tZ; uniform vec2 uCam; uniform float uFoco, uApert;
float ejeZ(vec2 u){ float z=texture2D(tZ,u).x*2.-1.; return 2.*uCam.x*uCam.y/(uCam.y+uCam.x-z*(uCam.y-uCam.x)); }
float coc(float z){ return clamp((z-uFoco)/z*uApert,-1.,1.); }`;

export class Estudio {
  constructor(canvas) {
    const r = this.r = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', stencil: false, depth: false });
    r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; r.info.autoReset = false; r.toneMapping = THREE.NoToneMapping; r.outputColorSpace = THREE.LinearSRGBColorSpace;
    this.esc = new THREE.Scene(); this.esc.background = FONDO.clone().multiplyScalar(0.74); this.esc.environment = entorno(r);
    this.cam = new THREE.PerspectiveCamera(26, 1, 1, 900); this.cam.up.set(0, 1, 0);
    const L = this.luz = new THREE.DirectionalLight(0xfff4e6, 1.25); L.position.set(-34, 46, 70); L.castShadow = true; L.shadow.bias = -0.0004; L.shadow.normalBias = 0.04;
    this.esc.add(L, L.target);
    // mesa: el color del fondo y solo la sombra encima
    const mesa = this.mesa = new THREE.Mesh(new THREE.PlaneGeometry(900, 900), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1 }));
    mesa.material.onBeforeCompile = s => {
      s.uniforms.uF = { value: FONDO }; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vQ;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvQ=position.xy;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uF; varying vec2 vQ;').replace('#include <shadowmap_pars_fragment>', '#include <shadowmap_pars_fragment>\n#include <shadowmask_pars_fragment>')
        .replace('#include <opaque_fragment>', `float so=getShadowMask(); float r=length(vQ-vec2(-22.,30.))/150.; vec3 c=uF*mix(1.10,.74,smoothstep(0.,1.,r)); float oc=1.-.30*exp(-pow(length(vQ)/23.,4.)); outgoingLight=c*mix(vec3(.44,.38,.36),vec3(1.),so)*oc; #include <opaque_fragment>`.replace('; #include', ';\n#include'));
    };
    mesa.position.z = -7.5; mesa.receiveShadow = true; this.esc.add(mesa); mesa.raycast = () => { };
    this.tam = [1, 1]; this.dpr = 1; this.foco = 60; this.apertura = 0; this.nivel = 3; this.exp = 1; this.montarPost(); this.ponerNivel(3);
  }
  montarPost() {
    const op = { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter };
    this.rtB = new THREE.WebGLRenderTarget(1, 1, op); this.rtC = new THREE.WebGLRenderTarget(1, 1, op); this.rtO = new THREE.WebGLRenderTarget(1, 1, { ...op, type: THREE.UnsignedByteType });
    this.u = { tC: { value: null }, tZ: { value: null }, tB: { value: null }, tO: { value: null }, uPx: { value: new THREE.Vector2() }, uCam: { value: new THREE.Vector2(1, 900) }, uFoco: { value: 60 }, uApert: { value: 0 }, uRad: { value: 10 }, uTan: { value: new THREE.Vector2() }, uDof: { value: 1 }, uAo: { value: 1 }, uExp: { value: 1 }, uT: { value: 0 } };
    const mat = (fs, def = {}) => new THREE.ShaderMaterial({ uniforms: this.u, vertexShader: VS, fragmentShader: fs, defines: def, depthTest: false, depthWrite: false });
    // 1 · mitad de resolución, con el círculo de confusión en alfa
    this.mPre = mat(`varying vec2 vUv; uniform sampler2D tC; uniform vec2 uPx; ${PROF}
      void main(){ vec3 c=vec3(0.); float k=0.; for(int i=0;i<4;i++){ vec2 o=vec2(float(i&1)-.5,float(i>>1)-.5)*uPx; vec3 s=min(texture2D(tC,vUv+o).rgb,vec3(14.)); c+=s; }
        float a=coc(ejeZ(vUv-uPx*.5)),b=coc(ejeZ(vUv+uPx*.5)); k=min(a,b)<0.?min(a,b):max(a,b); gl_FragColor=vec4(c*.25,k); }`);
    // 2 · desenfoque por disco: cada muestra solo aporta si su propio círculo la alcanza
    this.mDof = mat(`varying vec2 vUv; uniform sampler2D tB; uniform vec2 uPx; uniform float uRad;
      void main(){ vec4 c0=texture2D(tB,vUv); vec3 s=c0.rgb; float w=1.; float R=uRad;
        for(int i=1;i<TOMAS;i++){ float fi=float(i),r=sqrt(fi/float(TOMAS)); float a=fi*2.39996323; vec2 o=vec2(cos(a),sin(a))*r*R*uPx;
          vec4 q=texture2D(tB,vUv+o); float cq=abs(q.a); if(q.a>c0.a) cq=min(cq,abs(c0.a)*1.3+.02); float k=smoothstep(r-.12,r+.12,cq); s+=mix(s/w,q.rgb,k); w+=1.; }
        gl_FragColor=vec4(s/w,c0.a); }`, { TOMAS: 40 });
    // 3 · oclusión ambiental a partir de la profundidad
    this.mAo = mat(`varying vec2 vUv; uniform vec2 uPx,uTan; ${PROF}
      vec3 vp(vec2 u){ u=(floor(u/uPx+.25)+.5)*uPx; float z=ejeZ(u); return vec3((u*2.-1.)*uTan*z,-z); }
      void main(){ vec3 p=vp(vUv); if(-p.z>uCam.y*.6){ gl_FragColor=vec4(1.); return; }
        vec2 e=uPx*1.; vec3 dx1=vp(vUv+vec2(e.x,0.))-p,dx2=p-vp(vUv-vec2(e.x,0.)),dy1=vp(vUv+vec2(0.,e.y))-p,dy2=p-vp(vUv-vec2(0.,e.y));
        vec3 n=normalize(cross(abs(dx1.z)<abs(dx2.z)?dx1:dx2,abs(dy1.z)<abs(dy2.z)?dy1:dy2));
        float g=fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))))*6.2832; float o=0.; float R=1.5; float rs=min(R/(-p.z*uTan.y)*.5,.12);
        for(int i=0;i<TOMAS;i++){ float r=(float(i)+.5)/float(TOMAS); float a=g+float(i)*2.39996323; vec2 q=vUv+vec2(cos(a)*uTan.y/uTan.x,sin(a))*r*r*rs+vec2(0.); vec3 v=vp(q)-p; float d2=dot(v,v); float vn=dot(v,n)-.015*(-p.z)*.02; o+=max(0.,vn/sqrt(d2+.002))*max(0.,1.-d2/(R*R)); }
        gl_FragColor=vec4(vec3(clamp(1.-o*2.1/float(TOMAS),0.,1.)),1.); }`, { TOMAS: 14 });
    // 4 · composición: oclusión, desenfoque, revelado neutro para producto, viñeta y grano
    this.mFin = mat(`varying vec2 vUv; uniform sampler2D tC,tB,tO; uniform vec2 uPx; uniform float uDof,uAo,uExp,uT; ${PROF}
      vec3 neutro(vec3 c){ const float S=.8-.04,D=.15; float x=min(c.r,min(c.g,c.b)); float o=x<.08?x-6.25*x*x:.04; c-=o; float p=max(c.r,max(c.g,c.b)); if(p<S) return c; float d=1.-S; float np=1.-d*d/(p+d-S); c*=np/p; float g=1.-1./(D*(p-np)+1.); return mix(c,vec3(np),g); }
      float h(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
      void main(){ vec3 c=texture2D(tC,vUv).rgb; float z=ejeZ(vUv);
        if(uAo>0.){ float o=0.,w=0.; for(int j=-1;j<=2;j++) for(int i=-1;i<=2;i++){ vec2 q=vUv+(vec2(float(i),float(j))-.5)*uPx*2.; float k=1./(.02+abs(ejeZ(q)-z)); o+=texture2D(tO,q).r*k; w+=k; } o/=w; c*=mix(vec3(1.),mix(vec3(.16,.14,.13),vec3(1.),o),uAo); }
        if(uDof>0.){ vec4 b=texture2D(tB,vUv); float k=max(smoothstep(.035,.16,abs(coc(z))),smoothstep(.05,.22,-b.a)); c=mix(c,b.rgb,k*uDof); }
        c*=uExp; vec2 q=vUv-.5; c*=1.-dot(q,q)*.42; c=neutro(c); c=mix(c*12.92,1.055*pow(max(c,vec3(1e-5)),vec3(1./2.4))-.055,step(.0031308,c)); c=mix(c,c*c*(3.-2.*c),.16);
        c+=(h(gl_FragCoord.xy+uT)-.5)*.014; gl_FragColor=vec4(c,1.); }`);
    this.qE = new THREE.Scene(); this.q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.mFin); this.q.frustumCulled = false; this.qE.add(this.q); this.qC = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  }
  // 0 móvil justo … 4 sobrado
  ponerNivel(n) {
    n = this.nivel = Math.max(0, Math.min(4, n));
    const dprs = [0.8, 1, 1.35, 1.75, 2], sm = [1024, 1024, 2048, 2048, 4096][n];
    this.dprMax = dprs[n]; this.conAo = n >= 2; this.conDof = n >= 1; this.muestras = n >= 1 ? 4 : 2;
    const t = [16, 18, 28, 40, 56][n]; if (this.mDof.defines.TOMAS !== t) { this.mDof.defines.TOMAS = t; this.mDof.needsUpdate = true; }
    const a = n >= 4 ? 18 : 11; if (this.mAo.defines.TOMAS !== a) { this.mAo.defines.TOMAS = a; this.mAo.needsUpdate = true; }
    if (this.luz.shadow.mapSize.x !== sm) { this.luz.shadow.mapSize.set(sm, sm); this.luz.shadow.map?.dispose(); this.luz.shadow.map = null; }
    this.medir(true);
  }
  medir(fuerza) {
    const w = innerWidth, h = innerHeight, d = this.forzarDpr || Math.min(devicePixelRatio || 1, this.dprMax);
    if (!fuerza && w === this.tam[0] && h === this.tam[1] && d === this.dpr) return;
    this.tam = [w, h]; this.dpr = d; this.r.setPixelRatio(d); this.r.setSize(w, h, false);
    const W = Math.floor(w * d), H = Math.floor(h * d);
    this.rtA?.dispose(); this.rtA?.depthTexture?.dispose();
    this.rtA = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: this.muestras, depthTexture: new THREE.DepthTexture(W, H, THREE.UnsignedIntType) });
    for (const t of [this.rtB, this.rtC, this.rtO]) t.setSize(Math.ceil(W / 2), Math.ceil(H / 2));
    this.cam.aspect = w / h; this.cam.updateProjectionMatrix(); this.u.uPx.value.set(1 / W, 1 / H);
  }
  sombra(cx, cy, cz, radio) {
    const s = this.luz.shadow.camera, L = this.luz; L.target.position.set(cx, cy, cz); L.position.set(cx - 34, cy + 46, cz + 78);
    if (Math.abs((this.rs || 0) - radio) > 0.01) { this.rs = radio; s.left = s.bottom = -radio; s.right = s.top = radio; s.near = 10; s.far = 220; s.updateProjectionMatrix(); L.shadow.radius = (s.far - s.near) * 0.20 / (2 * radio); }
  }
  pinta() {
    const { r, u, cam } = this; r.info.reset();
    r.setRenderTarget(this.rtA); r.render(this.esc, cam);
    u.tC.value = this.rtA.texture; u.tZ.value = this.rtA.depthTexture; u.uCam.value.set(cam.near, cam.far); u.uFoco.value = this.foco; u.uTan.value.set(Math.tan(cam.fov * Math.PI / 360) * cam.aspect, Math.tan(cam.fov * Math.PI / 360));
    const dof = this.conDof && this.apertura > 0.001; u.uDof.value = dof ? 1 : 0; u.uAo.value = this.conAo ? 1 : 0; u.uExp.value = this.exp; u.uT.value = (u.uT.value + 7.13) % 97;
    // apertura: radio del círculo en fracción de la altura; se normaliza a un radio máximo
    const rMax = 0.022; u.uApert.value = this.apertura / rMax; u.uRad.value = rMax * this.rtA.height;
    const paso = (m, t) => { this.q.material = m; r.setRenderTarget(t); r.render(this.qE, this.qC); };
    if (this.conAo) paso(this.mAo, this.rtO);
    if (dof) { paso(this.mPre, this.rtB); u.tB.value = this.rtB.texture; paso(this.mDof, this.rtC); u.tB.value = this.rtC.texture; } else u.tB.value = this.rtB.texture;
    u.tO.value = this.rtO.texture; paso(this.mFin, null);
  }
  // Vigila el tiempo de fotograma y sube o baja de nivel con histéresis
  vigilar(ms) {
    if (document.hidden) return;
    if (ms > 400) { this.lentos = (this.lentos || 0) + 1; if (this.lentos < 4) return; ms = 400; } else this.lentos = 0;   // un tirón suelto no cuenta; varios seguidos, sí
    this.suma = (this.suma || 0) + ms;
    this.media = this.media ? this.media * 0.95 + ms * 0.05 : ms; this.cuenta = (this.cuenta || 0) + 1;
    if (this.cuenta < 50 && !(this.suma > 1500 && this.media > 45)) return;
    if (this.media > 23 && this.nivel > 0) { this.techo = this.nivel - 1; this.ponerNivel(this.nivel - (this.media > 45 ? 2 : 1)); this.cuenta = this.suma = 0; this.media = 0; }
    else if (this.media < 13.5 && this.cuenta > 260 && this.nivel < Math.min(4, this.techo ?? 4)) { this.ponerNivel(this.nivel + 1); this.cuenta = 0; this.media = 0; }
  }
}
