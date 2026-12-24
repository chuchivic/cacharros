// Olas de ../oleaje/index.html: luz, cielo, oleaje de fondo (Gerstner), mar de viento (cascadas) y aguas someras con rocas.
// Es la misma física con los mismos números, para que las dos versiones se muevan igual: si cambias algo allí, cámbialo aquí.
// Diferencias: las nubes van a cuadros y la simulación no lleva la piscina (aquí la mueve fluido.js).
// ----------------------- GLSL común -----------------------
const COMMON = `
uniform float uTime; uniform vec3 uSun, uSunCol, uZenith, uHorizon, uCloud, uBolt; uniform float uCloudy, uGlow, uStorm, uFlash;
float hash1(float n){ n = fract(n * 0.1031); n *= n + 33.33; n *= n + n; return fract(n); }
float hash2(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * 0.1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
float noise(vec2 p){ vec2 i=floor(p), f=fract(p); vec2 u=f*f*f*(f*(f*6.0-15.0)+10.0);
  return mix(mix(hash2(i),hash2(i+vec2(1.0,0.0)),u.x), mix(hash2(i+vec2(0.0,1.0)),hash2(i+vec2(1.0,1.0)),u.x), u.y); }
#ifndef FBM_OCT
#define FBM_OCT 4
#endif
float fbm(vec2 p){ float s=0.0, a=0.5; mat2 m=mat2(1.6,1.2,-1.2,1.6); for(int i=0;i<FBM_OCT;i++){ s+=a*noise(p); p=m*p; a*=0.5; } return s; }
// ruido con derivadas analíticas: el gradiente sale en una sola pasada (antes, tres fbm por diferencias finitas)
vec3 noised(vec2 p){ vec2 i=floor(p), f=fract(p);
  vec2 u=f*f*f*(f*(f*6.0-15.0)+10.0), du=30.0*f*f*(f*(f-2.0)+1.0);
  float a=hash2(i), b=hash2(i+vec2(1.0,0.0)), c=hash2(i+vec2(0.0,1.0)), d=hash2(i+vec2(1.0,1.0)), k=a-b-c+d;
  return vec3(a+(b-a)*u.x+(c-a)*u.y+k*u.x*u.y, du*(vec2(b-a,c-a)+k*u.yx)); }
vec2 fbmGrad(vec2 p){ vec2 g=vec2(0.0); float a=0.5; mat2 m=mat2(1.6,1.2,-1.2,1.6), J=mat2(1.0,0.0,0.0,1.0);
  for(int i=0;i<FBM_OCT;i++){ g += a*(noised(p).yz*J); p=m*p; J=m*J; a*=0.5; } return g; }
// nubes: dos capas en el cielo; una sola en los reflejos del agua (se ven borrosas y cuestan la mitad)
float clouds(vec2 p, float hi){ return hi > 0.5 ? fbm(p*1.4)*0.65 + fbm(p*4.0)*0.35 : fbm(p*1.4)*0.8 + 0.09; }
float thin2(float n, float cov){ return 1.0 - smoothstep(cov, cov + 0.35, n); }
// cortinas de lluvia: franjas verticales grises bajo las nubes, que cambian despacio con el acimut
float rainShaft(vec3 d){ return smoothstep(0.35, 0.85, noise(vec2(atan(d.x, d.z)*4.0 + 2.0, uTime*0.02))); }
vec3 skyColQ(vec3 d, float hi){
  float y = d.y;
  vec3 c = mix(uHorizon, uZenith, pow(clamp(y,0.0,1.0), 0.42));
  float s = max(dot(d, uSun), 0.0);
  // disco del sol, halo y resplandor (uGlow: amplio y pegado al horizonte al atardecer)
  c += uSunCol * (pow(s, 6000.0)*60.0*(1.0 - uStorm) + pow(s, 400.0)*0.6 + pow(s, 60.0)*0.12 + pow(s, 6.0)*uGlow + pow(s, 2.0)*uGlow*0.3*exp(-max(y, 0.0)*7.0));
  if (y > 0.0) {
    vec2 p = d.xz / (y + 0.06) * 0.9 + vec2(uTime*0.004, uTime*0.002);
    p = (floor(p * 11.0) + 0.5) / 11.0; // nubes de cubitos
    float n = clouds(p, hi);
    float cov = mix(0.58, 0.36, uCloudy);
    float cl = smoothstep(cov, cov + 0.25, n) * smoothstep(0.0, 0.12, y);
    float lit = 0.75 + 0.35 * pow(s, 3.0);
    vec3 cc = uCloud * lit * (0.85 + 0.3*(n - cov));
    if (uStorm > 0.0) {
      // cielo de tormenta: el núcleo denso de la nube es casi negro y la luz se cuela por los bordes finos y los huecos
      float thin = 1.0 - smoothstep(cov, cov + 0.35, n), big = noise(p*0.3 + 3.0);
      vec3 cs = uCloud * (0.035 + 0.55*thin*thin*thin*(0.4 + big) + 0.1*thin);
      cc = mix(cc, cs, uStorm);
      cl = mix(cl, smoothstep(cov - 0.12, cov + 0.12, n) * smoothstep(0.0, 0.05, y), uStorm);
    }
    if (uFlash > 0.003) { // el relámpago ilumina las nubes desde dentro, más cerca del rayo
      float da = atan(d.x, d.z) - uBolt.x; da -= 6.2831853 * floor((da + 3.1415927) / 6.2831853);
      cc += vec3(0.5, 0.62, 0.85) * uFlash * (0.15 + 0.85*exp(-da*da*2.5)) * (0.15 + 0.9*thin2(n, cov)) * 0.5;
    }
    c = mix(c, cc, cl * 0.92);
  } else {
    c = mix(uHorizon*0.9, uZenith*0.35, clamp(-y*5.0, 0.0, 1.0));
  }
  if (uStorm > 0.0 && y > 0.0) {
    float a = atan(d.x, d.z);
    float cur = rainShaft(d) * exp(-y*8.0) * (0.55 + 0.45*noise(vec2(a*80.0, y*2.0))) * smoothstep(0.0, 0.02, y);
    c = mix(c, uHorizon*1.15, clamp(cur*0.8*uStorm, 0.0, 1.0));
  }
  if (uFlash > 0.003 && uBolt.z > 0.5 && y > 0.0) { // rayo: trazo quebrado desde la nube hasta el horizonte, con una rama
    float da = atan(d.x, d.z) - uBolt.x; da -= 6.2831853 * floor((da + 3.1415927) / 6.2831853);
    float jag = (noise(vec2(y*26.0, uBolt.y)) - 0.5)*0.12 + (noise(vec2(y*90.0, uBolt.y + 5.0)) - 0.5)*0.03 + (y - 0.2)*0.18;
    float jb = jag + (noise(vec2(y*40.0, uBolt.y + 9.0)) - 0.5)*0.04 + (y - 0.18)*0.35;
    float e1 = da - jag, e2 = da - jb;
    float m = smoothstep(0.015, 0.05, y) * (1.0 - smoothstep(0.42, 0.55, y));
    float b = exp(-e1*e1/0.0000090) + 0.12*exp(-e1*e1/0.0012) + 0.6*exp(-e2*e2/0.0000060)*smoothstep(0.1, 0.12, y)*(1.0 - smoothstep(0.26, 0.3, y));
    c += vec3(0.8, 0.9, 1.2) * b * m * uFlash * 5.0;
  }
  return c;
}
vec3 skyCol(vec3 d){ return skyColQ(d, 1.0); }
vec3 skyRefl(vec3 d){ return skyColQ(d, 0.0); }
vec3 skyHor(vec3 d){ vec3 c = mix(uHorizon, uZenith, pow(clamp(d.y,0.0,1.0), 0.42)); float s = max(dot(d, uSun), 0.0); return c + uSunCol*(pow(s,60.0)*0.16 + pow(s,6.0)*uGlow + pow(s,2.0)*uGlow*0.3*exp(-max(d.y,0.0)*7.0)); }
// tono de la espuma (agua blanca): lo comparten el agua y las partículas de rocío para que se vean del mismo material.
// ndl: luz del sol sobre la normal; refl: reflejo del cielo. Con tormenta es gris azulada pero sigue siendo lo más claro.
vec3 foamTone(float ndl, vec3 refl){
  vec3 c = vec3(0.9, 0.95, 0.97) * (0.55 + 0.45*ndl) * (0.35 + 0.65*length(uSunCol)/3.0) + refl*0.25;
  return mix(c, vec3(0.78, 0.84, 0.9) * (0.7 + 0.3*ndl) + refl*0.2, uStorm*0.6);
}
vec3 aces(vec3 x){ return clamp((x*(2.51*x+0.03))/(x*(2.43*x+0.59)+0.14), 0.0, 1.0); }
vec3 toScreen(vec3 c){ vec3 m = aces(c*0.72); float l = dot(m, vec3(0.2126,0.7152,0.0722)); m = mix(vec3(l), m, 1.18); return pow(clamp(m,0.0,1.0), vec3(1.0/2.2)); }
`;

