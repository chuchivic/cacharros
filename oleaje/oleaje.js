// Motor de Oleaje: interfaz, mar, rocas, piscina, cielo, luz y sonido. Lo cargan ./index.html (Malla) y ../oleaje-realista/ (Realista).
// Realista define antes window.AGUA3D (agua3d.js), que sustituye la simulación de aguas someras por un fluido 3D; sin él, esto es Malla.
// ---- utilidades comunes de la interfaz ----
const $ = id => document.getElementById(id);
const Shell = {
  // coloca el lienzo en la zona libre (sin panel) y avisa a la app
  layout(onResize, opts = {}) {
    const stage = $('stage'), panel = $('panel');
    const fit = () => {
      const W = innerWidth, H = innerHeight, r = panel.getBoundingClientRect(), mob = W <= 760;
      const top = mob ? (opts.mobTop ?? 58) : 0;
      stage.style.top = top + 'px';
      stage.style.right = mob ? '0px' : Math.max(0, W - r.left + 10) + 'px';
      stage.style.bottom = mob && r.height ? Math.max(0, H - r.top) + 'px' : '0px';
      onResize(stage.clientWidth, stage.clientHeight);
    };
    addEventListener('resize', fit);
    new ResizeObserver(fit).observe(panel);
    const tg = $('toggle'), texts = [tg.textContent, 'Menos opciones'];
    tg.addEventListener('click', () => { const c = panel.classList.toggle('closed'); tg.setAttribute('aria-expanded', !c); tg.textContent = texts[c ? 0 : 1]; });
    panel.classList.add('closed');
    // en móvil el menú se puede ocultar del todo para ver el agua a pantalla completa
    const setHidden = h => {
      document.body.classList.toggle('nopanel', h);
      $('show').setAttribute('aria-expanded', !h);
      try { localStorage.setItem('oleaje-nopanel', h ? '1' : '0'); } catch (e) {}
      requestAnimationFrame(fit);
    };
    $('hide').addEventListener('click', () => { setHidden(true); $('show').focus(); });
    $('show').addEventListener('click', () => setHidden(false));
    let saved = null; try { saved = localStorage.getItem('oleaje-nopanel'); } catch (e) {}
    if (saved == '1') document.body.classList.add('nopanel');
    fit();
    return fit;
  },
  // grupo de botones con uno pulsado
  pick(id, attr, value, onPick) {
    const box = $(id);
    const set = v => box.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset[attr] == v));
    box.addEventListener('click', e => { const b = e.target.closest('button'); if (b) { set(b.dataset[attr]); onPick(b.dataset[attr]); } });
    set(value);
    return set;
  },
  range(id, fmt, on) {
    const inp = $(id), out = $(id + 'O');
    const f = () => { if (out) out.textContent = fmt(+inp.value); on(+inp.value); };
    inp.addEventListener('input', f); f();
    return v => { inp.value = v; f(); };
  },
  check(id, on) { const c = $(id); c.addEventListener('change', () => on(c.checked)); on(c.checked); },
  fps(text) {
    const s = Shell._f || (Shell._f = { t: 0, n: 0, last: performance.now() });
    const now = performance.now(); s.t += now - s.last; s.last = now; s.n++;
    if (s.t > 500) { $('stats').innerHTML = text(Math.round(s.n * 1000 / s.t)); s.t = 0; s.n = 0; }
  },
  snap(fn) { try { window.claude?.hot?.snapshot?.(fn); } catch (e) {} },
  start(fn) { const h = window.claude?.hot; h?.ready ? h.ready(d => fn(d || {})) : fn(h?.data ?? {}); },
  dpr(max = 2) { return Math.min(devicePixelRatio || 1, max); }
};

