// ---- Humo y fuego: lo que hay bajo el dedo, el caldero y el bucle ----
const MOB = Math.min(innerWidth, innerHeight) <= 760;
const S = { wall: false, pot: true, scene: 'hoguera', wind: 0, buoy: 1, vort: 1, cool: 1, glow: true, quality: 'auto', paused: false };
let f, W = 1, H = 1, nx = 0, ny = 0;
const stage = $('stage');
const cv = document.createElement('canvas'), encima = document.createElement('canvas'), ctx = encima.getContext('2d'); stage.append(cv, encima);
const pant = new Pantalla(cv);
const entre = (v, a, b) => v < a ? a : v > b ? b : v;

function cols() { return S.quality == 'auto' ? (MOB ? 120 : 190) : +S.quality; }
function build() {
  const c = cols();
  nx = c; ny = Math.max(40, Math.round(c * H / Math.max(1, W)));
  f = new Fire(nx, ny); pant.rejilla(nx, ny);
  loadScene(S.scene, true);
}
function loadScene(k, keepParams) {
  S.scene = k;
  f.clear();
  const sc = SCENES[k];
  sc.setup(f);
  base = f.solid.slice(); escena = f.solid.slice(); $('erase').hidden = true; pant.chispas.length = 0;
  cuelga(); ponCaldero(); $('olla').hidden = !sc.pot;
  if (!keepParams) for (const p in sc.P) setters[p](sc.P[p]);
  Object.assign(f.P, { wind: S.wind, buoy: S.buoy, vort: S.vort, cool: S.cool });
  pintaEscena(); paredes();
  if (k != 'explosion' && k != 'cerilla') for (let i = 0; i < 50; i++) f.step(1 / 60, 8); // se llega con el fuego ya prendido
  setScene(k); snap(); $('fin').hidden = true; soplos = 0; ofrece = 0;
  if (!keepParams) frase(FRASE[k] || FRASE.todas);
  if (k == 'explosion') Ruido.bum(); else if (k == 'cerilla') Ruido.rasca();
}
function pintaEscena() { pant.sitio(...pintaSitio(S.scene, cv.width, cv.height)); }
function paredes() { pant.paredes(base, escena); }

