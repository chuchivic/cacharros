import { Mundo, Cuerpo, G } from './fisica.js';
import { Caramelo } from './caramelo.js';
import { Escena } from './escena.js';
import { Piel, ASPECTO } from './piel.js';
import { Sonido } from './sonido.js';
const $ = s => document.querySelector(s), lim = (v, a, b) => v < a ? a : v > b ? b : v, { min, max, abs, hypot, sin, random } = Math, q = new URLSearchParams(location.search), lienzo = $('#escena'), tactil = matchMedia('(pointer:coarse)').matches, TOPE = 8;
let esc; try { esc = new Escena(lienzo); } catch (e) { console.error(e); $('#no').textContent = 'Este navegador no puede dibujar los flanes. Prueba con otro más nuevo.'; $('#no').hidden = false; throw e; }
const son = new Sonido, mundo = new Mundo, car = new Caramelo(mundo), piezas = [], ORDEN = ['flan', 'gelatina', 'pudin', 'flan', 'gelatina', 'flan', 'pudin', 'gelatina'], SITIOS = [[-1.02, .35], [1.02, .35], [0, -1.35]], AL = { flan: .92, gelatina: .9, pudin: .8 };
let cuenta = 0, sabor = random() * 4 | 0, barato = q.get('q') === '0', dedos = new Map, coge = null, mesaMeta = [0, 0], cargando = [], barre = 0, record = 0, premiada = 0, tQuieta = 0, tin = 0, hecho = { toque: 0, coge: 0, pila: 0 }, t = 0, guindas = [], barata = barato;
try { record = +localStorage.getItem('flan.record') || 0; } catch { /* sin memoria, no hay récord */ }

// ---------- lo que se dice: una frase, y solo cuando hace falta ----------
let dicho = '', tF = 0; const frase = (f, s = 1.5, ya) => { if (f == dicho || !ya && tF > 0) return; dicho = f; tF = s; $('#frase').textContent = f; };

