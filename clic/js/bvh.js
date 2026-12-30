// Un árbol de cajas para lanzar rayos contra los triángulos del cuarto. Lo usan el taller, el obrero de los rebotes y el dedo.
export function arbol(pos, tri) {
  const n = tri.length / 3, orden = new Uint32Array(n), cen = new Float32Array(n * 3), lo = new Float32Array(n * 3), hi = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { orden[i] = i;
    for (let k = 0; k < 3; k++) { const a = pos[tri[i * 3] * 3 + k], b = pos[tri[i * 3 + 1] * 3 + k], c = pos[tri[i * 3 + 2] * 3 + k];
      lo[i * 3 + k] = Math.min(a, b, c); hi[i * 3 + k] = Math.max(a, b, c); cen[i * 3 + k] = (lo[i * 3 + k] + hi[i * 3 + k]) / 2; } }
  const caja = new Float32Array(n * 12 + 12), hijo = new Int32Array(n * 2 + 2), cuantos = new Int32Array(n * 2 + 2); let nodos = 1;
  const B = 12, bl = new Float32Array(B * 3), bh = new Float32Array(B * 3), bn = new Int32Array(B), der = new Float32Array(B);
  const pila = [[0, 0, n]];
  while (pila.length) { const [q, a, b] = pila.pop(); let l = [1e9, 1e9, 1e9], h = [-1e9, -1e9, -1e9], cl = [1e9, 1e9, 1e9], ch = [-1e9, -1e9, -1e9];
    for (let i = a; i < b; i++) { const t = orden[i] * 3; for (let k = 0; k < 3; k++) { l[k] = Math.min(l[k], lo[t + k]); h[k] = Math.max(h[k], hi[t + k]); cl[k] = Math.min(cl[k], cen[t + k]); ch[k] = Math.max(ch[k], cen[t + k]); } }
    for (let k = 0; k < 3; k++) { caja[q * 6 + k] = l[k]; caja[q * 6 + 3 + k] = h[k]; }
    if (b - a <= 4) { hijo[q] = a; cuantos[q] = b - a; continue; }
    let mejor = 1e30, eje = -1, corte = 0;
    for (let k = 0; k < 3; k++) { const d = ch[k] - cl[k]; if (d < 1e-7) continue; bl.fill(1e9); bh.fill(-1e9); bn.fill(0);
      for (let i = a; i < b; i++) { const t = orden[i] * 3, s = Math.min(B - 1, (cen[t + k] - cl[k]) / d * B | 0); bn[s]++; for (let e = 0; e < 3; e++) { bl[s * 3 + e] = Math.min(bl[s * 3 + e], lo[t + e]); bh[s * 3 + e] = Math.max(bh[s * 3 + e], hi[t + e]); } }
      const barre = (de, paso, f) => { const x = [1e9, 1e9, 1e9], y = [-1e9, -1e9, -1e9]; let c = 0; for (let s = de; s >= 0 && s < B; s += paso) { for (let e = 0; e < 3; e++) { x[e] = Math.min(x[e], bl[s * 3 + e]); y[e] = Math.max(y[e], bh[s * 3 + e]); } c += bn[s]; const X = y[0] - x[0], Y = y[1] - x[1], Z = y[2] - x[2]; f(s, c ? c * (X * Y + Y * Z + Z * X) : 0, c); } };
      barre(B - 1, -1, (s, v) => { der[s] = v; }); barre(0, 1, (s, v, c) => { if (s < B - 1 && c && c < b - a && v + der[s + 1] < mejor) { mejor = v + der[s + 1]; eje = k; corte = cl[k] + d * (s + 1) / B; } }); }
    let m = a; if (eje >= 0) { let j = b - 1; while (m <= j) { if (cen[orden[m] * 3 + eje] < corte) m++; else { const t = orden[m]; orden[m] = orden[j]; orden[j--] = t; } } }
    if (m <= a || m >= b) m = (a + b) >> 1;
    hijo[q] = nodos; cuantos[q] = 0; pila.push([nodos, a, m], [nodos + 1, m, b]); nodos += 2; }
  // triángulos ya ordenados: vértice y dos aristas
  const T = new Float32Array(n * 9); for (let i = 0; i < n; i++) { const t = orden[i] * 3, a = tri[t] * 3, b = tri[t + 1] * 3, c = tri[t + 2] * 3; for (let k = 0; k < 3; k++) { T[i * 9 + k] = pos[a + k]; T[i * 9 + 3 + k] = pos[b + k] - pos[a + k]; T[i * 9 + 6 + k] = pos[c + k] - pos[a + k]; } }
  const st = new Int32Array(96), r = { t: 0, tri: -1, dorso: false };
  // El primer choque hasta tmax (o, con «algo», cualquiera). Devuelve null si no hay.
  const rayo = (ox, oy, oz, dx, dy, dz, tmax = 1e9, algo = false) => { const ix = 1 / dx, iy = 1 / dy, iz = 1 / dz; let p = 1, t = tmax, cual = -1, dorso = false; st[0] = 0;
    while (p) { const q = st[--p], c = q * 6;
      const x0 = (caja[c] - ox) * ix, x1 = (caja[c + 3] - ox) * ix, y0 = (caja[c + 1] - oy) * iy, y1 = (caja[c + 4] - oy) * iy, z0 = (caja[c + 2] - oz) * iz, z1 = (caja[c + 5] - oz) * iz;
      const en = Math.max(Math.min(x0, x1), Math.min(y0, y1), Math.min(z0, z1), 0), sa = Math.min(Math.max(x0, x1), Math.max(y0, y1), Math.max(z0, z1)); if (!(en <= sa) || en > t) continue;
      const nn = cuantos[q]; if (!nn) { const h = hijo[q], e = h * 6, m0 = (caja[e] + caja[e + 3]) * dx + (caja[e + 1] + caja[e + 4]) * dy + (caja[e + 2] + caja[e + 5]) * dz, m1 = (caja[e + 6] + caja[e + 9]) * dx + (caja[e + 7] + caja[e + 10]) * dy + (caja[e + 8] + caja[e + 11]) * dz; if (m0 < m1) { st[p++] = h + 1; st[p++] = h; } else { st[p++] = h; st[p++] = h + 1; } continue; }
      for (let i = hijo[q], f = i + nn; i < f; i++) { const o = i * 9, ax = T[o + 3], ay = T[o + 4], az = T[o + 5], bx = T[o + 6], by = T[o + 7], bz = T[o + 8];
        const px = dy * bz - dz * by, py = dz * bx - dx * bz, pz = dx * by - dy * bx, det = ax * px + ay * py + az * pz; if (det > -1e-12 && det < 1e-12) continue; const inv = 1 / det;
        const sx = ox - T[o], sy = oy - T[o + 1], sz = oz - T[o + 2], u = (sx * px + sy * py + sz * pz) * inv; if (u < 0 || u > 1) continue;
        const qx = sy * az - sz * ay, qy = sz * ax - sx * az, qz = sx * ay - sy * ax, v = (dx * qx + dy * qy + dz * qz) * inv; if (v < 0 || u + v > 1) continue;
        const d = (bx * qx + by * qy + bz * qz) * inv; if (d > 1e-5 && d < t) { t = d; cual = i; dorso = det < 0; if (algo) return r; } } }
    if (cual < 0) return null; r.t = t; r.tri = orden[cual]; r.dorso = dorso; return r; };
  return { rayo };
}
