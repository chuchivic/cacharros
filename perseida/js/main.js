// Parámetros de la URL: ?fps medidor · ?modo=tope|calma entra directamente en pantalla · ?u=40 empieza en ese segundo del viaje (para
// probar) · ?escala=0.8 resolución en las gafas
import * as THREE from 'three';
import { U, ruido } from './mundo.js';
import { Viaje, MODO, T, suave, acota } from './viaje.js';
import { planeta, Cielo } from './tierra.js';
import { Mota, DIR, CENTRO } from './mota.js';
import { Cometa } from './cometa.js';
import { Enjambre } from './enjambre.js';
import { Era } from './era.js';
import { Jugador, Escritorio } from './jugador.js';
import { Manos, señala } from './manos.js';
import { Sonido } from './sonido.js';
import { Medidor } from './fps.js';
import { Siguiente, viene, botonSeguir, aMandos, vibraMandos, letrero } from '../../virtual/siguiente.js';

const Q = new URLSearchParams(location.search), $ = (s) => document.querySelector(s), num = (k, d) => (Q.has(k) && Number.isFinite(parseFloat(Q.get(k))) ? parseFloat(Q.get(k)) : d), aviso = (x) => { $('#aviso').textContent = x; };
const es = (n) => Math.round(n).toLocaleString('es-ES'), dd = (x) => String(x).padStart(2, '0');
/** El color del fuego, igual que fuego() en los sombreadores. */
function fuego(k, c) { const s = (a, b, x) => { const t = acota((x - a) / (b - a)); return t * t * (3 - 2 * t); }, a = s(0.1, 0.6, k), b = s(0.65, 1, k); return c.setRGB((0.9 + 0.7 * a) * (1 - b) + 1.5 * b, (0.16 + 0.59 * a) * (1 - b) + 1.7 * b, (0.03 + 0.19 * a) * (1 - b) + 1.25 * b); }

