import { Escena, PALMA } from './escena.js';
import { Marioneta, HILOS, ALTO } from './marioneta.js';
import { Rastreador } from './rastreador.js';
import { Mano, Calibra } from './mano.js';
import { Guante, manoDibujada } from './guante.js';
import { SinCamara } from './sincamara.js';
import { Titulo } from './titulo.js';
import { clamp, mix, suave, hacia } from './util.js';
const $ = i => document.getElementById(i), Q = new URLSearchParams(location.search), guarda = { lee: k => { try { return JSON.parse(localStorage.getItem('hilos.' + k)); } catch { return null; } }, pon: (k, v) => { try { localStorage.setItem('hilos.' + k, JSON.stringify(v)); } catch { } } };
const esc = new Escena($('lienzo')); esc.mide(innerWidth, innerHeight, 1); const enX = () => esc.w / esc.h > 1.25 ? esc.mx * .5 : -.26, mu = new Marioneta(undefined, enX()), guante = new Guante(), dibujo = new Guante(), mano = new Mano(), ras = new Rastreador(), sin = new SinCamara($('lienzo'), esc, () => mu), titulo = new Titulo($('titulo')); esc.viste(mu);
const S = window.hilos = { esc, mu, mano, ras, sin, guante, fase: 'portada', fps: 60, tFis: 0, tDib: 0, video: $('cam'), Q };
let tapa = 0, abre = 1, modo = 'demo', cal = null, nivelada = null, dpr = 1, destreza = guarda.lee('destreza') || 0, ayuda = guarda.lee('ayuda') || 'sola', aviso = 0, alfaM = 0;
const seVe = ms => performance.now() - S.visto < Math.max(ms, 3 * (S.cada || 40));      // en aparatos lentos las lecturas llegan más separadas
const fase = f => { S.fase = f; document.body.dataset.fase = f; };
{ const c = guarda.lee('calibracion'); if (c?.k0 && c.L) { Object.assign(mano.cal, c); if (c.R) { mano.sep.R = c.R; mano.sep.pon(); } } }

function mide() { const w = innerWidth, h = innerHeight, tope = +Q.get('dpr') || [1, 1.4, 2][esc.nivel]; dpr = Math.min(devicePixelRatio || 1, tope); tapa = w / h > 1.25 ? 0 : $('portada').offsetHeight - 96; esc.mide(w, h, dpr, tapa * abre); }
addEventListener('resize', mide); mide(); document.fonts?.ready.then(mide);

// ——— Con la cámara ———
ras.al = (m, t, cinta) => {
  const asp = cinta.width / cinta.height; let h = null, d = 1e9; for (const x of m.hands) { const cx = 1 - (x.l[0][0] + x.l[9][0]) / 2, cy = 1 - (x.l[0][1] + x.l[9][1]) / 2, q = mano.on && t - mano.t < 900 ? Math.hypot(cx * asp - mano.fx.x, cy - mano.fy.x) : 1 - x.score; if (q < d) { d = q; h = x; } }
  if (!h) return; if (mano.on && t - mano.t > 900) mano.olvida(); if (m.hands.length > 1 && mano.on && d > .5) return;
  mano.mide(h, t, asp, true); mano.asp = asp; guante.recorta(cinta, mano, true); { const y = performance.now(); if (S.visto) S.cada = mix(S.cada || 40, Math.min(500, y - S.visto), .2); S.visto = y; mano.margen = Math.max(280, Math.min(800, (ras.est.espera || 0) + 2.5 * S.cada)); } if (cal) cal.toma(); S.depura?.lectura(m, cinta);
};
ras.alFin = () => avisa('La cámara se ha desconectado.', 0, true);
function deCamara(dt, t) {
  const s = mano.lee(t, dt); if (!nivelada) nivelada = { y: s.y, ali: s.ali, cab: s.cab, gui: s.gui }; const n = nivelada, viva = s.viva;
  if (viva) { const len = 1 - suave(.05, .16, Math.abs(s.y - n.y)); n.y = hacia(n.y, s.y, dt, mix(9, 3.5, len)); n.ali = hacia(n.ali, clamp(s.ali, -35, 35), dt, 14); n.cab = hacia(n.cab, s.cab, dt, 8); n.gui = hacia(n.gui, s.gui, dt, 8); }      // el brazo se cansa y baja: el suelo de la función baja con él, despacio
  const zona = (v, z) => Math.sign(v) * Math.max(0, Math.abs(v) - z), k = PALMA / (s.esc || .18);
  // los hilos van de izquierda a derecha en el orden en que se ven los dedos: vale cualquiera de las dos manos
  const P = mano.P, inv = P[5][0] - P[17][0]; if (inv > .3 * s.esc) S.inv = true; else if (inv < -.3 * s.esc) S.inv = false; const tira = S.inv ? [...s.tira].reverse() : s.tira;
  return { x: clamp((s.x / mano.asp - .5) * 2.5 * esc.mx, -esc.mx, esc.mx), y: ALTO + clamp((s.y - n.y) * k * .95, -.34, .46), ali: clamp(zona(s.ali - n.ali, 3) * 1.05, -38, 38), cab: clamp(zona(s.cab - n.cab, 7) * 1.4, -30, 30), gui: clamp(zona(s.gui - n.gui, 10), -45, 45), tira: tira.map(v => clamp(v, 0, 1.05)), viva };
}

