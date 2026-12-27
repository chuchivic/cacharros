// Lo que no se mueve: tu sillón, la alfombra, la lámpara, el café (que sigue humeando) y el gato, que no se entera de nada.
import * as THREE from 'three';
import { material } from './mundo.js';
import { Obra, solido } from './obra.js';
import { gato } from './casa.js';

const TELA = 0xe39a24, MADERA = 0x5a3a24, CORAL = 0xf2502e;
export function sillon() {
  const G = new THREE.Group(), o = new Obra(), PI = Math.PI;
  o.pon(new THREE.CylinderGeometry(1.02, 1.02, 0.022, 56), { en: [0, 0.012, 0], color: 0xf6ead2 }); for (const [r, c] of [[0.93, CORAL], [0.80, 0xf6ead2], [0.66, 0x1f7f8c], [0.50, 0xf6ead2]]) o.pon(new THREE.CircleGeometry(r, 56).rotateX(-PI / 2), { en: [0, 0.024 + (1 - r) * 0.004, 0], color: c });
  o.blanda(0.62, 0.20, 0.62, 0.075, { en: [0, 0.35, 0.02], color: TELA }, 3).blanda(0.84, 0.20, 0.74, 0.06, { en: [0, 0.20, 0.06], color: TELA }, 2).blanda(0.70, 0.80, 0.20, 0.09, { en: [0, 0.78, 0.38], giro: [0.16, 0, 0], color: TELA }, 3); for (const l of [-1, 1]) { o.blanda(0.17, 0.46, 0.76, 0.075, { en: [l * 0.42, 0.40, 0.05], color: TELA }, 3).blanda(0.15, 0.36, 0.20, 0.07, { en: [l * 0.33, 0.95, 0.36], giro: [0.16, l * 0.35, 0], color: TELA }, 2); for (const z of [-0.24, 0.36]) o.tubo(0.028, 0.018, 0.10, { en: [l * 0.36, 0.06, z], color: MADERA }, 10); }
  // mesita con el café, a la derecha
  o.tubo(0.19, 0.19, 0.025, { en: [0.76, 0.56, -0.18], color: MADERA }, 28).tubo(0.02, 0.02, 0.52, { en: [0.76, 0.29, -0.18], color: MADERA }, 10).tubo(0.12, 0.14, 0.02, { en: [0.76, 0.035, -0.18], color: MADERA }, 20); o.tubo(0.075, 0.055, 0.012, { en: [0.74, 0.581, -0.20], color: 0xffffff }, 24).pon(new THREE.CylinderGeometry(0.044, 0.034, 0.075, 24, 1, true), { en: [0.74, 0.625, -0.20], color: CORAL }).pon(new THREE.CylinderGeometry(0.034, 0.044, 0.075, 24, 1, true).rotateX(PI).scale(-0.93, 1, 0.93), { en: [0.74, 0.625, -0.20], color: 0xffffff }).pon(new THREE.CircleGeometry(0.040, 24).rotateX(-PI / 2), { en: [0.74, 0.652, -0.20], color: 0x2a1408 }).pon(new THREE.TorusGeometry(0.022, 0.006, 8, 18), { en: [0.79, 0.625, -0.20], color: CORAL });
  // lámpara de pie, detrás a la izquierda
  o.tubo(0.13, 0.15, 0.025, { en: [-0.70, 0.035, 0.42], color: 0x20262a }, 20).barra([-0.70, 0.04, 0.42], [-0.70, 1.52, 0.42], 0.012, { color: 0x20262a }).pon(new THREE.CylinderGeometry(0.13, 0.22, 0.26, 28, 1, true), { en: [-0.70, 1.56, 0.42], color: 0xffe2ae, emite: 0.35 });
  gato(o, -0.22, 0.026, -0.70, -0.25, 0xe08a3c);
  const m = new THREE.Mesh(o.geometria(), solido({ side: THREE.DoubleSide, brillo: 0.10, luzDe: 'sol = 1.0 - 0.75 * uDentro; amb = mix(1.0, 0.75, uDentro); suma = vec3(0.34, 0.28, 0.20) * uDentro;' })); m.name = 'sillón'; m.renderOrder = 1; G.add(m);
  const h = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 0.34), material({ transparent: true, depthWrite: false, side: THREE.DoubleSide, vert: 'varying vec2 vU; void main(){ vU = uv; vec4 q = viewMatrix * modelMatrix * vec4(0.0, position.y, 0.0, 1.0); q.x += position.x; gl_Position = projectionMatrix * q; }', frag: 'varying vec2 vU; void main(){ float x = vU.x - 0.5 + 0.16 * sin(vU.y * 9.0 - uT * 1.6) * vU.y, n = texture2D(tRuido, vec2(vU.x * 0.3 + 0.2, vU.y * 0.35 - uT * 0.09)).r; float a = smoothstep(0.05 + 0.22 * vU.y, 0.0, abs(x)) * smoothstep(0.0, 0.12, vU.y) * smoothstep(1.0, 0.35, vU.y) * smoothstep(0.30, 0.62, n); gl_FragColor = vec4(1.0, 0.98, 0.95, a * 0.55); }' })); h.position.set(0.74, 0.82, -0.20); h.renderOrder = 128; h.name = 'vaho'; G.add(h);
  return { grupo: G };
}
