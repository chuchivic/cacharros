// El cuarto: la entrada a las experiencias virtuales. Una estantería con un objeto por experiencia; se coge uno y se va allí.
// Los objetos, cogerlos y el cambio de página son de siguiente.js; aquí están el sitio, las manos y la vista sin gafas.
import * as THREE from 'three';
import { DEMOS, Siguiente, junta, letrero, letreroCambio, deMano, abiertas, apunta } from './siguiente.js';

const $ = (s) => document.querySelector(s), lim = (x, a, b) => Math.min(b, Math.max(a, x)), V = (...a) => new THREE.Vector3(...a);
const quieto = matchMedia('(prefers-reduced-motion:reduce)').matches, aviso = (t) => { $('#aviso').textContent = t; };
const OJOS = 1.2, POR_BALDA = 5, ALTURAS = [1.13, 0.86, 0.59, 0.32], RADIO = 0.6; // m, con los ojos a 1,20; la estantería sube y baja con quien se sienta

// ---- dónde va cada objeto: arriba las tranquilas y debajo las rápidas, hasta cinco por balda y repartidas ----
const filas = []; for (const t of [true, false]) { const l = Object.keys(DEMOS).filter((id) => !!DEMOS[id].tranquila === t), n = Math.ceil(l.length / Math.ceil(l.length / POR_BALDA)); for (let i = 0; i < l.length; i += n) filas.push(l.slice(i, i + n)); }
const sitios = {}; filas.forEach((f, j) => f.forEach((id, i) => { const a = (i - (f.length - 1) / 2) * 0.4; sitios[id] = { en: [Math.sin(a) * RADIO, ALTURAS[j], -Math.cos(a) * RADIO], giro: -a }; }));

const MIRA = filas.length > 3 ? 0.82 : 0.98, MEDIO = filas.length > 3 ? 0.63 : 0.56; // sin gafas: a qué altura se mira y cuánto se ve hacia cada lado

// ---- la escena: dos mallas con la luz calculada en el sombreador, sin luces de three ----
const LAMPARA = V(1.18, 1.22, -1.35), P = (g, color, en = [0, 0, 0], giro = [0, 0, 0], luce = 0) => ({ g, color, en, giro, luce }), caja = (x, y, z) => new THREE.BoxGeometry(x, y, z), tubo = (a, b, h, n = 24) => new THREE.CylinderGeometry(a, b, h, n);
const MADERA = 0.5; // en el cuarto valor del color: 0 liso, 0.5 madera, 1 con luz propia
const materia = new THREE.ShaderMaterial({ uniforms: { uL: { value: LAMPARA }, uLuz: { value: 1 } },
  vertexShader: 'attribute vec4 aColor; varying vec4 vC; varying vec3 vN, vP; void main(){ vC = aColor; vN = normal; vP = position; gl_Position = projectionMatrix * (modelViewMatrix * vec4(position, 1.0)); }',
  fragmentShader: `uniform vec3 uL; uniform float uLuz; varying vec4 vC; varying vec3 vN, vP;
    float azar(vec2 p){ vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
    float ruido(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(azar(i), azar(i + vec2(1.0, 0.0)), f.x), mix(azar(i + vec2(0.0, 1.0)), azar(i + vec2(1.0, 1.0)), f.x), f.y); }
    void main(){ vec3 n = normalize(vN), l = uL - vP; float d2 = dot(l, l); l /= sqrt(d2); vec3 c = vC.rgb;
      if (vC.a > 0.25 && vC.a < 0.75) { vec2 g = abs(n.y) > 0.5 ? vP.xz : vP.xy; c *= 0.82 + 0.26 * ruido(vec2(g.x * 9.0, g.y * 85.0)) + 0.1 * ruido(vec2(g.x * 30.0, g.y * 260.0)); }
      float dif = max(dot(n, l), 0.0) * 0.75 + 0.25, luna = max(dot(n, normalize(vec3(-0.15, 0.55, -0.8))), 0.0);
      float rincon = min(1.0, 0.45 + 0.55 * smoothstep(0.0, 0.55, min(min(vP.y, 2.5 - vP.y) + abs(n.y), min(2.2 - abs(vP.x) + abs(n.x), 2.2 - abs(vP.z) + abs(n.z)))));
      vec3 luz = vec3(1.0, 0.70, 0.42) * uLuz * dif * 1.75 / (0.55 + d2) + vec3(0.13, 0.17, 0.27) + vec3(0.10, 0.16, 0.28) * luna; luz *= rincon;
      luz = mix(luz, vec3(uLuz), step(0.75, vC.a)); float gris = (azar(gl_FragCoord.xy) - 0.5) / 255.0; gl_FragColor = vec4(min(c * luz, 1.0) + gris, 1.0); }` });

