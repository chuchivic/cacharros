import { Vector3 } from 'three';
import { Ducha, buena, mandoPara, IDEAL, lim } from './fisica.js';
import { Escena, suave, MANDO } from './escena.js';
import { Sonido } from './sonido.js';
const $ = s => document.querySelector(s), { min, max, abs, hypot, random, PI, exp } = Math, q = new URLSearchParams(location.search), nodo = $('#escena'), calma = matchMedia('(prefers-reduced-motion:reduce)').matches, tactil = matchMedia('(pointer:coarse)').matches;
let esc; try { esc = new Escena(nodo); } catch (e) { console.error(e); $('#no').textContent = 'Este navegador no puede dibujar el baño. Prueba con otro más nuevo.'; $('#no').hidden = false; throw e; }
const son = new Sonido, agua = new Ducha, RECORRIDO = 4 * PI / 3, PACIENCIA = 26; // radianes de tope a tope; segundos de pelea como mucho antes de que se abra la pared
let t = 0, meta = agua.p, fase = 'pelea', tf = 0, est = 'hiela', quemadas = 0, heladas = 0, ganadas = 0, bien = 0, tToca = null, tMueve = -9, tGolpe = 0, tFin = null, cadena = null, conCadena = false, tCadena = null, canta = 0, tCanta = 0, tQueja = 0, tDiente = 0, pSuena = agua.p, tironPal = 0;

let dicho = ''; const frase = s => { if (s != dicho) $('#frase').textContent = dicho = s; };
const pasa = f => { fase = f; tf = 0; };

// ---------- lo que va pasando: pelea, se abre la pared, se ve venir el agua y a gusto ----------
function abre() { pasa('cae'); esc.tira(); }
function siente() { // solo cuenta lo que nota la piel, no lo que se pide
  const T = agua.piel; if (T > 45 && est != 'quema') { est = 'quema'; quemadas++; tGolpe = t; tQueja = 0; navigator.vibrate?.([30, 40, 30]); if (fase != 'gusto' || tCadena == null) frase(quemadas > 1 ? '¡Quema otra vez!' : '¡Quema!'); } else if (T < 29 && est != 'hiela') { est = 'hiela'; heladas++; tGolpe = t; tQueja = 0; navigator.vibrate?.(40); frase('¡Y ahora, helada!'); } else if (T > 34 && T < 42) est = '';
}
function gana() {
  ganadas++; son.premio(); tCanta = t + .7; navigator.vibrate?.(20); if (esc.caida < 0) { frase(quemadas ? 'Lo tienes. Y mira por dónde venía.' : '¡A la primera! Mira por qué cuesta tanto.'); abre(); } else frase(tCadena != null ? 'Ha vuelto sola. Ni tocarla.' : 'Ahí. Ahora, ni tocarla.'); pasa('gusto'); tFin = t + (ganadas == 1 ? 2.2 : 1); tCadena = null; cadena = ganadas == 2 && !conCadena ? t + 6 : null;
}
function pierde() { pasa('ve'); bien = 0; tFin = null; cadena = null; $('#fin').hidden = true; }

