import { T, prepararTaller, soltar, Muelle, lim, mezcla, paso, malla } from './taller.js';
import { Ventana, EJE_COMODO, TARJETA, esTactil, esIPhone, esIOS, memoria } from './ventana.js';
import { Seguimiento } from './seguimiento.js';
import { Calidad } from './calidad.js';
import { Pared } from './pared.js';
import { Sonido } from './sonido.js';
import { Depuracion } from './depuracion.js';

const $ = s => document.querySelector(s), params = new URLSearchParams(location.search);
const MUNDOS = [['caja', 'Caja'], ['teatrillo', 'Teatrillo'], ['acuario', 'Acuario'], ['pozo', 'Pozo']];
const modulos = {}; const traer = i => modulos[i] ||= import(`./mundos/${MUNDOS[i][0]}.js`);

let renderer;
try { renderer = new T.WebGLRenderer({ canvas: $('#lienzo'), antialias: true, powerPreference: 'high-performance', stencil: false }); }
catch { document.body.classList.add('sin3d'); throw Error('Sin WebGL2'); }
renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFShadowMap; renderer.toneMapping = T.ACESFilmicToneMapping; renderer.autoClear = false;
prepararTaller(renderer);

const ventana = new Ventana(), seg = new Seguimiento(ventana), calidad = new Calidad(), pared = new Pared(), sonido = new Sonido(), cam = new T.PerspectiveCamera();
const app = { fase: 'portada', i: lim((+params.get('mundo') || 1) - 1, 0, 3), mundo: null, modo: null, atencion: 0, grabando: false };
const depu = params.has('debug') ? new Depuracion({ seg, calidad, ventana, app, renderer }) : null;

// ───────── tamaño y proyección
let pendienteRehacer = 0;
function medir() {
  const a = ventana.W / ventana.H; ventana.medir();
  renderer.setPixelRatio(calidad.dpr); renderer.setSize(ventana.w, ventana.h, false);
  pared.medir(ventana.W, ventana.H);
  if (app.mundo && Math.abs(ventana.W / ventana.H / a - 1) > .015) pendienteRehacer = performance.now() + 180;   // al girar llegan varios resize seguidos
  colocarTexto();
}
const alCambiar = () => { if (innerWidth !== ventana.w || innerHeight !== ventana.h) medir(); else ventana.medir(); };
addEventListener('resize', alCambiar); addEventListener('orientationchange', () => { alCambiar(); setTimeout(alCambiar, 350); }); screen.orientation?.addEventListener?.('change', alCambiar);
function colocarTexto() { const pie = (ventana.H/2 + pared.caja.y0) / ventana.H * ventana.h; document.documentElement.style.setProperty('--pie', Math.round(pie) + 'px'); }

// ───────── mundos
async function montar(i) {
  const mod = await traer(i); const viejo = app.mundo;
  const m = mod.crear({ W: ventana.W, H: ventana.H, sombraMapa: calidad.sombraMapa, renderer });
  app.mundo = m; app.i = i; app.forma = ventana.W / ventana.H; if (viejo) soltar(viejo.esc);
  sonido.mundo(MUNDOS[i][0], m.fuentes); mundoVisto = null;
  document.querySelectorAll('#mundos button').forEach((b, k) => b.setAttribute('aria-current', k === i));
  try { await renderer.compileAsync(m.esc, cam); } catch {}
  return m;
}
let mundoVisto = null, tabique = null;
// Un tabique cruza el hueco, detrás se cambia el mundo y sale por el otro lado.
function cambiar(dir, destino = (app.i + dir + 4) % 4) {
  if (tabique || app.fase !== 'mundo') return;
  sonido.suena('tabique'); tabique = { dir, x: -dir * (ventana.W + 3), fase: 'entra', t: 0 };
  tabique.listo = new Promise(r => tabique.tapado = r).then(() => montar(destino)).then(() => { tabique.fase = 'sale'; tabique.t = 0; rotulo(MUNDOS[destino][1], destino); sonido.suena('tabique'); }).catch(e => { console.error(e); tabique.fase = 'sale'; tabique.t = 0; });
  pared.poner('lisa', tabique.x);
}
function moverPared(dt) {
  if (!tabique) return; const f = tabique, L = ventana.W + 3; f.t += dt;
  if (f.fase === 'entra') { const k = paso(0, .42, f.t); pared.poner(f.modo || 'lisa', -f.dir * L * (1 - k)); if (k >= 1) { f.fase = 'tapa'; f.tapado(); } }
  else if (f.fase === 'sale') { const k = Math.min(1, f.t / .85), e = k*k*k*(k*(6*k - 15) + 10); pared.poner(f.modo || 'lisa', f.dir * L * e); if (k >= 1) { tabique = null; pared.poner('lisa', L * 2); f.fin?.(); } }
}

