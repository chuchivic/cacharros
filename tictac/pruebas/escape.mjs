// node pruebas/escape.mjs — fases del escape y choques diente-rubí durante una vuelta completa de la rueda (30 golpes).
import { Reloj, F } from '../js/fisica.js';
import { ESC, entrada, salida, piedraEn, ruedaEn } from '../js/escape.js';
const G = Math.PI / 180, r = new Reloj(); r.th = 262 * G; r.dormido = false; r.avanzar(20); r.eventos.length = 0; let mal = 0; const ok = (b, t) => { if (!b) mal++; console.log((b ? 'bien  ' : 'MAL   ') + t); };
const dentro = (p, P) => { let c = false, m = 9; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const a = P[i], b = P[j]; if ((a[1] > p[1]) !== (b[1] > p[1]) && p[0] < (b[0] - a[0]) * (p[1] - a[1]) / (b[1] - a[1]) + a[0]) c = !c; const dx = b[0] - a[0], dy = b[1] - a[1], t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy))); m = Math.min(m, Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy)); } return c ? m : 0; };
const choque = (giro = 0) => { const W = ruedaEn(r.a[4] + r.psi0 + giro), S = [entrada, salida].map(p => piedraEn(p, r.f)); let m = 0; for (const s of S) { const x = s.map(p => p[0]), y = s.map(p => p[1]), a = Math.min(...x) - .1, b = Math.max(...x) + .1, c = Math.min(...y) - .1, d = Math.max(...y) + .1; if (Math.hypot(a, c) > 9) continue; for (const p of W) if (p[0] > a && p[0] < b && p[1] > c && p[1] < d) m = Math.max(m, dentro(p, s)); for (const p of s) if (Math.hypot(...p) < ESC.R * 1.03) m = Math.max(m, dentro(p, W)); } return m; };
let pen = 0, n = 0, retro = 0; const golpes = [], a0 = r.a[4], n0 = r.alternancias; let act = null, a4ini = 0, amax = 0;
while (r.alternancias - n0 < 30) {
  if (r.dormido) { if (act) { golpes.push(act); act = null; } r.avanzar(1e-4); continue; }
  if (!act) { act = { seq: [], t: {}, a: r.a[4], retro: 0, caida: 0, E0: 0.5 * F.Ib * r.om ** 2 + 0.5 * F.k0 * r.kcal * r.th ** 2 }; }
  const f0 = r.fase, x = r.a[4]; r.paso(F.h); const f = r.fase; if (act.seq.at(-1) !== f) act.seq.push(f); act.t[f] = (act.t[f] || 0) + F.h;
  act.retro = Math.max(act.retro, act.a - r.a[4]); if (f === 'caida' && act.seq.includes('diente')) act.caida += r.a[4] - x; act.E1 = 0.5 * F.Ib * r.om ** 2 + 0.5 * F.k0 * r.kcal * r.th ** 2; act.fin = r.a[4];
  pen = Math.max(pen, choque()); n++;
}
const med = f => golpes.reduce((s, g) => s + f(g), 0) / golpes.length;
ok(Math.abs((r.a[4] - a0) / (2 * Math.PI) - 1) < 0.03, `30 golpes = ${((r.a[4] - a0) / (2 * Math.PI)).toFixed(3)} vueltas de la rueda de escape`);
ok(pen < 0.003, `${n} posiciones con contacto: penetración máxima diente-rubí ${(pen * 1000).toFixed(2)} µm`);
const orden = g => ['desbloqueo', 'piedra', 'diente', 'caida', 'reposo'].map(f => f === 'caida' ? g.seq.indexOf('caida', g.seq.lastIndexOf('diente')) : f === 'reposo' ? g.seq.lastIndexOf('reposo') : g.seq.indexOf(f)), bien = golpes.filter(g => { const o = orden(g); return o.every((x, i) => x >= 0 && (!i || x > o[i - 1])); }).length;
ok(bien === golpes.length, `fases en orden (desbloqueo → impulso en el rubí → impulso en el diente → caída → reposo) en ${bien} de ${golpes.length} golpes`);
console.log('un golpe:', golpes[3].seq.join(' → '));
console.log('duración media (ms):', ['desbloqueo', 'piedra', 'diente', 'caida', 'tiro', 'reposo'].map(f => `${f} ${(med(g => g.t[f] || 0) * 1000).toFixed(2)}`).join(' · '), `· total ${(med(g => Object.values(g.t).reduce((a, b) => a + b)) * 1000).toFixed(1)}`);
const ret = med(g => g.retro) / G; ok(ret > 0, `retroceso de la rueda al desbloquear: ${ret.toFixed(2)}°`);
console.log(`caída libre de la rueda: ${(med(g => g.caida) / G).toFixed(2)}°`); const dE = med(g => g.E1 - g.E0); ok(dE > 0, `el volante gana ${(dE * 1e9).toFixed(0)} nJ por golpe, el ${(dE / golpes[3].E0 * 100).toFixed(1)} % de su energía · amplitud ${(r.ampl / G).toFixed(0)}°`);
ok(choque(1.5 * G) > 0.02, `control: con la rueda adelantada 1,5° la prueba sí detecta el choque (${(choque(1.5 * G) * 1000).toFixed(0)} µm)`);
process.exitCode = mal ? 1 : 0;
