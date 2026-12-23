// La mano de relojería. Se construye con tus longitudes: las piezas (ruedas, tornillos, horquillas) no se estiran; solo cambian las bielas.
// Unidades: largos de palma. En el marco de cada hueso, y va hacia la yema, z sale por el dorso y x es el eje en que se dobla.
import { Taller, PASO, MAT as M, circulo, redondea, caja } from './piezas.js';
import { PUL, DED, MEDIA } from './esqueleto.js';
import { azar, clamp, mix } from './util.js';
const X = [1, 0, 0], Y = [0, 1, 0], Z = [0, 0, 1], mX = [-1, 0, 0], mY = [0, -1, 0], mZ = [0, 0, -1];
// huesos de más: 20-23 metacarpos (marco del nudillo sin doblar), 24 antebrazo, 25 asiento del pulgar
export const META = 20, BRAZO = 24, ASIENTO = 25, LAMA = 26, NH = 29;

// Lleva la palma media a la tuya sin pliegues: cada columna sigue a su nudillo, y más cuanto más cerca está de ellos. Las ruedas se mueven enteras, para que sigan redondas
export function horma(nud) {
  const A = MEDIA.nud, x = nud.map(v => v[0]), c = (x[0] + x[3]) / 2 - (A[0][0] + A[3][0]) / 2; for (let f = 1; f < 4; f++) x[f] = Math.max(x[f], x[f - 1] + .6 * (A[f][0] - A[f - 1][0]));
  const D = A.map((a, f) => [a[0], clamp(x[f] - a[0], -.2, .2), clamp(nud[f][1] / a[1], .8, 1.22)]), en = (u, k) => { if (u <= D[0][0]) return D[0][k]; for (let f = 1; f < 4; f++) if (u < D[f][0]) return mix(D[f - 1][k], D[f][k], (u - D[f - 1][0]) / (D[f][0] - D[f - 1][0])); return D[3][k]; };
  const con = q => (u, v) => { const t = clamp((v - .05) / .6); return [u + q * mix(clamp(c, -.05, .05), en(u, 1), t) * t, v * mix(1, en(u, 2), t * q)]; };
  for (let q = 1; ; q *= .8) { const W = con(q), e = 1e-3; let m = 9; for (let x = -.4; x < .45; x += .03) for (let y = .01; y < 1; y += .04) { const a = W(x, y), b = W(x + e, y), d = W(x, y + e); m = Math.min(m, ((b[0] - a[0]) * (d[1] - a[1]) - (b[1] - a[1]) * (d[0] - a[0])) / e / e); } if (m > .3 || q < .1) return W; }
}
function amolda(T, i0, nud) {
  const W = horma(nud), v = T.v, fijas = T.piezas.map((q, i) => { if (i < i0 || !q.gira) return null; const [x, y] = q.gira.o, a = W(x, y), b = W(x + .06, y), c = W(x, y + .06), d = W(x - .06, y), f = W(x, y - .06), s = Math.min(1.04, Math.hypot(b[0] - d[0], b[1] - d[1]) / .12, Math.hypot(c[0] - f[0], c[1] - f[1]) / .12); q.gira = { ...q.gira, o: [a[0], a[1], q.gira.o[2]] }; return { x, y, a, s }; });
  for (let k = 0; k < v.length; k += PASO) { const i = v[k + 8]; if (i < i0) continue; const h = fijas[i], [x, y] = h ? [h.a[0] + (v[k] - h.x) * h.s, h.a[1] + (v[k + 1] - h.y) * h.s] : W(v[k], v[k + 1]); v[k] = x; v[k + 1] = y; }
}

