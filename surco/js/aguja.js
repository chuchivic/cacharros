// En lo que se va montado: el asiento sobre la varilla, el diamante, las zapatillas de casa y, encima y detrás, la cápsula y el brazo.
// El asiento no se mueve nunca respecto a la vista. Lo que bota con los graves es el diamante y las zapatillas.
import * as THREE from 'three';
import { Obra, solido } from './obra.js'; import { material } from './mundo.js';

const CUERO = 0xc4452a, METAL = 0xc9b48f, NEGRO = 0x1c1a1f, ORO = 0xd9a441, CUADRO = [0x9c2f2a, 0x243b53, 0xe6c98f];

function asiento() {
  const o = new Obra(); o.blanda(0.40, 0.11, 0.40, 0.05, { en: [0, 0.42, 0.04], color: CUERO }, 4).blanda(0.38, 0.30, 0.08, 0.038, { en: [0, 0.64, 0.27], giro: [0.14, 0, 0], color: CUERO }, 3).tubo(0.2, 0.17, 0.035, { en: [0, 0.35, 0.04], color: ORO }, 24);
  for (let i = 0; i < 5; i++) o.bola(0.011, { en: [-0.13 + i * 0.065, 0.47, -0.162], color: ORO, emite: 0.05 }, 8);
  o.tubo(0.03, 0.035, 0.12, { en: [0, 0.29, 0.04], color: METAL }).barra([0, 0.17, -1.28], [0, 0.24, 0.1], 0.026, { color: METAL }, 14).barra([0, 0.24, 0.1], [0, 1.05, 2.2], 0.03, { color: METAL }, 14); // la varilla
  o.barra([-0.27, 0.205, -0.73], [0.27, 0.205, -0.73], 0.014, { color: ORO }, 10); return o; // el reposapiés
}
function brazo() { // cápsula detrás y portacápsulas por encima: un alero que no estorba al mirar al frente
  const o = new Obra(); o.blanda(1.5, 1.25, 2.0, 0.12, { en: [0, 1.95, 3.2], color: NEGRO }, 2).blanda(1.2, 0.5, 0.9, 0.08, { en: [0, 1.45, 2.3], color: 0xb5341f }, 2).blanda(1.9, 0.14, 4.2, 0.05, { en: [0, 2.95, 1.7], color: 0x2a282e }, 2);
  for (const x of [-0.45, 0.45]) o.tubo(0.13, 0.13, 0.1, { en: [x, 2.86, 1.2], color: METAL }, 16).tubo(0.05, 0.05, 0.45, { en: [x, 2.7, 1.2], color: METAL }, 12); // tornillos vistos desde abajo
  o.barra([0.95, 2.95, 0.6], [1.6, 3.15, -0.1], 0.05, { color: METAL }, 10); for (const [x, c] of [[-0.45, 0xe33b2e], [-0.15, 0xf2ead8], [0.15, 0x3fa35b], [0.45, 0x3a6fc4]]) o.barra([x, 2.2, 4.1], [x * 0.6, 2.85, 5.2], 0.035, { color: c }, 8); // los cuatro cables
  let a = [0, 2.95, 3.6]; for (const b of [[0.6, 3.6, 7], [6, 7.5, 22], [22, 15, 60], [60, 24, 150]]) { o.barra(a, b, 0.55, { color: METAL }, 16).bola(0.56, { en: b, color: METAL }, 14); a = b; } return o;
}
function zapatilla(l) {
  const o = new Obra(), tela = (v) => { const a = Math.floor(v.x * 38 + 40) % 2, b = Math.floor(v.z * 38 + 40) % 2; return CUADRO[a + b]; };
  o.pon(new THREE.SphereGeometry(1, 20, 12), { en: [l * 0.14, 0.275, -0.80], escala: [0.060, 0.055, 0.115], tono: (v) => tela(v.clone().multiplyScalar(0.09)) }).pon(new THREE.SphereGeometry(1, 18, 10), { en: [l * 0.14, 0.245, -0.73], escala: [0.058, 0.024, 0.18], color: 0xe9dcc3 }).bola(0.024, { en: [l * 0.14, 0.338, -0.84], color: 0xf2ead8 }, 10);
  const p = (v) => (Math.floor(v.y * 9 + 20) % 2 ? 0xdfe8ee : 0x7d9cbc); o.pon(new THREE.CylinderGeometry(0.056, 0.047, 0.36, 16, 10), { en: [l * 0.135, 0.425, -0.555], giro: [0.72, 0, 0], tono: (v) => p(v.clone().multiplyScalar(3)) }).bola(0.066, { en: [l * 0.135, 0.545, -0.43], color: 0x9fb8cf }, 14).pon(new THREE.CylinderGeometry(0.076, 0.064, 0.44, 16, 10), { en: [l * 0.125, 0.54, -0.21], giro: [Math.PI / 2, 0, 0], tono: (v) => p(v.clone().multiplyScalar(3)) }); return o;
}
function punta() { const o = new Obra(); o.blanda(0.07, 0.09, 0.08, 0.02, { en: [0, 0.17, -1.26], color: METAL }, 2).tubo(0.028, 0.02, 0.07, { en: [0, 0.10, -1.26], color: ORO }, 12); return o; }

