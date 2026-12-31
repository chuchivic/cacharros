// Lo que comparten los sombreadores: la luz de una mañana de colada, el cielo, la bruma y las curvas de la tela.
// Nada se mueve por el mundo: la tela, las pinzas y las pelusas se colocan alrededor según lo recorrido.
import * as THREE from 'three';
import { ONDAS, amplitud } from './viaje.js';

export const SOL = new THREE.Vector3(0.34, 0.80, -0.50).normalize(), NIVEL = 0.18; // NIVEL: altura de la tela bajo la tabla, en metros
export const U = {
  uSol: { value: SOL }, uT: { value: 0 }, tRuido: { value: null }, uCalor: { value: 0 }, uCierre: { value: 0 }, uAltura: { value: 0 }, uPrisa: { value: 0 },
  uForma: { value: new THREE.Vector4(5, 7, 0.5, 45) },                                   // medio ancho, anchura y alto de la pared, altura del techo
  uFase: { value: new THREE.Vector3() }, uAmpX: { value: new THREE.Vector3() }, uAmpY: { value: new THREE.Vector3() }, // las curvas
  uEstela: { value: new THREE.Vector4(1 / 8, 0, 0, 0) }, uAvance: { value: 0 }, uTira: { value: 0 }, uRetal: { value: 0 }, uContraste: { value: 0.45 }, uBoom: { value: -1 },
};
const frac = (x) => x - Math.floor(x), K = ONDAS.map((o) => 2 * Math.PI / o.l);

/** Pasa el viaje a los sombreadores. hz: imágenes por segundo, para alargar las estelas con lo que se avanza en cada una. */
export function pasa(V, hz) {
  const f = V.forma, a = V.v / hz; U.uForma.value.set(f.w, f.d, f.h, f.t); U.uCalor.value = f.c; U.uAltura.value = V.h; U.uCierre.value = 1 - Math.min(1, Math.max(0, (f.t - 2) / 9)); U.uPrisa.value = Math.min(1, V.v / 340); U.uAvance.value = a;
  U.uFase.value.set(...ONDAS.map((o, i) => (frac(V.s / o.l) * 2 * Math.PI) + i * 1.7)); U.uAmpX.value.set(...ONDAS.map((o) => o.x * amplitud(o, V.v))); U.uAmpY.value.set(...ONDAS.map((o) => o.y * amplitud(o, V.v)));
  // Un dibujo repetido a menos de dos avances parece parado o va hacia atrás. Se usan dos tamaños seguidos y se pasa de uno a otro al correr.
  const n = Math.log2(Math.max(7, a * 24)), e = Math.floor(n), L = 2 ** e; U.uEstela.value.set(1 / L, frac(V.s / L), frac(V.s / (2 * L)), n - e); U.uTira.value = frac(V.s / 64) * 64; U.uRetal.value = frac(V.s / 2560) * 64;
}

