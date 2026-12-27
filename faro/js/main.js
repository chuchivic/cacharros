// Parámetros de la URL: ?fps panel de rendimiento · ?modo=sentado|pie entra directamente en pantalla · ?grande=5 la primera ola grande asoma a los 5 s · ?rayo=5 el primer relámpago cae a los 5 s · ?barco=5 el barco asoma a los 5 s de entrar · ?voz=5 la primera voz de la radio · ?calma=5 empieza a amainar (los tres, desde que se entra) · ?noche=20 se entra con 20 minutos de anochecer (de 0 a 30) · ?t=40 congela el tiempo (capturas) · ?tex=512 texturas más ligeras · ?escala=0.8 resolución en las gafas · ?hz=90 frecuencia de la pantalla, para ver cuánto margen queda
import * as THREE from 'three';
import { U, cielo } from './mundo.js';
import { piezas, SALA, LAMPARA, RADIO, CUADERNO, VIDRIOS } from './sala.js';
import { cargaLuz } from './luz.js';
import { pintaTexturas } from './texturas.js';
import { matInterior, geometria } from './interior.js';
import { mar, mueveMar } from './mar.js';
import { piedra, haz } from './fuera.js';
import { vidrios, llama } from './cristal.js';
import { Jugador, Escritorio } from './jugador.js';
import { Manos } from './manos.js';
import { Medidor } from './fps.js';
import { Oleada } from './oleada.js';
import { Efectos } from './efectos.js';
import { Sonido, PREPARA } from './sonido.js';
import { Vibra } from './vibra.js';
import { Temporal } from './temporal.js';
import { Ventana } from './ventana.js';
import { Lluvia } from './lluvia.js';
import { Cuaderno } from './cuaderno.js';
import { pintaDiario } from './diario.js';
import { Agarres } from './agarre.js';
import { Taza, Sombras, GLSL_CAFE } from './sueltos.js';
import { Huellas } from './huellas.js';
import { Radio } from './radio.js';
import { Quinque } from './quinque.js';
import { Barco } from './barco.js';
import { Noche } from './noche.js';
import { Vista, trocea } from './vista.js';
import { Siguiente, viene, botonSeguir } from '../../virtual/siguiente.js';

const Q = new URLSearchParams(location.search), num = (k, d) => (Q.has(k) && isFinite(+Q.get(k)) && Q.get(k) !== '' ? +Q.get(k) : d), $ = (s) => document.querySelector(s), FIJO = Q.has('t') ? num('t', 40) : null;
const respira = () => new Promise((r) => setTimeout(r, 0));

