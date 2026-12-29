import { Tijera, H } from './fisica.js';
import { MATERIALES } from './materiales.js';
import { ESCENAS, sopla, llega } from './escenas.js';
import { Dibujo } from './dibujo.js';
import { retal } from './texturas.js';
import { Sonido } from './sonido.js';
import { mul, mira, uni, cruz, pto } from './gl.js';

const $ = id => document.getElementById(id), cv = $('lienzo');
const movil = matchMedia('(pointer:coarse)').matches || innerWidth < 700, quieto = matchMedia('(prefers-reduced-motion:reduce)').matches;
const son = new Sonido();
let D; try { D = new Dibujo(cv, movil); } catch (e) { console.error(e); const p = document.createElement('p'); p.id = 'fallo'; p.textContent = 'Tu navegador no puede dibujar esta tela: necesita WebGL 2. Prueba con uno más reciente.'; document.body.append(p); throw e; }

const G = { esc: 'tendedero', util: 'mano', gravedad: 1, aguante: 1, hilos: 1, malla: false, pausa: false, incl: null };
const mem = {}; for (const k in ESCENAS) mem[k] = { tej: ESCENAS[k].tejido, tinte: ESCENAS[k].tinte || 0, viento: ESCENAS[k].viento * (quieto ? .3 : 1) };
let E, S, M, T = 0, alfileres = [], hilos = [], caidas = [], colgando = [], abre = 1;
const racha = { v: [0, 0, 0], c: [0, 0, 0], r: .5, on: false };
const q = { dpr: 1, choque: 1, div: 3, pasos: 1 }; // calidad

// ---------- cámara ----------
let W = 1, HH = 1, libre = { t: 0, b: 0 };
const cam = { yaw: 0, pitch: 0, my: 0, mp: 0, z: 1, mz: 1, cx: 0, cy: 0, mx: 0, mcy: 0, dist: 3 };
const FOV = Math.tan(15 * Math.PI / 180);
function mide() {
  W = innerWidth; HH = innerHeight;
  const pie = document.querySelector('footer').getBoundingClientRect(), cab = document.querySelector('header').getBoundingClientRect(), lado = HH <= 480;
  libre = lado ? { t: cab.bottom + 4, b: 8, r: W - pie.left } : { t: cab.bottom + 6, b: HH - pie.top + 6, r: 0 };
  // tope de píxeles: la nitidez no sirve de nada si va a tirones
  const tope = movil ? 2.3e6 : 3.6e6; q.dpr = Math.min(devicePixelRatio || 1, movil ? 2.5 : 2, Math.sqrt(tope / (W * HH))) * (q.nitidez || 1);
  cv.width = Math.round(W * q.dpr); cv.height = Math.round(HH * q.dpr);
}
const razon = () => (W - libre.r) / Math.max(120, HH - libre.t - libre.b);
function camara() {
  for (const [a, b, v] of [['yaw', 'my', .14], ['pitch', 'mp', .14], ['z', 'mz', .13], ['cx', 'mx', .13], ['cy', 'mcy', .13]]) cam[a] += (cam[b] - cam[a]) * v;
  // con tela por el suelo, el encuadre baja hasta él: si no, queda debajo de los botones y no hay quien la recoja
  E.baja = (E.baja || 0) + ((E.caida ? 1 : 0) - (E.baja || 0)) * .07; const c = { ...E.caja }, pie = (c.y - c.h / 2 + .3) * E.baja; c.y -= pie / 2; c.h += pie;
  const a = W / HH, fw = (W - libre.r) / W, lb = libre.b + 74 * E.baja, fh = Math.max(.2, (HH - libre.t - lb) / HH); // sobre el botón de tela nueva
  const d = cam.dist = Math.max(c.h / (2 * FOV * fh), c.w / (2 * FOV * a * fw)) * 1.03 / cam.z;
  const yaw = cam.yaw + E.cam.yaw, pit = Math.max(E.mesa ? -.9 : -.35, Math.min(E.mesa ? .9 : 1.1, cam.pitch + E.cam.pitch));
  const ce = [c.x + cam.cx, c.y + cam.cy, 0], dir = [Math.sin(yaw) * Math.cos(pit), Math.sin(pit), Math.cos(yaw) * Math.cos(pit)];
  let ojo = [ce[0] + dir[0] * d, ce[1] + dir[1] * d, ce[2] + dir[2] * d]; if (S.fuera !== undefined && !E.mesa && E.plano) ojo[1] = Math.max(.12, ojo[1]);
  const V = mira(ojo, ce), ox = -libre.r / W, oy = (lb - libre.t) / HH, n = .05, f = 60;
  const P = new Float32Array([1 / (FOV * a), 0, 0, 0, 0, 1 / FOV, 0, 0, -ox, -oy, -(f + n) / (f - n), -1, 0, 0, -2 * f * n / (f - n), 0]);
  const x = [V[0], V[4], V[8]], y = [V[1], V[5], V[9]], z = [-V[2], -V[6], -V[10]];
  cam.ojo = ojo; cam.vp = mul(P, V); cam.dx = x.map(k => k * FOV * a); cam.dy = y.map(k => k * FOV); cam.dz = z.map((k, i) => k - x[i] * ox * FOV * a - y[i] * oy * FOV); cam.fr = z; cam.px = HH * q.dpr / (2 * FOV) * .5; panSucio = true;
}
const rayo = (sx, sy) => { const a = sx / W * 2 - 1, b = 1 - sy / HH * 2; return cam.dz.map((k, i) => k + cam.dx[i] * a + cam.dy[i] * b); }; // avanza 1 por metro de fondo
let pan = new Float32Array(0), panSucio = true;
function proyecta() {
  const t = E.t, m = cam.vp; if (pan.length < t.cap * 3) pan = new Float32Array(t.cap * 3); if (!panSucio) return pan; panSucio = false;
  for (let k = 0, p = 0; k < t.n; k++, p += 3) { const X = t.x[p], Y = t.x[p + 1], Z = t.x[p + 2], w = m[3] * X + m[7] * Y + m[11] * Z + m[15]; pan[p] = ((m[0] * X + m[4] * Y + m[8] * Z + m[12]) / w + 1) * .5 * W; pan[p + 1] = (1 - (m[1] * X + m[5] * Y + m[9] * Z + m[13]) / w) * .5 * HH; pan[p + 2] = w; }
  return pan;
}
const toca = (x, y) => E.t.apunta(proyecta(), x, y);
function cerca(x, y, r) { // si el dedo cae al lado del borde, vale igual
  const p = proyecta(), t = E.t; let b = -1, d = r * r; for (let k = 0; k < t.n; k++) { if (t.nodo[k] < 0) continue; const u = p[k * 3] - x, v = p[k * 3 + 1] - y, e = u * u + v * v; if (e < d) { d = e; b = k; } }
  return b < 0 ? null : { k: b, p: [...t.x.slice(b * 3, b * 3 + 3)], z: p[b * 3 + 2], uv: [t.uv[b * 2], t.uv[b * 2 + 1]] };
}

