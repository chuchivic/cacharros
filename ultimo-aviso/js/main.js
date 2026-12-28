// Parámetros de la URL: ?fps medidor · ?modo=tope|calma|frenetico empieza en pantalla · ?s=600 empieza en ese metro de la cinta, y ?vuelta=2 en esa vuelta (para probar)
// · ?escala=0.8 resolución en las gafas
import * as THREE from 'three';
import { U, boveda, ilumina } from './mundo.js';
import { Escenas } from './escenas.js';
import { carrito, Manos } from './carrito.js';
import { Viento } from './particulas.js';
import { Viaje, MODO } from './viaje.js';
import { Jugador, Escritorio, cuerpo } from './jugador.js';
import { marco } from './obra.js';
import { MALETAS, FRENESI, SEGUNDA, ESCENAS, RAYOS, punto, suave, enT, enRayos } from './pista.js';
import { Sonido } from './sonido.js';
import { Medidor } from './fps.js';
import { Siguiente, viene, botonSeguir, aMandos, vibraMandos } from '../../virtual/siguiente.js';

const Q = new URLSearchParams(location.search), $ = (s) => document.querySelector(s), num = (k, d) => (Q.has(k) && Number.isFinite(parseFloat(Q.get(k))) ? parseFloat(Q.get(k)) : d), aviso = (x) => { $('#aviso').textContent = x; };
const HORA = 18 * 3600 + 51 * 60 + 40; // la hora de la etiqueta al empezar

