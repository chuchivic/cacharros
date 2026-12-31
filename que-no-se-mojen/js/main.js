// Que no se mojen: eres un gigante, llueve sobre un pueblo diminuto y tu mano es el techo.
// Parámetros: ?ver entra directamente en pantalla · ?t=140 empieza en ese segundo · ?fps medidor · ?escala=0.8 resolución en las gafas
import * as THREE from 'three';
import { U, cielo, texturas } from './luz.js';
import { Techo, Piso } from './techo.js';
import { Pueblo } from './pueblo.js';
import { Mano } from './mano.js';
import { Lluvia } from './lluvia.js';
import { Vecinos } from './vecinos.js';
import { Figuras } from './figuras.js';
import { Guion } from './guion.js';
import { Sonido } from './sonido.js';
import { Gafas, Pantalla } from './entrada.js';
import { Medidor } from './fps.js';
import { Siguiente, viene, botonSeguir } from '../../virtual/siguiente.js';

const Q = new URLSearchParams(location.search), $ = (s) => document.querySelector(s), V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), lim = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), aviso = (x) => { $('#aviso').textContent = x; };
const MESA = [0.45, 0.8], DE_PIE = 1.42; // m: lo más baja y lo más alta que se pone la mesa; a partir de qué altura de ojos se entiende que se ha entrado de pie

