// node generar-mundo.cjs — vuelve a dibujar las imágenes de garabato/mundo/
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
(async () => { const b = await chromium.launch(), out = path.join(__dirname, '../mundo'), p = await b.newPage(); p.on('pageerror', e => console.log(e.message)); await p.goto('http://localhost:8123/garabato/pruebas/generar.html');
  await Promise.all([['suelo', .8], ['cielo', .55], ['piezas', .88], ['titulo', .9]].map(async ([n, q]) => { const u = await p.evaluate(async ([n, q]) => (await import('./mundo.js'))[n]().toDataURL('image/webp', q), [n, q]); fs.writeFileSync(`${out}/${n}.webp`, Buffer.from(u.split(',')[1], 'base64')); }));
  fs.writeFileSync(`${out}/piezas.js`, '// Generado por pruebas/generar-mundo.cjs\nexport const PIEZAS = ' + JSON.stringify(await p.evaluate(async () => (await import('./mundo.js')).PIEZAS)) + ';\n'); await b.close(); })();
