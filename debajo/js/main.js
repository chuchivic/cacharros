import { Escena, objeto } from './escena.js';
import { COSAS, RONDAS, partesDe, sonDe } from './cosas.js';
import { cuerpo } from './formas.js';
import { SATEN, PESO, MESA, S, miraTodo, pon, tiende, afina } from './sabana.js';
import { Oido } from './sonido.js';

const $ = i => document.getElementById(i), cv = $('escena'), op = new URLSearchParams(location.search), movil = matchMedia('(pointer:coarse)').matches, calma = matchMedia('(prefers-reduced-motion:reduce)').matches;
const son = new Oido(), DT = 1 / 60, { hypot, min, max, sin, cos, PI, random, round, abs } = Math, rad = PI / 180;
const ORDEN = ['tetera', 'regadera', 'gramofono', 'cisne', 'despertador', 'campana', 'globo', 'quinque', 'caballito', 'maquina', 'telefono', 'tren', 'caracol', 'dinosaurio', 'calabaza', 'gato', 'gallina', 'tortuga', 'cojin', 'busto', 'jarron', 'matrioska', 'buho']; // como van en img/dibujos.webp
const RAYAS = ['#9a4a3c', '#3f5f86', '#5d7446', '#8a5a86', '#a5742c', '#4a4a4a'];

let E, W, H, t, F = {}, id, ronda = 0, estado = 'nada', cuerpos = [], figura = null, dedo = null, reloj = 0, palpado = 0, partida = [], elegida = null, puntos = movil ? 3600 : 4624, lento = 0, duerme = 0;
const vibra = n => { if (movil && navigator.vibrate) try { navigator.vibrate(n); } catch { } };
const frase = (h, b) => { const p = $('frase'); p.textContent = ''; p.classList.toggle('dicho', !!b); if (b) { const e = document.createElement('b'); e.textContent = b; p.append(e); } p.append(h); };

// ---------- preparar la siguiente en otro hilo ----------
let hilo = null, nPed = 0; const espera = new Map(), hechas = new Map();
try { hilo = new Worker(new URL('./prepara.js', import.meta.url), { type: 'module' }); hilo.onmessage = e => { espera.get(e.data.n)?.(e.data.L); espera.delete(e.data.n); }; hilo.onerror = e => { e.preventDefault?.(); hilo = null; for (const f of espera.values()) f(null); espera.clear(); }; } catch { hilo = null; }
const pide = (id, soloVer) => { const k = id + (soloVer || ''); if (!hechas.has(k)) hechas.set(k, (async () => { const L = hilo && await new Promise(r => { const n = ++nPed; espera.set(n, r); hilo.postMessage({ n, id, soloVer }); }); return L || (await import('./prepara.js')).prepara(id, soloVer); })()); return hechas.get(k); };
const monta = (id, L) => { const g = objeto([], []), c = COSAS[id]; g.partes = L.map((l, i) => { const o = objeto(l.mallas, i ? [] : c.calcos); g.add(o); return o; }); return g; };

// ---------- qué toca ----------
const veterano = () => { try { return +localStorage.getItem('debajo.partidas') || 0; } catch { return 0; } };
const baraja = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = random() * (i + 1) | 0;[a[i], a[j]] = [a[j], a[i]]; } return a; };
function reparte() { // la primera vez salen las tres bromas; luego, a veces sí y a veces no, para que siga sin saberse
  const v = veterano(); let ya = []; try { ya = JSON.parse(localStorage.getItem('debajo.vistas')) || []; } catch { }
  partida = RONDAS.map(r => { const libres = r.ids.filter(i => !ya.includes(i)), L = libres.length ? libres : r.ids; return { ids: baraja(r.ids), id: r.broma && (!v || random() < .5) ? r.broma : baraja(L)[0], palpado: 0 }; });
  const pr = op.get('cosas'); if (pr) pr.split(',').forEach((q, i) => { if (partida[i] && COSAS[q]) { partida[i].id = q; const r = RONDAS.find(r => r.ids.includes(q) || r.broma == q); if (r) partida[i].ids = [...r.ids]; } });
}

