// Parámetros de la URL: ?fps medidor · ?modo=tope|calma empieza en pantalla · ?t=40 empieza en ese segundo del viaje (para probar)
// · ?musica=0 sin música · ?escala=0.8 resolución en las gafas
import * as THREE from 'three';
import { U, ruido, boveda } from './mundo.js';
import { tierra } from './tierra.js';
import { Mundo } from './lugares.js';
import { sillon } from './sillon.js';
import { Manos } from './manos.js';
import { Vuelo } from './particulas.js';
import { Viaje, MODO } from './viaje.js';
import { Jugador, Escritorio, Quietud } from './jugador.js';
import { Z, LARGO, HONDO, FIN, sitio, base, suave } from './ruta.js';
import { Sonido } from './sonido.js';
import { Medidor } from './fps.js';
import { Siguiente, viene, botonSeguir, aMandos, vibraMandos } from '../../virtual/siguiente.js';

const Q = new URLSearchParams(location.search), $ = (s) => document.querySelector(s), num = (k, d) => (Q.has(k) && Number.isFinite(parseFloat(Q.get(k))) ? parseFloat(Q.get(k)) : d), aviso = (x) => { $('#aviso').textContent = x; };
const enMar = (s) => +((s > Z.mar && s < Z.ny) || (s > Z.pacifico && s < Z.muralla) || (s > Z.estambul && s < Z.roma));

