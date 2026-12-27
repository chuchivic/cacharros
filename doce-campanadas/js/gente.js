// La gente: los que comen uvas en balcones, salón y azotea; la multitud de la plaza; y la familia, que se ve de cerca.
// Colores especiales en aCol.a: -1 piel, -2 pelo (los elige el ejemplar). Partes: 1, brazo que va a la boca; 2, brazo que saluda.
import * as THREE from 'three';
import { Obra, solido, serie } from './obra.js';
import { azar } from './ritmo.js';

const ROPA = [0xc8323c, 0x2f6fb5, 0xe2a22e, 0x3f8f5d, 0x7a4a9c, 0xe8e0d2, 0xd8567a, 0x2f8f93, 0x34384a, 0xe06a2c];
const PIEL = `if (vC.a < -1.5) { float z = fract(aTinte.w * 7.3); vC.rgb = z < 0.55 ? vec3(0.035, 0.020, 0.014) : z < 0.8 ? vec3(0.18, 0.075, 0.025) : vec3(0.42, 0.40, 0.40); vC.a = 0.0; }
  else if (vC.a < -0.5) { vC.rgb = mix(vec3(0.72, 0.38, 0.24), vec3(0.20, 0.085, 0.045), smoothstep(0.6, 1.0, fract(aTinte.w * 3.7))); vC.a = 0.0; }`;

function persona() { // de pie, mirando a +Z
  const o = new Obra(), n = { emite: -1 };
  o.pon(new THREE.CylinderGeometry(0.135, 0.10, 0.86, 6, 1, true), { en: [0, 0.43, 0], escala: [1.15, 1, 0.8], color: 0x23263a });
  o.pon(new THREE.CylinderGeometry(0.19, 0.165, 0.64, 8), { en: [0, 1.13, 0], escala: [1.08, 1, 0.72] });
  o.pon(new THREE.SphereGeometry(0.19, 8, 2, 0, 6.3, 0, 1.57), { en: [0, 1.42, 0], escala: [1.08, 0.42, 0.72] });
  o.tubo(0.05, 0.055, 0.12, { en: [0, 1.51, 0], ...n }, 7);
  o.pon(new THREE.SphereGeometry(0.108, 9, 6), { en: [0, 1.64, 0.01], escala: [0.9, 1.12, 1], ...n });
  o.pon(new THREE.SphereGeometry(0.120, 8, 4, 0, 6.3, 0, 1.75), { en: [0, 1.665, -0.018], escala: [0.95, 1.08, 1.02], giro: [-0.35, 0, 0], emite: -2 });
  for (const l of [-1, 1]) o.caja(0.024, 0.030, 0.012, { en: [l * 0.038, 1.655, 0.108], color: 0x0c0c12 });
  o.caja(0.055, 0.018, 0.02, { en: [0, 1.587, 0.10], color: 0x7a1c1c });
  o.tubo(0, 0.062, 0.18, { en: [0.02, 1.84, -0.01], giro: [-0.12, 0, -0.12], color: 0xffc83a, emite: 0.12 }, 7);
  const brazo = (l, codo, mano, parte) => o.barra([l * 0.205, 1.38, 0], codo, 0.05, { parte }, 5).barra(codo, mano, 0.042, { parte }, 5).bola(0.05, { en: mano, parte, ...n }, 5);
  brazo(-1, [-0.27, 1.16, 0.13], [-0.075, 1.50, 0.17], 1); o.bola(0.026, { en: [-0.045, 1.55, 0.18], color: 0x9bd23c, parte: 1 }, 6);
  brazo(1, [0.30, 1.62, 0.04], [0.26, 1.90, 0.10], 2); return o.geometria();
}
const ANIMA = `{ float f = aTinte.w * 6.283, t = uT * (2.6 + fract(aTinte.w * 5.1)) + f * 3.0;
  if (aParte > 0.5 && aParte < 1.5) { float a = 0.95 * smoothstep(-0.2, 0.9, sin(t)), c = cos(a), s = sin(a); vec3 h = vec3(-0.205, 1.38, 0.0); p -= h; p.yz = vec2(c * p.y - s * p.z, s * p.y + c * p.z); p += h; n.yz = vec2(c * n.y - s * n.z, s * n.y + c * n.z); }
  if (aParte > 1.5) { float a = 0.30 * sin(t * 1.7) - 0.1 - 2.3 * step(0.55, fract(aTinte.w * 9.7)), c = cos(a), s = sin(a); vec3 h = vec3(0.205, 1.38, 0.0); p -= h; p.xy = vec2(c * p.x - s * p.y, s * p.x + c * p.y); p += h; n.xy = vec2(c * n.x - s * n.y, s * n.x + c * n.y); }
  p.y += 0.035 * abs(sin(t * 0.9)) * step(0.9, p.y); ${PIEL} }`;
