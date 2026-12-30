// El cuarto entero, en metros. x: de la ventana (−2) a la derecha (2). z: del espejo (−2,2) a la puerta (2,2). La bombilla está en BOMBILLA.
import { plano, caja, torno, tubo, pano, curva, bulto, F, M, Malla } from './formas.mjs';
import { figuras } from './figuras.mjs';
export const BOMBILLA = [-.15, 1.685, .05], CUARTO = [[-2, 0, -2.2], [2, 2.6, 2.2]], ESPEJO = { x: .45, y: 1.5, z: -2.165, w: .86, h: 1.14 }, FAROLA = [-5.6, 3.5, .9], CALLE = -1.5;
export const MAT = { liso: 0, baldosa: 1, atlas: 2, madera: 3, yeso: 4, tela: 5, esmalte: 6, piel: 7, pelo: 8, calle: 9, fachada: 10, lana: 11, metal: 12, vidrio: 13, hule: 14, tapiz: 15 };
// Trozos del atlas (0-1), que dibuja js/papeles.js
export const ZONA = { nota: [0, 0, .5, .5], dibujo1: [.5, 0, .25, .25], dibujo2: [.75, 0, .25, .25], foto: [.5, .25, .25, .25], reloj: [.75, .25, .25, .25], cuadro: [0, .5, .25, .25], caja: [.25, .5, .25, .25], calendario: [.5, .5, .25, .25] };
const C = { pared: 0xeadfc8, friso: 0x4f8a86, techo: 0xf1ebdd, madera: 0x8a5a34, oscura: 0x5e3a22, clara: 0xb98a55, blanco: 0xf2eee4, rojo: 0xc23a2c };

