// La luz de cada tramo del viaje y lo que comparten todos los sombreadores: dos luces de neón (una por cada lado), cielo, niebla, ruido y revelado.
// GLSL: sólo literales float en los constructores y nada de hashes con sin().
import * as THREE from 'three';
import { eje } from './ruta.js';

const V3 = (h) => { const c = new THREE.Color(h); return new THREE.Vector3(c.r, c.g, c.b); };
export const NEON = { rosa: 0xff2a8c, cian: 0x18d8ff, lima: 0xa8ff2e, ambar: 0xffa21f, violeta: 0x7a3dff, coral: 0xff4a32, menta: 0x23ffb0, azul: 0x2f62ff };
export const PALETA = Object.values(NEON);
export const TRAMOS = 9, PASO = 30; // la curva del camino que se tiene delante, cada PASO metros
export const U = {
  uT: { value: 0 }, uVel: { value: 0 }, uS: { value: 0 }, tRuido: { value: null }, uLA: { value: V3(NEON.rosa) }, uLB: { value: V3(NEON.cian) }, uFondo: { value: V3(0x07031a) }, uHor: { value: V3(0x1a0838) }, uNieb: { value: 0.004 }, uAstros: { value: 0 }, uLado: { value: 0 },
  uMio: { value: V3(NEON.cian) }, uCurva: { value: Array.from({ length: TRAMOS }, () => new THREE.Vector2()) }, uHablar: { value: new THREE.Vector4(0, 0, -999, 0) },
};

// Por segundos del viaje: luz de la izquierda, luz de la derecha, niebla, horizonte, espesor de la niebla, estrellas y gentío [radio menor, radio mayor, cuánto]
const CLIMA = [
  [0, 0xc01e9a, 0x1a6bff, 0x05020f, 0x0b0420, 0.0060, 0.0, [2.4, 6, 0]],
  [2.2, 0xff2a8c, 0x18d8ff, 0x070318, 0x12062e, 0.0056, 0.0, [2.4, 7, 0.35]],
  [15.8, 0xff2a8c, 0x18d8ff, 0x070318, 0x12062e, 0.0056, 0.0, [2.4, 7, 0.35]],
  [17.2, 0x8a3dff, 0xff7a2a, 0x0a0626, 0x3b1150, 0.0016, 1.0, [3.2, 16, 0.5]],
  [26.4, 0x8a3dff, 0xff7a2a, 0x0a0626, 0x3b1150, 0.0016, 1.0, [3.2, 14, 0.7]],
  [28.0, 0xff2a8c, 0x23ffb0, 0x0c0322, 0x0c0322, 0.0024, 0.0, [2.7, 7.2, 1.0]],
  [40.6, 0xffa21f, 0x18d8ff, 0x0c0322, 0x0c0322, 0.0024, 0.0, [2.7, 7.2, 1.0]],
  [42.6, 0x1c56ff, 0x14e0c8, 0x00101f, 0x00101f, 0.0062, 0.0, [2.7, 6.8, 0.22]],
  [53.2, 0x1c56ff, 0x14e0c8, 0x00101f, 0x00101f, 0.0062, 0.0, [2.7, 6.8, 0.22]],
  [54.6, 0x2f62ff, 0xff2a8c, 0x05041a, 0x140a3c, 0.0030, 0.0, [2.6, 7.5, 0.6]],
  [63.0, 0x7a3dff, 0x23ffb0, 0x05041a, 0x140a3c, 0.0030, 0.3, [2.6, 9, 0.7]],
  [66.0, 0x7a3dff, 0x18d8ff, 0x01020a, 0x04102c, 0.0002, 1.3, [3.5, 26, 0.6]],
  [70.4, 0x7a3dff, 0x18d8ff, 0x01020a, 0x04102c, 0.0002, 1.3, [3.5, 26, 0.6]],
  [72.0, 0x8a3dff, 0xff7a2a, 0x0a0626, 0x3b1150, 0.0018, 1.0, [3.2, 14, 0.4]],
  [73.6, 0x8a3dff, 0xff7a2a, 0x0a0626, 0x3b1150, 0.0018, 1.0, [3.2, 14, 0.3]],
  [74.6, 0xff2a8c, 0x23ffb0, 0x090416, 0x090416, 0.0030, 0.0, [2.7, 7, 0.0]],
  [77.0, 0xffa66a, 0x5a7dff, 0x0d0712, 0x0d0712, 0.0022, 0.0, [2.7, 7, 0.0]],
].map(([t, a, b, f, h, n, e, g]) => ({ t, a: V3(a), b: V3(b), f: V3(f), h: V3(h), n, e, g }));
const LADO = [[1.5, 0], [3, 0.76], [10, 0.76], [11, 0.88], [13, 0.88], [17, 0.7], [19, 0.4], [25, 0.55], [25.8, 0.8], [27, 0.8], [28, 0.55], [30, 0.6], [37, 0.72], [41, 0.7], [43, 0.75], [45, 0.7], [46.5, 0.45], [53, 0.6], [55, 0.62], [64, 0.62], [66, 0.4], [71, 0.4], [72.4, 0.92], [74.5, 0.92], [76.4, 0.6], [77.4, 0]]; // cuánto se atenúa lo que pasa al lado, por segundos
export const GENTIO = { rMin: { value: 2.6 }, rMax: { value: 7 }, cuanto: { value: 0 } };
/** Pone la luz del segundo t y la curva del camino que se ve delante. */
export function ambienta(viaje) {
  const t = viaje.tau; let i = 0; while (i < CLIMA.length - 2 && CLIMA[i + 1].t <= t) i++; const A = CLIMA[i], B = CLIMA[i + 1], k = Math.min(1, Math.max(0, (t - A.t) / (B.t - A.t))), l = (p, q) => p + (q - p) * k;
  U.uLA.value.lerpVectors(A.a, B.a, k); U.uLB.value.lerpVectors(A.b, B.b, k); U.uFondo.value.lerpVectors(A.f, B.f, k); U.uHor.value.lerpVectors(A.h, B.h, k); U.uNieb.value = l(A.n, B.n); U.uAstros.value = l(A.e, B.e); GENTIO.rMin.value = l(A.g[0], B.g[0]); GENTIO.rMax.value = l(A.g[1], B.g[1]); GENTIO.cuanto.value = l(A.g[2], B.g[2]);
  { let j = 0; while (j < LADO.length - 2 && LADO[j + 1][0] <= t) j++; const [a, p] = LADO[j], [b, q] = LADO[j + 1]; U.uLado.value = p + (q - p) * Math.min(1, Math.max(0, (t - a) / (b - a))); }
  U.uS.value = viaje.s; U.uVel.value = viaje.v; U.uCurva.value.forEach((v, j) => { const p = eje(viaje.s + j * PASO, viaje.ramas); v.set(p.x - viaje.x, p.y - viaje.y); });
}

