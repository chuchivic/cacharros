import * as P from './partida.js';
import { TRAMOS, TOTAL, FIN, enQueTramo, instante, minuto, radio, reposos, viajeCamara } from './guion.js';
import { estado, orienta, PASOS, VUELTA, punto } from './orbita.js';
import { crearNave } from './nave.js';
import { mezclaFoto, encuadre, deForma } from './camara.js';
import { crearSonido } from './sonido.js';
import { Raycaster, Vector2, Vector3, Plane } from '../lib/three.min.js';

const $ = (s) => document.querySelector(s), { suave, nom, xz } = P, lim = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mez = (a, b, t) => a + (b - a) * t;
const cuerpo = document.body, lienzo = $('#c'), voz = $('#voz'), consulta = new URLSearchParams(location.search);
const quieto = matchMedia('(prefers-reduced-motion: reduce)');
const PARTIDA = P.crearLinea(P.movimientos()), N = PARTIDA.total;
const FINAL = TRAMOS.length - 1, tramoDe = (id) => TRAMOS.findIndex((t) => t.id === id), Y = (id) => TRAMOS[tramoDe(id)];

// ---------- escena ----------
const tactil = matchMedia('(pointer: coarse)').matches, fija = consulta.get('calidad');
const calidad = fija !== null ? lim(+fija | 0, 0, 2) : tactil ? (navigator.deviceMemory === undefined || (navigator.hardwareConcurrency >= 6 && navigator.deviceMemory >= 4) ? 1 : 0) : (navigator.hardwareConcurrency || 4) >= 4 ? 2 : 1;
let E, mapas = false; await Promise.race([document.fonts.load('600 20px "Golos Text"'), new Promise((s) => setTimeout(s, 1500))]).catch(() => {});
try { E = crearNave(lienzo, calidad, () => { mapas = true; }); } catch (e) {
  console.error(e); $('#sin3d').hidden = false; cuerpo.classList.remove('cargando'); for (const q of ['#c', '#portada', '#bLibre', '#riel', '#texto', '#recorrido', '#sombra', '#bSonido', '#vuelo']) $(q).remove();
  for (let k = 0; k < N; k += 2) $('#sin3d ol').append(Object.assign(document.createElement('li'), { textContent: PARTIDA.jugadas[k].es + ' ' + (PARTIDA.jugadas[k + 1]?.es || '') })); throw e;
}
lienzo.addEventListener('webglcontextlost', (e) => { e.preventDefault(); lienzo.addEventListener('webglcontextrestored', () => location.reload(), { once: true }); });
const S = crearSonido();

// ---------- recorrido ----------
// U = una pantalla. Solo cambia si cambia el ancho: en el móvil, la barra del navegador al esconderse no debe mover la partida.
let U = 800, ancho = 0; const resueltas = new Set();
const pausas = TRAMOS.filter((t) => t.tipo === 'pausa');
const pendiente = () => pausas.find((t) => !resueltas.has(t.n + 1));
/** Hasta dónde se puede bajar: la pausa sin resolver más cercana, o el final. */
const topePausa = () => { const p = pendiente(); return p ? p.y1 - 0.02 : TRAMOS[FINAL].y0 + 0.5; };
// Retén: tras una jugada clave la página acaba ahí unas décimas, así la inercia del dedo muere en ella. Solo la primera vez.
const ESPERA = 0.6, retenes = TRAMOS.filter((t) => t.retiene).map((t) => t.y0 + reposos(t).at(-1) * t.largo); let retenido = 0;
const tope = () => Math.min(topePausa(), retenes[0] ?? Infinity);
/** Quita los retenes anteriores a `y`: quien va directo a un sitio no para por el camino. */
const libera = (y) => { let si = false; while (retenes.length && retenes[0] < y - 0.005) { retenes.shift(); si = true; } if (si) { retenido = 0; altura(); } };
const altura = () => { $('#recorrido').style.height = Math.round(tope() * U + innerHeight) + 'px'; };
const enY = () => scrollY / U;
function mide() {
  const y = enY(), nuevo = innerWidth !== ancho; if (nuevo) { ancho = innerWidth; U = Math.max(480, innerHeight); }
  altura(); if (nuevo && listo) scrollTo(0, y * U); E.mide(); sucio = true; if (listo) { const f = $('#final'), h = f.hidden; f.hidden = false; midePanel(); f.hidden = h; }
}
let listo = false, sucio = true;

// ---------- viaje animado (teclado, botones, muescas) ----------
let viaje = null;
function irA(y, dur, sale) {
  y = lim(y, 0, topePausa()); libera(y); const de = enY(); if (quieto.matches || dur === 0) { viaje = null; scrollTo(0, y * U); return; }
  viaje = { de, a: y, t: 0, dur: dur ?? lim(0.55 + Math.abs(y - de) * 0.55, 0.7, 3.4), sale };
}
const suelta = () => { viaje = null; };
addEventListener('wheel', suelta, { passive: true }); addEventListener('touchstart', suelta, { passive: true });
const paradas = [0, ...TRAMOS.flatMap((t, k) => (k === FINAL ? [t.y0 + 0.5] : reposos(t).map((u) => t.y0 + u * t.largo)))];
const paso = (d) => { const y = viaje ? viaje.a : enY(), L = d > 0 ? paradas.find((p) => p > y + 0.012) : paradas.findLast((p) => p < y - 0.012); if (L === undefined) return; if (d > 0 && L > topePausa() + 0.001) { if (enY() < topePausa() - 0.02) irA(topePausa()); else if (pausaViva) lienzo.focus({ preventScroll: true }); return; } irA(L); };

