{
const $ = id => document.getElementById(id);
if (!window.THREE) { $('load').textContent = 'No se pudo cargar el motor 3D. Recarga la página.'; throw new Error('three'); }
const V3 = THREE.Vector3;
const MYR = 40;
const QUAL = [30000, 60000, 120000, 200000];
const S = { scene: 'antenas', kind: 'espiral', speed: 1, bright: 1, fric: 0.3, trails: false, cores: true, spinCam: false, follow: true, quality: 'auto', level: 1, paused: false };
const MOB = Math.min(innerWidth, innerHeight) <= 760;
if (MOB) S.level = 0;

// ---------- render ----------
const stage = $('stage');
const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, MOB ? 1.5 : 2));
renderer.setClearColor(0x000000, 0);
renderer.autoClear = false;
stage.appendChild(renderer.domElement);
const foto = Foto(renderer);
const scene = new THREE.Scene(), polvoScene = new THREE.Scene(), sobre = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(45, 1, 0.05, 400);

const VS = `attribute float size; attribute vec3 color; uniform float uScale, uBright; varying vec3 vC; varying float vA;
void main(){ vec4 mv = modelViewMatrix*vec4(position,1.0); gl_Position = projectionMatrix*mv;
 float s = size*uScale/max(0.05,-mv.z); gl_PointSize = max(s, 1.6); vA = clamp(s/1.6,0.12,1.0); vA*=vA; vC = color*uBright; }`;
const FS = `varying vec3 vC; varying float vA; void main(){ vec2 d = gl_PointCoord-0.5; float r = dot(d,d)*4.0; if(r>1.0) discard;
 float a = exp(-r*3.2)*(1.0-r); gl_FragColor = vec4(vC, a*vA); }`;
