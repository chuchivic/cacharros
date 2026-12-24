// La piscina: cubitos sueltos movidos por el fluido FLIP/PIC de fluido.js, en el procesador.
// Se dibuja K veces más grande para que mida lo mismo que la de ../oleaje/ (8 m de largo, agua en calma en y = 0) y la cámara valga para las dos.
const POOL = { W: 2.4, H: 1.1, D: 1.2, K: 8 / 2.4, plinth: 0.14, ground: 0 };
POOL.ground = -(POOL.plinth + 0.4 * POOL.H) * POOL.K;
// los materiales de three.js, con el mismo revelado que el cielo y las columnas (toScreen en olas.js)
THREE.ShaderChunk.tonemapping_pars_fragment = THREE.ShaderChunk.tonemapping_pars_fragment.replace('vec3 CustomToneMapping( vec3 color ) { return color; }',
  `vec3 CustomToneMapping( vec3 x ) { x *= 0.72; x = clamp((x*(2.51*x+0.03))/(x*(2.43*x+0.59)+0.14), 0.0, 1.0);
  return clamp(mix(vec3(dot(x, vec3(0.2126,0.7152,0.0722))), x, 1.18), 0.0, 1.0); }`);
renderer.toneMapping = THREE.CustomToneMapping;
renderer.shadowMap.enabled = true; renderer.shadowMap.autoUpdate = false;

const poolScene = new THREE.Group(), tank = new THREE.Group(); poolScene.scale.setScalar(POOL.K); poolScene.position.y = POOL.ground;
poolScene.visible = false; poolScene.add(tank); scene.add(poolScene);
const hemi = new THREE.HemisphereLight(0xffffff, 0xffffff, 1), sunL = new THREE.DirectionalLight(0xffffff, 1), rim = new THREE.PointLight(0x3fd0e6, 0.5, 9 * POOL.K);
sunL.castShadow = true; Object.assign(sunL.shadow.camera, { left: -11, right: 11, top: 11, bottom: -11, near: 1, far: 60 });
sunL.shadow.bias = -0.0004; sunL.shadow.normalBias = 0.05; rim.position.set(2.8, 1.6, -2.4); poolScene.add(hemi, sunL, sunL.target, rim);

function canvasTex(w, h, draw, rx, ry) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = 8; return t;
}
// terraza de cubos hasta el horizonte, donde se funde con el cielo
const deckMat = new THREE.MeshStandardMaterial({ roughness: 0.9, map: canvasTex(512, 512, (g, w) => {
  for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) {
    const x = i * 64, y = j * 64, l = 43 + ((i * 5 + j * 11 + i * j * 3) % 7) * 1.3;
    g.fillStyle = '#77726b'; g.fillRect(x, y, 64, 64); g.fillStyle = `hsl(36,11%,${l + 7}%)`; g.fillRect(x + 2, y + 2, 60, 60); g.fillStyle = `hsl(36,10%,${l}%)`; g.fillRect(x + 5, y + 5, 57, 57);
  } }, 24, 24) });
deckMat.onBeforeCompile = sh => {
  Object.assign(sh.uniforms, U);
  sh.fragmentShader = sh.fragmentShader.replace('void main() {', COMMON + 'void main() {').replace('#include <tonemapping_fragment>',
    `{ vec3 v = (vec4(-vViewPosition, 0.0) * viewMatrix).xyz; gl_FragColor.rgb = mix(gl_FragColor.rgb, skyHor(normalize(vec3(v.x, 0.0, v.z))), smoothstep(22.0, 75.0, length(v))); }
    #include <tonemapping_fragment>`);
};
const deck = new THREE.Mesh(new THREE.PlaneGeometry(72, 72), deckMat); deck.rotation.x = -Math.PI / 2; deck.receiveShadow = true; poolScene.add(deck);

