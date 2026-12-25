// La red de trazos que sigue creciendo desde la quinta jugada: node herramientas/red.mjs → datos/red.bin
// Vive en coordenadas (ángulo, logaritmo del radio) y se repite sin costura: tres veces en la vuelta y cada LADO hacia fuera, corrida CORRE.
// Crece como una raíz: se elige un punto al azar, se busca la rama más cercana que venga de dentro y se alarga un poco hacia él.
// Al final se entintan uno a uno los huecos que quedan: el negro es trazo sobre trazo y no deja papel.
import { writeFileSync } from 'fs';
import { LADO, CORRE, grosor, HIJAS } from '../js/red.js';
let s = 77; const azar = () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const mod = (a) => ((a % LADO) + LADO) % LADO, corto = (a) => a - LADO * Math.round(a / LADO);
const X = [], Y = [], P = [], C = 16, G = LADO / C, celda = Array.from({ length: G * G }, () => []);
const tinta = new Uint8Array(LADO * LADO);
const dobla = (x, y) => { const v = Math.floor(y / LADO); return [mod(x - v * CORRE), y - v * LADO]; };
/** De a hasta b por el camino corto. */
const resta = (bx, by, ax, ay) => { const v = Math.round((by - ay) / LADO); return [corto(bx - v * CORRE - ax), by - v * LADO - ay]; };
function pinta(ax, ay, dx, dy, w) {
  const h = w / 2, x0 = Math.floor(Math.min(0, dx) + ax - h), x1 = Math.ceil(Math.max(0, dx) + ax + h), y0 = Math.floor(Math.min(0, dy) + ay - h), y1 = Math.ceil(Math.max(0, dy) + ay + h), l2 = dx * dx + dy * dy || 1;
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { const px = x + 0.5 - ax, py = y + 0.5 - ay, k = Math.max(0, Math.min(1, (px * dx + py * dy) / l2)); if (Math.hypot(px - k * dx, py - k * dy) < h - 0.05) { const [u, v] = dobla(x + 0.5, y + 0.5); tinta[(v | 0) * LADO + (u | 0)] = 1; } }
}
function nuevo(x, y, p) { [x, y] = dobla(x, y); x = Math.min(LADO - 1 / 16, Math.round(x * 16) / 16); y = Math.min(LADO - 1 / 16, Math.round(y * 16) / 16); const i = X.length; X.push(x); Y.push(y); P.push(p); celda[(y / C | 0) * G + (x / C | 0)].push(i); if (p !== i) { const [dx, dy] = resta(x, y, X[p], Y[p]); pinta(X[p], Y[p], dx, dy, grosor(i)); } return i; }
function cerca(x, y, sesgo) {   // la rama más cercana, con preferencia por las que quedan hacia dentro
  let m = -1, mc = 1e9, md; for (let r = 0; r < G / 2; r++) {
    if ((r - 1) * C > mc) break;
    for (let b = -r; b <= r; b++) for (let a = -r; a <= r; a++) { if (Math.max(Math.abs(a), Math.abs(b)) !== r) continue; const [u, v] = dobla(x + a * C, y + b * C);
      for (const i of celda[(v / C | 0) * G + (u / C | 0)]) { const [dx, dy] = resta(x, y, X[i], Y[i]), d = Math.hypot(dx, dy), c = d * (1 + sesgo * (1 - dy / (d || 1))); if (c < mc) { mc = c; m = i; md = [dx, dy, d]; } } }
  } return [m, md];
}
// Ramas madre: suben sin fin y al dar la vuelta enlazan con la vecina
const MADRES = 8, sep = LADO / MADRES, PASO = 10;
for (let i = 0; i < MADRES; i++) {
  const f = [1, 2, 3, 5, 8].map((k) => [k, (azar() - 0.5) * sep * 1.5 / k ** 0.8]), n = Math.round(LADO / PASO); let p = -1;
  for (let q = 0; q <= n; q++) { const y = q / n * LADO, a = q / n * Math.PI, x = (i + 0.5) * sep + f.reduce((t, [k, A]) => t + A * Math.sin(k * a) * Math.sin(a), 0); p = nuevo(x, y - (q === n ? 0.01 : 0), p < 0 ? X.length : p); }
}
if (X.length !== 1648) throw new Error('madres: ' + X.length);
// Ramas largas que se abren de otra y se pierden hacia fuera: son las que dan la figura de delta y no de radios
const libre = (x, y, r, propia) => { const c = Math.ceil(r / C); for (let b = -c; b <= c; b++) for (let a = -c; a <= c; a++) { const [u, v] = dobla(x + a * C, y + b * C); for (const i of celda[(v / C | 0) * G + (u / C | 0)]) if (!propia.has(i) && Math.hypot(...resta(x, y, X[i], Y[i])) < r) return false; } return true; };
while (X.length < HIJAS) {
  const de = azar() * X.length | 0, lado = azar() < 0.5 ? -1 : 1, largo = 60 + 620 * azar() ** 2 * (1 - X.length / HIJAS * 0.7), propia = new Set([de]); let g = lado * (0.5 + azar() * 0.5), x = X[de], y = Y[de], p = de, giro = 0;
  for (let i = de, k = 0; k < 4; k++) { i = P[i]; propia.add(i); } for (const i of [...propia]) for (let k = 1; k < 5; k++) if (P[i + k] === i + k - 1) propia.add(i + k);
  for (let l = 0; l < largo && X.length < HIJAS; l += PASO) { giro = giro * 0.8 + (azar() - 0.5) * 0.16; g = g * 0.965 + giro; x += Math.sin(g) * PASO; y += Math.cos(g) * PASO; if (l > 20 && !libre(x, y, 13, propia)) break; p = nuevo(x, y, p); [x, y] = [X[p], Y[p]]; propia.add(p); }
}
const TOPE = 74000; let fallos = 0;
while (X.length < TOPE && fallos < 4e6) { const x = azar() * LADO, y = azar() * LADO, [i, [dx, dy, d]] = cerca(x, y, 0.9); if (d < 3.5) { fallos++; continue; } const l = Math.min(d, PASO) / d, g = (azar() - 0.5) * 0.5, c = Math.cos(g), v = Math.sin(g); nuevo(X[i] + (dx * c - dy * v) * l, Y[i] + (dx * v + dy * c) * l, i); }
const vacio = () => { let n = 0; for (const t of tinta) n += !t; return n; }; console.log('ramas', X.length, 'papel sin tinta', (vacio() / LADO / LADO * 100).toFixed(1) + ' %');
const orden = Uint32Array.from({ length: LADO * LADO }, (_, i) => i); for (let i = orden.length - 1; i > 0; i--) { const j = azar() * (i + 1) | 0, t = orden[i]; orden[i] = orden[j]; orden[j] = t; }
for (const o of orden) if (!tinta[o]) { const x = o % LADO + 0.5, y = (o / LADO | 0) + 0.5, [i, [dx, dy, d]] = cerca(x, y, 0.3), l = (d + 5) / d; nuevo(X[i] + dx * l, Y[i] + dy * l, i); if (!tinta[o]) throw new Error('hueco sin cubrir'); }
console.log('trazos', X.length, 'huecos', vacio());
const n = X.length, b = Buffer.alloc(4 + n * 7); b.writeUInt32LE(n, 0); for (let i = 0; i < n; i++) { b.writeUInt16LE(X[i] * 16, 4 + i * 2); b.writeUInt16LE(Y[i] * 16, 4 + n * 2 + i * 2); b.writeUIntLE(P[i], 4 + n * 4 + i * 3, 3); }
writeFileSync(new URL('../datos/red.bin', import.meta.url), b); console.log('bytes', b.length);
