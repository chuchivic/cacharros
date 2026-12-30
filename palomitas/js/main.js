import { Cocina, CAZUELA, CUBO, REPOSO, QUEMADA } from './cocina.js';
import { Escena } from './escena.js';
import { Sonido } from './sonido.js';
const $ = s => document.querySelector(s), { min, max, abs, hypot, random } = Math, lim = (v, a, b) => v < a ? a : v > b ? b : v, q = new URLSearchParams(location.search), lienzo = $('#escena'), tactil = matchMedia('(pointer:coarse)').matches, calma = matchMedia('(prefers-reduced-motion:reduce)').matches;
let esc; try { esc = new Escena(lienzo); } catch (e) { console.error(e); $('#no').textContent = 'Este navegador no puede dibujar la cocina. Prueba con otro más nuevo.'; $('#no').hidden = false; throw e; }
const c = new Cocina, f = c.f, son = new Sonido; let t = 0, lento = 1, tLento = 0, primera = false, dedos = new Map, tecla = false, flechas = [0, 0], record = 0, comidas = 0, ayuda = { fuego: 0, mas: 0 }, msF = 0;
try { record = +localStorage.getItem('palomitas.record') || 0; } catch { /* sin memoria, no hay récord */ }

// ---------- lo que se dice: una frase cada vez ----------
let dicho = '', tF = 0; const frase = (s, seg = 1.6, ya) => { if (s == dicho || !ya && tF > 0) return; dicho = s; tF = seg; $('#frase').textContent = s; };
function guia() {
  if (c.fase == 'recoge') return frase('Mesa limpia.', 1, true); if (c.fase != 'fuego') return; const n = c.reventadas, crudas = f.n - n;
  if (!c.dado && ayuda.fuego < 1.2) return frase(tactil ? 'Mantén el dedo en la cazuela.' : 'Mantén pulsada la cazuela.'); if (c.humo > max(4, f.n * .02)) return frase('¡Se queman! Suelta.', 1.2, dicho != '¡Se queman! Suelta.' && tF < 1);
  if (!n) return frase(c.dado ? 'Calentando…' : 'Más fuego.'); if (c.punados == 1 && n > 25 && !record && !ayuda.mas) return frase('Echa más maíz, si te atreves.', 2.5); if (n > 25 && c.ritmo < 6 && crudas < n * .25) return frase('Ya casi no suenan: al cubo.'); if (n > 8) frase(c.dado ? 'Cuando dejen de sonar, suelta.' : 'Se enfría.', 1.6);
}
const plural = (n, a, b) => `${n} ${n == 1 ? a : b}`;
function resultado() {
  const r = c.cuenta, peor = [r.quemadas && plural(r.quemadas, 'quemada', 'quemadas'), r.duras && r.duras + ' sin abrir'].filter(Boolean).join(' y '), mejor = r.buenas > record; let s = r.buenas < 5 && r.quemadas > 30 ? 'Carbón. Abre la ventana.' : `${plural(r.buenas, 'palomita', 'palomitas')}: ` + (r.lleno >= 100 ? 'cubo lleno.' : `el cubo, al ${r.lleno} %.`); if (peor) s += ` ${peor[0].toUpperCase() + peor.slice(1)}.`; if (r.fuera > 60) s += ` Y ${r.fuera} por la cocina.`; else if (mejor && record) s += ' Tu mejor cubo.';
  if (mejor) { record = r.buenas; try { localStorage.setItem('palomitas.record', record); } catch { /* sin memoria */ } } frase(s, 1e9, true); if (r.buenas > 20) son.premio(r.lleno); navigator.vibrate?.([12, 60, 20]); botones();
}
function botones() { const a = c.fase == 'fuego', fin = c.fase == 'fin'; $('#mas').hidden = !a; $('#mas').disabled = c.cae.length > 40; $('#cubo').hidden = !a || c.reventadas < 12; $('#cubo').disabled = !!c.cae.length; $('#fin').hidden = !fin; }

