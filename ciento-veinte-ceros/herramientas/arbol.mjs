// Calcula el árbol de las cuatro primeras jugadas y su dibujo: node herramientas/arbol.mjs → datos/arbol.bin
// Cada partida recibe un punto del disco; las regiones se parten por su lado más largo, con el corte ondulado, y cada nodo se pone
// en la orilla de su región que mira al padre. De ahí sale el aire de delta: la forma la ponen los recuentos, no un ruido.
import { writeFileSync } from 'fs';
import { Chess, jugadas } from '../js/partidas.js';
const hijos = [[], [], [], []], j = new Chess();
(function baja(k) { const l = jugadas(j); hijos[k].push(l.length); if (k < 3) for (const m of l) { j.move(m); baja(k + 1); j.undo(); } })(0);
const suma = (a) => a.reduce((x, y) => x + y, 0), N = hijos.map(suma); console.log('partidas por nivel', N);

let s = 20260; const azar = () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const T = N[3], X = new Float64Array(T), Y = new Float64Array(T);
const orilla = (a) => 0.9 + 0.045 * Math.sin(3 * a + 1) + 0.03 * Math.sin(5 * a + 4) + 0.022 * Math.sin(11 * a);
for (let i = 0; i < T; i++) { const a = i * 2.399963229728653, r = Math.sqrt((i + 0.5) / T) * orilla(a), d = 0.55 / Math.sqrt(T); X[i] = r * Math.cos(a) + (azar() - 0.5) * 2 * d; Y[i] = r * Math.sin(a) + (azar() - 0.5) * 2 * d; }
const onda = (x, y, f) => Math.sin(x * f + 1.7 * Math.sin(y * f * 0.8 + 1)) + 0.5 * Math.sin(y * f * 2.3 + x * f * 1.1);

const pos = N.map((n) => new Float64Array(n * 2)), cuenta = N.map(() => 0);
const hojas = [0, 1, 2, 3].map((k) => new Array(k ? N[k - 1] : 1)); hojas[3] = hijos[3];
for (let k = 2; k >= 0; k--) { let q = 0; hojas[k] = hijos[k].map((h) => { let t = 0; while (h--) t += hojas[k + 1][q++]; return t; }); }
function parte(pts, pesos, ini, fin, sale) {
  if (fin - ini === 1) { sale[ini] = pts; return; }
  const tot = suma(pesos.slice(ini, fin)); let m = ini, a = 0; while (m < fin - 1 && (m === ini || a + pesos[m] / 2 < tot / 2)) a += pesos[m++];
  let mx = 0, my = 0; for (const p of pts) { mx += X[p]; my += Y[p]; } mx /= pts.length; my /= pts.length;
  let xx = 0, xy = 0, yy = 0; for (const p of pts) { const x = X[p] - mx, y = Y[p] - my; xx += x * x; xy += x * y; yy += y * y; }
  const g = 0.5 * Math.atan2(2 * xy, xx - yy) + (azar() - 0.5) * 0.7, c = Math.cos(g), v = Math.sin(g), R = Math.sqrt((xx + yy) / pts.length) || 1e-3, f = 2.2 / R, clave = new Map();
  for (const p of pts) clave.set(p, (X[p] - mx) * c + (Y[p] - my) * v + R * 0.13 * onda(X[p], Y[p], f));
  pts.sort((p, q) => clave.get(p) - clave.get(q)); const izq = pts.slice(0, a), der = pts.slice(a); parte(izq, pesos, ini, m, sale); parte(der, pesos, m, fin, sale);
}
const base = [0, 0, 0, 0];
function reparte(k, pts, ex, ey) {   // nodo del nivel k (0 = raíz) situado en e, con sus puntos
  const i = base[k]++, nh = hijos[k][i];
  if (k === 3) { // las hojas, por ángulo, encogidas hacia el nodo para que quede papel entre regiones
    const mx = suma(pts.map((p) => X[p])) / pts.length, my = suma(pts.map((p) => Y[p])) / pts.length;
    for (const p of pts) { const q = cuenta[3]++; pos[3][q * 2] = mx + (X[p] - mx) * 0.9; pos[3][q * 2 + 1] = my + (Y[p] - my) * 0.9; } return;
  }
  const pesos = []; for (let q = 0, b = base[k + 1]; q < nh; q++) pesos.push(hojas[k + 1][b + q]);
  const sale = []; parte(pts, pesos, 0, nh, sale);
  for (const r of sale) {
    let mx = 0, my = 0; for (const p of r) { mx += X[p]; my += Y[p]; } mx /= r.length; my /= r.length;
    const e = [0, 0.94, 0.95][k] || 0.965; for (const p of r) { X[p] = mx + (X[p] - mx) * e; Y[p] = my + (Y[p] - my) * e; }
    let R = 0; for (const p of r) R += Math.hypot(X[p] - mx, Y[p] - my); R /= r.length;
    const d = Math.hypot(ex - mx, ey - my) || 1, f = Math.min(d * 0.6, R * 0.95), cx = mx + (ex - mx) / d * f, cy = my + (ey - my) / d * f, q = cuenta[k]++;
    pos[k][q * 2] = cx; pos[k][q * 2 + 1] = cy; reparte(k + 1, r, cx, cy);
  }
}
reparte(0, Array.from({ length: T }, (_, i) => i), 0, 0); console.log('colocados', cuenta);
// Formato: hijos por nodo de los niveles 0..3 (uint8, 1 + 20 + 400 + 8902) + un byte de relleno, y posiciones int16 de los niveles 1..4
const nh = suma(hijos.map((h) => h.length)), cab = nh + (nh % 2), b = new ArrayBuffer(cab + suma(N) * 4), u8 = new Uint8Array(b), i16 = new Int16Array(b, cab);
let o = 0; for (const h of hijos) for (const v of h) u8[o++] = v; o = 0; let max = 0;
for (const p of pos) for (const v of p) { max = Math.max(max, Math.abs(v)); i16[o++] = Math.round(v * 32000); }
writeFileSync(new URL('../datos/arbol.bin', import.meta.url), u8); console.log('bytes', b.byteLength, 'radio máx', max.toFixed(3));
