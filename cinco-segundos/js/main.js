import * as N from './nucleo.js';
import { POSICIONES } from './posiciones.js';
import { montaPiezas, svgPieza } from './piezas.js';
import { crearSonido } from './sonido.js';
import { graficaSvg, miniSvg, imagen } from './dibujo.js';

const $ = (s) => document.querySelector(s), azar = new URLSearchParams(location.search).has('semilla') ? N.semilla(+new URLSearchParams(location.search).get('semilla')) : Math.random;
const S = crearSonido(), calma = matchMedia('(prefers-reduced-motion: reduce)'), DURA = 5000, TOPE = 150;
const TIPOS = ['real', 'azar', 'real', 'azar'];
const E = { fase: 'inicio', juega: null, rondas: [], verdad: null, origen: null, tuya: new Map(), mano: null, medida: null, anuladas: 0 };
let pila = [], turno = 0, conTeclas = false, cursor = 'a1';

/* ---------- Tablero ---------- */
montaPiezas();
const cas = {};
$('#tablero').innerHTML = [8, 7, 6, 5, 4, 3, 2, 1].map((f) => `<div class="fila" role="row">${[...N.COLUMNAS].map((c, x) => `<div class="cas${(x + f) % 2 ? '' : ' o'}" role="gridcell" tabindex="-1" data-s="${c + f}"${f === 1 ? ` data-c="${c}"` : ''}${x ? '' : ` data-f="${f}"`}></div>`).join('')}</div>`).join('');
for (const d of document.querySelectorAll('.cas')) cas[d.dataset.s] = d;
cas[cursor].tabIndex = 0;
const di = (t) => { const v = $('#voz'); v.textContent = ''; requestAnimationFrame(() => { v.textContent = t; }); };
function pinta(t, nueva) { for (const s of N.CASILLAS) { const p = t.get(s); cas[s].innerHTML = p ? svgPieza(p, s === nueva ? 'posa' : '') : ''; cas[s].setAttribute('aria-label', `${s}, ${p ? N.nombre(p) : 'vacía'}`); } }
function lleva(s, foco = true) { cas[cursor].tabIndex = -1; cursor = s; cas[s].tabIndex = 0; if (foco) cas[s].focus(); }
function fase(f) {
  E.fase = document.body.dataset.fase = f; $('#mPregunta').hidden = f !== 'inicio'; $('#mListo').hidden = f !== 'listo'; $('#mPiezas').hidden = f !== 'reconstruye'; $('#mNota').hidden = f !== 'corrige'; $('#informe').hidden = f !== 'resultado';
  $('#prueba').textContent = f === 'inicio' ? '' : f === 'resultado' ? 'Cinco segundos' : `Prueba ${E.rondas.length + (f === 'corrige' ? 0 : 1)}`;
}

/* ---------- Preparar y exponer ---------- */
const CLAVE = 'cinco-segundos';
const vistas = () => { try { return JSON.parse(localStorage.getItem(CLAVE)) || []; } catch { return []; } };
function eligeReal() {
  let v = vistas(), quedan = POSICIONES.filter((p) => !v.includes(p.f)); if (!quedan.length) { v = E.origen ? [E.origen.f] : []; quedan = POSICIONES.filter((p) => !v.includes(p.f)); }
  const p = quedan[Math.floor(azar() * quedan.length)]; try { localStorage.setItem(CLAVE, JSON.stringify([...v, p.f])); } catch { /* sin almacén se puede repetir alguna */ }
  return p;
}
/** Las reales, de una partida nueva; las de azar, las piezas de la que se acaba de ver, barajadas. */
function prepara() {
  const tipo = TIPOS[E.rondas.length];
  if (tipo === 'real') { E.origen = eligeReal(); E.verdad = N.deFen(E.origen.f); } else E.verdad = N.alAzar(N.deFen(E.origen.f), azar);
  E.tuya = new Map(); pila = []; E.mano = null;
}
const cuadro = () => new Promise(requestAnimationFrame), espera = (ms) => new Promise((f) => setTimeout(f, ms));
function luz(parte) { for (const p of document.querySelectorAll('#luz path')) p.style.strokeDashoffset = -(1 - parte); }

