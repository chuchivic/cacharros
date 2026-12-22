// Un único sombreador para toda la maqueta: patrones de material pintados en el fragmento,
// luz de farolas y ventanas, nieve, mojado, apertura de edificios y calado delante de quien se sigue.
import * as THREE from '../lib/three.module.min.js';

// Textura de ruido repetible: R fino, G manchas, B blanco, A fibras
function ruido() {
  const n = 256, d = new Uint8Array(n * n * 4); let s = 1234567; const r = () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };
  const capa = (m, my = m) => { const g = Float32Array.from({ length: m * my }, r), f = t => t * t * (3 - 2 * t); return (x, y) => { const u = x / n * m, v = y / n * my, i = Math.floor(u), j = Math.floor(v), a = f(u - i), b = f(v - j), q = (p, w) => g[(w % my) * m + p % m]; return (q(i, j) * (1 - a) + q(i + 1, j) * a) * (1 - b) + (q(i, j + 1) * (1 - a) + q(i + 1, j + 1) * a) * b; }; };
  const a = capa(64), b = capa(128), c = capa(8), e = capa(16), g = capa(32), h = capa(8, 128), k = capa(16, 256), l = capa(4);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const i = (y * n + x) * 4, w = r(); d[i] = 255 * (0.42 * a(x, y) + 0.33 * b(x, y) + 0.25 * w); d[i + 1] = 255 * (0.35 * l(x, y) + 0.3 * c(x, y) + 0.2 * e(x, y) + 0.15 * g(x, y)); d[i + 2] = 255 * r(); d[i + 3] = 255 * (0.6 * h(x, y) + 0.4 * k(x, y)); }
  const t = new THREE.DataTexture(d, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
}
const v3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const U = {
  uT: { value: 0 }, uRuido: { value: ruido() }, uMapa: { value: null }, uLuces: { value: null }, uRect: { value: new THREE.Vector4(0, 0, 1, 1) }, uAltos: { value: new THREE.Vector2(0, 1) },
  uEdif: { value: null }, uSalas: { value: null }, uNieve: { value: 0 }, uMojado: { value: 0 }, uLluvia: { value: 0 }, uFarol: { value: 0 }, uCielo: { value: v3(.6, .7, .8) }, uNubes: { value: 0 },
  uFoco: { value: new THREE.Vector4(0, 0, 0, 0) }, uFocoY: { value: 0 }, uHueco: { value: new THREE.Vector4(0, 0, 0, 0) }, uAtlas: { value: null }, uExpo: { value: 1 }, uSombraTinte: { value: v3(1, 1, 1) }, uDetalle: { value: 1 }, uSol: { value: v3(0, 1, 0) }, uSolCol: { value: v3(1, 1, 1) }, uNoche: { value: 0 },
};

