import { Vector3 } from 'three';
import { Vuelta, MESAS, FUEGO, NC, NR, TECHO, ENCIMERA } from './fisica.js';
import { Escena } from './escena.js';
import { Sonido } from './sonido.js';
const $ = s => document.querySelector(s), { min, max, abs, hypot, random, PI, exp } = Math, lim = (v, a, b) => v < a ? a : v > b ? b : v, q = new URLSearchParams(location.search), nodo = $('#escena'), calma = matchMedia('(prefers-reduced-motion:reduce)').matches, tactil = matchMedia('(pointer:coarse)').matches;
let esc; try { esc = new Escena(nodo); } catch (e) { console.error(e); $('#no').textContent = 'Este navegador no puede dibujar la cocina. Prueba con otro más nuevo.'; $('#no').hidden = false; throw e; }
const son = new Sonido, guarda = (k, v) => { try { localStorage.setItem('vuelta.' + k, v); } catch { /* sin sitio */ } }, lee = k => { try { return +localStorage.getItem('vuelta.' + k) || 0; } catch { return 0; } };
const NOMBRES = ['Bien cuajada', 'Jugosa', 'De doce huevos', 'Con prisa'];
let alcanzada = lim(lee('mesa'), 0, 3), mesa = q.has('mesa') ? lim((+q.get('mesa') || 1) - 1, 0, 3) : alcanzada, marca = lee('marca'), racha = 0, v = null, t = 0, lento = 1, acabado = false, tFin = 0, intentos = 0, teclado = null, contado = false, usado = { plato: false, vuelta: false }, amago = { plato: 0, vuelta: 0 }, quieto = 0;

// ---------- lo que se dice ----------
let dicho = ''; const frase = s => { if (s != dicho) $('#frase').textContent = dicho = s; }, una = a => a[random() * a.length | 0];
const INICIO = ['Bien cuajada, para empezar. Ponle el plato encima.', 'Jugosa, como tiene que ser. El plato encima.', 'De doce huevos: pesa lo suyo. El plato encima.', '¡Que se quema! El plato, rápido.'];
function veredicto() {
  const r = v.resultado, d = v.donde || new Set; intentos++;
  if (r == 'bien') return; // lo dice al entrar en la sartén
  racha = 0;
  const dichos = {
    mitad: ['Media en el plato y media en la sartén. Más decidido.', 'La mitad se ha quedado pegada. Sin miedo, de golpe.'],
    pegada: ['Se ha quedado pegada en la sartén. Más rápido.', 'Ni se ha movido. Un tirón más seco.'],
    rota: ['En el plato, pero hecha trozos. Revuelto también se come.', 'Rota. Un pelo más rápido y sale entera.'],
    techo: d.has('campana') ? ['A la campana. Eso ya no hay quien lo limpie.', 'Contra la campana. Con menos brío.'] : ['Al techo. Y ahí se queda.', 'Al techo. La próxima, menos fuerza.'],
    perro: ['Para el perro. Él, encantado.', 'El perro no se lo cree. Menos fuerza.'],
    suelo: v.platoRoto ? ['Al suelo, plato incluido.', 'Plato roto y tortilla al suelo. Con más calma.'] : ['Al suelo. Menos fuerza, que se escapa el plato.', 'Al suelo. El plato no aguanta tanto tirón.'],
    encimera: ['En la encimera. Tanto tirón y el plato se escapa.', 'Fuera del plato. Menos fuerza.'],
    plato: ['Se te ha escapado el plato.'], quemada: ['Quemada. Con este fuego no hay tiempo de pensarlo.', 'Quemada, y la alarma sonando. Más rápido.']
  };
  frase(una(dichos[r] || ['Otra.']));
}
function dentro() {
  racha++; if (racha > marca) { marca = racha; guarda('marca', marca); } son.premio();
  const ultima = mesa == 3, sube = !ultima && mesa + 1 > alcanzada; if (sube) { alcanzada = mesa + 1; guarda('mesa', alcanzada); } pinta();
  frase(racha > 1 ? `¡Dentro! Llevas ${racha} seguidas.` : intentos == 0 ? '¡A la primera, y entera!' : '¡Dentro, y entera!');
  if (ultima && !contado) { contado = true; setTimeout(() => { $('#fin').hidden = false; }, 1600); }
}

// ---------- una tortilla detrás de otra ----------
function nueva(n = mesa) {
  if (n != mesa) intentos = 0; mesa = n; v = new Vuelta(mesa); esc.nueva(v); acabado = false; tFin = 0; teclado = null; quieto = 0; dedo = null; frase(INICIO[mesa]); pinta();
}
function sigue() { nueva(v.resultado == 'bien' && mesa < 3 ? mesa + 1 : mesa); }

