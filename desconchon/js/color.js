// El color según la luz. El motor da ocho bandas por pigmento; aquí se miran con luz de día o con una bombilla.
const { mezcla, PIG } = globalThis.Pintura;
const refl = q => 1 + q - Math.sqrt(q * q + 2 * q);
const X = [.1344, .2908, .0049, .2904, .9163, .8544, .1649, .0114], Y = [.004, .06, .323, .954, .87, .381, .061, .0041], Z = [.6456, 1.6692, .272, .0203, .0017, .0002, 0, 0];
const LUZ = { dia: [93.4, 117.8, 109.4, 104.4, 95.8, 87.7, 80.2, 71.6], lampara: [21, 37.8, 59.9, 86, 114.4, 142.1, 167.7, 190] };   // D65 e iluminante A
const por = (m, v) => m.map(f => f.reduce((s, a, i) => s + a * v[i], 0)), sum = l => l.reduce((a, b) => a + b);
const BR = [[.8951, .2664, -.1614], [-.7502, 1.7135, .0367], [.0389, -.0685, 1.0296]], RB = [[.98699, -.14705, .15996], [.43231, .51836, .04929], [-.00853, .04004, .96849]];
const SRGB = [[3.2406, -1.5372, -.4986], [-.9689, 1.8758, .0415], [.0557, -.2040, 1.0570]], D65 = [.9505, 1, 1.089], A = [1.0985, 1, .3558];

// Cada banda, en X, Y y Z sobre el blanco de esa luz
const RELATIVA = Object.fromEntries(Object.entries(LUZ).map(([n, l]) => [n, [X, Y, Z].map(c => { const f = c.map((v, i) => v * l[i]), s = sum(f); return f.map(v => v / s); })]));
// Y a pantalla. El ojo se hace a la bombilla, pero no del todo: queda un aire cálido
export const MATRIZ = Object.fromEntries(Object.keys(LUZ).map(n => {
  const blanco = n === 'dia' ? D65 : A, ojo = .86, g = por(BR, D65).map((d, i) => ojo * d / por(BR, blanco)[i] + 1 - ojo);
  return [n, Array.from({ length: 8 }, (_, b) => por(SRGB, por(RB, por(BR, blanco.map((w, i) => RELATIVA[n][i][b] * w)).map((v, i) => v * g[i]))))];
}));
export const CURVA = Uint8Array.from({ length: 4097 }, (_, i) => { const v = i / 4096; return Math.round(255 * (v <= .0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - .055)); });
export const css = (k, luz) => { const o = [0, 0, 0]; for (let b = 0; b < 8; b++) { const R = refl(k[b] / k[8]); for (let i = 0; i < 3; i++) o[i] += MATRIZ[luz][b][i] * R; } return `rgb(${o.map(v => CURVA[Math.max(0, Math.min(1, v)) * 4096 | 0])})`; };

export const lab = (k, luz) => { const f = t => t > .008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116, [x, y, z] = RELATIVA[luz].map(c => f(c.reduce((s, v, b) => s + v * refl(k[b] / k[8]), 0))); return [116 * y - 16, 500 * (x - y), 200 * (y - z)]; };
export const dista = (a, b, luz) => { const p = lab(a, luz), q = lab(b, luz); return Math.hypot(...p.map((v, i) => v - q[i])); };
export const IGUAL = 1.9;   // por debajo, a simple vista no se distingue el parche
// Qué le pasa al parche, en palabras
export const falla = (parche, pared, luz) => { const p = lab(parche, luz), q = lab(pared, luz), d = p.map((v, i) => v - q[i]), i = d.map(Math.abs).reduce((m, v, j, l) => v > l[m] ? j : m, 0);
  return [['más oscuro', 'más claro'], ['más verde', 'más rojizo'], ['más azul', 'más amarillo']][i][+(d[i] > 0)]; };

// Los tubos. Los dos últimos son los de quien pintó la pared
export const TUBOS = [['Blanco', 'blanco'], ['Amarillo', 'amarillo'], ['Azul', 'cobalto'], ['Rojo', 'laca'], ['Ocre', 'ocre'], ['Viridiana', 'viridiana']].map(([nombre, p]) => ({ nombre, k: PIG[p], p }));
export const deAhora = 4, RECETA = { viridiana: 5, ocre: 3, blanco: 2 }, PARED = mezcla(RECETA);
export const junta = gotas => mezcla(Object.fromEntries(TUBOS.map((t, i) => [t.p, gotas[i]]).filter(e => e[1] > 0)));
