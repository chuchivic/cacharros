// Todo lo impreso en la esfera y en el aro, medido sobre la foto enderezada. Unidades: milímetros.
export const R_ESFERA = 13.4, R_ARO = 18.8;
export const DEDUCIDOS = ['18', 'WE', '10', '31'];   // en la foto los tapa una aguja
const TAU = Math.PI * 2, ARENA = '#ead8b8', BLANCO = '#e6e2d6';
const lienzo = (c, R) => { const x = c.getContext('2d'), k = c.width / 2 / R; x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, c.width, c.height); x.setTransform(k, 0, 0, k, c.width / 2, c.height / 2); x.lineCap = 'butt'; return x; };   // y hacia abajo
const marcas = (x, cx, cy, n, r0, r1, w, color, salta) => { x.strokeStyle = color; x.lineWidth = w; for (let i = 0; i < n; i++) { if (salta?.(i)) continue; const a = i / n * TAU, s = Math.sin(a), c = -Math.cos(a); x.beginPath(); x.moveTo(cx + s * r0, cy + c * r0); x.lineTo(cx + s * r1, cy + c * r1); x.stroke(); } };
const texto = (x, t, cx, cy, alto, ancho, color, grueso = 5) => { // alto de las mayúsculas y ancho total, en mm
  x.save(); x.translate(cx, cy); x.fillStyle = color; x.textAlign = 'left'; x.textBaseline = 'alphabetic'; x.font = '100px Michroma, Arial, sans-serif'; const m = x.measureText(t), h = m.actualBoundingBoxAscent, w = m.actualBoundingBoxRight + m.actualBoundingBoxLeft; x.scale((ancho || w * alto / h) / w, alto / h); const X = -w / 2 + m.actualBoundingBoxLeft; if (grueso) { x.strokeStyle = color; x.lineWidth = grueso; x.lineJoin = 'round'; x.strokeText(t, X, h / 2); } x.fillText(t, X, h / 2); x.restore();
};
export function dibujoEsfera(c) {
  const x = lienzo(c, R_ESFERA);
  marcas(x, 0, 0, 60, 12.35, 13.1, 0.13, BLANCO);
  texto(x, 'VICEROY', 0, -6.85, 1.2, 11.2, ARENA); texto(x, 'WR 150FT', 0, -5.2, 0.86, 5.7, '#cf9a4a');
  marcas(x, -8, 0, 24, 3.55, 4.25, 0.15, BLANCO); for (const [t, a] of [['24', 0], ['06', 90], ['12', 180], ['18', 270]]) texto(x, t, -8 + 2.62 * Math.sin(a / 360 * TAU), -2.75 * Math.cos(a / 360 * TAU), 0.85, 1.42, BLANCO);
  marcas(x, 8, 0, 14, 3.55, 4.25, 0.16, BLANCO); 'SU MO TU WE TH FR SA'.split(' ').forEach((t, i) => { const a = i / 7 * TAU; texto(x, t, 8 + 2.55 * Math.sin(a), -2.7 * Math.cos(a), 0.82, t === 'MO' || t === 'WE' ? 1.5 : 1.28, BLANCO); });
  marcas(x, 0, 8, 31, 2.95, 3.45, 0.13, BLANCO); for (const [t, d] of [['10', 10], ['20', 20], ['31', 31]]) { const a = d / 31 * TAU; texto(x, t, 2.3 * Math.sin(a), 8 - 2.2 * Math.cos(a), 0.76, 1.3, BLANCO); }
}
// Cifras del aro: de un solo trazo, cuadradas y abiertas. Caja de 2,7 × 2,3 mm.
const CIFRA = {
  0: [[-1.35, -1.15], [1.35, -1.15], [1.35, 1.15], [-1.35, 1.15], 'z'],
  2: [[-1.35, -1.15], [1.35, -1.15], [1.35, -0.55], [-1.35, 0.7], [-1.35, 1.15], [1.35, 1.15]],
  3: [[-1.35, -1.15], [1.3, -1.15], [0.35, -0.1], [1.35, -0.1], [1.35, 1.15], [-1.35, 1.15]],
  4: [[0.75, 1.3], [0.75, -1.15], [-1.4, 0.5], [1.45, 0.5]],
  5: [[1.35, -1.15], [-1.35, -1.15], [-1.35, -0.1], [1.35, -0.1], [1.35, 1.15], [-1.35, 1.15]],
};
export function dibujoAro(c) {
  const x = lienzo(c, R_ARO), en = (m, f) => { x.save(); x.rotate(m / 60 * TAU); f(); x.restore(); };
  for (let m = 1; m <= 15; m++) en(m, () => { const g = m % 5 === 0; x.fillStyle = '#d61c1f'; x.beginPath(); x.roundRect(g ? -0.7 : -0.34, -(g ? 17.9 : 17.0), g ? 1.4 : 0.68, g ? 2.6 : 1.7, 0.14); x.fill(); });
  x.fillStyle = '#d61c1f'; x.beginPath(); x.moveTo(-1.35, -17.5); x.lineTo(1.35, -17.5); x.lineTo(0, -15.3); x.closePath(); x.fill();
  x.fillStyle = ARENA; for (const m of [25, 35, 45, 55]) en(m, () => x.fillRect(-0.56, -17.9, 1.12, 2.6));
  x.strokeStyle = ARENA; x.lineWidth = 0.46; x.lineJoin = 'round';
  for (const m of [20, 30, 40, 50]) en(m, () => { x.translate(0, -16.6); if (m < 50) x.rotate(Math.PI); String(m).split('').forEach((d, i) => { x.save(); x.translate(i ? 1.72 : -1.72, 0); x.beginPath(); for (const p of CIFRA[d]) p === 'z' ? x.closePath() : x.lineTo(...p); x.stroke(); x.restore(); }); });
}
export function dibujoPila(c) { const x = lienzo(c, 3); texto(x, '+', 0, -1.15, 0.8, 0.8, '#4b4d50', 0); texto(x, '1,55 V', 0, 0.35, 0.62, 3.1, '#4b4d50', 0); }
