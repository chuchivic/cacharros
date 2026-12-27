// Lo que llena las calles: árboles, coches, farolas, bancos, setos, marquesinas, señales, pistas, piscinas y verjas.
// Lo repetido se dibuja con instancias y sólo cerca de quien mira; la lista se rehace cada pocos metros.
import * as THREE from 'three';
import { material } from './horas.js';
import { Malla } from './malla.js';

const VERT = /* glsl */`attribute vec4 iPos, iCol; attribute vec3 color; varying vec3 vP, vN, vC; varying float vAlto;
void main() { float c = cos(iPos.w), s = sin(iPos.w); vec3 p = position * iCol.a; p = vec3(p.x * c - p.z * s, p.y, p.x * s + p.z * c); vN = vec3(normal.x * c - normal.z * s, normal.y, normal.x * s + normal.z * c); vP = p + iPos.xyz; vAlto = p.y; vC = color.x < 0.0 ? iCol.rgb * -color.x : color; gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.0); }`;
const FRAG = /* glsl */`varying vec3 vP, vN, vC; varying float vAlto; void main() { bool luz = vC.x > 1.0; vec3 N = normalize(vN), c = ilumina(luz ? vec3(0.72, 0.7, 0.64) : vC, vP, N, vAlto); if (luz) c += vec3(3.4, 2.3, 1.2) * uFarola; else if (vC.b > vC.r * 1.35 && vC.r < 0.05) { vec3 V = normalize(vP - cameraPosition), r = reflect(V, N); c = mix(c, cieloEn(vec3(r.x, abs(r.y), r.z)), 0.1 + 0.5 * pow(1.0 - abs(dot(V, N)), 3.0)); } gl_FragColor = vec4(acaba(c, vP), 1.0);
  #include <colorspace_fragment>
}`; // color rojo > 1: farola encendida; azul muy oscuro: cristal

export class Cerca { // una clase de objeto repetido
  constructor(nombre, malla, mat, datos, { r0 = 0, r1, max, gigante = [0, 0], giro = 0 }) {
    Object.assign(this, { datos, r0, r1, max, gigante }); const g = malla.isBufferGeometry ? malla : malla.geometria(THREE.InstancedBufferGeometry); this.a = new THREE.InstancedBufferAttribute(new Float32Array(max * 4), 4).setUsage(THREE.DynamicDrawUsage); this.b = new THREE.InstancedBufferAttribute(new Float32Array(max * 4), 4).setUsage(THREE.DynamicDrawUsage); g.setAttribute('iPos', this.a); g.setAttribute('iCol', this.b); g.instanceCount = 0;
    this.m = new THREE.Mesh(g, mat); this.m.frustumCulled = false; this.m.name = nombre; this.m.renderOrder = 2; this.g = g;
  }
  cerca(x, z, gigante) {
    const [r0, r1] = gigante ? this.gigante : [this.r0, this.r1], a = this.a.array, b = this.b.array, D = this.datos, c0 = r0 * r0, c1 = r1 * r1; let n = 0; if (r1 > 0) for (let i = 0; i < D.length && n < this.max; i++) { const d = D[i], u = d[0] - x, v = d[2] - z, q = u * u + v * v; if (q < c0 || q >= c1) continue; const k = n++ * 4; a[k] = d[0]; a[k + 1] = d[1]; a[k + 2] = d[2]; a[k + 3] = d[3]; b[k] = d[4]; b[k + 1] = d[5]; b[k + 2] = d[6]; b[k + 3] = d[7]; }
    this.g.instanceCount = n; this.m.visible = n > 0; this.a.clearUpdateRanges(); this.a.addUpdateRange(0, n * 4); this.a.needsUpdate = true; this.b.clearUpdateRanges(); this.b.addUpdateRange(0, n * 4); this.b.needsUpdate = true;
  }
}

