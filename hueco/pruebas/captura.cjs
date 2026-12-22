// node captura.cjs salida.png "mundo=1&vista=0,0,45" [ancho] [alto] [segundos que se adelanta] [dpr]
// Capturas con un punto de vista fijo. Necesita Playwright y un servidor en la raíz del repo (python3 -m http.server 8123).
const { chromium } = require('playwright');
(async () => {
  const trabajos = process.argv[2] === '--lote' ? JSON.parse(process.argv[3]) : [process.argv.slice(2)];
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  await Promise.all(trabajos.map(async ([sal, q, w = 390, h = 844, avanza = 6, dpr = 1.5, portada]) => {
    const p = await b.newPage({ viewport: { width: +w, height: +h }, deviceScaleFactor: +dpr });
    p.on('pageerror', e => console.log(sal, 'ERROR', e.message.slice(0, 600))); p.on('console', m => { if (['error', 'warning'].includes(m.type()) && !/GPU stall|GL Driver/.test(m.text())) console.log(sal, m.text().slice(0, 1500)); });
    await p.goto(`http://localhost:8123/hueco/?${q}&ventana&directo`, { waitUntil: 'load' }); await p.waitForFunction(() => document.body.classList.contains('listo'), null, { timeout: 60000 }).catch(() => console.log(sal, 'no arranca'));
    await p.evaluate(d => { hueco.calidad.fijo = d; hueco.renderer.setPixelRatio(d); hueco.renderer.setSize(innerWidth, innerHeight, false); }, +dpr);
    if (!portada) { await p.evaluate(() => hueco.abrir(false)); await p.waitForFunction(() => hueco.app.fase === 'mundo'); await p.evaluate(() => { document.querySelector('#pista').style.display = 'none'; }); }
    if (avanza) await p.evaluate(s => hueco.avanzar(s), +avanza); await p.waitForTimeout(portada ? 1500 : 700); await p.screenshot({ path: sal, timeout: 60000 }); await p.close();
  }));
  await b.close();
})();
