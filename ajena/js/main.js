// Ajena. Une cámara, seguimiento, calibración y dibujo.
import { Rastreador } from './rastreador.js';
import { Observador } from './observador.js';
import { Mano, mideProporciones, apertura, focal, puntosCam } from './ajuste.js';
import { MEDIA, NP } from './esqueleto.js';
import { Lienzo, NIVELES } from './lienzo.js';
import { TIPOS } from './tipos.js';
import { Sonido } from './sonido.js';
import { Montaje } from './montaje.js';
import { silueta } from './silueta.js';
import { Clon } from './clon.js';
import { Marcas, Medidas } from './marcas.js';
import { SinCamara, taller } from './sincamara.js';
import { M3, clamp, mix, hacia, unit, dot, mas, menos, por, cruz, largo, mediana } from './util.js';
const $ = id => document.getElementById(id), Q = new URLSearchParams(location.search), DEBUG = Q.has('debug'), movil = matchMedia('(pointer:coarse)').matches, FUERZA = Q.has('nivel');
export const A = window.ajena = { fase: 'portada', manos: [], prop: null, nivel: FUERZA ? clamp(+Q.get('nivel') | 0, 0, 3) : movil ? 1 : 3, espejo: -1, tipo: TIPOS.includes(Q.get('mano')) ? Q.get('mano') : TIPOS[0], mallas: {}, t: 0, fps: 0, tAj: 0, tMi: 0 };
const ras = A.ras = new Rastreador(), ojo = A.ojo = new Observador(), sola = A.sola = new SinCamara(), med = A.med = new Medidas(), son = A.son = new Sonido(), caps = new Float32Array(80 * 8), clon = A.clon = new Clon(Q.has('prueba')); let L, marcas, nuevo = null, ultT = 0;

// ---- mallas, construidas en otro hilo
let obrero = null, nObra = 0; const obras = new Map();
async function construye(tipo, prop, op = {}) { const cal = NIVELES[A.nivel].malla; try { obrero ||= (() => { const w = new Worker(new URL('./obrador.worker.js', import.meta.url), { type: 'module' }); w.onmessage = e => { const o = obras.get(e.data.id); obras.delete(e.data.id); e.data.m ? o?.ok(e.data.m) : o?.ko(new Error(e.data.error)); }; w.onerror = () => { for (const o of obras.values()) o.ko(new Error('obrador')); obras.clear(); }; return w; })(); const id = ++nObra; return await new Promise((ok, ko) => { obras.set(id, { ok, ko }); obrero.postMessage({ id, tipo, prop, calidad: cal, op }); }); } catch (e) { return (await import('./tipos.js')).construir(tipo, prop, cal, op); } }
// todas las manos con tus medidas: la que toca primero y las demás detrás, sin prisa
let tanda = 0; async function todas(prop, op, alLlegar, sigue) { const t = ++tanda, nuevas = {}, orden = [A.tipo, ...TIPOS.filter(k => k !== A.tipo)]; for (const k of orden) { const g = await construye(k, prop, op); if (t !== tanda || !sigue()) { Object.values(nuevas).forEach(m => L.fuera(m)); return; } nuevas[k] = L.pon(g); if (k === A.tipo) alLlegar?.(g); } const v = A.mallas; A.mallas = nuevas; for (const q of [...A.manos, ...(A.sola2 ? [A.sola2] : [])]) if (q.mont && q.mont.g !== nuevas[q.tipo]) { q.mont = new Montaje(nuevas[q.tipo], prop); q.viejo = null; } for (const k in v) if (v[k] !== nuevas[k]) L.fuera(v[k]); }
const mallaDe = k => A.mallas[k]?.gl ? A.mallas[k] : null;

// ---- pistas: una frase, y se va
let tPista = 0; const pista = (t, seg = 0) => { const p = $('pista'); clearTimeout(tPista); if (!t) { p.classList.remove('ve'); return; } if (p.textContent !== t) p.textContent = t; p.classList.add('ve'); if (seg) tPista = setTimeout(() => p.classList.remove('ve'), seg * 1000); };
const fase = f => { A.fase = document.body.dataset.fase = f; };
let tToca = 0; const toca = () => { document.body.classList.add('toca'); clearTimeout(tToca); tToca = setTimeout(() => document.body.classList.remove('toca'), 3200); };

