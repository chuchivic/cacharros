// Un titiritero de mentira mueve la mano y se mide si la marioneta anda, saluda, aguanta y se desploma. node titiritero.js [ayuda]
import { Marioneta, ALTO } from '../js/marioneta.js'; const G = Math.PI / 180, f2 = x => x.toFixed(2);
const sua = x => (x = Math.max(0, Math.min(1, x)), x * x * (3 - 2 * x));
export const MANO = {
  quieta: t => ({}),
  andar: t => { const q = (t - .8) * 1.5, v = t < .8 ? 0 : sua(Math.abs(Math.sin(q * Math.PI)) * 1.5), i = Math.floor(q) % 2 === 0; return { x: -.8 + .3 * Math.max(0, t - .8), tira: [0, i ? v : 0, 0, i ? 0 : v, 0] }; },
  arrastrar: t => ({ x: -.8 + .3 * Math.max(0, t - .8) }),
  torpe: t => { const q = (t - .8) * 1.1, v = t < .8 ? 0 : sua(Math.abs(Math.sin(q * Math.PI))), i = Math.floor(q) % 2 === 0; return { x: -.8 + .22 * Math.max(0, t - .8) + .03 * Math.sin(t * 7), y: ALTO + .03 * Math.sin(t * 5), ali: 6 * Math.sin(t * 3), tira: [.1, i ? v : .25 * v, .1, i ? .35 * v : v, .4 * (i ? 0 : v)] }; },
  saludar: t => ({ tira: [t > 1 ? .8 + .2 * Math.sin(t * 9) : 0, 0, 0, 0, 0] }),
  cabeza: t => ({ tira: [0, 0, sua(t - 1), 0, 0] }),
  saltar: t => ({ y: ALTO + .3 * Math.max(0, Math.sin((t - 1) * 5)) * (t > 1 ? 1 : 0) }),
  inclinar: t => ({ ali: 30 * Math.sin((t - .8) * 1.6) * (t > .8 ? 1 : 0) }),
  sacudir: t => ({ x: .25 * Math.sin(t * 9) }),
  caer: t => ({ fuera: t > 1.5 && t < 4 }),
};
export function actua(n, ayuda = 1, seg = 6, cada) { const u0 = MANO[n](0), m = new Marioneta(undefined, u0.x || 0); m.ayuda = ayuda; const S = { inc: 0, minC: 9, maxR: 0, alt: 0, desliza: 0, dMax: 0 }; let xP = null; for (let i = 0; i < seg * 60; i++) { const t = i / 60, q = { x: 0, y: ALTO, ali: 0, cab: 0, tira: [0, 0, 0, 0, 0], ...MANO[n](t) }; m.manda(q, !q.fuera); m.avanza(1 / 60); const B = m.b; if (t > .5) { S.inc = Math.max(S.inc, Math.acos(Math.min(1, B.pecho.eje([0, 1, 0])[1])) / G); S.minC = Math.min(S.minC, B.cadera.x[1]); S.maxR = Math.max(S.maxR, m.j.ingleP.ang || 0, m.j.ingleM.ang || 0); S.alt = Math.max(S.alt, B.pieP.x[1], B.pieM.x[1]); S.dMax = Math.max(S.dMax, ...m.M.j.map(j => Math.hypot(...j.a.punto(j.la).map((v, k) => v - j.b.punto(j.lb)[k])))); for (const k of ['P', 'M']) { const F = B['pie' + k], T = m['pies' + k].filter(p => p.toca).length; if (T > 1) S.desliza += Math.abs(F.v[0]) / 60; } } cada?.(m, t); } S.m = m; return S; }
if (typeof process !== 'undefined' && process.argv[1]?.endsWith('titiritero.js')) for (const a of process.argv[2] ? [+process.argv[2]] : [1, 0]) { console.log('ayuda', a); for (const n in MANO) { const t0 = performance.now(), s = actua(n, a), ms = (performance.now() - t0) / 360, e = s.m.est; console.log(' ', n.padEnd(10), 'inclinación máx', s.inc.toFixed(0).padStart(3) + '°', 'cadera mín', f2(s.minC), 'muslo máx', s.maxR.toFixed(0).padStart(4) + '°', 'pie máx', f2(s.alt), '| pasos', e.pasos, 'buenos', e.buenos, 'desliza', f2(s.desliza), 'x', f2(s.m.x), 'en pie', f2(e.enPie), '| junta', s.dMax.toExponential(0), ms.toFixed(2) + ' ms'); } }
