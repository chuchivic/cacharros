/* La obra: el reloj, la cámara guiada, el corte de la goma y los mandos.
   Primero el punto con el tiempo frenado en el golpe; un apagón; el punto otra vez, entero y a su velocidad; y luego, cámara libre. */
import { Pintor, mat, v3 } from './pintor.js';
import { Sonido } from './sonido.js';
import { Cuerpos } from './cuerpos.js';
import { Escena } from './escena.js';
import { pelota, camino, ritmo, INI, FIN, CON, PARA, BOTES, GOLPES, SUELOS, vueltas, angulo, roce, fuerzas, CL, Tl, Ml } from './golpe.js';
const $ = s => document.querySelector(s), lim = (v, a, b) => v < a ? a : v > b ? b : v, sua = (a, b, v) => { v = lim((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v) }, cv = $('#c'), calma = matchMedia('(prefers-reduced-motion:reduce)').matches, Q = new URLSearchParams(location.search);
/* reloj: de segundos de pantalla a instante del golpe. Se avanza a pasos iguales de pantalla, que en el contacto son microsegundos */
const R = [INI]; { const h = 1 / 240; let t = INI; while (t < FIN) { const k = t + ritmo(t) * h / 2; t += ritmo(k) * h; R.push(t) } } const HZ = 240, LENTA = (R.length - 1) / HZ, APAGA = .55, ENCIENDE = .75, REP = LENTA + APAGA + ENCIENDE, DURA = REP + FIN - INI + 1.4;
const instante = s => { if (s >= LENTA + APAGA) return Math.min(FIN, INI + Math.max(0, s - REP)); const x = lim(s * HZ, 0, R.length - 1.001), i = x | 0; return R[i] + (R[i + 1] - R[i]) * (x - i) }, segundo = t => { let a = 0, b = R.length - 1; while (b - a > 1) { const m = a + b >> 1; R[m] > t ? b = m : a = m } return (a + (t - R[a]) / (R[b] - R[a] || 1)) / HZ };
/* cuánto corre el tiempo y cuánta luz hay en cada segundo de pantalla */
const correEn = s => s < LENTA ? ritmo(instante(s)) : 1, luzEn = s => sua(0, 1.1, s) * (1 - sua(LENTA - .1, LENTA + APAGA, s)) + sua(LENTA + APAGA, REP + .1, s);
/* la cámara guiada: segundo, giro, altura, distancia, cuánto se pega al contacto y a dónde mira mientras no se pega. De pie y tumbada llevan principio y final distintos */
const LEJOS = {
  ancho: [[[INI, .62, .13, 64, 0, -29, -4, 5], [-1.10, .66, .13, 58, 0, -30, -4, 3], [-.80, .74, .11, 24, 0, -42, -1.5, -4, .3], [-.67, .92, .09, 9, 0, -50, 0, -9, 1]], [[.085, .50, .16, 27, 0, -19, -2.5, 1], [.20, .26, .18, 42, 0, -33, -4, 0], [.34, .26, .17, 62, 0, -39, -5, 0], [.60, .16, .15, 60, 0, -40, -6, -1], [FIN, .06, .14, 53, 0, -42, -6, -2]], [[0, .05, .16, 66, 0, -33, -4.5, 1], [1, -.05, .14, 63, 0, -36, -4.5, 0]]],
  alto: [[[INI, 1.10, .20, 62, 0, -34, -4, -1], [-1.10, 1.08, .19, 56, 0, -34, -4, -1], [-.80, 1.02, .13, 24, 0, -43, -1.5, -4, .3], [-.67, 1.05, .09, 8, 0, -50, 0, -9, 1]], [[.085, .80, .20, 28, 0, -17, -3, 1], [.20, 1.02, .22, 44, 0, -30, -4.5, 0], [.34, 1.16, .22, 58, 0, -38, -5, -2], [FIN, 1.22, .20, 60, 0, -41, -5, -2]], [[0, -2.12, .24, 62, 0, -27, -4.5, 2], [1, -2.05, .22, 58, 0, -28, -4.5, 1]]]
};
/* detrás de la pelota desde que sale de una pala hasta que llega a la otra; al final la cámara la rodea y se queda de lado */
const VIAJE = [[-.60, 1.24, .10, 4.4], [-.48, 1.32, .12, 3.3], [-.30, 1.14, .17, 3.0], [-.14, 1.00, .12, 2.9], [-.03, .98, .10, 2.6], [-.008, .92, .07, 2.5], [-.0022, .74, .01, 2.3]].map(p => [...p, 1, -5, -1.7, .8, 1]);
/* junto al golpe se mira algo desde abajo: la pala pasa por encima de la pelota y así se le ve la goma */
const CERCA = [[0, .30, -.03, 1.15, 1], [.00022, .16, .0, .66, 1], [PARA, .10, .01, .72, 1], [.0009, .10, -.01, .88, 1], [CON, .20, -.04, 1.5, 1], [.004, .32, .0, 2.6, 1], [.0095, .46, .05, 3.3, 1], [.017, .62, .12, 5.6, 1], [.034, .70, .18, 15, .7]].map(p => [...p, -5, -1.7, .8]);
const RUTA = Object.fromEntries(Object.entries(LEJOS).map(([k, [a, b, c]]) => [k, [[...a, ...VIAJE, ...CERCA, ...b].map(([t, ...p]) => [segundo(t), ...p, 0].slice(0, 9)), c.map(([u, ...p]) => [LENTA + APAGA + u * (DURA - LENTA - APAGA), ...p, 0])]]));
function guia(s) { const PLANOS = RUTA[alta ? 'alto' : 'ancho'][s < LENTA + APAGA ? 0 : 1]; let i = 1; while (i < PLANOS.length - 1 && PLANOS[i][0] < s) i++; const P = k => PLANOS[lim(k, 0, PLANOS.length - 1)], a = P(i - 1), b = P(i), h = b[0] - a[0] || 1, u = lim((s - a[0]) / h, 0, 1), pen = (k, j) => { const x = P(k - 1), y = P(k), z = P(k + 1), m = (y[j] - x[j]) / (y[0] - x[0] || 1e9), n = (z[j] - y[j]) / (z[0] - y[0] || 1e9); return m * n <= 0 ? 0 : 2 * m * n / (m + n) };
  const v = j => { const g = j === 3 ? Math.log : x => x, A = a[j], B = b[j]; return (2 * u ** 3 - 3 * u * u + 1) * A + (u ** 3 - 2 * u * u + u) * h * pen(i - 1, j) + (3 * u * u - 2 * u ** 3) * B + (u ** 3 - u * u) * h * pen(i, j) }; return { az: v(1), al: v(2), d: v(3), c: v(4), fx: v(5), fy: v(6), fz: v(7), b: lim(v(8), 0, 1) } }
/* el remolino: las pinceladas de la sala se sueltan al llegar la pelota, giran como ella, se paran cuando ella se para y salen al revés, encendidas.
   Va en segundos de pantalla; en la repetición no está */
const S0 = segundo(0), SP = segundo(PARA), S1 = segundo(CON), GIRO = [0]; for (let i = 1; i < R.length; i++) GIRO.push(GIRO[i - 1] + (R[i] < 0 ? -1.5 : vueltas(R[i]) * (R[i] < PARA ? .047 : .036)) / HZ);
const SE = segundo(.42), pasa = t => t <= CON ? 0 : -pelota(t)[0] * 1.05 + 95 * sua(.14, .40, t);
/* la cola: cuánto se ha deshecho el remolino, hasta dónde ha pasado la pelota y cuánto brilla su huella, que se queda. En la repetición prende de golpe */
const cometa = (s, t) => [s < LENTA ? sua(S1 - .1, S1 + 1.7, s) : 0, pasa(t), t > CON ? 1 : 0, 0];
const via = t => { const V = new Float32Array(72), T = Math.min(t - CON + 1e-5, .085); for (let i = 0; i < 24; i++) V.set(pelota(T > 0 ? t - T * i / 23 : t), i * 3); return V };
/* las luces del golpe: las lámparas se apagan, alumbra el remolino, luego la pelota, y las lámparas vuelven a su paso */
const luces = (s, t) => { if (s >= LENTA) return { faro: 1, brillo: 0, fuego: t > 0 ? .55 * Math.exp(-t / .07) : 0 }; const k = sua(S0 - 1.9, S0 - .1, s), T = segundo(.30); return { faro: 1 - .95 * k * (1 - sua(S1 + 2.4, T + .5, s)), brillo: k * (1 - sua(S1 + .2, S1 + 1.9, s)), fuego: sua(S1 - .4, S1 + .6, s) * (1 - sua(T - .5, T + .9, s)) } };
const remolino = s => { const k = sua(S0 - 2.3, S0 - .2, s) * (s < SE ? 1 : 0); if (k <= 0) return [0, 0, 0, 0]; const u = Math.max(0, s - SP); return [k, (GIRO[Math.min(GIRO.length - 1, s * HZ | 0)] - GIRO[SP * HZ | 0]) * (calma ? .3 : 1), u > .12 ? .16 * Math.exp((u - .12) * 1.9) : 0, .5 * sua(S1 - .3, S1 + 1.4, s)] };
/* el corte se abre solo al llegar la pelota y se cierra cuando se va. Mientras, las pinceladas se afinan hacia el contacto */
const corteEn = s => s >= LENTA ? 0 : calma ? (s >= S0 - 2.2 && s < S1 + 2.6 ? 1 : 0) : sua(S0 - 1.7, S0 - .1, s) * (1 - sua(S1 + .15, S1 + 1.7, s)), finoEn = s => s >= LENTA ? 0 : sua(S0 - 1.5, S0 + .7, s) * (1 - sua(S1 - .1, S1 + 1.3, s)), roza = s => s >= LENTA ? 0 : sua(S0 - .7, S0 + .5, s) * (1 - sua(S1 - .05, S1 + .55, s));
let alta = innerWidth < innerHeight * .9;
/* az, al, d: giro, altura y distancia. A dónde mira: fx, fy, fz, o el contacto (c), o la pelota (b). o: desde los ojos de quien devuelve */
const EJES = ['az', 'al', 'd', 'c', 'fx', 'fy', 'fz', 'b', 'o'], cam = { ...guia(0) }, meta = { ...cam };
/* modo: entrada, peli o libre. guiada: la cámara va sola */
let modo = 'entrada', guiada = true, s = 0, anda = false, pincel = .5, esc = 1, sucio = true, pin, pista, dentro = null, abre = 0, ult = null, listo = false;
const aviso = t => $('#aviso').textContent = t, dedos = matchMedia('(pointer:coarse)').matches; let calidad = +(Q.get('calidad') || 1);
function tamaño() { const d = Math.min(devicePixelRatio || 1, dedos ? 1.75 : 2) * calidad, w = Math.max(1, Math.round(innerWidth * d)), h = Math.max(1, Math.round(innerHeight * d)); esc = d; pin.mide(w, h); alta = w < h * .9; sucio = true }
/* la cámara mira entre el punto de contacto y la pelota, sin alejarse más de lo que cabe */
const sigue = (G, p, d) => { const b = v3.sum(G.C, v3.esc(G.T, lim(G.bola[0], -.2, .2))), v = v3.res(p, b), l = v3.lar(v) - .2, k = l > 0 ? .5 * sua(0, .4, l) * Math.min(1, d * 1.3 / (l + .2)) : 0; return v3.sum(b, v3.esc(v, k)) };
/* de pie hay que alejarse más para que quepa lo mismo */
const lejos = d => d * (alta ? 1 + (.45 + .5 * sua(1, 5, d)) * (1 - sua(10, 34, d)) : 1);
/* que no se salga de la sala ni se meta bajo el suelo */
const SALA = [-26, -10, 0], RAD = [79, 50, 75], encierra = o => { const k = Math.hypot(...o.map((x, i) => (x - SALA[i]) / RAD[i])); if (k > 1) o = o.map((x, i) => SALA[i] + (x - SALA[i]) / k); return [o[0], Math.max(o[1], -10), o[2]] };
const desde = (foco, az, al, D) => v3.sum(foco, v3.esc([-Math.cos(al) * Math.sin(az), Math.sin(al), -Math.cos(al) * Math.cos(az)], D));
/* con «reducir movimiento» no hay viajes: planos fijos, y un parpadeo de luz entre uno y otro */
const CORTES = [[-9, .3], [S0 - 2.2, S1], [S1 + 2.6, LENTA - .4], [LENTA + APAGA, REP]], fijo = s => CORTES.filter(c => c[0] <= s).pop()[1], tajo = s => calma ? CORTES.slice(1, 3).reduce((m, [a]) => m * (1 - Math.max(0, 1 - Math.abs(s - a) / .3)), 1) : 1;
const guion = s => ({ ...guia(calma ? fijo(s) : s), o: 0 });
/* antes de la luz: PRE segundos a oscuras, solo de oído; la lámpara parpadea y se enciende. Sin sonido, la espera es corta */
let PRE = 1.3; const LAMPARA = [[-1.15, 0], [-1.08, .5], [-.98, .05], [-.6, .03], [-.54, .8], [-.44, .12], [-.16, .10], [-.06, 1]], lampara = s => { if (calma) return sua(-.9, .1, s); let i = 1; while (i < LAMPARA.length - 1 && LAMPARA[i][0] < s) i++; const [a, x] = LAMPARA[i - 1], [b, y] = LAMPARA[i]; return x + (y - x) * lim((s - a) / (b - a), 0, 1) };
const PREVIO = [[-3.05, 'pim'], [-2.76, 'mesa'], [-2.42, 'pam'], [-2.12, 'mesa'], [-1.78, 'pim'], [-1.50, 'mesa'], [-1.10, 'chispa'], [-.56, 'chispa'], [-.10, 'lampara']];
const luzDe = s => modo === 'entrada' ? .42 : modo === 'libre' ? (s < LENTA ? Math.max(luzEn(s), anda ? 0 : .5) : luzEn(s)) : tajo(s) * (s < 1.2 ? Math.max(lampara(s), .42 * (1 - sua(-PRE, -PRE + .35, s))) : luzEn(s) * (1 - sua(DURA - .5, DURA, s)));
function cuadro() {
  const t = instante(s), e = pista.en(t), r = correEn(s), lento = lim(-Math.log(r) / 8.6, 0, 1), G = e.goma; let D = lejos(cam.d), fov = .72 + (alta ? .22 * sua(20, 45, cam.d) : 0);
  let foco = v3.mez([cam.fx, cam.fy, cam.fz], v3.sum(sigue(G, e.p, cam.d), v3.esc(G.N, .06 * lim(cam.d - .5, -.35, 1) + .09 * finoEn(s) + (alta ? .07 * lim(cam.d * 1.4 - .6, 0, 1) : 0))), lim(cam.c, 0, 1));
  /* al ir con ella, la cámara pasa por alto los botes: la pelota se mueve dentro del cuadro */
  const an = guiada ? Math.min(.07, Math.abs(t) * .6) : 0, media = an < .002 ? e.p : v3.esc([-1, -.5, 0, .5, 1].reduce((a, u) => v3.sum(a, pelota(t + u * an)), [0, 0, 0]), .2), vuela = v3.esc(v3.res(pelota(t + 1e-4), pelota(t - 1e-4)), 5e3);
  foco = v3.mez(foco, [e.p[0], media[1], media[2]], lim(cam.b, 0, 1)); let ojo = encierra(desde(foco, cam.az, cam.al, D));
  if (cam.o > .001) { const o = sua(0, 1, cam.o), h = e.cuerpos[0].cabeza, a = v3.uni(v3.res(e.p, h)); ojo = v3.mez(ojo, v3.sum(h, v3.sum(v3.esc(a, 1.5), [0, .75, 0])), o); foco = v3.mez(foco, e.p, o); fov += (alta ? .55 : .35) * o }
  D = v3.lar(v3.res(ojo, foco)); ult = { ojo, foco }; if (cam.o > .001) D = Math.max(D, 2);
  const gordo = (24 - 14.5 * lento) * Math.pow(2.4, pincel * 2 - 1), /* cada golpe empieza estela nueva; la vieja se deshace mientras la pelota está en la goma */
    hit = [CON, ...GOLPES.filter(g => g < 0).reverse()].find(g => g <= t) ?? -9, cola = Math.max(1e-6, Math.min((.012 + .075 * (1 - lento)) * (1 - .8 * lim(cam.b, 0, 1) * (guiada ? 1 : .3)), t - hit)), ab = dentro === null ? corteEn(s) : abre, plano = ab > 0 ? -.96 + .955 * ab : -99;
  if (dentro === null) $('#den').setAttribute('aria-pressed', ab > .5); pin.pinta({ fri: [roza(s) * ab, ...fuerzas(t)], fase: s * (calma ? .3 : 1), fino: finoEn(s), vista: mat.mira(ojo, foco), proy: mat.persp(fov, pin.w / pin.h, Math.max(.02, Math.min(D, lejos(cam.d)) * .04), 260), ojo, fov, gordo, esc, obtura: .0075 * Math.pow(r, .8), luz: luzDe(s), remo: remolino(s), come: cometa(s, t), via: via(t), ...luces(s, t), viento: v3.esc(vuela, -2.2 * lim(cam.b, 0, 1)), palas: e.palas, cuerpos: e.cuerpos, /* si la cámara va a su paso, la pelota no se arrastra */ pelota: { ...e.pelota, va: e.pelota.vel, vel: v3.esc(e.pelota.vel, 1 - Math.max(lim(cam.b, 0, 1) * (1 - cam.o), 0)), giro: v3.esc(e.pelota.giro, 1 - .7 * lim(cam.b, 0, 1)) }, goma: G, con: CON, roce: roce(t), hilos: { ang: angulo(t), gira: vueltas(t) / 117, fuerza: s < LENTA ? sua(.36, .60, lento) * (1 - ab) : 0, atras: Math.max(0, t < 0 ? .004 : t - CON) }, cerca: 1 - sua(1.5, 4.5, v3.lar(v3.res(ojo, G.C))), lejos: v3.lar(v3.res(ojo, G.C)), plano, cX: [CL[0] + Ml[0] * plano, CL[1] + Ml[1] * plano, Tl[0], Tl[1]], estela: { ancho: Math.max(.175, D * .0032), fuerza: t < CON ? 1 - (s < LENTA ? sua(S0 - 1.6, S0, s) : 0) : 1, s0: camino(t), p: u => pelota(t - u * cola) } });
  $('#v').textContent = r > .6 ? 'tiempo real' : '1/' + (1 / r < 20 ? (1 / r).toFixed(0) : 1 / r < 200 ? Math.round(1 / r / 10) * 10 : (Math.round(1 / r / 100) * 100).toLocaleString('es-ES', { useGrouping: 'always' })); if (document.activeElement !== $('#t') || anda) $('#t').value = (s - base()) / (largo() - base());
}
const son = Sonido($('#son'), { CON, PARA, golpes: [...BOTES.map(t => [t, 'mesa']), ...SUELOS.map(t => [t, 'suelo']), ...GOLPES.filter(t => t).map(t => [t, 'pim']), ...[-.53, -.34, -.24, .24, .36].map(t => [t, 'suela']), [-.10, 'frena'], [0, 'entra'], [PARA + .00008, 'prende'], [CON, 'sale'], [CON + .0002, 'cometa']] });
/* la cámara libre da vueltas al trozo lento; la película sigue hasta el final de la repetición */
const largo = () => modo === 'libre' ? LENTA : DURA, base = () => modo === 'libre' ? 0 : -PRE;
/* si el aparato no llega, menos píxeles: se mira medio segundo largo y se baja de una vez lo que haga falta */
let antes = 0, suma = 0, vistos = 0, bajas = 0, antesS = 0;
function mide(ms) { if (Q.has('fijo') || ms > 400) return; suma += ms; if (++vistos < 24) return; const m = suma / vistos; suma = vistos = 0; if (m > 27 && calidad > .42 && bajas < 6) { bajas++; calidad = Math.max(.42, calidad * Math.max(.62, Math.sqrt(20 / m))); pin.tope = Math.max(.6, pin.tope * .9); tamaño() } }
function bucle(a) {
  const ms = a - antes, dt = Math.min(.05, ms / 1000 || 0); antes = a; if (anda) mide(ms);
  if (anda) { s += dt; sucio = true; if (modo === 'libre' ? s >= LENTA + APAGA : s >= DURA) { s = 0; if (modo === 'peli') acaba() } else if (modo === 'peli' && guiada && (calma ? fijo(s) !== fijo(antesS) : (antesS < LENTA + APAGA) !== (s < LENTA + APAGA))) Object.assign(cam, guion(s)); antesS = s }
  { const t = instante(s); son.sigue(t, s < 0 ? 1 : correEn(s), vueltas(t), anda && (s < 0 || luzDe(s) > .02), luces(s, t).brillo, luces(s, t).fuego); if (anda && s < 0) for (const [x, q] of PREVIO) if (s - dt < x && s >= x) son.toca(q) }
  if (guiada) Object.assign(meta, guion(s)); else if (teclas.size) anda3(dt); const ab = dentro ? 1 : 0; if (dentro !== null && abre !== ab) { abre = calma ? ab : lim(abre + Math.sign(ab - abre) * dt * .7, 0, 1); sucio = true }
  let m = 0; for (const k of EJES) { const x = (meta[k] - cam[k]) * (calma ? 1 : 1 - Math.exp(-dt * (guiada || tocando ? 9 : 4))); cam[k] += x; m += Math.abs(x) } if (m > 1e-5) sucio = true;
  if (sucio && listo && !document.hidden) { sucio = false; cuadro() } requestAnimationFrame(bucle);
}
/* ---- modos y mandos ---- */
let reposo = 0, tocando = false; const teclas = new Set, B = document.body;
const despierta = () => { B.classList.remove('quieto'); clearTimeout(reposo); reposo = setTimeout(() => { if (modo === 'peli' && anda && !$('#mandos').matches(':focus-within')) B.classList.add('quieto') }, 2600) };
const marca = v => { for (const b of document.querySelectorAll('#vistas button')) b.setAttribute('aria-pressed', b.dataset.v === v) };
function pon(m) { modo = m; B.dataset.modo = m; $('#entrada').hidden = m !== 'entrada'; $('#mandos').hidden = m === 'entrada'; $('#vistas').hidden = $('#cam').hidden = m !== 'libre'; $('#credito').hidden = m === 'peli' && anda; sucio = true; despierta() }
function pausa(p) { anda = !p; if (anda && s >= largo() - .01) s = base(); $('#play').textContent = p ? '▶' : '❚❚'; $('#play').setAttribute('aria-label', p ? 'Seguir' : 'Pausa'); $('#credito').hidden = modo === 'peli' && anda; sucio = true; despierta() }
function peli() { PRE = $('#son').getAttribute('aria-pressed') === 'true' ? 3.3 : 1.3; s = antesS = -PRE; guiada = true; teclas.clear(); quitaCorte(); $('#ayuda').classList.remove('sale'); Object.assign(cam, guion(s)); pon('peli'); pausa(false); cv.focus({ preventScroll: true }) }
/* al soltar la cámara se queda donde está; si iba con el contacto, sigue con él */
function suelta() { if (modo === 'libre') return; if (s < 0) s = 0; if (s >= LENTA) s = modo === 'peli' && s >= REP ? Math.min(segundo(instante(s)), LENTA - .01) : 0; guiada = false; Object.assign(meta, cam); marca(''); pon('libre'); ayuda() }
function acaba() { suelta(); if (calma) { s = S1 - .5; vista('golpe'); pausa(true) } }
const ayuda = () => { const e = $('#ayuda'); e.textContent = dedos ? 'Ahora mueves tú. Un dedo gira, dos te acercan y te desplazan.' : 'Ahora mueves tú. Arrastra para girar, rueda para acercarte, W A S D para andar.'; e.classList.add('sale'); setTimeout(() => e.classList.remove('sale'), 7000) };
/* la vuelta por el lado corto */
const cerca = (a, b) => b + Math.round((a - b) / (2 * Math.PI)) * 2 * Math.PI;
const VISTAS = { grada: () => ({ az: -.05, al: .16, d: alta ? 74 : 60, c: 0, b: 0, o: 0, fx: -33, fy: -5, fz: 0 }), golpe: () => ({ az: .42, al: .12, d: 2.3, c: 1, b: 0, o: 0 }), pelota: () => ({ az: .75, al: .20, d: 5, c: 0, b: 1, o: 0 }), ojos: () => ({ o: 1, b: 1, c: 0 }) };
function vista(v) { const x = VISTAS[v](); if ('az' in x) x.az = cerca(cam.az, x.az); Object.assign(meta, x); marca(v); sucio = true }
/* de los ojos o de un foco que se mueve a una cámara suelta en el mismo sitio, sin salto */
function planta(foco, b) { const v = v3.res(ult.ojo, foco), D = v3.lar(v), al = Math.asin(lim(v[1] / D, -1, 1)); let d = D; for (let i = 0; i < 12; i++) d *= D / lejos(d); const n = { az: cerca(cam.az, Math.atan2(-v[0], -v[2])), al, d, c: 0, b, o: 0, fx: foco[0], fy: foco[1], fz: foco[2] }; Object.assign(cam, n); Object.assign(meta, n) }
function toma() { suelta(); if (meta.o || cam.o > .01) planta(ult.foco, 1); marca('') }
function mueve(x, y, z) { toma(); if (meta.c || meta.b || cam.c > .001 || cam.b > .001) planta(ult.foco, 0); const c = Math.cos(meta.az), i = Math.sin(meta.az), f = [meta.fx - c * x + i * z, meta.fy + y, meta.fz + i * x + c * z]; meta.fx = lim(f[0], -85, 32); meta.fy = lim(f[1], -10.5, 14); meta.fz = lim(f[2], -48, 48); sucio = true }
const anda3 = dt => { const v = dt * Math.max(2, Math.min(24, meta.d * .8)), k = t => teclas.has(t) ? v : 0; mueve(k('KeyD') - k('KeyA'), k('KeyE') - k('KeyQ'), k('KeyW') - k('KeyS')) };
const gira = (x, y) => { toma(); meta.az -= x * .006; meta.al = lim(meta.al + y * .005, -1.2, 1.45) }, zoom = k => { toma(); meta.d = lim(meta.d * k, .45, 78) }, arrastra = (x, y) => { const k = lejos(meta.d) * .76 / innerHeight; mueve(-x * k, y * k, 0) };
const quitaCorte = () => { dentro = null; abre = 0; $('#den').setAttribute('aria-pressed', false) };
function manos() {
  const P = new Map; let pd = 0, lleva = 0; const suel = e => { P.delete(e.pointerId); pd = 0; tocando = P.size > 0 };
  cv.addEventListener('pointerdown', e => { cv.setPointerCapture(e.pointerId); P.set(e.pointerId, [e.clientX, e.clientY]); pd = lleva = 0 });
  cv.addEventListener('pointermove', e => { const a = P.get(e.pointerId); if (!a) return; const x = e.clientX - a[0], y = e.clientY - a[1]; if (!x && !y) return; if (modo === 'peli' && (lleva += Math.hypot(x, y)) < 9) { P.set(e.pointerId, [e.clientX, e.clientY]); return } P.set(e.pointerId, [e.clientX, e.clientY]); tocando = true;
    if (P.size === 1) e.buttons & 6 || e.shiftKey ? arrastra(x, y) : gira(x, y); else { const [p, q] = [...P.values()], d = Math.hypot(p[0] - q[0], p[1] - q[1]); if (pd) zoom(pd / d); pd = d; if (Math.hypot(x, y) > .5) arrastra(x / 2, y / 2) } });
  for (const n of ['pointerup', 'pointercancel']) cv.addEventListener(n, suel);
  cv.addEventListener('contextmenu', e => e.preventDefault());
  cv.addEventListener('wheel', e => { e.preventDefault(); zoom(Math.exp(e.deltaY * .0012)) }, { passive: false });
  cv.addEventListener('keydown', e => { if (e.ctrlKey || e.metaKey || e.altKey || modo === 'entrada') return; if (/^Key[WASDQE]$/.test(e.code)) { teclas.add(e.code); toma(); e.preventDefault(); return } const k = { ArrowLeft: () => gira(-30, 0), ArrowRight: () => gira(30, 0), ArrowUp: () => gira(0, 30), ArrowDown: () => gira(0, -30), '+': () => zoom(.88), '-': () => zoom(1.14), ' ': () => pausa(anda) }[e.key]; if (k) { k(); e.preventDefault() } });
  addEventListener('keyup', e => teclas.delete(e.code)); addEventListener('blur', () => teclas.clear());
  for (const n of ['pointermove', 'pointerdown', 'keydown', 'focusin']) addEventListener(n, despierta);
  $('#con').onclick = () => { if ($('#son').getAttribute('aria-pressed') !== 'true') $('#son').click(); peli() }; $('#sin').onclick = peli; $('#cam').onclick = peli; $('#libre').onclick = () => { suelta(); $('#vistas button').focus({ preventScroll: true }) };
  for (const b of document.querySelectorAll('#vistas button')) b.onclick = () => vista(b.dataset.v);
  $('#play').onclick = () => pausa(anda); $('#t').oninput = e => { pausa(true); s = antesS = base() + e.target.value * (largo() - base()) * .9999; if (guiada) Object.assign(cam, guion(s)); sucio = true }; $('#g').oninput = e => { pincel = +e.target.value; sucio = true };
  $('#den').onclick = () => { if (dentro === null) abre = corteEn(s); dentro = dentro === null ? abre < .5 : !dentro; $('#den').setAttribute('aria-pressed', dentro); sucio = true };
  cv.addEventListener('webglcontextlost', e => { e.preventDefault(); listo = false; pausa(true); aviso('El navegador ha soltado el cuadro. Un momento…') }); cv.addEventListener('webglcontextrestored', () => location.reload());
}
try {
  const trae = (n, f) => fetch('datos/' + n).then(r => { if (!r.ok) throw 0; return r[f]() }), [i, b, j, h] = await Promise.all([trae('cuadro.json', 'json'), trae('cuadro.bin', 'arrayBuffer'), trae('jugadores.json', 'json'), trae('jugadores.bin', 'arrayBuffer')]);
  pin = new Pintor(cv, i, b); pista = new Escena(new Cuerpos(j, h)); tamaño(); addEventListener('resize', tamaño); manos(); s = .6; Object.assign(cam, guion(s)); listo = true; cuadro(); pon('entrada'); aviso('');
  /* para las pruebas: pimpam.ve({t, az, al, d, c, pincel, dentro, vista}). Sin cámara, la guiada */
  window.pimpam = { son, S0, SP, S1, SE, get PRE() { return PRE }, ve(o) { pausa(true); s = 's' in o ? o.s : segundo(o.t); guiada = true; pon('peli'); Object.assign(cam, { ...guia(s), o: 0 }); if (o.vista) { Object.assign(cam, VISTAS[o.vista]()); guiada = false; pon('libre') } for (const k of EJES) if (k in o) { cam[k] = o[k]; guiada = false } Object.assign(meta, cam); if ('pincel' in o) pincel = o.pincel; dentro = 'dentro' in o ? !!o.dentro : null; abre = dentro ? 1 : 0; cuadro(); return pin.g.getError() }, DURA, LENTA, REP, segundo, instante, get cam() { return cam }, get modo() { return modo }, get s() { return s }, get calidad() { return calidad } };
  requestAnimationFrame(bucle);
} catch (e) { console.error(e); aviso(e instanceof Error && /WebGL2/.test(e.message) ? 'Este navegador no tiene WebGL2, y sin él no se puede pintar.' : 'No se ha podido cargar el cuadro. Prueba a recargar la página.') }
