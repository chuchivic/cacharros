import { Vidrio, N } from './fisica.js';
import { Pinta } from './pinta.js';
import { Sonido } from './sonido.js';
import { Estante } from './estante.js';
const $ = s => document.querySelector(s), lim = (v, a, b) => v < a ? a : v > b ? b : v, q = new URLSearchParams(location.search), lienzo = $('#escena'), tactil = matchMedia('(pointer:coarse)').matches;
let pinta; try { pinta = new Pinta(lienzo, q.has('q') ? +q.get('q') : 1); } catch (e) { console.error(e); $('#no').textContent = 'Este navegador no puede dibujar el vidrio. Prueba con otro más nuevo.'; $('#no').hidden = false; throw e; }
const son = new Sonido, TOPE = 1.18, FRIA = 715, DURA = 760; // °C: desde cuándo se puede guardar, y desde cuándo no entra la pinza
// Cuánto se come el vidrio de cada color. Con hilos: cuántos, cuánto se retuercen, cómo de finos y cuánto color hay entre ellos
const COLORES = [[8, 3, .3], [.3, 2.6, 9], [6.5, .7, 3.6], [.5, 7, 5], [1.8, 5.5, .8], [5, 1, .8]], HILOS = [[7, 14, .55, .25], [12, 0, .5, .3], [5, -22, .6, .2], [16, 9, .62, .35], [3, 30, .5, .15]];
const estante = new Estante(pinta, COLORES, HILOS);
let v = new Vidrio, p = TOPE, meta = 0, w = 3, th = 0, t = 0, soplo = 0, sopla = false, estado = 'sale', tE = 0, cae = 0, vCae = 0, color = -1, hilos = 0, vista = 'taller', velo = 0, trasVelo = null, W = 0;
let dedo = null, pin = null, pinA = 0, pinQ = null; const usado = { gira: 0, sopla: 0, horno: 0, pinza: 0, paleta: 0 };
let mano = null, elegida = -1, solA = -.45, solV = 0; // en la estantería
const cascos = { n: 0, d: new Float32Array(260 * 8), v: [], t: 0 };
function pieza() { let c; do c = Math.random() * COLORES.length | 0; while (c == color); color = c; hilos = Math.random() * HILOS.length | 0; }
function nueva() { v = new Vidrio; pieza(); p = TOPE; meta = 0; w = 3; cae = vCae = 0; estado = 'sale'; tE = 0; pin = pinQ = null; pinA = 0; cascos.n = 0; }
pieza();
const u = () => Math.max(.6, Math.min(lienzo.clientWidth, lienzo.clientHeight) / 390), enLienzo = q => { const s = pinta.enPantalla(q); return [s[0] * lienzo.clientWidth, (1 - s[1]) * lienzo.clientHeight, s[2]]; };