// ---------- el dedo: en la cazuela, fuego y meneo; en una palomita suelta, la empuja o se la come ----------
const xy = e => { const b = lienzo.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; };
const enCazuela = (x, y) => { const [cx, cy] = esc.enPantalla([f.caz.x, f.caz.y + .5, f.caz.z]), [bx] = esc.enPantalla([f.caz.x + 2.3, f.caz.y + .5, f.caz.z]), R = bx - cx; return hypot((x - cx) / R, (y - cy) / R / .95) < 1; };
function suelta(x, y) { const { o, d } = esc.rayo(x, y); let m = -1, mejor = 1e9; for (let i = 0; i < f.n; i++) { if (!f.abierta[i] || c.fase == 'fuego' && c.enCaz(i)) continue; const X = f.x[i] - o.x, Y = f.y[i] - o.y, Z = f.z[i] - o.z, k = X * d.x + Y * d.y + Z * d.z, l = hypot(X - d.x * k, Y - d.y * k, Z - d.z * k); if (l < f.r[i] * 1.25 && k < mejor) { mejor = k; m = i; } } return m; }
function abajo(id, x, y) {
  if (c.fase != 'fuego' && c.fase != 'fin') return; const d = { x0: x, y0: y, x, y, t: performance.now() }; dedos.set(id, d); if (c.fase == 'fin' || !enCazuela(x, y)) { const i = suelta(x, y); if (i >= 0 || c.fase == 'fin') { d.empuja = true; d.come = i >= 0 ? f.id[i] : -1; return; } }
  d.fuego = true; d.mx = c.mano[0]; d.mz = c.mano[1]; if (!c.dado) son.chispa(); prende(); }
const prende = () => { c.dado = c.fase == 'fuego' && (tecla || [...dedos.values()].some(d => d.fuego)); };
function mueve(id, x, y) {
  const d = dedos.get(id); if (!d) return; d.x = x; d.y = y; if (d.fuego) { const k = 2 * esc.ancho(0) / esc.W * .62; c.mano = [lim((x - d.x0) * k, -.55, .55), lim((y - d.y0) * k, -.4, .5)]; } else if (hypot(x - d.x0, y - d.y0) > 8) { d.come = -1; const [X, Z] = esc.suelo(x, y); f.dedo = { x: X, z: Z, r: .3 }; for (let i = 0; i < f.n; i++) if (f.duerme[i] && hypot(f.x[i] - X, f.z[i] - Z) < .8) f.despierta(i); } }
function arriba(id) { const d = dedos.get(id); if (!d) return; dedos.delete(id); if (d.fuego) { c.mano = [0, 0]; if (!dedos.size && c.dado && c.temp > 120) son.ruge(); } else { f.dedo = null; if (d.come >= 0) come(d.come); } prende(); }
function come(id) { let i = -1; for (let k = 0; k < f.n; k++) if (f.id[k] == id) i = k; if (i < 0) return; const mala = c.tueste[i] > QUEMADA; for (let k = 0; k < 9; k++) esc.echa(f.x[i], f.y[i], f.z[i], { vx: (random() - .5) * 5, vy: 2 + random() * 4, vz: (random() - .5) * 5, dura: .4, r: .05 + random() * .05, a: 1, negro: mala ? .9 : 0, miga: 1 }); f.quita(i, c.extra); f.despiertaTodo(); son.cruje(); navigator.vibrate?.(8); comidas++; if (mala) frase('Puaj.', 1.5, true); else if (comidas % 10 == 0) frase(`${comidas} comidas. No se cena.`, 2, true); }
lienzo.addEventListener('pointerdown', e => { if (e.button > 0) return; son.abre(); cierra(); try { lienzo.setPointerCapture(e.pointerId); } catch { /* ya se ha ido */ } abajo(e.pointerId, ...xy(e)); });
lienzo.addEventListener('pointermove', e => { if (dedos.has(e.pointerId)) mueve(e.pointerId, ...xy(e)); else if (e.pointerType == 'mouse') lienzo.style.cursor = c.fase == 'fuego' || suelta(...xy(e)) >= 0 ? 'pointer' : ''; });
for (const n of ['pointerup', 'pointercancel']) lienzo.addEventListener(n, e => arriba(e.pointerId)); lienzo.addEventListener('contextmenu', e => e.preventDefault());
// Teclado: espacio, fuego; flechas, menear; M, más maíz; Intro, al cubo u otra vez
const FL = { ArrowLeft: [-.5, 0], ArrowRight: [.5, 0], ArrowUp: [0, -.35], ArrowDown: [0, .4] };
addEventListener('keydown', e => { if (e.target.closest?.('button,input')) return; if (FL[e.key]) { e.preventDefault(); if (c.fase == 'fuego') c.mano = FL[e.key]; } else if (e.key == ' ') { e.preventDefault(); if (!tecla && c.fase == 'fuego') { son.abre(); son.chispa(); tecla = true; prende(); } } else if (e.key == 'm' || e.key == 'M') mas(); else if (e.key == 'Enter') c.fase == 'fin' ? otra() : c.reventadas >= 12 && alCubo(); });
addEventListener('keyup', e => { if (FL[e.key]) c.mano = [0, 0]; if (e.key == ' ') { tecla = false; prende(); } });
const sueltaTodo = () => { tecla = false; for (const id of [...dedos.keys()]) arriba(id); c.mano = [0, 0]; prende(); }; addEventListener('blur', sueltaTodo);

