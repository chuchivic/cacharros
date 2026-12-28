import * as T from 'three';
import { COSAS, DT, G, brio, lanza, pasito, rumbo } from './vuelo.js?v=2';
import { Sabana } from './sabana.js?v=1';
import { Sonido } from './sonido.js?v=1';
import { ESQUINAS, VECINOS, azotea, cielo, cosa, material, pueblo, tejido } from './pueblo.js?v=1';

const $ = s => document.querySelector(s), acota = (x, a, b) => Math.max(a, Math.min(b, x)), mezcla = (a, b, t) => a + (b - a) * t;
const CARGA = { naranja: 4, balon: 2, sandia: 1, cacerola: 2 }, TIPOS = Object.keys(CARGA), quieto = matchMedia('(prefers-reduced-motion:reduce)');
const semilla = a => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const guarda = JSON.parse((() => { try { return localStorage.getItem('catapulta'); } catch { return null; } })() || '{"siesta":1,"mejor":0,"tiros":0}');
const apunta = () => { try { localStorage.setItem('catapulta', JSON.stringify(guarda)); } catch { /* sin permiso para guardar: se juega igual */ } };

// ---------- escena ----------
const lienzo = $('#lienzo'), pinta = new T.WebGLRenderer({ canvas: lienzo, antialias: true, powerPreference: 'high-performance' });
pinta.shadowMap.enabled = true; pinta.shadowMap.type = T.PCFShadowMap;
const escena = new T.Scene(), cam = new T.PerspectiveCamera(60, 1, .1, 320); escena.fog = new T.Fog('#b9dcf6', 26, 150);
escena.add(cielo(), new T.HemisphereLight('#b5d0ff', '#d9d3d6', 1.75));
const sol = new T.DirectionalLight('#fff1d2', 2.9); sol.position.set(16, 33, 15); sol.target.position.set(0, 0, -15); sol.castShadow = true;
Object.assign(sol.shadow.camera, { left: -17, right: 17, top: 23, bottom: -20, near: 1, far: 80 }); sol.shadow.mapSize.set(2048, 2048); sol.shadow.normalBias = .035; sol.shadow.bias = -.0004; escena.add(sol, sol.target);
escena.add(azotea());

const tela = new Sabana({ esquinas: ESQUINAS }), gTela = new T.BufferGeometry(), aTela = new T.BufferAttribute(tela.x, 3);
{ const ix = []; for (let j = 0; j < tela.rows - 1; j++) for (let i = 0; i < tela.cols - 1; i++) { const a = j * tela.cols + i, b = a + tela.cols; ix.push(a, b, a + 1, a + 1, b, b + 1); } aTela.setUsage(T.DynamicDrawUsage); gTela.setAttribute('position', aTela); gTela.setAttribute('uv', new T.BufferAttribute(tela.uv, 2)); gTela.setIndex(ix); }
const dibujo = tejido(), mTela = new T.Mesh(gTela, new T.MeshLambertMaterial({ map: dibujo, side: T.DoubleSide, emissive: '#ffe9b8', emissiveMap: dibujo, emissiveIntensity: .16 })); mTela.castShadow = mTela.receiveShadow = true; mTela.frustumCulled = false; escena.add(mTela);
const gomas = ESQUINAS.map(E => { const g = new T.CylinderGeometry(.014, .014, 1, 6).translate(0, .5, 0), m = new T.Mesh(g, new T.MeshLambertMaterial({ color: '#d8246d' })); m.position.set(Math.sign(E[0]) * .92, E[1] + (E[2] < 0 ? .02 : -.03), E[2] * 1.1); m.frustumCulled = false; escena.add(m); return m; });
const mallas = Object.fromEntries(TIPOS.map(t => { const m = cosa(t); m.scale.setScalar(COSAS[t].r); return [t, m]; }));