// ---------- montar ----------
function monta(cambia, volando) { // volando: la tela llega doblada y se despliega
  S = ESCENAS[G.esc]; const m = mem[G.esc], puntos = (movil ? 4000 : 7000) * G.hilos * (q.menos || 1);
  dedos.clear(); hilos = []; caidas = []; alfileres = []; colgando = []; $('tijeras').hidden = true; mala(false);
  E = S.monta(razon(), puntos); E.razon = razon(); D.escena(S, E); viste();
  if (cambia) { Object.assign(cam, { my: 0, mp: 0, yaw: quieto ? 0 : .25, pitch: 0, mz: 1, z: quieto ? 1 : .93, mx: 0, mcy: 0, cx: 0, cy: 0 }); $('lupa').setAttribute('aria-pressed', false); pista(S.pista); $('nueva').hidden = true; $('nueva').lastElementChild.textContent = S.otra; }
  abre = 1; pon('viento', m.viento); $('ohilos').textContent = (E.t.cols * E.t.rows).toLocaleString('es-ES') + ' nudos';
  if (volando && !quieto) { llega(E, S); (E.pinzas || []).forEach((z, i) => son.pinza(.05 + i * .06)); return; }
  const f = marco(10); E.t.avanza({ ...f, n: 1 }); for (let i = 0; i < (E.asienta || 0); i++) E.t.avanza(f);
}
// Tela nueva: la vieja sale volando y la otra se despliega en su sitio
function nueva() {
  son.abre(); if (E.adios) return; if (quieto || G.pausa) return monta();
  const t = E.t; dedos.clear(); colgando = []; alfileres = []; $('tijeras').hidden = true; mala(false); t.agarres.clear();
  for (const z of E.pinzas || []) if (!z.libre) libera(z, true);
  for (let k = 0; k < t.n; k++) if (t.nodo[k] >= 0) { t.w[k] = 1; t.guia[k] = 0; }
  t.sucio = true; E.adios = .42; son.vuelo(); vibra(10);
}
function enSuelo() { // no cambia con la tela en la mano, para que no se mueva bajo el dedo
  if (E.t.agarres.size || !E.plano || E.mesa) return; const t = E.t; let c = 0; for (let p = 1; p < t.N * 3; p += 3) if (t.x[p] < .07) c++; E.caida = c > t.N * (E.caida ? .02 : .08);
}
function mala(v) { $('nueva').classList.toggle('mala', v); }
// ¿ha quedado inservible? Rota, en el suelo o caída de la bola
function malparada() {
  const t = E.t; if (!E.bola && t.rotos > 40) return true; // al fantasma se le recortan los ojos: solo cuenta si se cae
  if (E.pinzas) return E.pinzas.every(z => z.libre);
  if (E.bola) { let y = 0; for (let p = 1; p < t.N * 3; p += 3) y = Math.max(y, t.x[p]); return y < E.bola.c[1]; }
  return false;
}
function viste() {
  const m = mem[G.esc]; M = MATERIALES[m.tej]; D.material(M, M.tintes[m.tinte]);
  $('compo').textContent = M.nombre; $('lema').textContent = M.etiqueta;
  document.querySelectorAll('#muestras button').forEach(b => { b.setAttribute('aria-pressed', b.dataset.m == m.tej); });
  document.querySelectorAll('#escenas button').forEach(b => b.setAttribute('aria-pressed', b.dataset.e == G.esc));
  try { history.replaceState(null, '', '#' + G.esc + '/' + m.tej + (m.tinte ? '/' + (m.tinte + 1) : '')); } catch (e) {}
}
const vaciaF = [];
function marco(n) {
  const g = 9.8 * G.gravedad, I = E.adios ? null : G.incl;
  let gr = E.adios ? S.quita : E.mesa ? [0, 0, -g] : [0, -g, 0];
  if (I) gr = E.mesa ? [I[0] * g, I[1] * g, -g * .75] : [I[0] * g * 1.2, -g * Math.max(.25, Math.sqrt(Math.max(0, 1 - I[0] * I[0]))), I[1] * g * .6];
  return { n, g: gr, mat: M, plano: E.plano, bola: E.bola, muro: E.muro, barra: E.barra, cuerda: E.tensa, dedos: vaciaF, choque: true, fuerza: G.aguante * (alfileres.length || E.t.agarres.size > 1 || E.mastil ? 1 : E.mesa || E.tregua > 0 ? 1e6 : E.barra ? 8 : 2.6), // con una mano cuesta; con dos, o clavada, se rasga
    vmax: E.mesa ? 3.5 : 5, maxRotos: 6, presion: E.mesa ? 6e-6 : 0 };
}

