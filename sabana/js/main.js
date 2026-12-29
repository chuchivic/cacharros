import { Sabana } from './sabana.js';
import { Cuerpo, Camara } from './cuerpo.js';
import { Maniqui, ALTO_VISTA } from './maniqui.js';
import { Dibujo } from './dibujo.js';
import { Sonido } from './sonido.js';

const $ = s => document.querySelector(s), Q = new URLSearchParams(location.search), lienzo = $('#escena'), lim = (v, a, b) => v < a ? a : v > b ? b : v, azar = (a, b) => a + Math.random() * (b - a);
// Calidad: puntos de lado de la malla, cuántas veces se alisa al dibujar y puntos de pantalla por píxel
const NIVELES = [[30, 2, 1], [36, 3, 1.15], [42, 3, 1.5], [50, 3, 1.75], [58, 3, 2]], tactil = matchMedia('(pointer:coarse)').matches;
let nivel = Q.has('nivel') ? lim(+Q.get('nivel') | 0, 0, 4) : tactil ? 2 : 3; const fijo = Q.has('nivel');

let D; try { D = new Dibujo(lienzo); } catch (e) { console.error(e); $('#intro').innerHTML = '<p>Este navegador no puede con la sábana: le falta WebGL 2.</p>'; throw e; }
const C = new Cuerpo(), M = new Maniqui(), cam = new Camara(), son = new Sonido(), gotas = { n: 0, datos: new Float32Array(700 * 8), v: [] };
let tela = new Sabana(NIVELES[nivel][0], (u, v) => [u, 9, v]), modo = 'maniqui', jugando = false, estado = 'espera', tE = 0, T = 0, ojos = 0, tapa = 0, soploT = 9, veces = 0;
let noche = 0, quiereNoche = false, conOjos = true, foco = [0, .1], focoMano = 0, luz = null, tLuz = 0, cuboT = -1, foto = false, alto = ALTO_VISTA, fuerza = 0, pausaMano = 0;
const dedos = new Map(), pasa = e => { estado = e; tE = 0; };

// ---------- frases ----------
let relojFrase = 0; const di = (t, ms = 5000) => { const f = $('#frase'); f.textContent = t; f.classList.add('ve'); clearTimeout(relojFrase); relojFrase = setTimeout(() => f.classList.remove('ve'), ms); };
const FRASES = () => modo == 'camara' ? ['Quítatela de un manotazo, o tira de ella con el dedo', cam.micro ? 'Sopla al micro y se hincha' : 'Levanta los brazos: ¡buuu!', 'Prueba con un cubo de agua', 'En Ajustes puedes apagar la luz'] : ['Tira de la sábana con el dedo', cam.micro ? 'Sopla al micro y se hincha' : 'Dale un tirón rápido y sale volando', 'Prueba con un cubo de agua', 'En Ajustes puedes apagar la luz'];

