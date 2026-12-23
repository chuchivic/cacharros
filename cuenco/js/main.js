// Arranque, cámara, sincronía y bucle. Nada de lo que ve la cámara sale de esta página.
import { Fluido, NIVELES } from './fluido.js';
import { Mundo } from './mundo.js';
import { Mano } from './mano.js';
import { Dibujo } from './dibujo.js';
import { Rastreador } from './rastreador.js';
import { Sensor, ejes } from './sensor.js';
import { Cinta } from './cinta.js';
import { Depura } from './depura.js';
import { demo } from './demo.js';
import { Sonido } from './sonido.js';
import { Reto } from './reto.js';
import { Peli, sePuede, descarga } from './peli.js';
import { rotaT, clamp, unit } from './util.js';

const $ = id => document.getElementById(id), Q = new URLSearchParams(location.search), DEBUG = Q.has('debug'), MANUAL = Q.has('manual'), tactil = matchMedia('(pointer:coarse)').matches;
// por fuente: nombre y ml/s (en la gota, ml de cada una)
const AGUA = [[['Cerrado', 0], ['Hilo', 14], ['Chorro', 42], ['A tope', 95]], [['Escampa', 0], ['Chispea', 8], ['Llueve', 26], ['Diluvia', 70]], [['Vacía', 0], ['Un poco', 28], ['Media', 60], ['De golpe', 120]], [['Ninguna', 0], ['Pequeña', 16], ['Grande', 36], ['Gigante', 70]]];
const M = { fase: 'portada', errores: [], fps: 60, ms: 0, msSim: 0, msDib: 0, caudal: 2, t: 0, nivel: 0, est: null, cam: { espejo: false, f: 1 }, captura: 0, pasos: 0, lento: 0 };
let dev, fl, mundo, dib, ras = null, cargando = null, flujo = null, cara = tactil ? 'environment' : 'user', ocupado = false, ultimo = 0, vez = 0, prof = null;
const video = $('cam'), sensor = new Sensor(), cinta = new Cinta(), volumen = [new Mano(), new Mano()], volVista = [new Mano(), new Mano()], depura = DEBUG ? new Depura() : null, sonido = new Sonido(), reto = new Reto(marca);
const error = m => { m = String(m); if (M.errores.length < 20) M.errores.push(m); console.error(m); };

function falla(titulo, texto) { $('tfallo').textContent = titulo; $('mfallo').textContent = texto; $('fallo').hidden = false; $('portada').hidden = true; $('barra').hidden = $('lado').hidden = true; }
function marca(num, txt, k = 0) { $('marca').hidden = num == null; if (num == null) return; if ($('mnum').textContent !== num) $('mnum').textContent = num; if ($('mtxt').textContent !== txt) $('mtxt').textContent = txt; $('mbar').style.transform = `scaleX(${clamp(k)})`; }
let pistaT = 0; function pista(t, s = 3) { if (t) $('pista').textContent = t; $('pista').classList.toggle('on', !!t); pistaT = t ? performance.now() + s * 1000 : 0; }

// Sin WebGPU no hay simulación: al menos, un vídeo de cómo se ve
function ensena() { const v = $('muestra'); v.src = './muestra.mp4'; v.hidden = false; v.play().catch(() => {}); }

