// Lo que comparten los sombreadores: la lámpara de la ventanilla, la claridad que entra del vestíbulo y de qué está hecha cada cosa.
// No hay luces de three ni mapas de sombras. Lo quieto trae su luz calculada (taller/hornear.mjs); lo que se mueve la calcula al vuelo.
import * as THREE from 'three';
import { LAMPARA, PARED, HUECO, FIJOS, MOSTRADOR, ESTANTE } from './medidas.js';

export const DE = { liso: 0, madera: 1, tela: 2, metal: 3, esmalte: 4, muro: 5, baldosa: 6, ventana: 7, reloj: 8, piel: 9 };
export const U = {
  uT: { value: 0 }, tRuido: { value: null }, uLamp: { value: new THREE.Vector3(...LAMPARA) }, uLampC: { value: new THREE.Color(1.0, 0.72, 0.42) }, uHallC: { value: new THREE.Color(0.42, 0.60, 0.86) },
  uSol: { value: 0 },            // 0: noche de lluvia; 1: ha escampado y es verano
  uTren: { value: -9 },          // por dónde pasa el tren, en metros
  uHora: { value: new THREE.Vector2() }, uVerano: { value: 0 }, // uVerano: cuánto alumbra el cielo de dentro del paraguas
  uCopa: { value: new THREE.Vector3(0, 1.6, -0.6) },
};
/** Pone la luz según lo que ha escampado (0 a 1). */
export function clima(s, verano = 0) {
  U.uSol.value = s; U.uVerano.value = verano; U.uHallC.value.setRGB(0.40 + 1.05 * s, 0.56 + 0.52 * s, 0.84 - 0.24 * s); U.uLampC.value.setRGB(1.0, 0.72, 0.42).multiplyScalar(1.05 - 0.25 * s - 0.35 * verano);
}
const g3 = (l) => `vec3(${l.map((x) => x.toFixed(4)).join(', ')})`;
export const COMUN = /* glsl */`
uniform float uT, uSol, uTren, uVerano; uniform vec3 uLamp, uLampC, uHallC, uCopa; uniform vec2 uHora; uniform sampler2D tRuido;
float h21(vec2 p){ vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
vec3 revela(vec3 c){ c = max(c, 0.0) * 0.92; c = (c * (2.51 * c + 0.03)) / (c * (2.43 * c + 0.59) + 0.14); c = pow(clamp(c, 0.0, 1.0), vec3(0.4545)); return c + (h21(gl_FragCoord.xy) - 0.5) / 200.0; }
// la luz en un punto que se mueve: lámpara, claridad del vestíbulo y, al final, el cielo de verano del paraguas
vec3 luzEn(vec3 p, vec3 n){
  vec3 l = uLamp - p; float d2 = dot(l, l); l /= sqrt(d2); float k = dot(n, l), dif = 0.82 * max(k, 0.0) + 0.18 * (k * 0.5 + 0.5);
  vec3 h = normalize(vec3(-p.x * 0.6, 2.1 - p.y, min(-4.0 - p.z, -0.6))); float hondo = smoothstep(${(PARED + 0.9).toFixed(2)}, ${PARED.toFixed(2)}, p.z), wr = dot(n, h) * 0.5 + 0.5;
  vec3 c = uLampC * dif * 1.30 / (0.30 + d2) + uHallC * wr * mix(0.16, 0.62, hondo) + vec3(0.10, 0.085, 0.075) * (0.75 + 0.25 * n.y);
  vec3 s = uCopa - p; float e2 = dot(s, s); return c + vec3(1.05, 0.98, 0.80) * uVerano * (0.35 + 0.65 * max(dot(n, s / sqrt(e2)), 0.0)) * 0.55 / (0.35 + e2);
}
// brillo de cada materia: x fuerza, y dureza
vec2 lustre(float de){ return de > 8.5 ? vec2(0.10, 18.0) : de > 5.5 ? vec2(0.16, 40.0) : de > 4.5 ? vec2(0.03, 12.0) : de > 3.5 ? vec2(0.55, 90.0) : de > 2.5 ? vec2(1.1, 46.0) : de > 1.5 ? vec2(0.02, 8.0) : de > 0.5 ? vec2(0.16, 28.0) : vec2(0.10, 22.0); }
vec3 veta(vec3 c, float de, vec3 p, vec3 n){
  if (de > 0.5 && de < 1.5) { vec3 a = abs(n); vec2 u = a.y > 0.6 ? p.zx : (a.x > a.z ? p.zy : p.xy); float r = texture2D(tRuido, vec2(u.x * 0.9, u.y * 7.0)).r; return c * (0.72 + 0.56 * r); }
  if (de > 1.5 && de < 2.5) return c * (0.88 + 0.24 * texture2D(tRuido, (p.xy + p.zx) * 9.0).g);
  if (de > 4.5 && de < 5.5) return c * (0.90 + 0.20 * texture2D(tRuido, (p.xy + p.zz) * 0.7).b);
  return c;
}
vec3 espejo(vec3 p, vec3 n, vec3 v, float de, vec3 alb, float tapa){ vec2 s = lustre(de); vec3 r = reflect(v, n), l = normalize(uLamp - p); float fr = 0.25 + 0.75 * pow(1.0 - max(dot(-v, n), 0.0), 4.0), a = pow(max(dot(r, l), 0.0), s.y); vec3 tin = de > 2.5 && de < 3.5 ? alb * 1.6 : vec3(1.0);
  float ven = smoothstep(0.25, 0.75, -r.z) * smoothstep(-0.1, 0.3, r.y); return tin * s.x * tapa * (uLampC * a * 2.0 + uHallC * ven * 0.55 * fr + vec3(0.06, 0.05, 0.045) * fr * (1.0 + r.y)); }
`;
export function material({ vert, frag, propios = {}, ...op }) { return new THREE.ShaderMaterial({ uniforms: { ...U, ...propios }, vertexShader: vert, fragmentShader: COMUN + frag, ...op }); }

