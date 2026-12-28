import { N, CASILLAS, MARGEN, NOMBRE, mezcla, toca, mancha, ganado, tablero, resuelve } from './juego.js';
import { Cuadro, LADO, CSS, gotas } from './cuadro.js?v=2';
import * as suena from './sonido.js?v=2';
import { Tubo } from './tubo.js?v=1';
import { demo } from './demo.js?v=1';
const $ = s => document.querySelector(s), calma = matchMedia('(prefers-reduced-motion:reduce)').matches;
const guarda = (k, v) => { try { localStorage.setItem(k, v); } catch { /* sin memoria se juega igual */ } }, lee = k => { try { return localStorage.getItem(k); } catch { return null; } };

// ── Tubos ──
const GOTAS = gotas(), cv = $('#cuadro'), cuadro = new Cuadro(cv, calma), S = cuadro.S;
const Nombre = t => NOMBRE[t][0].toUpperCase() + NOMBRE[t].slice(1), TINTA = ['#2a2413', '#fff', '#fff'];
const tubos = [0, 1, 2].map(t => {
  const b = document.createElement('button'); b.type = 'button'; b.className = 'tubo';
  b.innerHTML = `<canvas aria-hidden="true"></canvas><span class="gota"><img alt="" draggable="false"><span><i></i>+<i style="--c:${CSS[t]}"></i> <b></b></span></span>`;
  b.title = `${NOMBRE[t]} (tecla ${t + 1})`; b.onclick = () => juega(t); $('#tubos').append(b);
  b.tubo = new Tubo(b.firstChild, CSS[t], Nombre(t), TINTA[t], t + 1); return b;
});
const gesto = (el, c) => { el.classList.remove(c); void el.getBoundingClientRect(); el.classList.add(c); };
// El apretón: la abolladura entra de golpe y el aluminio la devuelve a medias
function aprieta(b) {
  if (calma) return; const t0 = performance.now(); b.turno = t0;
  requestAnimationFrame(function paso(t) { if (b.turno !== t0) return; const u = Math.min(1, (t - t0) / 420); b.tubo.pon({ aprieta: u < .25 ? u * 4 : (1 - u) / .75 }); if (u < 1) requestAnimationFrame(paso); });
}

// ── Partida ──
const hoy = () => { const d = new Date; return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate(); };
const dia = hoy(), pedido = +new URLSearchParams(location.search).get('n') || 0;
let semilla, inicio, e, limite, quedan, hechos, acabada, luz = 0, gasto = [0, 0, 0];
const RIMA = ['Todo amarillo', 'Todo rojo', 'Todo azul', 'Todo naranja', 'Todo verde', 'Todo violeta'];

