import * as THREE from '../lib/three.module.min.js';
import { TAU } from './perfiles.js';
import { DIA, SEMANA, FECHA } from './calibre.js';
import { PULSO, pasoMotor, tension } from './motor.js';
import { Hora, CADENA, ahora } from './hora.js';
import { Estudio } from './estudio.js';
import { construir } from './piezas.js';
import { FICHAS, ORDEN, PISOS, PASOS, FASES, DIAS } from './textos.js';
import { Sonido } from './sonido.js';
import { hojaCuentas, hojaReal } from './hojas.js';

const $ = s => document.querySelector(s), G = Math.PI / 180;
const lim = (x, a, b) => Math.max(a, Math.min(b, x)), suave = x => { x = lim(x, 0, 1); return x * x * (3 - 2 * x); };
const env = (x, m = TAU) => x - m * Math.round(x / m), mod = (x, m) => ((x % m) + m) % m;
const quieto = matchMedia('(prefers-reduced-motion:reduce)').matches, bajo = matchMedia('(max-width:900px) and (orientation:portrait),(max-width:560px)');
const num = (x, d = 0) => x.toLocaleString('es-ES', { minimumFractionDigits: d, maximumFractionDigits: d }), dos = x => String(x).padStart(2, '0');

/* ================= Escena ================= */
const lienzo = $('#c'), E = new Estudio(lienzo), { raiz, piezas } = construir(), h = new Hora(), son = new Sonido(); E.esc.add(raiz);
const ids = Object.keys(FICHAS);
for (const id of ids) Object.assign(piezas[id], { fantasma: 0, quita: 0, aten: 1, color: new THREE.Color() });
const est = { modo: 'reloj', u: 0, uv: 0, k: 0, quitadas: new Set(), sel: null, gasto: 0, aro: 0, aroMeta: null, contando: false, corre: 0, tira: 0, tirando: false, viaje: null, seg: null, alisa: 0 };

/* ================= El motor, segundo a segundo ================= */
let cont = ahora().s, pol = h.t.rotor % 2, act = null, cola = [];
const voltios = () => est.quitadas.has('pila') ? 0 : tension(est.gasto);
const debil = () => voltios() < 1.36;               // con la pila baja, muchos relojes avisan saltando de dos en dos
function disparar() {
  const par = mod(h.t.rotor, 2), t = pasoMotor(voltios(), pol === par ? 1 : -1); act = { t, ms: 0, s: pol ? -1 : 1 }; pol ^= 1;
  t.fin === 1 ? son.tic() : son.tiembla();
}
const rematar = () => { if (act) { h.avanzar(act.t.fin); act = null; } };
function marchar(dt) {
  const antes = Math.floor(cont); cont += dt; const n = Math.floor(cont) - antes;
  if (act) { act.ms += dt * 1000; if (act.ms > act.t.T) rematar(); }
  if (!h.conMotor || est.tirando) { cola = []; rematar(); return; }
  if (n > 2) { rematar(); cola = []; if (pasoMotor(voltios(), 1).fin === 1) h.avanzar(n); return; }
  for (let i = 0; i < n; i++) { if (!debil()) cola.push(cont); else if ((antes + 1 + i) % 2 === 0) cola.push(cont, cont + 0.22); }
  while (cola.length && cola[0] <= cont) { cola.shift(); rematar(); disparar(); }
}
// Avance rápido, para el calendario y el aro
function correr(dt, vel) { rematar(); cola = []; h.avanzar(dt * vel); }
function asentar() { for (const k of CADENA) h.t[k] = Math.floor(h.t[k] + 1e-6); pol = mod(h.t.rotor, 2); cont = Math.floor(cont) + ahora().s % 1; }
function ponerEnHora() { rematar(); cola = []; h.ponerEn(ahora()); cont = ahora().s; pol = mod(h.t.rotor, 2); est.alisa = 1.4; est.viaje = null; }

/* ================= Un segundo, muy despacio ================= */
const DUR = { vibra: 5, cuenta: 6.5, pulso: 4.5, giro: 4.5, freno: 4, reposo: 4 };
function entrarSegundo() {
  rematar(); cola = []; asentar(); const t = pasoMotor(1.55, 1), ms = f => t.q.findIndex(f) * t.paso, a = ms(x => x > 0.45), b = ms(x => x > Math.PI);
  const lin = [[0, 1 / 4096, 'vibra'], [1 / 4096, 1, 'cuenta'], [1, 1 + a / 1000, 'pulso'], [1 + a / 1000, 1 + b / 1000, 'giro'], [1 + b / 1000, 1.05, 'freno'], [1.05, 1.0901, 'reposo']];
  let T = 0; for (const p of lin) { p.push(T); T += DUR[p[2]]; p.push(T); }
  est.seg = { t, partes: lin, T, p: 0, pausa: false, vueltas: 0, reloj: performance.now(), iV: -1, ver: null };
  $('#tramos').innerHTML = lin.map(p => `<i style="flex:${DUR[p[2]]}"></i>`).join(''); $('#bPausa').textContent = 'Pausa';
}
function salirSegundo() { const k = est.seg; if (!k) return; est.seg = null; const s = (performance.now() - k.reloj) / 1000; cont += s; if (h.conMotor) h.avanzar(Math.round(s) - k.vueltas); pol = mod(h.t.rotor, 2); est.alisa = 1; $('#cuenta').hidden = true; }
function pasoSegundo(dt) {
  const k = est.seg; if (!k.pausa && !k.toca) { k.p += dt; if (k.p >= k.T) { k.p -= k.T; if (h.conMotor) h.avanzar(1); k.vueltas++; } }
  const P = k.partes.find(p => k.p < p[4]) || k.partes.at(-1), i = k.partes.indexOf(P), u = lim((k.p - P[3]) / (P[4] - P[3]), 0, 1), t = P[2] === 'cuenta' ? Math.pow(2, 15 * u) / 32768 : P[0] + (P[1] - P[0]) * u;
  const ms = (t - 1) * 1000, n = P[2] === 'cuenta' ? Math.min(32767, Math.floor(Math.pow(2, 15 * Math.min(1, u * 1.02)))) : 0, on = h.conMotor && ms >= 0 && ms < PULSO;
  const antes = k.ver; k.ver = { fase: P[2], u, extra: h.conMotor ? k.t.giro(Math.max(0, ms)) / Math.PI : 0, campo: on ? (mod(h.t.rotor, 2) ? -1 : 1) : 0, n, osc: P[2] === 'vibra' ? k.p * 8 / DUR.vibra * TAU : reloj * 60 };
  if (antes && !k.toca && antes.extra < 0.5 && k.ver.extra >= 0.5) son.tic(0.6);
  if (k.iV !== i) { k.iV = i; $('#faseN').textContent = FASES[P[2]][0]; $('#faseT').textContent = P[2] === 'pulso' && mod(h.t.rotor, 2) ? FASES.pulso[1].replace(/polo rojo/g, 'polo azul') : FASES[P[2]][1]; [...$('#tramos').children].forEach((e, j) => e.classList.toggle('ya', j <= i)); $('#cuenta').hidden = P[2] !== 'cuenta'; if (!manda) Object.assign(meta, VISTAS.segundo()); }
  if (n) [...$('#bits').children].forEach((e, j) => e.classList.toggle('si', !!(n >> j & 1)));
  if (!k.toca) $('#rSeg').value = k.p / k.T;
  $('#lento').textContent = P[2] === 'cuenta' ? `Van ${num(n)} vibraciones` : P[2] === 'vibra' ? `${num(DUR.vibra * 4096)} veces más lento` : `${num(Math.max(0, ms), 1)} ms · ${num((P[4] - P[3]) / (P[1] - P[0]))} veces más lento`;
}
$('#bits').innerHTML = '<li></li>'.repeat(15);