// ——— La demostración de la portada: la misma física, otra mano ———
const DEMO = [[1, 'Índice y anular, las rodillas'], [3, 'Índice y anular, las rodillas'], [1, 'Índice y anular, las rodillas'], [0, 'Pulgar y meñique, las manos'], [4, 'Pulgar y meñique, las manos'], [2, 'El corazón, la cabeza']];
function deDemo(t) { const p = 1.7, i = Math.floor(t / p) % DEMO.length, u = (t % p) / p, v = suave(.08, .34, u) * (1 - suave(.62, .9, u)), tira = [0, 0, 0, 0, 0]; tira[DEMO[i][0]] = v * (DEMO[i][0] === 2 ? .7 : .92) + (i === 3 || i === 4 ? .12 * Math.sin(t * 11) * v : 0); S.dedo = v > .15 ? DEMO[i][0] : -1; $('leyenda').textContent = DEMO[i][1]; return { x: enX() + .035 * Math.sin(t * .7), y: ALTO + .008 * Math.sin(t * 1.3), ali: 2.5 * Math.sin(t * .5), cab: 0, gui: 0, tira, viva: true }; }

// ——— Calibración: 5 segundos, mano abierta y mano cerrada ———
class Guia {
  constructor(d) { this.d = d; this.C = new Calibra(); this.paso = 'postura'; this.t = 0; this.bien = 0; this.v = 0; this.intento = 0; }
  toma() { if (this.paso === 'abierta' && this.t > .5) this.C.suma(0, mano); if (this.paso === 'cerrada' && this.t > 1.15) this.C.suma(1, mano); }
  avanza(dt) {
    this.t += dt; const viva = mano.on && seVe(350), y = viva ? mano.M.y[1] : 0; let tx = '', pg = 0;
    if (this.paso === 'postura') {
      const ab = viva && mano.uu.slice(1).reduce((a, b) => a + b, 0) / 4 < .4, bien = viva && y < -.55 && ab && mano.dorso > .1; this.bien = bien ? this.bien + dt : Math.max(0, this.bien - 2 * dt); tx = !viva ? 'Pon la mano en alto, con los dedos colgando y el dorso hacia la cámara.' : y > -.55 ? 'Deja caer los dedos hacia abajo.' : mano.dorso < .1 ? 'Gira la mano: el dorso hacia la cámara.' : mano.M.e2 > .42 ? 'Aléjate un poco.' : 'Así. No te muevas.'; this.v = 0;
      if (this.bien > .7) { this.pon('abierta'); this.C = new Calibra(); nivelada = null; }
    } else if (this.paso === 'abierta') { tx = 'Mano abierta, dedos sueltos.'; pg = this.t / 2.3 * .46; this.v = 0; if (!viva) this.pon('postura'); else if (this.t > 2.3 && (this.C.a.length > 5 || this.t > 5)) this.pon('cerrada'); }
    else if (this.paso === 'cerrada') { tx = 'Ahora ciérrala del todo.'; const ce = mano.uu.slice(1).reduce((a, b) => a + b, 0) / 4 > .45; if (ce) this.vista = true; if (!this.vista) { this.esp = (this.esp || 0) + dt; if (this.esp < 5) this.t = Math.min(this.t, 1.1); } pg = .46 + this.t / 2.7 * .54; this.v = suave(0, .5, this.t); if (this.t > 2.7 && (this.C.b.length > 5 || this.t > 5.5)) { const r = this.C.cierra(mano.cal); if (r.ok) { this.fin(true, r); return; } if (++this.intento > 1) { this.fin(false); return; } this.C = new Calibra(); this.pon('postura'); avisa('No he visto cerrarse la mano. Probamos otra vez.', 3.5); } }
    $('gtexto').textContent = tx; $('gbarra').style.transform = `scaleX(${clamp(pg)})`; this.va = hacia(this.va || 0, this.v, dt, .12); dibujo.papel(manoDibujada(Array(5).fill(this.va)), Array(5).fill(this.v > .5)); const g = $('gmano').getContext('2d'); g.clearRect(0, 0, 340, 380); g.drawImage(dibujo.c, 86, 86, 340, 380, 0, 0, 340, 380);
  }
  pon(p) { this.vista = false; this.esp = 0; this.paso = p; this.t = 0; this.bien = 0; }
  fin(ok, r) { cal = null; mano.base.fill(0); if (ok) guarda.pon('calibracion', { ...mano.cal, R: mano.sep.R }); nivelada = null; empieza(); if (!ok) avisa('Sigo con una mano media. Puedes calibrar otra vez cuando quieras.', 5); S.calibrada = r; }
}