async function arranca() {
  const lienzo = $('#vista'), renderer = new THREE.WebGLRenderer({ canvas: lienzo, antialias: true, powerPreference: 'high-performance' }); renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5)); renderer.xr.enabled = true; renderer.xr.setReferenceSpaceType('local-floor'); renderer.xr.setFoveation(1); renderer.xr.setFramebufferScaleFactor(num('escala', 1)); renderer.info.autoReset = false;
  lienzo.addEventListener('webglcontextlost', (e) => { e.preventDefault(); aviso('Se ha perdido la tarjeta gráfica. Recarga la página.'); });
  await Promise.all([700, 500].map((p) => document.fonts.load(`${p} 40px "Barlow Condensed"`))).catch(() => {}); U.tRuido.value = ruido();
  const escena = new THREE.Scene(), camara = new THREE.PerspectiveCamera(78, 1, 0.07, 9000), jugador = new Jugador(renderer, camara), manos = new Manos(renderer, jugador.rig), escritorio = new Escritorio(lienzo, jugador), quietud = new Quietud();
  const mundo_ = new Mundo(), S = sillon(), vuelo = new Vuelo(), viaje = new Viaje(), medidor = Q.has('fps') ? new Medidor(renderer, manos) : null, { A, E } = mundo_.casa; const suelo = tierra(); escena.add(boveda(), suelo, mundo_.grupo, vuelo.grupo, jugador.montura, jugador.velo.negro); jugador.montura.add(S.grupo);

  let t = 0, ant = 0, sonido = null, jugando = false, tEst = 0, nPared = 0, mueve = 0; const suena = (fn) => { if (sonido?.ctx.state === 'running') fn(sonido); };
  viaje.al = (que, d) => ({
    segundo: () => { A.salon.hora(d); E.salon.hora(d); suena((s) => s.segundo(d, viaje.sordo)); if (viaje.fase === 'salon' && d === 3) { A.salon.pinta('aviso'); suena((s) => s.sintonia()); } },
    arranca: () => { A.salon.pinta('fuera'); suena((s) => s.arranca()); manos.vibran(0.3, 500); },
    pared: () => { vuelo.pared(d - viaje.s, viaje.v, t); suena((s) => { s.pared(viaje.v); if (nPared % 2 === 0) s.vecino(nPared >> 1); }); nPared++; manos.vibran(0.7, 70); },
    puerta: () => { suena((s) => s.puerta(viaje.v)); manos.vibran(0.35, 40); }, mach: () => { vuelo.mach(); suena((s) => s.mach()); manos.vibran(1, 420); }, oye: () => suena((s) => s.oye()), manana: () => suena((s) => s.manana()), llega: () => { suena((s) => s.llega()); manos.vibran(0.5, 160); },
  })[que]?.();

  function pon() { // coloca el mundo alrededor del sillón, que no se mueve de su sitio
    U.uS.value = viaje.s; U.uVel.value = viaje.v; U.uAbre.value = viaje.abre; U.uDentro.value = viaje.dentro; mundo_.coloca(viaje.s, t); suelo.visible = viaje.s > 36; jugador.situa({ px: 0, py: 0, pz: 0 });
    const listo = viaje.fase === 'vuelta' && viaje.parado > 5, k = viaje.v * 3.6, n = k > 100 ? Math.round(k / 5) * 5 : Math.round(k); manos.reloj.pon('15:00', listo ? 'OTRA' : n > 999 ? `${Math.floor(n / 1000)}.${String(n % 1000).padStart(3, '0')}` : String(n), listo ? 'pulsa el gatillo' : viaje.fase === 'anda' && viaje.quieto < 0.5 ? '¡quieto!' : viaje.lugar);
  }
  function mundo(dt) {
    t += dt; U.uT.value = t; if (jugando) viaje.actualiza(dt, mueve); pon(); const mar = enMar(viaje.s); if (mar && viaje.v > 60) { tEst += dt * 60; while (tEst > 1) { tEst--; vuelo.estela(viaje.v, t - Math.random() * dt, 2); } } vuelo.actualiza(dt, t, viaje.v); return mar;
  }
  const sig = new Siguiente({ yo: 'no-te-muevas', padre: jugador.montura, renderer, lleva: () => viaje.modo, vibra: vibraMandos(manos), sonido: () => [sonido?.sale.gain, 0.85], alIr: () => { jugador.velo.hacia(1, 0.5); sonido?.sale.gain.setTargetAtTime(0, sonido.ctx.currentTime, 0.12); return new Promise((r) => setTimeout(r, 550)); } });
  const vista = { portada: true }; function pinta() {
    if (vista.portada && !renderer.xr.isPresenting) { // el sillón, visto desde fuera, sobre el Atlántico
      const s = sitio(41.4) + (t * 26) % 1400, k = Math.min(1, camara.aspect / 1.5); viaje.s = s; viaje.v = 60; viaje.dentro = 0; pon(); U.uVel.value = 40; jugador.rig.position.set(0, 0, 0); camara.position.set(-2.7 - 0.25 * Math.sin(t * 0.3), 1.75, 2.9 + (1 - k) * 1.5); camara.lookAt(-0.55 * k - 0.2, 1.25 - (1 - k) * 1.6, -4); jugador.montura.updateMatrixWorld(true);
    } renderer.info.reset(); renderer.render(escena, camara);
  }
  const encaja = () => { if (renderer.xr.isPresenting) return; renderer.setSize(innerWidth, innerHeight, false); camara.aspect = innerWidth / innerHeight; camara.fov = camara.aspect < 1 ? 88 : 78; camara.updateProjectionMatrix(); }; addEventListener('resize', encaja); encaja(); jugador.velo.hacia(0, 1);
  let gat = false; renderer.setAnimationLoop((ahora) => {
    const ms = ant ? ahora - ant : 14; ant = ahora; const c0 = performance.now(), real = Math.min(0.05, ms / 1000);
    let dt = real; manos.actualiza(); jugador.actualiza(real, manos, Math.max(MODO[viaje.modo].vineta, sig.tira) * suave(8, 60, viaje.v)); mueve = renderer.xr.isPresenting ? quietud.mide(real, jugador, manos) : escritorio.mueve(real);
    if (renderer.xr.isPresenting && jugando && jugador.pendiente <= 0) { if (viaje.fase === 'vuelta' && viaje.parado > 3) sig.saca({ cabeza: jugador.cabeza, frente: jugador.frente, fin: true }); sig.actualiza(real, aMandos(manos), jugador.cabeza, jugador.frente); }
    dt = sig.frena(real, renderer.xr.isPresenting); const elige = sig.abierto && !sig.fin; if (sig.abierto) { quietud.olvida(); mueve = 0; } // alargar la mano para elegir no frena el mundo
    const g = manos.boton(0); if (g && !gat && renderer.xr.isPresenting && !elige && !sig.suyo(manos)) accion(); gat = g; if (jugador.pendiente > 0) { quietud.olvida(); pinta(); return; } const mar = mundo(dt); suena((s) => s.actualiza(dt, viaje, jugador.frente.x, mar)); pinta(); medidor?.cuadro(ms, performance.now() - c0);
  });

  // ---- entrar, repetir y salir ----
  function reinicia() { sig.guarda(true); viaje.reinicia(); A.salon.pinta('antes'); vuelo.vacia(); nPared = 0; quietud.olvida(); sonido?.fuera.gain.setTargetAtTime(1, sonido.ctx.currentTime, 0.1); if (Q.has('t')) salta(num('t', 0)); pon(); }
  /** Al segundo q del viaje, ya en marcha (para probar). */
  function salta(q) { viaje.adelanta(); viaje.actualiza(0, 0); const al = viaje.al; viaje.al = () => {}; while (viaje.tau < Math.min(q, FIN - 0.1)) viaje.actualiza(1 / 60, 0); viaje.al = al; }
  function accion() { if (viaje.fase === 'salon' && viaje.t > 1) viaje.adelanta(); else if (viaje.fase === 'vuelta' && viaje.parado > 3) { jugador.velo.a = 1; jugador.velo.hacia(0, 1.4); reinicia(); } }
  function oido() { sonido ??= new Sonido(new AudioContext({ latencyHint: 'interactive' }), { musica: Q.get('musica') !== '0' }); sonido.ctx.resume(); }
  function empieza(modo) { viaje.modo = MODO[modo] ? modo : 'tope'; reinicia(); jugando = true; vista.portada = false; }
  function enPantalla(modo) { oido(); jugador.coloca(); empieza(modo); escritorio.activo = true; jugador.velo.a = 1; jugador.velo.hacia(0, 1.2); $('#portada').hidden = true; document.body.classList.add('dentro'); lienzo.focus(); }
  function aPortada() { sig.guarda(true); sonido?.ctx.suspend(); jugando = false; escritorio.activo = false; vista.portada = true; viaje.reinicia(); $('#portada').hidden = false; document.body.classList.remove('dentro'); jugador.coloca(); encaja(); }
  let entrando = false; async function enGafas(modo) {
    if (entrando) return; entrando = true; aviso(''); oido();
    try { const s = await navigator.xr.requestSession('immersive-vr', { requiredFeatures: ['local-floor'], optionalFeatures: ['layers'] }); s.addEventListener('end', aPortada); s.addEventListener('visibilitychange', () => (s.visibilityState === 'hidden' ? sonido.ctx.suspend() : sonido.ctx.resume())); await renderer.xr.setSession(s); empieza(modo); if ([...(s.supportedFrameRates ?? [])].includes(72)) s.updateTargetFrameRate(72).catch(() => {}); $('#portada').hidden = true; s.addEventListener('select', () => sonido.ctx.resume()); return true; }
    catch (e) { console.warn(e); sonido?.ctx.suspend(); aviso(`No se ha podido entrar en las gafas: ${e.message}`); return false; } finally { entrando = false; }
  }
  document.addEventListener('visibilitychange', () => { if (jugando && !renderer.xr.isPresenting) document.hidden ? sonido?.ctx.suspend() : sonido?.ctx.resume(); });
  addEventListener('keydown', (e) => { if (!escritorio.activo || e.repeat || e.ctrlKey || e.metaKey) return; if (e.code === 'Escape') aPortada(); else if (e.code === 'Space' || e.code === 'Enter') accion(); else if (e.code === 'KeyR') reinicia(); else if (e.code === 'KeyM' && sonido) sonido.con = !sonido.con; });
  const hayVR = !!navigator.xr && await navigator.xr.isSessionSupported('immersive-vr').catch(() => false); document.body.dataset.vr = hayVR ? 'si' : isSecureContext ? 'no' : 'inseguro'; await renderer.compileAsync(escena, camara);
  { // todo pasa una vez por la tarjeta antes de empezar: lo que sale por primera vez en marcha daría un tirón
    const L = []; escena.add(manos.mallas.left, manos.mallas.right); escena.traverse((o) => { L.push([o, o.visible, o.frustumCulled]); o.visible = true; o.frustumCulled = false; }); renderer.render(escena, camara); for (const [o, v, c] of L) { o.visible = v; o.frustumCulled = c; } escena.remove(manos.mallas.left, manos.mallas.right);
  }
  for (const b of document.querySelectorAll('[data-modo]')) { b.disabled = false; b.addEventListener('click', () => (hayVR ? enGafas : enPantalla)(b.dataset.modo)); } $('#sin-gafas').hidden = !hayVR; $('#sin-gafas').addEventListener('click', () => enPantalla('tope')); document.body.classList.add('listo'); if (Q.has('modo')) enPantalla(Q.get('modo'));
  if (hayVR) { const v = await viene('no-te-muevas'); if (v && !await enGafas(v.ritmo ?? 'calma')) { aviso(''); botonSeguir(() => enGafas(v.ritmo ?? 'calma')); } }
  window.__quieto = { THREE, renderer, escena, camara, jugador, manos, sig, viaje, mundo_, vuelo, quietud, U, vista, salta, reinicia, empieza, mundo, pinta, Z, LARGO, HONDO, sitio, base, get sonido() { return sonido; }, get mueve() { return mueve; }, listo: true };
}
arranca().catch((e) => { console.error(e); aviso(/webgl/i.test(e.message) ? 'Este navegador no puede usar WebGL2, y sin él la Tierra no gira.' : `Algo ha fallado al preparar el viaje: ${e.message}`); });