// ----------------------- Luces -----------------------
const LIGHTS = {
  // az 146 es la dirección a la que mira la cámara del mar: tarde y atardecer ponen el sol dentro del encuadre
  dia:      { elev: 52, az: 200, sun: [1.0, 0.96, 0.9, 3.4], zen: [0.04, 0.2, 0.55], hor: [0.42, 0.63, 0.84], cloud: [1.05, 1.06, 1.1], cloudy: 0.3, deep: [0.0, 0.05, 0.1], tur: [0.0, 0.55, 0.55], glow: 0.04 },
  tarde:    { elev: 18, az: 178, sun: [1.0, 0.88, 0.7, 3.2], zen: [0.05, 0.19, 0.48], hor: [0.55, 0.64, 0.74], cloud: [1.05, 0.98, 0.92], cloudy: 0.32, deep: [0.0, 0.045, 0.085], tur: [0.0, 0.5, 0.52], glow: 0.08 },
  ocaso:    { elev: 2, az: 152, sun: [1.0, 0.45, 0.15, 2.2], zen: [0.07, 0.1, 0.22], hor: [0.95, 0.4, 0.15], cloud: [0.42, 0.3, 0.32], cloudy: 0.45, deep: [0.012, 0.022, 0.045], tur: [0.12, 0.18, 0.18], glow: 0.14 },
  // tormenta: mar azul pizarra casi negro, cielo cargado con luz sólo por los huecos y el horizonte, bruma gris
  tormenta: { elev: 35, az: 200, sun: [0.75, 0.78, 0.82, 1.0], zen: [0.035, 0.042, 0.055], hor: [0.2, 0.235, 0.27], cloud: [0.36, 0.4, 0.46], cloudy: 1.0, deep: [0.004, 0.016, 0.03], tur: [0.02, 0.12, 0.16], glow: 0.0, storm: 1 }
};
const U = {
  uTime: { value: 0 }, uSun: { value: new V3() }, uSunCol: { value: new V3() }, uZenith: { value: new V3() }, uHorizon: { value: new V3() },
  uCloud: { value: new V3() }, uCloudy: { value: 0 }, uStorm: { value: 0 }, uFlash: { value: 0 }, uBolt: { value: new V3() }, uDeep: { value: new V3() }, uTur: { value: new V3() }, uGlow: { value: 0.04 }
};
let lightT = 1, lightFrom = null, lightTo = null;
function lightVals(L) {
  const e = L.elev * Math.PI / 180, a = L.az * Math.PI / 180;
  return { sun: new V3(Math.cos(e) * Math.sin(a), Math.sin(e), Math.cos(e) * Math.cos(a)), sunC: new V3(L.sun[0], L.sun[1], L.sun[2]).multiplyScalar(L.sun[3]), zen: new V3(...L.zen), hor: new V3(...L.hor), cloud: new V3(...L.cloud), cloudy: L.cloudy, deep: new V3(...L.deep), tur: new V3(...L.tur), glow: L.glow, storm: L.storm || 0 };
}
function setLight(name, instant) {
  S.light = name; lightFrom = lightTo ? lightCur() : lightVals(LIGHTS[name]); lightTo = lightVals(LIGHTS[name]); lightT = instant ? 1 : 0;
}
function lightCur() { return { sun: U.uSun.value.clone(), sunC: U.uSunCol.value.clone(), zen: U.uZenith.value.clone(), hor: U.uHorizon.value.clone(), cloud: U.uCloud.value.clone(), cloudy: U.uCloudy.value, deep: U.uDeep.value.clone(), tur: U.uTur.value.clone(), glow: U.uGlow.value, storm: U.uStorm.value }; }
function applyLight(dt) {
  lightT = Math.min(1, lightT + dt * 0.6); const k = lightT * lightT * (3 - 2 * lightT), A = lightFrom, B = lightTo;
  U.uSun.value.copy(A.sun).lerp(B.sun, k).normalize(); U.uSunCol.value.copy(A.sunC).lerp(B.sunC, k);
  U.uZenith.value.copy(A.zen).lerp(B.zen, k); U.uHorizon.value.copy(A.hor).lerp(B.hor, k); U.uCloud.value.copy(A.cloud).lerp(B.cloud, k);
  U.uCloudy.value = A.cloudy + (B.cloudy - A.cloudy) * k; U.uDeep.value.copy(A.deep).lerp(B.deep, k); U.uTur.value.copy(A.tur).lerp(B.tur, k);
  U.uGlow.value = A.glow + (B.glow - A.glow) * k; U.uStorm.value = A.storm + (B.storm - A.storm) * k;
}

