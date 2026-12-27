// Hornea la luz de la sala por vértice y la guarda en datos/luz.bin. Hay que repetirlo al cambiar cualquier geometría de js/sala.js.
//   node herramientas/hornear.mjs [rayos]        (reparte el trabajo entre varios hilos; unos segundos)
// Cuatro canales por vértice, en raíz cuadrada y 8 bits:
//   r  qué parte de la llama se ve desde aquí (la distancia y el ángulo se calculan en el sombreador, para que la lámpara se balancee)
//   g  luz del quinqué rebotada      b  luz del cielo por la ventana norte      a  luz del cielo por las demás
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { writeFileSync } from 'node:fs';
import { availableParallelism } from 'node:os';
import { fileURLToPath } from 'node:url';
import { piezas, LAMPARA, SALA, dentro } from '../js/sala.js';
import { ESCALA_LUZ, huella } from '../js/luz.js';

const ALBEDO = [0.17, 0.62, 0.75, 0.8, 0.62, 0.35, 0.6, 0.88, 0.88]; // media de cada capa sin tinte, para los rebotes
const TAPA = new Set(['sala', 'silla', 'eje', 'rueda', 'taza', 'cuaderno']); // piezas que hacen sombra; la lámpara no, que se mueve y es la que alumbra, ni la hoja de la ventana, que se abre
const SUELTAS = new Set(['taza', 'cafe', 'cuaderno', 'hojas']); // se cogen y se llevan: se hacen sombra entre las suyas, pero no la dejan horneada en la mesa (la pone js/sueltos.js)
const REBOTES = 4, PIEZAS = piezas(), LLAMA = [LAMPARA.gancho[0], LAMPARA.gancho[1] + LAMPARA.llama, LAMPARA.gancho[2]];

function escena() {
  const N = PIEZAS.reduce((s, p) => s + p.n, 0), pos = new Float64Array(N * 3), nor = new Float64Array(N * 3), alb = new Float64Array(N), ori = new Float64Array(N * 3), cen = new Float64Array(N * 3), cn = new Float64Array(N), tri = [], due = new Uint8Array(N), dueT = [];
  let o = 0;
  for (const p of PIEZAS) {
    const de = SUELTAS.has(p.nombre) ? (p.nombre === 'taza' || p.nombre === 'cafe' ? 1 : 2) : 0;
    for (let i = 0; i < p.n; i++) { const g = o + i; due[g] = de; for (let k = 0; k < 3; k++) { pos[g * 3 + k] = p.pos[i * 3 + k] + p.lugar[k]; nor[g * 3 + k] = p.nor[i * 4 + k] / 127; } const c = [0, 1, 2].map((k) => 2 * (p.col[i * 4 + k] / 255) ** 2); alb[g] = Math.min(0.85, ALBEDO[p.col[i * 4 + 3]] * (0.3 * c[0] + 0.6 * c[1] + 0.1 * c[2])); }
    for (let t = 0; t < p.ind.length; t += 3) { const v = [p.ind[t] + o, p.ind[t + 1] + o, p.ind[t + 2] + o]; if (TAPA.has(p.nombre)) { tri.push(...v); dueT.push(de); } for (let k = 0; k < 3; k++) { const m = (pos[v[0] * 3 + k] + pos[v[1] * 3 + k] + pos[v[2] * 3 + k]) / 3; for (const a of v) cen[a * 3 + k] += m; } for (const a of v) cn[a]++; }
    o += p.n;
  }
  // el rayo sale un poco hacia el centro de sus triángulos: así no nace justo en la arista con otro objeto
  for (let i = 0; i < N; i++) { const d = [0, 1, 2].map((k) => (cn[i] ? cen[i * 3 + k] / cn[i] - pos[i * 3 + k] : 0)), l = Math.hypot(...d) || 1, f = Math.min(0.012, l * 0.5) / l; for (let k = 0; k < 3; k++) ori[i * 3 + k] = pos[i * 3 + k] + d[k] * f + nor[i * 3 + k] * 0.002; }
  return { N, pos, nor, alb, ori, due, dueT: new Uint8Array(dueT), tri: new Uint32Array(tri) };
}

