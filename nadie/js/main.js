import { cargarModelo, Deformador } from './cabeza.js'; import { Gesto, FORMAS } from './gesto.js'; import { Carne } from './carne.js'; import { Escena } from './escena.js'; import { uLuz } from './luz.js';
import { Vida } from './vida.js'; import { Captura } from './captura.js'; import { Calidad } from './calidad.js'; import { Interprete } from './interprete.js'; import { PERSONAS, estiloDe } from './personas.js'; import { Grabadora, MAXIMO } from './grabar.js'; import { COLORES } from './bicho.js';

const $ = id => document.getElementById(id), op = new URLSearchParams(location.search), cuerpo = document.body, fase = f => { cuerpo.dataset.fase = f; }, enFase = (...f) => f.includes(cuerpo.dataset.fase);
const lim = (x, a, b) => Math.min(b, Math.max(a, x)), pide = (u, como) => fetch(new URL('../modelo/' + u, import.meta.url)).then(r => { if (!r.ok) throw Error(u); return r[como](); });
let aoAhora, m, def, gesto, carne, E, vida, cal, depura, prueba, tuya, quien, atado, tAviso;
const cap = new Captura(), demo = new Interprete();
const avisar = (t, ms = 5000) => { clearTimeout(tAviso); if (!t) { cuerpo.classList.remove('avisa'); return; } $('aviso').textContent = t; cuerpo.classList.add('avisa'); if (ms) tAviso = setTimeout(() => cuerpo.classList.remove('avisa'), ms); };

// ── Calibración: diez segundos. Nadie hace el gesto y tú lo copias; después, al revés ──
const forma = (o, h = 0, ab = 1) => { const w = new Float64Array(FORMAS.length); for (const k in o) for (const n of [k, k + '_L', k + '_R']) { const i = FORMAS.indexOf(n); if (i >= 0) w[i] = o[k]; } return { w, ab, abre: h, h: [1, .97, .97, .8, .8, .5, .5].map(x => x * h) }; };
const PASOS = [
  { g: 'neutra', orden: 'Mírame, con la cara tranquila.', dur: 2600, ini: 700 },
  { g: 'sonrisa', orden: 'Sonríe como sonríes tú.', dur: 1950, ini: 550, f: forma({ mouthSmile: .72, cheekSquint: .4, mouthUpperUp: .12 }, .28) },
  { g: 'cejas', orden: 'Sube las cejas.', dur: 1750, ini: 450, f: forma({ browInnerUp: .8, browOuterUp: .85 }) },
  { g: 'ojos', orden: 'Cierra los ojos un segundo.', dur: 1950, ini: 450, f: forma({}, 0, 0) },
  { g: 'boca', orden: 'Abre la boca.', dur: 1750, ini: 450, f: forma({ jawOpen: .62 }, 1.9) },
];
const TOTAL = PASOS.reduce((s, p) => s + p.dur, 0);
class Calibracion {
  constructor() { this.k = 0; this.t = 0; this.hecho = 0; this.mu = {}; this.ver = 0; this.sinCara = 0; this.quieto = 0; this.pon(); }
  get paso() { return PASOS[this.k]; }
  pon() { $('orden').textContent = this.paso.orden; vida.forzado = this.paso.f || forma({}); }
  muestra(x) {
    this.ver = performance.now(); if (this.paso.g === 'neutra') { const b = x.bs || {}; x.tenso = Math.max(((b.mouthSmileLeft || 0) + (b.mouthSmileRight || 0)) / 2 - .06, (b.jawOpen || 0) * 1.6 - .05, (b.browInnerUp || 0) * .6 - .1, (b.mouthPucker || 0) * .5 - .2); this.tenso = x.tenso > .22; }
    if (this.t > this.paso.ini && !(this.paso.g === 'neutra' && this.tenso && this.quieto < 6000)) (this.mu[this.paso.g] ||= []).push(x);
  }
  avanza(dt) {
    if (performance.now() - this.ver > 400) { this.sinCara += dt; if (this.sinCara > 1500) $('orden').textContent = 'No te veo. Ponte de frente, con luz en la cara.'; return; }   // sin cara, el tiempo no corre
    if (this.sinCara > 1500) $('orden').textContent = this.paso.orden; this.sinCara = 0;
    // a mucha gente se le escapa la risa: con la cara movida la neutra no vale y el tiempo espera
    if (this.paso.g === 'neutra' && this.tenso && this.quieto < 6000) { this.quieto += dt; if (this.quieto > 700) $('orden').textContent = 'Sin sonreír. La boca cerrada, la cara tranquila.'; return; } this.t += dt; $('linea').firstElementChild.style.transform = `scaleX(${Math.min(1, (this.hecho + this.t) / TOTAL)})`;
    if (this.t < this.paso.dur) return; if (this.k === 0 && (this.mu.neutra?.length || 0) < 6) { this.t = this.paso.ini; return; }
    this.hecho += this.paso.dur; this.t = 0; if (++this.k >= PASOS.length) { this.k--; this.fin(); } else this.pon();
  }
  fin() {
    if (!this.mu.neutra?.length) return; { const n = this.mu.neutra.sort((a, b) => a.tenso - b.tenso); n.length = Math.max(Math.min(6, n.length), Math.ceil(n.length * .75)); } tuya = this.mu; this.acepta = gesto.calibrar(tuya); vida.olvidar(); vida.giro.empezar(); vida.forzado = null; cal = null; fase('espejo'); $('bcamara').disabled = false;
    prueba?.empezar();
    if (depura) depura.cal = `neutra ${this.mu.neutra.length} · válidos: ${this.acepta.join(', ') || 'ninguno'}`; const falta = ['sonrisa', 'cejas', 'boca'].filter(g => this.mu[g] && !this.acepta.includes(g)); if (falta.length === 3 && Object.keys(this.mu).length > 1) avisar('No he visto tus gestos. Toca la pantalla para calibrar otra vez.', 7000);
  }
}
const calibrar = () => { pararGrabacion(false); prueba?.parar(); if (prueba) { prueba.f = []; prueba.lista = false; } avisar(''); menu(false); vida.modo = 'espejo'; cal = new Calibracion(); fase('calibrando'); };
$('bsaltar').onclick = () => { if (!cal) return; if (cal.mu.neutra?.length > 3) cal.fin(); else avisar('Necesito verte un momento antes de saltar.', 3000); };