/* ================= De los tiempos a las piezas ================= */
const RUEDA = { segundero: 'segundos', minutero: 'canon', horaria: 'horas', a24: 'h24', aFecha: 'fecha', aDia: 'dia' };
const visto = {}; let salta = 0;
const extraAhora = () => est.seg ? est.seg.ver?.extra || 0 : act ? act.t.giro(act.ms) / Math.PI : 0;
const ALT = Object.fromEntries(ORDEN), IND = Object.fromEntries(ORDEN.map(([id], i) => [id, i])), nO = ORDEN.length, VENT = 0.2, SUBE = 11, ATRAS = new Set(['rotor', 'inter', 'segundos', 'tercera', 'centro', 'estator', 'bobina', 'circuito', 'cuarzo', 'pila', 'puente', 'fondo']);
const fuera = (id, u) => id in IND ? suave((u - IND[id] / (nO - 1) * (1 - VENT)) / VENT) : 0;
function colocar(dt) {
  const x = extraAhora(), k = est.alisa > 0 ? 1 - Math.exp(-dt * 7) : 1; est.alisa = Math.max(0, est.alisa - dt);
  for (const id of CADENA) {
    const a = h.angulo(id, x); if (visto[id] === undefined) visto[id] = a; const d = env(a - visto[id]);
    if (id === 'fecha' || id === 'dia') { const p = (id === 'dia' ? SEMANA : FECHA).paso; if (Math.abs(d) > p * 0.3 && !est.alisa && !salta) { salta = 0.3; son.salto(); } visto[id] += d * Math.min(k, 1 - Math.exp(-dt * 26)); }
    else visto[id] += d * k;
    piezas[id].interior.rotation.z = visto[id];
  }
  salta = Math.max(0, salta - dt);
  for (const a in RUEDA) piezas[a].interior.rotation.z = visto[RUEDA[a]];
  for (const s of piezas.saltadores.brazos) { const id = s.q === SEMANA ? 'dia' : 'fecha', f = mod(visto[id] / s.q.paso + 0.5, 1) - 0.5, alza = s.alza * Math.pow(Math.min(1, Math.abs(f) * 2), 0.8); s.b.rotation.z = s.lado * alza / s.largo; }
  piezas.aro.interior.rotation.z = -est.aro * 6 * G; piezas.corona2.interior.rotation.x = -est.aro * 6 * G * 120 / 7; piezas.corona.interior.rotation.x = est.giroCorona || 0;
  // cuarzo: las púas se doblan como en un diapasón
  { const q = est.seg?.ver, vivo = h.conMotor || !(['pila', 'circuito', 'cuarzo'].some(i => est.quitadas.has(i))), A = vivo ? (q ? 0.15 : 0.05) * Math.sin(q ? q.osc : reloj * 60) : 0; piezas.cuarzo.puas.forEach(({ m, x }, i) => { const p = m.geometry.attributes.position; for (let j = 0; j < x.length; j++) { const y = lim((1.5 - p.getY(j)) / 3.5, 0, 1); p.setX(j, x[j] + (i ? 1 : -1) * A * y * y); } p.needsUpdate = true; }); }
  // vuelta al reloj, correa y fondo
  const K = est.k, gira = suave((K - 0.22) / 0.5), sinCorrea = Math.max(suave(K / 0.36), suave(est.uv * 9)), tapa = suave((K - 0.68) / 0.32), lift = SUBE * suave(est.uv * 1.4);
  raiz.rotation.y = Math.PI * gira; raiz.position.z = 27 * Math.sin(Math.PI * gira);
  est.tira += ((est.tirando ? 1 : 0) - est.tira) * Math.min(1, dt * 12);
  for (const id of ids) {
    const p = piezas[id], g = p.grupo, no = est.quitadas.has(id); p.quita += lim((no ? 1 : 0) - p.quita, -dt / 0.7, dt / 0.7); const s = suave(p.quita), lado = ATRAS.has(id) ? -1 : 1;
    let z = (id === 'fondo' ? 0 : lift) + ((ALT[id] || 0) - (id in ALT ? SUBE : 0)) * fuera(id, est.uv) + 16 * lado * s, y = 0, ve = p.quita < 0.999, r = 0;
    if (id === 'corona' || id === 'corona2' || id === 'pulsador') { r = 9 * fuera('platina', est.uv) + 9 * s + (id === 'corona' ? 1.3 * est.tira : 0); z -= 16 * lado * s; }
    if (id === 'fondo') { z -= 26 * tapa; ve &&= tapa < 0.98; g.scale.setScalar(1 - 0.5 * tapa); } if (id === 'correa') { y = -150 * sinCorrea; z -= 16 * s; ve &&= sinCorrea < 0.99; }
    const a = g.rotation.z; g.position.set(p.base.x + r * Math.cos(a), p.base.y + r * Math.sin(a) + y, z); g.visible = ve; if (id !== 'fondo' || s > 0) g.scale.setScalar(Math.max(0.001, 1 - suave((p.quita - 0.5) / 0.5)) * (id === 'fondo' ? 1 - 0.5 * tapa : 1));
  }
}
// Líneas del campo: bolitas que recorren bobina, estator y rotor mientras hay corriente
const CAMPO = [[-1.46, -8.6, -3.55], [-4.7, -8.6, -3.5], [-5.85, -8.3, -2.75], [-5.9, -5.4, -2.15], [-4.2, -5.3, -2.12], [-2.6, -5.3, -2.12], [-1.46, -5.3, -3.2], [-0.3, -5.3, -2.12], [1.4, -5.3, -2.12], [2.95, -5.4, -2.15], [2.95, -8.3, -2.75], [1.8, -8.6, -3.5]].map(p => new THREE.Vector3(...p));
const via = new THREE.CatmullRomCurve3(CAMPO, true, 'catmullrom', 0.35), nB = 46, bolas = new THREE.InstancedMesh(new THREE.SphereGeometry(0.1, 10, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 2.1, 1.5) }), nB); bolas.frustumCulled = false; bolas.raycast = () => { }; raiz.add(bolas);
let flujo = 0; const mt = new THREE.Matrix4(), vv = new THREE.Vector3();
const campoAhora = () => est.seg ? est.seg.ver?.campo || 0 : act && act.ms < Math.max(PULSO, 70) ? act.s : 0;   // en directo se alarga lo justo para que el ojo lo pille
function campo(dt) {
  const c = campoAhora(); bolas.visible = !!c && est.k > 0.8; if (!bolas.visible) return; flujo += dt * 0.12 * c;
  for (let i = 0; i < nB; i++) { via.getPointAt(mod(i / nB + flujo, 1), vv); mt.makeTranslation(vv.x, vv.y, vv.z); bolas.setMatrixAt(i, mt); } bolas.instanceMatrix.needsUpdate = true;
}

