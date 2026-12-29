// node taller/muebles.mjs : tapa los muebles del fondo con la misma tela y guarda cómo quedan en datos/muebles.bin
// Formato: por mueble, 60 × 60 puntos en enteros de 16 bits (décimas de milímetro)
import { writeFileSync } from 'node:fs';
import { caja, torno, cuerpo, campo } from '../js/formas.js';
import { Sabana, pon, SATEN } from '../js/sabana.js';
const M = 60, muebles = [
  [2.15, [caja([.42, .21, .4], { en: [0, .21, 0], r: .05 }), caja([.42, .52, .1], { en: [0, .56, -.32], r: .08, gira: [-8, 0, 0] }), caja([.1, .31, .4], { en: [-.38, .31, 0], r: .07 }), caja([.1, .31, .4], { en: [.38, .31, 0], r: .07 })]],
  [2.5, [caja([.3, .85, .2], { en: [0, .85, 0], r: .02 }), torno([[0, -.1], [.3, -.1, 1], [.3, .1, 1], [0, .1]], { en: [0, 1.72, 0], gira: [90, 0, 0] })]],
  [2.5, [caja([.55, .42, .25], { en: [0, .42, 0], r: .02 }), caja([.34, .4, .03], { en: [0, 1.25, -.12], r: .02, gira: [-6, 0, 0] }), torno([[0, 0], [.07, 0, 1], [.1, .12], [.03, .28], [.05, .34, 1], [0, .34]], { en: [.38, .84, .05] })]]
];
const D = new Int16Array(muebles.length * M * M * 3);
muebles.forEach(([lado, piezas], i) => {
  const F = campo(cuerpo(piezas), .02, .06), B = pon(F, { p: [0, 0, 0] }), h = lado / 2;
  const t = new Sabana({ cols: M, rows: M, ancho: lado, alto: lado, coloca: (u, v) => [(u - h) * .98, F.o[1] + F.n[1] * F.vox + .05 + .03 * Math.sin(u * 5 + v * 3) + .02 * Math.sin(v * 9), (v - h) * .98] }); t.cuerpos = [B]; t.mesa = false;
  const f = { n: 10, g: [0, -9.8, 0], mat: { ...SATEN, dobla: .03 }, plano: { n: [0, 1, 0], d: 0 }, dedos: [], choque: true, fuerza: 1 }; for (let c = 0; c < 260; c++) { if (c == 100) t.centra = 0; t.avanza(f); }
  for (let k = 0; k < M * M * 3; k++) D[i * M * M * 3 + k] = Math.round(t.x[k] * 1e4);
});
writeFileSync(new URL('../datos/muebles.bin', import.meta.url), D); console.log(D.byteLength, 'bytes');
