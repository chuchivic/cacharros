import { Cuerpo } from './fisica.js'; import { VERSIONES, COSAS, forma } from './cosas.js'; import { Trozos } from './trozos.js'; import { Escena } from './escena.js'; import { Sonido } from './sonido.js';
const $ = s => document.querySelector(s), { min, max, abs, hypot, random } = Math, q = new URLSearchParams(location.search), lienzo = $('#escena'), tactil = matchMedia('(pointer:coarse)').matches, calma = matchMedia('(prefers-reduced-motion:reduce)').matches, ARRIBA = 4.05;
let esc; try { esc = new Escena(lienzo); } catch (e) { console.error(e); $('#no').textContent = 'Este navegador no puede dibujar la prensa. Prueba con otro más nuevo.'; $('#no').hidden = false; throw e; }
const son = new Sonido, tr = new Trozos, pl = { y: 6, vy: 0 }; let c = null, m = null, id = '', F = null, fase = 'llega', tf = 0, t = 0, carga = 0, tension = 0, cep = null, lento = 1, tLento = 0, cerca = 0, msF = 0;
let tanda = [], n = 0, apuesta = '', libre = false, aciertos = 0, reventada = false, fondo = false, quieta = 0, tocada = false, resuelta = false, toco = false;

// ---------- lo que se recuerda: la vitrina y la racha ----------
let M = { vit: {}, tandas: 0, racha: 0 }; try { M = { ...M, ...JSON.parse(localStorage.getItem('prensa') || '{}') }; } catch { /* sin memoria se juega igual */ }
const guarda = () => { try { localStorage.setItem('prensa', JSON.stringify(M)); } catch { /* sin memoria */ } };
const pega = x => { const a = Int16Array.from(x, v => Math.round(v * 2000)), b = new Uint8Array(a.buffer); let s = ''; for (const k of b) s += String.fromCharCode(k); return btoa(s); }, despega = s => { const b = Uint8Array.from(atob(s), k => k.charCodeAt(0)); return Float32Array.from(new Int16Array(b.buffer), v => v / 2000); };
let muestra = null; function vitrina() { // las que quedan enteras se guardan enteras; las chafadas, tal como las dejaste
  const L = Object.keys(VERSIONES).map(k => { const v = VERSIONES[k], g = M.vit[k], o = { id: k, cosa: v.cosa, nombre: v.nombre }; if (!g) return o; if (k == 'sandia') { if (!muestra) { const f = forma('sandia'), T = new Trozos; T.parte(new Cuerpo(f, v), f.x); muestra = T.p.filter(p => p.cascara).sort((a, b) => b.r - a.r).slice(0, 3); } return { ...o, x: [0], trozos: muestra }; } const f = forma(v.cosa); let x = f.x; if (typeof g == 'string') try { const d = despega(g); if (d.length == x.length) x = d; } catch { /* se enseña entera */ } return { ...o, x, forma: f }; }); esc.llena(L, esc.W > esc.H ? 3 : 2); }

// ---------- lo que se dice y los botones ----------
let dicho = ''; const frase = s => { if (s != dicho) $('#frase').textContent = dicho = s; };
function botones() { const a = $('#apuesta'); a.hidden = libre || fase != 'mira' && fase != 'prensa'; a.classList.toggle('ya', !!apuesta); for (const b of a.children) b.setAttribute('aria-pressed', b.dataset.a == apuesta); const s = $('#sigue'); s.hidden = fase != 'hecho' && fase != 'fin'; s.textContent = fase == 'fin' ? 'Otra tanda' : n + 1 < tanda.length ? 'Siguiente' : 'A la vitrina'; }
function apuesto(a) { if (fase != 'mira' || libre) return; son.abre(); son.apuesta(); apuesta = a; frase(tactil ? 'Baja el dedo.' : 'Arrastra hacia abajo.'); botones(); }

// ---------- la tanda ----------
function reparte() { // la primera vez: una lata para probar y luego las tres cosas; la lata vuelve, pero llena
  if (!M.tandas) return ['vacia', 'sandia', 'goma', 'llena']; const L = Object.keys(COSAS).map(k => { const v = COSAS[k], falta = v.filter(i => !M.vit[i]); return falta.length == 1 && random() < .65 ? falta[0] : v[random() * 2 | 0]; }); for (let i = 2; i; i--) { const j = random() * (i + 1) | 0; [L[i], L[j]] = [L[j], L[i]]; } return L; }