async function expone() {
  const yo = ++turno, sigo = () => yo === turno; prepara(); fase('cruz'); $('#diapo').innerHTML = '<div class="cruz"></div>'; di('Mira al centro.'); document.activeElement?.blur();
  if (document.hidden || !document.hasFocus()) return anula();
  luz(1); pinta(E.verdad); // ya está pintada, detrás del obturador
  await espera(1100); if (!sigo()) return;
  await cuadro(); if (!sigo()) return;
  $('#diapo').innerHTML = ''; fase('expuesta'); S.obturador(true);
  // Este cuadro es el que enseña la posición. El reloj arranca en el siguiente, cuando ya se ha visto.
  let t0 = await cuadro(), antes = t0, paso = 16.7; if (!sigo()) return;
  const red = setTimeout(() => { if (sigo() && E.fase === 'expuesta') anula('El navegador se atascó y los cinco segundos no fueron cinco; aquí tienes otra.'); }, DURA + TOPE + 400);
  for (;;) {
    const t = await cuadro(); if (!sigo()) return clearTimeout(red);
    paso = Math.min(paso, t - antes) || paso; antes = t; const va = t - t0;
    if (va + paso / 2 >= DURA) { E.medida = va; break; }
    luz(calma.matches ? 1 - Math.floor(va / 1000) / 5 : 1 - va / DURA);
  }
  clearTimeout(red); fase('tapada'); pinta(new Map()); S.obturador(false);
  if (E.medida > DURA + TOPE) return anula('El navegador se atascó y los cinco segundos no fueron cinco; aquí tienes otra.');
  await espera(calma.matches ? 0 : 420); if (sigo()) reconstruye();
}
function anula(por = 'Se perdió de vista la página y esta prueba no cuenta; aquí tienes otra.') {
  turno++; E.anuladas++; fase('listo'); pinta(new Map()); $('#diapo').innerHTML = ''; $('#aviso').textContent = por; di(por); if (conTeclas) $('#bAbrir').focus();
}
const seFue = () => { if (E.fase === 'cruz' || E.fase === 'expuesta') anula(); };
document.addEventListener('visibilitychange', () => { if (document.hidden) seFue(); }); addEventListener('blur', seFue); addEventListener('pagehide', seFue);

/* ---------- Reconstruir ---------- */
$('#bandeja').innerHTML = [...'wb'].flatMap((c) => N.TIPOS.map((t) => `<button class="tecla" data-p="${c + t}" aria-pressed="false">${svgPieza(c + t)}<b aria-hidden="true">${N.LETRA[t]}</b></button>`)).join('');
const teclas = [...document.querySelectorAll('.tecla')], AYUDA = 'Toca una pieza y luego su casilla.';
const puestas = (p) => [...E.tuya].filter(([, x]) => x === p).map(([s]) => s);
function ayuda(t = AYUDA) { $('#ayuda').textContent = t; }
function refresca(nueva) {
  pinta(E.tuya, nueva); for (const b of teclas) { const p = b.dataset.p, q = N.JUEGO[p[1]] - puestas(p).length; b.setAttribute('aria-pressed', E.mano === p); b.setAttribute('aria-label', `${N.nombre(p)}, ${q ? 'quedan ' + q : 'no quedan'}`); b.classList.toggle('gastada', !q); }
  $('#bDeshacer').disabled = !pila.length;
}
function reconstruye() {
  fase('reconstruye'); refresca(); ayuda(); di('Reconstruye la posición. ' + (conTeclas ? 'Flechas para moverte; R, D, T, A, C, P ponen blancas, y con mayúsculas, negras; Suprimir quita.' : AYUDA));
  if (conTeclas) { lleva(cursor); ayuda('R D T A C P ponen blancas; con Mayús, negras.'); }
}
const guarda = () => { pila.push([...E.tuya]); };
function pon(s, p, desde) {
  if (!desde && N.JUEGO[p[1]] === puestas(p).length) { if (N.JUEGO[p[1]] > 1) { ayuda(`Ya has puesto todas: ${N.nombre(p)}.`); di($('#ayuda').textContent); return; } desde = puestas(p)[0]; }
  if (desde === s) return refresca(); guarda(); if (desde) E.tuya.delete(desde); E.tuya.delete(s); E.tuya.set(s, p); // vuelve a entrar al final: cuenta cuándo se posó
  ayuda(E.tuya.size < 3 ? 'Toca una pieza puesta para quitarla.' : `${E.tuya.size} puestas`); refresca(s); S.posa(p[1]); di(`${N.nombre(p)} en ${s}`);
}
function quita(s) { const p = E.tuya.get(s); if (!p) return; guarda(); E.tuya.delete(s); refresca(); ayuda(`${E.tuya.size} puestas`); S.quita(); di(`${s}, quitado`); }
function deshace() { if (!pila.length) return; E.tuya = new Map(pila.pop()); refresca(); ayuda(`${E.tuya.size} puestas`); S.quita(); di('Deshecho'); }
function coge(p) { E.mano = E.mano === p ? null : p; refresca(); if (E.mano) di(N.nombre(p) + ' en la mano'); }
function toca(s) { if (E.fase !== 'reconstruye') return; lleva(s, false); if (E.tuya.has(s)) quita(s); else if (E.mano) pon(s, E.mano); else ayuda('Elige antes una pieza de la bandeja.'); }