/* ================= Cámara ================= */
const vista = { x: 0, y: 3, z: 3, d: 30, el: 40, az: -30, ap: 0.012 }, meta = { ...vista }; let manda = 0;
const alto = () => innerWidth / innerHeight, encaja = (w, a) => { const t = Math.tan(13 * G); return Math.max(a / 2 / t, w / 2 / t / alto()); };
const SEG = { vibra: [7.6, 0.8, 11, 11, 26, 24], cuenta: [6.6, 4.4, 14, 12, 22, 14], pulso: [1.5, -6.6, 14, 11, 24, -10], giro: [1.4, -4.6, 13, 11, 18, 12], freno: [1.4, -4.8, 11, 9, 14, 6], reposo: [0.5, -0.6, 26, 26, 14, -8] };
const VISTAS = {
  reloj: () => ({ x: 1, y: 0, z: 1, d: alto() < 1 ? encaja(54, 70) : encaja(56, 54), el: 15, az: 15, ap: 0.008 }),
  dorso: () => ({ x: -0.6, y: 0, z: 2, d: alto() < 1 ? encaja(47, 56) : encaja(48, 45), el: 17, az: -14, ap: 0.008 }),
  segundo: () => { const [x, y, w, a, el, az] = SEG[est.seg?.ver?.fase || 'vibra']; return { x, y, z: 2.2, d: alto() < 1 ? encaja(w * 0.95, a * 1.9) : encaja(w * 1.75, a * 1.25), el, az, ap: 0.007 }; },
  desmontar: () => { const k = suave(est.u * 2.2), b = VISTAS.reloj(), d = alto() < 1 ? encaja(80, 150) : encaja(120, 124); return { x: b.x + (alto() < 1 ? 9 : 3) * k, y: 0, z: 1 + 50 * k, d: b.d + (d - b.d) * k, el: 15 + 52 * k, az: 15 + 12 * k, ap: 0.008 - 0.004 * k }; },
  calendario: () => ({ x: alto() < 1 ? 0 : 1.5, y: -0.6, z: 1, d: alto() < 1 ? encaja(29, 40) : encaja(42, 27), el: 16, az: 12, ap: 0.008 }),
  aro: () => ({ x: alto() < 1 ? 1.5 : 4, y: 1, z: 2, d: alto() < 1 ? encaja(47, 58) : encaja(56, 44), el: 15, az: 14, ap: 0.008 }),
  pila: () => ({ x: 0, y: 0, z: 2, d: alto() < 1 ? encaja(40, 50) : encaja(54, 39), el: 14, az: 12, ap: 0.008 }),
};
const irA = v => { Object.assign(meta, v); manda = 0; }; let pie = 0, izq = 0, intro = quieto ? null : { t: 0 };
function camara(dt) {
  if (intro) {
    intro.t += dt; const kk = suave(suave((intro.t - 1.5) / 3.6)), b = VISTAS.reloj(), a = { x: 0, y: 6, z: 3, d: encaja(alto() < 1 ? 11 : 20, 10), el: 34, az: -26 + 5 * intro.t, ap: 0.013 };
    for (const c in a) vista[c] = c === 'd' ? Math.exp(Math.log(a.d) * (1 - kk) + Math.log(b.d) * kk) : a[c] + (b[c] - a[c]) * kk;
    if (intro.t > 4) document.body.classList.remove('intro'); if (intro.t > 5.2) finIntro();
  } else { if (!manda && est.modo === 'desmontar') Object.assign(meta, VISTAS.desmontar()); for (const c in meta) vista[c] += (meta[c] - vista[c]) * (1 - Math.exp(-dt * (quieto ? 30 : manda && (c === 'el' || c === 'az') ? 11 : 3))); }
  const { x, y, z, d, el, az } = vista, a = el * G, b = az * G, c = E.cam;
  c.position.set(x + d * Math.sin(a) * Math.sin(b), y - d * Math.sin(a) * Math.cos(b), z + d * Math.cos(a));
  const k = suave((el - 24) / 34), u = [-Math.cos(a) * Math.sin(b), Math.cos(a) * Math.cos(b), Math.sin(a)]; c.up.set(u[0] * k, 1 - k + u[1] * k, u[2] * k).normalize(); c.lookAt(x, y, z);
  const f = $('#panel'), conP = !intro && f.offsetHeight > 10, H = intro ? 0 : bajo.matches ? 20 + (conP ? f.offsetHeight * 0.5 : 8) : 24, W = conP && !bajo.matches ? -f.offsetWidth * 0.46 : 0, q = dt > 1 ? 1 : Math.min(1, dt * 4);
  pie += (H - pie) * q; izq += (W - izq) * q; c.setViewOffset(innerWidth, innerHeight, izq, pie, innerWidth, innerHeight);
  E.foco = d - 1.2 * Math.cos(a); E.apertura = vista.ap; const ex = est.uv > 0.01 || raiz.position.z > 0.5;
  E.sombra(ex ? 0 : lim(x, -4, 4), 0, 0, ex ? 34 + 26 * suave(est.uv * 2) : lim(d * 0.42, 17, 38));
}
function finIntro() { if (!intro) return; intro = null; document.body.classList.remove('intro'); irA(VISTAS[est.modo]()); }

