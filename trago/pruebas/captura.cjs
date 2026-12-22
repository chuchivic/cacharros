// node captura.cjs salida.png [liquido 1-6] [segundos] [ancho] [alto] [dpr]   La imagen de la portada: el vaso a medio chapoteo, sin botones.
const { chromium } = require('playwright'), path = require('path');
(async () => {
  const [, , sal, li = 1, seg = 1.05, w = 480, h = 700, dpr = 2] = process.argv, b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: +w, height: +h }, isMobile: true, hasTouch: true, deviceScaleFactor: +dpr }); await p.addInitScript({ path: path.join(__dirname, 'movil-falso.js') }); await p.goto(`http://localhost:8123/trago/?ventana&dpr=${dpr}&n=60&liquido=${li}`); await p.waitForFunction(() => window.trago);
  await p.addStyleTag({ content: '#barra,#portada,#pista{display:none!important}' });
  await p.evaluate(s => { trago.app.congelado = true; const v = trago.vaso(); for (let i = 0; i < s * 60; i++) { const t = i / 60; v.fuerza = [650 * Math.sin(t * 9), -940 + 300 * Math.sin(t * 13), 0]; v.paso(1 / 60); } }, +seg);
  await p.waitForTimeout(1200); await p.screenshot({ path: sal, timeout: 60000 }); await b.close();
})();
