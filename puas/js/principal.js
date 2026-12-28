import { Imagen, NIVELES, VARIANTES } from './imagen.js';
import { Sonido } from './sonido.js';
import { Musica } from './musica.js';
import { grabaBucle, descarga } from './captura.js';

const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)], q = new URLSearchParams(location.search), cuerpo = document.body;
const lz = $('#lienzo'), aviso = $('#aviso'), N = 256, movil = matchMedia('(pointer:coarse)').matches, quieto = matchMedia('(prefers-reduced-motion:reduce)').matches;
let tAv; const di = (t, ms = 2600) => { aviso.textContent = t; aviso.classList.add('ver'); clearTimeout(tAv); if (ms) tAv = setTimeout(() => aviso.classList.remove('ver'), ms); };

let im;
try { im = new Imagen(lz, N); }
catch (e) { console.error(e); di(/^sin-/.test(e.message) ? 'Tu navegador no puede dibujar esto: hace falta WebGL 2 con texturas de coma flotante. Prueba con Chrome, Edge, Firefox o Safari al día.' : 'No se ha podido preparar la imagen. Recarga la página.', 0); throw e; }
lz.addEventListener('webglcontextlost', e => { e.preventDefault(); parado = true; di('La gráfica se ha reiniciado. Recarga la página para seguir.', 0); });

const E = { escena: 'plato', variante: 'negro', iman: 'punta', fuerza: .55, polos: true, zoom: 1, parado: false };
let parado = false, listo = false, ocupado = false, ult = 0, acum = 0, buf = null, dato = null, pasos = 2, foco = [0, 0, 6], solo = 1, veces = 1;
const W = new Worker(new URL('./trabajador.js', import.meta.url), { type: 'module' });
W.onerror = e => { console.error(e.message); di('No se ha podido arrancar la física. Recarga la página.', 0); };
W.onmessage = ({ data: d }) => {
  if (d.t === 'listo') { listo = true; E.simd = d.simd; return; }
  ocupado = false; if (d.escena && d.escena !== E.escena) return;
  im.subir(d.h, d.T); im.gotas = d.g; buf = d.h.buffer; dato = d; solo = d.solo; nuevo = true;
  msF += (d.ms - msF) * .08; if (!q.has('pasos')) { if (msF > 11 && pasos === 2) { pasos = 1; msF = 7; } }
  if (son?.on) son.sigue(d, Math.min(1, d.im.reduce((s, m) => s + m.amp, 0) * E.fuerza + (1 - 0) * d.solo * .35 + d.musB * .5));
  marcas(d.im);
};
let nuevo = false, msF = 5;
W.postMessage({ t: 'inicio', n: N, escena: q.get('escena') || 'plato' });

// ——— marcas de imanes clavados ———
const M = $('#marcas');
function marcas(l) { const f = l.filter(m => m.fijo); while (M.children.length < f.length) M.append(document.createElement('i')); while (M.children.length > f.length) M.lastChild.remove(); if (!im.C) return; f.forEach((m, i) => { const p = im.pantalla(im.mundo(m.x, m.y, .5)), e = M.children[i]; e.style.left = p[0] * 100 + 'vw'; e.style.top = p[1] * 100 + 'vh'; e.className = m.pol < 0 ? 's' : ''; }); E.fijos = f; }