/** Ruido suave que se repite, en cuatro canales independientes. */
export function ruido(n = 256) {
  const d = new Uint8Array(n * n * 4), h = (x, y, c, q) => { let v = Math.imul(((x % q) + q) % q + 1, 374761393) ^ Math.imul(((y % q) + q) % q + 7, 668265263) ^ Math.imul(c + 3, 1274126177); v = Math.imul(v ^ (v >>> 13), 1103515245); return ((v ^ (v >>> 16)) >>> 0) / 4294967296; };
  for (let c = 0; c < 4; c++) for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    let s = 0, a = 0.5, q = 8 << (c & 1); for (let o = 0; o < 4; o++) { const u = x / n * q, v = y / n * q, i = Math.floor(u), j = Math.floor(v), f = (u - i) ** 2 * (3 - 2 * (u - i)), g = (v - j) ** 2 * (3 - 2 * (v - j)), k = c * 9 + o; s += a * ((h(i, j, k, q) * (1 - f) + h(i + 1, j, k, q) * f) * (1 - g) + (h(i, j + 1, k, q) * (1 - f) + h(i + 1, j + 1, k, q) * f) * g); a *= 0.5; q *= 2; }
    d[(y * n + x) * 4 + c] = Math.min(255, s / 0.9375 * 255);
  }
  const t = new THREE.DataTexture(d, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
}

export const COMUN = /* glsl */`
uniform vec3 uLA, uLB, uFondo, uHor, uMio; uniform float uT, uVel, uS, uNieb, uAstros, uLado; uniform sampler2D tRuido;
float h11(float p){ p = fract(p * 0.1031); p *= p + 33.33; p *= p + p; return fract(p); }
float h21(vec2 p){ vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
vec3 h23(vec2 p){ vec3 q = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973)); q += dot(q, q.yxz + 33.33); return fract((q.xxy + q.yzz) * q.zyx); }
vec3 neon(float h){ h = fract(h) * 6.0; return h < 1.0 ? vec3(1.0, 0.023, 0.262) : h < 2.0 ? vec3(0.009, 0.686, 1.0) : h < 3.0 ? vec3(0.392, 1.0, 0.027) : h < 4.0 ? vec3(1.0, 0.361, 0.014) : h < 5.0 ? vec3(0.195, 0.047, 1.0) : vec3(0.017, 1.0, 0.434); }
// niebla, y además se atenúa lo que pasa a tu altura: ahí es donde más deprisa cruza la vista, y encendido sería un destello
vec3 bruma(vec3 c, vec3 p){ c *= 1.0 - uLado * smoothstep(0.55, 1.25, length(p.xy - vec2(0.0, 1.1)) / max(abs(p.z), 0.1)); float l = length(p - cameraPosition) * uNieb; return mix(c, uFondo, 1.0 - exp(-l * l - 0.35 * l)); }
vec3 luz(vec3 n){ return uLA * (max(dot(n, vec3(-0.80, 0.42, 0.42)), 0.0) + 0.07) + uLB * (max(dot(n, vec3(0.80, 0.42, 0.42)), 0.0) + 0.07); }
vec3 revela(vec3 c){ c = 1.0 - exp(-max(c, 0.0) * 1.45); return pow(c, vec3(0.4545)) + (h21(gl_FragCoord.xy) - 0.5) / 160.0; }
// raya de ancho w en el borde de cada celda, suavizada con el tamaño del píxel
float raya(float x, float w){ float f = abs(fract(x - 0.5) - 0.5), a = fwidth(x) * 0.8; return clamp((w + a * 0.5 - f) / a, 0.0, 1.0) * min(1.0, 2.0 * w / max(a, 0.0001) + step(a, 2.0 * w)); }
// ruido estirado hacia la marcha según lo deprisa que pasa: f, repeticiones por metro. Es una estela: en cada punto cambia más o menos una vez por segundo, así que no parpadea
vec4 veta(vec2 p, float f){ float e = log2(1.0 + uVel * f * 11.0), i = floor(e); vec2 q = p * f; return mix(texture2D(tRuido, q * vec2(1.0, exp2(-i))), texture2D(tRuido, q * vec2(1.0, exp2(-i - 1.0))), e - i); }
// 1 si algo que se repite cada m metros se puede ver pasar; 0 si a esta velocidad parpadearia
float calma(float m){ return 1.0 - smoothstep(1.6, 3.2, uVel / m); }
`;

