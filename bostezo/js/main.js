import * as T from 'three';
import { Cuarto, ladera } from './cuarto.js';
import { Cabeza } from './cabeza.js';
import { BICHOS } from './bichos.js';
import { cara, respira, lim, mez, suave } from './gesto.js';
import { Reto, META, ORDEN, CORO } from './reto.js';
import { Sonido } from './sonido.js';
const $ = s => document.querySelector(s), { min, max, abs, hypot, exp, sin, PI, random, floor } = Math, q = new URLSearchParams(location.search), nodo = $('#escena'), calma = matchMedia('(prefers-reduced-motion:reduce)').matches, tactil = matchMedia('(pointer:coarse)').matches;
let C; try { C = new Cuarto(nodo); } catch (e) { console.error(e); $('#no').textContent = 'Este navegador no puede dibujar la cama. Prueba con otro más nuevo.'; $('#no').hidden = false; $('#barra').hidden = true; throw e; }
const son = new Sonido, NADA = { abre: 0, redondo: 0, ojos: 0, aprieta: 0, lengua: 0, riza: 0, ceja: 0, pecho: 0, cabeza: 0, ladeo: 0, moja: 0, tiembla: 0, t1: 0, t2: 0, chas: 0, guino: 0 };
// Dónde duerme cada uno: x y z sobre el edredón, en vertical y en apaisado
const SITIO = { bicho: [[-1.0, .1], [0, 0]], gato: [[-1.12, 3.3], [-2.05, 1.0]], hipo: [[.2, -3.9], [3.75, -1.6]], bebe: [[1.0, 3.25], [1.95, 1.0]], perro: [[1.25, -.4], [-3.95, -.5]] };
const EL = { bicho: 'el del gorro', gato: 'el gato', hipo: 'el hipopótamo', bebe: 'el bebé', perro: 'el perro' }, KV = { bicho: 1, gato: 1.9, hipo: .55, bebe: 1.6, perro: 1.2 };
let t = 0, fase = 'juega', tf = 0, reto = new Reto(+q.get('semilla') || undefined), W = 0, H = 0, alto = true, L = { t: 90, b: 600 }, vela = 1, acabado = 0, foco = null, ultTic = -1, ciclo = 0;
const seres = {}; const cria = id => { const D = BICHOS[id], K = new Cabeza(D), s = seres[id] = { id, D, K, i: ORDEN.indexOf(id), S: D.escala ?? 1, sale: 0, vs: 0, plan: null, e: { ...NADA }, mira: [0, 0], va: [0, 0], cuando: 0, abre: 1, sig: 1 + random() * 3, cab: 0, tCab: 4 + random() * 5, golpe: 0, vg: 0, susto: 0, duerme: 0, fase: random() * 4, ron: 9 }; K.o.scale.setScalar(s.S); K.o.visible = false; C.s.add(K.o); return s; };
cria('bicho'); seres.bicho.sale = 1; const faltan = ORDEN.slice(1);
// Una pompa en la nariz, para cuando ganas
const pompa = new T.Mesh(new T.SphereGeometry(1, 32, 24), seres.bicho.K.mAgua.clone()); pompa.material.onBeforeCompile = seres.bicho.K.mAgua.onBeforeCompile; pompa.material.opacity = .9; pompa.visible = false; C.s.add(pompa);

// ---------- lo que se dice ----------
let dicho = ''; const frase = s => { if (s != dicho) $('#frase').textContent = dicho = s; }; const dichas = new Set, una = (k, s) => { if (!dichas.has(k)) { dichas.add(k); frase(s); } };
const reloj = s => `${floor(s / 60)}:${String(floor(s % 60)).padStart(2, '0')}`; let mejor = 0; try { mejor = +localStorage.getItem('bostezo.mejor') || 0; } catch { /* sin memoria */ }
const pintaMejor = () => { $('#mejor').textContent = mejor ? `Mejor ${reloj(mejor)}` : ''; }; pintaMejor();
function habla() { const R = reto, s = R.t, b = seres.bicho.plan; if (fase != 'juega') return;
  if (s < 2) una('0', son.suena ? 'Aguanta un minuto sin bostezar.' : 'Aguanta un minuto sin bostezar. Tócalo y lo oyes.'); if (s > 4.4) una('1', 'Casi.'); if (s > 8.1) una('2', 'Uy. Ese ha estado cerca.');
  const n = R.hechos.length, u = R.hechos[n - 1], d = u ? s - u[0] : 0; if (n == 1 && d > u[2].ti * .55) una('3', 'Aaaaaah…'); if (n == 1 && d > u[2].ti + u[2].tp + u[2].te * .8 && s < R.entra.gato + 2) una('4', 'Tú, como si nada.');
  if (n == 2 && d > .8) una('5', 'Se lo ha pegado al gato.'); if (s > R.entra.hipo + .5) una('6', 'Cabe uno más.'); if (n >= 3 && s > R.entra.hipo + 5.5) una('7', 'No pienses en bostezar.'); if (s > R.entra.bebe + 2.6) una('8', 'No sabe hablar, pero esto sí.'); if (s > R.entra.perro + 2.2) una('9', 'Hasta el perro.'); if (s > 41) una('10', 'Aguantarse da más ganas.'); if (s > 47.5) una('11', 'Aprieta los dientes.'); if (s > CORO + .4) una('12', 'Todos a la vez.'); }

