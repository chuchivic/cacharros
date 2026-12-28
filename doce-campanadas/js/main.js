// Parámetros de la URL: ?fps medidor · ?modo=tope|calma empieza en pantalla · ?u=12 empieza en ese segundo de vuelo (para probar)
// · ?musica=0 sin música (las campanas siguen) · ?escala=0.8 resolución en las gafas
import * as THREE from 'three';
import { U, ruido, boveda } from './mundo.js';
import { ciudad, suelo } from './ciudad.js';
import { calles, Tele, Esfera } from './calle.js';
import { salon, azotea, mesa } from './hogar.js';
import { silla, Manos, COHETE, MECHA, mecha } from './silla.js';
import { Vuelo, CADENCIA } from './particulas.js';
import { Viaje } from './viaje.js';
import { Jugador, Escritorio } from './jugador.js';
import { MODO, GUION, REVIENTA, LLEGA, SUBIDA, suave } from './ritmo.js';
import { morro, punto, AZOTEA } from './pista.js';
import { CASA, dS0, dS1 } from './plano.js';
import { Sonido } from './sonido.js';
import { Medidor } from './fps.js';
import { Siguiente, viene, botonSeguir, aMandos, vibraMandos } from '../../virtual/siguiente.js';

const Q = new URLSearchParams(location.search), $ = (s) => document.querySelector(s), num = (k, d) => (Q.has(k) && Number.isFinite(parseFloat(Q.get(k))) ? parseFloat(Q.get(k)) : d), aviso = (x) => { $('#aviso').textContent = x; };
const ORDINAL = ['', 'Primera', 'Segunda', 'Tercera', 'Cuarta', 'Quinta', 'Sexta', 'Séptima', 'Octava', 'Novena', 'Décima', 'Undécima', 'Duodécima'];