// ---------- del molde al plato ----------
function sitio() { for (const s of SITIOS) if (![...mundo.cuerpos].some(c => hypot(c.c[0] - s[0], c.c[2] - s[1]) < 1.75)) return [...s, .1]; const suelos = mundo.cuerpos.filter(c => c.nivel <= 1 && mundo.mano?.c != c), n = (suelos.length ? suelos : mundo.cuerpos).map(c => { const A = mundo.cuerpos.filter(b => hypot(b.c[0] - c.c[0], b.c[2] - c.c[2]) < .8), y = max(...A.map(b => b.caja[4])); return [c.c[0], c.c[2], y]; }).sort((a, b) => a[2] - b[2])[0]; return n; } // sin hueco en el plato, cae encima de lo más bajo
function otro(tipo = ORDEN[cuenta % ORDEN.length], donde) {
  if (mundo.cuerpos.length + cargando.length >= TOPE) return; const [x, z, y] = donde || sitio(), primero = !cuenta, tam = cuenta < 2 ? 1 : .94 + random() * .1; cuenta++; const alto = y + (primero ? 1.05 : 1.25), c = mundo.pon(new Cuerpo(tipo, tam, x, alto + (primero ? 2 : 6), z)); c.deforma();
  const p = { c, piel: new Piel(c, esc.luz, { barato: barata, sabor: tipo == 'gelatina' ? sabor++ : 0 }), peli: car.pon(c, tipo == 'flan' ? .078 : 0) }; p.peli.activa = false; esc.s.add(p.piel.o); if (p.piel.ol) esc.sLuz.add(p.piel.ol); piezas.push(p);
  const m = mundo.enmolda(c, alto + (primero ? 2 : 6)); const o = piezas.length > 1 || esc.molde.visible ? esc.molde.clone() : esc.molde; o.geometry = esc.moldes[tipo]; o.scale.setScalar(tam); o.position.set(x, m.y, z); o.visible = true; if (!o.parent) esc.s.add(o); cargando.push({ m, o, c, alto, t: 0, x, z, p, giro: random() * 6 }); botones();
}
function moldes(dt) {
  for (const k of cargando) {
    const { m, o } = k; k.t += dt; if (k.suelto == null) { m.vy = lim((k.alto - m.y) * 9, -16, 16); if (abs(k.alto - m.y) < .06) { k.para = (k.para || 0) + dt; m.vy = sin(k.para * 42) * 1.1; if (k.para > .3) { k.suelto = 0; m.agarre = .5; k.p.peli.activa = true; k.p.peli.quieta = 0; son.blop(k.c.masa); if (k.alto < 1.5) k.c.empuja(random() < .5 ? -.9 : .9, 0, .2); } } } // dos meneos y suelta
    else { k.suelto += dt; m.agarre = .42 * Math.exp(-k.suelto * 11); m.vy = k.suelto < .16 ? 1.2 : min(17, m.vy + 34 * dt); if (k.suelto > .45) m.agarre = 0; }
    o.position.y = m.y; o.rotation.z = k.suelto > .16 ? -min(.5, (k.suelto - .16) * 1.1) : 0; if (k.suelto > .16) o.position.x = k.x + (k.suelto - .16) ** 2 * 3; if (k.suelto > 1.1) { k.fin = true; mundo.moldes = mundo.moldes.filter(x => x != m); if (o == esc.molde) o.visible = false; else o.removeFromParent(); botones(); }
  } cargando = cargando.filter(k => !k.fin);
}
function quita(p) { mundo.quita(p.c); car.quita(p.c); p.piel.fuera(); piezas.splice(piezas.indexOf(p), 1); }
function recoge() { if (barre) return; barre = .001; suelta(); mundo.paredes = null; son.roce(6); frase('Mesa limpia.', 1.4, true); botones(); }
function barriendo(dt) { // un manotazo hacia un lado y mesa limpia
  barre += dt; for (const { c } of piezas) if (!cargando.some(k => k.c == c)) { const k = max(0, min(1, (barre - .05 * (c.c[0] + 2)) * 5)); c.pegado = c.fuePegado = 0; if (barre < .8 && c.vc[0] < 13 * k) c.empuja(75 * dt * k, c.c[1] < 1.4 ? 48 * dt * k : 0, 0); } for (const g of guindas) g.b.v[0] = max(g.b.v[0], 11); if (barre > .12) car.limpia(Math.exp(-dt * 7)); car.gotas.length = 0;
  if (barre > 1.05) { for (const p of [...piezas]) quita(p); for (const k of cargando) { k.o == esc.molde ? k.o.visible = false : k.o.removeFromParent(); } cargando = []; mundo.moldes = []; for (const g of guindas) g.o.removeFromParent(); guindas = []; mundo.bolas = []; car.limpia(0); mundo.paredes = { ...PARED }; barre = 0; premiada = 0; tQuieta = 0; cuenta = 0; otro(); setTimeout(() => cuenta == 1 && !barre && otro(), 1500); }
}
const PARED = { x: 3.6, z0: -2.7, z1: 2.9 }; mundo.paredes = { ...PARED };
function botones() { const n = mundo.cuerpos.length; $('#otro').disabled = n >= TOPE || !!barre; $('#recoger').hidden = n < 2 || !!barre; }

