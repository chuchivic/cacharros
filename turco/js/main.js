import * as P from './partida.js';
import { TRAMOS, TOTAL, FIN, enQueTramo, instante, reposos, viajeCamara, escena } from './guion.js';
import { armario, PASOS, ULTIMO, PARTES } from './armario.js';
import { crearEscena, maquinaria } from './escena.js';
import { dondeMalzel } from './gente.js';
import { mezclaFoto, encuadre, deForma } from './camara.js';
import { crearSonido } from './sonido.js';
import { Raycaster, Vector2, Vector3 } from '../lib/three.min.js';

const $ = (s) => document.querySelector(s), { suave } = P, lim = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mez = (a, b, t) => a + (b - a) * t;
const cuerpo = document.body, lienzo = $('#c'), voz = $('#voz'), consulta = new URLSearchParams(location.search);
const quieto = matchMedia('(prefers-reduced-motion: reduce)');
const FINAL = TRAMOS.length - 1, tramoDe = (id) => TRAMOS.findIndex((t) => t.id === id), Y = (id) => TRAMOS[tramoDe(id)];

// ---------- escena ----------
const tactil = matchMedia('(pointer: coarse)').matches, fija = consulta.get('calidad');
const calidad = fija !== null ? lim(+fija | 0, 0, 2) : tactil ? (navigator.deviceMemory === undefined || (navigator.hardwareConcurrency >= 6 && navigator.deviceMemory >= 4) ? 1 : 0) : (navigator.hardwareConcurrency || 4) >= 4 ? 2 : 1;
let E; await Promise.race([Promise.all([document.fonts.load('500 60px "Bodoni Moda"'), document.fonts.load('400 20px "EB Garamond"')]), new Promise((s) => setTimeout(s, 1500))]).catch(() => {});
try { E = crearEscena(lienzo, calidad); } catch (e) {
  console.error(e); $('#sin3d').hidden = false; cuerpo.classList.remove('cargando'); for (const q of ['#c', '#portada', '#riel', '#texto', '#recorrido', '#sombra', '#bSonido']) $(q).remove();
  for (let k = 0; k < P.PARTIDA.total; k += 2) $('#sin3d ol').append(Object.assign(document.createElement('li'), { textContent: P.PARTIDA.jugadas[k].es + ' ' + (P.PARTIDA.jugadas[k + 1]?.es || '') })); throw e;
}
lienzo.addEventListener('webglcontextlost', (e) => { e.preventDefault(); lienzo.addEventListener('webglcontextrestored', () => location.reload(), { once: true }); });
const S = crearSonido();

// ---------- recorrido ----------
// U = una pantalla. Solo cambia si cambia el ancho: en el móvil, la barra del navegador al esconderse no debe mover la partida.
let U = 800, ancho = 0;
const fin = () => TRAMOS[FINAL].y0 + 0.5;
const ESPERA = 0.6, retenes = TRAMOS.filter((t) => t.retiene).map((t) => t.y0 + reposos(t).at(-1) * t.largo); let retenido = 0;
const tope = () => Math.min(fin(), retenes[0] ?? Infinity);
const libera = (y) => { let si = false; while (retenes.length && retenes[0] < y - 0.005) { retenes.shift(); si = true; } if (si) { retenido = 0; altura(); } };
const altura = () => { $('#recorrido').style.height = Math.round(tope() * U + innerHeight) + 'px'; };
const enY = () => scrollY / U;
let listo = false, sucio = true;
function mide() { const y = enY(), nuevo = innerWidth !== ancho; if (nuevo) { ancho = innerWidth; U = Math.max(480, innerHeight); } altura(); if (nuevo && listo) scrollTo(0, y * U); E.mide(); sucio = true; }

// ---------- viaje animado (teclado, muescas) ----------
let viaje = null;
function irA(y, dur, sale) { y = lim(y, 0, fin()); libera(y); const de = enY(); if (quieto.matches || dur === 0) { viaje = null; scrollTo(0, y * U); return; } viaje = { de, a: y, t: 0, dur: dur ?? lim(0.55 + Math.abs(y - de) * 0.55, 0.7, 3.4), sale }; }
const suelta = () => { viaje = null; };
addEventListener('wheel', suelta, { passive: true }); addEventListener('touchstart', suelta, { passive: true });
const paradas = [0, ...TRAMOS.flatMap((t, k) => (k === FINAL ? [fin()] : reposos(t).map((u) => t.y0 + u * t.largo)))];
const paso = (d) => { const y = viaje ? viaje.a : enY(), L = d > 0 ? paradas.find((p) => p > y + 0.012) : paradas.findLast((p) => p < y - 0.012); if (L !== undefined) irA(L); };

