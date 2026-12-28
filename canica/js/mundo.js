// La luz de la tarde y lo que comparten los sombreadores: el sol que entra por cuatro ventanas, las sombras en lo horizontal y la pinta de cada materia.
// No hay mapas de sombras: cada punto mira si su rayo hacia el sol sale por el hueco de una ventana. GLSL: sólo literales float y nada de hashes con sin().
import * as THREE from 'three';
import { EMBUDOS } from './ruta.js';

export const SOL = new THREE.Vector3(0.62, 0.36, 0.22).normalize();
/** Ventanas, todas en paredes de la derecha: x de la pared, alturas y z. */
export const VENTANAS = [{ x: 200, y0: 370, y1: 505, z0: -330, z1: -170 }, { x: 150, y0: 262, y1: 410, z0: -870, z1: -750 }, { x: 180, y0: 120, y1: 246, z0: -1310, z1: -1180 }, { x: 220, y0: 5, y1: 228, z0: -1800, z1: -1650 }];
/** Suelos y mesas que reciben sombra: altura, x y z. Cada uno tiene su trozo de la lámina de sombras. */
export const NIVELES = [
  { y: 280, x0: -260, x1: 200, z0: -650, z1: 60, en: [0, 0, 0.62, 1] }, { y: 355, x0: -75, x1: 75, z0: -335, z1: -135, en: [0.63, 0, 0.85, 0.48] },
  { y: 0, x0: -240, x1: 220, z0: -2060, z1: -1042, en: [0.63, 0.49, 1, 1] }, { y: 86, x0: -70, x1: 40, z0: -1296, z1: -1095, en: [0.86, 0, 1, 0.48] },
];
const v4 = (f) => ({ value: f.map((a) => new THREE.Vector4(...a)) });
export const U = {
  uT: { value: 0 }, uSol: { value: SOL }, tRuido: { value: null }, tSombra: { value: null }, uVel: { value: 0 }, uLampara: { value: new THREE.Vector4(24, 452, 4, 1) },
  uVa: v4(VENTANAS.map((v) => [v.x - 1.6, (v.y0 + v.y1) / 2, (v.z0 + v.z1) / 2, 0])), uVb: v4(VENTANAS.map((v) => [(v.y1 - v.y0) / 2, (v.z1 - v.z0) / 2, 0, 0])),
  uNa: v4(NIVELES.map((n) => [n.x0, n.z0, n.x1 - n.x0, n.z1 - n.z0])), uNb: v4(NIVELES.map((n) => n.en)), uNy: { value: NIVELES.map((n) => n.y) },
};

/** Ruido suave que se repite, en cuatro canales independientes. */
export function ruido(n = 256) {
  const d = new Uint8Array(n * n * 4), h = (x, y, c, q) => { let v = Math.imul(((x % q) + q) % q + 1, 374761393) ^ Math.imul(((y % q) + q) % q + 7, 668265263) ^ Math.imul(c + 3, 1274126177); v = Math.imul(v ^ (v >>> 13), 1103515245); return ((v ^ (v >>> 16)) >>> 0) / 4294967296; };
  for (let c = 0; c < 4; c++) for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    let s = 0, a = 0.5, q = 8 << (c & 1); for (let o = 0; o < 4; o++) { const u = x / n * q, v = y / n * q, i = Math.floor(u), j = Math.floor(v), f = (u - i) ** 2 * (3 - 2 * (u - i)), g = (v - j) ** 2 * (3 - 2 * (v - j)), k = c * 9 + o; s += a * ((h(i, j, k, q) * (1 - f) + h(i + 1, j, k, q) * f) * (1 - g) + (h(i, j + 1, k, q) * (1 - f) + h(i + 1, j + 1, k, q) * f) * g); a *= 0.5; q *= 2; }
    d[(y * n + x) * 4 + c] = Math.min(255, s / 0.9375 * 255);
  }
  const t = new THREE.DataTexture(d, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
}

const E3 = (E) => `vec3(${[E.x, E.z, E.R].map((v) => v.toFixed(1)).join(', ')})`;
export const LUCES = /* glsl */`
uniform vec3 uSol; uniform vec4 uVa[4], uVb[4];
// de 0 a 1: cuánto de la recta que sale de p hacia d pasa por el hueco de alguna ventana. pen: lo borroso del filo
float ventana(vec3 p, vec3 d, float pen){
  float s = 0.0; for (int i = 0; i < 4; i++) { float t = (uVa[i].x - p.x) / d.x; if (t <= 0.0 || t > 900.0) continue;
    vec2 q = p.yz + d.yz * t - uVa[i].yz, a = abs(q); float w = 0.5 + t * pen; vec2 e = 1.0 - smoothstep(uVb[i].xy - w, uVb[i].xy + w, a); vec2 b = smoothstep(2.6 - w, 2.6 + w, a); s += e.x * e.y * b.x * b.y; }
  return min(s, 1.0); }`;