// ---------- el dedo: decide lo que hay debajo ----------
const busca = (x, y) => { const r = esc.rayo(x, y); let m = null; for (const p of piezas) { if (cargando.some(k => k.c == p.c && !(k.suelto > .3))) continue; const h = p.c.rayo(r.o, r.d); if (h && (!m || h.d < m.d)) m = { ...h, c: p.c }; } return m && { ...m, r }; };
const xy = e => { const b = lienzo.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; };
function abajo(id, x, y) {
  if (barre) return; const h = busca(x, y), d = { x, y, x0: x, y0: y, t: performance.now(), h }; dedos.set(id, d);
  if (h) { { const c = h.c, ox = (h.p[0] - c.c[0]) / c.tam, l = abs(ox) > .12 ? -Math.sign(ox) : random() < .5 ? 1 : -1, D = [l * .85, -.5, -.42], L = hypot(...D); mundo.toca(c, h.p, D.map(v => v / L)); } // de lado, que hacia el fondo no se ve temblar
    son.toque(h.c.masa, .9); navigator.vibrate?.(9); hecho.toque++; lienzo.style.cursor = 'grabbing'; } else { d.mesa = true; d.mx = mesaMeta[0]; d.mz = mesaMeta[1]; }
}
function mueve(id, x, y) {
  const d = dedos.get(id); if (!d) return; const dx = x - d.x, dy = y - d.y; d.x = x; d.y = y; if (d.mesa) { d.l = (d.l || 0) + abs(dx) + abs(dy); const k = esc.px * .55; mesaMeta = [lim(d.mx + (x - d.x0) * k, -.5, .5), lim(d.mz + (y - d.y0) * k, -.4, .4)]; return; }
  if (!coge && d.h && hypot(x - d.x0, y - d.y0) > 9) { mundo.presion = null; const c = d.h.c; mundo.coge(c, d.h.p); coge = { id, c, dx: d.h.p[0] - c.c[0], dz: d.h.p[2] - c.c[2], alto: d.h.p[1] - c.caja[1], z: c.c[2] }; hecho.coge++; }
}
function suelta(id) { if (coge && (id == null || coge.id == id)) { mundo.suelta(); coge = null; lienzo.style.cursor = ''; } }
function arriba(id) {
  const d = dedos.get(id); if (!d) return; dedos.delete(id); suelta(id);
  if (d.mesa) { mesaMeta = [0, 0]; if ((d.l || 0) < 8) { mundo.mesa.vy = 2.4; for (const c of mundo.cuerpos) c.despierta(); son.golpe(.7, 3); son.plato(.6); } } // un golpe en la mesa
  if (d.h && mundo.presion?.c == d.h.c) { const p = mundo.presion, r = 85 - (performance.now() - d.t); setTimeout(() => { if (mundo.presion == p) mundo.presion = null; }, max(0, r)); } lienzo.style.cursor = '';
}
lienzo.addEventListener('pointerdown', e => { if (e.button > 0) return; son.abre(); $('#panel').hidden = true; $('#ajustes').setAttribute('aria-expanded', false); try { lienzo.setPointerCapture(e.pointerId); } catch { /* ya se ha ido */ } abajo(e.pointerId, ...xy(e)); });
lienzo.addEventListener('pointermove', e => { if (dedos.has(e.pointerId)) mueve(e.pointerId, ...xy(e)); else if (e.pointerType == 'mouse') lienzo.style.cursor = busca(...xy(e)) ? 'grab' : ''; });
for (const n of ['pointerup', 'pointercancel']) lienzo.addEventListener(n, e => arriba(e.pointerId)); lienzo.addEventListener('contextmenu', e => e.preventDefault());
// Lo cogido va en un plano de frente. El fondo lo pone solo: el de lo que tenga debajo, para que apilar sea cosa de puntería a los lados
function lleva(dt) {
  if (!coge) return; const d = dedos.get(coge.id), c = coge.c, m = mundo.mano; if (!d || !m) return; const r = esc.rayo(d.x, d.y), enZ = z => { const k = (z - r.o[2]) / r.d[2]; return [r.o[0] + r.d[0] * k, r.o[1] + r.d[1] * k, z]; };
  let p = enZ(coge.z + coge.dz); const cx = p[0] - coge.dx; let techo = 0, zt = null, xt = 0, cerca = 1.15, base = null; for (const b of mundo.cuerpos) if (b != c && !mundo.moldes.some(m => m.c == b) && abs(b.c[0] - cx) < cerca) { cerca = abs(b.c[0] - cx); base = b; }
  if (base) for (const b of mundo.cuerpos) if (b != c && hypot(b.c[0] - base.c[0], b.c[2] - base.c[2]) < .8 && b.caja[4] > techo && !mundo.moldes.some(m => m.c == b)) { techo = b.caja[4]; zt = b.c[2]; xt = b.c[0]; } if (zt != null && c.caja[1] > techo - .1) coge.z += (zt - coge.z) * min(1, dt * 8);
  p = enZ(coge.z + coge.dz); let suelo = .2 + coge.alto; if (zt != null && p[1] - coge.alto > techo - .45) { suelo = techo + .1 + coge.alto; const e = p[0] - coge.dx - xt; if (abs(e) < .5) p[0] -= e * .6 * (1 - (e / .5) ** 2); } // si va encima, que libre lo de abajo
  if (p[1] < suelo) { if (suelo < 1.4 && zt == null) { const k = (suelo - r.o[1]) / r.d[1], z = lim(r.o[2] + r.d[2] * k, -2.2, 2.4); coge.z += (z - coge.dz - coge.z) * min(1, dt * 12); p = [r.o[0] + r.d[0] * k, suelo, z]; } else p[1] = suelo; }
  const X = min(3.2, esc.anchoVisto - .35); m.meta = [lim(p[0], -X, X), min(p[1], 9), p[2]];
}
// Teclado: espacio, un toque; flechas, sacudir la mesa; O, otro
addEventListener('keydown', e => { if (e.target.closest?.('button,input')) return; const f = { ArrowLeft: [-.4, 0], ArrowRight: [.4, 0], ArrowUp: [0, -.3], ArrowDown: [0, .3] }[e.key]; if (f) { e.preventDefault(); son.abre(); mesaMeta = f; } else if (e.key == ' ' && !e.repeat) { e.preventDefault(); son.abre(); const p = piezas[random() * piezas.length | 0]; if (p && !barre) { const c = p.c, s = random() < .5 ? -1 : 1; mundo.toca(c, [c.c[0] - s * .7, c.caja[4] - .2, c.c[2] + .4], [s * .9, -.2, -.3]); son.toque(c.masa); hecho.toque++; setTimeout(() => mundo.presion = null, 85); } } else if (e.key == 'o' || e.key == 'O') { son.abre(); otro(); } });
addEventListener('keyup', e => { if (e.key.startsWith('Arrow')) mesaMeta = [0, 0]; }); addEventListener('blur', () => { mesaMeta = [0, 0]; for (const id of [...dedos.keys()]) arriba(id); });