// ---------- una ronda ----------
async function empieza(i) {
  ronda = i; estado = 'nada'; $('velo').classList.remove('fuera'); $('otra').hidden = true; const P = partida[i]; id = P.id;
  const [L] = await Promise.all([pide(id), new Promise(r => setTimeout(r, i ? 420 : 0))]); const c = COSAS[id];
  if (figura) E.cosas.remove(figura); E.cosas.clear(); figura = monta(id, L); figura.visible = false; E.cosas.add(figura); E.cosas.rotation.y = 0; giroV = 0; tasoma = null;
  figura.logica = partesDe(id).map(cuerpo); // para saber qué pieza hay bajo el dedo
  cuerpos = L.map((l, k) => { const s = c.sitios?.[k] || [0, 0, 0], a = c.giro * rad, B = pon(l.campo, { yaw: a, p: [s[0] * cos(a) + s[2] * sin(a), MESA.y + s[1], -s[0] * sin(a) + s[2] * cos(a)] }); B.casa = [...B.p]; return B; });
  const alto = max(...L.map((l, k) => l.alto + (c.sitios?.[k]?.[1] || 0))); t = tiende(puntos, alto); t.cuerpos = cuerpos; t.roce = 2.5; dedo = null; palpado = 0; reloj = 0; duerme = 0; E.tela.visible = true; E.mesa.visible = true; E.ojos.value = 0; E.ojosEn.value.z = 0;
  E.rayas(RAYAS[i]); E.hora(i); layout(); ponMov(); pinta();
  const D = $('dibujos'); D.textContent = ''; for (const q of P.ids) { const b = document.createElement('button'), im = document.createElement('i'), k = ORDEN.indexOf(q); b.type = 'button'; b.setAttribute('aria-label', COSAS[q].nombre); b.title = COSAS[q].nombre; im.style.cssText = `--x:${k % 6 * 20}%;--y:${(k / 6 | 0) * 33.3333}%`; b.append(im); b.onclick = () => { son.abre(); elige(q); }; D.append(b); } D.classList.remove('fuera');
  frase(i ? `${i + 1} de 6` : 'Pasa el dedo por la sábana y adivina.'); if (!i && !movil) frase('Aprieta la sábana con el ratón y adivina.');
  estado = 'palpa'; $('velo').classList.add('fuera'); son.vuelo();
  if (i < 5) pide(partida[i + 1].id);
}

function elige(q) {
  if (estado != 'palpa' || reloj < .5) return; elegida = q; const P = partida[ronda]; P.dicho = q; P.palpado = palpado; P.bien = q == id;
  estado = 'tira'; dedo = null; duerme = 0; t.libera(); $('dibujos').classList.add('fuera'); frase('Ahora, tira de la sábana.'); figura.visible = !COSAS[id].sitios; son.toque('madera', .7); quieto = 0;
  try { document.activeElement?.blur(); } catch { }
}

// ---------- el dedo ----------
const toca = (x, y) => { // el primer trozo de tela que cruza la mirada
  const { o, d } = E.rayo(x, y), X = t.x, e = t.esq; let m = 1e9, k0 = -1;
  for (let q = 0; q < t.nq * 4; q += 4) for (let s = 0; s < 2; s++) {
    const a = e[q + s] * 3, b = e[q + (s ? 3 : 1)] * 3, c = e[q + 2] * 3, ux = X[b] - X[a], uy = X[b + 1] - X[a + 1], uz = X[b + 2] - X[a + 2], vx = X[c] - X[a], vy = X[c + 1] - X[a + 1], vz = X[c + 2] - X[a + 2], px = d[1] * vz - d[2] * vy, py = d[2] * vx - d[0] * vz, pz = d[0] * vy - d[1] * vx, D = ux * px + uy * py + uz * pz; if (abs(D) < 1e-12) continue;
    const tx = o[0] - X[a], ty = o[1] - X[a + 1], tz = o[2] - X[a + 2], u = (tx * px + ty * py + tz * pz) / D; if (u < 0 || u > 1) continue; const qx = ty * uz - tz * uy, qy = tz * ux - tx * uz, qz = tx * uy - ty * ux, v = (d[0] * qx + d[1] * qy + d[2] * qz) / D; if (v < 0 || u + v > 1) continue; const l = (vx * qx + vy * qy + vz * qz) / D; if (l > 0 && l < m) { m = l; k0 = e[q + (u + v < .5 ? s : s ? 3 : 1)]; }
  }
  return k0 < 0 ? null : { p: [o[0] + d[0] * m, o[1] + d[1] * m, o[2] + d[2] * m], d, k: k0 };
};
const cerca = (x, y) => { const v = new E.cosas.position.constructor(); let m = 1e9, k = 0; for (let i = 0; i < t.N; i += 3) { v.set(t.x[i * 3], t.x[i * 3 + 1], t.x[i * 3 + 2]).project(E.cam); const d = hypot((v.x + 1) / 2 * W - x, (1 - v.y) / 2 * H - y); if (d < m) { m = d; k = i; } } return { k, m, p: [...t.x.slice(k * 3, k * 3 + 3)] }; };