// ---------- dedos ----------
const dedos = new Map();
const vibra = n => { if (navigator.vibrate) try { navigator.vibrate(n); } catch (e) {} };
const enPlano = (x, y, z) => { const r = rayo(x, y); return cam.ojo.map((o, i) => o + r[i] * z); };
const enMesa = (x, y, h) => { const r = rayo(x, y), k = (h - cam.ojo[2]) / r[2]; return cam.ojo.map((o, i) => o + r[i] * k); };
cv.addEventListener('contextmenu', e => e.preventDefault());
cv.addEventListener('pointerdown', ev => {
  son.abre(); ajustes(false); try { cv.setPointerCapture(ev.pointerId); } catch (e) {}
  const x = ev.clientX, y = ev.clientY, d = { id: ev.pointerId, x, y, x0: x, y0: y, t0: ev.timeStamp, tipo: ev.button == 2 ? 'giro' : 'aire', ax: x, ay: y, vx: 0, vy: 0 };
  const h = ev.button == 2 || E.adios ? null : toca(x, y) || (G.util == 'mano' || G.util == 'alfiler' ? cerca(x, y, movil ? 34 : 18) : null);
  if (G.util == 'tijera' && ev.button != 2) { d.tipo = 'tijera'; d.t = new Tijera(E.t); d.t.pasa(h); d.lx = x; d.ly = y; d.ang = -.6; d.corte = 0; ponTijera(d); }
  else if (G.util == 'mano' && (!h || h.p[1] > E.bola?.c[1] - .08) && enBola(x, y) && !E.adios) { d.tipo = 'bola'; d.z = hondo(E.bola.c); const p = enPlano(x, y, d.z); d.off = E.bola.c.map((c, i) => c - p[i]); vibra(6); if (h) $('nueva').hidden = false; }
  else if (h && G.util == 'mano') {
    const radio = Math.max(E.t.paso * 1.05, E.mesa ? .05 : .026); d.tipo = 'mano'; d.z = h.z; d.h = h.p[2];
    let k = h.k; if (E.t.w[k] == 0 || E.t.guia[k]) { if (E.t.guia[k]) { /* se puede tirar de la anilla */ } else { const c = cerca2(k); if (c >= 0) k = c; } }
    E.t.agarra(d.id, h.p, radio, k); d.des = 0; vibra(6);
  } else if (h && G.util == 'caricia') { d.tipo = 'caricia'; d.z = h.z; d.uv = h.uv; d.hit = h; }
  else if (h && G.util == 'alfiler') { d.tipo = 'nada'; clava(h); }
  if (h) $('nueva').hidden = false;
  if (d.tipo == 'aire') for (const o of dedos.values()) if (o.tipo == 'aire' || o.tipo == 'giro') o.tipo = d.tipo = 'giro'; // con dos dedos en el aire se gira y se acerca
  dedos.set(d.id, d); quitaPista();
});
const cerca2 = k => { const t = E.t; let b = -1, m = 1e9; for (let i = 0; i < t.n; i++) { if (t.nodo[i] < 0 || !t.w[i]) continue; const e = Math.hypot(t.x[i * 3] - t.x[k * 3], t.x[i * 3 + 1] - t.x[k * 3 + 1], t.x[i * 3 + 2] - t.x[k * 3 + 2]); if (e < m) { m = e; b = i; } } return b; };
cv.addEventListener('pointermove', ev => {
  const d = dedos.get(ev.pointerId); if (!d) return; const x = ev.clientX, y = ev.clientY;
  if (d.tipo == 'giro') {
    const otros = [...dedos.values()].filter(o => o.tipo == 'giro');
    if (otros.length == 2) { const o = otros.find(k => k != d), a = Math.hypot(d.x - o.x, d.y - o.y), b = Math.hypot(x - o.x, y - o.y); zoom(b / (a || 1)); gira((x - d.x) / 2, (y - d.y) / 2); }
    else gira(x - d.x, y - d.y);
  }
  if (d.tipo == 'tijera') corta(d, x, y);
  d.x = x; d.y = y;
});
const gira = (x, y) => { cam.my = Math.max(-1.1, Math.min(1.1, cam.my - x * .005)); cam.mp = Math.max(-.5, Math.min(.9, cam.mp + y * .004)); };
const fin = ev => { const d = dedos.get(ev.pointerId); if (!d) return; dedos.delete(d.id); if (d.tipo == 'tijera') { d.t.acaba(); $('tijeras').hidden = true; }
  if (d.tipo == 'mano') { const A = E.t.agarres.get(d.id); if (A && d.percha >= 0) { const id = 'cuelga' + (++nCuelga); E.t.agarres.delete(d.id); E.t.agarres.set(id, A); colgando.push({ id, c: d.percha, t: .5 }); } else E.t.suelta(d.id); }
  if (ev.type == 'pointerup' && d.tipo != 'giro' && d.tipo != 'nada' && ev.timeStamp - d.t0 < 350 && Math.hypot(d.x - d.x0, d.y - d.y0) < 9) tocaPinza(d.x, d.y); };
