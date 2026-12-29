// No despiertes al monstruo. Explicación en ../README.md
(() => {
const $ = s => document.querySelector(s), lienzo = $('#escena'), c = lienzo.getContext('2d');
const calma = matchMedia('(prefers-reduced-motion:reduce)').matches, RECORD = 'cacharros.monstruo.record';
const lee = () => { try { return +localStorage.getItem(RECORD) || 0; } catch { return 0; } };
const guarda = n => { try { localStorage.setItem(RECORD, n); } catch {} };

// ── Sonido, todo generado ──
let audio, mudo = false, sordo = 0;   // sordo: hasta cuándo no se escucha el micrófono, para que el juego no se oiga a sí mismo
const enciende = () => { audio ??= new (window.AudioContext || window.webkitAudioContext)(); audio.resume(); };
function tono(f, f2, dur, tipo = 'sine', vol = .2, cuando = 0) {
  if (mudo || !audio) return;
  const t = audio.currentTime + cuando, o = audio.createOscillator(), g = audio.createGain();
  o.type = tipo; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f2, t + dur);
  g.gain.setValueAtTime(.001, t); g.gain.exponentialRampToValueAtTime(vol, t + .03); g.gain.exponentialRampToValueAtTime(.001, t + dur);
  o.connect(g).connect(audio.destination); o.start(t); o.stop(t + dur + .02);
  sordo = Math.max(sordo, performance.now() + (cuando + dur) * 1000 + 180);
}
const vibra = p => navigator.vibrate?.(p);

// ── Micrófono: solo se mide el volumen ──
let flujo, analiza, muestras, fondo = 0, calibra = 0, medidas = [];
async function abreMicro() {
  if (analiza) return true;
  try {
    flujo = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: false, autoGainControl: false } });
    analiza = audio.createAnalyser(); analiza.fftSize = 1024; muestras = new Float32Array(1024);
    audio.createMediaStreamSource(flujo).connect(analiza); return true;
  } catch { return false; }
}
const cierraMicro = () => { flujo?.getTracks().forEach(t => t.stop()); flujo = analiza = null; };
function volumen() {
  analiza.getFloatTimeDomainData(muestras);
  let s = 0; for (const v of muestras) s += v * v;
  return Math.sqrt(s / muestras.length);
}

// ── Los tesoros: r radio, ruido cuánto suena, vale puntos, voz lo que hace si se le menea ──
const COSAS = [
  { n: 'moneda', ruido: 1, vale: 10, r: .9 },
  { n: 'corona', ruido: 1.2, vale: 30, r: 1 },
  { n: 'copa', ruido: 1.5, vale: 40, r: 1 },
  { n: 'pato', ruido: 1.9, vale: 70, r: 1.05, voz: () => { tono(700, 1300, .12, 'square', .12); tono(1300, 600, .16, 'square', .1, .13); } },
  { n: 'campana', ruido: 2.4, vale: 100, r: 1.1, voz: () => { tono(880, 870, .5, 'triangle', .22); tono(1320, 1310, .4, 'sine', .12); } },
  { n: 'platos', ruido: 2.7, vale: 130, r: 1.2, voz: () => [1900, 2500, 1600].forEach((f, i) => tono(f, f * .8, .1, 'triangle', .14, i * .05)) },
  { n: 'gallina', ruido: 3, vale: 180, r: 1.2, voz: () => [0, .11, .22].forEach((t, i) => tono(i < 2 ? 520 : 760, i < 2 ? 380 : 420, .1, 'sawtooth', .14, t)) },
];

// ── Partida ──
let W, H, U, estado = 'quieto', grupo = false, conMicro = false, ruido = 0, pendiente = 0, silencio = 0, saco = 0, robadas = 0, tiempo = 60, cosas = [], agarre = null, aviso = 0, ronquido = 0, susto = 0, escucha = 0;
// Cada ruido se ve: una onda que sale de donde suena y viaja hasta el monstruo
let ondas = [], tras = 0;
const dedo = { x: 0, y: 0, visto: false };
const suma = (x, de) => {
  if (estado !== 'juego') return;
  pendiente += x * (1 + robadas * .07); silencio = 0; tras += x;
  const ahora = performance.now();
  if (tras > .035 && (!ondas.length || ahora - ondas.at(-1).t > 260)) { tras = 0; ondas.push({ t: ahora, ...(de ? { x: de.x, y: de.y } : { x: W / 2, y: H * .9 }) }); }
};
const zona = () => ({ arriba: H * .47, abajo: H * .68, sx: W / 2, sy: H - 110, sr: U * 1.7 });

