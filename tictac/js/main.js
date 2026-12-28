import * as THREE from '../lib/three.module.min.js';
import { TAU } from './perfiles.js';

import { EJES, DIENTES, VUELTAS_CUERDA, S_VUELTA_ESCAPE } from './calibre.js';
import { Reloj, PIEZAS_TREN, amplRegimen, F } from './fisica.js';
import { Estudio } from './estudio.js';
import { construir, ponerMuelle, ponerEspiral, ANG_COLLAR, FASE_TRINQUETE, ESPIRAS } from './piezas.js';
import { FICHAS, ORDEN, PASOS, FASES } from './textos.js';
import { Sonido } from './sonido.js';
import { hojaCuentas, hojaReal } from './hojas.js';

const $ = s => document.querySelector(s), G = Math.PI / 180, DIA12 = 43200;
const lim = (x, a, b) => Math.max(a, Math.min(b, x)), suave = x => { x = lim(x, 0, 1); return x * x * (3 - 2 * x); };
const envuelve = (x, m) => x - m * Math.round(x / m);
const quieto = matchMedia('(prefers-reduced-motion:reduce)').matches;
const horaReal = () => { const d = new Date(); return (d.getHours() % 12) * 3600 + d.getMinutes() * 60 + d.getSeconds() + d.getMilliseconds() / 1000; };
const num = (x, d = 0) => x.toLocaleString('es-ES', { minimumFractionDigits: d, maximumFractionDigits: d });

/* ================= Reloj ================= */
let nace = 0;                                       // lo que tarde en cargar también cuenta
const r = new Reloj(), PASO_R = TAU / DIENTES.rochete;
function alinearArbol() { const k = Math.round(r.arbol / PASO_R) * PASO_R; r.w0 += (r.arbol - k) / TAU; r.arbol = k; }
{
  nace = performance.now(); const T = horaReal(); r.ponerSegundos(Math.floor(T * 3) / 3); alinearArbol();
  r.canon = r.a[1]; r.min = -r.canon / 3; r.hor = r.canon / 12; r.th = 262 * G; r.f = 5 * G; r.dormido = false;
  r.avanzar(lim(T - r.segundos, 0, 0.34)); r.eventos.length = 0;
}
let segOff = 0, horOff = 0;                         // agujas recolocadas a presión al poner en hora
const horaMostrada = () => { let s = -r.canon / TAU * 3600 % DIA12; return s < 0 ? s + DIA12 : s; };
const atrasoHoras = () => envuelve(-(r.hor + horOff) / TAU * DIA12 - horaMostrada(), DIA12);   // si faltó la minutería, la aguja corta se quedó atrás
const desfase = () => envuelve(horaMostrada() - horaReal(), DIA12);

/* ================= Escena ================= */
const lienzo = $('#c'), E = new Estudio(lienzo), { raiz, piezas } = construir(); E.esc.add(raiz);
const ids = Object.keys(FICHAS);
for (const id of ids) Object.assign(piezas[id], { fantasma: 0, luz: 0, quita: 0, color: new THREE.Color() });
E.r.shadowMap.autoUpdate = true;
const son = new Sonido();
const est = { modo: 'reloj', u: 0, uv: 0, quitadas: new Set(), sel: null, cuerdaPuls: false, correPuls: false, arrastraCorona: 0, tic: null };
const CAL = { m: -1, fin: 0 };

// ¿Está la pieza en su sitio y engranada?
const APOYO = { barrilete: ['pBarrilete'], centro: ['pBarrilete'], rochete: ['pBarrilete'], ruedaCorona: ['pBarrilete'], trinquete: ['pBarrilete'], tercera: ['pRodaje'], segundos: ['pRodaje'], escape: ['pRodaje'], ancora: ['pAncora'], volante: ['pVolante'], espiral: ['pVolante'] };
const nO = ORDEN.length, VENT = 0.17, ini = i => i / (nO - 1) * (1 - VENT), IND = Object.fromEntries(ORDEN.map(([id], i) => [id, i])), ALT = Object.fromEntries(ORDEN.map(([id, a]) => [id, a * 0.86])), SUBE = 13;
const fuera = (id, u) => id in IND ? suave((u - ini(IND[id])) / VENT) : 0;
const suelta = id => est.quitadas.has(id) || (ALT[id] ?? 0) * fuera(id, est.uv) > 0.3 || (id === 'corona' && fuera(id, est.uv) > 0.03);
let mensajeRepuesto = 0, cuerdaGuardada = null;
function presencia() {
  let cambio = false;
  for (const id in r.hay) {
    const no = suelta(id) || (APOYO[id] || []).some(p => est.quitadas.has(p));   // durante el desmontaje los puentes salen después que sus ruedas dependientes ya no importen
    if (r.hay[id] === !no) continue; cambio = true;
    if (no) { if (id === 'trinquete' && est.uv > 0 && cuerdaGuardada === null) cuerdaGuardada = Math.max(r.cuerda, 2.5); r.quitar(id); }
    else { r.poner(id); if (id === 'muelle') r.w0 = -(r.arbol - r.a[0]) / TAU; }
  }
  if (cambio) { limpiaMarcha(); estado(true); }
  // al volver a montar desde el control, se le devuelve la cuerda que tenía y un toque al volante
  if (est.uv < 0.002 && cuerdaGuardada !== null && !est.quitadas.size) {
    r.w0 += cuerdaGuardada - r.cuerda; alinearArbol(); cuerdaGuardada = null; r.th = Math.sign(r.f || 1) * 200 * G; r.om = 0; r.dormido = false; ponerEnHora();
  } else if (est.uv < 0.002 && est.montando && !est.quitadas.size) { est.montando = false; if (!r.marchando) { r.th = Math.sign(r.f || 1) * 200 * G; r.dormido = false; } ponerEnHora(); }
  if (est.uv > 0.3) est.montando = true;
}

