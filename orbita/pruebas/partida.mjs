// Comprueba la partida, la órbita y el guion sin navegador: node pruebas/partida.mjs
import { Chess, movimientos, crearLinea, pose, nom, control } from '../js/partida.js';
import { TRAMOS, TOTAL, FIN, enQueTramo, instante, minuto, radio } from '../js/guion.js';
import { estado, PASOS, VUELTA } from '../js/orbita.js';
let mal = 0; const ok = (c, t) => { console.log(c ? 'bien ' : 'MAL  ', t); if (!c) { mal++; process.exitCode = 1; } };
const S = movimientos(), L = crearLinea(S), fin = new Chess(L.fen[70]);
ok(S.length === 70 && FIN === 70, `70 medias jugadas legales según chess.js (${S.length})`);
ok(L.fen[70].startsWith('4q1k1/p6p/5Qp1/3p4/2pP4/P1P2P1P/8/6K1 w'), `posición final: ${L.fen[70]}`);
ok(!fin.isGameOver() && L.material[70].w === L.material[70].b, `ni mate ni ahogado, y material igualado: ${L.material[70].w} y ${L.material[70].b}`);
ok(L.jugadas.every((j) => !/[KQBN]/.test(j.es)), 'ninguna letra inglesa en pantalla');
const tablero = (t) => { const b = {}, o = {}; for (const p of L.piezas) { pose(L, t, p.id, o); if (o.cae) continue; b[nom(Math.round(o.z + 3.5) * 8 + Math.round(o.x + 3.5))] = p.color + o.tipo; if (o.y > 1e-6) return null; } return b; };
const segunFen = (f) => { const b = {}; for (const r of new Chess(f).board()) for (const p of r) if (p) b[p.square] = p.color + p.type; return b; }, igual = (a, b) => a && Object.keys(a).length === Object.keys(b).length && Object.keys(a).every((k) => a[k] === b[k]);
ok(L.fen.every((f, k) => igual(tablero(k), segunFen(f))), 'el tablero 3D coincide con el FEN en las 71 posiciones');
const foto = (t) => L.piezas.map((p) => { const o = pose(L, t, p.id, {}); return [o.x, o.y, o.z, o.cae]; }), ida = []; for (let k = 0; k <= 7000; k++) ida.push(foto(k / 100));
let vuelta = true, roce = 0; for (let k = 7000; k >= 0; k--) if (JSON.stringify(foto(k / 100)) !== JSON.stringify(ida[k])) vuelta = false; ok(vuelta, 'hacia atrás pasa por las mismas poses que hacia delante');
for (let k = 0; k <= 7000; k++) { const A = ida[k]; for (let i = 0; i < 32; i++) if (A[i][1] > 0.02 && A[i][1] < 0.9 && A[i][3] < 0.2) for (let j = 0; j < 32; j++) if (i !== j && !A[j][3] && A[j][1] < 0.01 && L.jugadas[k / 100 | 0]?.presa !== j && Math.hypot(A[i][0] - A[j][0], A[i][2] - A[j][2]) < 0.3) roce++; } ok(!roce, `ninguna pieza atraviesa a otra al moverse (${roce})`);
// Lo que dicen los textos
const tras = (n) => new Chess(L.fen[n]), jaques = L.jugadas.map((j, k) => j.jaque ? k + 1 : 0).filter(Boolean); ok(jaques.join() === '61,65,67,69', 'solo hay cuatro jaques, todos del espacio y al final: ' + jaques);
ok(tras(69).moves().join() === 'Kg8', 'tras 35.Dxf6+ solo queda una jugada: ' + tras(69).moves()); ok(!/[N]/.test(L.fen[58].split(' ')[0]), 'tras 29…cxd5 el espacio no tiene caballos'); ok((L.fen[54].match(/r/gi)).length === 2, 'tras la jugada 27 queda una torre por bando');
{ const c = L.fen[70].split(' ')[0]; ok((c.match(/P/g)).length === 5 && (c.match(/p/g)).length === 5 && !/[rnb]/i.test(c), 'al final, dama y cinco peones por bando'); }
/** Mejor balance de material para quien mueve, buscando capturas hasta el fondo y `n` medias jugadas completas. */
const V = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 }, vale = (g) => { let s = 0; for (const f of g.board()) for (const p of f) if (p) s += V[p.type] * (p.color === g.turn() ? 1 : -1); return s; };
const busca = (g, n, a = -99, b = 99) => { if (g.isCheckmate()) return -90; const quieto = n <= 0 && !g.inCheck(); if (quieto) { a = Math.max(a, vale(g)); if (a >= b) return a; } if (n < -5) return a; for (const m of g.moves({ verbose: true }).filter((m) => !quieto || m.captured).sort((x, y) => (V[y.captured] || 0) - (V[x.captured] || 0))) { g.move(m); a = Math.max(a, -busca(g, n - 1, -b, -a)); g.undo(); if (a >= b) break; } return a; };
const jaquesDe = (n) => tras(n).moves().filter((m) => m.endsWith('+')).map((m) => { const g = tras(n), a = vale(g); g.move(m); return [m, -busca(g, 1) - a]; });
{ const j = jaquesDe(60); ok(j.filter(([, v]) => v >= 0).map(([m]) => m).join() === 'Be5+', 'primera pausa, el único jaque que no pierde nada: ' + j.map(([m, v]) => `${m} ${v}`).join(', ')); }
{ const j = jaquesDe(66), g = tras(66); g.move('Re8+'); ok(g.moves().join() === 'Qxe8' || g.moves().includes('Qxe8'), `segunda pausa, tras 34.Te8+ la Tierra puede: ${g.moves()} (jaques: ${j.map(([m, v]) => `${m} ${v}`).join(', ')})`); }
// Órbita y guion
ok(Math.abs(VUELTA * 4 / 60 - 6) < 0.2 && Math.round(1440 / VUELTA) === 16, `cuatro vueltas son ${(VUELTA * 4 / 60).toFixed(1)} horas, y hay ${(1440 / VUELTA).toFixed(1)} amaneceres al día`);
let previo = -1, sube = true, dentro = true, noche = 0; for (let y = 0; y < TOTAL; y += 0.005) { const { i, u } = enQueTramo(y), m = minuto(i, u); if (m < previo - 1e-6) sube = false; previo = m; if (TRAMOS[i].tipo === 'jugada' && (radio(i, u) !== 1 || !PASOS.some(([a, b]) => m >= a - 0.01 && m <= b + 0.01))) dentro = false; }
ok(sube, `el vuelo nunca va hacia atrás al bajar (${TOTAL.toFixed(0)} pantallas)`); ok(dentro, 'todas las jugadas caen en un paso con radio');
ok(PASOS.every(([a, b]) => { const p = estado(a), q = estado(b); return p.alturaSol > q.alturaSol && q.alturaSol < 0; }), 'cada paso empieza con más luz de la que acaba, y acaba de noche');
let t = 0; for (const x of TRAMOS) { if (x.de !== t && x.tipo === 'jugada') mal++; t = x.n; } ok(t === 70, 'el guion pasa por todas las jugadas, sin huecos');
const h = control(L.fen[70]); console.log('      control final:', h.w.filter(Boolean).length, h.b.filter(Boolean).length); console.log(mal ? `${mal} fallos` : 'Todo bien');
