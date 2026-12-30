// node flan/pruebas/camino.mjs [viaje] — el viaje del camarero con conductores de distinto pulso: el fino llega, el bruto no
import { Viaje, VIAJES, PASO } from '../js/camino.js';
const { min, max, abs, sqrt, sign } = Math; let mal = 0; const pide = (q, ok, d = '') => { console.log(ok ? 'bien ' : 'MAL  ', q, d); if (!ok) { mal++; process.exitCode = 1; } };
// frena a 9 del gato y a 10 de la puerta, que avisan a 12 · ciego: ni espera a que la puerta se aparte ni al gato
// v: hasta cuánto corre · s: segundos que tarda el dedo en pedirlo · baja: a cuánto frena para el escalón · tiembla: el pulso
export function conduce(n, { v, s, baja = 99, tiembla = 0, ciego = false }, semilla = 1) {
  const V = new Viaje(n), a = v / s, rnd = () => (semilla = semilla * 16807 % 2147483647) / 2147483647 - .5; let d = 0, ruido = 0, th = 0;
  for (let i = 0; i < 60 * 45 && !['llega', 'suelo'].includes(V.estado); i++) {
    const falta = V.V.fin - V.x, frena = min(a * .8, 14); let q = sign(falta) * min(v, sqrt(2 * frena * max(0, abs(falta) - .3))); for (const [x] of V.V.escalones) { const e = x - V.x; if (e > -1.2) q = min(q, sqrt(baja ** 2 + 2 * frena * max(0, e - 1))); }
    for (const p of V.puertas) { const e = p.x - V.x; if (e > 4 && e < 10 && !ciego && !p.voy) { p.voy = e < 6.5 && p.a > -.4 && p.a < .9 && p.va > .5; if (!p.voy) q = min(q, sqrt(2 * frena * max(0, e - 4.7))); } }
    for (const g of V.gatos) { const e = g.x - V.x; if (e > 0 && !ciego && !['sigue', 'huye'].includes(g.hace) && e < 9) q = min(q, sqrt(2 * frena * max(0, e - 1.9))); else if (e > 0 && !ciego && g.hace == 'sigue' && g.estorba()) q = min(q, 1); }
    d += max(-a / 60, min(a / 60, q - d)); if (i % 12 == 0) ruido = rnd() * 2 * tiembla; V.paso(1 / 60, d + ruido || .001); th = max(th, abs(V.th)); }
  return { que: V.estado == 'llega' ? V.nota : V.estado, t: V.t, x: V.x, th: th * 57 };
}
if (!process.argv[1].endsWith('camino.mjs')) { /* solo se usa conduce() */ } else for (const [n, L] of VIAJES.entries()) {
  if (process.argv[2] && +process.argv[2] != n + 1) continue; console.log(`\n${L.piezas.join(' y ')}, ${L.fin} de largo, ${L.limite} s`);
  for (const [q, p, espera] of [['fino', { v: 6.5, s: 1.1, baja: 2.6, tiembla: .25 }, 'bien'], ['fino pero sin mirar el escalón', { v: 6.5, s: 1.1, tiembla: .25 }], ['lento', { v: 3, s: .8, baja: 2.2, tiembla: .2 }, 'no'], ['nervioso', { v: 6, s: .5, baja: 3, tiembla: 1 }], ['a tope, frenando bien', { v: 9, s: 1.2, baja: 3, tiembla: .3 }], ['fino pero ciego', { v: 6.5, s: 1.1, baja: 2.6, tiembla: .25, ciego: true }], ['bruto', { v: 9, s: .1 }, 'suelo'], ['primer toque torpe', { v: 6, s: .1, baja: 3 }]]) {
    const R = [1, 2, 3, 4, 5, 6].map(k => conduce(n, p, k * 7919)), c = {}; for (const r of R) c[r.que] = (c[r.que] || 0) + 1; const txt = `${Object.entries(c).map(e => e.join(' ')).join(', ')} · ${(R.reduce((s, r) => s + r.t, 0) / 6).toFixed(1)} s · se inclina ${max(...R.map(r => r.th)).toFixed(0)}º`; espera ? pide(q + (espera == 'no' ? ', no lo consigue' : ''), espera == 'no' ? (c.bien || 0) <= 1 : (c[espera] || 0) >= 5, txt) : console.log('      ', q, txt);
  }
}
{ // al caer se espachurra: no puede volver a la altura de la bandeja
  if (process.argv[1].endsWith('camino.mjs') && process.argv[2] != 2) { const V = new Viaje(0); let bajo = 0, bote = -9, H = 0; for (let i = 0; i < 300; i++) { V.paso(1 / 60, 9); const c = V.piezas[0]; if (c.toca.some(t => t & 1) && c.c[1] < -1) bajo = 1; if (bajo) bote = max(bote, c.c[1]); H = max(H, ...c.x.map(Math.abs).filter(v => !(v < 1e3))); } pide('al caer se espachurra y bota poco', bajo && bote < -1.2 && !H, `sube hasta ${bote.toFixed(2)} (el suelo está a -3,1)`); }
}