export const COMUN = /* glsl */`
uniform float uT, uVel; uniform sampler2D tRuido, tSombra; uniform vec4 uNa[4], uNb[4], uLampara; uniform float uNy[4];
${LUCES}
const vec3 EMB_A = ${E3(EMBUDOS[0])}, EMB_B = ${E3(EMBUDOS[1])};
const vec3 SOLC = vec3(4.6, 3.35, 1.95), ARR = vec3(0.42, 0.43, 0.47), ABA = vec3(0.27, 0.19, 0.14), LADO = vec3(0.42, 0.38, 0.32);
float h21(vec2 p){ vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
vec2 sombra(vec3 p){ for (int i = 0; i < 4; i++) { if (abs(p.y - uNy[i]) > 2.5) continue; vec2 q = (p.xz - uNa[i].xy) / uNa[i].zw; if (q.x < 0.0 || q.y < 0.0 || q.x > 1.0 || q.y > 1.0) continue; return textureLod(tSombra, mix(uNb[i].xy, uNb[i].zw, q), 0.0).rg; } return vec2(1.0); }
vec3 ambiente(vec3 n){ return mix(ABA, ARR, n.y * 0.5 + 0.5) + LADO * max(n.x, 0.0); }
vec3 lampara(vec3 p, vec3 n){ vec3 l = uLampara.xyz - p; float d = dot(l, l); return vec3(1.0, 0.62, 0.28) * uLampara.w * max(dot(n, l) * inversesqrt(d), 0.0) * 900.0 / (d + 700.0); }
vec3 bruma(vec3 c, vec3 ojo, vec3 p){ float l = length(p - ojo); return mix(c, vec3(0.56, 0.44, 0.33), (1.0 - exp(-l * 0.00042)) * 0.8); }
vec3 revela(vec3 c){ c = max(c, 0.0) * 0.74; c = (c * (2.51 * c + 0.03)) / (c * (2.43 * c + 0.59) + 0.14); c = pow(clamp(c, 0.0, 1.0), vec3(0.4545)); return c + (h21(gl_FragCoord.xy) - 0.5) / 200.0; }
float raya(float x, float w){ float f = abs(fract(x - 0.5) - 0.5), a = fwidth(x) * 0.8; return clamp((w + a * 0.5 - f) / a, 0.0, 1.0) * min(1.0, 2.0 * w / max(a, 0.0001) + step(a, 2.0 * w)); }
float casilla(vec2 q){ vec2 w = fwidth(q) * 0.7 + 0.001, i = 2.0 * (abs(fract((q - 0.5 * w) * 0.5) - 0.5) - abs(fract((q + 0.5 * w) * 0.5) - 0.5)) / w; return 0.5 - 0.5 * i.x * i.y; } // ajedrezado sin dientes de sierra
`;
export function material({ vert, frag, propios = {}, ...op }) { return new THREE.ShaderMaterial({ uniforms: { ...U, ...propios }, vertexShader: vert, fragmentShader: COMUN + frag, ...op }); }

