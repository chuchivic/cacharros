// Posturas a mano, para verla sin cámara y para las pruebas. c: cuánto cierra cada dedo (pulgar … meñique), 0..1
import { Postura, puntosCam } from './ajuste.js';
import { DED, PUL, G, REPOSO } from './esqueleto.js';
import { M3, clamp, mix, suave } from './util.js';
export function postura(c, o = {}) {
  const q = new Postura(), t = q.th; t.set(REPOSO); const abre = o.abre ?? .6; for (let f = 0; f < 4; f++) { const k = DED(f), v = c[f + 1]; t[k] = mix(4, 84, v) * G; t[k + 1] = [7, 1, -4, -10][f] * abre * (1 - v) * G; t[k + 2] = mix(7, 104, v ** .85) * G; t[k + 3] = mix(5, 58, v) * G; }
  const v = c[0], op = o.opone ?? 0; t[PUL] = mix(-6, 30, v) * G + op * 26 * G; t[PUL + 1] = mix(4, 6, v) * G - op * 24 * G; t[PUL + 2] = -op * 22 * G; t[PUL + 3] = mix(6, 48, v) * G; t[PUL + 5] = mix(4, 62, v) * G; t[6] = clamp(op * .6 + (c[3] + c[4]) * .3); q.s = o.s ?? 1; return q;
}
// giro en grados: gui alrededor del brazo (0 = dorso), cab inclina las yemas hacia la cámara, ali en el plano de la imagen
export function orienta(q, gui, cab, ali, centro, z) { q.R = M3.por(M3.eje([0, 0, 1], ali * G), M3.por(M3.eje([1, 0, 0], cab * G), M3.eje([0, 1, 0], gui * G))); const c = M3.v(q.R, [0, .62, 0]); q.t = [centro[0] - c[0], centro[1] - c[1], -z - c[2]]; return q; }
export const POSES = { abierta: [[0, 0, 0, 0, 0], {}], relajada: [[.25, .18, .25, .32, .4], {}], puno: [[.8, 1, 1, 1, 1], { opone: .5 }], pinza: [[.45, .52, .15, .1, .08], { opone: 1 }], senala: [[.8, 0, 1, 1, 1], { opone: .5 }], cuernos: [[.7, 0, 1, 1, 0], { opone: .6 }], garra: [[.3, .42, .42, .42, .42], { abre: 1.2 }], abanico: [[0, 0, 0, 0, 0], { abre: 2 }] };
