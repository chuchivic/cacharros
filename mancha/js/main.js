import { N, CASILLAS, MARGEN, NOMBRE, mezcla, toca, mancha, ganado, tablero, resuelve } from './juego.js';
import { Cuadro, LADO, CSS, gotas } from './cuadro.js';
import * as suena from './sonido.js';
const $ = s => document.querySelector(s), calma = matchMedia('(prefers-reduced-motion:reduce)').matches;
const guarda = (k, v) => { try { localStorage.setItem(k, v); } catch { /* sin memoria se juega igual */ } }, lee = k => { try { return localStorage.getItem(k); } catch { return null; } };

// ── Tubos ──
const GOTAS = gotas(), cv = $('#cuadro'), cuadro = new Cuadro(cv, calma), S = cuadro.S;
const tubos = [0, 1, 2].map(t => {
  const b = document.createElement('button'); b.type = 'button'; b.className = 'tubo'; b.style.setProperty('--c', CSS[t]);
  b.innerHTML = `<svg viewBox="0 0 64 112" aria-hidden="true"><defs><linearGradient id="m${t}"><stop offset="0" stop-color="#7f8984"/><stop offset=".25" stop-color="#eef1ec"/><stop offset=".6" stop-color="#b9c1bb"/><stop offset="1" stop-color="#6d7772"/></linearGradient></defs>
<path d="M5 2h54v9l-3 2q2 40-7 66l-10 8H25l-10-8Q6 53 8 13l-3-2z" fill="url(#m${t})"/><path d="M5 6.500h54M7 11h50" stroke="#5f6964" stroke-width="1.200"/>
<path d="M8.200 24h47.600q-.3 24-4.200 41H12.400Q8.500 48 8.200 24z" fill="${CSS[t]}"/><path d="M14 24q.3 24 4 41h5q-3-20-3-41z" fill="#fff" opacity=".22"/>
<text x="32" y="50" text-anchor="middle" font-size="${t ? 23 : 16.5}" font-weight="800" fill="${t ? '#fff' : '#2a2413'}">${NOMBRE[t][0].toUpperCase() + NOMBRE[t].slice(1)}</text>
<path d="M26 87h12v9H26z" fill="#aab3ad"/><path d="M26 90h12M26 93h12" stroke="#6d7772"/><path class="sale" d="M28 96h8q2 6 0 14h-8q-2-7 0-14z" fill="${CSS[t]}"/><path class="tapon" d="M22 88h20l2 20H20z" fill="#1c2322"/></svg>
<span class="gota"><img alt="" draggable="false"><span></span></span>`;
  b.onclick = () => juega(t); $('#tubos').append(b); return b;
});

// ── Partida ──
const hoy = () => { const d = new Date; return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate(); };
const dia = hoy(), pedido = +new URLSearchParams(location.search).get('n') || 0;
let semilla, inicio, e, limite, quedan, hechos, acabada, luz = 0;
const RIMA = ['Todo amarillo', 'Todo rojo', 'Todo azul', 'Todo naranja', 'Todo verde', 'Todo violeta'];

function abre(n) {
  semilla = n; inicio = tablero(n); limite = resuelve(inicio).length + MARGEN;
  const u = new URL(location); if (n === dia) u.searchParams.delete('n'); else u.searchParams.set('n', n); history.replaceState(null, '', u);
  empieza();
}
function empieza() {
  e = inicio; quedan = limite; hechos = 0; acabada = false; luz = 0; S.luz = [-.62, -.5, .6]; S.rever = true;
  $('#mesa').style.minHeight = ''; $('#fin').hidden = true; $('#fin').className = ''; $('#tubos').hidden = $('#fila').hidden = false; $('#regla').hidden = lee('mancha.sabe') === '1';
  cuadro.empieza(e.g); dibuja(true); marca(); di(`${semilla === dia ? 'Tablero del día' : 'Tablero nuevo'}. Tu mancha empieza arriba a la izquierda, en ${NOMBRE[e.g[0]]}. Quedan ${quedan} movimientos.`);
}
const di = t => { $('#voz').textContent = t; };
function dibuja(todo) {
  $('#quedan').innerHTML = `${quedan === 1 ? 'Queda' : 'Quedan'} <b>${quedan}</b>`; $('#repite').hidden = !hechos;
  tubos.forEach((b, t) => {
    const c = mezcla(e.ultimo, t), g = b.querySelector('.gota'), im = g.querySelector('img');
    b.classList.toggle('abierto', e.ultimo === t); b.setAttribute('aria-label', `${NOMBRE[t]}: la mancha queda ${NOMBRE[c]}`);
    if (+b.dataset.c === c && !todo) return; b.dataset.c = c; im.src = GOTAS[c]; g.querySelector('span').textContent = NOMBRE[c]; g.classList.remove('cae'); if (!todo) { void g.offsetWidth; g.classList.add('cae'); }
  });
}
function juega(t) {
  if (acabada) return; const s = toca(e, t); suena.despierta(); if (!s) return;
  const antes = mancha(e.g).cola.length, m = mancha(s.g), come = m.cola.length - antes;
  e = s; quedan--; hechos++; cuadro.onda(m, e.g[0], t); suena.pasta(come); navigator.vibrate?.(come > 5 ? 14 : 6); marca(); dibuja();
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
new ResizeObserver(() => S.mide()).observe(cv); S.mide();

$('#sonido').onclick = ev => { const b = ev.currentTarget, si = b.getAttribute('aria-pressed') !== 'true'; b.setAttribute('aria-pressed', si); suena.activa(si); };
for (const n of ['pointerup', 'keydown']) addEventListener(n, suena.despierta, { once: true, capture: true });
addEventListener('keydown', ev => { if (ev.ctrlKey || ev.metaKey || ev.altKey || ev.repeat) return; const t = '123'.indexOf(ev.key); if (t >= 0) juega(t); });

abre(pedido > 0 && Number.isSafeInteger(pedido) ? pedido : dia);
requestAnimationFrame(vuelta);