let sem = 11; const azar = () => (sem = (sem * 16807) % 2147483647) / 2147483647;
const HOJAS = { alphaToCoverage: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.ZeroFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor }; // la cobertura no debe agujerear el lienzo
const T = -1; // «del color de la instancia»
function coche(detalle) {
  const m = new Malla(), vid = [0.018, 0.024, 0.034], negro = [0.02, 0.02, 0.022], K = [T, 0, 0], K2 = [T * 0.82, 0, 0];
  if (!detalle) { m.caja(0, 0.25, 0, 4.2, 0.62, 1.74, K); m.caja(-0.15, 0.87, 0, 2.5, 0.55, 1.5, vid, { ex: 0.72, ez: 0.86 }); return m; }
  m.caja(0, 0.3, 0, 4.15, 0.34, 1.76, K2); m.caja(0, 0.64, 0, 4.2, 0.27, 1.74, K, { ex: 0.95, ez: 0.93 }); m.caja(-0.2, 0.9, 0, 2.55, 0.5, 1.55, vid, { ex: 0.68, ez: 0.82, dz: 0 }); m.caja(-0.2, 1.4, 0, 1.76, 0.05, 1.28, K);
  for (const s of [1, -1]) { m.caja(-0.2, 0.9, s * 0.69, 0.09, 0.5, 0.05, K, { dz: -s * 0.12 }); m.caja(2.03, 0.62, s * 0.62, 0.1, 0.14, 0.36, [0.8, 0.8, 0.76]); m.caja(-2.04, 0.66, s * 0.66, 0.08, 0.16, 0.28, [0.4, 0.02, 0.015]); m.caja(0.72, 0.9, s * 0.93, 0.12, 0.13, 0.2, K); for (const x of [1.3, -1.3]) { m.tubo([x, 0.31, s * 0.7], [x, 0.31, s * 0.9], 0.31, 0.31, 9, negro, true); m.tubo([x, 0.31, s * 0.88], [x, 0.31, s * 0.91], 0.19, 0.17, 7, [0.35, 0.36, 0.37], true); } }
  m.caja(2.09, 0.38, 0, 0.04, 0.1, 0.5, [0.75, 0.75, 0.72]); m.caja(-2.1, 0.5, 0, 0.04, 0.11, 0.5, [0.75, 0.75, 0.72]); return m;
}
function farola(tipo) {
  const m = new Malla(), g = [0.13, 0.15, 0.15], luz = [2, 1, 1]; if (tipo) { m.tubo([0, 0, 0], [0, 3.1, 0], 0.13, 0.1, 8, [0.4, 0.38, 0.35]); m.caja(0, 0, 0, 0.42, 0.18, 0.42, [0.36, 0.34, 0.31]); m.tubo([0, 3.1, 0], [0, 3.22, 0], 0.2, 0.2, 8, g, true); m.tubo([0, 3.22, 0], [0, 3.46, 0], 0.17, 0.25, 8, luz); m.tubo([0, 3.46, 0], [0, 3.62, 0], 0.25, 0.2, 8, luz); m.tubo([0, 3.62, 0], [0, 3.78, 0], 0.25, 0.04, 8, g); return m; }
  m.tubo([0, 0, 0], [0, 1.1, 0], 0.11, 0.09, 8, g); m.tubo([0, 1.1, 0], [0, 7.4, 0], 0.075, 0.05, 6, g); m.tubo([0, 7.35, 0], [1.5, 7.75, 0], 0.04, 0.035, 5, g); m.caja(1.75, 7.68, 0, 0.75, 0.13, 0.28, g, { abajo: true }); m.caja(1.78, 7.64, 0, 0.55, 0.05, 0.22, luz, { abajo: true }); return m;
}
function banco() { const m = new Malla(), t = [0.62, 0.59, 0.52], h = [0.1, 0.11, 0.11]; for (const z of [-0.16, 0, 0.16]) m.caja(0, 0.43, z, 1.8, 0.035, 0.13, t, { abajo: true }); for (const y of [0.58, 0.74]) m.caja(0, y, -0.29 - (y - 0.58) * 0.3, 1.8, 0.12, 0.035, t, { abajo: true }); for (const x of [-0.7, 0.7]) { m.caja(x, 0, 0.14, 0.05, 0.43, 0.05, h); m.caja(x, 0, -0.24, 0.05, 0.86, 0.05, h, { dz: -0.1 }); m.caja(x, 0.38, -0.02, 0.05, 0.05, 0.42, h); } return m; }
function seto() { const m = new Malla(), n = 5; for (let i = 0; i < n; i++) { const x = (i + 0.5) / n * 4.2 - 2.1, a = [T * (0.82 + azar() * 0.35), 0, 0]; m.caja(x, 0, (azar() - 0.5) * 0.08, 4.2 / n + 0.03, 0.78 + azar() * 0.12, 0.74 + azar() * 0.1, a, { ex: 0.97, ez: 0.86 }); } return m; }
function parada() { const m = new Malla(), g = [0.16, 0.18, 0.2], v = [0.02, 0.03, 0.045]; m.caja(0, 2.35, 0, 3.6, 0.1, 1.5, g, { abajo: true }); for (const x of [-1.7, 1.7]) { m.caja(x, 0, -0.62, 0.08, 2.35, 0.08, g); m.caja(x, 0, 0.6, 0.08, 2.35, 0.08, g); } m.caja(-0.4, 0.25, -0.66, 2.5, 1.95, 0.03, v); m.caja(1.7, 0.3, 0, 0.12, 1.85, 1.1, [0.5, 0.12, 0.1]); m.caja(-0.4, 0.44, -0.4, 2.1, 0.05, 0.34, [0.45, 0.46, 0.46], { abajo: true }); for (const x of [-1.2, 0.4]) m.caja(x, 0, -0.4, 0.05, 0.44, 0.3, g); return m; }

