// Comprueba la partida, el prólogo, el guion y el armario sin navegador: node pruebas/partida.mjs
import { Chess, PARTIDA as L, PIEZAS, PRE, TOTAL_T, pose, paso, nom, mano, espanol } from '../js/partida.js';
import { TRAMOS, TOTAL, FIN, enQueTramo, instante, escena } from '../js/guion.js';
import { armario, PASOS, ULTIMO, PARTES } from '../js/armario.js';
let mal = 0; const ok = (c, t) => { console.log(c ? 'bien ' : 'MAL  ', t); if (!c) { mal++; process.exitCode = 1; } };

// La partida del Illustrated London News (1844), según chess.js
ok(L.total === 48 && L.jugadas.at(-1).mate && L.jugadas.at(-1).san === 'Qe2#', `48 medias jugadas legales y acaba en 24…De2# (${L.total}, ${L.jugadas.at(-1).san})`);
ok(L.jugadas.every((j) => !/[KQBN]/.test(j.es)) && espanol('Nxh3+') === 'Cxh3+', 'ninguna letra inglesa en pantalla');
ok(L.jugadas.findIndex((j) => j.jaque) === 21 && L.jugadas[21].jaque && L.jugadas[21].es === 'Cxh3+', 'la jugada 22 es el primer jaque del Turco, 11…Cxh3+');

// El tablero 3D frente al FEN: al principio, tras las jugadas del prólogo, tras recolocar y en las 49 posiciones de la partida
const tablero = (t) => { const b = {}, o = {}; for (const p of PIEZAS) { pose(t, p.id, o); if (o.cae || o.base) continue; if (Math.abs(o.y) > 1e-6) return null; b[nom(Math.round(o.z + 3.5) * 8 + Math.round(o.x + 3.5))] = p.color + o.tipo; } return b; };
const segunFen = (f) => { const b = {}; for (const r of new Chess(f).board()) for (const p of r) if (p) b[p.square] = p.color + p.type; return b; }, igual = (a, b) => a && Object.keys(a).length === Object.keys(b).length && Object.keys(a).every((k) => a[k] === b[k]);
const inicio = new Chess(), tras4 = new Chess(); for (const m of ['e4', 'e5', 'Qf3', 'Nc6']) tras4.move(m);
ok(igual(tablero(0), segunFen(inicio.fen())) && igual(tablero(4), segunFen(tras4.fen())), 'el prólogo empieza en la posición inicial y sus cuatro jugadas son legales');
ok(igual(tablero(PRE), segunFen(inicio.fen())), 'tras barrer y recolocar, las 32 piezas vuelven a su casilla');
ok(L.fen.every((f, k) => igual(tablero(PRE + k), segunFen(f))), 'el tablero 3D coincide con el FEN en las 49 posiciones de la partida');
{ const o = {}; let fuera = 0; for (const p of PIEZAS) { pose(10, p.id, o); if (o.base < -1) fuera++; } ok(fuera > 16, `al barrer, casi todas acaban en el suelo (${fuera})`); }
{ const o = {}; let quieta = true; for (const p of PIEZAS) { pose(8, p.id, o); if (p.tipo === 'r' && p.color === 'w' && p.casa === 56 && !o.cae) quieta = false; } ok(quieta, 'el Turco se queda la torre de la segunda trampa'); }

// Al bajar y al subir el scroll se pasa por lo mismo: cada pose depende solo del instante, y no hay saltos
const foto = (t) => PIEZAS.map((p) => { const o = pose(t, p.id, {}); return [o.x, o.y + o.base, o.z]; });
let salto = 0, donde = 0; let antes = foto(0); for (let k = 1; k <= TOTAL_T * 200; k++) { const a = foto(k / 200); for (let i = 0; i < 32; i++) { const d = Math.hypot(a[i][0] - antes[i][0], a[i][1] - antes[i][1], a[i][2] - antes[i][2]); if (d > salto) { salto = d; donde = k / 200; } } antes = a; }
ok(salto < 1.2, `ninguna pieza salta de sitio entre dos instantes seguidos (máximo ${salto.toFixed(2)} en t=${donde})`);
ok(JSON.stringify(foto(23.37)) === JSON.stringify(foto(23.37)), 'las poses son una función del instante');