let giroV = 0, tira = null, ultimo = null, quieto = 0, tasoma = null;
cv.addEventListener('pointerdown', e => {
  son.abre(); if (dedo || tira || e.button > 0) return; try { cv.setPointerCapture(e.pointerId); } catch { }
  if (estado == 'palpa') { if (toca(e.clientX, e.clientY)) { dedo = { id: e.pointerId, x: e.clientX, y: e.clientY, n: null, viaje: 0 }; } }
  else if (estado == 'tira') coge(e.clientX, e.clientY, e.pointerId);
  else if (estado == 'visto' || estado == 'fin') ultimo = { id: e.pointerId, x: e.clientX };
});
cv.addEventListener('pointermove', e => {
  if (dedo?.id == e.pointerId) { dedo.x = e.clientX; dedo.y = e.clientY; } else if (tira?.id == e.pointerId) { tira.x = e.clientX; tira.y = e.clientY; }
  else if (ultimo?.id == e.pointerId) { giroV = (e.clientX - ultimo.x) * .011 / DT * .35; E.cosas.rotation.y += estado == 'visto' ? (e.clientX - ultimo.x) * .011 : 0; ultimo.x = e.clientX; }
});
const suelta = e => { if (dedo?.id == e.pointerId) dedo = null; if (ultimo?.id == e.pointerId) ultimo = null; if (tira?.id == e.pointerId && estado == 'tira') { t.suelta(1); tira = null; } };
cv.addEventListener('pointerup', suelta); cv.addEventListener('pointercancel', suelta);

function coge(x, y, pid) {
  const h = toca(x, y), c = h || cerca(x, y); if (!h && c.m > 90) return; const p = [...t.x.slice(c.k * 3, c.k * 3 + 3)]; t.agarra(1, p, .055, c.k); tira = { id: pid, x, y, x0: x, y0: y, p }; quieto = 0; son.golpe(900, .7, .2, .25);
}
// el dedo se mueve en la pantalla y el pellizco, en un plano enfrente de la cámara; al tirar se levanta y se acerca un poco
const enPlano = (x, y, p) => { const { o, d } = E.rayo(x, y), n = E.cam.getWorldDirection(new E.cosas.position.constructor()), q = ((p[0] - o[0]) * n.x + (p[1] - o[1]) * n.y + (p[2] - o[2]) * n.z) / (d[0] * n.x + d[1] * n.y + d[2] * n.z); return [o[0] + d[0] * q, o[1] + d[1] * q, o[2] + d[2] * q]; };
function tirando() {
  const G = t.agarres.get(1); if (!G) return; const a = enPlano(tira.x, tira.y, tira.p), l = hypot(tira.x - tira.x0, tira.y - tira.y0), m = hypot(...a.map((v, i) => v - tira.p[i])); for (let i = 0; i < 3; i++) G.meta[i] = a[i]; G.meta[1] += m * .42; G.meta[2] += m * .3;
  const tope = min(125, min(W, H) * .32); t.roce = max(.12, 1.6 * (1 - l / tope)); if (l > 14) desata(l / tope); if (l > tope) vuela([a[0] - tira.p[0], a[1] - tira.p[1]]);
}
function vuela(d) { // ya no hay vuelta atrás: la sábana sigue hacia donde la llevabas
  if (COSAS[id].sitios) return asusta(); const l = hypot(...d) || 1; estado = 'destapa'; reloj = 0; t.roce = .05; tira.v = [d[0] / l * 2.3, max(.55, d[1] / l * 1.5 + 1.15), .75]; const G = t.agarres.get(1); G.meta = [...G.pos]; son.vuelo(); vibra(18); frase(''); E.sacude([0, MESA.y + .15, 0]);
}
function auto() { if (estado == 'tira' && !tira) { const c = cerca(W / 2, H / 2); coge(W / 2, H / 2, -1); if (!tira) { t.agarra(1, c.p, .055, c.k); tira = { id: -1, x0: 0, y0: 0, p: c.p }; } tira.id = -1; desata(1); vuela([.75, .5]); } }

