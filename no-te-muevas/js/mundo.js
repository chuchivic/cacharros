// La luz de las tres de la tarde, que aquí no cambia nunca, y lo que comparten todos los sombreadores: sol, cielo, bruma, ruido y revelado.
// GLSL: sólo literales float en los constructores y nada de hashes con sin().
import * as THREE from 'three';

export const SOL = new THREE.Vector3(-0.62, 0.56, -0.55).normalize(); // vamos hacia el oeste, así que el sur queda a la izquierda
export const U = { uT: { value: 0 }, uSol: { value: SOL }, tRuido: { value: null }, uVel: { value: 0 }, uS: { value: 0 }, uDentro: { value: 1 }, uAbre: { value: 1 } };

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
uniform vec3 uSol; uniform float uT, uVel, uS, uDentro, uAbre; uniform sampler2D tRuido;
const vec3 SOLC = vec3(2.60, 2.22, 1.66), AMB = vec3(0.34, 0.50, 0.74), REB = vec3(0.38, 0.33, 0.27), HOR = vec3(0.40, 0.62, 0.82), CEN = vec3(0.022, 0.135, 0.48);
float h11(float p){ p = fract(p * 0.1031); p *= p + 33.33; p *= p + p; return fract(p); }
float h21(vec2 p){ vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
vec3 h23(vec2 p){ vec3 q = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973)); q += dot(q, q.yxz + 33.33); return fract((q.xxy + q.yzz) * q.zyx); }
vec3 cielo(vec3 d){ float h = max(d.y, 0.0), s = max(dot(d, uSol), 0.0); vec3 c = mix(HOR, CEN, 1.0 - exp(-h * 3.4)); return c + vec3(1.0, 0.88, 0.66) * (0.20 * pow(s, 6.0) + 0.5 * pow(s, 60.0)); }
vec3 bruma(vec3 c, vec3 ojo, vec3 p){ vec3 v = p - ojo; float l = length(v); v /= l; float f = 1.0 - exp(-l * 0.00020 * (1.0 + l * 0.00012)); return mix(c, cielo(vec3(v.x, 0.015, v.z)), f); }
vec3 luz(vec3 n, float sol){ return SOLC * max(dot(n, uSol), 0.0) * sol + mix(REB, AMB, n.y * 0.5 + 0.5); }
vec3 revela(vec3 c){ c = max(c, 0.0) * 0.72; c = (c * (2.51 * c + 0.03)) / (c * (2.43 * c + 0.59) + 0.14); c = pow(clamp(c, 0.0, 1.0), vec3(0.4545)); return c + (h21(gl_FragCoord.xy) - 0.5) / 200.0; }
// raya de ancho w en el borde de cada celda, suavizada con el tamaño del píxel (y con lo que se mueve en un fotograma: así no parpadea)
float raya(float x, float w, float suelta){ float f = abs(fract(x - 0.5) - 0.5), a = fwidth(x) * 0.7 + suelta; return clamp((w + a * 0.5 - f) / a, 0.0, 1.0) * min(1.0, 2.0 * w / max(a, 0.0001) + step(a, 2.0 * w)); }
// ruido estirado hacia la marcha según lo deprisa que pasa: f, repeticiones por metro. De lejos es una estela y no parpadea
vec4 veta(vec2 p, float f){ float e = log2(1.0 + uVel * f * 1.4), i = floor(e); vec2 q = p * f; return mix(texture2D(tRuido, q * vec2(1.0, exp2(-i))), texture2D(tRuido, q * vec2(1.0, exp2(-i - 1.0))), e - i); }
// 1 si algo que se repite cada m metros se puede ver pasar; 0 si a esta velocidad parpadearia
float calma(float m){ return 1.0 - smoothstep(2.0, 4.5, uVel / m); }
`;

export function material({ vert, frag, propios = {}, ...op }) {
  return new THREE.ShaderMaterial({ uniforms: { ...U, ...propios }, vertexShader: vert, fragmentShader: COMUN + frag, ...op });
}

/** Cielo: una esfera pegada al ojo, detrás de todo. */
export function boveda() {
  const m = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 20), material({
    side: THREE.BackSide, depthWrite: false,
    vert: `varying vec3 vD; void main(){ vD = position; vec4 p = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.0); gl_Position = p.xyww; }`,
    frag: /* glsl */`varying vec3 vD; void main(){ vec3 d = normalize(vD), c = cielo(d);
      if (d.y > 0.01) { vec2 q = d.xz / (d.y + 0.16); float n = texture2D(tRuido, q * 0.055 + uT * 0.0004).r * 0.62 + texture2D(tRuido, q * 0.21 + vec2(0.3, uT * 0.0009)).g * 0.38, k = smoothstep(0.54, 0.72, n) * smoothstep(0.01, 0.16, d.y), l = texture2D(tRuido, q * 0.055 + uT * 0.0004 + uSol.xz * 0.012).r;
        c = mix(c, mix(vec3(1.45, 1.38, 1.28), vec3(0.62, 0.72, 0.86), smoothstep(0.45, 0.8, l)), k * 0.85); }
      float s = dot(d, uSol); c += vec3(9.0, 8.2, 6.6) * smoothstep(0.99955, 0.99975, s); gl_FragColor = vec4(revela(c), 1.0); }` }));
  m.frustumCulled = false; m.renderOrder = 90; m.name = 'cielo'; return m;
}