let nCuelga = 0;
// ---------- lo que se toca además de la tela ----------
const enPantalla = p => { const m = cam.vp, w = m[3] * p[0] + m[7] * p[1] + m[11] * p[2] + m[15]; return [((m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12]) / w + 1) * .5 * W, (1 - (m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13]) / w) * .5 * HH, w]; };
const hondo = p => enPantalla(p)[2], punto = k => [...E.t.x.slice(k * 3, k * 3 + 3)];
function enBola(x, y) { // la bola o el poste del fantasma
  if (!E.bola) return false; const b = E.bola, a = enPantalla(b.c), s = enPantalla([b.c[0], 0, b.c[2]]), r = enPantalla([b.c[0] + b.r, b.c[1], b.c[2]])[0] - a[0];
  return Math.hypot(x - a[0], y - a[1]) < r || (y > a[1] && y < s[1] + 26 && Math.abs(x - a[0]) < 30);
}
function tocaPinza(x, y) { // una puesta, salta; una caída, bota
  let b = null, m = movil ? 30 : 18; const mira = (z, p) => { const s = enPantalla(p), e = Math.hypot(s[0] - x, s[1] - y); if (e < m) { m = e; b = z; } };
  for (const z of E.pinzas || []) if (!z.libre) mira(z, punto(z.k)); for (const z of caidas) mira(z, z.p);
  if (!b) return; if (b.u) { libera(b); E.tregua = 20; } else { b.quieta = false; b.v = [azar(1.2), 2 + Math.random(), azar(.8)]; b.w = azar(24); son.pinza(); vibra(8); }
}
const azar = k => (Math.random() - .5) * k;
function libera(z, calla) { const t = E.t, i = z.k; z.libre = true; t.extra.splice(t.extra.indexOf(z.u), 1); t.sucio = true; if (!calla) { son.pinza(); vibra([12, 20, 8]); $('nueva').hidden = false; } caidas.push({ p: punto(i), v: [azar(1.4), 1.5 + Math.random(), .7 + Math.random() * .6], a: 0, w: azar(24) }); if (!calla && !libera.dicho) { libera.dicho = 1; pista('Llévala a la cuerda y suéltala: se vuelve a tender.'); } }
function cuerdaCerca(x, y) { const p = proyecta(); let b = -1, m = 1e9; for (const k of E.cuerda) { const e = Math.hypot(p[k * 3] - x, p[k * 3 + 1] - y); if (e < m) { m = e; b = k; } } return { c: b, d: m }; }
function cuelga(dt) { // lo soltado junto a la cuerda sube hasta ella y se prende
  for (const o of colgando) {
    const t = E.t, A = t.agarres.get(o.id); if (!A) { o.t = -1; continue; } const p = punto(o.c); A.meta = p; o.t -= dt;
    if (o.t > 0 && Math.hypot(...p.map((v, i) => v - A.pos[i])) > .015) continue;
    let k = A.ids[0], m = 1e9; A.ids.forEach((id, i) => { const e = Math.hypot(A.off[i * 3], A.off[i * 3 + 1], A.off[i * 3 + 2]); if (e < m) { m = e; k = id; } });
    const u = [o.c, k, 0, 1, true]; t.extra.push(u); E.pinzas.push({ u, k, c: o.c, salta: 0 }); t.agarres.delete(o.id); t.sucio = true; E.tregua = 20; o.t = -1; son.pinza(); vibra(12);
  }
  colgando = colgando.filter(o => o.t > 0);
}
// qué puntos siguen unidos: un trozo suelto no tira de las pinzas de otro
let trozos = null, trozosV = null;
function trozo(k) {
  const t = E.t; if (!trozos || trozosV != t || trozos.v != t.version) { const r = Int32Array.from({ length: t.n }, (_, i) => i), raiz = i => { while (r[i] != i) i = r[i] = r[r[i]]; return i; }; for (let e = 0; e < t.m1; e++) r[raiz(t.ia[e])] = raiz(t.ib[e]); trozos = { v: t.version, raiz }; trozosV = t; }
  return trozos.raiz(k);
}
cv.addEventListener('pointerup', fin); cv.addEventListener('pointercancel', fin); cv.addEventListener('lostpointercapture', fin);
cv.addEventListener('wheel', ev => { ev.preventDefault(); const h = toca(ev.clientX, ev.clientY); if (h && ev.deltaY < 0) { const k = Math.min(.25, -ev.deltaY * .0012); cam.mx += (h.p[0] - E.caja.x - cam.mx) * k; cam.mcy += (h.p[1] - E.caja.y - cam.mcy) * k; } zoom(Math.exp(-ev.deltaY * .0014)); }, { passive: false });
function zoom(f) { cam.mz = Math.max(.7, Math.min(9, cam.mz * f)); if (cam.mz < 1.05) { cam.mx *= .8; cam.mcy *= .8; } $('lupa').setAttribute('aria-pressed', cam.mz > 1.5); }

function corta(d, x, y) {
  const L = Math.hypot(x - d.lx, y - d.ly), n = Math.min(60, Math.ceil(L / 5)); let r = 0;
  for (let i = 1; i <= n; i++) { const X = d.lx + (x - d.lx) * i / n, Y = d.ly + (y - d.ly) * i / n, h = toca(X, Y); r += d.t.pasa(h); if (h && Math.random() < r * .3) pelusa(h.p, 1); }
  if (E.t.sucio) { E.t.rehaz(); }
  if (L > 2) { const a = Math.atan2(y - d.ly, x - d.lx); let e = a - d.ang; e = Math.atan2(Math.sin(e), Math.cos(e)); d.ang += e * Math.min(1, L / 24); d.lx = x; d.ly = y; }
  d.corte += L; if (r) { if (!d.ult || d.corte - d.ult > 46) { d.ult = d.corte; son.tijera(); vibra(8); } } ponTijera(d);
}
function ponTijera(d) { const s = $('tijeras'); s.hidden = false; s.style.transform = `translate(${d.lx}px,${d.ly}px) rotate(${d.ang}rad) translateX(-20px)`; s.style.setProperty('--abre', 5 + 13 * Math.abs(Math.sin(d.corte * .055))); }
function clava(h) {
  const t = E.t, i = alfileres.findIndex(a => Math.hypot(...[0, 1, 2].map(c => t.x[a.k * 3 + c] - h.p[c])) < .04);
  if (i >= 0) { t.w[alfileres[i].k] = 1; alfileres.splice(i, 1); } else if (t.w[h.k]) { t.w[h.k] = 0; if (E.mesa) t.x[h.k * 3 + 2] = .004; alfileres.push({ k: h.k, c: alfileres.length % 5 }); }
  t.sucio = true; son.alfiler(); vibra(10);
}
const pelusa = (p, n) => { for (let i = 0; i < n && hilos.length < 160; i++) hilos.push({ p: p.map(c => c + (Math.random() - .5) * .02), v: [(Math.random() - .5) * .7, Math.random() * .6, .25 + Math.random() * .5], a: Math.random() * 6, w: (Math.random() - .5) * 9, r: .014 + Math.random() * .02, t: 1 }); };