// ---------- las bromas y lo que responde ----------
let huye = 0;
function desata(k) { // en cuanto notas que tiras, el gato se va por detrás
  if (id == 'gato' && !huye && k > .12) { huye = 1; son.ronca(0); son.miau(); vibra([10, 40, 10]); const g = cuerpos[1]; g.v = [.35, .7, -1.5]; }
}
function asusta() { // la última: no había nada debajo
  estado = 'fantasma'; reloj = 0; t.suelta(1); tira = null; t.roce = 4; const k = (t.rows >> 1) * t.cols + (t.cols >> 1), p = [...t.x.slice(k * 3, k * 3 + 3)]; t.agarra(2, p, t.paso * .6, k); pelo = p; // su coronilla va a la cabeza y ya no resbala
  son.uuh(); vibra([20, 60, 20]); frase('La sábana está viva, y no le ha hecho gracia.', '¡No hay nada debajo!'); partida[ronda].bien = null;
}
let pelo = null; const B0 = { ang: 0, va: 0, t: 0 };
function ponMov() { huye = 0; pelo = null; B0.ang = B0.va = 0; B0.t = 2.4; son.ronca(0); }
function mueve() { // cada cuerpo lleva la velocidad que lo deja donde toca al acabar el fotograma
  if (!cuerpos.length) return; const c = COSAS[id], a = cuerpos[0]; const lleva = (B, p) => { for (let d = 0; d < 3; d++) B.v[d] = (p[d] - B.p[d]) / DT; };
  if (c.mece && a) { B0.t -= DT; if (B0.t < 0) { B0.t = 5 + random() * 4; B0.va += .5; } B0.va += (-26 * B0.ang - .55 * B0.va) * DT; const g = B0.ang; B0.ang += B0.va * DT; a.va = (B0.ang - a.ang) / DT; if (g * B0.ang < 0 && abs(B0.va) > .28 && estado != 'fin') son.golpe(300 + 60 * Math.sign(B0.va), 9, .09, min(.35, abs(B0.va) * .3)); const R = .452, x = R * (sin(B0.ang) - B0.ang); lleva(a, [x * cos(a.yaw), MESA.y + R * (1 - cos(B0.ang)), -x * sin(a.yaw)]); }
  if (id == 'gato') { const g = cuerpos[1]; if (!huye) lleva(g, [0, MESA.y + .0025 * sin(reloj * 3.4), 0]); else if (!g.fuera) { g.v[1] -= 5.5 * DT; if (g.p[2] < -.72) { g.fuera = true; g.v = [0, 0, 0]; } } }
  if (c.sitios) {
    const f = estado == 'fantasma' || estado == 'visto', k = f ? min(1, reloj / .9) : 0, s = k * k * (3 - 2 * k), y = s * ((H <= 700 ? .04 : .12) + .025 * sin(reloj * 2.2)), x = s * .035 * sin(reloj * 1.3) + (f ? 0 : cosq * .006 * sin(reloj * 50)); cosq = max(0, cosq - DT * 1.6);
    if (pelo) { const G = t.agarres.get(2), q = cuerpos[0].p, u = [q[0], q[1] + .4, q[2]]; if (G) for (let d = 0; d < 3; d++) G.meta[d] = pelo[d] + (u[d] - pelo[d]) * min(1, reloj / .7); }
    const br = s * (.03 + .035 * sin(reloj * 4.4)); [[0, 0, 0], [-s * .07, br, s * .05], [s * .07, br + s * .03 * sin(reloj * 4.4 + 1.5), s * .05]].forEach((q, i) => { const o = cuerpos[i].casa, p = [o[0] + q[0] + x, o[1] + q[1] + y, o[2] + q[2]]; for (let d = 0; d < 3; d++) cuerpos[i].v[d] = max(-2, min(2, (p[d] - cuerpos[i].p[d]) / DT)); });
  }
}
let cosq = 0, marca = 0, compas = 0;
function siente(h) { // lo que notan el dedo y el oído: qué hay justo debajo
  const c = COSAS[id], o = h.p, d = h.d; let l = 0, B = null, X, Y, Z; for (let i = 0; i < 24; i++) { X = o[0] + d[0] * l; Y = o[1] + d[1] * l; Z = o[2] + d[2] * l; B = miraTodo(cuerpos, X, Y, Z); if (S.d < .009) break; l += max(.004, S.d - .004); if (l > .28) { B = null; break; } }
  const n = l > .28 ? null : [S.x, S.y, S.z], v = dedo.p ? hypot(X - dedo.p[0], Y - dedo.p[1], Z - dedo.p[2]) : 9; dedo.viaje += min(v, .05); const canto = n && dedo.n && n[0] * dedo.n[0] + n[1] * dedo.n[1] + n[2] * dedo.n[2] < .72 || !n != !dedo.n && dedo.p, hondo = l < .05 || dedo.t > .25; dedo.t = (dedo.t || 0) + DT; dedo.p = [X, Y, Z];
  dedo.sobre = B; marca -= DT; if (canto && v > .002 && marca < 0) { vibra(9); marca = .09; }
  if (n && hondo && (dedo.viaje > .055 || canto && dedo.viaje > .02 || !dedo.sono)) { dedo.sono = true; dedo.viaje = 0; if (!B) son.toque('madera', .3); else { const i = cuerpos.indexOf(B), M = B.M, x = X - B.p[0], y = Y - B.p[1], z = Z - B.p[2], a = M[0] * x + M[3] * y + M[6] * z, b = M[1] * x + M[4] * y + M[7] * z, e = M[2] * x + M[5] * y + M[8] * z; let m = 9, q = null; for (const g of figura.logica[i].L) { const s = g.sd(a, b, e); if (s < m) { m = s; q = g.p; } }
    const s = c.son == 'nada' ? 'nada' : i && id == 'gato' ? 'blando' : sonDe(q.mat, c); son.toque(s, canto ? 1 : .6); if (c.tilin && s == 'metal') son.toque('campana', .55); if (c.riin && random() < .3) son.timbre(); if (c.mece) B0.va += (random() < .5 ? -1 : 1) * .35 + d[0]; if (c.sitios) { cosq = 1; if (random() < .55) son.risa(); } } }
  dedo.n = n; if (n || dedo.t < .2) dedo.hay = 1;
}
function responde(p) { const c = COSAS[id], k = p ? 1 : 0; if (c.ronronea) son.ronca(huye ? 0 : k * (dedo?.sobre == cuerpos[1] ? 1 : .3)); compas -= DT; if (compas > 0) return; const cer = estado == 'visto' ? .35 : k * (dedo?.sobre ? 1 : .25); if (c.tictac && cer) { compas = .25; siente.par = !siente.par; son.tictac(cer, siente.par); } else if (c.canta && (cer > .3)) { compas = .36; son.vals(siente.i = (siente.i || 0) + 1); } }

