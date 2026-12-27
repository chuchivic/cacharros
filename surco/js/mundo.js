// La luz del salón y lo que comparten todos los sombreadores: lámpara, habitación, ruido y revelado.
// La habitación es tan grande para nosotros que se ve desenfocada: se pinta una vez, al empezar, en una textura que sirve de cielo y de reflejo.
// GLSL: sólo literales float en los constructores y nada de hashes con sin().
import * as THREE from 'three';

const RAD = Math.PI / 180, hacia = (az, el) => new THREE.Vector3(Math.sin(az * RAD) * Math.cos(el * RAD), Math.sin(el * RAD), -Math.cos(az * RAD) * Math.cos(el * RAD));
export const LAMPARA = { az: 34, el: 47 }, SOL = { az: -9, el: 4 }; // hacia dónde están la lámpara y la etiqueta del disco (grados; el 0 es el frente)
/** uS: metro del surco (módulo 1024) · uSr: el mismo sin plegar · uX: vaivén del surco bajo la persona · uVel: m/s de verdad · uGol: golpe de ahora */
export const U = { uT: { value: 0 }, uSol: { value: hacia(LAMPARA.az, LAMPARA.el) }, tRuido: { value: null }, tSala: { value: null }, uVel: { value: 0 }, uS: { value: 0 }, uSr: { value: 0 }, uX: { value: 0 }, uGol: { value: 0 } };

/** Ruido suave que se repite, en cuatro canales independientes. */
export function ruido(n = 256) {
  const d = new Uint8Array(n * n * 4), h = (x, y, c, q) => { let v = Math.imul(((x % q) + q) % q + 1, 374761393) ^ Math.imul(((y % q) + q) % q + 7, 668265263) ^ Math.imul(c + 3, 1274126177); v = Math.imul(v ^ (v >>> 13), 1103515245); return ((v ^ (v >>> 16)) >>> 0) / 4294967296; };
  for (let c = 0; c < 4; c++) for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    let s = 0, a = 0.5, q = 8 << (c & 1);
    for (let o = 0; o < 4; o++) { const u = x / n * q, v = y / n * q, i = Math.floor(u), j = Math.floor(v), f = (u - i) ** 2 * (3 - 2 * (u - i)), g = (v - j) ** 2 * (3 - 2 * (v - j)), k = c * 9 + o; s += a * ((h(i, j, k, q) * (1 - f) + h(i + 1, j, k, q) * f) * (1 - g) + (h(i, j + 1, k, q) * (1 - f) + h(i + 1, j + 1, k, q) * f) * g); a *= 0.5; q *= 2; }
    d[(y * n + x) * 4 + c] = Math.min(255, s / 0.9375 * 255);
  }
  const t = new THREE.DataTexture(d, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
}

export const COMUN = /* glsl */`
uniform vec3 uSol; uniform float uT, uVel, uS, uGol; uniform sampler2D tRuido, tSala;
const vec3 SOLC = vec3(2.8, 1.75, 0.88), AMB = vec3(0.30, 0.25, 0.24), REB = vec3(0.10, 0.07, 0.07);
float h21(vec2 p){ vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
vec2 domo(vec3 d){ return d.xz / (1.0 + max(d.y, -0.2)) * 0.45 + 0.5; }
vec3 sala(vec3 d, float borroso){ return textureLod(tSala, domo(d), borroso).rgb; }
vec3 cielo(vec3 d){ return sala(d, 3.0); }
vec3 bruma(vec3 c, vec3 ojo, vec3 p){ vec3 v = p - ojo; float l = length(v); v /= l; float f = 1.0 - exp(-l * 0.00075 * (1.0 + l * 0.0004)); return mix(c, sala(normalize(vec3(v.x, 0.03, v.z)), 4.0), f); }
vec3 revela(vec3 c){ c = max(c, 0.0) * 0.86; c = (c * (2.51 * c + 0.03)) / (c * (2.43 * c + 0.59) + 0.14); c = pow(clamp(c, 0.0, 1.0), vec3(0.4545)); return c + (h21(gl_FragCoord.xy) - 0.5) / 200.0; }
// cuánto queda de un dibujo que se repite cada l metros en el sentido de la marcha: a esta velocidad, lo que avanza más de un cuarto de celda por fotograma se borra
float nitido(float l){ float a = uVel / 72.0 / l; a *= 4.0; return 1.0 / (1.0 + a * a * a * a); }
`;