/* ================= Luces, transparencias y selección ================= */
const NEGRO = new THREE.Color(0, 0, 0), C_SEL = new THREE.Color(0.95, 0.9, 0.78), C_DE = new THREE.Color(1.0, 0.3, 0.02), C_A = new THREE.Color(0.1, 0.55, 0.95), ROJO = new THREE.Color(1.5, 0.08, 0.04), AZUL = new THREE.Color(0.06, 0.3, 1.7), CAL = new THREE.Color(1.5, 0.62, 0.12), tmp = new THREE.Color();
const VELO = { segundo: { puente: 1, cuarzo: [0] }, dorso: { cuarzo: [0] }, calendario: { esfera: 1, horaria: 1, minutero: 1, segundero: 1 } };
const brilla = {};
function emisiones(dt) {                            // qué está encendido en cada momento
  const c = campoAhora(), f = est.seg?.ver?.fase, pon = (id, i, col, x) => { const k = id + i, o = brilla[k] ||= new THREE.Color(); tmp.copy(col).multiplyScalar(x); o.lerp(tmp, Math.min(1, dt * 16)); };
  const vivo = est.k > 0.5 ? 1 : 0; pon('estator', 0, c > 0 ? ROJO : AZUL, c ? vivo : 0); pon('estator', 1, c > 0 ? AZUL : ROJO, c ? vivo : 0); pon('bobina', 0, CAL, c ? 0.75 * vivo : 0); pon('circuito', 3, CAL, c ? vivo : 0);
  const v = est.seg ? 1 : 0; pon('circuito', 2, CAL, f === 'vibra' ? v * (0.5 + 0.5 * Math.sin(est.seg.ver.osc)) : f === 'cuenta' ? v * 0.8 : 0); pon('circuito', 1, CAL, f === 'vibra' || f === 'cuenta' ? 0.45 * v : 0); pon('circuito', 4, CAL, f === 'cuenta' ? 0.22 + 0.12 * Math.sin(reloj * 30) : 0);
  pon('cuarzo', 3, C_A, f === 'vibra' ? 0.5 : 0); pon('cuarzo', 4, C_A, f === 'vibra' ? 0.5 : 0);
}
function brillos(dt) {
  emisiones(dt); const v = VELO[est.modo] || {}, f = est.sel && FICHAS[est.sel];
  for (const id of ids) {
    const p = piezas[id], q = v[id], obj = q ? 1 : 0; if (Array.isArray(q)) p.velo = q; else if (q) p.velo = null;
    p.fantasma += (obj - p.fantasma) * Math.min(1, dt * 5); if (Math.abs(p.fantasma - obj) < 0.004) p.fantasma = obj;
    const col = !f ? null : id === est.sel ? C_SEL : f.de.includes(id) ? C_DE : f.a.includes(id) ? C_A : null; p.color.lerp(col || NEGRO, Math.min(1, dt * 8)); const vib = id === est.sel ? 0.82 + 0.18 * Math.sin(reloj * 4) : 1;
    p.aten += ((f && !col ? 0.42 : 1) - p.aten) * Math.min(1, dt * 7);
    p.mats.forEach((m, i) => { const u = m.userData.u, x = p.velo ? (p.velo.includes(i) ? p.fantasma : 0) : p.fantasma, e = brilla[id + i]; u.uAten.value = p.aten; u.uFantasma.value = x; if (m.transparent !== x > 0.01) { m.transparent = x > 0.01; m.depthWrite = x <= 0.01; m.needsUpdate = true; } u.uLuz.value.set(p.color.r * vib + (e?.r || 0), p.color.g * vib + (e?.g || 0), p.color.b * vib + (e?.b || 0)); });
    for (const o of p.deco) { o.material.opacity = 1 - (id === 'esfera' ? 0.45 : 1) * p.fantasma; o.material.color.setScalar(p.aten); }
    if (p.vidrio) p.vidrio.envMapIntensity = (0.9 + 1.1 * suave(est.uv * 3)) * p.aten;
    if (p.sv !== p.fantasma > 0.5) { p.sv = p.fantasma > 0.5; p.interior.traverse(o => { if (o.isMesh && o.userData.mat !== undefined) o.castShadow = !(p.sv && (!p.velo || p.velo.includes(o.userData.mat))); }); }
  }
}
const rayo = new THREE.Raycaster(), rat = new THREE.Vector2();
function golpes(x, y) {
  rat.set(x / innerWidth * 2 - 1, 1 - y / innerHeight * 2); rayo.setFromCamera(rat, E.cam); const ms = [];
  for (const id of ids) { const p = piezas[id]; if (p.grupo.visible && p.quita < 0.1) p.interior.traverse(o => { if (o.isMesh && o.userData.pieza && (o.material.userData.u?.uFantasma.value || 0) < 0.3) ms.push(o); }); } return rayo.intersectObjects(ms, false);
}
const pica = (x, y) => { const g = golpes(x, y), q = g.find(o => !o.object.userData.vidrio); return q ? q.object.userData.pieza : g[0]?.object.userData.pieza || null; };   // el cristal deja pasar el dedo
const GRANDES = ['platina', 'caja', 'esfera', 'correa', 'fondo', 'cristal'];
function picaDedo(e) { const p = pica(e.clientX, e.clientY); if (e.pointerType !== 'touch' || (p && !GRANDES.includes(p))) return p; for (const d of [8, 15]) for (let i = 0; i < 8; i++) { const q = pica(e.clientX + d * Math.cos(i * 45 * G), e.clientY + d * Math.sin(i * 45 * G)); if (q && !GRANDES.includes(q)) return q; } return p; }

