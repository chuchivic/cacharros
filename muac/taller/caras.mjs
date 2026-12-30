// Hornea las dos cabezas de «Muac» a partir de MakeHuman (CC0). Uso: node taller/caras.mjs carpeta-con-base.obj-y-los-.target
// Con un nombre detrás hace solo esa cabeza. Salen datos/abuela.* y datos/nieta.*: dos poses (int16), datos por vértice (uint8: labio, sombra, pelo, ropa) e índices (uint32).
import fs from 'fs'; import path from 'path';
const T0 = Date.now(), SOLO = process.argv[3], D = process.argv[2], FUERA = new URL('../datos/', import.meta.url), lee = n => fs.readFileSync(path.join(D, n), 'utf8').split('\n');
const V = [], Q = []; { let g = ''; for (const l of lee('base.obj')) { if (l.startsWith('v ')) V.push(l.slice(2).trim().split(/\s+/).map(Number)); else if (l.startsWith('g ')) g = l.slice(2).trim(); else if (g === 'body' && l.startsWith('f ')) Q.push(l.slice(2).trim().split(/\s+/).map(x => parseInt(x) - 1)); } }
const N = 13380, blanco = {}, B = n => blanco[n] ??= lee(n + '.target').filter(l => /^\d/.test(l)).map(l => l.trim().split(/\s+/).map(Number));
const pose = o => { const p = V.slice(0, N).map(v => [...v]); for (const [n, k] of Object.entries(o)) for (const [i, x, y, z] of B(n)) if (i < N) { p[i][0] += x * k; p[i][1] += y * k; p[i][2] += z * k; } return p; };
const cierra = { 'eye-left-closure': 1, 'eye-right-closure': 1 }, sonrie = k => ({ 'mouth-corner-puller': k, 'mouth-angles-up': k * .5, 'l-cheek-bones-incr': k * .4, 'r-cheek-bones-incr': k * .4, 'eye-left-slit': .2 * k, 'eye-right-slit': .2 * k });
// a: antes. b: lo que se suma para sonreír
const CARAS = {
  abuela: { a: { 'caucasian-female-old': .8, 'caucasian-female-young': .2, 'head-age-incr': .25, 'head-round': .3, 'l-cheek-volume-incr': .3, 'r-cheek-volume-incr': .3, ...sonrie(.04), ...cierra }, b: sonrie(.52), baja: 1.35, ancho: 2.3 },
  nieta: { a: { 'caucasian-female-child': 1, 'mouth-pursing': .60, 'mouth-scale-horiz-decr': .10, 'mouth-upperlip-volume-incr': .55, 'mouth-lowerlip-volume-incr': .10, ...cierra }, b: { 'mouth-pursing': -.60, 'mouth-scale-horiz-decr': -.10, 'mouth-upperlip-volume-incr': -.35, ...sonrie(.5) }, baja: 1.35, ancho: 2.1 }
};
// el labio: lo que mueven los volúmenes de los labios, sin la boca por dentro
const labio = new Float32Array(N); for (const n of ['mouth-upperlip-volume-incr', 'mouth-lowerlip-volume-incr']) { const m = Math.max(...B(n).map(d => Math.hypot(d[1], d[2], d[3]))); for (const [i, x, y, z] of B(n)) if (i < N) labio[i] = Math.max(labio[i], Math.hypot(x, y, z) / m); }
// Catmull-Clark: vale igual para posiciones y para datos, porque todo es lineal
function divide(q, capas) {
  const n = capas[0].length, ar = new Map, id = (a, b) => a < b ? a * 1e6 + b : b * 1e6 + a, cv = Array.from({ length: n }, () => []), ev = Array.from({ length: n }, () => []);
  q.forEach((f, i) => f.forEach((a, k) => { const b = f[(k + 1) % 4], c = id(a, b); cv[a].push(i); let e = ar.get(c); if (!e) { e = { a, b, f: [], n: ar.size }; ar.set(c, e); ev[a].push(e); ev[b].push(e); } e.f.push(i); }));
  const A = [...ar.values()], suma = (o, v, k) => { for (let j = 0; j < o.length; j++) o[j] += v[j] * k; };
  const sal = capas.map(P => { const d = P[0].length, F = q.map(f => { const o = Array(d).fill(0); f.forEach(a => suma(o, P[a], .25)); return o; });
    const E = A.map(e => { const o = Array(d).fill(0); if (e.f.length === 2) { suma(o, P[e.a], .25); suma(o, P[e.b], .25); suma(o, F[e.f[0]], .25); suma(o, F[e.f[1]], .25); } else { suma(o, P[e.a], .5); suma(o, P[e.b], .5); } return o; });
    const O = P.map((p, i) => { const o = Array(d).fill(0), bor = ev[i].filter(e => e.f.length < 2); if (bor.length) { suma(o, p, .75); for (const e of bor.slice(0, 2)) suma(o, P[e.a === i ? e.b : e.a], .125); return o; } const k = cv[i].length; if (!k) return p; for (const f of cv[i]) suma(o, F[f], 1 / k / k); for (const e of ev[i]) { suma(o, P[e.a], 1 / k / k); suma(o, P[e.b], 1 / k / k); } suma(o, p, (k - 3) / k); return o; });
    return [...O, ...E, ...F]; });
  const nq = []; q.forEach((f, i) => f.forEach((a, k) => { const b = f[(k + 1) % 4], z = f[(k + 3) % 4]; nq.push([a, n + ar.get(id(a, b)).n, n + A.length + i, n + ar.get(id(z, a)).n]); })); return [nq, sal];
}
const res = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], cruz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], pun = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], uni = a => { const l = Math.hypot(...a) || 1; return a.map(x => x / l); };
// rayos contra la malla, con una rejilla. Todo en arrays planos: son cientos de miles de rayos
function rayos(P, T) {
  const C = .1, G0 = .9, lo = [0, 1, 2].map(j => P.reduce((m, p) => Math.min(m, p[j]), 1e9) - G0), dim = [0, 1, 2].map(j => Math.ceil((P.reduce((m, p) => Math.max(m, p[j]), -1e9) + G0 - lo[j]) / C)), [X, Y, Z] = dim, nc = X * Y * Z, G = new Float64Array(T.length * 9), cel = (v, j) => Math.floor((v - lo[j]) / C);
  T.forEach((t, i) => { const [a, b, c] = t.map(k => P[k]); for (let j = 0; j < 3; j++) { G[i * 9 + j] = a[j]; G[i * 9 + 3 + j] = b[j] - a[j]; G[i * 9 + 6 + j] = c[j] - a[j]; } });
  const cada = f => T.forEach((t, i) => { const b = [0, 1, 2].map(j => { const v = t.map(k => P[k][j]); return [cel(Math.min(...v), j), cel(Math.max(...v), j)]; }); for (let x = b[0][0]; x <= b[0][1]; x++) for (let y = b[1][0]; y <= b[1][1]; y++) for (let z = b[2][0]; z <= b[2][1]; z++) f((z * Y + y) * X + x, i); });
  const ini = new Int32Array(nc + 1); cada(c => ini[c + 1]++); for (let i = 0; i < nc; i++) ini[i + 1] += ini[i]; const pos = ini.slice(), lis = new Int32Array(ini[nc]); cada((c, i) => { lis[pos[c]++] = i; });
  return (ox, oy, oz, dx, dy, dz, L) => {
    let m = L, x = Math.floor((ox - lo[0]) / C), y = Math.floor((oy - lo[1]) / C), z = Math.floor((oz - lo[2]) / C), u = 0; const sx = dx < 0 ? -1 : 1, sy = dy < 0 ? -1 : 1, sz = dz < 0 ? -1 : 1, ax = Math.abs(C / (dx || 1e-9)), ay = Math.abs(C / (dy || 1e-9)), az = Math.abs(C / (dz || 1e-9));
    let tx = ((x + (sx > 0 ? 1 : 0)) * C + lo[0] - ox) / (dx || 1e-9), ty = ((y + (sy > 0 ? 1 : 0)) * C + lo[1] - oy) / (dy || 1e-9), tz = ((z + (sz > 0 ? 1 : 0)) * C + lo[2] - oz) / (dz || 1e-9);
    while (u < m && x >= 0 && y >= 0 && z >= 0 && x < X && y < Y && z < Z) {
      const c = (z * Y + y) * X + x; for (let k = ini[c]; k < ini[c + 1]; k++) { const g = lis[k] * 9, px = G[g + 3], py = G[g + 4], pz = G[g + 5], qx = G[g + 6], qy = G[g + 7], qz = G[g + 8], hx = dy * qz - dz * qy, hy = dz * qx - dx * qz, hz = dx * qy - dy * qx, det = px * hx + py * hy + pz * hz; if (det < 1e-12 && det > -1e-12) continue; const f = 1 / det, mx = ox - G[g], my = oy - G[g + 1], mz = oz - G[g + 2], a = f * (mx * hx + my * hy + mz * hz); if (a < 0 || a > 1) continue; const wx = my * pz - mz * py, wy = mz * px - mx * pz, wz = mx * py - my * px, b = f * (dx * wx + dy * wy + dz * wz); if (b < 0 || a + b > 1) continue; const w = f * (qx * wx + qy * wy + qz * wz); if (w > 1e-4 && w < m) m = w; }
      if (tx < ty && tx < tz) { u = tx; tx += ax; x += sx; } else if (ty < tz) { u = ty; ty += ay; y += sy; } else { u = tz; tz += az; z += sz; }
    } return m;
  };
}
const normales = (P, T) => { const n = P.map(() => [0, 0, 0]); for (const t of T) { const c = cruz(res(P[t[1]], P[t[0]]), res(P[t[2]], P[t[0]])); for (const i of t) for (let j = 0; j < 3; j++) n[i][j] += c[j]; } return n.map(uni); };
let trozos = [], bytes = 0; const meta = {}; const mete = (n, a) => { const b = Buffer.from(a.buffer); const s = { en: bytes, n: a.length }; trozos.push(b); bytes += b.length; const r = (4 - bytes % 4) % 4; if (r) { trozos.push(Buffer.alloc(r)); bytes += r; } return s; };
const DIR = []; for (let i = 0; i < 36; i++) { const z = 1 - (i + .5) / 36, r = Math.sqrt(1 - z * z), a = i * 2.39996; DIR.push([r * Math.cos(a), r * Math.sin(a), z]); }
const PESO = DIR.reduce((a, d) => a + d[2], 0);
for (const [n, c] of Object.entries(CARAS)) {
  if (SOLO && n !== SOLO) continue; trozos = []; bytes = 0;
  const pa = pose(c.a), suma = { ...c.a }; for (const [k, v] of Object.entries(c.b)) suma[k] = (suma[k] || 0) + v; const pb = pose(suma), menton = pa[labio.indexOf(1)][1], y0 = menton - c.baja * 1.5;
  // fuera el cuerpo de abajo, los brazos y el interior de la boca
  const vale = i => pa[i][1] > y0 && Math.abs(pa[i][0]) < c.ancho; let q = Q.filter(f => f.every(vale)); const uso = new Int32Array(N).fill(-1); let k = 0; const quien = []; for (const f of q) for (const i of f) if (uso[i] < 0) { uso[i] = k++; quien.push(i); } q = q.map(f => f.map(i => uso[i]));
  let capas = [quien.map(i => pa[i]), quien.map(i => pb[i]), quien.map(i => [labio[i], 0])]; const tris = q => q.flatMap(f => [[f[0], f[1], f[2]], [f[0], f[2], f[3]]]);
  // la sombra propia se calcula en la malla intermedia y la segunda división la suaviza
  [q, capas] = divide(q, capas); { const T = tris(q), P = capas[0], nn = normales(P, T), tira = rayos(P, T); P.forEach((p, i) => { const z = nn[i], x = uni(cruz(Math.abs(z[1]) < .9 ? [0, 1, 0] : [1, 0, 0], z)), y = cruz(z, x), o = p.map((v, j) => v + z[j] * .004); let l = 0; for (const d of DIR) { const w = [0, 1, 2].map(j => x[j] * d[0] + y[j] * d[1] + z[j] * d[2]), h = tira(o[0], o[1], o[2], w[0], w[1], w[2], .6); l += (h >= .6 ? 1 : h / .6 * .6) * d[2]; } capas[2][i][1] = l / PESO; }); }
  [q, capas] = divide(q, capas); const T = tris(q), [P, P2, L] = capas, datos = new Uint8Array(P.length * 4); L.forEach((l, i) => { for (const j of [0, 1]) datos[i * 4 + j] = Math.round(Math.min(1, Math.max(0, l[j])) * 255); });
  const lim = [0, 1, 2].map(j => [Math.min(...P.map(p => p[j]).concat(0).filter(x => x !== 0)), P.reduce((m, p) => Math.max(m, p[j]), -1e9)]); const E = 4000, cen = [0, 7, 0], qz = A => Int16Array.from(A.flatMap(p => p.map((v, j) => Math.round((v - cen[j]) * E))));
  /* por dónde va el borde del párpado cerrado, en las dos poses: lo que más mueve cada gesto, ordenado de lado a lado */
  const linea = (b, k, lo) => { const l = B(b).filter(d => d[0] < N).map(([i, x, y, z]) => [i, Math.hypot(x, y, z)]), m = Math.max(...l.map(a => a[1])), v = l.filter(a => a[1] > m * lo), xs = v.map(a => pa[a[0]][0]), x0 = Math.min(...xs), x1 = Math.max(...xs), o = []; for (let j = 0; j < k; j++) { const c = v.filter(a => Math.abs((pa[a[0]][0] - x0) / (x1 - x0) * (k - 1) - j) <= .75); if (!c.length) continue; const w = c.reduce((s, a) => s + a[1], 0), me = P => [0, 1, 2].map(q => +(c.reduce((s, a) => s + P[a[0]][q] * a[1], 0) / w).toFixed(4)); o.push([...me(pa), ...me(pb)]); } return o; };
  const lineas = { pestana: linea('eye-left-closure', 9, .6) }; console.log(n, JSON.stringify(lineas));
  meta[n] = { lineas, v: P.length, centro: cen, escala: 1 / E, lim, boca: pa[labio.indexOf(1)], a: mete('a', qz(P)), b: mete('b', qz(P2)), d: mete('d', datos), i: mete('i', Uint32Array.from(T.flat())) }; console.log(n, P.length, 'vértices', T.length, 'triángulos', JSON.stringify(meta[n].lim), 'boca', meta[n].boca, Date.now() - T0, 'ms');
  if (n === 'abuela') { // el sitio del pueblo: un punto de la mejilla, hacia dónde es arriba, hacia dónde queda la nariz, y la altura del suelo alrededor
    const t = rayos(P, T), d = [0, 0, -1], o = [.48, 6.5, 2.6], h = t(...o, ...d, 3), C = o.map((v, j) => v + d[j] * h); let up = [0, 0, 0]; const ns = normales(P, T); P.forEach((p, i) => { const l = Math.hypot(...res(p, C)); if (l < .16) up = up.map((v, j) => v + ns[i][j] * (.16 - l)); }); up = uni(up);
    const nariz = [.1, 6.9, 1.7], f0 = res(nariz, C), k = pun(f0, up), F = uni(f0.map((v, j) => v - up[j] * k)), X = cruz(up, F), M = 129, R = .62, al = new Int16Array(M * M);
    for (let i = 0; i < M; i++) for (let j = 0; j < M; j++) { const x = (j / (M - 1) * 2 - 1) * R, z = (i / (M - 1) * 2 - 1) * R, q = C.map((v, a) => v + X[a] * x + F[a] * z + up[a] * .5), w = t(...q, ...up.map(v => -v), 2.5); al[i * M + j] = Math.round((w > 2.4 ? -1.5 : .5 - w) * 10000); }
    Object.assign(meta[n], { sitio: { C, up, F, X, nariz, M, R }, h: mete('h', al) }); console.log(JSON.stringify(meta[n].sitio), 'altura en el borde', [0, 64, 128].map(i => [0, 64, 128].map(j => al[i * M + j] / 10000)).join(' | ')); }
  fs.writeFileSync(new URL(n + '.bin', FUERA), Buffer.concat(trozos)); fs.writeFileSync(new URL(n + '.json', FUERA), JSON.stringify(meta[n])); console.log(n, (bytes / 1e6).toFixed(2), 'MB');
}