function arbol({ pos, tri }) { // jerarquía de cajas en matrices planas
  const T = tri.length / 3, ord = new Uint32Array(T).map((_, i) => i), ctr = new Float64Array(T * 3), lo = [], hi = [], izq = [], num = [];
  for (let t = 0; t < T; t++) for (let k = 0; k < 3; k++) ctr[t * 3 + k] = (pos[tri[t * 3] * 3 + k] + pos[tri[t * 3 + 1] * 3 + k] + pos[tri[t * 3 + 2] * 3 + k]) / 3;
  const nodo = (a, b) => {
    const id = num.length, l = [1e9, 1e9, 1e9], h = [-1e9, -1e9, -1e9], cl = [1e9, 1e9, 1e9], ch = [-1e9, -1e9, -1e9]; lo.push(0, 0, 0); hi.push(0, 0, 0); izq.push(0); num.push(0);
    for (let i = a; i < b; i++) for (let k = 0; k < 3; k++) { const t = ord[i], c = ctr[t * 3 + k]; cl[k] = Math.min(cl[k], c); ch[k] = Math.max(ch[k], c); for (let v = 0; v < 3; v++) { const x = pos[tri[t * 3 + v] * 3 + k]; l[k] = Math.min(l[k], x); h[k] = Math.max(h[k], x); } }
    for (let k = 0; k < 3; k++) { lo[id * 3 + k] = l[k] - 1e-6; hi[id * 3 + k] = h[k] + 1e-6; }
    if (b - a <= 4) { izq[id] = a; num[id] = b - a; return id; }
    const e = [0, 1, 2].reduce((m, k) => (ch[k] - cl[k] > ch[m] - cl[m] ? k : m), 0); ord.subarray(a, b).sort((x, y) => ctr[x * 3 + e] - ctr[y * 3 + e]); const m = (a + b) >> 1; nodo(a, m); izq[id] = nodo(m, b); return id; // el hijo izquierdo es id + 1
  };
  nodo(0, T); return { ord, lo: new Float64Array(lo), hi: new Float64Array(hi), izq: new Int32Array(izq), num: new Int32Array(num) };
}

function lanzador({ pos, tri, dueT }, { ord, lo, hi, izq, num }) {
  const pila = new Int32Array(64), R = { t: 0, tri: -1, u: 0, v: 0, cara: 0 };
  return (ox, oy, oz, dx, dy, dz, tope = 1e9, basta = false, mia = 0) => {
    const ix = 1 / (dx || 1e-12), iy = 1 / (dy || 1e-12), iz = 1 / (dz || 1e-12); let s = 0; pila[s++] = 0; R.t = tope; R.tri = -1;
    while (s) {
      const n = pila[--s], a = n * 3; let t0 = (lo[a] - ox) * ix, t1 = (hi[a] - ox) * ix, m0 = Math.min(t0, t1), m1 = Math.max(t0, t1);
      t0 = (lo[a + 1] - oy) * iy; t1 = (hi[a + 1] - oy) * iy; m0 = Math.max(m0, Math.min(t0, t1)); m1 = Math.min(m1, Math.max(t0, t1)); t0 = (lo[a + 2] - oz) * iz; t1 = (hi[a + 2] - oz) * iz; m0 = Math.max(m0, Math.min(t0, t1)); m1 = Math.min(m1, Math.max(t0, t1));
      if (m1 < Math.max(m0, 0) || m0 > R.t) continue;
      if (!num[n]) { pila[s++] = izq[n]; pila[s++] = n + 1; continue; }
      for (let i = izq[n]; i < izq[n] + num[n]; i++) {
        if (dueT[ord[i]] && dueT[ord[i]] !== mia) continue; const t = ord[i] * 3, A = tri[t] * 3, B = tri[t + 1] * 3, C = tri[t + 2] * 3, ax = pos[A], ay = pos[A + 1], az = pos[A + 2], e1x = pos[B] - ax, e1y = pos[B + 1] - ay, e1z = pos[B + 2] - az, e2x = pos[C] - ax, e2y = pos[C + 1] - ay, e2z = pos[C + 2] - az;
        const px = dy * e2z - dz * e2y, py = dz * e2x - dx * e2z, pz = dx * e2y - dy * e2x, det = e1x * px + e1y * py + e1z * pz; if (Math.abs(det) < 1e-14) continue;
        const f = 1 / det, sx = ox - ax, sy = oy - ay, sz = oz - az, u = f * (sx * px + sy * py + sz * pz); if (u < 0 || u > 1) continue;
        const qx = sy * e1z - sz * e1y, qy = sz * e1x - sx * e1z, qz = sx * e1y - sy * e1x, v = f * (dx * qx + dy * qy + dz * qz); if (v < 0 || u + v > 1) continue;
        const w = f * (e2x * qx + e2y * qy + e2z * qz); if (w > 1e-5 && w < R.t) { R.t = w; R.tri = t; R.u = u; R.v = v; R.cara = det; if (basta) return R; }
      }
    }
    return R;
  };
}

