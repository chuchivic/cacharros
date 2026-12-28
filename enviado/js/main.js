// Parámetros de la URL: ?fps medidor · ?modo=tope|calma empieza en pantalla · ?t=40 empieza en ese segundo del viaje (para probar)
// · ?vuelta=1 el viaje de la respuesta · ?musica=0 sin música · ?escala=0.8 resolución en las gafas
import * as THREE from 'three';
import { U, ruido, boveda, ambienta, NEON } from './mundo.js';
import { Lamina } from './pintura.js';
import { Mensajes } from './mensajes.js';
import { Bocadillo } from './bocadillo.js';
import { Pantalla } from './pantalla.js';
import { Circuito } from './circuito.js';
import { Aire } from './aire.js';
import { Fibra, Mar } from './fibra.js';
import { Datos } from './datos.js';
import { Salon } from './salon.js';
import { Manos } from './manos.js';
import { Viaje, MODO, FINAL } from './viaje.js';
import { Jugador, Escritorio, inclina } from './jugador.js';
import { FIN, LARGO, MENSAJES, sitio, suave } from './ruta.js';
import { Sonido } from './sonido.js';
import { Medidor } from './fps.js';
import { Siguiente, viene, botonSeguir, aMandos, vibraMandos } from '../../virtual/siguiente.js';

const Q = new URLSearchParams(location.search), $ = (s) => document.querySelector(s), num = (k, d) => (Q.has(k) && Number.isFinite(parseFloat(Q.get(k))) ? parseFloat(Q.get(k)) : d), aviso = (x) => { $('#aviso').textContent = x; };
const GATOS = MENSAJES.filter((m) => m[4].startsWith('gato')), miles = (n) => String(n).replace(/\B(?=(\d{3})+$)/g, '.');

