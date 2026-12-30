import { Patio, Botijo, LLENO, PARRA, lim, mediodia } from './fisica.js';
import { Escena } from './patio.js';
import { Sonido } from './sonido.js';
const $ = s => document.querySelector(s), { min, max, abs, hypot, round, exp } = Math, q = new URLSearchParams(location.search), nodo = $('#escena'), calma = matchMedia('(prefers-reduced-motion:reduce)').matches, tactil = matchMedia('(pointer:coarse)').matches;
let esc; try { esc = new Escena(nodo); } catch (e) { console.error(e); $('#no').textContent = 'Este navegador no puede dibujar el patio. Prueba con otro más nuevo.'; $('#no').hidden = false; throw e; }
const son = new Sonido, patio = new Patio('sevilla', 10), NOMBRE = ['de barro', 'vidriado', 'pintado'], CAPA = ['barro sin nada por fuera', 'barro con esmalte por fuera', 'barro con pintura por fuera'];
// delante, el de barro; en la hornacina, el vidriado y el pintado
patio.botijos.push(new Botijo('barro', .15), new Botijo('vidriado', .15), new Botijo('pintado', .15)); patio.botijos[1].hornacina = patio.botijos[2].hornacina = true;
const RITMO = 150, PANTALLA = 4 * 3600, MUESTRA = 300, LLENA = .95; // segundos de reloj por segundo sin tocar; lo que vale una pantalla de arrastre; cada cuánto se apunta la gráfica; litros por segundo del cántaro
// El calor en motas: tres por grado por encima de 12 con el botijo lleno, así que cada mota vale lo que enfría un tercio de grado un botijo lleno
const POR_GRADO = 3, MOTA = LLENO * 4186 / POR_GRADO;
let echaUlt = 0, t = 0, tiempo = 0, deuda = 0, tMuestra = 0, historia = [], frente = 0, repisa = [1, 2], lleva = null, echa = null, echaK = 0, bebe = null, puertaA = 0, fin = false, tQuieto = 0, tFrase = -9, horas = 0, hCiudad = 0, tFin = 0, veces = 58, textoFin = '';
const acum = patio.botijos.map(() => ({ fuera: 0, dentro: 0 })), visto = new Set(), una = k => !visto.has(k) && visto.add(k);

let dicho = ''; const frase = s => { if (s != dicho) { $('#frase').textContent = dicho = s; tFrase = t; } };
const bf = () => patio.botijos[frente], dif = b => patio.aire - b.T;
const alSol = b => !b.hornacina && b.x >= PARRA && patio.alto >= .3;
const motas = b => b.litros > 0 ? max(0, round((b.T - 12) * POR_GRADO * b.litros / LLENO)) : 0;

// ---------- el reloj ----------
function apunta() { historia.push({ t: tiempo, aire: patio.aire, bulbo: patio.bulbo, b: patio.botijos.map(b => b.litros > 0 ? b.T : null) }); while (historia.length && historia[0].t < tiempo - 13 * 3600) historia.shift(); }
// avanza s segundos de reloj; del de delante se van soltando las motas que salen con las gotas y las que entran del aire y del sol
function avanza(s, suelta = true) {
  while (s > 1e-6) { const d = min(s, MUESTRA - tMuestra); patio.pasa(d); tiempo += d; tMuestra += d; s -= d; patio.botijos.forEach((b, i) => { acum[i].fuera += b.sale * d; acum[i].dentro += b.entra * d; }); if (tMuestra >= MUESTRA - 1e-6) { tMuestra = 0; apunta(); } }
  const b = bf(), a = acum[frente], sol = alSol(b) ? min(1, b.deSol / max(1, b.entra)) : 0; let n = 0;
  while (a.fuera >= MOTA && n++ < 5) { a.fuera -= MOTA; if (suelta) { esc.sale(); if (Math.random() < .4) son.gota(); } }
  n = 0; while (a.dentro >= MOTA && n++ < 5) { a.dentro -= MOTA; if (suelta) esc.entra(Math.random() < sol); }
  patio.botijos.forEach((_, i) => { if (i != frente) acum[i].fuera = acum[i].dentro = 0; }); a.fuera = suelta ? min(a.fuera, MOTA * 2) : 0; a.dentro = suelta ? min(a.dentro, MOTA * 2) : 0;
}

