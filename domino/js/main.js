import { Juego, FICHA } from './juego.js';
import { MESAS } from './mesas.js';
import { Escena } from './escena.js';
import { Sonido } from './sonido.js';
const $ = s => document.querySelector(s), { min, max, abs, hypot, sin, cos, PI, exp, atan2 } = Math, q = new URLSearchParams(location.search), lienzo = $('#escena'), tactil = matchMedia('(pointer:coarse)').matches, calma = matchMedia('(prefers-reduced-motion:reduce)').matches;
let esc; try { esc = new Escena(lienzo, !tactil); } catch (e) { console.error(e); $('#no').textContent = 'Este navegador no puede dibujar la mesa. Prueba con otro más nuevo.'; $('#no').hidden = false; throw e; }
const j = new Juego, son = new Sonido; let t = 0, lento = 1, usado = false, trazos = 0, fallos = 0, general = null, az = 0, tFinal = 0, presenta = 0, hechas = 0, marcas = {}, ajeno = false, aviso = null, tGolpe = 0, puestas = 0;
const RETOS = MESAS.filter(m => !m.libre).length;
try { hechas = max(0, min(RETOS - 1, +localStorage.getItem('domino.mesa') || 0)); usado = hechas > 0; const m = JSON.parse(localStorage.getItem('domino.marcas')); if (m && typeof m == 'object') marcas = m; } catch { /* sin memoria, se empieza por la primera */ }

