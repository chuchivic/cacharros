// La forma de lo quieto: la ventanilla por dentro y el vestíbulo de la estación. Al cambiar algo hay que repetir hornear.mjs.
import * as THREE from 'three';
import { DE } from '../js/mundo.js';
import { Obra } from './obra.mjs';
import { MOSTRADOR as M, HUECO, PARED, LAMPARA, ESTANTE as E, PERCHA, enEstante } from '../js/medidas.js';

const P = Math.PI, VERDE = 0x1f4a44, VERDE2 = 0x173a36, NOGAL = 0x7a4a28, ROBLE = 0xa86f3c, LATON = 0xc9983e, CREMA = 0xe9dcbf;
/** Caja troceada, para que la luz horneada tenga dónde apoyarse. */
const trozos = (o, x0, x1, y0, y1, z0, z1, paso, op) => { const w = x1 - x0, h = y1 - y0, d = z1 - z0, n = (l) => Math.max(1, Math.round(l / paso)); return o.pon(new THREE.BoxGeometry(w, h, d, n(w), n(h), n(d)), { ...op, en: [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2] }); };

export function puesto() {
  const o = new Obra(), madera = (color) => ({ color, de: DE.madera }), muro = (color) => ({ color, de: DE.muro });
  // el mostrador, con su tapete de fieltro
  trozos(o, -M.x, M.x, M.y - 0.035, M.y, M.z0, M.z1, 0.035, madera(ROBLE)); trozos(o, -M.x + 0.02, M.x - 0.02, 0, M.y - 0.035, M.z0 + 0.05, M.z1 - 0.03, 0.12, madera(NOGAL));
  trozos(o, -M.x, M.x, M.y - 0.045, M.y + 0.012, M.z1, M.z1 + 0.014, 0.035, madera(NOGAL)); for (const s of [-1, 1]) trozos(o, s * M.x - 0.007, s * M.x + 0.007, M.y - 0.045, M.y + 0.012, PARED + 0.03, M.z1 + 0.014, 0.035, madera(NOGAL));
  trozos(o, -0.21, 0.21, M.y, M.y + 0.0012, -0.70, -0.42, 0.03, { color: 0x2f6d5a, de: DE.tela }); for (const [x0, x1, z0, z1] of [[-0.214, 0.214, -0.704, -0.70], [-0.214, 0.214, -0.42, -0.416], [-0.214, -0.21, -0.70, -0.42], [0.21, 0.214, -0.70, -0.42]]) trozos(o, x0, x1, M.y, M.y + 0.0016, z0, z1, 0.05, { color: LATON, de: DE.metal });
  // la pared de la ventanilla: zócalo, marco y dintel
  for (const s of [-1, 1]) { trozos(o, s > 0 ? HUECO.x : -1.3, s > 0 ? 1.3 : -HUECO.x, 0, 1.0, PARED - 0.03, PARED + 0.03, 0.08, madera(NOGAL)); trozos(o, s > 0 ? HUECO.x : -1.3, s > 0 ? 1.3 : -HUECO.x, 1.0, 2.5, PARED - 0.03, PARED + 0.03, 0.08, muro(VERDE)); trozos(o, s * HUECO.x - 0.025, s * HUECO.x + 0.025, HUECO.y0, HUECO.y1 + 0.025, PARED - 0.045, PARED + 0.045, 0.06, madera(NOGAL)); }
  trozos(o, -HUECO.x, HUECO.x, HUECO.y1, 2.5, PARED - 0.03, PARED + 0.03, 0.08, muro(VERDE)); trozos(o, -HUECO.x - 0.025, HUECO.x + 0.025, HUECO.y1 - 0.025, HUECO.y1 + 0.025, PARED - 0.045, PARED + 0.045, 0.06, madera(NOGAL));
  // lo demás del cuarto
  for (const s of [-1, 1]) { trozos(o, s > 0 ? 1.3 : -1.36, s > 0 ? 1.36 : -1.3, 0, 1.0, PARED, 1.5, 0.12, madera(NOGAL)); trozos(o, s > 0 ? 1.3 : -1.36, s > 0 ? 1.36 : -1.3, 1.0, 2.5, PARED, 1.5, 0.12, muro(VERDE)); }
  trozos(o, -1.3, 1.3, 0, 2.5, 1.5, 1.56, 0.14, muro(VERDE2)); trozos(o, -1.36, 1.36, 2.5, 2.56, PARED, 1.56, 0.14, muro(0xcabfa6)); trozos(o, -1.36, 1.36, -0.03, 0, PARED - 0.03, 1.56, 0.1, madera(0x4b2f1c));
  trozos(o, -0.42, 0.42, 0, 2.05, 1.47, 1.5, 0.12, madera(NOGAL)); o.bola(0.028, { en: [0.34, 1.0, 1.45], color: LATON, de: DE.metal }, 14);
  // las dos estanterías
  for (const lado of [-1, 1]) {
    const B = new Obra(), t = (...a) => trozos(B, ...a); for (const y of [...E.baldas, E.alto]) { t(-E.medio, E.medio, y - E.grueso, y, -E.fondo, E.fondo, 0.05, madera(ROBLE)); if (y < E.alto) t(-E.medio, E.medio, y - E.grueso - 0.004, y + 0.010, E.fondo - 0.008, E.fondo + 0.0015, 0.05, madera(NOGAL)); }
    for (const u of [-1, 1]) t(u * (E.medio + 0.009) - 0.009, u * (E.medio + 0.009) + 0.009, 0, E.alto + 0.01, -E.fondo, E.fondo, 0.05, madera(NOGAL)); t(-E.medio - 0.018, E.medio + 0.018, 0, E.alto + 0.01, -E.fondo - 0.016, -E.fondo, 0.05, madera(0x5f3a20));
    t(-E.medio, E.medio, 0, E.baldas[0] - E.grueso, E.fondo - 0.016, E.fondo - 0.004, 0.08, madera(NOGAL)); for (const u of [-0.155, 0.155]) { t(u - 0.135, u + 0.135, 0.08, 0.54, E.fondo - 0.004, E.fondo + 0.002, 0.08, madera(ROBLE)); B.bola(0.013, { en: [u, 0.47, E.fondo + 0.012], color: LATON, de: DE.metal }, 10); }
    const { p, yaw } = enEstante(lado, 0, 0), g = B.geometria(), G = new THREE.BufferGeometry(); for (const k of ['position', 'normal']) G.setAttribute(k, g.attributes[k]); G.setIndex(g.index);
    const b = o.p.length / 3; o.pon(G, { en: p, giro: [0, yaw, 0] }); o.c.splice(b * 4, B.c.length, ...B.c); o.d.splice(b, B.d.length, ...B.d);
  }
  // la percha del paraguas, en el canto de la estantería de la derecha
  o.barra([PERCHA[0] - 0.035, PERCHA[1] + 0.035, PERCHA[2] - 0.065], [PERCHA[0], PERCHA[1] + 0.028, PERCHA[2]], 0.005, { color: LATON, de: DE.metal }).barra([PERCHA[0], PERCHA[1] + 0.028, PERCHA[2]], [PERCHA[0] + 0.004, PERCHA[1] + 0.045, PERCHA[2] + 0.02], 0.005, { color: LATON, de: DE.metal }).bola(0.008, { en: [PERCHA[0] + 0.004, PERCHA[1] + 0.047, PERCHA[2] + 0.021], color: LATON, de: DE.metal }, 10);
  // la lámpara
  const [x, y, z] = LAMPARA; o.barra([x, 2.5, z], [x, y + 0.13, z], 0.004, { color: 0x1b1512 }).torno([[0.03, 0.13], [0.045, 0.11], [0.06, 0.09], [0.17, 0.0], [0.172, -0.004]], { en: [x, y + 0.012, z], color: 0x1d5b4e, de: DE.esmalte }, 36).torno([[0.17, 0.0], [0.058, 0.086], [0.0, 0.10]], { en: [x, y + 0.010, z], color: 0xfff0d0, emite: 0.75 }, 36).bola(0.034, { en: [x, y + 0.04, z], color: 0xffe2a8, emite: 2.2 }, 16);
  trozos(o, -1.06, -0.76, 1.32, 1.72, PARED + 0.03, PARED + 0.036, 0.1, { color: CREMA }); trozos(o, -1.06, -0.76, 1.60, 1.72, PARED + 0.036, PARED + 0.040, 0.1, { color: 0xb5402c }); for (let i = 0; i < 28; i++) o.caja(0.018, 0.012, 0.001, { en: [-1.03 + (i % 7) * 0.040, 1.565 - Math.floor(i / 7) * 0.052, PARED + 0.0368], color: i % 7 > 4 ? 0xb5402c : 0x5a4a3a });
  return o;
}

