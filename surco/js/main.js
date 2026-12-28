// Parámetros de la URL: ?fps medidor · ?modo=gas|calma empieza en pantalla al primer clic · ?t=20 empieza en ese segundo del disco (para probar)
// · ?desfase=20 ms que se adelanta la imagen al sonido (negativo, la atrasa) · ?escala=0.8 resolución en las gafas
import * as THREE from 'three';
import { U, ruido, boveda, pintaSala } from './mundo.js'; import { Canon } from './canon.js'; import { Sueltos } from './sueltos.js'; import { Gato } from './gato.js'; import { Aguja } from './aguja.js'; import { Manos } from './manos.js'; import { Vuelo } from './particulas.js';
import { Jugador, Escritorio, cuerpo } from './jugador.js'; import { Surco, MUSICA } from './surco.js'; import { Viaje } from './viaje.js'; import { Sonido } from './sonido.js'; import { Medidor } from './fps.js'; import { NOMBRE } from './demo.js'; import { carga, titulo, Pega } from './cargar.js'; import { acota, suave } from './util.js';
import { Siguiente, viene, botonSeguir, aMandos, vibraMandos, deMano } from '../../virtual/siguiente.js';

const Q = new URLSearchParams(location.search), $ = (s) => document.querySelector(s), num = (k, d) => (Q.has(k) && Number.isFinite(parseFloat(Q.get(k))) ? parseFloat(Q.get(k)) : d), aviso = (x) => { $('#aviso').textContent = x; };

/** Pide el disco al obrero: { L, R, A, S }. Sin archivo, corta la canción de demostración. */
function corta(alIr, archivo = null) {
  return new Promise((ok, mal) => {
    const o = new Worker(new URL('./obrero.js', import.meta.url), { type: 'module' }); o.onerror = (e) => { o.terminate(); mal(new Error(e.message || 'no se ha podido abrir el analizador')); };
    o.onmessage = ({ data: d }) => { if (d.que === 'va') alIr(d.cuanto); else if (d.que === 'hecho') { o.terminate(); for (const m in d.S) d.S[m] = Surco.de(d.S[m], d.A); ok(d); } else { o.terminate(); mal(new Error(d.texto)); } }; if (archivo) carga(archivo, (m, pasa) => o.postMessage(m, pasa ?? []), alIr).catch((e) => { o.terminate(); mal(e); }); else o.postMessage({ que: 'demo' });
  });
}

