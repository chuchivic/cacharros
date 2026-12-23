// Dibujos con pulso de niño y sus «fotos»: hoja en perspectiva, sombra, ruido y desenfoque.
// De aquí salen los cuatro ejemplos y los casos de prueba. Se conocen las esquinas reales, así que se puede medir el error.
import { azar, trazo, granoEn } from '../js/pincel.js';
let R = azar(1);
const u = (a, b) => a + R() * (b - a);
const mano = (p, a = 3) => { let sx = u(0, 9), sy = u(0, 9); return p.map(([x, y], i) => [x + a * (Math.sin(i * .9 + sx) + u(-.6, .6)), y + a * (Math.sin(i * 1.1 + sy) + u(-.6, .6))]); };
const elipse = (cx, cy, rx, ry, { a0 = -1.9, de = 6.55, n = 16, d = 0, amp = 3 } = {}) => mano(Array.from({ length: n + 1 }, (_, i) => { const t = a0 + de * i / n, k = 1 + d * Math.sin(2 * t + 1); return [cx + rx * k * Math.cos(t), cy + ry * k * Math.sin(t)]; }), amp);
const seg = (...p) => { const o = []; for (let i = 0; i < p.length - 1; i++) { const n = Math.max(2, Math.round(Math.hypot(p[i + 1][0] - p[i][0], p[i + 1][1] - p[i][1]) / 45)); for (let k = 0; k < n; k++) o.push([p[i][0] + (p[i + 1][0] - p[i][0]) * k / n, p[i][1] + (p[i + 1][1] - p[i][1]) * k / n]); } o.push(p[p.length - 1]); return o; };
const recto = (amp, ...p) => { const o = []; for (let i = 0; i < p.length - 1; i++) { const s = mano(seg(p[i], p[i + 1]), amp); o.push(s); } return o; };
// Relleno a rayajos dentro de una forma (función dentro(x,y)), saliéndose un poco
let hueca = false; // sin colorear: solo el contorno, como a boli
const rayajos = (g, dentro, [x0, y0, x1, y1], ang, sep, pincel, fuera = 8) => { if (hueca) return; const c = Math.cos(ang), s = Math.sin(ang), mx = (x0 + x1) / 2, my = (y0 + y1) / 2, L = Math.hypot(x1 - x0, y1 - y0) / 2; let zig = [], dir = 1;
  for (let v = -L; v < L; v += sep * u(.8, 1.2)) { let a = null, b = null; for (let t = -L; t < L; t += 5) { const x = mx + c * t - s * v, y = my + s * t + c * v; if (dentro(x, y)) { a ??= t; b = t; } } if (a === null) { if (zig.length > 1) trazo(g, zig, pincel, R); zig = []; continue; }
    a -= u(-4, fuera); b += u(-4, fuera); const P = t => [mx + c * t - s * v, my + s * t + c * v], q = [P(a), P((a + b) / 2 + u(-9, 9)), P(b)]; zig.push(...(dir > 0 ? q : q.reverse())); dir = -dir; }
  if (zig.length > 1) trazo(g, zig, pincel, R); };
