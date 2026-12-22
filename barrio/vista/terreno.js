// Suelo, calles, arroyo, monte y peana
import { M, Geo } from './geo.js';
import { RW, SW, CW, BOX, XO, S } from '../sim/ciudad.js';
import { azar } from '../sim/azar.js';

export const COL = {
  asfalto: [.53, .515, .5], acera: [.72, .69, .64], bordillo: [.83, .8, .75], losa: [.76, .7, .61], adoquin: [.66, .59, .51], hierba: [.52, .54, .37], hierba2: [.56, .57, .39], tierra: [.62, .5, .37], arena: [.78, .67, .5],
  roca: [.62, .6, .57], pintura: [.88, .86, .8], rail: [.3, .29, .29], madera: [.5, .37, .27], maderaO: [.33, .24, .18], agua: [.26, .37, .38], granito: [.73, .7, .64], pizarra: [.45, .47, .5], hierro: [.2, .21, .22],
};
// Terreno completo: el pueblo que da la simulación, más la ladera de Abantos al norte
export function relieve(C) {
  const L = C.limites, zN = C.hz[0] - CW - 1.2, r = azar('monte·' + C.semilla), f = [r.en(0, 6), r.en(0, 6), r.en(0, 6), r.en(0, 6)], cx = r.en(-14, 10);
  const monte = (x, z) => { const k = Math.max(0, zN - z) / (zN - L.z0); if (k <= 0) return 0; const cim = 8.6 * Math.exp(-(((x - cx) / 40) ** 2)) + 4.2 * Math.exp(-(((x - cx - 42) / 22) ** 2)) + 2.2; return k ** 1.45 * (cim + 1.1 * Math.sin(x * .16 + f[0]) * k + .8 * Math.sin(x * .31 + z * .2 + f[1]) + .5 * Math.sin(z * .5 + x * .1 + f[2])); };
  const zS = C.hz[C.hz.length - 1];
  const cauce = (x, z) => { if (z < zS + CW + .3) return 0; const d = Math.abs(z - C.zRio(x)), w = C.anchoRio; return d < w + .75 ? -.62 * (1 - Math.max(0, (d - w + .55) / 1.3)) ** 1 * (d < w - .55 ? 1 : 1) : 0; };
  const H = (x, z) => C.altura(x, z) + monte(x, z) + Math.max(-.62, cauce(x, z));
  H.monte = monte; H.zN = zN; H.agua = x => C.altura(x, C.zRio(x)) - .3;
  const pu = C.puentes;
  const arco = (p, z) => { const t = Math.max(0, Math.min(1, (z - p.z0) / (p.z1 - p.z0))); return p.y0 + (p.y1 - p.y0) * t + .12 * (1 - t) + .05 + .42 * Math.sin(Math.PI * t); };
  H.arco = arco;
  H.suelo = (x, z) => {
    for (const p of pu) if (Math.abs(x - p.x) < .75 && z > p.z0 && z < p.z1) return arco(p, z);
    const s = C.superficie(x, z);
    if (z > zS + CW) return H(x, z) + .02;
    if (s === S.CALZADA || s === S.PASO) return C.altura(x, z) + .02;
    if (s === S.TARIMA) { const p = C.superficie(x, z + .8) === S.CALZADA || C.superficie(x, z - .8) === S.CALZADA; return C.altura(x, z) + (p ? .15 : .12); }
    return s === S.NADA ? H(x, z) + .02 : C.altura(x, z) + .12;
  };
  return H;
}

