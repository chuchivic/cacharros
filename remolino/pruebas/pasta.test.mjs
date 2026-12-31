import test from 'node:test'; import assert from 'node:assert/strict';
import { Pasta } from '../js/pasta.js'; import { W } from '../js/pasta-medidas.js';
const FILO = { id: 0, ancho: 27, largo: 11, giro: 0, aprieta: 0.6, plano: 0.4 }, carga = (P) => P.utiles[0]?.v.reduce((a, b) => a + b, 0) ?? 0, igual = (P, antes) => assert.ok(Math.abs(P.cantidad / antes - 1) < 1e-3, `${antes} → ${P.cantidad}`);
const vueltas = (P, n) => { let X, Y; for (let i = 0; i < n; i++) { const a = i * 0.09, r = 60 + 70 * Math.sin(i * 0.013), x = 512 + Math.cos(a) * r * 1.3, y = 350 + Math.sin(a) * r; if (i) P.arrastra(X, Y, x, y, { ...FILO, giro: a * 0.3 }); X = x; Y = y; } };
for (const d of [0, 0.6, 1]) test(`dureza ${d}: remover no gana ni pierde pintura, y mezcla`, () => {
  const P = new Pasta(); P.dureza = d; P.empieza(); const antes = P.cantidad; vueltas(P, 300); igual(P, antes); assert.ok([...P.S.h, ...P.utiles[0].v].every((v) => v >= -1e-4 && Number.isFinite(v)));
  const verdes = P.recoge().reduce((s, { rgb }) => { for (let i = 0; i < rgb.length; i += 4) if (rgb[i + 1] > rgb[i] + 25 && rgb[i + 1] > rgb[i + 2] + 10) s++; return s; }, 0); assert.ok(verdes > 500, `verdes: ${verdes}`);
});
test('lo que se limpia sin querer vuelve igual', () => { const P = new Pasta(); P.empieza(); vueltas(P, 40); const h = P.S.h.slice(), k = P.S.k.slice(); P.limpia(); assert.equal(P.S.h.some((v) => v > 0), false); P.limpia(); assert.ok(P.recupera()); assert.deepEqual(P.S.h, h); assert.deepEqual(P.S.k, k); assert.equal(P.recupera(), false); });
test('en el canto de la losa tampoco', () => { const P = new Pasta(); for (let i = 0; i < 40; i++) P.chorro(W - 20, 100 + i * 4, 14, 'blanco', 1); const antes = P.cantidad; for (let i = 0; i < 30; i++) P.arrastra(W - 60, 100 + i * 5, W + 10, 110 + i * 5, { ...FILO, aprieta: 0.9 }); igual(P, antes); });
test('de canto carga, plana extiende, y el trapo la deja limpia', () => {
  const P = new Pasta(); P.empieza(); const antes = P.cantidad; for (let i = 0; i < 6; i++) P.arrastra(420, 400 + i * 14, 620, 400 + i * 14, { ...FILO, giro: Math.PI / 2, plano: 0, aprieta: 0.8 }); const llena = carga(P); assert.ok(llena > 1500, `carga ${llena}`);
  P.arrastra(150, 620, 850, 620, { ...FILO, giro: Math.PI / 2, plano: 1 }); assert.ok(carga(P) < llena * 0.75, `${llena} → ${carga(P)}`); igual(P, antes); P.seca(0); assert.equal(carga(P), 0);
});
test('los hilos se llevan pintura y la devuelven, y dejan un pico', () => {
  for (const d of [0, 1]) { const P = new Pasta(); P.dureza = d; P.empieza(); const antes = P.cantidad; for (let i = 0; i < 4; i++) P.arrastra(430, 420 + i * 14, 600, 420 + i * 14, { ...FILO, giro: Math.PI / 2 });
    const n = P.S.h.indexOf(P.S.h.slice(440 * W + 500, 440 * W + 560).reduce((a, b) => Math.max(a, b)), 440 * W + 500), x = n % W, y = n / W | 0, h0 = P.S.h[n], r = P.saca({ id: 1, x, y, util: 0, col: 24, v: 120 }); assert.ok(r.v > 5); assert.equal(r.abajo.length, 3); igual(P, antes);
    for (let i = 0; i < 6; i++) P.tira({ x, y, mm: 1, r: d ? 5.5 : 10 }); assert.ok(P.S.h[n] > h0 + (d ? 1.5 : 0.3), `pico ${h0} → ${P.S.h[n]}`); P.cae({ id: 1, x, y, x2: x + 30, y2: y + 8, parte: 0.5, util: 0, col: 24 }); igual(P, antes); assert.equal(Object.keys(P.aire).length, 0); }
});
const PALA = { id: 0, ancho: 27, largo: 11, giro: 0, aprieta: 0.6, sube: Math.PI / 2 }, pasada = (d, dy, alza, giro = 0, sube = PALA.sube) => { const P = new Pasta(); P.dureza = d; for (let y = 350; y < 420; y += 6) for (let x = 450; x < 575; x += 5) P.chorro(x, y, 12, 'amarillo', 0.5); const antes = P.cantidad; for (let i = 0; i < 24; i++) P.arrastra(512, 385 - dy * (100 - i * 8), 512, 385 - dy * (92 - i * 8), { ...PALA, alza, giro, sube }); igual(P, antes); return carga(P); };
for (const d of [0, 0.6, 1]) test(`pala, dureza ${d}: empujando carga y tirando extiende`, () => { const va = pasada(d, -1, 0.5), viene = pasada(d, 1, 0.5); assert.ok(va > 900 && va > viene * 2.5, `empuja ${va}, tira ${viene}`); });
test('pala: con la hoja al revés, también al revés; y tumbada carga menos', () => { const a = pasada(0.6, 1, 0.5, 0, -Math.PI / 2), b = pasada(0.6, -1, 0.5, 0, -Math.PI / 2); assert.ok(a > b * 2.5, `${a} ${b}`); assert.ok(pasada(0.6, -1, 0.08) < a * 0.6); });
for (const [n, F, puas] of [['fino', { ancho: 40, largo: 5, puas: 8, diente: 3.4 }, 10], ['ancho', { ancho: 42.5, largo: 6, puas: 17, diente: 7.5 }, 5]]) test(`peine ${n}: un surco por púa, sin ganar ni perder pintura`, () => {
  const P = new Pasta(); for (let y = 330; y < 440; y += 6) for (let x = 430; x < 600; x += 5) P.chorro(x, y, 12, 'amarillo', 0.4); const antes = P.cantidad; for (let y = 300; y < 460; y += 8) P.arrastra(512, y, 512, y + 8, { ...F, id: 0, giro: 0, aprieta: 0.7 }); igual(P, antes); assert.equal(carga(P), 0);
  const fila = (x) => { let s = 0; for (let y = 370; y < 400; y++) s += P.S.h[y * W + Math.round(x)]; return s / 30; }; let bien = 0; for (let i = 0; i < puas; i++) { const c = 512 - F.ancho + (i + 0.5) * F.puas; if (fila(c) < 0.6 * (fila(c - F.puas / 2) + fila(c + F.puas / 2)) / 2) bien++; } assert.equal(bien, puas, `surcos: ${bien}`);
});
