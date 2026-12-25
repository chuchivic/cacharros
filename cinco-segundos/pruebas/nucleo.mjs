// Comprueba datos y puntuación sin navegador: node pruebas/nucleo.mjs
import { Chess, validateFen } from '../../inmortal/lib/chess.min.js';
import { POSICIONES } from '../js/posiciones.js';
import * as N from '../js/nucleo.js';
let mal = 0; const ok = (c, t) => { console.log(c ? 'bien ' : 'MAL  ', t); if (!c) { mal++; process.exitCode = 1; } };
const M = (o) => new Map(Object.entries(o)), igual = (a, b) => JSON.stringify([...a].sort()) === JSON.stringify([...b].sort());

// Posiciones reales
ok(POSICIONES.length >= 20, `${POSICIONES.length} posiciones reales`);
ok(new Set(POSICIONES.map((p) => p.f)).size === POSICIONES.length, 'ninguna repetida');
const malas = POSICIONES.filter((p) => { try { const c = new Chess(), js = p.m.split(' '); js.forEach((m) => c.move(m)); return js.length !== p.j || c.fen().split(' ')[0] !== p.f || !validateFen(c.fen()).ok || c.isGameOver(); } catch { return true; } });
ok(!malas.length, 'chess.js juega cada partida entera y llega a la posición: ' + malas.map((p) => p.b));
const cuantas = POSICIONES.map((p) => N.deFen(p.f).size); ok(cuantas.every((n) => n >= 24 && n <= 26), 'entre 24 y 26 piezas, como el estudio: ' + cuantas.join(' '));
console.log('      jugada de cada posición:', POSICIONES.map((p) => Math.ceil(p.j / 2)).join(' '));
ok(POSICIONES.every((p) => { const t = N.deFen(p.f); return new Chess(p.f + ' w - - 0 1').board().flat().filter(Boolean).every((x) => t.get(x.square) === x.color + x.type); }), 'el lector de FEN coincide con chess.js');
ok(POSICIONES.every((p) => { const c = {}; for (const x of N.deFen(p.f).values()) c[x] = (c[x] || 0) + 1; return Object.entries(c).every(([x, n]) => n <= N.JUEGO[x[1]]); }), 'todas se pueden reconstruir con un juego completo');

// Azar
const az = N.semilla(7), pisa = {}; let mismas = true, extremos = 0, peones = 0; const V = 6400;
for (let k = 0; k < V; k++) { const t = N.deFen(POSICIONES[k % POSICIONES.length].f), r = N.alAzar(t, az); if (r.size !== t.size || [...r.values()].sort().join() !== [...t.values()].sort().join()) mismas = false; for (const [s, p] of r) { pisa[s] = (pisa[s] || 0) + 1; if (p[1] === 'p') { peones++; if (/[18]/.test(s[1])) extremos++; } } }
ok(mismas, 'al azar: siempre las mismas piezas y el mismo número'); const v = Object.values(pisa), m = v.reduce((a, b) => a + b) / 64; ok(v.length === 64 && v.every((x) => Math.abs(x / m - 1) < 0.1), 'las 64 casillas salen por igual');
ok(Math.abs(extremos / peones - 0.25) < 0.02, `una cuarta parte de los peones cae en la primera o la octava: ${(100 * extremos / peones).toFixed(1)} %`);