cap.addEventListener('cara', ({ detail: x }) => {
  retardo += (performance.now() - x.t - retardo) * (retardo ? .05 : 1); if (cal) return cal.muestra(x); if (!enFase('espejo') || !gesto.neutro) return; const t0 = performance.now(), s = gesto.procesar(x); vida.dato(s, performance.now()); depura?.dato(x, s, performance.now() - t0);
});
cap.addEventListener('fin', () => { salir(); avisar('La cámara se ha desconectado.'); });

// ── Entrar y salir ──
let bloqueo; const despierta = async () => { try { bloqueo = await navigator.wakeLock?.request('screen'); } catch {} };
async function camara() {
  const b = $('bcamara'); b.disabled = true; fase('preparando'); b.textContent = 'Preparando…'; avisar('');
  try { const listo = cap.preparar(); listo.catch(() => {}); await cap.abrir(); await listo; await cap.empezar(); despierta(); calibrar(); }
  catch (e) { console.warn('Nadie:', e.name, e.message); cap.cerrar(); fase('portada'); avisar({ NotAllowedError: 'No hay permiso para usar la cámara. Puedes darlo en los ajustes del navegador o probar sin cámara.', NotFoundError: 'No encuentro ninguna cámara. Puedes probar sin ella.', NotReadableError: 'Otra aplicación está usando la cámara. Ciérrala y vuelve a intentarlo.' }[e.name] || 'No se ha podido preparar la captura. Recarga la página o prueba sin cámara.', 9000); }
  b.disabled = false; b.textContent = 'Encender la cámara';
}
let t0Demo = 0; async function verDemo() { avisar(''); $('bdemo').disabled = true; try { await demo.cargar(); vida.olvidar(); vida.modo = 'espejo'; vida.giro.empezar(); t0Demo = performance.now(); fase('demo'); avisar('Interpretación grabada.', 3000); } catch { avisar('No se ha podido cargar la interpretación.'); } $('bdemo').disabled = false; }
function salir() { pararGrabacion(false); cap.cerrar(); cal = null; vida.forzado = null; vida.olvidar(); vida.modo = 'espera'; gesto.neutro = null; prueba?.parar(); bloqueo?.release?.().catch(() => {}); menu(false); avisar(''); fase('portada'); }
$('bcamara').onclick = camara; $('bdemo').onclick = verDemo; $('bsalir').onclick = salir; $('bcalibrar').onclick = () => enFase('demo') ? camara() : calibrar();

