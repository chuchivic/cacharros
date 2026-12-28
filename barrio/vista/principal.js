// Arranque, bucle, calidad automática y enlace entre simulación, maqueta e interfaz
import * as THREE from '../lib/three.module.min.js';
import { Barrio } from '../sim/barrio.js';
import { Texto } from '../sim/texto.js';
import { Maqueta } from './maqueta.js';
import { Camara } from './camara.js';
import { Post } from './post.js';
import { U } from './material.js';
import { Interfaz } from './interfaz.js';
import { Sonido } from './sonido.js';

const $ = s => document.querySelector(s), par = new URLSearchParams(location.search), PASO_S = 60; // pasos por segundo a 1×: un día en cuatro minutos
const lienzo = $('#lienzo'), movil = matchMedia('(pointer: coarse)').matches || innerWidth < 700, calmo = matchMedia('(prefers-reduced-motion: reduce)').matches;
const r = new THREE.WebGLRenderer({ canvas: lienzo, antialias: true, powerPreference: 'high-performance', stencil: false }); r.autoClear = false; r.shadowMap.enabled = true; r.toneMapping = THREE.NoToneMapping; r.info.autoReset = false;
r.setClearColor(0x8f7c66, 1);

// ── Calidad ──
const NIV = [
  { dpr: .8, som: 1024, post: 0, cada: 3, suave: 0 }, { dpr: 1, som: 1024, post: 0, cada: 2, suave: 0 }, { dpr: 1.35, som: 1536, post: 0, cada: 2, suave: 1 }, { dpr: 1.5, som: 2048, post: 1, cada: 1, suave: 1 }, { dpr: 2, som: 3072, post: 1, cada: 1, suave: 1 },
];
const cal = { n: par.has('calidad') ? +par.get('calidad') : movil ? 2 : 3, fija: par.has('calidad'), ms: 16, t: 0, techo: 4, bien: 0, cuadros: 0 };
const post = new Post(r), cam = new Camara(lienzo), son = new Sonido();
let B, Q, T, M, ui, alfa = 0, vel = 1, pausa = false, antesDe = 1, sel = -1, meta = null, ult = 0, cuadro = 0, listo = false, saluda = null;

function aplica() { const n = NIV[cal.n], d = Math.min(devicePixelRatio || 1, n.dpr), w = innerWidth, h = innerHeight; r.setPixelRatio(d); r.setSize(w, h, false); cam.tam(w, h); if (n.post) post.tam(Math.floor(w * d), Math.floor(h * d), 4); else post.libera(); if (Q) { const s = Q.amb.sol.shadow; if (s.mapSize.x !== n.som) { s.mapSize.set(n.som, n.som); s.map?.dispose(); s.map = null; } } const ty = n.suave ? THREE.PCFSoftShadowMap : THREE.PCFShadowMap; if (r.shadowMap.type !== ty) { r.shadowMap.type = ty; if (Q) for (const k in Q.mats) Q.mats[k].needsUpdate = true; } U.uDetalle.value = cal.n > 0 ? 1 : 0; }
function mide(dt) {
  if (cal.fija || document.hidden || meta !== null) return; cal.ms += (Math.min(dt * 1000, 100) - cal.ms) * .06; if (++cal.cuadros < 70) return;
  if (cal.ms > 25 && cal.n > 0) { cal.techo = Math.max(0, cal.n - 1); cal.n--; cal.cuadros = 0; cal.ms = 16; cal.bien = 0; aplica(); }
  else if (cal.ms < 17.6 && cal.n < cal.techo) { if (++cal.bien > 420) { cal.n++; cal.bien = 0; cal.cuadros = 0; aplica(); } } else cal.bien = 0;
}

