// Parámetros de la URL: ?fps medidor · ?modo=tope|calma empieza en pantalla · ?s=900 empieza en ese metro del recorrido (para probar) · ?escala=0.8 resolución en las gafas
import * as THREE from 'three';
import { U, ruido, Polvo } from './mundo.js';
import { Casa } from './casa.js';
import { Riel } from './riel.js';
import { Gato } from './gato.js';
import { sirena } from './sirena.js';
import { Canica, Otras, Domino } from './canica.js';
import { Manos } from './manos.js';
import { Viaje, MODO, GUION, FINAL } from './viaje.js';
import { Jugador, Escritorio, Timon, NORMAL } from './jugador.js';
import { LARGO, META, en, enZ, lugar, hondura, suave, acota } from './ruta.js';
import { Vuelo } from './vuelo.js';
import { Sonido } from './sonido.js';
import { Medidor } from './fps.js';
import { Siguiente, viene, botonSeguir, aMandos, deMano, vibraMandos } from '../../virtual/siguiente.js';

const Q = new URLSearchParams(location.search), $ = (s) => document.querySelector(s), num = (k, d) => (Q.has(k) && Number.isFinite(parseFloat(Q.get(k))) ? parseFloat(Q.get(k)) : d), aviso = (x) => { $('#aviso').textContent = x; };
const DOMINO = enZ(-150);

