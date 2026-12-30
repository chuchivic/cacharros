// Todas las versiones enteras, sin pantalla: baja hasta el fondo, sube y se mide lo que ha pasado. node prensa/pruebas/fisica.mjs [pasos por segundo: 60, 90, 120]
import { Cuerpo } from '../js/fisica.js'; import { VERSIONES, forma } from '../js/cosas.js';
let mal = 0; const ps = +process.argv[2] || 60, dt = 1 / ps;
for (const [id, m] of Object.entries(VERSIONES)) {
  const c = new Cuerpo(forma(m.cosa), m), p = { y: 6, vy: 0 }; c.mueve(0, 1, 0); const h0 = c.alto0, L = []; let pum = 0, ms = 0, nm = 0, nan = false, F = 0, roza = 0, flujo = 0;
  const da = s => { for (let i = 0; i < s * ps; i++) { const a = performance.now(); c.paso(dt, p, null); ms += performance.now() - a; nm++; p.y += p.vy * dt; F = Math.max(F, c.fuerza); flujo = Math.max(flujo, Math.abs(c.flujo)); if (!Number.isFinite(c.x[0])) nan = true; } };
  da(1.5); const reposo = c.alto(); c.toque([0, 1.2, .7], [.2, 0, -1]); let bote = 0; for (let i = 0; i < 40; i++) { da(1 / 60); bote = Math.max(bote, Math.hypot(...[0, 1, 2].map(k => c.v[k + 300]))); } da(1); const xz = Math.hypot(c.c[0], c.c[2]);
  const giro = Math.abs(c.w); p.y = h0 + .4; p.vy = -1.3; while (p.y > m.fondo) { da(1 / 60); const k = 1 - p.y / h0; if (m.revienta && !pum && k > m.revienta) { pum = p.y; if (m.rompe) break; c.sale = 1.6; } if (nm % 20 == 0) L.push(c.alto().toFixed(2) + '/' + (c.V / c.V0).toFixed(2)); }
  let queda = 0, ancho = 0; for (let i = 0; i < c.n * 3; i += 3) ancho = Math.max(ancho, Math.abs(c.x[i]));
  if (!m.rompe) { p.y = m.fondo; p.vy = 0; da(.5); p.vy = 5; da(.7); p.vy = 0; da(1.8); queda = c.alto() / h0; }
  const fin = pum ? 'estalla' : queda > .7 ? 'aguanta' : queda < .5 ? 'aplasta' : '?', ok = fin == m.fin && !nan && reposo > h0 * .86 && xz < .5; if (!ok) mal++;
  console.log(ok ? 'bien' : 'MAL ', id.padEnd(11), `reposo ${(reposo / h0).toFixed(2)} · toque ${bote.toFixed(2)} (se va ${xz.toFixed(2)}) · queda ${queda.toFixed(2)} · ancho ${ancho.toFixed(2)} · fuerza ${F.toFixed(0)} · daño ${c.dano.toFixed(2)} · sopla ${flujo.toFixed(2)} · gira ${giro.toFixed(1)} · ${(ms / nm).toFixed(2)} ms ·`, fin, L.join(' '));
}
// A pocos cuadros por segundo tampoco se puede arrugar nada solo
for (const [id, m] of Object.entries(VERSIONES)) { let peor = 9; for (let k = 0; k < 3; k++) { const c = new Cuerpo(forma(m.cosa), m); c.mueve(0, .3, 0); for (let i = 0; i < 60; i++) c.paso(1 / 30, { y: 6, vy: 0 }, null); peor = Math.min(peor, c.alto() / c.alto0); } if (peor < .75) { mal++; console.log('MAL  a 30 cuadros', id, peor.toFixed(2)); } }
process.exit(mal ? 1 : 0);