const espera = () => new Promise(f => { const c = new MessageChannel(); c.port1.onmessage = f; c.port2.postMessage(0); }), pinta = () => new Promise(f => requestAnimationFrame(() => setTimeout(f, 0)));
async function levanta(semilla, primera) {
  listo = false; const txt = $('#telon-txt'), tel = $('#telon'); tel.classList.remove('fuera'); document.body.classList.add('intro'); txt.textContent = 'Trazando las calles'; suelta(); await pinta(); if (!primera) await new Promise(f => setTimeout(f, 700));
  if (Q) { Q.libera(); Q = null; }
  B = new Barrio(semilla, 300); T = new Texto(B); txt.textContent = `Despertando a ${B.gente.length} vecinos`; await pinta();
  const h0 = par.has('hora') && primera ? parseFloat(par.get('hora')) : 7.86, fin = B.dia * 1440 + h0 * 60 + (h0 < 4 ? 1440 : 0); let c = performance.now(); while (B.t < fin) { B.paso(); if (performance.now() - c > 40) { await espera(); c = performance.now(); } }
  txt.textContent = 'Encendiendo el sol'; await pinta(); try { await Promise.race([Promise.all(['700 40px "Alegreya SC"', '700 40px "Alegreya Sans SC"', '500 20px Alegreya'].map(f => document.fonts.load(f))), new Promise(f => setTimeout(f, 1800))]); } catch { }
  Q = new Maqueta(B, r); cam.lim = B.C.limites; B.T.semaforos(); aplica(); window.barrio = { son, B, Q, T, cam, U, cal, r, ir, ponVel, elige, que, abre, provoca, estado: () => ({ calidad: cal.n, ms: cal.ms, llamadas: r.info.render.calls, tris: r.info.render.triangles }) };
  ui.ciudad(B, T); r.compile(Q.escena, cam.cam); alfa = 0; antesDe = 1; vel = 1; pausa = false; ui.ritmo(vel, pausa); entrada(primera); ult = performance.now(); listo = true; cuadro = 0; await pinta(); await pinta(); tel.classList.add('fuera');
}
function encuadre() { const C = B.C, m = C.mona, p = C.templete, as = innerWidth / innerHeight; if (as <= 1) return { x: m.x0 + m.w * .8, z: m.cz + 3.5, s: 24, az: .72, inc: .6 }; return { x: (m.cx + 5) * .5 + p.x * .5, z: (m.cz - 2) * .55 + p.z * .45, s: as > 1 ? 18.5 : 20, az: .7, inc: .6 }; }
function entrada(primera) {
  const m = B.C.mona, b = encuadre(), y = m.base; cam.sigue = null; cam.offo = cam.off = 0; cam.offyo = cam.offy = innerWidth < 760 ? -.12 : -.06; const Y = Q.H.suelo(b.x, b.z);
  if (calmo || par.has('quieta')) { cam.intro = null; cam.va(b.x, b.z, b.s, b.az, b.inc); cam.t.set(b.x, 0, b.z); cam.s = b.s; cam.az = b.az; cam.inc = b.inc; cam.ym = Y; document.body.classList.remove('intro'); return; }
  cam.intro = { t: -.35, dur: 8.2, a: { x: m.x0 + m.w * .66, z: m.cz + 1, s: 5.6, az: 1.22, inc: .4, y: y + 5 }, b: { ...b, y: Y } }; saluda = () => ui.pista(movil ? 'Toca a alguien para seguir su día, o un edificio para abrirlo' : 'Haz clic en alguien para seguir su día, o en un edificio para abrirlo', 9000);
}

