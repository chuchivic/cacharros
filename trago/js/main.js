import { Vaso } from './vaso.js';
import { LIQUIDOS } from './liquidos.js';
import { Dibujo } from './dibujo.js';
import { Sensor, anguloPantalla, esIOS } from './sensor.js';
import { Boca } from './boca.js';
import { Sonido } from './sonido.js';
import { Calidad } from './calidad.js';
import { Depuracion } from './depuracion.js';
import { corta, suave } from './util.js';

const $ = s => document.querySelector(s), par = new URLSearchParams(location.search), G = 981, lienzo = $('#lienzo'), tactil = matchMedia('(pointer: coarse)').matches;
const PARED = .052, BASE = .15;
let dib; try { dib = new Dibujo(lienzo); } catch (e) { console.error(e); document.documentElement.classList.add('sin3d'); throw e; }

const cal = new Calidad(Math.min(devicePixelRatio || 1, 2)), sen = new Sensor(), boca = new Boca(), son = new Sonido(), dbg = par.has('debug') ? new Depuracion() : null;
const app = { fase: 'portada', i: corta((+par.get('liquido') || 1) - 1, 0, 5), modo: 'reposo', t: 0, cambio: null, empuje: 0, reto: null, beberT: 0, texto: 1, cubre: 1 };
// la mano de mentira: el vaso sigue al ratón con su inercia
const mano = { x: 0, y: 0, a: 0, vx: 0, vy: 0, va: 0, tx: 0, ty: 0, ta: 0, ax: 0, ay: 0 };
let vaso, V = {}, tam = {};

// ---- Colocación. En el móvil el vaso es la pantalla; en el ordenador, un vaso en medio ----
function medidas() {
  const iw = innerWidth, ih = innerHeight, giro = ((anguloPantalla() - sen.base) % 360 + 360) % 360, W = giro % 180 ? ih : iw, H = giro % 180 ? iw : ih;
  const suelto = app.modo !== 'sensor' && !(app.fase === 'portada' && tactil && H > W), lleno = !suelto && H > W * 1.15;
  let ancho, asp; if (lleno) { ancho = W / (1 + 2 * PARED); asp = corta((H * .955 - BASE * ancho - seguro.arriba * .6) / ancho, 1.2, 2.25); } else { asp = 1.62; ancho = Math.min(H * (tactil ? .72 : .74) / (asp + BASE), W * (tactil ? .74 : .5)); }
  return { iw, ih, W, H, giro, lleno, ancho, asp };
}
const seguro = { arriba: 0 }; { const e = document.createElement('div'); e.style.cssText = 'position:fixed;top:0;height:env(safe-area-inset-top);visibility:hidden'; document.body.append(e); seguro.arriba = e.offsetHeight; e.remove(); }
const cmVaso = m => m.lleno && Math.min(m.W, m.H) > 600 ? 13 : 8.5;

