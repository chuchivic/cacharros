// Lo verde: árboles, setos y la hierba de cerca. Las hojas se pintan al arrancar; la copa de lejos es un retrato del árbol de cerca.
import * as THREE from 'three';
import { material } from './horas.js';
import { COLOCA } from './sombra.js';
import { Malla } from './malla.js';

let sem = 11; const azar = () => (sem = (sem * 16807) % 2147483647) / 2147483647, entre = (a, b) => a + azar() * (b - a);
export const HOJAS = { alphaToCoverage: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.ZeroFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor }; // la cobertura no debe agujerear el lienzo
const T = -1, C = 512; // «del color de la instancia»; lado de cada celda
const RAMA = 0, AGUJAS = 1, HIERBA = 2, FLOR = 3;
const CAJA = [[3.3, 7.2], [2.5, 6.7], [1.15, 3.75], [3.3, 7.2]]; // media anchura y altura del retrato de cada tipo

function hoja(g, x, y, l, w, a, v) { // rojo: silueta; verde: claro y oscuro
  g.save(); g.translate(x, y); g.rotate(a); const mitad = (s, k) => { g.fillStyle = `rgb(255,${Math.max(0, Math.min(255, v * k)) | 0},0)`; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(l * 0.35, s * w, l, 0); g.quadraticCurveTo(l * 0.5, -s * w * 0.12, 0, 0); g.fill(); }; mitad(1, 1.08); mitad(-1, 0.86); g.restore();
}
function atlas() {
  const c = document.createElement('canvas'); c.width = C * 4; c.height = C; const g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, C * 4, C);
  const celda = (i, fn) => { g.save(); g.beginPath(); g.rect(i * C + 4, 4, C - 8, C - 8); g.clip(); g.translate(i * C, 0); fn(); g.restore(); }, tallo = (P, w, v = 70) => { g.strokeStyle = `rgb(255,${v},0)`; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); P.forEach(([x, y], k) => (k ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); };
  const ramas = (n, l, w, flor) => { for (let r = 0; r < n; r++) { let a = r / n * 6.283 + entre(-0.3, 0.3), x = C / 2 + entre(-60, 60), y = C / 2 + entre(-60, 60); const P = [[x, y]], largo = entre(120, 205), pasos = 9; for (let k = 0; k < pasos; k++) { a += entre(-0.28, 0.28); x += Math.cos(a) * largo / pasos; y += Math.sin(a) * largo / pasos; P.push([x, y]); } tallo(P, 3); P.forEach(([u, v], k) => { for (const s of [-1, 1]) if (flor) { if (azar() < 0.85) for (let q = 0; q < 5; q++) { const o = entre(3, 13), e = azar() * 6.28; g.fillStyle = `rgb(255,${entre(130, 250) | 0},0)`; g.beginPath(); g.arc(u + Math.cos(e) * o, v + Math.sin(e) * o, entre(3, 6), 0, 7); g.fill(); } } else hoja(g, u, v, l * entre(0.7, 1.25), w * entre(0.8, 1.2), a + s * entre(0.5, 1.2), 55 + 150 * azar() + k * 5); }); } };
  celda(RAMA, () => { ramas(15, 30, 13); ramas(9, 27, 12); }); celda(FLOR, () => ramas(34, 0, 0, true));
  celda(AGUJAS, () => { tallo([[C / 2, 0], [C / 2, C - 40]], 7, 50); for (let y = 8; y < C - 30; y += 25) for (const s of [-1, 1]) { const l = (C * 0.46) * Math.pow(1 - y / C, 0.6) * entre(0.75, 1.05), n = Math.max(3, l / 9 | 0); for (let k = 0; k < n; k++) { const u = k / n, x = C / 2 + s * l * u, v = y + l * 0.42 * u, b = 95 + 110 * u + entre(-25, 25); for (const q of [-1, 1]) { g.strokeStyle = `rgb(255,${b | 0},0)`; g.lineWidth = 3.6; g.beginPath(); g.moveTo(x, v); g.lineTo(x + s * entre(6, 13), v + q * entre(6, 13) + 5); g.stroke(); } } } });
  celda(HIERBA, () => { for (let k = 0; k < 95; k++) { const x = entre(60, C - 60), h = entre(0.35, 0.95) * C * (1 - Math.abs(x / C - 0.5) * 0.9), d = entre(-70, 70), w = entre(4, 8), G = g.createLinearGradient(0, C, 0, C - h); G.addColorStop(0, 'rgb(255,60,0)'); G.addColorStop(1, `rgb(255,${entre(150, 250) | 0},0)`); g.fillStyle = G; g.beginPath(); g.moveTo(x - w, C); g.quadraticCurveTo(x - w * 0.6, C - h * 0.6, x + d, C - h); g.quadraticCurveTo(x + w * 0.8, C - h * 0.55, x + w, C); g.fill(); } });
  const t = new THREE.CanvasTexture(c); t.flipY = false; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = 2; return t;
}
function follaje() { // hojas menudas que se repiten sin costura, para setos y para lo macizo de las copas
  const n = 512, c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d'); g.fillStyle = '#200'; g.fillRect(0, 0, n, n); for (let k = 0; k < 2600; k++) { const x = azar() * n, y = azar() * n, a = azar() * 6.28, l = entre(16, 30), v = 40 + 210 * Math.pow(k / 2600, 1.3) * entre(0.7, 1); for (const u of [-n, 0, n]) for (const w of [-n, 0, n]) if (x + u > -40 && x + u < n + 40 && y + w > -40 && y + w < n + 40) hoja(g, x + u, y + w, l, l * 0.42, a, v); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = 2; return t;
}

