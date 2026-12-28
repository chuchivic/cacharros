// El plano de la ciudad: qué cajas hay y dónde, y lo que se cruza por el camino. Sin three ni DOM, para comprobar desde Node que nada
// estorba a la silla y que nada grande pasa más de tres veces por segundo. Lo que se repite se coloca por tiempo, no por metros.
import { punto, cuando, en, desvio, PISO, AZOTEA, TERRAZA, SALON, PLAZA, LARGO, CIMA } from './pista.js';
import { azar, SUBIDA, REVIENTA, LLEGA, toque, suave } from './ritmo.js';

export const TIPO = { ciudad: 0, viejo: 1, cristal: 2, plaza: 3 };
export const dS0 = en(SALON.u0), dS1 = en(SALON.u1), xS = desvio((dS0 + dS1) / 2), dP1 = en(PLAZA.u1), dT = en(SUBIDA + 1.7), dR = en(REVIENTA), dF = LARGO, xF = punto(LLEGA).x;
export const TORRE = { x: 14.5, d: 60, ancho: 9, alto: 44, esfera: 36, radio: 3.7 };                    // la del reloj, a la derecha de la salida
export const RASCA = { x0: xF + 4.4, ancho: 34, d0: dT, d1: Math.max(dR + 4, dT + 34), alto: CIMA - 15 };  // el rascacielos de la subida
export const CASA = { x: xF, d: dF, medio: 9, atras: 5, delante: 12 };                                   // la terraza de la familia

export const CERDITO = { x: -1.5, d: 945, talla: 17, x0: -54, x1: 55, d0: 905, d1: 982 };                   // el peluche gigante y su plaza, delante de la terraza: se ve desde que se sube hasta la mesa

/** Media anchura de la calle por la que se va, según el sitio. */
export function calle(d) { const u = cuando(d); return d < dS0 ? (u < 7.2 ? 5.3 : 6.6) : d < dP1 ? PLAZA.medio : d < dT ? 12 : 15; }

const PAREDES = [0xd9b48a, 0xc98f6b, 0xe6d3b3, 0xb9786a, 0xcfc3b0, 0x9fb0a8, 0xe0bf7e, 0xa88f9c, 0xd8cbb8];
export const CAJAS = []; // { x0, x1, d0, d1, y0, h (hasta), tinte, tipo, s }
const pon = (x0, x1, d0, d1, h, tipo, k, tinte = PAREDES[Math.floor(azar(k + 77) * PAREDES.length)], y0 = 0) => CAJAS.push({ x0, x1, d0, d1, y0, h, tipo, tinte, s: azar(k * 5 + 3) });

// ---- salida y calles por las que se pasa ----
export const PORTALES = []; // cada fachada de la calle: { lado, x, d0, d1, u }
pon(-7, 7, -9, 4.2, AZOTEA, TIPO.viejo, 1);
{
  let k = 100; const extremo = (d0, d1, l) => { let m = -1e9; for (let i = 0; i <= 8; i++) { const d = d0 + (d1 - d0) * i / 8; m = Math.max(m, l * desvio(d) + calle(Math.min(Math.max(d, d0 + 0.1), d1 - 0.1))); } return m; };
  for (const [desde, hasta] of [[4.2, dS0], [dS1, dP1], [dP1, dF + 60]]) for (const l of [-1, 1]) {
    let d = desde; while (d < hasta - 1) {
      k++; const u = cuando(d), v = punto(u).vz; let w = Math.max(13, v * (0.52 + 0.14 * azar(k))); if (hasta - d - w < 11) w = hasta - d;
      const plaza = d >= dS1 && d < dP1, fin = d > dT - 4, m = extremo(d, d + w, l), x = l * m, fondo = plaza ? 12 : 15; let h = plaza ? 18 : 3.6 * Math.round(d < 40 ? 4 : 4.4 + 2.6 * azar(k + 5000)) + 0.6; if (d > dP1) h = 3.6 * Math.round(6 + 7 * azar(k + 5000));
      if (fin) h = 3.6 * Math.round(2.4 + 3 * azar(k + 5000)); const [a, b] = l < 0 ? [x - fondo, x] : [x, x + fondo];
      const torre = l > 0 && d + w > TORRE.d - TORRE.ancho / 2 - 1 && d < TORRE.d + TORRE.ancho / 2 + 1, rasca = l > 0 && d + w > RASCA.d0 && d < RASCA.d1, casa = d + w > dF - 14 && d < dF + 34;
      if (!torre && !rasca && !casa) { pon(a, b, d, d + w, h, plaza ? TIPO.plaza : d > dP1 ? TIPO.ciudad : TIPO.viejo, k); PORTALES.push({ lado: l, x, d0: d, d1: d + w, h, u: cuando(d + w / 2), plaza }); }
      d += w;
    }
  }
}
// ---- la casa del salón cierra la calle: cuatro cajas alrededor del hueco ----
{ const { medio: m, suelo: y, alto: a } = SALON, t = 0xe0bf7e, o = (x0, x1, y0, h) => CAJAS.push({ x0, x1, d0: dS0, d1: dS1, y0, h, tipo: TIPO.viejo, tinte: t, s: 0.37 }); o(xS - 40, xS - m, 0, 21.6); o(xS + m, xS + 40, 0, 21.6); o(xS - m, xS + m, 0, y); o(xS - m, xS + m, y + a, 21.6); }
pon(TORRE.x - TORRE.ancho / 2, TORRE.x + TORRE.ancho / 2, TORRE.d - TORRE.ancho / 2, TORRE.d + TORRE.ancho / 2, 30, TIPO.plaza, 7, 0xd9c7a4);
pon(RASCA.x0, RASCA.x0 + RASCA.ancho, RASCA.d0, RASCA.d1, RASCA.alto, TIPO.cristal, 9, 0x6f8fb4);
pon(CASA.x - CASA.medio, CASA.x + CASA.medio, CASA.d - CASA.atras, CASA.d + CASA.delante, TERRAZA, TIPO.viejo, 13, 0xd9b48a);

