// La física sola, sin navegador: node nevada/pruebas/fisica.mjs
// Por partes, para lanzarlas a la vez (entonces los ms no se juzgan): «basico», o los números de las semillas de alud (node nevada/pruebas/fisica.mjs 1)
// Mide masa, ángulo de reposo, compactación, tamaño del alud y milisegundos por cuadro. Falla si algo se sale de lo esperado.
import { nevada } from '../js/fisica.js';
import { NX, NZ, D, X0, CASAS, COCHES } from '../js/terreno.js';
const partes = process.argv.slice(2), toca = q => !partes.length || partes.includes(String(q));
let mal = 0; const pon = (que, vale, ok, nota = '') => { if (!ok) mal++; console.log(`${ok ? ' bien' : ' MAL '}  ${que.padEnd(46)} ${vale}${nota ? '   ' + nota : ''}`); };
const dt = 1 / 60, ton = m => (m / 1000).toFixed(1) + ' t', hist = [];
const paso = s => { const t = performance.now(); s.paso(dt); const d = performance.now() - t; hist.push(d); return d; };
const perc = (l, p) => { const q = [...l].sort((a, b) => a - b); return q[Math.min(q.length - 1, q.length * p | 0)]; };

if (toca('basico')) {
console.log('\nÁngulo de reposo: 40 t de nieve suelta vertida en llano');
{ const s = nevada(3, { plano: () => 0 }), z0 = -100; for (let i = 0; i < 1600; i++) { s.mete((Math.random() - .5) * 1.5, z0 + (Math.random() - .5) * 1.5, 25, 150, 0); paso(s); } for (let i = 0; i < 1200; i++) paso(s);
  let alto = 0, vol = 0; for (let k = 0; k < NX * NZ; k++) { alto = Math.max(alto, s.H[k]); vol += s.H[k] * D * D; } const angs = []; for (let a = 0; a < 16; a++) { const h = d => { const x = Math.cos(a / 16 * 6.283) * d, z = z0 + Math.sin(a / 16 * 6.283) * d; return s.suelo(x, z); }; let r1 = 0, r2 = 0; for (let d = 0; d < 30; d += .05) { if (h(d) > alto * .75) r1 = d; if (h(d) > alto * .25) r2 = d; } angs.push(Math.atan2(alto * .5, r2 - r1) * 180 / Math.PI); }
  const m = angs.reduce((a, b) => a + b) / 16; pon('ángulo medio', m.toFixed(1) + '°', m > 33 && m < 43, `alto ${alto.toFixed(1)} m; de ${Math.min(...angs).toFixed(0)}° a ${Math.max(...angs).toFixed(0)}° según el lado. La nieve de verdad, unos 38°`); const q = s.masa(); pon('masa del montón', ton(q.total), Math.abs(q.total - 4e4) < 4); }

console.log('\nLa ladera en calma no se mueve sola');
{ const s = nevada(1), h = s.H.slice(); s.fondo = 0; s.nieva = 0; for (let i = 0; i < 300; i++) paso(s); let m = 0; for (let k = 0; k < h.length; k++) m = Math.max(m, Math.abs(h[k] - s.H[k])); pon('cambio máximo en 5 s', m.toFixed(3) + ' m', m < .12); }

console.log('\nSurco');
{ const s = nevada(1), m0 = s.masa().cuadra, k = (z, x) => (-z / D | 0) * NX + ((x - X0) / D | 0), h0 = s.H[k(-90, 0)], r0 = s.M[k(-90, 0)] / h0; let vol = 0; const pasa = () => { for (let i = 0; i < 60; i++) { const x = -20 + 40 * i / 60; s.surca(1, x, -90, x + 40 / 60, -90, 1.8, dt); vol = Math.max(vol, s.g.n); paso(s); } s.suelta(1); for (let i = 0; i < 90; i++) paso(s); };
  pasa(); const h1 = s.H[k(-90, 0)], r1 = s.M[k(-90, 0)] / h1; let bor = 0; for (let q = 1.5; q < 4; q += .5) bor = Math.max(bor, s.H[k(-90 + q, 0)] - s.Z[k(-90 + q, 0)], s.H[k(-90 - q, 0)] - s.Z[k(-90 - q, 0)]);
  pon('hondura', (h0 - h1).toFixed(2) + ' m', h0 - h1 > .5); pon('borde levantado', bor.toFixed(2) + ' m', bor > .15); pon('densidad del fondo', `${r0 | 0} → ${r1 | 0} kg/m³`, r1 > r0 * 1.3); pon('terrones que saltan', vol, vol > 3);
  for (let i = 0; i < 4; i++) pasa(); const h2 = s.H[k(-90, 0)], r2 = s.M[k(-90, 0)] / h2; pon('cinco pasadas: fondo y densidad', `${h2.toFixed(2)} m, ${r2 | 0} kg/m³`, r2 > r1 && h2 > .08); const m1 = s.masa().cuadra; pon('masa que se pierde', ((m1 - m0) / 1000).toFixed(3) + ' t', Math.abs(m1 - m0) / m0 < 1e-5, 'de ' + ton(m0)); }

console.log('\nBola');
{ const s = nevada(1), m0 = s.masa().cuadra, b = s.coge(-19, -97, 1), r0 = b.r; for (let i = 0; i < 200; i++) { b.dedo = [-19 + 22 * Math.sin(i / 50), -97 + i * .08]; paso(s); } const r1 = b.r, ido = b.ido; b.dedo = null; let n = 0, v = 0; while (!b.muerta && n++ < 900) { paso(s); v = Math.max(v, Math.hypot(b.vx, b.vz)); } const m1 = s.masa().cuadra;
  pon('radio al rodar con el dedo', `${r0.toFixed(2)} → ${r1.toFixed(2)} m en ${ido | 0} m`, r1 > r0 * 1.25); pon('suelta, ladera abajo', `${b.r.toFixed(2)} m, ${v.toFixed(1)} m/s, ${b.muerta ? 'se rompe' : 'se para'} en z ${b.z.toFixed(0)}`, v > 2); pon('masa que se pierde', ((m1 - m0) / 1000).toFixed(3) + ' t', Math.abs(m1 - m0) / m0 < 1e-5); }
}