function mas() { son.abre(); if (c.maiz()) { ayuda.mas++; botones(); } }
function alCubo() { son.abre(); if (c.sirve()) { sueltaTodo(); frase('Al cubo…', 3, true); botones(); } }
function otra() { son.abre(); if (c.recoge()) { son.aire('bandpass', 400, 1800, 1, .4, .7, { sube: .2 }); botones(); } }
const cierra = () => { $('#panel').hidden = true; $('#ajustes').setAttribute('aria-expanded', false); };
$('#mas').onclick = mas; $('#cubo').onclick = alCubo; $('#otra').onclick = otra; $('#ajustes').onclick = () => { const a = $('#panel').hidden; $('#panel').hidden = !a; $('#ajustes').setAttribute('aria-expanded', a); }; $('#son').onclick = e => { son.abre(); e.currentTarget.setAttribute('aria-pressed', son.calla()); }; if (!tactil) $('#teclas').hidden = false;

// ---------- cada cuadro ----------
function vida(dt) {
  t += dt; tF -= dt; if (c.dado) ayuda.fuego += dt; tLento -= dt; lento += ((tLento > 0 ? lento0 : 1) - lento) * min(1, dt * (tLento > 0 ? 40 : 6)); esc.zoom += ((tLento > 0 && !calma ? 1 : 0) - esc.zoom) * min(1, dt * 5);
  const a = performance.now(); c.paso(dt * lento); msF += (performance.now() - a - msF) * .05; let pops = 0;
  for (const s of c.sucesos) {
    if (s.q == 'pop') { pops++; const pr = !primera; if (pr) { primera = true; camara(.1, calma ? .01 : .75); esc.mira.set(s.x, s.y, s.z); } son.pop(c.tapa.como == 'puesta', pr ? .55 : 1); if (random() < .5) esc.echa(s.x, s.y, s.z, { a: .16 }); } // la primera se ve abrirse
    else if (s.q == 'humo') esc.echa(s.x, s.y + .2, s.z, { negro: .75, a: .26, crece: 1.5, dura: 2, vy: 1.8 }); else if (s.q == 'tapa') { son.vuela(); camara(.3, calma ? .01 : .45); esc.mira.set(0, 2, 0); frase('¡Adiós, tapa!', 2, true); navigator.vibrate?.([30, 40, 30]); } else if (s.q == 'tapaCae') son.estruendo(); else if (s.q == 'fin') resultado(); else if (s.q == 'limpia') { c.maiz(); ayuda.mas = 0; botones(); }
  } if (c.sucesos.length) botones(); c.sucesos.length = 0; if (pops && t - vib > .07) { vib = t; navigator.vibrate?.(min(14, 5 + pops * 2)); }
  const G = f.golpes; if (G.metal > 1.6) son.metal(G.metal); if (G.blando > 2.4) son.blando(G.blando); if (f.tapa.golpe > .8) son.tapa(f.tapa.golpe); G.metal = G.blando = G.tapa = 0; f.tapa.golpe = 0; let rumor = 0; if (c.fase != 'fuego') rumor = f.viva / 900; son.sigue(c.llama, c.temp, rumor, c.tapa.como == 'puesta');
  if (c.temp > 125 && random() < dt * 5 * (c.temp - 125) / 100 && c.fase == 'fuego') { const l = random() * 6.28, tapada = c.tapa.como == 'puesta'; esc.echa(f.caz.x + Math.cos(l) * (tapada ? 2 : 1.1), f.caz.y + CAZUELA.h, f.caz.z + Math.sin(l) * (tapada ? 2 : 1.1), { a: .1, r: .35 }); } guia();
}
let vib = 0, lento0 = 1; const camara = (v, s) => { lento0 = v; tLento = s; };
const libre = () => ({ t: $('header').getBoundingClientRect().bottom + 6, b: $('#barra').getBoundingClientRect().top - 8 });
let L = null, LW = 0, LH = 0;
function mide(dt) {
  const W = lienzo.clientWidth, H = lienzo.clientHeight; if (!L || W != LW || H != LH || c.fase == 'fin') { const n = libre(); L = L && c.fase == 'fin' ? { t: max(L.t, n.t), b: n.b } : n; LW = W; LH = H; } const sirve = c.fase == 'sirve' && c.guion < 5.3, lejos = c.fase != 'fuego', B = c.sitio;
  const P = lejos ? [[-2.55, 1.4, 0], [3.05, sirve ? 1.2 : 2.3, sirve ? 1.6 : 3.4], [1.2, 0, sirve ? 3.1 : 5], [1.3, sirve ? 5.2 : 3.6, sirve ? 1.5 : 3.4], [-.6, sirve ? 7.9 : 2, 1.5]] : [[-2.55, 1.4, 0], [2.55, 1.4, 0], [0, 0, 2.5], [0, 3.3, 0], [0, 3.3, 0]]; esc.encuadra(W, H, L, P, dt); if (lejos) { if (c.fase == 'sirve') { f.pared.x = max(f.pared.x, 3, min(6, esc.ancho(1))); f.pared.z1 = max(f.pared.z1, 5.2, min(5.8, esc.suelo(W / 2, H, 0)[1])); } } else { f.pared.x = lim(esc.ancho(1) - .05, 2.75, 5.2); f.pared.z1 = lim(esc.suelo(W / 2, H, 0)[1], 3.3, 5.4); c.sitio = [min(1.45, f.pared.x - 1.52), 1.55]; } }
