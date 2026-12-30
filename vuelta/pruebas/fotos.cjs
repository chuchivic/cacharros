// node vuelta/pruebas/fotos.cjs [carpeta] [escenas]: con la raíz del repo servida en el puerto 8000. Escenas: movil, tumbado, pc, tacto, teclado y portada.
// Sin tarjeta gráfica la página real va a tirones: las partidas adelantan el reloj a mano (?para); «tacto» y «teclado» dejan correr el bucle.
// «portada» hace portada/vuelta.jpg y sus recortes en webp. Si el Chromium de Playwright no es el que toca, CHROME=ruta/al/chrome.
const { chromium } = require('playwright'), fs = require('fs'), path = require('path'), D = process.argv[2] || 'fotos-vuelta', URL = 'http://localhost:8000/vuelta/', RAIZ = path.join(__dirname, '..', '..'); fs.mkdirSync(D, { recursive: true });
let mal = 0; const pide = (q, ok, d = '') => { console.log(ok ? 'bien ' : 'MAL  ', q, d); if (!ok) mal++; };
(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROME || undefined });
  const abre = async (width, height, hasTouch, q) => { const x = await b.newContext({ viewport: { width, height }, hasTouch, isMobile: hasTouch, deviceScaleFactor: 1 }), p = await x.newPage(); p.setDefaultTimeout(90000); p.on('pageerror', e => pide('sin errores', false, e.message)); await p.goto(URL + q); await p.waitForFunction(() => window.vuelta); return p; };
  // en la página: lleva el plato con el dedo, lo suelta encima y da un tirón hacia arriba de T segundos
  const util = () => { const V = window.vuelta, H = innerHeight, paso = () => V.haz(1 / 60, false); window.pon = () => { const v = V.v, a = V.esc.enPantalla(v.plato.x, v.plato.y), b = V.esc.enPantalla(v.sarten.x, v.sarten.y + .08); V.abajo(1, ...a); for (let k = 1; k <= 20; k++) { V.mueve(1, a[0] + (b[0] - a[0]) * k / 20, a[1] + (b[1] - a[1]) * k / 20, k * 16.7); paso(); } V.arriba(1); for (let k = 0; k < 30; k++) paso(); return V.estado; };
    window.tira = (T, alto = .32) => { const y0 = H * .7, n = Math.max(2, Math.round(T * 60)), t0 = performance.now(); V.abajo(2, innerWidth / 2, y0); for (let k = 1; k <= n; k++) { V.mueve(2, innerWidth / 2, y0 - H * alto * k / n, t0 + k * 1000 / 60); paso(); } V.arriba(2); return V.estado; };
    window.hasta = (f, s = 8) => { for (let i = 0; i < s * 60 && !f(V.estado); i++) paso(); return V.estado; }; };
  const partida = async (n, w, h, m) => {
    const p = await abre(w, h, m, '?para&mesa=2'), foto = async (k, e, a) => { const r = await p.evaluate(e, a); await p.screenshot({ path: `${D}/${n}-${k}.png` }); return r; }; await p.evaluate(util);
    await foto('1cocina', () => vuelta.haz(.5)); let r = await foto('2tapada', () => pon()); pide(`${n}: el plato se queda encima de la sartén`, r.fase == 'tapada', r.fase);
    r = await foto('3vuelta', () => { tira(.19); return vuelta.haz(.15); }); r = await foto('4plato', () => hasta(e => e.resultado, 4)); pide(`${n}: un tirón medio la deja en el plato`, r.resultado == 'bien', r.resultado);
    r = await foto('5dentro', () => hasta(e => /Dentro|primera/.test(e.frase), 4)); pide(`${n}: y vuelve a la sartén`, /Dentro|primera/.test(r.frase), r.frase);
    r = await foto('6siguiente', () => hasta(e => e.mesa == 2 && e.fase == 'cuaja', 4)); pide(`${n}: luego, la de doce huevos`, r.mesa == 2, JSON.stringify(r));
    await p.evaluate(() => { vuelta.haz(1.5, false); pon(); tira(.07, .4); }); r = await foto('7vuela', () => vuelta.haz(.5)); r = await foto('8cae', () => hasta(e => e.acabado, 8)); pide(`${n}: un tirón a lo loco: el plato se escapa`, ['techo', 'perro', 'nevera', 'suelo', 'encimera', 'plato'].includes(r.resultado), r.resultado + ' · ' + r.frase);
    await p.evaluate(() => { vuelta.nueva(1); vuelta.haz(1.5, false); pon(); tira(.9); }); r = await foto('9flojo', () => hasta(e => e.acabado, 8)); pide(`${n}: flojo, se queda pegada`, ['pegada', 'mitad', 'rota'].includes(r.resultado), r.resultado + ' · ' + r.frase);
    await p.context().close();
  };
  const E = {
    movil: () => partida('movil', 390, 760, true), tumbado: () => partida('tumbado', 760, 360, true), pc: () => partida('pc', 1280, 760, false),
    async tacto() {
      const p = await abre(390, 760, true, '?fps'), s = await p.context().newCDPSession(p), T = (type, x, y) => s.send('Input.dispatchTouchEvent', { type, touchPoints: type == 'touchEnd' ? [] : [{ x, y }] }), que = f => p.evaluate(f), espera = f => p.waitForFunction(f, null, { timeout: 60000, polling: 100 }).then(() => true, () => false);
      const arrastra = async (x, y, x1, y1, n = 14, ms = 20) => { await T('touchStart', x, y); for (let i = 1; i <= n; i++) { await T('touchMove', x + (x1 - x) * i / n, y + (y1 - y) * i / n); await p.waitForTimeout(ms); } await T('touchEnd'); };
      await p.waitForTimeout(1200); const [a, c] = await que(() => { const v = vuelta.v; return [vuelta.esc.enPantalla(v.plato.x, v.plato.y), vuelta.esc.enPantalla(v.sarten.x, v.sarten.y + .08)]; });
      await arrastra(...a, ...c); pide('el plato se lleva con el dedo y se queda en la sartén', await espera(() => vuelta.estado.fase == 'tapada'), await que(() => vuelta.estado.fase));
      await arrastra(195, 560, 195, 330, 10, 20); pide('un tirón hacia arriba le da la vuelta', await espera(() => vuelta.estado.acabado || vuelta.v.fase == 'devuelve'), await que(() => JSON.stringify(vuelta.estado)));
      await p.locator('#ajustes').tap(); pide('el sonido sale marcado', await p.locator('#son').getAttribute('aria-pressed') == 'true' && await que(() => vuelta.son.c?.state) == 'running'); const k = await p.locator('#ajustes').boundingBox(); pide('Ajustes mide al menos 44', k.height >= 44); console.log('      ', await p.locator('#fps').textContent());
    },
    async teclado() { const p = await abre(800, 520, false, ''), espera = f => p.waitForFunction(f, null, { timeout: 60000, polling: 100 }).then(() => true, () => false); await p.waitForTimeout(800); await p.keyboard.press('p'); pide('P pone el plato', await espera(() => vuelta.estado.fase == 'tapada')); await p.keyboard.press(' '); pide('espacio le da la vuelta', await espera(() => vuelta.v.fase != 'tapada' && vuelta.v.fase != 'vuelta')); },
    // la foto de la portada: la jugosa, en el aire, con el perro mirando; y sus recortes
    async portada() {
      const p = await abre(1200, 900, false, '?para&mesa=3'); await p.addStyleTag({ content: 'header,#barra,.volver{visibility:hidden!important}' }); await p.evaluate(util);
      await p.evaluate(() => { vuelta.haz(.5, false); pon(); tira(.075, .42); hasta(e => vuelta.v.tf > .3 && vuelta.v.fase == 'vuela', 2); vuelta.haz(1 / 60); });
      const jpg = path.join(RAIZ, 'portada', 'vuelta.jpg'); await p.screenshot({ path: jpg, type: 'jpeg', quality: 82 });
      const datos = 'data:image/jpeg;base64,' + fs.readFileSync(jpg).toString('base64');
      for (const [n, lado, q] of [['vuelta', 720, .76], ['vuelta-p', 230, .74]]) { const w = await p.evaluate(async ([d, lado, q]) => { const i = new Image; i.src = d; await i.decode(); const k = Math.min(1, lado / Math.max(i.width, i.height)), c = document.createElement('canvas'); c.width = Math.round(i.width * k); c.height = Math.round(i.height * k); c.getContext('2d').drawImage(i, 0, 0, c.width, c.height); return c.toDataURL('image/webp', q); }, [datos, lado, q]); fs.writeFileSync(path.join(RAIZ, 'portada', 'recortes', n + '.webp'), Buffer.from(w.split(',')[1], 'base64')); }
      pide('foto de portada y recortes', fs.existsSync(jpg)); await p.context().close();
    }
  };
  const cual = process.argv.slice(3); for (const [n, f] of Object.entries(E)) if ((cual.length ? cual.includes(n) : n != 'portada')) await f().catch(e => pide(n, false, e.message.split('\n')[0])); await b.close(); process.exitCode = mal ? 1 : 0; console.log(mal ? `${mal} mal` : 'todo bien');
})();
