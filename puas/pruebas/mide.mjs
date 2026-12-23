// Mide la física sin navegador:  node pruebas/mide.mjs [umbral|separacion|orden|histeresis|imanes|volumen|ritmo]
import fs from 'node:fs';
import { Fluido } from '../js/fluido.js';
import { Mundo, L, BC, C0, RITMO } from '../js/mundo.js';
const mod = new WebAssembly.Module(fs.readFileSync(new URL('../fisica/fluido.wasm', import.meta.url)));
const q = process.argv[2], chi = 5, dx = L / 256, f2 = x => x.toFixed(2), f3 = x => x.toFixed(3);
// tanque periódico: capa plana de 3 longitudes capilares bajo campo uniforme, misma celda que la demo
const tanque = (n = 128, semilla = 1e-3) => { const f = new Fluido(mod, n, n * dx, {}); let r = 9; const rnd = () => (r = r * 16807 % 2147483647) / 2147483647 - .5; f.celdas(i => { f.h[i] = 3 * (1 + semilla * rnd()); }); f.w.refrescar(); return f; };
const campo = (f, B) => f.celdas(i => { f.P[i] = .5 * B * B; });
const amp = f => { let a = 1e9, b = -1e9; f.celdas(i => { const v = f.h[i]; if (v < a) a = v; if (v > b) b = v; }); return b - a; };
const picos = f => { const n = f.w.picos(3, .3), r = []; for (let i = 0; i < n; i++) r.push([f.pk[i * 4], f.pk[i * 4 + 1]]); return r; };
const vecinos = (p, T) => { const d = (a, b) => { let x = a - b; if (T) x -= T * Math.round(x / T); return x; }; let s = 0, seis = 0; const c = []; for (const a of p) { const v = p.filter(b => b !== a).map(b => [Math.hypot(d(a[0], b[0]), d(a[1], b[1])), Math.atan2(d(b[1], a[1]), d(b[0], a[0]))]).sort((x, y) => x[0] - y[0]).slice(0, 6); s += v.slice(0, 3).reduce((x, y) => x + y[0], 0) / 3; let re = 0, im = 0; for (const [, t] of v) { re += Math.cos(6 * t); im += Math.sin(6 * t); } seis += Math.hypot(re, im) / 6; } return { sep: s / p.length, hex: seis / p.length }; };

