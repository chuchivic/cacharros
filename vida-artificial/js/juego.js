{
// tinciones de laboratorio, una por especie
const COLORS = ['#d6336c', '#c98a0c', '#12916b', '#1d63c4', '#7b3fb5', '#d9521f', '#3f4a57'];
const NAMES = ['eosina', 'yodo', 'malaquita', 'azul de metileno', 'violeta', 'safranina', 'negro sudán'];
const MOB = Math.min(innerWidth, innerHeight) <= 760;
const S = { scene: 'simbiosis', A: null, K: 4, rmax: 0.1, force: 10, half: 0.04, speed: 1, trails: true, count: 'auto', N: MOB ? 1500 : 3000, paused: false };
const life = new Life();
const DENS = 1100; // partículas por unidad de área del mundo
let W = 0, H = 0, dpr = 1, scale = 1;
const cv = document.createElement('canvas');
$('stage').appendChild(cv);
const lente = Lente.crea(cv, COLORS);
if (!lente) $('hint').textContent = 'Este navegador no puede con el microscopio (hace falta WebGL 2).';

// ---------- mundo ----------
function worldDims(N) {
  const ar = W / Math.max(1, H), area = N / DENS;
  const Hu = Math.sqrt(area / ar);
  return [Hu * ar, Hu];
}
function onResize(w, h) {
  if (!w || !h) return;
  W = w; H = h; dpr = Shell.dpr(MOB ? 1.5 : 2);
  cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
  lente?.mide(W, H, dpr);
  if (life.n) { const [a, b] = worldDims(life.n); life.setWorld(a, b); scale = W / a; }
}
function populate() {
  const [a, b] = worldDims(S.N); life.Wu = a; life.Hu = b; scale = W / a;
  life.setMatrix(S.A); life.init(S.N, S.K);
  stepMs = 0; frames = 0;
}
function loadScene(k) {
  const p = PRESETS[k]; S.scene = k; S.K = p.K; S.A = p.A(p.K);
  setK(p.K, true); setR(p.rmax); setHalf(p.half); setForce(10);
  $('info').textContent = p.info;
  setScene(k); sigue(k);
  populate(); drawMatrix(); save();
}

// ---------- matriz de reglas ----------
const mx = $('mx');
function cellColor(v) {
  const a = Math.abs(v);
  const c = v >= 0 ? [18, 145, 107] : [214, 51, 108], b = [236, 233, 218];
  return `rgb(${c.map((x, i) => Math.round(b[i] + (x - b[i]) * a)).join(',')})`;
}
function drawMatrix() {
  const K = S.K;
  mx.style.gridTemplateColumns = `repeat(${K + 1},minmax(0,1fr))`;
  let h = '<div class="dot"></div>';
  for (let j = 0; j < K; j++) h += `<div class="dot" title="${NAMES[j]}"><i style="background:${COLORS[j]}"></i></div>`;
  for (let i = 0; i < K; i++) {
    h += `<div class="dot" title="${NAMES[i]}"><i style="background:${COLORS[i]}"></i></div>`;
    for (let j = 0; j < K; j++) {
      const v = S.A[i][j];
      h += `<div data-i="${i}" data-j="${j}" role="slider" aria-label="${NAMES[i]} hacia ${NAMES[j]}" aria-valuemin="-1" aria-valuemax="1" aria-valuenow="${v}" tabindex="0" style="background:${cellColor(v)};color:${Math.abs(v) > 0.55 ? '#fff' : '#1f2a24'}">${v.toFixed(1).replace('-0.0', '0.0')}</div>`;
    }
  }
  mx.innerHTML = h;
}
function setCell(i, j, v) {
  v = Math.max(-1, Math.min(1, Math.round(v * 20) / 20));
  S.A[i][j] = v; life.Af[i * S.K + j] = v;
  const el = mx.querySelector(`[data-i="${i}"][data-j="${j}"]`);
  if (el) { el.style.background = cellColor(v); el.style.color = Math.abs(v) > 0.55 ? '#fff' : '#1f2a24'; el.textContent = v.toFixed(1).replace('-0.0', '0.0'); el.setAttribute('aria-valuenow', v); }
}
let md = null;
mx.addEventListener('pointerdown', e => {
  const c = e.target.closest('[data-i]'); if (!c) return;
  mx.setPointerCapture(e.pointerId);
  md = { i: +c.dataset.i, j: +c.dataset.j, y: e.clientY, v: S.A[+c.dataset.i][+c.dataset.j], moved: false };
});
mx.addEventListener('pointermove', e => {
  if (!md) return; const dy = md.y - e.clientY;
  if (Math.abs(dy) > 4) md.moved = true;
  if (md.moved) setCell(md.i, md.j, md.v + dy / 80);
});
mx.addEventListener('pointerup', () => {
  if (md && !md.moved) { const steps = [-1, -0.5, 0, 0.5, 1]; const v = S.A[md.i][md.j]; const nx = steps.find(s => s > v + 0.01); setCell(md.i, md.j, nx === undefined ? -1 : nx); }
  if (md) save(); md = null;
});
mx.addEventListener('keydown', e => {
  const c = e.target.closest('[data-i]'); if (!c) return;
  const d = e.key == 'ArrowUp' || e.key == 'ArrowRight' ? 0.1 : e.key == 'ArrowDown' || e.key == 'ArrowLeft' ? -0.1 : 0;
  if (d) { e.preventDefault(); setCell(+c.dataset.i, +c.dataset.j, S.A[+c.dataset.i][+c.dataset.j] + d); save(); }
});

// ---------- el dedo: si se mueve, remueve; si se queda quieto, se apartan ----------
const ptr = { on: false, x: 0, y: 0, vx: 0, vy: 0, r: 0.18, mode: 'stir', t: 0, quieto: 0 };
const QUIETO = 350; // ms parado hasta que se apartan
let contado = 0;
cv.addEventListener('pointerdown', e => {
  if (!e.isPrimary) return;
  cv.setPointerCapture(e.pointerId);
  const r = cv.getBoundingClientRect();
  ptr.on = true; ptr.x = (e.clientX - r.left) / scale; ptr.y = (e.clientY - r.top) / scale; ptr.vx = ptr.vy = 0; ptr.t = ptr.quieto = performance.now(); ptr.mode = 'stir';
});
cv.addEventListener('pointermove', e => {
  if (!ptr.on || !e.isPrimary) return;
  const r = cv.getBoundingClientRect(), now = performance.now();
  const x = (e.clientX - r.left) / scale, y = (e.clientY - r.top) / scale, dt = Math.max(0.008, (now - ptr.t) / 1000);
  ptr.vx = ptr.vx * 0.5 + 0.5 * (x - ptr.x) / dt; ptr.vy = ptr.vy * 0.5 + 0.5 * (y - ptr.y) / dt;
  const L = Math.hypot(ptr.vx, ptr.vy); if (L > 3) { ptr.vx *= 3 / L; ptr.vy *= 3 / L; }
  if (L > 0.12) { ptr.quieto = now; ptr.mode = 'stir'; } // un dedo quieto tiembla un poco: eso no es moverse
  ptr.x = x; ptr.y = y; ptr.t = now;
});
const up = e => { if (!e.isPrimary || !ptr.on) return; ptr.on = false; cuenta(); };
cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);

