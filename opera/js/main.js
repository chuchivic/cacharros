import * as P from './partida.js';
import { TRAMOS, TOTAL, enQueTramo, instante, viajeCamara } from './guion.js';
import { crearEscena } from './escena.js';
import { mezclaFoto, encuadre, deForma } from './camara.js';
import { crearSonido } from './sonido.js';
import { Raycaster, Vector2, Vector3, Plane } from '../lib/three.min.js';

const $ = (s) => document.querySelector(s), { suave, nom, xz } = P, lim = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mez = (a, b, t) => a + (b - a) * t;
const cuerpo = document.body, lienzo = $('#c'), voz = $('#voz'), consulta = new URLSearchParams(location.search);
const quieto = matchMedia('(prefers-reduced-motion: reduce)');
const PARTIDA = P.crearLinea(P.movimientos()), N = PARTIDA.total, CERCO = P.cerco(PARTIDA.fen[N]);
const FIN = TRAMOS.length - 1, tramoDe = (id) => TRAMOS.findIndex((t) => t.id === id), Y = (id) => TRAMOS[tramoDe(id)];

// ---------- escena ----------
const tactil = matchMedia('(pointer: coarse)').matches, fija = consulta.get('calidad');
const calidad = fija !== null ? lim(+fija | 0, 0, 2) : tactil ? (navigator.deviceMemory === undefined || (navigator.hardwareConcurrency >= 6 && navigator.deviceMemory >= 4) ? 1 : 0) : (navigator.hardwareConcurrency || 4) >= 4 ? 2 : 1;
let E; await Promise.race([document.fonts.load('700 20px "Old Standard TT"'), new Promise((s) => setTimeout(s, 1500))]).catch(() => {});
try { E = crearEscena(lienzo, calidad); } catch (e) {
  console.error(e); $('#sin3d').hidden = false; cuerpo.classList.remove('cargando'); for (const q of ['#c', '#portada', '#bLibre', '#riel', '#texto', '#recorrido', '#sombra', '#bSonido', '#escena']) $(q).remove();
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
const topePausa = () => { const p = pendiente(); return p ? p.y1 - 0.02 : TRAMOS[FIN].y0 + 0.5; };
// Retén: tras una jugada clave la página acaba ahí unas décimas, así la inercia del dedo muere en ella. Solo la primera vez.
const ESPERA = 0.6, retenes = TRAMOS.filter((t) => t.retiene).map((t) => t.y1 - 0.03 * t.largo); let retenido = 0;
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
const paradas = TRAMOS.map((t, k) => (k === FIN ? t.y0 + 0.5 : t.tipo === 'pausa' ? t.y1 - 0.02 : t.y1 - 0.03 * t.largo)); paradas.unshift(0);
const paso = (d) => { const y = viaje ? viaje.a : enY(), L = d > 0 ? paradas.find((p) => p > y + 0.012) : paradas.findLast((p) => p < y - 0.012); if (L === undefined) return; if (d > 0 && L > topePausa() + 0.001) { if (enY() < topePausa() - 0.02) irA(topePausa()); else if (pausaViva) lienzo.focus({ preventScroll: true }); return; } irA(L); };

// ---------- estado ----------
let y = 0, ancla = null, ultimoY = 0, quietoDesde = 0, dir = 1, tVista = 0, tAntes = 0, indice = -1, clave = '', reloj = 0, ritmo = 1, tension = 0, luz = 0;
let pausaViva = null, fallos = 0, pista = -1, mano = null, elegida = null, arrastra = null, cursor = 52, conTeclado = false;
let L = PARTIDA, tLibre = N, tMeta = N, enFinal = false, calor = 'wb', orbita = { az: 0, el: 0, zoom: 1, vaz: 0 }, casillaLeida = null, congela = 0;

// ---------- textos ----------
const nota = $('#nota'), frase = $('#frase'), texto = $('#texto');
const cifra = (n) => `<small>${Math.ceil(n / 2)}${n % 2 ? '.' : '…'}</small>`;
let esperaTexto = 0;
function escribe(k, n, f, grande) {
  if (k === clave) return; const antes = clave; clave = k; clearTimeout(esperaTexto); texto.classList.add('cambia');
  esperaTexto = setTimeout(() => { nota.innerHTML = n; frase.textContent = f; texto.classList.toggle('grande', !!grande); texto.classList.remove('cambia'); const s = (nota.textContent + '. ' + f).trim(); clearTimeout(escribe.v); escribe.v = setTimeout(() => { voz.textContent = s; }, 500); }, antes && !quieto.matches ? 120 : 0);
}
// Una candileja por pieza: se enciende cuando esa pieza se mueve por primera vez
const luces = { w: [], b: [] }, NOMBRES = { w: 'blancas', b: 'negras' }; for (const c of ['w', 'b']) for (let k = 0; k < 7; k++) luces[c].push($(`#escena [data-c=${c}]`).appendChild(document.createElement('b')));
let firmaLuces = '';
function pintaLuces(w, b) {
  const s = w.join() + b.join(); if (s === firmaLuces) return; firmaLuces = s; const n = { w: w.filter(Boolean).length, b: b.filter(Boolean).length };
  // Se encienden por orden de llegada, de izquierda a derecha
  for (const c of ['w', 'b']) luces[c].forEach((l, k) => l.classList.toggle('si', k < n[c])); $('#escena').setAttribute('aria-label', `Piezas que ya se han movido, sin contar peones ni rey: ${n.w} de 7 ${NOMBRES.w}, ${n.b} de 7 ${NOMBRES.b}`);
}

// ---------- muescas del recorrido ----------
const riel = $('#riel'), muescas = [];
TRAMOS.forEach((t, k) => { if (t.tipo !== 'jugada' && t.tipo !== 'pausa' && t.id !== 'mate1') return; const a = document.createElement('a'), j = PARTIDA.jugadas[t.n - 1]; a.title = t.tipo === 'pausa' ? 'Te toca' : t.tipo === 'mate' ? 'Jaque mate' : Math.ceil(t.n / 2) + (t.n % 2 ? '. ' : '… ') + j.es; a.className = t.tipo === 'pausa' ? 'pausa' : t.tipo === 'jugada' && j.presa !== undefined ? 'capta' : ''; a.onclick = () => irA(paradas[k + 1]); riel.append(a); muescas.push([k, a]); });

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
    if (legal.san === PARTIDA.jugadas[n - 1].san) { mano.fija = n; S.posa(0.7); dice('Eso mismo jugó Morphy.'); resuelve(); return; }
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
  const n = pausaViva.n + 1; resueltas.add(n); cierraPausa(); altura(); const t = Y('j' + n);
  // Si la has movido tú, la pieza ya está en su sitio: la partida sigue sin esperar. Si se salta, hay que verla viajar
  if (enY() > t.y0 - 0.9) irA(t.y1 - 0.03 * t.largo, mano?.fija ? 1.7 : 2.4, !!mano?.fija);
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
  if (dedos.size === 2) { if (!enFinal) return; const o = [...dedos.entries()].find(([k]) => k !== e.pointerId)[1], a = Math.hypot(px - o[0], py - o[1]), b = Math.hypot(e.clientX - o[0], e.clientY - o[1]); orbita.zoom = lim(orbita.zoom * a / Math.max(b, 1), 0.35, 1.5); sucio = true; return; }
  if (!toque) return; if (Math.hypot(e.clientX - toque.x, e.clientY - toque.y) > 7) toque.mueve = true; if (!toque.mueve) return;
  if (arrastra) {
    apunta(e.clientX, e.clientY - arrastra.dy); suelo.constant = -0.5; if (!rayo.ray.intersectPlane(suelo, pt)) return; if (!mano || mano.id !== arrastra.id) lleva(arrastra.id, L.sitio[kVista()][arrastra.id], 0.5);
    Object.assign(mano, { tx: lim(pt.x, -4.6, 4.6), ty: 0.5, tz: lim(pt.z, -4.6, 4.6), vuelve: false, salto: 0 }); const c = casillaEn(0.5); arrastra.c = c; E.marca.borra(6); if (c >= 0) E.marca.pon(6, c, 1);
  } else if (enFinal) { orbita.az -= (e.clientX - px) * 0.32; orbita.el = lim(orbita.el + (e.clientY - py) * 0.22, -40, 38); sucio = true; }
});
const sube = (e) => {
  dedos.delete(e.pointerId); if (!toque) return; const q = toque; toque = null;
  if (arrastra) { const a = arrastra; arrastra = null; E.marca.borra(6); if (e.type === 'pointercancel') { devuelve(); elige(null); return; } if (q.mueve && mano) { intenta(a.id, a.c ?? -1); return; } if (q.antes === a.id) elige(null); return; }
  if (q.mueve || e.type === 'pointercancel') return; apunta(e.clientX, e.clientY); const c = casillaEn();
  if (sePuedeJugar() && elegida !== null) { const d = q.id >= 0 ? L.sitio[kVista()][q.id] : c; if (d >= 0) intenta(elegida, d); else elige(null); return; }
  if (enFinal && c >= 0) leeCasilla(q.id >= 0 ? L.sitio[kVista()][q.id] : c);
};
lienzo.addEventListener('pointerup', sube); lienzo.addEventListener('pointercancel', sube);
lienzo.addEventListener('wheel', (e) => { if (enFinal && e.ctrlKey) { e.preventDefault(); orbita.zoom = lim(orbita.zoom * Math.exp(e.deltaY * 0.01), 0.35, 1.5); sucio = true; } }, { passive: false });