function empieza() { tanda = q.has('cosas') ? q.get('cosas').split(',').filter(k => VERSIONES[k]) : reparte(); n = 0; aciertos = 0; pon(); }
function pon() { id = tanda[n]; m = VERSIONES[id]; F = forma(m.cosa); c = new Cuerpo(F, m); c.mueve(0, 4.2, 0); c.sube = 4.2; esc.estrena(m.cosa, id, F, c.n); tr.p = []; apuesta = ''; libre = !M.tandas && n == 0 && !q.has('cosas'); reventada = fondo = tocada = resuelta = toco = false; quieta = 0; fase = 'llega'; tf = 0; cep = null; frase(''); botones(); }
function sigue() { son.abre(); if (fase == 'hecho') { suelta(); if (n + 1 < tanda.length) { fase = 'barre'; tf = 0; cep = -7; son.barre(); } else { M.tandas++; guarda(); fase = 'fin'; tf = 0; vitrina(); const T = tanda.length - (libre0() ? 1 : 0), k = Object.keys(VERSIONES).filter(k => !M.vit[k]).length; frase(`${aciertos == T ? 'Pleno' : 'Aciertas'}: ${aciertos} de ${T}. ${k ? k == 1 ? 'Te falta una por ver.' : `Te faltan ${k} por ver.` : 'Vitrina completa.'}`); } botones(); } else if (fase == 'fin') empieza(); }
const libre0 = () => tanda.length == 4 && !q.has('cosas');
function resuelve(que) {
  if (resuelta) return; resuelta = true; const bien = que == apuesta, nueva = !M.vit[id]; if (libre) frase(m.dice + ' Ahora, a apostar.'); else { M.racha = bien ? M.racha + 1 : 0; if (bien) { aciertos++; son.bien(); } else son.mal(); frase((bien ? 'Acertaste. ' : 'No. ') + m.dice + (bien && M.racha > 2 ? ` Van ${M.racha} seguidas.` : '')); navigator.vibrate?.(bien ? [15, 50, 15] : 40); }
  M.vit[id] ||= 1; if (nueva) M.nueva = id; guarda(); fase = 'hecho'; botones(); }

// ---------- la mano: arrastrar baja la prensa, mantener también, y un toque suelto toca lo que hay ----------
let dedo = null, tecla = false, meta = ARRIBA; const xy = e => { const b = lienzo.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; }, puede = () => fase == 'mira' || fase == 'prensa' || fase == 'hecho';
function abajo(i, x, y) { if (dedo || !puede()) return; dedo = { i, x0: x, y0: y, y, h: pl.y, t: 0, baja: 0, va: false }; const a = esc.pantalla([0, 0, 0]), b = esc.pantalla([0, 1, 0]); dedo.u = 1.2 / max(20, a[1] - b[1]); }
function mueve(i, x, y) { if (dedo?.i !== i) return; dedo.y = y; if (abs(y - dedo.y0) > 9 || abs(x - dedo.x0) > 9) dedo.va = true; }
function arriba(i, x, y) { if (dedo?.i !== i) return; const d = dedo; dedo = null; if (!d.va && d.t < .3 && x != null) toca(x, y); }
const suelta = () => { dedo = null; tecla = false; };
function toca(x, y) { if (!c || !puede()) return; const [o, d] = esc.rayo(x, y), P = c.rayo(o, d); if (P) da(P, d); }
function da(P, d) { son.toque(id); navigator.vibrate?.(8); const w = m.olvida > 20 ? 1 : .9; c.toque(P, d, w); toco = true; if (id == 'llena' && reventada) tr.chorro(...P, 3, 2, { c: 1, dir: [0, .4, .4] }); if (fase == 'mira' && !libre && !apuesta) frase('¿Se aplasta, estalla o aguanta?'); }
lienzo.addEventListener('pointerdown', e => { if (e.button > 0) return; son.abre(); cierra(); try { lienzo.setPointerCapture(e.pointerId); } catch { /* ya se ha ido */ } abajo(e.pointerId, ...xy(e)); }); lienzo.addEventListener('pointermove', e => mueve(e.pointerId, ...xy(e))); lienzo.addEventListener('pointerup', e => arriba(e.pointerId, ...xy(e))); lienzo.addEventListener('pointercancel', e => arriba(e.pointerId)); lienzo.addEventListener('contextmenu', e => e.preventDefault());
addEventListener('keydown', e => { if (e.target.closest?.('button,a')) return; if (e.key == ' ' || e.key == 'ArrowDown') { e.preventDefault(); son.abre(); if (puede()) tecla = true; } else if ('123'.includes(e.key)) apuesto(['aplasta', 'estalla', 'aguanta'][e.key - 1]); else if (e.key == 't' || e.key == 'T') { son.abre(); if (c && puede()) toca(...esc.pantalla([c.c[0], c.c[1], c.c[2]])); } else if (e.key == 'Enter') sigue(); }); addEventListener('keyup', e => { if (e.key == ' ' || e.key == 'ArrowDown') tecla = false; }); addEventListener('blur', suelta);
for (const b of $('#apuesta').children) b.onclick = () => apuesto(b.dataset.a); $('#sigue').onclick = sigue; const cierra = () => { $('#panel').hidden = true; $('#ajustes').setAttribute('aria-expanded', false); }; $('#ajustes').onclick = () => { const a = $('#panel').hidden; $('#panel').hidden = !a; $('#ajustes').setAttribute('aria-expanded', a); }; $('#son').onclick = e => { son.abre(); e.currentTarget.setAttribute('aria-pressed', son.calla()); }; if (!tactil) $('#teclas').hidden = false;