// ---------- las dos frases, y lo siguiente cuando ya se ha jugado un poco ----------
function frase(t) { $('hint').textContent = t; $('hint').classList.remove('used'); clearTimeout(frase.t); frase.t = setTimeout(() => $('hint').classList.add('used'), 9000); }
function cuenta() {
  contado++;
  if (contado == 1) { $('hint').classList.add('used'); setTimeout(() => frase('Si paras sin soltar, se apartan.'), 1500); }
  if (contado >= 3) $('fin').hidden = false;
}
let otra = 'serpientes';
function sigue(k) { const l = Object.keys(PRESETS); otra = l[(l.indexOf(k) + 1) % l.length]; $('next').textContent = 'Ahora, ' + PRESETS[otra].la; }

// ---------- controles ----------
$('scenes').innerHTML = Object.entries(PRESETS).map(([k, p]) => `<button data-s="${k}">${p.name}</button>`).join('');
const setScene = Shell.pick('scenes', 's', S.scene, k => loadScene(k));
$('next').addEventListener('click', () => loadScene(otra));
let lockK = false;
const setK = Shell.range('k', v => v, v => {
  if (lockK || !S.A) { S.K = v; return; }
  if (v == S.K) return;
  S.K = v; S.A = resizeMatrix(S.A, v); life.setMatrix(S.A); life.respecies(v); drawMatrix(); save();
});
const _setK = setK; // fija el valor sin re-muestrear especies
function setKSilent(v) { lockK = true; _setK(v); lockK = false; }
const setR = Shell.range('rmax', v => v.toFixed(3), v => { S.rmax = v; save(); });
const setForce = Shell.range('force', v => v.toFixed(1), v => { S.force = v; save(); });
const setHalf = Shell.range('half', v => v.toFixed(3) + ' s', v => { S.half = v; save(); });
Shell.range('speed', v => '×' + v.toFixed(2).replace(/0$/, ''), v => { S.speed = v; save(); });
Shell.check('trails', v => { S.trails = v; save(); });
$('count').addEventListener('change', e => { S.count = e.target.value; if (S.count != 'auto') { S.N = +S.count; populate(); } else autoTries = 0; save(); });
function togglePause() { S.paused = !S.paused; $('play').textContent = S.paused ? 'Seguir' : 'Pausa'; }
$('play').addEventListener('click', togglePause);
$('mutate').addEventListener('click', doMutate); $('mutate2').addEventListener('click', doMutate);
$('reset').addEventListener('click', () => populate());
function doMutate() { S.A = mutate(S.A); life.setMatrix(S.A); drawMatrix(); setScene(''); $('info').textContent = 'Han mutado: ya no son ninguna de las de arriba.'; $('dice').textContent = 'Han mutado.'; save(); }
// las flechas remueven desde el centro
let tecla = 0;
function empuja(x, y) {
  if (!ptr.on || !tecla) { ptr.x = life.Wu / 2; ptr.y = life.Hu / 2; }
  ptr.on = true; ptr.mode = 'stir'; ptr.quieto = performance.now() + 1e4; ptr.vx = x * 1.2; ptr.vy = y * 1.2;
  ptr.x = Math.max(0, Math.min(life.Wu, ptr.x + x * 0.05)); ptr.y = Math.max(0, Math.min(life.Hu, ptr.y + y * 0.05));
  clearTimeout(tecla); tecla = setTimeout(() => { tecla = 0; ptr.on = false; cuenta(); }, 500);
}
addEventListener('keydown', e => {
  if (e.target.closest && e.target.closest('select,input,#mx') || e.key == ' ' && e.target.closest?.('button')) return;
  const k = e.key.toLowerCase(), F = { arrowleft: [-1, 0], arrowright: [1, 0], arrowup: [0, -1], arrowdown: [0, 1] }[k];
  if (F) { empuja(...F); e.preventDefault(); return; }
  if (k == ' ') togglePause(); else if (k == 'm') doMutate(); else if (k == 'r') populate();
  else if ('123456'.includes(k) && k) loadScene(Object.keys(PRESETS)[+k - 1]);
  else return;
  e.preventDefault();
});
function save() { Shell.snap(() => ({ scene: S.scene, A: S.A, K: S.K, rmax: S.rmax, force: S.force, half: S.half, speed: S.speed, trails: S.trails, count: S.count })); }