export const GRUESO = [1.27, 1.31, 1.25, 1.1], GP = 1.42;      // grosor de cada dedo y del pulgar
export function relojeria(p, calidad = 1, o = {}) {
  const T = new Taller(calidad), r = azar(7), DENT = calidad < .8 ? .75 : 1, ord = (y, extra = 0) => clamp(.16 + y * .36 + extra);

  // Articulación. pa: hueso padre, yo: altura del eje en el padre, hi: hueso hijo, s: tamaño, k: qué ángulo la mueve
  function nudillo(pa, yo, hi, s, k, o, cola) {
    const R = .066 * s, w = .05 * s, e = .012 * s;
    // hijo: barrilete y lengüeta
    T.nueva(hi, { orden: o + .02 }); T.en([0, 0, 0], X, Y).de(M.acero).torno([[0, -w * .92], [R * .5, -w * .92], [R * .66, -w * .8], [R * .66, -w * .32], [R * .8, -w * .26], [R * .8, w * .26], [R * .66, w * .32], [R * .66, w * .8], [R * .5, w * .92], [0, w * .92]], 26);
    T.en([0, 0, 0], X, Y).de(M.laton).placa(redondea([[-R * .55, -R * .5, R * .5], [R * .4, -R * .82], [R * 1.75, -R * .62], [R * 1.75, R * .62], [R * .4, R * .82], [-R * .55, R * .5, R * .5]], R * .3), [circulo(R * .16, 10, [R * 1.18, 0])], -w * .26, w * .26, .002);
    // padre: dos carrilleras
    for (const l of [-1, 1]) { T.nueva(pa, { orden: o }); T.en([l * (w + (l < 0 ? e : 0)), yo, 0], X, Y).de(M.acero); const h = []; for (let a = -100; a <= 100; a += 200 / Math.round(12 * calidad + 4)) h.push([Math.cos(a * Math.PI / 180) * R, Math.sin(a * Math.PI / 180) * R]); T.placa([...h, ...redondea([[-cola * .55, R * .52, .02], [-cola, R * .6, .008], [-cola, -R * .6, .008], [-cola * .55, -R * .52, .02]], .01, 3)], [circulo(R * .3, 14), caja(-cola * .82, -R * .24, -R * 1.35, R * .24, R * .2)], 0, e, .0022);
      // rueda solidaria con el hijo: gira exactamente lo que gira la articulación
      T.nueva(hi, { orden: o + .05 }); T.en([l * (w + e * 1.5), 0, 0], l > 0 ? X : mX, Y).de(M.oro).engranaje(R * 1.02, Math.round(24 * DENT), 0, .011 * s, { brazos: 5, eje: R * .17, cubo: R * .36, aro: R * .13 });
      // piñón del padre, que engrana con ella
      const n1 = Math.round(24 * DENT), n2 = Math.round(9 * DENT), rp = R * 1.02 * n2 / n1 * 1.06, y2 = yo - (R * 1.02 + rp) * .955; T.nueva(pa, { orden: o + .06, gira: { o: [0, y2, 0], w: X, i: k, k: n1 / n2 } }); T.en([l * (w + e * 1.35), y2, 0], l > 0 ? X : mX, Y).de(M.acero).engranaje(rp, n2, 0, .013 * s, { brazos: 0, eje: rp * .32, alto: rp * .42 });
    }
    // eje con sus tuercas azules
    T.nueva(pa, { orden: o + .03 }); T.de(M.acero).en([0, yo, 0], X, Y).torno([[R * .15, -w - e * 2.6], [R * .15, w + e * 2.6]], 12); for (const l of [-1, 1]) T.en([l * (w + e * 2.6 + .003), yo, 0], [l, 0, 0], Y).tornillo(R * .27, M.azul, r() * 3);
    return { R, w, e };
  }
  // Rueda de cara: la que se ve de frente en el dorso y en la palma, movida por la articulación
  function cara(h, y, z, sg, R, n, k, rz, o, mat = M.oro) { T.nueva(h, { orden: o, gira: { o: [0, y, 0], w: Z, i: k, k: rz } }); T.en([0, y, z], [0, 0, sg], X).de(mat).engranaje(R, n, 0, .011, { brazos: 4, eje: false, cubo: R * .34 }); T.nueva(h, { orden: o + .01 }); T.en([0, y, z + sg * .011], [0, 0, sg], X).de(M.laton).cojinete(R * .2); }

  // Falange. L: longitud; s1, s2: tamaño de la articulación de su base y de su punta
  function falange(h, L, s1, s2, k, o, sig) {
    const R1 = .066 * s1, R2 = .066 * s2, a = R1 * 1.55, b = L - R2 * 1.25, w = .05 * s2, m = (a + b) / 2, lar = b - a, an = .044 * s2 + .004;
    // collarín, biela y muelle
    T.nueva(h, { orden: o }); T.en([0, a + .005, 0], Y, X).de(M.laton).torno([[.012, -.014], [an * 1.02, -.014], [an * 1.2, -.008], [an * 1.2, .008], [an * 1.02, .014], [.012, .014]], 28, { ovalo: .92 });
    T.en([0, a, 0], Y, X).de(M.acero).torno([[.0125, 0], [.0125, lar]], 14); if (lar > .06) { T.en().de(M.cable, .8).muelle([0, a + .02, 0], [0, b - .02, 0], .0215 * s2, .0046, Math.round(lar / .0125)); }
    // costillas: unen el collarín con las carrilleras
    for (const l of [-1, 1]) for (const z of [-1, 1]) { T.en([0, 0, 0]).de(M.acero).tubo([[l * an * .85, a, z * .026 * s2], [l * (w + .006), a + lar * .3, z * .032 * s2], [l * (w + .006), b, z * .03 * s2]], .0062 * s2, 8); }
    // puentes: dorso de acero con rayas de Ginebra, palma de latón perlado
    for (const z of [1, -1]) {
      const zz = z * .047 * s2, d = lar > .17, y0 = a + .012, y1 = d ? b - .072 * s2 : b - .012, ap = .034 * s2; if (y1 - y0 > .045) { T.nueva(h, { orden: o + .03 }); const c = y1 - y0, H = c > .1 ? [caja(-ap * .5, y0 + .03, ap * .5, y1 - .03, ap * .4)] : []; T.en([0, 0, zz], [0, 0, z], X).de(z > 0 ? M.geneva : M.perla); const q = z > 0 ? 1 : -1; T.placa(redondea([[-ap * .8, y0], [ap * .8, y0], [ap * 1.08, (y0 + y1) / 2, .04], [ap * .8, y1], [-ap * .8, y1], [-ap * 1.08, (y0 + y1) / 2, .04]].map(v => [v[0], v[1] * q, v[2]]), .009, 4), H.map(u => u.map(v => [v[0], v[1] * q])), 0, .012, .0028); for (const y of [y0 + .014, y1 - .014]) T.en([0, y, zz + z * .0115], [0, 0, z], X).tornillo(.0088 * s2 + .001, M.azul, r() * 3); }
      if (d) cara(h, b - .036 * s2, z * .044 * s2, z, .035 * s2, 16, sig, z * 1.5, o + .06, z > 0 ? M.oro : M.acero);
      // guía del cable
      T.nueva(h, { orden: o + .05 }); T.en([0, a + .004, z * (an * 1.12)], Y, X).de(M.laton).torno([[.0095, -.009], [.0135, -.006], [.0135, .006], [.0095, .009], [.0068, .006], [.0068, -.006], [.0095, -.009]], 16);
    }
  }
  // Yema: dedal torneado, uña de acero azul y almohadilla de cuero
  function yema(h, L, s, o) {
    const R1 = .066 * s, a = R1 * 1.5, q = .0635 * s, f = L + .045, ov = .86;
    T.nueva(h, { orden: o }); T.en([0, 0, 0], Y, X).de(M.laton).torno([[.012, a - .012], [q * .84, a - .012], [q * .98, a - .004], [q * .98, a + .008], [q * .84, a + .012, .4], [q * .84, a + .018, .4], [q, a + .022], [q * 1.03, a + (f - a) * .4], [q * .97, a + (f - a) * .66], [q * .78, a + (f - a) * .86], [q * .45, f - .004], [q * .16, f + .002], [0, f + .003]], 34, { ovalo: ov });
    T.nueva(h, { orden: o + .02 }); T.en([0, a + .015, 0], Y, X).de(M.acero).engranaje(q * .97, 34, -.004, .004, { brazos: 0, eje: false, alto: q * .09, punta: .3 });
    T.nueva(h, { orden: o + .05 }); T.en([0, 0, 0], Y, X); { const g = .52, m0 = a + (f - a) * .36, m1 = f - .008, P = []; for (let i = 0; i <= 8; i++) { const t = i / 8, y = mix(m0, m1, t), rr = q * (t < .5 ? 1.045 : 1.045 - .5 * (t - .5) ** 1.6); P.push([rr + .004, y]); } T.de(M.azul).torno([[q * .9, m0 - .002], ...P, [q * .6, m1 + .002]], 16, { ovalo: ov, a0: Math.PI * 1.5 - g, a1: Math.PI * 1.5 + g }); }
    T.nueva(h, { orden: o + .04 }); T.en([0, 0, 0], Y, X); { const g = .8, m0 = a + (f - a) * .22, m1 = f - .012, P = []; for (let i = 0; i <= 10; i++) { const t = i / 10; P.push([q * (1.0 + .075 * Math.sin(Math.PI * Math.min(1, t * 1.02)) - .42 * Math.max(0, t - .55) ** 1.7), mix(m0, m1, t)]); } T.de(M.cuero).torno(P, 20, { ovalo: ov, a0: Math.PI / 2 - g, a1: Math.PI / 2 + g }); }
  }

  // ---- dedos
  const GR = GRUESO;
  for (let f = 0; f < 4; f++) {
    const a = 5 + 4 * f, k = DED(f), s = GR[f], l = p.fal[f + 1], y0 = p.nud[f][1], ol = i => ord(y0 + (i ? l[0] : 0) + (i > 1 ? l[1] : 0), 0) * .92;
    // metacarpo: biela desde la palma y horquilla del nudillo
    T.nueva(META + f, { orden: ord(y0 - .3) * .92 }); const lm = .27; T.en([0, 0, 0]).de(M.acero); for (const l2 of [-1, 1]) T.tubo([[l2 * .056 * s, -.08, 0], [l2 * .05 * s, -.14, 0], [l2 * .03, -lm, .0]], .0105, 10); T.en([0, -lm, 0], Y, X).de(M.laton).torno([[0, -.03], [.03, -.03], [.042, -.02], [.042, .02], [.03, .03], [.018, .034], [.018, .12], [0, .12]], 20);
    for (const z of [1, -1]) { T.nueva(META + f, { orden: ord(y0 - .15) * .92 }); T.en([0, -.12, z * .056], [0, 0, z], X).de(z > 0 ? M.laton : M.perla).placa(redondea([[-.052 * s, -.085], [.052 * s, -.085], [.044 * s, .038], [-.044 * s, .038]], .014), [circulo(.0125, 14, [0, -.02])], 0, .013, .003, { domo: 4 }); for (const x of [-1, 1]) T.en([x * .033 * s, -.12 - .062 * z * z, z * .069], [0, 0, z], X).tornillo(.009, M.azul, r() * 3); }
    nudillo(META + f, 0, a, 1.12 * s, k, ol(0), .125); falange(a, l[0], 1.12 * s, s, k, ol(0) + .05, k + 2);
    nudillo(a, l[0], a + 1, s, k + 2, ol(1), .06); falange(a + 1, l[1], s, .88 * s, k + 2, ol(1) + .05, k + 3);
    nudillo(a + 1, l[1], a + 2, .88 * s, k + 3, ol(2), .05); yema(a + 2, l[2], .9 * s, ol(2) + .05);
  }
  // ---- pulgar
  { const l = p.fal[0], oo = .3; T.nueva(ASIENTO, { orden: oo }); T.en([0, 0, 0], Y, X).de(M.laton).torno([[0, -.125], [.05, -.125], [.088, -.09], [.108, -.036], [.113, .0], [.106, .016], [.098, .014], [.092, -.02]], 34); for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283; T.en([Math.cos(a) * .109, -.014, Math.sin(a) * .109], [Math.cos(a), .05, Math.sin(a)]).tornillo(.0095, M.azul, i); }
    T.nueva(1, { orden: oo + .04 }); T.en([0, 0, 0], Y, X).de(M.acero).esfera(.092, 32); T.en([0, .092, 0], Y, X).de(M.oro).engranaje(.105, Math.round(34 * DENT), -.007, .007, { brazos: 0, eje: false }); T.de(M.laton).torno([[.034, -.03], [.056, -.018], [.056, .02], [.04, .034]], 24);
    // cureña del metacarpo
    T.nueva(1, { orden: oo + .08 }); for (const z of [1, -1]) { const y0 = .13, y1 = l[0] - .1, q = z > 0 ? 1 : -1; T.en([0, 0, z * .064], [0, 0, z], X).de(z > 0 ? M.geneva : M.perla).placa(redondea([[-.07, y0], [.07, y0], [.076, (y0 + y1) / 2, .05], [.056, y1], [-.056, y1], [-.076, (y0 + y1) / 2, .05]].map(v => [v[0], v[1] * q, v[2]]), .014), [caja(-.034, y0 + .045, .034, y1 - .035, .02).map(v => [v[0], v[1] * q])], 0, .014, .003); for (const y of [y0 + .02, y1 - .016]) for (const x of [-1, 1]) T.en([x * .042, y, z * .077], [0, 0, z], X).tornillo(.0085, M.azul, r() * 3); }
    T.nueva(1, { orden: oo + .06 }); T.en([0, .1, 0], Y, X).de(M.acero).torno([[.016, 0], [.016, l[0] - .17]], 16); T.en().de(M.cable, .8).muelle([0, .13, 0], [0, l[0] - .09, 0], .031, .0052, 15); for (const x of [-1, 1]) for (const z of [-1, 1]) T.en([0, 0, 0]).de(M.acero).tubo([[x * .06, .1, z * .046], [x * .078, l[0] * .5, z * .05], [x * .077, l[0] - .08, z * .042]], .0095, 8);
    nudillo(1, l[0], 2, GP, PUL + 3, oo + .14, .1); falange(2, l[1], GP, GP * .95, PUL + 3, oo + .2, PUL + 5); nudillo(2, l[1], 3, GP * .95, PUL + 5, oo + .28, .06); yema(3, l[2], GP * 1.02, oo + .33); }

  // ---- palma: la máquina
  // se dibuja para una mano media y al final se amolda entera a la tuya: así los huecos nunca se pisan entre sí ni se salen de la placa
  const i0 = T.piezas.length, n = MEDIA.nud, bajo = (f, dx, dy) => [n[f][0] + dx, n[f][1] - dy], borde = e => redondea([[-.215 + e, .04 + e], [.245 - e, .04 + e], [.385 - e, .22, .1], bajo(3, .1 - e, .26), bajo(3, .06 - e, .15 + e), bajo(2, .04, .165 + e), bajo(1, 0, .175 + e), bajo(0, .04, .175 + e), bajo(0, -.085 + e, .17 + e), [-.335 + e, .62, .08], [-.265 + e, .44, .06], [-.245 + e, .2, .08]], .035, 6), CD = 40;
  const v1 = [.13, .43, .148], v2 = [-.13, .635, .118], v3 = [.225, .665, .076], v4 = [-.005, .202, .1], cy = ([x, y, R], e = 0) => circulo(R + e, CD, [x, y]);
  T.nueva(0, { orden: .12 }); T.en([0, 0, .066]).de(M.laton).placa(borde(.016), [cy(v1), cy(v2), cy(v3), cy(v4), redondea([[-.205, .33], [-.09, .36], [-.06, .46], [-.215, .5]], .03), redondea([[.185, .1], [.29, .22], [.2, .235], [.135, .12]], .025), redondea([[.0, .6], [.075, .625], [.1, .75], [.02, .775]], .025), redondea([[.33, .37], [.36, .47], [.325, .56], [.31, .48]], .02)], 0, .014, .0045, { domo: .9, cy: .4 });
  T.nueva(0, { orden: .16 }); T.en([0, 0, .078]).de(M.acero).placa(borde(0), [borde(.03)], 0, .013, .0042, { domo: .9, cy: .4 }); for (const v of [v1, v2, v3, v4]) { T.nueva(0, { orden: .15 }); T.en([v[0], v[1], .078]).de(M.oro).torno([[v[2] - .001, 0], [v[2] - .001, .006], [v[2] + .004, .0085], [v[2] + .0085, .006], [v[2] + .0105, 0]], CD); }
  T.nueva(0, { orden: .1 }); T.en([0, 0, -.004]).de(M.pavon, .45).placa(borde(.022), [], 0, .008, .002);
  const e = v => [v[0], -v[1]], bj = q => q.map(e), u1 = [.09, .46, .165], u2 = [-.125, .66, .085], u3 = [.235, .655, .07]; T.nueva(0, { orden: .12 }); T.en([0, 0, -.074], mZ, X).de(M.perla).placa(bj(borde(.012)), [bj(cy(u1)), bj(cy(u2)), bj(cy(u3)), bj(circulo(.03, 18, [-.09, .27])), bj(redondea([[.02, .1], [.2, .1], [.27, .2], [.21, .26], [.02, .2]], .03))], 0, .016, .0045, { domo: .7, cy: -.4 });
  T.nueva(0, { orden: .16 }); T.en([0, 0, -.087], mZ, X).de(M.acero).placa(bj(borde(0)), [bj(borde(.026))], 0, .012, .004, { domo: .7, cy: -.4 });
  // pilares y tornillos del borde
  const PI = [[-.175, .085], [.205, .085], [.33, .24], [.405, .45], [-.205, .29], [-.275, .56], [.3, .7], [-.28, .74]]; for (const [i, [x, y]] of PI.entries()) { T.nueva(0, { orden: .1 + i * .012 }); T.en([x, y, -.074], Z, X).de(M.laton).torno([[.02, 0], [.012, .012], [.012, .128], [.02, .14]], 14); T.en([x, y, .082], Z, X).tornillo(.0165, M.azul, r() * 3); T.en([x, y, -.09], mZ, X).tornillo(.0165, M.azul, r() * 3); }
  const rueda = (x, y, z, sg, R, n, gir, o = {}) => { T.nueva(0, { orden: .14 + y * .08, gira: { o: [x, y, 0], w: Z, ...gir } }); T.en([x, y, z], [0, 0, sg], X).de(o.mat ?? M.oro).engranaje(R, Math.round(n * DENT), 0, .012, { brazos: 5, eje: R * .1, ...o }); };
  // tren del dorso: barrilete → centro → escape; se mueve con los nudillos y late con el volante
  const C = i => DED(i), dor = { i: C(1), k: .9 }; rueda(v1[0], v1[1], .038, 1, .143, 66, dor, { brazos: 6, mat: M.oro, aro: .02 }); rueda(v1[0], v1[1], .056, 1, .05, 18, dor, { brazos: 0, mat: M.acero, eje: .014 }); rueda(v2[0], v2[1], .044, 1, .112, 48, { i: C(0), k: -1.25 }, { mat: M.laton }); rueda(v2[0] + .035, v2[1] - .03, .018, 1, .07, 30, { i: C(0), k: 2.2 }, { mat: M.acero }); rueda(v3[0], v3[1], .05, 1, .071, 15, { tic: 1 }, { mat: M.acero, alto: .016, punta: .06, brazos: 4 });
  rueda(-.0, .54, .02, 1, .085, 34, { i: C(2), k: -1.4 }, { mat: M.acero }); rueda(-.13, .41, .024, 1, .075, 28, { i: PUL + 3, k: 1.6 }, { mat: M.oro }); rueda(.23, .18, .03, 1, .07, 26, { i: C(3), k: 1.5 }, { mat: M.acero }); rueda(.05, .69, .034, 1, .06, 24, { i: C(1), k: -2.1 }, { mat: M.oro }); rueda(-.0, .205, .02, 1, .09, 40, { i: C(3), k: -1.1 }, { mat: M.laton, brazos: 4 }); rueda(.12, .17, -.052, -1, .085, 36, { i: PUL + 3, k: -1.5 }, { mat: M.laton });
  // tren de la palma
  rueda(u1[0], u1[1], -.05, -1, .158, 72, { i: C(1), k: 1.1 }, { brazos: 6, aro: .022 }); rueda(u1[0] - .05, u1[1] + .02, -.028, -1, .09, 40, { i: C(2), k: -1.9 }, { mat: M.acero }); rueda(u2[0], u2[1], -.052, -1, .08, 32, { i: C(0), k: 1.7 }, { mat: M.oro }); rueda(u3[0], u3[1], -.052, -1, .066, 26, { i: C(3), k: -1.7 }, { mat: M.acero }); T.nueva(0, { orden: .2 }); T.en([u1[0], u1[1], -.062], mZ, X).cojinete(.026); T.en([u2[0], u2[1], -.064], mZ, X).cojinete(.014); T.en([u3[0], u3[1], -.064], mZ, X).cojinete(.013); T.en([-.09, .27, -.05], mZ, X).cojinete(.017);
  // puentes atornillados
  const puente = (pts, z, sg, mat, tor, joy, o) => { T.nueva(0, { orden: o }); T.en([0, 0, z], [0, 0, sg], X).de(mat).placa(redondea(pts.map(v => [v[0], v[1] * sg, v[2]]), .03, 6), joy.map(j => circulo(j[2] * 1.5, 18, [j[0], j[1] * sg])), 0, .015, .0042, { domo: 1.6, cx: pts[0][0], cy: pts[0][1] * sg }); for (const t of tor) T.en([t[0], t[1], z + sg * .0145], [0, 0, sg], X).tornillo(.0145, M.azul, r() * 3); for (const j of joy) T.en([j[0], j[1], z + sg * .011], [0, 0, sg], X).cojinete(j[2]); };
  puente([[-.3, .49], [-.2, .475], [-.1, .6, .05], [-.09, .655, .05], [-.14, .68, .05], [-.31, .575]], .083, 1, M.geneva, [[-.255, .53]], [[v2[0], v2[1], .017]], .24);
  puente([[.3, .5], [.4, .5], [.37, .59], [.245, .72, .04], [.19, .72, .04], [.18, .66, .04]], .083, 1, M.geneva, [[.35, .54]], [[v3[0], v3[1], .013]], .25);
  puente([[-.0, .81], [.085, .81], [.115, .62, .05], [.172, .45, .05], [.13, .39, .04], [.088, .42, .04], [.04, .6, .05]], .083, 1, M.geneva, [[.042, .785]], [[v1[0], v1[1], .021]], .22);
  puente([[-.02, .735], [.06, .74], [.075, .68], [.13, .47, .05], [.09, .415, .04], [.045, .45, .04], [.0, .66]], -.09, -1, M.geneva, [[.022, .705]], [], .22);
  // volante con su espiral: late siempre
  { const [x, y] = [v4[0], v4[1]], z = .092; T.nueva(0, { orden: .2, gira: { o: [x, y, 0], w: Z, volante: 1 } }); T.en([x, y, z]).de(M.oro); const R = .098, H = [], b = 3; for (let k = 0; k < b; k++) { const h = [], a0 = k / b * 6.283, a1 = (k + 1) / b * 6.283; for (let i = 0; i <= 14; i++) { const a = mix(a0 + .06, a1 - .06, i / 14); h.push([Math.cos(a) * R * .84, Math.sin(a) * R * .84]); } for (let i = 6; i >= 0; i--) { const a = mix(a0 + .32, a1 - .32, i / 6); h.push([Math.cos(a) * R * .17, Math.sin(a) * R * .17]); } H.push(h); } T.placa(circulo(R, 60), H, 0, .0125, .003); for (let k = 0; k < 12; k++) { const a = (k + .5) / 12 * 6.283; T.en([x + Math.cos(a) * R, y + Math.sin(a) * R, z + .006], [Math.cos(a), Math.sin(a), 0]).tornillo(.0075, k % 3 ? M.oro : M.azul, k); }
    T.nueva(0, { orden: .21 }); const E = []; for (let i = 0; i <= 170 * Math.max(.6, calidad); i++) { const t = i / (170 * Math.max(.6, calidad)), a = t * 6.283 * 6.5, q = .013 + .044 * t; E.push([x + Math.cos(a) * q, y + Math.sin(a) * q, z + .019]); } T.en().de(M.azul).tubo(E, .0016, 5);
    puente([[-.2, .1], [-.15, .075], [.002, .178, .02], [.02, .205, .02], [-.004, .23, .02], [-.05, .218, .03], [-.21, .17]], z + .03, 1, M.geneva, [[-.17, .125]], [[x, y, .015]], .26); T.nueva(0, { orden: .24 }); T.en([-.17, .125, .08], Z, X).de(M.laton).torno([[.024, 0], [.024, z + .03 - .08]], 16); }

  amolda(T, i0, p.nud);
  // ---- muñeca y puño
  { const ov = .74, B = { orden: 0 }; T.nueva(0, { orden: .07 }); T.en([.02, .0, 0], Y, X).de(M.acero).esfera(.105, 34); T.de(M.laton).torno([[.05, .06], [.12, .068], [.15, .085], [.15, .105], [.12, .12], [.04, .12]], 34, { ovalo: .7 });
    const RA = .40;      // el puño abraza la muñeca de verdad: su interior es algo mayor que ella
    T.nueva(BRAZO, { orden: .035 }); T.en([0, 0, 0], Y, X).de(M.pavon, .5).torno([[RA * .83, -.1], [RA * .78, -.12], [RA * .66, -.2], [RA * .4, -.25], [.1, -.255]], 50, { ovalo: ov }); T.de(M.acero).torno([[.12, -.25], [.115, -.2], [.085, -.13], [.075, -.07]], 28);
    T.de(M.cuero).torno([[RA * .845, -.115], [RA * .848, -.094], [RA * .825, -.08], [RA * .795, -.092], [RA * .79, -.12]], 60, { ovalo: ov, ru: RA });
    T.nueva(BRAZO, B); T.en([0, 0, 0], Y, X).de(M.laton).torno([[RA * .87, -.13], [RA * .9, -.135], [RA * .92, -.15], [RA * .9, -.165], [RA * .87, -.17, .4], [RA * .87, -.182, .4], [RA * .9, -.187], [RA * .905, -.36], [RA * .955, -.56], [RA * .99, -.60], [RA * 1.045, -.612], [RA * 1.075, -.635], [RA * 1.06, -.66], [RA * 1.02, -.672], [RA * .985, -.66], [RA * .965, -.62], [RA * .9, -.45, .2]], 84, { ovalo: ov, ru: RA });
    // corona dentada, aros y remaches
    T.nueva(BRAZO, { orden: .03, gira: { o: [0, 0, 0], w: Y, i: C(1), k: 0 } }); { const q = 60, P = []; for (let k = 0; k < q; k++) for (const [u, h] of [[0, 0], [.3, 0], [.42, 1], [.72, 1]]) { const a = (k + u) / q * 6.283, rr = RA * (.885 + .035 * h); P.push([Math.cos(a) * rr, Math.sin(a) * rr * ov]); } T.en([0, -.118, 0], Y, X).de(M.acero).placa(P, [circulo(RA * .7, 40).map(v => [v[0], v[1] * ov])], -.012, .0, .002); }
    for (const [y, k] of [[-.235, 0], [-.52, .06]]) { T.nueva(BRAZO, { orden: .02 }); const q = RA * (.905 + k * .55); T.en([0, y, 0], Y, X).de(M.acero).torno([[q, -.026], [q + .008, -.024], [q + .0115, -.018], [q + .0115, .018], [q + .008, .024], [q, .026]], 84, { ovalo: ov }); for (let i = 0; i < 18; i++) { const a = i / 18 * 6.283, c = Math.cos(a), s = Math.sin(a), nn = [c * ov, 0, s]; T.en([c * (q + .011), y, -s * (q + .011) * ov], [nn[0], 0, -nn[2]]).tornillo(.0105, i % 2 ? M.laton : M.azul, i); } }
    // cartela con ventana en el dorso y en la cara interna: rueda grande a la vista
    for (const z of [1, -1]) { const zz = z * (RA * .915 * ov), y = -.378; T.nueva(BRAZO, { orden: .025 }); T.en([0, y, zz], [0, 0, z], X).de(M.geneva).placa(redondea([[-.15, -.075], [.15, -.075], [.175, 0, .05], [.15, .075], [-.15, .075], [-.175, 0, .05]], .02), [circulo(.058, 34), circulo(.03, 24, [.092, 0]), circulo(.03, 24, [-.092, 0])], 0, .017, .004); for (const x of [-1, 1]) for (const v of [-1, 1]) T.en([x * .135, y + v * .053, zz + z * .0165], [0, 0, z], X).tornillo(.0105, M.azul, r() * 3); T.en([0, y, zz - z * .012], [0, 0, z], X).de(M.pavon, .4).placa(caja(-.14, -.065, .14, .065, .02), [], 0, .014, .002);
      T.nueva(BRAZO, { orden: .03, gira: { o: [0, y, 0], w: Z, i: C(2), k: 1.2 } }); T.en([0, y, zz + z * .003], [0, 0, z], X).de(M.oro).engranaje(.055, Math.round(30 * DENT), 0, .011, { brazos: 5, eje: .0085 }); for (const x of [-1, 1]) { T.nueva(BRAZO, { orden: .03, gira: { o: [x * .092, y, 0], w: Z, i: C(x < 0 ? 0 : 3), k: -2.1 } }); T.en([x * .092, y, zz + z * .003], [0, 0, z], X).de(M.acero).engranaje(.028, 15, 0, .011, { brazos: 0, eje: .006 }); } }
    // forro de cuero que asoma sobre la piel
    T.nueva(BRAZO, B); T.en([0, 0, 0], Y, X).de(M.cuero).torno([[RA * .97, -.6], [RA * .985, -.66], [RA * 1.0, -.70], [RA * .985, -.722], [RA * .955, -.724], [RA * .93, -.7], [RA * .92, -.6]], 72, { ovalo: ov, ru: RA });
    // lamas: el paso de la palma al puño, como en un guantelete. Cada una gira un poco menos que la mano
    for (let i = 0; i < 3; i++) { const q = RA * [.80, .745, .70][i], y = [-.135, -.085, -.035][i], v = [.72, .66, .56][i]; T.nueva(LAMA + i, { orden: .05 + i * .02 }); T.en([.012 * i, 0, 0], Y, X).de(i === 1 ? M.acero : M.laton).torno([[q * .955, y - .05, .3], [q, y - .04], [q * 1.0, y + .012], [q * .985, y + .03], [q * .955, y + .036], [q * .93, y + .028, .5], [q * .93, y - .05, .2]], 72, { ovalo: v }); for (const x of [-1, 1]) T.en([.012 * i + x * q * 1.0, y - .004, 0], [x, 0, 0], Y).tornillo(.017, M.azul, i); for (let k = 0; k < 14; k++) { const a = (k + .5) / 14 * 6.283, c = Math.cos(a), z = Math.sin(a); T.en([.012 * i + c * q, y - .006, z * q * v], [c * v, 0, z]).tornillo(.0065, i === 1 ? M.laton : M.acero, k); } }
    // el antebrazo: no se pinta, pero tapa lo que queda detrás y recibe la sombra del puño
    if (!o.peana) { T.nueva(BRAZO, B); T.en([0, 0, 0], Y, X).de(10).torno([[RA * .86, -.58], [RA * .86, -.72], [RA * .87, -1.0], [RA * .88, -1.3]], 40, { ovalo: ov }); }
    else { T.nueva(BRAZO, B); T.en([0, 0, 0], Y, X).de(M.pavon).torno([[0, -.71], [RA * .95, -.71]], 60, { ovalo: ov }); T.en([0, 0, 0], Y, X).de(M.laton).torno([[.06, -.7], [.06, -.86], [.1, -.875], [.1, -.9], [.055, -.92], [.05, -1.5], [.09, -1.54], [.3, -1.575], [.42, -1.6], [.42, -1.63], [0, -1.63]], 60); }
  }
  return T.fin();
}
// Los tendones: cada uno pasa por estas guías. [hueso, punto]
export function tendones(p) {
  const L = [], f0 = (h, y, z) => [h, [0, y, z]];
  for (let f = 0; f < 4; f++) { const a = 5 + 4 * f, s = GRUESO[f], l = p.fal[f + 1]; for (const z of [1, -1]) { const g = (h, y, q) => [h, [0, y, z * .0505 * q]]; L.push({ dedo: f, z, i: DED(f), P: [[BRAZO, [(-.09 + .06 * f), -.1, z * .1]], [0, [-.06 + .055 * f, .09, z * .105]], [META + f, [0, -.19, z * .072]], [META + f, [0, -.03, z * .085 * s]], g(a, .066 * 1.12 * s * 1.55 + .004, 1.06 * s), [a, [0, l[0] - .03, z * .078 * s]], g(a + 1, .066 * s * 1.55 + .004, .95 * s), [a + 1, [0, l[1] - .02, z * .066 * s]], [a + 2, [0, .066 * .9 * s * 1.5, z * .054 * s]]] }); } }
  const l = p.fal[0]; for (const z of [1, -1]) L.push({ dedo: 4, z, i: PUL + 5, P: [[0, [-.12, .13, z * .1]], [ASIENTO, [0, -.03, z * .1]], [1, [0, .12, z * .078]], [1, [0, l[0] - .02, z * .088]], [2, [0, .12, z * .058]], [2, [0, l[1] - .02, z * .08]], [3, [0, .105, z * .062]]] });
  return L;
}
