// El camarero: el dedo, los viajes, las frases y el bucle. La física del viaje está en camino.js y el dibujo en pasillo.js.
import { Viaje, VIAJES, PASO } from './camino.js';
import * as T from 'three';
import { Caramelo } from './caramelo.js';
import { Pasillo } from './pasillo.js';
import { Piel } from './piel.js';
import { Sonido } from './sonido.js';
const $ = s => document.querySelector(s), lim = (v, a, b) => v < a ? a : v > b ? b : v, { min, max, abs, hypot, ceil, random } = Math, q = new URLSearchParams(location.search), lienzo = $('#escena'), tactil = matchMedia('(pointer:coarse)').matches;
let esc; try { esc = new Pasillo(lienzo); } catch (e) { console.error(e); $('#no').textContent = 'Este navegador no puede dibujar los flanes. Prueba con otro más nuevo.'; $('#no').hidden = false; throw e; }
const son = new Sonido, coma = s => s.toFixed(1).replace('.', ','); let via, car, piezas = [], guindas = [], n = 0, dedo = null, tecla = 0, fin = 0, mira = 0, antesPeor = 0, dicho = '', tF = 0, come = null, humor = 'espera', toc = 0, barata = q.get('q') === '0', marca = { abierto: 0, mejor: [] };
try { marca = { ...marca, ...JSON.parse(localStorage.getItem('flan.camarero') || '{}') }; } catch { /* sin memoria, se empieza de cero */ }
while (marca.abierto < VIAJES.length - 1 && marca.mejor[marca.abierto]) marca.abierto++; // si ya estaban hechos y hay viajes nuevos
const guarda = () => { try { localStorage.setItem('flan.camarero', JSON.stringify(marca)); } catch { /* sin memoria */ } };
const frase = (f, s = 1.2, ya) => { if (f == dicho || !ya && tF > 0) return; dicho = f; tF = s; $('#frase').textContent = f; };

const viste = p => { p.piel?.fuera(); p.piel = new Piel(p.c, esc.luz, { barato: barata, sabor: p.sabor }); esc.s.add(p.piel.o); if (p.piel.ol) esc.sLuz.add(p.piel.ol); };
function sale(k) { // otro viaje, ya con los postres en la bandeja: repetir tiene que ser inmediato
  n = k; for (const p of piezas) p.piel.fuera(); for (const g of guindas) g.o.removeFromParent(); piezas = []; guindas = []; via = new Viaje(n); car = new Caramelo(via.m); fin = 0; mira = 0; antesPeor = 0; dedo = null; tF = 0; esc.camX = 0; esc.lejos = 0; esc.alturaV = null; come = null; humor = 'espera';
  for (const c of via.piezas) { const p = { c, sabor: n == 2 ? 0 : 1, peli: car.pon(c, c.tipo == 'flan' ? .078 : 0) }; piezas.push(p); viste(p); } for (let i = 0; i < 90; i++) { car.paso(.045); } for (const p of piezas) p.c.deforma(); via.piezas[0].empuja(.7, 0, 0);
  esc.monta(via.V, n); $('#sigue').hidden = true; $('#escalones').replaceChildren(...[...via.V.escalones.map(e => e[0]), ...(via.V.puertas || []).map(p => p[0]), ...(via.V.gatos || [])].map(x => { const i = document.createElement('i'); i.style.left = x / via.V.fin * 100 + '%'; return i; })); for (const b of document.querySelectorAll('[data-viaje]')) { b.setAttribute('aria-pressed', +b.dataset.viaje == n); b.disabled = +b.dataset.viaje > marca.abierto; }
  frase('Llévalo a la mesa: tira de la bandeja.', 1.5, true);
}
function acaba() {
  fin = 1e-6; const bien = via.nota == 'bien'; $('#sigue').textContent = bien && n + 1 < VIAJES.length ? 'Siguiente' : 'Otra vez'; $('#sigue').dataset.va = bien && n + 1 < VIAJES.length ? n + 1 : n; $('#sigue').hidden = false; dedo = null;
  if (via.estado == 'suelo') { frase(piezas.length > 1 ? 'Todo al suelo.' : 'Al suelo.', 99, true); navigator.vibrate?.(40); return; }
  if (!bien) { frase({ tarde: 'Llega, pero tarde.', falta: 'Llega medio pedido.', volcado: 'Llega hecho un cuadro.' }[via.nota], 99, true); son.plato(1.5); humor = via.nota == 'tarde' ? 'enfado' : 'pena'; const h = humor; setTimeout(() => humor == h && (h == 'pena' ? son.pena(voz()) : son.ejem(voz())), 350); return; }
  const mejor = marca.mejor[n], ya = !mejor || via.t < mejor; if (ya) marca.mejor[n] = +via.t.toFixed(2); marca.abierto = max(marca.abierto, min(n + 1, VIAJES.length - 1)); guarda(); frase(`Servido en ${coma(via.t)} s.${mejor ? ya ? ' Tu mejor viaje.' : ` El mejor, ${coma(mejor)}.` : ''}`, 99, true); son.premio(3 + n); navigator.vibrate?.([12, 60, 24]); come = { t: 0, i: 0 };
  const c = via.piezas.at(-1), b = via.m.bola(c.c[0], c.caja[4] + 2.2, c.c[2] + .04); guindas.push({ b, o: esc.hazGuinda(), t: 0 });
}