// Con el dedo o el ratón: tocar y arrastrar comparten gesto; hasta que no se mueve ocho píxeles es un toque
let gesto = null;
const bajo = (x, y) => document.elementFromPoint(x, y)?.closest?.('.cas')?.dataset.s;
const fin = () => { if (!gesto) return; gesto.f?.remove(); document.querySelector('.sobre')?.classList.remove('sobre'); document.querySelector('.viaja')?.classList.remove('viaja'); gesto = null; };
document.addEventListener('pointerdown', (e) => {
  conTeclas = false; if (E.fase !== 'reconstruye' || e.button || gesto) return; const t = e.target.closest('.tecla'), c = e.target.closest('.cas'); if (!t && !c) return;
  const s = c?.dataset.s; gesto = { id: e.pointerId, x: e.clientX, y: e.clientY, s, p: t ? t.dataset.p : E.tuya.get(s), alza: e.pointerType === 'mouse' ? 0 : 38 };
});
document.addEventListener('pointermove', (e) => {
  if (!gesto || e.pointerId !== gesto.id || !gesto.p) return;
  if (!gesto.f) { if (Math.hypot(e.clientX - gesto.x, e.clientY - gesto.y) < 8) return; const f = gesto.f = document.createElement('div'); f.id = 'fantasma'; f.innerHTML = svgPieza(gesto.p); document.body.append(f); if (gesto.s) cas[gesto.s].classList.add('viaja'); }
  // La pieza va por encima del dedo, y cae en la casilla que tiene debajo ella, no el dedo
  const y = e.clientY - gesto.alza, l = gesto.f.offsetWidth / 2; gesto.f.style.transform = `translate(${e.clientX - l}px,${y - l}px)`; gesto.en = bajo(e.clientX, y); document.querySelector('.sobre')?.classList.remove('sobre'); if (gesto.en) cas[gesto.en].classList.add('sobre');
});
document.addEventListener('pointerup', (e) => {
  if (!gesto || e.pointerId !== gesto.id) return; const { f, s, p, en } = gesto; fin();
  if (f) { if (en) pon(en, p, s); else if (s) quita(s); } else if (s && bajo(e.clientX, e.clientY) === s) toca(s); else if (!s && document.elementFromPoint(e.clientX, e.clientY)?.closest('.tecla')?.dataset.p === p) coge(p);
});
document.addEventListener('pointercancel', fin);
$('#bandeja').addEventListener('click', (e) => { const t = e.target.closest('.tecla'); if (t && !e.detail) coge(t.dataset.p); }); // detail 0: teclado o lector de pantalla
$('#tablero').addEventListener('click', (e) => { const c = e.target.closest('.cas'); if (c && !e.detail) toca(c.dataset.s); });

