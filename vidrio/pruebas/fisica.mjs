// node vidrio/pruebas/fisica.mjs — lo que tiene que hacer el vidrio, sin pantalla
import { Vidrio, N, K } from '../js/fisica.js';
const cuenta = (nombre, seg, f, cada = 2) => { const v = new Vidrio(); let th = 0, t = 0; console.log('\n' + nombre); for (; t < seg && !v.roto; t += 1 / 60) { const o = f(t, v); th += (o.w || 0) / 60; v.paso(1 / 60, { th, ...o }); if (Math.abs(t % cada) < 1 / 60) dice(v, t); } dice(v, t); return v; };
const dice = (v, t) => { const c = v.centro(0, 0), R = Math.max(...v.r); console.log(`${t.toFixed(1)}s T ${v.media.toFixed(0)} (punta ${v.T[N].toFixed(0)}) R ${R.toFixed(3)} largo ${v.x[N].toFixed(3)} caída ${(Math.atan2(-Math.hypot(v.c[3 * K + 1], v.c[3 * K + 2]), v.c[3 * K]) * 57.3).toFixed(0)}° grosor ${v.hMin.toFixed(3)} cuello ${v.rCuello?.toFixed(3)} masa ${(v.v.reduce((a, b) => a + b) / v.masa).toFixed(3)} V ${(v.volumen() / v.V).toFixed(3)} ${v.roto || ''}`); if (![...v.x, ...v.r, ...v.T, ...v.c].every(Number.isFinite)) throw Error('se ha ido a infinito'); };
let v = cuenta('quieta', 30, () => ({})); 
v = cuenta('girando, sin soplar', 50, () => ({ w: 4 }), 5);
v = cuenta('girando y soplando', 40, () => ({ w: 4, soplo: 1 }));
v = cuenta('sopla dos segundos de cada cuatro', 40, t => ({ w: 4, soplo: t % 4 < 2 ? 1 : 0 }));
v = cuenta('sin girar y soplando', 20, () => ({ soplo: 1 }));
v = cuenta('se enfría y vuelve al horno', 60, t => ({ w: 4, p: t > 30 ? 1.2 : 0 }), 4);
v = cuenta('muy deprisa', 20, t => ({ w: 14 , p: t<8?1.2:0}), 3);
const t0 = performance.now(); v = new Vidrio(); for (let i = 0; i < 600; i++) v.paso(1 / 60, { w: 4, th: i / 15 }); console.log('\nms por cuadro', ((performance.now() - t0) / 600).toFixed(2));
cuenta('olvidada en el horno', 30, () => ({ p: 1.15 }));
cuenta('recalentar tras 25 s', 45, t => ({ w: 4, p: t > 25 ? 1.15 : 0 }), 3);
// Lo que no puede fallar
const pide = (que, ok) => { console.log(ok ? 'bien ' : 'MAL  ', que); if (!ok) process.exitCode = 1; }, corre = (s, f) => { const v = new Vidrio(); let th = 0; for (let t = 0; t < s && !v.roto; t += 1 / 60) { const o = f(t); th += (o.w || 0) / 60; v.paso(1 / 60, { th, ...o }); } return v; };
const baja = v => Math.hypot(v.c[3 * K + 1], v.c[3 * K + 2]), quieta = corre(8, () => ({})), gira = corre(8, () => ({ w: 4 })); console.log('');
pide('quieta se descuelga y girando no', baja(quieta) > 3 * baja(gira));
pide('olvidada en el horno, se cae', corre(30, () => ({ p: 1.15 })).roto == 'cae');
pide('a medio horno, también se cae y no revienta', corre(60, () => ({ p: .9 })).roto == 'cae');
pide('girando en el horno, aguanta', !corre(40, () => ({ w: 4, p: 1.15 })).roto);
pide('soplar sin parar en caliente la revienta', corre(20, t => ({ w: 4, p: .9, soplo: 1 })).roto == 'revienta');
pide('un soplido fuera del horno se frena solo', !corre(30, () => ({ w: 4, soplo: 1 })).roto);