// ——— Pistas: una cada vez, y solo hasta que sale ———
const PISTAS = [
  { id: 'rodilla', tx: () => modo === 'camara' ? 'Dobla el índice: sube una rodilla.' : tactil ? 'Arrastra hacia arriba el hilo de una rodilla.' : 'Pulsa S: sube una rodilla.', ya: () => max2(1, 3) > .5 },
  { id: 'otra', tx: () => modo === 'camara' ? 'Suéltalo y dobla el anular: la otra.' : tactil ? 'Suéltala y sube la otra.' : 'Suéltala y pulsa F: la otra.', ya: () => vistos.has(1) && vistos.has(3) },
  { id: 'anda', tx: () => modo === 'camara' ? 'Alterna los dos y lleva la mano hacia un lado. Así anda.' : tactil ? 'Alterna las rodillas mientras arrastras hacia un lado.' : 'Alterna S y F con una flecha pulsada. Así anda.', ya: () => mu.est.buenos >= 4 },
  { id: 'manos', tx: () => modo === 'camara' ? '¡Anda! Ahora saluda: el pulgar y el meñique mueven las manos.' : tactil ? '¡Anda! Ahora tira de una mano.' : '¡Anda! Con A y G mueves las manos.', ya: () => vistos.has(0) || vistos.has(4) },
  { id: 'cabeza', tx: () => modo === 'camara' ? 'Con el corazón levanta la cabeza. Sube la mano de golpe y saltará.' : tactil ? 'Arrastra el fondo de golpe hacia arriba y saltará.' : 'Con D levanta la cabeza. Con la flecha arriba, salta.', ya: () => vistos.has(2) || mu.mano.y > ALTO + .2 },
];
let iP = 0, tP = 0, tactil = matchMedia('(pointer:coarse)').matches; const vistos = new Set(), max2 = (a, b) => Math.max(mu.mano.tira[a], mu.mano.tira[b]);
function avisa(tx, seg = 4, error = false) { $('pista').textContent = tx; $('pista').classList.toggle('error', error); $('pista').classList.add('on'); aviso = seg || 1e9; }
function pistas(dt) {
  if (S.fase !== 'juego') return; mu.mano.tira.forEach((v, i) => v > .5 && vistos.add(i)); if (aviso > 0 && aviso < 1e8) { aviso -= dt; if (aviso <= 0) $('pista').classList.remove('on'); return; } if (aviso > 0) return;
  const p = PISTAS[iP]; if (!p) return; tP += dt; if (tP > .6 && tP - dt <= .6) { $('pista').textContent = p.tx(); $('pista').classList.remove('error'); $('pista').classList.add('on'); } if (tP > 1.4 && p.ya()) { iP++; tP = 0; $('pista').classList.remove('on'); } if (tP > 24) { tP = 0; $('pista').classList.remove('on'); }
}