// ---------- el caldero: cuelga de una rama y se balancea. La cadena tira, pero no empuja ----------
const caldero = { x: 0, y: 0, vx: 0, vy: 0, cogido: false };
let base = null, escena = null; // lo sólido con las paredes dibujadas, y lo sólido que ya traía el sitio
const tiene = () => S.pot && !!SCENES[S.scene].pot;
const radio = () => Math.min(nx, ny) * 0.085;
const clavo = () => ({ x: nx / 2, y: Math.max(H * 0.045, 26) / H * ny });
const largo = () => (SCENES[S.scene].pot?.[1] ?? 0.4) * ny - clavo().y;
function cuelga() { caldero.x = clavo().x; caldero.y = clavo().y + largo(); caldero.vx = caldero.vy = 0; caldero.cogido = false; }
function ata() { // no llega más lejos que la cadena
  const c = clavo(), dx = caldero.x - c.x, dy = caldero.y - c.y, d = Math.hypot(dx, dy), L = largo(), r = radio();
  if (d > L) { const ux = dx / d, uy = dy / d, v = caldero.vx * ux + caldero.vy * uy; caldero.x = c.x + ux * L; caldero.y = c.y + uy * L; if (v > 0) { caldero.vx -= v * ux; caldero.vy -= v * uy; } }
  caldero.x = entre(caldero.x, r, nx - r); caldero.y = entre(caldero.y, r, ny - r * 1.1);
}
function ponCaldero() {
  if (!f || !base) return;
  const s = f.solid; s.set(base);
  if (!tiene()) return;
  const r = radio();
  f.disc(caldero.x, caldero.y, r, (c, w, dx, dy) => { if (dy > -r * 0.55) { s[c] = 1; f.T[c] = f.D[c] = 0; } });
}
function aparta(dx, dy) { // al moverse se lleva el aire por delante
  const vx = dx * 60, vy = dy * 60, l = Math.hypot(vx, vy); if (l < 3) return; const k = Math.min(1, 90 / l);
  f.disc(caldero.x, caldero.y, radio() * 1.5, c => { if (!f.solid[c]) { f.u[c] += (vx * k - f.u[c]) * 0.3; f.v[c] += (vy * k - f.v[c]) * 0.3; } });
}
let antes = { x: 0, y: 0 };
function mece(dt) {
  if (!tiene()) return;
  if (!caldero.cogido) {
    const r = radio(); let aire = 0; // lo que sopla a sus lados lo empuja
    for (const a of [-1.35, 1.35]) for (const b of [-0.3, 0.4]) aire += f.u[entre(Math.round(caldero.x + a * r), 1, nx - 2) + entre(Math.round(caldero.y + b * r), 1, ny - 2) * nx];
    caldero.vx += aire / 4 * dt * 0.7; caldero.vy += largo() * 9.87 * dt; // péndulo de unos dos segundos
    const roce = Math.exp(-0.3 * dt); caldero.vx *= roce; caldero.vy *= roce;
    caldero.x += caldero.vx * dt; caldero.y += caldero.vy * dt; ata();
  }
  aparta(caldero.x - antes.x, caldero.y - antes.y); antes = { x: caldero.x, y: caldero.y };
  ponCaldero();
}
let brasa = 0;
function dibujaCaldero() {
  ctx.clearRect(0, 0, encima.width, encima.height);
  if (!tiene()) return;
  const e = encima.width / nx, r = radio() * e, x = caldero.x * e, y = caldero.y * e, c = clavo(), ax = c.x * e, ay = c.y * e, L = largo() * e;
  // cuánto fuego le da por debajo
  let calor = 0; { const i = Math.round(caldero.x), j = Math.min(ny - 2, Math.round(caldero.y + radio() * 1.25)); for (let k = -3; k <= 3; k++) calor += f.T[entre(i + k * 2, 1, nx - 2) + j * nx]; calor = Math.min(1, calor / 5); }
  brasa += (calor - brasa) * 0.03;
  const d = Math.max(1, Math.hypot(x - ax, y - ay)), sobra = Math.max(0, L - d), mx = (ax + x) / 2, my = (ay + y) / 2 + Math.sqrt(sobra * (d + sobra / 2)) * 0.75;
  let a = Math.atan2(y - my, x - mx) - Math.PI / 2; a = entre(Math.atan2(Math.sin(a), Math.cos(a)), -1.4, 1.4);
  ctx.save(); ctx.lineCap = 'round';
  const gx = x + Math.sin(a) * r * 1.55, gy = y - Math.cos(a) * r * 1.55; // donde engancha el asa
  for (const [color, grueso, trazo] of [['#2a211e', 0.13, []], ['#8d7a68', 0.055, [r * 0.14, r * 0.17]]]) { ctx.strokeStyle = color; ctx.lineWidth = r * grueso; ctx.setLineDash(trazo); ctx.beginPath(); ctx.moveTo(ax, ay); ctx.quadraticCurveTo(mx, my, gx, gy); ctx.stroke(); }
  ctx.setLineDash([]); ctx.translate(x, y); ctx.rotate(a);
  ctx.strokeStyle = '#332a27'; ctx.lineWidth = r * 0.1;
  ctx.beginPath(); ctx.moveTo(-r * 0.86, -r * 0.5); ctx.quadraticCurveTo(-r * 0.7, -r * 1.55, 0, -r * 1.55); ctx.quadraticCurveTo(r * 0.7, -r * 1.55, r * 0.86, -r * 0.5); ctx.stroke();
  const g = ctx.createRadialGradient(-r * 0.2, r * 0.1, r * 0.1, 0, 0, r * 1.1);
  g.addColorStop(0, '#3b302d'); g.addColorStop(0.65, '#211a19'); g.addColorStop(1, '#110d0e');
  const panza = () => { ctx.beginPath(); ctx.arc(0, 0, r * 1.04, -0.57, Math.PI + 0.57); ctx.closePath(); };
  ctx.fillStyle = g; panza(); ctx.fill();
  const l = ctx.createLinearGradient(0, -r * 0.2, 0, r * 1.05); l.addColorStop(0, 'rgba(255,110,30,0)'); l.addColorStop(1, `rgba(255,${90 + 70 * brasa | 0},30,${0.12 + 0.7 * brasa})`); ctx.fillStyle = l; panza(); ctx.fill(); // lo alumbra el fuego
  ctx.strokeStyle = 'rgba(150,180,220,.3)'; ctx.lineWidth = r * 0.05; ctx.beginPath(); ctx.arc(0, 0, r * 0.9, 3.3, 4.1); ctx.stroke(); // y la noche
  for (const s of [-1, 1]) { ctx.fillStyle = '#1b1516'; ctx.beginPath(); ctx.moveTo(s * r * 0.42, r * 0.9); ctx.lineTo(s * r * 0.6, r * 1.17); ctx.lineTo(s * r * 0.72, r * 1.13); ctx.lineTo(s * r * 0.7, r * 0.7); ctx.fill(); }
  ctx.fillStyle = '#4b403a'; ctx.beginPath(); ctx.ellipse(0, -r * 0.56, r * 0.99, r * 0.16, 0, 0, 6.283); ctx.fill();
  ctx.fillStyle = '#100c0c'; ctx.beginPath(); ctx.ellipse(0, -r * 0.57, r * 0.84, r * 0.1, 0, 0, 6.283); ctx.fill();
  ctx.restore();
}
// la escena acaba donde empieza la barra de abajo
const barra = $('abajo'), mideBarra = () => { document.documentElement.style.setProperty('--barra', barra.offsetHeight + 'px'); dispatchEvent(new Event('resize')); };
function onResize(w, h) {
  const dpr = Shell.dpr(1.5);
  const changed = Math.abs(w / h - W / H) > 0.08 || !f;
  W = w; H = h;
  cv.width = encima.width = Math.round(w * dpr); cv.height = encima.height = Math.round(h * dpr);
  if (changed) build(); else pintaEscena();
}