const enElipse = (cx, cy, rx, ry) => (x, y) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 < 1;
const enPoli = P => (x, y) => { let d = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if (P[i][1] > y !== P[j][1] > y && x < (P[j][0] - P[i][0]) * (y - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) d = !d; return d; };

// Página de 1000 × 1400 (vertical)
export const DIBUJOS = {
  perro(g) { const b = { tipo: 'boli', color: '#1f3fb0', ancho: 6 }, t = p => trazo(g, p, b, R);
    for (let i = 0; i < 6; i++) { const x = 330 + i * 88 + u(-10, 10), l = u(150, 190), w = 42, y = 800 + (i === 0 || i === 5 ? -28 : 0); t(mano([[x, y], [x - 4, y + l * .5], [x - 6, y + l], [x + 6, y + l + 20], [x + w - 4, y + l + 18], [x + w + 2, y + l - 4], [x + w, y + l * .4], [x + w + 2, y - 2]], 2.6)); }
    t(elipse(570, 700, 300, 135, { a0: -2.6, d: .05, n: 20 })); // cuerpo
    g.save(); g.globalCompositeOperation = 'destination-out'; g.restore();
    t(elipse(265, 520, 150, 132, { a0: .9, de: 6.6 }));
    t(mano([[165, 425], [105, 440], [70, 540], [95, 620], [135, 600], [150, 520]], 3)); t(mano([[350, 420], [400, 410], [455, 470], [450, 560], [410, 580], [385, 520]], 3)); // orejas
    t(elipse(215, 500, 27, 31, { n: 10, amp: 1.5 })); t(elipse(318, 492, 34, 30, { n: 10, amp: 1.5 })); for (const [x, y] of [[208, 508], [310, 498]]) { t(elipse(x, y, 7, 8, { n: 6, amp: 1, de: 13 })); t(elipse(x, y, 3, 3, { n: 5, amp: .5, de: 9 })); }
    rayajos(g, enElipse(258, 556, 24, 17), [230, 535, 290, 578], .3, 5, b, 3); t(mano([[258, 575], [256, 592]], 1)); t(mano([[196, 580], [215, 606], [245, 612], [258, 594], [280, 612], [312, 600], [325, 572]], 2));
    t(mano([[850, 640], [900, 600], [925, 530], [900, 480], [868, 500], [880, 545], [930, 548]], 3));
    rayajos(g, enElipse(500, 660, 62, 44), [430, 610, 565, 710], .7, 11, b, 6); rayajos(g, enElipse(700, 720, 52, 48), [640, 665, 760, 775], .5, 11, b, 6); t(elipse(600, 610, 0, 0, { n: 2, de: .1 }));
  },
  monstruo(g) { const n = { tipo: 'rotulador', color: '#1d1a22', ancho: 15 }, v = { tipo: 'rotulador', color: '#21915c', ancho: 21 }, r = { tipo: 'rotulador', color: '#d92f3a', ancho: 14 }, t = (p, q = n) => trazo(g, p, q, R);
    const c = [[290, 800], [262, 640], [280, 470], [345, 360], [480, 318], [620, 345], [700, 450], [728, 620], [716, 790], [640, 846], [500, 858], [370, 848]];
    const ojo = [[405, 485, 62], [585, 470, 74]], libre = (x, y) => enPoli(c)(x, y) && !ojo.some(([a, b, q]) => Math.hypot(x - a, y - b) < q + 8) && !(x > 345 && x < 652 && y > 588 && y < 745);
    for (const [y0, y1] of [[300, 598]]) { rayajos(g, (x, y) => libre(x, y) && y < 598, [250, y0, 740, y1], -.5, 21, v, 9); } rayajos(g, (x, y) => libre(x, y) && x < 345 && y > 580, [250, 580, 350, 860], -1.1, 20, v, 8); rayajos(g, (x, y) => libre(x, y) && x > 652 && y > 580, [650, 580, 740, 860], -1.2, 20, v, 8); rayajos(g, (x, y) => libre(x, y) && y > 742, [300, 740, 720, 870], -.3, 20, v, 8);
    t(mano([...c, [287, 806], [280, 760]], 6));
    t(mano([[345, 372], [318, 300], [286, 232], [352, 268], [420, 330]], 4)); t(mano([[590, 338], [640, 268], [712, 218], [690, 300], [664, 385]], 4));
    for (const [x, y, q] of ojo) { t(elipse(x, y, q, q * .96, { n: 12, amp: 3 })); t(elipse(x + 8, y + 12, 13, 14, { n: 7, amp: 1.5, de: 13 })); }
    t(mano([[330, 395], [395, 408], [468, 436]], 3)); t(mano([[520, 425], [590, 388], [668, 380]], 3)); // cejas enfadadas
    const boca = [[365, 610], [430, 634], [505, 640], [580, 630], [640, 602], [632, 680], [585, 726], [500, 738], [420, 726], [376, 684], [362, 606]]; rayajos(g, (x, y) => enPoli(boca)(x, y) && y > 676 && y < 705, [360, 670, 640, 712], .05, 13, r, 0);
    t(mano(boca, 3)); t(mano([[372, 616], [398, 676], [425, 636], [455, 690], [484, 642], [516, 694], [542, 640], [573, 682], [600, 624], [622, 664], [638, 606]], 2)); t(mano([[400, 712], [428, 684], [452, 730], [492, 694], [520, 736], [556, 690], [586, 722]], 2));
    t(mano([[272, 600], [205, 640], [140, 612], [96, 520], [84, 440]], 5)); for (const d of [[-44, -44], [-6, -66], [40, -46]]) t(mano([[84, 440], [84 + d[0], 440 + d[1]]], 2));
    t(mano([[726, 610], [800, 630], [860, 570], [886, 470], [902, 402]], 5)); for (const d of [[-42, -40], [2, -64], [44, -40]]) t(mano([[902, 402], [902 + d[0], 402 + d[1]]], 2));
    t(mano([[405, 850], [396, 960], [410, 1070], [398, 1160], [340, 1172]], 5)); t(mano([[600, 850], [612, 970], [596, 1080], [612, 1164], [676, 1170]], 5));
  },
  patata(g) { const m = { tipo: 'cera', color: '#a8682c', ancho: 24 }, o = { tipo: 'cera', color: '#5b3216', ancho: 15 }, t = (p, q) => trazo(g, p, q, R);
    const c = [[250, 760], [232, 600], [300, 440], [440, 366], [590, 380], [716, 470], [778, 620], [764, 800], [690, 930], [540, 985], [380, 960], [286, 880]], ojo = [[408, 600, 72], [600, 575, 92]];
    const l = (x, y) => enPoli(c)(x, y) && !ojo.some(([a, b, q]) => Math.hypot(x - a, y - b) < q + 6) && Math.hypot(x - 505, y - 775) > 52; for (const [a, b, i, j] of [[230, 360, 320, 990], [320, 360, 498, 700], [320, 665, 460, 990], [498, 360, 695, 485], [498, 660, 700, 730], [690, 440, 790, 960], [555, 725, 700, 990], [450, 825, 560, 990], [480, 480, 515, 680]]) rayajos(g, (x, y) => l(x, y) && x >= a && x <= i && y >= b && y <= j, [a, b, i, j], -.75, 25, m, 10);
    t(mano([...c, [252, 770], [240, 690]], 7), o); for (const [x, y, q] of ojo) t(elipse(x, y, q, q, { n: 13, amp: 4 }), { ...o, color: '#26160e' }); for (const [x, y, q] of [[425, 618, 20], [585, 590, 26]]) { t(elipse(x, y, q, q, { n: 9, amp: 2, de: 13 }), { ...o, color: '#26160e' }); t(elipse(x, y, q * .4, q * .4, { n: 6, amp: 1, de: 9 }), { ...o, color: '#26160e' }); }
    t(elipse(505, 775, 34, 30, { n: 9, amp: 2 }), { ...o, color: '#d3303a' }); for (const [x, y] of [[330, 730], [690, 720]]) t(elipse(x, y, 26, 22, { n: 8, de: 14, amp: 3 }), { ...o, color: '#ee7f8f', ancho: 20 });
    for (const [x, d] of [[470, -30], [500, 4], [530, 40]]) t(mano([[x, 372], [x + d * .4, 320], [x + d, 276]], 3), { ...o, color: '#3c9a48' });
  },
  casa(g) { const z = { tipo: 'rotulador', color: '#2b56c8', ancho: 15 }, r = { tipo: 'cera', color: '#d8392f', ancho: 26 }, a = { tipo: 'cera', color: '#f2b51d', ancho: 24 }, n = { tipo: 'cera', color: '#8a4b20', ancho: 22 }, L = (q, ...p) => recto(3.5, ...p).forEach(s => trazo(g, s, q, R));
    rayajos(g, enPoli([[190, 640], [500, 330], [812, 648]]), [180, 330, 820, 650], -.8, 27, r, 8); rayajos(g, (x, y) => x > 255 && x < 745 && y > 660 && y < 1075 && !(x > 440 && x < 580 && y > 830) && !(x > 300 && x < 425 && y > 720 && y < 850) && !(x > 600 && x < 715 && y > 715 && y < 845) , [250, 655, 430, 1080], -1.2, 28, a, 6);
    rayajos(g, (x, y) => x > 585 && x < 742 && y > 860 && y < 1075, [585, 860, 745, 1080], -1.0, 28, a, 6); rayajos(g, (x, y) => x > 430 && x < 742 && y > 660 && y < 710, [430, 655, 745, 715], .1, 26, a, 4); rayajos(g, (x, y) => x > 428 && x < 595 && y > 705 && y < 825, [428, 700, 598, 828], -.9, 27, a, 4); rayajos(g, (x, y) => x > 448 && x < 572 && y > 838 && y < 1080, [445, 830, 575, 1085], -1.35, 24, n, 3);
    L(z, [246, 652], [252, 1082], [752, 1076], [748, 650]); L(z, [176, 652], [502, 318], [826, 650], [170, 648]); L(z, [444, 1078], [440, 828], [578, 830], [576, 1078]); trazo(g, elipse(548, 960, 8, 8, { n: 6, amp: 1, de: 12 }), z, R);
    L(z, [300, 724], [302, 846], [424, 844], [422, 720], [298, 722]); L(z, [360, 722], [362, 844]); L(z, [300, 784], [424, 782]); L(z, [602, 716], [604, 840], [716, 838], [714, 714], [600, 716]); L(z, [658, 716], [660, 838]); L(z, [602, 778], [716, 776]);
    L(z, [650, 470], [652, 352], [728, 354], [728, 548]);
  },
  // --- solo para pruebas ---
  coche(g) { const r = { tipo: 'rotulador', color: '#d6322e', ancho: 15 }, n = { tipo: 'rotulador', color: '#17171c', ancho: 14 }, a = { tipo: 'rotulador', color: '#3a7bd8', ancho: 12 };
    trazo(g, mano([[130, 800], [120, 690], [180, 640], [300, 625], [370, 500], [480, 470], [620, 480], [690, 620], [830, 650], [880, 720], [870, 805], [700, 812], [500, 806], [300, 812], [124, 806]], 4), r, R); trazo(g, mano([[345, 625], [395, 525], [490, 510], [490, 622], [350, 622]], 3), a, R); trazo(g, mano([[530, 512], [600, 520], [640, 622], [532, 620], [530, 510]], 3), a, R);
    for (const x of [290, 700]) { trazo(g, elipse(x, 820, 88, 86, { n: 14 }), n, R); trazo(g, elipse(x, 820, 24, 26, { n: 8 }), n, R); for (let k = 0; k < 5; k++) { const w = k * 1.256 + .3; trazo(g, [[x + 30 * Math.cos(w), 820 + 30 * Math.sin(w)], [x + 78 * Math.cos(w), 820 + 78 * Math.sin(w)]], n, R); } } },
  palo(g) { const l = { tipo: 'lapiz', color: '#3b3b40', ancho: 8 }, t = p => trazo(g, mano(p, 3), l, R); trazo(g, elipse(500, 420, 120, 112, { n: 14 }), l, R); t([[500, 536], [506, 650], [498, 800]]); t([[500, 620], [400, 580], [300, 500]]); t([[502, 622], [610, 660], [700, 740]]); t([[498, 800], [440, 920], [390, 1040], [340, 1046]]); t([[498, 800], [560, 920], [600, 1050], [650, 1046]]); trazo(g, elipse(455, 400, 8, 9, { n: 6, de: 13, amp: 1 }), l, R); trazo(g, elipse(545, 396, 8, 9, { n: 6, de: 13, amp: 1 }), l, R); t([[450, 460], [480, 484], [520, 486], [556, 456]]); for (let i = 0; i < 6; i++) t([[420 + i * 32, 330 - (i > 0 && i < 5 ? 22 : 0)], [412 + i * 36, 260 - (i % 2) * 20]]); },
  serpiente(g) { const c = { tipo: 'cera', color: '#d1569b', ancho: 24 }, n = { tipo: 'cera', color: '#4c1d5c', ancho: 14 }, a = [], b = []; for (let i = 0; i <= 26; i++) { const x = 130 + i * 28, y = 760 + 95 * Math.sin(i * .45), w = 52 - (i > 14 ? (i - 14) * 3.6 : 0); a.push([x, y - w]); b.unshift([x, y + w]); } const P = [...a, ...b, [90, 760], a[0]]; rayajos(g, (x, y) => enPoli(P)(x, y) && x > 260, [90, 600, 880, 920], -1.1, 25, c, 6); trazo(g, mano(P, 3), n, R); for (const [x, y] of [[150, 735], [215, 745]]) trazo(g, elipse(x, y, 13, 14, { n: 7, de: 12, amp: 1 }), n, R); trazo(g, mano([[96, 790], [50, 800], [22, 780]], 2), { ...n, color: '#d8302f', ancho: 11 }, R); },
  pelota(g) { const r = { tipo: 'rotulador', color: '#e0532b', ancho: 16 }, z = { ...r, color: '#2a62c9' }; rayajos(g, (x, y) => enElipse(500, 700, 210, 210)(x, y) && Math.abs(y - 700) < 60, [280, 630, 720, 770], .1, 19, z, 2); trazo(g, elipse(500, 700, 222, 216, { n: 18, amp: 4 }), r, R); trazo(g, mano([[285, 640], [500, 622], [716, 640]], 3), r, R); trazo(g, mano([[285, 762], [500, 778], [714, 764]], 3), r, R); },
  pajaro(g) { const n = { tipo: 'boli', color: '#141414', ancho: 6 }, t = p => trazo(g, mano(p, 2.5), n, R); trazo(g, elipse(520, 480, 190, 130, { n: 16 }), n, R); trazo(g, elipse(330, 330, 80, 74, { n: 12 }), n, R); t([[256, 320], [160, 340], [262, 366]]); trazo(g, elipse(318, 312, 9, 9, { n: 6, de: 12, amp: 1 }), n, R); t([[700, 440], [800, 380], [812, 470], [706, 500]]); t([[460, 604], [452, 800], [470, 980], [466, 1150]]); t([[390, 1160], [466, 1150], [500, 1168]]); t([[590, 600], [600, 800], [586, 980], [594, 1150]]); t([[572, 1162], [594, 1150], [660, 1166]]); t([[480, 440], [560, 520], [640, 450]]); },
  jarras(g) { const n = { tipo: 'rotulador', color: '#22242c', ancho: 12 }, t = (p, a = 3) => trazo(g, mano(p, a), n, R); trazo(g, elipse(500, 330, 130, 120, { n: 14 }), n, R); t([[400, 470], [380, 640], [390, 860], [500, 880], [615, 858], [625, 640], [600, 468], [500, 446], [398, 472]]); t([[395, 510], [300, 600], [270, 740], [335, 800]]); t([[606, 510], [710, 610], [735, 740], [672, 806]]); t([[440, 875], [430, 1040], [436, 1180], [480, 1184]]); t([[570, 875], [585, 1040], [578, 1180], [530, 1186]]); for (const x of [450, 550]) trazo(g, elipse(x, 310, 11, 12, { n: 6, de: 12, amp: 1 }), n, R); t([[455, 380], [500, 400], [548, 378]], 1); }, // manos en la cadera y pies hacia dentro: esos huecos no se cierran
  fantasma(g) { const n = { tipo: 'rotulador', color: '#5a3ea8', ancho: 14 }, t = (p, a = 4) => trazo(g, mano(p, a), n, R); t([[300, 980], [290, 700], [320, 480], [420, 360], [560, 350], [680, 450], [716, 680], [712, 985], [650, 930], [590, 990], [520, 932], [450, 990], [380, 930], [302, 984]]); trazo(g, elipse(430, 560, 30, 44, { n: 10, de: 13, amp: 2 }), n, R); trazo(g, elipse(585, 555, 32, 46, { n: 10, de: 13, amp: 2 }), n, R); trazo(g, elipse(510, 700, 34, 44, { n: 10 }), n, R); },
};

export function hoja(nombre, { papel = '#ffffff', trama = '', semilla = 5, w = 1000, h = 1400, sinColor = false, cortes = [] } = {}) {
  R = azar(semilla); hueca = sinColor; const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d', { willReadFrequently: true }); g.fillStyle = papel; g.fillRect(0, 0, w, h);
  if (trama === 'cuadros') { g.strokeStyle = 'rgba(94,128,205,.5)'; g.lineWidth = 1.6; g.beginPath(); for (let x = 19; x < w; x += 25) { g.moveTo(x, 0); g.lineTo(x, h); } for (let y = 21; y < h; y += 25) { g.moveTo(0, y); g.lineTo(w, y); } g.stroke(); }
  if (trama === 'rayas') { g.strokeStyle = 'rgba(94,140,205,.55)'; g.lineWidth = 2; g.beginPath(); for (let y = 90; y < h; y += 38) { g.moveTo(0, y); g.lineTo(w, y); } g.stroke(); g.strokeStyle = 'rgba(220,70,80,.6)'; g.beginPath(); g.moveTo(95, 0); g.lineTo(95, h); g.stroke(); }
  const limpia = cortes.length && g.getImageData(0, 0, w, h); if (DIBUJOS[nombre]) DIBUJOS[nombre](g);
  if (limpia) { const I = g.getImageData(0, 0, w, h); for (const [x, y, r] of cortes) for (let b = Math.max(0, y - r | 0); b < Math.min(h, y + r); b++) for (let a = Math.max(0, x - r | 0); a < Math.min(w, x + r); a++) if ((a - x) ** 2 + (b - y) ** 2 < r * r) { const i = (b * w + a) * 4; I.data.set(limpia.data.subarray(i, i + 4), i); } g.putImageData(I, 0, 0); } // trazos que no llegan a cerrarse
  return c;
}

export function homografia(o, d) { // 4 puntos → 4 puntos
  const A = []; for (let i = 0; i < 4; i++) { const [x, y] = o[i], [X, Y] = d[i]; A.push([x, y, 1, 0, 0, 0, -X * x, -X * y, X], [0, 0, 0, x, y, 1, -Y * x, -Y * y, Y]); }
  for (let i = 0; i < 8; i++) { let p = i; for (let k = i; k < 8; k++) if (Math.abs(A[k][i]) > Math.abs(A[p][i])) p = k; [A[i], A[p]] = [A[p], A[i]]; for (let k = 0; k < 8; k++) if (k !== i) { const f = A[k][i] / A[i][i]; for (let j = i; j < 9; j++) A[k][j] -= f * A[i][j]; } }
  return [...A.map((r, i) => r[8] / r[i]), 1]; }

const ruido2 = (() => { const N = 64, v = new Float32Array(N * N), r = azar(11); for (let i = 0; i < v.length; i++) v[i] = r(); return (x, y) => { const X = Math.floor(x), Y = Math.floor(y), f = x - X, h = y - Y, a = f * f * (3 - 2 * f), b = h * h * (3 - 2 * h), q = (i, j) => v[((Y + j) & 63) * N + ((X + i) & 63)]; return (q(0, 0) * (1 - a) + q(1, 0) * a) * (1 - b) + (q(0, 1) * (1 - a) + q(1, 1) * a) * b; }; })();
const FONDOS = {
  madera: (x, y) => { const t = Math.floor(x / 260), n = ruido2(x * .05 + t * 9, y * .004 + t * 5), m = ruido2(x * .4, y * .012), j = Math.abs(x - t * 260) < 2.5 ? .6 : 1, k = (.72 + .4 * n + .12 * m) * j; return [168 * k, 112 * k, 66 * k]; },
  azul: (x, y) => { const k = .8 + .12 * ruido2(x * .3, y * .3) + .1 * ruido2(x * .01, y * .01); return [40 * k, 78 * k, 128 * k]; },
  gris: (x, y) => { const k = .9 + .1 * ruido2(x * .5, y * .5); return [118 * k, 116 * k, 112 * k]; },
  rojo: (x, y) => { const q = ((Math.floor(x / 90) + Math.floor(y / 90)) & 1) ? 1 : .82, k = q * (.9 + .1 * ruido2(x * .5, y * .5)); return [196 * k, 62 * k, 54 * k]; },
  blanca: (x, y) => { const k = .96 + .04 * ruido2(x * .02, y * .02); return [214 * k, 212 * k, 206 * k]; },
};
// Foto: quad son las esquinas de la hoja en la foto (sup-izq, sup-der, inf-der, inf-izq)
export function foto(pagina, { w = 1200, h = 1600, quad, fondo = 'madera', luz = [1, 1, 1], nivel = 1, viñeta = .25, sombra = 0, dura = 0, ruido = 4, desenfoque = 0, semilla = 3, lado = 1 } = {}) {
  const P = pagina.getContext('2d').getImageData(0, 0, pagina.width, pagina.height).data, pw = pagina.width, ph = pagina.height, H = homografia(quad, [[0, 0], [pw, 0], [pw, ph], [0, ph]]), F = FONDOS[fondo], r = azar(semilla), c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'), I = g.createImageData(w, h), D = I.data;
  const en = (x, y) => { const q = H[6] * x + H[7] * y + 1; return [(H[0] * x + H[1] * y + H[2]) / q, (H[3] * x + H[4] * y + H[5]) / q]; };
  for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i += 4) { let [a, b] = en(x, y); a += 2.5 * Math.sin(b * .006 + 1); b += 2.5 * Math.sin(a * .007); let q, L = 1;
    if (a >= 0 && b >= 0 && a < pw - 1 && b < ph - 1) { const X = a | 0, Y = b | 0, f = a - X, e = b - Y, o = (Y * pw + X) * 4, m = k => (P[o + k] * (1 - f) + P[o + 4 + k] * f) * (1 - e) + (P[o + pw * 4 + k] * (1 - f) + P[o + pw * 4 + 4 + k] * f) * e; q = [m(0) * .93, m(1) * .93, m(2) * .93]; L = 1 + .035 * Math.sin(a * .005 + b * .003) + .02 * (granoEn(a | 0, b | 0) - .5); }
    else { q = F(x, y); const [s, t] = en(x - 16, y - 20); if (s > -14 && t > -14 && s < pw + 14 && t < ph + 14) L *= .62; }
    const dx = x / w - .5, dy = y / h - .5; L *= nivel * (1 - viñeta * 2 * (dx * dx + dy * dy)) * (1 - .22 * (x * lado / w + y / h - .5));
    if (sombra) { const d = (x - w * .62) * .8 + (y - h * .55) * .6 + 40 * Math.sin(y * .008), k = 1 / (1 + Math.exp(-d / (dura ? 6 : 70))); L *= 1 - sombra * k; }
    const z = () => (r() + r() + r() - 1.5) * 2 * ruido; D[i] = q[0] * L * luz[0] + z(); D[i + 1] = q[1] * L * luz[1] + z(); D[i + 2] = q[2] * L * luz[2] + z(); D[i + 3] = 255; }
  g.putImageData(I, 0, 0); if (desenfoque) { const k = document.createElement('canvas'); k.width = w; k.height = h; const q = k.getContext('2d'); q.filter = `blur(${desenfoque}px)`; q.drawImage(c, 0, 0); return k; } return c;
}