// ── Órdenes ──
function ponVel(v) { vel = v; ui.ritmo(vel, pausa); }
function ir(min) { let d = Math.floor(B.t / 1440) * 1440 + min; if (d <= B.t + 1) d += 1440; meta = d; ui.meta(min); }
function elige(id) { if (id === sel) return; if (sel < 0) antesDe = vel; sel = id; ui.persona(id); if (vel > .25) ponVel(.25); cam.sigue = () => { const e = Q.vivos.e[sel], p = B.gente[sel]; if (p.est === 'conduce') { const v = B.T.veh[p.veh], s = Q.vivos.sv[p.veh]; return { x: s.px + (v.x - s.px) * alfa, z: s.pz + (v.z - s.pz) * alfa, y: B.C.altura(v.x, v.z) }; } return { x: e.sx, z: e.sz, y: e.sy }; }; cam.so = Math.min(cam.so, movil ? 5.4 : 6); hueco(true); sigueCasa(); }
function sigueCasa() { if (sel < 0) return; const p = B.gente[sel]; const b = p.b; if (b !== Q.abre.ob) { Q.abre.abrir(b); } }
function hueco(si) { cam.offo = si && innerWidth >= 760 ? .3 * Math.min(1, cam.asp / 1.6) : 0; cam.offyo = innerWidth < 760 ? (si ? -.42 : -.12) : -.06; }
function suelta(quita = true) { if (sel >= 0) { sel = -1; cam.sigue = null; if (vel === .25) ponVel(antesDe); if (Q) Q.abre.abrir(-1); } if (quita) { ui?.cierra(); if (cam) hueco(false); } }
function abre(id) { if (sel >= 0) suelta(false); const b = B.C.edificios[id]; Q.abre.abrir(id); ui.edificio(id); if (vel > 1) ponVel(1); const mo = b.tipo === 'monasterio', c = Math.cos(cam.inco); const alto = b.pisos > 1 ? (b.pisos - 1) * (b.d * Math.sin(cam.inco) * .92 + 1.25) : 0; const s = mo ? 13 : Math.max(b.w * .62, (alto + b.d) * .62) * (cam.asp < 1 ? 1.35 : 1) + .8, k = alto / 2 / Math.tan(cam.inco); cam.va(b.cx - Math.sin(cam.azo) * k * 1.0, b.cz - Math.cos(cam.azo) * k * 1.0, Math.max(s, 3.4)); hueco(true); }
function cierraEdif() { Q.abre.abrir(-1); ui.cierra(); hueco(false); }
function provoca(k) { const e = B.provoca(k); ui.suceso(k, e); son.golpe(k, e); if (e && e.activo) { if (k === 'fiesta') { const p = B.C.templete; if (sel < 0) { Q.abre.abrir(-1); cam.va(p.x, p.z - .5, movil ? 9 : 10); } } if (k === 'averia') { const v = B.T.veh[e.tranvia]; if (v && sel < 0) cam.va(v.x, v.z, 9); } } return e; }

cam.alTocar = () => { document.body.classList.remove('intro'); ui.toca(); son.arranca(); };
cam.alSoltar = () => { cam.sigue = null; };
cam.alPulsar = (x, y, dedo) => { if (!listo) return; const k = que(x, y, dedo ? 26 : 13); if (k?.p !== undefined) elige(k.p); else if (k?.g !== undefined) ui.gato(B.gatos[k.g]); else if (k?.b !== undefined) { if (Q.abre.ob === k.b && sel < 0) cierraEdif(); else abre(k.b); } else if (sel >= 0) suelta(); else if (Q.abre.ob >= 0) cierraEdif(); else ui.fuera(); };
let paX = 0, paY = 0, paT = 0; cam.alPasar = e => { if (e.pointerType !== 'mouse' || !listo) return; paX = e.clientX; paY = e.clientY; paT = e.target === lienzo ? 1 : 0; };