// ---------- GPU ----------
async function gpu() {
  if (!navigator.gpu) return ensena(), falla('Este navegador no tiene WebGPU', 'Cuenco simula el agua en la tarjeta gráfica y sin WebGPU no puede funcionar. En Android usa Chrome al día; en iPhone y iPad hace falta iOS 26 o posterior; en ordenador, Chrome, Edge o Safari 26.'), false;
  const ad = await navigator.gpu.requestAdapter({ powerPreference: 'high-performance' }).catch(() => null); if (!ad) return ensena(), falla('WebGPU está, pero no arranca', 'El navegador reconoce WebGPU pero no encuentra una tarjeta gráfica compatible. Prueba a actualizarlo o a activar la aceleración por hardware en sus ajustes.'), false;
  dev = await ad.requestDevice({ requiredFeatures: ['timestamp-query'].filter(f => ad.features.has(f)) }); M.gpu = [ad.info?.vendor, ad.info?.architecture].filter(Boolean).join(' ');
  dev.addEventListener('uncapturederror', e => error('WebGPU: ' + e.error.message)); dev.lost.then(i => i.reason !== 'destroyed' && falla('Se ha perdido la tarjeta gráfica', 'Vuelve a cargar la página para seguir.'));
  if (dev.features.has('timestamp-query')) { const n = 4, T = { q: dev.createQuerySet({ type: 'timestamp', count: n }), r: dev.createBuffer({ size: n * 8, usage: GPUBufferUsage.QUERY_RESOLVE | GPUBufferUsage.COPY_SRC }), l: dev.createBuffer({ size: n * 8, usage: GPUBufferUsage.COPY_DST | GPUBufferUsage.MAP_READ }), libre: true }; prof = T; }
  return true;
}
// Elige el detalle midiendo: unos pasos con agua de verdad, y el nivel más fino que quepa en el presupuesto
async function calibra() {
  if (Q.has('nivel')) return clamp(+Q.get('nivel'), 0, NIVELES.length - 1); const k = 1, f = await Fluido.crea(dev, k, {}, error), m = new Mundo(f), v = new Mano(); v.pon(demo(0).J, 1); m.gota = 90; const ms = []; 
  for (let i = 0; i < 6; i++) { const n = m.prepara([{ id: 0, caps: v.caps, grupo: v.grupo, c: v.c }], 8.01 / 120), e = dev.createCommandEncoder(), t = performance.now(); f.codifica(e, n); dev.queue.submit([e.finish()]); await dev.queue.onSubmittedWorkDone(); if (i > 1) ms.push((performance.now() - t) / n); if (ms.at(-1) > 25) break; }
  f.destruye(); const c = Math.min(...ms), tope = 3.2; M.calibra = c; let r = 0; NIVELES.forEach((N, i) => { if (c * (NIVELES[k].h / N.h) ** 3 < tope) r = i; }); return Math.min(r, 3);
}
async function pon(nivel) { const f = await Fluido.crea(dev, nivel, { cpu: Q.has('cpu') }, error), viejo = fl; fl = f; M.nivel = nivel; mundo ? mundo.cambia(f) : mundo = new Mundo(f); viejo?.destruye(); }

