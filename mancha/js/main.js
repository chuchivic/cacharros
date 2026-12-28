import { N, CASILLAS, MARGEN, NOMBRE, mezcla, toca, mancha, ganado, tablero, resuelve } from './juego.js';
import { Cuadro, LADO, CSS, gotas } from './cuadro.js?v=2';
import * as suena from './sonido.js?v=2';
const $ = s => document.querySelector(s), calma = matchMedia('(prefers-reduced-motion:reduce)').matches;
const guarda = (k, v) => { try { localStorage.setItem(k, v); } catch { /* sin memoria se juega igual */ } }, lee = k => { try { return localStorage.getItem(k); } catch { return null; } };

// ── Tubos ──
const GOTAS = gotas(), cv = $('#cuadro'), cuadro = new Cuadro(cv, calma), S = cuadro.S;
const tubos = [0, 1, 2].map(t => {
  const b = document.createElement('button'); b.type = 'button'; b.className = 'tubo'; b.style.setProperty('--c', CSS[t]);
  // Un tubo de aluminio boca abajo: la cola doblada arriba, que se va enrollando al gastarlo, los hombros, la rosca y el chorro
  b.innerHTML = `<svg viewBox="0 0 64 112" aria-hidden="true"><defs><linearGradient id="m${t}"><stop offset="0" stop-color="#6c766f"/><stop offset=".16" stop-color="#c3cbc5"/><stop offset=".27" stop-color="#f6f8f3"/><stop offset=".45" stop-color="#aeb7b1"/><stop offset=".68" stop-color="#dbe0da"/><stop offset=".86" stop-color="#8d968f"/><stop offset="1" stop-color="#59635d"/></linearGradient></defs>
<path class="cuerpo" fill="url(#m${t})"/><path class="faja" fill="${CSS[t]}"/><path class="brillo" fill="#fff" opacity=".25"/>
<text x="32" text-anchor="middle" font-size="${t ? 23 : 16.5}" font-weight="800" fill="${t ? '#fff' : '#2a2413'}">${NOMBRE[t][0].toUpperCase() + NOMBRE[t].slice(1)}</text>
<path d="M15.500 66q6 5 2.500 10M49 62q-5 6-2 13" fill="none" stroke="#5a645e" stroke-width=".9" opacity=".55"/>
<path class="sombra" fill="#0b1110" opacity=".3"/><path class="cola" fill="url(#m${t})" stroke="#4e5853" stroke-width=".8"/><path class="rayas" fill="none" stroke="#4e5853" stroke-width=".9" opacity=".7"/>
<path d="M23 83h18l-2 5H25z" fill="#98a19b"/><path d="M26 87h12v9H26z" fill="#aab3ad"/><path d="M26 90h12M26 93h12" stroke="#6d7772"/><path class="sale" d="M28 96h8q-1 5 1 9q1 5-5 5t-5-5q2-4 1-9z" fill="${CSS[t]}"/><g class="tapon"><path d="M23 88h18l2 20H21z" fill="#1c2322"/><path d="M26 90l-1 16M30 90v16M34 90v16M38 90l1 16" stroke="#46504d" stroke-width="1.300"/></g></svg>
<span class="gota"><img alt="" draggable="false"><span></span></span>`;
  b.title = `${NOMBRE[t]} (tecla ${t + 1})`; b.onclick = () => juega(t); $('#tubos').append(b); enrolla(b, 0); return b;
});
// Cuanto más se usa un tubo, más baja la cola enrollada y menos cuerpo queda. u va de 0 a 1
function enrolla(b, u) {
  const d = 22 * u, y = 2 + d, alto = 7 + d * .4, ancho = 27 - d * .1, x = 32 - ancho, X = 32 + ancho, pon = (s, v) => b.querySelector(s).setAttribute('d', v);
  const faja = Math.max(26, y + alto + 4);
  pon('.cuerpo', `M${x} ${y + 3}H${X}Q${X + 1} 52 51 74L42 84H22L13 74Q${x - 1} 52 ${x} ${y + 3}z`);
  pon('.faja', `M${x + .2} ${faja}H${X - .2}Q${X - .6} 52 ${X - 4.500} 66H${x + 4.500}Q${x + .6} 52 ${x + .2} ${faja}z`);
  pon('.brillo', `M14 ${faja}Q14 50 18 66h5Q19 50 19 ${faja}z`);
  b.querySelector('text').setAttribute('y', (faja + 66) / 2 + 7);
  const r = u ? alto / 2 : 1.500; pon('.cola', `M${x - 1 + r} ${y}H${X + 1 - r}q${r} 0 ${r} ${r}v${alto - 2 * r}q0 ${r} ${-r} ${r}H${x - 1 + r}q${-r} 0 ${-r} ${-r}v${2 * r - alto}q0 ${-r} ${r} ${-r}z`);
  pon('.sombra', `M${x} ${y + alto}H${X}v3.500H${x}z`);
  let rayas = ''; if (u) rayas = `M${x + 1} ${y + alto * .35}H${X - 1}M${x} ${y + alto * .68}H${X}`; else for (let i = x + 3; i < X - 1; i += 3.4) rayas += `M${i} ${y + 1}v${alto - 2.500}`;
  pon('.rayas', rayas);
}
const gesto = (el, c) => { el.classList.remove(c); void el.getBoundingClientRect(); el.classList.add(c); };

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
  e = inicio; quedan = limite; hechos = 0; gasto = [0, 0, 0]; tubos.forEach(b => enrolla(b, 0)); acabada = false; luz = 0; S.luz = [-.62, -.5, .6]; S.rever = true;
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
    b.classList.toggle('abierto', e.ultimo === t); b.setAttribute('aria-label', `${NOMBRE[t]}: la mancha queda ${NOMBRE[c]}`);
    if (+b.dataset.c === c && !todo) return; b.dataset.c = c; im.src = GOTAS[c]; g.querySelector('span').textContent = NOMBRE[c]; g.classList.remove('cae'); if (!todo) { void g.offsetWidth; g.classList.add('cae'); }
  });
}
function juega(t) {
  if (acabada) return; const s = toca(e, t); suena.despierta();
  if (!s) { gesto(tubos[t], 'nada'); suena.hueco(); di(`La mancha ya es ${NOMBRE[e.g[0]]}: ese tubo no cambia nada.`); return; }
  const cambia = e.ultimo !== t; gesto(tubos[t], 'aprieta'); enrolla(tubos[t], Math.min(1, ++gasto[t] / (limite * .45)));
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
for (const b of tubos) b.addEventListener('animationend', ev => { if (ev.target === b) b.classList.remove('llama', 'nada'); else if (ev.animationName === 'aprieta') b.classList.remove('aprieta'); });
new ResizeObserver(() => S.mide()).observe(cv); S.mide();

$('#sonido').onclick = ev => { const b = ev.currentTarget, si = b.getAttribute('aria-pressed') !== 'true'; b.setAttribute('aria-pressed', si); suena.activa(si); };
for (const n of ['pointerup', 'keydown']) addEventListener(n, suena.despierta, { once: true, capture: true });
addEventListener('keydown', ev => { if (ev.ctrlKey || ev.metaKey || ev.altKey || ev.repeat) return; const t = '123'.indexOf(ev.key); if (t >= 0) juega(t); });

abre(pedido > 0 && Number.isSafeInteger(pedido) ? pedido : dia);
requestAnimationFrame(vuelta);
