// La pantalla: cámara, dedos, línea de tiempo, avisos y rótulos. La física vive en el worker.
import { Pintor, NIVELES } from './pintor.js';
import { Cosas, suelo } from './cosas.js';
import { Sonido } from './sonido.js';
import { mira, perspectiva, por, inversa, aplica, norma, resta } from './mat.js';

const $ = (s) => document.getElementById(s), N = 256, q = new URLSearchParams(location.search);
const MUNDOS = { montana: ['Montaña', 'Un río, laderas altas y nieve arriba'], volcan: ['Volcán', 'Un cráter lleno que tarde o temprano rebosa'], meseta: ['Meseta', 'Roca a capas: aquí salen los cañones'], isla: ['Isla', 'Deltas que le ganan sitio al mar'], azar: ['Al azar', 'Lo que diga la semilla'] };
const RITMOS = [[1 / 8766, '1 s = 1 hora'], [1 / 52, '1 s = 1 semana'], [1, '1 s = 1 año'], [5, '1 s = 5 años'], [1000 / 60, '1 min = 1.000 años']];
const HERR = {
  sube: 'Pasa el dedo para levantar el terreno, con sus estratos', baja: 'Pasa el dedo para hundirlo', roca: 'Pinta roca dura: el agua tendrá que rodearla',
  manantial: 'Toca para abrir un manantial. Tócalo otra vez para cerrarlo', presa: 'Arrastra de una orilla a otra para levantar una presa', revienta: 'Toca una presa para reventarla',
  planta: 'Pinta bosque: sus raíces sujetan la tierra', tala: 'Tala una ladera y espera a que llueva. El río lo notará',
};
const movil = matchMedia('(pointer:coarse)').matches || Math.min(innerWidth, innerHeight) < 520;
const E = {
  A: null, B: null, C: null, m: null, tipo: 'meseta', semilla: 7, nombres: null, listo: false, ritmo: 3, pausa: false,
  h: 'mira', clima: null, finClima: 0, tormenta: 0, lluvia: 0, flash: 0, corte: false, separa: 0, tarta: [128, 128, 0, 0.44], mov: [0, 0, 0, 0],
  viendo: null, repro: 0, sucesos: [], mapa: 0, pincel: null, trazo: null, tRec: 0, dRec: 40, sucioArb: 1,
};

// ---------- Mundo ----------
const w = new Worker(new URL('./trabajador.js', import.meta.url), { type: 'module' });
const manda = (t, d = {}) => w.postMessage({ t, ...d });
let pintor, nivel = +(q.get('calidad') ?? (movil ? 1 : 2));
try { pintor = new Pintor($('lienzo'), nivel); } catch (e) { console.error(e); $('telonT').textContent = 'Este navegador no puede con la maqueta: hace falta WebGL2. Prueba con uno más reciente.'; throw e; }
const cosas = new Cosas(), son = new Sonido();

