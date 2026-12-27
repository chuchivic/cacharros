// 10. La sala de embarque: todos levantan la vista del móvil cuando llegas.
import * as THREE from 'three';
import { C } from '../mundo.js';
import { Obra, solido, serie, testa, en, grupo, tabique, lienzo, letra, pantalla, Letreros, rotulo, nube, franjas, PIEL } from '../obra.js';
import { guardas } from '../cinta.js';
import { PISTA, FIN_ASFALTO, FACHADA, punto, azar, acota, suave } from '../pista.js';
import { quien, planta } from './terminal.js';

const FIN = punto(PISTA.largo), X9 = FIN.x, BOTON = [0.46, 0.74, -0.34];
export const SALA = { y: FIN.y - 0.35, z0: punto(FACHADA).z, z1: FIN.z - 13, w: 14, h: 4.4 };
export function embarque() {
  const o = new Obra(), f = new Obra(), L = new Letreros(1024, 512), LF = new Letreros(1024, 256), { y, z0, z1, w, h } = SALA, x = X9, q = punto(FACHADA), D = z0 - z1, zc = (z0 + z1) / 2, caras = [];
  // la fachada, desde la pista
  tabique(f, z0 + 0.3, [x - 70, x + 70, -0.12, 14], [x - 1.4, x + 1.4, q.y - 0.7, q.y + 2.7], C.crema); for (let i = -9; i <= 9; i++) if (i) f.caja(5.8, 3.0, 0.1, { en: [x + i * 7, 5.4, z0 + 0.36], color: 0xffc48a, emite: 0.55 }).caja(6.2, 0.25, 0.3, { en: [x + i * 7, 3.8, z0 + 0.4], color: C.madera }); f.caja(140, 1.2, 5, { en: [x, 14, z0 + 1], color: C.nube }).caja(140, 1.0, 0.2, { en: [x, 0.38, z0 + 0.42], color: C.barro }); for (const l of [-1, 1]) f.caja(0.4, 4.0, 0.4, { en: [x + l * 1.65, q.y + 0.9, z0 + 0.5], color: C.seguridad }); franjas(f, [x, q.y + 2.95, z0 + 0.5], 3.7, 0.45, 0.42, 8);
  LF.pon(en(x, 10.6, z0 + 0.42), 30, 3.4, 32, (c, a, b) => { c.fillStyle = '#12808a'; c.fillRect(0, 0, a, b); nube(c, b * 0.9, b * 0.5, b * 0.36, '#f4efe4'); c.fillStyle = '#f4efe4'; c.font = letra(700, b * 0.72); c.fillText('LLEGADAS Y PARTIDAS', a * 0.55, b * 0.55, a * 0.82); });
  guardas(f, FIN_ASFALTO, FACHADA, { alto: 0.22, color: C.seguridad }); { const m = punto(FIN_ASFALTO + 4); for (const l of [-1, 1]) f.tubo(0.45, 0.45, 0.35, { en: [m.x + l * 1.15, 0.45 - 0.12, m.z], giro: [0, 0, Math.PI / 2], color: C.hondo }, 14).barra([m.x + l * 1.1, 0.4, m.z], [q.x + l * 1.0, q.y - 0.5, q.z + 1.5], 0.08, { color: C.hierro }); } // cinta de carga
  // la sala
  const suelo = (a, b, color) => o.plano(b - a, D, { en: [x + (a + b) / 2, y, zc], giro: [-Math.PI / 2, 0, 0], color }); suelo(-w, -1.3, 0xb0603f); suelo(-1.3, 1.3, C.arena); suelo(1.3, w, 0xb0603f); o.plano(2 * w, D, { en: [x, y + h, zc], giro: [Math.PI / 2, 0, 0], color: C.crema }); for (const l of [-1, 1]) o.plano(D, h, { en: [x + l * w, y + h / 2, zc], giro: [0, -l * Math.PI / 2, 0], color: C.arena }); tabique(o, z0 + 0.1, [x - w, x + w, y, y + h], [x - 1.4, x + 1.4, y, y + 2.9], C.crema, -1);
  o.caja(2 * w, 0.5, 0.3, { en: [x, y + 0.25, z1], color: C.madera }).caja(2 * w, 0.4, 0.3, { en: [x, y + h - 0.2, z1], color: C.madera }); for (let i = -4; i <= 4; i++) o.caja(0.16, h, 0.2, { en: [x + i * 3.4, y + h / 2, z1], color: C.madera }); for (let z = z0 - 1.6; z > z1 + 0.5; z -= 1.6) o.caja(2 * w, 0.22, 0.14, { en: [x, y + h - 0.12, z], color: C.madera }); for (const a of [-7, 0, 7]) for (let z = z0 - 2.4; z > z1; z -= 4.8) o.caja(2.0, 0.06, 0.4, { en: [x + a, y + h - 0.32, z], color: 0xfff0d0, emite: 0.7 });
  guardas(o, FACHADA, PISTA.largo + 0.5, { alto: 0.08, color: C.madera });
  const asiento = (X, z, g, k) => { const m = new Obra().blanda(0.58, 0.08, 0.52, 0.03, { en: [0, 0.44, 0], color: C.nube }, 1).blanda(0.58, 0.55, 0.07, 0.03, { en: [0, 0.76, 0.27], giro: [0.12, 0, 0], color: C.nube }, 1).caja(0.06, 0.42, 0.3, { en: [0, 0.21, 0], color: C.hondo }); if (k) { m.mete(quien(k, { sentada: true, movil: true, cabeza: false }), en(0, 0.04, 0)); caras.push({ p: [X, y + 1.08, z], g, k }); } o.mete(m, en(X, y, z, g)); };
  for (let i = -7; i <= 7; i++) if (i) asiento(x + i * 0.72 + Math.sign(i) * 0.75, FIN.z - 5.4, Math.PI, i % 4 ? i + 20 : 0); for (const l of [-1, 1]) for (let i = 0; i < 5; i++) asiento(x + l * (1.55 + i * 0.68), FIN.z + 0.05, 0, i === 0 ? 0 : i % 3 ? i + 10 + l * 3 : 0); // la fila de enfrente y la tuya
  for (const [a, z, g, k] of [[-9.4, -8.4, 0.4, 61], [-10.3, -8.0, -0.5, 62], [9.8, -8.6, 0.2, 63], [10.6, -3.0, 1.4, 64]]) { o.mete(quien(k, { movil: true, cabeza: false }), en(x + a, y, FIN.z + z, g + Math.PI)); caras.push({ p: [x + a, y + 1.42, FIN.z + z], g: g + Math.PI, k }); }
  // la puerta, el mostrador, el quiosco y las plantas
  o.caja(4.3, 1.5, 0.12, { en: [x, y + 3.15, FIN.z - 6.62], color: C.hondo }); for (const l of [-1, 1]) o.barra([x + l * 1.7, y + 3.8, FIN.z - 6.62], [x + l * 1.7, y + h, FIN.z - 6.62], 0.03, { color: C.hondo }); o.blanda(1.9, 1.1, 0.7, 0.05, { en: [x + 6.6, y + 0.55, FIN.z - 9.4], color: C.nube }, 1).blanda(2.0, 0.05, 0.8, 0.02, { en: [x + 6.6, y + 1.12, FIN.z - 9.4], color: C.blanco }, 1).caja(2.1, 1.0, 0.12, { en: [x + 6.6, y + 2.9, FIN.z - 9.5], color: C.hondo }).barra([x + 6.6, y + 3.3, FIN.z - 9.5], [x + 6.6, y + h, FIN.z - 9.5], 0.04, { color: C.hondo });
  L.pon(en(x + 6.6, y + 2.9, FIN.z - 9.42), 1.94, 0.86, 170, rotulo('#12808a', '#f4efe4', 'PUERTA 7', 'PUERTO LIRIO')); L.pon(en(x + 6.6, y + 0.62, FIN.z - 9.03), 0.8, 0.6, 130, (c, a, b) => { c.fillStyle = '#12808a'; c.fillRect(0, 0, a, b); nube(c, a / 2, b / 2, b * 0.38, '#f4efe4'); });
  o.caja(0.9, 2.7, 5, { en: [x - w + 0.46, y + 1.35, FIN.z - 4], color: C.madera }).caja(0.7, 1.05, 5.4, { en: [x - w + 1.5, y + 0.53, FIN.z - 4], color: C.crema }); L.pon(en(x - w + 0.93, y + 2.25, FIN.z - 4, Math.PI / 2), 4.6, 0.7, 90, rotulo('#b8402a', '#f4efe4', 'CAFETERÍA EL RETRASO')); for (let i = 0; i < 9; i++) o.tubo(0.05, 0.05, 0.3, { en: [x - w + 0.98, y + 1.45, FIN.z - 5.9 + i * 0.48], color: [0x4f7f45, 0xd13f63, 0x3d83e6][i % 3] }, 6);
  for (const [a, z] of [[-6.6, -11.6], [2.9, -11.8], [12.4, -11.4], [12.6, 1.2], [-4.6, 4.5], [4.6, 4.5]]) planta(o, x + a, y, FIN.z + z, 1);
  o.blanda(0.16, 0.66, 0.16, 0.03, { en: [x + BOTON[0], FIN.y + 0.33, FIN.z + BOTON[2]], color: C.crema }, 1); return { o, f, L, LF, caras };
}
/** Las cabezas de los que esperan: miran el móvil hasta que llegas; entonces, una detrás de otra, te miran a ti. */
export class Cabezas {
  constructor(caras) { this.c = caras; this.malla = serie(testa({ piel: 0xffffff, pelo: 0x3a2820 }).geometria(), solido({ luz: 'sala', tinte: true }), caras.map((q) => ({ m: new THREE.Matrix4(), tinte: PIEL[Math.floor(azar(q.k + 700) * PIEL.length)] })), 'cabezas'); this.malla.frustumCulled = false; this.M = new THREE.Matrix4(); this.E = new THREE.Euler(0, 0, 0, 'YXZ'); this.mira(0); }
  mira(t) { this.c.forEach(({ p, g }, i) => { const r = (i * 7 % 11) * 0.11, u = suave(0.5 + r, 1.1 + r, t); let d = Math.atan2(p[0] - X9, p[2] - FIN.z) - g; d = acota(Math.atan2(Math.sin(d), Math.cos(d)), -1.25, 1.25); this.M.makeRotationFromEuler(this.E.set(-0.72 * (1 - u), g + d * u, 0)).setPosition(...p); this.malla.setMatrixAt(i, this.M); }); this.malla.instanceMatrix.needsUpdate = true; }
}
export function boton() {
  const L = lienzo(256, 128, (x) => { x.fillStyle = '#e2603c'; x.fillRect(0, 0, 256, 128); x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = letra(700, 60); x.fillText('NUEVO', 128, 40); x.fillText('AVISO', 128, 94); }), g = new THREE.Group(), a = new Obra().blanda(0.17, 0.05, 0.12, 0.015, { color: C.coral }, 2).malla('botón', solido({ brillo: 0.4 })), b = new THREE.Mesh(new THREE.PlaneGeometry(0.13, 0.065), pantalla(L.t)); b.name = 'letrero del botón'; b.position.y = 0.0265; b.rotation.x = -Math.PI / 2; g.add(a, b); g.position.set(X9 + BOTON[0], FIN.y + BOTON[1] - 0.05, FIN.z + BOTON[2]); g.rotation.x = 0.35; return g;
}
