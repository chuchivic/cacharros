// El final: la piel, vista desde dentro, y al otro lado, enorme y borrosa, la cara de la otra persona. La cara se pinta en un plano que está
// lejos de verdad (se busca con el rayo de cada ojo), así que en las gafas tiene profundidad.
import * as THREE from 'three';
import { material, DOBLA } from './mundo.js';
import { PIEL, suave } from './ruta.js';

const CARA = /* glsl */`
float elipse(vec2 p, vec2 c, vec2 r, float b){ float d = length((p - c) / r) - 1.0; return smoothstep(b, -b, d * min(r.x, r.y)); }
vec3 cara(vec2 p, float m, float b){
  // detras, una tarde con luces desenfocadas
  vec3 c = mix(vec3(1.05, 0.62, 0.34), vec3(0.55, 0.80, 0.95), smoothstep(-1.2, 1.8, p.y + 0.25 * p.x)); for (int i = 0; i < 6; i++) { float f = float(i); vec2 q = vec2(-2.4 + 0.95 * f, 0.7 + 0.8 * sin(f * 2.4)); c += vec3(0.55, 0.42, 0.22) * smoothstep(0.42, 0.30, length(p - q)) * 0.55; }
  float lad = 0.06 * sin(uT * 0.55) + 0.07 * m; vec2 q = p - vec2(0.0, -0.9); q = mat2(cos(lad), sin(lad), -sin(lad), cos(lad)) * q + vec2(0.0, -0.9); q.y -= 0.025 * sin(uT * 1.1);
  float riz = (texture2D(tRuido, q * 0.23).g - 0.5) * 0.55 + (texture2D(tRuido, q * 0.6).r - 0.5) * 0.16; vec3 PELO = vec3(0.085, 0.040, 0.034), TEZ = vec3(0.86, 0.47, 0.29), LUZ = vec3(1.25, 0.82, 0.55);
  c = mix(c, vec3(0.05, 0.42, 0.44) * (0.8 + 0.5 * smoothstep(-1.4, -2.2, p.y)), elipse(p, vec2(0.0, -2.55), vec2(1.75, 1.05), b * 1.5)); c = mix(c, TEZ * 0.62, elipse(q, vec2(0.0, -1.15), vec2(0.36, 0.62), b));
  float pelo = smoothstep(b * 1.6, -b * 1.6, length((q - vec2(0.0, 0.30)) / vec2(1.12, 1.16)) - 1.0 - riz) * smoothstep(-0.62, -0.30, q.y); c = mix(c, PELO + vec3(0.30, 0.14, 0.07) * smoothstep(0.42, 0.62, texture2D(tRuido, q * vec2(0.5, 0.35)).b) * smoothstep(-0.4, 1.3, q.y - 0.3 * q.x), pelo);
  for (float l = -1.0; l < 2.0; l += 2.0) c = mix(c, TEZ * 0.78, elipse(q, vec2(l * 0.75, 0.02), vec2(0.13, 0.21), b));
  float an = 0.74 - 0.20 * smoothstep(-0.15, -1.0, q.y) + 0.03 * m * smoothstep(0.5, 0.0, abs(q.y + 0.25)), caraA = elipse(q, vec2(0.0, -0.04), vec2(an, 0.98), b); vec3 t = mix(TEZ * 0.80, LUZ, smoothstep(-0.75, 0.75, q.x * -0.75 + q.y * 0.45) * 0.80);
  for (float l = -1.0; l < 2.0; l += 2.0) { vec2 e = q - vec2(l * 0.40, -0.24 + 0.05 * m); t = mix(t, vec3(1.02, 0.36, 0.26), 0.50 * smoothstep(0.34, 0.0, length(e * vec2(1.0, 1.25)))); }
  t = mix(t, TEZ * 0.52, 0.45 * smoothstep(0.11 + b, 0.0, length((q - vec2(0.05, -0.20)) * vec2(1.0, 1.7)))); t += vec3(0.30, 0.20, 0.13) * smoothstep(0.10 + b, 0.0, abs(q.x + 0.02)) * smoothstep(0.30, 0.0, abs(q.y - 0.02)) * 0.6;
  float pes = 1.0 - 0.96 * smoothstep(0.06, 0.02, abs(mod(uT, 4.6) - 2.6) - 0.05); // un parpadeo de vez en cuando
  for (float l = -1.0; l < 2.0; l += 2.0) { vec2 e = q - vec2(l * 0.31, 0.13); float al = mix(0.092, 0.050, m) * max(pes, 0.12), va = smoothstep(0.25, 0.15, abs(e.x)); e.y -= m * (0.045 - 1.5 * e.x * e.x); t = mix(t, TEZ * 0.50, 0.55 * va * elipse(e, vec2(0.0, 0.02), vec2(0.21, al + 0.05), b)); t = mix(t, vec3(1.20, 1.10, 1.00), va * pes * elipse(e, vec2(0.0), vec2(0.155, al), b * 0.45)); float ir = elipse(e, vec2(0.0, 0.005), vec2(0.082, min(0.090, al * 1.15)), b * 0.45); t = mix(t, vec3(0.10, 0.035, 0.018), va * pes * ir); t = mix(t, PELO, 0.75 * (1.0 - pes) * smoothstep(0.19, 0.12, abs(e.x)) * smoothstep(0.045, 0.0, abs(e.y))); t += vec3(1.1) * smoothstep(0.034, 0.008, length(e - vec2(-0.030, 0.030))) * step(0.5, pes);
    vec2 g = q - vec2(l * 0.32, 0.36 + 0.05 * m); g.y += 0.55 * g.x * g.x + l * 0.10 * g.x; t = mix(t, PELO, 0.9 * smoothstep(0.045 + b * 0.6, 0.0, abs(g.y)) * smoothstep(0.25, 0.15, abs(g.x))); }
  { vec2 e = q - vec2(0.0, -0.50 + 0.03 * m); float w = mix(0.20, 0.385, m), x = e.x / w, k = 1.0 - x * x, cu = mix(0.02, 0.17, m) * x * x, ar = cu + 0.015 * k, ab = cu - mix(0.012, 0.215, m) * k, hue = smoothstep(b * 0.5, -b * 0.5, max(e.y - ar, ab - e.y)) * step(abs(x), 1.0), lab = smoothstep(0.050 + b * 0.5, 0.0, min(abs(e.y - ar - 0.022), abs(e.y - ab + 0.024))) * smoothstep(1.12, 0.92, abs(x));
    t = mix(t, vec3(0.80, 0.20, 0.17), lab * 0.95); vec3 bo = mix(vec3(0.34, 0.035, 0.045), vec3(1.28, 1.20, 1.10), smoothstep(cu - 0.125 * m, cu - 0.085 * m, e.y)); t = mix(t, bo, hue); t = mix(t, TEZ * 0.55, 0.5 * m * smoothstep(0.06 + b, 0.0, abs(length((e - vec2(0.0, 0.10)) * vec2(1.0, 0.9)) - 0.48)) * smoothstep(0.25, 0.42, abs(e.x)) * smoothstep(0.30, 0.05, abs(e.y - 0.08))); }
  c = mix(c, t, caraA); float fle = smoothstep(b * 1.4, -b * 1.4, 0.62 + 0.16 * sin(q.x * 5.0 + 1.0) + riz * 0.8 - q.y) * pelo; return mix(c, PELO * 1.5, fle); }
`;