// ---------- cada fotograma ----------
function paso() {
  reloj += DT; let h = null;
  if (estado == 'palpa' && dedo) { h = toca(dedo.x, dedo.y); if (h) { palpado += DT; siente(h); } }
  if (E.tela.visible) {
    mueve(); const viva = dedo || tira || reloj < 3 || estado != 'palpa' && estado != 'tira' || cuerpos.some(B => B.va || abs(B.v[1]) > .02 || abs(B.v[0]) > .002) || t.hay; duerme = viva ? 0 : duerme + 1;
    if (duerme < 90) {
      t.palpa(h ? { c: h.p, d: h.d, r: .1 } : null, DT); t.hay = t.afloja.some(a => a > .02);
      if (estado == 'tira') { if (tira) tirando(); else if (!calma && (quieto += DT) > 3) { quieto = -1; for (let k = 0; k < t.n; k++) { const q = t.x[k * 3 + 1] - MESA.y; if (q > .05) { t.v[k * 3 + 1] += 1.5; t.v[k * 3] += .7; } } } }
      if (estado == 'destapa') { const G = t.agarres.get(1); if (G) for (let i = 0; i < 3; i++) G.meta[i] += tira.v[i] * DT; if (reloj > 1.15) visto(); }
      const a = performance.now(); t.avanza({ n: 10, g: PESO, mat: SATEN, plano: { n: [0, 1, 0], d: 0 }, dedos: [], choque: puntos > 2200, fuerza: 1, vmax: 6 }); lento += (performance.now() - a - lento) * .05;
    }
    const v = h ? hypot(...(dedo.va || h.p).map((q, i) => q - h.p[i])) / DT : 0; if (dedo) dedo.va = h?.p; son.sigue(estado == 'destapa' ? 2.5 : reloj < .9 ? 1 : 0, min(1, v * 1.6 + (tira && estado == 'tira' ? .25 : 0)), 0, 0, [1300, .8]);
  } else { mueve(); for (const B of cuerpos) { for (let d = 0; d < 3; d++) B.p[d] += B.v[d] * DT; B.ang += B.va * DT; } }
  if (estado == 'fantasma') { if (reloj > .7) E.ojos.value = 1; if (reloj > 2.4) visto(); }
  if (E.ojos.value) { const u = mirada(cuerpos[0]), v = E.ojosEn.value, q = v.z == .021 ? .07 : 1; v.x += (u[0] - v.x) * q; v.y += (u[1] - v.y) * q; v.z = .021; const p = reloj % 3.1; E.ojosEn.value.w = p < .13 ? .1 : min(1, max(0, reloj - .7) * 2.5); }
  if (estado == 'visto' || estado == 'fin') { if (!ultimo) { giroV += ((calma || COSAS[id].sitios || estado == 'fin' ? 0 : .22) - giroV) * .03; } if (estado == 'visto' && !ultimo) E.cosas.rotation.y += giroV * DT; if (tasoma) { tasoma.k = min(1, tasoma.k + DT * .9); const s = 1 - (1 - tasoma.k) ** 3; tasoma.g.position.y = MESA.y - .36 + .235 * s; } }
  responde(h); coloca();
}
const mirada = c => { // el trozo de tela que queda delante de la cabeza: ahí van los ojos
  let m = 1e9, k = 0; const p = [c.p[0], c.p[1] + .315, c.p[2] + .1]; for (let i = 0; i < t.N; i++) { const d = hypot(t.x[i * 3] - p[0], t.x[i * 3 + 1] - p[1], t.x[i * 3 + 2] - p[2]); if (d < m) { m = d; k = i; } } const X = i => t.x[(k + i) * 3] || 0, a = X(2) - X(-2), b = X(-2 * t.cols) - X(2 * t.cols), l = hypot(a, b) || 1; const g = E.ojosGiro.value; g.x += (a / l - g.x) * .1; g.y += (b / l - g.y) * .1; g.normalize(); // derechos aunque la sábana esté torcida
  return [t.uv[k * 2] / t.ancho, 1 - t.uv[k * 2 + 1] / t.alto]; };