// ——— cuadro a cuadro ———
const medir = { n: 0, s: 0, calma: 0, techo: NIVELES.length - 1 }; const ms = [];
function calidad(dt) {
  if (q.has('calidad') || document.hidden) return; medir.n++; medir.s += dt; if (medir.n < 45) return; const m = medir.s / medir.n; medir.n = medir.s = 0;
  if (m > .0215 && im.nivel > 0) { medir.techo = im.nivel - 1; medir.calma = 0; im.nivelar(im.nivel - (m > .034 ? 2 : 1)); }
  else if (m < .0178 && im.nivel < medir.techo && ++medir.calma > 5) { medir.calma = 0; im.nivelar(im.nivel + 1); }
}
function cuadro(t) {
  requestAnimationFrame(cuadro); if (parado || E.parado) { ult = t; return; }
  const dt = Math.min(.1, (t - ult) / 1000 || .016); ult = t; acum = Math.min(.1, acum + dt);
  const v = mus ? mus.lee(dt) : null;
  if (listo && !ocupado) { if (v) W.postMessage({ t: 'mus', v }); const ds = Math.min(acum, 1 / 24); acum = 0; ocupado = true; const u = (veces > 1 ? 1 / 60 : ds) * 26;   // tiempo de simulación de este cuadro
    W.postMessage({ t: 'cuadro', ds: u / 26, pasos: Math.max(1, Math.min(4, Math.ceil(u / (pasos === 2 ? .3 : .48)))), veces, buf }, buf ? [buf] : []); buf = null; veces = 1; }
  if (!dato) return;
  // cámara: enfoca las púas más altas y, sola, deriva despacio
  let f = dato.foco ? im.mundo(dato.foco[0], dato.foco[1], dato.foco[2] * .55) : E.escena === 'botella' ? [0, -4, 35] : [0, 0, 1.5];
  if (E.escena === 'columna') f = [f[0] * .2 + Math.sin(im.cam.az) * 11, f[1] * .2 - Math.cos(im.cam.az) * 11, 30];
  const k = 1 - Math.exp(-dt * 2.4); foco = foco.map((x, i) => x + (f[i] - x) * k); im.foco = foco;
  im.cam.zoom += (E.zoom - im.cam.zoom) * (1 - Math.exp(-dt * 4)); cam.az += cam.vaz * dt; cam.vaz *= Math.exp(-dt * 3); deriva += dt * solo * (quieto ? 0 : 1);
  im.cam.az = cam.az + .32 * Math.sin(deriva * .13); im.cam.el = cam.el + .03 * Math.sin(deriva * .19);
  im.pinta(dt); calidad(dt); grab?.(t); pincel(dt);
}
const cam = { az: 0, el: .5, vaz: 0 }; let deriva = 0, grab = null; 

