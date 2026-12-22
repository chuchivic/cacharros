// Encuentra la hoja en una imagen, corrige perspectiva y sombra, y separa la tinta del papel. Sin modelos: solo cuentas sobre los píxeles.
// Todo son funciones puras sobre matrices, para poder correr en un Worker y en las pruebas.

export function reduce(d, w, h, W) { // reducción por áreas a ancho W
  const H = Math.max(1, Math.round(h * W / w)); if (W >= w) return { d: new Uint8ClampedArray(d), w, h };
  const o = new Uint8ClampedArray(W * H * 4), sx = w / W, sy = h / H, pasoX = Math.max(1, sx / 3 | 0), pasoY = Math.max(1, sy / 3 | 0);
  for (let y = 0, q = 0; y < H; y++) { const y0 = y * sy | 0, y1 = Math.max(y0 + 1, (y + 1) * sy | 0); for (let x = 0; x < W; x++, q += 4) { const x0 = x * sx | 0, x1 = Math.max(x0 + 1, (x + 1) * sx | 0); let r = 0, g = 0, b = 0, n = 0;
    for (let j = y0; j < y1; j += pasoY) for (let i = x0, p = (j * w + x0) * 4; i < x1; i += pasoX, p += 4 * pasoX) { r += d[p]; g += d[p + 1]; b += d[p + 2]; n++; } o[q] = r / n; o[q + 1] = g / n; o[q + 2] = b / n; o[q + 3] = 255; } }
  return { d: o, w: W, h: H };
}

export function homografia(o, d) {
  const A = []; for (let i = 0; i < 4; i++) { const [x, y] = o[i], [X, Y] = d[i]; A.push([x, y, 1, 0, 0, 0, -X * x, -X * y, X], [0, 0, 0, x, y, 1, -Y * x, -Y * y, Y]); }
  for (let i = 0; i < 8; i++) { let p = i; for (let k = i; k < 8; k++) if (Math.abs(A[k][i]) > Math.abs(A[p][i])) p = k; [A[i], A[p]] = [A[p], A[i]]; const v = A[i][i] || 1e-9; for (let k = 0; k < 8; k++) if (k !== i) { const f = A[k][i] / v; for (let j = i; j < 9; j++) A[k][j] -= f * A[i][j]; } }
  return [...A.map((r, i) => r[8] / (r[i] || 1e-9)), 1];
}
export const aplica = (H, x, y) => { const q = H[6] * x + H[7] * y + H[8]; return [(H[0] * x + H[1] * y + H[2]) / q, (H[3] * x + H[4] * y + H[5]) / q]; };

const minmax = (a, w, h, r, max) => { // máximo o mínimo en ventana cuadrada, separable
  const t = new Float32Array(a.length), o = new Float32Array(a.length), s = max ? 1 : -1;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let m = -1e9; for (let i = Math.max(0, x - r), e = Math.min(w - 1, x + r); i <= e; i++) { const v = s * a[y * w + i]; if (v > m) m = v; } t[y * w + x] = m; }
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let m = -1e9; for (let i = Math.max(0, y - r), e = Math.min(h - 1, y + r); i <= e; i++) { const v = t[i * w + x]; if (v > m) m = v; } o[y * w + x] = s * m; } return o; };
export const difumina = (a, w, h, r) => { let b = a; for (let k = 0; k < 2; k++) { const t = new Float32Array(a.length), o = new Float32Array(a.length), n = 2 * r + 1;
  for (let y = 0; y < h; y++) { let s = 0; const f = y * w; for (let i = -r; i <= r; i++) s += b[f + Math.min(w - 1, Math.max(0, i))]; for (let x = 0; x < w; x++) { t[f + x] = s / n; s += b[f + Math.min(w - 1, x + r + 1)] - b[f + Math.max(0, x - r)]; } }
  for (let x = 0; x < w; x++) { let s = 0; for (let i = -r; i <= r; i++) s += t[Math.min(h - 1, Math.max(0, i)) * w + x]; for (let y = 0; y < h; y++) { o[y * w + x] = s / n; s += t[Math.min(h - 1, y + r + 1) * w + x] - t[Math.max(0, y - r) * w + x]; } } b = o; } return b; };