// Teclado dentro del tablero
lienzo.addEventListener('keydown', (e) => {
  if (!sePuedeJugar()) return; const d = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -8, ArrowDown: 8 }[e.key] * (pausaViva ? -1 : 1);   // las pausas se ven desde las negras
  if (d) { const x = cursor & 7; if ((d === -1 && !x) || (d === 1 && x === 7) || cursor + d < 0 || cursor + d > 63) { e.preventDefault(); e.stopPropagation(); return; } cursor += d; pintaCursor(); const id = piezaEn(cursor); voz.textContent = nom(cursor) + (id >= 0 ? `, ${P.NOMBRE[L.tipos[kVista()][id]]} ${colorDe(id)}` : ''); if (enFinal && elegida === null) leeCasilla(cursor); }
  else if (e.key === 'Enter' || e.key === ' ') { const id = piezaEn(cursor); if (elegida !== null && id !== elegida && !mia(id)) intenta(elegida, cursor); else if (mia(id)) elige(id === elegida ? null : id); }
  else if (e.key === 'Escape') { if (elegida !== null) elige(null); else { E.marca.borra(6); lienzo.blur(); if (pausaViva) $('#bPista').focus({ preventScroll: true }); } }
  else return; e.preventDefault(); e.stopPropagation();
});
const colorDe = (id) => { const f = 'qr'.includes(L.tipos[kVista()][id]), w = L.piezas[id].color === 'w'; return w ? (f ? 'blanca' : 'blanco') : (f ? 'negra' : 'negro'); };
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
const plural = (n, w) => (n ? `${n} ${w ? (n > 1 ? 'blancas' : 'blanca') : (n > 1 ? 'negras' : 'negra')}` : `ninguna ${w ? 'blanca' : 'negra'}`);
function leeCasilla(n) { casillaLeida = n; const c = mandos || (mandos = P.control(L.fen[tMeta])); lee(`A ${nom(n)} llegan ${plural(c.w[n], 1)} y ${plural(c.b[n], 0)}.`); E.marca.borra(6); E.marca.pon(6, n, 1); }
function ajustaFinal() {
  rJ.max = L.total; rJ.value = tMeta; rJ.style.setProperty('--p', tMeta / L.total * 100 + '%'); mandos = P.control(L.fen[tMeta]); const j = L.jugadas[tMeta - 1], w = mandos.w.filter(Boolean).length, b = mandos.b.filter(Boolean).length, va = L !== PARTIDA;
  rJ.setAttribute('aria-valuetext', j ? `${Math.ceil(tMeta / 2)}${tMeta % 2 ? '.' : '…'} ${j.es}` : 'Posición inicial'); const q = j ? `${Math.ceil(tMeta / 2)}${tMeta % 2 ? '.' : '…'} ${j.es}${va && tMeta > coincide() ? ' (variante)' : ''}: ` : 'Al empezar: ';
  casillaLeida = null; if (enFinal) E.marca.borra(6); lee(`${q}las blancas controlan ${w} casillas y las negras ${b}.`); $('#bPartida').hidden = !va; if (enFinal) midePanel(); $('#bAntes').disabled = !tMeta; $('#bLuego').disabled = tMeta === L.total; pintaCalor();
}
const coincide = () => { let k = 0; while (k < L.total && L.sans[k] === PARTIDA.sans[k]) k++; return k; };
function pintaCalor() {
  const f = (n) => (n ? [0, 0.36, 0.6, 0.8, 0.95][Math.min(n, 4)] : 0), si = enFinal && mandos; E.uAmbas.value = calor === 'wb' ? 1 : 0;
  for (let n = 0; n < 64; n++) { E.marca.pon(0, n, si && calor.includes('w') ? f(mandos.w[n]) : 0); E.marca.pon(1, n, si && calor.includes('b') ? f(mandos.b[n]) : 0); }
}
rJ.oninput = () => vePor(+rJ.value); $('#bAntes').onclick = () => vePor(tMeta - 1); $('#bLuego').onclick = () => vePor(tMeta + 1);
$('#calor').onchange = (e) => { calor = e.target.value; pintaCalor(); };
$('#bPartida').onclick = () => { const k = coincide(); L = PARTIDA; tLibre = Math.min(tLibre, k); vePor(k); };
$('#bVolver').onclick = () => irA(paradas[tramoDe('j' + N) + 1], 1.6);
$('#bLibre').onclick = () => { pausas.forEach((t) => resueltas.add(t.n + 1)); altura(); tMeta = tLibre = N; irA(topePausa(), 0); y = topePausa(); };
function entra() { enFinal = true; $('#final').hidden = false; texto.hidden = true; cuerpo.classList.add('libre'); preparaTeclado(P.num('e4')); orbita = { az: 0, el: 0, zoom: 1 }; tLibre = tVista; tMeta = N; ajustaFinal(); midePanel(); }
/** Hueco que dejan la cabecera y los mandos: ahí tiene que caber el tablero. */
let hueco = null; const midePanel = () => { hueco = [8, 60, E.W - 8, E.H - $('#final').offsetHeight - 4]; if (hueco[3] - hueco[1] < 120) hueco[3] = hueco[1] + 120; };
function sal() { enFinal = false; $('#final').hidden = true; texto.hidden = false; cuerpo.classList.remove('libre'); lienzo.removeAttribute('tabindex'); lienzo.blur(); elige(null); mano = null; if (L !== PARTIDA) { L = PARTIDA; tLibre = N; } tMeta = N; pintaCalor(); for (const c of [0, 1, 5, 6]) E.marca.borra(c); }

