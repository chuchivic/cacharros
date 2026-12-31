// Remolino: remover óleo con la espátula sobre una losa. La pintura va en obrero.js; aquí, las manos, la mesa y las gafas.
// ?sombra=0 quita la sombra de la pintura · ?escala=0.8 resolución en las gafas. Con ?fps, la tarjeta de la mesa enseña los fps y lo que tarda la pintura.
import * as THREE from 'three';
import { W, MM } from './pasta-medidas.js'; import { Losa, ANCHO, FONDO } from './losa.js'; import { Sonido } from './sonido.js'; import { Hilos } from './hilos.js'; import { Alza } from './alza.js'; import { Pared, memoria, retrato } from './cuadros.js'; import { Cajon } from './cajon.js'; import { Fantasma } from './fantasma.js'; import { Siguiente, viene, botonSeguir, deMano } from '../../virtual/siguiente.js'; import { tubo, espatula, mando, mesa, trapo, lampara, sala, lienzo, Guante, peine, PEINE_ALZA } from './cosas.js';
const Q = new URLSearchParams(location.search), $ = (s) => document.querySelector(s), V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), lim = (v, a, b) => Math.min(b, Math.max(a, v));
const PUNTOS = 1000 / MM, ESPATULA = { ancho: 27, largo: 11 }, DEDO = { ancho: 13, largo: 13, cabe: 3, plano: 0.4 };
const PEINES = [{ ancho: 40, largo: 5, puas: 8, diente: 3.4 }, { ancho: 42.5, largo: 6, puas: 17, diente: 7.5 }]; // en puntos de la losa: el fino y el ancho
const COLORES = [['amarillo', '#f2c500', 'Amarillo'], ['bermellon', '#d23a28', 'Rojo'], ['laca', '#a82f68', 'Carmín'], ['ultramar', '#1c4fa3', 'Ultramar'], ['blanco', '#f4f2ea', 'Blanco']];

