// node pruebas/tiron.mjs : el tirón seco deja la mesa puesta y el lento la tira, en las seis rondas. Tarda medio minuto.
import { Worker, isMainThread, parentPort } from 'node:worker_threads';
import { prueba } from './tabla.mjs';
import { RONDAS } from '../js/cosas.js';
if (!isMainThread) parentPort.on('message', c => { const q = prueba(c.r, c.v, c.a || 0, { puntos: c.puntos || 2500, desde: c.desde ?? .5 }); parentPort.postMessage({ c, q: { ...q, T: null } }); });
else {
  const casos = []; RONDAS.forEach((_, r) => casos.push({ r, v: 7, que: 'seco' }, { r, v: 7.4, puntos: 1700, desde: .44, que: 'casi igual' }, { r, v: .8, que: 'lento' }, { r, v: 3, a: 90, que: 'hacia arriba' }));
  const cola = [...casos], res = []; let mal = 0, vivos = 4; const W = Array.from({ length: 4 }, () => new Worker(new URL(import.meta.url)));
  const da = w => { const c = cola.shift(); if (c) return w.postMessage(c); w.terminate(); if (--vivos) return;
    for (const c of casos) { const q = res.find(x => x.c.r == c.r && x.c.que == c.que).q, sale = c.que == 'seco' || c.que == 'casi igual', m = Math.max(...q.mueve), ok = q.pie == q.n && q.mueve.every(isFinite) && (sale ? q.bien == q.n && m < .06 : q.bien <= q.n / 2); if (!ok) mal++; console.log(ok ? 'bien ' : 'MAL  ', `ronda ${c.r + 1}, ${c.que}:`, `${q.bien} de ${q.n} en su sitio`, sale ? `· lo que más se mueve, ${(m * 100).toFixed(1)} cm` : ''); }
    process.exit(mal ? 1 : 0); };
  for (const w of W) { w.on('message', x => { res.push(x); da(w); }); w.on('error', e => { console.error(e); process.exit(1); }); da(w); }
}
