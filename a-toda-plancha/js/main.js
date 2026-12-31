// Vale de prueba de velocidad: con ?fps se elige la frecuencia en la portada, y al salir se ven las imágenes por segundo de cada posición.
// Parámetros de la URL: ?fps · ?modo=tope|calma entra en pantalla · ?marcha=3 empieza ya en esa posición (0 a 4) · ?hz=120 · ?escala=0.8 resolución en las gafas
import * as THREE from 'three';
import { U, pasa, ruido, boveda, NIVEL } from './mundo.js';
import { tela } from './tela.js';
import { tabla, Cuadro, Pinzas, pelusas, cono, plancha } from './cosas.js';
import { Viaje, MARCHAS, suave } from './viaje.js';
import { Jugador, Manos } from './jugador.js';
import { Sonido } from './sonido.js';
import { Medidas } from './medidas.js';
import { Ropa } from './ropa.js';
import { Siguiente, viene, botonSeguir, aMandos, deMano, vibraMandos } from '../../virtual/siguiente.js';

const Q = new URLSearchParams(location.search), $ = (s) => document.querySelector(s), num = (k, d) => (Q.has(k) && Number.isFinite(parseFloat(Q.get(k))) ? parseFloat(Q.get(k)) : d), aviso = (x) => { $('#aviso').textContent = x; };