// ---------- el dedo: en la encimera, lleva el plato; con el plato puesto, sujeta y da la vuelta ----------
let dedo = null, d0 = null; const xy = e => { const b = nodo.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; };
function abajo(id, x, y) {
  if (dedo != null) return; son.abre();
  if (acabado) { if (tFin > .5) sigue(); return; }
  dedo = id; d0 = { x, y }; const f = v.fase;
  if (f == 'cuaja') { if (v.coge()) { usado.plato = true; v.lleva(...esc.enPlano(x, y)); } }
  else if (f == 'tapada') { if (v.sujeta()) navigator.vibrate?.(6); }
}
function mueve(id, x, y, T = performance.now()) {
  if (id != dedo) return; const f = v.fase;
  if (f == 'lleva') v.lleva(...esc.enPlano(x, y));
  else if ((f == 'tapada' || f == 'vuelta') && v.cogido) { const H = nodo.clientHeight; v.tira((d0.y - y) / H, (x - d0.x) / H, T / 1000); if (v.fase == 'vuelta') usado.vuelta = true; }
}
function arriba(id) { if (id != dedo) return; dedo = null; if (v.fase == 'lleva') v.deja(); else v.suelta(); }
nodo.addEventListener('pointerdown', e => { if (e.button > 0) return; cierra(); try { nodo.setPointerCapture(e.pointerId); } catch { /* ya se ha ido */ } abajo(e.pointerId, ...xy(e)); });
nodo.addEventListener('pointermove', e => { if (e.pointerId == dedo) for (const c of e.getCoalescedEvents?.().length ? e.getCoalescedEvents() : [e]) mueve(e.pointerId, ...xy(c), c.timeStamp); });
for (const n of ['pointerup', 'pointercancel']) nodo.addEventListener(n, e => arriba(e.pointerId)); nodo.addEventListener('contextmenu', e => e.preventDefault());
// con teclado: P pone el plato; espacio da la vuelta (con mayúsculas, de un tirón; con Ctrl, flojo); otra vez, la siguiente
addEventListener('keydown', e => {
  if (e.target.closest?.('button,a')) return; const k = e.key.toLowerCase(); if (k != 'p' && k != ' ' && k != 'enter') return; e.preventDefault(); son.abre();
  if (acabado) { if (tFin > .3) sigue(); return; } if (teclado) return;
  if (v.fase == 'cuaja' && v.coge()) { usado.plato = true; teclado = { que: 'plato', t: 0, luego: k != 'p' ? (e.shiftKey ? .1 : e.ctrlKey || e.altKey ? .6 : .26) : 0 }; }
  else if (v.fase == 'tapada' && k != 'p') { v.sujeta(); usado.vuelta = true; teclado = { que: 'tira', t: 0, T: e.shiftKey ? .1 : e.ctrlKey || e.altKey ? .6 : .26 }; }
});
function teclea(dt) {
  const k = teclado; if (!k) return; k.t += dt;
  if (k.que == 'plato') { v.lleva(0, v.y0 + v.S.H + .08); if (k.t > .45) { v.deja(); teclado = k.luego ? { que: 'espera', t: 0, T: k.luego } : null; } }
  else if (k.que == 'espera') { if (v.fase == 'tapada') { v.sujeta(); teclado = { que: 'tira', t: 0, T: k.T }; } else if (k.t > 1) teclado = null; }
  else if (k.que == 'tira') { v.tira(.32 * min(1, k.t / k.T)); if (k.t >= k.T) { v.suelta(); teclado = null; } }
}

// ---------- ajustes: sonido y mesas ----------
const cierra = () => { $('#panel').hidden = true; $('#ajustes').setAttribute('aria-expanded', false); };
$('#ajustes').onclick = () => { const a = $('#panel').hidden; $('#panel').hidden = !a; $('#ajustes').setAttribute('aria-expanded', a); }; $('#son').onclick = e => { son.abre(); e.currentTarget.setAttribute('aria-pressed', son.calla()); }; if (!tactil) $('#teclas').hidden = false;
const mesas = $('#mesas'); NOMBRES.forEach((n, i) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = n; b.onclick = () => { son.abre(); nueva(i); cierra(); }; mesas.append(b); });
function pinta() { [...mesas.children].forEach((b, i) => { b.disabled = i > alcanzada; b.setAttribute('aria-pressed', i == mesa); }); $('#marca').textContent = marca ? `Mejor racha: ${marca} ${marca == 1 ? 'vuelta' : 'vueltas seguidas'}.` : ''; }