// ---------- principio y final ----------
function acaba(gana) { if (fase != 'juega') return; const s = gana ? META : min(META - .01, reto.t), antes = mejor, rec = s > mejor; fase = gana ? 'gana' : 'pillado'; tf = 0; acabado = s; if (rec) { mejor = floor(s * 10) / 10; try { localStorage.setItem('bostezo.mejor', mejor); } catch { /* sin memoria */ } pintaMejor(); }
  const c = reto.culpable(), n = floor(s); $('#tuyo').textContent = gana ? 'Un minuto' : n == 1 ? '1 segundo' : `${n} segundos`; $('#record').textContent = gana ? '' : rec && antes ? 'Nuevo récord' : !rec ? `El mejor, ${floor(mejor)}` : '';
  $('#quien').textContent = gana ? 'Todos dormidos. Menos tú.' : !c ? 'Y aún no había bostezado nadie.' : `Te lo ha pegado ${EL[c]}.`;
  $('#cuento').textContent = gana ? 'Se pega con verlo, con oírlo y hasta con leerlo, y aún no se sabe seguro por qué. En un estudio, a una de cada tres personas no se le pegó: o eres de esas o eres una lámpara.' : 'Se pega con verlo, con oírlo y hasta con leerlo. Aguantarse da más ganas. ¿Y por qué se contagia? Aún no se sabe seguro.';
  $('#yo').hidden = true; frase(gana ? 'Chsss.' : 'Lo sabía.'); if (gana) son.nana(); else { son.pillado(); navigator.vibrate?.(30); } const f = () => { if (fase == 'juega') return; $('#fin').hidden = false; document.body.classList.add('acaba'); if (!tactil) $('#otra').focus({ preventScroll: true }); }; if (gana && !q.has('para')) setTimeout(f, 2600); else f(); }
function otra() { if (fase == 'juega') return; son.abre(); son.corta(); reto = new Reto; fase = 'juega'; tf = 0; dichas.clear(); for (const s of Object.values(seres)) { s.plan = null; s.duerme = 0; s.golpe = 0; s.susto = .6; s.cuando = 0; s.tCab = 6 + random() * 5; } foco = null; $('#fin').hidden = true; $('#yo').hidden = false; document.body.classList.remove('acaba'); frase('Aguanta un minuto sin bostezar.'); dichas.add('0'); }

// ---------- tocar ----------
const centro = s => { const p = s.K.o.position; return [p.x, p.y + .1 * s.S, p.z + .5 * s.S]; };
function toca(x, y) { let m = 1e9, a = null; for (const s of Object.values(seres)) if (s.sale > .6) { const [X, Y] = C.enPantalla(...centro(s)), d = hypot(x - X, y - Y) / (s.S * H / C.alto * (L.b - L.t) / H); if (d < m) { m = d; a = s; } } if (a && m < 1.15) { a.vg += a.plan && !a.plan.amago ? 2.5 : 6; if (!a.duerme) a.susto = 1; son.toca(KV[a.id]); navigator.vibrate?.(6); return a.id; } }
nodo.addEventListener('pointerdown', e => { if (e.button > 0) return; son.abre(); cierra(); const b = nodo.getBoundingClientRect(); toca(e.clientX - b.left, e.clientY - b.top); }); nodo.addEventListener('contextmenu', e => e.preventDefault()); addEventListener('pointerdown', () => son.abre(), { capture: true });
$('#yo').onclick = () => { son.abre(); acaba(false); }; $('#otra').onclick = otra; addEventListener('keydown', e => { son.abre(); if (e.repeat || e.key != ' ' && e.key != 'Enter' || e.target.closest?.('button,a')) return; e.preventDefault(); fase == 'juega' ? acaba(false) : $('#fin').hidden || otra(); });
const cierra = () => { $('#panel').hidden = true; $('#ajustes').setAttribute('aria-expanded', false); }; $('#ajustes').onclick = () => { const a = $('#panel').hidden; $('#panel').hidden = !a; $('#ajustes').setAttribute('aria-expanded', a); }; $('#son').onclick = e => { son.abre(); e.currentTarget.setAttribute('aria-pressed', son.calla()); }; if (!tactil) $('#teclas').hidden = false;