// ======================= Simulación de aguas someras (GPU) =======================
const SIM = { N: 256, Lx: 70, Lz: 70, H: 4, sub: 2 };
const simCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), simScene = new THREE.Scene();
const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); simScene.add(quad);
let rtA, rtB, rtC;
function makeRT(N) {
  return new THREE.WebGLRenderTarget(N, N, { type: THREE.HalfFloatType, format: THREE.RGBAFormat, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, wrapS: THREE.ClampToEdgeWrapping, wrapT: THREE.ClampToEdgeWrapping, depthBuffer: false, stencilBuffer: false });
}
const SIMV = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;
const simU = {
  S: { value: null }, texel: { value: new THREE.Vector2() }, dt: { value: 0.004 }, dx: { value: new THREE.Vector2() }, H: { value: 1 },
  drops: { value: Array.from({ length: 8 }, () => new THREE.Vector4()) }, dropFoam: { value: new Array(8).fill(0) }, nDrops: { value: 0 }
};
const velMat = new THREE.ShaderMaterial({ uniforms: simU, vertexShader: SIMV, fragmentShader: `
precision highp float; varying vec2 vUv; uniform sampler2D S; uniform vec2 texel, dx; uniform float dt, H;
void main(){
  vec4 c = texture2D(S, vUv);
  vec4 l = texture2D(S, vUv - vec2(texel.x,0.)), r = texture2D(S, vUv + vec2(texel.x,0.));
  vec4 d = texture2D(S, vUv - vec2(0.,texel.y)), u = texture2D(S, vUv + vec2(0.,texel.y));
  vec2 grad = vec2(r.x - l.x, u.x - d.x) / (2.0*dx);
  float slope = length(grad);
  vec2 vel = c.yz - dt * 9.81*grad;
  // viscosidad numérica (estabiliza la malla colocada)
  vel += (l.yz + r.yz + d.yz + u.yz - 4.0*c.yz) * 0.06;
  vel *= 0.9995;
  vel = clamp(vel, vec2(-4.5), vec2(4.5)); // red de seguridad contra inestabilidades
  // advección de la espuma por la corriente
  vec2 back = vUv - vel*dt*texel/dx;
  float foam = texture2D(S, back).w * 0.994;
  float div = (r.y - l.y)/(2.0*dx.x) + (u.z - d.z)/(2.0*dx.y);
  foam += dt * (smoothstep(0.18, 0.6, slope)*6.0 + smoothstep(0.6, 3.0, -div*H)*4.0 + smoothstep(1.0, 3.0, length(vel))*2.0);
  foam = clamp(foam, 0.0, 1.0);
  // esponja: el borde absorbe las olas
  float e = min(min(vUv.x, 1.0-vUv.x), min(vUv.y, 1.0-vUv.y));
  vel *= mix(0.9, 1.0, smoothstep(0.0, 0.12, e));
  gl_FragColor = vec4(c.x, vel, foam);
}` });
const hMat = new THREE.ShaderMaterial({ uniforms: simU, vertexShader: SIMV, fragmentShader: `
precision highp float; varying vec2 vUv; uniform sampler2D S; uniform vec2 texel, dx; uniform float dt, H; uniform vec4 drops[8]; uniform float dropFoam[8]; uniform float nDrops;
void main(){
  vec4 c = texture2D(S, vUv);
  vec4 l = texture2D(S, vUv - vec2(texel.x,0.)), r = texture2D(S, vUv + vec2(texel.x,0.));
  vec4 d = texture2D(S, vUv - vec2(0.,texel.y)), u = texture2D(S, vUv + vec2(0.,texel.y));
  float depth = max(0.05, H + c.x);
  float div = (r.y*max(0.05,H+r.x) - l.y*max(0.05,H+l.x))/(2.0*dx.x) + (u.z*max(0.05,H+u.x) - d.z*max(0.05,H+d.x))/(2.0*dx.y);
  float h = c.x - dt*div;
  h += (l.x + r.x + d.x + u.x - 4.0*c.x) * 0.025;
  float e = min(min(vUv.x, 1.0-vUv.x), min(vUv.y, 1.0-vUv.y)); h *= mix(0.93, 1.0, smoothstep(0.0, 0.12, e));
  float fAdd = 0.0; // espuma que devuelven las gotas al caer (mismo núcleo gaussiano que la masa)
  for (int i = 0; i < 8; i++) { if (float(i) >= nDrops) break; vec4 dr = drops[i];
    vec2 p = (vUv - dr.xy) * vec2(dx.x/dx.y, 1.0); float kg = exp(-dot(p,p)/(dr.z*dr.z)); h += dr.w * kg; fAdd += dropFoam[i] * kg; }
  h = clamp(h, -H*0.9, H*0.8); // más profundidad = onda más rápida: sin tope la malla pierde la estabilidad
  gl_FragColor = vec4(h, c.y, c.z, min(c.w + fAdd, 1.0));
}` });
const clearMat = new THREE.ShaderMaterial({ vertexShader: SIMV, fragmentShader: `void main(){ gl_FragColor = vec4(0.0); }` });
// ----- escenario de rocas: terreno, olas de entrada y obstáculos -----
// El agua rompe contra un terreno de roca. Terreno = textura con la cota del fondo en R (m; 0 = nivel del agua en reposo).
// La roca por encima de ROCK.solid es un obstáculo sólido; por debajo (plataformas, bajos) el agua la cubre y la descubre.
// Las olas entran por el borde +z desde una zona de relajación (onda objetivo) y rompen al subir el fondo.
const ROCK = { L: 40, res: 512, hd: 2.4, solid: 0.9, rt: null, cpu: null, t: 0, surge: 0 };
const WM = [ // trenes de olas de entrada: longitud de onda (m), ángulo respecto a -z, amplitud (m), fase
  { lam: 11, a: -0.10, A: 0.4, ph: 0.3 }, { lam: 7.6, a: 0.22, A: 0.2, ph: 2.1 },
  { lam: 15, a: -0.28, A: 0.22, ph: 4.0 }, { lam: 5.2, a: 0.06, A: 0.08, ph: 5.2 }
];
const rockU = { S: simU.S, tTer: { value: null }, texel: simU.texel, dx: simU.dx, dt: simU.dt, drops: simU.drops, dropFoam: simU.dropFoam, nDrops: simU.nDrops,
  uL: { value: ROCK.L }, uHd: { value: ROCK.hd }, uFoamK: { value: 0.99 }, uWv: { value: Array.from({ length: 4 }, () => new THREE.Vector4()) } };
