// Las manos que hay, en el orden en que cambian al cerrar y abrir el puño
import { relojeria, tendones } from './relojeria.js';
import { hueso } from './hueso.js';
import { madera } from './madera.js';
export const TIPOS = ['relojeria', 'hueso', 'madera'];
export function construir(tipo, p, calidad, op) { if (tipo === 'hueso') return hueso(p, calidad, op); if (tipo === 'madera') return madera(p, calidad, op); const g = relojeria(p, calidad, op); g.tipo = 'relojeria'; g.tend = tendones(p); return g; }