// ---------- cada uno ----------
function vive(s, dt) {
  const { K, D, id } = s, R = reto, dentro = id == 'bicho' || fase == 'juega' && R.t > R.entra[id] || fase != 'juega' && s.sale > .3, [x, z] = SITIO[id][alto ? 0 : 1];
  if (dentro && !s.dentro && id != 'bicho') son.asoma(KV[id]); s.dentro = dentro; { const h = min(dt, .03), m = dentro ? 1 : 0; s.vs += ((m - s.sale) * (dentro ? 34 : 60) - s.vs * (dentro ? 7.5 : 14)) * h; s.sale += s.vs * h; if (!dentro && s.sale < .01) { s.sale = max(0, s.sale); s.vs = max(0, s.vs); } }
  const antes = id != 'bicho' && fase == 'juega' ? suave(R.entra[id] - 1.5, R.entra[id] - .5, R.t) * (1 - suave(.2, .8, s.sale)) : 0, fuera = lim(s.sale, 0, 1.1); K.o.visible = s.sale > .02; const y = ladera(z) + 1.02 + (D.sube ?? 0); K.o.position.set(x, y - 2.9 * s.S * (1 - fuera), z); K.o.rotation.y = alto ? -x * .05 : -x * .055;
  // Qué hace la cara: el bostezo que toque o, si no, sueño
  const p = s.plan, tp = p ? R.t2 - p.t0r : 0; if (p && tp >= p.dura) s.plan = null; const e = s.plan ? cara(p, tp, s.e) : Object.assign(s.e, NADA, { moja: s.e.moja * exp(-dt * .5) });
  s.golpe += s.vg * dt; s.vg += (-s.golpe * 160 - s.vg * 9) * dt; s.susto = max(0, s.susto - dt * .8); const dormido = fase == 'gana' ? suave(0, 1, (tf - s.i * .35) / 1.6) : 0; s.duerme = dormido;
  // Párpados que pesan: parpadeos largos y alguna cabezada, de la que se recupera de un respingo
  const cansa = fase == 'juega' ? R.t / META : .4; if (!s.plan && !dormido) { s.sig -= dt; if (s.sig < -.42) s.sig = 1.6 + random() * 3.4; s.tCab -= dt; if (s.tCab < -2.1) { s.tCab = 7 + random() * 8; s.vg += 3; s.susto = .55; } } else { s.sig = max(s.sig, .5); s.tCab = max(s.tCab, 3.5); } const pes = s.tCab < 0 ? suave(0, -1.9, s.tCab) * .62 : 0; s.cab += ((s.plan ? 0 : pes) - s.cab) * (1 - exp(-dt * (s.tCab < 0 ? 6 : 18)));
  const parp = s.sig < 0 ? 1 - sin(lim(-s.sig / .42) * PI) : 1, ab = (mez(.62, .44, cansa) + .55 * suave(0, .7, s.susto)) * parp * (1 - .6 * s.cab);
  // A dónde mira: a ti, al que bosteza o a la nada
  s.cuando -= dt; if (s.cuando < 0) { s.cuando = .8 + random() * 2; const o = foco && foco != s && random() < .7 ? foco.K.o.position : null; s.va = fase == 'pillado' ? [0, .05] : o ? [lim((o.x - x) * .35, -.9, .9), lim((o.y - y) * .3, -.6, .6)] : random() < .62 ? [0, 0] : [(random() - .5) * .9, -.25 + random() * .3]; } if (s.plan && !p.amago && tp < p.mira) s.va = [0, 0]; else if (p?.amago && tp > p.mira) s.va = [0, .02]; for (const k of [0, 1]) s.mira[k] += (s.va[k] - s.mira[k]) * (1 - exp(-dt * 9));
  const aire = respira(t + s.fase), rie = fase == 'pillado' ? suave(.1, .7, tf) * (s.plan ? .3 : 1) : 0; if (rie) e.ceja = max(e.ceja, .7 * rie); if (dormido) { const u = respira(t + s.fase); e.abre = max(e.abre, .10 * dormido * u); e.redondo = max(e.redondo, .4 * dormido * u); const f = ((t + s.fase) / 4.6) % 1; if (dormido > .95 && f < .05 && s.ron > .5) { s.ron = 0; son.ronca(s.S ** 1.4 * (id == 'hipo' ? 1.15 : 1)); } s.ron += dt; }
  K.pon(e, { parpado: ab * (1 - dormido), mira: s.mira, t, dt, pesa: max(s.cab, dormido * .95), aire: aire * (dormido ? 1.5 : .8), golpe: s.golpe * (calma ? .4 : 1), sonrie: rie });
  C.u.uCama.value[s.i].set(x, z, s.sale > .01 || antes ? D.radio ?? .95 : 0, lim(fuera)); C.u.uAire.value[s.i].set((aire * .35 + e.pecho) * lim(fuera), antes * (.62 * s.S) * (1 + .08 * sin(t * 17)), 0, 0);
}
function vida(dt) {
  t += dt; tf += dt; mide(); const R = reto; R.t2 = (R.t2 ?? 0) + dt;                      // t2 no se para al acabar: los bostezos empezados se terminan
  if (faltan.length && t > .5 + (4 - faltan.length) * .7) { const s = cria(faltan.shift()); s.K.o.visible = true; C.r.compile(s.K.o, C.cam, C.s); s.K.o.visible = false; }
  let nuevos = []; if (fase == 'juega') { nuevos = R.pasa(dt); if (R.t >= META) acaba(true); else if (floor(R.t) != ultTic) { ultTic = floor(R.t); $('#seg').textContent = reloj(R.t); son.tic(ultTic % 2); } }
  // Mientras lees el final siguen bostezando, sin prisa
  else if (fase == 'pillado') { ciclo -= dt; if (ciclo < 0 && tf > 3.5) { ciclo = 4.5 + random() * 2; const l = Object.values(seres).filter(s => s.sale > .9 && !s.plan); if (l.length) { const s = l[floor(random() * l.length)]; nuevos = [R.suelto(s.id)]; } } }
  for (const p of nuevos) { const s = seres[p.quien]; if (!s) continue; p.t0r = R.t2; s.plan = p; if (!p.amago) foco = s; }
  for (const s of Object.values(seres)) { if (s.plan && !s.plan.voz && s.plan.t0r != null) { const p = s.plan, o = { ...p, t0: p.t0r }; p.voz = 1; if (son.c && son.on) son.voz(Object.assign(o, { voz: 0 }), () => R.t2, lim(K_x(s) * .16, -.6, .6), p.amago ? .8 : .9); else p.voz = 0; } vive(s, dt); }
  if (foco && !foco.plan) foco = null; son.tapa(foco ? foco.e.aprieta * .8 : 0); habla();
  const va = fase == 'gana' ? 1 - .9 * suave(.6, 3.6, tf) : 1; vela += (va - vela) * (1 - exp(-dt * 4)); C.luz(vela);
  { const b = seres.bicho, d = suave(3, 4.5, fase == 'gana' ? tf : 0), u = respira(t + b.fase); pompa.visible = d > 0; if (d) { const v = b.K.nariz.getWorldPosition(new T.Vector3), r = .05 + .19 * u; pompa.scale.setScalar(max(.001, r * d)); pompa.position.set(v.x + .10 + r * .5, v.y - .02 - r * .1, v.z + .10 + r * .7); } }
  camara(dt);
}
const K_x = s => s.K.o.position.x;

