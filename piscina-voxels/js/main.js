// Escenas, cámara, entrada, panel y bucle. El menú, las teclas y las cifras de cada acción son los de ../oleaje/.
// ---------- cielo ----------
const sky = new THREE.Mesh(new THREE.SphereGeometry(1500, 32, 16), new THREE.ShaderMaterial({ uniforms: U, side: THREE.BackSide, depthWrite: false,
  vertexShader: `varying vec3 vD; void main(){ vD = normalize(position); vec4 p = projectionMatrix*modelViewMatrix*vec4(position,1.0); gl_Position = p.xyww; }`,
  fragmentShader: COMMON + `varying vec3 vD; void main(){ gl_FragColor = vec4(toScreen(skyColQ(normalize(vD), SKY_HI)), 1.0); }` }));
sky.renderOrder = 10; scene.add(sky); // después de lo opaco: lo tapado no se calcula

// ---------- calidad ----------
// además, la resolución baja sola si no se llega a 60 fps
const DYN = { on: !/dyn=0/.test(location.search), k: 1, t: 0, n: 0, good: 0 };
function applyQuality() {
  const Q = QUAL[S.quality];
  sky.material.defines = { FBM_OCT: S.quality ? 4 : 3, SKY_HI: S.quality ? '1.0' : '0.0' }; sky.material.needsUpdate = true;
  if (canSea) { CASC.res = Q.cres; CASC.nw = Q.nw; cascInit(); }
  splInit(); rainInit(); sim = null; DYN.k = 1; setScale();
}
function setScale() { renderer.setPixelRatio(Math.min(devicePixelRatio || 1, QUAL[S.quality].dpr) * DYN.k); fit(); }
function dynStep(dt) {
  if (!DYN.on) return; DYN.t += dt; DYN.n++; if (DYN.t < 1.5) return;
  const fps = DYN.n / DYN.t; DYN.t = DYN.n = 0; let k = DYN.k;
  // para volver a subir hacen falta varias tandas buenas seguidas: así no oscila
  if (fps < 50) { k = Math.max(0.5, k * 0.85); DYN.good = 0; } else if (fps > 57 && ++DYN.good >= 4) { k = Math.min(1, k * 1.1); DYN.good = 0; }
  if (k != DYN.k) { DYN.k = k; setScale(); }
}
function fit() {
  const W = innerWidth, H = innerHeight; renderer.setSize(W, H, false); camera.aspect = W / H;
  const pr = $('panel').getBoundingClientRect(), mob = W <= 760; let ox = 0, oy = 0;
  if (!pr.width) {} else if (mob) oy = Math.max(0, H - pr.top) / 2 - 24; else ox = Math.max(0, W - pr.left + 10) / 2;
  camera.setViewOffset(W, H, ox, oy, W, H); camera.updateProjectionMatrix();
}

