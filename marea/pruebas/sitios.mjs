// Lo que las cuentas necesitan saber de la isla sin cargar three.js: se lee del propio puerto.js, para que no se separen
import { readFileSync } from 'node:fs';
const s = readFileSync(new URL('../js/puerto.js', import.meta.url), 'utf8');
export const MUELLE_ALTO = +s.match(/MUELLE = ([\d.]+)/)[1], BARCA = s.match(/this\.barcas = \[\[([\d.]+), ([\d.]+)/).slice(1, 3).map(Number);