// ---------- estado ----------
let y = 0, ancla = null, ultimoY = 0, quietoDesde = 0, dir = 1, tVista = 0, tAntes = 0, indice = -1, clave = '', reloj = 0, deriva = 0, senal = 1;
let pausaViva = null, fallos = 0, pista = -1, mano = null, elegida = null, arrastra = null, cursor = 52, conTeclado = false;
let L = PARTIDA, tLibre = N, tMeta = N, enFinal = false, calor = 'wb', vista = { az: 0, el: 0, zoom: 1 }, casillaLeida = null;

// ---------- textos ----------
const nota = $('#nota'), frase = $('#frase'), texto = $('#texto');
const cifra = (n) => `<small>${Math.ceil(n / 2)}${n % 2 ? '.' : '…'}</small>`;
let esperaTexto = 0;
function escribe(k, n, f, grande) {
  if (k === clave) return; const antes = clave; clave = k; clearTimeout(esperaTexto); const pone = () => { nota.innerHTML = n; frase.textContent = f; texto.classList.toggle('grande', !!grande); texto.classList.remove('cambia'); const s = (nota.textContent + '. ' + f).trim(); clearTimeout(escribe.v); escribe.v = setTimeout(() => { voz.textContent = s; }, 500); };
  // Si la frase es la misma, cambia solo la jugada, sin parpadeo
  if (f === frase.textContent && n && nota.innerHTML && !texto.classList.contains('cambia')) return pone();
  texto.classList.add('cambia'); esperaTexto = setTimeout(pone, antes && !quieto.matches ? 120 : 0);
}

// ---------- la línea de vuelo ----------
// Cuatro vueltas como las dibuja un mapa: arriba el norte, y en rojo los tramos con radio
const M0 = TRAMOS[0].m0, M1 = PASOS[3][1] + 40, vx = (m) => (m - M0) / (M1 - M0) * 100, vy = (m) => 6 - 4.6 * estado(m).lat / 51.7;
{ const linea = (a, b, n) => Array.from({ length: n + 1 }, (_, k) => { const m = a + (b - a) * k / n; return `${k ? 'L' : 'M'}${vx(m).toFixed(2)} ${vy(m).toFixed(2)}`; }).join(''); $('#vuelo svg').innerHTML = `<path d="${linea(M0, M1, 200)}"/><path class="oye" d="${PASOS.map(([a, b]) => linea(a, b, 14)).join('')}"/><circle r="1.35"/>`; }
const nave = $('#vuelo circle'), rotulo = $('#vuelo span'); let firmaVuelo = '';
function pintaVuelo(m, s) {
  m = Math.min(m, M1); nave.setAttribute('cx', vx(m).toFixed(2)); nave.setAttribute('cy', vy(m).toFixed(2)); const con = s > 0.5, k = Math.min(3, Math.max(0, Math.floor((m - M0) / VUELTA))), f = con + '-' + k; if (f === firmaVuelo) return; firmaVuelo = f;
  rotulo.textContent = con ? 'Con radio' : 'Sin radio'; $('#vuelo').classList.toggle('oye', con); $('#vuelo').setAttribute('aria-label', `Vuelta ${k + 1} de 4, ${con ? 'con' : 'sin'} radio`);
}
// Estaciones de seguimiento soviéticas: responde la que mejor se vea por la ventanilla
const ESTACIONES = [[45.2, 33.4], [41.7, 44.8], [45.5, 64], [58.3, 82.9], [51.8, 107.6], [43.9, 131.9], [53, 158.7]].map(([a, b]) => { a *= Math.PI / 180; b *= Math.PI / 180; return [Math.cos(a) * Math.cos(b), Math.sin(a), -Math.cos(a) * Math.sin(b)]; });
const ALTO = 0.12; let estacion = null, turno = -1;
function buscaEstacion(e, o) {
  let m = -1; for (const s of ESTACIONES) { const d = s.map((x, k) => x - e.p[k] * (1 + ALTO)), l = Math.hypot(...d), z = -punto(d, o.z) / l, alto = -punto(d, s) / l; if (alto < 0.02 || z < 0.6) continue; const v = z - l * 0.25; if (v > m || m < 0) { m = v; estacion = s; } } return m > -1;
}

// ---------- muescas del recorrido ----------
const riel = $('#riel'), muescas = [];
TRAMOS.forEach((t, k) => { if (!['jugada', 'pausa', 'silencio'].includes(t.tipo) && t.id !== 'tablas') return; if (t.parte === 1) return; const a = document.createElement('a'), j = PARTIDA.jugadas.slice(t.de, t.n); a.title = t.tipo === 'pausa' ? 'Te toca' : t.tipo === 'silencio' ? 'Sin radio' : t.id === 'tablas' ? 'Tablas' : Math.ceil(t.n / 2) + (t.de % 2 ? '… ' : '. ') + j.map((x) => x.es).join(' '); a.className = t.tipo === 'jugada' ? '' : t.tipo; a.onclick = () => irA(t.y0 + reposos(t).at(-1) * t.largo); riel.append(a); muescas.push([k, a]); });