if (!q || q === 'umbral') {
  // onda pura de k ≈ 1 y amplitud mínima: ¿crece o se apaga? Su ritmo cambia de signo en el umbral
  let r0, g0; for (const r of [.96, .98, 1, 1.02, 1.04]) { const f = tanque(128, 0); f.ajustar({ noise: 0 }); const k = 2 * Math.PI * Math.round(f.L / (2 * Math.PI)) / f.L; f.celdas((i, x) => { f.h[i] = 3 + .001 * Math.cos(k * x); }); f.w.refrescar(); campo(f, BC * r); for (let i = 0; i < 200; i++) f.w.paso(.25); const a = amp(f); for (let i = 0; i < 200; i++) f.w.paso(.25); const g = Math.log(amp(f) / a) / 50; if (g0 < 0 && g >= 0) console.log(`UMBRAL medido: B/Bc = ${f3(r0 + (r - r0) * -g0 / (g - g0))}   (teoría de Rosensweig: 1)`); r0 = r; g0 = g; }
}
if (!q || q === 'separacion') for (const r of [1.02, 1.1, 1.2, 1.35, 1.5]) {
  const f = tanque(); campo(f, BC * r); for (let i = 0; i < 1500; i++) f.w.paso(.25); const p = picos(f), v = vecinos(p, f.L), m = 2 * r * r, k = (3 * m + Math.sqrt(9 * m * m - 32)) / 8;
  console.log(`SEPARACIÓN  B/Bc ${f2(r)}  púas ${p.length}  a la vecina ${f2(v.sep)}  altura ${f2(amp(f))}  orden hexagonal ${f2(v.hex)}  (onda que más crece, teoría lineal: ${f2(4 * Math.PI / Math.sqrt(3) / k)})`);
}
if (!q || q === 'orden') {
  // 1 = panal perfecto; puntos al azar dan 0,38. Subiendo despacio la red se ordena mejor que de golpe
  const f = tanque(); for (let i = 0; i <= 60; i++) { campo(f, BC * (.94 + .08 * i / 60)); for (let j = 0; j < 120; j++) f.w.paso(.3); } for (let j = 0; j < 2000; j++) f.w.paso(.3);
  const v = vecinos(picos(f), f.L); console.log(`ORDEN  subiendo despacio hasta B/Bc 1.02: hexagonal ${f2(v.hex)}, separación ${f2(v.sep)}`);
}
if (!q || q === 'histeresis') {
  const f = tanque(64); let sube = 0, baja = 0, r = .94; for (; r < 1.1 && !sube; r += .01) { campo(f, BC * r); for (let i = 0; i < 1200; i++) f.w.paso(.3); if (amp(f) > .5) sube = r; }
  const alto = amp(f); for (; r > .5 && !baja; r -= .01) { campo(f, BC * r); for (let i = 0; i < 600; i++) f.w.paso(.3); if (amp(f) < .5) baja = r; }
  console.log(`HISTÉRESIS  nacen al subir a B/Bc = ${f2(sube)} con altura ${f2(alto)}; se van al bajar a ${f2(baja)}  →  ${Math.round((1 - baja / sube) * 100)} % menos campo`);
}
if (!q || q === 'imanes') for (const fz of [.4, .55, .7, .85, 1]) {
  const m = new Mundo(mod); m.fuerza = fz; m.w = 0; for (let i = 0; i < 300; i++) { m.dedo(1, C0, C0, 'electro', 1); m.t = .217; m.avanza(1 / 60, 2); }
  const p = []; for (let i = 0; i < m.nPicos; i++) if (Math.hypot(m.f.pk[i * 4] - C0, m.f.pk[i * 4 + 1] - C0) < 22) p.push([m.f.pk[i * 4], m.f.pk[i * 4 + 1]]);
  console.log(`IMÁN bobina  fuerza ${f2(fz)}  púas ${m.nPicos}  separación ${p.length > 4 ? f2(vecinos(p).sep) : '—'}  gotas lanzadas ${m.sig - 1}`);
}
if (!q || q === 'volumen') {
  // 5 minutos de demo con todo a la vez: coreografía, tres dedos moviéndose, fuerza al máximo y gotas volando
  for (const esc of process.argv[3] ? [process.argv[3]] : ['plato', 'columna', 'botella', 'duo']) { const m = new Mundo(mod); m.escena(esc); const v0 = m.volumen(), n = 300 * 60; let peor = 0, min = 0, gotas = 0; for (let i = 0; i < n; i++) {
    const t = i / 60, fase = t % 60; if (fase > 25) { m.fuerza = fase > 45 ? 1 : .6; for (let k = 0; k < 3; k++) m.dedo('d' + k, C0 + 28 * Math.sin(t * (.9 + k * .3) + k * 2), C0 + 28 * Math.cos(t * (.7 + k * .4) + k), ['punta', 'barra', 'anillo'][k], k & 1 ? -1 : 1); } else for (let k = 0; k < 3; k++) m.soltar('d' + k);
    m.avanza(1 / 60, 2); if (i % 60 === 0) { const e = Math.abs(m.volumen() / v0 - 1); if (e > peor) peor = e; } }
    m.f.celdas(i => { if (m.f.h[i] < min) min = m.f.h[i]; }); console.log(`VOLUMEN  ${esc}: tras 5 min cambia ${((m.volumen() / v0 - 1) * 100).toExponential(1)} %  (peor momento ${(peor * 100).toExponential(1)} %), altura mínima ${min}, gotas lanzadas ${m.sig - 1}`); }
}
if (!q || q === 'ritmo') {
  // golpe de bombo cada 0,5 s: cuánto tarda la púa en llegar arriba y si sigue el compás
  const m = new Mundo(mod); m.mus.on = 1; const H = []; for (let i = 0; i < 60 * 12; i++) { const t = i / 60, x = t % .5; m.mus.g = Math.exp(-x * 9); m.mus.a = 0; m.avanza(1 / 60, 2); let s = 0; const n = Math.min(m.nPicos, 4096); for (let k = 0; k < n; k++) s = Math.max(s, m.f.pk[k * 4 + 2]); H.push(s); }
  const cic = new Array(30).fill(0); for (let i = 60 * 4; i < H.length; i++) cic[i % 30] += H[i]; const a = cic.map(x => x / 16), mx = Math.max(...a), mn = Math.min(...a);
  console.log(`RITMO  120 ppm: altura de las púas entre ${f2(mn)} y ${f2(mx)}, máximo ${Math.round((a.indexOf(mx) + 1) * 1000 / 60)} ms después del golpe`);
}