// Casos: los cuatro primeros son los ejemplos de la demo
const V = [[118, 172], [1092, 128], [1130, 1482], [86, 1500]];
export const CASOS = {
  perro: { d: 'perro', p: { trama: 'cuadros', papel: '#fbfcff', semilla: 5 }, f: { quad: [[96, 190], [1068, 118], [1140, 1440], [92, 1524]], fondo: 'madera', luz: [1, .965, .9] } },
  monstruo: { d: 'monstruo', p: { papel: '#ffd84a', semilla: 9 }, f: { quad: [[130, 110], [1100, 160], [1098, 1500], [70, 1470]], fondo: 'azul', luz: [1, .98, .95] } },
  patata: { d: 'patata', p: { semilla: 3 }, f: { quad: [[110, 130], [1080, 120], [1128, 1490], [76, 1484]], fondo: 'rojo', luz: [1, .97, .93], sombra: .25 } },
  casa: { d: 'casa', p: { papel: '#fdfdfb', semilla: 4 }, f: { quad: [[84, 150], [1090, 180], [1120, 1500], [120, 1522]], fondo: 'gris', luz: [.98, .99, 1] } },
  coche: { d: 'coche', p: { trama: 'rayas' }, f: { quad: V, fondo: 'madera' } },
  palo: { d: 'palo', p: { trama: '' }, f: { quad: V, fondo: 'blanca', nivel: .62, ruido: 8, luz: [1, .9, .7] } },
  serpiente: { d: 'serpiente', p: { papel: '#bfe6c8' }, f: { quad: V, fondo: 'gris' } },
  pelota: { d: 'pelota', p: {}, f: { quad: V, fondo: 'madera' } },
  pajaro: { d: 'pajaro', p: { trama: 'cuadros' }, f: { quad: [[230, 260], [1010, 180], [1150, 1390], [150, 1500]], fondo: 'rojo', sombra: .45, dura: 1 } },
  fantasma: { d: 'fantasma', p: { papel: '#ffd3de' }, f: { quad: V, fondo: 'azul', desenfoque: 1.6 } },
  perroOscuro: { d: 'perro', p: { trama: 'cuadros', semilla: 8 }, f: { quad: V, fondo: 'madera', nivel: .34, ruido: 9, luz: [1, .86, .62], sombra: .3 } },
  monstruoTorcido: { d: 'monstruo', p: { papel: '#ffffff' }, f: { quad: [[330, 150], [1140, 420], [840, 1480], [50, 1240]], fondo: 'madera', sombra: .4 } },
  patataCerca: { d: 'patata', p: { papel: '#ffffff' }, f: { quad: [[-120, -160], [1330, -140], [1360, 1790], [-150, 1770]], fondo: 'madera' } },
  // contornos que no se cierran
  monstruoAbierto: { d: 'monstruo', p: { sinColor: true, trama: 'cuadros', cortes: [[285, 700, 60], [560, 855, 55], [700, 440, 45]] }, f: { quad: V, fondo: 'madera', nivel: .7, ruido: 6 } },
  fantasmaAbierto: { d: 'fantasma', p: { cortes: [[480, 350, 65], [712, 800, 60]] }, f: { quad: [[96, 190], [1068, 118], [1140, 1440], [92, 1524]], fondo: 'azul', luz: [1, .95, .85] } },
  casaRayas: { d: 'casa', p: { trama: 'rayas' }, f: { quad: V, fondo: 'azul', nivel: .5, ruido: 7 } },
};
export const caso = n => { const k = CASOS[n]; return foto(hoja(k.d, k.p), k.f); };