// ---------- sacudir el móvil ----------
let mov = [0, 0, 0], tMov = 0, llega = false, media = null; const ios = /iP(hone|ad|od)/.test(navigator.userAgent) || navigator.platform == 'MacIntel' && navigator.maxTouchPoints > 1;
function agita(e) { let a = e.acceleration; if (!a || a.x == null) { const b = e.accelerationIncludingGravity; if (!b || b.x == null) return; media ??= [b.x, b.y, b.z]; media = [b.x, b.y, b.z].map((v, i) => media[i] + (v - media[i]) * .08); a = { x: b.x - media[0], y: b.y - media[1], z: b.z - media[2] }; } llega = true; tMov = t; const g = -(screen.orientation?.angle ?? 0) * Math.PI / 180, s = ios ? 1 : -1, f = v => abs(v) < .7 ? 0 : lim((v - Math.sign(v) * .7) * 3.4, -75, 75) * s, x = f(a.x), y = f(a.y); mov = [x * Math.cos(g) - y * Math.sin(g), (x * Math.sin(g) + y * Math.cos(g)) * .8, f(a.z) * .7]; }
if (typeof DeviceMotionEvent != 'undefined') { if (ios && DeviceMotionEvent.requestPermission) { const b = $('#movil'); b.hidden = false; b.onclick = async () => { try { const si = await DeviceMotionEvent.requestPermission() == 'granted'; if (si && !b.dataset.si) { b.dataset.si = 1; addEventListener('devicemotion', agita); } b.setAttribute('aria-pressed', si); b.textContent = si ? 'Ahora, sacúdelo' : 'Sin permiso para el movimiento'; } catch { b.textContent = 'Aquí no se puede'; } }; } else addEventListener('devicemotion', agita); }

// ---------- la torre ----------
function torre(dt) {
  const { n, c } = mundo.torre(), arr = c && !barre; if (n < 3 || !arr || c == mundo.mano?.c) { if (premiada && n < premiada) { if (premiada >= 3 && n < 3) frase(record >= 4 ? 'Al suelo. Tu mejor torre: ' + record + '.' : 'Al suelo.', 3, true); premiada = n >= 3 ? n : 0; } tQuieta = 0; tin = 0; return; }
  if (n < premiada) premiada = n; if (n <= premiada) return; const v = max(...mundo.cuerpos.filter(b => abs(b.c[0] - c.c[0]) < 1.6 && b.nivel).map(b => hypot(...b.vc))); if (v > .3) { tQuieta = max(0, tQuieta - dt); if (v > 1.2) { tQuieta = 0; tin = 0; } return; }
  tQuieta += dt; if (tQuieta > tin + 1 && tin < 2) { tin++; son.cuenta(tin); } if (tQuieta < 3) return;
  premiada = n; tQuieta = 0; tin = 0; son.premio(n); navigator.vibrate?.([12, 60, 12, 60, 24]); const mejor = n > record; if (mejor) { record = n; try { localStorage.setItem('flan.record', n); } catch { /* sin memoria */ } } const N = ['', '', '', 'tres', 'cuatro', 'cinco', 'seis', 'siete', 'ocho'][n] || n; frase(`Torre de ${N}${mejor && n > 3 ? ', la mejor hasta ahora' : ''}. Con guinda.`, 5, true);
  const b = mundo.bola(c.c[0] + (random() - .5) * .1, c.caja[4] + 2.6, c.c[2] + .05); guindas.push({ b, o: esc.hazGuinda(), de: c, t: 0 }); while (guindas.length > 5) { const g = guindas.shift(); g.o.removeFromParent(); mundo.bolas = mundo.bolas.filter(x => x != g.b); }
}
function ponGuindas(dt) { for (const g of guindas) { g.t += dt; g.o.position.set(...g.b.x); g.o.scale.setScalar(g.b.r); g.o.quaternion.set(...g.b.giro); if (g.b.golpe) { son.guinda(g.b.golpe); g.b.golpe = 0; } if (g.t < 1) { g.b.giro = [0, 0, 0, 1]; }
    // la guinda se aparta de un salto si le va a caer algo encima
    if (g.t > 1.2 && !g.salta) for (const c of mundo.cuerpos) if (c.c[1] > g.b.x[1] && c.caja[1] - g.b.x[1] < .55 && hypot(c.c[0] - g.b.x[0], c.c[2] - g.b.x[2]) < .85) { g.salta = true; g.b.v = [(g.b.x[0] - c.c[0] >= 0 ? 1 : -1) * 4.2, 6.5, 2.2]; son.guinda(9); break; } if (g.salta && g.b.x[1] < .6) g.salta = false; } }