const puntos = (n, color, op) => { const m = new T.InstancedMesh(new T.SphereGeometry(1, 8, 6), new T.MeshBasicMaterial({ color, transparent: op < 1, opacity: op, fog: false, depthWrite: op == 1 }), n); m.count = 0; m.frustumCulled = false; escena.add(m); return m; };
const guia = puntos(20, '#d8246d', 1), estela = puntos(60, '#1f55b4', .42), mt = new T.Matrix4(), v3 = new T.Vector3(), w3 = new T.Vector3(), q4 = new T.Quaternion();
const trozos = new T.InstancedMesh(new T.IcosahedronGeometry(1, 0), new T.MeshLambertMaterial(), 90), T0 = Array.from({ length: 90 }, () => ({ v: 0, p: [0, -99, 0], s: [0, 0, 0], r: 0 })); let tz = 0; trozos.frustumCulled = false; escena.add(trozos);
for (let i = 0; i < 90; i++) { trozos.setMatrixAt(i, mt.makeScale(0, 0, 0)); trozos.setColorAt(i, new T.Color('#fff')); }
function salpica(p, n, colores, f, r) { for (let i = 0; i < n; i++) { const o = T0[tz], a = Math.random() * 6.28, h = Math.random(); o.p = [...p]; o.s = [Math.cos(a) * f * h, (.4 + Math.random()) * f, Math.sin(a) * f * h + 1]; o.v = .7 + Math.random() * .6; o.r = r * (.5 + Math.random()); trozos.setColorAt(tz, new T.Color(colores[i % colores.length])); tz = (tz + 1) % 90; } trozos.instanceColor.needsUpdate = true; }

// ---------- estado ----------
const son = new Sonido(); let P, quedan, tipo, tiro, vuelan, vuelta, despiertos, acabada, tFin, sigue, tSigue, ahora = 0;
const REPOSO = [0, 1.1, 0], LARGO = .98;
const calle = $('#calle'); for (let i = 0; i < VECINOS; i++) calle.append(document.createElement('i'));

let tPista = 0; function di(t, s = 2.2) { const e = $('#pista'); e.textContent = t; e.classList.remove('fuera'); tPista = s; }
function carga(t) { tipo = t; tiro = { t: 0, a: 0, tv: 0, av: 0, cae: .55, vy: 0, estado: 'listo', p: [...REPOSO] }; for (const k of TIPOS) escena.remove(mallas[k]); if (t) { escena.add(mallas[t]); mallas[t].rotation.set(.3, .4, 0); } botones(); }
function botones() { for (const b of document.querySelectorAll('#cosas button')) { const k = b.dataset.c, n = quedan[k]; b.disabled = !n; b.setAttribute('aria-pressed', k == tipo); b.setAttribute('aria-label', `${COSAS[k].nombre}: ${n == 1 ? 'queda 1' : 'quedan ' + n}`); b.lastElementChild.textContent = n; } }
function empieza() {
  P?.fuera(); for (const B of vuelan || []) escena.remove(B.malla); for (const B of vuelta || []) escena.remove(B.malla);
  const aire = acota(guarda.siesta - 2, 0, 6); P = pueblo(escena, semilla(guarda.siesta * 7919 + 11), aire); quedan = { ...CARGA }; vuelan = []; vuelta = []; despiertos = 0; acabada = false; tFin = 0; sigue = null; tSigue = 0; son.nota = 0; estela.count = 0;
  for (const i of calle.children) i.className = ''; calle.setAttribute('aria-label', 'Doce vecinos durmiendo'); $('#fin').hidden = true; document.body.classList.remove('fin'); $('#queja').className = '';
  carga('naranja'); if (guarda.tiros < 1) di('Las cuatro de la tarde y doce vecinos durmiendo. Tira de la sábana y suelta.', 1e9); else di(aire ? 'Se han vuelto a dormir y se ha levantado aire' : guarda.siesta > 1 ? 'Se han vuelto a dormir' : 'Doce vecinos durmiendo');
}