// ---------- jugar: pausas y tablero libre ----------
const rayo = new Raycaster(), raton = new Vector2(), suelo = new Plane(new Vector3(0, 1, 0), 0), pt = new Vector3();
const apunta = (px, py) => { const b = lienzo.getBoundingClientRect(); raton.set((px - b.left) / b.width * 2 - 1, 1 - (py - b.top) / b.height * 2); rayo.setFromCamera(raton, E.cam); };
const casillaEn = (alto = 0) => { suelo.constant = -alto; if (!rayo.ray.intersectPlane(suelo, pt)) return -1; const x = Math.floor(pt.x + 4), z = Math.floor(pt.z + 4); return x < 0 || z < 0 || x > 7 || z > 7 ? -1 : z * 8 + x; };
const kVista = () => Math.round(tVista);
const juegoEn = () => new P.Chess(L.fen[kVista()]);
const piezaEn = (n) => L.sitio[kVista()].indexOf(n);
const sePuedeJugar = () => (pausaViva && !resueltas.has(pausaViva.n + 1)) || (enFinal && Math.abs(tVista - tMeta) < 0.01);
const mia = (id) => { if (id < 0) return false; const t = L.fen[kVista()].split(' ')[1]; return L.piezas[id].color === t && L.sitio[kVista()][id] >= 0; };
/** Pieza bajo el dedo: primero la malla que se ve; si no, la casilla. */
function pieza(px, py) { apunta(px, py); const t = rayo.intersectObjects(E.fichas, false)[0]; if (t && L.sitio[kVista()][t.object.userData.id] >= 0) return t.object.userData.id; const c = casillaEn(); return c < 0 ? -1 : piezaEn(c); }

function elige(id) {
  elegida = id; E.marca.borra(5); if (id === null) return; const de = L.sitio[kVista()][id];
  for (const m of juegoEn().moves({ square: nom(de), verbose: true })) E.marca.pon(5, P.num(m.to), 1);
  S.coge(); voz.textContent = `${P.NOMBRE[L.tipos[kVista()][id]]} en ${nom(de)}`;
}
function devuelve() { if (!mano) return; const c = xz(L.sitio[kVista()][mano.id]); Object.assign(mano, { tx: c[0], ty: 0, tz: c[1], vuelve: true }); }
function lleva(id, n, alto = 0) { const c = xz(n); if (!mano || mano.id !== id) { const d = xz(L.sitio[kVista()][id]); mano = { id, x: d[0], y: 0, z: d[1] }; } Object.assign(mano, { tx: c[0], ty: alto, tz: c[1], vuelve: false, salto: alto === 0 ? 1 : 0 }); }

function intenta(id, a) {
  const k = kVista(), de = L.sitio[k][id], j = juegoEn(), legal = j.moves({ square: nom(de), verbose: true }).find((m) => m.to === nom(a) && (!m.promotion || m.promotion === 'q')); elige(null); E.marca.borra(5);
  if (a === de || a < 0) { devuelve(); return; }
  if (!legal) { devuelve(); S.no(); if (pausaViva) dice(`Así no se mueve ${conArticulo(L.tipos[k][id])}.`); else lee(`Así no se mueve ${conArticulo(L.tipos[k][id])}.`); return; }
  if (pausaViva) {
    lleva(id, a); const n = pausaViva.n + 1;
    if (legal.san === PARTIDA.jugadas[n - 1].san) { mano.fija = n; S.posa(0.7); dice('Eso mismo jugaron ellos.'); resuelve(); return; }
    fallos++; S.posa(0.5); setTimeout(() => { if (mano?.id === id && !mano.fija) { devuelve(); S.no(); } daPista(); }, quieto.matches ? 300 : 620); return;
  }
  // Tablero libre: seguir la partida o abrir una variante
  lleva(id, a); mano.fija = k + 1; if (L.sans[k] !== legal.san) L = P.crearLinea([...L.sans.slice(0, k), legal.san]);
  tLibre = k + (legal.captured ? 0.4 : 0.72); tMeta = k + 1; if (!legal.captured) S.posa(0.5); ajustaFinal();
}
const conArticulo = (t) => (t === 'q' || t === 'r' ? 'la ' : 'el ') + P.NOMBRE[t];
const dice = (s) => { clave = 'dice' + s; clearTimeout(esperaTexto); texto.classList.remove('cambia', 'grande'); frase.textContent = s; voz.textContent = s; };
function daPista() { pista = Math.min(pista + 1, pausaViva.pistas.length - 1); dice(pausaViva.pistas[pista]); $('#bPista').textContent = pista < pausaViva.pistas.length - 1 ? 'Otra pista' : 'Pista'; $('#bPista').hidden = pista >= pausaViva.pistas.length - 1; if (pista >= 1) { const j = PARTIDA.jugadas[pausaViva.n]; E.marca.pon(6, j.de, 1); if (pista > 1) E.marca.pon(6, j.a, 1); } }
function resuelve() {
  const n = pausaViva.n + 1; resueltas.add(n); cierraPausa(); altura(); const t = Y('m' + n);
  // Si la has movido tú, la pieza ya está en su sitio: la partida sigue sin esperar. Si se salta, hay que verla viajar
  if (enY() > t.y0 - 0.9) irA(t.y1 - 0.03 * t.largo, mano?.fija ? 1.7 : 2.6, !!mano?.fija);
}
function cierraPausa() { pausaViva = null; elige(null); E.marca.borra(5); E.marca.borra(6); $('#pausa').hidden = true; cuerpo.classList.remove('pausada'); lienzo.removeAttribute('tabindex'); if (mano && !mano.fija) devuelve(); }
function abrePausa(t) { pausaViva = t; fallos = 0; pista = -1; $('#bPista').textContent = 'Pista'; $('#bPista').hidden = false; $('#pausa').hidden = false; cuerpo.classList.add('pausada'); preparaTeclado(P.num('d4')); if (conTeclado) lienzo.focus({ preventScroll: true }); }
const preparaTeclado = (n) => { lienzo.tabIndex = 0; lienzo.setAttribute('role', 'application'); lienzo.setAttribute('aria-label', 'Tablero: flechas para moverte, Intro para coger y soltar una pieza, Escape para salir'); cursor = n; };
$('#bPista').onclick = daPista;
$('#bSaltar').onclick = () => { mano = null; resuelve(); };