// ---------- lo que se dice: una frase cada vez ----------
const a1 = s => { const n = max(2, Math.round(s * 18)); return `faltan unas ${n} fichas`; }; // la ola avanza unas 18 por segundo
let dicho = ''; const frase = s => { if (s != dicho) $('#frase').textContent = dicho = s; };
const plural = (n, a, b) => `${n} ${n == 1 ? a : b}`, toque = tactil ? 'Toca' : 'Pulsa';
function guia() { if (j.fase == 'pon') { if (aviso?.n == j.fichas.length) frase(aviso.dice); else if (ajeno && !fallos && !trazos) frase(`Te han mandado este dibujo. ${toque} la primera ficha.`); else if (!usado && !j.n) frase(`${toque} la primera ficha.`); else if (!trazos && j.puntas.length) frase('Se paró en la marca. Dibuja desde ahí hasta la campana.'); else if (j.trazos.length) frase(j.puntas.length ? 'Arréglalo desde la marca y vuelve a empujar.' : `Cuando esté, ${toque.toLowerCase()} la primera.`); else frase(j.M.idea + (marcas[j.M.id] > 0 ? ` Tu marca: ${plural(marcas[j.M.id], 'ficha', 'fichas')}.` : '')); } }
function botones() { const p = j.fase == 'pon', f = j.fase == 'fin'; $('#deshacer').hidden = !p || !j.trazos.length; $('#quedan').hidden = !p || !usado; $('#quedan b').textContent = j.quedan; $('#fin').hidden = !f; $('#otra').textContent = j.M.libre ? 'Levantarlas' : 'Otra vez'; $('#sigue').hidden = j.M.libre && !ajeno; $('#sigue').textContent = ajeno ? 'Dibuja el tuyo' : MESAS[j.n + 1]?.libre ? 'Mesa libre' : 'Siguiente mesa'; $('#final').hidden = !(f && j.grande); enlace(f); $('#ajustes').hidden = j.fase == 'corre' || f && innerWidth < 430; document.querySelectorAll('#mesas button').forEach((b, i) => b.setAttribute('aria-pressed', i == j.n)); }
// Con la ola terminada, el dibujo va en la dirección, detrás de #: compartir.js manda la que haya. Nada de esto llega a un servidor
function enlace(si) { const d = si && j.trazos.length ? '#d=' + j.texto() : ''; if (location.hash != d) history.replaceState(null, '', location.pathname + location.search + d); const c = document.querySelector('script[src*="compartir.js"]')?.dataset; if (c) { if (d) c.texto = j.M.libre ? `He puesto ${j.fichas.length} fichas de dominó en fila. Toca la primera.` : `Dominó, «${j.M.nombre}», con ${plural(j.usadas, 'ficha', 'fichas')}. Toca la primera y mira cómo cae.`; else delete c.texto; } }
function delEnlace() { const m = /^#d=([\w!~*.-]+)$/.exec(location.hash); return !!m && j.lee(m[1]); }
function abre(n) { j.carga(n); ajeno = false; prepara(); }
function abreAjeno() { if (!delEnlace()) return false; ajeno = true; prepara(); return true; }
function prepara() { aviso = null; esc.monta(j); esc.v = null; general = null; dedo = null; trazos = 0; fallos = 0; tFinal = 0; lento = 1; presenta = j.grande && !calma ? 2.6 : 0; mide(0); if (presenta) esc.v = vistaFinal(); guia(); botones(); }

// ---------- el dedo ----------
let dedo = null; const xy = e => { const b = lienzo.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; };
function abajo(id, x, y) { if (dedo) return; presenta = 0; if (j.fase != 'pon' && !(j.M.libre && j.fase == 'corre')) return; dedo = { id, x, y, f: esc.cual(x, y), dibuja: false }; }
function mueve(id, x, y) {
  if (dedo?.id != id || j.fase != 'pon') return; if (!dedo.dibuja) { if (hypot(x - dedo.x, y - dedo.y) < 9) return; const p = esc.toca(dedo.x, dedo.y); if (!p) return; dedo.dibuja = true; let f = dedo.f; if (!f) f = j.fichas.find(o => !o.sig.length && o.k == 1 && hypot(o.x - p[0], o.z - p[1]) < 4) || null; if (f && f.k > 1) f = null; j.empieza(...p, f); puestas = 0; }
  const p = esc.toca(x, y); if (p) j.sigue(...p); }
function arriba(id, cancela) { if (dedo?.id != id) return; const d = dedo; dedo = null; if (d.dibuja) { if (j.acaba()) { trazos++; usado = true; } botones(); } else if (d.f && !cancela) empuja(d.f); guia(); }
function empuja(f) { son.abre(); if (j.empuja(f)) { usado = true; frase(''); botones(); } }
lienzo.addEventListener('pointerdown', e => { if (e.button > 0) return; son.abre(); cierra(); try { lienzo.setPointerCapture(e.pointerId); } catch { /* ya se ha ido */ } abajo(e.pointerId, ...xy(e)); });
lienzo.addEventListener('pointermove', e => { if (dedo) for (const c of e.getCoalescedEvents?.().length ? e.getCoalescedEvents() : [e]) mueve(e.pointerId, ...xy(c)); else if (e.pointerType == 'mouse') lienzo.style.cursor = j.fase == 'pon' ? esc.cual(...xy(e), 14) ? 'pointer' : 'crosshair' : ''; });
lienzo.addEventListener('pointerup', e => arriba(e.pointerId)); lienzo.addEventListener('pointercancel', e => arriba(e.pointerId, true)); lienzo.addEventListener('contextmenu', e => e.preventDefault());
// Teclado: Intro o espacio, empujar; flechas, plantar desde la última fila; Z o retroceso, deshacer
const FL = { ArrowUp: 0, ArrowLeft: .45, ArrowRight: -.45 };
function planta(g) { if (j.fase != 'pon') return; const f = j.trazos.at(-1)?.fichas.at(-1) || j.puntas[0] || j.fichas.findLast(f => f.k == 1), a = f.giro + g; if (f.sig.length) return; j.empieza(f.x, f.z, f); j.sigue(f.x + sin(a) * 2.15, f.z + cos(a) * 2.15); if (j.acaba()) trazos++; usado = true; botones(); guia(); }
addEventListener('keydown', e => { if (e.target.closest?.('button,a')) return; if (e.key in FL) { e.preventDefault(); son.abre(); planta(FL[e.key]); } else if (e.key == 'Enter' || e.key == ' ') { e.preventDefault(); if (e.repeat) return; son.abre(); if (j.fase == 'fin') j.M.libre && !ajeno ? otra() : siguiente(); else if (j.fase == 'pon') empuja(j.primera); } else if (e.key == 'Backspace' || e.key.toLowerCase() == 'z') deshacer(); });

function deshacer() { if (j.deshace()) { son.abre(); son.quita(); botones(); guia(); } }
function otra() { son.abre(); j.levanta(); botones(); }
function siguiente() { son.abre(); abre(ajeno ? j.n : j.n + 1); }
const cierra = () => { $('#panel').hidden = true; $('#ajustes').setAttribute('aria-expanded', false); };
$('#deshacer').onclick = deshacer; $('#otra').onclick = otra; $('#sigue').onclick = siguiente; $('#vacia').onclick = () => { cierra(); if (j.fase == 'fin') j.levanta(); else { j.vacia(); son.quita(); } if (j.fase == 'pon') { trazos = 0; guia(); botones(); } };
$('#ajustes').onclick = () => { const a = $('#panel').hidden; $('#panel').hidden = !a; $('#ajustes').setAttribute('aria-expanded', a); }; $('#son').onclick = e => { son.abre(); e.currentTarget.setAttribute('aria-pressed', son.calla()); }; if (!tactil) $('#teclas').hidden = false;
MESAS.forEach((m, i) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = m.libre ? 'Libre' : i + 1; b.setAttribute('aria-label', m.nombre); b.onclick = () => { son.abre(); cierra(); usado = true; abre(i); }; $('#mesas').append(b); });