// Puntuación
const T = M({ e1: 'wk', e4: 'wp', d4: 'wp', e8: 'bk', c6: 'bn', f6: 'bn' }), cuenta = (n) => [n.aciertos.length, n.movidas.length, n.escapadas.length, n.sobran.length].join();
ok(cuenta(N.puntua(T, T)) === '6,0,0,0', 'todo igual: seis aciertos'); ok(cuenta(N.puntua(T, new Map())) === '0,0,6,0', 'tablero vacío: se escapan las seis');
ok(cuenta(N.puntua(T, M({ e4: 'bp' }))) === '0,0,6,1', 'el color cuenta: peón negro por blanco no acierta ni a medias'); ok(cuenta(N.puntua(T, M({ e4: 'wn' }))) === '0,0,6,1', 'la pieza cuenta'); ok(cuenta(N.puntua(T, M({ e3: 'wp' }))) === '0,1,5,0', 'la casilla cuenta: un peón en e3 está movido de sitio');
ok(JSON.stringify(N.puntua(T, M({ d3: 'wp' })).movidas) === '[{"de":"d3","a":"d4"}]', 'lo movido se empareja con la más cercana'); ok(cuenta(N.puntua(T, M({ e4: 'wp', e3: 'wp', e2: 'wp' }))) === '1,1,4,1', 'acierto, movida y sobrante a la vez');
let suma = true; for (let k = 0; k < 3000; k++) { const t = N.deFen(POSICIONES[k % 25].f), u = new Map([...N.alAzar(t, az)].slice(0, k % 27)); for (const [s, p] of t) if (az() < 0.3) u.set(s, p); const n = N.puntua(t, u); if (n.aciertos.length + n.movidas.length + n.escapadas.length !== n.total || n.aciertos.length + n.movidas.length + n.sobran.length !== n.puestas || n.aciertos.some((s) => t.get(s) !== u.get(s)) || n.movidas.some((x) => u.get(x.de) !== t.get(x.a))) suma = false; }
ok(suma, 'en 3000 reconstrucciones, cada pieza cae en un solo grupo y las cuentas cuadran');

// Alcance frente a chess.js, en posiciones reales
let dif = 0; for (const p of POSICIONES) { const t = N.deFen(p.f), c = new Chess(p.f + ' w - - 0 1'); for (const s of N.CASILLAS) for (const col of 'wb') { const a = c.attackers(s, col).sort().join(), b = [...t.keys()].filter((q) => q !== s && t.get(q)[0] === col && N.alcanza(t, q, s)).sort().join(); if (a !== b) dif++; } }
ok(!dif, 'quién defiende qué coincide con chess.js en todas las casillas');

// Trozos
const E = M({ g1: 'wk', f1: 'wr', f2: 'wp', g2: 'wp', h2: 'wp', a7: 'bp', b6: 'bp', c5: 'bp', h8: 'bq' });
let g = N.trozos(E, E); ok(g.map((x) => x.tipo + x.casillas.length).join() === 'enroque5,cadena de peones3', 'enroque y cadena de peones: ' + g.map((x) => x.tipo).join(', '));
ok(!N.trozos(E, M({ g1: 'wk', a7: 'bp', f1: 'wr', b6: 'bp', g2: 'wp', c5: 'bp' })).length, 'salteadas no forman trozo'); ok(!N.trozos(E, M({ g1: 'wk', f1: 'wr', e5: 'wn', g2: 'wp', h2: 'wp' })).length, 'un fallo en medio lo corta');
ok(N.enlaces(['f1', 'g1', 'h2', 'g2']).length === 3, 'el trazo une las cuatro casillas con tres enlaces');

// Lectura
const R = (tipo, a, t = 25) => ({ tipo, nota: { aciertos: Array(a), total: t } });
ok(N.resume([R('real', 10), R('azar', 4)]).efecto === 'si', '10 y 4: hay efecto'); ok(N.resume([R('real', 5), R('azar', 4)]).efecto === 'no', '5 y 4: no se afirma'); ok(N.resume([R('real', 2), R('azar', 6)]).efecto === 'reves', '2 y 6: al revés');
const q = N.resume([R('real', 10), R('azar', 4), R('real', 7), R('azar', 3)]); ok(q.real.piezas === 8.5 && q.azar.piezas === 3.5 && N.num(q.real.piezas) === '8,5', 'con cuatro rondas se hace la media');
for (const e of ['si', 'no', 'reves']) for (const j of ['nada', 'veces', 'mucho']) { const f = N.lectura({ efecto: e }, j); if ((f.match(/[.?!](?=\s|$)/g) || []).length !== 1) ok(false, 'una sola frase: ' + f); if (e !== 'si' && !/suerte/.test(f)) ok(false, 'sin efecto se nombra la suerte'); }
console.log(mal ? `\n${mal} fallos` : '\nTodo bien');
