// node clic/taller/hornea.mjs [rayos]  →  clic/datos/cuarto.bin
// Hace la malla del cuarto y calcula, una sola vez, quién ve a quién: con eso, js/rebotes.js reparte después la luz de cualquier bombilla.
import { writeFileSync } from 'node:fs'; import { gzipSync } from 'node:zlib';
import { cuarto, BOMBILLA, CUARTO, ESPEJO, FAROLA, CALLE, ZONA, MAT } from './modelos.mjs'; import { arbol } from '../js/bvh.js'; import { Worker, isMainThread, workerData, parentPort } from 'node:worker_threads';
const RAYOS = +process.argv[2] || 768, t0 = Date.now(), di = (...a) => console.log(((Date.now() - t0) / 1000).toFixed(1) + ' s', ...a);
const m = cuarto(), nv = m.p.length / 3, nt = m.t.length / 3, P = new Float32Array(m.p), N = new Float32Array(m.n), T = new Uint32Array(m.t), { rayo } = arbol(P, T); di(nv, 'vértices', nt, 'triángulos');
let semilla = 7; const azar = () => { semilla = semilla + 0x6D2B79F5 | 0; let t = Math.imul(semilla ^ semilla >>> 15, 1 | semilla); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const lin = c => c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4;
// Cuánto oscurece de media el dibujo de cada material (baldosas, cuadros del hule…)
const MEDIA = { [MAT.baldosa]: [.72, .66, .58], [MAT.hule]: [1.3, 8.4, 11], [MAT.atlas]: [.85, .82, .76], [MAT.madera]: [.9, .9, .9], [MAT.tapiz]: [1, 1, 1] };
const rgb = v => { const k = MEDIA[m.m[v]] || [1, 1, 1]; return [0, 1, 2].map(e => Math.min(.92, lin(m.c[v * 3 + e]) * k[e])); };

// Una rejilla para buscar vecinos
const rejilla = lado => { const X = Math.ceil(15 / lado) + 2, Y = Math.ceil(12 / lado) + 2, Z = Math.ceil(21 / lado) + 2, c = new Array(X * Y * Z), q = (x, y, z) => [(x + 10) / lado + 1 | 0, (y + 2) / lado + 1 | 0, (z + 10) / lado + 1 | 0];
  return { mete: (x, y, z, i) => { const [a, b, d] = q(x, y, z), k = a + X * (b + Y * d); (c[k] ||= []).push(i); }, cerca: (x, y, z, r, f) => { const [a0, b0, d0] = q(x - r, y - r, z - r), [a1, b1, d1] = q(x + r, y + r, z + r); for (let d = Math.max(0, d0); d <= d1 && d < Z; d++) for (let b = Math.max(0, b0); b <= b1 && b < Y; b++) for (let a = Math.max(0, a0); a <= a1 && a < X; a++) { const l = c[a + X * (b + Y * d)]; if (l) for (let i = 0; i < l.length; i++) f(l[i]); } } }; };

// ── 1. Parches: trozos de superficie que devuelven luz ──
const parches = []; const triParche = new Int32Array(nt).fill(-1), info = [];
{ const orden = [...Array(nt).keys()]; for (let i = nt - 1; i > 0; i--) { const j = azar() * (i + 1) | 0; [orden[i], orden[j]] = [orden[j], orden[i]]; }
  for (let i = 0; i < nt; i++) { const [a, b, c] = [T[i * 3], T[i * 3 + 1], T[i * 3 + 2]], e = k => [P[b * 3 + k] - P[a * 3 + k], P[c * 3 + k] - P[a * 3 + k]], [x1, x2] = e(0), [y1, y2] = e(1), [z1, z2] = e(2), n = [y1 * z2 - z1 * y2, z1 * x2 - x1 * z2, x1 * y2 - y1 * x2], l = Math.hypot(...n); const ca = rgb(a), cb = rgb(b), cc = rgb(c); info.push({ c: [0, 1, 2].map(k => (P[a * 3 + k] + P[b * 3 + k] + P[c * 3 + k]) / 3), n: l > 1e-12 ? n.map(x => x / l) : [N[a * 3], N[a * 3 + 1], N[a * 3 + 2]], a: l / 2, col: [0, 1, 2].map(k => (ca[k] + cb[k] + cc[k]) / 3), m: m.m[a] }); }
  const g = rejilla(.2); const lejos = c => c[0] < -2.35, radio = c => lejos(c) ? 2.2 : (Math.abs(c[0]) > 1.9 || Math.abs(c[2]) > 2.1 || c[1] < .02 || c[1] > 2.55) ? .36 : .2;
  const dist = (q, t) => { const dx = q.c[0] - t.c[0], dy = q.c[1] - t.c[1], dz = q.c[2] - t.c[2], nn = q.n[0] * t.n[0] + q.n[1] * t.n[1] + q.n[2] * t.n[2], dc = Math.abs(q.col[0] - t.col[0]) + Math.abs(q.col[1] - t.col[1]) + Math.abs(q.col[2] - t.col[2]); return nn < .3 ? 1e9 : Math.hypot(dx, dy, dz) + (1 - nn) * .12 + dc * .1; };
  for (const i of orden) { const t = info[i], r = radio(t.c); let cerca = false; if (r > 1) { for (const q of parches) if (q.lejos && dist(q, t) < r) { cerca = true; break; } } else g.cerca(...t.c, r, j => { if (!cerca && dist(parches[j], t) < r) cerca = true; }); if (!cerca) { parches.push({ ...t, lejos: r > 1 }); if (r <= 1) g.mete(...t.c, parches.length - 1); } }
  const suma = parches.map(() => ({ c: [0, 0, 0], n: [0, 0, 0], col: [0, 0, 0], a: 0, tr: [] }));
  if (isMainThread) di('semillas', parches.length); for (let i = 0; i < nt; i++) { const t = info[i]; let mejor = 1e8, q = -1; if (lejos(t.c)) parches.forEach((p, j) => { if (p.lejos) { const d = dist(p, t); if (d < mejor) mejor = d, q = j; } }); else g.cerca(...t.c, .35, j => { const d = dist(parches[j], t); if (d < mejor) mejor = d, q = j; }); if (q < 0) continue; triParche[i] = q; const s = suma[q]; s.a += t.a; s.tr.push(i); for (let k = 0; k < 3; k++) { s.c[k] += t.c[k] * t.a; s.n[k] += t.n[k] * t.a; s.col[k] += t.col[k] * t.a; } }
  suma.forEach((s, j) => { const l = Math.hypot(...s.n) || 1, a = s.a || 1; Object.assign(parches[j], { c: s.c.map(x => x / a), n: s.n.map(x => x / l), col: s.col.map(x => x / a), a: s.a });
    // cuatro muestras repartidas por el parche: ahí se mira si le da la bombilla
    parches[j].mu = []; for (let k = 0; k < 4; k++) { let x = azar() * s.a, i = s.tr[0] ?? 0; for (const q of s.tr) if ((x -= info[q].a) <= 0) { i = q; break; } let u = azar(), v = azar(); if (u + v > 1) u = 1 - u, v = 1 - v; const [a, b, c] = [T[i * 3], T[i * 3 + 1], T[i * 3 + 2]]; const n = info[i].n; parches[j].mu.push([...[0, 1, 2].map(e => P[a * 3 + e] * (1 - u - v) + P[b * 3 + e] * u + P[c * 3 + e] * v + n[e] * .004), ...n]); } }); }
const nf = parches.length; if (isMainThread) di('repartidos');
// Grupos: lo mismo visto de lejos, en trozos de medio metro largo
const grupos = [], deGrupo = new Uint16Array(nf);
{ parches.forEach((p, i) => { let q = -1, mejor = 1e9; grupos.forEach((g, j) => { const nn = g.n[0] * p.n[0] + g.n[1] * p.n[1] + g.n[2] * p.n[2]; if (nn < .3) return; const d = Math.hypot(g.c[0] - p.c[0], g.c[1] - p.c[1], g.c[2] - p.c[2]) + (1 - nn) * .3; if (d < (p.lejos ? 4 : .75) && d < mejor) mejor = d, q = j; }); if (q < 0) q = grupos.push({ c: p.c, n: p.n }) - 1; deGrupo[i] = q; }); }
di(nf, 'parches', grupos.length, 'grupos');

// ── 2. Puntos que recogen los rebotes; cada vértice mezcla los tres más cercanos ──
const rec = [], vRec = new Uint16Array(nv * 3), vPeso = new Uint8Array(nv * 3);
{ const g = rejilla(.12), nn = (i, v) => rec[i].n[0] * N[v * 3] + rec[i].n[1] * N[v * 3 + 1] + rec[i].n[2] * N[v * 3 + 2], dd = (i, v) => Math.hypot(rec[i].c[0] - P[v * 3], rec[i].c[1] - P[v * 3 + 1], rec[i].c[2] - P[v * 3 + 2]);
  for (let v = 0; v < nv; v++) { const r = m.rec[v]; let hay = false; g.cerca(P[v * 3], P[v * 3 + 1], P[v * 3 + 2], Math.min(r, 1.2), i => { if (!hay && rec[i].z == m.pieza[v] && nn(i, v) > .8 && dd(i, v) < r) hay = true; }); if (!hay) { rec.push({ c: [P[v * 3], P[v * 3 + 1], P[v * 3 + 2]], n: [N[v * 3], N[v * 3 + 1], N[v * 3 + 2]], r, z: m.pieza[v] }); g.mete(...rec.at(-1).c, rec.length - 1); } }
  di(rec.length, 'puntos de recogida');
  globalThis.mezcla = () => { for (let v = 0; v < nv; v++) { const r = Math.min(m.rec[v], 1.2) * 1.9, l = []; g.cerca(P[v * 3], P[v * 3 + 1], P[v * 3 + 2], r, i => { if (rec[i].malo || rec[i].z != m.pieza[v]) return; const a = nn(i, v); if (a < .55) return; const d = dd(i, v), pl = Math.abs((rec[i].c[0] - P[v * 3]) * N[v * 3] + (rec[i].c[1] - P[v * 3 + 1]) * N[v * 3 + 1] + (rec[i].c[2] - P[v * 3 + 2]) * N[v * 3 + 2]); const w = Math.max(0, 1 - d / r) ** 2 * (a - .5) ** 2 / (1 + pl * 40) + 1e-6; l.push([w, i]); });
      if (!l.length) { let mejor = 1e9, q = 0; g.cerca(P[v * 3], P[v * 3 + 1], P[v * 3 + 2], .8, i => { if (rec[i].malo) return; const d = dd(i, v) + (1 - nn(i, v)) * .3; if (d < mejor) mejor = d, q = i; }); l.push([1, q]); }
      l.sort((a, b) => b[0] - a[0]); l.length = Math.min(3, l.length); const s = l.reduce((a, b) => a + b[0], 0); let resto = 255; l.forEach(([w, i], k) => { vRec[v * 3 + k] = i; const q = k == l.length - 1 ? resto : Math.round(w / s * 255); vPeso[v * 3 + k] = q; resto -= q; }); } }; }

// ── 3. Quién ve a quién ──
const base = n => { const s = n[2] >= 0 ? 1 : -1, a = -1 / (s + n[2]), b = n[0] * n[1] * a; return [[1 + s * n[0] * n[0] * a, s * b, -s * n[0]], [b, s + n[1] * n[1] * a, -n[1]]]; };
// Un punto justo en la arista de dos paredes ve la calle por la rendija: se mete un centímetro. Y desde dentro solo se sale por la ventana
const dentro = c => c[0] > -2.01 && c[0] < 2.01 && c[1] > -.01 && c[1] < 2.61 && c[2] > -2.21 && c[2] < 2.21, mete1 = c => dentro(c) ? [0, 1, 2].map(k => Math.max(CUARTO[0][k] + .01, Math.min(CUARTO[1][k] - .01, c[k]))) : c;
const porVentana = (c, d) => { if (d[0] >= 0) return false; const t = (-2 - c[0]) / d[0], y = c[1] + d[1] * t, z = c[2] + d[2] * t; return y > .9 && y < 2.2 && z > -.95 && z < .45; };
function mira(c, n, rayos) { const casa = dentro(c); c = mete1(c.map((x, k) => x + n[k] * .003)).map((x, k) => x - n[k] * .003); // reparte rayos con más peso de frente y apunta en qué parche dan
  const [u, v] = base(n), peso = new Map(), ja = c[0] * 91.7 + c[2] * 37.1 + 5000, jb = c[1] * 53.3 + c[2] * 71.9 + 5000; let malos = 0, corto = 0; const noche = [0, 0, 0];
  for (let i = 0; i < rayos; i++) { const a = ((i + .5) / rayos + ja) % 1, f = 2 * Math.PI * ((i * .6180339887 + jb) % 1), r = Math.sqrt(a), z = Math.sqrt(1 - a), x = r * Math.cos(f), y = r * Math.sin(f), d = [0, 1, 2].map(k => u[k] * x + v[k] * y + n[k] * z);
    const h = rayo(c[0] + n[0] * .003, c[1] + n[1] * .003, c[2] + n[2] * .003, ...d); if (casa && (!h || triParche[h.tri] >= 0 && parches[triParche[h.tri]].lejos) && !porVentana(c, d)) { malos++; continue; } if (!h) { const k = .6 + .5 * Math.max(0, d[1]); noche[0] += .35 * k; noche[1] += .5 * k; noche[2] += 1.0 * k; corto += 1; continue; } if (h.dorso) { malos++; continue; }
    corto += Math.min(1, h.t / .3); const q = triParche[h.tri]; if (q < 0) continue; if (parches[q].lejos && c[0] > -2.1) { noche[0] += .3; noche[1] += .33; noche[2] += .42; } const id = h.t > 1 || parches[q].lejos ? nf + deGrupo[q] : q; peso.set(id, (peso.get(id) || 0) + 1); }
  const bien = rayos - malos || 1; return { malo: malos > rayos * .45, ao: corto / bien, noche: noche.map(x => x / bien), l: [...peso].map(([i, w]) => [i, w / bien]) }; }
function comprime(filas) { // pesos en un byte, sin perder energía al redondear
  const ini = new Uint32Array(filas.length + 1), id = [], w = []; filas.forEach((f, i) => { let deuda = 0; f.l.sort((a, b) => a[0] - b[0]); for (const [q, x] of f.l) { const y = Math.sqrt(x) * 255, k = Math.min(255, Math.round(Math.sqrt(Math.max(0, x + deuda)) * 255)); deuda += x - (k / 255) ** 2; if (k > 0) { id.push(q); w.push(k); } } ini[i + 1] = id.length; }); return { ini, id: new Uint16Array(id), w: new Uint8Array(w) }; }
const mideAo = (v, n) => { const nn = [N[v * 3], N[v * 3 + 1], N[v * 3 + 2]], c = [P[v * 3] + nn[0] * .003, P[v * 3 + 1] + nn[1] * .003, P[v * 3 + 2] + nn[2] * .003]; if (c[0] < -2.35) return -1; const [a, b] = base(nn); let s = 0; const ja = c[0] * 91.7 + c[2] * 37.1 + 5000, jb = c[1] * 53.3 + c[2] * 71.9 + 5000; for (let i = 0; i < n; i++) { const q = ((i + .5) / n + ja) % 1, f = 2 * Math.PI * ((i * .618034 + jb) % 1), r = Math.sqrt(q), z = Math.sqrt(1 - q), x = r * Math.cos(f), y = r * Math.sin(f), h = rayo(...c, a[0] * x + b[0] * y + nn[0] * z, a[1] * x + b[1] * y + nn[1] * z, a[2] * x + b[2] * y + nn[2] * z, .2); s += h ? h.dorso ? .3 : h.t / .2 : 1; } return s / n; };
const unParche = p => { let s = null; for (const q of [p.mu[0], p.mu[1]]) { const r = mira(q.slice(0, 3), q.slice(3), Math.min(256, RAYOS)); if (!s) s = r; else { const mm = new Map(s.l.map(([i, w]) => [i, w / 2])); for (const [i, w] of r.l) mm.set(i, (mm.get(i) || 0) + w / 2); s = { l: [...mm], noche: s.noche.map((x, k) => (x + r.noche[k]) / 2) }; } } return s; };
const unaRec = p => mira(p.c, p.n, p.r > 1 ? 64 : RAYOS), NAO = Math.max(4, Math.min(32, RAYOS / 16 | 0));
// Los rayos van en dos hilos: cada uno repite lo de arriba (sale igual, la semilla es fija) y hace la mitad
const mitad = h => ({ fp: parches.map((p, i) => i % 2 == h ? unParche(p) : null), fr: rec.map((p, i) => i % 2 == h ? unaRec(p) : null), ao: Float32Array.from({ length: nv }, (_, v) => v % 2 == h ? mideAo(v, NAO) : 0) });
if (!isMainThread) { parentPort.postMessage(mitad(1)); process.exit(0); }
const otra = new Promise((ok, mal) => { const w = new Worker(new URL(import.meta.url), { argv: process.argv.slice(2), stdout: true }); w.on('message', ok); w.on('error', mal); }), A = mitad(0), Bm = await otra, fp = A.fp.map((x, i) => x || Bm.fp[i]), fr = A.fr.map((x, i) => x || Bm.fr[i]), aoV = A.ao.map((x, v) => v % 2 ? Bm.ao[v] : x); fr.forEach((r, i) => { rec[i].malo = r.malo; rec[i].ao = r.ao; }); di('recogidas miradas,', rec.filter(r => r.malo).length, 'dentro de algo'); mezcla();
const LP = comprime(fp), LR = comprime(fr.map(f => f.malo ? { l: [] } : f)); di(LP.id.length, '+', LR.id.length, 'enlaces');

// ── 4. La noche: lo que entra por la ventana, con todos sus rebotes ya sumados ──
const noche = new Uint8Array(nv * 3);
{ let L = parches.map(p => [0, 0, 0]); const suma = f => { const s = f.noche.slice(); for (const [i, w] of f.l) { const q = i < nf ? L[i] : G[i - nf]; for (let k = 0; k < 3; k++) s[k] += w * q[k]; } return s; }; let G;
  const agrupa = () => { G = grupos.map(() => [0, 0, 0, 0]); parches.forEach((p, i) => { const g = G[deGrupo[i]]; for (let k = 0; k < 3; k++) g[k] += L[i][k] * p.a; g[3] += p.a; }); G = G.map(g => g.map(x => x / (g[3] || 1))); };
  for (let r = 0; r < 7; r++) { agrupa(); L = fp.map((f, i) => parches[i].lejos ? [0, 0, 0] : suma(f).map((x, k) => x * parches[i].col[k])); } agrupa();
  const R = fr.map((f, i) => f.malo ? [0, 0, 0] : suma(f)); for (let v = 0; v < nv; v++) for (let k = 0; k < 3; k++) { let s = 0; for (let e = 0; e < 3; e++) s += R[vRec[v * 3 + e]][k] * vPeso[v * 3 + e] / 255; if (Number.isNaN(s)) throw Error('Hay un hueco en las cuentas de la noche'); noche[v * 3 + k] = Math.min(255, Math.sqrt(s) * 255); } }
// ── 5. El rincón de cada vértice: cuánto le tapa lo que tiene a menos de 20 cm, comparado con lo que ya sabe su punto de recogida ──
const ao = new Uint8Array(nv);
for (let v = 0; v < nv; v++) { if (aoV[v] < 0) { ao[v] = 200; continue; } let g = 0; for (let e = 0; e < 3; e++) g += rec[vRec[v * 3 + e]].ao * vPeso[v * 3 + e] / 255; ao[v] = Math.max(20, Math.min(255, 200 * Math.min(1.25, (aoV[v] + .02) / (Math.min(1, g) + .02)))); }
di('rincones');

// ── 6. A un solo fichero: cabecera JSON y detrás los números ──
const tablas = {}, trozos = []; let largo = 0; const mete = (k, a) => { const pad = (4 - largo % 4) % 4; if (pad) { trozos.push(new Uint8Array(pad)); largo += pad; } tablas[k] = [a.constructor.name, largo, a.length]; trozos.push(new Uint8Array(a.buffer, a.byteOffset, a.byteLength)); largo += a.byteLength; };
const cuant = (pts, k) => { const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (let i = 0; i < pts.length; i++) { lo[i % 3] = Math.min(lo[i % 3], pts[i]); hi[i % 3] = Math.max(hi[i % 3], pts[i]); } return { lo, hi }; };
const caja = { lo: [-10, -2, -10], es: [14, 11, 20] }; // la calle entera cabe aquí: 16 bits dan menos de medio milímetro
const p16 = new Uint16Array(nv * 3); for (let i = 0; i < nv * 3; i++) p16[i] = Math.round(Math.max(0, Math.min(1, (P[i] - caja.lo[i % 3]) / caja.es[i % 3])) * 65535);
mete('pos', p16); mete('nor', Int8Array.from(N, x => Math.round(x * 127))); mete('col', Uint8Array.from(m.c, x => Math.round(Math.max(0, Math.min(1, x)) * 255))); mete('mat', Uint8Array.from(m.m)); mete('uv', Uint16Array.from(m.uv, x => Math.round(Math.max(0, Math.min(1, x)) * 65535))); mete('noche', noche); mete('ao', ao); mete('rec', vRec); mete('peso', vPeso);
mete('tri', T); const f32 = a => Float32Array.from(a.flat(2));
mete('fPos', f32(parches.map(p => p.c))); mete('fCol', f32(parches.map(p => p.col))); mete('fArea', f32(parches.map(p => p.a))); mete('fMu', f32(parches.map(p => p.mu))); mete('fGrupo', deGrupo); mete('gPos', f32(grupos.map((g, j) => { const s = [0, 0, 0, 0]; parches.forEach((p, i) => { if (deGrupo[i] == j) { for (let k = 0; k < 3; k++) s[k] += p.c[k] * p.a; s[3] += p.a; } }); return s.slice(0, 3).map(x => x / (s[3] || 1)); }))); mete('rPos', f32(rec.map(r => r.c)));
mete('lpIni', LP.ini); mete('lpId', LP.id); mete('lpW', LP.w); mete('lrIni', LR.ini); mete('lrId', LR.id); mete('lrW', LR.w);
if (m.extra) for (const [k, a] of Object.entries(m.extra)) mete(k, a);
const trozos2 = m.trozos.map((t, i) => { const a = m.trozos[i + 1]?.de ?? m.t.length, lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (let q = t.de; q < a; q++) for (let k = 0; k < 3; k++) { const x = P[T[q] * 3 + k]; lo[k] = Math.min(lo[k], x); hi[k] = Math.max(hi[k], x); } return { nombre: t.nombre, de: t.de, n: a - t.de, lo, hi }; });
const cab = Buffer.from(JSON.stringify({ trozos: trozos2, tablas, caja, nv, nt, nf, ng: grupos.length, nr: rec.length, partes: m.partes, bombilla: BOMBILLA, cuarto: CUARTO, espejo: ESPEJO, farola: FAROLA, calle: CALLE, zona: ZONA, mat: MAT, sitios: m.sitios || {} })), tam = Buffer.alloc(8); tam.writeUInt32LE(cab.length, 0); const relleno = Buffer.alloc((4 - (8 + cab.length) % 4) % 4), todo = Buffer.concat([tam, cab, relleno, ...trozos.map(t => Buffer.from(t.buffer, t.byteOffset, t.byteLength))]), z = gzipSync(todo, { level: 9 });
writeFileSync(new URL('../datos/cuarto.bin', import.meta.url), z); di('cuarto.bin', (todo.length / 1e6).toFixed(2), 'MB,', (z.length / 1e6).toFixed(2), 'comprimido');
