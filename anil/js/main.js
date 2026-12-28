import { Pano, caja, MAX_ATADOS } from './pano.js';
import { Tina, ASPECTO, LLENO } from './tina.js';
import { Dibujo } from './dibujo.js';
import { Sonido } from './sonido.js';
import { Calidad } from '../../trago/js/calidad.js';
const $ = s => document.querySelector(s), corta = (x, a, b) => x < a ? a : x > b ? b : x, lienzo = $('#lienzo'), par = new URLSearchParams(location.search), calma = matchMedia('(prefers-reduced-motion:reduce)').matches;
const suave = x => { x = corta(x, 0, 1); return x * x * (3 - 2 * x); };
let dib; try { dib = new Dibujo(lienzo); } catch (e) { console.error(e); document.documentElement.classList.add('sin3d'); throw e; }

const cal = new Calidad(Math.min(devicePixelRatio || 1, 2)), son = new Sonido(), pano = new Pano(); let tina;
const app = { etapa: 'portada', t: 0, herr: 'mano', baja: 0, mezcla: 1, vista: null, previa: null, fantasma: null, cursor: null, tocado: false, coge: null, abre: null, guion: null, ej: 0, sucio: true, tEtapa: 0, quieta: false };
const FINAS = 52, finura = () => Math.min(FINAS, cal.n);

// ---- Medidas. Todo en píxeles de la página con la y hacia arriba ----
let W = 0, H = 0, libre = { x: 0, y: 0, w: 1, h: 1 };
function medir() {
  W = innerWidth; H = innerHeight; const p = document.querySelector(`.panel[data-en=${app.etapa}]`)?.getBoundingClientRect(), lado = matchMedia('(max-height:480px) and (min-aspect-ratio:1/1)').matches, cab = 54;
  libre = lado ? { x: 104, y: 8, w: (p?.width ? p.left : W) - 112, h: H - 16 } : { x: 12, y: (p?.height ? H - p.top : 0) + 6, w: W - 24, h: H - cab - (p?.height ? H - p.top : 0) - 6 };
  dib.medir(Math.round(W * cal.dpr), Math.round(H * cal.dpr), cal.dpr);
}
const cajaTina = () => { const w = Math.min(libre.w * .94, libre.h * .62 / (ASPECTO + .06), 640), fuera = -(libre.y + w * (ASPECTO + .2) + 40); return { x: libre.x + (libre.w - w) / 2, y: libre.y + 10 + w * .07 + fuera * (1 - suave(app.baja)), w, asp: ASPECTO, y0: libre.y + 10 + w * .07 }; };
const techo = c => (H - c.y0) / c.w - .06;
const trozosVistos = () => app.previa?.trozos || pano.trozos;
function vistaMesa() { const b = caja(pano.trozos), m = Math.max(b.w, b.h, .42), aire = pano.atados.some(a => a.tipo === 'pinza') ? .30 : .10, cabe = Math.min(libre.w / Math.max(b.w + aire, .5), libre.h / Math.max(b.h + aire, .5)); return { x: libre.x + libre.w / 2, y: libre.y + libre.h / 2, esc: Math.min(cabe, 760 / m), cx: b.x, cy: b.y, ang: 0 }; }
function vistaTina(c) { return { x: c.x + tina.x * c.w, y: c.y0 + tina.y * c.w, esc: tina.esc * c.w, cx: tina.cx, cy: tina.cy, ang: tina.a }; }
const aPano = (x, y) => { const v = app.vista; return [(x - v.x) / v.esc + v.cx, (H - y - v.y) / v.esc + v.cy]; };

