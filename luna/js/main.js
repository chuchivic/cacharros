import * as T from 'three';
import { REAL, HUECO, RADIO_L, ROCHE, caben, grande, marea, sube, luz } from './cuentas.js';
import { Espacio, CUANTAS } from './espacio.js';
import { Noche, TOPE } from './noche.js';
import { Sonido } from './sonido.js';
const $ = s => document.querySelector(s), { min, max, abs, hypot, exp, log, sin, PI, round } = Math, lim = (v, a, b) => v < a ? a : v > b ? b : v, suave = t => { t = lim(t, 0, 1); return t * t * (3 - 2 * t); }, mez = (a, b, t) => a + (b - a) * t, q = new URLSearchParams(location.search), nodo = $('#escena'), calma = matchMedia('(prefers-reduced-motion:reduce)').matches, tactil = matchMedia('(pointer:coarse)').matches;
let r; try { r = new T.WebGLRenderer({ canvas: nodo, antialias: true, powerPreference: 'high-performance' }); } catch (e) { $('#no').textContent = 'Este navegador no puede dibujar el cielo. Prueba con otro más nuevo.'; $('#no').hidden = false; throw e; }
r.toneMapping = T.NeutralToneMapping; r.toneMappingExposure = 1.05;
const carga = (f, color) => new T.TextureLoader().loadAsync(new URL(`../mapas/${f}.webp`, import.meta.url).href).then(t => { if (color) t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t; });
const [tierra, luna, relieve] = await Promise.all([carga('tierra', 1), carga('luna', 1), carga('relieve')]), mapas = { tierra, luna, relieve };
const esp = new Espacio(mapas), noc = new Noche(mapas), son = new Sonido;

// pon → cuenta → luz → noche → suya → fin
let t = 0, fase = 'pon', tf = 0, W = 0, H = 0, L = { t: 80, b: 700 }, alto = true, px0 = 150, luU = 1.1, luV = .7, d = 0, tocada = false, dedo = null, agarre = [0, 0], punta = [0, 0], cabeza = 0, vagones = 0, espera = 0, prisa = 1, nace = [], dN = REAL, dMeta = REAL, nivel = .3, nivelA = .3, rayoT = 0, cambio = null, escala = 1, bota = 0, campo = 0;
let dicho = ''; const frase = s => { if (s != dicho) $('#frase').textContent = dicho = s; };
const boton = s => { $('#sigue').hidden = !s; if (s) $('#sigue').textContent = s; };
const num = v => v.toFixed(v < 9.95 ? 1 : 0).replace('.', ',').replace(/,0$/, ''), tierras = n => n < .75 ? 'menos de una Tierra' : abs(n - 1) < .05 ? 'una Tierra' : `${num(n)} Tierras`;
const clavada = () => abs(d - REAL) / REAL < .12, veces = v => v < 1.95 ? num(v) : v < 100 ? `${round(v)}` : v < 1000 ? `${round(v / 10) * 10}` : `${round(v / 100) * 100}`.replace(/(\d)(\d{3})$/, '$1.$2');

function mide() {
  const w = nodo.clientWidth, h = nodo.clientHeight, pr = min(2, devicePixelRatio || 1) * escala; if (w != W || h != H || pr != r.getPixelRatio()) { const antes = alto; W = w; H = h; r.setPixelRatio(pr); r.setSize(W, H, false); alto = H > W * 1.1; esp.A.set(alto ? 0 : 1, alto ? 1 : 0); px0 = alto ? min(150, W * .38, H * .24) : min(150, H * .3, W * .16); if (antes != alto || fase == 'pon' && !tocada) { esp.px = px0; } }
  const corto = innerHeight < 480 && innerWidth >= 560, a = $('header').getBoundingClientRect(), b = ($('#fin').hidden || corto ? $('#ajustes') : $('#fin')).getBoundingClientRect(); L = { t: a.bottom + 4, b: b.top - 8 };
}
const largo = () => alto ? L.b - L.t : W - 32;                       // píxeles que hay a lo largo
const ancla = () => { const m = max(14, esp.px * .56); esp.ancla = alto ? [W / 2, L.b - m] : [16 + m, (max(L.t, H * .2) + L.b) / 2]; };
const pxFinal = () => largo() / (REAL + 1.25);