async function arranca() {
  const lienzo = $('#vista'), renderer = new THREE.WebGLRenderer({ canvas: lienzo, antialias: true, powerPreference: 'high-performance' }); renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5)); renderer.xr.enabled = true; renderer.xr.setReferenceSpaceType('local-floor'); renderer.xr.setFoveation(1); renderer.xr.setFramebufferScaleFactor(num('escala', 1)); renderer.info.autoReset = false;
  lienzo.addEventListener('webglcontextlost', (e) => { e.preventDefault(); aviso('Se ha perdido la tarjeta gráfica. Recarga la página.'); });
  await Promise.all([700, 500].map((p) => document.fonts.load(`${p} 40px "Barlow Condensed"`))).catch(() => {});
  const escena = new THREE.Scene(), camara = new THREE.PerspectiveCamera(78, 1, 0.07, 9000), jugador = new Jugador(renderer, camara), manos = new Manos(renderer, jugador.rig), escritorio = new Escritorio(lienzo, jugador, manos);
  const escenas = new Escenas(MALETAS.length + FRENESI.length + SEGUNDA.length), carro = carrito(), viento = new Viento(), viaje = new Viaje(), medidor = Q.has('fps') ? new Medidor(renderer, manos) : null; escena.add(boveda(), escenas.grupo, viento.malla, jugador.montura, jugador.velo.paño); jugador.montura.add(carro.grupo);

  let t = 0, ant = 0, sonido = null, jugando = false, tJunta = 0; const pide = { gira: 0, freno: 0, frenoLado: 0, brazos: 0, manos: [] }, suena = (fn) => { if (sonido?.ctx.state === 'running') fn(sonido); }, mano = (l) => manos.lado(l < 0 ? 'left' : 'right');
  // cada cosa se nota distinta en las manos: [cuándo (s), fuerza, cuánto (ms)]. Entre una y otra, nada: un zumbido continuo cansa
  const TACTO = { boca: [[0, 0.15, 30], [0.09, 0.2, 30], [0.18, 0.2, 30], [0.27, 0.12, 30]], rebote: [[0, 0.65, 55], [0.13, 0.3, 40]], bandeja: [[0, 0.7, 30], [0.07, 0.55, 30], [0.14, 0.4, 30], [0.21, 0.25, 30]], aterriza: [[0, 0.9, 90], [0.12, 0.45, 110], [0.27, 0.2, 140]], portazo: [[0, 0.6, 60], [0.1, 0.6, 60]], ala: [[0, 0.15, 90], [0.14, 0.35, 120], [0.3, 0.15, 120]], retraso: [[1.7, 0.2, 60], [2.22, 0.2, 60], [2.74, 0.2, 60], [3.26, 0.35, 260]] };
  viaje.al = (que, d) => {
    suena((s) => s.pasa(que, d, viaje)); ({ aviso: () => escenas.aviso(), retraso: () => escenas.retraso(), maleta: () => escenas.maleta(), vuelta: () => escenas.vuelta(viaje.repite, viaje.vuelta > 1) })[que]?.(); if (TACTO[que]) manos.late(TACTO[que]);
    if (que === 'manotazo') manos.late([[0, 0.6 + 0.35 * d.fuerza, 45]], mano(d.lado)); if (que === 'junta' && t - tJunta > 0.3) { tJunta = t; manos.vibran(0.16 * (1 - suave(6, 16, viaje.v)), 9); } // las juntas, sólo despacio
  };

  const M = new THREE.Matrix4(), R0 = new THREE.Matrix4(), q0 = new THREE.Quaternion(), dd = (n) => String(n).padStart(2, '0');
  function mundo(dt) {
    t += dt; U.uT.value = t; U.uRio.value += dt * (viaje.vuelta > 1 ? -2.4 : 1); const p = jugando ? viaje.actualiza(dt, pide) : viaje.p; U.uVel.value = viaje.v; U.uJugador.value.set(p.px, p.py - viaje.alza, p.pz); jugador.situa(p); ilumina(viaje.s, viaje.negro); manos.rayos(enRayos(viaje.s)); escenas.actualiza(dt, t, viaje); carro.cambia(viaje.s > RAYOS[1]);
    // el chasis sigue la pendiente de la cinta; tu maleta y el manillar, no
    marco(viaje.s, 0, 0, M).setPosition(0, 0, 0); const cab = viaje.cabeceo; if (cab) M.premultiply(R0.makeRotationX(-cab)); // y si se acaba de saltar de vuelta, la coge poco a poco
    q0.setFromRotationMatrix(M); (carro.q ??= q0.clone()).slerp(q0, Math.min(1, dt * 12)); carro.base.matrix.makeRotationFromQuaternion(carro.q); carro.base.matrixWorldNeedsUpdate = true;
    viento.actualiza(dt, jugador.ojo, cab ? [0, -Math.sin(p.a + cab), -Math.cos(p.a + cab)] : p.t, viaje.v, viaje.enAire); const h = HORA + Math.floor(viaje.t), k = Math.round(viaje.v * 3.6), listo = viaje.listo, uy = viaje.sala > 10.5 && viaje.sala % 7 < 3.5; manos.etiqueta.pon(`${dd(Math.floor(h / 3600))}:${dd(Math.floor(h / 60) % 60)}:${dd(h % 60)}`, uy ? '¡UY!' : listo ? 'OTRO' : String(k > 60 ? Math.round(k / 2) * 2 : k), uy ? 'ésta no es la suya' : listo ? 'pulsa el botón' : 'km/h');
  }
  const sig = new Siguiente({ yo: 'ultimo-aviso', padre: jugador.montura, renderer, lleva: () => viaje.modo, vibra: vibraMandos(manos), sonido: () => [sonido?.sale.gain, 1], alIr: () => { jugador.velo.hacia(1, 0.5); sonido?.sale.gain.setTargetAtTime(0, sonido.ctx.currentTime, 0.12); return new Promise((r) => setTimeout(r, 550)); } });
  const vista = { portada: true }; function pinta() {
    if (vista.portada && !renderer.xr.isPresenting) { const s = enT(ESCENAS.catedral.t0 + 4), o = punto(s), k = Math.min(1, camara.aspect / 1.4), a = t * 0.05; ilumina(s); escenas.mira(s); jugador.montura.position.set(0, 0, 0); camara.position.set(o.x + 26 + 3 * Math.sin(a), o.y + 20, o.z + 30); camara.lookAt(o.x + 26 - 46 * k, o.y - 6, o.z - 90); jugador.montura.updateMatrixWorld(true); carro.grupo.visible = false; } else carro.grupo.visible = true;
    renderer.info.reset(); renderer.render(escena, camara);
  }
  const encaja = () => { if (renderer.xr.isPresenting) return; renderer.setSize(innerWidth, innerHeight, false); camara.aspect = innerWidth / innerHeight; camara.fov = camara.aspect < 1 ? 88 : 78; camara.updateProjectionMatrix(); }; addEventListener('resize', encaja); encaja(); jugador.velo.hacia(0, 1);
  let gat = false; renderer.setAnimationLoop((ahora) => {
    const ms = ant ? ahora - ant : 14; ant = ahora; const c0 = performance.now(), real = Math.min(0.05, ms / 1000);
    let dt = real; manos.actualiza(ms / 1000); jugador.actualiza(real, manos, Math.max(MODO[viaje.modo].viñeta, sig.tira) * suave(9, 22, viaje.v)); if (renderer.xr.isPresenting) cuerpo(jugador, manos, pide); else escritorio.pide(real, pide);
    if (renderer.xr.isPresenting && jugando && jugador.pendiente <= 0) { if (viaje.listo) sig.saca({ cabeza: jugador.cabeza, frente: jugador.frente, fin: true }); sig.actualiza(real, aMandos(manos), jugador.cabeza, jugador.frente); }
    dt = sig.frena(real, renderer.xr.isPresenting); const elige = sig.abierto && !sig.fin; if (elige) { pide.gira = pide.freno = pide.frenoLado = pide.brazos = 0; pide.manos = []; }
    const g = manos.boton(0); if (renderer.xr.isPresenting && !elige && ((g && !gat && !sig.suyo(manos)) || (tocaBoton() && !manos.lados.some((L) => L.viva && sig.ocupa(L.fuente.handedness, 0.1))))) accion(); gat = g; if (jugador.pendiente > 0) { pinta(); return; } mundo(dt); if (jugando) suena((s) => s.actualiza(dt, viaje, jugador.frente.x)); pinta(); medidor?.cuadro(ms, performance.now() - c0);
  });
  /** ¿Hay una mano encima del botón «Nuevo aviso»? */
  function tocaBoton() { return viaje.listo && manos.lados.some((L) => L.viva && L.p.distanceTo(escenas.sitioBoton) < 0.13); }

  // ---- entrar, repetir y salir ----
  function reinicia() { sig.guarda(true); viaje.reinicia(); escenas.reinicia(); escenas.vuelta(viaje.repite, false); sonido?.reinicia(); manos.cola = []; carro.q = null; if (Q.has('s')) salta(num('s', 0), num('vuelta', 1)); jugador.situa(viaje.p); }
  function salta(s, vuelta = 1) { viaje.salta(s, vuelta); escenas.vuelta(viaje.repite, viaje.vuelta > 1); jugador.situa(viaje.p); }
  function accion() { if (viaje.fase === 'mostrador') viaje.adelanta(); else if (viaje.listo) { jugador.velo.a = 1; jugador.velo.hacia(0, 1.4); reinicia(); } }
  function oido() { sonido ??= new Sonido(new AudioContext({ latencyHint: 'interactive' })); sonido.ctx.resume(); }
  function empieza(modo) { viaje.modo = MODO[modo] ? modo : 'tope'; reinicia(); jugando = true; vista.portada = false; }
  function enPantalla(modo) { oido(); jugador.coloca(); empieza(modo); escritorio.activo = true; escritorio.muestra(true); jugador.velo.a = 1; jugador.velo.hacia(0, 1.2); $('#portada').hidden = true; document.body.classList.add('dentro'); lienzo.focus(); }
  function aPortada() { sig.guarda(true); sonido?.ctx.suspend(); jugando = false; escritorio.activo = false; escritorio.muestra(false); vista.portada = true; viaje.reinicia(); escenas.reinicia(); $('#portada').hidden = false; document.body.classList.remove('dentro'); jugador.coloca(); encaja(); }
  let entrando = false; async function enGafas(modo) {
    if (entrando) return; entrando = true; aviso(''); oido();
    try { const s = await navigator.xr.requestSession('immersive-vr', { requiredFeatures: ['local-floor'], optionalFeatures: ['layers'] }); s.addEventListener('end', aPortada); s.addEventListener('visibilitychange', () => (s.visibilityState === 'hidden' ? sonido.ctx.suspend() : sonido.ctx.resume())); await renderer.xr.setSession(s); empieza(modo); if ([...(s.supportedFrameRates ?? [])].includes(72)) s.updateTargetFrameRate(72).catch(() => {}); $('#portada').hidden = true; s.addEventListener('select', () => sonido.ctx.resume()); return true; }
    catch (e) { console.warn(e); sonido?.ctx.suspend(); aviso(`No se ha podido entrar en las gafas: ${e.message}`); return false; } finally { entrando = false; }
  }
  document.addEventListener('visibilitychange', () => { if (jugando && !renderer.xr.isPresenting) document.hidden ? sonido?.ctx.suspend() : sonido?.ctx.resume(); });
  addEventListener('keydown', (e) => { if (!escritorio.activo || e.repeat || e.ctrlKey || e.metaKey) return; if (e.code === 'Escape') aPortada(); else if (e.code === 'Space' || e.code === 'Enter') accion(); else if (e.code === 'KeyR') reinicia(); });
  const hayVR = !!navigator.xr && await navigator.xr.isSessionSupported('immersive-vr').catch(() => false); document.body.dataset.vr = hayVR ? 'si' : isSecureContext ? 'no' : 'inseguro'; await renderer.compileAsync(escena, camara);
  { // todo pasa una vez por la tarjeta antes de empezar: lo que sale por primera vez a medio viaje daría un tirón
    const L = []; escena.add(manos.mallas.left, manos.mallas.right); escena.traverse((o) => { L.push([o, o.visible, o.frustumCulled]); o.visible = true; o.frustumCulled = false; }); renderer.render(escena, camara); manos.rayos(true); for (const h of manos.huesos) h.visible = true; renderer.render(escena, camara); manos.rayos(false); for (const [o, v, c] of L) { o.visible = v; o.frustumCulled = c; } escena.remove(manos.mallas.left, manos.mallas.right);
  }
  for (const b of document.querySelectorAll('[data-modo]')) { b.disabled = false; b.addEventListener('click', () => (hayVR ? enGafas : enPantalla)(b.dataset.modo)); } for (const b of document.querySelectorAll('[data-pantalla]')) b.addEventListener('click', () => enPantalla(b.dataset.pantalla)); $('#sin-gafas').hidden = !hayVR; document.body.classList.add('listo'); if (Q.has('modo')) enPantalla(Q.get('modo'));
  if (hayVR) { const v = await viene('ultimo-aviso'); if (v && !await enGafas(v.ritmo ?? 'calma')) { aviso(''); botonSeguir(() => enGafas(v.ritmo ?? 'calma')); } }
  window.__aviso = { THREE, renderer, escena, camara, jugador, manos, sig, escritorio, viaje, escenas, carro, pide, enT, U, vista, salta, reinicia, empieza, mundo, pinta, get sonido() { return sonido; }, listo: true };
}
arranca().catch((e) => { console.error(e); aviso(/webgl/i.test(e.message) ? 'Este navegador no puede usar WebGL2, y sin él no hay aeropuerto.' : `Algo ha fallado al preparar el aeropuerto: ${e.message}`); });