// Arrastrar o tocar. En las pausas, tocar fuera de una pieza propia deja pasar el scroll.
let toque = null; const dedos = new Map();
lienzo.addEventListener('touchstart', (e) => { if (e.touches.length === 1 && sePuedeJugar() && mia(pieza(e.touches[0].clientX, e.touches[0].clientY)) || enFinal) e.preventDefault(); }, { passive: false });
lienzo.addEventListener('pointerdown', (e) => {
  if (e.button) return; conTeclado = false; dedos.set(e.pointerId, [e.clientX, e.clientY]); if (dedos.size === 2) { if (arrastra) { devuelve(); arrastra = null; } toque = null; elige(null); return; }
  const id = sePuedeJugar() ? pieza(e.clientX, e.clientY) : -1; toque = { x: e.clientX, y: e.clientY, id, t: e.timeStamp, mueve: false };
  if (mia(id)) { if (e.pointerType !== 'touch' || enFinal || pausaViva) lienzo.setPointerCapture(e.pointerId); toque.antes = elegida; elige(id); arrastra = { id, dy: e.pointerType === 'touch' ? 46 : 0 }; }
  else if (enFinal) lienzo.setPointerCapture(e.pointerId);
});
lienzo.addEventListener('pointermove', (e) => {
  const d = dedos.get(e.pointerId); if (!d) return; const [px, py] = d; dedos.set(e.pointerId, [e.clientX, e.clientY]);
  if (dedos.size === 2) { if (!enFinal) return; const o = [...dedos.entries()].find(([k]) => k !== e.pointerId)[1], a = Math.hypot(px - o[0], py - o[1]), b = Math.hypot(e.clientX - o[0], e.clientY - o[1]); vista.zoom = lim(vista.zoom * a / Math.max(b, 1), 0.35, 1.5); sucio = true; return; }
  if (!toque) return; if (Math.hypot(e.clientX - toque.x, e.clientY - toque.y) > 7) toque.mueve = true; if (!toque.mueve) return;
  if (arrastra) {
    apunta(e.clientX, e.clientY - arrastra.dy); suelo.constant = -0.5; if (!rayo.ray.intersectPlane(suelo, pt)) return; if (!mano || mano.id !== arrastra.id) lleva(arrastra.id, L.sitio[kVista()][arrastra.id], 0.5);
    Object.assign(mano, { tx: lim(pt.x, -4.6, 4.6), ty: 0.5, tz: lim(pt.z, -4.6, 4.6), vuelve: false, salto: 0 }); const c = casillaEn(0.5); arrastra.c = c; E.marca.borra(6); if (c >= 0) E.marca.pon(6, c, 1);
  } else if (enFinal) { vista.az -= (e.clientX - px) * 0.32; vista.el = lim(vista.el + (e.clientY - py) * 0.22, -40, 38); sucio = true; }
});
const sube = (e) => {
  dedos.delete(e.pointerId); if (!toque) return; const q = toque; toque = null;
  if (arrastra) { const a = arrastra; arrastra = null; E.marca.borra(6); if (e.type === 'pointercancel') { devuelve(); elige(null); return; } if (q.mueve && mano) { intenta(a.id, a.c ?? -1); return; } if (q.antes === a.id) elige(null); return; }
  if (q.mueve || e.type === 'pointercancel') return; apunta(e.clientX, e.clientY); const c = casillaEn();
  if (sePuedeJugar() && elegida !== null) { const d = q.id >= 0 ? L.sitio[kVista()][q.id] : c; if (d >= 0) intenta(elegida, d); else elige(null); return; }
  if (enFinal && c >= 0) leeCasilla(q.id >= 0 ? L.sitio[kVista()][q.id] : c);
};
lienzo.addEventListener('pointerup', sube); lienzo.addEventListener('pointercancel', sube);
lienzo.addEventListener('wheel', (e) => { if (enFinal && e.ctrlKey) { e.preventDefault(); vista.zoom = lim(vista.zoom * Math.exp(e.deltaY * 0.01), 0.35, 1.5); sucio = true; } }, { passive: false });

// Teclado dentro del tablero
lienzo.addEventListener('keydown', (e) => {
  if (!sePuedeJugar()) return; const d = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -8, ArrowDown: 8 }[e.key];
  if (d) { const x = cursor & 7; if ((d === -1 && !x) || (d === 1 && x === 7) || cursor + d < 0 || cursor + d > 63) { e.preventDefault(); e.stopPropagation(); return; } cursor += d; pintaCursor(); const id = piezaEn(cursor); voz.textContent = nom(cursor) + (id >= 0 ? `, ${P.NOMBRE[L.tipos[kVista()][id]]} ${colorDe(id)}` : ''); if (enFinal && elegida === null) leeCasilla(cursor); }
  else if (e.key === 'Enter' || e.key === ' ') { const id = piezaEn(cursor); if (elegida !== null && id !== elegida && !mia(id)) intenta(elegida, cursor); else if (mia(id)) elige(id === elegida ? null : id); }
  else if (e.key === 'Escape') { if (elegida !== null) elige(null); else { E.marca.borra(6); lienzo.blur(); if (pausaViva) $('#bPista').focus({ preventScroll: true }); } }
  else return; e.preventDefault(); e.stopPropagation();
});
const colorDe = (id) => { const f = 'qr'.includes(L.tipos[kVista()][id]), w = L.piezas[id].color === 'w'; return w ? (f ? 'blanca' : 'blanco') : (f ? 'roja' : 'rojo'); };
const pintaCursor = () => { E.marca.borra(6); E.marca.pon(6, cursor, 1); };
lienzo.addEventListener('focus', () => { if (conTeclado) pintaCursor(); }); lienzo.addEventListener('blur', () => E.marca.borra(6));