export function piel() {
  const u = { uM: { value: 0 }, uClara: { value: 0 }, uEn: { value: PIEL } }, g = new THREE.CircleGeometry(1, 48), m = new THREE.Mesh(g, material({ side: THREE.DoubleSide, propios: u,
    vert: DOBLA + 'uniform float uEn; varying vec3 vP, vC; varying vec2 vO; void main(){ float rel = uEn - uS; vO = position.xy * 9.0; vC = doblado(rel, vec2(0.0)); vP = doblado(rel - 0.10 * (81.0 - dot(vO, vO)) * -0.10, vO); gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.0); }',
    frag: CARA + /* glsl */`uniform float uM, uClara; varying vec3 vP, vC; varying vec2 vO;
      void main(){ vec3 d = vP - cameraPosition; float l = length(d); vec3 v = d / l; float z = vC.z - 24.0, k = (z - cameraPosition.z) / min(v.z, -0.05); vec2 h = (cameraPosition + v * k).xy - vC.xy; vec3 c = cara(h / 12.5 + vec2(0.0, -0.18), uM, mix(0.45, 0.15, uClara));
        // la piel: deja pasar los rojos, tiene celulas grandes y una red de capilares que se llena
        vec4 ce = texture2D(tCel, vO * 0.085), re = texture2D(tCel, vO * 0.045 + 0.31); float gr = texture2D(tRuido, vO * 0.05).g, red = smoothstep(0.20, 0.03, re.g + (gr - 0.5) * 0.25), fina = smoothstep(0.13, 0.02, ce.g), lat = late(0.0);
        vec3 pi = mix(vec3(1.25, 0.46, 0.28), vec3(1.35, 0.22, 0.13), uRubor); c = c * mix(vec3(1.05, 0.80, 0.66), vec3(1.18, 0.50, 0.38), uRubor); c = mix(pi * (0.45 + 0.75 * gr), c, 0.80 * uClara + 0.04); c = mix(c, c * vec3(1.02, 0.62, 0.52), fina * 0.22); c *= mix(vec3(1.0), vec3(1.05, 0.34, 0.28) * (0.94 + 0.12 * lat), red * (0.18 + 0.72 * uRubor) * (0.25 + 0.75 * smoothstep(1.4, 4.2, length(vO)))); c = mix(c, vec3(1.05, 0.10, 0.06) * (0.35 + 0.8 * dot(c, vec3(0.35))), (0.20 + 0.42 * smoothstep(1.0, 5.5, length(vO))) * uRubor * smoothstep(0.20, 0.70, gr + 0.10 * lat));
        c = mix(c, pi * 0.85, 0.75 * smoothstep(4.6, 7.6, length(vO))); gl_FragColor = vec4(revela(c), 1.0); }` }));
  m.frustumCulled = false; m.name = 'la piel y la cara'; m.renderOrder = 6;
  return { malla: m, actualiza(v) { const d = PIEL - v.s; m.visible = d < 60; u.uM.value = suave(0, 1, v.sonrisa); u.uClara.value = suave(16, 7.6, d); } };
}