/* Copia los ángulos de la simulación a las piezas */
function colocar(q, dt) {
  const rotZ = (id, a) => { piezas[id].interior.rotation.z = a; };
  rotZ('barrilete', q.a[0]); rotZ('centro', q.a[1]); rotZ('tercera', q.a[2]); rotZ('segundos', q.a[3]); rotZ('escape', q.a[4] + PSI0);
  rotZ('ancora', q.f); rotZ('volante', -q.th); piezas.espiral.collar.rotation.z = -q.th + ANG_COLLAR + piezas.pVolante.angE;
  if (piezas.espiral.grupo.visible) ponerEspiral(piezas.espiral.cinta, r.hay.espiral || est.tic ? -q.th : 0, piezas.pVolante.angE);
  rotZ('rochete', q.arbol + FASE_TRINQUETE.v); rotZ('ruedaCorona', q.rCorona); piezas.corona.interior.rotation.x = q.corona;
  rotZ('canon', q.canon); rotZ('minuteria', q.min); rotZ('horas', q.hor); rotZ('minutero', q.canon); rotZ('horaria', q.hor + horOff); rotZ('segundero', q.a[3] + segOff);
  const c = r.cuerda; if (Math.abs(c - CAL.m) > 0.002) { CAL.m = c; CAL.fin = ponerMuelle(piezas.muelle.cinta, c); }
  rotZ('muelle', q.arbol + FASE_TRINQUETE.v - CAL.fin);
  const f = ((q.arbol % PASO_R) + PASO_R) % PASO_R, t = piezas.trinquete.tabla, k = ((f + FASE_TRINQUETE.v) / PASO_R * t.length) % t.length;
  rotZ('trinquete', r.hay.rochete ? -t[Math.floor(k)] : -t[0]);
  piezas.pVolante.raqueta.rotation.z = piezas.pVolante.angE - r.regUI * 17 * G;
  // despiece, retirada y pérdida de apoyo
  const lift = SUBE * fuera('caja', est.uv);
  for (const id of ids) {
    const p = piezas[id], g = p.grupo, obj = est.quitadas.has(id) ? 1 : 0;
    p.quita += lim(obj - p.quita, -dt / 0.8, dt / 0.8); const s = suave(p.quita);
    let z = id === 'caja' ? 0 : lift + (ALT[id] || 0) * fuera(id, est.uv), x = id === 'corona' ? 13 * fuera(id, est.uv) : 0;
    if (id === 'corona') { x += 12 * s; } else z += (id === 'caja' ? -4 : 15) * s;
    g.position.set(p.base.x + x, p.base.y, z); g.visible = p.quita < 0.999; g.scale.setScalar(1 - 0.999 * suave((p.quita - 0.55) / 0.45));
    const cae = (APOYO[id] || []).some(b => est.quitadas.has(b)) && !obj ? 1 : 0; p.cae = (p.cae || 0) + (cae - (p.cae || 0)) * Math.min(1, dt * 7);
    if (p.cae > 1e-3 || g.rotation.x) { const h = (id.charCodeAt(0) + id.length * 7) % 6; g.rotation.set(Math.cos(h) * 0.085 * p.cae, Math.sin(h) * 0.085 * p.cae, 0); g.position.z -= 0.12 * p.cae; }
  }
}
const PSI0 = r.psi0;

/* ================= Cámara ================= */
const vista = { x: -7.54, y: 1.3, z: 3.4, d: 24, el: 40, az: -34, ap: 0.012, exp: 1 }, meta = { ...vista };
let manda = 0;                                      // tras mover a mano, la vista no se corrige sola
const alto = () => innerWidth / innerHeight;
const encaja = (w, h) => { const t = Math.tan(13 * G); return Math.max(h / 2 / t, w / 2 / t / alto()); };
const VISTAS = {
  reloj: () => ({ x: 0.8, y: alto() < 1 ? -1 : 0, z: 1, d: alto() < 1 ? encaja(45, 60) : encaja(48, 47), el: 13, az: 14, ap: 0.0085 }),
  cuerda: () => alto() < 1 ? { x: 11, y: 2.6, z: 2, d: encaja(27, 40), el: 24, az: 20, ap: 0.011 } : { x: 9.6, y: 1.8, z: 2, d: encaja(44, 27), el: 34, az: 30, ap: 0.012 },
  tic: () => ({ x: -5.2, y: -3.2, z: 2.3, d: alto() < 1 ? encaja(9.2, 17) : encaja(20, 13.4), el: 9, az: -16, ap: 0.006 }),
  desmontar: () => { const k = suave(est.u * 2.4), b = VISTAS.reloj(), d = alto() < 1 ? encaja(52, 104) : encaja(76, 86); return { x: b.x + 1.6 * k, y: b.y * (1 - k), z: 1 + 27 * k, d: b.d + (d - b.d) * k, el: 13 + 53 * k, az: 14 + 14 * k, ap: 0.0085 - 0.004 * k }; },
  regular: () => alto() < 1 ? { x: -7.4, y: 1.4, z: 4, d: encaja(15, 24), el: 22, az: -14, ap: 0.012 } : { x: -7.0, y: 0.0, z: 4, d: encaja(26, 17), el: 28, az: -18, ap: 0.012 },
};
const irA = v => { Object.assign(meta, v); manda = 0; };
function camara(dt) {
  if (!manda && est.modo === 'desmontar') Object.assign(meta, VISTAS.desmontar());
  if (intro) return;
  const k = 1 - Math.exp(-dt * (quieto ? 30 : 3.1)); for (const c in meta) vista[c] += (meta[c] - vista[c]) * (c === 'el' || c === 'az' ? 1 - Math.exp(-dt * (manda ? 11 : 3.1)) : k);
}
let pie = 0, izq = 0; const bajo = matchMedia('(max-width:900px) and (orientation:portrait),(max-width:560px)');   // panel abajo, como en estilo.css
function aplicarCamara(dt) {
  const { x, y, z, d, el, az } = vista, a = el * G, b = az * G, c = E.cam;
  c.position.set(x + d * Math.sin(a) * Math.sin(b), y - d * Math.sin(a) * Math.cos(b), z + d * Math.cos(a)); { // de frente, las 12 arriba; de lado, el eje del reloj en vertical
    const k = suave((el - 24) / 34), u = [-Math.cos(a) * Math.sin(b), Math.cos(a) * Math.cos(b), Math.sin(a)]; c.up.set(u[0] * k, 1 - k + u[1] * k, u[2] * k).normalize(); }
  c.lookAt(x, y, z);
  // el reloj se centra en el hueco que deja libre el panel
  const ancho = !bajo.matches, f = $('#panel'), sin = !!intro, h = sin ? 0 : ancho ? 26 : 20 + f.offsetHeight * 0.5, w = !sin && ancho && est.modo !== 'reloj' ? -f.offsetWidth * 0.46 : 0, q = dt > 1 ? 1 : Math.min(1, dt * 4);
  pie += (h - pie) * q; izq += (w - izq) * q; c.setViewOffset(innerWidth, innerHeight, izq, pie, innerWidth, innerHeight);
  E.foco = d - 1.2 * Math.cos(a); E.apertura = vista.ap; const ex = est.uv > 0.01;
  E.sombra(ex ? 0 : lim(x, -4, 4), 0, 0, ex ? 30 + 24 * suave(est.uv * 2) : lim(d * 0.42, 17, 34));
}
/* Apertura: macro del volante y retirada hasta el reloj entero */
let intro = quieto ? null : { t: 0 };
function pasoIntro(dt) {
  if (!intro) return; intro.t += dt; const t = intro.t, k = suave((t - 2.6) / 4.6), kk = k * k * (3 - 2 * k), b = VISTAS.reloj();
  const a = { x: -7.4, y: 0.9, z: 3.5, d: encaja(alto() < 1 ? 11.5 : 15, 11), el: 47 - 4 * suave(t / 3), az: -38 + 5 * t / 3, ap: 0.014 };
  for (const c in a) vista[c] = c === 'd' ? Math.exp(Math.log(a.d) * (1 - kk) + Math.log(b.d) * kk) : a[c] + (b[c] - a[c]) * kk;
  if (t > 6.2) document.body.classList.remove('intro'); if (t > 7.3) terminarIntro();
}
function terminarIntro() { if (!intro) return; intro = null; document.body.classList.remove('intro'); irA(VISTAS[est.modo]?.() || VISTAS.reloj()); }