// Qué hay bajo el dedo: primero personas y gatos, luego edificios
const v3 = new THREE.Vector3();
function que(cx, cy, radio) {
  const c = lienzo.getBoundingClientRect(), pr = (x, y, z) => { v3.set(x, y, z).project(cam.cam); return Math.hypot((v3.x + 1) / 2 * c.width - cx, (1 - v3.y) / 2 * c.height - cy); }, ray = cam.rayo(cx, cy), o = ray.o, d = ray.d, px = c.height / (2 * cam.s), R = Math.max(radio, .32 * px); let m = R, id = null;
  // dos cajas por edificio: hasta el alero para saber qué tapa, hasta la cumbrera para poder tocarlo
  let tb = 1e9, eb = -1, tm = 1e9; const caja = (b, y1) => { let t0 = -1e9, t1 = 1e9; for (const [p, q, a, e] of [[o.x, d.x, b.x0, b.x1], [o.y, d.y, b.base - 1, y1], [o.z, d.z, b.z0, b.z1]]) { const u = (a - p) / q, w = (e - p) / q; t0 = Math.max(t0, Math.min(u, w)); t1 = Math.min(t1, Math.max(u, w)); } return t0 < t1 ? t0 : 1e9; };
  for (const b of B.C.edificios) { if (Q.abre.h[b.id] > .5) continue; const ab = Q.abre.ob === b.id, t = caja(b, ab ? b.base + .3 + (b.pisos - 1) * Q.abre.sep(b.id) : b.base + b.alto + .8); if (t < tb) { tb = t; eb = b.id; } if (!ab && t < 1e9) tm = Math.min(tm, caja(b, b.base + b.pisos * 1.45)); }
  for (let i = 0; i < B.gente.length; i++) { const e = Q.vivos.e[i], p = B.gente[i]; let x = e.sx, y = e.sy, z = e.sz; if (p.est === 'conduce') { const v = B.T.veh[p.veh]; if (!v || v.conductor !== p.id) continue; x = v.x; z = v.z; y = B.C.altura(x, z); } else if (!e.vis) continue; const q = pr(x, y + .36, z); if (q < m) { if (tm < 1e9 && p.b < 0) { const t = (x - o.x) * d.x + (y - o.y) * d.y + (z - o.z) * d.z; if (t > tm + 1.2) continue; } m = q; id = { p: i }; } }
  if (id) return id; B.gatos.forEach((g, i) => { const s = Q.vivos.sg[i], q = pr(s.x, s.y + .1, s.z); if (q < Math.min(m, R * .8)) { m = q; id = { g: i }; } }); return id || (eb >= 0 ? { b: eb } : null);
}