// ---------- en el taller, el dedo: a lo alto gira la caña, a lo largo la empuja y, quieto sobre el vidrio caliente, saca la pinza ----------
function anillo(x, y) { // qué anillo hay bajo el dedo, si hay alguno
  let mejor = null, m = 1e9; for (let i = 4; i <= N; i += 2) { const a = enLienzo(v.punto(v.x[i], th, p).c), R = v.r[i] * pinta.cam.L[1] / a[2] * lienzo.clientHeight / 2, d = Math.hypot(x - a[0], y - a[1]); if (d < R + (tactil ? 26 : 16) && d - R * .4 < m) { m = d - R * .4; mejor = i; } }
  if (mejor == null) return null; let b = mejor, z = 1e9; const e = v.punto(v.x[mejor], th, p), a0 = enLienzo(e.c), a1 = enLienzo(e.c.map((c, i) => c + e.t[i] * .1)), ex = a1[0] - a0[0], ey = a1[1] - a0[1], l = Math.hypot(ex, ey) || 1; // y, de esos, el que queda justo a esa altura del eje
  for (let i = 4; i <= N; i++) { const a = enLienzo(v.punto(v.x[i], th, p).c), d = Math.abs(((x - a[0]) * ex + (y - a[1]) * ey) / l); if (d < z) { z = d; b = i; } } return b;
}
function saca(x, y, i = anillo(x, y)) {
  if (estado != 'juega' || pin || p > .75) return false; if (i == null) return false; if (v.T[i] < DURA) { son.golpe(1500, .08, .05, 'bandpass'); tF = 0; frase('Está dura. Al horno primero.'); if (dedo) dedo.no = true; return false; }
  const punta = v.x[i] > v.x[N] - Math.max(.1, v.x[N] * .2); v.agarra(punta ? 'paleta' : 'pinza', i); pin = { x, y, x0: x, y0: y }; usado[punta ? 'paleta' : 'pinza']++; son.golpe(3200, .05, .12, 'highpass'); navigator.vibrate?.(12); return true;
}
function guarda(id) { try { lienzo.setPointerCapture(id); } catch { } }
lienzo.addEventListener('pointerdown', e => {
  son.abre(); const x = e.offsetX, y = e.offsetY; if (vista == 'estante') { if (mano) return; guarda(e.pointerId); const k = enEstante(x, y); mano = { id: e.pointerId, x, y, l: 0, k, t: e.timeStamp, w: 0 }; if (k >= 0) estante.p[k].w = 0; return; }
  if (dedo) return; guarda(e.pointerId); const T = e.timeStamp; dedo = { id: e.pointerId, x, y, sx: 0, sy: 0, t0: T, t: T, w: 0, l: 0, j: t, a: estado == 'juega' ? anillo(x, y) ?? undefined : undefined }; // cuenta lo que había bajo el dedo al tocar, aunque luego la pieza baile
});
lienzo.addEventListener('pointermove', e => {
  const x = e.offsetX, y = e.offsetY, T = e.timeStamp;
  if (e.pointerId == mano?.id) { const dx = x - mano.x, dt = Math.max(4, T - mano.t) / 1000; mano.l += Math.abs(dx) + Math.abs(y - mano.y); mano.x = x; mano.y = y; mano.t = T; if (mano.k >= 0) { estante.p[mano.k].giro += dx * .013; mano.w = mano.w * .6 + dx * .013 / dt * .4; } else { solA = lim(solA + dx * 2 / lienzo.clientWidth, -1, 1); solV = 0; } return; }
  if (e.pointerId == pin?.id) { pin.x = x; pin.y = y; return; }
  if (e.pointerId != dedo?.id) return; const dx = x - dedo.x, dy = y - dedo.y, dt = Math.max(4, T - dedo.t) / 1000; dedo.x = x; dedo.y = y; dedo.t = T; dedo.l += Math.abs(dx) + Math.abs(dy);
  dedo.sx = dedo.sx * .8 + Math.abs(dx); dedo.sy = dedo.sy * .8 + Math.abs(dy); const r = dedo.sx / (dedo.sx + dedo.sy + .01), kx = lim((r - .45) * 5, 0, 1), ky = lim((.6 - r) * 5, 0, 1);
  if (estado != 'juega') return; meta = lim(meta + dx * kx * .0052 / u(), 0, TOPE); if (meta > .7) usado.horno = 1; const g = dy * ky * .019 / u(); dedo.g = (dedo.g || 0) + g; dedo.w = dedo.w * .6 + g / dt * .4; usado.gira += Math.abs(g);
});
function sueltaPinza() { if (pin) { v.suelta(); pin = null; } }
const suelta = e => {
  if (e.pointerId == mano?.id) { const m = mano; mano = null; if (m.k >= 0 && estante.p[m.k]) { if (m.l < 9) tocaPieza(m.k); else if (e.timeStamp - m.t < 90) estante.p[m.k].w = lim(m.w, -12, 12); } else if (m.l < 9) elige(-1); return; }
  if (e.pointerId == pin?.id) return sueltaPinza();
  if (e.pointerId != dedo?.id) return; if (e.type == 'pointerup' && dedo.l < 9 && e.timeStamp - dedo.t0 < 350) toca(e); else if (e.timeStamp - dedo.t > 90) dedo.w = 0; if (Math.abs(dedo.w) > .5) w = lim(dedo.w, -17, 17); dedo = null;
};
lienzo.addEventListener('pointerup', suelta); lienzo.addEventListener('pointercancel', suelta);
function toca(e) { if (estado == 'juega' && anillo(e.offsetX, e.offsetY) != null) son.toque(Math.max(...v.r), v.h[N * .7 | 0], lim((680 - v.media) / 100, 0, 1)); }
const bS = $('#sopla'), pon = s => e => { if (s) { e.preventDefault(); son.abre(); if (e.pointerId != null) try { bS.setPointerCapture(e.pointerId); } catch { } } sopla = s; bS.classList.toggle('llena', s); };
bS.addEventListener('pointerdown', pon(true)); for (const n of ['pointerup', 'pointercancel', 'lostpointercapture', 'blur']) bS.addEventListener(n, pon(false)); bS.addEventListener('contextmenu', e => e.preventDefault());
const teclas = new Set; addEventListener('keydown', e => { if (e.target.closest?.('button,input') && e.target != bS || e.ctrlKey || e.metaKey) return; const k = e.key.toLowerCase(); if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' ', 'p', 'b'].includes(k)) { e.preventDefault(); son.abre(); teclas.add(k); if (!e.repeat && vista == 'taller' && (k == 'p' || k == 'b')) { const a = enLienzo(v.punto(k == 'p' ? v.x[N] * .24 : v.x[N], th, p).c); if (saca(a[0], a[1])) pin.tecla = k; } if (!e.repeat && vista == 'estante' && k.startsWith('arrow') && estante.cuantas) { let i = elegida; do i = (i + (k == 'arrowleft' || k == 'arrowup' ? 11 : 1)) % 12; while (!estante.p[i]); tocaPieza(i); } } });
addEventListener('keyup', e => { const k = e.key.toLowerCase(); teclas.delete(k); if (pin?.tecla == k) sueltaPinza(); }); addEventListener('blur', () => { teclas.clear(); sopla = false; sueltaPinza(); dedo = mano = null; });