export function material({ vert, frag, propios = {}, ...op }) { return new THREE.ShaderMaterial({ uniforms: { ...U, ...propios }, vertexShader: vert, fragmentShader: COMUN + frag, ...op }); }

/** Cielo: una esfera pegada al ojo, detrás de todo. Horizonte de neón, luna y estrellas (que no pasan: están lejos). */
export function boveda() {
  const m = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16), material({ side: THREE.BackSide, depthWrite: false,
    vert: 'varying vec3 vD; void main(){ vD = position; vec4 p = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.0); gl_Position = p.xyww; }',
    frag: /* glsl */`varying vec3 vD; void main(){ vec3 d = normalize(vD), c = mix(uHor, uFondo * 0.55, smoothstep(-0.02, 0.42, d.y)); c = mix(uFondo, c, smoothstep(-0.12, 0.01, d.y));
      if (uAstros > 0.01) { vec3 a = abs(d); vec2 q = a.z > a.x && a.z > a.y ? d.xy / d.z : a.x > a.y ? d.yz / d.x : d.xz / d.y; q = q * 26.0 + step(0.0, d.z) * 91.0; vec2 k = floor(q); vec3 h = h23(k + 40.0); float r = length(fract(q) - 0.25 - 0.5 * h.xy), w = fwidth(q.x) * 0.9;
        c += mix(vec3(0.55, 0.75, 1.0), vec3(1.0, 0.7, 0.85), h.y) * step(0.62, h.z) * h.x * uAstros * smoothstep(w + 0.05, 0.02, r) * smoothstep(-0.05, 0.25, d.y + 0.35 * step(1.1, uAstros));
        vec3 l = normalize(vec3(-0.36, 0.34, -0.87)); float s = dot(d, l); vec2 lp = vec2(dot(d, normalize(cross(vec3(0.0, 1.0, 0.0), l))), d.y - l.y) * 12.0; float cr = texture2D(tRuido, lp * 0.13).r; c += min(uAstros, 1.0) * (vec3(1.0, 0.78, 0.92) * smoothstep(0.9968, 0.9971, s) * (0.55 + 0.6 * cr) + vec3(0.5, 0.16, 0.5) * pow(max(s, 0.0), 60.0) * 0.35); }
      gl_FragColor = vec4(revela(c), 1.0); }` }));
  m.frustumCulled = false; m.renderOrder = 90; m.name = 'cielo'; return m;
}

/** Cinta plana que sigue el camino. uv.x: -1..1 a lo ancho; uv.y: metro. `cx(s)` devuelve el centro {x, y}. */
export function cinta(cx, s0, s1, paso, medio, S0, cols = 1) {
  const p = [], u = [], ix = [], n = Math.ceil((s1 - s0) / paso); for (let i = 0; i <= n; i++) { const s = s0 + (s1 - s0) * i / n, c = cx(s); for (let j = 0; j <= cols; j++) { const k = j / cols * 2 - 1; p.push(c.x + k * medio, c.y, S0 - s); u.push(k, s); if (i < n && j < cols) { const a = i * (cols + 1) + j, b = a + cols + 1; ix.push(a, a + 1, b, a + 1, b + 1, b); } } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setIndex(ix); g.computeBoundingSphere(); return g;
}
/** Malla con nombre, orden de dibujo y sin sorpresas. */
export function malla(g, m, nombre, orden = 0, recorta = true) { const M = new THREE.Mesh(g, m); M.name = nombre; M.renderOrder = orden; M.frustumCulled = recorta; return M; }
