// Parámetros de la URL: ?fps medidor · ?modo=gas|calma empieza en pantalla · ?s=600 empieza en ese metro de la pista (para probar)
// · ?musica=0 sin música · ?escala=0.8 resolución en las gafas
import * as THREE from 'three';
import { U, SOL, ruido, boveda } from './mundo.js';
import { ciudad, suelo } from './ciudad.js';
import { torres, marco } from './torre.js';
import { Oficina } from './oficina.js';
import { silla, Manos } from './silla.js';
import { Vuelo } from './particulas.js';
import { Viaje, MODO, GUION } from './viaje.js';
import { Jugador, Escritorio, cuerpo } from './jugador.js';
import { superficie, punto, PISTA, SALTOS, suave } from './pista.js';
import { Sonido } from './sonido.js';
import { Medidor } from './fps.js';
import { Siguiente, viene, botonSeguir } from '../../virtual/siguiente.js';

const Q = new URLSearchParams(location.search), $ = (s) => document.querySelector(s), num = (k, d) => (Q.has(k) && Number.isFinite(parseFloat(Q.get(k))) ? parseFloat(Q.get(k)) : d), aviso = (x) => { $('#aviso').textContent = x; };

async function arranca() {
  const lienzo = $('#vista'), renderer = new THREE.WebGLRenderer({ canvas: lienzo, antialias: true, powerPreference: 'high-performance' }); renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5)); renderer.xr.enabled = true; renderer.xr.setReferenceSpaceType('local-floor'); renderer.xr.setFoveation(1); renderer.xr.setFramebufferScaleFactor(num('escala', 1)); renderer.info.autoReset = false;
  lienzo.addEventListener('webglcontextlost', (e) => { e.preventDefault(); aviso('Se ha perdido la tarjeta gráfica. Recarga la página.'); });
  await Promise.all([700, 500].map((p) => document.fonts.load(`${p} 40px "Barlow Condensed"`))).catch(() => {}); U.tRuido.value = ruido();
  const escena = new THREE.Scene(), camara = new THREE.PerspectiveCamera(78, 1, 0.07, 14000), jugador = new Jugador(renderer, camara), manos = new Manos(renderer, jugador.rig), escritorio = new Escritorio(lienzo, jugador);
  const torre = torres(), oficina = new Oficina(), S = silla(), vuelo = new Vuelo(), viaje = new Viaje(), medidor = Q.has('fps') ? new Medidor(renderer, manos) : null; S.base.matrixAutoUpdate = false; S.base.matrixWorldAutoUpdate = true;
  escena.add(boveda(), ciudad(), suelo(), torre.grupo, oficina.grupo, oficina.paco.grupo, vuelo.grupo, jugador.montura, jugador.velo.negro); jugador.montura.add(S.grupo);
  // a mitad de viaje, sacar los objetos para ir a otra experiencia lo frena todo: `marcha` va de 1 a 0 y el tiempo con ella
  let marcha = 1; const sig = new Siguiente({ yo: 'viernes-a-las-tres', padre: jugador.montura, renderer, lleva: () => viaje.modo, vibra: (h, f, ms) => { const L = manos.lado(h); if (L) manos.vibra(L, f, ms); }, alIr: () => { jugador.velo.hacia(1, 0.5); sonido?.sale.gain.setTargetAtTime(0, sonido.ctx.currentTime, 0.12); return new Promise((r) => setTimeout(r, 550)); } });
  const aMano = () => manos.lados.filter((L) => L.viva).map((L) => { const b = L.fuente.gamepad.buttons; return { id: L.fuente.handedness, agarre: L.grupo, punto: [0, -0.05, 0], aprieta: (b[0]?.value ?? 0) > 0.5 || (b[1]?.value ?? 0) > 0.5, boton: !!b[5]?.pressed }; });

  let t = 0, ant = 0, sonido = null, jugando = false, V = [0, 0, 0], tJunta = 0, tRep = 0, golpe = 0; const pide = { gira: 0, freno: 0, frenoLado: 0, brazos: 0 }, suena = (fn) => { if (sonido?.ctx.state === 'running') fn(sonido); }, sitio = (s, x, h = 0) => { const p = superficie(s, x); return [p.px + p.n[0] * h, p.py + p.n[1] * h, p.pz + p.n[2] * h]; };
  viaje.al = (que, d) => ({
    segundo: () => { oficina.segundo(d); suena((s) => s.tic(d)); }, tres: () => { oficina.tres(); suena((s) => s.tres()); manos.vibran(0.4, 120); }, inclina: () => suena((s) => s.cruje()), ventana: () => suena((s) => s.ventana()),
    borde: () => { for (let k = 0; k < 3; k++) vuelo.papeles(sitio(2, (k - 1) * 2, 0.6), t, [0, 1, -9 - 3 * k], 30); },
    junta: () => { if (t - tJunta > 0.03) { tJunta = t; suena((s) => s.junta(d)); manos.vibran(0.10 + 0.22 * Math.min(1, d / 80), 14); } }, arco: () => { suena((s) => s.arco(d === undefined ? 0 : viaje.v)); },
    papeles: () => { torre.pilas.userData.quita(d.k); vuelo.papeles(sitio(d.s, d.x), t, V); suena((s) => s.papeles(viaje.v, Math.max(-1, Math.min(1, (d.x - viaje.x) / 2)))); manos.vibran(0.8, 90); },
    gondola: () => { vuelo.espuma(sitio(d.s, d.x), t, V, 90); suena((s) => s.gondola()); manos.vibran(1, 220); }, aterriza: () => { suena((s) => s.aterriza(d)); golpe = 1; manos.vibran(1, 260); vuelo.papeles(sitio(viaje.s + 14, viaje.x), t, [V[0], V[1], V[2] * 1.1], 24); },
    agua: () => { suena((s) => { s.agua(d); setTimeout(() => s.flotador(), 350); }); vuelo.agua([viaje.p.px, 0, viaje.p.pz - 3], t, 60, 150); manos.vibran(1, 400); S.flota.visible = true; S.flota.scale.setScalar(0.05); }, tunel: () => {},
  })[que]?.();

  const T0 = new THREE.Matrix4(), T1 = new THREE.Matrix4(), v0 = new THREE.Vector3();
  function mundo(dt) {
    t += dt; U.uT.value = t; const x0 = viaje.p.px, y0 = viaje.p.py, z0 = viaje.p.pz; const p = jugando ? viaje.actualiza(dt, pide) : viaje.p; if (dt > 0) V = [(p.px - x0) / dt, (p.py - y0) / dt, (p.pz - z0) / dt]; U.uVel.value = viaje.v; U.uJugador.value.set(p.px, p.py, p.pz);
    oficina.actualiza(dt, viaje); jugador.situa(p); torre.dentro.visible = viaje.s > 1240 && viaje.s < 1760;
    // la base sigue a la fachada; el asiento, no. En el aire cuelga plana.
    marco(viaje.s, viaje.x, 0, 0, [1, 1, 1], T0).setPosition(0, 0, 0); if (viaje.fase === 'oficina') T0.makeRotationX(-(9 * Math.PI / 180) * viaje.inclina); const q = new THREE.Quaternion().setFromRotationMatrix(T0), i = new THREE.Quaternion(); if (viaje.enAire || viaje.hechos.has('agua')) q.copy(i); (S.q ??= q.clone()).slerp(q, Math.min(1, dt * 14)); S.base.matrix.makeRotationFromQuaternion(S.q);
    const agua = viaje.hechos.has('agua'); if (S.flota.visible) { const k = S.flota.scale.x; S.flota.scale.setScalar(k + (1 - k) * Math.min(1, dt * 5)); } S.grupo.position.y = agua ? -0.08 : 0;
    if (agua && viaje.v > 1.2) { tRep += dt * (30 + viaje.v * 3); while (tRep > 1) { tRep--; vuelo.agua([p.px, 0, p.pz], t - Math.random() * dt, viaje.v, 1); } }
    if (viaje.freno > 0.05 && viaje.v > 6 && !viaje.enAire) { const L = manos.lados.filter((l) => l.viva && l.frena > 0.1), xs = L.length ? L.map((l) => [l.p.x - p.px, l.p.z - p.pz, l]) : [[-0.45, 0, null], [0.45, 0, null]]; for (const [x, z, l] of xs) { const c = Math.cos(p.a), n = sitio(viaje.s - z * c, viaje.x + x, 0.02); if (Math.random() < dt * 90) vuelo.chispas(n, t, V, 3); if (l) manos.vibra(l, l.frena * (0.5 + 0.5 * Math.random()), 24); } }
    vuelo.actualiza(dt, t, jugador.ojo, p.t, viaje.v, viaje.enAire);
    const seg = Math.floor(viaje.reloj), h = 15 * 3600 + seg, dd = (n) => String(n).padStart(2, '0'), listo = viaje.fase === 'flota' && viaje.flota > 6; manos.reloj.pon(`${dd(Math.floor(h / 3600))}:${dd(Math.floor(h / 60) % 60)}:${dd(h % 60)}`, listo ? 'OTRA' : String(Math.round(viaje.v * 3.6 / (viaje.v > 20 ? 2 : 1)) * (viaje.v > 20 ? 2 : 1)), listo ? 'pulsa el gatillo' : 'km/h');
  }
  const vista = { portada: true }; function pinta() {
    if (vista.portada && !renderer.xr.isPresenting) { const a = t * 0.02; camara.position.set(0, 0, 0); jugador.montura.position.set(0, 0, 0); jugador.rig.position.set(0, 0, 0); const o = punto(620), k = Math.min(1, camara.aspect / 1.4); camara.position.set(-88 + 5 * Math.sin(a), o.y + 62, o.z + 40); camara.lookAt(-46 - 70 * k, o.y - 24, o.z - 160); jugador.montura.updateMatrixWorld(true); S.grupo.visible = false; } else S.grupo.visible = true;
    renderer.info.reset(); renderer.render(escena, camara);
  }
  const encaja = () => { if (renderer.xr.isPresenting) return; renderer.setSize(innerWidth, innerHeight, false); camara.aspect = innerWidth / innerHeight; camara.fov = camara.aspect < 1 ? 88 : 78; camara.updateProjectionMatrix(); }; addEventListener('resize', encaja); encaja(); jugador.velo.hacia(0, 1);
  let gat = false; renderer.setAnimationLoop((ahora) => {
    const ms = ant ? ahora - ant : 14; ant = ahora; const c0 = performance.now(), real = Math.min(0.05, ms / 1000), enVR = renderer.xr.isPresenting; let dt = real;
    manos.actualiza(); if (enVR && jugando && jugador.pendiente <= 0) { if (viaje.fase === 'flota' && viaje.flota > 3) sig.saca({ cabeza: jugador.cabeza, frente: jugador.frente, fin: true }); sig.actualiza(real, aMano(), jugador.cabeza, jugador.frente); }
    const para = enVR && (sig.tapada || (sig.abierto && !sig.fin)), m0 = marcha; marcha = Math.max(0, Math.min(1, marcha + (para ? -real : real) / 1.6)); if (marcha !== m0 && sonido && !sig.yendo) sonido.sale.gain.value = 0.9 * marcha; dt = real * marcha * marcha * (3 - 2 * marcha);
    jugador.actualiza(real, manos, Math.max(MODO[viaje.modo].viñeta, marcha < 1 && marcha > 0 ? 1 : 0) * suave(14, 34, viaje.v)); if (renderer.xr.isPresenting) cuerpo(jugador, manos, pide); else escritorio.pide(dt, pide);
    const g = manos.boton(0); if (g && !gat && enVR && !para && !manos.lados.some((L) => L.viva && L.fuente.gamepad.buttons[0]?.pressed && sig.ocupa(L.fuente.handedness, 0.12))) accion(); gat = g; if (jugador.pendiente > 0) { pinta(); return; } mundo(dt); suena((s) => s.actualiza(dt, viaje, jugador.frente.x)); pinta(); medidor?.cuadro(ms, performance.now() - c0);
  });

  // ---- entrar, repetir y salir ----
  function reinicia() { sig.guarda(true); marcha = 1; if (sonido) sonido.sale.gain.value = 0.9; viaje.reinicia(); oficina.pone(); oficina.segundo(-GUION.tres); torre.pilas.userData.repone(); vuelo.vacia(); S.flota.visible = false; if (Q.has('s')) salta(num('s', 0)); jugador.situa(viaje.p); }
  function salta(s, v = 60) { viaje.fase = 'rueda'; viaje.t = 20; viaje.inclina = viaje.abre = 1; viaje.s = Math.min(s, PISTA.largo - 2); viaje.v = v; for (const k of ['tres', 'inclina', 'ventana', 'borde']) viaje.hechos.add(k); superficie(viaje.s, 0, viaje.p); viaje.enAire = viaje.p.tipo === 'aire'; oficina.p.s = 1000; }
  function accion() { if (viaje.fase === 'oficina') viaje.adelanta(); else if (viaje.fase === 'flota' && viaje.flota > 1.5) { jugador.velo.a = 1; jugador.velo.hacia(0, 1.4); reinicia(); } }
  function oido() { sonido ??= new Sonido(new AudioContext({ latencyHint: 'interactive' }), { musica: Q.get('musica') !== '0' }); sonido.ctx.resume(); }
  function empieza(modo) { viaje.modo = MODO[modo] ? modo : 'gas'; reinicia(); jugando = true; vista.portada = false; }
  function enPantalla(modo) { oido(); jugador.coloca(); empieza(modo); escritorio.activo = true; jugador.velo.a = 1; jugador.velo.hacia(0, 1.2); $('#portada').hidden = true; document.body.classList.add('dentro'); lienzo.focus(); }
  function aPortada() { sig.guarda(true); marcha = 1; sonido?.ctx.suspend(); jugando = false; escritorio.activo = false; vista.portada = true; viaje.reinicia(); oficina.pone(); $('#portada').hidden = false; document.body.classList.remove('dentro'); jugador.coloca(); encaja(); }
  let entrando = false; async function enGafas(modo) {
    if (entrando) return false; entrando = true; aviso(''); oido();
    try { const s = await navigator.xr.requestSession('immersive-vr', { requiredFeatures: ['local-floor'], optionalFeatures: ['layers'] }); s.addEventListener('end', aPortada); s.addEventListener('select', () => { if (sonido.ctx.state !== 'running') sonido.ctx.resume(); }, { once: true }); s.addEventListener('visibilitychange', () => (s.visibilityState === 'hidden' ? sonido.ctx.suspend() : sonido.ctx.resume())); await renderer.xr.setSession(s); empieza(modo); if ([...(s.supportedFrameRates ?? [])].includes(72)) s.updateTargetFrameRate(72).catch(() => {}); $('#portada').hidden = true; return true; }
    catch (e) { console.warn(e); sonido?.ctx.suspend(); aviso(`No se ha podido entrar en las gafas: ${e.message}`); return false; } finally { entrando = false; }
  }
  document.addEventListener('visibilitychange', () => { if (jugando && !renderer.xr.isPresenting) document.hidden ? sonido?.ctx.suspend() : sonido?.ctx.resume(); });
  addEventListener('keydown', (e) => { if (!escritorio.activo || e.repeat || e.ctrlKey || e.metaKey) return; if (e.code === 'Escape') aPortada(); else if (e.code === 'Space' || e.code === 'Enter') accion(); else if (e.code === 'KeyR') reinicia(); else if (e.code === 'KeyM' && sonido) sonido.con = !sonido.con; });
  const hayVR = !!navigator.xr && await navigator.xr.isSessionSupported('immersive-vr').catch(() => false); document.body.dataset.vr = hayVR ? 'si' : isSecureContext ? 'no' : 'inseguro'; await renderer.compileAsync(escena, camara);
  { // todo pasa una vez por la tarjeta antes de empezar: lo que sale por primera vez a media bajada (la sala, los folios) daría un tirón
    const L = []; escena.add(manos.mallas.left, manos.mallas.right); escena.traverse((o) => { L.push([o, o.visible, o.frustumCulled]); o.visible = true; o.frustumCulled = false; }); renderer.render(escena, camara); for (const [o, v, c] of L) { o.visible = v; o.frustumCulled = c; } escena.remove(manos.mallas.left, manos.mallas.right);
  }
  for (const b of document.querySelectorAll('[data-modo]')) { b.disabled = false; b.addEventListener('click', () => (hayVR ? enGafas : enPantalla)(b.dataset.modo)); } $('#sin-gafas').hidden = !hayVR; $('#sin-gafas').addEventListener('click', () => enPantalla('gas')); document.body.classList.add('listo'); if (Q.has('modo')) enPantalla(Q.get('modo'));
  if (hayVR) { const v = await viene('viernes-a-las-tres'); if (v) { const modo = v.ritmo === 'tope' ? 'gas' : 'calma'; if (!await enGafas(modo)) { aviso(''); botonSeguir(() => enGafas(modo)); } } } // quien llega de otra sigue dentro; con calma, si no ha dicho otra cosa
  window.__viernes = { THREE, renderer, escena, camara, jugador, manos, viaje, oficina, torre, vuelo, sig, get marcha() { return marcha; }, silla: S, pide, U, vista, salta, reinicia, empieza, mundo, pinta, get sonido() { return sonido; }, get V() { return V; }, listo: true };
}
arranca().catch((e) => { console.error(e); aviso(/webgl/i.test(e.message) ? 'Este navegador no puede usar WebGL2, y sin él no hay torre.' : `Algo ha fallado al preparar la torre: ${e.message}`); });