{
// ======================= Oleaje: agua hiperrealista =======================
if (!window.THREE) { $('load').textContent = 'No se pudo cargar el motor 3D. Recarga la página.'; throw new Error('three'); }
const V3 = THREE.Vector3;
const S = { scene: 'mar', mode: 'cam', light: 'tarde', wind: 0.7, swell: 1.0, foam: 1, dir: 200, rain: false, quality: 1, sound: true };
const MOB = Math.min(innerWidth, innerHeight) <= 760;
if (MOB) S.quality = 0;
const Q0 = S.quality; // calidad de partida en este aparato
const REAL = window.AGUA3D || null; // fluido 3D (sólo en la versión Realista)
let A3 = REAL;                      // null también si el aparato no tiene WebGPU: entonces el agua es la de Malla
// rumbo del mar (radianes): el del mando; en las rocas de Realista, sin salirse de lo que deja el acantilado, para que dentro y fuera de la cala vaya igual
const rumbo = () => (A3 && S.scene == 'rocas' ? A3.dirRocas(S.dir) : S.dir) * Math.PI / 180;
// Los ajustes van en la URL (scene, light, wind, swell, foam, dir, rain, sound, mode, q, cam): los comparten todas las versiones de
// Oleaje, los lee y escribe ../versiones-oleaje.js y están explicados en ../README.md. Además, para pruebas reproducibles:
//   ?t=segundos (congela el tiempo)  ?ui=0 (sin panel)
//   ?gpu (tiempo de GPU en la cabecera); en la consola, await __oleaje.medir(3000) da fps y ms de GPU
const QS = new URLSearchParams(location.search);
const qNum = k => { const v = QS.get(k); return v !== null && v !== '' && isFinite(+v) ? +v : null; };
const T_FIX = qNum('t');
const errLog = [];
{ const ce = console.error.bind(console); console.error = (...a) => { errLog.push(a.map(String).join(' ').slice(0, 2000)); ce(...a); }; }
addEventListener('error', ev => errLog.push(String(ev.message)));

let renderer;
try { renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' }); }
catch (err) { $('load').innerHTML = 'Tu navegador no ha podido iniciar los gráficos 3D (WebGL).<br>Cierra la pestaña y vuelve a abrirla, o prueba en otro navegador.'; throw err; }
renderer.domElement.addEventListener('webglcontextlost', ev => { ev.preventDefault(); const d = document.createElement('div'); d.id = 'lost'; d.style.cssText = 'position:fixed;inset:0;display:grid;place-items:center;color:#eaf6f7;font-size:16px;background:rgba(4,35,43,.7);z-index:5'; d.innerHTML = '<div style="text-align:center">La tarjeta gráfica se ha reiniciado.<br><br><button onclick="location.reload()" style="font:inherit;padding:10px 18px;border-radius:10px;border:0;background:#6fe0d6;color:#03282d;cursor:pointer">Recargar</button></div>'; document.body.appendChild(d); });
renderer.setPixelRatio(Math.min(devicePixelRatio, MOB ? 1.5 : 2));
renderer.autoClear = false; renderer.outputEncoding = THREE.sRGBEncoding;
$('stage').appendChild(renderer.domElement);
const gl = renderer.getContext();
const noSim = /nosim/.test(location.search);
const canSim = !noSim && (renderer.capabilities.isWebGL2 ? !!renderer.extensions.get('EXT_color_buffer_float') : !!(renderer.extensions.get('OES_texture_half_float') && renderer.extensions.get('EXT_color_buffer_half_float')));
const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 3000);
const scene = new THREE.Scene();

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

// ----------------------- Cielo -----------------------
const sky = new THREE.Mesh(new THREE.SphereGeometry(1500, 48, 24), new THREE.ShaderMaterial({
  uniforms: U, side: THREE.BackSide, depthWrite: false,
  vertexShader: `varying vec3 vD; void main(){ vD = normalize(position); vec4 p = projectionMatrix*modelViewMatrix*vec4(position,1.0); gl_Position = p.xyww; }`,
  fragmentShader: COMMON + `varying vec3 vD; void main(){ gl_FragColor = vec4(toScreen(skyCol(normalize(vD))), 1.0); }`
}));
// el cielo se pinta después de lo opaco: la prueba de profundidad descarta los píxeles tapados por el agua
// (antes se calculaba el cielo entero, con sus nubes, también debajo del mar)
sky.renderOrder = 10; scene.add(sky);

// ======================= Simulación de aguas someras (GPU) =======================
const SIM = { N: 256, Lx: 8, Lz: 8, H: 1.2, sub: 4 };
const simCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), simScene = new THREE.Scene();
const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); simScene.add(quad);
let rtA, rtB, rtC;
function makeRT(N) {
  const isGL2 = renderer.capabilities.isWebGL2;
  return new THREE.WebGLRenderTarget(N, N, { type: isGL2 ? THREE.HalfFloatType : THREE.HalfFloatType, format: THREE.RGBAFormat, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, wrapS: THREE.ClampToEdgeWrapping, wrapT: THREE.ClampToEdgeWrapping, depthBuffer: false, stencilBuffer: false });
}
const SIMV = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;
const simU = {
  S: { value: null }, texel: { value: new THREE.Vector2() }, dt: { value: 0.004 }, dx: { value: new THREE.Vector2() }, H: { value: 1 }, accel: { value: new THREE.Vector2() },
  walls: { value: 1 }, foamGen: { value: 1 }, adv: { value: 0.25 }, tvd: { value: 0 }, drops: { value: Array.from({ length: 8 }, () => new THREE.Vector4()) }, dropFoam: { value: new Array(8).fill(0) }, nDrops: { value: 0 }
};
const velMat = new THREE.ShaderMaterial({ uniforms: simU, vertexShader: SIMV, fragmentShader: `
precision highp float; varying vec2 vUv; uniform sampler2D S; uniform vec2 texel, dx, accel; uniform float dt, walls, foamGen, H, adv, tvd;
vec2 minmod2(vec2 a, vec2 b){ return 0.5*(sign(a) + sign(b))*min(abs(a), abs(b)); }
void main(){
  vec4 c = texture2D(S, vUv);
  vec4 l = texture2D(S, vUv - vec2(texel.x,0.)), r = texture2D(S, vUv + vec2(texel.x,0.));
  vec4 d = texture2D(S, vUv - vec2(0.,texel.y)), u = texture2D(S, vUv + vec2(0.,texel.y));
  vec2 grad = vec2(r.x - l.x, u.x - d.x) / (2.0*dx);
  float slope = length(grad);
  // (probada la advección semilagrangiana de la velocidad: en la malla colocada dejaba un pico inestable en un punto)
  vec2 vel = c.yz + dt * (-9.81*grad + accel);
  // piscina: advección no lineal de la velocidad (u·∇u). Sin ella las ondas se cruzan como si fueran lineales y el frente
  // nunca se empina; con ella la cresta se adelanta a su valle, el frente se frunce y las olas que chocan se deforman entre sí
  // (diferencias contracorriente: las centradas dejaban agujas en la malla colocada. adv = 0,25: con 0,6 o más la malla colocada
  // acaba llena de agujas tras varias sacudidas; con 0,25 aguanta agitar y ola gigante repetidas)
  // Probado un esquema TVD (contracorriente de segundo orden con limitador minmod, uniforme tvd = 1): con 0,25 aguanta igual (algo
  // menos difusivo), pero con 0,4, 0,6 y 1,0 la malla se satura igual que con el de primer orden (hMin en el tope, espuma 1, vMax 6)
  // tras 2 sacudidas y 3 olas gigantes seguidas. La inestabilidad no viene de la calidad de la derivada sino de la malla colocada
  // (modos de damero que la advección alimenta): no sirve un esquema mejor, habría que amortiguar la celda cuando se dispara el
  // detector de choques o pasar a malla escalonada. Por eso tvd = 0 por defecto y adv = 0,25.
  if (walls > 0.5 && adv > 0.0) {
    vec2 ddx, ddy;
    if (tvd > 0.5) {
      // contracorriente de segundo orden con limitador minmod (TVD): la derivada de primer orden más media corrección de la
      // curvatura aguas arriba, limitada por la curvatura local para no crear máximos nuevos (los de primer orden difunden demasiado)
      vec2 ll = texture2D(S, vUv - vec2(2.0*texel.x,0.)).yz, rr = texture2D(S, vUv + vec2(2.0*texel.x,0.)).yz;
      vec2 dd = texture2D(S, vUv - vec2(0.,2.0*texel.y)).yz, uu = texture2D(S, vUv + vec2(0.,2.0*texel.y)).yz;
      vec2 gm = c.yz - l.yz, gp = r.yz - c.yz;
      ddx = (c.y > 0.0 ? gm + 0.5*minmod2(gm - (l.yz - ll), gp - gm) : gp - 0.5*minmod2((rr - r.yz) - gp, gp - gm)) / dx.x;
      gm = c.yz - d.yz; gp = u.yz - c.yz;
      ddy = (c.z > 0.0 ? gm + 0.5*minmod2(gm - (d.yz - dd), gp - gm) : gp - 0.5*minmod2((uu - u.yz) - gp, gp - gm)) / dx.y;
    } else {
      vec4 dxm = (c - l) / dx.x, dxp = (r - c) / dx.x, dym = (c - d) / dx.y, dyp = (u - c) / dx.y;
      ddx = c.y > 0.0 ? dxm.yz : dxp.yz; ddy = c.z > 0.0 ? dym.yz : dyp.yz;
    }
    vel -= adv * dt * (c.y * ddx + c.z * ddy);
  }
  // viscosidad numérica (estabiliza la malla colocada); mucho más fuerte donde la pendiente es de ola rompiendo
  // (así el frente de un choque se queda en un escalón suave en vez de oscilar)
  float steep = walls > 0.5 ? smoothstep(0.12, 0.45, slope) : 0.0;
  vec2 lap = (l.yz + r.yz + d.yz + u.yz - 4.0*c.yz);
  vel += lap * (0.06 + 0.13*steep);
  vel *= 0.9995;
  vel = clamp(vel, vec2(-4.5), vec2(4.5)); // red de seguridad contra inestabilidades
  // advección de la espuma por la corriente
  vec2 back = vUv - vel*dt*texel/dx;
  float foam = texture2D(S, back).w * (walls > 0.5 ? 0.989 : 0.994);
  float div = (r.y - l.y)/(2.0*dx.x) + (u.z - d.z)/(2.0*dx.y);
  // piscina (paredes): sólo espuma de verdad al romper (pendiente y convergencia altas), no por mera corriente;
  // un vaso de agua limpia chapotea con menos espuma que el mar
  float pw = walls > 0.5 ? 1.0 : 0.0;
  foam += foamGen * dt * (smoothstep(mix(0.18, 0.4, pw), mix(0.6, 0.95, pw), slope)*mix(6.0, 4.0, pw) + smoothstep(mix(0.6, 1.6, pw), mix(3.0, 4.5, pw), -div*H)*mix(4.0, 3.0, pw) + smoothstep(1.0, 3.0, length(vel))*mix(2.0, 0.0, pw));
  foam = clamp(foam, 0.0, 1.0);
  if (walls > 0.5) {
    if (vUv.x < texel.x*1.5 || vUv.x > 1.0 - texel.x*1.5) vel.x = 0.0;
    if (vUv.y < texel.y*1.5 || vUv.y > 1.0 - texel.y*1.5) vel.y = 0.0;
  } else {
    // esponja: el borde absorbe las olas en mar abierto
    float e = min(min(vUv.x, 1.0-vUv.x), min(vUv.y, 1.0-vUv.y));
    vel *= mix(0.9, 1.0, smoothstep(0.0, 0.12, e));
  }
  gl_FragColor = vec4(c.x, vel, foam);
}` });
const hMat = new THREE.ShaderMaterial({ uniforms: simU, vertexShader: SIMV, fragmentShader: `
precision highp float; varying vec2 vUv; uniform sampler2D S; uniform vec2 texel, dx; uniform float dt, H, walls; uniform vec4 drops[8]; uniform float dropFoam[8]; uniform float nDrops;
void main(){
  vec4 c = texture2D(S, vUv);
  vec4 l = texture2D(S, vUv - vec2(texel.x,0.)), r = texture2D(S, vUv + vec2(texel.x,0.));
  vec4 d = texture2D(S, vUv - vec2(0.,texel.y)), u = texture2D(S, vUv + vec2(0.,texel.y));
  float depth = max(0.05, H + c.x);
  float div = (r.y*max(0.05,H+r.x) - l.y*max(0.05,H+l.x))/(2.0*dx.x) + (u.z*max(0.05,H+u.x) - d.z*max(0.05,H+d.x))/(2.0*dx.y);
  float h = c.x - dt*div;
  // difusión de la altura: más fuerte en los frentes empinados de la piscina para que el choque no deje rizado
  float st = walls > 0.5 ? smoothstep(0.12, 0.45, length(vec2(r.x - l.x, u.x - d.x) / (2.0*dx))) : 0.0;
  h += (l.x + r.x + d.x + u.x - 4.0*c.x) * (0.025 + 0.1*st);
  if (walls < 0.5) { float e = min(min(vUv.x, 1.0-vUv.x), min(vUv.y, 1.0-vUv.y)); h *= mix(0.93, 1.0, smoothstep(0.0, 0.12, e)); }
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
  if (!canSim) return;
  [rtA, rtB].forEach(r => r && r.dispose());
  rtA = makeRT(SIM.N); rtB = makeRT(SIM.N);
  quad.material = clearMat; renderer.setRenderTarget(rtA); renderer.render(simScene, simCam); renderer.setRenderTarget(rtB); renderer.render(simScene, simCam); renderer.setRenderTarget(null);
  simU.texel.value.set(1 / SIM.N, 1 / SIM.N); simU.dx.value.set(SIM.Lx / SIM.N, SIM.Lz / SIM.N); simU.H.value = SIM.H;
}
const drops = [];
// gota de masa (amt en m, negativa = hunde) y, opcional, espuma que se suma al canal w con el mismo núcleo gaussiano
function addDrop(u, v, radius, amt, foam = 0) { drops.push([u, v, radius, amt, foam]); }
function simStep(dtFrame, accel) {
  if (!canSim) return;
  if (A3) { ROCK.surge = Math.max(0, ROCK.surge - dtFrame); A3.paso(dtFrame, drops.splice(0)); return; } // la altura del agua la da el fluido 3D
  const dt = dtFrame / SIM.sub; simU.dt.value = dt; simU.accel.value.copy(accel);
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
const CASC = { on: canSim && renderer.capabilities.isWebGL2, L: [64, 9.7], res: 256, nw: 32, rtD: [], rtN: [], comps: [[], []], sig: new THREE.Vector2() };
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
  if (!CASC.on) return;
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
  if (!CASC.on) return;
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const wind = S.wind * (S.light == 'tormenta' ? 1.4 : 1), wa = rumbo(), abre = A3 && S.scene == 'rocas' ? [0.8, 1.05] : [0.55, 0.55]; // abanico: en la cala, rizo de muchas direcciones
  const lp = 4 + 18 * Math.min(wind, 1.6);                    // longitud de onda del pico (m)
  const sigma = Math.min(0.3, 0.025 + 0.12 * wind);           // pendiente media buscada (Cox y Munk, a ojo)
  const ranges = [[2.4, 45], [0.25, 2.4]], nTot = CASC.nw * 2;
  CASC.comps = CASC.L.map((L, c) => {
    const out = [], used = new Set(); let tries = 0, s2 = 0;
    while (out.length < CASC.nw && tries++ < 2000) {
      const [a, b] = ranges[c], lam = a * Math.pow(b / a, rnd());
      const g = Math.sqrt(-2 * Math.log(rnd() + 1e-9)) * Math.cos(2 * Math.PI * rnd());
      const th = wa + g * abre[c];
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
  if (!CASC.on || S.scene == 'piscina') return;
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
  if (!CASC.on || !CASC.comps[0].length) return o;
  const t = U.uTime.value, ch = specU.uChop.value;
  for (const w of CASC.comps[0]) { const k = Math.hypot(w.kx, w.kz), ph = w.kx * x + w.kz * z + w.ph - w.om * t;
    o.y += w.a * Math.sin(ph); o.x += ch * w.a * w.kx / k * Math.cos(ph); o.z += ch * w.a * w.kz / k * Math.cos(ph); }
  return o;
}

// ======================= Agua: material =======================
const waterU = Object.assign({}, U, {
  tSim: { value: null }, uSimOn: { value: canSim ? 1 : 0 }, uSimL: { value: new THREE.Vector2(8, 8) }, uSimC: { value: new THREE.Vector2() }, uSimTexel: { value: 1 / 256 },
  uWind: { value: 0.7 }, uWindDir: { value: new THREE.Vector2(1, 0) }, uSwell: { value: 0.8 }, uFoam: { value: 1 }, uCam: { value: new V3() },
  uW: { value: [new THREE.Vector4(), new THREE.Vector4(), new THREE.Vector4(), new THREE.Vector4(), new THREE.Vector4(), new THREE.Vector4()] },
  uPool: { value: 0 }, uDepth: { value: 1.2 }, uHalf: { value: new THREE.Vector2(4, 2) }, uRain: { value: 0 }, uFree: { value: 0.8 },
  tC0D: { value: null }, tC0N: { value: null }, tC1N: { value: null }, tFoam: { value: null }, uCL: { value: new THREE.Vector2(...CASC.L) },
  uCSig: { value: new THREE.Vector2() }, uCascOn: { value: 0 }, uCRes: { value: 256 },
  tCaus: { value: null }, uSunL: { value: new V3(0, 1, 0) }, tTer: rockU.tTer
});
// rizos del viento (los usan el agua y las cáusticas de la piscina; necesitan uWind y uWindDir)
const RIPPLES = `
#ifndef RIP
#define RIP 10
#endif
// olas pequeñas del viento: muchas longitudes de onda con la relación de dispersión real
// rugosidad irregular de pequeña escala (gradiente analítico del fbm)
vec2 rugoGrad(vec2 p, float amp, float fp, out float lost){
  vec2 q = p*0.9 + uWindDir*uTime*0.6;
  float r = 0.9 * 0.08 * (0.3 + uWind) * amp, aaR = clamp(1.1/(fp*6.0) - 0.5, 0.0, 1.0);
  lost = r*r*0.5*(1.0 - aaR*aaR);
  return fbmGrad(q) * r * aaR;
}
// fp: tamaño del píxel en metros. Los rizos que no caben en pantalla (menos de ~6 píxeles por longitud de onda)
// se apagan para que no parpadeen, y su pendiente pasa a 'lost', que ensancha el brillo del sol (como en el mar real)
vec2 rippleGrad(vec2 p, float fade, float fp, out float lost){
  vec2 g = vec2(0.0); lost = 0.0;
  float wa = atan(uWindDir.y, uWindDir.x);
  for (int i=0;i<RIP;i++){ float fi = float(i);
    float ang = wa + (hash1(fi*1.73+0.1)-0.5)*3.0;
    vec2 d = vec2(cos(ang), sin(ang));
    float lam = mix(0.18, 4.5, pow(hash1(fi*3.17+0.7), 1.7));
    float k = 6.2831853/lam; float om = sqrt(9.81*k + 0.074/1000.0*k*k*k);
    float A = (0.03 + 0.02*hash1(fi*7.1)) / k * uWind;
    float ph = k*dot(d,p) - om*uTime + hash1(fi*11.3)*6.2831;
    // crestas cortas: cada tren de rizos sólo existe a parches (como en el mar real)
    float env = smoothstep(0.25, 0.85, noise(p * (0.55/lam) + vec2(fi*7.3, fi*3.9)));
    float s = A*k * env * 1.8 * sqrt(10.0/float(RIP)) * fade; // con menos trenes, misma rugosidad media
    float aa = clamp(lam/(fp*6.0) - 0.5, 0.0, 1.0);
    g += s*aa*d*cos(ph);
    lost += s*s*0.5*(1.0 - aa*aa);
  }
  float l2;
  g += rugoGrad(p, fade, fp, l2); lost += l2;
  return g;
}`;
// vaso de la piscina (coordenadas locales, superficie en reposo en y=0): azulejos y luz del sol.
// Necesita uHalf, uDepth, uFree, uSunL (sol en coordenadas del vaso) y tCaus.
const POOL_GLSL = `
vec3 tiles(vec3 p, vec3 n){
  bool wallF = abs(n.y) < 0.5;
  vec2 t = !wallF ? p.xz : (abs(n.x) > 0.5 ? p.zy : p.xy);
  // franja de gresite azul oscuro en la línea del agua, como en las piscinas de verdad
  bool band = wallF && p.y > -0.16 && p.y < 0.1;
  float sz = band ? 0.05 : 0.25;
  vec2 f = fract(t / sz), id = floor(t / sz);
  float w = length(fwidth(t)) / sz;
  float gl = 0.035 * 0.25 / sz;
  float grout = smoothstep(0.0, gl + w, min(min(f.x,1.0-f.x), min(f.y,1.0-f.y)));
  grout = mix(grout, 1.0 - gl*1.6, clamp(w*4.0 - 0.5, 0.0, 1.0)); // de lejos, la junta se funde
  vec3 c = vec3(0.6, 0.84, 0.88) * (0.92 + 0.08*hash2(id));
  if (band) c = vec3(0.06, 0.26, 0.42) * (0.85 + 0.3*hash2(id));
  if (!wallF && abs(p.z) < 0.14 && abs(p.x) < uHalf.x - 0.6) c = vec3(0.05, 0.22, 0.38);
  return mix(band ? vec3(0.5, 0.6, 0.62) : vec3(0.75, 0.82, 0.83), c, grout);
}
// luz del cielo (sigue al cielo: fría de día, cálida y tenue al ocaso) y del sol (casi nada con el cielo cubierto)
vec3 poolAmb(){ vec3 sk = mix(uHorizon, uZenith, 0.6); return mix(vec3(dot(sk, vec3(0.333))), sk, 0.6) * 1.1; }
vec3 poolSun(){ return uSunCol * 0.32 * (1.0 - uCloudy*0.85); }
// divisor sin ceros que conserva el signo (con el signo cambiado, el rayo casi paralelo a una pared salía hacia atrás)
float nz(float a){ return abs(a) < 1e-4 ? (a > 0.0 ? 1e-4 : -1e-4) : a; }
float inBox(vec2 e){ return smoothstep(-0.02, 0.03, uHalf.x - abs(e.x)) * smoothstep(-0.02, 0.03, uHalf.y - abs(e.y)); }
// luz del sol sobre el agua: el muro de enfrente da sombra al sol bajo
float sunAbove(vec3 p, vec3 n, vec3 L){
  vec2 e = p.xz + L.xz * ((uFree - p.y) / max(L.y, 0.02));
  return max(dot(n, L), 0.0) * inBox(e);
}
// luz bajo el agua: rayo de sol refractado (r0), sombra de los muros y cáusticas
float sunUnder(vec3 p, vec3 n, vec3 r0, vec3 L){
  float ndl = max(dot(n, -r0), 0.0);
  // suelo: la textura de cáusticas ya lleva la concentración de la luz y las sombras de los muros
  // (los focos muy intensos se comprimen: el disco del sol y la turbidez los ensanchan en la realidad)
  if (abs(n.y) > 0.5) { float I = texture2D(tCaus, vec2(p.x/(uHalf.x*2.0) + 0.5, 0.5 - p.z/(uHalf.y*2.0))).r; return ndl * I / (1.0 + I*0.15); }
  // paredes: ¿entró la luz por dentro del vaso? (bajo el agua y por encima, donde asoma el muro)
  vec3 e = p - r0 * (p.y / r0.y);
  float lit = inBox(e.xz) * inBox(e.xz + L.xz * (uFree / max(L.y, 0.02)));
  // cerca de la superficie la luz aún no ha tenido sitio para concentrarse
  vec2 cuv = clamp(vec2(e.x/(uHalf.x*2.0) + 0.5, 0.5 - e.z/(uHalf.y*2.0)), 0.0, 1.0);
  float I = mix(1.0, texture2D(tCaus, cuv).r, clamp(-p.y / uDepth, 0.0, 1.0) * 0.7);
  return ndl * lit * I;
}
`;
// Realista: en la cala el agua es el fluido, y el mar que la rodea por +x y +z son los mismos trenes de olas que le entran (uTr: kx, kz, amplitud, fase),
// así que en el borde coinciden. El mar de fondo largo aparece al alejarse: sumado junto a la roca dejaba picos blancos en la pared
const NTR = REAL ? REAL.Fluido.NOLA : 1;
// el terreno por fuera del mapa repite su borde y a la derecha se hunde; en Realista, además, las piedras del borde no se estiran mar adentro
const FONDO_FUERA = `float fondoFuera(float h, vec2 p, float L){
#ifdef FLUIDO3D
  h = mix(h, min(h, -2.4*pow(clamp((p.y + 14.0)/21.0, 0.0, 1.0), 0.85)), smoothstep(-10.5, -9.0, p.y) * smoothstep(0.5*L - 0.5, 0.5*L + 1.5, p.x));
#endif
  return mix(h, -2.4, smoothstep(L*0.5, L*0.5 + 12.0, p.x)); }
`;
const FUERA = `#ifdef FLUIDO3D
uniform vec4 uTr[${NTR}];
float dentro(vec2 s){ return smoothstep(0.015, 0.1, min(1.0 - s.x, 1.0 - s.y)); }                        // 1 = manda el fluido, 0 = los trenes
float hastaCala(vec2 p){ return max(max(p.x, p.y) - 0.5*uSimL.x, 0.0); }                                 // metros mar adentro
float lejos(vec2 p){ return smoothstep(0.0, 70.0, hastaCala(p)); }
` + FONDO_FUERA + `float terFuera(vec2 s){ return fondoFuera(texture2D(tTer, clamp(s, 0.0, 1.0)).x, (s - 0.5)*uSimL.x, uSimL.x); }
// altura (y) y pendiente (x, z) de los trenes; los cortos se apagan antes de que la malla y los píxeles dejen de poder con ellos
vec3 trenes(vec2 p){
  vec3 o = vec3(0.0); float d = hastaCala(p);
  for (int i=0;i<${NTR};i++){ vec4 w = uTr[i]; float ph = dot(w.xy, p) + w.w, A = w.z * (1.0 - smoothstep(0.4, 1.1, d*length(w.xy)*0.0159)); o += A * vec3(w.x*cos(ph), sin(ph), w.y*cos(ph)); }
  float t = o.y / 1.35; t *= t;
  return o * pow(1.0 + t*t, -0.25) * max(smoothstep(-9.0, 2.0, p.y), smoothstep(20.0, 32.0, p.x));       // mismo tope y mismo bajío que en fluido.js
}
#endif
`;
const WATER_V = `
uniform sampler2D tSim, tC0D; uniform float uSimOn, uPool, uFree, uCascOn; uniform vec2 uSimL, uSimC, uCL; uniform vec4 uW[6]; uniform float uTime;
varying vec3 vWorld; varying vec2 vGrid; varying vec2 vSimUv; varying float vH;
#ifdef ROCKS
uniform sampler2D tTer;
#endif
` + FUERA + `vec3 gerstner(vec2 p, out float hsum){
  vec3 o = vec3(0.0); hsum = 0.0;
  for (int i=0;i<6;i++){ vec4 w = uW[i]; vec2 d = w.xy; float A = w.z; float k = 6.2831853/w.w; float om = sqrt(9.81*k);
    float ph = k*dot(d,p) - om*uTime + float(i)*1.7; float Q = 0.55/(k*A*6.0 + 1e-4);
    o.xz += min(Q,1.0)*A*d*cos(ph); o.y += A*sin(ph); }
  hsum = o.y; return o;
}
void main(){
  vec4 wp = modelMatrix * vec4(position, 1.0);
  vec2 g = uPool > 0.5 ? position.xz : wp.xz;
  vGrid = g;
  vec3 disp = vec3(0.0); float hs = 0.0;
  if (uPool < 0.5) disp = gerstner(g, hs);
#ifdef FLUIDO3D
  disp *= lejos(g);
#endif
  if (uPool < 0.5 && uCascOn > 0.5) disp += texture2D(tC0D, g / uCL.x).xyz; // mar de viento (cascada grande)
  vec2 suv = uPool > 0.5 ? uv : (g - uSimC)/uSimL + 0.5;
  vSimUv = suv;
  float sh = 0.0;
  if (uSimOn > 0.5 && suv.x > 0.0 && suv.x < 1.0 && suv.y > 0.0 && suv.y < 1.0) {
    float e = min(min(suv.x,1.0-suv.x), min(suv.y,1.0-suv.y));
#ifdef FLUIDO3D
    sh = texture2D(tSim, suv).x * smoothstep(0.0, 0.08, min(suv.x, suv.y)) * dentro(suv);
#elif defined(ROCKS)
    e = min(min(suv.x, 1.0 - suv.x), suv.y); // el borde de entrada de las olas (+z) no se aplana, sólo en el último 5 %
    sh = texture2D(tSim, suv).x * smoothstep(0.0, 0.08, e) * (1.0 - smoothstep(0.95, 1.0, suv.y));
#else
    sh = texture2D(tSim, suv).x * (uPool > 0.5 ? 1.0 : smoothstep(0.0, 0.08, e));
#endif
  }
#ifdef ROCKS
  { // sobre poco fondo no hay oleaje de fondo ni de viento
    float dep = 9.0; if (suv.x > 0.0 && suv.x < 1.0 && suv.y > 0.0 && suv.y < 1.0) dep = sh - texture2D(tTer, suv).x;
#ifdef FLUIDO3D
    dep = sh - terFuera(suv);
#endif
    disp *= clamp(dep * 1.5, 0.0, 1.0); }
#endif
#ifdef FLUIDO3D
  sh += trenes(g).y * (1.0 - dentro(suv));
#endif
  // el agua no asoma por encima del muro; el tope es suave para que la ola que choca no forme láminas verticales
  if (uPool > 0.5) { float a = uFree*0.45, b = uFree - 0.05; if (sh > a) sh = a + (b - a)*(1.0 - exp(-(sh - a)/(b - a))); }
  vec3 pos = position + vec3(0.0, sh, 0.0);
  if (uPool < 0.5) { wp.xyz += disp; wp.y += sh; vH = disp.y + sh; vWorld = wp.xyz; gl_Position = projectionMatrix * viewMatrix * wp; }
  else { vH = sh; vec4 w2 = modelMatrix * vec4(pos, 1.0); vWorld = w2.xyz; gl_Position = projectionMatrix * viewMatrix * w2; }
}`;
const WATER_F = COMMON + `
uniform sampler2D tCaus; uniform float uFree; uniform vec3 uSunL;
uniform sampler2D tSim, tC0N, tC1N, tFoam; uniform float uSimOn, uPool, uSimTexel, uWind, uSwell, uFoam, uDepth, uRain, uCascOn, uCRes;
uniform vec2 uCL, uCSig;
uniform vec2 uSimL, uSimC, uWindDir, uHalf; uniform vec4 uW[6]; uniform vec3 uCam, uDeep, uTur;
uniform mat4 uPoolInv;
varying vec3 vWorld; varying vec2 vGrid; varying vec2 vSimUv; varying float vH;
#ifdef ROCKS
uniform sampler2D tTer;
#endif
// pendientes del oleaje de Gerstner y plegado de la superficie (para la espuma de las crestas)
` + FUERA + `vec3 gerstnerN(vec2 p, out float J){
  vec2 dh = vec2(0.0); float fold = 0.0;
  for (int i=0;i<6;i++){ vec4 w = uW[i]; vec2 d = w.xy; float A = w.z; float k = 6.2831853/w.w; float om = sqrt(9.81*k);
    float ph = k*dot(d,p) - om*uTime + float(i)*1.7; float Q = min(0.55/(k*A*6.0 + 1e-4), 1.0);
    dh += d*k*A*cos(ph); fold += Q*k*A*sin(ph); }
  J = 1.0 - fold;
  return vec3(-dh.x, 1.0 - fold*0.0, -dh.y);
}
` + RIPPLES + `
float simH(vec2 uv){ return texture2D(tSim, uv).x; }
// ------------- piscina: azulejos, luz y cáusticas -------------
` + POOL_GLSL + `
// distancia al borde de la celda de Voronoi más cercana (F2 - F1), en unidades de celda
float cellEdge(vec2 p){
  vec2 i = floor(p), f = fract(p); float d1 = 8.0, d2 = 8.0;
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
    vec2 c = vec2(float(x), float(y));
    vec2 o = c + vec2(hash2(i + c), hash2(i + c + vec2(17.0, 31.0))) * 0.8 + 0.1 - f;
    float d = dot(o, o);
    if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) d2 = d;
  }
  return sqrt(d2) - sqrt(d1);
}
vec3 poolFloor(vec3 ro, vec3 rd, vec3 r0, vec3 L, out float dist){
  // rayo dentro de la caja de la piscina (coordenadas locales: suelo en y=-uDepth)
  float tF = (-uDepth - ro.y) / min(rd.y, -1e-4);
  float tX = ((rd.x > 0.0 ? uHalf.x : -uHalf.x) - ro.x) / nz(rd.x);
  float tZ = ((rd.z > 0.0 ? uHalf.y : -uHalf.y) - ro.z) / nz(rd.z);
  float t = min(tF, min(tX, tZ)); dist = t;
  vec3 p = ro + rd*t;
  vec3 n = t == tF ? vec3(0.0,1.0,0.0) : (t == tX ? vec3(-sign(rd.x),0.0,0.0) : vec3(0.0,0.0,-sign(rd.z)));
  return tiles(p, n) * (poolAmb() + poolSun() * sunUnder(p, n, r0, L));
}
void main(){
#ifdef DBG_FLAT
  gl_FragColor = vec4(vGrid*0.01, vH, 1.0); return;
#endif
#ifdef DBG_CAUS
  gl_FragColor = vec4(vec3(texture2D(tCaus, vSimUv).r*0.3), 1.0); return;
#endif
#ifdef ROCKS
  // profundidad sobre el terreno; donde la roca asoma no hay agua
  float rDepth = 9.0;
  if (vSimUv.x > 0.0 && vSimUv.x < 1.0 && vSimUv.y > 0.0 && vSimUv.y < 1.0) {
    rDepth = texture2D(tSim, vSimUv).x - texture2D(tTer, vSimUv).x;
#ifdef FLUIDO3D
    rDepth = mix(vH - terFuera(vSimUv), rDepth, dentro(vSimUv));
#endif
    if (rDepth < 0.012) discard;
  }
#ifdef FLUIDO3D
  else rDepth = max(mix(vH - terFuera(vSimUv), 9.0, smoothstep(0.0, 45.0, hastaCala(vGrid))), 0.02); // el fondo se va perdiendo mar adentro, sin escalón en el borde
#endif
#endif
  vec3 V = normalize(uCam - vWorld);
  float dist = length(uCam - vWorld);
  float fade = exp(-dist/70.0);
  // normal: oleaje + simulación + rizos del viento
  float J = 1.0; vec3 n = vec3(0.0, 1.0, 0.0);
  if (uPool < 0.5) n = gerstnerN(vGrid, J);
#ifdef FLUIDO3D
  float den = dentro(vSimUv);
  { float k = lejos(vGrid); n = mix(vec3(0.0, 1.0, 0.0), n, k); J = mix(1.0, J, k); vec3 tr = trenes(vGrid) * (1.0 - den); n.xz -= tr.xz; }
#endif
  vec2 sg = vec2(0.0); float sf = 0.0;
  if (uSimOn > 0.5 && vSimUv.x > 0.0 && vSimUv.x < 1.0 && vSimUv.y > 0.0 && vSimUv.y < 1.0) {
    float s = uSimTexel; vec2 L = uSimL;
#ifdef ROCKS
    { // un vecino cuyo terreno está por encima del agua es roca (en sus celdas la altura es un valor fantasma): se sustituye por el valor central
      float h0 = simH(vSimUv); vec2 ds = vec2(s, 0.), dt2 = vec2(0., s);
      float hl = texture2D(tTer, vSimUv - ds).x > h0 ? h0 : simH(vSimUv - ds), hr = texture2D(tTer, vSimUv + ds).x > h0 ? h0 : simH(vSimUv + ds);
      float hd = texture2D(tTer, vSimUv - dt2).x > h0 ? h0 : simH(vSimUv - dt2), hu = texture2D(tTer, vSimUv + dt2).x > h0 ? h0 : simH(vSimUv + dt2);
      sg = vec2(hr - hl, hu - hd) / (2.0*s*L);
    }
#else
    sg = vec2(simH(vSimUv+vec2(s,0.))-simH(vSimUv-vec2(s,0.)), simH(vSimUv+vec2(0.,s))-simH(vSimUv-vec2(0.,s))) / (2.0*s*L);
#endif
    float e = min(min(vSimUv.x,1.0-vSimUv.x), min(vSimUv.y,1.0-vSimUv.y)); float ef = uPool > 0.5 ? 1.0 : smoothstep(0.0, 0.08, e);
#ifdef FLUIDO3D
    sg *= smoothstep(0.0, 0.08, min(vSimUv.x, vSimUv.y)) * den;
#else
    sg *= ef;
#endif
    if (uPool > 0.5) sg.y = -sg.y; sf = texture2D(tSim, vSimUv).w * ef;
  }
  float fp = max(length(fwidth(vGrid)), 1e-4), lost;
  vec2 rg;
  if (uPool < 0.5 && uCascOn > 0.5) {
    // mar de viento: pendiente y plegado de las dos cascadas (filtradas con mipmaps)
    vec4 c0 = texture2D(tC0N, vGrid / uCL.x), c1 = texture2D(tC1N, vGrid / uCL.y);
    float l2; rg = c0.xy + c1.xy + rugoGrad(vGrid, 0.5, fp, l2);
    J += (c0.z - 1.0) + (c1.z - 1.0);
    // la pendiente que el filtrado ya no muestra ensancha el brillo del sol
    float t0 = fp*uCRes/uCL.x, t1 = fp*uCRes/uCL.y;
    lost = l2 + uCSig.x*clamp(1.0 - 1.0/max(t0, 1.0), 0.0, 1.0) + uCSig.y*clamp(1.0 - 1.0/max(t1, 1.0), 0.0, 1.0);
  } else rg = rippleGrad(vGrid, uPool > 0.5 ? 0.45 : 1.0, fp, lost);
  // gotas de lluvia: anillos que se abren
  // (dos escalas: unas pocas grandes y muchas pequeñas, que son las que dan el aspecto de lluvia; se apagan con la distancia)
  float rainSplash = 0.0;
  if (uRain > 0.0) {
    for (int s=0;s<2;s++){
      float sc = s == 0 ? 1.6 : 4.5, wt = s == 0 ? 0.5 : 0.8;
      vec2 cell = floor(vGrid*sc) + float(s)*31.0; vec2 f = fract(vGrid*sc);
      for (int i=0;i<2;i++){ vec2 o = vec2(hash2(cell+float(i)*7.3), hash2(cell+float(i)*3.1+9.0));
        float ph = fract(uTime*(s == 0 ? 0.9 : 1.4) + hash2(cell+float(i)*5.7)); float r = length(f-o);
        float R = ph*0.6;
        float ring = sin((r - R)*(s == 0 ? 60.0 : 45.0)) * exp(-abs(r-R)*(s == 0 ? 25.0 : 18.0)) * (1.0-ph);
        float aaR = clamp(1.0/(fp*sc*8.0) - 0.4, 0.0, 1.0);
        rg += (f-o)/(r+1e-3) * ring * wt * uRain * aaR * (1.0 - 0.55*uStorm);
        rainSplash += exp(-r*r*(s == 0 ? 500.0 : 900.0)) * smoothstep(0.35, 0.0, ph) * 0.6 * aaR * uRain; }
    }
  }
  vec3 N = normalize(vec3(n.x - sg.x - rg.x, n.y, n.z - sg.y - rg.y));
  // en la piscina N está en el espacio del vaso: para reflejar y iluminar hace falta en el del mundo
  // (v * M equivale a transpose(M) * v; la inversa de una rotación es su traspuesta)
  vec3 Nl = N;
  if (uPool > 0.5) N = normalize((vec4(Nl, 0.0) * uPoolInv).xyz);
  if (dot(N, V) < 0.02) N = normalize(N + V*(0.02 - dot(N,V)));
  float NdV = clamp(dot(N, V), 0.0, 1.0);
  float F = 0.02 + 0.98*pow(1.0 - NdV, 5.0) * 0.85;
  vec3 R = reflect(-V, N); R.y = abs(R.y);
  vec3 refl = skyRefl(R) * 0.92;
  vec3 sunC = uSunCol, Ls = normalize(uSun);
  // cuerpo del agua
  vec3 body;
  if (uPool > 0.5) {
    vec3 lp = (uPoolInv * vec4(vWorld,1.0)).xyz;
    vec3 lv = normalize((uPoolInv * vec4(-V,0.0)).xyz);
    vec3 ln = Nl;
    vec3 rd = refract(lv, ln, 1.0/1.333);
    vec3 L = normalize(uSunL), r0 = refract(-L, vec3(0.0, 1.0, 0.0), 1.0/1.333);
    float d; vec3 fl = poolFloor(lp, rd, r0, L, d);
    vec3 absorb = exp(-vec3(0.45, 0.075, 0.055) * d * 1.6);
    vec3 scatter = uTur * 0.12 * (1.0 - exp(-d*0.5)) * (0.4 + 0.6*max(L.y, 0.0));
    body = fl * absorb + scatter;
    // reflejo: el muro que asoma por encima del agua y la albardilla; por encima, el cielo
    vec3 Rl = normalize((uPoolInv * vec4(reflect(-V, N), 0.0)).xyz);
    if (Rl.y > 0.0) {
      float tX = ((Rl.x > 0.0 ? uHalf.x : -uHalf.x) - lp.x) / nz(Rl.x);
      float tZ = ((Rl.z > 0.0 ? uHalf.y : -uHalf.y) - lp.z) / nz(Rl.z);
      float t = min(tX, tZ); vec3 h = lp + Rl*t;
      if (h.y < uFree + 0.1) {
        vec3 wn = t == tX ? vec3(-sign(Rl.x), 0.0, 0.0) : vec3(0.0, 0.0, -sign(Rl.z));
        vec3 wc = h.y < uFree ? tiles(h, wn) : vec3(0.72, 0.7, 0.66);
        wc *= poolAmb() + poolSun() * sunAbove(h, wn, L);
        refl = mix(wc, refl, smoothstep(uFree + 0.07, uFree + 0.1, h.y));
      }
    }
    F *= 0.9;
  } else {
    float hN = clamp(vH / (0.35 + 1.4*uSwell) * 0.5 + 0.5, 0.0, 1.0);
    float sunI = clamp(length(sunC)/4.0, 0.25, 1.2);
    float diff = clamp(dot(N, Ls), 0.0, 1.0);
    // dispersión subsuperficial: la luz atraviesa la ola cuando el sol queda detrás, y más en las crestas,
    // que son lo más fino; un poco de turquesa en las crestas también con cielo cubierto
    float trans = pow(clamp(dot(V, -normalize(Ls + N*0.5)), 0.0, 1.0), 4.0);
    float crest = smoothstep(0.42, 0.95, hN);
    body = uDeep * (0.55 + 0.45*diff) + uTur * (trans*1.6 + 0.18) * crest * sunI;
#ifdef ROCKS
    { // aguas someras: se ve el fondo (roca oscura y algo de arena) a través del agua, y el agua se vuelve turquesa
      float dd = clamp(rDepth, 0.0, 9.0);
      vec3 absorb = exp(-vec3(0.5, 0.09, 0.07) * dd * 1.1);
      vec3 lit = mix(uHorizon, uZenith, 0.5) * 0.9 + uSunCol * 0.22 * (1.0 - uCloudy*0.6);
      float sand = smoothstep(0.5, 0.64, fbm(vGrid*0.22 + 4.0)) * smoothstep(0.2, 1.4, dd);
      vec3 bedC = mix(vec3(0.05, 0.045, 0.04), vec3(0.34, 0.29, 0.22), sand);
      float sc = 1.0 - exp(-dd*0.75);
      body = bedC * lit * absorb + uTur * sc * 0.75 * (0.35 + 0.65*sunI) * (0.6 + 0.4*diff)
           + uDeep * (1.0 - exp(-dd*0.3)) * (0.55 + 0.45*diff) + uTur * (trans*1.6 + 0.18) * crest * sunI * 0.6;
    }
#endif
  }
  vec3 col = mix(body, refl, F);
  // reflejo del sol: lóbulo cuya anchura depende de la rugosidad que no se ve en pantalla
  float cl = 1.0 - uCloudy*0.7;
  float s2 = 0.0006 + 0.6*lost + 0.0003*uWind;
  float sd = max(dot(R, Ls), 0.0);
  col += sunC * cl * (exp(-(1.0 - sd)/s2) * (0.009/s2) + pow(sd, 45.0) * 0.025);
  // destellos: microfacetas que se mueven con el agua (sólo donde se resuelven en pantalla)
  float mAA = clamp(0.35/(fp*6.0) - 0.5, 0.0, 1.0);
  if (mAA > 0.0 && sd > 0.9) {
    vec2 mg = (noised(vGrid*9.0 + uTime*vec2(1.3,0.4)).yz + noised(vGrid*17.0 - uTime*vec2(0.6,1.1)).yz*0.6) * 0.02 * (0.3 + uWind);
    vec3 Rg = reflect(-V, normalize(N + vec3(-mg.x, 0.0, -mg.y))); Rg.y = abs(Rg.y);
    col += sunC * cl * exp(-(1.0 - max(dot(Rg, Ls), 0.0))/0.00008) * 6.0 * mAA;
  }
  // espuma: crestas que se pliegan + espuma de la simulación, con textura de encaje
  // borreguillos: rompen las crestas que más se pliegan (el pliegue es máximo en la cresta);
  // cuanto más viento y mar de fondo, más bajo el umbral
  float fold = 1.0 - J;
  float wv = clamp((uWind - 0.35)*0.9 + (uSwell - 0.8)*0.25, 0.0, 1.0);
  float wc = 0.0;
  if (uPool < 0.5) {
    if (uCascOn > 0.5) {
      // la cresta que rompe ahora (también la del mar de fondo) + la espuma que deja detrás y se va deshaciendo
      wc = smoothstep(0.45 - 0.12*uStorm, 0.8 - 0.1*uStorm, fold) * smoothstep(0.0, 0.15, wv) * (0.8 + 0.3*uStorm) + texture2D(tFoam, vGrid / uCL.x).r * (1.0 + 0.4*uStorm);
    } else {
      float thr = mix(0.5, 0.2, wv);
      wc = smoothstep(thr, thr + 0.12, fold) * smoothstep(0.0, 0.15, wv) * 1.4;
    }
  }
  // (en la piscina el agua es limpia: el chapoteo hace menos espuma que una ola rompiendo en el mar)
#ifdef ROCKS
  wc *= smoothstep(0.6, 2.2, rDepth); // el mar de viento sólo rompe en aguas hondas
  const float SOFTF = 1.0;
#else
  float SOFTF = uPool > 0.5 ? 1.0 : 0.0;
#endif
  float f0 = clamp(wc + sf*(uPool > 0.5 ? 0.45 : 1.2), 0.0, 1.6) * uFoam;
  float foam = 0.0;
  if (f0 > 0.004) { // el encaje sólo se calcula donde hay espuma
    // encaje: red de hilos (crestas del ruido) que se abre en agujeros a medida que la espuma se disuelve
    // (celdas de Voronoi deformadas: la espuma son los bordes y los huecos crecen al disolverse)
    vec2 fq = vGrid - uWindDir*uTime*0.3;
    vec3 wn = noised(fq*0.7);
    fq += wn.yz*0.3 + noised(fq*2.3 + 5.0).yz*0.08;
    // la espuma vieja no se reparte igual: queda en jirones
    float dens = clamp(f0 * (0.35 + 1.1*noise(fq*0.45)), 0.0, 1.0);
    float a1 = clamp(0.45/(fp*5.0) - 0.5, 0.0, 1.0), a2 = clamp(0.16/(fp*5.0) - 0.5, 0.0, 1.0);
    // grosor de los hilos irregular: unos se ensanchan y otros se rompen
    float k = dens*0.78 - 0.13 + (wn.x - 0.5)*0.35*dens;
    float e1 = a1 > 0.0 ? cellEdge(fq*2.2) : 1.0, e2 = a2 > 0.0 ? cellEdge(fq*6.0 + 7.0) : 1.0;
    // piscina: hilos más blandos y un cuerpo de espuma aireada entre ellos (agua blanca de las fotos, no cristal agrietado)
    float sw = 1.0 + 1.2*SOFTF;
    float l1 = 1.0 - smoothstep(k - 0.07*sw, k + 0.07*sw, e1), l2 = 1.0 - smoothstep(k*0.8 - 0.09*sw, k*0.8 + 0.09*sw, e2);
    // donde las celdas ya no caben en el píxel queda su valor medio
    l1 = mix(dens*0.9, l1, a1); l2 = mix(dens*0.7, l2, a2);
    foam = max(l1, l2*0.85) * (0.3 + 0.7*dens);
    if (SOFTF > 0.5) { foam = max(foam, smoothstep(0.35, 0.95, dens) * (0.55 + 0.45*noise(fq*3.1 + 11.0)) * 0.8); foam *= smoothstep(0.08, 0.35, f0); }
    foam = mix(foam, dens*0.8, 1.0 - fade) ;
    // burbujas bajo la superficie: aclaran el agua a turquesa alrededor de la espuma
    col += uTur * 0.3 * smoothstep(0.0, 0.7, f0) * (1.0 - foam) * clamp(length(sunC)/3.0, 0.2, 1.0);
  }
  // (con la tormenta la espuma sigue siendo lo más claro de la escena aunque el sol esté apagado; ver foamTone en COMMON)
  vec3 foamCol = foamTone(max(dot(N, normalize(uSun)), 0.0), refl);
  col = mix(col, foamCol, clamp(foam, 0.0, 1.0));
  col *= 1.0 + uFlash * 0.7; // relámpago
  // niebla hacia el horizonte
  col += mix(uHorizon, vec3(1.0), 0.5) * rainSplash * 0.3; // chispa blanca donde cae cada gota
  if (uPool < 0.5) {
    vec3 hdir = normalize(vec3(-V.x, 0.015, -V.z));
    // la lluvia cierra el horizonte; con tormenta la bruma es más espesa y se reparte en cortinas
    float fog = 1.0 - exp(-dist * (0.0028 + 0.006*uRain + uStorm*0.003*(0.5 + 2.0*rainShaft(hdir))));
    col = mix(col, skyHor(hdir), clamp(fog, 0.0, 1.0));
  }
  gl_FragColor = vec4(toScreen(col), 1.0);
}`;
const waterMat = new THREE.ShaderMaterial({ uniforms: Object.assign(waterU, { uPoolInv: { value: new THREE.Matrix4() }, uTr: { value: Array.from({ length: NTR }, () => new THREE.Vector4()) } }), vertexShader: WATER_V, fragmentShader: WATER_F });
waterMat.extensions = { derivatives: true };
// el mismo agua con el fondo de rocas: misma luz y mismos uniformes, otro programa
const waterRockMat = new THREE.ShaderMaterial({ uniforms: waterU, vertexShader: WATER_V, fragmentShader: WATER_F, defines: { ROCKS: 1 } });
waterRockMat.extensions = { derivatives: true };
// ----------------------- cáusticas de la piscina -----------------------
// Una malla fina parte de la superficie y cada vértice baja al fondo siguiendo el rayo de sol refractado.
// Donde los rayos convergen los triángulos se encogen y la luz se concentra: la intensidad es el cociente
// entre el área que tendrían con el agua en calma y la que tienen. Donde no llega ningún rayo, sombra.
const CAUS = { rt: null, mesh: null, scene: new THREE.Scene(), cam: new THREE.Camera(), seg: 0 };
const causMat = new THREE.ShaderMaterial({
  uniforms: Object.assign({}, U, { tSim: waterU.tSim, uSimOn: waterU.uSimOn, uSimTexel: waterU.uSimTexel, uHalf: waterU.uHalf, uDepth: waterU.uDepth,
    uFree: waterU.uFree, uWind: waterU.uWind, uWindDir: waterU.uWindDir, uSunL: waterU.uSunL }),
  vertexShader: COMMON + `uniform sampler2D tSim; uniform float uSimOn, uSimTexel, uDepth, uFree, uWind; uniform vec2 uHalf, uWindDir; uniform vec3 uSunL;