/** Lo que se mueve. antes: GLSL que toca p y n en el espacio de la malla; mundo: GLSL que toca q (vec4) y n ya en el mundo; tinta: GLSL que toca c antes de la luz. uBrillo: cuánto se enciende el borde. */
export function solido({ cabeza = '', antes = '', mundo = '', cabezaF = '', tinta = '', fin = '', propios = {}, uBrillo = { value: 0 }, ...op } = {}) {
  const m = material({ propios: { uBrillo, ...propios }, ...op,
    vert: /* glsl */`attribute vec4 aCol; attribute float aDe; varying vec3 vN, vW, vL, vNL; varying vec4 vC; varying float vD; ${cabeza}
      void main(){ vec3 p = position, n = normal; vC = aCol; vD = aDe; ${antes} vL = position; vNL = normal; vec4 q = modelMatrix * vec4(p, 1.0); n = mat3(modelMatrix) * n; ${mundo} vW = q.xyz; vN = n; gl_Position = projectionMatrix * (viewMatrix * q); }`,
    frag: /* glsl */`uniform float uBrillo; varying vec3 vN, vW, vL, vNL; varying vec4 vC; varying float vD; ${cabezaF}
      void main(){ vec3 n = normalize(vN), v = normalize(vW - cameraPosition); if (dot(n, v) > 0.25) n = -n; float de = floor(vD + 0.5); vec3 c = veta(vC.rgb, de, vL, vNL); float luce = vC.a, tapa = 1.0; ${tinta}
        vec3 s = c * luzEn(vW, n) * tapa + espejo(vW, n, v, de, c, tapa) + c * luce * 1.6; float borde = 1.0 - max(dot(-v, n), 0.0); s += (c * 0.35 + vec3(1.0, 0.80, 0.45) * (0.10 + 0.75 * borde * borde)) * uBrillo; ${fin}
        gl_FragColor = vec4(revela(s), 1.0); }` });
  m.userData.uBrillo = uBrillo; return m;
}