/** De qué está hecho cada cosa: el número va en cada vértice. Madera: a lo largo de z, de x o de y. */
export const DE = { liso: 0, maderaZ: 1, maderaX: 2, maderaY: 3, tela: 4, carton: 5, plastico: 6, metal: 7, baldosa: 8, parque: 9, papel: 10, azulejo: 11, alfombra: 12, pelo: 13, yeso: 14, gajosA: 15, gajosB: 16 };
/** El material de casi todo. antes: GLSL que toca p y n en local. suma: GLSL que añade luz propia a `luz`. */
export function solido({ tinte = false, antes = '', cabeza = '', suma = '', cabezaF = '', propios = {}, ...op } = {}) {
  return material({ propios, ...op,
    vert: /* glsl */`attribute vec4 aCol; attribute float aDe; ${tinte ? 'attribute vec4 aTinte;' : ''} uniform float uT, uVel; varying vec3 vN, vW, vL; varying vec4 vC; varying float vDe; ${cabeza}
      void main(){ vec3 p = position, n = normal; vC = aCol; vL = p; vDe = aDe; ${tinte ? 'vC.rgb *= aTinte.rgb;' : ''} ${antes}
        vec4 q = vec4(p, 1.0);
        #ifdef USE_INSTANCING
          q = instanceMatrix * q; n = mat3(instanceMatrix) * n;
        #endif
        q = modelMatrix * q; vW = q.xyz; vN = mat3(modelMatrix) * n; gl_Position = projectionMatrix * (viewMatrix * q); }`,
    frag: /* glsl */`varying vec3 vN, vW, vL; varying vec4 vC; varying float vDe; ${cabezaF}
      void main(){
        vec3 n = normalize(vN), v = normalize(vW - cameraPosition), c = vC.rgb, p = vW; if (!gl_FrontFacing) n = -n; float de = floor(vDe + 0.5), lustre = 0.0, f0 = 0.04, borde = 0.0;
        if (de < 0.5) c *= 0.93 + 0.14 * texture2D(tRuido, (p.xz + p.y) * 0.05).r;
        else if (de < 3.5) { vec2 q = de < 1.5 ? vec2(p.x + p.y, p.z) : de < 2.5 ? vec2(p.z + p.y, p.x) : vec2(p.x + p.z, p.y); float g = texture2D(tRuido, q * vec2(0.045, 0.0032)).r * 0.6 + texture2D(tRuido, q * vec2(0.33, 0.014)).g * 0.4; g = 0.65 * g + 0.35 * abs(fract(g * 5.0) * 2.0 - 1.0); c *= mix(vec3(0.60, 0.52, 0.46), vec3(1.20, 1.18, 1.14), g); lustre = 0.10; }
        else if (de < 4.5) { c *= 0.80 + 0.36 * texture2D(tRuido, vec2(p.x + p.y * 0.7, p.z + p.y) * 0.21).g; borde = 0.35; }
        else if (de < 5.5) c *= 0.84 + 0.30 * texture2D(tRuido, vec2(p.z * 0.35, (p.x + p.y) * 0.09)).r;
        else if (de < 6.5) { lustre = 0.55; c *= 0.97; }
        else if (de < 7.5) { lustre = 1.0; f0 = 0.55; c *= 0.72 + 0.2 * texture2D(tRuido, vec2((p.x + p.y) * 0.5, p.z * 0.006)).r; }
        else if (de < 8.5) { vec2 q = p.xz / 30.0; c = mix(vec3(0.80, 0.74, 0.62), vec3(0.13, 0.30, 0.27), casilla(q)); c *= 0.9 + 0.2 * texture2D(tRuido, p.xz * 0.012).r; c = mix(c, vec3(0.42, 0.38, 0.32), max(raya(q.x, 0.012), raya(q.y, 0.012))); lustre = 0.45; }
        else if (de < 9.5) { float i = floor(p.x / 11.0); vec2 q = vec2(p.x, p.z + i * 47.0); float t = floor(q.y / 90.0), a = h21(vec2(i, t)), g = texture2D(tRuido, q * vec2(0.06, 0.004) + a * 7.0).r; c *= (0.72 + 0.34 * a) * mix(vec3(0.68, 0.60, 0.54), vec3(1.15), g); c *= 1.0 - 0.6 * max(raya(p.x / 11.0, 0.014), raya(q.y / 90.0, 0.0022)); lustre = 0.30; }
        else if (de < 10.5) { vec2 q = vec2((p.x + p.z) / 17.0, p.y / 17.0); q.x += 0.5 * mod(floor(q.y), 2.0); vec2 r = fract(q) - 0.5; float d = length(r), a = fwidth(d) + 0.01, k = atan(r.y, r.x); c = mix(c, c * 1.0 + vec3(0.17, 0.14, 0.08), 1.0 - smoothstep(-a, a, d - 0.13 - 0.045 * cos(k * 5.0))); }
        else if (de < 11.5) { vec2 q = vec2((p.x + p.z) / 14.0, p.y / 14.0); vec2 i = floor(q); c *= 0.9 + 0.14 * h21(i); c *= 1.0 - 0.35 * max(raya(q.x, 0.02), raya(q.y, 0.02)); lustre = 0.5; }
        else if (de < 12.5) { float r = texture2D(tRuido, p.xz * 0.40).g, z = fract(p.z / 34.0); c = mix(c, z < 0.30 ? vec3(0.62, 0.16, 0.09) : z < 0.36 ? vec3(0.80, 0.68, 0.45) : c, 0.9) * (0.62 + 0.6 * r); borde = 0.3; }
        else if (de < 13.5) { float r = texture2D(tRuido, vec2((vL.x + vL.z) * 0.62, vL.y * 0.16)).g * 0.6 + texture2D(tRuido, vec2((vL.x - vL.z) * 2.3, vL.y * 0.5)).r * 0.4; c *= 0.66 + 0.62 * r; borde = 0.55; }
        else if (de > 14.5) { bool b = de > 15.5; vec2 q = p.xz - (b ? EMB_B.xy : EMB_A.xy); float f = (atan(q.x, q.y) / 6.28318 + length(q) / (b ? EMB_B.z : EMB_A.z) * 0.18) * (b ? 6.0 : 4.0), k = smoothstep(0.24, 0.26, abs(fract(f) - 0.5)); c = b ? mix(vec3(0.55), vec3(0.27, 0.31, 0.35), k) : mix(vec3(0.80, 0.10, 0.034), vec3(0.87, 0.46, 0.02), k); lustre = b ? 0.8 : 0.5; } // los gajos de los embudos
        else c *= 0.96 + 0.07 * texture2D(tRuido, vec2(p.x + p.z, p.y) * 0.02).r;
        vec2 som = n.y > 0.6 ? sombra(p) : vec2(1.0); float sol = ventana(p + n * 0.2, uSol, 0.012) * som.g, nv = max(dot(-v, n), 0.0);
        vec3 luz = SOLC * max(dot(n, uSol), 0.0) * sol + (ambiente(n) + lampara(p, n)) * som.r; ${suma}
        c = c * luz + vC.rgb * vC.a * 2.4 + borde * c * pow(1.0 - nv, 3.0) * (0.6 + 2.0 * sol);
        if (lustre > 0.0) { vec3 r = reflect(v, n); float fr = f0 + (1.0 - f0) * pow(1.0 - nv, 5.0); vec3 e = mix(vec3(0.26, 0.19, 0.13), vec3(0.62, 0.55, 0.46), r.y * 0.5 + 0.5) + vec3(2.6, 2.5, 2.3) * ventana(p, r, 0.03) + SOLC * 2.0 * pow(max(dot(r, uSol), 0.0), 90.0) * sol; vec3 k = f0 > 0.3 ? vC.rgb : vec3(1.0); c = f0 > 0.3 ? c * 0.45 + e * k * fr * lustre * (0.5 + 0.5 * som.r) : c + e * fr * lustre; }
        gl_FragColor = vec4(revela(bruma(c, cameraPosition, vW)), 1.0); }` });
}

