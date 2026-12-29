// node sabana/pruebas/pagina.cjs [vídeo.y4m|vídeo.mjpeg] [carpeta] [sonido.wav]   (con `python3 -m http.server 8000` en la raíz)
// Con un vídeo, Chrome lo da como si fuera la cámara. Sin él, juega con el maniquí. Las capturas van a la carpeta (/tmp/sabana).
const { chromium } = require('playwright'), fs = require('fs');
(async () => {
  const [video, dir = '/tmp/sabana', wav] = process.argv.slice(2), con = video && video != '-'; fs.mkdirSync(dir, { recursive: true });
  const args = ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--mute-audio']; if (con) args.push('--use-file-for-fake-video-capture=' + video);
  if (wav) args.push('--use-file-for-fake-audio-capture=' + wav); // sin él, el micrófono falso pita y lo toma por soplidos
  const b = await chromium.launch({ executablePath: process.env.CHROME, args }), p = await b.newPage({ viewport: { width: 390, height: 780 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 }), mal = [];
  p.on('pageerror', e => mal.push(e.message)); p.on('console', m => m.type() == 'error' && !/XNNPACK/.test(m.text()) && mal.push(m.text()));
  const foto = async n => { await p.screenshot({ path: `${dir}/${n}.png` }); console.log(n, await p.evaluate(() => { const s = window.__sabana; return JSON.stringify({ estado: s.estado, tapa: +s.tapa.toFixed(2), hay: s.C.hay, alto: +(s.cam.alto || 0).toFixed(2), cubre: s.cam.cubre?.map(v => +v.toFixed(2)), ms: Math.round(s.cam.ms), vistos: s.cam.veces, fps: Math.round(s.fps || 0), quitadas: s.veces, golpe: s.golpe }); })); };
  if (process.env.RETRATO) await p.addInitScript(() => { const g = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices); navigator.mediaDevices.getUserMedia = c => g({ ...c, video: true }); }); // el vídeo tal cual, en vertical, como la cámara de un móvil
  await p.goto('http://localhost:8000/sabana/?nivel=' + (process.env.NIVEL || 2)); await p.waitForTimeout(4500); if (mal.length) console.log(mal); await foto('0-inicio');
  await p.click(con ? '#conCamara' : '#conManiqui'); await p.waitForFunction(() => ['cae', 'puesta'].includes(window.__sabana.estado), null, { timeout: 60000 }).catch(() => mal.push('no cae'));
  for (const t of [1, 2, 3]) { await p.waitForTimeout(700); await foto('1-cae-' + t); }
  await p.waitForFunction(() => window.__sabana.estado == 'puesta', null, { timeout: 60000 }).catch(() => mal.push('no se queda')); await p.waitForTimeout(4000); await foto('2-puesta');
  await p.click('#bAjustes'); await p.click('#bSopla'); await p.waitForTimeout(3500); await foto('3-soplo'); await p.waitForTimeout(6000);
  await p.click('#bNoche'); await p.waitForTimeout(5000); await foto('4-noche'); await p.click('#bNoche'); await p.waitForTimeout(3000);
  await p.click('#bAjustes'); await p.click('#bCubo'); await p.waitForTimeout(1500); await foto('5-cubo'); await p.waitForTimeout(7000); await foto('6-empapada');
  await p.mouse.move(195, 330); await p.mouse.down(); for (let i = 1; i <= 12; i++) { await p.mouse.move(195 + i * 13, 330 - i * 16); await p.waitForTimeout(120); } await foto('7-tira'); await p.mouse.up(); await p.waitForTimeout(2500); await foto('8-despues');
  console.log('errores:', mal); await b.close(); process.exit(mal.length ? 1 : 0);
})();
