// El tráfico sin pantalla: circula solo, se atasca con un toque y un coche paciente lo deshace. node atasco/pruebas/trafico.mjs
import { Trafico } from '../js/trafico.js'; const dt = 1 / 30; let mal = 0; const ok = (n, v, x = '') => { if (!v) mal++; console.log(v ? 'bien' : 'MAL ', n, x); };
const anda = (T, s, f) => { for (let t = 0; t < s; t += dt) { if (f?.(t) === true) return t; T.paso(dt); } return Infinity; }, media = L => L.reduce((a, b) => a + b, 0) / L.length;
// las manos: quien pisa siempre, quien va pegado como los demás y quien deja hueco
export const MANOS = { nadie: null, pisa: () => true, pegado: (T, i) => T.hueco(i) > 3 + T.c[i].v * .5, paciente: (T, i) => T.c[i].v < T.crucero() * .6 && T.hueco(i) > 3.5 };
const TOPE = 100, acaba = (T, yo, mano, pide) => { const v = T.crucero(), m = MANOS[mano]; yo.mio = !!m; let bien = 0, t0 = 0; return anda(T, TOPE, t => { if (m) yo.gas = m(T, T.c.indexOf(yo)); if (t > 12) t0 = 1; bien = T.minima() > v * .33 ? bien + dt : 0; return bien > pide; }); };
const toque = (n, mano) => { const T = new Trafico(n), c = T.c[0]; anda(T, 4); c.toca = 1.5; anda(T, 40); return acaba(T, c, mano, 5); };
// las rondas siguientes: todo va fluido y entra uno que se cala
const entra = (n, mano) => { const T = new Trafico(n - 1), yo = T.c[3]; anda(T, 4); let c = null, e = anda(T, 40, () => !!(c = T.mete(14))); if (!c) return NaN; const m = MANOS[mano]; yo.mio = !!m; anda(T, 1.5, () => { if (m) yo.gas = m(T, T.c.indexOf(yo)); }); c.toca = 3; return acaba(T, yo, mano, 10); };
const pinta = L => { const q = L.filter(Number.isFinite); return `${q.length}/${L.length}${q.length ? ' ' + media(q).toFixed(0) + 's' : ''}`; };
for (const n of [15, 16, 17, 18, 19, 20]) {
  const R = {}; let x = ''; for (const [f, fn] of Object.entries({ toque, entra })) { x += ` | ${f}:`; for (const m in MANOS) { const L = R[f + m] = [0, 1, 2].map(() => fn(n, m)); x += ` ${m} ${pinta(L)}`; } } const h = k => R[k].filter(Number.isFinite).length;
  ok(n + ' coches', !h('toquenadie') && !h('toquepisa') && h('toquepaciente') == 3 && !h('entranadie') && !h('entrapisa') && h('entrapaciente') == 3, x);
}
{ const T = new Trafico(12); anda(T, 4); T.c[0].toca = 1.5; anda(T, 60); ok('con doce se arregla solo', !T.parados()); }
{ let m = 1; for (let k = 0; k < 6; k++) { const T = new Trafico(15); anda(T, 60); m = Math.min(m, T.minima() / T.crucero()); } ok('sin tocar nada, fluye', m > .8, m.toFixed(2)); }
process.exit(mal ? 1 : 0);