varying vec3 vOld, vNew; varying float vLit;
` + RIPPLES + `
float hS(vec2 uv){ return texture2D(tSim, uv).x; }
void main(){
  vec2 uv = position.xy*0.5 + 0.5;
  vec2 p = vec2((uv.x - 0.5)*2.0*uHalf.x, (0.5 - uv.y)*2.0*uHalf.y);
  float h = 0.0; vec2 g = vec2(0.0);
  if (uSimOn > 0.5) { float s = uSimTexel; h = hS(uv);
    g = vec2((hS(uv + vec2(s, 0.0)) - hS(uv - vec2(s, 0.0))) / (4.0*s*uHalf.x), -(hS(uv + vec2(0.0, s)) - hS(uv - vec2(0.0, s))) / (4.0*s*uHalf.y)); }
  // los rizos que enfocan la luz son más cortos y empinados que los que dibuja la normal del agua: se exageran
  float lost; g += rippleGrad(p, 0.45 * 3.5, 0.035, lost);
  vec3 N = normalize(vec3(-g.x, 1.0, -g.y)), L = normalize(uSunL);
  vec3 r = refract(-L, N, 1.0/1.333), r0 = refract(-L, vec3(0.0, 1.0, 0.0), 1.0/1.333);
  vNew = vec3(p.x, h, p.y) + r * ((uDepth + h) / max(-r.y, 0.05));
  vOld = vec3(p.x, 0.0, p.y) + r0 * (uDepth / max(-r0.y, 0.05));
  // el muro que asoma sobre el agua tapa el sol bajo
  vec2 e = p + L.xz * ((uFree - h) / max(L.y, 0.02));
  vLit = smoothstep(-0.02, 0.03, uHalf.x - abs(e.x)) * smoothstep(-0.02, 0.03, uHalf.y - abs(e.y)) * smoothstep(0.0, 0.05, L.y);
  gl_Position = vec4(vNew.x / uHalf.x, -vNew.z / uHalf.y, 0.0, 1.0);
}`,
  fragmentShader: `precision highp float; varying vec3 vOld, vNew; varying float vLit;
void main(){
  float a0 = length(cross(dFdx(vOld), dFdy(vOld))), a1 = length(cross(dFdx(vNew), dFdy(vNew)));
  gl_FragColor = vec4(vLit * a0 / max(a1, a0*0.03), 0.0, 0.0, 1.0);
}`,
  blending: THREE.AdditiveBlending, transparent: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide });
causMat.extensions = { derivatives: true };
function causInit() {
  const Q = QUAL[S.quality];
  if (CAUS.rt) CAUS.rt.dispose();
  CAUS.rt = new THREE.WebGLRenderTarget(Q.caus, Q.caus >> 1, { type: THREE.HalfFloatType, format: THREE.RGBAFormat, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false, stencilBuffer: false });
  waterU.tCaus.value = CAUS.rt.texture;
  if (CAUS.mesh) { CAUS.mesh.geometry.dispose(); CAUS.scene.remove(CAUS.mesh); }
  CAUS.mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2, Q.causSeg, Q.causSeg >> 1), causMat); CAUS.mesh.frustumCulled = false; CAUS.scene.add(CAUS.mesh);
  causMat.defines = { RIP: Q.RIP, FBM_OCT: Q.FBM_OCT }; causMat.needsUpdate = true;
}
function causStep() {
  if (S.scene != 'piscina' || !CAUS.rt) return;
  waterU.uSunL.value.copy(U.uSun.value).transformDirection(waterU.uPoolInv.value);
  const cc = renderer.getClearColor(new THREE.Color()), ca = renderer.getClearAlpha();
  renderer.setRenderTarget(CAUS.rt); renderer.setClearColor(0x000000, 0); renderer.clear();
  renderer.render(CAUS.scene, CAUS.cam);
  renderer.setRenderTarget(null); renderer.setClearColor(cc, ca);
}
// ----------------------- salpicaduras -----------------------
// Gotas y rocío como cápsulas con volumen (sólo en Normal y Alta): una InstancedBufferGeometry con un quad por partícula.
// El vértice estira cada gota según su velocidad proyectada en pantalla (desenfoque de movimiento de ~0,035 s) y el fragmento
// la sombrea como una esfera de agua: reflejo del cielo con Fresnel, centro casi transparente, borde brillante y destello del sol.
// El rocío y la niebla (tipos 1 y 2) no se estiran y llevan el mismo tono que la espuma del agua (foamTone).
// Las partículas viven en el espacio de la simulación: el mundo en mar y rocas y, en la piscina, el espacio del vaso
// (SPL.pts.matrix = poolGroup.matrixWorld), con la gravedad efectiva local T.gEff. Al caer devuelven masa y espuma a la malla.
// aMisc = [vida (1 → 0), tamaño (diámetro en m), tipo (0 gota, 1 rocío del viento, 2 niebla blanca)]
// perfilador de CPU (ms acumulados por sección; __oleaje.medir los promedia por fotograma) e interruptores para aislar costes en las pruebas
const PF = { t: {}, mx: {} }, PFX = { noScan: false, noSpl: false, hide: false };
function pfAdd(k, t0) { const d = performance.now() - t0; PF.t[k] = (PF.t[k] || 0) + d; if (d > (PF.mx[k] || 0)) PF.mx[k] = d; }
const SPL = { max: 0, hi: 0, i: 0, pts: null, pos: null, vel: null, misc: null, ttl: null, floor: null, acc: 0, land: [] };
const splMat = new THREE.ShaderMaterial({
  uniforms: Object.assign({}, U, { uHalfH: { value: 500 }, uBlur: { value: 0.035 }, uRain: waterU.uRain, uFog: { value: 1 } }),
  vertexShader: `uniform float uHalfH, uBlur; attribute vec3 aPos, aVel, aMisc;
varying vec2 vQ, vDir; varying float vH, vLife, vKind, vAl; varying vec3 vView, vWorld;
void main(){
  vec4 pv = modelViewMatrix * vec4(aPos, 1.0);
  vLife = aMisc.x; vKind = aMisc.z; vAl = 1.0; vQ = vec2(0.0); vDir = vec2(1.0, 0.0); vH = 0.0; vView = pv.xyz; vWorld = (modelMatrix * vec4(aPos, 1.0)).xyz;
  if (aMisc.x <= 0.0 || pv.z > -0.15) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
  vec4 c0 = projectionMatrix * pv; vec2 s0 = c0.xy / c0.w;
  float asp = projectionMatrix[1][1] / projectionMatrix[0][0];       // en unidades (ndc.x*asp, ndc.y) un círculo sale redondo
  float rr = aMisc.y * 0.5 * projectionMatrix[1][1] / -pv.z, rmin = 1.0 / uHalfH, rad = max(rr, rmin);
  vAl = min(1.0, rr / rmin);                                          // lo que no llega a un píxel se apaga en vez de parpadear
  vec2 dirq = vec2(1.0, 0.0); float len = 0.0;
  if (aMisc.z < 0.5) {                                                // sólo las gotas se estiran con la velocidad
    vec4 pe = pv + vec4(mat3(modelViewMatrix) * aVel * uBlur, 0.0);
    if (pe.z < -0.15) { vec4 c1 = projectionMatrix * pe; vec2 d = (c1.xy / c1.w - s0) * vec2(asp, 1.0); float l = length(d);
      len = min(l, 0.3); if (l > 1e-6) dirq = d / l; }
  }
  float ext = len * 0.5 + rad;
  vec2 offq = dirq * (position.x * ext) + vec2(-dirq.y, dirq.x) * (position.y * rad);
  vQ = vec2(position.x * ext / rad, position.y); vH = len * 0.5 / rad; vDir = dirq;
  gl_Position = vec4((s0 + vec2(offq.x / asp, offq.y)) * c0.w, c0.z, c0.w);
}`,
  fragmentShader: COMMON + `uniform float uRain, uFog;
