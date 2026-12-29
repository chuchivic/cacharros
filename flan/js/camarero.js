// El camarero: el dedo, los viajes, las frases y el bucle. La física del viaje está en camino.js y el dibujo en pasillo.js.
import { Viaje, VIAJES, PASO } from './camino.js';
import { Caramelo } from './caramelo.js';
import { Pasillo } from './pasillo.js';
import { Piel } from './piel.js';
import { Sonido } from './sonido.js';
const $ = s => document.querySelector(s), lim = (v, a, b) => v < a ? a : v > b ? b : v, { min, max, abs, hypot, ceil, random } = Math, q = new URLSearchParams(location.search), lienzo = $('#escena'), tactil = matchMedia('(pointer:coarse)').matches;
let esc; try { esc = new Pasillo(lienzo); } catch (e) { console.error(e); $('#no').textContent = 'Este navegador no puede dibujar los flanes. Prueba con otro más nuevo.'; $('#no').hidden = false; throw e; }
const son = new Sonido, coma = s => s.toFixed(1).replace('.', ','); let via, car, piezas = [], guindas = [], n = 0, dedo = null, tecla = 0, fin = 0, mira = 0, antesPeor = 0, dicho = '', tF = 0, marca = { abierto: 0, mejor: [] };
try { marca = { ...marca, ...JSON.parse(localStorage.getItem('flan.camarero') || '{}') }; } catch { /* sin memoria, se empieza de cero */ }
const guarda = () => { try { localStorage.setItem('flan.camarero', JSON.stringify(marca)); } catch { /* sin memoria */ } };
const frase = (f, s = 1.2, ya) => { if (f == dicho || !ya && tF > 0) return; dicho = f; tF = s; $('#frase').textContent = f; };

function sale(k) { // otro viaje, ya con los postres en la bandeja: repetir tiene que ser inmediato
  n = k; for (const p of piezas) p.piel.fuera(); for (const g of guindas) g.o.removeFromParent(); piezas = []; guindas = []; via = new Viaje(n); car = new Caramelo(via.m); fin = 0; mira = 0; antesPeor = 0; dedo = null; tF = 0; esc.camX = 0; esc.alturaV = null;
  for (const c of via.piezas) { const p = { c, peli: car.pon(c, .078), piel: new Piel(c, esc.luz, { barato: q.get('q') === '0' }) }; piezas.push(p); esc.s.add(p.piel.o); } for (let i = 0; i < 90; i++) { car.paso(.045); } for (const p of piezas) p.c.deforma(); via.piezas[0].empuja(.7, 0, 0);
  esc.monta(via.V); $('#sigue').hidden = true; $('#escalones').replaceChildren(...via.V.escalones.map(([x]) => { const i = document.createElement('i'); i.style.left = x / via.V.fin * 100 + '%'; return i; })); for (const b of document.querySelectorAll('[data-viaje]')) { b.setAttribute('aria-pressed', +b.dataset.viaje == n); b.disabled = +b.dataset.viaje > marca.abierto; }
  frase('Llévalo a la mesa: tira de la bandeja.', 1.5, true);
}
function acaba() {
  fin = 1e-6; const bien = via.nota == 'bien'; $('#sigue').textContent = bien && n + 1 < VIAJES.length ? 'Siguiente' : 'Otra vez'; $('#sigue').dataset.va = bien && n + 1 < VIAJES.length ? n + 1 : n; $('#sigue').hidden = false; dedo = null;
  if (via.estado == 'suelo') { frase(piezas.length > 1 ? 'Todo al suelo.' : 'Al suelo.', 99, true); navigator.vibrate?.(40); return; }
  if (!bien) { frase({ tarde: 'Llega, pero tarde.', falta: 'Llega medio pedido.', volcado: 'Llega hecho un cuadro.' }[via.nota], 99, true); son.plato(1.5); return; }
  const mejor = marca.mejor[n], ya = !mejor || via.t < mejor; if (ya) marca.mejor[n] = +via.t.toFixed(2); marca.abierto = max(marca.abierto, min(n + 1, VIAJES.length - 1)); guarda(); frase(`Servido en ${coma(via.t)} s.${mejor ? ya ? ' Tu mejor viaje.' : ` El mejor, ${coma(mejor)}.` : ''}`, 99, true); son.premio(3 + n); navigator.vibrate?.([12, 60, 24]);
  const c = via.piezas.at(-1), b = via.m.bola(c.c[0], c.caja[4] + 2.2, c.c[2] + .04); guindas.push({ b, o: esc.hazGuinda(), t: 0 });
}

