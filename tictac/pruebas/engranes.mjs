// node pruebas/engranes.mjs — relaciones del tren y choques entre dientes, con los mismos perfiles que se dibujan.
import { DIENTES as D, ENGRANES, REL, ALT_H, VUELTAS_CUERDA } from '../js/calibre.js';
import { TAU, rot } from '../js/perfiles.js';
let mal = 0; const ok = (b, t) => { if (!b) mal++; console.log((b ? 'bien  ' : 'MAL   ') + t); };

// --- Relaciones, en enteros: 2·15 alternancias por vuelta de escape
const mcd = (a, b) => b ? mcd(b, a % b) : a, por = ([a, b], [c, d]) => { const n = a * c, m = b * d, g = mcd(n, m); return [n / g, m / g]; };
const esc = [2 * D.escape * 3600, ALT_H], seg = por(esc, [D.cuarta, D.pEscape]), ter = por(seg, [D.tercera, D.pCuarta]), cen = por(ter, [D.centro, D.pTercera]), bar = por(cen, [D.barrilete, D.pCentro]);
const hor = por(por(cen, [D.minuteria, D.canon]), [D.horas, D.pMinuteria]), s = ([a, b]) => a / b;
ok(s(esc) === 5, `escape: ${s(esc)} s por vuelta`); ok(s(seg) === 60, `segundero: ${s(seg)} s`); ok(s(ter) === 450, `tercera: ${s(ter)} s`);
ok(s(cen) === 3600, `minutero: ${s(cen) / 60} min`); ok(s(hor) === 43200, `horaria: ${s(hor) / 3600} h`); ok(s(bar) === 25200, `barrilete: ${s(bar) / 3600} h → reserva ${(s(bar) / 3600 * VUELTAS_CUERDA).toFixed(1)} h`);
ok(REL.reduce((a, b) => a * b) === 5040, `tren completo: 1 vuelta de barrilete = ${REL.reduce((a, b) => a * b)} de escape`);

// --- Choques: una vuelta completa de la rueda grande de cada pareja, 40 posiciones por diente
const dentro = (p, P) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const a = P[i], b = P[j]; if ((a[1] > p[1]) !== (b[1] > p[1]) && p[0] < (b[0] - a[0]) * (p[1] - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
const dist = (p, P) => { let m = 9; for (let i = 1; i < P.length; i++) { const a = P[i - 1], b = P[i], dx = b[0] - a[0], dy = b[1] - a[1], t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy))); m = Math.min(m, Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy)); } return m; };
// arco de dientes que miran al otro eje, más el centro para cerrar el polígono
function arco(R, giro, hacia, cx, cy, n) {
  const k = Math.round((hacia - giro) / (TAU / R.N)), P = [];
  for (let q = k - n; q <= k + n; q++) for (let i = 0; i < R.porDiente; i++) P.push(R.pts[(((q % R.N) + R.N) % R.N) * R.porDiente + i]);
  const g = P.map(p => { const v = rot(p, giro); return [v[0] + cx, v[1] + cy]; }); return { linea: g, cerrado: [...g, [cx, cy]] };
}
function mide(q, wA, wB) {
  const cx = q.a * Math.cos(q.gamma), cy = q.a * Math.sin(q.gamma), A = arco(q.A, q.fA + wA, q.gamma, 0, 0, Math.min(3, q.A.N / 2 - 1 | 0)), B = arco(q.B, q.fB + wB, q.gamma + Math.PI, cx, cy, Math.min(2, q.B.N / 2 - 1 | 0));
  let pen = 0, gap = 9;
  for (const [X, Y, x, y, ra] of [[A, B, cx, cy, q.B.ra], [B, A, 0, 0, q.A.ra]]) for (const p of X.linea) { if (Math.hypot(p[0] - x, p[1] - y) > ra + 0.03) continue; const d = dist(p, Y.linea); if (dentro(p, Y.cerrado)) pen = Math.max(pen, d); else gap = Math.min(gap, d); }
  return pen ? [pen, 0] : [0, gap];
}
let P = 0, H = 0;
for (const [id, q] of Object.entries(ENGRANES)) {
  const grande = Math.max(q.A.N, q.B.N), pasos = grande * 40; let pen = 0, gap = 0, juego = [9, 0];
  for (let i = 0; i < pasos; i++) {
    const wA = q.sentido * i / 40 * TAU / q.A.N, wB = -wA * q.A.N / q.B.N, [p, g] = mide(q, wA, wB); pen = Math.max(pen, p); gap = Math.max(gap, g);
    if (i % 40 % 8 === 0 && i < 40) { let e = 0; const paso = 0.004 * q.B.m / q.B.r; while (e < 200 && mide(q, wA, wB - q.sentido * e * paso)[0] < 0.001) e++; juego = [Math.min(juego[0], e * 0.004), Math.max(juego[1], e * 0.004)]; }
  }
  P = Math.max(P, pen); H = Math.max(H, gap);
  ok(pen < 0.002 && gap < 0.002, `${id} ${q.A.N}/${q.B.N} · ${pasos} posiciones · penetración máx ${(pen * 1000).toFixed(2)} µm · separación máx de los flancos ${(gap * 1000).toFixed(2)} µm · juego ${juego.map(x => x.toFixed(2)).join('–')} módulos`);
}
{ const q = ENGRANES.cen_ter; ok(mide(q, 0, 0.1)[0] > 0.02, `control: con el piñón girado 0,1 rad la prueba sí detecta el choque (${(mide(q, 0, 0.1)[0] * 1000).toFixed(0)} µm)`); }
console.log(`peor caso: penetración ${(P * 1000).toFixed(2)} µm, separación ${(H * 1000).toFixed(2)} µm`); process.exitCode = mal ? 1 : 0;
