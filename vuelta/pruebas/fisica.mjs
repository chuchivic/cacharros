// node vuelta/pruebas/fisica.mjs [mesa]: vueltas a distintas velocidades en cada mesa, sin pantalla. Sale la tabla del README.
import { Vuelta, NC, NR, MESAS } from '../js/fisica.js';
let mal = 0; const pide = (q, ok, d = '') => { console.log(ok ? 'bien ' : 'MAL  ', q, d); if (!ok) mal++; };
// azar con semilla, bien revuelto: sin revolver, las primeras tiradas salen casi cero y la zona pegada cae siempre en el mismo sitio
const azar = semilla => { let s = (semilla * 2654435761 % 2147483646) + 1; const f = () => (s = (s * 16807) % 2147483647) / 2147483647; for (let k = 0; k < 5; k++) f(); return f; };
// un tirón: el dedo sube «alto» pantallas en T segundos y se levanta
export function vuelta(n, T, { alto = .32, semilla = 3, dx = 0, para = 9 } = {}) {
  const v = new Vuelta(n, { azar: azar(semilla) }), dt = 1 / 60; let t = 0;
  // como con el dedo: coge el plato de la encimera, lo lleva encima de la sartén y lo suelta
  v.coge(); const x0 = v.plato.x, y0 = v.plato.y; for (let k = 1; k <= 20; k++) { v.lleva(x0 * (1 - k / 20), y0 + (v.sarten.y + .08 - y0) * k / 20); v.paso(dt); } v.deja(); for (let k = 0; k < 24; k++) v.paso(dt);
  v.sujeta();
  while (t < T) { t += dt; v.tira(alto * Math.min(1, t / T), dx * Math.min(1, t / T)); v.paso(dt); if (v.fase == 'vuela') break; }
  v.suelta(); for (let k = 0; k < para * 60 && !['fin', 'hecha'].includes(v.fase); k++) v.paso(dt);
  return v;
}
const sola = /fisica\.mjs$/.test(process.argv[1] || "");
const cual = !sola ? [] : process.argv[2] != null ? [+process.argv[2]] : MESAS.map((_, i) => i);
for (const n of cual) {
  const v = new Vuelta(n, { azar: azar(1) }); for (let k = 0; k < 180; k++) v.paso(1 / 60);
  pide(`${MESAS[n].id}: quieta tres segundos no se rompe`, v.tor.rotos == 0, `rotos ${v.tor.rotos}`);
  let bajo = 0; for (let i = 0; i < v.tor.n; i++) bajo = Math.max(bajo, v.y0 - v.tor.x[i * 2 + 1]); pide(`${MESAS[n].id}: no atraviesa la sartén`, bajo < .002, bajo.toFixed(4));
  const fila = []; for (const T of [.06, .1, .14, .2, .28, .4, .6, .9]) { const r = vuelta(n, T); fila.push(`${T}s ${r.resultado}${r.reparto ? ` (${(r.reparto.entera * 100).toFixed(0)}%, sartén ${(r.reparto.sarten * 100).toFixed(0)}%)` : ''}${r.abierto ? ` abre a ${(Math.abs(r.abierto.th) * 180 / Math.PI).toFixed(0)}°` : ''} rotos ${r.tor.rotos}`); }
  console.log(`      ${MESAS[n].id}:\n        ` + fila.join('\n        '));
}
if (sola) { process.exitCode = mal ? 1 : 0; console.log(mal ? `${mal} mal` : 'todo bien'); }