/* ================= Cuerda ================= */
let dientesOidos = Math.floor(r.arbol / PASO_R);
function girarCorona(d) {
  const antes = r.arbol, tope = r.darCuerda(d); r.dormido = r.dormido && true;
  if (tope && !est.topeAvisado) { est.topeAvisado = true; son.toca('grave', 0.35); }
  if (r.arbol !== antes) { est.gira = 0.12; if (r.cuerda < VUELTAS_CUERDA - 0.05) est.topeAvisado = false; }
}
function pasoCuerda(dt) {
  if (est.cuerdaPuls) { est.ritmo = (est.ritmo || 0) + dt; const f = est.ritmo % 0.62; if (f < 0.44) girarCorona(dt * 11 * Math.sin(f / 0.44 * Math.PI)); else if (r.hay.corona) r.corona -= dt * 0.0; }
  const k = Math.floor(r.arbol / PASO_R + 1e-6);
  if (k > dientesOidos && r.hay.trinquete && r.hay.rochete) son.toca('trinquete', 0.34 + Math.random() * 0.08, 0, 0.96 + Math.random() * 0.08, 0.25);
  dientesOidos = k; est.gira = Math.max(0, (est.gira || 0) - dt);
  // al soltar, el muelle empuja el rochete hasta que un diente topa con el trinquete
  if (!est.gira && r.hay.trinquete && r.hay.rochete) { const m = r.arbol - Math.floor(r.arbol / PASO_R + 1e-6) * PASO_R; if (m > 1e-5) { const d = Math.min(m, dt * 1.2); r.arbol -= d; dientesOidos = Math.floor(r.arbol / PASO_R + 1e-6); } }
  if (r.dRoc) { if (r.hay.ruedaCorona) { r.rCorona -= r.dRoc * DIENTES.rochete / DIENTES.ruedaCorona; if (r.hay.corona) r.corona += r.dRoc * DIENTES.rochete / DIENTES.piñonCorona; } r.dRoc = 0; }
}

/* ================= Poner en hora: el piñón de cañón resbala sobre su eje ================= */
let ajuste = null;
function ponerEnHora() { if (ajuste) return; ajuste = { t: 0, k: 0, c: 0, dur: 1.5 }; limpiaMarcha(); }
function pasoAjuste(dt) {
  if (!ajuste) return; ajuste.t += dt; const k = suave(ajuste.t / ajuste.dur), resto = 1 - ajuste.k, f = resto > 1e-6 ? (k - ajuste.k) / resto : 1; ajuste.k = k;
  const T = horaReal(), d = envuelve(T - horaMostrada(), DIA12) * f, g = -d / 3600 * TAU; r.canon += g; if (r.hay.minuteria) r.min -= g / 3; if (r.hay.horas) r.hor += g / 12;
  horOff += envuelve(-T / DIA12 * TAU - (r.hor + horOff), TAU) * f; segOff += envuelve(-T / 60 * TAU - (r.a[3] + segOff), TAU) * f;
  if (ajuste.t >= ajuste.dur) { ajuste = null; estado(true); }
}

/* ================= Tiempo acelerado y pestaña oculta ================= */
let sobra = 0;
function acelerar(dt, vel) {
  if (!r.marchando) return false; sobra += dt * (vel - 1) * 3; const n = Math.floor(sobra); sobra -= n; r.saltar(n);
  const A = amplRegimen(r.cuerda) * G; if (r.dormido && r.ampl > 0.1) { const k = 1 + lim(A / r.ampl - 1, -0.6, 0.6) * Math.min(1, dt * 7); r.th = Math.sign(r.th) * Math.max(F.thE * 1.001, Math.abs(r.th) * k); r.om *= k; } return true;
}
function saltoLargo(s) {                            // la pestaña estuvo dormida: el reloj no
  if (r.marchando) { const n = Math.floor(s * (1 + marchaDia / 86400) * 3); r.saltar(n); s -= n / 3; } r.avanzar(lim(s, 0, 0.4)); if (!r.marchando) r.avanzar(1);
  r.eventos.length = 0; limpiaMarcha();
}

/* ================= Marcha: cronocomparador ================= */
let golpes = [], marchaDia = 0, tBase = 0;
const limpiaMarcha = () => { golpes = []; };
function anotaGolpe(e) { golpes.push([r.alternancias, e.t]); if (golpes.length > 260) golpes.shift(); }
function calculaMarcha() {
  const g = golpes.slice(-Math.min(golpes.length & ~1, 90)), n = g.length; if (n < 10) return null;
  let a = 0, b = 0, c = 0, d = 0; const x0 = g[0][0], y0 = g[0][1]; for (const [i, t] of g) { const x = i - x0, y = t - y0; a += x; b += y; c += x * x; d += x * y; }
  const p = (n * d - a * b) / (n * c - a * a); return marchaDia = 86400 * (1 / 6 / p - 1);
}
r.regUI = 0;
function regular(v) { r.regUI = v; r.reg = v * 90 * 2 / 86400; limpiaMarcha(); }
function pintaCrono() {
  const c = $('#crono'), x = c.getContext('2d'), W = c.width, H = c.height; x.clearRect(0, 0, W, H); x.strokeStyle = 'rgba(27,26,24,.16)'; x.lineWidth = 1; for (let i = 1; i < 6; i++) { x.beginPath(); x.moveTo(0, i * H / 6); x.lineTo(W, i * H / 6); x.stroke(); }
  if (!golpes.length) return; const [i0, t0] = golpes[0]; x.fillStyle = '#233a78';
  for (const [i, t] of golpes) { const e = (i - i0) / 6 - (t - t0), X = (i - i0) / 260 * W, y = ((H * 0.5 - e * 1000 * 5.2) % H + H) % H; x.beginPath(); x.arc(X + 4, y, 2.6, 0, 7); x.fill(); }
}

