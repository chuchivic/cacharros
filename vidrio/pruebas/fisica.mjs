// node vidrio/pruebas/fisica.mjs — lo que tiene que hacer el vidrio, sin pantalla. Con -v, cómo va cada caso
import { Vidrio, N, M, K } from '../js/fisica.js';
const habla = process.argv.includes('-v'), pide = (que, ok, v) => { console.log(ok ? 'bien ' : 'MAL  ', que); if (!ok || habla) dice(v); if (!ok) process.exitCode = 1; };
const dice = v => { const f = n => n.toFixed(3); console.log(`       T ${v.media.toFixed(0)} · radio ${f(Math.max(...v.r))} · largo ${f(v.x[N])} · baja ${f(baja(v))} · pared ${f(v.hMin)} · cuello ${f(v.rCuello)} · volumen ${f(v.volumen() / v.V)} · ${v.roto || 'entera'}`); };
const baja = v => Math.hypot(v.c[3 * K + 1], v.c[3 * K + 2]), oval = v => Math.max(...v.o[0].map((a, i) => Math.hypot(a, v.o[1][i])));
const corre = (s, f, v = new Vidrio()) => { let th = 0; for (let t = 0; t < s && !v.roto; t += 1 / 60) { const o = f(t, v); th += (o.w || 0) / 60; v.paso(1 / 60, { th, ...o }); } if (![...v.x, ...v.r, ...v.T, ...v.c, ...v.h].every(Number.isFinite)) throw Error('se ha ido a infinito'); const m = v.v.reduce((a, b) => a + b) / v.masa; if (Math.abs(m - 1) > .001) throw Error('pierde vidrio: ' + m); return v; };
const G = { w: 4 }; let v, u;
v = corre(8, () => ({})); u = corre(8, () => G); pide('quieta se descuelga y girando no', baja(v) > 3 * baja(u), v);
pide('olvidada en el horno, se cae', (v = corre(30, () => ({ p: 1.15 }))).roto == 'cae', v);
pide('a medio horno, también se cae y no revienta', (v = corre(60, () => ({ p: .9 }))).roto == 'cae', v);
pide('girando en el horno, aguanta', !(v = corre(40, () => ({ w: 4, p: 1.15 }))).roto, v);
pide('soplar sin parar en caliente la revienta', (v = corre(20, () => ({ w: 4, p: .9, soplo: 1 }))).roto == 'revienta', v);
pide('un soplido fuera del horno se frena solo', !(v = corre(30, () => ({ w: 4, soplo: 1 }))).roto, v);
// ---------- herramientas ----------
const soplada = () => corre(3, () => ({ w: 4, soplo: 1 })), en = (v, X) => v.x.findIndex(x => x > X), radio = (v, X) => v.r[en(v, X)];
v = soplada(); let r0 = radio(v, .22); v.agarra('pinza', en(v, .22)); corre(3, () => G, v); pide(`la pinza, girando, hace cuello (${r0.toFixed(2)} → ${radio(v, .22).toFixed(2)}) y sale redondo`, radio(v, .22) < r0 * .62 && oval(v) < .05 && !v.roto, v);
const conCuello = v; u = soplada(); u.agarra('pinza', en(u, .4)); corre(2.5, () => ({}), u); pide(`sin girar, la aplasta (${oval(u).toFixed(2)})`, oval(u) > .12, u);
v = conCuello; let l0 = v.x[N]; v.pin.d = .3; corre(2.5, (t, v) => (v.pin && (v.pin.d = .3), G), v); pide(`tirando, se alarga (${l0.toFixed(2)} → ${v.x[N].toFixed(2)})`, v.x[N] > l0 + .08, v);
v = soplada(); corre(26, () => G, v); r0 = radio(v, .22); v.agarra('pinza', en(v, .22)); corre(3, () => G, v); pide('fría, la pinza casi no la mueve', r0 - radio(v, .22) < .02, v);
v = soplada(); l0 = v.x[N]; v.agarra('paleta', N); corre(2.5, () => G, v); const base = v.r.find((r, i) => i > 40 && v.x[i] > v.x[N] - .006); pide(`la paleta deja base plana (radio ${base.toFixed(2)})`, base > .14 && v.x[N] < l0, v); v.suelta();
corre(25, () => G, v); v.separa(); u = Vidrio.de(JSON.parse(JSON.stringify(v.guarda()))); pide('guardada y vuelta a sacar, es la misma', Math.max(...v.r.map((r, i) => Math.abs(r - u.r[i]))) < 1e-4 && u.labio > 3 && Math.abs(u.c[3 * K] - v.c[3 * K]) < 1e-3, v);
v = soplada(); let seg = 0; while (v.media > 715) { corre(1, () => G, v); seg++; } pide(`recién soplada, se puede guardar en ${seg} s`, seg < 26, v);
const P = new Float32Array(2 * (N + 1) * (M + 1) * 5), Q = new Float32Array(2 * (N + 1) * (M + 1) * 3); u.malla(P, Q, 0, 0); pide('y se puede dibujar', P.every(Number.isFinite) && Q.every(Number.isFinite), u);
v = new Vidrio; const t0 = performance.now(); v.agarra('pinza', 40); corre(5, () => G, v); console.log('ms por cuadro', ((performance.now() - t0) / 300).toFixed(2));