function ajustar(forzar) {
  const m = medidas(); const antes = tam; tam = m;
  // El lienzo está clavado al aparato: si el sistema gira la página, él gira al revés
  lienzo.style.width = m.W + 'px'; lienzo.style.height = m.H + 'px'; lienzo.style.transform = `translate(-50%,-50%) rotate(${-m.giro}deg)`;
  const w = Math.round(m.W * cal.dpr), h = Math.round(m.H * cal.dpr); if (forzar || w !== dib.w || h !== dib.h) dib.medir(w, h, Math.min(1, 3.4 * cal.n / (m.ancho * cal.dpr)));
  if (vaso) { // cambios pequeños (barras del navegador): el vaso encoge un poco. Cambios de forma: se rehace el borde y el líquido sigue
    const d = Math.abs(m.asp / vaso.f.aspecto - 1); if (m.lleno && d < .14 && antes.lleno) { m.ancho = Math.min(m.W / (1 + 2 * PARED), (m.H * .955) / (vaso.f.aspecto + BASE)); m.asp = vaso.f.aspecto; } else if (d > .01) { vaso.reformar(m.asp, cmVaso(m)); }
  }
}
function colocar() {
  const m = tam, W = m.ancho, c = Math.cos(mano.a), s = Math.sin(mano.a), H = m.H, asp = vaso.f.aspecto; let ox, oy;
  // (px, py): dónde cae el centro del vaso, en píxeles con la y hacia arriba
  const alto = (asp + BASE) * W; if (m.lleno) { ox = m.W / 2; oy = alto / 2; } else { ox = m.W / 2 + mano.x; oy = H * .15 + alto / 2 + mano.y; }
  const gx = .5, gy = (asp - BASE) / 2; V.asp = asp; V.escX = W / m.W; V.t = app.t; V.marco = m.lleno ? 0 : 1;
  V.g2c = [c * W / m.W, -s * W / m.W, s * W / H, c * W / H]; V.g2co = [(ox - (c * gx - s * gy) * W) / m.W, (oy - (s * gx + c * gy) * W) / H];
  V.c2g = [c * m.W / W, s * H / W, -s * m.W / W, c * H / W]; const [a, b] = V.g2co; V.c2go = [-(V.c2g[0] * a + V.c2g[1] * b), -(V.c2g[2] * a + V.c2g[3] * b)];
  V.texX = .5; V.anchoTexto = m.lleno ? .98 : 1.5; V.texY = m.lleno ? (BASE + asp * .56) * W / H : .15 + (BASE + asp * .56) * W / H; V.video = app.fase === 'vaso' ? boca.imagen : null;
  const f = vaso.fuerza, p = V.paralaje ||= [0, 0]; p[0] += (corta(f[0] / G, -1, 1) - p[0]) * .15; p[1] += (corta(f[2] / G, -1, 1) - p[1]) * .15;
}
const aVaso = (cx, cy) => { const t = tam.giro * Math.PI / 180, c = Math.cos(t), s = Math.sin(t), x = cx - tam.iw / 2, y = cy - tam.ih / 2, X = (x * c - y * s) / tam.W + .5, Y = .5 - (x * s + y * c) / tam.H; return [V.c2g[0] * X + V.c2g[1] * Y + V.c2go[0], V.c2g[2] * X + V.c2g[3] * Y + V.c2go[1]]; };

// ---- Textos ----
let tPista; const pista = (t, s = 4) => { const p = $('#pista'); clearTimeout(tPista); if (!t) return p.classList.remove('on'); p.textContent = t; p.classList.add('on'); tPista = setTimeout(() => p.classList.remove('on'), s * 1000); };
const dicho = new Set(), unaVez = (k, t, s) => { if (dicho.has(k)) return; dicho.add(k); pista(t, s); };
const vibra = p => { if (navigator.vibrate && app.fase === 'vaso') { const t = performance.now(); if (t - (vibra.t || 0) > 55) { vibra.t = t; try { navigator.vibrate(p); } catch { } } } };

const COLORES = ['#8fd0e2', '#e29a26', '#d98312', '#c5ccd4', '#ff5a1e', '#e8cf4e'];
LIQUIDOS.forEach((L, i) => { const b = document.createElement('button'); b.setAttribute('aria-label', L.nombre); b.innerHTML = '<i></i>'; b.firstChild.style.setProperty('--c', COLORES[i]); b.onclick = () => cambiar(i, i > app.i ? 1 : -1); $('#puntos').append(b); });
function vestir() { const L = LIQUIDOS[app.i], r = document.documentElement.style, osc = L.tipo === 1 || L.tipo === 3 || L.tipo === 4; r.setProperty('--tinta', L.luz.texto); r.setProperty('--papel', osc ? '#1c1512' : '#f6fafb'); const c = L.luz.borde.map(v => Math.round(Math.pow(Math.min(1, v), 1 / 2.2) * 255)); $('meta[name=theme-color]').content = document.body.style.background = `rgb(${c})`; [...$('#puntos').children].forEach((b, i) => b.setAttribute('aria-current', i === app.i)); }
function cambiar(i, dir = 1) { i = (i + LIQUIDOS.length) % LIQUIDOS.length; if (i === app.i || app.cambio || app.fase !== 'vaso') return; app.cambio = { i, dir }; terminarReto(); actividad(); }
function hacerCambio() { const { i, dir } = app.cambio; dib.cambiar(dir); app.i = i; app.cambio = null; vaso.soltar(); vaso.llenando = 0; vaso.sorbo = 0; vaso.poner(LIQUIDOS[i]); vestir(); dib.rotulo(LIQUIDOS[i].letras, V); app.texto = 1; app.tTexto = app.t; app.empuje = dir * .34; vibra(10); }

