// node palomitas/pruebas/fisica.mjs: partidas enteras sin pantalla.
import { Cocina, CAZUELA as Z, CUBO as K } from '../js/cocina.js';
const dt = 1 / 60; let mal = 0; const pide = (q, ok, d = '') => { console.log(ok ? 'bien ' : 'MAL  ', q, d); if (!ok) mal++; };
function partida({ punados = 1, cuando = [], apaga = Infinity, ver = false, mueve } = {}) {
  const c = new Cocina, pops = []; let ms = 0, pico = 0, nq = 0, tapa = null, alto = 0; c.maiz(); const paso = () => { const a = performance.now(); c.paso(dt); const m = performance.now() - a; ms = Math.max(ms, nq > 30 ? m : 0); pico += m; nq++; for (const s of c.sucesos) { if (s.q == 'pop') pops.push(c.t); if (s.q == 'tapa') tapa = c.t; } c.sucesos.length = 0; };
  for (let k = 0; k < 150; k++) paso(); const t0 = c.t; c.dado = true; let ultimo = t0; while (c.t < t0 + apaga && c.t < 60) { mueve?.(c); if (cuando.length && c.t > t0 + cuando[0]) { cuando.shift(); c.maiz(); } paso(); if (pops.length) ultimo = pops.at(-1); if (apaga == Infinity && !cuando.length && !c.cae.length && pops.length > 100 && c.t - ultimo > .9) break; }
  const fuego = c.t - t0; c.dado = false; for (let k = 0; k < 60; k++) paso(); const antes = [...Array(c.f.n).keys()].filter(i => c.enCaz(i)).length, tot = c.f.n; c.sirve(); for (let k = 0; k < 60 * 7.2; k++) paso(); const P = pops.map(t => t - t0), H = Array(24).fill(0); for (const t of P) H[Math.min(23, t | 0)]++;
  return { c, r: c.cuenta, primera: P[0], ultima: P.at(-1), H, fuego, tapa: tapa && tapa - t0, antes, tot, media: pico / nq, ms };
}
// Cuánto se meten la cazuela (con sus asas) y el cubo uno en otro: puntos de cada uno dentro del volumen del otro
const PZ = [], PK = []; for (let a = 0; a < 6.28; a += .13) for (let u = 0; u <= 1; u += .1) { const r = Z.r0 + Z.t + (Z.r1 - Z.r0) * u, q = K.r0 + K.t + (K.r1 - K.r0) * u; PZ.push([r * Math.cos(a), u * (Z.h + Z.t) - Z.t, r * Math.sin(a)]); PK.push([q * Math.cos(a), u * K.h, q * Math.sin(a)]); } for (const s of [-1, 1]) for (let z = -.5; z <= .5; z += .1) for (const y of [.73, .93]) PZ.push([s * 2.52, y, z]);
function solape(f) { const C = f.caz, B = f.cubo; if (!B) return 0; let m = 0; const hondo = (P, x, y, z) => Math.min(y - (P == Z ? -P.t : 0), P.h - y, P.r0 + P.t + (P.r1 - P.r0) * y / P.h - Math.hypot(x, z)); for (const [x, y, z] of PZ) m = Math.max(m, hondo(K, C.x + C.c * x + C.s * y - B.x, C.y - C.s * x + C.c * y - B.y, C.z + z - B.z)); for (const [x, y, z] of PK) { const X = B.x + x - C.x, Y = B.y + y - C.y; m = Math.max(m, hondo(Z, C.c * X - C.s * Y, C.s * X + C.c * Y, B.z + z - C.z)); } return m; }
const cuenta = r => `primera ${r.primera?.toFixed(1)} s · última ${r.ultima?.toFixed(1)} · fuego ${r.fuego.toFixed(1)} · tapa ${r.tapa?.toFixed(1) ?? 'puesta'} · en cazuela ${r.antes}/${r.tot} · ${JSON.stringify(r.r)} · ${r.media.toFixed(2)} ms de media, ${r.ms.toFixed(1)} el peor\n       por segundo: ${r.H.join(' ')}`;
const uno = partida(); pide('un puñado', uno.primera < 4.5 && uno.r.buenas > 90 && uno.r.quemadas < 15, cuenta(uno));
const dos = partida({ cuando: [4] }); pide('dos puñados llenan el cubo', dos.r.lleno > 80, cuenta(dos));
const tarde = partida({ apaga: 14.5 }); pide('unos segundos tarde: algunas quemadas', tarde.r.quemadas > 5 && tarde.r.quemadas < 60, cuenta(tarde));
const olvido = partida({ apaga: 32 }); pide('si se olvida, se quema', olvido.r.quemadas > 35, cuenta(olvido));
const pronto = partida({ apaga: 5 }); pide('si se apaga pronto, quedan duras', pronto.r.duras > 30, cuenta(pronto));
const mucho = partida({ cuando: [1.5, 3, 4.5, 6, 7.5], apaga: 26 }); pide('con seis se inunda', mucho.r.fuera > 300 && mucho.tapa, cuenta(mucho));
const f = mucho.c.f; let raros = 0; for (let i = 0; i < f.n; i++) if (!isFinite(f.x[i] + f.y[i] + f.z[i]) || f.y[i] < 0 || Math.abs(f.x[i]) > f.pared.x + .1) raros++; pide('nada se escapa', !raros, raros);
for (let k = 0; k < 480; k++) mucho.c.paso(dt); let dor = 0; for (let i = 0; i < f.n; i++) dor += f.duerme[i]; pide('acaba durmiéndose', dor > f.n * .8, `${dor}/${f.n}`);
{ const c = new Cocina; c.maiz(); let vuela = 0; for (let k = 0; k < 900; k++) { if (k == 200 || k == 330) c.maiz(); c.paso(dt); if (c.tapa.como == 'vuela') vuela = 1; } pide('en frío, dos puñados seguidos no tiran la tapa', !vuela && c.tapa.como == 'puesta', c.tapa.como); }
{ const c = new Cocina; c.maiz(); for (let k = 0; k < 150; k++) c.paso(dt); c.sirve(); let peor = 0, en = 0; while (c.fase == 'sirve') { c.paso(dt); const m = solape(c.f); if (m > peor) { peor = m; en = c.guion; } } pide('la cazuela y el cubo no se atraviesan', peor < .01, `se meten ${peor.toFixed(2)}, en el segundo ${en.toFixed(1)}; al acabar, ${solape(c.f).toFixed(2)}`); }
process.exitCode = mal ? 1 : 0;