// ---------- escenas ----------
let camBase = ''; const camKey = () => [cam.th, cam.ph, cam.d].map(v => v.toFixed(3)).join();
function setScene(name) {
  if (!canSea) name = 'piscina';
  S.scene = name; const pool = name == 'piscina'; SND.nWave = 0; SND.nGull = SND.t + 2; SND.nBird = SND.t + 1.5; SND.nSlosh = 0; // el ambiente de la escena nueva empieza enseguida
  setSceneBtn(name); $('solo').hidden = !pool; $('shake').disabled = !pool; document.querySelector('#modes [data-m="move"]').disabled = !pool;
  if (name == 'mar') { cam.th = -0.6; cam.ph = 0.07; cam.d = MOB ? 22 : 16; cam.look.set(0, 0.8, 0); }
  else if (name == 'rocas') { cam.th = 0.55; cam.ph = 0.2; cam.d = MOB ? 27 : 21; cam.look.set(-1, 1, -3); }
  else { cam.th = 0.7; cam.ph = 0.5; cam.d = MOB ? 17 : 13; cam.look.set(0, -0.6, 0); }
  camBase = camKey(); if (!pool && (S.mode == 'move' || S.mode == 'tilt')) setMode('cam');
  T.shake = T.quake = T.jump = 0; [T.p, T.v, T.tgt, T.ang, T.angV, T.angT, T.w].forEach(v => v.set(0, 0, 0)); T.q.identity();
  if (pool) { if (sim) resetPool(); else buildPool(); splClear(); } else { placeCam(0); seaScenes(name); }
  seaScene.visible = name == 'mar'; rockScene.visible = name == 'rocas'; poolScene.visible = pool;
  if (SPL.pts) SPL.pts.visible = !pool;
  fit(); snap();
}
let camLift = 1.4;
function placeCam(dt) {
  const lk = cam.look, c = camera.position; c.set(lk.x + cam.d * Math.sin(cam.th) * Math.cos(cam.ph), lk.y + cam.d * Math.sin(cam.ph), lk.z + cam.d * Math.cos(cam.th) * Math.cos(cam.ph));
  if (S.scene == 'mar') { // sube con las olas que tiene delante, como desde un barco, para no quedar bajo el agua
    const fx = lk.x - c.x, fz = lk.z - c.z, fl = Math.hypot(fx, fz) || 1; let hm = -1e9;
    for (const s of [0, 2, 5, 9]) hm = Math.max(hm, gerstnerCPU(c.x + fx / fl * s, c.z + fz / fl * s).y);
    const tgt = Math.max(1.4, hm + 1.6); camLift += (tgt - camLift) * Math.min(1, dt * (tgt > camLift ? 6 : 1.5)); c.y = Math.max(c.y, camLift);
  } else if (S.scene == 'rocas' && ROCK.cpu) c.y = Math.max(c.y, rockH(c.x, c.z) + 1.2, 0.9); // no atravesar la roca
  else if (S.scene == 'piscina') c.y = Math.max(c.y, POOL.ground + 0.4);
  camera.lookAt(lk); camera.updateMatrixWorld();
}

