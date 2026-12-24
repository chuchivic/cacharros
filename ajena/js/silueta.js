// La silueta de tu mano de verdad, en cápsulas: lo que hay que borrar del vídeo. Se hace con los puntos medidos, no con la mano dibujada.
import { mix, clamp } from './util.js';
// medio ancho en cada punto, en largos de palma. Algo generoso: sobrar un poco no se nota; que asome un borde de piel, sí
const R = [.30, .22, .175, .15, .135, .175, .14, .125, .118, .175, .14, .125, .118, .168, .135, .12, .112, .16, .12, .11, .1];
const L = [[0, 1, .27, .22, .2], [1, 2, 0, 0, .35], [2, 3, 0, 0, .6], [3, 4, 0, 0, .85, 1], [0, 5, .27, .19, .3], [0, 9, .30, .19, .3], [0, 13, .30, .185, .3], [0, 17, .28, .18, .3], [17, 0, .17, .2, .3, 0, .13], [5, 9, .19, .19, .42], [9, 13, .19, .185, .42], [13, 17, .185, .175, .4], [1, 5, .19, .18, .35], ...[5, 9, 13, 17].flatMap(a => [[a, a + 1, 0, 0, .5], [a + 1, a + 2, 0, 0, .7], [a + 2, a + 3, 0, 0, .88, 1]])];
// llena el tampón y devuelve cuántas. avance 0..1.. : la transformación recorre la mano; vis: cuánto se borra en total
export function silueta(V, n, m, monta, vis = 1) {
  const O = m.O, C = m.J.C, e = O.esc, z0 = -(C[0][2] + C[9][2]) / 2, k = i => clamp(z0 / -C[i][2], .75, 1.5) * e; const pon = (ax, ay, ar, av, bx, by, br, t) => { V.set([ax, ay, ar, av, bx, by, br, t], n * 8); n++; };
  const ux = O.x[17] - O.x[5], uy = O.y[17] - O.y[5], ul = Math.hypot(ux, uy) || 1;
  for (const [a, b, ra, rb, or, punta, lado] of L) { const av = clamp((monta * 1.36 - or * .98) / .3) * vis; let x = O.x[b], y = O.y[b]; if (punta) { const dx = x - O.x[a], dy = y - O.y[a], l = Math.hypot(dx, dy) || 1; x += dx / l * .045 * e; y += dy / l * .045 * e; } const lx = lado ? ux / ul * lado * e * Math.min(1, ul / e * 1.4) : 0, ly = lado ? uy / ul * lado * e * Math.min(1, ul / e * 1.4) : 0; pon(O.x[a] + lx * .35, O.y[a] + ly * .35, (ra || R[a]) * k(a), Math.max(av, .001), x + lx, y + ly, (rb || R[b]) * k(b), 0); }
  const b = m.brazo2 || [0, -1], w = clamp(m.anchoB || .38, .24, .66), d = m.desB || 0, X = O.x[0] - b[1] * d * e, Y = O.y[0] + b[0] * d * e, l = .6 * (m.hB ?? 1); pon(X, Y, w * 1.02 * k(0), Math.max(.001, clamp(monta * 5) * vis), X + b[0] * l * e, Y + b[1] * l * e, w * 1.06 * k(0), 3);      // hasta el puño, con corte recto: el borde queda debajo del reborde
  pon(X + b[0] * .3 * e, Y + b[1] * .3 * e, Math.max(.40, w * 1.3) * k(0), 1, X + b[0] * 4.5 * e, Y + b[1] * 4.5 * e, w * 3 * k(0), 2);      // ancho: una manga suelta abulta mucho más que el brazo
  return n;
}