function crea(tipo, semilla) {
  E.tipo = tipo; E.semilla = semilla; E.listo = false; E.espera = true; E.sucesos = []; E.viendo = null; E.corte = false; $('bCorte').ariaPressed = 'false';
  $('telon').classList.remove('fuera'); $('telonT').textContent = { montana: 'Levantando montañas', volcan: 'Esperando a que se enfríe', meseta: 'Apilando estratos', isla: 'Llenando el mar', azar: 'Tirando los dados' }[tipo];
  history.replaceState(null, '', `#${tipo}-${semilla}`);
  setTimeout(() => manda('crea', { tipo, semilla, fotos: movil ? 56 : 110 }), 30);
  pasado(false);
}
function delEnlace() { const m = /^#([a-z]+)-(\d{1,7})$/.exec(location.hash); return m && MUNDOS[m[1]] ? [m[1], +m[2]] : ['meseta', 7]; }
addEventListener('hashchange', () => { const [t, s] = delEnlace(); if (t !== E.tipo || s !== E.semilla) crea(t, s); });

w.onerror = (e) => { console.error(e.message, e.filename, e.lineno); $('telonT').textContent = 'Algo se ha roto al levantar el valle. Recarga la página.'; };
w.onmessage = ({ data: d }) => {
  if (d.t === 'vivo') crea(...delEnlace());
  else if (d.t === 'listo') {
    E.espera = false; E.nombres = d.nombres; E.mundo = d; pintor.mundo(d); $('nombreValle').textContent = d.nombres.valle; placa(d.nombres.valle, d.semilla);
    document.title = `${d.nombres.valle} · Cauce`; ritmo(E.ritmo, true); E.sucioArb = 1; encuadra(d.tipo);
  } else if (d.t === 'cuadro') { if (!E.espera) recibe(d); }      // los últimos cuadros del mundo anterior se tiran
  else if (d.t === 'sucesos') for (const s of d.lista) { E.sucesos.push(s); encola(s); }
  else if (d.t === 'cronica') cronica(d.lista);
  else if (d.t === 'cuentas') cuentas(d.c);
  else if (d.t === 'saltado') E.saltado = d.anio;
  else if (d.t === 'hecho') hecho(d);
};
function recibe(d) {
  const ahora = performance.now(), salto = !E.listo;
  pintor.recibe(d.A, d.B, d.C, salto);
  E.dRec = E.dRec * 0.8 + Math.min(200, ahora - E.tRec) * 0.2; E.tRec = ahora;
  const dev = []; if (E.A) dev.push(E.A); E.A = d.A; if (d.B) { if (E.B) dev.push(E.B, E.C); E.B = d.B; E.C = d.C; E.sucioArb = Math.max(E.sucioArb, 1); }
  if (dev.length) w.postMessage({ t: 'devuelve', b: dev }, dev.map((b) => b.buffer));
  E.m = d.m; $('manos').querySelector('[data-h=revienta]').hidden = !d.m.presas.some((p) => p.entera);
  if (!E.listo && E.B) { E.listo = true; E.sucioArb = 9; setTimeout(() => $('telon').classList.add('fuera'), 120); if (!E.dicho) { E.dicho = 1; setTimeout(() => pista(movil ? 'Un dedo gira la maqueta, dos te acercan' : 'Arrastra para girar, rueda para acercarte'), 1800); } }
}
function hecho(d) {
  if (d.que === 'manantial') pista(d.r === 'abierto' ? 'Manantial abierto' : 'Manantial cerrado');
  if (d.que === 'presa') { if (d.r) { E.ultPresa = d.r; pista('Presa en pie. A ver cuánto tarda en llenarse'); } else pista('Demasiado corta. Arrastra de una ladera a la otra'); }
  if (d.que === 'revienta') { if (d.r) { son.trueno(1.2); E.temblor = 1; if (E.ritmo > 1) ritmo(1); herramienta('mira'); vuela(d.r.x, d.r.y, 95); encola({ tipo: 'lago', texto: 'Ha reventado la presa. Todo el que esté aguas abajo, que suba.', x: d.r.x, y: d.r.y, anio: E.m.anio, peso: 3 }); } else pista('Ahí no hay ninguna presa'); }
  if (d.que === 'desde') pista('La historia sigue desde aquí');
}

// ---------- Cámara ----------
const calma = matchMedia('(prefers-reduced-motion:reduce)').matches;
const cam = { x: 128, y: 24, z: 128, d: 420, g: -0.62, i: 0.62, X: 128, Z: 128, D: 420, G: -0.62, I: 0.62, ojo: [0, 0, 0], vp: null, inv: null, quieta: 0 };
function encuadra(tipo) {
  const v = innerWidth < innerHeight; cam.X = 128; cam.Z = v ? 134 : 128; cam.D = CASA(); cam.G = { montana: -0.5, volcan: -0.7, meseta: 0.42, isla: -0.55, azar: -0.5 }[tipo] * (v ? 0.55 : 1); cam.I = v ? 0.78 : 0.58;
  Object.assign(cam, { x: cam.X, z: cam.Z, d: cam.D * 1.12, g: cam.G - 0.25, i: cam.I + 0.1 });
}
const LEJOS = () => (innerWidth < innerHeight ? 1120 : 660), CASA = () => (innerWidth < innerHeight ? 880 : 462);
function camara(dt) {
  const k = 1 - Math.exp(-dt * 7);
  if (!cam.quieta && !E.corte && !calma) cam.G += dt * 0.014;      // hasta el primer gesto, gira despacio
  for (const [a, b] of [['x', 'X'], ['z', 'Z'], ['g', 'G'], ['i', 'I']]) cam[a] += (cam[b] - cam[a]) * k;
  cam.d *= Math.pow(cam.D / cam.d, k);
  // Muy de lejos, la cámara se pone encima y la maqueta se vuelve mapa
  const L = LEJOS(), tM = Math.min(1, Math.max(0, (cam.d / L - 0.93) / 0.12)), mm = tM * tM * (3 - 2 * tM);
  E.mapa = E.corte ? 0 : mm;
  const inc = cam.i + (1.5 - cam.i) * E.mapa, gi = cam.g + (Math.round(cam.g / (Math.PI / 2)) * Math.PI / 2 - cam.g) * E.mapa;
  const alto = E.A ? suelo(E.A, cam.x, cam.z) : 24, yo = Math.max(2, alto); cam.y += ((cam.d > 260 ? 18 : yo) - cam.y) * (1 - Math.exp(-dt * 5));
  const co = Math.cos(inc), dir = [Math.sin(gi) * co, Math.sin(inc), Math.cos(gi) * co];
  let D = cam.d * (1 - 0.13 * E.mapa); let o = [cam.x + dir[0] * D, cam.y + dir[1] * D, cam.z + dir[2] * D];
  if (E.A && o[0] > 0 && o[0] < N && o[2] > 0 && o[2] < N) o[1] = Math.max(o[1], suelo(E.A, o[0], o[2]) + 3.6);
  if (o[1] < -20) o[1] = -20;
  if (E.temblor > 0.01) { E.temblor *= Math.exp(-dt * 2.4); const s = E.temblor * cam.d * 0.006; o = o.map((v) => v + (Math.random() - 0.5) * s); }
  // El centro de la maqueta sube un poco para dejar sitio a los mandos
  const asp = innerWidth / innerHeight, fov = asp < 1 ? 0.62 : 0.5, sube = (asp < 1 ? 0.085 : 0.035) * cam.d * Math.min(1, cam.d / 300);
  const m = [cam.x, cam.y - sube, cam.z];
  const V = mira(o, m, E.mapa > 0.5 ? [-Math.sin(gi), 0.02, -Math.cos(gi)] : [0, 1, 0]);
  cam.ojo = o; cam.vp = por(perspectiva(fov, asp, Math.max(0.4, D * 0.02), D + 1500), V); cam.inv = inversa(cam.vp); cam.foco = Math.hypot(...resta(o, [cam.x, cam.y, cam.z])); cam.rum = gi;
}
function vuela(x, y, d) { cam.X = x + 0.5; cam.Z = y + 0.5; cam.D = Math.min(cam.D, d || 130); if (cam.I > 0.9) cam.I = 0.62; }
/** Punto del terreno bajo un píxel. */
function toca(px, py) {
  if (!cam.inv || !E.A) return null;
  const x = px / innerWidth * 2 - 1, y = 1 - py / innerHeight * 2, a = aplica(cam.inv, [x, y, -1]), b = aplica(cam.inv, [x, y, 1]), d = norma([b[0] - a[0], b[1] - a[1], b[2] - a[2]]);
  let t = d[1] < 0 ? Math.max(0, (a[1] - 130) / -d[1]) : 0, ant = null;
  for (let k = 0; k < 900; k++) {
    const p = [a[0] + d[0] * t, a[1] + d[1] * t, a[2] + d[2] * t], dentro = p[0] >= 0 && p[2] >= 0 && p[0] <= N && p[2] <= N;
    const h = dentro ? suelo(E.A, p[0], p[2]) : -13; if (p[1] < h) { if (!dentro && !ant?.dentro) return { x: p[0], z: p[2], fuera: true }; return { x: ant ? (p[0] + ant.p[0]) / 2 : p[0], z: ant ? (p[2] + ant.p[2]) / 2 : p[2], y: h, fuera: !dentro }; }
    ant = { p, dentro }; t += Math.max(0.25, Math.min(6, (p[1] - h) * 0.45));
  }
  return null;
}

// ---------- Dedos y ratón ----------
const dedos = new Map(); let gesto = null, ultTap = 0, obra = null;
const L = $('lienzo');
L.addEventListener('contextmenu', (e) => e.preventDefault());
L.addEventListener('pointerdown', (e) => {
  L.setPointerCapture(e.pointerId); L.focus({ preventScroll: true }); son.si && son.arranca(); cam.quieta = performance.now();
  dedos.set(e.pointerId, { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, t: performance.now(), b: e.button });
  if (dedos.size === 2) { fin(true); gesto = pinza(); }
  else if (dedos.size === 1) {
    const usa = E.h !== 'mira' && e.button === 0 && !e.shiftKey && E.viendo === null && !E.corte;
    if (usa) { const p = toca(e.clientX, e.clientY); if (p && !p.fuera) obra = { h: E.h, a: p, p, t: 0, n: 0 }; }
    L.classList.toggle('agarra', !obra);
  }
});
L.addEventListener('pointermove', (e) => {
  const d = dedos.get(e.pointerId);
  if (!d) { if (e.pointerType === 'mouse' && E.h !== 'mira' && !E.corte && E.viendo === null) { const p = toca(e.clientX, e.clientY); E.cursor = p && !p.fuera ? p : null; } return; }
  const dx = e.clientX - d.x, dy = e.clientY - d.y; d.x = e.clientX; d.y = e.clientY; cam.quieta = performance.now();
  if (dedos.size === 2 && gesto) {
    const n = pinza(), f = n.l / gesto.l; acerca(1 / f, n.x, n.y); cam.G -= n.a - gesto.a; mueve(n.x - gesto.x, n.y - gesto.y); gesto = n; return;
  }
  if (obra) { const p = toca(e.clientX, e.clientY); if (p) { obra.p = p; E.cursor = p.fuera ? null : p; } return; }
  if (E.corte && d.b === 0 && !e.shiftKey) { const p = toca(d.x, d.y); if (d.corta === undefined) { const p0 = toca(d.x0, d.y0); d.corta = !!(p0 && !p0.fuera) && Math.hypot(d.x - d.x0, d.y - d.y0) > 0; } if (d.corta) { if (p) { E.tarta[0] = Math.min(236, Math.max(20, p.x)); E.tarta[1] = Math.min(236, Math.max(20, p.z)); } return; } }
  if (d.b === 1 || e.shiftKey) mueve(dx, dy);
  else { cam.G -= dx * 0.0052; cam.I = Math.min(1.5, Math.max(0.12, cam.I + dy * 0.0042)); }
});
const suelta = (e) => {
  const d = dedos.get(e.pointerId); if (!d) return; dedos.delete(e.pointerId);
  const quieto = Math.hypot(e.clientX - d.x0, e.clientY - d.y0) < 9 && performance.now() - d.t < 350;
  if (quieto && !obra && E.h === 'mira' && dedos.size === 0 && !gesto) {
    const t = performance.now(), p = toca(e.clientX, e.clientY);
    if (t - ultTap < 330 && p) { cam.X = Math.min(N, Math.max(0, p.x)); cam.Z = Math.min(N, Math.max(0, p.z)); cam.D = cam.D > 150 ? cam.D * 0.4 : LEJOS() * 0.75; ultTap = 0; } else ultTap = t;
  }
  fin(false); if (dedos.size === 0) gesto = null; L.classList.remove('agarra');
};
L.addEventListener('pointerup', suelta); L.addEventListener('pointercancel', (e) => { dedos.delete(e.pointerId); obra = null; E.trazo = null; if (!dedos.size) gesto = null; });
L.addEventListener('wheel', (e) => { e.preventDefault(); cam.quieta = performance.now(); acerca(Math.exp(Math.max(-60, Math.min(60, e.deltaY * (e.deltaMode ? 16 : 1))) * (e.ctrlKey ? 0.012 : 0.0028)), e.clientX, e.clientY); }, { passive: false });
function pinza() { const [a, b] = [...dedos.values()]; return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, l: Math.max(20, Math.hypot(a.x - b.x, a.y - b.y)), a: Math.atan2(b.y - a.y, b.x - a.x) }; }
function acerca(f, px, py) {
  const D = Math.min(LEJOS() * 1.12, Math.max(17, cam.D * f)), r = D / cam.D;
  if (r < 1 && E.mapa < 0.9) { const p = toca(px, py); if (p) { cam.X += (Math.min(N, Math.max(0, p.x)) - cam.X) * (1 - r); cam.Z += (Math.min(N, Math.max(0, p.z)) - cam.Z) * (1 - r); } }
  else if (r > 1) { const t = Math.min(1, D / LEJOS()) ** 3 * (r - 1) * 2; cam.X += (128 - cam.X) * Math.min(1, t); cam.Z += (128 - cam.Z) * Math.min(1, t); }
  cam.D = D;
}
function mueve(dx, dy) { const k = cam.d / innerHeight * 0.62, c = Math.cos(cam.rum), s = Math.sin(cam.rum), fy = k / Math.max(0.35, Math.sin(cam.i)); cam.X = Math.min(N + 10, Math.max(-10, cam.X - dx * k * c - dy * fy * s)); cam.Z = Math.min(N + 10, Math.max(-10, cam.Z + dx * k * s - dy * fy * c)); }
function fin(cancela) {
  if (obra && !cancela) {
    const { h, a, p } = obra, c = (o) => ({ x: o.x - 0.5, y: o.z - 0.5 });
    if (h === 'manantial') manda('mano', { que: 'manantial', a: c(a) });
    if (h === 'revienta') manda('mano', { que: 'revienta', a: c(p) });
    if (h === 'presa' && !p.fuera) manda('mano', { que: 'presa', a: { x0: a.x - 0.5, y0: a.z - 0.5, x1: p.x - 0.5, y1: p.z - 0.5 } });
  }
  obra = null; E.trazo = null; if (movil) E.cursor = null;
}
const radio = () => Math.min(20, Math.max(5, cam.d * 0.042));
function obrar(dt) {
  E.pincel = null; const cu = obra?.p || E.cursor;
  if (cu && !cu.fuera && ['sube', 'baja', 'roca', 'planta', 'tala'].includes(E.h) && E.viendo === null && !E.corte) E.pincel = [cu.x, cu.z, radio() * (E.h === 'roca' ? 0.6 : 0.85), 0];
  else if (cu && E.h === 'manantial' && !obra) E.pincel = [cu.x, cu.z, 2.2, 0];
  if (!obra) return;
  if (obra.h === 'presa') { E.trazo = [obra.a.x, obra.a.z, obra.p.x, obra.p.z]; return; }
  obra.t += dt; if (obra.t < 0.033 || obra.p.fuera) return; const t = Math.min(0.12, obra.t); obra.t = 0;
  const a = { x: obra.p.x - 0.5, y: obra.p.z - 0.5, r: radio() };
  if (obra.h === 'sube' || obra.h === 'baja') manda('mano', { que: 'relieve', a: { ...a, alto: (obra.h === 'sube' ? 1 : -1) * t * 11 } });
  else if (obra.h === 'roca') manda('mano', { que: 'roca', a: { ...a, r: a.r * 0.75 } });
  else if (obra.h === 'planta' || obra.h === 'tala') { manda('mano', { que: obra.h, a }); E.sucioArb = 5; }
}

