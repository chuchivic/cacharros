// node luna/pruebas/cuentas.mjs: los números que se dicen, contra los conocidos.
import { REAL, ROCHE, TIERRA, caben, angulo, marea, sube, luz } from '../js/cuentas.js';
let mal = 0; const pide = (q, v, a, b) => { const ok = v >= a && v <= b; console.log(ok ? 'bien ' : 'MAL  ', q, v.toFixed(3)); if (!ok) mal++; };
pide('caben 29 Tierras y media', caben(REAL), 29.45, 29.6); pide('la Luna de verdad mide medio grado', angulo(REAL) * 180 / Math.PI, .49, .55); pide('la luz tarda 1,3 s de suelo a suelo', luz(), 1.24, 1.31); pide('límite de Roche, unos 18.400 km', ROCHE * TIERRA, 18000, 18700); pide('a la mitad de distancia, ocho veces más marea', marea(REAL / 2), 7.99, 8.01); pide('marea de verdad en mar abierto, unos 27 cm', sube(REAL), .26, .28);
process.exitCode = mal ? 1 : 0; console.log(mal ? `${mal} mal` : 'todo bien');