/** Polvo en el aire: motas que siempre están alrededor de quien mira y sólo se ven donde les da el sol. */
export class Polvo {
  constructor(n = 420) {
    const p = new Float32Array(n * 3), a = new Float32Array(n); for (let i = 0; i < n; i++) { p[i * 3] = Math.random(); p[i * 3 + 1] = Math.random(); p[i * 3 + 2] = Math.random(); a[i] = Math.random(); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('aQ', new THREE.BufferAttribute(a, 1)); this.uOjo = { value: new THREE.Vector3() }; this.uAlto = { value: 900 };
    this.malla = new THREE.Points(g, new THREE.ShaderMaterial({ uniforms: { ...U, uOjo: this.uOjo, uAlto: this.uAlto }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: /* glsl */`attribute float aQ; uniform vec3 uOjo; uniform float uT, uVel, uAlto; varying float vA; ${LUCES}
        void main(){ vec3 L = vec3(70.0, 50.0, 70.0), p = position * L + vec3(1.3, -0.5, 0.8) * uT * (0.4 + aQ) + vec3(sin(uT * 0.3 + aQ * 40.0), cos(uT * 0.23 + aQ * 70.0), 0.0) * 2.0; p = uOjo + mod(p - uOjo, L) - L * 0.5; float d = distance(p, uOjo);
          vA = ventana(p, uSol, 0.012) * smoothstep(3.0, 8.0, d) * (1.0 - smoothstep(22.0, 35.0, d)) * (0.25 + 0.75 * aQ) * mix(1.0, 0.35, smoothstep(12.0, 34.0, uVel)); vec4 q = viewMatrix * vec4(p, 1.0); gl_Position = vA > 0.01 ? projectionMatrix * q : vec4(2.0, 2.0, 2.0, 1.0); gl_PointSize = clamp((0.05 + 0.10 * aQ) * uAlto / -q.z, 1.5, 9.0); }`,
      fragmentShader: `varying float vA; void main(){ float d = length(gl_PointCoord - 0.5); gl_FragColor = vec4(vec3(1.0, 0.86, 0.62) * (1.0 - smoothstep(0.1, 0.5, d)) * vA * 0.7, 1.0); }` })); this.malla.frustumCulled = false; this.malla.name = 'polvo'; this.malla.renderOrder = 60;
  }
}