export function material({ vert, frag, propios = {}, ...op }) { return new THREE.ShaderMaterial({ uniforms: { ...U, ...propios }, vertexShader: vert, fragmentShader: COMUN + frag, ...op }); }

// ---- el salón, pintado por ángulos (grados): x hacia la derecha, y hacia arriba. `f` es lo desenfocado que está ----
const PINTA = /* glsl */`
varying vec2 vU;
float caja(vec2 p, vec2 c, vec2 m, float f){ vec2 d = abs(vec2(mod(p.x - c.x + 180.0, 360.0) - 180.0, p.y - c.y)) - m; return smoothstep(f, -f, max(d.x, d.y)); }
float bola(vec2 p, vec2 c, float r, float f){ vec2 d = vec2((mod(p.x - c.x + 180.0, 360.0) - 180.0) * cos(radians(c.y)), p.y - c.y); return smoothstep(r + f, r - f, length(d)); }
float azar(vec2 p){ vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
vec3 tono(float h){ return 0.5 + 0.5 * cos(6.283 * (h + vec3(0.0, 0.33, 0.67))); }
void main(){
  vec2 q = (vU - 0.5) / 0.45; float r2 = dot(q, q), y = (1.0 - r2) / (1.0 + r2); vec3 d = vec3(q.x * (1.0 + y), y, q.y * (1.0 + y)); vec2 p = degrees(vec2(atan(d.x, -d.z), asin(clamp(d.y, -1.0, 1.0)))); float k = max(p.y, 0.0) / 90.0;
  // pared verde botella que se calienta cerca de la lámpara, y techo
  vec3 lam = vec3(sin(radians(${LAMPARA.az}.0)) * cos(radians(${LAMPARA.el}.0)), sin(radians(${LAMPARA.el}.0)), -cos(radians(${LAMPARA.az}.0)) * cos(radians(${LAMPARA.el}.0))); float cl = max(dot(d, lam), 0.0);
  vec3 c = mix(vec3(0.035, 0.115, 0.105), vec3(0.22, 0.15, 0.09), smoothstep(0.5, 0.72, k)); c *= 0.75 + 0.6 * smoothstep(0.0, 0.35, k); c += vec3(0.95, 0.48, 0.16) * (0.32 * pow(cl, 4.0) + 0.55 * pow(cl, 18.0)); c += vec3(0.50, 0.13, 0.05) * exp(-abs(p.y) * 0.10) * 0.5 * (0.6 + 0.4 * cos(radians(p.x + 9.0)));
  // ventana: se está haciendo de noche
  float v = caja(p, vec2(-66.0, 31.0), vec2(20.0, 19.0), 1.3); vec3 noche = mix(vec3(0.95, 0.42, 0.30), vec3(0.10, 0.20, 0.62), smoothstep(12.0, 44.0, p.y)) * 1.15; float barra = max(caja(p, vec2(-66.0, 31.0), vec2(1.1, 19.0), 0.8), caja(p, vec2(-66.0, 34.0), vec2(20.0, 1.0), 0.8)); c = mix(c, mix(noche, vec3(0.34, 0.24, 0.16), barra), v); c = mix(c, vec3(0.42, 0.13, 0.09) * (0.75 + 0.35 * cos(p.x * 1.9)), max(caja(p, vec2(-91.0, 31.0), vec2(6.0, 25.0), 1.6), caja(p, vec2(-42.0, 31.0), vec2(5.0, 25.0), 1.6)));
  // estantería de discos, a la derecha y detrás
  float e = caja(p, vec2(128.0, 26.0), vec2(56.0, 27.0), 1.4); if (e > 0.001) { float balda = floor((p.y + 1.0) / 13.5), h = fract((p.y + 1.0) / 13.5), u = p.x * 0.62 + balda * 7.0, i = floor(u), m = azar(vec2(i, balda)); vec3 lomo = mix(vec3(0.10, 0.06, 0.04), (tono(m) * 0.13 + vec3(0.24, 0.12, 0.06)) * (0.35 + 0.65 * fract(m * 7.0)), smoothstep(0.0, 0.18, fract(u)) * smoothstep(1.0, 0.82, fract(u)) * smoothstep(0.80 + 0.12 * fract(m * 13.0), 0.70, h)); lomo = mix(lomo, vec3(0.30, 0.16, 0.08), smoothstep(0.90, 0.95, h)); c = mix(c, lomo * 0.9, e); }
  // cuadros
  c = mix(c, vec3(0.62, 0.52, 0.38), caja(p, vec2(-22.0, 38.0), vec2(8.0, 10.0), 0.9)); c = mix(c, vec3(0.75, 0.24, 0.13), caja(p, vec2(-22.0, 38.0), vec2(6.3, 8.3), 0.9)); c = mix(c, vec3(0.95, 0.72, 0.38), bola(p, vec2(-21.0, 40.0), 3.4, 0.9));
  // planta
  for (int i = 0; i < 9; i++) { float a = float(i) * 0.7 - 2.8; vec2 q2 = p - vec2(-112.0, 6.0); float ca = cos(a), sa = sin(a); q2 = vec2(q2.x * ca - q2.y * sa, q2.x * sa + q2.y * ca); c = mix(c, vec3(0.04, 0.17, 0.08) * (0.7 + 0.06 * float(i)), smoothstep(1.2, -1.2, abs(q2.x) - 6.5 * sin(clamp(q2.y / 44.0, 0.0, 1.0) * 3.14159)) * step(0.0, q2.y) * step(q2.y, 43.0)); }
  // guirnalda de bombillas
  for (int i = 0; i < 17; i++) { float x = -58.0 + float(i) * 7.4, y2 = 57.0 - 9.0 * sin(3.14159 * fract((x + 58.0) / 59.2)); c += vec3(3.4, 1.65, 0.55) * bola(p, vec2(x, y2), 1.25, 0.7) + vec3(0.30, 0.13, 0.04) * bola(p, vec2(x, y2), 3.0, 3.0); }
  // lámpara
  vec2 l = vec2(p.x - ${LAMPARA.az}.0, p.y - ${LAMPARA.el}.0); l.x *= 0.72; float pan = smoothstep(0.9, -0.9, max(abs(l.y) - 7.5, abs(l.x) - (11.0 - 0.45 * l.y))); c = mix(c, vec3(5.2, 2.5, 0.78) * (0.85 + 0.3 * smoothstep(8.0, -8.0, l.y)), pan);
  // la etiqueta del disco, para que se refleje en el suelo del surco
  c = mix(c, vec3(1.5, 0.36, 0.12), 0.9 * bola(p, vec2(${SOL.az}.0, ${SOL.el}.0), 13.0, 1.6));
  c = mix(c, vec3(0.115, 0.050, 0.022) * (0.8 + 0.5 * pow(cl, 3.0)), smoothstep(-0.2, -1.0, p.y)); // la mesa
  gl_FragColor = vec4(c, 1.0);
}`;
/** Pinta el salón una vez. */
export function pintaSala(renderer, n = 1024) {
  const rt = new THREE.WebGLRenderTarget(n, n, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ depthTest: false, vertexShader: 'varying vec2 vU; void main(){ vU = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: PINTA })); m.frustumCulled = false; const e = new THREE.Scene(); e.add(m);
  const xr = renderer.xr.enabled; renderer.xr.enabled = false; renderer.setRenderTarget(rt); renderer.render(e, new THREE.Camera()); renderer.setRenderTarget(null); renderer.xr.enabled = xr; m.geometry.dispose(); m.material.dispose(); U.tSala.value = rt.texture;
}

/** El salón alrededor: una esfera pegada al ojo, detrás de todo. */
export function boveda() {
  const m = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 20), material({ side: THREE.BackSide, depthWrite: false,
    vert: 'varying vec3 vD; void main(){ vD = position; vec4 p = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.0); gl_Position = p.xyww; }',
    frag: 'varying vec3 vD; void main(){ gl_FragColor = vec4(revela(sala(normalize(vD), 0.0)), 1.0); }' }));
  m.frustumCulled = false; m.renderOrder = 90; m.name = 'sala'; return m;
}
export { hacia };