// ───────── posición de los ojos: persona, dedo o balanceo
const ojoCm = { x: 0, y: 0, z: EJE_COMODO() }, ojo = { x: 0, y: 0, z: 30 };
let pesoCara = 0, seguido = null, ultDedo = -1e9; const dedo = { x: 0, y: 0, z: 1 }, suave = { x: new Muelle(0, 9), y: new Muelle(0, 9), z: new Muelle(1, 7) }; let pesoDedo = 0;
const fija = params.get('vista')?.split(',').map(Number);       // ?vista=x,y,z en cm, para capturas y pruebas
let tIdle = 0;
function mirada(ahora, dt) {
  const zc = EJE_COMODO(); tIdle += dt;
  // balanceo: una curva lenta que no se repite a la vista
  const amp = app.fase === 'portada' ? .30 : .42;
  let x = Math.sin(tIdle * .52) * amp * zc, y = (.05 + Math.sin(tIdle * .37 + 1) * .22) * zc, z = zc * (1 - .13 * Math.sin(tIdle * .23));
  const reciente = ahora - ultDedo < (app.modo === 'dedo' ? 9000 : 2500);
  pesoDedo += ((reciente ? 1 : 0) - pesoDedo) * (1 - Math.exp(-dt * (reciente ? 5 : .9)));
  const dx = suave.x.a(dedo.x, dt), dy = suave.y.a(dedo.y, dt), dz = suave.z.a(dedo.z, dt), kd = pesoDedo*pesoDedo*(3 - 2*pesoDedo);
  x = mezcla(x, dx * zc, kd); y = mezcla(y, dy * zc, kd); z = mezcla(z, dz * zc, kd);
  const hay = seg.hayCara; if (hay) seguido = seg.leer(ahora, Math.min(40, 1.3 * 1000 / Math.max(30, calidad.fps)));
  // al perder la cara se espera un momento con la última vista; al recuperarla, se vuelve sin tirón
  if (hay) app.perdida = ahora; const activa = hay || (seguido && ahora - app.perdida < (app.grabando ? 2500 : 600));
  pesoCara = lim(pesoCara + dt * (activa ? 1/.9 : -1/2.2), 0, 1); if (!pesoCara) seguido = null;
  if (seguido) { const k = pesoCara*pesoCara*pesoCara*(pesoCara*(6*pesoCara - 15) + 10); x = mezcla(x, seguido[0], k); y = mezcla(y, seguido[1], k); z = mezcla(z, seguido[2], k); }
  app.atencion = Math.max(pesoCara, reciente ? 1 : 0);
  if (fija) [x, y, z] = fija;
  z = Math.max(z, 7); ojoCm.x = lim(x, -z*2.4, z*2.4); ojoCm.y = lim(y, -z*2.4, z*2.4); ojoCm.z = z;
  const e = ventana.escala; ojo.x = ojoCm.x / e; ojo.y = ojoCm.y / e; ojo.z = ojoCm.z / e;
}

