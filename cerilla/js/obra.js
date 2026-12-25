/* La prueba: una mano con una cerilla. Fases: apagada → prende → arde → humo → cambia (baja la mano y sube con otra).
   Todo está en centímetros. El fuego vive en un plano vertical que mira a la cámara, colgado de la punta que arde. */
import { Pintor, mat, v3 } from './pintor.js';
import { Fuego, Pinceladas } from './fuego.js';
const $ = s => document.querySelector(s), lim = (v, a, b) => v < a ? a : v > b ? b : v, sua = (a, b, v) => { v = lim((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v) }, G = Math.PI / 180;
const par = new URLSearchParams(location.search), calma = matchMedia('(prefers-reduced-motion:reduce)'), cv = $('#c'), boton = $('#boton'), ayuda = $('#ayuda');
/* un vaivén que no se repite a la vista */
const vaiven = (t, s) => Math.sin(t * .73 + s) * .5 + Math.sin(t * 1.71 + s * 2.3) * .3 + Math.sin(t * 3.37 + s * 4.1) * .2;
const CENTRO = -58 * G, FRENTE = 3.18, ACABA = 1.05, INCLINA = 9 * G;
let pintor, fuego, pinc, calidad = +(par.get('calidad') || 1), t = 0, fase = 'apagada', tf = 0, encender = false;
const E = { yf: FRENTE, dobla: 0, brasa: 0, cabeza: 0, chispa: 0, vida: 0, soplo: 0, lado: 1, frio: 1, tot: 0 };
/* la mano: dónde está, dónde la quieres (qx, qa) y cuánto baja al cambiar de cerilla */
const H = { x: 0, a: INCLINA, vx: 0, va: 0, qx: 0, qa: INCLINA, baja: 0 };
let az = CENTRO, al = 5 * G, O = [0, 3.4, 0], vO = [0, 0], M, r, nv, chispas = [], humo = [], sale = 0;
const dobla = y => { const d = Math.max(y - E.yf, 0); return [E.dobla * d * d, y - E.dobla * E.dobla * d * d * d * .66, 0] };
const enMundo = p => [0, 1, 2].map(i => M[i] * p[0] + M[4 + i] * p[1] + M[8 + i] * p[2] + M[12 + i]);
const delPlano = (x, y, h = 0) => [0, 1, 2].map(i => O[i] + r[i] * x + (i === 1 ? y : 0) + nv[i] * h);
function coloca() {
  r = [Math.cos(az), 0, -Math.sin(az)]; nv = [Math.sin(az), 0, Math.cos(az)]; const tb = calma.matches ? 0 : 1, a = H.a + vaiven(t * 1.3, 2) * .012 * tb, R = mat.eje(nv, a);
  M = mat.de(R[0], R[1], R[2], v3.sum(v3.esc(r, H.x + 2.6 * Math.sin(Math.max(0, H.a - INCLINA)) + vaiven(t, 5) * .035 * tb), [0, -H.baja + vaiven(t * .9, 9) * .03 * tb, 0]));
}
function nueva() { Object.assign(E, { yf: FRENTE, dobla: 0, brasa: 0, cabeza: 0, chispa: 0, vida: 0, giro: Math.random() }); fuego = new Fuego(); pinc = new Pinceladas() }
function pon(f) { fase = f; tf = 0; const T = { apagada: 'Encender', prende: 'Soplar', arde: 'Soplar', humo: 'Otra cerilla', cambia: 'Otra cerilla' }[f]; boton.textContent = T; boton.disabled = f === 'cambia' }
function pulsa() { if (fase === 'apagada') pon('prende'); else if (fase === 'arde' || fase === 'prende' && tf > .5) { E.soplo = .4; E.lado = Math.random() < .5 ? -1 : 1 } else if (fase === 'humo' && tf > .5) { encender = true; pon('cambia') } }
function avanza(dt) {
  t += dt; tf += dt;
  /* la mano va detrás del dedo, con su peso */
  const k = 60, c = 13; H.vx += ((H.qx - H.x) * k - H.vx * c) * dt; H.x += H.vx * dt; H.va += ((H.qa - H.a) * k - H.va * c) * dt; H.a += H.va * dt;
  if (fase === 'cambia') { H.baja = 15 * (tf < .7 ? sua(0, .7, tf) : 1 - sua(.8, 1.6, tf)); if (tf >= .7 && E.cabeza > 0) nueva(); if (tf > 1.7) pon(encender ? 'prende' : 'apagada') }
  coloca();
  /* cómo va la cerilla */
  if (fase === 'prende') { E.chispa = sua(0, .05, tf) * (1 - sua(.12, .62, tf)); E.cabeza = sua(.08, .9, tf); E.vida = sua(.25, .9, tf); E.brasa = sua(.3, .8, tf); if (tf > 1) pon('arde') }
  if (fase === 'arde' || fase === 'prende' && tf > .6) { const u = M[5], v = u > 0 ? .17 - .085 * u : .17 - .36 * u; E.yf -= v * dt; E.brasa += (.55 + .25 * vaiven(t * 2, 1) - E.brasa) * Math.min(1, dt * 4); if (E.yf < ACABA) E.vida -= dt * .9; if (E.vida <= .16) { E.vida = 0; pon('humo') } }
  if (fase === 'humo') { E.chispa = 0; E.brasa = Math.max(0, E.brasa - dt * (tf < .5 ? -.8 : .38)); E.brasa = Math.min(1.1, E.brasa) }
  E.dobla = .085 * (1 - Math.exp(-(FRENTE - E.yf) * 1.1)) * (E.giro > .5 ? 1 : -1);
  if (E.soplo > 0) { E.soplo -= dt; if (E.soplo < .22 && E.vida > 0) { E.vida = 0; E.chispa = 0; pon('humo') } }
  /* el fuego cuelga de la punta */
  const cab = fase === 'prende' ? 1 - sua(.45, 1, tf) : 0, yo = E.yf + .22 + (3.45 - E.yf - .22) * cab, A = O; O = enMundo(dobla(yo)); const d = v3.res(O, A), kv = Math.min(1, dt * 25), w = [lim(v3.dot(d, r) / dt, -45, 45), lim(d[1] / dt, -45, 45)]; vO = vO.map((x, i) => x + (w[i] - x) * kv);
  const br = calma.matches ? .35 : 1, gas = []; if (E.vida > .1) for (let i = 0; i < 4; i++) { const p = v3.res(enMundo(dobla(Math.min(E.yf - .04 + i * .27, 3.5))), O); gas.push({ x: v3.dot(p, r), y: p[1], r: .125, f: (.92 - .05 * i) * E.vida * (1 + br * (.05 * vaiven(t * 9, i) + .06 * vaiven(t * 2.1, 4))), e: 90 * E.vida }) }
  if (fase === 'prende' && tf < .85) { const q = v3.res(enMundo([0, 3.45, 0]), O), f = sua(0, .06, tf) * (1 - sua(.35, .85, tf)); gas.push({ x: v3.dot(q, r), y: q[1], r: .16 + .20 * f, f: .98 * f, e: 420 * f }) }
  const aire = [(2.2 * vaiven(t * 1.7, 3) + 11 * Math.max(0, vaiven(t * .9, 7) - .3) * (vaiven(t * .23, 2) > 0 ? 1 : -1)) * br - vO[0], -vO[1]], pasos = Math.ceil(dt * 120 - .1), o = { aire, gas, soplo: E.soplo > 0 ? E.lado * 230 * sua(0, .08, .4 - E.soplo) : 0, vueltas: calidad < .6 ? 10 : 16 };
  for (let i = 0; i < pasos; i++) fuego.paso(dt / pasos, o); fuego.mide(dt); pinc.mueve(fuego, dt, calma.matches, E.chispa);
  E.tot = fuego.fuerza / 1.7; E.frio += ((1 - sua(.02, .35, E.tot + E.chispa)) - E.frio) * Math.min(1, dt * (E.tot > .2 ? 9 : 1.6));
  /* chispas de la cabeza */
  if (fase === 'prende' && tf < .3) for (let i = 0; i < 90 * dt / .3; i++) { const a = Math.random() * 6.283, q = 22 + 75 * Math.random() ** 2, e = Math.random() * 1.5 - .35; chispas.push({ p: enMundo([0, 3.5, 0]), v: v3.sum(v3.esc(r, Math.cos(a) * Math.cos(e) * q), v3.sum(v3.esc(nv, Math.sin(a) * Math.cos(e) * q), [0, Math.sin(e) * q, 0])), e: 0, vida: .15 + .45 * Math.random(), s: Math.random() }) }
  for (const q of chispas) { q.e += dt; q.v = v3.esc(q.v, 1 - 3.2 * dt); q.v[1] -= 160 * dt; q.p = v3.sum(q.p, v3.esc(q.v, dt)) } chispas = chispas.filter(q => q.e < q.vida);
  /* humo: una nube al prender y un hilo al apagarse */
  const cad = fase === 'humo' ? 46 * (1 - sua(1.6, 3.6, tf)) * Math.min(1, E.brasa * 2) : fase === 'prende' && tf > .06 && tf < .8 ? 26 : 0; sale += cad * dt; while (sale > 1) { sale--; const pf = fase === 'prende', o = enMundo(dobla(pf ? 3.6 : Math.min(E.yf + .35 + .5 * Math.random(), 3.45))); humo.push({ p: v3.sum(o, v3.esc(r, pf ? (Math.random() - .5) * .5 : 0)), h: 0, e: 0, s: Math.random(), pf, x: pf ? (Math.random() - .5) * 5 : 0, n: humo.n = (humo.n || 0) + 1 }) }
  for (const q of humo) { q.e += dt; const v = q.pf ? 9 : 7.5 + 3 * sua(0, 1, q.e), h = q.h, g = sua(.8, 5, h) * 6.5; q.h += v * dt; q.p[1] += v * dt; const x = (g * (Math.sin(h * 1.15 - t * 3.1) + .6 * Math.sin(h * 2.3 - t * 1.7 + 1)) + q.x + aire[0] * 0 + 1.3 * vaiven(t * .8, 3)) * dt + (E.soplo > 0 ? E.lado * 30 * dt * Math.exp(-h) : 0); q.p = v3.sum(q.p, v3.esc(r, x)); q.p = v3.sum(q.p, v3.esc(nv, g * .7 * Math.sin(h * 1.4 - t * 2.3 + 2) * dt)) } humo = Object.assign(humo.filter(q => q.e < (q.pf ? 1.5 : 2.6)), { n: humo.n });
}
function pinta() {
  const w = cv.width, h = cv.height, alta = h > w, fov = 28 * G, D = alta ? 27 : 17.5, foco = [.35 * r[0], alta ? 2.4 : 2.95, .35 * r[2]], ojo = v3.sum(foco, v3.esc([Math.sin(az) * Math.cos(al), Math.sin(al), Math.cos(az) * Math.cos(al)], D)), a = [], T = fuego.trozos, sf = T.reduce((s, q) => s + q.f, 0);
  const luces = T.map(q => [...delPlano(q.x, q.y), Math.min(q.f / 1.7, .55)]), cab = enMundo([0, 3.5, 0]); if (E.chispa > .01) { luces[0] = [...cab, luces[0][3] + 1.0 * E.chispa] }
  const b = sf > .02 ? delPlano(T.reduce((s, q) => s + q.x * q.f, 0) / sf, T.reduce((s, q) => s + q.y * q.f, 0) / sf) : E.chispa > .01 ? cab : O, tot = luces.reduce((s, l) => s + l[3], 0);
  /* el humo se pinta de largo: cada pincelada va de una bocanada a la siguiente */
  humo.forEach((q, i) => { const n = humo[i + 1], ju = !q.pf && n && n.n === q.n + 1 && !n.pf, e = q.e, vi = q.pf ? 1.5 : 2.6, L = ju ? v3.res(q.p, n.p) : v3.sum(v3.esc(r, .9 * Math.sin(q.h * 1.6 + q.s * 6)), [0, 1, 0]), l = v3.lar(L), cal = Math.min(1, tot * .8), f = (q.pf ? .30 : .30 + .30 * q.s) * (1 - .4 * e / vi); if (ju && l > 2.5) return;
    a.push({ p: ju ? v3.mez(q.p, n.p, .5) : q.p, t: v3.uni(L), L: ju ? l * .5 + .16 + .12 * e : .5 + .7 * e, W: q.pf ? .05 + .13 * e : .03 + .10 * e * (.4 + q.s), c: [f * (.30 + .75 * cal), f * (.36 + .45 * cal), f * (.50 + .15 * cal)], pr: sua(0, .1, e) * (1 - sua(vi * .3, vi, e)) * (q.pf ? .38 : .95), s: q.s, k: 0, r: .5 }) });
  for (const q of pinc.pinta || []) a.push({ p: delPlano(q.x, q.y, q.h), t: v3.sum(v3.esc(r, q.tx), [0, q.ty, 0]), L: q.L, W: q.W, c: q.c, pr: q.pr, s: q.s, k: q.k, r: .55 });
  for (const q of chispas) { const f = q.e / q.vida, l = v3.lar(q.v); a.push({ p: q.p, t: v3.uni(q.v), L: .05 + l * .010, W: .022 + .02 * q.s, c: [3.2, 2.6 * (1 - f) + .35, 1.8 * (1 - f) ** 2 + .03], pr: 1 - f * f, s: q.s, k: 0, r: .3 }) }
  pintor.pinta({ vista: mat.mira(ojo, foco), proy: mat.persp(fov, w / h, 1, 120), ojo, fov, gordo: 13 * Math.max(.75, h / 900) * (calidad < .6 ? 1.2 : 1), esc: 1, M, mano: enMundo([0, -1, 0]), luces, sol: b, base: O, punta: sf > .02 ? delPlano(T[2].x, T[2].y) : O, frio: E.frio, chispa: E.chispa, brillo: Math.min(tot, 1.8) * .85, quema: [E.yf, E.dobla, E.brasa, E.cabeza], fuego: a });
}
function paso(dt) { if (!calma.matches) az = CENTRO + 4 * G * Math.sin(t * .11); avanza(dt); pinc.pinta = pinc.lista() }
function mide() { const dp = Math.min(devicePixelRatio || 1, 2), w = innerWidth, h = innerHeight, e = Math.min(dp, Math.sqrt(1.9e6 / (w * h))) * calidad; pintor.mide(Math.round(w * e), Math.round(h * e)) }
let antes = 0, lento = 0, rapido = 0;
function cuadro(q) {
  requestAnimationFrame(cuadro); const dt = lim((q - antes) / 1000, .004, .05); const real = q - antes; antes = q; paso(dt); pinta();
  /* si el aparato no llega, menos puntos */
  if (!par.has('calidad') && t > 1.5 && real < 400) { lento = real > 24 ? lento + 1 : Math.max(0, lento - .5); if (lento > 25 && calidad > .45) { calidad *= .86; lento = 0; mide() } }
}
let quita; const di = s => { ayuda.textContent = s; ayuda.classList.add('sale'); clearTimeout(quita); quita = setTimeout(() => ayuda.classList.remove('sale'), 5200) };
/* un dedo: de lado, la mueves; hacia abajo, la tumbas. Un toque corto, enciende o sopla */
let dedo = null; const LX = 3.4, AB = 74 * G;
cv.addEventListener('pointerdown', e => { if (dedo) return; cv.setPointerCapture(e.pointerId); dedo = { id: e.pointerId, x: e.clientX, y: e.clientY, qx: H.qx, qa: H.qa, m: 0 } });
cv.addEventListener('pointermove', e => { if (!dedo || dedo.id !== e.pointerId) return; const u = Math.min(innerWidth, innerHeight), dx = (e.clientX - dedo.x) / u, dy = (e.clientY - dedo.y) / u; dedo.m = Math.max(dedo.m, Math.hypot(e.clientX - dedo.x, e.clientY - dedo.y)); if (dedo.m < 8) return; const lx = innerWidth < innerHeight ? 1.8 : LX; H.qx = lim(dedo.qx + dx * 9, -lx, lx); H.qa = lim(dedo.qa + dy * 3.2, -10 * G, AB) });
const suelta = e => { if (!dedo || dedo.id !== e.pointerId) return; const toque = dedo.m < 8 && e.type === 'pointerup'; dedo = null; if (toque) pulsa() }; cv.addEventListener('pointerup', suelta); cv.addEventListener('pointercancel', suelta);
boton.addEventListener('click', pulsa);
addEventListener('keydown', e => { if (e.ctrlKey || e.metaKey || e.altKey) return; const m = { ArrowLeft: [-.6, 0], ArrowRight: [.6, 0], ArrowDown: [0, 12 * G], ArrowUp: [0, -12 * G] }[e.key]; if (m) { H.qx = lim(H.qx + m[0], -LX, LX); H.qa = lim(H.qa + m[1], -10 * G, AB); e.preventDefault() } else if (e.key === ' ' && document.activeElement !== boton) { pulsa(); e.preventDefault() } });
try {
  const [i, b] = await Promise.all([fetch('datos/cuadro.json').then(r => r.json()), fetch('datos/cuadro.bin').then(r => r.arrayBuffer())]);
  pintor = new Pintor(cv, i, b); nueva(); E.giro = .8; mide(); addEventListener('resize', mide); coloca(); O = enMundo([0, 3.4, 0]);
  $('#aviso').textContent = ''; boton.hidden = false; pon('apagada');
  if (par.has('fijo')) { paso(1 / 60); pinta() } else { requestAnimationFrame(q => { antes = q; cuadro(q) }); di('Toca para encenderla. Arrastra para moverla; hacia abajo, la tumbas.') }
  /* para las pruebas: avanza a mano y mira */
  window.cerilla = { E, H, pulsa, get fase() { return fase }, get tf() { return tf }, get calidad() { return calidad }, get fuego() { return fuego }, corre(s, paso1 = 1 / 60) { for (let q = 0; q < s - 1e-6; q += paso1) paso(paso1); return { fase, tot: E.tot, yf: E.yf } }, pinta };
} catch (e) { console.error(e); $('#aviso').textContent = 'No se ha podido abrir: hace falta WebGL2.' }
