// La estantería: guarda las piezas en el aparato, las pone de pie y dice dónde va cada una.
import { Vidrio, N, M } from './fisica.js';
export const SITIOS = 12, ANCHO = 1.04, ALTO = 1.42; const CLAVE = 'cacharros.vidrio', lim = (v, a, b) => v < a ? a : v > b ? b : v;
export class Estante {
  constructor(pinta, colores, hilos) { this.pinta = pinta; this.colores = colores; this.hilos = hilos; this.p = Array(SITIOS).fill(null); let d = []; try { d = JSON.parse(localStorage.getItem(CLAVE)) || []; } catch { } d.slice(0, SITIOS).forEach((g, k) => { if (g) try { this.p[k] = this.monta(g); } catch { } }); }
  get cuantas() { return this.p.filter(Boolean).length; }
  graba() { try { localStorage.setItem(CLAVE, JSON.stringify(this.p.map(p => p?.g || null))); return true; } catch { return false; } }
  mete(v, color, hilos) { const k = this.p.findIndex(p => !p); if (k < 0) return -1; v.separa(); this.p[k] = this.monta({ ...v.guarda(), c: color, i: hilos }); this.guardada = this.graba(); return k; }
  saca(k) { const p = this.p[k]; if (!p) return; const g = this.pinta.g; g.deleteVertexArray(p.va); p.bs.forEach(b => g.deleteBuffer(b)); this.p[k] = null; this.graba(); }
  // Tumbada en la caña → de pie: la punta, que es la base, abajo. Si salió torcida, se queda torcida
  monta(g) {
    const v = Vidrio.de(g), n = 2 * (N + 1) * (M + 1), P = new Float32Array(n * 5), Q = new Float32Array(n * 3); v.malla(P, Q, 0, 0);
    const a = v.punto(v.x[N], 0, 0).c, b = v.punto(v.x[v.labio], 0, 0).c, d = [0, 1, 2].map(i => a[i] - b[i]), l = Math.hypot(...d); d.forEach((x, i) => d[i] = x / l);
    // giro que lleva d a (0,-1,0)
    const w = [d[2], 0, -d[0]], c = -d[1], k = 1 / Math.max(1 + c, 1e-4), R = [w[0] * w[0] * k + c, w[0] * w[1] * k - w[2], w[0] * w[2] * k + w[1], w[1] * w[0] * k + w[2], w[1] * w[1] * k + c, w[1] * w[2] * k - w[0], w[2] * w[0] * k - w[1], w[2] * w[1] * k + w[0], w[2] * w[2] * k + c], gira = (A, i) => { const x = A[i], y = A[i + 1], z = A[i + 2]; for (let j = 0; j < 3; j++) A[i + j] = R[j * 3] * x + R[j * 3 + 1] * y + R[j * 3 + 2] * z; };
    let y0 = 9, y1 = -9; for (let i = 0; i < n; i++) { gira(P, i * 5); gira(Q, i * 3); y0 = Math.min(y0, P[i * 5 + 1]); y1 = Math.max(y1, P[i * 5 + 1]); }
    let sx = 0, sz = 0, m = 0, base = 0, rm = 0; for (let i = 0; i < n / 2; i++) if (P[i * 5 + 1] < y0 + .03) { sx += P[i * 5]; sz += P[i * 5 + 2]; m++; } sx /= m; sz /= m;
    for (let i = 0; i < n; i++) { P[i * 5] -= sx; P[i * 5 + 1] -= y0; P[i * 5 + 2] -= sz; const r = Math.hypot(P[i * 5], P[i * 5 + 2]); rm = Math.max(rm, r); if (P[i * 5 + 1] < .008) base = Math.max(base, r); }
    const alto = y1 - y0, esc = Math.min(.95, .47 / rm, 1.04 / alto), H = alto * esc, llana = base > .11, corcho = llana ? 0 : Math.min(.24, rm * esc * .55), perfil = new Float32Array(64 * 4);
    for (let i = 0; i < n / 2; i++) { const q = lim(P[i * 5 + 1] / alto * 63, 0, 63) | 0, r = Math.hypot(P[i * 5], P[i * 5 + 2]) * esc; if (r > perfil[q * 4]) { perfil[q * 4] = r; perfil[q * 4 + 1] = v.h[Math.max(v.labio, i / (M + 1) | 0)] * esc; } }
    for (let q = 1; q < 64; q++) if (!perfil[q * 4]) { perfil[q * 4] = perfil[q * 4 - 4]; perfil[q * 4 + 1] = perfil[q * 4 - 3]; }
    let h = 0; for (let i = 45; i < 65; i++) h += v.h[i] / 20;
    return { g, ...this.pinta.fija(P, Q), H, R: rm * esc, esc, corcho, perfil, radio: Math.max(...v.r), pared: h, giro: 0, w: 0, cae: 0, vy: 0, hunde: corcho ? .05 : 0 };
  }
  rejilla(W, H) { const c = W > H * 1.15 ? 6 : W > H * .8 ? 4 : 3; return { cols: c, filas: SITIOS / c, ancho: ANCHO, alto: ALTO }; }
  sitio(k, r) { return [(k % r.cols - (r.cols - 1) / 2) * r.ancho, (r.filas / 2 - (k / r.cols | 0) - 1) * r.alto]; }
  // La pieza que hay bajo un punto de la pantalla (0 a 1, hacia arriba), o -1
  bajo(u, v, r) { const c = this.pinta.cam, x = (u * 2 - 1 - c.L[2]) / c.L[0] * c.z, y = (v * 2 - 1 - c.L[3]) / c.L[1] * c.z + c.o[1], i = Math.floor(x / r.ancho + r.cols / 2), j = Math.floor(r.filas / 2 - y / r.alto), k = j * r.cols + i; if (i < 0 || j < 0 || i >= r.cols || j >= r.filas || !this.p[k]) return -1; const [cx, cy] = this.sitio(k, r); return Math.abs(x - cx) < Math.max(this.p[k].R, .2) + .06 && y - cy < this.p[k].H + .16 ? k : -1; }
  mueve(dt, k0) { let toca = -1; this.p.forEach((p, k) => { if (!p) return; if (k != k0) p.giro += p.w * dt; p.w *= Math.exp(-dt / 1.6); if (p.cae > 0) { p.vy += dt * 3.2; p.cae = Math.max(0, p.cae - p.vy * dt); if (!p.cae) { p.vy = 0; toca = k; } } }); return toca; }
  piezas(r) {
    const g = this.pinta.g; return this.p.map((p, k) => { if (!p) return null; if (p.en != k) { p.en = k; g.bindTexture(g.TEXTURE_2D, this.pinta.perf); g.texSubImage2D(g.TEXTURE_2D, 0, 0, k, 64, 1, g.RGBA, g.FLOAT, p.perfil); } const [x, y] = this.sitio(k, r), c = Math.cos(p.giro), s = Math.sin(p.giro), alza = (p.corcho ? .08 - p.hunde * .6 : 0) + p.cae; return { va: p.va, rot: [c, 0, -s, 0, 1, 0, s, 0, c], sitio: [x, y + alza + .002, 0, p.esc], id: k, hilos: this.hilos[p.g.i], tinte: this.colores[p.g.c], pie: [p.H, p.R, p.corcho, 0], x, y }; }).filter(Boolean);
  }
}