const coloca = () => { if (estado != 'fin') figura?.partes.forEach((o, i) => { const B = cuerpos[i]; if (!B) return; o.position.set(...B.p); o.rotation.set(0, B.yaw, B.ang, 'YXZ'); o.visible = !B.fuera; }); };
function visto() {
  const P = partida[ronda], c = COSAS[id]; if (!c.sitios) { E.tela.visible = false; t.suelta(1); frase(P.bien ? (P.palpado < 5 ? 'Y casi sin tocar.' : 'Lo has adivinado.') : `Dijiste ${COSAS[P.dicho].nombre.toLowerCase()}.`, c.nombre + '.'); P.bien ? son.bien() : son.mal(); }
  tira = null; estado = 'visto'; if (c.tilin) son.toque('campana', .8); if (c.riin) son.timbre();
  if (id == 'gato') { frase(P.bien ? 'Lo has adivinado, pero no ha querido quedarse.' : `Dijiste ${COSAS[P.dicho].nombre.toLowerCase()}. No ha querido quedarse.`, 'Había un gato.'); pide('gatoSentado', true).then(L => { if (id != 'gato' || estado != 'visto') return; const g = monta('gatoSentado', L); g.position.set(.13, MESA.y - .4, -.47); g.rotation.y = -.25; tasoma = { g, k: 0 }; E.s.add(g); figura.asoma = g; setTimeout(() => son.miau(), 700); }); }
  try { const v = JSON.parse(localStorage.getItem('debajo.vistas') || '[]'); if (!v.includes(id)) localStorage.setItem('debajo.vistas', JSON.stringify([...v, id].slice(-14))); } catch { }
  $('otra').textContent = ronda < 5 ? 'Otra' : 'Ver las seis'; $('otra').hidden = false;
}
$('otra').onclick = () => { if (estado != 'visto') return; son.abre(); if (tasoma) { E.s.remove(tasoma.g); tasoma = null; } ronda < 5 ? empieza(ronda + 1) : acaba(); };