export function vestibulo() {
  const o = new Obra(), muro = (color) => ({ color, de: DE.muro });
  trozos(o, -8, 8, -0.05, 0, -9.5, PARED - 0.03, 0.5, { color: 0xb8ab92, de: DE.baldosa }); trozos(o, -8, 8, 0, 6, -9.6, -9.5, 0.5, { color: 0xb9ad94, de: DE.ventana });
  for (const s of [-1, 1]) { trozos(o, s > 0 ? 8 : -8.1, s > 0 ? 8.1 : -8, 0, 6, -9.5, PARED, 0.6, muro(0xb9ad94)); trozos(o, s > 0 ? 7.9 : -8, s > 0 ? 8 : -7.9, 0, 1.2, -9.5, PARED, 0.6, muro(0x3f5b52)); for (const z of [-3.6, -6.6]) { o.tubo(0.20, 0.23, 4.6, { en: [s * 3.4, 2.5, z], color: 0x3c5a52, de: DE.esmalte }, 20).tubo(0.30, 0.30, 0.22, { en: [s * 3.4, 0.11, z], color: 0x2c443e }, 20).tubo(0.40, 0.22, 0.35, { en: [s * 3.4, 4.95, z], color: LATON, de: DE.metal }, 20); } }
  trozos(o, -8, 8, 5.9, 6, -9.5, PARED, 0.7, muro(0x8c8674)); for (const z of [-3.6, -6.6]) trozos(o, -8, 8, 5.1, 5.4, z - 0.12, z + 0.12, 0.6, muro(0x3c5a52));
  for (const x of [-2.1, 2.3]) for (const z of [-5.4]) { trozos(o, x - 0.9, x + 0.9, 0.42, 0.47, z - 0.22, z + 0.22, 0.3, { color: ROBLE, de: DE.madera }); trozos(o, x - 0.9, x + 0.9, 0.55, 0.95, z - 0.26, z - 0.22, 0.3, { color: ROBLE, de: DE.madera }); for (const u of [-0.8, 0.8]) trozos(o, x + u - 0.03, x + u + 0.03, 0, 0.42, z - 0.2, z + 0.2, 0.3, { color: 0x2b2b2b, de: DE.metal }); }
  // el reloj colgado y dos carteles de vía
  o.barra([0.95, 5.1, -6.3], [0.95, 3.05, -6.3], 0.02, { color: 0x222222 }).tubo(0.42, 0.42, 0.14, { en: [0.95, 2.66, -6.3], giro: [P / 2, 0, 0], color: 0x223a36, de: DE.esmalte }, 40).pon(new THREE.CircleGeometry(0.37, 40), { en: [0.95, 2.66, -6.222], color: 0xfff6e0, de: DE.reloj, emite: 0.35 });
  for (const [x, c] of [[-1.6, 0x1d4f7a], [3.4, 0x1d4f7a]]) { trozos(o, x - 0.45, x + 0.45, 2.75, 3.05, -7.4, -7.34, 0.3, { color: c, de: DE.esmalte }); trozos(o, x - 0.36, x + 0.05, 2.87, 2.93, -7.34, -7.335, 0.3, { color: 0xf4efe0 }); trozos(o, x + 0.16, x + 0.34, 2.81, 2.99, -7.34, -7.335, 0.3, { color: 0xf0b83a }); for (const u of [-0.4, 0.4]) o.barra([x + u, 3.05, -7.37], [x + u, 5.9, -7.37], 0.012, { color: 0x222222 }); }
  return o;
}
/** Lo que tapa la luz al hornear, además de los fijos. */
export const TAPAN = [[-3.4, -3.6], [3.4, -3.6], [-3.4, -6.6], [3.4, -6.6]].map(([x, z]) => ({ c: [x, 2.5, z], h: [0.19, 2.5, 0.19], yaw: 0 }));
