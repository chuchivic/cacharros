// Pasar de una experiencia virtual a otra sin quitarse las gafas. Lo usan todas las que están en DEMOS.
//   const sig = new Siguiente({ yo, padre, renderer, ... }); en cada fotograma, sig.actualiza(dt, manos, cabeza, frente)
//   sig.saca() al acabar; a mitad, lo saca quien va dentro. await viene() al final de la carga: cómo se ha llegado, o null
// Cada página carga antes ../virtual/llega.js y resuelve «three» con su propio importmap.
import * as THREE from 'three';

const IDA = 'cacharros.virtual.ida', RITMO = 'cacharros.virtual.ritmo', ABIERTOS = 'cacharros.abiertos';
const lee = (k, d = null, donde = 'localStorage') => { try { return JSON.parse(window[donde].getItem(k)) ?? d; } catch { return d; } }, guarda = (k, v, donde = 'localStorage') => { try { window[donde].setItem(k, JSON.stringify(v)); } catch { /* sin memoria también va */ } };
const acota = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), base = new URL('../', import.meta.url);

// ---- los objetos: caben en la mano y tienen el origen en su centro ----
const pieza = (g, color, en = [0, 0, 0], giro = [0, 0, 0], luce = 0) => ({ g, color, en, giro, luce }), tubo = (a, b, h, n = 20) => new THREE.CylinderGeometry(a, b, h, n), caja = (x, y, z) => new THREE.BoxGeometry(x, y, z);
export const FORMAS = {
  silla: () => { const l = [pieza(caja(0.095, 0.018, 0.09), 0x2f5f8f, [0, 0, 0]), pieza(caja(0.088, 0.095, 0.014), 0x2f5f8f, [0, 0.068, 0.046], [0.14, 0, 0]), pieza(tubo(0.006, 0.006, 0.05, 10), 0xc4ccd0, [0, -0.034, 0])]; for (const x of [-1, 1]) l.push(pieza(caja(0.013, 0.007, 0.055), 0x23282d, [x * 0.056, 0.042, 0.003]), pieza(caja(0.007, 0.04, 0.009), 0xc4ccd0, [x * 0.056, 0.02, 0.012])); for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2 + 0.3, x = Math.sin(a), z = Math.cos(a); l.push(pieza(caja(0.008, 0.007, 0.052), 0xc4ccd0, [x * 0.026, -0.06, z * 0.026], [0, a, 0]), pieza(new THREE.SphereGeometry(0.009, 10, 8), 0xf2502e, [x * 0.052, -0.069, z * 0.052])); } return l; },
  quinque: () => [pieza(tubo(0.04, 0.047, 0.012), 0xc9973f, [0, -0.079, 0]), pieza(tubo(0.012, 0.03, 0.02), 0xc9973f, [0, -0.063, 0]), pieza(new THREE.SphereGeometry(0.039, 24, 14).scale(1, 0.72, 1), 0xb5462f, [0, -0.029, 0]), pieza(tubo(0.021, 0.025, 0.018), 0xc9973f, [0, 0.005, 0]), pieza(tubo(0.004, 0.004, 0.03, 8), 0xc9973f, [0.034, 0.005, 0], [0, 0, Math.PI / 2]), pieza(tubo(0.008, 0.008, 0.005, 12), 0xe8c06a, [0.05, 0.005, 0], [0, 0, Math.PI / 2]),
    pieza(new THREE.SphereGeometry(0.011, 14, 12).scale(1, 2.1, 1), 0xffd68a, [0, 0.038, 0], [0, 0, 0], 1), ...[0, 1, 2, 3].map((i) => { const a = i * Math.PI / 2 + 0.78; return pieza(tubo(0.0022, 0.0022, 0.074, 6), 0xe8c06a, [Math.sin(a) * 0.026, 0.05, Math.cos(a) * 0.026]); }), pieza(new THREE.TorusGeometry(0.026, 0.003, 8, 28), 0xe8c06a, [0, 0.087, 0], [Math.PI / 2, 0, 0])],
  maleta: () => [pieza(caja(0.12, 0.13, 0.055), 0xe2603c), pieza(caja(0.124, 0.012, 0.059), 0x8c3a24), pieza(caja(0.006, 0.03, 0.006), 0x3a3f44, [-0.022, 0.08, 0]), pieza(caja(0.006, 0.03, 0.006), 0x3a3f44, [0.022, 0.08, 0]), pieza(caja(0.05, 0.01, 0.014), 0x3a3f44, [0, 0.097, 0]), ...[-0.04, 0.04].map((x) => pieza(tubo(0.012, 0.012, 0.012, 14), 0x3a3f44, [x, -0.077, 0], [Math.PI / 2, 0, 0])), pieza(caja(0.03, 0.022, 0.002), 0xfff6e6, [0.028, 0.028, 0.029])],
  sillon: () => [pieza(caja(0.12, 0.04, 0.09), 0x3f7a5c, [0, -0.03, 0]), pieza(caja(0.09, 0.018, 0.075), 0x57a37c, [0, -0.002, -0.004]), pieza(caja(0.12, 0.09, 0.028), 0x3f7a5c, [0, 0.03, 0.042], [0.12, 0, 0]), ...[-0.066, 0.066].map((x) => pieza(caja(0.028, 0.065, 0.095), 0x356a4f, [x, -0.012, 0])), ...[[-0.06, -0.035], [0.06, -0.035], [-0.06, 0.035], [0.06, 0.035]].map(([x, z]) => pieza(tubo(0.006, 0.004, 0.022, 8), 0xc9973f, [x, -0.061, z]))],
  uva: () => [pieza(new THREE.SphereGeometry(0.055, 24, 18).scale(0.92, 1.12, 0.92), 0x9fd04a), pieza(tubo(0.005, 0.006, 0.032, 8), 0x7a5a2a, [0.004, 0.074, 0], [0, 0, -0.25]), pieza(new THREE.SphereGeometry(0.022, 12, 8).scale(1.4, 0.18, 0.8), 0x4f8a35, [0.032, 0.074, 0], [0, 0, 0.3])],
  globulo: () => [pieza(new THREE.TorusGeometry(0.044, 0.028, 16, 32), 0xc8243c), pieza(new THREE.SphereGeometry(0.044, 24, 12).scale(1, 1, 0.28), 0xa61c33)],
  reloj: () => [pieza(tubo(0.07, 0.074, 0.016, 32), 0xd8cfbb, [0, -0.04, 0]), pieza(new THREE.TorusGeometry(0.058, 0.003, 8, 40), 0x8a6a35, [0, -0.031, 0], [Math.PI / 2, 0, 0]), pieza(tubo(0.002, 0.009, 0.1, 10), 0x6b4a22, [0, 0.008, 0.012], [-0.55, 0, 0]), ...[0, 1, 2, 3, 4].map((i) => { const a = (i - 2) * 0.6; return pieza(caja(0.004, 0.003, 0.012), 0x4a3a1c, [Math.sin(a) * 0.046, -0.031, -Math.cos(a) * 0.046], [0, -a, 0]); })],
  bocadillo: () => { const l = [pieza(caja(0.110, 0.088, 0.024), 0x18b4dc), pieza(caja(0.142, 0.056, 0.024), 0x18b4dc), pieza(tubo(0, 0.017, 0.042, 4), 0x18b4dc, [0.046, -0.054, 0], [Math.PI, 0, 0.45])], b = (x, y, h, giro = 0) => l.push(pieza(caja(0.009, h, 0.008), 0xfff6e6, [x, y, 0.015], [0, 0, giro])); for (const x of [-1, 1]) for (const y of [-1, 1]) l.push(pieza(tubo(0.016, 0.016, 0.024, 20), 0x18b4dc, [x * 0.055, y * 0.028, 0], [Math.PI / 2, 0, 0])); l.push(pieza(new THREE.TorusGeometry(0.0155, 0.0045, 10, 28), 0xfff6e6, [-0.027, -0.008, 0.014])); b(0.010, 0.002, 0.052); b(0.024, 0, 0.026, -0.85); b(0.026, -0.015, 0.024, 0.65); return l; }, // un mensaje que dice «ok»
  vinilo: () => [pieza(tubo(0.075, 0.075, 0.006, 48), 0x222226, [0, 0, 0], [Math.PI / 2, 0, 0]), pieza(new THREE.TorusGeometry(0.052, 0.0015, 6, 48), 0x55555c, [0, 0, 0.004]), pieza(tubo(0.028, 0.028, 0.008, 32), 0xf2502e, [0, 0, 0], [Math.PI / 2, 0, 0]), pieza(caja(0.014, 0.014, 0.011), 0xfff6e6, [0.012, 0.008, 0])],
  canica: () => { const l = [pieza(new THREE.SphereGeometry(0.056, 32, 24), 0x2f7f8f)]; for (const [c, g] of [[0xf0b428, 0], [0xe8772a, 1], [0xfff6e6, 2]]) for (let i = 0; i < 25; i++) { const f = i / 24 - 0.5, a = g * Math.PI * 2 / 3 + f * 3.4, y = f * 1.9, k = Math.cos(y) * 0.050; l.push(pieza(new THREE.SphereGeometry(0.0105 * (1.15 - Math.abs(f)), 8, 6), c, [Math.sin(a) * k, Math.sin(y) * 0.050, Math.cos(a) * k])); } return l; },
  oleo: () => { const l = [pieza(tubo(0.024, 0.024, 0.085, 28), 0xd3d6da, [0, 0.012, 0]), pieza(tubo(0.0245, 0.0245, 0.03, 28), 0x1c4fa3, [0, 0.022, 0]), pieza(tubo(0.024, 0.009, 0.012, 28), 0xb8bcc2, [0, -0.036, 0]), pieza(tubo(0.009, 0.009, 0.014, 20), 0xb8bcc2, [0, -0.048, 0]), pieza(caja(0.066, 0.012, 0.006), 0xb8bcc2, [0, 0.074, 0]), pieza(tubo(0.026, 0.024, 0.018, 28).scale(1.18, 1, 0.55), 0xd3d6da, [0, 0.062, 0])]; for (let i = 0; i < 9; i++) l.push(pieza(new THREE.SphereGeometry(0.0085, 12, 8), 0x1c4fa3, [Math.sin(i * 0.9) * 0.005, -0.058 - i * 0.0028, Math.cos(i * 0.9) * 0.005])); return l; }, // un tubo de ultramar que asoma
  casita: () => [pieza(caja(0.062, 0.046, 0.05), 0xf6efe0, [0, -0.057, 0]), pieza(new THREE.CylinderGeometry(0.004, 0.05, 0.034, 4).rotateY(Math.PI / 4).scale(1.12, 1, 0.95), 0xc4623a, [0, -0.017, 0]), pieza(caja(0.015, 0.027, 0.003), 0xd8392b, [-0.012, -0.066, 0.026]), pieza(caja(0.013, 0.013, 0.003), 0xffd68a, [0.015, -0.055, 0.026], [0, 0, 0], 1), pieza(tubo(0.05, 0.054, 0.008, 28), 0x6f8b4a, [0, -0.084, 0]), ...[[-0.03, 0.058, 0.024], [0, 0.068, 0.032], [0.032, 0.059, 0.025], [0.008, 0.055, 0.028]].map(([x, y, r]) => pieza(new THREE.SphereGeometry(r, 18, 12).scale(1.1, 0.8, 0.9), 0xc3ced8, [x, y, 0])), ...[[-0.034, 0.018, 0.012], [-0.012, 0.026, 0.02], [0.014, 0.02, 0.024], [0.036, 0.022, 0.006]].map(([x, y, z]) => pieza(tubo(0.0012, 0.0024, 0.016, 8), 0x6cc3ee, [x, y, z], [0, 0, 0], 0.5))], // una casa con su nube
  perseida: () => [pieza(new THREE.IcosahedronGeometry(0.042, 1).scale(1, 0.8, 1.1), 0x4a423c), pieza(new THREE.SphereGeometry(0.03, 16, 12).scale(1.1, 0.8, 0.9), 0xffb060, [0, -0.014, -0.022], [0, 0, 0], 1), pieza(tubo(0.026, 0.003, 0.13, 16), 0x7ff0a8, [0, 0.035, 0.055], [1.0, 0, 0], 1)], // una piedrecita al rojo con su estela
  totalidad: () => [pieza(tubo(0.04, 0.04, 0.008, 40), 0x0c0c10, [0, 0, 0], [Math.PI / 2, 0, 0]), pieza(new THREE.TorusGeometry(0.042, 0.0045, 10, 48), 0xf6f2ea, [0, 0, -0.001], [0, 0, 0], 1), ...Array.from({ length: 14 }, (_, i) => { const a = i / 14 * Math.PI * 2, l = i % 2 ? 0.02 : 0.034, r = 0.046 + l / 2; return pieza(caja(0.0035, l, 0.003), 0xdcdcf0, [Math.sin(a) * r, Math.cos(a) * r, -0.002], [0, 0, -a], 1); }), pieza(new THREE.SphereGeometry(0.006, 10, 8).scale(1, 1.6, 0.6), 0xff5a8a, [-0.032, -0.029, 0.001], [0, 0, 0.75], 1)], // el sol negro con su corona y una protuberancia
  plancha: () => { const l = [pieza(caja(0.080, 0.007, 0.070), 0xc9d2d8, [0.016, -0.040, 0]), pieza(tubo(0.035, 0.035, 0.007, 32).scale(1.5, 1, 1), 0xc9d2d8, [-0.024, -0.040, 0]), pieza(caja(0.076, 0.026, 0.060), 0xe8452c, [0.016, -0.023, 0]), pieza(tubo(0.024, 0.030, 0.026, 32).scale(1.5, 1, 1), 0xe8452c, [-0.022, -0.023, 0]), pieza(caja(0.092, 0.013, 0.017), 0x23262b, [0.004, 0.032, 0]), pieza(tubo(0.012, 0.012, 0.006, 20), 0xfff3dc, [-0.020, -0.007, 0])]; for (const x of [-0.034, 0.044]) l.push(pieza(caja(0.013, 0.044, 0.015), 0x23262b, [x, 0.010, 0])); return l; },
  paraguas: () => [pieza(new THREE.SphereGeometry(0.078, 16, 8, 0, Math.PI * 2, 0, 1.25).scale(1, 0.72, 1), 0xd8392b, [0, 0.012, 0]), pieza(new THREE.CircleGeometry(0.0735, 32).rotateX(Math.PI / 2), 0x6cb8ee, [0, 0.0305, 0], [0, 0, 0], 0.7), pieza(tubo(0.0025, 0.0025, 0.142, 10), 0xe8dcc0, [0, 0.004, 0]), pieza(tubo(0.0005, 0.003, 0.012, 8), 0xe8c06a, [0, 0.074, 0]), pieza(new THREE.TorusGeometry(0.012, 0.0042, 10, 20, Math.PI), 0x7a3b1a, [0.012, -0.066, 0], [0, 0, Math.PI])], // rojo por fuera; por dentro, cielo
};
const puntos3 = () => [-1, 0, 1].map((i) => pieza(new THREE.SphereGeometry(0.014, 14, 10), 0xfff6e6, [i * 0.038, 0, 0]));
export const DEMOS = {
  'viernes-a-las-tres': { nombre: 'Viernes, 15:00', forma: 'silla', min: 1, frase: 'Sal del trabajo por la fachada, sentado en tu silla.' },
  'ultimo-aviso': { nombre: 'Último aviso', forma: 'maleta', min: 2, frase: 'Llegas tarde. Cuélate por la cinta de las maletas.' },
  'no-te-muevas': { nombre: 'No te muevas', forma: 'sillon', min: 2, frase: 'Quédate quieto en el sillón. Que gire la Tierra.' },
  'doce-campanadas': { nombre: 'Doce campanadas', forma: 'uva', min: 1, frase: 'Nochevieja atado a un cohete. No te atragantes.' },
  susto: { nombre: 'Susto', forma: 'globulo', min: 2, frase: 'Baja por las venas de alguien que acaba de enamorarse.' },
  enviado: { nombre: 'Enviado', forma: 'bocadillo', min: 2, frase: 'Eres un «ok» y te acaban de mandar. Agárrate.' },
  parquesol: { nombre: 'Parquesol', forma: 'reloj', frase: 'Un barrio de Valladolid a tamaño real. Hazte gigante.', tranquila: true, tambien: ['barrio.json', 'relieve.bin', 'lejos.bin', 'suelo.png', 'luz.png', 'noche.png', 'tinte.jpg', 'lejos.jpg', 'choque.png'].map((x) => 'datos/' + x) },
  faro: { nombre: 'Faro', forma: 'quinque', min: 10, frase: 'Temporal, una radio y un quinqué. No vendrá nadie.', tranquila: true, tambien: ['datos/luz.bin'] },
  remolino: { nombre: 'Remolino', forma: 'oleo', min: 6, frase: 'Óleo, una espátula y ninguna prisa.', tranquila: true, three: '../vendor/three-0.180.0/three.module.min.js', tambien: ['js/obrero.js'] },
  canica: { nombre: 'Canica', forma: 'canica', min: 3, frase: 'Vas dentro, en lo alto de la estantería. Y hay gato.' },
  surco: { nombre: 'Surco', forma: 'vinilo', min: 3, frase: 'Móntate en la aguja de un tocadiscos.', tambien: ['js/obrero.js', 'js/plato.js'] },
  perseida: { nombre: 'Perseida', forma: 'perseida', min: 2, frase: 'Arde a 59 km/s. Abajo, alguien pide un deseo.' },
  'a-toda-plancha': { nombre: 'A toda plancha', forma: 'plancha', min: 2, frase: 'Una tabla de planchar a 1.235 km/h. No la pongas en lino.', three: '../vendor/three-0.180.0/three.module.min.js' },
  'que-no-se-mojen': { nombre: 'Que no se mojen', forma: 'casita', min: 3, frase: 'Llueve sobre un pueblo diminuto. Tu mano es el techo.', tranquila: true, three: '../vendor/three-0.180.0/three.module.min.js' },
  'objetos-perdidos': { nombre: 'Objetos perdidos', forma: 'paraguas', min: 7, frase: 'Nadie habla. Adivina qué ha perdido y dáselo.', tranquila: true, three: '../vendor/three-0.180.0/three.module.min.js', tambien: ['datos/modelos.bin'] },
  totalidad: { nombre: 'Totalidad', forma: 'totalidad', min: 4, frase: 'Eclipse total sobre Tarifa. Ahora sí, quítate las gafas.', tranquila: true },
};