class Mata extends Malla { // malla con hojas. uv.x < 0: macizo; uv.y dice de qué: 0 corteza, 1 follaje, 2 follaje que no echa sombra
  constructor() { super(); this.uv = []; }
  de(k) { while (this.uv.length < this.p.length / 3 * 2) this.uv.push(-1, k); return this; }
  carta(o, U, V, n, cel, v, derecha = false) { const P = (a, b) => [0, 1, 2].map((k) => o[k] + U[k] * a + V[k] * b), c = [T * v, 0, 0], q = [P(-1, -1), P(1, -1), P(1, 1), P(-1, 1)], t = [[0, 0], [1, 0], [1, 1], [0, 1]].map(([a, b]) => [(cel + 0.01 + a * 0.98) / 4, 0.01 + (derecha ? 1 - b : b) * 0.98]); this.tri(q[0], q[1], q[2], c, n, n, n); this.tri(q[0], q[2], q[3], c, n, n, n); this.uv.push(...t[0], ...t[1], ...t[2], ...t[0], ...t[2], ...t[3]); }
  acaba() { const g = this.geometria(THREE.InstancedBufferGeometry); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2)); return g; }
}
const V3 = (...a) => new THREE.Vector3(...a);
function arbol(tipo) { // 0 de hoja ancha (radio 2,4), 1 conífera (radio 2), 2 ciprés recortado, 3 en flor
  const m = new Mata(), tr = [0.15, 0.122, 0.095];
  if (tipo === 0 || tipo === 3) {
    const L = [[0, 5.35, 0, 1.2]], n = 6; for (let i = 0; i < n; i++) { const a = (i + entre(-0.25, 0.25)) / n * 6.283, d = entre(1.05, 1.4); L.push([Math.cos(a) * d, entre(3.65, 4.75), Math.sin(a) * d, entre(0.95, 1.2)]); }
    m.tubo([0, -0.2, 0], [0.02, 0.3, 0], 0.23, 0.165, 8, tr); m.tubo([0.02, 0.3, 0], [0.05, 2.3, 0.02], 0.165, 0.12, 8, tr); for (const [x, y, z] of L) { const e = [x * 0.45 + 0.05, 2.3 + (y - 2.3) * 0.5, z * 0.45]; m.tubo([0.05, entre(1.9, 2.3), 0.02], e, 0.085, 0.055, 5, tr); m.tubo(e, [x, y, z], 0.055, 0.02, 4, tr); } m.de(0);
    if (tipo === 0) { for (const [x, y, z, r] of L) m.bola(x, y, z, r * 0.7, [T * 0.3, 0, 0], 1); m.de(2); }
    const c = V3(0, 4.3, 0); for (const [x, y, z, r] of L) for (let i = 0; i < 11; i++) { const h = 1 - (i + 0.5) / 11 * 1.75, a = i * 2.39996 + x * 7, q = Math.sqrt(Math.max(0, 1 - h * h)), d = V3(Math.cos(a) * q, h, Math.sin(a) * q), o = V3(x, y, z).addScaledVector(d, r * entre(0.72, 1.02)), f = o.clone().sub(c), lej = Math.min(1, f.length() / 2.3); if (lej < 0.42) continue; const N = d.clone().multiplyScalar(0.6).add(f.normalize()).normalize(), u = V3(azar() - 0.5, azar() - 0.5, azar() - 0.5).cross(N).normalize(), w = N.clone().cross(u), k = entre(-0.85, 0.85), e = w.multiplyScalar(Math.cos(k)).addScaledVector(N, Math.sin(k)), s = entre(0.66, 0.88);
      m.carta(o.toArray(), u.multiplyScalar(s).toArray(), e.multiplyScalar(s).toArray(), N.toArray(), tipo === 3 ? FLOR : RAMA, (0.42 + 0.34 * lej + 0.26 * d.y) * entre(0.88, 1.14)); }
  } else if (tipo === 1) {
    m.tubo([0, -0.2, 0], [0, 5.6, 0], 0.17, 0.03, 7, tr).de(0); m.tubo([0, 1.1, 0], [0, 6.1, 0], 0.85, 0.02, 9, [T * 0.26, 0, 0]).de(2);
    const P = 11; for (let f = 0; f < P; f++) { const h = f / P, y = 0.95 + 5.2 * h, r = 2.05 * Math.pow(1 - h, 0.85) + 0.16, n = Math.max(3, Math.round(8 * (1 - h * 0.65))); for (let i = 0; i < n; i++) { const a = (i + f * 0.5 + entre(-0.2, 0.2)) / n * 6.283, d = V3(Math.cos(a), 0, Math.sin(a)), t = V3(-d.z, 0, d.x), cae = entre(0.2, 0.42), l = r * entre(0.85, 1.08) / 2, V = V3(d.x, -cae, d.z).multiplyScalar(l), o = V3(0, y + 0.1, 0).add(V), N = V3(d.x * 0.7, 0.75, d.z * 0.7).normalize(); t.multiplyScalar(Math.max(0.3, l * 0.85)); t.y += entre(-0.12, 0.12); m.carta(o.toArray(), t.toArray(), V.toArray(), N.toArray(), AGUJAS, entre(0.72, 1.12)); } }
    m.carta([0, 6.2, 0], [0.16, 0, 0], [0, 0.4, 0], [0, 1, 0], AGUJAS, 1);
  } else { torno(m, [[0, 0.5], [0.22, 0.84], [1.1, 0.93], [2.3, 0.92], [2.95, 0.8], [3.38, 0.5], [3.55, 0.02]], 12); m.de(1); for (let i = 0; i < 26; i++) { const a = i * 2.4, y = 0.3 + 3.1 * ((i * 0.618) % 1), r = y > 2.9 ? 0.66 : 0.92, d = V3(Math.cos(a), 0.15, Math.sin(a)).normalize(); borde(m, d.clone().multiplyScalar(r).setY(y), d, 0.17); } }
  return m.acaba();
}
function torno(m, P, n) { const V = (i, k) => { const a = i / n * 6.283, [y, r] = P[k], q = r * (1 + 0.05 * Math.sin(i % n * 2.7 + k * 1.9)), [y0, r0] = P[Math.max(0, k - 1)], [y1, r1] = P[Math.min(P.length - 1, k + 1)], N = V3(Math.cos(a) * (y1 - y0), r0 - r1, Math.sin(a) * (y1 - y0)).normalize(); return [[Math.cos(a) * q, y, Math.sin(a) * q], N.toArray(), [T * (0.6 + 0.4 * Math.min(1, y / 1.4)), 0, 0]]; }; for (let k = 0; k < P.length - 1; k++) for (let i = 0; i < n; i++) { const a = V(i, k), b = V(i, k + 1), c = V(i + 1, k + 1), d = V(i + 1, k); m.tri(a[0], b[0], c[0], a[2], a[1], b[1], c[1]); m.tri(a[0], c[0], d[0], a[2], a[1], c[1], d[1]); } }
const borde = (m, o, d, s) => { const u = V3(azar() - 0.5, azar() - 0.5, azar() - 0.5).cross(d).normalize(), v = d.clone().cross(u).multiplyScalar(0.5).addScaledVector(d, 0.85).normalize(); m.carta(o.toArray(), u.multiplyScalar(s).toArray(), v.multiplyScalar(s).toArray(), d.toArray(), RAMA, entre(0.8, 1.15)); }; // hojas que se salen del recorte
function seto() {
  const m = new Mata(), n = 9, L = 4.3, S = [[0.34, 0], [0.4, 0.3], [0.39, 0.66], [0.3, 0.83], [0, 0.88], [-0.3, 0.83], [-0.39, 0.66], [-0.4, 0.3], [-0.34, 0]], N = [[1, 0], [1, 0], [0.9, 0.4], [0.5, 0.86], [0, 1], [-0.5, 0.86], [-0.9, 0.4], [-1, 0], [-1, 0]], J = Array.from({ length: (n + 1) * S.length }, () => entre(-0.045, 0.045)), tono = (y) => [T * (0.55 + 0.5 * Math.min(1, y / 0.7)), 0, 0];
  const P = (i, k) => { const j = J[i * S.length + k], f = i === 0 || i === n ? 0.88 : 1; return [i / n * L - L / 2, Math.max(0, S[k][1] * (f + 0.06 * (f === 1)) + (k > 1 && k < 7 ? j : 0)), S[k][0] * f + (S[k][1] ? j * Math.sign(S[k][0]) : 0)]; }, Q = (k) => [0, N[k][1], N[k][0]];
  for (let i = 0; i < n; i++) for (let k = 0; k < S.length - 1; k++) { const a = P(i, k), b = P(i + 1, k), c = P(i + 1, k + 1), d = P(i, k + 1); m.tri(a, b, c, tono(a[1]), Q(k), Q(k), Q(k + 1)); m.tri(a, c, d, tono(c[1]), Q(k), Q(k + 1), Q(k + 1)); } for (const i of [0, n]) { const x = i ? 1 : -1, f = [x, 0, 0]; for (let k = 1; k < S.length - 1; k++) m.tri(P(i, 0), P(i, k), P(i, k + 1), tono(0.4), f, f, f); } m.de(1);
  for (let i = 0; i < 22; i++) { const x = ((i * 0.618) % 1 - 0.5) * L * 0.97, s = i % 2 ? 1 : -1, a = entre(0.35, 1.5), d = V3(0, Math.sin(a), Math.cos(a) * s); borde(m, V3(x, 0.45 + 0.42 * Math.sin(a), 0.36 * Math.cos(a) * s), d, 0.16); } return m.acaba();
}
function brizna() { const m = new Mata(); for (const a of [0.2, 1.3, 2.4]) { const c = Math.cos(a), s = Math.sin(a); m.carta([0, 0.5, 0], [c * 0.75, 0, s * 0.75], [s * 0.18, 0.55, -c * 0.18], [0, 1, 0], HIERBA, 1, true); } return m.acaba(); }