// ---- Textos ----
const dice = t => { const e = document.querySelector(`.panel[data-en=${app.etapa}] .dice`); if (e && e.textContent !== t) e.textContent = t; };
const tono = m => m < .05 ? 'Todavía blanco' : m < .2 ? 'Azul casi blanco' : m < .36 ? 'Azul cielo' : m < .54 ? 'Azul de mono de trabajo' : m < .74 ? 'Añil' : 'Azul casi negro';
let tAviso = 0; const aviso = (t, s = 3) => { dice(t); tAviso = app.t + s; };
function contar() {
  if (app.t < tAviso) return; const n = pano.pasos.length, a = pano.atados.length, dedo = matchMedia('(pointer:coarse)').matches;
  if (app.etapa === 'mesa') dice(app.guion ? 'Mira cómo se hace.' : app.herr === 'mano' ? n ? 'Dóblalo más, o átalo. Lo que aprietes se quedará blanco.' : 'Coge una esquina y dobla el paño.' : app.herr === 'goma' ? 'Traza por dónde pasa la goma.' : app.herr === 'pinza' ? 'Toca un borde para morderlo con la pinza.' : 'Toca donde quieras esconder una canica.');
  if (app.etapa === 'tina') { const d = tina.dentro > .12, m = app.med || { verde: 0, tono: 0 }; $('#bvolver').hidden = pano.segundos > 0; $('#babrir').hidden = !(pano.segundos > 0);
    dice(!pano.segundos ? 'Baja el paño a la tina ' + (dedo ? 'con el dedo.' : 'arrastrándolo.') : d ? app.dentroT < 4 ? 'Cuanto más rato, más azul.' : 'Ya ha cogido lo suyo. Sácalo: al aire se vuelve azul.' : m.fuera < 3.2 ? 'Sale verde. Dale aire.' : `${pano.banos === 1 ? 'Un baño' : pano.banos + ' baños'}. ${tono(m.tono)}. Otro baño lo oscurece.`); }
  if (app.etapa === 'abrir') { const k = pano.pasos.length; dice(a ? 'Toca el paño para quitar los atados.' : k ? `Toca para abrirlo. ${k === 1 ? 'Queda un doblez.' : `Quedan ${k} dobleces.`}` : 'Mira cómo cambia.'); }
}

