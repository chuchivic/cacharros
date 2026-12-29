// Al romperse, una pieza de torno se parte en gajos de su propia pared: lo que cae es lo mismo que se veía entero.
// Cada trozo: el contorno [r, y] que gira entre dos ángulos, con su grueso. De ahí salen los puntos que chocan y la malla.
const { cos, sin, PI, hypot, max } = Math;
export const suerte = s => () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; // el mismo golpe, los mismos trozos

export function trozos(dato, semilla) {
  const az = suerte(semilla * 7919 + 17), P = dato.perfil; let top = 0; for (let i = 0; i < P.length; i++) if (P[i][1] > P[top][1] + 1e-6 || P[i][1] > P[top][1] - 2e-3 && P[i][0] > P[top][0]) top = i; // hasta el borde, por fuera
  const fuera = [P[0]]; for (let i = 1; i <= top; i++) { const a = P[i - 1], b = P[i], n = Math.ceil(hypot(b[0] - a[0], b[1] - a[1]) / .012); for (let k = 1; k <= n; k++) fuera.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]); }
  let L = 0; const s = fuera.map((p, i) => i ? L += hypot(p[0] - fuera[i - 1][0], p[1] - fuera[i - 1][1]) : 0), bandas = L > .28 ? 4 : L > .1 ? 3 : 2, g = dato.tipo == 'vidrio' ? .0014 : dato.tipo == 'botella' ? .003 : .0045, r = [];
  let i0 = 0; for (let b = 0; b < bandas; b++) {
    const hasta = b == bandas - 1 ? L : L * (b + 1 + (az() - .5) * .4) / bandas; let i1 = i0 + 1; while (i1 < s.length - 1 && s[i1] < hasta) i1++;
    const c = fuera.slice(i0, i1 + 1); i0 = i1; if (c.length < 2) continue; const R = max(...c.map(p => p[0])), n = R < .014 ? 1 : R < .05 ? 3 : 4 + (az() * 2 | 0), a0 = az() * 6;
    for (let k = 0; k < n; k++) { const q = az() * .35; const A = a0 + (k + (k ? r.q || 0 : 0)) / n * 2 * PI, B = a0 + (k + 1 + (k < n - 1 ? q : 0)) / n * 2 * PI; r.q = q; r.push({ c, a: A, b: B, g }); }
  }
  delete r.q; const y0 = dato.f.cy, m = dato.f.masa / r.length;
  for (const t of r) {
    const am = (t.a + t.b) / 2, e = [t.c[0], t.c[t.c.length >> 1], t.c[t.c.length - 1]], p = []; for (const a of t.b - t.a > 5 ? [0, 2.1, 4.2] : [t.a, am, t.b]) for (const [R, y] of e) p.push([R * cos(a), y - y0, R * sin(a)]);
    const o = [0, 1, 2].map(d => p.reduce((s, q) => s + q[d], 0) / p.length); let rad = 0; const pts = []; for (const q of p) { const w = q.map((v, d) => v - o[d]); rad = max(rad, hypot(...w)); pts.push(...w); }
    t.o = o; t.f = { tipo: 'trozo', masa: max(.012, m), I: Array(3).fill(max(.012, m) * max(.012, rad) ** 2 * .3), cy: 0, pts, anillos: [], radio: rad };
  }
  return r;
}