// ---------- la sábana cae, se queda y se va ----------
function tira() { const x = C.cabeza?.[0] || 0; tela.lanza(x + azar(-.03, .03), Math.max(alto / 2 + .16, (C.cabeza?.[1] || 0) + .4), .02); pasa('cae'); son.vuelo(); if (jugando && modo == 'camara') $('#frase').classList.remove('ve'); }
function historia(dt) {
  tE += dt; const c = C.cabeza, hay = C.hay; tapa = hay && estado != 'espera' ? tela.tapa(c) : 0; const cogida = tela.agarres.size > 0;
  if (estado == 'espera') { if (hay && tE > .35) tira(); }
  else if (estado == 'cae') { if (tapa > .5 && !tela.dado) { tela.dado = true; son.cae(); if (jugando) navigator.vibrate?.(18); } if (tE > .7 && tapa > .7 || tE > 2.6) { tela.dado = false; pasa(tapa > .4 ? 'puesta' : 'fuera'); pausaMano = 1.2; if (jugando) { const f = FRASES(); if (veces < f.length) di(f[veces]); } } }
  else if (estado == 'puesta') { if (tapa > .3 || cogida || soploT < 1.6 && encima(c)) tE = Math.min(tE, 0); if (!hay || tE > .4) seVa(); }
  else if (estado == 'fuera') { tela.roza = .02; if (tE > 1.3) tela.hueca = true; let y = -9; for (let p = 1; p < tela.N * 3; p += 9) if (tela.x[p] > y) y = tela.x[p]; if (!cogida && (y < -alto / 2 - .05 && tE > .9 || tE > 2.8)) { for (let p = 1; p < tela.N * 3; p += 3) tela.x[p] = 9; tela.v.fill(0); pasa('espera'); } }
  const abre = conOjos && estado == 'puesta' && tapa > .72 && soploT > .5; ojos += ((abre ? 1 : 0) - ojos) * Math.min(1, dt * (abre ? 5 : 16));
}
// Soplando puede flotar un rato encima de ti sin taparte: mientras le quede tela sobre la cabeza, no se ha ido
function encima(c) { if (!c) return false; let n = 0; for (let p = 0; p < tela.N * 3; p += 9) if (tela.x[p + 1] > c[1] && Math.abs(tela.x[p] - c[0]) < .3) n++; return n > 12; }
const seVa = () => { veces++; tela.roza = .02; pasa('fuera'); };
function pega(p, v, fuerte) { tela.manotazo(p, v, fuerte); if (fuerte) { son.latigazo(); navigator.vibrate?.(35); if (estado == 'puesta' || estado == 'cae') seVa(); } }
// Manotazos de verdad: una mano rápida que pasa por donde hay tela
function manos(dt) {
  pausaMano -= dt; fuerza = Math.max(0, fuerza - dt * .12); if (modo != 'camara' || estado != 'puesta' || pausaMano > 0) return;
  for (const m of C.manos) {
    if (!m.on) continue; const s = Math.hypot(m.v[0], m.v[1] * .65); if (s < 1.9) continue; // levantar los brazos para asustar no cuenta
    let cerca = 9; const x = tela.x; for (let p = 0; p < tela.N * 3; p += 9) { const d = (x[p] - m.p[0]) ** 2 + (x[p + 1] - m.p[1]) ** 2; if (d < cerca) cerca = d; } if (cerca > .02) continue;
    fuerza += (s - 1.6) * dt; if (fuerza > .1) { datos.golpe = [m.p, m.v].flat().map(v => +v.toFixed(2)); pega(m.p, [m.v[0], m.v[1], .5], true); fuerza = 0; pausaMano = 1; return; }
  }
}

// ---------- agua ----------
function gota(x, y, z, vx, vy, vz, r, vida) { if (gotas.v.length < 700) gotas.v.push({ x, y, z, vx, vy, vz, r, vida, dado: false }); }
function cubo() { if (cuboT >= 0) return; cuboT = 0; son.cubo(); navigator.vibrate?.([20, 200, 90]); const x = C.cabeza?.[0] || 0, y = alto / 2; for (let i = 0; i < 520; i++) { const a = azar(0, 6.28), r = Math.sqrt(Math.random()) * .27; gota(x + Math.cos(a) * r, y + azar(.02, .5), .1 + Math.sin(a) * r * .8, azar(-.35, .35), azar(-2.6, -1.4), azar(-.2, .5), azar(.003, .0105), azar(1.2, 2.2)); } }
function agua(dt) {
  if (cuboT >= 0) { cuboT += dt; const c = C.cabeza || [0, .1, 0]; if (cuboT > .16) { const y = c[1] + .15 - (cuboT - .16) * 1.3; tela.empapa(c[0], y, .44, dt * 5.5); if (cuboT < .5) for (let p = 1; p < tela.N * 3; p += 3) if (Math.abs(tela.x[p - 1] - c[0]) < .3) tela.v[p] -= dt * 9; } if (cuboT > 1) cuboT = -1; }
  const S = C.silueta, V = gotas.v, moja = tela.agua || 0; if (moja > .08 && estado != 'espera' && Math.random() < dt * 34 * moja) { const k = Math.random() * tela.N | 0, p = k * 3; if (tela.mojado[k] > .3 && tela.nor && tela.x[p + 2] > 0) { gota(tela.x[p], tela.x[p + 1], tela.x[p + 2] + .012, 0, -.1, 0, azar(.0022, .0042), 1.4); if (Math.random() < .12) son.gota(); } }
  let n = 0; for (const g of V) {
    g.vida -= dt; g.vy -= 8.6 * dt; g.x += g.vx * dt; g.y += g.vy * dt; g.z += g.vz * dt; if (g.vida <= 0 || g.y < -alto / 2 - .1) continue;
    if (!g.dado && S && g.z < .16) { const i = (g.x - S.x0) / S.paso | 0, j = (S.y0 - g.y) / S.paso | 0; if (i >= 0 && j >= 0 && i < S.w && j < S.h && S.d[j * S.w + i] > -.012) { g.dado = true; const l = Math.sign(g.x - (C.cabeza?.[0] || 0)) || 1; g.vx = l * azar(.1, 1.5); g.vz = azar(.1, 1.1); g.vy = azar(.1, 1.7); g.r *= .62; g.vida = Math.min(g.vida, .8); } }
    V[n++] = g; }
  V.length = n; const d = gotas.datos; V.forEach((g, i) => d.set([g.x, g.y, g.z, g.r, g.vx, g.vy, g.vz, Math.min(1, g.vida * 4)], i * 8)); gotas.n = n;
}