function mueveDedos(dt) { // lleva cada dedo a la escena, una vez por fotograma
  const fs = [], t = E.t; let f = 0;
  for (const d of dedos.values()) {
    if (d.tipo == 'mano') {
      const A = t.agarres.get(d.id); if (!A) continue; f++;
      d.percha = -1;
      if (E.cuerda) { const z = cuerdaCerca(d.x, d.y), R = movil ? 34 : 24; if (z.d > R * 1.8) d.lejos = true; if (d.lejos && z.d < R) { d.percha = z.c; A.meta = punto(z.c); if (!d.iman) { d.iman = true; vibra(8); } continue; } d.iman = false; }
      if (E.mesa) A.meta = enMesa(d.x, d.y, d.h); else { d.des = Math.min(.05, d.des + dt * .25); A.meta = enPlano(d.x, d.y, d.z - d.des); if (E.plano) A.meta[1] = Math.max(.01, A.meta[1]); if (E.muro != null) A.meta[2] = Math.max(E.muro + .02, A.meta[2]); }
    } else if (d.tipo == 'bola') { // el fantasma sigue al dedo sin dar tirones que atraviesen la tela
      const c = E.bola.c, p = enPlano(d.x, d.y, d.z), dx = Math.max(-.27, Math.min(.27, p[0] + d.off[0])) - c[0], dy = Math.max(.78, Math.min(1.2, p[1] + d.off[1])) - c[1], q = Math.min(.35, 2.4 * dt / (Math.hypot(dx, dy) || 1)); c[0] += dx * q; c[1] += dy * q;
    } else if (d.tipo == 'caricia') {
      const h = toca(d.x, d.y), r = E.mesa ? .05 : .06; let c;
      if (E.mesa || E.bola) { if (!h) continue; const v = uni(cam.ojo.map((o, i) => o - h.p[i])); c = h.p.map((k, i) => k + v[i] * r * .8); }
      else c = enPlano(d.x, d.y, d.z - r * .25);
      fs.push({ c, r });
      if (h) { // peina el pelo y alisa las arrugas
        const du = h.uv[0] - d.uv[0], dv = h.uv[1] - d.uv[1], l = Math.hypot(du, dv);
        if (l > .002) { const R = Math.max(.05, t.paso * 1.8); for (let k = 0; k < t.n; k++) { const a = t.uv[k * 2] - h.uv[0], b = t.uv[k * 2 + 1] - h.uv[1], e = a * a + b * b; if (e > R * R) continue; const m = Math.min(1, (1 - e / (R * R)) * l * 60); t.pelo[k * 2] += (du / l - t.pelo[k * 2]) * m; t.pelo[k * 2 + 1] += (dv / l - t.pelo[k * 2 + 1]) * m; t.arruga[k * 2] *= 1 - m * .5; t.arruga[k * 2 + 1] *= 1 - m * .5; } d.uv = h.uv; }
      }
    }
  }
  return fs;
}