// ── Bucle ──
function vuelta(t) {
  requestAnimationFrame(vuelta); if (!listo) return; let dt = Math.min(.1, (t - ult) / 1000); ult = t; if (dt <= 0) return; cuadro++; mide(dt);
  const viv = Q.vivos;
  if (meta !== null) { const c = performance.now(); while (B.t < meta && performance.now() - c < 13) { viv.antes(); B.paso(); } alfa = 1; if (B.t >= meta) { meta = null; ui.meta(null); alfa = 0; } }
  else if (!pausa) { alfa += dt * PASO_S * vel; const n = Math.floor(alfa), c = performance.now(); let i = 0; for (; i < n; i++) { if (i >= n - 1 || performance.now() - c > 11) viv.antes(); B.paso(); if (performance.now() - c > 11) { i++; break; } } alfa -= i; if (alfa > 1) alfa = 1; }
  const k = pausa ? alfa : Math.min(1, alfa); U.uT.value = (U.uT.value + (pausa ? dt * .25 : dt)) % 4000;
  cam.paso(dt, Q.H.suelo); if (saluda && (!cam.intro || cam.intro.t > 4.4)) document.body.classList.remove('intro'); if (saluda && !cam.intro) { const f = saluda; saluda = null; if (sel < 0) f(); } if (sel >= 0) { sigueCasa(); if (cuadro % 6 === 0) ui.refresca(sel); } else if (cuadro % 30 === 0) ui.refresca(-1);
  Q.amb.hora(B.hora); viv.noche = Q.amb.noche; Q.abre.paso(dt, cam.az, cam.inc); Q.amb.salas(dt); viv.dibuja(k, Math.min(dt, .05), Q.abre, sel); Q.amb.menudo(dt); Q.amb.luces(viv); rastro(t / 1000);
  // calado delante de quien se sigue o del edificio abierto
  const F = U.uFoco.value; let w = 0; if (sel >= 0) { const p = B.gente[sel], e = viv.e[sel]; if (Q.abre.ob < 0) { v3.set(e.sx, e.sy + .3, e.sz).applyMatrix4(cam.cam.matrixWorldInverse); F.x = v3.x; F.y = v3.y; F.z = v3.z; w = 1.7; U.uFocoY.value = e.sy; } } if (Q.abre.ob >= 0) { const b = B.C.edificios[Q.abre.ob], h = (b.pisos - 1) * Q.abre.sep(b.id); v3.set(b.cx, b.base + h * .5, b.cz).applyMatrix4(cam.cam.matrixWorldInverse); F.x = v3.x; F.y = v3.y; F.z = v3.z + Math.max(b.w, b.d) * .5; w = Math.max(b.w, b.d) * .62 + h * .45; U.uFocoY.value = b.base; } F.w += (w - F.w) * Math.min(1, dt * 5); if (F.w < .05) F.w = 0;
  const px = r.domElement.height / (2 * cam.s); Q.amb.uR.z.value = px; { const a = Q.amb.uR, S = Math.min(cam.s, 40) * 2.3; a.c.value.set(cam.t.x, cam.ym, cam.t.z); a.t.value.set(S * Math.max(1, cam.asp) * 1.15, 15, S * Math.max(1.6, cam.asp), 0); a.l.value = Math.max(.32, Math.min(1.1, cam.s * .045)); }
  const N = NIV[cal.n]; if (cuadro % N.cada === 0 || cuadro < 3) { Q.amb.sombra(cam.cam); r.shadowMap.needsUpdate = true; } r.shadowMap.autoUpdate = false;
  r.info.reset(); if (N.post) { r.setRenderTarget(post.A); r.setClearColor(0x8f7c66, 1); r.clear(); r.render(Q.escena, cam.cam); post.compon(cam.s, Q.amb.noche); } else { r.setRenderTarget(null); r.setClearColor(0x8f7c66, 1); r.clear(); r.render(Q.escena, cam.cam); }
  ui.reloj(B); if (cuadro % 12 === 0) son.paso(B, cam, Q, pausa ? 0 : vel); if (paT && cuadro % 5 === 0) { const q = cam.p.size ? null : que(paX, paY, 11); lienzo.classList.toggle('mano', !!q); ui.nombre(q && q.p !== undefined && q.p !== sel ? B.gente[q.p].nombre : q && q.g !== undefined ? B.gatos[q.g].nombre : null, paX, paY); }
}
// Punteado hasta el destino y señal sobre la cabeza
let ras = null;
function rastro() {
  if (!ras || ras.q !== Q) { const mk = (g, n) => { g.setAttribute('info', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 4).map((_, i) => [15, -1, -1, 3][i % 4]), 4)); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 3).fill(1), 3)); g.setAttribute('iCol', new THREE.InstancedBufferAttribute(new Float32Array(n * 4).map((_, i) => [.9, .24, .08, .38][i % 4]), 4)); const m = new THREE.InstancedMesh(g, Q.mats.OBJETO, n); m.frustumCulled = false; Q.escena.add(m); return m; }; ras = { q: Q, a: mk(new THREE.CylinderGeometry(.055, .055, .02, 8), 120), b: mk(new THREE.ConeGeometry(.075, .15, 10).rotateX(Math.PI), 1), m: new THREE.Matrix4() }; }
  let n = 0; ras.b.count = 0; if (sel >= 0) { const p = B.gente[sel], e = Q.vivos.e[sel], V = p.viaje || (p.lider >= 0 ? B.gente[p.lider].viaje : null); if (e.vis) { ras.b.count = 1; ras.b.setMatrixAt(0, ras.m.makeTranslation(e.sx, e.sy + .98 * p.ta + (p.paraguas && B.lluvia > .1 && p.b < 0 ? .2 : 0) + (p.est === 'bici' ? .1 : 0) - e.tum * .55 + Math.sin(U.uT.value * 3.4) * .03, e.sz)); ras.b.instanceMatrix.needsUpdate = true; }
    if (V) { let ax = e.sx, az = e.sz, rest = .35; for (let k = V.k; k < V.tramos.length && n < 120; k++) { const T2 = V.tramos[k]; if (T2.m !== 'pie') { rest = .2; const w = V.tramos[k + 1]?.w?.[0]; if (w) { ax = w.x; az = w.z; } continue; } for (let i = k === V.k ? V.i : 0; i < T2.w.length && n < 120; i++) { const q = T2.w[i]; if (q.b >= 0) { ax = q.x; az = q.z; continue; } const l = Math.hypot(q.x - ax, q.z - az); while (rest < l && n < 120) { const x = ax + (q.x - ax) * rest / l, z = az + (q.z - az) * rest / l; ras.a.setMatrixAt(n++, ras.m.makeTranslation(x, Q.H.suelo(x, z) + .02, z)); rest += .42; } rest -= l; ax = q.x; az = q.z; } } } }
  ras.a.count = n; ras.a.visible = n > 0; ras.a.instanceMatrix.needsUpdate = true; ras.b.visible = ras.b.count > 0;
}