// ---------- cámara ----------
async function abreCamara() {
  if (!navigator.mediaDevices?.getUserMedia) throw Object.assign(new Error('sin cámara'), { name: 'NotFoundError' }); flujo?.getTracks().forEach(t => t.stop());
  flujo = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: cara, width: { ideal: 1280 }, height: { ideal: 720 }, frameRate: { ideal: 30, max: 60 } } }); const a = flujo.getVideoTracks()[0].getSettings?.() || {};
  M.cam.espejo = a.facingMode ? a.facingMode === 'user' : cara === 'user'; ras?.cuantas(M.cam.espejo ? 2 : 1); video.srcObject = flujo; await video.play().catch(() => {}); if (!video.videoWidth) await new Promise(r => video.addEventListener('loadeddata', r, { once: true }));
  cinta.vacia(); mundo.ant = [null, null]; mundo.c = null; fl.vacia(); bombea(++vez); flujo.getVideoTracks()[0].addEventListener('ended', () => { if (!document.hidden) pista('La cámara se ha parado. Vuelve a cargar la página.', 60); });
}
function bombea(id) { const pide = f => video.requestVideoFrameCallback ? video.requestVideoFrameCallback(f) : requestAnimationFrame(t => f(t)); let ant = -1; const cb = (t, m) => { if (id !== vez) return; pide(cb); if (!m && video.currentTime === ant) return; ant = video.currentTime; fotograma(m); }; pide(cb); }
let chico = null, cx = null, envio = null, num = 0, tCap = 0;
function fotograma(meta) {
  const w = video.videoWidth, h = video.videoHeight; if (!w || video.readyState < 2 || document.hidden) return; const ts = performance.now(), hueco = Math.max(24, cinta.ret ? cinta.ret / 11 : 0); if (ts - tCap < hueco) return;      // el anillo de imágenes tiene que cubrir todo el retardo
  M.captura += ((ts - tCap || 33) - M.captura) * .1; tCap = ts; dib.video(w, h); M.cam.f = .77 * Math.max(w, h) / h;
  try { dib.sube(video, ts); } catch (e) { if (!M.rodeo) { M.rodeo = true; error('vídeo por lienzo: ' + e.message); } const c = M.lz ||= document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(video, 0, 0, w, h); dib.sube(c, ts); }
  if (!ras?.listo || ras.ocupado) return; const k = Math.min(1, 480 / Math.max(w, h)), a = Math.round(w * k), b = Math.round(h * k); if (!chico || chico.width !== a || chico.height !== b) { chico = typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(a, b) : Object.assign(document.createElement('canvas'), { width: a, height: b }); cx = chico.getContext('2d', { alpha: false }); }
  cx.drawImage(video, 0, 0, a, b); envio = { id: ++num, ts, real: meta?.captureTime || ts }; ras.ocupado = true; chico.transferToImageBitmap ? ras.envia(chico.transferToImageBitmap(), ts, num) : createImageBitmap(chico).then(x => ras.envia(x, ts, envio.id));
}
function alVer(r) {
  if (!envio || r.id !== envio.id) return; const { ts } = envio, ahora = performance.now(); cinta.latencia(ahora - ts); if (M.fase !== 'camara') return; const cam = { aspecto: dib.vw / dib.vh, f: M.cam.f, espejo: M.cam.espejo, arriba: sensor.arriba(M.cam.espejo) };
  const m = ras.manos(r, ts, cam); cinta.pon(ts, m); if (m.length) M.vista = ahora;
}
const precarga = f => { if (!ras) { ras = new Rastreador(); ras.quiere = cara === 'user' ? 2 : 1; } ras.alver = alVer; ras.prog = f || ras.prog; f?.(ras.p || 0); return cargando ||= ras.carga(p => { if (ras) { ras.p = p; ras.prog?.(p); } }); };