const voz = () => esc.cliente.D.voz;
// Se lo come: la boca tira de cada postre, de arriba abajo, con la misma mano que los coge en la mesa libre
const B = new T.Vector3; function comiendo(dt) {
  const k = come, m = via.m; esc.cliente.bocaEn(null, B); k.t += dt; if (k.pausa > 0) { k.pausa -= dt; humor = 'masca'; return; }
  const p = piezas.at(-1); if (!p) { if (humor != 'gusto') { humor = 'gusto'; son.gusto(voz()); } return; } if (k.t < 1.5) return;
  const c = p.c; humor = 'abre'; if (m.mano?.c != c) { k.t2 = 0; m.coge(c, [c.c[0], c.caja[4] - .15, c.c[2]]); k.de = [...m.mano.meta]; } k.t2 += dt;
  const u = min(1, k.t2 / .75), e = u * u * (3 - 2 * u), s = (a, b) => a + (b - a) * e; m.mano.meta = [s(k.de[0], B.x), s(k.de[1], B.y) + 1.1 * Math.sin(Math.PI * e), s(k.de[2], B.z + .3)];
  const d = hypot(c.c[0] - B.x, c.c[1] - B.y, c.c[2] - B.z), z = lim((d - .5) / 2.4, .16, 1); for (const o of [p.piel.o, p.piel.ol]) if (o) { o.scale.setScalar(z); o.position.copy(B).multiplyScalar(1 - z); } // encoge hacia la boca, que si no, no cabe
  for (const g of guindas) if (g.come) { g.o.position.set(c.c[0], c.caja[4] + .15, c.c[2]).sub(B).multiplyScalar(z).add(B); g.o.scale.setScalar(g.b.r * z); } else if (hypot(g.b.x[0] - c.c[0], g.b.x[2] - c.c[2]) < 1.1 && g.b.x[1] > c.c[1]) g.come = true;
  if (d < .8 || k.t2 > 1.5) { m.suelta(); m.quita(c); car.quita(c); p.piel.fuera(); piezas.pop(); for (const g of guindas) if (g.come) g.o.removeFromParent(); guindas = guindas.filter(g => !g.come); k.pausa = piezas.length ? .5 : 1; son.bocado(1 + .15 * k.i++); navigator.vibrate?.(15); }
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
  if (fin || via.estado != 'anda') return; const falta = via.V.fin - via.x, pu = via.puertas.find(p => p.x > via.x && p.x - via.x < 12), ga = via.gatos.find(g => g.x > via.x && g.hace != 'espera' && g.hace != 'huye' && g.z < .9), e = via.V.escalones.find(([x]) => x > via.x && x - via.x < 5.5), arr = via.piezas.filter(c => c.c[1] > 0), corre = max(0, ...arr.map(c => hypot(c.c[0], c.c[2]))), cojea = arr.length < piezas.length;
  if (falta < -PASO.zona) frase('Te has pasado.', .6); else if (falta < 7) frase('Frena.', .8); else if (ga) frase(ga.hace == 'sienta' ? 'Espera al gato…' : 'El gato.', .3); else if (e) frase('Escalón.', .8); else if (pu) frase('La puerta: espera el momento.', .8); else if (cojea) frase('Uno menos.', 1.5); else if (corre > .5) frase('Se te va…', .8); else if (via.V.limite - via.t < 5 && via.t < via.V.limite) frase('Se impacientan.', 1.5); else if (via.t > via.V.limite) frase('Llegas tarde.', 1.5); else if (tF <= 0) frase('', 0);
}
let ultimo = ''; function marcador() { const s = via.nota ? '' : String(max(0, ceil(via.V.limite - via.t))); if (s != ultimo) { ultimo = s; $('#reloj').textContent = s; $('#reloj').classList.toggle('poco', +s <= 5); } $('#via b').style.left = lim(via.x / via.V.fin, 0, 1) * 100 + '%'; }

