// Metales y sus acabados. El dibujo (Côtes de Genève, perlado, cepillado, soleado) se calcula en el
// sombreador a partir de la posición en la pieza: no hay texturas que descargar ni que se pixelen en macro.
import * as THREE from '../lib/three.module.min.js';

const FIN = { liso: 0, geneve: 1, perlado: 2, circular: 3, sol: 4, recto: 5, nylon: 6, mate: 7 };
const comun = /* glsl */`
varying vec3 vPO; varying vec3 vNO;
uniform vec3 uCentro; uniform vec3 uLuz; uniform float uFantasma; uniform float uAten;
float h11(float p){ p=fract(p*.1031); p*=p+33.33; p*=p+p; return fract(p); }
float h21(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
#define TAU_ 6.2831853
float linea(float s){ float i=floor(s), f=fract(s); return mix(h11(i),h11(i+1.),f*f*(3.-2.*f))-.5; }
float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y); }
// surco fino: ruido de línea a dos escalas, que se apaga cuando deja de caber en el píxel
float surco(float s,float px){ return linea(s*38.)*smoothstep(.03,.006,px)+linea(s*110.)*smoothstep(.011,.002,px)+.6*linea(s*9.)*smoothstep(.12,.03,px); }
`;
const acabado = /* glsl */`
#include <normal_fragment_maps>
vec3 surcoDir = vec3(0.); float aniso = 0.; float dRug = 0.;
{
  vec3 p = vPO - uCentro; vec3 no = normalize(vNO);
  float plana = smoothstep(.93,.985,abs(no.z)); float px = length(fwidth(p.xy)), pz = length(fwidth(p));
  vec3 dN = vec3(0.); vec2 T = vec2(0.);
  #if ACABADO == 1
    vec2 d = vec2(.8192,.5736); float w = 1.25; float s = dot(p.xy,d)/w, l = dot(p.xy,vec2(-d.y,d.x)); float x = fract(s)-.5, id = floor(s);
    float a = x*1.9; T = cos(a)*vec2(-d.y,d.x)+sin(a)*d;           // las marcas de la muela son arcos
    float r = length(vec2(x*w, l*.0)+0.) ; float arco = l + .62*x*x*w; 
    dN.xy = d*( x*.13*mix(.2,1.,smoothstep(.42,.92,abs(normal.z))) ) + vec2(-T.y,T.x)*0. + d*surco(arco*.8+h11(id)*20.,px)*.055 + vec2(-d.y,d.x)*surco(arco+h11(id)*7.,px)*.06;
    dN.xy -= d*.07*smoothstep(.46,.5,abs(x))*sign(x);
    aniso = .55*plana;
  #elif ACABADO == 2
    float g = .95; vec2 q = p.xy/g; vec2 mejor = vec2(9.); float ord=-1e9;
    for(int j=-1;j<=1;j++) for(int i=-1;i<=1;i++){ vec2 c=floor(q)+vec2(float(i),float(j)); vec2 cc=c+.5+vec2(mod(c.y,2.)*.5-.25,0.); vec2 e=q-cc; float o=c.x+c.y*100.; if(dot(e,e)<.47&&o>ord){ord=o;mejor=e;} }
    float rr=length(mejor); vec2 u=mejor/max(rr,1e-3); T=vec2(-u.y,u.x);
    dN.xy = u*( rr*.03*mix(.4,1.,smoothstep(.42,.92,abs(normal.z))) + surco(rr*.9+ord*.37,px)*.045 )*smoothstep(.0,.1,rr); aniso=.62*plana;
  #elif ACABADO == 3
    float rr=length(p.xy); vec2 u=p.xy/max(rr,1e-3); T=vec2(-u.y,u.x); dN.xy=u*surco(rr,px)*.07; aniso=.72*plana;
  #elif ACABADO == 4
    float rr=length(p.xy); vec2 u=p.xy/max(rr,1e-3); T=u; dN.xy=vec2(-u.y,u.x)*surco(atan(p.y,p.x)*3.+3.,px*3./max(rr,.3))*.09; aniso=.8*plana;
  #elif ACABADO == 5
    vec3 e = abs(no.x)>.7 ? vec3(0.,1.,0.) : vec3(1.,0.,0.); float s = abs(no.x)>.7||abs(no.y)>.7 ? p.z : p.y;
    T=vec2(1.,0.); dN.xy=vec2(0.,1.)*surco(s,px)*.06*plana; aniso=.7*plana; if(abs(no.z)<.7){ dN=vec3(0.,0.,surco(p.z,pz)*.06); }
  #elif ACABADO == 6
    // cinta NATO: canalé atravesado, trama fina y la franja arena del centro
    float cn=p.y*TAU_/.92, tr=p.x*TAU_/.34+step(.5,fract(p.y/.92))*3.14159; float f1=smoothstep(.5,.12,pz), f2=smoothstep(.17,.04,pz);
    dN=vec3(cos(tr)*.16*f2,-sin(cn)*.62*f1,0.)*(abs(no.z)>.5?1.:0.); plana=1.;
    float fr=smoothstep(1.98,1.90,abs(p.x+.05*sin(cn))); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.56,.40,.235),fr);
    diffuseColor.rgb*=mix(1.,.62+.38*(.5+.5*cos(cn)),f1)*mix(1.,.86+.14*cos(tr),f2);
  #elif ACABADO == 7
    dN.xy=(vec2(vn(p.xy*42.),vn(p.xy*42.+9.))-.5)*.10*smoothstep(.03,.008,px);
  #endif
  #if ACABADO == 1 || ACABADO == 2
    aniso *= mix(.12,1.,smoothstep(.42,.95,abs(normal.z)));                 // de refilón, las marcas de muela apenas se ven
  #endif
  dN *= plana*sign(no.z+1e-4);
  #if ACABADO == 5
    if(abs(no.z)<.7) dN = vec3(0.,0.,surco(p.z,pz)*.06);
  #endif
  normal = normalize(normal + normalMatrix*dN);
  if(aniso>0.) surcoDir = normalize(normalMatrix*vec3(T,0.));
  #if ACABADO > 0 && ACABADO < 6
    roughnessFactor = mix(PULIDO, roughnessFactor, plana);                  // los biseles van pulidos a espejo
  #endif
  roughnessFactor = clamp(roughnessFactor+dRug,.05,1.);
}
`;
const luzMapas = THREE.ShaderChunk.lights_fragment_maps.replace('radiance += getIBLRadiance( geometryViewDir, geometryNormal, material.roughness );', /* glsl */`
  vec3 nB = geometryNormal;
  if(aniso>0.){ vec3 b=cross(cross(surcoDir,geometryViewDir),surcoDir); float k=1.-aniso*(1.-material.roughness); k*=k; k*=k; nB=normalize(mix(normalize(b),geometryNormal,k)); if(dot(nB,geometryNormal)<0.) nB=-nB; }
  radiance += getIBLRadiance( geometryViewDir, nB, material.roughness );`);