// ---------- llenar, beber, traer otro, la puerta y la ciudad ----------
function empiezaLlenar() { if (bebe) return; const b = bf(); if (b.litros >= LLENO - .01) { frase('Ya está lleno.'); return; } echa = echaUlt = frente; frase('Glu, glu…'); navigator.vibrate?.(8); }
function acabaLlenar() {
  if (echa == null) return; const b = patio.botijos[echa]; echa = null; if (b.litros <= 0) return;
  const lleno = b.litros >= LLENO - .01;
  if (!visto.has('lleno')) { visto.add('lleno'); frase(`${lleno ? 'Lleno' : 'Medio lleno'}. Ahora pasa las horas: arrastra de lado.`); } else frase(lleno ? 'Lleno.' : 'Medio lleno.');
}
function beber() {
  son.abre(); if (bebe || echa != null) return; const b = bf(); if (b.litros < .05) { frase('Está vacío. Llénalo primero.'); return; }
  bebe = { i: frente, t: 0, alza: 0, inclina: 0, chorro: 0, dicho: false }; lleva = null;
}
function trago() { // al salir el chorro: ¿está fresca?
  const b = patio.botijos[bebe.i], d = dif(b), wb = patio.bulbo, fresca = d >= 4 || d >= 2 && d >= .6 * (patio.aire - wb);
  if (fresca) { frase(`¡Fresquita! ${round(b.T)}°, con el aire a ${round(patio.aire)}°.`); son.bien(); if (!fin) bebe.fin = true; }
  else if (d < -1) frase(`¡Está caliente! ${round(b.T)}°.`);
  else frase(`Del tiempo: ${round(b.T)}°.${b.clase == 'barro' ? ' Dale unas horas.' : ''}`);
}
function explica(b) { // la explicación, una vez; el límite sigue al día, porque cambia con la hora y la ciudad
  fin = true; veces = round((2.501e6 - 2370 * b.T) / (4186 * 10)); cuentaFin(); $('#fin').hidden = false; tFin = t; window.Siguiente?.(20000); // que dé tiempo a leerla
}
// al seguir jugando, la explicación se pliega a su primera frase y le deja sitio al patio
const pliega = si => { if (fin) $('#fin').classList.toggle('corto', si); }; $('#mas').onclick = () => { pliega(false); tFin = t; };
function cuentaFin() {
  const T = round(patio.bulbo), d = round(patio.aire) - T, s = `<b>El barro suda, y cada gota que se seca se lleva calor del agua.</b><span> Un solo gramo enfría ${veces} gramos de agua diez grados. Pero cuanto más fría, más calor le entra del aire: su límite, ahora, son ${T}° (el bulbo húmedo), ${d > 0 ? `${d} menos que` : 'lo mismo que'} el aire. Con aire húmedo enfría menos.</span>`;
  if (s != textoFin) $('#fin p').innerHTML = textoFin = s;
}
// trae uno de la hornacina: se pone donde estaba el de delante, y este sube a su hueco
function trae(i) {
  if (i == frente || bebe || echa != null) return; const a = bf(), b = patio.botijos[i], k = repisa.indexOf(i); if (k < 0) return;
  b.x = a.x; b.hornacina = false; a.hornacina = true; repisa[k] = frente; frente = i; lleva = null; esc.motas.length = esc.viajes.length = esc.perlas.length = 0; acum[i].fuera = acum[i].dentro = 0;
  son.coge(); setTimeout(() => son.posa(), 180); navigator.vibrate?.(8); visto.add('trae');
  esc.rotulos = { sale: 0, entra: 0 }; frase(`El ${NOMBRE[i]}: ${CAPA[i]}.${b.litros > 0 ? '' : ' Llénalo.'}`);
}
function puerta() { patio.puerta = !patio.puerta; son.puerta(patio.puerta); navigator.vibrate?.(10); frase(patio.puerta ? 'Corre el aire por el zaguán.' : 'Puerta cerrada.'); visto.add('puerta'); }
function ciudad() { son.abre(); patio.ciudad = patio.ciudad == 'sevilla' ? 'bilbao' : 'sevilla'; son.ciudad(); $('#ciudad').textContent = patio.ciudad == 'sevilla' ? 'A Bilbao' : 'A Sevilla'; frase(patio.ciudad == 'sevilla' ? 'Sevilla: más calor, pero aire más seco.' : 'Bilbao: menos calor, pero aire más húmedo.'); visto.add('ciudad'); if (tapa) pliega(true); hCiudad = horas; esc.rotulos = { sale: 0, entra: 0 }; apunta(); }
function posa() { const b = bf(); son.posa(); navigator.vibrate?.(6); frase(b.x < PARRA ? 'A la sombra de la parra.' : patio.alto >= .3 ? 'Al sol.' : 'Aquí aún no da el sol.'); visto.add('mueve'); }

