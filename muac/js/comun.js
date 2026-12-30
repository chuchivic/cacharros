/* Lo que comparten todos los materiales: la luz del cuarto, la sombra de los labios, el rubor y un poco de ruido.
   Espacio: el origen es la plaza del pueblo, y es hacia fuera de la mejilla, z hacia la nariz. 1 unidad es algo menos de 0,2 mm (una vecina mide 1,6). */
import * as T from 'three';
export const U = 520; // unidades por decímetro
const v3 = (...a) => new T.Vector3(...a);
export const uni = {
  uT: { value: 0 }, uSolD: { value: v3(0, 1, 0) }, uSolC: { value: v3(1, 1, 1) }, uCieloA: { value: v3(.2, .25, .4) }, uCieloB: { value: v3(.1, .08, .08) }, uArbolD: { value: v3(1, 0, 0) }, uArbolC: { value: v3(.2, .1, .1) },
  uBeso: { value: new T.Vector4(0, 9e3, 0, 0) }, uCupula: { value: 0 }, uHunde: { value: 0 }, uFaroles: { value: 0 }, uRubor: { value: new T.Vector3(0, 0, 0) }, uToque: { value: new T.Vector4(0, 0, 0, 0) }, uViento: { value: v3(0, 0, 0) },
  uSombraM: { value: new T.Matrix4 }, uSombraT: { value: null }, uCurva: { value: v3(0, 0, 0) }, uPix: { value: .001 }, uOjo: { value: v3(0, 0, 0) }, uNiebla: { value: .0 }, uNieblaC: { value: v3(0, 0, 0) }, uSonrie: { value: 0 }
};
export const GL = /* glsl */`
uniform float uT, uCupula, uHunde, uFaroles, uPix, uNiebla, uSonrie; uniform vec3 uSolD, uSolC, uCieloA, uCieloB, uArbolD, uArbolC, uRubor, uViento, uCurva, uOjo, uNieblaC; uniform vec4 uBeso, uToque;
float h1(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
vec2 h2(vec2 p){ vec3 q = fract(vec3(p.xyx) * vec3(.1031, .1030, .0973)); q += dot(q, q.yzx + 33.33); return fract((q.xx + q.yz) * q.zy); }
float h3(vec3 p){ p = fract(p * .1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
float ruido(vec3 p){ vec3 i = floor(p), f = p - i; f = f * f * (3. - 2. * f); return mix(mix(mix(h3(i), h3(i + vec3(1,0,0)), f.x), mix(h3(i + vec3(0,1,0)), h3(i + vec3(1,1,0)), f.x), f.y), mix(mix(h3(i + vec3(0,0,1)), h3(i + vec3(1,0,1)), f.x), mix(h3(i + vec3(0,1,1)), h3(i + 1.), f.x), f.y), f.z); }
/* cuánto baja la mejilla cuando la aprietan los labios (o un dedo) */
float hueco(vec2 p){ float r = length(p), d = length(p - uToque.xy); return -uHunde * exp(-r * r / 26000.) - uToque.z * exp(-d * d / 900.); }
float suelo(vec2 p){ return uCurva.x * p.x * p.x + uCurva.y * p.y * p.y + uCurva.z * p.x * p.y + hueco(p); }
/* la cara de la nieta tapa el cielo, y dentro de la bóveda no hay más luz que la del pueblo */
float gTapa = 1.; /* la nieta lo pone a cero: no se da sombra a sí misma */
float tapa(vec3 p){ float h = max(uBeso.y - p.y, 0.), d = length(p.xz - uBeso.xz), R = 210. + h * .15; return gTapa * uBeso.w * smoothstep(R + 60. + h * .6, R * .5, d) * exp(-h / 420.); }
float cubre(vec3 p){ return uCupula * smoothstep(95., 62., length(p.xz)); }
float rubor(vec3 p){ float d = length(p); return uRubor.y * smoothstep(uRubor.x, uRubor.x * .55 - 20., d); }
float frente(vec3 p){ float d = length(p) - uRubor.x; return uRubor.z * exp(-d * d / (120. + uRubor.x * 14.)); }
vec3 ambiente(vec3 p, vec3 n){
  float t = tapa(p), c = cubre(p); vec3 cielo = mix(uCieloB, uCieloA, n.y * .5 + .5) * (1. - .86 * t) * (1. - c * .97);
  cielo += uArbolC * pow(max(dot(n, uArbolD) * .5 + .5, 0.), 2.) * (1. - .7 * t) * (1. - c);
  vec3 q = vec3(0., 7., 0.) - p; float l = dot(q, q); vec3 luz = vec3(1., .52, .19) * uFaroles / (1. + l / 260.) * (max(dot(n, q / sqrt(l + 1.)), 0.) * .7 + .3);
  luz += vec3(1., .16, .10) * c * (.05 + .30 * uFaroles / (1. + l / 900.));
  return cielo + luz + vec3(1., .30, .28) * frente(p) * .9;
}
float sol(vec3 p){ return (1. - smoothstep(.15, .8, tapa(p))) * (1. - cubre(p)); }
vec3 lejania(vec3 c, vec3 p){ float d = length(p - uOjo); return mix(c, uNieblaC, 1. - exp(-d * uNiebla)); }
`;
export const SOMBRA = /* glsl */`
uniform mat4 uSombraM; uniform sampler2D uSombraT;
float sombra(vec3 p){ vec3 q = (uSombraM * vec4(p, 1.)).xyz * .5 + .5; if (q.x < .01 || q.y < .01 || q.x > .99 || q.y > .99) return 1.; float s = 0.; for (int i = 0; i < 4; i++) { vec2 o = vec2(float(i % 2), float(i / 2)) - .5; s += step(q.z - .0035, texture2D(uSombraT, q.xy + o * .0016).r); } return mix(s * .25, 1., smoothstep(46., 60., length(p.xz)) * .75); }
`;
export const material = (vs, fs, o = {}) => new T.ShaderMaterial({ vertexShader: GL + vs, fragmentShader: GL + SOMBRA + fs, uniforms: { ...uni, ...(o.uniforms || {}) }, ...Object.fromEntries(Object.entries(o).filter(([k]) => k !== 'uniforms')) });
export const dado = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
export const lim = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, sua = (a, b, v) => { v = lim((v - a) / (b - a)); return v * v * (3 - 2 * v); }, mez = (a, b, k) => a + (b - a) * k;