async function conCamara() {
  if (ocupado) return; ocupado = true; $('bcam').disabled = true; const s = sensor.empezar(); sonido.empezar();      // el permiso del sensor, dentro del toque
  try { await s; await abreCamara(); } catch (e) { console.warn(e); ocupado = false; $('bcam').disabled = false; sinCamara(); return pista(e.name === 'NotAllowedError' ? 'Sin permiso para la cámara no puedo ver tu mano. Aquí tienes una de mentira.' : e.name === 'NotFoundError' || e.name === 'OverconstrainedError' ? 'No encuentro ninguna cámara. Aquí tienes una mano de mentira.' : 'La cámara no arranca. Aquí tienes una mano de mentira.', 7); }
  M.fase = document.body.dataset.fase = 'camara'; $('bvolver').hidden = true; try { navigator.wakeLock?.request('screen').catch(() => {}); } catch {}
  if (!ras?.listo) { pista('Cargando el seguimiento de la mano…', 99); try { await precarga(p => M.fase === 'camara' && pista(p < 1 ? `Cargando el seguimiento de la mano… ${Math.round(p * 100)} %` : 'Preparando el seguimiento…', 99)); } catch (e) { error(e.message); cargando = null; ras = null; ocupado = false; $('bcam').disabled = false; sinCamara(); return pista('Este navegador no puede seguir la mano. Aquí tienes una de mentira.', 7); } }
  ocupado = false; $('bcam').disabled = false; M.vista = 0; pista('Enséñame la palma, como para coger agua', 6); sensor.mano = null;
  if (tactil) setTimeout(() => { if (M.fase === 'camara' && !sensor.vivo) pista('El navegador no me deja usar el sensor de inclinación. Arrastra el dedo hacia donde quieras que caiga el agua.', 8); }, 3500); $('bgira').hidden = (await navigator.mediaDevices.enumerateDevices().catch(() => [])).filter(d => d.kind === 'videoinput').length < 2;
}
function sinCamara() { vez++; flujo?.getTracks().forEach(t => t.stop()); flujo = null; cinta.vacia(); mundo.ant = [null, null]; M.fase = document.body.dataset.fase = 'demo'; $('bvolver').hidden = false; $('bgira').hidden = true; dib.video(M.ds[0], M.ds[1]); }
$('bcam').onclick = $('bvolver').onclick = conCamara; $('bsin').onclick = () => { sonido.empezar(); sinCamara(); };
$('bgira').onclick = async () => { if (ocupado) return; ocupado = true; const antes = cara; cara = cara === 'user' ? 'environment' : 'user'; try { await abreCamara(); } catch { cara = antes; try { await abreCamara(); } catch { sinCamara(); } } ocupado = false; };
function caudal(i, calla) { const [n] = AGUA[mundo.fuente][i]; M.caudal = i; $('ncaudal').textContent = n; $('puntos').childNodes.forEach((u, k) => u.className = k < i ? 'on' : ''); if (!calla) pista(n, 1.2); mundo.reloj = Math.min(mundo.reloj, .25); }
function fuente(i) { mundo.fuente = i; mundo.deuda = 0; mundo.reloj = .2; [...$('fuentes').children].forEach((b, k) => b.setAttribute('aria-pressed', k === i)); caudal(M.caudal || 2, true); }
[...$('fuentes').children].forEach((b, i) => b.onclick = () => fuente(i));
function estilo(c) { dib.cubitos = c; $('bestilo').setAttribute('aria-pressed', c); }
$('bestilo').onclick = () => { estilo(!dib.cubitos); pista(dib.cubitos ? 'Agua de cubitos' : 'Agua de verdad', 1.4); };
$('bsonido').onclick = () => { sonido.poner(!sonido.on); $('bsonido').setAttribute('aria-pressed', sonido.on); pista(sonido.on ? 'Con sonido' : 'Sin sonido', 1.4); };
$('breto').onclick = () => { if (reto.activo) return reto.para(); if (!M.caudal) caudal(2, true); reto.empieza(); pista(''); };
let peli = null, archivo = null;
$('bpeli').onclick = async () => {
  if (peli) return peli.para(); if (!sePuede()) return pista('Este navegador no sabe grabar vídeo.', 4); const B = $('bpeli');
  try { peli = new Peli($('lienzo'), sonido.on ? sonido.salida() : null, 6, s => $('cuenta').textContent = s || ''); B.classList.add('graba'); archivo = await peli.fin; const v = $('vpeli'); URL.revokeObjectURL(v.src); v.src = URL.createObjectURL(archivo); v.play().catch(() => {}); $('bguarda').textContent = tactil && navigator.canShare?.({ files: [archivo] }) ? 'Guardar o compartir' : 'Guardar'; $('visor').showModal(); }
  catch (e) { error('vídeo: ' + e.message); pista('No he podido grabar el vídeo.', 4); } peli = null; B.classList.remove('graba'); $('cuenta').textContent = '';
};
$('bguarda').onclick = async () => { if (tactil && navigator.canShare?.({ files: [archivo] })) try { return await navigator.share({ files: [archivo] }); } catch (e) { if (e.name === 'AbortError') return; } descarga(archivo); };
$('bcierra').onclick = () => $('visor').close(); $('visor').onclose = () => $('vpeli').pause();
$('bcaudal').onclick = () => caudal((M.caudal + 1) % 4); { let P = null; const L = $('lienzo'); L.addEventListener('pointerdown', e => { if (M.fase !== 'portada' && e.isPrimary) { P = { x: e.clientX, y: e.clientY, mueve: false }; L.setPointerCapture(e.pointerId); } });
  L.addEventListener('pointermove', e => { if (!P || !e.isPrimary) return; const dx = e.clientX - P.x, dy = e.clientY - P.y; if (!P.mueve && Math.hypot(dx, dy) < 14) return; P.mueve = true; P.x = e.clientX; P.y = e.clientY; if (M.fase === 'camara' && !sensor.vivo) sensor.arrastra(dx, dy, M.cam.espejo); });
  L.addEventListener('pointerup', e => { if (P && e.isPrimary && !P.mueve) caudal((M.caudal + 1) % 4); P = null; }); L.addEventListener('pointercancel', () => P = null); }

