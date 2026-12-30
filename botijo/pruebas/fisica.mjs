// node botijo/pruebas/fisica.mjs: días enteros de botijo sin pantalla, y el experimento de laboratorio de Pinto y Zubizarreta.
// Comprueba que lo que se descubre tocando sale solo de la cuenta, y escribe las tablas del README.
import { Patio, Botijo, CIUDADES, bulbo, satura, LLENO } from '../js/fisica.js';
let mal = 0; const pide = (q, ok, d = '') => { console.log(ok ? 'bien ' : 'MAL  ', q, d); if (!ok) mal++; }, n = v => v.toFixed(1).replace('.', ',');

// 1. El laboratorio: 3,2 litros a 39 grados, en aire a 39 grados con 0,011 kg de vapor por kg de aire seco y casi quieto
{
  const e = .011 * 101325 / (.622 + .011), wb = bulbo(39, e), b = new Botijo('barro'), s = { sol: 0, difuso: 0, suelo: 0, cielo: 0, nubes: 0, v: .5, s: 0 }; b.echa(3.2, 39);
  let bajo = 99, t7 = null, g7 = null, peor = 99; for (let t = 0; t < 10 * 3600; t += 10) { b.paso(10, 39, e, s); peor = Math.min(peor, b.T - wb); if (b.T < bajo) bajo = b.T; if (t == 7 * 3600 - 10) { t7 = b.T; g7 = b.gramos; } }
  console.log(`\nLaboratorio: humedad ${Math.round(e / satura(39) * 100)} %, bulbo húmedo ${n(wb)}°. A las 7 horas, ${n(t7)}° y ${Math.round(g7)} g secados.`);
  pide('repite el experimento: unos 24 grados a las siete horas', t7 > 23 && t7 < 26, `${n(t7)}°`); pide('y entre 0,35 y 0,55 litros secados', g7 > 350 && g7 < 550, `${Math.round(g7)} g`); pide('sin bajar nunca del bulbo húmedo', peor > 0, `${n(peor)} por encima`);
}

// 2. Un día de agosto: se llena a las 10 con agua del grifo y se mira a las 17, lo más caluroso
function dia(ciudad, clase, x, puerta, litros = LLENO, hasta = 17) {
  const p = new Patio(ciudad, 10), b = new Botijo(clase, x); p.puerta = puerta; b.echa(litros, p.c.grifo); p.botijos.push(b); let peor = 99, tarda = null, a12 = null;
  for (let h = 10; h < hasta - 1e-9; h += 1 / 60) { p.pasa(60); peor = Math.min(peor, b.T - p.bulbo); if (tarda == null && p.aire - b.T >= 4) tarda = h + 1 / 60 - 10; if (a12 == null && h >= 12) a12 = p.aire - b.T; }
  return { aire: p.aire, T: b.T, bajo: p.aire - b.T, wb: p.bulbo, g: b.gramos, peor, tarda, a12, litros: b.litros };
}
const casos = [
  ['Sevilla, sombra y corriente', 'sevilla', 'barro', .08, true], ['Sevilla, sombra', 'sevilla', 'barro', .3, false], ['Sevilla, al sol', 'sevilla', 'barro', .8, false],
  ['Sevilla, vidriado a la sombra', 'sevilla', 'vidriado', .3, false], ['Sevilla, pintado a la sombra', 'sevilla', 'pintado', .3, false], ['Sevilla, vidriado al sol', 'sevilla', 'vidriado', .8, false],
  ['Sevilla, a medias, a la sombra', 'sevilla', 'barro', .3, false, LLENO / 2], ['Bilbao, sombra y corriente', 'bilbao', 'barro', .08, true], ['Bilbao, sombra', 'bilbao', 'barro', .3, false], ['Bilbao, al sol', 'bilbao', 'barro', .8, false],
];
const R = {}; console.log('\n| Caso, a las 17:00 | Aire | Agua | Por debajo del aire | Bulbo húmedo | Tarda en estar 4° por debajo | Secado |\n|---|---|---|---|---|---|---|');
for (const [nombre, ...a] of casos) { const r = R[nombre] = dia(...a); console.log(`| ${nombre} | ${n(r.aire)}° | ${n(r.T)}° | ${n(r.bajo)}° | ${n(r.wb)}° | ${r.tarda == null ? 'no llega' : `${n(r.tarda)} h`} | ${Math.round(r.g)} g |`); }
console.log('');
const S = R['Sevilla, sombra'], C = R['Sevilla, sombra y corriente'], SOL = R['Sevilla, al sol'], B = R['Bilbao, sombra'];
pide('ninguno baja del bulbo húmedo', Object.values(R).every(r => r.peor > 0), Object.values(R).map(r => n(r.peor)).join(' '));
pide('en Sevilla, a la sombra, el agua se queda más de 9 grados por debajo del aire', S.bajo > 9, `${n(S.bajo)}°`);
pide('en Bilbao, con aire húmedo, menos de la mitad', B.bajo < S.bajo / 2, `${n(B.bajo)}° contra ${n(S.bajo)}°`);
pide('la corriente enfría antes', C.a12 > S.a12 + .5 && C.tarda < S.tarda, `a las 12, ${n(C.a12)}° contra ${n(S.a12)}°; 4° en ${n(C.tarda)} h contra ${n(S.tarda)} h`);
pide('al sol enfría bastante menos que a la sombra', SOL.bajo < S.bajo - 3, `${n(SOL.bajo)}° contra ${n(S.bajo)}°`);
pide('el vidriado y el pintado no enfrían: siguen al aire con retraso', R['Sevilla, vidriado a la sombra'].bajo < 2.5 && R['Sevilla, pintado a la sombra'].bajo < 3, `${n(R['Sevilla, vidriado a la sombra'].bajo)}° y ${n(R['Sevilla, pintado a la sombra'].bajo)}°`);
pide('el vidriado al sol se pone más caliente que el aire', R['Sevilla, vidriado al sol'].bajo < -5, `${n(-R['Sevilla, vidriado al sol'].bajo)}° más`);
pide('el que está a medias se calienta antes', R['Sevilla, a medias, a la sombra'].T > S.T + .8, `${n(R['Sevilla, a medias, a la sombra'].T)}° contra ${n(S.T)}°`);
// 3. Lo que pierde en un día, y el número de la explicación
{ const r = dia('sevilla', 'barro', .3, false, LLENO, 34); pide('en un día entero a la sombra pierde menos de un litro', r.g > 300 && r.g < 1000, `${Math.round(r.g)} g`); }
{ const L = 2.501e6 - 2370 * 23, v = Math.round(L / (4186 * 10)); pide('un gramo que se seca enfría 58 gramos de agua diez grados', v == 58, `${v}`); }
for (const c of Object.values(CIUDADES)) console.log(`${c.nombre}: vapor ${Math.round(c.vapor)} Pa; humedad a la máxima ${Math.round(c.vapor / satura(c.max) * 100)} %; bulbo húmedo a la máxima ${n(bulbo(c.max, c.vapor))}°`);
process.exitCode = mal ? 1 : 0; console.log(mal ? `${mal} mal` : 'todo bien');