// ---------- bucle ----------
let stepMs = 0, frames = 0, autoTries = 0;
function frame() {
  requestAnimationFrame(frame);
  if (!W) return;
  if (!S.paused) {
    const sub = S.speed > 1 ? 2 : 1, dt = 0.02 * S.speed / sub;
    if (ptr.on && performance.now() - ptr.quieto > QUIETO) { ptr.mode = 'repel'; ptr.vx = ptr.vy = 0; }
    const t0 = performance.now();
    for (let k = 0; k < sub; k++) life.step(dt, { rmax: S.rmax, beta: 0.3, force: S.force, half: S.half, ptr });
    const ms = (performance.now() - t0) / sub;
    stepMs = frames ? stepMs * 0.93 + ms * 0.07 : ms; frames++;
    if (!ptr.on) { ptr.vx *= 0.8; ptr.vy *= 0.8; }
    if (S.count == 'auto' && frames > 90 && autoTries < 3) {
      const opts = [1500, 3000, 5000, 8000], i = opts.indexOf(S.N);
      if (stepMs > 11 && i > 0) { autoTries++; S.N = opts[i - 1]; populate(); }
      else if (stepMs < 4 && i < 3 && autoTries < 2 && !MOB) { autoTries++; S.N = opts[i + 1]; populate(); }
      else if (frames > 180) autoTries = 9;
    }
  }
  lente?.pinta(life, scale, S.trails, ptr);
}

Shell.start(d => {
  Shell.layout(onResize);
  if (d.A && Array.isArray(d.A) && d.A.length >= 3 && d.A.length <= 7) {
    S.A = d.A.map(r => r.map(Number)); S.K = d.A.length; S.scene = d.scene || '';
    for (const key of ['rmax', 'force', 'half', 'speed']) if (typeof d[key] == 'number') { $(key).value = d[key]; $(key).dispatchEvent(new Event('input')); }
    if (typeof d.trails == 'boolean') { $('trails').checked = d.trails; S.trails = d.trails; }
    if (d.count) { S.count = d.count; $('count').value = d.count; if (d.count != 'auto') S.N = +d.count; }
    setKSilent(S.K); setScene(S.scene); sigue(S.scene);
    $('info').textContent = PRESETS[S.scene]?.info || 'Reglas editadas a mano.';
    populate(); drawMatrix();
  } else loadScene(S.scene);
  requestAnimationFrame(frame);
});
}