// ---------- entrada ----------
const el = renderer.domElement; el.style.touchAction = 'none';
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), ptrs = new Map(), PLANE = new THREE.Plane(new V3(0, 1, 0), 0);
let drag = null, pinch0 = 0, pinchD = 0;
const lim = (v, a, b) => Math.max(a, Math.min(b, v));
function setRay(ev) { const r = el.getBoundingClientRect(); ndc.set(((ev.clientX - r.left) / r.width) * 2 - 1, -((ev.clientY - r.top) / r.height) * 2 + 1); ray.setFromCamera(ndc, camera); }
function planeHit(y) { PLANE.constant = -y; const p = new V3(); return ray.ray.intersectPlane(PLANE, p) ? p : null; }
function hitSea(ev) { // [u, v, punto] en el mar o las rocas
  setRay(ev); const mar = S.scene == 'mar'; let p, gx = 0, gz = 0, h = 0;
  for (let it = 0; it < (mar ? 4 : 1); it++) { // el rayo corta la ola, no el plano y = 0
    if (!(p = planeHit(h))) return null; gx = p.x; gz = p.z;
    if (mar) { for (let j = 0; j < 3; j++) { const d = gerstnerCPU(gx, gz); gx = p.x - d.x; gz = p.z - d.z; } h = gerstnerCPU(gx, gz).y; }
  }
  // las columnas leen la simulación en su sitio del mundo, no en el del agua en calma
  const u = p.x / SIM.Lx + 0.5, v = p.z / SIM.Lz + 0.5;
  return u > 0.02 && u < 0.98 && v > 0.02 && v < (mar ? 0.98 : 0.78) && (mar || rockH(p.x, p.z) < 0.05) ? [u, v, p] : null;
}
function hitPool(ev) { // punto en la superficie, en coordenadas de la simulación
  setRay(ev); const r = ray.ray.clone().applyMatrix4(tank.matrixWorld.clone().invert()), p = new V3(), h = sim.h;
  if (!r.intersectPlane(new THREE.Plane(new V3(0, 1, 0), sim.cy - h - 0.42 * (sim.ny - 2) * h), p)) return null;
  const x = p.x + sim.cx, z = p.z + sim.cz; return x < h || z < h || x > (sim.nx - 1) * h || z > (sim.nz - 1) * h ? null : new V3(x, sim.topAt(x, z, 0.12), z);
}
function touch(ev, first) {
  if (S.scene == 'piscina') { // la mano salpica al entrar y arrastra el agua al moverse
    const w = hitPool(ev), now = performance.now(); if (!w) return;
    if (first) { sim.splash(w.x, w.y - 0.04, w.z, 0.28, 2.2); sndSplash(true, 0); }
    else if (drag.w) {
      const dt = Math.max(0.008, (now - drag.tm) / 1000); let vx = (w.x - drag.w.x) / dt, vz = (w.z - drag.w.z) / dt; const L = Math.hypot(vx, vz), vel = sim.vel; if (L > 7) { vx *= 7 / L; vz *= 7 / L; }
      sim.forEachNear(w.x, w.y - 0.08, w.z, 0.2, (i, a, b, c, d) => { const k = 0.35 * (1 - d / 0.2); vel[3 * i] += (vx - vel[3 * i]) * k; vel[3 * i + 2] += (vz - vel[3 * i + 2]) * k; });
      if (L > 0.6) sndSplash(false, 0);
    }
    drag.w = w; drag.tm = now; return;
  }
  const h = hitSea(ev), mar = S.scene == 'mar'; if (!h) return;
  if (!first && drag.last && Math.hypot(h[0] - drag.last[0], h[1] - drag.last[1]) < 0.012) return;
  if (first) addDrop(h[0], h[1], mar ? 0.03 : 0.02, mar ? -1.6 : -0.35); else addDrop(h[0], h[1], mar ? 0.022 : 0.016, mar ? -0.9 : -0.2);
  splTouch(h[2], first); drag.last = h;
}
el.addEventListener('contextmenu', ev => ev.preventDefault());
el.addEventListener('pointerdown', ev => {
  el.setPointerCapture(ev.pointerId); ptrs.set(ev.pointerId, { x: ev.clientX, y: ev.clientY });
  if (ptrs.size == 2) { const [a, b] = [...ptrs.values()]; pinch0 = Math.hypot(a.x - b.x, a.y - b.y); pinchD = cam.d; drag = null; T.angT.set(0, 0, 0); return; }
  const m = ev.button == 2 || ev.shiftKey ? 'cam' : S.mode; drag = { m, x: ev.clientX, y: ev.clientY, th: cam.th, ph: cam.ph };
  if (m == 'touch') touch(ev, true);
  if (m == 'move') { setRay(ev); drag.f = planeHit(0); drag.t = T.tgt.clone(); }
});
el.addEventListener('pointermove', ev => {
  if (!ptrs.has(ev.pointerId)) return; ptrs.set(ev.pointerId, { x: ev.clientX, y: ev.clientY });
  if (ptrs.size == 2) { const [a, b] = [...ptrs.values()]; cam.d = lim(pinchD * pinch0 / Math.hypot(a.x - b.x, a.y - b.y), 4, 80); return; }
  if (!drag) return; const dx = ev.clientX - drag.x, dy = ev.clientY - drag.y;
  if (drag.m == 'cam') { cam.th = drag.th - dx * 0.005; cam.ph = lim(drag.ph + dy * 0.004, 0.03, 1.35); }
  else if (drag.m == 'touch') touch(ev, false);
  else if (drag.m == 'move' && drag.f) { setRay(ev); const p = planeHit(0); if (p) moveTo(drag.t.x + (p.x - drag.f.x) / POOL.K, drag.t.z + (p.z - drag.f.z) / POOL.K); }
  else if (drag.m == 'tilt') { const c = Math.cos(cam.th), s = Math.sin(cam.th), sx = dx * 0.005, sy = dy * 0.005; T.angT.z = lim(-sx * c - sy * s, -0.6, 0.6); T.angT.x = lim(sy * c - sx * s, -0.6, 0.6); }
});
const moveTo = (x, z) => { T.tgt.x = lim(x, -4 / POOL.K, 4 / POOL.K); T.tgt.z = lim(z, -3 / POOL.K, 3 / POOL.K); };
const up = ev => { ptrs.delete(ev.pointerId); if (drag && drag.m == 'tilt') T.angT.set(0, 0, 0); drag = null; Versiones.cambia(); };
el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
el.addEventListener('wheel', ev => { ev.preventDefault(); cam.d = lim(cam.d * (1 + ev.deltaY * 0.001), 4, 80); Versiones.cambia(); }, { passive: false });