// ---------- poner la Luna ----------
const enLuna = (x, y) => { const [a, b] = esp.pantalla(luU, luV); return hypot(x - a, y - b) < max(48, RADIO_L * esp.px + 26); };
function lleva(x, y) { const [u, v] = esp.deDedo(x + agarre[0], y + agarre[1]); luU = u; luV = v; const m = hypot(luU, luV), k = .5 + RADIO_L + .02; if (m < k) { luU *= k / (m || 1); luV *= k / (m || 1); } d = hypot(luU, luV); }
function coloca(dt) { // en el borde el espacio se agranda; al volver, se encoge
  if (dedo == null || fase != 'pon') return; const [x, y] = punta, a = alto ? (L.b - y) / largo() : (x - 16) / largo(); if (a > .8 && d < 90) esp.px *= exp(-dt * 1.25 * min(1, (a - .8) / .1)); else if (a < .34 && esp.px < px0 && d * esp.px < largo() * .4) esp.px = min(px0, esp.px * exp(dt * 1.1)); else return; ancla(); lleva(x, y);
}
function abajo(id, x, y) {
  if (dedo != null) return; if (fase == 'cuenta') { prisa = 3; return; } if (fase == 'fin' || fase == 'suya') { dedo = id; punta = [x, y]; campo = dMeta; agarre = [x, y]; return; } if (fase != 'pon') return;
  dedo = id; const [a, b] = esp.pantalla(luU, luV); agarre = enLuna(x, y) ? [a - x, b - y] : [0, tactil ? -34 : 0]; punta = [x, y]; if (!enLuna(x, y)) lleva(x, y); tocada = true; son.coge();
}
function mueve(id, x, y) { if (id != dedo) return; punta = [x, y]; if (fase == 'pon') { lleva(x, y); if (!$('#sigue').hidden) return; frase('Puedes ir tan lejos como quieras: el espacio se agranda.'); } else if (fase == 'fin' || fase == 'suya') { dMeta = lim(campo * exp(((agarre[1] - y)) / 170), 1.55, REAL); } }
function arriba(id) { if (id != dedo) return; dedo = null; if (fase == 'pon') { son.suelta(); boton('Ahí está'); frase('¿Seguro? Aún puedes moverla.'); } }

// ---------- contar ----------
function cuenta() { d = hypot(luU, luV); fase = 'cuenta'; tf = 0; vagones = 0; cabeza = .5; espera = .9; prisa = 1; nace = []; boton(); frase('Vamos a medirlo con Tierras.'); esp.buena.visible = true; esp.pon(esp.buena, REAL); esp.tren.count = 0; bota = 0; }
function cuentaPaso(dt) {
  const antes = luU; { const k = 1 - exp(-dt * 7), dd = hypot(luU, luV); luV += -luV * k; luU = luV ? Math.sqrt(max(0, d * d - luV * luV)) : d; if (abs(luV) < .003) { luV = 0; luU = d; } }
  espera -= dt * prisa; if (espera <= 0 && vagones < CUANTAS) {
    const k = ++vagones; nace[k] = t; esp.tren.count = k; son.nota(k); navigator.vibrate?.(5); cabeza = k + .5; espera = calma ? .09 : k < 4 ? .34 : k < 7 ? .22 : .105;
    if (k < 30) { $('#cuenta').textContent = k; const n = caben(d); if (k == Math.ceil(n) && n < 28) { frase(n < 1 ? 'La tuya, a menos de una Tierra. Y la de verdad…' : `La tuya, a ${tierras(n)}. Y la de verdad…`); espera = calma ? .5 : 1.25; } if (k == 29) espera = .8; }
    else { bota = t; son.bota(); frase('La treinta ya no cabe.'); espera = 9; }
  }
  for (let k = 1; k <= vagones; k++) { const e = t - nace[k]; let u = k, v = 0, s = 1 - exp(-e * 11) * Math.cos(e * 17), g = 0; if (k == 30) { const b = max(0, e - .22); v = b * 1.5; u = 30 + .16 * min(1, e * 6) - b * .35; g = b * 5; s *= max(0, 1 - max(0, e - .7) / .5); if (s <= 0) s = 1e-4; } esp.vagon(k - 1, u, v, s, g); }
  if (vagones == CUANTAS && t - bota > 1.35) { fase = 'luz'; tf = 0; rayoT = -.3; esp.tren.count = 29; son.llega(); const n = caben(d); frase(clavada() ? `¡Clavada! Caben 29 y media, y dejaste sitio para ${num(n)}.` : `Caben 29 y media. Tú dejaste sitio para ${n < .75 ? 'menos de una' : num(n)}.`); boton(clavada() ? '¿Y desde el suelo?' : '¿Y si estuviera ahí?'); }
}
function camara(dt) {
  const k = dt > .4 ? 1 : 1 - exp(-dt * 4.2 * (prisa > 1 ? 1.6 : 1)); let px = esp.px, c = esp.c;
  if (fase == 'pon') { if (!tocada) px = px0; c = 0; } else if (fase == 'cuenta') { const cerca = calma ? pxFinal() : max(pxFinal(), min(px0, alto ? 82 : 96)); const fin = vagones >= 29 || calma; if (!fin) { px = cerca; c = max(0, cabeza + .9 - largo() * .72 / px); } else { px = vagones >= CUANTAS ? pxFinal() * 1 : cerca; c = max(0, REAL + 1 - largo() / px); } } else { px = pxFinal() * (d > REAL ? REAL / min(d, REAL * 2.2) : 1); c = 0; }
  const s = (cabeza - esp.c) * esp.px; esp.px *= (px / esp.px) ** k; esp.c += (c - esp.c) * k; ancla();
}