// ---------- cosas que cuelgan y sujetan ----------
const COL = { madera: [.5, .28, .12], laton: [.75, .5, .2], cuerda: [.55, .47, .34], acero: [.62, .65, .7], cabeza: [[.75, .03, .06], [.9, .6, .05], [.05, .3, .65], [.05, .45, .25], [.85, .85, .8]] };
function pinzasPiezas(p, a) { // dos palitos y un muelle
  const c = Math.cos(a), s = Math.sin(a), X = [c, s, 0], Y = [-s, c, 0], e = k => k.map(v => v);
  const o = (x, y, z) => [p[0] + X[0] * x + Y[0] * y, p[1] + X[1] * x + Y[1] * y, p[2] + z];
  for (const l of [-1, 1]) D.pon('caja', X.map(v => v * .013), [Y[0] * .078, Y[1] * .078, -l * .008], [0, 0, .0085], o(0, .006, l * .0085), COL.madera, 2);
  D.pon('tubo', [0, 0, .008], X.map(v => v * .017), e([Y[0] * .008, Y[1] * .008, 0]), o(0, .012, 0), COL.acero, 1);
}
function piezas(dt) {
  D.limpia(); const t = E.t, P = k => [t.x[k * 3], t.x[k * 3 + 1], t.x[k * 3 + 2]], c = E.caja;
  if (E.cuerda) {
    for (let i = 0; i < E.cuerda.length - 1; i++) D.tubo(P(E.cuerda[i]), P(E.cuerda[i + 1]), .0042, COL.cuerda, 0);
    const a = P(E.cuerda[0]), b = P(E.cuerda.at(-1)); for (const [p, s] of [[a, -1], [b, 1]]) { D.tubo([p[0], p[1], p[2]], [p[0] + s * 3, p[1] + .35, p[2]], .0042, COL.cuerda, 0); }
    for (const z of E.pinzas) if (!z.libre) { const p = P(z.k); pinzasPiezas(p, 0); }
  }
  for (const z of caidas) { pinzasPiezas(z.p, z.a); }
  for (const d of dedos.values()) if (d.tipo == 'mano' && d.percha >= 0) pinzasPiezas(P(d.percha).map((v, i) => v + (i == 1 ? .035 : 0)), 0); // la pinza que espera
  if (E.barra) {
    const B = E.barra, y = B.y + .032; D.tubo([B.x0 - .05, y, 0], [B.x1 + .05, y, 0], .0125, COL.laton, 1); for (const s of [B.x0 - .06, B.x1 + .06]) { D.esfera([s, y, 0], .026, COL.laton, 1); } for (const s of [B.x0 - .02, B.x1 + .02]) D.tubo([s, y, 0], [s, y, -.3], .008, COL.laton, 1);
    for (const k of E.anillas) if (t.guia[k]) { const p = P(k); D.pon('aro', [.004, 0, .021], [0, .024, 0], [.021, 0, 0], [p[0], p[1] + .022, p[2]], COL.laton, 1); }
  }
  if (E.mastil) { const m = E.mastil; D.tubo([m.x, m.y, 0], [m.x, m.y - 5, 0], .017, [.8, .8, .78], 0); D.esfera([m.x, m.y + .02, 0], .036, COL.laton, 1); }
  if (E.bola) { const b = E.bola; D.esfera(b.c, b.r, [.5, .46, .4], 0); D.tubo([b.c[0], 0, b.c[2]], b.c, .018, COL.acero, 1); D.pon('bola', [.16, 0, 0], [0, .02, 0], [0, 0, .16], [b.c[0], 0, b.c[2]], [.1, .1, .11], 0); }
  for (const a of alfileres) { const p = P(a.k), n = E.mesa ? uni([.35, .5, .9]) : uni([.3, .55, .8]), h = p.map((v, i) => v + n[i] * .034); D.tubo(p.map((v, i) => v - n[i] * .012), h, .0016, COL.acero, 1); D.esfera(h, .0095, COL.cabeza[a.c], 0); }
}
function pinzas(dt) {
  if (!E.pinzas) return; if (E.tregua > 0) E.tregua--; const t = E.t;
  for (const z of E.pinzas) {
    if (z.libre) continue;
    // la pinza nota el tirón cuando la tela entre ella y la mano está tirante
    const i = z.k; let r = 0;
    for (const [id, A] of t.agarres) { const k = A.ids[A.ids.length >> 1]; if (typeof id == 'string' || trozo(k) != trozo(i)) continue; r = Math.max(r, Math.hypot(A.meta[0] - t.x[i * 3], A.meta[1] - t.x[i * 3 + 1], A.meta[2] - t.x[i * 3 + 2]) / (Math.hypot(t.uv[k * 2] - t.uv[i * 2], t.uv[k * 2 + 1] - t.uv[i * 2 + 1]) * M.cede + .02)); }
    z.salta = r > 1 + .06 * G.aguante ? z.salta + 1 : Math.max(0, z.salta - 1);
    if (z.salta > 1) { libera(z); E.tregua = 20; break; }
  }
}
function vuela(dt) {
  for (const z of caidas) { if (z.quieta) continue; z.v[1] -= 9.8 * dt; for (let i = 0; i < 3; i++) z.p[i] += z.v[i] * dt; z.a += z.w * dt; if (z.p[1] < .014) { z.p[1] = .014; z.v[1] *= -.35; z.v[0] *= .6; z.v[2] *= .6; z.w *= .5; if (Math.abs(z.v[1]) < .25) { z.quieta = true; z.a = Math.PI / 2 * Math.round(z.a / (Math.PI / 2) - .5) + Math.PI / 2; if (Math.abs(Math.cos(z.a)) > .5) z.a += Math.PI / 2; } } }
  for (const h of hilos) { h.v[E.mesa ? 2 : 1] -= 1.6 * dt; for (let i = 0; i < 3; i++) { h.v[i] *= 1 - 1.8 * dt; h.p[i] += h.v[i] * dt; } if (E.mesa && h.p[2] < .01) h.p[2] = .01; h.a += h.w * dt; h.t -= dt * .45; }
  hilos = hilos.filter(h => h.t > 0);
}
function claridad() { // en la cortina, cuánta ventana queda destapada
  if (!E.vano) { abre = 1; return; } const b = new Uint8Array(24), t = E.t, r = Math.floor(t.rows * .55) * t.cols;
  for (let i = 0; i < t.cols; i++) for (let j = 0; j < 2; j++) { const x = t.x[(r + i + j * 4 * t.cols) * 3], y = t.x[(r + i) * 3 + 1]; if (y < .3) continue; const k = Math.floor((x / E.vano + .5) * 24); if (k >= 0 && k < 24) b[k] = 1; }
  let c = 0; for (const v of b) c += v; const m = .5 + 1.05 * (1 - c / 24) + (M.alfa ? .5 : M.pasa * .3); abre += (m - abre) * .08;
}