const programas = new Map();
export function metal({ color, rug = 0.25, met = 1, fin = 'liso', pulido = 0.12, centro = [0, 0, 0], rubi = false, lado = THREE.FrontSide, env = 1, emis = 0 }) {
  const m = new THREE.MeshStandardMaterial({ color, roughness: rug, metalness: met, side: lado, envMapIntensity: env });
  m.defines = { ACABADO: FIN[fin], PULIDO: pulido.toFixed(3) };
  if (rubi) m.defines.RUBI = 1;
  m.userData.u = { uCentro: { value: new THREE.Vector3(...centro) }, uLuz: { value: new THREE.Vector3() }, uFantasma: { value: 0 }, uAten: { value: 1 } };
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, m.userData.u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vPO; varying vec3 vNO;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvPO = position; vNO = normal;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform mat3 normalMatrix;\n' + comun)
      .replace('#include <shadowmap_pars_fragment>', '#include <shadowmap_pars_fragment>\n#include <shadowmask_pars_fragment>')
      .replace('#include <normal_fragment_maps>', acabado)
      .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>')
      .replace('#include <lights_fragment_maps>', luzMapas)
      .replace('#include <aomap_fragment>', /* glsl */`
        float som = getShadowMask()*smoothstep(-.02,.30,dot(nonPerturbedNormal,directionalLights[0].direction)); reflectedLight.directSpecular *= .16; reflectedLight.indirectSpecular *= mix(.50,1.,som); reflectedLight.indirectDiffuse *= mix(.55,1.,som);
        #ifdef RUBI
          float nv = saturate(dot(normal,geometryViewDir));                     // brillo interior del corindón
          vec3 tr = refract(-geometryViewDir,normal,1./1.77); float fac = vn(vPO.xy*2.3+tr.xy*2.6+vPO.z); float dentro = saturate(.55*fac*fac+.75*pow(1.-nv,1.6)+.12);
          totalEmissiveRadiance += mix(vec3(.30,.0,.016),vec3(.95,.03,.07),dentro)*(.18+.75*dentro)*mix(.55,1.,som);
        #endif`)
      .replace('#include <opaque_fragment>', /* glsl */`
        { float nv = 1.-saturate(dot(normal,geometryViewDir)); outgoingLight = outgoingLight*uAten + uLuz*(.10+.9*nv*nv); }
        diffuseColor.a = mix(1.,.055+.13*pow(1.-saturate(abs(dot(normal,geometryViewDir))),2.),uFantasma);
        #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => fin + pulido + rubi;
  m.userData.spec = arguments[0];
  return m;
}
// La paleta del reloj de la foto: acero, negro, naranja y arena
export const PALETA = () => ({
  laton: metal({ color: 0xe3c48f, rug: 0.27, fin: 'circular' }),
  latonLiso: metal({ color: 0xe0bd84, rug: 0.2 }),
  platina: metal({ color: 0xa3a5a8, rug: 0.36, fin: 'circular', pulido: 0.12 }),
  puente: metal({ color: 0xc6c4bf, rug: 0.26, fin: 'recto', pulido: 0.08 }),
  acero: metal({ color: 0xc4c6c8, rug: 0.13 }),
  aceroCirc: metal({ color: 0xc6c8ca, rug: 0.24, fin: 'circular', pulido: 0.07 }),
  caja: metal({ color: 0xc3c4c4, rug: 0.25, fin: 'recto', pulido: 0.09 }),
  cajaPul: metal({ color: 0xd2d2d0, rug: 0.07 }),
  esfera: metal({ color: 0x0b0f10, rug: 0.42, met: 0.15, fin: 'mate', env: 0.55 }),
  naranja: metal({ color: 0xf2400e, rug: 0.42, met: 0, env: 0.7 }),
  lumen: metal({ color: 0xf1dcb4, rug: 0.7, met: 0, env: 0.7 }),
  rubi: metal({ color: 0x4a0010, rug: 0.05, met: 0, rubi: true, env: 1.9 }),
  placa: metal({ color: 0x0e4a37, rug: 0.38, met: 0, fin: 'mate' }),
  pista: metal({ color: 0xe6b25e, rug: 0.24 }),
  chip: metal({ color: 0x0c0d0f, rug: 0.5, met: 0, fin: 'mate' }),
  ceram: metal({ color: 0xc9a27a, rug: 0.5, met: 0 }),
  cobre: metal({ color: 0xd5713a, rug: 0.28 }),
  hierro: metal({ color: 0x9c9ea4, rug: 0.3, fin: 'recto', pulido: 0.12 }),
  polo: metal({ color: 0x9c9ea4, rug: 0.3, fin: 'recto', pulido: 0.12 }),
  norte: metal({ color: 0xc81f1a, rug: 0.35, met: 0.1 }),
  sur: metal({ color: 0x2456c4, rug: 0.35, met: 0.1 }),
  vidrio: metal({ color: 0x8fb4c8, rug: 0.12, met: 0.1, env: 0.8 }),
  nylon: metal({ color: 0x11141d, rug: 0.85, met: 0, fin: 'nylon', env: 0.7 }),
});
