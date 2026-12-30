// Un cuerpo blando hecho de cápsulas: distancia, piel que sigue a los huesos, malla y puntos donde nace el pelo.
// No sabe si es un perro ni sabe nada de la pantalla. Unidad: medio metro.
const { min, max, abs, hypot, sqrt, exp, ceil, floor } = Math;
export const azar = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

export class Bulto {
  // cápsulas: { a, b, ra, rb, ha, hb, g, ...lo que quiera quien las hace }. ha y hb son el hueso de cada punta; g, el grupo:
  // las del mismo grupo se funden (con radio «k») y entre grupos no, para que una oreja no se pegue a la cabeza.
  constructor(caps, huesos, k = .1) {
    this.caps = caps; this.n = caps.length; this.k = k; this.nh = huesos;
    this.M = new Float32Array(huesos * 12); for (let h = 0; h < huesos; h++) this.M[h * 12] = this.M[h * 12 + 5] = this.M[h * 12 + 10] = 1;
    this.E0 = new Float32Array(this.n * 6); this.E1 = new Float32Array(this.n * 6); this.C = new Float32Array(this.n * 9); this.N = new Float32Array(3); this.cerca = 0;
    this.pon(); this.E0.set(this.E1); this.entre(1); this.C0 = this.C.slice();
  }
  // Con las matrices de los huesos ya puestas en M (3×4 por filas), lleva las puntas a su sitio. La postura anterior queda en E0
  pon() {
    this.E0.set(this.E1);
    for (let c = 0; c < this.n; c++) { const q = this.caps[c]; this.punto(q.ha, q.a, this.E1, c * 6); this.punto(q.hb, q.b, this.E1, c * 6 + 3); }
  }
  punto(h, p, out, o) { const M = this.M, i = h * 12; for (let f = 0; f < 3; f++) out[o + f] = M[i + f * 4] * p[0] + M[i + f * 4 + 1] * p[1] + M[i + f * 4 + 2] * p[2] + M[i + f * 4 + 3]; }
  // La postura a medio camino entre la anterior (u = 0) y la de ahora (u = 1)
  entre(u) {
    const { C, E0, E1 } = this;
    for (let c = 0; c < this.n; c++) { const e = c * 6, o = c * 9, q = this.caps[c]; for (let f = 0; f < 3; f++) { const a = E0[e + f] + (E1[e + f] - E0[e + f]) * u, b = E0[e + 3 + f] + (E1[e + 3 + f] - E0[e + 3 + f]) * u; C[o + f] = a; C[o + 3 + f] = b - a; } C[o + 6] = q.ra; C[o + 7] = q.rb - q.ra; C[o + 8] = 1 / max(1e-9, C[o + 3] ** 2 + C[o + 4] ** 2 + C[o + 5] ** 2); }
  }
  // Distancia a la piel y, en N, hacia dónde se sale. «lista»: solo esas cápsulas
  dist(x, y, z, grupo = -1) {
    const { C, caps, N, k } = this; let D = 1e9, nx = 0, ny = 1, nz = 0, G = -1, mejor = 1e9, d0 = 1e9, x0 = 0, y0 = 1, z0 = 0;
    for (let c = 0; c <= this.n; c++) {
      if (c == this.n || caps[c].g != G) { if (D < d0) { d0 = D; x0 = nx; y0 = ny; z0 = nz; } if (c == this.n) break; G = caps[c].g; D = 1e9; } if (grupo >= 0 && G != grupo) continue;
      const o = c * 9, px = x - C[o], py = y - C[o + 1], pz = z - C[o + 2]; let t = (px * C[o + 3] + py * C[o + 4] + pz * C[o + 5]) * C[o + 8]; t = t < 0 ? 0 : t > 1 ? 1 : t;
      const qx = px - C[o + 3] * t, qy = py - C[o + 4] * t, qz = pz - C[o + 5] * t, l = sqrt(qx * qx + qy * qy + qz * qz) || 1e-6, d = l - C[o + 6] - C[o + 7] * t; if (d < mejor) { mejor = d; this.cerca = c; }
      if (D > 1e8) { D = d; nx = qx / l; ny = qy / l; nz = qz / l; } else { let h = .5 + .5 * (D - d) / k; h = h < 0 ? 0 : h > 1 ? 1 : h; nx += (qx / l - nx) * h; ny += (qy / l - ny) * h; nz += (qz / l - nz) * h; D += (d - D) * h - k * h * (1 - h); }
    }
    const l = hypot(x0, y0, z0) || 1; N[0] = x0 / l; N[1] = y0 / l; N[2] = z0 / l; return d0;
  }
  // Malla, siembra y pesos se piden siempre en la postura de reposo, esté como esté el cuerpo ahora
  enReposo(f) { const c = this.C; this.C = this.C0; try { return f(); } finally { this.C = c; } }
  // Rayo contra el cuerpo engordado «mas»: distancia recorrida, o −1
  rayo(o, d, mas = 0, lejos = 30) { let t = 0; for (let i = 0; i < 70 && t < lejos; i++) { const q = this.dist(o[0] + d[0] * t, o[1] + d[1] * t, o[2] + d[2] * t) - mas; if (q < .004) return t; t += q * .9; } return -1; }
  // De qué huesos cuelga un punto de la piel en reposo: hasta cuatro, con su peso
  pesos(x, y, z, g) {
    const { C0: C, caps } = this, W = new Map; for (let c = 0; c < this.n; c++) { if (caps[c].g != g) continue; const o = c * 9, px = x - C[o], py = y - C[o + 1], pz = z - C[o + 2], t = min(1, max(0, (px * C[o + 3] + py * C[o + 4] + pz * C[o + 5]) * C[o + 8])), d = hypot(px - C[o + 3] * t, py - C[o + 4] * t, pz - C[o + 5] * t) - C[o + 6] - C[o + 7] * t, w = exp(-max(0, d) * 26); W.set(caps[c].ha, (W.get(caps[c].ha) || 0) + w * (1 - t)); W.set(caps[c].hb, (W.get(caps[c].hb) || 0) + w * t); }
    const l = [...W].sort((a, b) => b[1] - a[1]).slice(0, 4); while (l.length < 4) l.push([0, 0]); const s = l.reduce((s, a) => s + a[1], 0); return { h: l.map(a => a[0]), w: l.map(a => a[1] / s) };
  }
  // Contra qué cápsulas puede chocar un pelo que nace en p: las de su grupo y las del grupo 0, que es el tronco, salvo que nazca ya dentro. Un bit por cápsula
  puede(x, y, z, g) { let m = 0; for (let c = 0; c < this.n; c++) { const o = c * 9, C = this.C0; if (this.caps[c].g == g) { m |= 1 << c; continue; } if (this.caps[c].g) continue; const px = x - C[o], py = y - C[o + 1], pz = z - C[o + 2], t = min(1, max(0, (px * C[o + 3] + py * C[o + 4] + pz * C[o + 5]) * C[o + 8])); if (hypot(px - C[o + 3] * t, py - C[o + 4] * t, pz - C[o + 5] * t) - C[o + 6] - C[o + 7] * t > .04) m |= 1 << c; } return m; }