// ---------- despertar ----------
const QUEJAS = ['¡Que son las cuatro!', '¿Quién anda ahí?', '¡Se lo digo a tu madre!', '¡Con lo a gusto que estaba!', '¡Ya bajo yo, ya!', '¡Sinvergüenza!', '¿Pero qué hora es?', '¡Que mañana madrugo!', '¡Llevo aquí cinco minutos!', '¡Te he visto!', '¡Esa sábana es mía!', '¡Así no hay quien duerma!'];
const DE = { plato: ['¡Mi parabólica!', '¡Que estaba viendo el Tour!'], bote: ['¡El butano no!'], sandia: ['¡Eso lo limpias tú!', '¡Encima, sandía!'], cacerola: ['¡Deja ya la cacerola!'], campana: ['¿Ya es misa?', '¡A misa no, por favor!'], centro: ['¡Toma, que se te ha caído!', '¡Ahí va, toda tuya!'] };
let iq = Math.floor(Math.random() * 12), habla = null;
function despierta(i, B, porque, cu = 0) {
  const K = P.casas[i]; if (!K || K.quiere) return false;
  K.quiere = 1; K.cu = cu; K.t = 0; despiertos++; if (B) B.despierta = (B.despierta || 0) + 1;
  calle.children[despiertos - 1].className = 'ya'; calle.setAttribute('aria-label', `${despiertos} de 12 despiertos`); son.persiana(.12 + cu); son.queja(.5 + cu);
  const L = DE[porque]; habla = { K, t: -.3 - cu, texto: L && (porque == 'centro' || Math.random() < .6) ? L[Math.floor(Math.random() * L.length)] : QUEJAS[iq++ % QUEJAS.length] };
  return true;
}
function ruido(p, r, B, porque) { P.casas.filter(K => !K.quiere).map(K => [Math.min(Math.hypot(K.x - p[0], K.y - p[1], K.z - p[2]), Math.hypot(K.centro[0] - p[0], K.centro[1] - p[1], K.centro[2] - p[2])), K.casa]).filter(q => q[0] < r).sort((a, b) => a[0] - b[0]).forEach((q, i) => despierta(q[1], B, porque, i * .16)); }
function pasa(B, E) {
  const cz = B.cosa == 'cacerola', lejos = .5 + .5 / (1 + Math.abs(E.p[2]) / 30), f = (E.fuerza || 0) * lejos;
  if (E.que == 'fin') return;
  if (E.que == 'plato') {
    son.diana(E.centro); E.plato.baila = Math.min(1, .35 + E.fuerza * .05); E.plato.fase = 0; navigator.vibrate?.(E.centro ? [20, 40, 30] : 18); salpica(E.p, 7, ['#ffd22e', '#ffffff', '#e02f2a'], 3, .07);
    const nuevo = despierta(E.casa, B, E.centro ? 'centro' : 'plato');
    if (E.centro && nuevo && B.cosa != 'sandia' && !B.devuelta) { B.devuelta = true; vuelta.push({ cosa: B.cosa, K: P.casas[E.casa], t: -1.15 }); di('En todo el centro: te lo devuelven'); }
  } else if (E.que == 'campana') { son.campana(); P.M.campana.baila = 1; P.M.campana.fase = 0; if (!B.misa) { B.misa = true; const C = P.M.campana; P.casas.filter(K => !K.quiere).sort((a, b) => Math.hypot(a.x - C.x, a.y - C.y, a.z - C.z) - Math.hypot(b.x - C.x, b.y - C.y, b.z - C.z)).slice(0, 3).forEach((K, i) => despierta(K.casa, B, 'campana', .3 + i * .2)); di('¡A misa!'); } }
  else if (E.que == 'bote') { son.bote(); ruido(E.p, 2.1, B, 'bote'); }
  else if (E.que == 'persiana') { son.seco(f); son.persiana(0); despierta(E.casa, B); }
  else if (B.cosa == 'balon') son.pelota(f); else if (!cz) son.seco(f);
  if (cz && E.que != 'plato') son.cazo(f);
  if (cz && E.fuerza > 2 && (B.ruidos = (B.ruidos || 0) + 1) < 4) ruido(E.p, COSAS.cacerola.ruido, B, 'cacerola');
  if (B.cosa == 'sandia') { son.plof(); salpica(E.p, 34, ['#e8323c', '#f2545b', '#2e7d32', '#e8323c', '#1b1512'], 4.6, .13); mancha(E); ruido(E.p, COSAS.sandia.revienta, B, 'sandia'); B.vivo = false; }
  else if (E.que == 'pared' && E.fuerza > 5) salpica(E.p, 5, ['#ffffff', '#e9eef4'], 1.8, .05);
}
const manchas = []; const gM = new T.CircleGeometry(1, 18), mM = new T.MeshLambertMaterial({ color: '#e8323c', polygonOffset: true, polygonOffsetFactor: -2 });
function mancha(E) { if (!E.n) return; for (let i = 0; i < 9; i++) { const m = new T.Mesh(gM, mM), a = i * 2.4, r = i ? .25 + Math.random() * .75 : 0; m.quaternion.setFromUnitVectors(v3.set(0, 0, 1), w3.set(...E.n)); m.position.set(...E.p).addScaledVector(w3, .012 + i * .001).add(v3.set(Math.cos(a) * r, Math.sin(a) * r, 0).applyQuaternion(m.quaternion)); m.scale.setScalar(i ? .06 + Math.random() * .17 : .5); m.receiveShadow = true; P.g.add(m); manchas.push(m); } }
const LETRA = ['', 'Uno', 'Dos', 'Tres', 'Cuatro', 'Cinco', 'Seis', 'Siete', 'Ocho', 'Nueve', 'Diez', 'Once', 'Doce'];
function cierra(B) {
  escena.remove(B.malla); if (acabada) return; const n = B.despierta || 0;
  if (n > 1) di(`${LETRA[n]} de un tiro`); else if (!n && B.cerca < .75 && !P.casas[B.casi].quiere) di('Por un palmo'); else if (!n && B.cerca < 1.7 && !P.casas[B.casi].quiere) di('Por poco');
}

