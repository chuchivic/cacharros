// Las reglas de la bajada, sin navegador: jugadores de mentira que van rectos, hacen curvas o apuran. node nevada/pruebas/bajada.mjs [semilla…]
import { nevada } from '../js/fisica.js';
import { esquiador } from '../js/esquiador.js';
import { bosque } from '../js/escena.js';
const arboles = bosque(), dt = 1 / 60, semillas = process.argv.slice(2).map(Number); if (!semillas.length) semillas.push(1);
let mal = 0; const pon = (que, vale, ok) => { if (!ok) mal++; console.log(`${ok ? ' bien' : ' MAL '}  ${que.padEnd(44)} ${vale}`); };
const curvas = a => e => e.roto ? a * Math.sign(Math.sin(e.t * Math.PI)) : 0;
const apura = e => !e.roto || e.z < -128 ? 0 : e.hueco > 5.5 ? .8 * Math.sign(Math.sin(e.t * 3.7)) : 0;   // curvas mientras esté lejos; recto si lo tiene encima
function juega(semilla, x, manda) { const s = nevada(semilla, { max: 4600 }), m0 = s.masa().cuadra, e = esquiador(s, arboles); e.coloca(x); e.sale(); let hueco = 0, vm = 0, t = 0, fin = null;
  for (let T = 0; T < 24; T += dt) { e.quiere = manda(e); s.paso(dt); const a = e.estado; e.paso(dt); vm = Math.max(vm, e.v); if (a === 'baja' && e.estado !== 'baja') { fin = e.estado; t = e.t; hueco = e.hueco; } if (fin && (e.fase === 'sale' || e.estado === 'llega' && e.v === 0)) break; }
  return { fin, t, hueco, vm, min: e.min, puntos: e.puntos, z: e.z, masa: Math.abs(s.masa().cuadra - m0) / m0, alud: s.alud.masa / 1e3 }; }
const cuenta = r => `${r.fin} en ${r.t.toFixed(1)} s, ${r.vm.toFixed(0)} m/s, falta ${r.min.toFixed(1)} m, ${r.puntos | 0} puntos, alud de ${r.alud | 0} t`;
if (semillas.includes(1)) { console.log('\nRampas, árboles y lados'); const pasa = (x, z, ax, f) => { const s = nevada(1, { max: 4600 }), e = esquiador(s, arboles); e.coloca(ax); e.sale(); const o = { alto: 0, aire: 0, antes: 0, despues: 99, ev: [] }; for (let i = 0; i < 700 && e.estado === 'baja' && e.z < z + 34; i++) { e.quiere = Math.atan2(x - e.x, Math.max(2, z - e.z)); if (e.z > z - 1) e.quiere = 0; const v = e.v; s.paso(dt); e.paso(dt); if (e.aire) { o.aire = Math.max(o.aire, e.aire); o.alto = Math.max(o.alto, e.y - s.suelo(e.x, e.z)); } for (const q of e.sucesos.splice(0)) { o.ev.push(q.tipo); if (q.tipo === 'arbol') { o.antes = v; o.despues = e.v; } } } return o; };
  const r = pasa(3, -118, 3); pon('un montoncito es una rampa', `${r.aire.toFixed(1)} s en el aire, ${r.alto.toFixed(1)} m de alto`, r.ev.includes('salta') && r.ev.includes('cae') && r.aire > .5 && r.aire < 2);
  let k = -1; for (let i = 0; i < arboles.length; i += 6) if (Math.abs(arboles[i]) < 36 && arboles[i + 2] < -112 && arboles[i + 2] > -160 && (k < 0 || arboles[i + 2] < arboles[k + 2])) k = i; const a = pasa(arboles[k], arboles[k + 2], arboles[k]); pon('un árbol frena en seco', `${a.antes.toFixed(0)} → ${a.despues.toFixed(0)} m/s`, a.ev.includes('arbol') && a.despues < a.antes * .4);
  const L = [-34, 0, 34].map(x => { const s = nevada(1), e = esquiador(s, []); e.coloca(x * s.viento); e.sale(); for (let i = 0; i < 60 * 6; i++) { s.paso(dt); e.paso(dt); } return s.alud; }); pon('el lado decide: blando, centro y duro', L.map(l => `${l.masa / 1e3 | 0} t (dureza ${l.duro.toFixed(2)})`).join(', '), L[0].duro < .3 && L[2].duro > .7 && L[1].masa > L[0].masa * 1.4); }
for (const n of semillas) { console.log(`\nSemilla ${n}`); const c = juega(n, 0, () => 0);
  pon('recto se salva de largo y casi sin puntos', cuenta(c), c.fin === 'llega' && c.min > 8 && c.puntos < 30 && c.t > 7 && c.t < 11); pon('la nieve ni se crea ni se pierde', c.masa.toExponential(1), c.masa < 2e-5); pon('frena en la plaza', 'z ' + c.z.toFixed(0), c.z > -50 && c.z < -36);
  const f = juega(n, 0, curvas(.9)); pon('curvas fuertes: lo pilla', cuenta(f), f.fin === 'pillado');
  let bien = 0, pts = 0; for (const x of [-22, -8, 0, 8, 22]) { const r = juega(n, x, apura); if (r.fin === 'llega') { bien++; pts = Math.max(pts, r.puntos); } console.log(`        apurando desde x ${x}: ${cuenta(r)}`); } pon('apurar es posible y puntúa', `${bien} de 5, hasta ${pts | 0} puntos`, bien >= 1 && pts > 60); }
console.log(mal ? `\n${mal} mal` : '\nTodo bien'); process.exit(mal ? 1 : 0);
