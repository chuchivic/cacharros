// node --test que-no-se-mojen/pruebas/techo.test.mjs
import test from 'node:test'; import assert from 'node:assert/strict';
import { Techo, Piso } from '../js/techo.js';
const dedos = (t, paso) => { for (let i = 0; i < 4; i++) t.capsula(i * paso, 0.1, 0, 0.008, i * paso, 0.1, -0.08, 0.007); };
test('entre los dedos abiertos llueve y bajo los dedos no', () => { const t = new Techo(); dedos(t, 0.028); assert.ok(t.debajo(0.028, -0.04) < 0.1); assert.equal(t.debajo(0.042, -0.04), 9); });
test('con los dedos juntos no pasa nada', () => { const t = new Techo(); dedos(t, 0.014); for (let x = 0; x < 0.042; x += 0.002) assert.ok(t.debajo(x, -0.04) < 9, `gotea en ${x}`); });
test('por encima de la mano no se está a cubierto', () => { const t = new Techo(); t.capsula(0, 0.03, 0, 0.02, 0.03, 0.03, 0, 0.02); assert.equal(t.cubre(0.015, 0, 0.044), 0); t.limpia(); t.capsula(0, 0.1, 0, 0.02, 0.03, 0.1, 0, 0.02); assert.equal(t.cubre(0.015, 0, 0.044), 1); });
test('al quitar la mano no queda techo, y fuera de la mesa no falla', () => { const t = new Techo(); dedos(t, 0.02); t.capsula(-3, 0.1, 0, 0.02, -2.9, 0.1, 0, 0.02); t.capsula(0.48, 0.1, 0.3, 0.05, 0.7, 0.1, 0.5, 0.05); t.limpia(); assert.ok(t.alto.every((v) => v === 0)); assert.ok(t.tex.every((v) => v === 0)); assert.equal(t.debajo(9, 9), 9); });
test('el suelo se moja con las gotas y se seca sin ellas', () => { const p = new Piso(), c = 250 * 90 + 125; p.gota(c, 1); for (let i = 0; i < 4; i++) p.seca(0.01, 0.2); assert.ok(p.tex[c] > 200); for (let i = 0; i < 4 * 100; i++) p.seca(0.05, 0.2); assert.equal(p.tex[c], 0); });