export function etiquetas(m, w, h, ocho = true) { // componentes conexas de m≠0
  const l = new Int32Array(w * h), c = [], pila = new Int32Array(w * h); let n = 0;
  for (let i = 0; i < l.length; i++) if (m[i] && !l[i]) { n++; let k = 0, a = 0, x0 = w, x1 = 0, y0 = h, y1 = 0, sx = 0, sy = 0; pila[k++] = i; l[i] = n;
    while (k) { const p = pila[--k], x = p % w, y = (p - x) / w; a++; sx += x; sy += y; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
      for (let j = -1; j <= 1; j++) for (let e = -1; e <= 1; e++) if ((e || j) && (ocho || !e || !j)) { const X = x + e, Y = y + j; if (X >= 0 && Y >= 0 && X < w && Y < h) { const q = Y * w + X; if (m[q] && !l[q]) { l[q] = n; pila[k++] = q; } } } }
    c.push({ id: n, a, x0, x1, y0, y1, cx: sx / a, cy: sy / a }); }
  return { l, c };
}
export function rellenaHuecos(m, w, h) { // todo lo que no se alcanza desde el borde
  const f = new Uint8Array(w * h), p = []; const mete = i => { if (!m[i] && !f[i]) { f[i] = 1; p.push(i); } }; for (let x = 0; x < w; x++) { mete(x); mete((h - 1) * w + x); } for (let y = 0; y < h; y++) { mete(y * w); mete(y * w + w - 1); }
  while (p.length) { const i = p.pop(), x = i % w; if (x) mete(i - 1); if (x < w - 1) mete(i + 1); if (i >= w) mete(i - w); if (i < w * (h - 1)) mete(i + w); } const o = new Uint8Array(w * h); for (let i = 0; i < o.length; i++) o[i] = f[i] ? 0 : 1; return o; }

function envolvente(P) { P.sort((a, b) => a[0] - b[0] || a[1] - b[1]); const c = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]), m = l => { const s = []; for (const p of l) { while (s.length > 1 && c(s[s.length - 2], s[s.length - 1], p) <= 0) s.pop(); s.push(p); } s.pop(); return s; }; return [...m(P), ...m(P.slice().reverse())]; }
const corte = (a, b, c, d) => { const A = b[1] - a[1], B = a[0] - b[0], C = A * a[0] + B * a[1], E = d[1] - c[1], F = c[0] - d[0], G = E * c[0] + F * c[1], D = A * F - E * B; return Math.abs(D) < 1e-6 ? null : [(F * C - B * G) / D, (A * G - E * C) / D]; };
const area = p => { let s = 0; for (let i = 0, j = p.length - 1; i < p.length; j = i++) s += p[j][0] * p[i][1] - p[i][0] * p[j][1]; return Math.abs(s / 2); };
function cuadrilatero(hull) { // quita lados alargando los vecinos, siempre el que menos área añade
  const P = hull.slice(); while (P.length > 4) { let mejor = null; for (let i = 0; i < P.length; i++) { const a = P[(i + P.length - 1) % P.length], b = P[i], c = P[(i + 1) % P.length], d = P[(i + 2) % P.length], x = corte(a, b, d, c); if (!x) continue; const k = Math.abs((b[0] - c[0]) * (x[1] - c[1]) - (b[1] - c[1]) * (x[0] - c[0])) / 2, fuera = (x[0] - b[0]) * (b[0] - a[0]) + (x[1] - b[1]) * (b[1] - a[1]) < -1e-6; if (!fuera && (!mejor || k < mejor.k)) mejor = { k, i, x }; }
    if (!mejor) return null; const j = (mejor.i + 1) % P.length; P[mejor.i] = mejor.x; P.splice(j, 1); } return P.length === 4 ? P : null; }
function ordena(q) { // sup-izq, sup-der, inf-der, inf-izq
  const cx = (q[0][0] + q[1][0] + q[2][0] + q[3][0]) / 4, cy = (q[0][1] + q[1][1] + q[2][1] + q[3][1]) / 4, s = q.slice().sort((a, b) => Math.atan2(a[1] - cy, a[0] - cx) - Math.atan2(b[1] - cy, b[0] - cx)); let m = 0, v = 1e9;
  for (let i = 0; i < 4; i++) { const a = s[i], b = s[(i + 1) % 4], e = Math.abs(Math.atan2(b[1] - a[1], b[0] - a[0])); if (e < v) { v = e; m = i; } } return [0, 1, 2, 3].map(i => s[(m + i) % 4]); }

