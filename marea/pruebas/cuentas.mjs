// node marea/pruebas/cuentas.mjs: los números contra los conocidos
import { nivel, bulto, hora, fila, orilla, suelo, AMP, SOL_A, SOL_F, PI, TAU, ENTRE } from '../js/cuentas.js';
import { MUELLE_ALTO, BARCA } from './sitios.mjs';
let mal = 0; const pide = (q, ok, d = '') => { console.log(ok ? 'bien ' : 'MAL  ', q, d); if (!ok) mal++; }, cerca = (a, b, m) => Math.abs(a - b) <= m;
// el Sol contra la Luna: masa entre distancia al cubo
const f = (1.989e30 / 149.6e6 ** 3) / (7.342e22 / 384400 ** 3); pide('el Sol tira 0,46 veces lo que la Luna', cerca(SOL_F, f, .01), f.toFixed(3));
pide('dos bultos iguales, delante y detrás', bulto(1) === 1 && bulto(-1) === 1 && bulto(0) === -.5);
// pleamares en un día con la Luna quieta
const lu = PI / 2; let n = 0; for (let h = 0; h < 24; h += .1) { const a = SOL_A + h / 24 * TAU, d = .05 / 24 * TAU; if (nivel(a, lu, 1, 0) > nivel(a - d, lu, 1, 0) && nivel(a, lu, 1, 0) >= nivel(a + d, lu, 1, 0)) n++; } pide('dos pleamares al día', n === 2, n);
pide('entre pleamares pasan 12 horas y 25 minutos', cerca(ENTRE * 60, 745, 1), `${Math.floor(ENTRE)} h ${Math.round(ENTRE % 1 * 60)} min`);
pide('a las 12 el puerto mira al Sol', hora(SOL_A) === 12 && cerca(hora(SOL_A + PI / 2), 18, 1e-9));
const rango = l => { let a = 9, b = -9; for (let i = 0; i < 360; i++) { const v = nivel(i * PI / 180, l); a = Math.min(a, v); b = Math.max(b, v); } return [a, b, b - a]; };
const viva = rango(SOL_A), muerta = rango(SOL_A + PI / 2); pide('la viva sube casi el triple que la muerta', cerca(viva[2] / muerta[2], (1 + SOL_F) / (1 - SOL_F), .01), (viva[2] / muerta[2]).toFixed(2));
pide('en fila y en ángulo recto', cerca(fila(0), 1, 1e-9) && cerca(fila(PI / 2), 0, 1e-9));
pide('la viva tapa el muelle y la normal no', viva[1] > MUELLE_ALTO && AMP < MUELLE_ALTO, `${viva[1].toFixed(2)} · ${AMP}`);
pide('la barca se queda en seco y flota', suelo(...BARCA) > nivel(SOL_A, PI / 2, 1, 0) && suelo(...BARCA) < AMP - .15); pide('la orilla está donde toca el agua', cerca(suelo(orilla(.2, .4), .4), .2, .01)); pide('la orilla retrocede con la bajamar', orilla(-.35, 0) - orilla(.7, 0) > 2);
process.exitCode = mal ? 1 : 0; console.log(mal ? `${mal} mal` : 'todo bien');
