// Simula semanas enteras sin navegador, las vigila paso a paso y escribe INFORME.md
//   node barrio/tools/semana.mjs          (unos 40 s con 4 núcleos)
import { fork } from 'node:child_process'; import { writeFileSync } from 'node:fs'; import { fileURLToPath } from 'node:url'; import { createHash } from 'node:crypto';
import { Barrio } from '../sim/barrio.js'; import { Vigilante } from './vigilante.mjs'; import { Texto } from '../sim/texto.js';
const yo = fileURLToPath(import.meta.url), DIAS = 7;
const TAREAS = [
  { n: 'Ciudad 1563, semana tranquila', s: '1563', ev: [] },
  { n: 'Ciudad 1563, un suceso al día', s: '1563', ev: [['lluvia', 0, 17.5], ['apagon', 1, 20.5], ['nevada', 2, 9], ['fiesta', 3, 19], ['averia', 4, 8.2], ['lluvia', 5, 12], ['fiesta', 5, 19.5]] },
  { n: 'Ciudad granito, un suceso al día', s: 'granito', ev: [['averia', 0, 8.2], ['lluvia', 1, 8], ['fiesta', 2, 18.5], ['apagon', 3, 21], ['nevada', 4, 15], ['lluvia', 6, 18]] },
  { n: 'Ciudad cigüeña, semana tranquila', s: 'cigüeña', ev: [] },
];
function huella(B) { const h = createHash('sha256'); for (const p of B.gente) h.update(`${p.id},${p.x},${p.z},${p.est},${p.act?.tipo},${p.diario.length};`); return h.digest('hex').slice(0, 16); }
function corre({ s, ev }) {
  const B = new Barrio(s), V = new Vigilante(B), T = new Texto(B), t0 = B.t, d0 = B.dia, cola = ev.map(([k, d, h]) => ({ k, t: (d0 + d) * 1440 + h * 60 })); let h2 = '', desp = 0;
  const amig0 = B.gente.reduce((n, p) => n + p.amigos.size, 0) / 2, N = 14400 * DIAS + 100;
  for (let i = 0; i < N; i++) { while (cola.length && B.t >= cola[0].t) B.provoca(cola.shift().k); B.paso(); V.mira(); if (i === 28800) h2 = huella(B); }
  const n = B.gente.length, st = B.stats;
  return { n, t0, d0, h2, noches: V.noches, fallos: V.fallos, ej: V.ej, max: V.max, act: V.actividad, st, amig: [amig0, B.gente.reduce((a, p) => a + p.amigos.size, 0) / 2], suc: B.sucesos.map(e => ({ tipo: e.tipo, ini: e.ini, dur: e.fin - e.ini, res: T.resumen(e), ej: e.cons.filter(c => Texto.PESO[c.k] > 1).slice(0, 400).filter((_, i, a) => i % Math.ceil(a.length / 3) === 0).slice(0, 3).map(c => T.efecto(c, e)) })) };
}
if (process.send) process.on('message', m => { process.send(m.rep ? { h2: (() => { const B = new Barrio(m.s); for (let i = 0; i <= 28800; i++) B.paso(); return huella(B); })() } : corre(m), () => process.exit(0)); });
else {
  const lanza = m => new Promise((f, r) => { const h = fork(yo); h.once('message', f); h.once('exit', c => c && r(new Error('proceso ' + c))); h.send(m); });
  const t = Date.now(), R = await Promise.all(TAREAS.map(lanza)), rep = await lanza({ s: '1563', rep: 1 }), L = [], di = ['lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo'];
  const mil = x => Math.round(x).toLocaleString('es-ES', { useGrouping: 'always' }), suma = o => Object.values(o).reduce((a, b) => a + b, 0);
  L.push('# Una semana en Barrio', '', `Generado por \`tools/semana.mjs\`: cuatro semanas completas, ${mil(R.length * DIAS * 14400)} pasos de 6 segundos simulados. En cada paso se comprueba a cada vecino.`, '');
  L.push('## Coherencia', '', '| | ' + TAREAS.map(q => q.n.replace('Ciudad ', '')).join(' | ') + ' |', '|---|' + TAREAS.map(() => '---:').join('|') + '|');
  const fila = (n, f) => L.push(`| ${n} | ` + R.map(f).join(' | ') + ' |'), F = k => r => mil(r.fallos[k] || 0);
  fila('Vecinos', r => r.n); fila('Noches con todo el mundo en su cama a las 4:00', r => { const v = Object.values(r.noches); return `${v.filter(q => q.ensucasa === r.n).length} de ${v.length}`; });
  for (const k of ['atraviesa pared', 'fuera del mapa', 'salto', 'pisa agua', 'camina por la calzada']) fila({ 'atraviesa pared': 'Atraviesan una pared', 'fuera del mapa': 'Salen del mapa', salto: 'Saltos de posición', 'pisa agua': 'Pisan el agua', 'camina por la calzada': 'Pasos por la calzada fuera del paso de peatones' }[k], F(k));
  const vist = new Set(['atraviesa pared', 'fuera del mapa', 'salto', 'pisa agua', 'camina por la calzada']); const otros = [...new Set(R.flatMap(r => Object.keys(r.fallos)))].filter(k => !vist.has(k)); for (const k of otros) fila(k[0].toUpperCase() + k.slice(1), F(k));
  fila('Mayor espera a pie sin moverse (min)', r => mil(r.max.parado)); fila('Viaje más largo (min)', r => mil(r.max.viaje)); fila('Veces sin ruta posible', r => r.st.sinRuta); fila('Excepciones en la lógica', r => r.st.errores.length);
  L.push('', `Repetición: la semilla 1563 simulada dos veces en procesos distintos da la misma huella a los dos días (\`${R[0].h2}\` y \`${rep.h2}\`): ${R[0].h2 === rep.h2 ? 'idéntica' : '**DISTINTA**'}.`, '', '## Vida', '', '| | ' + TAREAS.map(q => q.n.replace('Ciudad ', '')).join(' | ') + ' |', '|---|' + TAREAS.map(() => '---:').join('|') + '|');
  fila('Viajes', r => mil(suma(r.st.porModo))); for (const m of ['pie', 'tranvia', 'coche', 'bici']) fila({ pie: 'A pie', tranvia: 'En tranvía', coche: 'En coche', bici: 'En bici' }[m], r => mil(r.st.porModo[m] || 0)); fila('Llegadas tarde', r => `${mil(r.st.tardes)} de ${mil(r.st.obligaciones)}`); fila('Quedadas entre amigos', r => mil(r.st.citas)); fila('Plantones', r => mil(r.st.plantones)); fila('Parejas que se conocieron', r => mil(r.st.conocidos));
  L.push('', '## Qué hace la gente a cada hora', '', 'Media de los días laborables de la semana tranquila en la ciudad 1563.', '', '![Reparto de los vecinos por actividad a lo largo del día](actividad.svg)', '');
  const K = ['dormir', 'casa', 'trabajo', 'cole', 'ocio', 'calle', 'transporte'], NK = { dormir: 'Durmiendo', casa: 'En casa', trabajo: 'Trabajando', cole: 'En el colegio', ocio: 'Ocio y recados', calle: 'En la calle', transporte: 'Sobre ruedas' }, m = Array.from({ length: 48 }, () => ({ c: 0 })); for (const o of R[0].act) { const d = Math.floor(o.t / 1440); if (d % 7 > 4) continue; const q = m[Math.floor(o.t % 1440 / 30)]; q.c++; for (const k of K) q[k] = (q[k] || 0) + o[k]; } for (const q of m) for (const k of K) q[k] /= q.c || 1;
  L.push('| Hora | ' + K.map(k => NK[k]).join(' | ') + ' |', '|---|' + K.map(() => '---:').join('|') + '|'); for (let h = 0; h < 24; h += 2) L.push(`| ${h}:00 | ` + K.map(k => Math.round(m[h * 2][k])).join(' | ') + ' |');
  L.push('', '## Qué cambió con cada suceso', ''); for (const i of [1, 2]) for (const e of R[i].suc) { const d = Math.floor(e.ini / 1440); L.push(`- **${{ lluvia: 'Lluvia', nevada: 'Nevada', fiesta: 'Fiesta', apagon: 'Apagón', averia: 'Tranvía averiado' }[e.tipo]}**, ciudad ${TAREAS[i].s}, ${di[d % 7]}, ${Math.round(e.dur)} min: ${e.res.join(', ') || 'sin consecuencias'}.` + e.ej.filter(Boolean).map(x => `\n  - ${x}`).join('')); }
  L.push('', '## Lo que se apuntó', '', 'Los primeros ejemplos de cada aviso, sin filtrar:', ''); R.forEach((r, i) => { for (const k in r.ej) L.push(`- ${TAREAS[i].n}. ${k} (${r.fallos[k]}): ${r.ej[k].slice(0, 2).join(' · ')}`); if (!Object.keys(r.ej).length) L.push(`- ${TAREAS[i].n}: ningún aviso.`); });
  writeFileSync(new URL('../INFORME.md', import.meta.url), L.join('\n') + '\n'); writeFileSync(new URL('../actividad.json', import.meta.url), JSON.stringify(m.map(q => K.map(k => +q[k].toFixed(1))))); console.log(L.join('\n')); console.log((Date.now() - t) / 1000, 's');
}
