// Cubitos que saltan: gotas, rocío y espuma de los choques, con la misma física que las partículas de ../oleaje/ (que aquí son cubos opacos:
// en vez de volverse transparentes, encogen). La piscina no los usa: allí el agua entera ya son cubitos sueltos.
const SPL = { max: 0, hi: 0, i: 0, pts: null, pos: null, vel: null, misc: null, ttl: null, floor: null, acc: 0, land: [] };
const splMat = new THREE.ShaderMaterial({ uniforms: colU, vertexShader: COMMON + `
uniform vec3 uCam; uniform float uRain; attribute vec3 aPos, aMisc; varying vec3 vCol; varying vec2 vUv;
void main(){
  vUv = uv; vCol = vec3(0.0); gl_Position = vec4(2.0, 2.0, 2.0, 1.0); if (aMisc.x <= 0.0) return;
  float s = aMisc.y * smoothstep(0.0, 0.3, aMisc.x) * smoothstep(0.0, 0.05, 1.0 - aMisc.x + 0.01);
  vec3 P = aPos + position*s, L = normalize(uSun), v = P - uCam, h = normalize(vec3(v.x, 0.015, v.z));
  vec3 sk = mix(uHorizon, uZenith, normal.y*0.5 + 0.5), white = foamTone(max(dot(normal, L), 0.0), sk);
  vCol = mix(vec3(0.15, 0.62, 0.8)*(sk*1.2 + uSunCol*(0.15 + 0.5*max(dot(normal, L), 0.0))*(1.0 - uCloudy*0.7)), white, aMisc.z);
  vCol *= 1.0 + uFlash*0.7;
  vCol = mix(vCol, skyHor(h), 1.0 - exp(-length(v)*(0.0028 + 0.006*uRain + uStorm*0.003)));
  gl_Position = projectionMatrix * viewMatrix * vec4(P, 1.0);
}`, fragmentShader: COMMON + EDGE + `varying vec3 vCol; varying vec2 vUv; void main(){ gl_FragColor = vec4(toScreen(vCol * edges(vUv)), 1.0); }` });
splMat.extensions = { derivatives: true };
function splInit() {
  const n = canSea ? QUAL[S.quality].spl : 0;
  if (SPL.pts) { scene.remove(SPL.pts); SPL.pts.geometry.dispose(); SPL.pts = null; }
  SPL.max = n; SPL.i = 0; SPL.hi = 0; SPL.land.length = 0; if (!n) return;
  SPL.pos = new Float32Array(n * 3); SPL.vel = new Float32Array(n * 3); SPL.misc = new Float32Array(n * 3); // misc: vida (1 → 0), lado (m), blancura
  SPL.ttl = new Float32Array(n); SPL.floor = new Float32Array(n);
  const box = new THREE.BoxGeometry(1, 1, 1), g = new THREE.InstancedBufferGeometry(); g.setIndex(box.index); ['position', 'normal', 'uv'].forEach(k => g.setAttribute(k, box.attributes[k]));
  [['aPos', SPL.pos], ['aMisc', SPL.misc]].forEach(([k, a]) => g.setAttribute(k, new THREE.InstancedBufferAttribute(a, 3).setUsage(THREE.DynamicDrawUsage)));
  g.instanceCount = 0;
  SPL.pts = new THREE.Mesh(g, splMat); SPL.pts.frustumCulled = false; scene.add(SPL.pts);
}
function splClear() {
  if (!SPL.max) return;
  SPL.misc.fill(0); SPL.i = 0; SPL.hi = 0; SPL.land.length = 0; SC.ok = false; RS.scene = ''; arDiscard(); SPL.pts.geometry.instanceCount = 0;
}
// n cubitos desde p; v: velocidad media; spread: dispersión; kind: 0 gota, 1 rocío, 2 niebla; floor: altura a la que vuelve al agua en el mar
function splEmit(n, p, v, spread, kind, floor, sz) {
  if (!SPL.max) return;
  const c = ROCK.L / COL.n;
  for (let k = 0; k < n; k++) {
    const i = SPL.i, j = i * 3; SPL.i = (SPL.i + 1) % SPL.max; if (i >= SPL.hi) SPL.hi = i + 1;
    SPL.pos[j] = p.x + (Math.random() - 0.5) * (spread * 0.3 + c * 0.6); SPL.pos[j + 1] = p.y; SPL.pos[j + 2] = p.z + (Math.random() - 0.5) * (spread * 0.3 + c * 0.6);
    SPL.vel[j] = v.x + (Math.random() - 0.5) * 2 * spread; SPL.vel[j + 1] = v.y * (0.5 + Math.random() * 0.7); SPL.vel[j + 2] = v.z + (Math.random() - 0.5) * 2 * spread;
    SPL.ttl[i] = kind ? 1.2 + Math.random() * 1.5 : 2.5; SPL.floor[i] = floor;
    SPL.misc[j] = 1; SPL.misc[j + 1] = c * (0.22 + 0.4 * Math.random()) * Math.min(1.3, Math.max(0.7, sz || 1)); SPL.misc[j + 2] = kind ? 1 : Math.random() < 0.5 ? 0.35 : 0.8;
  }
}
// ----- copia en CPU de la simulación (cada 0,1 s): dónde está el agua bajo cada gota y dónde chocan las olas -----
// Tabla de half-float a float (la conversión directa es lenta con cientos de miles de celdas)
const HF = new Float32Array(65536); for (let i = 0; i < 65536; i++) HF[i] = hf16(i);
const SC = { N: 0, eta: null, vx: null, vv: null, pe: null, buf: null, T: 0.1, ok: false };
// Lectura asíncrona (WebGL2): readPixels a un PBO y una valla (fenceSync); el resultado se recoge en un fotograma posterior, así la CPU
// no espera a la GPU.
// SC.T es el tiempo entre dos copias consecutivas (medido en el momento de pedirlas, no de recogerlas).
const AR = { pbo: null, bytes: 0, fence: null, N: 0, scene: '', clock: 0, issued: -1, last: -1 };
function arDiscard() { if (AR.fence) { gl.deleteSync(AR.fence); AR.fence = null; } AR.last = -1; AR.issued = -1; }
function simCopy(dt) {
  if (!rtA) return false;
  const N = SIM.N, n = N * N;
  if (SC.N != N) { SC.N = N; SC.buf = new Uint16Array(n * 4); SC.eta = new Float32Array(n); SC.pe = new Float32Array(n); SC.vx = new Float32Array(n); SC.vv = new Float32Array(n); SC.ok = false; arDiscard(); }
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
  if (!got) return false;
  const b = SC.buf, e = SC.eta, vx = SC.vx, vv = SC.vv;
  if (SC.ok) SC.pe.set(e);
  for (let k = 0, q = 0; k < n; k++, q += 4) { e[k] = HF[b[q]]; vx[k] = HF[b[q + 1]]; vv[k] = HF[b[q + 2]]; }
  if (!SC.ok) SC.pe.set(e);
  SC.ok = true; return true;
}
// celda <-> mundo: u = x/Lx + 0,5, v = z/Lz + 0,5
function scIdx(x, z) {
  const N = SC.N, u = x / SIM.Lx + 0.5, v = z / SIM.Lz + 0.5;
  return u < 0 || u >= 1 || v < 0 || v >= 1 ? -1 : Math.floor(v * N) * N + Math.floor(u * N);
}
function scPos(i, j, o) { const N = SC.N; o.x = ((i + 0.5) / N - 0.5) * SIM.Lx; o.z = ((j + 0.5) / N - 0.5) * SIM.Lz; return o; }
// una gota que cae al agua devuelve masa y espuma. Como mucho 4 aterrizajes por fotograma: los cercanos se funden en uno
function landDrop(x, z) {
  const N = SC.N, u = x / SIM.Lx + 0.5, v = z / SIM.Lz + 0.5, q = SPL.land; if (u < 0.02 || u > 0.98 || v < 0.02 || v > 0.98) return;
  for (const d of q) if (Math.abs(d[0] - u) < 3 / N && Math.abs(d[1] - v) < 3 / N) { d[3] = Math.min(d[3] + 0.012, 0.05); d[4] = Math.min(d[4] + 0.5, 1.2); return; }
  if (q.length < 4) q.push([u, v, 1.3 / N, 0.012, 0.5]);
}
function splStep(dt) {
  if (!SPL.max) return;
  const mar = S.scene == 'mar', wd = waterU.uWindDir.value, ws = 2 + 6 * waterU.uWind.value, P = SPL.pos, V = SPL.vel, M = SPL.misc, sim = SC.ok && SC.N == SIM.N;
  let hi = 0;
  for (let i = 0; i < SPL.hi; i++) {
    const j = i * 3; if (M[j] <= 0) continue;
    if (M[j + 2] == 1) { // rocío y niebla: los frena el aire y los empuja el viento
      V[j] += (wd.x * ws - V[j]) * dt * 1.5; V[j + 2] += (wd.y * ws - V[j + 2]) * dt * 1.5; V[j + 1] += (-1.2 - V[j + 1]) * dt * 1.6;
    } else V[j + 1] -= 9.81 * dt;
    P[j] += V[j] * dt; P[j + 1] += V[j + 1] * dt; P[j + 2] += V[j + 2] * dt;
    M[j] = Math.max(0, M[j] - dt / SPL.ttl[i]); if (!M[j]) continue;
    hi = i + 1; if (V[j + 1] >= 0) continue;
    // altura de la superficie bajo la gota
    let surf = SPL.floor[i], water = !mar;
    if (!mar) {
      const k = sim ? scIdx(P[j], P[j + 2]) : -1;
      if (k < 0) surf = -0.3; else { surf = SC.eta[k]; const b = rockH(P[j], P[j + 2]); if (b > surf - 0.02) { surf = b; water = false; } }
    }
    if (P[j + 1] >= surf) continue;
    M[j] = 0; if (M[j + 2] < 1 && water) landDrop(P[j], P[j + 2]);
  }
  SPL.hi = hi;
  // aterrizajes: se devuelven a la malla (la masa y la espuma salen en el siguiente paso de la simulación)
  for (const d of SPL.land) drops.push(d);
  SPL.land.length = 0;
  const g = SPL.pts.geometry; g.instanceCount = hi;
  if (hi) ['aPos', 'aMisc'].forEach(k => { const a = g.attributes[k]; a.updateRange.offset = 0; a.updateRange.count = hi * 3; a.needsUpdate = true; });
  // mar: con mucho viento, las crestas más altas sueltan rocío
  if (mar) {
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
// ----- detector de choques (mar y rocas) -----
// Cada 0,1 s, sobre la copia en CPU de la simulación:
//  (a) celdas de contacto con una pared: el agua que llega con velocidad hacia la pared,
//      medida aguas arriba (a 0, 2 y 4 celdas), o que sube de nivel pegada a ella, golpea y salta;
//  (b) picos libres, donde chocan los frentes entre sí: el nivel sube deprisa (dη/dt) y el flujo converge (-div v) a la vez.
// Cada choque suelta un chorro (gotas pequeñas en cono estrecho con velocidades verticales variadas), gotas grandes balísticas
// con dispersión ancha y niebla blanca. Umbrales de oleaje: imp = max(vn*vk, subida*rk) debe pasar de 'wall'; los picos libres
// necesitan subida > rise (m/s) y convergencia > conv (1/s) a la vez.
const CFG = { rocas: { vk: 1, rk: 1.2, wall: 1.0, rise: 2.5, conv: 2.0 }, mar: { vk: 1, rk: 1, wall: 1, rise: 3.0, conv: 1.0 } };
const RS = { N: 0, scene: '', cs: null };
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
  }
  RS.cs = new Float32Array(c); RS.N = N; RS.scene = S.scene;
}
// imp: intensidad del choque (m/s); (ni, nj): normal hacia la pared en índices de textura (0 si es un pico libre)
function emitImpact(i, j, e, imp, ni, nj, wall, Tm) {
  let n = (imp - 0.5) * imp * 3.0 * Tm; n = Math.floor(n) + (Math.random() < n % 1 ? 1 : 0); n = Math.min(n, 4); if (!n) return 0;
  scPos(i, j, _sp);
  const nx = ni, nz = nj, off = wall ? 1.5 * SIM.Lx / SC.N : 0; // la salida se aleja de la pared
  let y = e + 0.12, fl = -1e9, x = _sp.x - nx * off, z = _sp.z - nz * off;
  if (S.scene == 'mar') { const d = gerstnerCPU(x, z); y += d.y; x += d.x; z += d.z; fl = y - 0.6; }
  _pm.set(x, y, z);
  const up = Math.min(3.0 + 2.2 * imp, 11), aw = imp;
  let nb = n * 0.5; nb = Math.floor(nb) + (Math.random() < nb % 1 ? 1 : 0);
  _vm.set(-nx * aw * 0.08, up, -nz * aw * 0.08); splEmit(n * 3, _pm, _vm, 0.22, 0, fl, 0.8);        // chorro: cono estrecho
  _vm.set(-nx * aw * 0.15, up * 0.75, -nz * aw * 0.15); splEmit(nb, _pm, _vm, 1.0, 0, fl, 1.5);        // gotas grandes balísticas
  _vm.set(-nx * aw * 0.1, up * 0.95, -nz * aw * 0.1); splEmit(n * 3, _pm, _vm, 0.2, 2, fl, 1);       // niebla blanca
  sndImpact(imp, _pm);
  return n * 3 + nb + n * 3;
}
function impactScan(dt) {
  if (!SPL.max || !simCopy(dt)) return;
  const N = SC.N, Tm = SC.T, sc = S.scene, rocks = sc == 'rocas';
  if (RS.N != N || RS.scene != sc) impactInit();
  const eta = SC.eta, vx = SC.vx, vv = SC.vv, pe = SC.pe, th = CFG[sc], cs = RS.cs;
  const dxm = SIM.Lx / N, dzm = SIM.Lz / N, cl = k => Math.min(N - 1, Math.max(0, k));
  let budget = Math.max(24, SPL.max * 0.015); // presupuesto de partículas por escaneo: contactos con pared y, aparte, picos libres
  if (!SC.ok) return;
  // (a) contactos con la pared; se empieza por una celda al azar para que el presupuesto no favorezca siempre las mismas
  const nc = cs.length / 5, k0 = Math.floor(Math.random() * nc);
  for (let m = 0; m < nc && budget > 0; m++) {
    const k = ((k0 + m) % nc) * 5, i = cs[k], j = cs[k + 1], ni = cs[k + 2], nj = cs[k + 3], idx = j * N + i;
    const e = eta[idx], rise = Math.max(0, e - pe[idx]) / Tm;
    if (e - cs[k + 4] < 0.12) continue;
    let vn = 0;
    for (const s of [0, 2, 4]) { const q = cl(Math.round(j - nj * s)) * N + cl(Math.round(i - ni * s)); vn = Math.max(vn, vx[q] * ni + vv[q] * nj); }
    const imp = Math.max(vn * th.vk, rise * th.rk); if (imp < th.wall) continue;
    const used = emitImpact(i, j, e, imp, ni, nj, true, Tm); budget -= used;
  }
  budget = Math.max(budget, 0) + SPL.max * 0.01;
  // (b) picos libres: muestreo cada 2 celdas con desfase aleatorio
  const o1 = Math.floor(Math.random() * 2), o2 = Math.floor(Math.random() * 2), cand = [];
  for (let j = 3 + o2; j < N - 3; j += 2) {
    if (rocks && (j + 0.5) / N > 0.76) break;
    for (let i = 3 + o1; i < N - 3; i += 2) {
      const k = j * N + i, rise = (eta[k] - pe[k]) / Tm; if (rise < th.rise * 0.5) continue;
      const conv = -((vx[k + 1] - vx[k - 1]) / (2 * dxm) + (vv[k + N] - vv[k - N]) / (2 * dzm));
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
  }
}
// tocar el agua: saltan cubitos
function splTouch(p, strong) {
  sndTouch(p, strong);
  if (!SPL.max) return;
  splEmit(strong ? 26 : 5, p, new V3(0, strong ? 3.2 : 2.2, 0), strong ? 0.9 : 0.6, 0, p.y - 0.05);
}

// ----------------------- lluvia -----------------------
// Un volumen de barritas alrededor de la cámara: cada una cae sola en el sombreador de vértices y se recoloca con fract()
const RAIN = { mesh: null, box: new V3(36, 20, 36) };
const rainU = { uTime: U.uTime, uCamP: { value: new V3() }, uBox: { value: RAIN.box }, uFall: { value: new V3(2.5, -14, 1) }, uAmt: { value: 0 }, uFloor: { value: 0 },
  uPoolC: { value: new THREE.Vector4() }, uHor: U.uHorizon, uSunCol: U.uSunCol, uZen: U.uZenith, uStorm: U.uStorm, uFlash: U.uFlash };
const rainMat = new THREE.ShaderMaterial({ uniforms: rainU, transparent: true, depthWrite: false, side: THREE.DoubleSide,
  vertexShader: `uniform float uTime, uAmt, uFloor; uniform vec3 uCamP, uBox, uFall; uniform vec4 uPoolC; attribute vec3 aS; varying float vA;
float h1(float n){ n = fract(n * 0.1031); n *= n + 33.33; n *= n + n; return fract(n); }
void main(){
  float id = aS.x * 91.7 + aS.z * 37.3; vec3 fall = uFall * (0.8 + 0.4 * h1(id));
  vec3 rel = uBox * (fract(aS - uCamP / uBox + fall * uTime / uBox) - 0.5), w = uCamP + rel; float d = length(rel);
  // desaparece al tocar el agua (en la piscina, sólo dentro del vaso) o el suelo
  bool inPool = uPoolC.z > 0.0 && abs(w.x - uPoolC.x) < uPoolC.z && abs(w.z - uPoolC.y) < uPoolC.w;
  vA = (1.0 - smoothstep(10.0, 19.0, d)) * smoothstep(1.5, 4.0, d) * step(inPool ? 0.0 : uFloor, w.y) * (0.45 + 0.55 * h1(id + 9.0)) * uAmt;
  vec3 f = normalize(fall), side = normalize(cross(f, rel)); w += side * position.x * 0.035 - f * position.y * (0.3 + 0.3 * h1(id + 3.0));
  gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0);
}`,
  fragmentShader: `uniform vec3 uHor, uZen, uSunCol; uniform float uStorm, uFlash; varying float vA;
vec3 aces(vec3 x){ return clamp((x*(2.51*x+0.03))/(x*(2.43*x+0.59)+0.14), 0.0, 1.0); }
void main(){ if (vA < 0.003) discard;
  vec3 c = mix(uHor, uZen, 0.3) * 1.25 + uSunCol * 0.04;
  c = mix(c, vec3(0.5, 0.56, 0.64), uStorm*0.8) + vec3(0.5, 0.6, 0.8) * uFlash;
  gl_FragColor = vec4(pow(aces(c*0.72), vec3(1.0/2.2)), vA * 0.75); }` });
function rainInit() {
  if (RAIN.mesh) { scene.remove(RAIN.mesh); RAIN.mesh.geometry.dispose(); }
  const n = QUAL[S.quality].rain, a = new Float32Array(n * 3).map(() => Math.random()), g = new THREE.InstancedBufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([-0.5, 0, 0, 0.5, 0, 0, 0.5, 1, 0, -0.5, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
  g.setAttribute('aS', new THREE.InstancedBufferAttribute(a, 3)); g.instanceCount = n;
  RAIN.mesh = new THREE.Mesh(g, rainMat); RAIN.mesh.frustumCulled = false; RAIN.mesh.renderOrder = 25; RAIN.mesh.visible = false; scene.add(RAIN.mesh);
}
function rainStep() {
  const a = waterU.uRain.value; RAIN.mesh.visible = a > 0.01; if (!RAIN.mesh.visible) return;
  rainU.uAmt.value = a; rainU.uCamP.value.copy(camera.position);
  const wd = waterU.uWindDir.value, w = 1.5 + 5 * waterU.uWind.value; rainU.uFall.value.set(wd.x * w, -14, wd.y * w);
  if (S.scene != 'piscina') { rainU.uFloor.value = -0.2; rainU.uPoolC.value.set(0, 0, 0, 0); }
  else { rainU.uFloor.value = POOL.ground; rainU.uPoolC.value.set(T.p.x * POOL.K, T.p.z * POOL.K, POOL.W / 2 * POOL.K, POOL.D / 2 * POOL.K); }
}