// ---------- el dedo: en el mando, lo gira; en cualquier otro sitio, de lado ----------
let dedo = null, da = null; const xy = e => { const b = nodo.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; };
const enMando = (x, y) => { const [a, b] = esc.mando; return hypot(x - a, y - b) < max(56, .25 * esc.pxm); };
function pide(p) { p = lim(p, 0, 1); if (p == meta) return; meta = p; tMueve = t; tToca ??= t; }
function abajo(id, x, y) { if (dedo != null) return; dedo = id; da = { x, y, gira: enMando(x, y) }; }
function mueve(id, x, y) {
  if (id != dedo || !da) return; const dx = x - da.x, dy = y - da.y, R = MANDO * esc.pxm; let g = dx / max(62, R * 1.35);
  if (da.gira) { const [a, b] = esc.mando, rx = da.x - a, ry = da.y - b, r = hypot(rx, ry); g = r < R * .3 ? dx / R : (rx * dy - ry * dx) / r / max(r, R * .75); } // lo que avanza el dedo alrededor del eje
  da.x = x; da.y = y; pide(meta + g / RECORRIDO);
}
function arriba(id) { if (id == dedo) dedo = da = null; }
nodo.addEventListener('pointerdown', e => { if (e.button > 0) return; son.abre(); cierra(); try { nodo.setPointerCapture(e.pointerId); } catch { /* ya se ha ido */ } abajo(e.pointerId, ...xy(e)); });
nodo.addEventListener('pointermove', e => { if (e.pointerId == dedo) mueve(e.pointerId, ...xy(e)); else if (e.pointerType == 'mouse') nodo.style.cursor = enMando(...xy(e)) ? 'grab' : 'ew-resize'; });
for (const n of ['pointerup', 'pointercancel']) nodo.addEventListener(n, e => arriba(e.pointerId)); nodo.addEventListener('contextmenu', e => e.preventDefault());
nodo.addEventListener('wheel', e => { e.preventDefault(); pide(meta - e.deltaY / 2600); }, { passive: false });
addEventListener('keydown', e => { const d = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key]; if (!d || e.target.closest?.('button,a')) return; e.preventDefault(); son.abre(); pide(meta + d * .025); });
const cierra = () => { $('#panel').hidden = true; $('#ajustes').setAttribute('aria-expanded', false); };
$('#ajustes').onclick = () => { const a = $('#panel').hidden; $('#panel').hidden = !a; $('#ajustes').setAttribute('aria-expanded', a); }; $('#son').onclick = e => { son.abre(); e.currentTarget.setAttribute('aria-pressed', son.calla()); }; if (!tactil) $('#teclas').hidden = false;