const CORTA = Object.fromEntries(Object.entries(N.LETRA).map(([k, v]) => [v, k]));
addEventListener('keydown', (e) => {
  conTeclas = true; if (e.ctrlKey || e.metaKey) { if (e.key.toLowerCase() === 'z' && E.fase === 'reconstruye') { e.preventDefault(); deshace(); } return; } if (e.altKey) return;
  const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key], foco = document.activeElement;
  if (foco?.classList.contains('cas')) {
    const [x, y] = N.xy(cursor);
    if (d) { e.preventDefault(); const s = N.casilla(x + d[0], y + d[1]); if (s) lleva(s); return; }
    if (e.key === 'Home' || e.key === 'End') { e.preventDefault(); return lleva(N.casilla(e.key === 'Home' ? 0 : 7, y)); }
    if (E.fase !== 'reconstruye') return;
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); if (!e.repeat) toca(cursor); return; }
    if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); return quita(cursor); }
  } else if (foco?.classList.contains('tecla') && d) { e.preventDefault(); const k = teclas.indexOf(foco) + d[0] - d[1] * getComputedStyle($('#bandeja')).gridTemplateColumns.split(' ').length; teclas[k]?.focus(); return; }
  if (E.fase === 'reconstruye' && /^[rdtacp]$/i.test(e.key)) { e.preventDefault(); if (!foco?.classList.contains('cas')) lleva(cursor); const p = (e.shiftKey ? 'b' : 'w') + CORTA[e.key.toUpperCase()]; if (E.tuya.get(cursor) !== p) pon(cursor, p); }
});

/* ---------- Corregir ---------- */
const SENAL = {
  bien: '<path class="s-bien" d="M4 13l5 6L20 6" fill="none" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/>',
  sitio: '<path class="s-sitio" d="M3 20L19 5M10 4.5h9.5V14" fill="none" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>',
  falta: '<circle class="s-falta" cx="12" cy="12" r="9" fill="none" stroke-width="2.6" stroke-dasharray="4.4 2.7"/>',
  sobra: '<path class="s-sobra" d="M6 6l12 12M18 6L6 18" fill="none" stroke-width="3" stroke-linecap="round"/>',
};
const c2 = (s) => { const [x, y] = N.xy(s); return [x + 0.5, 7.5 - y]; };
async function corrige() {
  const yo = ++turno, nota = N.puntua(E.verdad, E.tuya), ronda = { tipo: TIPOS[E.rondas.length], origen: E.origen, verdad: E.verdad, tuya: new Map(E.tuya), nota, trozos: N.trozos(E.verdad, E.tuya), medida: E.medida };
  E.rondas.push(ronda); fase('corrige'); $('#capa').innerHTML = '';
  $('#nota').textContent = `Has acertado ${nota.aciertos.length} de ${nota.total}`;
  $('#cuentas').innerHTML = [['bien', nota.aciertos.length, 'en su sitio'], ['sitio', nota.movidas.length, 'movidas'], ['falta', nota.escapadas.length, 'se escaparon'], ['sobra', nota.sobran.length, 'no estaban']].filter((x) => x[1] || x[0] !== 'sobra').map(([k, n, t]) => `<li><svg viewBox="0 0 24 24" aria-hidden="true">${SENAL[k]}</svg><span><b>${n}</b> ${t}</span></li>`).join('');
  const ultima = E.rondas.length === TIPOS.length; $('#bSigue').textContent = ultima ? 'Ver el resultado' : 'Siguiente posición'; $('#bYa').hidden = ultima || E.rondas.length < 2; $('#nota').focus({ preventScroll: true });
  // Pieza a pieza, de arriba abajo: la verdadera a tamaño entero y la tuya, si no iba ahí, en la esquina
  const bien = new Set(nota.aciertos), llega = new Map(nota.movidas.map((m) => [m.a, m.de])), deja = new Map(nota.movidas.map((m) => [m.de, m.a]));
  const uno = (s) => {
    const v = E.verdad.get(s), u = E.tuya.get(s), [x, y] = c2(s); let h = '', g = '', dice = v ? N.nombre(v) : 'vacía';
    if (v) h += svgPieza(v, bien.has(s) ? '' : llega.has(s) ? 'entra' : 'falta entra'); if (u && !bien.has(s)) h += svgPieza(u, 'mal');
    if (bien.has(s)) { g = `<g transform="translate(${x + 0.17} ${y - 0.47}) scale(.0125)"><circle cx="12" cy="12" r="14" fill="#f1f5ec"/>${SENAL.bien}</g>`; dice += ', acertada'; }
    else if (llega.has(s)) { const [a, b] = c2(llega.get(s)).map((v, k) => v + (k ? 0.24 : -0.24)), l = Math.hypot(x - a, y - b), i = (x - a) / l, j = (y - b) / l, X = x - i * 0.34, Y = y - j * 0.34, d = `M${a} ${b}L${X} ${Y}M${X - i * 0.2 - j * 0.14} ${Y - j * 0.2 + i * 0.14}L${X} ${Y}L${X - i * 0.2 + j * 0.14} ${Y - j * 0.2 - i * 0.14}`; g = `<path d="${d}" fill="none" stroke="#f1f5ec" stroke-width=".13" stroke-linecap="round" stroke-linejoin="round"/><path class="s-sitio" d="${d}" fill="none" stroke-width=".065" stroke-linecap="round" stroke-linejoin="round"/>`; dice += `, la pusiste en ${llega.get(s)}`; }
    else if (v) { g = `<circle class="s-falta" cx="${x}" cy="${y}" r=".44" fill="none" stroke-width=".055" stroke-dasharray=".17 .106"/>`; dice += ', se te escapó'; }
    if (u && !bien.has(s)) { if (!deja.has(s)) g += `<g transform="translate(${x - 0.48} ${y + 0.08}) scale(.0165)">${SENAL.sobra}</g>`; dice += `; pusiste ${N.nombre(u)}`; }
    cas[s].innerHTML = h; cas[s].setAttribute('aria-label', `${s}, ${dice}`); $('#capa').insertAdjacentHTML('beforeend', g);
  };
  di(`Has acertado ${nota.aciertos.length} de ${nota.total}. ${nota.movidas.length} movidas de sitio y ${nota.escapadas.length} se te escaparon.`);
  for (const s of N.CASILLAS.filter((s) => E.verdad.has(s) || E.tuya.has(s))) { uno(s); if (!calma.matches) { await espera(55); if (yo !== turno) return; } }
  document.body.dataset.corregida = E.rondas.length;
}