/* ================= Un solo tic: se graba la simulación y se recorre despacio ================= */
const DUR = { entrando: 2.6, desbloqueo: 4.2, piedra: 4.2, diente: 3.4, caida: 2.6, tiro: 3.4, saliendo: 2.6 };
function grabarTic() {
  const s = Object.assign(Object.create(Reloj.prototype), structuredClone(Object.fromEntries(Object.entries(r)))); s.eventos = [];
  const M = [], foto = () => M.push({ t: s.t, th: s.th, f: s.f, a4: s.a[4], fase: s.fase, d: s.dormido });
  let g = 0, sg = Math.sign(s.om); s.avanzar(1e-3); while (Math.sign(s.om) === sg && g++ < 400) s.avanzar(1e-3);   // hasta un extremo de la oscilación
  const golpes = [], partes = []; s.eventos = [];
  for (let k = 0; k < 2; k++) {
    foto(); const t0 = s.t, i0 = M.length - 1, w = Math.sign(s.om) || 1; let h = 0; const n0 = s.alternancias;
    do { s.avanzar(s.dormido ? 1e-3 : 4e-5); foto(); } while ((Math.sign(s.om) === w || s.t - t0 < 0.05) && h++ < 9000);
    const L = M.slice(i0), pr = f => L.findIndex(f), ev = s.eventos.splice(0), cae = ev.find(e => e.tipo === 'caida'); if (!cae) return null;
    const a = L[pr(m => m.fase === 'desbloqueo')].t, b = L[pr(m => m.t > a && (m.fase === 'piedra' || m.fase === 'caida'))].t, c = (L[pr(m => m.fase === 'diente')] || { t: b + 0.004 }).t;
    let u = L.filter(m => m.t < cae.t && m.fase === 'diente').pop()?.t ?? cae.t - 0.001;
    partes.push([t0, a, 'entrando'], [a, b, 'desbloqueo'], [b, c, 'piedra'], [c, u, 'diente'], [u, cae.t, 'caida'], [cae.t, cae.t + 0.0022, 'tiro'], [cae.t + 0.0022, s.t, 'saliendo']); golpes.push(...ev);
  }
  let T = 0; for (const p of partes) { p.push(T); T += DUR[p[2]]; p.push(T); }
  return { M, golpes, partes, T, p: 0, pausa: false, vueltas: 0, base: s, a: [...r.a], a4: r.a[4], arr: null };
}
function entrarTic() {
  const volviendo = est.uv > 0.001 || ajuste || est.montando; est.tic = null; est.esperaTic = false; document.querySelectorAll('.linea,#bPausa').forEach(e => { e.style.visibility = 'hidden'; });
  if (!r.marchando || volviendo) { est.esperaTic = true; $('#faseN').textContent = volviendo ? 'Volviendo a montarlo' : 'El reloj está parado'; $('#faseT').textContent = volviendo ? 'En cuanto lata, lo frenamos.' : 'Para ver un tic tiene que andar. Dale cuerda o devuelve la pieza que falta.'; $('#lento').textContent = ''; return; }
  est.tic = grabarTic(); if (!est.tic) return; document.querySelectorAll('.linea,#bPausa').forEach(e => { e.style.visibility = ''; }); est.tic.reloj = performance.now(); est.faseV = '';
  $('#tramos').innerHTML = est.tic.partes.map(p => `<i style="flex:${DUR[p[2]]}"></i>`).join(''); $('#bPausa').textContent = 'Pausa';
}
function salirTic() { const t = est.tic; est.tic = null; if (t) { saltoLargo((performance.now() - t.reloj) / 1000); r.eventos.length = 0; } }
function pasoTic(dt) {
  const k = est.tic; let antes = k.p; if (!k.pausa && !k.toca) { k.p += dt; if (k.p >= k.T) { k.p -= k.T; k.vueltas++; antes = -1; } }
  const P = k.partes.find(p => k.p < p[4]) || k.partes.at(-1), u = (k.p - P[3]) / (P[4] - P[3]);
  // en los arcos libres el tiempo corre más cerca del centro, donde pasan las cosas
  const w = P[2] === 'entrando' ? 1 - Math.pow(1 - u, 2.6) : P[2] === 'saliendo' ? Math.pow(u, 2.6) : u, t = P[0] + (P[1] - P[0]) * w;
  let a = 0, b = k.M.length - 1; while (b - a > 1) { const m = (a + b) >> 1; k.M[m].t <= t ? a = m : b = m; } const A = k.M[a], B = k.M[b], q = B.t > A.t ? (t - A.t) / (B.t - A.t) : 0, mix = (x, y) => x + (y - x) * q;
  const lento = (P[1] - P[0]) / (P[4] - P[3]); if (!k.pausa || k.toca) for (const g of k.golpes) if (g.t <= t && g.t > (k.tv ?? t) && t - (k.tv ?? t) < 0.05) son.golpe({ ...g, E: g.E * 1.6 }, 0, lento, 1); k.tv = t;
  const a4 = mix(A.a4, B.a4) + k.vueltas * TAU / 15, d = a4 - r.a[4], e = { ...estadoSim(), th: mix(A.th, B.th), f: mix(A.f, B.f) }; e.a = r.a.map((x, i) => x + d * [-1 / 5040 * -1, -1 / 720, 1 / 90, -1 / 12, 1][i]); k.ver = e;
  if (est.faseV !== P[2]) { est.faseV = P[2]; $('#faseN').textContent = FASES[P[2]][0]; $('#faseT').textContent = FASES[P[2]][1]; }
  const iP = k.partes.indexOf(P); if (k.iV !== iP) { k.iV = iP; [...$('#tramos').children].forEach((n, i) => n.classList.toggle('ya', i <= iP)); }
  if (!k.toca) $('#rTic').value = k.p / k.T; $('#lento').textContent = `${num(t - k.partes[iP < 7 ? 0 : 7][0], 4)} s · ${num(Math.max(1, 1 / lento))} veces más lento`;
}
const estadoSim = () => ({ a: r.a, th: r.th, f: r.f, arbol: r.arbol, corona: r.corona, rCorona: r.rCorona, canon: r.canon, min: r.min, hor: r.hor });