const HOJA = /* glsl */`uniform sampler2D tAtlas, tHojas; varying vec3 vP, vN, vC; varying float vAlto; varying vec2 vUv;
vec3 pinta(out float a, out vec3 N, out float verde) { vec3 c = vC; a = 1.0; N = normalize(vN); verde = 1.0;
  if (vUv.x >= 0.0) { vec4 t = texture2D(tAtlas, vUv); a = (t.r - 0.42) / max(fwidth(t.r), 0.001) + 0.5; if (a < 0.15) discard; c *= 0.3 + 1.25 * t.g / max(t.r, 0.4); }
  else { vec3 n = abs(N); vec2 q = n.y > 0.65 ? vP.xz : n.x > n.z ? vP.zy : vP.xy; if (vUv.y > 0.5) { float h = texture2D(tHojas, q * 0.95).g, k = texture2D(tHojas, q * 0.95 + 0.012).g; c *= 0.22 + 1.75 * h; N = normalize(N + (k - h) * vec3(1.6, 0.9, -1.3)); } else { verde = 0.0; c *= 0.5 + texture2D(tRuido, vec2(q.x * 2.1, q.y * 0.35)).a * 0.6 + texture2D(tRuido, q * 0.7).g * 0.4; } } return c; }`;

export function verdor(renderer) {
  const u = { tAtlas: { value: atlas() }, tHojas: { value: follaje() } }, geos = [0, 1, 2, 3].map(arbol);
  const mat = material({ uniforms: u, side: THREE.DoubleSide, ...HOJAS,
    vertexShader: COLOCA + /* glsl */`attribute vec3 color; uniform float uT; varying vec3 vP, vN, vC; varying float vAlto; varying vec2 vUv; void main() { vec3 p = position * iCol.a; p.y *= estira(iPos.xz); vN = gira(normal); vP = gira(p) + iPos.xyz; vUv = uv; if (uv.x >= 0.0) vP.xz += min(p.y, 1.0) * 0.045 * vec2(sin(uT * 1.3 + vP.x * 0.8 + vP.y), cos(uT * 1.1 + vP.z * 0.9)); vAlto = p.y; vC = color.x < 0.0 ? iCol.rgb * -color.x : color; gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.0); }`,
    fragmentShader: HOJA + /* glsl */`void main() { float a, verde; vec3 N, c = pinta(a, N, verde), V = normalize(vP - cameraPosition); vec4 L = luzEn(vP, N); float da = verde > 0.5 ? soleado(vP + uSol * 0.22, uSol, vAlto + 1.0, L) : dot(N, uSol) > 0.0 ? soleado(vP, N, vAlto, L) : 0.0; vec3 l = iluminaCon(c, vP, N, vAlto + 1.0, L, da);
  if (vUv.x > 0.5 && vUv.x < 0.75) verde = 0.35; l += verde * step(uCanal, 1.5) * c * vec3(1.15, 1.2, 0.5) * uSolCol * da * (0.16 + 0.5 * pow(max(dot(V, uSol), 0.0), 3.0) + 0.1 * (0.5 - 0.5 * dot(N, uSol))); gl_FragColor = vec4(acaba(l, vP), clamp(a, 0.0, 1.0));
  #include <colorspace_fragment>
}` });
  // retrato de los cuatro árboles, de frente: rojo, silueta; verde, claridad; azul, madera
  const rt = new THREE.WebGLRenderTarget(2048, 512, { samples: 4, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter }), esc = new THREE.Scene();
  geos.forEach((g, k) => { const s = new THREE.BufferGeometry(); for (const n of ['position', 'normal', 'color', 'uv']) s.setAttribute(n, g.attributes[n]); const o = new THREE.Mesh(s, material({ uniforms: { ...u, uK: { value: new THREE.Vector3(k, ...CAJA[k]) } }, side: THREE.DoubleSide,
    vertexShader: 'attribute vec3 color; uniform vec3 uK; varying vec3 vP, vN, vC; varying float vAlto; varying vec2 vUv; void main() { vP = position; vN = normal; vUv = uv; vAlto = position.y; vC = color.x < 0.0 ? vec3(-color.x) : vec3(1.0); gl_Position = vec4((clamp(position.x / uK.y, -1.0, 1.0) * 0.98 + 2.0 * uK.x + 1.0) / 4.0 - 1.0, position.y / uK.z * 2.0 - 1.0, -position.z * 0.1, 1.0); }',
    fragmentShader: HOJA + 'void main() { float a, verde; vec3 N, c = pinta(a, N, verde); if (a < 0.5) discard; gl_FragColor = vec4(1.0, clamp(c.x * 0.6 * (0.85 + 0.15 * N.y), 0.0, 1.0), 1.0 - verde, 1.0); }' })); o.frustumCulled = false; esc.add(o); });
  return { mat, geos, seto: seto(), brizna: brizna(), atlas: u.tAtlas.value, retrato: rt.texture, retrata() { const c = new THREE.Color(), al = renderer.getClearAlpha(); renderer.getClearColor(c); renderer.setClearColor(0, 1); renderer.setRenderTarget(rt); renderer.clear(); renderer.render(esc, new THREE.Camera()); renderer.setRenderTarget(null); renderer.setClearColor(c, al); } };
}

