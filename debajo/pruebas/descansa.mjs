// node pruebas/descansa.mjs [cosa,cosa…] : cada cosa, tapada, palpada, suelta y destapada, con la misma tela del juego.
// Comprueba que la sábana descansa sobre ella, que no la atraviesa (ni los puntos ni la malla que se ve, contra la forma exacta),
// que la tapa entera, que la mesa queda cubierta y que lo que se ve y lo que choca es lo mismo. Sin nombres, las reparte en cuatro procesos.
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { COSAS, RONDAS, partesDe } from '../js/cosas.js';
import { cuerpo } from '../js/formas.js';
import { prepara } from '../js/prepara.js';
import { tiende, pon, afina, mira, miraMesa, miraTodo, S, SATEN, PESO, MESA } from '../js/sabana.js';

const todas = [...new Set(RONDAS.flatMap(r => [...r.ids, r.broma]).filter(Boolean))];
if (!process.argv[2]) {
  const n = 4, L = Array.from({ length: n }, (_, i) => todas.filter((_, k) => k % n == i)), r = await Promise.all(L.map(l => new Promise(ok => spawn(process.execPath, [fileURLToPath(import.meta.url), l.join()], { stdio: 'inherit' }).on('close', ok))));
  console.log(r.some(Boolean) ? 'MAL' : `bien: ${todas.length} cosas`); process.exit(r.some(Boolean) ? 1 : 0);
}
let mal = 0; const { min, max, hypot, abs } = Math;
for (const id of process.argv[2].split(',')) {
  const c = COSAS[id], L = prepara(id), logica = partesDe(id).map(cuerpo), a = c.giro * Math.PI / 180, B = L.map((l, k) => { const s = c.sitios?.[k] || [0, 0, 0]; return pon(l.campo, { yaw: a, p: [s[0], MESA.y + s[1], s[2]] }); });
  const t = tiende(3600, max(...L.map((l, k) => l.alto + (c.sitios?.[k]?.[1] || 0)))); t.cuerpos = B; const f = { n: 10, g: PESO, mat: SATEN, plano: { n: [0, 1, 0], d: 0 }, dedos: [], choque: true, fuerza: 1 }, F = {}, fallos = [];
  const exacta = (X, Y, Z) => { let d = 9; B.forEach((b, i) => { X -= b.p[0]; Y -= b.p[1]; Z -= b.p[2]; const M = b.M; d = min(d, logica[i].sd(M[0] * X + M[3] * Y + M[6] * Z, M[1] * X + M[4] * Y + M[7] * Z, M[2] * X + M[5] * Y + M[8] * Z)); X += b.p[0]; Y += b.p[1]; Z += b.p[2]; }); return d; };
  let peor = 9, dibujo = 9; const revisa = que => { let m = 9, v = 9, me = 9; for (let k = 0; k < t.n * 3; k += 3) { if (!t.we[k / 3]) continue; /* lo que lleva la mano */ m = min(m, exacta(t.x[k], t.x[k + 1], t.x[k + 2])); me = min(me, miraMesa(t.x[k], t.x[k + 1], t.x[k + 2])); } afina(t, F, 2); for (let p = 0; p < F.x.length; p += 3) v = min(v, exacta(F.x[p], F.x[p + 1], F.x[p + 2])); peor = min(peor, m); dibujo = min(dibujo, v); if (m < 0 || v < -.0015 || me < 0 || !isFinite(m)) fallos.push(`${que}: atraviesa (${(m * 1000).toFixed(1)} mm, en pantalla ${(v * 1000).toFixed(1)} mm, mesa ${(me * 1000).toFixed(1)} mm)`); };
  const anda = (n, d, r = 1e9) => { for (let i = 0; i < n; i++) { if (t.mesa) t.palpa(d, 1 / 60); t.avanza(f); if (i % r == r - 1) revisa('en marcha'); } };
  // 1. lo que se ve y lo que choca: los puntos de la malla, en el campo de distancias, tienen que estar a cero
  let dif = 0, n = 0; L.forEach((l, i) => { const o = pon(l.campo, { p: [0, 0, 0] }); for (const g of l.mallas) for (let p = 0; p < g.v.length; p += 33) { const d = mira(o, g.v[p], g.v[p + 1], g.v[p + 2]); if (logica[i].sd(g.v[p], g.v[p + 1], g.v[p + 2]) > -.002) { dif += abs(d); n++; } } }); dif = dif / n * 1000; if (dif > 1.5) fallos.push(`la malla y el choque no coinciden: ${dif.toFixed(1)} mm`);
  // 2. cae y descansa
  anda(170); revisa('tapada'); let tocan = 0, v = 0, bajo = 9, orilla = -9; const m = t.cols; for (let k = 0; k < t.n; k++) { const p = k * 3; if (miraTodo(B, t.x[p], t.x[p + 1], t.x[p + 2]) && S.d < .014) tocan++; v += hypot(t.v[p], t.v[p + 1], t.v[p + 2]) / t.n; bajo = min(bajo, t.x[p + 1]); const i = k % m, j = k / m | 0; if (!i || !j || i == m - 1 || j == t.rows - 1) orilla = max(orilla, t.x[p + 1]); }
  if (tocan < 3) fallos.push(`no descansa: la tocan ${tocan} puntos`); if (v > .12) fallos.push(`no se está quieta (${v.toFixed(2)} m/s)`); if (orilla > MESA.y - .02) fallos.push('se ve la mesa'); if (bajo < .1) fallos.push('llega al suelo');
  // 3. tapada entera: por encima de cada punto alto de la cosa hay tela
  const A = new Map(), q = .03; for (let p = 0; p < F.x.length; p += 3) { const k = Math.round(F.x[p] / q) + ',' + Math.round(F.x[p + 2] / q); A.set(k, max(A.get(k) ?? -9, F.x[p + 1])); } let asoma = 0; L.forEach((l, i) => { const b = B[i], M = b.M; for (const g of l.mallas) for (let p = 0; p < g.v.length; p += 30) { const [x, y, z] = [g.v[p], g.v[p + 1], g.v[p + 2]], X = M[0] * x + M[1] * y + M[2] * z + b.p[0], Y = M[3] * x + M[4] * y + M[5] * z + b.p[1], Z = M[6] * x + M[7] * y + M[8] * z + b.p[2]; if ((A.get(Math.round(X / q) + ',' + Math.round(Z / q)) ?? -9) < Y - .012) asoma++; } }); if (asoma > 5) fallos.push(`asoman ${asoma} puntos`);
  // 4. palpada por varios sitios y suelta
  let ce = 0, antes = 0; const alto = max(...L.map(l => l.alto)); const suyos = []; for (let k = 0; k < t.n * 3; k += 3) if (hypot(t.x[k], t.x[k + 2]) < .2 && t.x[k + 2] > -.05 && t.x[k + 1] > MESA.y + .02) suyos.push(k); const cerca = () => { let s = 0; for (const k of suyos) { miraTodo(B, t.x[k], t.x[k + 1], t.x[k + 2]); s += S.d; } return s / suyos.length * 1000; }; antes = cerca();
  for (const [x, y] of [[-.12, .35], [.12, .45], [0, .75], [.16, .7], [-.05, .2]]) { let k0 = 0, d0 = 9; for (let k = 0; k < t.n; k++) { const p = k * 3, d = hypot(t.x[p] - x, t.x[p + 1] - MESA.y - y * alto, (t.x[p + 2] - .25) * .5); if (d < d0) { d0 = d; k0 = k; } } for (let i = 0; i < 24; i++) { t.palpa({ c: [...t.x.slice(k0 * 3, k0 * 3 + 3)], d: [0, -.2, -.98], r: .1 }, 1 / 60); t.avanza(f); } revisa('palpada'); } ce = cerca(); anda(150); revisa('suelta'); if (!(ce < antes)) fallos.push(`al palpar no se ciñe (${antes.toFixed(1)} → ${ce.toFixed(1)} mm)`);
  // 5. se tira de ella y sale entera (la última no: esa se queda)
  if (!c.sitios) { t.libera(); t.mesa = true; let k0 = 0; for (let k = 0; k < t.n; k++) if (t.x[k * 3 + 1] - abs(t.x[k * 3]) * .3 + t.x[k * 3 + 2] > t.x[k0 * 3 + 1] - abs(t.x[k0 * 3]) * .3 + t.x[k0 * 3 + 2]) k0 = k; t.agarra(1, [...t.x.slice(k0 * 3, k0 * 3 + 3)], .055, k0); t.roce = .05; const G = t.agarres.get(1); for (let i = 0; i < 70; i++) { G.meta[0] += 1.9 / 60; G.meta[1] += 1.6 / 60; G.meta[2] += .75 / 60; t.avanza({ ...f, vmax: 6 }); if (i % 14 == 13) revisa('al tirar'); } let queda = 0; for (let k = 0; k < t.n * 3; k += 3) if (hypot(t.x[k], t.x[k + 2]) < .3 && t.x[k + 1] > MESA.y && t.x[k + 1] < MESA.y + alto) queda++; if (queda > t.n * .12) fallos.push(`al tirar se queda enganchada (${queda} puntos)`); }
  if (fallos.length) mal++; console.log(fallos.length ? 'MAL  ' : 'bien ', id.padEnd(12), `holgura ${(peor * 1000).toFixed(1)} mm, en pantalla ${(dibujo * 1000).toFixed(1)} · tocan ${tocan} · hueco ${antes.toFixed(0)} → ${ce.toFixed(0)} mm al palpar · malla/choque ${dif.toFixed(2)} mm · borde a ${bajo.toFixed(2)} m`, [...new Set(fallos)].slice(0, 5).join(' · '));
}
process.exit(mal ? 1 : 0);