// ——— dedos ———
const dedos = new Map(); let sig = 1, ultToque = null;
const pos = e => { const r = lz.getBoundingClientRect(); return im.toca((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height); };
const cerca = p => (E.fijos || []).find(m => Math.hypot(m.x - p.x, m.y - p.y) < 6);
const polo = () => { const v = [...dedos.values()].filter(d => d.pol).map(d => d.pol).concat((E.fijos || []).map(m => m.pol)); return E.polos && v.length ? -v[v.length - 1] : 1; };
lz.addEventListener('pointerdown', e => {
  lz.setPointerCapture(e.pointerId); cierra(); const p = pos(e);
  if (e.button === 2 || !p || !p.dentro) { dedos.set(e.pointerId, { giro: true, x: e.clientX, y: e.clientY }); return; }
  cuerpo.classList.add('tocado', 'tocando');
  const f = cerca(p), ahora = performance.now();
  const d = { id: f ? f.id : 'd' + sig++, pol: f ? f.pol : polo(), fijo: !!f, x0: e.clientX, y0: e.clientY, t: ahora, tipo: f ? f.tipo : E.iman };
  if (ultToque && ahora - ultToque.t < 380 && Math.hypot(e.clientX - ultToque.x, e.clientY - ultToque.y) < 28) { d.doble = true; } dedos.set(e.pointerId, d);
  W.postMessage({ t: 'dedo', id: d.id, x: p.x, y: p.y, tipo: d.tipo, pol: d.pol, fijo: d.fijo });
});
lz.addEventListener('pointermove', e => {
  const d = dedos.get(e.pointerId); if (!d) return;
  if (d.giro) { const dx = e.clientX - d.x, dy = e.clientY - d.y; d.x = e.clientX; d.y = e.clientY; cam.vaz = -dx * .16; cam.az -= dx * .004; cam.el = Math.min(1.35, Math.max(.2, cam.el + dy * .004)); return; }
  const p = pos(e); if (p) W.postMessage({ t: 'dedo', id: d.id, x: p.x, y: p.y, tipo: d.tipo, pol: d.pol, fijo: d.fijo });
});
const fin = e => {
  const d = dedos.get(e.pointerId); if (!d) return; dedos.delete(e.pointerId); if (![...dedos.values()].some(x => !x.giro)) cuerpo.classList.remove('tocando'); if (d.giro) return;
  const ahora = performance.now(), seco = ahora - d.t < 260 && Math.hypot(e.clientX - d.x0, e.clientY - d.y0) < 9;
  if (d.fijo) { if (seco) { W.postMessage({ t: 'quitar', id: d.id }); di('Imán suelto'); } return; }
  if (d.doble && seco) { const p = pos(e); W.postMessage({ t: 'dedo', id: d.id, x: p.x, y: p.y, tipo: d.tipo, pol: d.pol, fijo: true }); di('Imán clavado. Tócalo para soltarlo'); ultToque = null; return; }
  if (seco) ultToque = { t: ahora, x: e.clientX, y: e.clientY }; W.postMessage({ t: 'soltar', id: d.id });
};
lz.addEventListener('pointerup', fin); lz.addEventListener('pointercancel', fin); lz.addEventListener('contextmenu', e => e.preventDefault());
lz.addEventListener('wheel', e => { e.preventDefault(); E.zoom = Math.min(2.6, Math.max(.8, E.zoom * Math.exp(-e.deltaY * .0012))); $('#b-cerca').setAttribute('aria-pressed', E.zoom > 1.4); }, { passive: false });
// teclado: un imán que se mueve con las flechas
const tec = { x: 55, y: 55, on: false };
lz.addEventListener('keydown', e => { const m = { ArrowLeft: [-3, 0], ArrowRight: [3, 0], ArrowUp: [0, 3], ArrowDown: [0, -3] }[e.key]; if (!m) return; e.preventDefault(); cuerpo.classList.add('tocado'); tec.x = Math.min(100, Math.max(10, tec.x + m[0])); tec.y = Math.min(100, Math.max(10, tec.y + m[1])); tec.on = true; W.postMessage({ t: 'dedo', id: 'teclado', x: tec.x, y: tec.y, tipo: E.iman, pol: 1 }); });
const sueltaTec = () => { if (tec.on) { tec.on = false; W.postMessage({ t: 'soltar', id: 'teclado' }); } }; lz.addEventListener('blur', sueltaTec); lz.addEventListener('keyup', e => { if (e.key === 'Escape' || e.key === 'Enter') sueltaTec(); });

// ——— mandos ———
const marca = (l, f) => l.forEach(b => b.setAttribute('aria-pressed', f(b)));
function escena(id) { E.escena = im.escena = id; dato = null; marca($$('[data-escena]'), b => b.dataset.escena === id); W.postMessage({ t: 'escena', id }); dedos.clear(); cam.az = 0; cam.el = .5; E.zoom = 1; $('#b-cerca').setAttribute('aria-pressed', false); }
$$('[data-escena]').forEach(b => b.onclick = () => escena(b.dataset.escena));
$$('[data-iman]').forEach(b => b.onclick = () => { E.iman = b.dataset.iman; marca($$('[data-iman]'), x => x === b); });
function variante(id) { E.variante = im.variante = id; cuerpo.dataset.variante = id; marca($$('#variantes [data-variante]'), b => b.dataset.variante === id); $('meta[name=theme-color]').content = { negro: '#c4140a', oro: '#0a463b', cromo: '#1a22a8', aceite: '#cdb6bb' }[id]; }
$$('#variantes [data-variante]').forEach(b => b.onclick = () => variante(b.dataset.variante));
$('#b-polos').onclick = e => { E.polos = !E.polos; const b = e.currentTarget; b.setAttribute('aria-pressed', E.polos); b.querySelector('span').textContent = E.polos ? 'Se atraen' : 'Se repelen'; b.querySelector('path').setAttribute('d', E.polos ? 'M2 12h7M6 8.5 9.5 12 6 15.5M22 12h-7M18 8.5 14.5 12l3.5 3.5' : 'M10 12H3M6 8.5 2.5 12 6 15.5M14 12h7M18 8.5l3.5 3.5-3.5 3.5'); };
$('#b-cerca').onclick = e => { E.zoom = E.zoom > 1.4 ? 1 : 1.9; e.currentTarget.setAttribute('aria-pressed', E.zoom > 1.4); };

// La fuerza se dibuja con púas: aparecen de golpe pasado el umbral y se aprietan al subir
const fi = $('#f'), fc = $('#f-dibujo'), fx = fc.getContext('2d'); let fv = .55, sucioF = true;
fi.oninput = () => { E.fuerza = fi.value / 100; W.postMessage({ t: 'fuerza', v: E.fuerza, toque: true }); sucioF = true; };
new ResizeObserver(() => { const r = fc.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1); fc.width = r.width * d; fc.height = r.height * d; sucioF = true; }).observe(fc);
let colV = '';
function pincel(dt) {
  const col = getComputedStyle(cuerpo).color; if (Math.abs(fv - E.fuerza) < .002 && !sucioF && col === colV) return; sucioF = false; colV = col; fv += (E.fuerza - fv) * Math.min(1, dt * 14);
  const w = fc.width, h = fc.height, b = h * .84; fx.clearRect(0, 0, w, h); fx.fillStyle = col; fx.globalAlpha = .4; fx.fillRect(0, b, w, Math.max(1, h * .02)); fx.globalAlpha = 1;
  fx.beginPath(); fx.moveTo(0, b); let x = 0; const X = fv * w, U = .3 * w; while (x < X) { const s = x / w, paso = h * (.30 - .16 * s), a = x < U ? h * .035 : h * (.2 + .56 * (s - .3) / .7), m = x + paso / 2; if (x + paso > X + 1) break; fx.quadraticCurveTo(m - paso * .1, b - a * .15, m, b - a); fx.quadraticCurveTo(m + paso * .1, b - a * .15, x + paso, b); x += paso; }
  fx.lineTo(x, b + h * .035); fx.lineTo(0, b + h * .035); fx.fill(); fx.beginPath(); fx.arc(Math.max(h * .09, Math.min(w - h * .09, X)), b, h * .09, 0, 7); fx.fill();
}