// ───────── bucle
let antes = 0, asoma = 0; const luz = new Muelle(0, 5);
function cuadro() {
  requestAnimationFrame(cuadro);
  const ahora = performance.now(), dtR = ahora - antes; antes = ahora; const dt = Math.min(.05, dtR / 1000); if (document.hidden) return;
  if (pendienteRehacer && ahora > pendienteRehacer && !tabique) { pendienteRehacer = 0; if (Math.abs(ventana.W/ventana.H/app.forma - 1) > .015) montar(app.i); }
  mirada(ahora, dt); moverPared(dt);
  asoma += ((tabique || app.fase === 'portada' || app.fase === 'espera' ? 0 : 1) - asoma) * (1 - Math.exp(-dt * (tabique ? 9 : 1.6)));
  const m = app.mundo, c = { dt, t: ahora / 1000, ojo, ventana, atencion: app.atencion, asoma, luz: luz.a(!m ? 0 : app.fase === 'portada' ? 1.35 : 1, dt), suena, seguido: pesoCara > .5 };
  ventana.proyectar(cam, ojo);
  renderer.setClearColor(0x000000, 1); renderer.clear();
  if (alinear.activo) alinear.dibujar();
  else {
    if (m) { m.actualizar(c); renderer.toneMappingExposure = m.expo || 1; renderer.render(m.esc, cam); }
    if (pared.visible) { renderer.toneMappingExposure = 1; renderer.shadowMap.needsUpdate = true; renderer.render(pared.esc, cam); }
  }
  if (m) sonido.escuchar(ojo, ventana, dt);
  const js = performance.now() - ahora; if (calidad.anotar(dtR, js)) { renderer.setPixelRatio(calidad.dpr); renderer.setSize(ventana.w, ventana.h, false); }
  depu?.cuadro(ahora, dtR, js, ojoCm);
}
function suena(tipo, op) { sonido.suena(tipo, op); }

// ───────── interfaz
const cuerpo = document.body.classList; let tPista = 0, tMenu = 0;
function pista(txt, s = 5) { const p = $('#pista'); p.textContent = txt; p.classList.add('ve'); clearTimeout(tPista); tPista = setTimeout(() => p.classList.remove('ve'), s * 1000); }
function rotulo(n) { const r = $('#rotulo'); r.textContent = n; r.classList.add('ve'); clearTimeout(r.t); r.t = setTimeout(() => r.classList.remove('ve'), 1900); }
function menu(ve) { clearTimeout(tMenu); cuerpo.toggle('menu', ve); if (ve) tMenu = setTimeout(() => menu(false), 5000); }
function fase(f) { app.fase = f; document.body.dataset.fase = f; document.querySelector('meta[name=theme-color]').content = f === 'mundo' ? '#000000' : '#1b3796'; }
function panel(id) { document.querySelectorAll('.panel').forEach(p => p.hidden = p.id !== id); cuerpo.toggle('conpanel', !!id); if (id) { menu(false); $('#' + id).querySelector('button,input')?.focus({ preventScroll: true }); } }

async function pantallaCompleta() {
  if (params.has('ventana') || navigator.standalone || !esTactil) return;
  const d = document.documentElement; try { await (d.requestFullscreen?.({ navigationUI: 'hide' }) ?? d.webkitRequestFullscreen?.()); } catch {}
}
let cerrojo; const despierta = async () => { try { cerrojo = await navigator.wakeLock?.request('screen'); } catch {} };
document.addEventListener('visibilitychange', () => { if (!document.hidden && app.fase === 'mundo') { despierta(); sonido.reanudar(); if (app.modo === 'cara' && seg.video.paused) seg.video.play().catch(() => {}); } else sonido.pausar(); });