async function arranca() {
  const lienzo = $('#vista'), renderer = new THREE.WebGLRenderer({ canvas: lienzo, antialias: true, powerPreference: 'high-performance' }); renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5)); renderer.xr.enabled = true; renderer.xr.setReferenceSpaceType('local-floor'); renderer.xr.setFoveation(1); renderer.xr.setFramebufferScaleFactor(num('escala', 1)); renderer.info.autoReset = false;
  lienzo.addEventListener('webglcontextlost', (e) => { e.preventDefault(); aviso('Se ha perdido la tarjeta gráfica. Recarga la página.'); });
  await Promise.all([700, 500].map((p) => document.fonts.load(`${p} 40px "Barlow Condensed"`))).catch(() => {}); U.tRuido.value = ruido();
  const escena = new THREE.Scene(), camara = new THREE.PerspectiveCamera(78, 1, 0.05, 20000), jugador = new Jugador(renderer, camara), manos = new Manos(renderer, jugador.rig), escritorio = new Escritorio(lienzo, jugador);
  const cielo = new Cielo(planeta()), mota = new Mota(), cometa = new Cometa(), enjambre = new Enjambre(), era = new Era(), viaje = new Viaje(), medidor = Q.has('fps') ? new Medidor(renderer, manos) : null;
  const espacio = new THREE.Group(); espacio.name = 'espacio'; espacio.add(cometa.grupo, enjambre.grupo); jugador.montura.add(mota.grupo);
  escena.add(cielo.malla, cielo.estrellas, espacio, era.grupo, jugador.montura, jugador.velo.negro);

  // los rótulos del viaje: delante, un poco arriba, y siguen la mirada con calma
  const ROTULOS = [[1, 7, ['Julio de 1479', 'El cometa Swift-Tuttle te suelta']], [16, 22, ['12 de agosto de 2026', 'La Tierra se cruza en tu camino']], [35.5, 40.5, ['A 59 km/s, a cámara lenta', 'El aire no tiene tiempo de apartarse']]].map(([a, b, [x, y]]) => { const m = letrero(0.52, [[x, 92, 700], [y, 70, 500]]); m.visible = false; m.renderOrder = 10; Object.assign(m.material, { depthTest: false }); jugador.montura.add(m); return { a, b, m }; });
  const rv = new THREE.Vector3(), rf = new THREE.Vector3(); let rotuloA = 0;
  function rotulos(dt) {
    let ve = null; for (const R of ROTULOS) { const k = suave(R.a, R.a + 0.5, viaje.u) * (1 - suave(R.b - 0.6, R.b, viaje.u)); R.m.visible = k > 0.01; if (R.m.visible) { R.m.scale.setScalar(k); ve = R.m; } }
    if (!ve) { rotuloA = 0; return; } rf.set(jugador.frente.x, 0, jugador.frente.z); if (rf.lengthSq() < 1e-4) rf.set(0, 0, -1); rf.normalize(); rv.copy(jugador.cabeza).addScaledVector(rf, 1.05); rv.y += 0.12;
    if (rotuloA === 0) ve.position.copy(rv); else ve.position.lerp(rv, 1 - Math.exp(-dt * 2)); rotuloA = 1; for (const R of ROTULOS) { R.m.position.copy(ve.position); R.m.lookAt(jugador.cabeza); }
  }

  let t = 0, ant = 0, sonido = null, jugando = false, enEra = false; const suena = (fn) => { if (sonido?.ctx.state === 'running') fn(sonido); }, fc = new THREE.Color(), dir = new THREE.Vector3();
  const TACTO = { suelta: [0.2, 40], tierra: [0.15, 40], arde: [0.3, 80], apaga: [0.9, 260], fin: [0.3, 50] };
  viaje.al = (que) => { suena((s) => s.pasa(que)); if (TACTO[que]) manos.vibran(...TACTO[que]); if (que === 'era') { era.entra(); enEra = true; } };

  /** Pone todo como dice el viaje. dt: lo que avanza su reloj. */
  function aplica(dt) {
    const v = viaje, u = v.u; U.uT.value = t; U.uCalor.value = v.calor; U.uBlanco.value = v.blanco; U.uMasa.value = v.masa;
    if (u < T.era && enEra) { era.sale(); enEra = false; } espacio.visible = mota.grupo.visible = !enEra;
    if (!enEra) {
      cielo.pon(v.p, v.ve); cometa.actualiza(v.cometa, t); enjambre.actualiza((1 - suave(T.entra, T.arde + 2, u)) * suave(0, 2, u), acota((u - T.arde + 1.5) / (T.apaga - T.arde + 1.5)), suave(T.anos, T.tierra, u) * 4); mota.actualiza(dt, v, v.modo === 'calma');
      // la luz: sol hasta que se pone (por debajo de 130 km ya está tras la Tierra), lo que devuelve la Tierra de día y el fuego
      const h = v.alto, sol = v.ve ? suave(115, 160, h) : 1; U.uSolC.value.setRGB(1.6, 1.52, 1.4).multiplyScalar(sol); U.uAmb.value.setRGB(0.012, 0.014, 0.022).add(fc.setRGB(0.05, 0.08, 0.14).multiplyScalar(v.ve * suave(60000, 1500, h) * sol));
      fuego(0.35 + 0.65 * v.blanco, U.uFuego.value).multiplyScalar(v.calor * (2.2 + 1.5 * v.blanco) * (0.25 + 0.75 * Math.sqrt(v.masa))); U.uFuegoP.value.copy(CENTRO).addScaledVector(DIR, 0.25 + 0.6 * Math.sqrt(v.masa)); U.uFuegoP.value.y -= 0.1;
    } else era.actualiza(dt, jugador.cabeza);
    // del fuego al blanco, y a negro; luego, la era
    if (u > T.apaga - 0.5 && u < T.era + 2.6) { const w = 1 - suave(T.apaga + 0.1, T.apaga + 1.2, u); jugador.velo.color.setRGB(w, w * 0.94, w * 0.8); jugador.velo.a = jugador.velo.meta = v.velo * (u < T.apaga + 0.3 ? 0.7 : 1); }
    else jugador.velo.color.setRGB(0, 0, 0.004);
    // el reloj
    const fin = v.acabado, R = manos.reloj;
    if (u < T.tierra) R.pon('Swift-Tuttle', String(v.año), 'año'); else if (u < T.entra) R.pon(`a ${es(v.alto)} km`, '59', 'km/s'); else if (u < T.era) R.pon(`${es(v.alto)} km de altura`, '59', 'km/s');
    else { const s = 4 * 3600 + 12 * 60 + Math.floor(era.t); R.pon(`${dd(Math.floor(s / 3600))}:${dd(Math.floor(s / 60) % 60)}`, fin ? 'OTRA' : String(v.deseos), fin ? (jugador.enVR ? 'pulsa el gatillo' : 'pulsa Espacio') : v.deseos === 1 ? 'deseo' : 'deseos'); }
  }
  function mundo(dt) {
    t += dt; if (jugando) viaje.actualiza(dt); aplica(dt * viaje.lento); rotulos(dt);
    // señalar estrellas en la era: con cualquiera de los mandos, mientras duran
    if (jugando && enEra && jugador.enVR && !(sig.abierto && !sig.fin)) for (const L of manos.lados) { if (!L.viva) continue; const P = era.perseidas.señalada(señala(L, dir)); if (P) cogida(P, L); }
  }
  function cogida(P, L = null) { P.cogida = true; viaje.desea(); suena((s) => s.pasa('deseo')); if (L) manos.vibra(L, 0.8, 90); else manos.vibran(0.6, 60); }

  const sig = new Siguiente({ yo: 'perseida', padre: jugador.montura, renderer, lleva: () => viaje.modo, vibra: vibraMandos(manos), sonido: () => [sonido?.sale.gain, 0.8], alIr: () => { jugador.velo.hacia(1, 0.5); sonido?.sale.gain.setTargetAtTime(0, sonido.ctx.currentTime, 0.12); return new Promise((r) => setTimeout(r, 550)); } });
  const vista = { portada: true }; function pinta() {
    const enP = vista.portada && !renderer.xr.isPresenting; manos.mallas.left.visible = !enP;
    if (enP) { // de portada: la piedra ardiendo, vista de lado, con la Tierra debajo
      viaje.u = 46.5; viaje.mide(); aplica(0); jugador.velo.a = 0; for (const R of ROTULOS) R.m.visible = false; const a = Math.sin(t * 0.1) * 0.25;
      jugador.rig.position.set(0, 0, 0); jugador.rig.rotation.set(0, 0, 0); camara.position.set(3.2 + a, 1.5, -2.4 + a); camara.lookAt(-0.6, -0.4, 1.2); jugador.montura.updateMatrixWorld(true);
    }
    renderer.info.reset(); renderer.render(escena, camara);
  }
  const encaja = () => { if (renderer.xr.isPresenting) return; renderer.setSize(innerWidth, innerHeight, false); camara.aspect = innerWidth / innerHeight; camara.fov = camara.aspect < 1 ? 88 : 78; camara.updateProjectionMatrix(); }; addEventListener('resize', encaja); encaja(); jugador.velo.hacia(0, 1);
  let gat = false; renderer.setAnimationLoop((ahora) => {
    const ms = ant ? ahora - ant : 14; ant = ahora; const c0 = performance.now(), real = Math.min(0.05, ms / 1000); let dt = real; manos.actualiza();
    const viñeta = Math.max((viaje.fase === 'entra' ? MODO[viaje.modo].viñeta * viaje.calor : 0), sig.tira); jugador.actualiza(real, manos, viñeta);
    if (renderer.xr.isPresenting && jugando && jugador.pendiente <= 0) { if (viaje.acabado) sig.saca({ cabeza: jugador.cabeza, frente: jugador.frente, fin: true }); sig.actualiza(real, aMandos(manos), jugador.cabeza, jugador.frente); }
    dt = sig.frena(real, renderer.xr.isPresenting);
    const g = manos.boton(0); if (g && !gat && renderer.xr.isPresenting && viaje.acabado && !sig.suyo(manos)) repite(); gat = g; if (jugador.pendiente > 0) { pinta(); return; }
    if (!vista.portada || renderer.xr.isPresenting) mundo(dt); else t += dt; suena((s) => s.actualiza(dt, viaje)); pinta(); medidor?.cuadro(ms, performance.now() - c0);
  });

  // ---- entrar, repetir y salir ----
  function reinicia() { sig.guarda(true); viaje.reinicia(); if (enEra) { era.sale(); enEra = false; } if (Q.has('u')) { const u = num('u', 0), al = viaje.al; viaje.al = (q) => { if (q === 'era') al(q); }; viaje.u = u; viaje.mide(); viaje.al = al; } aplica(0); }
  function repite() { jugador.velo.a = 1; jugador.velo.hacia(0, 1.4); reinicia(); }
  function oido() { sonido ??= new Sonido(new AudioContext({ latencyHint: 'interactive' })); sonido.ctx.resume(); }
  function empieza(modo) { viaje.modo = MODO[modo] ? modo : 'tope'; reinicia(); jugando = true; vista.portada = false; }
  function manoEnPantalla(si) { const m = manos.mallas.left; if (si) { m.position.set(-0.30, 0.76, -0.48); m.rotation.set(0, Math.PI / 2, 0); m.rotateX(-1.25 + Math.PI); jugador.montura.add(m); } else jugador.montura.remove(m); } // sin gafas, el antebrazo enseña el reloj
  function enPantalla(modo) { oido(); jugador.coloca(); empieza(modo); escritorio.activo = true; manoEnPantalla(true); jugador.velo.a = 1; jugador.velo.hacia(0, 1.2); $('#portada').hidden = true; document.body.classList.add('dentro'); lienzo.focus(); }
  function aPortada() { sig.guarda(true); sonido?.ctx.suspend(); jugando = false; escritorio.activo = false; manoEnPantalla(false); vista.portada = true; reinicia(); $('#portada').hidden = false; document.body.classList.remove('dentro'); jugador.coloca(); encaja(); }
  let entrando = false; async function enGafas(modo) {
    if (entrando) return; entrando = true; aviso(''); oido();
    try { const s = await navigator.xr.requestSession('immersive-vr', { requiredFeatures: ['local-floor'], optionalFeatures: ['layers'] }); s.addEventListener('end', aPortada); s.addEventListener('visibilitychange', () => (s.visibilityState === 'hidden' ? sonido.ctx.suspend() : sonido.ctx.resume())); await renderer.xr.setSession(s); empieza(modo); if ([...(s.supportedFrameRates ?? [])].includes(72)) s.updateTargetFrameRate(72).catch(() => {}); $('#portada').hidden = true; s.addEventListener('select', () => sonido.ctx.resume()); return true; }
    catch (e) { console.warn(e); sonido?.ctx.suspend(); aviso(`No se ha podido entrar en las gafas: ${e.message}`); return false; } finally { entrando = false; }
  }
  // sin gafas: un toque en una estrella fugaz la señala; al final, otra vez
  const v3 = new THREE.Vector3(); escritorio.toque = (x, y) => { if (viaje.acabado) return repite(); if (!enEra) return; const P = era.perseidas.señalada(v3.set(x, y, 0.5).unproject(camara).sub(camara.getWorldPosition(dir)).normalize()); if (P) cogida(P); };
  document.addEventListener('visibilitychange', () => { if (jugando && !renderer.xr.isPresenting) document.hidden ? sonido?.ctx.suspend() : sonido?.ctx.resume(); });
  addEventListener('keydown', (e) => { if (!escritorio.activo || e.repeat || e.ctrlKey || e.metaKey) return; if (e.code === 'Escape') aPortada(); else if (e.code === 'Space' || e.code === 'Enter') { e.preventDefault(); if (viaje.acabado) repite(); else if (enEra) { const P = era.perseidas.señalada(camara.getWorldDirection(v3)); if (P) cogida(P); } } else if (e.code === 'KeyR') repite(); else if (e.code === 'KeyM' && sonido) sonido.con = !sonido.con; });
  const hayVR = !!navigator.xr && await navigator.xr.isSessionSupported('immersive-vr').catch(() => false); document.body.dataset.vr = hayVR ? 'si' : isSecureContext ? 'no' : 'inseguro'; reinicia(); await renderer.compileAsync(escena, camara);
  { // todo pasa una vez por la tarjeta antes de empezar: lo que saliera por primera vez a medio viaje daría un tirón
    const L = []; escena.add(manos.mallas.left, manos.mallas.right); era.grupo.visible = true; escena.traverse((o) => { L.push([o, o.visible, o.frustumCulled]); o.visible = true; o.frustumCulled = false; }); renderer.render(escena, camara); for (const [o, v, c] of L) { o.visible = v; o.frustumCulled = c; } escena.remove(manos.mallas.left, manos.mallas.right); era.grupo.visible = false;
  }
  for (const b of document.querySelectorAll('[data-modo]')) { b.disabled = false; b.addEventListener('click', () => (hayVR ? enGafas : enPantalla)(b.dataset.modo)); } $('#sin-gafas').hidden = !hayVR; $('#sin-gafas').addEventListener('click', () => enPantalla('tope')); document.body.classList.add('listo'); if (Q.has('modo')) enPantalla(Q.get('modo'));
  if (hayVR) { const v = await viene('perseida'); if (v && !await enGafas(v.ritmo ?? 'calma')) { aviso(''); botonSeguir(() => enGafas(v.ritmo ?? 'calma')); } }
  window.__perseida = { THREE, renderer, escena, camara, jugador, manos, sig, viaje, mota, era, cielo, U, vista, reinicia, empieza, aplica, mundo, pinta, get sonido() { return sonido; }, listo: true };
}
arranca().catch((e) => { console.error(e); aviso(/webgl/i.test(e.message) ? 'Este navegador no puede usar WebGL2, y sin él no hay cielo.' : `Algo ha fallado al preparar el cielo: ${e.message}`); });