// ---- Etapas ----
function ir(etapa) {
  app.etapa = etapa; document.body.dataset.etapa = etapa; app.tEtapa = app.t; app.previa = app.fantasma = app.cursor = app.coge = null; tAviso = 0; lienzo.classList.remove('coge'); $('#bseguir').hidden = true; medir(); contar(); app.sucio = true;
  lienzo.setAttribute('aria-label', { portada: 'Un paño que sale de una tina de añil', mesa: 'El paño sobre la mesa. Con las flechas se dobla por la mitad; con una herramienta elegida, las flechas mueven y Intro la pone.', tina: 'La tina. Las flechas arriba y abajo mueven el paño.', abrir: 'El paño atado. Intro lo va abriendo.', fin: 'Tu paño teñido' }[etapa]);
}
function alaMesa() { ir('mesa'); elegir('mano'); son.callarAgua(); }
function alaTina() {
  pano.preparar(); pano.sub.fill(0); const b = caja(pano.trozos), c0 = techo((ir('tina'), cajaTina())); tina.poner(pano, Math.min(1.9, .46 / Math.max(b.w, b.h))); tina.carga = 0; tina.dentro = 0; tina.vuelta = true; tina.vx = tina.vy = tina.a = tina.va = 0;
  const l = tina.limites(c0); tina.x = tina.tx = .5; tina.y = tina.ty = corta(ASPECTO + .12 - tina.abajo, l.y0, Math.max(l.y0, l.y1)); app.dentroT = 0; app.med = null; app.sinTocar = true;
}
function aAbrir() { ir('abrir'); pano.sub.fill(0); app.todo = false; if (!pano.atados.length && !pano.pasos.length) terminar(); }
function terminar() { pano.fondo.fill(0); ir('fin'); app.guardado = false; }
function abrirUno() {
  if (app.abre || app.etapa !== 'abrir') return; if (pano.atados.length) { app.abre = { t: 0, atados: true }; pano.atados.forEach((_, i) => setTimeout(() => son.suelta(), i * 70)); vibra(12); return; }
  const p = pano.pasos.pop(); if (!p) return terminar(); app.abre = { t: 0, p }; son.pliegue(1.1); vibra(8); for (let k = 0; k < pano.fondo.length; k++) pano.fondo[k] >>= 1; if (!pano.pasos.length) pano.fondo.fill(0);
}
function seguirAbriendo(dt) {
  const a = app.abre; if (!a) { if (app.todo && app.etapa === 'abrir') abrirUno(); return; } a.t += dt / (calma ? .05 : a.atados ? .55 : app.todo ? .55 : .8); app.sucio = true;
  if (a.atados) { pano.atados.forEach((o, i) => o.vive = 1 - corta(a.t * 1.6 - i * .6 / pano.atados.length, 0, 1)); if (a.t >= 1) { pano.atados = []; app.abre = null; } }
  else if (a.t >= 1) { pano.trozos = a.p.antes; app.abre = null; if (!pano.pasos.length) terminar(); }
}
// Un doblez a medio abrir: la parte que se mueve gira alrededor de la línea
function medioAbierto(p, k) {
  const an = Math.PI * (1 - suave(k)), c = Math.cos(an), s = Math.sin(an), m = p.mueve.map(z => { const q = z.p.slice(); for (let i = 0; i < q.length; i += 2) { const d = q[i] * p.nx + q[i + 1] * p.ny - p.c, e = d * (c - 1); q[i] += p.nx * e; q[i + 1] += p.ny * e + d * s * .16; } return { ...z, p: q, cara: c > 0 ? z.cara : -z.cara }; }); if (c < 0) m.reverse();
  const vuelo = 1 + s * .10 - s * .30 * (p.nx * -.5 + p.ny * .8 > 0 ? 1 : .2); return { trozos: [...p.quieto, ...m], luz: [...p.quieto.map(() => 1), ...m.map(() => vuelo)] };
}

// ---- Doblar ----
const vertices = () => { const v = [], ya = new Set(); for (const z of pano.trozos) for (let i = 0; i < z.p.length; i += 2) { const j = (i + 2) % z.p.length; for (const [x, y, e] of [[z.p[i], z.p[i + 1], 0], [(z.p[i] + z.p[j]) / 2, (z.p[i + 1] + z.p[j + 1]) / 2, 1]]) { const k = Math.round(x * 400) + ',' + Math.round(y * 400); if (!ya.has(k)) { ya.add(k); v.push({ x, y, medio: e }); } } } return v; };
const cerca = (l, x, y, r) => { let m = null; for (const v of l) { const d = Math.hypot(v.x - x, v.y - y) + (v.medio ? r * .15 : 0); if (d < r) { r = d; m = v; } } return m; };
function tirar(ax, ay, bx, by) { const dx = ax - bx, dy = ay - by, l = Math.hypot(dx, dy); if (l < .03) return null; const nx = dx / l, ny = dy / l; return pano.prueba(nx, ny, nx * (ax + bx) / 2 + ny * (ay + by) / 2); }
function doblar(q) { if (!q?.trozos) { if (q?.no === 'gordo') aviso('No da más de sí: ya son muchas capas.'); return false; } pano.doblar(q); app.tocado = true; son.pliegue(); vibra(10); app.sucio = true; botones(); return true; }
function poner(a) { if (!a) return; if (pano.atados.length >= MAX_ATADOS) return aviso('Ya no caben más atados.'); a.vive = 0; pano.atados.push(a); pano.listo = false; app.tocado = true; son[a.tipo](); vibra(a.tipo === 'goma' ? 14 : 9); app.fantasma = null; botones(); }
function atado(h, x, y, x2, y2) {
  if (h === 'pinza') { const b = pano.borde(x, y); return b && b.d < .14 ? { tipo: 'pinza', x: b.x, y: b.y, dx: b.dx, dy: b.dy, s: Math.random() * 60 } : null; }
  if (h === 'canica') return pano.tapa(x, y) ? { tipo: 'canica', x, y, r: Math.min(.045, Math.min(caja(pano.trozos).w, caja(pano.trozos).h) * .2), s: Math.random() * 60 } : null;
  let dx = (x2 ?? x) - x, dy = (y2 ?? y) - y, l = Math.hypot(dx, dy); const b = caja(pano.trozos); if (l < .05) { dx = b.w > b.h ? 0 : 1; dy = 1 - dx; l = 1; if (!pano.tapa(x, y)) return null; } return pano.goma(x, y, dx / l, dy / l);
}
const elegir = h => { app.herr = h; app.fantasma = null; app.cursor = null; document.querySelectorAll('#herr button').forEach(b => b.setAttribute('aria-pressed', b.dataset.h === h)); lienzo.dataset.h = h; tAviso = 0; contar(); };
function botones() { $('#bdeshacer').disabled = !!app.guion || !(pano.atados.length || pano.pasos.length); $('#bejemplo').disabled = $('#btina').disabled = !!app.guion; contar(); }
const vibra = p => { try { navigator.vibrate?.(p); } catch { } };