// ---------- la cámara ----------
function vistaGeneral() { const W = esc.W, H = esc.H, [x0, x1, z0, z1] = j.M.zona, L = { l: 10, r: W - 10, t: $('header').getBoundingClientRect().bottom + 4, b: $('#barra').getBoundingClientRect().top - 6 }; az = W > H * 1.05 ? j.M.lado ?? PI / 2 : 0; const P = []; for (const x of [x0 - 1, x1 + 1]) for (const z of [z0 - 1, z1 + 1]) P.push([x, 0, z]); P.push([(x0 + x1) / 2, 4.8, z0]); return esc.encaja(P, az, az ? .84 : .98, L); }
function vistaFinal() { const g = j.grande, h = g.k * FICHA.alto, w = g.k * 1.2, ancho = esc.W > esc.H, L = { l: 14, r: esc.W - 14, t: 80, b: esc.H - 80 }, P = [[g.x - w, 0, g.z], [g.x + w, h * 1.05, g.z], [g.x - w, h * 1.05, g.z], [g.x + w, 0, g.z - h], [g.x - w, 0, g.z - h], [g.x, 20, g.z + h * (ancho ? 1.3 : .95)]]; return esc.encaja(P, ancho ? .95 : .5, .3, L); }
function mide(dt) {
  if (esc.tamano(lienzo.clientWidth, lienzo.clientHeight) || !general) { general = vistaGeneral(); if (!esc.v || j.fase == 'pon' && !presenta) esc.v = null; } let v = general, prisa = 1; presenta = max(0, presenta - dt);
  if (presenta > 1.5) v = vistaFinal(); else if (presenta) prisa = 1.2; const f = j.frente, g = j.grande;
  if (g && !calma && j.fase == 'fin') v = vistaFinal(); // la grande se queda a la vista
  if (!calma && j.fase == 'corre' && f && !(j.M.libre && dedo)) { // baja y cerca, detrás de la ola y un poco de lado
    if (g?.cae || g && f == g.ant && f.c.derecha < .9) { v = vistaFinal(); prisa = 1.15; } else if (!j.tFin || j.t - j.tFin < .5) { const k = f.k, h = j.lista.slice(-5).filter(o => o.k == k && j.nCae - o.cae < 4); let X = 0, Z = 0, S = 0, C = 0, abre = 0; for (const o of h) { X += o.x / h.length; Z += o.z / h.length; S += sin(o.giro); C += cos(o.giro); } for (const o of h) abre = max(abre, hypot(o.x - X, o.z - Z) - 4); /* con dos frentes, la cámara mira al medio y se aparta */ const rumbo = atan2(S, C), e = max(1, .92 / min(1, esc.W / esc.H) ** .55), a = esc.v.az, atras = rumbo + PI, p = 4 * k ** .9, d = (32 + abre * 2.4) * e * k ** .86, al = k > 2 ? .32 : .58 + min(.3, abre * .04), x = X + sin(rumbo) * p, z = Z + cos(rumbo) * p; const tapa = l => j.cosas.some(c => { if (!c.r) return false; const u = (c.x - x) * sin(l) + (c.z - z) * cos(l), w = abs((c.x - x) * cos(l) - (c.z - z) * sin(l)); return u > 0 && u * Math.tan(al) < c.alto * 1.7 && w < c.r + 5; }) ? 3 : 0; /* por el lado que no tape la taza */ const l = [atras + .6, atras - .6, atras].sort((m, n) => abs(giro(m - a)) + tapa(m) - abs(giro(n - a)) - tapa(n))[0]; v = { x, y: f.y + 2.2 * k, z, az: l, al, d }; prisa = calma ? 1 : 1.25; } }
  esc.lleva(v, dt, prisa); }