/** lista: { m, w, tinte }. luzDe: GLSL de la luz del sitio. */
export function gente(nombre, lista, luzDe = 'L += vec3(0.62, 0.38, 0.20) * enc;') {
  lista.forEach((e, i) => { e.w ??= 0.01 + 0.98 * azar(i * 7 + nombre.length * 131); e.tinte ??= ROPA[Math.floor(azar(i * 3 + 11) * ROPA.length)]; }); return serie(nombre, persona(), solido({ tinte: true, antes: ANIMA, luzDe }), lista);
}

/** La multitud: pocos triángulos por cabeza. */
export function multitud(lista) {
  const o = new Obra(); o.pon(new THREE.CylinderGeometry(0.13, 0.09, 0.80, 3, 1, true), { en: [0, 0.42, 0], color: 0x1c1f30 }).pon(new THREE.CylinderGeometry(0.13, 0.20, 0.72, 5, 1, true), { en: [0, 1.16, 0], escala: [1.2, 1, 0.8] }).pon(new THREE.SphereGeometry(0.125, 5, 3), { en: [0, 1.62, 0], escala: [0.9, 1.15, 1], emite: -1 }).pon(new THREE.ConeGeometry(0.115, 0.16, 4, 1, true), { en: [0, 1.75, -0.02], emite: -2 });
  lista.forEach((e, i) => { e.w = 0.01 + 0.98 * azar(i * 5 + 3); e.tinte ??= ROPA[Math.floor(azar(i * 3 + 77) * ROPA.length)]; });
  return serie('multitud', o.geometria(), solido({ tinte: true, luzDe: 'L += vec3(0.55, 0.34, 0.22) * enc * (0.35 + 0.65 * smoothstep(0.6, 1.7, vW.y));', antes: `{ float t = uT * (2.4 + 1.2 * fract(aTinte.w * 5.1)) + aTinte.w * 40.0; p.y += 0.09 * abs(sin(t)); p.x += 0.05 * sin(t * 0.7) * p.y; ${PIEL} }` }), lista);
}