// ——— Ayuda al equilibrio: baja sola según mejoras ———
function equilibrio(dt) { for (const e of mu.eventos.splice(0)) { if (e.tipo === 'paso' && S.fase === 'juego') { destreza = clamp(destreza + (e.bien ? .012 : -.004)); if (e.bien && mu.est.buenos % 5 === 0) guarda.pon('destreza', destreza); } S.depura?.evento(e); } const q = S.fase === 'portada' ? 1 : ayuda === 'no' ? 0 : mix(1, .3, suave(0, 1, destreza)); mu.ayuda = hacia(mu.ayuda, q, dt, .6); }
const rotulaAyuda = () => { $('bayuda').textContent = ayuda === 'no' ? 'Ayuda: no' : 'Ayuda: sí'; $('bayuda').setAttribute('aria-pressed', ayuda !== 'no'); };
$('bayuda').onclick = () => { ayuda = ayuda === 'no' ? 'sola' : 'no'; guarda.pon('ayuda', ayuda); rotulaAyuda(); avisa(ayuda === 'no' ? 'Ahora todo el equilibrio es cosa tuya.' : 'Te sujeto un poco, menos cuanto mejor lo hagas.', 3.5); }; rotulaAyuda();

// ——— Botones y fases ———
function empieza() { fase('juego'); $('guia').hidden = true; mu.agarre = 0; }
async function conCamara() {
  $('bcam').disabled = $('bcam2').disabled = true; $('fallo').hidden = true; const b = S.fase === 'portada' ? $('bcam') : $('bcam2'), tx = b.textContent; b.textContent = 'Pidiendo permiso…';
  try { await ras.camara($('cam')); b.textContent = 'Preparando…'; if (!ras.listo) await ras.carga(p => { b.textContent = `Preparando… ${Math.round(p * 100)} %`; }); modo = 'camara'; sin.on = false; document.body.dataset.modo = 'camara'; mano.olvida(); nivelada = null; calibra(); }
  catch (e) { ras.apaga(); falla(e); } $('bcam').disabled = $('bcam2').disabled = false; b.textContent = tx;
}
function calibra() { cal = new Guia(); fase('calibra'); $('guia').hidden = false; $('pista').classList.remove('on'); aviso = 0; }
function sinCamara() { ras.apaga(); cal = null; modo = 'sin'; sin.on = true; sin.x = mu.mano.x; document.body.dataset.modo = 'sin'; iP = 0; tP = 0; vistos.clear(); $('fallo').hidden = true; fase('juego'); $('guia').hidden = true; }
function falla(e) { const n = e?.name, M = { NotAllowedError: ['La cámara está bloqueada', 'Dale permiso en el icono de la barra de direcciones y vuelve a intentarlo. También puedes jugar sin ella.'], NotFoundError: ['No encuentro ninguna cámara', 'Conecta una, o juega con el teclado o arrastrando los hilos.'], NotReadableError: ['Otra aplicación está usando la cámara', 'Ciérrala y vuelve a intentarlo.'], NoSoportada: ['Este navegador no deja usar la cámara aquí', 'Ábrelo con HTTPS en un navegador reciente, o juega sin cámara.'] }[n] || ['No se ha podido preparar el seguimiento de la mano', String(e?.message || e)]; $('tfallo').textContent = M[0]; $('mfallo').textContent = M[1]; $('fallo').hidden = false; $('freintenta').focus(); }
$('bcam').onclick = $('bcam2').onclick = $('freintenta').onclick = conCamara; $('bsin').onclick = $('fsin').onclick = $('bsin2').onclick = sinCamara; $('bcal').onclick = calibra; $('gsalta').onclick = () => { cal = null; nivelada = null; empieza(); };
document.addEventListener('visibilitychange', () => { ras.pausa = document.hidden; if (!document.hidden) { ult = performance.now(); if (ras.vivo) { $('cam').play().catch(() => { }); ras.bucle(); } } });

