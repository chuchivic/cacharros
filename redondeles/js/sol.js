// El Sol como un puñado de puntos repartidos por su forma, sea la que sea. No sabe nada de dibujos.
// Cada punto lleva su peso (la parte de Sol que le toca). Al cambiar la forma, los puntos van solos a su sitio.
export const ANGULO = .00465, ALTURA = 52 * Math.PI / 180;   // medio Sol visto desde aquí, en radianes; y lo alto que está
export const LUNA = .93;   // en radios de Sol: un poco menor, como en los eclipses anulares
const G = 60, LADO = 1.3, CELDA = 2 * LADO / G, { hypot, max, min, sqrt, PI, cos, sin } = Math, lim = v => max(0, min(1, v));
export class Sol {
  constructor(n = 64) {
    this.n = n; this.p = new Float32Array(n * 3); this.q = new Float32Array(n * 3); this.masa = new Float32Array(G * G); this.area = 1;
    for (let i = 0; i < n; i++) { const r = sqrt((i + .5) / n), a = i * 2.39996; this.p.set([r * cos(a), r * sin(a), 1 / n], i * 3); }
    this.eclipse(9, 9); for (let i = 0; i < 25; i++) this.paso(); }
  // f(x, y): cuánto Sol hay en ese punto, de 0 a 1. El radio del Sol es 1 y la y va hacia arriba
  forma(f) { let s = 0; for (let j = 0; j < G; j++) for (let i = 0; i < G; i++) s += this.masa[j * G + i] = f((i + .5) * CELDA - LADO, (j + .5) * CELDA - LADO);
    this.area = s * CELDA * CELDA / PI; this.inquieto = 30; }
  eclipse(x, y) { this.forma((a, b) => lim((1 - hypot(a, b)) / CELDA + .5) * lim((hypot(a - x, b - y) - LUNA) / CELDA + .5)); }
  // Una silueta dibujada: puntos [x, y] en cualquier unidad, con la y hacia arriba. Se centra y se pone del tamaño del Sol
  silueta(puntos) { const s = normaliza(puntos, 1.2); this.forma((a, b) => { let n = 0; for (const [i, j] of [[-.25, -.25], [.25, -.25], [-.25, .25], [.25, .25]]) n += dentro(s, a + i * CELDA, b + j * CELDA); return n / 4; }); return s; }
  paso() {   // cada trocito de Sol se va con su punto más cercano, y el punto al centro de los suyos (Lloyd)
    const { n, p, masa } = this, sx = new Float64Array(n), sy = new Float64Array(n), sm = new Float64Array(n); let total = 0;
    for (let j = 0, c = 0; j < G; j++) for (let i = 0; i < G; i++, c++) { const m = masa[c]; if (m < .02) continue;
      const x = (i + .5) * CELDA - LADO, y = (j + .5) * CELDA - LADO; let k = 0, d = 1e9;
      for (let t = 0, o = 0; t < n; t++, o += 3) { const a = p[o] - x, b = p[o + 1] - y, e = a * a + b * b; if (e < d) { d = e; k = t; } }
      sx[k] += m * x; sy[k] += m * y; sm[k] += m; total += m; }
    if (!total) return;
    let gordo = 0; for (let k = 1; k < n; k++) if (sm[k] > sm[gordo]) gordo = k;
    for (let k = 0, o = 0; k < n; k++, o += 3) {
      if (sm[k] > 0) { p[o] = sx[k] / sm[k]; p[o + 1] = sy[k] / sm[k]; }
      else { p[o] += (p[gordo * 3] + .05 * cos(k) - p[o]) * .5; p[o + 1] += (p[gordo * 3 + 1] + .05 * sin(k) - p[o + 1]) * .5; }   // se quedó sin nada: va a ayudar al más cargado
      p[o + 2] = sm[k] / total; }
    this.inquieto--; }
  // De puntos del Sol a rayos: cuánto se corre cada uno, en x y en z, por metro que sube
  rayos() { const { n, p, q } = this, sa = sin(ALTURA), ca = cos(ALTURA);
    for (let o = 0; o < n * 3; o += 3) { const u = p[o] * ANGULO, v = p[o + 1] * ANGULO, y = sa + v * ca; q[o] = u / y; q[o + 1] = (-ca + v * sa) / y; q[o + 2] = p[o + 2]; } return q; }
  get separa() { return sqrt(PI * max(this.area, .01) / this.n) * ANGULO / sin(ALTURA); }   // lo que hay entre dos rayos, por metro
}
export const dentro = (s, x, y) => { let d = false; for (let i = 0, j = s.length - 1; i < s.length; j = i++) { const [a, b] = s[i], [c, e] = s[j]; if (b > y !== e > y && x < (c - a) * (y - b) / (e - b) + a) d = !d; } return d ? 1 : 0; };
export function normaliza(s, radio) { let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (const [x, y] of s) { x0 = min(x0, x); x1 = max(x1, x); y0 = min(y0, y); y1 = max(y1, y); }
  const k = 2 * radio / max(x1 - x0, y1 - y0, 1e-6), cx = (x0 + x1) / 2, cy = (y0 + y1) / 2; return s.map(([x, y]) => [(x - cx) * k, (y - cy) * k]); }
export const superficie = s => { let a = 0; for (let i = 0, j = s.length - 1; i < s.length; j = i++) a += s[j][0] * s[i][1] - s[i][0] * s[j][1]; return Math.abs(a) / 2; };
export const estrella = Array.from({ length: 10 }, (_, i) => { const r = i % 2 ? .42 : 1, a = PI / 2 + i * PI / 5; return [r * cos(a), r * sin(a)]; });
export const corazon = Array.from({ length: 48 }, (_, i) => { const t = i / 48 * 2 * PI; return [16 * sin(t) ** 3 / 17, (13 * cos(t) - 5 * cos(2 * t) - 2 * cos(3 * t) - cos(4 * t)) / 17]; });
