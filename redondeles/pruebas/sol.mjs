// Los números, sin pantalla: node redondeles/pruebas/sol.mjs
import { Sol, ANGULO, ALTURA, LUNA, corazon, estrella, superficie, normaliza } from '../js/sol.js';
let mal = 0; const ok = (n, v, x = '') => { if (!v) mal++; console.log(v ? 'bien' : 'MAL ', n, x); }, cerca = (a, b, e) => Math.abs(a - b) < e, asienta = s => { for (let i = 0; i < 40; i++) s.paso(); };
const s = new Sol(64), suma = () => { let t = 0; for (let i = 0; i < s.n; i++) t += s.p[i * 3 + 2]; return t; }, cada = f => Array.from({ length: s.n }, (_, i) => f(s.p[i * 3], s.p[i * 3 + 1], s.p[i * 3 + 2]));
ok('el Sol entero mide 1', cerca(s.area, 1, .01), s.area); ok('los pesos suman 1', cerca(suma(), 1, 1e-4)); ok('todos los puntos están dentro', cada((x, y) => Math.hypot(x, y) < 1).every(Boolean)); ok('están repartidos', Math.max(...cada((x, y, w) => w)) < 2.2 / 64, Math.max(...cada((x, y, w) => w)) * 64);
{ const q = s.rayos(), H = 12; let a = 1e9, b = -1e9; for (let i = 0; i < s.n; i++) { a = Math.min(a, q[i * 3] * H); b = Math.max(b, q[i * 3] * H); } const d = 2 * ANGULO * H / Math.sin(ALTURA); ok('desde 12 m, la mancha mide unos 14 cm', cerca(d, .1416, .001) && b - a > d * .82 && b - a < d, `${(d * 100).toFixed(1)} cm`); }
// Lo que se tapa, contra la fórmula de dos círculos que se cortan
for (const d of [.5, 1, 1.5]) { s.eclipse(d, 0); const r = LUNA, A = r * r * Math.acos((d * d + r * r - 1) / (2 * d * r)) + Math.acos((d * d + 1 - r * r) / (2 * d)) - .5 * Math.sqrt((-d + r + 1) * (d + r - 1) * (d - r + 1) * (d + r + 1)); ok(`con la Luna a ${d}`, cerca(s.area, 1 - A / Math.PI, .012), `${s.area.toFixed(3)} y ${(1 - A / Math.PI).toFixed(3)}`); }
s.eclipse(.6, 0); asienta(s); ok('los puntos se van a la media luna', cada((x, y) => Math.hypot(x - .6, y) > LUNA - .08).every(Boolean)); { const q = s.rayos(); let m = 0; for (let i = 0; i < s.n; i++) m -= q[i * 3] * q[i * 3 + 2]; ok('mordido por la derecha, la mancha cae a la derecha', m > 0); }
s.eclipse(0, 0); asienta(s); ok('en medio queda un anillo', cerca(s.area, 1 - LUNA ** 2, .02) && cada((x, y) => Math.hypot(x, y) > .8).filter(Boolean).length > 60, s.area);
s.silueta(corazon); asienta(s); ok('el corazón pesa parecido al Sol', s.area > .7 && s.area < 1.3, s.area); ok('y los pesos suman 1', cerca(suma(), 1, 1e-4));
ok('normaliza', cerca(Math.max(...normaliza(estrella, 2).map(p => Math.abs(p[0]))), 2, .01)); ok('superficie de un cuadrado', superficie([[0, 0], [2, 0], [2, 2], [0, 2]]) === 4);
console.log(mal ? mal + ' mal' : 'todo bien'); process.exit(mal ? 1 : 0);
