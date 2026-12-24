// Mar y rocas en columnas de cubitos. Un cuadrado de n×n columnas alrededor de la escena y, por fuera, niveles del mismo número de
// columnas con el cubo el doble de grande cada vez: el tamaño en pantalla apenas cambia y con 6 niveles se llega al horizonte.
// 1) colMat calcula en una textura, un texel por columna, la altura, la espuma y la pendiente de las olas de olas.js.
// 2) Una malla de losas de columnas lee esa textura y las levanta: la tapa y las dos caras que miran a la cámara (6 triángulos).
const LV = 6, TILE = 16; // niveles, y columnas por lado de cada losa
const COL = { n: 0, w: null, t: null, sunKey: '' };
const colU = Object.assign(waterU, { uO: { value: Array.from({ length: LV }, () => new THREE.Vector4()) }, uN: { value: 96 }, tW: { value: null }, tT: { value: null }, uStep: { value: 0.2 } });
const TER = `
uniform sampler2D tTer;
// cota del terreno; fuera del dominio se repite el borde y hacia el mar abierto se hunde, como en oleaje
float ter(vec2 p){ return mix(texture2D(tTer, p / 40.0 + 0.5).x, -2.4, smoothstep(20.0, 32.0, p.x)); }
`;
const CELL = `
uniform vec4 uO[${LV}]; uniform float uN;
// columna que toca a este texel: nivel y centro
void cellAt(out int lv, out vec2 p){ lv = int(gl_FragCoord.x / uN); vec4 o = uO[lv]; p = o.xy + (floor(gl_FragCoord.xy - vec2(float(lv)*uN, 0.0)) + 0.5) * o.z; }
`;
const colMat = new THREE.ShaderMaterial({ uniforms: colU, vertexShader: SIMV, fragmentShader: COMMON + TER + CELL + `
uniform sampler2D tSim, tC0D, tC0N, tC1N, tFoam; uniform vec4 uW[6]; uniform vec2 uCL; uniform float uSimL, uRocks, uWind, uSwell, uFoam, uStep;
vec3 gerst(vec2 p){ vec3 o = vec3(0.0);
  for (int i=0;i<3;i++){ vec4 w = uW[i]; float k = 6.2831853/w.w, ph = k*dot(w.xy,p) - sqrt(9.81*k)*uTime + float(i)*1.7, Q = min(0.55/(k*w.z*6.0 + 1e-4), 1.0);
    o.xz += Q*w.z*w.xy*cos(ph); o.y += w.z*sin(ph); }
  return o; }
void main(){
  int lv; vec2 p; cellAt(lv, p);
  vec2 suv = p / uSimL + 0.5; vec4 s = vec4(0.0); vec2 sg = vec2(0.0); float dep = 9.0;
  float b = uRocks > 0.5 ? ter(p) : -9.0;
  if (suv.x > 0.0 && suv.x < 1.0 && suv.y > 0.0 && suv.y < 1.0) {
    float e = uRocks > 0.5 ? min(min(suv.x, 1.0-suv.x), suv.y) : min(min(suv.x, 1.0-suv.x), min(suv.y, 1.0-suv.y));
    float ef = smoothstep(0.0, 0.08, e) * (uRocks > 0.5 ? 1.0 - smoothstep(0.95, 1.0, suv.y) : 1.0);
    s = texture2D(tSim, suv); float h0 = s.x; s *= ef;
    vec2 d = vec2(0.6 / uSimL, 0.0);
    vec4 q = vec4(texture2D(tSim, suv + d.xy).x, texture2D(tSim, suv - d.xy).x, texture2D(tSim, suv + d.yx).x, texture2D(tSim, suv - d.yx).x);
    if (uRocks > 0.5) { dep = h0 - b; q = mix(q, vec4(h0), step(vec4(h0), vec4(ter(p + vec2(0.6, 0.0)), ter(p - vec2(0.6, 0.0)), ter(p + vec2(0.0, 0.6)), ter(p - vec2(0.0, 0.6))))); }
    sg = vec2(q.x - q.y, q.z - q.w) / 1.2 * ef;
  }
  // las olas mueven el agua también de lado: se busca el punto en calma (g) que acaba justo en esta columna
  float calm = clamp(dep * 1.5, 0.0, 1.0); vec2 g = p; vec3 d = vec3(0.0);
  for (int i=0;i<3;i++){ d = (gerst(g) + texture2D(tC0D, g / uCL.x).xyz) * calm; g = p - d.xz; }
  // pendiente y pliegue de las crestas (los borreguillos nacen donde la ola se pliega), como en oleaje
  vec2 dh = vec2(0.0); float fold = 0.0;
  for (int i=0;i<3;i++){ vec4 w = uW[i]; float k = 6.2831853/w.w, ph = k*dot(w.xy,g) - sqrt(9.81*k)*uTime + float(i)*1.7, Q = min(0.55/(k*w.z*6.0 + 1e-4), 1.0);
    dh += w.xy*k*w.z*cos(ph); fold += Q*k*w.z*sin(ph); }
  vec4 c0 = texture2D(tC0N, g / uCL.x), c1 = texture2D(tC1N, g / uCL.y);
  fold += 2.0 - c0.z - c1.z;
  float wv = clamp((uWind - 0.35)*0.9 + (uSwell - 0.8)*0.25, 0.0, 1.0);
  float wc = smoothstep(0.45 - 0.12*uStorm, 0.8 - 0.1*uStorm, fold) * smoothstep(0.0, 0.15, wv) * (0.8 + 0.3*uStorm) + texture2D(tFoam, g / uCL.x).r * (1.0 + 0.4*uStorm);
  if (uRocks > 0.5) wc *= smoothstep(0.6, 2.2, dep);
  float f = clamp(wc + s.w*1.2, 0.0, 1.6) * uFoam;
  // la altura va a escalones de un cubo, con el salto suavizado para que las columnas no den tirones
  float t = (d.y + s.x) / uStep, h = (floor(t) + smoothstep(0.3, 0.7, fract(t))) * uStep;
  gl_FragColor = vec4(h, f, (dh + c0.xy + c1.xy)*calm + sg);
}` });
// terreno por columna: (cota a cubos enteros, cota de la sombra que echa el resto de la roca, cota exacta). Sólo cambia con el sol.
const terColMat = new THREE.ShaderMaterial({ uniforms: colU, vertexShader: SIMV, fragmentShader: COMMON + TER + CELL + `
void main(){
  int lv; vec2 p; cellAt(lv, p); float c = uO[lv].z, h = ter(p);
  vec3 L = normalize(uSun); vec2 d = L.xz / max(length(L.xz), 1e-3); float tn = L.y / max(length(L.xz), 1e-3), sh = -9.0;
  for (int i=0;i<28;i++){ float t = max(c, 0.42) + float(i)*float(i)*0.03 + float(i)*0.2; sh = max(sh, ter(p + d*t) - tn*t); }
  gl_FragColor = vec4(floor(h / c + 0.5) * c, sh, h, 1.0);
}` });
// ---------- columnas ----------
const COL_V = COMMON + `
uniform vec4 uO[${LV}]; uniform float uN, uRocks, uSwell, uRain, uWind; uniform vec3 uCam, uTur, uDeep; uniform sampler2D tW, tT;
attribute vec3 aTile; attribute vec2 aLoc; varying vec2 vUv;
vec2 aCell; int gLv; vec4 gO; vec2 gC;
vec4 colW(vec2 ij){ return texelFetch(tW, ivec2(clamp(ij, 0.0, uN - 1.0)) + ivec2(gLv*int(uN), 0), 0); }
vec4 colT(vec2 ij){ return texelFetch(tT, ivec2(clamp(ij, 0.0, uN - 1.0)) + ivec2(gLv*int(uN), 0), 0); }
bool cullCell(){ // sitio de la columna; cierto si la tapa el nivel más fino
  aCell = aTile.xy*${TILE.toFixed(1)} + aLoc; gLv = int(aTile.z + 0.5); gO = uO[gLv]; gC = gO.xy + (aCell + 0.5)*gO.z;
  if (gLv == 0) return false;
  vec4 f = uO[gLv - 1]; return gC.x > f.x && gC.y > f.y && gC.x < f.x + f.z*uN && gC.y < f.y + f.z*uN;
}
float fogK(vec3 P){ vec3 v = P - uCam; return 1.0 - exp(-length(v) * (0.0028 + 0.006*uRain + uStorm*0.003*(0.5 + 2.0*rainShaft(normalize(vec3(v.x, 0.015, v.z)))))); }
vec3 fogC(vec3 P){ vec3 v = P - uCam; return skyHor(normalize(vec3(v.x, 0.015, v.z))); }
vec3 ambient(float ny){ vec3 sk = mix(uHorizon, uZenith, ny*0.5 + 0.5); return mix(vec3(dot(sk, vec3(0.2126, 0.7152, 0.0722))), sk, 0.5) * 1.25; }
// esquina de la cara: position = (a, b, cara); cara 0 tapa, 1 lado x, 2 lado z. Sólo se dibujan los lados que ve la cámara.
vec3 facePos(float top, float bot, out vec3 n, out vec2 nb){
  float c = gO.z; vec2 lo = gC - 0.5*c, sd = step(gC, uCam.xz), sg = sd*2.0 - 1.0;
  float y = mix(bot, top, position.y);
  if (position.z < 0.5) { n = vec3(0.0, 1.0, 0.0); nb = vec2(0.0); vUv = position.xy; return vec3(lo.x + position.x*c, top, lo.y + position.y*c); }
  vUv = vec2(position.x, (top - y)/c);
  if (position.z < 1.5) { n = vec3(sg.x, 0.0, 0.0); nb = vec2(sg.x, 0.0); return vec3(lo.x + sd.x*c, y, lo.y + position.x*c); }
  n = vec3(0.0, 0.0, sg.y); nb = vec2(0.0, sg.y); return vec3(lo.x + position.x*c, y, lo.y + sd.y*c);
}
vec2 faceNb(){ vec2 sg = step(gC, uCam.xz)*2.0 - 1.0; return position.z < 0.5 ? vec2(0.0) : position.z < 1.5 ? vec2(sg.x, 0.0) : vec2(0.0, sg.y); }
`;
// ranura entre cubitos y canto iluminado; se apagan cuando el cubo ya no cabe en unos pocos píxeles
const EDGE = `
float edges(vec2 uv){
  vec2 f = fract(uv), w = fwidth(uv), e = min(f, 1.0 - f); float k = 1.0 - smoothstep(0.1, 0.4, max(w.x, w.y));
  vec2 g = smoothstep(vec2(0.0), 0.05 + w, e); float gap = g.x*g.y, rim = (1.0 - smoothstep(0.07, 0.16, min(e.x, e.y))) * gap;
  return mix(0.94, mix(0.42, 1.0, gap) + 0.16*rim, k);
}
`;
const waterColMat = new THREE.ShaderMaterial({ uniforms: colU, side: THREE.DoubleSide, vertexShader: COL_V + `
varying vec3 vCol;
vec3 ramp(float t){ // la paleta «Agua» de la piscina
  t = clamp(t, 0.0, 1.0)*3.0;
  return t < 1.0 ? mix(vec3(0.0024, 0.0545, 0.195), vec3(0.0103, 0.397, 0.672), t) : t < 2.0 ? mix(vec3(0.0103, 0.397, 0.672), vec3(0.212, 0.791, 0.913), t - 1.0) : mix(vec3(0.212, 0.791, 0.913), vec3(0.905, 0.991, 1.0), t - 2.0);
}
void main(){
  gl_Position = vec4(2.0, 2.0, 2.0, 1.0); vCol = vec3(0.0); vUv = vec2(0.0);
  if (cullCell()) return;
  vec4 w = colW(aCell), tr = vec4(-9.0); float dep = 9.0;
  if (uRocks > 0.5) { tr = colT(aCell); dep = w.x - tr.z; if (dep < 0.03 || w.x < tr.x + 0.02) return; } // seco: se ve la roca
  vec2 nb = faceNb(); float bot = w.x;
  if (position.z > 0.5) bot = min(w.x, colW(aCell + nb).x) - 0.6*gO.z;
  vec3 n; vec3 P = facePos(w.x, bot, n, nb);
  // sombra de contacto: las esquinas junto a columnas más altas se oscurecen
  float ao = 1.0;
  if (position.z < 0.5) { if (gLv < 3) { vec2 s = position.xy*2.0 - 1.0; vec3 hh = vec3(colW(aCell + vec2(s.x, 0.0)).x, colW(aCell + vec2(0.0, s.y)).x, colW(aCell + s).x) - w.x; ao = 1.0 - dot(clamp(hh / gO.z, 0.0, 1.0), vec3(0.3)); } }
  else ao = position.y > 0.5 ? 0.8 : 0.55;
  vec2 id = floor(gC / gO.z + 0.01); float rnd = hash2(id + float(gLv)*17.0);
  vec3 V = normalize(uCam - P), L = normalize(uSun);
  // cada cubito refleja según la pendiente de la ola en su sitio: por eso brillan uno a uno
  vec3 N = position.z < 0.5 ? normalize(vec3(-w.z*0.8, 1.0, -w.w*0.8)) : n;
  float sunI = clamp(length(uSunCol)/4.0, 0.2, 1.2), clr = 1.0 - uCloudy*0.7;
  float lit = uRocks > 0.5 ? smoothstep(-0.25, 0.25, P.y - tr.y) : 1.0;
  float hN = clamp(w.x / (0.35 + 1.4*uSwell)*0.5 + 0.5, 0.0, 1.0), sh = uRocks*(1.0 - smoothstep(0.6, 3.4, dep));
  vec3 alb = ramp(0.04 + 0.52*hN*hN*(1.0 - 0.6*sh) + 0.44*sh + (rnd - 0.5)*0.09 + 0.06*length(w.zw));
  alb = mix(alb, mix(vec3(dot(alb, vec3(0.33))), uDeep*4.0 + uTur*0.3, 0.5), uStorm*0.55);
  vec3 col = alb * (ambient(n.y)*ao + uSunCol*(0.12 + 0.5*max(dot(N, L), 0.0))*lit*clr*mix(ao, 1.0, 0.5));
  // crestas al trasluz
  float trans = pow(clamp(dot(V, -normalize(L + N*0.5)), 0.0, 1.0), 4.0);
  col += uTur * (trans*1.4 + 0.1) * smoothstep(0.5, 0.95, hN) * sunI * lit;
  // reflejo del cielo y destello del sol
  vec3 R = reflect(-V, N); R.y = abs(R.y); float F = 0.02 + 0.6*pow(1.0 - clamp(dot(N, V), 0.0, 1.0), 5.0);
  col = mix(col, skyHor(R)*0.95, F);
  float sd = max(dot(R, L), 0.0); col += uSunCol * clr * lit * (exp(-(1.0 - sd)/0.012)*0.9 + pow(sd, 40.0)*0.05) * (0.4 + 1.2*rnd);
  // espuma: cubitos blancos sueltos que se van juntando
  float fo = smoothstep(0.34, 0.6, min(w.y, 1.2)*0.88 + (rnd - 0.5)*0.95);
  col = mix(col, foamTone(max(dot(N, L), 0.0)*lit, skyHor(R)) * mix(0.6, 1.0, ao), fo*0.95);
  // gotas de lluvia: cubitos que se encienden un instante
  if (uRain > 0.01) { float q = uTime*6.0 + rnd*7.0; col += mix(uHorizon, vec3(1.0), 0.4) * step(1.0 - 0.05*uRain, hash2(id + floor(q)*3.7)) * (1.0 - fract(q)) * 0.4; }
  col *= 1.0 + uFlash*0.7;
  vCol = mix(col, fogC(P), clamp(fogK(P), 0.0, 1.0));
  gl_Position = projectionMatrix * viewMatrix * vec4(P, 1.0);
}`, fragmentShader: COMMON + EDGE + `varying vec3 vCol; varying vec2 vUv; void main(){ gl_FragColor = vec4(toScreen(vCol * edges(vUv)), 1.0); }` });
waterColMat.extensions = { derivatives: true };
const rockColMat = new THREE.ShaderMaterial({ uniforms: colU, side: THREE.DoubleSide, vertexShader: COL_V + `
varying vec3 vP, vN; varying float vAo, vWet, vSh; varying vec4 vI;
void main(){
  gl_Position = vec4(2.0, 2.0, 2.0, 1.0); vP = vN = vec3(0.0); vAo = vWet = vSh = 0.0; vI = vec4(0.0); vUv = vec2(0.0);
  if (cullCell()) return;
  vec4 t = colT(aCell), w = colW(aCell);
  if (w.x - t.z >= 0.03 && w.x >= t.x + 0.02) return;             // cubierta por el agua
  vec2 nb = faceNb(); float bot = t.x;
  if (position.z > 0.5) bot = min(t.x, colT(aCell + nb).x) - 0.5*gO.z;
  vec3 n; vP = facePos(t.x, bot, n, nb); vN = n; float c = gO.z;
  if (position.z < 0.5) { vec2 s = position.xy*2.0 - 1.0; vec3 hh = vec3(colT(aCell + vec2(s.x, 0.0)).x, colT(aCell + vec2(0.0, s.y)).x, colT(aCell + s).x) - t.x; vAo = 1.0 - dot(clamp(hh / c, 0.0, 1.0), vec3(0.27)); }
  else vAo = position.y > 0.5 ? 1.0 : 0.62;
  vWet = max(w.y, max(colW(aCell + vec2(1.0, 0.0)).y, colW(aCell - vec2(0.0, 1.0)).y));
  vI = vec4(floor(gC / c + 0.01), c, 1.2*noise(gC*0.2)); vSh = t.y;
  gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.0);
}`, fragmentShader: COMMON + EDGE + `
uniform vec3 uCam, uTur; uniform float uRain; varying vec3 vP, vN; varying float vAo, vWet, vSh; varying vec4 vI; varying vec2 vUv;
void main(){
  vec3 n = normalize(vN), p = vP; float c = vI.z, iy = floor((p.y - (n.y > 0.5 ? 0.5*c : 0.0)) / c), yc = (iy + 0.5)*c;
  float r = hash2(vI.xy + iy*vec2(7.3, 3.1));
  // estratos de oleaje: capas oscuras con vetas rojizas y ocres, un color por cubito
  float s = yc*1.9 + vI.w + (r - 0.5)*0.35, bi = floor(s), band = hash1(bi*1.37 + 0.5), band2 = hash1(bi*2.11 + 7.0);
  vec3 alb = mix(vec3(0.115, 0.095, 0.085), vec3(0.3, 0.25, 0.195), smoothstep(0.0, 0.6, band));
  alb = mix(alb, vec3(0.42, 0.18, 0.105), smoothstep(0.72, 0.95, band)*0.7);
  alb = mix(alb, vec3(0.55, 0.38, 0.2), smoothstep(0.85, 1.0, band2)*smoothstep(0.4, 0.8, band)*0.65);
  alb = mix(alb, vec3(0.17, 0.21, 0.1), step(2.5, yc + r*1.5) * step(0.5, n.y) * 0.65); // cima con líquenes
  alb *= 0.76 + 0.48*r;
  float wet = max(1.0 - smoothstep(0.1, 1.0, p.y), vWet*(1.0 - smoothstep(0.6, 3.2, p.y))*0.9); alb *= mix(1.0, 0.45, wet);
  vec3 L = normalize(uSun), sk = mix(uHorizon, uZenith, n.y*0.5 + 0.5), V = normalize(uCam - p);
  float lit = smoothstep(-0.2, 0.25, p.y - vSh);
  vec3 amb = mix(vec3(dot(sk, vec3(0.2126, 0.7152, 0.0722))), sk, 0.45)*1.35;
  amb += uTur*0.22*(1.0 - smoothstep(0.0, 1.6, p.y))*(1.0 - n.y*0.5);
  vec3 col = alb*(uSunCol*max(dot(n, L), 0.0)*lit*(1.0 - uCloudy*0.6) + amb*vAo);
  col += wet*skyHor(reflect(-V, n))*0.05;
  col *= edges(n.y > 0.5 ? vUv : vec2(vUv.x, p.y/c)) * (1.0 + uFlash*0.7);
  vec3 vd = p - uCam; float fog = max(smoothstep(60.0, 200.0, length(vd)), 1.0 - exp(-length(vd)*(0.0014 + 0.006*uRain)));
  gl_FragColor = vec4(toScreen(mix(col, skyHor(normalize(vec3(vd.x, 0.0, vd.z))), fog)), 1.0);
}` });
rockColMat.extensions = { derivatives: true };

