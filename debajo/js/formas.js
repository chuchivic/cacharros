// Cada cosa se describe una sola vez, con piezas. De cada pieza salen dos cosas: la distancia de un punto a ella
// (con lo que choca la tela) y su malla (lo que se ve al destapar). Por eso las dos formas son la misma.
// Medidas en metros; y hacia arriba; el suelo de cada cosa está en y = 0.

const R = Math.PI / 180, { min, max, abs, sqrt, hypot, floor, ceil, sin, cos } = Math;
const giro = ([a, b, c] = [0, 0, 0]) => { // Z·Y·X, en grados, por filas
  const [A, B, C] = [a * R, b * R, c * R], ca = cos(A), sa = sin(A), cb = cos(B), sb = sin(B), cc = cos(C), sc = sin(C);
  return [cc * cb, cc * sb * sa - sc * ca, cc * sb * ca + sc * sa, sc * cb, sc * sb * sa + cc * ca, sc * sb * ca - cc * sa, -sb, cb * sa, cb * ca];
};
export const LISO = { color: [.7, .7, .7], metal: 0, rugoso: .5 };

// ---------- curvas ----------
// une los puntos con una curva suave; un punto con un 1 al final es una esquina viva
function suave(P, dim, n) {
  const tramos = []; let t = [P[0]];
  for (let i = 1; i < P.length; i++) { t.push(P[i]); if (P[i][dim] && i < P.length - 1) { tramos.push(t); t = [P[i]]; } }
  tramos.push(t);
  return tramos.map(q => {
    const s = []; if (q.length == 2 || !n) return q.map(p => p.slice(0, dim));
    for (let i = 0; i < q.length - 1; i++) {
      const a = q[i - 1] || q[i].map((v, d) => 2 * v - q[i + 1][d]), b = q[i], c = q[i + 1], d = q[i + 2] || q[i + 1].map((v, k) => 2 * v - q[i][k]);
      for (let k = 0; k < n; k++) { const u = k / n, r = []; for (let e = 0; e < dim; e++) r.push(.5 * (2 * b[e] + (c[e] - a[e]) * u + (2 * a[e] - 5 * b[e] + 4 * c[e] - d[e]) * u * u + (3 * b[e] - a[e] - 3 * c[e] + d[e]) * u * u * u)); s.push(r); }
    }
    s.push(q[q.length - 1].slice(0, dim)); return s;
  });
}
// distancia con signo a un polígono. eje: los lados pegados a r = 0 cierran la figura, pero no son superficie
function poligono(P, eje) {
  const n = P.length, A = new Float64Array(n * 6);
  for (let i = 0; i < n; i++) { const a = P[i], b = P[(i + 1) % n], ex = b[0] - a[0], ey = b[1] - a[1]; A.set([a[0], a[1], ex, ey, 1 / (ex * ex + ey * ey + 1e-14), eje && a[0] < 1e-5 && b[0] < 1e-5 ? 1 : 0], i * 6); }
  return (x, y) => {
    let d = 1e9, s = 1;
    for (let i = 0; i < n * 6; i += 6) {
      const wx = x - A[i], wy = y - A[i + 1], ex = A[i + 2], ey = A[i + 3];
      if (!A[i + 5]) { const t = max(0, min(1, (wx * ex + wy * ey) * A[i + 4])), bx = wx - ex * t, by = wy - ey * t, q = bx * bx + by * by; if (q < d) d = q; }
      const c1 = wy >= 0, c2 = wy < ey, c3 = ex * wy > ey * wx; if (c1 && c2 && c3 || !c1 && !c2 && !c3) s = -s;
    }
    return s * sqrt(d);
  };
}

// ---------- piezas ----------
const pieza = (o, sd, caja, malla) => ({ sd, caja, malla, M: giro(o.gira), en: o.en || [0, 0, 0], mat: { ...LISO, ...o.mat }, pinta: o.pinta || null, calco: o.calco || null });