// ---------- Mandos ----------
function herramienta(h) {
  E.h = h; E.cursor = null; if (h !== 'mira' && E.corte) corta(false);
  for (const b of $('manos').querySelectorAll('[data-h]')) b.classList.toggle('act', b.dataset.h === h);
  L.classList.toggle('obra', h !== 'mira'); if (HERR[h]) pista(HERR[h]);
  if (h !== 'mira' && E.mapa > 0.5) cam.D = LEJOS() * 0.8;
}
$('manos').addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b) return; son.si && son.arranca(); cam.quieta ||= 1;
  if (E.viendo !== null) alPresente();
  if (b.dataset.h) herramienta(b.dataset.h === E.h && E.h !== 'mira' ? 'mira' : b.dataset.h); else clima(E.clima === b.dataset.c ? null : b.dataset.c);
});
function clima(c) {
  E.clima = c; E.finClima = performance.now() + { lluvia: 24e3, tormenta: 18e3, sequia: 30e3, deshielo: 22e3 }[c];
  for (const b of $('manos').querySelectorAll('[data-c]')) b.ariaPressed = String(b.dataset.c === c);
  manda('mano', { que: 'clima', a: { clima: c || 'normal' } });
  if (c) pista({ lluvia: 'Llueve. Los arroyos lo notan primero', tormenta: 'Tormenta. Mira el río dentro de un momento', sequia: 'Sequía. Los lagos se encogen y la hierba amarillea', deshielo: E.mundo?.cotaNieve > 500 ? 'Aquí no nieva, pero el río viene crecido de otras montañas' : 'La nieve se funde toda a la vez' }[c]);
}
RITMOS.forEach((r, i) => { const b = document.createElement('button'); b.style.setProperty('--k', i); b.setAttribute('role', 'radio'); b.ariaLabel = b.title = r[1]; b.onclick = () => ritmo(i); $('ritmos').append(b); });
function ritmo(i, calla) {
  E.ritmo = i; [...$('ritmos').children].forEach((b, k) => { b.classList.toggle('on', k <= i); b.ariaChecked = String(k === i); }); $('ritmoT').textContent = RITMOS[i][1];
  manda('ritmo', { v: RITMOS[i][0] }); if (!calla && E.pausa) pausa(false); if (!calla && E.viendo !== null) alPresente();
}
function pausa(si) { E.pausa = si; document.body.classList.toggle('quieto', si); $('pausa').ariaLabel = si ? 'Seguir' : 'Pausar'; manda('pausa', { si }); }
$('pausa').onclick = () => { son.si && son.arranca(); if (E.viendo !== null) { E.repro = E.repro ? 0 : 1; if (E.repro && E.viendo >= E.m.hasta - 1) E.viendo = E.m.desde; document.body.classList.toggle('quieto', !E.repro); } else pausa(!E.pausa); };
$('bSonido').onclick = () => { const s = $('bSonido').ariaPressed !== 'true'; $('bSonido').ariaPressed = String(s); son.pon(s); };
$('bMapa').onclick = () => { corta(false); if (E.mapa > 0.5 || cam.D > LEJOS()) { cam.D = CASA(); cam.I = 0.6; } else { cam.D = LEJOS() * 1.06; cam.X = cam.Z = 128; } };
function corta(si) {
  E.corte = si; $('bCorte').ariaPressed = String(si); if (!si) return;
  const v = innerWidth < innerHeight; cam.D = v ? 1130 : 640 * Math.max(1, 1.85 / (innerWidth / innerHeight)); cam.I = 0.62; cam.X = 128; cam.Z = 128;
  E.tarta[0] = 128; E.tarta[1] = 128; E.tarta[2] = Math.PI / 2 - cam.G + 0.12; E.tarta[3] = 0.5; herramienta('mira'); pista('Arrastra sobre el terreno para mover el corte');
  E.vertical = v; E.rumCorte = cam.G;
}
$('bCorte').onclick = () => corta(!E.corte);
addEventListener('keydown', (e) => {
  if (e.target.tagName === 'INPUT' && e.target.id === 'semilla') return; if (document.querySelector('dialog[open]')) return;
  const k = e.key.toLowerCase();
  if (k === ' ') { e.preventDefault(); $('pausa').click(); } else if (k >= '1' && k <= '5') ritmo(+k - 1); else if (k === 'm') $('bMapa').click(); else if (k === 'c') $('bCorte').click(); else if (k === 's') $('bSonido').click();
  else if (k === 'escape') { herramienta('mira'); corta(false); } else if (k === 'arrowleft' && e.target.id !== 'linea') cam.G -= 0.12; else if (k === 'arrowright' && e.target.id !== 'linea') cam.G += 0.12; else if (k === '+') cam.D *= 0.85; else if (k === '-') cam.D = Math.min(LEJOS() * 1.12, cam.D * 1.17);
});

