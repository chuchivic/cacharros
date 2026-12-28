// node --test mancha/pruebas/juego.test.mjs
import test from 'node:test'; import assert from 'node:assert/strict';
import { mezcla, toca, mancha, ganado, tablero, resuelve, CASILLAS, N } from '../js/juego.js';
const lleno = c => new Uint8Array(CASILLAS).fill(c);
test('las nueve combinaciones de último tubo y tubo nuevo', () => {
  assert.deepEqual([0, 1, 2].map(a => [0, 1, 2].map(b => mezcla(a, b))), [[0, 3, 4], [3, 1, 5], [4, 5, 2]]);
});
test('traga las del color que la tocan y las unidas a ellas, no en diagonal', () => {
  const g = lleno(1); g[0] = 0; g[1] = 4; g[2] = 4; g[N + 2] = 4; g[2 * N + 3] = 4;
  const s = toca({ g, ultimo: 0 }, 2); assert.equal(s.g[0], 4); assert.deepEqual([...mancha(s.g).cola].sort((a, b) => a - b), [0, 1, 2, N + 2]); assert.equal(g[0], 0);
});
test('amarillo sobre amarillo puro no gasta', () => { const g = lleno(1); g[0] = 0; assert.equal(toca({ g, ultimo: 0 }, 0), null); });
test('de verde con azul, tocar amarillo deja verde y cambia el último tubo', () => {
  const g = lleno(1); g[0] = 4; const s = toca({ g, ultimo: 2 }, 0); assert.equal(s.g[0], 4); assert.equal(s.ultimo, 0);
});
test('ganar', () => { assert.ok(ganado(lleno(3))); const g = lleno(3); g[99] = 1; assert.ok(!ganado(g)); g[0] = 1; });
test('300 tableros: esquina pura, solución que gana de verdad, y siempre la misma', () => {
  let suma = 0, max = 0, min = 99;
  for (let i = 1; i <= 300; i++) { const e = tablero(i * 7919), p = resuelve(e); assert.ok(e.g[0] < 3); assert.ok(p);
    let s = e; for (const t of p) { assert.ok(!ganado(s.g)); s = toca(s, t); assert.ok(s); } assert.ok(ganado(s.g)); suma += p.length; max = Math.max(max, p.length); min = Math.min(min, p.length);
    if (i < 20) assert.deepEqual(resuelve(tablero(i * 7919)), p); }
  console.log('media', suma / 300, 'de', min, 'a', max);
});