let sim, cubes, tankParts = [];
function buildTank() {
  tankParts.forEach(o => { tank.remove(o); o.geometry.dispose(); if (o.material.map) o.material.map.dispose(); o.material.dispose(); }); tankParts = [];
  const h = sim.h, Wi = (sim.nx - 2) * h, Hi = (sim.ny - 2) * h, Di = (sim.nz - 2) * h, add = o => { tank.add(o); tankParts.push(o); return o; };
  const tiles = canvasTex(256, 256, (g, w, hh) => {
    g.fillStyle = '#d7f3f7'; g.fillRect(0, 0, w, hh);
    for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { g.fillStyle = `hsl(188,55%,${82 + ((i * 7 + j * 13) % 5) * 2.4}%)`; g.fillRect(i * 32 + 2, j * 32 + 2, 28, 28); }
  }, Wi * 2.2, Di * 2.2);
  const bottom = add(new THREE.Mesh(new THREE.PlaneGeometry(Wi, Di), new THREE.MeshStandardMaterial({ map: tiles, roughness: 0.45 })));
  bottom.rotation.x = -Math.PI / 2; bottom.position.y = -Hi / 2 + 0.001; bottom.receiveShadow = true;
  const glassG = new THREE.BoxGeometry(Wi, Hi, Di);
  add(new THREE.Mesh(glassG, new THREE.MeshPhysicalMaterial({ color: 0xbfeeff, transparent: true, opacity: 0.09, roughness: 0.05, depthWrite: false, side: THREE.DoubleSide }))).renderOrder = 12;
  add(new THREE.LineSegments(new THREE.EdgesGeometry(glassG), new THREE.LineBasicMaterial({ color: 0xcff6ff, transparent: true, opacity: 0.55 }))).renderOrder = 13;
  // bordillo de piedra y peana
  const t = 0.07, y = Hi / 2 + t / 2;
  [[0, Di / 2 + t / 2, Wi + 2 * t, t], [0, -Di / 2 - t / 2, Wi + 2 * t, t], [Wi / 2 + t / 2, 0, t, Di], [-Wi / 2 - t / 2, 0, t, Di]].forEach(([x, z, ww, dd]) => {
    const m = add(new THREE.Mesh(new THREE.BoxGeometry(ww, t, dd), new THREE.MeshStandardMaterial({ color: 0xe9e2d2, roughness: 0.75 }))); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; });
  const base = add(new THREE.Mesh(new THREE.BoxGeometry(Wi + 0.2, POOL.plinth, Di + 0.2), new THREE.MeshStandardMaterial({ color: 0x2b5563, roughness: 0.6 })));
  base.position.y = -Hi / 2 - POOL.plinth / 2; base.castShadow = base.receiveShadow = true;
  tank.userData.Hi = Hi;
}
function buildCubes() {
  if (cubes) { tank.remove(cubes); cubes.geometry.dispose(); cubes.material.dispose(); }
  const np = sim.np, s = 2 * sim.r;
  cubes = new THREE.InstancedMesh(new THREE.BoxGeometry(s, s, s), new THREE.MeshStandardMaterial({ roughness: 0.28, metalness: 0.05 }), np);
  cubes.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  cubes.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(np * 3), 3); cubes.instanceColor.setUsage(THREE.DynamicDrawUsage);
  const a = cubes.instanceMatrix.array; for (let i = 0; i < np; i++) a[16 * i + 15] = 1;
  cubes.castShadow = cubes.receiveShadow = true; cubes.frustumCulled = false; tank.add(cubes);
}
// ---------- colores ----------
const lin = hex => new THREE.Color(hex).convertSRGBToLinear();
const LUT = new Float32Array(256 * 3); for (let i = 0; i < 256; i++) new THREE.Color().setHSL(i / 256 * 0.82, 0.85, 0.55).convertSRGBToLinear().toArray(LUT, 3 * i);
const PAL = { agua: ['#08427a', '#1aa9d6', '#7fe6f5', '#f4feff'].map(lin), lava: ['#3d0603', '#c42a0c', '#ff7a1a', '#ffeaa0'].map(lin), tintaA: lin('#ff7a59'), tintaB: lin('#3fd0e6') };
const _c = [0, 0, 0];
function ramp(p, t) {
  t = t < 0 ? 0 : t > 0.999 ? 0.999 : t; const f = t * (p.length - 1), i = f | 0, k = f - i, a = p[i], b = p[i + 1];
  _c[0] = a.r + (b.r - a.r) * k; _c[1] = a.g + (b.g - a.g) * k; _c[2] = a.b + (b.b - a.b) * k;
}
let inner = null;
function updateCubes() {
  const { np, pos, vel, org, cx, cy, cz } = sim, m = cubes.instanceMatrix.array, col = cubes.instanceColor.array, k = S.size, Hi = tank.userData.Hi, y0 = sim.h, mode = S.color;
  // los cubitos con agua alrededor por todas partes no se ven: no se dibujan (más de la mitad cuando está en calma)
  const { nx, ny, nz, type, hInv } = sim, SZ = nx * ny; if (!inner || inner.length != type.length) inner = new Uint8Array(type.length); inner.fill(0);
  if (k >= 0.9) for (let z = 2; z < nz - 2; z++) for (let y = 1; y < ny - 2; y++) for (let x = 2; x < nx - 2; x++) {
    let ok = 1; for (let c = z - 1; ok && c <= z + 1; c++) for (let b = Math.max(1, y - 1); ok && b <= y + 1; b++) { const o = nx * b + SZ * c + x; ok = type[o - 1] == FLUID && type[o] == FLUID && type[o + 1] == FLUID; }
    if (ok) inner[x + nx * y + SZ * z] = 1;
  }
  const fk = 0.25 + 0.75 * S.foam; let sum = 0, n = 0; // la espuma de esta piscina son los cubitos rápidos, que blanquean
  for (let i = 0; i < np; i++) {
    const i3 = 3 * i; if (inner[(pos[i3] * hInv | 0) + nx * (pos[i3 + 1] * hInv | 0) + SZ * (pos[i3 + 2] * hInv | 0)]) continue;
    const o = 16 * n, j3 = 3 * n; n++; m[o] = m[o + 5] = m[o + 10] = k;
    m[o + 12] = pos[i3] - cx; m[o + 13] = pos[i3 + 1] - cy; m[o + 14] = pos[i3 + 2] - cz;
    const sp = Math.sqrt(vel[i3] * vel[i3] + vel[i3 + 1] * vel[i3 + 1] + vel[i3 + 2] * vel[i3 + 2]), yn = (pos[i3 + 1] - y0) / Hi, shade = 0.55 + 0.6 * (yn > 1 ? 1 : yn); sum += sp;
    if (mode == 'agua') ramp(PAL.agua, sp / 3.2 * fk + yn * 0.25);
    else if (mode == 'lava') ramp(PAL.lava, sp / 2.6 + yn * 0.35);
    else {
      if (mode == 'capas') { const q = (org[i3] * 255) | 0, L = 3 * (q < 0 ? 0 : q > 255 ? 255 : q); _c[0] = LUT[L]; _c[1] = LUT[L + 1]; _c[2] = LUT[L + 2]; }
      else (org[i3] < 0.5 ? PAL.tintaA : PAL.tintaB).toArray(_c);
      const f = Math.min(1, sp / 4 * fk) * 0.6; _c[0] += (1 - _c[0]) * f; _c[1] += (1 - _c[1]) * f; _c[2] += (1 - _c[2]) * f;
    }
    col[j3] = _c[0] * shade; col[j3 + 1] = _c[1] * shade; col[j3 + 2] = _c[2] * shade;
  }
  SND.ag = Math.max(SND.ag, Math.min(1, (sum / n - 0.35) * 0.6)); // el chapoteo suena según lo que se mueva el agua
  cubes.count = n; cubes.instanceMatrix.updateRange.count = 16 * n; cubes.instanceColor.updateRange.count = 3 * n; cubes.instanceMatrix.needsUpdate = true; cubes.instanceColor.needsUpdate = true;
}
// ---------- simulación ----------
const LVL = { i: 0, ms: 0, n: 0 }; // escalón de tamaño dentro de QUAL[calidad].res y tiempo medio de un paso
function buildPool(i = 0) {
  LVL.i = i; LVL.ms = LVL.n = 0;
  sim = new Fluid3D({ W: POOL.W, H: POOL.H, D: POOL.D, res: QUAL[S.quality].res[i] }); sim.reset(S.start); buildTank(); buildCubes();
  const z = QUAL[S.quality].shadow; if (sunL.shadow.mapSize.x != z) { sunL.shadow.mapSize.set(z, z); if (sunL.shadow.map) { sunL.shadow.map.dispose(); sunL.shadow.map = null; } }
}
function resetPool(s) { if (s) S.start = s; sim.reset(S.start); buildCubes(); }
// viento y lluvia sobre la capa de arriba: cuánto sube el agua en cada celda y empujón (a rachas que corren) a los cubitos de encima
let topY = null;
function weather(dt) {
  const { np, pos, vel, h, hInv, nx, nz } = sim, w = waterU.uWind.value, rain = waterU.uRain.value; if (w < 0.05 && rain < 0.05) return;
  if (!topY || topY.length != nx * nz) topY = new Float32Array(nx * nz); topY.fill(0);
  for (let i = 0; i < np; i++) { const c = (pos[3 * i] * hInv | 0) + nx * (pos[3 * i + 2] * hInv | 0); if (pos[3 * i + 1] > topY[c]) topY[c] = pos[3 * i + 1]; }
  const d = waterU.uWindDir.value, a = 2.6 * w * w * dt;
  for (let i = 0; i < np; i++) {
    const i3 = 3 * i, x = pos[i3], z = pos[i3 + 2]; if (pos[i3 + 1] < topY[(x * hInv | 0) + nx * (z * hInv | 0)] - 0.9 * h) continue;
    const s = x * d.x + z * d.y, g = a * (0.35 + 0.65 * Math.sin(7 * s - 5.2 * T.t + 2.1 * Math.sin(3 * (x * d.y - z * d.x) + 0.7 * T.t)));
    vel[i3] += d.x * g; vel[i3 + 2] += d.y * g;
  }
  if (Math.random() < 0.5 * rain) { const x = h + Math.random() * (nx - 2) * h, z = h + Math.random() * (nz - 2) * h; sim.splash(x, topY[(x * hInv | 0) + nx * (z * hInv | 0)], z, 0.1, 1.1); }
}
// ---------- movimiento del vaso (en metros de la simulación) ----------
const T = { p: new V3(), v: new V3(), tgt: new V3(), acc: new V3(), ang: new V3(), angV: new V3(), angT: new V3(), q: new THREE.Quaternion(), w: new V3(), al: new V3(), shake: 0, quake: 0, jump: 0, t: 0, sa: 0 };
const _qi = new THREE.Quaternion(), _dq = new THREE.Quaternion(), _e = new THREE.Euler(), _off = new V3(), _ao = new V3(), _wp = new V3(), _g = new V3(), _a = new V3();
function tankStep(dt) {
  T.t += dt; const t = T.t; _off.set(0, 0, 0); _ao.set(0, 0, 0);
  if (T.shake > 0) { const k = Math.min(1, T.shake / 0.5), s1 = 0.3 * k * Math.sin(t * 2 * Math.PI * 1.45), s2 = 0.09 * k * Math.sin(t * 2 * Math.PI * 0.9); _off.x += s1 * Math.cos(T.sa) - s2 * Math.sin(T.sa); _off.z += s1 * Math.sin(T.sa) + s2 * Math.cos(T.sa); T.shake -= dt; }
  if (T.quake > 0) {
    const k = Math.min(1, T.quake / 0.6); T.quake -= dt;
    _off.x += 0.07 * k * Math.sin(t * 31 + Math.sin(t * 7) * 3); _off.z += 0.06 * k * Math.sin(t * 27.3 + 1); _off.y += 0.035 * k * Math.abs(Math.sin(t * 19)); _ao.z += 0.05 * k * Math.sin(t * 17); _ao.x += 0.04 * k * Math.sin(t * 13 + 2);
  }
  if (T.jump > 0) { _off.y += 0.45; T.jump -= dt; }
  const kp = 170, cp = 2 * Math.sqrt(kp) * 0.85; T.acc.copy(T.tgt).add(_off).sub(T.p).multiplyScalar(kp).addScaledVector(T.v, -cp); if (T.acc.length() > 45) T.acc.setLength(45);
  T.v.addScaledVector(T.acc, dt); T.p.addScaledVector(T.v, dt); if (T.p.y < 0) { T.p.y = 0; if (T.v.y < 0) T.v.y = 0; }
  const kr = 70, cr = 2 * Math.sqrt(kr); _a.copy(T.angT).add(_ao).sub(T.ang).multiplyScalar(kr).addScaledVector(T.angV, -cr); T.angV.addScaledVector(_a, dt); T.ang.addScaledVector(T.angV, dt);
  _qi.copy(T.q).invert(); T.q.setFromEuler(_e.set(T.ang.x, 0, T.ang.z, 'XYZ')); _dq.copy(_qi).multiply(T.q); if (_dq.w < 0) _dq.set(-_dq.x, -_dq.y, -_dq.z, -_dq.w);
  _wp.copy(T.w); T.w.set(_dq.x, _dq.y, _dq.z).multiplyScalar(2 / dt); T.al.copy(T.w).sub(_wp).divideScalar(dt); if (T.al.length() > 40) T.al.setLength(40);
}
function forces() {
  _qi.copy(T.q).invert(); _g.set(0, -S.g, 0).applyQuaternion(_qi); _a.copy(T.acc).applyQuaternion(_qi);
  return { gx: _g.x, gy: _g.y, gz: _g.z, ax: _a.x, ay: _a.y, az: _a.z, wx: T.w.x, wy: T.w.y, wz: T.w.z, alx: T.al.x, aly: T.al.y, alz: T.al.z };
}
let poolAcc = 0, poolF = 0;
function poolStep(real) {
  let steps = 0;
  if (!S.paused) {
    const DT = 1 / 60; poolAcc = Math.min(poolAcc + real, 2.5 * DT); let ms = 0;
    for (; poolAcc >= DT * 0.95 && steps < 2; steps++) {
      poolAcc -= DT; tankStep(DT); const t0 = performance.now(); weather(DT); sim.step(DT, forces(), { sep: 1, iters: 22, flip: S.flip });
      ms = performance.now() - t0; LVL.ms = LVL.n ? LVL.ms * 0.94 + ms * 0.06 : ms; LVL.n++;
      if (ms > 9) { poolAcc = 0; steps++; break; } // si no llega, mejor un poco lento que a tirones
    }
    // si un paso se come más de medio fotograma, menos cubitos: de una vez, los que caben (el coste va con el cubo de res).
    // El agua vuelve a empezar, así que pasado el arranque sólo se hace si va muy mal.
    const R = QUAL[S.quality].res;
    if (LVL.n > 50 && LVL.i < R.length - 1 && LVL.ms > (LVL.n < 400 ? 8 : 14)) { let i = LVL.i + 1; while (i < R.length - 1 && LVL.ms * (R[i] / R[LVL.i]) ** 3 > 7.5) i++; buildPool(i); steps = 1; }
  }
  tank.position.set(T.p.x, tank.userData.Hi / 2 + POOL.plinth + T.p.y, T.p.z); tank.quaternion.copy(T.q);
  if (!steps && poolF) return; // en pantallas de 120 Hz, los fotogramas sin paso repiten el agua
  updateCubes();
  // luz de la escena: la del cielo de oleaje
  const s = U.uSun.value, c = U.uSunCol.value, m = Math.max(c.x, c.y, c.z, 1e-3), z = U.uZenith.value, o = U.uHorizon.value, f = 1 + U.uFlash.value;
  sunL.color.setRGB(c.x / m, c.y / m, c.z / m); sunL.intensity = m * 0.62 * (1 - U.uCloudy.value * 0.6);
  sunL.position.set(s.x, Math.max(s.y, 0.2), s.z).normalize().multiplyScalar(26 / POOL.K);
  hemi.color.setRGB(o.x * 0.5 + z.x * 0.5 + 0.12, o.y * 0.5 + z.y * 0.5 + 0.13, o.z * 0.5 + z.z * 0.5 + 0.13); hemi.groundColor.setRGB(o.x * 0.3, o.y * 0.34, o.z * 0.36); hemi.intensity = 1.5 * f;
  if (poolF++ % 2 == 0 || S.quality) renderer.shadowMap.needsUpdate = true; // en Ligera, sombras a mitad de ritmo
}