// ---------- la noche ----------
function pasaA(f) { cambio = { t: 0, f, hecho: false }; }
function noche() { boton(); frase(''); pasaA(() => { fase = 'noche'; tf = 0; dN = dMeta = REAL; nivel = nivelA = .3; frase('Esta es la noche de siempre.'); }); }
function nochePaso(dt) {
  if (fase == 'noche' && tf > 2 && dMeta == REAL && !clavada()) { dMeta = min(d, 80); frase('Y esta, con la Luna donde la pusiste.'); }
  if (fase == 'noche' && clavada() && tf > 2.4) return acaba();
  const v = dedo != null || fase == 'fin' ? 3 : .75, meta = max(dMeta, .8), antes = dN; dN *= exp((log(meta) - log(dN)) * (1 - exp(-dt * v))); if (abs(log(meta / dN)) < .004) dN = meta; if (antes >= ROCHE && dN < ROCHE) { son.rompe(); navigator.vibrate?.([40, 50, 80]); }
  const n = min(TOPE, .03 + sube(max(dN, .8))); nivelA = nivel; nivel += (n - nivel) * (1 - exp(-dt * (fase == 'fin' ? 2.2 : .9))); if (nivel > TOPE - 5 && nivel > nivelA && t - campanada > 1.7) { campanada = t; son.campana(); }
  if (fase == 'noche' && dMeta != REAL && tf > (calma ? 3.5 : 7.2)) { fase = 'suya'; tf = 0; const g = grande(d), m = marea(d); frase(d < ROCHE ? 'Tan cerca se rompe: no habría Luna, habría anillos.' : d > REAL ? `Se vería más pequeña, y la marea tiraría ${veces(1 / m)} veces menos.` : g > 1.3 ? `Se vería ${veces(g)} veces más ancha, y la marea tiraría ${veces(m)} veces más.` : 'Casi igual, pero la marea ya se nota.'); boton('Devuélvela'); }
  else if (fase == 'suya' && dedo == null && dMeta == REAL) acaba();
}
let campanada = -9;
function devuelve() { boton(); fase = 'vuelve'; tf = 0; dMeta = REAL; frase('Tranquilos, que ya se va.'); }
function acaba() { fase = 'fin'; tf = 0; boton(); $('#fin').hidden = false; document.body.classList.add('acaba'); frase('Aquí está bien. Si tiras de ella hacia abajo, viene.'); son.llega(); }
function otra() { son.abre(); $('#fin').hidden = true; document.body.classList.remove('acaba'); pasaA(() => { fase = 'pon'; tf = 0; luU = 1.1; luV = .7; tocada = false; esp.tren.count = 0; esp.buena.visible = false; esp.c = 0; esp.destello(0, 0, null); mide(); esp.px = px0; ancla(); frase('Arrastra la Luna a su distancia de verdad.'); }); }

