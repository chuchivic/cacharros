// La mano de porcelana: bizcocho fino y vidriado, con azul de cobalto y filo de oro. Cada articulación es una bola del mismo barro; las grietas las pone el dibujo, donde más se dobla.
import { Taller, MAT as M } from './piezas.js';
import { META, BRAZO, ASIENTO } from './relojeria.js';
import { directa, NP } from './esqueleto.js';
import { esculpe, une, quita, corta, bola, huevo, palo } from './bulto.js';
import { clamp, mix, suave } from './util.js';
const X = [1, 0, 0], Y = [0, 1, 0], S = [1, 1.05, 1, .86];
export function porcelana(p, calidad = 1, o = {}) {
  const T = new Taller(calidad), C = calidad < .6 ? .018 : calidad < .8 ? .0145 : .0115, q0 = directa(p, new Float64Array(NP));
  // tramo de dedo: cintura fina, extremos que abrazan la bola y yema con su uña. La altura va en cada vértice: por ahí sabe el dibujo qué articulación tiene cerca
  const tramo = (h, L, s, or, punta) => {
    const R = .083 * s, B = .073 * s, y0 = B * .30, y1 = punta ? L : L - B * .34; T.nueva(h, { orden: or }); T.de(M.porcelana);
    esculpe(T, (x, y, z) => { const t = clamp((y - y0) / (y1 - y0)), w = R * (punta ? mix(1.03, .86, t ** 1.6) + .07 * Math.sin(clamp((t - .35) / .6) * 3.14) : 1.04 - .17 * Math.max(0, Math.sin(t * 3.1416))), za = z < 0 && punta ? 1 + .12 * Math.sin(clamp((t - .2) / .75) * 3.14) : 1, k = Math.hypot(x, z / (.93 * za)); let d = (k - w) * .95;
      if (punta) { const c = L - R * .9; if (y > c) d = (Math.hypot(k, (y - c) * .94) - w) * .94; if (z > 0) { const u = x / (.058 * s), v = (y - L + .088 * s) / (.082 * s), n = (Math.abs(u) ** 2.6 + Math.abs(v) ** 2.6) ** .3846; d -= .0075 * suave(1.16, .84, n); }; } else d = corta(d, y - y1, .05);
      d = corta(d, y0 - y, .05); d = quita(d, bola(x, y, z, B + .003), .034); if (!punta) d = quita(d, bola(x, y - L, z, B + .003), .034); return d; }, [[-R * 1.3, -.01, -R * 1.3], [R * 1.3, L + .02, R * 1.3]], C * .62, (P, n, c) => [c, clamp(P[1] / L)]);
    T.nueva(h, { orden: or - .02 }); T.en([0, 0, 0], X, Y).de(M.porcelana, .8).torno(Array.from({ length: 17 }, (_, k) => { const a = -Math.PI / 2 + Math.PI * k / 16; return [Math.max(0, Math.cos(a) * B), Math.sin(a) * B]; }), 30, { ru: 0, bola: 1 }); };
  for (let f = 0; f < 4; f++) { const a = 5 + 4 * f, l = p.fal[f + 1], s = S[f]; tramo(a, l[0], s, .34, false); tramo(a + 1, l[1], s * .93, .52, false); tramo(a + 2, l[2], s * .86, .7, true); }
  { const l = p.fal[0]; tramo(1, l[0], 1.34, .26, false); tramo(2, l[1], 1.16, .44, false); tramo(3, l[2], 1.06, .62, true); }
  // palma llena, con sus dos montes y el valle de en medio
  { const c = p.cmc, K = [5, 9, 13, 17].map(i => q0.P[i]), RY = K.map((k, f) => [[-.115 + .075 * f, .085, -.01], [k[0], k[1] - .055, k[2] - .004]]), bloque = (x, y, z) => { let d = .4; for (let f = 0; f < 4; f++) d = une(d, palo(x, y, z, RY[f][0], RY[f][1], t => mix(.118, .090 * S[f], t) + .016 * Math.sin(t * 3.14), .95), .10); d = une(d, palo(x, y, z, [-.07, .10, -.05], [c[0] + .05, c[1] + .06, c[2] + .03], t => mix(.10, .082, t)), .09); d = une(d, huevo(x + .15, y - .36, z + .075, .12, .24, .085), .09); d = une(d, huevo(x - .24, y - .32, z + .06, .10, .24, .08), .09); d = quita(d, huevo(x - .04, y - .60, z + .205, .15, .24, .09), .08);
      for (let f = 0; f < 4; f++) d = quita(d, bola(x - K[f][0], y - K[f][1], z - K[f][2], .073 * S[f] + .004), .042); d = quita(d, bola(x, y, z + .005, .134), .04); return quita(d, bola(x - c[0], y - c[1], z - c[2], .102), .042); };
    T.nueva(0, { orden: .18 }); T.en().de(M.pintada); esculpe(T, bloque, [[-.44, -.03, -.24], [.62, 1.14, .21]], C, (P, n, k) => [k, P[1]]);
    T.nueva(ASIENTO, { orden: .22 }); T.en([0, 0, 0], X, Y).de(M.porcelana).esfera(.098, 34); T.nueva(0, { orden: .1 }); T.en([0, 0, -.005], X, Y).de(M.porcelana).esfera(.125, 36); }
  // ---- puño: el pie de una taza, con su cenefa y dos filos de oro
  { const RA = .40, ov = .74, a = { ovalo: ov, ru: RA }; T.nueva(BRAZO, { orden: .02 }); T.en([0, 0, 0], Y, X).de(M.pintada).torno([[.10, -.06, .3], [.125, -.052, .8], [.15, -.058], [RA * .5, -.074], [RA * .68, -.088], [RA * .80, -.108], [RA * .86, -.14], [RA * .855, -.2], [RA * .845, -.28], [RA * .85, -.38], [RA * .875, -.47], [RA * .925, -.55], [RA * 1.0, -.61], [RA * 1.07, -.645], [RA * 1.10, -.66]], 100, a);
    T.nueva(BRAZO, { orden: 0 }); T.en([0, 0, 0], Y, X).de(M.oro).torno([[RA * 1.098, -.654], [RA * 1.112, -.66], [RA * 1.115, -.671], [RA * 1.10, -.68], [RA * 1.08, -.679], [RA * 1.02, -.655]], 90, a); T.nueva(BRAZO, { orden: .03 }); T.en([0, 0, 0], Y, X).de(M.oro).torno([[RA * .845, -.132], [RA * .872, -.128], [RA * .884, -.14], [RA * .876, -.153], [RA * .85, -.156]], 80, a); T.nueva(BRAZO, { orden: .01 }); T.en([0, 0, 0], Y, X).de(M.porcelana, .35).torno([[RA * 1.06, -.655], [RA * .99, -.62], [RA * .9, -.56], [RA * .86, -.48]], 70, a);
    if (!o.peana) { T.nueva(BRAZO, { orden: 0 }); T.en([0, 0, 0], Y, X).de(10).torno([[RA * .86, -.58], [RA * .86, -.72], [RA * .87, -1.0], [RA * .88, -1.3]], 40, { ovalo: ov }); } else { T.nueva(BRAZO, { orden: 0 }); T.en([0, 0, 0], Y, X).de(M.porcelana).torno([[RA * .84, -.6], [.2, -.7], [.09, -.78], [.07, -1.0], [.065, -1.42], [.1, -1.5], [.3, -1.55], [.40, -1.575], [.41, -1.60], [.39, -1.62], [0, -1.62]], 64); } }
  const g = T.fin(); g.tipo = 'porcelana'; g.tend = []; g.grieta = true; return g;
}