let tQuieto; const actividad = () => { document.body.classList.remove('quieto'); clearTimeout(tQuieto); tQuieto = setTimeout(() => document.body.classList.add('quieto'), 5000); };

// ---- Dedo y ratón ----
const ptr = new Map(); let principal = null;
const dentroLiquido = g => { const f = vaso.f, i = 1 + g[0] * f.n | 0, j = 1 + g[1] * f.n | 0; return g[0] > 0 && g[0] < 1 && g[1] > 0 && g[1] < f.aspecto && f.den[j * f.S + i] > .3; };
const dentroVaso = g => g[0] > -.06 && g[0] < 1.06 && g[1] > -.16 && g[1] < vaso.f.aspecto + .05;
lienzo.addEventListener('pointerdown', e => {
  if (app.fase !== 'vaso') return; try { lienzo.setPointerCapture(e.pointerId); } catch { } son.empezar(); actividad(); cerrarHojas(); const g = aVaso(e.clientX, e.clientY), sueltoM = app.modo === 'raton'; if (principal) return;
  const p = principal = { id: e.pointerId, x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY, t0: performance.now(), te: e.timeStamp, g, mov: 0, uso: !sueltoM ? 'dedo' : !dentroVaso(g) ? 'pasar' : e.pointerType === 'mouse' || !dentroLiquido(g) ? 'vaso' : 'dedo' };
  if (p.uso === 'dedo') vaso.tocar(g[0], g[1]); else if (e.pointerType === 'mouse') vaso.soltar(); if (p.uso === 'vaso') { p.mx = mano.tx; p.my = mano.ty; p.ma = mano.ta; lienzo.classList.add('agarrado'); }
});
lienzo.addEventListener('pointermove', e => {
  if (app.fase !== 'vaso') return; const g = aVaso(e.clientX, e.clientY), p = principal; if (!p) { if (e.pointerType === 'mouse' && app.modo === 'raton') { if (dentroVaso(g) && g[1] < vaso.f.aspecto && g[0] > 0 && g[0] < 1 && g[1] > 0) vaso.tocar(g[0], g[1]); else vaso.soltar(); } return; }
  if (p.id !== e.pointerId) return; p.x = e.clientX; p.y = e.clientY; p.g = g; p.mov = Math.max(p.mov, Math.hypot(p.x - p.x0, p.y - p.y0)); if (vaso.llenando) { vaso.chorroX = g[0]; return; }
  if (p.uso === 'dedo') vaso.tocar(g[0], g[1]);
  if (p.uso === 'vaso') { const dx = p.x - p.x0, dy = p.y - p.y0, W = tam.ancho; mano.ta = corta(p.ma - dx / (W * 1.05), -2.9, 2.9); mano.tx = corta(p.mx + dx * .42, -tam.W * .42, tam.W * .42); mano.ty = corta(p.my - dy * .8, -tam.H * .12, tam.H * .3); }
});
const suelta = e => {
  const p = principal; if (!p || p.id !== e.pointerId) return; principal = null; lienzo.classList.remove('agarrado'); vaso.soltar(); if (vaso.llenando) { vaso.llenando = 0; return; } mano.tx = mano.ty = mano.ta = 0;
  // un golpe rápido y horizontal cambia de vaso; moverse despacio solo remueve
  const t = giroDe(p.x - p.x0, p.y - p.y0), dt = e.timeStamp - p.te; if (e.type === 'pointerup' && p.uso !== 'vaso' && dt < 420 && Math.abs(t[0]) > Math.min(110, tam.W * .2) && Math.abs(t[0]) > 1.8 * Math.abs(t[1])) cambiar(app.i + (t[0] < 0 ? 1 : -1), t[0] < 0 ? 1 : -1);
};
const giroDe = (x, y) => { const t = tam.giro * Math.PI / 180, c = Math.cos(t), s = Math.sin(t); return [x * c - y * s, x * s + y * c]; };
lienzo.addEventListener('pointerup', suelta); lienzo.addEventListener('pointercancel', suelta); lienzo.addEventListener('pointerleave', e => { if (!principal && e.pointerType === 'mouse') vaso?.soltar(); });
document.addEventListener('touchmove', e => e.preventDefault(), { passive: false }); document.addEventListener('gesturestart', e => e.preventDefault()); document.addEventListener('contextmenu', e => e.preventDefault());
addEventListener('keydown', e => { if (app.fase !== 'vaso' || e.target.closest?.('.hoja')) return; if (e.key === 'ArrowRight') cambiar(app.i + 1, 1); if (e.key === 'ArrowLeft') cambiar(app.i - 1, -1); if (e.key === 'b') sorber(); if (e.key === 'Escape') { cerrarHojas(); terminarReto(); } });