const COMUN_V = /* glsl */`
attribute vec4 info;
uniform sampler2D uEdif; uniform sampler2D uSalas; uniform float uT; uniform sampler2D uRuido;
varying vec3 vP0; varying vec3 vW; varying vec3 vVista; varying vec3 vN0; flat varying vec4 vInfo; varying vec3 vSala; varying float vTapa; varying vec4 vTinte;
#ifdef OBJETO
attribute vec4 iCol;
#endif
#ifdef ROTULO
attribute vec2 tuv; varying vec2 vTuv;
#endif
#ifdef GENTE
attribute vec4 iPos, iA, iB, iC, iTonos; attribute vec3 iLuz; attribute vec2 parte;
vec3 suelta(float f){ return vec3(floor(f/65536.), floor(mod(f,65536.)/256.), mod(f,256.))/255.; }
vec2 gira(vec2 p, float a){ float c=cos(a), s=sin(a); return vec2(c*p.x - s*p.y, s*p.x + c*p.y); }
bool lleva(float bits, float b){ return mod(floor(bits/b),2.)>=1.; }
void posa(inout vec3 p, inout vec3 n){
  float q = parte.x, amp = iA.z, fase = iA.y, sen = iA.w, tum = iB.x, inc = iB.y, bits = iB.w;
  bool ver = true;
  if(q==6.) ver = !lleva(bits,1.); else if(q==7.) ver = lleva(bits,2.); else if(q==8.) ver = lleva(bits,4.); else if(q==9.) ver = lleva(bits,8.); else if(q==10.) ver = lleva(bits,16.); else if(q==11.) ver = lleva(bits,32.); else if(q==13.) ver = lleva(bits,64.);
  if(!ver){ p = vec3(0.); return; }
  float cad = .3;
  if(q==1.||q==2.){
    float s = q==1. ? 1. : -1., an = s*sin(fase)*amp*.75 - sen*1.5, rod = sen*1.5 + max(0., s*cos(fase))*amp*.8;
    if(p.y < .15){ vec2 r = gira(vec2(p.y-.15,p.z), rod); p.y=.15+r.x; p.z=r.y; n.yz = gira(n.yz, rod); }
    vec2 r = gira(vec2(p.y-cad,p.z), an); p.y=cad+r.x; p.z=r.y; n.yz = gira(n.yz, an);
  } else if(q==8.){ float k = clamp((cad+.02-p.y)/.2,0.,1.); p.z += k*sen*.16; p.y += k*sen*.13; p.z += k*sin(fase)*amp*.03; p.x *= 1.+k*amp*.06; }
  else {
    if(q==3.||q==4.||q==11.){
      float s = q==3. ? -1. : 1., an = -(q==3. ? iC.x : iC.y) + s*sin(fase)*amp*.7, ab = (q==3. ? iC.z : iC.w);
      vec2 r = gira(vec2(p.y-.5,p.z), an); p.y=.5+r.x; p.z=r.y; n.yz = gira(n.yz, an);
      float x0 = s*-.115; r = gira(vec2(p.x-x0,p.y-.5), -s*ab); p.x=x0+r.x; p.y=.5+r.y; n.xy = gira(n.xy, -s*ab);
    }
    if(q==5.||q==6.||q==7.||q==9.||q==12.){ p.y += sin(uT*1.7+iA.y+iPos.x*3.)*.003; float cb = iB.z; vec2 r = gira(vec2(p.y-.52,p.z), cb); p.y=.52+r.x; p.z=r.y; n.yz=gira(n.yz,cb); }
    vec2 r = gira(vec2(p.y-cad,p.z), inc); p.y=cad+r.x; p.z=r.y; n.yz = gira(n.yz, inc);
  }
  p.y += abs(cos(fase))*amp*.028 - sen*.115;
  if(tum>0.){ float a = -1.5708*tum; vec2 r = gira(vec2(p.y,p.z), a); p.y=r.x+tum*.23; p.z=r.y+tum*.36; n.yz=gira(n.yz,a); }
  p *= iA.x; float c=cos(iPos.w), s=sin(iPos.w);
  p = vec3(c*p.x + s*p.z, p.y, -s*p.x + c*p.z) + iPos.xyz; n = vec3(c*n.x + s*n.z, n.y, -s*n.x + c*n.z);
}
#endif
void transforma(inout vec3 p, inout vec3 n){
  vInfo = info; vP0 = p; vSala = vec3(0.); vTapa = 0.; vTinte = vec4(1.,1.,1.,0.);
  #ifdef GENTE
    float t = parte.y; vec3 c = t==0.?suelta(iTonos.x): t==1.?suelta(iTonos.y): t==2.?suelta(iTonos.z): t==3.?suelta(iTonos.w): t==4.?suelta(iTonos.x).bgr*.8+.08: vec3(1.);
    vTinte = vec4(c*c, 0.); vSala = iLuz; posa(p, n); vP0 = position*1.7 + iPos.w; 
  #else
    #ifdef OBJETO
      vTinte = iCol; vP0 = p + vec3(instanceMatrix[3][0]*.37, 0., instanceMatrix[3][2]*.61);
    #endif
    if(info.x==9.){ vec3 w = p;
      #ifdef OBJETO
        w = (instanceMatrix*vec4(p,1.)).xyz;
      #endif
      float k = smoothstep(.3,2.2,p.y); p.x += (sin(uT*1.3+w.x*.6+w.z*.35)*.5+sin(uT*2.9+w.z*1.9+w.x)*.22)*.05*k; p.z += sin(uT*1.1+w.z*.5+w.x*.2)*.03*k; }
    if(info.y>=0.){ vec4 e = texelFetch(uEdif, ivec2(int(info.y),0), 0); p.y -= info.w==1. ? e.z : e.y; if(info.w==1. && e.x>0.){ p.y += e.x*e.x*4.; vTapa = e.x; } }
    if(info.z>=0.) vSala = texelFetch(uSalas, ivec2(int(info.z),0), 0).rgb*2.;
  #endif
  #ifdef ROTULO
    vTuv = tuv;
  #endif
  vN0 = n;
}
`;
const COMUN_F = /* glsl */`
uniform sampler2D uRuido, uMapa, uLuces; uniform vec4 uRect, uFoco, uHueco; uniform vec2 uAltos; uniform vec3 uCielo, uSombraTinte, uSol, uSolCol; uniform float uT, uNieve, uMojado, uLluvia, uFarol, uNubes, uExpo, uDetalle, uNoche, uFocoY;
#ifdef ROTULO
uniform sampler2D uAtlas; varying vec2 vTuv;
#endif
varying vec3 vP0; varying vec3 vW; varying vec3 vVista; varying vec3 vN0; flat varying vec4 vInfo; varying vec3 vSala; varying float vTapa; varying vec4 vTinte;
float gBrillo, gCharco, gNieve; vec4 gR1, gR2;
float junta(float x, float w){ float d = abs(fract(x-.5)-.5), f = fwidth(x); return (1.-smoothstep(w, w+f*1.2+.001, d))*clamp(1.3-f*2.4,0.,1.); }
float dado(vec2 c){ return texture2D(uRuido, (c+.5)/256.).b; }
float dadoL(vec2 c){ return textureLod(uRuido, (c+.5)/256., 0.).b; }
vec3 pinta(vec3 c, float m, vec3 p, vec3 n){
  bool alza = abs(n.y) < .7; vec2 uv = alza ? (abs(n.x)>abs(n.z) ? vec2(p.z, p.y) : vec2(p.x, p.y)) : p.xz;
  gR1 = texture2D(uRuido, uv*.23); gR2 = texture2D(uRuido, uv*.031 + .37); gBrillo = 0.; gCharco = 0.;
  float g = gR1.r-.5, b = gR2.g-.5;
  if(m==0.) return c*(1.+g*.12);
  if(m==1.){ float churrete = texture2D(uRuido, vec2(uv.x*.5, uv.y*.06)).g-.5; return c*(1.+g*.13+b*.22+churrete*.16); }
  if(m==2.){ float f = floor(uv.y/.2), u = uv.x/.43 + mod(f,2.)*.5 + dadoL(vec2(f,3.))*.3; float t = dadoL(vec2(floor(u),f)); float j = max(junta(uv.y/.2,.04), junta(u,.02)); return c*(.87+.24*t*uDetalle+.12*(1.-uDetalle)+g*.28+b*.12)*(1.-.3*j); }
  if(m==3.){ float v = p.y*4.6, f = floor(v); uv.x = abs(n.x)>abs(n.z) ? p.z : p.x; float u = uv.x*4.2+mod(f,2.)*.5, t = dadoL(vec2(floor(u),f)); float q = fract(v); float an = clamp(1.4-fwidth(v)*1.6,0.,1.); gBrillo=.25+.3*t; return c*(.84+an*.34*(t-.3)+b*.25+g*.12)*(1.-an*.33*smoothstep(.8,1.,q))*(1.-.2*junta(u,.04)); }
  if(m==4.){ float f = floor(uv.y/.62), u = uv.x/.95+mod(f,2.)*.5, t = dadoL(vec2(floor(u),f)); return c*(.9+.17*t+g*.18+b*.2)*(1.-.24*max(junta(uv.y/.62,.02), junta(u,.014))); }
  if(m==5.){ gCharco = smoothstep(.02,.12,b); return c*(1.+g*.34+b*.42); }
  if(m==6.){ float h2 = texture2D(uRuido, uv*.9).r-.5; vec3 o = mix(c, c*vec3(1.28,1.06,.74), smoothstep(-.12,.2,b)); return o*(1.+g*.55+h2*.5); }
  if(m==7.){ float f = texture2D(uRuido, alza ? uv.yx*vec2(.12,.9) : vec2(uv.x*.12,uv.y*.9)).a-.5; return c*(1.+f*.5+g*.1); }
  if(m==8.){ float v = p.y*3.8, f = floor(v); uv.x = abs(n.x)>abs(n.z) ? p.z : p.x; float u = uv.x*4.6, t = dadoL(vec2(floor(u),f)); float an = clamp(1.4-fwidth(u)*1.6,0.,1.); return c*(.86+.3*(t-.4)+b*.3)*(1.-an*.34*smoothstep(.25,.5,abs(fract(u)-.5)))*(1.-an*.25*smoothstep(.82,1.,fract(v))); }
  if(m==9.){ float e = texture2D(uRuido, vP0.xz*.7+vP0.y*.43).r-.5; float e2 = texture2D(uRuido, vP0.zy*.31).r-.5; return c*(1.+e*.95+e2*.6)*(.86+.2*clamp(n.y,0.,1.)); }
  if(m==10.){ return c*(1.+g*.5+b*.5); }
  if(m==13.){ float e = texture2D(uRuido, uv*.11).r-.5; return c*(1.+g*.5+e*.55); }
  if(m==14.){ float f = floor(uv.y/.24), u = uv.x/.3+mod(f,2.)*.5, t = dadoL(vec2(floor(u),f)); return c*(.86+.28*t+g*.15+b*.2)*(1.-.28*max(junta(uv.y/.24,.05), junta(u,.045))); }
  if(m==16.){ return c*(1.+g*.75+b*.25); }
  return c;
}
vec3 tono(vec3 c){
  c *= uExpo; float x = min(c.r,min(c.g,c.b)), o = x<.08 ? x-6.25*x*x : .04; c -= o; float p = max(c.r,max(c.g,c.b)); const float s = .72;
  if(p>s){ float d = 1.-s, np = 1.-d*d/(p+d-s); c *= np/p; float g = 1.-1./(.15*(p-np)+1.); c = mix(c, vec3(np), g); }
  return mix(12.92*c, 1.055*pow(max(c,vec3(0.)),vec3(1./2.4))-.055, step(.0031308,c));
}
`;
// ---- montaje sobre los materiales de three ----
function parchea(mat, defs, prof) {
  mat.defines = { ...(mat.defines || {}), ...defs };
  mat.onBeforeCompile = s => {
    Object.assign(s.uniforms, U);
    let v = s.vertexShader.replace('#include <common>', '#include <common>\n' + COMUN_V);
    if (prof) v = v.replace('#include <begin_vertex>', 'vec3 transformed = position, nn = normal; transforma(transformed, nn); if(vTapa>.35) transformed = vec3(0.,-900.,0.);').replace('#include <beginnormal_vertex>', '');
    else {
      v = v.replace('#include <beginnormal_vertex>', 'vec3 objectNormal = normal; vec3 transformed = position; transforma(transformed, objectNormal);').replace('#include <begin_vertex>', '');
      v = v.replace('#include <project_vertex>', '#include <project_vertex>\n vVista = mvPosition.xyz; vec4 wp_ = vec4(transformed,1.);\n#ifdef USE_INSTANCING\n wp_ = instanceMatrix*wp_; vN0 = normalize(mat3(instanceMatrix)*vN0);\n#endif\n vW = (modelMatrix*wp_).xyz;');
    }
    s.vertexShader = v;
    if (prof) return;
    let f = s.fragmentShader.replace('#include <common>', '#include <common>\n' + COMUN_F);
    f = f.replace('#include <color_fragment>', /* glsl */`
      vec3 nW = normalize(vN0); float mt = vInfo.x;
      #ifdef ESTATICO
      if(vInfo.y<0. && vInfo.w!=2. && vW.y>uFocoY-.3 && vW.x>uHueco.x && vW.x<uHueco.z && vW.z>uHueco.y && vW.z<uHueco.w) discard;
      #endif
      #ifndef GENTE
      if(vTapa>0.){ float bq = texture2D(uRuido, gl_FragCoord.xy/256.).b; if(bq < vTapa*1.25-.1) discard; }
      if(uFoco.w>0.){ vec3 dv = vVista-uFoco.xyz; if(dv.z>.75 && vInfo.w!=2. && vW.y>uFocoY+.35){ float q = length(dv.xy*vec2(1.,.85))/uFoco.w; float bq = mod(floor(gl_FragCoord.x)+floor(gl_FragCoord.y),2.)*.5+mod(floor(gl_FragCoord.x*.5)+floor(gl_FragCoord.y),2.)*.25; if(q<1. && bq < 1.05-smoothstep(.55,1.,q)) discard; } }
      #endif
      vec3 base = vColor;
      #ifdef GENTE
        base *= vTinte.rgb;
      #else
        if(vInfo.w==3.) base *= vTinte.rgb;
      #endif
      #ifdef ROTULO
        base = texture2D(uAtlas, vTuv).rgb;
      #endif
      base = pinta(base, mt, vP0, nW);
      vec2 mp = (vW.xz-uRect.xy)*uRect.zw; vec4 mapa = texture2D(uMapa, mp); float alt = max(0., vW.y-(uAltos.x+mapa.g*uAltos.y));
      float sube = mt==3.||mt==8. ? max(.62, smoothstep(.12,.4,nW.y))*step(.03,nW.y) : smoothstep(.35,.8,nW.y);
      float cuaja = 0.;
      #ifndef GENTE
      { float um = texture2D(uRuido, vW.xz*.09).g*.55+texture2D(uRuido, vW.xz*.41).r*.45; float k = uNieve*(mt==5.?.62:mt==12.?0.:mt==17.?.3:mt==3.||mt==8.?1.25:1.)*(vInfo.w==2.?0.:1.); cuaja = sube*smoothstep(um-.12,um+.12,k*1.15-.08)*step(.001,k); base = mix(base, vec3(.7,.745,.83)*(1.+(gR1.r-.5)*.16+(gR2.g-.5)*.22), cuaja*(mt==5.?.8:mt==3.||mt==8.?.9:.95)); }
      #endif
      float moja = uMojado*(1.-cuaja)*(vInfo.w==2.?0.:1.)*step(-.5,float(mt!=12.)-.5)*(.35+.65*sube);
      base *= mix(1., mt==5.||mt==4.||mt==14.?.56:.74, moja);
      diffuseColor.rgb = base;
    `);
    f = f.replace('#include <lights_fragment_end>', /* glsl */`#include <lights_fragment_end>
      float nb = texture2D(uRuido, vW.xz*.0052+uT*vec2(.0021,.0008)).g; float claro = 1.-uNubes*smoothstep(.47,.6,nb);
      reflectedLight.directDiffuse *= claro;
    `);
    f = f.replace('#include <opaque_fragment>', /* glsl */`
      float ao = mix(max(mapa.r,.5), 1., clamp(alt*.42,0.,1.));
      #ifndef GENTE
      if(vInfo.w==2.) ao = .92;
      if(mt==9.) ao = min(ao+.2,1.)*(.72+.28*smoothstep(-.6,.7,nW.y));
      #endif
      vec3 luz = reflectedLight.directDiffuse*mix(1.,ao,.35) + reflectedLight.indirectDiffuse*ao*uSombraTinte;
      vec3 far = texture2D(uLuces, mp + nW.xz*.45*uRect.zw).rgb*exp(-max(0.,alt-.9)*.62)*(.55+.45*max(nW.y,.35));
      #ifndef GENTE
      if(vInfo.w==2.) far *= .15;
      #endif
      luz += base*far;
      #ifndef GENTE
      if(vInfo.w==2.) luz += base*vSala*(.55+.35*nW.y);
      #else
      luz += base*vSala;
      #endif
      vec3 haciaCam = normalize((vec4(0.,0.,1.,0.)*viewMatrix).xyz);
      if(moja>.01){ float ch = clamp(gCharco*1.1+.25,0.,1.)*moja*sube; vec3 rf = uCielo*.5+far*1.1; float an = 0.;
        if(uLluvia>.05){ vec2 q = vW.xz*3.6, ce = floor(q); float r1 = dadoL(mod(ce,256.)), fa = fract(uT*(.9+r1*.6)+r1*7.); float d = length(fract(q)-.5-(vec2(r1,fract(r1*17.))-.5)*.3); an = smoothstep(.06,.0,abs(d-fa*.4))*(1.-fa)*uLluvia*(mt==3.||mt==8.||mt==9.?.25:.8); }
        luz += rf*(ch*.32+an*.35*sube); }
      if(gBrillo>0.||moja>.1){ vec3 hh = normalize(uSol+haciaCam); float e = pow(max(dot(nW,hh),0.),24.); luz += uSolCol*e*(gBrillo*.22+moja*.35)*claro*step(.02,reflectedLight.directDiffuse.g)*(1.-cuaja); }
      if(cuaja>0.){ float ch = step(.985, texture2D(uRuido, vW.xz*1.7).b); luz += uSolCol*ch*cuaja*.25*claro; }
      if(mt==12.){ // cristal: cielo reflejado de día, luz de quien esté dentro de noche
        float gr = clamp(nW.y+.35+fract(vP0.y/1.45)*.55,0.,1.); luz = luz*.55 + uCielo*(.1+.26*gr*gr)*(.8+.4*gR2.g);
        float cort = .72+.5*fract(vInfo.z*.377); luz += vSala*vec3(1.,.97,.93)*cort*(.75+.5*gR1.g*gR1.r*2.)*1.25; }
      if(mt==11.) luz = mix(luz, vec3(1.9,1.25,.62), uFarol);
      if(mt==15.) luz += vTinte.rgb*vTinte.a*2.2;
      if(mt==17.){ vec2 q = vW.xz; float a1 = texture2D(uRuido, q*vec2(.018,.05)+uT*vec2(.0065,.0012)).g, a2 = texture2D(uRuido, q*vec2(.031,.085)-uT*vec2(-.011,.004)).g; float o = a1*.5+a2*.5, f2 = texture2D(uRuido, q*vec2(.05,.16)+uT*vec2(.017,.002)).r;
        float rz = smoothstep(.44,.56,o+(f2-.5)*.22); luz = luz*.6 + uCielo*(.13+.2*rz) + uSolCol*.42*smoothstep(.62,.72,f2)*rz*claro + far*.35*rz; }
      outgoingLight = luz;
      #include <opaque_fragment>`);
    f = f.replace('#include <tonemapping_fragment>', 'gl_FragColor.rgb = tono(gl_FragColor.rgb);').replace('#include <colorspace_fragment>', '');
    s.fragmentShader = f;
  };
  mat.customProgramCacheKey = () => JSON.stringify(defs) + prof; return mat;
}
export function material(tipo) {   // 'ESTATICO' | 'OBJETO' | 'GENTE' | 'ROTULO'
  const d = { [tipo]: 1 }, m = parchea(new THREE.MeshLambertMaterial({ vertexColors: true }), d, false), p = parchea(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }), d, true); m.prof = p; return m;
}
export const AGUA = 17;