// ---- sin cámara (también es la portada)
let fondoT = null; function escenario() { const a = innerWidth / innerHeight, W = a > 1 ? 960 : Math.round(960 * a), H = a > 1 ? Math.round(960 / a) : 960; fondoT = taller(W, H); L.sube(fondoT, W, H); L.fondo(caps, 0, { aprende: false }); }
async function monta0() { A.mallas = {}; const sg = () => A.fase === 'portada' || A.fase === 'sola'; A.sola2 = null; todas(MEDIA, { peana: true }, m => { A.mallas = { ...A.mallas, [m.tipo]: m }; A.sola2 = { tipo: m.tipo, mont: new Montaje(m, MEDIA) }; A.montaS = 0; }, sg); }
// ---- cambio de mano: se cierra el puño, y al abrir ya es otra. La nueva recorre la mano desde la muñeca y la vieja se va por delante
const curva = th => { let s = 0; for (let f = 0; f < 4; f++) s += th[13 + 4 * f] + th[15 + 4 * f]; return s / 4 * 57.3; };
function cambio(q, th, dt, x, prop) {
  if (q.cam !== undefined) { q.cam += dt / 1.15; if (q.cam >= 1) { q.cam = undefined; q.viejo = null; } return; } const c = curva(th); if (c > 148) { q.puno = (q.puno || 0) + dt; q.pend = 0; return; } if (q.pend > 0) q.pend -= dt; else { if (!(q.puno > .08)) { q.puno = 0; return; } if (c > 122) return; q.pend = 2; }
  q.puno = 0; const k = TIPOS[(TIPOS.indexOf(q.tipo) + 1) % TIPOS.length], g = mallaDe(k); if (!g) return; q.pend = 0; q.viejo = q.mont; q.mont = new Montaje(g, prop); q.tipo = k; q.cam = 0; A.cambios = (A.cambios || 0) + 1; if (q !== A.sola2) A.tipo = k; else A.tipoS = k; nombra(null); son.cambia(k, x, .9);
}
const dibujos = (q, o, ...a) => { const r = []; if (q.cam !== undefined) { if (q.viejo) { q.viejo.coloca(...a, { ...o, quita: clamp(q.cam * 1.12) }); r.push({ m: q.viejo, sale: true }); } o = { ...o, monta: Math.min(o.monta, clamp(q.cam)) }; } q.mont.coloca(...a, o); r.push({ m: q.mont }); return r; };
// ---- el nombre de cada hueso: tocándolo en la pantalla o con el índice de la otra mano
let rot = null; function nombra(r) { rot = r; const e = $('nombre'); e.classList.toggle('ve', !!r); if (r) e.textContent = r.n; }
const aPant = c => { const k = focal(L.asp) / -c[2]; return marcas.p ? marcas.p(c[0] * k, c[1] * k).map(v => v / marcas.d) : null; };
function hueso(q, P, tope) { if (q.tipo !== 'hueso' || q.cam !== undefined || !q.mont) return null; let b = null; const g = q.mont.g.piezas; for (let i = 0; i < g.length; i++) { if (!g[i].nombre) continue; const E = (g[i].eje || [g[i].c]).map(v => q.mont.en(i, v)), a = aPant(E[0]), z = E[1] ? aPant(E[1]) : a; if (!a || !z) continue; const d = [z[0] - a[0], z[1] - a[1]], l = d[0] ** 2 + d[1] ** 2 || 1, t = clamp(((P[0] - a[0]) * d[0] + (P[1] - a[1]) * d[1]) / l), r = Math.hypot(P[0] - a[0] - d[0] * t, P[1] - a[1] - d[1] * t); if (r < tope && (!b || r < b.r)) b = { r, i, q, n: g[i].nombre, t: A.t }; } return b; }
A.punto = (q, i) => { const g = q.mont.g.piezas[i]; return aPant(q.mont.en(i, g.eje ? g.eje[0].map((v, k) => (v + g.eje[1][k]) / 2) : g.c)); };
function rotulo() {
  if (A.fase === 'busca' || A.fase === 'monta') return; marcas.limpia(); marcas.pon(L, A.fase === 'mano' ? A.espejo : 1); if (A.fase === 'mano' && A.manos.length > 1) for (const [q, o] of [[A.manos[0], A.manos[1]], [A.manos[1], A.manos[0]]]) if (o.hay && o.J && q.hay) { const P = aPant(o.J.C[8]), b = P && hueso(q, P, 26 + .05 * innerHeight * q.esc); if (b && (!rot || rot.i !== b.i || rot.q !== q)) { nombra(b); son.c && son.grano('hueso', { m: [1, 1], f: [1100, 1500], d: .04, v: .7, q: 6 }, .8, 0, b.i, 0); } else if (b) rot.t = A.t; }
  if (!rot) return; if (A.t - rot.t > 3.2 || rot.q.tipo !== 'hueso' || rot.q.hay === false || !rot.q.mont) return nombra(null); const g = rot.q.mont.g.piezas[rot.i]; if (!g?.nombre) return nombra(null); const p = aPant(rot.q.mont.en(rot.i, g.eje ? g.eje[0].map((v, k) => (v + g.eje[1][k]) / 2) : g.c)), e = $('nombre'); if (!p || !rot.q.mont.H[1]) return;
  // fuera de la mano, al lado que tenga sitio, y con una raya hasta el hueso
  e.style.paddingLeft = e.style.paddingRight = 0; const w = e.offsetWidth, xs = rot.q.mont.H.slice(0, 21).map(h => aPant(h.o)?.[0]).filter(v => v === v && v !== undefined), a = Math.min(...xs) - 26, b = Math.max(...xs) + 26, der = innerWidth - b >= w + 8 || innerWidth - b > a, d = Math.max(16, der ? Math.min(b, innerWidth - w - 8) - p[0] : p[0] - Math.max(a, w + 8)); e.style[der ? 'paddingLeft' : 'paddingRight'] = d + 'px'; e.style.transform = `translate(${der ? p[0] : p[0] - d - w}px,${clamp(p[1] - e.offsetHeight, 4, innerHeight - 40)}px)`;
}
function pintaSola(dt) {
  const S2 = A.sola2; if (!S2) { L.dibuja([], luzSola()); return; } const a = L.asp, port = A.fase === 'portada', ap = a > 1, f = focal(a); A.montaS = Math.min(1, A.montaS + dt / 1.9); const q = sola.lee(dt, { gui: port ? 158 : 180, centro: port ? (ap ? [1.0, -.2] : [.42, 1.42]) : [0, ap ? -.1 : .1], z: port ? (ap ? 4.95 : 6.6) : ap ? 5.2 : 6.4 }), s = puntosCam(q, MEDIA, {}); if (!port && A.montaS >= 1) cambio(S2, q.th, dt, 0, MEDIA); if (!port) son.mueve(S2, q.th, S2.tipo, 0, dt); const D = dibujos(S2, { monta: A.montaS, t: A.t, dt, fino: A.nivel > 1, nuevo: true }, q, s, M3.por(q.R, [q.s, 0, 0, 0, 1, 0, 0, 0, 1])); L.dibuja(D, { ...luzSola(), f, obt: clamp(.5 * .0167 / Math.max(dt, .004), .1, .5) }); rotulo();
}
const luzSola = () => ({ f: focal(L.asp), espejo: 1, luz: unit([-.62, .62, .5]), cluz: [2.9, 2.8, 2.62], ambiente: [.34, .35, .36], ventana: 1.8, cupula: 1, expo: 1.2, t: A.t, grano: .007, polvo: 1 });

