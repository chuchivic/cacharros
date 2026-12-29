import { Vidrio, N } from './fisica.js';
import { Pinta } from './pinta.js';
import { Sonido } from './sonido.js';
const $ = s => document.querySelector(s), lim = (v, a, b) => v < a ? a : v > b ? b : v, q = new URLSearchParams(location.search), lienzo = $('#escena'), tactil = matchMedia('(pointer:coarse)').matches;
let pinta; try { pinta = new Pinta(lienzo, q.has('q') ? +q.get('q') : 1); } catch (e) { console.error(e); $('#no').textContent = 'Este navegador no puede dibujar el vidrio. Prueba con otro más nuevo.'; $('#no').hidden = false; throw e; }
const son = new Sonido, TOPE = 1.18;
// Cuánto se come el vidrio de cada color. Con hilos: cuántos, cuánto se retuercen, cómo de finos y cuánto color hay entre ellos
const COLORES = [[8, 3, .3], [.3, 2.6, 9], [6.5, .7, 3.6], [.5, 7, 5], [1.8, 5.5, .8], [5, 1, .8]], HILOS = [[7, 14, .55, .25], [12, 0, .5, .3], [5, -22, .6, .2], [16, 9, .62, .35], [3, 30, .5, .15]];
let v = new Vidrio, p = TOPE, meta = 0, w = 3, th = 0, t = 0, soplo = 0, sopla = false, estado = 'sale', tE = 0, cae = 0, vCae = 0, dedo = null, usado = { gira: 0, sopla: 0, horno: 0 }, color, hilos, ultimo = -1;
const cascos = { n: 0, d: new Float32Array(260 * 8), v: [] };
function pieza() { let c; do c = Math.random() * COLORES.length | 0; while (c == ultimo); ultimo = c; color = COLORES[c]; hilos = HILOS[Math.random() * HILOS.length | 0]; }
function nueva() { v = new Vidrio; pieza(); p = TOPE; meta = 0; w = 3; cae = vCae = 0; estado = 'sale'; tE = 0; $('#otra').hidden = true; }
pieza();

// ---------- el dedo: a lo alto gira la caña, a lo largo la empuja ----------
lienzo.addEventListener('pointerdown', e => { son.abre(); if (dedo) return; try { lienzo.setPointerCapture(e.pointerId); } catch { } dedo = { id: e.pointerId, x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, sx: 0, sy: 0, t0: performance.now(), t: performance.now(), w: 0, l: 0 }; });
lienzo.addEventListener('pointermove', e => {
  if (e.pointerId != dedo?.id) return; const dx = e.clientX - dedo.x, dy = e.clientY - dedo.y, T = performance.now(), dt = Math.max(4, T - dedo.t) / 1000, u = Math.min(lienzo.clientWidth, lienzo.clientHeight) / 390; dedo.x = e.clientX; dedo.y = e.clientY; dedo.t = T; dedo.l += Math.abs(dx) + Math.abs(dy);
  dedo.sx = dedo.sx * .8 + Math.abs(dx); dedo.sy = dedo.sy * .8 + Math.abs(dy); const r = dedo.sx / (dedo.sx + dedo.sy + .01), kx = lim((r - .45) * 5, 0, 1), ky = lim((.6 - r) * 5, 0, 1);
  if (estado != 'juega') return; meta = lim(meta + dx * kx * .0052 / Math.max(.6, u), 0, TOPE); if (meta > .7) usado.horno = 1; const g = dy * ky * .019 / Math.max(.6, u); dedo.g = (dedo.g || 0) + g; dedo.w = dedo.w * .6 + g / dt * .4; usado.gira += Math.abs(g);
});
const suelta = e => { if (e.pointerId != dedo?.id) return; if (e.type == 'pointerup' && dedo.l < 9 && performance.now() - dedo.t0 < 350) toca(e); else if (performance.now() - dedo.t > 90) dedo.w = 0; if (Math.abs(dedo.w) > .5) w = lim(dedo.w, -17, 17); dedo = null; };
lienzo.addEventListener('pointerup', suelta); lienzo.addEventListener('pointercancel', suelta);
function toca(e) { const c = pinta.enPantalla(v.centro(th, p)), b = lienzo.getBoundingClientRect(), dx = e.clientX - b.left - c[0] * b.width, dy = e.clientY - b.top - (1 - c[1]) * b.height, R = Math.max(...v.r); if (estado == 'juega' && Math.hypot(dx, dy) < R * pinta.cam.L[1] / c[2] * b.height * .5 + 14) son.toque(R, v.h[N * .7 | 0], lim((680 - v.media) / 160, 0, 1)); }
const bS = $('#sopla'), pon = s => e => { if (s) { e.preventDefault(); son.abre(); if (e.pointerId != null) try { bS.setPointerCapture(e.pointerId); } catch { } } sopla = s; bS.classList.toggle('llena', s); };
bS.addEventListener('pointerdown', pon(true)); for (const n of ['pointerup', 'pointercancel', 'lostpointercapture', 'blur']) bS.addEventListener(n, pon(false)); bS.addEventListener('contextmenu', e => e.preventDefault());
const teclas = new Set; addEventListener('keydown', e => { if (e.target.closest?.('button,input') && e.target != bS) return; if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) { e.preventDefault(); son.abre(); teclas.add(e.key); } });
addEventListener('keyup', e => teclas.delete(e.key)); addEventListener('blur', () => { teclas.clear(); sopla = false; });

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
  if (estado == 'roto') return; const T = v.media, c = v.centro(th, 0), caida = -c[1] / Math.max(.1, Math.hypot(c[0], c[1]));
  if (estado == 'sale') return frase('Vidrio recién cogido del horno.');
  if (T > 960 && (caida > .5 || v.rCuello < .07)) frase('¡Que se cae! Dale vueltas.');
  else if (usado.gira < 6) frase('Dale vueltas, o se descuelga: arrastra arriba o abajo.');
  else if (T > 900 && v.hMin < .021 && soplo > .1) frase('Está muy fina. Con cuidado.');
  else if (T > 930 && usado.sopla < 1.2) frase('Ahora sopla, sin dejar de girarla.');
  else if (T < 880 && T > 640 && !usado.horno) frase('Se endurece. Empújala al horno, a la derecha.');
  else if (T < 640) frase('Ya es vidrio. Tócala, a ver cómo suena.');
  else if (T < 820) frase(p > .6 ? 'Espera a que se ponga naranja.' : 'Se endurece. Al horno, o déjala enfriar.');
  else frase(p > .6 ? 'Que no pare de girar.' : 'Gira y sopla.');
}