// ---------- la mano ----------
let dedo = null; const teclas = new Set();
const puede = () => tipo && despiertos < VECINOS && tiro.estado == 'listo' && !acabada;
lienzo.addEventListener('pointerdown', e => { son.abre(); if (dedo || !puede()) return; lienzo.setPointerCapture(e.pointerId); const h = innerHeight; dedo = { va: [], id: e.pointerId, x: e.clientX, y: e.clientY, largo: acota(h - e.clientY - 14, Math.min(150, h * .42), Math.min(290, h * .42)) }; });
lienzo.addEventListener('pointermove', e => { if (!dedo || e.pointerId != dedo.id) return; const dy = e.clientY - dedo.y, dx = e.clientX - dedo.x; tiro.tv = acota(dy / dedo.largo, 0, 1); tiro.av = acota(-dx / dedo.largo * .46, -.62, .62); dedo.va.push([e.timeStamp, tiro.tv, tiro.av]); if (dedo.va.length > 30) dedo.va.shift(); });
// Al levantar el dedo se mueve unos píxeles sin querer: vale donde estaba un momento antes, si era casi el mismo sitio
const suelta = e => { if (!dedo || e.pointerId != dedo.id) return; const q = dedo.va.findLast(m => m[0] < e.timeStamp - 70); if (q && Math.hypot(q[1] - tiro.tv, (q[2] - tiro.av) * 2) < .06) { tiro.tv = q[1]; tiro.av = q[2]; } dedo = null; son.abre(); if (e.type == 'pointerup' && tiro.tv > .05) dispara(); else tiro.tv = tiro.av = 0; };
lienzo.addEventListener('pointerup', suelta); lienzo.addEventListener('pointercancel', suelta); lienzo.addEventListener('contextmenu', e => e.preventDefault());
addEventListener('keydown', e => { son.abre(); if (e.target.closest?.('button,a')) return; if (e.key.startsWith('Arrow')) { teclas.add(e.key); e.preventDefault(); } else if ((e.key == ' ' || e.key == 'Enter') && puede() && tiro.tv > .02) { e.preventDefault(); dispara(); } else if (+e.key >= 1 && +e.key <= 4) elige(TIPOS[e.key - 1]); });
addEventListener('keyup', e => teclas.delete(e.key)); addEventListener('blur', () => teclas.clear());
function elige(k) { if (k != tipo && quedan[k] && !dedo && tiro.estado != 'sale') carga(k); }
$('#cosas').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { son.abre(); elige(b.dataset.c); } });
$('#sonido').onclick = e => { const v = e.currentTarget.getAttribute('aria-pressed') != 'true'; e.currentTarget.setAttribute('aria-pressed', v); son.abre(); son.calla(!v); };
$('#nueva').onclick = () => { son.abre(); guarda.siesta++; apunta(); empieza(); lienzo.focus({ preventScroll: true }); }; $('#misma').onclick = () => { son.abre(); empieza(); lienzo.focus({ preventScroll: true }); };