// ---------- estado ----------
let y = 0, ancla = null, ultimoY = 0, quietoDesde = 0, dir = 1, tVista = 0, tAntes = 0, indice = -1, clave = '', reloj = 0, ultimoMov = 0;
let dentro = 0, rayosVe = 0, pVista = 0, armAntes = null, enFinal = false;
/** El armario que abres tú: paso al que va, paso que se ve, y si es la segunda vuelta (con el costado transparente). */
const arm = { meta: 0, p: 0, vuelta: false, cerrando: false };

// ---------- textos ----------
const nota = $('#nota'), frase = $('#frase'), texto = $('#texto');
const cifra = (n) => `<small>${Math.ceil(n / 2)}${n % 2 ? '.' : '…'}</small>`;
/** Lo que se lee del paso k del prólogo: las jugadas como jugadas, las trampas con su ?? */
const notaPrologo = (k) => { const [q, de, a] = P.PROLOGO[k], id = P.paso(k).id, l = id >= 0 ? P.LETRA[P.PIEZAS[id].tipo] : ''; if (q === 'jugada') return cifra(k + 1) + l + a; if (q === 'trampa') return `${l}${de}–${a}<small class="mal">??</small>`; if (q === 'devuelve') return `${l}${de}–${a}`; if (q === 'quita') return `×${l}${de}`; return ''; };
let esperaTexto = 0;
function escribe(k, n, f, grande) {
  if (k === clave) return; const antes = clave; clave = k; clearTimeout(esperaTexto); const pone = () => { nota.innerHTML = n; frase.textContent = f; texto.classList.toggle('grande', !!grande); texto.classList.remove('cambia'); const s = (nota.textContent + '. ' + f).trim(); clearTimeout(escribe.v); escribe.v = setTimeout(() => { voz.textContent = s; }, 500); };
  if (f === frase.textContent && n && nota.innerHTML && !texto.classList.contains('cambia')) return pone();
  texto.classList.add('cambia'); esperaTexto = setTimeout(pone, antes && !quieto.matches ? 120 : 0);
}
const fraseDe = (t) => (dentro && t.dentro ? t.dentro : t.frase);

// ---------- muescas del recorrido ----------
const riel = $('#riel'), muescas = [];
TRAMOS.forEach((t, k) => { if (t.tipo === 'apertura' || t.tipo === 'cierre') return; const a = document.createElement('a'); a.title = t.tipo === 'jugada' ? (t.n > P.PRE ? `${Math.ceil((t.n - P.PRE) / 2)}. ${P.PARTIDA.jugadas[t.n - P.PRE - 1].es}` : 'Trampas') : t.tipo === 'final' ? 'El armario' : t.frase; a.className = t.retiene || t.tipo === 'final' ? 'capta' : ''; a.onclick = () => irA(t.tipo === 'final' ? fin() : t.y0 + reposos(t).at(-1) * t.largo); riel.append(a); muescas.push([k, a]); });