function cuarto() {
  const pared = 0x51606b, suelo = 0x7a5233, blanco = 0xb9b4a6, l = [];
  for (let i = 0; i < 22; i++) l.push(P(caja(0.194, 0.04, 4.4), [suelo, 0x6f4a2e, 0x845a39][(i * 7) % 3], [-2.1 + i * 0.2, -0.02, 0], [0, 0, 0], MADERA)); // tablas
  l.push(P(caja(4.4, 0.02, 4.4), 0x1c130d, [0, -0.045, 0]), P(caja(4.4, 0.1, 4.4), 0x59636a, [0, 2.55, 0]));
  l.push(P(caja(0.1, 2.5, 4.4), pared, [-2.25, 1.25, 0]), P(caja(0.1, 2.5, 4.4), pared, [2.25, 1.25, 0]), P(caja(4.4, 2.5, 0.1), pared, [0, 1.25, 2.25]));
  // la pared del fondo, con el hueco de la ventana: de -1 a 1 y de 0,95 a 2,2
  l.push(P(caja(1.2, 2.5, 0.1), pared, [-1.6, 1.25, -2.25]), P(caja(1.2, 2.5, 0.1), pared, [1.6, 1.25, -2.25]), P(caja(2, 0.95, 0.1), pared, [0, 0.475, -2.25]), P(caja(2, 0.3, 0.1), pared, [0, 2.35, -2.25]));
  for (const x of [-1, 0, 1]) l.push(P(caja(x ? 0.07 : 0.045, 1.25, 0.08), blanco, [x, 1.575, -2.2])); for (const y of [0.95, 2.2]) l.push(P(caja(2.07, 0.07, 0.08), blanco, [0, y, -2.2])); l.push(P(caja(2.2, 0.035, 0.2), blanco, [0, 0.915, -2.13]));
  for (const [x, z, a, b] of [[0, -2.19, 4.4, 0.02], [-2.19, 0, 0.02, 4.4], [2.19, 0, 0.02, 4.4], [0, 2.19, 4.4, 0.02]]) l.push(P(caja(a, 0.09, b), blanco, [x, 0.045, z])); // rodapié
  // cortinas recogidas a los lados
  for (const s of [-1, 1]) for (let i = 0; i < 6; i++) l.push(P(tubo(0.034, 0.042, 1.95, 10), 0x7c3b35, [s * (1.08 + i * 0.055), 1.32, -2.1 + 0.02 * (i % 2)])); l.push(P(tubo(0.012, 0.012, 3, 10), 0x2b2320, [0, 2.32, -2.1], [0, 0, Math.PI / 2]));
  // alfombra, mesita con la lámpara y unos libros
  l.push(P(tubo(1.25, 1.25, 0.012, 64), 0x35586b, [0, 0.006, -0.35]), P(new THREE.RingGeometry(0.98, 1.06, 64), 0xd9b36a, [0, 0.0135, -0.35], [-Math.PI / 2, 0, 0]));
  const [x, , z] = LAMPARA.toArray(); l.push(P(tubo(0.25, 0.25, 0.028, 40), 0x8a5a34, [x, 0.72, z], [0, 0, 0], MADERA), P(tubo(0.024, 0.034, 0.7, 14), 0x5a3a22, [x, 0.36, z], [0, 0, 0], MADERA), P(tubo(0.16, 0.18, 0.025, 32), 0x5a3a22, [x, 0.0125, z], [0, 0, 0], MADERA));
  l.push(P(tubo(0.075, 0.08, 0.02), 0xc9973f, [x, 0.744, z]), P(new THREE.SphereGeometry(0.075, 24, 16).scale(1, 1.25, 1), 0x2f7f8f, [x, 0.845, z]), P(tubo(0.012, 0.012, 0.13, 10), 0xc9973f, [x, 0.99, z]), P(new THREE.CylinderGeometry(0.1, 0.165, 0.2, 40, 1, true), 0xffd49a, [x, 1.13, z], [0, 0, 0], 1), P(new THREE.CylinderGeometry(0.1, 0.165, 0.2, 40, 1, true).scale(-0.99, 1, 0.99), 0xffecc4, [x, 1.13, z], [0, 0, 0], 1));
  let y = 0; for (const [a, h, c, g] of [[0.3, 0.05, 0x9a4a34, 0.2], [0.27, 0.035, 0x3d6b58, -0.15], [0.25, 0.045, 0xc9973f, 0.4]]) { l.push(P(caja(a, h, 0.2), c, [-1.5, y + h / 2, -1.75], [0, g, 0])); y += h; }
  return new THREE.Mesh(junta(l), materia);
}
function estante() {
  const l = [], arco = (r0, r1, a, h) => { const s = new THREE.Shape(); s.absarc(0, 0, r1, Math.PI / 2 - a, Math.PI / 2 + a, false); s.absarc(0, 0, r0, Math.PI / 2 + a, Math.PI / 2 - a, true); s.closePath(); return new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: false, curveSegments: 40 }).rotateX(Math.PI / 2 * -1); }; // tumbado: lo de delante es -z
  filas.forEach((_, j) => l.push(P(arco(0.505, 0.705, 0.98, 0.022), 0x9c6538, [0, ALTURAS[j] - 0.022, 0], [0, 0, 0], MADERA)));
  const alto = ALTURAS[0] + 1; for (const a of [-0.95, -0.32, 0.32, 0.95]) l.push(P(tubo(0.011, 0.011, alto, 12), 0x2b2320, [Math.sin(a) * 0.69, ALTURAS[0] + 0.012 - alto / 2, -Math.cos(a) * 0.69])); // las patas se hunden en el suelo: así vale para cualquier altura
  return new THREE.Mesh(junta(l), materia);
}
// lo de fuera, en un solo plano lejano: luna, estrellas y un pueblo dormido
const uT = { value: 0 }, fuera = new THREE.Mesh(new THREE.PlaneGeometry(40, 22), new THREE.ShaderMaterial({ uniforms: { uT }, vertexShader: 'varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix * (modelViewMatrix * vec4(position, 1.0)); }', fragmentShader: `uniform float uT; varying vec2 vP;
  float azar(vec2 p){ vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
  void main(){ vec2 p = vP; vec3 c = mix(vec3(0.15, 0.23, 0.38), vec3(0.035, 0.06, 0.14), smoothstep(-1.0, 7.0, p.y));
    vec2 g = p * 2.2, i = floor(g); float a = azar(i); vec2 s = vec2(azar(i + 7.3), azar(i + 13.7)) * 0.7 + 0.15; float br = smoothstep(0.86, 1.0, a) * (0.75 + 0.25 * sin(uT * (0.6 + a) + a * 90.0)); c += vec3(0.85, 0.9, 1.0) * br * smoothstep(0.085, 0.02, distance(fract(g), s));
    vec2 m = p - vec2(-3.1, 4.6); float r = length(m), luna = smoothstep(0.62, 0.59, r); c += vec3(0.25, 0.3, 0.4) * exp(-r * 0.75); float mar = smoothstep(0.32, 0.1, distance(m, vec2(0.12, 0.15))) + smoothstep(0.2, 0.06, distance(m, vec2(-0.22, -0.1))); c = mix(c, vec3(0.96, 0.94, 0.86) - 0.1 * min(mar, 1.0), luna);
    float l1 = 0.6 + 0.5 * sin(p.x * 0.33 + 1.0) + 0.22 * sin(p.x * 0.9), l2 = -0.35 + 0.35 * sin(p.x * 0.5 - 0.6) + 0.12 * sin(p.x * 1.7); c = mix(c, vec3(0.055, 0.085, 0.15), smoothstep(0.03, -0.03, p.y - l1)); 
    float en = smoothstep(0.03, -0.03, p.y - l2); c = mix(c, vec3(0.025, 0.04, 0.075), en); vec2 k = p * vec2(2.3, 3.4), q = floor(k); float h = azar(q + 40.0); vec2 w = abs(fract(k) - 0.5); c += en * step(0.72, h) * vec3(1.0, 0.68, 0.3) * smoothstep(0.17, 0.09, max(w.x, w.y)) * (0.5 + 0.5 * azar(q + 3.0)) * smoothstep(-3.6, -1.2, p.y);
    gl_FragColor = vec4(c + (azar(gl_FragCoord.xy) - 0.5) / 255.0, 1.0); }` }));