// ---------- el dedo: en el botijo, quieto lo llena y arrastrado lo mueve; en la hornacina, trae otro; en la puerta, la abre; en lo demás, de lado pasan las horas ----------
let dedo = null, da = null; const xy = e => { const b = nodo.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; };
const que = (x, y) => bebe ? 'horas' : esc.enHornacina(x, y) >= 0 && !esc.enCuerpo(x, y, bf()) ? 'repisa' : esc.enFrente(x, y, bf()) ? 'botijo' : esc.enHornacina(x, y) >= 0 ? 'repisa' : esc.enPuerta(x, y) ? 'puerta' : 'horas';
function abajo(id, x, y) {
  if (dedo != null) return; dedo = id; tQuieto = 0; da = { x, y, x0: x, y0: y, t0: t, que: que(x, y), movido: false };
  if (da.que == 'botijo') da.dx = esc.X(bf().x) - x; if (da.que == 'repisa') da.k = esc.enHornacina(x, y);
}
function mueve(id, x, y) {
  if (id != dedo || !da) return; const d = hypot(x - da.x0, y - da.y0);
  if (da.que == 'botijo') { if (echa != null && d > 24) acabaLlenar(); if (echa == null && (da.movido || d > 8)) { if (!da.movido) { da.movido = true; lleva = frente; son.coge(); } bf().x = lim(esc.x(x + da.dx), 0, 1); } }
  else if (da.que == 'horas' || (da.que == 'puerta' || da.que == 'repisa') && d > 12) { da.que = 'horas'; const dx = x - da.x; if (dx > 0) { deuda += dx / esc.L.W * PANTALLA; if (deuda > 900) visto.add('horas'); } else if (dx < -40 && una('atras')) frase('Las horas solo van hacia delante.'); }
  da.x = x; da.y = y;
}
function arriba(id) {
  if (id != dedo) return; dedo = null; const a = da; da = null; if (!a) return;
  if (echa != null) acabaLlenar(); else if (a.que == 'botijo') { if (a.movido) { lleva = null; posa(); } else if (t - a.t0 < .3) frase(bf().litros < LLENO - .01 ? (tactil ? 'Deja el dedo encima para llenarlo.' : 'Mantén pulsado para llenarlo.') : 'Arrástralo para cambiarlo de sitio.'); }
  else if (a.que == 'repisa') trae(repisa[a.k]); else if (a.que == 'puerta') puerta();
}
nodo.addEventListener('pointerdown', e => { if (e.button > 0) return; son.abre(); cierra(); if (t - tFin > 3) pliega(true); try { nodo.setPointerCapture(e.pointerId); } catch { /* ya se ha ido */ } abajo(e.pointerId, ...xy(e)); });
nodo.addEventListener('pointermove', e => { if (e.pointerId == dedo) mueve(e.pointerId, ...xy(e)); else if (e.pointerType == 'mouse') { const k = que(...xy(e)); nodo.style.cursor = k == 'botijo' ? 'grab' : k == 'horas' ? 'ew-resize' : 'pointer'; } });
for (const n of ['pointerup', 'pointercancel']) nodo.addEventListener(n, e => arriba(e.pointerId)); nodo.addEventListener('contextmenu', e => e.preventDefault());
nodo.addEventListener('wheel', e => { e.preventDefault(); if (e.deltaY > 0 || e.deltaX > 0) { deuda += (abs(e.deltaY) + abs(e.deltaX)) * 8; visto.add('horas'); tQuieto = 0; } }, { passive: false });
addEventListener('keydown', e => {
  if (e.target.closest?.('button,a') || e.metaKey || e.ctrlKey) return; const k = e.key.toLowerCase(); let hecho = true; son.abre(); tQuieto = 0;
  if (k == 'arrowright' || k == ' ') { deuda += 900; visto.add('horas'); } else if (k == 'enter') { if (echa == null && !e.repeat) empiezaLlenar(); } else if (k == 'b') beber(); else if (k == 'p') puerta(); else if (k == 'c') ciudad();
  else if (k == 'a' || k == 'd') { const b = bf(); b.x = lim(b.x + (k == 'd' ? .05 : -.05), 0, 1); posa(); } else if ('123'.includes(k)) trae(+k - 1); else hecho = false;
  if (hecho) e.preventDefault();
});
addEventListener('keyup', e => { if (e.key == 'Enter') acabaLlenar(); });
const cierra = () => { $('#panel').hidden = true; $('#ajustes').setAttribute('aria-expanded', false); };
$('#ajustes').onclick = () => { const a = $('#panel').hidden; $('#panel').hidden = !a; $('#ajustes').setAttribute('aria-expanded', a); }; $('#son').onclick = e => { son.abre(); e.currentTarget.setAttribute('aria-pressed', son.calla()); }; if (!tactil) $('#teclas').hidden = false;
$('#beber').onclick = () => { cierra(); beber(); }; $('#ciudad').onclick = () => { cierra(); ciudad(); };