$('#bSonido').onclick = async (e) => { const si = !S.puesto; e.currentTarget.setAttribute('aria-pressed', si); await S.cambia(si); if (si) S.posa(0.6); };
// El sonido viene puesto: arranca con el primer toque o tecla, que es cuando el navegador deja.
for (const t of ['pointerup', 'touchend', 'keydown']) addEventListener(t, () => { if ($('#bSonido').getAttribute('aria-pressed') === 'true') S.cambia(true); }, true);

// ---------- cámara ----------
// En pantallas verticales cortas la escena sube, para que el texto de abajo no pise las piezas
const A0 = () => ({ mira: [0, 1.7, 2], az: 180, el: 5, ancho: 16, cx: 0.13, cy: 0.17, sigue: 0, v: { ancho: 10.6, cx: 0, cy: mez(0.02, 0.095, lim((E.H / E.W - 1.7) / 0.42)) } }), planoDe = (f) => deForma(f, E.W, E.H);
const vuelo = {};
function planoEn(i, u) {
  const t = TRAMOS[i]; let f;
  if (t.tipo === 'apertura') f = mezclaFoto(planoDe(A0()), planoDe(t.foto), suave(0.1, 0.95, u)); else { const k = quieto.matches ? 1 : suave(...(viajeCamara(t) ?? [0, t.id === 'j31' ? 0.62 : t.tipo === 'jugada' ? 0.5 : 0.62]), u); f = k >= 1 ? mezclaFoto(planoDe(t.foto), planoDe(t.foto), 0) : mezclaFoto(planoDe(TRAMOS[i - 1].foto), planoDe(t.foto), k); }
  if (f.sigue && t.tipo === 'jugada') { P.pose(PARTIDA, tVista, PARTIDA.jugadas[t.n - 1].id, vuelo); f.mira = [mez(f.mira[0], vuelo.x, f.sigue), f.mira[1] + vuelo.y * f.sigue * 0.4, mez(f.mira[2], vuelo.z, f.sigue)]; }
  if (!quieto.matches && !(f.todo > 0.99)) { const s = y * 1.7; const v = 1 - f.todo; f.az += Math.sin(s) * 1.8 * v; f.el += Math.sin(s * 0.7 + 1) * 0.8 * v; }
  return f;
}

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
  bajadas++; if (bajadas === 3) E.menosTeatro(); else if (bajadas === 4) E.sinSegundaSombra(); else if (E.escala > 0.62) E.escala *= 0.84; else plantado = true; sucio = true;
}

