// node generar.cjs carpeta [caso…] — crea las fotos de los casos de prueba. Los ejemplos de la demo son perro, monstruo, patata y casa.
const { chromium } = require('playwright'), fs = require('fs');
(async () => { const [dir, ...cuales] = process.argv.slice(2), b = await chromium.launch(), p = await b.newPage(); p.on('pageerror', e => console.log(e.message)); await p.goto('http://localhost:8123/garabato/pruebas/generar.html');
  const l = cuales.length ? cuales : await p.evaluate(async () => Object.keys((await import('./dibujos.js')).CASOS)); fs.mkdirSync(dir, { recursive: true });
  for (const n of l) { const u = await p.evaluate(async n => (await import('./dibujos.js')).caso(n).toDataURL('image/jpeg', .86), n); fs.writeFileSync(`${dir}/${n}.jpg`, Buffer.from(u.split(',')[1], 'base64')); }
  await b.close(); })();
