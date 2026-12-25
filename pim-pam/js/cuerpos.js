/* Los dos jugadores: dónde está cada hueso en el instante t. Función pura de t, como todo lo demás. Datos: datos/jugadores.*, que hace taller/jugadores.py */
const lim = (v, a, b) => v < a ? a : v > b ? b : v;
export class Cuerpos {
  constructor(ind, bin) {
    this.i = ind; this.n = ind.huesos.length; this.J = ind.reposo; this.P = ind.padres; this.OFF = this.J.map((q, k) => q.map((v, e) => v - this.J[Math.max(this.P[k], 0)][e]));
    this.d = ind.jugadores.map(j => ({ q: new Int16Array(bin, j.giros, ind.cuadros * this.n * 4), r: new Float32Array(bin, j.cadera, ind.cuadros * 3) }));
  }
  /* giros y sitios de los huesos. Entre cuadro y cuadro, una curva de Catmull-Rom */
  huesos(k, t) {
    const { hz, desde, cuadros } = this.i, N = this.n, { q, r } = this.d[k], x = lim((t - desde) * hz, 0, cuadros - 1.001), i = x | 0, f = x - i, a = [Math.max(i - 1, 0), i, i + 1, Math.min(i + 2, cuadros - 1)];
    const w = [-.5 * f + f * f - .5 * f ** 3, 1 - 2.5 * f * f + 1.5 * f ** 3, .5 * f + 2 * f * f - 1.5 * f ** 3, -.5 * f * f + .5 * f ** 3], G = [], X = [], c = (A, o, s) => w[0] * A[a[0] * s + o] + w[1] * A[a[1] * s + o] + w[2] * A[a[2] * s + o] + w[3] * A[a[3] * s + o];
    for (let j = 0; j < N; j++) {
      let v = [0, 1, 2, 3].map(e => c(q, j * 4 + e, N * 4)), l = Math.hypot(...v), [x, y, z, s] = v.map(e => e / l);
      const m = [1 - 2 * (y * y + z * z), 2 * (x * y + s * z), 2 * (x * z - s * y), 2 * (x * y - s * z), 1 - 2 * (x * x + z * z), 2 * (y * z + s * x), 2 * (x * z + s * y), 2 * (y * z - s * x), 1 - 2 * (x * x + y * y)]; G.push(m);
      const p = this.P[j]; if (p < 0) X.push([c(r, 0, 3), c(r, 1, 3), c(r, 2, 3)]); else { const g = G[p], o = this.OFF[j], b = X[p]; X.push([0, 1, 2].map(e => b[e] + g[e] * o[0] + g[3 + e] * o[1] + g[6 + e] * o[2])) }
    }
    return { G, X };
  }
  /* las matrices que llevan la malla del reposo a su sitio */
  piel(k, t, M = new Float32Array(this.n * 16)) {
    const { G, X } = this.huesos(k, t); for (let j = 0; j < this.n; j++) { const g = G[j], x = X[j], o = this.J[j]; for (let c = 0; c < 3; c++) { for (let e = 0; e < 3; e++) M[j * 16 + c * 4 + e] = g[c * 3 + e]; M[j * 16 + 12 + c] = x[c] - g[c] * o[0] - g[3 + c] * o[1] - g[6 + c] * o[2] } M[j * 16 + 15] = 1 }
    return M;
  }
}