// ---------- la estantería ----------
const rejilla = () => estante.rejilla(lienzo.clientWidth, lienzo.clientHeight), enEstante = (x, y) => { const r = rejilla(); pinta.camaraEstante(r.cols, r.filas, r.ancho, r.alto); return estante.bajo(x / lienzo.clientWidth, 1 - y / lienzo.clientHeight, r); };
function elige(k) { elegida = k; }
function tocaPieza(k) { const x = estante.p[k]; elige(k); son.toque(x.radio, x.pared, 1); x.w += .8; }
function botones() { const e = vista == 'estante', lista = estado == 'juega' && v.media < FRIA; bS.hidden = e; $('#guardar').hidden = e || !lista; $('#ver').hidden = e || lista || !estante.cuantas; $('#volver').hidden = !e; $('#romper').hidden = !e || elegida < 0 || !estante.p[elegida]; $('#nueva').hidden = e; }
function cambia(f) { if (trasVelo) return; sueltaPinza(); dedo = mano = null; sopla = false; trasVelo = f; }
$('#ver').onclick = () => cambia(() => { vista = 'estante'; elegida = -1; tF = 0; });
$('#volver').onclick = () => cambia(() => { vista = 'taller'; tF = 0; });
$('#guardar').onclick = () => {
  if (estado != 'juega') return; if (estante.cuantas >= 12) return cambia(() => { vista = 'estante'; elegida = -1; tF = 0; frase('No cabe otra. Toca una y rómpela para hacer sitio.'); tF = 5; });
  son.chasca(); estado = 'guarda'; cambia(() => { const k = estante.mete(v, color, hilos); vista = 'estante'; elegida = -1; if (k >= 0) { estante.p[k].cae = .3; } tF = 0; if (!estante.guardada) { frase('Este navegador no deja guardarla: se quedará hasta que cierres.'); tF = 5; } nueva(); });
};
$('#romper').onclick = () => {
  const x = estante.p[elegida], r = rejilla(); if (!x) return; const [cx, cy] = estante.sitio(elegida, r); son.estalla(); cascos.n = 120; cascos.t = 0; cascos.v = [];
  for (let i = 0; i < 120; i++) { const f = Math.random(), a = Math.random() * 6.283, R = x.perfil[(f * 63 | 0) * 4]; cascos.v.push([Math.cos(a) * (.4 + Math.random()), Math.random() * 1.2, Math.sin(a) * .8 + .5, (Math.random() - .5) * 16, (Math.random() - .5) * 14]); cascos.d.set([cx + Math.cos(a) * R, cy + f * x.H, Math.sin(a) * R, 20, .02 + .06 * Math.random() ** 2, a, a, 0], i * 8); }
  estante.saca(elegida); elige(-1);
};

