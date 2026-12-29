// El juego: el dedo, las rondas, la cámara lenta, el veredicto y los aplausos. La física está en truco.js.
import { Truco, MESA, RAPIDO, LLEGA } from './truco.js';
import { RONDAS } from './cosas.js';
import { Escena } from './escena.js';
import { VELAS, sitioVela, figura } from './figuras.js';
import { cosa } from './cosas.js';
import { Oido } from './sonido.js';
const { hypot, min, max, abs, sin, PI, round, floor } = Math, $ = q => document.getElementById(q), op = new URLSearchParams(location.search);
const cv = $('escena'), movil = matchMedia('(pointer:coarse)').matches, calma = matchMedia('(prefers-reduced-motion:reduce)').matches, son = new Oido();
const PIDE = [ // lo que se dice al empezar cada ronda
  'Coge el mantel por delante y tira hacia ti, de golpe.', 'La mesa para dos. Sin pensarlo.', 'Copas llenas. Más seco todavía.', 'Diez pisos de loza. Que no se enteren.', 'Que no se apague ni una vela.', 'Chist. Está dormido.'];
const BIEN = ['Ni una gota.', 'La mesa sigue puesta.', 'Siete copas en pie.', 'La torre no se ha enterado.', 'Pide un deseo.', 'Ha abierto un ojo. Nada más.'];
let E, T, ronda = 0, fase = 'nada', reloj = 0, dedo = null, puntos = 2500, lento = 0, calidad = 1, fallos = Array(6).fill(0), W, H, escala = 1, meta = 1, veredicto = null, prisa = 1, tocado = false, mudo = 0, caido = 0, primera = true;
const frase = t => { if ($('frase').textContent != t) $('frase').textContent = t; };
const vibra = q => { try { navigator.vibrate?.(q); } catch { } };

// ---------- la ronda ----------
function empieza(i, otra = false) {
  if (i != ronda || !otra || primera) E.visteTela(i); else E.limpia(); primera = false; ronda = i; T = new Truco(i, puntos); E.vacia(); T.echa(); fase = 'pone'; reloj = 0; veredicto = null; dedo = null; escala = meta = 1; caido = 0; prisa = otra ? 1.35 : 1; mudo = 0; son.redoble(false);
  $('otra').hidden = $('sigue').hidden = $('fin').hidden = true; $('trazo').style.opacity = 0; document.body.classList.remove('tira'); frase(otra ? '' : `${i + 1}. ${RONDAS[i].nombre}`); E.bamboleo = 0; E.tela.visible = true; son.golpe(600, .5, .5, .35);
  T.avisa = (que, b, L) => {
    if (que == 'rompe') { E.rompe(b, L); son.rompe(b.dato.son); vibra(30); } else if (que == 'plasta') { E.plasta(b); son.plof(); vibra(60); for (let v = 0; v < 5; v++) { const c = cosa('vela'), a = v * 1.3, q = T.W.pon(c.f, [b.p[0] + .1 * Math.cos(a), .16, b.p[2] + .1 * Math.sin(a)], { mu: .4, bota: .3, dato: c }); q.v = [Math.cos(a) * .8, 1.1, Math.sin(a) * .8]; q.w = [a * 4, 3, 7]; q.orden = v; const g = figura(q); g.b = q; g.children[0].llama.visible = false; E.restos.add(g); } } else if (que == 'huye') { E.huye(b); son.bufa(); }
    desastre();
  };
}
const desastre = () => { if (!caido++) { if (fase == 'coge' || !T.tiron) meta = calma ? 1 : .3; son.redoble(false); } };

