// node captura.cjs carpeta   Las imágenes de la portada: anil.jpg (la tina) y anil-suelto.png (el paño abierto).
const { chromium } = require('playwright'), fs = require('fs'), sal = process.argv[2] || '.';
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: 600, height: 450 }, deviceScaleFactor: 2 }); await p.route(/goatcounter|gc\.zgo/, r => r.abort());
  await p.goto('http://localhost:8123/anil/?dpr=2&n=52'); await p.waitForFunction(() => window.anil); await p.evaluate(() => { anil.app.quieta = true; }); const S = s => p.evaluate(s => { for (let i = 0; i < s * 60; i++) anil.avanzar(1 / 60); for (let i = 0; i < 12; i++) anil.pintar(.1); }, s);
  await p.addStyleTag({ content: '.dice,.fila,.volver,#bsonido,#herr{display:none!important}.panel{min-height:14px}' }); await p.evaluate(() => { document.querySelector('#coger').click(); document.querySelector('#bejemplo').click(); }); await S(8); await p.evaluate(() => anil.alaTina()); await S(1.4);
  for (let i = 0; i < 3; i++) { await p.evaluate(() => anil.tina().mover(.5, .1, 9)); await S(5.5); await p.evaluate(() => anil.tina().mover(.5, 1.02, 1.6)); await S(i < 2 ? 3.5 : .75); }
  await p.screenshot({ path: sal + '/anil.jpg', quality: 88, type: 'jpeg' }); await S(2); await p.evaluate(() => { anil.aAbrir(); document.querySelector('#btodo').click(); }); await S(14); fs.writeFileSync(sal + '/anil-suelto.png', Buffer.from((await p.evaluate(() => anil.dib.foto(anil.pano, 900).toDataURL())).split(',')[1], 'base64')); await b.close();
})();