function bigWave() {
  sndBig();
  if (S.scene == 'mar') for (let i = 0; i < 9; i++) addDrop(0.1 + i * 0.1, 0.12, 0.07, 3.2);
  else if (S.scene == 'rocas') ROCK.surge = 14; // una serie de olas más grandes entra durante 14 s
  else { // un empujón en diagonal a un lado del agua: el frente cruza el vaso y rebota en dos paredes a la vez
    const { np, pos, vel, cx, W } = sim, s = Math.random() < 0.5 ? -1 : 1, z = (Math.random() - 0.5) * 1.6;
    for (let i = 0; i < np; i++) if ((pos[3 * i] - cx) * s < -W * 0.18) { vel[3 * i] += 2.9 * s; vel[3 * i + 1] += 0.7; vel[3 * i + 2] += z; }
  }
}
function shakePool() { sndShake(); T.shake = 2.5; T.sa = (Math.random() < 0.5 ? -1 : 1) * Math.random() * 0.5; }
const ACT = { quake: () => { T.quake = 2.6; }, jump: () => { T.jump = 0.22; }, swirl: () => sim.swirl(2.6), geyser: () => sim.geyser(7.5, 0.32) };
addEventListener('keydown', ev => {
  if (ev.ctrlKey || ev.metaKey || ev.altKey || ev.target.closest && ev.target.closest('input,select')) return;
  if ((ev.key == ' ' || ev.key == 'Enter') && ev.target.closest && ev.target.closest('button,a')) return; // el teclado también pulsa botones
  const k = ev.key.toLowerCase(), pool = S.scene == 'piscina', d = { arrowleft: [-1, 0], a: [-1, 0], arrowright: [1, 0], d: [1, 0], arrowup: [0, -1], w: [0, -1], arrowdown: [0, 1], s: [0, 1] }[k];
  if (k == '1') setScene('mar'); else if (k == '2') setScene('piscina'); else if (k == '3') setScene('rocas');
  else if (k == 'o') bigWave(); else if (k == 'l') toggleRain(); else if (k == 'm') toggleSound();
  else if (!pool) return;
  else if (k == ' ') shakePool(); else if (d) moveTo(T.tgt.x + d[0] * 0.21, T.tgt.z + d[1] * 0.21);
  else if (k == 'q') { sndShake(); ACT.quake(); } else if (k == 'r') resetPool(); else if (k == 'p') togglePause(); else return;
  ev.preventDefault();
});

