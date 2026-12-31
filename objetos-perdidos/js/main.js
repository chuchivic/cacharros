// Objetos perdidos: la ventanilla de una estación. Cómo va cada parte, en el README.
// Parámetros de la URL: ?fps medidor · ?escala=0.8 resolución en las gafas · ?orden=abuela,nina,ultima quién viene
import * as THREE from 'three';
import { U, ruido, Sombras } from './mundo.js';
import { trae, malla } from './mallas.js';
import { quieto, rotulo } from './sala.js';
import { FIJOS } from './medidas.js';
import { Fisica } from './fisica.js';
import { Manos } from './manos.js';
import { Agarre } from './agarre.js';
import { lasCosas } from './cosas.js';
import { Vision, QUIEN } from './gente.js';
import { Guion } from './guion.js';
import { Jugador, Pantalla } from './jugador.js';
import { Sonido } from './sonido.js';
import { Medidor } from './fps.js';
import { Siguiente, viene, botonSeguir, deMano, vibraMandos } from '../../virtual/siguiente.js';

const Q = new URLSearchParams(location.search), $ = (s) => document.querySelector(s), aviso = (x) => { $('#aviso').textContent = x; }, YO = 'objetos-perdidos';

async function arranca() {
  const lienzo = $('#vista'), renderer = new THREE.WebGLRenderer({ canvas: lienzo, antialias: true, powerPreference: 'high-performance' }); renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75)); renderer.xr.enabled = true; renderer.xr.setReferenceSpaceType('local-floor'); renderer.xr.setFoveation(1); renderer.xr.setFramebufferScaleFactor(parseFloat(Q.get('escala')) || 1); renderer.info.autoReset = false;
  lienzo.addEventListener('webglcontextlost', (e) => { e.preventDefault(); aviso('Se ha perdido la tarjeta gráfica. Recarga la página.'); });
  await Promise.all([trae(new URL('../datos/modelos.bin', import.meta.url)), document.fonts.load('700 40px "Barlow Condensed"').catch(() => {}), document.fonts.load('500 40px "Barlow Condensed"').catch(() => {})]); U.tRuido.value = ruido();
  const escena = new THREE.Scene(), camara = new THREE.PerspectiveCamera(70, 1, 0.02, 40), jugador = new Jugador(renderer, camara), puesto = quieto(malla('puesto').g, 'puesto'), vestibulo = quieto(malla('vestibulo').g, 'vestibulo'), sombras = new Sombras();
  escena.add(jugador.rig, puesto, vestibulo, rotulo(), sombras.malla, jugador.velo.malla);

  let sonido = null; const { l: cosas, m } = lasCosas(), fisica = new Fisica(FIJOS), manos = new Manos(renderer, jugador.rig, escena), agarre = new Agarre(manos, fisica, cosas);
  const suena = (que, ...a) => { if (sonido?.ctx.state === 'running') sonido[que](...a); }, vibra = (L, f, ms) => manos.vibra(L, f, ms);
  const E = { t: 0, cabeza: jugador.cabeza, frente: jugador.frente, giro: jugador.giro, suena, vibra, agarre, cosas, m, lados: manos.lados };
  for (const c of cosas) { fisica.mete(c.cuerpo); escena.add(c.grupo); }
  fisica.alGolpe = (c, v, de, otro) => { if (c.estado !== 'quieto' || otro) suena('golpe', c.de, v, c.p, c.masa > 0.4 ? 1.5 : 1); };
  agarre.alCoger = (L, c) => { suena('coge', c.de, L.pinza); vibra(L, 0.5, 30); }; agarre.alSoltar = (L, c, parte, v) => { if (v < 0.6) suena('suelta', c.de, L.pinza); vibra(L, 0.15, 15); }; agarre.alRozar = (L, c) => { suena('roza', L.pinza); vibra(L, 0.12, 10); };
  const vision = new Vision(m.gafas); escena.add(vision.g); const guion = new Guion({ escena, E, vision, alFin: () => { if (jugador.enVR) sig.saca({ cabeza: jugador.cabeza, frente: jugador.frente, fin: true, sinMandos: manos.sinMandos }); else document.body.classList.add('fin'); } });
  if (Q.has('orden')) guion.reinicia(Q.get('orden').split(',').filter((n) => QUIEN[n]));
  const pantalla = new Pantalla(lienzo, jugador, { agarre, manos, cosas, E, alTocar: () => { oido(); document.body.classList.add('jugando'); } }), medidor = Q.has('fps') ? new Medidor(renderer, manos) : null;

  const sig = new Siguiente({ yo: YO, otraConManos: 'Pellizca el aire: otra vez', padre: escena, renderer, lleva: () => null, vibra: vibraMandos(manos), sonido: () => [sonido?.con ? sonido.sale.gain : null, 0.8], alIr: () => { jugador.velo.hacia(1, 0.5); sonido?.sale.gain.setTargetAtTime(0, sonido.ctx.currentTime, 0.12); return new Promise((r) => setTimeout(r, 550)); } });
  /** Las manos, como las quiere el paso entre experiencias. Con algo cogido, el dedo en la muñeca no cuenta. */
  const lasManos = () => manos.lados.flatMap((L) => { const f = L.fuente; if (!f || !L.ve) return []; const F = manos.fuentes.find((x) => x.f === f); if (f.hand) { const o = manos.fuentes.find((x) => x !== F && x.f?.hand), x = deMano(L.id, F.dedos, o?.dedos, camara); if (!x) return []; if (manos.lados.some((l) => l.tiene)) { x.muneca = false; x.aprieta = L.tiene ? false : x.aprieta; } return [x]; } const b = f.gamepad?.buttons ?? []; return [{ id: L.id, agarre: F.mando, punto: [0, -0.05, 0], aprieta: !L.tiene && ((b[0]?.value ?? 0) > 0.5 || (b[1]?.value ?? 0) > 0.5), boton: !!b[5]?.pressed }]; });

  // con el mando, lo cogido con el agarre hace lo suyo con el gatillo, y al revés
  const segundo = { left: false, right: false }; function mandos() { for (const L of manos.lados) { const T = L.tiene, dos = L.es === 'mando' && T && !T.parte && L.gatillo > 0.6 && L.apreton > 0.5; if (dos && !segundo[L.id] && T.c.id === 'paraguas') T.c.accion(E); segundo[L.id] = dos; } }
  function mundo(dt) {
    E.t += dt; U.uT.value = E.t; for (const L of manos.lados) L.ocupada = jugador.enVR && sig.ocupa(L.id); agarre.actualiza(dt); mandos(); if (pantalla.brilla && !jugador.enVR) { const c = pantalla.brilla; c.cerca = 0.75; c.hacia.copy(E.cabeza); }
    fisica.paso(dt); for (const c of cosas) c.actualiza(dt, E); guion.actualiza(dt);
    sombras.empieza(); for (const c of cosas) if (c.grupo.visible && !c.colgado && !c.cara && c.cuerpo.estado !== 'fuera') { const f = q.set(0, 0, 1).applyQuaternion(c.cuerpo.q); sombras.pon(c.cuerpo.p, c.sombra[0], c.sombra[1], Math.atan2(f.x, f.z), c.bajo); } sombras.acaba();
  } const q = new THREE.Vector3();
  const encaja = () => { if (renderer.xr.isPresenting) return; renderer.setSize(innerWidth, innerHeight, false); camara.aspect = innerWidth / innerHeight; camara.fov = camara.aspect < 0.8 ? 74 : camara.aspect < 1.3 ? 68 : 60; camara.updateProjectionMatrix(); }; addEventListener('resize', encaja); renderer.xr.addEventListener('sessionend', encaja); jugador.coloca(); encaja(); jugador.velo.hacia(0, 1);
  let ant = 0, gat = false, para = false; const mar = { p: m.caracola.cuerpo.p, k: 0 };
  function cuadro(ms) {
    const c0 = performance.now(), real = Math.min(0.05, Math.max(0.001, ms / 1000)), enVR = jugador.enVR; jugador.actualiza(real, manos); if (enVR && jugador.pendiente > 0) { renderer.info.reset(); renderer.render(escena, camara); return; } pantalla.arriba = guion.estado === 'final' && guion.mirada; pantalla.actualiza(real);
    manos.actualiza(real); if (enVR) { if (guion.acabado) sig.saca({ cabeza: jugador.cabeza, frente: jugador.frente, fin: true, sinMandos: manos.sinMandos }); sig.actualiza(real, lasManos(), jugador.cabeza, jugador.frente); } const dt = sig.frena(real, enVR);
    if (enVR && guion.acabado) { const g = manos.lados.some((L) => L.gatillo > 0.6 && L.es === 'mando' && !L.tiene), s = manos.lados.some((L) => L.gatillo > 0.6 && sig.ocupa(L.id, 0.12)); if (g && !gat && !s) otra(); gat = g; // con las manos, un pellizco al aire y mantenido un momento
      for (const L of manos.lados) { const x = L.es === 'dedos' && L.ve && !L.tiene && L.junta < 0.018 && L.cierre < 0.4 && !sig.ocupa(L.id, 0.12) && !agarre.busca(L, 1); L.aire = L.junta > 0.035 ? 0 : x && L.aire >= 0 ? L.aire + real : -1; if (L.aire > 0.45) { L.aire = -1; otra(); break; } } } else for (const L of manos.lados) L.aire = -1;
    if (dt > 0.0004) mundo(dt); manos.dibuja(real, sig.tapada); mar.k = m.caracola.oido; if (sonido?.ctx.state === 'running') sonido.actualiza(real, { cabeza: jugador.cabeza, frente: jugador.frente, sol: guion.sol, tren: U.uTren.value, mar });
    renderer.info.reset(); renderer.render(escena, camara); medidor?.cuadro(ms, performance.now() - c0);
  }
  renderer.setAnimationLoop((reloj) => { const ms = ant ? reloj - ant : 14; ant = reloj; if (!para) cuadro(ms); });

  // ---- entrar, repetir y salir ----
  function oido() { try { sonido ??= new Sonido(new AudioContext({ latencyHint: 'interactive' })); sonido.con = $('#son').getAttribute('aria-pressed') === 'true'; if (sonido.ctx.state !== 'running') sonido.ctx.resume(); } catch (e) { console.warn(e); } }
  function otra() { sig.guarda(true); for (const L of manos.lados) if (L.tiene) agarre.suelta(L, true); document.body.classList.remove('fin'); jugador.velo.a = 1; jugador.velo.hacia(0, 1.2); guion.reinicia(); }
  function sale() { sig.guarda(true); for (const L of manos.lados) { if (L.tiene) agarre.suelta(L, true); L.es = null; L.ve = false; L.sinVer = 9; } jugador.coloca(); jugador.velo.a = 1; jugador.velo.hacia(0, 0.6); encaja(); document.body.classList.toggle('fin', guion.acabado); if (document.hidden) sonido?.ctx.suspend(); }
  let entrando = false; async function enGafas() {
    if (entrando) return false; entrando = true; aviso(''); oido();
    try { const s = await navigator.xr.requestSession('immersive-vr', { requiredFeatures: ['local-floor'], optionalFeatures: ['hand-tracking', 'layers'] }); s.addEventListener('end', sale); s.addEventListener('visibilitychange', () => (s.visibilityState === 'hidden' ? sonido?.ctx.suspend() : sonido?.ctx.resume())); s.addEventListener('select', () => sonido?.ctx.resume()); for (const L of manos.lados) if (L.tiene) agarre.suelta(L, true); if (guion.acabado || !pantalla.usado) guion.reinicia(); document.body.classList.remove('fin'); await renderer.xr.setSession(s); if ([...(s.supportedFrameRates ?? [])].includes(72)) s.updateTargetFrameRate(72).catch(() => {}); pantalla.usado = true; return true; }
    catch (e) { console.warn(e); aviso(`No se ha podido entrar en las gafas: ${e.message}`); return false; } finally { entrando = false; }
  }
  $('#son').addEventListener('click', () => { const b = $('#son'), s = b.getAttribute('aria-pressed') !== 'true'; b.setAttribute('aria-pressed', String(s)); oido(); });
  $('#otra').addEventListener('click', () => { oido(); otra(); }); $('#entrar').addEventListener('click', enGafas);
  document.addEventListener('visibilitychange', () => { if (!jugador.enVR && sonido) document.hidden ? sonido.ctx.suspend() : sonido.ctx.resume(); });
  addEventListener('keydown', (e) => { if (jugador.enVR || e.ctrlKey || e.metaKey || e.altKey) return; const d = { ArrowLeft: [0.16, 0], ArrowRight: [-0.16, 0], ArrowUp: [0, 0.10], ArrowDown: [0, -0.10] }[e.code]; if (d) { e.preventDefault(); pantalla.yaw = Math.max(-1.45, Math.min(1.45, pantalla.yaw + d[0])); pantalla.pit = Math.max(-0.95, Math.min(0.55, pantalla.pit + d[1])); } else if (e.code === 'KeyM' && !e.repeat) $('#son').click(); });

  { // todo pasa una vez por la tarjeta antes de empezar: lo que saliera por primera vez a media partida daría un tirón
    vision.de(guion.todos.ultima); const L = []; escena.traverse((o) => { L.push([o, o.visible, o.frustumCulled]); o.visible = true; o.frustumCulled = false; }); await renderer.compileAsync(escena, camara); renderer.render(escena, camara); for (const [o, v, c] of L) { o.visible = v; o.frustumCulled = c; } vision.de(null); }
  const hayVR = !!navigator.xr && await navigator.xr.isSessionSupported('immersive-vr').catch(() => false); document.body.dataset.vr = hayVR ? 'si' : isSecureContext ? 'no' : 'inseguro'; $('#entrar').hidden = !hayVR; document.body.classList.add('listo'); jugador.velo.a = 1; jugador.velo.hacia(0, 1);
  if (hayVR) { const v = await viene(YO); if (v && !await enGafas()) { aviso(''); botonSeguir(enGafas); } }
  window.__op = { THREE, renderer, escena, camara, jugador, manos, agarre, fisica, cosas, m, guion, vision, sig, pantalla, E, U, enGafas, otra, cuadro, quieta: (x) => { para = x; }, get sonido() { return sonido; }, listo: true };
}
arranca().catch((e) => { console.error(e); aviso(/webgl/i.test(e.message) ? 'Este navegador no puede usar WebGL2, y sin él no hay ventanilla.' : `Algo ha fallado al abrir la ventanilla: ${e.message}`); });