function nueva() {
  const max = Math.min(COSAS.length, 3 + Math.floor(robadas * .8)), min = Math.max(0, max - 4), z = zona();
  const t = COSAS[robadas === 2 ? 3 : min + Math.floor(Math.random() * (max - min))];
  // el hueco más despejado de unos cuantos al azar
  let mejor, lejos = -1;
  for (let i = 0; i < 14; i++) {
    const x = U * 1.4 + Math.random() * (W - U * 2.8), y = z.arriba + Math.random() * (z.abajo - z.arriba);
    const d = Math.min(1e9, ...cosas.map(o => Math.hypot(o.x - x, o.y - y)));
    if (d > lejos) { lejos = d; mejor = { x, y }; }
  }
  cosas.push({ ...t, ...mejor, r: t.r * U, tocada: 0, voz_: 0 });
}
function empieza() {
  ruido = pendiente = silencio = saco = robadas = aviso = susto = 0; tiempo = 60; cosas = []; agarre = null;
  for (let i = 0; i < 3; i++) nueva();
  estado = conMicro ? 'calibra' : 'juego'; calibra = 2; medidas = [];
  for (const s of ['#inicio', '#fin', '#turno']) $(s).hidden = true;
  $('#mandos').hidden = false; $('#plantarse').hidden = grupo;
  di(conMicro ? 'Silencio un momento, que escucho la sala…' : 'Arrastra despacio hasta el saco.');
}
async function juega(enGrupo) {
  grupo = enGrupo; enciende();
  const quiere = $('#micro').checked;
  $('#solo').disabled = $('#grupo').disabled = true;
  conMicro = quiere && await abreMicro();
  if (!quiere) cierraMicro();
  $('#solo').disabled = $('#grupo').disabled = false;
  empieza();
  if (quiere && !conMicro) di('Sin micrófono: aquí solo cuentan tus dedos.');
}
let puntos = 0, modoMsg = '';
function acaba(como) {
  estado = como === 'despierta' ? 'susto' : 'fin'; agarre = null; $('#mandos').hidden = true; $('#turno').hidden = true;
  puntos = como === 'despierta' ? 0 : saco;
  const record = lee();
  if (puntos > record) guarda(puntos);
  let titulo, detalle;
  if (como === 'despierta') {
    titulo = '¡SE HA DESPERTADO!';
    detalle = grupo ? 'Quien tiene el móvil, pierde.' : saco ? `Adiós a tus ${saco} monedas. Tu récord: ${record}.` : 'Ni una moneda te has llevado.';
    susto = 0; vibra([120, 60, 300]); tono(160, 55, 1.2, 'sawtooth', .4); tono(240, 70, 1, 'square', .2, .05);
    setTimeout(() => { if (estado === 'susto') $('#fin').hidden = false; }, 1400);
  } else {
    titulo = como === 'amanece' ? 'Amanece. ¡Te escapas!' : '¡Te escapas!';
    detalle = `Te llevas ${saco} monedas en ${robadas} ${robadas === 1 ? 'tesoro' : 'tesoros'}. ${saco > record ? '¡Récord!' : `Tu récord: ${record}.`}`;
    [523, 659, 784].forEach((f, i) => tono(f, f, .18, 'triangle', .18, i * .12)); $('#fin').hidden = false;
  }
  modoMsg = grupo ? `Hemos robado ${robadas} tesoros antes de despertar al monstruo.` : como === 'despierta' ? `He despertado al monstruo con ${saco} monedas en el saco.` : `Le he robado ${saco} monedas al monstruo sin despertarlo.`;
  $('#titulo').textContent = titulo; $('#detalle').textContent = detalle; $('#comparte').textContent = 'Compartir puntuación';
}
const di = t => { if ($('#frase').textContent !== t) $('#frase').textContent = t; };