// ---------- Historia ----------
function pasado(si) { $('pasado').hidden = !si; if (!si) { E.viendo = null; E.repro = 0; $('linea').value = 1000; } document.body.classList.toggle('quieto', si ? !E.repro : E.pausa); }
function alPresente() { if (E.viendo === null) return; pasado(false); manda('ahora'); E.sucioArb = 9; }
$('linea').addEventListener('input', () => { if (!E.m) return; const t = $('linea').value / 1000; E.repro = 0; if (t > 0.995) { alPresente(); return; } E.viendo = E.m.desde + (E.m.hasta - E.m.desde) * t; pasado(true); manda('ver', { anio: E.viendo }); });
$('repite').onclick = () => { E.viendo = E.m.desde; E.repro = 1; pasado(true); };
$('vuelve').onclick = alPresente;
$('sigue').onclick = () => { manda('desde', { anio: E.viendo }); E.sucesos = E.sucesos.filter((s) => s.anio <= E.viendo); pasado(false); if (E.pausa) pausa(false); E.sucioArb = 9; };
let pideVer = 0;
function reproduce(dt) {
  if (!E.repro || E.viendo === null || !E.m) return;
  const total = E.m.hasta - E.m.desde; E.viendo = Math.min(E.m.hasta, E.viendo + dt * total / 16);
  $('linea').value = (E.viendo - E.m.desde) / Math.max(1, total) * 1000;
  if (performance.now() - pideVer > 45) { pideVer = performance.now(); manda('ver', { anio: E.viendo }); }
  if (E.viendo >= E.m.hasta) { E.repro = 0; document.body.classList.add('quieto'); }
}
const COLOR = { lago: '#7cc3c4', rio: '#7cc3c4', salto: '#cfe6e4', derrumbe: '#d08a5a', pueblo: '#f3e8d3', puente: '#f3e8d3', riada: '#e2674a', delta: '#d9c27a', canon: '#d08a5a' };
function pintaHitos() {
  const c = $('hitos'), r = c.getBoundingClientRect(), k = Math.min(2, devicePixelRatio || 1); if (!r.width) return; if (c.width !== Math.round(r.width * k)) { c.width = Math.round(r.width * k); c.height = Math.round(r.height * k); }
  const g = c.getContext('2d'); g.setTransform(k, 0, 0, k, 0, 0); g.clearRect(0, 0, r.width, r.height); const y = r.height / 2, m = 11, an = r.width - 2 * m;
  g.fillStyle = '#cbb79866'; g.fillRect(m, y - 0.75, an, 1.5); if (!E.m) return;
  const t = E.viendo !== null ? (E.viendo - E.m.desde) / Math.max(1, E.m.hasta - E.m.desde) : 1; g.fillStyle = '#e6ad4f'; g.fillRect(m, y - 1.25, an * t, 2.5);
  for (const s of E.sucesos) { const x = m + an * (s.anio - E.m.desde) / Math.max(1, E.m.hasta - E.m.desde); if (x < m || x > m + an) continue; g.fillStyle = COLOR[s.tipo] || '#fff'; const h = s.peso > 1 ? 9 : 5; g.fillRect(x - 0.75, y - 4 - h, 1.5, h); }
}