// ---------- las frases ----------
const FRASE = {
  todas: 'Arrastra para soplar.',
  explosion: 'Toca donde quieras la siguiente.',
  cerilla: 'Sopla antes de que se acabe.'
};
let soplos = 0, ofrece = 0, contado = 0, callaT = 0;
function frase(t, ms) { clearTimeout(callaT); $('hint').textContent = t; $('hint').classList.remove('used'); if (ms) callaT = setTimeout(() => $('hint').classList.add('used'), ms); }
// tras un par de soplos se cuenta lo que queda por coger, y a los seis asoma otra cosa que quemar
function cuenta() {
  soplos++;
  if (!contado && soplos >= 2) { contado = 1; setTimeout(() => frase(tiene() ? 'También puedes llevarte el fuego, o empujar el caldero.' : 'También puedes llevarte el fuego.', 8000), 1200); }
  if (soplos >= 6) asoma();
}
const sigue = () => { const k = Object.keys(SCENES); return k[(k.indexOf(S.scene) + 1) % k.length]; };
function asoma() {
  if (ofrece) return; ofrece = 1;
  $('again').textContent = { explosion: 'Otra explosión', cerilla: 'Otra cerilla' }[S.scene] || 'Empezar otra vez';
  $('next').textContent = 'Ahora, ' + SCENES[sigue()].la; $('fin').hidden = false;
}