// ---------- la prensa ----------
function prensa(dt, real) {
  let v; const cima = c ? c.cima() : 0, tope = c || tr.p.length ? m.fondo : .05; if (fase == 'llega' || fase == 'barre') meta = fase == 'barre' || tf < .5 ? 6 : ARRIBA; else if (dedo || tecla) {
    if (dedo) { dedo.t += real; const dy = dedo.y - dedo.y0; if (dy > -9 && (dedo.va || dedo.t > .28)) dedo.baja += real * (dy > 9 ? .7 : 2.3); meta = dedo.h - dy * dedo.u - dedo.baja; if (!dedo.va && dedo.t < .28) meta = dedo.h; } else meta = min(meta, pl.y) - real * 3.4;
    if (fase == 'mira' && !libre && !apuesta && meta < cima + .12) { meta = max(meta, cima + .12); if (pl.y < cima + .3 && !tocada) { tocada = true; frase('Primero, apuesta.'); const a = $('#apuesta'); a.classList.remove('pide'); void a.offsetWidth; a.classList.add('pide'); } } else tocada = false;
  } else meta = ARRIBA;
  meta = max(meta, tope - 1.6); const falta = meta - pl.y; v = falta < 0 ? max(-9, falta * 13) : min(7.5, falta * 9); const roza = c && pl.y < cima + .06; if (v < 0 && roza) v = max(v, -m.vel / (1 + 1.6 * carga)); if (v < 0 && !c && tr.p.length && pl.y < 1.6) v = max(v, -2.6);
  if (v <= 0 && pl.y < tope + .07 && meta < tope + .07) meta = min(meta, tope - .01); if (pl.y + v * dt < tope + (meta < tope ? .01 : 0)) { v = min(0, (tope - pl.y) / dt); if (!fondo && meta < tope) { fondo = true; son.tope(); esc.tiembla = max(esc.tiembla, .35); navigator.vibrate?.(25); if (!resuelta) frase('Suelta.'); } } pl.vy = v; if (roza && fase == 'mira' && (libre || apuesta)) { fase = 'prensa'; botones(); }
  const k = m && c ? min(1, c.fuerza / m.mide) * m.marca : 0, obj = v < .01 && pl.y <= tope + .02 && meta < tope ? min(1, .8 + (tope - meta) * .4) : c?.toca ? k : tr.p.length && !c && pl.y < .9 && meta < pl.y ? .3 : 0; carga += (obj - carga) * min(1, dt * 9);
}
const camara = (v, s) => { if (!calma) { lento = v; tLento = s; } };
function revienta() {
  reventada = true; esc.tiembla = calma ? .2 : 1.3; navigator.vibrate?.([60, 30, 90]); son.revienta(id); camara(.12, .75); const [x, , z] = c.c; if (id == 'sandia') { tr.parte(c, F.x); esc.revienta(tr.p); tr.chorro(x, pl.y * .6, z, 120, 11, { abre: 1.2 }); tr.chorro(x, pl.y * .7, z - .9, 170, 13, { abre: .95, dir: [0, .75, -.7], r: 1.25 }); tr.chorro(x, pl.y * .6, z + .5, 26, 13, { abre: .5, dir: [0, .35, 1], r: 1.3 }); c = null; }
  else { c.sale = 1.5; boca = [x + .3 * (random() < .5 ? -1 : 1), min(pl.y - .25, 1.7), z + .6]; dirB = [boca[0] > x ? .45 : -.45, .45, .75]; tr.chorro(...boca, 110, 14, { c: 2, abre: .7, dir: dirB, r: 1.9 }); } resuelve('estalla');
}
let boca = null, dirB = null;
function vida(real) {
  t += real; tf += real; tLento -= real; if (tLento <= 0) lento += (1 - lento) * min(1, real * 5); const dt = real * lento, a = performance.now();
  if (fase == 'llega') { const k = min(1, tf / .5), y = .3 + 3.9 * (1 - k * k); c.mueve(0, y - c.sube, 0); c.sube = y; }
  prensa(dt, real); const cp = fase == 'llega' && tf < .5 ? null : c; if (fase == 'llega') { if (tf > 1.1) { fase = 'mira'; frase(libre ? tactil ? 'Baja el dedo.' : 'Arrastra hacia abajo.' : m.cosa == 'pato' ? 'Tócalo y apuesta.' : 'Tócala y apuesta.'); botones(); } }
  if (fase == 'barre') { cep = -7 + tf * 11.5; if (cep > 7.5) { n++; tr.p = []; pon(); } }
  if (cp) { const s0 = cp.suelo; cp.paso(dt, pl, cep); if (!s0 && cp.suelo && !cp.posada) { cp.posada = true; son.posa(id, .5); } } tr.paso(dt, pl, cep); pl.y += pl.vy * dt; msF += (performance.now() - a - msF) * .05;
  // ¿qué ha pasado?
  const hundida = c ? 1 - pl.y / c.alto0 : 0; tension = 0; if (c && m.revienta && !reventada && c.toca) { tension = max(0, min(1, hundida / m.revienta)); if (id == 'sandia') { if (tension > .45 && random() < dt * 60 * (tension - .4)) { const l = random() * 6.28; tr.chorro(Math.cos(l) * 1.25, pl.y * .5, Math.sin(l) * 1.05, 1, 3, { dir: [Math.cos(l), .1, Math.sin(l)] }); } } if (hundida > m.revienta) revienta(); }
  if (c && c.sale && !c.vacio && boca) { const V = c.aire / c.V0; for (let k = 0; k < 4; k++) if (random() < V + .15) tr.chorro(boca[0], min(boca[1], pl.y - .1), boca[2], 1, 6 + V * 7, { c: random() < .55 ? 1 : 2, abre: .4, dir: dirB, r: 1.4 }); }
  if (c && fase == 'prensa' && fondo || c && id == 'llena' && fase == 'hecho' && fondo && M.vit.llena === 1) { quieta = pl.y > c.cima() + .25 ? quieta + real : 0; if (quieta > .7) { const r = c.alto() / c.alto0, w = m.cosa == 'lata' || id == 'plastilina'; if (fase == 'prensa') resuelve(r > .7 ? 'aguanta' : 'aplasta'); if (w) { c.centro(); M.vit[id] = pega(c.x.map((v, i) => v - (i % 3 == 1 ? 0 : c.c[i % 3]))); guarda(); } fondo = false; } }
  else if (fase == 'prensa' && !fondo && !dedo && !tecla && pl.y > ARRIBA - .3 && !reventada) frase('Hasta el fondo.');
  for (const s of tr.sucesos) { if (s.q == 'chof') { son.chof(s.f * 3); if (random() < .3) navigator.vibrate?.(6); } else if (s.q == 'cae') { if (random() < .6) son.pof(min(.4, s.f * .05)); } else if (s.q == 'cristal') cristal(s.c); } tr.sucesos.length = 0;
  const u = esc.piel?.m.material.userData.u; if (u && c) { u.uGrieta.value = tension > .3 && id == 'sandia' ? min(1, (tension - .3) / .7) : 0; u.uFacetas.value = m.cosa == 'lata' ? min(.85, c.dano * 1.1) : 0; const mi = pl.y < 3.6 && !resuelta ? 1 : -.15; u.uMira.value += (mi - u.uMira.value) * min(1, real * 7); u.uSueno.value = t % 3.7 < .13 ? 1 : 0; }
  cerca += ((tension > .4 || tLento > 0 ? 1 : 0) - cerca) * min(1, real * 4); if (tension > .5) esc.tiembla = max(esc.tiembla, (tension - .5) * .25);
  son.sigue({ mueve: fase == 'fin' ? 0 : pl.vy, carga, arruga: c && c.toca ? c.arruga : 0, pito: c && m.pito ? c.flujo : 0, gas: c && c.sale && !c.vacio ? min(1, c.aire / c.V0 + .2) : 0, tension: tension > .2 ? tension : 0 });
}
let nC = 0; function cristal(k) { if (nC > 9 || calma) return; const i = document.createElement('i'), r = 14 + random() * 44; i.style.cssText = `left:${random() * 96}%;top:${8 + random() * 62}%;width:${r}px;height:${r * (1 + random() * .3)}px;background:${['#ff5a4ed0', '#5a2308d0', '#e9d3adc0'][k]};animation-delay:${random() * .15}s`; nC++; i.onanimationend = () => { i.remove(); nC--; }; $('#cristal').append(i); }