// ---- Botones ----
const cerrarHojas = () => document.querySelectorAll('.hoja').forEach(h => h.hidden = true), abrirHoja = h => { cerrarHojas(); $(h).hidden = false; };
$('#coger').onclick = async () => {
  if (app.fase !== 'portada') return; app.fase = 'cogiendo'; son.empezar(); try { navigator.wakeLock?.request('screen').catch(() => { }); } catch { }
  const permiso = tactil ? sen.empezar() : Promise.resolve(false);
  if (tactil && !esIOS && !par.has('ventana') && document.documentElement.requestFullscreen) document.documentElement.requestFullscreen({ navigationUI: 'hide' }).then(() => screen.orientation?.lock?.('portrait')).catch(() => { });
  const ok = await permiso; app.modo = ok ? 'sensor' : 'raton'; if (ok) sen.base = anguloPantalla(); app.fase = document.body.dataset.fase = 'vaso'; ajustar(true); app.tFase = app.t; app.tTexto = app.t; dib.rotulo(LIQUIDOS[app.i].letras, V); actividad();
  if (!ok) pista(tactil ? (sen.negado ? 'Sin permiso no noto cómo lo inclinas. Agarra el vaso con el dedo y muévelo.' : 'Agarra el vaso con el dedo y muévelo.') : 'Arrastra el vaso para inclinarlo. Pasa el ratón por el líquido para removerlo.', 6);
};
$('#bbeber').onclick = () => { actividad(); if (boca.estado === 'activa') { app.modo === 'raton' ? sorber() : pista('Acércatelo a la boca e inclínalo hacia ti.'); } else if (app.sinCam) comoBeber(); else abrirHoja('#pboca'); };
const comoBeber = () => { if (app.modo === 'raton') sorber(); else pista('Inclínalo hacia ti, como un vaso de verdad.', 5); };
$('#bsin').onclick = () => { cerrarHojas(); app.sinCam = true; comoBeber(); };
$('#bcamara').onclick = async () => {
  cerrarHojas(); pista('Preparando la cámara…', 30); try { await boca.abrir(); pista(app.modo === 'raton' ? 'Acerca la boca a la pantalla para beber.' : 'Acércatelo a la boca e inclínalo hacia ti.', 5); }
  catch (e) { console.warn('Trago: sin cámara.', e.name, e.message); boca.parar(); app.sinCam = true; pista((e.name === 'NotAllowedError' ? 'Sin permiso de cámara. ' : e.name === 'NotFoundError' ? 'No encuentro ninguna cámara. ' : 'La cámara no arranca. ') + (app.modo === 'raton' ? 'Pulsa Beber y dale un trago.' : 'Bebe igual: inclínalo hacia ti.'), 6); }
};
const sorber = () => { if (vaso.nivel < .02) return pista('Está vacío. Mantén pulsado para rellenarlo.'); app.beberT = 2.6; };
$('#bsonido').onclick = e => { const on = !son.on; son.silenciar(on); e.currentTarget.setAttribute('aria-pressed', on); actividad(); };
$('#breto').onclick = () => { $('#treto').textContent = app.modo === 'raton' ? 'Lleva el vaso de un lado a otro diez veces sin derramar una gota. Se llena al empezar.' : 'Camina diez pasos sin derramar una gota. El vaso se llena al empezar.'; abrirHoja('#preto'); };
$('#bdejar').onclick = cerrarHojas;
$('#bempezar').onclick = () => { cerrarHojas(); vaso.poner(vaso.L); app.reto = { n: 0, t: app.t, espera: 1.2 }; document.body.classList.add('reto'); app.texto = 0; app.tTexto = -99; $('#cuenta').textContent = '0'; $('#cuenta').classList.add('on'); pista(); };
function paso() { const r = app.reto; if (!r || r.fin || r.espera > 0) return; r.n++; $('#cuenta').textContent = r.n; vibra(12); son.nota(520 + r.n * 38, 520 + r.n * 38, .12, .08); if (r.n >= 10) acabaReto(true); }
function acabaReto(bien) { const r = app.reto; if (!r || r.fin) return; r.fin = true; if (bien) { [0, .12, .24].forEach((t, i) => son.nota([880, 1109, 1319][i], [880, 1109, 1319][i], .5, .12, 'sine', .5, t)); vibra([30, 40, 30, 40, 60]); pista('Diez pasos y ni una gota.', 5); } else { vibra(80); pista(r.n ? `Se te ha caído en el paso ${r.n + 1}.` : 'Se te ha caído antes de empezar.', 5); } setTimeout(terminarReto, 4200); }
function terminarReto() { if (!app.reto) return; app.reto = null; document.body.classList.remove('reto'); $('#cuenta').classList.remove('on'); }
sen.alPaso = paso;