function rompe() {
  const c = v.centro(th, p), T = v.media; estado = 'roto'; tE = 0;
  if (v.roto == 'cae') { vCae = 0; son.golpe(300, .2, .2); tF = 0; frase('Se ha caído.'); return; }
  son.estalla(); tF = 0; frase('Era demasiado fina.'); cascos.n = 240; cascos.v = [];
  for (let i = 0; i < 240; i++) { const j = 10 + (N - 11) * Math.random() | 0, a = Math.random() * 6.283, k = v.r[j] + .02, y = Math.cos(a), z = Math.sin(a), n = v.nx[j], s = .7 + Math.random() * 1.6; cascos.v.push([(n + (Math.random() - .5) * .7) * s, y * s + .5, z * s, (Math.random() - .5) * 18, (Math.random() - .5) * 14]); cascos.d.set([v.x[j] + p, y * k + c[1] * .6, z * k, T, .015 + .05 * Math.random() ** 2, a, a, 0], i * 8); }
}
function vida(dt) {
  t += dt; tE += dt; tF -= dt; const kY = (teclas.has('ArrowDown') ? 1 : 0) - (teclas.has('ArrowUp') ? 1 : 0), kX = (teclas.has('ArrowRight') ? 1 : 0) - (teclas.has('ArrowLeft') ? 1 : 0);
  if (estado == 'juega') { if (kX) { meta = lim(meta + kX * dt * .8, 0, TOPE); if (meta > .7) usado.horno = 1; } if (kY) { w += (kY * 6 - w) * Math.min(1, dt * 4); usado.gira += dt * 5; } }
  // Con el dedo encima la caña va con él; suelta, sigue sola un rato
  let W = w; if (dedo && estado == 'juega' && dedo.g != null) { const g = lim(dedo.g, -.6, .6) * Math.min(1, dt * 22); dedo.g -= g; W = g / dt; w = W; } else if (!kY) w *= Math.exp(-dt / 2.6) * (Math.abs(w) < .25 ? .9 : 1); if (estado == 'sale') W = w = 3;
  th += W * dt; p += (meta - p) * Math.min(1, dt * (estado == 'sale' ? 1.5 : 7)); if (estado == 'sale' && p < .06) { estado = 'juega'; tE = 0; }
  const s = estado == 'juega' ? Math.max(sopla || teclas.has(' ') ? 1 : 0, mic(dt)) : 0; soplo += (s - soplo) * Math.min(1, dt * 7); if (s) usado.sopla += dt;
  if (estado == 'roto') {
    if (v.roto == 'cae') { vCae += dt * 7; const a = cae; cae += vCae * dt; if (a < 2.2 && cae >= 2.2) son.plof(); }
    for (let i = 0; i < cascos.n; i++) { const u = cascos.v[i], b = i * 8, d = cascos.d; u[1] -= 5 * dt; for (let j = 0; j < 3; j++) { u[j] *= 1 - dt * .7; d[b + j] += u[j] * dt; } d[b + 3] = Math.max(300, d[b + 3] - dt * 260); d[b + 5] += u[3] * dt; d[b + 6] += u[4] * dt; }
    if (tE > 1.1) meta = TOPE; if (tE > 2.9) { cascos.n = 0; nueva(); }
  } else { v.paso(dt, { w: W, th, soplo, p }); if (v.roto) rompe(); }
  $('#otra').hidden = !(estado == 'juega' && v.media < 760); son.ambiente(t, p / TOPE, soplo, W, lim(1 - v.hMin / .08, 0, 1)); guia(); bS.style.setProperty('--b', soplo.toFixed(2));
}
function dibuja() {
  const k = Math.max(0, (v.media - 545) / 600), c = v.centro(th, p), i = k ** 2.4 * 2.9, ho = 1 + .05 * Math.sin(t * 9) * Math.sin(t * 3.1), roto = estado == 'roto', q = roto ? (v.roto == 'cae' ? 1 : 0) : 1; if (roto) c[1] -= cae;
  pinta.cuadro({ vidrio: v, p, th, t, hay: !(roto && v.roto == 'revienta') && cae < 6, cae, luz: c, color: [i * q, i * q * (.04 + .135 * k * k), i * q * .02], tinte: color, hilos, fuego: ho, cascos });
}
let ta = 0, lento = 0, cuadros = 0, fps = 60; const para = q.has('para');
function bucle(T) { requestAnimationFrame(bucle); const d = (T - ta) / 1000; ta = T; if (d <= 0 || d > .5) return; pinta.mide(); vida(Math.min(d, .04)); dibuja(); fps += (1 / d - fps) * .05; if (++cuadros > 50) { lento = fps < 40 ? lento + d : 0; if (lento > 1.2 && pinta.escala > .5) { pinta.escala *= .82; lento = 0; cuadros = 0; fps = 60; } } if (q.has('fps')) $('#fps').textContent = `${fps.toFixed(0)} fps · ${lienzo.width}×${lienzo.height} · ${v.media.toFixed(0)} °C · ${(v.hMin * 100).toFixed(1)}`; }
document.addEventListener('visibilitychange', () => { if (document.hidden) son.c?.suspend(); else son.c?.resume(); });
$('#ajustes').onclick = () => { const a = $('#panel').hidden; $('#panel').hidden = !a; $('#ajustes').setAttribute('aria-expanded', a); };
$('#son').onclick = e => { son.abre(); e.currentTarget.setAttribute('aria-pressed', son.calla()); }; $('#otra').onclick = $('#nueva').onclick = () => { if (estado == 'juega') { estado = 'cambia'; meta = TOPE; tE = 0; setTimeout(nueva, 700); } };
$('#mic').onclick = async e => { const b = e.currentTarget; son.abre(); try { await micro(); b.setAttribute('aria-pressed', !!oido); $('#aviso').textContent = oido ? 'Sopla cerca del micrófono. No se graba nada.' : ''; } catch { $('#aviso').textContent = 'No hay permiso para el micrófono. Sopla con el botón.'; } };
if (!navigator.mediaDevices?.getUserMedia) $('#mic').hidden = true;
if (!tactil) $('#teclas').hidden = false;
// Para las pruebas: vidrio.haz(segundos, t => ({ w, soplo, meta })) adelanta el tiempo y dibuja el último cuadro
window.vidrio = { get v() { return v; }, get estado() { return estado; }, color(c, h) { color = COLORES[c]; hilos = HILOS[h]; }, haz(s, f) { for (let i = 0; i < s * 60; i++) { const o = f?.(i / 60, v) || {}; if (o.w != null) w = o.w; sopla = !!o.soplo; if (o.meta != null) meta = o.meta; vida(1 / 60); } sopla = false; pinta.mide(); dibuja(); return { T: v.media, R: Math.max(...v.r), h: v.hMin, estado, p }; } };
document.body.classList.add('lista'); if (para) dibuja(); else requestAnimationFrame(bucle);