function gradiente(C, w, h) { const g = new Float32Array(w * h); for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) { const i = y * w + x; let s = 0; for (const c of C) { const a = c[i + 1] - c[i - 1], b = c[i + w] - c[i - w]; s += a * a + b * b; } g[i] = Math.sqrt(s); } return g; }

function afina(q, C, w, h, r) { // cada lado se ajusta al borde más fuerte que tenga cerca
  const lados = [], apoyo = [], centro = [(q[0][0] + q[2][0]) / 2, (q[0][1] + q[2][1]) / 2]; const lee = (c, x, y) => { const X = x | 0, Y = y | 0; if (X < 0 || Y < 0 || X >= w - 1 || Y >= h - 1) return null; const f = x - X, e = y - Y, i = Y * w + X; return (c[i] * (1 - f) + c[i + 1] * f) * (1 - e) + (c[i + w] * (1 - f) + c[i + w + 1] * f) * e; };
  for (let k = 0; k < 4; k++) { const a = q[k], b = q[(k + 1) % 4], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; let nx = (b[1] - a[1]) / L, ny = -(b[0] - a[0]) / L; if ((a[0] - centro[0]) * nx + (a[1] - centro[1]) * ny < 0) { nx = -nx; ny = -ny; }
    const N = 44, P = []; let buenos = 0, fuera = 0; for (let i = 0; i < N; i++) { const t = .05 + .9 * i / (N - 1), x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t; if (x < 2 || y < 2 || x > w - 3 || y > h - 3) { fuera++; continue; } const S = []; for (let s = -r; s <= r; s += .5) { let v = 0, ok = true; for (const c of C) { const p = lee(c, x + nx * (s - 1), y + ny * (s - 1)), z = lee(c, x + nx * (s + 1), y + ny * (s + 1)); if (p === null || z === null) { ok = false; break; } v += Math.abs(p - z); } S.push(ok ? v : 0); }
      let m = 0; for (let j = 1; j < S.length; j++) if (S[j] * (1 - .04 * Math.abs(j * .5 - r)) > S[m] * (1 - .04 * Math.abs(m * .5 - r))) m = j; if (S[m] > 14) { buenos++; let f = 0; if (m > 0 && m < S.length - 1) { const d = S[m - 1] - 2 * S[m] + S[m + 1]; if (d < 0) f = .5 * (S[m - 1] - S[m + 1]) / d; } P.push([t * L, -r + (m + f) * .5, S[m]]); } }
    let A = 0, B = 0; if (P.length > 8) { let W = P.map(() => 1); for (let it = 0; it < 6; it++) { let s = 0, sx = 0, sy = 0, sxx = 0, sxy = 0; P.forEach(([x, y], i) => { const v = W[i]; s += v; sx += v * x; sy += v * y; sxx += v * x * x; sxy += v * x * y; }); const D = s * sxx - sx * sx || 1; B = (s * sxy - sx * sy) / D; A = (sy - B * sx) / s; W = P.map(([x, y]) => { const e = (y - A - B * x) / .8; return 1 / (1 + e * e); }); } }
    lados.push([[a[0] + nx * A, a[1] + ny * A], [b[0] + nx * (A + B * L), b[1] + ny * (A + B * L)]]); apoyo.push(fuera > N * .5 ? -1 : buenos / (N - fuera)); }
  const o = []; for (let k = 0; k < 4; k++) { const x = corte(...lados[(k + 3) % 4], ...lados[k]); o.push(x && Math.hypot(x[0] - q[k][0], x[1] - q[k][1]) < r * 4 + 4 ? x : q[k]); } return { q: o, apoyo };
}