// Las manos: el Turco solo mueve en sus pasos y el emperador en los suyos
let manos = true; for (let k = 0; k < TOTAL_T; k++) { const p = paso(k), t = k + 0.5, b = mano(t, 'b'), w = mano(t, 'w'); if (p.quien === 'w' && (w.reposo || !b.reposo)) manos = false; if (p.quien === 'b' && (b.reposo || !w.reposo)) manos = false; } ok(manos, 'en cada paso mueve la mano de quien juega');
ok(paso(4).que === 'trampa' && paso(4).quien === 'w' && paso(9).que === 'barre' && paso(10).quien === 'm', 'tres trampas del emperador, el barrido del Turco y Mälzel que recoloca');

// El guion: sin huecos, y el instante solo avanza al bajar
let n = 0, huecos = 0; for (const t of TRAMOS) { if (t.tipo === 'jugada' && t.de !== n) huecos++; if (t.tipo === 'jugada') n = t.n; } ok(!huecos && n === FIN && FIN === TOTAL_T, `el guion pasa por todos los pasos, sin huecos (${TOTAL.toFixed(1)} pantallas)`);
let previo = -1, sube = true; for (let y = 0; y < TOTAL; y += 0.004) { const { i, u } = enQueTramo(y), t = instante(i, u); if (t < previo - 1e-9) sube = false; previo = t; } ok(sube, 'al bajar, el instante nunca retrocede');
ok(TRAMOS.every((t) => typeof t.frase === 'string') && TRAMOS.filter((t) => t.tipo === 'cierre').every((t) => t.dentro), 'cada cierre tiene su frase desde dentro');
ok(TRAMOS.at(-1).tipo === 'final' && TRAMOS.filter((t) => t.retiene).map((t) => t.id).join() === 'muestra,p5,p8,p10,m22,m28,m40,m48', 'ocho paradas retienen el scroll: el armario, las tres trampas y cuatro jugadas; el armario va al final');
{ const i = TRAMOS.findIndex((t) => t.id === 'emperador'), a = escena(i, 0), b = escena(i, 1), j = escena(TRAMOS.findIndex((t) => t.id === 'm2'), 0.5); ok(a.sentado < 0.05 && b.sentado > 0.95 && j.juega === 1, 'el emperador se sienta en su escena y la persona de dentro juega en la partida'); }

// El armario, en el orden de Poe: nunca está todo abierto a la vez, y él siempre está donde no se mira
const A = (p) => armario(p);
ok(PASOS.length === 7 && ULTIMO === 7, 'siete pasos: seis de Mälzel y uno que él no hacía');
for (let p = 0; p <= 6; p += 0.01) {
  const e = A(p);
  if (e.b1 > 0.3 && e.echado < 0.95) { ok(false, `con la puerta de atrás del 1 abierta (p=${p.toFixed(2)}) él tiene que estar echado en el grande`); break; }
  if ((e.d23 > 0.05 || e.b2 > 0.05) && e.echado > 0.01) { ok(false, `con el grande abierto (p=${p.toFixed(2)}) él tiene que estar en el pequeño`); break; }
  if (e.d1 > 0.5 && e.d23 > 0.5 && e.b1 > 0.05) { ok(false, `nunca están abiertas la 1, la de atrás y el grande a la vez (p=${p.toFixed(2)})`); break; }
  if (e.cajon > 1.01) { ok(false, `Mälzel no saca el cajón entero (p=${p.toFixed(2)})`); break; }
  if (p > 5.99) ok(true, 'en ningún momento del espectáculo se le puede ver');
}
{ const e = A(7), c = armario(6, 1); ok(e.cajon >= 1.99 && e.falsa > 0.99 && e.suya > 0.99, 'en el paso 7 sale el cajón entero, se aparta la maquinaria falsa y se ve su vela'); ok(c.d1 < 0.01 && c.d23 < 0.01 && c.cajon < 0.01 && c.giro < 0.01, 'al cerrar, todo vuelve a su sitio'); }
{ const k = (c) => armario(6, c); let orden = true; for (let c = 0; c <= 1; c += 0.01) { const e = k(c); if (e.cajon < 0.99 && e.d23 > 0.01) orden = false; } ok(orden, 'al cerrar, las puertas grandes se cierran antes que el cajón'); }
ok(Object.keys(PARTES).length === 9 && Object.values(PARTES).every((t) => t.length < 180), 'nueve piezas que se tocan, cada una con una frase corta');

console.log(mal ? `${mal} fallos` : 'Todo bien');