const MOTIVOS = { NotAllowedError: 'Sin permiso de cámara', NotFoundError: 'No encuentro ninguna cámara', NotReadableError: 'Otra aplicación está usando la cámara', OverconstrainedError: 'La cámara no es compatible' };
const comoDedo = () => esTactil ? 'Arrastra para asomarte. Un golpe rápido hacia un lado cambia de mundo.' : 'Mueve el ratón para asomarte y usa la rueda para acercarte. Las flechas cambian de mundo.';
async function abrir(conCamara) {
  if (app.fase !== 'portada') return;
  $('#abrir').disabled = $('#sincamara').disabled = true; sonido.abrir(); pantallaCompleta(); despierta();
  let aviso = '';
  if (conCamara) {
    try { $('#abrir').textContent = 'Esperando permiso…'; seg.preparar().catch(() => {}); await seg.abrirCamara(); app.modo = 'cara'; }
    catch (e) { app.modo = 'dedo'; aviso = (MOTIVOS[e.name] || 'La cámara no responde') + '. '; }
  } else app.modo = 'dedo';
  if (app.modo === 'cara') {
    const arranque = seg.empezar().catch(e => { seg.parar(); app.modo = 'dedo'; seg.fallo = String(e.message || e); aviso = 'El seguimiento no funciona en este navegador. '; });
    if (!ventana.calibrada && !params.has('sinajuste')) { fase('ajuste'); await tarjeta.pedir(); }
    fase('espera'); const aun = setTimeout(() => $('#carga').classList.add('ve'), 250); await arranque; clearTimeout(aun); $('#carga').classList.remove('ve');
  }
  while (!app.mundo) await new Promise(r => setTimeout(r, 60));
  fase('mundo'); panel(null); sonido.suena('tabique');
  if (params.has('directo')) { pared.poner('lisa', 999); asoma = 1; } else tabique = { dir: 1, fase: 'sale', t: 0, modo: 'calada' };
  setTimeout(() => pista(app.modo === 'dedo' ? aviso + comoDedo() : 'Mueve la cabeza. Con un ojo cerrado, engaña todavía más.', aviso ? 8 : 5.5), 900);
}
$('#abrir').onclick = () => abrir(true); $('#sincamara').onclick = () => abrir(false);
if (!esTactil) $('#sincamara').textContent = 'Sin cámara, con el ratón';
seg.addEventListener('fin', () => { if (app.modo === 'cara') { app.modo = 'dedo'; pista('La cámara se ha cortado. ' + comoDedo(), 7); } });