// ---------- bucle ----------
function avanza(dt, ahora) {
  M.t += dt; const falsa = M.fase !== 'camara'; let manos, vistas = null, q, espejo = false, focal = M.cam.f;
  if (falsa) {
    const D = demo(reto.activo ? 3 + Math.sin(M.t * .5) : M.t, M.guion), up = M.up || unit([0, .80, .60]); mundo.R = ejes(up); focal = 1.15; const ap = M.fase === 'portada', J = D.J.map(p => { const c = rotaT(mundo.R, p); return [c[0] + (ap && dib.W > dib.H ? 8 : M.dx || 0), c[1] + (ap && dib.W < dib.H ? 5 : -1), c[2] - (M.dist || 38)]; });
    manos = [{ id: 0, J, chir: 1, vida: 1 }]; volumen[0].brazo = 30; volumen[0].tumba = 1; volumen[0].pon(J, 1); q = null;
  } else { mundo.R = ejes(sensor.arriba(M.cam.espejo)); const t = cinta.toca(ahora); manos = cinta.en(t); q = dib.elige(t); vistas = q ? cinta.en(q.ts) : manos; espejo = M.cam.espejo; }
  const solido = (L, Vs) => L.map(m => { const V = Vs[m.id]; if (m.nueva) V.lado = 0; if (!falsa) { V.brazo = 5; V.tumba = .35; V.pon(m.J, m.chir, 1, m.vida, m.sep); } return { id: m.id, caps: V.caps, grupo: V.grupo, c: V.c, p: V.p }; });
  const vol = solido(manos, volumen), dvol = vistas ? solido(vistas, volVista) : vol, a = vol[0], b = a && dvol.find(v => v.id === a.id), des = b ? b.c.map((v, i) => v - a.c[i]) : [0, 0, 0];      // la simulación avanza seguida; la imagen, a los saltos de la cámara
  if (falsa) q = dib.falsa(vol, focal, ahora);
  if (!q) return;      // aún no ha llegado ninguna imagen
  // el chorro nace justo por encima de lo que se ve
  if (!vol.length) M.conMano = false; const E = dib.encuadre(focal), c = vol[0]?.c; if (c) { const U = mundo.R[1]; let s = 7; for (; s < 34; s += 1) { const z = -(c[2] + U[2] * s); if (z < 9 || (c[1] + U[1] * s) / z * E.fy > 1.12) break; } mundo.alto += (s - mundo.alto) * (M.conMano ? .05 : 1); M.conMano = true; const alcance = clamp(-c[2] / E.fy * 1.6 + 6, 18, 50); mundo.lim = { ymin: -alcance, ymax: 40, ancho: 45 }; }
  mundo.caudal = vol.length && (!reto.activo || reto.abierto) ? AGUA[mundo.fuente][reto.activo ? Math.max(M.caudal, 2) : M.caudal][1] * (!reto.activo && (M.fase === 'portada' || (falsa && !M.guion && mundo.fuente !== 3)) ? D0(M.t) : 1) : 0;
  const c0 = performance.now(), n = mundo.prepara(vol, dt, M.maxPasos || 6); M.pasos = n; const e = dev.createCommandEncoder(), tq = prof?.libre && n ? prof : null; if (n) fl.codifica(e, n, tq?.q);
  dib.pinta(e, { fl, mundo, manos: dvol, des, dt, q, focal, espejo, tw: tq?.q }); if (tq) { tq.libre = false; e.resolveQuerySet(tq.q, 0, 4, tq.r, 0); e.copyBufferToBuffer(tq.r, 0, tq.l, 0, 32); }
  dev.queue.submit([e.finish()]); if (n) fl.recoge(); peli?.copia(); M.cpu = (M.cpu || 0) * .9 + (performance.now() - c0) * .1;
  if (tq) tq.l.mapAsync(GPUMapMode.READ).then(() => { const v = new BigUint64Array(tq.l.getMappedRange()), a = Number(v[1] - v[0]) / 1e6, b = Number(v[3] - v[1]) / 1e6; tq.l.unmap(); tq.libre = true; if (a > 0 && a < 1e4) M.msSim += (a / n - M.msSim) * .1; if (b > 0 && b < 1e4) M.msDib += (b - M.msDib) * .1; }).catch(() => {});
  sonido.paso(dt, { caudal: mundo.caudal, fuente: mundo.fuente, ml: fl.est.mlMano || 0, vm: mundo.vmano, caidas: mundo.gotas.caidas, cae: mundo.cae, hay: !!vol.length }); reto.paso(dt, vol.length ? fl.est.mlMano || 0 : 0, !!vol.length);
  if (!falsa && !ocupado) { if (!manos.length && performance.now() - (M.vista || 0) > 2500 && !pistaT && ras?.listo) pista('Enséñame la palma, como para coger agua', 3); }
  depura?.pinta({ M, fl, mundo, dib, manos: vistas || manos, vol: dvol, cinta, ras, sensor, falsa });
}
const D0 = t => t % 9 < 6 ? 1 : 0;
function tic(t) {
  requestAnimationFrame(tic); if (document.hidden) return; const real = clamp((t - ultimo) / 1000 || .016, .001, .25); ultimo = t; M.fps += (1 / Math.max(real, .001) - M.fps) * .05; if (pistaT && t > pistaT) pista('');
  dib.tam(); avanza(Math.min(real, .05), performance.now()); ritmo(real);
}
// Si no llega a 30 fotogramas: primero menos nitidez, luego celdas más grandes. Si sobra, al revés (solo la nitidez, que no vacía la mano)
function ritmo(dt) {
  if (Q.has('nivel') || M.cambiando) return; M.lento = clamp(M.lento + (dt > .030 ? dt : dt < .021 ? -dt * .5 : -dt * .1), -6, 1.6);
  if (M.lento >= 1.6) { M.lento = 0; if (dib.dpr > 1.3) { dib.dpr = Math.max(1.25, dib.dpr * .8); dib.tam(dib.dpr); } else if (M.nivel > 0) { M.cambiando = true; pon(M.nivel - 1).then(() => M.cambiando = false); } else if (dib.dpr > .8) { dib.dpr *= .85; dib.tam(dib.dpr); } else M.maxPasos = 4; }
}
addEventListener('visibilitychange', () => { ultimo = performance.now(); if (sonido.ctx) document.hidden ? sonido.ctx.suspend() : sonido.on && sonido.ctx.resume(); if (!document.hidden && video.srcObject) video.play().catch(() => {}); });

(async () => {
  if (!await gpu()) return; dib = await Dibujo.crea(dev, $('lienzo'), error); if (Q.has('dpr')) dib.tam(+Q.get('dpr')); const v = innerWidth > innerHeight; M.ds = v ? [1280, 720] : [720, 1280]; if (Q.has('ds')) M.ds = Q.get('ds').split('x').map(Number); dib.video(...M.ds);
  M.nivel = await calibra(); await pon(M.nivel); fuente(0); pista(''); $('depura').hidden = !DEBUG; if (DEBUG) depura.une(dib);
  if (!MANUAL) { ultimo = performance.now(); requestAnimationFrame(tic); if (!navigator.connection?.saveData) setTimeout(() => precarga().catch(() => { cargando = null; ras = null; }), 1500); }
  if (DEBUG || MANUAL) window.cuenco = { M, fuente, caudal, estilo, reto, sonido, dev, get fl() { return fl; }, mundo, dib, cinta, sensor, volumen, avanza, conCamara, sinCamara, precarga, get ras() { return ras; }, pon };
  document.body.dataset.listo = 1;
})().catch(e => { error(e.stack || e); falla('No ha podido arrancar', String(e.message || e)); });
