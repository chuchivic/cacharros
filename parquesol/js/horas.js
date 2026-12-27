// Las tres horas del paseo y la luz común a todo lo que se dibuja. Colores en lineal.
// Acimut y altura del sol: los mismos que SOL en herramientas/prepara.py (las sombras están calculadas para ellos).
import * as THREE from 'three';

const dir = (az, al) => { const a = az * Math.PI / 180, h = al * Math.PI / 180; return new THREE.Vector3(Math.sin(a) * Math.cos(h), Math.sin(h), -Math.cos(a) * Math.cos(h)); }; // x al este, z al sur
export const HORAS = {
  dia: { nombre: 'Mediodía', canal: 0, sol: dir(222, 46), solCol: [3.7, 3.3, 2.72], cielo: [0.56, 0.74, 1.04], suelo: [0.36, 0.31, 0.25], niebla: [0.74, 0.85, 0.98], cenit: [0.095, 0.25, 0.6], farola: 0, ventana: 0 },
  tarde: { nombre: 'Atardecer', canal: 1, sol: dir(269, 9), solCol: [4.3, 2.0, 0.8], cielo: [0.42, 0.42, 0.62], suelo: [0.3, 0.21, 0.17], niebla: [0.98, 0.62, 0.4], cenit: [0.13, 0.2, 0.44], farola: 0.25, ventana: 0.3 },
  noche: { nombre: 'Noche', canal: 2, sol: dir(140, 40), solCol: [0.14, 0.18, 0.27], cielo: [0.1, 0.12, 0.2], suelo: [0.05, 0.045, 0.045], niebla: [0.06, 0.06, 0.09], cenit: [0.006, 0.01, 0.03], farola: 1, ventana: 1 },
};
export const ORDEN = ['dia', 'tarde', 'noche'];

export const U = { // uniformes compartidos por todos los materiales
  tLuz: { value: null }, tNoche: { value: null }, tRuido: { value: null }, uMarco: { value: new THREE.Vector4() }, uSol: { value: new THREE.Vector3() }, uSolCol: { value: new THREE.Vector3() }, uCielo: { value: new THREE.Vector3() }, uSuelo: { value: new THREE.Vector3() },
  uNiebla: { value: new THREE.Vector3() }, uCenit: { value: new THREE.Vector3() }, uCanal: { value: 0 }, uFarola: { value: 0 }, uVentana: { value: 0 }, uDens: { value: 0.00022 }, uT: { value: 0 },
  tSombra: { value: null }, mSombra: { value: new THREE.Matrix4() }, uCerco: { value: new THREE.Vector4() }, // js/sombra.js; uCerco: centro, radio y si vale
};
export function ponHora(n) { const h = HORAS[n]; U.uSol.value.copy(h.sol); U.uSolCol.value.fromArray(h.solCol); U.uCielo.value.fromArray(h.cielo); U.uSuelo.value.fromArray(h.suelo); U.uNiebla.value.fromArray(h.niebla); U.uCenit.value.fromArray(h.cenit); U.uCanal.value = h.canal; U.uFarola.value = h.farola; U.uVentana.value = h.ventana; }

