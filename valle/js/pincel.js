// Texturas hechas al arrancar: el mapa de pinceladas, el ruido y los toques de hoja. Ninguna imagen viene de fuera.
import { dado, ruido, fbm } from './azar.js';
import { textura } from './gl.js';

export const TRAZO = 512, ALCANCE = 40;
/** Mapa de pinceladas, tres capas: suelta, tumbada y de pie. En cada punto: rg = camino hasta el centro de la pincelada que lo tapa
    (en ±ALCANCE píxeles), b = número de la pincelada, a = surco de las cerdas. Quien toma el color del centro, pinta a pinceladas. */
export function creaTrazos(gl) {
  const T = TRAZO, d = new Uint8Array(T * T * 4 * 3), r = dado(77);
  for (let c = 0; c < 3; c++) {
    const base = c * T * T * 4, nb = 40, ini = new Float32Array(nb), fin = new Float32Array(nb), tono = new Float32Array(nb);
    for (let s = 0; s < 3400; s++) {
      const cx = r() * T, cy = r() * T, hl = r.entre(17, 37) * (c === 0 ? .82 : 1), hw = r.entre(4.5, 10.5), id = 1 + ((r() * 254) | 0);
      const g = c === 0 ? .55 + r.gauss() * .75 : c === 1 ? r.gauss() * .13 : Math.PI / 2 + r.gauss() * .2, ca = Math.cos(g), sa = Math.sin(g), cu = r.gauss() * .16;
      for (let i = 0; i < nb; i++) { const j = r(); ini[i] = -1 + .16 * r() + (j > .93 ? .4 * r() : 0); fin[i] = 1 - .3 * r() - (j < .16 ? .5 * r() : 0); tono[i] = r(); }
      for (let v = -hw; v <= hw; v += .62) {
        const q = v / hw, b = Math.min(nb - 1, ((q * .5 + .5) * nb) | 0), cabo = .3 * Math.abs(q) ** 3, a = tono[b] * .7 + tono[(b * 7 + 3) % nb] * .3;
        for (let u = -hl; u <= hl; u += .62) {
          const p = u / hl; if (p < ini[b] + cabo || p > fin[b] - cabo) continue;
          const vv = v + cu * (p * p - .33) * hl, dx = u * ca - vv * sa, dy = u * sa + vv * ca, x = ((cx + dx) | 0) & (T - 1), y = ((cy + dy) | 0) & (T - 1), o = base + (y * T + x) * 4;
          d[o] = 127.5 - (dx / ALCANCE) * 127.5; d[o + 1] = 127.5 - (dy / ALCANCE) * 127.5; d[o + 2] = id; d[o + 3] = 255 * (.18 + .64 * a + .18 * (1 - p) * .5);
        }
      }
    }
  }
  return textura(gl, { tipo: gl.TEXTURE_2D_ARRAY, w: T, h: T, capas: 3, datos: d, niveles: 10, repite: true, aniso: 4 });
}

/** Ruido plano que se repite. r y g: manchas grandes y medianas; b: motas; a: grano. Los tres primeros están igualados: valen menos de x en una fracción x de la superficie. */
export function creaRuido(gl) {
  const N = 256, d = new Float32Array(N * N * 4), r = dado(5), plano = [0, 1, 2].map(() => new Float32Array(N * N));
  for (let j = 0, q = 0; j < N; j++) for (let i = 0; i < N; i++, q++) {
    const x = i / N, y = j / N;
    plano[0][q] = fbm(x * 4, y * 4, 5, 4); plano[1][q] = fbm(x * 9 + 3.3, y * 9 + 7.7, 4, 9); plano[2][q] = ruido(x * 32, y * 32, 32) + .5 * ruido(x * 64, y * 64, 64); d[q * 4 + 3] = r();
  }
  plano.forEach((p, c) => { const o = new Uint32Array(N * N).map((_, i) => i).sort((a, b) => p[a] - p[b]); o.forEach((q, i) => { d[q * 4 + c] = i / (N * N); }); });
  return { tex: textura(gl, { w: N, h: N, fmt: gl.RGBA16F, datos: d, niveles: 9, repite: true, aniso: 4 }), d, N };
}

/** Toques de follaje, 4 × 2 en una hoja de 1024 × 512. r: a partir de qué frondosidad aparece cada punto (0 = nunca); g: ramitas; b: número de la hojita; a: relieve de la hojita (claro arriba).
    Fila 0: matas de hoja ancha. Fila 1: ramas de abeto que cuelgan (0-1) y matojos de hierba (2-3). */
