// La mano que se ve arriba. Con cámara es tu mano, recortada del vídeo como con tijeras; sin cámara, una mano de papel.
import { clamp, mix } from './util.js';
import { DEDOS } from './mano.js';
const W = 512, C = 256, E = 118;      // píxeles del lienzo; centro de la palma; largo de palma en píxeles
const R = [.2, .15, .13, .115, .1, .15, .115, .1, .09, .155, .12, .105, .095, .15, .112, .1, .09, .14, .1, .09, .08];      // medio ancho en cada punto, en largos de palma
export class Guante {
  constructor() { this.c = document.createElement('canvas'); this.c.width = this.c.height = W; this.g = this.c.getContext('2d'); this.m = document.createElement('canvas'); this.m.width = this.m.height = W; this.gm = this.m.getContext('2d'); this.yemas = DEDOS.map(() => [0, 0]); this.muñeca = [0, .6]; this.talon = [[-.2, .3], [.2, .3]]; this.version = 0; }
  // silueta: cápsulas de los dedos y la palma. mas: cuánto engorda el borde de papel
  silueta(g, Q, mas) {
    g.lineCap = g.lineJoin = 'round'; const tr = (a, b, ra, rb) => { const dx = Q[b][0] - Q[a][0], dy = Q[b][1] - Q[a][1], n = Math.max(1, Math.ceil(Math.hypot(dx, dy) / 7)); for (let i = 0; i <= n; i++) { const t = i / n; g.moveTo(Q[a][0] + dx * t, Q[a][1] + dy * t); g.arc(Q[a][0] + dx * t, Q[a][1] + dy * t, mix(ra, rb, t) * E + mas, 0, 7); } };
    g.beginPath(); for (const d of DEDOS) for (let i = 0; i < 3; i++) tr(d[i], d[i + 1], R[d[i]], R[d[i + 1]]); g.fill();
    const w = Q[0], y = [Q[9][0] - w[0], Q[9][1] - w[1]], l = Math.hypot(...y) || 1, ux = y[0] / l, uy = y[1] / l, s = Math.sign((Q[17][0] - Q[5][0]) * -uy + (Q[17][1] - Q[5][1]) * ux) || 1, px = -uy * s, py = ux * s, aw = .27 * E, bk = .34 * E, co = (a, b) => [w[0] + px * a - ux * b, w[1] + py * a - uy * b];
    this.corte = [co(-aw - mas * .4, bk + mas), co(aw + mas * .4, bk + mas)];
    g.beginPath(); for (const p of [this.corte[0], co(-aw, 0), Q[1], Q[2], Q[5], Q[9], Q[13], Q[17], co(aw, 0), this.corte[1]]) g.lineTo(p[0], p[1]); g.closePath(); g.lineWidth = .16 * E + 2 * mas; g.fill(); g.save(); g.beginPath(); for (const p of [Q[1], Q[5], Q[9], Q[13], Q[17], co(aw * .8, -.1 * E), co(-aw * .8, -.1 * E)]) g.lineTo(p[0], p[1]); g.closePath(); g.stroke(); g.restore();
    g.beginPath(); g.moveTo(...co(0, bk * .2)); g.lineTo(...co(0, -.3 * E)); g.lineWidth = 2 * aw + 2 * mas; g.lineCap = 'butt'; g.stroke(); g.lineCap = 'round';
  }
  // P: puntos en largos de palma respecto al centro, y hacia arriba
  coloca(P) { const Q = P.map(p => [C + p[0] * E, C - p[1] * E]); DEDOS.forEach((d, i) => { const a = P[d[3]], b = P[d[2]], l = Math.hypot(a[0] - b[0], a[1] - b[1]) || 1; this.yemas[i] = [a[0] + (a[0] - b[0]) / l * .05, a[1] + (a[1] - b[1]) / l * .05]; }); this.muñeca = [P[0][0], P[0][1]]; const m = (a, b, t) => [mix(P[a][0], P[b][0], t), mix(P[a][1], P[b][1], t)]; this.talon = [m(0, 5, .45), m(0, 17, .45)]; this.version++; return Q; }
  // video: fotograma analizado; m: la Mano que lo leyó
  recorta(video, m, espejo) {
    const P = m.P, e = m.M.e2; let cx = 0, cy = 0; for (const i of [0, 5, 9, 13, 17]) { cx += P[i][0] / 5; cy += P[i][1] / 5; } const Q = this.coloca(P.map(p => [(p[0] - cx) / e, (p[1] - cy) / e])), { g, gm } = this;
    gm.globalCompositeOperation = 'source-over'; gm.clearRect(0, 0, W, W); gm.fillStyle = gm.strokeStyle = '#000'; this.silueta(gm, Q, 3); gm.globalCompositeOperation = 'source-in'; const k = E / e / video.height; gm.save(); gm.imageSmoothingQuality = 'high'; gm.translate(C, C); if (espejo) { gm.translate(-cx * E / e, 0); gm.scale(-1, 1); gm.translate(-video.width * k, 0); } else gm.translate(-cx * E / e, 0); gm.drawImage(video, 0, -(1 - cy) * E / e, video.width * k, video.height * k); gm.restore();
    g.clearRect(0, 0, W, W); g.fillStyle = g.strokeStyle = '#f6ecd6'; this.silueta(g, Q, 12); g.drawImage(this.m, 0, 0); this.cinta(g);
  }
  cinta(g) { const [a, b] = this.corte; g.lineCap = 'butt'; g.strokeStyle = '#c8402e'; g.lineWidth = 12; g.beginPath(); g.moveTo(...a); g.lineTo(...b); g.stroke(); }
  // mano de papel. sigue la misma silueta, con uñas y nudillos a pluma
  papel(P, activo = []) {
    const Q = this.coloca(P), g = this.g; g.clearRect(0, 0, W, W); g.fillStyle = g.strokeStyle = '#3a2a1c'; this.silueta(g, Q, 6); g.fillStyle = g.strokeStyle = '#f2dcbc'; this.silueta(g, Q, 1.5);
    g.save(); g.globalCompositeOperation = 'source-atop'; const L = g.createLinearGradient(0, 120, 0, 420); L.addColorStop(0, 'rgba(190,110,70,.34)'); L.addColorStop(.5, 'rgba(230,170,120,.05)'); L.addColorStop(1, 'rgba(210,110,80,.3)'); g.fillStyle = L; g.fillRect(0, 0, W, W); g.restore();
    g.strokeStyle = 'rgba(58,42,28,.75)'; g.lineWidth = 3.2; g.lineCap = 'round';
    DEDOS.forEach((d, f) => { const t = Q[d[3]], b = Q[d[2]], c = Q[d[1]], a = Q[d[0]], l = Math.hypot(t[0] - b[0], t[1] - b[1]), an = Math.atan2(t[1] - b[1], t[0] - b[0]), et = clamp(l / (.2 * E)); if (et > .35) { g.save(); g.translate(t[0], t[1]); g.rotate(an); g.fillStyle = activo[f] ? '#e4572e' : '#fbeedd'; g.beginPath(); g.ellipse(-1, 0, .085 * E * et, .06 * E, 0, 0, 7); g.fill(); g.stroke(); g.restore(); }
      for (const [p, q, w] of [[c, a, R[d[1]]], [b, c, R[d[2]]]]) { const x = p[0] - q[0], y = p[1] - q[1], n = Math.hypot(x, y); if (n < .1 * E) continue; const X = -y / n, Y = x / n, s = w * E * .5; for (const k of [-3.5, 3.5]) { g.beginPath(); g.moveTo(p[0] + X * s + x / n * k, p[1] + Y * s + y / n * k); g.quadraticCurveTo(p[0] + x / n * (k * 2), p[1] + y / n * (k * 2), p[0] - X * s + x / n * k, p[1] - Y * s + y / n * k); g.stroke(); } } });
    g.beginPath(); for (const i of [5, 9, 13, 17]) { const a = Q[i], w = Q[0]; g.moveTo(a[0] + (w[0] - a[0]) * .12, a[1] + (w[1] - a[1]) * .12); g.lineTo(a[0] + (w[0] - a[0]) * .42, a[1] + (w[1] - a[1]) * .42); } g.globalAlpha = .35; g.stroke(); g.globalAlpha = 1; this.cinta(g);
  }
}
// 21 puntos de una mano de dorso con los dedos colgando, en largos de palma. tira: cuánto dobla cada dedo. lado: +1, el pulgar a la izquierda
const NUD = [[-.36, -.42], [-.13, -.5], [.1, -.47], [.32, -.36]], FAL = [[.5, .31, .26], [.56, .35, .27], [.5, .32, .26], [.38, .24, .21]], AB = [-13, -3, 8, 21];
export function manoDibujada(tira, lado = 1, ali = 0) {
  const G = Math.PI / 180, P = Array.from({ length: 21 }, () => [0, 0]); P[0] = [0, .5];
  for (let f = 0; f < 4; f++) { const v = clamp(tira[f + 1], 0, 1.1), fl = [6 + 72 * v, 8 + 88 * v, 6 + 44 * v], ab = AB[f] * G * (1 - .7 * v); let p = NUD[f], s = 0; P[5 + f * 4] = p; for (let k = 0; k < 3; k++) { s += fl[k]; const c = Math.cos(s * G), l = FAL[f][k]; p = [p[0] + Math.sin(ab) * l * c, p[1] - Math.cos(ab) * l * c]; P[6 + f * 4 + k] = p; } }
  { const v = clamp(tira[0], 0, 1.1), a = [mix(38, 16, v), mix(44, 2, v), mix(34, -22, v)], L = [.42, .33, .27]; let p = [-.2, .3]; P[1] = p; for (let k = 0; k < 3; k++) { p = [p[0] - Math.sin(a[k] * G) * L[k], p[1] - Math.cos(a[k] * G) * L[k]]; P[2 + k] = p; } }
  const c = Math.cos(ali * G), s = Math.sin(ali * G); return P.map(([x, y]) => { x *= lado; return [x * c - y * s, x * s + y * c]; });
}