// Teclado fuera del tablero: una pulsación, una jugada
addEventListener('keydown', (e) => {
  if (e.key === 'Tab') conTeclado = true; if (e.ctrlKey || e.metaKey || e.altKey || e.target.closest?.('input')) return;
  const b = e.target.closest?.('button,a'), av = ['ArrowDown', 'ArrowRight', 'PageDown'].includes(e.key) || (e.key === ' ' && !e.shiftKey && !b), re = ['ArrowUp', 'ArrowLeft', 'PageUp'].includes(e.key) || (e.key === ' ' && e.shiftKey && !b);
  if (!av && !re && e.key !== 'Home' && e.key !== 'End') return; conTeclado = true; e.preventDefault();
  if (enFinal && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) { vePor(tMeta + (av ? 1 : -1)); return; }
  if (e.key === 'Home') irA(0); else if (e.key === 'End') irA(topePausa()); else paso(av ? 1 : -1);
});

// ---------- tablero libre ----------
const rJ = $('#rJugada'), lectura = $('#lectura'); let mandos = null;
const vePor = (n) => { tMeta = lim(Math.round(n), 0, L.total); if (mano) mano = null; elige(null); ajustaFinal(); };
const lee = (s) => { lectura.textContent = s; };
const plural = (n, w) => (n ? `${n} ${w ? 'del espacio' : 'de la Tierra'}` : `ninguna ${w ? 'del espacio' : 'de la Tierra'}`);
function leeCasilla(n) { casillaLeida = n; const c = mandos || (mandos = P.control(L.fen[tMeta])); lee(`A ${nom(n)} llegan ${plural(c.w[n], 1)} y ${plural(c.b[n], 0)}.`); E.marca.borra(6); E.marca.pon(6, n, 1); }
function ajustaFinal() {
  rJ.max = L.total; rJ.value = tMeta; rJ.style.setProperty('--p', tMeta / L.total * 100 + '%'); mandos = P.control(L.fen[tMeta]); const j = L.jugadas[tMeta - 1], w = mandos.w.filter(Boolean).length, b = mandos.b.filter(Boolean).length, va = L !== PARTIDA;
  rJ.setAttribute('aria-valuetext', j ? `${Math.ceil(tMeta / 2)}${tMeta % 2 ? '.' : '…'} ${j.es}` : 'Posición inicial'); const q = j ? `${Math.ceil(tMeta / 2)}${tMeta % 2 ? '.' : '…'} ${j.es}${va && tMeta > coincide() ? ' (variante)' : ''}: ` : 'Al empezar: ';
  casillaLeida = null; if (enFinal) E.marca.borra(6); lee(`${q}el espacio controla ${w} casillas y la Tierra ${b}.`); $('#bPartida').hidden = !va; if (enFinal) midePanel(); $('#bAntes').disabled = !tMeta; $('#bLuego').disabled = tMeta === L.total; pintaCalor();
}
const coincide = () => { let k = 0; while (k < L.total && L.sans[k] === PARTIDA.sans[k]) k++; return k; };
function pintaCalor() {
  const f = (n) => (n ? [0, 0.36, 0.6, 0.8, 0.95][Math.min(n, 4)] : 0), si = enFinal && mandos; E.uAmbas.value = calor === 'wb' ? 1 : 0;
  for (let n = 0; n < 64; n++) { E.marca.pon(0, n, si && calor.includes('w') ? f(mandos.w[n]) : 0); E.marca.pon(1, n, si && calor.includes('b') ? f(mandos.b[n]) : 0); }
}
rJ.oninput = () => vePor(+rJ.value); $('#bAntes').onclick = () => vePor(tMeta - 1); $('#bLuego').onclick = () => vePor(tMeta + 1);
$('#calor').onchange = (e) => { calor = e.target.value; pintaCalor(); };
$('#bPartida').onclick = () => { const k = coincide(); L = PARTIDA; tLibre = Math.min(tLibre, k); vePor(k); };
$('#bVolver').onclick = () => irA(Y('tablas').y1 - 0.02, 1.8);
$('#bLibre').onclick = () => { pausas.forEach((t) => resueltas.add(t.n + 1)); altura(); tMeta = tLibre = N; irA(topePausa(), 0); y = topePausa(); };
function entra() { enFinal = true; $('#final').hidden = false; texto.hidden = true; cuerpo.classList.add('libre'); preparaTeclado(P.num('e4')); vista = { az: 0, el: 0, zoom: 1 }; tLibre = tVista; tMeta = N; ajustaFinal(); midePanel(); }
/** Hueco que dejan la cabecera y los mandos: ahí tiene que caber el tablero. */
let hueco = null; const midePanel = () => { hueco = [8, 60, E.W - 8, E.H - $('#final').offsetHeight - 4]; if (hueco[3] - hueco[1] < 120) hueco[3] = hueco[1] + 120; };
function sal() { enFinal = false; $('#final').hidden = true; texto.hidden = false; cuerpo.classList.remove('libre'); lienzo.removeAttribute('tabindex'); lienzo.blur(); elige(null); mano = null; if (L !== PARTIDA) { L = PARTIDA; tLibre = N; } tMeta = N; pintaCalor(); for (const c of [0, 1, 5, 6]) E.marca.borra(c); }

