// Lo que hace el líquido cuando nadie lo toca. Escribe en m.auto (imanes) y m.Bu (campo de fondo).
const suave = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
const ven = (a, b, c, d, t) => suave(a, b, t) * (1 - suave(c, d, t));  // sube de a a b, baja de c a d
const C = 55, BC = Math.sqrt(2 * (1 + 1 / 6)), TAU = Math.PI * 2;

const PLATO = 46;
function plato(m, t) {
  t %= PLATO; const I = [];
  // 1. el charco entero se eriza de golpe, respira y se rinde
  let Bu = BC * (1.08 * ven(1.2, 4.2, 9.5, 11.5, t) + .08 * Math.sin(t * 2.6) * ven(4, 5, 8.5, 9.5, t));
  // 2. algo nada por debajo
  const s = ven(9.2, 11, 18.4, 20, t), a = (t - 10) * .92;
  if (s) I.push({ x: C + 20 * Math.sin(a), y: C + 14 * Math.sin(2 * a), tipo: 'punta', f: .85 * s });
  // 3. se parte en dos que dan vueltas, y luego en cinco
  const d = ven(18.6, 20, 26, 27.4, t), g = (t - 19) * .75, r = 4 + 17 * suave(19.4, 22.4, t);
  if (d) for (const k of [0, 1]) I.push({ x: C + r * Math.cos(g + k * Math.PI), y: C + r * Math.sin(g + k * Math.PI), tipo: 'punta', pol: k ? -1 : 1, f: .85 * d });
  const q = ven(26, 27.4, 34, 36, t), w = (t - 19) * .75 + .3 * (t - 26), z = 9 + 17 * suave(26.5, 29.5, t) * (1 - suave(32, 35, t));
  if (q) for (let k = 0; k < 5; k++) I.push({ x: C + z * Math.cos(w + k * TAU / 5), y: C + z * Math.sin(w + k * TAU / 5), tipo: 'aguja', pol: 1, f: .9 * q });
  // 4. todo vuelve al centro, corona y gran erizo que late
  const o = ven(34.5, 36, 38.6, 40, t); if (o) I.push({ x: C, y: C, tipo: 'anillo', f: .8 * o });
  const e = ven(38.6, 40.4, 44, 45.8, t); if (e) I.push({ x: C, y: C, tipo: 'electro', f: .85 * e, prof: .9 });
  m.auto = I; m.Bu = Math.max(0, Bu);
}
function columna(m, t) {
  // el núcleo respira: el líquido trepa por la espiral, aguanta arriba y se deja caer
  const u = t % 26; m.nucleoAuto = .12 + .8 * ven(.5, 9, 18, 23.5, u) + .05 * Math.sin(t * 3.3) * ven(9, 10, 17, 18, u);
  m.auto = []; m.Bu = 0;
}
function botella(m, t) {
  const u = t % 34, s = ven(.3, 2, 30, 32.5, u), a = u * .62, parte = ven(13, 16, 22, 25, u);
  const x = C + 15 * Math.sin(a) * (1 - parte), y = 55 + 20 * Math.sin(a * .73 + .6) * (1 - parte);
  m.auto = parte > .01
    ? [{ x: x - 17 * parte * Math.cos(a), y: y + 17 * parte * Math.sin(a), tipo: 'punta', f: .85 * s }, { x: x + 17 * parte * Math.cos(a), y: y - 17 * parte * Math.sin(a), tipo: 'punta', pol: -1, f: .85 * s * suave(0, .2, parte) }]
    : [{ x, y, tipo: 'punta', f: (.9 + .08 * Math.sin(u * 2.4)) * s }];
  m.Bu = 0;
}
export function coreografia(m, t) {
  if (m.esc === 'plato') plato(m, t); else if (m.esc === 'columna') columna(m, t); else if (m.esc === 'botella') botella(m, t);
  else { m.auto = []; m.Bu = 0; }
}
