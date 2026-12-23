// Topónimos inventados, pero con raíces de verdad. La misma semilla da los mismos nombres.
import { azar } from './azar.js';
const elige = (r, a) => a[(r() * a.length) | 0];
const RAIZ = ['Valde', 'Fuen', 'Monte', 'Villa', 'Torre', 'Peña', 'Robledo', 'Hoya', 'Riba', 'Casta', 'Navala', 'Somo', 'Quinta', 'Aldea', 'Cabeza'];
const FIN = ['rroyo', 'clara', 'mora', 'negra', 'luenga', 'seca', 'hermosa', 'fría', 'vieja', 'frades', 'gansa', 'zuela', 'corza', 'sauce', 'mimbre'];
const PUEBLO = ['Aguasmansas', 'Vadohondo', 'Ribalta', 'Molinillo', 'Sotoluengo', 'Pontezuela', 'Orillares', 'Navalagua', 'Chopera', 'Barrizales', 'Tardelcampo', 'Secanillo', 'Remansos', 'Villavado', 'Presarrota', 'Gravera de Arriba'];
const RIO = ['Tarmo', 'Alhabe', 'Duernas', 'Guadiela', 'Ormaz', 'Riaza', 'Turbio', 'Sil Chico', 'Arlanza', 'Manubles', 'Jarama Viejo', 'Tirón', 'Najerón', 'Cega', 'Bernesgo', 'Lobos'];
const TIPO = { montana: ['Sierra', 'Valle', 'Montes'], volcan: ['Caldera', 'Volcán', 'Malpaís'], meseta: ['Páramo', 'Mesa', 'Alcarria'], isla: ['Isla', 'Islote', 'Peñón'], azar: ['Valle', 'Tierras', 'Comarca', 'Hoya'] };

export function bautiza(tipo, semilla) {
  const r = azar(semilla * 31 + tipo.length * 977);
  const lugar = elige(r, RAIZ) + elige(r, FIN);
  const t = elige(r, TIPO[tipo]);
  return {
    valle: `${t} de ${lugar}`,
    rio: elige(r, RIO),
    pueblos: PUEBLO.map((p) => [r(), p]).sort((a, b) => a[0] - b[0]).map((p) => p[1]),
  };
}

/** "del norte", "del sureste"... según dónde caiga en el bloque. */
export function rumbo(x, y, n = 256) {
  const dx = x / n - 0.5, dy = y / n - 0.5;
  if (Math.hypot(dx, dy) < 0.13) return 'del centro';
  const a = Math.round(Math.atan2(dy, dx) / (Math.PI / 4));
  return { 0: 'del este', 1: 'del sureste', 2: 'del sur', 3: 'del suroeste', 4: 'del oeste', '-4': 'del oeste', '-3': 'del noroeste', '-2': 'del norte', '-1': 'del noreste' }[a];
}