// ---------- lo que se va diciendo: lo que se ve, nunca el porqué ----------
function comenta() {
  const b = bf(), barro = b.clase == 'barro', hay = b.litros > 0, libre = t - tFrase > 5 && echa == null && !bebe && dedo == null; if (!libre) return;
  if (hay && !visto.has('horas') && t - tFrase > 7) return frase('Arrastra de lado y pasan las horas.');
  const rato = horas - (b.desde ?? horas);
  for (const [k, ok, s] of [
    ['separa', hay && barro && dif(b) > 2.5, 'El aire se calienta y el agua no le sigue.'],
    ['suda', hay && barro && b.flujo > .008 && dif(b) > 3.5, 'Mira el barro: suda. Cada gota se lleva una mota de calor.'],
    ['fresca', hay && dif(b) >= 4 && !fin, 'Ya está fresca. Bebe un trago.'],
    ['vidriado', hay && b.clase == 'vidriado' && rato > 1.5 && dif(b) < 2, 'El vidriado no suda: el calor solo entra.'],
    ['pintado', hay && b.clase == 'pintado' && rato > 1.5 && dif(b) < 2.5, 'El pintado apenas suda.'],
    ['quema', hay && b.T > patio.aire + 1.5, 'Está más caliente que el aire.'],
    ['poca', hay && barro && b.litros < 1.7 && b.subiendo > .6, 'Le queda poca agua y se calienta antes.'],
    ['bilbao', hay && barro && patio.ciudad == 'bilbao' && horas - hCiudad > 1.5, 'Aquí el sudor se seca más despacio.'],
    ['noche', patio.alto < -.08 && horas > 2, 'Anochece. El botijo sigue a lo suyo.'],
  ]) if (ok && una(k)) return frase(s);
  // las pistas, de una en una y sin explicar nada: solo lo que se puede tocar
  if (tQuieto < 6 || !(fin || horas > 5)) return;
  for (const [k, ok, s] of [
    ['p-mueve', !visto.has('mueve'), b.x < PARRA ? '¿Y si lo sacas al sol?' : '¿Y a la sombra de la parra?'],
    ['p-puerta', !visto.has('puerta'), '¿Y si abres la puerta del zaguán?'],
    ['p-otros', !visto.has('trae'), 'En la hornacina hay otros dos botijos. Toca uno.'],
    ['p-ciudad', !visto.has('ciudad'), '¿Y en Bilbao?'],
    ['p-medias', barro && b.litros > 2.4, '¿Y si bebes hasta dejarlo a medias?'],
  ]) if (ok && una(k)) return frase(s);
}