function pointsMat(scale) {
  return new THREE.ShaderMaterial({ uniforms: { uScale: { value: scale }, uBright: { value: 1 } }, vertexShader: VS, fragmentShader: FS, transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending });
}
// el polvo multiplica lo que hay detrás por algo menos que uno, y tira a pardo
const polvoMat = new THREE.ShaderMaterial({
  uniforms: { uScale: { value: 1 } }, transparent: true, depthWrite: false, depthTest: false,
  blending: THREE.CustomBlending, blendSrc: THREE.ZeroFactor, blendDst: THREE.OneMinusSrcColorFactor,
  vertexShader: `uniform float uScale; varying float vA; void main(){ vec4 mv = modelViewMatrix*vec4(position,1.0); gl_Position = projectionMatrix*mv;
    float s = 4.2*uScale/max(0.05,-mv.z); gl_PointSize = max(s, 2.0); vA = clamp(s/4.0, 0.0, 1.0); }`,
  fragmentShader: `varying float vA; void main(){ vec2 d = gl_PointCoord-0.5; float r = dot(d,d)*4.0; if(r>1.0) discard;
    float a = (1.0-r)*(1.0-r)*0.11*vA; gl_FragColor = vec4(a*vec3(0.75, 0.9, 1.0), 1.0); }`
});
// ---------- el cielo ----------
function mancha(w, h, pinta) { const c = document.createElement('canvas'); c.width = w; c.height = h; pinta(c.getContext('2d')); return new THREE.CanvasTexture(c); }
const enCielo = r => { const u = Math.random() * 2 - 1, t = Math.random() * 6.283; return [r * Math.sqrt(1 - u * u) * Math.cos(t), r * u, r * Math.sqrt(1 - u * u) * Math.sin(t)]; };
function nube(n, p, c, s) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.setAttribute('size', new THREE.BufferAttribute(s, 1));
  return new THREE.Points(g, pointsMat(1));
}
const sky = (() => {
  const n = 3500, p = new Float32Array(3 * n), c = new Float32Array(3 * n), s = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    p.set(enCielo(160), 3 * i);
    const w = 0.15 + Math.pow(Math.random(), 3) * 1.1, b = Math.random();
    c[3 * i] = w * (0.75 + 0.35 * b); c[3 * i + 1] = w * 0.85; c[3 * i + 2] = w * (1.15 - 0.35 * b); s[i] = 0.7 + Math.random() * 1.2;
  }
  const o = nube(n, p, c, s); o.frustumCulled = false; scene.add(o); return o;
})();
// unas pocas estrellas de delante, con las puntas de difracción del telescopio, y galaxias lejísimos
{
  const puntas = mancha(128, 128, g => {
    const halo = g.createRadialGradient(64, 64, 0, 64, 64, 22); halo.addColorStop(0, '#fff'); halo.addColorStop(.18, 'rgba(255,255,255,.75)'); halo.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = halo; g.fillRect(0, 0, 128, 128);
    for (const v of [0, 1]) { const l = v ? g.createLinearGradient(64, 0, 64, 128) : g.createLinearGradient(0, 64, 128, 64);
      l.addColorStop(0, 'rgba(255,255,255,0)'); l.addColorStop(.5, 'rgba(255,255,255,.8)'); l.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = l; if (v) g.fillRect(63, 0, 2, 128); else g.fillRect(0, 63, 128, 2); }
  });
  for (const color of ['#cfe0ff', '#ffe2b8', '#ffffff']) {
    const p = new Float32Array(21); for (let i = 0; i < 7; i++) p.set(enCielo(150), 3 * i);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3));
    const m = new THREE.PointsMaterial({ map: puntas, color, size: 18 + Math.random() * 30, sizeAttenuation: false, transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending });
    const o = new THREE.Points(g, m); o.frustumCulled = false; scene.add(o);
  }
  const borron = mancha(64, 64, g => { const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, '#fff'); r.addColorStop(.2, 'rgba(255,255,255,.45)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); });
  for (let i = 0; i < 70; i++) {
    const m = new THREE.SpriteMaterial({ map: borron, color: ['#ffd9a8', '#b8ccff', '#ffc4cf', '#fff1d6'][i % 4], rotation: Math.random() * 6.283, opacity: 0.3 + Math.random() * 0.4, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending });
    const o = new THREE.Sprite(m), t = 0.9 + Math.pow(Math.random(), 3) * 3.4; o.position.set(...enCielo(140)); o.scale.set(t, t * (0.25 + Math.random() * 0.6), 1); scene.add(o);
  }
}
let gal, stars, dustPts, coreMesh, geo, dustGeo;
const coreGeo = new THREE.BufferGeometry();
const coreMat = pointsMat(520);
coreMesh = new THREE.Points(coreGeo, coreMat); coreMesh.frustumCulled = false; scene.add(coreMesh);
const predLine = new THREE.Line(new THREE.BufferGeometry(), new THREE.LineDashedMaterial({ color: 0xf0c46a, dashSize: 0.12, gapSize: 0.08, transparent: true, opacity: 0.95, depthTest: false }));
predLine.visible = false; predLine.frustumCulled = false; sobre.add(predLine);
const arrow = new THREE.Line(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: 0xffffff, depthTest: false }));
arrow.visible = false; arrow.frustumCulled = false; sobre.add(arrow);
function indicePolvo() {
  const l = []; for (let i = 0; i < gal.n; i++) if (gal.dust[i]) l.push(i);
  dustGeo.setIndex(l);
}