// ---- Ejemplos: los mismos gestos, hechos solos ----
const EJEMPLOS = [
  [['d', .5, 0, -.5, 0], ['d', -.25, .5, -.25, -.5], ['d', 0, -.5, -.5, 0], ['goma', -.17, -.075, -.24, -.005], ['pinza', -.5, -.12], ['pinza', -.5, -.25], ['pinza', -.5, -.38]],
  [['canica', 0, 0], ['canica', -.27, -.27], ['canica', .27, -.27], ['canica', -.27, .27], ['canica', .27, .27], ['canica', 0, .33], ['canica', 0, -.33], ['canica', .33, 0], ['canica', -.33, 0]],
  [['d', .5, 0, -.5, 0], ['d', 0, 0, -.5, 0], ['d', -.375, .5, -.375, -.5], ['goma', -.5, -.08, -.25, -.08], ['goma', -.5, -.2, -.25, -.2], ['goma', -.5, -.32, -.25, -.32], ['goma', -.5, -.44, -.25, -.44]]];
function guion(dt) {
  const g = app.guion; if (!g) return; if (app.etapa !== 'mesa') { app.guion = null; return; } g.t += dt; const p = g.l[g.i]; if (!p) { app.guion = null; aviso('Ya está atado. A la tina.', 6); botones(); return; }
  if (p[0] === 'd') { const k = suave(g.t / (calma ? .01 : .75)); app.previa = tirar(p[1], p[2], p[1] + (p[3] - p[1]) * k, p[2] + (p[4] - p[2]) * k); if (!app.previa?.trozos) app.previa = null; app.sucio = true; if (k >= 1) { const q = app.previa; app.previa = null; doblar(q); g.i++; g.t = -.18; } }
  else if (g.t > .16) { poner(atado(...p)); g.i++; g.t = 0; }
}