// ---- con cámara
async function empieza(trasera) {
  $('fallo').hidden = true; const bs = [$('bfront'), $('btras')]; bs.forEach(b => b.disabled = true); ras.maxLado = A.nivel ? 1280 : 960; try { await ras.camara($('cam'), trasera); } catch (e) { bs.forEach(b => b.disabled = false); falla(e); return; } bs.forEach(b => b.disabled = false);
  A.trasera = trasera; A.espejo = ras.trasera ? 1 : -1; A.manos = []; A.sola2 = null; ojo.reinicia(); clon.reinicia(); L.olvidaFondo?.(); fase('busca'); toca(); A.t0 = performance.now(); A.muestras = []; A.mide = 0; A.espera = 0; tanda++; nombra(null); if (!ras.listo) { pista('Preparando la vista…'); if (!A.cargando) { A.cargando = ras.carga(p => { if (A.fase !== 'portada' && A.fase !== 'sola' && !ras.listo) pista(`Preparando la vista… ${Math.round(p * 100)} %`); }).catch(e => { A.cargando = null; ras.apaga(); falla(e, true); }); await A.cargando; if (ras.listo && A.fase === 'busca') pista(''); } }
}
function falla(e, carga) { const n = e?.name, [t, m] = carga ? ['No se ha podido cargar el seguimiento', 'Comprueba la conexión y vuelve a intentarlo.'] : n === 'NotAllowedError' ? ['La cámara está bloqueada', 'Da permiso a la cámara en los ajustes de esta página y vuelve a intentarlo.'] : n === 'NotFoundError' || n === 'NoSoportada' ? ['No encuentro ninguna cámara', 'Este navegador no ofrece una cámara. Puedes ver la mano igualmente.'] : n === 'NotReadableError' ? ['La cámara está ocupada', 'Otra aplicación la está usando. Ciérrala y vuelve a intentarlo.'] : ['La cámara no arranca', 'Vuelve a intentarlo o mira la mano sin cámara.']; console.warn(e); pista(''); $('tfallo').textContent = t; $('mfallo').textContent = m; $('fallo').hidden = false; $('fotra').focus(); }
function aSola(port) { ras.apaga(); nuevo = null; A.manos = []; marcas.limpia(); marcas.limpia(); $('fallo').hidden = true; fase(port ? 'portada' : 'sola'); escenario(); if (!A.sola2 || port) { if (!port || !A.sola2) monta0(); } if (!port) { toca(); pista('Arrastra para girarla', 4); } else pista(''); }