// El tiro sale siempre del mismo punto y con la velocidad exacta del tirón: lo que enseña la guía es lo que pasa.
const salida = a => { const f = rumbo(a); return REPOSO.map((q, d) => q + f[d] * .34); };
const arropa = (r, t) => { const m = mezcla(.2, .52, t), l = [r[0] * m, 1 - m + r[1] * m, r[2] * m], n = Math.hypot(...l); return l.map(q => q / n); }; // la tela va más por debajo que por detrás: si no, taparía lo que lleva
function dispara() {
  tiro.t = tiro.tv; tiro.a = tiro.av; const f = rumbo(tiro.a), s = salida(tiro.a); tiro.p = REPOSO.map((q, d) => q - f[d] * LARGO * tiro.t); tiro.estado = 'sale'; tiro.f = f; tiro.v = f.map(q => q * brio(tiro.t, tipo)); tiro.lejos = Math.hypot(...s.map((q, d) => q - tiro.p[d])); tiro.desde = [...tiro.p]; tiro.s = 0;
  tiro.ac = brio(tiro.t, tipo) ** 2 / (2 * tiro.lejos); quedan[tipo]--; guarda.tiros++; apunta(); botones(); son.suelta(tiro.t); navigator.vibrate?.(12); if (tPista > 1e6) { tPista = 0; $('#pista').classList.add('fuera'); }
}
function vuela() {
  const B = lanza(tipo, salida(tiro.a), tiro.v); B.malla = mallas[tipo].clone(); escena.remove(mallas[tipo]); escena.add(B.malla); B.rastro = [[...B.p]]; vuelan.push(B); sigue = B; tSigue = 0; tiro.estado = 'vacia'; tiro.espera = .62;
}
function fin() {
  acabada = true; habla = null; $('#queja').className = ''; const todos = despiertos == VECINOS, sobran = TIPOS.reduce((a, k) => a + quedan[k], 0), antes = guarda.mejor, marca = despiertos * 10 + sobran; guarda.mejor = Math.max(antes, marca); apunta(); son.fin(todos); $('#pista').classList.add('fuera'); tPista = 0;
  $('#cuantos').textContent = todos ? 'Ya no duerme nadie' : despiertos ? `${despiertos}\u00a0de\u00a012 despiertos` : 'Duermen los doce';
  const m = Math.floor(antes / 10), falta = VECINOS - despiertos;
  $('#detalle').textContent = todos ? (sobran ? `Y te ${sobran == 1 ? 'ha sobrado un tiro' : `han sobrado ${sobran} tiros`}.${marca > antes ? ' Tu mejor siesta.' : ''}` : 'Con el último tiro.') : marca > antes && m ? `Tu mejor siesta. ${falta == 1 ? 'Uno sigue' : `${LETRA[falta]} siguen`} roncando.` : m > despiertos ? `Tu mejor siesta: ${m}.` : falta == 1 ? 'Uno sigue roncando.' : `${LETRA[falta]} siguen roncando.`;
  $('#fin').hidden = false; document.body.classList.add('fin');
}