// ---------- soplar ----------
let oido = null, graves = null, soplaT = 0, boton = 0;
function escucha(flujo) { if (!son.c || !flujo.getAudioTracks().length) return; oido = son.c.createAnalyser(); oido.fftSize = 1024; oido.smoothingTimeConstant = .5; son.c.createMediaStreamSource(flujo).connect(oido); graves = new Uint8Array(oido.frequencyBinCount); cam.micro = true; }
function soplido(dt) { // un soplido es grave, fuerte y sostenido
  boton = Math.max(0, boton - dt); let s = boton > 0 ? Math.min(1, boton * 2.2) : 0;
  if (oido) { oido.getByteFrequencyData(graves); const n = Math.ceil(350 / (son.c.sampleRate / 1024)); let b = 0; for (let i = 1; i <= n; i++) b += graves[i]; b /= n * 255; soplaT = b > .62 ? soplaT + dt : 0; if (soplaT > .12) s = Math.max(s, lim((b - .5) * 2.8, .4, 1)); }
  return s;
}

// ---------- el dedo ----------
const vel = d => { const h = d.h, a = h[0], b = h[h.length - 1], t = (b[2] - a[2]) / 1000; return t > .01 ? [(b[0] - a[0]) / t, (b[1] - a[1]) / t] : [0, 0]; };
lienzo.addEventListener('pointerdown', e => {
  son.abre(); lienzo.setPointerCapture(e.pointerId); const p = D.aMetros(e.clientX, e.clientY), d = { h: [[...p.slice(0, 2), e.timeStamp]], coge: false }; dedos.set(e.pointerId, d);
  if (estado == 'espera') { M.dedo = p; return; } const i = tela.apunta(D.aPantalla(tela), e.clientX, e.clientY);
  if (i && estado != 'fuera') { d.coge = true; d.z = i.p[2]; d.p0 = i.p; tela.agarra(e.pointerId, i.p, .055, i.k); son.golpe(1900, .9, .09, .18); } else M.dedo = p;
  foco = p; focoMano = 6;
});
lienzo.addEventListener('pointermove', e => {
  const d = dedos.get(e.pointerId); if (!d) { return; } const p = D.aMetros(e.clientX, e.clientY, d.z || 0); d.h.push([p[0], p[1], e.timeStamp]); while (d.h.length > 2 && e.timeStamp - d.h[0][2] > 90) d.h.shift(); foco = p; focoMano = 6;
  if (d.coge) { const g = tela.agarres.get(e.pointerId); if (!g) return; const l = Math.hypot(p[0] - d.p0[0], p[1] - d.p0[1]); g.meta = [p[0], p[1], d.z + Math.min(.14, l * .4)]; if (l > .22) tela.roza = .3; } else M.dedo = p;
});
const alza = e => { const d = dedos.get(e.pointerId); if (!d) return; dedos.delete(e.pointerId); M.dedo = null; if (!d.coge) return; tela.suelta(e.pointerId); const v = vel(d), s = Math.hypot(...v), u = d.h[d.h.length - 1]; if (estado == 'fuera') return; tela.roza = 1; if (e.type == 'pointerup' && s > 1.25) pega([u[0], u[1], d.z], [v[0], v[1], .3], true); };
lienzo.addEventListener('pointerup', alza); lienzo.addEventListener('pointercancel', alza); lienzo.addEventListener('contextmenu', e => e.preventDefault());

