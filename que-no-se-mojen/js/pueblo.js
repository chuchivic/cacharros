// El pueblo y lo que lo rodea: ocho casas alrededor de una plaza, en lo alto de un cerro que asoma de la niebla. Medidas en metros de verdad: una puerta mide cinco centímetros.
import * as THREE from 'three';
import { U, material, solido } from './luz.js';
import { Obra } from './obra.js';

const lim = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), suave = (a, b, x) => { const t = lim((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const PLAZA = { x: 0.315, z: 0.188, z0: -0.008 }; // por donde se anda: una elipse
/** Cada casa: dónde está su puerta, hacia dónde mira (0 es hacia ti), medidas y colores. El color de la puerta es el de la ropa de quien vive ahí. */
export const CASAS = [
  { x: -0.342, z: 0.066, giro: 1.45, w: 0.096, d: 0.08, h: 0.076, muro: 0xf3e6cf, color: 0xd8392b },
  { x: -0.322, z: -0.062, giro: 1.1, w: 0.092, d: 0.08, h: 0.092, muro: 0xe9c9a4, color: 0x1f8f8a },
  { x: -0.232, z: -0.158, giro: 0.62, w: 0.098, d: 0.08, h: 0.078, muro: 0xf6efe0, color: 0xf0a81c },
  { x: -0.112, z: -0.206, giro: 0.2, w: 0.094, d: 0.078, h: 0.1, muro: 0xe7b7a0, color: 0x6a4bb0 },
  { x: 0.012, z: -0.214, giro: 0, w: 0.112, d: 0.084, h: 0.092, muro: 0xf3e9d6, color: 0x2f62c9, torre: true },
  { x: 0.136, z: -0.203, giro: -0.24, w: 0.094, d: 0.078, h: 0.08, muro: 0xdfe3d2, color: 0xe2689a },
  { x: 0.248, z: -0.146, giro: -0.68, w: 0.096, d: 0.08, h: 0.098, muro: 0xf4dcae, color: 0x4f9a3a },
  { x: 0.33, z: -0.034, giro: -1.2, w: 0.1, d: 0.08, h: 0.08, muro: 0xf6efe0, color: 0xe8702a },
].map((c) => ({ ...c, n: [Math.sin(c.giro), Math.cos(c.giro)] }));
export const PUERTA = { w: 0.027, h: 0.051 };
CASAS.forEach((c, i) => { // el sitio de cada casa y, en su puerta, por dónde se entra y se sale
  const F = c.d / 2, en = (x, z) => new THREE.Vector3(x, 0, z).applyMatrix4(c.m); c.m = new THREE.Matrix4().makeRotationY(c.giro).setPosition(c.x - c.n[0] * F, 0, c.z - c.n[1] * F); c.inv = c.m.clone().invert(); c.px = c.torre ? 0 : i % 2 ? 0.014 : -0.014;
  c.umbral = en(c.px, F + 0.004); c.fuera = en(c.px, F + 0.03); c.dentro = en(c.px, F - 0.02); c.gozne = en(c.px - PUERTA.w / 2, F + 0.0035);
});

/** La altura del cerro: llano donde el pueblo, y luego cae a la niebla. */
export function cerro(x, z) { const e = Math.hypot(x / 0.47, (z + 0.055) / 0.285), k = Math.max(0, e - 1); return -0.34 * k ** 1.35 - 0.012 * suave(0, 0.3, k) * (1 + Math.sin(x * 23 + z * 9) * Math.sin(z * 27)); }

function tejado(o, w, d, h, alto, tono) { // a dos aguas, con las tejas en fila
  const vuelo = 0.007, W = w + vuelo * 2, D = d / 2 + vuelo, l = Math.hypot(D, alto * D / (d / 2)), a = Math.atan2(alto, d / 2), n = Math.round(W / 0.0085);
  for (const s of [1, -1]) { const cy = h + alto / 2 - vuelo * alto / d + 0.002, cz = s * D / 2; o.caja(W, 0.004, l, { en: [0, cy, cz], giro: [s * a, 0, 0], color: 0x8f4326 });
    for (let i = 0; i < n; i++) { const c = new THREE.Color(tono).offsetHSL(((i * 7 + (s > 0 ? 3 : 0)) % 5 - 2) * 0.006, 0, ((i * 13 + (s > 0 ? 1 : 0)) % 7 - 3) * 0.018); o.pon(new THREE.CylinderGeometry(0.0033, 0.0038, l + 0.001, 6, 1), { en: [-W / 2 + (i + 0.5) * W / n, cy + 0.0026 * Math.cos(a), cz + s * 0.0026 * Math.sin(a)], giro: [Math.PI / 2 + s * a, 0, 0], color: c }); } }
  o.pon(new THREE.CylinderGeometry(0.0046, 0.0046, W, 7), { en: [0, h + alto + 0.004, 0], giro: [0, 0, Math.PI / 2], color: tono });
  for (const s of [1, -1]) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([s * w / 2, h, d / 2, s * w / 2, h, -d / 2, s * w / 2, h + alto, 0], 3)); g.setIndex(s > 0 ? [0, 1, 2] : [1, 0, 2]); g.computeVertexNormals(); o.pon(g, { color: o.muro }); }
}
function casa(o, c, i) {
  const { w, d, h } = c, F = d / 2, luz = i + 1, alto = 0.03; o.base.copy(c.m); o.muro = c.muro;
  o.caja(w, h, d, { en: [0, h / 2, 0], color: c.muro, tono: (v, t) => { t.multiplyScalar(v.y < 0 ? 0.62 : 1); } }).caja(w + 0.004, 0.009, d + 0.004, { en: [0, 0.0045, 0], color: 0x9b9184 }); tejado(o, w, d, h, alto, c.torre ? 0xb5532f : 0xc4623a);
  // el hueco de la puerta: dentro hay luz si hay alguien en casa o si espera a que llegue
  const { w: pw, h: ph } = PUERTA, { px } = c; o.caja(pw + 0.008, ph + 0.005, 0.003, { en: [px, (ph + 0.005) / 2, F + 0.001], color: 0xcdbfa6 }).caja(pw, ph, 0.001, { en: [px, ph / 2, F + 0.0026], color: 0x2b1d14, luce: luz }).caja(pw + 0.012, 0.003, 0.012, { en: [px, 0.0015, F + 0.005], color: 0xb8ad9c });
  o.caja(pw + 0.014, 0.002, 0.012, { en: [px, ph + 0.009, F + 0.006], giro: [0.3, 0, 0], color: c.color });
  const ventana = (x, y, a = 0.016, b = 0.019, z = F) => { o.caja(a + 0.004, b + 0.004, 0.002, { en: [x, y, z], color: 0xfff8ea }).caja(a, b, 0.001, { en: [x, y, z + 0.0012], color: 0x33485a, luce: luz }).caja(0.0012, b, 0.0012, { en: [x, y, z + 0.0016], color: 0xfff8ea }).caja(a, 0.0012, 0.0012, { en: [x, y, z + 0.0016], color: 0xfff8ea }); for (const s of [-1, 1]) o.caja(0.0065, b + 0.003, 0.0018, { en: [x + s * (a / 2 + 0.006), y, z + 0.001], color: c.color }); o.caja(a + 0.004, 0.0024, 0.006, { en: [x, y - b / 2 - 0.0025, z + 0.002], color: 0xcdbfa6 }); };
  const lado = -Math.sign(px || -1), vx = px + lado * 0.036; ventana(c.torre ? -0.037 : vx, 0.034); if (c.torre) ventana(0.037, 0.034); if (h > 0.088) { ventana(-0.024, h - 0.018, 0.013, 0.015); ventana(0.024, h - 0.018, 0.013, 0.015); }
  for (const [k, x] of [vx - 0.005, vx, vx + 0.005].entries()) if (!c.torre) o.bola(0.0032, { en: [x, 0.0245, F + 0.006], color: [0xe0483a, 0xf6c13a, 0xf08ab0][(k + i) % 3] }, 6); if (!c.torre) o.caja(0.018, 0.005, 0.007, { en: [vx, 0.0205, F + 0.005], color: 0x9b5230 });
  for (const s of [-1, 1]) { o.base.multiply(new THREE.Matrix4().makeRotationY(s * Math.PI / 2)); o.caja(0.014, 0.017, 0.001, { en: [0, h * 0.55, w / 2 + 0.0006], color: 0x33485a, luce: luz }).caja(0.018, 0.0024, 0.005, { en: [0, h * 0.55 - 0.0098, w / 2 + 0.001], color: 0xcdbfa6 }); o.base.multiply(new THREE.Matrix4().makeRotationY(-s * Math.PI / 2)); }
  if (c.torre) { // la torre del reloj
    o.caja(0.036, 0.075, 0.036, { en: [0, h + 0.03, 0.012], color: c.muro }).caja(0.041, 0.004, 0.041, { en: [0, h + 0.0675, 0.012], color: 0xcdbfa6 }).pon(new THREE.CylinderGeometry(0.0125, 0.0125, 0.002, 20), { en: [0, h + 0.05, 0.0305], giro: [Math.PI / 2, 0, 0], color: 0xfff8ea }).caja(0.0014, 0.009, 0.001, { en: [0, h + 0.0535, 0.0322], color: 0x2b1d14 }).caja(0.0065, 0.0014, 0.001, { en: [0.003, h + 0.05, 0.0322], color: 0x2b1d14 }).pon(new THREE.ConeGeometry(0.03, 0.034, 4), { en: [0, h + 0.0865, 0.012], giro: [0, Math.PI / 4, 0], color: 0x3d6b7c }).bola(0.003, { en: [0, h + 0.1055, 0.012], color: 0xf0b93a }, 8);
  } else { const x = w * (i % 2 ? 0.27 : -0.27); o.caja(0.013, 0.034, 0.013, { en: [x, h + alto * 0.6 + 0.008, -d * 0.18], color: 0xd9c8ae }).caja(0.017, 0.004, 0.017, { en: [x, h + alto * 0.6 + 0.026, -d * 0.18], color: 0x9b5230 }); c.humo = new THREE.Vector3(x, h + alto * 0.6 + 0.03, -d * 0.18).applyMatrix4(o.base); }
  o.base.identity();
}
function arbol(o, x, z, k, tipo) {
  const y = cerro(x, z), V = tipo ? 0x3f6b3a : 0x5b8a3c; o.tubo(0.0028 * k, 0.004 * k, 0.03 * k, { en: [x, y + 0.013 * k, z], color: 0x6b4a30 }, 7); const oscuro = (v, t) => t.multiplyScalar(0.72 + 0.5 * lim(v.y * 0.5 + 0.5));
  if (tipo) o.pon(new THREE.SphereGeometry(1, 9, 8), { en: [x, y + 0.055 * k, z], escala: [0.0125 * k, 0.042 * k, 0.0125 * k], color: V, tono: oscuro }); else for (const [a, b, c, r] of [[0, 0.046, 0, 0.02], [0.013, 0.038, 0.006, 0.014], [-0.012, 0.04, -0.005, 0.015], [0.002, 0.06, -0.003, 0.013]]) o.pon(new THREE.IcosahedronGeometry(1, 1), { en: [x + a * k, y + b * k, z + c * k], escala: [r * k, r * k * 0.88, r * k], color: V, tono: oscuro });
}
function farola(o, x, z) { o.tubo(0.0012, 0.0018, 0.07, { en: [x, 0.035, z], color: 0x26323a }, 6).tubo(0.004, 0.004, 0.003, { en: [x, 0.0015, z], color: 0x26323a }, 8).bola(0.0046, { en: [x, 0.0735, z], color: 0xffe6ae }, 8).pon(new THREE.ConeGeometry(0.006, 0.004, 8), { en: [x, 0.0795, z], color: 0x26323a }); }

/** El empedrado y la hierba, pintados una vez. */
function suelo() {
  const N = 2048, L = 1.24, c = Object.assign(document.createElement('canvas'), { width: N, height: N }), x = c.getContext('2d'), p = (u) => (u / L + 0.5) * N, m = N / L; let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647, z0 = 0.05; const P = (X, Z) => [p(X), p(Z + z0)];
  x.fillStyle = '#6f8b4a'; x.fillRect(0, 0, N, N); for (let i = 0; i < 26000; i++) { const [a, b] = [r() * N, r() * N]; x.strokeStyle = `hsla(${74 + r() * 34},${28 + r() * 22}%,${30 + r() * 24}%,.5)`; x.lineWidth = 1.5; x.beginPath(); x.moveTo(a, b); x.lineTo(a + (r() - 0.5) * 6, b - 4 - r() * 8); x.stroke(); }
  x.save(); x.beginPath(); x.ellipse(...P(0, PLAZA.z0), (PLAZA.x + 0.045) * m, (PLAZA.z + 0.032) * m, 0, 0, 7); x.fillStyle = '#7d705f'; x.fill(); for (const k of CASAS) { x.save(); x.translate(...P(k.x - k.n[0] * k.d / 2, k.z - k.n[1] * k.d / 2)); x.rotate(-k.giro); x.fillRect(-(k.w / 2 + 0.013) * m, -(k.d / 2 + 0.01) * m, (k.w + 0.026) * m, (k.d + 0.03) * m); x.restore(); }
  // los adoquines, en anillos de elipse
  for (let q = 0.012; q < 1.17; q += 0.047) { const A = (PLAZA.x + 0.012) * q, B = (PLAZA.z + 0.012) * q, l = Math.PI * (3 * (A + B) - Math.sqrt((3 * A + B) * (A + 3 * B))), n = Math.max(3, Math.round(l / 0.0145)), d = r() * 7; for (let i = 0; i < n; i++) { const a = d + (i + (r() - 0.5) * 0.12) / n * Math.PI * 2, X = Math.cos(a) * A, Z = PLAZA.z0 + Math.sin(a) * B, g = Math.atan2(Math.cos(a) * B, -Math.sin(a) * A), h = 0.0118 * (0.62 + 0.38 * Math.abs(Math.cos(a))) * (B / A > 0.9 ? 1 : 0.95); x.save(); x.translate(...P(X, Z)); x.rotate(g); const w = l / n * m * 0.9, H = h * m * 0.82, t = 63 + r() * 15; x.fillStyle = `hsl(${30 + r() * 14},${12 + r() * 12}%,${t}%)`; x.beginPath(); x.roundRect(-w / 2, -H / 2, w, H, 5); x.fill(); x.fillStyle = '#ffffff26'; x.beginPath(); x.roundRect(-w / 2 + 2, -H / 2 + 1.5, w - 5, H * 0.45, 4); x.fill(); x.restore(); } }
  // una estrella de piedra en el centro
  x.save(); x.translate(...P(0, PLAZA.z0)); x.scale(1, 0.72); for (let i = 0; i < 16; i++) { x.rotate(Math.PI / 8); x.fillStyle = i % 2 ? '#c06a43' : '#efe3cb'; x.beginPath(); x.moveTo(0, 0); x.lineTo(-0.0095 * m, -0.024 * m); x.lineTo(0, -(i % 2 ? 0.037 : 0.05) * m); x.lineTo(0.0095 * m, -0.024 * m); x.fill(); } x.restore(); x.restore();
  // la sombra al pie de las casas
  x.filter = 'blur(9px)'; x.fillStyle = '#1d140c8c'; for (const k of CASAS) { x.save(); x.translate(...P(k.x - k.n[0] * k.d / 2, k.z - k.n[1] * k.d / 2)); x.rotate(-k.giro); x.fillRect(-(k.w / 2 + 0.006) * m, -(k.d / 2 + 0.006) * m, (k.w + 0.012) * m, (k.d + 0.012) * m); x.restore(); } x.filter = 'none';
  const t = new THREE.CanvasTexture(c); t.anisotropy = 4; t.colorSpace = THREE.NoColorSpace;
  const RA = 72, AN = 96, pos = [], idx = []; for (let j = 0; j <= RA; j++) for (let i = 0; i <= AN; i++) { const q = j / RA, R = 1.0 * q ** 1.25, a = i / AN * Math.PI * 2, X = Math.cos(a) * R, Z = Math.sin(a) * R; pos.push(X, cerro(X, Z), Z); if (j < RA && i < AN) { const o = j * (AN + 1) + i; idx.push(o, o + 1, o + AN + 1, o + 1, o + AN + 2, o + AN + 1); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  return new THREE.Mesh(g, material({ propios: { tSuelo: { value: t } }, side: THREE.DoubleSide,
    vert: /* glsl */`varying vec3 vP, vN, vO; void main(){ vP = position; vN = normal; vO = (uInv * vec4(cameraPosition, 1.0)).xyz; gl_Position = projectionMatrix * (modelViewMatrix * vec4(position, 1.0)); }`,
    frag: /* glsl */`uniform sampler2D tSuelo; uniform float uMedia; varying vec3 vP, vN, vO;
      void main(){ vec3 n = normalize(vN); n.y = abs(n.y); vec2 u = (vP.xz + vec2(0.0, ${z0.toFixed(3)})) / ${L.toFixed(2)} + 0.5; vec3 c = pow(texture2D(tSuelo, vec2(u.x, 1.0 - u.y)).rgb, vec3(2.2));
        float borde = smoothstep(0.80, 0.97, length(vec2(vP.x / 0.49, (vP.z + 0.05) / 0.31))), m = smoothstep(0.12, 0.85, mix(texture2D(tPiso, reja(vP.xz)).r, uMedia, borde)), s = sombra(vP), llano = smoothstep(0.985, 1.0, n.y);
        float ch = sin(vP.x * 41.0 + sin(vP.z * 33.0) * 1.7) * sin(vP.z * 57.0 + sin(vP.x * 29.0) * 1.9); ch = smoothstep(0.72 - 0.38 * uCharco, 0.86 - 0.38 * uCharco, ch) * llano * smoothstep(0.02, 0.3, uCharco);
        c *= mix(1.0, 0.40, max(m, ch)); c = c * luz(n, s);
        vec3 v = normalize(vP - vO); vec2 o = vec2(sin(vP.x * 900.0 + uT * 9.0), cos(vP.z * 900.0 - uT * 8.0)) * 0.035 * uLluvia; vec3 r = reflect(v, normalize(n + vec3(o.x, 0.0, o.y) * (0.4 + ch)));
        float f = 0.03 + 0.97 * pow(1.0 - max(dot(-v, n), 0.0), 5.0); c += boveda(vec3(r.x, abs(r.y), r.z)) * (m * 0.17 + ch * (0.24 + f)) * llano * (1.0 - 0.55 * s);
        gl_FragColor = vec4(revela(mix(c, uNiebla, bruma(vP))), 1.0); }` }));
}
/** La bóveda y, delante, tres filas de montes que se pierden en la niebla. */
function lejos() {
  const cielo = new THREE.Mesh(new THREE.SphereGeometry(30, 32, 20), material({ side: THREE.BackSide, depthWrite: false, vert: 'varying vec3 vD; void main(){ vD = position; gl_Position = projectionMatrix * (modelViewMatrix * vec4(position, 1.0)); }', frag: 'varying vec3 vD; void main(){ vec3 c = boveda(normalize(vD)); float g = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453); gl_FragColor = vec4(revela(c) + (g - 0.5) / 255.0, 1.0); }' })); cielo.renderOrder = -2; cielo.position.y = 0.4;
  const p = [], c = [], i = []; [[9, 1.5, 0.80], [6, 0.85, 0.62], [3.8, 0.42, 0.42]].forEach(([R, H, k], j) => { const n = 120, b = p.length / 3; for (let q = 0; q <= n; q++) { const a = q / n * Math.PI * 2, y = H * (0.5 + 0.3 * Math.sin(a * 3 + j * 2) + 0.2 * Math.sin(a * 7 + j) + 0.08 * Math.sin(a * 17 + j * 5)); p.push(Math.cos(a) * R, y, Math.sin(a) * R, Math.cos(a) * R, -1.4, Math.sin(a) * R); c.push(k, 1, k, 0); if (q < n) { const o = b + q * 2; i.push(o, o + 1, o + 2, o + 2, o + 1, o + 3); } } });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('aK', new THREE.Float32BufferAttribute(c, 2)); g.setIndex(i);
  const montes = new THREE.Mesh(g, material({ side: THREE.DoubleSide, vert: 'attribute vec2 aK; varying vec2 vK; varying vec3 vD; void main(){ vK = aK; vD = position; gl_Position = projectionMatrix * (modelViewMatrix * vec4(position, 1.0)); }', frag: 'varying vec2 vK; varying vec3 vD; void main(){ vec3 c = vec3(0.10, 0.19, 0.17) * (uCielo + uSol * 0.35); gl_FragColor = vec4(revela(mix(c, uNiebla, max(vK.x, smoothstep(0.35, -0.12, vD.y)))), 1.0); }' })); montes.renderOrder = -1;
  return [cielo, montes];
}

export class Pueblo {
  constructor() {
    this.grupo = new THREE.Group(); const o = new Obra(); CASAS.forEach((c, i) => casa(o, c, i));
    for (const [x, z, k, t] of [[0.375, 0.07, 1.25, 0], [0.41, 0.0, 1.2, 1], [-0.4, -0.02, 1.3, 1], [-0.33, -0.17, 1.35, 1], [-0.185, -0.275, 1.4, 1], [-0.055, -0.3, 1.2, 0], [0.09, -0.3, 1.5, 1], [0.2, -0.265, 1.2, 0], [0.335, -0.155, 1.4, 1], [0.38, -0.12, 1.1, 0], [-0.3, 0.155, 1.0, 0], [0.31, 0.15, 0.9, 0], [-0.41, 0.14, 1.1, 1], [-0.28, -0.25, 1.1, 0]]) arbol(o, x, z, k, t);
    for (const [x, z] of [[-0.29, 0.128], [0.305, 0.112], [-0.055, -0.196], [0.2, -0.175]]) farola(o, x, z);
    { const [x, z] = [0.342, 0.058]; o.caja(0.04, 0.003, 0.013, { en: [x, 0.012, z], giro: [0, -1.35, 0], color: 0xa9683c }).caja(0.04, 0.009, 0.002, { en: [x + 0.0065, 0.02, z + 0.0015], giro: [0, -1.35, 0], color: 0xa9683c }); for (const s of [-1, 1]) o.caja(0.003, 0.012, 0.011, { en: [x + s * 0.0035, 0.006, z + s * 0.0145], giro: [0, -1.35, 0], color: 0x26323a }); }
    const quieto = new THREE.Mesh(o.geometria(), solido()); quieto.name = 'casas'; this.piso = suelo(); this.piso.name = 'suelo'; this.grupo.add(quieto, this.piso); this.lejos = new THREE.Group(); this.lejos.add(...lejos()); this.grupo.add(this.lejos);
    // puertas
    { const p = new Obra().caja(PUERTA.w, PUERTA.h, 0.002, { en: [PUERTA.w / 2, PUERTA.h / 2, 0] }).caja(PUERTA.w * 0.7, PUERTA.h * 0.3, 0.003, { en: [PUERTA.w / 2, PUERTA.h * 0.28, 0], color: 0xe8e8e8, tono: (v, t) => t.setRGB(0.99, 0.99, 0.99) }).bola(0.0018, { en: [PUERTA.w * 0.85, PUERTA.h * 0.47, 0.002], color: 0xf0c24a }, 6), g = p.geometria(), t = new Float32Array(CASAS.length * 3); CASAS.forEach((c, i) => new THREE.Color(c.color).toArray(t, i * 3)); g.setAttribute('aTinte', new THREE.InstancedBufferAttribute(t, 3)); this.puertas = new THREE.InstancedMesh(g, solido({ tinte: true }), CASAS.length); this.puertas.name = 'puertas'; this.puertas.frustumCulled = false; this.grupo.add(this.puertas); }
    this.abre = CASAS.map(() => 0); this.quiere = CASAS.map(() => 0); this.dentro = CASAS.map(() => 0); this.guiña = CASAS.map(() => 0); this.luz = CASAS.map(() => 0);
    // nubes de algodón y humo de las chimeneas
    this.copos = []; const azar = (i) => { const s = Math.sin(i * 127.1 + 3.7) * 43758.5453; return s - Math.floor(s); }; [[-0.34, 0.62, -0.2, 1], [-0.12, 0.66, -0.3, 1.25], [0.14, 0.63, -0.24, 1.15], [0.36, 0.65, -0.17, 1], [0.0, 0.7, -0.06, 0.9], [-0.27, 0.69, -0.02, 0.8], [0.28, 0.7, -0.03, 0.8]].forEach(([x, y, z, k], j) => { for (let i = 0; i < 8; i++) { const a = i / 7 * 2 - 1, r = (0.062 - 0.03 * a * a) * k * (0.85 + 0.3 * azar(j * 9 + i)); this.copos.push({ x: x + a * 0.105 * k, y: y + (azar(j * 5 + i * 3) - 0.35) * 0.03 * k, z: z + (azar(j * 7 + i) - 0.5) * 0.06, r, lado: x < 0 ? -1 : 1, f: azar(i + j) * 6 }); } });
    this.nubes = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 3), material({ vert: 'varying vec3 vN; varying float vY; void main(){ vec4 q = instanceMatrix * vec4(position, 1.0); vN = normalize(mat3(instanceMatrix) * normal); vY = position.y; gl_Position = projectionMatrix * (modelViewMatrix * q); }', frag: 'varying vec3 vN; varying float vY; void main(){ vec3 n = normalize(vN); vec3 c = vec3(0.86, 0.88, 0.92) * (uCielo * (0.62 + 0.36 * n.y) + uSol * (0.25 + 0.55 * max(dot(n, uSolD), 0.0))); gl_FragColor = vec4(revela(c), 1.0); }' }), this.copos.length); this.nubes.name = 'nubes'; this.nubes.frustumCulled = false; this.grupo.add(this.nubes);
    this.humos = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), material({ transparent: true, depthWrite: false, vert: 'attribute float aA; varying float vA; varying vec3 vN; void main(){ vA = aA; vN = normal; gl_Position = projectionMatrix * (modelViewMatrix * (instanceMatrix * vec4(position, 1.0))); }', frag: 'varying float vA; varying vec3 vN; void main(){ gl_FragColor = vec4(revela((uCielo + uSol * 0.4) * (0.75 + 0.2 * vN.y)), vA); }' }), 40); this.humos.geometry.setAttribute('aA', this.alfa = new THREE.InstancedBufferAttribute(new Float32Array(40), 1)); this.humos.name = 'humo'; this.humos.frustumCulled = false; this.grupo.add(this.humos);
    this.M = new THREE.Matrix4(); this.V = new THREE.Vector3(); this.W = new THREE.Vector3(); this.Q = new THREE.Quaternion(); this.E = new THREE.Euler(); this.reinicia();
  }
  reinicia() { this.dentro.fill(0); this.quiere.fill(0); this.abre.fill(0); this.luz.fill(0); this.guiña.fill(0); this.actualiza(0, 0, 0); }
  /** nubes: 0, cielo limpio; 1, encima del pueblo. */
  actualiza(dt, t, nubes) {
    const { M, V, W, Q, E } = this; CASAS.forEach((c, i) => {
      this.abre[i] += (this.quiere[i] - this.abre[i]) * Math.min(1, dt * 7); Q.setFromEuler(E.set(0, c.giro - 1.9 * this.abre[i], 0)); this.puertas.setMatrixAt(i, M.compose(c.gozne, Q, V.set(1, 1, 1)));
      const g = this.guiña[i] ? 0.72 + 0.28 * Math.sin(t * 5) : 0, v = Math.max(g, this.dentro[i] ? 0.85 : 0, this.quiere[i] * 0.55); this.luz[i] += (v - this.luz[i]) * Math.min(1, dt * 5); U.uVent.value[i] = this.luz[i];
    }); this.puertas.instanceMatrix.needsUpdate = true; Q.identity();
    const k = nubes * nubes * (3 - 2 * nubes); this.nubes.visible = k > 0.001; if (this.nubes.visible) { this.copos.forEach((c, i) => { const r = c.r * (0.35 + 0.65 * k); this.nubes.setMatrixAt(i, M.compose(V.set(c.x + c.lado * (1 - k) * 1.5 + 0.004 * Math.sin(t * 0.4 + c.f), c.y + (1 - k) * 0.16, c.z - (1 - k) * 0.5), Q, W.set(r * 1.15, r * 0.8, r))); }); this.nubes.instanceMatrix.needsUpdate = true; }
    let n = 0; CASAS.forEach((c, i) => { if (!c.humo || !this.dentro[i]) return; for (let j = 0; j < 5; j++) { const f = (t * 0.16 + j / 5 + i * 0.37) % 1, r = 0.004 + 0.011 * f; this.humos.setMatrixAt(n, M.compose(V.set(c.humo.x + 0.02 * f * f + 0.004 * Math.sin(t + j * 2 + i), c.humo.y + f * 0.075, c.humo.z), Q, W.set(r, r, r))); this.alfa.array[n++] = 0.5 * suave(0, 0.12, f) * (1 - f); } }); this.humos.count = n; this.humos.visible = n > 0; if (n) { this.humos.instanceMatrix.needsUpdate = true; this.alfa.needsUpdate = true; }
  }
}
