// Lo común a los sombreadores: la luz de cada momento (el sol, el fuego de la piedra o el farol de la era), el ruido y el revelado.
// GLSL: sólo literales float en los constructores y nada de hashes con sin().
import * as THREE from 'three';

export const U = {
  uT: { value: 0 }, tRuido: { value: null },
  uSol: { value: new THREE.Vector3(0.977, -0.2, 0.069).normalize() }, uSolC: { value: new THREE.Color(1, 1, 1) }, // luz del sol sobre lo de cerca
  uAmb: { value: new THREE.Color(0.02, 0.025, 0.04) }, // lo que llega de todas partes: el cielo, la Tierra de día
  uFuego: { value: new THREE.Color(0, 0, 0) }, uFuegoP: { value: new THREE.Vector3(0, 0.1, -0.9) }, // la cabeza del meteoro o el farol
  uCalor: { value: 0 }, uBlanco: { value: 0 }, uMasa: { value: 1 }, uEra: { value: 0 },
  uCielo: { value: new THREE.Matrix3() }, // gira las estrellas: en la era, Perseo sale por el noreste
};

/** Ruido suave que se repite, en cuatro canales independientes. */
export function ruido(n = 256) {
  const d = new Uint8Array(n * n * 4), h = (x, y, c, q) => { let v = Math.imul(((x % q) + q) % q + 1, 374761393) ^ Math.imul(((y % q) + q) % q + 7, 668265263) ^ Math.imul(c + 3, 1274126177); v = Math.imul(v ^ (v >>> 13), 1103515245); return ((v ^ (v >>> 16)) >>> 0) / 4294967296; };
  for (let c = 0; c < 4; c++) for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    let s = 0, a = 0.5, q = 8 << (c & 1); for (let o = 0; o < 4; o++) { const u = x / n * q, v = y / n * q, i = Math.floor(u), j = Math.floor(v), f = (u - i) ** 2 * (3 - 2 * (u - i)), g = (v - j) ** 2 * (3 - 2 * (v - j)), k = c * 9 + o; s += a * ((h(i, j, k, q) * (1 - f) + h(i + 1, j, k, q) * f) * (1 - g) + (h(i, j + 1, k, q) * (1 - f) + h(i + 1, j + 1, k, q) * f) * g); a *= 0.5; q *= 2; }
    d[(y * n + x) * 4 + c] = Math.min(255, s / 0.9375 * 255);
  }
  const t = new THREE.DataTexture(d, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
}

export const COMUN = /* glsl */`
uniform float uT, uCalor, uBlanco, uMasa, uEra; uniform vec3 uSol, uSolC, uAmb, uFuego, uFuegoP; uniform sampler2D tRuido; uniform mat3 uCielo;
float h21(vec2 p){ vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float h31(vec3 p){ p = fract(p * 0.1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
// el color del fuego según lo caliente: rojo oscuro, naranja, y al final blanco verdoso (magnesio y oxígeno)
vec3 fuego(float k){ return mix(mix(vec3(0.9, 0.16, 0.03), vec3(1.6, 0.75, 0.22), smoothstep(0.1, 0.6, k)), vec3(1.5, 1.7, 1.25), smoothstep(0.65, 1.0, k)); }
// luz de lo que está cerca: sol, todo lo de alrededor y el fuego
vec3 luz(vec3 n, vec3 w){
  vec3 c = uAmb * (0.55 + 0.45 * n.y) + uSolC * max(dot(n, uSol), 0.0);
  vec3 l = uFuegoP - w; float d = length(l); c += uFuego * (0.25 + 0.75 * max(dot(n, l / max(d, 1e-3)), 0.0)) / (1.0 + d * d * 1.2);
  return c;
}
`;
// sólo en los de fragmentos: el revelado, con un pelín de grano para que no haya escalones
export const REVELA = /* glsl */`
vec3 revela(vec3 c){ c = max(c, 0.0) * 0.9; c = (c * (2.51 * c + 0.03)) / (c * (2.43 * c + 0.59) + 0.14); c = pow(clamp(c, 0.0, 1.0), vec3(0.4545)); return c + (h21(gl_FragCoord.xy) - 0.5) / 255.0; }
`;

export function material({ vert, frag, propios = {}, ...op }) { return new THREE.ShaderMaterial({ uniforms: { ...U, ...propios }, vertexShader: COMUN + vert, fragmentShader: COMUN + REVELA + frag, ...op }); }
/** Lo que brilla y se suma: chispas, estelas, colas. */
export const brilla = (op) => material({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, ...op });