// ---------- cada cuadro ----------
const tocaAntes = {};
function vida(dt) {
  t += dt; teclea(dt);
  const T = !calma && v.fase == 'vuela' && v.tf < .55 ? .4 : 1; lento += (T - lento) * min(1, dt * 10);
  if (quieto < 3) v.paso(dt * lento);
  for (const s of v.sucesos) {
    if (s.q == 'clac') { son.clac(); navigator.vibrate?.(10); } else if (s.q == 'deja') son.posa();
    else if (s.q == 'golpe') { if (s.f > .45 && (tocaAntes[s.en] ?? -9) < t - .09) { tocaAntes[s.en] = t; son.golpe(s.en, s.f, s.m); if (s.f > 1.2) navigator.vibrate?.(14); if (s.en != 'loza' && s.en != 'sarten' && s.f > 1) { const [x, y] = v.tor.centro(v.tor.lista[0]); esc.echa(x, y, 0, { n: 2, o: .2, r: .03, v: .1, vida: 1 }); } } }
    else if (s.q == 'gota') { if (s.en == 'sarten' && (tocaAntes.gota ?? -9) < t - .05) { tocaAntes.gota = t; son.gota(); } }
    else if (s.q == 'abre') { son.escapa(); son.guau(.3); navigator.vibrate?.(20); }
    else if (s.q == 'platoRoto') { son.rompe(s.f); esc.rompe(s.x, s.y, s.f); navigator.vibrate?.([30, 20, 30]); }
    else if (s.q == 'perro') { son.nam(); esc.come = 1.6; }
    else if (s.q == 'dentro') { son.sisea(1.3); const [x, y] = v.sarten.mundo(0, .02); esc.echa(x, y, 0, { n: 8, o: .3, r: .06, v: .3 }); if (v.resultado == 'bien') dentro(); }
    else if (s.q == 'fin') { if (s.r == 'quemada') { son.alarma(); const [x, y] = v.sarten.mundo(0, .02); esc.echa(x, y, 0, { n: 12, gris: .2, o: .6, r: .08, v: .35, vida: 3 }); } }
  }
  v.sucesos.length = 0;
  if (!acabado && (v.fase == 'fin' || v.fase == 'hecha')) { acabado = true; tFin = 0; veredicto(); }
  if (acabado) { tFin += dt; if (v.resultado == 'bien' ? tFin > 1.1 : tFin > 4.2) sigue(); }
  // todo se para cuando ya no se mueve nada, para no gastar
  quieto = acabado && tFin > 2.5 ? quieto + dt : 0;
  if (v.fase == 'tapada' && !v.cogido && dicho == INICIO[mesa]) frase(tactil ? 'Y ahora, de un tirón hacia arriba.' : 'Y ahora, arrastra hacia arriba de un tirón.');
  const S = v.sarten, enFuego = S.y < FUEGO + .06, [cx, cy] = v.tor.centro(v.tor.lista[0]), metida = abs(cx - S.x) < v.S.Rr && abs(cy - S.y) < .08;
  son.sigue(dt, enFuego ? (metida ? .85 : .45) + .3 * v.tostado : metida ? .3 : 0, ['vuelta', 'asienta'].includes(v.fase) ? abs(v.mano.w) : 0, v.quema && !acabado ? .3 + .7 * v.tostado : 0);
}
function dibuja(dt) {
  esc.pon(v, t, dt);
  // el amago: el plato hace como que va a la sartén; luego, la sartén como que gira
  if (amago.plato && v.fase == 'cuaja') { esc.plato.position.x += amago.plato * .09; esc.plato.position.y += amago.plato * .05; esc.plato.rotation.z = amago.plato * .6; }
  if (amago.vuelta && v.fase == 'tapada') { const p = new Vector3(v.mano.px, v.mano.py, 0), a = -amago.vuelta * .35; for (const o of [esc.sarten, esc.plato, esc.tor.o]) { const x = o.position.x - p.x, y = o.position.y - p.y; o.position.x = p.x + x * Math.cos(a) - y * Math.sin(a); o.position.y = p.y + x * Math.sin(a) + y * Math.cos(a) + amago.vuelta * .03; o.rotation.z += a; } }
}
if (window.Amago) { Amago(nodo, g => { amago.plato = g; }, { de: [], puede: () => v.fase == 'cuaja' && !usado.plato && dedo == null && !teclado }); Amago(nodo, g => { amago.vuelta = g; }, { de: [], puede: () => v.fase == 'tapada' && !usado.vuelta && dedo == null && !teclado }); }