// ── Otra cara: el bicho o una de las dos personas. Hereda tu calibración: es la misma cara tuya, puesta en otra ──
const esBicho = id => !!estiloDe(id).bicho, viste = id => { cuerpo.classList.toggle('barro', esBicho(id)); vida.giro.barro = esBicho(id); if (cali) { cali.holgura = esBicho(id) ? 1.9 : 1; cali.t.length = 0; cali.techo = 0; } if (esBicho(id)) E.bicho.color(color); };
const traer = async id => { const b = esBicho(id), [mod, ao] = await Promise.all([cargarModelo(b ? '' : id), b ? null : pide((id && id + '/') + 'oclusion.bin', 'arrayBuffer')]), d = new Deformador(mod), g = new Gesto(d, atado), c = new Carne(d, g); return [mod, d, g, c, ao && new Uint8Array(ao), b]; };
let cambiando = false; async function cambiar() {
  if (cambiando || cal || enFase('cargando', 'preparando')) return; cambiando = true; menu(false); const id = PERSONAS[(PERSONAS.findIndex(p => p.id === quien) + 1) % PERSONAS.length].id;
  try {
    const nueva = traer(id); nueva.catch(() => {}); cuerpo.classList.add('cambia'); await new Promise(r => setTimeout(r, 420)); const n = await nueva; if (!cal) {
      if (gesto.neutro && tuya) n[2].calibrar(tuya); const modo = vida.modo; [m, def, gesto, carne, aoAhora] = n; E.poner(...n); const giro = vida.giro; vida = new Vida(m, carne); vida.modo = modo; vida.giro = giro; if (depura) depura.vida = vida; quien = id; vida.giro.empezar(); viste(id); if (!esBicho(id) && !E.que) E.material('piel'); try { localStorage.setItem('nadie.cara', id); } catch {} }
  } catch (e) { console.warn('Nadie:', e.message); avisar('No se ha podido cargar la otra cara.'); }
  cuerpo.classList.remove('cambia'); cambiando = false;
}
$('bpersona').onclick = $('botra').onclick = cambiar;

// ── Piel, porcelana o bronce ──
const MATERIAS = ['piel', 'porcelana', 'bronce'], marca = que => { for (const b of document.querySelectorAll('[data-materia]')) b.setAttribute('aria-pressed', b.dataset.materia === que); };
async function materia(que) { if (cambiando || E.que === que || (!E.que && que === 'piel')) return; cambiando = true; menu(true); marca(que); cuerpo.classList.add('cambia'); await new Promise(r => setTimeout(r, 420)); E.material(que); try { localStorage.setItem('nadie.materia', que); } catch {} cuerpo.classList.remove('cambia'); cambiando = false; }
for (const b of document.querySelectorAll('[data-materia]')) b.onclick = () => materia(b.dataset.materia);

// ── Los colores de la plastilina ──
let color = 'mostaza', cali; const pinta = que => { color = que; for (const b of document.querySelectorAll('[data-color]')) b.setAttribute('aria-pressed', b.dataset.color === que); E.bicho?.color(que); };
for (const b of document.querySelectorAll('[data-color]')) b.onclick = () => { pinta(b.dataset.color); menu(true); try { localStorage.setItem('nadie.color', color); } catch {} };

// ── El giro se puede quitar ──
const soloEspejo = v => { vida.giro.activo = !v; if (v) vida.giro.toques = 0; $('besp').setAttribute('aria-pressed', v); }; $('besp').onclick = () => { const v = vida.giro.activo; soloEspejo(v); try { localStorage.setItem('nadie.espejo', v ? 1 : 0); } catch {} menu(true); };

