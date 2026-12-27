// Lo que llena las calles: árboles, coches, farolas, bancos, setos, marquesinas, señales, pistas, piscinas y verjas.
// Lo repetido se dibuja con instancias y sólo cerca de quien mira; la lista se rehace cada pocos metros.
import * as THREE from 'three';
import { material } from './horas.js';
import { Malla } from './malla.js';
import { verdor, lejanos, Cesped } from './arboles.js';
import { coche, lejano, chapa } from './coches.js';

const VERT = /* glsl */`attribute vec4 iPos, iCol; attribute vec3 color; varying vec3 vP, vN, vC; varying float vAlto;
void main() { float c = cos(iPos.w), s = sin(iPos.w); vec3 p = position * iCol.a; p = vec3(p.x * c - p.z * s, p.y, p.x * s + p.z * c); vN = vec3(normal.x * c - normal.z * s, normal.y, normal.x * s + normal.z * c); vP = p + iPos.xyz; vAlto = p.y; vC = color.x < 0.0 ? iCol.rgb * -color.x : color; gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.0); }`;
const FRAG = /* glsl */`varying vec3 vP, vN, vC; varying float vAlto; void main() { bool luz = vC.x > 1.0; vec3 N = normalize(vN), c = ilumina(luz ? vec3(0.72, 0.7, 0.64) : vC * (0.82 + 0.24 * texture2D(tRuido, vec2(vP.x + vP.z, vP.y) * 0.6).g + 0.12 * texture2D(tRuido, vP.xz * 1.7).a), vP, N, vAlto); if (luz) c += vec3(3.4, 2.3, 1.2) * uFarola; else if (vC.b > vC.r * 1.35 && vC.r < 0.05) { vec3 V = normalize(vP - cameraPosition), r = reflect(V, N); c = mix(c, entorno(vec3(r.x, abs(r.y), r.z)), 0.1 + 0.5 * pow(1.0 - abs(dot(V, N)), 3.0)); } gl_FragColor = vec4(acaba(c, vP), 1.0);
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
function farola(tipo) {
  const m = new Malla(), g = [0.13, 0.15, 0.15], luz = [2, 1, 1]; if (tipo) { m.tubo([0, 0, 0], [0, 3.1, 0], 0.13, 0.1, 8, [0.4, 0.38, 0.35]); m.caja(0, 0, 0, 0.42, 0.18, 0.42, [0.36, 0.34, 0.31]); m.tubo([0, 3.1, 0], [0, 3.22, 0], 0.2, 0.2, 8, g, true); m.tubo([0, 3.22, 0], [0, 3.46, 0], 0.17, 0.25, 8, luz); m.tubo([0, 3.46, 0], [0, 3.62, 0], 0.25, 0.2, 8, luz); m.tubo([0, 3.62, 0], [0, 3.78, 0], 0.25, 0.04, 8, g); return m; }
  m.tubo([0, 0, 0], [0, 1.1, 0], 0.11, 0.09, 8, g); m.tubo([0, 1.1, 0], [0, 7.4, 0], 0.075, 0.05, 6, g); m.tubo([0, 7.35, 0], [1.5, 7.75, 0], 0.04, 0.035, 5, g); m.caja(1.75, 7.68, 0, 0.75, 0.13, 0.28, g, { abajo: true }); m.caja(1.78, 7.64, 0, 0.55, 0.05, 0.22, luz, { abajo: true }); return m;
}
function banco(macizo) { const m = new Malla(), t = [0.62, 0.59, 0.52], h = [0.1, 0.11, 0.11]; if (macizo) m.caja(0, 0.43, 0, 1.8, 0.035, 0.45, t); else for (const z of [-0.16, 0, 0.16]) m.caja(0, 0.43, z, 1.8, 0.035, 0.13, t, { abajo: true }); for (const y of [0.58, 0.74]) m.caja(0, y, -0.29 - (y - 0.58) * 0.3, 1.8, 0.12, 0.035, t, { abajo: true }); for (const x of [-0.7, 0.7]) { m.caja(x, 0, 0.14, 0.05, 0.43, 0.05, h); m.caja(x, 0, -0.24, 0.05, 0.86, 0.05, h, { dz: -0.1 }); m.caja(x, 0.38, -0.02, 0.05, 0.05, 0.42, h); } return m; }
function parada() { const m = new Malla(), g = [0.16, 0.18, 0.2], v = [0.02, 0.03, 0.045]; m.caja(0, 2.35, 0, 3.6, 0.1, 1.5, g, { abajo: true }); for (const x of [-1.7, 1.7]) { m.caja(x, 0, -0.62, 0.08, 2.35, 0.08, g); m.caja(x, 0, 0.6, 0.08, 2.35, 0.08, g); } m.caja(-0.4, 0.25, -0.66, 2.5, 1.95, 0.03, v); m.caja(1.7, 0.3, 0, 0.12, 1.85, 1.1, [0.5, 0.12, 0.1]); m.caja(-0.4, 0.44, -0.4, 2.1, 0.05, 0.34, [0.45, 0.46, 0.46], { abajo: true }); for (const x of [-1.2, 0.4]) m.caja(x, 0, -0.4, 0.05, 0.44, 0.3, g); return m; }

/** ver: sombra (js/sombra.js), renderer y cesped(x, z), el color de la hierba si ahí la hay. */
export function cosas(B, R, { sombra, renderer, cesped }) {
  const grupo = new THREE.Group(), C = [], cm = (L, col, esc = () => 1) => L.map((d, i) => [d[0] / 100, d[2] / 100, d[1] / 100, (d[3] ?? 0) / 100, ...col(d, i), esc(d, i)]); grupo.name = 'cosas';
  const mat = material({ vertexShader: VERT, fragmentShader: FRAG }), mete = (...a) => { const c = new Cerca(...a); C.push(c); grupo.add(c.m); return c; }, V = verdor(renderer);
  const PINTURA = [[0.66, 0.66, 0.65], [0.66, 0.66, 0.65], [0.66, 0.66, 0.65], [0.02, 0.021, 0.024], [0.02, 0.021, 0.024], [0.11, 0.115, 0.12], [0.11, 0.115, 0.12], [0.34, 0.35, 0.36], [0.34, 0.35, 0.36], [0.26, 0.018, 0.016], [0.025, 0.05, 0.13], [0.05, 0.075, 0.1], [0.24, 0.21, 0.16]], coches = cm(B.coches, () => PINTURA[Math.floor(azar() * PINTURA.length)], () => 0.95 + azar() * 0.1);
  const laca = chapa(); ['utilitario', 'berlina'].forEach((t, k) => { const D = coches.filter((_, i) => (i * 7 % 5 < 3 ? 0 : 1) === k); mete('coches ' + t, coche(t, true), laca, D, { r1: 24, max: 60 }); mete('coches medios ' + t, coche(t, false), laca, D, { r0: 24, r1: 80, max: 170 }); sombra.repite(coche(t, false).geometria(), D, 160, 1.45); });
  mete('coches lejos', lejano(), laca, coches, { r0: 80, r1: 230, max: 1800, gigante: [0, 420] });
  const blanco = () => [1, 1, 1], f = (k) => cm(B.farolas.filter((d) => d[4] === k * 100), blanco); mete('farolas', farola(0), mat, f(0), { r1: 115, max: 160 }); mete('farolas de parque', farola(1), mat, f(1), { r1: 80, max: 110 });
  mete('bancos', banco(), mat, cm(B.bancos, blanco), { r1: 60, max: 90 }); const setos = cm(B.setos, () => { const v = 0.85 + azar() * 0.3; return [0.058 * v, 0.088 * v, 0.026 * v]; }); mete('setos', V.seto, V.mat, setos, { r1: 90, max: 220, gigante: [0, 0] }); mete('marquesinas', parada(), mat, cm(B.paradas, blanco), { r1: 220, max: 30 });

  // árboles
  const VERDE = [() => { const v = 0.85 + azar() * 0.4, a = azar(); return [(0.066 + a * 0.045) * v, (0.108 + a * 0.012) * v, 0.026 * v]; }, () => { const v = 0.85 + azar() * 0.35; return [0.04 * v, 0.066 * v, 0.036 * v]; }, () => [0.042, 0.07, 0.024], () => { const v = 0.85 + azar() * 0.2; return [0.66 * v, 0.47 * v, 0.5 * v]; }], RAD = [2.4, 2, 0.9, 2.4], arb = B.arboles.map((d) => { const k = d[4] / 100; return [d[0] / 100, d[2] / 100, d[1] / 100, azar() * 6.28, ...VERDE[k](), d[3] / 100 / RAD[k], k]; });
  const uCentro = { value: new THREE.Vector3(0, 0, 45) }, RA = 42, hojas = sombra.hojas(V.atlas); [0, 1, 2, 3].forEach((k) => { const D = arb.filter((a) => a[8] === k), c = mete('árboles ' + k, V.geos[k], V.mat, D, { r1: RA, max: k ? 40 : 110 }); c.m.renderOrder = 3; sombra.repite(V.geos[k], D, k ? 80 : 260, 7, hojas); });
  grupo.add(lejanos(arb, V.retrato, uCentro)); const hierba = new Cesped(V.brizna, V.mat, R, cesped); C.push(hierba); grupo.add(hierba.m);
  // lo demás que echa sombra
  sombra.repite(V.seto, setos, 120, 0.9, hojas); for (const k of [0, 1]) sombra.repite(farola(k).geometria(), f(k), 60, k ? 3.8 : 7.8); sombra.repite(banco(true).geometria(), cm(B.bancos, blanco), 60, 0.9); sombra.repite(parada().geometria(), cm(B.paradas, blanco), 10, 2.5);

  grupo.add(pintura(B, R), pistas(B, R), verjas(B, R), placas(B, R));
  return { grupo, retrata: V.retrata, cerca(x, z, g) { for (const c of C) c.cerca(x, z, g); uCentro.value.set(x, z, g ? 0 : RA); } };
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
  const o = new THREE.Mesh(q, material({ uniforms: { tPista: { value: t } }, vertexShader: 'attribute vec3 color; varying vec3 vP, vC; varying vec2 vUv; void main(){ vP = position; vC = color; vUv = uv; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }', fragmentShader: `uniform sampler2D tPista; varying vec3 vP, vC; varying vec2 vUv; void main(){ vec3 c = pow(texture2D(tPista, vUv).rgb, vec3(2.2)) * vC * 0.6 * vec3(1.0, 0.9, 0.95) * (0.85 + 0.3 * texture2D(tRuido, vP.xz * 0.9).r); c = ilumina(c, vP, vec3(0.0, 1.0, 0.0), 0.0); gl_FragColor = vec4(acaba(c, vP), 1.0);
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
