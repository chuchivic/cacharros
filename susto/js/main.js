// Parámetros de la URL: ?fps medidor · ?modo=tope|calma|rusa empieza en pantalla · ?t=40 empieza en ese segundo del viaje (para probar)
// · ?musica=0 sin música · ?escala=0.8 resolución en las gafas
import * as THREE from 'three';
import { U, ruido, celdillas, Via, fondo } from './mundo.js';
import { tubo } from './tubo.js';
import { Sangre } from './sangre.js';
import { Corazon } from './corazon.js';
import { piel } from './cara.js';
import { asiento } from './asiento.js';
import { Manos } from './manos.js';
import { Viaje, MODO, bombeo } from './viaje.js';
import { Jugador, Escritorio, Cuerpo } from './jugador.js';
import { S, T, FIN, LARGO, trazado, suave } from './ruta.js';
import { Sonido } from './sonido.js';
import { Medidor } from './fps.js';
import { Siguiente, viene, botonSeguir, aMandos, vibraMandos } from '../../virtual/siguiente.js';

const Q = new URLSearchParams(location.search), $ = (s) => document.querySelector(s), num = (k, d) => (Q.has(k) && Number.isFinite(parseFloat(Q.get(k))) ? parseFloat(Q.get(k)) : d), aviso = (x) => { $('#aviso').textContent = x; };