// ---- el resto de la ciudad: manzanas, más altas hacia el centro ----
{
  const C = 37, dC = (dP1 + dT) / 2 + 60; let k = 9000;
  for (let j = -7; j * C < dF + 900; j++) for (let i = -22; i <= 22; i++) for (let q = 0; q < 1; q++) {
    k++; const a = azar(k), b = azar(k + 20000), c = azar(k + 40000), x = i * C + (a - 0.5) * 5, d = j * C + (b - 0.5) * 5, w = 26 + 8 * c, l = 26 + 8 * a; if (c < 0.06) continue;
    const px = desvio(Math.min(Math.max(d, 0), dF)), sitio = d > dS0 - 24 && d < dS1 + 24 ? 60 : (d > dF - 30 && d < dF + 60 ? 34 : (d > -30 ? calle(Math.min(Math.max(d, 0), dF)) + 16.5 : 12) + 17); if (d > -34 && d < dF + 60 && Math.abs(x - px) < sitio + 1) continue;
    if (x + w / 2 > RASCA.x0 - 2 && x - w / 2 < RASCA.x0 + RASCA.ancho + 2 && d + l / 2 > RASCA.d0 - 2 && d - l / 2 < RASCA.d1 + 2) continue; if (d < 40 && d > -40 && Math.abs(x) < 46) { pon(x - w / 2, x + w / 2, d - l / 2, d + l / 2, 14 + 6 * a, TIPO.viejo, k); continue; }
    const centro = Math.exp(-(((x - 60) / 240) ** 2) - ((d - dC) / 260) ** 2), lejos = Math.abs(x - px); let h = 11 + 13 * b + 70 * centro * azar(k + 60000) ** 1.8 * suave(40, 110, lejos); if (d > dT - 20 && d < dF + 250 && lejos < 80) h = Math.min(h, 20); pon(x - w / 2, x + w / 2, d - l / 2, d + l / 2, h, h > 44 ? TIPO.cristal : TIPO.ciudad, k);
  }
}
{ const C = CERDITO; CAJAS.splice(0, CAJAS.length, ...CAJAS.filter((b) => b.x1 < C.x0 || b.x0 > C.x1 || b.d1 < C.d0 || b.d0 > C.d1)); } // su plaza, vacía

// ---- lo que se cruza, por tiempo ----
/** Balcones: alternos, para que no pasen más de tres por segundo entre los dos lados. */
export const BALCONES = [];
{ let l = 1; for (let u = 2.7, k = 0; u < 10.2; u += u < 5.6 ? 0.42 : 0.62, k++) { l = -l; const d = en(u), p = PORTALES.find((q) => q.lado === l && q.d0 + 1.8 < d && q.d1 - 1.8 > d) ?? PORTALES.find((q) => q.lado === l && q.d0 < d && q.d1 > d); if (!p) continue; const e = Math.min(Math.max(d, p.d0 + 2), p.d1 - 2), y = punto(cuando(e)).y, n = Math.max(1, Math.round((y + (k % 3 === 1 ? 1.6 : -0.6)) / PISO)); if ((n + 0.8) * PISO < p.h) BALCONES.push({ lado: l, x: p.x, d: e, y: n * PISO, u: cuando(e), gente: 2 + Math.floor(azar(k + 31) * 3) }); } }
/** Guirnaldas de lado a lado, por encima de la cabeza. */
export const GUIRNALDAS = []; for (let u = 6.6, k = 0; u < 11.6; u += 0.42, k++) { const d = en(u), p = punto(u), h = calle(d); GUIRNALDAS.push({ d, u, y: p.y + 4.6 + 0.8 * azar(k + 3), x0: p.x - h - 0.6, x1: p.x + h + 0.6, k }); }
/** Arcos de luces de la avenida. */
export const ARCOS = []; for (let u = 17.7, k = 0; u < SUBIDA + 0.3; u += 0.56, k++) { const d = en(u), p = punto(u); ARCOS.push({ d, u, x: p.x, y: 15.5, k }); }
/** Todo lo grande que pasa por delante, con su segundo: para contar cuántas veces por segundo. */
export const PASAN = { balcones: BALCONES.map((b) => b.u), guirnaldas: GUIRNALDAS.map((g) => g.u), arcos: ARCOS.map((a) => a.u), izquierda: PORTALES.filter((p) => p.lado < 0 && p.d0 < dT).map((p) => cuando(p.d0)), derecha: PORTALES.filter((p) => p.lado > 0 && p.d0 < dT).map((p) => cuando(p.d0)) };
export const BANDA = 28.8; // m entre las franjas de luz del rascacielos