// ---------- Avisos ----------
const cola = []; let avisoHasta = 0, avisoS = null; const ultTipo = {};
function encola(s) {
  const t = performance.now(), espera = (s.peso > 1 ? 5e3 : 16e3) * (E.ritmo > 3 ? 1.3 : 1);
  if (s.peso < 3 && t - (ultTipo[s.tipo] ?? -1e9) < espera) return; ultTipo[s.tipo] = t;
  if (s.peso > 1) cola.unshift(s); else cola.push(s); if (cola.length > 3) cola.length = 3;
}
function avisos(t) {
  if (t > avisoHasta && avisoHasta) { $('aviso').classList.remove('ve'); if (t > avisoHasta + 600) avisoHasta = 0; }
  if (!avisoHasta && cola.length && E.viendo === null && $('telon').classList.contains('fuera')) {
    avisoS = cola.shift(); $('avisoT').textContent = avisoS.texto; $('avisoA').textContent = `Año ${miles(avisoS.anio)}`; $('aviso').classList.add('ve'); avisoHasta = t + 4200 + avisoS.texto.length * 38;
    if (avisoS.tipo === 'pueblo') son.campana(); if (avisoS.tipo === 'derrumbe') { son.trueno(0.7); if (avisoS.peso > 1) E.temblor = 0.35; }
  }
}
$('avisoB').onclick = () => { if (avisoS) { corta(false); vuela(avisoS.x, avisoS.y, 120); } };
let finPista = 0; function pista(t) { $('pista').textContent = t; $('pista').classList.add('ve'); clearTimeout(finPista); finPista = setTimeout(() => $('pista').classList.remove('ve'), 3800); }
const miles = (n) => Math.floor(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');

// ---------- Mundos, crónica y cuentas ----------
for (const [k, [n, d]] of Object.entries(MUNDOS)) { const li = document.createElement('li'), b = document.createElement('button'); b.innerHTML = `<b>${n}</b><span>${d}</span>`; b.dataset.m = k; b.onclick = () => { const s = leeSemilla(); $('mundos').close(); crea(k, k === 'azar' && s === E.semilla && E.tipo === 'azar' ? nueva() : s); }; li.append(b); $('listaMundos').append(li); }
const leeSemilla = () => Math.max(1, Math.min(9999999, parseInt($('semilla').value, 10) || 7)), nueva = () => 1 + Math.floor(Math.random() * 99998);
$('semilla').addEventListener('input', () => { $('semilla').value = $('semilla').value.replace(/\D/g, ''); });
$('semilla').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); $('mundos').close(); crea(E.tipo, leeSemilla()); } });
$('abreMundos').onclick = () => { $('semilla').value = E.semilla; for (const b of $('listaMundos').querySelectorAll('button')) b.classList.toggle('es', b.dataset.m === E.tipo); abreDialogo('mundos'); };
$('otra').onclick = () => { $('semilla').value = nueva(); };
$('comparte').onclick = async () => { const u = `${location.origin}${location.pathname}#${E.tipo}-${leeSemilla()}`; try { await navigator.clipboard.writeText(u); $('comparte').textContent = 'Copiado'; } catch { prompt('Copia el enlace', u); } setTimeout(() => { $('comparte').textContent = 'Copiar enlace'; }, 1600); };
for (const d of document.querySelectorAll('dialog')) d.addEventListener('click', (e) => { if (e.target === d) d.close(); });
$('bCronica').onclick = () => { manda('sucesos'); manda('cuentas'); abreDialogo('cronica'); };
function abreDialogo(n) { const d = $(n); d.showModal(); d.focus(); }
function cronica(l) { const o = $('listaCronica'); o.textContent = ''; if (!l.length) { const li = document.createElement('li'); li.innerHTML = '<b></b>'; li.append('Todavía no ha pasado nada digno de contarse. Dale unos siglos.'); o.append(li); } for (const s of l.slice().reverse()) { const li = document.createElement('li'), b = document.createElement('b'); b.textContent = miles(s.anio); li.append(b, s.texto); o.append(li); } }
function cuentas(c) {
  const n = (x) => Math.round(x).toLocaleString('es-ES'), ppm = (x) => (Math.abs(x) < 1e-15 ? '0' : `${Math.abs(x).toExponential(1).replace('.', ',').replace('e-', ' · 10⁻').replace(/⁻(\d+)$/, (_, d) => '⁻' + [...d].map((k) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[k]).join(''))}`);
  const f = [[`Tierra arrancada desde el año ${n(c.desde || 0)}`, `${n(c.bruto)} mil m³`], ['Tierra que ha salido por el borde', `${n(c.tierraSale)} mil m³`], ['Tierra que has puesto o quitado tú', `${n(c.tierraMano)} mil m³`], ['Tierra que no cuadra, sobre el total', ppm(c.errorTierraRel)], ['Agua que no cuadra, sobre lo llovido', ppm(c.errorAguaRel)], ['Derrumbes', n(c.derrumbes)], ['Velocidad real', `${n(c.real * 60)} años por minuto`]];
  const d = $('cuentas'); d.textContent = ''; for (const [a, b] of f) { const x = document.createElement('dt'), y = document.createElement('dd'); x.textContent = a; y.textContent = b; d.append(x, y); }
}
function placa(nombre, sem) {
  const pon = () => { const c = document.createElement('canvas'); c.width = 1024; c.height = 72; const g = c.getContext('2d'); g.fillStyle = '#000'; g.textBaseline = 'middle'; g.textAlign = 'center'; g.font = '600 50px Brygada, Georgia, serif'; g.fillText(nombre, 512, 36); g.font = '600 27px Ysabeau, sans-serif'; g.textAlign = 'left'; g.fillText('Escala 1:10.000', 26, 38); g.textAlign = 'right'; g.fillText(`Semilla ${sem}`, 998, 38); g.lineWidth = 2; g.strokeRect(7, 7, 1010, 58); pintor.placa(c); };
  pon(); document.fonts?.load('600 46px Brygada').then(pon, () => {}); document.fonts?.load('500 24px Ysabeau').then(pon, () => {});
}