// ---------- el dedo: la bandeja va detrás de él ----------
const xy = e => { const b = lienzo.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; };
function abajo(x, y) { if (fin) { if (via.nota != 'bien' && fin > .7) sale(n); return; } dedo = { x, y }; }
const mueve = (x, y) => { if (dedo) { dedo.x = x; dedo.y = y; } }, arriba = () => { dedo = null; };
function pide() { // a qué velocidad: cuanto más lejos el dedo de la bandeja, más deprisa
  if (dedo) { const x = (dedo.x - esc.W / 2) * esc.px + esc.camX, k = PASO.v / max(2.5, min(5.5, esc.anchoVisto + esc.camX - .5)); return abs(x) < .12 ? .0001 : x * k; } return tecla ? (pide.v = lim((pide.v || 0) + tecla * .13, -7, 7)) : (pide.v = 0, null);
}
lienzo.addEventListener('pointerdown', e => { if (e.button > 0) return; son.abre(); $('#panel').hidden = true; $('#ajustes').setAttribute('aria-expanded', false); try { lienzo.setPointerCapture(e.pointerId); } catch { /* ya se ha ido */ } abajo(...xy(e)); });
lienzo.addEventListener('pointermove', e => mueve(...xy(e))); for (const k of ['pointerup', 'pointercancel']) lienzo.addEventListener(k, arriba); lienzo.addEventListener('contextmenu', e => e.preventDefault());
addEventListener('keydown', e => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d && !e.target.closest?.('input')) { e.preventDefault(); son.abre(); tecla = d; } else if ((e.key == ' ' || e.key == 'Enter') && !e.target.closest?.('button,a')) { e.preventDefault(); if (fin) $('#sigue').click(); } }); addEventListener('keyup', e => { if (e.key.startsWith('Arrow')) tecla = 0; }); addEventListener('blur', () => { tecla = 0; arriba(); });

// ---------- lo que se dice ----------
function guia() {
  if (fin || via.estado != 'anda') return; const falta = via.V.fin - via.x, e = via.V.escalones.find(([x]) => x > via.x && x - via.x < 5.5), arr = via.piezas.filter(c => c.c[1] > 0), corre = max(0, ...arr.map(c => hypot(c.c[0], c.c[2]))), cojea = arr.length < piezas.length;
  if (falta < -PASO.zona) frase('Te has pasado.', .6); else if (falta < 7) frase('Frena.', .8); else if (e) frase('Escalón.', .8); else if (cojea) frase('Uno menos.', 1.5); else if (corre > .5) frase('Se te va…', .8); else if (via.V.limite - via.t < 5 && via.t < via.V.limite) frase('Se impacientan.', 1.5); else if (via.t > via.V.limite) frase('Llegas tarde.', 1.5); else if (tF <= 0) frase('', 0);
}
let ultimo = ''; function marcador() { const s = via.nota ? '' : String(max(0, ceil(via.V.limite - via.t))); if (s != ultimo) { ultimo = s; $('#reloj').textContent = s; $('#reloj').classList.toggle('poco', +s <= 5); } $('#via b').style.left = lim(via.x / via.V.fin, 0, 1) * 100 + '%'; }

