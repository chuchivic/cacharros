// Arranque y bucle. El valle son dos números, V.dia y V.hora; todo lo demás se calcula a partir de ellos en cada cuadro.
import { estado, mod, lim, sua, ANIO, f, horaDelPaseo } from './tiempo.js';
import { Pintor } from './pintor.js';
import { Camara } from './camara.js';
import { Reloj } from './mundo.js';
import { Interfaz } from './interfaz.js';
import { Sonido } from './sonido.js';
import { Ritmo, PELDANOS, peldanoInicial } from './ritmo.js';
import { creaArbol } from './arbol.js';
import { creaRio } from './rio.js';
import { creaBosque } from './bosque.js';
import { creaHierba } from './hierba.js';
import { creaCabana } from './cabana.js';
import { creaVida } from './vida.js';

const $ = (s) => document.getElementById(s), url = new URLSearchParams(location.search), lienzo = $('lienzo'), telon = $('telon');
const memoria = { lee: (k) => { try { return sessionStorage.getItem(k); } catch { return null; } }, guarda: (k, v) => { try { sessionStorage.setItem(k, v); } catch { /* sin memoria se vive igual */ } } };
const hoy = () => { const t = new Date(); return [f(t.getMonth() + 1, Math.min(t.getDate(), t.getMonth() === 1 ? 28 : 31)), t.getHours() + t.getMinutes() / 60]; };
const pide = (k, i) => { const v = parseFloat(url.get(k) ?? memoria.lee(k)); return Number.isFinite(v) ? v : hoy()[i]; };

export const V = { dia: pide('dia', 0), hora: pide('hora', 1), auto: false, calma: matchMedia('(prefers-reduced-motion:reduce)').matches ? 1 : 0, para: url.has('banco') };
const cam = new Camara(), reloj = new Reloj();

// ---------- El tiempo que mueve la mano ----------
/** Un eje del tiempo: sigue a su meta con suavidad, tiene inercia al soltarlo y sabe viajar a otra fecha sin dar un salto. */
class Eje {
  constructor(v, P) { Object.assign(this, { v, meta: v, vel: 0, P, viaje: null }); }
  coge() { this.vel = 0; this.viaje = null; }
  arrastra(d) { this.meta += d; }
  suelta(vel) { this.vel = lim(vel, -this.P * .6, this.P * .6); }
  empuja(d) { this.coge(); this.meta += d; }
  ir(d) { if (!d) return; this.vel = 0; this.viaje = { de: this.meta, d, t: 0, T: .8 + 3 * Math.sqrt(Math.abs(d) / (this.P / 2)) }; }
  avanza(dt) {
    const w = this.viaje; if (w) { w.t += dt; const u = Math.min(1, w.t / w.T); this.meta = w.de + w.d * u * u * u * (u * (6 * u - 15) + 10); if (u >= 1) this.viaje = null; } else if (Math.abs(this.vel) > this.P * 1e-4) { this.meta += this.vel * dt; this.vel *= Math.exp(-dt * 3.6); }
    const a = this.v; this.v += (this.meta - this.v) * (1 - Math.exp(-dt * 10)); if (Math.abs(this.meta - this.v) < this.P * 1e-7) this.v = this.meta; return dt > 0 ? (this.v - a) / dt : 0;
  }
}
const dia = new Eje(V.dia, ANIO), hora = new Eje(V.hora, 24), corto = (d, P) => mod(d + P / 2, P) - P / 2;
let paseo = null;
function auto(si = !V.auto) {
  if (si === V.auto) return; V.auto = si; interfaz.pon('b-auto', si, si ? 'Parar' : 'Recorrer el año en 90 segundos'); dia.coge(); hora.coge();
  if (si) paseo = { t: 0, desfase: corto(hora.meta - horaDelPaseo(dia.meta), 24) }; else dia.vel = ANIO / 90;
}
function camina(dt) {                                           // 365 días en 90 segundos, con ocho días y sus noches
  paseo.t += dt; dia.meta += dt * (ANIO / 90) * sua(0, 1.4, paseo.t); const h = horaDelPaseo(dia.meta) + paseo.desfase * (1 - sua(0, 4, paseo.t)); hora.meta += corto(h - hora.meta, 24);
}
const manda = (eje) => ({ coge: () => { auto(false); eje.coge(); }, arrastra: (d) => eje.arrastra(d), suelta: (v) => eje.suelta(v), empuja: (d) => { auto(false); eje.empuja(d); }, ir: (d) => { auto(false); eje.ir(d); } });

// ---------- El sonido, sólo después del primer toque ----------
let sonido = null, quiere = true, encendido = 0;
function enciende() { if (sonido && quiere && !sonido.vivo) { try { sonido.enciende(); encendido = performance.now(); interfaz.pon('b-sonido', true); } catch (e) { console.info('sin sonido:', e.message); } } }
function cambiaSonido() { if (!sonido) return; if (!sonido.vivo) { quiere = true; enciende(); return; } if (performance.now() - encendido < 700) return; quiere = !quiere; sonido.silencia(!quiere); interfaz.pon('b-sonido', quiere); }

