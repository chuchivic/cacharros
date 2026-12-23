// Parpadeos y cierres de labios de principio a fin: puntos → Gesto → Vida a 60 imágenes por segundo. node pruebas/tiempo.mjs carpeta-con-trazas
import { nuevoGesto, traza, modelo } from './util.mjs'; import { Vida } from '../js/vida.js';
const dir = process.argv[2] + '/', CAL = { m: { neutra: [40,70], sonrisa: [936,944], cejas: [884,888] }, f: { neutra: [20,36], sonrisa: [874,880], cejas: [748,753] }, t: { neutra: [0,12] }, u: { neutra: [209,214] } }, luz = { uCajaN: { value: { z: -.8 } } }, m = modelo();
for (const [n, a, b] of [['m', 40, 1500], ['f', 40, 1500], ['t', 0, 110], ['u', 209, 314]]) {
  const c = traza(dir + (n === 'u' ? 't' : n)), G = nuevoGesto(), V = new Vida(m, {}); V.giro.activo = false; G.calibrar(Object.fromEntries(Object.entries(CAL[n]).map(([g, [x, y]]) => [g, c.slice(x, y).filter(Boolean)])));
  const F = []; let t = 1000; const t0 = c.find(Boolean) && a; let tAnt = null; const paso = 1000 / 60, per = n < 'n' && n !== 't' ? 1000/12 : 1000/24; let sal = [], cie = [], ms = 0;
  for (let i = a; i < b; i++) { const x = c[i]; const tc = 1000 + (i - a) * per; if (x) { const o = G.procesar({ ...x, t: tc }); V.dato(o, tc); F[i] = { bl: (x.bs.eyeBlinkLeft + x.bs.eyeBlinkRight) / 2, h: o.hueco[0] }; } while (t < tc + per) { const e = V.paso(t, paso/1000, { x: 0, y: -1, z: 90 }, luz); sal.push([t, (e.ab.I + e.ab.D)/2, e.abre, i, e.hueco[0]]); t += paso; } }
  // labios: con menos de 0,05 cm Carne ya los junta del todo
  // parpadeo real: coeficiente > 0,55 en al menos una imagen; copiado si los párpados llegan a 0 en ±80 ms
  const ev = (f) => { const l = []; for (let i = a; i < b; i++) if (F[i] && f(F[i]) && !(F[i-1] && f(F[i-1]))) l.push(i); return l; }, bl = ev(x => x.bl > .55), la = ev(x => x.h < .03).slice(1), mira = (i, f) => sal.filter(s => s[3] >= i && s[3] <= i + 2).some(f), T = i => (sal.filter(s => s[3] >= i && s[1] === 0)[0]?.[0] ?? NaN) - (1000 + (i-a)*per);
  const ts = bl.map(T).sort((p, q) => p - q); console.log(n, 'parpadeos', bl.length, 'completos', bl.filter(i => mira(i, s => s[1] === 0)).length, 'cierre tras el dato (ms): mediana', Math.round(ts[ts.length>>1]), '· cierres de labios', la.length, 'completos', la.filter(i => mira(i, s => s[4] < .05)).length);
}
