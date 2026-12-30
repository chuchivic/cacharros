import { Vector3 } from 'three';
import { Tostada, MESA, BAJA, ALTA, GRUESO } from './fisica.js';
import { Escena, suave, GIRO, FANTASMAS, AGUJERO } from './escena.js';
import { Sonido } from './sonido.js';
const $ = s => document.querySelector(s), { min, max, abs, hypot, random, PI, sin, cos, atan2, exp, log } = Math, lim = (v, a, b) => v < a ? a : v > b ? b : v, q = new URLSearchParams(location.search), nodo = $('#escena'), calma = matchMedia('(prefers-reduced-motion:reduce)').matches, tactil = matchMedia('(pointer:coarse)').matches;
let esc; try { esc = new Escena(nodo); } catch (e) { console.error(e); $('#no').textContent = 'Este navegador no puede dibujar la cocina. Prueba con otro más nuevo.'; $('#no').hidden = false; throw e; }
const son = new Sonido, DESPACIO = .3, MANOTAZO = 1700; // m/s que admite la tostada empujada con calma; px/s a partir de los que es un manotazo
let t = 0, h = MESA, hMeta = MESA, lento = 1, fase = 'entra', tf = 0, tos = null, z = 0, sesgo = 0, estela = [], tE = 0, velo = 0, meta = null, rapido = 0, caidas = 0, altas = 0, contado = false, ultima = null, tMueve = -9, raton = null, sacude = 0, roza = 0;
const manotazo = () => rapido > 0;

// ---------- lo que se dice ----------
let dicho = ''; const frase = s => { if (s != dicho) $('#frase').textContent = dicho = s; };
const giro = v => v < .3 ? 'un cuarto de vuelta' : v < .42 ? 'poco más de un cuarto de vuelta' : v < .62 ? 'media vuelta' : v < .7 ? 'algo más de media vuelta' : v < .9 ? 'tres cuartos de vuelta' : v < 1.17 ? 'una vuelta entera' : 'más de una vuelta';
const metros = m => m < .995 ? `${Math.round(m * 100)} cm` : `${m.toFixed(2).replace('.', ' m ')}`.replace(/ m 00$/, ' m');
function veredicto() {
  const g = giro(tos.alLlegar / (2 * PI)), normal = abs(tos.h - MESA) < .12, r = ultima = { h: tos.h, buena: tos.buena, mano: tos.mano };
  if (r.mano) return frase(r.buena ? 'Del manotazo no le ha dado tiempo a girar. También vale.' : 'Por la mantequilla. Ni a manotazos.');
  if (!r.buena) return frase(caidas == 1 ? 'Por la mantequilla. Prueba otra.' : tos.h > 1.15 ? `Por la mantequilla: ${g}. Sube más la mesa.` : normal && caidas > 2 ? `Siempre ${g}. Sube la mesa y verás.` : normal ? 'Otra vez. Ahora sube la mesa.' : `Por la mantequilla: ${g}. Prueba con la mesa más alta.`);
  if (tos.h > 1.15) { altas++; return frase(`¡Por el lado bueno! Le ha dado tiempo a ${g}.`); } frase(tos.h < .5 ? 'Por el lado bueno: tan baja, ni gira.' : 'Por el lado bueno. Eso sí que es suerte.');
}