// ---------------------------------------------------------------- árboles
function atlasArbol() { // rojo: silueta; verde: claro y oscuro; azul: tronco. Arriba, copas enteras para lejos; abajo, ramas para cerca
  const c = document.createElement('canvas'); c.width = 1024; c.height = 512; const g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, 1024, 512);
  const hoja = (x, y, r, l) => { g.fillStyle = `rgb(255,${l | 0},0)`; g.beginPath(); g.ellipse(x, y, r, r * (0.5 + azar() * 0.4), azar() * 6, 0, 7); g.fill(); }, tronco = (x, y0, y1, w) => { g.fillStyle = 'rgb(255,120,255)'; g.beginPath(); g.moveTo(x - w, y1); g.lineTo(x - w * 0.6, y0); g.lineTo(x + w * 0.6, y0); g.lineTo(x + w, y1); g.fill(); };
  const recorta = (i, j, fn) => { g.save(); g.beginPath(); g.rect(i * 256 + 2, j * 256 + 2, 252, 252); g.clip(); g.translate(i * 256, j * 256); fn(); g.restore(); };
  for (const i of [0, 3]) recorta(i, 0, () => { tronco(128, 120, 256, 6); const B = Array.from({ length: 13 }, () => { const a = azar() * 6.28, r = Math.sqrt(azar()) * 58; return [128 + Math.cos(a) * r, 92 + Math.sin(a) * r * 0.86, 24 + azar() * 16]; }).sort((a, b) => b[1] - a[1]); for (const [x, y, r] of B) for (let k = 0; k < 90; k++) { const a = azar() * 6.28, q = Math.sqrt(azar()) * r; hoja(x + Math.cos(a) * q, y + Math.sin(a) * q, 3 + azar() * 3.5, 150 - Math.sin(a) * q / r * 65 + (azar() - 0.5) * 60 - (y - 92) * 0.45); } });
  recorta(1, 0, () => { tronco(128, 200, 256, 6); for (let f = 0; f < 15; f++) { const y = 236 - f * 15.5, w = 84 * (1 - f / 15.6); for (let k = 0; k < 130 * (1 - f / 18); k++) { const u = azar() * 2 - 1; hoja(128 + u * w, y - (1 - Math.abs(u)) * 17 + azar() * 13, 2.5 + azar() * 3.5, 90 + (1 - Math.abs(u)) * 45 + azar() * 60); } } });
  recorta(2, 0, () => { for (let k = 0; k < 1500; k++) { const y = 10 + azar() * 240, w = 46 * Math.pow(Math.min(1, (y - 2) / 60), 0.5); hoja(128 + (azar() * 2 - 1) * w, y, 3 + azar() * 3, 105 + azar() * 70); } });
  for (const [i, n, r] of [[0, 230, 11], [1, 420, 5], [3, 300, 7]]) recorta(i, 1, () => { for (let k = 0; k < n; k++) { const a = azar() * 6.28, q = Math.pow(azar(), 0.62) * 112; hoja(128 + Math.cos(a) * q, 128 + Math.sin(a) * q, r * (0.6 + azar() * 0.7), 95 + azar() * 130); } });
  const t = new THREE.CanvasTexture(c); t.flipY = false; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = 2; return t;
}
function arbol(tipo) { // tipo 0 de hoja ancha (radio 2,4), 1 conífera (radio 2), 2 ciprés recortado, 3 en flor
  const m = new Malla(), uv = [], tr = [0.13, 0.1, 0.075], rel = () => { while (uv.length < m.p.length / 3 * 2) uv.push(-1, 0); }, carta = (x, y, z, r, cel, cx, cy, cz, v) => { // ramita: un plano con hojas; normal hacia fuera de la copa
    const d = new THREE.Vector3(x - cx, y - cy, z - cz).normalize(), u = new THREE.Vector3(azar() - 0.5, azar() - 0.5, azar() - 0.5).cross(d).normalize(), w = d.clone().cross(u), inc = (azar() - 0.5) * 1.1, e = w.multiplyScalar(Math.cos(inc)).addScaledVector(d, Math.sin(inc)), P = (a, b) => [x + (u.x * a + e.x * b) * r, y + (u.y * a + e.y * b) * r, z + (u.z * a + e.z * b) * r], n = [d.x, d.y, d.z], c = [T * v, 0, 0], q = [P(-1, -1), P(1, -1), P(1, 1), P(-1, 1)], t = [[0, 0], [1, 0], [1, 1], [0, 1]].map(([a, b]) => [(cel + 0.01 + a * 0.98) / 4, 0.505 + b * 0.49]);
    m.tri(q[0], q[1], q[2], c, n, n, n); m.tri(q[0], q[2], q[3], c, n, n, n); uv.push(...t[0], ...t[1], ...t[2], ...t[0], ...t[2], ...t[3]); };
  const bulto = (x, y, z) => 0.86 + 0.2 * Math.sin(x * 5.1 + y * 3.7) * Math.cos(z * 4.3 - y * 2.1);
  if (tipo === 0 || tipo === 3) { m.tubo([0, -0.2, 0], [0.05, 2.1, 0.02], 0.17, 0.12, 6, tr); for (const [x, z] of [[1, 0.3], [-0.7, 0.8], [-0.2, -1]]) m.tubo([0.05, 2, 0.02], [x, 3.7, z], 0.09, 0.04, 4, tr); m.bola(0, 4.5, 0, 1.75, [T * 0.42, 0, 0], 1, bulto); rel(); const n = 34; for (let i = 0; i < n; i++) { const h = 1 - (i + 0.5) / n * 1.85, a = i * 2.39996, r = Math.sqrt(Math.max(0, 1 - h * h)), R = 1.72 + azar() * 0.35; carta(Math.cos(a) * r * R, 4.5 + h * R * 0.92, Math.sin(a) * r * R, 0.95 + azar() * 0.25, tipo, 0, 4.2, 0, 0.8 + azar() * 0.35); } }
  else if (tipo === 1) { m.tubo([0, -0.2, 0], [0, 1.4, 0], 0.16, 0.13, 6, tr); m.tubo([0, 0.9, 0], [0, 6, 0], 1.2, 0.03, 8, [T * 0.42, 0, 0]); rel(); for (let i = 0; i < 40; i++) { const h = i / 40, a = i * 2.39996, r = 1.75 * (1 - h) + 0.1; carta(Math.cos(a) * r * 0.8, 1 + h * 4.9, Math.sin(a) * r * 0.8, 0.8 * (1 - h * 0.55), 1, 0, 0.6 + h * 4.9, 0, 0.75 + azar() * 0.4); } }
  else { m.tubo([0, 0, 0], [0, 0.22, 0], 0.5, 0.95, 9, [T * 0.55, 0, 0]); m.tubo([0, 0.22, 0], [0, 3.1, 0], 0.95, 0.86, 9, [T * 0.85, 0, 0]); m.tubo([0, 3.1, 0], [0, 3.6, 0], 0.86, 0.3, 9, [T, 0, 0], true); rel(); }
  const g = m.geometria(THREE.InstancedBufferGeometry); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); return g;
}