// ---------- el armario, abierto por ti ----------
const bArm = $('#bArm'), bDentro = $('#bDentro'), armFrase = $('#armFrase');
const fraseArm = (s) => { armFrase.textContent = s; voz.textContent = s; };
function pintaFinal() {
  if (dentro) { bArm.textContent = 'Volver a verla desde fuera'; bArm.hidden = false; bDentro.hidden = true; fraseArm('Una persona, una vela y un tablero pequeño. Nadie lo dejó escrito, pero se suele decir que era Johann Allgaier.'); return; }
  const m = arm.meta; bDentro.hidden = m < ULTIMO; bArm.hidden = false;
  if (!arm.vuelta) { bArm.textContent = m < ULTIMO ? PASOS[m].boton : 'Otra vez, viendo por dentro'; fraseArm(m === 0 ? 'Ahora lo abres tú, en el orden en que lo abría Mälzel.' : m < ULTIMO ? PASOS[m - 1].ve : 'Ahí estaba. Toca lo que quieras para saber qué es.'); }
  else { bArm.textContent = m < ULTIMO - 1 ? PASOS[m].boton : 'Ver la partida desde dentro'; fraseArm(m === 0 ? 'Otra vez, con el costado transparente. Fíjate en él.' : PASOS[m - 1].dentro); if (m >= ULTIMO - 1) bDentro.hidden = true; }
}
function avanzaArmario() {
  if (dentro) { verFuera(); return; }
  if (!arm.vuelta) { if (arm.meta < ULTIMO) arm.meta++; else { arm.vuelta = true; arm.cerrando = true; arm.meta = 0; } }
  else if (arm.meta < ULTIMO - 1) arm.meta++; else { verDentro(); return; }
  pintaFinal();
}
bArm.onclick = avanzaArmario; bDentro.onclick = () => verDentro();
const fun = $('#fundido'), ctxF = fun.getContext('2d');
function funde() { E.pinta(true); fun.width = lienzo.width; fun.height = lienzo.height; ctxF.drawImage(lienzo, 0, 0); fun.style.transition = 'none'; fun.style.opacity = 1; fun.offsetWidth; fun.style.transition = 'opacity .5s'; fun.style.opacity = 0; }
function verDentro() { dentro = 1; cuerpo.classList.add('dentro'); arm.meta = 0; arm.p = 0; pVista = 0; arm.vuelta = false; funde(); libera(Infinity); altura(); const t = Y('muestra'); viaje = null; scrollTo(0, t.y0 * U); y = ultimoY = t.y0; ancla = null; clave = ''; }
function verFuera() { dentro = 0; cuerpo.classList.remove('dentro'); arm.meta = 0; arm.p = 0; pVista = 0; arm.vuelta = false; funde(); viaje = null; scrollTo(0, 0); y = ultimoY = 0; ancla = null; clave = ''; pintaFinal(); }

// Tocar el armario: si está abierto de verdad, lo que hay bajo el dedo dice qué es; si no, se abre lo siguiente
const rayo = new Raycaster(), raton = new Vector2();
const parteEn = (px, py) => { const b = lienzo.getBoundingClientRect(); raton.set((px - b.left) / b.width * 2 - 1, 1 - (py - b.top) / b.height * 2); rayo.setFromCamera(raton, E.cam); for (const h of rayo.intersectObject(E.turco.grupo, true)) { let o = h.object; while (o && !o.userData.parte) o = o.parent; if (o) return o.userData.parte; if (h.object.material?.opacity < 0.5) continue; return 'caja'; } return null; };
let toque = null;
lienzo.addEventListener('pointerdown', (e) => { if (!enFinal || e.button) return; toque = { x: e.clientX, y: e.clientY }; });
lienzo.addEventListener('pointerup', (e) => {
  if (!toque || !enFinal) return; const q = toque; toque = null; if (Math.hypot(e.clientX - q.x, e.clientY - q.y) > 10) return;
  const abierto = dentro || arm.vuelta || arm.meta >= ULTIMO, parte = parteEn(e.clientX, e.clientY);
  if (abierto && PARTES[parte]) { fraseArm(PARTES[parte]); S.posa(0.2, 0.6); return; }
  if (parte && !dentro && !(arm.meta >= ULTIMO && !arm.vuelta) && Math.abs(arm.p - arm.meta) < 0.05) avanzaArmario();
});

$('#bSonido').onclick = async (e) => { const si = !S.puesto; e.currentTarget.setAttribute('aria-pressed', si); await S.cambia(si); if (si) S.posa(0.6); };
for (const t of ['pointerup', 'touchend', 'keydown']) addEventListener(t, () => { if ($('#bSonido').getAttribute('aria-pressed') === 'true') S.cambia(true); }, true);

// Teclado: una pulsación, una parada. En el armario, Intro abre lo siguiente
addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey) return; const b = e.target.closest?.('button,a');
  if (enFinal && (e.key === 'Enter') && !b) { e.preventDefault(); avanzaArmario(); return; }
  const av = ['ArrowDown', 'ArrowRight', 'PageDown'].includes(e.key) || (e.key === ' ' && !e.shiftKey && !b), re = ['ArrowUp', 'ArrowLeft', 'PageUp'].includes(e.key) || (e.key === ' ' && e.shiftKey && !b);
  if (!av && !re && e.key !== 'Home' && e.key !== 'End') return; e.preventDefault();
  if (e.key === 'Home') irA(0); else if (e.key === 'End') irA(fin()); else paso(av ? 1 : -1);
});