// gestos: con cámara, deslizar cambia de mundo; sin ella, arrastrar asoma y un golpe rápido cambia
const dedos = new Map(); let gesto = null;
const zona = $('#lienzo');
zona.addEventListener('pointerdown', e => { if (app.fase !== 'mundo') return; try { zona.setPointerCapture(e.pointerId); } catch {} dedos.set(e.pointerId, e); if (dedos.size === 1) gesto = { x: e.clientX, y: e.clientY, t: performance.now(), dx: dedo.x, dy: dedo.y, max: 0, raton: e.pointerType === 'mouse' }; else if (gesto) gesto.varios = true; });
addEventListener('pointermove', e => {
  if (app.fase === 'mundo' && alinear.activo) { if (dedos.has(e.pointerId)) { const p = dedos.get(e.pointerId); alinear.mover(e.clientX - p.clientX, e.clientY - p.clientY); dedos.set(e.pointerId, e); } return; }
  if (e.pointerType === 'mouse' && (app.modo === 'dedo' || app.fase === 'portada')) { dedo.x = (e.clientX / innerWidth - .5) * 1.5; dedo.y = -(e.clientY / innerHeight - .5) * 1.25; ultDedo = performance.now(); if (app.fase === 'mundo' && !cuerpo.contains('menu') && gesto === null && e.clientY > innerHeight - 90) menu(true); }
  if (!gesto || !dedos.has(e.pointerId)) return;
  const dx = e.clientX - gesto.x, dy = e.clientY - gesto.y; gesto.max = Math.max(gesto.max, Math.hypot(dx, dy));
  if (!gesto.raton && app.modo === 'dedo' && !gesto.varios) { const k = 1.9 / Math.min(innerWidth, innerHeight); dedo.x = lim(gesto.dx + dx * k, -1.05, 1.05); dedo.y = lim(gesto.dy - dy * k, -1.05, 1.05); ultDedo = performance.now(); }
});
const suelta = e => {
  if (!dedos.delete(e.pointerId) || !gesto || dedos.size) return; const g = gesto, dx = e.clientX - g.x, dy = e.clientY - g.y, dt = performance.now() - g.t; gesto = null;
  if (alinear.activo || e.type === 'pointercancel') return;
  const lateral = Math.abs(dx) > 55 && Math.abs(dx) > 1.6 * Math.abs(dy), rapido = Math.abs(dx) / dt > .55 && dt < 420;
  if (lateral && (app.modo === 'cara' || g.raton ? dt < 1200 : rapido)) { if (app.modo === 'dedo' && !g.raton) { dedo.x = g.dx; dedo.y = g.dy; } cambiar(Math.sign(dx), (app.i - Math.sign(dx) + 4) % 4); }
  else if (g.max < 12) { if (!app.grabando) menu(!cuerpo.contains('menu')); app.mundo?.toque?.({ suena, x: (e.clientX / innerWidth - .5) * ventana.W, y: -(e.clientY / innerHeight - .5) * ventana.H, ojo }); }
};
addEventListener('pointerup', suelta); addEventListener('pointercancel', suelta);
zona.addEventListener('wheel', e => { e.preventDefault(); dedo.z = lim(dedo.z * Math.exp(e.deltaY * .001), .45, 1.8); ultDedo = performance.now(); }, { passive: false });
let pinza = 0; addEventListener('touchmove', e => { if (e.touches.length === 2 && app.modo === 'dedo') { const d = Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY); if (pinza) { dedo.z = lim(dedo.z * pinza / d, .45, 1.8); ultDedo = performance.now(); } pinza = d; } }, { passive: true }); addEventListener('touchend', () => pinza = 0);
for (const n of ['gesturestart', 'dblclick', 'contextmenu']) addEventListener(n, e => e.preventDefault());
addEventListener('keydown', e => {
  if (app.fase !== 'mundo') return; if (e.key === 'Escape') { if (alinear.activo || app.grabando) grabacion.salir(); panel(null); menu(false); }
  if (cuerpo.contains('conpanel') || e.target.matches?.('input')) return;
  if (e.key === 'ArrowRight') cambiar(-1, (app.i + 1) % 4); else if (e.key === 'ArrowLeft') cambiar(1, (app.i + 3) % 4); else if (/^[1-4]$/.test(e.key) && +e.key - 1 !== app.i) cambiar(+e.key - 1 > app.i ? -1 : 1, +e.key - 1); else if (e.key === 'm' || e.key === 'Tab') menu(true);
});
MUNDOS.forEach(([, n], i) => { const b = document.createElement('button'); b.textContent = n; b.onclick = () => { if (i !== app.i) cambiar(i > app.i ? -1 : 1, i); menu(true); }; $('#mundos').append(b); });
$('#bsonido').onclick = e => { const on = sonido.alternar(); e.currentTarget.textContent = on ? 'Silenciar' : 'Activar sonido'; menu(true); };
$('#bajustes').onclick = () => { ajustes.abrir(); }; $('#bgrabar').onclick = () => grabacion.abrir();
$('#bcamara').onclick = async () => { menu(false); if (app.modo === 'cara') { seg.parar(); app.modo = 'dedo'; ultDedo = performance.now(); pista('Cámara apagada. ' + comoDedo(), 6); } else { try { await seg.abrirCamara(); await seg.empezar(); app.modo = 'cara'; pista('Cámara encendida. Nada sale de tu aparato.', 4); } catch (e) { pista((MOTIVOS[e.name] || 'La cámara no responde') + '. ' + comoDedo(), 7); } } };
new MutationObserver(() => { $('#bcamara').textContent = app.modo === 'cara' ? 'Apagar cámara' : 'Usar cámara'; $('#bgrabar').hidden = app.modo !== 'cara'; $('#privado').textContent = app.modo === 'cara' ? 'Cámara en uso. Las imágenes se procesan aquí y no salen de tu aparato.' : 'La cámara está apagada.'; }).observe(document.body, { attributes: true, attributeFilter: ['class', 'data-fase'] });