varying vec2 vQ, vDir; varying float vH, vLife, vKind, vAl; varying vec3 vView, vWorld;
void main(){
  float dq = max(abs(vQ.x) - vH, 0.0); vec2 o = vec2(sign(vQ.x) * dq, vQ.y); float d2 = dot(o, o);
  if (d2 > 1.0) discard;
  vec2 oq = vDir * o.x + vec2(-vDir.y, vDir.x) * o.y;
  vec3 nv = normalize(vec3(oq, sqrt(1.0 - d2)));                     // normal de la esfera en espacio vista
  vec3 Vv = normalize(-vView);
  mat3 vm = mat3(viewMatrix);
  vec3 nw = nv * vm;                                                  // vista -> mundo (v * M = transpose(M) * v)
  vec3 Rw = reflect(-Vv, nv) * vm; Rw.y = abs(Rw.y);
  vec3 Ls = normalize(uSun), sk = skyHor(Rw);
  vec3 col; float a;
  float birth = smoothstep(0.0, 0.07, 1.0 - vLife);                  // nacen desde la espuma
  if (vKind < 0.5) {
    float F = 0.03 + 0.97 * pow(1.0 - clamp(dot(nv, Vv), 0.0, 1.0), 4.0);
    float spec = pow(max(dot(Rw, Ls), 0.0), 90.0);
    // el agua en el aire se ve blanca (aire atrapado y luz dispersa): el cuerpo lleva el tono de la espuma y el borde, el cielo
    vec3 ft = foamTone(max(dot(nw, Ls), 0.0), sk);
    col = mix(sk * (0.3 + 0.9*F), ft, 0.5) + uSunCol * spec * 1.4 * (1.0 - uCloudy*0.7);
    a = clamp(0.3 + 0.6*F + 0.5*min(spec, 1.0), 0.0, 0.95) * clamp(vLife * 20.0, 0.0, 1.0);
  } else {
    col = foamTone(max(dot(nw, Ls), 0.0), sk);
    a = (vKind > 1.5 ? (1.0 - d2)*(1.0 - d2) * 0.85 : (1.0 - d2) * 0.6) * clamp(vLife * 3.0, 0.0, 1.0);
  }
  a *= birth * vAl;
  col *= 1.0 + uFlash * 0.7;
  if (uFog > 0.5) { // la misma niebla que el agua
    vec3 wd = vWorld - cameraPosition; vec3 hdir = normalize(vec3(wd.x, 0.015, wd.z));
    float fog = 1.0 - exp(-length(vView) * (0.0028 + 0.006*uRain + uStorm*0.003*(0.5 + 2.0*rainShaft(hdir))));
    col = mix(col, skyHor(hdir), clamp(fog, 0.0, 1.0));
  }
  gl_FragColor = vec4(toScreen(col), a);
}`,
  transparent: true, depthWrite: false });
function splInit() {
  const n = [0, 2500, 4000][S.quality];
  if (SPL.pts) { scene.remove(SPL.pts); SPL.pts.geometry.dispose(); SPL.pts = null; }
  SPL.max = n; SPL.i = 0; SPL.hi = 0; SPL.land.length = 0; if (!n) return;
  SPL.pos = new Float32Array(n * 3); SPL.vel = new Float32Array(n * 3); SPL.misc = new Float32Array(n * 3);
  SPL.ttl = new Float32Array(n); SPL.floor = new Float32Array(n);
  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
  [['aPos', SPL.pos], ['aVel', SPL.vel], ['aMisc', SPL.misc]].forEach(([k, a]) => g.setAttribute(k, new THREE.InstancedBufferAttribute(a, 3).setUsage(THREE.DynamicDrawUsage)));
  g.instanceCount = 0;
  SPL.pts = new THREE.Mesh(g, splMat); SPL.pts.frustumCulled = false; SPL.pts.renderOrder = 20; SPL.pts.matrixAutoUpdate = false; scene.add(SPL.pts);
}
// vacía las partículas (al cambiar de escena cambian el espacio y la simulación)
function splClear() {
  if (!SPL.max) return;
  SPL.misc.fill(0); SPL.i = 0; SPL.hi = 0; SPL.land.length = 0; SC.ok = false; SC.acc = 0; RS.scene = ''; arDiscard();
  SPL.pts.geometry.instanceCount = 0; SPL.pts.matrix.identity(); SPL.pts.matrixWorldNeedsUpdate = true;
}
// n partículas desde p (espacio de la simulación); v: velocidad media; spread: dispersión; kind: 0 gota, 1 rocío, 2 niebla;
// floor: altura a la que vuelve al agua en el mar (rocas y piscina leen la simulación); sz: multiplicador del tamaño
function splEmit(n, p, v, spread, kind, floor, sz) {
  if (!SPL.max) return;
  for (let k = 0; k < n; k++) {
    const i = SPL.i, j = i * 3; SPL.i = (SPL.i + 1) % SPL.max; if (i >= SPL.hi) SPL.hi = i + 1;
    SPL.pos[j] = p.x + (Math.random() - 0.5) * spread * 0.3; SPL.pos[j + 1] = p.y; SPL.pos[j + 2] = p.z + (Math.random() - 0.5) * spread * 0.3;
    SPL.vel[j] = v.x + (Math.random() - 0.5) * 2 * spread; SPL.vel[j + 1] = v.y * (0.5 + Math.random() * 0.7); SPL.vel[j + 2] = v.z + (Math.random() - 0.5) * 2 * spread;
    SPL.ttl[i] = kind ? 1.2 + Math.random() * 1.5 : 2.5; SPL.floor[i] = floor;
    SPL.misc[j] = 1; SPL.misc[j + 2] = kind;
    SPL.misc[j + 1] = (kind ? 0.8 + Math.random() * 1.4 : 0.025 + Math.random() * 0.035) * (sz || 1);
  }
}
// ----- copia en CPU de la simulación (cada 0,1 s): dónde está el agua bajo cada gota y dónde chocan las olas -----
// Tabla de half-float a float (la conversión directa es lenta con cientos de miles de celdas)
const HF = new Float32Array(65536); for (let i = 0; i < 65536; i++) HF[i] = hf16(i);
const SC = { N: 0, eta: null, vx: null, vv: null, pe: null, buf: null, acc: 0, T: 0.1, ok: false };
// Lectura asíncrona (WebGL2): readPixels a un PBO y una valla (fenceSync); el resultado se recoge en un fotograma posterior, así la CPU
// no espera a la GPU (readRenderTargetPixels paraba hasta vaciar la cola: 3 a 17 ms por lectura según la carga). ?syncread fuerza la síncrona.
// SC.T es el tiempo entre dos copias consecutivas (medido en el momento de pedirlas, no de recogerlas).
const AR = { on: renderer.capabilities.isWebGL2 && !/syncread/.test(location.search), pbo: null, bytes: 0, fence: null, N: 0, scene: '', clock: 0, issued: -1, last: -1 };
function arDiscard() { if (AR.fence) { gl.deleteSync(AR.fence); AR.fence = null; } AR.last = -1; AR.issued = -1; }
function simCopy(dt) {
  if (!canSim || !rtA) return false;
  const N = SIM.N, n = N * N;
  if (SC.N != N) { SC.N = N; SC.buf = new Uint16Array(n * 4); SC.eta = new Float32Array(n); SC.pe = new Float32Array(n); SC.vx = new Float32Array(n); SC.vv = new Float32Array(n); SC.ok = false; arDiscard(); }
  let t0 = performance.now();
  if (AR.on) {
    AR.clock += dt; let got = false;
    if (AR.fence) {
      const st = gl.clientWaitSync(AR.fence, 0, 0);
      if (st == gl.ALREADY_SIGNALED || st == gl.CONDITION_SATISFIED || st == gl.WAIT_FAILED) {
        gl.deleteSync(AR.fence); AR.fence = null;
        if (st != gl.WAIT_FAILED && AR.N == N && AR.scene == S.scene) {
          gl.bindBuffer(gl.PIXEL_PACK_BUFFER, AR.pbo); gl.getBufferSubData(gl.PIXEL_PACK_BUFFER, 0, SC.buf); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null);
          SC.T = AR.last < 0 ? 0.1 : Math.max(0.02, AR.issued - AR.last); AR.last = AR.issued; got = true;
        } else AR.last = -1;
      }
    }
    if (!AR.fence && (AR.issued < 0 || AR.clock - AR.issued >= 0.1 - 1e-6)) {
      if (!AR.pbo) AR.pbo = gl.createBuffer();
      if (AR.bytes != n * 8) { gl.bindBuffer(gl.PIXEL_PACK_BUFFER, AR.pbo); gl.bufferData(gl.PIXEL_PACK_BUFFER, n * 8, gl.STREAM_READ); AR.bytes = n * 8; }
      else gl.bindBuffer(gl.PIXEL_PACK_BUFFER, AR.pbo);
      renderer.setRenderTarget(rtA); gl.readPixels(0, 0, N, N, gl.RGBA, gl.HALF_FLOAT, 0); renderer.setRenderTarget(null);
      gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null);
      AR.fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); gl.flush();
      AR.N = N; AR.scene = S.scene; AR.issued = AR.clock;
    }
    pfAdd('read', t0); if (!got) return false;
  } else {
    SC.acc += dt; if (SC.acc < 0.1) return false;
    SC.T = SC.acc; SC.acc = 0;
    renderer.readRenderTargetPixels(rtA, 0, 0, N, N, SC.buf); pfAdd('read', t0);
  }
  t0 = performance.now();
  const b = SC.buf, e = SC.eta, vx = SC.vx, vv = SC.vv;
  if (SC.ok) SC.pe.set(e);
  for (let k = 0, q = 0; k < n; k++, q += 4) { e[k] = HF[b[q]]; vx[k] = HF[b[q + 1]]; vv[k] = HF[b[q + 2]]; }
  if (!SC.ok) SC.pe.set(e);
  pfAdd('conv', t0); SC.ok = true; return true;
}
// mapeo celda <-> espacio de la simulación: mar y rocas u = x/Lx + 0,5, v = z/Lz + 0,5; piscina u = x/Lx + 0,5, v = 0,5 - z/Lz
// (en la piscina la velocidad .z de la simulación va hacia -z)
function scIdx(x, z) {
  const N = SC.N, u = x / SIM.Lx + 0.5, v = S.scene == 'piscina' ? 0.5 - z / SIM.Lz : z / SIM.Lz + 0.5;
  if (u < 0 || u >= 1 || v < 0 || v >= 1) return -1;
  return Math.floor(v * N) * N + Math.floor(u * N);
}
function scPos(i, j, o) {
  const N = SC.N; o.x = ((i + 0.5) / N - 0.5) * SIM.Lx; o.z = S.scene == 'piscina' ? (0.5 - (j + 0.5) / N) * SIM.Lz : ((j + 0.5) / N - 0.5) * SIM.Lz; return o;
}
// una gota que cae al agua devuelve masa y espuma. Como mucho 4 aterrizajes por fotograma: los cercanos se funden en uno
function landDrop(x, z, size) {
  const N = SC.N, pool = S.scene == 'piscina', u = x / SIM.Lx + 0.5, v = pool ? 0.5 - z / SIM.Lz : z / SIM.Lz + 0.5;
  if (u < 0.02 || u > 0.98 || v < 0.02 || v > 0.98) return;
  const amt = 0.012 * Math.min(2, size / 0.04) * (pool ? 0.5 : 1), foam = 0.5, q = SPL.land;
  for (const d of q) if (Math.abs(d[0] - u) < 3 / N && Math.abs(d[1] - v) < 3 / N) { d[3] = Math.min(d[3] + amt, 0.05); d[4] = Math.min(d[4] + foam, 1.2); return; }
  if (q.length < 4) q.push([u, v, 1.3 / N, amt, foam]);
}
function splStep(dt) {
  if (!SPL.max) return;
  const sc = S.scene, pool = sc == 'piscina', wd = waterU.uWindDir.value, ws = 2 + 6 * waterU.uWind.value;
  const gx = pool ? T.gEff.x : 0, gy = pool ? T.gEff.y : -9.81, gz = pool ? T.gEff.z : 0;
  const P = SPL.pos, V = SPL.vel, M = SPL.misc, hx = POOL.hx, hz = POOL.hz, fr = POOL.free, sim = SC.ok && SC.N == SIM.N;
  let mist = 0;
  for (let i = 0; i < SPL.max; i++) {
    const j = i * 3; if (M[j] <= 0) continue;
    if (M[j + 2] > 0.5) { // rocío y niebla: los frena el aire y, fuera de la piscina, los empuja el viento
      const tx = pool ? 0 : wd.x * ws, tz = pool ? 0 : wd.y * ws;
      V[j] += (tx - V[j]) * dt * 1.5; V[j + 2] += (tz - V[j + 2]) * dt * 1.5; V[j + 1] += (-0.6 - V[j + 1]) * dt * 1.2;
    } else { V[j] += gx * dt; V[j + 1] += gy * dt; V[j + 2] += gz * dt; }
    const px = P[j], pz = P[j + 2];
    P[j] += V[j] * dt; P[j + 1] += V[j + 1] * dt; P[j + 2] += V[j + 2] * dt;
    M[j] -= dt / SPL.ttl[i];
    if (M[j] <= 0) { M[j] = 0; continue; }
    const y = P[j + 1];
    if (pool) { // las paredes del vaso rebotan lo que vuela por dentro; lo que ha pasado por encima de ellas muere al llegar a la albardilla
      if (y < fr) {
        if (Math.abs(P[j]) > hx && Math.abs(px) <= hx) { P[j] = px; V[j] *= -0.35; }
        if (Math.abs(P[j + 2]) > hz && Math.abs(pz) <= hz) { P[j + 2] = pz; V[j + 2] *= -0.35; }
      }
      if ((Math.abs(P[j]) > hx || Math.abs(P[j + 2]) > hz) && y < fr + 0.08 && V[j + 1] < 0) { M[j] = 0; continue; }
    }
    if (V[j + 1] >= 0) continue;
    // altura de la superficie bajo la gota
    let surf, water = true;
    if (sc == 'mar') surf = SPL.floor[i];
    else {
      const k = sim ? scIdx(P[j], P[j + 2]) : -1;
      if (k < 0) surf = pool ? -SIM.H : -0.3;
      else {
        surf = SC.eta[k];
        if (!pool) { const b = rockH(P[j], P[j + 2]); if (b > ROCK.solid) { surf = b; water = false; } else if (b > surf - 0.02) { surf = Math.max(surf, b); water = false; } }
      }
    }
    if (y >= surf) continue;
    M[j] = 0;
    if (M[j + 2] < 0.5) {
      if (water && sc != 'mar') {
        landDrop(P[j], P[j + 2], M[j + 1]);
        if (V[j + 1] < -3 && mist < 2 && Math.random() < 0.35) { mist++; // bocanada diminuta de rocío al caer
          _pm.set(P[j], surf + 0.03, P[j + 2]); _vm.set(0, 0.8, 0); splEmit(1, _pm, _vm, 0.3, 2, -1e9, pool ? 0.1 : 0.14); }
      }
    }
  }
  // aterrizajes: se devuelven a la malla (la masa y la espuma salen en el siguiente paso de la simulación)
  for (const d of SPL.land) drops.push(d);
  SPL.land.length = 0;
  const hi = SPL.hi, g = SPL.pts.geometry; g.instanceCount = hi;
  ['aPos', 'aVel', 'aMisc'].forEach(k => { const a = g.attributes[k]; a.updateRange.offset = 0; a.updateRange.count = hi * 3; a.needsUpdate = true; });
  splMat.uniforms.uHalfH.value = renderer.domElement.height * 0.5; splMat.uniforms.uFog.value = pool ? 0 : 1;
  // mar: con mucho viento, las crestas más altas sueltan rocío
  if (sc == 'mar') {
    const wv = Math.min(Math.max((waterU.uWind.value - 0.9) * 0.8 + (waterU.uSwell.value - 0.8) * 0.2, 0), 1);
    SPL.acc += wv * dt * 70;
    const c = camera.position, fx = cam.look.x - c.x, fz = cam.look.z - c.z, fl = Math.hypot(fx, fz) || 1;
    const amp = 0.35 + 1.4 * waterU.uSwell.value;
    while (SPL.acc >= 1) {
      SPL.acc -= 1;
      // un punto al azar delante de la cámara; si es cresta alta, rocía
      const dd = 4 + Math.random() * 45, sd = (Math.random() - 0.5) * dd * 1.2;
      const x = c.x + (fx * dd - fz * sd) / fl, z = c.z + (fz * dd + fx * sd) / fl, d = gerstnerCPU(x, z);
      if (d.y < amp * 0.55) continue;
      const p = new V3(x + d.x, d.y + 0.1, z + d.z);
      splEmit(3, p, new V3(wd.x * ws * 0.6, 2.5, wd.y * ws * 0.6), 1.2, 1, d.y - 1.5);
      splEmit(6, p, new V3(wd.x * ws * 0.4, 3.5, wd.y * ws * 0.4), 1.0, 0, d.y - 0.5);
    }
  }
}
const _pm = new V3(), _vm = new V3();
// ----- detector de choques (mar, piscina y rocas) -----
// Cada 0,1 s, sobre la copia en CPU de la simulación:
//  (a) celdas de contacto con una pared (la roca o el anillo interior del vaso): el agua que llega con velocidad hacia la pared,
//      medida aguas arriba (a 0, 2 y 4 celdas), o que sube de nivel pegada a ella, golpea y salta;
//  (b) picos libres, donde chocan los frentes entre sí: el nivel sube deprisa (dη/dt) y el flujo converge (-div v) a la vez.
// Cada choque suelta un chorro (gotas pequeñas en cono estrecho con velocidades verticales variadas), gotas grandes balísticas
// con dispersión ancha y niebla blanca. RS.dbg guarda los máximos medidos para calibrar los umbrales.
// Umbrales medidos en cada escena (ver estadísticas en RS.dbg): imp = max(vn*vk, subida*rk) debe pasar de 'wall'; los picos libres
// necesitan subida > rise (m/s) y convergencia > conv (1/s) a la vez. vs/ss: escala de velocidad y de tamaño de lo que sale.
// (en la piscina la subida de nivel junto a la pared es enorme en cada chapoteo: lo que distingue un choque es la velocidad)
const CFG = { rocas: { vk: 1, rk: 1.2, wall: 1.0, rise: 2.5, conv: 2.0, vs: 1, ss: 1 }, piscina: { vk: 4, rk: 0.5, wall: 1.6, rise: 2.5, conv: 3.0, vs: 0.35, ss: 0.55 },
  // mar: la simulación sólo lleva lo que provocas tú; la convergencia máxima medida con una ola gigante es 0,8, así que sólo salta con choques fuertes entre olas
  mar: { vk: 1, rk: 1, wall: 1, rise: 3.0, conv: 1.0, vs: 1, ss: 1 } };
const RS = { N: 0, scene: '', cs: null, dbg: { rise: 0, conv: 0, vn: 0, peaks: 0, walls: 0, emit: 0, scans: 0, top: [] } };
const _sp = { x: 0, z: 0 };
function impactInit() {
  const N = SC.N, c = [];
  if (S.scene == 'rocas') {
    const bed = (i, j) => { scPos(i, j, _sp); return rockH(_sp.x, _sp.z); };
    for (let j = 1; j < N - 1; j++) for (let i = 1; i < N - 1; i++) {
      if ((j + 0.5) / N > 0.76) continue; // no en la zona de entrada de las olas
      const b = bed(i, j); if (b > ROCK.solid) continue;
      let nx = 0, nz = 0;
      for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (bed(i + di, j + dj) > ROCK.solid) { nx += di; nz += dj; }
      if (nx || nz) { const l = Math.hypot(nx, nz); c.push(i, j, nx / l, nz / l, b); }
    }
  } else if (S.scene == 'piscina') { // anillo interior pegado a las paredes (normal en índices de textura, hacia la pared)
    for (let j = 2; j <= N - 3; j++) for (let i = 2; i <= N - 3; i++) {
      if (i != 2 && i != N - 3 && j != 2 && j != N - 3) continue;
      const nx = i == 2 ? -1 : i == N - 3 ? 1 : 0, nz = j == 2 ? -1 : j == N - 3 ? 1 : 0, l = Math.hypot(nx, nz);
      c.push(i, j, nx / l, nz / l, -SIM.H);
    }
  }
  RS.cs = new Float32Array(c); RS.N = N; RS.scene = S.scene;
}
// imp: intensidad del choque (m/s); (ni, nj): normal hacia la pared en índices de textura (0 si es un pico libre)
function emitImpact(i, j, e, imp, ni, nj, wall, Tm) {
  let n = (imp - 0.5) * imp * 3.0 * Tm; n = Math.floor(n) + (Math.random() < n % 1 ? 1 : 0); n = Math.min(n, 4); if (!n) return 0;
  const sc = S.scene, pool = sc == 'piscina', vs = CFG[sc].vs, ss = CFG[sc].ss;
  scPos(i, j, _sp);
  const nx = ni, nz = pool ? -nj : nj, off = wall ? 1.5 * SIM.Lx / SC.N : 0; // la salida se aleja de la pared
  let y = e + 0.12 * ss, fl = -1e9, x = _sp.x - nx * off, z = _sp.z - nz * off;
  if (sc == 'mar') { const d = gerstnerCPU(x, z); y += d.y; x += d.x; z += d.z; fl = y - 0.6; }
  _pm.set(x, y, z);
  if (A3) { sndImpact(imp, _pm); return n * 6; } // en Realista lo que salta es el propio fluido: aquí sólo suena
  const up = Math.min(3.0 + 2.2 * imp, 11) * vs, aw = imp * vs;
  let nb = n * 0.5; nb = Math.floor(nb) + (Math.random() < nb % 1 ? 1 : 0);
  _vm.set(-nx * aw * 0.08, up, -nz * aw * 0.08); splEmit(n * 3, _pm, _vm, 0.22 * vs, 0, fl, 0.8 * ss);        // chorro: cono estrecho
  _vm.set(-nx * aw * 0.15, up * 0.75, -nz * aw * 0.15); splEmit(nb, _pm, _vm, 1.0 * vs, 0, fl, 1.5 * ss);        // gotas grandes balísticas
  _vm.set(-nx * aw * 0.1, up * 0.95, -nz * aw * 0.1); splEmit(n * 3, _pm, _vm, 0.2 * vs, 2, fl, 0.32 * ss);       // niebla blanca
  sndImpact(imp, _pm);
  return n * 3 + nb + n * 3;
}
function impactScan(dt) {
  if (!SPL.max || PFX.noScan || !canSim || !simCopy(dt)) return;
  const t0 = performance.now(); impactScan2(); pfAdd('detect', t0);
}
function impactScan2() {
  const N = SC.N, Tm = SC.T, sc = S.scene, pool = sc == 'piscina', rocks = sc == 'rocas';
  if (RS.N != N || RS.scene != sc) impactInit();
  const eta = SC.eta, vx = SC.vx, vv = SC.vv, pe = SC.pe, th = CFG[sc], dbg = RS.dbg, cs = RS.cs;
  const dxm = SIM.Lx / N, dzm = SIM.Lz / N, cl = k => Math.min(N - 1, Math.max(0, k));
  let budget = SPL.max * 0.015; dbg.scans++; // presupuesto de partículas por escaneo: contactos con pared y, aparte, picos libres
  if (!SC.ok) return;
  // (a) contactos con la pared; se empieza por una celda al azar para que el presupuesto no favorezca siempre las mismas
  const nc = cs.length / 5, k0 = Math.floor(Math.random() * nc);
  for (let m = 0; m < nc && budget > 0; m++) {
    const k = ((k0 + m) % nc) * 5, i = cs[k], j = cs[k + 1], ni = cs[k + 2], nj = cs[k + 3], idx = j * N + i;
    const e = eta[idx], rise = Math.max(0, e - pe[idx]) / Tm;
    if (e - cs[k + 4] < (pool ? SIM.H + 0.06 : 0.12)) continue;
    let vn = 0;
    for (const s of [0, 2, 4]) { const q = cl(Math.round(j - nj * s)) * N + cl(Math.round(i - ni * s)); vn = Math.max(vn, vx[q] * ni + vv[q] * nj); }
    if (vn > dbg.vn) dbg.vn = vn; if (rise > dbg.rise) dbg.rise = rise;
    const imp = Math.max(vn * th.vk, rise * th.rk); if (imp < th.wall) continue;
    const used = emitImpact(i, j, e, imp, ni, nj, true, Tm); budget -= used; if (used) dbg.walls++;
  }
  budget = Math.max(budget, 0) + SPL.max * 0.01;
  // (b) picos libres: muestreo cada 2 celdas con desfase aleatorio
  const o1 = Math.floor(Math.random() * 2), o2 = Math.floor(Math.random() * 2), cand = [];
  for (let j = 3 + o2; j < N - 3; j += 2) {
    if (rocks && (j + 0.5) / N > 0.76) break;
    for (let i = 3 + o1; i < N - 3; i += 2) {
      const k = j * N + i, rise = (eta[k] - pe[k]) / Tm; if (rise < th.rise * 0.5) continue;
      const conv = -((vx[k + 1] - vx[k - 1]) / (2 * dxm) + (vv[k + N] - vv[k - N]) / (2 * dzm));
      if (rise > dbg.rise) dbg.rise = rise; if (conv > dbg.conv) dbg.conv = conv;
      if (rise < th.rise || conv < th.conv) continue;
      if (rocks) { scPos(i, j, _sp); const b = rockH(_sp.x, _sp.z); if (eta[k] - b < 0.5) continue; }
      cand.push([k, i, j, Math.min(rise / th.rise, conv / th.conv)]); // fuerza >= 1
    }
  }
  cand.sort((a, b) => b[3] - a[3]);
  const done = [];
  for (const [k, i, j, st] of cand) {
    if (budget <= 0) break;
    if (done.some(d => Math.abs(d[0] - i) < 5 && Math.abs(d[1] - j) < 5)) continue;
    done.push([i, j]); // el sitio queda ocupado aunque esta vez no suelte nada: los vecinos son el mismo choque
    const used = emitImpact(i, j, eta[k], 1.5 + 1.5 * (st - 1), 0, 0, false, Tm); budget -= used;
    if (used) dbg.peaks++;
  }
}
// tocar el agua: la gota salta (en la piscina, p viene ya en coordenadas del vaso, que es el espacio de las partículas)
function splTouch(p, strong) {
  sndTouch(p, strong);
  if (!SPL.max) return;
  splEmit(strong ? 40 : 12, p, new V3(0, strong ? 3.2 : 2.2, 0), strong ? 0.9 : 0.6, 0, p.y - 0.05);
}
// ----------------------- rayos -----------------------
// Con la tormenta, cada 3 a 9 s cae un relámpago en un punto del cielo cercano a lo que mira la cámara: destello doble que ilumina nubes,
// agua y espuma (uFlash) y, casi siempre, un rayo ramificado (uBolt = acimut, semilla, hay rayo)
const FL = { t: -1, next: 3, hold: false };
function flashStart() {
  const c = camera.position, az = Math.atan2(cam.look.x - c.x, cam.look.z - c.z) + (Math.random() - 0.5) * 0.9;
  U.uBolt.value.set(az, Math.random() * 50, Math.random() < 0.8 ? 1 : 0); FL.t = 0;
  sndThunder(Math.random());
}
function flashStep(dt) {
  if (U.uStorm.value < 0.5) { U.uFlash.value = 0; FL.t = -1; return; }
  if (FL.t < 0) { FL.next -= dt; if (FL.next <= 0) flashStart(); }
  else { FL.t += dt; if (FL.t > 1.3) { FL.t = -1; FL.next = 3 + Math.random() * 6; } }
  const t = FL.t;
  U.uFlash.value = FL.hold ? 1 : t < 0 ? 0 : Math.min(1, Math.exp(-t * 9) + 0.7 * Math.exp(-Math.pow((t - 0.17) * 9, 2))) * 0.95;
}
// ----------------------- sonido -----------------------
// Todo se sintetiza con Web Audio (sin archivos). Cada escena tiene su ambiente:
//  - mar: marejada que llega y se retira (la altura y el ritmo siguen al oleaje y al viento), rumor grave, viento y gaviotas
//  - rocas: lo mismo con más cuerpo y, cuando una ola choca contra la roca, un estruendo con su espuma (lo dispara el detector de choques)
//  - piscina: agua que lame y chapotea según lo agitado que esté el vaso (movimiento, inclinación, sacudida y choques con las paredes), pájaros de día y grillos al atardecer
//  - en todas: viento según el slider, chapoteo al tocar el agua, ola gigante, lluvia y truenos
// La lluvia no es ruido blanco: son gotas sueltas de tres tamaños (chasquidos, golpes con tono y burbujas) con rachas de intensidad, sobre un lecho grave muy suave.
// El navegador no deja sonar hasta el primer gesto del usuario.
const SND = { ctx: null, m: null, g: {}, wf: null, pk: null, br: null, n: 0, t: 0, ag: 0, nWave: 0, nGull: 0, nBird: 0, nSlosh: 0, tImp: 0, tCrash: 0, tSplash: 0 };
const sndRnd = (a, b) => a + Math.random() * (b - a);
function sndBuf(ctx, secs, fn) { // buffer estéreo con los dos canales distintos
  const n = Math.floor(ctx.sampleRate * secs), b = ctx.createBuffer(2, n, ctx.sampleRate);
  for (let c = 0; c < 2; c++) fn(b.getChannelData(c), n);
  return b;
}
function sndLoop(ctx, buf, node) {
  const s = ctx.createBufferSource(); s.buffer = buf; s.loop = true; s.connect(node); s.start(0, Math.random() * buf.duration); return s;
}
function sndPinkFn(d, n) { // ruido rosa (Paul Kellet): más grave y natural que el blanco
  let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
  for (let i = 0; i < n; i++) {
    const w = Math.random() * 2 - 1;
    b0 = 0.99886 * b0 + w * 0.0555179; b1 = 0.99332 * b1 + w * 0.0750759; b2 = 0.969 * b2 + w * 0.153852; b3 = 0.8665 * b3 + w * 0.3104856; b4 = 0.55 * b4 + w * 0.5329522; b5 = -0.7616 * b5 - w * 0.016898;
    d[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.11; b6 = w * 0.115926;
  }
}
function sndBrownFn(d, n) { let l = 0; for (let i = 0; i < n; i++) { l = (l + 0.02 * (Math.random() * 2 - 1)) / 1.02; d[i] = l * 3.5; } }
// lluvia en tres capas de gotas sueltas; la densidad sube y baja despacio (rachas) para que no suene a ruido estacionario
function sndRainFn(kind, sr) {
  return (d, n) => {
    const secs = n / sr, a1 = sndRnd(0.15, 0.3), a2 = sndRnd(0.09, 0.2), p1 = sndRnd(0, 6.28), p2 = sndRnd(0, 6.28);
    const gust = t => 0.62 + 0.25 * Math.sin(t * a1 * 6.28 + p1) + 0.13 * Math.sin(t * a2 * 6.28 + p2); // 0.24 a 1
    const rate = kind == 'fine' ? 420 : kind == 'mid' ? 60 : 4.5;
    for (let k = 0, m = Math.floor(secs * rate * 1.6); k < m; k++) {
      const p = Math.floor(Math.random() * (n - 5000)); if (Math.random() > gust(p / sr)) continue;
      if (kind == 'fine') { // chasquido breve, muy desigual en fuerza
        const a = 0.04 + Math.pow(Math.random(), 3) * 0.9, len = 12 + Math.random() * 40;
        for (let j = 0; j < len * 4; j++) d[p + j] += (Math.random() * 2 - 1) * a * Math.exp(-j / (len * 0.3));
      } else if (kind == 'mid') { // golpe con tono (la gota sobre una superficie)
        const a = 0.15 + Math.random() * 0.85, len = 150 + Math.random() * 450, f = 1600 + Math.random() * 3600, ph = Math.random() * 6.28;
        for (let j = 0; j < len * 4; j++) d[p + j] += (Math.sin(ph + 6.2832 * f * j / sr) * 0.75 + (Math.random() * 2 - 1) * 0.35) * a * Math.exp(-j / (len * 0.25));
      } else { // burbuja: tono que sube mientras se apaga
        const a = 0.25 + Math.random() * 0.6, f0 = 700 + Math.random() * 1700, len = Math.floor(sr * (0.03 + Math.random() * 0.045));
        let ph = 0; for (let j = 0; j < len; j++) { const t = j / sr; ph += 6.2832 * f0 * (1 + 22 * t) / sr; d[p + j] += Math.sin(ph) * a * Math.exp(-t * 55) * (1 - Math.exp(-t * 900)); }
      }
    }
  };
}
function sndCricketFn(sr) { // tres grillos, cada uno con su tono y su ritmo (periodos que dividen la duración para que el bucle no se note)
  return (d, n) => {
    for (const [f, per, ph0] of [[4150, 8 / 13, 0.1], [4480, 8 / 11, 0.35], [4820, 0.8, 0.6]]) {
      for (let c = 0; c * per < n / sr; c++) for (let k = 0; k < 4; k++) {
        const t0 = (c * per + ph0 * 0.3 + k * 0.047) * sr, len = Math.floor(sr * 0.024);
        for (let j = 0; j < len; j++) { const i = Math.floor(t0 + j); if (i < n) d[i] += Math.sin(6.2832 * f * j / sr) * Math.sin(Math.PI * j / len) * 0.3; }
      }
    }
  };
}
function sndInit() {
  if (SND.ctx || !(window.AudioContext || window.webkitAudioContext)) return;
  let ctx; try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; }
  SND.ctx = ctx; SND.t = ctx.currentTime;
  const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 5; comp.attack.value = 0.003; comp.release.value = 0.3;
  const m = SND.m = ctx.createGain(); m.gain.value = 0; m.connect(comp); comp.connect(ctx.destination);
  const an = SND.an = ctx.createAnalyser(); an.fftSize = 2048; comp.connect(an); // sólo para medir en las pruebas
  const sr = ctx.sampleRate;
  const white = SND.wf = sndBuf(ctx, 4, d => { for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; });
  SND.pk = sndBuf(ctx, 8, sndPinkFn); SND.br = sndBuf(ctx, 8, sndBrownFn);
  const mk = (name, filters) => { // cadena de filtros -> ganancia propia -> maestro
    const g = ctx.createGain(); g.gain.value = 0; g.connect(m); SND.g[name] = g;
    let out = g; for (let i = filters.length - 1; i >= 0; i--) { const f = ctx.createBiquadFilter(); f.type = filters[i][0]; f.frequency.value = filters[i][1]; f.Q.value = filters[i][2] || 0.7; f.connect(out); out = f; }
    return out;
  };
  // lluvia: lecho grave y suave + gotas sueltas (chasquidos, golpes con tono, burbujas)
  sndLoop(ctx, SND.pk, mk('body', [['highpass', 160], ['lowpass', 1500]]));
  sndLoop(ctx, sndBuf(ctx, 11, sndRainFn('fine', sr)), mk('rfine', [['highpass', 2500], ['lowpass', 9500]]));
  sndLoop(ctx, sndBuf(ctx, 13, sndRainFn('mid', sr)), mk('rmid', [['bandpass', 3300, 0.5]]));
  sndLoop(ctx, sndBuf(ctx, 17, sndRainFn('plink', sr)), mk('rplink', [['highpass', 450]]));
  // viento: ruido grave que sube y baja, con un silbido más fino
  const wl = mk('wind', [['lowpass', 380, 1.2]]); sndLoop(ctx, white, wl);
  const lfo = ctx.createOscillator(), lg = ctx.createGain(); lfo.frequency.value = 0.13; lg.gain.value = 170;
  lfo.connect(lg); lg.connect(wl.frequency); lfo.start();
  const wh = mk('whistle', [['bandpass', 700, 5]]); sndLoop(ctx, white, wh);
  const l2 = ctx.createOscillator(), g2 = ctx.createGain(); l2.frequency.value = 0.07; g2.gain.value = 260; l2.connect(g2); g2.connect(wh.frequency); l2.start();
  // mar y rocas: rumor grave continuo (las olas que llegan se programan aparte)
  sndLoop(ctx, SND.br, mk('sea', [['lowpass', 240, 0.7]]));
  // piscina: agua que lame (ruido rosa con fluctuaciones lentas) y grillos
  sndLoop(ctx, sndBuf(ctx, 9, (d, n) => { let e = 0; for (let i = 0; i < n; i++) { e += (Math.random() * 2 - 1 - e) * 0.0007; d[i] = (Math.random() * 2 - 1) * Math.min(1, Math.abs(e) * 60); } }), mk('lap', [['bandpass', 600, 1.1], ['lowpass', 2400]]));
  sndLoop(ctx, sndBuf(ctx, 8, sndCricketFn(sr)), mk('crick', [['highpass', 3200]]));
}
// ruido filtrado con envolvente: filt = [tipo, f0, f1, q, campana]; la frecuencia va de f0 a f1 (y vuelve a f0 si es campana); env = [[segundo, ganancia], ...]
function sndBurst(src, t0, dur, filt, env, pan, level) {
  const ctx = SND.ctx; if (SND.n > 30) return; SND.n++;
  const s = ctx.createBufferSource(); s.buffer = src; s.loop = true;
  const g = ctx.createGain(); g.gain.setValueAtTime(0, t0);
  for (const [t, v] of env) g.gain.linearRampToValueAtTime(v * level, t0 + t);
  let node = s;
  for (const [type, f0, f1, q, bell] of filt) {
    const f = ctx.createBiquadFilter(); f.type = type; f.Q.value = q || 0.7; f.frequency.setValueAtTime(f0, t0);
    if (f1) { if (bell) { f.frequency.exponentialRampToValueAtTime(f1, t0 + dur * 0.4); f.frequency.exponentialRampToValueAtTime(f0, t0 + dur); } else f.frequency.exponentialRampToValueAtTime(f1, t0 + dur); }
    node.connect(f); node = f;
  }
  node.connect(g); let out = g;
  if (pan && ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = pan; g.connect(p); out = p; }
  out.connect(SND.m);
  s.onended = () => { SND.n--; try { out.disconnect(); } catch (e) {} };
  s.start(t0, Math.random() * (src.duration - 1)); s.stop(t0 + dur + 0.1);
}
// tono con barrido (burbuja, trino, graznido): type sine/sawtooth, de f0 a f1 en dur; vib = [hz, profundidad en Hz] opcional; bp = pasa-banda opcional
function sndTone(t0, type, f0, f1, dur, level, pan, vib, bp) {
  const ctx = SND.ctx; if (SND.n > 30) return; SND.n++;
  const o = ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(f0, t0); o.frequency.exponentialRampToValueAtTime(f1, t0 + dur);
  const g = ctx.createGain(); g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(level, t0 + Math.min(0.006, dur * 0.2)); g.gain.exponentialRampToValueAtTime(level * 0.02, t0 + dur); g.gain.linearRampToValueAtTime(0, t0 + dur + 0.02);
  let node = o, lf = null;
  if (vib) { lf = ctx.createOscillator(); const lgn = ctx.createGain(); lf.frequency.value = vib[0]; lgn.gain.value = vib[1]; lf.connect(lgn); lgn.connect(o.frequency); lf.start(t0); lf.stop(t0 + dur + 0.05); }
  if (bp) { const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = bp[0]; f.Q.value = bp[1]; o.connect(f); node = f; }
  node.connect(g); let out = g;
  if (pan && ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = pan; g.connect(p); out = p; }
  out.connect(SND.m);
  o.onended = () => { SND.n--; try { out.disconnect(); } catch (e) {} };
  o.start(t0); o.stop(t0 + dur + 0.05);
}
const sndNow = () => (SND.ctx && SND.ctx.state == 'running' && S.sound) ? SND.ctx.currentTime : -1;
// marejada que llega y se retira: rugido que se abre y se cierra, con el siseo de la espuma al retirarse
function sndRoll(t0, amp, dur, pan) {
  sndBurst(SND.pk, t0, dur, [['highpass', 50], ['lowpass', 180, 1300, 0.8, true]], [[0, 0], [dur * 0.4, 1], [dur * 0.58, 0.75], [dur, 0]], pan, amp * 0.4);
  const d2 = dur * 0.65; sndBurst(SND.wf, t0 + dur * 0.3, d2, [['bandpass', 3200, 0, 0.45]], [[0, 0], [d2 * 0.35, 0.3], [d2, 0]], pan, amp * 0.05);
}
// choque contra la roca: golpe grave, cuerpo de agua, espuma que se deshace y burbujas
function sndCrash(t0, amp, pan) {
  sndBurst(SND.br, t0, 2.4, [['lowpass', 520, 80, 0.8]], [[0, 0], [0.03, 1], [0.35, 0.5], [2.4, 0]], pan, amp * 1.4);
  sndBurst(SND.pk, t0, 3.2, [['bandpass', 1300, 280, 0.6]], [[0, 0], [0.05, 1], [0.5, 0.45], [3.2, 0]], pan, amp * 0.5);
  sndBurst(SND.wf, t0 + 0.08, 3.4, [['highpass', 2400], ['lowpass', 7500, 2800]], [[0, 0], [0.18, 0.5], [3.4, 0]], pan, amp * 0.14);
  for (let k = 0, n = 2 + Math.floor(amp * 5); k < n; k++) sndTone(t0 + sndRnd(0.25, 2.2), 'sine', sndRnd(900, 2600), sndRnd(2800, 5200), sndRnd(0.035, 0.07), amp * 0.05, pan);
}
// chapoteo del agua de la piscina contra un lado: bulto grave que sube de tono + glu-glu
function sndSlosh(amp, pan) {
  const t = SND.ctx.currentTime + 0.02;
  sndBurst(SND.pk, t, 0.9, [['bandpass', 260, 700, 1.6]], [[0, 0], [0.12, 1], [0.45, 0.35], [0.9, 0]], pan, amp * 0.5);
  sndBurst(SND.wf, t, 0.5, [['bandpass', 2200, 900, 0.7]], [[0, 0], [0.03, 1], [0.5, 0]], pan, amp * 0.07);
  sndTone(t + 0.04, 'sine', 240, 520, 0.13, amp * 0.1, pan);
  if (amp > 0.5) sndTone(t + 0.2, 'sine', 300, 650, 0.1, amp * 0.07, pan);
}
// salpicadura al tocar el agua; ptc: 0 mar, 1 rocas, 2 piscina (la piscina es más aguda, el mar más grave)
function sndSplash(strong, pan) {
  const t = sndNow(); if (t < 0 || t - SND.tSplash < (strong ? 0.1 : 0.09)) return; SND.tSplash = t;
  const pool = S.scene == 'piscina', k = pool ? 1.35 : S.scene == 'mar' ? 0.75 : 1, a = strong ? 1 : 0.45, d = strong ? 0.6 : 0.3;
  sndBurst(SND.wf, t + 0.01, d, [['highpass', 450], ['lowpass', 6500 * k, 1100 * k]], [[0, 0], [0.008, 1], [d * 0.35, 0.35], [d, 0]], pan, a * 0.22);
  for (let i = 0, n = strong ? 3 : 1 + (Math.random() < 0.5 ? 1 : 0); i < n; i++) { const f = sndRnd(500, 1300) * k; sndTone(t + 0.02 + i * sndRnd(0.04, 0.1), 'sine', f, f * sndRnd(2.2, 3.4), sndRnd(0.05, 0.1), a * 0.07, pan); }
  if (strong) sndBurst(SND.pk, t, 0.7, [['lowpass', 700, 200]], [[0, 0], [0.05, 1], [0.7, 0]], pan, 0.3);
}
// gaviota: dos a cuatro graznidos con vibrato, el tono sube y cae
function sndGull(t0, amp, pan) {
  for (let k = 0, n = 2 + Math.floor(Math.random() * 3), t = t0; k < n; k++) {
    const f = sndRnd(1500, 2100), d = sndRnd(0.22, 0.4);
    sndTone(t, 'sawtooth', f * 0.8, f * 1.35, d * 0.35, amp, pan, [sndRnd(7, 12), 35], [2300, 1.2]);
    sndTone(t + d * 0.35, 'sawtooth', f * 1.35, f * 0.65, d * 0.65, amp, pan, [sndRnd(7, 12), 35], [2300, 1.2]);
    t += d + sndRnd(0.1, 0.22);
  }
}
// pájaro: una ristra de trinos cortos
function sndBird(t0, amp, pan) {
  const f = sndRnd(3000, 4800);
  for (let k = 0, n = 3 + Math.floor(Math.random() * 5), t = t0; k < n; k++) { const g = f * sndRnd(0.85, 1.2); sndTone(t, 'sine', g, g * sndRnd(0.6, 1.5), sndRnd(0.04, 0.09), amp, pan); t += sndRnd(0.08, 0.14); }
}
// posición del suceso en pantalla (-1 izquierda, 1 derecha) y atenuación por la distancia a la cámara; p en coordenadas del mundo (en la piscina, del vaso: sin pan)
const _sr = new V3(), _sd = new V3();
function sndWhere(p) {
  if (!p || S.scene == 'piscina') return { pan: 0, att: 1 };
  _sr.setFromMatrixColumn(camera.matrixWorld, 0); _sd.copy(p).sub(camera.position);
  const d = _sd.length() + 1e-3; return { pan: Math.max(-0.9, Math.min(0.9, _sd.dot(_sr) / d * 1.1)), att: Math.min(1, 14 / (d + 4)) };
}
// choque detectado en la simulación (imp en m/s, p en el mundo)
function sndImpact(imp, p) {
  const t = sndNow(); if (t < 0) return;
  const sc = S.scene, a = Math.min(1, imp / 4), w = sndWhere(p);
  if (sc == 'rocas') { if (t - SND.tCrash < 0.45) return; SND.tCrash = t; SND.tImp = t; sndCrash(t + 0.03, (0.3 + 0.7 * a) * w.att, w.pan); }
  else if (sc == 'piscina') { if (t - SND.tImp < 0.2) return; SND.tImp = t; SND.ag = Math.max(SND.ag, 0.35 + 0.4 * a); sndSlosh(0.3 + 0.7 * a, 0); }
  else { if (t - SND.tImp < 0.25) return; SND.tImp = t; sndBurst(SND.wf, t, 0.5, [['highpass', 400], ['lowpass', 4200, 900]], [[0, 0], [0.02, 1], [0.5, 0]], w.pan, 0.16 * (0.4 + a) * w.att); }
}
// tocar el agua
function sndTouch(p, strong) { const w = sndWhere(p); sndSplash(strong, w.pan); }
// ola gigante / sacudida
function sndBig() {
  const t = sndNow(); if (t < 0) return;
  if (S.scene == 'mar') { sndRoll(t + 0.1, 1.2, 11, 0); sndBurst(SND.br, t + 3, 4, [['lowpass', 300, 90]], [[0, 0], [1.2, 1], [4, 0]], 0, 0.9); }
  else if (S.scene == 'rocas') { sndRoll(t + 0.1, 1.1, 9, 0); sndCrash(t + 3.6, 1, 0); }
  else { SND.ag = 1; sndSlosh(1, -0.3); setTimeout(() => { if (sndNow() >= 0) sndSlosh(0.9, 0.3); }, 650); }
}
function sndShake() { const t = sndNow(); if (t < 0) return; SND.ag = Math.max(SND.ag, 0.8); sndSlosh(0.7, 0); }
// trueno: chasquido seco + retumbo que baja de tono con varios golpes. dist 0 (encima) a 1 (lejos)
function sndThunder(dist) {
  const ctx = SND.ctx; if (!ctx || ctx.state != 'running' || !S.sound) return;
  const t0 = ctx.currentTime + 0.12 + dist * 3.6, vol = 1 - 0.65 * dist, dur = 3.6 + Math.random() * 2.4 + (1 - dist) * 1.5;
  const out = ctx.createGain(); out.gain.value = 1;
  let tail = out;
  if (ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = (Math.random() - 0.5) * 1.4; out.connect(p); tail = p; }
  tail.connect(SND.m);
  const src = (lp, hp, q) => { // ruido -> pasa-bajos que se cierra -> ganancia
    const s = ctx.createBufferSource(); s.buffer = SND.wf; s.loop = true;
    const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.Q.value = q || 0.8;
    const h = ctx.createBiquadFilter(); h.type = 'highpass'; h.frequency.value = hp;
    const g = ctx.createGain(); g.gain.value = 0;
    s.connect(f); f.connect(h); h.connect(g); g.connect(out);
    s.start(t0, Math.random() * 3); s.stop(t0 + dur + 1);
    return { f, g };
  };
  const hi0 = 500 + (1 - dist) * 2200;
  { // chasquido: sólo si cae cerca
    const c = src(0, 700, 0.5); c.f.frequency.setValueAtTime(5000, t0); c.f.frequency.exponentialRampToValueAtTime(900, t0 + 0.35);
    c.g.gain.setValueAtTime(0, t0); c.g.gain.linearRampToValueAtTime(0.9 * vol * vol * 1.2, t0 + 0.006); c.g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.12 + (1 - dist) * 0.3);
  }
  { // retumbo medio
    const r = src(0, 60, 1); r.f.frequency.setValueAtTime(hi0, t0); r.f.frequency.exponentialRampToValueAtTime(120, t0 + dur);
    const g = r.g.gain; g.setValueAtTime(0, t0); g.linearRampToValueAtTime(1.4 * vol, t0 + 0.05);
    for (let t = 0.3, k = 0; t < dur * 0.8; k++) { g.setTargetAtTime((0.25 + Math.random() * 0.75) * vol * (1 - t / dur) * 1.4, t0 + t, 0.12); t += 0.25 + Math.random() * 0.7; }
    g.setTargetAtTime(0, t0 + dur * 0.78, 0.5);
  }
  { // grave: lo que se siente en el pecho
    const r = src(0, 25, 1.4); r.f.frequency.setValueAtTime(220, t0); r.f.frequency.exponentialRampToValueAtTime(55, t0 + dur);
    const g = r.g.gain; g.setValueAtTime(0, t0); g.linearRampToValueAtTime(2.2 * vol, t0 + 0.12);
    for (let t = 0.5; t < dur * 0.75; t += 0.5 + Math.random() * 0.9) g.setTargetAtTime((0.35 + Math.random() * 0.65) * vol * 1.9 * (1 - t / dur), t0 + t, 0.2);
    g.setTargetAtTime(0, t0 + dur * 0.75, 0.6);
  }
  setTimeout(() => { try { out.disconnect(); } catch (e) {} }, (t0 - ctx.currentTime + dur + 2) * 1000);
}
// cada fotograma: niveles de los ambientes según escena, luz, viento y lluvia, y los sucesos que se programan solos (olas, gaviotas, pájaros, chapoteos)
function sndStep() {
  const ctx = SND.ctx; if (!ctx) return;
  const now = ctx.currentTime, dt = Math.min(0.1, Math.max(0, now - SND.t)); SND.t = now;
  const rain = waterU.uRain.value, storm = U.uStorm.value, w = Math.min(1, S.wind / 1.6), sc = S.scene, mar = sc == 'mar', roc = sc == 'rocas', pool = sc == 'piscina';
  const set = (n, v) => SND.g[n].gain.setTargetAtTime(v, now, 0.4);
  // lluvia: gotas sueltas sobre un lecho muy suave; en la piscina (terraza) se oyen más las burbujas
  set('body', rain * (0.08 + 0.1 * storm)); set('rfine', rain * (0.4 + 0.6 * storm)); set('rmid', rain * (0.2 + 0.3 * storm)); set('rplink', rain * (0.17 + 0.2 * storm) * (pool ? 1.4 : 1));
  // viento: con el slider, en todas las escenas (en la terraza resguardada, menos); con tormenta, más
  set('wind', (pool ? 0.4 : 1) * (0.012 + 0.2 * w * w) + storm * (0.12 + 0.12 * w)); set('whistle', (pool ? 0.4 : 1) * 0.02 * w * w * w + storm * (0.01 + 0.03 * w));
  set('sea', mar ? 0.02 + 0.03 * Math.min(1, S.swell) + 0.02 * w : roc ? 0.04 + 0.04 * Math.min(1, S.swell) + 0.03 * w : 0);
  // piscina: agitación del vaso (movimiento, inclinación, sacudida), que decae despacio
  if (pool) SND.ag = Math.max(SND.ag * Math.exp(-dt / 1.6), Math.min(1, T.v.length() * 0.3 + T.angV.length() * 1.1 + (T.shake > 0 ? 0.5 * Math.min(1, T.shake / 0.5) : 0))); else SND.ag = 0;
  set('lap', pool ? 0.02 + 0.07 * SND.ag : 0);
  set('crick', pool && S.light == 'ocaso' && rain < 0.3 ? 0.05 : 0);
  SND.m.gain.setTargetAtTime(S.sound ? 0.85 : 0, now, 0.2);
  if (ctx.state != 'running' || !S.sound) return;
  const calm = S.light != 'tormenta' && rain < 0.3;
  if (mar || roc) {
    if (now > SND.nWave) { // llega una marejada: más grande y más seguida con más oleaje y viento
      const sw = Math.min(1.3, S.swell), amp = 0.25 + 0.4 * sw + 0.3 * w + (roc ? 0.1 : 0) + (S.light == 'tormenta' ? 0.25 : 0), dur = sndRnd(6.5, 10) / (0.75 + 0.35 * sw);
      sndRoll(now + 0.05, amp, dur, sndRnd(-0.4, 0.4));
      if (roc && now - SND.tCrash > 9) { SND.tCrash = now + dur * 0.4; sndCrash(now + dur * 0.4, 0.4 + 0.3 * sw, sndRnd(-0.5, 0.5)); } // sin detector de choques (Ligera) o sin choques recientes
      SND.nWave = now + dur * sndRnd(0.55, 0.8) * (roc && ROCK.surge > 0 ? 0.55 : 1);
    }
    if (calm && w < 0.75 && now > SND.nGull) { sndGull(now + 0.05, sndRnd(0.03, 0.06), sndRnd(-0.8, 0.8)); SND.nGull = now + sndRnd(8, 20) * (roc ? 0.7 : 1) * (S.light == 'ocaso' ? 1.7 : 1); }
    else if (!calm && now > SND.nGull) SND.nGull = now + 5;
  } else {
    if (SND.ag > 0.1 && now > SND.nSlosh) { sndSlosh(Math.min(1, SND.ag) * 0.7, sndRnd(-0.5, 0.5)); SND.nSlosh = now + sndRnd(0.4, 1.0) / (0.3 + SND.ag); }
    if (calm && S.light != 'ocaso' && now > SND.nBird) { sndBird(now + 0.05, sndRnd(0.02, 0.04), sndRnd(-0.8, 0.8)); SND.nBird = now + sndRnd(3, 9); }
    else if (!(calm && S.light != 'ocaso') && now > SND.nBird) SND.nBird = now + 4;
  }
}
// el primer gesto del usuario despierta el audio (el navegador lo exige); mientras suene o no, el botón sólo conmuta S.sound
function sndWake() { if (!S.sound) return; sndInit(); if (SND.ctx && SND.ctx.state == 'suspended') SND.ctx.resume(); }
['pointerdown', 'keydown', 'touchend'].forEach(ev => addEventListener(ev, sndWake, { passive: true }));
// con la pestaña oculta se calla todo; al volver sigue donde estaba
document.addEventListener('visibilitychange', () => { if (!SND.ctx) return; if (document.hidden) SND.ctx.suspend(); else if (S.sound) SND.ctx.resume(); });
// ----------------------- lluvia: estrías en GPU -----------------------
// Un volumen de gotas alrededor de la cámara: cada estría cae sola en el sombreador de vértices (sin coste en CPU)
// y se recoloca con fract() para repetirse sin fin. Se ve más cerca y se funde con la distancia.
const RAIN = { mesh: null, box: new V3(36, 20, 36) };
const rainU = { uTime: U.uTime, uCamP: { value: new V3() }, uBox: { value: RAIN.box }, uFall: { value: new V3(2.5, -14, 1) }, uAmt: { value: 0 }, uFloor: { value: 0 },
  uPoolC: { value: new THREE.Vector4(0, 0, 0, 0) }, uHor: U.uHorizon, uSunCol: U.uSunCol, uZen: U.uZenith, uStorm: U.uStorm, uFlash: U.uFlash };
const rainMat = new THREE.ShaderMaterial({ uniforms: rainU, transparent: true, depthWrite: false,
  vertexShader: `uniform float uTime, uAmt, uFloor; uniform vec3 uCamP, uBox, uFall; uniform vec4 uPoolC; attribute float aEnd; varying float vA;