fuera.position.set(0, 1.4, -16);
function mancha(color, fuerza, suma) { // redondel difuminado: sombra o luz
  return new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: suma ? THREE.AdditiveBlending : THREE.NormalBlending, uniforms: { c: { value: new THREE.Color().setHex(color, THREE.LinearSRGBColorSpace) }, f: { value: fuerza } }, vertexShader: 'varying vec2 vU; void main(){ vU = uv * 2.0 - 1.0; gl_Position = projectionMatrix * (modelViewMatrix * vec4(position, 1.0)); }', fragmentShader: 'uniform vec3 c; uniform float f; varying vec2 vU; void main(){ float r = max(0.0, 1.0 - length(vU)); gl_FragColor = vec4(c, r * r * f); }' });
}

const lienzo = $('#vista'); let r;
try { r = new THREE.WebGLRenderer({ canvas: lienzo, antialias: true, powerPreference: 'high-performance' }); } catch { aviso('Este navegador no puede pintar la escena.'); document.querySelector('#lista').id = 'lista-suelta'; }
const lista = $('#lista') ?? $('#lista-suelta'); for (const id of filas.flat()) { const a = document.createElement('a'); a.href = `../${id}/`; a.textContent = DEMOS[id].nombre; a.dataset.id = id; a.addEventListener('click', () => apunta(id)); lista.append(a, ' '); }
if (r) arranca();