// ---------- bucle ----------
let ant = 0, acu = 0, cuadros = 0, vAn = 0;
function cuadro(ahora) {
  requestAnimationFrame(cuadro); const real = Math.min(.05, (ahora - ant) / 1000 || .016); ant = ahora; if (document.hidden) return;
  paso(real); calidad(real);
}
function paso(real) {
  camara();
  if (!G.pausa) {
    acu += real; const tope = Math.round(12 * q.pasos); let n = Math.floor(acu / H); if (n > tope) { n = tope; acu = 0; } else acu -= n * H;
    if (n) {
      const dt = n * H, fs = mueveDedos(dt), t = E.t; T += dt;
      if (E.adios) { E.adios -= dt; if (E.bola) { const c = E.bola.c, r = Math.min(1, dt * 9); c[0] -= c[0] * r; c[1] += (E.bola.y - c[1]) * r; } if (E.adios <= 0) { monta(false, true); return pinta(real); } }
      soplido(dt, real);
      sopla(t, S, mem[G.esc].viento, T, racha);
      const f = marco(n); f.dedos = fs; f.choque = q.choque > 0 && (q.choque == 1 || (++cuadros & 1)); t.avanza(f); pinzas(dt); cuelga(dt); vuela(dt); panSucio = true; if (!E.adios && (revisa += dt) > .5) { revisa = 0; enSuelo(); if (malparada()) { mala(true); $('nueva').hidden = false; } else mala(false); }
      if (t.nuevos.length) { for (const k of t.nuevos) pelusa([t.x[k * 3], t.x[k * 3 + 1], t.x[k * 3 + 2]], 2); son.rasga(t.nuevos.length, M.tono); vibra(12); }
      let mv = 0; const v = t.v; let c = 0; for (let p = 0; p < t.N * 3; p += 51) { mv += Math.abs(v[p]) + Math.abs(v[p + 1]) + Math.abs(v[p + 2]); c++; } mv /= c;
      let an = 0; if (E.anillas) for (const k of E.anillas) an += Math.abs(v[k * 3]); vAn += ((E.anillas ? an / E.anillas.length : 0) - vAn) * .3;
      let mn = 0; for (const d of dedos.values()) if (d.tipo == 'caricia' || (d.tipo == 'mano' && E.mesa)) { const u = Math.hypot(d.x - (d.sx ?? d.x), d.y - (d.sy ?? d.y)) / real / 900; mn = Math.max(mn, Math.min(1.4, u)); d.sx = d.x; d.sy = d.y; }
      son.sigue(mv, mn + t.tension * .15 * t.agarres.size, mem[G.esc].viento * (S.fuera ? 1 : .4) + racha.o * 1.6, vAn > .03 ? vAn : 0, M.tono);
      if (!isFinite(t.x[0]) || !isFinite(t.x[t.N * 3 - 1])) monta();
    }
  } else son.sigue(0, 0, 0, 0, M.tono);
  pinta(real);
}
let revisa = 0;
// Soplar: el dedo que pasa por el aire empuja hacia donde va; parado, sopla desde quien mira. La tecla V, en el centro.
function soplido(dt, real) {
  const d = [...dedos.values()].find(k => k.tipo == 'aire'), o = racha.o = d || racha.on ? 1 : 0, w = E.mesa ? [3.5, 1.5, 6] : G.esc == 'bandera' ? [9, 1, 2] : [2.2, 1.2, G.esc == 'cortina' ? 6 : -8]; let meta = w.map(v => v * o * (.8 + .3 * Math.sin(T * 9)));
  if (d) {
    const m = 2 * FOV * cam.dist / HH * 4.5 / real, tope = v => Math.max(-14, Math.min(14, v)), s = Math.min(1, dt * 14); d.vx += (tope((d.x - d.ax) * m) - d.vx) * s; d.vy += (tope((d.ay - d.y) * m) - d.vy) * s; d.ax = d.x; d.ay = d.y;
    const X = uni(cam.dx), Y = uni(cam.dy), q = Math.min(1, Math.hypot(d.vx, d.vy) / 5), base = G.esc == 'bandera' ? .15 : .6; meta = meta.map((v, i) => v * (1 - q * (1 - base)) + X[i] * d.vx + Y[i] * d.vy);
    racha.c = enPlano(d.x, d.y, cam.dist); racha.r = E.mesa ? .3 : .6;
  } else if (racha.on) { racha.c = [E.caja.x + .3 * Math.sin(T * 2.1), E.caja.y + .15 * Math.sin(T * 3.3), 0]; racha.r = E.mesa ? .3 : .55; }
  for (let i = 0; i < 3; i++) racha.v[i] += (meta[i] - racha.v[i]) * Math.min(1, dt * (o ? 9 : 3.5));
}
function pinta(real) {
  claridad(); piezas(real);
  D.dibuja(cam, { T, abre, malla: G.malla ? 1 : 0, hilos: hilos.length ? hilos.flatMap(h => [...h.p, h.r, h.a, Math.min(1, h.t * 2)]) : null });
}
// si el aparato no llega, primero baja la nitidez y luego la finura
let nivel = 0, espera = 0, media = 0, antes = 0, fijo = false;
function calidad(r) {
  if (NIVEL != null || fijo || (espera += r) < 1.2) return; media += (r - media) * (media ? .03 : 1);
  if (espera < 3) return;
  // si bajar dos veces no sirve de nada, el límite es del navegador (ahorro de batería): se vuelve a lo bonito
  if (nivel >= 2 && media > antes * .93) { fijo = true; ponNivel(nivel = 0); return; }
  if (media > .0215 && nivel < 5) { if (nivel % 2 == 0) antes = media; ponNivel(++nivel); espera = 0; media = 0; }
}
function ponNivel(n) { q.nitidez = [1, .82, .82, .68, .68, .55][n]; q.choque = n > 1 ? 2 : 1; q.pasos = n > 2 ? .84 : 1; D.division(n > 3 ? 1 : n > 1 ? 2 : 3); if (n > 3) q.menos = .7; mide(); }