export function cosas(B, R, op = {}) {
  const grupo = new THREE.Group(), C = [], cm = (L, col, esc = () => 1) => L.map((d, i) => [d[0] / 100, d[2] / 100, d[1] / 100, (d[3] ?? 0) / 100, ...col(d, i), esc(d, i)]); grupo.name = 'cosas';
  const mat = material({ vertexShader: VERT, fragmentShader: FRAG }), mete = (...a) => { const c = new Cerca(...a); C.push(c); grupo.add(c.m); return c; };
  const PINTURA = [[0.62, 0.62, 0.6], [0.62, 0.62, 0.6], [0.05, 0.052, 0.058], [0.24, 0.25, 0.26], [0.36, 0.37, 0.38], [0.3, 0.03, 0.03], [0.04, 0.09, 0.22], [0.12, 0.14, 0.16], [0.35, 0.3, 0.22], [0.05, 0.15, 0.12]], coches = cm(B.coches, () => PINTURA[Math.floor(azar() * PINTURA.length)], () => 0.95 + azar() * 0.1);
  mete('coches', coche(true), mat, coches, { r1: 30, max: 90 }); mete('coches lejos', coche(false), mat, coches, { r0: 30, r1: 210, max: 1800, gigante: [0, 420] });
  const blanco = () => [1, 1, 1], f = (k) => cm(B.farolas.filter((d) => d[4] === k * 100), blanco); mete('farolas', farola(0), mat, f(0), { r1: 115, max: 160 }); mete('farolas de parque', farola(1), mat, f(1), { r1: 80, max: 110 });
  mete('bancos', banco(), mat, cm(B.bancos, blanco), { r1: 60, max: 90 }); mete('setos', seto(), mat, cm(B.setos, () => { const v = 0.85 + azar() * 0.3; return [0.075 * v, 0.125 * v, 0.035 * v]; }), { r1: 90, max: 220, gigante: [0, 0] }); mete('marquesinas', parada(), mat, cm(B.paradas, blanco), { r1: 220, max: 30 });

  // árboles
  const atlas = atlasArbol(), VERDE = [() => { const v = 0.8 + azar() * 0.45, a = azar(); return [(0.075 + a * 0.05) * v, 0.15 * v, 0.036 * v]; }, () => { const v = 0.8 + azar() * 0.4; return [0.04 * v, 0.078 * v, 0.042 * v]; }, () => [0.06, 0.11, 0.035], () => { const v = 0.85 + azar() * 0.2; return [0.62 * v, 0.38 * v, 0.44 * v]; }], RAD = [2.4, 2, 0.9, 2.4], arb = B.arboles.map((d) => { const k = d[4] / 100; return [d[0] / 100, d[2] / 100, d[1] / 100, azar() * 6.28, ...VERDE[k](), d[3] / 100 / RAD[k], k]; });
  const uCentro = { value: new THREE.Vector3(0, 0, 45) }, matA = material({ uniforms: { tAtlas: { value: atlas } }, side: THREE.DoubleSide, ...HOJAS,
    vertexShader: /* glsl */`attribute vec4 iPos, iCol; attribute vec3 color; uniform float uT; varying vec3 vP, vN, vC; varying float vAlto; varying vec2 vUv; void main() { float c = cos(iPos.w), s = sin(iPos.w); vec3 p = position * iCol.a; p = vec3(p.x * c - p.z * s, p.y, p.x * s + p.z * c); vN = vec3(normal.x * c - normal.z * s, normal.y, normal.x * s + normal.z * c); vP = p + iPos.xyz; vUv = uv; if (uv.x >= 0.0) vP.xz += 0.045 * vec2(sin(uT * 1.3 + vP.x * 0.8 + vP.y), cos(uT * 1.1 + vP.z * 0.9)); vAlto = p.y; vC = color.x < 0.0 ? iCol.rgb * -color.x : color; gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.0); }`,
    fragmentShader: /* glsl */`uniform sampler2D tAtlas; varying vec3 vP, vN, vC; varying float vAlto; varying vec2 vUv; void main() { vec3 c = vC; float a = 1.0; if (vUv.x >= 0.0) { vec4 t = texture2D(tAtlas, vUv); a = (t.r - 0.42) / max(fwidth(t.r), 0.001) + 0.5; if (a < 0.15) discard; c *= 0.45 + t.g * 1.15; } vec3 N = normalize(vN), l = ilumina(c, vP, N, vAlto + 1.0); l += c * uSolCol * 0.12 * step(uCanal, 1.5); gl_FragColor = vec4(acaba(l, vP), clamp(a, 0.0, 1.0));
  #include <colorspace_fragment>
}` });
  const RA = 42; [0, 1, 2, 3].forEach((k) => { const c = mete('árboles ' + k, arbol(k), matA, arb.filter((a) => a[8] === k), { r1: RA, max: k ? 40 : 110 }); c.m.renderOrder = 3; });
  const q = new THREE.InstancedBufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0], 3)); q.setIndex([0, 1, 2, 0, 2, 3]); const P = new Float32Array(arb.length * 4), K = new Float32Array(arb.length * 4); arb.forEach((a, i) => { P.set([a[0], a[1], a[2], a[8]], i * 4); K.set([a[4], a[5], a[6], a[7]], i * 4); }); q.setAttribute('iPos', new THREE.InstancedBufferAttribute(P, 4)); q.setAttribute('iCol', new THREE.InstancedBufferAttribute(K, 4)); q.instanceCount = arb.length;
  const lejos = new THREE.Mesh(q, material({ uniforms: { tAtlas: { value: atlas }, uCentro }, ...HOJAS, side: THREE.DoubleSide,
    vertexShader: /* glsl */`attribute vec4 iPos, iCol; uniform vec3 uCentro; varying vec3 vP, vC, vU, vR, vF; varying float vAlto; varying vec3 vQ; void main() { float k = iPos.w; vec2 m = k < 0.5 || k > 2.5 ? vec2(3.1, 6.9) : k < 1.5 ? vec2(2.35, 6.6) : vec2(1.9, 3.7); m *= iCol.a; vec3 c = iPos.xyz; float cerca = step(distance(c.xz, uCentro.xy), uCentro.z);
  vec3 f = normalize(cameraPosition - (c + vec3(0.0, m.y * 0.5, 0.0))), r = normalize(vec3(f.z, 0.0, -f.x)), u = cross(f, r); vP = c + vec3(0.0, m.y * 0.5, 0.0) + r * position.x * m.x + u * (position.y - 0.5) * m.y; vAlto = position.y * m.y; vC = iCol.rgb; vU = u; vR = r; vF = f; vQ = vec3(position.xy, k); gl_Position = cerca > 0.5 ? vec4(2.0, 2.0, 2.0, 1.0) : projectionMatrix * viewMatrix * vec4(vP, 1.0); }`,
    fragmentShader: /* glsl */`uniform sampler2D tAtlas; varying vec3 vP, vC, vU, vR, vF; varying float vAlto; varying vec3 vQ; void main() { vec2 uv = vec2((vQ.x * 0.5 + 0.5) * 0.98 + 0.01 + floor(vQ.z + 0.5), (1.0 - vQ.y) * 0.49 * 2.0 + 0.01) / vec2(4.0, 2.0); vec4 t = texture2D(tAtlas, uv); float a = (t.r - 0.4) / max(fwidth(t.r), 0.001) + 0.5; if (a < 0.15) discard; float tr = step(0.5, t.b); vec3 c = mix(vC * (0.35 + t.g * 1.15), vec3(0.13, 0.1, 0.075), tr); vec2 e = vec2(vQ.x, vQ.y * 2.0 - 1.15); vec3 N = normalize(vR * e.x + vU * e.y + vF * 0.55); vec3 l = ilumina(c, vP, N, vAlto + 1.0); l += c * uSolCol * 0.12 * step(uCanal, 1.5) * (1.0 - tr); gl_FragColor = vec4(acaba(l, vP), clamp(a, 0.0, 1.0));
  #include <colorspace_fragment>
}` })); lejos.frustumCulled = false; lejos.name = 'árboles lejos'; lejos.renderOrder = 4; grupo.add(lejos);

  grupo.add(pintura(B, R), pistas(B, R), verjas(B, R), placas(B, R));
  return { grupo, cerca(x, z, g) { for (const c of C) c.cerca(x, z, g); uCentro.value.set(x, z, g ? 0 : RA); } };
}