// Torneado: el perfil [radio, altura] recorre la figura por fuera, de abajo arriba (y vuelve por dentro si es hueca)
export function torno(perfil, o = {}) {
  const T = suave(perfil, 2, o.n ?? 7), P = T.flatMap((t, i) => i ? t.slice(1) : t), f = poligono(P, true);
  let rm = 0, y0 = 9, y1 = -9; for (const [r, y] of P) { rm = max(rm, r); y0 = min(y0, y); y1 = max(y1, y); }
  const lados = o.lados || (o.pinta && rm > .06 ? 120 : max(20, min(72, ceil(rm * 420))));
  let area = 0; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length]; area += a[0] * b[1] - b[0] * a[1]; } const g = area > 0 ? 1 : -1;
  return pieza(o, (x, y, z) => f(sqrt(x * x + z * z), y), [-rm, y0, -rm, rm, y1, rm], () => {
    const v = [], nn = [], ix = [], fino = o.trozo || .006; // con dibujo encima, más puntos: el color va en los vértices
    for (const T0 of T) {
      const t = !o.pinta ? T0 : T0.flatMap((a, i) => { if (!i) return [a]; const b = T0[i - 1], n = ceil(hypot(a[0] - b[0], a[1] - b[1]) / fino); return Array.from({ length: n }, (_, k) => b.map((v, d) => v + (a[d] - v) * (k + 1) / n)); });
      const base = v.length / 3, m = t.length;
      for (let i = 0; i < m; i++) {
        const a = t[max(0, i - 1)], b = t[min(m - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = hypot(dx, dy) || 1, nr = dy / l * g, ny = -dx / l * g;
        for (let k = 0; k <= lados; k++) { const w = k / lados * 2 * Math.PI, c = cos(w), s = sin(w); v.push(t[i][0] * c, t[i][1], t[i][0] * s); nn.push(nr * c, ny, nr * s); }
      }
      for (let i = 0; i < m - 1; i++) for (let k = 0; k < lados; k++) { const a = base + i * (lados + 1) + k, b = a + lados + 1; g > 0 ? ix.push(a, b, a + 1, a + 1, b, b + 1) : ix.push(a, a + 1, b, a + 1, b + 1, b); }
    }
    return { v, n: nn, ix };
  });
}

// Tubo que sigue unos puntos [x, y, z, radio], con las puntas redondas
export function tubo(puntos, o = {}) {
  const P = suave(puntos.map(p => [p[0], p[1], p[2], p[3] ?? o.r ?? .01]), 4, puntos.length > 2 ? o.n ?? 8 : 0).flatMap((t, i) => i ? t.slice(1) : t); if (o.cerrado) P.push(P[0]);
  const n = P.length - 1, A = new Float64Array(n * 9), c = [9, 9, 9, -9, -9, -9];
  for (let i = 0; i <= n; i++) for (let d = 0; d < 3; d++) { c[d] = min(c[d], P[i][d] - P[i][3]); c[d + 3] = max(c[d + 3], P[i][d] + P[i][3]); }
  for (let i = 0; i < n; i++) { const a = P[i], b = P[i + 1], e = [b[0] - a[0], b[1] - a[1], b[2] - a[2]]; A.set([a[0], a[1], a[2], ...e, 1 / (e[0] ** 2 + e[1] ** 2 + e[2] ** 2 + 1e-14), a[3], b[3] - a[3]], i * 9); }
  const sd = (x, y, z) => { let d = 1e9; for (let i = 0; i < n * 9; i += 9) { const wx = x - A[i], wy = y - A[i + 1], wz = z - A[i + 2], t = max(0, min(1, (wx * A[i + 3] + wy * A[i + 4] + wz * A[i + 5]) * A[i + 6])), a = wx - A[i + 3] * t, b = wy - A[i + 4] * t, e = wz - A[i + 5] * t, q = sqrt(a * a + b * b + e * e) - A[i + 7] - A[i + 8] * t; if (q < d) d = q; } return d; };
  return pieza(o, sd, c, () => {
    const L = o.lados || 18, v = [], nn = [], ix = [], uni = a => { const l = hypot(...a) || 1; return a.map(q => q / l); }, cruz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
    let T0 = uni([0, 1, 2].map(d => P[1][d] - P[0][d])), U = uni(cruz(T0, abs(T0[1]) > .8 ? [1, 0, 0] : [0, 1, 0]));
    const aro = (p, T, W, r, k, h) => { for (let i = 0; i <= L; i++) { const w = i / L * 2 * Math.PI, a = cos(w), b = sin(w); for (let d = 0; d < 3; d++) { const e = U[d] * a + W[d] * b; v.push(p[d] + e * r * k + T[d] * r * h); nn.push(e * k + T[d] * h); } } };
    for (let i = 0; i <= n; i++) {
      const a = P[max(0, i - 1)], b = P[min(n, i + 1)], T = uni([0, 1, 2].map(d => b[d] - a[d])), q = U[0] * T[0] + U[1] * T[1] + U[2] * T[2]; U = uni(U.map((u, d) => u - q * T[d])); const W = cruz(T, U);
      if (i == 0 && !o.cerrado) for (let k = 0; k < 5; k++) aro(P[0], T, W, P[0][3], sin(k * 18 * R), -cos(k * 18 * R));
      aro(P[i], T, W, P[i][3], 1, 0);
      if (i == n && !o.cerrado) for (let k = 4; k >= 0; k--) aro(P[n], T, W, P[n][3], sin(k * 18 * R), cos(k * 18 * R));
    }
    const f = v.length / 3 / (L + 1); for (let i = 0; i < f - 1; i++) for (let k = 0; k < L; k++) { const a = i * (L + 1) + k, b = a + L + 1; ix.push(a, a + 1, b, a + 1, b + 1, b); }
    return { v, n: nn, ix };
  });
}

// Masa: elipsoides ['e', x,y,z, rx,ry,rz, giroZ, giroY], cápsulas ['c', x,y,z, x,y,z, r1, r2] y cajas ['b', x,y,z, hx,hy,hz, r] fundidas entre sí (k: cuánto).
// Con un «-» delante del nombre, quita en vez de poner.
export function masa(partes, k = .02, o = {}) {
  const c = [9, 9, 9, -9, -9, -9], une = (a, b) => { for (let d = 0; d < 3; d++) { c[d] = min(c[d], a[d]); c[d + 3] = max(c[d + 3], b[d]); } };
  const L = partes.map(p => {
    const menos = p[0][0] == '-', t = p[0].slice(-1), q = p.slice(1), C = q.slice(0, 3); let f;
    if (t == 'e') {
      const [, , , a, b, e, gz = 0, gy = 0] = q, M = giro([0, gy, gz]), m = max(a, b, e); if (!menos) une(C.map(v => v - m), C.map(v => v + m));
      f = (x, y, z) => { x -= C[0]; y -= C[1]; z -= C[2]; const X = M[0] * x + M[3] * y + M[6] * z, Y = M[1] * x + M[4] * y + M[7] * z, Z = M[2] * x + M[5] * y + M[8] * z, k0 = sqrt(X * X / (a * a) + Y * Y / (b * b) + Z * Z / (e * e)), k1 = sqrt(X * X / a ** 4 + Y * Y / b ** 4 + Z * Z / e ** 4); return k1 < 1e-6 ? -min(a, b, e) : k0 * (k0 - 1) / k1; };
    } else if (t == 'c') {
      const D = q.slice(3, 6), r = q[6], r2 = q[7] ?? r, e = D.map((v, d) => v - C[d]), i = 1 / (e[0] ** 2 + e[1] ** 2 + e[2] ** 2 + 1e-14); if (!menos) { une(C.map(v => v - r), C.map(v => v + r)); une(D.map(v => v - r2), D.map(v => v + r2)); }
      f = (x, y, z) => { x -= C[0]; y -= C[1]; z -= C[2]; const h = max(0, min(1, (x * e[0] + y * e[1] + z * e[2]) * i)); return hypot(x - e[0] * h, y - e[1] * h, z - e[2] * h) - r - (r2 - r) * h; };
    } else {
      const [, , , a, b, e, r = .005] = q; if (!menos) une([C[0] - a, C[1] - b, C[2] - e], [C[0] + a, C[1] + b, C[2] + e]);
      f = (x, y, z) => { const X = abs(x - C[0]) - a + r, Y = abs(y - C[1]) - b + r, Z = abs(z - C[2]) - e + r; return hypot(max(X, 0), max(Y, 0), max(Z, 0)) + min(max(X, Y, Z), 0) - r; };
    }
    return { f, menos };
  });
  const sd = (x, y, z) => { let d = 1e3; for (const { f, menos } of L) { let q = f(x, y, z); if (menos) { q = -q; const h = max(k * .5 - abs(d - q), 0) / (k * .5); d = max(d, q) + h * h * k * .125; } else { const h = max(k - abs(d - q), 0) / k; d = min(d, q) - h * h * k * .25; } } return d; };
  for (let d = 0; d < 3; d++) { c[d] -= k * .25; c[d + 3] += k * .25; }
  return pieza(o, sd, c, () => red(sd, c, o.fino || 56));
}
export const caja = (h, o = {}) => masa([['b', 0, 0, 0, ...h, o.r ?? .006]], .001, { fino: 40, ...o });
// Placa: un contorno [x, y] recortado en una tabla
export function placa(contorno, grueso, o = {}) {
  const r = o.r ?? .003, P = suave([...contorno, contorno[0]], 2, o.n ?? 5).flatMap((t, i) => i ? t.slice(1) : t).slice(0, -1), f = poligono(P), h = grueso / 2, c = [9, 9, -h, -9, -9, h];
  for (const [x, y] of P) { c[0] = min(c[0], x); c[1] = min(c[1], y); c[3] = max(c[3], x); c[4] = max(c[4], y); }
  const sd = (x, y, z) => { const a = f(x, y) + r, b = abs(z) - h + r; return min(max(a, b), 0) + hypot(max(a, 0), max(b, 0)) - r; };
  return pieza(o, sd, c, () => red(sd, c, o.fino || 72));
}

// Malla de un campo: un vértice por cubo que cruza la superficie, llevado luego hasta ella
function red(sd, c, fino) {
  const h = max(c[3] - c[0], c[4] - c[1], c[5] - c[2]) / fino, o = [c[0] - h * 1.5, c[1] - h * 1.5, c[2] - h * 1.5], N = [0, 1, 2].map(d => ceil((c[d + 3] - c[d]) / h) + 4), [nx, ny, nz] = N, D = new Float32Array(nx * ny * nz), I = new Int32Array(D.length).fill(-1), v = [], nn = [], ix = [];
  for (let k = 0, q = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++, q++) D[q] = sd(o[0] + i * h, o[1] + j * h, o[2] + k * h);
  const sy = nx, sz = nx * ny, e = h * .08;
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const q = i + j * sy + k * sz; let s = 0, X = 0, Y = 0, Z = 0, m = 0; for (let t = 0; t < 8; t++) if (D[q + (t & 1) + (t >> 1 & 1) * sy + (t >> 2) * sz] < 0) s |= 1 << t; if (s == 0 || s == 255) continue;
    for (let a = 0; a < 8; a++) for (let d = 1; d < 8; d <<= 1) { if (a & d) continue; const b = a | d; if ((s >> a & 1) == (s >> b & 1)) continue; const A = D[q + (a & 1) + (a >> 1 & 1) * sy + (a >> 2) * sz], B = D[q + (b & 1) + (b >> 1 & 1) * sy + (b >> 2) * sz], t = A / (A - B); X += (a & 1) + (d == 1 ? t : 0); Y += (a >> 1 & 1) + (d == 2 ? t : 0); Z += (a >> 2) + (d == 4 ? t : 0); m++; }
    let x = o[0] + (i + X / m) * h, y = o[1] + (j + Y / m) * h, z = o[2] + (k + Z / m) * h, gx, gy, gz;
    for (let r = 0; r < 3; r++) { gx = sd(x + e, y, z) - sd(x - e, y, z); gy = sd(x, y + e, z) - sd(x, y - e, z); gz = sd(x, y, z + e) - sd(x, y, z - e); const l = hypot(gx, gy, gz) || 1; gx /= l; gy /= l; gz /= l; if (r == 2) break; const p = max(-h, min(h, sd(x, y, z) / max(.3, l / (2 * e)))); x -= gx * p; y -= gy * p; z -= gz * p; }
    I[q] = v.length / 3; v.push(x, y, z); nn.push(gx, gy, gz);
  }
  const cara = (a, b, c, d, s) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; s ? ix.push(a, b, c, a, c, d) : ix.push(a, c, b, a, d, c); };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const q = i + j * sy + k * sz, s = D[q] < 0;
    if (s != D[q + 1] < 0) cara(I[q - sy - sz], I[q - sz], I[q], I[q - sy], s);
    if (s != D[q + sy] < 0) cara(I[q - 1 - sz], I[q - 1], I[q], I[q - sz], s);
    if (s != D[q + sz] < 0) cara(I[q - 1 - sy], I[q - sy], I[q], I[q - 1], s);
  }
  return { v, n: nn, ix };
}