// ---------- las seis juntas ----------
let balda = null, sitios = [];
async function acaba() {
  estado = 'fin'; $('velo').classList.remove('fuera'); $('otra').hidden = true; son.ronca(0); E.ojos.value = 0; const ver = partida.map(p => p.id == 'gato' ? 'gatoSentado' : p.id == 'fantasma' ? 'fantasmin' : p.id);
  const [Ls] = await Promise.all([Promise.all(ver.map(q => pide(q, true))), new Promise(r => setTimeout(r, 420))]); E.tela.visible = E.mesa.visible = false; E.cosas.clear(); E.cosas.rotation.y = 0; cuerpos = [];
  E.hora(2); balda = ver.map((q, i) => { const g = monta(q, Ls[i]); g.rotation.y = (q == 'gatoSentado' || q == 'fantasmin' ? .15 : (COSAS[q].posa ?? COSAS[q].giro) * rad); E.cosas.add(g); return g; });
  const n = partida.filter(p => p.bien).length, de = partida.filter(p => p.bien !== null).length, s = round(partida.reduce((a, p) => a + p.palpado, 0));
  $('cuenta').querySelector('h2').textContent = n == de ? `Las ${de}. Qué manos.` : `${n} de ${de}`; $('cuenta').querySelector('p').textContent = `Has palpado ${s} segundos en total.${de < 6 ? ' La sábana no cuenta: no la acierta nadie.' : ''}`; frase('');
  $('nombres').textContent = ''; partida.forEach((p, i) => { const e = document.createElement('span'); e.className = p.bien === null ? '' : p.bien ? 'bien' : 'mal'; e.textContent = p.id == 'fantasma' ? 'La sábana' : COSAS[p.id].nombre; if (p.bien === false) { const m = document.createElement('small'); m.textContent = 'dijiste ' + COSAS[p.dicho].nombre.toLowerCase(); e.append(m); } $('nombres').append(e); });
  try { localStorage.setItem('debajo.partidas', veterano() + 1); } catch { } $('fin').hidden = $('nombres').hidden = false; layout(); $('velo').classList.add('fuera'); son.bien();
}
$('repite').onclick = () => { $('fin').hidden = $('nombres').hidden = true; E.baldas?.forEach(b => E.s.remove(b)); E.baldas = null; reparte(); empieza(0); };