// ---------- mandos ----------
const marca = (id, f) => { $(id).onclick = () => { son.abre(); $(id).setAttribute('aria-pressed', !!f()); }; };
$('#bCubo').onclick = () => { son.abre(); cubo(); }; $('#bFoto').onclick = () => { foto = true; son.clic(); };
$('#bAjustes').onclick = () => { const m = $('#mas'); m.hidden = !m.hidden; $('#bAjustes').setAttribute('aria-expanded', !m.hidden); };
marca('#bNoche', () => { quiereNoche = !quiereNoche; son.clic(); if (quiereNoche) di('Mueve la linterna con el dedo', 4000); return quiereNoche; });
$('#bSopla').onclick = () => { son.abre(); boton = 1.7; }; marca('#bOjos', () => conOjos = !conOjos); marca('#bSonido', () => { son.calla(son.on); return son.on; });
$('#bGira').onclick = async () => { const antes = cam.lado; cam.lado = antes == 'user' ? 'environment' : 'user'; try { await cam.abre(await pide(false)); } catch { cam.lado = antes; try { await cam.abre(await pide(false)); } catch { alManiqui('La cámara no contesta. Sigue con el maniquí.'); } } };
// En el móvil se pide 4:3, que es el sensor entero: en 16:9 llega recortada
const pide = audio => navigator.mediaDevices.getUserMedia({ video: { facingMode: cam.lado, width: { ideal: 1280 }, height: { ideal: tactil ? 960 : 720 } }, audio: audio && { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
async function micro() { try { escucha(await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } })); } catch { } }
function empieza() { jugando = true; $('#intro').hidden = true; $('#barra').hidden = false; document.body.classList.add('juega'); navigator.wakeLock?.request('screen').catch(() => { }); }
function alManiqui(frase) { modo = 'maniqui'; $('#bGira').hidden = true; cam.on = false; if (frase) di(frase); }
$('#conCamara').onclick = async () => {
  const b = $('#conCamara'); if (b.disabled) return; b.disabled = true; son.abre(); b.textContent = 'Abriendo la cámara…'; const lista = cam.prepara();
  try {
    if (!navigator.mediaDevices?.getUserMedia) throw Error('sin cámara'); let f; try { f = await pide(true); escucha(f); } catch { f = await pide(false); }
    await cam.abre(f); b.textContent = 'Preparando la sábana…'; await lista; C.quita(); tela.x.fill(9); tela.v.fill(0); pasa('espera'); modo = 'camara'; $('#bGira').hidden = false; f.getVideoTracks()[0].addEventListener('ended', () => modo == 'camara' && alManiqui('Se ha cortado la cámara. Sigue con el maniquí.')); empieza(); di('Ponte delante. Con la cara me vale', 4000);
  } catch (e) { console.warn(e); cam.flujo?.getTracks().forEach(t => t.stop()); cam.on = false; empieza(); alManiqui('Sin cámara: hoy el fantasma es el maniquí'); }
};
$('#conManiqui').onclick = () => { son.abre(); empieza(); alManiqui(); di(FRASES()[0]); micro(); };
document.addEventListener('visibilitychange', () => son.c?.[document.hidden ? 'suspend' : 'resume']());

function guarda() { lienzo.toBlob(async b => { if (!b) return; $('#flas').classList.remove('ya'); void $('#flas').offsetWidth; $('#flas').classList.add('ya'); const f = new File([b], 'sabana-fantasma.jpg', { type: 'image/jpeg' });
  if (tactil && navigator.canShare?.({ files: [f] })) { try { await navigator.share({ files: [f] }); return; } catch (e) { if (e.name == 'AbortError') return; } } const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = f.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); }, 'image/jpeg', .92); }