// Las cosas bajan de una en una y se posan: la mesa se pone sola
let cola = [];
function poniendo(dt) {
  if (reloj < LLEGA * .82) return; const R = T.R.cosas; if (!cola.length && T.cosas.length < R.length) cola = R.map((_, i) => i);
  while (cola.length) { const i = cola.shift(), b = T.pon(i), ap = R[i].sobre != null || R.some(o => o.sobre === i); b.quieto = true; b.baja = LLEGA * .82 + (ap ? .055 : .085) * i; b.alto = .5 + .12 * (i % 3); E.mete(b); b.g.visible = false; }
  let quedan = 0; for (const b of T.cosas) { if (!b.quieto) continue; const q = (reloj - b.baja) / .36; if (q < 0) { quedan++; b.g.visible = false; continue; } b.g.visible = true; const s = min(1, q); b.p = [b.sitio[0], b.sitio[1] + b.alto * (1 - s) ** 2, b.sitio[2]]; if (s == 1) { b.quieto = false; b.v = [0, 0, 0]; son.toca(b.dato.son, .55, 1); } else quedan++; }
  if (!quedan && reloj > max(...T.cosas.map(b => b.baja)) + .62) { fase = 'listo'; reloj = 0; prisa = 1; T.partida = T.cosas.map(b => [...b.p]); frase(PIDE[ronda]); }
}

// ---------- el dedo ----------
const metros = d => { const k = E.px, b = d.b || 0; return [d.x * k, d.y < 0 ? -d.y * k * 1.25 : 0, max(0, d.y) * k * 1.7]; }; // hacia abajo en la pantalla es hacia ti; hacia arriba, hacia arriba
function borde(x, y) { // el punto del borde más cercano al dedo: delante o a los lados, nunca detrás
  const t = T.t, o = {}; let m = 1e9, k = -1; for (let i = 0; i < t.N; i++) { const c = i % t.cols, j = i / t.cols | 0; if (j != t.rows - 1 && !((c == 0 || c == t.cols - 1) && j > t.rows * .2)) continue; E.pantalla([t.x[i * 3], t.x[i * 3 + 1], t.x[i * 3 + 2]], o); const d = hypot(o.x - x, (o.y - y) * (o.y < y ? .5 : 1)) * (j == t.rows - 1 ? .8 : 1); if (d < m) { m = d; k = i; } } return m < max(130, H * .22) ? k : -1;
}
cv.addEventListener('pointerdown', e => {
  son.abre(); tocado = true; if (dedo || fase != 'listo') return; const k = borde(e.clientX, e.clientY); if (k < 0) return; e.preventDefault(); try { cv.setPointerCapture(e.pointerId); } catch { }
  T.agarra(k); dedo = { id: e.pointerId, x: e.clientX, y: e.clientY, L: [[e.timeStamp, 0, 0]], pico: 0, v: null, desde: 0 }; fase = 'coge'; reloj = 0; son.redoble(true); vibra(8); document.body.classList.add('tira'); $('trazo').style.opacity = 0;
});
cv.addEventListener('pointermove', e => { if (!dedo || e.pointerId != dedo.id) return; for (const c of e.getCoalescedEvents?.().length ? e.getCoalescedEvents() : [e]) apunta(c.timeStamp, c.clientX - dedo.x, c.clientY - dedo.y); });
function apunta(t, x, y) { // va midiendo el tirón: la velocidad de los últimos 45 ms
  const L = dedo.L, u = L[L.length - 1]; if (t <= u[0]) { u[1] = x; u[2] = y; } else L.push([t, x, y]); let a = L[0]; for (let i = L.length - 2; i >= 0; i--) { a = L[i]; if (t - a[0] >= 45) break; } const dt = max(16, t - a[0]) / 1000, p = metros({ x, y }), q = metros({ x: a[1], y: a[2] }), v = p.map((m, i) => (m - q[i]) / dt), s = hypot(...v), lejos = hypot(...p);
  T.lleva(p); if (s > dedo.pico && lejos > .05) { dedo.pico = s; dedo.v = v; } if (dedo.pico > RAPIDO && !dedo.desde) dedo.desde = t; if (dedo.desde && (t - dedo.desde > 40 || lejos > .5)) lanza();
}
function lanza() { // desde aquí va sola, con la fuerza que llevaba
  if (!T.mano || T.mano.lanzada) return; const k = min(1, 10 / dedo.pico); T.lanza(dedo.v.map(a => a * k)); son.redoble(false); son.tiron(dedo.pico); vibra(18); fase = 'tiron'; reloj = 0; meta = calma ? .5 : .15; escala = calma ? .5 : .34; frase(''); traza();
}
function suelta(e) { if (!dedo || e && e.pointerId != dedo.id) return; if (dedo.desde && T.mano && !T.mano.lanzada) lanza(); else if (fase == 'coge') { T.suelta(); son.redoble(false); fase = 'cae'; reloj = 0; traza(); } if (fase != 'coge') { dedo = { ...dedo, id: null }; setTimeout(() => { dedo = null; }, 0); } document.body.classList.remove('tira'); }
for (const t of ['pointerup', 'pointercancel']) cv.addEventListener(t, suelta);
const traza = () => { const L = dedo.L; if (L.length > 1) { $('trazo').firstElementChild.setAttribute('d', 'M' + L.map(p => `${(p[1] + dedo.x).toFixed(1)} ${(p[2] + dedo.y).toFixed(1)}`).join('L')); $('trazo').style.opacity = .85; } ultimo = { pico: dedo.pico, v: dedo.v }; };
let ultimo = { pico: 0, v: null };