/** Todos los árboles del barrio en una llamada, con el retrato puesto de cara. uCentro: dentro de ese radio se dibujan los de verdad. */
export function lejanos(arb, retrato, uCentro) {
  const q = new THREE.InstancedBufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0], 3)); q.setIndex([0, 1, 2, 0, 2, 3]); const P = new Float32Array(arb.length * 4), K = new Float32Array(arb.length * 4); arb.forEach((a, i) => { P.set([a[0], a[1], a[2], a[8]], i * 4); K.set([a[4], a[5], a[6], a[7]], i * 4); }); q.setAttribute('iPos', new THREE.InstancedBufferAttribute(P, 4)); q.setAttribute('iCol', new THREE.InstancedBufferAttribute(K, 4)); q.instanceCount = arb.length;
  const caja = CAJA.map(([a, b]) => `vec2(${a.toFixed(2)}, ${b.toFixed(2)})`), o = new THREE.Mesh(q, material({ uniforms: { tRetrato: { value: retrato }, uCentro }, ...HOJAS, side: THREE.DoubleSide,
    vertexShader: COLOCA + /* glsl */`uniform vec3 uCentro; varying vec3 vP, vC, vU, vR, vF; varying float vAlto; varying vec3 vQ; void main() { float k = iPos.w; vec2 m = k < 0.5 ? ${caja[0]} : k < 1.5 ? ${caja[1]} : k < 2.5 ? ${caja[2]} : ${caja[3]}; m *= iCol.a; m.y *= estira(iPos.xz); vec3 c = iPos.xyz; float cerca = step(distance(c.xz, uCentro.xy), uCentro.z);
  vec3 f = normalize(cameraPosition - (c + vec3(0.0, m.y * 0.5, 0.0))), r = normalize(vec3(f.z, 0.0, -f.x)), u = cross(f, r); vP = c + vec3(0.0, m.y * 0.5, 0.0) + r * position.x * m.x + u * (position.y - 0.5) * m.y; vAlto = position.y * m.y; vC = iCol.rgb; vU = u; vR = r; vF = f; vQ = vec3(position.x * (fract(c.x * 0.37) < 0.5 ? -1.0 : 1.0), position.y, k); gl_Position = cerca > 0.5 ? vec4(2.0, 2.0, 2.0, 1.0) : projectionMatrix * viewMatrix * vec4(vP, 1.0); }`,
    fragmentShader: /* glsl */`uniform sampler2D tRetrato; varying vec3 vP, vC, vU, vR, vF; varying float vAlto; varying vec3 vQ; void main() { vec4 t = texture2D(tRetrato, vec2((vQ.x * 0.49 + 0.5 + floor(vQ.z + 0.5)) / 4.0, vQ.y)); float a = (t.r - 0.4) / max(fwidth(t.r), 0.001) + 0.5; if (a < 0.15) discard; t.gb /= max(t.r, 0.3); float tr = smoothstep(0.35, 0.65, t.b); vec3 c = mix(vC, vec3(0.15, 0.122, 0.095), tr) * t.g / 0.6; vec2 e = vec2(vQ.x, vQ.y * 2.0 - 1.15); vec3 N = normalize(vR * e.x + vU * e.y + vF * 0.6 + vec3(0.0, 0.25, 0.0)), V = normalize(vP - cameraPosition);
  vec4 L = luzEn(vP, vec3(0.0)); float da = soleado(vP + uSol * 1.5, uSol, vAlto + 1.0, L); vec3 l = iluminaCon(c, vP, N, vAlto + 1.0, L, da); l += c * vec3(1.15, 1.2, 0.5) * uSolCol * da * step(uCanal, 1.5) * (1.0 - tr) * (0.16 + 0.5 * pow(max(dot(V, uSol), 0.0), 3.0)); gl_FragColor = vec4(acaba(l, vP), clamp(a, 0.0, 1.0));
  #include <colorspace_fragment>
}` })); o.frustumCulled = false; o.name = 'árboles lejos'; o.renderOrder = 4; return o;
}

