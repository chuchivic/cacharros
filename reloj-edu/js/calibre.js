// El calibre: dientes, relaciones y posiciones en milímetros. Vista desde la esfera:
// x hacia las 3, y hacia las 12, z hacia quien mira. La electrónica queda en z negativa.
import { TAU, par } from './perfiles.js';

export const DIENTES = {
  pRotor: 8, inter: 48, pInter: 10, segundos: 50, pSegundos: 8, tercera: 60, pTercera: 8, centro: 64,
  canon: 12, minuteria: 36, pMinuteria: 10, horas: 40,
  pHoras: 24, arrastre: 48, reenvio: 24, h24: 48, fecha: 31, dia: 7,
};
const D = DIENTES, G = Math.PI / 180;
const desde = (c, r, a) => [c[0] + r * Math.cos(a), c[1] + r * Math.sin(a)];
const ang = (a, b) => Math.atan2(b[1] - a[1], b[0] - a[0]);
export const dist = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);

export const MOD = { rot: 0.09, int: 0.1, seg: 0.085, can: 0.125, hor: 0.12, cal: 0.15 };
const dRI = (D.pRotor + D.inter) * MOD.rot / 2, dIS = (D.pInter + D.segundos) * MOD.int / 2, dST = (D.pSegundos + D.tercera) * MOD.seg / 2;
MOD.ter = 2 * dST / (D.pTercera + D.centro);        // tercera y centro comparten la misma distancia: vuelven al eje central
const dM = (D.canon + D.minuteria) * MOD.can / 2, dH = (D.pHoras + D.arrastre) * MOD.cal / 2, dR = (D.pHoras + D.reenvio) * MOD.cal / 2;

const C = [0, 0], inter = desde(C, dIS, -110 * G), rotor = desde(inter, dRI, -100 * G), tercera = desde(C, dST, 110 * G);
const SUB = 8.0;                                    // de los ejes de las esferillas al centro
const h24 = [-SUB, 0], aR = Math.acos((dR ** 2 + SUB ** 2 - dH ** 2) / (2 * dR * SUB));
export const EJES = {
  centro: C, segundos: C, inter, rotor, tercera, minuteria: desde(C, dM, -Math.PI / 2), horas: C, canon: C,
  arrFecha: desde(C, dH, -40 * G), arrDia: desde(C, dH, 50 * G), reenvio: desde(C, dR, Math.PI - aR), h24, fecha: [0, -SUB], dia: [SUB, 0],
  pila: [5.6, 5.4],
};
const E = EJES;
// El segundero gira a derechas (sentido −1 visto desde la esfera) y con él se alternan los demás.
export const ENGRANES = {
  rot_int: par(D.pRotor, D.inter, MOD.rot, { sentido: -1, gamma: ang(E.rotor, E.inter) }),
  int_seg: par(D.pInter, D.segundos, MOD.int, { sentido: 1, gamma: ang(E.inter, C) }),
  seg_ter: par(D.pSegundos, D.tercera, MOD.seg, { sentido: -1, gamma: ang(C, E.tercera) }),
  ter_cen: par(D.pTercera, D.centro, MOD.ter, { sentido: 1, gamma: ang(E.tercera, C) }),
  can_min: par(D.canon, D.minuteria, MOD.can, { sentido: -1, gamma: ang(C, E.minuteria) }),
  min_hor: par(D.pMinuteria, D.horas, MOD.hor, { sentido: 1, gamma: ang(E.minuteria, C) }),
  hor_fec: par(D.pHoras, D.arrastre, MOD.cal, { sentido: -1, gamma: ang(C, E.arrFecha), c1: 0.95, c2: 0.95 }),
  hor_dia: par(D.pHoras, D.arrastre, MOD.cal, { sentido: -1, gamma: ang(C, E.arrDia), c1: 0.95, c2: 0.95 }),
  hor_ree: par(D.pHoras, D.reenvio, MOD.cal, { sentido: -1, gamma: ang(C, E.reenvio), c1: 0.95, c2: 0.95 }),
  ree_h24: par(D.reenvio, D.h24, MOD.cal, { sentido: 1, gamma: ang(E.reenvio, E.h24), c1: 0.95, c2: 0.95 }),
};
// Una misma rueda engrana con varias: las demás se montan giradas para encajar con sus dientes tal como están.
for (const q of Object.values(ENGRANES)) { q.fAm = q.fA; q.fBm = q.fB; }
const montar = (q, fase) => { q.fAm = fase; q.fBm = q.fB - (fase - q.fA) * q.A.N / q.B.N; };
montar(ENGRANES.hor_dia, ENGRANES.hor_fec.fA); montar(ENGRANES.hor_ree, ENGRANES.hor_fec.fA); montar(ENGRANES.ree_h24, ENGRANES.hor_ree.fBm);

// Vueltas por segundo, con signo. Todo sale de los dientes: aquí no hay ninguna relación escrita a mano.
export const V = {}; {
  V.rotor = -1 / 2;                                 // media vuelta por impulso, un impulso por segundo
  V.inter = -V.rotor * D.pRotor / D.inter; V.segundos = -V.inter * D.pInter / D.segundos;
  V.tercera = -V.segundos * D.pSegundos / D.tercera; V.centro = -V.tercera * D.pTercera / D.centro; V.canon = V.centro;
  V.minuteria = -V.canon * D.canon / D.minuteria; V.horas = -V.minuteria * D.pMinuteria / D.horas;
  V.arrFecha = V.arrDia = -V.horas * D.pHoras / D.arrastre; V.reenvio = -V.horas * D.pHoras / D.reenvio; V.h24 = -V.reenvio * D.reenvio / D.h24;
}

/* ---------- Estrellas de día y fecha ----------
   Cada una la mueve un dedo que da una vuelta al día. El dedo empuja un diente; pasado el punto
   más alto, el muelle termina el salto de golpe. */
export const DIA = 86400;
const estrella = (N, eje, arr, ro, ri, holgura, alfa) => {
  const d = dist(eje, arr), paso = TAU / N, a = alfa * paso, L = Math.sqrt(d * d + ro * ro - 2 * d * ro * Math.cos(a)), h = holgura * paso;
  const punta = f => ({ s: Math.atan2(L * Math.sin(f), d - L * Math.cos(f)), r: Math.hypot(d - L * Math.cos(f), L * Math.sin(f)) });
  let x = -0.6, y = 0.6; for (let i = 0; i < 50; i++) { const m = (x + y) / 2; -punta(m).s > h ? x = m : y = m; }   // giro del dedo en el instante del salto
  return { N, ro, ri, d, L, h, paso, punta, fi: x, base: ang(eje, arr) };
};
export const FECHA = estrella(D.fecha, E.fecha, E.arrFecha, 2.9, 2.52, 0.13, 0.83);
export const SEMANA = estrella(D.dia, E.dia, E.arrDia, 2.2, 1.35, 0.09, 0.62);
// Giro de la estrella (rad, a derechas = negativo) para un tiempo t en segundos; salta a las 0:00
export function giroEstrella(q, t) {
  const n = Math.floor(t / DIA + 0.5), u = t - n * DIA, { s, r } = q.punta(q.fi + u * V.arrFecha * TAU);
  const reposo = u < 0 ? q.paso / 2 : -q.paso / 2, c = r < q.ro ? Math.min(reposo, -s - q.h) : reposo;
  return -(n - 1) * q.paso + (c - q.paso / 2);
}
