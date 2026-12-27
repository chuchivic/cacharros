// Valores que comparten todos los sombreadores, y el cielo.
import * as THREE from 'three';
import { CIELO, SALIDA } from './glsl.js';
import { LAMPARA } from './sala.js';

const c = (h) => new THREE.Color(h); // de sRGB a lineal
export const U = {
  uT: { value: 0 }, uExpo: { value: 1.9 },
  uHorizonte: { value: c(0x28323d) }, uClaro: { value: c(0x44515c) }, uCenit: { value: c(0x131a22) }, uOcaso: { value: new THREE.Vector2(-0.42, -0.91).normalize() }, // queda un resto de luz al noroeste
  uBruma: { value: 0.0052 }, uDestello: { value: 0 }, uRayo: { value: new THREE.Vector4(0, -1, 0, 0) }, uRayoF: { value: new THREE.Vector3(0.3, 0.003, 0) }, uDestV: { value: new THREE.Vector3() }, uHoja: { value: new THREE.Vector2(1, 0) }, uAire: { value: 0 }, uLluvia: { value: 1 }, uMoja: { value: 1 }, uVaho: { value: 1 }, uPenumbra: { value: 1 }, uGrande: { value: new THREE.Vector4(0, 1, -430, 0) }, uSubida: { value: 0 }, uNoche: { value: new THREE.Vector2() }, uLamina: { value: new THREE.Vector2() }, uTiembla: { value: 0 }, uHaz: { value: new THREE.Vector2(1, 0) }, uHazC: { value: new THREE.Color(1, 0.9, 0.7) },
  uLamp: { value: new THREE.Vector3(LAMPARA.gancho[0], LAMPARA.gancho[1] + LAMPARA.llama, LAMPARA.gancho[2]) }, uLampI: { value: 1 }, uVentN: { value: 1 },
  tRuido: { value: null }, tGotas: { value: null }, tBarrido: { value: null }, tAgua: { value: null }, tA: { value: null }, tB: { value: null },
};
export const material = (op, propios = {}) => new THREE.ShaderMaterial({ ...op, uniforms: { ...U, ...propios } });

export function cielo() {
  const g = new THREE.SphereGeometry(10, 32, 20), m = material({
    side: THREE.BackSide, depthWrite: false,
    vertexShader: 'varying vec3 vD; void main(){ vD = position; vec4 p = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.0); gl_Position = p.xyww; }',
    fragmentShader: `precision highp float; uniform vec3 uHazC, uRayoF; varying vec3 vD; ${CIELO} ${SALIDA}
    // el rayo: a qué distancia pasa de este punto una línea quebrada que baja de la nube. y: altura; x: lo que se aparta de su rumbo
    float quiebro(float y, float s){ return (textureLod(tRuido, vec2(y * 0.55 + s, s * 1.7), 0.0).r - 0.5) * 0.34 + (textureLod(tRuido, vec2(y * 2.6 + s, s * 3.1), 0.0).b - 0.5) * 0.09 + (textureLod(tRuido, vec2(y * 9.0, s), 0.0).g - 0.5) * 0.03; }
    float trazo(float x, float y, float q, float w){ float d = abs(x - q); return 1.0 - smoothstep(w * 0.4, w, d) + 0.16 * exp(-d / (w * 5.0)) + 0.05 * exp(-d * 22.0); }
    float rayo(float x, float y){ float s = uRayoF.z, top = uRayoF.x, w = uRayoF.y, l = clamp(y / top, 0.0, 1.0), q0 = quiebro(y, s) * top * 1.6; float r = trazo(x, y, q0, w);
      for (int i = 0; i < 3; i++) { float k = float(i), y0 = top * (0.72 - 0.2 * k), a = (fract(s * (7.3 + 3.1 * k)) - 0.5) * 1.6, baja = y0 - y, largo = top * (0.42 - 0.07 * k); if (baja > 0.0 && baja < largo) r = max(r, trazo(x, y, quiebro(y0, s) * top * 1.6 + baja * a + (quiebro(y + 0.3, s + 0.21 * (k + 1.0)) - quiebro(y0 + 0.3, s + 0.21 * (k + 1.0))) * top, w * 0.6) * 0.55 * (1.0 - baja / largo)); }
      return r * (1.0 - smoothstep(0.7, 1.0, y / top)); }
    void main(){
      vec3 d = normalize(vD); vec3 b = cieloLiso(d);
      vec2 q = d.xz / (max(d.y, 0.0) + 0.16); float baja = texture2D(tRuido, q * 0.075 + vec2(0.0011, 0.0042) * uT).r, alta = texture2D(tRuido, q * 0.23 + vec2(0.0035, 0.0085) * uT).b;
      float nube = smoothstep(0.3, 0.72, baja * 0.68 + alta * 0.36), v = smoothstep(0.015, 0.3, d.y);
      b *= mix(1.0, mix(1.35, 0.6, nube), v); b += uClaro * 0.05 * (1.0 - nube) * v;
      // la bruma se enciende alrededor de donde apunta el haz
      vec2 h = normalize(d.xz + 1e-4); float a = max(abs(dot(h, uHaz)), 0.0); b += uHazC * 0.02 * pow(a, 60.0) * exp(-abs(d.y - 0.02) * 9.0);
      if (uDestello > 0.002) { float k = max(dot(h, uRayo.xy), 0.0), x = h.y * uRayo.x - h.x * uRayo.y, g = exp(-x * x * 9.0) * step(0.0, dot(h, uRayo.xy)); // la nube encendida por dentro alrededor del rayo
        b += uClaro * uRayo.z * g * exp(-abs(d.y - uRayoF.x) * 3.2) * (0.35 + 1.5 * nube * (0.4 + alta)) * v * 1.7; if (uRayo.w > 0.002 && k > 0.75 && d.y > -0.01) b += vec3(0.86, 0.9, 1.0) * 3.0 * uRayo.w * rayo(x, max(d.y, 0.0)); }
      gl_FragColor = vec4(salida(b), 1.0); }`,
  }), o = new THREE.Mesh(g, m); o.frustumCulled = false; o.renderOrder = 20; o.name = 'cielo'; return o;
}