// ---------- panel ----------
const pick = (sel, attr, on) => { // grupo de botones con uno pulsado
  const set = v => document.querySelectorAll(sel).forEach(b => b.setAttribute('aria-pressed', b.dataset[attr] == v));
  document.querySelectorAll(sel).forEach(b => b.addEventListener('click', () => on(b.dataset[attr]))); return set;
};
const range = (id, fmt, on) => { const i = $(id), f = () => { $(id + 'O').textContent = fmt(+i.value); on(+i.value); }; i.addEventListener('input', f); return v => { i.value = v; f(); }; };
const HINT = { cam: 'Arrastra para mirar alrededor · rueda o pellizco para acercarte.', touch: 'Toca o arrastra sobre el agua para hacer ondas y salpicar.', move: 'Arrastra para mover la piscina: lánzala rápido y mira cómo chapotea.', tilt: 'Arrastra para inclinar la piscina; al soltar vuelve a nivelarse.' };
const setModeBtn = pick('[data-m]', 'm', m => setMode(m)), setSceneBtn = pick('#scenes button', 's', s => setScene(s));
function setMode(m) { S.mode = m; setModeBtn(m); $('hint').textContent = HINT[m] + ' Clic derecho siempre gira la cámara.'; snap(); }
const setLightBtn = pick('#lights button', 'l', l => { setLight(l); setLightBtn(l); if (canSea) setWaves(); autoRain(); snap(); });
// la tormenta trae lluvia (se enciende sola y se apaga al cambiar de luz si nadie la ha tocado)
function autoRain() { if (S.light == 'tormenta' && !S.rain) { toggleRain(); S.rainAuto = true; } else if (S.light != 'tormenta' && S.rain && S.rainAuto) toggleRain(); }
function toggleRain() { S.rainAuto = false; S.rain = !S.rain; $('rain').textContent = 'Lluvia: ' + (S.rain ? 'sí' : 'no'); snap(); }
function toggleSound() { S.sound = !S.sound; $('snd').textContent = 'Sonido: ' + (S.sound ? 'sí' : 'no'); if (S.sound) sndWake(); snap(); }
function togglePause() { S.paused = !S.paused; $('pause').textContent = S.paused ? 'Seguir' : 'Pausa'; }
$('wave').addEventListener('click', bigWave); $('shake').addEventListener('click', shakePool); $('rain').addEventListener('click', toggleRain); $('snd').addEventListener('click', toggleSound);
document.querySelectorAll('[data-a]').forEach(b => b.addEventListener('click', () => { sndShake(); ACT[b.dataset.a](); }));
$('pause').addEventListener('click', togglePause); $('reset').addEventListener('click', () => resetPool()); $('center').addEventListener('click', () => { T.tgt.set(0, 0, 0); T.angT.set(0, 0, 0); });
const setStartBtn = pick('[data-w]', 'w', w => { setStartBtn(w); resetPool(w); }), setColorBtn = pick('[data-c]', 'c', c => { S.color = c; setColorBtn(c); });
const pct = v => Math.round(v * 100) + '%', dec = v => v.toFixed(1).replace('.', ',');
const waves = () => { if (canSea) setWaves(); snap(); };
const SET = {
  wind: range('wind', v => v < 0.15 ? 'calma' : v < 0.6 ? 'brisa' : v < 1.1 ? 'fresco' : 'temporal', v => { S.wind = v; waves(); }),
  swell: range('swell', v => v < 0.1 ? 'plano' : dec(v * 1.2) + ' m', v => { S.swell = v; waves(); }),
  foam: range('foam', pct, v => { S.foam = v; snap(); }),
  dir: range('dir', v => ['N', 'NE', 'E', 'SE', 'S', 'SO', 'O', 'NO'][Math.round(v / 45) % 8], v => { S.dir = v; waves(); }),
  g: range('g', v => dec(v) + ' m/s²', v => { S.g = v; }), flip: range('flip', pct, v => { S.flip = v; }), size: range('size', pct, v => { S.size = v; })
};
$('quality').addEventListener('change', ev => { S.quality = +ev.target.value; applyQuality(); setScene(S.scene); });
// en móvil el menú se pliega y se puede ocultar del todo (se recuerda, y vale para las dos versiones)
{
  const panel = $('panel'), tg = $('toggle'), txt = [tg.textContent, 'Menos opciones'];
  tg.addEventListener('click', () => { const c = panel.classList.toggle('closed'); tg.setAttribute('aria-expanded', !c); tg.textContent = txt[c ? 0 : 1]; }); panel.classList.add('closed');
  const hide = h => { document.body.classList.toggle('nopanel', h); $('show').setAttribute('aria-expanded', !h); try { localStorage.setItem('oleaje-nopanel', h ? '1' : '0'); } catch (e) {} requestAnimationFrame(fit); };
  $('hide').addEventListener('click', () => { hide(true); $('show').focus(); }); $('show').addEventListener('click', () => hide(false));
  try { if (localStorage.getItem('oleaje-nopanel') == '1') document.body.classList.add('nopanel'); } catch (e) {}
  addEventListener('resize', fit); new ResizeObserver(fit).observe(panel);
}
// ajustes compartidos con las otras versiones; null = lo de partida, no hace falta escribirlo
const ajustes = () => ({ scene: S.scene, light: S.light, mode: S.mode == 'tilt' ? 'move' : S.mode, wind: S.wind, swell: S.swell, foam: S.foam, dir: S.dir,
  rain: S.rain == (S.light == 'tormenta') ? null : S.rain, sound: S.sound ? null : false, q: S.quality == Q0 ? null : S.quality, cam: camKey() == camBase ? null : [cam.th, cam.ph, cam.d] });
function snap() { Versiones.cambia(); }

