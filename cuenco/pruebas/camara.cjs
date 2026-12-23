// Recorrido entero con una cámara de mentira: node cuenco/pruebas/camara.cjs video.mjpeg salida.png [segundos] [consulta]
// Aquí todo va a cámara lenta (GPU por software); sirve para comprobar que las piezas encajan, no para medir velocidad.
const { chromium } = require('playwright');
(async () => {
  const [, , vid, sal, seg = 25, q = 'debug&nivel=0&dpr=1&cpu'] = process.argv, b = await chromium.launch({ args: ['--enable-unsafe-webgpu', '--use-webgpu-adapter=swiftshader', '--enable-features=Vulkan', '--use-angle=vulkan', '--use-vulkan=swiftshader', '--ignore-gpu-blocklist', '--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', `--use-file-for-fake-video-capture=${vid}`] });
  const c = await b.newContext({ viewport: { width: 390, height: 700 }, hasTouch: true, isMobile: true, permissions: ['camera'] }), p = await c.newPage(), fuera = []; p.on('request', r => { const u = new URL(r.url()); if (!['localhost', ''].includes(u.hostname)) fuera.push(r.url()); }); p.on('console', m => ['error', 'warning'].includes(m.type()) && console.log(m.type(), m.text().slice(0, 300))); p.on('pageerror', e => console.log('error:', e.message));
  // la GPU por software no da para dibujar y arrancar el modelo a la vez: el bucle espera a que esté listo
  await p.addInitScript(() => { const r = window.requestAnimationFrame.bind(window); window.requestAnimationFrame = f => r(function g(t) { window.pausa ? setTimeout(() => r(g), 100) : f(t); }); });
  await p.goto(`http://localhost:8123/cuenco/?${q}`); await p.waitForFunction(() => document.body.dataset.listo, null, { timeout: 60000 }); await p.screenshot({ path: sal.replace('.png', '_portada.png') }); await p.evaluate(async () => { window.pausa = true; await cuenco.precarga(); window.pausa = false; }); console.log('modelo listo'); await p.tap('#bcam'); const t0 = Date.now();
  while (Date.now() - t0 < seg * 1000) { await p.waitForTimeout(5000); console.log(await p.evaluate(() => [document.body.dataset.fase, document.getElementById('pista').textContent, window.cuenco && JSON.stringify([cuenco.M.pasos, cuenco.fl.est.mlMano, cuenco.cinta.T.length, cuenco.cinta.ret, cuenco.ras?.est, cuenco.M.errores])].join(' | '))); }
  await p.screenshot({ path: sal }); console.log('peticiones a otros servidores:', fuera.length); await b.close();
})();