// ---------- cada cuadro ----------
function vida(dt) {
  t += dt; tQuieto += dt; const antes = tiempo;
  // el reloj: despacio solo, y lo que se arrastra se va pagando sin dar saltos
  deuda += RITMO * dt; const paga = min(deuda, max(RITMO * dt, deuda * min(1, dt * 6)), 2400); deuda -= paga; avanza(paga);
  horas += (tiempo - antes) / 3600; patio.botijos.forEach(b => { if (b.litros > 0) { b.desde ??= horas; b.min = min(b.min ?? b.T, b.T); b.subiendo = b.T - b.min; if (b.T < b.min + .05) b.min = b.T; } else { b.desde = null; b.min = null; b.subiendo = 0; } });
  // llenar: el cántaro se asoma y echa agua del grifo
  echaK += ((echa != null ? 1 : 0) - echaK) * min(1, dt * 7); if (echa != null && echaK > .85) { const b = patio.botijos[echa]; b.echa(LLENA * dt, patio.c.grifo); if (b.litros >= LLENO - .01) { acabaLlenar(); dedo = null; da = null; } }
  if (da && da.que == 'botijo' && !da.movido && echa == null && t - da.t0 > .28 && hypot(da.x - da.x0, da.y - da.y0) < 8) empiezaLlenar();
  // beber: se levanta, se inclina, sale el chorro y vuelve
  if (bebe) { const B = bebe, b = patio.botijos[B.i]; B.t += dt; B.alza = min(1, B.t / .6) - max(0, (B.t - 2.7) / .6); B.inclina = lim((B.t - .45) / .45, 0, 1) - lim((B.t - 2.5) / .4, 0, 1); B.chorro = B.t > .9 && B.t < 2.6 && b.litros > 0 ? 1 : max(0, B.chorro - dt * 6);
    if (B.chorro >= 1 && !B.dicho) { B.dicho = true; trago(); } if (B.chorro >= 1) b.bebe(.1 * dt); if (B.t > 3.3) { const f = B.fin; bebe = null; if (f) explica(b); } }
  puertaA += ((patio.puerta ? 1 : 0) - puertaA) * min(1, dt * 3);
  comenta(); if (fin) cuentaFin();
  son.sigue(dt, { calor: lim((patio.aire - 22) / 12, 0, 1), noche: lim(-(patio.alto + .02) / .12, 0, 1), corriente: puertaA, echa: echa != null && echaK > .85, lleno: echa != null ? patio.botijos[echa].lleno : 0, bebe: bebe?.chorro >= 1, sur: patio.ciudad == 'sevilla' });
}
const estado = () => ({ ciudad: patio.ciudad, nombre: patio.c.nombre, alto: patio.alto, diaFrac: lim(.5 + (patio.h - mediodia(patio.c)) / 14, 0, 1), hora: patio.h, tiempo, aire: patio.aire, humedad: patio.humedad, bulbo: patio.bulbo, botijos: patio.botijos, frente, repisa, calor: motas(bf()), lleva, echa: echaK > .02 ? echa ?? echaUlt : null, echaK, bebe, puerta: puertaA, historia, fin, calma, tapado: tapa });
let L = null, tapa = false; // tapa: tumbado, la explicación abierta va encima del panel
function mide(dt) {
  const W = nodo.clientWidth, H = nodo.clientHeight, bajo = H < 480 && W > 560, f = !$('#fin').hidden, n = { t: $('header').getBoundingClientRect().bottom + 2, b: (f && !bajo ? $('#fin') : $('#ajustes')).getBoundingClientRect().top - 8 }, k = dt > .5 ? 1 : 1 - exp(-dt * 5);
  tapa = bajo && f && !$('#fin').classList.contains('corto'); L = L ? { t: L.t + (n.t - L.t) * k, b: L.b + (n.b - L.b) * k } : n; esc.mide(W, H, L);
}
let ta = 0, fps = 60, cuadros = 0;
function bucle(T) {
  requestAnimationFrame(bucle); const d = (T - ta) / 1000; ta = T; if (d <= 0 || d > .5) return; const dt = min(d, 1 / 20); vida(dt); mide(dt); esc.pinta(estado(), dt);
  fps += (1 / d - fps) * .05; if (q.has('fps') && ++cuadros % 10 == 0) $('#fps').textContent = `${fps.toFixed(0)} fps · ${nodo.width}×${nodo.height}`;
}
document.addEventListener('visibilitychange', () => { if (document.hidden) { dedo = da = null; acabaLlenar(); son.c?.suspend(); } else son.c?.resume(); });
// el amago: el botijo de delante cede un poco hacia un lado, para que se vea que se puede llevar
if (window.Amago) Amago(nodo, g => { esc.amago = g; }, { puede: () => bf().litros > 0 && visto.has('horas') && !visto.has('mueve') && lleva == null && echa == null && !bebe });
// Para las pruebas: ?para no arranca el bucle; botijo.haz(segundos) adelanta los cuadros y botijo.pasa(segundos) el reloj de golpe
window.botijo = { patio, esc, son, beber, puerta, ciudad, trae, empieza: empiezaLlenar, suelta: acabaLlenar, llena(i = frente, l = LLENO) { patio.botijos[i].echa(l, patio.c.grifo); visto.add('lleno'); }, mueve(x) { bf().x = x; visto.add('mueve'); }, pasa(s) { avanza(s, false); horas += s / 3600; visto.add('horas'); },
  get estado() { const b = bf(); return { hora: patio.h, horas: patio.dia * 24 + patio.h, ciudad: patio.ciudad, frente, aire: patio.aire, bulbo: patio.bulbo, T: patio.botijos.map(b => b.T), litros: patio.botijos.map(b => b.litros), gramos: b.gramos, motas: esc.motas.length, fin, frase: dicho, bebiendo: !!bebe }; },
  haz(s, pinta = true) { for (let i = 0; i < s * 60; i++) { vida(1 / 60); if (pinta || i == s * 60 - 1) { mide(1 / 60); esc.pinta(estado(), 1 / 60); } } return this.estado; } };
frase(`Agosto en ${patio.c.nombre}. Llena el botijo: ${tactil ? 'deja el dedo encima' : 'mantén pulsado'}.`); apunta(); mide(1); esc.pinta(estado(), 0); if (!q.has('para')) requestAnimationFrame(bucle); document.body.classList.add('lista');