// ---- Dedo, ratón y teclado ----
lienzo.addEventListener('pointerdown', e => {
  if (app.coge || app.guion || e.button) return; try { lienzo.setPointerCapture(e.pointerId); } catch { } const [x, y] = aPano(e.clientX, e.clientY), c = app.coge = { id: e.pointerId, x, y, px: e.clientX, py: e.clientY }; app.cursor = null;
  if (app.etapa === 'tina') { c.tx = tina.tx; c.ty = tina.ty; lienzo.classList.add('coge'); }
  if (app.etapa !== 'mesa') return;
  if (app.herr === 'mano') { if (pano.atados.length) { aviso('Para seguir doblando, deshaz antes los atados.'); app.coge = null; return; } const r = 34 / app.vista.esc, v = cerca(vertices(), x, y, r); if (!v && !pano.tapa(x, y)) { app.coge = null; return; } app.tocado = true; c.a = v || { x, y }; c.v = vertices(); lienzo.classList.add('coge'); }
  else if (app.herr !== 'goma') app.fantasma = atado(app.herr, x, y);
});
lienzo.addEventListener('pointermove', e => {
  const [x, y] = aPano(e.clientX, e.clientY), c = app.coge; if (!c) { if (e.pointerType === 'mouse' && app.etapa === 'mesa' && !app.guion && app.herr !== 'mano') app.fantasma = atado(app.herr, x, y); return; } if (c.id !== e.pointerId) return;
  if (app.etapa === 'tina') { const k = cajaTina(); tina.mover(c.tx + (e.clientX - c.px) / k.w, c.ty - (e.clientY - c.py) / k.w, techo(k)); app.sinTocar = false; return; } if (app.etapa !== 'mesa') return;
  if (app.herr === 'mano') {
    let X = c.a.x + x - c.x, Y = c.a.y + y - c.y; const r = 20 / app.vista.esc, v = cerca(c.v.filter(q => q !== c.a), X, Y, r); if (v) { X = v.x; Y = v.y; } else if (Math.abs(X - c.a.x) < r * .6) X = c.a.x; else if (Math.abs(Y - c.a.y) < r * .6) Y = c.a.y;   // se deja llevar a las esquinas, los medios y los dobleces rectos
    const q = tirar(c.a.x, c.a.y, X, Y), antes = c.lx ?? X, d = Math.hypot(X - antes, Y - (c.ly ?? Y)); if (d > .03) { son.roce(1); c.lx = X; c.ly = Y; } else c.lx ??= X, c.ly ??= Y; c.gordo = q?.no === 'gordo'; app.previa = q?.trozos ? q : null; app.sucio = true;
  } else app.fantasma = app.herr === 'goma' ? atado('goma', c.x, c.y, x, y) : atado(app.herr, x, y);
});
const suelta = e => {
  const c = app.coge; if (!c || c.id !== e.pointerId) return; app.coge = null; lienzo.classList.remove('coge'); const q = app.previa, f = app.fantasma; app.previa = null; app.sucio = true; if (e.type !== 'pointerup') { app.fantasma = null; return; }
  if (app.etapa === 'mesa') { if (app.herr === 'mano') { if (q) doblar(q); else if (c.gordo) doblar({ no: 'gordo' }); } else poner(app.herr === 'goma' ? f || atado('goma', c.x, c.y) : f); }
  if (app.etapa === 'abrir') abrirUno();
};
lienzo.addEventListener('pointerup', suelta); lienzo.addEventListener('pointercancel', suelta); lienzo.addEventListener('pointerleave', () => { if (!app.coge) app.fantasma = null; });
document.addEventListener('touchmove', e => { if (e.target === lienzo) e.preventDefault(); }, { passive: false }); document.addEventListener('gesturestart', e => e.preventDefault()); lienzo.addEventListener('contextmenu', e => e.preventDefault());
lienzo.addEventListener('keydown', e => {
  const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key], pulsa = e.key === 'Enter' || e.key === ' '; if (!d && !pulsa || app.guion) return; e.preventDefault(); const b = caja(pano.trozos);
  if (app.etapa === 'tina' && d) { const k = cajaTina(); tina.mover(tina.tx + d[0] * .05, tina.ty + d[1] * .09, techo(k)); app.sinTocar = false; }
  if (app.etapa === 'abrir' && pulsa) abrirUno();
  if (app.etapa === 'mesa' && app.herr === 'mano' && d) { if (pano.atados.length) return aviso('Para seguir doblando, deshaz antes los atados.'); doblar(tirar(b.x - d[0] * b.w / 2, b.y - d[1] * b.h / 2, b.x + d[0] * b.w / 2, b.y + d[1] * b.h / 2)); }
  else if (app.etapa === 'mesa' && app.herr !== 'mano') { const c = app.cursor ||= { x: b.x, y: b.y }; if (d) { c.x = corta(c.x + d[0] * .03, b.x - b.w / 2, b.x + b.w / 2); c.y = corta(c.y + d[1] * .03, b.y - b.h / 2, b.y + b.h / 2); } const a = atado(app.herr, c.x, c.y); if (pulsa) poner(a); else app.fantasma = a; }
});
addEventListener('keydown', e => { if ((e.ctrlKey || e.metaKey) && e.key === 'z' && app.etapa === 'mesa') { e.preventDefault(); $('#bdeshacer').click(); } });
for (const t of ['pointerdown', 'keydown']) addEventListener(t, () => { if (son.on) son.empezar(); }, { capture: true });