// ——— Bucle ———
let ult = performance.now(), reloj = 0, lento = 0, tCal = 0; S.manual = Q.has('manual');
function tic(ya, dt) {
  if (S.fase !== 'portada' && abre > 0) { abre = Math.max(0, abre - dt / .9); if (tapa) esc.encuadra(tapa * suave(0, 1, abre)); }
  reloj += dt; let o; const cam = modo === 'camara' && mano.on; if (modo === 'demo') o = deDemo(reloj); else if (modo === 'sin') o = { ...sin.lee(dt), viva: true }; else o = cam ? deCamara(dt, ya) : null;
  const viva = !!o?.viva && S.fase !== 'calibra'; S.orden = o; cal?.avanza(dt); if (o) mu.manda(o, viva); else mu.sujeta = false;
  equilibrio(dt); const t0 = performance.now(); mu.avanza(dt); S.tFis += (performance.now() - t0 - S.tFis) * .05;
  // la mano que se ve
  const ver = modo === 'camara' ? cam && seVe(500) : true; alfaM = hacia(alfaM, ver ? 1 : 0, dt, ver ? .08 : .14); if (modo !== 'camara') guante.papel(manoDibujada(mu.mano.tira, 1, mu.mano.ali), mu.mano.tira.map(v => v > .3));
  const X = o ? o.x : mu.mano.x, Y = (o ? o.y : mu.mano.y) + .31, z = .15, Gu = guante; if (o || !S.hx) { S.hx = [X, Y]; } esc.ponMano(Gu, S.hx[0], S.hx[1], z, alfaM); const at = i => { const p = Gu.yemas[S.inv && modo === 'camara' ? 4 - i : i]; return [S.hx[0] + p[0] * PALMA, S.hx[1] + p[1] * PALMA, z + .004]; }, ta = i => { const p = Gu.talon[S.inv && modo === 'camara' ? 1 - i : i]; return [S.hx[0] + p[0] * PALMA, S.hx[1] + p[1] * PALMA, z - .004]; };
  const suelta = 1 - suave(0, .5, mu.agarre), Y2 = HILOS.map((d, i) => { const p = d.dedo < 0 ? ta(d.x > 0 ? 1 : 0) : at(d.dedo); if (suelta > .001) { const b = mu.h[i].b.x; p[0] = mix(p[0], b[0] + d.x * 1.6, suelta); p[1] = mix(p[1], b[1] + .02, suelta); p[2] = mix(p[2], .1, suelta); } return p; }); S.yemas = Y2; esc.hilos(mu, Y2, dt, 1);
  if (S.fase === 'portada') { titulo.avanza(dt); if (S.dedo >= 0) { const [x, y] = esc.aPantalla(at(4)); $('leyenda').style.transform = `translate(${Math.min(x + 26, innerWidth - $('leyenda').offsetWidth - 14).toFixed(0)}px,${(y + 8).toFixed(0)}px)`; } $('leyenda').classList.toggle('on', S.dedo >= 0); }
  pistas(dt); const t1 = performance.now(); esc.dibuja(); S.tDib += (performance.now() - t1 - S.tDib) * .05; S.depura?.pinta(dt);
}
S.tic = tic;
function bucle(ya) {
  requestAnimationFrame(bucle); if (S.manual) return; const cr = (ya - ult) / 1000, dt = clamp(cr, .001, .05); ult = ya; if (cr > 0) S.fps += (1 / Math.max(cr, .001) - S.fps) * .04; tic(ya, dt);
  // calidad automática: si no llega, menos sombra y menos nitidez; si sobra durante mucho rato, se prueba a subir una vez
  if (!Q.has('nivel') && !document.hidden) { lento = cr > .0215 ? lento + 1 : Math.max(0, lento - .6); tCal += dt; if (lento > 55 && tCal > 2 && esc.nivel > 0) { esc.calidad(esc.nivel - 1); if (esc.nivel === 0) ras.maxLado = 480; mide(); lento = 0; tCal = 0; S.bajado = (S.bajado || 0) + 1; } }
}
if (Q.has('nivel')) { esc.calidad(clamp(+Q.get('nivel'), 0, 2)); mide(); }
if (Q.has('debug')) import('./depura.js').then(m => { S.depura = new m.Depura(S); });
fase('portada'); requestAnimationFrame(bucle); document.body.dataset.listo = 1;