const otra = () => { const l = Object.keys(SCENES); return SCENES[l[(l.indexOf(S.scene) + 1) % l.length]]; };
function build(level) {
  S.level = level;
  const N = QUAL[level];
  gal = new Galaxies(Math.round(N * 1.6));
  gal.friction = S.fric;
  SCENES[S.scene].build(gal, N);
  if (stars) { scene.remove(stars); stars.geometry.dispose(); polvoScene.remove(dustPts); dustGeo.dispose(); }
  geo = new THREE.BufferGeometry();
  const pa = new THREE.BufferAttribute(gal.pos, 3); pa.setUsage(THREE.DynamicDrawUsage);
  geo.setAttribute('position', pa);
  geo.setAttribute('color', new THREE.BufferAttribute(gal.col, 3));
  geo.setAttribute('size', new THREE.BufferAttribute(gal.size, 1));
  geo.setDrawRange(0, gal.n);
  geo.boundingSphere = new THREE.Sphere(new V3(), 1e4);
  dustGeo = new THREE.BufferGeometry(); dustGeo.setAttribute('position', pa); indicePolvo();
  dustPts = new THREE.Points(dustGeo, polvoMat); dustPts.frustumCulled = false; polvoScene.add(dustPts);
  stars = new THREE.Points(geo, pointsMat(1)); escala();
  stars.frustumCulled = false;
  scene.add(stars);
  const c = gal.com(); look.set(c[0], c[1], c[2]);
  stepMs = 0; frames = 0; foto.limpia();
  updateCores();
  document.querySelectorAll('#scenes button').forEach(b => b.setAttribute('aria-pressed', b.dataset.s == S.scene));
  $('info').textContent = SCENES[S.scene].info; $('nombre').textContent = SCENES[S.scene].name; $('cat').textContent = SCENES[S.scene].cat; $('fin').hidden = true; $('next').textContent = 'Ahora, ' + otra().name.replace(/^(Rueda)/, 'la rueda').replace(/^(Satélite|Grupo)/, m => 'el ' + m.toLowerCase());
}
function refreshAttrs() {
  geo.attributes.color.needsUpdate = true; geo.attributes.size.needsUpdate = true; geo.setDrawRange(0, gal.n); indicePolvo();
}
function updateCores() {
  const K = gal.cores.length, p = new Float32Array(3 * K), c = new Float32Array(3 * K), s = new Float32Array(K);
  gal.cores.forEach((k, i) => { p.set(k.p, 3 * i); c[3 * i] = 1; c[3 * i + 1] = 0.8; c[3 * i + 2] = 0.52; s[i] = 0.55 + 0.4 * Math.sqrt(k.m); });
  coreGeo.setAttribute('position', new THREE.BufferAttribute(p, 3)); coreGeo.setAttribute('color', new THREE.BufferAttribute(c, 3)); coreGeo.setAttribute('size', new THREE.BufferAttribute(s, 1));
  coreGeo.boundingSphere = new THREE.Sphere(new V3(), 1e4);
  coreMesh.visible = S.cores;
}

// ---------- cámara ----------
const cam = { th: 0.35, ph: 0.75, d: 12, fit: 12, look: new V3() }, look = cam.look, lookT = new V3();
function placeCamera(dt) {
  if (S.spinCam && !drag) cam.th += dt * 0.08;
  if (S.follow) { const c = gal.com(); lookT.set(c[0], c[1], c[2]); look.lerp(lookT, Math.min(1, dt * 2)); }
  camera.position.set(look.x + cam.d * Math.sin(cam.th) * Math.cos(cam.ph), look.y + cam.d * Math.sin(cam.ph), look.z + cam.d * Math.cos(cam.th) * Math.cos(cam.ph));
  camera.up.set(0, 1, 0); camera.lookAt(look);
}
function escala() {
  const s = renderer.getDrawingBufferSize(new THREE.Vector2()), m = Math.min(s.x, s.y);
  if (stars) stars.material.uniforms.uScale.value = m * 0.075;
  polvoMat.uniforms.uScale.value = m * 0.075; coreMat.uniforms.uScale.value = m * 0.7; sky.material.uniforms.uScale.value = m * 0.19;
}
function resize() {
  const W = stage.clientWidth, H = stage.clientHeight; if (!W || !H) return;
  renderer.setSize(W, H, false); camera.aspect = W / H; foto.mide(); escala();
  const mob = W < H, top = mob ? 60 : 0, fw = W, fh = H - top; // de pie, el título se lleva la franja de arriba
  camera.setViewOffset(W, H, 0, ($('abajo').offsetHeight - top) / 2, W, H); camera.updateProjectionMatrix();
  const tv = Math.tan(camera.fov * Math.PI / 360), R = 3.6;
  const zoom = cam.d / cam.fit; // abrir los ajustes o girar el móvil no pierde el acercamiento
  cam.fit = Math.max((mob ? 4.6 : R) / (tv * fw / H), R / (tv * fh / H)) * 1.05;
  cam.d = cam.fit * zoom; foto.limpia();
}
addEventListener('resize', resize);
new ResizeObserver(() => { document.documentElement.style.setProperty('--barra', $('abajo').offsetHeight + 'px'); resize(); }).observe($('abajo'));

