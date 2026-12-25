// Planos clave del prototipo. Azimut 180 es la vista de los dos aliados: Morphy enfrente, de espaldas al escenario.
const casilla = (c) => [c.charCodeAt(0) - 100.5, 0.35, 4.5 - +c[1]];
const F = (mira, az, el, ancho, mas = {}) => ({ mira: typeof mira === 'string' ? casilla(mira) : mira, az, el, ancho, ...mas });
export const PLANOS = [
  { id: 'palco', t: 0, foto: F([0, 1.6, 2], 186, 9, 17, { cy: 0.12 }), vertical: { ancho: 11.6, cy: 0.12 } },
  { id: 'morphy', t: 0, foto: F([0, 1.2, 0], -7, 15, 15, { cy: 0.04 }), vertical: { ancho: 10.8, cy: 0.1 } },
  { id: 'caballo', t: 18.55, foto: F('b5', 214, 15, 6.2), vertical: { ancho: 5.6 } },
  { id: 'dama', t: 31, foto: F([-2.5, 0.95, -3.5], 176.3, -4, 4.6, { cy: 0.12, cx: 0.06 }), vertical: { ancho: 3.3, cx: 0.001, cy: 0.1 }, aire: { candilejas: 0, luna: 0.85, sala: 0.34, brillo: { x: -3.3, y: 2.1, z: -5.6, v: 9 } } },
  { id: 'mate', t: 33, cerco: 1, foto: F([0, 0.7, -3], 172, 12, 6.4, { cy: 0.1 }), vertical: { ancho: 5.2, cy: 0.08 }, aire: { telon: 0.72, candilejas: 0.9, luna: 0.6, sala: 0.8, congela: 0.55 } },
];