/* ---------- Ficha e hilos ---------- */
let hilos = null; const cen = {}, SITIO = { caja: [-14.6, -14.6, 3.8], esfera: [0, 9, 2.3], aro: [11.4, -11.4, 3], cristal: [7, 7, 5.2], platina: [-8.6, -7.8, -0.2], correa: [0, -34, -5.5], fondo: [0, 0, -5.3], minutero: [0, 9, 3.7], horaria: [0, 5, 3.3], segundero: [0, 9, 4], segundos: [1.2, 1.2, -2.3], centro: [-1.4, -1, -1.3], canon: [0.9, 0.9, 0.5], horas: [1.6, -1.2, 0.9], puente: [0, 1.4, -3.7], estator: [-4.4, -5.3, -1.9], saltadores: [-2.6, -9.6, 1.3], corona: [24, 0, 0], corona2: [24, 0, 0], pulsador: [22.6, 0, 0], circuito: [-6.1, 6, -2.2] };
const caja3 = new THREE.Box3(); for (const id of ids) { if (SITIO[id]) { cen[id] = new THREE.Vector3(...SITIO[id]); continue; } caja3.makeEmpty(); for (const o of piezas[id].interior.children) if (o.geometry) { o.geometry.computeBoundingBox(); caja3.union(o.geometry.boundingBox); } cen[id] = caja3.getCenter(new THREE.Vector3()); }
const v3 = new THREE.Vector3(), aPantalla = v => { v.project(E.cam); return [(v.x + 1) / 2 * innerWidth, (1 - v.y) / 2 * innerHeight]; }, centroDe = id => aPantalla(v3.copy(cen[id]).applyMatrix4(piezas[id].interior.matrixWorld));
function elegir(id) {
  est.sel = id; const f = $('#ficha'), s = $('#hilos'); f.hidden = !id; s.innerHTML = ''; hilos = null; document.body.classList.toggle('con-ficha', !!id); if (!id) return; const d = FICHAS[id];
  f.querySelector('h2').textContent = d.n; f.querySelector('.frase').textContent = d.f;
  const lista = (el, xs, x0) => el.replaceChildren(...(xs.length ? xs.flatMap((x, i) => { const b = document.createElement('button'); b.textContent = FICHAS[x].n; b.onclick = () => elegir(x); return i ? [document.createTextNode(i === xs.length - 1 ? ' y ' : ', '), b] : [b]; }) : [document.createTextNode(x0 || 'nadie')]));
  lista($('#de'), d.de, d.de0); lista($('#a'), d.a, d.a0); const dt = f.querySelectorAll('dt'); dt[0].textContent = d.fijo ? 'Se apoya en' : 'Recibe de'; dt[1].textContent = d.fijo ? 'Sujeta o tapa' : 'Pasa a';
  textoQuitar(); const vis = x => piezas[x].grupo.visible; hilos = { de: d.de.filter(vis), a: d.a.filter(vis) };
  s.innerHTML = [...hilos.de.map(() => '#a8330a'), ...hilos.a.map(() => '#0d4f8f')].map(c => `<path class="s"/><path class="t" style="stroke:${c}"/><text style="fill:${c}"></text>`).join('');
}
function textoQuitar() { const id = est.sel; if (!id) return; const d = FICHAS[id], q = est.quitadas.has(id), b = $('#quitar'), s = $('#ficha .sin'); b.hidden = !!d.unica; b.textContent = q ? 'Devolver a su sitio' : 'Quitar esta pieza'; s.textContent = d.unica || (q ? d.sin : ''); s.hidden = !s.textContent; }
let pisosSvg = false;
function pintaHilos() {
  const s = $('#hilos');
  if (est.modo === 'desmontar' && est.uv > 0.86 && !est.sel) {     // nombres de cada piso
    if (!pisosSvg) { pisosSvg = true; s.innerHTML = PISOS.map(([, n]) => `<g><path class="piso"/><text style="text-anchor:start;fill:#14110f">${n}</text></g>`).join(''); }
    s.style.opacity = suave((est.uv - 0.86) / 0.12); const R = { cristal: 18.9, aro: 18.8, minutero: 0.9, aDia: 8.6, esfera: 14.2, dia: 10, arrDia: 7, canon: 2.3, platina: 11.8, tercera: 1.5, bobina: 3.6, pila: 9, cuarzo: -7.4, puente: 4.2, caja: 21.5, fondo: 16.3 }, az = vista.az * G;
    const ps = PISOS.map(([id]) => { const p = piezas[id].grupo.position, r = R[id], z = p.z + { cristal: 4.8, aro: 3, minutero: 3.6, aDia: 2.7, esfera: 2.2, dia: 1.6, arrDia: 1, canon: 0.5, platina: -0.4, tercera: -1.7, bobina: -2.2, pila: -2, cuarzo: -2.4, puente: -3.5, caja: 0.5, fondo: -5 }[id]; return aPantalla(v3.set(r * Math.cos(az), r * Math.sin(az), z)); });
    const xM = Math.min(innerWidth - (innerWidth < 560 ? 148 : 236), Math.max(...ps.map(p => p[0])) + 120), ys = []; ps.forEach((p, i) => ys.push(Math.max(p[1], i ? ys[i - 1] + 21 : 16)));
    [...s.children].forEach((g, i) => { const [x, y] = ps[i], q = piezas[PISOS[i][0]].quita < 0.5; g.style.display = q ? '' : 'none'; g.children[0].setAttribute('d', `M${x} ${y}L${xM - 26} ${y}L${xM - 6} ${ys[i]}`); g.children[1].setAttribute('x', xM); g.children[1].setAttribute('y', ys[i] + 5); if (innerWidth < 560) g.children[1].style.fontSize = '13px'; }); return;
  }
  if (pisosSvg) { pisosSvg = false; s.style.opacity = ''; if (est.sel) elegir(est.sel); else s.innerHTML = ''; }
  if (!hilos) return; const n = s.children, c = centroDe(est.sel); let i = 0; const ocup = [];
  const traza = (id, viene) => {
    const o = centroDe(id), [p, q] = viene ? [o, c] : [c, o], dx = q[0] - p[0], dy = q[1] - p[1], l = Math.hypot(dx, dy) || 1, k = Math.min(60, l * 0.28), d = `M${p[0]} ${p[1]}Q${(p[0] + q[0]) / 2 - dy / l * k} ${(p[1] + q[1]) / 2 + dx / l * k} ${q[0]} ${q[1]}`; n[i].setAttribute('d', d); n[i + 1].setAttribute('d', d);
    const t = n[i + 2], rep = !viene && hilos.de.includes(id); let ty = o[1] + (o[1] > c[1] ? 24 : -14); if (!rep) { for (const [x, y] of ocup) if (Math.abs(x - o[0]) < 150 && Math.abs(y - ty) < 20) ty = y + (o[1] > c[1] ? 21 : -21); ocup.push([o[0], ty]); }
    t.setAttribute('x', lim(o[0], 80, innerWidth - 80)); t.setAttribute('y', lim(ty, 20, innerHeight - 20)); t.textContent = rep ? '' : FICHAS[id].n; i += 3;
  }; hilos.de.forEach(x => traza(x, true)); hilos.a.forEach(x => traza(x, false));
}
function quitar(id) { const q = est.quitadas; q.has(id) ? q.delete(id) : q.add(id); h.falta = new Set(q); son.salto(); rematar(); textoQuitar(); faltan(); textos(); }
function faltan() { const d = $('#faltan'), q = [...est.quitadas]; d.hidden = !q.length; if (q.length) d.replaceChildren('Has quitado', ...q.map(id => { const b = document.createElement('button'); b.textContent = FICHAS[id].n; b.setAttribute('aria-label', 'Devolver ' + FICHAS[id].n); b.onclick = () => quitar(id); return b; })); }