async function arranca() {
  const lienzo = $('#vista'), r = new THREE.WebGLRenderer({ canvas: lienzo, antialias: true, powerPreference: 'high-performance' }); r.setPixelRatio(Math.min(devicePixelRatio, 2)); r.xr.enabled = true; r.xr.setReferenceSpaceType('local-floor'); r.xr.setFoveation(1); r.xr.setFramebufferScaleFactor(parseFloat(Q.get('escala')) || 1);
  lienzo.addEventListener('webglcontextlost', (e) => { e.preventDefault(); aviso('Se ha perdido la tarjeta gráfica. Recarga la página.'); });
  const escena = new THREE.Scene(), camara = new THREE.PerspectiveCamera(42, 1, 0.03, 60), puesto = new THREE.Group(); escena.add(puesto); let sonido = null, oye = true, son = null;
  const techo = new Techo(), piso = new Piso(); texturas(techo, piso); const pueblo = new Pueblo(), manos = [new Mano(true, 0), new Mano(false, 1)], gafas = new Gafas(r, escena, puesto), pantalla = new Pantalla(lienzo, camara), suena = (f) => { if (sonido?.ctx.state === 'running') f(sonido); };
  const TACTO = { hop: [0.35, 40], monta: [0.6, 45], pasito: [0.13, 12], agarra: [0.5, 90], flota: [0.3, 40], abrazo: [0.7, 260], toalla: [0.3, 60] };
  const vecinos = new Vecinos(techo, pueblo, (que, v) => { suena((s) => s.suceso(que, v)); const t = TACTO[que]; if (t && v.mano) gafas.vibra(v.mano.lado, ...t); }), figuras = new Figuras(vecinos.lista), guion = new Guion(vecinos), lluvia = new Lluvia(techo, piso, (i, x, z) => manos[i].recibe(x, z));
  puesto.add(pueblo.grupo, figuras.grupo, lluvia.gotas, lluvia.gotitas, ...manos.map((m) => m.grupo));
  const velo = new THREE.Mesh(new THREE.SphereGeometry(0.2, 16, 12), new THREE.MeshBasicMaterial({ color: 0x1a2229, side: THREE.BackSide, transparent: true, opacity: 0, depthTest: false, depthWrite: false })); velo.renderOrder = 99; velo.frustumCulled = false; velo.visible = false; velo.hacia = 0; escena.add(velo);
  const sig = new Siguiente({ yo: 'que-no-se-mojen', padre: escena, renderer: r, vibra: (h, f, ms) => gafas.vibra(h, f, ms), sonido: () => [son?.gain, oye ? 0.9 : 0], alIr: () => { velo.hacia = 1; son?.gain.setTargetAtTime(0, sonido.ctx.currentTime, 0.12); return new Promise((ok) => setTimeout(ok, 550)); } });

  let t = 0, ant = 0, jugando = false, centrar = 0, alColocar = 0, sentada = 0, botonA = false, tVibra = 0; const ojos = V(0, 0.5, 0.46), frente = V(0, 0, -1), ojo = V(), ojoL = V(), inv = new THREE.Matrix4(), oido = { x: 0, z: 0, fx: 0, fz: -1 };

  // ---- la mesa, delante de quien mira y a su altura; igual que en Remolino ----
  function coloca() { const c = r.xr.getCamera(), p = V().setFromMatrixPosition(c.matrixWorld); alColocar = p.y; sentada = 0; const d = V(0, 0, -1).transformDirection(c.matrixWorld); if (Math.hypot(d.x, d.z) < 0.2) d.set(0, 1, 0).transformDirection(c.matrixWorld); d.y = 0; d.normalize(); puesto.position.set(p.x + d.x * 0.41, lim(p.y - 0.46, ...MESA), p.z + d.z * 0.41); puesto.rotation.y = Math.atan2(-d.x, -d.z); puesto.updateMatrixWorld(true); for (const m of manos) m.salta(); velo.material.opacity = 1; velo.hacia = 0; }
  function siSeSienta(dt) { if (centrar || alColocar < DE_PIE) { sentada = 0; return; } sentada = r.xr.getCamera().matrixWorld.elements[13] < Math.min(DE_PIE, alColocar - 0.2) ? sentada + dt : 0; if (sentada > 0.8) coloca(); }

  function mundo(dt, real, F) {
    t += dt; U.uT.value = t; techo.limpia(); for (const m of manos) { m.actualiza(real, F[m.lado]); m.calca(techo); } if (dt <= 0) return;
    if (guion.actualiza(dt)) { guion.otra(); vecinos.otra(); } cielo(guion.gris, guion.oro); U.uLluvia.value = guion.lluvia; U.uMedia.value = lim(piso.media * 1.3); U.uCharco.value = lim(piso.media * 1.15 - 0.25); lluvia.fuerza = guion.lluvia; lluvia.actualiza(dt, manos); if (piso.seca(dt, guion.t > 130 ? 0.045 : 0.17)) U.tPiso.value.needsUpdate = true;
    if (guion.oro > 0.4) for (const m of manos) if (vecinos.secado) m.moja = Math.max(0, m.moja - dt * 0.1);
    vecinos.actualiza(dt, { lluvia: guion.lluvia, fase: guion.fase === 'gracias' ? 'gracias' : 'normal', manos, ojo: ojoL }); figuras.llueve = guion.lluvia > 0.05; figuras.actualiza(dt, t, ojoL); pueblo.actualiza(dt, t, guion.nubes);
    tVibra -= dt; if (lluvia.dadas && tVibra <= 0) { tVibra = 0.07 + Math.random() * 0.06; for (const m of manos) if (m.hay) gafas.vibra(m.lado, 0.07 + 0.1 * Math.random() + 0.25 * m.caudal, 14); }
    const M = manos.filter((m) => m.esta).sort((a, b) => b.a - a.a)[0]; suena((s) => s.actualiza(dt, { lluvia: guion.lluvia, dadas: lluvia.dadas, caudal: Math.max(...manos.map((m) => m.caudal)), oro: guion.oro, secando: vecinos.secando > 0 && !vecinos.secado, mano: M?.palma }, oido));
  }
  const medidor = Q.has('fps') ? new Medidor(r, puesto) : null;
  function encaja() { if (r.xr.isPresenting) return; r.setSize(innerWidth, innerHeight, false); const a = innerWidth / innerHeight; camara.aspect = a; camara.fov = 36; const d = Math.max(0.98, 0.42 / Math.tan(camara.fov * Math.PI / 360) / a * (a < 1 ? 0.94 : 1)), g = a < 1 ? 0.74 : 0.60; puesto.position.set(0, 0, 0); puesto.rotation.y = 0; camara.position.set(0, Math.sin(g) * d, Math.cos(g) * d); const portada = !jugando && a > 1 ? -0.17 : 0; camara.lookAt(portada, a < 1 ? 0.03 : 0.045, -0.05); if (portada) camara.position.x = portada * 0.6; camara.updateProjectionMatrix(); }
  addEventListener('resize', encaja); encaja();

  r.setAnimationLoop((ahora) => {
    const ms = ant ? ahora - ant : 14, real = lim(ms / 1000, 0.001, 0.05), vr = r.xr.isPresenting, c0 = performance.now(); ant = ahora; let F = { left: null, right: null };
    if (vr) { if (centrar > 0 && r.xr.getCamera().matrixWorld.elements[13] !== 0 && --centrar === 0) coloca(); const A = gafas.boton(4); if (A && !botonA) coloca(); botonA = A; siSeSienta(real); const c = r.xr.getCamera(); ojos.setFromMatrixPosition(c.matrixWorld); frente.set(0, 0, -1).transformDirection(c.matrixWorld); if (!sig.tapada) F = gafas.lee(real); if (jugando && !centrar && !sig.tapada) sig.actualiza(real, gafas.paraSiguiente(c), ojos, frente); }
    else { ojos.copy(camara.position); camara.getWorldDirection(frente); }
    puesto.updateMatrixWorld(true); inv.copy(puesto.matrixWorld).invert(); U.uInv.value.copy(inv); ojoL.copy(ojos).applyMatrix4(inv); frente.transformDirection(inv); Object.assign(oido, { x: ojoL.x, z: ojoL.z, fx: frente.x, fz: frente.z }); if (vr) frente.transformDirection(puesto.matrixWorld);
    if (!vr && jugando) { const d = manos[1], p = d.pasajeros[0]; F.right = pantalla.lee(real, inv, p && p.estado === 'montado' ? p : null, d.palma); }
    if (sig.abierto || sig.yendo) F = { left: null, right: null }; // mientras se elige otra experiencia, las manos no tocan el pueblo
    const dt = vr ? sig.frena(real, true) : real; if (jugando && !(vr && centrar > 0)) mundo(dt, real, F); else if (!jugando) portadaViva(real);
    if (techo.cambia) { U.tTecho.value.needsUpdate = true; techo.cambia = false; } velo.position.copy(ojos); velo.material.opacity = lim(velo.material.opacity + (velo.hacia ? real : -real) / 0.5); velo.visible = vr && velo.material.opacity > 0.003; const cpu = performance.now() - c0; r.render(escena, camara); medidor?.cuadro(ms, cpu);
  });
  for (const e of ['sessionstart', 'sessionend']) r.xr.addEventListener(e, () => { for (const m of manos) m.uManga.value = e === 'sessionstart' ? 0 : 0.4; }); for (const m of manos) m.uManga.value = 0.4; // en pantalla el brazo se sale del cuadro
  /** Detrás de la portada: llueve y una mano ya está haciendo de techo. */
  const deMuestra = { P: manos[1].P.map(() => V()), Q: manos[1].Q.map(() => new THREE.Quaternion()) };
  function portadaViva(dt) { pantalla.p.set(0.055 + 0.012 * Math.sin(t * 0.5), 0.125 + 0.004 * Math.sin(t * 0.8), 0.0 + 0.01 * Math.sin(t * 0.37)); pantalla.e.set(0.02, 0.32, 0.03 * Math.sin(t * 0.6)); const f = pantalla.enseña(deMuestra); if (guion.t > 95) guion.t = 70; guion.aguanta = 99; mundo(dt, dt, { left: null, right: f }); }

  // ---- entrar, salir y volver a empezar ----
  function reinicia() { guion.reinicia(); vecinos.reinicia(); pueblo.reinicia(); lluvia.reinicia(); piso.vacia(); piso.media = 0; techo.limpia(); for (const m of manos) m.reinicia(); pantalla.reinicia(); if (sonido) sonido.notas = 0; const s = parseFloat(Q.get('t')); if (s > 0 && jugando) { for (let i = 0; i < s * 30; i++) mundo(1 / 30, 1 / 30, { left: null, right: null }); } }
  function muestra() { jugando = false; pantalla.activo = false; reinicia(); guion.t = 66; vecinos.lista[0].t = 0; for (let i = 0; i < 240; i++) portadaViva(1 / 30); encaja(); }
  function oido0() { if (!sonido) { try { sonido = new Sonido(new AudioContext({ latencyHint: 'interactive' })); son = sonido.sale; } catch { return; } } son.gain.value = oye ? 0.9 : 0; sonido.ctx.resume(); }
  function empieza() { jugando = true; reinicia(); $('#portada').hidden = true; document.body.classList.add('dentro'); }
  function enPantalla() { oido0(); empieza(); pantalla.activo = true; encaja(); lienzo.focus(); }
  function aPortada() { sig.guarda(true); sonido?.ctx.suspend(); velo.hacia = 0; velo.material.opacity = 0; $('#portada').hidden = false; document.body.classList.remove('dentro'); muestra(); setTimeout(encaja); }
  let entrando = false; async function enGafas() {
    if (entrando) return false; entrando = true; aviso(''); oido0(); let s = null;
    try { s = await navigator.xr.requestSession('immersive-vr', { requiredFeatures: ['local-floor'], optionalFeatures: ['hand-tracking', 'layers'] }); s.addEventListener('end', aPortada); s.addEventListener('visibilitychange', () => (s.visibilityState === 'hidden' ? sonido?.ctx.suspend() : sonido?.ctx.resume())); s.addEventListener('selectstart', () => { if (sonido?.ctx.state === 'suspended') sonido.ctx.resume(); });
      sig.guarda(true); empieza(); velo.material.opacity = 1; centrar = 30; await r.xr.setSession(s); r.xr.getReferenceSpace()?.addEventListener('reset', () => { centrar = 10; }); if ([...(s.supportedFrameRates ?? [])].includes(72)) s.updateTargetFrameRate(72).catch(() => {}); return true; }
    catch (e) { console.warn(e); if (s) s.end().catch(() => {}); if (jugando) aPortada(); aviso(`No se ha podido entrar en las gafas: ${e.message}`); return false; } finally { entrando = false; }
  }
  const ponSonido = () => { oye = !oye; $('#suena').setAttribute('aria-pressed', oye); if (son) son.gain.value = oye ? 0.9 : 0; };
  $('#salir').addEventListener('click', aPortada); $('#suena').addEventListener('click', ponSonido); $('#gira').addEventListener('click', () => { pantalla.gira = !pantalla.gira; }); document.addEventListener('visibilitychange', () => { if (jugando && !r.xr.isPresenting) document.hidden ? sonido?.ctx.suspend() : sonido?.ctx.resume(); });
  addEventListener('keydown', (e) => { if (!jugando || r.xr.isPresenting || e.repeat || e.ctrlKey || e.metaKey) return; const f = { KeyR: reinicia, KeyM: ponSonido, KeyG: () => { pantalla.gira = !pantalla.gira; }, Escape: aPortada }[e.code]; if (f) { e.preventDefault(); f(); } });

  const hayVR = !!navigator.xr && await navigator.xr.isSessionSupported('immersive-vr').catch(() => false); document.body.dataset.vr = hayVR ? 'si' : isSecureContext ? 'no' : 'inseguro'; muestra(); await r.compileAsync(escena, camara);
  { const L = []; escena.traverse((o) => { L.push([o, o.visible]); o.visible = true; }); r.render(escena, camara); for (const [o, v] of L) o.visible = v; } // todo pasa una vez por la tarjeta, para que nada dé un tirón al salir
  $('#entrar').disabled = false; $('#entrar').addEventListener('click', () => (hayVR ? enGafas() : enPantalla())); $('#sin-gafas').hidden = !hayVR; $('#sin-gafas').addEventListener('click', enPantalla); document.body.classList.add('listo'); if (Q.has('ver')) enPantalla();
  window.__mojen = { THREE, r, escena, camara, puesto, manos, vecinos, figuras, guion, lluvia, techo, piso, pueblo, pantalla, gafas, sig, U, medidor, mundo, coloca, reinicia, enPantalla, aPortada, get sonido() { return sonido; }, get jugando() { return jugando; }, listo: true };
  if (hayVR && await viene('que-no-se-mojen')) { if (!await enGafas()) { aviso(''); botonSeguir(enGafas); } }
}
arranca().catch((e) => { console.error(e); aviso(/webgl/i.test(e.message) ? 'Este navegador no puede usar WebGL2, y sin él no hay pueblo.' : `Algo ha fallado al preparar el pueblo: ${e.message}`); });