async function arranca() {
  const lienzo = $('#vista'), renderer = new THREE.WebGLRenderer({ canvas: lienzo, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5)); renderer.setClearColor(0x1e262f); renderer.xr.enabled = true; renderer.xr.setReferenceSpaceType('local-floor'); renderer.xr.setFoveation(1); renderer.xr.setFramebufferScaleFactor(num('escala', 1)); renderer.info.autoReset = false;
  lienzo.addEventListener('webglcontextlost', (e) => { e.preventDefault(); aviso('Se ha perdido la tarjeta gráfica. Recarga la página.'); });
  const escena = new THREE.Scene(); escena.matrixWorldAutoUpdate = true; const camara = new THREE.PerspectiveCamera(72, 1, 0.04, 1400), avance = $('#avance');
  const cuecen = pintaTexturas(renderer, num('tex', 1024), async (f) => { avance.style.transform = `scaleX(${f * 0.8})`; await respira(); }); // mientras se compilan, se levanta la sala
  const P = piezas(), pieza = (n) => P.find((p) => p.nombre === n), [diario, T] = await Promise.all([pintaDiario(), cuecen, cargaLuz(P)]); U.tA.value = T.tA; U.tB.value = T.tB; U.tAgua.value = T.tAgua; U.tRuido.value = T.tRuido; U.tGotas.value = T.tGotas; avance.style.transform = 'scaleX(0.9)'; await respira();
  const mat = matInterior(), cafe = { value: new THREE.Vector3() }, matCafe = matInterior({ propios: { uCafe: cafe }, atributos: 'uniform float uTiembla, uT; uniform vec3 uCafe;', deforma: 'float r = length(p.xz); if (r > 0.001) { float fa = r * 620.0 - uT * 46.0, bo = 1.0 - smoothstep(0.034, 0.0385, r); p.y += uTiembla * 0.0007 * sin(fa) * bo; n = normalize(n + vec3(p.x / r, 0.0, p.z / r) * uTiembla * -0.34 * cos(fa)); } ' + GLSL_CAFE }), M = {}; for (const p of P) { if (p.nombre === 'hojas' || p.nombre === 'mandos') continue; if (p.nombre === 'sala') { const tercio = (x) => (x < -0.55 ? 0 : x < 0.55 ? 1 : 2), fila = (z, x) => 3 * z + (z === 1 ? 2 - x : x); M.sala = trocea(geometria(p), mat, (x, y, z) => fila(tercio(z), tercio(x)), (puntos) => ({ puntos, dentro: true }), { orden: 1, nombre: 'sala' }); escena.add(M.sala); continue; } // nueve trozos en zigzag: los vecinos salen juntos
    const m = M[p.nombre] = new THREE.Mesh(geometria(p), p.nombre === 'cafe' ? matCafe : mat); m.position.set(...p.lugar); m.name = p.nombre; escena.add(m); }
  const H = haz(), MAR = mar(), fuego = llama(); escena.add(cielo(), MAR, piedra(), H, vidrios()); M.lampara.add(fuego); M.taza.add(M.cafe); M.cafe.position.set(0, 0, 0);
  const jugador = new Jugador(renderer, camara, M.silla); escena.add(jugador.rig, jugador.fundido.malla, jugador.marca, jugador.arco);
  const manos = new Manos(renderer, jugador.rig), escritorio = new Escritorio(lienzo, jugador), medidor = Q.has('fps') ? new Medidor(renderer, manos, () => situaciones()) : null;
  const oleada = new Oleada({ primera: num('grande', undefined) }), efectos = new Efectos(M), vibra = new Vibra(manos), temporal = new Temporal({ primero: num('rayo', undefined), }), ventana = new Ventana(M, manos), lluvia = new Lluvia();
  const agarres = new Agarres(manos), cuaderno = new Cuaderno(M, manos, pieza('hojas'), pieza('cuaderno'), diario.textura), taza = new Taza(M.taza, manos, cuaderno), radio = new Radio(pieza('mandos'), manos), quinque = new Quinque(M, manos, fuego), barco = new Barco({ cuando: num('barco', undefined) }), noche = new Noche({ desde: num('noche', 0) }), huellas = new Huellas(manos, lluvia, ventana), sombras = new Sombras([{ s: taza, ancho: 0.075, largo: 0.075 }, { s: cuaderno, ancho: 0.185, largo: 0.135, giro: CUADERNO.giro, caja: 1 }], manos, cuaderno);
  radio.malla.position.set(...RADIO.lugar); taza.cafe = cafe; agarres.apunta(ventana, taza, cuaderno.hoja_, cuaderno, radio, quinque); cuaderno.tapado = () => taza.estado === 'quieto' && Math.abs(cuaderno.encima(taza.p.x, taza.p.z) - taza.p.y) < 0.01;
  escena.add(efectos.grupo, lluvia.grupo, radio.malla, barco.malla, sombras.malla); let sonido = null, suena = false;
  oleada.alOir = (ev) => { if (sonido?.ctx.state === 'running') sonido.golpe(ev, sonido.ctx.currentTime + Math.max(0.005, ev.t - t - sonido.tarda)); }; oleada.alVer = (ev) => { efectos.golpe(ev); lluvia.rocia(ev); };
  temporal.alOir = (r) => { if (sonido?.ctx.state === 'running') sonido.trueno(r, sonido.ctx.currentTime + Math.max(0.005, r.llega - t - sonido.tarda)); }; temporal.alLlegar = (r) => efectos.trueno(r);
  const suene = (fn) => { if (sonido?.ctx.state === 'running') fn(sonido); }; ventana.alSonar = (que, f) => suene((s) => s.hoja(que, f)); taza.alSonar = (que, f) => suene((s) => { s.situa('taza', taza.p); s.taza(que, f); }); cuaderno.alSonar = (que, f) => suene((s) => { s.situa('cuaderno', cuaderno.p); s.cuaderno(que, f); }); radio.alSonar = (que, f) => suene((s) => s.perilla(que, f)); radio.alHablar = (v) => suene((s) => s.habla(v)); quinque.alSonar = (que) => suene((s) => s.quinque(que)); temporal.alCaer = (r) => suene((s) => s.chasca(r.f));
  for (const c of [ventana, taza, cuaderno, radio, quinque]) c.alTocar = (L, v, s) => vibra.toque(L, v, s); huellas.alRozar = (L, v) => { if (v > 0.05) vibra.toque(L, 0.05 + 0.17 * v * (0.5 + 0.5 * Math.random()), 0.03); }; quinque.alMover = () => { efectos.pend.vx += 0.1; efectos.pend.vz += 0.06; };
  vibra.tocaAntes = (p, m) => ventana.toca(p, m); jugador.asoma = (p) => ventana.asoma(p);
  let llegado = false; function oido(si) { // el sonido sólo puede nacer de un gesto: el clic con el que se entra
    suena = si; if (!si) { sonido?.ctx.suspend(); return; }
    if (!sonido) { if (!llegado && navigator.userActivation && !navigator.userActivation.hasBeenActive) { addEventListener('pointerdown', () => { if (suena) oido(true); }, { once: true }); return; } sonido = new Sonido(new AudioContext({ latencyHint: 'interactive' })); }
    sonido.ctx.resume();
  }
  document.addEventListener('visibilitychange', () => { if (!renderer.xr.isPresenting && suena) document.hidden ? sonido?.ctx.suspend() : sonido?.ctx.resume(); });
  const encaja = () => { if (renderer.xr.isPresenting) return; renderer.setSize(innerWidth, innerHeight, false); camara.aspect = innerWidth / innerHeight; camara.updateProjectionMatrix(); }; addEventListener('resize', encaja); encaja(); jugador.coloca();

  // los objetos para ir a otra experiencia: manteniendo B o Y o, sin mandos, el índice en la muñeca izquierda mientras se mira
  const sig = new Siguiente({ yo: 'faro', padre: escena, luz: 0.8, vibra: (i, f, ms) => { const g = manos.lados[i].fuente?.gamepad, m = g?.hapticActuators?.[0] ?? g?.vibrationActuator; m?.pulse?.(Math.min(1, f), ms)?.catch?.(() => {}); }, alIr: () => { sonido?.final.gain.setTargetAtTime(0, sonido.ctx.currentTime, 0.12); return jugador.fundido.a_(1, 0.5); },
    cabe: (p) => { const m = SALA.medio - 0.3; p.x = Math.min(m, Math.max(-m, p.x)); p.z = Math.min(m, Math.max(-m, p.z)); const s = Math.abs(p.x) + Math.abs(p.z), tope = SALA.medio + SALA.lado - 0.42; if (s > tope) { p.x *= tope / s; p.z *= tope / s; } } });
  const jM = new THREE.Vector3(), jD = new THREE.Vector3(), munecaTocada = (L) => { const O = manos.lado('left'), d = L.dedos.joints?.['index-finger-tip'], w = O?.dedos.joints?.wrist; if (L.fuente.handedness !== 'right' || !O?.fuente?.hand || !d?.visible || !w?.visible) return false; d.getWorldPosition(jD); w.getWorldPosition(jM); return jD.distanceTo(jM) < 0.055 && jM.sub(jugador.cabeza).normalize().dot(jugador.frente) > 0.8; };
  const aMano = () => manos.lados.flatMap((L, i) => (!L.malla || !L.malla.visible ? [] : [{ id: i, agarre: L.agarre, punto: manos.hueco(L, jM).toArray(), aprieta: L.aprieta && !L.cogida, boton: !L.fuente.hand && !!L.fuente.gamepad?.buttons[5]?.pressed, muneca: !!L.fuente.hand && munecaTocada(L), sinMandos: !!L.fuente.hand }])); agarres.veda = (L) => sig.ocupa(manos.lados.indexOf(L));
  let t = FIJO ?? 0, ant = 0; const luzLlama = new THREE.Vector3(), mira = { cabeza: jugador.cabeza, frente: jugador.frente, sentado: true };
  function mundo(dt) {
    if (FIJO === null) t += dt; U.uT.value = t; temporal.ojo = 2 - Math.min(1, quinque.luz); temporal.actualiza(t, 0.05 + (sonido?.tarda ?? 0), dt); noche.actualiza(t); oleada.mar = temporal.mar; mueveMar(t, temporal.mar); oleada.actualiza(t, PREPARA + (sonido?.tarda ?? 0));
    ventana.actualiza(dt, t, temporal.racha); quinque.actualiza(dt, t); radio.calla = barco.pasando; radio.actualiza(dt, t); barco.actualiza(t); lluvia.actualiza(dt, t, temporal.racha); huellas.actualiza(dt); const og = oleada.grande(t); U.uGrande.value.set(og.x, og.z, og.s, og.a); MAR.alza(og); U.uSubida.value = oleada.subida;
    const g = t * 2 * Math.PI / 20; U.uHaz.value.set(Math.cos(g), Math.sin(g)); H.rotation.y = -g; // una vuelta cada 20 s; con dos haces, un destello cada 10
    M.eje.rotation.y = -g; M.rueda.rotation.x = g * 0.8; M.pinon.rotation.x = -g * 0.8 * 60 / 14; M.regulador.rotation.y = g * 17;
    noche.ventana(Math.pow(Math.abs(Math.sin(g)), 40));
    efectos.actualiza(dt, t, ventana.aire, og); // lámpara, vidrios, espuma y polvo
    mira.sentado = jugador.modo === 'sentado'; cuaderno.pasaTiempo(dt, t, cuaderno.estado === 'cogido' ? 0 : ventana.aire, mira); taza.actualiza(dt, efectos.baila, mira); M.cafe.visible = taza.hayCafe !== false;
    M.lampara.updateMatrixWorld(); luzLlama.set(0, LAMPARA.llama + 0.015, 0).applyMatrix4(M.lampara.matrixWorld); U.uLamp.value.copy(luzLlama); U.uLampI.value = (1 + 0.035 * Math.sin(t * 7.3) * Math.sin(t * 2.9) + 0.03 * Math.sin(t * 17.1) * Math.sin(t * 1.3)) * efectos.llama * quinque.luz; sombras.actualiza();
  }
  const situaciones = () => { // en qué está quien mira: para el medidor
    const l = [jugador.modo === 'sentado' ? 'sentado' : 'de pie'], c = jugador.cabeza; if (VIDRIOS.some((v) => { const x = c.x - v.o[0], z = c.z - v.o[2], u = x * v.U[0] + z * v.U[2], h = c.y - v.o[1]; return u > -0.1 && u < v.w + 0.1 && h > -0.1 && h < v.h + 0.1 && Math.abs(x * v.n[0] + z * v.n[2]) < 0.35; })) l.push('cara al cristal');
    if (ventana.abierta > 0.3) l.push('ventana abierta'); if (quinque.luz < 0.1) l.push('quinqué apagado'); if (oleada.visto?.f > 0.6 && t - oleada.visto.t < 3) l.push('golpe de ola'); if (temporal.luz > 0.05) l.push('relámpago'); if (manos.lados.some((L) => L.cogida)) l.push('algo en la mano'); return l;
  };
  const frente = new THREE.Vector3(), ojo = new THREE.Vector3(), arriba = new THREE.Vector3();
  function pinta() {
    if (renderer.xr.isPresenting) { ojo.copy(jugador.cabeza); frente.copy(jugador.frente); } else { camara.updateWorldMatrix(true, false); ojo.setFromMatrixPosition(camara.matrixWorld); camara.getWorldDirection(frente); }
    if (renderer.xr.isPresenting) vista.gafas(jugador.vistas, jugador.rig); else vista.camara(camara); vista.recorta(); renderer.info.reset(); lluvia.pinta(renderer); renderer.render(escena, camara);
  }
  renderer.setAnimationLoop((ahora) => {
    const ms = ant ? ahora - ant : 14; ant = ahora; const c0 = performance.now(), dt = Math.min(0.1, ms / 1000);
    manos.actualiza(dt); if (renderer.xr.isPresenting && jugador.pendiente <= 0) sig.actualiza(dt, aMano(), jugador.cabeza, jugador.frente); agarres.actualiza(); mundo(dt); agarres.acopla(dt); jugador.actualiza(dt, manos); if (renderer.xr.isPresenting) vibra.actualiza(dt, t, oleada.visto, temporal.trueno, temporal.lluvia * (0.4 + 0.6 * temporal.racha)); escritorio.actualiza(dt); pinta(); if (suena && sonido) { const c = renderer.xr.isPresenting ? renderer.xr.getCamera() : camara; arriba.setFromMatrixColumn(c.matrixWorld, 1); sonido.oye(ojo, frente, arriba); sonido.actualiza(t, oleada.altura(t), dt, { racha: temporal.racha, lluvia: temporal.lluvia, abierta: ventana.abierta, aire: ventana.aire, papel: cuaderno.ruido, clima: temporal.clima, mar: temporal.mar, radio, roce: huellas.roce }); sonido.posada = taza.estado === 'quieto'; if (cuaderno.estado !== 'quieto') sonido.situa('cuaderno', cuaderno.p); if (taza.estado !== 'quieto') sonido.situa('taza', taza.p); } medidor?.cuadro(ms, performance.now() - c0);
  });

  // todo compilado antes de abrir la puerta: lo que se compila a media sesión es un tirón
  const vista = new Vista(); vista.apunta(escena); escena.add(...manos.guantes); await renderer.compileAsync(escena, camara); escena.remove(...manos.guantes);

  // ---- entrada ----
  const portada = $('#portada'), hayVR = !!navigator.xr && await navigator.xr.isSessionSupported('immersive-vr').catch(() => false); let entrando = false;
  const empieza = () => { barco.sesion(t); noche.sesion(t); efectos.calienta = lluvia.calienta = 1; if (Q.has('voz')) radio.sig = t + num('voz', 0); if (Q.has('calma')) temporal.gira = t + num('calma', 0); };
  function enPantalla(modo) { oido(true); empieza(); jugador.ponModo(modo); escritorio.activo = true; portada.hidden = true; document.body.classList.add('dentro'); lienzo.focus(); }
  function aPortada() { sig.guarda(true); oido(false); noche.sesion(null); escritorio.activo = false; portada.hidden = false; document.body.classList.remove('dentro'); jugador.ponModo('sentado'); encaja(); }
  async function enGafas(modo) {
    if (entrando) return false; entrando = true; aviso(''); oido(true); // antes de cualquier espera, mientras dura el gesto
    try {
      const s = await navigator.xr.requestSession('immersive-vr', { requiredFeatures: ['local-floor'], optionalFeatures: ['layers', 'hand-tracking'] }); jugador.modo = modo; s.addEventListener('end', aPortada); s.addEventListener('select', () => { if (suena && sonido?.ctx.state !== 'running') sonido?.ctx.resume(); }, { once: true }); s.addEventListener('visibilitychange', () => { if (suena) s.visibilityState === 'hidden' ? sonido?.ctx.suspend() : sonido?.ctx.resume(); });
      await renderer.xr.setSession(s); empieza(); const hz = num('hz', 72); if ([...(s.supportedFrameRates ?? [])].includes(hz)) s.updateTargetFrameRate(hz).catch(() => {}); portada.hidden = true; return true;
    } catch (e) { console.warn(e); oido(false); aviso(`No se ha podido entrar en las gafas: ${e.message}`); return false; } finally { entrando = false; }
  }
  for (const b of document.querySelectorAll('[data-modo]')) { b.disabled = false; b.addEventListener('click', () => (hayVR ? enGafas : enPantalla)(b.dataset.modo)); }
  $('#sin-gafas').hidden = !hayVR; $('#sin-gafas').addEventListener('click', () => enPantalla('pie')); document.body.dataset.vr = hayVR ? 'si' : isSecureContext ? 'no' : 'inseguro';
  const TECLAS = {
    KeyV: () => ventana.alterna(), KeyQ: () => quinque.alterna(), KeyE: () => cuaderno.hoja(1), KeyZ: () => cuaderno.hoja(-1), KeyJ: () => radio.mueve(-0.02), KeyK: () => radio.mueve(0.02), KeyP: () => radio.pulsa(),
    KeyO: () => oleada.provoca(), KeyL: () => temporal.relampago({ az: 0.1 }), KeyB: () => barco.llama(t), KeyX: () => radio.habla(), KeyC: () => temporal.alterna(), // para probar
  };
  addEventListener('keydown', (e) => { if (e.code === 'Escape' && escritorio.activo) aPortada(); if (!escritorio.activo || e.repeat || e.ctrlKey || e.metaKey) return; TECLAS[e.code]?.(); });
  document.body.classList.add('listo'); if (medidor) medidor.carga = Math.round(performance.now()); avance.style.transform = 'scaleX(1)'; if (Q.has('modo')) enPantalla(Q.get('modo') === 'pie' ? 'pie' : 'sentado');
  if (hayVR && await viene('faro')) { llegado = true; if (!await enGafas('sentado')) { aviso(''); botonSeguir(() => enGafas('sentado')); } } // quien llega de otra sigue dentro, sentado
  window.__faro = { THREE, renderer, escena, camara, jugador, manos, medidor, U, M, enGafas, oleada, efectos, vibra, temporal, ventana, lluvia, cuaderno, taza, radio, quinque, barco, noche, sombras, huellas, agarres, sig, diario, vista, get sonido() { return sonido; }, listo: true, pinta, avanza: (s, h = 1 / 72) => { for (let q = 0; q < s; q += h) { mundo(h); lluvia.pinta(renderer); } }, pon: (x) => { t = x; mundo(0); } };
}
function aviso(x) { $('#aviso').textContent = x; }
arranca().catch((e) => { console.error(e); aviso(/webgl/i.test(e.message) ? 'Este navegador no puede usar WebGL2, y sin él no hay faro.' : `Algo ha fallado al preparar la sala: ${e.message}`); });