export const GLSL_LUZ = /* glsl */`
uniform sampler2D tLuz, tNoche, tRuido; uniform highp sampler2DShadow tSombra; uniform mat4 mSombra; uniform vec4 uMarco, uCerco; uniform vec3 uSol, uSolCol, uCielo, uSuelo, uNiebla, uCenit; uniform float uCanal, uFarola, uVentana, uDens, uT;
vec2 enMapa(vec2 p) { return (p - uMarco.xy) / uMarco.zw; }
// Cuánto sol llega. Cerca, del mapa de sombras; lejos, del mapa de luz, que guarda para cada metro por debajo de qué altura hay sombra.
float soleado(vec3 P, vec3 N, float alto, vec4 L) {
  if (uCanal > 1.5) return 1.0;
  float techo = (uCanal < 0.5 ? L.r : L.g) * 63.75 - 4.0, da = smoothstep(-1.0, 0.15, alto - techo);
  if (uCerco.w > 0.5) { float k = 1.0 - smoothstep(uCerco.z * 0.8, uCerco.z * 0.98, distance(P.xz, uCerco.xy));
    if (k > 0.0) { float nl = max(dot(N, uSol), 0.0); vec3 q = (mSombra * vec4(P + N * (0.02 + 0.075 * sqrt(1.0 - nl * nl)), 1.0)).xyz; vec2 e = min(q.xy, 1.0 - q.xy); k *= smoothstep(0.0, 0.03, min(e.x, e.y));
      if (k > 0.0) { float t = 0.00034 + 0.0006 * (1.0 - nl) * (1.0 - nl), s = 0.25 * (textureLod(tSombra, q + vec3(t, 0.4 * t, 0.0), 0.0) + textureLod(tSombra, q + vec3(-0.4 * t, t, 0.0), 0.0) + textureLod(tSombra, q + vec3(-t, -0.4 * t, 0.0), 0.0) + textureLod(tSombra, q + vec3(0.4 * t, -t, 0.0), 0.0)); da = mix(da, s * smoothstep(0.0, 0.14, nl), k); } } }
  return da;
}
vec4 luzEn(vec3 P, vec3 N) { return texture2D(tLuz, enMapa(P.xz + N.xz * 1.3)); }
// P y N en el mundo; alto: metros sobre el suelo; da: cuánto sol llega.
vec3 iluminaCon(vec3 color, vec3 P, vec3 N, float alto, vec4 L, float da) {
  float abierto = mix(L.b, 1.0, clamp(alto / 26.0, 0.0, 1.0)); abierto *= abierto * 0.45 + 0.55;
  vec3 luz = uSolCol * da * max(dot(N, uSol), 0.0) + mix(uSuelo, uCielo, N.y * 0.5 + 0.5) * abierto;
  luz += uSolCol * vec3(0.05, 0.043, 0.035) * (1.0 - max(N.y, 0.0)) * step(uCanal, 1.5) * abierto; // lo que rebota el suelo soleado
  luz += vec3(2.6, 1.6, 0.8) * uFarola * texture2D(tNoche, enMapa(P.xz + N.xz * 1.3)).r * exp(-max(alto - 1.5, 0.0) * 0.28) * (0.45 + 0.55 * abs(N.y));
  return color * luz;
}
vec3 ilumina(vec3 color, vec3 P, vec3 N, float alto) { vec4 L = luzEn(P, N); return iluminaCon(color, P, N, alto, L, dot(N, uSol) > 0.0 ? soleado(P, N, alto, L) : 0.0); }
vec3 cieloEn(vec3 d) { float h = max(d.y, 0.0); vec3 c = mix(uNiebla, uCenit, 1.0 - exp(-h * 3.1)); float s = max(dot(d, uSol), 0.0); return c + uSolCol * (pow(s, 5.0) * 0.045 + pow(s, 40.0) * 0.1 + pow(s, 400.0) * 0.35); }
vec3 entorno(vec3 r) { // lo que se ve en un cristal: el cielo y, por debajo, las casas de enfrente
  float q = r.x / (abs(r.x) + abs(r.z) + 0.001) * sign(r.z + 0.0001) * 9.0, i = floor(q), a = texture2D(tRuido, vec2(i * 0.0703 + 0.002, 0.31)).r, h = 0.12 + 0.3 * a, y = r.y / h, huecos = step(0.42, fract(q * 6.0)) * step(0.45, fract(y * 7.0)); vec3 casa = (uCielo * 0.3 + uSuelo * 0.35 + uSolCol * 0.06) * mix(vec3(0.62, 0.44, 0.34), vec3(0.72, 0.66, 0.56), a) * (1.0 - 0.45 * huecos * step(y, 0.95));
  return mix(casa, cieloEn(vec3(r.x, max(r.y, 0.0), r.z)), smoothstep(h - 0.012, h + 0.012, r.y)); }
vec3 tono(vec3 c) { c *= 0.44; return clamp(c * (2.51 * c + 0.03) / (c * (2.43 * c + 0.59) + 0.14), 0.0, 1.0); }
vec3 acaba(vec3 c, vec3 P) { // bruma y tono
  vec3 v = P - cameraPosition; float d = length(v), f = 1.0 - exp(-d * uDens); return tono(mix(c, cieloEn(vec3(v.x / d, 0.02, v.z / d)), f)); }`;
/** Material con la luz común. */
export const material = ({ uniforms = {}, vertexShader, fragmentShader, ...op }) => new THREE.ShaderMaterial({ uniforms: { ...U, ...uniforms }, vertexShader, fragmentShader: GLSL_LUZ + fragmentShader, ...op });