// ---------- cámara ----------
const planoDe = (f) => deForma(f, E.W, E.H);
// Los planos del armario, uno por paso; en la segunda vuelta, más de lado para ver a través del costado
const FA = (mira, az, el, ancho) => ({ mira, az, el, ancho, cx: 0, v: { ancho: ancho * 0.78 } });
const FOTO_ARM = [FA([-0.5, -5.5, 1], -26, 9, 31), FA([-6.2, -6, 4], -22, 5, 19), FA([-6.2, -5.8, 3], -14, 3, 16), FA([-1, -10.5, 7], -22, 13, 27), FA([3, -6, 3], -18, 5, 22), FA([3.5, -6, 2], -10, 3, 18), FA([0, -2, -1], -34, 8, 36), { ...FA([-6, -5.6, -1.2], -16, 4, 15), v: { mira: [-6.6, -7.2, -1.2], ancho: 12 } }];
const FOTO_X = [FA([-1, -6, 0], -62, 7, 30), FA([-4.5, -6, 0], -64, 5, 24), FA([-3, -6, -0.5], -70, 4, 24), FA([-3, -8.5, 0], -60, 8, 26), FA([-2, -6, 0], -64, 5, 25), FA([-2, -6, -0.5], -68, 4, 25), FA([-1, -6, -1], -62, 7, 30)];
function planoArmario() { const lista = arm.vuelta ? FOTO_X : FOTO_ARM, p = lim(pVista, 0, lista.length - 1), a = Math.floor(p), k = suave(0.1, 0.75, p - a); return mezclaFoto(planoDe(lista[a]), planoDe(lista[Math.min(lista.length - 1, a + 1)]), k); }
function planoEn(i, u) {
  const t = TRAMOS[i]; let f;
  if (t.tipo === 'apertura') f = planoDe(t.foto);
  else if (t.tipo === 'final' && u > 0.3) f = mezclaFoto(planoDe(t.foto), planoArmario(), suave(0.3, 0.8, u));
  else { const k = quieto.matches ? 1 : suave(...(viajeCamara(t) ?? [0, t.tipo === 'jugada' ? 0.55 : t.tipo === 'final' ? 0.4 : 0.65]), u); f = mezclaFoto(planoDe(TRAMOS[i - 1].foto), planoDe(t.foto), k); }
  if (!quieto.matches && !(f.todo > 0.99)) { const s = y * 1.3, v = 1 - f.todo; f.az += Math.sin(s) * 1.4 * v; f.el += Math.sin(s * 0.7 + 1) * 0.6 * v; }
  return f;
}
// Desde dentro: con el costado y el frente transparentes, la cámara se arrima a la persona y a los discos
const D = { a: { pos: [9, -4.5, 20], mira: [1.0, -5, -2.2] }, b: { pos: [17, -2.2, 11], mira: [0.6, -3.6, -1.8] }, c: { pos: [11, 5, 23], mira: [0.5, -2.6, -1] }, d: { pos: [5.5, -8, 16], mira: [1.4, -6.4, -0.6] } };
const fotoDentro = (t) => (t.tipo === 'escena' ? (t.id === 'cuerda' ? D.d : D.a) : t.tipo === 'jugada' ? (t.foto.todo ? D.c : (t.n % 3 === 0 ? D.d : t.n % 2 ? D.a : D.b)) : t.tipo === 'final' ? D.c : D.a);
const vPos = new Vector3(), vMira = new Vector3();
function camaraDentro(i, u) {
  const t = TRAMOS[i], a = fotoDentro(TRAMOS[Math.max(0, i - 1)]), b = fotoDentro(t), k = quieto.matches ? 1 : suave(0, 0.55, u), alto = E.W / E.H < 0.8, lejos = alto ? 1.45 : 1;
  vMira.set(...a.mira.map((v, j) => mez(v, b.mira[j], k))); vPos.set(...a.pos.map((v, j) => mez(v, b.pos[j], k))).sub(vMira).multiplyScalar(lejos).add(vMira);
  if (!quieto.matches) vPos.x += Math.sin(y * 1.1) * 0.5;
  E.cam.fov = alto ? 56 : 40; E.cam.position.copy(vPos); E.cam.lookAt(vMira); E.cam.clearViewOffset(); E.cam.updateProjectionMatrix(); E.cam.updateMatrixWorld();
}