export function terreno(C, H, geoDe, plano) {
  const L = C.limites, h = C.altura, zS = C.hz[C.hz.length - 1] + CW, zN = C.hz[0] - CW, xO = C.vx[0] - CW, xE = C.vx[C.vx.length - 1] + CW, r = azar('suelo·' + C.semilla);
  const g = plano;                                       // geometría general (sin recorte por trozos)
  // tierra bajo el pueblo, márgenes, monte y vega
  g.pinta(COL.tierra, M.TIERRA); g.manto(xO, zN, xE, zS, h, -.32, 0, 4);
  g.pinta(COL.hierba, M.HIERBA);
  g.manto(L.x0, zN, xO, zS, H, 0, 0, 1.8); g.manto(xE, zN, L.x1, zS, H, 0, 0, 1.4); g.manto(L.x0, L.z0, L.x1, zN, H, 0, 0, 1.25);
  const zr0 = zS + 1.6, zr1 = zS + 9.8; g.manto(L.x0, zS, L.x1, zr0, H, 0, 0, 1.6);
  for (let k = 0; k < 24; k++) g.manto(L.x0, zr0 + (zr1 - zr0) * k / 24, L.x1, zr0 + (zr1 - zr0) * (k + 1) / 24, H, 0, 0, 1.1);
  g.manto(L.x0, zr1, L.x1, L.z1, H, 0, 0, 1.8);
  // agua del arroyo
  g.pinta(COL.agua, 17); { const pts = []; for (let x = L.x0; x <= L.x1 + .01; x += (L.x1 - L.x0) / 110) pts.push([x, C.zRio(x)]); g.cinta(pts, C.anchoRio * 2 + .9, (x) => H.agua(x), 0); }
  // piedras de la orilla
  g.pinta(COL.roca, M.ROCA); for (let q = 0; q < 170; q++) { const x = r.en(L.x0 + .5, L.x1 - .5), l = r.si(.5) ? 1 : -1, z = C.zRio(x) + l * (C.anchoRio + r.en(-.25, .55)), t = r.en(.08, .3); g.esfera(x, H(x, z) + t * .1, z, t, 6, r.en(.5, .8)); }
  // peñas de Abantos
  for (let q = 0; q < 90; q++) { const x = r.en(L.x0 + 1, L.x1 - 1), z = r.en(L.z0 + 1, zN - 1.5), t = r.en(.15, .8) * (z < zN - 10 ? 1.4 : .7); g.pinta([.6 + r.en(-.05, .06), .58, .55], M.ROCA); g.esfera(x, H(x, z) + t * .12, z, t, 7, r.en(.55, .95)); }
  // peana: corte de tierra y marco de madera
  const y0 = -3.4; H.yBase = y0; const P = [[L.x0, L.z0], [L.x0, L.z1], [L.x1, L.z1], [L.x1, L.z0]];
  g.pinta([.5, .4, .31], M.ROCA);
  for (let k = 0; k < 4; k++) { const a = P[k], b = P[(k + 1) % 4], n = 60; for (let i = 0; i < n; i++) { const p = [a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n], q = [a[0] + (b[0] - a[0]) * (i + 1) / n, a[1] + (b[1] - a[1]) * (i + 1) / n]; g.quad([p[0], y0, p[1]], [q[0], y0, q[1]], [q[0], H(...q), q[1]], [p[0], H(...p), p[1]]); } }
  g.pinta(COL.madera, M.MADERA); const m = 1.1, yb = y0 - .5, yt = y0 + 1.55;
  g.caja(L.x0 - m, yb, L.z1, L.x1 + m, yt, L.z1 + m); g.caja(L.x0 - m, yb, L.z0 - m, L.x1 + m, yt, L.z0); g.caja(L.x0 - m, yb, L.z0, L.x0, yt, L.z1); g.caja(L.x1, yb, L.z0, L.x1 + m, yt, L.z1);
  g.pinta(COL.maderaO, M.MADERA); g.caja(L.x0 - m - .25, yb - .35, L.z0 - m - .25, L.x1 + m + .25, yb, L.z1 + m + .25);
  H.marco = { x0: L.x0 - m, x1: L.x1 + m, z0: L.z0 - m, z1: L.z1 + m, yt, yb: yb - .35 };

  // ── Calzadas ──
  const tira = (x0, z0, x1, z1, alto, falda, paso) => { const q = geoDe((x0 + x1) / 2, (z0 + z1) / 2); return { q, haz: (col, mat) => { q.pinta(col, mat); q.manto(x0, z0, x1, z1, h, alto, falda, paso || 2); } }; };
  for (const n of C.cruces) {
    tira(n.x - RW, n.z - RW, n.x + RW, n.z + RW, .02, 0, 1.6).haz(COL.asfalto, M.ASFALTO);
    for (const [k, dx, dz] of [['E', 1, 0], ['O', -1, 0], ['S', 0, 1], ['N', 0, -1]]) {
      const e = n.brazos[k], x0 = dx ? n.x + (dx > 0 ? RW : -CW) : n.x - RW, z0 = dz ? n.z + (dz > 0 ? RW : -CW) : n.z - RW, x1 = dx ? x0 + SW : n.x + RW, z1 = dz ? z0 + SW : n.z + RW;
      if (e && !e.peatonal) tira(x0, z0, x1, z1, .02, 0).haz(COL.asfalto, M.ASFALTO); else tira(x0, z0, x1, z1, .12, .16).haz(e ? COL.adoquin : COL.acera, e ? M.ADOQUIN : M.LOSA);
    }
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) acera(n.x + (sx > 0 ? RW : -CW), n.z + (sz > 0 ? RW : -CW), n.x + (sx > 0 ? CW : -RW), n.z + (sz > 0 ? CW : -RW), sx > 0 ? 'o' : 'e', sz > 0 ? 'n' : 's');
  }
  function acera(x0, z0, x1, z1, b1, b2) {
    const t = tira(x0, z0, x1, z1, .12, .16); t.haz(COL.acera, M.LOSA); const q = t.q; q.pinta(COL.bordillo, M.LISO); const k = .13;
    for (const b of [b1, b2]) if (b === 'o') q.manto(x0, z0, x0 + k, z1, h, .128, .02, 2); else if (b === 'e') q.manto(x1 - k, z0, x1, z1, h, .128, .02, 2); else if (b === 'n') q.manto(x0, z0, x1, z0 + k, h, .128, .02, 2); else if (b === 's') q.manto(x0, z1 - k, x1, z1, h, .128, .02, 2);
  }
  for (const e of C.aristas) {
    const X = e.eje === 'x', a = X ? e.a.x + CW : e.a.z + CW, b = X ? e.b.x - CW : e.b.z - CW, c = X ? e.a.z : e.a.x;
    if (e.peatonal) {
      tira(a, c - CW, b, c + CW, .12, .16).haz(COL.adoquin, M.ADOQUIN); const q = geoDe((a + b) / 2, c); q.pinta(COL.bordillo, M.LOSA); q.manto(a, c - .16, b, c + .16, h, .126, 0, 2); q.manto(a, c - CW, b, c - CW + .5, h, .125, 0, 2); q.manto(a, c + CW - .5, b, c + CW, h, .125, 0, 2); continue;
    }
    const T = (u0, w0, u1, w1, alto, f, p) => X ? tira(u0, c + w0, u1, c + w1, alto, f, p) : tira(c + w0, u0, c + w1, u1, alto, f, p);
    T(a, -RW, b, RW, .02).haz(COL.asfalto, M.ASFALTO);
    if (X) { acera(a, c - CW, b, c - RW, 's'); acera(a, c + RW, b, c + CW, 'n'); } else { acera(c - CW, a, c - RW, b, 'e'); acera(c + RW, a, c + CW, b, 'o'); }
    // línea de aparcamiento
    if (e.aparca) for (let t = a + 2.2; t < b - 2; t += 2) T(t, e.aparca * 1.52 - (e.aparca > 0 ? .9 : 0), t + .05, e.aparca * 1.52 + (e.aparca > 0 ? 0 : .9), .026, 0).haz([.7, .69, .65], M.LISO);
  }
  // pasos de peatones y líneas de detención
  for (const p of C.pasos) {
    const n = p.cruce, o = { E: [1, 0], O: [-1, 0], S: [0, 1], N: [0, -1] }[p.brazo], q = geoDe(n.x, n.z); q.pinta(COL.pintura, M.ASFALTO);
    for (let k = 0; k < 7; k++) { const u = -RW + .12 + k * (2 * RW - .24 + .16) / 7, w = .28, c0 = XO - .48, c1 = XO + .48; if (o[0]) q.manto(n.x + Math.min(o[0] * c0, o[0] * c1), n.z + u, n.x + Math.max(o[0] * c0, o[0] * c1), n.z + u + w, h, .03, 0, 2); else q.manto(n.x + u, n.z + Math.min(o[1] * c0, o[1] * c1), n.x + u + w, n.z + Math.max(o[1] * c0, o[1] * c1), h, .03, 0, 2); }
    if (n.semaforo) { const d = BOX + .02; if (o[0]) q.manto(n.x + o[0] * d - .05, n.z + (o[0] > 0 ? -RW : 0) + .1, n.x + o[0] * d + .05, n.z + (o[0] > 0 ? 0 : RW) - .1, h, .03, 0, 2); else q.manto(n.x + (o[1] > 0 ? 0 : -RW) + .1, n.z + o[1] * d - .05, n.x + (o[1] > 0 ? RW : 0) - .1, n.z + o[1] * d + .05, h, .03, 0, 2); }
  }
  // raíles
  const vistos = new Set();
  for (const bu of C.tranvia.bucles) bu.forEach((c, i) => {
    const s = bu[(i + 1) % bu.length], e = c.sale.find(q => q.a === s), pc = [], pe = e.pts; for (let t = 0; t <= 8; t++) pc.push([c.x + c.dx * c.L * t / 8, c.z + c.dz * c.L * t / 8]);
    for (const [k, pts] of [['c' + c.id, pc], ['e' + e.id, pe]]) { if (vistos.has(k)) continue; vistos.add(k); const q = geoDe(...pts[4]); q.pinta([.5, .49, .48], M.ASFALTO); q.cinta(pts, .92, h, .024); for (const l of [-.27, .27]) { const lp = pts.map((p, j) => { const a = pts[Math.max(0, j - 1)], b = pts[Math.min(pts.length - 1, j + 1)], dx = b[0] - a[0], dz = b[1] - a[1], m2 = Math.hypot(dx, dz); return [p[0] - dz / m2 * l, p[1] + dx / m2 * l]; }); q.pinta(COL.rail, M.LISO); q.cinta(lp, .075, h, .031); } }
  });

  // ── Interior de las manzanas ──
  for (let f = 0; f < C.hz.length - 1; f++) for (let c = 0; c < C.vx.length - 1; c++) {
    if (c < 2 && f >= 2) continue; const x0 = C.vx[c] + CW, x1 = C.vx[c + 1] - CW, z0 = C.hz[f] + CW, z1 = C.hz[f + 1] - CW, k = c + ',' + f;
    const plaza = C.ayto.celda === k, cole = C.cole.celda === k, jar = C.jardin.x0 === x0 && C.jardin.z0 === z0, villa = C.detalles.some(d => d.t === 'cesped' && Math.abs(d.x0 - x0) < .1 && Math.abs(d.z0 - z0) < .1);
    const T = tira(x0, z0, x1, z1, .12, 0, 1.6); T.haz(plaza ? COL.losa : cole ? COL.arena : jar ? COL.arena : villa ? COL.hierba2 : [.66, .6, .52], plaza ? M.LOSA : cole || jar ? M.GRAVA : villa ? M.HIERBA : M.ADOQUIN); const q = T.q;
    if (plaza) { const p = C.templete, D = C.zonas.plaza; q.pinta(COL.adoquin, M.ADOQUIN); for (const [a, b] of [[3.1, 2.75]]) anillo(q, p.x, p.z, b, a, h, .127, D); q.pinta([.6, .5, .43], M.LOSA); q.manto(x0, D.z0, x1, D.z0 + .95, h, .125, 0, 2); q.manto(x0, z1 - .3, x1, z1, h, .125, 0, 2); }
    if (jar) { const J = C.jardin; for (const [a, b, c2, d] of [[x0 + .7, z0 + .7, J.cx - 1.1, J.cz - 1.5], [J.cx + 1.1, z0 + .7, x1 - .7, J.cz - 1.5], [x0 + .7, J.cz + 1.9, J.cx - 1.1, z1 - .7], [J.cx + 1.1, J.cz + 1.9, x1 - .7, z1 - .7]]) if (c2 - a > 1 && d - b > .5) { q.pinta(COL.hierba, M.HIERBA); q.manto(a, b, c2, d, h, .15, .05, 1.5); } q.pinta([.72, .55, .4], M.GRAVA); q.manto(x0 + 1.2, J.cz - .8, x0 + 4.6, J.cz + .8, h, .13, 0, 2); q.manto(x1 - 4.2, J.cz - 1.1, x1 - 2, J.cz + 1.1, h, .13, 0, 2); }
    if (cole) { const p = C.pistas; q.pinta([.6, .4, .32], M.ASFALTO); q.manto(p.x0, p.z0, p.x1, p.z1, h, .13, 0, 1.5); q.pinta(COL.pintura, M.LISO); const l = (a, b, c2, d) => q.manto(a, b, c2, d, h, .138, 0, 2); l(p.x0, p.z0, p.x1, p.z0 + .06); l(p.x0, p.z1 - .06, p.x1, p.z1); l(p.x0, p.z0, p.x0 + .06, p.z1); l(p.x1 - .06, p.z0, p.x1, p.z1); l((p.x0 + p.x1) / 2 - .03, p.z0, (p.x0 + p.x1) / 2 + .03, p.z1); anillo(q, (p.x0 + p.x1) / 2, (p.z0 + p.z1) / 2, .8, .86, h, .138); }
  }
  // La Lonja: losas enormes en damero de granito
  { const d = C.detalles.find(q => q.t === 'lonja'), b = C.mona, q = geoDe(d.x0 + 4, d.z0 + 4); q.pinta([.74, .71, .65], M.LOSA); q.manto(d.x0, d.z0, d.x1, d.jz, h, .12, 0, 1.8); q.manto(d.x0, d.jz, b.x0, d.z1, h, .12, 0, 1.8); q.manto(b.x1 + .9, d.jz, d.x1, d.z1, h, .12, 0, 1.8); q.pinta([.62, .59, .54], M.LISO); for (let x = d.x0 + 3; x < d.x1 - 1; x += 4.2) q.manto(x, d.z0, x + .16, b.z0, h, .126, 0, 2); q.manto(d.x0, d.z0 + 2.6, d.x1, d.z0 + 2.76, h, .126, 0, 2); q.manto(d.x0 + 2.6, b.z0, d.x0 + 2.76, d.z1, h, .126, 0, 2); q.pinta(COL.arena, M.GRAVA); q.manto(b.x0, d.jz, b.x1 + .9, d.z1, h, .12, 0, 1.8); }
  for (const d of C.detalles) {
    if (d.t === 'sendero') { const q = geoDe(d.x, d.z0); q.pinta(COL.losa, M.LOSA); q.manto(d.x - .4, d.z0, d.x + .4, d.z1, h, .13, 0, 2); }
    if (d.t === 'camino') { const q = geoDe(...d.pts[0]); q.pinta(COL.arena, M.GRAVA); q.cinta(d.pts, 1.1, H, .04); }
  }
  // senda del parque
  { const P = C.parque, z = C.sendaZ, pts = []; for (let x = P.x0 - 5; x < P.x1 + 4; x += 1.2) pts.push([x, z + .35 * Math.sin(x * .17)]); g.pinta(COL.arena, M.GRAVA); g.cinta(pts, 1.5, H, .05); const c = C.casita; for (const [a, b] of [[[c.portal.dx, z], [c.portal.x, c.portal.z]], [[C.silla.x, z], [C.silla.x, C.silla.z - .6]]]) { const p2 = []; for (let i = 0; i <= 5; i++) p2.push([a[0] + (b[0] - a[0]) * i / 5, a[1] + (b[1] - a[1]) * i / 5]); g.cinta(p2, 1, H, .06); } }
  // puentes de piedra
  for (const p of C.puentes) {
    const q = geoDe(p.x, p.zr), n = 14, w = .72; for (let i = 0; i < n; i++) {
      const z0 = p.z0 + (p.z1 - p.z0) * i / n, z1 = p.z0 + (p.z1 - p.z0) * (i + 1) / n, a = H.arco(p, z0), b = H.arco(p, z1), D = (z) => { const t = (z - p.z0) / (p.z1 - p.z0); return Math.max(0, Math.sin(Math.PI * Math.min(1, Math.max(0, (t - .14) / .72)))) * 1.0; };
      const base = H.agua(p.x) - .5, ba = base + D(z0) * 1.15, bb = base + D(z1) * 1.15;
      q.pinta(COL.losa, M.ADOQUIN); q.quad([p.x - w, b, z1], [p.x + w, b, z1], [p.x + w, a, z0], [p.x - w, a, z0]);
      q.pinta(COL.granito, M.SILLAR); for (const s of [1, -1]) { const x0 = p.x + s * w, x1 = p.x + s * (w + .16), pr = .3; const A = [x1, ba, z0], B = [x1, bb, z1], E2 = [x1, b + pr, z1], F = [x1, a + pr, z0]; s > 0 ? q.quad(B, A, F, E2) : q.quad(A, B, E2, F); const A2 = [x0, a, z0], B2 = [x0, b, z1], C2 = [x0, b + pr, z1], D2 = [x0, a + pr, z0]; s > 0 ? q.quad(A2, B2, C2, D2) : q.quad(B2, A2, D2, C2); s > 0 ? q.quad([x0, b + pr, z1], [x1, b + pr, z1], [x1, a + pr, z0], [x0, a + pr, z0]) : q.quad([x1, b + pr, z1], [x0, b + pr, z1], [x0, a + pr, z0], [x1, a + pr, z0]); }
    }
  }
}
export function anillo(q, cx, cz, r0, r1, h, alto, D) { const n = 40; for (let i = 0; i < n; i++) { const a = i / n * 2 * Math.PI, b = (i + 1) / n * 2 * Math.PI, P = (r, t) => { let x = cx + Math.cos(t) * r, z = cz + Math.sin(t) * r; if (D) { z = Math.max(D.z0 + .1, Math.min(D.z1 - .1, z)); } return [x, h(x, z) + alto, z]; }; q.quad(P(r0, b), P(r1, b), P(r1, a), P(r0, a)); } }
