// 1. Facturación: media tarde, mostrador vacío y una cola eterna. Y las tiras de goma de la boca.
import * as THREE from 'three';
import { C } from '../mundo.js';
import { Obra, solido, serie, persona, en, tabique, Letreros, rotulo, nube, franjas, PIEL, PELO, ROPA } from '../obra.js';
import { MOSTRADOR, BOCA, punto, azar, acota } from '../pista.js';

const E4 = new THREE.Matrix4(), Y0 = punto(0).y;
export const quien = (k, op) => persona({ ropa: ROPA[Math.floor(azar(k + 900) * ROPA.length)], piel: PIEL[Math.floor(azar(k + 700) * PIEL.length)], pelo: PELO[Math.floor(azar(k + 800) * PELO.length)], panta: [0x35405a, 0x5a4636, 0x3c4a44][k % 3], ...op });
export function planta(o, x, y, z, a = 1) { o.tubo(0.3 * a, 0.22 * a, 0.5 * a, { en: [x, y + 0.25 * a, z], color: C.barro }, 10); for (let i = 0; i < 7; i++) { const g = i * 0.9, r = 0.28 * a; o.pon(new THREE.ConeGeometry(0.13 * a, (1.1 + 0.4 * azar(i)) * a, 5), { en: [x + Math.sin(g) * r, y + 1.0 * a, z + Math.cos(g) * r], giro: [Math.cos(g) * 0.35, 0, -Math.sin(g) * 0.35], color: i % 2 ? C.planta : 0x6d9a52 }); } }

/** Devuelve la obra y sus carteles. */
export function terminal() {
  const o = new Obra(), L = new Letreros(1024, 1024), y = Y0 + MOSTRADOR.y, X = [-20, 11], Z = [24, -BOCA], H = 7.5, zc = (Z[0] + Z[1]) / 2, D = Z[0] - Z[1], xc = (X[0] + X[1]) / 2, W = X[1] - X[0];
  const suelo = (x0, x1, z0, z1, color) => o.plano(x1 - x0, z0 - z1, { en: [(x0 + x1) / 2, y, (z0 + z1) / 2], giro: [-Math.PI / 2, 0, 0], color });
  suelo(X[0], X[1], Z[0], 15.2, C.crema); suelo(X[0], -4.2, 15.2, 0.6, C.arena); suelo(-4.2, X[1], 15.2, 0.6, C.crema); suelo(X[0], X[1], 0.6, 0.2, C.nube); suelo(X[0], X[1], 0.2, Z[1], C.crema);
  o.plano(W, D, { en: [xc, y + H, zc], giro: [Math.PI / 2, 0, 0], color: C.crema }).plano(D, H, { en: [X[0], y + H / 2, zc], giro: [0, Math.PI / 2, 0], color: C.barro }).plano(W, H, { en: [xc, y + H / 2, Z[0]], giro: [0, Math.PI, 0], color: C.arena });
  tabique(o, Z[1], [...X, y, y + H], [-1.15, 1.15, y, y + 2.35], C.barro); for (const l of [-1, 1]) o.caja(0.24, 2.5, 0.3, { en: [l * 1.24, y + 1.25, Z[1] + 0.12], color: C.hondo }); franjas(o, [0, y + 2.5, Z[1] + 0.12], 2.8, 0.3, 0.32, 10);
  o.plano(D, 0.9, { en: [X[1], y + 0.45, zc], giro: [0, -Math.PI / 2, 0], color: C.arena }).plano(D, 0.9, { en: [X[1], y + H - 0.45, zc], giro: [0, -Math.PI / 2, 0], color: C.arena }); for (let z = Z[1]; z <= Z[0]; z += 5) o.caja(0.4, H, 0.4, { en: [X[1], y + H / 2, z], color: C.madera }); o.caja(0.2, 0.14, D, { en: [X[1], y + 4.2, zc], color: C.madera }); // ventanal
  for (let i = 0; i < 15; i++) o.caja(W, 0.35, 0.22, { en: [xc, y + H - 0.2, 22 - i * 2.4], color: C.madera }); for (let i = 0; i < 5; i++) for (const x of [-15, -8, -1, 6]) o.caja(1.5, 0.08, 0.5, { en: [x, y + H - 0.55, 18.4 - i * 7.2], color: 0xfff0d0, emite: 0.7 });
  for (const x of [-2.3, -6.1, -9.9, -13.7, -17.5]) {
    o.blanda(2.3, 1.02, 0.7, 0.04, { en: [x, y + 0.51, -0.95], color: C.nube }, 1).blanda(2.4, 0.05, 0.8, 0.02, { en: [x, y + 1.05, -0.95], color: C.blanco }, 1).caja(2.31, 0.12, 0.72, { en: [x, y + 0.16, -0.95], color: C.madera }).blanda(0.5, 0.34, 0.05, 0.02, { en: [x + 0.5, y + 1.32, -1.05], color: C.hondo }, 1).caja(0.05, 0.12, 0.05, { en: [x + 0.5, y + 1.12, -1.05], color: C.hondo });
    if (x < -3) { o.caja(3, 0.9, 0.12, { en: [x, y + 3.5, -3.4], color: C.hondo }); o.mete(quien(-x * 10 | 0, { ropa: C.nube }), en(x - 0.4, y, -1.9, Math.PI)); }
  }
  for (let i = 0; i < 5; i++) L.pon(en(-2.3 - 3.8 * i, y + 0.62, -0.585), 0.9, 0.62, i ? 90 : 160, (x, w, h) => { x.fillStyle = '#12808a'; x.fillRect(0, 0, w, h); nube(x, w / 2, h / 2, h * 0.38, '#f4efe4'); }); // la nube, en cada mostrador
  L.pon(en(-2.75, y + 1.215, -0.72), 0.52, 0.27, 420, rotulo('#f4efe4', '#b8402a', 'VUELVO EN 5 MIN', 'desde 2019')); o.caja(0.54, 0.29, 0.03, { en: [-2.75, y + 1.215, -0.742], color: C.madera }).tubo(0.05, 0.06, 0.03, { en: [-1.45, y + 1.09, -0.75], color: C.hondo }).bola(0.045, { en: [-1.45, y + 1.105, -0.75], escala: [1, 0.8, 1], color: 0xd9dde0 }, 8); // el timbre
  ['CERRADO', 'SÓLO GLOBOS', 'CERRADO', 'ABRE AYER'].forEach((t, i) => L.pon(en(-6.1 - 3.8 * i, y + 3.5, -3.32), 2.9, 0.8, 110, rotulo('#23262b', i % 2 ? '#8fe0d8' : '#f4b9a0', t, `MOSTRADOR ${i + 2}`)));
  L.pon(en(-7.4, y + 4.1, Z[1] + 0.1), 9, 1.5, 70, (x, w, h) => { x.fillStyle = '#12808a'; x.fillRect(0, 0, w, h); nube(x, h * 0.75, h * 0.5, h * 0.36, '#f4efe4'); x.fillStyle = '#f4efe4'; x.font = '700 ' + h * 0.62 + 'px "Barlow Condensed"'; x.textAlign = 'left'; x.fillText('AEROLÍNEAS NUBARRÓN', h * 1.4, h * 0.54, w - h * 1.6); });
  L.pon(en(0, y + 3.25, Z[1] + 0.1), 2.7, 0.95, 150, rotulo('#23262b', '#f4efe4', 'SÓLO EQUIPAJE', 'personas, por la otra puerta'));
  o.caja(3.7, 1.35, 0.14, { en: [-2.3, y + 3.45, -3.42], color: C.hondo }); for (const l of [-1, 1]) o.barra([-2.3 + l * 1.5, y + 4.1, -3.4], [-2.3 + l * 1.5, y + H, -3.4], 0.03, { color: C.hondo });
  for (let f = 0; f < 5; f++) for (let i = 0; i < 11; i++) { const k = f * 11 + i, x = -4.9 - (f % 2 ? 10 - i : i) * 1.28 + azar(k) * 0.3, z = 2.2 + f * 2.4 + azar(k + 50) * 0.4; o.mete(quien(k, { movil: k % 4 === 1 }), en(x, y, z, (f % 2 ? 1 : -1) * Math.PI / 2 + azar(k + 90) - 0.5)); if (k % 2) o.blanda(0.3, 0.55, 0.4, 0.04, { en: [x + 0.35, y + 0.28, z + 0.35], color: [0x3d83e6, 0xd13f63, 0x23a698, 0x9a62d6][(k >> 1) % 4] }, 1); } // la cola
  for (let f = 0; f < 6; f++) { const z = 1 + f * 2.4; o.caja(13.5, 0.07, 0.015, { en: [-11.4, y + 0.9, z], color: C.nube }); for (let i = 0; i < 6; i++) o.tubo(0.03, 0.03, 0.95, { en: [-18 + i * 2.65, y + 0.47, z], color: C.hondo }, 6).tubo(0.14, 0.16, 0.03, { en: [-18 + i * 2.65, y + 0.016, z], color: C.hondo }, 8); }
  for (const [x, z] of [[9.6, -8.5], [9.6, 3], [9.6, 12], [-3.6, -9.6], [-19, -9.6]]) planta(o, x, y, z, 1.3);
  o.pon(new THREE.BoxGeometry(0.75, 0.03, 1.7), { en: [-1.17, y + 0.165, 0.55], giro: [0, 0, 0.42], color: 0x7c8087 }); return { o, L }; // y la rampa de la cinta
}