ui = new Interfaz({ elige, suelta, abre, cierraEdif, provoca, ir, son, nueva: s => { const u = new URL(location.href); u.search = '?semilla=' + encodeURIComponent(s); history.replaceState(null, '', u); levanta(s, false); }, pausa: () => { pausa = !pausa; ui.ritmo(vel, pausa); }, ritmo: () => { const l = [.25, 1, 4, 16]; pausa = false; ponVel(l[(l.indexOf(vel) + 1) % 4]); antesDe = vel; }, vista: () => { suelta(); Q.abre.abrir(-1); const L = B.C.limites; cam.va((L.x0 + L.x1) / 2, (L.z0 + L.z1) / 2 + 3, cam.asp > 1 ? 47 : 68, .72, .62); }, centra: (x, z, s) => { suelta(false); cam.va(x, z, s); hueco(true); }, foco: id => { const e = Q.vivos.e[id]; return e; }, alAzar: () => { const l = B.gente.filter(p => !p.dormido && (p.b < 0 || Math.random() < .15)); elige((l.length ? l : B.gente)[Math.floor(Math.random() * (l.length || B.gente.length))].id); }, sel: () => sel, toca: () => cam.alTocar() });
addEventListener('resize', () => { aplica(); hueco(!$('#ficha').hidden); }); document.addEventListener('visibilitychange', () => { ult = performance.now(); son.calla(document.hidden); });
addEventListener('keydown', e => { if (e.target.matches('input') || !listo) return; const k = e.key.toLowerCase(); if (k === ' ') { e.preventDefault(); $('#pausa').click(); } else if (k === 'escape') { if (sel >= 0) suelta(); else cierraEdif(); } else if (k === 'q' || k === 'e') cam.azo += k === 'q' ? -.4 : .4; else if (k === '+' || k === '-') cam.so = Math.max(cam.min, Math.min(cam.max, cam.so * (k === '+' ? .8 : 1.25))); else if (k.startsWith('arrow') && e.target === document.body) { const s = cam.so * .15; cam.sigue && (cam.sigue = null); cam.pan(k === 'arrowleft' ? -s : k === 'arrowright' ? s : 0, k === 'arrowup' ? s : k === 'arrowdown' ? -s : 0); } });
// la maqueta cede un poco de lado y vuelve: se puede arrastrar
let amaga = 0; window.Amago?.(lienzo, g => { cam.pan((g - amaga) * cam.so * .07, 0); amaga = g; }, { puede: () => listo && !saluda && !cam.intro && sel < 0 });
aplica(); requestAnimationFrame(vuelta);
levanta(par.get('semilla') || '1563', true).catch(e => { console.error(e); $('#telon-txt').textContent = 'No se ha podido levantar la maqueta: ' + e.message; });
