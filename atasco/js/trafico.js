// Los coches: cada uno mira solo al de delante. Nadie sabe que hay un atasco. Metros y segundos.
const { sqrt, max, min, abs, random } = Math;
export const LARGO = 4.4, VUELTA = 172, ENTRADA = 11; // ENTRADA: metros que tarda en incorporarse
// El conductor (modelo IDM): v0 a lo que iría solo, T segundos que deja con el de delante, s0 lo que deja parado, a acelera, b frena
export const TIPO = { v0: 11, T: 1.2, s0: 2, a: .75, b: 2.2 };
export class Trafico {
  constructor(n, tipo = TIPO, vuelta = VUELTA) { this.tipo = tipo; this.vuelta = vuelta; this.c = []; this.t = 0; for (let i = 0; i < n; i++) this.c.push(this.coche(i * vuelta / n)); const v = this.crucero(); for (const c of this.c) c.v = v; }
  // s: por dónde va su morro (crece sin parar); toca: segundos de freno que le quedan; mio: lo lleva el dedo
  coche(s) { return { s, v: 0, a: 0, toca: 0, mio: false, gas: false, k: 1 + (random() - .5) * .06, parado: 0, entra: 0, id: this.ids = (this.ids || 0) + 1 }; }
  // A qué velocidad irían todos si el hueco se repartiera por igual
  crucero(n = this.c.length) { const s = this.vuelta / n - LARGO, { v0, T, s0 } = this.tipo; let a = 0, b = v0; for (let i = 0; i < 40; i++) { const v = (a + b) / 2; if (1 - (v / v0) ** 4 - ((s0 + v * T) / max(.1, s)) ** 2 > 0) a = v; else b = v; } return a; }
  hueco(i) { const c = this.c[i], d = this.c[(i + 1) % this.c.length]; if (c == d) return this.vuelta; let g = (d.s - c.s) % this.vuelta; if (g < 0) g += this.vuelta; return g - LARGO; }
  idm(c, d, s, t = this.tipo) { const T = t.T * c.k, q = max(0, c.v * T + c.v * (c.v - d.v) / (2 * sqrt(t.a * t.b))); return t.a * (1 - (c.v / t.v0) ** 4 - ((t.s0 + q) / max(.15, s)) ** 2); }
  paso(dt) {
    const C = this.c, n = C.length; this.t += dt; for (let i = 0; i < n; i++) { const c = C[i], d = C[(i + 1) % n], s = this.hueco(i); let a = this.idm(c, d, s);
      if (c.mio) { const q = 1.2 + c.v * .35 + max(0, c.v * (c.v - d.v) / 5), freno = s < q ? -7 * min(1, (q / max(.2, s)) ** 2 - .6) : 9; a = min(freno, c.gas ? 2.3 * (1 - (c.v / 12) ** 2) : -1.5); }
      if (c.toca > 0) { c.toca -= dt; a = min(a, -6); } c.a = max(-8, a); }
    for (let i = 0; i < n; i++) { const c = C[i]; c.v = max(0, c.v + c.a * dt); c.parado = c.v < .7 ? c.parado + dt : 0; }
    for (const c of C) { c.s += c.v * dt; if (c.entra > 0) c.entra = max(0, c.entra - c.v * dt); } for (let i = 0; i < n; i++) { const h = this.hueco(i); if (h < .25 || h > this.vuelta - LARGO - .01 && n > 1) { C[i].v = min(C[i].v, C[(i + 1) % n].v); C[i].s -= h < .25 ? .25 - h : 0; } }
  }
  // Uno nuevo quiere entrar por E. Si no cabe, el de detrás le cede el paso y hay que esperar. Devuelve el coche, o null
  mete(E) {
    const C = this.c, n = C.length, V = this.vuelta, mod = x => ((x % V) + V) % V; let i = 0, m = V; for (let k = 0; k < n; k++) { const d = mod(E - C[k].s); if (d < m) { m = d; i = k; } } const d = C[(i + 1) % n], del = mod(d.s - E) - LARGO, det = m - LARGO; if (del > 1 && det > .8) { const c = this.coche(C[i].s + m); c.v = 1.2; c.entra = ENTRADA; c.toca = 0; C.splice(i + 1, 0, c); return c; }
    if (det > 1.5) C[i].toca = max(C[i].toca, .1); return null; }
  parados() { return this.c.filter(c => c.v < .7).length; }
  minima() { return min(...this.c.map(c => c.v)); }
  media() { return this.c.reduce((a, c) => a + c.v, 0) / this.c.length; }
}