// ---------- un cuerpo: piezas que se mueven juntas ----------
export function cuerpo(piezas) {
  const L = piezas.map(p => { // caja de la pieza ya colocada
    const c = [9, 9, 9, -9, -9, -9], { M, en } = p; for (let k = 0; k < 8; k++) { const x = p.caja[k & 1 ? 3 : 0], y = p.caja[k & 2 ? 4 : 1], z = p.caja[k & 4 ? 5 : 2]; for (let d = 0; d < 3; d++) { const q = M[d * 3] * x + M[d * 3 + 1] * y + M[d * 3 + 2] * z + en[d]; c[d] = min(c[d], q); c[d + 3] = max(c[d + 3], q); } }
    return { p, c, sd: (x, y, z) => { x -= en[0]; y -= en[1]; z -= en[2]; return p.sd(M[0] * x + M[3] * y + M[6] * z, M[1] * x + M[4] * y + M[7] * z, M[2] * x + M[5] * y + M[8] * z); } };
  });
  const caja = [0, 1, 2, 3, 4, 5].map(d => (d < 3 ? min : max)(...L.map(l => l.c[d])));
  const lejos = (c, x, y, z) => { const a = max(c[0] - x, 0, x - c[3]), b = max(c[1] - y, 0, y - c[4]), e = max(c[2] - z, 0, z - c[5]); return a * a + b * b + e * e; };
  const sd = (x, y, z) => { let d = 1e3; for (const l of L) { if (d > 0 ? lejos(l.c, x, y, z) < d * d : lejos(l.c, x, y, z) == 0) d = min(d, l.sd(x, y, z)); } return d; };
  return { piezas, L, caja, sd };
}
// El campo de distancias, guardado en una rejilla: es lo que mira la tela 600 veces por segundo
export function campo(C, vox = .0065, borde = .035) {
  const o = [0, 1, 2].map(d => C.caja[d] - borde), n = [0, 1, 2].map(d => ceil((C.caja[d + 3] - C.caja[d] + 2 * borde) / vox) + 1), d = new Float32Array(n[0] * n[1] * n[2]).fill(1e3);
  for (const l of C.L) for (let k = 0, q = 0; k < n[2]; k++) { const z = o[2] + k * vox, ez = max(l.c[2] - z, 0, z - l.c[5]); for (let j = 0; j < n[1]; j++) { const y = o[1] + j * vox, ey = max(l.c[1] - y, 0, y - l.c[4]), e2 = ez * ez + ey * ey; for (let i = 0; i < n[0]; i++, q++) { const x = o[0] + i * vox, ex = max(l.c[0] - x, 0, x - l.c[3]), D = d[q]; if (D > 0 ? ex * ex + e2 >= D * D : ex * ex + e2 > 0) continue; const s = l.sd(x, y, z); if (s < D) d[q] = s; } } }
  return { o, n, vox, d };
}
// Las mallas de un cuerpo, juntas por material. Cada vértice lleva su color y la sombra que le hace el resto de la cosa
export function mallas(C) {
  const G = new Map();
  for (const p of C.piezas) {
    const { v, n, ix } = p.malla(), { M, en, mat } = p, clave = [mat.metal, mat.rugoso, mat.tipo || '', mat.pasa || 0, mat.brilla || 0].join(), g = G.get(clave) || { mat, v: [], n: [], c: [], ix: [] }; G.set(clave, g);
    const b = g.v.length / 3;
    for (let i = 0; i < v.length; i += 3) {
      const [x, y, z] = [v[i], v[i + 1], v[i + 2]], [a, e, f] = [n[i], n[i + 1], n[i + 2]], P = [0, 0, 0], N = [0, 0, 0];
      for (let d = 0; d < 3; d++) { P[d] = M[d * 3] * x + M[d * 3 + 1] * y + M[d * 3 + 2] * z + en[d]; N[d] = M[d * 3] * a + M[d * 3 + 1] * e + M[d * 3 + 2] * f; }
      let ao = 1; for (const h of [.012, .035]) ao -= .5 * max(0, 1 - C.sd(P[0] + N[0] * h, P[1] + N[1] * h, P[2] + N[2] * h) / h); ao = max(.12, ao);
      const c = p.pinta && p.pinta(x, y, z) || mat.color; g.v.push(...P); g.n.push(...N); g.c.push(c[0] * ao, c[1] * ao, c[2] * ao);
    }
    for (const i of ix) g.ix.push(b + i);
  }
  return [...G.values()].map(g => ({ mat: g.mat, v: new Float32Array(g.v), n: new Float32Array(g.n), c: new Float32Array(g.c), ix: new Uint32Array(g.ix) }));
}