let tGiro; const recolocar = () => { ajustar(); clearTimeout(tGiro); tGiro = setTimeout(() => ajustar(), 350); };
addEventListener('resize', recolocar); let ang0 = anguloPantalla(); const giroPantalla = () => { const a = anguloPantalla(); if (a !== ang0 && app.modo === 'sensor') unaVez('giro', 'Bloquea el giro de la pantalla y el vaso quedará más firme.', 6); ang0 = a; recolocar(); }; screen.orientation?.addEventListener?.('change', giroPantalla); addEventListener('orientationchange', giroPantalla);
document.addEventListener('visibilitychange', () => { if (document.hidden) son.ctx?.suspend(); else { son.ctx?.resume(); ult = 0; if (app.fase === 'vaso') try { navigator.wakeLock?.request('screen').catch(() => { }); } catch { } } });

// ---- Qué fuerza siente el líquido ----
function sentir(dt) {
  const f = vaso.fuerza, k = vaso.f.cm / tam.ancho; let tz = 0;                              // tz: inclinación hacia quien bebe
  if (app.modo === 'sensor') { f[0] = sen.f[0]; f[1] = sen.f[1]; f[2] = sen.f[2]; vaso.w = sen.w; }
  else if (app.modo === 'raton') {
    // muelle críticamente amortiguado hacia donde está la mano; su aceleración es la que agita el líquido
    const n = 4, q = dt / n; let ax = 0, ay = 0; const v0 = mano.va; for (let i = 0; i < n; i++) { const X = 420 * (mano.tx - mano.x) - 41 * mano.vx, Y = 420 * (mano.ty - mano.y) - 41 * mano.vy, A = 150 * (mano.ta - mano.a) - 22 * mano.va; mano.vx += X * q; mano.vy += Y * q; mano.va += A * q; mano.x += mano.vx * q; mano.y += mano.vy * q; mano.a += mano.va * q; ax += X / n; ay += Y / n; }
    const c = Math.cos(mano.a), s = Math.sin(mano.a), wx = -ax * k * .8, wy = -G - ay * k * .8; f[0] = wx * c + wy * s; f[1] = -wx * s + wy * c; f[2] = 0; vaso.w = mano.va;
    if (boca.cerca && !principal) app.beberT = Math.max(app.beberT, .3);
    if (app.beberT > 0) { app.beberT -= dt; tz = 1; } app.tz = (app.tz || 0) + (tz * corta(.62 + (1 - vaso.nivel) * 1.05, 0, 1.5) - (app.tz || 0)) * (1 - Math.exp(-dt * 6)); if (app.tz > .01) { f[2] = G * Math.sin(app.tz) + 0; f[1] = f[1] * Math.cos(app.tz); }
    if (app.reto && !app.reto.fin) { const l = mano.x / tam.W; if (Math.abs(l) > .14 && Math.sign(l) !== app.reto.lado) { app.reto.lado = Math.sign(l); paso(); } }
  } else { const a = Math.sin(app.t * .9) * .055 + Math.sin(app.t * 1.7) * .02; f[0] = G * Math.sin(a) * 1.2; f[1] = -G; f[2] = -G * (.16 + .05 * Math.sin(app.t * .7)); vaso.w = 0; }
  if (app.empuje) { f[0] += Math.sign(app.empuje) * G * 1.3 * suave(0, .1, Math.abs(app.empuje)) * (Math.abs(app.empuje) > .17 ? 1 : -.8); app.empuje = Math.abs(app.empuje) - dt <= 0 ? 0 : app.empuje - Math.sign(app.empuje) * dt; }
  // ¿bebe? El borde de delante tiene que quedar más bajo que el líquido, como en un vaso de verdad
  const inc = Math.atan2(f[2], -f[1]) * 180 / Math.PI, lado = Math.abs(f[0]) / (Math.hypot(f[0], f[1], f[2]) || 1), hace = 18 + 62 * (1 - Math.min(1, vaso.nivel / .86)), puede = boca.estado === 'activa' ? boca.cerca : true;
  vaso.sorbo = app.fase === 'vaso' && puede && lado < .5 && vaso.f.np > 0 && !vaso.llenando && !app.reto ? suave(hace - 8, hace + 14, inc) * (boca.estado === 'activa' || app.modo === 'raton' ? 1 : suave(24, 38, inc)) : 0;
}