const WM_GLSL = `
uniform vec4 uWv[4]; uniform float uL, uHd;
const float SOLID = 0.9;
// onda objetivo de la zona de entrada: (altura, velocidad x, velocidad z); onda progresiva de aguas someras u = eta*sqrt(g/H)
vec3 wmTarget(vec2 uv){
  vec2 p = (uv - 0.5) * uL; float e = 0.0; vec2 v = vec2(0.0);
  for (int i = 0; i < 4; i++) { vec4 w = uWv[i]; float a = w.z * sin(dot(w.xy, p) + w.w);
    e += a; v += normalize(w.xy + vec2(1e-6)) * a; }
  return vec3(e, v * sqrt(9.81 / uHd));
}`;
const velRockMat = new THREE.ShaderMaterial({ uniforms: rockU, vertexShader: SIMV, fragmentShader: `
precision highp float; varying vec2 vUv; uniform sampler2D S, tTer; uniform vec2 texel, dx; uniform float dt, uFoamK;
` + WM_GLSL + `
float bedAt(vec2 uv){ return texture2D(tTer, uv).x; }
void main(){
  vec4 c = texture2D(S, vUv);
  vec2 tx = vec2(texel.x, 0.0), ty = vec2(0.0, texel.y);
  vec4 l = texture2D(S, vUv - tx), r = texture2D(S, vUv + tx), d = texture2D(S, vUv - ty), u = texture2D(S, vUv + ty);
  float bc = bedAt(vUv), bl = bedAt(vUv - tx), br = bedAt(vUv + tx), bd = bedAt(vUv - ty), bu = bedAt(vUv + ty);
  float eta = c.x;
  // un vecino cuyo fondo está por encima de mi superficie es un muro: no empuja (secos/mojados)
  float el = bl > eta ? eta : l.x, er = br > eta ? eta : r.x, ed = bd > eta ? eta : d.x, eu = bu > eta ? eta : u.x;
  vec2 grad = vec2(er - el, eu - ed) / (2.0*dx);
  float slope = length(grad);
  vec2 vel = c.yz - dt * 9.81 * grad;
  float dep = max(eta - bc, 0.0);
  // viscosidad numérica, más fuerte en los frentes empinados (el choque se queda en un escalón suave)
  float steep = smoothstep(0.12, 0.45, slope);
  vec2 lap = l.yz + r.yz + d.yz + u.yz - 4.0*c.yz;
  vel += lap * (0.06 + 0.13*steep);
  // rozamiento con el fondo: crece al hacerse fina la lámina
  vel /= 1.0 + dt * 0.06 * length(vel) / max(dep, 0.05);
  vel *= 0.9995 * smoothstep(0.0, 0.03, dep);
  vel = clamp(vel, vec2(-4.5), vec2(4.5));
  if (bc > SOLID) vel = vec2(0.0);
  // zona de entrada: relaja hacia la onda objetivo (también absorbe lo que vuelve rebotado)
  float zone = smoothstep(0.78, 0.9, vUv.y);
  vel = mix(vel, wmTarget(vUv).yz, zone);
  // esponja en los demás bordes
  float eS = min(min(vUv.x, 1.0 - vUv.x), vUv.y);
  vel *= mix(0.9, 1.0, smoothstep(0.0, 0.12, eS));
  // espuma: se arrastra con la corriente y se deshace despacio
  vec2 back = vUv - vel * dt / uL;
  float foam = texture2D(S, back).w * uFoamK;
  float div = (r.y - l.y)/(2.0*dx.x) + (u.z - d.z)/(2.0*dx.y);
  float near = (step(SOLID, bl) + step(SOLID, br) + step(SOLID, bd) + step(SOLID, bu)) * 0.25;
  float speed = length(vel);
  float shal = 1.0 - 0.85*smoothstep(1.2, 2.2, dep); // en aguas hondas las olas no rompen aunque sean empinadas
  float gen = (smoothstep(0.38, 0.85, slope)*5.0 + smoothstep(1.0, 3.0, -div*max(dep, 0.3))*4.0)*shal
            + near*smoothstep(0.5, 2.2, speed)*14.0 + (1.0 - smoothstep(0.05, 0.5, dep)) * smoothstep(0.3, 1.6, speed) * step(0.02, dep) * 5.0;
  foam = clamp(foam + dt*gen*(1.0 - zone), 0.0, 1.0);
  if (bc > SOLID) foam = 0.0;
  gl_FragColor = vec4(c.x, vel, foam);
}` });
const hRockMat = new THREE.ShaderMaterial({ uniforms: rockU, vertexShader: SIMV, fragmentShader: `
precision highp float; varying vec2 vUv; uniform sampler2D S, tTer; uniform vec2 texel, dx; uniform float dt; uniform vec4 drops[8]; uniform float dropFoam[8]; uniform float nDrops;
` + WM_GLSL + `
float bedAt(vec2 uv){ return texture2D(tTer, uv).x; }
void main(){
  vec4 c = texture2D(S, vUv);
  vec2 tx = vec2(texel.x, 0.0), ty = vec2(0.0, texel.y);
  vec4 l = texture2D(S, vUv - tx), r = texture2D(S, vUv + tx), d = texture2D(S, vUv - ty), u = texture2D(S, vUv + ty);
  float bc = bedAt(vUv), bl = bedAt(vUv - tx), br = bedAt(vUv + tx), bd = bedAt(vUv - ty), bu = bedAt(vUv + ty);
  float dl = max(l.x - bl, 0.0), dr = max(r.x - br, 0.0), dd = max(d.x - bd, 0.0), du = max(u.x - bu, 0.0);
  float div = (r.y*dr - l.y*dl)/(2.0*dx.x) + (u.z*du - d.z*dd)/(2.0*dx.y);
  float h = c.x - dt*div;
  float eta = c.x;
  float el = bl > eta ? eta : l.x, er = br > eta ? eta : r.x, ed = bd > eta ? eta : d.x, eu = bu > eta ? eta : u.x;
  float st = smoothstep(0.12, 0.45, length(vec2(er - el, eu - ed) / (2.0*dx)));
  h += (el + er + ed + eu - 4.0*eta) * (0.025 + 0.1*st);
  float e = min(min(vUv.x, 1.0 - vUv.x), vUv.y);
  h *= mix(0.93, 1.0, smoothstep(0.0, 0.12, e));
  float fAdd = 0.0;
  for (int i = 0; i < 8; i++) { if (float(i) >= nDrops) break; vec4 dr4 = drops[i];
    vec2 p = (vUv - dr4.xy) * vec2(dx.x/dx.y, 1.0); float kg = exp(-dot(p,p)/(dr4.z*dr4.z)); h += dr4.w * kg; fAdd += dropFoam[i] * kg; }
  h = mix(h, wmTarget(vUv).x, smoothstep(0.78, 0.9, vUv.y));
  h = clamp(h, bc, 2.2);
  if (bc > SOLID) { // celda sólida: valor fantasma = media de los vecinos con agua (así el agua no se hunde junto a la roca al interpolar)
    float wl = step(bl, SOLID), wr = step(br, SOLID), wd = step(bd, SOLID), wu = step(bu, SOLID), ws = wl + wr + wd + wu;
    h = ws > 0.5 ? (wl*l.x + wr*r.x + wd*d.x + wu*u.x) / ws : 0.0; }
  gl_FragColor = vec4(h, c.y, c.z, bc > SOLID ? 0.0 : min(c.w + fAdd, 1.0));
}` });
// terreno: se calcula una vez en una textura (R = cota). Estratos y plataformas se rematan en el sombreador de la roca.
const terMat = new THREE.ShaderMaterial({ uniforms: { uL: { value: ROCK.L } }, vertexShader: SIMV, fragmentShader: COMMON + `
varying vec2 vUv; uniform float uL;
// terrazas: la roca sube a escalones, como las capas de una roca sedimentaria
float terrace(float h, float st){ float t = h / st; return (floor(t) + smoothstep(0.55, 0.9, fract(t))) * st; }
// farallón: contorno irregular, cima algo desigual y flancos casi verticales que se hunden en el fondo
float pillar(vec2 p, vec2 c, float r, float hgt, float sd){
  vec2 q = p - c; float a = atan(q.y, q.x);
  float rr = r * (1.0 + 0.2*sin(a*3.0 + sd*7.0) + 0.1*sin(a*5.0 + sd*3.0)) + (noise(p*1.4 + sd*9.0) - 0.5)*0.5;
  float d = length(q) - rr;
  return hgt * (0.85 + 0.3*noise(p*0.8 + sd)) - 5.0*max(d + 0.25, 0.0);
}
// bloques sueltos en la zona de rompientes; los más bajos quedan sumergidos
float boulders(vec2 p){
  vec2 cell = floor(p / 3.4); float b = -9.0;
  for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
    vec2 id = cell + vec2(float(i), float(j));
    if (hash2(id + 4.3) > 0.6) continue;
    vec2 c = (id + vec2(hash2(id + 1.7), hash2(id + 3.1))*0.8 + 0.1) * 3.4;
    float r = 0.35 + 0.65*hash2(id + 5.3), top = mix(-0.5, 1.7, hash2(id + 8.1));
    b = max(b, top - 4.0*max(length(p - c) - r + 0.1, 0.0));
  }
  return b;
}
float terr(vec2 p){
  float n1 = fbm(p*0.06 + 11.0), n2 = fbm(p*0.19 + 3.0), n3 = noise(p*0.8);
  // fondo: la profundidad baja hacia el fondo de la cala (-z), con una plataforma lavada por las olas al final
  float t = clamp((p.y + 14.0 + 4.0*(n1 - 0.5)) / 21.0, 0.0, 1.0);
  float bed = -2.4 * pow(t, 0.85) + (n2 - 0.5)*0.55*smoothstep(0.05, 0.4, t) + 0.35*(1.0 - smoothstep(0.0, 0.25, t));
  // acantilado de la izquierda y del fondo
  float cl = (-9.0 + 0.3*clamp(p.y + 6.0, -12.0, 14.0) + 3.0*(n1 - 0.5)) - p.x + (n3 - 0.5)*0.6;
  float cb = (-13.5 + 3.0*(n1 - 0.5)) - p.y + (n3 - 0.5)*0.6;
  float top = 4.6 + 1.6*n2;
  float rock = max(top*smoothstep(-0.1, 1.2, cl) - 6.0*(1.0 - smoothstep(-0.6, 0.0, cl)), top*smoothstep(-0.1, 1.2, cb) - 6.0*(1.0 - smoothstep(-0.6, 0.0, cb)));
  // farallones
  rock = max(rock, pillar(p, vec2(-1.5, -5.5), 1.7, 3.2, 1.0));
  rock = max(rock, pillar(p, vec2(4.5, -8.0), 1.3, 2.4, 2.0));
  rock = max(rock, pillar(p, vec2(6.5, -1.0), 1.0, 1.6, 3.0));
  rock = max(rock, pillar(p, vec2(-4.8, 0.5), 1.2, 2.0, 4.0));
  rock = max(rock, pillar(p, vec2(10.5, -4.5), 0.8, 1.2, 5.0));
  float zm = smoothstep(-13.0, -9.0, p.y) * (1.0 - smoothstep(2.0, 6.0, p.y));
  rock = max(rock, mix(-9.0, boulders(p), zm));
  if (rock > 0.25) rock = terrace(rock, 0.5 + 0.35*n2);
  return max(bed, rock);
}
void main(){ vec2 p = (vUv - 0.5) * uL; gl_FragColor = vec4(terr(p), 0.0, 0.0, 1.0); }` });
const hf16 = x => { const s = x & 0x8000 ? -1 : 1, e = (x >> 10) & 31, f = x & 1023; return s * (e ? Math.pow(2, e - 15) * (1 + f / 1024) : Math.pow(2, -14) * f / 1024); };
function terBake() {
  if (ROCK.rt) return;
  ROCK.rt = makeRT(ROCK.res);
  quad.material = terMat; renderer.setRenderTarget(ROCK.rt); renderer.render(simScene, simCam); renderer.setRenderTarget(null);
  // copia en la CPU (dónde está la roca, para emitir salpicaduras)
  const N = ROCK.res, b = new Uint16Array(N * N * 4); renderer.readRenderTargetPixels(ROCK.rt, 0, 0, N, N, b);
  ROCK.cpu = new Float32Array(N * N); for (let i = 0; i < N * N; i++) ROCK.cpu[i] = hf16(b[i * 4]);
  rockU.tTer.value = ROCK.rt.texture;
}
function rockH(x, z) {
  const N = ROCK.res, u = Math.min(N - 1, Math.max(0, Math.floor((x / ROCK.L + 0.5) * N))), v = Math.min(N - 1, Math.max(0, Math.floor((z / ROCK.L + 0.5) * N)));
  return ROCK.cpu[v * N + u];
}
// olas de entrada: la fase llega ya calculada en doble precisión
function rockWaves(t) {
  const c = Math.sqrt(9.81 * ROCK.hd), env = ROCK.surge > 0 ? Math.sin(Math.PI * (1 - ROCK.surge / 14)) : 0;
  const amp = S.swell * (S.light == 'tormenta' ? 1.4 : 1) * (1 + 1.2 * env);
  WM.forEach((w, i) => { const k = 2 * Math.PI / w.lam;
    rockU.uWv.value[i].set(k * Math.sin(w.a), -k * Math.cos(w.a), w.A * amp, (w.ph - c * k * t) % (2 * Math.PI)); });
}
function simPass(mat, src, dst) { simU.S.value = src.texture; quad.material = mat; renderer.setRenderTarget(dst); renderer.render(simScene, simCam); }
function simInit() {
  [rtA, rtB].forEach(r => r && r.dispose());
  rtA = makeRT(SIM.N); rtB = makeRT(SIM.N);
  quad.material = clearMat; renderer.setRenderTarget(rtA); renderer.render(simScene, simCam); renderer.setRenderTarget(rtB); renderer.render(simScene, simCam); renderer.setRenderTarget(null);
  simU.texel.value.set(1 / SIM.N, 1 / SIM.N); simU.dx.value.set(SIM.Lx / SIM.N, SIM.Lz / SIM.N); simU.H.value = SIM.H;
}
const drops = [];
// gota de masa (amt en m, negativa = hunde) y, opcional, espuma que se suma al canal w con el mismo núcleo gaussiano
function addDrop(u, v, radius, amt, foam = 0) { drops.push([u, v, radius, amt, foam]); }
function simStep(dtFrame) {
  const dt = dtFrame / SIM.sub; simU.dt.value = dt;
  const rk = S.scene == 'rocas', vm = rk ? velRockMat : velMat, hm = rk ? hRockMat : hMat;
  if (rk) { rockU.uFoamK.value = Math.exp(-dt / 3.0); ROCK.surge = Math.max(0, ROCK.surge - dtFrame); }
  for (let s = 0; s < SIM.sub; s++) {
    if (rk) rockWaves(ROCK.t + s * dt);
    simPass(vm, rtA, rtB);
    // hasta 8 gotas por fotograma, todas en la primera subiteración
    const batch = s == 0 ? drops.splice(0, 8) : [];
    batch.forEach((d, i) => { simU.drops.value[i].set(d[0], d[1], d[2], d[3]); simU.dropFoam.value[i] = d[4] || 0; });
    simU.nDrops.value = batch.length;
    simPass(hm, rtB, rtA);
  }
  if (rk) ROCK.t += dtFrame;
  simU.nDrops.value = 0;
  renderer.setRenderTarget(null);
}

