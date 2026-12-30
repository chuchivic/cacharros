// Parámetros de la URL: ?fps medidor · ?modo=corta|entera entra directamente en pantalla · ?u=60 empieza en ese segundo del viaje
// (para probar) · ?gafas sale con las gafas puestas · ?mira=95,38 en pantalla, mira a ese acimut y altura · ?escala=0.8 resolución en las gafas
import * as THREE from 'three';
import { U, ruido, cielo, aEscena } from './mundo.js';
import { Viaje, MODO, C2, C3, SOMBRA, sombra, hora, acota, suave } from './viaje.js';
import { Cielo } from './cielo.js';
import { Paisaje } from './paisaje.js';
import { Jugador, Escritorio } from './jugador.js';
import { Manos, gafas as hazGafas } from './manos.js';
import { Sonido } from './sonido.js';
import { Medidor } from './fps.js';
import { Siguiente, viene, botonSeguir, aMandos, vibraMandos, letrero } from '../../virtual/siguiente.js';

const Q = new URLSearchParams(location.search), $ = (s) => document.querySelector(s), num = (k, d) => (Q.has(k) && Number.isFinite(parseFloat(Q.get(k))) ? parseFloat(Q.get(k)) : d), aviso = (x) => { $('#aviso').textContent = x; };
const coma = (x) => x.toFixed(1).replace('.', ','), dedo = matchMedia('(pointer: coarse)').matches;