// Lo que se cae por fuera del vaso vuela en coordenadas del mundo (solo se ve cuando el vaso no llena la pantalla)
function volar(dt) {
  const m = tam, W = m.ancho, g = G / vaso.f.cm, c = Math.cos(mano.a), s = Math.sin(mano.a); for (const l of vaso.libres) {
    if (l.nuevo) { l.nuevo = false; const X = V.g2c[0] * l.x + V.g2c[1] * l.y + V.g2co[0], Y = V.g2c[2] * l.x + V.g2c[3] * l.y + V.g2co[1]; l.X = X * m.W / W; l.Y = Y * m.H / W; const vx = l.vx, vy = l.vy; l.vx = vx * c - vy * s + mano.vx / W; l.vy = vx * s + vy * c + mano.vy / W; }
    l.vy -= g * dt; l.X += l.vx * dt; l.Y += l.vy * dt; const a = l.X * W / m.W, b = l.Y * W / m.H; l.x = V.c2g[0] * a + V.c2g[1] * b + V.c2go[0]; l.y = V.c2g[2] * a + V.c2g[3] * b + V.c2go[1]; if (l.Y < -.2) l.muerta = true;
  }
}

let ult = 0;
function cuadro(ahora) {
  requestAnimationFrame(cuadro); if (dib.perdido || document.hidden) return; const real = ult ? ahora - ult : 16.7; ult = ahora; const dt = Math.min(real / 1000, 1 / 24); app.t += dt; const t0 = performance.now();
  sentir(dt); if (principal && !vaso.llenando && principal.mov < 9 && performance.now() - principal.t0 > 430 && vaso.nivel < vaso.L.lleno - .01) { vaso.llenando = 1; vaso.chorroX = corta(principal.g[0], .1, .9); vaso.soltar(); vibra(15); }
  vaso.guardarLibres = !tam.lleno; colocar(); if (!app.congelado) { vaso.paso(dt); volar(dt); } if (app.cambio && !dib.pase) app.debe = true;
  const js = performance.now() - t0, ev = vaso.ev;
  // rótulo: aparece con cada líquido y se retira
  const quiere = app.fase !== 'vaso' ? 1 : app.reto ? 0 : 1 - .80 * suave(2.6, 4.2, app.t - (app.tTexto ?? -99)); dib.opTexto += (quiere * (vaso.L.tipo === 4 || vaso.L.tipo === 3 || vaso.L.tipo === 1 ? .78 : .86) - dib.opTexto) * (1 - Math.exp(-dt * 5));
  dib.cuadro(vaso, V); if (dib.pase) { const p = dib.pase; p.t = (p.t || 0) + dt / .42; p.x = 1 - Math.pow(1 - Math.min(1, p.t), 3); if (p.t >= 1) dib.pase = null; } if (app.debe) { app.debe = false; hacerCambio(); }
  if (sen.vivo) { sen.edad.push(performance.now() - sen.t + 8); if (sen.edad.length > 90) sen.edad.shift(); }
  if (app.fase === 'vaso') {
    son.paso(ev, dt, vaso.L, vaso.nivel, vaso.fraccionEspuma); boca.actualizar(performance.now());
    for (const h of ev.hielo) if (h.v > 14) vibra(corta(h.v * .35, 5, 16)); if (ev.golpe > .55) vibra(corta(ev.golpe * (vaso.L.tipo === 3 ? 26 : 13), 6, 34)); if (ev.trago && son.gl > .28) vibra(16); if (ev.grieta > .12 && Math.random() < .3) vibra(5);
    const r = app.reto; if (r) { r.espera -= dt; if (r.espera > 0) vaso.derramadas = 0; else if (vaso.derramadas > vaso.lleno0 * .0012) acabaReto(false); }
    const tf = app.t - app.tFase; if (tf > 9 && !app.reto && !principal) unaVez('desliza', tam.lleno ? 'Desliza para cambiar de vaso.' : 'Con las flechas o los puntos de abajo cambias de líquido.', 4.5); if (vaso.nivel < .22 && !vaso.llenando && !vaso.sorbo) unaVez('llena' + app.i, 'Mantén un dedo pulsado para rellenarlo.', 5);
  }
  const q = cal.anotar(real, js); if (q) { if (q.finura) { vaso.remuestrear(cal.n); } ajustar(true); }
  dbg?.paso(ahora, { cal, sen, vaso, boca, dib });
}