// ---------- cada cuadro ----------
let L = null, Lk = ''; function mide(dt) { const W = lienzo.clientWidth, H = lienzo.clientHeight, k = [W, H].join(); if (k != Lk) { const b = $('#barra').getBoundingClientRect(); L = { t: $('.dice').getBoundingClientRect().top + (H > 500 ? 66 : 42), b: b.bottom - (H > 500 ? 60 : 50) }; const giro = Lk && (W > H) != (esc.W > esc.H); Lk = k; esc.encuadra(W, H, L, dt, fase == 'fin' ? 1 : 0, cerca); if (giro && fase == 'fin') vitrina(); } else esc.encuadra(W, H, L, dt, fase == 'fin' ? 1 : 0, cerca); }
let ta = 0, fps = 60, mal = 0, cuadros = 0; const dibuja = dt => esc.pon(c, tr, pl.y, carga + (carga > .05 ? Math.sin(t * 60) * .006 : 0), cep, dt);
function bucle(T) {
  requestAnimationFrame(bucle); const d = (T - ta) / 1000; ta = T; if (d <= 0 || d > .5) return; if (fase == 'fin' && esc.va == 1 && tf > 2 && lienzo.clientWidth == esc.W && lienzo.clientHeight == esc.H) return; const dt = min(d, 1 / 30); vida(dt); mide(dt); dibuja(dt); esc.pinta(); fps += (1 / d - fps) * .05;
  if (++cuadros > 60) { mal = fps < 42 ? mal + d : 0; if (mal > 1) { mal = 0; cuadros = 0; if (esc.escala > .55) esc.escala *= .82; else if (esc.r.shadowMap.type != 1) { esc.r.shadowMap.type = 1; esc.sol.shadow.mapSize.set(1024, 1024); esc.sol.shadow.map?.dispose(); esc.sol.shadow.map = null; esc.s.traverse(o => { if (o.material) o.material.needsUpdate = true; }); } } } // si va justo, menos nitidez y luego sombras sencillas
  if (q.has('fps')) $('#fps').textContent = `${fps.toFixed(0)} fps · física ${msF.toFixed(1)} ms · ${tr.p.length} trozos · ${esc.r.domElement.width}×${esc.r.domElement.height}`;
}
document.addEventListener('visibilitychange', () => { if (document.hidden) { suelta(); son.c?.suspend(); } else son.c?.resume(); }); lienzo.addEventListener('webglcontextrestored', () => location.reload());
// Para las pruebas: ?para no arranca el bucle y prensa.haz(segundos) adelanta el reloj y pinta; ?cosas=goma,llena elige lo que sale
window.prensa = { esc, son, tr, pl, M, apuesto, sigue, abajo, mueve, arriba, toca, get c() { return c; }, get fase() { return fase; }, get frase() { return dicho; }, get id() { return id; }, get dedo() { return dedo; }, haz(s, ver = true) { for (let i = 0; i < Math.round(s * 60); i++) { vida(1 / 60); mide(1 / 60); } if (ver) { dibuja(1 / 60); esc.pinta(); } return { fase, id, y: +pl.y.toFixed(2), alto: c && +(c.alto() / c.alto0).toFixed(2), carga: +carga.toFixed(2), frase: dicho, aciertos }; } };
esc.W = 0; mide(1); empieza(); if (q.has('para')) { dibuja(0); esc.pinta(); } else requestAnimationFrame(bucle); document.body.classList.add('lista');