// ---- Botones ----
$('#coger').onclick = () => { pano.nuevo(); dib.tinte(pano); alaMesa(); botones(); };
document.querySelectorAll('#herr button').forEach(b => b.onclick = () => { elegir(b.dataset.h); son.empezar(); });
$('#bdeshacer').onclick = () => { const q = pano.deshacer(); if (q === 'doblez') son.pliegue(.7); else if (q) son.suelta(); app.sucio = true; botones(); };
$('#bejemplo').onclick = () => { while (pano.deshacer()); app.sucio = true; app.tocado = true; app.guion = { l: EJEMPLOS[app.ej++ % EJEMPLOS.length], i: 0, t: -.3 }; botones(); };
$('#btina').onclick = () => { if (!pano.atados.length && !pano.pasos.length && !app.liso) { app.liso = true; return aviso('Está liso: saldría azul entero. Dóblalo o átalo, o dale otra vez.', 5); } app.liso = false; alaTina(); };
$('#bvolver').onclick = () => alaMesa();
$('#babrir').onclick = aAbrir; $('#btodo').onclick = () => { app.todo = true; abrirUno(); };
$('#bseguir').onclick = () => { pano.volverAtar(); alaMesa(); botones(); };
$('#botro').onclick = () => { guardarTendedero(); pano.nuevo(); dib.tinte(pano); alaMesa(); botones(); };
$('#bsonido').onclick = e => { const on = !son.on; son.silenciar(on); e.currentTarget.setAttribute('aria-pressed', on); };
$('#bguardar').onclick = async () => {
  const f = dib.foto(pano), c = document.createElement('canvas'), m = 110; c.width = c.height = f.width + m * 2; const x = c.getContext('2d'); x.fillStyle = '#c9cc68'; x.fillRect(0, 0, c.width, c.height); x.shadowColor = 'rgba(30,36,60,.45)'; x.shadowBlur = 36; x.shadowOffsetX = 8; x.shadowOffsetY = 12; x.drawImage(f, m, m);
  const b = await new Promise(r => c.toBlob(r, 'image/png')), a = new File([b], 'mi-anil.png', { type: 'image/png' });
  if (matchMedia('(pointer:coarse)').matches && navigator.canShare?.({ files: [a] })) { try { await navigator.share({ files: [a] }); return; } catch (e) { if (e.name === 'AbortError') return; } }
  const l = document.createElement('a'); l.href = URL.createObjectURL(b); l.download = a.name; l.click(); setTimeout(() => URL.revokeObjectURL(l.href), 5000); aviso('Guardado.');
};