// ---- Arranque ----
(async () => {
  tam = medidas(); const L = LIQUIDOS[app.i]; vestir(); await Promise.race([document.fonts.load('200px "League Gothic"').catch(() => { }), new Promise(r => setTimeout(r, 1500))]);
  // ensayo corto para saber cuánto puede este aparato
  { const p = new Vaso(46, tam.asp, cmVaso(tam)); p.poner(L); const l = []; for (let i = 0; i < 14; i++) { p.fuerza = [Math.sin(i) * 500, -G, 0]; p.f.vmax = 200; const t = performance.now(); p.paso(1 / 60); if (i > 5) l.push(performance.now() - t); } l.sort((a, b) => a - b); cal.estrenar(l[l.length >> 1], 46); }
  if (par.get('n')) { cal.fijo = true; Object.defineProperty(cal, 'n', { value: +par.get('n') }); } if (par.get('dpr')) { cal.fijo = true; Object.defineProperty(cal, 'dpr', { value: +par.get('dpr') }); }
  vaso = new Vaso(cal.n, tam.asp, cmVaso(tam)); vaso.poner(L); ajustar(true); colocar(); dib.rotulo(['Trago'], V); dib.opTexto = .86;
  if (!tactil) { $('#lema').textContent = 'Un vaso lleno. Procura no tirarlo.'; $('#porque').textContent = 'Se inclina arrastrándolo. En un móvil, el vaso es el propio móvil.'; } else if (!Sensor.pide) $('#porque').textContent = 'Notará cómo lo inclinas. Nada sale de tu aparato.';
  document.body.classList.add('listo'); window.trago = { app, vaso: () => vaso, sen, boca, son, cal, dib, mano, V, cambiar, LIQUIDOS, tam: () => tam }; requestAnimationFrame(cuadro);
})();