$('#bSonido').onclick = async (e) => { const si = !S.puesto; e.currentTarget.setAttribute('aria-pressed', si); await S.cambia(si); if (si) S.posa(0.6); };
// El sonido viene puesto: arranca con el primer toque o tecla, que es cuando el navegador deja.
for (const t of ['pointerup', 'touchend', 'keydown']) addEventListener(t, () => { if ($('#bSonido').getAttribute('aria-pressed') === 'true') S.cambia(true); }, true);

// ---------- cámara ----------
const planoDe = (f) => deForma(f, E.W, E.H), vuelo = {};
function planoEn(i, u) {
  const t = TRAMOS[i]; let f;
  if (t.tipo === 'apertura') f = planoDe(t.foto);
  else { const k = quieto.matches ? 1 : suave(...(viajeCamara(t) ?? [0, t.tipo === 'jugada' ? 0.55 : t.tipo === 'silencio' ? 0.75 : t.tipo === 'salida' || t.tipo === 'final' ? 0.4 : 0.65]), u); f = mezclaFoto(planoDe(TRAMOS[i - 1].foto), planoDe(t.foto), k); }
  if (!quieto.matches && !(f.todo > 0.99)) { const s = y * 1.3, v = 1 - f.todo; f.az += Math.sin(s) * 1.6 * v; f.el += Math.sin(s * 0.7 + 1) * 0.7 * v; }
  return f;
}
/** El exterior: se acerca a la nave al empezar y se aleja al acabar. */
const FUERA = () => (E.W / E.H < 0.8 ? { cam: [0, mez(1.2, 0, lim((E.H / E.W - 1.6) / 0.5)), 25.5], mira: [0, mez(-0.6, 1.4, lim((E.H / E.W - 1.6) / 0.5)), 0], r: -20, b: 27 } : { cam: [0, 0, 17], mira: [-3.6, 0.6, 0], r: -20, b: 17 });

// ---------- fundido para quien prefiere menos movimiento ----------
const fun = $('#fundido'), ctxF = fun.getContext('2d');
function funde() { E.pinta(false); fun.width = lienzo.width; fun.height = lienzo.height; ctxF.drawImage(lienzo, 0, 0); fun.style.transition = 'none'; fun.style.opacity = 1; fun.offsetWidth; fun.style.transition = 'opacity .35s'; fun.style.opacity = 0; }

// ---------- calidad adaptable ----------
const muestras = []; let bajadas = 0, dtBase = 0, plantado = fija !== null, enfria = 90;
function vigila(dt) {
  if (plantado || dt > 0.25) return; if (enfria-- > 0) return; muestras.push(dt); if (muestras.length < 45) return; const m = muestras.splice(0).sort((a, b) => a - b)[22]; enfria = 20;
  if (m < 0.0195) return; if (!dtBase) dtBase = m;
  // Si bajar no ayuda es que el aparato limita los fotogramas (ahorro de batería): se deja como estaba
  if (bajadas === 3 && m > dtBase * 0.93) { E.escala = 1; plantado = true; return; }
  bajadas++; if (bajadas === 3) E.menosTierra(); else if (bajadas === 4) E.sinSegundaSombra(); else if (E.escala > 0.62) E.escala *= 0.84; else plantado = true; sucio = true;
}