// ---------- Rótulos del mapa ----------
const rot = new Map();
function rotulos() {
  const c = $('rotulos'); c.style.opacity = E.mapa > 0.75 ? 1 : 0; if (E.mapa < 0.4 || !E.m || !E.A) return;
  const l = [];
  if (E.m.pueblo) l.push(['p', 'pueblo', E.m.pueblo.nombre, E.m.pueblo.x, E.m.pueblo.y - 9]);
  const k = E.m.camino; if (k.length > 8) { const i = Math.floor(k.length * 0.3), a = k[i], b = k[i + 3]; l.push(['r', 'agua', 'Río ' + E.nombres.rio, a % N, a / N | 0, Math.atan2((b / N | 0) - (a / N | 0), b % N - a % N)]); }
  E.m.lagos.filter((g) => g.n > 90).sort((a, b) => b.n - a.n).slice(0, 4).forEach((g, i) => l.push(['l' + i, 'agua', 'Lago ' + rumboC(g.x, g.y), g.x, g.y]));
  if (E.cumbres) E.cumbres.forEach((g, i) => l.push(['c' + i, 'cumbre', miles(g.z * 10), g.x, g.y]));
  const vistos = new Set(), cajas = [];
  for (const [id, cl, t, x, y, a] of l) {
    const p = aplica(cam.vp, [x + 0.5, suelo(E.A, x, y), y + 0.5]), sx = (p[0] * 0.5 + 0.5) * innerWidth, sy = (0.5 - p[1] * 0.5) * innerHeight, an = t.length * (cl === 'pueblo' ? 10 : 8), r = [sx - an / 2, sy - 12, sx + an / 2, sy + 12];
    if (cajas.some((q) => q[0] < r[2] && q[2] > r[0] && q[1] < r[3] && q[3] > r[1])) continue; cajas.push(r); vistos.add(id);
    let s = rot.get(id); if (!s) { s = document.createElement('span'); c.append(s); rot.set(id, s); } if (s.textContent !== t) s.textContent = t; s.className = cl; s.style.display = '';
    let g = a === undefined ? 0 : a - cam.rum * -1; if (g > Math.PI / 2) g -= Math.PI; if (g < -Math.PI / 2) g += Math.PI;
    s.style.transform = `translate(${sx}px,${sy}px) translate(-50%,-50%) rotate(${g}rad)${a === undefined ? '' : ' translateY(-15px)'}`;
  }
  for (const [id, s] of rot) if (!vistos.has(id)) s.style.display = 'none';
}
const rumboC = (x, y) => { const dx = x / N - 0.5, dy = y / N - 0.5; if (Math.hypot(dx, dy) < 0.13) return 'del Centro'; return ['del Este', 'del Sureste', 'del Sur', 'del Suroeste', 'del Oeste', 'del Noroeste', 'del Norte', 'del Noreste'][(Math.round(Math.atan2(dy, dx) / (Math.PI / 4)) + 8) % 8]; };
function cumbres() {
  const l = []; for (let y = 10; y < N - 10; y += 3) for (let x = 10; x < N - 10; x += 3) { const z = E.A[(y * N + x) * 4]; if (z < 30) continue; let ok = true; for (let a = 0; a < 12 && ok; a++) for (const r of [4, 9]) if (E.A[(Math.round(y + Math.sin(a * 0.524) * r) * N + Math.round(x + Math.cos(a * 0.524) * r)) * 4] > z) { ok = false; break; } if (ok) l.push({ x, y, z }); }
  l.sort((a, b) => b.z - a.z); const s = []; for (const c of l) if (s.length < 7 && s.every((d) => Math.hypot(d.x - c.x, d.y - c.y) > 42)) s.push(c); E.cumbres = s;
}