async function arranca() {
  const lienzo = $('#vista'), renderer = new THREE.WebGLRenderer({ canvas: lienzo, antialias: true, powerPreference: 'high-performance' }); renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5)); renderer.xr.enabled = true; renderer.xr.setReferenceSpaceType('local-floor'); renderer.xr.setFoveation(1); renderer.xr.setFramebufferScaleFactor(num('escala', 1)); renderer.info.autoReset = false; renderer.setClearColor(0x2a0410);
  lienzo.addEventListener('webglcontextlost', (e) => { e.preventDefault(); aviso('Se ha perdido la tarjeta gráfica. Recarga la página.'); });
  await Promise.all([700, 500].map((p) => document.fonts.load(`${p} 40px "Barlow Condensed"`))).catch(() => {}); U.tRuido.value = ruido(); U.tCel.value = celdillas(); trazado(true);
  const escena = new THREE.Scene(), camara = new THREE.PerspectiveCamera(78, 1, 0.07, 400), jugador = new Jugador(renderer, camara), manos = new Manos(renderer, jugador.rig), escritorio = new Escritorio(lienzo, jugador), cuerpo = new Cuerpo();
  const via = new Via(), sangre = new Sangre(), corazon = new Corazon(), cara = piel(), silla = asiento(), viaje = new Viaje(), medidor = Q.has('fps') ? new Medidor(renderer, manos) : null; escena.add(tubo(), sangre.grupo, corazon.grupo, cara.malla, jugador.montura, jugador.velo.negro); jugador.montura.add(silla.grupo);

  const TONO = new THREE.Color(); let t = 0, ant = 0, sonido = null, jugando = false, incl = { x: 0, y: 0 }; const suena = (fn) => { if (sonido?.ctx.state === 'running') fn(sonido); };
  viaje.al = (que, d) => ({
    late: () => manos.vibran(0.18 + 0.30 * viaje.prisa + 0.30 * viaje.tr.en('cor', viaje.s), 55), mira: () => suena((s) => s.mira()), susto: () => { suena((s) => s.susto()); manos.vibran(1, 350); },
    valvula: () => { suena((s) => s.valvula(d)); manos.vibran(d === 3 ? 1 : 0.6, d === 3 ? 450 : 160); }, blanco: () => { sangre.b.choca(d.i, d.x, d.y, t); suena((s) => s.blanco()); manos.vibran(0.8, 110); }, plaqueta: () => { sangre.p.choca(d.i, d.x, d.y, t); suena((s) => s.plaqueta(d.i)); manos.vibran(0.35, 30); },
    aire: () => suena((s) => s.aire()), sonrie: () => { suena((s) => s.sonrie()); manos.vibran(0.4, 200); },
  })[que]?.();

  function pon() { // coloca el mundo alrededor del glóbulo, que no se mueve de su sitio
    via.coloca(viaje, t); renderer.setClearColor(fondo(viaje, TONO)); corazon.actualiza(viaje); cara.actualiza(viaje); silla.actualiza(viaje); U.uVel.value = viaje.v; U.uRubor.value = suave(LARGO - 26, LARGO, viaje.s) * (0.55 + 0.45 * suave(0, 4, viaje.parado)); jugador.montura.updateMatrixWorld(true);
    const listo = viaje.fase === 'fin' && viaje.parado > 5; manos.reloj.pon('18:07', listo ? 'OTRA' : String(Math.round(viaje.lat / 5) * 5), listo ? 'pulsa el gatillo' : viaje.lugar);
  }
  function mundo(dt) { t += dt; U.uT.value = t; if (jugando) viaje.actualiza(dt, incl.x, incl.y); sangre.actualiza(dt, viaje, bombeo(viaje.f)); pon(); }
  const sig = new Siguiente({ yo: 'susto', padre: jugador.montura, renderer, lleva: () => viaje.modo, vibra: vibraMandos(manos), sonido: () => [sonido?.sale.gain, 0.85], alIr: () => { jugador.velo.hacia(1, 0.5); sonido?.sale.gain.setTargetAtTime(0, sonido.ctx.currentTime, 0.12); return new Promise((r) => setTimeout(r, 550)); } });
  const vista = { portada: true }; function pinta() {
    if (vista.portada && !renderer.xr.isPresenting) { // el glóbulo, visto desde fuera, en el arco de la aorta
      const k = Math.min(1, camara.aspect / 1.5); viaje.s = S.arco - 34 + (t * 3.2) % 40; viaje.v = 5; viaje.f = t * 1.1; pon(); U.uVel.value = 6; jugador.rig.position.set(0, 0, 0); camara.position.set(-1.5 - 0.2 * Math.sin(t * 0.3), 1.95, 3.0 + (1 - k) * 1.2); camara.lookAt(-1.75 * k - 0.05, 0.10 - (1 - k) * 1.2, -0.6); jugador.montura.updateMatrixWorld(true);
    } renderer.info.reset(); renderer.render(escena, camara);
  }
  const encaja = () => { if (renderer.xr.isPresenting) return; renderer.setSize(innerWidth, innerHeight, false); camara.aspect = innerWidth / innerHeight; camara.fov = camara.aspect < 1 ? 88 : 78; camara.updateProjectionMatrix(); }; addEventListener('resize', encaja); encaja(); jugador.velo.hacia(0, 1);
  let gat = false; renderer.setAnimationLoop((ahora) => {
    const ms = ant ? ahora - ant : 14; ant = ahora; const c0 = performance.now(), real = Math.min(0.05, ms / 1000), M = MODO[viaje.modo];
    let dt = real; manos.actualiza(); jugador.actualiza(real, manos, jugando ? Math.max(Math.max(M.vineta, sig.tira) * suave(1.5, 5, viaje.v), M.gira ? suave(0.12, 0.62, Math.abs(viaje.vgiro)) : 0) : 0); incl = renderer.xr.isPresenting ? cuerpo.mide(real, jugador, manos) : escritorio.mide(real);
    if (renderer.xr.isPresenting && jugando && jugador.pendiente <= 0) { if (viaje.fase === 'fin' && viaje.parado > 3) sig.saca({ cabeza: jugador.cabeza, frente: jugador.frente, fin: true }); sig.actualiza(real, aMandos(manos), jugador.cabeza, jugador.frente); }
    dt = sig.frena(real, renderer.xr.isPresenting); const elige = sig.abierto && !sig.fin;
    const g = manos.boton(0); if (g && !gat && renderer.xr.isPresenting && !elige && !sig.suyo(manos)) accion(); gat = g; if (jugador.pendiente > 0) { pinta(); return; } mundo(dt); suena((s) => { if (jugando) s.actualiza(dt, viaje, jugador.frente.x, bombeo(viaje.f)); }); pinta(); medidor?.cuadro(ms, performance.now() - c0);
  });

  // ---- entrar, repetir y salir ----
  function reinicia() { sig.guarda(true); viaje.reinicia(); sangre.vacia(); if (Q.has('t')) salta(num('t', 0)); pon(); }
  /** Al segundo q del viaje, ya en marcha (para probar). */
  function salta(q) { const al = viaje.al; viaje.al = () => {}; while (viaje.tau < Math.min(q, FIN - 0.05) && viaje.fase === 'anda') viaje.actualiza(1 / 60); viaje.al = al; }
  function accion() { if (viaje.fase === 'fin' && viaje.parado > 3) { jugador.velo.a = 1; jugador.velo.hacia(0, 1.4); reinicia(); } }
  function oido() { sonido ??= new Sonido(new AudioContext({ latencyHint: 'interactive' }), { musica: Q.get('musica') !== '0' }); sonido.ctx.resume(); }
  function empieza(modo) { viaje.modo = MODO[modo] ? modo : 'tope'; reinicia(); jugando = true; vista.portada = false; }
  function enPantalla(modo) { oido(); jugador.coloca(); empieza(modo); escritorio.activo = true; jugador.velo.a = 1; jugador.velo.hacia(0, 1.2); $('#portada').hidden = true; document.body.classList.add('dentro'); lienzo.focus(); }
  function aPortada() { sig.guarda(true); sonido?.ctx.suspend(); jugando = false; escritorio.activo = false; vista.portada = true; viaje.modo = 'tope'; viaje.reinicia(); sangre.vacia(); $('#portada').hidden = false; document.body.classList.remove('dentro'); jugador.coloca(); encaja(); }
  let entrando = false; async function enGafas(modo) {
    if (entrando) return; entrando = true; aviso(''); oido();
    try { const s = await navigator.xr.requestSession('immersive-vr', { requiredFeatures: ['local-floor'], optionalFeatures: ['layers'] }); s.addEventListener('end', aPortada); s.addEventListener('visibilitychange', () => (s.visibilityState === 'hidden' ? sonido.ctx.suspend() : sonido.ctx.resume())); await renderer.xr.setSession(s); empieza(modo); if ([...(s.supportedFrameRates ?? [])].includes(72)) s.updateTargetFrameRate(72).catch(() => {}); $('#portada').hidden = true; s.addEventListener('select', () => sonido.ctx.resume()); return true; }
    catch (e) { console.warn(e); sonido?.ctx.suspend(); aviso(`No se ha podido entrar en las gafas: ${e.message}`); return false; } finally { entrando = false; }
  }
  document.addEventListener('visibilitychange', () => { if (jugando && !renderer.xr.isPresenting) document.hidden ? sonido?.ctx.suspend() : sonido?.ctx.resume(); });
  addEventListener('keydown', (e) => { if (!escritorio.activo || e.repeat || e.ctrlKey || e.metaKey) return; if (e.code === 'Escape') aPortada(); else if (e.code === 'Space' || e.code === 'Enter') accion(); else if (e.code === 'KeyR') reinicia(); else if (e.code === 'KeyM' && sonido) sonido.con = !sonido.con; });
  const hayVR = !!navigator.xr && await navigator.xr.isSessionSupported('immersive-vr').catch(() => false); document.body.dataset.vr = hayVR ? 'si' : isSecureContext ? 'no' : 'inseguro'; pon(); await renderer.compileAsync(escena, camara);
  { // todo pasa una vez por la tarjeta antes de empezar: lo que sale por primera vez en marcha daría un tirón
    const L = []; escena.add(manos.mallas.left, manos.mallas.right); escena.traverse((o) => { L.push([o, o.visible, o.frustumCulled]); o.visible = true; o.frustumCulled = false; }); renderer.render(escena, camara); for (const [o, v, c] of L) { o.visible = v; o.frustumCulled = c; } escena.remove(manos.mallas.left, manos.mallas.right);
  }
  for (const b of document.querySelectorAll('[data-modo]')) { b.disabled = false; b.addEventListener('click', () => (hayVR ? enGafas : enPantalla)(b.dataset.modo)); } $('#sin-gafas').hidden = !hayVR; $('#sin-gafas').addEventListener('click', () => enPantalla('tope')); document.body.classList.add('listo'); if (Q.has('modo')) enPantalla(Q.get('modo'));
  if (hayVR) { const v = await viene('susto'); if (v && !await enGafas(v.ritmo ?? 'calma')) { aviso(''); botonSeguir(() => enGafas(v.ritmo ?? 'calma')); } }
  window.__susto = { THREE, renderer, escena, camara, jugador, manos, sig, viaje, sangre, corazon, via, U, vista, salta, reinicia, empieza, mundo, pinta, S, T, LARGO, set incl(x) { incl = x; }, get incl() { return incl; }, get sonido() { return sonido; }, listo: true };
}
arranca().catch((e) => { console.error(e); aviso(/webgl/i.test(e.message) ? 'Este navegador no puede usar WebGL2, y sin él no hay viaje.' : `Algo ha fallado al preparar el viaje: ${e.message}`); });