async function arranca() {
  const lienzo = $('#vista'), renderer = new THREE.WebGLRenderer({ canvas: lienzo, antialias: true, powerPreference: 'high-performance' }); renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5)); renderer.xr.enabled = true; renderer.xr.setReferenceSpaceType('local-floor'); renderer.xr.setFoveation(1); renderer.xr.setFramebufferScaleFactor(num('escala', 1)); renderer.info.autoReset = false;
  lienzo.addEventListener('webglcontextlost', (e) => { e.preventDefault(); aviso('Se ha perdido la tarjeta gráfica. Recarga la página.'); });
  await Promise.all([700, 500].map((p) => document.fonts.load(`${p} 40px "Barlow Condensed"`))).catch(() => {}); U.tRuido.value = ruido();
  const escena = new THREE.Scene(), camara = new THREE.PerspectiveCamera(80, 1, 0.05, 4000), jugador = new Jugador(renderer, camara), manos = new Manos(renderer, jugador.rig), V = new Viaje(), T = tela(), pinzas = new Pinzas(V.pinzas.length), cuadro = new Cuadro(), boom = cono(), medidas = new Medidas(), ropa = new Ropa(), mide = Q.has('fps');
  const sitio = new THREE.Group(), posada = plancha(); posada.position.set(0.09, 0.555, -0.52); posada.rotation.y = 0.25; sitio.add(tabla(), cuadro.malla, posada, boom); escena.add(boveda(), T, pinzas.malla, pelusas(), ropa.monton, ropa.vuelan, sitio, jugador.rig, jugador.velo.negro);

  let t = 0, ant = 0, sonido = null, jugando = false, portada = true, hz = 60, tCuadro = 0, tBoom = -1, tVibra = 0, roza = 0, ant0 = false, ant1 = false; const suena = (f) => { if (sonido?.ctx.state === 'running') f(sonido); };
  const sig = new Siguiente({ yo: 'a-toda-plancha', padre: escena, renderer, lleva: () => V.modo, vibra: vibraMandos(manos), sonido: () => [sonido?.sale.gain, 0.9], alIr: () => { jugador.velo.hacia(1, 0.5); sonido?.sale.gain.setTargetAtTime(0, sonido.ctx.currentTime, 0.12); return new Promise((r) => setTimeout(r, 550)); } });
  const aMano = () => manos.lados.flatMap((L) => { if (!L.viva) return []; if (!L.fuente.hand) return aMandos({ lados: [L] }); const otra = manos.lados.find((o) => o !== L && o.viva && o.fuente.hand), m = deMano(L.fuente.handedness, L.dedos, otra?.dedos, camara); return m ? [m] : []; });
  V.al = (q, d) => ({
    marcha: () => { suena((s) => s.marcha(d, V.marcha)); manos.vibran(0.5 + 0.12 * V.marcha, 90); }, boom: () => { tBoom = 0; suena((s) => s.boom()); manos.vibran(1, 350); }, pinza: () => suena((s) => s.pinza(d, V.v)),
    puf: () => { ropa.puf(); suena((s) => s.puf()); manos.vibran(0.6, 300); }, salta: () => { suena((s) => s.salta()); manos.vibran(1, 250); }, posa: () => { suena((s) => s.posa()); manos.vibran(0.9, 260); }, para: () => { suena((s) => s.para()); medidas.guarda(); },
  })[q]?.();

  function mundo(dt) {
    t += dt; U.uT.value = t; V.alto = jugador.alto; V.actualiza(dt); ropa.actualiza(dt, V); pasa(V, hz); pinzas.pon(V); pinzas.malla.visible = V.h < 60; T.techo.visible = V.forma.t < 44; if (tBoom >= 0) { tBoom += dt / 0.65; if (tBoom >= 1) tBoom = -1; } U.uBoom.value = tBoom; boom.visible = tBoom >= 0;
    // la tabla tiembla; la vista, no
    const k = V.h > 1 ? 0 : 0.0022 * suave(20, 340, V.v); sitio.position.set((Math.random() - 0.5) * k * 0.6, (Math.random() - 0.5) * k, 0);
    // las manos: tocar la pared la hace sisear, y la velocidad se nota en los mandos
    roza = 0; tVibra -= dt; const pulso = tVibra <= 0; if (pulso) tVibra = 0.05; for (const L of manos.lados) { if (!L.viva) continue; const r = V.h > 0.5 ? 0 : Math.max(suave(V.forma.w - 0.12, V.forma.w + 0.08, Math.abs(L.p.x)), suave(NIVEL + 0.10, NIVEL, L.p.y)); roza = Math.max(roza, r); if (pulso) manos.vibra(L, V.h > 0.5 ? 0 : 0.26 * suave(15, 560, V.v) + 0.7 * r * suave(2, 60, V.v), 55); }
    tCuadro -= dt; if (tCuadro <= 0) { tCuadro = 0.12; const enVR = renderer.xr.isPresenting, m = enVR ? (manos.dedos ? 'Pellizca' : 'Gatillo') : matchMedia('(pointer:coarse)').matches ? 'Toca' : 'Espacio', v = V.v * 3.6, r = v > 200 ? 5 : 1; cuadro.pon({ marcha: V.fase === 'fin' ? -1 : V.marcha, unidad: V.quieto ? 'km/h, tu máxima' : 'km/h', kmh: V.quieto ? String(Math.round(V.maxima * 3.6 / 10) * 10) : V.marcha === 4 && V.fase === 'rueda' && V.v > MARCHAS[3].v * V.M.k * 1.08 ? '¡¡¡!!!' : String(Math.round(v / r) * r), pie: V.fase === 'espera' ? `${m}: más calor` : V.fase === 'vuelo' ? 'Respira' : V.fase === 'fin' ? (V.quieto ? `Planchado. ${m}: otra vez` : 'Ropa limpia a la vista') : V.marcha < 4 ? `${m}: más calor` : 'Agárrate', fps: enVR && mide ? `${medidas.fps} / ${hz}` : '' }); }
  }
  function pinta() {
    if (portada && !renderer.xr.isPresenting) { const a = Math.sin(t * 0.25), k = Math.min(1, camara.aspect / 1.4); camara.position.set(1.15 + 0.1 * a, 1.42, 1.15); camara.lookAt(-0.05 - 0.9 * k, 0.62 - 0.25 * (1 - k), -1.2); }
    const L = manos.lados.find((l) => l.fuente?.handedness === 'right'); posada.visible = !L?.viva; renderer.info.reset(); renderer.render(escena, camara);
  }
  const encaja = () => { if (renderer.xr.isPresenting) return; renderer.setSize(innerWidth, innerHeight, false); camara.aspect = innerWidth / innerHeight; camara.fov = camara.aspect < 1 ? 92 : 80; camara.updateProjectionMatrix(); }; addEventListener('resize', encaja); encaja(); jugador.velo.hacia(0, 1);

  // si las gafas no llegan a lo pedido, mejor 72 firmes que 90 a tirones
  let malo = 0; function afloja(s, real) { if (mide || hz <= 72 || medidas.fps === 0) return; malo = medidas.fps < hz * 0.93 ? malo + real : Math.max(0, malo - real); if (malo > 2.5 && [...(s.supportedFrameRates ?? [])].some((x) => Math.round(x) === 72)) { malo = -1e9; s.updateTargetFrameRate(72).catch(() => {}); } }
  renderer.setAnimationLoop((ahora) => {
    const ms = ant ? ahora - ant : 14; ant = ahora; const real = Math.min(0.05, ms / 1000), s = renderer.xr.getSession(), enVR = renderer.xr.isPresenting, mm = enVR ? null : [];
    if (enVR) { const f = Math.round(s.frameRate ?? 0); if (f) hz = f; } else hz += (Math.min(144, Math.max(50, 1000 / Math.max(ms, 1))) - hz) * 0.05; // en pantalla no se sabe: se mide
    manos.actualiza(); const cogen = mm ?? aMano(); if (enVR && jugando && jugador.pendiente <= 0) { if (V.quieto) sig.saca({ cabeza: jugador.cabeza, frente: jugador.frente, fin: true, sinMandos: manos.dedos }); sig.actualiza(real, cogen, jugador.cabeza, jugador.frente); } const dt = sig.frena(real, enVR), elige = sig.abierto && !sig.fin, M = V.M, arranque = suave(6, 30, Math.abs(V.a)); jugador.actualiza(real, manos, Math.max(M.viñeta * (0.75 + 0.25 * arranque), sig.tira) * suave(12, 45, V.v)); if (enVR && jugando && !sig.tapada) afloja(s, real);
    if (enVR && jugando && jugador.pendiente <= 0) { const a = manos.sube(), b = manos.baja(), libre = !elige && !sig.tapada && !cogen.some((m) => m.aprieta && sig.ocupa(m.id, 0.12)); if (a && !ant0 && libre) sube(); if (b && !ant1 && libre) V.baja(); ant0 = a; ant1 = b; }
    if (jugando && jugador.pendiente <= 0) { mundo(dt); if (sig.marcha === 1) medidas.cuadro(ms, V, enVR); } else if (portada) { V.v = 24; V.s += real * 24; V.forma = { w: 1.9, d: 2.4, h: 4.2, t: 45, c: 0.05 }; V.h = 0; t += real; U.uT.value = t; pasa(V, hz); pinzas.pon(V); T.techo.visible = false; cuadro.pon({ marcha: 3, kmh: '1.235', pie: 'No la pongas en lino' }); }
    if (jugando) suena((x) => x.actualiza(dt, V, jugador.frente.x, roza)); pinta();
  });

  // ---- entrar, repetir y salir ----
  function sube() { if (V.quieto) { sig.guarda(true); jugador.velo.a = 1; jugador.velo.hacia(0, 1); ropa.reinicia(); sonido?.reinicia(); } V.sube(); }
  function reinicia() { sig.guarda(true); ropa.reinicia(); V.reinicia(); tBoom = -1; sonido?.reinicia(); if (Q.has('marcha')) { const n = Math.min(4, Math.max(0, num('marcha', 0))); while (V.marcha < n) V.sube(); V.v = MARCHAS[n].v * V.M.k; V.sono = V.v > 330; for (let i = 0; i < 120; i++) V.actualiza(1 / 60); } }
  function oido() { sonido ??= new Sonido(new AudioContext({ latencyHint: 'interactive' })); sonido.ctx.resume(); }
  function empieza(modo) { V.modo = modo === 'calma' ? 'calma' : 'tope'; U.uContraste.value = V.M.contraste; medidas.empieza(V.modo); reinicia(); jugando = true; portada = false; ant0 = ant1 = true; $('#portada').hidden = true; document.body.classList.add('dentro'); }
  function enPantalla(modo) { oido(); jugador.coloca(); empieza(modo); jugador.velo.a = 1; jugador.velo.hacia(0, 1); lienzo.focus(); }
  function aPortada() { sig.guarda(true); ropa.reinicia(); medidas.guarda(); if (mide) medidas.enseña($('#medidas')); sonido?.ctx.suspend(); jugando = false; portada = true; V.modo = 'tope'; V.reinicia(); tBoom = U.uBoom.value = -1; boom.visible = false; sitio.position.set(0, 0, 0); $('#portada').hidden = false; document.body.classList.remove('dentro'); jugador.coloca(); encaja(); }
  let entrando = false; async function enGafas(modo) {
    if (entrando) return false; entrando = true; malo = 0; aviso(''); oido();
    try {
      const s = await navigator.xr.requestSession('immersive-vr', { requiredFeatures: ['local-floor'], optionalFeatures: ['hand-tracking', 'layers'] }); s.addEventListener('end', aPortada); s.addEventListener('visibilitychange', () => (s.visibilityState === 'hidden' ? sonido.ctx.suspend() : sonido.ctx.resume())); await renderer.xr.setSession(s);
      // la frecuencia pedida o, si las gafas no la dan, la mayor por debajo
      const pide = num('hz', Number(document.querySelector('[name=hz]:checked')?.value ?? 90)), hay = [...(s.supportedFrameRates ?? [])].map(Math.round), va = hay.filter((x) => x <= pide).sort((a, b) => b - a)[0]; hz = Math.round(s.frameRate ?? 72); if (va) await s.updateTargetFrameRate(va).then(() => { hz = va; }).catch(() => {}); medidas.hay = hay; empieza(modo); return true;
    } catch (e) { console.warn(e); sonido?.ctx.suspend(); aviso(`No se ha podido entrar en las gafas: ${e.message}`); return false; } finally { entrando = false; }
  }
  document.addEventListener('visibilitychange', () => { if (jugando && !renderer.xr.isPresenting) document.hidden ? sonido?.ctx.suspend() : sonido?.ctx.resume(); });
  addEventListener('keydown', (e) => { if (!jugando || renderer.xr.isPresenting || e.repeat || e.ctrlKey || e.metaKey) return; const f = { Space: sube, ArrowUp: sube, KeyW: sube, ArrowDown: () => V.baja(), KeyS: () => V.baja(), KeyR: reinicia, KeyM: () => { if (sonido) sonido.con = !sonido.con; }, Escape: aPortada }[e.code]; if (f) { e.preventDefault(); f(); } });
  { let u = null, m = 0; lienzo.addEventListener('pointerdown', (e) => { if (jugando) { u = [e.clientX, e.clientY]; m = 0; lienzo.setPointerCapture(e.pointerId); } }); lienzo.addEventListener('pointermove', (e) => { if (!u) return; const x = e.clientX - u[0], y = e.clientY - u[1]; m += Math.abs(x) + Math.abs(y); camara.rotation.order = 'YXZ'; camara.rotation.y += x * 0.0032; camara.rotation.x = Math.max(-1.45, Math.min(1.45, camara.rotation.x + y * 0.0032)); u = [e.clientX, e.clientY]; }); lienzo.addEventListener('pointerup', () => { if (u && m < 8) sube(); u = null; }); lienzo.addEventListener('pointercancel', () => { u = null; }); }

  const hayVR = !!navigator.xr && await navigator.xr.isSessionSupported('immersive-vr').catch(() => false); document.body.dataset.vr = hayVR ? 'si' : isSecureContext ? 'no' : 'inseguro'; await renderer.compileAsync(escena, camara);
  { const L = []; escena.add(manos.mallas.left, manos.mallas.right); escena.traverse((o) => { L.push([o, o.visible]); o.visible = true; }); renderer.render(escena, camara); for (const [o, v] of L) o.visible = v; escena.remove(manos.mallas.left, manos.mallas.right); } // todo pasa una vez por la tarjeta, para que nada dé un tirón al salir
  for (const b of document.querySelectorAll('[data-modo]')) { b.disabled = false; b.addEventListener('click', () => (hayVR ? enGafas : enPantalla)(b.dataset.modo)); } $('#sin-gafas').hidden = !hayVR; $('#sin-gafas').addEventListener('click', () => enPantalla('tope')); $('#hz').hidden = !(mide && hayVR); if (mide) medidas.enseña($('#medidas')); document.body.classList.add('listo'); if (Q.has('modo')) enPantalla(Q.get('modo'));
  if (hayVR) { const v = await viene('a-toda-plancha'); if (v && !await enGafas(v.ritmo ?? 'calma')) { aviso(''); botonSeguir(() => enGafas(v.ritmo ?? 'calma')); } } // quien llega de otra sigue dentro
  window.__plancha = { V, sig, ropa, U, renderer, escena, camara, jugador, manos, medidas, mundo, pinta, reinicia, get hz() { return hz; }, get sonido() { return sonido; } };
}
arranca().catch((e) => { console.error(e); aviso(/webgl/i.test(e.message) ? 'Este navegador no puede usar WebGL2, y sin él no hay sábana.' : `Algo ha fallado al preparar la sábana: ${e.message}`); });
