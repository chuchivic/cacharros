// Lo que no se mueve: tu glóbulo rojo, con dos asas de cuerda y su pitorro de flotador. Se vuelve rojo vivo en los pulmones, como los demás.
import * as THREE from 'three';
import { material, U } from './mundo.js';
import { Obra, solido } from './obra.js';
import { globulo, CARNE } from './sangre.js';

export function asiento() {
  const G = new THREE.Group(), PI = Math.PI, R = 0.95, Y = 0.24, u = { uApr: { value: 0 }, uIncl: { value: new THREE.Vector2() } };
  const m = new THREE.Mesh(globulo(64, 16).scale(R, R, R), material({ propios: u,
    vert: 'uniform float uApr, uFase; uniform vec2 uIncl; varying vec3 vP, vN, vL; void main(){ vec3 p = position; float r = length(p.xz), b = 0.5 + 0.5 * cos(6.28318 * (uFase - 0.12)); p.y *= 1.0 + 0.07 * b * smoothstep(0.3, 0.8, r); p.xz *= 1.0 - 0.025 * b - 0.05 * uApr; p.y += 0.045 * dot(uIncl, vec2(p.x, -p.z)) * smoothstep(0.2, 0.9, r); vL = p; vec4 q = modelMatrix * vec4(p, 1.0); vP = q.xyz; vN = normal; gl_Position = projectionMatrix * viewMatrix * q; }',
    frag: CARNE + /* glsl */`varying vec3 vP, vN, vL; void main(){ vec3 n = normalize(vN), v = normalize(vP - cameraPosition); float r = length(vL.xz), hoyo = smoothstep(0.62, 0.10, r) * step(0.0, vL.y), g = texture2D(tRuido, vL.xz * 0.35).r; vec3 c = gelatina(n, v, uAqui.x, uLuz, late(0.0)); c = mix(c, c * vec3(0.62, 0.52, 0.55), hoyo * 0.55); c *= 0.90 + 0.22 * g; c += detras(uAqui.x) * 0.16 * smoothstep(0.55, 0.85, r) * (0.85 + 0.15 * late(0.0));
      float ad = (0.0 - uAdr) / 15.0; c += vec3(1.3, 0.6, 0.1) * exp(-ad * ad) * 0.28; gl_FragColor = vec4(revela(c), 1.0); }` }));
  m.position.y = Y; m.name = 'asiento'; m.renderOrder = 0; G.add(m);
  const o = new Obra(), ORO = 0xf2b544, CREMA = 0xfff0d8; for (const l of [-1, 1]) { o.pon(new THREE.TorusGeometry(0.15, 0.017, 8, 22, PI), { en: [l * 0.80, Y + 0.315, -0.12], giro: [0, PI / 2, 0], color: ORO }); for (const z of [-0.27, 0.03]) o.bola(0.033, { en: [l * 0.80, Y + 0.325, z], escala: [1, 0.7, 1], color: CREMA }, 12); }
  o.tubo(0.030, 0.038, 0.05, { en: [0.36, Y + 0.375, -0.66], giro: [-0.25, 0, -0.12], color: CREMA }, 18).tubo(0.022, 0.022, 0.04, { en: [0.365, Y + 0.41, -0.67], giro: [-0.25, 0, -0.12], color: ORO }, 16).pon(new THREE.TorusGeometry(0.040, 0.007, 6, 20).rotateX(PI / 2), { en: [0.36, Y + 0.358, -0.655], color: ORO });
  const a = new THREE.Mesh(o.geometria(), solido({ brillo: 0.35 })); a.name = 'asas'; a.renderOrder = 0; G.add(a);
  return { grupo: G, actualiza(v) { u.uApr.value = v.tr.en('cap', v.s); u.uIncl.value.set(v.lx, v.ly); } };
}