// ---------- el bucle ----------
let previo = 0, firmaMarca = '';
function cuadro(ms) {
  requestAnimationFrame(cuadro); const real = Math.min(0.1, (ms - previo) / 1000 || 0.016), calma = quieto.matches; vigila((ms - previo) / 1000); previo = ms;
  if (viaje) { viaje.t += real / viaje.dur; const k = lim(viaje.t), e = viaje.sale ? 1 - (1 - k) ** 3 : k < 0.5 ? 4 * k ** 3 : 1 - (2 - 2 * k) ** 3 / 2; scrollTo(0, mez(viaje.de, viaje.a, e) * U); if (k >= 1) viaje = null; }

  // 1. Del scroll a la posición suavizada. Si el visitante se para a media jugada, la pieza termina de posarse
  let ry = lim(enY(), 0, tope() + 0.01); const mov = ry - ultimoY; if (Math.abs(mov) > 1e-5) { dir = Math.sign(mov); ultimoY = ry; quietoDesde = 0; } else quietoDesde += real;
  let q = enQueTramo(ry), t = TRAMOS[q.i];
  if (calma) { if (t.tipo === 'jugada') ry = q.u >= 0.5 ? t.y1 - 0.03 * t.largo : t.y0 + 0.02 * t.largo; else if (t.tipo === 'apertura') ry = q.u < 0.5 ? 0 : t.y1 - 0.02; else ry = t.tipo === 'final' ? t.y0 + 0.5 : t.y1 - 0.02; ancla = null; }
  else {
    if (!viaje && !dedos.size && quietoDesde > 0.45 && t.tipo === 'jugada' && q.u > 0.2 && q.u < 0.95) ancla = { y: q.u > 0.45 ? t.y1 - 0.03 * t.largo : t.y0 + 0.04 * t.largo, i: q.i };
    if (ancla) { if (ancla.i !== q.i || viaje || (dir > 0 ? ry > ancla.y : ry < ancla.y)) ancla = null; else if (quietoDesde > 0.45 || (dir > 0 ? ancla.y > y - 0.01 : ancla.y < y + 0.01)) ry = ancla.y; else ancla = null; }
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

  // 4. Sonidos, al cruzar el momento del contacto en cualquiera de los dos sentidos
  if (tVista !== tAntes) { const d = tVista - tAntes; if (Math.abs(d) < 1.6 && listo) { const k = Math.floor(Math.max(tVista, tAntes)), n = tVista > tAntes ? [k - 1, k] : [k + 1, k]; for (const j of n) { const g = L.jugadas[j]; if (!g) continue; const c = j + 0.68, pe = { p: 0.1, n: 0.45, b: 0.4, r: 0.6, q: 0.8, k: 1 }[g.tipo]; if (tAntes < c && tVista >= c) { if (mano?.fija !== j + 1 || g.presa !== undefined) g.presa !== undefined ? S.captura(pe) : S.posa(pe); if (g.mate) S.mate(); else if (g.jaque && j !== 30) S.jaque(); } const s = j + 0.3; if (tAntes > s && tVista <= s) S.posa(pe, 0.6); } } tAntes = tVista; }

  // 5. Tiempo, luz y tensión
  const M = (id, a, b) => { const o = Y(id); return suave(a, b, (y - o.y0) / o.largo); }, J = 'j' + N;
  congela = M('mate1', 0, 0.3) * (1 - M('plantados', 0.05, 0.5)); const calla = M('j31', 0.18, 0.55) * (1 - M(J, 0.62, 0.8)), fuera = M('final', 0, 0.3), abre = t.tipo === 'apertura' ? suave(0.22, 0.86, q.u) : 1;
  const telon = Math.max(1 - abre, M(J, 0.6, 1) * 0.5 + M('mate2', 0, 1) * 0.12 + M('mate4', 0, 0.45) * 0.38), ella = M('j9', 0.2, 0.95), te = q.i ? mez(TRAMOS[q.i - 1].tension, t.tension, suave(0, 0.5, q.u)) : 0; tension = enFinal ? 0.12 : te;
  ritmo = calma ? 0 : 1 - Math.max(congela, calla * 0.9); reloj += real * ritmo;
  const enE = P.enEscena(L, tVista, 'w'), enN = P.enEscena(L, tVista, 'b'), acto = t.tipo === 'jugada' || t.tipo === 'pausa' || t.tipo === 'apertura';
  S.aire({ escena: enE, tension, musica: acto ? suave(0.5, 0.9, abre) * (1 - calla) * (1 - M(J, 0, 0.1)) : 0, afina: t.tipo === 'apertura' ? 1 - suave(0.05, 0.4, abre) : 0, murmullo: (t.tipo === 'apertura' ? 1 - abre * 0.8 : 0.15) * (1 - calla) + fuera * 0.8, aplauso: M(J, 0.93, 1) * (0.55 + 0.45 * M('mate4', 0, 0.3)) * (1 - 0.6 * M('plantados', 0.2, 0.9)) * (1 - fuera) });

  // 6. Marcas del suelo
  const nU = L.jugadas[Math.ceil(tVista - 0.12) - 1], fm = (nU ? nU.de + '-' + nU.a + '-' + Math.ceil(tVista - 0.12) : '') + (congela > 0.02 || pausaViva) + L.total; if (fm !== firmaMarca) { firmaMarca = fm; E.marca.borra(4); if (nU && congela <= 0.02 && t.tipo !== 'plantados') { E.marca.pon(4, nU.de, 0.55); E.marca.pon(4, nU.a, 1); } }
  const nq = M('plantados', 0.3, 0.7) * (enFinal ? 0 : 1); if (t.tipo === 'plantados' || t.tipo === 'final' || t.id === 'mate4') { E.marca.pon(4, P.num('h8'), nq); E.marca.pon(4, P.num('f8'), nq); }
  const orden = { d8: ['mate1', 0.3, 0.6], d7: ['mate2', 0.15, 0.5], e7: ['mate2', 0.4, 0.75], f7: ['mate3', 0.15, 0.5], f8: ['mate3', 0.4, 0.75] }, sale = enFinal ? 0 : 1 - M('plantados', 0, 0.4), cerco = CERCO.casillas.map((c) => ({ n: c.n, propia: c.propia, v: M(...orden[c.casilla]) * sale }));
  for (const c of cerco) E.marca.pon(c.propia ? 3 : 2, c.n, c.v); E.pasaMarcas(calma ? 1 : real);

  // 7. A escena
  const suma = cerco.reduce((s, c) => s + c.v, 0) / 5, solos = M('plantados', 0.3, 0.75) * (1 - fuera), foco = calla * (1 - M('j32', 0, 0.35));
  const brillo = solos > 0 ? { x: 2.9, y: 2.3, z: -5.2, v: solos * 11 } : foco > 0 ? { x: -3.3, y: 2.1, z: -5.6, v: foco * 9 } : { x: 0, y: 0.9, z: -4.4, v: suma * 5 };
  const s1 = E.coloca(L, tVista, mano), s2 = E.ambiente({ reloj, sala: mez(mez(0.5, 1, abre), 0.34, calla) * mez(1, 0.72, congela), candilejas: mez(1, 0, calla) * mez(1, 0.45, fuera), luna: mez(1, 0.85, calla), telon, congela: congela * 0.5, ella, canta: (1 - calla) * suave(0.7, 1, ella), cerco, brillo });
  encuadre(E.cam, E.W, E.H, planoEn(q.i, q.u), t.tipo === 'final' ? hueco : null, enFinal ? orbita : null); pintaLuces(enE, enN); E.pinta(s1 || s2 || sucio); sucio = false;

  // 8. Interfaz
  const ap0 = t.tipo === 'apertura'; $('#portada').style.opacity = 1 - suave(0.04, 0.3, ap0 ? q.u : 1); $('#portada').style.visibility = ap0 && q.u < 0.32 ? '' : 'hidden'; cuerpo.classList.toggle('en-apertura', ap0 && q.u < 0.3);
  if (q.i !== indice) { indice = q.i; for (const [k, a] of muescas) { a.classList.toggle('ya', k < q.i); a.classList.toggle('es', k === q.i); } }
  if (ap0) escribe('nada', '', ''); else if (!enFinal && !(pausaViva && clave.startsWith('dice')) && !(mano?.fija && clave.startsWith('dice'))) {
    if (t.tipo === 'jugada') { const n = q.u > 0.1 ? t.n : t.n - 1, tr = Y('j' + n); if (n) escribe('j' + n, cifra(n) + PARTIDA.jugadas[n - 1].es, tr.frase); else escribe('nada', '', ''); }
    else if (t.tipo === 'pausa') { if (q.u > 0.4 && !resueltas.has(t.n + 1)) escribe('p' + t.n, '', t.frase); else escribe('j' + t.n, cifra(t.n) + PARTIDA.jugadas[t.n - 1].es, Y('j' + t.n).frase); }
    else if (t.tipo === 'final') escribe('nada', '', ''); else if (q.u > 0.12 || t.id === 'mate1') { if (q.u > 0.12) escribe(t.id, t.titulo || '', t.frase, t.titulo); } }
  if (!listo) { listo = true; cuerpo.classList.remove('cargando'); }
}
const inicio = performance.now() / 1000 + 0.2;
history.scrollRestoration = 'manual'; addEventListener('resize', mide); quieto.addEventListener('change', () => { sucio = true; });
E.mide(); mide(); $('#final').hidden = false; midePanel(); $('#final').hidden = true; scrollTo(0, 0); requestAnimationFrame(cuadro);
// Para las pruebas y para curiosos
window.opera = { S, TRAMOS, TOTAL, paradas, irA, resueltas, PARTIDA, salta(v) { suelta(); libera(v); scrollTo(0, v * U); ultimoY = v; y = v; }, abre() { pausas.forEach((t) => resueltas.add(t.n + 1)); libera(Infinity); altura(); }, get estado() { return { y, retenes: retenes.length, meta: enY(), U, t: tVista, tramo: TRAMOS[enQueTramo(y).i].id, pausa: pausaViva?.id || null, enFinal, congela, telon: E.teatro.u.telon.value, luces: [luces.w, luces.b].map((l) => l.filter((x) => x.classList.contains('si')).length), mano, linea: L, viaje: !!viaje, escala: E.escala, carga: E.carga }; }, tablero() { const o = {}, b = {}; for (const p of L.piezas) { const m = E.fichas[p.id], s = L.sitio[Math.round(tVista)][p.id]; if (s >= 0) b[nom(Math.floor(m.position.z + 4) * 8 + Math.floor(m.position.x + 4))] = p.color + L.tipos[Math.round(tVista)][p.id]; } return b; }, pantalla(c, h = 0.05) { const v = new Vector3(P.xz(P.num(c))[0], h, P.xz(P.num(c))[1]).project(E.cam); return [(v.x + 1) / 2 * lienzo.clientWidth, (1 - v.y) / 2 * lienzo.clientHeight]; } };