export const CURVA = /* glsl */`
uniform vec3 uFase, uAmpX, uAmpY; uniform float uAltura; const vec3 KO = vec3(${K.map((k) => k.toFixed(7)).join(', ')});
vec2 centro(float z){ vec3 q = uFase - KO * z; return vec2(dot(uAmpX, sin(q) - sin(uFase)), dot(uAmpY, sin(q + 2.0) - sin(uFase + 2.0)) - uAltura); }
`;
export const COMUN = /* glsl */`
uniform vec3 uSol; uniform float uT, uCalor, uCierre, uPrisa; uniform sampler2D tRuido;
const vec3 SOLC = vec3(2.10, 1.90, 1.55), AMB = vec3(0.50, 0.62, 0.86), REB = vec3(0.52, 0.48, 0.46), HOR = vec3(0.52, 0.74, 0.90), CEN = vec3(0.045, 0.24, 0.62);
float h21(vec2 p){ vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
vec3 cielo(vec3 d){ float h = max(d.y, 0.0), s = max(dot(d, uSol), 0.0); vec3 c = mix(HOR, CEN, 1.0 - exp(-h * 3.0)); return c + vec3(1.0, 0.88, 0.66) * (0.20 * pow(s, 6.0) + 0.5 * pow(s, 60.0)); }
vec3 fondo(vec3 v){ return mix(cielo(vec3(v.x, 0.015, v.z)), mix(vec3(0.95, 0.90, 0.80), vec3(1.55, 0.66, 0.20), uCalor), uCierre); }
vec3 bruma(vec3 c, vec3 ojo, vec3 p){ vec3 v = p - ojo; float l = length(v); v /= l; float f = 1.0 - exp(-l * mix(0.0009, 0.0034, uCierre)); return mix(c, fondo(v), f); }
vec3 revela(vec3 c){ c = max(c, 0.0) * 0.66; c = (c * (2.51 * c + 0.03)) / (c * (2.43 * c + 0.59) + 0.14); c = pow(clamp(c, 0.0, 1.0), vec3(0.4545)); return c + (h21(gl_FragCoord.xy) - 0.5) / 200.0; }
`;
export function material({ vert, frag, propios = {}, ...op }) { return new THREE.ShaderMaterial({ uniforms: { ...U, ...propios }, vertexShader: vert, fragmentShader: COMUN + frag, ...op }); }

/** Ruido suave que se repite: ocho manchas por lado, en cuatro canales. */
export function ruido(n = 256) {
  const d = new Uint8Array(n * n * 4), h = (x, y, c, q) => { let v = Math.imul(((x % q) + q) % q + 1, 374761393) ^ Math.imul(((y % q) + q) % q + 7, 668265263) ^ Math.imul(c + 3, 1274126177); v = Math.imul(v ^ (v >>> 13), 1103515245); return ((v ^ (v >>> 16)) >>> 0) / 4294967296; };
  for (let c = 0; c < 4; c++) for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    let s = 0, a = 0.5, q = 8; for (let o = 0; o < 4; o++) { const u = x / n * q, v = y / n * q, i = Math.floor(u), j = Math.floor(v), f = (u - i) ** 2 * (3 - 2 * (u - i)), g = (v - j) ** 2 * (3 - 2 * (v - j)), k = c * 9 + o; s += a * ((h(i, j, k, q) * (1 - f) + h(i + 1, j, k, q) * f) * (1 - g) + (h(i, j + 1, k, q) * (1 - f) + h(i + 1, j + 1, k, q) * f) * g); a *= 0.5; q *= 2; }
    d[(y * n + x) * 4 + c] = Math.min(255, s / 0.9375 * 255);
  }
  const t = new THREE.DataTexture(d, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
}
export function boveda() {
  const m = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 20), material({ side: THREE.BackSide, depthWrite: false,
    vert: 'varying vec3 vD; void main(){ vD = position; vec4 p = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.0); gl_Position = p.xyww; }',
    frag: /* glsl */`varying vec3 vD; void main(){ vec3 d = normalize(vD), c = cielo(d);
      if (d.y > 0.01) { vec2 q = d.xz / (d.y + 0.16); float n = texture2D(tRuido, q * 0.055 + uT * 0.0004).r * 0.62 + texture2D(tRuido, q * 0.21 + 0.3).g * 0.38; c = mix(c, vec3(1.35, 1.30, 1.24), smoothstep(0.52, 0.74, n) * smoothstep(0.01, 0.16, d.y) * 0.8); }
      c += vec3(9.0, 8.2, 6.6) * smoothstep(0.99955, 0.99975, dot(d, uSol)); gl_FragColor = vec4(revela(mix(c, fondo(d), uCierre * smoothstep(0.35, 0.0, abs(d.y)))), 1.0); }` })); m.frustumCulled = false; m.renderOrder = 90; m.name = 'cielo'; return m;
}