// ---------- entrada ----------
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), ptrs = new Map();
let drag = null, pinch0 = 0, pinchD = 0;
function planePoint(ev, through) {
  const r = renderer.domElement.getBoundingClientRect();
  ndc.set(((ev.clientX - r.left) / r.width) * 2 - 1, -((ev.clientY - r.top) / r.height) * 2 + 1);
  ray.setFromCamera(ndc, camera);
  const n = new V3(); camera.getWorldDirection(n);
  const p = new V3();
  return ray.ray.intersectPlane(new THREE.Plane().setFromNormalAndCoplanarPoint(n, through), p) ? p : null;
}
const KIND = { espiral: { m: 0.8, R: 1.05, kind: 'espiral', f: 0.3 }, eliptica: { m: 0.9, R: 0.8, kind: 'eliptica', f: 0.25 }, enana: { m: 0.12, R: 0.35, a: 0.08, kind: 'eliptica', f: 0.1 } };
function launchSpec(P, Q) {
  const k = KIND[S.kind];
  const v = Q.clone().sub(P).multiplyScalar(0.35);
  if (v.length() > 2.2) v.setLength(2.2);
  return { m: k.m, R: k.R, a: k.a || 0.2 * k.R, p: [P.x, P.y, P.z], v: [v.x, v.y, v.z] };
}
function drawLaunch(P, Q) {
  const sp = launchSpec(P, Q);
  const pts = gal.predict(sp, 360, 0.04);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([sp.p[0], sp.p[1], sp.p[2], ...pts]), 3));
  predLine.geometry.dispose(); predLine.geometry = g; predLine.computeLineDistances(); predLine.visible = true;
  const ga = new THREE.BufferGeometry().setFromPoints([P, Q]); arrow.geometry.dispose(); arrow.geometry = ga; arrow.visible = true;
}
const el = renderer.domElement;
// lo que hay bajo el dedo decide: una galaxia gira la vista; el vacío lanza otra
function sobreGalaxia(ev) {
  const r = el.getBoundingClientRect(), v = new V3(), tv = Math.tan(camera.fov * Math.PI / 360);
  return gal.cores.some(c => {
    v.set(c.p[0], c.p[1], c.p[2]); const d = v.distanceTo(camera.position); v.project(camera); if (v.z > 1) return false;
    const px = (v.x + 1) / 2 * r.width, py = (1 - v.y) / 2 * r.height, R = c.R * 0.8 / (d * tv) * r.height / 2;
    return Math.hypot(ev.clientX - r.left - px, ev.clientY - r.top - py) < Math.max(34, R);
  });
}
const gira = (th, ph) => { cam.th = th; cam.ph = Math.max(-1.5, Math.min(1.5, ph)); };
const acerca = d => { cam.d = Math.max(cam.fit * 0.25, Math.min(cam.fit * 3, d)); };
const dedos = () => { const [a, b] = [...ptrs.values()]; return { d: Math.hypot(a.x - b.x, a.y - b.y), x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }; };
const calla = () => { predLine.visible = arrow.visible = false; };
el.addEventListener('contextmenu', e => e.preventDefault());
el.addEventListener('pointerdown', ev => {
  el.setPointerCapture(ev.pointerId); ptrs.set(ev.pointerId, { x: ev.clientX, y: ev.clientY });
  if (ptrs.size == 2) { const m = dedos(); pinch0 = m.d; pinchD = cam.d; drag = { m: 'dos', x: m.x, y: m.y, th: cam.th, ph: cam.ph }; calla(); return; }
  if (ptrs.size > 2) return;
  const m = ev.button == 2 || ev.shiftKey || sobreGalaxia(ev) ? 'cam' : 'launch';
  drag = { m, x: ev.clientX, y: ev.clientY, th: cam.th, ph: cam.ph };
  if (m == 'launch') drag.P = planePoint(ev, look); else el.style.cursor = 'grabbing';
});
el.addEventListener('pointermove', ev => {
  if (!ptrs.has(ev.pointerId)) { if (ev.pointerType == 'mouse') el.style.cursor = sobreGalaxia(ev) ? 'grab' : 'crosshair'; return; }
  ptrs.set(ev.pointerId, { x: ev.clientX, y: ev.clientY });
  if (!drag) return;
  if (drag.m == 'dos') { if (ptrs.size == 2) { const m = dedos(); acerca(pinchD * pinch0 / m.d); gira(drag.th - (m.x - drag.x) * 0.006, drag.ph + (m.y - drag.y) * 0.005); } return; }
  const dx = ev.clientX - drag.x, dy = ev.clientY - drag.y;
  if (drag.m == 'cam') gira(drag.th - dx * 0.006, drag.ph + dy * 0.005);
  else if (drag.P) { const Q = planePoint(ev, drag.P); drag.Q = Q && Math.hypot(dx, dy) > 14 ? Q : null; if (drag.Q) drawLaunch(drag.P, Q); else calla(); }
});
let lanzadas = 0;
function lanza(P, Q) {
  const sp = launchSpec(P, Q), k = KIND[S.kind], room = gal.cap - gal.n;
  if (room < 500 || gal.cores.length >= 8) { flash('No caben más galaxias.'); $('fin').hidden = false; return; }
  const nrm = [Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5];
  gal.add({ m: sp.m, R: sp.R, a: sp.a, p: sp.p, v: sp.v, normal: nrm, spin: Math.random() < 0.5 ? 1 : -1, stars: Math.min(Math.round(QUAL[S.level] * k.f), room), kind: k.kind, warm: Math.random() * 0.5 });
  refreshAttrs(); updateCores(); autoTries = 9; // que un cambio de calidad no se lleve lo lanzado
  if (!lanzadas++) { $('hint').classList.add('used'); setTimeout(() => flash('Coge una galaxia y gira la vista.'), 2500); }
}
const up = ev => {
  ptrs.delete(ev.pointerId); el.style.cursor = '';
  if (drag && drag.m == 'launch' && drag.P && drag.Q && ev.type == 'pointerup') lanza(drag.P, drag.Q);
  calla(); drag = null;
};
el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
el.addEventListener('wheel', ev => { ev.preventDefault(); acerca(cam.d * (1 + ev.deltaY * 0.001)); foto.limpia(); }, { passive: false });
function flash(t) { $('hint').textContent = t; $('hint').classList.remove('used'); clearTimeout(flash.t); flash.t = setTimeout(() => $('hint').classList.add('used'), 8000); }