// ---------- mandos ----------
const pista = s => { const p = $('pista'); p.textContent = s; p.classList.remove('fuera'); clearTimeout(pista.t); pista.t = setTimeout(quitaPista, 7000); }, quitaPista = () => $('pista').classList.add('fuera');
const AYUDA = { mano: 'Arrastra con uno o varios dedos. Tira con dos para rasgarla.', caricia: 'Pasa el dedo: la tela se hunde y se alisa. El terciopelo guarda la huella.', tijera: 'Traza la línea y la tela se corta por ahí.', alfiler: 'Toca para clavar un alfiler. Toca otra vez para quitarlo.' };
function util(u, calla) { G.util = u; document.querySelectorAll('#utiles button').forEach(b => b.setAttribute('aria-pressed', b.dataset.u == u)); cv.style.cursor = { mano: 'grab', caricia: 'pointer', tijera: 'crosshair', alfiler: 'copy' }[u]; if (!calla) pista(AYUDA[u]); }
function ajustes(v) { $('etiqueta').hidden = !v; $('ajustes').setAttribute('aria-expanded', v); }
$('ajustes').onclick = () => ajustes($('etiqueta').hidden); $('cierra').onclick = () => { ajustes(false); $('ajustes').focus({ preventScroll: true }); };
$('utiles').onclick = e => { const b = e.target.closest('button'); if (b) util(b.dataset.u); };
for (const k in ESCENAS) { const b = document.createElement('button'); b.dataset.e = k; b.textContent = ESCENAS[k].nombre; b.onclick = () => { son.abre(); irA(k); }; $('escenas').append(b); }
function irA(k) { G.esc = k; monta(true, !op.has('quieta')); const b = document.querySelector(`#escenas [data-e=${k}]`), n = $('escenas'); n.scrollTo({ left: b.offsetLeft - n.clientWidth / 2 + b.clientWidth / 2, behavior: quieto ? 'auto' : 'smooth' }); }
const ultimo = {};
function muestras() {
  for (const k in MATERIALES) {
    const m = MATERIALES[k], b = document.createElement('button'), i = document.createElement('i'), s = document.createElement('span'); b.dataset.m = k; s.textContent = m.nombre; b.append(i, s);
    b.pinta = t => { ultimo[k] = t; i.style.backgroundImage = `url(${retal(D.datosDe(m.trama), m, m.tintes[t])})`; }; b.pinta(mem[G.esc].tej == k ? mem[G.esc].tinte : 0);
    b.onclick = () => { son.abre(); const e = mem[G.esc]; if (e.tej == k) { e.tinte = (e.tinte + 1) % m.tintes.length; b.pinta(e.tinte); } else { e.tej = k; e.tinte = ultimo[k]; if (!muestras.dicho) { muestras.dicho = 1; pista('Toca otra vez la misma muestra para cambiar el color.'); } } viste(); son.golpe(m.tono[0], 1, .12, .3); };
    $('muestras').append(b);
  }
}
const txt = { viento: v => v == 0 ? 'calma' : v < .5 ? 'brisa' : v < 1.2 ? 'viento' : 'temporal', gravedad: v => Math.round(v * 100) + ' %', aguante: v => v < .8 ? 'gastada' : v < 1.4 ? 'normal' : v < 2.2 ? 'fuerte' : 'irrompible' };
function pon(id, v) { $(id).value = v; $('o' + id).textContent = txt[id](+v); }
$('viento').oninput = e => { mem[G.esc].viento = +e.target.value; pon('viento', e.target.value); };
$('gravedad').oninput = e => { G.gravedad = +e.target.value; pon('gravedad', e.target.value); }; $('aguante').oninput = e => { G.aguante = +e.target.value > 2.2 ? 50 : +e.target.value; pon('aguante', e.target.value); };
$('hilos').onchange = e => { G.hilos = +e.target.value; monta(); }; $('malla').onchange = e => { G.malla = e.target.checked; };
const pausa = () => { G.pausa = !G.pausa; $('pausa').textContent = G.pausa ? 'Seguir' : 'Pausar'; }; $('pausa').onclick = pausa; $('nueva').onclick = nueva;
const calla = () => { son.abre(); son.calla(son.on); $('sonido').setAttribute('aria-pressed', son.on); $('sonido').querySelector('use').setAttribute('href', son.on ? '#i-suena' : '#i-calla'); }; $('sonido').onclick = calla;
const lupa = () => { const v = cam.mz < 1.5; cam.mz = v ? 4.5 : 1; if (v) { const t = E.t, h = toca((W - libre.r) / 2, (libre.t + HH - libre.b) / 2) || cerca(W / 2, HH / 2, 900); cam.mx = h ? h.p[0] - E.caja.x : 0; cam.mcy = h ? h.p[1] - E.caja.y : 0; } else cam.mx = cam.mcy = 0; $('lupa').setAttribute('aria-pressed', v); }; $('lupa').onclick = lupa;
const sop = v => { if (v) { son.abre(); quitaPista(); } racha.on = v; }; addEventListener('blur', () => sop(false));
// inclinación: la gravedad de la escena sigue a la del bolsillo
if (movil && 'DeviceOrientationEvent' in window) $('linclina').hidden = false;
let base = null; const inclinado = e => { if (e.beta == null) return; const r = Math.PI / 180, b = e.beta * r, g = e.gamma * r; let x = Math.cos(b) * Math.sin(g), y = -Math.sin(b); const a = (screen.orientation?.angle || 0) * r;[x, y] = [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)]; if (base == null) base = y; const n = [x, y - base], o = G.incl || [0, 0]; G.incl = [o[0] + (n[0] - o[0]) * .25, o[1] + (n[1] - o[1]) * .25]; };
$('inclina').onchange = async e => { removeEventListener('deviceorientation', inclinado); G.incl = null; base = null; if (!e.target.checked) return; try { if (DeviceOrientationEvent.requestPermission && await DeviceOrientationEvent.requestPermission() != 'granted') throw 0; addEventListener('deviceorientation', inclinado); } catch (x) { e.target.checked = false; pista('El móvil no ha dado permiso para leer la inclinación.'); } };
addEventListener('keydown', e => {
  if (e.metaKey || e.ctrlKey || e.altKey || e.target.closest?.('input')) return; const k = e.key.toLowerCase(), es = Object.keys(ESCENAS);
  if (k == ' ' && e.target.closest?.('button')) return;
  if (k >= '1' && k <= '5') irA(es[k - 1]); else if (k == 'g') util('mano'); else if (k == 'a') util('caricia'); else if (k == 'c') util('tijera'); else if (k == 'p') util('alfiler'); else if (k == 'v') sop(true); else if (k == 'r') nueva(); else if (k == ' ') pausa(); else if (k == 'm') calla(); else if (k == 'z') lupa(); else if (k == 'escape') ajustes(false); else return; e.preventDefault();
});
addEventListener('keyup', e => { if (e.key.toLowerCase() == 'v') sop(false); });
let tr; addEventListener('resize', () => { mide(); clearTimeout(tr); tr = setTimeout(() => { mide(); if (Math.abs(Math.log(razon() / E.razon)) > .25) monta(); }, 250); });
cv.addEventListener('webglcontextlost', e => { e.preventDefault(); setTimeout(() => location.reload(), 300); });
document.addEventListener('visibilitychange', () => { if (document.hidden) son.c?.suspend(); else son.c?.resume(); });

const op = new URLSearchParams(location.search), NIVEL = op.has('nivel') ? +op.get('nivel') : null; // ?nivel=0 a 5 fija la calidad
const [he, hm, ht] = location.hash.slice(1).split('/'); if (ESCENAS[he]) { G.esc = he; if (MATERIALES[hm]) { mem[he].tej = hm; mem[he].tinte = Math.max(0, Math.min(MATERIALES[hm].tintes.length - 1, (+ht || 1) - 1)); } }
util('mano', true); pon('gravedad', 1); pon('aguante', 1);
S = ESCENAS[G.esc]; muestras(); mide(); if (NIVEL) ponNivel(NIVEL); monta(true, !op.has('quieta'));
window.__tela = { nueva, enPantalla, get caidas() { return caidas; }, racha, G, cam, get E() { return E; }, paso, proyecta, dedos, D, q, get nivel() { return nivel; } };
if (op.has('quieta')) camara(); else requestAnimationFrame(cuadro); // ?quieta: las pruebas avanzan a mano
