import test from 'node:test'; import assert from 'node:assert/strict';
import { Pasta } from '../js/pasta.js'; import { W } from '../js/pasta-medidas.js';
const vueltas = (P, n) => { let X, Y; for (let i = 0; i < n; i++) { const a = i * 0.09, r = 60 + 70 * Math.sin(i * 0.013), x = 512 + Math.cos(a) * r * 1.3, y = 350 + Math.sin(a) * r; if (i) P.arrastra(X, Y, x, y, { id: 0, ancho: 27, largo: 11, giro: a * 0.3, aprieta: 0.6 }); X = x; Y = y; } };
test('remover no gana ni pierde pintura, y mezcla', () => {
  const P = new Pasta(); P.empieza(); const antes = P.cantidad; vueltas(P, 300); assert.ok(Math.abs(P.cantidad / antes - 1) < 1e-3); assert.ok(P.S.h.every((v) => v >= 0 && Number.isFinite(v)));
  const verdes = P.recoge().reduce((s, { rgb }) => { for (let i = 0; i < rgb.length; i += 4) if (rgb[i + 1] > rgb[i] + 25 && rgb[i + 1] > rgb[i + 2] + 10) s++; return s; }, 0); assert.ok(verdes > 500, `verdes: ${verdes}`);
});
test('en el canto de la losa tampoco', () => { const P = new Pasta(); for (let i = 0; i < 40; i++) P.chorro(W - 20, 100 + i * 4, 14, 'blanco', 1); const antes = P.cantidad; for (let i = 0; i < 30; i++) P.arrastra(W - 60, 100 + i * 5, W + 10, 110 + i * 5, { id: 1, ancho: 27, largo: 11, giro: 0, aprieta: 0.9 }); assert.ok(Math.abs(P.cantidad / antes - 1) < 1e-3); });
