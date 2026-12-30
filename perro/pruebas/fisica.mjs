// node perro/pruebas/fisica.mjs: el motor del pelo y el agua, sin pantalla. Con «partida», además, un minuto jugado de principio a fin.
import { Bulto, azar } from '../js/bulto.js'; import { Pelo, K } from '../js/pelo.js'; import { Perro } from '../js/perro.js'; import { Juego, chorro } from '../js/juego.js';
let mal = 0; const pide = (q, ok, d = '') => { console.log(ok ? 'bien ' : 'MAL  ', q, d); if (!ok) mal++; }, f = (v, n = 3) => v.toFixed(n), dt = 1 / 60;

// ---------- un bloque peludo ----------
const nuevo = () => { const b = new Bulto([{ a: [-.8, 1.3, 0], b: [.8, 1.3, 0], ra: .5, rb: .5, ha: 1, hb: 1, g: 0 }], 2); b.malla(.07); return new Pelo(b, b.siembra(600, azar(1), () => 1, true).map(q => ({ ...q, cae: [-.3, -1, 0], L: .42 }))); };
const gira = (p, a) => { const c = Math.cos(a), s = Math.sin(a); p.b.M.set([1, 0, 0, 0, 0, c, -s, 1.3 - c * 1.3, 0, s, c, -s * 1.3], 12); p.b.pon(); }, pasa = (p, s, a = () => 0) => { for (let i = 0; i < s * 60; i++) { gira(p, a(i * dt)); p.paso(dt); } }, empapa = (p, q = () => true) => { for (let k = 0; k < 4; k++) for (let g = 0; g < p.n; g++) if (q(g)) p.moja(p.R[g * 3], p.R[g * 3 + 1], p.R[g * 3 + 2], .12, 5); };
const punta = (p, g) => (g * K + K - 1) * 3, media = (p, h, q = () => true) => { let s = 0, n = 0; for (let g = 0; g < p.n; g++) if (q(g)) { s += h(g); n++; } return s / n; };
const separa = p => media(p, g => { const k = punta(p, g); return p.b.dist(p.X[k], p.X[k + 1], p.X[k + 2]); }), cae = p => media(p, g => p.R[g * 3 + 1] - p.X[punta(p, g) + 1], g => Math.abs(p.N[g * 3 + 1]) < .4);
// Lo que más se mueve un nudo de un cuadro al siguiente
const tiembla = p => { let m = 0; const Y = p.X.slice(); for (let i = 0; i < 60; i++) { Y.set(p.X); gira(p, 0); p.paso(dt); for (let k = 0; k < Y.length; k++) m = Math.max(m, Math.abs(Y[k] - p.X[k])); } return m; };
{
  const p = nuevo(); p.ritmo = 230; pasa(p, 2); const cs = cae(p), ss = separa(p); pide('seco, no atraviesa el cuerpo', p.hondura() < .001, f(p.hondura())); pide('seco, reposa sin temblar', tiembla(p) < .002, f(tiembla(p), 5));
  empapa(p); pasa(p, 3); const cm = cae(p), sm = separa(p); pide('mojado cuelga más que seco', cm > cs + .02, `${f(cs)} → ${f(cm)}`); pide('y se pega al cuerpo', sm < ss * .75, `${f(ss)} → ${f(sm)}`); pide('mojado, no atraviesa el cuerpo', p.hondura() < .001, f(p.hondura())); pide('mojado, reposa sin temblar', tiembla(p) < .003, f(tiembla(p), 5));
  const a0 = p.total(), s0 = p.sale, e0 = p.seca; let gotas = 0, lejos = 0; pasa(p, 1.5, t => { gotas += p.salen.length; for (const q of p.salen) lejos = Math.max(lejos, Math.hypot(q.vx, q.vy, q.vz)); return .95 * Math.sin(t * 28.9) * Math.sin(Math.PI * t / 1.5) ** .6; }); const pierde = a0 - p.total(), sale = p.sale - s0 + p.seca - e0;
  pide('el agua que sale es la que pierde el pelo', Math.abs(pierde - sale) < a0 * 1e-4, `pierde ${f(pierde, 1)}, sale ${f(sale, 1)}`); pide('la sacudida le quita más de la mitad', pierde > a0 * .5, `${(pierde / a0 * 100).toFixed(0)} % en ${gotas} gotas`); pide('y las gotas salen deprisa', lejos > 8, f(lejos, 1)); pasa(p, 3); pide('tras la sacudida vuelve al reposo', tiembla(p) < .003, f(tiembla(p), 5));
}
{
  const p = nuevo(), der = g => p.P0[g * 3] > .15; empapa(p, der); pasa(p, 1); const m = media(p, g => p.mojado[g], der), s = media(p, g => p.mojado[g], g => p.P0[g * 3] < -.15); pide('se puede tener medio mojado', m > .5 && s < .05, `${f(m, 2)} y ${f(s, 2)}`);
  const q = nuevo(); empapa(q); pasa(q, 1); const a = q.total(); pasa(q, 1.5); const quieto = a - q.total(), r = nuevo(); empapa(r); pasa(r, 1); const b = r.total(); pasa(r, 1.5, t => .95 * Math.sin(t * 28.9)); pide('quieto gotea mucho menos que sacudido', quieto < (b - r.total()) * .6, `${f(quieto, 0)} contra ${f(b - r.total(), 0)}`);
  const h = nuevo(); pasa(h, 1); const v = separa(h); h.hueco.fill(1); pasa(h, 2); pide('ahuecado abulta el doble', separa(h) > v * 1.8, `${f(v)} → ${f(separa(h))}`);
}
// ---------- el perro ----------
{
  const p = new Perro, l = p.pelo, va = (s, q = {}) => { for (let i = 0; i < s * 60; i++) p.paso(dt, { quieto: true, ...q }); }; p.embarra(azar(3)); va(1); pide('perro: el pelo no atraviesa la piel', l.hondura() < .015, f(l.hondura())); for (let k = 0; k < 3; k++) for (let g = 0; g < l.n; g++) l.moja(l.R[g * 3], l.R[g * 3 + 1], l.R[g * 3 + 2], .1, 5); va(1.5); pide('perro mojado: tampoco', l.hondura() < .015, f(l.hondura()));
  const a = l.total(), s = l.sale, e = l.seca; p.pasa('sacude'); const giro = { cabeza: 0, cadera: 0 }; let peor = 0, malos = 0, n = 0; for (let i = 0; i < 135; i++) { p.paso(dt, { quieto: true }); if (Math.abs(p.onda(0, 1)) > .5 && !giro.cabeza) giro.cabeza = i; if (Math.abs(p.onda(.27, 1)) > .5 && !giro.cadera) giro.cadera = i; if (i % 5) continue; for (let g = 0; g < l.n; g++) for (let j = 1; j < K; j++) { const k = (g * K + j) * 3, d = -p.b.dist(l.X[k], l.X[k + 1], l.X[k + 2], l.grupo[g]); peor = Math.max(peor, d); n++; if (d > .05) malos++; } }
  pide('la onda va de la cabeza a la cola', giro.cadera > giro.cabeza + 10, `cadera ${giro.cadera - giro.cabeza} cuadros después`); pide('perro: el agua también cuadra', Math.abs(a - l.total() - (l.sale - s + l.seca - e)) < a * 1e-3, `${f(a - l.total(), 0)} de ${f(a, 0)}`); pide('en plena sacudida casi ninguno se mete', malos / n < .004, `${(malos / n * 100).toFixed(2)} % de los nudos; el peor, ${f(peor)}`); pide('nada se ha roto', !l.X.some(v => !isFinite(v)));
  for (const [q, sac] of [['quieto', 0], ['sacudiéndose', 1]]) { if (sac) p.pasa('sacude'); else va(1); const t = performance.now(); for (let i = 0; i < 100; i++) p.paso(dt, { quieto: true }); const ms = (performance.now() - t) / 100; pide(`milisegundos por cuadro, ${q}`, ms < 8, `${f(ms, 2)} con ${l.n} mechones de ${K} nudos`); }
}
// ---------- una partida ----------
if (process.argv.includes('partida')) for (const tapa of [true, false]) {
  const p = new Perro, j = new Juego(p), l = p.pelo, de = [2.2, .9, 3.2], R = azar(5); let g = 0, x = [0, 1.2, .5], T = 0, veces = 0; const ve = k => l.N[k * 3] * .6 + l.N[k * 3 + 1] * .25 + l.N[k * 3 + 2] * .77 > .08;
  for (let i = 0; i < 60 * 80 && j.fase != 'fin'; i++) {
    if (i % 12 == 0) { if (T <= -3.2 && j.limpio < .95) T = 1.8; let b = -1; for (let k = 0; k < l.n; k++) { if (!ve(k)) continue; const s = T > 0 ? l.barro[k] * (1 - l.blando[k]) + .3 * (1 - l.mojado[k]) + R() * .2 : l.barro[k] * l.blando[k] * 2 + (j.limpio > .95 ? l.mojado[k] : 0) + R() * .2; if (s > b) { b = s; g = k; } } } T -= dt;
    const o = [l.R[g * 3], l.R[g * 3 + 1], l.R[g * 3 + 2] + .1], m = { agua: null, frota: null, toalla: tapa && (p.fase == 'aviso' && p.tf > .5 || p.fase == 'sacude'), plano: { p: [2.4, 1.4, 2.8], n: [-.65, 0, -.76] }, asp: .5, cae: a => Math.abs(a[1] - 1.4) < 1.4 ? [R() * .5, R()] : null };
    if (!m.toalla) { if (T > 0) m.agua = { de, v: chorro(de, o, false) }; else { const n = x.map((a, k) => a + Math.max(-.1, Math.min(.1, (o[k] - a) * .25 + (k < 2 ? .08 * Math.sin(i * .42 + k) : 0)))); m.frota = { p: n, v: n.map((a, k) => (a - x[k]) * 60) }; x = n; } } j.paso(dt, m); veces += j.sucesos.filter(s => s.q == 'sacude').length; j.sucesos.length = 0;
  } pide(tapa ? 'una partida con toalla acaba bien' : 'y sin toalla, empapado', j.fase == 'fin' && j.nota.limpio > 80 && veces > 0 && (tapa ? !j.empapes : j.empapes > 0), `limpio ${j.nota.limpio}, seco ${j.nota.seco}, ${veces} sacudidas, ${j.empapes} empapadas, sobran ${f(j.nota.sobra, 0)} s`);
}
console.log(mal ? `${mal} mal` : 'todo bien'); process.exitCode = mal ? 1 : 0;
