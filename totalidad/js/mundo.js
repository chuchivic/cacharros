// Lo común a los sombreadores: la luz de cada momento, la sombra de la Luna en el suelo, el filtro de las gafas y el revelado.
// Metros en la escena; la sombra, en km. GLSL: sólo literales float en los constructores y nada de hashes con sin().
import * as THREE from 'three';
import { FRENTE } from './viaje.js';

const F = FRENTE * Math.PI / 180;
/** Una dirección del cielo por acimut (desde el norte) y altura, en grados, en la escena: quien llega mira a -Z, que es FRENTE. */
export const cielo = (az, alt, v = new THREE.Vector3()) => { const a = (az - FRENTE) * Math.PI / 180, e = alt * Math.PI / 180; return v.set(Math.sin(a) * Math.cos(e), Math.sin(e), -Math.cos(a) * Math.cos(e)); };
/** Del mapa (km al este y al norte de quien mira) a la escena (x, z en m), y vuelta. */
export const aEscena = (e, n) => [(e * Math.cos(F) - n * Math.sin(F)) * 1000, -(n * Math.cos(F) + e * Math.sin(F)) * 1000];
export const aMapa = (x, z) => [(x * Math.cos(F) - z * Math.sin(F)) / 1000, (-x * Math.sin(F) - z * Math.cos(F)) / 1000];

export const U = {
  uT: { value: 0 }, tRuido: { value: null },
  uSol: { value: new THREE.Vector3(0, 1, 0) }, uSolC: { value: new THREE.Color(1, 1, 1) }, uAmb: { value: new THREE.Color(0.3, 0.4, 0.6) },
  uPlata: { value: 0 }, uGafas: { value: 0 }, uNoche: { value: 0 }, uVis: { value: 1 }, uLuz: { value: 1 },
  // la sombra de la Luna en el suelo, en km de la escena: centro, eje largo y semiejes
  uSombraC: { value: new THREE.Vector2(9999, 0) }, uSombraH: { value: new THREE.Vector2(1, 0) }, uSombraAB: { value: new THREE.Vector2(208, 118) },
};

export const COMUN = /* glsl */`
uniform float uT, uPlata, uGafas, uNoche, uVis, uLuz; uniform vec3 uSol, uSolC, uAmb; uniform sampler2D tRuido; uniform vec2 uSombraC, uSombraH, uSombraAB;
float h21(vec2 p){ vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
// cuánto le falta al punto (km de la escena) para entrar en la sombra: negativo dentro. Es la distancia a lo largo del eje largo
float borde(vec2 k){ vec2 d = k - uSombraC, h = uSombraH, n = vec2(-h.y, h.x); return (length(vec2(dot(d, h) / uSombraAB.x, dot(d, n) / uSombraAB.y)) - 1.0) * uSombraAB.x; }
// la luz del sol que llega a ese punto, como la ve el ojo: en la sombra, nada; a 80 km del borde, ya casi la mitad
float luzEn(vec2 k){ float b = borde(k); return b <= 0.0 ? 0.0 : min(1.0, 0.42 * pow(b / 77.0, 0.2)) * smoothstep(0.0, 2.5, b); }
// el color del sol sobre las cosas: blanco cálido de día y, cuando queda un hilo, plateado y frío
vec3 solC(){ return mix(vec3(1.0, 0.95, 0.86), vec3(0.78, 0.86, 1.0), uPlata); }
// luz de lo que está cerca: el sol (si llega) y el cielo
vec3 luz(vec3 n, float sol){ return uAmb * (0.6 + 0.4 * n.y) + uSolC * solC() * sol * max(dot(n, uSol), 0.0); }
`;
// sólo en los de fragmentos: el revelado (con la luz plateada, que quita color) y, con las gafas puestas, casi negro
export const REVELA = /* glsl */`
vec3 revela0(vec3 c){ float g = dot(c, vec3(0.3, 0.55, 0.15)); c = mix(c, vec3(g) * vec3(0.92, 0.97, 1.08), uPlata * (0.55 - 0.4 * uNoche)); c = max(c, 0.0) * 0.9; c = (c * (2.51 * c + 0.03)) / (c * (2.43 * c + 0.59) + 0.14); c = pow(clamp(c, 0.0, 1.0), vec3(0.4545)); return c + (h21(gl_FragCoord.xy) - 0.5) / 255.0; }
vec3 revela(vec3 c){ return revela0(c * (1.0 - 0.9985 * uGafas)); }
`;

export function material({ vert, frag, propios = {}, ...op }) { return new THREE.ShaderMaterial({ uniforms: { ...U, ...propios }, vertexShader: COMUN + vert, fragmentShader: COMUN + REVELA + frag, ...op }); }

/** Ruido suave que se repite, en cuatro canales independientes. */
export function ruido(n = 256) {
  const d = new Uint8Array(n * n * 4), h = (x, y, c, q) => { let v = Math.imul(((x % q) + q) % q + 1, 374761393) ^ Math.imul(((y % q) + q) % q + 7, 668265263) ^ Math.imul(c + 3, 1274126177); v = Math.imul(v ^ (v >>> 13), 1103515245); return ((v ^ (v >>> 16)) >>> 0) / 4294967296; };
  for (let c = 0; c < 4; c++) for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    let s = 0, a = 0.5, q = 8 << (c & 1); for (let o = 0; o < 4; o++) { const u = x / n * q, v = y / n * q, i = Math.floor(u), j = Math.floor(v), f = (u - i) ** 2 * (3 - 2 * (u - i)), g = (v - j) ** 2 * (3 - 2 * (v - j)), k = c * 9 + o; s += a * ((h(i, j, k, q) * (1 - f) + h(i + 1, j, k, q) * f) * (1 - g) + (h(i, j + 1, k, q) * (1 - f) + h(i + 1, j + 1, k, q) * f) * g); a *= 0.5; q *= 2; }
    d[(y * n + x) * 4 + c] = Math.min(255, s / 0.9375 * 255);
  }
  const t = new THREE.DataTexture(d, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
}