/** Tiras de goma de la boca: se apartan cuando llega el carrito y vuelven balanceándose. */
export class Tiras {
  constructor() { this.t = []; for (const [f, z] of [[0, BOCA + 0.1], [1, BOCA + 0.75]]) for (let i = 0; i < 9; i++) this.t.push({ x: -1 + i * 0.25 + (f ? 0.06 : 0), s: z, a: 0, v: 0 }); const g = new Obra().caja(0.23, 1.62, 0.012, { en: [0, -0.81, 0], color: 0xffffff }).geometria(); this.malla = serie(g, solido({ tinte: true, luz: 'terminal', side: THREE.DoubleSide }), this.t.map((q, i) => ({ m: E4, tinte: i % 2 ? 0x2b2f36 : 0x3d434c })), 'tiras de goma'); this.malla.frustumCulled = false; this.pon(1); }
  pon(dt, s = 0, x = 0) {
    const M = new THREE.Matrix4(); this.t.forEach((q, i) => {
      const d = q.s - s, roza = Math.abs(q.x - x) < 0.5 && d < 0.95 && d > -0.75, meta = roza ? 1.32 : 0; q.v += ((meta - q.a) * (roza ? 260 : 60) - q.v * (roza ? 28 : 4)) * dt; q.a = acota(q.a + q.v * dt, -0.6, 1.4);
      this.malla.setMatrixAt(i, M.makeRotationX(q.a).setPosition(q.x, Y0 + 2.0, -q.s)); }); this.malla.instanceMatrix.needsUpdate = true;
  }
}