// el modelo ha respondido: qué mano es cada una
function empareja(hands, ts, asp) {
  const D = hands.map(h => ({ h, c: [(h.l[0][0] + h.l[9][0]) / 2 * asp, (h.l[0][1] + h.l[9][1]) / 2], e: Math.hypot((h.l[9][0] - h.l[0][0]) * asp, h.l[9][1] - h.l[0][1]) + Math.hypot((h.l[5][0] - h.l[17][0]) * asp, h.l[5][1] - h.l[17][1]) })).sort((a, b) => b.h.score - a.h.score).filter((d, i, T) => !T.slice(0, i).some(q => Math.hypot(q.c[0] - d.c[0], q.c[1] - d.c[1]) < .45 * Math.max(q.e, d.e) * .6)); const libres = new Set(A.manos), pares = [];
  for (const d of D) for (const m of A.manos) pares.push([Math.hypot(d.c[0] - m.cen[0], d.c[1] - m.cen[1]) / Math.max(.05, m.esc), d, m]); pares.sort((a, b) => a[0] - b[0]); const usa = new Map(); for (const [k, d, m] of pares) if (k < 1.6 + (ts - m.t) / 250 && libres.has(m) && !usa.has(d)) { usa.set(d, m); libres.delete(m); }
  for (const d of D) { let m = usa.get(d); if (!m) { if (A.manos.length >= 2) continue; m = new Mano(A.prop || MEDIA); m.monta = 0; m.cae = 0; m.vista = 0; m.tipo = A.tipo; m.mont = mallaDe(A.tipo) ? new Montaje(mallaDe(A.tipo), A.prop) : null; A.manos.push(m); } if (ts - m.t > 300 && m.n) { m.mont?.corta(); m.viejo?.corta(); m.puno = m.pend = 0; for (const f of [...m.fx, ...m.fy, ...m.fz]) f.olvida(); m.ant = null; m.vis = null; } const t0 = performance.now(); m.mide(d.h, ts, asp); A.tAj = mix(A.tAj, performance.now() - t0, .1); m.cen = d.c; m.vista++; m.hay = true; }
  for (const m of libres) m.hay = false;
}
const MARCO = { des(m) {      // el puño se centra en el brazo que se ve, no en la muñeca calculada
  const b = m.brazo2; if (!b) return null; const C = m.J.C[0], k = focal(L.asp) / -C[2], d = ((m.O.y[0] - C[1] * k) * b[0] - (m.O.x[0] - C[0] * k) * b[1] + (m.desB || 0) * m.O.esc) / k; return por([-b[1], b[0], 0], clamp(d, -.25, .25)); }, brazo(m) {      // marco del puño: hacia dónde va el antebrazo en la imagen, y en profundidad a medias con la palma
  const R = m.vis.R, y0 = M3.col(R, 1), b = m.brazo2 || [-y0[0], -y0[1]], zb = clamp(y0[2] * .55, -.7, .7), h = Math.sqrt(1 - zb * zb); let y = [-b[0] * h, -b[1] * h, zb]; const c = dot(y, y0); if (c < .3) y = unit(mas(y, y0, (.3 - c) * 1.6)); y = unit(y); let z = M3.col(R, 2); z = unit(mas(z, y, -dot(z, y))); const x = por(cruz(y, z), m.vis.s), k = clamp((m.anchoB || .38) / .35, .78, 1.8); m.hB = Math.hypot(y[0], y[1]); m.ancho = m.ancho ? mix(m.ancho, k, .03) : k; return M3.cols(por(x, m.ancho), y, por(z, m.ancho)); } };