// ---------- El árbol se deja sacudir ----------
const suelta = [-1, -1, -1]; let sacude = 99;
function sacudir() { const i = suelta.indexOf(-1); suelta[i < 0 ? suelta.indexOf(Math.max(...suelta)) : i] = 0; sacude = 0; sonido?.sacude(estado(V.dia, V.hora)); }
/** Lo ambiental que depende de lo que se toca o del azar: no cambia el paisaje, sólo lo agita un momento. */
const rayo = { t: 99, luego: 4, az: 0, k: 0 };
function ambiente(e, dt) {
  sacude += dt; for (let i = 0; i < 3; i++) if (suelta[i] >= 0 && (suelta[i] += dt) > 9) suelta[i] = -1;
  const amp = sacude < 5 ? (1 - Math.exp(-sacude * 16)) * Math.exp(-sacude * 1.7) * (V.calma ? .4 : 1) : 0; e.nieve.ramas *= 1 - .5 * sua(.1, .9, sacude) * (1 - sua(3, 7, sacude));   // la nieve sacudida vuelve a cuajar
  rayo.t += dt; if (e.tormenta.fuerza > .3 && e.tormenta.frente < 16000 && e.tormenta.frente > -7000 && !V.calma) { if ((rayo.luego -= dt) < 0) { rayo.luego = 4 + 9 * Math.random(); rayo.t = 0; rayo.k = .45 + .55 * Math.random(); rayo.az = -14 + 44 * Math.random(); if (e.tormenta.frente < 9000) sonido?.trueno(900 + Math.abs(e.tormenta.frente)); } }
  const luz = rayo.t < 4 ? rayo.k * sua(0, .28, rayo.t) * Math.exp(-Math.max(0, rayo.t - .28) * 1.9) * (.82 + .18 * Math.cos(rayo.t * 7)) : 0;                                        // sube en un cuarto de segundo: resplandor, no destello
  return { sacude: amp, sacudeF: sacude, relampago: luz, acimutRayo: rayo.az, suelta };
}

// ---------- Preparación ----------
const aviso = $('aviso'), interfaz = new Interfaz({ anio: manda(dia), dia: manda(hora), auto: () => auto(), sonido: cambiaSonido, calma: () => { V.calma = V.calma ? 0 : 1; interfaz.pon('b-calma', !!V.calma); }, hoy: () => { const [d, h] = hoy(); auto(false); dia.ir(corto(d - dia.meta, ANIO)); hora.ir(corto(h - hora.meta, 24)); }, sacude: sacudir }, V); interfaz.pon('b-calma', !!V.calma);
const tactil = matchMedia('(pointer:coarse)').matches && navigator.maxTouchPoints > 1; let pintor;
try { pintor = new Pintor(lienzo); } catch { aviso.textContent = 'Este cuadro necesita WebGL2, y este navegador no lo ofrece. Prueba con una versión reciente de Chrome, Edge, Firefox o Safari.'; throw new Error('sin webgl2'); }
const ritmo = new Ritmo(tactil ? 1000 / 30 : 1000 / 60, url.has('peldano') ? +url.get('peldano') : peldanoInicial(pintor.gl, tactil), (nivel, escala) => { pintor.cambia(nivel); pintor.tamano(lienzo.width, lienzo.height, escala); });
pintor.cambia(url.get('calidad') ?? PELDANOS[ritmo.i][0]); pintor.escala = url.has('calidad') ? 1 : PELDANOS[ritmo.i][1]; pintor.actoresPorCrear = [creaArbol, creaRio, creaBosque, creaCabana, creaHierba, creaVida];
lienzo.addEventListener('webglcontextlost', (e) => { e.preventDefault(); V.para = true; aviso.textContent = 'La tarjeta gráfica ha soltado el cuadro. Lo pinto otra vez.'; telon.classList.remove('fuera'); }); lienzo.addEventListener('webglcontextrestored', () => location.reload());
const t0 = performance.now(); await pintor.prepara((k) => telon.style.setProperty('--k', k)); sonido = new Sonido(pintor.ruido); console.info('valle listo en', Math.round(performance.now() - t0), 'ms', JSON.stringify(pintor.pasos));

function ajusta() { const k = Math.min(devicePixelRatio || 1, 2), w = Math.max(2, Math.round(innerWidth * k)), h = Math.max(2, Math.round(innerHeight * k)); cam.aspecto = w / h; pintor.tamano(w, h); }
addEventListener('resize', ajusta); ajusta();
// Detrás del telón se pinta una vez cada cosa que no está siempre (lluvia, nieve, flores, luciérnagas, grullas, hojas en el río):
// la tarjeta termina así de preparar sus programas y no da un tirón la primera vez que salen.
{ const r = new Reloj(), m = cam.matrices(true), gl = pintor.gl, px = new Uint8Array(4); for (const [d, h] of [[108, 14], [125, 16.5], [190, 22.5], [213, 17.6], [294, 7.4], [309, 14], [30, 15], [15, 21]]) { pintor.pinta(estado(d, h), r, m, { vuela: 1, sacude: .5, sacudeF: .5, suelta: [.5, 1, 1.5] }); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); await new Promise((q) => setTimeout(q, 0)); } pintor.vuela = 0; pintor.suelta = undefined; }