/** Ruido suave que se repite: ocho manchas por lado, en cuatro canales. Es el de Viernes, 15:00. */
export function ruido(n = 256) {
  const d = new Uint8Array(n * n * 4), h = (x, y, c, q) => { let v = Math.imul(((x % q) + q) % q + 1, 374761393) ^ Math.imul(((y % q) + q) % q + 7, 668265263) ^ Math.imul(c + 3, 1274126177); v = Math.imul(v ^ (v >>> 13), 1103515245); return ((v ^ (v >>> 16)) >>> 0) / 4294967296; };
  for (let c = 0; c < 4; c++) for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    let s = 0, a = 0.5, q = 8; for (let o = 0; o < 4; o++) { const u = x / n * q, v = y / n * q, i = Math.floor(u), j = Math.floor(v), f = (u - i) ** 2 * (3 - 2 * (u - i)), g = (v - j) ** 2 * (3 - 2 * (v - j)), k = c * 9 + o; s += a * ((h(i, j, k, q) * (1 - f) + h(i + 1, j, k, q) * f) * (1 - g) + (h(i, j + 1, k, q) * (1 - f) + h(i + 1, j + 1, k, q) * f) * g); a *= 0.5; q *= 2; }
    d[(y * n + x) * 4 + c] = Math.min(255, s / 0.9375 * 255);
  }
  const t = new THREE.DataTexture(d, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
}

// ---- las sombras de lo que se mueve: una mancha bajo cada cosa, en lo que tenga debajo. Todas en una llamada ----
/** La altura de lo que hay bajo un punto, y el fijo que es. */
export function debajo(x, y, z, sal) {
  sal.y = 0; sal.f = null; for (const f of FIJOS) { const top = f.c[1] + f.h[1]; if (top > y + 0.02 || top <= sal.y || top < 0.3) continue; const dx = x - f.c[0], dz = z - f.c[2], c = Math.cos(f.yaw), s = Math.sin(f.yaw), a = dx * c - dz * s, b = dx * s + dz * c; if (Math.abs(a) < f.h[0] && Math.abs(b) < f.h[2]) { sal.y = top; sal.f = f; } } return sal;
}
export class Sombras {
  constructor(n = 22) {
    this.n = n; const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 1, 1, 0, 1, 1, 0, -1, -1, 0, -1], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); this.a = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4).setUsage(THREE.DynamicDrawUsage); this.b = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4).setUsage(THREE.DynamicDrawUsage); g.setAttribute('aA', this.a); g.setAttribute('aB', this.b); this.d = {};
    this.malla = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, vertexShader: 'attribute vec4 aA, aB; varying vec2 vQ; varying float vK; void main(){ vQ = position.xz; vK = aA.w; vec2 e = position.xz * aB.xy, d = vec2(aB.z, aB.w); vec3 p = aA.xyz + vec3(e.x * d.y + e.y * d.x, 0.0016, -e.x * d.x + e.y * d.y); gl_Position = projectionMatrix * (viewMatrix * vec4(p, 1.0)); }', fragmentShader: 'varying vec2 vQ; varying float vK; void main(){ float r = max(0.0, 1.0 - length(vQ)); gl_FragColor = vec4(0.02, 0.01, 0.0, vK * r * (2.0 - r)); }' })); this.malla.frustumCulled = false; this.malla.renderOrder = 1; this.malla.name = 'sombras'; this.i = 0;
  }
  empieza() { this.i = 0; }
  /** p: centro; rx, rz: medios lados; bajo: lo que baja la cosa desde su centro. */
  pon(p, rx, rz, yaw, bajo) { if (this.i >= this.n) return; const d = debajo(p.x, p.y, p.z, this.d); if (!d.f) return; const h = Math.max(0, p.y - bajo - d.y), k = 0.72 * Math.max(0, 1 - h / 0.35) ** 2; if (k < 0.01) return; const e = 1.25 + h * 2.5, f = 0.35 * h + 0.012, i = this.i++; this.a.setXYZW(i, p.x + (p.x - LAMPARA[0]) * f, d.y, p.z + (p.z - LAMPARA[2]) * f, k); this.b.setXYZW(i, rx * e, rz * e, Math.sin(yaw), Math.cos(yaw)); }
  acaba() { this.malla.geometry.instanceCount = this.i; this.malla.visible = this.i > 0; this.a.needsUpdate = this.b.needsUpdate = true; }
}