let quieto = 0, medida = ''; let ta = 0, fps = 60, mal = 0, cuadros = 0;
function bucle(T) {
  requestAnimationFrame(bucle); const d = (T - ta) / 1000; ta = T; if (d <= 0 || d > .5) return; const dt = min(d, 1 / 30); vida(dt); mide(dt); esc.pon(c, dt * lento);
  const m = [esc.W, esc.H, esc.q].join(); quieto = c.dado || dedos.size || c.temp > 90 || c.cae.length || c.bote != null || f.viva > .02 || esc.vap.length || c.fase == 'sirve' || c.fase == 'recoge' || m != medida ? 0 : quieto + dt; medida = m; if (quieto < 1.5) esc.pinta(); // con todo quieto no se vuelve a pintar: ahorra batería
  fps += (1 / d - fps) * .05; if (++cuadros > 60) { mal = fps < 42 ? mal + d : 0; if (mal > 1) { mal = 0; cuadros = 0; if (esc.escala > .55) esc.escala *= .82; else if (esc.r.shadowMap.type != 1) { esc.r.shadowMap.type = 1; esc.sol.shadow.mapSize.set(1024, 1024); esc.sol.shadow.map?.dispose(); esc.sol.shadow.map = null; esc.s.traverse(o => { if (o.material) o.material.needsUpdate = true; }); } } } // si va justo, menos nitidez y luego sombras sencillas
  if (q.has('fps')) $('#fps').textContent = `${fps.toFixed(0)} fps · física ${msF.toFixed(1)} ms · ${f.n} granos · ${esc.r.domElement.width}×${esc.r.domElement.height} · ${c.temp.toFixed(0)}°`;
}
document.addEventListener('visibilitychange', () => { if (document.hidden) { sueltaTodo(); son.c?.suspend(); } else son.c?.resume(); }); lienzo.addEventListener('webglcontextrestored', () => location.reload());
// Para las pruebas: ?para no arranca el bucle y palomitas.haz(segundos) adelanta el reloj y pinta el último cuadro
window.palomitas = { c, f, esc, son, mas, alCubo, otra, abajo, mueve, arriba, get frase() { return dicho; }, haz(s) { for (let i = 0; i < s * 60; i++) { vida(1 / 60); mide(1 / 60); esc.mueveVapor(1 / 60); } esc.pon(c, 0); esc.pinta(); return { n: f.n, fase: c.fase, temp: c.temp | 0, reventadas: c.reventadas, tapa: c.tapa.como, frase: dicho }; } };
mide(1); c.maiz(); botones(); if (q.has('para')) { esc.pon(c, 0); esc.pinta(); } else requestAnimationFrame(bucle); document.body.classList.add('lista');