// ---------- encuadre ----------
function layout() {
  W = innerWidth; H = innerHeight; const r = $('abajo').getBoundingClientRect(), tumbado = H <= 520 && W >= H, arriba = $('frase').getBoundingClientRect().top + 6;
  if (estado == 'fin') {
    const f = $('fin').getBoundingClientRect(), L = tumbado ? { l: 12, t: 50, r: f.left - 8, b: H - 34 } : { l: 6, t: arriba - 8, r: W - 6, b: f.top - 28 }, cols = (L.r - L.l) / (L.b - L.t) > 1.05 ? 3 : 2, filas = 6 / cols, an = .52, al = .56, caja = { w: an * cols, h: al * filas, y: .75 };
    E.encuadra(W, H, L, caja); E.baldas?.forEach(b => E.s.remove(b)); E.baldas = []; const V = new E.cosas.position.constructor(); $('nombres').style.setProperty('--w', (L.r - L.l) / cols * .92 + 'px');
    balda.forEach((g, i) => { const x = (i % cols - (cols - 1) / 2) * an, y = .75 + ((filas - 1) / 2 - (i / cols | 0)) * al - .155; g.position.set(x, y, 0); if (i % cols == 0) { const b = E.tabla(an * cols + 3, y); E.baldas.push(b); } V.set(x, y - .03, .15).project(E.cam); const s = $('nombres').children[i].style; s.left = (V.x + 1) / 2 * W + 'px'; s.top = (1 - V.y) / 2 * H + 3 + 'px'; });
  } else E.encuadra(W, H, tumbado ? { l: 10, t: 30, r: r.left - 10, b: H - 4 } : { l: 4, t: arriba + (H > 700 ? 34 : 18), r: W - 4, b: r.top - 10 }, { w: .86, h: tumbado ? .8 : .9, y: tumbado ? .82 : .78 });
}
const pinta = () => { if (E.tela.visible && t) E.viste(afina(t, F, 2)); coloca(); E.pinta(); };
let antes = 0, sobra = 0;
function cuadro(a) {
  requestAnimationFrame(cuadro); if (estado == 'nada') return; const dt = min(.05, (a - antes) / 1000); antes = a; sobra = min(sobra + dt, lento > 11 ? DT : 2.2 * DT); let n = 0; while (sobra >= DT * .98) { sobra -= DT; paso(); n++; if (estado == 'nada') return; }
  if (lento > 12 && reloj > 2) { puntos = max(1900, puntos * .8 | 0); lento = 6; } // si el aparato no llega, la próxima sábana lleva menos hilos
  if (!n) return; E.mueveMotas(performance.now() / 1000, DT * n); pinta();
}
let tr; addEventListener('resize', () => { clearTimeout(tr); tr = setTimeout(() => { if (E && estado != 'nada') { layout(); pinta(); } }, 60); });
$('sonido').onclick = () => { son.abre(); son.calla(son.on); $('sonido').setAttribute('aria-pressed', son.on); if (!son.on) son.ronca(0); };
addEventListener('keydown', e => { if (e.metaKey || e.ctrlKey || e.altKey) return; const k = e.key; son.abre(); if (estado == 'palpa' && k >= '1' && k <= '4') $('dibujos').children[k - 1]?.click(); else if (estado == 'tira' && (k == 'Enter' || k == ' ')) { auto(); e.preventDefault(); } });
document.addEventListener('visibilitychange', () => { if (document.hidden) son.c?.suspend(); else son.c?.resume(); });
cv.addEventListener('webglcontextlost', e => { e.preventDefault(); setTimeout(() => location.reload(), 300); });

(async () => {
  try { reparte(); const [mu] = await Promise.all([fetch(new URL('../datos/muebles.bin', import.meta.url)).then(r => r.arrayBuffer()), pide(partida[0].id)]); E = new Escena(cv, { movil, muebles: new Int16Array(mu) }); } catch (x) { console.error(x); $('velo').classList.add('fuera'); frase('Este navegador no puede con la sábana: necesita WebGL 2.'); return; }
  await empieza(0); if (!op.has('quieta')) requestAnimationFrame(a => { antes = a; cuadro(a); });
  // para las pruebas: ?quieta no arranca el bucle y ?cosas=tetera,gato… elige qué toca
  window.__debajo = { paso, pinta, elige, vuela: auto, empieza, layout, acaba, get E() { return E; }, get t() { return t; }, get estado() { return estado; }, get id() { return id; }, get partida() { return partida; }, get cuerpos() { return cuerpos; }, get lento() { return lento; }, avanza(n) { for (let i = 0; i < n; i++) paso(); pinta(); } }; window.listo = 1;
})();