// ---------- entrada: lo que hay bajo el dedo decide ----------
const drags = new Map(); // un trazo por dedo
function cell(ev) { const r = cv.getBoundingClientRect(); return [(ev.clientX - r.left) / r.width * nx, (ev.clientY - r.top) / r.height * ny]; }
const grueso = () => Math.max(2.5, Math.min(nx, ny * 1.4) * (MOB ? 0.04 : 0.028));
// ¿ahí hay llama? Mira alrededor, que el dedo es gordo
function hayFuego(x, y) { let t = 0; f.disc(x, y, Math.max(4, Math.min(nx, ny) * 0.05), c => { if (f.T[c] > t) t = f.T[c]; }); return t > 0.42; }
function que(x, y) {
  if (S.wall) return 'pared';
  if (tiene() && Math.hypot(x - caldero.x, y - caldero.y) < radio() * 1.35) return 'caldero';
  return hayFuego(x, y) ? 'fuego' : 'aire';
}
function sopla(x, y, dx, dy) {
  const l = Math.hypot(dx, dy), k = l > 220 ? 220 / l : 1;
  f.disc(x, y, grueso() * 1.4, (c, w) => { if (!f.solid[c]) { f.u[c] += (dx * k - f.u[c]) * w * 0.5; f.v[c] += (dy * k - f.v[c]) * w * 0.5; } });
  Ruido.viento(Math.min(1, l / 160));
}
function prende(x, y) { f.disc(x, y, grueso(), (c, w) => { if (!f.solid[c]) { f.T[c] = Math.max(f.T[c], 1.25 * w + 0.2); f.D[c] += 0.05 * w; } }); }
function pared(x, y, px, py, borra) {
  const steps = Math.max(1, Math.ceil(Math.hypot(x - px, y - py)));
  for (let s = 0; s <= steps; s++) f.disc(px + (x - px) * s / steps, py + (y - py) * s / steps, grueso() * 0.6, c => { base[c] = borra ? escena[c] : 1; if (!borra) f.T[c] = f.D[c] = f.u[c] = f.v[c] = 0; });
  $('erase').hidden = false; ponCaldero(); paredes();
}
cv.addEventListener('contextmenu', e => e.preventDefault());
cv.addEventListener('pointerdown', ev => {
  cv.setPointerCapture(ev.pointerId); Ruido.abre();
  const [x, y] = cell(ev), g = { x, y, x0: x, y0: y, t: performance.now(), que: que(x, y), borra: ev.button == 2 || ev.shiftKey };
  if (g.que == 'caldero') { g.dx = caldero.x - x; g.dy = caldero.y - y; caldero.cogido = true; caldero.vx = caldero.vy = 0; g.tm = g.t; Ruido.olla(0.7); }
  if (g.que == 'pared') pared(x, y, x, y, g.borra);
  drags.set(ev.pointerId, g);
});
cv.addEventListener('pointermove', ev => {
  const g = drags.get(ev.pointerId), [x, y] = cell(ev);
  if (!g) { if (ev.pointerType == 'mouse') cv.style.cursor = { caldero: 'grab', fuego: 'grab', pared: 'cell', aire: 'default' }[que(x, y)]; return; }
  if (g.que == 'aire') sopla(x, y, (x - g.x) * 60, (y - g.y) * 60);
  else if (g.que == 'caldero') { // se mueve hasta donde da la cadena, y al soltarlo sigue con el impulso
    const px = caldero.x, py = caldero.y, t = performance.now(), dt = Math.max(0.008, (t - g.tm) / 1000); g.tm = t;
    caldero.x = x + g.dx; caldero.y = y + g.dy; ata();
    caldero.vx = caldero.vx * 0.4 + (caldero.x - px) / dt * 0.6; caldero.vy = caldero.vy * 0.4 + (caldero.y - py) / dt * 0.6;
  }
  else if (g.que == 'pared') pared(x, y, g.x, g.y, g.borra);
  else { const n = Math.min(12, Math.ceil(Math.hypot(x - g.x, y - g.y) / 3)); for (let i = 1; i < n; i++) prende(g.x + (x - g.x) * i / n, g.y + (y - g.y) * i / n); }
  if (g.que != 'pared') cv.style.cursor = 'grabbing';
  g.x = x; g.y = y;
});
const up = ev => {
  const g = drags.get(ev.pointerId); if (!g) return; drags.delete(ev.pointerId); cv.style.cursor = '';
  if (g.que == 'caldero') { caldero.cogido = false; if (performance.now() - g.tm > 120) caldero.vx = caldero.vy = 0; }
  const toque = ev.type == 'pointerup' && Math.hypot(g.x - g.x0, g.y - g.y0) < nx * 0.025 && performance.now() - g.t < 400;
  if (toque) {
    if (S.wall) return;
    if (S.scene == 'explosion') { revienta(f, g.x, g.y); Ruido.bum(); cuenta(); }
    else if (S.scene == 'cerilla' && apagada()) enciende();
    else if (g.que == 'caldero') { caldero.vx += (caldero.x - g.x >= 0 ? 1 : -1) * largo() * 0.7; Ruido.olla(1); }
    else sopla(g.x, g.y, 0, -60);
    return;
  }
  $('hint').classList.add('used'); cuenta();
};
cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
// la cerilla se gasta: al acabarse, un toque enciende otra
const apagada = () => { const e = f.emitters[0]; return !!e?.decay && f.t - (e.t0 || 0) > e.decay; };
function enciende() { f.emitters[0].t0 = f.t; avisada = false; $('hint').classList.add('used'); Ruido.rasca(); cuenta(); }
let avisada = false;