// ——— sonido y música ———
let ctx = null, son = null, mus = null; const audio = async () => { ctx ||= new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'interactive' }); if (ctx.state !== 'running') await ctx.resume(); return ctx; };
$('#b-sonido').onclick = async e => { const b = e.currentTarget; await audio(); son ||= new Sonido(ctx); const v = !son.on; son.activa(v); b.setAttribute('aria-pressed', v); };
// El sonido viene puesto: arranca con el primer toque o tecla, que es cuando el navegador deja.
for (const t of ['pointerup', 'touchend', 'keydown']) addEventListener(t, () => { if ($('#b-sonido').getAttribute('aria-pressed') === 'true') { ctx ||= new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'interactive' }); ctx.resume(); son ||= new Sonido(ctx); son.activa(true); }; }, true);
const pm = $('#p-musica'), bm = $('#b-musica'); const cierra = () => { pm.hidden = true; if (!mus?.modo) bm.setAttribute('aria-expanded', false); };
const paraMus = () => { mus?.para(); W.postMessage({ t: 'mus', v: { on: 0, g: 0, m: 0, a: 0 } }); bm.textContent = 'Música'; bm.setAttribute('aria-expanded', false); aviso.classList.remove('ver'); };
bm.onclick = () => { if (mus?.modo) return paraMus(); pm.hidden = !pm.hidden; bm.setAttribute('aria-expanded', !pm.hidden); if (!pm.hidden) $('#b-archivo').focus(); };
$('#b-archivo').onclick = () => $('#archivo').click();
$('#archivo').onchange = async e => { const f = e.target.files[0]; e.target.value = ''; if (f) tocaArchivo(f); };
async function tocaArchivo(f) { try { await audio(); mus ||= new Musica(ctx); await mus.archivo(f); cierra(); cuerpo.classList.add('tocado'); bm.textContent = 'Parar música'; bm.setAttribute('aria-expanded', true); di(f.name.replace(/\.[^.]+$/, '')); } catch (x) { console.error(x); paraMus(); di('No he podido leer ese archivo. Prueba con un MP3, M4A, WAV u OGG.', 4500); } }
$('#b-micro').onclick = async () => { try { await audio(); mus ||= new Musica(ctx); await mus.micro(); cierra(); cuerpo.classList.add('tocado'); bm.textContent = 'Apagar micrófono'; bm.setAttribute('aria-expanded', true); di('Micrófono encendido. Nada se graba ni se envía', 4500); } catch (x) { console.error(x); paraMus(); di(x.name === 'NotAllowedError' ? 'Sin permiso para el micrófono. Puedes darlo en los ajustes del navegador, o elegir una canción.' : 'No encuentro ningún micrófono. Puedes elegir una canción.', 5500); } };
addEventListener('dragover', e => e.preventDefault()); addEventListener('drop', e => { e.preventDefault(); const f = e.dataTransfer?.files[0]; if (f) tocaArchivo(f); });