// im: imagen reducida (≈240 px de ancho). previa: cuadrilátero anterior, para seguirlo sin buscar de cero.
export function buscaHoja(im, previa) {
  const { d, w, h } = im, N = w * h, C = [0, 1, 2].map(k => { const a = new Float32Array(N); for (let i = 0; i < N; i++) a[i] = d[i * 4 + k]; return a; }), min = new Float32Array(N), lum = new Float32Array(N); for (let i = 0; i < N; i++) { min[i] = Math.min(C[0][i], C[1][i], C[2][i]); lum[i] = .3 * C[0][i] + .59 * C[1][i] + .11 * C[2][i]; }
  const Cs = C.map(c => difumina(c, w, h, 1)); const escala = 90 / Math.max(40, media(lum));
  const puntua = (q, sol) => { if (!q) return null; const A = area(q) / N; if (A < .08 || A > 1.6) return null; for (let k = 0; k < 4; k++) { const a = q[(k + 3) % 4], b = q[k], c = q[(k + 1) % 4], u = [a[0] - b[0], a[1] - b[1]], v = [c[0] - b[0], c[1] - b[1]], co = (u[0] * v[0] + u[1] * v[1]) / (Math.hypot(...u) * Math.hypot(...v) || 1); if (Math.abs(co) > .62) return null; }
    const f = afina(q, Cs, w, h, 5), ap = f.apoyo.map(x => x < 0 ? .45 : x), b = f.apoyo.filter(x => x < 0).length; return { q: ordena(f.q), apoyo: f.apoyo, borde: b, nota: (ap[0] + ap[1] + ap[2] + ap[3]) / 4 * .6 + sol * .4 + Math.min(.12, A * .15) - b * .03, area: A }; };
  if (previa) { const r = puntua(previa, .95); if (r && r.nota > .8 && !r.borde) return r; }
  const cierre = Cs.map(c => minmax(minmax(c, w, h, 4, true), w, h, 4, false)), g = gradiente(cierre, w, h); let mejor = null; const prueba = m => { const r = deMascara(m, w, h), c = r && puntua(r.q, r.sol); if (c && (!mejor || c.nota > mejor.nota)) mejor = c; };
  for (const u of [5, 9, 15, 26]) { const m = new Uint8Array(N); for (let i = 0; i < N; i++) m[i] = g[i] * escala < u ? 1 : 0; for (let x = 0; x < w; x++) m[x] = m[(h - 1) * w + x] = 1; for (let y = 0; y < h; y++) m[y * w] = m[y * w + w - 1] = 1; prueba(m); if (mejor?.nota > .97) break; }
  if (!mejor || mejor.nota < .93) for (const a of [min, lum]) { const c = minmax(minmax(a, w, h, 3, true), w, h, 3, false), t = otsu(c), m = new Uint8Array(N); for (let i = 0; i < N; i++) m[i] = c[i] > t ? 1 : 0; prueba(m); }
  // Papel de color: distancia al color del centro
  if (!mejor || mejor.nota < .93) { const c0 = cierre.map(c => mediana(ventana(c, w, h, .3))), D = new Float32Array(N); for (let i = 0; i < N; i++) { const s = (cierre[0][i] + cierre[1][i] + cierre[2][i]) / (c0[0] + c0[1] + c0[2]); let e = 0; for (let k = 0; k < 3; k++) e += Math.abs(cierre[k][i] - c0[k] * s); D[i] = Math.min(255, e * escala + 40 * Math.abs(Math.log(s + .01))); } const t = otsu(D), m = new Uint8Array(N); for (let i = 0; i < N; i++) m[i] = D[i] < t ? 1 : 0; prueba(m); }
  // La hoja llena la foto entera
  const B = []; for (let i = 0; i < N; i++) { const x = i % w, y = i / w | 0; if (x <= 3 || y <= 3 || x >= w - 4 || y >= h - 4) B.push(i); }
  const c0 = cierre.map(c => mediana(B.map(i => c[i]))); let n = 0; for (const i of B) { const s = (cierre[0][i] + cierre[1][i] + cierre[2][i]) / (c0[0] + c0[1] + c0[2]); let e = 0; for (let k = 0; k < 3; k++) e += Math.abs(cierre[k][i] - c0[k] * s); if (e * escala < 26 && s > .5 && s < 1.7) n++; }
  if (n / B.length > .93 && (!mejor || mejor.nota < .85 || mejor.area > .95)) return { q: [[-.5, -.5], [w - .5, -.5], [w - .5, h - .5], [-.5, h - .5]], llena: true, nota: .85, apoyo: [-1, -1, -1, -1], borde: 4, area: 1 };
  return mejor;
}
const media = a => { let s = 0; for (let i = 0; i < a.length; i++) s += a[i]; return s / a.length; };
export const mediana = a => { const b = Float32Array.from(a).sort(); return b[b.length >> 1] || 0; };
const ventana = (c, w, h, f) => { const o = []; for (let y = h * (1 - f) / 2 | 0; y < h * (1 + f) / 2; y += 2) for (let x = w * (1 - f) / 2 | 0; x < w * (1 + f) / 2; x += 2) o.push(c[y * w + x]); return o; };
function otsu(a) { const H = new Float64Array(256); for (let i = 0; i < a.length; i++) H[Math.max(0, Math.min(255, a[i] | 0))]++; let S = 0; for (let i = 0; i < 256; i++) S += i * H[i]; let wB = 0, sB = 0, m = 0, t = 0; for (let i = 0; i < 256; i++) { wB += H[i]; if (!wB || wB === a.length) continue; sB += i * H[i]; const v = wB * (a.length - wB) * (sB / wB - (S - sB) / (a.length - wB)) ** 2; if (v > m) { m = v; t = i; } } return t; }
function deMascara(m, w, h) { // mancha que ocupa el centro → cuadrilátero
  const { l, c } = etiquetas(m, w, h, false); if (!c.length) return null; const n = new Map(); for (let y = h * .28 | 0; y < h * .72; y += 2) for (let x = w * .28 | 0; x < w * .72; x += 2) { const k = l[y * w + x]; if (k) n.set(k, (n.get(k) || 0) + 1); } let id = 0, v = 0; for (const [k, q] of n) if (q > v) { v = q; id = k; } if (!id) return null;
  let s = new Uint8Array(w * h); for (let i = 0; i < s.length; i++) s[i] = l[i] === id ? 1 : 0; s = rellenaHuecos(s, w, h);
  let f = Float32Array.from(s); f = minmax(minmax(f, w, h, 4, false), w, h, 4, true); const e = etiquetas(f, w, h, false); if (!e.c.length) return null; const b = e.c.reduce((a, q) => q.a > a.a ? q : a), P = []; for (let y = b.y0; y <= b.y1; y++) { let x0 = -1, x1 = -1; for (let x = b.x0; x <= b.x1; x++) if (e.l[y * w + x] === b.id) { if (x0 < 0) x0 = x; x1 = x; } if (x0 >= 0) P.push([x0, y], [x1 + 1, y], [x0, y + 1], [x1 + 1, y + 1]); }
  const q = cuadrilatero(envolvente(P)); return q && { q, sol: Math.min(1, b.a / (area(q) || 1)) }; }