// ---------- una tostada detrás de otra ----------
function sale() { fase = 'entra'; tf = 0; tos = new Tostada(h, -.16); z = (random() - .5) * .04; sesgo = (random() - .5) * .16; meta = null; rapido = 0; son.clac(); sacude = 1; }
function cae() { fase = 'cae'; tf = 0; estela = []; tE = 0; velo = 1; $('#fin').hidden = true; tos.mano = manotazo(); arrastra = null; if (raton) raton.t = max(raton.t, 0); }
function llega() {
  fase = 'suelo'; tf = 0; caidas++; esc.marca(tos.h, tos.buena); veredicto(); if (tos.buena) son.premio(); if (raton) recogida(); esc.vieja.visible = true; raton = { t: -1.3, x: tos.x, z, s: sesgo, g: tos.g };
}
function recogida() { raton = null; esc.vieja.visible = false; esc.bicho.visible = false; }
// el ratón sale de su agujero, se mete debajo de la tostada y se la lleva a cuestas
function anda(dt) {
  const r = raton; r.t += dt; const [ax, az] = AGUJERO, dx = r.x - ax, dz = r.z - az, d = hypot(dx, dz), ida = d / 1.05, carga = .45, vuelta = d / .8, ir = atan2(-dz, dx); let x, zz, rumbo, mueve = true, alza = 0;
  if (r.t < 0) { esc.pon(esc.vieja, r.x, GRUESO / 2 + (cos(r.g) < 0 ? .002 : 0), r.g, r.z, r.s); esc.bicho.visible = false; return; }
  if (!r.dicho) { r.dicho = 1; son.chilla(); }
  if (r.t < ida) { const u = r.t / ida * (1 - .06 / d); x = ax + dx * u; zz = az + dz * u; rumbo = ir; }
  else if (r.t < ida + carga) { const u = (r.t - ida) / carga; mueve = u < .5; x = r.x - dx / d * .06 * (1 - suave(u * 2)); zz = r.z - dz / d * .06 * (1 - suave(u * 2)); alza = suave(u * 1.4); rumbo = ir + PI * suave(u * 1.6 - .5); }
  else { const u = (r.t - ida - carga) / vuelta; if (u > 1.12) return recogida(); x = r.x - dx * u; zz = r.z - dz * u; alza = 1; rumbo = ir + PI; }
  esc.corre(x, zz, rumbo, t * 42, mueve); if (mueve && (r.p = (r.p || 0) + dt) > .075) { r.p = 0; son.pasitos(); }
  const lleva = r.t > ida + carga; esc.pon(esc.vieja, lleva ? x : r.x, GRUESO / 2 + .057 * alza + (lleva ? abs(sin(t * 42)) * .005 : 0), r.g + (lleva ? sin(t * 42) * .04 : 0), lleva ? zz : r.z, r.s);
}

// ---------- el dedo: en la tostada o de lado, la empuja; hacia arriba y abajo, mueve la mesa ----------
let arrastra = null, dedo = null; const xy = e => { const b = nodo.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; };
const enTostada = (x, y) => { if (fase != 'mesa') return false; const [a, b] = esc.enPantalla(tos.x, h, z); return hypot(x - a, y - b) < max(46, .085 * esc.pxm); };
function abajo(id, x, y) { if (dedo != null) return; dedo = id; arrastra = { x, y, xa: x, ya: y, ta: performance.now(), v: 0, que: enTostada(x, y) ? 'pan' : '', h0: hMeta, x0: tos?.x ?? 0 }; }
function mueve(id, x, y, T = performance.now()) {
  if (id != dedo || !arrastra) return; const a = arrastra; if (!a.que) { if (hypot(x - a.x, y - a.y) < 8) return; a.que = abs(x - a.x) > abs(y - a.y) * 1.1 ? 'pan' : 'mesa'; a.x = x; a.y = y; a.h0 = hMeta; a.x0 = tos?.x ?? 0; }
  const dt = max(4, T - a.ta); a.v += ((x - a.xa) / dt * 1000 - a.v) * min(1, dt / 30); a.xa = x; a.ya = y; a.ta = T;
  if (a.que == 'pan') { if (fase != 'mesa') return; const k = 1 / esc.pxm; meta = max(-.2, a.x0 + (x - a.x) * k / cos(GIRO) + max(0, y - a.y) * k * .35); if (a.v > MANOTAZO && caidas >= 2) { rapido = lim(a.v / 1500, 1.35, 2); meta = 1; } }
  else pideMesa(a.h0 * exp((a.y - y) / 215));
}
function arriba(id) { if (id != dedo) return; dedo = null; arrastra = null; }
function pideMesa(v) { v = lim(v, BAJA, ALTA); if (abs(v - MESA) < .035) v = MESA; if (fase == 'cae') return; hMeta = v; tMueve = t; if (!$('#fin').hidden) $('#fin').hidden = true; }
nodo.addEventListener('pointerdown', e => { if (e.button > 0) return; son.abre(); cierra(); try { nodo.setPointerCapture(e.pointerId); } catch { /* ya se ha ido */ } abajo(e.pointerId, ...xy(e)); });
nodo.addEventListener('pointermove', e => { if (e.pointerId == dedo) for (const c of e.getCoalescedEvents?.().length ? [e.getCoalescedEvents().at(-1)] : [e]) mueve(e.pointerId, ...xy(c), c.timeStamp); else if (e.pointerType == 'mouse') nodo.style.cursor = enTostada(...xy(e)) ? 'grab' : 'ns-resize'; });
for (const n of ['pointerup', 'pointercancel']) nodo.addEventListener(n, e => arriba(e.pointerId)); nodo.addEventListener('contextmenu', e => e.preventDefault());
nodo.addEventListener('wheel', e => { e.preventDefault(); pideMesa(hMeta * exp(-e.deltaY / 900)); }, { passive: false });
addEventListener('keydown', e => { if (e.target.closest?.('button,a')) return; if (e.key == 'ArrowUp' || e.key == 'ArrowDown') { e.preventDefault(); pideMesa(hMeta * (e.key == 'ArrowUp' ? 1.07 : 1 / 1.07)); } else if (e.key == ' ' || e.key == 'ArrowRight') { e.preventDefault(); son.abre(); if (fase == 'mesa') { rapido = e.shiftKey ? 1.7 : 0; meta = 1; } } });
const cierra = () => { $('#panel').hidden = true; $('#ajustes').setAttribute('aria-expanded', false); };
$('#ajustes').onclick = () => { const a = $('#panel').hidden; $('#panel').hidden = !a; $('#ajustes').setAttribute('aria-expanded', a); }; $('#son').onclick = e => { son.abre(); e.currentTarget.setAttribute('aria-pressed', son.calla()); }; if (!tactil) $('#teclas').hidden = false;