/* ================= Textos vivos ================= */
const pon = (s, t) => { const e = $(s); if (e.textContent !== t) e.textContent = t; };
function textos() {
  const m = h.marca, H12 = Math.floor(m / 3600) % 12, tarde = mod(h.t.h24, DIA) >= 43200, hora = H12 + (tarde ? 12 : 0), seg = Math.floor(mod(h.t.segundos, 60)), min = Math.floor(m / 60) % 60;
  const falta = ['pila', 'cuarzo', 'circuito', 'bobina', 'estator', 'rotor'].find(i => est.quitadas.has(i)), corre = est.corre || est.viaje || est.seg || est.tirando;
  let t = `${dos(hora)}:${dos(min)}:${dos(seg)}, ${DIAS[h.diaMarcado]} ${h.fechaMarcada}`; if (falta) t = `Parado: falta ${{ pila: 'la pila', cuarzo: 'el cuarzo', circuito: 'el circuito', bobina: 'la bobina', estator: 'el estator', rotor: 'el rotor' }[falta]}`; else if (voltios() && pasoMotor(voltios(), 1).fin !== 1) t = 'Parado: la pila ya no puede'; else if (est.seg) t = 'El tiempo va a cámara lenta'; pon('#estado', t);
  $('#accion').hidden = !(h.desfase() > 4 && !corre) || !!falta;
  if (est.modo === 'calendario') { pon('#calG', `${dos(hora)}:${dos(min)}`); const s = mod(h.t.arrFecha, DIA), f = DIA - s; pon('#calT', s < 1500 ? 'Hecho. Los muelles han rematado el salto y sujetan el día y la fecha hasta mañana.' : f < 1260 ? 'Ahora empuja también el dedo de la fecha. Cuando el diente pasa el pico del muelle, salta solo.' : f < 3060 ? 'El dedo del día ya está empujando. Su aguja se mueve tan despacio que en la muñeca no se nota.' : 'He quitado la esfera de en medio. Las agujas pequeñas siguen puestas: así ves qué rueda mueve a cada una.'); }
  if (est.modo === 'aro') { const e = mod(h.t.canon / 60 - est.aro, 60); pon('#aroG', est.contando ? `${Math.floor(e)} min` : 'Aro libre'); pon('#aroT', est.contando ? (e < 15.02 ? 'Es lo que hay entre el triángulo y el minutero. Mientras siga en lo rojo, van menos de quince.' : 'Es lo que hay entre el triángulo y el minutero. Léelo en las cifras del aro.') : 'Lleva el triángulo rojo hasta el minutero y empieza a contar. También puedes arrastrar el aro o la corona de las 2.'); if (!est.tocaAro) $('#rAro').value = mod(est.aro, 60); }
  if (est.modo === 'pila') { const v = tension(est.gasto), p = pasoMotor(v, 1).fin === 1; pon('#pilaG', `${num(v, 2)} V`); pon('#pilaT', est.quitadas.has('pila') ? 'Sin pila no hay nada que gastar. Devuélvela a su sitio.' : !p ? 'El impulso ya no basta: el rotor empieza el giro, no llega y se vuelve. Fíjate en el segundero, tiembla sin avanzar.' : v < 1.36 ? 'Aviso de pila baja: el segundero descansa y salta de dos en dos. La hora sigue bien, pero le queda poco.' : est.gasto > 0.6 ? 'Más de la mitad gastada y el reloj no lo nota. La tensión apenas ha bajado.' : 'La pila de óxido de plata casi no pierde fuerza hasta el final. Arrastra y mira cuándo se entera el reloj.'); }
  if (est.modo === 'desmontar') pon('#paso', PASOS.filter(p => est.u >= p[0]).at(-1)[1]);
}
{ let d = ''; for (let i = 0; i <= 60; i++) d += `${i ? 'L' : 'M'}${i * 5} ${(6 + (1.55 - tension(i / 60)) / 0.6 * 56).toFixed(1)}`; $('#curva').setAttribute('d', d); }

