// Hace todas las formas y las guarda en datos/modelos.bin. A lo quieto le calcula además la luz de cada vértice: lámpara, claridad del vestíbulo y rincones.
// Hay que repetirlo al cambiar js/medidas.js, js/cuerpo.js o cualquier cosa del taller.
//   node --import ./objetos-perdidos/taller/three.mjs objetos-perdidos/taller/hornear.mjs
import fs from 'node:fs';
import { puesto, vestibulo, TAPAN } from './sala.mjs'; import { guante } from './guante.mjs'; import { COSAS } from './cosas.mjs'; import { GENTE } from './gente.mjs'; import { ATRIBUTOS, alinea } from '../js/mallas.js'; import { FIJOS, LAMPARA, HUECO, PARED } from '../js/medidas.js';
const CAJAS = [...FIJOS, ...TAPAN].map((f) => ({ ...f, co: Math.cos(f.yaw), se: Math.sin(f.yaw) })), lim = (x) => Math.min(1, Math.max(0, x));
/** ¿Hay algo entre a y a + d·t, con t de 0 a 1? */
function tapa(ax, ay, az, dx, dy, dz) {
  for (const f of CAJAS) { let a = 0, b = 1; const px = ax - f.c[0], py = ay - f.c[1], pz = az - f.c[2], P = [px * f.co - pz * f.se, py, px * f.se + pz * f.co], D = [dx * f.co - dz * f.se, dy, dx * f.se + dz * f.co]; let si = true; for (let k = 0; k < 3 && si; k++) { const h = f.h[k] - 0.0015; if (Math.abs(D[k]) < 1e-9) { if (Math.abs(P[k]) > h) si = false; continue; } let u = (-h - P[k]) / D[k], w = (h - P[k]) / D[k]; if (u > w) [u, w] = [w, u]; a = Math.max(a, u); b = Math.min(b, w); if (a > b) si = false; } if (si && b > 0) return true; } return false;
}
let sem = 7; const azar = () => { sem = (Math.imul(sem, 1664525) + 1013904223) >>> 0; return sem / 4294967296; };
const LAMP = Array.from({ length: 10 }, (_, i) => [LAMPARA[0] + 0.05 * Math.cos(i * 2.4) * Math.sqrt((i + 0.5) / 10), LAMPARA[1] - 0.02, LAMPARA[2] + 0.05 * Math.sin(i * 2.4) * Math.sqrt((i + 0.5) / 10)]);
const VANO = Array.from({ length: 24 }, (_, i) => [(((i % 6) + 0.5) / 3 - 1) * HUECO.x * 0.95, HUECO.y0 + (HUECO.y1 - HUECO.y0) * (Math.floor(i / 6) + 0.5) / 4, PARED - 0.05]), VENT = Array.from({ length: 27 }, (_, i) => [(Math.floor(i / 9) - 1) * 4.6 + ((i % 3) - 1), 1.3 + Math.floor((i % 9) / 3) * 1.3, -9.4]);
const DIRS = Array.from({ length: 56 }, (_, i) => { const u = (i + 0.5) / 56, a = i * 2.39996, r = Math.sqrt(u); return [r * Math.cos(a), r * Math.sin(a), Math.sqrt(1 - u)]; });
const salen = []; for (const [nombre, o, dentro, lejos] of [['puesto', puesto(), true, 0.7], ['vestibulo', vestibulo(), false, 2.2]]) {
  const g = o.geometria(), P = g.attributes.position.array, N = g.attributes.normal.array, n = P.length / 3, L = new Uint8Array(n * 3), visto = new Map(); let t = performance.now();
  for (let i = 0; i < n; i++) {
    const nx = N[i * 3], ny = N[i * 3 + 1], nz = N[i * 3 + 2], k = [P[i * 3], P[i * 3 + 1], P[i * 3 + 2], nx, ny, nz].map((x) => x.toFixed(3)).join(); if (visto.has(k)) { const j = visto.get(k); L.copyWithin(i * 3, j * 3, j * 3 + 3); continue; } visto.set(k, i);
    const x = P[i * 3] + nx * 0.004, y = P[i * 3 + 1] + ny * 0.004, z = P[i * 3 + 2] + nz * 0.004; let lam = 0, hall = 0, ao = 0;
    if (dentro || z > -4) for (const l of LAMP) { const dx = l[0] - x, dy = l[1] - y, dz = l[2] - z, d2 = dx * dx + dy * dy + dz * dz, c = (dx * nx + dy * ny + dz * nz) / Math.sqrt(d2); if (c > 0 && dy > -0.02 && !tapa(x, y, z, dx, dy, dz)) lam += c / (0.30 + d2) / 10; }
    if (dentro) { for (const l of VANO) { const dx = l[0] - x, dy = l[1] - y, dz = l[2] - z, d2 = dx * dx + dy * dy + dz * dz, d = Math.sqrt(d2), c = (dx * nx + dy * ny + dz * nz) / d; if (c > 0 && z > PARED - 0.04 && !tapa(x, y, z, dx, dy, dz)) hall += c * Math.abs(dz) / d / (0.05 + d2) * 0.9 / 24; } if (z < PARED - 0.03) hall = 0.35 + 0.35 * Math.max(0, ny); }
    else for (const l of VENT) { const dx = l[0] - x, dy = l[1] - y, dz = l[2] - z, d2 = dx * dx + dy * dy + dz * dz, d = Math.sqrt(d2), c = (dx * nx + dy * ny + dz * nz) / d; if (c > 0 && !tapa(x, y, z, dx, dy, dz)) hall += c * (0.3 + 0.7 * Math.abs(dz) / d) * 14 / (6 + d2) / 27; }
    const s = Math.abs(ny) > 0.9 ? [1, 0, 0] : [0, 1, 0], tx = [s[1] * nz - s[2] * ny, s[2] * nx - s[0] * nz, s[0] * ny - s[1] * nx], tl = Math.hypot(...tx) || 1, ux = tx.map((e) => e / tl), vx = [ny * ux[2] - nz * ux[1], nz * ux[0] - nx * ux[2], nx * ux[1] - ny * ux[0]], gi = azar() * 6.283, cg = Math.cos(gi), sg = Math.sin(gi);
    for (const d of DIRS) { const a = d[0] * cg - d[1] * sg, b = d[0] * sg + d[1] * cg, D = [0, 1, 2].map((q) => (ux[q] * a + vx[q] * b + [nx, ny, nz][q] * d[2]) * lejos); if (!tapa(x, y, z, ...D)) ao += 1 / DIRS.length; }
    const oc = 0.15 + 0.85 * ao; L[i * 3] = 255 * lim((lam * 0.92 + 0.05 * ao) / 2 * 1.0); L[i * 3 + 1] = 255 * lim(hall * (dentro ? 1 : oc) + (dentro ? 0.03 * ao : 0)); L[i * 3 + 2] = 255 * lim(oc);
  }
  console.log(nombre, n, 'vértices,', g.index.count / 3, 'triángulos,', ((performance.now() - t) / 1000).toFixed(1), 's'); g.deleteAttribute('aX'); salen.push([nombre, g, L]);
}
{ const { o, inv } = guante(); salen.push(['guante', o.geometria(), null, { inv: inv.map((m) => m.elements.map((x) => +x.toFixed(6))) }]); }
for (const [k, f] of Object.entries(COSAS)) salen.push([k, f().geometria()]); for (const [k, f] of Object.entries(GENTE)) salen.push(['gente_' + k, f().geometria()]);
/** Junta los vértices iguales. */
function suelda(g) {
  const A = Object.entries(g.attributes), n = g.attributes.position.count, visto = new Map(), va = new Uint32Array(n), queda = []; for (let i = 0; i < n; i++) { let k = ''; for (const [nombre, a] of A) for (let j = 0; j < a.itemSize; j++) k += Math.round(a.array[i * a.itemSize + j] * (nombre === 'normal' ? 60 : nombre === 'position' ? 40000 : 1000)) + ','; if (!visto.has(k)) { visto.set(k, queda.length); queda.push(i); } va[i] = visto.get(k); }
  const s = {}; for (const [nombre, a] of A) { const w = a.itemSize, t = new Float32Array(queda.length * w); queda.forEach((i, q) => { for (let j = 0; j < w; j++) t[q * w + j] = a.array[i * w + j]; }); s[nombre] = t; } const I = []; const x = g.index.array; for (let i = 0; i < x.length; i += 3) { const a = va[x[i]], b = va[x[i + 1]], c = va[x[i + 2]]; if (a !== b && b !== c && a !== c) I.push(a, b, c); } return { s, I, n: queda.length };
}
const cab = {}, trozos = []; let tris = 0; for (const [k, g, L, extra] of salen) {
  const w = L ? { s: Object.fromEntries(Object.entries(g.attributes).map(([a, b]) => [a, b.array])), I: Array.from(g.index.array), n: g.attributes.position.count } : suelda(g), P = w.s.position, lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (let i = 0; i < P.length; i++) { lo[i % 3] = Math.min(lo[i % 3], P[i]); hi[i % 3] = Math.max(hi[i % 3], P[i]); } const tam = hi.map((h, i) => Math.max(1e-6, h - lo[i]));
  cab[k] = { n: w.n, m: w.I.length, lo: lo.map((x) => +x.toFixed(6)), tam: tam.map((x) => +x.toFixed(6)), x: !!w.s.aX, luz: !!L, extra }; const D = { position: Uint16Array.from(P, (v, i) => Math.round((v - lo[i % 3]) / tam[i % 3] * 65535)), normal: Int8Array.from(w.s.normal, (v) => Math.round(v * 127)), aCol: Uint8Array.from(w.s.aCol, (v, i) => Math.round(255 * lim(i % 4 === 3 ? v / 3 : Math.sqrt(v)))), aDe: Uint8Array.from(w.s.aDe), aLuz: L, aX: w.s.aX && Int16Array.from(w.s.aX, (v) => Math.round(v * 2000)) }; for (const [a] of ATRIBUTOS) if (D[a]) trozos.push(D[a]); trozos.push(w.n > 65535 ? Uint32Array.from(w.I) : Uint16Array.from(w.I)); tris += w.I.length / 3; if (process.argv.includes('-v')) console.log(k.padEnd(20), w.n, w.I.length / 3);
}
const txt = Buffer.from(JSON.stringify(cab)), partes = [Buffer.from(new Uint32Array([txt.length]).buffer), txt, Buffer.alloc(alinea(4 + txt.length) - 4 - txt.length)]; for (const t of trozos) { const b = Buffer.from(t.buffer, t.byteOffset, t.byteLength); partes.push(b, Buffer.alloc(alinea(b.length) - b.length)); } const todo = Buffer.concat(partes); fs.writeFileSync(new URL('../datos/modelos.bin', import.meta.url), todo); console.log('datos/modelos.bin', (todo.length / 1e6).toFixed(2), 'MB,', salen.length, 'mallas,', tris, 'triángulos');
