// node pruebas/fisica.mjs : comprueba que la tela no explota, no se estira y se parte bien
import { Tela, Tijera, ROTO } from '../js/fisica.js';
import { MATERIALES } from '../js/materiales.js';
import { ESCENAS, llega } from '../js/escenas.js';
let mal = 0; const di = (n, ok, d = '') => { console.log(ok ? 'bien ' : 'MAL  ', n, d); if (!ok) mal++; };
const base = m => ({ n: 10, g: [0, -9.8, 0], mat: MATERIALES[m], plano: { n: [0, 1, 0], d: 0 }, dedos: [], choque: true, fuerza: 1 });
const crea = () => { const t = new Tela({ cols: 52, rows: 68, ancho: 1.1, alto: 1.44, coloca: (u, v) => [u - .55, 1.8 - v, Math.sin(u * 20) * .002] }); for (let i = 0; i < 52; i += 10) t.w[i] = 0; t.w[51] = 0; t.sucio = true; return t; };
const finito = t => { for (let k = 0; k < t.n * 3; k++) if (!isFinite(t.x[k])) return false; return true; };
for (const m in MATERIALES) {
  const t = crea(), t0 = performance.now(); let vmax = 0;
  for (let f = 0; f < 240; f++) { for (let k = 0; k < t.n; k++) { t.aire[k * 3 + 2] = 2.5 * Math.sin(f * .05 + t.x[k * 3] * 3); } t.avanza(base(m)); }
  const ms = (performance.now() - t0) / 240; let bajo = 9; for (let k = 0; k < t.n; k++) { bajo = Math.min(bajo, t.x[k * 3 + 1]); vmax = Math.max(vmax, Math.hypot(t.v[k * 3], t.v[k * 3 + 1], t.v[k * 3 + 2])); }
  di(m, finito(t) && t.rotos == 0 && bajo > .1, `${ms.toFixed(1)} ms · borde a ${bajo.toFixed(2)} m (en reposo .36) · v máx ${vmax.toFixed(1)} · rotos ${t.rotos} · pares ${t.np / 2}`);
}
{ // tirón fuerte: tiene que rasgarse a lo largo de los hilos
  const t = crea(), F = base('algodon'); for (let f = 0; f < 60; f++) t.avanza(F);
  const k = 40 * 52 + 26; t.agarra(1, [...t.x.slice(k * 3, k * 3 + 3)], .035, k); const G = t.agarres.get(1);
  for (let f = 0; f < 150; f++) { G.meta[1] -= .008; G.meta[2] += .006; t.avanza({ ...F, plano: null }); }
  di('tirón', finito(t) && t.rotos > 5, `${t.rotos} rotos, ${t.n - t.N} puntos nuevos`);
}
{ // tirón flojo: no debe romperse nada
  const t = crea(), F = base('algodon'); for (let f = 0; f < 60; f++) t.avanza(F);
  const k = 40 * 52 + 26; t.agarra(1, [...t.x.slice(k * 3, k * 3 + 3)], .035, k); const G = t.agarres.get(1);
  for (let f = 0; f < 120; f++) { G.meta[2] += .003; G.meta[1] += .002; t.avanza(F); }
  di('tirón flojo', t.rotos == 0, `${t.rotos} rotos`);
}
{ // corte de lado a lado: la parte de abajo cae
  const t = crea(), F = base('algodon'); t.avanza(F); const T = new Tijera(t);
  for (let s = 0; s <= 1.0001; s += .002) {
    const u = s * 1.0999, v = .6 + .25 * s, i = Math.min(50, Math.floor(u / t.ancho * 51)), j = Math.min(66, Math.floor(v / t.alto * 67)), q = j * 51 + i, a = t.esq[q * 4] * 3;
    T.pasa({ q, uv: [u, v], p: [u - .55, 1.8 - v, t.x[a + 2]] });
  }
  T.acaba(); for (let f = 0; f < 150; f++) t.avanza(F);
  const y = t.x[(67 * 52 + 26) * 3 + 1]; di('corte', finito(t) && y < .05, `el borde de abajo está a ${y.toFixed(3)} m, abiertos ${t.rotos}`);
}
for (const e in ESCENAS) for (const m of ['gasa', 'vaquero']) { // la tela nueva llega doblada: se despliega sin romperse y queda en su sitio
  const S = ESCENAS[e], E = S.monta(.7, 3000), t = E.t, y0 = E.mesa ? null : Math.min(...Array.from({ length: t.N }, (_, k) => t.x[k * 3 + 1])); llega(E, S);
  const F = { ...base(m), g: E.mesa ? [0, 0, -9.8] : [0, -9.8, 0], plano: E.plano, bola: E.bola, muro: E.muro, barra: E.barra, cuerda: E.tensa }; let v = 0;
  for (let f = 0; f < 200; f++) { if (e == 'bandera') for (let k = 0; k < t.n; k++) t.aire[k * 3] = 4; t.avanza(F); } // la bandera siempre lleva viento
  let lejos = 0, bajo = 9; for (let k = 0; k < t.N; k++) { lejos = Math.max(lejos, Math.abs(t.x[k * 3])); bajo = Math.min(bajo, t.x[k * 3 + 1]); v += Math.hypot(t.v[k * 3], t.v[k * 3 + 1], t.v[k * 3 + 2]) / t.N; }
  di(`llega ${e} ${m}`, finito(t) && t.rotos == 0 && lejos < 1.6 && v < 2 /* media: un punto suelto que roza consigo mismo da picos también en la tela ya puesta */ && (e != 'tendedero' && e != 'cortina' || Math.abs(bajo - y0) < .12), `borde a ${bajo.toFixed(2)} m${y0 == null ? '' : ` (puesta, ${y0.toFixed(2)})`} · v media ${v.toFixed(1)}`);
}
process.exit(mal ? 1 : 0);