/* ================= Modos ================= */
function ir(m) {
  if (m === 'cuentas') return hoja(hojaCuentas());
  finIntro(); if (m === est.modo && m !== 'segundo') return irA(VISTAS[m]()); if (est.modo === 'segundo') salirSegundo(); if (est.corre || est.viaje) { est.corre = 0; est.viaje = null; asentar(); }
  est.modo = m; elegir(null); document.body.classList.toggle('libre', ['reloj', 'desmontar'].includes(m)); document.body.classList.toggle('despiece', m === 'desmontar'); if (m === 'segundo') entrarSegundo(); if (m !== 'desmontar') { est.u = 0; $('#rDes').value = 0; }
  document.querySelectorAll('#panel section').forEach(s => { s.hidden = s.dataset.modo !== m; }); document.querySelectorAll('nav button').forEach(b => { const si = b.dataset.ir === m; b.setAttribute('aria-pressed', si); if (si) b.scrollIntoView({ block: 'nearest', inline: 'center', behavior: quieto ? 'auto' : 'smooth' }); });
  if (est.seg) pasoSegundo(0); irA(VISTAS[m]()); textos();
}
document.querySelectorAll('[data-ir]').forEach(b => { b.onclick = () => ir(b.dataset.ir); });
const hojaD = $('#hoja'); function hoja(t) { hojaD.querySelector('div').innerHTML = t; hojaD.showModal(); hojaD.querySelector('div').scrollTop = 0; }
hojaD.querySelector('.cerrar').onclick = () => hojaD.close(); hojaD.onclick = e => { if (e.target === hojaD) hojaD.close(); };
$('#bReal').onclick = () => hoja(hojaReal()); $('#bSonido').onclick = e => { son.on = !son.on; e.target.setAttribute('aria-pressed', son.on); }; $('#accion').onclick = ponerEnHora;
$('#ficha .cerrar').onclick = () => elegir(null); $('#quitar').onclick = () => quitar(est.sel);
$('#rDes').oninput = e => { est.u = +e.target.value; manda = 0; elegir(null); textos(); };
$('#rPila').oninput = e => { est.gasto = +e.target.value; textos(); };
$('#rAro').oninput = e => { est.aro = +e.target.value; est.aroMeta = null; est.contando = true; est.tocaAro = true; textos(); }; $('#rAro').onchange = () => { est.tocaAro = false; };
$('#bAro').onclick = () => { est.aroMeta = est.aro + env(mod(h.t.canon / 60, 60) - est.aro, 60); est.contando = true; textos(); };
$('#bNoche').onclick = () => { if (est.viaje) return; rematar(); cola = []; const s = mod(h.t.arrFecha, DIA), hasta = mod(DIA - 3300 - s, DIA); est.viaje = { t: 0, hecho: 0, tramos: [[1.6, hasta], [9, 3300 + 780]] }; };
const mantener = (b, vel) => { const fin = () => { if (est.corre === vel) { est.corre = 0; asentar(); textos(); } }; b.addEventListener('pointerdown', e => { e.preventDefault(); son.despierta(); est.viaje = null; est.corre = vel; b.setPointerCapture?.(e.pointerId); }); for (const x of ['pointerup', 'pointercancel', 'lostpointercapture', 'blur']) b.addEventListener(x, fin); b.addEventListener('keydown', e => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); est.viaje = null; est.corre = vel; } }); b.addEventListener('keyup', fin); b.addEventListener('contextmenu', e => e.preventDefault()); };
mantener($('#bCorre'), 3600); mantener($('#bMin'), 60);
{ const r = $('#rSeg'), pausa = v => { est.seg.pausa = v; $('#bPausa').textContent = v ? 'Seguir' : 'Pausa'; }; r.oninput = () => { if (!est.seg) return; est.seg.toca = true; est.seg.p = +r.value * est.seg.T * 0.9999; }; r.onchange = () => { if (est.seg) { est.seg.toca = false; pausa(true); } }; $('#bPausa').onclick = () => pausa(!est.seg.pausa); }