// ---------- cada cuadro ----------
let hSuena = h;
function vida(dt) {
  t += dt; tf += dt; if (fase != 'cae') { h += (hMeta - h) * min(1, dt * 14); if (abs(hMeta - h) < .0004) h = hMeta; if (abs(log(h / hSuena)) > .07) { son.sube(h); hSuena = h; navigator.vibrate?.(4); } }
  let T = 1; if (fase == 'cae' && !calma) { const queda = tos.y; T = tos.fase == 'suelo' ? 1 : tos.g < .3 && !tos.mano ? .75 : queda < .16 ? .14 : .3; } lento += (T - lento) * min(1, dt * 14);
  if (fase == 'mesa' || fase == 'cae') {
    if (fase == 'mesa') { tos.y += h - tos.h; tos.h = h; const tope = manotazo() ? rapido : DESPACIO * (.9 + .2 * tos.pulso); tos.empuje = meta == null ? 0 : lim((meta - tos.x) / .05, -tope, tope); roza = abs(tos.vx); }
    tos.paso(dt * lento); if (fase == 'mesa' && tos.fase != 'mesa') cae();
    if (fase == 'cae') { roza = 0; if (tos.fase == 'cae' && tos.g > .1 && tos.y > .075) { tE -= dt * lento; if (tE <= 0 && estela.length < FANTASMAS) { tE = .036; estela.push({ x: tos.x, y: tos.y, g: tos.g, z, s: sesgo }); } } }
    for (const g of tos.golpes) { if (g.fuerza > .5 && (tos.tG ?? -9) < t - .06) { tos.tG = t; if (g.unta) { son.plof(g.fuerza); navigator.vibrate?.(18); esc.salta(tos.x, z, 10, g.fuerza, true); if (!tos.mancha) { tos.mancha = 1; esc.mancha(tos.x, z, g.fuerza); } } else { son.crac(g.fuerza); navigator.vibrate?.(9); esc.salta(g.x, z, 9, g.fuerza, false); } } } tos.golpes.length = 0;
    if (tos.fase == 'quieta' && fase == 'cae') llega();
  } else roza = 0;
  if (fase == 'suelo' && tf > 1.7 && !(arrastra?.que == 'mesa')) { if (altas && !contado) { contado = true; $('#fin').hidden = false; } sale(); }
  if (fase == 'entra') { if (tf > .5 && !tos.posada) { tos.posada = 1; son.posa(); } if (tf > .8 && !tos.untada) { tos.untada = 1; son.unta(); } if (tf > 1.15) { fase = 'mesa'; tos.pulso = random(); tos.h = h; tos.y = h + GRUESO / 2; } }
  if (raton) anda(dt); sacude *= exp(-dt * 9); son.sigue(roza, fase == 'cae' && tos.fase == 'cae' ? hypot(tos.vx, tos.vy) * (.4 + lento * .6) : 0);
  velo += ((fase == 'entra' && caidas && tf > 1 || fase == 'mesa' && meta == null || fase != 'mesa' ? 1 : 0) - velo) * min(1, dt * 6); if (t - tMueve < .5 && fase != 'suelo' && fase != 'cae') { estela = []; }
}
function dibuja(dt) {
  esc.sube(h); const o = esc.tostada, u = tf; o.visible = !!tos && fase != 'suelo';
  if (fase == 'entra') { // de la ranura a la mesa, dando una voltereta, y la mantequilla se extiende
    const k = min(1, u / .5), x0 = -.4, z0 = -.13 + .028, X = x0 + (-.16 - x0) * k, Z = z0 + (z - z0) * k, Y = .17 + 1.05 * k - 1.213 * k * k + GRUESO / 2 * k; o.position.set(X, h + max(GRUESO / 2, Y * (k < 1 ? 1 : 0) + (k < 1 ? 0 : GRUESO / 2)), Z); o.rotation.set((1 - suave(k)) * PI / 2, sesgo * k, 0, 'YZX'); const m = suave((u - .62) / .5), n = o.unta; n.visible = u > .6; n.scale.set(.25 + .75 * m, 1 + 3.5 * (1 - m), .25 + .75 * m); n.position.y = -GRUESO / 2 * 3.5 * (1 - m);
  } else if (tos) { o.unta.scale.set(1, 1, 1); o.unta.position.y = 0; o.unta.visible = true; esc.pon(o, tos.x, tos.y, tos.g, z, sesgo); }
  // la que espera en la tostadora
  const e = esc.espera, dentro = fase == 'entra' && u < .9 ? 0 : suave(fase == 'entra' ? (u - .9) / .3 : 1); e.position.set(-.4, h + .12 + .045 * dentro + sacude * .012, -.13 + .028); e.rotation.set(PI / 2, 0, 0, 'YZX'); e.scale.setScalar(.98); e.visible = dentro > 0 || u > .3;
  esc.palanca.position.y = .12 - .03 * (1 - dentro) * (1 - sacude); esc.brasa.emissiveIntensity = fase == 'suelo' ? min(1.6, tf * 1.4) : max(0, 1.2 * sacude); esc.tosta.position.y = sacude * .006; esc.tosta.rotation.z = sacude * .03 * sin(t * 60);
  esc.estela(estela, velo); esc.marcas.forEach(m => { m.t += dt; m.scale.setScalar(.56 * (1 + .9 * exp(-m.t * 5) * cos(m.t * 13)) * min(1, m.t * 9)); }); esc.mueveMigas(dt * lento);
}
let L = null; const libre = () => ({ t: $('header').getBoundingClientRect().bottom + 4, b: ($('#fin').hidden || innerHeight < 480 && innerWidth >= 560 ? $('#ajustes') : $('#fin')).getBoundingClientRect().top - 6 }), ojo = new Vector3;
function mide(dt) {
  const W = nodo.clientWidth, H = nodo.clientHeight, n = libre(), k = dt > .5 ? 1 : 1 - exp(-dt * 5); L = L ? { t: L.t + (n.t - L.t) * k, b: L.b + (n.b - L.b) * k } : n; const ancho = max(120, L.b - L.t) / W; // metros de alto por metro de ancho
  let alto = max(h + .34, .86 * min(ancho, 1.35)), prisa = 3.2; ojo.set(.07, h / 2 + .06, 0);
  if (fase == 'cae' && !calma && tf > .15) { alto = max(.62, min(.8, h * .75), .6 * min(ancho, 1.3)); ojo.set(tos.x * .8 + .02, max(alto * .33, tos.y - .02), 0); prisa = 7; } else if (fase == 'suelo' && !calma && tf < .75) { alto = max(.55, .5 * min(ancho, 1.3)); ojo.set(tos.x * .85, alto * .28, 0); prisa = 5; }
  else if ((fase == 'mesa' || fase == 'entra' && tf > .4) && h > 1.25 && t - tMueve > 1.1 && $('#fin').hidden && !(arrastra?.que == 'mesa')) { alto = max(.85, .8 * min(ancho, 1.3)); ojo.set(.0, h - .06, 0); prisa = 3; }
  else if (fase == 'suelo' && tos.x > .35) { ojo.x = tos.x * .45; alto = max(alto, (tos.x * .8 + .5) * ancho); }
  esc.encuadra(W, H, L, ojo, alto, dt, prisa);
  const a = $('#alto'), ve = t - tMueve < 1.4 && fase != 'cae'; a.classList.toggle('ve', ve); if (ve) { a.textContent = metros(h) + (h == MESA ? ': una mesa normal' : ''); const [x, y] = esc.enPantalla(0, h, .3); a.style.transform = `translate(${lim(x + 14, 8, W - a.offsetWidth - 8)}px,${lim(y - 14, L.t, L.b - 30)}px)`; }
}
let ta = 0, fps = 60, mal = 0, cuadros = 0, quieto = 0, medida = '';
function bucle(T) {
  requestAnimationFrame(bucle); const d = (T - ta) / 1000; ta = T; if (d <= 0 || d > .5) return; const dt = min(d, 1 / 30); vida(dt); mide(dt); dibuja(dt);
  const m = [esc.W, esc.H, esc.q].join(); quieto = fase != 'mesa' || meta != null || dedo != null || raton || t - tMueve < 3 || m != medida ? 0 : quieto + dt; medida = m; if (quieto < 3) esc.pinta(); // con todo quieto no se vuelve a pintar: ahorra batería
  fps += (1 / d - fps) * .05; if (++cuadros > 60) { mal = fps < 42 ? mal + d : 0; if (mal > 1) { mal = 0; cuadros = 0; if (esc.escala > .55) esc.escala *= .82; else if (esc.r.shadowMap.type != 1) { esc.r.shadowMap.type = 1; esc.sol.shadow.mapSize.set(1024, 1024); esc.sol.shadow.map?.dispose(); esc.sol.shadow.map = null; esc.s.traverse(o => { if (o.material?.needsUpdate !== undefined) o.material.needsUpdate = true; }); } } } // si va justo, menos nitidez y luego sombras sencillas
  if (q.has('fps')) $('#fps').textContent = `${fps.toFixed(0)} fps · ${esc.r.domElement.width}×${esc.r.domElement.height} · ${esc.r.info.render.calls} llamadas`;
}
document.addEventListener('visibilitychange', () => { if (document.hidden) { dedo = null; arrastra = null; son.c?.suspend(); } else son.c?.resume(); }); nodo.addEventListener('webglcontextrestored', () => location.reload());
// Para las pruebas: ?para no arranca el bucle y tostada.haz(segundos) adelanta el reloj y pinta el último cuadro
window.tostada = { esc, son, abajo, mueve, arriba, pideMesa, empuja(r = 0) { rapido = r; meta = 1; }, get estado() { return { fase, h, caidas, altas, frase: dicho, g: tos?.g, x: tos?.x, ultima, raton: !!raton }; }, haz(s, pinta = true) { for (let i = 0; i < s * 60; i++) { vida(1 / 60); mide(1 / 60); dibuja(1 / 60); } if (pinta) esc.pinta(); return this.estado; } };
frase('Empuja la tostada.'); sale(); tf = .3; mide(1); dibuja(0); if (q.has('para')) esc.pinta(); else requestAnimationFrame(bucle); document.body.classList.add('lista');