// ---------- calidad adaptable ----------
const muestras = []; let bajadas = 0, dtBase = 0, plantado = fija !== null, enfria = 90;
function vigila(dt) {
  if (plantado || dt > 0.25) return; if (enfria-- > 0) return; muestras.push(dt); if (muestras.length < 45) return; const m = muestras.splice(0).sort((a, b) => a - b)[22]; enfria = 20;
  if (m < 0.0195) return; if (!dtBase) dtBase = m;
  if (bajadas === 3 && m > dtBase * 0.93) { E.escala = 1; plantado = true; return; }
  bajadas++; if (E.escala > 0.62) E.escala *= 0.84; else plantado = true; sucio = true;
}

// ---------- sonidos que dependen de cruzar un instante, en cualquiera de los dos sentidos ----------
const PESO = { p: 0.1, n: 0.45, b: 0.4, r: 0.6, q: 0.8, k: 1 };
function suenaPasos(a, b) {
  if (a === b || Math.abs(b - a) > 1.6 || !listo) return; const cruza = (x) => (a < x && b >= x) || (b < x && a >= x), adelante = b > a;
  for (let k = Math.floor(Math.min(a, b)); k <= Math.floor(Math.max(a, b)); k++) {
    const p = P.paso(k); if (!p) continue;
    if (p.que === 'barre') { if (adelante && cruza(k + 0.32)) S.barre(); continue; }
    if (p.que === 'recoloca') { for (let j = 0; j < 8; j++) if (cruza(k + 0.2 + j * 0.08)) S.posa(0.3, 0.5); continue; }
    if (cruza(k + P.contacto)) { const pe = PESO[p.tipo] ?? 0.4; if (p.que === 'quita' || p.presa !== undefined) S.captura(pe); else S.posa(pe); }
    if (cruza(k + 0.3)) S.posa(PESO[p.tipo] ?? 0.3, 0.5);
    if (p.quien === 'b' && p.jaque) for (let j = 0; j < 3; j++) if (cruza(k + 0.74 + 0.24 * (j + 0.5) / 3)) S.golpe();
    if (adelante && (p.que === 'devuelve' || p.que === 'quita') && cruza(k + 0.9)) S.risa();
  }
}
function suenaArmario(a, b) {
  if (!a || !listo) return;
  for (const k of ['d1', 'd23', 'b1', 'b2', 'tronco']) { if (a[k] < 0.04 && b[k] >= 0.04) S.bisagra(1); if (a[k] > 0.06 && b[k] <= 0.06) S.bisagra(0); }
  if (a.cajon < 0.05 && b.cajon >= 0.05) S.cajon(1); if (a.cajon > 0.1 && b.cajon <= 0.1) S.cajon(0); if (a.cajon < 1.05 && b.cajon >= 1.05) S.cajon(1);
  if ((a.giro < 0.05 && b.giro >= 0.05) || (a.giro > 0.95 && b.giro <= 0.95)) S.ruedas(); if (a.falsa < 0.05 && b.falsa >= 0.05) S.barre();
}