/* ================= Dedo y ratón ================= */
const dedos = new Map(); let toque = null, pinza = 0, sobre = null; const plano = new THREE.Plane();
const angAro = (x, y) => { rat.set(x / innerWidth * 2 - 1, 1 - y / innerHeight * 2); rayo.setFromCamera(rat, E.cam); plano.setFromNormalAndCoplanarPoint(v3.set(0, 0, 1), new THREE.Vector3(0, 0, raiz.position.z + piezas.aro.grupo.position.z + 3)); const p = rayo.ray.intersectPlane(plano, new THREE.Vector3()); return p ? Math.atan2(p.y, p.x) : 0; };
lienzo.addEventListener('pointerdown', e => {
  son.despierta(); finIntro(); lienzo.setPointerCapture(e.pointerId); dedos.set(e.pointerId, [e.clientX, e.clientY]);
  if (dedos.size === 1) { const p = picaDedo(e), libre = est.uv < 0.01 && est.k < 0.01; toque = { x: e.clientX, y: e.clientY, t: performance.now(), p, mueve: 0, que: libre && (p === 'aro' || p === 'corona2' || p === 'corona') && !est.seg ? p : null, a: angAro(e.clientX, e.clientY) }; } else { toque = null; soltarCorona(); const [a, b] = [...dedos.values()]; pinza = Math.hypot(a[0] - b[0], a[1] - b[1]); }
});
function soltarCorona() { if (est.tirando) { est.tirando = false; for (const k of CADENA) h.t[k] = Math.floor(h.t[k]); cont = ahora().s; pol = mod(h.t.rotor, 2); son.salto(); } }
lienzo.addEventListener('pointermove', e => {
  const q = dedos.get(e.pointerId); if (!q) { sobre = e.pointerType === 'mouse' ? [e.clientX, e.clientY] : null; return; } const dx = e.clientX - q[0], dy = e.clientY - q[1]; dedos.set(e.pointerId, [e.clientX, e.clientY]);
  if (dedos.size === 2) { const [a, b] = [...dedos.values()], l = Math.hypot(a[0] - b[0], a[1] - b[1]); manda = 1; meta.d = lim(meta.d * pinza / l, 18, 420); pinza = l; return; }
  if (!toque) return; toque.mueve += Math.abs(dx) + Math.abs(dy); if (toque.mueve < 7) return; lienzo.classList.add('agarra');
  if (toque.que === 'aro') { const a = angAro(e.clientX, e.clientY), d = -env(a - toque.a) / TAU * 60; toque.a = a; girarAro(d); return; }
  if (toque.que === 'corona2') return girarAro((dy) * -0.08);
  if (toque.que === 'corona') { if (!est.tirando) { rematar(); cola = []; est.tirando = true; son.salto(); } const d = -dy * 20; est.giroCorona = (est.giroCorona || 0) - dy * 0.03; h.desdeCanon(d); if (Math.random() < 0.3) son.diente(); return; }
  manda = 1; meta.az = meta.az - dx * 0.32; meta.el = lim(meta.el - dy * 0.3, 0, est.uv > 0.05 ? 86 : 74);
});
function girarAro(d) { const a = Math.floor(est.aro * 2); est.aro += d; est.aroMeta = null; est.contando = true; if (Math.floor(est.aro * 2) !== a) son.diente(); }
const suelta = e => {
  if (!dedos.delete(e.pointerId)) return; lienzo.classList.remove('agarra'); soltarCorona();
  if (toque && !dedos.size && toque.mueve < 7 && e.type === 'pointerup' && performance.now() - toque.t < 600) elegir(toque.p === est.sel ? null : toque.p); toque = null; textos();
};
for (const x of ['pointerup', 'pointercancel']) lienzo.addEventListener(x, suelta);
lienzo.addEventListener('wheel', e => { e.preventDefault(); finIntro(); manda = 1; meta.d = lim(meta.d * Math.exp(e.deltaY * 0.0011), 18, 420); }, { passive: false });
addEventListener('keydown', e => { if (e.key === 'Escape' && !hojaD.open) elegir(null); if (e.target.matches('input,button,dialog *')) return; const p = { ArrowLeft: ['az', 8], ArrowRight: ['az', -8], ArrowUp: ['el', -6], ArrowDown: ['el', 6] }[e.key]; if (p) { finIntro(); manda = 1; meta[p[0]] += p[1]; meta.el = lim(meta.el, 0, 80); } });
addEventListener('pointerdown', () => son.despierta(), { capture: true });
addEventListener('resize', () => { E.medir(); if (!manda && !intro) Object.assign(meta, VISTAS[est.modo]()); });

/* ================= Cada fotograma ================= */
let prev = performance.now(), reloj = 0, uiT = 0, parado = false;
function paso(dtR) {
  const dt = Math.min(dtR, 0.05), d2 = Math.min(dtR, 0.25); reloj += dt;
  const dorso = est.modo === 'dorso' || est.modo === 'segundo' ? 1 : 0; est.k += lim(dorso - est.k, -d2 / (quieto ? 0.01 : 2.1), d2 / (quieto ? 0.01 : 2.1)); est.uv += (est.u - est.uv) * (1 - Math.exp(-dt * 7)); if (Math.abs(est.u - est.uv) < 5e-4) est.uv = est.u;
  if (est.aroMeta !== null) { est.aro += (est.aroMeta - est.aro) * (1 - Math.exp(-dt * 5)); if (Math.abs(est.aroMeta - est.aro) < 0.01) { est.aro = est.aroMeta; est.aroMeta = null; } }
  if (est.seg) { if (est.k > 0.92 || est.seg.p > 0 || est.seg.toca) pasoSegundo(dt); }
  else if (est.viaje) { const v = est.viaje; v.t += d2; let t = v.t, s = 0; for (const [dur, seg] of v.tramos) { const u = lim(t / dur, 0, 1); s += seg * (seg > 5000 ? suave(u) : u); t -= dur; if (t < 0) break; } correr(1, s - v.hecho); v.hecho = s; if (t >= 0) { est.viaje = null; asentar(); } }
  else if (est.corre) correr(d2, est.corre); else marchar(dtR);
  camara(dt); colocar(dt); campo(dt); brillos(dt); raiz.updateMatrixWorld(true);
}
function fotograma(t) {
  if (parado) return; const dt = Math.max(0, (t - prev) / 1000); prev = t; paso(dt);
  if (sobre) { const p = pica(...sobre); lienzo.classList.toggle('pieza', !!p); sobre = null; }
  E.pinta(); pintaHilos(); uiT += dt; if (uiT > 0.1) { uiT = 0; textos(); } E.vigilar(dt * 1000); requestAnimationFrame(fotograma);
}
E.medir(true); document.body.classList.add('libre'); if (!intro) { document.body.classList.remove('intro'); Object.assign(vista, VISTAS.reloj()); Object.assign(meta, vista); }
textos();
// ganchos para las pruebas automáticas
window.relojEdu = { h, est, E, piezas, vista, meta, ir, quitar, elegir, paso, pica, raiz, finIntro, textos, salta: () => Object.assign(vista, meta), pinta: () => { E.pinta(); pintaHilos(); }, set parado(v) { parado = v; if (!v) { prev = performance.now(); requestAnimationFrame(fotograma); } } };
requestAnimationFrame(t => { prev = t; fotograma(t); });
