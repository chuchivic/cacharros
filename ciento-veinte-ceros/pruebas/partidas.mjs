// Recuentos, datos y cifras, sin navegador: node pruebas/partidas.mjs
import { readFileSync } from 'fs';
import { Chess, jugadas, uci, sitio } from '../js/partidas.js';
import { vista, punto, estrellas, FRASES, JUEGO, TOTAL, NEGRO, VUELVE, LLEGA } from '../js/guion.js';
import { leeRed, LADO, CORRE } from '../js/red.js';
let mal = 0; const ok = (c, t) => { console.log(c ? 'bien ' : 'MAL  ', t); if (!c) { mal++; process.exitCode = 1; } };
const lee = (f) => { const b = readFileSync(new URL('../datos/' + f, import.meta.url)); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length); };
const N = [0, 0, 0, 0], hijos = [[], [], [], []], j = new Chess(), mates = []; let mia = -1; const MIA = 'e2e4 e7e5 g1f3 b8c6', linea = [];
(function baja(k) { const l = jugadas(j); hijos[k].push(l.length); for (const m of l) { linea[k] = uci(m); if (k === 3) { if (linea.join(' ') === MIA) mia = N[3]; if (m.san.endsWith('#')) mates.push(linea.join(' ')); } N[k]++; if (k < 3) { j.move(m); baja(k + 1); j.undo(); } } })(0);
ok(N.join() === '20,400,8902,197281', 'chess.js cuenta ' + N.join(', '));
const buf = lee('arbol.bin'), u8 = new Uint8Array(buf, 0, 9323); ok(hijos.flat().every((v, i) => u8[i] === v), 'datos/arbol.bin guarda esos mismos recuentos, nodo a nodo'); ok(buf.byteLength === 9324 + 206603 * 4, 'y una posición para cada una de las 206.603 ramas');
let o = 0; const H = [1, 20, 400, 8902].map((n) => u8.subarray(o, o += n)); ok(sitio(H, MIA.split(' ')).indices[3] === mia, `el número de la partida sale igual contando a mano: ${mia + 1}`); ok(mates.length === 8, `${mates.length} de las 197.281 ya acaban en mate`);
// Órdenes de magnitud de las frases. Los recuentos de 12 a 15 jugadas son los de OEIS A048987
const P = { 12: 62854969236701747n, 13: 1981066775000396239n, 14: 61885021521585529237n, 15: 2015099950053364471960n }, BB = 13.8e9 * 365.25 * 86400, ARENA = 7.5e18, ARENA2 = 4e20;
ok(Number(P[12]) < BB && Number(P[13]) > BB, `segundos desde el Big Bang (${BB.toExponential(2)}): se pasan con 13`); ok(Number(P[15]) > ARENA2 && Number(P[15]) > ARENA && Number(P[14]) < ARENA2, 'granos de arena: con 15 se pasa de las dos estimaciones (7,5e18 y 4e20), con 14 no');
ok(Math.ceil(80 / 1.5) - 1 === 53, `átomos (1e80) al ritmo de Shannon, mil por cada par de jugadas: ${(80 / 1.5).toFixed(1)} jugadas`); ok(Math.abs(1e120 / (1e80 * 1e12 * BB) / 2.3e10 - 1) < 0.02, `una de cada ${(1e120 / (1e80 * 1e12 * BB)).toExponential(2)}`);
// El zoom: nunca se para en seco ni da la vuelta
for (const [n, e] of [['vertical', 2.46], ['horizontal', 1.95]]) { let a = 1e9, f = -9, bien = true, salto = 0; for (let t = 0; t <= NEGRO; t += 0.002) { const v = vista(t, e); if (v.aumento > a + 1e-12 || v.frente < f - 1e-12) bien = false; if (t) salto = Math.max(salto, Math.log(a / v.aumento), v.frente - f); a = v.aumento; f = v.frente; } ok(bien && salto < 0.01, `${n}: el zoom solo se aleja y el frente solo avanza, sin saltos (${salto.toFixed(4)})`); }
{ let s = 0, m = 0; for (let t = VUELVE; t <= LLEGA; t += 0.002) { const d = punto(t - 0.002) - punto(t); if (d < -1e-12) s = 1; m = Math.max(m, d); } ok(!s && m < 0.012 && punto(VUELVE) === NEGRO && punto(LLEGA) === 0 && punto(TOTAL) === 0, `la vuelta recorre el mismo camino hasta el tablero (${m.toFixed(4)})`); }
ok(estrellas(NEGRO).cuantas === 0 && estrellas(12.8).cuantas === 1 && estrellas(15).cuantas === 0 && estrellas(15).una > 1 && estrellas(VUELVE).una === 0, 'las estrellas salen sobre el negro, queda una y se apaga antes de volver');
ok([...FRASES('1', '2', true).map((f) => f[2]), ...JUEGO.map((f) => f('1'))].every((f) => (f.match(/[.?!…](?=\s|$)/g) || []).length <= 1 + f.startsWith('…') && !/[=^×]/.test(f)), 'una sola frase cada vez y ninguna fórmula');
ok(FRASES('1', '2').every((f, i, F) => !i || f[0] >= F[i - 1][1]), 'una frase cada vez');
// La red: cada trazo sale de otro que ya estaba y todo el papel acaba pisado por algún trazo
const { n, trazos } = leeRed(lee('red.bin')), t = new Uint8Array(LADO * LADO), m = (a) => ((a % LADO) + LADO) % LADO; let orden = true;
for (let i = 0; i < n; i++) { const [ax, ay, dx, dy, e0, e1, g] = trazos.subarray(i * 7, i * 7 + 7), h = g / 2, l = dx * dx + dy * dy || 1; if (e1 < e0) orden = false;
  for (let y = Math.floor(ay + Math.min(0, dy) - h); y <= ay + Math.max(0, dy) + h; y++) for (let x = Math.floor(ax + Math.min(0, dx) - h); x <= ax + Math.max(0, dx) + h; x++) { const px = x + 0.5 - ax, py = y + 0.5 - ay, k = Math.max(0, Math.min(1, (px * dx + py * dy) / l)); if (Math.hypot(px - k * dx, py - k * dy) < h) { const v = Math.floor(y / LADO); t[m(y) * LADO + m(x - v * CORRE)] = 1; } } }
ok(orden, `los ${n} trazos de la red reciben la tinta después que su rama`); ok(t.every((v) => v), 'no queda un solo téxel sin trazo: el negro es acumulación');
console.log(mal ? `\n${mal} fallos` : '\nTodo bien');