// ---------- panel ----------
$('scenes').innerHTML = Object.entries(SCENES).map(([k, s]) => `<button data-s="${k}" aria-pressed="false">${s.corto}</button>`).join('');
$('scenes').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { S.scene = b.dataset.s; build(S.level); snap(); } });
$('kinds').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; S.kind = b.dataset.k; document.querySelectorAll('#kinds button').forEach(x => x.setAttribute('aria-pressed', x == b)); });
function togglePause() { S.paused = !S.paused; $('play').textContent = S.paused ? 'Seguir' : 'Pausa'; }
$('play').addEventListener('click', togglePause);
$('reset').addEventListener('click', () => build(S.level)); $('again').addEventListener('click', () => build(S.level));
$('next').addEventListener('click', () => { S.scene = Object.keys(SCENES).find(k => SCENES[k] == otra()); build(S.level); snap(); });
const fmt = { speed: v => '×' + (+v).toFixed(1).replace('.0', ''), bright: v => Math.round(v * 100) + '%', fric: v => (+v).toFixed(2) };
function setRange(id, v) { const inp = $(id); inp.value = v; inp.dispatchEvent(new Event('input')); }
['speed', 'bright', 'fric'].forEach(id => {
  const inp = $(id), f = () => { S[id] = +inp.value; $(id + 'O').textContent = fmt[id](inp.value); if (id == 'fric' && gal) gal.friction = S.fric; snap(); };
  inp.addEventListener('input', f); f();
});
['trails', 'cores', 'spinCam', 'follow'].forEach(id => $(id).addEventListener('change', e => { S[id] = e.target.checked; coreMesh.visible = S.cores; foto.limpia(); snap(); }));
$('quality').addEventListener('change', e => { S.quality = e.target.value; if (S.quality != 'auto') build(+S.quality); else autoTries = 0; snap(); });
const tg = $('toggle'), abre = si => { $('panel').hidden = !si; tg.setAttribute('aria-expanded', si); tg.textContent = si ? 'Cerrar' : 'Ajustes'; };
tg.addEventListener('click', () => abre($('panel').hidden));
el.addEventListener('pointerdown', () => abre(false));
addEventListener('keydown', e => { if (e.key == 'Escape' && !$('panel').hidden) { abre(false); tg.focus(); } });
addEventListener('keydown', ev => {
  if (ev.target.closest && ev.target.closest('select,input') || ev.key == ' ' && ev.target.closest?.('button')) return;
  const k = ev.key.toLowerCase(), F = { arrowleft: [0.12, 0], arrowright: [-0.12, 0], arrowup: [0, 0.1], arrowdown: [0, -0.1] }[k];
  if (k == ' ') togglePause(); else if (k == 'r') build(S.level); else if (F) gira(cam.th + F[0], cam.ph + F[1]);
  else if (k == 'l') { const [P, Q] = tiro(1); lanza(P, Q); }
  else if ('123456'.includes(k) && k) { S.scene = Object.keys(SCENES)[+k - 1]; build(S.level); }
  else return;
  ev.preventDefault();
});
// un tiro de ejemplo, desde un lado hacia el centro: lo usan la tecla L y la pista
function tiro(g) {
  const r = el.getBoundingClientRect(), en = (x, y) => planePoint({ clientX: r.left + r.width * x, clientY: r.top + r.height * y }, look);
  return [en(0.16, 0.74), en(0.16 + 0.24 * g, 0.74 - 0.1 * g)];
}
function snap() { const { scene, speed, bright, fric, trails, cores, spinCam, follow, quality } = S; window.claude?.hot?.snapshot?.(() => ({ scene, speed, bright, fric, trails, cores, spinCam, follow, quality })); }