// ---------- Calidad ----------
const cal = { fija: q.has('calidad'), esc: 1, n: 0, s: 0, malo: 0, bueno: 0, tope: 3, gracia: 8 };
function mide(ms) {
  if (cal.fija || document.hidden) return; if (cal.gracia > 0) { cal.gracia--; return; }
  cal.n++; cal.s += Math.min(700, ms); if (cal.n < 40 && !(cal.s > 1500 && cal.n > 3)) return; const m = cal.s / cal.n; cal.n = cal.s = 0; if (m > 50) cal.malo++;      // si va a tirones, no se espera
  if (m > 22) { cal.bueno = 0; if (++cal.malo >= 2) { cal.malo = 0; if (cal.esc > 0.72) cal.esc *= 0.82; else if (nivel > 0) { nivel--; cal.tope = nivel; cal.esc = 1; pintor.ponNivel(nivel); E.sucioArb = 9; cal.gracia = 4; } else if (cal.esc > 0.5) cal.esc *= 0.85; } }
  else if (m < 17.6) { cal.malo = 0; if (++cal.bueno >= 6) { cal.bueno = 0; if (cal.esc < 1) cal.esc = Math.min(1, cal.esc * 1.15); else if (nivel < cal.tope && !movil) { nivel++; cal.tope = nivel; pintor.ponNivel(nivel); E.sucioArb = 9; cal.gracia = 4; } } } else cal.malo = cal.bueno = 0;
}
function ajusta() { const d = Math.min(devicePixelRatio || 1, 2), px = innerWidth * innerHeight * d * d, k = Math.min(1, Math.sqrt(NIVELES[nivel].pixeles / px)) * cal.esc * d; pintor.tamano(innerWidth * k, innerHeight * k); }