// ======================= Oleaje del viento: dos cascadas en textura =======================
// Cada cascada es un trozo de mar que se repite (64 m y 9,7 m), suma de ondas de Gerstner con vectores de onda
// enteros (para que encaje en los bordes). Pasada 1: desplazamiento xyz. Pasada 2: pendiente y plegado (jacobiano),
// con mipmaps para que a lo lejos se filtre en vez de parpadear.
const CASC = { L: [64, 9.7], res: 256, nw: 32, rtD: [], rtN: [], comps: [[], []], sig: new THREE.Vector2() };
const specU = { uK: { value: [] }, uL: { value: 64 }, uChop: { value: 0.9 }, tD: { value: null }, uTexel: { value: 1 / 256 } };
const specA = new THREE.ShaderMaterial({ uniforms: specU, vertexShader: SIMV, defines: { NW: 32 }, fragmentShader: `
precision highp float; varying vec2 vUv; uniform vec4 uK[NW]; uniform float uL, uChop;
void main(){
  vec2 x = vUv * uL; vec3 d = vec3(0.0);
  for (int i = 0; i < NW; i++) { vec4 w = uK[i]; float k = length(w.xy) + 1e-5;
    float ph = dot(w.xy, x) + w.w; // la fase temporal llega ya calculada en doble precisión desde JS
    d.y += w.z * sin(ph); d.xz += uChop * w.z * (w.xy / k) * cos(ph); }
  gl_FragColor = vec4(d, 1.0);
}` });
const specB = new THREE.ShaderMaterial({ uniforms: specU, vertexShader: SIMV, fragmentShader: `
precision highp float; varying vec2 vUv; uniform sampler2D tD; uniform float uL, uTexel;
void main(){
  vec3 a = texture2D(tD, vUv + vec2(uTexel, 0.0)).xyz, b = texture2D(tD, vUv - vec2(uTexel, 0.0)).xyz;
  vec3 c = texture2D(tD, vUv + vec2(0.0, uTexel)).xyz, e = texture2D(tD, vUv - vec2(0.0, uTexel)).xyz;
  float h = 2.0 * uL * uTexel; vec3 dx = (a - b) / h, dz = (c - e) / h;
  float jxx = 1.0 + dx.x, jzz = 1.0 + dz.z;
  float J = jxx * jzz - dz.x * dx.z;                      // < 1: la superficie se comprime; < 0: la cresta se pliega
  gl_FragColor = vec4(dx.y / max(jxx, 0.2), dz.y / max(jzz, 0.2), J, 1.0);
}` });
// espuma persistente: se añade donde la cresta se pliega, se arrastra con el viento y se disuelve poco a poco
const foamU = { tPrev: { value: null }, tN0: { value: null }, tN1: { value: null }, uShift: { value: new THREE.Vector2() }, uDecay: { value: 0.99 }, uRate: { value: 0.05 }, uRatio: { value: 1 }, uJt: { value: 0.6 } };
const foamMat = new THREE.ShaderMaterial({ uniforms: foamU, vertexShader: SIMV, fragmentShader: `
precision highp float; varying vec2 vUv; uniform sampler2D tPrev, tN0, tN1; uniform vec2 uShift; uniform float uDecay, uRate, uRatio, uJt;
void main(){
  float f = texture2D(tPrev, vUv - uShift).r * uDecay;
  // plegado total: cascada grande + pequeña (nivel 0 explícito: sin él, la pequeña saldría promediada)
  float J = texture2DLodEXT(tN0, vUv, 0.0).z + texture2DLodEXT(tN1, vUv * uRatio, 0.0).z - 1.0;
  f += (1.0 - smoothstep(uJt - 0.2, uJt, J)) * uRate;
  gl_FragColor = vec4(min(f, 1.6), 0.0, 0.0, 1.0);
}` });
foamMat.extensions = { shaderTextureLOD: true };
function makeCascRT(n, mip) {
  const t = new THREE.WebGLRenderTarget(n, n, { type: THREE.HalfFloatType, format: THREE.RGBAFormat, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping,
    minFilter: mip ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false, stencilBuffer: false });
  t.texture.generateMipmaps = !!mip; if (mip) t.texture.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  return t;
}
function cascInit() {
  [...CASC.rtD, ...CASC.rtN, ...(CASC.rtF || [])].forEach(r => r.dispose());
  CASC.rtD = [makeCascRT(CASC.res, false), makeCascRT(CASC.res, false)];
  CASC.rtN = [makeCascRT(CASC.res, true), makeCascRT(CASC.res, true)];
  CASC.rtF = [makeCascRT(CASC.res, false), makeCascRT(CASC.res, false)];
  CASC.rtF.forEach(r => { quad.material = clearMat; renderer.setRenderTarget(r); renderer.render(simScene, simCam); });
  renderer.setRenderTarget(null);
  specA.defines.NW = CASC.nw; specA.needsUpdate = true;
  specU.uK.value = Array.from({ length: CASC.nw }, () => new THREE.Vector4());
  cascSpectrum();
}
// espectro del mar de viento: pendiente media según el viento, ondas más largas que el pico casi sin energía
function cascSpectrum() {
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const wind = S.wind * (S.light == 'tormenta' ? 1.4 : 1), wa = S.dir * Math.PI / 180;
  const lp = 4 + 18 * Math.min(wind, 1.6);                    // longitud de onda del pico (m)
  const sigma = Math.min(0.3, 0.025 + 0.12 * wind);           // pendiente media buscada (Cox y Munk, a ojo)
  const ranges = [[2.4, 45], [0.25, 2.4]], nTot = CASC.nw * 2;
  CASC.comps = CASC.L.map((L, c) => {
    const out = [], used = new Set(); let tries = 0, s2 = 0;
    while (out.length < CASC.nw && tries++ < 2000) {
      const [a, b] = ranges[c], lam = a * Math.pow(b / a, rnd());
      const g = Math.sqrt(-2 * Math.log(rnd() + 1e-9)) * Math.cos(2 * Math.PI * rnd());
      const th = wa + g * 0.55;
      let m = Math.round(L * Math.cos(th) / lam), n = Math.round(L * Math.sin(th) / lam);
      if (!m && !n) m = 1;
      const key = m + ',' + n; if (used.has(key)) continue; used.add(key);
      const kx = 2 * Math.PI * m / L, kz = 2 * Math.PI * n / L, k = Math.hypot(kx, kz), lr = 2 * Math.PI / k;
      const w = lr < lp ? 1 : Math.exp(-(lr / lp - 1) * 3);
      const ka = sigma * Math.sqrt(2 / nTot) * w * (0.6 + 0.8 * rnd());
      out.push({ kx, kz, a: ka / k, ph: rnd() * 2 * Math.PI, om: Math.sqrt(9.81 * k) });
      s2 += ka * ka * 0.5;
    }
    CASC.sig.setComponent(c, s2);
    return out;
  });
  waterU.uCSig.value.copy(CASC.sig);
}
function cascStep(t, dt) {
  for (let c = 0; c < 2; c++) {
    CASC.comps[c].forEach((w, i) => specU.uK.value[i].set(w.kx, w.kz, w.a, (w.ph - w.om * t) % (2 * Math.PI)));
    for (let i = CASC.comps[c].length; i < CASC.nw; i++) specU.uK.value[i].set(0, 0, 0, 0);
    specU.uL.value = CASC.L[c]; specU.uTexel.value = 1 / CASC.res;
    quad.material = specA; renderer.setRenderTarget(CASC.rtD[c]); renderer.render(simScene, simCam);
    specU.tD.value = CASC.rtD[c].texture;
    quad.material = specB; renderer.setRenderTarget(CASC.rtN[c]); renderer.render(simScene, simCam);
  }
  // espuma: dura unos 2,5 s y deriva con el viento a 0,3 m/s
  const wd = waterU.uWindDir.value;
  foamU.tPrev.value = CASC.rtF[0].texture; foamU.tN0.value = CASC.rtN[0].texture; foamU.tN1.value = CASC.rtN[1].texture;
  foamU.uRatio.value = CASC.L[0] / CASC.L[1]; foamU.uShift.value.set(wd.x, wd.y).multiplyScalar(0.3 * dt / CASC.L[0]);
  // sin viento no rompe nada; el mar de fondo empuja las crestas a romper antes
  const wv = Math.min(Math.max((waterU.uWind.value - 0.35) * 0.9 + (waterU.uSwell.value - 0.8) * 0.25, 0), 1);
  foamU.uDecay.value = Math.exp(-dt / 2.5); foamU.uRate.value = dt * 4 * Math.min(wv / 0.15, 1);
  foamU.uJt.value = 0.87 - 0.13 * waterU.uWind.value + (waterU.uSwell.value - 0.8) * 0.06;
  quad.material = foamMat; renderer.setRenderTarget(CASC.rtF[1]); renderer.render(simScene, simCam);
  CASC.rtF.reverse();
  renderer.setRenderTarget(null);
  waterU.tC0D.value = CASC.rtD[0].texture; waterU.tC0N.value = CASC.rtN[0].texture; waterU.tC1N.value = CASC.rtN[1].texture;
  waterU.tFoam.value = CASC.rtF[0].texture;
}
// desplazamiento de la cascada grande en CPU (para que tocar el agua acierte también con mar de viento)
function cascCPU(x, z, o) {
  if (!CASC.comps[0].length) return o;
  const t = U.uTime.value, ch = specU.uChop.value;
  for (const w of CASC.comps[0]) { const k = Math.hypot(w.kx, w.kz), ph = w.kx * x + w.kz * z + w.ph - w.om * t;
    o.y += w.a * Math.sin(ph); o.x += ch * w.a * w.kx / k * Math.cos(ph); o.z += ch * w.a * w.kz / k * Math.cos(ph); }
  return o;
}