/* ================= Selección, luces y transparencias ================= */
const C_SEL = new THREE.Color(0.95, 0.90, 0.78), C_DE = new THREE.Color(0.85, 0.40, 0.03), C_A = new THREE.Color(0.08, 0.24, 0.95);
const VELO = { tic: { pAncora: 1, pVolante: 1, espiral: 1, volante: [0, 1, 2, 5], pRodaje: 1, aro: 1, minutero: 1, horaria: 1, segundero: 1, segundos: .75 } };
function brillos(dt) {
  const v = VELO[est.modo === 'tic' && est.tic ? 'tic' : ''] || {}, f = est.sel && FICHAS[est.sel];
  for (const id of ids) {
    const p = piezas[id], q = v[id] || 0, k = Math.min(1, dt * 5), obj = q ? (typeof q === 'number' ? q : 1) : 0;
    p.fantasma += (obj - p.fantasma) * k; if (Math.abs(p.fantasma - obj) < 0.004) p.fantasma = obj;
    const col = !f ? null : id === est.sel ? C_SEL : f.de.includes(id) ? C_DE : f.a.includes(id) ? C_A : null;
    p.color.lerp(col || NEGRO, Math.min(1, dt * 8)); const vibra = id === est.sel ? 0.82 + 0.18 * Math.sin(reloj * 4) : 1;
    const at = f && !col ? 0.42 : 1; p.aten = (p.aten ?? 1) + (at - (p.aten ?? 1)) * Math.min(1, dt * 7);
    p.mats.forEach((m, i) => {
      m.userData.u.uAten.value = p.aten;
      const g = p.velo || q; const x = Array.isArray(g) ? (g.includes(i) ? p.fantasma : 0) : p.fantasma; if (Array.isArray(q)) p.velo = q;
      m.userData.u.uFantasma.value = x; if (m.transparent !== x > 0.01) { m.transparent = x > 0.01; m.depthWrite = !(x > 0.01); m.needsUpdate = true; }
      m.userData.u.uLuz.value.set(p.color.r * vibra, p.color.g * vibra, p.color.b * vibra);
    });
    if (p.sombraV !== p.fantasma > 0.5) { p.sombraV = p.fantasma > 0.5; p.grupo.traverse(m => { if (!m.isMesh) return; const i = m.parent === p.interior ? p.interior.children.indexOf(m) : -1; m.castShadow = !(p.sombraV && (!Array.isArray(q) || q.includes(i))) && !m.material.alphaMap; }); }
    if (id === 'pRodaje' && p.texto) p.texto.visible = p.fantasma < 0.1;
  }
}
const NEGRO = new THREE.Color(0, 0, 0);
const rayo = new THREE.Raycaster(), rat = new THREE.Vector2();
function pica(x, y, solo) {
  rat.set(x / innerWidth * 2 - 1, 1 - y / innerHeight * 2); rayo.setFromCamera(rat, E.cam);
  const ms = []; for (const id of solo || ids) { const p = piezas[id]; if (p.grupo.visible && p.quita < 0.1) p.interior.traverse(o => { if (o.isMesh && o.userData.pieza && (o.material.userData.u?.uFantasma.value || 0) < 0.3) ms.push(o); }); }
  const h = rayo.intersectObjects(ms, false)[0]; return h ? h.object.userData.pieza : null;
}
// el dedo es más gordo que un áncora: si cae en el fondo, vale la pieza que haya al lado
function picaDedo(e) {
  const p = pica(e.clientX, e.clientY); if (e.pointerType !== 'touch' || (p && !['platina', 'caja', 'aro'].includes(p))) return p;
  for (const d of [8, 15]) for (let i = 0; i < 8; i++) { const q = pica(e.clientX + d * Math.cos(i * Math.PI / 4), e.clientY + d * Math.sin(i * Math.PI / 4)); if (q && !['platina', 'caja', 'aro'].includes(q)) return q; } return p;
}
function elegir(id) {
  est.sel = id; const f = $('#ficha'); f.hidden = !id; $('#hilos').innerHTML = ''; hilos = null; document.body.classList.toggle('con-ficha', !!id); if (!id) return;
  const d = FICHAS[id]; f.querySelector('h2').textContent = d.n; f.querySelector('.frase').textContent = d.f;
  const lista = (el, xs, x0) => { el.replaceChildren(...(xs.length ? xs.flatMap((x, i) => { const b = document.createElement('button'); b.textContent = FICHAS[x].n; b.onclick = () => elegir(x); return i ? [document.createTextNode(i === xs.length - 1 ? ' y ' : ', '), b] : [b]; }) : [document.createTextNode(x0 || 'nadie')])); };
  lista($('#de'), d.de, d.de0); lista($('#a'), d.a, d.a0);
  f.querySelectorAll('dt')[0].textContent = d.fijo ? 'Se apoya en' : 'Recibe de'; f.querySelectorAll('dt')[1].textContent = d.fijo ? 'Sujeta a' : 'Pasa a'; f.querySelector('dl').hidden = d.fijo && !d.de.length && !d.a.length;
  textoQuitar(); const vis = x => piezas[x].grupo.visible;
  hilos = { de: d.de.filter(vis), a: d.a.filter(vis) }; const s = $('#hilos'); s.innerHTML = [...hilos.de.map(() => ['#a86200', 'de']), ...hilos.a.map(() => ['#233a78', 'a'])].map(([c]) => `<path class="s"/><path class="t" style="stroke:${c}"/><text style="fill:${c}"></text>`).join('');
}
function textoQuitar() { const id = est.sel; if (!id) return; const d = FICHAS[id], q = est.quitadas.has(id), b = $('#quitar'), s = $('#ficha .sin'); b.hidden = !!d.unica; b.textContent = q ? 'Devolver a su sitio' : 'Quitar esta pieza'; s.textContent = d.unica || (q ? d.sin : ''); s.hidden = !s.textContent; }
let hilos = null; const v3 = new THREE.Vector3();
const centroDe = id => { const p = piezas[id]; const off = { pBarrilete: [-3, 8, 3], pRodaje: [8.5, -6.5, 3], pAncora: [-8, -3.6, 3], pVolante: [-10, 5, 4.6], caja: [-12, -12, 4], platina: [-9, -9, 0], aro: [0, -14.8, 5], corona: [21, 0, 2.2], minutero: [0, 0, 5.5], horaria: [0, 0, 5], trinquete: [0, 0, 3.4] }[id]; const z = { barrilete: 2, muelle: 1.9, centro: .4, tercera: 1.1, segundos: 1.7, escape: 2.3, ancora: 2.3, volante: 3.6, espiral: 4, rochete: 3.5, ruedaCorona: 3.5, canon: 3.5, minuteria: 3.4, horas: 3.9, segundero: 3.8 }[id] || 0; v3.copy(p.grupo.position); if (off) { v3.x = p.grupo.position.x + off[0] - (id === 'trinquete' || id === 'minutero' || id === 'horaria' ? 0 : p.base.x); v3.y += off[1]; v3.z += off[2]; } else v3.z += z;
  if (id === 'minutero' || id === 'horaria') { const a = p.interior.rotation.z, L = id === 'minutero' ? 9 : 5.5; v3.x -= Math.sin(a) * L; v3.y += Math.cos(a) * L; } if (id === 'espiral') { v3.x -= 1.8; v3.y -= 1.8; } if (id === 'muelle') v3.y -= 3.4; if (id === 'rochete') v3.y += 3.2; if (id === 'canon') v3.y -= .8;
  v3.project(E.cam); return [(v3.x + 1) / 2 * innerWidth, (1 - v3.y) / 2 * innerHeight]; };