// ── Grabar ──
let grab, toma, retardo = 0; const url = () => { if (toma?.url) URL.revokeObjectURL(toma.url); toma = null; };
async function grabar() {
  if (grab?.activa || cal) return; menu(false); avisar(''); grab ||= new Grabadora($('lienzo')); $('bgrabar').disabled = true;
  try { const voz = await grab.empezar(enFase('espejo') ? retardo + (E.bicho ? 55 : 25) : 0); if (!enFase('espejo', 'demo')) { await grab.parar(); return; } cuerpo.classList.add('graba'); if (!voz) avisar('Sin micrófono: el vídeo saldrá sin voz.', 3500); } catch (e) { console.warn('Nadie:', e.message); avisar('Este navegador no puede grabar el vídeo.'); } finally { $('bgrabar').disabled = false; }
}
async function pararGrabacion(ver = true) {
  if (!grab?.activa) return; cuerpo.classList.remove('graba'); const f = await grab.parar(); if (!ver) return; if (!f) { avisar('No se ha podido guardar el vídeo.'); return; }
  url(); toma = { f, url: URL.createObjectURL(f) }; const v = $('toma').querySelector('video'); v.src = toma.url; v.play().catch(() => {}); $('bguardar').href = toma.url; $('bguardar').download = f.name; $('bcompartir').hidden = !navigator.canShare?.({ files: [f] }); cuerpo.classList.add('toma'); $($('bcompartir').hidden ? 'bguardar' : 'bcompartir').focus({ preventScroll: true });
}
const cierraToma = () => { const v = $('toma').querySelector('video'); v.pause(); v.removeAttribute('src'); v.load(); cuerpo.classList.remove('toma'); url(); };
$('bgrabar').onclick = grabar; $('bparar').onclick = () => pararGrabacion(); $('bborrar').onclick = cierraToma; $('bcompartir').onclick = () => navigator.share({ files: [toma.f] }).catch(e => { if (e.name !== 'AbortError') avisar('No se ha podido compartir. Prueba a guardarlo.'); });

// ── Pistas: que la luz se mueve y que el bicho se toca lo enseña él. Una vez por visita, tres visitas como mucho, y nunca más en cuanto lo haces tú ──
const sabe = { luz: 0, barro: 0 }; try { Object.assign(sabe, JSON.parse(localStorage.getItem('nadie.sabe'))); } catch {} const apunta = (k, n) => { if (sabe[k] >= n) return; sabe[k] = n; try { localStorage.setItem('nadie.sabe', JSON.stringify(sabe)); } catch {} };
const pista = { t: 0, luz: false, barro: false, va: 0, x: 0, q: null }, quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
function pistas(dt) {
  if (pista.x) { pista.x += dt; const x = pista.x / 2.8; pista.va = x < 1 && !tocando ? Math.sin(x * Math.PI * 2) * Math.sin(x * Math.PI) * .7 : 0; if (x >= 1) pista.x = 0; }
  if (pista.q) { const B = E.bicho; if (!B || B.tira.q !== pista.q) pista.q = null; else { pista.tq += dt; if (pista.tq < .75) { const f = pista.tq / .75; B.tirar([-2.6*f, .9*f, 1.2*f]); } else { B.soltar(); pista.q = null; } } }
  if (!enFase('espejo', 'demo')) { pista.t = 0; return; } if (tocando || cambiando || grab?.activa || ['menu', 'avisa', 'toma'].some(c => cuerpo.classList.contains(c))) return; pista.t += dt;
  if (pista.t > 5 && !pista.luz && sabe.luz < 3) { pista.luz = true; pista.t = 0; apunta('luz', sabe.luz + 1); if (!quieto) pista.x = .001; avisar('Arrastra el fondo para mover la luz.', 3600); }
  else if (pista.t > 7 && E.bicho && !pista.barro && sabe.barro < 3) { pista.barro = true; pista.t = 0; apunta('barro', sabe.barro + 1); if (!quieto) { E.bicho.pellizcar({ que: 'nariz', rep: [0, 0, 0] }); pista.q = E.bicho.tira.q; pista.tq = 0; } avisar('Es de plastilina: puedes tirar de él.', 3600); }
}