// ───────── ajuste con una tarjeta
const tarjeta = {
  pedir() { return new Promise(r => { this.fin = r; panel('ptarjeta'); this.px = ventana.pxCm; this.pintar(); }); },
  pintar() {
    const dib = $('#dibujo'), de_pie = innerHeight > innerWidth; const max = Math.min((innerWidth - 40) / (de_pie ? TARJETA.alto : TARJETA.ancho), (innerHeight - 40) / (de_pie ? TARJETA.ancho : TARJETA.alto));
    this.px = lim(this.px, 24, Math.min(max, 110)); dib.style.width = (de_pie ? TARJETA.alto : TARJETA.ancho) * this.px + 'px'; dib.style.height = (de_pie ? TARJETA.ancho : TARJETA.alto) * this.px + 'px'; dib.classList.toggle('depie', de_pie);
  },
  cerrar(guardar) { if (guardar) ventana.calibrar(this.px); medir(); panel(null); this.fin?.(); this.fin = null; },
};
{ const d = $('#dibujo'); let a = null; d.addEventListener('pointerdown', e => { d.setPointerCapture(e.pointerId); const r = d.getBoundingClientRect(); a = { cx: r.left, cy: r.top, d: Math.hypot(e.clientX - r.left, e.clientY - r.top), px: tarjeta.px }; });
  d.addEventListener('pointermove', e => { if (a) { tarjeta.px = a.px * Math.hypot(e.clientX - a.cx, e.clientY - a.cy) / a.d; tarjeta.pintar(); } }); d.addEventListener('pointerup', () => a = null); d.addEventListener('pointercancel', () => a = null);
  $('#tmenos').onclick = () => { tarjeta.px *= .99; tarjeta.pintar(); }; $('#tmas').onclick = () => { tarjeta.px *= 1.01; tarjeta.pintar(); };
  $('#tlisto').onclick = () => tarjeta.cerrar(true); $('#tsaltar').onclick = () => tarjeta.cerrar(false); addEventListener('resize', () => { if (!$('#ptarjeta').hidden) tarjeta.pintar(); }); }

// ───────── ajustes finos
const ajustes = {
  abrir() { panel('pajustes'); this.pintar(); },
  pintar() { document.querySelectorAll('#lados button').forEach(b => b.setAttribute('aria-pressed', b.dataset.lado === ventana.lado)); $('#afolio').disabled = !seg.hayCara; const c = seguido ? `Ahora calculo ${Math.round(seguido[2])} cm hasta tus ojos.` : 'Ahora mismo no veo tu cara.'; $('#adist').textContent = c; if (!$('#pajustes').hidden) setTimeout(() => this.pintar(), 400); },
};
document.querySelectorAll('#lados button').forEach(b => b.onclick = () => { ventana.ponerLado(b.dataset.lado); ajustes.pintar(); });
$('#atarjeta').onclick = async () => { await tarjeta.pedir(); }; $('#acerrar').onclick = () => panel(null);
$('#afolio').onclick = () => { if (!seg.cruda) return; ventana.ponerFocal(lim(ventana.focal * 29.7 / seg.filtro.ejes[2].x, .4, 1.6)); seg.filtro.reiniciar(); panel(null); pista('Distancia ajustada.', 2.5); };