// ---------- bucle ----------
let last = performance.now(), time = 0, fT = 0, fN = 0;
const CPU = { ms: 0 }; // ms de procesador por fotograma (pruebas)
function frame(now) {
  requestAnimationFrame(frame);
  const real = (now - last) / 1000, dt = Math.min(real, 0.05), t0 = performance.now(); last = now; time = T_FIX != null ? T_FIX : time + dt; U.uTime.value = time;
  if (real < 0.5) dynStep(real); // una pausa larga (otra pestaña) no cuenta
  applyLight(dt); flashStep(dt); sndStep();
  const storm = S.light == 'tormenta', pool = S.scene == 'piscina';
  waterU.uWind.value = S.wind * (storm ? 1.4 : 1); waterU.uSwell.value = S.swell; waterU.uFoam.value = S.foam * (storm ? 1.3 : 1);
  waterU.uRain.value += ((S.rain ? 1 : 0) - waterU.uRain.value) * Math.min(1, dt * 2);
  { const r = waterU.uRain.value; U.uCloudy.value += (1 - U.uCloudy.value) * 0.75 * r; U.uSunCol.value.multiplyScalar(1 - 0.7 * r); } // con lluvia el cielo se cierra
  placeCam(dt); waterU.uCam.value.copy(camera.position); sky.position.copy(camera.position);
  if (pool) poolStep(dt);
  else {
    if (S.rain && Math.random() < 0.6) addDrop(Math.random(), Math.random(), S.scene == 'mar' ? 0.004 : 0.008, S.scene == 'mar' ? -0.08 : -0.02);
    simStep(Math.min(dt, 1 / 50)); cascStep(time, dt); impactScan(dt); splStep(dt); colStep();
  }
  rainStep();
  renderer.setRenderTarget(null); renderer.clear(); renderer.render(scene, camera);
  CPU.ms = CPU.ms * 0.95 + (performance.now() - t0) * 0.05;
  fT += real; fN++;
  if (fT > 0.5) {
    const n = pool ? sim.np : COL.n * COL.n * (1 + 0.75 * (LV - 1));
    $('stats').textContent = `${{ mar: 'Mar abierto', piscina: 'Piscina', rocas: 'Rocas' }[S.scene]} · ${n.toLocaleString('es-ES')} ${pool ? 'voxels' : 'columnas'} · ${Math.round(fN / fT)} fps` + (DYN.k < 0.99 ? ` · resolución ${Math.round(DYN.k * 100)} %` : '');
    fT = fN = 0;
  }
}
{
  const P = Versiones.leer();
  for (const k of ['scene', 'light', 'mode', 'wind', 'swell', 'foam', 'dir']) if (P[k] != null) S[k] = P[k];
  if (P.q != null) S.quality = P.q;
  for (const k in SET) SET[k](S[k]);
  if (P.sound === false) toggleSound();
  if (P.rain != null) { if (P.rain != S.rain) toggleRain(); } else autoRain();
  if (QS.get('ui') == '0') { $('panel').style.display = 'none'; $('hint').style.display = 'none'; $('show').remove(); $('versiones').style.display = 'none'; }
  $('quality').value = S.quality; setStartBtn(S.start); setColorBtn(S.color); setLightBtn(S.light); setLight(S.light, true); applyLight(0);
  if (!canSea) document.querySelectorAll('#scenes button').forEach(b => { if (b.dataset.s != 'piscina') { b.disabled = true; b.title = 'Este navegador no puede calcular las olas (hace falta WebGL2)'; } });
  applyQuality(); const mode = S.mode; setScene(S.scene); setMode(S.scene == 'piscina' || mode != 'move' ? mode : 'cam');
  if (P.cam) { cam.th = P.cam[0]; cam.ph = lim(P.cam[1], 0.03, 1.35); cam.d = lim(P.cam[2], 4, 80); }
  Versiones.montar('voxels', ajustes); $('load').remove();
  window.__voxels = { S, T, U, cam, SIM, ROCK, SPL, SC, LVL, CPU, DYN, waterU, COL, renderer, camera, setScene, get sim() { return sim; } };
  requestAnimationFrame(t => { last = t; frame(t); });
}