function pintaHilos() {
  if (!hilos) return; const n = $('#hilos').children, c = centroDe(est.sel); let i = 0; const ocup = [];
  const traza = (id, viene) => {
    const o = centroDe(id), [p, q] = viene ? [o, c] : [c, o], dx = q[0] - p[0], dy = q[1] - p[1], l = Math.hypot(dx, dy) || 1, k = Math.min(60, l * 0.28), d = `M${p[0]} ${p[1]}Q${(p[0] + q[0]) / 2 - dy / l * k} ${(p[1] + q[1]) / 2 + dx / l * k} ${q[0]} ${q[1]}`;
    n[i].setAttribute('d', d); n[i + 1].setAttribute('d', d); const t = n[i + 2]; const rep = !viene && hilos.de.includes(id); let ty = o[1] + (o[1] > c[1] ? 24 : -14); if (!rep) for (const [x, y] of ocup) if (Math.abs(x - o[0]) < 150 && Math.abs(y - ty) < 20) ty = y + (o[1] > c[1] ? 21 : -21); if (!rep) ocup.push([o[0], ty]);
    t.setAttribute('x', lim(o[0], 80, innerWidth - 80)); t.setAttribute('y', lim(ty, 20, innerHeight - 20)); t.textContent = rep ? '' : FICHAS[id].n; if (viene && hilos.a.includes(id)) t.style.fill = '#1b1a18'; i += 3;
  }; hilos.de.forEach(x => traza(x, true)); hilos.a.forEach(x => traza(x, false));
}

/* ================= Quitar y devolver ================= */
function quitar(id) {
  if (est.quitadas.has(id)) { est.quitadas.delete(id); son.toca('pieza', 0.32, 0.55, tono(id)); son.toca('trinquete', 0.25, 0.62, 0.8); }
  else { est.quitadas.add(id); son.toca('trinquete', 0.3, 0, 0.8); son.toca('pieza', 0.36, 0.09, tono(id)); }
  textoQuitar(); faltan();
}
const tono = id => 0.62 + 0.9 * ((id.length * 37 + id.charCodeAt(1) * 13) % 23) / 23 * (id.startsWith('p') || id === 'caja' ? 0.4 : 1);
function faltan() {
  const d = $('#faltan'), q = [...est.quitadas]; d.hidden = !q.length; if (!q.length) return;
  d.replaceChildren(document.createTextNode(q.length > 1 ? 'Has quitado' : 'Has quitado'), ...q.map(id => { const b = document.createElement('button'); b.textContent = FICHAS[id].n; b.title = 'Devolver a su sitio'; b.setAttribute('aria-label', 'Devolver ' + FICHAS[id].n); b.onclick = () => quitar(id); return b; }));
  if (q.length > 1) { const b = document.createElement('button'); b.textContent = 'Devolverlo todo'; b.style.color = 'inherit'; b.onclick = () => { q.forEach(quitar); }; d.append(b); }
}

/* ================= Estado en una línea ================= */
let accion = null;
function estado() {
  const p = $('#estado'), b = $('#accion'), falta = Object.keys(r.hay).filter(x => !r.hay[x]), c = r.cuerda; let t = '', a = null;
  const libre = r.tramos.some(x => x.motor && Math.abs(r.v[x.fin]) * Math.abs(x.q) > 0.3 && c > 0.02), suelto = r.vArbol < -1;
  const d = desfase(), hayHora = r.hay.canon && !suelta('minutero');
  if (est.tic) t = 'Un tic dura <b>167 milésimas</b>. Aquí lo ves despacio.';
  else if (suelto && c > 0.05) t = '<b class="mal">El muelle se desenrolla hacia atrás</b>';
  else if (libre) t = '<b class="mal">Sin freno:</b> el muelle se está vaciando';
  else if (!r.marchando) {
    if (est.uv > 0.05) t = '<b>Parado</b>, a medio desmontar';
    else if (falta.some(x => ['ancora', 'volante', 'espiral', 'muelle', ...PIEZAS_TREN].includes(x))) t = '<b class="mal">Parado:</b> le falta una pieza';
    else if (c < 0.12) { t = '<b class="mal">Parado:</b> el muelle está vacío'; if (r.hay.corona) a = ['Dale cuerda', () => ir('cuerda')]; } else t = '<b>Arrancando</b>';
  } else {
    const h = Math.abs(d), txt = h < 1.5 ? '<b>En hora</b>' : `<b>${d > 0 ? 'Adelanta' : 'Atrasa'} ${h < 90 ? num(h) + ' s' : h < 5400 ? num(h / 60) + ' min' : num(h / 3600, 1) + ' h'}</b>`;
    t = `${hayHora ? txt : '<b>Andando</b>'} · ${num(r.ampl / G)}° de amplitud · cuerda para ${num(c * 7)} h`; const mala = hayHora && r.hay.minuteria && r.hay.horas && !suelta('horaria') && Math.abs(atrasoHoras()) > 90; if (mala) t = '<b class="mal">La aguja de las horas</b> se quedó atrás';
    if ((h >= 1.5 || mala) && hayHora && !est.correPuls && !ajuste) a = ['Poner en hora', ponerEnHora];
  }
  if (p.dataset.t !== t) { p.dataset.t = t; p.innerHTML = t; }
  accion = a && a[1]; b.hidden = !a; if (a && b.textContent !== a[0]) b.textContent = a[0];
}