/** Hierba de verdad, sólo a unos pasos. que(x, z) dice el color si ahí hay césped. */
export class Cesped {
  constructor(geo, mat, R, que) { this.R = R; this.que = que; this.max = 3200; this.g = geo; this.a = new THREE.InstancedBufferAttribute(new Float32Array(this.max * 4), 4); this.b = new THREE.InstancedBufferAttribute(new Float32Array(this.max * 4), 4); geo.setAttribute('iPos', this.a); geo.setAttribute('iCol', this.b); geo.instanceCount = 0; this.m = new THREE.Mesh(geo, mat); this.m.frustumCulled = false; this.m.name = 'hierba'; this.m.renderOrder = 3; }
  cerca(x, z, gigante) {
    const P = 0.3, r = 10.5, a = this.a.array, b = this.b.array; let n = 0; const h = (i, j, k) => { let v = Math.imul(i, 374761393) ^ Math.imul(j, 668265263) ^ Math.imul(k, 1274126177); v = Math.imul(v ^ (v >>> 13), 1103515245); return ((v ^ (v >>> 16)) >>> 0) / 4294967296; };
    if (!gigante) for (let i = Math.floor((x - r) / P); i <= (x + r) / P && n < this.max; i++) for (let j = Math.floor((z - r) / P); j <= (z + r) / P && n < this.max; j++) { const u = (i + h(i, j, 1)) * P, v = (j + h(i, j, 2)) * P, d = Math.hypot(u - x, v - z) / r; if (d > 1 || h(i, j, 3) < d * d * 0.8) continue; const c = this.que(u, v); if (!c) continue; const e = (0.085 + 0.1 * h(i, j, 4)) * (1 - 0.45 * d), k = 0.6 + 0.4 * h(i, j, 5); a.set([u, this.R.en(u, v) - 0.012, v, h(i, j, 6) * 6.28], n * 4); b.set([c[0] * k, c[1] * k, c[2] * k, e], n * 4); n++; }
    this.g.instanceCount = n; this.m.visible = n > 0; this.a.needsUpdate = this.b.needsUpdate = true;
  }
}