// ---------- Bucle ----------
let ant = performance.now(), tArb = 0, tSon = 0, tLab = 0, reloj = 0;
function bucle(t) {
  requestAnimationFrame(bucle);
  const ms = t - ant; ant = t; const dt = Math.min(0.1, ms / 1000); if (!E.listo || document.hidden) return;
  if (E.contados !== undefined) { if (E.contados <= 0) return; E.contados--; }      // solo pruebas: pintar los cuadros que se pidan
  mide(ms); if (!E.pausa || E.viendo !== null) reloj += dt; reproduce(dt); obrar(dt);
  // Clima en pantalla
  if (E.clima && t > E.finClima) clima(null);
  const va = (k, v, r) => { E[k] += (v - E[k]) * (1 - Math.exp(-dt * r)); };
  va('tormenta', E.clima === 'tormenta' ? 1 : E.clima === 'lluvia' ? 0.45 : 0, 1.6); va('lluvia', E.clima === 'tormenta' ? 1 : E.clima === 'lluvia' ? 0.5 : 0, 2);
  E.flash *= Math.exp(-dt * 7); if (E.clima === 'tormenta' && Math.random() < dt * 0.28) { E.flash = 1.6; setTimeout(() => son.trueno(0.6 + Math.random() * 0.6), 300 + Math.random() * 1200); }
  // Porción de tarta: sale, gira y se posa al lado
  E.separa += ((E.corte ? 1 : 0) - E.separa) * (1 - Math.exp(-dt * 3.2)); if (!E.corte && E.separa < 0.002) E.separa = 0;
  if (E.separa > 0) {
    const s = E.separa, g = E.rumCorte, der = [Math.cos(g), -Math.sin(g)], fre = [Math.sin(g), Math.cos(g)], a = E.vertical ? [0, 330] : [290, 70];
    const X = 128 - E.tarta[0] + der[0] * a[0] + fre[0] * a[1], Z = 128 - E.tarta[1] + der[1] * a[0] + fre[1] * a[1]; E.mov = [X * s, Z * s, Math.sin(Math.PI * s) * 46 - 11 * s, Math.PI * 0.94 * s];
    if (E.corte) { cam.X = 128 + (der[0] * a[0] + fre[0] * a[1]) * 0.42; cam.Z = 128 + (der[1] * a[0] + fre[1] * a[1]) * 0.42; }
  } else E.mov = [0, 0, 0, 0];
  camara(dt); ajusta();
  // Árboles, casas y presas
  if (E.B && t - tArb > (E.sucioArb > 4 ? 0 : E.viendo !== null ? 160 : 420) && E.sucioArb) {
    tArb = t; E.sucioArb = 0; const a = cosas.arboles(E.A, E.B, NIVELES[nivel].arboles, E.mundo.cotaNieve), p = cosas.pueblo(E.m.pueblo, E.m.ruinas, E.A, E.m.fuentes);
    for (const k in a) pintor.ponInstancias(k, a[k]); for (const k in p) pintor.ponInstancias(k, p[k]);
    pintor.ponPresas(E.m.presas, (x, y) => suelo(E.A, x + 0.5, y + 0.5));
  }
  const mez = E.viendo !== null ? 1 : Math.min(1, (t - E.tRec) / Math.max(16, E.dRec));
  pintor.pinta(cam, { mez, tiempo: reloj, tormenta: E.tormenta, lluvia: E.lluvia, flash: E.flash, mapa: E.mapa, separa: E.separa, mov: E.mov, tarta: E.tarta, pincel: E.pincel, trazo: E.trazo });
  avisos(t);
  if (t - tSon > 160) { tSon = t; son.escucha(E.A, cam.x, cam.z, Math.max(0, cam.d - 12), [Math.cos(cam.rum), -Math.sin(cam.rum)], E.lluvia, E.pausa && E.viendo === null); }
  if (E.m) {
    const a = E.viendo ?? E.m.anio; $('anio').textContent = miles(a);
    $('unidad').textContent = E.ritmo < 2 && E.viendo === null ? fechaCorta(a) : Math.floor(a) === 1 ? 'año' : 'años';
  }
  if (t - tLab > 90) { tLab = t; pintaHitos(); if (E.mapa > 0.4) { if (!E.tCum || t - E.tCum > 1500) { E.tCum = t; cumbres(); } } rotulos(); }
  E.cuadros = (E.cuadros || 0) + 1;
}
const fechaCorta = (a) => { const d = Math.floor((a % 1) * 365.25); return E.ritmo === 0 ? `años, día ${d + 1}, ${String(Math.floor(((a % 1) * 8766) % 24)).padStart(2, '0')} h` : `años, día ${d + 1}`; };
// En pantallas táctiles el permiso para sonar llega al levantar el dedo, no al posarlo
for (const g of ['pointerup', 'touchend', 'keydown']) addEventListener(g, () => { if (son.si && (!son.ctx || son.ctx.state !== 'running')) son.arranca(); }, { passive: true });
document.addEventListener('visibilitychange', () => { if (document.hidden) { if (son.ctx) son.ctx.suspend(); } else if (son.si && son.ctx) son.ctx.resume(); });
L.addEventListener('webglcontextlost', (e) => { e.preventDefault(); setTimeout(() => location.reload(), 600); });
if (q.has('foto')) document.body.classList.add('foto');
window.__cauce = { E, cam, manda, pintor, son, cal, ritmo, corta, clima, herramienta, vuela, crea, get nivel() { return nivel; } };
requestAnimationFrame(bucle);