async function arranca() {
  const lienzo = $('#vista'), renderer = new THREE.WebGLRenderer({ canvas: lienzo, antialias: true, powerPreference: 'high-performance' }); renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5)); renderer.xr.enabled = true; renderer.xr.setReferenceSpaceType('local-floor'); renderer.xr.setFoveation(1); renderer.xr.setFramebufferScaleFactor(num('escala', 1)); renderer.info.autoReset = false;
  lienzo.addEventListener('webglcontextlost', (e) => { e.preventDefault(); aviso('Se ha perdido la tarjeta gráfica. Recarga la página.'); });
  await Promise.all([700, 500].map((p) => document.fonts.load(`${p} 40px "Barlow Condensed"`))).catch(() => {}); U.tRuido.value = ruido();
  const escena = new THREE.Scene(), camara = new THREE.PerspectiveCamera(78, 1, 0.07, 9000), jugador = new Jugador(renderer, camara), manos = new Manos(renderer, jugador.rig), escritorio = new Escritorio(lienzo, jugador), tele = new Tele(), esfera = new Esfera();
  const calle = calles(tele, esfera), casa = salon(tele), tejado = azotea(), familia = mesa(), S = silla(), cordel = mecha(), vuelo = new Vuelo(), viaje = new Viaje(), medidor = Q.has('fps') ? new Medidor(renderer, manos) : null; familia.grupo.position.x = CASA.x; tejado.add(cordel.malla);
  escena.add(boveda(), ciudad(), suelo(), calle.grupo, casa, tejado, familia.grupo, vuelo.grupo, jugador.montura, jugador.velo.negro); jugador.montura.add(S.grupo);

  let t = 0, ant = 0, sonido = null, jugando = false, V = [0, 0, 0], fuerza = 0, brinda = 0, lejano = 0, tuva = 9; const suena = (fn) => { if (sonido?.ctx.state === 'running') fn(sonido); }, cola = new THREE.Vector3(), sopla = new THREE.Vector3(), boca = new THREE.Vector3(), q = new THREE.Vector3();
  const TACTO = { cuarto: [0.2, 40], mecha: [0.15, 60], sale: [0.8, 320], uva: [0.45, 45], salon: [0.5, 70], revienta: [1, 420], mesa: [0.5, 90], brindis: [0.35, 50] };
  viaje.al = (que, d) => {
    suena((s) => s.pasa(que, d, viaje)); if (que === 'campanada') manos.vibran(0.55 + 0.035 * d, 150); else if (TACTO[que]) manos.vibran(...TACTO[que]);
    if (que === 'cuarto') tele.pon('Cuartos', 'Todavía no, que son los cuartos'); if (que === 'campanada') { esfera.pon(0); tele.pon(String(d), `${ORDINAL[d]} campanada`, d); boquilla(); vuelo.puñado(cola, t, V, 46); }
    if (que === 'revienta') { vuelo.revienta(viaje.p, viaje.uvas, t); jugador.velo.destello(); S.cohete.visible = false; } if (que === 'uva') tuva = 0; if (que === 'mesa') tele.pon('2027', 'Feliz año');
  };
  /** Dónde está la cola del cohete y hacia dónde sopla. */
  function boquilla() { const a = S.cohete.rotation.x; sopla.set(0, -Math.sin(a), Math.cos(a)); cola.set(COHETE.x, COHETE.y, COHETE.z).addScaledVector(sopla, 0.74).add(jugador.montura.position); }
  function mundo(dt) {
    t += dt; U.uT.value = t; const x0 = viaje.p.x, y0 = viaje.p.y, z0 = viaje.p.z, p = jugando ? viaje.actualiza(dt) : viaje.p; if (dt > 0) V = [(p.x - x0) / dt, (p.y - y0) / dt, (p.z - z0) / dt];
    U.uMov.value.set(viaje.vz, viaje.vy); U.uJugador.value.set(p.x, p.y, p.z); if (jugando) U.uFrente.value = viaje.frente; U.uFiesta.value = Math.min(1, U.uFrente.value / 1500); jugador.situa(p);
    // el cohete sigue la marcha y cabecea despacio; la silla, no
    const vuela = viaje.fase === 'vuelo', c = viaje.u - REVIENTA, wob = vuela ? 1 : 0; S.cohete.rotation.set(morro(viaje.u) + 0.03 * wob * Math.sin(t * 5.1), 0.045 * wob * Math.sin(t * 3.7), 0.06 * wob * Math.sin(t * 2.9)); boquilla();
    fuerza += ((vuela ? 1 : 0) - fuerza) * Math.min(1, dt * (vuela ? 4 : 12)); if (vuela) vuelo.chorro(dt, t, cola, sopla, V, 0.6 + 0.7 * suave(1.2, 0, t - tGolpe()));
    const m = cordel.u; m.value = viaje.fase === 'azotea' ? viaje.mecha : 1.1; cordel.malla.visible = m.value < 1.05; if (viaje.fase === 'azotea' && viaje.mecha > 0) { MECHA.getPointAt(Math.min(1, viaje.mecha), q); q.y += AZOTEA; if (Math.random() < dt * 60) vuelo.puñado(q, t, [0, 0.6, 0], 1, [1, 0.7, 0.25], 2.4); }
    // la luz del fuego: la mecha, el cohete, el reventón y, al caer, lo que queda de él
    const e = c > 0 ? 11 * suave(0, 0.12, c) * suave(5, 0, c) + 2.5 * suave(16, 4, c) : 0; U.uChispa.value = viaje.fase === 'azotea' ? 0.9 * suave(0, 0.05, viaje.mecha) : c > 0 ? e : fuerza * (4.2 + 0.35 * Math.sin(t * 5)); if (viaje.fase === 'azotea') U.uCohete.value.copy(q); else if (c > 0) U.uCohete.value.set(p.x, p.y + 2.2, p.z - 1); else U.uCohete.value.copy(cola);
    if (viaje.fase === 'caida' && c < 11 && Math.random() < dt * 34 * suave(11, 6, c)) vuelo.puñado(q.set(p.x + (Math.random() - 0.5) * 0.7, p.y + 0.1, p.z + (Math.random() - 0.5) * 0.5), t, [V[0], V[1] + 2.0, V[2]], 1, [1, 0.7, 0.28], 1.2);
    // uvas
    boca.copy(jugador.cabeza); const f = jugador.frente; boca.x += f.x * 0.08; boca.y += f.y * 0.08 - 0.09; boca.z += f.z * 0.08; if (jugando && jugador.enVR && !sig.abierto) { const L = manos.aLaBoca(boca, viaje.pendientes); if (L) { come(); manos.vibra(L, 0.8, 60); } } else if (!jugador.enVR) manos.uva.left.visible = viaje.pendientes > 0; S.uvas.count = 12 - viaje.uvas; S.uvas.visible = S.uvas.count > 0;
    tuva += dt; S.suelta.visible = !jugador.enVR && tuva < 0.28; if (S.suelta.visible) { const k = tuva / 0.28; S.suelta.position.set(-0.335 * (1 - k), 0.72 + 0.36 * k + 0.12 * Math.sin(k * 3), -0.2 - 0.35 * Math.sin(k * 2.6)); }
    vuelo.actualiza(dt, t, viaje, V); if (t > lejano && vuelo.fuegos.malla.visible && t > vuelo.fuegos.u.uDesde.value) { lejano = t + CADENCIA; suena((s) => s.pasa('lejano', 0, viaje)); }
    const meta = viaje.fase === 'mesa' ? 0.25 + 0.75 * suave(0.9, 1.6, viaje.sentado) * suave(4.6, 3.0, viaje.sentado) : 0; brinda += (meta - brinda) * Math.min(1, dt * 6); familia.uBrindis.value = brinda;
    const d = p.d; calle.mira(d, p.y); casa.visible = d > 40 && d < dS1 + 3; tejado.visible = d < 60; familia.grupo.visible = viaje.u > REVIENTA + 4;
    const h = viaje.hora, n = Math.floor(h), s = ((n % 86400) + 86400) % 86400, dd = (x) => String(x).padStart(2, '0'), fin = viaje.acabado; manos.reloj.pon(`${dd(Math.floor(s / 3600))}:${dd(Math.floor(s / 60) % 60)}:${dd(s % 60)}`, fin ? 'OTRA' : String(Math.round(viaje.v * 3.6 / 2) * 2), fin ? (jugador.enVR ? 'pulsa el gatillo' : 'pulsa Espacio') : 'km/h');
  }
  const tGolpe = () => t - (viaje.t - viaje.sonada), come = () => viaje.come();
  const sig = new Siguiente({ yo: 'doce-campanadas', padre: jugador.montura, renderer, lleva: () => viaje.modo, vibra: vibraMandos(manos), sonido: () => [sonido?.sale.gain, 0.8], alIr: () => { jugador.velo.hacia(1, 0.5); sonido?.sale.gain.setTargetAtTime(0, sonido.ctx.currentTime, 0.12); return new Promise((r) => setTimeout(r, 550)); } });
  const vista = { portada: true }; function pinta() {
    const enP = vista.portada && !renderer.xr.isPresenting; S.grupo.visible = !enP; manos.mallas.left.visible = !enP;
    if (enP) { const p = punto(16.1), a = Math.sin(t * 0.12); jugador.montura.position.set(0, 0, 0); jugador.rig.position.set(0, 0, 0); jugador.rig.rotation.set(0, 0, 0); camara.position.set(p.x - 6 + a, 13.5, p.z + 46); camara.lookAt(p.x - 13, 9.5, p.z - 60); jugador.montura.updateMatrixWorld(true); U.uJugador.value.set(p.x, 3, p.z + 30); U.uFrente.value = 6000; U.uFiesta.value = 0.5; U.uChispa.value = 0; calle.mira(p.d, 60); casa.visible = tejado.visible = familia.grupo.visible = false; vuelo.fuegos.malla.visible = true; if (vuelo.fuegos.u.uDesde.value > 1e8) vuelo.fuegos.u.uDesde.value = t - 9; vuelo.fuegos.u.uSitio.value.set(p.x - 40, -40, p.z + 130); }
    renderer.info.reset(); renderer.render(escena, camara);
  }
  const encaja = () => { if (renderer.xr.isPresenting) return; renderer.setSize(innerWidth, innerHeight, false); camara.aspect = innerWidth / innerHeight; camara.fov = camara.aspect < 1 ? 88 : 78; camara.updateProjectionMatrix(); }; addEventListener('resize', encaja); encaja(); jugador.velo.hacia(0, 1);
  let gat = false; renderer.setAnimationLoop((ahora) => {
    const ms = ant ? ahora - ant : 14; ant = ahora; const c0 = performance.now(), real = Math.min(0.05, ms / 1000); let dt = real; manos.actualiza(); jugador.actualiza(real, manos, Math.max(MODO[viaje.modo].viñeta * (viaje.fase === 'vuelo' ? 1 : 0.45), sig.tira) * suave(3, 14, viaje.v));
    if (renderer.xr.isPresenting && jugando && jugador.pendiente <= 0) { if (viaje.acabado) sig.saca({ cabeza: jugador.cabeza, frente: jugador.frente, fin: true }); sig.actualiza(real, aMandos(manos), jugador.cabeza, jugador.frente); }
    dt = sig.frena(real, renderer.xr.isPresenting); const elige = sig.abierto && !sig.fin;
    const g = manos.boton(0); if (g && !gat && renderer.xr.isPresenting && viaje.acabado && !sig.suyo(manos)) repite(); gat = g; if (jugador.pendiente > 0) { pinta(); return; } mundo(dt); suena((s) => s.actualiza(dt, viaje, jugador.frente.x)); pinta(); medidor?.cuadro(ms, performance.now() - c0);
  });

  // ---- entrar, repetir y salir ----
  function reinicia() { sig.guarda(true); viaje.reinicia(); esfera.pon(-1); tele.pon('23:59', 'Preparen las uvas'); vuelo.vacia(); vuelo.fuegos.u.uSitio.value.set(CASA.x, 0, -CASA.d); S.cohete.visible = true; fuerza = brinda = 0; if (Q.has('u')) salta(num('u', 0)); jugador.situa(viaje.p); }
  /** Lleva el viaje hasta el segundo de vuelo u, sin sonido ni vibración. uvas: cuántas se han comido. */
  function salta(u, uvas = 12) { const al = viaje.al; viaje.al = (q, d) => { if (q === 'campanada') { esfera.pon(0); tele.pon(String(d), `${ORDINAL[d]} campanada`, d); if (viaje.uvas < uvas) viaje.uvas++; } if (q === 'revienta') al(q, d); }; while (viaje.u < Math.min(u, LLEGA) && viaje.fase !== 'mesa') viaje.actualiza(1 / 60); viaje.al = al; jugador.situa(viaje.p); }
  function repite() { jugador.velo.a = 1; jugador.velo.hacia(0, 1.4); reinicia(); }
  function oido() { sonido ??= new Sonido(new AudioContext({ latencyHint: 'interactive' }), { musica: Q.get('musica') !== '0' }); sonido.ctx.resume(); }
  function empieza(modo) { viaje.modo = MODO[modo] ? modo : 'tope'; reinicia(); jugando = true; vista.portada = false; }
  function manoEnPantalla(si) { const m = manos.mallas.left; if (si) { m.position.set(-0.30, 0.80, -0.50); m.rotation.set(0, Math.PI / 2, 0); m.rotateX(-1.25 + Math.PI); jugador.montura.add(m); } else jugador.montura.remove(m); } // sin gafas, el antebrazo enseña el reloj
  function enPantalla(modo) { oido(); jugador.coloca(); empieza(modo); escritorio.activo = true; manoEnPantalla(true); jugador.velo.a = 1; jugador.velo.hacia(0, 1.2); $('#portada').hidden = true; document.body.classList.add('dentro'); lienzo.focus(); }
  function aPortada() { sig.guarda(true); sonido?.ctx.suspend(); jugando = false; escritorio.activo = false; manoEnPantalla(false); vista.portada = true; reinicia(); $('#portada').hidden = false; document.body.classList.remove('dentro'); jugador.coloca(); encaja(); }
  let entrando = false; async function enGafas(modo) {
    if (entrando) return; entrando = true; aviso(''); oido();
    try { const s = await navigator.xr.requestSession('immersive-vr', { requiredFeatures: ['local-floor'], optionalFeatures: ['layers'] }); s.addEventListener('end', aPortada); s.addEventListener('visibilitychange', () => (s.visibilityState === 'hidden' ? sonido.ctx.suspend() : sonido.ctx.resume())); await renderer.xr.setSession(s); empieza(modo); if ([...(s.supportedFrameRates ?? [])].includes(72)) s.updateTargetFrameRate(72).catch(() => {}); $('#portada').hidden = true; s.addEventListener('select', () => sonido.ctx.resume()); return true; }
    catch (e) { console.warn(e); sonido?.ctx.suspend(); aviso(`No se ha podido entrar en las gafas: ${e.message}`); return false; } finally { entrando = false; }
  }
  const accion = () => { if (viaje.acabado) repite(); else come(); }; escritorio.toque = accion;
  document.addEventListener('visibilitychange', () => { if (jugando && !renderer.xr.isPresenting) document.hidden ? sonido?.ctx.suspend() : sonido?.ctx.resume(); });
  addEventListener('keydown', (e) => { if (!escritorio.activo || e.repeat || e.ctrlKey || e.metaKey) return; if (e.code === 'Escape') aPortada(); else if (e.code === 'Space' || e.code === 'Enter') { e.preventDefault(); accion(); } else if (e.code === 'KeyR') repite(); else if (e.code === 'KeyM' && sonido) sonido.con = !sonido.con; });
  const hayVR = !!navigator.xr && await navigator.xr.isSessionSupported('immersive-vr').catch(() => false); document.body.dataset.vr = hayVR ? 'si' : isSecureContext ? 'no' : 'inseguro'; await renderer.compileAsync(escena, camara);
  { // todo pasa una vez por la tarjeta antes de empezar: lo que saliera por primera vez a medio vuelo daría un tirón
    const L = []; escena.add(manos.mallas.left, manos.mallas.right); escena.traverse((o) => { L.push([o, o.visible, o.frustumCulled]); o.visible = true; o.frustumCulled = false; }); renderer.render(escena, camara); for (const [o, v, c] of L) { o.visible = v; o.frustumCulled = c; } escena.remove(manos.mallas.left, manos.mallas.right);
  }
  for (const b of document.querySelectorAll('[data-modo]')) { b.disabled = false; b.addEventListener('click', () => (hayVR ? enGafas : enPantalla)(b.dataset.modo)); } $('#sin-gafas').hidden = !hayVR; $('#sin-gafas').addEventListener('click', () => enPantalla('tope')); document.body.classList.add('listo'); if (Q.has('modo')) enPantalla(Q.get('modo'));
  if (hayVR) { const v = await viene('doce-campanadas'); if (v && !await enGafas(v.ritmo ?? 'calma')) { aviso(''); botonSeguir(() => enGafas(v.ritmo ?? 'calma')); } }
  window.__doce = { THREE, renderer, escena, camara, jugador, manos, sig, viaje, vuelo, silla: S, U, vista, salta, reinicia, empieza, mundo, pinta, manoEnPantalla, come, get sonido() { return sonido; }, listo: true };
}
arranca().catch((e) => { console.error(e); aviso(/webgl/i.test(e.message) ? 'Este navegador no puede usar WebGL2, y sin él no hay ciudad.' : `Algo ha fallado al preparar la ciudad: ${e.message}`); });