// ---------- bucle ----------
const DT = 0.02;
let last = performance.now(), acc = 0, stepMs = 0, frames = 0, autoTries = 0;
function frame(now) {
  requestAnimationFrame(frame);
  let real = (now - last) / 1000; last = now; if (real > 0.1) real = 0.1;
  if (!S.paused) {
    acc += real * S.speed; let n = 0;
    while (acc >= DT && n < 5) {
      const t0 = performance.now(); gal.step(DT); const ms = performance.now() - t0;
      stepMs = frames ? stepMs * 0.92 + ms * 0.08 : ms; frames++; acc -= DT; n++;
      if (performance.now() - now > 22) { acc = 0; break; }
    }
    if (n) { geo.attributes.position.needsUpdate = true; const p = coreGeo.attributes.position.array; gal.cores.forEach((c, i) => p.set(c.p, 3 * i)); coreGeo.attributes.position.needsUpdate = true; }
    if (S.quality == 'auto' && frames > 80 && autoTries < 3) {
      if (stepMs > 9 && S.level > 0) { autoTries++; build(S.level - 1); }
      else if (stepMs < 2.2 && S.level < (MOB ? 1 : 3) && autoTries < 2) { autoTries++; build(S.level + 1); }
      else if (frames > 160) autoTries = 9;
    }
  }
  $('anos').textContent = Math.round(gal.t * MYR).toLocaleString('es-ES');
  stars.material.uniforms.uBright.value = !MOB ? 0.55 : camera.aspect < 1 ? 0.62 : 0.4;
  coreMat.uniforms.uBright.value = 0.2;
  if (gal.t > 25 && $('fin').hidden) $('fin').hidden = false; // ya se han cruzado
  placeCamera(real);
  foto.saca(scene, polvoScene, sobre, camera, S.bright * (S.trails ? 0.3 : 1), S.trails);
}
function start(d) {
  d = d || {};
  for (const k of ['scene', 'quality']) if (d[k]) S[k] = d[k];
  for (const k of ['speed', 'bright', 'fric']) if (typeof d[k] == 'number') setRange(k, d[k]);
  for (const k of ['trails', 'cores', 'spinCam', 'follow']) if (typeof d[k] == 'boolean') { S[k] = d[k]; $(k).checked = d[k]; }
  if (!SCENES[S.scene]) S.scene = 'antenas';
  $('quality').value = S.quality;
  build(S.quality == 'auto' ? S.level : +S.quality);
  resize();
  window.Amago?.(el, g => { if (g > 0.05) { const [P, Q] = tiro(g); drawLaunch(P, Q); } else calla(); }, { puede: () => !lanzadas && !S.paused && $('panel').hidden });
  $('load').remove();
  requestAnimationFrame(t => { last = t; frame(t); });
}
window.claude?.hot?.ready ? window.claude.hot.ready(start) : start(window.claude?.hot?.data ?? {});
}