/* ================= Modos ================= */
function ir(m) {
  if (m === 'cuentas') { abrirHoja('cuentas'); return; }
  terminarIntro(); const antes = est.modo; if (antes === m && m !== 'reloj') m = 'reloj'; if (antes === 'tic' && m !== 'tic') salirTic();
  if (antes === 'desmontar' && m !== 'desmontar') { est.u = 0; $('#rDes').value = 0; }
  if (m !== 'desmontar' && est.uv > 0.2) est.u = 0;
  est.modo = m; elegir(null); document.body.classList.toggle('libre', m === 'reloj'); document.body.classList.toggle('despiece', m === 'desmontar');
  document.querySelectorAll('nav button').forEach(b => { const s = b.dataset.ir === m; b.setAttribute('aria-pressed', s); if (s) b.scrollIntoView({ block: 'nearest', inline: 'center', behavior: quieto ? 'auto' : 'smooth' }); });
  document.querySelectorAll('#panel section').forEach(s => s.hidden = s.dataset.modo !== m);
  if (m === 'tic') entrarTic(); if (m === 'regular') limpiaMarcha(); if (m === 'desmontar') textoPaso(); irA(VISTAS[m]()); panel(); estado();
}
let hoja = null;
function abrirHoja(q) { hoja = q; $('#hoja>div').innerHTML = q === 'cuentas' ? hojaCuentas() : hojaReal(); $('#hoja').showModal(); $('#hoja>div').scrollTop = 0; $('#bReal').setAttribute('aria-expanded', q === 'real'); }
$('#hoja').addEventListener('close', () => { hoja = null; $('#bReal').setAttribute('aria-expanded', false); }); $('#hoja').addEventListener('click', e => { if (e.target === $('#hoja') || e.target.closest('.cerrar')) $('#hoja').close(); });
function textoPaso() {
  const u = est.u; let i = -1; ORDEN.forEach((_, k) => { if (u > ini(k) + VENT * 0.3) i = k; }); const t = i < 0 ? 'Arrastra el tornillo: las piezas saldrán en el orden en que las sacaría un relojero.' : PASOS[ORDEN[i][0]];
  if ($('#paso').textContent !== t) { $('#paso').textContent = t; if (i > est.iPaso) { son.toca('trinquete', 0.22, 0, 0.75); son.toca('pieza', 0.3, 0.05, tono(ORDEN[i][0])); } else if (i < est.iPaso) son.toca('pieza', 0.2, 0, tono(ORDEN[i + 1]?.[0] || 'caja') * 0.8); } est.iPaso = i;
}
function panel() {
  if (est.modo === 'cuerda') {
    const c = r.cuerda / VUELTAS_CUERDA, n = 46; let d = ''; const W = 300;          // el muelle como onda: más prieta cuanta más cuerda
    for (let i = 0; i <= 460; i++) { const x = i / 460, k = x < c ? 1 : 0, fase = x * n * TAU / 2, A = x < c ? 11 : Math.max(0.0, 11 * Math.exp(-(x - c) * 60)); d += (i ? 'L' : 'M') + (x * W).toFixed(2) + ' ' + (15 + A * Math.sin(fase)).toFixed(2); }
    if (est.nv !== c.toFixed(3)) { est.nv = c.toFixed(3); $('#nivel').setAttribute('d', d); }
    const h = r.cuerda * 7; $('#tCuerda').textContent = c > 0.995 ? 'A tope. El muelle ya no admite más: tiene cuerda para casi 45 horas.' : r.cuerda < 0.05 ? 'El muelle está vacío. Gira la corona, o mantén pulsado el botón.' : `Le quedan ${num(h)} horas. Arrastra la corona hacia arriba o abajo y fíjate en las espiras del muelle: se aprietan contra el centro.`;
    $('#bCuerda').disabled = !r.hay.corona;
  } else if (est.modo === 'regular') {
    const m = calculaMarcha(), v = m === null ? null : Math.round(m); $('#marcha').textContent = !r.marchando ? 'Parado' : v === null ? 'Escuchando…' : (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v) + ' s al día';
    $('#tMarcha').textContent = !r.marchando ? 'Sin latido no hay nada que medir.' : v === null ? 'Contando golpes del escape.' : v === 0 ? 'Clavado. Ni un segundo de error al día.' : `En un mes ${v > 0 ? 'adelantaría' : 'atrasaría'} ${num(Math.abs(v) * 30 / 60, Math.abs(v) < 20 ? 1 : 0)} minutos.`; pintaCrono();
  } else if (est.modo === 'desmontar') textoPaso();
}

