// node no-despiertes/pruebas/pagina.cjs  (con `python3 -m http.server 8000` en la raíz)
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'] });
  const p = await b.newPage({ viewport: { width: 390, height: 780 }, hasTouch: true, deviceScaleFactor: 2 });
  const errores = [], foto = n => p.screenshot({ path: `/tmp/monstruo-${n}.png` });
  p.on('pageerror', e => errores.push(e.message)); p.on('console', m => m.type() === 'error' && errores.push(m.text()));
  await p.goto('http://localhost:8000/no-despiertes/'); await foto('inicio');
  await p.uncheck('#micro'); await p.click('#solo'); await p.waitForTimeout(600); await foto('juego');
  await p.click('#plantarse'); await p.waitForTimeout(500); await foto('fin');
  // Con micrófono falso (pita): tiene que acabar despertándolo
  await p.click('#cambia'); await p.check('#micro'); await p.click('#grupo');
  await p.waitForTimeout(3000); await foto('micro');
  await p.waitForSelector('#fin:not([hidden])', { timeout: 30000 }).then(() => console.log('despierta:', 'sí')).catch(() => console.log('despierta: no'));
  await foto('susto');
  console.log('errores:', errores); await b.close();
})();
