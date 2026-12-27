// 2, 3 y 4. El túnel que hay tras la boca, los rayos X (todo en azul y naranja, como en el monitor) y el tobogán, casi a oscuras.
import * as THREE from 'three';
import { C } from '../mundo.js';
import { Obra, solido, trasluz, marco, persona, testa, en, grupo, Letreros, rotulo } from '../obra.js';
import { tira, goma, guardas } from '../cinta.js';
import { BOCA, RAYOS, SALA_NAVE, VIGILANTE, MARCOS, medio, enRayos, acota, suave } from '../pista.js';

const W = (s) => Math.max(2.6, medio(s) + 1.1), H = (s) => 2.5 + 0.9 * suave(80, 130, s), MALETAS_X = [32, 44, 60];
const tubo = (o, a, b, op) => o.barre(a, b, (s) => [[-W(s), -0.55], [W(s), -0.55], [W(s), H(s)], [-W(s), H(s)], [-W(s), -0.55]], op);
const mezcla = (a, b, k) => new THREE.Color(a).lerp(new THREE.Color(b), k).getHex();

function jamon() { const n = { color: C.naranjax, emite: 0.35 }, h = { color: C.hueso, emite: 0.5 }; return new Obra().bola(0.31, { ...n, en: [-0.18, -0.10, 0], escala: [1.25, 0.95, 0.6], giro: [0, 0, 0.6] }, 14).bola(0.16, { ...n, en: [0.13, 0.10, 0], escala: [1.5, 0.75, 0.6], giro: [0, 0, 0.65] }, 12).barra([0.02, 0.03, 0], [0.42, 0.33, 0], 0.035, h).bola(0.06, { ...h, en: [0.02, 0.03, 0] }, 8).blanda(0.15, 0.09, 0.08, 0.03, { ...h, en: [0.46, 0.36, 0], giro: [0, 0, 0.65] }, 1); }
function trombon() {
  const o = new Obra(), k = { color: C.hueso, emite: 0.6 }; for (const y of [0.05, 0.21]) o.barra([-0.50, y, 0], [0.34, y, 0], 0.017, k, 7); o.pon(new THREE.TorusGeometry(0.08, 0.017, 6, 12, Math.PI), { ...k, en: [0.34, 0.13, 0], giro: [0, 0, -Math.PI / 2] });
  for (const y of [-0.21, 0.05]) o.barra([-0.36, y, 0.05], [0.12, y, 0.05], 0.02, k, 7); o.pon(new THREE.TorusGeometry(0.13, 0.02, 6, 14, Math.PI), { ...k, en: [-0.36, -0.08, 0.05], giro: [0, 0, Math.PI / 2] }); return o.tubo(0.17, 0.025, 0.34, { ...k, en: [0.28, -0.21, 0.05], giro: [0, 0, -Math.PI / 2] }, 16).barra([-0.12, 0.05, 0], [-0.12, 0.21, 0], 0.012, k, 6);
}
function gnomo() { const n = { color: C.naranjax, emite: 0.4 }, a = { color: C.azulx, emite: 0.45 }, h = { color: C.hueso, emite: 0.4 }; return new Obra().pon(new THREE.ConeGeometry(0.17, 0.42, 14), { ...n, en: [0.01, 0.33, 0], giro: [0, 0, -0.08] }).bola(0.13, { ...a, en: [0, 0.10, 0] }, 12).pon(new THREE.ConeGeometry(0.12, 0.28, 10), { ...h, en: [0, -0.05, 0.08], giro: [Math.PI, 0, 0] }).bola(0.035, { ...n, en: [0, 0.10, 0.14] }, 8).tubo(0.13, 0.21, 0.34, { ...a, en: [0, -0.20, 0] }, 14).tubo(0.215, 0.215, 0.05, { ...h, en: [0, -0.27, 0] }, 14).blanda(0.15, 0.10, 0.24, 0.04, { ...h, en: [-0.09, -0.42, 0.05] }, 1).blanda(0.15, 0.10, 0.24, 0.04, { ...h, en: [0.09, -0.42, 0.05] }, 1).barra([0.17, -0.10, 0.02], [0.36, -0.02, 0.08], 0.04, a, 8).barra([0.38, -0.42, 0.08], [0.36, 0.30, 0.08], 0.018, h, 6); }

