// Las tres horas del paseo y la luz común a todo lo que se dibuja. Colores en lineal.
// Acimut y altura del sol: los mismos que SOL en herramientas/prepara.py (las sombras están calculadas para ellos).
import * as THREE from 'three';

const dir = (az, al) => { const a = az * Math.PI / 180, h = al * Math.PI / 180; return new THREE.Vector3(Math.sin(a) * Math.cos(h), Math.sin(h), -Math.cos(a) * Math.cos(h)); }; // x al este, z al sur
export const HORAS = {
  dia: { nombre: 'Mediodía', canal: 0, sol: dir(222, 46), solCol: [2.9, 2.68, 2.3], cielo: [0.6, 0.76, 1.02], suelo: [0.34, 0.3, 0.25], niebla: [0.62, 0.75, 0.9], cenit: [0.15, 0.31, 0.62], farola: 0, ventana: 0 },
  tarde: { nombre: 'Atardecer', canal: 1, sol: dir(269, 9), solCol: [3.3, 1.6, 0.66], cielo: [0.52, 0.47, 0.66], suelo: [0.32, 0.23, 0.2], niebla: [0.93, 0.6, 0.42], cenit: [0.16, 0.23, 0.48], farola: 0.25, ventana: 0.3 },
  noche: { nombre: 'Noche', canal: 2, sol: dir(140, 40), solCol: [0.14, 0.18, 0.27], cielo: [0.075, 0.095, 0.165], suelo: [0.03, 0.028, 0.03], niebla: [0.045, 0.05, 0.085], cenit: [0.006, 0.01, 0.03], farola: 1, ventana: 1 },
};
export const ORDEN = ['dia', 'tarde', 'noche'];

export const U = { // uniformes compartidos por todos los materiales
  tLuz: { value: null }, tNoche: { value: null }, tRuido: { value: null }, uMarco: { value: new THREE.Vector4() }, uSol: { value: new THREE.Vector3() }, uSolCol: { value: new THREE.Vector3() }, uCielo: { value: new THREE.Vector3() }, uSuelo: { value: new THREE.Vector3() },
  uNiebla: { value: new THREE.Vector3() }, uCenit: { value: new THREE.Vector3() }, uCanal: { value: 0 }, uFarola: { value: 0 }, uVentana: { value: 0 }, uDens: { value: 0.00022 }, uT: { value: 0 },
};
export function ponHora(n) { const h = HORAS[n]; U.uSol.value.copy(h.sol); U.uSolCol.value.fromArray(h.solCol); U.uCielo.value.fromArray(h.cielo); U.uSuelo.value.fromArray(h.suelo); U.uNiebla.value.fromArray(h.niebla); U.uCenit.value.fromArray(h.cenit); U.uCanal.value = h.canal; U.uFarola.value = h.farola; U.uVentana.value = h.ventana; }

export const GLSL_LUZ = /* glsl */`
uniform sampler2D tLuz, tNoche, tRuido; uniform vec4 uMarco; uniform vec3 uSol, uSolCol, uCielo, uSuelo, uNiebla, uCenit; uniform float uCanal, uFarola, uVentana, uDens, uT;
vec2 enMapa(vec2 p) { return (p - uMarco.xy) / uMarco.zw; }
// P y N en el mundo; alto: metros sobre el suelo. El mapa de luz guarda, para cada metro, por debajo de qué altura hay sombra.
vec3 ilumina(vec3 color, vec3 P, vec3 N, float alto) {
  vec2 m = enMapa(P.xz + N.xz * 1.3); vec4 L = texture2D(tLuz, m);
  float techo = (uCanal < 0.5 ? L.r : L.g) * 63.75 - 4.0, da = uCanal > 1.5 ? 1.0 : smoothstep(-1.0, 0.15, alto - techo);
  float abierto = mix(L.b, 1.0, clamp(alto / 26.0, 0.0, 1.0)); abierto *= abierto * 0.45 + 0.55;
  vec3 luz = uSolCol * da * max(dot(N, uSol), 0.0) + mix(uSuelo, uCielo, N.y * 0.5 + 0.5) * abierto;
  luz += vec3(2.6, 1.6, 0.8) * uFarola * texture2D(tNoche, m).r * exp(-max(alto - 1.5, 0.0) * 0.28) * (0.45 + 0.55 * abs(N.y));
  return color * luz;
}
vec3 cieloEn(vec3 d) { float h = max(d.y, 0.0); vec3 c = mix(uNiebla, uCenit, 1.0 - exp(-h * 4.2)); float s = max(dot(d, uSol), 0.0); return c + uSolCol * (pow(s, 6.0) * 0.05 + pow(s, 48.0) * 0.12); }
vec3 acaba(vec3 c, vec3 P) { // bruma y tono
  vec3 v = P - cameraPosition; float d = length(v), f = 1.0 - exp(-d * uDens); c = mix(c, cieloEn(vec3(v.x / d, 0.02, v.z / d)), f); c *= 0.5;
  return clamp(c * (2.51 * c + 0.03) / (c * (2.43 * c + 0.59) + 0.14), 0.0, 1.0);
}`;
/** Material con la luz común. */
export const material = ({ uniforms = {}, vertexShader, fragmentShader, ...op }) => new THREE.ShaderMaterial({ uniforms: { ...U, ...uniforms }, vertexShader, fragmentShader: GLSL_LUZ + fragmentShader, ...op });