function calibra(dt) {
  const m = A.manos.find(q => q.hay); if (!m) { A.mide = Math.max(0, A.mide - dt * .5); if (ras.listo && performance.now() - A.t0 > 1500) pista('Enseña una mano a la cámara'); marcas.limpia(); return; }
  const a = apertura(m.O), ok = a.ok && m.act < .75; A.espera = (A.espera || 0) + dt; if (ok) { A.mide += dt; if (!A.muestras.length || A.mide - A.muestras.at(-1).tm > .17) { A.muestras.push({ ...m.O, x: [...m.O.x], y: [...m.O.y], tm: A.mide, s: m.q.s }); } pista(A.mide > .35 ? 'Quieta. Te estoy midiendo la mano' : ''); } else { A.mide = Math.max(0, A.mide - dt * .7); pista(a.ancho < .5 ? 'Pon la palma de frente' : 'Ábrela, con los dedos separados'); }
  marcas.limpia(); marcas.pon(L, A.espejo); if (A.mide > .1) marcas.medida(m, clamp(A.mide / 3));
  if (A.mide >= 3 || A.espera > 14) { const M = A.muestras.slice(-14), f = focal(L.asp); A.prop = A.mide >= 3 && M.length > 5 ? mideProporciones(M, f, m.q.s) : MEDIA; fase('monta'); pista(''); marcas.limpia(); A.mallas = {}; todas(A.prop, {}, g => { A.mallas = { [g.tipo]: g }; for (const q of A.manos) { q.prop = A.prop; q.tipo = g.tipo; q.mont = new Montaje(g, A.prop); q.monta = 0; } fase('mano'); A.tMano = A.t; }, () => A.fase === 'monta' || A.fase === 'mano'); }
}
const PISTAS = [[2.4, 'Cierra el puño y ábrelo', () => !A.cambios], [11, 'Toca un hueso para saber su nombre', () => A.manos[0]?.tipo === 'hueso'], [19, 'Gírala despacio', () => true]];