function arranca() {
  const cv = $('#vista'), r = new THREE.WebGLRenderer({ canvas: cv, antialias: true, powerPreference: 'high-performance' }); r.setPixelRatio(Math.min(devicePixelRatio, 2)); r.xr.enabled = true; r.xr.setReferenceSpaceType('local-floor'); r.xr.setFoveation(0.6); r.xr.setFramebufferScaleFactor(parseFloat(Q.get('escala')) || 1);
  const escena = new THREE.Scene(), cam = new THREE.PerspectiveCamera(42, 1, 0.03, 20), losa = new Losa(r, Q.get('sombra') !== '0'), puesto = new THREE.Group(); escena.add(sala(), puesto, new THREE.HemisphereLight(0x8fa3c8, 0x4a2a18, 0.55));
  // todo cuelga de la losa, que se coloca delante de quien mira
  const T = losa.grupo, LUZ = losa.u.uLuz.value; puesto.add(T); const lamp = lampara(LUZ); const tabla = mesa(); T.add(tabla, lamp); const paño = trapo(); paño.position.set(0.4, -0.027, 0.06); paño.rotation.y = 0.2; T.add(paño);
  const tubos = COLORES.map(([id, c, n], i) => { const t = tubo(c, n, c), lado = i - (COLORES.length - 1) / 2; t.id2 = id; t.casa = V(lado * 0.12, -0.011, -0.3); t.giroCasa = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, Math.PI + lado * 0.1, 0)); t.position.copy(t.casa); t.quaternion.copy(t.giroCasa); T.add(t); t.hilo = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 14, 1, true).translate(0, -0.5, 0), new THREE.MeshStandardMaterial({ color: c, roughness: 0.25 })); t.hilo.visible = false; T.add(t.hilo); return t; });
  // los peines: se cogen como los tubos. En pantalla, un toque lo deja en la mano (`fijo`) hasta otro toque en él
  const peines = PEINES.map((forma) => { const p = peine(forma); Object.assign(p, { forma, casa: V(), giroCasa: new THREE.Quaternion(), medio: V(), de: null }); T.add(p); return p; }); let fijo = null;
  const ponPeines = (an, b, ya) => peines.forEach((p, i) => { p.casa.set(an ? -0.18 + i * 0.15 : 0.425 + i * 0.065, -0.023, an ? 0.455 + b : -0.2); p.giroCasa.setFromEuler(new THREE.Euler(PEINE_ALZA, an ? -Math.PI / 2 : 0, 0, 'YXZ')); p.medio.set(0, 0, 0.055).applyAxisAngle(V(0, 1, 0), an ? -Math.PI / 2 : 0).add(p.casa); if (ya && !p.de) { p.position.copy(p.casa); p.quaternion.copy(p.giroCasa); } });
  const buscaPeine = (p, r = 0.06) => peines.filter((x) => !x.de && Math.hypot(x.medio.x - p.x, x.medio.z - p.z) < r).sort((a, b) => a.medio.distanceTo(p) - b.medio.distanceTo(p))[0]; const lleva = (u) => u.tubo || u.peine;
  const dur = mando('Dureza', 'cremoso', 'espeso'), vel = mando('Giro', 'parada', 'rápida'), mandos = [dur, vel]; let dureza = 0.6; dur.pon(dureza); vel.pon(0); T.add(dur, vel); dur.usa = (v) => ponDureza(v); vel.usa = (v) => ponGiro(v); dur.vale = () => dureza; vel.vale = () => plato.quiere; const REPOSO = V(-0.43, -0.022, 0.17), giroReposo = new THREE.Quaternion();
  const datos = lienzo(512, 192, () => {}), tarjeta = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.075).rotateX(-Math.PI / 2 + 0.5), new THREE.MeshBasicMaterial({ map: datos })); tarjeta.position.set(-0.45, 0.005, -0.25); tarjeta.rotation.y = 0.35; T.add(tarjeta);
  const utiles = [0, 1].map((id) => { const e = espatula(); e.visible = false; T.add(e); return { id, e, pinta: null, tubo: null, peine: null, v: 0, gordo: 0, moja: 0, sube: 1, lleva: 0 }; });

  // ---- el obrero: se le manda lo acumulado en cuanto acaba lo anterior, así nunca se le junta cola ----
  const O = new Worker(new URL('./obrero.js', import.meta.url), { type: 'module' }); let cola = [], libre = false, llega = null, msP = 0, listo = false; O.postMessage([]); O.onerror = (e) => aviso(`No se ha podido preparar la pintura: ${e.message || 'el hilo no arranca'}`);
  O.onmessage = ({ data }) => { llega = llega ? { ...data, L: [...llega.L, ...data.L], hilos: [...llega.hilos, ...data.hilos], hojas: data.hojas.map((h, i) => h ?? llega.hojas[i]) } : data; if (data.solo) return; msP = msP * 0.9 + data.ms * 0.1; libre = true; if (!cola.length) espera = false; if (!listo) { listo = true; msP = 0; document.body.classList.add('listo'); } };
  const reparte = () => { if (llega) { losa.pon(llega.L); hilos.llega(llega.hilos); llega.hojas.forEach((h, i) => { if (h) { utiles[i].lleva = h.lleva; utiles[i].e.pasta.pon(h); manos[i].guante.unta(h); } }); llega = null; } if (libre && cola.length) { O.postMessage(cola); cola = []; libre = false; } };
  const ponDureza = (v) => { if (Math.abs(v - dureza) < 0.004) return; if ((v * 10 | 0) !== (dureza * 10 | 0)) son?.toque(300 - 120 * v, 0.05); dureza = v; dur.pon(v); cola = cola.filter((o) => o.que !== 'dureza'); cola.push({ que: 'dureza', v }); };
  // ---- la losa que gira: `a` ángulo, `v` velocidad, `s` cuánto se han apartado las cosas para dejarle sitio. Al parar se pone recta ----
  const RAPIDA = 2.6, VUELTA = Math.PI * 2, plato = { quiere: 0, a: 0, v: 0, s: 0, meta: null, get recta() { return !this.quiere && !this.a && !this.v; } }; let cuelgaLuego = false;
  const ponGiro = (v) => { v = v < 0.06 ? 0 : v; if (Math.abs(v - plato.quiere) < 0.004) return; if ((v * 10 | 0) !== (plato.quiere * 10 | 0) || !v) son?.toque(180 + 160 * v, 0.05); plato.quiere = v; vel.pon(v); };
  function giraPlato(dt) {
    const va = plato.quiere > 0 && !alza.fuera, viva = va || plato.a || plato.v, s = lim(plato.s + (viva ? dt / 0.35 : -dt / 0.5), 0, 1); if (s !== plato.s) { plato.s = s; sitios(); } if (!viva) return;
    if (va) { plato.meta = null; if (s < 0.7) return; const holgura = utiles.some((u) => u.v || u.chorro) ? lim(45 / Math.max(msP, 1), 0.3, 1) : 1; plato.v += (RAPIDA * plato.quiere * holgura - plato.v) * (1 - Math.exp(-dt * 2.5)); plato.a = (plato.a + plato.v * dt) % VUELTA; } // si la pintura no da abasto, gira más despacio
    else { plato.meta ??= Math.round((plato.a + plato.v * 0.3) / VUELTA) * VUELTA; plato.v = lim(plato.v + (30 * (plato.meta - plato.a) - 11 * plato.v) * dt, -3.2, 3.2); plato.a += plato.v * dt; if (Math.abs(plato.a - plato.meta) < 0.0015 && Math.abs(plato.v) < 0.02) { plato.a = plato.v = 0; plato.meta = null; son?.toque(140, 0.08); } }
    if (!alza.fuera) { losa.giro = plato.a; losa.cuerpo.quaternion.setFromAxisAngle(V(0, 1, 0), plato.a); }
  }
  const aviso = (t) => { $('#aviso').textContent = t; };
  let son = null, oye = true; const suena = () => { try { if (!son) { son = new Sonido(); if (!oye) son.volumen(0, 0.001); } son.ctx.resume(); } catch { /* sin sonido se puede jugar igual */ } };

  // ---- levantar la losa y colgarla ----
  const pared = new Pared(); puesto.add(pared.grupo); let foto = null, espera = false;
  const alza = new Alza(losa, {
    hay: () => { let s = 0; for (let i = 0; i < losa.alto.length; i += 37) s += losa.alto[i]; return s * 37 / losa.alto.length > 0.03; },
    cuelga: () => { const n = pared.elige(); foto = { n, id: Date.now(), ...retrato(r, losa, alza.luz) }; son?.toque(340, 0.1); return T.matrixWorld.clone().invert().multiply(pared.sitio(n)); },
    llega: () => { const { n, id, textura, tira, imagen } = foto; foto = null; pared.pon(n, id, textura, tira); son?.toque(120, 0.3); for (const m of manos) if (m.f) vibra(m, 0.5, 60); cola = cola.filter((o) => o.que === 'dureza' || o.que === 'seca'); cola.push({ que: 'nueva' }); hilos.vacia(); espera = true; borrada = false; guia.aprende('cuelga'); mira.t = 1.3;
      imagen().then((b) => memoria.guarda({ id, sitio: n, imagen: b })).then(() => cajon.cuenta()).catch((e) => { console.warn(e); aviso('El cuadro está colgado, pero este navegador no lo ha podido guardar: al salir se pierde.'); }); },
    lista: () => !espera && !cola.length && libre, alCoger: () => { for (const u of utiles) { hilos.corta(u); u.ult = null; u.pinta = null; } son?.toque(210, 0.12); }, alPosar: () => son?.toque(140, 0.2) });
  const cajon = new Cajon({ cuelga: () => { suena(); if (!plato.recta && alza.hay()) { ponGiro(0); cuelgaLuego = true; return; } if (!alza.sola() && !alza.fuera) aviso('La losa está limpia: echa óleo antes.'); else { aviso(''); mira.va = true; } }, quita: (id) => pared.quita(id) });
  memoria.todos().then((t) => pared.carga(t)).then(() => cajon.cuenta()).catch((e) => console.warn(e));
  // en pantalla, la cámara acompaña a la losa hasta la pared y vuelve
  const mira = { va: false, t: 0, k: 0, p: V(), q: new THREE.Quaternion() };
  const acompaña = (dt) => { if (mira.va && alza.estado === 'nueva' && (mira.t -= dt) < 0) mira.va = false; if (!alza.fuera) mira.va = false; const va = mira.va && (alza.estado === 'pared' || alza.estado === 'nueva'); mira.k = lim(mira.k + (va ? dt / 0.9 : -dt / 0.9), 0, 1); const k = mira.k * mira.k * (3 - 2 * mira.k); if (!k) { cam.position.copy(mira.p); cam.quaternion.copy(mira.q); return; }
    if (va && alza.fin) mira.c = alza.fin.p.clone().applyMatrix4(T.matrixWorld); const d = Math.max(0.85, 0.42 / Math.tan(cam.fov * Math.PI / 360) / cam.aspect); cam.position.lerpVectors(mira.p, V(mira.c.x, mira.c.y, mira.c.z + d), k); cam.quaternion.slerpQuaternions(mira.q, new THREE.Quaternion(), k); };

  // ---- los hilos que se estiran al despegar ----
  const hilos = new Hilos({ manda: (o) => cola.push(o), altura: (x, z) => losa.altura(x, z), punto: (x, z) => losa.punto(x, z), sitio: (i, j) => losa.sitio(i, j), ancla: (u, l, s) => (u.yema ? s.copy(l).add(u.yema) : s.copy(l).applyQuaternion(u.e.quaternion).add(u.e.position)), alRomper: (u, r) => { son?.toque(520 + Math.random() * 700, 0.012 + r * 14); const m = manos[u.id]; if (m.f) vibra(m, 0.1 + r * 160, 14); } }); T.add(hilos.malla);
  const despega = (u) => { if (u.ult) hilos.nace(u, u.ult, dureza); u.ult = null; };
  // ---- utensilios: x, z en la losa; hondo es lo que la mano baja de la superficie, en metros ----
  function remueve(u, p, hondo, giro, forma, dt, hoja) { // hoja: { alza, sube }, su inclinación
    const mm = losa.altura(p.x, p.z), toca = hondo > -mm / 1000 && losa.dentro(p.x, p.z, -0.01); u.v = 0; u.gordo = 0; u.seco = 0; if (!toca) { if (u.ult && -hondo - mm / 1000 > 0.0012) despega(u); u.pinta = null; u.moja = 0; return false; }
    // la pasta gruesa retiene un poco el filo
    const [x, y] = losa.punto(p.x, p.z); if (!u.pinta) { hilos.corta(u); u.pinta = [x, y]; son?.toque(170, 0.07); return true; } const k = 1 - Math.exp(-dt / (0.003 + 0.002 * Math.min(mm, 5))), [ax, ay] = u.pinta, bx = ax + (x - ax) * k, by = ay + (y - ay) * k, l = Math.hypot(bx - ax, by - ay);
    if (l > 0.35) { cola.push({ que: 'arrastra', id: u.id, ax, ay, bx, by, giro: giro + losa.giro, aprieta: lim(0.3 + hondo * 28, 0.12, 0.95), ...forma, ...(hoja && { alza: hoja.alza, sube: hoja.sube + losa.giro }) }); u.pinta = [bx, by]; } { const [x, z] = losa.sitio(...u.pinta); u.ult = { x, z, giro, ...forma }; } if (forma.puas) u.ult = null; u.v = l / PUNTOS / dt; u.dtv = dt; u.gordo = lim(mm / 4, 0, 1); u.seco = lim(1 - mm / 0.6, 0, 1); return true;
  }
  function aprieta(t, u, f, dt) { // f: 0..1. Cae a plomo desde la boca
    const p = t.position, sobre = losa.dentro(p.x, p.z, 0.012) && p.y > 0 && p.y < 0.3, va = sobre && f > 0.02; t.hilo.visible = va; u.chorro = va ? f : 0; if (!va) { t.ant = null; return; }
    const [x, y] = losa.punto(p.x, p.z), h = losa.altura(p.x, p.z) / 1000, rr = 0.0044 + 0.0012 * f; t.hilo.position.set(p.x, p.y, p.z); t.hilo.scale.set(rr, Math.max(0.001, p.y - h), rr); const [ax, ay] = t.ant ?? [x, y], l = Math.hypot(x - ax, y - ay), n = Math.max(1, Math.ceil(l / 4)), mm = Math.min(3, dt * 34 * f) / n;
    for (let i = 1; i <= n; i++) cola.push({ que: 'chorro', x: ax + (x - ax) * i / n, y: ay + (y - ay) * i / n, r: 12, color: t.id2, mm: Math.max(mm, l > 3 ? 0.45 * f : 0) }); t.ant = [x, y];
  }
  const seca = (u) => { cola.push({ que: 'seca', id: u.id }); u.lleva = 0; son?.toque(520, 0.1); };
  // el trapo, sobre una losa recién limpiada, la devuelve: vale hasta que se vuelve a pintar
  let borrada = false, nota = null; const guia = new Fantasma(espatula()); T.add(guia.grupo);
  const avisaTrapo = (t) => { nota = t && { t, hasta: performance.now() + 9000 }; if (!r.xr.isPresenting) aviso(t ? `${t}. ${t === 'Losa limpia' ? 'Toca el trapo otra vez y vuelve.' : ''}` : ''); };
  const pasaTrapo = () => { if (borrada) { borrada = false; cola = cola.filter((o) => o.que === 'dureza' || o.que === 'seca'); cola.push({ que: 'recupera' }); hilos.vacia(); son?.toque(300, 0.12); avisaTrapo('Losa recuperada'); } else if (alza.hay()) { limpia(); borrada = true; pintado = 0; avisaTrapo('Losa limpia'); } }; let pintado = 0;
  const cuentaPintado = () => { let l = 0, c = 0; for (const u of utiles) { l += u.v * u.dtv || 0; c ||= u.chorro; } pintado += l; if (borrada && (c || pintado > 0.15)) { borrada = false; if (nota) avisaTrapo(null); } return l; };
  const limpia = () => { cola = cola.filter((o) => o.que === 'dureza' || o.que === 'seca'); cola.push({ que: 'limpia' }); hilos.vacia(); for (const u of utiles) u.ult = null; for (const u of utiles) u.pinta = null; son?.toque(420, 0.12); };
  const suelta = (u) => { if (u.peine) { u.peine.de = null; u.peine = null; u.pinta = null; u.v = 0; son?.toque(190, 0.08); } if (!u.tubo) return; u.tubo.hilo.visible = false; u.tubo.ant = null; u.tubo.de = null; u.tubo = null; u.chorro = 0; son?.toque(150, 0.09); };
  const coge = (u, t) => { hilos.corta(u); u.ult = null; u.tubo = t; t.de = u; u.pinta = null; son?.toque(260, 0.1); };
  const cogePeine = (u, p) => { hilos.corta(u); u.ult = null; u.pinta = null; u.peine = p; p.de = u; son?.toque(330, 0.1); };
  /** El peine sigue a la mano, con las púas de través al movimiento: vale para el dedo, el ratón y las manos sin mando. */
  const peinaSolo = (u, p, hondo, y, dt) => { const a = u.pinta; remueve(u, p, hondo, u.dir ??= 0, u.peine.forma, dt); if (a && u.pinta && u.v > 0.02) gira(u, a, dt); const [x, z] = u.pinta ? losa.sitio(...u.pinta) : [p.x, p.z], s = Math.cos(u.dir) < 0 ? Math.PI : 0; u.peine.position.set(x, y, z); u.peine.quaternion.slerp(new THREE.Quaternion().setFromEuler(new THREE.Euler(0, s - u.dir, 0)), 1 - Math.exp(-dt * 16)); };
  /** El filo se pone solo de través a lo que se mueve. */
  const gira = (u, a, dt) => { const g = Math.atan2(u.pinta[1] - a[1], u.pinta[0] - a[0]) + Math.PI / 2 - losa.giro, d = g - u.dir; u.dir += Math.atan2(Math.sin(2 * d), Math.cos(2 * d)) / 2 * Math.min(1, dt * 9); };
  const vuelveACasa = (dt) => { for (const p of peines) if (!p.de) { const k = 1 - Math.exp(-dt * 9), q = p === fijo ? new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), -0.5) : null; p.position.lerp(q ? V(p.casa.x, 0.03, p.casa.z) : p.casa, k); p.quaternion.slerp(q ? p.giroCasa.clone().multiply(q) : p.giroCasa, k); } for (const t of tubos) if (!t.de) { const k = 1 - Math.exp(-dt * 9); t.position.lerp(t.casa, k); t.quaternion.slerp(t.giroCasa, k); } };
  const sombra = (i, a, b, ra, rb) => { const A = losa.u.uA.value[i], B = losa.u.uB.value[i]; if (!a) { A.w = 0; return; } const c = Math.cos(losa.giro), s = Math.sin(losa.giro); A.set(a.x * c - a.z * s, a.y, a.x * s + a.z * c, ra); B.set(b.x * c - b.z * s, b.y, b.x * s + b.z * c, rb); };

  $('#son').addEventListener('click', (e) => { oye = !oye; e.currentTarget.setAttribute('aria-pressed', oye); suena(); son?.volumen(oye ? 0.9 : 0); });

  // ---- las gafas ----
  // para ir a otra experiencia sin quitárselas: B o Y mantenido, o un dedo en la otra muñeca. Mientras se elige, las manos no pintan
  const velo = new THREE.Mesh(new THREE.SphereGeometry(0.2, 16, 12), new THREE.MeshBasicMaterial({ color: 0, transparent: true, opacity: 0, side: THREE.BackSide, depthTest: false, depthWrite: false })); velo.renderOrder = 99; velo.visible = false; velo.hacia = 0; escena.add(velo);
  const sig = new Siguiente({ yo: 'remolino', padre: escena, pista: false, renderer: r, vibra: (h, f, ms) => { const m = manos.find((x) => x.f?.handedness === h); if (m) vibra(m, f, ms); }, alIr: () => { velo.hacia = 1; son?.volumen(0); return new Promise((ok) => setTimeout(ok, 550)); } });
  const aMano = () => manos.flatMap((m, i) => { const f = m.f; if (!f) return []; if (f.hand) { const o = manos[1 - i], x = m.mano.visible && deMano(f.handedness, m.mano, o.f?.hand && o.mano.visible ? o.mano : null, cam); return x ? [x] : []; } if (!m.rayo.visible) return []; const b = f.gamepad?.buttons ?? []; return [{ id: f.handedness, agarre: m.rayo, punto: [0, -0.012, -0.05], aprieta: (b[0]?.value ?? 0) > 0.5 || (b[1]?.value ?? 0) > 0.5, boton: !!b[5]?.pressed }]; });
  const ojos = V(), frente = V(), elige = (dt) => { const c = r.xr.getCamera(); ojos.setFromMatrixPosition(c.matrixWorld); frente.set(0, 0, -1).transformDirection(c.matrixWorld); if (!centrar) sig.actualiza(dt, aMano(), ojos, frente); velo.position.copy(ojos); velo.material.opacity = lim(velo.material.opacity + (velo.hacia ? dt : -dt) / 0.5, 0, 1); velo.visible = velo.material.opacity > 0; };
  /** Cuánto se levanta la hoja de la losa y hacia dónde sube. La hoja ya sube un poco hacia el mango (`alza` en cosas.js). */
  const cuesta = (q) => { const n = V(0, 0.952, -0.305).applyQuaternion(q); if (n.y < 0) n.negate(); return { alza: Math.acos(Math.min(1, n.y)), sube: Math.atan2(-n.z, -n.x) }; };
  const INCLINA = new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), 0.35);
  const manos = [0, 1].map((i) => { const m = { u: utiles[i], rayo: r.xr.getController(i), mano: r.xr.getHand(i), guante: new Guante(), f: null, ap: false, q: new THREE.Quaternion() }; escena.add(m.rayo, m.mano, m.guante.m); m.rayo.addEventListener('connected', (e) => { m.f = e.data; }); m.rayo.addEventListener('disconnected', () => { m.f = null; suelta(m.u); }); return m; });
  const inv = new THREE.Matrix4(), giroInv = new THREE.Quaternion(), dir = V(), eje = V(), pt = V(), ABAJO = new THREE.Quaternion().setFromEuler(new THREE.Euler(-1.15, 0, 0)); let centrar = 0, secar = [0, 0], frota = [0, 0], teniaA = false;
  /** Delante de quien mira y a su altura: el centro de la losa queda a unos 65 cm de los ojos. Es para estar sentado: nunca sube más que una mesa, aunque se entre de pie. */
  const MESA = [0.45, 0.76], DE_PIE = 1.42; let alColocar = 0, sentada = 0;
  function coloca() { const x = r.xr.getCamera(), p = V().setFromMatrixPosition(x.matrixWorld); alColocar = p.y; sentada = 0; const d = V(0, 0, -1).transformDirection(x.matrixWorld); if (Math.hypot(d.x, d.z) < 0.2) d.set(0, 1, 0).transformDirection(x.matrixWorld); d.y = 0; d.normalize(); puesto.position.set(p.x + d.x * 0.4, lim(p.y - 0.5, ...MESA), p.z + d.z * 0.4); puesto.rotation.y = Math.atan2(-d.x, -d.z); T.rotation.x = 0.1; puesto.updateMatrixWorld(true); }
  /** Si se colocó con alguien de pie y ya se ha sentado, se coloca otra vez, que al sentarse uno se echa atrás. */
  function siSeSienta(dt) { if (centrar || alColocar < DE_PIE || alza.fuera || utiles.some((u) => u.pinta || lleva(u))) { sentada = 0; return; } sentada = r.xr.getCamera().matrixWorld.elements[13] < Math.min(DE_PIE, alColocar - 0.2) ? sentada + dt : 0; if (sentada > 0.8) coloca(); }
  function enGafas(m, i, dt) {
    const { u, f } = m, e = u.e; e.visible = false; m.guante.m.visible = false; sombra(i, null); const nada = () => { u.v = 0; u.pinta = null; u.ult = null; hilos.corta(u); }; if (!f) { suelta(u); nada(); return; }
    const J = f.hand ? m.mano.joints : null, D = J?.['index-finger-tip'], P = J?.['thumb-tip']; let fuerza = 0, puesta = !!m.rayo.visible, prende = false;
    if (f.hand) { puesta = !!D && m.mano.visible; if (!puesta) { suelta(u); nada(); return; } m.guante.m.visible = true; m.guante.pon(J); const d = D.position.distanceTo(P.position); m.ap = d < (m.ap ? 0.032 : 0.018); fuerza = m.ap ? lim((0.032 - d) / 0.016, 0.35, 1) : 0; }
    else { if (!puesta) { nada(); return; } const v = f.gamepad?.buttons[0]?.value ?? 0; m.ap = v > (m.ap ? 0.25 : 0.4); fuerza = lim((v - 0.5) / 0.5, 0, 1); prende = !!f.gamepad?.buttons[1]?.pressed; }
    // la punta, en coordenadas de la losa
    if (f.hand) pt.copy(D.position); else pt.set(0, -0.012, -0.1).applyMatrix4(m.rayo.matrixWorld); pt.applyMatrix4(inv); u.yema = f.hand ? (u.yema ?? V()).copy(pt) : null; m.q.copy(giroInv).multiply(m.rayo.quaternion);
    const coger = f.hand ? D.position.clone().add(P.position).multiplyScalar(0.5).applyMatrix4(inv) : pt;
    prende ||= m.ap; const nuevo = prende && !m.prendia; m.prendia = prende;
    if (sig.abierto || sig.yendo) { suelta(u); alza.suelta(i, false); u.mando = false; nada(); m.antes = m.ap; if (!f.hand) { e.visible = true; e.position.copy(pt); e.quaternion.copy(m.q).multiply(INCLINA); } return; }
    if (alza.manos.has(i)) { u.v = 0; u.pinta = null; m.antes = m.ap; if (prende) { alza.mueve(i, coger, m.q); const alto = alza.enAlto; if (alto && !m.alto) vibra(m, 0.5, 50); m.alto = alto; return; } alza.suelta(i); }
    if (m.ap && !m.antes && !lleva(u)) for (const x of mandos) if (coger.distanceTo(V().copy(x.tira.position).add(x.position)) < (alza.cerca(coger) ? 0.035 : 0.07)) { u.mando = x; vibra(m, 0.4, 30); }
    if (u.mando) { if (m.ap) { const x = u.mando, a = x.vale(); x.usa(x.lee(coger.x - x.position.x)); if (a !== x.vale()) vibra(m, 0.1 + 0.3 * x.vale(), 15); u.pinta = null; u.v = 0; m.antes = true; return; } u.mando = false; }
    if (m.ap && !m.antes && !lleva(u)) { let mejor = null, q = 0.09; for (const x of peines) { const l = x.medio.distanceTo(coger); if (!x.de && l < 0.075 && l < q) { q = l; mejor = x; } } for (const t of tubos) { if (t.de) continue; for (const z of [0, 0.05, 0.1]) { const l = V(0, 0, z).applyQuaternion(t.quaternion).add(t.position).distanceTo(coger); if (l < q) { q = l; mejor = t; } } } if (mejor) { if (mejor.forma) cogePeine(u, mejor); else coge(u, mejor); vibra(m, 0.5, 40); } } m.antes = m.ap; if (!m.ap) suelta(u); if (!prende) m.agarra = false; else if (nuevo && !lleva(u) && !plato.recta && alza.cerca(coger)) { ponGiro(0); m.agarra = true; } // girando no se levanta: antes se frena y se pone recta
    if ((nuevo || m.agarra) && !lleva(u) && plato.recta && alza.coge(i, coger, m.q)) { m.agarra = false; hilos.corta(u); u.pinta = null; u.ult = null; u.v = 0; vibra(m, 0.4, 40); return; }
    if (u.tubo) { const t = u.tubo; if (f.hand) { t.quaternion.copy(ABAJO); t.position.set(0, 0, -0.06).applyQuaternion(ABAJO).add(pt); } else { t.quaternion.copy(m.q); t.position.copy(pt); } t.position.y = Math.max(t.position.y, losa.dentro(pt.x, pt.z) ? losa.altura(pt.x, pt.z) / 1000 + 0.004 : -0.01); u.v = 0; u.pinta = null; aprieta(t, u, fuerza, dt); if (u.chorro) vibra(m, 0.12 + 0.2 * Math.random() * fuerza, 20); sombra(i, t.position, V(0, 0, 0.12).applyQuaternion(t.quaternion).add(t.position), 0.007, 0.018); return; }
    if (u.peine) {
      if (f.hand) peinaSolo(u, pt, 0.022 - pt.y, losa.dentro(pt.x, pt.z, -0.01) ? Math.max(pt.y - 0.02, 0.0005) : pt.y - 0.02, dt);
      else { eje.set(1, 0, 0).applyQuaternion(m.q); remueve(u, pt, -pt.y, Math.atan2(eje.z, eje.x), u.peine.forma, dt); const [x, z] = u.pinta ? losa.sitio(...u.pinta) : [pt.x, pt.z]; u.peine.position.set(x, losa.dentro(pt.x, pt.z, -0.01) ? Math.max(pt.y, 0.0005) : pt.y, z); u.peine.quaternion.copy(m.q).multiply(INCLINA); }
      sombra(i, u.peine.position, V(0, 0.06, 0.09).applyQuaternion(u.peine.quaternion).add(u.peine.position), 0.013, 0.009); if (u.v > 0.01) vibra(m, lim(u.v / 0.5, 0, 1) * (0.1 + 0.5 * u.gordo) * (0.5 + Math.random()), 14); return;
    }
    if (f.hand) { const a = V().copy(J['index-finger-phalanx-intermediate'].position).applyMatrix4(inv); remueve(u, pt, 0.008 - pt.y, 0, DEDO, dt); sombra(i, pt, a, 0.007, 0.009); }
    else {
      eje.set(1, 0, 0).applyQuaternion(m.q); const giro = Math.atan2(eje.z, eje.x); remueve(u, pt, -pt.y, giro, ESPATULA, dt, cuesta(m.q.clone().multiply(INCLINA))); const [x, z] = u.pinta ? losa.sitio(...u.pinta) : [pt.x, pt.z];
      e.visible = true; e.position.set(x, losa.dentro(pt.x, pt.z, -0.01) ? Math.max(pt.y, 0.0005) : pt.y, z); e.quaternion.copy(m.q).multiply(INCLINA); sombra(i, e.position, V(0, 0.05, 0.1).applyQuaternion(e.quaternion).add(e.position), 0.013, 0.008);
      if (u.v > 0.01) vibra(m, lim(u.v / 0.5, 0, 1) * (0.08 + (0.3 + 0.4 * dureza) * u.gordo) * (0.6 + 0.8 * Math.random()), 20);
    }
    // el trapo: apoyarse limpia la espátula; la losa solo se limpia frotando segundo y medio, no con la mano quieta encima
    const enPaño = Math.abs(pt.x - paño.position.x) < 0.09 && Math.abs(pt.z - paño.position.z) < 0.11 && pt.y < 0.03; if (enPaño && secar[i] >= 0) { const a = secar[i]; secar[i] += dt; vibra(m, 0.15, 20); if (a <= 0.35 && secar[i] > 0.35 && u.lleva > 0.03) { seca(u); vibra(m, 0.5, 60); } m.paso = m.paso ?? pt.clone(); const v = pt.distanceTo(m.paso) / dt; m.paso.copy(pt); m.frota = (m.frota ?? 0) + (Math.min(v, 1) - (m.frota ?? 0)) * Math.min(1, dt * 8); if (m.frota > 0.08) frota[i] += dt; if (frota[i] > 1.6) { pasaTrapo(); vibra(m, 0.7, 120); secar[i] = -1; } } else if (!enPaño) { secar[i] = frota[i] = 0; m.paso = null; m.frota = 0; }
  }
  const vibra = (m, a, ms) => m.f?.gamepad?.hapticActuators?.[0]?.pulse?.(lim(a, 0, 1), ms);

  // ---- la pantalla: el dedo o el ratón remueve; si empieza en un tubo, lo coge ----
  const rayo = new THREE.Raycaster(), dedos = new Map(), plano = new THREE.Plane(), nd = new THREE.Vector2();
  const enLosa = (e, alto) => { nd.set(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2); rayo.setFromCamera(nd, cam); const n = V(0, 1, 0).transformDirection(T.matrixWorld); plano.setFromNormalAndCoplanarPoint(n, V(0, alto, 0).applyMatrix4(T.matrixWorld)); const p = rayo.ray.intersectPlane(plano, V()); return p && T.worldToLocal(p); };
  cv.addEventListener('pointerdown', (e) => {
    if (r.xr.isPresenting || alza.fuera) return; suena(); document.body.classList.add('jugando'); const u = utiles.find((x) => !x.dedo); if (!u) return; const p = enLosa(e, 0); if (!p) return; if (Math.abs(p.x - paño.position.x) < 0.09 && Math.abs(p.z - paño.position.z) < 0.11) { const L = utiles.filter((x) => x.lleva > 0.03); if (L.length) L.forEach(seca); else pasaTrapo(); return; }
    const mo = mandos.find((x) => Math.abs(p.x - x.position.x) < 0.1 && p.z > x.position.z - 0.035 && p.z < x.position.z + 0.08); if (mo) { cv.setPointerCapture(e.pointerId); u.dedo = e.pointerId; u.mando = mo; dedos.set(e.pointerId, u); mo.usa(mo.lee(p.x - mo.position.x)); return; } cv.setPointerCapture(e.pointerId); u.dedo = e.pointerId; u.p = p; u.dir = u.dir ?? 0; dedos.set(e.pointerId, u);
    const pe = buscaPeine(p); if (pe) { cogePeine(u, pe); u.toque = fijo === pe ? 'deja' : 'coge'; u.usado = false; fijo = null; return; }
    if (fijo && !fijo.de && losa.dentro(p.x, p.z)) { cogePeine(u, fijo); u.toque = null; u.pinta = null; return; }
    if (p.z < -FONDO / 2 + 0.005 && (plato.recta || !losa.dentro(p.x, p.z))) { const t = tubos.filter((x) => !x.de && Math.abs(x.casa.x - p.x) < 0.065).sort((a, b) => Math.abs(a.casa.x - p.x) - Math.abs(b.casa.x - p.x))[0]; if (t) coge(u, t); }
  });
  cv.addEventListener('pointermove', (e) => { const u = dedos.get(e.pointerId); if (u?.mando) { const p = enLosa(e, 0); if (p) u.mando.usa(u.mando.lee(p.x - u.mando.position.x)); } else if (u) u.p = enLosa(e, 0) ?? u.p; else if (e.pointerType === 'mouse') { const p = enLosa(e, 0); cv.style.cursor = p && (losa.dentro(p.x, p.z) || p.z < -FONDO / 2 || Math.abs(p.x - paño.position.x) < 0.09 || mandos.some((x) => Math.abs(p.x - x.position.x) < 0.1 && Math.abs(p.z - x.position.z - 0.02) < 0.06) || buscaPeine(p)) ? 'grab' : ''; } });
  for (const x of ['pointerup', 'pointercancel']) cv.addEventListener(x, (e) => { const u = dedos.get(e.pointerId); if (!u) return; dedos.delete(e.pointerId); if (u.peine && u.toque === 'coge' && !u.usado) fijo = u.peine; if (u.pinta && !lleva(u)) { despega(u); u.sube = 0; } u.dedo = null; u.mando = false; u.pinta = null; u.v = 0; suelta(u); });
  // en pantalla no hay muñeca: el mango cae hacia abajo a la derecha, y la hoja se levanta al empujar y se tumba al tirar
  const MANGO = 1.05;
  function enPantalla(u, i, dt) {
    const e = u.e; sombra(i, null); if ((!u.dedo && u.dedo !== 0) || u.mando || lleva(u)) { u.v = 0; e.visible = i === 0 || u.lleva > 0.03 || u.sube < 0.75; if (u.sube < 0.75 && !u.mando && !lleva(u)) { u.sube += dt; const v = Math.min(1, u.sube * 6) * 0.16; e.position.y += v * dt; e.position.z += v * dt * 0.25; return; } const k = 1 - Math.exp(-dt * 7); pt.copy(REPOSO); if (i) pt.z += 0.06; e.position.lerp(pt, k); e.quaternion.slerp(giroReposo, k); if (!lleva(u)) return; }
    if (u.peine) { const den = losa.dentro(u.p.x, u.p.z); if (den) u.usado = true; peinaSolo(u, u.p, den ? 0.014 : -1, den ? 0.0006 : 0.02, dt); sombra(i, u.peine.position, V(0, 0.06, 0.09).applyQuaternion(u.peine.quaternion).add(u.peine.position), 0.013, 0.009); return; }
    if (u.tubo) { const t = u.tubo; t.quaternion.slerp(new THREE.Quaternion().setFromEuler(new THREE.Euler(-1.0, -0.35, 0)), 1 - Math.exp(-dt * 12)); t.position.lerp(V(u.p.x, 0.032, u.p.z), 1 - Math.exp(-dt * 22)); aprieta(t, u, Math.abs(t.position.y - 0.032) < 0.012 ? 0.8 : 0, dt); sombra(i, t.position, V(0, 0, 0.12).applyQuaternion(t.quaternion).add(t.position), 0.007, 0.018); return; }
    const a = u.pinta; u.alza ??= 0.35; remueve(u, u.p, 0.012, u.dir, ESPATULA, dt, { alza: u.alza, sube: MANGO }); if (a && u.pinta && u.v > 0.02) { const l = Math.hypot(u.pinta[0] - a[0], u.pinta[1] - a[1]) || 1, favor = ((u.pinta[0] - a[0]) * Math.cos(MANGO + losa.giro) + (u.pinta[1] - a[1]) * Math.sin(MANGO + losa.giro)) / l; u.alza += (0.38 - 0.2 * favor - u.alza) * Math.min(1, dt * 10); } if (a && u.pinta && u.v > 0.02) gira(u, a, dt);
    const [x, z] = u.pinta ? losa.sitio(...u.pinta) : [u.p.x, u.p.z]; e.visible = true; e.position.set(x, 0.0008, z); e.quaternion.setFromEuler(new THREE.Euler(0.31 - u.alza, -Math.atan2(Math.sin(u.dir), Math.abs(Math.cos(u.dir)) + 0.25) * 0.6 + 0.35, 0, 'YXZ')); sombra(i, e.position, V(0, 0.05, 0.1).applyQuaternion(e.quaternion).add(e.position), 0.013, 0.008);
  }
  /** Dónde va cada cosa, en vertical o a lo ancho, y apartada para que las esquinas de la losa pasen al girar. */
  let vertical = false; function sitios(ya) {
    const an = vertical, { s } = plato, b = an ? 0.145 * s : 0; paño.position.set(an ? 0.2 : 0.4 + 0.085 * s, -0.027, an ? 0.325 + b : 0.06); dur.position.set(an ? -0.235 : -0.49, -0.022, an ? 0.262 + b : 0.05); vel.position.set(an ? -0.03 : -0.49, -0.022, an ? 0.262 + b : -0.1);
    REPOSO.set(an ? 0.02 : -0.43, -0.022, an ? 0.375 + b : 0.16); ponPeines(an, b, ya); for (const t of tubos) t.casa.z = -0.3 - 0.095 * s; tabla.scale.z = an ? 1.25 : 1; tabla.position.z = an ? 0.1 : 0; tarjeta.visible = !an; if (!r.xr.isPresenting) encuadra();
  }
  /** Sin gafas la cámara mira la losa desde donde estarían los ojos, y en vertical se aleja hasta que cabe a lo ancho. */
  function encaja() { if (r.xr.isPresenting) return; r.setSize(innerWidth, innerHeight, false); cam.aspect = innerWidth / innerHeight; const an = vertical = cam.aspect < 1; puesto.position.set(0, 0.75, 0); puesto.rotation.y = 0; T.rotation.x = 0.1; for (const o of lamp.tulipa) o.visible = !an; giroReposo.setFromEuler(new THREE.Euler(0, an ? -Math.PI / 2 : 0.25, 0)); sitios(true); }
  function encuadra() { const an = vertical, d = Math.max(0.98, (an ? 0.345 + 0.055 * plato.s : 0.66) / Math.tan(cam.fov * Math.PI / 360) / cam.aspect), a = an ? 1.12 : 0.95; cam.position.set(0, 0.75 + Math.sin(a) * d, Math.cos(a) * d); cam.lookAt(0, 0.75 + (an ? 0 : 0.03), an ? 0.02 : -0.05); cam.updateProjectionMatrix(); mira.p.copy(cam.position); mira.q.copy(cam.quaternion); }
  addEventListener('resize', encaja); encaja();

  // ---- cada fotograma ----
  let ant = 0, cuenta = 0, suma = 0, peor = 0; const escribe = (a, b, px = 76) => datos.pinta((x) => { x.fillStyle = '#efe7d6'; x.fillRect(0, 0, 512, 192); x.fillStyle = '#2a2018'; x.font = `700 ${px}px Georgia, serif`; x.fillText(a, 26, 84, 460); x.font = '42px Georgia, serif'; x.fillText(b, 26, 154, 460); }); escribe('Remolino', 'óleo sobre mármol'); const conFps = Q.has('fps'); let pista = '';
  r.setAnimationLoop((ahora) => {
    const ms = ant ? ahora - ant : 14, dt = lim(ms / 1000, 0.001, 0.05); ant = ahora; const vr = r.xr.isPresenting;
    if (vr) { if (centrar > 0 && r.xr.getCamera().matrixWorld.elements[13] !== 0 && --centrar === 0) coloca(); const A = manos.some((m) => m.f?.gamepad?.buttons[4]?.pressed); if (A && !teniaA) coloca(); teniaA = A; siSeSienta(dt); }
    T.updateMatrixWorld(true); inv.copy(T.matrixWorld).invert(); giroInv.setFromRotationMatrix(inv);
    if (vr) { elige(dt); manos.forEach((m, i) => enGafas(m, i, dt)); } else utiles.forEach((u, i) => enPantalla(u, i, dt)); giraPlato(dt); if (cuelgaLuego && plato.recta) { cuelgaLuego = false; if (alza.sola()) { aviso(''); mira.va = true; } } alza.actualiza(dt); if (alza.fuera) { sombra(0, null); sombra(1, null); } losa.cuerpo.updateWorldMatrix(false, true); losa.u.uInv.value.copy(losa.cuerpo.matrixWorld).invert(); const avance = cuentaPintado(), ocupado = utiles.some((u) => u.pinta || lleva(u) || u.mando || (u.dedo ?? null) !== null) || alza.manos.size;
    const enseña = guia.actualiza(dt, { libre: listo && !ocupado && plato.recta && !alza.fuera && !sig.abierto && !sig.yendo && !mira.k, avance, conDedo: vr && manos.some((m) => m.f?.hand), vr, altura: (x, z) => losa.altura(x, z) }); pared.actualiza(dt, enseña || alza.enAlto || alza.estado === 'pared'); if (!vr) acompaña(dt); vuelveACasa(dt); hilos.actualiza(dt); reparte();
    const a = utiles[0].v * (utiles[0].gordo + 0.2) > utiles[1].v * (utiles[1].gordo + 0.2) ? utiles[0] : utiles[1]; son?.actualiza(dt, a.v, a.gordo ?? 0, a.seco ?? 0, Math.max(utiles[0].chorro ?? 0, utiles[1].chorro ?? 0));
    if (nota && performance.now() > nota.hasta) avisaTrapo(null); if (vr && nota) { const p = nota.t; if (p !== pista) { pista = p; escribe(p, p === 'Losa limpia' ? 'Frota otra vez y vuelve' : 'Está como la dejaste', 60); } } else if (vr && !conFps) { const p = manos.some((m) => m.f?.hand) ? 'Un dedo en la otra muñeca: otra experiencia' : 'Mantén B o Y: otra experiencia'; if (p !== pista) { pista = p; escribe('Levanta la losa y cuélgala', p, 44); } }
    if (vr && conFps) { cuenta++; suma += ms; peor = Math.max(peor, ms); if (suma > 1000) { escribe(`${Math.round(1000 * cuenta / suma)} fps`, `pintura ${msP.toFixed(0)} ms · peor ${peor.toFixed(0)}`); cuenta = suma = peor = 0; } }
    r.render(escena, cam);
  });

  // ---- entrar y salir ----
  async function entra() {
    const b = $('#entrar'); b.disabled = true; aviso(''); suena(); let s = null; for (const o of lamp.tulipa) o.visible = true; fijo = null; vertical = false; sitios(true);
    try { s = await navigator.xr.requestSession('immersive-vr', { requiredFeatures: ['local-floor'], optionalFeatures: ['hand-tracking', 'layers'] }); for (const u of utiles) { suelta(u); hilos.corta(u); u.ult = null; u.sube = 1; u.dedo = null; u.pinta = null; u.e.visible = false; } dedos.clear();
      s.addEventListener('end', () => { alza.deja(); cajon.cuenta(); sig.guarda(true); velo.hacia = 0; velo.material.opacity = 0; velo.visible = false; pista = ''; for (const m of manos) { m.guante.m.visible = false; m.f = null; suelta(m.u); hilos.corta(m.u); m.u.ult = null; m.u.yema = null; m.u.pinta = null; } b.disabled = false; escribe('Remolino', 'óleo sobre mármol'); setTimeout(encaja); }); s.addEventListener('visibilitychange', () => (s.visibilityState === 'hidden' ? son?.ctx.suspend() : son?.ctx.resume())); s.addEventListener('selectstart', suena); centrar = 36; sig.guarda(true); await r.xr.setSession(s); r.xr.getReferenceSpace()?.addEventListener('reset', () => { centrar = 12; }); if ([...(s.supportedFrameRates ?? [])].includes(72)) s.updateTargetFrameRate(72).catch(() => {}); return true; }
    catch (e) { console.warn(e); s?.end().catch(() => {}); b.disabled = false; aviso(`No se ha podido entrar en las gafas: ${e.message}`); return false; }
  }
  $('#entrar').addEventListener('click', entra); document.addEventListener('visibilitychange', () => { if (!r.xr.isPresenting) document.hidden ? son?.ctx.suspend() : son?.ctx.resume(); });
  (async () => { const hay = !!navigator.xr && await navigator.xr.isSessionSupported('immersive-vr').catch(() => false); document.body.dataset.vr = hay ? 'si' : isSecureContext ? 'no' : 'inseguro'; $('#entrar').hidden = !hay; if (hay && await viene('remolino')) { while (!listo) await new Promise((ok) => setTimeout(ok, 50)); if (!await entra()) { aviso(''); botonSeguir(entra); } } })();
  window.__remolino = { THREE, r, cam, escena, losa, T, puesto, dur, hilos, alza, pared, mira, sig, guia, get borrada() { return borrada; }, get son() { return son; }, get dureza() { return dureza; }, utiles, tubos, peines, plato, vel, ponGiro, get fijo() { return fijo; }, manos, coloca, get ms() { return msP; }, get cola() { return cola.length; }, get listo() { return listo; } };
}
try { arranca(); } catch (e) { console.error(e); $('#aviso').textContent = /webgl/i.test(e.message) ? 'Este navegador no puede usar WebGL2, y sin él no hay losa.' : `Algo ha fallado: ${e.message}`; }