// ---------- panel ----------
$('scenes').innerHTML = Object.entries(SCENES).map(([k, s]) => `<button data-s="${k}">${s.name}</button>`).join('');
const setScene = Shell.pick('scenes', 's', S.scene, k => loadScene(k));
const fmt = { wind: v => v == 0 ? 'sin viento' : (v < 0 ? '← ' : '→ ') + Math.round(Math.abs(v) * 100) + '%', buoy: v => Math.round(v * 100) + '%', vort: v => Math.round(v * 100) + '%', cool: v => '×' + v.toFixed(2) };
const setters = {};
for (const k of ['wind', 'buoy', 'vort', 'cool']) setters[k] = Shell.range(k, fmt[k], v => { S[k] = v; if (f) f.P[k] = v; snap(); });
Shell.check('glow', v => { S.glow = v; snap(); });
Shell.check('pot', v => { S.pot = v; if (f) { cuelga(); ponCaldero(); } snap(); });
Shell.check('wall', v => { S.wall = v; snap(); });
$('quality').addEventListener('change', e => { S.quality = e.target.value; build(); snap(); });
function togglePause() { S.paused = !S.paused; $('pause').textContent = S.paused ? 'Seguir' : 'Pausa'; }
$('pause').addEventListener('click', togglePause);
$('sonido').addEventListener('click', e => { const b = e.currentTarget, si = b.getAttribute('aria-pressed') != 'true'; b.setAttribute('aria-pressed', si); Ruido.abre(); Ruido.calla(!si); });
const otraVez = () => { avisada = false; loadScene(S.scene, true); };
$('reset').addEventListener('click', otraVez); $('again').addEventListener('click', otraVez);
$('next').addEventListener('click', () => loadScene(sigue()));
$('erase').addEventListener('click', () => { base = escena.slice(); ponCaldero(); paredes(); $('erase').hidden = true; }); // vuelve lo del sitio, sin lo dibujado
// con las flechas se sopla desde un lado, a la altura del fuego
function soplaTecla(s) {
  const e = f.emitters[0], x = (e ? e.x : 0.5) * nx - s * nx * 0.1, y = ((e ? e.y : 0.7) - 0.06) * ny;
  for (let i = 0; i < 5; i++) sopla(x + s * i * nx * 0.04, y, s * 170, 0);
  $('hint').classList.add('used'); cuenta();
}
addEventListener('keydown', ev => {
  if (ev.target.closest && ev.target.closest('select,input') || ev.key == ' ' && ev.target.closest?.('button')) return;
  const k = ev.key.toLowerCase(); Ruido.abre();
  if (k == ' ') togglePause(); else if (k == 'r') otraVez(); else if (k == 'arrowleft') soplaTecla(-1); else if (k == 'arrowright') soplaTecla(1);
  else if ('123456'.includes(k) && k) loadScene(Object.keys(SCENES)[+k - 1]);
  else return;
  ev.preventDefault();
});
function snap() { const { scene, wind, buoy, vort, cool, glow, pot, quality } = S; Shell.snap(() => ({ scene, wind, buoy, vort, cool, glow, pot, quality })); }

// ---------- bucle ----------
let last = performance.now(), acc = 0;
function frame(now) {
  requestAnimationFrame(frame);
  let dt = (now - last) / 1000; last = now; if (dt > 0.1) dt = 0.1;
  const s = SITIOS[S.scene];
  if (!S.paused) {
    acc += dt; let n = 0;
    for (const g of drags.values()) if (g.que == 'fuego') prende(g.x, g.y); // la llama que llevas en la mano
    while (acc >= 1 / 60 && n < 2) { mece(1 / 60); f.step(1 / 60, MOB ? 14 : 20); pant.salta(f, 1 / 60, s.chispas * 8); acc -= 1 / 60; n++; }
    if (acc > 0.05) acc = 0;
    Ruido.fuego(pant.calor || 0, S.scene == 'hoguera' || S.scene == 'dos' || S.scene == 'chimenea');
  } else Ruido.fuego(0);
  pant.pinta(f, { t: f.t, detalle: s.detalle, halo: S.glow ? 0.16 : 0, fuerza: s.fuerza, amb: s.amb, humo: s.humo });
  dibujaCaldero();
  if (!avisada && apagada()) { avisada = true; frase('Tócala y se enciende otra vez.'); asoma(); }
}
if (!pant.gl) frase('Este navegador no puede pintar el fuego: le falta WebGL 2.');
else Shell.start(d => {
  for (const k of ['scene', 'quality']) if (d[k] && (k != 'scene' || SCENES[d[k]])) S[k] = d[k];
  for (const k of ['wind', 'buoy', 'vort', 'cool']) if (typeof d[k] == 'number') setters[k](d[k]);
  if (typeof d.glow == 'boolean') { S.glow = d.glow; $('glow').checked = d.glow; }
  $('quality').value = S.quality;
  if (typeof d.pot == 'boolean') { S.pot = d.pot; $('pot').checked = d.pot; }
  document.documentElement.style.setProperty('--barra', barra.offsetHeight + 'px');
  Shell.layout(onResize);
  new ResizeObserver(mideBarra).observe(barra);
  loadScene(S.scene, !!d.scene); if (d.scene) frase(FRASE[S.scene] || FRASE.todas);
  document.fonts?.load('700 40px Texturina').then(pintaEscena, () => {}); // la caja de cerillas lleva letras
  // la pista: el caldero se mece
  window.Amago?.(cv, g => { if (g) caldero.vx += g * largo() * 0.05; }, { puede: () => tiene() && !contado && !S.paused });
  requestAnimationFrame(t => { last = t; frame(t); });
});