// ---------- bucle ----------
let antes = 0, lentos = 0, cuenta = 0, suma = 0; const datos = window.__sabana = { C, cam, get tela() { return tela; }, get estado() { return estado; }, get nivel() { return nivel; }, get tapa() { return tapa; }, get fps() { return datos.f; }, gotas, get veces() { return veces; } };
function calidad(ms) { cuenta++; suma += ms; if (cuenta < 100) return; const m = suma / cuenta; datos.f = 1000 / m; cuenta = suma = 0; if (fijo || !nivel || document.hidden) return; lentos = m > 19.5 ? lentos + 1 : 0; if (lentos >= 2) { lentos = 0; nivel--; if (!tela.agarres.size) cambiaMalla(); } }
function cambiaMalla() { const n = NIVELES[nivel][0]; if (tela.lado == n) return; const t = tela; tela = Sabana.desde(t, n); tela.roza = t.roza; tela.hueca = t.hueca; tela.dado = t.dado; tela.agua = t.agua; }
function bucle(ahora) {
  requestAnimationFrame(bucle); const real = ahora - antes; if (antes) calidad(Math.min(200, real)); const dt = lim(real / 1000, .001, .034); antes = ahora; T += dt;
  const W = lienzo.clientWidth, H = lienzo.clientHeight; if (!W || !H) return; if (!tela.agarres.size) cambiaMalla(); D.mide(Math.min(devicePixelRatio || 1, NIVELES[nivel][2]));
  if (modo == 'camara') { cam.encuadra(W, H, dt); cam.mira(ahora); cam.cuerpo(C, dt, ahora); alto = cam.alto || ALTO_VISTA; } else { M.cuerpo(C, dt, W / H); alto = ALTO_VISTA; }
  historia(dt); manos(dt); const s = soplido(dt); soploT = s > .05 ? 0 : soploT + dt; if (estado != 'espera') tela.mueve(dt, C, { soplo: estado == 'fuera' ? 0 : s, brisa: .1, t: T }); agua(dt);
  noche += ((quiereNoche ? 1 : 0) - noche) * Math.min(1, dt * 5); focoMano -= dt; if (focoMano < 0) { const c = C.cabeza || [0, .1], q = [c[0] + .11 * Math.sin(T * .8), c[1] - .1 + .09 * Math.sin(T * 1.13)]; for (let i = 0; i < 2; i++) foco[i] += (q[i] - foco[i]) * Math.min(1, dt * 2); }
  if (modo == 'camara' && cam.video.readyState > 1) { if (!luz || (tLuz -= dt) < 0) { tLuz = .25; const S = C.silueta, n = cam.mideLuz(S && { d: S.d, w: S.w, h: S.h, cx: C.cabeza[0] / (cam.esc * cam.asp) + .5 }), a = luz && luz.cam ? .3 : 1; luz = a == 1 ? { ...n, cam: true } : Object.assign(luz, Object.fromEntries(Object.entries(n).map(([k, v]) => [k, Array.isArray(v) ? v.map((q, i) => luz[k][i] + (q - luz[k][i]) * a) : luz[k] + (v - luz[k]) * a]))); } } else luz = M.luz;
  const v = cam.video, camara = modo == 'camara' && v.readyState > 1;
  D.pinta({ fuente: camara ? v : M.fondo, fw: camara ? v.videoWidth : 720, fh: camara ? v.videoHeight : 1080, espejo: camara && cam.espejo, cubre: camara && cam.cubre, baja: cam.baja, alto, luz, noche, foco, ojos, cuerpo: C, tela, gotas, mad: modo != 'camara', t: T, S: NIVELES[nivel][1] });
  if (foto) { foto = false; guarda(); } son.ambiente(dt, T, quiereNoche, estado == 'espera' ? 0 : tela.meneo(), tela.agarres.size, boton > 0 ? s : 0, tela.agua || 0);
}
document.body.classList.add('lista'); requestAnimationFrame(bucle);
