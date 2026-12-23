// node cuenco/pruebas/muestra.cjs carpeta desde hasta → fotogramas de la demo a 24 por segundo, sin reloj; los dos últimos segundos, en cubitos.
// Luego: ffmpeg -framerate 24 -i carpeta/%04d.png -c:v libx264 -crf 27 -pix_fmt yuv420p -movflags +faststart cuenco/muestra.mp4
const { chromium } = require('playwright');
(async () => {
  const [, , dir, seg = '9', cub = '6.6'] = process.argv, b = await chromium.launch({ args: ['--enable-unsafe-webgpu', '--use-webgpu-adapter=swiftshader', '--enable-features=Vulkan', '--use-angle=vulkan', '--use-vulkan=swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: 432, height: 768 } });
  p.on('pageerror', e => console.log('error:', e.message)); await p.goto('http://localhost:8123/cuenco/?manual&cpu&dpr=1&nivel=1&ds=432x768'); await p.waitForFunction(() => document.body.dataset.listo); await p.addStyleTag({ content: '#portada,#barra,#lado,#pista{display:none!important}' });
  await p.evaluate(() => { cuenco.sinCamara(); cuenco.M.dist = 31; cuenco.M.maxPasos = 8; }); const N = Math.round(seg * 24);
  for (let i = 0; i < N; i++) { await p.evaluate(async c => { cuenco.dib.cubitos = c; cuenco.avanza(1 / 24, performance.now()); await cuenco.dev.queue.onSubmittedWorkDone(); await new Promise(r => requestAnimationFrame(r)); }, i / 24 > +cub); await p.screenshot({ path: `${dir}/${String(i).padStart(4, '0')}.png` }); if (i % 24 === 0) console.log(i, '/', N); }
  await b.close();
})();
