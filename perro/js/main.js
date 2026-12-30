import { Perro } from './perro.js';
import { Juego, chorro, MINUTO } from './juego.js';
import { Escena } from './escena.js';
import { Sonido } from './sonido.js';
const $ = s => document.querySelector(s), { min, max, hypot } = Math, lim = (v, a, b) => v < a ? a : v > b ? b : v, q = new URLSearchParams(location.search), lienzo = $('#escena'), tactil = matchMedia('(pointer:coarse)').matches, calma = matchMedia('(prefers-reduced-motion:reduce)').matches;
const perro = new Perro({ guias: +q.get('guias') || (tactil ? 560 : 680) }); let esc; try { esc = new Escena(lienzo, perro, { pelos: +q.get('pelos') || (tactil ? 15000 : 27000) }); } catch (e) { console.error(e); $('#no').textContent = 'Este navegador no puede dibujar el pelo. Prueba con otro más nuevo.'; $('#no').hidden = false; throw e; }
const j = new Juego(perro), son = new Sonido; j.calma = calma; let t = 0, record = 0, cogida = false, tToalla = 0, ms = 0; const dedos = new Map, ESTADO = { gotas: j.g, vidrio: j.vidrio, toalla: 0, tira: 0, apunta: null, t: 0 };
try { record = +localStorage.getItem('perro.record') || 0; } catch { /* sin memoria, no hay récord */ }

// ---------- lo que se dice: una frase cada vez ----------
let dicho = '', tF = 0; const frase = (s, seg = 1.6, ya) => { if (s == dicho || !ya && tF > 0) return; dicho = s; tF = seg; $('#frase').textContent = s; };
function guia() {
  const p = perro; if (j.fase == 'fin') return; if (p.fase == 'aviso') return frase(j.toalla > .6 ? 'Aguanta…' : tactil ? '¡Que se sacude! Sujeta la toalla.' : '¡Que se sacude! ¡La toalla!', .3, true); if (p.fase == 'sacude') return j.toalla > .6 ? frase('Aguanta…', .3, true) : undefined;
  if (j.usado.agua < .7) return j.duro > .4 ? frase('El barro está seco. Mójalo.', 1.6, true) : frase('Toca el aire: sale agua.'); if (j.tapado > .05 && j.usado.cristal < 12) return frase(tactil ? 'Límpiate el cristal con el dedo.' : 'Limpia el cristal arrastrando.'); if (p.donde && p.gusto > .7 && p.placer > .8) return frase('Ahí, justo ahí.', 1.4); if (j.duro > .6) return frase('Ese barro sigue seco. Más agua.');
  if (j.limpio > .93) return p.mo > .12 ? frase('Limpio. Frota para secarlo.') : frase('Ya casi está.'); if (j.usado.frota < 1.5 && p.mo > .2) return frase('Ahora frota al perro.', 2); frase(j.t < 12 ? 'Queda poco.' : p.mo < .2 ? 'Agua y a frotar.' : '');
}
function resultado() {
  const n = j.nota, k = Math.round(n.limpio * .5 + n.seco * .3 + (n.empapes ? n.empapes == 1 ? 8 : 0 : 20)), mejor = k > record; let s = n.limpio > 97 && n.seco > 90 ? 'Limpio y seco.' : `Limpio al ${n.limpio} %, seco al ${n.seco} %.`; s += n.empapes ? ` Te ha empapado ${n.empapes == 1 ? 'una vez' : n.empapes == 2 ? 'dos veces' : n.empapes + ' veces'}.` : ' Y tú, ni una gota.'; if (mejor && record) s += ' Tu mejor baño.'; if (mejor) { record = k; try { localStorage.setItem('perro.record', k); } catch { /* sin memoria */ } }
  frase(s, 1e9, true); son.esponja(); son.ladra(1.5); son.ladra(1.78, 1.12); navigator.vibrate?.([15, 60, 25]); $('#fin').hidden = false; suelta(); bt.hidden = true;
}
function otra() { if (j.fase != 'fin') return; son.abre(); son.charco(); j.reinicia(); j.vidrio.length = 0; esc.secaSuelo(); esc.limpiaToalla(); lodo = 0; $('#fin').hidden = true; bt.hidden = false; frase('Ha encontrado otro charco.', 2.2, true); }
let lodo = 1; // el barro nuevo sube en medio segundo