// ───────── grabar con otro móvil
const alinear = {
  activo: false,
  montar() {
    this.esc = new T.Scene(); this.esc.background = new T.Color(0x05070d); const an = (r, g, z, c, padre = this.esc) => malla(new T.RingGeometry(r - g, r, 72), new T.MeshBasicMaterial({ color: c, toneMapped: false }), { p: [0, 0, z], padre, sombra: 0 });
    this.F = 24; an(2.4, .16, 0, 0xffffff); this.fondo = an(2.4, .16, -this.F, 0xffc23d); this.punto = malla(new T.CircleGeometry(.32, 32), this.fondo.material, { p: [0, 0, -this.F], padre: this.esc, sombra: 0 });
    for (let i = 1; i < 6; i++) an(4.9, .02, -this.F * i / 5, 0x39476b);
    for (const [w, h, x, y] of [[1.2, .05, 0, 0], [.05, 1.2, 0, 0]]) malla(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }), { p: [x, y, 0], padre: this.esc, sombra: 0 });
  },
  mover(dx, dy) { const k = (ojo.z + this.F) / this.F / ventana.pxCm, o = seg.grabar; if (!o) return; o.x = lim(o.x + dx * k, -30, 30); o.y = lim(o.y - dy * k, -40, 40); },
  dibujar() { renderer.toneMappingExposure = 1; renderer.render(this.esc, cam); },
};
const grabacion = {
  abrir() { panel('pgrabar'); },
  alinear() { panel(null); seg.grabar = memoria.lee('grabar') || { x: 0, y: -13, z: 3 }; seg.filtro.reiniciar(); app.grabando = true; if (!alinear.esc) alinear.montar(); alinear.activo = true; cuerpo.add('alineando'); },
  empezar() { alinear.activo = false; cuerpo.remove('alineando'); memoria.guarda('grabar', seg.grabar); let n = 3; const r = $('#cuenta'); r.hidden = false; const s = () => { if (n) { r.textContent = n--; sonido.suena('tic', { fuerza: 1 }); setTimeout(s, 1000); } else r.hidden = true; }; s(); },
  salir() { alinear.activo = false; cuerpo.remove('alineando'); app.grabando = false; seg.grabar = null; seg.ejes = null; seg.filtro.reiniciar(); pista('Vuelvo a seguir tus ojos.', 3); },
};
$('#galinear').onclick = () => grabacion.alinear(); $('#gcerrar').onclick = () => panel(null); $('#gempezar').onclick = () => grabacion.empezar(); $('#gsalir').onclick = () => grabacion.salir();
// en grabación, mantener pulsado dos segundos termina: ningún botón en el plano
let largo; zona.addEventListener('pointerdown', () => { if (app.grabando && !alinear.activo) largo = setTimeout(() => grabacion.salir(), 1600); }); addEventListener('pointerup', () => clearTimeout(largo));

// ───────── arranque
medir(); fase('portada'); requestAnimationFrame(cuadro);
montar(app.i).then(() => { document.body.classList.add('listo'); }).catch(e => { console.error(e); $('#carga').textContent = 'No se ha podido dibujar el mundo en este navegador.'; $('#carga').classList.add('ve'); });
document.fonts?.ready.then(colocarTexto);
if (esIPhone && !navigator.standalone) $('#casa').hidden = false;
// mientras lees la portada, el modelo ya va bajando (son archivos de esta misma web)
const antelar = () => navigator.connection?.saveData || seg.preparar().catch(() => {}); (window.requestIdleCallback || setTimeout)(antelar, { timeout: 2500 });
// para pruebas: adelanta el mundo sin dibujarlo
const avanzar = s => { mirada(performance.now(), .001); for (let i = 0; i < s * 30; i++) app.mundo.actualizar({ dt: 1/30, t: i/30, ojo, ventana, atencion: 1, asoma: 1, luz: 1 }); };
window.hueco = { avanzar, app, seg, ventana, calidad, cambiar, ojoCm, ojo, sonido, renderer, abrir, grabacion, alinear, dedo };