// ---------- entradas ----------
const xy = e => { const b = nodo.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; };
nodo.addEventListener('pointerdown', e => { if (e.button > 0) return; son.abre(); cierra(); try { nodo.setPointerCapture(e.pointerId); } catch { /* ya se ha ido */ } abajo(e.pointerId, ...xy(e)); });
nodo.addEventListener('pointermove', e => { if (e.pointerId == dedo) mueve(e.pointerId, ...xy(e)); else if (e.pointerType == 'mouse') nodo.style.cursor = fase == 'pon' && enLuna(...xy(e)) || fase == 'fin' || fase == 'suya' ? 'grab' : ''; }); for (const n of ['pointerup', 'pointercancel']) nodo.addEventListener(n, e => arriba(e.pointerId)); nodo.addEventListener('contextmenu', e => e.preventDefault());
const sigue = () => { son.abre(); if (cambio) return; if (fase == 'pon' && tocada) cuenta(); else if (fase == 'luz') noche(); else if (fase == 'suya') devuelve(); }; $('#sigue').onclick = sigue; $('#otra').onclick = otra;
function aleja(k) { if (fase == 'pon') { tocada = true; d = lim(hypot(luU, luV) * k, .66, 90); luU = d; luV = 0; while (d * esp.px > largo() * .8) esp.px *= .98; while (esp.px < px0 && d * esp.px < largo() * .3) esp.px *= 1.02; ancla(); boton('Ahí está'); } else if (fase == 'fin' || fase == 'suya') dMeta = lim(dMeta * k, 1.55, REAL); }
addEventListener('keydown', e => { if (e.target.closest?.('button,a')) return; if (/^Arrow/.test(e.key)) { e.preventDefault(); son.abre(); aleja(e.key == 'ArrowUp' || e.key == 'ArrowRight' ? 1.06 : 1 / 1.06); } else if (e.key == 'Enter') fase == 'fin' ? otra() : sigue(); });
nodo.addEventListener('wheel', e => { e.preventDefault(); aleja(exp(-e.deltaY / 700)); }, { passive: false });
const cierra = () => { $('#panel').hidden = true; $('#ajustes').setAttribute('aria-expanded', false); };
$('#ajustes').onclick = () => { const a = $('#panel').hidden; $('#panel').hidden = !a; $('#ajustes').setAttribute('aria-expanded', a); }; $('#son').onclick = e => { son.abre(); e.currentTarget.setAttribute('aria-pressed', son.calla()); }; if (!tactil) $('#teclas').hidden = false;

