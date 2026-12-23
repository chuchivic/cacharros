// node pruebas/calibre.mjs — relaciones, choques entre dientes, calendario y motor
import { TAU, rot } from '../js/perfiles.js';
import { ENGRANES, V, EJES, DIENTES, FECHA, SEMANA, giroEstrella, DIA, dist } from '../js/calibre.js';
import { impulso, tension, PULSO } from '../js/motor.js';
let mal = 0; const ok = (b, t) => { console.log((b ? '  bien  ' : '  MAL   ') + t); if (!b) mal++; }, casi = (a, b, e = 1e-9) => Math.abs(a - b) < e;

console.log('Relaciones');
ok(casi(V.segundos * 60, -1), `segundero: ${1 / -V.segundos} s por vuelta`);
ok(casi(V.centro * 3600, -1), `minutero: ${1 / -V.centro / 60} min por vuelta`);
ok(casi(V.horas * 43200, -1), `horas: ${1 / -V.horas / 3600} h por vuelta`);
ok(casi(V.h24 * 86400, -1), `24 horas: ${1 / -V.h24 / 3600} h por vuelta, a derechas`);
ok(casi(V.arrFecha * 86400, 1), 'los dedos del calendario dan una vuelta al día');

console.log('Dientes');
const dentro = (p, Q) => { let c = false; for (let i = 0, j = Q.length - 1; i < Q.length; j = i++) if ((Q[i][1] > p[1]) !== (Q[j][1] > p[1]) && p[0] < (Q[j][0] - Q[i][0]) * (p[1] - Q[i][1]) / (Q[j][1] - Q[i][1]) + Q[i][0]) c = !c; return c; };
const alBorde = (p, Q) => { let m = 1e9; for (let i = 0, j = Q.length - 1; i < Q.length; j = i++) { const a = Q[j], b = Q[i], dx = b[0] - a[0], dy = b[1] - a[1], t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy))); m = Math.min(m, Math.hypot(p[0] - a[0] - dx * t, p[1] - a[1] - dy * t)); } return m; };
for (const [id, q] of Object.entries(ENGRANES)) {
  const cB = [q.a * Math.cos(q.gamma), q.a * Math.sin(q.gamma)]; let pen = 0;
  for (let k = 0; k < 40; k++) {
    const wA = q.sentido * k / 40 * TAU / q.A.N, wB = -wA * q.A.N / q.B.N, R = q.a;
    const A = q.A.pts.map(p => rot(p, q.fAm + wA)).filter(p => Math.hypot(p[0] - cB[0], p[1] - cB[1]) < q.B.ra + 0.4), B = q.B.pts.map(p => rot(p, q.fBm + wB)).map(p => [p[0] + cB[0], p[1] + cB[1]]).filter(p => Math.hypot(...p) < q.A.ra + 0.4);
    const PA = [[0, 0], ...A.sort((a, b) => env(Math.atan2(a[1], a[0]) - q.gamma) - env(Math.atan2(b[1], b[0]) - q.gamma))];
    const PB = [cB, ...B.sort((a, b) => env(Math.atan2(a[1] - cB[1], a[0] - cB[0]) - q.gamma - Math.PI) - env(Math.atan2(b[1] - cB[1], b[0] - cB[0]) - q.gamma - Math.PI))];
    for (const p of A) if (dentro(p, PB)) pen = Math.max(pen, alBorde(p, PB)); for (const p of B) if (dentro(p, PA)) pen = Math.max(pen, alBorde(p, PA));
  }
  ok(pen < 0.006, `${id} ${q.A.N}/${q.B.N}: penetración máxima ${(pen * 1000).toFixed(1)} µm`);
}
function env(a) { return a - TAU * Math.round(a / TAU); }
ok(casi(dist(EJES.reenvio, EJES.h24), ENGRANES.ree_h24.a, 1e-9), 'el reenvío llega justo a la rueda de 24 h');
{ const c = ['arrFecha', 'arrDia', 'h24', 'reenvio'], r = { arrFecha: 3.75, arrDia: 3.75, h24: 3.75, reenvio: 1.95 }; let m = 9; for (const a of c) for (const b of c) if (a < b && !(a === 'h24' && b === 'reenvio')) m = Math.min(m, dist(EJES[a], EJES[b]) - r[a] - r[b]); ok(m > 0, `ruedas del mismo piso sin tocarse: ${m.toFixed(2)} mm`); }

console.log('Calendario');
for (const [n, q] of [['fecha', FECHA], ['día', SEMANA]]) {
  let sal = 0, max = 0, ini = null; for (let t = -DIA / 2; t < DIA * 1.4; t += 20) { const a = giroEstrella(q, t), b = giroEstrella(q, t + 20); const d = a - b; if (d > max) max = d, sal = t + 20; if (ini === null && Math.abs(b - giroEstrella(q, -DIA / 2)) > 1e-6) ini = t; }
  ok(casi(giroEstrella(q, 1.5 * DIA - 1) - giroEstrella(q, 0.5 * DIA - 1), -q.paso, 1e-9), `${n}: un diente al día, ni uno más`);
  ok(Math.abs(((sal + DIA / 2) % DIA) - DIA / 2) <= 20, `${n}: el dedo empieza a empujar ${(-ini / 60).toFixed(0)} min antes y salta a las 0:00`);
}

console.log('Motor');
for (const v of [1.55, 1.4, 1.3]) { const p = impulso(v); ok(p.fin === 1, `${v} V: media vuelta exacta, llega a 170° en ${(p.q.findIndex(x => x > 170 / 57.2958) * p.paso).toFixed(1)} ms, rebota hasta ${(Math.max(...p.q) * 57.2958).toFixed(0)}°`); }
{ const p = impulso(1.55, -1); ok(p.fin === 0, `polaridad al revés: tiembla (${(Math.min(...p.q) * 57.2958).toFixed(0)}°) y vuelve`); }
let u = 0; for (let v = 1.55; v > 0.5; v -= 0.01) if (impulso(v).fin === 1) u = v; else break; ok(u > 1.05 && u < 1.3, `tensión mínima para dar el paso: ${u.toFixed(2)} V`);
let g = 0; for (let x = 0; x <= 1; x += 0.001) if (impulso(Math.round(tension(x) * 100) / 100).fin === 1) g = x; else break; ok(g > 0.9, `con esa curva, anda hasta gastar el ${(g * 100).toFixed(0)} % de la pila`);
let c = 0; for (let d = PULSO; d > 0; d -= 0.1) if (impulso(1.55, 1, { dur: d }).fin === 1) c = d; else break; console.log(`        impulso más corto que aún sirve a 1,55 V: ${c.toFixed(1)} ms de ${PULSO.toFixed(1)}`);
process.exitCode = mal ? 1 : 0;