/* ================= Entrada ================= */
const dedos = new Map(); let toque = null, pellizco = 0;
const cambiaVista = () => { if (!manda) { Object.assign(meta, vista); manda = 1; } };
lienzo.addEventListener('pointerdown', e => {
  son.arrancar(); if (intro) terminarIntro(); lienzo.setPointerCapture(e.pointerId); dedos.set(e.pointerId, [e.clientX, e.clientY]);
  if (dedos.size === 1) { const p = picaDedo(e); toque = { x: e.clientX, y: e.clientY, t: performance.now(), mov: 0, corona: p === 'corona' && est.uv < 0.01 && !est.tic, p }; lienzo.classList.add('agarra'); } else { toque = null; pellizco = 0; }
});
lienzo.addEventListener('pointermove', e => {
  const a = dedos.get(e.pointerId); if (!a) { if (e.pointerType === 'mouse' && !e.buttons) hover = [e.clientX, e.clientY]; return; } const dx = e.clientX - a[0], dy = e.clientY - a[1]; a[0] = e.clientX; a[1] = e.clientY;
  if (dedos.size === 2) { const [p, q] = [...dedos.values()], l = Math.hypot(p[0] - q[0], p[1] - q[1]); cambiaVista(); if (pellizco) meta.d = lim(meta.d * pellizco / l, 12, 420); pellizco = l; return; }
  if (!toque) return; toque.mov += Math.abs(dx) + Math.abs(dy); if (toque.mov < 6) return;
  if (toque.corona) { const d = Math.abs(dy) * 0.045; if (dy) { toque.s ??= Math.sign(dy); if (Math.sign(dy) === toque.s) girarCorona(d); else { r.corona -= d * 0.6; toque.r = (toque.r || 0) + d; if (toque.r > 0.45) { toque.r = 0; son.toca('trinquete', 0.1, 0, 1.4, 0.3); } } } }
  else { cambiaVista(); meta.az = meta.az - dx * 0.28; meta.el = lim(meta.el - dy * 0.24, 0, est.uv > 0.05 ? 78 : 72); }
});
const suelto = e => { if (!dedos.delete(e.pointerId)) return; lienzo.classList.remove('agarra'); if (toque && e.type === 'pointerup' && toque.mov < 7 && performance.now() - toque.t < 500) elegir(toque.p === est.sel ? null : toque.p); if (!dedos.size) toque = null; pellizco = 0; };
lienzo.addEventListener('pointerup', suelto); lienzo.addEventListener('pointercancel', suelto);
lienzo.addEventListener('wheel', e => { e.preventDefault(); if (intro) terminarIntro(); cambiaVista(); meta.d = lim(meta.d * Math.exp(lim(e.deltaY, -90, 90) * 0.0016), 12, 420); }, { passive: false });
// el reloj cede un poco y vuelve: se puede girar
{ let a = 0; window.Amago?.(lienzo, g => { meta.az += (a - g) * 9; a = g; }, { puede: () => !intro && !manda && est.modo === 'reloj' }); }
lienzo.addEventListener('dblclick', () => irA(VISTAS[est.modo]?.() || VISTAS.reloj()));
let hover = null;
const mantener = (b, k) => { const on = e => { if (e.type === 'keydown' && e.key !== ' ' && e.key !== 'Enter') return; if (e.type === 'keydown') e.preventDefault(); son.arrancar(); est[k] = true; est.ritmo = 0; }, off = () => { if (!est[k]) return; est[k] = false; if (k === 'correPuls') { limpiaMarcha(); if (r.marchando) ponerEnHora(); } }; b.addEventListener('pointerdown', e => { b.setPointerCapture(e.pointerId); on(e); }); b.addEventListener('keydown', on); for (const t of ['pointerup', 'pointercancel', 'keyup', 'blur']) b.addEventListener(t, off); b.addEventListener('contextmenu', e => e.preventDefault()); };
mantener($('#bCuerda'), 'cuerdaPuls'); mantener($('#bCorre'), 'correPuls');
document.querySelectorAll('nav button').forEach(b => b.onclick = () => { son.arrancar(); ir(b.dataset.ir); });
$('#ficha .cerrar').onclick = () => elegir(null); $('#quitar').onclick = () => { son.arrancar(); quitar(est.sel); }; $('#accion').onclick = () => accion?.();
$('#bSonido').onclick = e => { const on = !(son.on && son.ctx); son.poner(on ? true : !son.on); e.currentTarget.setAttribute('aria-pressed', son.on); }; $('#bReal').onclick = () => abrirHoja('real');
$('#rDes').oninput = e => { est.u = +e.target.value; son.arrancar(); if (manda) { manda = 0; } textoPaso(); }; $('#rReg').oninput = e => { let v = +e.target.value; if (Math.abs(v) < 0.02) v = 0; regular(v); };
const rT = $('#rTic'); rT.oninput = () => { if (est.tic) { est.tic.toca = true; est.tic.p = +rT.value * est.tic.T * 0.9999; } }; rT.onchange = () => { if (est.tic) { est.tic.toca = false; est.tic.pausa = true; $('#bPausa').textContent = 'Seguir'; } };
$('#bPausa').onclick = () => { const k = est.tic; if (k) { k.pausa = !k.pausa; $('#bPausa').textContent = k.pausa ? 'Seguir' : 'Pausa'; } };
addEventListener('keydown', e => { if (e.key === 'Escape' && !hoja) { if (est.sel) elegir(null); else if (est.modo !== 'reloj') ir('reloj'); } });
addEventListener('resize', () => { E.medir(); if (!intro && !manda) irA(VISTAS[est.modo]?.() || VISTAS.reloj()); });

/* ================= Bucle ================= */
let prev = performance.now(), reloj = 0, lentoUI = 0, zf = 0;
function fotograma(ahora) {
  if (!parado) requestAnimationFrame(fotograma);
  let ms = ahora - prev; prev = ahora; if (ms < 0) ms = 0; paso(ms / 1000); if (!parado) E.vigilar(ms);
}
function paso(dt) {
  let dv = Math.min(dt, 0.4); if (dt > 0.35 && !est.tic) { saltoLargo(dt); dt = 0.016; } dt = Math.min(dt, 0.35); reloj += dt;
  est.uv += (est.u - est.uv) * Math.min(1, dt * 7); if (Math.abs(est.u - est.uv) < 5e-4) est.uv = est.u;
  if (est.modo === 'tic' && est.esperaTic && r.marchando && !ajuste && est.uv < 0.001 && !est.montando) entrarTic();
  if (!est.tic) {
    presencia(); pasoCuerda(dt); const t0 = r.t, a3 = r.a.slice(), corre = est.correPuls && acelerar(dt, 3600); r.avanzar(dt); pasoAjuste(dt);
    const cerca = lim(1.25 - (vista.d - 25) / 130, 0.45, 1);
    for (const e of r.eventos) { if (e.tipo === 'caida') anotaGolpe(e); if (!corre) son.golpe(e, e.t - t0, 1, cerca); else if (e.tipo === 'caida') son.golpe(e, e.t - t0, 1, 0.3); } r.eventos.length = 0;
    // zumbido: dientes por segundo de la rueda libre más rápida
    let hz = 0; if (dt > 0) { for (const t of r.tramos) if (t !== r.tEsc || !r.hay.ancora) hz = Math.max(hz, Math.abs(r.v[t.fin]) / TAU * [84, 80, 75, 84, 15][t.fin] * [30, 6, 1.4, 0.5, 0.06][t.fin]); hz = Math.max(hz, Math.abs(r.vArbol) / TAU * 60 * 8); if (corre) hz = Math.max(hz, 160); } son.zumbido(hz);
  } else { pasoTic(dt); son.zumbido(0); }
  pasoIntro(dv); camara(dv); aplicarCamara(dv); colocar(est.tic ? est.tic.ver || estadoSim() : estadoSim(), dt); brillos(dt);
  if (hover) { const p = pica(...hover); lienzo.classList.toggle('pieza', !!p); hover = null; }
  E.pinta(); pintaHilos(); lentoUI += dt; if (lentoUI > 0.12) { lentoUI = 0; estado(); panel(); }
  zf++;
}
let parado = false;
document.addEventListener('visibilitychange', () => { if (!document.hidden) prev = Math.min(prev, performance.now()); });
document.body.classList.add('libre'); if (!intro) document.body.classList.remove('intro'); if (quieto) { Object.assign(vista, VISTAS.reloj()); Object.assign(meta, vista); }
// ganchos para las pruebas automáticas
window.tictac = { r, est, E, piezas, vista, meta, ir, quitar, elegir, paso, desfase, horaMostrada, horaReal, son, ESPIRAS, sinIntro: terminarIntro, pica, get marcha() { return calculaMarcha(); }, set parado(v) { parado = v; if (!v) { prev = performance.now(); requestAnimationFrame(fotograma); } }, salta: () => { Object.assign(vista, meta); } };
requestAnimationFrame(t => { prev = nace; fotograma(performance.now()); });