const giro = a => a - 2 * PI * Math.round(a / (2 * PI));
// La cámara lenta: justo antes de que caiga la última, o de que la ola llegue a una campana
function compas() { if (calma || j.fase != 'corre') return 1; const g = j.grande; if (g) return g.ant.cae && g.c.derecha > .985 && !g.cae ? .3 : 1; const f = j.frente; return f && !j.tFin && j.campanas.some(c => !c.sonada && hypot(c.x - f.x, c.z - f.z) < 5.2) ? .3 : 1; }

// ---------- cada cuadro ----------
let vib = 0; const vibra = p => { try { navigator.vibrate?.(p); } catch { /* sin permiso */ } };
function vida(dt) {
  t += dt; lento += (compas() - lento) * min(1, dt * 14); j.paso(dt * lento); let n = 0;
  for (const s of j.sucesos) {
    if (s.q == 'pon') { son.pon(puestas++); if (puestas % 2) vibra(4); botones(); } else if (s.q == 'golpe') { n++; if (j.grande && s.f == j.grande && s.suelo && s.v > 40) cataplum(); else son.clic(s.k, s.v, s.suelo, lento); }
    else if (s.q == 'campana') { son.campana(s.c.k, s.c.i); esc.suena(s.c.i, s.f?.giro ?? 0); if (s.f == j.grande) cataplum(); else vibra(s.c.k > 5 ? [40, 40, 200] : [15, 40, 25]); }
    else if (s.q == 'seco') frase('No quedan fichas. Deshaz algún trazo.'); else if (s.q == 'nocabe') frase('Ahí no cabe una rama. Prueba una ficha antes.');
    else if (s.q == 'parada') { fallos++; tFinal = 1; if (s.desfase) { aviso = { n: j.fichas.length, dice: `La que está más ${j.antes == j.campanas[0] ? 'cerca' : 'lejos'} se adelantó: le ${a1(s.desfase)} de rodeo.` }; frase(aviso.dice); } else frase(j.campanas.some(c => c.sonada) ? 'Una sí. La otra se ha parado en la marca.' : 'Aquí se ha parado.'); botones(); }
    else if (s.q == 'levanta') { son.levanta(s.n || j.nCae); } else if (s.q == 'depie') { trazos = 0; botones(); guia(); }
    else if (s.q == 'fin') { if (j.M.libre) frase(plural(s.caidas, 'ficha caída.', 'fichas caídas.')); else { const u = j.usadas, m = marcas[j.M.id], mejor = !ajeno && !(m <= u); frase((j.grande ? '¡La más grande, tumbada! ' : j.M.juntas ? '¡A la vez! ' : j.campanas.length > 1 ? '¡Las dos! ' : '¡Suena! ') + `Con ${plural(u, 'ficha', 'fichas')}` + (ajeno ? '. ¿Con menos?' : !(m > 0) ? '.' : mejor ? `: tu mejor marca. Antes, ${m}.` : m == u ? ', como tu mejor marca.' : `. Tu mejor marca: ${m}.`)); if (mejor) marcas[j.M.id] = u; if (!ajeno) hechas = max(hechas, min(RETOS - 1, j.n + 1)); try { localStorage.setItem('domino.marcas', JSON.stringify(marcas)); localStorage.setItem('domino.mesa', hechas); } catch { /* sin memoria */ } } botones(); }
  } j.sucesos.length = 0; if (n && t - vib > .06) { vib = t; vibra(min(12, 4 + n * 2)); }
  if (tFinal && (tFinal -= dt) <= 0) { tFinal = 0; if (j.fase == 'parada') j.levanta(); } }