/* ---------- Revelar ---------- */
const partida = (o) => `${o.b}–${o.n} (${o.l}, ${o.a})`;
function revela() {
  turno++; const r = E.r = N.resume(E.rondas), dos = E.rondas.length > 2; fase('resultado'); $('#capa').innerHTML = '';
  $('#titular').textContent = dos ? 'Dos de las cuatro posiciones no eran de ninguna partida' : 'La segunda posición no era de ninguna partida';
  $('#eran').textContent = dos ? 'La segunda y la cuarta tenían las mismas piezas que la anterior, tiradas al azar sobre el tablero.' : 'Tenía las mismas piezas que la primera, tiradas al azar sobre el tablero.';
  $('#cifras').innerHTML = [[r.real, dos ? 'En las de partida' : 'En la de partida'], [r.azar, dos ? 'En las de azar' : 'En la de azar']].map(([x, t]) => `<div><b>${N.num(x.piezas)}</b><strong>${t}</strong>${dos ? 'de media, ' : ''}de ${N.num(x.total)} piezas</div>`).join('');
  grafica(); $('#lectura').textContent = N.lectura(r, E.juega);
  const de = (t) => E.rondas.filter((x) => x.tipo === t).sort((a, b) => b.trozos.length - a.trozos.length || b.nota.aciertos.length - a.nota.aciertos.length)[0], pr = de('real'), pa = de('azar'), n = (x) => (x ? (x === 1 ? 'un trozo' : `${x} trozos`) : 'ningún trozo'), total = (t) => E.rondas.filter((x) => x.tipo === t).reduce((a, x) => a + x.trozos.length, 0), tr = total('real'), ta = total('azar');
  $('#trozos').textContent = tr + ta ? 'Lo que va rodeado lo colocaste seguido y va junto en el tablero: la memoria no guarda piezas sueltas, guarda grupos.' : 'Esta vez no colocaste seguidas tres piezas que fueran juntas; los maestros guardan así la posición, en grupos que ya conocen.';
  const tipos = (x) => [...new Set(x.trozos.map((t) => t.tipo))].filter((t) => t !== 'grupo').join(' y ');
  $('#minis').innerHTML = [[pr, 'De partida'], [pa, 'Al azar']].map(([x, t]) => `<figure>${miniSvg(x, `${t}: ${x.nota.aciertos.length} aciertos y ${n(x.trozos.length)}`)}<figcaption>${t}: ${n(x.trozos.length)}${tipos(x) ? `, con ${tipos(x)}` : ''}</figcaption></figure>`).join('');
  $('#tabla').innerHTML = `<tr><th></th><th>De partida</th><th>Al azar</th></tr><tr><th>Maestros</th><td>93 %</td><td>3 o 4 piezas</td></tr><tr><th>Principiantes</th><td>8 piezas, 33 %</td><td>3 o 4 piezas</td></tr><tr><th>Tú</th>${[r.real, r.azar].map((x) => `<td>${N.num(x.piezas)} piezas, ${Math.round(x.parte * 100)} %</td>`).join('')}</tr>`;
  $('#partidas').textContent = 'Tus posiciones reales eran de ' + E.rondas.filter((x) => x.tipo === 'real').map((x) => partida(x.origen)).join(' y ') + '.';
  $('#dicho').textContent = ''; scrollTo(0, 0); $('#titular').focus({ preventScroll: true });
  E.imagen = imagen(E.rondas, r); // se dibuja ya: Safari exige compartir en el mismo toque
}
function grafica() { if (E.fase === 'resultado') $('#grafica').innerHTML = graficaSvg(E.r, Math.min(620, $('#grafica').clientWidth)); }
addEventListener('resize', grafica);
async function comparte() {
  const b = await E.imagen, f = new File([b], 'cinco-segundos.png', { type: 'image/png' });
  if (matchMedia('(pointer:coarse)').matches && navigator.canShare?.({ files: [f] })) { try { await navigator.share({ files: [f] }); return; } catch (e) { if (e.name === 'AbortError') return; } }
  const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = f.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); $('#dicho').textContent = 'Imagen guardada en tus descargas.';
}