float h1(float n){ n = fract(n * 0.1031); n *= n + 33.33; n *= n + n; return fract(n); }
void main(){
  vec3 s = position; float id = s.x * 91.7 + s.z * 37.3;
  vec3 fall = uFall * (0.8 + 0.4 * h1(id));
  vec3 f = fract(s - uCamP / uBox + fall * uTime / uBox);
  vec3 rel = uBox * (f - 0.5), w = uCamP + rel;
  float len = 0.55 + 0.5 * h1(id + 3.0);
  w -= normalize(fall) * len * aEnd;
  float d = length(rel);
  // desaparece al tocar el agua (en la piscina, sólo dentro del vaso) o el suelo
  bool inPool = uPoolC.z > 0.0 && abs(w.x - uPoolC.x) < uPoolC.z && abs(w.z - uPoolC.y) < uPoolC.w;
  float fl = inPool ? 0.0 : uFloor;
  float a = (1.0 - smoothstep(10.0, 19.0, d)) * smoothstep(0.4, 1.5, d) * step(fl, w.y) * (0.45 + 0.55 * h1(id + 9.0));
  vA = a * uAmt * (aEnd > 0.5 ? 0.25 : 1.0); // la estría se aclara hacia la cabeza
  gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0);
}`,
  fragmentShader: `uniform vec3 uHor, uZen, uSunCol; uniform float uStorm, uFlash; varying float vA;