async function arranca() {
  const lienzo = $('#vista'), renderer = new THREE.WebGLRenderer({ canvas: lienzo, antialias: true, powerPreference: 'high-performance' }); renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5)); renderer.xr.enabled = true; renderer.xr.setReferenceSpaceType('local-floor'); renderer.xr.setFoveation(1); renderer.xr.setFramebufferScaleFactor(num('escala', 1)); renderer.info.autoReset = false;
  lienzo.addEventListener('webglcontextlost', (e) => { e.preventDefault(); aviso('Se ha perdido la tarjeta gráfica. Recarga la página.'); });
  await Promise.all([700, 500].map((p) => document.fonts.load(`${p} 40px "Barlow Condensed"`))).catch(() => {}); U.tRuido.value = ruido();
  const escena = new THREE.Scene(), camara = new THREE.PerspectiveCamera(78, 1, 0.05, 20000), jugador = new Jugador(renderer, camara), manos = new Manos(renderer, jugador.rig), escritorio = new Escritorio(lienzo, jugador);
  const firmamento = new Cielo(), paisaje = new Paisaje(), viaje = new Viaje(), medidor = Q.has('fps') ? new Medidor(renderer, manos) : null;
  // el deslumbramiento: blanco encima de todo, cuando se mira al sol sin gafas
  const blanco = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, uniforms: { uA: { value: 0 } }, vertexShader: 'void main(){ gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: 'uniform float uA; void main(){ gl_FragColor = vec4(1.0, 0.98, 0.94, uA); }' })); blanco.frustumCulled = false; blanco.renderOrder = 997; blanco.visible = false;
  escena.add(firmamento.malla, firmamento.astros, paisaje.grupo, jugador.montura, jugador.velo.negro, blanco);
  // sin gafas de realidad virtual: las gafas de cartón, delante, abajo a la derecha, y suben a la cara
  const gp = hazGafas(); gp.visible = false; camara.add(gp); const GP0 = { p: new THREE.Vector3(0.17, -0.24, -0.42), r: new THREE.Euler(0.75, -0.45, 0.2) }, GP1 = { p: new THREE.Vector3(0, -0.004, -0.075), r: new THREE.Euler(0, 0, 0) };

  // ---- los letreros: delante de la mirada, un poco abajo, y la siguen con calma ----
  const TEXTOS = {
    llega: [['Tarifa, 2 de agosto de 2027', 92, 700], ['Enfrente, África. La Luna ya muerde el sol', 66, 500]],
    gafasVR: [['Tienes las gafas en la mano derecha', 80, 700], ['Acércatelas a la cara y mira el sol, arriba a la izquierda', 54, 500]],
    gafasP: dedo ? [['Ponte las gafas y mira el sol', 86, 700], ['Toca «Poner gafas». Está arriba a la izquierda', 60, 500]] : [['Ponte las gafas y mira el sol', 86, 700], ['G o Espacio. Está arriba a la izquierda', 60, 500]],
    olivo: [['Mira el suelo bajo el olivo', 90, 700], ['Cada mancha de luz es un sol mordido', 66, 500]],
    plata: [['La luz se vuelve plateada', 90, 700], ['Mira el reloj: baja la temperatura', 66, 500]],
    bandas: [['En el suelo tiemblan bandas de sombra', 84, 700], ['Callan los pájaros. Salen los grillos', 66, 500]],
    sombra: [['Mira atrás, a la derecha', 96, 700], [`Viene la sombra de la Luna a ${Math.round(SOMBRA.vel * 3600 / 100) * 100} km/h`.replace('4600', '4.600'), 64, 500]],
    alsol: [['Ahora, al sol, con las gafas', 92, 700], ['Se rompe en perlas', 70, 500]],
    quita: [['Quítate las gafas', 104, 700], ['Ahora, y sólo ahora, se puede mirar', 66, 500]],
    corona: [['La corona del sol', 96, 700], ['Rosa en el borde: protuberancias. Encima, Venus', 60, 500]],
    horizonte: [['Mira alrededor', 96, 700], ['Atardece en todo el horizonte', 70, 500]],
    ponte: [['¡Las gafas! Vuelve el sol', 100, 700], ['Es el anillo de diamante', 70, 500]],
    aviso: [['¡Ponte las gafas!', 110, 700], ['Al sol no se mira sin ellas', 66, 500]],
    vuelve: [['Vuelve la luz', 96, 700], ['y, dentro de un rato, los pájaros', 66, 500]],
    fin: [['Totalidad', 110, 700], ['Tarifa, 2 de agosto de 2027: 4 min 38 s', 64, 500], ['El próximo eclipse total en España, en 2053', 56, 500]],
  };
  const carteles = {}, cartel = (k) => { if (!carteles[k]) { const m = letrero(0.56, TEXTOS[k]); m.visible = false; m.renderOrder = 10; Object.assign(m.material, { depthTest: false }); jugador.montura.add(m); carteles[k] = { m, k: 0 }; } return carteles[k]; };
  const cola = []; let visto = null, ahora = null, puesto = 0, yaPuestas = false; const DURAN = { llega: 6, olivo: 9, plata: 8, bandas: 6, corona: 8, horizonte: 8, vuelve: 7 };
  /** Un letrero para la cola: dura `seg` mientras está a la vista; si no le llega el turno en `caduca` s, se pierde. */
  const encola = (k) => { cola.push({ k, seg: DURAN[k] ?? 6, caduca: performance.now() / 1000 + 14 }); };
  const rv = new THREE.Vector3(), rf = new THREE.Vector3(); let rotA = 0;
  function letreros(dt, puestas, deslumbra) {
    const v = viaje, E = v.E, t = performance.now() / 1000; let quiere = null;
    if (v.acabado) quiere = 'fin';
    else if (deslumbra > 0.35) quiere = 'aviso';
    else if (v.total && puestas && E < C3 - 12) quiere = 'quita';
    else if (E > C3 - 10 && E < C3 + 25 && !puestas) quiere = 'ponte';
    else if (!yaPuestas && v.s > 6.5 && v.s < 26) quiere = jugador.enVR ? 'gafasVR' : 'gafasP';
    else if (E > -55 && E < -18) quiere = 'sombra';
    else if (E >= -18 && E < C2) quiere = 'alsol';
    else { while (cola.length && cola[0].caduca < t && cola[0] !== ahora) cola.shift(); if (cola.length) { const c = cola[0]; if (ahora !== c) { ahora = c; } c.seg -= dt; quiere = c.k; if (c.seg <= 0) { cola.shift(); ahora = null; } } }
    let ve = null; for (const [k, C] of Object.entries(carteles)) { C.k = acota(C.k + (k === quiere ? dt : -dt) / 0.3); C.m.visible = C.k > 0.01; if (C.m.visible) { C.m.scale.setScalar(C.k * C.k * (3 - 2 * C.k)); if (k === quiere) ve = C.m; } }
    visto = quiere; if (quiere && !ve) { const C = cartel(quiere); ve = C.m; }
    if (!quiere) { rotA = 0; return; }
    rf.copy(jugador.frente); if (rf.lengthSq() < 1e-4) rf.set(0, 0, -1); rf.normalize(); rv.copy(jugador.cabeza).addScaledVector(rf, 1.1); rv.y -= quiere === 'fin' ? -0.12 : 0.16;
    if (rotA === 0) ve.position.copy(rv); else ve.position.lerp(rv, 1 - Math.exp(-dt * (quiere === 'aviso' ? 6 : 2))); rotA = 1; for (const C of Object.values(carteles)) { if (C.m.visible) { C.m.position.copy(ve.position); C.m.lookAt(jugador.cabeza); } }
  }

  let t = 0, ant = 0, sonido = null, jugando = false; const suena = (fn) => { if (sonido?.ctx.state === 'running') fn(sonido); };
  const TACTO = { paso: [0.12, 35], c2: [1, 380], c3: [0.5, 160], diamante: [0.3, 60], perlas: [0.2, 40] };
  viaje.al = (que) => { suena((s) => s.pasa(que)); if (TACTO[que]) manos.vibran(...TACTO[que]); if (DURAN[que]) encola(que); if (que === 'fin') fin(); };
  function fin() { if (renderer.xr.isPresenting) sig.saca({ cabeza: jugador.cabeza, frente: jugador.frente, fin: true }); }

  // ---- las gafas de cartón ----
  let g = 0, gPant = 0, gMeta = Q.has('gafas') ? 1 : 0; const gw = new THREE.Vector3(), cw = new THREE.Vector3(), cd = new THREE.Vector3();
  function lasGafas(dt) {
    let meta;
    if (renderer.xr.isPresenting) { // puestas si están a un palmo de la cara y delante
      const L = manos.lado('right'), conGafas = !!L?.viva; manos.gafas.visible = conGafas; if (!conGafas) meta = 0; else { manos.gafas.getWorldPosition(gw); camara.getWorldPosition(cw); camara.getWorldDirection(cd); const d = gw.distanceTo(cw), f = gw.sub(cw).normalize().dot(cd); meta = suave(0.22, 0.12, d) * suave(0.05, 0.55, f); }
      g += (meta - g) * Math.min(1, dt * 14); manos.gafas.visible = conGafas && g < 0.55; gp.visible = false;
    } else { gPant += Math.sign(gMeta - gPant) * Math.min(Math.abs(gMeta - gPant), dt / 0.35); const k = gPant * gPant * (3 - 2 * gPant); gp.position.lerpVectors(GP0.p, GP1.p, k); gp.rotation.set(GP0.r.x * (1 - k), GP0.r.y * (1 - k), GP0.r.z * (1 - k)); gp.visible = escritorio.activo && gPant < 0.92; g = suave(0.55, 0.95, gPant); }
    const antes = U.uGafas.value > 0.5; U.uGafas.value = g; const puestas = g > 0.5; if (puestas !== antes) { suena((s) => s.pasa('gafas')); if (puestas) yaPuestas = true; { const b = $('#gafas'); b.setAttribute('aria-pressed', String(puestas)); b.textContent = puestas ? 'Quitar gafas' : 'Poner gafas'; } }
    return puestas;
  }
  // ---- deslumbra: mirar al sol sin gafas antes y después de la totalidad ----
  let des = 0, desT = 0, avisado = false; const sd = new THREE.Vector3();
  function deslumbra(dt) {
    camara.getWorldDirection(sd); const c = sd.dot(U.uSol.value), meta = viaje.total ? 0 : (1 - U.uGafas.value) * suave(Math.cos(32 * Math.PI / 180), Math.cos(5 * Math.PI / 180), c) * acota(Math.pow(viaje.vis, 0.22) * 1.3);
    des += Math.sign(meta - des) * Math.min(Math.abs(meta - des), dt * 2.5); blanco.visible = des > 0.005; blanco.material.uniforms.uA.value = 0.88 * des; // sube y baja con calma: nada de fogonazos
    desT = des > 0.35 ? desT + dt : 0; if (desT > 0.3 && !avisado) { avisado = true; suena((s) => s.pasa('aviso')); manos.vibran(0.4, 120); } if (des < 0.1) avisado = false;
    return des;
  }

  /** Pone la luz, el sol, la sombra y el reloj como dice el viaje. */
  const sc = [0, 0];
  function aplica() {
    const v = viaje; U.uT.value = t; U.uVis.value = v.vis; U.uLuz.value = v.luz; U.uPlata.value = v.plata; U.uNoche.value = v.noche; U.uLuna.value.set(v.l[0], v.l[1]);
    U.uAmb.value.setRGB(0.30, 0.38, 0.55).multiplyScalar(0.62 * v.luz).add(new THREE.Color(0.022, 0.028, 0.05).multiplyScalar(1 - v.luz)); U.uSolC.value.setRGB(1.25, 1.25, 1.25);
    sombra(v.E, sc); const [x, z] = aEscena(sc[0], sc[1]); U.uSombraC.value.set(x / 1000, z / 1000); const r = SOMBRA.rumbo * Math.PI / 180, [hx, hz] = aEscena(Math.sin(r), Math.cos(r)); U.uSombraH.value.set(hx, hz).normalize(); U.uSombraAB.value.set(SOMBRA.largo / 2, SOMBRA.ancho / 2);
    // el destello: donde queda sol, y en el último segundo sólo un punto en el borde
    const d = Math.hypot(v.l[0], v.l[1]) || 1; U.uPerla.value.set(-v.l[0] / d, -v.l[1] / d).multiplyScalar(Math.min(1, 1 - Math.pow(v.vis, 0.5) * 0.9)); U.uDestello.value = v.total ? 0 : Math.min(3, 3 * Math.pow(v.vis, 0.22) + 1.2 * Math.min(1, v.vis * 2e6)); U.uPerlas.value = !v.total && v.vis < 0.004 ? 1 : 0;
    paisaje.actualiza(t, v.vis, v.bandas); U.uBandasD.value.set(Math.cos(t * 0.05 + 0.6), Math.sin(t * 0.05 + 0.6));
    // el reloj: la hora, la temperatura y cuánto sol queda; en la totalidad, lo que falta
    const R = manos.reloj, falta = Math.max(0, C3 - v.E), pie = v.acabado ? (jugador.enVR ? 'gatillo: otra vez' : 'Espacio: otra vez') : v.total ? `totalidad · quedan ${Math.floor(falta / 60)}:${String(Math.floor(falta % 60)).padStart(2, '0')}` : v.vis < 0.01 ? 'queda menos del 1 % de sol' : `queda el ${Math.round(v.vis * 100)} % del sol`;
    R.pon(hora(v.E), `${coma(v.grados)}°`, pie, v.total);
  }
  // la sombra que llega: un temblor en las manos que crece
  let tiembla = 0;
  function mundo(dt) {
    t += dt; if (jugando) viaje.actualiza(dt); aplica();
    if (jugando && viaje.E > -55 && viaje.E < C2) { tiembla -= dt; if (tiembla <= 0) { tiembla = 0.22; const k = suave(80, 0, viaje.borde); manos.vibran(0.06 + 0.6 * k * k, 60); } }
  }

  const sig = new Siguiente({ yo: 'totalidad', padre: jugador.montura, renderer, lleva: () => null, vibra: vibraMandos(manos), sonido: () => [sonido?.sale.gain, 0.8], alIr: () => { jugador.velo.hacia(1, 0.5); sonido?.sale.gain.setTargetAtTime(0, sonido.ctx.currentTime, 0.12); return new Promise((r) => setTimeout(r, 550)); } });
  const vista = { portada: true };
  function pinta() {
    const enP = vista.portada && !renderer.xr.isPresenting; manos.mallas.left.visible = !enP;
    if (enP) { // de portada: la totalidad sobre el Estrecho, con el sol arriba a la derecha
      viaje.ve(C2 + 70); aplica(); U.uGafas.value = 0; blanco.visible = false; jugador.velo.a = 0; for (const C of Object.values(carteles)) C.m.visible = false; const a = Math.sin(t * 0.08) * 0.02;
      jugador.rig.position.set(0, 0, 0); jugador.rig.rotation.set(0, 0, 0); camara.position.set(0, 1.15, 0); camara.lookAt(cielo(78 + a * 40, 25).multiplyScalar(10).add(camara.position)); jugador.montura.updateMatrixWorld(true);
    }
    renderer.info.reset(); renderer.render(escena, camara);
  }
  const encaja = () => { if (renderer.xr.isPresenting) return; renderer.setSize(innerWidth, innerHeight, false); camara.aspect = innerWidth / innerHeight; camara.fov = camara.aspect < 1 ? 88 : 72; camara.updateProjectionMatrix(); }; addEventListener('resize', encaja); encaja(); jugador.velo.hacia(0, 1);
  let gat = false; renderer.setAnimationLoop((reloj) => {
    const ms = ant ? reloj - ant : 14; ant = reloj; const c0 = performance.now(), real = Math.min(0.05, ms / 1000); let dt = real; manos.actualiza();
    jugador.actualiza(real, manos, sig.tira);
    if (renderer.xr.isPresenting && jugando && jugador.pendiente <= 0) { if (viaje.acabado) sig.saca({ cabeza: jugador.cabeza, frente: jugador.frente, fin: true }); sig.actualiza(real, aMandos(manos), jugador.cabeza, jugador.frente); }
    dt = sig.frena(real, renderer.xr.isPresenting);
    const gb = manos.boton(0); if (gb && !gat && renderer.xr.isPresenting && viaje.acabado && !sig.suyo(manos)) repite(); gat = gb; if (jugador.pendiente > 0) { pinta(); return; }
    if (!vista.portada || renderer.xr.isPresenting) { mundo(dt); const p = lasGafas(real), d = deslumbra(real); letreros(real, p, d); } else t += dt;
    suena((s) => s.actualiza(dt, viaje)); pinta(); medidor?.cuadro(ms, performance.now() - c0);
  });

  // ---- entrar, repetir y salir ----
  function reinicia() {
    sig.guarda(true); viaje.reinicia(); cola.length = 0; ahora = null; yaPuestas = Q.has('gafas'); des = 0;
    if (Q.has('u')) { const al = viaje.al; viaje.al = () => {}; viaje.s = num('u', 0); viaje.mide(); viaje.al = al; if (viaje.s > 26) yaPuestas = true; } aplica();
  }
  function repite() { jugador.velo.a = 1; jugador.velo.hacia(0, 1.4); gMeta = 0; reinicia(); }
  function oido() { sonido ??= new Sonido(new AudioContext({ latencyHint: 'interactive' })); sonido.ctx.resume(); }
  function empieza(modo) { viaje.modo = MODO[modo] ? modo : 'corta'; reinicia(); jugando = true; vista.portada = false; }
  function manoEnPantalla(si) { const m = manos.mallas.left; if (si) { m.position.set(-0.30, 0.76, -0.48); m.rotation.set(0, Math.PI / 2, 0); m.rotateX(-1.25 + Math.PI); jugador.montura.add(m); } else jugador.montura.remove(m); } // sin gafas, el antebrazo enseña el reloj
  function enPantalla(modo) {
    oido(); jugador.coloca(); empieza(modo); escritorio.activo = true; manoEnPantalla(true); jugador.velo.a = 1; jugador.velo.hacia(0, 1.2); $('#portada').hidden = true; $('#gafas').hidden = false; document.body.classList.add('dentro'); lienzo.focus();
    if (Q.has('mira')) { const [az, alt] = Q.get('mira').split(',').map(Number), v = cielo(az, alt); camara.rotation.set(Math.asin(v.y), Math.atan2(-v.x, -v.z), 0, 'YXZ'); }
  }
  function aPortada() { sig.guarda(true); sonido?.ctx.suspend(); jugando = false; escritorio.activo = false; manoEnPantalla(false); vista.portada = true; gMeta = 0; gPant = 0; reinicia(); $('#portada').hidden = false; $('#gafas').hidden = true; document.body.classList.remove('dentro'); jugador.coloca(); encaja(); }
  let entrando = false; async function enGafas(modo) {
    if (entrando) return; entrando = true; aviso(''); oido();
    try { const s = await navigator.xr.requestSession('immersive-vr', { requiredFeatures: ['local-floor'], optionalFeatures: ['layers'] }); s.addEventListener('end', aPortada); s.addEventListener('visibilitychange', () => (s.visibilityState === 'hidden' ? sonido.ctx.suspend() : sonido.ctx.resume())); await renderer.xr.setSession(s); empieza(modo); if ([...(s.supportedFrameRates ?? [])].includes(72)) s.updateTargetFrameRate(72).catch(() => {}); $('#portada').hidden = true; s.addEventListener('select', () => sonido.ctx.resume()); return true; }
    catch (e) { console.warn(e); sonido?.ctx.suspend(); aviso(`No se ha podido entrar en las gafas: ${e.message}`); return false; } finally { entrando = false; }
  }
  const cambia = () => { if (escritorio.activo && !viaje.acabado) gMeta = gMeta > 0.5 ? 0 : 1; };
  $('#gafas').addEventListener('click', () => { cambia(); lienzo.focus(); });
  escritorio.toque = () => { if (viaje.acabado) repite(); };
  document.addEventListener('visibilitychange', () => { if (jugando && !renderer.xr.isPresenting) document.hidden ? sonido?.ctx.suspend() : sonido?.ctx.resume(); });
  addEventListener('keydown', (e) => { if (!escritorio.activo || e.repeat || e.ctrlKey || e.metaKey) return; if (e.code === 'Escape') aPortada(); else if (e.code === 'Space' || e.code === 'Enter' || e.code === 'KeyG') { e.preventDefault(); if (viaje.acabado && e.code !== 'KeyG') repite(); else cambia(); } else if (e.code === 'KeyR') repite(); else if (e.code === 'KeyM' && sonido) sonido.con = !sonido.con; });
  const hayVR = !!navigator.xr && await navigator.xr.isSessionSupported('immersive-vr').catch(() => false); document.body.dataset.vr = hayVR ? 'si' : isSecureContext ? 'no' : 'inseguro'; reinicia(); await renderer.compileAsync(escena, camara);
  { // todo pasa una vez por la tarjeta antes de empezar: lo que saliera por primera vez a medio viaje daría un tirón
    const L = []; escena.add(manos.mallas.left, manos.mallas.right); for (const k of Object.keys(TEXTOS)) cartel(k); escena.traverse((o) => { L.push([o, o.visible, o.frustumCulled]); o.visible = true; o.frustumCulled = false; }); renderer.render(escena, camara); for (const [o, v, c] of L) { o.visible = v; o.frustumCulled = c; } escena.remove(manos.mallas.left, manos.mallas.right);
  }
  for (const b of document.querySelectorAll('[data-modo]')) { b.disabled = false; b.addEventListener('click', () => (hayVR ? enGafas : enPantalla)(b.dataset.modo)); } $('#sin-gafas').hidden = !hayVR; $('#sin-gafas').addEventListener('click', () => enPantalla('corta')); document.body.classList.add('listo'); if (Q.has('modo')) enPantalla(Q.get('modo'));
  if (hayVR) { const v = await viene('totalidad'); if (v && !await enGafas('corta')) { aviso(''); botonSeguir(() => enGafas('corta')); } }
  window.__totalidad = { THREE, renderer, escena, camara, jugador, manos, sig, viaje, firmamento, paisaje, U, vista, reinicia, empieza, aplica, mundo, pinta, ponGafas: (x, ya) => { gMeta = x ? 1 : 0; if (ya) gPant = gMeta; }, get sonido() { return sonido; }, get gafas() { return U.uGafas.value; }, get deslumbra() { return des; }, get letrero() { return visto; }, listo: true };
}
arranca().catch((e) => { console.error(e); aviso(/webgl/i.test(e.message) ? 'Este navegador no puede usar WebGL2, y sin él no hay cielo.' : `Algo ha fallado al preparar el cielo: ${e.message}`); });
