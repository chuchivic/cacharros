// node --test desconchon/pruebas/color.test.mjs
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
globalThis.window = globalThis; (0, eval)(fs.readFileSync(new URL('../../mancha/js/pintura.js', import.meta.url), 'utf8').replace(/class Superficie/, 'class Superficie'));
const { dista, junta, PARED, IGUAL, css } = await import('../js/color.js');
const todas = n => { const r = []; const f = (g, i) => { if (i === 6) return r.push(g); for (let v = 0; v <= n[i]; v++) f([...g, v], i + 1); }; f([], 0); return r.filter(g => g.some(Boolean)); };
test('la luz de día da los colores del motor', () => assert.equal(css(PARED, 'dia'), globalThis.Pintura.css(PARED).replace(/ /g, '')));
test('de día sale con los cuatro tubos, y con la bombilla no sale nunca', () => {
  const dia = todas([10, 12, 12, 3, 0, 0]).filter(g => dista(junta(g), PARED, 'dia') < IGUAL); assert.ok(dia.length > 10);
  const min = Math.min(...dia.map(g => dista(junta(g), PARED, 'lampara'))); console.log('recetas de día', dia.length, 'la mejor de noche', min.toFixed(1)); assert.ok(min > IGUAL * 2);
});
test('con los tubos viejos se puede con las dos luces, con pocas gotas', () => {
  const v = todas([4, 2, 2, 0, 6, 10]).filter(g => ['dia', 'lampara'].every(l => dista(junta(g), PARED, l) < IGUAL)).sort((a, b) => a.reduce((x, y) => x + y) - b.reduce((x, y) => x + y));
  console.log('recetas', v.length, 'cortas', JSON.stringify(v.slice(0, 5))); assert.ok(v.length > 5);
});