// ---- El tendedero: los últimos paños, en pequeño y solo en este aparato ----
const CLAVE = 'anil.tendedero', leer = () => { try { const l = JSON.parse(localStorage.getItem(CLAVE)); return Array.isArray(l) ? l.filter(s => typeof s === 'string' && s.startsWith('data:image/')) : []; } catch { return []; } };
function guardarTendedero() { if (app.guardado || app.etapa !== 'fin') return; app.guardado = true; const f = dib.foto(pano, 256), c = document.createElement('canvas'); c.width = c.height = 112; const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(f, 0, 0, 112, 112); try { localStorage.setItem(CLAVE, JSON.stringify([c.toDataURL('image/jpeg', .8), ...leer()].slice(0, 5))); } catch { } }
{ const l = leer(); for (const s of l) { const i = new Image(56, 56); i.alt = ''; i.src = s; $('#tendedero').append(i); } $('#tendedero').hidden = !l.length; }
addEventListener('pagehide', guardarTendedero); document.addEventListener('visibilitychange', () => { if (document.hidden) { son.ctx?.suspend(); } else { if (son.on) son.ctx?.resume(); ult = 0; } });

// ---- Bucle ----
let ult = 0, cuenta = 0;
function avanzar(dt) {
  app.t += dt; const et = app.etapa, enAgua = et === 'portada' || et === 'tina'; app.baja = corta(app.baja + (enAgua ? dt / .9 : -dt / .6), 0, 1); app.mezcla = corta(app.mezcla + (enAgua ? dt / .7 : -dt / .6), 0, 1);
  guion(dt); seguirAbriendo(dt); for (const a of pano.atados) if (!app.abre && a.vive < 1) a.vive = Math.min(1, (a.vive ?? 1) + dt * 5);
  const c = cajaTina();
  if (et === 'portada') { const t = app.t - app.tEtapa; const te = (H - (libre.x > 50 ? 8 : 56) - c.y0) / c.w; tina.mover(.5, t < .9 && !calma ? tina.ty : te, te); if (t < .9 && !calma) tina.ty = tina.limites(9).y0; else tina.ty = Math.min(tina.ty, Math.max(tina.limites(9).y0, ASPECTO + .10 - tina.abajo)); }
  if (!enAgua && app.baja < .5) tina.libres.length = 0;
  if (enAgua && app.baja > .5) {
    const antes = tina.dentro; tina.paso(dt); if (son.ctx) son.agua_(tina.ev, dt, LLENO);
    if (et === 'tina') { if (tina.dentro > .12 && tina.vuelta) { tina.vuelta = false; pano.banos++; app.dentroT = 0; } if (tina.dentro > .12) app.dentroT += dt; app.fuera = tina.dentro > .02 ? 0 : (app.fuera || 0) + dt; if (antes > .3 && tina.dentro <= .02) vibra(8); }
  }
  if (et !== 'mesa') { if (et === 'portada') pano.sub.fill(0); pano.paso(dt, et === 'fin' || et === 'portada' && tina.y + tina.abajo > ASPECTO * LLENO, 2); dib.tinte(pano); if (cuenta++ % 20 === 0) { app.med = pano.medida(); app.med.fuera = app.fuera || 0; } }
  if (et === 'fin' && app.t - app.tEtapa > 1.2) { const v = app.med?.verde > .012; dice(v ? 'Mira cómo se vuelve azul.' : 'No habrá otro igual.'); if ($('#bseguir').hidden && (!v || app.t - app.tEtapa > 4)) { $('#bseguir').hidden = false; medir(); } }
  if (cuenta % 8 === 0 || et === 'mesa') contar();
}
function pintar(dt) {
  const c = cajaTina(), m = suave(app.mezcla), q = vistaMesa(), k = 1 - Math.exp(-dt * 7), f = app.fija ||= { ...q }; if (!app.coge && !app.previa || app.etapa !== 'mesa') for (const p in q) f[p] += (q[p] - f[p]) * k;
  let v = { ...f }; if (m > 0) { const t = vistaTina(c); for (const p in t) v[p] += (t[p] - v[p]) * m; } app.vista = v;
  // en reposo, una esquina amaga el doblez
  let amago = null; if (app.etapa === 'mesa' && !app.tocado && !app.coge && !calma && pano.pasos.length === 0) { const t = (app.t - app.tEtapa - 1.6) % 4.2, a = t > 0 && t < 1.7 ? .17 * Math.sin(Math.PI * t / 1.7) ** 2 : 0; if (a > .025) amago = tirar(.5, .5, .5 - a, .5 - a); app.sucio = true; }
  if (app.sucio) { const a = app.abre?.p && medioAbierto(app.abre.p, app.abre.t); if (a) dib.tela(a.trozos, a.luz); else dib.tela(amago?.trozos || trozosVistos()); app.sucio = false; }
  const atados = app.fantasma && !app.coge?.a ? [...pano.atados, { ...app.fantasma, vive: .55 }].slice(0, 12) : pano.atados, cuerda = m > .02 ? [v.x - Math.sin(v.ang) * tina.arriba * c.w * .97, v.y + Math.cos(v.ang) * tina.arriba * c.w * .97, m] : null;
  dib.cuadro({ vista: v, atados, tina: app.baja > 0 ? tina : null, caja: c, cuerda, mojado: app.etapa === 'mesa' ? 0 : app.etapa === 'fin' ? 1 - corta((app.t - app.tEtapa) / 6, 0, 1) : app.etapa === 'portada' ? 1 - corta((app.t - 2) / 6, 0, 1) : pano.segundos > 0 ? 1 : 0, sombra: 1 - .7 * m, t: app.t });
}
function cuadro(ahora) {
  requestAnimationFrame(cuadro); if (dib.perdido || document.hidden || app.quieta) return; const real = ult ? ahora - ult : 16.7; ult = ahora; const dt = Math.min(real / 1000, 1 / 24), t0 = performance.now(); avanzar(dt); const js = performance.now() - t0; pintar(dt);
  if (app.baja === 1 && ['tina', 'portada'].includes(app.etapa)) { const n = finura(), q = cal.anotar(real, js); if (q) { if (finura() !== n) tina.remuestrear(finura()); if (q.nitidez) medir(); } }
}
// En la portada el paño se queda por debajo de los enlaces de arriba
function colgar() { const c = cajaTina(), lado = libre.x > 50; tina.poner(pano, corta((H - (lado ? 8 : 56) - c.y0) / c.w - ASPECTO * .74, .4, .66)); }
let tMed; addEventListener('resize', () => { medir(); if (app.etapa === 'portada' && tina) colgar(); clearTimeout(tMed); tMed = setTimeout(medir, 300); });