export function cuarto() { const m = new Malla(), P = (...a) => m.pon(...a);
  // ── Paredes, suelo y techo ──
  m.trozo('suelo'); P(plano([-2, 0, -2.2], [0, 0, 4.4], [4, 0, 0], { paso: .07 }), { color: 0xd9c9ae, mat: MAT.baldosa, rec: .16, nombre: 'suelo' });
  m.trozo('techo'); P(plano([-2, 2.6, -2.2], [4, 0, 0], [0, 0, 4.4], { paso: .1 }), { color: C.techo, mat: MAT.yeso, rec: .2 });
  const pared = (o, du, h0, h1, color, extra = {}) => P(plano([o[0], h0, o[2]], du, [0, h1 - h0, 0], { paso: .09, ...extra }), { color, mat: MAT.yeso, rec: .18, nombre: 'pared' });
  const H2 = [[0, 1, C.friso], [1, 2.6, C.pared]], una = (n, ...a) => { m.trozo(n); for (const [h0, h1, c] of H2) pared(...a, h0, h1, c); }; una('fondo', [-2, 0, -2.2], [4, 0, 0]); una('frente', [2, 0, 2.2], [-4, 0, 0]); una('derecha', [2, 0, -2.2], [0, 0, 4.4]); m.trozo('izquierda');
  for (const [h0, h1, c] of H2) {
    pared([-2, 0, 2.2], [0, 0, -4.4], h0, h1, c, { huecos: [[1.75, Math.max(0, .9 - h0), 3.15, 2.2 - h0]] }); }
  // rodapié y moldura
  m.trozo('molduras');
  for (const [y, h, g] of [[.05, .1, .018], [1.0, .045, .024]]) { const op = { color: C.blanco, mat: MAT.liso, rec: .3 }; P(caja(4, h, g, { paso: .25 }), { ...op, en: M(0, y, -2.2 + g / 2) }); P(caja(4.4, h, g, { paso: .25 }), { ...op, en: M(2 - g / 2, y, 0, Math.PI / 2) });
    if (y < .5) P(caja(4.4, h, g, { paso: .25 }), { ...op, en: M(-2 + g / 2, y, 0, Math.PI / 2) }); else { P(caja(1.75, h, g, { paso: .25 }), { ...op, en: M(-2 + g / 2, y, 1.325, Math.PI / 2) }); P(caja(1.25, h, g, { paso: .25 }), { ...op, en: M(-2 + g / 2, y, -1.575, Math.PI / 2) }); }
    P(caja(1.95, h, g, { paso: .25 }), { ...op, en: M(-1.02, y, 2.2 - g / 2) }); P(caja(1.05, h, g, { paso: .25 }), { ...op, en: M(1.47, y, 2.2 - g / 2) }); }
  m.trozo('puerta');
  // ── La puerta por la que ha entrado, y la llave de la luz ──
  { const x = .45; P(caja(.86, 2.06, .05, { r: .006, paso: .12 }), { color: 0xe9e2d0, en: M(x, 1.03, 2.18) }); for (const y of [.55, 1.5]) for (const s of [-1, 1]) P(caja(.3, y < 1 ? .62 : .78, .02, { r: .008, paso: .15 }), { color: 0xe9e2d0, en: M(x + s * .19, y, 2.153) });
    for (const s of [-1, 1]) P(caja(.075, 2.14, .06, { paso: .15 }), { color: C.blanco, en: M(x + s * .465, 1.07, 2.175) }); P(caja(1.03, .08, .06, { paso: .15 }), { color: C.blanco, en: M(x, 2.12, 2.175) });
    P(tubo([[x - .33, 1.03, 2.15], [x - .33, 1.03, 2.1], [x - .22, 1.03, 2.1]], .009), { color: 0xc9a75a, mat: MAT.metal });
    P(caja(.075, .11, .012, { r: .005 }), { color: 0xf4efe2, en: M(1.1, 1.18, 2.194) }); P(caja(.035, .055, .014, { r: .004 }), { color: 0xffffff, en: M(1.1, 1.18, 2.184, 0, .16) }); }
  m.trozo('ventana');
  // ── La ventana ──
  { const z0 = -.95, z1 = .45, zc = (z0 + z1) / 2, op = { color: C.blanco, rec: .2 }; // jambas
    P(plano([-2, .9, z1], [-.3, 0, 0], [0, 1.3, 0], { paso: .1 }), op); P(plano([-2.3, .9, z0], [.3, 0, 0], [0, 1.3, 0], { paso: .1 }), op); P(plano([-2.3, .9, z1], [.3, 0, 0], [0, 0, -1.4], { paso: .1 }), op); P(plano([-2, 2.2, z1], [-.3, 0, 0], [0, 0, -1.4], { paso: .1 }), op);
    P(caja(.2, .035, 1.5, { r: .01 }), { ...op, en: M(-1.94, .9, zc) });
    const X = -2.16, l = (w, h, z, y, g = .045) => P(caja(g, h, w, { r: .006, paso: .2 }), { ...op, en: M(X, y, z) });
    l(.06, 1.3, z0 + .03, 1.55); l(.06, 1.3, z1 - .03, 1.55); l(1.4, .06, zc, .945); l(1.4, .06, zc, 2.17); l(.07, 1.3, zc, 1.55, .055); l(1.4, .032, zc, 1.76, .035);
    P(tubo([[-1.9, 2.31, z0 - .22], [-1.9, 2.31, z1 + .22]], .011), { color: 0x6b4a2c, mat: MAT.madera });
    for (const [a, b, q] of [[z0 - .18, z0 + .13, 0], [z1 - .13, z1 + .18, 2]]) P(pano((u, v) => { const abre = 1 + .12 * v, z = (a + b) / 2 + (u - .5) * (b - a) * abre; return [-1.9 + .032 * Math.sin(u * 26 + q + v * .8) * (.5 + .5 * v), 2.32 - v * 1.62, z + .012 * Math.sin(v * 5 + q)]; }, 44, 26, .004), { color: 0xf0e6d6, mat: MAT.tela, rec: .13 });
    // una maceta en el alféizar
    P(torno([[0, 0], [.048, 0], [.066, .1], [.073, .1], [.073, .12], [.06, .12], [.055, .1], [0, .095]], 20), { color: 0xb35a35, en: M(-1.95, .918, .12) });
    for (let i = 0; i < 17; i++) { const a = i * 2.4, r = .05 + .07 * ((i * 7 % 10) / 10), h = .1 + .13 * ((i * 3 % 7) / 7), c = Math.cos(a) * r, s = Math.sin(a) * r; const e = curva([[0, 0, 0], [c * .35, h * .7, s * .35], [c, h, s], [c * 1.5, h * .86, s * 1.5]], 8); P(pano((u, v) => { const k = v * 7.99, j = k | 0, f = k - j, p = e[j].map((q, w) => q + (e[Math.min(8, j + 1)][w] - q) * f), an = .021 * Math.sin(Math.PI * Math.min(1, v * .93 + .05)) + .0015; return [p[0] - Math.sin(a) * (u - .5) * 2 * an, p[1] + .006 * Math.abs(u - .5), p[2] + Math.cos(a) * (u - .5) * 2 * an]; }, 3, 9, .002), { color: i % 3 ? 0x3f7a3d : 0x5c9a4a, en: M(-1.95, 1.015, .12) }); } }
  m.trozo('lampara');
  // ── La lámpara ──
  { const [x, y, z] = BOMBILLA, en = M(x, y, z); { const g = torno([[.19, .034], [.186, .05], [.15, .083], [.09, .125], [.042, .155], [.03, .185], [.0, .185], [0, .178], [.026, .176], [.037, .149], [.086, .118], [.146, .076], [.182, .043], [.19, .034]], 40); g.c = []; for (let i = 0; i < g.p.length / 3; i++) g.c.push(...(g.n[i * 3 + 1] < -.05 ? [.93, .92, .88] : [.184, .435, .45])); P(g, { mat: MAT.esmalte, en, rec: .07, nombre: 'pantalla' }); }
    P(torno([[0, .05], [.015, .05], [.017, .1], [.012, .14], [0, .14]], 14), { color: 0x2a2724, en, rec: .06 }); P(tubo(curva([[x, y + .18, z], [x + .004, 2.2, z], [x, 2.6, z]], 8), .0035, 6), { color: 0x222222, rec: .3 }); P(torno([[0, 0], [.05, 0], [.045, .03], [0, .03]], 18), { color: 0xf1ebdd, en: M(x, 2.57, z) }); }
  m.trozo('mesa');
  // ── La mesa, con su hule ──
  const mx = -.15, mz = .1, W = 1.2, D = .8, H = .75;
  P(caja(W, .03, D, { r: .008, paso: .1 }), { color: C.madera, mat: MAT.madera, en: M(mx, H - .018, mz) }); for (const a of [-1, 1]) for (const b of [-1, 1]) P(caja(.055, H - .03, .055, { r: .006, paso: .12 }), { color: C.madera, mat: MAT.madera, en: M(mx + a * (W / 2 - .07), (H - .03) / 2, mz + b * (D / 2 - .07)) });
  { const cae = .2, R = .035, N = 62, NV = 46; // el hule cae por los cuatro lados y hace pliegues, más en las esquinas
    P(pano((u, v) => { const U = (u - .5) * (W + 2 * cae), Z = (v - .5) * (D + 2 * cae), ax = Math.max(0, Math.abs(U) - W / 2), az = Math.max(0, Math.abs(Z) - D / 2), q = Math.hypot(ax, az), sx = Math.sign(U), sz = Math.sign(Z); if (!q) return [mx + U, H, mz + Z]; const c = Math.min(ax, az) / cae, per = ax > az ? Z : U, f = Math.min(1, q / .1), o = f * (.011 * Math.sin(per * 19 + sx * 2 + sz) + .007 * Math.sin(per * 43)) + .012 * f, dx = ax / q, dz = az / q; const baja = q < R ? q * q / (2 * R) : q - R / 2, sale = Math.min(q, R) * .6 + o + c * .05; return [mx + sx * (Math.min(Math.abs(U), W / 2) + dx * sale), H - baja * (1 - .12 * c), mz + sz * (Math.min(Math.abs(Z), D / 2) + dz * sale)]; }, N, NV, .0025), { color: C.rojo, mat: MAT.hule, rec: .09, nombre: 'hule', zona: [0, 0, 1, 1] }); }
  // ── Las sillas ──
  const silla = (x, z, ry, color) => { const e = M(x, 0, z, ry), en = (...a) => e.clone().multiply(M(...a)), op = { color, mat: MAT.madera, rec: .14 }; // mira a +z
    for (const s of [-1, 1]) { P(tubo([[s * .175, 0, .17], [s * .17, .45, .165]], t => .0145 + .003 * t, 10), { ...op, en: e }); P(tubo(curva([[s * .18, 0, -.2], [s * .172, .45, -.185], [s * .168, .72, -.205], [s * .165, .93, -.255]], 10), .0155, 10), { ...op, en: e }); P(tubo([[s * .175, .2, .168], [s * .178, .2, -.192]], .009, 8), { ...op, en: e }); }
    P(tubo([[-.174, .25, .168], [.174, .25, .168]], .009, 8), { ...op, en: e }); P(caja(.4, .026, .39, { r: .012, paso: .08, curva: 2 }), { color: 0xc9a56a, mat: MAT.tela, en: en(0, .458, -.005), rec: .12 });
    for (const [y, dz, h] of [[.9, -.246, .06], [.6, -.192, .035]]) P(caja(.33, h, .017, { r: .006, paso: .1 }), { ...op, en: en(0, y, dz, 0, -.12) });
    for (let i = -2; i <= 2; i++) P(tubo([[i * .058, .605, -.193], [i * .058, .88, -.24]], .0065, 7), { ...op, en: e }); };
  m.trozo('silla1'); silla(-.38, -.72, .32, 0x9a6638); m.trozo('silla2'); silla(.86, .3, -Math.PI / 2 - .2, 0x9a6638); m.trozo('silla3'); silla(-1.13, .2, Math.PI / 2 + .1, 0x9a6638);
  m.trozo('encima');
  // ── Lo que hay en la mesa: la cena tapada, la leche, la nota y los lápices ──
  P(torno([[0, 0], [.07, 0], [.075, .006], [.125, .02], [.127, .024], [.074, .012], [0, .01]], 36), { color: 0xf3efe6, mat: MAT.esmalte, en: M(-.48, H + .002, .02), rec: .06 });
  P(torno([[.098, .022], [.1, .026], [.088, .062], [.05, .088], [.03, .09], [.03, .1], [0, .1], [0, .086], [.045, .084], [.082, .06], [.094, .022], [.098, .022]], 36), { color: 0x7fa9c4, mat: MAT.esmalte, en: M(-.48, H, .02), rec: .06 });
  P(torno([[0, 0], [.03, 0], [.036, .11], [.034, .11], [.0335, .083], [0, .083]], 24), { color: 0xf5f3ee, mat: MAT.esmalte, en: M(.2, H + .002, -.08), rec: .05 });
  P(torno([[.034, .083], [.0375, .083], [.038, .118], [.0362, .118], [.034, .083]], 24), { color: 0xdfe9ea, mat: MAT.vidrio, en: M(.2, H + .002, -.08), rec: .05 });
  P(pano((u, v) => { const x = (u - .5) * .3, z = (v - .5) * .212; return [x, .003 + .018 * Math.max(0, u - .72) ** 2 / .08 + .01 * Math.max(0, .2 - v) ** 2 / .04, z]; }, 20, 14, .0012), { color: 0xfdfaf0, mat: MAT.atlas, zona: ZONA.nota, en: M(-.07, H + .002, .3, -.1), rec: .07, nombre: 'nota' });
  [[0xd8322c, .16, .22, .5], [0x2c62b8, .205, .3, 1.15], [0xe9b41f, .27, .2, 2.0], [0x3b9446, .19, .39, -.35], [0x8c4fa8, -.3, .4, .12]].forEach(([c, x, z, a]) => { const en = M(x, H + .0052, z, a); P(tubo([[-.055, 0, 0], [.05, 0, 0]], .0037, 6), { color: c, en, rec: .06 }); P(tubo([[.05, 0, 0], [.063, 0, 0]], t => .0036 * (1 - t * .95), 6), { color: 0xe3c08d, en, rec: .06 }); });
  // un dinosaurio de goma, de guardia junto a la nota
  { const f = (x, y, z) => { let d = F.huevo(x, y - .038, z, .03, .021, .017); d = F.une(d, F.palo(x, y, z, [.02, .045, 0], [.042, .083, 0], .012, .008), .018); d = F.une(d, F.huevo(x - .051, y - .087, z, .016, .01, .009), .008); d = F.une(d, F.palo(x, y, z, [-.022, .036, 0], [-.072, .014, .008], .013, .003), .015); for (const a of [-1, 1]) for (const b of [-1, 1]) d = F.une(d, F.palo(x, y, z, [a * .017, .03, b * .01], [a * .019, .004, b * .014], .0085, .0075), .007); return d; };
    P(bulto(f, [-.085, -.006, -.03], [.075, .105, .03], .005), { color: 0x4fa65a, en: M(.13, H + .004, .1, -.75), rec: .04, nombre: 'dino' }); }
  m.trozo('comoda');
  // ── La cómoda, el espejo y lo que hay encima ──
  { const x = .45, z = -1.98, w = .98, h = .8, d = .42, op = { color: C.oscura, mat: MAT.madera }; P(caja(w, h - .08, d, { r: .008, paso: .1 }), { ...op, en: M(x, h / 2 + .04, z) }); P(caja(w + .05, .03, d + .03, { r: .01, paso: .1 }), { ...op, color: 0x74482b, en: M(x, h + .005, z + .008) }); for (const a of [-1, 1]) for (const b of [-1, 1]) P(caja(.05, .08, .05), { ...op, en: M(x + a * .44, .04, z + b * .17) });
    for (let i = 0; i < 3; i++) { const y = .2 + i * .235; P(caja(w - .07, .21, .02, { r: .007, paso: .1 }), { ...op, color: 0x6b4228, en: M(x, y, z + d / 2 + .006) }); for (const s of [-1, 1]) P(torno([[0, 0], [.008, 0], [.007, .012], [.014, .018], [.012, .026], [0, .028]], 12), { color: 0xc9a75a, mat: MAT.metal, en: M(x + s * .27, y, z + d / 2 + .016, 0, Math.PI / 2) }); }
    const E = ESPEJO, a = .06, o = { color: 0xb98f45, mat: MAT.metal, rec: .1 }; for (const s of [-1, 1]) { P(caja(a, E.h + 2 * a, .045, { r: .018, paso: .08, curva: 3 }), { ...o, en: M(E.x + s * (E.w / 2 + a / 2 - .008), E.y, -2.178) }); P(caja(E.w + 2 * a, a, .045, { r: .018, paso: .08, curva: 3 }), { ...o, en: M(E.x, E.y + s * (E.h / 2 + a / 2 - .008), -2.178) }); }
    P(caja(.15, .2, .012, { r: .003, paso: .05 }), { color: 0x7a5230, mat: MAT.madera, en: M(.13, .925, -1.98, .35, -.2) }); P(caja(.12, .17, .004, { r: .001, paso: .05 }), { color: 0xe8e0d0, en: M(.13, .925, -1.98, .35, -.2) }); P(pano((u, v) => [(u - .5) * .112, (.5 - v) * .162, .0085], 4, 4, .001), { color: 0xffffff, mat: MAT.atlas, zona: ZONA.foto, en: M(.13, .925, -1.98, .35, -.2) });
    P(torno([[0, 0], [.036, 0], [.05, .05], [.038, .12], [.022, .15], [.028, .172], [.024, .172], [.018, .15], [0, .14]], 22), { color: 0x3a6ea5, mat: MAT.esmalte, en: M(.83, .82, -2.0), rec: .07 });
    for (let i = 0; i < 7; i++) { const t = i * .9, r = .03 + .012 * i, y = .16 + .025 * (i * 5 % 4); P(tubo(curva([[0, .1, 0], [Math.cos(t) * r * .4, .1 + y * .5, Math.sin(t) * r * .4], [Math.cos(t) * r, .1 + y, Math.sin(t) * r]], 6), .0018, 5), { color: 0x567a3c, en: M(.83, .82, -2.0) }); P(torno([[0, 0], [.012, .002], [.024, .012], [.02, .018], [.01, .012], [0, .014]], 9), { color: i % 2 ? 0xf6f2ea : 0xf0c73d, en: M(.83 + Math.cos(t) * r, .92 + y, -2 + Math.sin(t) * r, 0, .5 * Math.sin(t), -.5 * Math.cos(t)), rec: .05 }); } }
  m.trozo('nevera');
  // ── La nevera, con sus dibujos ──
  { const x = 1.62, z = -1.84, w = .64, h = 1.62, d = .62, op = { color: 0xd8e6dc, mat: MAT.esmalte }; P(caja(w, h, d - .06, { r: .05, paso: .1, curva: 4 }), { ...op, en: M(x, h / 2 + .05, z - .03) }); P(caja(w, .46, .07, { r: .03, paso: .08, curva: 4 }), { ...op, en: M(x, 1.42, z + d / 2 - .03) }); P(caja(w, 1.1, .07, { r: .03, paso: .08, curva: 4 }), { ...op, en: M(x, .63, z + d / 2 - .03) });
    for (const [y, l] of [[1.32, .14], [1.02, .24]]) P(tubo(curva([[x - .25, y - l / 2, z + .28], [x - .25, y - l / 2 + .02, z + .335], [x - .25, y + l / 2 - .02, z + .335], [x - .25, y + l / 2, z + .28]], 12), .009, 8), { color: 0xd8d8d6, mat: MAT.metal });
    for (const [zn, a, b, r, w1, h1] of [['dibujo1', .06, .84, .05, .24, .24], ['dibujo2', .1, .5, -.07, .22, .22], ['calendario', .09, 1.42, .02, .2, .2]]) { P(pano((u, v) => [(u - .5) * w1, (.5 - v) * h1, .004 * Math.sin(u * 3) + .008 * Math.max(0, v - .7)], 6, 6, .0012), { color: 0xffffff, mat: MAT.atlas, zona: ZONA[zn], en: M(x + a, b, z + d / 2 + .009, 0, 0, r) }); P(torno([[0, 0], [.014, 0], [.012, .009], [0, .011]], 12), { color: { dibujo1: 0xd8322c, dibujo2: 0xe9b41f, calendario: 0x2c62b8 }[zn], en: M(x + a + .01, b + h1 / 2 - .014, z + d / 2 + .012, 0, Math.PI / 2) }); }
    P(caja(.26, .15, .18, { r: .01 }), { color: 0xcaa15f, mat: MAT.madera, en: M(x + .08, 1.735, z - .08, .3) }); }
  m.trozo('balda');
  // ── Pared derecha: una balda con libros, el reloj; y un cuadro al lado del sillón ──
  { P(caja(.2, .025, 1.05, { r: .005 }), { color: C.clara, mat: MAT.madera, en: M(1.9, 1.42, .1) }); for (const z of [-.3, .5]) P(caja(.16, .12, .018), { color: C.clara, mat: MAT.madera, en: M(1.915, 1.35, z) });
    const col = [0xa83232, 0x2f5d8a, 0xe0c36a, 0x3f7a55, 0xd98a3d, 0x5a4a7a, 0xe8e0cc, 0x2a3f52, 0xb85c74, 0x7a9a5a, 0xc9a36a, 0x864030]; let z = -.38; for (let i = 0; i < 15; i++) { const g = .022 + .017 * ((i * 7 % 5) / 5), h = .17 + .065 * ((i * 11 % 7) / 7), t = i == 9 ? .22 : 0; P(caja(.13 + .02 * (i % 3), h, g, { r: .003, paso: .12 }), { color: col[i % 12], en: M(1.905, 1.434 + h / 2, z + g / 2 + t * .1, 0, t), rec: .12 }); z += g + .002 + t * .22; }
    P(torno([[0, 0], [.05, 0], [.06, .05], [.055, .11], [.035, .125], [.033, .115], [.05, .1], [0, .02]], 18), { color: 0xd9825a, mat: MAT.esmalte, en: M(1.89, 1.434, .47) });
    P(torno([[0, 0], [.14, 0], [.15, .012], [.147, .03], [.135, .03], [.132, .018], [0, .018]], 36), { color: 0x2f6f73, mat: MAT.esmalte, en: M(-1.28, 1.9, -2.2, 0, Math.PI / 2) });
    P(pano((u, v) => [(u - .5) * .26, (.5 - v) * .26, 0], 4, 4, .001), { color: 0xffffff, mat: MAT.atlas, zona: ZONA.reloj, en: M(-1.28, 1.9, -2.178) });
    P(caja(.44, .44, .025, { r: .006 }), { color: C.clara, mat: MAT.madera, en: M(1.985, 1.78, 1.3, -Math.PI / 2) }); P(pano((u, v) => [(u - .5) * .38, (.5 - v) * .38, 0], 4, 4, .001), { color: 0xffffff, mat: MAT.atlas, zona: ZONA.cuadro, en: M(1.97, 1.78, 1.3, -Math.PI / 2) }); }
  m.trozo('alfombra');
  // ── La alfombra ──
  P(caja(1.5, .014, 1.05, { r: .006, paso: .06 }), { color: 0x8c3f3a, mat: MAT.tapiz, en: M(-1.02, .008, -1.0, .72), rec: .12, nombre: 'alfombra' });
  figuras(m, MAT);
  m.trozo('calle');
  // ── La calle ──
  { const y0 = CALLE, o = { rec: 1.2 }; P(plano([-2.3, y0, -9], [0, 0, 18], [0, 9, 0], { paso: .5, huecos: [[8.05, .9 - y0, 9.45, 2.2 - y0]] }), { ...o, color: 0xb98d6a, mat: MAT.fachada, nombre: 'calle' });
    P(plano([-9.5, y0, -9], [0, 0, 18], [7.2, 0, 0], { paso: .5 }), { ...o, color: 0x4a4c52, mat: MAT.calle }); P(caja(1.1, .14, 18, { r: .02, paso: .6 }), { ...o, color: 0x74736f, mat: MAT.calle, en: M(-2.85, y0 + .05, 0) });
    P(plano([-9.5, y0, 9], [0, 0, -18], [0, 9, 0], { paso: .6 }), { ...o, color: 0xa7a08f, mat: MAT.fachada });
    P(plano([-2.3, y0, 9], [-7.2, 0, 0], [0, 7.5, 0], { paso: .6 }), { ...o, color: 0x8d8a86, mat: MAT.fachada }); P(caja(1.0, .14, 18, { r: .02, paso: .6 }), { ...o, color: 0x74736f, mat: MAT.calle, en: M(-9, y0 + .05, 0) }); for (const [x, s] of [[-2.3, -1], [-9.5, 1]]) for (const y of [2.95, 6.1]) P(caja(.09, .16, 18, { paso: .8 }), { ...o, color: 0xc9bda6, en: M(x + s * .03, y, 0) });
    P(torno([[0, 0], [.33, 0], [.35, .04], [.33, .9], [.3, .94], [0, .94]], 20), { ...o, color: 0x3f5a4a, mat: MAT.esmalte, en: M(-3.0, y0 + .12, 2.6) });
    const v = (x, y, z, s, luz) => { P(caja(.09, 1.7, 1.1, { r: .01, paso: .4 }), { ...o, color: 0xd9d0bd, en: M(x, y, z) }); P(caja(.03, 1.5, .9, { paso: .5 }), { ...o, color: 0x141a24, mat: MAT.vidrio, en: M(x + s * .04, y, z) }); P(caja(.04, 1.5, .05, { paso: .5 }), { ...o, color: 0xd9d0bd, en: M(x + s * .06, y, z) }); };
    for (const z of [-4.6, -2.45, 1.95, 4.15, 6.3]) { v(-2.3, 1.55, z, -1); } for (const z of [-4.6, -2.45, -.25, 1.95, 4.15, 6.3]) v(-2.3, 4.6, z, -1); for (const x of [-3.6, -5.9, -8.2]) for (const y of [1.3, 4.4]) { P(caja(1.1, 1.7, .09, { r: .01, paso: .4 }), { ...o, color: 0xd9d0bd, en: M(x, y, 9) }); P(caja(.9, 1.5, .03, { paso: .5 }), { ...o, color: 0x141a24, mat: MAT.vidrio, en: M(x, y, 8.96) }); } for (const y of [1.3, 4.4]) for (const z of [-5.6, -3.4, -1.2, 1, 3.2, 5.4]) v(-9.5, y, z, 1);
    // marco de fuera de nuestra ventana, repisa y la farola
    for (const s of [-1, 1]) P(caja(.06, 1.46, .1, { paso: .4 }), { ...o, color: 0xd9d0bd, en: M(-2.32, 1.55, -.25 + s * .75) }); P(caja(.06, .1, 1.6, { paso: .4 }), { ...o, color: 0xd9d0bd, en: M(-2.32, 2.25, -.25) }); P(caja(.16, .06, 1.66, { paso: .4 }), { ...o, color: 0xd9d0bd, en: M(-2.35, .86, -.25) });
    const [fx, fy, fz] = FAROLA; P(tubo([[fx, y0, fz], [fx, fy + .25, fz]], t => .05 - .02 * t, 10), { ...o, color: 0x22272a, mat: MAT.metal }); P(torno([[.0, .1], [.16, .1], [.05, .25], [0, .27]], 16), { ...o, color: 0x22272a, mat: MAT.metal, en: M(fx, fy, fz), nombre: 'farola' }); }
  return m; }