// Endereza la hoja. Devuelve la imagen recta y la homografía recta→foto.
export function endereza(img, q, lado = 1100) {
  const D = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]); let W = (D(q[0], q[1]) + D(q[3], q[2])) / 2, H = (D(q[0], q[3]) + D(q[1], q[2])) / 2, r = W / H; // proporción de la hoja: si se parece a un A4, es un A4
  const f = proporcion(q, img.w, img.h); if (f && Math.abs(Math.log(f / r)) < .3) r = f; for (const c of [Math.SQRT2, Math.SQRT1_2]) if (Math.abs(Math.log(r / c)) < .1) r = c;
  const e = Math.min(1, lado / Math.max(W, H)); if (r > 1) { W = Math.round(Math.max(W, H) * e); H = Math.round(W / r); } else { H = Math.round(Math.max(W, H) * e); W = Math.round(H * r); }
  const M = homografia([[0, 0], [W, 0], [W, H], [0, H]], q), o = new Uint8ClampedArray(W * H * 4), { d, w, h } = img;
  for (let y = 0, k = 0; y < H; y++) for (let x = 0; x < W; x++, k += 4) { const X = x + .5, Y = y + .5, z = M[6] * X + M[7] * Y + 1; let a = (M[0] * X + M[1] * Y + M[2]) / z - .5, b = (M[3] * X + M[4] * Y + M[5]) / z - .5; a = a < 0 ? 0 : a > w - 1.001 ? w - 1.001 : a; b = b < 0 ? 0 : b > h - 1.001 ? h - 1.001 : b; const i = a | 0, j = b | 0, u = a - i, v = b - j, p = (j * w + i) * 4, s = p + w * 4; for (let c = 0; c < 3; c++) o[k + c] = (d[p + c] * (1 - u) + d[p + 4 + c] * u) * (1 - v) + (d[s + c] * (1 - u) + d[s + 4 + c] * u) * v; o[k + 3] = 255; }
  return { d: o, w: W, h: H, M };
}
function proporcion(q, w, h) { // proporción real de un rectángulo visto en perspectiva (Zhang), con el centro óptico en el centro de la foto
  const p = q.map(([x, y]) => [x - w / 2, y - h / 2, 1]), X = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], O = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], [m1, m2, m4, m3] = p, k2 = O(X(m1, m4), m3) / O(X(m2, m4), m3), k3 = O(X(m1, m4), m2) / O(X(m3, m4), m2), n2 = [k2 * m2[0] - m1[0], k2 * m2[1] - m1[1], k2 - 1], n3 = [k3 * m3[0] - m1[0], k3 * m3[1] - m1[1], k3 - 1];
  if (Math.abs(n2[2] * n3[2]) < 4e-3) return 0; const f2 = -(n2[0] * n3[0] + n2[1] * n3[1]) / (n2[2] * n3[2]); if (!(f2 > (w * .4) ** 2 && f2 < (w * 4) ** 2)) return 0; return Math.sqrt((n2[0] ** 2 + n2[1] ** 2 + n2[2] ** 2 * f2) / (n3[0] ** 2 + n3[1] ** 2 + n3[2] ** 2 * f2)); }

