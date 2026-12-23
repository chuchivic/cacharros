// Pasa años de verdad, igual que la página a toda velocidad, y pasa cuentas.
//   node pruebas/cuentas.mjs [mundo] [semilla] [años separados por comas] [años por paso] [carpeta para la imagen]
// Mide lo que no cuadra de agua y tierra, picos y hoyos de una celda, agua que sube sola y temblores.
import { nuevoValle, pasaTierra, correAgua } from '../js/valle.js';
import { png, lienzo, dibuja } from './pinta.mjs';
const N = 256, NC = N * N, [,, tipo = 'montana', sem = '7', hitos = '0,500,2000,10000', dts = '1', dir = ''] = process.argv;
const H = hitos.split(',').map(Number), dt = +dts, v = nuevoValle(tipo, +sem), c = lienzo(H.length, 1);
const paso = () => { pasaTierra(v, dt); v.aguaDeLosAnios(0.16); v.arrastre = v.crecida > 0 ? 0.5 : 0; correAgua(v, 3); };

/** Celdas que sobresalen (o se hunden) más de una unidad (10 m) respecto a sus ocho vecinas. */
function picos() {
  let p = 0, q = 0; const { b, P, esMar } = v;
  for (let y = 1; y < N - 1; y++) for (let x = 1; x < N - 1; x++) {
    const i = y * N + x; if (P[i] > 0 || esMar[i]) continue; let hi = -1e9, lo = 1e9;
    for (let m = -1; m < 2; m++) for (let n = -1; n < 2; n++) if (m || n) { const z = b[i + m * N + n]; if (z > hi) hi = z; if (z < lo) lo = z; }
    if (b[i] > hi + 1) p++; if (b[i] < lo - 1 && v.h[i] < 0.5) q++;
  }
  return [p, q];
}
/** Caudal que sube más de lo que su propio empuje (v²/2g) permite. */
function sube() {
  let mal = 0, todo = 0; const { b, h, qx, qy } = v, g = 9;
  const cara = (i, j, q) => { const a = Math.abs(q); if (a < 0.02) return; todo += a; const de = q > 0 ? i : j, A = q > 0 ? j : i, d = b[A] + h[A] - b[de] - h[de]; if (d <= 0) return; const u = a / Math.max(h[de], 0.05); if (d > u * u / (2 * g) + 0.1) mal += a; };
  for (let y = 1; y < N - 2; y++) for (let x = 1; x < N - 2; x++) { const i = y * N + x; cara(i, i + 1, qx[i]); cara(i, i + N, qy[i]); }
  return mal / (todo || 1);
}
/** Temblor: celdas cuyo suelo o cuyo nivel va y viene en pasos seguidos. */
function temblor() {
  const T = [], K = 12; for (let k = 0; k < K; k++) { paso(); T.push([Float32Array.from(v.b), Float32Array.from(v.h)]); }
  let s = 0, a = 0, moj = 0, salto = 0;
  for (let i = 0; i < NC; i++) {
    let gs = 0, ga = 0; for (let k = 2; k < K; k++) {
      const d1 = T[k][0][i] - T[k - 1][0][i], d0 = T[k - 1][0][i] - T[k - 2][0][i]; if (d1 * d0 < 0 && Math.min(Math.abs(d1), Math.abs(d0)) > 0.1) gs++; salto = Math.max(salto, Math.abs(d1));
      const e1 = d1 + T[k][1][i] - T[k - 1][1][i], e0 = d0 + T[k - 1][1][i] - T[k - 2][1][i]; if (e1 * e0 < 0 && Math.min(Math.abs(e1), Math.abs(e0)) > 0.1) ga++;
    }
    if (gs >= 4) s++; if (T[0][1][i] > 0.1) { moj++; if (ga >= 4) a++; }
  }
  return { suelo: s, agua: a, mojadas: moj, salto };
}
const t0 = Date.now(); let k = 0, noNum = 0;
for (const h of H) {
  while (v.anio < h - 1e-6) paso();
  dibuja(v, c, k++, 0);
  const u = v.auditoria(), [p, q] = picos(), s = sube(), t = temblor(); v.arrastre = 0; const cr = v.crecida; v.crecida = 0; v.pasoAgua(3000); v.crecida = cr; const sq = sube(); for (let i = 0; i < NC; i++) if (!Number.isFinite(v.b[i] + v.h[i]) || v.h[i] < 0) noNum++;
  console.log(JSON.stringify({ tipo, dt, anio: Math.round(v.anio), tierraRel: +u.errorTierraRel.toExponential(2), aguaRel: +u.errorAguaRel.toExponential(2), tierraAbs: +u.errorTierra.toExponential(2), aguaAbs: +u.errorAgua.toExponential(2), bruto: Math.round(u.bruto), sale: Math.round(u.tierraSale), picos: p, hoyos: q, subeEnMarcha: +(s * 100).toFixed(2) + '%', subeQuieto: +(sq * 100).toFixed(3) + '%', temblor: t, saltoMax: +t.salto.toFixed(2), derrumbes: v.derrumbes, pueblo: v.pueblo && Math.round(v.pueblo.hab), noNum, seg: Math.round((Date.now() - t0) / 1000) }));
}
if (dir) png(`${dir}/${tipo}-${sem}.png`, c.w, c.h, c.rgb);