export class Aguja {
  constructor() {
    this.grupo = new THREE.Group(); const m = solido({ brillo: 0.6 }), pon = (g, n) => { const x = new THREE.Mesh(g, m); x.name = n; x.frustumCulled = false; this.grupo.add(x); return x; };
    pon(asiento().geometria(), 'asiento'); pon(brazo().geometria(), 'brazo'); this.pies = [-1, 1].map((l) => pon(zapatilla(l).geometria(), 'zapatilla')); this.punta = pon(punta().geometria(), 'punta');
    // el diamante, y la pelusa que va recogiendo, como todas las agujas
    this.diam = new THREE.Mesh(new THREE.ConeGeometry(0.036, 0.075, 8).rotateX(Math.PI), material({ vert: 'varying vec3 vN, vW; void main(){ vec4 q = modelMatrix * vec4(position, 1.0); vW = q.xyz; vN = normal; gl_Position = projectionMatrix * viewMatrix * q; }', frag: 'varying vec3 vN, vW; void main(){ vec3 n = normalize(cross(dFdx(vW), dFdy(vW))), v = normalize(vW - cameraPosition), r = reflect(v, n); gl_FragColor = vec4(revela(sala(normalize(vec3(r.x, abs(r.y), r.z)), 1.0) * 1.6 + vec3(0.25, 0.32, 0.42)), 1.0); }' })); this.diam.position.set(0, 0.035, -1.26); this.punta.add(this.diam);
    this.ovillo = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 3), material({ transparent: true, vert: 'varying vec3 vN, vP; void main(){ vP = position; vN = mat3(modelMatrix) * normal; gl_Position = projectionMatrix * modelViewMatrix * vec4(position * (1.0 + 0.12 * sin(position.x * 9.0) * sin(position.y * 11.0 + position.z * 7.0)), 1.0); }', frag: 'varying vec3 vN, vP; void main(){ float a = texture2D(tRuido, vP.xy * 0.8 + vP.z * 0.3).r, b = texture2D(tRuido, vP.zy * 1.7).g; if (a * 0.6 + b * 0.5 < 0.42) discard; vec3 n = normalize(vN); gl_FragColor = vec4(revela(mix(vec3(0.2, 0.18, 0.2), vec3(0.7, 0.6, 0.52), b) * (AMB + SOLC * 0.45 * max(dot(n, uSol), 0.0))), 1.0); }' })); this.ovillo.position.set(0, 0.1, -1.26); this.ovillo.visible = false; this.ovillo.frustumCulled = false; this.punta.add(this.ovillo);
    this.lleva = 0; this.bota = 0; this.vb = 0;
  }
  recoge() { this.lleva = Math.min(0.17, this.lleva + 0.045); } suelta() { this.lleva = 0; }
  /** alza: cuánto sube el fondo bajo el diamante respecto a la persona (m) */
  actualiza(dt, t, alza, vuela) {
    this.punta.position.y += (Math.max(vuela ? -0.06 : -0.2, Math.min(0.3, vuela ? -0.06 : alza)) - this.punta.position.y) * Math.min(1, dt * 40);
    this.vb += ((vuela ? 0.09 : alza * 0.35) - this.bota) * 420 * dt - this.vb * 16 * dt; this.bota = Math.max(-0.06, Math.min(0.13, this.bota + this.vb * dt)); this.pies.forEach((p, i) => { p.position.y = this.bota + (vuela ? 0.025 * Math.sin(t * 9 + i * 3) : 0); p.position.z = vuela ? 0.02 * Math.cos(t * 9 + i * 3) : 0; });
    const k = this.ovillo.scale.x + (this.lleva - this.ovillo.scale.x) * Math.min(1, dt * 9); this.ovillo.scale.setScalar(Math.max(0.0001, k)); this.ovillo.visible = k > 0.01; this.ovillo.rotation.x -= dt * 5 * (k > 0.01 ? 1 : 0);
  }
}