/* ---------- Botones ---------- */
const LISTO = $('#aviso').textContent, PORTADA = '<h1>Cinco<br>segundos</h1><p>Un experimento de memoria que haces contigo.</p>';
function empieza() { turno++; Object.assign(E, { rondas: [], origen: null, tuya: new Map(), mano: null }); $('#capa').innerHTML = ''; pinta(new Map()); delete document.body.dataset.corregida; }
for (const b of document.querySelectorAll('[data-juega]')) b.onclick = () => { E.juega = b.dataset.juega; $('#diapo').innerHTML = ''; $('#aviso').textContent = LISTO; fase('listo'); if (conTeclas) $('#bAbrir').focus(); };
$('#bAbrir').onclick = expone; $('#bDeshacer').onclick = deshace; $('#bFin').onclick = corrige; $('#bYa').onclick = revela;
$('#bSigue').onclick = () => { $('#capa').innerHTML = ''; if (E.rondas.length === TIPOS.length) revela(); else expone(); };
$('#bOtra').onclick = () => { empieza(); scrollTo(0, 0); $('#aviso').textContent = 'Mismas reglas, posiciones nuevas.'; fase('listo'); $('#bAbrir').focus({ preventScroll: true }); };
$('#bComparte').onclick = comparte;
$('#bSonido').onclick = () => { const si = $('#bSonido').getAttribute('aria-pressed') !== 'true'; $('#bSonido').setAttribute('aria-pressed', si); S.cambia(si).then(() => si && S.posa('p')); };
// El sonido viene puesto: arranca con el primer toque o tecla, que es cuando el navegador deja.
for (const t of ['pointerup', 'touchend', 'keydown']) addEventListener(t, () => { if ($('#bSonido').getAttribute('aria-pressed') === 'true') S.cambia(true); }, true);
empieza(); $('#diapo').innerHTML = PORTADA; fase('inicio');
window.cinco = { E, S, N, revela };