// ---------- el bucle ----------
let previo = 0, firmaMarca = '';
function cuadro(ms) {
  requestAnimationFrame(cuadro); if (!mapas) { previo = ms; return; } const real = Math.min(0.1, (ms - previo) / 1000 || 0.016), calma = quieto.matches; vigila((ms - previo) / 1000); previo = ms;
  if (viaje) { viaje.t += real / viaje.dur; const k = lim(viaje.t), e = viaje.sale ? 1 - (1 - k) ** 3 : k < 0.5 ? 4 * k ** 3 : 1 - (2 - 2 * k) ** 3 / 2; scrollTo(0, mez(viaje.de, viaje.a, e) * U); if (k >= 1) viaje = null; }

  // 1. Del scroll a la posición suavizada. Si el visitante se para a media jugada, la pieza termina de posarse
  let ry = lim(enY(), 0, tope() + 0.01); const mov = ry - ultimoY; if (Math.abs(mov) > 1e-5) { dir = Math.sign(mov); ultimoY = ry; quietoDesde = 0; } else quietoDesde += real;
  let q = enQueTramo(ry), t = TRAMOS[q.i]; const quietos = t.tipo === 'jugada' ? [0.03, ...reposos(t)] : null, cerca = (u) => quietos.reduce((a, b) => (Math.abs(b - u) < Math.abs(a - u) ? b : a));
  if (calma) { if (quietos) ry = t.y0 + cerca(q.u) * t.largo; else if (t.tipo === 'apertura') ry = q.u < 0.5 ? 0 : t.y1 - 0.02; else ry = t.tipo === 'final' ? t.y0 + 0.5 : t.y1 - 0.02; ancla = null; }
  else {
    if (!viaje && !dedos.size && quietoDesde > 0.45 && quietos) { const c = cerca(q.u); if (Math.abs(c - q.u) > 0.03) ancla = { y: t.y0 + c * t.largo, i: q.i }; }
    if (ancla) { if (ancla.i !== q.i || viaje || (dir > 0 ? ry > ancla.y : ry < ancla.y) && quietoDesde < 0.45) ancla = null; else if (quietoDesde > 0.45 || (dir > 0 ? ancla.y > y - 0.01 : ancla.y < y + 0.01)) ry = ancla.y; else ancla = null; }
  }
  const yAntes = y; y = calma || !listo ? ry : mez(ry, y, Math.exp(-real * 9)); if (Math.abs(y - ry) < 2e-4) y = ry;
  q = enQueTramo(y); t = TRAMOS[q.i]; if (calma && Math.abs(y - yAntes) > 0.02 && listo) funde();

  if (retenes.length && y > retenes[0] - 0.02) { if ((retenido += real) > ESPERA) { retenes.shift(); retenido = 0; altura(); } } else retenido = 0;

  // 2. Final y pausas
  const quiereFinal = t.tipo === 'final' && q.u > 0.22; if (quiereFinal !== enFinal) quiereFinal ? entra() : sal();
  const p = pendiente(), quierePausa = p && t === p && q.u > 0.55 ? p : null; if (quierePausa !== pausaViva) { if (pausaViva) cierraPausa(); if (quierePausa) abrePausa(quierePausa); }

  // 3. Instante de la partida
  const guion = instante(q.i, q.u); if (enFinal || tLibre !== N) { const d = tMeta - tLibre, v = real * (calma ? 1e3 : Math.max(1.5, Math.abs(d) * 2.4)); tLibre = Math.abs(d) <= v ? tMeta : tLibre + Math.sign(d) * v; tVista = tLibre; } else tVista = guion;
  if (mano?.fija !== undefined && (tVista >= mano.fija - 0.03 || (tVista <= mano.fija - 1 && !enFinal && !viaje && quietoDesde > 1.2))) { if (tVista >= mano.fija - 0.03) mano = null; else { delete mano.fija; devuelve(); } }
  if (mano) { const k = calma ? 1 : 1 - Math.exp(-real * (arrastra ? 26 : 12)), ex = mano.tx - mano.x, ez = mano.tz - mano.z, r = Math.hypot(ex, ez); mano.x += ex * k; mano.z += ez * k; const ty = arrastra ? mano.ty : Math.min(0.9, r * 0.9); mano.y += (ty - mano.y) * (calma ? 1 : 1 - Math.exp(-real * 18)); if (mano.vuelve && r < 0.004 && mano.y < 0.01) mano = null; }

  // 4. Por dónde va la nave. Parado, el planeta sigue pasando despacio unos segundos
  if (!calma) { deriva = Math.abs(mov) > 1e-5 || viaje ? deriva * Math.exp(-Math.abs(y - yAntes) * 9 - real) : mez(1.3, deriva, Math.exp(-real / 24)); reloj += real; }
  const min = minuto(q.i, q.u) + deriva * (t.tipo === 'silencio' ? 2 : 1), e = estado(min); senal = radio(q.i, q.u);

  // 5. Dentro o fuera, y el velo de luz al cruzar la ventanilla
  const ap = t.tipo === 'apertura', sa = t.tipo === 'salida', CRUCE = calma ? 0.5 : 0.74, SAL = 0.42, afuera = (ap && q.u < CRUCE) || (sa && q.u > SAL), libre = t.tipo === 'final'; E.modo = afuera ? 'fuera' : libre && q.u > 0.12 ? 'libre' : libre ? 'fuera' : 'dentro';
  const velo = ap ? suave(CRUCE - 0.24, CRUCE - 0.05, q.u) * (1 - suave(CRUCE + 0.01, CRUCE + 0.2, q.u)) : sa ? suave(SAL - 0.13, SAL - 0.02, q.u) * (1 - suave(SAL + 0.01, SAL + 0.18, q.u)) : libre ? suave(0, 0.11, q.u) * (1 - suave(0.13, 0.3, q.u)) : 0;
  $('#velo').style.opacity = calma ? 0 : velo; $('#velo').classList.toggle('negro', libre);
  const f = planoEn(q.i, q.u), F = FUERA(); let o;
  if (E.modo === 'fuera') { o = orienta(e, sa || libre ? 20 : F.r, sa || libre ? (E.W / E.H < 0.8 ? 22 : 16) : F.b); E.fuera.rotation.set(0.5 + 0.05 * Math.sin(reloj * 0.13), 0.5 + 0.06 * Math.sin(reloj * 0.1 + 1), 0.9); const k = ap ? lim((q.u - 0.12) / (CRUCE - 0.12)) : libre ? 0 : 1 - lim((q.u - SAL) / (0.96 - SAL)); E.asoma(calma ? 0 : k, F); }
  else { o = orienta(e, f.r, f.b); encuadre(E.cam, E.W, E.H, f, libre ? hueco : null, enFinal ? vista : null); }
  const lamp = E.modo === 'fuera' ? 0 : E.modo === 'libre' ? 0.55 : 0.12 + 0.7 * (1 - suave(-9, 6, e.alturaSol)) * (t.tipo === 'silencio' ? 0.75 : 1);
  E.ambiente(e, o, ALTO, lamp, reloj);

  // 6. La respuesta de la Tierra: una onda que sale de la estación y llega cuando se mueve la pieza roja
  const j = Math.floor(tVista + 0.5), v = tVista - j, contesta = j % 2 === 1 && j < N && !enFinal && t.tipo === 'jugada'; if (contesta ? turno !== j : t.tipo !== 'jugada') { turno = contesta ? j : -1; if (contesta && !buscaEstacion(e, o)) estacion = null; }
  const onda = contesta && estacion ? lim((v + 0.32) / 0.75) : 0, uT = E.tierra.u; if (estacion) uT.uAntena.value.set(...estacion); uT.uOnda.value = onda > 0 && onda < 1 ? onda : 0; uT.uSenal.value = estacion && contesta ? suave(-0.4, -0.25, v) * (1 - suave(0.4, 0.5, v)) : 0;

  // 7. Sonidos, al cruzar el momento del contacto en cualquiera de los dos sentidos
  if (tVista !== tAntes) { const d = tVista - tAntes; if (Math.abs(d) < 1.6 && listo) { const k = Math.floor(Math.max(tVista, tAntes)), n = tVista > tAntes ? [k - 1, k] : [k + 1, k]; for (const i of n) { const g = L.jugadas[i]; if (!g) continue; const c = i + 0.68, pe = { p: 0.1, n: 0.45, b: 0.4, r: 0.6, q: 0.8, k: 1 }[g.tipo], cruza = (x) => tAntes < x && tVista >= x; if (cruza(c)) { if (mano?.fija !== i + 1 || g.presa !== undefined) g.presa !== undefined ? S.captura(pe) : S.posa(pe); if (!enFinal && senal > 0.5 && i % 2 === 0) S.transmite(g.san.length); if (g.jaque) S.jaque(); } if (!enFinal && senal > 0.5 && i % 2 === 1 && cruza(i - 0.12)) S.responde(g.san.length); const s = i + 0.3; if (tAntes > s && tVista <= s) S.posa(pe, 0.6); } } tAntes = tVista; }
  const amanece = suave(-14, 4, e.alturaSol) * (1 - suave(24, 60, e.alturaSol));
  S.aire({ radio: E.modo === 'fuera' ? senal * 0.35 : enFinal ? 0 : senal, dentro: E.modo === 'dentro' ? 1 : 0, coro: enFinal ? 0.35 : t.tipo === 'silencio' ? (1 - senal) * (0.25 + 0.75 * amanece) : ap ? 0.5 * (1 - q.u) : sa ? 0.4 + 0.6 * q.u : t.id === 'tablas' ? 0.35 : 0 });

  // 8. Marcas del suelo
  const nU = L.jugadas[Math.ceil(tVista - 0.12) - 1], fm = (nU ? nU.de + '-' + nU.a + '-' + Math.ceil(tVista - 0.12) : '') + L.total; if (fm !== firmaMarca) { firmaMarca = fm; E.marca.borra(4); if (nU) { E.marca.pon(4, nU.de, 0.5); E.marca.pon(4, nU.a, 1); } } E.pasaMarcas(calma ? 1 : real);

  const s1 = E.coloca(L, tVista, mano, reloj); E.pinta(s1 || sucio); sucio = false; pintaVuelo(min, senal);

  // 9. Interfaz
  $('#portada').style.opacity = 1 - suave(0.04, 0.26, ap ? q.u : 1); $('#portada').style.visibility = ap && q.u < 0.3 ? '' : 'hidden'; cuerpo.classList.toggle('en-apertura', ap && q.u < 0.28);
  if (q.i !== indice) { indice = q.i; for (const [k, a] of muescas) { a.classList.toggle('ya', k < q.i); a.classList.toggle('es', k === q.i || (TRAMOS[q.i].parte === 1 && k === q.i - 1)); } }
  const lee1 = (n) => escribe('j' + n, cifra(n) + PARTIDA.jugadas[n - 1].es, (TRAMOS.find((x) => x.tipo === 'jugada' && x.de < n && x.n >= n)).frase);
  if (ap) escribe('nada', '', ''); else if (!enFinal && !(pausaViva && clave.startsWith('dice')) && !(mano?.fija && clave.startsWith('dice'))) {
    if (t.tipo === 'jugada') { const n = Math.ceil(tVista - 0.12); n > 0 ? lee1(n) : escribe('nada', '', ''); }
    else if (t.tipo === 'pausa') { if (q.u > 0.4 && !resueltas.has(t.n + 1)) escribe('p' + t.n, '', t.frase); else lee1(t.n); }
    else if (libre || (sa && (q.u < 0.5 || q.u > 0.97))) escribe('nada', '', ''); else if (q.u > 0.14) escribe(t.id, t.titulo || '', t.frase, t.titulo); }
  if (!listo) { listo = true; cuerpo.classList.remove('cargando'); }
}
history.scrollRestoration = 'manual'; addEventListener('resize', mide); quieto.addEventListener('change', () => { sucio = true; });
E.mide(); mide(); $('#final').hidden = false; midePanel(); $('#final').hidden = true; scrollTo(0, 0); requestAnimationFrame(cuadro);
// Para las pruebas y para curiosos
window.orbita = { S, TRAMOS, TOTAL, paradas, irA, resueltas, PARTIDA, get hueco() { return hueco; }, salta(v) { suelta(); libera(v); scrollTo(0, v * U); ultimoY = v; y = v; ancla = null; quietoDesde = 0; }, abre() { pausas.forEach((t) => resueltas.add(t.n + 1)); libera(Infinity); altura(); }, get estado() { return { y, retenes: retenes.length, meta: enY(), U, t: tVista, tramo: TRAMOS[enQueTramo(y).i].id, pausa: pausaViva?.id || null, enFinal, senal, modo: E.modo, onda: E.tierra.u.uOnda.value, estacion: !!estacion, mano, linea: L, viaje: !!viaje, escala: E.escala, carga: E.carga }; }, tablero() { const b = {}, k = Math.round(tVista); for (const p of L.piezas) { const m = E.fichas[p.id]; if (L.sitio[k][p.id] >= 0) b[nom(Math.floor(m.position.z + 4) * 8 + Math.floor(m.position.x + 4))] = p.color + L.tipos[k][p.id]; } return b; }, pantalla(c, h = 0.05) { const v = new Vector3(P.xz(P.num(c))[0], h, P.xz(P.num(c))[1]).project(E.cam); return [(v.x + 1) / 2 * lienzo.clientWidth, (1 - v.y) / 2 * lienzo.clientHeight]; } };