// ---------- Ratón y dedos sobre el cuadro ----------
const dedos = new Map(); let pinza = 0, movido = 0, abajo = 0;
const enArbol = (e) => { const r = lienzo.getBoundingClientRect(); return cam.toca(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2, pintor.arbol); };
lienzo.addEventListener('pointerdown', (e) => { if (e.button) return; lienzo.setPointerCapture(e.pointerId); dedos.set(e.pointerId, [e.clientX, e.clientY]); if (dedos.size === 1) { movido = 0; abajo = e.timeStamp; } else movido = 99; pinza = 0; });
lienzo.addEventListener('pointermove', (e) => {
  const d = dedos.get(e.pointerId); if (!d) { if (e.pointerType === 'mouse') lienzo.classList.toggle('arbol', enArbol(e)); return; } const dx = e.clientX - d[0], dy = e.clientY - d[1]; d[0] = e.clientX; d[1] = e.clientY; movido += Math.abs(dx) + Math.abs(dy);
  if (dedos.size === 1) { if (movido > 6) { lienzo.classList.add('gira'); cam.mueve((-dx / innerWidth) * 2.2, (dy / innerHeight) * 2.0); } } else { const [a, b] = [...dedos.values()], l = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinza) cam.mueve(0, 0, (l / pinza - 1) * 2.2); pinza = l; }
});
const arriba = (e) => { if (!dedos.delete(e.pointerId)) return; pinza = 0; if (!dedos.size) lienzo.classList.remove('gira'); if (e.type === 'pointerup' && movido < 7 && e.timeStamp - abajo < 500 && enArbol(e)) sacudir(); };
lienzo.addEventListener('pointerup', arriba); lienzo.addEventListener('pointercancel', arriba); lienzo.addEventListener('dblclick', (e) => { if (!enArbol(e)) cam.centra(); });
lienzo.addEventListener('wheel', (e) => { e.preventDefault(); cam.mueve(0, 0, -e.deltaY * .0012); }, { passive: false });
for (const t of ['pointerdown', 'keydown', 'touchend']) addEventListener(t, enciende, { passive: true, capture: true });
document.addEventListener('visibilitychange', () => { sonido.duerme(document.hidden); if (document.hidden) { memoria.guarda('dia', V.dia); memoria.guarda('hora', V.hora); } });

// ---------- El bucle ----------
let antes = performance.now(), vuela = 0;
/** Un paso de tiempo: mueve la fecha, calcula el valle y lo pinta. */
export function paso(dt) {
  if (V.auto) camina(dt); const vd = dia.avanza(dt); hora.avanza(dt); V.dia = mod(dia.v, ANIO); V.hora = mod(hora.v, 24); const mueve = sua(.2, 1.5, Math.abs(vd)); vuela += (mueve - vuela) * (1 - Math.exp(-dt * (mueve > vuela ? 9 : 1.7))); if (vuela < .004) vuela = 0;
  const e = estado(V.dia, V.hora), x = ambiente(e, dt); x.vuela = vuela; reloj.avanza(dt, e, V.calma); cam.avanza(dt, reloj.t, V.calma); pintor.pinta(e, reloj, cam.matrices(), x); sonido.actualiza(e, reloj); interfaz.actualiza(); return e;
}
function cuadro(t) { requestAnimationFrame(cuadro); const real = Math.max(0, t - antes) / 1000; antes = t; if (V.para) return; paso(Math.min(.1, real)); if (!url.has('calidad') && !url.has('peldano')) ritmo.cuadro(real); }
if (!V.para) paso(0); requestAnimationFrame(cuadro); setTimeout(() => telon.classList.add('fuera'), V.para ? 0 : 350);

// Para las pruebas: ir a una fecha, congelar el movimiento ambiental y sacar láminas.
window.__valle = {
  V, cam, reloj, pintor, estado, f, mod, ANIO, dia, hora, ritmo, interfaz, paso, auto, sacudir, listo: true, extra: {}, get sonido() { return sonido; },
  lamina(d, h, { w = 1600, h: alto = 900, t = 20, cam: c, calidad = .92, tipo = 'image/jpeg' } = {}) {
    V.para = true; V.dia = d; V.hora = h; cam.aspecto = w / alto; if (c) Object.assign(cam.meta, c); else cam.centra(); cam.salta(); pintor.tamano(w, alto); reloj.fija(t); const e = estado(d, h);
    pintor.pinta(e, reloj, cam.matrices(true), this.extra); return new Promise((r) => lienzo.toBlob((b) => { const l = new FileReader(); l.onload = () => r(l.result.split(',')[1]); l.readAsDataURL(b); }, tipo, calidad));
  },
};
