import * as THREE from 'three';
import { HORAS, ORDEN, U, ponHora } from './horas.js';
import { fachadas, ruido } from './texturas.js';
import { Relieve, Terreno, horizonte, cielo } from './terreno.js';
import { edificios } from './edificios.js';
import { cosas } from './cosas.js';
import { hitos } from './hitos.js';
import { Jugador, Pantalla } from './jugador.js';
import { Plano, dibuja } from './plano.js';
import { Sonido } from './sonido.js';
import { Medidor } from './fps.js';
import { Sombra } from './sombra.js';
import { Siguiente, viene, botonSeguir, deMano } from '../../virtual/siguiente.js';

const $ = (s) => document.querySelector(s), Q = new URLSearchParams(location.search), raiz = document.documentElement, avisa = (t) => { $('#aviso').textContent = t; };
let hechos = 0; const avance = (n) => { hechos = Math.max(hechos, n); $('#avance').style.transform = `scaleX(${hechos})`; };

async function arranca() {
  const lienzo = $('#vista'), renderer = new THREE.WebGLRenderer({ canvas: lienzo, antialias: true, powerPreference: 'high-performance' }); renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5)); renderer.xr.enabled = true; renderer.xr.setReferenceSpaceType('local-floor'); renderer.xr.setFramebufferScaleFactor(+Q.get('escala') || 1); renderer.xr.setFoveation(1); renderer.info.autoReset = false;
  const escena = new THREE.Scene(), camara = new THREE.PerspectiveCamera(68, 1, 0.1, 14000); escena.matrixWorldAutoUpdate = true;

  const pide = async (u, como) => { const r = await fetch('datos/' + u); if (!r.ok) throw new Error(`${u}: ${r.status}`); return r[como](); }, imagen = async (u, op) => createImageBitmap(await pide(u, 'blob'), { colorSpaceConversion: 'none', premultiplyAlpha: 'none', ...op });
  const [B, rel, lej, iSuelo, iLuz, iNoche, iTinte, iLejos, iChoque] = await Promise.all([pide('barrio.json', 'json'), pide('relieve.bin', 'arrayBuffer'), pide('lejos.bin', 'arrayBuffer'), imagen('suelo.png'), imagen('luz.png'), imagen('noche.png'), imagen('tinte.jpg'), imagen('lejos.jpg'), imagen('choque.png')]); avance(0.3);
  const tex = (i, mip = false) => { const t = new THREE.Texture(i); t.flipY = false; t.generateMipmaps = mip; t.minFilter = mip ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter; t.needsUpdate = true; return t; };
  U.uMarco.value.fromArray(B.marco); U.tLuz.value = tex(iLuz); U.tNoche.value = tex(iNoche); U.tRuido.value = ruido();
  const fach = await fachadas(renderer, (a) => avance(0.3 + a * 0.4));

  // por dónde no se pasa: metros hasta la pared, en cada metro del barrio
  const ck = new OffscreenCanvas(1200, 2000).getContext('2d', { willReadFrequently: true }); ck.drawImage(iChoque, 0, 0); const px = ck.getImageData(0, 0, 1200, 2000).data, CH = new Uint8Array(1200 * 2000); for (let i = 0; i < CH.length; i++) CH[i] = px[i * 4]; ck.drawImage(iSuelo, 0, 0); const ps = ck.getImageData(0, 0, 1200, 2000).data, [CA, AC, TI] = [0, 1, 2].map((k) => { const M = new Uint8Array(1200 * 2000); for (let i = 0; i < M.length; i++) M[i] = ps[i * 4 + k]; return M; });
  const [mx, mz] = B.marco, R = new Relieve(rel, B.marco), lee = (M, x, z) => { const u = Math.min(1198.9, Math.max(0, x - mx - 0.5)), v = Math.min(1998.9, Math.max(0, z - mz - 0.5)), i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, k = j * 1200 + i; return ((M[k] * (1 - a) + M[k + 1] * a) * (1 - b) + (M[k + 1200] * (1 - a) + M[k + 1201] * a) * b - 128) / 16; };
  const mundo = { marco: B.marco, en: (x, z) => R.en(x, z), choque: (x, z) => lee(CH, x, z) };

  // dónde hay césped y de qué color: la misma cuenta que pinta el suelo (js/terreno.js)
  const ct = new OffscreenCanvas(iTinte.width, iTinte.height).getContext('2d', { willReadFrequently: true }); ct.drawImage(iTinte, 0, 0); const pt = ct.getImageData(0, 0, iTinte.width, iTinte.height).data;
  const cesped = (x, z) => { if (lee(CA, x, z) > -0.35 || lee(AC, x, z) > -0.12 || lee(TI, x, z) > -0.5 || lee(CH, x, z) > -0.4) return null; const i = (Math.floor((z - mz) / B.marco[3] * iTinte.height) * iTinte.width + Math.floor((x - mx) / B.marco[2] * iTinte.width)) * 4, [r, g, b] = [0, 1, 2].map((k) => Math.pow(pt[i + k] / 255, 2.2) * 0.72); return g - r * 0.86 - 0.003 < 0.008 ? null : [0.05 + r * 0.35, 0.078 + g * 0.35, 0.02 + b * 0.2]; };
  const sombra = new Sombra(renderer), T = new Terreno(R, { suelo: tex(iSuelo), tinte: tex(iTinte, true) }); avance(0.78); await 0; const E = edificios(B, R, fach); avance(0.86); await new Promise((r) => setTimeout(r)); const C = cosas(B, R, { sombra, renderer, cesped }); avance(0.92); const Hi = hitos(B, R); sombra.anade(...E.grupo.children, ...Hi.grupo.children.filter((m) => ['reloj', 'estadio y cúpula'].includes(m.name))); const dibujo = dibuja(B), plano = new Plano(B, dibujo); avance(0.96);
  const j = new Jugador(renderer, camara, mundo), son = new Sonido(), lejosT = tex(iLejos, true); lejosT.anisotropy = 4;
  escena.add(T.grupo, E.grupo, C.grupo, Hi.grupo, horizonte(lej, lejosT, R, B.marco), cielo(), j.rig, j.marca, j.arco, j.fundido.malla); j.rig.add(plano.g);
  for (const o of [T.grupo, E.grupo, C.grupo, Hi.grupo]) { o.traverse((m) => { m.matrixAutoUpdate = false; }); }

  let hora = 'dia', rehaz = true; const pon = (h) => { hora = h; rehaz = true; ponHora(h); son.ponHora(h); j.brillo(h === 'noche' ? 0.12 : h === 'tarde' ? 0.6 : 1); document.querySelectorAll('[data-hora]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.hora === h)); };
  pon(HORAS[Q.get('hora')] ? Q.get('hora') : 'dia'); const cambia = (h) => j.fundido.por(() => pon(h), 0.3);

  // lo que se dibuja cerca se rehace al moverse
  const ult = { x: 1e9, z: 1e9, g: null }, alrededor = (ya) => { const { x, z } = j.cabeza, d = Math.hypot(x - ult.x, z - ult.z); if (!ya && !rehaz && d < (j.gigante ? 30 : 5) && ult.g === j.gigante) return; rehaz = false; Object.assign(ult, { x, z, g: j.gigante }); T.cerca(x, z, j.gigante); E.cerca(x, z, j.gigante); C.cerca(x, z, j.gigante); const mapa = !j.gigante && hora !== 'noche' && Q.get('sombras') !== '0'; Hi.ponSombra(HORAS[hora].sol, !mapa && hora !== 'noche'); if (mapa) sombra.hace(x, R.en(x, z), z, HORAS[hora].sol); else sombra.quita(); };
  const calle = $('#calle'); let ultCalle = ''; const rotula = () => { let n = '', q = 26; for (const [t, a, b, an] of tramos) { const u = j.cabeza.x - a, v = j.cabeza.z - b, l = u * Math.cos(an) + v * Math.sin(an), d = Math.abs(-u * Math.sin(an) + v * Math.cos(an)) + Math.max(0, Math.abs(l) - 6); if (d < q) { q = d; n = t; } } if (n !== ultCalle) { ultCalle = n; if (n) calle.textContent = n; calle.classList.toggle('ve', !!n); } };
  const tramos = B.placas.map((p) => [B.nombres[p[4]], p[0] / 100, p[1] / 100, p[3] / 100]);

  // plano en pantalla
  const dlg = $('#plano'), lp = $('#plano canvas'); lp.width = 1200; lp.height = 2000; const abrePlano = () => { if (j.enVR) { plano.g.visible = !plano.g.visible; return; } if (dlg.open) { dlg.close(); return; } const g = lp.getContext('2d'), x = j.cabeza.x - mx, z = j.cabeza.z - mz; g.drawImage(dibujo, 0, 0); g.save(); g.translate(x, z); g.rotate(-j.giro); g.beginPath(); g.moveTo(0, -30); g.lineTo(19, 22); g.lineTo(0, 10); g.lineTo(-19, 22); g.closePath(); g.fillStyle = '#d2362a'; g.strokeStyle = '#fff'; g.lineWidth = 5; g.stroke(); g.fill(); g.restore(); j.teclas.clear(); dlg.showModal(); };
  const va = (l) => { dlg.close(); j.viaja(l.x, l.z, l.g ?? null); }; lp.addEventListener('click', (e) => { const r = lp.getBoundingClientRect(); va(plano.sitio(mx + (e.clientX - r.left) / r.width * 1200, mz + (e.clientY - r.top) / r.height * 2000)); }); dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });
  for (const l of B.lugares) { const b = Object.assign(document.createElement('button'), { type: 'button' }); b.append(Object.assign(document.createElement('b'), { textContent: l.n }), Object.assign(document.createElement('span'), { textContent: l.t })); b.addEventListener('click', () => va(l)); $('#lugares').append(b); }
  Object.assign(j.avisos, { plano: abrePlano, hora: () => cambia(ORDEN[(ORDEN.indexOf(hora) + 1) % 3]), salto: () => alrededor(true), escala: () => { U.uDens.value = j.gigante ? 0.00009 : 0.00022; raiz.dataset.gigante = j.gigante ? 'si' : 'no'; alrededor(true); }, sale: () => portada(true), pulsa: () => { if (!plano.g.visible || !plano.elegido) return false; const s = plano.elegido; plano.g.visible = false; j.viaja(s.x, s.z, s.g); return true; }, mandos: () => { const L = j.lados.find((l) => l.fuente && l.lado === 'left'); if (L) (L.fuente.hand ? L.rayo : L.puño).add(plano.g); } });

  const pant = new Pantalla(lienzo, j), portada = (si) => { raiz.classList.toggle('dentro', !si); $('#portada').hidden = si ? false : true; $('#barra').hidden = si; pant.activo = !si; if (si) $('#andar').focus(); else lienzo.focus(); };
  $('#andar').addEventListener('click', () => { son.enciende(); portada(false); }); document.querySelectorAll('[data-hora]').forEach((b) => b.addEventListener('click', () => { if (b.dataset.hora !== hora) cambia(b.dataset.hora); }));
  $('#b-plano').addEventListener('click', abrePlano); $('#b-gigante').addEventListener('click', () => j.cambiaTamaño()); $('#b-sonido').addEventListener('click', (e) => { const s = son.alterna(); e.currentTarget.setAttribute('aria-pressed', s); }); $('#b-salir').addEventListener('click', () => portada(true));
  const xr = navigator.xr, puede = globalThis.isSecureContext && xr ? await xr.isSessionSupported('immersive-vr').catch(() => false) : false; raiz.dataset.vr = puede ? 'si' : globalThis.isSecureContext ? 'no' : 'inseguro';
  const enGafas = async () => { try { son.enciende(); avisa(''); const s = await xr.requestSession('immersive-vr', { requiredFeatures: ['local-floor'], optionalFeatures: ['hand-tracking'] }); await renderer.xr.setSession(s); portada(false); $('#barra').hidden = true; s.addEventListener('select', () => son.c?.resume()); s.addEventListener('end', () => { sig.guarda(true); plano.g.visible = false; portada(true); }); return true; } catch (e) { avisa('No se ha podido entrar en las gafas: ' + e.message); return false; } };
  $('#gafas').addEventListener('click', enGafas);

  // ir a otra experiencia: cuelga del jugador, así que mide lo mismo a pie que de gigante
  const vibra = (h, f, ms) => { const g = j.lados.find((L) => L.fuente?.handedness === h)?.fuente?.gamepad, m = g?.hapticActuators?.[0] ?? g?.vibrationActuator; m?.pulse?.(Math.min(1, f), ms)?.catch?.(() => {}); };
  const sig = new Siguiente({ yo: 'parquesol', padre: j.rig, vibra, sonido: () => (son.activo ? [son.sal?.gain, 0.8] : []), alIr: () => { son.sal?.gain.setTargetAtTime(0, son.c.currentTime, 0.12); j.fundido.a_(1, 0.5); return new Promise((r) => setTimeout(r, 550)); } });
  j.ocupa = (id) => (id === 'boton' ? sig.abierto : sig.ocupa(id, 0.06));
  const aMano = () => j.lados.flatMap((L) => { const f = L.fuente; if (!f) return []; if (f.hand) { const m = deMano(f.handedness, L.mano, j.lados.find((o) => o !== L && o.fuente?.hand)?.mano, camara); return m ? [m] : []; } const b = f.gamepad?.buttons; return b ? [{ id: f.handedness, agarre: L.puño, punto: [0, -0.05, 0], aprieta: (b[0]?.value ?? 0) > 0.5 || (b[1]?.value ?? 0) > 0.5, boton: !!b[5]?.pressed }] : []; });
  const cab = new THREE.Vector3(), fr = new THREE.Vector3();
  const elegir = (dt) => { const p = renderer.xr.isPresenting && j.pendiente <= 0 && j.postura(); if (p) sig.actualiza(dt, aMano(), cab.set(p.x, p.y, p.z), fr.set(-Math.sin(p.giro), 0, -Math.cos(p.giro))); };

  const med = Q.has('fps') ? new Medidor(renderer, { lado: (l) => { const L = j.lados.find((k) => k.fuente && k.lado === l); return L && { agarre: L.puño }; } }, () => ['todo', j.gigante ? 'gigante' : 'a pie', hora]) : null;
  const mide = () => { renderer.setSize(innerWidth, innerHeight, false); camara.aspect = innerWidth / innerHeight; camara.updateProjectionMatrix(); }; addEventListener('resize', () => { if (!renderer.xr.isPresenting) mide(); }); mide(); renderer.xr.addEventListener('sessionend', () => setTimeout(mide));
  const [sx, sz, sg] = (Q.get('en') ?? '').split(',').map(Number), ini = Number.isFinite(sz) ? { x: sx, z: sz, g: sg || 0 } : { ...B.lugares[0] }; j.pon(ini.x, ini.z, ini.g); if (Q.has('gigante')) { j.escala = 45; j.pon(ini.x, ini.z, ini.g); j.avisos.escala(); }
  let antes = 0, seg = 0; const cuadro = (t) => {
    const t0 = performance.now(), ms = t - antes, dt = Math.min(0.05, ms / 1000 || 0); antes = t; U.uT.value = Q.has('t') ? +Q.get('t') : U.uT.value + dt; j.actualiza(dt); elegir(dt); alrededor(false); plano.actualiza(j, hora === 'noche' ? 0.5 : 0.95); son.actualiza(dt, j, lee(AC, j.cabeza.x, j.cabeza.z) > 0); if ((seg += dt) > 0.4) { seg = 0; rotula(); }
    renderer.info.reset(); renderer.render(escena, camara); med?.cuadro(ms, performance.now() - t0);
  };
  C.retrata(); renderer.compile(escena, camara); renderer.setAnimationLoop(cuadro); avance(1); raiz.classList.add('listo'); for (const b of ['#gafas', '#andar']) $(b).disabled = false; if (Q.has('ya')) portada(false);
  if (puede && await viene('parquesol') && !await enGafas()) { avisa(''); botonSeguir(enGafas); }
  window.__barrio = { listo: true, sig, THREE, U, renderer, escena, camara, jugador: j, mundo, B, plano, pon, alrededor, tris: E.tris };
}
arranca().catch((e) => { console.error(e); avisa('No se ha podido levantar el barrio: ' + e.message); });