// Luz del papel: por bloques, el tono claro dominante; los bloques llenos de tinta se rellenan desde los vecinos.
export function luzDelPapel(im) {
  const { d, w, h } = im, B = Math.max(8, Math.round(Math.max(w, h) / 56)), bw = Math.ceil(w / B), bh = Math.ceil(h / B), n = bw * bh, c = [0, 1, 2].map(() => new Float32Array(n)), L = new Float32Array(n), S = new Float32Array(n), v = [];
  for (let j = 0; j < bh; j++) for (let i = 0; i < bw; i++) { v.length = 0; for (let y = j * B; y < Math.min(h, j * B + B); y += 2) for (let x = i * B; x < Math.min(w, i * B + B); x += 2) { const p = (y * w + x) * 4; v.push([d[p] + d[p + 1] * 2 + d[p + 2], p]); } v.sort((a, b) => b[0] - a[0]); const a = v.length * .12 | 0, e = Math.max(a + 1, v.length * .5 | 0), k = j * bw + i; let r = 0, g = 0, b = 0; for (let q = a; q < e; q++) { const p = v[q][1]; r += d[p]; g += d[p + 1]; b += d[p + 2]; } const m = e - a; c[0][k] = r / m; c[1][k] = g / m; c[2][k] = b / m; L[k] = (r + 2 * g + b) / m / 4; S[k] = (v[a][0] - v[Math.min(v.length - 1, e)][0]) / 4 / (L[k] + 1); }
  // Superficie suave ajustada solo a lo que parece papel
  const T = i => { const x = (i % bw) / bw - .5, y = (i / bw | 0) / bh - .5; return [1, x, y, x * x, x * y, y * y]; }, lg = c.map(a => a.map(x => Math.log(x + 3))), W = new Float32Array(n).fill(1); let co; const ref = mediana(L); // arranque: lo claro
  for (let i = 0; i < n; i++) W[i] = L[i] < ref * .55 ? .05 : 1;
  for (let it = 0; it < 9; it++) { co = lg.map(a => ajuste(a, T, W, n)); for (let i = 0; i < n; i++) { const t = T(i), e = lg.map((a, k) => a[i] - t.reduce((s, x, q) => s + x * co[k][q], 0)), m = (e[0] + e[1] + e[2]) / 3, cr = Math.max(Math.abs(e[0] - m), Math.abs(e[1] - m), Math.abs(e[2] - m)), z = m < 0 ? -m / .16 : m / .22; W[i] = 1 / (1 + z * z + (cr / .06) ** 2) / (1 + (S[i] / .12) ** 2); } }
  const ok = new Uint8Array(n), osc = new Uint8Array(n); for (let i = 0; i < n; i++) { const t = T(i), e = lg.map((a, k) => a[i] - t.reduce((s, x, q) => s + x * co[k][q], 0)), m = (e[0] + e[1] + e[2]) / 3, cr = Math.max(Math.abs(e[0] - m), Math.abs(e[1] - m), Math.abs(e[2] - m)); if (cr < .13 && Math.abs(m) < .2 && S[i] < .2) ok[i] = 1; else if (cr < .15 && m <= -.2 && m > -1.1 && S[i] < .16) osc[i] = 1; }
  // Una sombra proyectada también es gris y lisa, pero llega al borde de la hoja
  const e = etiquetas(osc, bw, bh); for (const q of e.c) if (q.a > 5 && (q.x0 === 0 || q.y0 === 0 || q.x1 === bw - 1 || q.y1 === bh - 1)) for (let i = 0; i < n; i++) if (e.l[i] === q.id) ok[i] = 2;
  const o = c.map((a, k) => { const v = new Float32Array(n); for (let i = 0; i < n; i++) v[i] = ok[i] ? a[i] : Math.exp(T(i).reduce((s, x, q) => s + x * co[k][q], 0)) - 3; for (let it = 0; it < 60; it++) for (let i = 0; i < n; i++) if (!ok[i]) { const x = i % bw; let s = 0, m = 0; if (x) { s += v[i - 1]; m++; } if (x < bw - 1) { s += v[i + 1]; m++; } if (i >= bw) { s += v[i - bw]; m++; } if (i < n - bw) { s += v[i + bw]; m++; } v[i] = s / m; } return v; });
  const sombra = ok.some(x => x === 2); return { B, bw, bh, c: sombra ? o : o.map(a => difumina(a, bw, bh, 1)), sombra };
}
function ajuste(a, T, W, n) { const M = Array.from({ length: 6 }, () => new Float64Array(7)); for (let i = 0; i < n; i++) { const t = T(i), w = W[i]; for (let r = 0; r < 6; r++) { for (let c = 0; c < 6; c++) M[r][c] += w * t[r] * t[c]; M[r][6] += w * t[r] * a[i]; } } for (let i = 0; i < 6; i++) M[i][i] += 1e-3; for (let i = 0; i < 6; i++) { const v = M[i][i]; for (let k = 0; k < 6; k++) if (k !== i) { const f = M[k][i] / v; for (let j = i; j < 7; j++) M[k][j] -= f * M[i][j]; } } return M.map((r, i) => r[6] / r[i]); }
export const luzEn = (L, k, x, y) => { let a = (x + .5) / L.B - .5, b = (y + .5) / L.B - .5; a = a < 0 ? 0 : a > L.bw - 1.001 ? L.bw - 1.001 : a; b = b < 0 ? 0 : b > L.bh - 1.001 ? L.bh - 1.001 : b; const i = a | 0, j = b | 0, u = a - i, v = b - j, c = L.c[k], p = j * L.bw + i; return (c[p] * (1 - u) + c[p + 1] * u) * (1 - v) + (c[p + L.bw] * (1 - u) + c[p + L.bw + 1] * u) * v; };