// ---------- cada cuadro ----------
function vida(dt) {
  t += dt; tf += dt; agua.p += (meta - agua.p) * min(1, dt * 20); if (abs(meta - agua.p) < 2e-4) agua.p = meta; if (abs(agua.p - pSuena) > .035) { pSuena = agua.p; son.chirria(agua.p); navigator.vibrate?.(4); }
  agua.fria += ((tCadena != null && t - tCadena < 5.5 ? .38 : 1) - agua.fria) * min(1, dt * 3); agua.paso(dt); siente();
  if (fase == 'pelea' && tToca != null) { const vueltas = quemadas && heladas; if (vueltas && t - tGolpe > 1.3 || t - tToca > PACIENCIA) { abre(); frase('Mira por dónde viene el agua.'); } }
  if (fase == 'cae' && tf > 3.2) pasa('ve');
  // con la pared abierta: si lo que entra está bien y el mando quieto, solo queda esperar
  if (fase == 've' && !agua.lista) { if (buena(agua.entrada) && t - tMueve > .5) frase('Ya viene…'); else if (dicho == 'Ya viene…' && t - tMueve < .3) frase('Mira por dónde viene el agua.'); }
  bien = agua.lista ? bien + dt : 0; if (fase != 'gusto' && bien > .8 && (t - tMueve > .8)) gana();
  if (fase == 'gusto') { if (tCadena == null && !buena(agua.entrada) && t - tMueve < .5) pierde(); else if (tCadena != null && t - tCadena > 7 && agua.lista) gana(); }
  if (tFin != null && t > tFin && esc.caida > 2.4) { tFin = null; $('#fin').hidden = false; }
  if (cadena != null && t > cadena && dedo == null) { cadena = null; conCadena = true; tCadena = t; tironPal = 1; son.cadena(); frase('Alguien ha tirado de la cadena…'); $('#fin').hidden = true; }
  if (fase == 'gusto' && tCadena != null && t - tMueve < .3) { tCadena = null; pierde(); }
  tironPal *= exp(-dt * 2.4); canta += ((fase == 'gusto' && agua.lista ? 1 : 0) - canta) * min(1, dt * 4);
  if (canta > .5 && t > tCanta) tCanta = t + son.canta() + 4.5;
  if (est == 'quema' && t > tQueja) { son.ay(); tQueja = t + .75 + random() * .7; } if (est == 'hiela' && t > tQueja) { son.brr(); tQueja = t + 2 + random() * 1.6; } if (agua.piel < 27 && t > tDiente) { son.dientes(); tDiente = t + .075; }
  son.sigue(agua.caudal, suave((agua.salida - 40) / 16), esc.per.pita || 0);
  const [suelta, golpe] = esc.tejasCaen(dt, calma); if (suelta) son.suelta(); if (golpe) { son.rompe(); if (golpe > 1) navigator.vibrate?.(5); }
}
function dibuja(dt) { esc.gira(agua.p); esc.llena(agua, dt); esc.per.vive(dt, t, agua.piel, canta, calma); esc.llueve(dt, agua.salida, agua.caudal); esc.humea(dt, agua.salida, esc.per.pita, canta); esc.palanca.rotation.z = -tironPal * .5; esc.pato.position.y = .045 + abs(Math.sin(t * 6.2)) * canta * .02; esc.pato.rotation.z = Math.sin(t * 2.2) * .04 + Math.sin(t * 6.2) * canta * .12; }
// lo que dejan libre la cabecera y los botones. Tumbado, la cabecera y la explicación van a los lados
let L = null; const ojo = new Vector3;
function mide(dt) {
  const W = nodo.clientWidth, H = nodo.clientHeight, ancho = W / H > 1.25, bajo = H < 480 && ancho, f = !$('#fin').hidden, n = { t: bajo ? 6 : $('header').getBoundingClientRect().bottom + (ancho ? -30 : 2), b: bajo ? H - 6 : (f ? $('#fin') : $('#ajustes')).getBoundingClientRect().top - 6 }, k = dt > .5 ? 1 : 1 - exp(-dt * 5); L = L ? { t: L.t + (n.t - L.t) * k, b: L.b + (n.b - L.b) * k } : n;
  esc.ventana.visible = !bajo; // con poco alto, la frase cae encima
  ojo.set(ancho ? .1 : .02, 1.09, .1); esc.encuadra(W, H, L, ojo, ancho ? 2.1 : 1.62, 2.44, dt);
}
let ta = 0, fps = 60, mal = 0, cuadros = 0;
function bucle(T) {
  requestAnimationFrame(bucle); const d = (T - ta) / 1000; ta = T; if (d <= 0 || d > .5) return; const dt = min(d, 1 / 15); vida(dt); mide(dt); dibuja(dt); esc.pinta();
  fps += (1 / d - fps) * .05; if (++cuadros > 60) { mal = fps < 42 ? mal + d : 0; if (mal > 1) { mal = 0; cuadros = 0; if (esc.escala > .55) esc.escala *= .82; else if (esc.r.shadowMap.type != 1) { esc.r.shadowMap.type = 1; esc.sol.shadow.mapSize.set(1024, 1024); esc.sol.shadow.map?.dispose(); esc.sol.shadow.map = null; esc.s.traverse(o => { if (o.material?.needsUpdate !== undefined) o.material.needsUpdate = true; }); } } } // si va justo, menos nitidez y luego sombras sencillas
  if (q.has('fps')) $('#fps').textContent = `${fps.toFixed(0)} fps · ${esc.r.domElement.width}×${esc.r.domElement.height} · ${esc.r.info.render.calls} llamadas`;
}
document.addEventListener('visibilitychange', () => { if (document.hidden) { dedo = da = null; son.c?.suspend(); } else son.c?.resume(); }); nodo.addEventListener('webglcontextrestored', () => location.reload());
// Para las pruebas: ?para no arranca el bucle y ducha.haz(segundos) adelanta el reloj y pinta el último cuadro
window.ducha = { esc, son, agua, pide, ideal: mandoPara(IDEAL), get estado() { return { fase, t, p: agua.p, meta, piel: agua.piel, entrada: agua.entrada, salida: agua.salida, quemadas, heladas, ganadas, abierta: esc.caida >= 0, cadena: tCadena != null, frase: dicho }; }, haz(s, pinta = true) { for (let i = 0; i < s * 60; i++) { vida(1 / 60); mide(1 / 60); dibuja(1 / 60); } if (pinta) esc.pinta(); return this.estado; } };
frase('Está helada. Gira el grifo.'); mide(1); for (let i = 0; i < 50; i++) dibuja(1 / 60); if (q.has('para')) esc.pinta(); else requestAnimationFrame(bucle); document.body.classList.add('lista');