function guia() {
  if (barre) return; const alto = mundo.torre().n; if (premiada && tF > 0) return; if (alto >= 3) { const top = mundo.torre().c; if (top && abs(top.eje()[0]) > .2) return frase('Se comba…', 1, true); } if (alto > 1 && !coge) hecho.pila = 1;
  if (!hecho.toque) frase('Dale un toque.'); else if (!hecho.coge) { frase('También se coge y se suelta.'); } else if (!hecho.pila) frase('Suéltalo donde quieras.'); else if (alto == 2 && !record) frase('¿Y otro más?'); else if (alto < 2) frase(mundo.cuerpos.some(c => c.tipo == 'pudin') ? 'El pudin pesa. Los otros, menos.' : 'Tiembla, pero aguanta.');
}

// ---------- cada cuadro ----------
function vida(dt) {
  t += dt; tF -= dt; const M = mundo.mesa; for (const [k, i] of [['x', 0], ['z', 1]]) M['v' + k] = lim((mesaMeta[i] - M[k]) * 16, -9, 9); if (hypot(M.vx, M.vz) < .02) M.vx = M.vz = 0; M.vy += (-M.y * 900 - M.vy * 26) * dt; if (abs(M.vy) < .02 && abs(M.y) < .001) { M.vy = M.y = 0; } if (hypot(M.vx, M.vz) > 3) son.roce(hypot(M.vx, M.vz));
  for (let i = 0; i < 3; i++) mundo.inercia[i] += ((t - tMov < .12 ? mov[i] : 0) - mundo.inercia[i]) * min(1, dt * 30);
  if (barre) barriendo(dt); lleva(dt); moldes(dt); if (mundo.paredes) { mundo.paredes.x = min(PARED.x, max(2.4, esc.anchoVisto - .05)); mundo.paredes.k = esc.fuga; } /* k: lo de cerca se ve más estrecho */ mundo.pasos = lim(Math.round(dt * 480), 4, 12); const a = performance.now(); mundo.paso(dt); for (const p of piezas) if (!p.c.dormido || p.peli.activa) p.c.deforma(); car.paso(dt); msF += (performance.now() - a - msF) * .05;
  for (const s of mundo.sucesos) { if (s.q == 'golpe') { if (cargando.some(k => k.c == s.c && !(k.suelto > .1))) continue; son.golpe(s.f, s.m); if (s.en == 'plato' && s.f > .55) son.plato(s.f); if (s.f > 1.2 && t > 3) navigator.vibrate?.(min(20, s.f * 6)); } else if (s.q == 'despega' && !barre) son.chupeton(s.c.masa); } mundo.sucesos.length = 0; for (const s of car.sucesos) son.gota(); car.sucesos.length = 0;
  torre(dt); ponGuindas(dt); guia();
}
let msF = 0, vivo = 0; const libre = () => ({ t: $('header').getBoundingClientRect().bottom + 6, b: $('#barra').getBoundingClientRect().top - 6 });
let L = null, LW = 0, LH = 0; function mide(dt) { const W = lienzo.clientWidth, H = lienzo.clientHeight; if (!L || W != LW || H != LH) { L = libre(); LW = W; LH = H; } let alto = 2; for (const c of mundo.cuerpos) if (coge?.c != c && !mundo.moldes.some(m => m.c == c)) alto = max(alto, min(9.5, c.caja[4] + (coge ? 1.3 : .55))); if (coge) alto = max(alto, esc.alto); esc.encuadra(W, H, L, alto, dt); }
function dibuja() { for (const p of piezas) { if (!p.c.dormido || !p.visto) p.piel.mueve(); p.visto = p.c.dormido; p.piel.moja(p.peli); } esc.ponCharco(car); esc.ponGotas(car.gotas); esc.pies(mundo.cuerpos); const M = mundo.mesa; esc.grupo.position.set(M.x, M.y, M.z); esc.pinta(); }
let ta = 0, fps = 60, lento = 0, cuadros = 0;
function bucle(T) {
  requestAnimationFrame(bucle); const d = (T - ta) / 1000; ta = T; if (d <= 0 || d > .5) return; const dt = min(d, 1 / 30); vida(dt); mide(dt);
  // con todo quieto no se vuelve a pintar: ahorra batería
  vivo = mundo.cuerpos.some(c => !c.dormido) || car.activo || car.gotas.length || cargando.length || mundo.bolas.some(b => b.vMax > .05) || dedos.size || abs(esc.alto - esc.altoV) > .002 || esc.W != esc.vW || esc.H != esc.vH || esc.q != esc.vQ || [...car.peliculas.values()].some(p => p.activa) ? .4 : vivo - dt; if (vivo > 0) { dibuja(); esc.altoV = esc.alto; esc.vW = esc.W; esc.vH = esc.H; esc.vQ = esc.q; }
  fps += (1 / d - fps) * .05; if (++cuadros > 40 && vivo > 0) { lento = fps < 42 ? lento + d : 0; if (lento > 1) { lento = 0; cuadros = 0; fps = 60; if (esc.escala > .55) esc.escala *= .82; else if (!barata) abarata(); } } // si va justo, primero menos nitidez y luego gelatina sencilla
  if (q.has('fps')) $('#fps').textContent = `${fps.toFixed(0)} fps · física ${msF.toFixed(1)} ms · ${esc.r.domElement.width}×${esc.r.domElement.height}${barata ? ' · barata' : ''} · torre ${mundo.torre().n}`;
}
function abarata() { barata = true; for (const p of piezas) if (p.c.tipo == 'gelatina') { const s = ASPECTO.gelatina.sabores.findIndex(a => a.s[0] == p.piel.u.uSab.value.x); p.piel.fuera(); p.piel = new Piel(p.c, esc.luz, { barato: true, sabor: s }); esc.s.add(p.piel.o); esc.sLuz.add(p.piel.ol); } }
document.addEventListener('visibilitychange', () => { if (document.hidden) son.c?.suspend(); else son.c?.resume(); }); lienzo.addEventListener('webglcontextrestored', () => location.reload());
$('#otro').onclick = () => { son.abre(); otro(); }; $('#recoger').onclick = () => { son.abre(); recoge(); };
$('#ajustes').onclick = () => { const a = $('#panel').hidden; $('#panel').hidden = !a; $('#ajustes').setAttribute('aria-expanded', a); };
$('#son').onclick = e => { son.abre(); e.currentTarget.setAttribute('aria-pressed', son.calla()); };
$('#dureza').oninput = e => { mundo.dureza = 2 ** (+e.target.value); for (const c of mundo.cuerpos) c.despierta(); }; if (!tactil) $('#teclas').hidden = false;
// Para las pruebas: ?para no arranca el bucle y flan.haz(segundos) adelanta el tiempo y pinta el último cuadro
window.flan = { mundo, car, esc, piezas, otro, abajo, mueve, arriba, get frase() { return dicho; }, haz(s, f) { mide(1); for (let i = 0; i < s * 60; i++) { f?.(i / 60); vida(1 / 60); mide(1 / 60); } dibuja(); return { n: mundo.torre().n, cuerpos: mundo.cuerpos.map(c => [c.tipo, ...c.c.map(v => +v.toFixed(2)), +c.vMax.toFixed(2)]), caramelo: +car.volumen().toFixed(4) }; } };
mide(1); otro(); if (q.has('para')) dibuja(); else { requestAnimationFrame(bucle); setTimeout(() => cuenta == 1 && !barre && otro(), 2600); }
document.body.classList.add('lista');