let tiembla = 0; const cataplum = () => { if (t - tGolpe < 1) return; tGolpe = t; son.retumba(); vibra([70, 30, 260]); tiembla = 1; };
// La primera ficha cede un poco, dos veces, y para: pide el toque
function amago() { if (j.fase != 'pon' || usado && (trazos || j.puntas.length || t % 9 > 1) || dedo) return j.fase == 'pon' && !usado ? 0 : null; const u = t % 2.6; return calma ? 0 : .13 * (u < .5 ? sin(PI * u / .5) : u < .9 ? .55 * sin(PI * (u - .5) / .4) : 0); }
function pon(dt) { esc.pon(j, dt * lento, amago(), t); if (tiembla > .01) { tiembla *= exp(-dt * 3.2); const c = esc.cam, a = tiembla * esc.v.d * .008; c.position.y += a * sin(t * 71); c.position.x += a * .6 * sin(t * 53); c.updateMatrixWorld(); } }
let ta = 0, fps = 60, mal = 0, cuadros = 0, ms = 0, quieto = 0, firma = '';
function bucle(T) {
  requestAnimationFrame(bucle); const d = (T - ta) / 1000; ta = T; if (d <= 0 || d > .5) return; const dt = min(d, 1 / 30), a = performance.now(); vida(dt); ms += (performance.now() - a - ms) * .05; mide(dt); pon(dt);
  const v = esc.v, f = [esc.W, esc.H, esc.q, j.n, j.fichas.length, j.fase, v.x.toFixed(1), v.d.toFixed(1), v.az.toFixed(2)].join(); quieto = f != firma || j.m.despiertas.length || dedo || j.puntas.length || amago() != null || j.fase == 'levanta' ? 0 : quieto + dt; firma = f; if (quieto < 1) esc.pinta(); // con todo quieto no se vuelve a pintar: ahorra batería
  fps += (1 / d - fps) * .05; if (++cuadros > 60) { mal = fps < 42 ? mal + d : 0; if (mal > 1) { mal = 0; cuadros = 0; if (esc.escala > .6) esc.escala *= .82; else if (esc.r.shadowMap.type != 1) { esc.r.shadowMap.type = 1; esc.sol.shadow.mapSize.set(1024, 1024); esc.sol.shadow.map?.dispose(); esc.sol.shadow.map = null; esc.rS = 0; esc.s.traverse(o => { if (o.material) for (const m of [o.material].flat()) m.needsUpdate = true; }); } } } // si va justo, menos nitidez y luego sombras sencillas
  if (q.has('fps')) $('#fps').textContent = `${fps.toFixed(0)} fps · física ${ms.toFixed(1)} ms · ${j.fichas.length} fichas, ${j.m.despiertas.length} despiertas · ${esc.r.domElement.width}×${esc.r.domElement.height}`;
}
document.addEventListener('visibilitychange', () => { if (document.hidden) son.c?.suspend(); else son.c?.resume(); }); lienzo.addEventListener('webglcontextrestored', () => location.reload());
// Para las pruebas: ?mesa=1…7 abre esa; ?para no arranca el bucle y domino.haz(segundos) adelanta el reloj
window.domino = { j, esc, son, abre, empuja, abajo, mueve, arriba, otra, get frase() { return dicho; }, haz(s) { for (let i = 0; i < s * 60; i++) { vida(1 / 60); mide(1 / 60); esc.fichas.pon(j, 1 / 60, 0); } pon(0); } };
if (!abreAjeno()) abre(q.has('mesa') ? max(0, min(MESAS.length - 1, q.get('mesa') - 1 || 0)) : hechas); addEventListener('hashchange', () => { if (location.hash) abreAjeno(); }); if (q.has('para')) { pon(0); esc.pinta(); } else requestAnimationFrame(bucle); document.body.classList.add('lista');