// ---------- soplar de verdad, por el micrófono ----------
let oido = null, graves, soplaT = 0, flujo;
async function micro() {
  if (oido) { flujo.getTracks().forEach(x => x.stop()); oido = null; return; }
  flujo = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } }); oido = son.c.createAnalyser(); oido.fftSize = 1024; oido.smoothingTimeConstant = .5; graves = new Uint8Array(512); son.c.createMediaStreamSource(flujo).connect(oido);
}
function mic(dt) { if (!oido) return 0; oido.getByteFrequencyData(graves); const n = Math.ceil(350 / (son.c.sampleRate / 1024)); let b = 0; for (let i = 1; i <= n; i++) b += graves[i]; b /= n * 255; soplaT = b > .62 ? soplaT + dt : 0; return soplaT > .12 ? lim((b - .5) * 2.8, .4, 1) : 0; }

// ---------- lo que se dice, y solo cuando hace falta ----------
let dicho = '', tF = 0; const frase = f => { if (f == dicho || tF > 0) return; dicho = f; tF = 1.2; $('#frase').textContent = f; };
function guia() {
  if (vista == 'estante') return frase(!estante.cuantas ? 'Está vacía. Haz otra pieza.' : 'Tócalas, dales la vuelta y arrastra el cielo para mover el sol.');
  if (estado == 'roto' || estado == 'guarda') return; const T = v.media, c = v.centro(th, 0), caida = -c[1] / Math.max(.1, Math.hypot(c[0], c[1]));
  if (estado == 'sale') return frase('Vidrio recién cogido del horno.');
  if (pin) return frase(v.pin?.tipo == 'paleta' ? 'La paleta le hace la base.' : Math.abs(W) < 1 ? 'Sin girar, la pinza la aplasta.' : 'Ya hace cuello. Tira hacia fuera y se alarga.');
  if (T > 960 && (caida > .5 || v.rCuello < .05)) frase('¡Que se cae! Dale vueltas.');
  else if (usado.gira < 6) frase('Dale vueltas, o se descuelga: arrastra arriba o abajo.');
  else if (T > 900 && v.hMin < .021 && soplo > .1) frase('Está muy fina. Con cuidado.');
  else if (T > 930 && usado.sopla < 1.2) frase('Ahora sopla, sin dejar de girarla.');
  else if (T < 860 && T > FRIA && !usado.horno) frase('Se endurece. Empújala al horno, a la derecha.');
  else if (T > 850 && p < .5 && !usado.pinza) frase('Mientras gira, deja el dedo quieto sobre el vidrio: la pinza.');
  else if (T > 850 && p < .5 && !usado.paleta) frase('Y quieto en la punta, la paleta: para que se tenga de pie.');
  else if (T < FRIA) frase('Ya es vidrio. Tócala, a ver cómo suena, y guárdala.');
  else if (T < 820) frase(p > .6 ? 'Espera a que se ponga naranja.' : 'Se endurece. Al horno, o déjala enfriar.');
  else frase(p > .6 ? 'Que no pare de girar.' : 'Gira, sopla y aprieta.');
}

