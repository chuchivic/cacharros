// node pruebas/marcha.mjs [horas=24] [vueltas de cuerda=4.6] [regulación en s/día=0]
// Integra el reloj entero, golpe a golpe y sin atajos, y compara las agujas con el tiempo transcurrido.
import { Reloj } from '../js/fisica.js';
const [h = 24, w = 4.6, reg = 0] = process.argv.slice(2).map(Number), G = Math.PI / 180, r = new Reloj(), A = Date.now();
r.w0 = w; r.reg = reg * 2 / 86400; r.th = 262 * G; r.dormido = false; r.avanzar(30); r.eventos.length = 0;
const t0 = r.t, n0 = r.alternancias, c0 = r.canon, tr = []; let ult = null, pri = null;
for (let i = 0; i < h * 60; i++) { r.avanzar(60); const e = r.eventos.filter(e => e.tipo === 'caida'); pri ??= [n0 + 1, e[0].t]; ult = [r.alternancias, e.at(-1).t]; r.eventos.length = 0; if (i % 240 === 239) tr.push(`${(i + 1) / 60} h: ${((ult[0] - pri[0]) / 6 - (ult[1] - pri[1])).toFixed(2)} s, ${(r.ampl / G).toFixed(0)}°`); }
const dt = ult[1] - pri[1], n = ult[0] - pri[0], des = n / 6 - dt, min = -(r.canon - c0) / (2 * Math.PI) * 3600;
console.log(`${h} h desde ${w} vueltas · ${n} alternancias (ideal ${(dt * 6).toFixed(1)}) · desfase ${des >= 0 ? '+' : ''}${des.toFixed(2)} s (${(des / dt * 86400).toFixed(2)} s/día) · cuerda final ${r.cuerda.toFixed(2)} · minutero avanzó ${min.toFixed(1)} s · ${((Date.now() - A) / 1000).toFixed(0)} s de cálculo\n  ${tr.join(' | ')}`);
