/* La obra: el reloj, la cámara guiada, el corte de la goma y los mandos.
   Primero el punto con el tiempo frenado en el golpe; un apagón; el punto otra vez, entero y a su velocidad. */
import { Pintor, mat, v3 } from './pintor.js';
import { Sonido } from './sonido.js';
import { Cuerpos } from './cuerpos.js';
import { Escena } from './escena.js';
import { pelota, camino, ritmo, INI, FIN, CON, PARA, BOTES, GOLPES, SUELOS, vueltas, CL, Tl, Ml } from './golpe.js';
const $ = s => document.querySelector(s), lim = (v, a, b) => v < a ? a : v > b ? b : v, sua = (a, b, v) => { v = lim((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v) }, cv = $('#c'), calma = matchMedia('(prefers-reduced-motion:reduce)').matches, Q = new URLSearchParams(location.search);
/* reloj: de segundos de pantalla a instante del golpe. Se avanza a pasos iguales de pantalla, que en el contacto son microsegundos */
const R = [INI]; { const h = 1 / 240; let t = INI; while (t < FIN) { const k = t + ritmo(t) * h / 2; t += ritmo(k) * h; R.push(t) } } const HZ = 240, LENTA = (R.length - 1) / HZ, APAGA = .55, ENCIENDE = .75, REP = LENTA + APAGA + ENCIENDE, DURA = REP + FIN - INI + 1.4;
const instante = s => { if (s >= LENTA + APAGA) return Math.min(FIN, INI + Math.max(0, s - REP)); const x = lim(s * HZ, 0, R.length - 1.001), i = x | 0; return R[i] + (R[i + 1] - R[i]) * (x - i) }, segundo = t => { let a = 0, b = R.length - 1; while (b - a > 1) { const m = a + b >> 1; R[m] > t ? b = m : a = m } return (a + (t - R[a]) / (R[b] - R[a] || 1)) / HZ };
/* cuánto corre el tiempo y cuánta luz hay en cada segundo de pantalla */
const correEn = s => s < LENTA ? ritmo(instante(s)) : 1, luzEn = s => sua(0, 1.1, s) * (1 - sua(LENTA - .1, LENTA + APAGA, s)) + sua(LENTA + APAGA, REP + .1, s);
/* la cámara guiada: segundo, giro, altura, distancia, cuánto se pega al contacto y a dónde mira mientras no se pega. De pie y tumbada llevan principio y final distintos */
const LEJOS = {
  ancho: [[[INI, .80, .15, 60, 0, -29, -4, 5], [-.70, .84, .15, 52, 0, -25, -4, 5], [-.36, .93, .16, 33, .15, -13, -3, 4]], [[.10, .74, .20, 24, .35, -8, -3, 3], [.30, .34, .17, 62, 0, -38, -5, 0], [.60, .16, .15, 60, 0, -40, -6, -1], [FIN, .06, .14, 53, 0, -42, -6, -2]], [[0, .05, .16, 66, 0, -33, -4.5, 1], [1, -.05, .14, 63, 0, -36, -4.5, 0]]],
  alto: [[[INI, 1.10, .20, 62, 0, -34, -4, -1], [-.70, 1.08, .19, 56, 0, -30, -4, 0], [-.36, 1.02, .17, 34, .15, -14, -3, 2]], [[.10, .90, .22, 26, .35, -9, -3, 2], [.30, 1.16, .22, 58, 0, -38, -5, -2], [FIN, 1.22, .20, 60, 0, -41, -5, -2]], [[0, -2.12, .24, 62, 0, -27, -4.5, 2], [1, -2.05, .22, 58, 0, -28, -4.5, 1]]]
};
const CERCA = [[-.09, .95, .17, 13, .6], [-.022, .90, .15, 6.2, 1], [-.006, .86, .16, 3.6, 1], [-.0012, .74, .15, 2.3, 1], [0, .58, .11, 1.7, 1], [PARA, .36, .07, 1.05, 1], [.0009, .28, .10, 1.7, 1], [CON, .34, .14, 2.3, 1], [.004, .55, .16, 3.0, 1], [.012, .72, .16, 4.6, 1], [.04, .82, .18, 11, .8]].map(p => [...p, -5, -1.7, .8]);
const RUTA = Object.fromEntries(Object.entries(LEJOS).map(([k, [a, b, c]]) => [k, [[...a, ...CERCA, ...b].map(([t, ...p]) => [segundo(t), ...p]), c.map(([u, ...p]) => [LENTA + APAGA + u * (DURA - LENTA - APAGA), ...p])]]));
function guia(s) { const PLANOS = RUTA[alta ? 'alto' : 'ancho'][s < LENTA + APAGA ? 0 : 1]; let i = 1; while (i < PLANOS.length - 1 && PLANOS[i][0] < s) i++; const P = k => PLANOS[lim(k, 0, PLANOS.length - 1)], a = P(i - 1), b = P(i), h = b[0] - a[0] || 1, u = lim((s - a[0]) / h, 0, 1), pen = (k, j) => { const x = P(k - 1), y = P(k), z = P(k + 1), m = (y[j] - x[j]) / (y[0] - x[0] || 1e9), n = (z[j] - y[j]) / (z[0] - y[0] || 1e9); return m * n <= 0 ? 0 : 2 * m * n / (m + n) };
  const v = j => { const g = j === 3 ? Math.log : x => x, A = a[j], B = b[j]; return (2 * u ** 3 - 3 * u * u + 1) * A + (u ** 3 - 2 * u * u + u) * h * pen(i - 1, j) + (3 * u * u - 2 * u ** 3) * B + (u ** 3 - u * u) * h * pen(i, j) }; return { az: v(1), al: v(2), d: v(3), c: v(4), fx: v(5), fy: v(6), fz: v(7) } }
const DICE = [[-.0006, .00015, 'Esto dura una milésima y media.'], [PARA - .00006, PARA + .00022, 'Aquí la pelota no gira.'], [.0035, .012, 'Su cerebro todavía no lo sabe.']];
let alta = innerWidth < innerHeight * .9; const EJES = ['az', 'al', 'd', 'c', 'fx', 'fy', 'fz'], cam = { ...guia(0) }, meta = { ...cam }; let s = 0, anda = !calma, libre = false, pincel = .5, esc = 1, sucio = true, pin, pista, dentro = null, abre = 0;
const aviso = t => $('#aviso').textContent = t; let calidad = +(Q.get('calidad') || 1);
function tamaño() { const d = Math.min(devicePixelRatio || 1, 2) * calidad, w = Math.max(1, Math.round(innerWidth * d)), h = Math.max(1, Math.round(innerHeight * d)); esc = d; pin.mide(w, h); alta = w < h * .9; sucio = true }
/* la cámara mira entre el punto de contacto y la pelota, sin alejarse más de lo que cabe */
const sigue = (G, p, d) => { const b = v3.sum(G.C, v3.esc(G.T, lim(G.bola[0], -.2, .2))), v = v3.res(p, b), l = v3.lar(v) - .2, k = l > 0 ? .5 * sua(0, .4, l) * Math.min(1, d * 1.3 / (l + .2)) : 0; return v3.sum(b, v3.esc(v, k)) };
/* el remolino: las pinceladas de la sala se sueltan al llegar la pelota, giran como ella, se paran cuando ella se para y salen al revés, encendidas.
   Va en segundos de pantalla; en la repetición no está */
const S0 = segundo(0), SP = segundo(PARA), S1 = segundo(CON), GIRO = [0]; for (let i = 1; i < R.length; i++) GIRO.push(GIRO[i - 1] + (R[i] < 0 ? -1.5 : vueltas(R[i]) / 55 * (R[i] < PARA ? 2.6 : 3.6)) / HZ);
const remolino = s => { const k = sua(S0 - 2.3, S0 - .2, s) * (1 - sua(S1 + .1, S1 + 2.3, s)); if (k <= 0 || s > LENTA) return [0, 0, 0, 0]; const u = Math.max(0, s - SP); return [k, (GIRO[Math.min(GIRO.length - 1, s * HZ | 0)] - GIRO[SP * HZ | 0]) * (calma ? .3 : 1), u > .12 ? .16 * Math.exp((u - .12) * 1.9) : 0, .5 * sua(S1 - .3, S1 + 1.4, s)] };
function cuadro() {
  const t = instante(s), e = pista.en(t), r = correEn(s), lento = lim(-Math.log(r) / 8.6, 0, 1), fov = .72 + (alta ? .22 * sua(20, 45, cam.d) : 0), G = e.goma, D = cam.d * (alta ? 1 + (.45 + .5 * sua(1, 5, cam.d)) * (1 - sua(10, 34, cam.d)) : 1);
  const foco = v3.mez([cam.fx, cam.fy, cam.fz], v3.sum(sigue(G, e.p, cam.d), v3.esc(G.N, .06 * lim(cam.d - .5, -.35, 1) + (alta ? .07 * lim(cam.d * 1.4 - .6, 0, 1) : 0))), lim(cam.c, 0, 1));
  const [x, y, z] = [Math.cos(cam.al) * Math.sin(cam.az), Math.sin(cam.al), Math.cos(cam.al) * Math.cos(cam.az)], ojo = v3.sum(foco, v3.esc([-x, y, -z], D)); ojo[1] = Math.max(ojo[1], -10);
  const gordo = (24 - 14.5 * lento) * Math.pow(2.4, pincel * 2 - 1), /* cada golpe empieza estela nueva; la vieja se deshace mientras la pelota está en la goma */
    ult = [CON, ...GOLPES.filter(g => g < 0).reverse()].find(g => g <= t) ?? -9, cola = Math.max(1e-6, Math.min(.012 + .075 * (1 - lento), t - ult)), ab = dentro === null ? 0 : abre, plano = ab > 0 ? -.96 + .955 * ab : -99;
  pin.pinta({ vista: mat.mira(ojo, foco), proy: mat.persp(fov, pin.w / pin.h, Math.max(.02, D * .04), 260), ojo, fov, gordo, esc, obtura: .0075 * Math.pow(r, .8), luz: luzEn(s), remo: remolino(s), palas: e.palas, cuerpos: e.cuerpos, pelota: e.pelota, goma: G, con: CON, cerca: 1 - sua(1.5, 4.5, D), lejos: D, plano, cX: [CL[0] + Ml[0] * plano, CL[1] + Ml[1] * plano, Tl[0], Tl[1]], estela: { ancho: Math.max(.175, D * .0032), fuerza: t < CON ? 1 - (s < LENTA ? sua(S0 - 1.6, S0, s) : 0) : 1, s0: camino(t), p: u => pelota(t - u * cola) } });
  $('#v').textContent = r > .6 ? 'tiempo real' : '1/' + (1 / r < 20 ? (1 / r).toFixed(0) : 1 / r < 200 ? Math.round(1 / r / 10) * 10 : (Math.round(1 / r / 100) * 100).toLocaleString('es-ES', { useGrouping: 'always' })); if (document.activeElement !== $('#t') || anda) $('#t').value = s / DURA;
  let o = 0; if (s < LENTA) for (const [a, b, x] of DICE) { const A = segundo(a), B = segundo(b), k = sua(A, A + .45, s) * (1 - sua(B - .45, B, s)); if (k > o) { o = k; if ($('#dice').textContent !== x) $('#dice').textContent = x } } $('#dice').style.opacity = o;
}
const son = Sonido($('#son'), { CON, PARA, golpes: [...BOTES.map(t => [t, 'mesa']), ...SUELOS.map(t => [t, 'suelo']), ...GOLPES.filter(t => t).map(t => [t, 'pim']), ...[-.53, -.34, -.24, .24, .36].map(t => [t, 'suela']), [-.10, 'frena'], [0, 'entra'], [PARA + .00008, 'prende'], [CON, 'sale']] });
let antesS = 0, antes = 0, lentos = 0, vistos = 0;
function bucle(a) {
  const dt = Math.min(.05, (a - antes) / 1000 || 0); if (anda && !Q.has('fijo')) { vistos++; if (a - antes > 34) lentos++; if (vistos >= 90) { if (lentos > 45 && calidad > .5) { calidad *= .8; pin.tope = Math.max(.7, pin.tope * .9); tamaño() } vistos = lentos = 0 } } antes = a;
  if (anda) { s += dt; if (s >= DURA) { s = DURA - 1e-4; pausa(true) } sucio = true; if ((antesS < LENTA + APAGA) !== (s < LENTA + APAGA) && !libre) Object.assign(cam, guia(s)); antesS = s }
  { const t = instante(s); son.sigue(t, correEn(s), vueltas(t), anda && luzEn(s) > .02, remolino(s)[0]) }
  if (!libre) Object.assign(meta, guia(s)); const ab = dentro ? 1 : 0; if (dentro !== null && abre !== ab) { abre = calma ? ab : lim(abre + Math.sign(ab - abre) * dt * .7, 0, 1); sucio = true }
  let m = 0; for (const k of EJES) { const x = (meta[k] - cam[k]) * (calma ? 1 : 1 - Math.exp(-dt * 7)); cam[k] += x; m += Math.abs(x) } if (m > 1e-5) sucio = true;
  if (sucio && !document.hidden) { sucio = false; cuadro() } requestAnimationFrame(bucle);
}
function suelta(l) { libre = l; $('#cam').hidden = !l; sucio = true }
function manos() {
  const P = new Map; let pd = 0; const gira = (x, y) => { suelta(true); meta.az -= x * .006; meta.al = lim(meta.al + y * .005, -1.2, 1.45) }, zoom = k => { suelta(true); meta.d = lim(meta.d * k, .3, 70) };
  cv.addEventListener('pointerdown', e => { cv.setPointerCapture(e.pointerId); P.set(e.pointerId, [e.clientX, e.clientY]); pd = 0 });
  cv.addEventListener('pointermove', e => { const a = P.get(e.pointerId); if (!a) return; const x = e.clientX - a[0], y = e.clientY - a[1]; if (!x && !y) return; P.set(e.pointerId, [e.clientX, e.clientY]); if (P.size === 1) gira(x, y); else { const [p, q] = [...P.values()], d = Math.hypot(p[0] - q[0], p[1] - q[1]); if (pd) zoom(pd / d); pd = d; gira(x * .5, y * .5) } });
  for (const n of ['pointerup', 'pointercancel']) cv.addEventListener(n, e => { P.delete(e.pointerId); pd = 0 });
  cv.addEventListener('wheel', e => { e.preventDefault(); zoom(Math.exp(e.deltaY * .0012)) }, { passive: false });
  cv.addEventListener('keydown', e => { const k = { ArrowLeft: () => gira(-30, 0), ArrowRight: () => gira(30, 0), ArrowUp: () => gira(0, 30), ArrowDown: () => gira(0, -30), '+': () => zoom(.88), '-': () => zoom(1.14), ' ': () => pausa(anda) }[e.key]; if (k) { k(); e.preventDefault() } });
  $('#play').onclick = () => pausa(anda); $('#t').oninput = e => { pausa(true); s = antesS = e.target.value * DURA * .9999; if (!libre) Object.assign(cam, guia(s)); sucio = true }; $('#g').oninput = e => { pincel = +e.target.value; sucio = true }; $('#cam').onclick = () => suelta(false);
  $('#den').onclick = () => { const v = dentro === null ? 0 : abre; abre = v; dentro = !(dentro === null ? v > .5 : dentro); $('#den').setAttribute('aria-pressed', dentro); sucio = true };
}
function pausa(p) { $('#credito').hidden = !p; if (!p && s >= DURA - .01) { s = 0; if (!libre) Object.assign(cam, guia(0)) } anda = !p; if (anda && dentro !== null) { dentro = null; $('#den').setAttribute('aria-pressed', false) } const fin = p && s >= DURA - .01; $('#play').textContent = fin ? '↻' : p ? '▶' : '❚❚'; $('#play').setAttribute('aria-label', fin ? 'Verlo otra vez' : p ? 'Seguir' : 'Pausa'); sucio = true }
try {
  const trae = (n, f) => fetch('datos/' + n).then(r => { if (!r.ok) throw 0; return r[f]() }), [i, b, j, h] = await Promise.all([trae('cuadro.json', 'json'), trae('cuadro.bin', 'arrayBuffer'), trae('jugadores.json', 'json'), trae('jugadores.bin', 'arrayBuffer')]);
  pin = new Pintor(cv, i, b); pista = new Escena(new Cuerpos(j, h)); tamaño(); addEventListener('resize', tamaño); manos(); pausa(!anda); $('#mandos').hidden = false; aviso('');
  /* para las pruebas: pimpam.ve({t, az, al, d, c, pincel, dentro}). Sin cámara, la guiada */
  window.pimpam = { son, S0, SP, S1,  ve(o) { pausa(true); s = 's' in o ? o.s : segundo(o.t); suelta(false); Object.assign(cam, guia(s)); for (const k of EJES) if (k in o) { cam[k] = o[k]; suelta(true) } Object.assign(meta, cam); if ('pincel' in o) pincel = o.pincel; dentro = 'dentro' in o ? !!o.dentro : null; abre = dentro ? 1 : 0; cuadro(); return pin.g.getError() }, DURA, LENTA, REP, segundo, instante, get cam() { return cam } };
  requestAnimationFrame(bucle);
} catch (e) { console.error(e); aviso(e instanceof Error && /WebGL2/.test(e.message) ? 'Este navegador no tiene WebGL2, y sin él no se puede pintar.' : 'No se ha podido cargar el cuadro. Prueba a recargar la página.') }