// ---------- el paso del tiempo ----------
let resto = 0, antesT = 0;
function avanza(dt) {
  ahora += dt; if (tPista > 0 && (tPista -= dt) <= 0) $('#pista').classList.add('fuera');
  $('#pista').classList.toggle('tensa', !!dedo && tiro.tv > .05);
  if (puede()) { const k = dt * .55; if (teclas.has('ArrowDown')) tiro.tv = Math.min(1, tiro.tv + k); if (teclas.has('ArrowUp')) tiro.tv = Math.max(0, tiro.tv - k); if (teclas.has('ArrowLeft')) tiro.av = Math.max(-.62, tiro.av - k * .5); if (teclas.has('ArrowRight')) tiro.av = Math.min(.62, tiro.av + k * .5); }
  // la sábana
  let bola = null, f = [0, 1, 0], cogida = false;
  if (tipo && tiro.estado == 'listo') {
    let meta = tiro.tv; if (!dedo && guarda.tiros < 1 && !quieto.matches && !tiro.tv) { const c = ahora % 3.4; if (c > 1.6 && c < 2.5) meta = Math.sin((c - 1.6) / .9 * Math.PI) * .3; } // aún no se ha tirado nunca: cede sola un poco
    const k = 1 - Math.exp(-dt * 24); tiro.t += (meta - tiro.t) * k; tiro.a += (tiro.av - tiro.a) * k;
    if (tiro.cae > 0) { tiro.vy += 14 * dt; tiro.cae -= tiro.vy * dt; if (tiro.cae <= 0) { tiro.cae = 0; tiro.bote = tiro.vy; tiro.fase = 0; } }
    tiro.fase = (tiro.fase || 0) + dt; const bota = tiro.cae > 0 ? tiro.cae : -(tiro.bote || 0) * .035 * Math.exp(-tiro.fase * 5) * Math.sin(tiro.fase * 17);
    const r = rumbo(tiro.a); f = arropa(r, tiro.t);
    const p0 = tiro.p; tiro.p = REPOSO.map((q, d) => q - r[d] * LARGO * tiro.t + (d == 1 ? bota : 0)); cogida = tiro.cae <= 0; son.tensa(tiro.t, dedo || teclas.size ? Math.hypot(...tiro.p.map((q, d) => q - p0[d])) / dt : 0); bola = { p: tiro.p, r: COSAS[tipo].r };
  } else if (tiro.estado == 'sale') {
    tiro.s += dt; const d = Math.min(tiro.lejos, tiro.ac * tiro.s ** 2 / 2), k = d / tiro.lejos, b = salida(tiro.a); f = arropa(tiro.f, tiro.t); tiro.p = tiro.desde.map((q, i) => mezcla(q, b[i], k)); cogida = true; bola = { p: tiro.p, r: COSAS[tipo].r }; if (k >= 1) vuela();
  } else if (tiro.estado == 'vacia' && (tiro.espera -= dt) <= 0) { const k = quedan[tipo] ? tipo : TIPOS.find(q => quedan[q]); if (k && !acabada) carga(k); else { tiro.estado = 'nada'; } }
  else if (tiro.estado == 'nada' && !acabada) { const k = TIPOS.find(q => quedan[q]); if (k) carga(k); }
  tela.avanza(dt, bola, f, cogida, .5 + .5 * Math.sin(ahora * .9));
  if (bola) { const m = mallas[tipo]; m.position.set(...tiro.p); }
  // lo que vuela
  for (const B of vuelan) {
    for (let k = Math.round(dt / DT); k > 0 && B.vivo; k--) for (const E of pasito(B, P.M)) pasa(B, E);
    B.malla.position.set(...B.p); if (B.quieto == 0) { B.malla.rotation.x += B.gira[0] * dt; B.malla.rotation.y += B.gira[1] * dt; }
    if (!B.golpes && B.rastro.length < 58 && B.t > B.rastro.length * .055) { B.rastro.push([...B.p]); ponPuntos(estela, B.rastro, .0052); }
    if (!B.vivo) cierra(B);
  }
  son.vuela(vuelan.reduce((a, B) => B.golpes ? a : Math.max(a, Math.hypot(...B.v)), 0)); vuelan = vuelan.filter(B => B.vivo);
  for (const V of vuelta) { // te lo devuelven por la ventana
    V.t += dt; if (V.t < 0) continue; if (!V.malla) { V.malla = mallas[V.cosa].clone(); escena.add(V.malla); }
    const k = Math.min(1, V.t / 1.25), a = [V.K.x, V.K.y, V.K.z + .4]; V.malla.position.set(mezcla(a[0], 0, k), mezcla(a[1], 1.6, k) + Math.sin(k * Math.PI) * 4.5, mezcla(a[2], -.2, k)); V.malla.rotation.x -= dt * 7;
    if (k >= 1) { V.listo = true; escena.remove(V.malla); quedan[V.cosa]++; botones(); son.pelota(6); const c = $('#cosas'); c.classList.remove('suma'); void c.offsetWidth; c.classList.add('suma'); }
  }
  vuelta = vuelta.filter(V => !V.listo);
  // el vecindario
  for (const K of P.casas) if (K.quiere && K.abre < 1.0001) {
    if ((K.cu -= dt) > 0) continue; K.t += dt; const k = K.abre = acota((K.t - .12) / .34, 0, 1); K.per.scale.y = mezcla(K.h, .1, 1 - (1 - k) ** 2); const s = acota((K.t - .42) / .22, 0, 1); K.gente.visible = s > 0; K.gente.scale.set(1, Math.max(.01, s < 1 ? s * 1.12 : 1), 1); K.gente.brazo.rotation.z = K.t < 4 ? Math.sin(K.t * 19) * .4 : 0; K.gente.brazo.position.y = K.t < 4 ? .52 : .3; K.gente.rotation.y = Math.sin(K.t * 1.3 + K.casa) * .16; }
  for (const D of P.M.platos) if (D.va) { D.c[0] = D.malla.position.x = D.palo.position.x = D.x0 + Math.sin(ahora * D.vel + D.arr) * D.va; }
  for (const D of P.M.platos) if (D.baila > .004) { D.fase += dt; D.baila *= Math.exp(-dt * 1.9); D.malla.quaternion.copy(D.q0).multiply(q4.setFromAxisAngle(v3.set(.6, .8, 0), Math.sin(D.fase * 15) * D.baila * .8)); }
  const C = P.M.campana; if (C.baila > .004) { C.fase += dt; C.baila *= Math.exp(-dt * .6); C.malla.rotation.x = Math.sin(C.fase * 4.6) * C.baila * .8; }
  for (const D of P.M.botes) if (D.caido && D.cae < 1) { D.cae = Math.min(1, D.cae + dt * 2.6); D.malla.rotation.set(Math.sign(D.hacia[1] || -1) * 1.54 * D.cae ** 2, 0, 0); D.malla.position.y = D.c[1] + .24 * D.cae ** 2; }
  for (let i = 0; i < 90; i++) { const o = T0[i]; if (o.v <= 0) continue; o.v -= dt; o.s[1] -= G * dt; for (let d = 0; d < 3; d++) o.p[d] += o.s[d] * dt; const r = o.v > 0 ? o.r * Math.min(1, o.v * 3) : 0; trozos.setMatrixAt(i, mt.makeRotationY(i + o.v * 6).scale(v3.set(r, r * .7, r)).setPosition(...o.p)); trozos.instanceMatrix.needsUpdate = true; }
  if (!acabada && !vuelta.length && tiro.estado != 'sale' && (despiertos == VECINOS || !vuelan.length && !TIPOS.some(k => quedan[k]))) { if ((tFin += dt) > (despiertos == VECINOS ? 2.4 : 1.3)) fin(); } else tFin = 0;
}
function ponPuntos(M, L, r) { L.forEach((p, i) => { const s = Math.max(.02, v3.set(...p).distanceTo(cam.position) * r); M.setMatrixAt(i, mt.makeScale(s, s, s).setPosition(...p)); }); M.count = L.length; M.instanceMatrix.needsUpdate = true; }