async function arranca() {
  const lienzo = $('#vista'), renderer = new THREE.WebGLRenderer({ canvas: lienzo, antialias: true, powerPreference: 'high-performance' }); renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5)); renderer.xr.enabled = true; renderer.xr.setReferenceSpaceType('local-floor'); renderer.xr.setFoveation(1); renderer.xr.setFramebufferScaleFactor(num('escala', 1)); renderer.info.autoReset = false;
  lienzo.addEventListener('webglcontextlost', (e) => { e.preventDefault(); aviso('Se ha perdido la tarjeta gráfica. Recarga la página.'); });
  const lote = corta((x) => { $('#corte').style.setProperty('--va', x); }); lote.catch(() => {}); // el disco se va cortando mientras se prepara lo demás
  await Promise.all([700, 500].map((p) => document.fonts.load(`${p} 40px "Barlow Condensed"`))).catch(() => {}); U.tRuido.value = ruido(); pintaSala(renderer);
  const escena = new THREE.Scene(), camara = new THREE.PerspectiveCamera(80, 1, 0.07, 6000), jugador = new Jugador(renderer, camara), manos = new Manos(renderer, jugador.rig), escritorio = new Escritorio(lienzo, jugador), canon = new Canon(), sueltos = new Sueltos(), gato = new Gato(), aguja = new Aguja(), vuelo = new Vuelo(), medidor = Q.has('fps') ? new Medidor(renderer, manos) : null;
  escena.add(boveda(), canon.grupo, sueltos.grupo, gato.malla, vuelo.grupo, jugador.montura, jugador.velo.negro); jugador.montura.add(aguja.grupo);

  let disco = { ...(await lote), nombre: NOMBRE }, surco = null, viaje = null, sonido = null, t = 0, ant = 0, jugando = false, manual = null, roza = 0, vista = { portada: true }; const pide = { gira: 0, freno: 0, lado: 0, prisa: 0 };
  const suelta = manos.mallas.left; // en pantalla, la mano que se ve al frenar: los dedos al frente y la palma en la pared
  const PALMA = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(-0.77, -0.64, 0), new THREE.Vector3(0, 0, 1), new THREE.Vector3(-0.64, 0.77, 0)));

  function prepara(modo) { // el trazado depende del modo
    surco = disco.S[modo] ?? disco.S.gas; viaje = new Viaje(surco); sueltos.pon(surco); vuelo.vacia(); aguja.suelta(); const s = Math.round(disco.A.dura); canon.etiqueta.pon(disco.nombre, `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`);
    viaje.al = (que, d) => ({
      toca: () => { manos.vibran(0.8, 140); vuelo.revienta([0, viaje.p.fondo, -1.3], t, viaje.p.v, 26, 0.5); }, golpe: () => { if (!viaje.vuelo) manos.vibran(0.16 + 0.24 * d.f, 26); }, sale: () => manos.vibran(0.5, 60),
      cae: () => { manos.vibran(1, 200); vuelo.revienta([0, viaje.p.fondo, -1.6], t, viaje.p.v, 110, 1.15, surco.lee(surco.y, d.T1 + 0.25) - surco.lee(surco.y, d.T1) < 0 ? 3 * (surco.lee(surco.y, d.T1 + 0.25) - surco.lee(surco.y, d.T1)) : 0); aguja.suelta(); }, pelusa: () => { vuelo.revienta([0, viaje.p.fondo, -1.2], t, viaje.p.v, 60); aguja.recoge(); manos.vibran(0.5, 70); }, raya: () => { manos.vibran(1, 180); vuelo.revienta([0, viaje.p.fondo, -1.4], t, viaje.p.v, 26, 0.6); }, cruza: () => manos.vibran(0.7, 110), vuelta: () => manos.vibran(0.25, 20),
    })[que]?.();
  }
  prepara('gas');

  const sig = new Siguiente({ yo: 'surco', padre: jugador.montura, renderer, lleva: () => (surco === disco.S.calma ? 'calma' : 'tope'), vibra: vibraMandos(manos), sonido: () => [sonido?.sale.gain, 1], alIr: () => { jugador.velo.hacia(1, 0.5); sonido?.sale.gain.setTargetAtTime(0, sonido.ctx.currentTime, 0.12); return new Promise((r) => setTimeout(r, 550)); } });
  const aMano = () => manos.lados.flatMap((L) => { if (!L.viva) return []; if (!L.fuente.hand) return aMandos({ lados: [L] }); const otra = manos.lados.find((o) => o !== L && o.viva && o.fuente.hand), m = deMano(L.fuente.handedness, L.dedos, otra?.dedos, camara); return m ? [m] : []; });

  function mundo(dt, T) {
    t += dt; viaje.avanza(T, dt, pide); const p = viaje.p, q = viaje.vuelo; U.uT.value = t; U.uVel.value = Math.max(0, viaje.rapidez); U.uGol.value += (p.gol - U.uGol.value) * Math.min(1, dt * 30);
    canon.actualiza(surco, p.s, acota((T - MUSICA) / disco.A.dura), suave(surco.fin, surco.bucle + 2, T), t); sueltos.actualiza(p.s); jugador.situa(viaje.x, p.y); aguja.actualiza(dt, t, p.y - p.fondo > 0.5 ? 0 : p.fondo - p.y, !!q || !viaje.tocado); gato.actualiza(dt, t, p.gol, p.y, !!q);
    if (viaje.rayando && viaje.rapidez > 2 && Math.random() < dt * 60) { vuelo.chispas([Math.random() < 0.5 ? -0.12 : 0.12, p.fondo + 0.06, -1.3], t, viaje.rapidez, 2); manos.vibran(0.15 + 0.3 * Math.random(), 24); } // el diamante, arrancando vinilo
    // la mano contra la pared
    roza += ((q ? 0 : pide.freno) - roza) * Math.min(1, dt * 16); const enVR = renderer.xr.isPresenting;
    if (!enVR && escritorio.activo) { if (suelta.parent !== jugador.montura) jugador.montura.add(suelta); suelta.visible = roza > 0.05; const y = 0.72, z = -0.62, x = surco.pared(p.s - z, p.y + y, -1); suelta.position.set(-(Number.isFinite(x) ? x : 1.2) + 0.05 + 0.35 * (1 - roza), y, z); suelta.quaternion.copy(PALMA); }
    const v = viaje.rapidez; if (roza > 0.08 && v > 2) { const L = enVR ? manos.lados.filter((l) => l.viva && l.frena > 0.1) : [{ punto: suelta.localToWorld(new THREE.Vector3(0, -0.11, 0)) }]; for (const l of L) { const o = l.punto ?? l.puntos[2]; if (Math.random() < dt * 80) vuelo.chispas([o.x, o.y, o.z], t, v, 3); if (l.malla) manos.vibra(l, l.frena * (0.25 + 0.75 * Math.abs(surco.onda(T, l.lado))), 22); } } // se nota la onda en la mano
    vuelo.actualiza(t, jugador.ojo);
  }
  function pinta() {
    if (vista.portada && !renderer.xr.isPresenting) { jugador.montura.position.set(0, 0, 0); jugador.montura.updateMatrixWorld(true); aguja.grupo.visible = false; const k = Math.min(1, camara.aspect / 1.5); camara.position.set(4 - 3 * k, 6.4, 0); camara.rotation.set(-0.02, 0.36 * k - 0.1, 0, 'YXZ'); jugador.montura.updateMatrixWorld(true); } else aguja.grupo.visible = true;
    renderer.info.reset(); renderer.render(escena, camara);
  }
  const encaja = () => { if (renderer.xr.isPresenting) return; renderer.setSize(innerWidth, innerHeight, false); camara.aspect = innerWidth / innerHeight; camara.fov = camara.aspect < 1 ? 90 : 80; camara.updateProjectionMatrix(); }; addEventListener('resize', encaja); encaja(); jugador.velo.hacia(0, 1);

  let gat = false, Tp = 24; const desfase = num('desfase', 0) / 1000;
  /** Cuánto falta para que este fotograma se vea: uno en pantalla y casi dos en las gafas. */
  const adelanto = () => (renderer.xr.isPresenting ? 0.024 : 0.012) + desfase;
  const cuadro = (ahora) => {
    const ms = ant ? ahora - ant : 14; ant = ahora; const c0 = performance.now(), dt = Math.min(0.05, ms / 1000);
    manos.actualiza(); jugador.actualiza(dt, manos, Math.max(surco.modo.viñeta, renderer.xr.isPresenting && sonido?.parado ? 1 : 0) * suave(9, 24, viaje.rapidez)); if (renderer.xr.isPresenting) cuerpo(jugador, manos, pide, surco, viaje.p.s); else escritorio.pide(dt, pide); if (!jugando) pide.freno = 0;
    if (renderer.xr.isPresenting && jugando && jugador.pendiente <= 0) { if (viaje.acabado) sig.saca({ cabeza: jugador.cabeza, frente: jugador.frente, fin: true }); sig.actualiza(dt, aMano(), jugador.cabeza, jugador.frente); }
    const elige = renderer.xr.isPresenting && (sig.tapada || (sig.abierto && !sig.fin)); if (elige) pide.gira = pide.freno = pide.lado = pide.prisa = 0;
    const g = manos.aprieta(); if (g && !gat && renderer.xr.isPresenting && !elige && !sig.suyo(manos)) accion(); gat = g; // sólo al apretar: quien llega al final acelerando tiene que soltar primero
    if (jugando && sonido?.listo) { if (jugador.pendiente > 0) { pinta(); return; } if (!sonido.gira) { sonido.gira = true; sonido.parado = false; sonido.anda(true); } if (sonido.parado !== elige) { sonido.parado = elige; sonido.anda(!elige); } /* mientras se elige, o con el menú de las gafas, el disco se para */ const T = sonido.reloj.actualiza(Math.min(0.5, ms / 1000), c0, adelanto()); sonido.freno(viaje.vuelo || !viaje.tocado ? 0 : pide.freno); sonido.acelera(pide.freno > 0.01 ? 0 : pide.prisa); mundo(dt, T); sonido.actualiza(viaje.rapidez, viaje.vuelo ? 1 : 0, roza, pide.lado); }
    else if (vista.portada) { Tp += dt * 0.25; if (Tp > 28) Tp = 24; mundo(dt, Tp); }
    pinta(); medidor?.cuadro(ms, performance.now() - c0);
  };
  renderer.setAnimationLoop(cuadro);

  // ---- entrar, repetir y salir ----
  async function oido() {
    if (!sonido) { sonido = new Sonido(); sonido.montado = sonido.monta(); } sonido.listo = false; sonido.ctx.resume(); await sonido.montado; const T0 = num('t', 0); sonido.gira = false; sonido.anda(false); sonido.pon(disco, surco); if (T0) { sonido.ve(T0); viaje.pon(T0); } sonido.listo = true;
  }
  function repite() { if (!sonido?.listo) return; sig.guarda(true); jugador.velo.a = 1; jugador.velo.hacia(0, 1.4); viaje.pon(0); vuelo.vacia(); sueltos.pon(surco); aguja.suelta(); sonido.ve(0); }
  function accion() { if (viaje.acabado) repite(); }
  function empieza(modo) { sig.guarda(true); prepara(modo); jugando = true; vista.portada = false; U.uVel.value = 0; }
  const fallo = (e) => { console.error(e); aviso(`No se ha podido poner el disco: ${e.message}`); };
  function enPantalla(modo) { jugador.coloca(); empieza(modo); oido().catch(fallo); escritorio.activo = true; jugador.velo.a = 1; jugador.velo.hacia(0, 1.4); $('#portada').hidden = true; document.body.classList.add('dentro'); lienzo.focus(); }
  function aPortada() { sig.guarda(true); sonido?.anda(false); sonido?.ctx.suspend(); if (sonido) sonido.listo = false; jugando = false; escritorio.activo = false; suelta.visible = false; suelta.removeFromParent(); vista.portada = true; vuelo.vacia(); sueltos.pon(surco); viaje.pon(Tp); $('#portada').hidden = false; document.body.classList.remove('dentro'); jugador.coloca(); encaja(); }
  let entrando = false; async function enGafas(modo) {
    if (entrando) return; entrando = true; aviso('');
    try {
      const s = await navigator.xr.requestSession('immersive-vr', { requiredFeatures: ['local-floor'], optionalFeatures: ['hand-tracking', 'layers'] }); s.addEventListener('end', aPortada); s.addEventListener('visibilitychange', () => (s.visibilityState === 'hidden' ? sonido?.ctx.suspend() : sonido?.ctx.resume()));
      suelta.visible = false; suelta.removeFromParent(); empieza(modo); oido().catch(fallo); await renderer.xr.setSession(s); if ([...(s.supportedFrameRates ?? [])].includes(72)) s.updateTargetFrameRate(72).catch(() => {}); $('#portada').hidden = true; s.addEventListener('select', () => sonido?.ctx.resume()); return true;
    } catch (e) { console.warn(e); sonido?.ctx.suspend(); aviso(`No se ha podido entrar en las gafas: ${e.message}`); return false; } finally { entrando = false; }
  }
  document.addEventListener('visibilitychange', () => { if (jugando && !renderer.xr.isPresenting) document.hidden ? sonido?.ctx.suspend() : sonido?.ctx.resume(); });
  addEventListener('keydown', (e) => { if (!escritorio.activo || e.repeat || e.ctrlKey || e.metaKey) return; if (e.code === 'Escape') aPortada(); else if (e.code === 'Enter') accion(); else if (e.code === 'KeyR') repite(); });
  const hayVR = !!navigator.xr && await navigator.xr.isSessionSupported('immersive-vr').catch(() => false); document.body.dataset.vr = hayVR ? 'si' : isSecureContext ? 'no' : 'inseguro'; mundo(0.01, Tp); await renderer.compileAsync(escena, camara);
  { // todo pasa una vez por la tarjeta antes de empezar: lo que saliera por primera vez a media canción daría un tirón
    const L = []; escena.add(manos.mallas.left, manos.mallas.right); escena.traverse((o) => { L.push([o, o.visible]); o.visible = true; }); renderer.render(escena, camara); for (const [o, v] of L) o.visible = v; escena.remove(manos.mallas.left, manos.mallas.right);
  }
  // ---- tu canción ----
  const botones = [...document.querySelectorAll('[data-modo], #sin-gafas')], mia = $('#mia'); let cortando = false;
  async function pone(archivo) {
    if (!archivo || cortando || jugando) return; cortando = true; for (const b of botones) b.disabled = true; mia.disabled = true; const c = $('#corte'); c.classList.add('trabaja'); c.style.setProperty('--va', 0); aviso(`Cortando el disco de «${titulo(archivo.name)}»…`);
    try { const d = await corta((x) => c.style.setProperty('--va', x), archivo); disco = { ...d, nombre: titulo(archivo.name) }; prepara('gas'); viaje.pon(Tp); const n = disco.A.saltos.length; aviso(`«${disco.nombre}» está lista. ${n ? `Tiene ${n} ${n === 1 ? 'salto' : 'saltos'}.` : 'Es tranquila: no tiene saltos.'}`); }
    catch (e) { if (!(e instanceof Pega)) console.error(e); aviso(e instanceof Pega ? e.message : `No se ha podido cortar el disco: ${e.message}`); }
    finally { cortando = false; for (const b of botones) b.disabled = false; mia.disabled = false; mia.value = ''; c.classList.remove('trabaja'); }
  }
  mia.disabled = false; mia.addEventListener('change', () => pone(mia.files[0])); addEventListener('dragover', (e) => e.preventDefault()); addEventListener('drop', (e) => { e.preventDefault(); pone(e.dataTransfer?.files[0]); });
  for (const b of document.querySelectorAll('[data-modo]')) { b.disabled = false; b.addEventListener('click', () => (hayVR ? enGafas : enPantalla)(b.dataset.modo)); } $('#sin-gafas').hidden = !hayVR; $('#sin-gafas').addEventListener('click', () => enPantalla('gas')); document.body.classList.add('listo');
  if (hayVR) { const v = await viene('surco'), modo = v?.ritmo === 'calma' ? 'calma' : 'gas'; if (v && !await enGafas(modo)) { aviso(''); botonSeguir(() => enGafas(modo)); } }
  window.__surco = { THREE, renderer, escena, camara, jugador, manos, sig, canon, sueltos, vuelo, aguja, gato, pide, U, vista, mundo, pinta, prepara, empieza, repite, enPantalla, adelanto, corta, mano: () => { escritorio.activo = true; }, get sonido() { return sonido; }, get surco() { return surco; }, get viaje() { return viaje; }, get disco() { return disco; }, listo: true };
}
arranca().catch((e) => { console.error(e); aviso(/webgl/i.test(e.message) ? 'Este navegador no puede usar WebGL2, y sin él no hay disco.' : `Algo ha fallado al preparar el disco: ${e.message}`); });