  // La piel: malla de cada grupo por «surface nets». Se hace una vez, en reposo
  malla(paso = .05) {
    const P = [], I = [], GR = []; for (const g of new Set(this.caps.map(c => c.g))) {
      const a = [1e9, 1e9, 1e9], b = [-1e9, -1e9, -1e9]; for (const c of this.caps) if (c.g == g) for (let f = 0; f < 3; f++) { a[f] = min(a[f], c.a[f] - c.ra, c.b[f] - c.rb); b[f] = max(b[f], c.a[f] + c.ra, c.b[f] + c.rb); }
      const p = g ? paso * .6 : paso, n = a.map((v, f) => ceil((b[f] - v) / p) + 5), o = a.map(v => v - 2 * p), V = new Float32Array(n[0] * n[1] * n[2]), id = (i, j, k) => i + n[0] * (j + n[1] * k); for (let k = 0; k < n[2]; k++) for (let j = 0; j < n[1]; j++) for (let i = 0; i < n[0]; i++) V[id(i, j, k)] = this.dist(o[0] + i * p, o[1] + j * p, o[2] + k * p, g);
      const X = new Int32Array(V.length).fill(-1), e = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
      for (let k = 0; k < n[2] - 1; k++) for (let j = 0; j < n[1] - 1; j++) for (let i = 0; i < n[0] - 1; i++) {
        const v = []; let neg = 0; for (let q = 0; q < 8; q++) { v[q] = V[id(i + (q & 1), j + (q >> 1 & 1), k + (q >> 2))]; if (v[q] < 0) neg++; } if (!neg || neg == 8) continue; let x = 0, y = 0, z = 0, m = 0;
        for (const [q, r] of e) if (v[q] < 0 != v[r] < 0) { const t = v[q] / (v[q] - v[r]); x += (q & 1) + ((r & 1) - (q & 1)) * t; y += (q >> 1 & 1) + ((r >> 1 & 1) - (q >> 1 & 1)) * t; z += (q >> 2) + ((r >> 2) - (q >> 2)) * t; m++; }
        X[id(i, j, k)] = GR.length; const w = [o[0] + (i + x / m) * p, o[1] + (j + y / m) * p, o[2] + (k + z / m) * p]; for (let v = 0; v < 2; v++) { const d = this.dist(...w, g); w[0] -= this.N[0] * d; w[1] -= this.N[1] * d; w[2] -= this.N[2] * d; } P.push(...w); GR.push(g);
      }
      const cara = (a, b, c, d, gira) => { if (min(a, b, c, d) < 0) return; gira ? I.push(a, c, b, a, d, c) : I.push(a, b, c, a, c, d); };
      for (let k = 1; k < n[2] - 1; k++) for (let j = 1; j < n[1] - 1; j++) for (let i = 1; i < n[0] - 1; i++) { const v = V[id(i, j, k)] < 0; if (v != V[id(i + 1, j, k)] < 0) cara(X[id(i, j - 1, k - 1)], X[id(i, j, k - 1)], X[id(i, j, k)], X[id(i, j - 1, k)], !v); if (v != V[id(i, j + 1, k)] < 0) cara(X[id(i - 1, j, k - 1)], X[id(i, j, k - 1)], X[id(i, j, k)], X[id(i - 1, j, k)], v); if (v != V[id(i, j, k + 1)] < 0) cara(X[id(i - 1, j - 1, k)], X[id(i, j - 1, k)], X[id(i, j, k)], X[id(i - 1, j, k)], !v); }
    }
    const n = GR.length, N = new Float32Array(n * 3), h = new Uint8Array(n * 4), w = new Float32Array(n * 4); for (let i = 0; i < n; i++) { this.dist(P[i * 3], P[i * 3 + 1], P[i * 3 + 2], GR[i]); N.set(this.N, i * 3); const q = this.pesos(P[i * 3], P[i * 3 + 1], P[i * 3 + 2], GR[i]); h.set(q.h, i * 4); w.set(q.w, i * 4); }
    return this.piel = { n, P: new Float32Array(P), N, I: new Uint32Array(I), g: new Uint8Array(GR), h, w };
  }
  // «cuantos» puntos al azar por la piel. «quiere(p, n, cápsula)» da la densidad, de 0 a 1. Con separa, repartidos sin amontonarse
  siembra(...a) { return this.enReposo(() => this.siembraYa(...a)); }
  siembraYa(cuantos, rnd, quiere, separa) {
    const m = this.piel, nt = m.I.length / 3, A = new Float32Array(nt + 1); for (let t = 0; t < nt; t++) { const [a, b, c] = [0, 1, 2].map(k => m.I[t * 3 + k] * 3), u = [0, 1, 2].map(f => m.P[b + f] - m.P[a + f]), v = [0, 1, 2].map(f => m.P[c + f] - m.P[a + f]); A[t + 1] = A[t] + hypot(u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]) / 2; }
    const uno = () => { for (; ;) { const q = rnd() * A[nt]; let lo = 0, hi = nt; while (hi - lo > 1) { const c = lo + hi >> 1; if (A[c] <= q) lo = c; else hi = c; } let u = rnd(), v = rnd(); if (u + v > 1) { u = 1 - u; v = 1 - v; } const [a, b, c] = [0, 1, 2].map(k => m.I[lo * 3 + k]), p = [0, 1, 2].map(f => m.P[a * 3 + f] * (1 - u - v) + m.P[b * 3 + f] * u + m.P[c * 3 + f] * v), g = m.g[a], d = this.dist(...p, g), n = [...this.N]; for (let f = 0; f < 3; f++) p[f] -= n[f] * d; let cap = -1, mejor = 1e9; for (let c = 0; c < this.n; c++) { if (this.caps[c].g != g) continue; const o = c * 9, C = this.C, P = p.map((x, f) => x - C[o + f]), t = min(1, max(0, (P[0] * C[o + 3] + P[1] * C[o + 4] + P[2] * C[o + 5]) * C[o + 8])), e = hypot(...P.map((x, f) => x - C[o + 3 + f] * t)) - C[o + 6] - C[o + 7] * t; if (e < mejor) { mejor = e; cap = c; } } const k = quiere(p, n, cap); if (rnd() < k) return { p, n, g, cap, k }; } };
    if (!separa) return Array.from({ length: cuantos }, uno);
    const C = Array.from({ length: cuantos * 9 }, uno), S = []; let r = sqrt(A[nt] / cuantos) * 1.05; while (S.length < cuantos && r > .001) { for (const c of C) { if (S.length >= cuantos) break; if (c.s) continue; let ok = true; for (const s of S) if (s.g == c.g && (s.p[0] - c.p[0]) ** 2 + (s.p[1] - c.p[1]) ** 2 + (s.p[2] - c.p[2]) ** 2 < r * r) { ok = false; break; } if (ok) { c.s = true; S.push(c); } } r *= .93; } return S;
  }
}