/** Malla fija con altura sobre el suelo calculada vértice a vértice. */
export function fija(m, R, nombre, op = {}) {
  const g = m.geometria(), n = m.p.length / 3, a = new Float32Array(n); for (let i = 0; i < n; i++) a[i] = m.p[i * 3 + 1] - R.en(m.p[i * 3], m.p[i * 3 + 2]); g.setAttribute('alto', new THREE.BufferAttribute(a, 1));
  const o = new THREE.Mesh(g, material({ ...op, vertexShader: 'attribute vec3 color; attribute float alto; varying vec3 vP, vN, vC; varying float vAlto; void main(){ vP = position; vN = normal; vC = color; vAlto = alto; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }', fragmentShader: FRAG })); o.name = nombre; o.matrixAutoUpdate = false; o.renderOrder = 2; return o;
}
function pintura(B, R) { // pasos de cebra y líneas, pegados al relieve
  const m = new Malla(), bl = [0.62, 0.62, 0.6], tira = (x, z, an, l, w) => { const c = Math.cos(an), s = Math.sin(an), P = (u, v) => { const a = x + c * u - s * v, b = z + s * u + c * v; return [a, R.en(a, b) + 0.025, b]; }, n = Math.max(1, Math.ceil(l / 2.5)); for (let i = 0; i < n; i++) { const u = -l / 2 + l * i / n, t = u + l / n; m.cuad(P(u, -w / 2), P(u, w / 2), P(t, w / 2), P(t, -w / 2), bl); } };
  for (const [x, z, , an, a] of B.pasos) { const X = x / 100, Z = z / 100, g = an / 100, w = a / 100 - 0.7, n = Math.floor(w); for (let i = 0; i < n; i++) { const v = (i + 0.5) / n * w - w / 2; tira(X - Math.sin(g) * v, Z + Math.cos(g) * v, g, 3.6, 0.5); } } for (const [x, z, , an] of B.marcas) tira(x / 100, z / 100, an / 100, 3, 0.11);
  const o = fija(m, R, 'pintura', { polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }); o.renderOrder = 6; return o;
}
function pistas(B, R) {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 512; const g = c.getContext('2d'), linea = (x) => { g.strokeStyle = '#eef0ea'; g.lineWidth = 3; g.strokeRect(x + 16, 16, 480, 480); g.beginPath(); g.moveTo(x + 256, 16); g.lineTo(x + 256, 496); g.stroke(); g.beginPath(); g.ellipse(x + 256, 256, 42, 65, 0, 0, 7); g.stroke(); };
  for (let i = 0; i < 16; i++) { g.fillStyle = i % 2 ? '#4d6f3c' : '#587b45'; g.fillRect(i * 32, 0, 32, 512); } linea(0); for (const s of [0, 1]) { const X = (u) => s ? 496 - u : 16 + u; for (const [u, h] of [[76, 290], [25, 132]]) g.strokeRect(Math.min(X(0), X(u)), 256 - h / 2, u, h); }
  g.fillStyle = '#fff'; g.fillRect(512, 0, 512, 512); g.fillStyle = 'rgba(0,0,0,.08)'; g.fillRect(512 + 16, 16, 480, 480); linea(512); for (const s of [0, 1]) { g.beginPath(); g.ellipse(512 + (s ? 496 : 16), 256, 110, 170, 0, s ? 1.57 : -1.57, s ? 4.71 : 1.57); g.stroke(); }
  const t = new THREE.CanvasTexture(c); t.anisotropy = 8; t.flipY = false; const pos = [], uv = [], col = [], ind = [], pone = (cx, cz, y, ax, az, l, w, verde, k) => { const b = pos.length / 3; for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { pos.push(cx + ax * u * l / 2 - az * v * w / 2, y, cz + az * u * l / 2 + ax * v * w / 2); uv.push((verde ? 0 : 0.5) + (u + 1) / 4, (v + 1) / 2); col.push(...k); } ind.push(b, b + 3, b + 2, b, b + 2, b + 1); };
  for (const p of B.pistas) { const V = []; for (let i = 0; i < p.p.length; i += 2) V.push([p.p[i] / 100, p.p[i + 1] / 100]); let L = 0, ax = 1, az = 0; V.forEach((a, i) => { const b = V[(i + 1) % V.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l > L) { L = l; ax = (b[0] - a[0]) / l; az = (b[1] - a[1]) / l; } }); const u = V.map((a) => a[0] * ax + a[1] * az), v = V.map((a) => -a[0] * az + a[1] * ax), u0 = Math.min(...u), u1 = Math.max(...u), v0 = Math.min(...v), v1 = Math.max(...v), cu = (u0 + u1) / 2, cv = (v0 + v1) / 2, cx = cu * ax - cv * az, cz = cu * az + cv * ax, verde = p.c[1] > p.c[0] * 1.02 && p.d === 'soccer'; if (Math.hypot(cx - B.estadio.x, cz - B.estadio.z) < 60) continue; // el del estadio va en hitos.js
    pone(cx, cz, Math.max(...V.map((a) => R.en(...a)), R.en(cx, cz)) + 0.05, ax, az, u1 - u0, v1 - v0, verde, verde ? [1, 1, 1] : p.c.map((x) => Math.pow(x / 255, 2.2) * 0.75)); }
  pone(B.estadio.x, B.estadio.z, B.estadio.y + 0.12, 0, 1, 105, 68, true, [1, 1.05, 0.95]);
  const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); q.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); q.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); q.setIndex(ind);
  const o = new THREE.Mesh(q, material({ uniforms: { tPista: { value: t } }, vertexShader: 'attribute vec3 color; varying vec3 vP, vC; varying vec2 vUv; void main(){ vP = position; vC = color; vUv = uv; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }', fragmentShader: `uniform sampler2D tPista; varying vec3 vP, vC; varying vec2 vUv; void main(){ vec3 c = pow(texture2D(tPista, vUv).rgb, vec3(2.2)) * vC * 0.8 * (0.85 + 0.3 * texture2D(tRuido, vP.xz * 0.9).r); c = ilumina(c, vP, vec3(0.0, 1.0, 0.0), 0.0); gl_FragColor = vec4(acaba(c, vP), 1.0);
  #include <colorspace_fragment>
}` })); o.name = 'pistas'; o.renderOrder = 4; return o;
}
function verjas(B, R) {
  const pos = [], uv = [], ind = []; for (const L of B.verjas) { let s = 0; for (let i = 0; i + 3 < L.length; i += 2) { const a = [L[i] / 100, L[i + 1] / 100], b = [L[i + 2] / 100, L[i + 3] / 100], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.ceil(l / 5)); for (let k = 0; k < n; k++) { const P = (t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], p = P(k / n), q = P((k + 1) / n), o = pos.length / 3, y = R.en(...p), z = R.en(...q); pos.push(p[0], y - 0.1, p[1], q[0], z - 0.1, q[1], q[0], z + 1.9, q[1], p[0], y + 1.9, p[1]); uv.push(s + l * k / n, 0, s + l * (k + 1) / n, 0, s + l * (k + 1) / n, 2, s + l * k / n, 2); ind.push(o, o + 1, o + 2, o, o + 2, o + 3); } s += l; } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ind);
  const o = new THREE.Mesh(g, material({ transparent: true, depthWrite: false, side: THREE.DoubleSide, vertexShader: 'varying vec3 vP; varying vec2 vUv; void main(){ vP = position; vUv = uv; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }', fragmentShader: `varying vec3 vP; varying vec2 vUv; float barra(float x, float paso, float w){ float p = fwidth(x) / paso, d = abs(fract(x / paso) - 0.5) * paso; return mix(1.0 - smoothstep(w - p * paso * 0.5, w + p * paso * 0.5, d), w * 2.0 / paso, clamp(p * 1.6 - 0.5, 0.0, 1.0)); }
void main(){ float a = max(barra(vUv.x, 0.13, 0.012), max(barra(vUv.x, 2.5, 0.035), max(barra(vUv.y - 0.35, 1.5, 0.022), 0.0))); if (a < 0.02) discard; vec3 c = ilumina(vec3(0.03, 0.1, 0.06), vP, vec3(0.0, 1.0, 0.0), vUv.y); gl_FragColor = vec4(acaba(c, vP), a);
  #include <colorspace_fragment>
}` })); o.name = 'verjas'; o.renderOrder = 20; return o;
}
function placas(B, R) { // los nombres de las calles son los reales
  const c = document.createElement('canvas'); c.width = 1024; c.height = 2048; const g = c.getContext('2d'), fila = 2048 / Math.max(23, Math.ceil(B.nombres.length / 2)); g.textAlign = 'center'; g.textBaseline = 'middle';
  B.nombres.forEach((n, i) => { const x = (i % 2) * 512, y = Math.floor(i / 2) * fila; g.fillStyle = '#17386e'; g.fillRect(x, y, 512, fila); g.strokeStyle = '#f2f0e8'; g.lineWidth = 3; g.strokeRect(x + 7, y + 7, 498, fila - 14); g.fillStyle = '#f6f4ec'; g.font = '600 38px "Segoe UI", Roboto, Arial, sans-serif'; g.fillText(n.replace(/^Calle (de la |del |de )?/, 'C/ '), x + 256, y + fila / 2 + 2, 470); });
  const t = new THREE.CanvasTexture(c); t.anisotropy = 8; t.flipY = false; const m = new Malla(), pos = [], uv = [], nor = [], ind = [], K = fila / 2048;
  for (const [x, z, y, an, i] of B.placas) { const X = x / 100, Z = z / 100, Y = y / 100, a = an / 100, C = Math.cos(a), S = Math.sin(a); m.tubo([X, Y - 0.1, Z], [X, Y + 2.75, Z], 0.03, 0.03, 6, [0.4, 0.41, 0.42]); const u = (i % 2) / 2, v = Math.floor(i / 2) * K; for (const s of [1, -1]) { const o = pos.length / 3; for (const [p, q] of [[-1, 0], [1, 0], [1, 1], [-1, 1]]) { pos.push(X + C * p * s * 0.62 - S * s * 0.035, Y + 2.42 + q * 0.22, Z + S * p * s * 0.62 + C * s * 0.035); nor.push(-S * s, 0, C * s); uv.push(u + (p + 1) / 4, v + (1 - q) * K); } ind.push(o, o + 1, o + 2, o, o + 2, o + 3); } }
  const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); q.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); q.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); q.setIndex(ind); const G2 = new THREE.Group(); G2.name = 'placas';
  const o = new THREE.Mesh(q, material({ uniforms: { tPlaca: { value: t } }, vertexShader: 'varying vec3 vP, vN; varying vec2 vUv; void main(){ vP = position; vN = normal; vUv = uv; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }', fragmentShader: `uniform sampler2D tPlaca; varying vec3 vP, vN; varying vec2 vUv; void main(){ vec3 c = ilumina(pow(texture2D(tPlaca, vUv).rgb, vec3(2.2)), vP, normalize(vN), 2.5); gl_FragColor = vec4(acaba(c, vP), 1.0);
  #include <colorspace_fragment>
}` })); G2.add(o, fija(m, R, 'postes')); return G2;
}
