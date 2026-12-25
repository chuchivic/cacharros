/* Fase 1: la prueba de estilo. Pala, pelota y mano, con tiempo y cámara libres. */
import { Pintor, mat, v3 } from './pintor.js';
import { estado, pelota, camino, ritmo, INI, FIN } from './golpe.js';
const $ = s => document.querySelector(s), lim = (v, a, b) => v < a ? a : v > b ? b : v, cv = $('#c'), calma = matchMedia('(prefers-reduced-motion:reduce)').matches, Q = new URLSearchParams(location.search);
/* reloj: de segundos de pantalla a instante del golpe */
const N = 6000, R = new Float32Array(N + 1); for (let i = 1; i <= N; i++) R[i] = R[i - 1] + (FIN - INI) / N / ritmo(INI + (FIN - INI) * (i - .5) / N);
const DURA = R[N], instante = s => { let a = 0, b = N; while (b - a > 1) { const m = a + b >> 1; R[m] > s ? b = m : a = m } return INI + (FIN - INI) * (a + (s - R[a]) / (R[b] - R[a] || 1)) / N };
const cam = { az: 2.02, al: .13, d: 4.3, c: [.1, -.15, .75] }, meta = { ...cam }; let s = 0, anda = !calma, pincel = .5, esc = 1, sucio = true, pin;
const aviso = t => $('#aviso').textContent = t;
function tamaño() { const d = Math.min(devicePixelRatio || 1, 2) * calidad, w = Math.max(1, Math.round(innerWidth * d)), h = Math.max(1, Math.round(innerHeight * d)); esc = d; pin.mide(w, h); const a = w < h * .9; if (a !== alta) { const k = a ? 1.75 : alta === undefined ? 1 : 1 / 1.75; meta.d = cam.d *= k; alta = a } sucio = true }
let alta;
let calidad = +(Q.get('calidad') || 1);
function cuadro() {
  const t = instante(s), e = estado(t), r = ritmo(t), lento = lim(-Math.log(r) / 7.5, 0, 1), fov = innerWidth < innerHeight ? .95 : .72;
  const [x, y, z] = [Math.cos(cam.al) * Math.sin(cam.az), Math.sin(cam.al), Math.cos(cam.al) * Math.cos(cam.az)], ojo = v3.sum(cam.c, v3.esc([-x, y, -z], cam.d)); ojo[1] = Math.max(ojo[1], -10);
  /* el tiempo decide la pincelada: de 24 a 9 píxeles entre una y otra */
  const gordo = (24 - 15 * lento) * Math.pow(2.4, pincel * 2 - 1), cola = .012 + .075 * (1 - lento);
  pin.pinta({ vista: mat.mira(ojo, cam.c), proy: mat.persp(fov, pin.w / pin.h, Math.max(.05, cam.d * .03), 160), ojo, fov, gordo, esc, obtura: .0075 * Math.pow(r, .8), brazo: e.brazo, pelota: e.pelota, estela: { fuerza: 1, s0: camino(t), p: u => pelota(t - u * cola) } });
  $('#v').textContent = r > .6 ? 'tiempo real' : '1/' + (1 / r < 20 ? (1 / r).toFixed(0) : 1 / r < 200 ? Math.round(1 / r / 10) * 10 : (Math.round(1 / r / 100) * 100).toLocaleString("es-ES", { useGrouping: "always" })); if (document.activeElement !== $('#t')) $('#t').value = s / DURA;
}
let antes = 0, lentos = 0, vistos = 0;
function bucle(a) {
  const dt = Math.min(.05, (a - antes) / 1000 || 0); if (anda && !Q.has('fijo')) { vistos++; if (a - antes > 34) lentos++; if (vistos >= 90) { if (lentos > 45 && calidad > .5) { calidad *= .8; pin.tope = Math.max(.6, pin.tope * .9); tamaño() } vistos = lentos = 0 } } antes = a;
  if (anda) { s += dt; if (s >= DURA) s = 0; sucio = true }
  let m = 0; for (const k of ['az', 'al', 'd']) { const x = (meta[k] - cam[k]) * (calma ? 1 : 1 - Math.exp(-dt * 9)); cam[k] += x; m += Math.abs(x) } if (m > 1e-5) sucio = true;
  if (sucio && !document.hidden) { sucio = false; cuadro() } requestAnimationFrame(bucle);
}
function manos() {
  const P = new Map; let pd = 0; const gira = (x, y) => { meta.az -= x * .006; meta.al = lim(meta.al + y * .005, -1.2, 1.45); sucio = true }, zoom = k => { meta.d = lim(meta.d * k, 1.1, 34); sucio = true };
  cv.addEventListener('pointerdown', e => { cv.setPointerCapture(e.pointerId); P.set(e.pointerId, [e.clientX, e.clientY]); pd = 0 });
  cv.addEventListener('pointermove', e => { const a = P.get(e.pointerId); if (!a) return; const x = e.clientX - a[0], y = e.clientY - a[1]; P.set(e.pointerId, [e.clientX, e.clientY]); if (P.size === 1) gira(x, y); else { const [p, q] = [...P.values()], d = Math.hypot(p[0] - q[0], p[1] - q[1]); if (pd) zoom(pd / d); pd = d; gira(x * .5, y * .5) } });
  for (const n of ['pointerup', 'pointercancel']) cv.addEventListener(n, e => { P.delete(e.pointerId); pd = 0 });
  cv.addEventListener('wheel', e => { e.preventDefault(); zoom(Math.exp(e.deltaY * .0012)) }, { passive: false });
  cv.addEventListener('keydown', e => { const k = { ArrowLeft: () => gira(-30, 0), ArrowRight: () => gira(30, 0), ArrowUp: () => gira(0, 30), ArrowDown: () => gira(0, -30), '+': () => zoom(.88), '-': () => zoom(1.14), ' ': () => pausa(anda) }[e.key]; if (k) { k(); e.preventDefault() } });
  $('#play').onclick = () => pausa(anda); $('#t').oninput = e => { pausa(true); s = e.target.value * DURA * .9999; sucio = true }; $('#g').oninput = e => { pincel = +e.target.value; sucio = true };
}
function pausa(p) { anda = !p; $('#play').textContent = p ? '▶' : '❚❚'; $('#play').setAttribute('aria-label', p ? 'Seguir' : 'Pausa'); sucio = true }
try {
  const [i, b] = await Promise.all([fetch('datos/cuadro.json').then(r => { if (!r.ok) throw 0; return r.json() }), fetch('datos/cuadro.bin').then(r => { if (!r.ok) throw 0; return r.arrayBuffer() })]);
  pin = new Pintor(cv, i, b); tamaño(); addEventListener('resize', tamaño); manos(); pausa(!anda); $('#mandos').hidden = false; aviso('');
  /* para las pruebas: pimpam.ve({t, az, al, d, c, pincel}) */
  window.pimpam = { ve(o) { pausa(true); if ('t' in o) { let a = 0, b = DURA; for (let k = 0; k < 50; k++) { const m = (a + b) / 2; instante(m) < o.t ? a = m : b = m } s = a } for (const k of ['az', 'al', 'd', 'c']) if (k in o) cam[k] = meta[k] = o[k]; if ('pincel' in o) pincel = o.pincel; cuadro() }, DURA };
  requestAnimationFrame(bucle);
} catch (e) { console.error(e); aviso(e instanceof Error && /WebGL2/.test(e.message) ? 'Este navegador no tiene WebGL2, y sin él no se puede pintar.' : 'No se ha podido cargar el cuadro. Prueba a recargar la página.') }