function rellena(L, T) { // reparte por los triángulos la luz de los vértices a la vista
  const n = T.reduce((s, x) => s + x, 0); let falta = n;
  for (let pasada = 0; pasada < 40 && falta; pasada++) {
    const suma = new Map(); let o = 0;
    for (const p of PIEZAS) { for (let t = 0; t < p.ind.length; t += 3) { const v = [p.ind[t] + o, p.ind[t + 1] + o, p.ind[t + 2] + o]; for (const a of v) if (T[a]) for (const b of v) if (!T[b]) { const s = suma.get(a) ?? [0, 0, 0, 0, 0]; for (let k = 0; k < 4; k++) s[k] += L[b * 5 + k]; s[4]++; suma.set(a, s); } } o += p.n; }
    for (const [a, s] of suma) { for (let k = 0; k < 4; k++) L[a * 5 + k] = 0.8 * s[k] / s[4]; T[a] = 0; falta--; } if (!suma.size) break;
  }
  return n;
}

if (isMainThread) {
  const rayos = +(process.argv[2] || 384), t0 = Date.now(), hilos = Math.max(1, Math.min(8, availableParallelism() - 2)), N = PIEZAS.reduce((s, p) => s + p.n, 0);
  const tapa = new SharedArrayBuffer(N), luz = new SharedArrayBuffer(N * 5 * 8 * 2); // dos copias: la que se lee y la que se escribe
  const ws = Array.from({ length: hilos }, (_, k) => new Worker(fileURLToPath(import.meta.url), { workerData: { k, hilos, rayos, luz, tapado: tapa } }));
  const todos = () => Promise.all(ws.map((w) => new Promise((r, x) => { w.once('message', r); w.once('error', x); })));
  await todos(); for (let i = 0; i < REBOTES; i++) { const e = todos(); ws.forEach((w) => w.postMessage(i)); await e; } ws.forEach((w) => w.terminate());
  const L = new Float64Array(luz, (REBOTES % 2) * N * 5 * 8, N * 5), sal = Buffer.alloc(12 + N * 4), tapados = rellena(L, new Uint8Array(tapa)), max = [0, 0, 0, 0]; sal.write('FARO'); sal.writeUInt32LE(huella(PIEZAS), 4); sal.writeUInt32LE(N, 8);
  for (let i = 0; i < N; i++) for (let k = 0; k < 4; k++) { const x = L[i * 5 + k]; max[k] = Math.max(max[k], x); sal[12 + i * 4 + k] = Math.round(255 * Math.sqrt(Math.min(1, x / ESCALA_LUZ[k]))); }
  writeFileSync(new URL('../datos/luz.bin', import.meta.url), sal);
  console.log(`${N} vértices, ${PIEZAS.reduce((s, p) => s + p.ind.length / 3, 0)} triángulos, ${rayos} rayos, ${hilos} hilos, ${((Date.now() - t0) / 1000).toFixed(1)} s. ${tapados} vértices tapados. Máximos: ${max.map((x) => x.toFixed(3)).join(' ')}`);
  for (const p of PIEZAS) console.log(`  ${p.nombre}: ${p.n} vértices, ${p.ind.length / 3} triángulos`);
} else {
  const { k, hilos, rayos, luz } = workerData, E = escena(), { N, pos, nor, alb, ori, tri, due } = E, lanza = lanzador(E, arbol(E)), M = N * 5, copia = [new Float64Array(luz, 0, M), new Float64Array(luz, M * 8, M)];
  const mios = []; for (let i = k; i < N; i += hilos) mios.push(i);
  const tapado = new Uint8Array(workerData.tapado); const golpe = new Int32Array(mios.length * rayos), bu = new Float32Array(golpe.length), bv = new Float32Array(golpe.length), cielo = new Float64Array(mios.length * 2);
  // direcciones con peso coseno, siempre las mismas: dos vértices vecinos ven lo mismo y la luz sale lisa
  const D = Array.from({ length: rayos }, (_, i) => { const r = Math.sqrt((i + 0.5) / rayos), a = i * 2.399963229728653; return [r * Math.cos(a), r * Math.sin(a), Math.sqrt(1 - r * r)]; });
  const LL = Array.from({ length: 24 }, (_, i) => { const y = 1 - 2 * (i + 0.5) / 24, a = i * 2.39996, r = Math.sqrt(1 - y * y); return [LLAMA[0] + 0.022 * r * Math.cos(a), LLAMA[1] + 0.03 * y, LLAMA[2] + 0.022 * r * Math.sin(a)]; });
  const radiancia = (y) => (y > 0 ? 1.05 - 0.6 * Math.min(1, y * 1.6) : 0.28 + 0.6 * Math.exp(y * 9)); // horizonte claro, cenit cargado, mar oscuro
  mios.forEach((i, m) => {
    const x = ori[i * 3], y = ori[i * 3 + 1], z = ori[i * 3 + 2], nx = nor[i * 3], ny = nor[i * 3 + 1], nz = nor[i * 3 + 2]; let ve = 0;
    for (const l of LL) { const dx = l[0] - x, dy = l[1] - y, dz = l[2] - z, d = Math.hypot(dx, dy, dz); if (lanza(x, y, z, dx / d, dy / d, dz / d, d, true, due[i]).tri < 0) ve++; }
    ve /= LL.length; const dx = LLAMA[0] - pos[i * 3], dy = LLAMA[1] - pos[i * 3 + 1], dz = LLAMA[2] - pos[i * 3 + 2], d2 = dx * dx + dy * dy + dz * dz, c = Math.max(0, (dx * nx + dy * ny + dz * nz) / Math.sqrt(d2));
    const s = nz >= 0 ? 1 : -1, a = -1 / (s + nz), b = nx * ny * a, T = [1 + s * nx * nx * a, s * b, -s * nx], B = [b, s + ny * ny * a, -ny]; let n = 0, o = 0, mal = 0;
    for (let r = 0; r < rayos; r++) {
      const [u, v, w] = D[r], ax = u * T[0] + v * B[0] + w * nx, ay = u * T[1] + v * B[1] + w * ny, az = u * T[2] + v * B[2] + w * nz, h = lanza(x, y, z, ax, ay, az, 1e9, false, due[i]), q = m * rayos + r;
      if (h.tri < 0) { golpe[q] = -1; const zs = z + az * ((-SALA.medio - 0.02 - z) / (az || 1e-9)), alN = az < 0 && Math.abs(x + ax * ((zs - z) / az)) < SALA.lado + 0.1; if (alN) n += radiancia(ay); else o += radiancia(ay); }
      else if (h.cara > 0) { if (h.t < 0.012) mal++; golpe[q] = h.tri; bu[q] = h.u; bv[q] = h.v; } else { mal++; golpe[q] = -2; } // por detrás: interior de un objeto, negro
    }
    tapado[i] = mal > rayos * 0.55 || (Math.abs(ny) > 0.95 && (pos[i * 3 + 1] < 0.001 || pos[i * 3 + 1] > SALA.alto - 0.001) && !dentro(pos[i * 3], pos[i * 3 + 2], 0.004)) ? 1 : 0; // enterrado en algo, o suelo y techo que asoman por fuera del muro
     cielo[m * 2] = n / rayos; cielo[m * 2 + 1] = o / rayos; const f = copia[0]; f[i * 5] = ve; f[i * 5 + 1] = 0; f[i * 5 + 2] = cielo[m * 2]; f[i * 5 + 3] = cielo[m * 2 + 1]; f[i * 5 + 4] = ve * c / (d2 + 0.03);
  });
  parentPort.on('message', (it) => {
    const L = copia[it % 2], F = copia[(it + 1) % 2];
    mios.forEach((i, m) => {
      let q1 = 0, qn = 0, qo = 0;
      for (let r = 0; r < rayos; r++) { const q = m * rayos + r, t = golpe[q]; if (t < 0) continue; const a = tri[t], b = tri[t + 1], c = tri[t + 2], u = bu[q], v = bv[q], w = 1 - u - v, al = alb[a]; a5 = a * 5; b5 = b * 5; c5 = c * 5; q1 += al * (w * (L[a5 + 1] + L[a5 + 4]) + u * (L[b5 + 1] + L[b5 + 4]) + v * (L[c5 + 1] + L[c5 + 4])); qn += al * (w * L[a5 + 2] + u * L[b5 + 2] + v * L[c5 + 2]); qo += al * (w * L[a5 + 3] + u * L[b5 + 3] + v * L[c5 + 3]); }
      F[i * 5] = L[i * 5]; F[i * 5 + 4] = L[i * 5 + 4]; F[i * 5 + 1] = q1 / rayos; F[i * 5 + 2] = cielo[m * 2] + qn / rayos; F[i * 5 + 3] = cielo[m * 2 + 1] + qo / rayos;
    });
    parentPort.postMessage(1);
  });
  let a5, b5, c5;
  parentPort.postMessage(0);
}