export function tripas() {
  const t = new Obra(), x = new Obra(), v = new Obra(), pil = new Obra(), L = new Letreros(1024, 512);
  tubo(t, BOCA + 0.02, RAYOS[0], { color: (s) => mezcla(0xa06a48, C.noche, suave(BOCA, BOCA + 6, s)), paso: 1.5 }); tubo(t, RAYOS[1], SALA_NAVE, { color: (s) => mezcla(C.noche, 0x0c1426, suave(RAYOS[1], RAYOS[1] + 25, s)) }); tubo(x, RAYOS[0], RAYOS[1], { color: C.fondox });
  guardas(t, BOCA + 0.02, RAYOS[0], { color: C.acero }); guardas(t, RAYOS[1], SALA_NAVE, { color: C.hierro }); guardas(x, RAYOS[0], RAYOS[1], { color: C.azulx });
  for (const s of MARCOS) {
    const w = W(s), h = H(s), m = new Obra(), rx = enRayos(s), k = { color: rx ? C.azulx : C.hierro }; for (const l of [-1, 1]) m.caja(0.18, h + 0.5, 0.35, { ...k, en: [l * (w - 0.1), h / 2 - 0.25, 0] }); m.caja(w * 2, 0.18, 0.35, { ...k, en: [0, h - 0.1, 0] });
    if (rx) m.caja(w * 0.9, 0.05, 0.12, { en: [0, h - 0.22, 0], color: 0xe0590f }); else for (const l of [-1, 1]) m.caja(0.05, 0.42, 0.1, { en: [l * (w - 0.215), 1.0, 0], color: 0xffa64a, emite: 0.45 }); (rx ? x : pil).mete(m, marco(s, 0)); // en el tobogán, sólo pilotos
  }
  // la máquina: una boca gruesa a la entrada y otra a la salida
  for (const [s, l] of [[RAYOS[0], 1], [RAYOS[1], -1]]) { const m = new Obra(), w = W(s), a = 1.05; for (const q of [-1, 1]) m.caja(w - a, 3.2, 0.7, { en: [q * (w + a) / 2, 1.0, 0], color: C.hierro }).caja(0.07, 2.05, 0.74, { en: [q * (a + 0.03), 1.1, 0], color: 0xcfe2fb, emite: 0.6 }); m.caja(a * 2 + 0.14, 0.4, 0.7, { en: [0, 2.32, 0], color: C.hierro }); t.mete(m, marco(s, 0)); if (l > 0) { const M = marco(s, 0); L.pon(M.clone().multiply(en(-1.85, 1.35, 0.37)), 1.3, 0.8, 180, rotulo('#dfeaff', '#1b3f9c', 'RAYOS X', 'no se mueva')); L.pon(M.clone().multiply(en(1.85, 1.35, 0.37)), 1.3, 0.8, 180, rotulo('#dfeaff', '#d9601a', 'SONRÍA', 'por dentro')); } }
  // tres maletas a contraluz, a la izquierda
  [jamon, trombon, gnomo].forEach((f, i) => { const M = marco(MALETAS_X[i], 0).multiply(en(-1.86, 0.70, 0, 0.42)), g = new Obra(), c = { color: [0xf6b27a, 0x9cc0f5, 0xf6b27a][i] }; g.blanda(1.36, 1.12, 0.44, 0.09, c, 2).caja(1.40, 0.05, 0.48, { ...c, emite: 0.4, en: [0, 0.42, 0] }).caja(1.40, 0.05, 0.48, { ...c, emite: 0.4, en: [0, -0.42, 0] }).blanda(0.4, 0.05, 0.08, 0.02, { color: C.hueso, emite: 0.5, en: [0, 0.68, 0] }, 1); for (const l of [-0.17, 0.17]) g.caja(0.04, 0.12, 0.06, { color: C.hueso, emite: 0.5, en: [l, 0.61, 0] }); g.mete(f(), new THREE.Matrix4().makeScale(1.12, 1.12, 1.12)); v.mete(g, M); x.mete(new Obra().caja(1.5, 0.66, 0.9, { en: [0, -0.92, 0], color: C.azulx }).caja(1.54, 0.06, 0.94, { en: [0, -0.61, 0], color: C.hueso }), M); });
  // el puesto del vigilante, a la derecha
  const P = marco(VIGILANTE, 0), G = 1.0, S = [2.12, 0.0, 0.75]; { const m = new Obra(); m.blanda(0.8, 0.95, 1.5, 0.04, { en: [2.1, -0.05, -0.5], color: C.azulx }, 1).blanda(0.06, 0.44, 0.62, 0.02, { en: [2.15, 0.72, -0.75], giro: [0, -1.0, 0], color: C.hueso }, 1).mete(persona({ ropa: C.azulx, piel: C.naranjax, panta: C.hueso, sentada: true, cabeza: false }), en(...S, G)); m.tubo(0.05, 0.04, 0.12, { en: [1.86, 0.49, 0.02], color: C.naranjax }); x.mete(m, P); }
  const cab = testa({ piel: C.naranjax, pelo: C.hueso }).malla('cabeza del vigilante', solido({ luz: 'rayos' })); cab.rotation.order = 'YXZ'; cab.position.set(S[0], S[1] + 1.04, S[2]).applyMatrix4(P);
  const cristal = v.malla('maletas al trasluz', trasluz(0.35)), dos = { side: THREE.DoubleSide }, oscura = goma('tunel', { base: [0.10, 0.12, 0.17], marca: [0.20, 0.24, 0.32], borde: [0.55, 0.38, 0.10] }); cristal.renderOrder = 110;
  const pilotos = pil.malla('marcos del tobogán', solido({ luz: 'tunel' })), Gr = grupo('tripas', pilotos, t.malla('túnel', solido({ luz: 'tunel', ...dos })), x.malla('rayos X', solido({ luz: 'rayos', ...dos })), L.malla('carteles del túnel', 'tunel'), cristal, cab, tira(BOCA + 0.02, RAYOS[0], medio, oscura, 'goma, boca'), tira(RAYOS[0], RAYOS[1], medio, goma('rayos', { base: [0.42, 0.60, 0.92], junta: [0.12, 0.28, 0.72], marca: [0.95, 0.48, 0.12], borde: [0.10, 0.24, 0.66] }), 'goma, rayos X'), tira(RAYOS[1], SALA_NAVE, medio, oscura, 'goma, tobogán'));
  /** El vigilante levanta la vista del café y te sigue con ella. */
  const mira = (s, p) => { const u = suave(VIGILANTE - 17, VIGILANTE - 8, s), g = Math.atan2(cab.position.x - p.px, cab.position.z - p.pz); cab.rotation.set(-0.75 * (1 - u), G + (acota(g, G - 1.5, G + 1.5) - G) * u, 0); };
  return { G: Gr, mira, pilotos };
}