function rompe() {
  const c = v.centro(th, p), T = v.media; estado = 'roto'; tE = 0; sueltaPinza(); pinA = 0;
  if (v.roto == 'cae') { vCae = 0; son.golpe(300, .2, .2); tF = 0; frase('Se ha caído.'); return; }
  son.estalla(); tF = 0; frase('Era demasiado fina.'); cascos.n = 240; cascos.t = 0; cascos.v = [];
  for (let i = 0; i < 240; i++) { const j = 10 + (N - 11) * Math.random() | 0, a = Math.random() * 6.283, k = v.r[j] + .02, y = Math.cos(a), z = Math.sin(a), n = v.nx[j], s = .7 + Math.random() * 1.6; cascos.v.push([(n + (Math.random() - .5) * .7) * s, y * s + .5, z * s, (Math.random() - .5) * 18, (Math.random() - .5) * 14]); cascos.d.set([v.x[j] + p, y * k + c[1] * .6, z * k, T, .015 + .05 * Math.random() ** 2, a, a, 0], i * 8); }
}
function vuelan(dt) { cascos.t += dt; for (let i = 0; i < cascos.n; i++) { const u = cascos.v[i], b = i * 8, d = cascos.d; u[1] -= 5 * dt; for (let j = 0; j < 3; j++) { u[j] *= 1 - dt * .7; d[b + j] += u[j] * dt; } if (d[b + 3] > 300) d[b + 3] -= dt * 260; d[b + 5] += u[3] * dt; d[b + 6] += u[4] * dt; } if (cascos.t > 3.5) cascos.n = 0; }
function vida(dt) {
  t += dt; tF -= dt; velo = trasVelo ? Math.max(0, velo - dt * 3) : Math.min(1, velo + dt * 2.4); if (trasVelo && !velo) { trasVelo(); trasVelo = null; } if (cascos.n) vuelan(dt); guia(); botones();
  if (vista == 'estante') { const k = estante.mueve(dt, mano?.k); if (k >= 0) { son.golpe(260, .3, .08); son.toque(estante.p[k].radio, estante.p[k].pared, .6); } if (!mano) solA = lim(solA + Math.sin(t * .11) * dt * .006, -1, 1); son.ambiente(t, -.75, 0, 0, 0); return; }
  tE += dt; const kY = (teclas.has('arrowdown') ? 1 : 0) - (teclas.has('arrowup') ? 1 : 0), kX = (teclas.has('arrowright') ? 1 : 0) - (teclas.has('arrowleft') ? 1 : 0);
  if (estado == 'juega') { if (kX && !pin) { meta = lim(meta + kX * dt * .8, 0, TOPE); if (meta > .7) usado.horno = 1; } if (kY) { w += (kY * 6 - w) * Math.min(1, dt * 4); usado.gira += dt * 5; } if (dedo && dedo.l < 9 && t - dedo.j > .26 && v.media > FRIA && !dedo.no) { if (saca(dedo.x, dedo.y, dedo.a)) { pin.id = dedo.id; dedo = null; } } }
  // Con el dedo encima la caña va con él; suelta, sigue sola un rato. Con la pinza puesta aguanta más, para poder hacer el cuello con una mano
  W = w; if (dedo && estado == 'juega' && dedo.g != null) { const g = lim(dedo.g, -.6, .6) * Math.min(1, dt * 22); dedo.g -= g; W = g / dt; w = W; } else if (!kY) w *= Math.exp(-dt / (pin ? 14 : 2.6)) * (Math.abs(w) < .25 ? .9 : 1); if (estado == 'sale') W = w = 3;
  th += W * dt; p += (meta - p) * Math.min(1, dt * (estado == 'sale' ? 1.5 : 7)); if (Math.abs(p) < 1e-6) p = 0; if (estado == 'sale' && p < .06) { estado = 'juega'; tE = 0; }
  const s = estado == 'juega' ? Math.max(sopla || teclas.has(' ') ? 1 : 0, mic(dt)) : 0; soplo += (s - soplo) * Math.min(1, dt * 7); if (s) usado.sopla += dt;
  if (pin && v.pin) { // cuánto tira el dedo, a lo largo del eje de la pieza
    const X = v.pin.tipo == 'paleta' ? v.x[N] : v.enX(v.pin.i), e = v.punto(X, th, p), a = enLienzo(e.c), b = enLienzo(e.c.map((c, i) => c + e.t[i] * .1)), ex = b[0] - a[0], ey = b[1] - a[1], l = ex * ex + ey * ey || 1; if (pin.o == null) pin.o = ((pin.x0 - a[0]) * ex + (pin.y0 - a[1]) * ey) / l * .1; const D = v.pin.tipo == 'paleta' ? ((pin.x - pin.x0) * ex + (pin.y - pin.y0) * ey) / l * .1 : ((pin.x - a[0]) * ex + (pin.y - a[1]) * ey) / l * .1 - pin.o; v.pin.d = pin.tecla ? 0 : lim(D, -.5, .5);
    if (p > .8 || v.T[v.pin.i | 0] < 640) sueltaPinza();
  }
  if (v.pin) { const pl = v.pin.tipo == 'paleta', X = pl ? Math.max(v.pin.xp, v.x[N]) + .004 : v.enX(v.pin.i); pinQ = { pl, X, R: pl ? 0 : v.r[v.pin.i | 0] * (1 + Math.min(0, v.o[0][v.pin.i | 0] * Math.cos(2 * th) - v.o[1][v.pin.i | 0] * Math.sin(2 * th))) + .012 }; }
  pinA += ((v.pin ? 1 : 0) - pinA) * Math.min(1, dt * (v.pin ? 14 : 9));
  if (estado == 'roto') {
    if (v.roto == 'cae') { vCae += dt * 7; const a = cae; cae += vCae * dt; if (a < 2.2 && cae >= 2.2) son.plof(); }
    if (tE > 1.1) meta = TOPE; if (tE > 2.9) nueva();
  } else if (estado == 'cambia') { if (tE > .7) nueva(); } else if (estado != 'guarda') { v.paso(dt, { w: W, th, soplo, p }); if (v.roto) rompe(); }
  son.ambiente(t, p / TOPE, soplo, W, lim(1 - v.hMin / .08, 0, 1), v.pin ? 1 : 0); bS.style.setProperty('--b', soplo.toFixed(2));
}
function dibuja() {
  const vl = velo * velo * (3 - 2 * velo);
  if (vista == 'estante') { const r = rejilla(), y = .1 + .19 * (1 - solA * solA), s = [solA * (r.cols > 3 ? .42 : .24), y, -1], l = Math.hypot(...s); pinta.cuadroEstante({ ...r, piezas: estante.piezas(r), t, sol: s.map(x => x / l), cascos, velo: vl }); return; }
  const k = Math.max(0, (v.media - 545) / 600), c = v.centro(th, p), i = k ** 2.4 * 2.9, ho = 1 + .05 * Math.sin(t * 9) * Math.sin(t * 3.1), roto = estado == 'roto', q = roto ? (v.roto == 'cae' ? 1 : 0) : 1; if (roto) c[1] -= cae;
  let h = null; if (pinA > .02 && pinQ) { const e = v.punto(pinQ.X, th, p), f = 1 - pinA, lejos = [f * .4, -f * 1.5, f * 1.6], a = e.c.map((x, i) => x + lejos[i]); h = pinQ.pl ? { paleta: [...a, 1], t: e.t } : { pinza: [...a, pinQ.R + .024 + f * .2], n: e.n }; }
  pinta.cuadro({ vidrio: v, p, th, t, hay: !(roto && v.roto == 'revienta') && cae < 6, cae, luz: c, color: [i * q, i * q * (.04 + .135 * k * k), i * q * .02], tinte: COLORES[color], hilos: HILOS[hilos], fuego: ho, cascos, pin: h, velo: vl });
}
let ta = 0, lento = 0, cuadros = 0, fps = 60; const para = q.has('para');
function bucle(T) { requestAnimationFrame(bucle); const d = (T - ta) / 1000; ta = T; if (d <= 0 || d > .5) return; pinta.mide(); vida(Math.min(d, .04)); dibuja(); fps += (1 / d - fps) * .05; if (++cuadros > 50) { lento = fps < 40 ? lento + d : 0; if (lento > 1.2 && pinta.escala > .5) { pinta.escala *= .82; lento = 0; cuadros = 0; fps = 60; } } if (q.has('fps')) $('#fps').textContent = `${fps.toFixed(0)} fps · ${lienzo.width}×${lienzo.height} · ${v.media.toFixed(0)} °C · ${(v.hMin * 100).toFixed(1)}`; }
document.addEventListener('visibilitychange', () => { if (document.hidden) son.c?.suspend(); else son.c?.resume(); });
$('#ajustes').onclick = () => { const a = $('#panel').hidden; $('#panel').hidden = !a; $('#ajustes').setAttribute('aria-expanded', a); };
$('#son').onclick = e => { son.abre(); e.currentTarget.setAttribute('aria-pressed', son.calla()); }; $('#nueva').onclick = () => { if (estado == 'juega') { sueltaPinza(); estado = 'cambia'; meta = TOPE; tE = 0; } };
$('#mic').onclick = async e => { const b = e.currentTarget; son.abre(); try { await micro(); b.setAttribute('aria-pressed', !!oido); $('#aviso').textContent = oido ? 'Sopla cerca del micrófono. No se graba nada.' : ''; } catch { $('#aviso').textContent = 'No hay permiso para el micrófono. Sopla con el botón.'; } };
if (!navigator.mediaDevices?.getUserMedia) $('#mic').hidden = true;
if (!tactil) $('#teclas').hidden = false;
// Para las pruebas: vidrio.haz(segundos, t => ({ w, soplo, meta, pin: ['pinza', X, tirón] })) adelanta el tiempo y dibuja el último cuadro
window.vidrio = {
  get v() { return v; }, get estado() { return estado; }, get vista() { return vista; }, get giro() { return th; }, get reloj() { return t; }, gira(x) { w = x; }, estante, enLienzo, sol(a) { solA = a; }, color(c, h) { color = c; hilos = h; }, donde(X) { return enLienzo(v.punto(X < 0 ? v.x[N] : X, th, p).c); },
  haz(s, f) { for (let i = 0; i < s * 60; i++) { const o = f?.(i / 60, v) || {}; if (o.w != null) w = o.w; sopla = !!o.soplo; if (o.meta != null) meta = o.meta; if (o.pin && !v.pin && estado == 'juega') v.agarra(o.pin[0], o.pin[0] == 'paleta' ? N : v.x.findIndex(x => x > o.pin[1])); if (v.pin) if (o.pin) v.pin.d = o.pin[2] || 0; else if (!pin && f) v.suelta(); vida(1 / 60); } sopla = false; pinta.mide(); dibuja(); return { T: v.media | 0, R: +Math.max(...v.r).toFixed(3), L: +v.x[N].toFixed(2), h: +v.hMin.toFixed(4), estado, vista, p: +p.toFixed(2), frase: dicho }; }
};
document.body.classList.add('lista'); if (para) dibuja(); else requestAnimationFrame(bucle);