// ── Un toque enseña el menú; arrastrar mueve la luz, o estira la plastilina si la has cogido ──
let tMenu; const menu = v => { clearTimeout(tMenu); if (v) { cuerpo.classList.remove('avisa'); $('bcalibrar').textContent = enFase('demo') ? 'Encender la cámara' : 'Calibrar otra vez'; $('bsalir').textContent = enFase('demo') ? 'Volver' : 'Apagar la cámara'; $('bgrabar').hidden = !Grabadora.puede(); tMenu = setTimeout(() => menu(false), 7000); } cuerpo.classList.toggle('menu', v); };
{ const c = $('lienzo'); let p = null, tCursor = 0; const suelta = () => { tocando = false; c.style.cursor = ''; if (p?.barro) { E.bicho?.soltar(!p.mov); } if (p && !p.mov && enFase('espejo', 'demo')) menu(!cuerpo.classList.contains('menu')); p = null; };
  c.addEventListener('pointerdown', e => { if (p) return; tocando = true; p = { id: e.pointerId, x: e.clientX, y: e.clientY, mov: false }; if (E?.bicho && !cal) { const r = E.rayo(p.x, p.y), g = E.bicho.coger(r.o, r.d); if (g) { p.barro = r.px * g.t; p.x0 = p.x; p.y0 = p.y; E.bicho.pellizcar(g); } } c.setPointerCapture(e.pointerId); });
  c.addEventListener('pointermove', e => { if (!p && e.pointerType === 'mouse' && E?.bicho && !cal && e.timeStamp - tCursor > 90) { tCursor = e.timeStamp; const r = E.rayo(e.clientX, e.clientY); c.style.cursor = E.bicho.coger(r.o, r.d) ? 'grab' : ''; } if (!p || e.pointerId !== p.id) return; const dx = e.clientX - p.x, dy = e.clientY - p.y; if (!p.mov && Math.hypot(dx, dy) < 7) return; if (!p.mov) { apunta(p.barro ? 'barro' : 'luz', 9); if (p.barro) c.style.cursor = 'grabbing'; } p.mov = true; if (p.barro) { E.bicho?.tirar([(p.x0 - e.clientX) * p.barro, (p.y0 - e.clientY) * p.barro, 0]); return; } p.x = e.clientX; p.y = e.clientY; const k = 3.2 / Math.min(innerWidth, innerHeight); mueveLuz(-dx * k, -dy * k); });   // la imagen es un espejo: la x va al revés
  c.addEventListener('pointerup', suelta); c.addEventListener('pointercancel', () => { if (p?.barro) E.bicho?.soltar(); tocando = false; c.style.cursor = ''; p = null; }); }
let tocando = false; const meta = { az: -.58, el: .40 }, mueveLuz = (a, b) => { meta.az = lim(meta.az + a, -1.75, 1.75); meta.el = lim(meta.el + b, -.55, 1.25); };
addEventListener('keydown', e => { const d = { ArrowLeft: [.08, 0], ArrowRight: [-.08, 0], ArrowUp: [0, .08], ArrowDown: [0, -.08] }[e.key]; if (d) { mueveLuz(...d); e.preventDefault(); } });

