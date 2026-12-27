// La luz de dentro y lo común a los sombreadores: ruido, burbujas, colores de la sangre, bruma y revelado. Y la Via, que dice a la tarjeta
// por dónde va el tubo: todo lo que hay dentro se coloca con ella, en metros por delante de ti (rel) y apartado del eje (off).
// GLSL: sólo literales float en los constructores y nada de hashes con sin().
import * as THREE from 'three';
import { acota, suave } from './ruta.js';
import { bombeo } from './viaje.js';

export const EJE = 0.85; // altura del eje del tubo: a la altura del pecho
export const U = { uT: { value: 0 }, tRuido: { value: null }, tCel: { value: null }, tVia: { value: null }, uW0: { value: 0 }, uS: { value: 0 }, uVel: { value: 0 }, uFase: { value: 0 }, uOff: { value: new THREE.Vector2() }, uAqui: { value: new THREE.Vector4() }, uLuz: { value: 1 }, uAdr: { value: -999 }, uRubor: { value: 0 } };

/** Ruido suave que se repite, en cuatro canales independientes. */
export function ruido(n = 256) {
  const d = new Uint8Array(n * n * 4), h = (x, y, c, q) => { let v = Math.imul(((x % q) + q) % q + 1, 374761393) ^ Math.imul(((y % q) + q) % q + 7, 668265263) ^ Math.imul(c + 3, 1274126177); v = Math.imul(v ^ (v >>> 13), 1103515245); return ((v ^ (v >>> 16)) >>> 0) / 4294967296; };
  for (let c = 0; c < 4; c++) for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    let s = 0, a = 0.5, q = 8 << (c & 1); for (let o = 0; o < 4; o++) { const u = x / n * q, v = y / n * q, i = Math.floor(u), j = Math.floor(v), f = (u - i) ** 2 * (3 - 2 * (u - i)), g = (v - j) ** 2 * (3 - 2 * (v - j)), k = c * 9 + o; s += a * ((h(i, j, k, q) * (1 - f) + h(i + 1, j, k, q) * f) * (1 - g) + (h(i, j + 1, k, q) * (1 - f) + h(i + 1, j + 1, k, q) * f) * g); a *= 0.5; q *= 2; }
    d[(y * n + x) * 4 + c] = Math.min(255, s / 0.9375 * 255);
  }
  return textura(d, n);
}
/** Celdillas que se repiten (6 × 6): distancia al centro, grosor hasta el borde, de qué lado del centro se está, y un número por celdilla. */
export function celdillas(n = 256, m = 6) {
  const d = new Uint8Array(n * n * 4), h = (x, y, k) => { let v = Math.imul((x + m) % m + 1, 374761393) ^ Math.imul((y + m) % m + 5, 668265263) ^ Math.imul(k + 1, 1274126177); v = Math.imul(v ^ (v >>> 13), 1103515245); return ((v ^ (v >>> 16)) >>> 0) / 4294967296; };
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const u = x / n * m, v = y / n * m, i = Math.floor(u), j = Math.floor(v); let a = 9, b = 9, dx = 0, id = 0;
    for (let q = -1; q <= 1; q++) for (let p = -1; p <= 1; p++) { const ex = i + p + 0.15 + 0.7 * h(i + p, j + q, 0) - u, ey = j + q + 0.15 + 0.7 * h(i + p, j + q, 1) - v, l = Math.hypot(ex, ey); if (l < a) { b = a; a = l; dx = ex; id = h(i + p, j + q, 2); } else if (l < b) b = l; }
    d.set([Math.min(255, a * 220), Math.min(255, (b - a) * 300), acota(0.5 + dx * 0.5) * 255, id * 255], (y * n + x) * 4);
  }
  return textura(d, n);
}
function textura(d, n) { const t = new THREE.DataTexture(d, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t; }

// ---- la vía: el trozo de tubo que se ve, ya colocado alrededor de ti, en una textura de cuatro filas ----
export const TRAMOS = 240, PASO = 0.75, ATRAS = 44;
/** El color del fondo, igual que el de la bruma: lo que queda detrás del último tramo no se nota. */
export function fondo(v, c) { const o = v.tr.en('ox', v.s), l = 0.55 + 0.65 * v.tr.en('luz', v.s), f = (a, b) => { const x = (a + (b - a) * o) * l * 0.82; return Math.min(1, x * (2.51 * x + 0.03) / (x * (2.43 * x + 0.59) + 0.14)); }; return c.setRGB(f(0.72, 1.55), f(0.062, 0.36), f(0.080, 0.085)); }
export class Via {
  constructor() { this.d = new Float32Array(TRAMOS * 16); this.tex = new THREE.DataTexture(this.d, TRAMOS, 4, THREE.RGBAFormat, THREE.FloatType); this.tex.minFilter = this.tex.magFilter = THREE.NearestFilter; U.tVia.value = this.tex; this.p = {}; }
  coloca(v, t) {
    const { tr, s } = v, d = this.d, p = this.p, i0 = Math.floor(s / PASO) - ATRAS, co = Math.cos(v.giro), si = Math.sin(v.giro), n = TRAMOS; U.uW0.value = i0 * PASO - s;
    tr.punto(s, p); const dx = tr.en('dx', s), dy = tr.en('dy', s), dz = tr.en('dz', s), h = Math.hypot(dx, dz), px = p.x - dz / h * v.ox - dx * dy / h * v.oy, py = p.y + h * v.oy, pz = p.z + dx / h * v.ox - dz * dy / h * v.oy, late = v.f, fuerte = 0.035 + 0.02 * tr.en('cor', s);
    for (let k = 0; k < n; k++) {
      const q = (i0 + k) * PASO, e = q - s, a = 1.5 * suave(14, 95, e); tr.punto(q, p); const x = p.x - px + a * Math.sin(q * 0.055 + t * 1.7), y = p.y - py + a * Math.sin(q * 0.043 - t * 1.3 + 2), z = p.z - pz; // de lejos, el tubo se retuerce; al llegar ya está en su sitio
      d[k * 4] = x * co + z * si; d[k * 4 + 1] = y + EJE; d[k * 4 + 2] = -x * si + z * co; d[k * 4 + 3] = tr.en('r', q) * (1 + fuerte * (bombeo(late - e / 34) - 0.4)); // el latido corre por la pared hacia delante
      const w = (3 * n + k) * 4, z2 = (2 * n + k) * 4; d[z2] = tr.en('ox', q); d[z2 + 1] = tr.en('cor', q); d[z2 + 2] = tr.en('pul', q); d[z2 + 3] = tr.en('cap', q); d[w] = tr.en('luz', q); d[w + 1] = q; d[w + 2] = suave(tr.largo - 9, tr.largo - 1, q); d[w + 3] = 0;
    }
    for (let k = 0; k < n; k++) { const a = Math.max(0, k - 1) * 4, b = Math.min(n - 1, k + 1) * 4, x = d[b] - d[a], y = d[b + 1] - d[a + 1], z = d[b + 2] - d[a + 2], l = Math.hypot(x, y, z), w = (n + k) * 4; d[w] = x / l; d[w + 1] = y / l; d[w + 2] = z / l; const q = (i0 + k) * PASO; d[w + 3] = q < 0 ? q / 5 : q > tr.largo ? tr.t[tr.n - 1] + (q - tr.largo) / 3 : tr.en('t', q); }
    this.tex.needsUpdate = true; U.uS.value = s; U.uOff.value.set(v.ox, v.oy); U.uFase.value = late % 1; U.uAdr.value = v.adrenalina; U.uAqui.value.set(tr.en('ox', s), tr.en('cor', s), tr.en('pul', s), tr.en('cap', s)); U.uLuz.value = tr.en('luz', s);
  }
}

/** Para los vértices: dónde cae un punto que está `rel` metros por delante y `off` apartado del eje. */
export const DOBLA = /* glsl */`
uniform sampler2D tVia; uniform float uW0, uT, uS, uFase, uVel; uniform vec2 uOff;
vec4 via(int f, float rel){ float x = clamp((rel - uW0) / 0.75, 0.0, 238.99); int i = int(x); return mix(texelFetch(tVia, ivec2(i, f), 0), texelFetch(tVia, ivec2(i + 1, f), 0), x - float(i)); }
void marco(vec3 T, out vec3 D, out vec3 A){ D = normalize(cross(T, vec3(0.0, 1.0, 0.0))); A = cross(D, T); }
vec3 doblado(float rel, vec2 off){ vec3 D, A, T = normalize(via(1, rel).xyz); marco(T, D, A); return via(0, rel).xyz + D * off.x + A * off.y; }
`;

export const COMUN = /* glsl */`
uniform float uT, uFase, uVel, uAdr, uLuz, uRubor, uS; uniform vec4 uAqui; uniform sampler2D tRuido, tCel;
float h21(vec2 p){ vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
// el latido, a rel metros por delante: siempre una loma suave, nunca un destello
float late(float rel){ float c = 0.5 + 0.5 * cos(6.28318 * (uFase - rel / 34.0 - 0.12)); return c * c; }
// los colores de la sangre, sin oxigeno (granate) y con el (rojo vivo): sombra, carne y luz de detras
vec3 sombra(float ox){ return mix(vec3(0.040, 0.002, 0.014), vec3(0.085, 0.003, 0.008), ox); }
vec3 carne(float ox){ return mix(vec3(0.30, 0.009, 0.036), vec3(0.78, 0.026, 0.018), ox); }
vec3 detras(float ox){ return mix(vec3(1.10, 0.135, 0.130), vec3(1.65, 0.47, 0.100), ox); }
vec3 lejos(float ox){ return mix(vec3(0.72, 0.062, 0.080), vec3(1.55, 0.36, 0.085), ox); }
vec3 bruma(vec3 c, float l, float ox, float luz){ float f = 1.0 - exp(-pow(l / 62.0, 1.6)); return mix(c, lejos(ox) * (0.55 + 0.65 * luz), f); }
// la luz donde vas tu: entra por arriba y un poco por delante
vec3 luzDentro(vec3 n){ float a = max(dot(n, vec3(0.25, 0.80, -0.54)), 0.0); return (vec3(0.42, 0.26, 0.30) + mix(vec3(1.9, 1.05, 1.05), vec3(2.3, 1.45, 0.90), uAqui.x) * a + vec3(0.30, 0.42, 0.55) * uAqui.z * (0.5 + 0.5 * n.y)) * (0.80 + 0.25 * uLuz + 0.07 * late(0.0)); }
vec3 brillos(vec3 n, vec3 v){ vec3 r = reflect(v, n); float fr = 0.05 + 0.95 * pow(1.0 - max(dot(-v, n), 0.0), 4.0); return detras(uAqui.x) * (fr * 0.55 * (0.6 + 0.4 * r.y)) + vec3(1.5, 1.2, 1.0) * pow(max(dot(r, vec3(0.25, 0.80, -0.54)), 0.0), 40.0); }
vec3 revela(vec3 c){ c = max(c, 0.0) * 0.82; c = (c * (2.51 * c + 0.03)) / (c * (2.43 * c + 0.59) + 0.14); c = pow(clamp(c, 0.0, 1.0), vec3(0.4545)); return c + (h21(gl_FragCoord.xy) - 0.5) / 200.0; }
`;

export function material({ vert, frag, propios = {}, ...op }) { return new THREE.ShaderMaterial({ uniforms: { ...U, ...propios }, vertexShader: vert, fragmentShader: COMUN + frag, ...op }); }