// ======================= Uniformes del agua y oleaje de fondo =======================
const waterU = Object.assign({}, U, {
  tSim: { value: null }, tTer: rockU.tTer, uSimL: { value: 70 }, uRocks: { value: 0 },
  uWind: { value: 0.7 }, uWindDir: { value: new THREE.Vector2(1, 0) }, uSwell: { value: 1 }, uFoam: { value: 1 }, uRain: { value: 0 }, uCam: { value: new V3() },
  uW: { value: Array.from({ length: 6 }, () => new THREE.Vector4()) },
  tC0D: { value: null }, tC0N: { value: null }, tC1N: { value: null }, tFoam: { value: null }, uCL: { value: new THREE.Vector2(...CASC.L) }, uCSig: { value: new THREE.Vector2() }
});
function setWaves() {
  const base = S.dir * Math.PI / 180, sw = S.swell * (S.light == 'tormenta' ? 1.5 : 1);
  const L = [62, 37, 24, 15, 9.5, 6.2], sp = [0, 0.35, -0.42, 0.6, -0.75, 0.95], st = [0.075, 0.085, 0.09, 0.085, 0.075, 0.065];
  waterU.uW.value.forEach((v, i) => {
    // con cascadas, las tres olas cortas de Gerstner las sustituye el mar de viento en textura
    const a = base + sp[i], amp = i >= 3 ? 0 : (i < 3 ? sw : 0.5 * sw + 0.6 * S.wind) * st[i] * L[i] / (2 * Math.PI) * (i < 3 ? 1 : 0.9);
    v.set(Math.cos(a), Math.sin(a), amp, L[i]);
  });
  waterU.uWindDir.value.set(Math.cos(base), Math.sin(base));
  cascSpectrum();
}

// copia en CPU del desplazamiento de Gerstner del sombreador de vértices
function gerstnerCPU(x, z) {
  const o = new V3(), t = U.uTime.value;
  waterU.uW.value.forEach((w, i) => {
    const k = 2 * Math.PI / w.w, om = Math.sqrt(9.81 * k), A = w.z;
    const ph = k * (w.x * x + w.y * z) - om * t + i * 1.7, Q = Math.min(0.55 / (k * A * 6 + 1e-4), 1);
    o.x += Q * A * w.x * Math.cos(ph); o.z += Q * A * w.y * Math.cos(ph); o.y += A * Math.sin(ph);
  });
  return cascCPU(x, z, o);
}