$('#solo').onclick = () => juega(false);
$('#grupo').onclick = () => juega(true);
$('#otra').onclick = () => { enciende(); empieza(); };
$('#cambia').onclick = () => { $('#fin').hidden = true; $('#inicio').hidden = false; estado = 'quieto'; ruido = 0; cierraMicro(); };
$('#plantarse').onclick = () => { if (estado === 'juego') acaba('plantado'); };
$('#sigo').onclick = () => { $('#turno').hidden = true; estado = 'juego'; sordo = performance.now() + 700; };
$('#sonido').onclick = e => { mudo = !mudo; e.currentTarget.setAttribute('aria-pressed', !mudo); };
$('#comparte').onclick = async e => {
  const boton = e.currentTarget, url = location.href.split(/[?#]/)[0], text = modoMsg + ' ¿Te atreves?';
  if (navigator.share) { try { await navigator.share({ text, url }); return; } catch (x) { if (x.name === 'AbortError') return; } }
  try { await navigator.clipboard.writeText(`${text}\n${url}`); boton.textContent = 'Copiado'; } catch { prompt('Copia:', `${text} ${url}`); }
};
// Al irse de la página se suelta el micrófono; al volver se empieza de nuevo
document.addEventListener('visibilitychange', () => { if (!document.hidden) return; cierraMicro(); estado = 'quieto'; $('#mandos').hidden = true; $('#turno').hidden = true; $('#fin').hidden = true; $('#inicio').hidden = false; });

// ── El dedo ──
lienzo.addEventListener('pointerdown', e => {
  Object.assign(dedo, { x: e.clientX, y: e.clientY, visto: true });
  if (estado !== 'juego' || agarre) return;
  const o = cosas.findLast(o => Math.hypot(o.x - e.clientX, o.y - e.clientY) < o.r + 16);
  if (!o) return;
  agarre = { o, id: e.pointerId, dx: o.x - e.clientX, dy: o.y - e.clientY, t: e.timeStamp };
  try { lienzo.setPointerCapture(e.pointerId); } catch {}
});
lienzo.addEventListener('pointermove', e => {
  Object.assign(dedo, { x: e.clientX, y: e.clientY, visto: true });
  if (!agarre || e.pointerId !== agarre.id || estado !== 'juego') return;
  const o = agarre.o, x = Math.max(o.r, Math.min(W - o.r, e.clientX + agarre.dx)), y = Math.max(H * .4, Math.min(H - o.r, e.clientY + agarre.dy));
  const d = Math.hypot(x - o.x, y - o.y) / H, dt = Math.max(.008, (e.timeStamp - agarre.t) / 1000), v = d / dt;
  agarre.t = e.timeStamp; o.x = x; o.y = y;
  if (v > .22) {   // por debajo de esto, silencio
    suma(Math.min(d, .05) * (1 - .22 / v) * o.ruido * 1.3, o);
    if (o.voz && v > .4 && e.timeStamp > o.voz_) { o.voz_ = e.timeStamp + 600; o.voz(); suma(.05 * o.ruido, o); }
  }
  for (const p of cosas) {
    if (p === o) continue;
    const dx = p.x - o.x, dy = p.y - o.y, sep = Math.hypot(dx, dy) || 1, junto = (p.r + o.r) * .85;
    if (sep >= junto) continue;
    p.x = Math.max(p.r, Math.min(W - p.r, o.x + dx / sep * junto)); p.y = Math.max(H * .42, Math.min(H * .72, o.y + dy / sep * junto));
    if (e.timeStamp > p.tocada) { p.tocada = e.timeStamp + 500; suma(.07 * p.ruido, p); if (p.voz) p.voz(); else tono(1200, 900, .1, 'triangle', .15); vibra(20); }
  }
});
const suelta = e => {
  if (!agarre || e.pointerId !== agarre.id) return;
  const o = agarre.o, z = zona(); agarre = null;
  if (estado !== 'juego' || e.type === 'pointercancel' || Math.hypot(o.x - z.sx, o.y - z.sy) > z.sr + o.r * .5) return;
  cosas.splice(cosas.indexOf(o), 1); saco += o.vale; robadas++; nueva(); vibra(30);
  tono(660, 990, .14, 'sine', .14);
  if (grupo) { estado = 'turno'; $('#turno').hidden = false; }
};
lienzo.addEventListener('pointerup', suelta); lienzo.addEventListener('pointercancel', suelta);

// ── Dibujo ──
const bola = (x, y, rx, ry, color, giro = 0) => { c.fillStyle = color; c.beginPath(); c.ellipse(x, y, rx, ry, giro, 0, 7); c.fill(); };
const forma = (color, p) => { c.fillStyle = color; c.beginPath(); p.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath(); c.fill(); };
const raya = (color, g, f) => { c.strokeStyle = color; c.lineWidth = g; c.lineCap = 'round'; c.beginPath(); f(); c.stroke(); };
function cosa(o) {
  const r = o.r; c.save(); c.translate(o.x, o.y);
  bola(0, r * .8, r * .9, r * .2, '#0009');
  if (window.Cueva3D) { c.shadowColor = '#ffb347'; c.shadowBlur = 22; }
  if (o.n === 'moneda') { bola(0, 0, r * .8, r * .8, '#e0a526'); bola(0, 0, r * .6, r * .6, '#ffd66b'); raya('#a8740f', 4, () => { c.moveTo(0, -r * .3); c.lineTo(0, r * .3); }); }
  if (o.n === 'corona') { forma('#ffd66b', [[-r, r * .6], [-r, -r * .6], [-r * .45, 0], [0, -r * .8], [r * .45, 0], [r, -r * .6], [r, r * .6]]); bola(0, r * .25, r * .18, r * .18, '#e5484d'); }
  if (o.n === 'copa') { c.fillStyle = '#cfd8e6'; c.beginPath(); c.arc(0, -r * .35, r * .7, 0, Math.PI); c.fill(); c.fillRect(-r * .12, r * .2, r * .24, r * .5); c.fillRect(-r * .5, r * .65, r, r * .2); bola(0, -r * .35, r * .7, r * .16, '#8e2f56'); }
  if (o.n === 'pato') { bola(0, r * .25, r * .9, r * .55, '#ffe04d'); bola(r * .3, -r * .35, r * .48, r * .48, '#ffe04d'); forma('#ff8a2a', [[r * .65, -r * .4], [r * 1.15, -r * .25], [r * .65, -r * .1]]); bola(r * .42, -r * .46, r * .08, r * .08, '#222'); }
  if (o.n === 'campana') { c.fillStyle = '#d99a2b'; c.beginPath(); c.moveTo(-r, r * .55); c.quadraticCurveTo(-r * .55, r * .3, -r * .55, -r * .2); c.arc(0, -r * .2, r * .55, Math.PI, 0); c.quadraticCurveTo(r * .55, r * .3, r, r * .55); c.fill(); bola(0, r * .7, r * .18, r * .18, '#8a5a10'); bola(0, -r * .85, r * .16, r * .16, '#8a5a10'); }
  if (o.n === 'platos') for (let i = 0; i < 5; i++) { const x = (i % 2 ? 1 : -1) * r * .08, y = r * .55 - i * r * .28; bola(x, y, r, r * .24, '#f4f1ea'); raya('#3d6fd1', 2.5, () => c.ellipse(x, y, r * .7, r * .13, 0, 0, 7)); }
  if (o.n === 'gallina') { bola(-r * .1, r * .2, r * .8, r * .62, '#fff7ea'); bola(r * .42, -r * .4, r * .4, r * .42, '#fff7ea'); forma('#fff7ea', [[-r * .7, r * .1], [-r * 1.15, -r * .55], [-r * .3, -r * .2]]); for (const [x, y] of [[.3, -.82], [.48, -.88], [.64, -.78]]) bola(r * x, r * y, r * .12, r * .12, '#e5484d'); forma('#ff9f1c', [[r * .75, -r * .45], [r * 1.12, -r * .34], [r * .75, -r * .22]]); bola(r * .52, -r * .48, r * .07, r * .07, '#222'); raya('#ff9f1c', 3, () => { c.moveTo(-r * .2, r * .75); c.lineTo(-r * .2, r); c.moveTo(r * .2, r * .75); c.lineTo(r * .2, r); }); }
  c.restore();
}
function bicho(t) {
  const x = W / 2, y = H * .35, a = Math.min(W * .34, H * .17), despierto = estado === 'susto';
  const n = despierto ? 3 : aviso, resp = calma ? 0 : Math.sin(t / (n ? 420 : 800)) * .035;
  susto = despierto ? Math.min(1, susto + .06) : 0;
  c.save(); c.translate(x + (despierto && !calma && susto < 1 ? (Math.random() - .5) * 14 : 0), y); const k = 1 + susto * .22; c.scale(k, k * (1 + resp));
  const piel = despierto ? '#d9567a' : '#7b5cc4', sombra = despierto ? '#a93a5a' : '#5a3f9b';
  for (const s of [-1, 1]) forma('#e9dcc0', [[s * a * .35, -a * .55], [s * a * .78, -a * .98], [s * a * .68, -a * .38]]);
  bola(0, 0, a, a * .78, piel); bola(0, a * .28, a * .7, a * .42, sombra);
  // la zarpa: cuando se rasca, se la lleva a la cabeza
  const rasca = n >= 2 && !despierto;
  const px = rasca ? a * .72 : a * .62, py = rasca ? -a * .35 + Math.sin(t / 45) * a * .08 : a * .55;
  bola(px, py, a * .2, a * .16, piel); bola(-a * .62, a * .55, a * .2, a * .16, piel);
  for (const s of [-1, 1]) {
    const ex = s * a * .36, ey = -a * .18, abre = despierto ? 1 : s > 0 && n >= 3 ? .35 : 0;
    if (abre) { bola(ex, ey, a * .2, a * .2 * abre + a * .02 * susto, '#fff'); bola(ex, ey, a * .07, a * .07 * Math.min(1, abre * 2), '#171226'); }
    else raya('#2b1c4f', 5, () => c.arc(ex, ey - a * .06, a * .17, .5, 2.64));
  }
  const boca = despierto ? a * .34 : a * .06 + (n ? 0 : Math.max(0, Math.sin(t / 800)) * a * .05);
  bola(n === 1 ? Math.sin(t / 90) * a * .06 : 0, a * .26, a * (despierto ? .48 : .2), boca, '#2b1c4f');
  for (const s of [-1, 1]) forma('#fff', [[s * a * .14, a * .26 - boca], [s * a * .24, a * .26 - boca], [s * a * .19, a * .26 - boca + a * .12]]);
  c.restore();
  c.fillStyle = '#fff'; c.textAlign = 'center';
  if (despierto) { c.font = `900 ${a * .42}px system-ui`; c.fillText('¡¡BUUU!!', x, y - a * .95); }
  else if (!n) for (let i = 0; i < 3; i++) { const p = calma ? i / 3 : (t / 3000 + i / 3) % 1; c.globalAlpha = 1 - p; c.font = `700 ${12 + p * 18}px system-ui`; c.fillText('z', x + a * .75 + p * a * .3, y - a * .5 - p * a * .6); c.globalAlpha = 1; }
}
function onda(ahora) {
  ondas = ondas.filter(o => ahora - o.t < 900);
  for (const o of ondas) {
    const p = (ahora - o.t) / 900, x = o.x + (W / 2 - o.x) * p, y = o.y + (H * .24 - o.y) * p;
    c.strokeStyle = `rgba(150,215,255,${(1 - p) * .8})`; c.lineWidth = 3;
    for (const k of [0, 14]) { c.beginPath(); c.arc(o.x, o.y, 20 + p * H * .45 + k, Math.atan2(H * .24 - o.y, W / 2 - o.x) - .55, Math.atan2(H * .24 - o.y, W / 2 - o.x) + .55); c.stroke(); }
    bola(x, y, 7 * (1 - p) + 2, 7 * (1 - p) + 2, `rgba(190,230,255,${1 - p})`);
  }
}
function plano(t) {
  c.fillStyle = '#171226'; c.fillRect(0, 0, W, H);
  bola(W / 2, H * .48, W * .9, H * .34, '#241b3c'); bola(W / 2, H * .66, W * .85, H * .2, '#3a2c4d');
  const azar = n => Math.abs(Math.sin(n * 127.1) * 43758.5) % 1;
  for (let i = 1; i <= 40; i++) bola(azar(i) * W, H * .53 + azar(i + 99) * H * .2, 6 + i % 4, 3 + i % 2, i % 3 ? '#8a6a2e' : '#b58a34');
  bicho(t);
}
function pinta(t) {
  const cueva = window.Cueva3D;
  if (cueva) {
    // El farolillo va con lo que se arrastra; si no, ronda por el tesoro
    const z = zona(), lx = agarre ? agarre.o.x : dedo.visto ? dedo.x : W / 2 + Math.sin(t / 1700) * W * .3, ly = agarre ? agarre.o.y - 40 : dedo.visto ? dedo.y - 40 : z.arriba + Math.sin(t / 1100) * 30;
    cueva.pinta(t, { dedo: { x: lx, y: ly }, aviso, despierto: estado === 'susto' });
    c.clearRect(0, 0, W, H);
    c.textAlign = 'center'; c.fillStyle = '#fff';
    if (estado === 'susto') { c.font = `900 ${W * .17}px system-ui`; c.fillText('¡¡BUUU!!', W / 2, H * .46); }
    else if (!aviso) for (let i = 0; i < 3; i++) { const p = calma ? i / 3 : (t / 3000 + i / 3) % 1; c.globalAlpha = 1 - p; c.font = `700 ${12 + p * 18}px system-ui`; c.fillText('z', W * .66 + p * 30, H * .36 - p * 60); c.globalAlpha = 1; }
  } else plano(t);
  onda(performance.now());
  if (estado === 'juego' || estado === 'calibra' || estado === 'turno') {
    const z = zona(), r = z.sr, sobre = agarre && Math.hypot(agarre.o.x - z.sx, agarre.o.y - z.sy) < r + agarre.o.r * .5;
    bola(z.sx, z.sy + r * .15, r * (sobre ? 1.15 : 1), r * .72, '#b98a55'); bola(z.sx, z.sy - r * .4, r * .7, r * .2, '#3b2814');
    c.fillStyle = '#3b2814'; c.textAlign = 'center'; c.font = `800 ${U * .7}px system-ui`; c.fillText(saco || 'saco', z.sx, z.sy + r * .42);
    cosas.filter(o => o !== agarre?.o).forEach(cosa); if (agarre) cosa(agarre.o);
  }
}

// ── El reloj ──
let antes = 0;
function paso(t) {
  const dt = Math.min(.05, (t - antes) / 1000 || 0); antes = t;
  if (analiza && (estado === 'calibra' || estado === 'juego')) {
    const v = volumen(), oye = performance.now() > sordo;
    if (estado === 'calibra') { if (oye) medidas.push(v); }
    else { const sobra = oye ? v - fondo * 1.6 - .012 : 0; escucha = sobra > 0; if (sobra > 0) suma(Math.min(.8, sobra * 5) * dt); }
  } else escucha = 0;
  if (estado === 'calibra' && (calibra -= dt) <= 0) { medidas.sort((a, b) => a - b); fondo = medidas[medidas.length >> 1] || 0; estado = 'juego'; di('¡Ya! Arrastra despacio hasta el saco.'); }
  if (estado === 'juego') {
    const sube = Math.min(pendiente, dt * .7); pendiente -= sube; ruido += sube; silencio += dt;   // nunca salta de golpe: siempre da tiempo a ver el aviso
    if (silencio > .5 && pendiente <= 0) ruido = Math.max(0, ruido - dt * .08);
    // Para bajar de aviso hay que calmarse de verdad: si no, el propio ronquido lo dispararía una y otra vez
    const nivel = x => x > .82 ? 3 : x > .62 ? 2 : x > .4 ? 1 : 0, alto = nivel(ruido), n = alto >= aviso ? alto : Math.min(aviso, nivel(ruido + .1));
    if (n !== aviso) {
      if (n > aviso) { if (n === 1) { tono(90, 190, .3, 'sawtooth', .15); tono(200, 80, .35, 'sawtooth', .12, .3); } if (n === 2) [0, .09, .18].forEach(d => tono(300, 180, .06, 'square', .08, d)); if (n === 3) { tono(140, 210, .4, 'triangle', .25); vibra(80); } }
      aviso = n; di(['Vuelve a dormirse…', 'Ha roncado raro…', 'Se está rascando. Cuidado.', '¡Un ojo! Quieto y callado.'][n]);
    }
    if (!aviso && (ronquido -= dt) <= 0) { ronquido = 4.5; tono(70, 110, .7, 'triangle', .1); }
    if (!grupo && (tiempo -= dt) <= 0) acaba('amanece');
    if (ruido >= 1) acaba('despierta');
  }
  const b = $('#barra i'); b.style.width = Math.min(100, ruido * 100) + '%'; b.style.background = ruido > .82 ? '#ff5d5d' : ruido > .4 ? '#ffd66b' : '#7fe0a0';
  $('#barra').setAttribute('aria-valuenow', Math.round(ruido * 100));
  const marca = estado === 'juego' || estado === 'turno' ? (grupo ? `${robadas} robados` : `${Math.ceil(tiempo)} s`) + (escucha ? ' · ¡te oigo!' : '') : '';
  if ($('#marca').textContent !== marca) $('#marca').textContent = marca;
  pinta(t); requestAnimationFrame(paso);
}
const mide = () => { const q = Math.min(2, devicePixelRatio || 1); W = lienzo.clientWidth; H = lienzo.clientHeight; lienzo.width = W * q; lienzo.height = H * q; c.setTransform(q, 0, 0, q, 0, 0); U = Math.min(W / 13, H / 24, 36);
  cosas.forEach(o => { o.x = Math.min(o.x, W - o.r); o.y = Math.min(o.y, H * .68); }); };
addEventListener('resize', mide); mide(); requestAnimationFrame(paso);
})();
