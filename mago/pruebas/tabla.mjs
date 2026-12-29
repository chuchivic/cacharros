// node pruebas/tabla.mjs [rondas] : qué pasa con cada fuerza de tirón, para ajustar la dificultad
import { Truco } from '../js/truco.js';
import { Worker, isMainThread, workerData, parentPort } from 'node:worker_threads';
export function prueba(ronda, v, ang = 0, { giro = 0, puntos = 2500, desde = .5 } = {}) {
  const T = new Truco(ronda, puntos), t = T.t; T.echa(); T.avanza(840); T.ponTodo(); T.avanza(300); const antes = T.cosas.map(b => [...b.p]), pie = T.cuenta(), k = (t.rows - 1) * t.cols + Math.round(t.cols * desde);
  const m = T.agarra(k), a = ang * Math.PI / 180, g = giro * Math.PI / 180, d = [Math.sin(g) * Math.cos(a), Math.sin(a), Math.cos(g) * Math.cos(a)];
  let s = 0; const ac = .03; for (let i = 0; i < 30; i++) { const T0 = (i + 1) / 60; if (v >= 2.4 && T0 > ac) { T.lanza(d.map(q => q * v)); break; } s += v / 60; T.lleva(d.map(q => q * s)); T.avanza(10); }
  if (v < 2.4) while (s < 1.5) { s += v / 60; T.lleva(d.map(q => q * s)); T.avanza(10); } T.suelta();
  for (let i = 0; i < 180; i++) T.avanza(10);
  const mueve = T.cosas.map((b, i) => Math.hypot(b.p[0] - antes[i][0], b.p[2] - antes[i][2])); return { pie, n: T.cosas.length, bien: T.cuenta(), estados: T.cosas.map(b => T.estado(b)), mueve, T };
}
const directo = process.argv[1]?.endsWith('tabla.mjs');
if (isMainThread && directo) {
  const R = process.argv[2] ? process.argv[2].split(',').map(Number) : [0, 1, 2, 3, 4, 5], casos = [[.5, 0], [1, 0], [2, 0], [2.6, 0], [3, 0], [3.5, 0], [4, 0], [5, 0], [6, 0], [7, 0], [9, 0], [6, 30], [6, 60], [6, 90], [3, 90]], tar = R.flatMap(r => casos.map(c => ({ r, c }))), res = {}; let vivos = 0;
  const w = Array.from({ length: 4 }, () => new Worker(new URL(import.meta.url), { workerData: 1 })); const da = W => { const t = tar.shift(); if (t) W.postMessage(t); else { W.terminate(); if (++vivos == 4) { console.log('v·ángulo'.padEnd(10), casos.map(c => (c[0] + (c[1] ? '/' + c[1] : '')).padStart(9)).join('')); for (const r of R) console.log(('ronda ' + (r + 1)).padEnd(10), casos.map(c => res[r + ' ' + c].padStart(9)).join('')); } } };
  for (const W of w) { W.on('message', m => { res[m.r + ' ' + m.c] = m.s; da(W); }); W.on('error', e => { console.error(e); process.exit(1); }); da(W); }
} else if (directo) parentPort.on('message', ({ r, c }) => { const q = prueba(r, c[0], c[1]); parentPort.postMessage({ r, c, s: `${q.pie < q.n ? '!' : ''}${q.bien}/${q.n} ${(Math.max(...q.mueve) * 100).toFixed(0)}` }); });
