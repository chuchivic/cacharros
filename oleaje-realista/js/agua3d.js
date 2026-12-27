// Puente entre el fluido 3D (fluido.js, WebGPU) y Oleaje (../../oleaje/oleaje.js, three.js).
// Oleaje lo encuentra como window.AGUA3D y, en vez de sus aguas someras, le pide aquí el agua:
//  · la superficie del fluido se escribe en la misma textura (altura, velocidad, espuma) que usaba la simulación de Malla, así que el agua,
//    la roca mojada, las cáusticas, los choques y el sonido son los de siempre;
//  · lo que se despega de la superficie (rompientes, salpicaduras, lo que se derrama) se dibuja gota a gota.
// Mar abierto: el fluido es una lámina de 2 m que cabalga sobre el oleaje de fondo. Una ola de aguas profundas es perpendicular en cada punto a la
// gravedad que siente el agua, así que en las coordenadas de la ola el agua en calma es plana: se simula plana y al dibujar se le suma la ola.
window.AGUA3D = (() => {
  const CELDA = { mar: [0.4, 0.3125, 0.25], rocas: [0.4, 0.3125, 0.25], piscina: [0.4 / 3, 0.1, 0.08] }, LADO = [28, 32.5, 32], FONDO_MAR = 2;
  const MICRO = [6, 10, 14];                  // gotas dibujadas por partícula despegada
  const DT = Fluido.DT;
  // Trenes de olas de la cala (los de Malla son otros, WM): longitud de onda (m), abanico (−1…1 = de un extremo al otro alrededor de la dirección
  // principal), amplitud (m), fase. Van por parejas de longitud y rumbo parecidos, que se refuerzan y se anulan: grupos de crestas cortas en vez de
  // filas rectas. Los dos penúltimos cruzan de lado.
  // Medida en la cala, la altura de ola es casi la que daban los cuatro trenes de Malla (1,32 m frente a 1,36).
  const TRENES = [[11, 0, 0.19, 0.3], [12.3, 0.25, 0.16, 2.1], [9.8, -0.35, 0.16, 4.0], [14.5, -0.6, 0.145, 5.2], [16.5, 0.1, 0.115, 1.2], [8.6, 0.55, 0.145, 3.3], [7.6, -0.9, 0.12, 0.9], [10.4, 1, 0.2, 2.7], [9.2, 0.85, 0.14, 5.9], [6.2, -0.1, 0.075, 4.6]];
  // Rumbos en grados respecto a −z (negativo = hacia −x): el acantilado está en −x y −z, así que el mar sólo puede venir de +x y +z
  const RUMBO = { min: -60, max: 5 }, TREN = { min: -95, max: 25 }, ABANICO = 75, BAJIO = [-9, 2];
  let M, sim = null, dom = null, esc = '', acumulado = 0, tVe = 0, cola = [], trenes = [], frentes = [], proxFrente = 1, impulsos = [], aire = 0, retorno = [0, 0], fallo = '';
  let texs = [], pasa, copia, rts = [], cur = 0, gotas = null, primera = true;

  // ---------------- dominios (en celdas) ----------------
  function dominio(name, q) {
    const h = CELDA[name][q], c = { celda: h, borde: 1e6, suelo: -1e6, esc: name == 'rocas' ? 0 : name == 'piscina' ? 1 : 2 };
    if (name == 'piscina') {
      c.gx = Math.round(2 * M.POOL.hx / h) + 2; c.gz = Math.round(2 * M.POOL.hz / h) + 2;
      c.nivel = 1 + M.SIM.H / h; c.borde = c.nivel + M.POOL.free / h; c.gy = Math.ceil(c.borde + 0.7 / h) + 2; c.suelo = c.nivel + M.POOL.ground / h; c.gEsp = 1.7; c.tEsp = 2.5;
    } else if (name == 'rocas') {
      c.gx = c.gz = Math.round(M.ROCK.L / h) + 2; c.nivel = 1.2 + 2.75 / h; c.gy = Math.ceil(c.nivel + 4.6 / h) + 2;
      c.entrada = [c.gz - 1 - 8 / h, c.gz - 1 - 2.5 / h, 40, M.ROCK.hd / h]; c.bajio = BAJIO.map(z => z / h + c.gz / 2); c.topeOla = 1.35 / h; c.esponja = [3.5 / h, 5]; c.gEsp = 0.85; c.tEsp = 7;
    } else {
      c.gx = c.gz = Math.round(LADO[q] / h) + 2; c.nivel = 1 + FONDO_MAR / h; c.gy = Math.ceil(c.nivel + 3.4 / h) + 2; c.esponja = [3.5 / h, 5]; c.gEsp = 1.3; c.tEsp = 6;
    }
    const { gx, gy, gz } = c, W = gx + 1, H = gy + 1;
    c.terr = new Float32Array(W * (gz + 1)).fill(1);
    if (name == 'rocas') for (let k = 0; k <= gz; k++) for (let i = 0; i <= gx; i++) { // media de 9 muestras: el terreno es más fino que la celda
      let s = 0; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) s += M.rockH((i - gx / 2 + a * 0.33) * h, (k - gz / 2 + b * 0.33) * h);
      c.terr[i + W * k] = Math.max(1, c.nivel + s / 9 / h);
    }
    const tH = (x, z) => { const i = Math.floor(x), k = Math.floor(z), f = x - i, g = z - k, t = c.terr, b = i + W * k; return (t[b] * (1 - f) + t[b + 1] * f) * (1 - g) + (t[b + W] * (1 - f) + t[b + W + 1] * f) * g; };
    c.sol = new Uint32Array(W * H * (gz + 1)).fill(1);
    const P = []; let id = 0;
    for (let k = 0; k < gz; k++) for (let i = 0; i < gx; i++) {
      const orilla = i == 0 || k == 0 || i == gx - 1 || k == gz - 1, t = orilla ? 0 : tH(i + 0.5, k + 0.5);
      for (let j = 0; j < gy; j++) {
        const s = j == 0 || (orilla ? !(name == 'piscina' && j >= c.borde) : j + 0.5 < t);
        c.sol[i + W * (j + H * k)] = +s; if (s || orilla || j >= c.nivel) continue;
        for (let m = 0; m < 8; m++) {        // 8 partículas por celda, repartidas por octantes
          const x = i + ((m & 1) + Math.random()) / 2, y = j + ((m >> 1 & 1) + Math.random()) / 2, z = k + ((m >> 2) + Math.random()) / 2;
          if (y < c.nivel && y > tH(x, z) + 0.05) P.push(Math.min(gx - 1.05, Math.max(1.05, x)), Math.max(1.05, y), Math.min(gz - 1.05, Math.max(1.05, z)), id++ % 4096);
        }
      }
    }
    c.part = new Float32Array(P.length * 5); for (let i = 0, k = 0; i < P.length; i += 4, k += 20) { c.part[k] = P[i]; c.part[k + 1] = P[i + 1]; c.part[k + 2] = P[i + 2]; c.part[k + 7] = P[i + 3]; }
    return c;
  }

  // ---------------- superficie: del campo por columnas (GPU de WebGPU) a la textura de Oleaje ----------------
  const FS_CAMPO = `
varying vec2 vUv; uniform sampler2D tA, tB, tPrev, tTer; uniform float uMix, uNivel, uCel, uFlip, uRocas, uDt, uDec, uOff; uniform vec2 uG, uLado;
// valores de una columna en el instante que se dibuja (mezcla de las dos lecturas que lo rodean); x = altura en m, −1000 si está seca
vec4 col(vec2 c){ vec2 t = (c + 0.5) / uG; vec4 a = texture2D(tA, t), b = texture2D(tB, t);
  vec4 r = a.x < -500.0 ? (uMix > 0.5 ? b : a) : b.x < -500.0 ? (uMix > 0.5 ? b : a) : mix(a, b, uMix);
  if (r.x > -500.0) r.x = (r.x - uNivel) * uCel - uOff; return r; }
vec4 bs(float f){ float g = 1.0 - f; return vec4(g*g*g, 3.0*f*f*f - 6.0*f*f + 4.0, 3.0*g*g*g - 6.0*g*g + 4.0, f*f*f) / 6.0; }
void main(){
  vec2 uv = vUv; if (uFlip > 0.5) uv.y = 1.0 - uv.y;
  vec2 q = 1.0 + uv * (uG - 2.0) - 0.5, i0 = floor(q), f = q - i0; vec4 wx = bs(f.x), wy = bs(f.y);
  // B-spline cúbica sólo con las columnas mojadas: suaviza el escalonado de la rejilla sin mezclar agua con roca
  vec4 s = vec4(0.0); float w = 0.0, seco = 0.0;
  for (int j = 0; j < 4; j++) for (int i = 0; i < 4; i++) {
    vec4 e = col(clamp(i0 + vec2(float(i), float(j)) - 1.0, vec2(1.0), uG - 2.0)); if (e.x > -500.0) { float k = wx[i] * wy[j]; s += e * k; w += k; } }
  float ter = uRocas > 0.5 ? texture2D(tTer, vUv).x : -9.0;
  vec4 r = vec4(min(0.0, ter - 0.3), 0.0, 0.0, 0.0);
  if (uRocas > 0.5 && w <= 0.02) { // dentro de la roca: la altura del agua más cercana. Con un 0 fijo, al retirarse la ola la malla subía de golpe y asomaba por la pared
    float h = 0.0, n = 0.0; for (int j = -2; j <= 2; j++) for (int i = -2; i <= 2; i++) { vec4 e = col(clamp(i0 + 2.0 * vec2(float(i), float(j)), vec2(1.0), uG - 2.0)); if (e.x > -500.0) { h += e.x; n += 1.0; } }
    r.x = min(ter - 0.3, n > 0.0 ? h / n : -1.0);
  }
  if (w > 0.02) {
    r = s / w;
    // orilla: hacia una columna seca más baja que el agua, la lámina se adelgaza hasta el suelo. La roca que asoma no cuenta: el agua llega hasta ella
    if (uRocas > 0.5 && w < 0.98) {
      for (int j = 0; j < 4; j++) for (int i = 0; i < 4; i++) {
        vec2 c = clamp(i0 + vec2(float(i), float(j)) - 1.0, vec2(1.0), uG - 2.0); if (col(c).x > -500.0) continue;
        if (texture2D(tTer, (c + 0.5 - uG * 0.5) * uCel / uLado + 0.5).x < r.x) seco += wx[i] * wy[j]; }
      r.x -= (1.0 - smoothstep(0.15, 0.5, w / (w + seco))) * clamp(r.x - ter + 0.05, 0.0, 0.4);
    }
  }
  if (uFlip > 0.5) r.z = -r.z;
  // la espuma se queda flotando: la de antes, llevada por el agua, se apaga despacio
  float an = texture2D(tPrev, vUv - r.yz * uCel * uDt / uLado).w * uDec;
  gl_FragColor = vec4(r.x, r.yz * uCel, max(an, r.w));
}`;
  function preparaPasada() {
    const T3 = M.THREE;
    pasa = new T3.ShaderMaterial({ uniforms: { tA: { value: null }, tB: { value: null }, tPrev: { value: null }, tTer: M.waterU.tTer, uMix: { value: 0 }, uNivel: { value: 0 }, uCel: { value: 1 }, uFlip: { value: 0 }, uRocas: { value: 0 },
      uDt: { value: 0 }, uDec: { value: 1 }, uOff: { value: 0 }, uG: { value: new T3.Vector2() }, uLado: { value: new T3.Vector2() } }, vertexShader: M.SIMV, fragmentShader: FS_CAMPO });
    copia = new T3.ShaderMaterial({ uniforms: { t: { value: null } }, vertexShader: M.SIMV, fragmentShader: 'varying vec2 vUv; uniform sampler2D t; void main(){ gl_FragColor = texture2D(t, vUv); }' });
  }
  function pinta(mat, dst) { M.quad.material = mat; M.renderer.setRenderTarget(dst); M.renderer.render(M.simScene, M.simCam); }

  // ---------------- gotas ----------------
  const GOTA_V = () => `
attribute vec4 aP, aV; attribute vec3 aQ; uniform vec3 uOrg; uniform float uCel, uAdel, uHalfH, uMar; uniform mat4 uMod;
uniform sampler2D tC0D, tTer, tSim; uniform float uTime, uCascOn; uniform vec2 uCL, uSimL; uniform vec4 uW[6];
varying vec2 vQ; varying float vF, vA, vK, vH, vN; varying vec3 vView, vWorld;
` + M.WATER_V.slice(M.WATER_V.indexOf('#ifdef FLUIDO3D'), M.WATER_V.indexOf('void main')) + `
vec3 h3(float n){ vec3 p = fract(vec3(n * 0.1031, n * 0.1030, n * 0.0973)); p += dot(p, p.yzx + 33.33); return fract((p.xxy + p.yzz) * p.zyx); }
void main(){
  float id = floor(aV.w), esp = fract(aV.w) / 0.98; vec3 vel = aV.xyz * uCel, p = (aP.xyz - uOrg) * uCel + vel * uAdel;
  vec3 r = h3(id * 7.0 + aQ.z * 131.0 + 1.0), r2 = h3(id * 3.0 + aQ.z * 57.0 + 9.0);
  float suelta = 1.0 - smoothstep(0.1, 0.6, aP.w);                 // 1 = gota aislada, 0 = dentro de una masa de agua
  bool niebla = aQ.z < 0.5;                                        // la primera es el velo de rocío que rellena entre gotas
  if (!niebla) p += (r - 0.5) * uCel * mix(1.1, 2.2, suelta) + vel * (r2.y - 0.5) * 0.03;
  if (uMar > -0.5) {                                              // la misma ola que lleva debajo la superficie
    float hs; vec3 d = gerstner(p.xz, hs); if (uMar < 0.5) d *= lejos(p.xz); if (uCascOn > 0.5) d += texture2D(tC0D, p.xz / uCL.x).xyz;
    if (uMar < 0.5) { vec2 su = p.xz / uSimL + 0.5; float y = texture2D(tSim, su).x; d *= clamp((y - texture2D(tTer, su).x) * 1.5, 0.0, 1.0); d.y += (trenes(p.xz).y - y) * (1.0 - dentro(su)); }
    p += d;
  }
  float tam = niebla ? uCel * mix(1.15, 0.8, suelta) : uCel * mix(0.025, 0.08, r2.x * r2.x * r2.x);
  vec4 w = uMod * vec4(p, 1.0); vWorld = w.xyz; vec4 pv = viewMatrix * w; vView = pv.xyz; vF = esp; vK = niebla ? 1.0 : 0.0; vH = 0.0; vN = id;
  if (pv.z > -0.3) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
  float px = tam * projectionMatrix[1][1] / -pv.z * uHalfH;        // radio en píxeles
  vA = min(1.0, px * px); tam *= max(1.0, 1.0 / px);               // lo que no llega a un píxel se apaga en vez de parpadear
  if (uMar > -0.5 && uMar < 0.5) vA *= smoothstep(0.5, 1.0, dentro((aP.xz - uOrg.xz) * uCel / uSimL + 0.5));   // en el borde de la cala ya manda el mar de fuera, que no tiene gotas
  vA *= niebla ? smoothstep(1.0, 6.0, -pv.z) : smoothstep(0.8, 4.0, -pv.z);          // pegadas a la cámara se desvanecen: no se verían enfocadas
  if (vA < 0.02) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
  vec3 ve = mat3(viewMatrix) * (mat3(uMod) * vel) * 0.009; vec2 dir = length(ve.xy) > 1e-5 ? normalize(ve.xy) : vec2(1.0, 0.0);
  float len = niebla ? 0.0 : min(length(ve.xy), tam * 2.4); vH = len / tam;
  vQ = vec2(aQ.x * (1.0 + vH), aQ.y); vec2 o = dir * vQ.x * tam + vec2(-dir.y, dir.x) * aQ.y * tam;
  pv.xy += o; gl_Position = projectionMatrix * pv;
}`;
  const GOTA_F = () => M.COMMON + `
uniform float uRain; varying vec2 vQ; varying float vF, vA, vK, vH, vN; varying vec3 vView, vWorld;
void main(){
  vec2 o = vec2(sign(vQ.x) * max(abs(vQ.x) - vH, 0.0), vQ.y); float d2 = dot(o, o); if (d2 > 1.0) discard;
  vec3 nv = normalize(vec3(o, sqrt(1.0 - d2))), Vv = normalize(-vView), nw = nv * mat3(viewMatrix), Rw = reflect(-Vv, nv) * mat3(viewMatrix); Rw.y = abs(Rw.y);
  vec3 L = normalize(uSun), sk = skyHor(Rw), ft = foamTone(max(dot(nw, L)*0.6 + 0.4, 0.0), sk), c; float a;
  if (vK > 0.5) { // velo de espuma: una mota deshilachada, distinta en cada partícula
    vec2 s = vec2(vN*0.37, vN*0.11); float g = noise(vQ*3.2 + s)*0.6 + noise(vQ*8.0 + s.yx)*0.4;
    c = ft; a = smoothstep(0.32, 0.75, g + 0.25*(1.0 - d2)) * (1.0 - d2) * (0.12 + 0.5*vF); }
  else { float F = 0.03 + 0.97*pow(1.0 - clamp(dot(nv, Vv), 0.0, 1.0), 4.0), sp = pow(max(dot(Rw, L), 0.0), 90.0);
    c = mix(sk*(0.3 + 0.9*F), ft, 0.45 + 0.45*vF) + uSunCol*sp*1.2*(1.0 - uCloudy*0.7); a = clamp(0.5 + 0.35*vF + 0.5*min(sp, 1.0), 0.0, 0.95) * (1.0 - smoothstep(0.35, 1.0, d2)); }
  c *= 1.0 + uFlash*0.7;
  vec3 wd = vWorld - cameraPosition, hd = normalize(vec3(wd.x, 0.015, wd.z));                                    // la misma niebla que el agua
  float fog = 1.0 - exp(-length(vView)*(0.0028 + 0.006*uRain + uStorm*0.003*(0.5 + 2.0*rainShaft(hd))));
  gl_FragColor = vec4(toScreen(mix(c, skyHor(hd), clamp(fog, 0.0, 1.0))), a*vA);
}`;
  function preparaGotas(q) {
    const T3 = M.THREE, U = M.waterU, K = MICRO[q] + 1;
    if (gotas) { M.scene.remove(gotas); gotas.geometry.dispose(); gotas.material.dispose(); }
    const g = new T3.InstancedBufferGeometry(), v = [], ix = [];
    for (let k = 0; k < K; k++) { [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(e => v.push(e[0], e[1], k)); const b = k * 4; ix.push(b, b + 1, b + 2, b, b + 2, b + 3); }
    g.setAttribute('aQ', new T3.BufferAttribute(new Float32Array(v), 3)); g.setAttribute('position', new T3.BufferAttribute(new Float32Array(v), 3)); g.setIndex(ix);
    const buf = new T3.InstancedInterleavedBuffer(new Float32Array(Fluido.TOPE * 8), 8, 1); buf.setUsage(T3.DynamicDrawUsage);
    g.setAttribute('aP', new T3.InterleavedBufferAttribute(buf, 4, 0)); g.setAttribute('aV', new T3.InterleavedBufferAttribute(buf, 4, 4)); g.instanceCount = 0;
    const mat = new T3.ShaderMaterial({ uniforms: Object.assign({}, M.U, { uOrg: { value: new T3.Vector3() }, uCel: { value: 1 }, uAdel: { value: 0 }, uHalfH: { value: 400 }, uMar: { value: 0 }, uMod: { value: new T3.Matrix4() },
      tC0D: U.tC0D, tTer: U.tTer, tSim: U.tSim, uCascOn: U.uCascOn, uCL: U.uCL, uSimL: U.uSimL, uW: U.uW, uTr: U.uTr, uRain: U.uRain }), defines: { FLUIDO3D: 1 }, vertexShader: GOTA_V(), fragmentShader: GOTA_F(), transparent: true, depthWrite: false });
    gotas = new T3.Mesh(g, mat); gotas.frustumCulled = false; gotas.renderOrder = 19; gotas.buf = buf; M.scene.add(gotas);
  }

  // ---------------- rompientes de mar abierto ----------------
  // Busca una cresta alta cerca del centro y lanza en ella un frente: durante unos segundos, la capa de arriba corre más que la ola, vuelca y rueda ladera abajo
  function nuevoFrente(grande) {
    const L = M.SIM.Lx, w = M.waterU.uW.value[0], w2 = M.waterU.uW.value[2], tor = M.S.light == 'tormenta';
    let dx = w.x + 0.8 * w2.x, dz = w.y + 0.8 * w2.y; const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l;
    if (grande) { frentes.push({ x: -dx * L * 0.36, z: -dz * L * 0.36, dx, dz, lar: L * 0.36, an: 1.5, v: 7.2, k: 26, gr: 1.5, up: 2.6, t: 0, T: 3.4, grande: true }); return; }
    let mejor = null;
    for (let i = 0; i < 70; i++) { // en la mitad de donde viene el viento, para que tenga sitio para correr
      const a = (Math.random() - 0.75) * L * 0.62, b = (Math.random() - 0.5) * L * 0.7, x = dx * a - dz * b, z = dz * a + dx * b;
      if (Math.abs(x) > L * 0.36 || Math.abs(z) > L * 0.36) continue;
      const y = M.gerstnerCPU(x, z).y; if (!mejor || y > mejor.y) mejor = { x, z, y };
    }
    if (!mejor || mejor.y < 0.25) return;
    const f = Math.min(1.35, 0.55 + 0.35 * M.S.wind + 0.18 * M.S.swell + (tor ? 0.2 : 0)) * (0.8 + Math.random() * 0.35);
    frentes.push({ x: mejor.x, z: mejor.z, dx, dz, lar: (2.2 + Math.random() * 3.2) * f, an: 0.55 + 0.35 * f, v: 5.6 * f, k: 22, gr: 0.6 + 0.5 * f, up: 1.5 * f, t: 0, T: 1.5 + Math.random() * 1.3 });
  }
  function pasoFrentes(dt) {
    const S = M.S, L = M.SIM.Lx, fuerza = Math.max(0, S.wind * (S.light == 'tormenta' ? 1.4 : 1) - 0.25) + 0.35 * Math.max(0, S.swell - 0.7);
    proxFrente -= dt * Math.min(2.2, fuerza * 1.5);
    if (proxFrente <= 0) { if (frentes.length < 3) nuevoFrente(false); proxFrente = 0.7 + Math.random() * 1.2; }
    frentes = frentes.filter(f => f.t < f.T && Math.max(Math.abs(f.x), Math.abs(f.z)) < L * 0.44);
    return frentes.map(f => {
      f.t += dt; f.x += f.dx * f.v * 0.8 * dt; f.z += f.dz * f.v * 0.8 * dt;
      const e = Math.min(1, f.t / 0.35) * Math.min(1, (f.T - f.t) / 0.6), h = dom.celda;
      return [f.x / h + dom.gx / 2, f.z / h + dom.gz / 2, f.dx, f.dz, f.lar / h, f.an / h, f.v / h, f.k * Math.max(0, e), f.gr / h, f.up / h * Math.max(0, 1 - f.t / f.T * 1.4), 0, 0];
    });
  }
  // Rumbo de las olas en la cala según el mando de dirección (los dos en grados; 270 = hacia −z). Dentro de lo que deja el acantilado, el mismo;
  // si apunta desde tierra, el extremo más cercano, y si viene justo de detrás del acantilado, el centro de la boca (así nunca da un salto)
  function dirRocas(dir) {
    const c = (RUMBO.min + RUMBO.max) / 2, m = (RUMBO.max - RUMBO.min) / 2, d = ((dir - 270 - c) % 360 + 540) % 360 - 180, a = Math.abs(d);
    return 270 + c + Math.sign(d) * (a < m ? a : a < 110 ? m : m * (180 - a) / 70);
  }
  // las olas que entran en la cala, con la frecuencia que les toca a esa profundidad. El mar que la rodea dibuja estos mismos trenes (uTr)
  function olasRocas() {
    const S = M.S, h = dom.celda, H = M.ROCK.hd, a0 = dirRocas(S.dir) - 270, sube = M.ROCK.surge > 0 ? Math.sin(Math.PI * (1 - M.ROCK.surge / 14)) : 0;
    // «Ola gigante»: una serie que crece y se va, sobre todo en el rumbo principal
    let amp = S.swell * (S.light == 'tormenta' ? 1.4 : 1) * (1 + 1.1 * sube); const arranque = Math.min(1, sim.tiempo / 3);
    amp *= Math.min(1, 1.35 / Math.max(0.01, amp * 0.9)) * arranque;
    const t = sim.tiempo, ret = [0, 0];
    trenes = TRENES.map(([lam, ab, A, ph]) => {
      const a = (a0 + ab * Math.min(ABANICO, ab < 0 ? a0 - TREN.min : TREN.max - a0)) * Math.PI / 180, k = 2 * Math.PI / lam, om = Math.sqrt(9.81 * k * Math.tanh(k * H));
      const x = { kx: k * Math.sin(a), kz: -k * Math.cos(a), k, om, ph, A: A * amp * (1 + sube * (Math.abs(ab) < 0.5 ? 0.2 : -0.25)) };
      // una ola arrastra agua hacia donde va (a²ω/2·coth kH por metro de frente): en la entrada se le resta esa corriente, o la cala se llenaría por un lado.
      // El 0,65 está medido: con 1 el agua se amontona en la esquina abierta (+0,17 m) y con 0,5 falta (−0,09 m)
      const q = 0.65 * x.A * x.A * om / (2 * H * Math.tanh(k * H) * k * h); ret[0] -= q * x.kx; ret[1] -= q * x.kz;
      return x;
    });
    return { retorno: [...ret, ...retorno], olas: trenes.map(w => [w.kx * h, w.kz * h, w.A / h, (w.ph - w.om * t - (w.kx * dom.gx + w.kz * dom.gz) * h / 2) % (2 * Math.PI), w.om / Math.sinh(w.k * H), w.k * h, w.kx / w.k, w.kz / w.k]) };
  }
  // los mismos trenes en el instante que se dibuja, para el mar de fuera
  function trenesFuera(t) { M.waterU.uTr.value.forEach((v, i) => { const w = trenes[i]; if (w) v.set(w.kx, w.kz, w.A, (w.ph - w.om * t) % (2 * Math.PI)); else v.set(0, 0, 0, 0); }); }

  // ---------------- lecturas de la GPU ----------------
  function llega(campo, lista, m, t) {
    const T3 = M.THREE, n = dom.gx * dom.gz;
    let e = cola.length >= 4 ? cola.shift() : null;
    if (!e) { const a = new Float32Array(n * 4); e = { a, tex: new T3.DataTexture(a, dom.gx, dom.gz, T3.RGBAFormat, T3.FloatType), lista: new Float32Array(Fluido.TOPE * 8) }; texs.push(e.tex); }
    e.a.set(campo); e.tex.needsUpdate = true; e.lista.set(lista); e.m = m; e.t = t; aire = m;
    // la piscina y el mar no ganan ni pierden agua: el nivel medio tiene que ser 0
    if (dom.esc > 0) { let s = 0, c = 0; for (let i = 0; i < n; i++) if (campo[i * 4] > -500) { s += campo[i * 4]; c++; } e.off = c ? (s / c - dom.nivel) * dom.celda : 0; } else {
      e.off = 0;
      // lo que no compensa la corriente calculada en olasRocas se corrige midiendo: en cada lado de la entrada, una corriente hacia fuera proporcional a lo que falta de nivel
      const z0 = Math.floor(dom.entrada[0]), g = dom.gx; // el dominio es cuadrado
      for (let l = 0; l < 2; l++) {
        let s = 0, c = 0; for (let a = z0; a < g - 2; a += 2) for (let b = Math.floor(l ? 2 : dom.bajio[0]); b < z0; b += 2) { const y = campo[(l ? b + g * a : a + g * b) * 4]; if (y > -500) { s += y - dom.nivel; c++; } }
        if (c) retorno[l] = Math.max(-6, Math.min(6, retorno[l] + (-(s / c) * 2.2 - retorno[l]) * 0.01));
      }
    }
    cola.push(e);
  }

  const A = {
    listo: null, get fallo() { return fallo; }, get sim() { return sim; }, get dom() { return dom; }, get aire() { return aire; }, get cola() { return cola; }, get gotas() { return gotas; }, get retorno() { return retorno; }, Fluido, frentes: () => frentes,
    ladoMar: q => LADO[q], dirRocas, get trenes() { return trenes; },
    // altura del fluido (m) sobre el nivel de reposo en un punto de la escena, según la última lectura
    altura(x, z) {
      const e = cola[cola.length - 1]; if (!e) return 0; const i = Math.floor(x / dom.celda + dom.gx / 2), k = Math.floor(z / dom.celda + dom.gz / 2);
      if (i < 1 || k < 1 || i >= dom.gx - 1 || k >= dom.gz - 1) return 0; const y = e.a[(i + dom.gx * k) * 4]; return y > -500 ? (y - dom.nivel) * dom.celda : 0;
    },
    monta(m) { M = m; preparaPasada(); },
    // (re)hace el fluido para la escena; lo llama setScene, también al cambiar de calidad
    escena(name) {
      if (sim) sim.destruye(); texs.forEach(t => t.dispose()); texs = []; cola = []; frentes = []; impulsos = []; proxFrente = 0.6; acumulado = 0; tVe = 0; aire = 0; retorno = [0, 0]; trenes = []; primera = true; trenesFuera(0);
      esc = name; dom = dominio(name, M.S.quality); dom.pres = [6, 8, 9][M.S.quality]; sim = Fluido.crear(dom); dom.part = null;
      rts.forEach(r => r.dispose()); const T3 = M.THREE, N = M.SIM.N;
      rts = [0, 1].map(() => new T3.WebGLRenderTarget(N, N, { type: T3.HalfFloatType, format: T3.RGBAFormat, minFilter: T3.LinearFilter, magFilter: T3.LinearFilter, depthBuffer: false, stencilBuffer: false }));
      preparaGotas(M.S.quality); const u = gotas.material.uniforms, pu = pasa.uniforms;
      u.uOrg.value.set(dom.gx / 2, dom.nivel, dom.gz / 2); u.uCel.value = dom.celda; u.uMar.value = name == 'mar' ? 1 : name == 'rocas' ? 0 : -1;
      pu.uNivel.value = dom.nivel; pu.uCel.value = dom.celda; pu.uFlip.value = +(name == 'piscina'); pu.uRocas.value = +(name == 'rocas'); pu.uG.value.set(dom.gx, dom.gz); pu.uLado.value.set(M.SIM.Lx, M.SIM.Lz);
    },
    // un fotograma: avanza el fluido y deja su superficie en la textura de Oleaje. gotas: [u, v, radio, metros, espuma] de addDrop
    paso(dt, toques) {
      if (!sim) return;
      const h = dom.celda, gi = dom.gx - 2, gk = dom.gz - 2;
      for (const [u, v, r, m] of toques) { // un hueco de m metros equivale a empujar el agua a la velocidad con que caería desde esa altura
        const x = 1 + u * gi, z = 1 + (esc == 'piscina' ? 1 - v : v) * gk, i = Math.floor(x) + dom.gx * Math.floor(z), e = cola[cola.length - 1], y = e && e.a[i * 4] > -500 ? e.a[i * 4] : dom.nivel;
        impulsos.push([x, y, z, Math.max(1.3, r * M.SIM.Lx / h), 0, Math.sign(m) * Math.min(5, 1.1 * Math.sqrt(2 * 9.81 * Math.abs(m))) / h, 0]);
      }
      acumulado = Math.abs(dt - DT) < 0.002 ? DT : acumulado + dt; let n = 0;
      if (sim.libre) while (acumulado >= DT - 1e-6 && n < 2) {
        const o = { impulsos: impulsos.splice(0, 8) };
        if (esc == 'piscina') { const g = M.T.gEff; o.g = [g.x / h, g.y / h, g.z / h]; }
        if (esc == 'rocas') Object.assign(o, olasRocas());
        if (esc == 'mar') o.frentes = pasoFrentes(DT);
        sim.paso(o); acumulado -= DT; n++;
      }
      acumulado = Math.min(acumulado, DT * 2);
      if (n) sim.lee(llega);
      // se dibuja un instante algo anterior al último leído, entre dos lecturas: así el movimiento es continuo aunque lleguen a destiempo
      const ult = cola[cola.length - 1]; if (!ult) return;
      const meta = ult.t - DT; tVe += dt; const err = meta - tVe; if (Math.abs(err) > 0.2) tVe = meta; else tVe += err * 0.12;
      let b = cola.findIndex(e => e.t >= tVe); if (b < 0) b = cola.length - 1; const eb = cola[b], ea = cola[Math.max(0, b - 1)];
      if (esc == 'rocas') trenesFuera(tVe);
      const pu = pasa.uniforms, k = eb.t > ea.t ? Math.min(1, Math.max(0, (tVe - ea.t) / (eb.t - ea.t))) : 1;
      pu.tA.value = ea.tex; pu.tB.value = eb.tex; pu.uMix.value = k; pu.uOff.value = ea.off + (eb.off - ea.off) * k; pu.uDt.value = dt; pu.uDec.value = Math.exp(-dt / (esc == 'piscina' ? 1.2 : 3)); pu.tPrev.value = primera ? null : rts[cur].texture;
      primera = false; cur ^= 1; pinta(pasa, rts[cur]); copia.uniforms.t.value = rts[cur].texture; pinta(copia, M.destino); M.renderer.setRenderTarget(null);
      const u = gotas.material.uniforms; if (gotas.de !== eb || gotas.t !== eb.t) { gotas.de = eb; gotas.t = eb.t; gotas.buf.array.set(eb.lista.subarray(0, eb.m * 8)); gotas.buf.updateRange.count = eb.m * 8; gotas.buf.needsUpdate = true; gotas.geometry.instanceCount = eb.m; }
      u.uAdel.value = Math.max(-0.05, Math.min(0.05, tVe - eb.t));
    },
    dibuja() {
      if (!gotas) return; const u = gotas.material.uniforms; u.uHalfH.value = M.renderer.domElement.height / 2; gotas.visible = gotas.geometry.instanceCount > 0;
      if (esc == 'piscina') u.uMod.value.copy(M.poolGroup.matrixWorld); else u.uMod.value.identity();
    },
    olaGigante() { frentes = frentes.filter(f => !f.grande).slice(-2); nuevoFrente(true); },
    texto: () => sim ? sim.n.toLocaleString('es-ES') + ' partículas' : 'cargando el fluido',
    // sin WebGPU (o si la GPU se pierde) Oleaje sigue con su agua de siempre
    apaga() { if (gotas) { M.scene.remove(gotas); gotas = null; } sim = null; },
  };
  A.listo = Fluido.init(m => { fallo = m || 'dispositivo perdido'; if (A.alPerderse) A.alPerderse(); }).then(() => true, e => { fallo = e.message; console.warn('Realista sin WebGPU: ' + e.message); return false; });
  return A;
})();