// ---------- texturas, mallas y niveles ----------
const seaScene = new THREE.Group(), rockScene = new THREE.Group(); scene.add(seaScene, rockScene);
// Malla de una losa de TILE×TILE columnas; cada copia es una losa (i, j, nivel). Sólo se mandan a la gráfica las losas que ve la cámara.
function colMesh(group, tiles, mat) { // tiles: [[i, j, nivel], ...]
  const g = new THREE.InstancedBufferGeometry(), p = [], loc = [], ix = [];
  for (let y = 0; y < TILE; y++) for (let x = 0; x < TILE; x++) for (let f = 0; f < 3; f++) {
    const o = p.length / 3; p.push(0, 0, f, 1, 0, f, 1, 1, f, 0, 1, f); for (let k = 0; k < 4; k++) loc.push(x, y); ix.push(o, o + 1, o + 2, o, o + 2, o + 3); }
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('aLoc', new THREE.Float32BufferAttribute(loc, 2)); g.setIndex(ix);
  g.setAttribute('aTile', new THREE.InstancedBufferAttribute(new Float32Array(tiles.length * 3), 3).setUsage(THREE.DynamicDrawUsage));
  const m = new THREE.Mesh(g, mat); m.frustumCulled = false; m.userData.tiles = tiles; group.add(m);
}
const _fr = new THREE.Frustum(), _pm4 = new THREE.Matrix4(), _box = new THREE.Box3();
function colCull(group) {
  _fr.setFromProjectionMatrix(_pm4.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
  const O = colU.uO.value, n = COL.n;
  for (const m of group.children) {
    const a = m.geometry.attributes.aTile; let k = 0;
    for (const t of m.userData.tiles) { // de cerca a lejos (los niveles van en orden)
      const o = O[t[2]], w = TILE * o.z, x = o.x + t[0] * w, z = o.y + t[1] * w;
      if (t[2]) { const f = O[t[2] - 1], e = n * f.z; if (x >= f.x && z >= f.y && x + w <= f.x + e && z + w <= f.y + e) continue; } // tapada por el nivel más fino
      _box.min.set(x, -9, z); _box.max.set(x + w, 11, z + w); if (!_fr.intersectsBox(_box)) continue;
      a.array.set(t, k); k += 3;
    }
    a.needsUpdate = true; m.geometry.instanceCount = k / 3; m.visible = k > 0;
  }
}
function colInit() {
  const n = QUAL[S.quality].n; if (COL.n == n) return;
  COL.n = n; [COL.w, COL.t].forEach(r => r && r.dispose());
  [COL.w, COL.t] = [0, 0].map(() => new THREE.WebGLRenderTarget(n * LV, n, { type: THREE.HalfFloatType, format: THREE.RGBAFormat, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: false, stencilBuffer: false }));
  colU.uN.value = n; colU.tW.value = COL.w.texture; colU.tT.value = COL.t.texture; colU.uStep.value = ROCK.L / n;
  [seaScene, rockScene].forEach(g => { g.children.forEach(m => m.geometry.dispose()); g.clear(); }); COL.sunKey = '';
}
// sitio de cada nivel. En las rocas, centrados en la cala (el nivel fino la cubre justa); en el mar, delante de la cámara.
// Siempre en múltiplos del cubo del nivel siguiente: así un nivel tapa cubos enteros del otro y las columnas no se mueven del sitio.
function colPlace() {
  const n = COL.n, c0 = ROCK.L / n, cp = camera.position, fx = cam.look.x - cp.x, fz = cam.look.z - cp.z, fl = Math.hypot(fx, fz) || 1;
  colU.uO.value.forEach((o, k) => {
    const c = c0 * 2 ** k, a = S.scene == 'mar' ? 0.42 * n * c / fl : 0, g = 2 * c, at = (p, f) => S.scene == 'mar' ? Math.round((p + f * a - n * c / 2) / g) * g : -n * c / 2;
    o.set(at(cp.x, fx), at(cp.z, fz), c, 0);
  });
}
function terCPU(x, z) { const h = rockH(x, z), t = Math.min(1, Math.max(0, (x - 20) / 12)); return h + (-2.4 - h) * t * t * (3 - 2 * t); }
function colBuild() { // losas de la escena actual
  const n = COL.n, all = [], wet = [], dry = [], roc = S.scene == 'rocas', group = roc ? rockScene : seaScene;
  if (group.children.length) return;
  colPlace(); let count = 0;
  for (let k = 0; k < LV; k++) for (let j = 0; j < n / TILE; j++) for (let i = 0; i < n / TILE; i++) {
    if (!roc) { all.push([i, j, k]); continue; }
    const o = colU.uO.value[k]; let lo = 99, hi = -99; // cotas del terreno en la losa: sin agua si es todo roca alta, sin roca si es todo hondo
    for (let y = 0; y < TILE; y++) for (let x = 0; x < TILE; x++) { const h = terCPU(o.x + (i * TILE + x + 0.5) * o.z, o.y + (j * TILE + y + 0.5) * o.z); lo = Math.min(lo, h); hi = Math.max(hi, h); }
    if (lo < 2.4) wet.push([i, j, k]);
    if (hi > -2) dry.push([i, j, k]);
  }
  if (roc) { colMesh(group, dry, rockColMat); colMesh(group, wet, waterColMat); } else colMesh(group, all, waterColMat);
}
function colStep() {
  colPlace(); waterU.uRocks.value = S.scene == 'rocas' ? 1 : 0; waterU.uSimL.value = SIM.Lx; waterU.tSim.value = rtA.texture;
  if (S.scene == 'rocas') { const s = U.uSun.value, key = s.x.toFixed(4) + s.y.toFixed(4) + s.z.toFixed(4);
    if (key != COL.sunKey) { COL.sunKey = key; quad.material = terColMat; renderer.setRenderTarget(COL.t); renderer.render(simScene, simCam); } }
  colCull(S.scene == 'rocas' ? rockScene : seaScene);
  quad.material = colMat; renderer.setRenderTarget(COL.w); renderer.render(simScene, simCam); renderer.setRenderTarget(null);
}
function seaScenes(name) { // prepara el mar o las rocas
  const Q = QUAL[S.quality]; colInit();
  if (name == 'rocas') { terBake(); SIM.Lx = SIM.Lz = ROCK.L; SIM.H = ROCK.hd; SIM.N = Q.rN; SIM.sub = Q.rsub; ROCK.t = 0; ROCK.surge = 0; }
  else { SIM.Lx = SIM.Lz = 70; SIM.H = 4; SIM.N = Q.sim; SIM.sub = 2; }
  colBuild(); drops.length = 0; simInit(); splClear();
}