export function junta(piezas) { // todo en una malla: una sola llamada de dibujo por objeto
  const P = [], N = [], C = [], c = new THREE.Color(), m = new THREE.Matrix4(), q = new THREE.Quaternion();
  for (const { g, color, en, giro, luce } of piezas) { const h = (g.index ? g.toNonIndexed() : g.clone()).applyMatrix4(m.compose(new THREE.Vector3(...en), q.setFromEuler(new THREE.Euler(...giro)), new THREE.Vector3(1, 1, 1))); c.setHex(color, THREE.LinearSRGBColorSpace); P.push(...h.attributes.position.array); N.push(...h.attributes.normal.array); for (let i = 0; i < h.attributes.position.count; i++) C.push(c.r, c.g, c.b, luce); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('aColor', new THREE.Float32BufferAttribute(C, 4)); return g;
}
const uLuz = { value: 1 }; // con luz propia: se ven igual en la oficina que en la sala del faro
const materia = () => new THREE.ShaderMaterial({ uniforms: { uLuz }, vertexShader: 'attribute vec4 aColor; varying vec4 vC; varying vec3 vN, vV; void main(){ vC = aColor; vN = normalize(mat3(modelMatrix) * normal); vec4 v = modelViewMatrix * vec4(position, 1.0); vV = normalize(normalMatrix * normal); gl_Position = projectionMatrix * v; }', fragmentShader: 'uniform float uLuz; varying vec4 vC; varying vec3 vN, vV; void main(){ float l = 0.62 + 0.30 * normalize(vN).y + 0.22 * max(0.0, normalize(vV).z); gl_FragColor = vec4(mix(vC.rgb * l * uLuz, vC.rgb, vC.a), 1.0); }' });
export function letrero(ancho, lineas, { hueco = 0, minimo = 0, pinta = null } = {}) { // [texto, px, peso]; hueco: lo que se deja a la izquierda para lo que dibuje pinta(x, alto)
  const c = document.createElement('canvas'), W = 1024, alto = lineas.reduce((a, l) => a + l[1] * 1.3, 0) + 44; c.width = W; c.height = Math.ceil(Math.max(alto, minimo)); const x = c.getContext('2d'); x.fillStyle = '#fff6e6'; x.beginPath(); x.roundRect(0, 0, W, c.height, 36); x.fill(); x.fillStyle = '#14242f'; x.textAlign = 'center'; x.textBaseline = 'middle'; pinta?.(x, c.height); let y = 22 + (c.height - alto) / 2; for (const [t, px, peso] of lineas) { x.font = `${peso} ${px}px system-ui, sans-serif`; x.fillText(t, hueco + (W - hueco) / 2, y + px * 0.65, W - hueco - 60); y += px * 1.3; }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; t.anisotropy = 4; return new THREE.Mesh(new THREE.PlaneGeometry(ancho, ancho * c.height / W), new THREE.ShaderMaterial({ transparent: true, uniforms: { uLuz, t: { value: t } }, vertexShader: 'varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: 'uniform float uLuz; uniform sampler2D t; varying vec2 vU; void main(){ vec4 c = texture2D(t, vU); if (c.a < 0.02) discard; gl_FragColor = vec4(c.rgb * uLuz, c.a); }' }));
}

/** Un mando visto desde arriba, con el botón B o Y encendido. cx, cy: su centro; e: escala (1 son unos 240 px de alto). */
export function pintaMando(x, cx, cy, e = 1) {
  x.save(); x.translate(cx, cy); x.scale(e, e); x.fillStyle = '#14242f'; x.beginPath(); x.roundRect(-34, 0, 68, 122, 32); x.fill(); x.beginPath(); x.arc(0, -36, 82, 0, 7); x.fill();
  const b = (px, py, r, f) => { x.fillStyle = f; x.beginPath(); x.arc(px, py, r, 0, 7); x.fill(); }; b(-36, -36, 25, '#5d717d'); b(20, -4, 20, '#5d717d'); b(32, -58, 34, '#ffb02e');
  x.fillStyle = '#14242f'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '800 32px system-ui, sans-serif'; x.fillText('B/Y', 32, -56); x.restore();
}
/** Qué hay que hacer para cambiar de experiencia, dicho según lo que haya en la mano. */
export const letreroCambio = (ancho, sinMandos = false, antes = '') => sinMandos ? letrero(ancho, [[antes ? `${antes}, un dedo en la otra muñeca` : 'Un dedo en la otra muñeca', antes ? 60 : 74, 700], ['para ir a otra experiencia', 62, 500]], { minimo: 280 }) : letrero(ancho, [[antes ? `${antes}, mantén B o Y` : 'Mantén B o Y', antes ? 76 : 108, 700], ['para ir a otra experiencia', 60, 500]], { hueco: 210, minimo: 280, pinta: (x, h) => pintaMando(x, 130, h / 2 - 2) });

const PISTA = [2, 9]; // s: al entrar, cuándo sale y cuándo se va la indicación de B o Y
const CERCA = 0.15, LLENA = 1.3, PIDE = 1, SOLO = 14; // m a los que se llega; s con el objeto en la mano; s de botón o de muñeca; s sin hacer caso, y se van
/** Queda apuntada como abierta, igual que al tocarla en la portada. */
export const apunta = (id) => { const l = lee(ABIERTOS, []); if (Array.isArray(l) && !l.includes(id)) guarda(ABIERTOS, [...l, id]); }, abiertas = () => new Set(lee(ABIERTOS, []));
export class Siguiente {
  /** sitios: { id: { en, giro } } los deja fijos, todos a la vista y siempre abiertos (el cuarto). pista: false si la experiencia ya dice cómo se cambia.
   *  otraConManos: cómo se repite sin mandos, si se puede; sale al acabar.
   *  yo: la carpeta. padre: de dónde cuelgan. alIr(): funde la vista; al acabar se cambia de página. lleva(): el ritmo elegido. vibra(id, f, ms). cabe(p): mete el sitio dentro de la sala. */
  constructor({ yo, padre, renderer = null, alIr, lleva = () => null, vibra = () => {}, cabe = null, luz = 1, sonido = null, sitios = null, pista = true, otraConManos = '' }) {
    this.sitios = sitios; this.conPista = pista && !sitios; this.pistaT = 0; this.queda = 0; this.pa = 0; this.mira = null;
    this.son = sonido; this.marcha = 1;
    Object.assign(this, { yo, padre, renderer, alIr, lleva, vibra, cabe }); uLuz.value = luz; this.abierto = false; this.a = 0; this.yendo = false; this.manos = new Map(); this.solo = 0; this.t = 0; this.v = new THREE.Vector3(); this.w = new THREE.Vector3();
    this.grupo = new THREE.Group(); this.grupo.name = 'siguiente'; this.grupo.visible = false; padre.add(this.grupo); const mat = materia(), vistas = new Set(lee(ABIERTOS, []));
    const van = Object.entries(DEMOS).filter(([id]) => id !== yo).sort((a, b) => vistas.has(a[0]) - vistas.has(b[0])); // primero, las que no se han abierto
    if (!DEMOS[yo]?.tranquila && !van.slice(0, 3).some(([, d]) => d.tranquila)) { const i = van.findIndex(([, d]) => d.tranquila); if (i >= 3) van.splice(2, 0, ...van.splice(i, 1)); } // tras una rápida, siempre hay una tranquila a la vista
    const crea = (id, d, forma, lineas, ancho) => { const G = new THREE.Group(), m = new THREE.Mesh(junta(forma()), mat), n = letrero(ancho, lineas), aro = new THREE.Mesh(new THREE.RingGeometry(0.108, 0.119, 60, 1), new THREE.MeshBasicMaterial({ color: 0xffb02e, toneMapped: false, side: THREE.DoubleSide })); n.position.set(0, d ? -0.14 : -0.048, 0.02); let alza = 0; if (sitios) { m.geometry.computeBoundingBox(); alza = -m.geometry.boundingBox.min.y; n.position.set(0, -0.012 - n.geometry.parameters.height / 2, 0.112); n.rotation.x = -0.25; } aro.visible = false; if (!d) aro.scale.setScalar(0.6); G.add(m, n, aro); G.visible = false; this.grupo.add(G); m.name = id; return { id, d, G, m, aro, alza, gira: new THREE.Quaternion(), hacia: 1, llena: 0, mano: null }; };
    this.todas = van.map(([id, d]) => crea(id, d, FORMAS[d.forma], [[d.nombre, 150, 700], [d.tranquila ? 'Tranquila' : 'Rápida: puede marear', 92, 500]], sitios ? 0.175 : 0.21));
    this.mas = van.length > 3 && !sitios ? crea('mas', null, puntos3, [['Más', 300, 700]], 0.1) : null; this.pagina = 0; this.#pon();
    this.pies = sitios ? {} : { medio: letrero(0.34, [['Cógelo y no lo sueltes para ir', 74, 700], ['Un toque a B o Y para seguir aquí', 66, 500]]), manos: letrero(0.34, [['Cógelo y no lo sueltes para ir', 74, 700], ['Si no lo tocas, sigues aquí', 66, 500]]), fin: letrero(0.34, [['Cógelo y no lo sueltes para ir', 74, 700], ['Gatillo: otra vez', 66, 500]]) }; if (otraConManos) this.pies.finManos = letrero(0.34, [['Cógelo y no lo sueltes para ir', 74, 700], [otraConManos, 66, 500]]); for (const p of Object.values(this.pies)) { p.position.set(0, 0.19, -0.02); p.visible = false; this.grupo.add(p); } this.grupo.traverse((o) => { o.renderOrder = 2; }); // el mar y el cielo de algunas se pintan sin mirar la profundidad
  }
  /** En el cuarto: todos, en su sitio, y ahí se quedan. */
  abre() { this.abierto = this.fin = true; }
  /** Los enseña delante de quien mira. fin: el viaje ha acabado y no se van solos. */
  saca({ cabeza, frente, fin = false, sinMandos = false }) {
    if (this.abierto || this.yendo || !this.cosas.length) return; this.abierto = true; this.fin = fin; this.solo = 0; const f = this.v.set(frente.x, 0, frente.z); if (f.lengthSq() < 1e-4) f.set(0, 0, -1); f.normalize();
    this.grupo.position.copy(cabeza).addScaledVector(f, 0.48); this.grupo.position.y -= 0.17; this.cabe?.(this.grupo.position); this.grupo.rotation.set(0, Math.atan2(cabeza.x - this.grupo.position.x, cabeza.z - this.grupo.position.z), 0);
    for (const [k, p] of Object.entries(this.pies)) p.visible = k === (fin ? (sinMandos && this.pies.finManos ? 'finManos' : 'fin') : sinMandos ? 'manos' : 'medio'); this.pagina = 0; this.#pon();
  }
  /** Los tres de esta página, y «Más». */
  #pon() {
    if (this.sitios) { for (const c of this.todas) { const s = this.sitios[c.id]; c.G.visible = true; c.G.position.set(...s.en); c.G.rotation.y = s.giro; c.gira.copy(c.G.quaternion).invert(); } this.cosas = this.todas; return; }
    for (const c of [...this.todas, this.mas].filter(Boolean)) { c.G.visible = false; c.mano = null; c.llena = 0; c.m.position.set(0, 0, 0); }
    const v = this.todas.slice(this.pagina * 3, this.pagina * 3 + 3); v.forEach((c, i) => { c.G.visible = true; c.G.position.set((i - (v.length - 1) / 2) * 0.27, 0, 0); if (this.abierto) this.#descarga(c.id); });
    this.cosas = [...v]; if (this.mas) { this.mas.G.visible = true; this.mas.G.position.set(0, -0.23, 0.04); this.cosas.push(this.mas); }
  }
  /** ¿Está delante el menú de las gafas? La página se sigue dibujando detrás, sin manos: el viaje espera. */
  get tapada() { return this.renderer?.xr.getSession()?.visibilityState === 'visible-blurred'; }
  /** 1 mientras el viaje frena o arranca: la vista se cierra, que ese tirón es lo que marea. */
  get tira() { return this.marcha > 0 && this.marcha < 1 ? 1 : 0; }
  /** Frena el viaje mientras se elige a medias o está el menú de las gafas. Devuelve cuánto avanza el tiempo en este fotograma. */
  frena(real, enVR) {
    const para = enVR && (this.tapada || (this.abierto && !this.fin)), antes = this.marcha; this.marcha = acota(this.marcha + (para ? -real : real) / 1.6);
    if (this.marcha !== antes && this.son && !this.yendo) this.#volumen(); const k = this.marcha; return real * k * k * (3 - 2 * k);
  }
  #volumen() { const [g, base] = this.son?.() ?? []; if (g) g.value = base * this.marcha; }
  /** ¿Alguna mano con el gatillo apretado está con los objetos? Entonces ese gatillo no repite el viaje. */
  suyo(manos) { return manos.lados.some((L) => L.fuente?.gamepad?.buttons[0]?.pressed && this.ocupa(L.fuente.handedness, 0.12)); }
  guarda(ya = false) { this.abierto = false; for (const c of this.cosas) { c.mano = null; c.llena = 0; } if (ya) { this.a = 0; this.grupo.visible = false; this.manos.clear(); this.yendo = false; this.marcha = 1; this.#volumen(); if (this.pistaG) this.pistaG.visible = false; this.pa = 0; } }
  /** ¿Está esta mano a lo suyo con los objetos? Mientras, su gatillo no hace nada más. margen: para no repetir por fallar por poco. */
  ocupa(id, margen = 0) { return this.yendo || (this.abierto && this.a > 0.3 && (this.cosas.some((c) => c.mano === id) || (this.manos.get(id)?.d ?? 9) < CERCA + margen)); }
  /** manos: [{ id, agarre (Object3D), punto [x, y, z] en su espacio, aprieta, boton (B o Y), muneca (el dedo en la otra muñeca), sinMandos }] */
  actualiza(dt, manos, cabeza, frente) {
    this.t += dt; if (this.yendo) return; let pide = null, toque = false;
    for (const M of manos) { // mantener el botón, o el dedo en la muñeca, los saca; un toque los guarda
      const e = this.manos.get(M.id) ?? { b: 0, d: 9, ap: true }; this.manos.set(M.id, e); const b = M.boton || M.muneca;
      if (b) { const antes = e.b; e.b += dt; if (!this.abierto && !e.hecho) { if (Math.floor(e.b / 0.2) > Math.floor(antes / 0.2)) this.vibra(M.id, 0.15 + 0.5 * acota(e.b / PIDE), 25); if (e.b >= PIDE) { e.hecho = true; pide = M; } } else if (this.abierto && !e.hecho && !this.fin && M.boton) { e.hecho = true; toque = true; } } else { e.b = 0; e.hecho = false; }
    }
    if (this.conPista) this.#indica(dt, manos, cabeza, frente);
    if (pide) { this.vibra(pide.id, 0.8, 60); this.saca({ cabeza, frente, sinMandos: pide.sinMandos }); } else if (toque) this.guarda();
    this.a = acota(this.a + (this.abierto ? dt : -dt) / 0.35); this.grupo.visible = this.a > 0; if (!this.grupo.visible) return; const k = this.a * this.a * (3 - 2 * this.a); this.grupo.updateWorldMatrix(true, false); let alguna = false;
    for (const M of manos) {
      const e = this.manos.get(M.id); M.agarre.updateWorldMatrix(true, false); M.p = this.grupo.worldToLocal(M.agarre.localToWorld(new THREE.Vector3(...M.punto))); let mejor = null, q = 9;
      for (const c of this.cosas) { const d = M.p.distanceTo(c.G.position); if (d < q) { q = d; mejor = c; } } e.d = q;
      const cogida = this.cosas.find((c) => c.mano === M.id); if (cogida && !M.aprieta) { cogida.mano = null; this.vibra(M.id, 0.2, 30); } if (this.abierto && M.aprieta && !e.ap && !cogida && q < CERCA && mejor.mano === null) { mejor.mano = M.id; this.vibra(M.id, 0.7, 50); } if (cogida || (q < CERCA && !e.roza)) alguna = true; /* una mano parada al lado no cuenta */ if (q < CERCA && !e.roza && this.abierto && !cogida) this.vibra(M.id, 0.25, 25); e.roza = q < CERCA; e.ap = M.aprieta;
    }
    for (const c of this.cosas) {
      const M = c.mano !== null && manos.find((m) => m.id === c.mano); if (c.mano !== null && !M) c.mano = null; if (M) { this.w.copy(M.p).sub(c.G.position).applyQuaternion(c.gira); c.llena += dt / (c.d ? LLENA : 0.4); } else { this.w.set(0, this.sitios ? c.alza * c.hacia : 0.006 * Math.sin(this.t * 1.7), 0); c.llena = Math.max(0, c.llena - dt * 3); }
      c.m.position.lerp(this.w, 1 - Math.exp(-dt * (M ? 30 : 9))); const toca = this.mira === c.id || manos.some((m) => this.manos.get(m.id).roza && m.p.distanceTo(c.G.position) < CERCA); if (toca && this.sitios) this.#descarga(c.id); c.hacia += ((toca ? 1.18 : 1) - c.hacia) * Math.min(1, dt * 12); c.m.scale.setScalar(c.hacia); c.m.rotation.y = 0.45 + 0.25 * Math.sin(this.t * 0.6); c.G.scale.setScalar(Math.max(0.001, k));
      c.aro.visible = c.llena > 0.02; c.aro.position.copy(c.m.position); c.aro.geometry.setDrawRange(0, Math.ceil(acota(c.llena) * 60) * 6); if (c.llena >= 1) { if (c.d) { this.#va(c); return; } this.vibra(c.mano, 0.6, 50); this.pagina = (this.pagina + 1) % Math.ceil(this.todas.length / 3); this.#pon(); return; }
    }
    for (const p of Object.values(this.pies)) p.scale.setScalar(Math.max(0.001, k)); this.solo = alguna ? 0 : this.solo + dt; if (this.abierto && !this.fin && this.solo > SOLO) this.guarda();
  }
  /** Al entrar, y si se suelta B o Y antes de tiempo, dice cómo se cambia. Mientras se mantiene, una barra se va llenando. */
  #indica(dt, manos, cabeza, frente) {
    if (manos.length) this.pistaT += dt; const lleno = this.abierto ? 0 : Math.max(0, ...manos.map((M) => { const e = this.manos.get(M.id); return e.hecho ? 0 : e.b / PIDE; }));
    if (lleno > 0.25) this.queda = 2.5; else this.queda -= dt; const ve = !this.abierto && manos.length > 0 && (this.queda > 0 || (this.pistaT > PISTA[0] && this.pistaT < PISTA[1])), antes = this.pa; if (this.abierto) { this.queda = 0; this.pistaT = Math.max(this.pistaT, PISTA[1]); }
    this.pa = acota(this.pa + (ve ? dt : -dt) / 0.3); if (this.pa <= 0) { if (this.pistaG) this.pistaG.visible = false; return; }
    if (!this.pistaG) { this.pistaG = new THREE.Group(); this.pistaG.name = 'pista'; this.barra = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ color: 0xffb02e, toneMapped: false, fog: false, transparent: true, depthTest: false, depthWrite: false })); this.barra.renderOrder = 9001; this.pistaG.add(this.barra); this.padre.add(this.pistaG); }
    const sin = manos.every((M) => M.sinMandos), cual = sin ? 'sin' : 'con'; if (this.cual !== cual) { this.letra?.removeFromParent(); this.letras ??= {}; this.letra = this.letras[cual] ??= letreroCambio(0.36, sin); this.cual = cual; Object.assign(this.letra.material, { depthTest: false, depthWrite: false }); this.letra.renderOrder = 9000; this.pistaG.add(this.letra); }
    // delante y algo abajo, y sigue a la vista con calma: ni pegada a la cara ni perdida si se mira a otro lado
    const f = this.v.set(frente.x, 0, frente.z); if (f.lengthSq() < 1e-4) f.set(0, 0, -1); f.normalize(); this.w.copy(cabeza).addScaledVector(f, 0.62); this.w.y -= 0.2; const P = this.pistaG; if (antes <= 0) P.position.copy(this.w); else P.position.lerp(this.w, 1 - Math.exp(-dt * 3));
    P.visible = true; P.rotation.set(-0.3, Math.atan2(cabeza.x - P.position.x, cabeza.z - P.position.z), 0, 'YXZ'); P.scale.setScalar(Math.max(0.001, this.pa * this.pa * (3 - 2 * this.pa)));
    const h = this.letra.geometry.parameters.height; this.barra.visible = lleno > 0.02; this.barra.scale.set(0.33 * acota(lleno) + 1e-4, 0.008, 1); this.barra.position.set(-0.165 + 0.165 * acota(lleno), -h / 2 - 0.009, 0.001);
  }
  async #va(c) {
    this.yendo = true; if (c.mano !== null) this.vibra(c.mano, 1, 90); apunta(c.id); const r = this.lleva(); if (r) guarda(RITMO, r === 'calma' ? 'calma' : 'tope');
    guarda(IDA, { de: this.yo, a: c.id, t: Date.now() }, 'sessionStorage'); await this.alIr(); location.href = new URL(`${c.id}/`, base).href;
  }
  /** Va trayendo la siguiente mientras se elige: su página, sus módulos y sus datos. Si falla, ya se traerá al llegar. */
  async #descarga(id) {
    const d = DEMOS[id]; if (d.traida) return; d.traida = true; const casa = new URL(`${id}/`, base), hechos = new Set(), trae = async (u) => { if (hechos.has(u)) return; hechos.add(u); try { const r = await fetch(u, { priority: 'low' }); if (!r.ok) return; if (!u.endsWith('.js')) { await r.arrayBuffer(); return; } const t = await r.text(); if (u.includes('/vendor/three/three.module')) { await trae(new URL('three.core.js', u).href); return; } const de = []; for (const m of t.matchAll(/\bfrom\s*['"]([^'"]+)['"]/g)) if (m[1] === 'three') de.push(new URL(d.three ?? 'vendor/three/three.module.js', casa).href); else if (m[1].startsWith('.')) de.push(new URL(m[1], u).href); await Promise.all(de.map(trae)); } catch { /* sin red: al llegar se verá */ } };
    await Promise.all([casa.href, new URL('js/main.js', casa).href, new URL('estilo.css', casa).href, ...(d.tambien ?? []).map((x) => new URL(x, casa).href)].map(trae));
  }
}

// ---- cómo dan la mano las distintas experiencias ----
/** Las que solo usan mandos (su clase Manos: lados con grupo y fuente). */
export const aMandos = (manos) => manos.lados.flatMap((L) => { const b = L.fuente?.gamepad?.buttons; return !b || !L.viva ? [] : [{ id: L.fuente.handedness, agarre: L.grupo, punto: [0, -0.05, 0], aprieta: (b[0]?.value ?? 0) > 0.5 || (b[1]?.value ?? 0) > 0.5, boton: !!b[5]?.pressed }]; });
export const vibraMandos = (manos) => (h, f, ms) => { const L = manos.lados.find((l) => l.fuente?.handedness === h); if (L) manos.vibra(L, f, ms); };
/** Una mano sin mando. yo y otra: los grupos de renderer.xr.getHand. Coge con la pinza; el índice derecho en la muñeca izquierda, mirándola, es el botón. */
const va = new THREE.Vector3(), vb = new THREE.Vector3(), vc = new THREE.Vector3();
export function deMano(id, yo, otra, camara) {
  const J = yo.joints ?? {}, i = J['index-finger-tip'], p = J['thumb-tip'], w = otra?.joints?.wrist; if (!i?.visible || !p?.visible) return null;
  const muneca = id === 'right' && !!w?.visible && i.position.distanceTo(w.position) < 0.055 && w.getWorldPosition(va).sub(camara.getWorldPosition(vb)).normalize().dot(camara.getWorldDirection(vc)) > 0.8;
  return { id, agarre: i, punto: [0, 0, 0], aprieta: i.position.distanceTo(p.position) < 0.025, muneca, sinMandos: true };
}

/** Se llega de otra experiencia: { ritmo }, o null si se ha entrado por la puerta. Espera a que el navegador diga si deja seguir dentro. */
export async function viene(yo) {
  const i = lee(IDA, null, 'sessionStorage'); if (!i) return null; try { sessionStorage.removeItem(IDA); } catch { /* da igual */ } if (i.a !== yo || Date.now() - i.t > 90000) return null;
  await Promise.race([window.concedida, new Promise((r) => setTimeout(r, 3000))]); return { ritmo: lee(RITMO) };
}
/** Si el navegador ha cerrado la sesión, un solo botón grande para volver a entrar. */
export function botonSeguir(entra) {
  if (document.querySelector('#seguir')) return; const b = document.createElement('button'), n = document.createElement('b'), s = document.createElement('span'); b.type = 'button'; b.id = 'seguir'; n.textContent = 'Seguir'; s.textContent = 'Las gafas se han salido al cambiar. Toca para volver dentro.'; b.append(n, s); document.querySelector('.modos, .entrar').prepend(b); b.addEventListener('click', () => { b.remove(); entra(); }); b.focus();
}
