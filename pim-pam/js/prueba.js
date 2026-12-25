/* Fase 2: el contacto. El tiempo, la cámara guiada, el corte de la goma y los mandos. */
import { Pintor, mat, v3 } from './pintor.js';
import { Sonido } from './sonido.js';
import { estado, pelota, camino, ritmo, INI, FIN, CON, PARA, TB, vueltas, CL, Tl, Ml } from './golpe.js';
const $ = s => document.querySelector(s), lim = (v, a, b) => v < a ? a : v > b ? b : v, sua = (a, b, v) => { v = lim((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v) }, cv = $('#c'), calma = matchMedia('(prefers-reduced-motion:reduce)').matches, Q = new URLSearchParams(location.search);
/* reloj: de segundos de pantalla a instante del golpe. Se avanza a pasos iguales de pantalla, que en el contacto son microsegundos */
const R = [INI]; { const h = 1 / 240; let t = INI; while (t < FIN) { const k = t + ritmo(t) * h / 2; t += ritmo(k) * h; R.push(t) } } const HZ = 240, DURA = (R.length - 1) / HZ;
const instante = s => { const x = lim(s * HZ, 0, R.length - 1.001), i = x | 0; return R[i] + (R[i + 1] - R[i]) * (x - i) }, segundo = t => { let a = 0, b = R.length - 1; while (b - a > 1) { const m = a + b >> 1; R[m] > t ? b = m : a = m } return (a + (t - R[a]) / (R[b] - R[a] || 1)) / HZ };
/* la cámara guiada: instante, giro, altura, distancia y cuánto se pega al contacto */
const PLANOS = [[INI, 1.0, .20, 19, 0], [-.09, .95, .17, 13, .25], [-.022, .78, .13, 5.6, 1], [-.010, .64, .12, 2.9, 1], [-.004, .52, .12, 1.5, 1], [0, .46, .10, 1.0, 1], [PARA, .34, .07, .88, 1], [.00062, .10, .05, .50, 1], [.0011, .05, .04, .44, 1], [.0014, .34, .08, .74, 1], [.0032, .62, .12, 1.25, 1], [.009, .74, .14, 2.8, 1], [.04, .82, .18, 11, .5], [FIN, .85, .24, 19, 0]].map(([t, ...p]) => [segundo(t), ...p]);
function guia(s) { let i = 1; while (i < PLANOS.length - 1 && PLANOS[i][0] < s) i++; const P = k => PLANOS[lim(k, 0, PLANOS.length - 1)], a = P(i - 1), b = P(i), h = b[0] - a[0] || 1, u = lim((s - a[0]) / h, 0, 1), pen = (k, j) => { const x = P(k - 1), y = P(k), z = P(k + 1), m = (y[j] - x[j]) / (y[0] - x[0] || 1e9), n = (z[j] - y[j]) / (z[0] - y[0] || 1e9); return m * n <= 0 ? 0 : 2 * m * n / (m + n) };
  const v = j => { const g = j === 3 ? Math.log : x => x, A = a[j], B = b[j]; return (2 * u ** 3 - 3 * u * u + 1) * A + (u ** 3 - 2 * u * u + u) * h * pen(i - 1, j) + (3 * u * u - 2 * u ** 3) * B + (u ** 3 - u * u) * h * pen(i, j) }; return { az: v(1), al: v(2), d: v(3), c: v(4) } }
const DICE = [[.00001, .00016, 'Esto dura una milésima y media.'], [PARA - .00004, PARA + .00009, 'Aquí la pelota no gira.'], [.0035, .012, 'Su cerebro todavía no lo sabe.']];
const cam = { ...guia(0) }, meta = { ...cam }; let s = 0, anda = !calma, libre = false, pincel = .5, esc = 1, sucio = true, pin, alta = false, dentro = null, abre = 0;
const aviso = t => $('#aviso').textContent = t; let calidad = +(Q.get('calidad') || 1);
function tamaño() { const d = Math.min(devicePixelRatio || 1, 2) * calidad, w = Math.max(1, Math.round(innerWidth * d)), h = Math.max(1, Math.round(innerHeight * d)); esc = d; pin.mide(w, h); alta = w < h * .9; sucio = true }
/* la cámara mira entre el punto de contacto y la pelota, sin alejarse más de lo que cabe */
const sigue = (G, p, d) => { const b = v3.sum(G.C, v3.esc(G.T, lim(G.bola[0], -.2, .2))), v = v3.res(p, b), l = v3.lar(v) - .2, k = l > 0 ? .5 * sua(0, .4, l) * Math.min(1, d * 1.3 / (l + .2)) : 0; return v3.sum(b, v3.esc(v, k)) };
const corteDe = t => sua(.00036, .00060, t) * (1 - sua(.00116, .00136, t));
function cuadro() {
  const t = instante(s), e = estado(t), r = ritmo(t), lento = lim(-Math.log(r) / 8.6, 0, 1), fov = .72, G = e.goma, D = cam.d * (alta ? 1.45 + .5 * sua(1, 5, cam.d) : 1);
  const foco = v3.mez([-5, -1.7, .8], v3.sum(sigue(G, e.p, cam.d), v3.esc(G.N, .06 * lim(cam.d - .5, -.35, 1) + (alta ? .07 * lim(cam.d * 1.4 - .6, 0, 1) : 0))), lim(cam.c, 0, 1));
  const [x, y, z] = [Math.cos(cam.al) * Math.sin(cam.az), Math.sin(cam.al), Math.cos(cam.al) * Math.cos(cam.az)], ojo = v3.sum(foco, v3.esc([-x, y, -z], D)); ojo[1] = Math.max(ojo[1], -10);
  const gordo = (24 - 14.5 * lento) * Math.pow(2.4, pincel * 2 - 1), cola = .012 + .075 * (1 - lento), ab = dentro === null ? corteDe(t) : abre, plano = ab > 0 ? -.96 + .955 * ab : -99;
  pin.pinta({ vista: mat.mira(ojo, foco), proy: mat.persp(fov, pin.w / pin.h, Math.max(.02, D * .04), 160), ojo, fov, gordo, esc, obtura: .0075 * Math.pow(r, .8), brazo: e.brazo, pelota: e.pelota, goma: G, con: CON, cerca: 1 - sua(1.5, 4.5, D), plano, cX: [CL[0] + Ml[0] * plano, CL[1] + Ml[1] * plano, Tl[0], Tl[1]], estela: { fuerza: 1, s0: camino(t), p: u => pelota(t - u * cola) } });
  $('#v').textContent = r > .6 ? 'tiempo real' : '1/' + (1 / r < 20 ? (1 / r).toFixed(0) : 1 / r < 200 ? Math.round(1 / r / 10) * 10 : (Math.round(1 / r / 100) * 100).toLocaleString('es-ES', { useGrouping: 'always' })); if (document.activeElement !== $('#t') || anda) $('#t').value = s / DURA;
  let o = 0; for (const [a, b, x] of DICE) { const A = segundo(a), B = segundo(b), k = sua(A, A + .7, s) * (1 - sua(B - .8, B, s)); if (k > o) { o = k; if ($('#dice').textContent !== x) $('#dice').textContent = x } } $('#dice').style.opacity = o;
}
const son = Sonido($('#son'), { CON, PARA, golpes: [[TB, 'mesa'], [0, 'entra'], [CON, 'sale'], [CON + .186, 'mesa']] });
let antes = 0, lentos = 0, vistos = 0;
function bucle(a) {
  const dt = Math.min(.05, (a - antes) / 1000 || 0); if (anda && !Q.has('fijo')) { vistos++; if (a - antes > 34) lentos++; if (vistos >= 90) { if (lentos > 45 && calidad > .5) { calidad *= .8; pin.tope = Math.max(.7, pin.tope * .9); tamaño() } vistos = lentos = 0 } } antes = a;
  if (anda) { s += dt; if (s >= DURA) s = 0; sucio = true }
  { const t = instante(s); son.sigue(t, ritmo(t), vueltas(t), anda) }
  if (!libre) Object.assign(meta, guia(s)); const ab = dentro ? 1 : 0; if (dentro !== null && abre !== ab) { abre = calma ? ab : lim(abre + Math.sign(ab - abre) * dt * .7, 0, 1); sucio = true }
  let m = 0; for (const k of ['az', 'al', 'd', 'c']) { const x = (meta[k] - cam[k]) * (calma ? 1 : 1 - Math.exp(-dt * 7)); cam[k] += x; m += Math.abs(x) } if (m > 1e-5) sucio = true;
  if (sucio && !document.hidden) { sucio = false; cuadro() } requestAnimationFrame(bucle);
}
function suelta(l) { libre = l; $('#cam').hidden = !l; sucio = true }
function manos() {
  const P = new Map; let pd = 0; const gira = (x, y) => { suelta(true); meta.az -= x * .006; meta.al = lim(meta.al + y * .005, -1.2, 1.45) }, zoom = k => { suelta(true); meta.d = lim(meta.d * k, .3, 34) };
  cv.addEventListener('pointerdown', e => { cv.setPointerCapture(e.pointerId); P.set(e.pointerId, [e.clientX, e.clientY]); pd = 0 });
  cv.addEventListener('pointermove', e => { const a = P.get(e.pointerId); if (!a) return; const x = e.clientX - a[0], y = e.clientY - a[1]; if (!x && !y) return; P.set(e.pointerId, [e.clientX, e.clientY]); if (P.size === 1) gira(x, y); else { const [p, q] = [...P.values()], d = Math.hypot(p[0] - q[0], p[1] - q[1]); if (pd) zoom(pd / d); pd = d; gira(x * .5, y * .5) } });
  for (const n of ['pointerup', 'pointercancel']) cv.addEventListener(n, e => { P.delete(e.pointerId); pd = 0 });
  cv.addEventListener('wheel', e => { e.preventDefault(); zoom(Math.exp(e.deltaY * .0012)) }, { passive: false });
  cv.addEventListener('keydown', e => { const k = { ArrowLeft: () => gira(-30, 0), ArrowRight: () => gira(30, 0), ArrowUp: () => gira(0, 30), ArrowDown: () => gira(0, -30), '+': () => zoom(.88), '-': () => zoom(1.14), ' ': () => pausa(anda) }[e.key]; if (k) { k(); e.preventDefault() } });
  $('#play').onclick = () => pausa(anda); $('#t').oninput = e => { pausa(true); s = e.target.value * DURA * .9999; sucio = true }; $('#g').oninput = e => { pincel = +e.target.value; sucio = true }; $('#cam').onclick = () => suelta(false);
  $('#den').onclick = () => { const v = dentro === null ? corteDe(instante(s)) : abre; abre = v; dentro = !(dentro === null ? v > .5 : dentro); $('#den').setAttribute('aria-pressed', dentro); sucio = true };
}
function pausa(p) { anda = !p; if (anda && dentro !== null) { dentro = null; $('#den').setAttribute('aria-pressed', false) } $('#play').textContent = p ? '▶' : '❚❚'; $('#play').setAttribute('aria-label', p ? 'Seguir' : 'Pausa'); sucio = true }
try {
  const [i, b] = await Promise.all([fetch('datos/cuadro.json').then(r => { if (!r.ok) throw 0; return r.json() }), fetch('datos/cuadro.bin').then(r => { if (!r.ok) throw 0; return r.arrayBuffer() })]);
  pin = new Pintor(cv, i, b); tamaño(); addEventListener('resize', tamaño); manos(); pausa(!anda); $('#mandos').hidden = false; aviso('');
  /* para las pruebas: pimpam.ve({t, az, al, d, c, pincel, dentro}). Sin cámara, la guiada */
  window.pimpam = { son,  ve(o) { pausa(true); s = 's' in o ? o.s : segundo(o.t); suelta(false); Object.assign(cam, guia(s)); for (const k of ['az', 'al', 'd', 'c']) if (k in o) { cam[k] = o[k]; suelta(true) } Object.assign(meta, cam); if ('pincel' in o) pincel = o.pincel; dentro = 'dentro' in o ? !!o.dentro : null; abre = dentro ? 1 : 0; cuadro(); return pin.g.getError() }, DURA, segundo };
  requestAnimationFrame(bucle);
} catch (e) { console.error(e); aviso(e instanceof Error && /WebGL2/.test(e.message) ? 'Este navegador no tiene WebGL2, y sin él no se puede pintar.' : 'No se ha podido cargar el cuadro. Prueba a recargar la página.') }