// ── Arranque y bucle ──
async function arrancar() {
  const gl = document.createElement('canvas').getContext('webgl2'); if (!gl) { cuerpo.classList.add('sin3d'); return; } gl.getExtension('WEBGL_lose_context')?.loseContext();
  quien = op.get('persona'); if (quien === null) try { quien = localStorage.getItem('nadie.cara'); } catch {} if (!PERSONAS.some(p => p.id === quien)) quien = 'bicho';
  atado = await pide('puntos.json', 'json'); const n = await traer(quien); [m, def, gesto, carne, aoAhora] = n; E = new Escena($('lienzo'), ...n); vida = new Vida(m, carne);
  { let q = op.get('materia'), e = op.get('giro'); try { q ??= localStorage.getItem('nadie.materia'); e ??= localStorage.getItem('nadie.espejo') === '1' ? '0' : null; } catch {} if (MATERIAS.includes(q) && q !== 'piel') { E.que = q; if (!E.bicho) E.material(q); marca(q); } { let c = op.get('color'); try { c ??= localStorage.getItem('nadie.color'); } catch {} pinta(COLORES[c] ? c : 'mostaza'); } if (e === 'ya') { vida.giro.prisa = 8; vida.giro.empezar(); } soloEspejo(e === '0'); }
  $('lienzo').addEventListener('webglcontextlost', e => e.preventDefault()); $('lienzo').addEventListener('webglcontextrestored', () => { E.rehacer(m, def, gesto, carne, aoAhora, esBicho(quien)); if (E.bicho) E.bicho.color(color); mide(); });   // la piel se hornea en la tarjeta gráfica: si el sistema la vacía, se hornea otra vez
  cali = new Calidad(); viste(quien); const mide = () => { cali.aplicar(E, innerWidth, innerHeight); E.encuadrar(); }; mide(); addEventListener('resize', mide);
  if (op.has('prueba')) { const { Prueba } = await import('./prueba.js'); prueba = new Prueba(cap, () => cal ? 'cal ' + cal.paso.g + (cal.t > cal.paso.ini ? '' : ' ini') : null); }
  if (op.has('debug')) { const { Depura } = await import('./depuracion.js'); depura = new Depura(cap, cali, vida); depura.E = E; window.nadie = { E, get vida() { return vida; }, get gesto() { return gesto; }, get quien() { return quien; }, cap, cali, demo, prueba, get cal() { return cal; }, get grab() { return grab; }, get toma() { return toma; }, get retardo() { return retardo; }, t: v => { t0Demo = performance.now() - v*1000; } }; }
  let ant = performance.now(), dibujo = true; const cuadro = () => {
    requestAnimationFrame(cuadro); const t = performance.now(), ms = t - ant; ant = t; if (document.hidden) return; if (cal) cal.avanza(Math.min(ms, 200)); if (enFase('demo')) vida.dato(demo.en((t - t0Demo) / 1000), t);
    const k = 1 - Math.exp(-ms / 70); pistas(Math.min(ms, 100) / 1000); E.luz.az += (meta.az + pista.va - E.luz.az) * k; E.luz.el += (meta.el - E.luz.el) * k;
    { const p = enFase('portada', 'preparando', 'cargando'), x = E.enc, q = 1 - Math.exp(-ms / 420), bajo = innerHeight < 520 && innerWidth > innerHeight; x.sube += ((p ? (bajo ? 0 : .3) : cal ? .1 : .02) - x.sube) * q; x.d += ((p && !bajo ? (innerWidth > innerHeight ? 1.42 : 1.16) : E.bicho ? (innerWidth > innerHeight ? 1.1 : 1.02) : 1) - x.d) * q; x.y = E.bicho ? (innerWidth > innerHeight ? .4 : -.9) : -.6; x.x += ((p && bajo ? -13.5 : 0) - x.x) * q; }   // la portada deja sitio al texto
    const e = vida.paso(t, ms / 1000, E.cam.position, uLuz); const antes = dibujo; dibujo = E.dibujar(e, t); if (grab?.activa) { if (dibujo) grab.cuadro(); const s = grab.segundos | 0; $('bparar').lastElementChild.textContent = `0:${String(s).padStart(2, '0')}`; if (s >= MAXIMO) pararGrabacion(); } if (dibujo) depura?.cuadro(e, t); if (antes && cali.anotar(ms, performance.now() - t)) mide();
    if (!arrancado) { arrancado = true; cuerpo.classList.add('lista'); fase('portada'); }
  }; let arrancado = false; cuadro();
}
document.addEventListener('visibilitychange', () => { if (!document.hidden && enFase('espejo')) despierta(); });
arrancar().catch(e => { console.error(e); fase('portada'); avisar('No se ha podido cargar la cabeza. Recarga la página.', 0); $('bcamara').disabled = $('bdemo').disabled = true; });