async function arranca() {
  const lienzo = $('#vista'), renderer = new THREE.WebGLRenderer({ canvas: lienzo, antialias: true, powerPreference: 'high-performance' }); renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5)); renderer.xr.enabled = true; renderer.xr.setReferenceSpaceType('local-floor'); renderer.xr.setFoveation(1); renderer.xr.setFramebufferScaleFactor(num('escala', 1)); renderer.info.autoReset = false; renderer.setClearColor(0x05020f);
  lienzo.addEventListener('webglcontextlost', (e) => { e.preventDefault(); aviso('Se ha perdido la tarjeta gráfica. Recarga la página.'); });
  await Promise.all(['700 40px "Barlow Condensed"', '500 40px "Barlow Condensed"', '40px "Varela Round"', '40px "Tilt Neon"'].map((f) => document.fonts.load(f))).catch(() => {}); U.tRuido.value = ruido();
  const escena = new THREE.Scene(), camara = new THREE.PerspectiveCamera(78, 1, 0.07, 9000), jugador = new Jugador(renderer, camara), manos = new Manos(renderer, jugador.rig), escritorio = new Escritorio(lienzo, jugador), viaje = new Viaje(), medidor = Q.has('fps') ? new Medidor(renderer, manos) : null;
  const lamina = new Lamina(), mensajes = new Mensajes(lamina), mio = new Bocadillo(), pantalla = new Pantalla(lamina), lugares = [new Circuito(lamina), new Aire(lamina), new Fibra(), new Mar(lamina), new Datos(lamina)], salon = new Salon();
  const grupos = [mensajes.grupo, pantalla.grupo, lugares[0].grupo, lugares[1].grupo, lugares[1].casa, lugares[1].arriba, lugares[2].grupo, lugares[2].entra, lugares[3].grupo, lugares[4].grupo, salon.grupo, salon.fondo]; escena.add(boveda(), ...grupos, jugador.montura, jugador.velo.negro); jugador.montura.add(mio.grupo); lamina.textura.needsUpdate = true;

  let t = 0, ant = 0, sonido = null, jugando = false, pide = 0, iG = 0; const suena = (fn) => { if (sonido?.ctx.state === 'running') fn(sonido); };
  viaje.al = (que, d) => ({
    baja: () => suena((s) => s.bajan()), pulsa: () => { pantalla.pulsa.value = t; suena((s) => s.pulsa()); manos.vibran(1, 260); }, zona: () => { suena((s) => s.zona(d)); manos.vibran(0.5, 120); }, puerta: () => { suena((s) => s.puerta(viaje.v)); manos.vibran(0.3, 40); },
    aviso: () => { suena((s) => s.aviso()); manos.vibran(0.4, 60); }, rama: () => { suena((s) => s.rama(d.lado)); manos.vibran(0.6, 100); }, hablar: () => suena((s) => s.hablar()), copia: () => { suena((s) => s.copia(d)); manos.vibran(0.2, 30); },
    llega: () => { suena((s) => s.llega()); manos.vibran(0.6, 160); }, lee: () => suena((s) => s.lee()), tarda: () => suena((s) => s.tarda()), tecla: () => suena((s) => s.tecla(d)), contesta: () => { suena((s) => s.ding()); manos.vibran(0.8, 220); },
  })[que]?.();

  function reloj() {
    const p = viaje.parado, F = FINAL, ms = viaje.ms.toFixed(1).replace('.', ',') + ' ms'; if (viaje.listo) return manos.reloj.pon(ms, 'VOLVER', 'pulsa el gatillo'); if (viaje.fase === 'espera') return manos.reloj.pon('0,0 ms', '0', 'km/s · sin enviar');
    if (viaje.fase === 'llegada') { const m = p < F.lee ? 0 : Math.round(9 * suave(F.lee, F.contesta, p)); return manos.reloj.pon('entregado: ' + ms, p < F.contesta ? `${m} min` : '9 min', p < F.tarda ? 'leyendo' : p < F.escribe ? 'leído' : p < F.contesta ? 'escribiendo...' : 'en contestar'); }
    const c = viaje.cruce; return manos.reloj.pon(ms, miles(viaje.kms), c ? (viaje.quiere < 0 ? '‹ ' + c.lados[0] : viaje.quiere > 0 ? c.lados[1] + ' ›' : 'inclínate: ‹ o ›') : 'km/s · ' + viaje.lugar);
  }
  function pon(dt) { // coloca el mundo alrededor del asiento, que no se mueve de su sitio
    ambienta(viaje); mensajes.actualiza(dt, viaje, t); pantalla.actualiza(viaje, t, mensajes); for (const l of lugares) l.actualiza(viaje, t, dt); salon.actualiza(dt, viaje, t, mensajes); mensajes.cierra(); jugador.situa({ px: 0, py: 0, pz: 0 }); reloj();
  }
  function mundo(dt) {
    t += dt; U.uT.value = t; if (jugando) viaje.actualiza(dt, pide); while (iG < GATOS.length && GATOS[iG][0] < viaje.tau + 0.8) { const g = GATOS[iG++]; if (viaje.tau - g[0] < 1) suena((s) => s.gato(Math.sign(g[1]) * 0.7)); } pon(dt);
  }
  const sig = new Siguiente({ yo: 'enviado', padre: jugador.montura, renderer, lleva: () => viaje.modo, vibra: vibraMandos(manos), sonido: () => [sonido?.sale.gain, 0.85], alIr: () => { jugador.velo.hacia(1, 0.5); sonido?.sale.gain.setTargetAtTime(0, sonido.ctx.currentTime, 0.12); return new Promise((r) => setTimeout(r, 550)); } });
  const vista = { portada: true }; function pinta() {
    if (vista.portada && !renderer.xr.isPresenting) { // tu bocadillo, visto desde fuera, en mitad de la fibra
      viaje.fase = 'anda'; viaje.tau = 29.6 + (t * 0.22) % 3.0; viaje.s = sitio(viaje.tau); viaje.v = 60; viaje.x = 0; viaje.y = 0; viaje.actualiza(0, 0); pon(1 / 60); U.uVel.value = 50; const k = Math.min(1, camara.aspect / 1.5); jugador.rig.position.set(0, 0, 0); camara.position.set(-3.0 - 0.3 * Math.sin(t * 0.3), 2.5, 4.3 + (1 - k) * 3); camara.lookAt(-1.9 * k, 1.2 - (1 - k) * 2.2, -3); jugador.montura.updateMatrixWorld(true);
    } renderer.info.reset(); renderer.render(escena, camara);
  }
  const encaja = () => { if (renderer.xr.isPresenting) return; renderer.setSize(innerWidth, innerHeight, false); camara.aspect = innerWidth / innerHeight; camara.fov = camara.aspect < 1 ? 88 : 78; camara.updateProjectionMatrix(); }; addEventListener('resize', encaja); encaja(); jugador.velo.hacia(0, 1);
  let gat = false; const bucle = (ahora) => {
    const ms = ant ? ahora - ant : 14; ant = ahora; const c0 = performance.now(), real = Math.min(0.05, ms / 1000);
    let dt = real; manos.actualiza(); jugador.actualiza(real, manos, viaje.fase === 'anda' ? Math.max(MODO[viaje.modo].vineta, sig.tira) * suave(4, 24, viaje.v) : 0); pide = renderer.xr.isPresenting ? inclina(jugador, manos) : escritorio.lado(real);
    if (renderer.xr.isPresenting && jugando && jugador.pendiente <= 0) { if (viaje.listo) sig.saca({ cabeza: jugador.cabeza, frente: jugador.frente, fin: true }); sig.actualiza(real, aMandos(manos), jugador.cabeza, jugador.frente); }
    dt = sig.frena(real, renderer.xr.isPresenting); const elige = sig.abierto && !sig.fin; if (elige) pide = 0; // echarse a coger un objeto no elige camino
    const g = manos.boton(0); if (g && !gat && renderer.xr.isPresenting && !elige && !sig.suyo(manos)) accion(); gat = g; if (jugador.pendiente > 0) { pinta(); return; } if (vista.portada) { t += dt; U.uT.value = t; } else mundo(dt); suena((s) => s.actualiza(dt, viaje, jugador.frente.x, mensajes.audioCerca)); pinta(); medidor?.cuadro(ms, performance.now() - c0);
  };

  // ---- entrar, repetir y salir ----
  function reinicia(vuelta = viaje.vuelta) { sig.guarda(true); viaje.reinicia(vuelta); iG = 0; mio.di(viaje.mensaje); pantalla.escribe(vuelta); pantalla.pulsa.value = -99; U.uMio.value.set(...new THREE.Color(vuelta ? NEON.rosa : NEON.cian).toArray()); if (Q.has('t')) salta(num('t', 0)); pon(0); }
  /** Al segundo q del viaje, ya en marcha (para probar). */
  function salta(q, lado = 0) { const al = viaje.al; viaje.al = () => {}; if (viaje.fase === 'espera') { viaje.t = 99; viaje.actualiza(0, 0); } while (viaje.tau < Math.min(q, FIN - 0.05)) viaje.actualiza(1 / 60, lado); viaje.al = al; while (iG < GATOS.length && GATOS[iG][0] < viaje.tau) iG++; }
  function accion() { if (viaje.fase === 'espera' && viaje.t > 1) viaje.adelanta(); else if (viaje.fase === 'llegada' && viaje.parado > FINAL.contesta + 1) { jugador.velo.a = 1; jugador.velo.hacia(0, 1.0); reinicia(1 - viaje.vuelta); viaje.t = 1.5; } }
  function oido() { sonido ??= new Sonido(new AudioContext({ latencyHint: 'interactive' }), { musica: Q.get('musica') !== '0' }); sonido.ctx.resume(); }
  function empieza(modo) { viaje.modo = MODO[modo] ? modo : 'tope'; reinicia(num('vuelta', 0) ? 1 : 0); jugando = true; vista.portada = false; }
  function enPantalla(modo) { oido(); jugador.coloca(); empieza(modo); escritorio.activo = true; jugador.velo.a = 1; jugador.velo.hacia(0, 1.2); $('#portada').hidden = true; document.body.classList.add('dentro'); lienzo.focus(); }
  function aPortada() { sonido?.ctx.suspend(); jugando = false; escritorio.activo = false; vista.portada = true; reinicia(0); $('#portada').hidden = false; document.body.classList.remove('dentro'); jugador.coloca(); encaja(); }
  let entrando = false; async function enGafas(modo) {
    if (entrando) return; entrando = true; aviso(''); oido();
    try { const s = await navigator.xr.requestSession('immersive-vr', { requiredFeatures: ['local-floor'], optionalFeatures: ['layers'] }); s.addEventListener('end', aPortada); s.addEventListener('visibilitychange', () => (s.visibilityState === 'hidden' ? sonido.ctx.suspend() : sonido.ctx.resume())); await renderer.xr.setSession(s); empieza(modo); if ([...(s.supportedFrameRates ?? [])].includes(72)) s.updateTargetFrameRate(72).catch(() => {}); $('#portada').hidden = true; s.addEventListener('select', () => sonido.ctx.resume()); return true; }
    catch (e) { console.warn(e); sonido?.ctx.suspend(); aviso(`No se ha podido entrar en las gafas: ${e.message}`); return false; } finally { entrando = false; }
  }
  document.addEventListener('visibilitychange', () => { if (jugando && !renderer.xr.isPresenting) document.hidden ? sonido?.ctx.suspend() : sonido?.ctx.resume(); });
  lienzo.addEventListener('click', () => { if (escritorio.activo && viaje.listo && !escritorio.arrastro) accion(); });
  addEventListener('keydown', (e) => { if (!escritorio.activo || e.repeat || e.ctrlKey || e.metaKey) return; if (e.code === 'Escape') aPortada(); else if (e.code === 'Space' || e.code === 'Enter') accion(); else if (e.code === 'KeyR') reinicia(0); else if (e.code === 'KeyM' && sonido) sonido.con = !sonido.con; });
  const hayVR = !!navigator.xr && await navigator.xr.isSessionSupported('immersive-vr').catch(() => false); document.body.dataset.vr = hayVR ? 'si' : isSecureContext ? 'no' : 'inseguro';
  { // todo pasa una vez por la tarjeta antes de empezar: lo que sale por primera vez en marcha daría un tirón
    const L = [], gl = renderer.getContext(), uno = new Uint8Array(4), pasa = () => { renderer.render(escena, camara); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, uno); }; escena.add(manos.mallas.left, manos.mallas.right); escena.traverse((o) => { L.push([o, o.visible, o.frustumCulled]); o.visible = true; o.frustumCulled = false; }); await renderer.compileAsync(escena, camara); pasa(); for (const [o, v, c] of L) { o.visible = v; o.frustumCulled = c; }
    renderer.setAnimationLoop(null); jugador.coloca(); reinicia(0); viaje.t = 5.5; pon(0); pasa(); for (const s of [1.1, 5, 11, 13.6, 16.3, 22, 26.8, 31, 36, 39.8, 42, 48, 53.4, 56, 60, 63.7, 66, 69, 71.5, 73.5, 75.5, 77.3]) { salta(s); pon(0); pasa(); } viaje.actualiza(1, 0); viaje.parado = 7; pon(0.1); pasa(); viaje.parado = 10; pon(0.1); pasa(); reinicia(0); escena.remove(manos.mallas.left, manos.mallas.right); renderer.setAnimationLoop(bucle); // y un fotograma de cada escena, tal como se verá
  }
  for (const b of document.querySelectorAll('[data-modo]')) { b.disabled = false; b.addEventListener('click', () => (hayVR ? enGafas : enPantalla)(b.dataset.modo)); } $('#sin-gafas').hidden = !hayVR; $('#sin-gafas').addEventListener('click', () => enPantalla('tope')); document.body.classList.add('listo'); if (Q.has('modo')) enPantalla(Q.get('modo'));
  if (hayVR) { const v = await viene('enviado'); if (v && !await enGafas(v.ritmo ?? 'calma')) { aviso(''); botonSeguir(() => enGafas(v.ritmo ?? 'calma')); } }
  window.__enviado = { THREE, renderer, escena, camara, jugador, manos, sig, viaje, mensajes, salon, lamina, U, vista, salta, reinicia, empieza, accion, mundo, pinta, LARGO, sitio, get sonido() { return sonido; }, get pide() { return pide; }, get t() { return t; }, set t(x) { t = x; }, listo: true };
}
arranca().catch((e) => { console.error(e); aviso(/webgl/i.test(e.message) ? 'Este navegador no puede usar WebGL2, y sin él el mensaje no sale.' : `Algo ha fallado al preparar el viaje: ${e.message}`); });
