// La luz de la noche y lo que comparten todos los sombreadores: cielo, farolas, fuego del cohete, bruma, ruido y revelado.
// La ciudad se enciende por un frente de luz que corre calle adelante (uFrente, metros): cada campanada lo empuja un tramo.
// GLSL: sólo literales float en los constructores, nada de hashes con sin() y nada de eñes ni tildes en los nombres.
import * as THREE from 'three';

export const U = { uT: { value: 0 }, tRuido: { value: null }, uMov: { value: new THREE.Vector2() }, uJugador: { value: new THREE.Vector3() }, uCohete: { value: new THREE.Vector3() }, uChispa: { value: 0 }, uFrente: { value: 6 }, uFiesta: { value: 0 } };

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
uniform vec3 uJugador, uCohete; uniform vec2 uMov; uniform float uT, uChispa, uFrente, uFiesta; uniform sampler2D tRuido;
const vec3 AMB = vec3(0.055, 0.075, 0.170), REB = vec3(0.070, 0.045, 0.065), CEN = vec3(0.006, 0.011, 0.045), FAROL = vec3(1.0, 0.43, 0.12);
float h21(vec2 p){ vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
vec3 h23(vec2 p){ vec3 q = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973)); q += dot(q, q.yxz + 33.33); return fract((q.xxy + q.yzz) * q.zyx); }
float encendido(vec3 w){ return smoothstep(uFrente + 4.0, uFrente - 34.0, -w.z + 0.10 * abs(w.x)); }
vec3 horizonte(){ return mix(vec3(0.050, 0.040, 0.100), vec3(0.105, 0.050, 0.105), uFiesta); }
vec3 cielo(vec3 d){ float h = max(d.y, 0.0); return mix(horizonte(), CEN, 1.0 - exp(-h * 4.2)); }
vec3 bruma(vec3 c, vec3 ojo, vec3 p){ float l = length(p - ojo); return mix(c, horizonte() * 0.8, 1.0 - exp(-l * 0.00095)); }
vec3 fuego(vec3 w, vec3 n){ vec3 l = uCohete - w; float d = dot(l, l); return vec3(1.0, 0.46, 0.13) * uChispa * max(dot(n, l) / sqrt(d) * 0.75 + 0.25, 0.0) / (1.0 + d * 0.085); }
vec3 luz(vec3 w, vec3 n, float enc){ return mix(REB, AMB, n.y * 0.5 + 0.5) + FAROL * (0.62 * enc * exp(-max(w.y, 0.0) / 7.0) * (0.75 - 0.25 * n.y)) + fuego(w, n); }
// cuanto hay que difuminar algo que se repite cada m metros si se pasa a v m/s: a partir de tres veces por segundo, del todo
float borra(float v, float m){ return smoothstep(1.4, 3.0, v / m); }
`;
const REVELA = /* glsl */`vec3 revela(vec3 c){ c = max(c, 0.0) * 0.95; c = (c * (2.51 * c + 0.03)) / (c * (2.43 * c + 0.59) + 0.14); c = pow(clamp(c, 0.0, 1.0), vec3(0.4545)); return c + (h21(gl_FragCoord.xy) - 0.5) / 160.0; }
`;

export function material({ vert, frag, propios = {}, ...op }) {
  return new THREE.ShaderMaterial({ uniforms: { ...U, ...propios }, vertexShader: COMUN + vert, fragmentShader: COMUN + REVELA + frag, ...op });
}

/** Cielo: una esfera pegada al ojo, detrás de todo. Con estrellas quietas y algo de humo. */
export function boveda() {
  const m = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 20), material({
    side: THREE.BackSide, depthWrite: false,
    vert: `varying vec3 vD; void main(){ vD = position; vec4 p = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.0); gl_Position = p.xyww; }`,
    frag: /* glsl */`varying vec3 vD; void main(){ vec3 d = normalize(vD), c = cielo(d);
      if (d.y > 0.0) { vec2 q = d.xz / (d.y + 0.35), g = q * 46.0, k = floor(g), f = fract(g) - 0.5; vec3 h = h23(k); float a = fwidth(g.x) + fwidth(g.y); float e = step(0.87, h.z) * smoothstep(0.07 + a * 0.6, 0.0, length(f - (h.xy - 0.5) * 0.6)); c += vec3(0.75, 0.82, 1.0) * e * (0.25 + 1.6 * h.x * h.x) * smoothstep(0.05, 0.35, d.y);
        float n = texture2D(tRuido, q * 0.11 + uT * 0.0006).r * 0.7 + texture2D(tRuido, q * 0.31).g * 0.3; c += horizonte() * 0.9 * smoothstep(0.48, 0.80, n) * smoothstep(0.75, 0.05, d.y); }
      float l = dot(d, normalize(vec3(-0.55, 0.50, -0.80))); c += vec3(0.95, 0.92, 0.80) * 1.5 * smoothstep(0.99935, 0.99950, l) * (0.75 + 0.5 * texture2D(tRuido, d.xy * 3.0).r) + vec3(0.10, 0.12, 0.20) * pow(max(l, 0.0), 90.0);
      gl_FragColor = vec4(revela(c), 1.0); }` }));
  m.frustumCulled = false; m.renderOrder = 90; m.name = 'cielo'; return m;
}
