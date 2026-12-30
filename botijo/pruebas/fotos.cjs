// node botijo/pruebas/fotos.cjs [carpeta] [escenas]: con la raíz del repo servida en el puerto 8000. Escenas: movil, estrecho, tumbado, pc, tacto, teclado y calma.
// Las fotos adelantan el reloj a mano (?para); «tacto» y «teclado» usan gestos de verdad con el bucle en marcha.
// Si no está playwright, vale playwright-core con el navegador en CHROMIUM.
let pw; try { pw = require('playwright'); } catch { pw = require('playwright-core'); }
const fs = require('fs'), D = process.argv[2] || 'fotos-botijo', URL = 'http://localhost:8000/botijo/'; fs.mkdirSync(D, { recursive: true });
let mal = 0; const pide = (q, ok, d = '') => { console.log(ok ? 'bien ' : 'MAL  ', q, d); if (!ok) mal++; };
(async () => {
  const b = await pw.chromium.launch(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {});
  const abre = async (width, height, hasTouch, q, mas = {}) => { const x = await b.newContext({ viewport: { width, height }, hasTouch, isMobile: hasTouch, deviceScaleFactor: 1, ...mas }), p = await x.newPage(); p.setDefaultTimeout(60000); p.on('pageerror', e => pide('sin errores', false, e.message)); await p.goto(URL + q); await p.waitForFunction(() => window.botijo); return p; };
  const cabe = async (p, n, w, h) => { const c = await p.locator('#fin').boundingBox(), s = await p.locator('#fin button').boundingBox(); pide(`${n}: la explicación cabe y compartir mide 44`, c && c.x >= 0 && c.x + c.width <= w + .5 && c.y >= 0 && c.y + c.height <= h + .5 && s && s.width >= 44 && s.height >= 44, JSON.stringify(c)); };
  const dia = async (n, w, h, m) => {
    const p = await abre(w, h, m, '?para'), foto = async (k, f) => { const r = await p.evaluate(f); await p.screenshot({ path: `${D}/${n}-${k}.png` }); return r; };
    let r = await foto('1vacio', () => botijo.haz(.2)); pide(`${n}: empieza vacío y pide llenarlo`, r.litros[0] == 0 && /Llénalo/.test(r.frase), r.frase);
    const L = await p.evaluate(() => botijo.esc.L); pide(`${n}: los tres botijos se ven enteros`, await p.evaluate(() => botijo.patio.botijos.every(b => { const [x, y] = botijo.esc.centro(b), L = botijo.esc.L; return x - L.r > 0 && x + L.r <= L.W && y - L.r * 2 > L.libre.t; })), `radio ${Math.round(L.r)}`);
    r = await foto('2llena', () => { botijo.empieza(0); return botijo.haz(1.6); }); await p.evaluate(() => botijo.suelta()); pide(`${n}: el cántaro lo va llenando`, r.litros[0] > .5 && r.litros[0] < 2, r.litros[0].toFixed(2));
    r = await foto('3horas', () => { botijo.llena(0); botijo.llena(1); botijo.mueve(1, .55); botijo.pasa(5 * 3600); return botijo.haz(1.5); }); pide(`${n}: a las 15, el barro bien por debajo del aire y el vidriado no`, r.aire - r.T[0] > 9 && r.aire - r.T[1] < 0, `aire ${r.aire.toFixed(1)}, barro ${r.T[0].toFixed(1)}, vidriado ${r.T[1].toFixed(1)}`);
    r = await foto('4bebe', () => { botijo.beber(); return botijo.haz(1.7); }); pide(`${n}: bebe y está fresquita`, /Fresquita/.test(r.frase), r.frase);
    r = await foto('5fin', () => botijo.haz(2.5)); pide(`${n}: sale la explicación`, r.fin && await p.locator('#fin').isVisible()); await cabe(p, n, w, h);
    await foto('6bilbao', () => { botijo.ciudad(); botijo.pasa(2 * 3600); return botijo.haz(1); }); await foto('7noche', () => { botijo.pasa(6 * 3600); return botijo.haz(1); });
    await p.context().close();
  };
  const E = {
    movil: () => dia('movil', 390, 760, true), estrecho: () => dia('estrecho', 320, 568, true), tumbado: () => dia('tumbado', 760, 360, true), pc: () => dia('pc', 1280, 760, false),
    async tacto() {
      const p = await abre(390, 760, true, ''), s = await p.context().newCDPSession(p), T = (type, x, y) => s.send('Input.dispatchTouchEvent', { type, touchPoints: type == 'touchEnd' ? [] : [{ x, y }] }), que = f => p.evaluate(f), espera = (f, ms = 20000) => p.waitForFunction(f, null, { timeout: ms }).then(() => true, () => false);
      const [bx, by] = await que(() => botijo.esc.centro(botijo.patio.botijos[0]));
      await T('touchStart', bx, by); await p.waitForTimeout(2400); await p.screenshot({ path: `${D}/tacto-1llena.png` }); await T('touchEnd'); let e = await que(() => botijo.estado); pide('con el dedo quieto se llena, y al soltar se para', e.litros[0] > 1 && e.litros[0] < 3.2, `${e.litros[0].toFixed(2)} l; ${e.frase}`);
      pide('suena desde el primer toque', await que(() => botijo.son.c?.state) == 'running');
      const h0 = e.horas; for (let k = 0; k < 3; k++) { await T('touchStart', 40, 300); for (let i = 1; i <= 10; i++) { await T('touchMove', 40 + i * 32, 300); await p.waitForTimeout(16); } await T('touchEnd'); await p.waitForTimeout(150); } await p.waitForTimeout(1200); e = await que(() => botijo.estado); pide('arrastrar de lado pasa las horas', e.horas - h0 > 5, `${(e.horas - h0).toFixed(1)} h`);
      await T('touchStart', bx, by); for (let i = 1; i <= 10; i++) { await T('touchMove', bx + i * 18, by); await p.waitForTimeout(16); } await T('touchEnd'); e = await que(() => botijo.patio.botijos[0].x); pide('el botijo se arrastra a otro sitio', e > .5, e.toFixed(2));
      const pu = await que(() => { const p = botijo.esc.L.puerta; return [p.x + p.w / 2, p.y + p.h / 2]; }); await T('touchStart', ...pu); await T('touchEnd'); pide('un toque en la puerta la abre', await que(() => botijo.patio.puerta));
      await p.locator('#beber').tap(); pide('beber: sale el chorro y se explica', await espera(() => botijo.estado.fin), await que(() => botijo.estado.frase)); await p.waitForTimeout(600); await p.screenshot({ path: `${D}/tacto-2fin.png` }); await cabe(p, 'tacto', 390, 760);
      await p.locator('#ajustes').tap(); pide('el sonido sale marcado', await p.locator('#son').getAttribute('aria-pressed') == 'true'); pide('con el dedo no se explican teclas', !(await p.locator('#teclas').isVisible())); await p.context().close();
    },
    async teclado() { const p = await abre(900, 600, false, ''); await p.locator('#escena').focus(); await p.keyboard.down('Enter'); await p.waitForTimeout(1500); await p.keyboard.up('Enter'); let e = await p.evaluate(() => botijo.estado); pide('Intro llena', e.litros[0] > .5, e.litros[0].toFixed(2)); const h = e.hora; await p.keyboard.press('ArrowRight'); await p.waitForTimeout(800); pide('la flecha derecha pasa un cuarto de hora', (await p.evaluate(() => botijo.estado.hora)) - h > .25); await p.keyboard.press('d'); pide('la D lo mueve', await p.evaluate(() => botijo.patio.botijos[0].x) > .3); await p.keyboard.press('p'); pide('la P abre la puerta', await p.evaluate(() => botijo.patio.puerta)); await p.context().close(); },
    async calma() { const p = await abre(390, 760, true, '?para', { reducedMotion: 'reduce' }); await p.evaluate(() => { botijo.llena(0); botijo.pasa(3 * 3600); return botijo.haz(1); }); await p.screenshot({ path: `${D}/calma.png` }); pide('con menos movimiento no hay volutas', await p.evaluate(() => botijo.esc.volutas.length == 0)); await p.context().close(); },
  };
  const cual = process.argv.slice(3); for (const [n, f] of Object.entries(E)) if (!cual.length || cual.includes(n)) await f().catch(e => pide(n, false, e.message.split('\n')[0])); await b.close(); process.exitCode = mal ? 1 : 0; console.log(mal ? `${mal} mal` : 'todo bien');
})();