// ---------- qué ha pasado ----------
const NUM = n => n.toFixed(1).replace('.', ',');
function porque() { // al fallar, por qué
  const { pico, v } = ultimo, n = T.cosas.length, q = T.cuenta(), resto = q && n > 1 ? ` ${q == 1 ? 'Queda una cosa' : `Quedan ${q}`} de ${n}.` : ''; if (v && v[1] > hypot(v[0], v[2]) * .7) return `Hacia arriba no: lo levantas todo. Tira ${movil ? 'hacia abajo' : 'hacia ti'}.` + resto;
  const nec = [2.4, 3, 5, 4.4, 5, 3.6][ronda]; if (pico < nec) return (pico < 1.6 ? 'Muy despacio: el mantel se lo lleva todo.' : `${q * 2 >= n ? 'Casi. ' : ''}A ${NUM(pico)} metros por segundo no llega: más seco.`) + resto; return (v && abs(v[0]) > abs(v[2]) * .5 ? 'De lado hay más mantel que sacar. Tira hacia ti.' : 'Por poco. Otra vez, y sin temblar.') + resto;
}
function juzga(bien) {
  veredicto = bien; fase = 'visto'; reloj = 0; meta = 1; $('otra').hidden = false; $('otra').classList.toggle('oro', !bien);
  if (bien) { mudo = 1.0; E.publico.forEach(() => 0); $('sigue').hidden = false; $('sigue').textContent = ronda < 5 ? 'Siguiente' : 'Saludar'; $('sigue').classList.add('oro'); const g = T.cosas.find(b => b.dato.id == 'gato'); if (g) setTimeout(() => { if (g.g) g.g.ojo = true; setTimeout(() => { if (g.g) g.g.ojo = false; }, 1700); }, 350); frase(''); }
  else { fallos[ronda]++; frase(porque()); son.ooh(.9); setTimeout(() => son.risas(), 900); if (fallos[ronda] >= 3) { $('sigue').hidden = false; $('sigue').textContent = 'Saltar'; $('sigue').classList.remove('oro'); } }
}
$('otra').onclick = () => { son.abre(); empieza(ronda, true); };
$('sigue').onclick = () => { son.abre(); if (veredicto) hechas.add(ronda); ronda < 5 ? empieza(ronda + 1) : acaba(); };
const hechas = new Set();
function acaba() { fase = 'fin'; $('otra').hidden = $('sigue').hidden = true; $('trazo').style.opacity = 0; const f = fallos.reduce((a, b) => a + b, 0), n = hechas.size; frase('Y el público, en pie.'); $('cuenta').textContent = n < 6 ? `${n} de 6 trucos. El resto, otro día.` : f ? `Seis trucos. ${f == 1 ? 'Una mesa' : f + ' mesas'} por el suelo.` : 'Seis trucos y ni un plato roto.'; $('fin').hidden = false; son.chan(); setTimeout(() => son.aplauso(1), 500); E.bamboleo = 1; layout(); }
$('repite').onclick = () => { fallos.fill(0); hechas.clear(); empieza(0); layout(); };

