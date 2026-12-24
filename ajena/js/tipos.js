// Las manos que hay, en el orden en que cambian al cerrar y abrir el puño
import { relojeria, tendones } from './relojeria.js';
import { hueso } from './hueso.js';
import { madera } from './madera.js';
import { porcelana } from './porcelana.js';
import { raices } from './raices.js';
export const TIPOS = ['relojeria', 'hueso', 'madera', 'porcelana', 'raices'];
const HAZ = { hueso, madera, porcelana, raices };
export function construir(tipo, p, calidad, op) { if (HAZ[tipo]) return HAZ[tipo](p, calidad, op); const g = relojeria(p, calidad, op); g.tipo = 'relojeria'; g.tend = tendones(p); return g; }
