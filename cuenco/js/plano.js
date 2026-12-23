// Hacia dónde mira la palma y a qué distancia está, con una sola cámara. El modelo tiende a creer que la palma mira al objetivo;
// aquí se busca la inclinación más probable juntando cuatro pistas, cada una con su margen de error:
//  · el escorzo: las proporciones de una palma se conocen, y vista de lado se acorta (la pista fuerte)
//  · lo que dice el modelo   · la gravedad: quien coge agua pone la palma hacia arriba   · el fotograma anterior
import { mas, menos, por, dot, cruz, unit, largo, clamp } from './util.js';
const LADOS = [[0, 5, 9.5], [0, 9, 9.2], [0, 13, 8.75], [0, 17, 8.2], [5, 17, 6.1], [5, 9, 2.25], [9, 13, 2.15], [13, 17, 2.35]], PESO = [1, 1, 1, 1, 1.5, .25, .25, .25];
const SE = .05, SM = 34, SG = 21, SP = 14, GR = 180 / Math.PI;
const ang = (a, b) => Math.acos(clamp(dot(a, b), -1, 1)) * GR, robusto = (a, s, m) => { const q = (a / s) ** 2, M = (m / s) ** 2; return q / (1 + q / M); };
// rayos: q_i = (A, B, −1). Con normal n y el plano a distancia 1 por el centro de la palma, longitudes relativas y escala que mejor cuadra
function encaja(Q, c, n) {
  const k = dot(n, c); if (Math.abs(k) < .12) return null; const P = []; for (const i of [0, 5, 9, 13, 17]) { const d = dot(n, Q[i]); if (d * k <= 0 || Math.abs(d) < .06) return null; P[i] = por(Q[i], k / d); }
  let s = 0, w = 0; const L = LADOS.map(([i, j, l], q) => { const r = Math.log(largo(menos(P[i], P[j])) / l); s += r * PESO[q]; w += PESO[q]; return r; }); s /= w; let e = 0; L.forEach((r, q) => e += PESO[q] * (r - s) ** 2); return { e: e / SE ** 2, D: Math.exp(-s) };
}
export function plano(A, B, nm, up, prev) {
  const Q = A.map((a, i) => [a, B[i], -1]), c = [0, 5, 9, 13, 17].reduce((s, i) => mas(s, Q[i], .2), [0, 0, 0]), vis = unit(por(c, -1)), lado = Math.sign(dot(nm, vis)) || 1;
  const coste = n => { if (dot(n, vis) * lado < .1) return null; const f = encaja(Q, c, n); if (!f) return null; f.c = f.e + robusto(ang(n, nm), SM, 75) + (up ? robusto(ang(n, up), SG, 60) : 0) + (prev ? robusto(ang(n, prev), SP, 35) : 0); f.n = n; return f; };
  let m = null; const prueba = n => { const f = coste(n); if (f && (!m || f.c < m.c)) { m = f; return true; } return false; };
  const refl = unit(menos(por(vis, 2 * dot(nm, vis)), nm)); for (const n of [nm, refl, vis, up, prev]) if (n) prueba(dot(n, vis) * lado > 0 ? n : por(n, -1));
  const e1 = unit(cruz(vis, [0, 1, .01])), e2 = cruz(vis, e1); for (const t of [30, 55, 72]) for (let a = 0; a < 12; a++) { const s = Math.sin(t / GR), x = Math.cos(a * Math.PI / 6) * s, y = Math.sin(a * Math.PI / 6) * s; prueba(por(mas(mas(por(vis, Math.cos(t / GR)), e1, x), e2, y), lado)); }
  if (!m) return null; for (let h = .2; h > .004;) { let ok = false; const n = m.n, a = unit(cruz(n, Math.abs(n[1]) < .8 ? [0, 1, 0] : [1, 0, 0])), b = cruz(n, a); for (const [x, y] of [[h, 0], [-h, 0], [0, h], [0, -h], [h, h], [-h, -h], [h, -h], [-h, h]]) ok = prueba(unit(mas(mas(n, a, x), b, y))) || ok; if (!ok) h *= .5; }
  return m;      // {n, D: profundidad del centro, e: desajuste del escorzo}
}