// ---------- cámara y dibujo ----------
let W = 0, H = 0, baseF = 60, baja = 0, zoom = 0, escala = Math.min(2, devicePixelRatio || 1); const mira = new T.Vector3(0, 1.6, -12), metaM = new T.Vector3();
function mide() { W = innerWidth; H = innerHeight; cam.aspect = W / H; baseF = W < H ? 62 : 50; pinta.setPixelRatio(escala); pinta.setSize(W, H, false); }
addEventListener('resize', mide); mide();
function dibuja(dt) {
  const s = sigue && (sigue.vivo || tSigue < .95) && !(tiro.estado == 'listo' && tiro.tv > .04); if (sigue && !sigue.vivo) tSigue += dt; if (acabada || !s) sigue = sigue?.vivo && !acabada && s ? sigue : (s ? sigue : null);
  const z = s && !quieto.matches ? acota((sigue.t - .1) / .7, 0, 1) : 0; zoom += (z - zoom) * (1 - Math.exp(-dt * (z ? 2.6 : 5.5)));
  baja += (tiro.t * (tiro.estado == 'listo' ? 1 : 0) - baja) * (1 - Math.exp(-dt * 9)); const alto = W < H ? 1.45 : 1.2;
  metaM.set(0, alto - baja * 1.1, -12); if (s && !quieto.matches) { const p = sigue.p; metaM.lerp(v3.set(p[0], Math.max(-2, p[1]), Math.min(-9, p[2])), .82 * zoom); } mira.lerp(metaM, 1 - Math.exp(-dt * (s ? 5 : 8)));
  cam.fov = baseF * (1 - .42 * zoom); cam.position.set(0, 2.5, 4.3 - zoom * 1.2); cam.lookAt(mira); cam.updateProjectionMatrix();
  // guía: las dos primeras siestas enseña dónde cae; luego se queda a tres cuartos
  if (tiro.estado == 'listo' && tiro.t > .05 && (dedo || tiro.tv > .05)) { const v = rumbo(tiro.a).map(q => q * brio(tiro.t, tipo)), o = salida(tiro.a), L = [], paso = v[1] * 2 / G * (guarda.siesta < 3 ? 1 : .74) / 20; for (let i = 1; i < 21; i++) { const t = i * paso; L.push([o[0] + v[0] * t, o[1] + v[1] * t - G * t * t / 2, o[2] + v[2] * t]); } ponPuntos(guia, L, .0068); } else guia.count = 0;
  aTela.needsUpdate = true; gTela.computeVertexNormals();
  gomas.forEach((m, i) => { const k = tela.esq[i] * 3; v3.set(tela.x[k], tela.x[k + 1], tela.x[k + 2]).sub(m.position); const l = v3.length(); m.scale.set(1, l, 1); m.quaternion.setFromUnitVectors(w3.set(0, 1, 0), v3.divideScalar(l || 1)); });
  const e = $('#queja'); if (habla) { habla.t += dt; if (habla.t > 0 && habla.t < 2.1) { v3.set(habla.K.x, habla.K.y + .75, habla.K.z).project(cam); if (e.textContent != habla.texto) e.textContent = habla.texto; const w = e.offsetWidth, x = (v3.x * .5 + .5) * W, X = acota(x - w / 2, 8, W - w - 8), y = Math.max(96, (.5 - v3.y * .5) * H - e.offsetHeight - 8); e.style.transform = `translate(${X}px,${y}px)`; e.style.setProperty('--cola', acota(x - X - w / 2, -w / 2 + 18, w / 2 - 18) + 'px'); e.className = 've'; } else if (habla.t >= 2.1) { e.className = ''; habla = null; } }
  pinta.render(escena, cam);
}
let lentos = 0, vistos = 0;
function bucle(t) {
  requestAnimationFrame(bucle); const real = (t - antesT) / 1000; antesT = t; const dt = Math.min(.05, real || 0); resto = Math.min(resto + dt, .1);
  while (resto >= 1 / 60 - 1e-4) { avanza(1 / 60); resto -= 1 / 60; } dibuja(dt);
  if (real < .2 && ++vistos > 60) { lentos += real > .026 ? 1 : -1; lentos = Math.max(0, lentos); if (lentos > 45 && escala > 1) { escala = Math.max(1, escala - .35); lentos = 0; mide(); } } // si no llega, menos puntos por pantalla
}
empieza();
window.Catapulta = { get e() { return { P, quedan, tipo, tiro, vuelan, vuelta, despiertos, acabada, guarda, escala }; }, avanza, dibuja, pinta, cam, tira(t, a) { tiro.tv = t; tiro.av = a; dispara(); }, elige };
if (!new URLSearchParams(location.search).has('quieta')) requestAnimationFrame(bucle);