// ---------- el dedo: en el aire, agua; en el perro, frota; en una gota del cristal, la limpia ----------
const xy = e => { const b = lienzo.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; };
function donde(x, y) { const { o, d } = esc.rayo(x, y), grueso = .13 + .1 * perro.pelo.hueco[0], k = perro.b.rayo(o, d, grueso); return k > 0 ? { p: o.map((v, i) => v + d[i] * k), toca: true } : { p: null, toca: false, o, d }; }
function enAire({ o, d }) { const c = esc.cam.position, n = [c.x, 0, c.z], l = hypot(...n), u = [n[0] / l, 0, n[2] / l], k = (.45 - (o[0] * u[0] + o[2] * u[2])) / (d[0] * u[0] + d[2] * u[2]); let p = o.map((v, i) => v + d[i] * k); if (p[1] < .03) { const s = (.03 - o[1]) / d[1]; p = o.map((v, i) => v + d[i] * s); } return p; } // el plano que pasa por delante del perro
function abajo(id, x, y) { const D = { x, y, v: [0, 0, 0], t }; if (j.hayGota(x / esc.H, y / esc.H)) D.q = 'cristal'; else { const a = donde(x, y); D.q = a.toca ? 'frota' : 'agua'; D.p = a.p; if (D.q == 'agua') son.t.agua = 0; } dedos.set(id, D); pasaCristal(D, x, y); }
function mueve(id, x, y) { const D = dedos.get(id); if (!D) return; const n = max(1, Math.ceil(hypot(x - D.x, y - D.y) / 14)); for (let i = 1; i <= n; i++) pasaCristal(D, D.x + (x - D.x) * i / n, D.y + (y - D.y) * i / n); D.x = x; D.y = y; }
function pasaCristal(D, x, y) { if (!j.vidrio.length) return; const n = j.limpia(x / esc.H, y / esc.H, 25 / esc.H); if (n) { j.usado.cristal += n; son.chirria(); } }
const arriba = id => dedos.delete(id);
lienzo.addEventListener('pointerdown', e => { if (e.button > 0) return; son.abre(); cierra(); try { lienzo.setPointerCapture(e.pointerId); } catch { /* ya se ha ido */ } abajo(e.pointerId, ...xy(e)); });
let raton = null; lienzo.addEventListener('pointermove', e => { if (dedos.has(e.pointerId)) for (const c of e.getCoalescedEvents?.() || [e]) mueve(e.pointerId, ...xy(c)); else if (e.pointerType == 'mouse') { raton = xy(e); lienzo.style.cursor = j.hayGota(raton[0] / esc.H, raton[1] / esc.H) ? 'pointer' : donde(...raton).toca ? 'grab' : 'crosshair'; } });
for (const n of ['pointerup', 'pointercancel']) lienzo.addEventListener(n, e => arriba(e.pointerId)); lienzo.addEventListener('contextmenu', e => e.preventDefault());
// La toalla se sostiene. Con un toque suelto aguanta un segundo
const coge = () => { if (j.fase == 'fin') return; son.abre(); cierra(); if (!cogida) { son.toalla(true); esc.limpiaToalla(); } cogida = true; tToalla = 1; }, suelta = () => { cogida = false; }, bt = $('#toalla');
bt.addEventListener('pointerdown', e => { if (e.button > 0) return; try { bt.setPointerCapture(e.pointerId); } catch { /* nada */ } coge(); }); for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) bt.addEventListener(n, suelta); bt.addEventListener('contextmenu', e => e.preventDefault());
// Teclado: las flechas llevan la mano, espacio moja o frota según lo que haya debajo, la T sostiene la toalla
const FL = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }, pulsa = new Set, mano = { x: 0, y: 0, ve: false };
addEventListener('keydown', e => { if (e.key == 't' || e.key == 'T') { if (!e.repeat) coge(); return; } if (e.target.closest?.('button') && (e.key == ' ' || e.key == 'Enter')) { if (e.target == bt && !e.repeat) { e.preventDefault(); coge(); } return; } if (FL[e.key]) { e.preventDefault(); pulsa.add(e.key); if (!mano.ve) { mano.ve = true; mano.x = esc.W * .5; mano.y = esc.H * .22; $('#mano').hidden = false; } } else if (e.key == ' ') { e.preventDefault(); if (e.repeat) return; if (!mano.ve) { mano.ve = true; mano.x = esc.W * .5; mano.y = esc.H * .22; $('#mano').hidden = false; } son.abre(); abajo('tecla', mano.x, mano.y); } else if (e.key == 'Enter') otra(); });
addEventListener('keyup', e => { pulsa.delete(e.key); if (e.key == ' ') arriba('tecla'); if (e.key == 't' || e.key == 'T' || e.target == bt) suelta(); });
const sueltaTodo = () => { dedos.clear(); pulsa.clear(); suelta(); }; addEventListener('blur', sueltaTodo);
const cierra = () => { $('#panel').hidden = true; $('#ajustes').setAttribute('aria-expanded', false); }; $('#otra').onclick = otra; $('#ajustes').onclick = () => { const a = $('#panel').hidden; $('#panel').hidden = !a; $('#ajustes').setAttribute('aria-expanded', a); }; $('#son').onclick = e => { son.abre(); e.currentTarget.setAttribute('aria-pressed', son.calla()); }; if (!tactil) $('#teclas').hidden = false;