function abre(n) {
  semilla = n; inicio = tablero(n); limite = resuelve(inicio).length + MARGEN;
  const u = new URL(location); if (n === dia) u.searchParams.delete('n'); else u.searchParams.set('n', n); history.replaceState(null, '', u);
  empieza();
}
function empieza() {
  e = inicio; quedan = limite; hechos = 0; gasto = [0, 0, 0]; tubos.forEach(b => { b.turno = 0; b.tubo.pon({ gasto: 0, aprieta: 0 }); }); acabada = false; luz = 0; S.luz = [-.62, -.5, .6]; S.rever = true;
  $('#mesa').style.minHeight = ''; $('#fin').hidden = true; $('#fin').className = ''; $('#tubos').hidden = $('#fila').hidden = false; $('#regla').hidden = lee('mancha.sabe') === '1';
  cuadro.empieza(e.g); suena.barrido(); dibuja(true); marca(); di(`${semilla === dia ? 'Tablero del día' : 'Tablero nuevo'}. Tu mancha empieza arriba a la izquierda, en ${NOMBRE[e.g[0]]}. Quedan ${quedan} movimientos.`);
}
const di = t => { $('#voz').textContent = t; };
function dibuja(todo) {
  $('#quedan').innerHTML = `${quedan === 1 ? 'Queda' : 'Quedan'} <b>${quedan}</b>`; $('#repite').hidden = !hechos;
  $('#quedan').classList.toggle('poco', quedan <= 3 && !ganado(e.g)); $('#quedan').classList.toggle('late', !!hechos);
  const lleva = $('#lleva i'); lleva.style.transform = `scaleX(${mancha(e.g).cola.length / CASILLAS})`; lleva.style.background = CSS[e.g[0]];
  tubos.forEach((b, t) => {
    const c = mezcla(e.ultimo, t), g = b.querySelector('.gota'), im = g.querySelector('img');
    if (b.tubo.abierto !== (e.ultimo === t)) b.tubo.pon({ abierto: e.ultimo === t }); b.setAttribute('aria-label', `${NOMBRE[t]}: la mancha queda ${NOMBRE[c]}`);
    g.querySelector('i').style.setProperty('--c', CSS[e.ultimo]); if (+b.dataset.c === c && !todo) return; b.dataset.c = c; im.src = GOTAS[c]; g.querySelector('b').textContent = NOMBRE[c]; g.classList.remove('cae'); if (!todo) { void g.offsetWidth; g.classList.add('cae'); }
  });
}
function juega(t) {
  if (acabada) return; const s = toca(e, t); suena.despierta();
  if (!s) { gesto(tubos[t], 'nada'); suena.hueco(); di(`La mancha ya es ${NOMBRE[e.g[0]]}: ese tubo no cambia nada.`); return; }
  const cambia = e.ultimo !== t; tubos[t].tubo.gasto = Math.min(1, ++gasto[t] / (limite * .4)); tubos[t].tubo.pinta(); aprieta(tubos[t]);
  const antes = mancha(e.g).cola.length, m = mancha(s.g), come = m.cola.length - antes;
  e = s; quedan--; hechos++; cuadro.onda(m, e.g[0], t); suena.pasta(come, cambia); if (quedan <= 3 && quedan && !ganado(e.g)) suena.poco(quedan); navigator.vibrate?.(come > 5 ? 14 : 6); marca(); dibuja();
  di(`${NOMBRE[e.g[0]]}, ${m.cola.length} de ${CASILLAS} casillas. Quedan ${quedan}.`);
  if (ganado(e.g)) acaba(true); else if (!quedan) acaba(false);
}
function acaba(gana) {
  acabada = true; const faltan = CASILLAS - mancha(e.g).cola.length, fin = $('#fin'), esta = semilla;
  if (gana) guarda('mancha.sabe', '1');
  $('#dice').textContent = gana ? RIMA[e.g[0]] : 'Se acabó la pintura';
  $('#cuanto').textContent = gana ? `${semilla === dia ? 'El tablero de hoy, en' : 'En'} ${hechos} movimientos${quedan ? `. Te ${quedan === 1 ? 'ha sobrado 1' : `han sobrado ${quedan}`}.` : ', con el último.'}` : `Te ${faltan === 1 ? 'ha faltado 1 casilla' : `han faltado ${faltan} casillas`}.`;
  $('#sigue').textContent = gana ? 'Otro tablero' : 'Repetir'; $('#sigue').onclick = gana ? otro : empieza;
  $('#comparte').dataset.texto = gana ? `He cubierto este tablero de Mancha en ${hechos} movimientos. ¿Tú?` : 'Este tablero de Mancha se me resiste. ¿Puedes con él?';
  gana ? suena.remate() : suena.seco();
  setTimeout(() => { if (!acabada || semilla !== esta) return; const dentro = document.activeElement?.closest('#tubos'); $('#mesa').style.minHeight = $('#mesa').offsetHeight + 'px'; $('#tubos').hidden = $('#regla').hidden = true; $('#fila').hidden = gana; $('#repite').hidden = true;
    fin.hidden = false; if (gana) fin.className = 'gana'; if (dentro) $('#sigue').focus({ preventScroll: true }); di(`${$('#dice').textContent}. ${$('#cuanto').textContent}`); luz = gana && !calma ? performance.now() : 0; }, calma ? 100 : 1500);
}
const otro = () => abre(1 + Math.random() * 999999 | 0);
$('#repite').onclick = empieza; $('#otro').onclick = otro;

// ── El contorno de tiza: se quita mientras la pintura corre ──
const con = $('#contorno'); con.setAttribute('viewBox', `0 0 ${LADO} ${LADO}`); let falta = true;
const marca = () => { falta = true; con.classList.add('va'); con.classList.remove('aqui'); };

function vuelta(t) {
  requestAnimationFrame(vuelta);
  cuadro.avanza(t);
  if (falta && cuadro.quieto && !acabada) { falta = false; const d = cuadro.contorno(mancha(e.g).lejos); for (const p of con.children) p.setAttribute('d', d); con.classList.remove('va'); con.classList.toggle('aqui', !hechos); }
  if (luz) { const u = (t - luz) / 5200, a = -2.46 + Math.PI * 2 * (u < 1 ? u * u * (3 - 2 * u) : 1), b = Math.sin(Math.PI * Math.min(1, Math.max(0, u))); S.luz = [Math.cos(a) * .8, Math.sin(a) * .8, .6 - .22 * b]; S.brillo = .42 + .3 * b; S.rever = true; if (u >= 1) luz = 0; }
  S.pinta();
}
// Tocar el cuadro no pinta: la mancha se señala y los tubos se dan por aludidos
cv.addEventListener('click', () => { if (acabada || !cuadro.quieto) return; gesto(con, 'aqui'); tubos.forEach(b => gesto(b, 'llama')); suena.lienzo(); });
for (const b of tubos) b.addEventListener('animationend', ev => { if (ev.target === b) b.classList.remove('llama', 'nada'); });
new ResizeObserver(() => S.mide()).observe(cv); S.mide();

$('#sonido').onclick = ev => { const b = ev.currentTarget, si = b.getAttribute('aria-pressed') !== 'true'; b.setAttribute('aria-pressed', si); suena.activa(si); };
for (const n of ['pointerup', 'keydown']) addEventListener(n, suena.despierta, { once: true, capture: true });
addEventListener('keydown', ev => { if (ev.ctrlKey || ev.metaKey || ev.altKey || ev.repeat || document.querySelector('dialog[open]')) return; const t = '123'.indexOf(ev.key); if (t >= 0) juega(t); });

abre(pedido > 0 && Number.isSafeInteger(pedido) ? pedido : dia);
// La primera vez, la regla se enseña jugándola; luego queda tras el «?»
const ensena = () => demo({ gotas: GOTAS, suena, alCerrar: () => guarda('mancha.visto', '1') });
$('#como').onclick = ensena; if (!lee('mancha.visto') && !lee('mancha.sabe')) ensena();
requestAnimationFrame(vuelta);