// la cámara: la sartén y el plato; si algo vuela, lo sigue hasta donde caiga
let L = null; const libre = () => ({ t: $('header').getBoundingClientRect().bottom + 4, b: ($('#fin').hidden || innerHeight < 480 && innerWidth >= 560 ? $('#ajustes') : $('#fin')).getBoundingClientRect().top - 6 }), ojo = new Vector3, caja = [0, 0, 0, 0];
function mide(dt) {
  const W = nodo.clientWidth, H = nodo.clientHeight, n = libre(), k = dt > .5 ? 1 : 1 - exp(-dt * 5); L = L ? { t: L.t + (n.t - L.t) * k, b: L.b + (n.b - L.b) * k } : n; const ancho = max(120, L.b - L.t) / W;
  let alto = max(.8, .8 * ancho), prisa = 3; const ancha = max(0, alto / ancho - 1); if (ancha > .3) alto = max(alto, 1.05); ojo.set(min(.42, -.19 + ancha * .62), FUEGO + .1 - min(.2, ancha * .25), 0); // en pantalla ancha se ve también el perro
  const vuela = v.fase == 'vuela' || v.fase == 'fin' && v.donde?.size;
  if (vuela) { const T = v.tor; let x0 = v.sarten.x - .15, x1 = v.sarten.x + .15, y0 = ENCIMERA - .05, y1 = v.sarten.y + .1; for (let i = 0; i < NC; i++) { if (T.comida[i]) continue; for (let r = 0; r < NR; r += 2) { const a = T.x[(i * NR + r) * 2], b = T.x[(i * NR + r) * 2 + 1]; x0 = min(x0, a); x1 = max(x1, a); y0 = min(y0, b); y1 = max(y1, b); } } if (v.perro) { x1 = max(x1, 1.2); y0 = min(y0, 0); }
    y1 = min(TECHO + .05, y1); y0 = max(-.02, y0); caja[0] += (x0 - caja[0]) * min(1, dt * 6); caja[1] += (y0 - caja[1]) * min(1, dt * 6); caja[2] += (x1 - caja[2]) * min(1, dt * 6); caja[3] += (y1 - caja[3]) * min(1, dt * 6);
    alto = max(alto, (caja[3] - caja[1]) * 1.25 + .1, (caja[2] - caja[0]) * 1.2 * ancho); alto = min(alto, 2.9); ojo.set((caja[0] + caja[2]) / 2, (caja[1] + caja[3]) / 2, 0); prisa = 4; }
  else { caja[0] = v.sarten.x - .15; caja[1] = ENCIMERA - .05; caja[2] = v.sarten.x + .15; caja[3] = v.sarten.y + .1; }
  if (!vuela) ojo.y += max(0, alto - .6) * .12;
  esc.encuadra(W, H, L, ojo, alto, dt, prisa);
}
let ta = 0, fps = 60, mal = 0, cuadros = 0;
function bucle(T) {
  requestAnimationFrame(bucle); const d = (T - ta) / 1000; ta = T; if (d <= 0 || d > .5) return; const dt = min(d, 1 / 30); vida(dt); mide(dt); dibuja(dt); esc.pinta();
  fps += (1 / d - fps) * .05; if (++cuadros > 60) { mal = fps < 42 ? mal + d : 0; if (mal > 1) { mal = 0; cuadros = 0; if (esc.escala > .55) esc.escala *= .82; else if (esc.r.shadowMap.type != 1) { esc.r.shadowMap.type = 1; esc.sol.shadow.mapSize.set(1024, 1024); esc.sol.shadow.map?.dispose(); esc.sol.shadow.map = null; esc.s.traverse(o => { if (o.material?.needsUpdate !== undefined) o.material.needsUpdate = true; }); } } } // si va justo, menos nitidez y luego sombras sencillas
  if (q.has('fps')) $('#fps').textContent = `${fps.toFixed(0)} fps · ${esc.r.domElement.width}×${esc.r.domElement.height} · ${esc.r.info.render.calls} llamadas`;
}
document.addEventListener('visibilitychange', () => { if (document.hidden) { if (dedo != null) arriba(dedo); son.c?.suspend(); } else son.c?.resume(); }); nodo.addEventListener('webglcontextrestored', () => location.reload());
// Para las pruebas: ?para no arranca el bucle y vuelta.haz(segundos) adelanta el reloj y pinta el último cuadro
window.vuelta = { esc, son, abajo, mueve, arriba, nueva, get v() { return v; }, get estado() { return { mesa, fase: v.fase, resultado: v.resultado, donde: [...(v.donde || [])], racha, marca, alcanzada, frase: dicho, acabado }; }, haz(s, pinta = true) { for (let i = 0; i < s * 60; i++) { vida(1 / 60); mide(1 / 60); dibuja(1 / 60); } if (pinta) esc.pinta(); return this.estado; } };
nueva(mesa); mide(1); dibuja(0); if (q.has('para')) esc.pinta(); else requestAnimationFrame(bucle); document.body.classList.add('lista');
