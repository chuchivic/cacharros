// node medir.cjs [mundo] [captura.png] — recorrido completo con cámara simulada: permiso, ajuste, seguimiento, pérdida y regreso de la cara.
// SINDIBUJO=1 anula el dibujo: sin GPU, el dibujo por software le quita la CPU al seguimiento y falsea los tiempos.
// Compara el punto de vista dibujado con la posición real de la cara en ese mismo instante.
const { chromium } = require('playwright'); const path = require('path');
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const cx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true, userAgent: 'Mozilla/5.0 (Linux; Android 13; Pixel 6) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Mobile Safari/537.36' }), p = await cx.newPage(); const fuera = [];
  p.on('pageerror', e => console.log('ERROR', e.message)); p.on('request', r => { const u = r.url(); if (!/^(http:\/\/localhost|blob:|data:)/.test(u)) fuera.push(u); });
  // 0-7 s quieta · 7-15 s en movimiento · 15-19 s sin cara · 19 s vuelve
  await p.addInitScript(() => { window.__t0 = 1e12; window.__ruta = t => { const k = (t - window.__t0) / 1000; if (k < 7) return { x: 3, y: -7, z: 36 }; if (k < 15) { const q = k - 7; return { x: 3 + 8 * Math.sin(q * 2.0), y: -7 + 3 * Math.sin(q * 1.5), z: 36 + 5 * Math.sin(q * 1.2) }; } if (k < 19) return null; return { x: -6, y: -7, z: 36 }; }; });
  await p.addInitScript({ path: path.join(__dirname, 'camara-falsa.js') });
  await p.goto(`http://localhost:8123/hueco/?mundo=${process.argv[2] || 1}&ventana&debug`); await p.waitForFunction(() => document.body.classList.contains('listo'));
  await p.evaluate(sin => { hueco.calidad.fijo = .35; if (sin) hueco.renderer.render = () => {}; hueco.renderer.setPixelRatio(.35); hueco.renderer.setSize(innerWidth, innerHeight, false); }, !!process.env.SINDIBUJO);
  await p.click('#abrir'); await p.waitForSelector('#ptarjeta:not([hidden])'); if (process.argv[3]) await p.screenshot({ path: process.argv[3].replace('.png', '-tarjeta.png') });
  await p.click('#tlisto'); await p.waitForFunction(() => hueco.app.fase === 'mundo' && hueco.seg.hayCara, null, { timeout: 60000 }); await p.waitForTimeout(1500);
  const pedidaTrasPulsar = await p.evaluate(() => window.__pedida > 0);
  const r = await p.evaluate(async () => {
    window.__t0 = performance.now(); const l = [], c = hueco.seg.ventana.camara; await new Promise(fin => { const f = () => { const t = performance.now(), v = __ruta(t); l.push([t - __t0, hueco.ojoCm.x, hueco.ojoCm.y, hueco.ojoCm.z, ...(v ? [v.x + c.x, v.y + c.y, v.z] : [null])]); t - __t0 < 24000 ? requestAnimationFrame(f) : fin(); }; requestAnimationFrame(f); });
    const s = hueco.seg.resumen(); return { l, s, js: hueco.calidad.mediana(hueco.calidad.js), llam: hueco.renderer.info.render.calls };
  });
  if (process.argv[3]) await p.screenshot({ path: process.argv[3] });
  const L = r.l, tramo = (a, b) => L.filter(q => q[0] > a*1000 && q[0] < b*1000), med = a => a.reduce((x, y) => x + y, 0) / a.length, dev = a => { const m = med(a); return Math.sqrt(med(a.map(x => (x - m) ** 2))); };
  const q = tramo(3, 7), k = med(q.map(o => o[3])) / 36; // escala absoluta: depende de cómo estén pintados los iris
  console.log('fps en este servidor (GPU por software):', (L.length / 24).toFixed(0), '· JS por fotograma', r.js.toFixed(1), 'ms'); console.log('seguimiento', JSON.stringify(r.s)); console.log('escala de distancia', k.toFixed(3));
  console.log('temblor en reposo (mm RMS) x,y,z:', [1, 2, 3].map(i => (dev(q.map(o => o[i])) * 10).toFixed(2)).join('  '));
  const m = tramo(7.5, 14.6), real = (t, i) => { let a = 0; while (a < L.length - 2 && L[a + 1][0] < t) a++; const f = (t - L[a][0]) / (L[a + 1][0] - L[a][0]); return L[a][3 + i] + (L[a + 1][3 + i] - L[a][3 + i]) * f; };
  for (const i of [1, 2, 3]) { let me = [9, 0]; for (let d = -60; d < 160; d += 4) { const e = dev(m.map(o => o[i] - real(o[0] - d, i) * k)); if (e < me[0]) me = [e, d]; } console.log('  eje', 'xyz'[i - 1], 'retardo visible', me[1], 'ms · error en movimiento', dev(m.map(o => o[i] - o[3 + i] * k)).toFixed(2), 'cm'); }
  let sal = 0, cu = 0; for (let i = 1; i < L.length; i++) if (L[i][0] > 15000) { const s = Math.hypot(L[i][1] - L[i-1][1], L[i][2] - L[i-1][2]) / Math.max(8, L[i][0] - L[i-1][0]) * 1000; if (s > sal) { sal = s; cu = L[i][0] / 1000; } } console.log('sin cara y vuelta: velocidad máxima del punto de vista', sal.toFixed(0), 'cm/s, en el segundo', cu.toFixed(2));
  if (process.env.TRAZA) console.log(L.filter(q => Math.abs(q[0] / 1000 - cu) < .3).map(q => q.slice(0, 4).map(x => x.toFixed(1)).join(' ')).join('\n'));
  console.log('cámara pedida solo tras pulsar:', pedidaTrasPulsar, '· conexiones a otros servidores:', fuera.length, fuera.slice(0, 3)); await b.close();
})();