function vida(dt) {
  tF -= dt; via.paso(dt, fin ? null : pide()); for (const p of piezas) p.c.deforma(); car.paso(dt); if (fin) fin += dt; else if (via.estado == 'llega' || via.estado == 'suelo') acaba();
  for (const s of via.m.sucesos) if (s.q == 'golpe') { son.golpe(s.f * (s.en == 'suelo' ? 1.3 : 1), s.m); if (s.en == 'plato' && s.f > .4) son.plato(s.f); if (s.en == 'suelo') { son.chupeton(s.m); navigator.vibrate?.(20); } } else if (s.q == 'despega') son.chupeton(s.c.masa); via.m.sucesos.length = 0;
  for (const s of via.sucesos) if (s.q == 'pared') { son.golpe(1 + s.f * .3, 3); son.plato(2); navigator.vibrate?.(30); } else if (s.f > .1) son.tono(95, 60, .05 + .1 * s.f, .06); via.sucesos.length = 0; car.sucesos.length = 0;
  const peor = max(0, ...via.piezas.map(c => c.c[1] > 0 ? hypot(c.c[0], c.c[2]) : 0)); if (peor > .5 && antesPeor <= .5) son.roce(5); antesPeor = peor;
  if (car.caidas.length) { esc.manchas(car.caidas.map(([x, z, v]) => [x, z, v, esc.sueloEn(via, x)]), via.x); car.caidas.length = 0; }
  // si se cae, la cámara se asoma a verlo
  const F = via.piezas.filter(c => hypot(c.c[0], c.c[2]) > 1.2 && abs(c.c[0]) < 14), m = F.reduce((s, c) => s + c.c[0], 0) / (F.length || 1), va = F.length && (via.estado == 'suelo' || !fin && abs(m) < 3); mira += ((va ? lim(m * (via.estado == 'suelo' ? .75 : .5) - (m < 0 ? 1 : 0), -7, 4) : 0) - mira) * min(1, dt * (va ? 9 : 3));
  for (const g of guindas) { g.t += dt; g.o.position.set(...g.b.x); g.o.scale.setScalar(g.b.r); if (g.t > 1) g.o.quaternion.set(...g.b.giro); else g.b.giro = [0, 0, 0, 1]; if (g.b.golpe) { son.guinda(g.b.golpe); g.b.golpe = 0; } }
  guia(); marcador();
}
let L = null, LW = 0, LH = 0; const mide = dt => { const W = lienzo.clientWidth, H = lienzo.clientHeight; if (!L || W != LW || H != LH) { L = { t: $('header').getBoundingClientRect().bottom + 6, b: $('#barra').getBoundingClientRect().top - 6 }; LW = W; LH = H; } esc.sigue(W, H, L, via, mira, dt); };
function dibuja() { for (const p of piezas) { p.piel.mueve(); p.piel.moja(p.peli); } esc.ponCharco(car); esc.ponGotas(car.gotas); esc.pies(via.m.cuerpos); esc.pinta(); }
let ta = 0, fps = 60, lento = 0, cuadros = 0;
function bucle(T) {
  requestAnimationFrame(bucle); const d = (T - ta) / 1000; ta = T; if (d <= 0 || d > .5) return; const dt = min(d, 1 / 30); via.m.pasos = lim(Math.round(dt * 480), 4, 12); vida(dt); mide(dt); dibuja();
  fps += (1 / d - fps) * .05; if (++cuadros > 40) { lento = fps < 42 ? lento + d : 0; if (lento > 1 && esc.escala > .5) { lento = 0; cuadros = 0; fps = 60; esc.escala *= .82; } } if (q.has('fps')) $('#fps').textContent = `${fps.toFixed(0)} fps · ${esc.r.domElement.width}×${esc.r.domElement.height}`;
}
document.addEventListener('visibilitychange', () => { if (document.hidden) { arriba(); son.c?.suspend(); } else son.c?.resume(); }); lienzo.addEventListener('webglcontextrestored', () => location.reload());
$('#sigue').onclick = e => { son.abre(); sale(+e.currentTarget.dataset.va); }; $('#ajustes').onclick = () => { const a = $('#panel').hidden; $('#panel').hidden = !a; $('#ajustes').setAttribute('aria-expanded', a); }; $('#son').onclick = e => { son.abre(); e.currentTarget.setAttribute('aria-pressed', son.calla()); };
for (const b of document.querySelectorAll('[data-viaje]')) b.onclick = () => { son.abre(); $('#panel').hidden = true; $('#ajustes').setAttribute('aria-expanded', false); sale(+b.dataset.viaje); }; if (!tactil) $('#teclas').hidden = false;
sale(lim((+q.get('viaje') || marca.abierto + 1) - 1, 0, VIAJES.length - 1));
// Para las pruebas: ?para no arranca el bucle y camarero.haz(segundos) adelanta el tiempo y pinta el último cuadro
window.camarero = { get via() { return via; }, get car() { return car; }, esc, sale, abajo, mueve, arriba, get frase() { return dicho; }, haz(s, f) { mide(1); for (let i = 0; i < s * 60; i++) { f?.(i / 60); vida(1 / 60); mide(1 / 60); } dibuja(); return [via.estado, via.nota, +via.x.toFixed(1), +via.vx.toFixed(1), ...via.piezas.map(c => via.como(c))]; } };
mide(1); if (q.has('para')) dibuja(); else requestAnimationFrame(bucle); document.body.classList.add('lista');