export function creaToques(gl) {
  const C = 256, W = C * 4, H = C * 2, d = new Uint8Array(W * H * 4), r = dado(31);
  const punto = (cx, cy, x, y, v, c) => { x |= 0; y |= 0; if (x < 1 || y < 1 || x >= C - 1 || y >= C - 1) return; const o = ((cy * C + y) * W + cx * C + x) * 4; for (const k in c) d[o + +k] = c[k]; };
  const raya = (cx, cy, x0, y0, x1, y1, g0, g1, f) => { const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 1.5); for (let i = 0; i <= n; i++) { const t = i / n, g = g0 + (g1 - g0) * t, x = x0 + (x1 - x0) * t, y = y0 + (y1 - y0) * t; for (let a = -g; a <= g; a += .6) for (let b = -g; b <= g; b += .6) if (a * a + b * b <= g * g) f(x + a, y + b, t); } };
  for (let k = 0; k < 4; k++) {                                 // hoja ancha: ramitas en abanico y, encima, hojitas de fuera adentro
    for (let i = 0; i < 9; i++) { const g = r() * 6.283, l = r.entre(50, 112), mx = 128 + Math.cos(g) * l * .5 + r.gauss() * 9, my = 128 + Math.sin(g) * l * .5 + r.gauss() * 9, ex = 128 + Math.cos(g) * l, ey = 128 + Math.sin(g) * l; const f = (x, y) => punto(k, 0, x, y, 0, { 1: 255 }); raya(k, 0, 128, 128, mx, my, 1.9, 1.4, f); raya(k, 0, mx, my, ex, ey, 1.4, .8, f); for (let q = 0; q < 3; q++) { const h = g + r.gauss() * .8, m = r.entre(14, 34); raya(k, 0, mx, my, mx + Math.cos(h) * m, my + Math.sin(h) * m, 1, .7, f); } }
    const L = Array.from({ length: 74 }, () => { const g = r() * 6.283, q = Math.sqrt(r()) * (.72 + .28 * Math.sin(g * 3 + k * 2)); return { x: 128 + Math.cos(g) * q * 96, y: 128 + Math.sin(g) * q * 92, q, g }; }).sort((a, b) => b.y - a.y);
    for (const h of L) {
      const hl = r.entre(13, 23), hw = hl * r.entre(.48, .66), a = h.g + r.gauss() * .9, ca = Math.cos(a), sa = Math.sin(a), id = (r() * 255) | 0, um = Math.max(8, Math.min(250, 245 - 200 * (.35 * h.q + .65 * r())));
      for (let u = -hl; u <= hl; u += .6) { const w = hw * Math.pow(Math.max(0, 1 - (u / hl) ** 2), .62) * (1 - .22 * (u / hl)); for (let v = -w; v <= w; v += .6) { const dy = u * sa + v * ca; punto(k, 0, h.x + u * ca - v * sa, h.y + dy, 0, { 0: um, 2: id, 3: 128 - (dy / hl) * 105 }); } }
    }
  }
  for (let k = 0; k < 2; k++) for (let i = 0; i < 150; i++) {   // abeto: flecos que caen a los dos lados de una rama
    const t = i / 150, x = 128 + (r() - .5) * 212 * (.35 + .65 * t), y0 = 40 + 120 * t + Math.abs(x - 128) * .32 + r.gauss() * 7, l = r.entre(26, 50), dx = (x - 128) * .14 + r.gauss() * 5, id = (r() * 255) | 0, um = 250 - 90 * r();
    raya(k, 1, x, y0, x + dx, y0 + l, r.entre(4.2, 6.6), .9, (a, b, s) => punto(k, 1, a, b, 0, { 0: um, 2: id, 3: 235 - 200 * s }));
  }
  for (let k = 2; k < 4; k++) for (let i = 0; i < 30; i++) {    // hierba: hojas desde la base
    const x0 = 128 + r.gauss() * 34, x1 = x0 + (x0 - 128) * .9 + r.gauss() * 26, h = r.entre(110, 222), id = (r() * 255) | 0; let px = x0, py = 250;
    for (let s = 1; s <= 8; s++) { const t = s / 8, x = x0 + (x1 - x0) * t * t, y = 250 - h * t; raya(k, 1, px, py, x, y, 4.6 * (1 - (s - 1) / 8) + .7, 4.6 * (1 - t) + .7, (a, b) => punto(k, 1, a, b, 0, { 0: 250, 2: id, 3: 255 * (1 - (b / 256)) })); px = x; py = y; }
  }
  return textura(gl, { w: W, h: H, datos: d, niveles: 7, aniso: 2 });
}