/** Alguien de la familia, sentado y con la copa en alto. Mira a +Z y el suelo está en y = 0. Partes: k + 0,1 el cuerpo; k + 0,2 el brazo de la copa. */
export function pariente(o, k, { piel = 0xe0a783, pelo = 0x2a1a12, ropa = 0xb23040, melena = 0, gorro = 0, bigote = false, gafas = false, alto = 1, calvo = false }) {
  const c = { parte: k + 0.1 }, b = { parte: k + 0.2 }, y = (v) => v * alto, H = y(1.24);
  o.blanda(0.40, 0.56, 0.24, 0.10, { en: [0, y(0.76), 0], color: ropa, ...c }, 3).blanda(0.38, 0.16, 0.44, 0.06, { en: [0, y(0.47), 0.14], color: 0x23263a, ...c }, 1).tubo(0.045, 0.055, 0.12, { en: [0, y(1.08), 0], color: piel, ...c }, 10);
  o.pon(new THREE.SphereGeometry(0.105, 20, 16), { en: [0, H, 0.01], escala: [0.88, 1.14, 0.98], color: piel, ...c }).bola(0.017, { en: [0, H - 0.008, 0.112], color: piel, ...c }, 8);
  if (calvo) o.pon(new THREE.SphereGeometry(0.110, 16, 6, 0, 6.3, 1.25, 0.75), { en: [0, H + 0.02, -0.02], escala: [0.93, 1.05, 0.96], giro: [-0.30, 0, 0], color: pelo, ...c });
  else o.pon(new THREE.SphereGeometry(0.115, 18, 10, 0, 6.3, 0, 1.7), { en: [0, H + 0.022, -0.014], escala: [0.92, 1.10, 1.0], giro: [-0.42, 0, 0], color: pelo, ...c });
  if (melena) o.blanda(0.215, melena, 0.10, 0.045, { en: [0, H - melena * 0.38, -0.065], color: pelo, ...c }, 2);
  for (const l of [-1, 1]) {
    o.bola(0.0165, { en: [l * 0.036, H + 0.018, 0.088], color: 0xfafafa, ...c }, 8).bola(0.0095, { en: [l * 0.035, H + 0.018, 0.0985], color: 0x17110e, ...c }, 8).barra([l * 0.054, H + 0.054, 0.084], [l * 0.022, H + 0.058, 0.096], 0.0044, { color: pelo, ...c }, 5).bola(0.020, { en: [l * 0.094, H, 0], escala: [0.5, 1.2, 0.8], color: piel, ...c }, 8);
    if (gafas) o.pon(new THREE.TorusGeometry(0.023, 0.0028, 5, 16), { en: [l * 0.036, H + 0.017, 0.108], color: 0x2a2320, ...c });
  }
  o.pon(new THREE.TorusGeometry(0.040, 0.0085, 6, 14, 2.1), { en: [0, H - 0.018, 0.101], giro: [0.22, 0, Math.PI + 0.52], color: 0x9c2430, ...c }); if (bigote) o.blanda(0.07, 0.016, 0.02, 0.007, { en: [0, H - 0.030, 0.108], color: pelo, ...c }, 1);
  if (gorro) o.tubo(0, 0.072, 0.20, { en: [0.015, H + 0.20, -0.02], giro: [-0.15, 0, -0.15], color: gorro, emite: 0.12, ...c }, 14).bola(0.022, { en: [0.030, H + 0.30, -0.035], color: 0xfff4d8, emite: 0.2, ...c }, 8);
  const brazo = (S, C, M, q) => o.bola(0.068, { en: S, color: ropa, ...q }, 10).barra(S, C, 0.052, { color: ropa, ...q }, 10).bola(0.052, { en: C, color: ropa, ...q }, 10).barra(C, M, 0.040, { color: ropa, ...q }, 10).bola(0.047, { en: M, color: piel, ...q }, 10);
  const M = [-0.13, y(1.00), 0.42]; brazo([-0.20, y(0.98), 0], [-0.27, y(0.80), 0.20], M, b); brazo([0.20, y(0.98), 0], [0.27, y(0.80), 0.16], [0.13, y(0.79), 0.36], c);
  const z = M[2] + 0.03; return o.barra([M[0], M[1] - 0.06, z], [M[0], M[1] + 0.05, z], 0.005, { color: 0xdfe8ee, ...b }, 6).tubo(0.026, 0.013, 0.13, { en: [M[0], M[1] + 0.115, z], color: 0xffc85a, emite: 0.42, ...b }, 12).tubo(0.030, 0.027, 0.035, { en: [M[0], M[1] + 0.197, z], color: 0xdfe8f0, emite: 0.12, ...b }, 12);
}
/** p, ya en coordenadas de la mesa. uBrindis, de 0 a 1: las copas suben y se juntan hacia el centro. */
export const ANIMA_FAMILIA = `if (aParte > 0.5) { float k = floor(aParte), f = aParte - k, t = uT * (0.9 + 0.13 * mod(k, 4.0)) + k * 2.1, e = smoothstep(0.5, 1.2, p.y); p.x += 0.012 * sin(t) * e; p.y += 0.006 * sin(t * 1.7) * e;
  if (f > 0.15) { float g = smoothstep(0.80, 1.05, p.y); p.y += uBrindis * 0.16 * g; p.xz -= normalize(vec2(p.x, p.z + 1.75) + 0.0001) * uBrindis * 0.10 * g; } }`;