function vida(dt) {
  tF -= dt; via.paso(dt, fin ? null : pide()); for (const p of piezas) p.c.deforma(); car.paso(dt); if (fin) fin += dt; else if (via.estado == 'llega' || via.estado == 'suelo') acaba();
  for (const s of via.m.sucesos) if (s.q == 'golpe') { son.golpe(s.f * (s.en == 'suelo' ? 1.3 : 1), s.m); if (s.en == 'plato' && s.f > .4) son.plato(s.f); if (s.en == 'suelo') { son.chupeton(s.m); navigator.vibrate?.(20); } } else if (s.q == 'despega') son.chupeton(s.c.masa); via.m.sucesos.length = 0;
  for (const s of via.sucesos) if (s.q == 'pared') { son.golpe(1 + s.f * .3, 3); son.plato(2); navigator.vibrate?.(30); } else if (s.q == 'puerta') { son.portazo(s.f); if (s.f > 3) { frase('¡Portazo!', 1.2, true); navigator.vibrate?.(30); } } else if (s.q == 'sale el gato') { son.maulla(1.15); frase('¡Que sale el gato!', 1.4, true); } else if (s.q == 'gato') { son.maulla(); frase('Pobre gato.', 1.6, true); navigator.vibrate?.([20, 40, 20]); } else if (s.f > .1) son.tono(95, 60, .05 + .1 * s.f, .06); via.sucesos.length = 0; car.sucesos.length = 0;
  const peor = max(0, ...via.piezas.map(c => c.c[1] > 0 ? hypot(c.c[0], c.c[2]) : 0)); if (peor > .5 && antesPeor <= .5) son.roce(5); antesPeor = peor;
  if (car.caidas.length) { esc.manchas(car.caidas.map(([x, z, v]) => [x, z, v, esc.sueloEn(via, x)]), via.x); car.caidas.length = 0; }
  // si se cae, la cámara se asoma a verlo
  const F = via.piezas.filter(c => hypot(c.c[0], c.c[2]) > 1.2 && abs(c.c[0]) < 14), m = F.reduce((s, c) => s + c.c[0], 0) / (F.length || 1), va = F.length && (via.estado == 'suelo' || !fin && abs(m) < 3); mira += ((va ? lim(m * (via.estado == 'suelo' ? .75 : .5) - (m < 0 ? 1 : 0), -7, 4) : 0) - mira) * min(1, dt * (va ? 9 : 3));
  for (const g of guindas) { g.t += dt; if (g.come) continue; g.o.position.set(...g.b.x); g.o.scale.setScalar(g.b.r); if (g.t > 1) g.o.quaternion.set(...g.b.giro); else g.b.giro = [0, 0, 0, 1]; if (g.b.golpe) { son.guinda(g.b.golpe); g.b.golpe = 0; } }
  if (come) comiendo(dt); else if (!fin) { const queda = via.V.limite - via.t; if (queda < 0 && humor != 'enfado') son.ejem(voz()); humor = queda < 0 ? 'enfado' : queda < 5 ? 'prisa' : 'espera'; if (humor != 'espera' && via.V.fin - via.x < 14 && (toc -= dt) < 0) { toc = .42; for (let i = 0; i < 3; i++) son.tono(420 + i * 40, 300, .12, .04, { cu: i * .07 }); } } else if (via.estado == 'suelo') humor = 'pena';
  esc.anima(dt, via, humor); guia(); marcador();
}
let L = null, LW = 0, LH = 0; const mide = dt => { const W = lienzo.clientWidth, H = lienzo.clientHeight; if (!L || W != LW || H != LH) { L = { t: $('header').getBoundingClientRect().bottom + 6, b: $('#barra').getBoundingClientRect().top - 6 }; LW = W; LH = H; } esc.sigue(W, H, L, via, mira, dt); };
function dibuja() { for (const p of piezas) { p.piel.mueve(); p.piel.moja(p.peli); } esc.ponCharco(car); esc.ponGotas(car.gotas); esc.pies(via.m.cuerpos); esc.pinta(); }
let ta = 0, fps = 60, lento = 0, cuadros = 0;
function bucle(T) {
  requestAnimationFrame(bucle); const d = (T - ta) / 1000; ta = T; if (d <= 0 || d > .5) return; const dt = min(d, 1 / 30); via.m.pasos = lim(Math.round(dt * 480), 4, 12); vida(dt); mide(dt); dibuja();
  fps += (1 / d - fps) * .05; if (++cuadros > 40) { lento = fps < 42 ? lento + d : 0; if (lento > 1 && (esc.escala > .5 || !barata)) { lento = 0; cuadros = 0; fps = 60; if (esc.escala > .5) esc.escala *= .82; else { barata = true; for (const p of piezas) viste(p); } } } if (q.has('fps')) $('#fps').textContent = `${fps.toFixed(0)} fps · ${esc.r.domElement.width}×${esc.r.domElement.height}`;
}
document.addEventListener('visibilitychange', () => { if (document.hidden) { arriba(); son.c?.suspend(); } else son.c?.resume(); }); lienzo.addEventListener('webglcontextrestored', () => location.reload());
$('#sigue').onclick = e => { son.abre(); sale(+e.currentTarget.dataset.va); }; $('#ajustes').onclick = () => { const a = $('#panel').hidden; $('#panel').hidden = !a; $('#ajustes').setAttribute('aria-expanded', a); }; $('#son').onclick = e => { son.abre(); e.currentTarget.setAttribute('aria-pressed', son.calla()); };
for (const b of document.querySelectorAll('[data-viaje]')) b.onclick = () => { son.abre(); $('#panel').hidden = true; $('#ajustes').setAttribute('aria-expanded', false); sale(+b.dataset.viaje); }; if (!tactil) $('#teclas').hidden = false;
sale(lim((+q.get('viaje') || marca.abierto + 1) - 1, 0, VIAJES.length - 1));
// Para las pruebas: ?para no arranca el bucle y camarero.haz(segundos) adelanta el tiempo y pinta el último cuadro
window.camarero = { get via() { return via; }, get car() { return car; }, esc, sale, abajo, mueve, arriba, get frase() { return dicho; }, haz(s, f) { mide(1); for (let i = 0; i < s * 60; i++) { f?.(i / 60); vida(1 / 60); mide(1 / 60); } dibuja(); return [via.estado, via.nota, +via.x.toFixed(1), +via.vx.toFixed(1), ...via.piezas.map(c => via.como(c))]; }, get humor() { return humor; } };
mide(1); if (q.has('para')) dibuja(); else requestAnimationFrame(bucle); document.body.classList.add('lista');