async function arranca() {
  const lienzo = $('#vista'), renderer = new THREE.WebGLRenderer({ canvas: lienzo, antialias: true, powerPreference: 'high-performance' }); renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5)); renderer.xr.enabled = true; renderer.xr.setReferenceSpaceType('local-floor'); renderer.xr.setFoveation(1); renderer.xr.setFramebufferScaleFactor(num('escala', 1)); renderer.info.autoReset = false; renderer.setClearColor(0x3a2a1c);
  lienzo.addEventListener('webglcontextlost', (e) => { e.preventDefault(); aviso('Se ha perdido la tarjeta gráfica. Recarga la página.'); }); U.tRuido.value = ruido();
  const escena = new THREE.Scene(), camara = new THREE.PerspectiveCamera(78, 1, 0.09, 1600), jugador = new Jugador(renderer, camara), manos = new Manos(renderer, jugador.rig), escritorio = new Escritorio(lienzo, jugador), timon = new Timon(), viaje = new Viaje(), vuelo = new Vuelo(), calmado = matchMedia('(prefers-reduced-motion: reduce)'), medidor = Q.has('fps') ? new Medidor(renderer, manos) : null;
  const casa = new Casa(), riel = new Riel(), domino = new Domino(casa.s), gato = new Gato(), canica = new Canica(), otras = new Otras(), polvo = new Polvo(), perdida = sirena(); perdida.position.set(-5.9, 0.72, -1862.5); perdida.rotation.y = 0.30; perdida.scale.setScalar(0.94); { const pts = []; for (let s = 0; s <= LARGO - 150; s += 3) if (s < META.aire.s0 || s > META.aire.s1) pts.push([lugar('x', s), lugar('y', s), lugar('z', s)]); casa.acaba(pts, riel.apoyos); }
  escena.add(casa.grupo, riel.grupo, domino.malla, gato.grupo, perdida, otras.grupo, polvo.malla, jugador.montura, jugador.velo.negro); jugador.montura.add(canica.grupo);

  let t = 0, ant = 0, sonido = null, jugando = false, pide = 0, golpe = null, vuelve = 0; const suena = (fn) => { if (sonido?.ctx.state === 'running') fn(sonido); }, vP = new THREE.Vector3(), vO = new THREE.Vector3(), vR = new THREE.Vector3();
  viaje.al = (que, d) => ({
    gato: () => suena((s) => s.miau(-0.6, 1)), toque: () => { suena((s) => s.toque(0.7)); manos.vibran(0.35, 50); }, toque2: () => { suena((s) => s.toque(1)); manos.vibran(0.5, 60); }, zarpa: () => { if (!renderer.xr.isPresenting && !escritorio.arrastro) vuelve = 1.6; suena((s) => s.zarpa()); manos.vibran(1, 160); },
    zona: () => {}, junta: () => { suena((s) => s.junta(d, viaje.tipo)); manos.vibran(0.08 + 0.14 * viaje.prisa, 14); }, nota: () => { riel.toca(d.i, t); suena((s) => s.lamina(d.n)); manos.vibran(0.45, 24); }, suelta: () => { otras.suelta(d.i, d.v, d.lado); suena((s) => s.clac(d.v, d.lado * 0.6, d.n)); manos.vibran(0.8, 45); },
    salta: () => {}, cae: () => { suena((s) => s.cae(d)); manos.vibran(1, 120); vuelo.porrazo(2.2); }, entra: () => { suena((s) => s.entra(d)); manos.vibran(0.4, 60); }, traga: () => { suena((s) => s.traga()); manos.vibran(0.7, 200); }, sofa: () => { gato.tumbado(); }, llega: () => { suena((s) => s.llega()); otras.reune(viaje.sueltas, jugador.montura.position); }, ojos: () => { suena((s) => s.miau(0, 0.82, 0.13)); },
  })[que]?.();

  /** Dónde está la punta de la pata: dos toques, y al tercero te engancha por detrás. */
  function garra() {
    const c = vP.set(viaje.p.x, viaje.p.y, viaje.p.z); if (viaje.fase === 'espera') {
      const w = viaje.t, G = GUION, roza = (a) => suave(a - 0.65, a, w) * (1 - suave(a + 0.03, a + 0.55, w)); let k = Math.max(roza(G.toque), roza(G.otro)); golpe = c.clone().add(vR.set(-2.75, 0.0, -1.7)); if (w > G.otro + 0.7) { const f = suave(G.otro + 0.8, G.zarpa - 0.55, w), g = suave(G.zarpa - 0.5, G.zarpa, w); golpe.set(c.x - 2.6 + 3.4 * f, c.y + 4.6 - 3.6 * g, c.z - 2.5 + 5.4 * f - 0.45 * g); k = suave(G.otro + 0.7, G.otro + 1.3, w); } return [golpe, k];
    } if (viaje.fase === 'rueda' && viaje.s < 60) { const f = acota((viaje.s - META.sale) / 9); golpe ??= c.clone(); golpe.set(-0.4 - 4 * f, 430.2 + 1.4 * Math.sin(f * Math.PI), Math.max(8, lugar('z', viaje.s) + 2.2)); return [golpe, 1 - suave(0.45, 1, f)]; }
    if (viaje.fase === 'fin' && viaje.parado > FINAL.ojos + 0.8) { const f = 0.5 + 0.5 * Math.sin((viaje.parado - FINAL.ojos) * 1.3 - 1.8); return [golpe = c.clone().add(vR.set(4.6 - 1.6 * f, -0.2, -8 - 6 * f)), 1]; } return [null, 0];
  }
  function pon(dt, fuera = false) { // coloca a quien va dentro y todo lo que se mueve
    const p = viaje.p, pantalla = !fuera && !renderer.xr.isPresenting; if (pantalla && dt > 0) { vuelo.actualiza(dt, viaje, MODO[viaje.modo].ritmo, calmado.matches); camara.position.y = NORMAL + vuelo.golpe; camara.fov = fov() + vuelo.ancho; camara.updateProjectionMatrix(); } jugador.situa(p, pantalla ? vuelo.q : null); canica.actualiza(dt, viaje.v, p.rumbo, fuera); timon.empujan.forEach((d, i) => canica.huella(i, renderer.xr.isPresenting && viaje.fase === 'rueda' ? d : null, dt)); U.uVel.value = viaje.v; vO.copy(jugador.ojo); polvo.uOjo.value.copy(vO); polvo.uAlto.value = renderer.xr.isPresenting ? 1900 : renderer.domElement.height;
    if (viaje.s < 330 || viaje.s > META.llega - 170) { gato.grupo.visible = true; const [q, k] = garra(); if (gato.bajo) gato.asoma = suave(FINAL.ojos - 0.9, FINAL.ojos + 0.3, viaje.fase === 'fin' ? viaje.parado : 0); gato.actualiza(dt, t, vO, q, k); if (gato.bajo && gato.asoma < 0.01) gato.grupo.visible = false; } else gato.grupo.visible = false;
    perdida.visible = viaje.s > META.llega - 170; if (viaje.s > DOMINO && viaje.fase === 'rueda') domino.cae(); const f = domino.actualiza(dt); if (f) suena((s) => s.ficha(domino.t / 4)); otras.actualiza(dt, (i) => { suena((s) => s.clac(14, (i % 5 - 2) * 0.3, i % 7)); manos.vibran(0.3, 25); });
  }
  function mundo(dt) { t += dt; U.uT.value = t; if (jugando) viaje.actualiza(dt, pide); pon(dt); }
  /** La lámpara de cada cuarto. Sólo hay una encendida para el sombreador: se apaga, se muda y se enciende por el camino. */
  const LAMPARAS = [[-60, 24, 452, 6], [-560, -40, 398, -224], [-1070, -32, 432, -900], [-1600, 4, 160, -1510], [-9999, -176, 172, -1790]];
  function luces(dt) { const L = U.uLampara.value, q = LAMPARAS.find((l) => viaje.p.z > l[0]), aqui = L.x === q[1] && L.z === q[3]; L.w = acota(L.w + (aqui ? dt : -dt) * 2); if (!aqui && L.w === 0) L.set(q[1], q[2], q[3], 0); }
  const sig = new Siguiente({ yo: 'canica', padre: jugador.montura, renderer, lleva: () => viaje.modo, vibra: vibraMandos(manos), sonido: () => [sonido?.sale.gain, 0.85], alIr: () => { jugador.velo.hacia(1, 0.5); sonido?.sale.gain.setTargetAtTime(0, sonido.ctx.currentTime, 0.12); return new Promise((r) => setTimeout(r, 550)); } });
  const aMano = () => manos.lados.flatMap((L) => { if (!L.viva) return []; if (!L.fuente.hand) return aMandos({ lados: [L] }); const otra = manos.lados.find((o) => o !== L && o.viva && o.fuente.hand), m = deMano(L.fuente.handedness, L.dedos, otra?.dedos, camara); return m ? [m] : []; });

  const vista = { portada: true }; function pinta() {
    if (vista.portada && !renderer.xr.isPresenting) { // la canica en lo alto de la estantería, y el gato pensándoselo
      viaje.fase = 'espera'; viaje.t = 0; viaje.s = META.sale; viaje.v = 0; viaje.psi = 0.03 * Math.sin(t * 0.9); viaje.actualiza(0); jugador.rig.position.set(0, 0, 0); const k = Math.min(1, camara.aspect / 1.5), r = 1 + (1 - k) * 1.5; camara.position.set(5.2 * r + 0.4 * Math.sin(t * 0.2), 2.6 + (1 - k) * 3.5, 6.2 * r); pon(1 / 60, true); camara.lookAt(viaje.p.x - 18 * k - 2, viaje.p.y + 5.2 - (1 - k) * 17, viaje.p.z - 6); jugador.montura.updateMatrixWorld(true);
    } renderer.info.reset(); renderer.render(escena, camara);
  }
  const fov = () => (camara.aspect < 1 ? 88 : 78), encaja = () => { if (renderer.xr.isPresenting) return; renderer.setSize(innerWidth, innerHeight, false); camara.aspect = innerWidth / innerHeight; camara.fov = fov(); camara.updateProjectionMatrix(); }; addEventListener('resize', encaja); encaja(); jugador.velo.hacia(0, 1);
  let gat = false; const bucle = (ahora) => {
    const ms = ant ? ahora - ant : 14; ant = ahora; const c0 = performance.now(), real = Math.min(0.05, ms / 1000), enVR = renderer.xr.isPresenting, M = MODO[viaje.modo]; let dt = real; if (!enVR && (vuelve > 0 || (viaje.fase === 'rueda' && escritorio.quieto > 2.5))) { /* al rato de soltar el ratón, la vista vuelve al frente */ vuelve -= real; const k = 1 - Math.exp(-real * 3.5); camara.rotation.x += (-0.12 - camara.rotation.x) * k; camara.rotation.y -= camara.rotation.y * k; }
    manos.actualiza(); luces(real); const cierra = Math.max((enVR ? 1 : 0.35) * M.vineta * suave(5, 26, viaje.v * M.ritmo), enVR && viaje.tipo === 'embudo' ? 0.75 : 0, sig.tira * suave(2, 10, viaje.v)); jugador.actualiza(real, manos, viaje.fase === 'rueda' ? cierra : 0); pide = enVR ? timon.mide(real, jugador, manos, jugador.montura) : escritorio.lado(real);
    const mm = enVR ? aMano() : []; if (enVR && jugando && jugador.pendiente <= 0) { if (viaje.listo) sig.saca({ cabeza: jugador.cabeza, frente: jugador.frente, fin: true, sinMandos: manos.lados.some((L) => L.fuente?.hand) }); sig.actualiza(real, mm, jugador.cabeza, jugador.frente); }
    dt = sig.frena(real, enVR); const elige = sig.abierto && !sig.fin; if (elige) { pide = 0; timon.empujan.fill(null); } // echarse a coger un objeto no lleva la canica
    const g = manos.aprieta(); if (g && !gat && enVR && !elige && !mm.some((m) => m.aprieta && sig.ocupa(m.id, 0.12))) accion(); gat = g; if (jugador.pendiente > 0) { pinta(); return; } if (vista.portada) { t += dt; U.uT.value = t; } else mundo(dt);
    suena((s) => s.actualiza(dt, viaje.v, viaje.fase === 'rueda' ? viaje.tipo : 'madera', enVR ? -Math.cos(viaje.p.rumbo) : -0.6 * Math.cos(vuelo.gira), hondura(viaje.s), gato.grupo.visible ? (gato.bajo ? 0.5 * gato.asoma : 0.75 * (1 - suave(0, 70, viaje.s - META.sale))) : 0, gato.bajo ? 0 : -0.6, viaje.lugar === 'bajo el sofá')); pinta(); medidor?.cuadro(ms, performance.now() - c0);
  };

  // ---- entrar, repetir y salir ----
  function reinicia() { sig.guarda(true); viaje.reinicia(); vuelo.reinicia(); otras.reinicia(); domino.reinicia(); riel.apaga(); gato.sentado(); golpe = null; if (Q.has('s')) salta(num('s', 0)); pon(0); }
  /** Al metro q del recorrido, ya en marcha (para probar). */
  function salta(q) { const al = viaje.al; viaje.al = () => {}; if (viaje.fase === 'espera') { viaje.t = 99; viaje.actualiza(0); } while (viaje.fase === 'rueda' && viaje.s < Math.min(q, META.llega - 0.05)) { viaje.actualiza(1 / 60); if (viaje.s > q - 60) vuelo.actualiza(1 / 60, viaje, MODO[viaje.modo].ritmo, calmado.matches); } viaje.al = al; if (viaje.lugar === 'bajo el sofá') gato.tumbado(); }
  function accion() { if (viaje.fase === 'espera') viaje.adelanta(); else if (viaje.listo) { suena((s) => s.toque(1.2, 0)); jugador.velo.a = 1; jugador.velo.hacia(0, 1.0); reinicia(); } }
  function oido() { sonido ??= new Sonido(new AudioContext({ latencyHint: 'interactive' })); sonido.ctx.resume(); }
  function empieza(modo) { viaje.modo = MODO[modo] ? modo : 'tope'; reinicia(); jugando = true; vista.portada = false; }
  function enPantalla(modo) { oido(); jugador.coloca(); if (!Q.has('s')) camara.rotation.set(0.20, 0.52, 0, 'YXZ'); // al gato, que en una pantalla no se le busca con la cabeza
    empieza(modo); escritorio.activo = true; jugador.velo.a = 1; jugador.velo.hacia(0, 1.2); $('#portada').hidden = true; document.body.classList.add('dentro'); lienzo.focus(); }
  function aPortada() { sonido?.ctx.suspend(); jugando = false; escritorio.activo = false; vista.portada = true; reinicia(); $('#portada').hidden = false; document.body.classList.remove('dentro'); jugador.coloca(); encaja(); }
  let entrando = false; async function enGafas(modo) {
    if (entrando) return; entrando = true; aviso(''); oido();
    try { const s = await navigator.xr.requestSession('immersive-vr', { requiredFeatures: ['local-floor'], optionalFeatures: ['hand-tracking', 'layers'] }); s.addEventListener('end', aPortada); s.addEventListener('visibilitychange', () => (s.visibilityState === 'hidden' ? sonido.ctx.suspend() : sonido.ctx.resume())); await renderer.xr.setSession(s); empieza(modo); if ([...(s.supportedFrameRates ?? [])].includes(72)) s.updateTargetFrameRate(72).catch(() => {}); $('#portada').hidden = true; s.addEventListener('select', () => sonido.ctx.resume()); return true; }
    catch (e) { console.warn(e); sonido?.ctx.suspend(); aviso(`No se ha podido entrar en las gafas: ${e.message}`); return false; } finally { entrando = false; }
  }
  document.addEventListener('visibilitychange', () => { if (jugando && !renderer.xr.isPresenting) document.hidden ? sonido?.ctx.suspend() : sonido?.ctx.resume(); });
  lienzo.addEventListener('click', () => { if (escritorio.activo && !escritorio.arrastro) accion(); }); $('#salir').addEventListener('click', aPortada); $('#suena').addEventListener('click', () => { if (sonido) { sonido.con = !sonido.con; $('#suena').setAttribute('aria-pressed', sonido.con); sonido.sale.gain.setTargetAtTime(sonido.con ? 0.85 : 0, sonido.ctx.currentTime, 0.05); } });
  addEventListener('keydown', (e) => { if (!escritorio.activo || e.repeat || e.ctrlKey || e.metaKey) return; if (e.code === 'Escape') aPortada(); else if (e.target.closest?.('button')) return; else if (e.code === 'Space' || e.code === 'Enter') accion(); else if (e.code === 'KeyR') reinicia(); else if (e.code === 'KeyM') $('#suena').click(); });
  const hayVR = !!navigator.xr && await navigator.xr.isSessionSupported('immersive-vr').catch(() => false); document.body.dataset.vr = hayVR ? 'si' : isSecureContext ? 'no' : 'inseguro';
  { // todo pasa una vez por la tarjeta antes de empezar: lo que sale por primera vez en marcha daría un tirón
    const L = [], gl = renderer.getContext(), uno = new Uint8Array(4); escena.add(manos.mallas.left, manos.mallas.right); escena.traverse((o) => { L.push([o, o.visible, o.frustumCulled]); o.visible = true; o.frustumCulled = false; }); await renderer.compileAsync(escena, camara); renderer.render(escena, camara); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, uno); for (const [o, v, c] of L) { o.visible = v; o.frustumCulled = c; } escena.remove(manos.mallas.left, manos.mallas.right); jugador.coloca(); reinicia();
  }
  renderer.setAnimationLoop(bucle);
  for (const b of document.querySelectorAll('[data-modo]')) { b.disabled = false; b.addEventListener('click', () => (hayVR ? enGafas : enPantalla)(b.dataset.modo)); } $('#sin-gafas').hidden = !hayVR; $('#sin-gafas').addEventListener('click', () => enPantalla('tope')); document.body.classList.add('listo'); if (Q.has('modo')) enPantalla(Q.get('modo'));
  if (hayVR) { const v = await viene('canica'); if (v && !await enGafas(v.ritmo ?? 'calma')) { aviso(''); botonSeguir(() => enGafas(v.ritmo ?? 'calma')); } }
  window.__canica = { THREE, renderer, escena, camara, jugador, vuelo, manos, timon, sig, viaje, gato, otras, domino, riel, canica, casa, U, vista, salta, reinicia, empieza, enPantalla, accion, mundo, pon, pinta, en, bucle, get sonido() { return sonido; }, get pide() { return pide; }, set pide(x) { pide = x; }, listo: true };
}
arranca().catch((e) => { console.error(e); aviso(/webgl/i.test(e.message) ? 'Este navegador no puede usar WebGL2, y sin él la canica no rueda.' : `Algo ha fallado al preparar la casa: ${e.message}`); });