function fotograma(m, cu, dt) {      // imagen y medida del mismo instante
  const { c, W, H, ts } = cu, asp = W / H; L.sube(c, W, H); empareja(m.hands, ts, asp); const vivas = A.manos.filter(q => q.hay), t0 = performance.now(), mi = cu.mini || c, mv = ojo.mira(mi, mi.width, mi.height, vivas, dt, W / mi.width); A.tMi = mix(A.tMi, performance.now() - t0, .1); A.mov = !mv.quieto;
  for (const q of A.manos) { if (q.hay) { q.cae = Math.max(0, q.cae - dt * 5); if (A.fase === 'mano') q.monta = Math.min(1, q.monta + dt / (q.lista ? .7 : 1.7)); if (q.monta >= 1) q.lista = true; } }
  let n = 0; for (const q of A.manos) if (q.J && ts - q.t < 700) n = silueta(caps, n, q, A.fase === 'mano' ? q.monta : 0, q.hay ? 1 : clamp(1 - (ts - q.t - 160) / 300)); clon.pide(ojo.D, ojo.S, ojo.w, ojo.h, caps, n, asp, dt); L.fondo(caps, n, { clon: clon.uniformes(), aprende: true, mueve: mv.quieto ? null : mv.mueve, olvida: mv.olvida ?? 1, ritmo: ras.listo ? .5 : .3, piel: ojo.piel, fia: ojo.fia }); if (vivas[0]) med.toma(vivas[0], H); A.dtMed = dt; A.W = W; A.H = H;
}
function pinta(dt, esNuevo) {
  const L2 = []; A.manos = A.manos.filter(q => { if (!q.hay && ras.listo) { const h = A.ts - q.t; if (h > 170) q.cae += dt / .85; if (q.cae > 1.05 || (h > 260 && A.fase !== 'mano')) return false; } return true; });
  if (A.fase === 'mano') A.manos.forEach((q, i) => { if (!q.mont) { const g = mallaDe(q.tipo) || mallaDe(A.tipo) || Object.values(A.mallas).find(m => m.gl); if (!g) return; q.tipo = g.tipo; q.mont = new Montaje(g, A.prop); } if (q.vista < 2) return; const x = q.cen ? q.cen[0] / L.asp * 2 - 1 : 0; if (q.hay && q.monta >= 1 && !q.cae) { cambio(q, q.vis.th, dt, x * A.espejo, A.prop); if (esNuevo) son.mueve(q, q.vis.th, q.tipo, x * A.espejo, A.dtMed || dt); } L2.push(...dibujos(q, { des: MARCO.des(q), monta: q.monta, cae: q.cae, t: A.t, dt, fino: A.nivel > 1, n: i, nuevo: esNuevo }, q.vis, q.J, MARCO.brazo(q))); });
  if (Q.has('limpia')) L2.length = 0;      // pruebas: solo el borrado
  L.dibuja(L2, { f: focal(L.asp), espejo: A.espejo, luz: ojo.luz, cluz: ojo.cluz, ambiente: ojo.ambiente, ventana: .85, expo: 1, t: A.t, grano: ojo.ruido, polvo: 1, obt: clamp(.45 / Math.max(24, ras.est.cam || 30) / Math.max(.008, A.dtMed || .033), .08, .5), quietud: !esNuevo }); rotulo();
}
// ---- calidad: baja si no llega y sube si sobra; si al subir empeora el dibujo o el seguimiento, vuelve y ahí se queda
const cal = A.cal = { T: [], mal: 0, bien: 0, techo: movil ? 2 : 3, antes: 0, prueba: false, calla: 0 };
function nivel(n) { const m = NIVELES[A.nivel].malla; A.nivel = L.nivel = n; ajustaTam(); cal.T.length = cal.mal = cal.bien = 0; cal.calla = A.t + 1; if (NIVELES[n].malla === m) return; if (A.fase === 'mano') todas(A.prop, {}, null, () => A.fase === 'mano'); else if (A.sola2) todas(MEDIA, { peana: true }, null, () => A.fase === 'portada' || A.fase === 'sola'); }
function cuida(ms) {      // ms: lo que ha tardado en llegar el fotograma siguiente a uno dibujado. Mientras se carga, se mide la mano o se monta, no dice nada
  if (FUERZA || document.hidden || A.t < Math.max(4, cal.calla) || (A.fase === 'mano' ? !A.manos.some(q => q.monta >= 1) : !A.sola2)) { cal.T.length = 0; return; } cal.T.push(ms); if (cal.T.length < 40 && (cal.T.length < 8 || cal.T.reduce((a, b) => a + b, 0) < 2500)) return; const m = mediana(cal.T), cam = A.fase === 'mano', mod = cam ? ras.est.ms : 0; cal.T.length = 0;
  const peor = m > 27 || (cal.prueba && cam && mod > cal.antes * 1.3 + 2); cal.mal = peor ? cal.mal + 1 : 0; cal.bien = !peor && m < 20 ? cal.bien + 1 : 0; if (cal.mal > 1 && A.nivel > 0) { if (cal.prueba) cal.techo = A.nivel - 1; cal.prueba = false; nivel(A.nivel - 1); } else if (cal.bien > 2) { cal.prueba = false; if (A.nivel < cal.techo) { cal.antes = mod; nivel(A.nivel + 1); cal.prueba = true; } }
}
function ajustaTam() { const tope = [1.15, 1.5, 2, 2][A.nivel], d = Q.has('dpr') ? +Q.get('dpr') : Math.min(devicePixelRatio || 1, tope), k = Math.min(1, 2560 / (Math.max(innerWidth, innerHeight) * d)), c = $('lienzo'), w = Math.round(innerWidth * d * k), h = Math.round(innerHeight * d * k); if (c.width !== w || c.height !== h) { c.width = w; c.height = h; } }
let nF = 0, tF = 0, ultN = 0, dtP = 0, dibujo = false;
function bucle(t) {
  if (!Q.has('prueba')) requestAnimationFrame(bucle); const dt = clamp((t - ultT) / 1000, .001, .1), ms = t - ultT; ultT = t; A.t += dt; if (t - tF > 1000) { A.fps = Math.round(nF * 1000 / (t - tF)); nF = 0; tF = t; }
  if (A.fase === 'portada' || A.fase === 'sola') { nF++; pintaSola(dt); cuida(ms); return; } if (!L.asp) return; const cu = nuevo; nuevo = null;
  if (cu) { const d = clamp((cu.cu.ts - ultN) / 1000, .004, .2); ultN = cu.cu.ts; A.ts = cu.cu.ts; fotograma(cu.m, cu.cu, d); if (A.fase === 'busca') calibra(d); } if (dibujo) cuida(ms);
  // entre medida y medida la mano no cambia: la gráfica se le deja al seguimiento, salvo que haya piezas en el aire
  dtP += dt; dibujo = !!cu || (A.fase === 'mano' && (dtP > .045 || A.manos.some(q => q.monta < 1 || q.cae > 0 || q.cam !== undefined))); if (dibujo) { nF++; pinta(dtP, !!cu); dtP = 0; } if (cu) ras.pintado(cu.cu.ts);
  if (A.fase === 'mano' && PISTAS.length && A.manos.length && A.t - A.tMano > PISTAS[0][0]) { const [, t, si] = PISTAS.shift(); if (si()) pista(t, 4.2); }
  if (DEBUG) { marcas.limpia(); marcas.pon(L, A.espejo); if (A.fase !== 'busca' || A.mide <= .1) for (const q of A.manos) if (q.hay) marcas.esqueleto(q, L); else; if (nF % 6 === 0) $('debug').textContent = med.texto({ fps: A.fps, ras, W: A.W, H: A.H, tAj: A.tAj, tMi: A.tMi, nivel: A.nivel, m: A.manos[0], mov: A.mov, ruido: ojo.ruido, copia: clon.bien }); }
}
async function arranca() {
  try { L = A.L = new Lienzo($('lienzo'), A.nivel); await L.listo(); } catch (e) { console.error(e); $('tfallo').textContent = 'Aquí no se puede dibujar'; $('mfallo').textContent = 'Ajena necesita WebGL 2. Prueba con otro navegador o actualízalo.'; $('fallo').hidden = false; document.querySelectorAll('button').forEach(b => b.disabled = true); return; }
  marcas = A.marcas = new Marcas($('marcas')); $('debug').hidden = !DEBUG; ajustaTam(); escenario(); monta0(); ras.al = (m, cu) => { nuevo = { m, cu }; }; ras.alFin = () => falla({ name: 'NotReadableError' });
  addEventListener('resize', () => { ajustaTam(); if (A.fase === 'portada' || A.fase === 'sola') escenario(); }); addEventListener('pointermove', toca); addEventListener('pointerdown', toca);
  $('bfront').onclick = () => { son.arranca(); empieza(false); }; $('btras').onclick = () => { son.arranca(); empieza(true); }; $('bsin').onclick = $('fsin').onclick = () => { son.arranca(); aSola(false); }; $('bson').onclick = e => { son.arranca(); son.calla(!son.mudo); e.target.textContent = son.mudo ? 'Activar sonido' : 'Quitar sonido'; }; $('fotra').onclick = () => empieza(A.trasera); $('bgira').onclick = () => empieza(!A.trasera); $('bsale').onclick = () => aSola(true); $('bmide').onclick = () => { tanda++; A.prop = null; A.manos = []; nombra(null); A.muestras = []; A.mide = 0; A.espera = 0; fase('busca'); };
  const D = new Map(); let sep = 0; const c = $('lienzo'); let baja = null; c.onpointerdown = e => { baja = [e.clientX, e.clientY, performance.now()]; D.set(e.pointerId, [e.clientX, e.clientY]); c.setPointerCapture(e.pointerId); sep = 0; }; c.onpointermove = e => { const p = D.get(e.pointerId); if (!p) return; const n = [e.clientX, e.clientY]; if (D.size === 1) sola.arrastra(n[0] - p[0], n[1] - p[1]); D.set(e.pointerId, n); if (D.size === 2) { const [a, b] = [...D.values()], s = Math.hypot(a[0] - b[0], a[1] - b[1]); if (sep) sola.acerca(s / sep); sep = s; } }; c.onpointerup = c.onpointercancel = e => { if (baja && e.type === 'pointerup' && D.size === 1 && Math.hypot(e.clientX - baja[0], e.clientY - baja[1]) < 9 && performance.now() - baja[2] < 450) { let b = null; for (const q of A.fase === 'mano' ? A.manos : A.fase === 'sola' && A.sola2 ? [A.sola2] : []) { const h = hueso(q, [e.clientX, e.clientY], 30); if (h && (!b || h.r < b.r)) b = h; } nombra(b); } D.delete(e.pointerId); if (!D.size) sola.toca = 0; }; c.addEventListener('wheel', e => { e.preventDefault(); sola.acerca(Math.exp(-e.deltaY * .0012)); }, { passive: false });
  if (Q.has('prueba')) A.paso = async (c, hands, ts) => { if (A.fase === 'portada') { A.espejo = -1; A.manos = []; A.sola2 = null; ojo.reinicia(); fase('busca'); A.t0 = 0; A.muestras = []; A.mide = 0; ras.listo = true; ultT = ts - 33; if (Q.has('sinmedir')) A.espera = 99; } const k = Math.min(1, 640 / Math.max(c.width, c.height)), mini = A.mini ||= document.createElement('canvas'); mini.width = Math.round(c.width * k); mini.height = Math.round(c.height * k); mini.getContext('2d', { willReadFrequently: true }).drawImage(c, 0, 0, mini.width, mini.height); nuevo = { m: { hands }, cu: { c, mini, W: c.width, H: c.height, ts } }; bucle(ts); if (A.fase === 'monta') while (A.fase === 'monta') await new Promise(r => setTimeout(r, 20)); };      // banco de pruebas: fotograma a fotograma
  document.body.dataset.listo = 1; requestAnimationFrame(t => { ultT = tF = t; bucle(t); });
}
arranca();
