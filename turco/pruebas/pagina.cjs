// Prueba la página de verdad en Chromium: node pruebas/pagina.cjs
// Necesita Playwright (o playwright-core y CHROME con la ruta del navegador). Calidad 0 para que el dibujo no mande.
let pw; try { pw = require('playwright'); } catch { pw = require('playwright-core'); }
const http = require('http'), fs = require('fs'), path = require('path');
const raiz = path.resolve(__dirname, '../..'), tipos = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml' };
let mal = 0; const ok = (c, t) => { console.log(c ? 'bien ' : 'MAL  ', t); if (!c) { mal++; process.exitCode = 1; } };
const espera = (p, f, a, ms = 20000) => p.waitForFunction(f, a, { timeout: ms, polling: 60 }).then(() => true, () => false);
const srv = http.createServer((q, r) => { let f = path.join(raiz, decodeURIComponent(q.url.split('?')[0])); if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, 'index.html'); if (!fs.existsSync(f)) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': tipos[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); }).listen(0);

(async () => {
  const b = await pw.chromium.launch({ executablePath: process.env.CHROME || undefined, args: process.env.GPU ? ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const errores = [], abre = async (o = {}) => {
    const p = await b.newPage({ viewport: { width: 480, height: 640 }, ...o }); p.on('pageerror', (e) => errores.push(e.message)); p.on('console', (m) => { if (m.type() === 'error') errores.push(m.text()); });
    await p.goto(`http://localhost:${srv.address().port}/turco/?calidad=0`); ok(await espera(p, () => window.turco && !document.body.classList.contains('cargando'), null, 90000), 'carga'); return p;
  };
  const est = (p) => p.evaluate(() => turco.estado);

  // Cabecera y sonido
  let p = await abre(); let e = await est(p);
  ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'sin desplazamiento horizontal');
  ok(await p.evaluate(() => document.querySelector('#bSonido').getAttribute('aria-pressed') === 'true'), 'el sonido sale marcado');
  ok(await p.evaluate(() => document.querySelector('a[href="../?cajon=ajedrez"]') !== null && document.querySelector('link[rel=canonical]')?.href === 'https://cacharros.eu/turco/'), 'vuelve al cajón de ajedrez y lleva canonical');
  await p.keyboard.press('ArrowDown'); ok(await p.evaluate(() => turco.S.puesto), 'la primera tecla arranca el sonido');

  // Las paradas, hacia abajo con el teclado: el instante nunca retrocede y se llega al final
  await p.evaluate(() => turco.abre()); const vistos = [];
  for (let k = 0; k < 90; k++) { await p.keyboard.press('ArrowDown'); await p.waitForTimeout(140); e = await est(p); vistos.push(e.t); if (e.enFinal) break; }
  await espera(p, () => turco.estado.enFinal); e = await est(p);
  ok(vistos.every((t, k) => !k || t >= vistos[k - 1] - 1e-6), `con ↓ el instante solo avanza (${vistos.length} pulsaciones)`); ok(e.enFinal && await p.evaluate(() => Math.abs(turco.estado.t - turco.FIN) < 1e-6), `se llega al armario (t=${e.t})`);
  await p.keyboard.press('Home'); ok(await espera(p, () => turco.estado.y < 0.05 && !turco.estado.enFinal), 'Inicio vuelve arriba');
  await p.keyboard.press('End'); ok(await espera(p, () => turco.estado.enFinal), 'Fin lleva al armario');

  // El armario: Intro abre lo siguiente, siete veces, en el orden de Mälzel
  const frases = []; for (let k = 0; k < 7; k++) { await p.keyboard.press('Enter'); await espera(p, (m) => Math.abs(turco.estado.p - m) < 0.02, k + 1, 15000); frases.push((await est(p)).armFrase); }
  e = await est(p); ok(Math.abs(e.p - 7) < 0.02 && /Ahí estaba/.test(e.armFrase), `siete pasos y aparece él: «${e.armFrase}»`);
  ok(new Set(frases).size === 7, 'cada paso tiene su frase');
  // Tocar: buscar a la persona con el dedo
  const W = 480, H = 640; let tocado = null;
  for (let y = 120; y < 470 && !tocado; y += 22) for (let x = 20; x < W - 20 && !tocado; x += 22) { await p.mouse.click(x, y); const f = (await est(p)).armFrase; if (/Allgaier/.test(f)) tocado = [x, y]; }
  ok(!!tocado, 'tocando a la persona se lee quién era' + (tocado ? ` (${tocado})` : ''));
  ok(Math.abs((await est(p)).p - 7) < 0.02, 'tocar una pieza no cierra el armario');

  // Segunda vuelta: se cierra y se abre con el costado transparente
  await p.keyboard.press('Enter'); ok(await espera(p, () => turco.arm.vuelta && turco.estado.p < 0.02), 'otra vez: el armario se cierra');
  await p.keyboard.press('Enter'); ok(await espera(p, () => turco.estado.rayos > 0.99 && Math.abs(turco.estado.p - 1) < 0.02), 'y se abre con rayos X');
  ok(/encogido/.test((await est(p)).armFrase), 'en la segunda vuelta se dice dónde está él');

  // Desde dentro
  await p.evaluate(() => turco.verDentro()); ok(await espera(p, () => turco.estado.dentro === 1 && turco.estado.tramo === 'muestra'), 'desde dentro empieza en la muestra');
  await p.evaluate(() => { const t = turco.TRAMOS.find((t) => t.id === 'm22'); turco.salta(t.y0 + t.largo * 0.97); }); await espera(p, () => turco.estado.rayos > 0.99);
  e = await est(p); ok(e.rayos > 0.99 && /golpea la caja/.test(e.frase), `en la partida, otra frase: «${e.frase}»`);
  await p.keyboard.press('End'); await espera(p, () => turco.estado.enFinal); await p.click('#bArm'); ok(await espera(p, () => turco.estado.dentro === 0 && turco.estado.y < 0.05), 'vuelve a verla desde fuera');

  // Móvil: dedo, botones de 44 px y nada de teclas
  const m = await abre({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  ok(!(await m.evaluate(() => /tecla|Intro|flecha/i.test(document.body.innerText))), 'con el dedo no se explican teclas');
  await m.evaluate(() => turco.abre()); await m.evaluate(() => turco.irA(turco.paradas.at(-1))); await espera(m, () => turco.estado.enFinal);
  const bots = await m.evaluate(() => [...document.querySelectorAll('#final button:not([hidden]), header button')].filter((x) => x.offsetParent).map((x) => Math.min(x.getBoundingClientRect().height, x.getBoundingClientRect().width)));
  ok(bots.length && bots.every((h) => h >= 44), `botones de 44 px o más (${bots.map((h) => h.toFixed(0))})`);

  ok(!errores.length, 'sin errores' + (errores.length ? ': ' + errores.slice(0, 5).join(' | ') : ''));
  console.log(mal ? `${mal} fallos` : 'Todo bien'); await b.close(); srv.close();
})();