// ---------- cada cuadro ----------
const enEspacio = () => fase == 'pon' || fase == 'cuenta' || fase == 'luz';
function vida(dt) {
  t += dt; tf += dt; mide(); if (cambio) { cambio.t += dt; if (cambio.t > .45 && !cambio.hecho) { cambio.hecho = true; cambio.f(); } if (cambio.t > .95) { cambio = null; $('#velo').style.opacity = 0; } else $('#velo').style.opacity = 1 - min(1, abs(cambio.t - .45) / .4); }
  if (enEspacio()) {
    coloca(dt); if (fase == 'cuenta') cuentaPaso(dt); camara(dt); if (fase == 'pon' && !tocada) { luU = 1.1 + sin(t * 1.3) * .03; luV = (alto ? .62 : -.62) * (alto ? -1 : 1) * -1; }
    if (fase == 'luz') { rayoT += dt; const s = luz(), f = rayoT / s; if (f >= 0 && !esp.va) { esp.va = 1; son.destello(); if (tf > 3.4) frase('Ese destello es la luz, a su velocidad: tarda 1,3 segundos.'); } if (f >= 1 && esp.va == 1) { esp.va = 2; esp.brillo = 1; son.toca(); } esp.destello(.5, REAL - RADIO_L, f >= 0 && f < 1 ? f : null); if (rayoT > s + 1.6) { rayoT = 0; esp.va = 0; } } else esp.destello(0, 0, null);
    esp.brillo *= exp(-dt * 3); esp.buena.scale.setScalar(1 + esp.brillo * .5);
  } else { if (fase == 'vuelve' && tf > 2.4 && dN > REAL * .93) acaba(); nochePaso(dt); }
  son.sigue(enEspacio() ? 1 : 0, nivel / TOPE, abs(nivel - nivelA) / max(dt, .001));
}
function pinta(dt) {
  if (enEspacio()) {
    esp.pon(esp.luna, luU, luV, 1); esp.luna.visible = !(fase != 'pon' && clavada()); esp.cuadra(W, H, dt, r.getPixelRatio()); const [a, b] = esp.pantalla(luU, luV), rl = RADIO_L * esp.px, tg = $('#tuya'), ve = (fase == 'cuenta' && tf > .5 || fase == 'luz') && !clavada() && a > -20 && a < W + 20 && b > L.t - 30 && b < H; tg.classList.toggle('ve', ve); if (ve) tg.style.transform = alto ? `translate(${a - rl - tg.offsetWidth - (fase == 'luz' || esp.px < 60 ? esp.px * .6 + 6 : esp.px * .6 + 4)}px,${b - 10}px)` : `translate(${lim(a - tg.offsetWidth / 2, 8, W - 80)}px,${b + max(rl, esp.px * .55) + 8}px)`;
    const re = $('#real'), vr = fase == 'luz'; re.classList.toggle('ve', vr); if (vr) { const [x, y] = esp.pantalla(REAL), k = esp.px * .3 + 8; re.style.transform = alto ? `translate(${x + k}px,${y - 10}px)` : `translate(${min(x - re.offsetWidth / 2, W - re.offsetWidth - 8)}px,${y - k - 24}px)`; }
    const cu = $('#cuenta'), vc = fase == 'cuenta' && vagones > 0 && vagones < 30; cu.classList.toggle('ve', vc); if (vc) { const [x, y] = esp.pantalla(cabeza - .5, 0); cu.style.transform = alto ? `translate(${min(W - 66, x + esp.px * .62 + 10)}px,${y - 30}px)` : `translate(${x - cu.offsetWidth / 2}px,${y - esp.px * .6 - 62}px)`; }
    r.render(esp.s, esp.cam);
  } else { $('#tuya').classList.remove('ve'); $('#real').classList.remove('ve'); $('#cuenta').classList.remove('ve'); noc.pon(max(dN, .8), nivel, t, W, H, L); r.render(noc.s, noc.cam); }
}
let ta = 0, fps = 60, mal = 0, cuadros = 0;
function bucle(Tm) {
  requestAnimationFrame(bucle); const dd = (Tm - ta) / 1000; ta = Tm; if (dd <= 0 || dd > .5) return; const dt = min(dd, 1 / 30); vida(dt); pinta(dt);
  fps += (1 / dd - fps) * .05; if (++cuadros > 60) { mal = fps < 42 ? mal + dd : 0; if (mal > 1 && escala > .5) { mal = 0; cuadros = 0; escala *= .82; } } // si va justo, menos nitidez
  if (q.has('fps')) $('#fps').textContent = `${fps.toFixed(0)} fps · ${nodo.width}×${nodo.height} · ${r.info.render.calls} llamadas`;
}
document.addEventListener('visibilitychange', () => { if (document.hidden) { if (dedo != null) arriba(dedo); son.c?.suspend(); } else son.c?.resume(); }); nodo.addEventListener('webglcontextrestored', () => location.reload());
// Para las pruebas: ?para no arranca el bucle y luna.haz(segundos) adelanta el reloj y pinta el último cuadro
window.luna = { esp, noc, son, sigue, otra, aleja, ponA(v) { tocada = true; d = luU = v; luV = 0; while (d * esp.px > largo() * .8) esp.px *= .98; ancla(); boton('Ahí está'); }, get estado() { return { fase, d, dN, nivel, vagones, px: esp.px, frase: dicho, boton: $('#sigue').hidden ? '' : $('#sigue').textContent }; }, sitio: () => esp.pantalla(luU, luV), haz(s) { for (let i = 0; i < s * 60; i++) vida(1 / 60); pinta(1 / 60); return this.estado; } };
frase('Arrastra la Luna a su distancia de verdad.'); mide(); esp.px = px0; ancla(); vida(0); noc.pon(REAL, .3, 0, W, H, L); r.compile(noc.s, noc.cam); pinta(0); if (!q.has('para')) requestAnimationFrame(bucle); document.body.classList.add('lista');