function arranca() {
  r.setPixelRatio(Math.min(devicePixelRatio, 2)); r.xr.enabled = true; r.xr.setReferenceSpaceType('local-floor'); r.xr.setFoveation(0.5);
  const escena = new THREE.Scene(), camara = new THREE.PerspectiveCamera(50, 1, 0.05, 60), mundo = new THREE.Group(), mueble = new THREE.Group(); escena.background = new THREE.Color(0x070b14); escena.add(mundo, camara); mundo.add(cuarto(), fuera, mueble); mueble.add(estante());
  const halo = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.5), mancha(0xffb060, 0.5, true)); halo.position.copy(LAMPARA).setY(1.13); mundo.add(halo);
  // bajo cada objeto, su sombra; y si no se ha abierto, una luz
  const vistas = abiertas(), sombra = mancha(0x000000, 0.75, false), luz = mancha(0xffc060, 0.9, true), piso = new THREE.PlaneGeometry(0.17, 0.15).rotateX(-Math.PI / 2);
  for (const [id, s] of Object.entries(sitios)) { const nueva = !vistas.has(id), m = new THREE.Mesh(piso, nueva ? luz : sombra); m.position.set(s.en[0], s.en[1] + 0.001, s.en[2]); m.rotation.y = s.giro; if (nueva) m.scale.setScalar(1.3); mueble.add(m); }

  // ---- las gafas y las manos ----
  const lados = [0, 1].map((i) => { const L = { i, fuente: null, mando: r.xr.getControllerGrip(i), mano: r.xr.getHand(i), a: false }; L.mando.addEventListener('connected', (e) => { L.fuente = e.data; }); L.mando.addEventListener('disconnected', () => { L.fuente = null; }); escena.add(L.mando, L.mano); return L; });
  const formaMando = junta([P(tubo(0.016, 0.019, 0.105, 18), 0x39434b, [0, 0, 0.02], [Math.PI / 2, 0, 0]), P(tubo(0.026, 0.024, 0.024, 28), 0x39434b, [0, 0.006, -0.042], [0.35, 0, 0]), P(tubo(0.0055, 0.0055, 0.01, 14), 0x9fb0ba, [-0.009, 0.0215, -0.044], [0.35, 0, 0]), P(tubo(0.0055, 0.0055, 0.01, 14), 0xffb02e, [0.006, 0.024, -0.056], [0.35, 0, 0], 1)]);
  for (const L of lados) { L.malla = new THREE.Mesh(formaMando, new THREE.ShaderMaterial({ vertexShader: 'attribute vec4 aColor; varying vec4 vC; varying vec3 vN; void main(){ vC = aColor; vN = mat3(modelMatrix) * normal; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: 'varying vec4 vC; varying vec3 vN; void main(){ float l = 0.75 + 0.35 * normalize(vN).y; gl_FragColor = vec4(vC.rgb * mix(l, 1.0, vC.a), 1.0); }' })); L.mando.add(L.malla); L.dedos = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 12, 8), new THREE.MeshBasicMaterial({ color: 0xd9b99a, toneMapped: false }), 25); L.dedos.frustumCulled = false; L.dedos.visible = false; escena.add(L.dedos); }
  const M4 = new THREE.Matrix4(), uno = V(), dos = V(), Q = new THREE.Quaternion(), vibra = (h, f, ms) => { const g = lados.find((l) => l.fuente?.handedness === h)?.fuente.gamepad, m = g?.hapticActuators?.[0] ?? g?.vibrationActuator; m?.pulse?.(Math.min(1, f), ms)?.catch?.(() => {}); };
  function manos() {
    const sale = [];
    for (const L of lados) {
      const f = L.fuente; L.malla.visible = !!f && !f.hand; L.dedos.visible = false; if (!f) continue;
      if (f.hand) { const m = deMano(f.handedness, L.mano, lados[1 - L.i].mano, r.xr.getCamera()); let n = 0; for (const j of Object.values(L.mano.joints)) if (j.visible) { j.updateWorldMatrix(true, false); uno.setFromMatrixPosition(j.matrixWorld); const g = Math.max(0.005, (j.jointRadius ?? 0.008) * 0.95); L.dedos.setMatrixAt(n++, M4.compose(uno, Q.identity(), dos.set(g, g, g))); } L.dedos.count = n; L.dedos.visible = n > 0; L.dedos.instanceMatrix.needsUpdate = true; if (m) sale.push(m); continue; }
      const b = f.gamepad?.buttons; if (!b || !L.mando.visible) continue; const a = !!b[4]?.pressed; if (a && !L.a) centrar = true; L.a = a; sale.push({ id: f.handedness, agarre: L.mando, punto: [0, 0, -0.05], aprieta: (b[0]?.value ?? 0) > 0.5 || (b[1]?.value ?? 0) > 0.5, boton: false });
    }
    return sale;
  }

  const velo = new THREE.Mesh(new THREE.SphereGeometry(0.2, 16, 12), new THREE.MeshBasicMaterial({ color: 0, side: THREE.BackSide, transparent: true, opacity: 0, depthTest: false, depthWrite: false })); velo.renderOrder = 99; velo.visible = false; escena.add(velo); let cierra = false;
  const sig = new Siguiente({ yo: 'virtual', padre: mueble, renderer: r, luz: 0.92, sitios, vibra, alIr: () => { cierra = true; return new Promise((ok) => setTimeout(ok, 550)); } }); sig.abre();

  // ---- el cartel: qué hacer y, al acercar la mano, qué es cada cosa ----
  const cartel = new THREE.Group(), carteles = {}; cartel.position.set(0, 1.475, -0.62); cartel.rotation.x = 0.36; mueble.add(cartel); const parte = (t) => { const i = t.indexOf('. ') + 1 || t.lastIndexOf(' ', t.length * 0.6); return [t.slice(0, i), t.slice(i).trim()]; };
  function pon(id, sin) {
    const k = id ?? (sin ? 'sin' : 'con'); if (cartel.k === k) return; cartel.k = k;
    if (!carteles[k]) { const g = carteles[k] = new THREE.Group(); if (id) { const d = DEMOS[id]; g.add(letrero(0.36, [[d.nombre, 104, 700], ...parte(d.frase).filter(Boolean).map((t) => [t, 58, 500]), [[d.min && `${d.min} min`, d.tranquila ? 'Tranquila' : 'Rápida: puede marear'].filter(Boolean).join(' · '), 54, 700]])); } else { const a = letrero(0.36, [['Coge un objeto', 92, 700], ['y no lo sueltes hasta llenar el aro', 54, 500]]), b = letreroCambio(0.36, sin, 'Ya dentro'), ha = a.geometry.parameters.height, hb = b.geometry.parameters.height; a.position.y = hb / 2 + 0.006; b.position.y = -ha / 2 - 0.006; g.add(a, b); } cartel.add(g); }
    for (const [q, g] of Object.entries(carteles)) g.visible = q === k;
  }

  // ---- sin gafas ----
  const ficha = $('#ficha'); let ancho = 0, alto = 0, elegida = null, mx = 0, my = 0, gx = 0, gy = 0, hayVR = false, centrar = false, espera = 0, alColocar = 0, sentada = 0;
  function elige(id) { if (id === elegida) return; elegida = id; sig.mira = id; ficha.hidden = !id; lienzo.style.cursor = id ? 'pointer' : ''; if (!id) return; const d = DEMOS[id], [b, s, m] = ficha.children; ficha.href = `../${id}/`; b.textContent = d.nombre; s.textContent = d.frase; m.textContent = [d.min && `${d.min} min`, d.tranquila ? 'Tranquila' : 'En las gafas, puede marear'].filter(Boolean).join(' · '); }
  ficha.addEventListener('click', () => apunta(elegida));
  const bajo = (e) => { let mejor = null, q = 1; for (const c of sig.cosas) { c.G.getWorldPosition(uno); uno.y += c.alza; dos.copy(uno).project(camara); const x = (dos.x + 1) / 2 * ancho, y = (1 - dos.y) / 2 * alto; dos.copy(uno); dos.y += 0.13; const R = Math.abs((1 - dos.project(camara).y) / 2 * alto - y), d = Math.hypot(e.clientX - x, e.clientY - y) / Math.max(24, R); if (d < q) { q = d; mejor = c.id; } } return mejor; };
  lienzo.addEventListener('pointermove', (e) => { if (e.pointerType === 'touch') return; mx = e.clientX / ancho * 2 - 1; my = e.clientY / alto * 2 - 1; elige(bajo(e)); });
  lienzo.addEventListener('click', (e) => { const id = bajo(e); if (id && e.pointerType === 'mouse') { apunta(id); location.href = `../${id}/`; } else elige(id); });
  lista.addEventListener('focusin', (e) => elige(e.target.dataset.id)); addEventListener('pageshow', (e) => { if (e.persisted) location.reload(); }); // al volver atrás, lo recién abierto ya no brilla
  function encaja() {
    if (r.xr.isPresenting) return; ancho = innerWidth; alto = innerHeight; r.setSize(ancho, alto, false); const a = ancho / alto; camara.aspect = a; // que quepa el mueble entero: 1,3 m de ancho y lo que pidan las baldas, a metro y medio
    const v = Math.max(Math.atan(MEDIO / 1.42), Math.atan(0.64 / 1.42 / a)); camara.fov = Math.min(88, 2 * v * 180 / Math.PI * (a < 1 ? 1 : 1.12)); camara.updateProjectionMatrix();
  }
  addEventListener('resize', encaja); encaja();

  // ---- entrar ----
  async function entra() {
    let s; try { s = await navigator.xr.requestSession('immersive-vr', { requiredFeatures: ['local-floor'], optionalFeatures: ['hand-tracking', 'layers'] }); } catch { aviso('Las gafas no han dejado entrar. Prueba otra vez.'); return; }
    aviso(''); elige(null); s.addEventListener('end', () => { mundo.position.set(0, 0, 0); mundo.rotation.y = 0; mueble.position.y = 0; cierra = false; velo.visible = false; velo.material.opacity = 0; for (const L of lados) { L.fuente = null; L.malla.visible = L.dedos.visible = false; } setTimeout(encaja, 0); });
    await r.xr.setSession(s); r.xr.getReferenceSpace()?.addEventListener?.('reset', () => { espera = 0.2; centrar = true; }); espera = 0.3; centrar = true;
  }
  $('#entrar').addEventListener('click', entra);
  navigator.xr?.isSessionSupported('immersive-vr').catch(() => false).then((si) => { hayVR = si; document.body.dataset.vr = si ? 'si' : isSecureContext ? 'no' : 'inseguro'; $('#entrar').hidden = !si; }); if (!navigator.xr) document.body.dataset.vr = isSecureContext ? 'no' : 'inseguro';

  const reloj = new THREE.Clock(), ojos = V(), frente = V();
  r.setAnimationLoop(() => {
    const dt = Math.min(0.05, reloj.getDelta()), vr = r.xr.isPresenting; if (!quieto) uT.value += dt; cartel.visible = vr; let mm = [];
    if (vr) {
      const c = r.xr.getCamera(); ojos.setFromMatrixPosition(c.matrixWorld); frente.set(0, 0, -1).transformDirection(c.matrixWorld); espera -= dt;
      if (centrar && espera <= 0 && ojos.lengthSq() > 0.01) { centrar = false; alColocar = ojos.y; sentada = 0; mundo.position.set(ojos.x, 0, ojos.z); mundo.rotation.y = Math.atan2(-frente.x, -frente.z); mueble.position.y = lim(ojos.y - OJOS, -0.35, 0.55); } // la estantería, delante y a la altura de quien mira
      if (!centrar && alColocar > 1.42 && ojos.y < Math.min(1.42, alColocar - 0.2) && !sig.cosas.some((c) => c.mano !== null)) { sentada += dt; if (sentada > 0.8) centrar = true; } else sentada = 0; // entró de pie y se ha sentado
      mm = manos();
      velo.position.copy(ojos); velo.material.opacity = lim(velo.material.opacity + (cierra ? dt : -dt) / 0.45, 0, 1); velo.visible = velo.material.opacity > 0;
    } else { gx += (mx - gx) * Math.min(1, dt * 4); gy += (my - gy) * Math.min(1, dt * 4); if (quieto) gx = gy = 0; camara.position.set(gx * 0.1, 1.2 - gy * 0.05, 0.86); camara.lookAt(gx * 0.02, MIRA, -0.6); }
    if (!sig.tapada) sig.actualiza(dt, mm, ojos, frente); 
    if (vr) { const c = sig.cosas.find((x) => x.mano !== null) ?? sig.cosas.filter((x) => mm.some((m) => m.p?.distanceTo(x.G.position) < 0.15)).sort((x, y) => Math.min(...mm.map((m) => m.p.distanceTo(x.G.position))) - Math.min(...mm.map((m) => m.p.distanceTo(y.G.position))))[0]; pon(c?.id ?? null, mm.length > 0 && mm.every((m) => m.sinMandos)); }
    halo.quaternion.copy(camara.quaternion); if (vr) halo.lookAt(ojos); r.render(escena, camara);
  });
  requestAnimationFrame(() => { document.body.classList.add('listo'); $('#entrar').disabled = false; });
}