vec3 aces(vec3 x){ return clamp((x*(2.51*x+0.03))/(x*(2.43*x+0.59)+0.14), 0.0, 1.0); }
void main(){ if (vA < 0.003) discard;
  vec3 c = mix(uHor, uZen, 0.3) * 1.25 + uSunCol * 0.04;
  c = mix(c, vec3(0.5, 0.56, 0.64), uStorm*0.8) + vec3(0.5, 0.6, 0.8) * uFlash;
  gl_FragColor = vec4(pow(aces(c*0.72), vec3(1.0/2.2)), vA * 0.7); }` });
function rainInit() {
  if (RAIN.mesh) { scene.remove(RAIN.mesh); RAIN.mesh.geometry.dispose(); RAIN.mesh = null; }
  const n = [2000, 5000, 9000][S.quality], pos = new Float32Array(n * 6), end = new Float32Array(n * 2);
  for (let i = 0; i < n; i++) { const x = Math.random(), y = Math.random(), z = Math.random(); pos.set([x, y, z, x, y, z], i * 6); end[i * 2 + 1] = 1; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('aEnd', new THREE.BufferAttribute(end, 1));
  RAIN.mesh = new THREE.LineSegments(g, rainMat); RAIN.mesh.frustumCulled = false; RAIN.mesh.renderOrder = 25; RAIN.mesh.visible = false; scene.add(RAIN.mesh);
}
function rainStep() {
  const a = waterU.uRain.value; if (!RAIN.mesh) return;
  RAIN.mesh.visible = a > 0.01; if (!RAIN.mesh.visible) return;
  rainU.uAmt.value = a; rainU.uCamP.value.copy(camera.position);
  const wd = waterU.uWindDir.value, w = 1.5 + 5 * waterU.uWind.value; rainU.uFall.value.set(wd.x * w, -14, wd.y * w);
  if (S.scene != 'piscina') { rainU.uFloor.value = S.scene == 'mar' ? -0.2 : -0.1; rainU.uPoolC.value.set(0, 0, 0, 0); }
  else { rainU.uFloor.value = POOL.ground; rainU.uPoolC.value.set(T.p.x, T.p.z, POOL.hx, POOL.hz); }
}
// ----------------------- calidad -----------------------
// Ligera / Normal / Alta: trenes de rizos, octavas de ruido y resolución máxima.
// Además, la resolución baja sola si no llegamos a 60 fps (y sube cuando sobra GPU). ?dyn=0 la desactiva.
const QUAL = [
  // rN/rsub: celdas y subpasos de la simulación de las rocas; rseg: malla fina de agua y roca; SH: pasos de sombra de la roca
  { RIP: 5, FBM_OCT: 3, dpr: 1.0, cres: 128, nw: 24, seg: 256, caus: 256, causSeg: 128, rN: 192, rsub: 3, rseg: 192, SH: 4 },
  { RIP: 7, FBM_OCT: 4, dpr: 1.5, cres: 256, nw: 32, seg: 400, caus: 512, causSeg: 200, rN: 256, rsub: 3, rseg: 320, SH: 8 },
  { RIP: 10, FBM_OCT: 4, dpr: 2.0, cres: 256, nw: 48, seg: 512, caus: 1024, causSeg: 300, rN: 320, rsub: 4, rseg: 384, SH: 10 }
];
const DYN = { on: !/dyn=0/.test(location.search), k: 1, t: 0, n: 0, acc: 0 };
function applyQuality() {
  const Q = QUAL[S.quality];
  waterMat.defines = { RIP: Q.RIP, FBM_OCT: Q.FBM_OCT }; waterMat.needsUpdate = true;
  waterRockMat.defines = Object.assign({ ROCKS: 1, RIP: Q.RIP, FBM_OCT: Q.FBM_OCT }, A3 ? { FLUIDO3D: 1 } : {}); waterRockMat.needsUpdate = true;
  rockMat.defines = Object.assign({ SH: Q.SH, FBM_OCT: Q.FBM_OCT }, A3 ? { FLUIDO3D: 1 } : {}); rockMat.needsUpdate = true;
  sky.material.defines = { FBM_OCT: Q.FBM_OCT }; sky.material.needsUpdate = true;
  CASC.res = Q.cres; CASC.nw = Q.nw; waterU.uCRes.value = Q.cres; cascInit(); causInit(); splInit(); rainInit();
  DYN.k = 1; setScale();
}
function setScale() { renderer.setPixelRatio(Math.min(devicePixelRatio || 1, QUAL[S.quality].dpr) * DYN.k); fit(); }
function dynStep(dt) {
  if (!DYN.on) return;
  DYN.acc += dt; DYN.n++; DYN.t += dt;
  if (DYN.t < 1.5) return;
  const fps = DYN.n / DYN.acc; DYN.t = DYN.acc = DYN.n = 0;
  let k = DYN.k;
  if (fps < 50) k = Math.max(0.5, k * 0.85);
  else if (k < 1 && fps > 57 && (!GT.ext || GT.ms < 9)) k = Math.min(1, k * 1.1);
  if (k != DYN.k) { DYN.k = k; setScale(); }
  // Realista: si ni a media resolución se llega a 40 fps, lo que no cabe es el fluido: baja un escalón de calidad
  DYN.lento = A3 && k == 0.5 && fps < 40 ? (DYN.lento || 0) + 1 : 0;
  if (DYN.lento >= 3 && S.quality > 0) { DYN.lento = 0; $('quality').value = S.quality - 1; $('quality').dispatchEvent(new Event('change')); }
}

// ----------------------- Mallas -----------------------
let sea = null, poolWater = null;
// escena de la piscina: terraza fija, peana que se desliza (standGroup) y vaso que además se inclina (poolGroup)
const poolScene = new THREE.Group(), poolGroup = new THREE.Group(), standGroup = new THREE.Group();
poolScene.add(poolGroup, standGroup); scene.add(poolScene);
// ground: 0,7 m bajo la base del vaso, lo justo para que al inclinarlo (0,16 rad) la esquina no toque el suelo
const POOL = { hx: 4, hz: 2.2, free: 0.8, wall: 0.12, base: 0.15, ground: -2.15 };
const tankU = { uTank: { value: new THREE.Vector4() }, uTankY: { value: new THREE.Vector2() } };
// piedra, terraza y revestimiento con la misma luz y el mismo tonemap que el agua y el cielo
const STONE_V = `varying vec3 vW; varying vec3 vL; varying vec3 vNw; varying vec3 vNl;
void main(){ vec4 w = modelMatrix*vec4(position,1.0); vW = w.xyz; vL = position; vNl = normal; vNw = normalize(mat3(modelMatrix)*normal); gl_Position = projectionMatrix*viewMatrix*w; }`;
const STONE_F = COMMON + `uniform float uKind; uniform vec4 uTank; uniform vec2 uTankY; uniform vec3 uCam;
varying vec3 vW; varying vec3 vL; varying vec3 vNw; varying vec3 vNl;
float boxD(vec2 p){ vec2 q = abs(p - uTank.xy) - uTank.zw; return max(q.x, q.y); }
void main(){
  vec3 n = normalize(vNw), L = normalize(uSun);
  vec3 alb; float sh = 1.0, ao = 1.0;
  if (uKind < 0.5) {
    // terraza: losas de 60 cm con junta
    vec2 t = vW.xz / 0.6; vec2 id = floor(t); vec2 f = fract(t);
    float grout = smoothstep(0.0, 0.03, min(min(f.x,1.0-f.x), min(f.y,1.0-f.y)));
    alb = vec3(0.56, 0.52, 0.46) * (0.85 + 0.15*hash2(id)) * (0.9 + 0.1*noise(vW.xz*6.0));
    alb = mix(alb*0.6, alb, grout);
    // sombra del vaso: el rayo hacia el sol atraviesa la caja entre su base y su borde
    vec2 dir = L.xz / max(L.y, 0.12);
    float dmin = 1e3;
    for (int i = 0; i < 16; i++) { float y = mix(uTankY.x, uTankY.y, float(i)/15.0); dmin = min(dmin, boxD(vW.xz + dir*(y - vW.y))); }
    sh = smoothstep(-0.15, 0.45, dmin);
    ao = 0.55 + 0.45*smoothstep(0.0, 1.4, boxD(vW.xz));
  } else if (uKind < 1.5) {
    // piedra del bordillo y de la peana
    alb = vec3(0.64, 0.62, 0.58) * (0.88 + 0.12*noise(vL.xz*8.0 + vL.y*5.0));
  } else {
    // revestimiento exterior del vaso: gresite azul de 10 cm (la junta se funde a lo lejos para no hacer moiré)
    vec2 t = (abs(vNl.x) > 0.5 ? vL.zy : vL.xy) / 0.1; vec2 id = floor(t); vec2 f = fract(t);
    float aa = 1.0 - smoothstep(0.07, 0.22, length(fwidth(t)));
    float grout = mix(0.88, smoothstep(0.0, 0.07, min(min(f.x,1.0-f.x), min(f.y,1.0-f.y))), aa);
    alb = mix(vec3(0.62, 0.66, 0.66), vec3(0.10, 0.36, 0.50) * (0.8 + 0.4*hash2(id)*aa), grout);
  }
  // luz del cielo: azulada pero no saturada (la sombra al aire libre es fría, no azul)
  vec3 sk = mix(uHorizon, uZenith, n.y*0.5 + 0.5);
  vec3 amb = mix(vec3(dot(sk, vec3(0.2126, 0.7152, 0.0722))), sk, 0.45) * 1.25;
  vec3 col = alb * (uSunCol * max(dot(n, L), 0.0) * sh * (1.0 - uCloudy*0.6) + amb * ao);
  // a lo lejos la terraza se funde con el horizonte
  vec3 vd = vW - uCam; float dist = length(vd);
  col = mix(col, skyHor(normalize(vec3(vd.x, 0.0, vd.z))), smoothstep(25.0, 70.0, dist));
  gl_FragColor = vec4(toScreen(col), 1.0);
}`;
function stoneMat(kind) { const m = new THREE.ShaderMaterial({ uniforms: Object.assign({}, U, tankU, { uKind: { value: kind }, uCam: waterU.uCam }), vertexShader: STONE_V, fragmentShader: STONE_F }); m.extensions = { derivatives: true }; return m; }
// caja sin tapa (quita las caras cuyo vértice está todo por encima de yCut)
function openBox(w, h, d, yc, yCut) {
  const g = new THREE.BoxGeometry(w, h, d); g.translate(0, yc, 0);
  const idx = g.index.array, P = g.attributes.position, keep = [];
  for (let i = 0; i < idx.length; i += 3) { if ([0, 1, 2].every(j => P.getY(idx[i + j]) > yCut - 1e-3)) continue; keep.push(idx[i], idx[i + 1], idx[i + 2]); }
  g.setIndex(keep); return g;
}
function disposeTree(o) { o.traverse(m => { if (m.geometry) m.geometry.dispose(); if (m.material && m.material !== waterMat) m.material.dispose(); }); }
function seaGeometry(seg) {
  const g = new THREE.PlaneGeometry(900, 900, seg, seg); g.rotateX(-Math.PI / 2);
  // más densidad cerca del centro (donde mira la cámara): comprimimos la malla hacia el origen
  const p = g.attributes.position;
  if (A3) { // Realista: la mitad de las divisiones, repartidas por igual, para la zona del fluido (sus olas son mucho más empinadas); el resto crece hasta el horizonte
    const a = A3.ladoMar(S.quality) / 2 + 1, m = v => { const u = Math.abs(v) / 450, t = Math.max(0, u * 2 - 1); return Math.sign(v) * (u < 0.5 ? a * u * 2 : a + a * t + (450 - 2 * a) * Math.pow(t, 2.6)); };
    for (let i = 0; i < p.count; i++) { p.setX(i, m(p.getX(i))); p.setZ(i, m(p.getZ(i))); }
  } else for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); const r = Math.hypot(x, z) / 450; const k = r < 1e-6 ? 1 : Math.pow(r, 2.3) / r; p.setX(i, x * k); p.setZ(i, z * k); }
  g.computeBoundingSphere(); g.boundingSphere.radius = 1e5;
  return g;
}
function buildSea() {
  if (sea) { scene.remove(sea); sea.geometry.dispose(); }
  sea = new THREE.Mesh(seaGeometry(QUAL[S.quality].seg), waterMat); sea.frustumCulled = false; scene.add(sea);
}
// ----------------------- escenario de rocas: mallas -----------------------
// Agua: un parche fino sobre el dominio de la simulación y el mar de siempre alrededor, con un agujero algo menor que el parche
// (donde se solapan dibujan lo mismo). Roca: un parche fino y una meseta basta alrededor, que repite el borde del terreno
// para que desde arriba no se vea el fin del mundo.
const shore = new THREE.Group(); shore.visible = false; scene.add(shore);
function cutHole(g, half) {
  const P = g.attributes.position, idx = g.index.array, keep = [];
  for (let i = 0; i < idx.length; i += 3) {
    let inside = true;
    for (let j = 0; j < 3 && inside; j++) if (Math.abs(P.getX(idx[i + j])) > half || Math.abs(P.getZ(idx[i + j])) > half) inside = false;
    if (!inside) keep.push(idx[i], idx[i + 1], idx[i + 2]);
  }
  g.setIndex(keep); return g;
}
const ROCK_V = `uniform sampler2D tTer; uniform float uL; varying vec3 vW;
` + FONDO_FUERA + `void main(){ float h = texture2D(tTer, position.xz / uL + 0.5).x;
  // fuera del parche el borde se repite; a la derecha (mar abierto) se hunde en rampa hasta el fondo en vez de seguir el farallón
  h = fondoFuera(h, position.xz, uL); vW = vec3(position.x, h, position.z); gl_Position = projectionMatrix*viewMatrix*vec4(vW, 1.0); }`;
const ROCK_F = COMMON + `
uniform sampler2D tTer, tSim; uniform float uL; uniform vec3 uCam, uTur; varying vec3 vW;
float cellEdge(vec2 p){
  vec2 i = floor(p), f = fract(p); float d1 = 8.0, d2 = 8.0;
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
    vec2 c = vec2(float(x), float(y));
    vec2 o = c + vec2(hash2(i + c), hash2(i + c + vec2(17.0, 31.0))) * 0.8 + 0.1 - f;
    float d = dot(o, o);
    if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) d2 = d;
  }
  return sqrt(d2) - sqrt(d1);
}
float hAt(vec2 xz){ return texture2D(tTer, xz / uL + 0.5).x; }
void main(){
  vec3 p = vW; float e = uL / 200.0; // la normal se toma a 0,2 m: a un texel el escalón del mapa dibuja rayas verticales en los muros
  vec3 n = normalize(vec3(hAt(p.xz - vec2(e, 0.0)) - hAt(p.xz + vec2(e, 0.0)), 2.0*e, hAt(p.xz - vec2(0.0, e)) - hAt(p.xz + vec2(0.0, e))));
  float vert = 1.0 - smoothstep(0.35, 0.8, n.y);                 // 1 en las paredes
  vec2 tg = normalize(vec2(-n.z, n.x) + vec2(1e-4));
  float along = dot(p.xz, vec2(abs(n.z), abs(n.x))) / (abs(n.x) + abs(n.z) + 1e-3); // a lo largo de la pared, sin saltos aunque la normal tiemble
  vec2 tc = mix(p.xz, vec2(along, p.y), vert);                    // coordenadas de textura: en planta, o a lo largo de la pared
  // relieve fino
  vec2 bg = noised(tc*2.3).yz*0.16 + noised(tc*7.1).yz*0.07;
  n = normalize(n + (vec3(bg.x, 0.0, bg.y)*(1.0 - vert) + vec3(tg.x*bg.x, bg.y, tg.y*bg.x)*vert));
  // estratos horizontales ondulados: capas de roca sedimentaria, oscuras, con vetas rojizas y ocres
  float s = p.y*1.9 + 1.2*noise(p.xz*0.2) + 0.4*noise(vec2(along*1.3, p.y*2.7));
  float bi = floor(s), bf = fract(s), band = hash1(bi*1.37 + 0.5), band2 = hash1(bi*2.11 + 7.0);
  vec3 alb = mix(vec3(0.055, 0.047, 0.043), vec3(0.16, 0.135, 0.108), smoothstep(0.0, 0.6, band));
  alb = mix(alb, vec3(0.2, 0.095, 0.062), smoothstep(0.72, 0.95, band) * 0.65);
  alb = mix(alb, vec3(0.29, 0.21, 0.12), smoothstep(0.85, 1.0, band2) * smoothstep(0.4, 0.8, band) * 0.6);
  alb *= mix(0.5, 1.0, smoothstep(0.0, 0.09, bf));              // junta oscura entre capas
  float crack = 1.0 - smoothstep(0.02, 0.08, cellEdge(tc*vec2(0.8, 0.9) + 3.0));
  alb *= (1.0 - 0.55*crack*(0.25 + 0.75*vert)) * (0.7 + 0.5*noise(tc*5.0) + 0.3*noise(tc*17.0)) * 0.9;
  alb = mix(alb, vec3(0.12, 0.115, 0.1) * (0.6 + 0.8*noise(p.xz*1.7)), (1.0 - vert) * 0.45 * smoothstep(1.2, 2.5, p.y)); // cima: roca gris, con líquenes
  vec3 L = normalize(uSun);
  // sombra del propio terreno: se avanza hacia el sol sobre el mapa de alturas
  float sh = 1.0;
  for (int i = 1; i <= SH; i++) { float t = 0.05 + float(i)*float(i) * (7.0/float(SH*SH)); vec3 q = p + L*t; sh = min(sh, clamp((q.y - hAt(q.xz))*1.6 + 0.35, 0.0, 1.0)); }
  // roca mojada: la base y lo que ha salpicado la espuma
  vec2 uvT = p.xz / uL + 0.5; float fo = 0.0;
  if (uvT.x > 0.0 && uvT.x < 1.0 && uvT.y > 0.0 && uvT.y < 1.0)
    fo = max(max(texture2D(tSim, uvT + vec2(0.012, 0.0)).w, texture2D(tSim, uvT - vec2(0.012, 0.0)).w), max(texture2D(tSim, uvT + vec2(0.0, 0.012)).w, texture2D(tSim, uvT - vec2(0.0, 0.012)).w));
  float wet = max(1.0 - smoothstep(0.1, 1.0, p.y), fo*(1.0 - smoothstep(0.6, 3.2, p.y))*0.9);
  alb *= mix(1.0, 0.42, wet);
  vec3 sk = mix(uHorizon, uZenith, n.y*0.5 + 0.5);
  vec3 amb = mix(vec3(dot(sk, vec3(0.2126, 0.7152, 0.0722))), sk, 0.45) * 1.15;
  amb += uTur * 0.22 * (1.0 - smoothstep(0.0, 1.6, p.y)) * (1.0 - n.y*0.5);   // rebote turquesa del agua en la base
  vec3 col = alb * (uSunCol * max(dot(n, L), 0.0) * sh * (1.0 - uCloudy*0.6) + amb);
  vec3 V = normalize(uCam - p), R = reflect(-V, n);
  float fr = 0.03 + 0.97*pow(1.0 - max(dot(n, V), 0.0), 5.0);
  col += wet * skyHor(vec3(R.x, abs(R.y), R.z)) * (0.04 + 0.5*fr);
  col += wet * uSunCol * sh * pow(max(dot(R, L), 0.0), 40.0) * 0.5 * (1.0 - uCloudy*0.7);
  vec3 vd = p - uCam;
  col = mix(col, skyHor(normalize(vec3(vd.x, 0.0, vd.z))), smoothstep(40.0, 160.0, length(vd)));
  gl_FragColor = vec4(toScreen(col), 1.0);
}`;
const rockMat = new THREE.ShaderMaterial({ uniforms: Object.assign({}, U, { tTer: rockU.tTer, tSim: waterU.tSim, uL: rockU.uL, uCam: waterU.uCam }), vertexShader: ROCK_V, fragmentShader: ROCK_F, defines: { SH: 8 } });
rockMat.extensions = { derivatives: true };
function buildShore() {
  shore.children.slice().forEach(m => { m.geometry.dispose(); shore.remove(m); });
  terBake();
  const Q = QUAL[S.quality], L = ROCK.L, add = (g, mat, order) => { const m = new THREE.Mesh(g, mat); m.frustumCulled = false; m.renderOrder = order; shore.add(m); };
  const plane = (w, seg) => { const g = new THREE.PlaneGeometry(w, w, seg, seg); g.rotateX(-Math.PI / 2); return g; };
  add(plane(L, Q.rseg), waterRockMat, 0);
  add(cutHole(seaGeometry(Q.seg), L / 2 - 1), waterRockMat, 0);
  // la roca se dibuja después del agua: lo que queda bajo el agua se descarta antes de sombrearlo
  add(plane(L + 2.0, Math.round(Q.rseg * (L + 2) / L)), rockMat, 1); // 1 m de solape con la meseta: sin grietas entre las dos mallas
  add(cutHole(plane(240, 120), L / 2 + 0.001), rockMat, 1);
}
// textura de azulejos para paredes (vista desde fuera del agua)
const TILE_V = `varying vec3 vL; varying vec3 vN; void main(){ vL = position; vN = normal; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }`;
function buildPool() {
  [poolGroup, standGroup].forEach(g => { disposeTree(g); g.clear(); });
  poolScene.children.filter(c => c !== poolGroup && c !== standGroup).forEach(c => { disposeTree(c); poolScene.remove(c); });
  const { hx, hz, free, wall, base, ground } = POOL; SIM.Lx = hx * 2; SIM.Lz = hz * 2; SIM.H = 1.3;
  const D = SIM.H + free; // altura del vaso: profundidad más resguardo para que el chapoteo no rebose
  waterU.uHalf.value.set(hx, hz); waterU.uDepth.value = SIM.H; waterU.uFree.value = free;
  const segs = [160, 256, 320][S.quality];
  const wg = new THREE.PlaneGeometry(hx * 2, hz * 2, segs, Math.round(segs * hz / hx)); wg.rotateX(-Math.PI / 2);
  poolWater = new THREE.Mesh(wg, waterMat); poolWater.frustumCulled = false; poolGroup.add(poolWater);
  // vaso de la piscina: suelo y paredes interiores con azulejos y cáusticas
  const tileMat = new THREE.ShaderMaterial({ uniforms: Object.assign({}, U, { uHalf: waterU.uHalf, uDepth: waterU.uDepth, uFree: waterU.uFree, uSunL: waterU.uSunL, tCaus: waterU.tCaus }), side: THREE.BackSide, vertexShader: TILE_V,
    fragmentShader: COMMON + `uniform vec2 uHalf; uniform float uDepth, uFree; uniform vec3 uSunL; uniform sampler2D tCaus; varying vec3 vL; varying vec3 vN;
    ` + POOL_GLSL + `
    void main(){ vec3 n = -normalize(vN); vec3 c = tiles(vL, n);
      // las esquinas reciben menos luz del cielo
      float ao = smoothstep(0.0, 0.5, min(uHalf.x - abs(vL.x), uHalf.y - abs(vL.z)));
      c *= poolAmb() * (0.75 + 0.25*ao) + poolSun() * sunAbove(vL, n, normalize(uSunL));
      gl_FragColor = vec4(toScreen(c), 1.0); }` });
  tileMat.extensions = { derivatives: true };
  const top = -SIM.H + D, bot = -SIM.H - base;
  // interior con azulejos (se ve por encima del agua)
  poolGroup.add(new THREE.Mesh(openBox(hx * 2, D, hz * 2, -SIM.H + D / 2, top), tileMat));
  // exterior del vaso: gresite
  const ow = hx + wall, oz = hz + wall;
  poolGroup.add(new THREE.Mesh(openBox(ow * 2, top - bot, oz * 2, (top + bot) / 2, top), stoneMat(2)));
  // albardilla de piedra sobre el muro, con un poco de vuelo
  const cw = wall + 0.06, ch = 0.08, cm = stoneMat(1);
  [[2 * (hx + cw), cw, 0, hz + cw / 2], [2 * (hx + cw), cw, 0, -hz - cw / 2], [cw, 2 * hz, hx + cw / 2, 0], [cw, 2 * hz, -hx - cw / 2, 0]].forEach(([w, d, x, z]) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, ch, d), cm); m.position.set(x, top + ch / 2, z); poolGroup.add(m);
  });
  // peana: se desliza con el vaso pero no se inclina
  const ph = bot - ground, peana = new THREE.Mesh(new THREE.BoxGeometry(2 * ow - 0.6, ph, 2 * oz - 0.6), stoneMat(1));
  peana.position.y = ground + ph / 2; standGroup.add(peana);
  // terraza fija
  const terr = new THREE.Mesh(new THREE.PlaneGeometry(240, 240), stoneMat(0));
  terr.rotation.x = -Math.PI / 2; terr.position.y = ground; poolScene.add(terr);
  tankU.uTankY.value.set(bot, top + ch);
}

// ======================= Escena y cámara =======================
const T = { gEff: new V3(0, -9.81, 0), p: new V3(), v: new V3(), tgt: new V3(), acc: new V3(), ang: new V3(), angV: new V3(), angT: new V3(), shake: 0, t: 0, sa: 0, sp: 0 };
function shakePool() { sndShake(); T.shake = 2.5; T.sa = (Math.random() < 0.5 ? -1 : 1) * (0.3 + Math.random() * 0.6); T.sp = Math.random() * 6.28; }
const cam = { th: 0.6, ph: 0.12, d: 26, look: new V3(0, 1, 0) };
let camBase = ''; const camKey = () => [cam.th, cam.ph, cam.d].map(v => v.toFixed(3)).join(); // cámara de partida de la escena
function setScene(name) {
  S.scene = name; SND.nWave = 0; SND.nGull = SND.t + 2; SND.nBird = SND.t + 1.5; SND.nSlosh = 0; // el ambiente de la escena nueva empieza enseguida

  document.querySelectorAll('#scenes button').forEach(b => b.setAttribute('aria-pressed', b.dataset.s == name));
  $('shake').disabled = name != 'piscina'; document.querySelector('[data-m="move"]').disabled = name != 'piscina';
  if (name == 'mar') {
    poolScene.visible = false; shore.visible = false; if (!sea) buildSea(); sea.visible = true;
    SIM.Lx = SIM.Lz = A3 ? A3.ladoMar(S.quality) : 70; SIM.H = 4; SIM.sub = 2; SIM.N = [192, 256, 320][S.quality];
    simU.walls.value = 0; // mar abierto: los bordes absorben las ondas, no rebotan
    waterU.uPool.value = 0; waterU.uSimL.value.set(SIM.Lx, SIM.Lz); waterU.uSimC.value.set(0, 0); waterU.uCascOn.value = CASC.on ? 1 : 0;
    cam.th = -0.6; cam.ph = 0.07; cam.d = MOB ? 22 : 16; cam.look.set(0, 0.8, 0);
    if (S.mode == 'move') setMode('cam');
  } else if (name == 'rocas') {
    if (sea) sea.visible = false; poolScene.visible = false; buildShore(); shore.visible = true;
    SIM.Lx = SIM.Lz = ROCK.L; SIM.H = ROCK.hd; SIM.N = QUAL[S.quality].rN; SIM.sub = QUAL[S.quality].rsub;
    simU.walls.value = 0; ROCK.t = 0; ROCK.surge = 0;
    waterU.uPool.value = 0; waterU.uSimL.value.set(ROCK.L, ROCK.L); waterU.uSimC.value.set(0, 0); waterU.uCascOn.value = CASC.on ? 1 : 0;
    cam.th = 0.55; cam.ph = 0.2; cam.d = MOB ? 27 : 21; cam.look.set(-1, 1, -3);
    if (S.mode == 'move') setMode('cam');
  } else {
    shore.visible = false; if (sea) sea.visible = false; buildPool(); poolScene.visible = true;
    SIM.N = [160, 256, 320][S.quality]; SIM.sub = [3, 4, 5][S.quality];
    simU.walls.value = 1;
    waterU.uPool.value = 1; waterU.uSimL.value.set(SIM.Lx, SIM.Lz); waterU.uSimC.value.set(0, 0);
    cam.th = 0.7; cam.ph = 0.5; cam.d = MOB ? 17 : 13; cam.look.set(0, -0.6, 0);
  }
  camBase = camKey();
  waterU.uSimTexel.value = 1 / SIM.N;
  T.p.set(0, 0, 0); T.v.set(0, 0, 0); T.tgt.set(0, 0, 0); T.ang.set(0, 0, 0); T.angV.set(0, 0, 0); T.angT.set(0, 0, 0);
  if (REAL) setWaves(); // en las rocas de Realista el rumbo del mar es otro
  simInit(); splClear(); if (A3) A3.escena(name); fit(); snap();
}
function fit() {
  const W = innerWidth, H = innerHeight; renderer.setSize(W, H, false);
  camera.aspect = W / H;
  const pr = $('panel').getBoundingClientRect(), mob = W <= 760;
  let ox = 0, oy = 0;
  if (!pr.width) {} else if (mob) oy = Math.max(0, H - pr.top) / 2 - 24; else ox = Math.max(0, W - pr.left + 10) / 2;
  camera.setViewOffset(W, H, ox, oy, W, H); camera.updateProjectionMatrix();
}
addEventListener('resize', fit);
new ResizeObserver(fit).observe($('panel'));

// ----------------------- piscina: movimiento -----------------------
const q = new THREE.Quaternion(), qInv = new THREE.Quaternion(), e = new THREE.Euler();
function tankStep(dt) {
  T.t += dt;
  const off = new V3();
  if (T.shake > 0) { // sacudida oblicua (el ángulo cambia cada vez) con una segunda frecuencia en el eje cruzado: el agua se mueve en dos dimensiones, no en una sola dirección
    const k = Math.min(1, T.shake / 0.5), s1 = 0.35 * k * Math.sin(T.t * 2 * Math.PI * 0.7), s2 = 0.16 * k * Math.sin(T.t * 2 * Math.PI * 0.45 + T.sp);
    off.x += s1 * Math.cos(T.sa) - s2 * Math.sin(T.sa); off.z += s1 * Math.sin(T.sa) + s2 * Math.cos(T.sa); T.shake -= dt; }
  const kp = 40, cp = 2 * Math.sqrt(kp) * 0.9;
  T.acc.copy(T.tgt).add(off).sub(T.p).multiplyScalar(kp).addScaledVector(T.v, -cp);
  T.v.addScaledVector(T.acc, dt); T.p.addScaledVector(T.v, dt);
  const kr = 20, cr = 2 * Math.sqrt(kr);
  const aa = new V3().copy(T.angT).sub(T.ang).multiplyScalar(kr).addScaledVector(T.angV, -cr);
  T.angV.addScaledVector(aa, dt); T.ang.addScaledVector(T.angV, dt);
  e.set(T.ang.x, 0, T.ang.z); q.setFromEuler(e); qInv.copy(q).invert();
  poolGroup.position.copy(T.p); poolGroup.quaternion.copy(q); standGroup.position.copy(T.p);
  tankU.uTank.value.set(T.p.x, T.p.z, POOL.hx + POOL.wall, POOL.hz + POOL.wall);
  // aceleración efectiva en el plano de la piscina: componente de la gravedad por la inclinación menos la aceleración del vaso
  const gL = new V3(0, -9.81, 0).applyQuaternion(qInv), aL = T.acc.clone().applyQuaternion(qInv);
  // gravedad efectiva local de las partículas (la gravedad menos la aceleración del vaso, en sus ejes), con un tope
  T.gEff.copy(gL).sub(aL); if (T.gEff.length() > 30) T.gEff.setLength(30);
  // límite de aceleración: un tirón brusco (flechas, arrastre rápido) hacía explotar la simulación
  const a2 = new THREE.Vector2(gL.x - aL.x, -(gL.z - aL.z)); // el eje v de la textura apunta hacia -z
  // (con 4,5 m/s² el agua se inclinaba casi 0,5 y se amontonaba contra un muro más alta que la profundidad: 2,2 ya es un chapoteo fuerte)
  return a2.length() > 2.2 ? a2.setLength(2.2) : a2;
}

// ----------------------- olas del mar (Gerstner) -----------------------
function setWaves() {
  const base = rumbo(), sw = S.swell * (S.light == 'tormenta' ? 1.5 : 1);
  const L = [62, 37, 24, 15, 9.5, 6.2], sp = [0, 0.35, -0.42, 0.6, -0.75, 0.95], st = [0.075, 0.085, 0.09, 0.085, 0.075, 0.065];
  waterU.uW.value.forEach((v, i) => {
    // con cascadas, las tres olas cortas de Gerstner las sustituye el mar de viento en textura
    const a = base + sp[i], amp = i >= 3 && CASC.on ? 0 : (i < 3 ? sw : 0.5 * sw + 0.6 * S.wind) * st[i] * L[i] / (2 * Math.PI) * (i < 3 ? 1 : 0.9);
    v.set(Math.cos(a), Math.sin(a), amp, L[i]);
  });
  waterU.uWindDir.value.set(Math.cos(base), Math.sin(base));
  cascSpectrum();
}

// ======================= Entrada =======================
const el = renderer.domElement; el.style.touchAction = 'none';
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), ptrs = new Map();
let drag = null, pinch0 = 0, pinchD = 0;
function hitWater(ev) {
  const r = el.getBoundingClientRect(); ndc.set(((ev.clientX - r.left) / r.width) * 2 - 1, -((ev.clientY - r.top) / r.height) * 2 + 1);
  ray.setFromCamera(ndc, camera);
  if (S.scene == 'mar') {
    // el rayo corta la ola, no el plano y=0: con mar de fondo la diferencia es de varios metros
    const p = new V3(), g = new THREE.Vector2(); let h = 0;
    for (let it = 0; it < 4; it++) {
      if (!ray.ray.intersectPlane(new THREE.Plane(new V3(0, 1, 0), -h), p)) return null;
      // punto de la malla sin desplazar (g) cuyo desplazamiento de Gerstner cae en p
      g.set(p.x, p.z);
      for (let j = 0; j < 3; j++) { const d = gerstnerCPU(g.x, g.y); g.set(p.x - d.x, p.z - d.z); }
      h = gerstnerCPU(g.x, g.y).y;
    }
    const u = g.x / SIM.Lx + 0.5, v = g.y / SIM.Lz + 0.5; return u > 0.02 && u < 0.98 && v > 0.02 && v < 0.98 ? [u, v, p] : null;
  }
  if (S.scene == 'rocas') {
    // plano y=0; sólo vale donde hay agua (no en la roca ni en la zona de entrada de las olas)
    const p = new V3(); if (!ray.ray.intersectPlane(new THREE.Plane(new V3(0, 1, 0), 0), p)) return null;
    const u = p.x / ROCK.L + 0.5, v = p.z / ROCK.L + 0.5;
    return u > 0.02 && u < 0.98 && v > 0.02 && v < 0.78 && rockH(p.x, p.z) < 0.05 ? [u, v, p] : null;
  }
  const inv = poolGroup.matrixWorld.clone().invert(), lr = ray.ray.clone().applyMatrix4(inv), p = new V3();
  if (!lr.intersectPlane(new THREE.Plane(new V3(0, 1, 0), 0), p)) return null;
  const u = p.x / SIM.Lx + 0.5, v = 0.5 - p.z / SIM.Lz; return u > 0 && u < 1 && v > 0 && v < 1 ? [u, v, p] : null;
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
function floorHit(ev) { const r = el.getBoundingClientRect(); ndc.set(((ev.clientX - r.left) / r.width) * 2 - 1, -((ev.clientY - r.top) / r.height) * 2 + 1); ray.setFromCamera(ndc, camera); const p = new V3(); return ray.ray.intersectPlane(new THREE.Plane(new V3(0, 1, 0), 0), p) ? p : null; }
el.addEventListener('contextmenu', ev => ev.preventDefault());
el.addEventListener('pointerdown', ev => {
  el.setPointerCapture(ev.pointerId); ptrs.set(ev.pointerId, { x: ev.clientX, y: ev.clientY });
  if (ptrs.size == 2) { const [a, b] = [...ptrs.values()]; pinch0 = Math.hypot(a.x - b.x, a.y - b.y); pinchD = cam.d; drag = null; return; }
  const m = ev.button == 2 || ev.shiftKey ? 'cam' : S.mode;
  drag = { m, x: ev.clientX, y: ev.clientY, th: cam.th, ph: cam.ph };
  if (m == 'touch') { const h = hitWater(ev); if (h) { addDrop(h[0], h[1], S.scene == 'mar' ? 0.03 : S.scene == 'rocas' ? 0.02 : 0.035, S.scene == 'mar' ? -1.6 : S.scene == 'rocas' ? -0.35 : -0.12); splTouch(h[2], true); drag.last = h; } }
  if (m == 'move') { drag.f = floorHit(ev); drag.t = T.tgt.clone(); drag.a = T.angT.clone(); }
});
el.addEventListener('pointermove', ev => {
  if (!ptrs.has(ev.pointerId)) return;
  ptrs.set(ev.pointerId, { x: ev.clientX, y: ev.clientY });
  if (ptrs.size == 2) { const [a, b] = [...ptrs.values()]; cam.d = Math.max(4, Math.min(80, pinchD * pinch0 / Math.hypot(a.x - b.x, a.y - b.y))); return; }
  if (!drag) return;
  const dx = ev.clientX - drag.x, dy = ev.clientY - drag.y;
  if (drag.m == 'cam') { cam.th = drag.th - dx * 0.005; cam.ph = Math.max(0.03, Math.min(1.35, drag.ph + dy * 0.004)); }
  else if (drag.m == 'touch') { const h = hitWater(ev); if (h && drag.last) { const d = Math.hypot(h[0] - drag.last[0], h[1] - drag.last[1]); if (d > 0.012) { addDrop(h[0], h[1], S.scene == 'mar' ? 0.022 : S.scene == 'rocas' ? 0.016 : 0.025, S.scene == 'mar' ? -0.9 : S.scene == 'rocas' ? -0.2 : -0.06); splTouch(h[2], false); drag.last = h; } } }
  else if (drag.m == 'move' && drag.f) { const p = floorHit(ev); if (p) { T.tgt.x = Math.max(-4, Math.min(4, drag.t.x + p.x - drag.f.x)); T.tgt.z = Math.max(-3, Math.min(3, drag.t.z + p.z - drag.f.z)); } }
});
const up = ev => { ptrs.delete(ev.pointerId); drag = null; Versiones.cambia(); };
el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
el.addEventListener('wheel', ev => { ev.preventDefault(); cam.d = Math.max(4, Math.min(80, cam.d * (1 + ev.deltaY * 0.001))); Versiones.cambia(); }, { passive: false });
function bigWave() {
  sndBig();
  if (A3 && S.scene == 'mar') A3.olaGigante();
  else if (S.scene == 'mar') { for (let i = 0; i < 9; i++) addDrop(0.1 + i * 0.1, 0.12, 0.07, 3.2); }
  else if (S.scene == 'rocas') ROCK.surge = 14; // una serie de olas más grandes entra durante 14 s
  else { // se inclina en diagonal y se suelta en dos tiempos: el frente nace oblicuo y rebota en dos paredes a la vez
    const a = (Math.random() < 0.5 ? -1 : 1) * (0.35 + Math.random() * 0.5);
    T.angT.z = 0.1 * Math.cos(a); T.angT.x = 0.1 * Math.sin(a);
    setTimeout(() => { T.angT.z = 0; }, 450); setTimeout(() => { T.angT.x = 0; }, 620); }
}
addEventListener('keydown', ev => {
  if (ev.target.closest && ev.target.closest('input,select')) return;
  const k = ev.key.toLowerCase();
  if (k == '1') setScene('mar'); else if (k == '2') setScene('piscina'); else if (k == '3') setScene('rocas');
  else if (k == 'o') bigWave(); else if (k == 'l') toggleRain(); else if (k == 'm') toggleSound();
  else if (k == ' ') { if (S.scene == 'piscina') shakePool(); }
  else if (k.startsWith('arrow') && S.scene == 'piscina') { const d = { arrowleft: [-1, 0], arrowright: [1, 0], arrowup: [0, -1], arrowdown: [0, 1] }[k]; T.tgt.x = Math.max(-4, Math.min(4, T.tgt.x + d[0] * 0.7)); T.tgt.z = Math.max(-3, Math.min(3, T.tgt.z + d[1] * 0.7)); }
  else return;
  ev.preventDefault();
});

// ======================= Panel =======================
const HINT = { cam: 'Arrastra para mirar alrededor · rueda o pellizco para acercarte.', touch: 'Toca o arrastra sobre el agua para hacer ondas y estelas.', move: 'Arrastra para mover la piscina: lánzala rápido y mira cómo chapotea.' };
const setModeBtn = Shell.pick('modes', 'm', S.mode, m => setMode(m));
function setMode(m) { S.mode = m; setModeBtn(m); $('hint').textContent = HINT[m] + ' Clic derecho siempre gira la cámara.'; snap(); }
Shell.pick('scenes', 's', S.scene, s => setScene(s));
// la tormenta trae lluvia (se enciende sola y se apaga al cambiar de luz si nadie la ha tocado)
const setLightBtn = Shell.pick('lights', 'l', S.light, l => { setLight(l); setWaves(); autoRain(); snap(); });
function autoRain() {
  if (S.light == 'tormenta' && !S.rain) { toggleRain(); S.rainAuto = true; }
  else if (S.light != 'tormenta' && S.rain && S.rainAuto) toggleRain();
}
$('wave').addEventListener('click', bigWave);
$('shake').addEventListener('click', shakePool);
function toggleRain() { S.rainAuto = false; S.rain = !S.rain; $('rain').textContent = 'Lluvia: ' + (S.rain ? 'sí' : 'no'); snap(); }
$('rain').addEventListener('click', toggleRain);
function toggleSound() { S.sound = !S.sound; $('snd').textContent = 'Sonido: ' + (S.sound ? 'sí' : 'no'); if (S.sound) sndWake(); snap(); }
$('snd').addEventListener('click', toggleSound);
const pct = v => Math.round(v * 100) + '%';
Shell.range('wind', v => v < 0.15 ? 'calma' : v < 0.6 ? 'brisa' : v < 1.1 ? 'fresco' : 'temporal', v => { S.wind = v; setWaves(); snap(); });
Shell.range('swell', v => v < 0.1 ? 'plano' : (v * 1.2).toFixed(1).replace('.', ',') + ' m', v => { S.swell = v; setWaves(); snap(); });
Shell.range('foam', pct, v => { S.foam = v; snap(); });
Shell.range('dir', v => ['N', 'NE', 'E', 'SE', 'S', 'SO', 'O', 'NO'][Math.round(v / 45) % 8], v => { S.dir = v; setWaves(); snap(); });
$('quality').addEventListener('change', e2 => { S.quality = +e2.target.value; if (sea) { scene.remove(sea); sea.geometry.dispose(); sea = null; } applyQuality(); setScene(S.scene); });
// ajustes que van en la URL; null = lo de partida, no hace falta escribirlo
const ajustes = () => ({ scene: S.scene, light: S.light, mode: S.mode, wind: S.wind, swell: S.swell, foam: S.foam, dir: S.dir,
  rain: S.rain == (S.light == 'tormenta') ? null : S.rain, sound: S.sound ? null : false, q: S.quality == Q0 ? null : S.quality, cam: camKey() == camBase ? null : [cam.th, cam.ph, cam.d] });
function snap() { Versiones.cambia(); const { scene: sc, mode, light, wind, swell, foam, dir, rain, quality, sound } = S; Shell.snap(() => ({ scene: sc, mode, light, wind, swell, foam, dir, rain, quality, sound })); }

window.__oleaje = { SND, sndThunder, sndRoll, sndCrash, sndSlosh, sndSplash, sndGull, sndBird, sndImpact, PF, PFX, FL, flashStart, simU, velMat, hMat, RS, SC, HF, drops, splStep, impactScan, errLog, hf16, get rtA() { return rtA; }, ROCK, rockU, rockMat, waterRockMat, velRockMat, hRockMat, shore, rockH, QUAL, waterU, U, S, T, cam, camera, scene, sky, renderer, SPL, splTouch, splEmit, gerstnerCPU, SIM, setWaves, waterMat, bigWave, addDrop, get sea() { return sea; },
  // lee la altura de la simulación (pruebas): devuelve [u, v, h] del punto más bajo
  simMin() { const N = SIM.N, b = new Uint16Array(N * N * 4); renderer.readRenderTargetPixels(rtA, 0, 0, N, N, b);
    const hf = x => { const s = x & 0x8000 ? -1 : 1, e = (x >> 10) & 31, f = x & 1023; return s * (e ? Math.pow(2, e - 15) * (1 + f / 1024) : Math.pow(2, -14) * f / 1024); };
    let m = 1e9, mi = 0;
    for (let i = 0; i < N * N; i++) { const h = hf(b[i * 4]); if (h < m) { m = h; mi = i; } }
    return [(mi % N + 0.5) / N, (Math.floor(mi / N) + 0.5) / N, m]; },
  // pruebas: altura mínima/máxima, velocidad máxima y espuma media de la simulación
  simStats() { const N = SIM.N, b = new Uint16Array(N * N * 4); renderer.readRenderTargetPixels(rtA, 0, 0, N, N, b);
    const hf = x => { const s = x & 0x8000 ? -1 : 1, e = (x >> 10) & 31, f = x & 1023; return s * (e ? Math.pow(2, e - 15) * (1 + f / 1024) : Math.pow(2, -14) * f / 1024); };
    let mn = 1e9, mx = -1e9, vm = 0, fo = 0, bad = 0;
    for (let i = 0; i < N * N; i++) { const h = hf(b[i * 4]), v = Math.hypot(hf(b[i * 4 + 1]), hf(b[i * 4 + 2])); if (!isFinite(h) || !isFinite(v)) { bad++; continue; } mn = Math.min(mn, h); mx = Math.max(mx, h); vm = Math.max(vm, v); fo += hf(b[i * 4 + 3]); }
    return { hMin: +mn.toFixed(3), hMax: +mx.toFixed(3), vMax: +vm.toFixed(2), foam: +(fo / (N * N)).toFixed(3), bad }; },
  // pruebas: percentiles de un canal de una textura de las cascadas (kind: 'N0', 'N1', 'F')
  rtStats(kind, ch) { const r = kind == 'C' ? CAUS.rt : kind == 'F' ? CASC.rtF[0] : CASC.rtN[+kind[1]], N = r.width, M = r.height, b = new Uint16Array(N * M * 4);
    renderer.readRenderTargetPixels(r, 0, 0, N, M, b);
    const hf = x => { const s = x & 0x8000 ? -1 : 1, e = (x >> 10) & 31, f = x & 1023; return s * (e ? Math.pow(2, e - 15) * (1 + f / 1024) : Math.pow(2, -14) * f / 1024); };
    const v = []; for (let i = 0; i < N * M; i++) v.push(hf(b[i * 4 + ch])); v.sort((a, c) => a - c);
    return [0, 0.01, 0.05, 0.2, 0.5, 0.95, 1].map(p => +v[Math.min(v.length - 1, Math.floor(p * v.length))].toFixed(3)); } };
// ----------------------- medidor de GPU -----------------------
const GT = { ext: renderer.capabilities.isWebGL2 ? gl.getExtension('EXT_disjoint_timer_query_webgl2') : null, q: [], ms: 0, sum: 0, n: 0 };
function gpuBegin() { if (!GT.ext || GT.q.length > 6) return false; const q = gl.createQuery(); gl.beginQuery(GT.ext.TIME_ELAPSED_EXT, q); GT.q.push(q); return true; }
function gpuEnd(on) {
  if (!GT.ext) return;
  if (on) gl.endQuery(GT.ext.TIME_ELAPSED_EXT);
  while (GT.q.length > 1 || (GT.q.length && !on)) {
    const q = GT.q[0]; if (!gl.getQueryParameter(q, gl.QUERY_RESULT_AVAILABLE)) break;
    if (!gl.getParameter(GT.ext.GPU_DISJOINT_EXT)) { const ms = gl.getQueryParameter(q, gl.QUERY_RESULT) / 1e6; GT.ms = GT.n ? GT.ms * 0.9 + ms * 0.1 : ms; GT.sum += ms; GT.n++; }
    gl.deleteQuery(q); GT.q.shift();
  }
}
// medir(ms): fps y tiempo de GPU durante ms milisegundos (para pruebas automáticas)
let frameCount = 0;
window.__oleaje.medir = (ms = 3000) => new Promise(res => {
  const f0 = frameCount, t0 = performance.now(); GT.sum = 0; GT.n = 0; PF.t = {}; PF.mx = {};
  setTimeout(() => { const d = gl.getExtension('WEBGL_debug_renderer_info'), nf = Math.max(1, frameCount - f0), cpu = {};
    for (const k in PF.t) cpu[k] = +(PF.t[k] / nf).toFixed(3);
    for (const k of ['read', 'conv', 'detect', 'spl', 'gap']) if (PF.mx[k]) cpu[k + 'Max'] = +PF.mx[k].toFixed(2);
    res(JSON.stringify({ cpu, alive: SPL.hi, fps: Math.round((frameCount - f0) * 1000 / (performance.now() - t0)), gpuMs: GT.n ? +(GT.sum / GT.n).toFixed(2) : null, size: [renderer.domElement.width, renderer.domElement.height], q: S.quality, gpu: d ? gl.getParameter(d.UNMASKED_RENDERER_WEBGL) : '?', errors: errLog })); }, ms);
});
// ab(rondas, ms): alterna rondas con las partículas dibujadas y ocultas (PFX.hide) y devuelve la mediana del tiempo de GPU de cada una; su diferencia es lo que cuestan
window.__oleaje.ab = async (rounds = 6, ms = 1200) => {
  const on = [], off = [], med = a => a.slice().sort((x, y) => x - y)[a.length >> 1];
  for (let i = 0; i < rounds; i++) for (const h of [false, true]) {
    PFX.hide = h; await new Promise(r => setTimeout(r, 250));
    const m = JSON.parse(await window.__oleaje.medir(ms)); if (m.gpuMs != null) (h ? off : on).push(m.gpuMs);
  }
  PFX.hide = false;
  return JSON.stringify({ on: +med(on).toFixed(2), off: +med(off).toFixed(2), delta: +(med(on) - med(off)).toFixed(2), alive: SPL.hi, onAll: on, offAll: off });
};
// stress(sz): mantiene el buffer de partículas lleno delante de la cámara (tamaño x sz; 0 lo apaga) para medir su coste sin depender de los choques
window.__oleaje.stress = (sz = 1) => {
  clearInterval(window.__st); if (!sz || !SPL.max) return 0;
  const f = new V3(), r = new V3(), p = new V3(), v = new V3(0, 2, 0);
  window.__st = setInterval(() => {
    camera.getWorldDirection(f); r.crossVectors(f, camera.up).normalize();
    for (let k = 0, n = Math.ceil(SPL.max / 40); k < n; k++) {
      const d = 3 + Math.random() * 12;
      p.copy(camera.position).addScaledVector(f, d).addScaledVector(r, (Math.random() - 0.5) * d * 0.9); p.y += (Math.random() - 0.5) * d * 0.6;
      if (S.scene == 'piscina') p.applyMatrix4(waterU.uPoolInv.value);
      const q = Math.random(); splEmit(1, p, v, 0.3, q < 0.5 ? 0 : q < 0.75 ? 1 : 2, -1e9, q < 0.5 ? sz : sz * 0.3); // rocío y niebla salen ya con tamaño base 0,8-2,2 m: en la práctica se emiten a 0,14-0,32
    }
  }, 50);
  return SPL.max;
};
// ======================= Bucle =======================
let last = performance.now(), time = 0, camLift = 1.4;
function frame(now) {
  requestAnimationFrame(frame);
  let dt = (now - last) / 1000; if (now - last > (PF.mx.gap || 0)) PF.mx.gap = now - last; last = now; if (dt > 0.05) dt = 0.05;
  time = T_FIX != null ? T_FIX : time + dt; U.uTime.value = time;
  const fT0 = performance.now(); const gOn = gpuBegin(); frameCount++; dynStep(dt);
  applyLight(dt); flashStep(dt); sndStep();
  waterU.uWind.value = S.wind * (S.light == 'tormenta' ? 1.4 : 1); waterU.uSwell.value = S.swell; waterU.uFoam.value = S.foam * (S.light == 'tormenta' ? 1.3 : 1);
  waterU.uRain.value += ((S.rain ? 1 : 0) - waterU.uRain.value) * Math.min(1, dt * 2);
  { // con lluvia el cielo se cierra: más nubes, sol apagado
    const r = waterU.uRain.value; U.uCloudy.value += (1 - U.uCloudy.value) * 0.75 * r; U.uSunCol.value.multiplyScalar(1 - 0.7 * r); }
  let accel = new THREE.Vector2();
  if (S.scene == 'piscina') accel = tankStep(dt);
  if (S.rain && Math.random() < 0.6) addDrop(Math.random(), Math.random(), S.scene == 'mar' ? 0.004 : 0.008, S.scene == 'mar' ? -0.08 : -0.02);
  let t0 = performance.now(); simStep(Math.min(dt, 1 / 50), accel); pfAdd('sim', t0);
  if (canSim) waterU.tSim.value = rtA.texture;
  t0 = performance.now(); cascStep(time, dt); pfAdd('casc', t0);
  t0 = performance.now(); impactScan(dt); pfAdd('scan', t0);
  // cámara
  const lk = cam.look; // la cámara no sigue al vaso: así se ve que se mueve
  camera.position.set(lk.x + cam.d * Math.sin(cam.th) * Math.cos(cam.ph), lk.y + cam.d * Math.sin(cam.ph), lk.z + cam.d * Math.cos(cam.th) * Math.cos(cam.ph));
  if (S.scene == 'mar') {
    // la cámara sube con las olas que tiene delante, como desde un barco, para no quedar bajo el agua
    const c = camera.position, fx = lk.x - c.x, fz = lk.z - c.z, fl = Math.hypot(fx, fz) || 1;
    let hm = -1e9;
    for (const s of [0, 2, 5, 9]) { const x = c.x + fx / fl * s, z = c.z + fz / fl * s; hm = Math.max(hm, gerstnerCPU(x, z).y + (A3 ? A3.altura(x, z) : 0)); }
    const tgt = Math.max(1.4, hm + 1.6);
    camLift += (tgt - camLift) * Math.min(1, dt * (tgt > camLift ? 6 : 1.5));
    c.y = Math.max(c.y, camLift);
  }
  if (S.scene == 'rocas') { const c = camera.position; c.y = Math.max(c.y, rockH(c.x, c.z) + 0.7, 0.8); } // no atravesar la roca
  camera.lookAt(lk);
  camera.updateMatrixWorld(); t0 = performance.now(); if (!PFX.noSpl) splStep(dt); pfAdd('spl', t0); rainStep();
  sky.position.copy(camera.position);
  waterU.uCam.value.copy(camera.position);
  if (S.scene == 'piscina') {
    poolGroup.updateMatrixWorld(true); waterU.uPoolInv.value.copy(poolGroup.matrixWorld).invert(); causStep();
    if (SPL.pts) { SPL.pts.matrix.copy(poolGroup.matrixWorld); SPL.pts.matrixWorldNeedsUpdate = true; } // las partículas viven en el espacio del vaso
  }
  if (A3) A3.dibuja(dt);
  renderer.setRenderTarget(null); renderer.clear();
  if (SPL.pts) SPL.pts.visible = !PFX.hide;
  t0 = performance.now(); renderer.render(scene, camera); pfAdd('render', t0);
  pfAdd('frame', fT0);
  gpuEnd(gOn);
  Shell.fps(f => `${{ mar: 'Mar abierto', piscina: 'Piscina', rocas: 'Rocas' }[S.scene]} · ${A3 ? A3.texto() : canSim ? SIM.N + '×' + SIM.N + ' celdas' : 'sin simulación'} · ${f} fps` + (DYN.k < 0.99 ? ` · resolución ${Math.round(DYN.k * 100)} %` : '') + (QS.has('gpu') && GT.n ? ` · GPU ${GT.ms.toFixed(1).replace('.', ',')} ms` : ''));
}
if (A3) A3.monta({ THREE, renderer, scene, camera, gl, S, SIM, ROCK, POOL, T, WM, U, waterU, rockU, COMMON, SIMV, simScene, simCam, quad, rockH, gerstnerCPU, poolGroup, WATER_V, get destino() { return rtA; } });
Shell.start(async d => {
  if (REAL) {
    const sin = () => { A3 = null; REAL.apaga(); const p = document.createElement('p'); p.className = 'note keep'; p.id = 'sinfluido'; $('panel').prepend(p);
      p.textContent = 'Este navegador no puede calcular el fluido 3D (hace falta WebGPU: Chrome o Edge actualizados), así que el agua es la de la versión Malla.'; };
    if (!await REAL.listo) sin(); else REAL.alPerderse = () => { sin(); applyQuality(); setScene(S.scene); };
  }
  for (const k of ['scene', 'mode', 'light']) if (typeof d[k] == 'string') S[k] = d[k];
  for (const k of ['wind', 'swell', 'foam', 'dir', 'quality']) if (typeof d[k] == 'number') { S[k] = d[k]; if ($(k)) { $(k).value = d[k]; $(k).dispatchEvent(new Event('input')); } }
  if (d.rain) toggleRain();
  // los parámetros de la URL mandan sobre el estado guardado
  const P = Versiones.leer();
  if ((P.sound ?? d.sound) === false) toggleSound();
  for (const k of ['scene', 'light', 'mode']) if (P[k]) S[k] = P[k];
  if (P.rain != null) { if (P.rain != S.rain) toggleRain(); } else autoRain(); // por defecto la tormenta llueve
  if (P.q != null) S.quality = P.q;
  for (const k of ['wind', 'swell', 'foam', 'dir']) if (P[k] != null) { S[k] = P[k]; $(k).value = P[k]; $(k).dispatchEvent(new Event('input')); }
  if (QS.get('ui') == '0') { $('panel').style.display = 'none'; $('hint').style.display = 'none'; $('show').style.setProperty('display', 'none', 'important'); $('versiones').style.display = 'none'; }
  $('quality').value = S.quality;
  Shell.layout(() => fit());
  setLight(S.light, true); setLightBtn(S.light); applyLight(0);
  setWaves();
  applyQuality();
  setScene(S.scene); setMode(S.mode);
  if (P.cam) { cam.th = P.cam[0]; cam.ph = P.cam[1]; cam.d = P.cam[2]; }
  Versiones.montar(REAL ? 'realista' : 'malla', ajustes);
  $('load').remove();
  requestAnimationFrame(t => { last = t; frame(t); });
});
}