// ---------- cámara ----------
function mide() { const w = nodo.clientWidth, h = nodo.clientHeight; if (w != W || h != H) { W = w; H = h; alto = H > W * .95; } const corto = innerHeight < 480 && innerWidth >= 560, a = $('header').getBoundingClientRect(), f = !$('#fin').hidden && !corto, b = (f ? $('#fin') : $('#yo').hidden ? $('#ajustes') : $('#yo')).getBoundingClientRect(); L = { t: corto ? 12 : min(a.bottom, H * .4), b: corto && !$('#fin').hidden ? H - 14 : max(b.top - 6, H * .42), r: corto && !$('#fin').hidden ? $('#fin').getBoundingClientRect().left : W }; }
// Lo que ocupan las cabezas que hay, tal como las ve la cámara: las de delante salen más grandes y más abajo
const M = new T.Vector3, caja = al => { const l = Object.values(seres).filter(s => s.id == 'bicho' || s.dentro).map(s => { const [x, z] = SITIO[s.id][alto ? 0 : 1]; return [x, ladera(z) + 1.02 + (s.D.sube ?? 0), z, s.S]; }), z = l.reduce((a, b) => a + b[2], 0) / l.length, y = l.reduce((a, b) => a + b[1], 0) / l.length, D = al * H / (L.b - L.t) / 2 / .2126; let x0 = 9, x1 = -9, y0 = 9, y1 = -9; for (const [x, yy, zz, S] of l) { const f = D / max(3, D - (zz - z)), v = (yy - y) - (zz - z) * .13; x0 = min(x0, (x - 1.22 * S) * f); x1 = max(x1, (x + 1.22 * S) * f); y0 = min(y0, (v - .98 * S) * f); y1 = max(y1, (v + (S > 1.2 ? 1.42 : S > .97 ? 1.75 : 1.15) * S) * f); } return [x0, x1, y + y0, y + y1, z]; };
function camara(dt) {
  const h = L.b - L.t, prop = L.r / h, [x0, x1, y0, y1, z] = caja(C.alto); let al = max(y1 - y0, (x1 - x0) / prop), x = (x0 + x1) / 2, y = (y0 + y1) / 2, zz = z; const p = foco?.plan;
  // Se acerca al que bosteza mientras coge aire
  if (p && !calma && fase == 'juega') { const k = (foco.dentro ? 1 : 0) * suave(-.1, .5, foco.e.abre) * mez(alto ? .62 : .45, alto ? .22 : .08, suave(alto ? 30 : 20, alto ? 50 : 34, reto.t)), o = foco.K.o.position, S = foco.S, ay = (foco.id == 'hipo' ? 2.9 : 2.5) * S, a2 = max(ay, 2.35 * S / prop); x = mez(x, o.x, k); y = mez(y, o.y + (foco.id == 'hipo' ? .42 : .06) * S, k); zz = mez(z, o.z, k); al = mez(al, min(al, a2), k); }
  C.encuadra(W, H, L, M.set(x, y, zz), al, dt, fase == 'juega' ? 1.5 : 2.4);
}
let ta = 0, fps = 60, mal = 0, cuadros = 0;
function bucle(Tm) {
  requestAnimationFrame(bucle); const dd = (Tm - ta) / 1000; ta = Tm; if (dd <= 0 || dd > 1) return; const n = Math.ceil(dd / .034); for (let i = 0; i < n; i++) vida(dd / n); C.pinta();
  fps += (1 / dd - fps) * .05; if (++cuadros > 90) { mal = fps < 42 ? mal + dd : 0; if (mal > 1 && C.escala > .45) { mal = 0; cuadros = 0; C.escala *= .82; if (C.escala < .7 && C.sol.shadow.mapSize.x > 800) { C.sol.shadow.mapSize.set(768, 768); C.sol.shadow.map?.dispose(); C.sol.shadow.map = null; } } } // si va justo, menos nitidez
  if (q.has('fps')) $('#fps').textContent = `${fps.toFixed(0)} fps · ${nodo.width}×${nodo.height} · ${C.r.info.render.calls} llamadas · ${C.r.info.render.triangles} tri`;
}
document.addEventListener('visibilitychange', () => { if (document.hidden) son.c?.suspend(); else son.c?.resume(); }); nodo.addEventListener('webglcontextrestored', () => location.reload());
// Para las pruebas: ?para no arranca el bucle y bostezo.haz(segundos) adelanta el reloj y pinta el último cuadro. ?semilla= repite la misma partida
window.bostezo = { C, son, seres, toca, acaba, otra, sitio: id => C.enPantalla(...centro(seres[id])), get reto() { return reto; }, get estado() { return { fase, t: reto.t, dentro: Object.values(seres).filter(s => s.sale > .8).map(s => s.id), bostezan: Object.values(seres).filter(s => s.plan && !s.plan.amago).map(s => s.id), hechos: reto.hechos.length, frase: dicho, mejor, escala: C.escala }; }, haz(s, pinta = true) { for (let i = 0; i < Math.round(s * 30); i++) vida(1 / 30); if (pinta) C.pinta(); return this.estado; } };
if (navigator.userActivation?.hasBeenActive) son.abre(); frase('Aguanta un minuto sin bostezar.'); vida(1e-3); camara(9); C.pinta(); if (!q.has('para')) requestAnimationFrame(bucle); document.body.classList.add('lista');