for (const semilla of [1, 2, 3, 4].filter(toca)) {
  console.log(`\nAlud, semilla ${semilla}`); const s = nevada(semilla), m0 = s.masa().cuadra; let t = 0, x = -10; while (s.fase !== 'alud' && t < 15) { const f = t * 1.4 % 2, u = f < 1 ? f : 2 - f, X = x + 16 * u; s.surca(1, X, -152, X + 16 * 1.4 * dt * (f < 1 ? 1 : -1), -152, 1.8, dt); paso(s); t += dt; } s.suelta(1);
  pon('segundos de insistencia', t.toFixed(1), t > 1 && t < 7); const ms = []; let vm = 0, pm = 0, dm = 0, lejos = -200, tl = 0, tc = 0, bm = 0, desc = 0, t0 = s.t; while (s.fase === 'alud' && s.tf < 60) { ms.push(paso(s)); vm = Math.max(vm, s.alud.v); pm = Math.max(pm, s.p.n); dm = Math.max(dm, s.n.n); bm = Math.max(bm, s.bloques.length); if (s.bloques.length && !tc) tc = s.t - t0; if (s.alud.frente > -44 && !tl) tl = s.t - t0; lejos = Math.max(lejos, s.alud.frente); if (!(ms.length % 60)) desc = Math.max(desc, Math.abs(s.masa().cuadra - m0) / m0); }
  pon('tamaño', ton(s.alud.masa), s.alud.masa > 1e5 && s.alud.masa < 3e6, `${bm} bloques, ${pm} partículas, ${dm} nubes`); pon('la grieta corre / arranca / llega al pueblo', `${s.alud.dura.toFixed(1)} s / ${tc.toFixed(1)} s / ${tl.toFixed(1)} s`, tc > .3 && tl > 3 && tl < 25); pon('velocidad máxima', vm.toFixed(1) + ' m/s', vm > 10 && vm < 40); pon('hasta dónde llega', `z ${lejos.toFixed(0)}, para a los ${s.t - t0 | 0} s`, lejos > -45);
  let ente = 0, val = 0; for (const c of s.coches) if (s.H[(-c.z / D | 0) * NX + ((c.x - X0) / D | 0)] > 1.3) ente++; for (let i = -40; i < 40; i++) if (s.H[(50.5 / D | 0) * NX + ((i - X0) / D | 0)] > 1.35) val++; pon('coches enterrados / valla tapada', `${ente} de ${s.coches.length} / ${(val / .8) | 0} %`, val > 8); pon('casas a oscuras o a medias', s.casas.filter(c => c.luz < 1).length + ' de ' + s.casas.length, s.casas.some(c => c.luz < 1) && s.casas.some(c => c.luz === 1));
  pon('peor desajuste de masa', (desc * 100).toFixed(5) + ' %', desc < 1e-5); pon('ms por cuadro', `media ${(ms.reduce((a, b) => a + b) / ms.length).toFixed(2)}, p95 ${perc(ms, .95).toFixed(2)}, peor ${Math.max(...ms).toFixed(1)}`, partes.length || perc(ms, .95) < 6);
  if (semilla === 1) { let g = 0, palas = 0; while ((s.fase !== 'calma') && g < 60 * 100) { paso(s); g++; palas = Math.max(palas, s.vecinos.length); } let dif = 0, n = 0, sa = 0, to = 0; for (let k = 0; k < NX * NZ; k++) { if (s.muro[k]) continue; dif += Math.abs(s.H[k] - s.Z[k]); n++; } for (const v of s.hayPlaca) to += v; for (const v of s.sano) sa += v; pon('vecinos con la pala', palas, palas > 1); pon('tras la nevada: distancia a la calma', (dif / n).toFixed(3) + ' m', dif / n < .1, `${g / 60 | 0} s; placa rehecha: ${sa} celdas`); const q = s.masa(); pon('masa con lo nevado y lo retirado', (Math.abs(q.cuadra - m0) / m0 * 100).toFixed(5) + ' %', Math.abs(q.cuadra - m0) / m0 < 1e-4, `nevado ${ton(s.nevado)}, retirado ${ton(s.retirado)}`);
    let u = 0; while (s.fase !== 'alud' && u < 15) { const X = -10 + 16 * Math.abs(Math.sin(u * 2)); s.surca(1, X, -152, X + .3, -152, 1.8, dt); paso(s); u += dt; } pon('segundo alud', s.fase === 'alud' ? `a los ${u.toFixed(1)} s` : 'no sale', s.fase === 'alud'); } }

console.log('\nTodos los pasos juntos'); pon('ms por cuadro', `media ${(hist.reduce((a, b) => a + b) / hist.length).toFixed(2)}, p99 ${perc(hist, .99).toFixed(2)}`, partes.length || perc(hist, .99) < 8, 'en este ordenador; un móvil medio tarda unas 3 o 4 veces más');
console.log(mal ? `\n${mal} fuera de lo esperado\n` : '\nTodo en su sitio\n'); process.exit(mal ? 1 : 0);
