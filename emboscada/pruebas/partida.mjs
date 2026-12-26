// Comprueba la partida y el guion sin navegador: node pruebas/partida.mjs
import { Chess, movimientos, crearLinea, pose, nom, control } from '../js/partida.js';
import { TRAMOS, TOTAL, FIN, enQueTramo, instante, luz, aprieto } from '../js/guion.js';
let mal = 0; const ok = (c, t) => { console.log(c ? 'bien ' : 'MAL  ', t); if (!c) { mal++; process.exitCode = 1; } };
const S = movimientos(), L = crearLinea(S), fin = new Chess(L.fen[71]);
ok(S.length === 71 && FIN === 71, `71 medias jugadas legales según chess.js (${S.length})`);
ok(L.fen[71].startsWith('5rk1/1P3Bp1/R6p/8/6P1/2B1rQ2/2K3P1/6q1 b'), `posición final: ${L.fen[71]}`); ok(!fin.isGameOver() && fin.inCheck(), 'acaba en jaque, no en mate: Marshall se rinde');
ok(L.jugadas.every((j) => !/[KQBN]/.test(j.es)), 'ninguna letra inglesa en pantalla');
const tablero = (t) => { const b = {}, o = {}; for (const p of L.piezas) { pose(L, t, p.id, o); if (o.cae) continue; b[nom(Math.round(o.z + 3.5) * 8 + Math.round(o.x + 3.5))] = p.color + o.tipo; if (o.y > 1e-6) return null; } return b; };
const segunFen = (f) => { const b = {}; for (const r of new Chess(f).board()) for (const p of r) if (p) b[p.square] = p.color + p.type; return b; }, igual = (a, b) => a && Object.keys(a).length === Object.keys(b).length && Object.keys(a).every((k) => a[k] === b[k]);
ok(L.fen.every((f, k) => igual(tablero(k), segunFen(f))), 'el tablero 3D coincide con el FEN en las 72 posiciones');
const foto = (t) => L.piezas.map((p) => { const o = pose(L, t, p.id, {}); return [o.x, o.y, o.z, o.cae]; }), ida = []; for (let k = 0; k <= 7100; k++) ida.push(foto(k / 100));
let vuelta = true, roce = 0; for (let k = 7100; k >= 0; k--) if (JSON.stringify(foto(k / 100)) !== JSON.stringify(ida[k])) vuelta = false; ok(vuelta, 'hacia atrás pasa por las mismas poses que hacia delante');
for (let k = 0; k <= 7100; k++) { const A = ida[k]; for (let i = 0; i < 32; i++) if (A[i][1] > 0.02 && A[i][1] < 0.9 && A[i][3] < 0.2) for (let j = 0; j < 32; j++) if (i !== j && !A[j][3] && A[j][1] < 0.01 && L.jugadas[k / 100 | 0]?.presa !== j && Math.hypot(A[i][0] - A[j][0], A[i][2] - A[j][2]) < 0.3) roce++; } ok(!roce, `ninguna pieza atraviesa a otra al moverse (${roce})`);
// Lo que dicen los textos
const tras = (n) => new Chess(L.fen[n]), frase = (id) => TRAMOS.find((t) => t.id === id).frase, jaques = L.jugadas.map((j, k) => j.jaque ? k + 1 : 0).filter(Boolean); ok(jaques.join() === '34,38,44,46,71', 'cuatro jaques de Marshall y uno tuyo, el último: ' + jaques);
ok(L.material[21].w - L.material[21].b === 1, 'tras 11.Txe5 llevas un peón de más');
{ const g = new Chess(L.fen[36].split(' ')[0] + ' b - - 0 1'); ok(!tras(36).inCheck() && g.moves().includes('Qh1#'), '18…Ag3 amenaza mate en h1'); }
const primera = (id) => L.jugadas.findIndex((j) => j.id === id || j.torre === id) + 1, en = (c, n) => L.sitio[n].indexOf((8 - +c[1]) * 8 + c.charCodeAt(0) - 97);
ok(primera(en('b1', 0)) === 63, 'el caballo de b1 no sale hasta la jugada 32'); ok(primera(en('a1', 0)) === 61, 'la torre de a1 no se mueve hasta la 31');
ok(L.piezas.filter((p) => p.color === 'b' && p.tipo !== 'p' && L.sitio[43][p.id] >= 0 && !L.jugadas.slice(0, 43).some((j) => j.id === p.id || j.torre === p.id)).map((p) => nom(p.casa)).join() === 'a8', 'antes de 22…Tae8+ la única pieza negra sin mover es la torre de a8');
ok(nom(L.sitio[69][L.jugadas[68].id]) === 'b7', 'en la 35 el peón está a una casilla de coronar');
ok(tras(46).moves().join() === 'Kc2', 'tras 23…Df1+ solo se puede ir a c2: ' + tras(46).moves()); ok(tras(44).moves().sort().join() === 'Be3,Be6,Kd3,Kf3,Qe3', 'en la segunda pausa hay cinco jugadas legales'); ok(tras(70).moves().filter((m) => /[+#]/.test(m)).sort().join() === 'Bxf7+,Qxf7+', 'en la tercera, dos jaques');
// El mate anunciado: cinco jugadas más después de 36.Axf7+, con todas las defensas (solo se prueban jaques y capturas del blanco)
const mate = (g, n) => { for (const m of g.moves().filter((m) => /[+#x]/.test(m)).sort((a, b) => /[#]/.test(b) - /[#]/.test(a))) { g.move(m); const si = g.isCheckmate() || (n > 1 && !g.isGameOver() && g.moves().every((d) => { g.move(d); const r = mate(g, n - 1); g.undo(); return r; })); g.undo(); if (si) return true; } return false; };
const enMate = (n) => fin.moves().every((d) => { fin.move(d); const r = mate(fin, n); fin.undo(); return r; }); ok(enMate(5), 'después de rendirse, el mate en cinco es forzado');
// Guion y luz
let t = 0; for (const x of TRAMOS) { if (x.de !== t && x.tipo === 'jugada') mal++; t = x.n; } ok(t === 71, `el guion pasa por todas las jugadas, sin huecos (${TOTAL.toFixed(0)} pantallas)`);
let previo = -1, sube = true, baja = true, sol = 99; for (let y = 0; y < TOTAL; y += 0.005) { const { i, u } = enQueTramo(y), n = instante(i, u), e = luz(n); if (n < previo - 1e-9) sube = false; if (e.alto > sol + 1e-9) baja = false; previo = n; sol = e.alto; } ok(sube && baja, 'al bajar, la partida avanza y el sol solo se pone');
ok(luz(44).noche === 0 && luz(50).noche === 1 && aprieto(44) === 1 && aprieto(48) === 0, 'la noche llega cuando se acaban los jaques'); ok([33, 37, 39, 45].every((n) => luz(n).rival[0] > luz(n - 1).rival[0]), 'con cada buena defensa la sombra se aparta');
const h = control(L.fen[71]); console.log('      control final:', h.w.filter(Boolean).length, h.b.filter(Boolean).length); console.log(mal ? `${mal} fallos` : 'Todo bien');
