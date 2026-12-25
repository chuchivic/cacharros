// Comprueba la partida sin navegador: node pruebas/partida.mjs
import { Chess, movimientos, crearLinea, pose, nom, cerco, control, enEscena } from '../js/partida.js';
import { TRAMOS, enQueTramo, TOTAL } from '../js/guion.js';
let mal = 0; const ok = (c, t) => { console.log(c ? 'bien ' : 'MAL  ', t); if (!c) { mal++; process.exitCode = 1; } };

const S = movimientos(), L = crearLinea(S), fin = new Chess(L.fen[L.total]);
ok(S.length === 33, `33 medias jugadas legales según chess.js (${S.length})`);
ok(fin.isCheckmate() && fin.turn() === 'b', `mate a las negras: ${L.fen[33]}`);
ok(L.jugadas[32].es === 'Td8#', `la última en notación española: ${L.jugadas[32].es}`);
ok(L.jugadas.every((j) => !/[KQBN]/.test(j.es)), 'ninguna letra inglesa en pantalla: ' + L.jugadas.map((j) => j.es).join(' '));

// Cada pieza está donde dice la posición FEN, en todos los reposos, y las capturadas fuera del tablero
const tablero = (t) => { const b = {}, o = {}; for (const p of L.piezas) { pose(L, t, p.id, o); if (o.cae) { if (o.x < 4.7) return null; continue; } b[nom(Math.round(o.z + 3.5) * 8 + Math.round(o.x + 3.5))] = p.color + o.tipo; if (o.y > 1e-6 || Math.abs(o.x + 3.5 - Math.round(o.x + 3.5)) > 1e-6) return null; } return b; };
const segunFen = (f) => { const b = {}; for (const r of new Chess(f).board()) for (const p of r) if (p) b[p.square] = p.color + p.type; return b; };
const igual = (a, b) => a && Object.keys(a).length === Object.keys(b).length && Object.keys(a).every((k) => a[k] === b[k]);
ok(L.fen.every((f, k) => igual(tablero(k), segunFen(f))), 'el tablero 3D coincide con el FEN en las 34 posiciones');

// Ida y vuelta: las mismas poses, y sin saltos entre un instante y el siguiente
const foto = (t) => L.piezas.map((p) => { const o = pose(L, t, p.id, {}); return [o.x, o.y, o.z, o.cae, o.giro]; }), ida = []; let salto = 0;
for (let k = 0; k <= 3300; k++) ida.push(foto(k / 100));
let vuelta = true; for (let k = 3300; k >= 0; k--) if (JSON.stringify(foto(k / 100)) !== JSON.stringify(ida[k])) vuelta = false;
for (let k = 1; k <= 3300; k++) ida[k].forEach((p, i) => { salto = Math.max(salto, Math.hypot(p[0] - ida[k - 1][i][0], p[1] - ida[k - 1][i][1], p[2] - ida[k - 1][i][2])); });
ok(vuelta, 'hacia atrás pasa por las mismas poses que hacia delante'); ok(salto < 0.5, `sin saltos: como mucho ${salto.toFixed(2)} casillas por centésima de jugada`);
// Ninguna pieza en vuelo atraviesa a otra
const RAD = 0.3; let roce = 0; for (let k = 0; k <= 3300; k++) { const A = ida[k]; for (let i = 0; i < 32; i++) if (A[i][1] > 0.02 && A[i][1] < 0.9 && A[i][3] < 0.2) for (let j = 0; j < 32; j++) if (i !== j && !A[j][3] && A[j][1] < 0.01 && L.jugadas[k / 100 | 0]?.presa !== j && Math.hypot(A[i][0] - A[j][0], A[i][2] - A[j][2]) < RAD) roce++; }
ok(!roce, `ninguna pieza atraviesa a otra al moverse (${roce})`);

const C = cerco(L.fen[33]); console.log('      cerco:', C.casillas.map((c) => `${c.casilla} ${c.propia ? 'ocupada por los suyos' : 'atacada desde ' + c.guardas}`).join(', '));
ok(nom(C.rey) === 'e8' && C.casillas.length === 5 && C.casillas.every((c) => c.propia || c.guardas.length), 'las cinco casillas del rey de e8 están cerradas');
ok(L.material[33].w === 15 && L.material[33].b === 25, `material final: blancas ${L.material[33].w}, negras ${L.material[33].b}`);
const cuantas = (t, c) => enEscena(L, t, c).filter(Boolean).length, ultima = [...Array(34).keys()].find((t) => cuantas(t, 'w') === 7);
ok(cuantas(33, 'w') === 7 && cuantas(33, 'b') === 5 && ultima === 27, `se mueven las 7 piezas blancas (la última en 14.${L.jugadas[26].es}) y 5 de las 7 negras`);
ok(!enEscena(L, 33, 'b')[5] && !enEscena(L, 33, 'b')[6], 'el alfil de f8 y la torre de h8 no se mueven nunca'); ok(cuantas(17, 'w') === 5 && L.sitio[17].filter((s, i) => s >= 0 && L.piezas[i].color === 'w' && !'pk'.includes(L.piezas[i].tipo) && s !== L.piezas[i].casa).length === 4 && L.sitio[17].filter((s, i) => s >= 0 && L.piezas[i].color === 'b' && !'pk'.includes(L.piezas[i].tipo) && s !== L.piezas[i].casa).length === 2, 'tras 9.Ag5 hay cuatro piezas blancas en juego y dos negras');
const h = control(L.fen[0]); ok(h.w[45] === 3 && h.b[45] === 0, 'control de f3 al empezar: 3 blancas y 0 negras');

// «Mate en dos» en la jugada 16: ¿hay otra manera?
const enDos = () => { const j = new Chess(L.fen[30]), r = []; for (const m of j.moves()) { j.move(m); const R = j.moves(); if (R.length && R.every((x) => { j.move(x); const q = j.moves().some((z) => z.endsWith('#')); j.undo(); return q; })) r.push(m); j.undo(); } return r; };
const dos = enDos(); ok(dos.join() === 'Qb8+', `el único mate en dos de la jugada 16 es ${dos.join(', ')}`);
const unos = new Chess(L.fen[32]).moves().filter((m) => m.endsWith('#')); ok(unos.join() === 'Rd8#', `el único mate en una de la 17 es ${unos.join(', ')}`);

// Guion
ok(TRAMOS.filter((t) => t.tipo === 'jugada').length === 33, '33 tramos de jugada');
ok(TRAMOS.filter((t) => t.tipo === 'pausa').map((t) => t.n + 1).join() === '31,33', 'pausas antes de 16.Db8+ y 17.Td8#');
ok(TRAMOS.every((t) => !t.frase || (t.frase.match(/[.?!…](?=\s|$)/g) || []).length <= 1), 'todos los textos son de una frase');
ok(enQueTramo(0).i === 0 && enQueTramo(TOTAL).i === TRAMOS.length - 1, `recorrido de ${TOTAL.toFixed(1)} pantallas en ${TRAMOS.length} tramos`);
console.log(mal ? `\n${mal} fallos` : '\nTodo bien');