// Quita la sombra y mide la tinta. Devuelve el color limpio, la fuerza del trazo (0…) y si la hoja lleva cuadrícula o rayas.
export function limpia(im) {
  const L = luzDelPapel(im), { d, w, h } = im, N = w * h, e = new Float32Array(N), limpio = new Uint8ClampedArray(N * 4); const p = [0, 1, 2].map(k => mediana(L.c[k])), m = Math.max(...p);
  // La luz cálida o fría mueve el blanco por una curva conocida; lo que se sale de ella es papel de color.
  const lr = Math.log(p[0] / p[1]), lb = Math.log(p[2] / p[1]), des = Math.max(Math.abs(lb + 2.2 * lr), lb > 0 ? lb * 1.6 : 0, (-lb - .3) * .8), q = Math.min(1, Math.max(0, (des - .1) / .12)), papel = p.map(x => 249 * (1 - q) + q * 250 * x / m), k3 = [0, 1, 2], osc = Math.min(1, m / 110);
  const fx = new Float32Array(3 * w); for (let y = 0; y < h; y++) { for (const k of k3) for (let x = 0; x < w; x++) fx[k * w + x] = luzEn(L, k, x, y); for (let x = 0; x < w; x++) { const i = y * w + x, o = i * 4; let a = 0, b = 0, c = 0; const r0 = (d[o] + 3) / (fx[x] + 3), r1 = (d[o + 1] + 3) / (fx[w + x] + 3), r2 = (d[o + 2] + 3) / (fx[2 * w + x] + 3); a = Math.log(r0); b = Math.log(r1); c = Math.log(r2); const me = (a + b + c) / 3; e[i] = Math.sqrt(me * me + 1.6 * ((a - me) ** 2 + (b - me) ** 2 + (c - me) ** 2)); limpio[o] = papel[0] * r0; limpio[o + 1] = papel[1] * r1; limpio[o + 2] = papel[2] * r2; limpio[o + 3] = 255; } }
  let es = difumina(e, w, h, 1); if (L.sombra) { // el borde de una sombra no es tinta: solo cuenta lo que destaca de su entorno
    const base = minmax(minmax(es, w, h, 9, false), w, h, 9, true), suelo = difumina(base, w, h, 6), B = L.B; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const a = luzEn(L, 1, Math.max(0, x - B), y), b = luzEn(L, 1, Math.min(w - 1, x + B), y), c = luzEn(L, 1, x, Math.max(0, y - B)), f = luzEn(L, 1, x, Math.min(h - 1, y + B)); if (Math.max(a, b, c, f) / Math.min(a, b, c, f) > 1.16) { const i = y * w + x; es[i] = Math.max(0, es[i] - suelo[i] * 1.05); } } }
  const mues = []; for (let i = 0; i < N; i += 17) mues.push(es[i]); mues.sort((a, b) => a - b); const base = mues[mues.length * .4 | 0]; let umbral = Math.max(.11, base * 3.2), trama = 0;
  // Cuadrícula o rayas: líneas rectas, finas y repetidas de lado a lado
  const R = Math.round(w / 34), linea = (paso, otro, n1, n2) => { const s = new Float32Array(N), z = 2 * R + 1; for (let j = 0; j < n2; j++) { let a = 0; for (let i = 0; i < z && i < n1; i++) a += e[j * otro + i * paso]; for (let i = R; i < n1 - R - 1; i++) { s[j * otro + i * paso] = a / z; a += e[j * otro + (i + R + 1) * paso] - e[j * otro + (i - R) * paso]; } } return s; };
  const lh = linea(1, w, w, h), lv = linea(w, 1, h, w), marca = new Uint8Array(N), fuerza = []; let filas = 0, cols = 0; const G = 4; const salto = (a, i, o) => a[i] - Math.max(a[i - o * G], a[i + o * G]);
  for (let y = G + 1; y < h - G - 1; y++) { let n = 0; for (let x = R; x < w - R; x++) { const i = y * w + x; if (salto(lh, i, w) > .028 && lh[i] < .6) { marca[i] = 1; n++; } } if (n > w * .3) filas++; } for (let x = G + 1; x < w - G - 1; x++) { let n = 0; for (let y = R; y < h - R; y++) { const i = y * w + x; if (salto(lv, i, 1) > .028 && lv[i] < .6) { marca[i] |= 2; n++; } } if (n > h * .3) cols++; }
  if (filas > h * .035 || cols > w * .035) { trama = filas > h * .035 && cols > w * .035 ? 2 : 1; for (let i = 0; i < N; i += 3) if (marca[i]) fuerza.push(es[i]); const g = mediana(fuerza), alto = Math.min(.6, Math.max(umbral, g * 2.1)); for (let y = 2; y < h - 2; y++) for (let x = 2; x < w - 2; x++) { const i = y * w + x; if (es[i] < alto && (marca[i] || marca[i - 1] || marca[i + 1] || marca[i - w] || marca[i + w] || marca[i - 2] || marca[i + 2] || marca[i - 2 * w] || marca[i + 2 * w])) es[i] = 0; } umbral = Math.max(umbral, Math.min(.3, g * 1.15)); }
  // Margen: una sola línea que cruza casi toda la hoja
  for (const [s, paso, otro, n1, n2] of [[lv, w, 1, h, w], [lh, 1, w, w, h]]) for (let j = G + 1; j < n2 - G - 1; j++) { let n = 0; for (let i = R; i < n1 - R; i += 2) if (salto(s, j * otro + i * paso, otro) > .05) n++; if (n * 2 < n1 * .6) continue; const f = []; for (let i = R; i < n1 - R; i += 5) f.push(es[j * otro + i * paso]); const m = mediana(f); if (m < umbral) continue; for (let i = 0; i < n1; i++) for (let k = -3; k <= 3; k++) { const o = (j + k) * otro + i * paso; if (es[o] < m * 1.7) es[o] = 0; } }
  return { limpio, e: es, umbral, trama, papel, L, w, h, oscuro: 1 - osc, ruido: base };
}