// ---------- cada cuadro ----------
let G0 = 0, sG = 0, arribaT = false, toque = 0;
function vida(dt) {
  t += dt; tF -= dt; toque += dt; tToalla -= dt; if (pulsa.size) { for (const k of pulsa) { mano.x = lim(mano.x + FL[k][0] * dt * esc.H * .55, 8, esc.W - 8); mano.y = lim(mano.y + FL[k][1] * dt * esc.H * .55, 8, esc.H - 8); } $('#mano').style.transform = `translate(${mano.x}px,${mano.y}px)`; if (dedos.has('tecla')) mueve('tecla', mano.x, mano.y); }
  const m = { agua: null, frota: null, toalla: cogida || tToalla > 0, plano: esc.planoCristal(), asp: esc.W / esc.H, cae: p => { const [x, y] = esc.enPantalla(p); return x < -20 || y < -20 || x > esc.W + 20 || y > esc.H + 20 ? null : [x / esc.H, y / esc.H]; } };
  for (const D of dedos.values()) {
    toque = 0; if (D.q == 'cristal') continue; const a = donde(D.x, D.y);
    if (D.q == 'agua') { const p = a.toca ? a.p : enAire(a), de = esc.punta(), v = chorro(de, p, !a.toca && p[1] > .5); m.agua = { de, v }; ESTADO.apunta = v; m.mira ??= de; }
    else { const p = a.toca ? a.p : null; if (p && D.p) { for (let i = 0; i < 3; i++) D.v[i] += (lim((p[i] - D.p[i]) / dt, -11, 11) - D.v[i]) * min(1, dt * 22); m.frota = { p, v: D.v }; } D.p = p; }
  }
  if (cogida || tToalla > 0) toque = 0; if (!m.mira) { const c = esc.cam.position; if (raton && !tactil && j.fase != 'fin') { const { o, d } = esc.rayo(...raton); m.mira = o.map((v, i) => v + d[i] * 3); } else m.mira = [c.x * .8, c.y * .9, c.z * .8]; }
  if (lodo < 1) { lodo = min(1, lodo + dt * 1.7); const l = perro.pelo; for (let g = 0; g < l.n; g++) l.barro[g] = perro.lodo[g] * lim(lodo * 2.2 - l.P0[g * 3 + 1] * .5, 0, 1); }
  const A = performance.now(); j.paso(dt, m); ms += (performance.now() - A - ms) * .05;
  for (const { q, d } of j.sucesos) {
    if (q == 'aviso') { son.gime(); navigator.vibrate?.([20, 50, 20]); } else if (q == 'cristal') { son.gota(d); esc.temblor = min(1, esc.temblor + d * 2.5); if (d > .035 && t - vib > .1) { vib = t; navigator.vibrate?.(8); } } else if (q == 'toalla') { son.pano(); esc.manchaToalla(d[0] / (esc.W / esc.H), lim(1.02 - d[1], 0, 1), 4 + Math.random() * 7); } else if (q == 'empapa') frase(d > 45 ? 'Perdido de agua.' : 'Te ha salpicado.', 1.6, true); else if (q == 'libra') frase('Te has librado.', 1.6, true); else if (q == 'fin') resultado();
  } j.sucesos.length = 0; const ta = j.toalla > .5; if (ta != arribaT) { arribaT = ta; if (!ta) son.toalla(false); }
  const g = perro.onda(0, 1.15), v = g - G0; G0 = g; if (v * sG < 0 && Math.abs(g) > .12) son.oreja(min(1, Math.abs(g)), min(1, .3 + perro.mo * 2), j.lento); if (v) sG = v;
  esc.encharca(j.g.suelo, dt); golpeS += ((j.golpe ? 1 : 0) - golpeS) * min(1, dt * 8); son.sigue({ sale: m.agua && j.fase != 'fin' ? 1 : 0, golpea: golpeS, frota: j.frotando, moj: j.mojFrota || 0, fase: perro.jadeo, jadeo: perro.boca > .25 && perro.fase != 'sacude' ? 1 : 0, toalla: j.toalla, lento: j.lento }); guia();
  const bar = j.fase == 'espera' ? 1 : j.fase == 'fin' ? 0 : j.t / MINUTO; if (Math.abs(bar - barra) > .002) { barra = bar; $('#sol').style.transform = `scaleX(${bar})`; } bt.classList.toggle('ya', perro.fase == 'aviso'); bt.style.opacity = 1 - j.toalla;
}
let vib = 0, golpeS = 0, barra = -1, L = null, LW = 0, LH = 0; const libre = () => ({ t: innerHeight < 480 ? 8 : $('header').getBoundingClientRect().bottom + 4, b: $('#barra').getBoundingClientRect().top - 4 });
function mide(dt) { const W = lienzo.clientWidth, H = lienzo.clientHeight; if (!L || W != LW || H != LH) { L = libre(); LW = W; LH = H; } esc.encuadra(W, H, L, dt, j.fase == 'fin' ? 1 : 0); Object.assign(ESTADO, { vidrio: j.vidrio, toalla: j.toalla, tira: j.tira, t, fin: j.fase == 'fin' }); if (!ESTADO.apunta) { const a = esc.bocal().toArray(); ESTADO.apunta = chorro(a, [.3, 1.5, .4], false); } }
let tb = 0, fps = 60, mal = 0, cuadros = 0, medio = false, pelos = 1;
function bucle(T) {
  requestAnimationFrame(bucle); const d = (T - tb) / 1000; if (toque > 9 && d < .03 && (medio = !medio)) return; tb = T; if (d <= 0 || d > .5) return; const dt = min(d, 1 / 30); vida(dt); mide(dt); esc.pon(ESTADO, dt); esc.pinta(); // si nadie toca, a medio ritmo: ahorra batería
  fps += (1 / d - fps) * .05; if (toque < 9 && ++cuadros > 50) { mal = fps < 44 ? mal + d : 0; if (mal > .8) { mal = 0; cuadros = 0; if (esc.escala > .7) esc.escala *= .84; else if (pelos > .45) esc.pelaje.cuantos(pelos *= .75); else if (esc.escala > .5) esc.escala *= .84; } } // si va justo: menos nitidez, luego menos pelos y más gordos
  if (q.has('fps')) $('#fps').textContent = `${fps.toFixed(0)} fps · motor ${ms.toFixed(1)} ms · ${perro.pelo.n} mechones · ${esc.pelaje.g.instanceCount} pelos · ${esc.r.domElement.width}×${esc.r.domElement.height}`;
}
document.addEventListener('visibilitychange', () => { if (document.hidden) { sueltaTodo(); son.c?.suspend(); } else son.c?.resume(); }); lienzo.addEventListener('webglcontextrestored', () => location.reload());
// Para las pruebas: ?para no arranca el bucle y perro.haz(segundos) adelanta el reloj y pinta el último cuadro
window.perro = { p: perro, j, esc, son, dedos, abajo, mueve, arriba, coge, suelta, otra, get frase() { return dicho; }, haz(s, pinta = true) { for (let i = 0, n = Math.round(s * 60); i < n; i++) { vida(1 / 60); mide(1 / 60); } esc.pon(ESTADO, 1 / 60); if (pinta) esc.pinta(); return { fase: j.fase, humor: perro.fase, limpio: j.limpio, seco: j.seco, mojado: perro.mo, vidrio: j.vidrio.length, tapado: j.tapado, gotas: j.g.n, frase: dicho }; } };
mide(1); if (q.has('para')) { esc.pon(ESTADO, 1); esc.pinta(); } else requestAnimationFrame(bucle); document.body.classList.add('lista');