(async () => {
  await Promise.race([Promise.all([document.fonts.load('100px "Bagel Fat One"', 'Añil'), document.fonts.load('500 17px "Zen Maru Gothic"')]).catch(() => { }), new Promise(r => setTimeout(r, 1800))]);
  { const p = new Tina(46), q = new Pano(); q.ox = q.oy = -.53; q.lado = 1.06; p.poner(q, .5); p.y = p.ty = .4; const l = []; for (let i = 0; i < 10; i++) { const t = performance.now(); p.paso(1 / 60); if (i > 3) l.push(performance.now() - t); } l.sort((a, b) => a - b); cal.estrenar(l[l.length >> 1], 46); }
  if (par.get('n')) { cal.fijo = true; Object.defineProperty(cal, 'n', { value: +par.get('n') }); } if (par.get('dpr')) { cal.fijo = true; Object.defineProperty(cal, 'dpr', { value: +par.get('dpr') }); }
  tina = new Tina(finura()); pano.letrero('Añil', '"Bagel Fat One"'); dib.tinte(pano); app.baja = 1; medir(); ir('portada'); colgar(); tina.y = tina.ty = calma ? ASPECTO + .1 - tina.abajo : tina.limites(9).y0; document.body.classList.add('listo');
  window.anil = { app, pano, tina: () => tina, dib, cal, son, avanzar, pintar, medir, ir, alaTina, aAbrir, cajaTina }; requestAnimationFrame(cuadro);
})();