// ---------- el bucle ----------
let previo = 0, firmaMarca = '', llaveAntes = 0;
function cuadro(ms) {
  requestAnimationFrame(cuadro); const real = Math.min(0.1, (ms - previo) / 1000 || 0.016), calma = quieto.matches; vigila((ms - previo) / 1000); previo = ms; reloj += real;
  if (viaje) { viaje.t += real / viaje.dur; const k = lim(viaje.t), e = viaje.sale ? 1 - (1 - k) ** 3 : k < 0.5 ? 4 * k ** 3 : 1 - (2 - 2 * k) ** 3 / 2; scrollTo(0, mez(viaje.de, viaje.a, e) * U); if (k >= 1) viaje = null; }

  // 1. Del scroll a la posición suavizada. Si se para a media jugada, la pieza termina de posarse
  let ry = lim(enY(), 0, tope() + 0.01); const mov = ry - ultimoY; if (Math.abs(mov) > 1e-5) { dir = Math.sign(mov); ultimoY = ry; quietoDesde = 0; } else quietoDesde += real;
  let q = enQueTramo(ry), t = TRAMOS[q.i]; const quietos = t.tipo === 'jugada' ? [0.03, ...reposos(t)] : null, cerca = (u) => quietos.reduce((a, b) => (Math.abs(b - u) < Math.abs(a - u) ? b : a));
  if (calma) { if (quietos) ry = t.y0 + cerca(q.u) * t.largo; else if (t.tipo === 'apertura') ry = q.u < 0.5 ? 0 : t.y1 - 0.02; else ry = t.tipo === 'final' ? fin() : t.y1 - 0.02; ancla = null; }
  else {
    if (!viaje && quietoDesde > 0.45 && quietos) { const c = cerca(q.u); if (Math.abs(c - q.u) > 0.03) ancla = { y: t.y0 + c * t.largo, i: q.i }; }
    if (ancla) { if (ancla.i !== q.i || viaje || (dir > 0 ? ry > ancla.y : ry < ancla.y) && quietoDesde < 0.45) ancla = null; else if (quietoDesde > 0.45 || (dir > 0 ? ancla.y > y - 0.01 : ancla.y < y + 0.01)) ry = ancla.y; else ancla = null; }
  }
  const yAntes = y; y = calma || !listo ? ry : mez(ry, y, Math.exp(-real * 9)); if (Math.abs(y - ry) < 2e-4) y = ry;
  q = enQueTramo(y); t = TRAMOS[q.i]; if (calma && Math.abs(y - yAntes) > 0.02 && listo) funde();
  if (retenes.length && y > retenes[0] - 0.02) { if ((retenido += real) > ESPERA) { retenes.shift(); retenido = 0; altura(); } } else retenido = 0;

  // 2. El final: el armario
  const quiereFinal = t.tipo === 'final' && q.u > 0.22; if (quiereFinal !== enFinal) { enFinal = quiereFinal; $('#final').hidden = !enFinal; texto.hidden = enFinal; cuerpo.classList.toggle('libre', enFinal); if (enFinal) pintaFinal(); }

  // 3. Instante, escena y armario
  tVista = instante(q.i, q.u); const es = escena(q.i, q.u);
  if (arm.cerrando) { arm.p = Math.max(0, arm.p - real * (calma ? 99 : 3.2)); if (arm.p === 0) { arm.cerrando = false; pintaFinal(); } }
  else { const d = arm.meta - arm.p, v = real * (calma ? 99 : arm.meta === ULTIMO ? 0.55 : 0.75); arm.p = Math.abs(d) <= v ? arm.meta : arm.p + Math.sign(d) * v; }
  const objetivo = dentro && t.tipo === 'final' ? ULTIMO : enFinal ? arm.p : 0; pVista = t.id === 'muestra' ? es.paso : enFinal || calma ? objetivo : Math.abs(objetivo - pVista) < real * 4 ? objetivo : pVista + Math.sign(objetivo - pVista) * real * 4;
  const enMuestra = t.id === 'muestra', a = armario(pVista, enMuestra ? es.cierra : 0, t.tipo === 'final' ? 0 : es.juega);
  const rayosMeta = dentro ? (t.tipo === 'apertura' ? 0 : 1) : enFinal && arm.vuelta && !arm.cerrando ? 1 : 0; rayosVe = calma ? rayosMeta : rayosVe + (rayosMeta - rayosVe) * (1 - Math.exp(-real * 4)); if (Math.abs(rayosVe - rayosMeta) < 0.005) rayosVe = rayosMeta;
  const mal = t.tipo === 'final' ? { ...dondeMalzel(a, pVista, 0, false), ve: 1 } : dondeMalzel(a, pVista, enMuestra ? es.cierra : 1, enMuestra);
  const vela = Math.max(a.juega > 0.5 ? 1 : 0, a.suya, dentro && t.tipo === 'final' ? 1 : 0);
  const cambia = E.pon({ t: tVista, armario: a, rayos: rayosVe, sentado: es.sentado, levanta: es.levanta, llave: es.llave, malzel: mal, reloj, dentro, vela });
  suenaArmario(armAntes, a); armAntes = { ...a };
  if (es.llave !== llaveAntes && listo) { const n0 = Math.floor(llaveAntes * 60), n1 = Math.floor(es.llave * 60); if (n1 !== n0) S.cric(es.llave); llaveAntes = es.llave; }

  // 4. Cámara
  if (dentro && t.tipo !== 'apertura') camaraDentro(q.i, q.u); else encuadre(E.cam, E.W, E.H, planoEn(q.i, q.u), null, null);

  // 5. Sonido
  if (tVista !== tAntes) { suenaPasos(tAntes, tVista); ultimoMov = reloj; tAntes = tVista; }
  const k = Math.min(P.TOTAL_T - 1, Math.floor(tVista)), u = tVista - k, pk = P.paso(k), gira = pk && pk.quien === 'b' && u > 0.03 && u < 0.97 && reloj - ultimoMov < 0.4 ? 1 : 0;
  S.aire(gira, t.tipo === 'final' ? 0.5 : 1, dentro && t.tipo !== 'apertura' ? 1 : 0, reloj);

  // 6. Marca de la última jugada
  const nU = tVista >= P.PRE + 0.12 ? P.PARTIDA.jugadas[Math.ceil(tVista - P.PRE - 0.12) - 1] : null, fm = nU ? nU.de + '-' + nU.a : ''; if (fm !== firmaMarca) { firmaMarca = fm; E.marca.borra(4); if (nU) { E.marca.pon(4, nU.de, 0.5); E.marca.pon(4, nU.a, 1); } } E.pasaMarcas(calma ? 1 : real);
  E.pinta(cambia || sucio); sucio = false;

  // 7. Interfaz
  const ap = t.tipo === 'apertura';
  $('#portada').style.opacity = 1 - suave(0.04, 0.26, ap ? q.u : 1); $('#portada').style.visibility = ap && q.u < 0.3 ? '' : 'hidden'; cuerpo.classList.toggle('en-apertura', ap && q.u < 0.28);
  if (q.i !== indice) { indice = q.i; for (const [j, el] of muescas) { el.classList.toggle('ya', j < q.i); el.classList.toggle('es', j === q.i); } }
  if (ap || enFinal) escribe('nada', '', '');
  else if (t.tipo === 'jugada') {
    const n = Math.ceil(tVista - 0.12);
    if (n <= 0) escribe('nada', '', '');
    else if (n <= P.PRE) { const tr = TRAMOS.find((x) => x.tipo === 'jugada' && x.de < n && x.n >= n); escribe('p' + n + dentro, notaPrologo(n - 1), fraseDe(tr)); }
    else { const m = n - P.PRE, tr = TRAMOS.find((x) => x.tipo === 'jugada' && x.de < n && x.n >= n); escribe('j' + m + dentro, cifra(m) + P.PARTIDA.jugadas[m - 1].es, fraseDe(tr)); }
  } else if (q.u > 0.14) escribe(t.id + dentro, (dentro ? t.dentroTitulo : t.titulo) || '', fraseDe(t), dentro ? t.dentroTitulo : t.titulo);
  if (!listo) { listo = true; cuerpo.classList.remove('cargando'); }
}
history.scrollRestoration = 'manual'; addEventListener('resize', mide); quieto.addEventListener('change', () => { sucio = true; });
E.mide(); mide(); scrollTo(0, 0); requestAnimationFrame(cuadro);
// Para las pruebas y para curiosos
window.turco = { S, E, TRAMOS, TOTAL, FIN, paradas, irA, arm, avanzaArmario, verDentro, verFuera, maquinaria,
  salta(v) { suelta(); libera(v); scrollTo(0, v * U); ultimoY = v; y = v; ancla = null; quietoDesde = 0; }, abre() { libera(Infinity); altura(); },
  get estado() { return { y, retenes: retenes.length, meta: enY(), U, t: tVista, tramo: TRAMOS[enQueTramo(y).i].id, enFinal, dentro, rayos: rayosVe, p: pVista, viaje: !!viaje, escala: E.escala, carga: E.carga, nota: nota.textContent, frase: frase.textContent, armFrase: armFrase.textContent }; },
  pantalla(v) { const p = new Vector3(...v).project(E.cam); return [(p.x + 1) / 2 * lienzo.clientWidth, (1 - p.y) / 2 * lienzo.clientHeight]; } };