// ---------- cada fotograma ----------
let sobra = 0;
function paso(real) { // real: segundos de reloj
  escala += (meta - escala) * min(1, real * (meta < escala ? 30 : 3.2)); const dt = real * escala * prisa; sobra += dt * 600; const n = min(24, floor(sobra)); sobra = min(6, sobra - n); reloj += fase == 'pone' ? n / 600 : real; const t = T.t;
  if (fase == 'pone') { poniendo(dt); }
  const quieta = (fase == 'listo' && reloj > 1) || fase == 'fin' && reloj > 3; if (n && !(quieta && T.quieto() && !dedo)) { const a = performance.now(); T.avanza(n); lento += ((performance.now() - a) / n * 10 - lento) * .04; }
  let v = 0; if (T.mano) v = T.mano.lanzada ? hypot(...T.mano.v) * escala : min(2, dedo?.pico || 0) * .3; son.sigue(fase == 'pone' && reloj < 1 ? 2.2 : v * .6, 0, 0, 0, [1500, .8]);
  // golpes
  for (const g of T.W.golpes) { if (g.a.trozo) { if (g.v > .7 && Math.random() < .5) son.toca('loza', g.v * .5, .55 + Math.random() * .4); } else if (g.a.dato && fase != 'pone') son.toca(g.a.dato.son == 'blando' && g.b ? g.b.dato?.son || 'blando' : g.a.dato.son, g.v * (g.suelo ? 1 : .8), g.a.f.radio > .12 ? 1.2 : 1); } T.W.golpes.length = 0;
  if ((fase == 'tiron' || fase == 'coge' || fase == 'cae') && !caido && T.cosas.some(b => !b.roto && b.p[1] < MESA.y - .06)) desastre(); if (caido && meta < 1 && fase != 'tiron' && (caido += real) > 2) meta = 1;
  if ((fase == 'tiron' && reloj > .9 || fase == 'cae' && caido) && $('otra').hidden) { $('otra').hidden = false; $('otra').classList.remove('oro'); }
  if (fase == 'tiron') { if (!T.sale && T.mantelFuera()) T.sale = reloj; if (T.fuera == null && T.mantelFuera()) T.fuera = T.edad; const d = T.fuera != null ? T.edad - T.fuera : 0; if (T.fuera != null && d > .11 || reloj > 2.6) meta = 1; const calmado = d > .5 && T.quieto(); if (escala > .8 && (calmado && reloj > 1.6 || reloj > 5.5)) juzga(T.cuenta() == T.cosas.length); else if (escala > .8 && caido && reloj > 3) juzga(false); }
  else if (fase == 'coge' && caido && reloj > 0) { if (T.cosas.every(b => T.estado(b) != 'bien')) { suelta(); } }
  else if (fase == 'cae' && reloj > .9 && (T.quieto() || reloj > 3)) { if (T.cuenta() < T.cosas.length) juzga(false); else if (T.mantelFuera()) juzga(true); else { fase = 'listo'; reloj = 0; T.W.vela = false; frase(dedoCorto() ? PIDE[ronda] : 'Con miedo no sale. De un tirón, y rápido.'); $('otra').hidden = false; $('otra').classList.remove('oro'); $('trazo').style.opacity = 0; } }
  if (mudo > 0 && fase == 'visto') { mudo -= real; if (mudo <= 0) { son.aplauso(.45 + ronda * .11); frase(BIEN[ronda]); E.bamboleo = 1; } } if (fase == 'visto' && reloj > 5) E.bamboleo *= .97;
  if (fase == 'visto' && reloj > 2.4) $('trazo').style.opacity = 0;
  E.mueve(n / 600, T.mantelFuera() && !T.t.encima ? null : t, real); if (T.t.encima || n) E.viste(t);
}
const dedoCorto = () => ultimo.pico < .25;
function layout() {
  W = innerWidth; H = innerHeight; const tumbado = H <= 560 && W >= 560, c = $('frase').getBoundingClientRect(), f = $('fin').hidden ? 0 : $('fin').getBoundingClientRect().height; E.encuadra(W, H, tumbado ? { cae: 46, l: 150, t: 8, r: W - 178, b: H - 26 } : { cae: c.top + (H > 700 ? 62 : 52), l: 0, t: c.top + (H > 700 ? 34 : 24), r: W, b: H - max(H > 700 ? (W > 700 ? 128 : 104) : 88, f + 26) }, calidad);
}
let antes = 0; function cuadro(a) { requestAnimationFrame(cuadro); if (fase == 'nada') return; const dt = min(.034, max(0, (a - antes) / 1000)); antes = a; if (!dt) return; const q = performance.now(); paso(dt); E.pinta(); const ms = performance.now() - q; gasto += (ms - gasto) * .03; if (gasto > 24 && a - bajada > 2500) { bajada = a; if (calidad > .6) { calidad *= .82; layout(); } if (lento > 9) puntos = max(1600, puntos * .8 | 0); } }
let gasto = 8, bajada = 4000, tr; addEventListener('resize', () => { clearTimeout(tr); tr = setTimeout(() => { if (E) { layout(); E.pinta(); } }, 60); });
$('sonido').onclick = () => { son.abre(); son.calla(son.on); $('sonido').setAttribute('aria-pressed', son.on); };
addEventListener('keydown', e => { if (e.metaKey || e.ctrlKey || e.altKey || e.repeat) return; son.abre(); if (e.key == 'ArrowDown' && fase == 'listo') { e.preventDefault(); tira(6.5); } });
// un tirón sin dedo: para el teclado y las pruebas
function tira(v, sube = 0, lado = 0) { if (fase != 'listo') return; const t = T.t; T.agarra((t.rows - 1) * t.cols + (t.cols >> 1)); dedo = { id: null, x: W / 2, y: H / 2, L: [[0, 0, 0]], pico: v, v: [lado * v, sube * v, v * (sube == 1 ? 0 : 1)], desde: 1 }; lanza(); dedo = null; }
document.addEventListener('visibilitychange', () => { if (document.hidden) son.c?.suspend(); else son.c?.resume(); });
cv.addEventListener('webglcontextlost', e => { e.preventDefault(); setTimeout(() => location.reload(), 300); });

try { E = new Escena(cv, movil); if (op.has('ronda')) ronda = max(0, min(5, op.get('ronda') - 1)); layout(); empieza(ronda); $('velo').classList.add('fuera'); if (!op.has('quieta')) requestAnimationFrame(cuadro); } catch (x) { console.error(x); $('velo').classList.add('fuera'); frase('Este navegador no puede con el truco: necesita WebGL 2.'); }
// ?quieta no arranca el bucle y __mago.avanza(segundos) lo mueve a mano; ?ronda=4 empieza por esa
window.__mago = { tira, empieza, acaba, layout, get T() { return T; }, get E() { return E; }, get fase() { return fase; }, get veredicto() { return veredicto; }, get gasto() { return [gasto, lento, calidad]; }, get ultimo() { return ultimo; }, avanza(s) { for (let i = 0; i < s * 60; i++) paso(1 / 60); E.pinta(); } };