// ——— foto y vídeo ———
const nombre = x => `puas-${E.escena}-${E.variante}.${x}`;
$('#b-foto').onclick = async e => { const b = e.currentTarget; if (E.parado || grab) return; b.disabled = true; E.parado = true; di('Revelando la foto…', 0); await new Promise(r => setTimeout(r, 60)); lz.style.visibility = 'visible';
  try { const f = await im.foto(movil ? 32 : 56, movil ? 2560 : 3840, p => { aviso.textContent = `Revelando la foto… ${Math.round(p * 100)} %`; }); descarga(f.blob, nombre('png')); di(`Foto guardada, ${f.w} × ${f.h}`); } catch (x) { console.error(x); di('No se ha podido hacer la foto a ese tamaño.', 4000); } E.parado = false; b.disabled = false; };
$('#b-bucle').onclick = async e => { const b = e.currentTarget; if (E.parado || grab) return; b.disabled = true; try { const r = await grabaBucle(lz, f => { grab = f; }, s => di(s, 0)); descarga(r.blob, nombre(r.ext)); di('Vídeo guardado: 6 segundos que enlazan sin salto', 3600); } catch (x) { console.error(x); di('Este navegador no sabe grabar vídeo del lienzo.', 4500); } grab = null; b.disabled = false; };

addEventListener('keydown', e => { if (e.target.matches('input') || e.metaKey || e.ctrlKey || e.altKey) return; const i = '1234'.indexOf(e.key); if (i >= 0) escena(['plato', 'columna', 'botella', 'duo'][i]); else if (e.key === 'f') $('#b-foto').click(); else if (e.key === 'v') $('#b-bucle').click(); else if (e.key === 'h') cuerpo.classList.toggle('limpio'); else if (e.key === 'Escape') cierra(); });
addEventListener('resize', () => im.talla()); document.addEventListener('visibilitychange', () => { ult = performance.now(); acum = 0; });

im.nivelar(q.has('calidad') ? +q.get('calidad') : movil ? 2 : 3); if (q.has('pasos')) pasos = +q.get('pasos');
if (q.get('variante')) { variante(q.get('variante')); im.var = structuredClone(VARIANTES[E.variante]); }
if (!movil) $('#pista').textContent = 'Pulsa y arrastra: el imán eres tú'; if (q.get('escena')) { E.escena = im.escena = q.get('escena'); marca($$('[data-escena]'), b => b.dataset.escena === E.escena); }
if (q.has('limpio')) cuerpo.classList.add('limpio'); if (q.has('zoom')) E.zoom = im.cam.zoom = +q.get('zoom');
if (q.has('fuerza')) { fi.value = q.get('fuerza') * 100; E.fuerza = +q.get('fuerza'); W.postMessage({ t: 'fuerza', v: E.fuerza }); }
if (q.has('avance')) veces = Math.round(q.get('avance') * 60);
if (q.has('t')) W.postMessage({ t: 'coreo', v: +q.get('t') });
window.__puas = { E, im, W, get dato() { return dato; }, get mus() { return mus; }, get son() { return son; }, get ctx() { return ctx; }, audio, get msF() { return msF; }, get pasos() { return pasos; }, tocaArchivo };
requestAnimationFrame(cuadro);
