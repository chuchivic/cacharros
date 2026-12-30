// Prueba la página de verdad con Playwright: node pruebas/pagina.cjs [scroll|pausas|teclado|final|sonido|calma|todo]
// Va con una ventana pequeña y calidad 0 para que el dibujo por software no mande.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const raiz = path.resolve(__dirname, '../..'), cual = process.argv[2] || 'todo', tipos = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2' };
let mal = 0; const ok = (c, t) => { console.log(c ? 'bien ' : 'MAL  ', t); if (!c) { mal++; process.exitCode = 1; } };
const espera = (p, f, a, ms = 45000) => p.waitForFunction(f, a, { timeout: ms, polling: 60 }).then(() => true, () => false);
const est = (p) => p.evaluate(() => { const e = inmortal.estado; return { ...e, linea: e.linea.sans.length, igual: 0 }; });
/** ¿El tablero que se ve es el de la posición FEN de ese instante? */
const cuadra = (p) => p.evaluate(async () => { const { Chess } = await import('./js/partida.js'), t = inmortal.estado.t, k = Math.round(t); if (Math.abs(t - k) > 0.06) return 'a medias ' + t; const a = inmortal.tablero(), b = {}; for (const f of new Chess(inmortal.estado.linea.fen[k]).board()) for (const x of f) if (x) b[x.square] = x.color + x.type; return JSON.stringify(Object.entries(a).sort()) === JSON.stringify(Object.entries(b).sort()) ? 'si' : 'distinto en ' + k; });

const PRUEBAS = {
  async scroll(abre) {
    const p = await abre(); const alto = await p.evaluate(() => ({ h: document.documentElement.scrollWidth > innerWidth, t: document.documentElement.scrollHeight })); ok(!alto.h, 'sin desplazamiento horizontal');
    // Un gesto larguísimo muere en la primera jugada clave; insistiendo se pasa por todas hasta la primera pausa
    await p.evaluate(() => scrollTo(0, 1e7)); ok(await espera(p, () => inmortal.estado.retenes === 7, null, 20000), 'el retén se suelta solo'); let e = await est(p); ok(Math.abs(e.t - 6) < 0.05, `bajar del tirón se detiene en el primer jaque (t=${e.t})`);
    await p.evaluate(() => scrollTo(0, 1e7)); await espera(p, () => inmortal.estado.retenes === 6); e = await est(p); ok(Math.abs(e.t - 22) < 0.05, `y luego en la caída del alfil (t=${e.t})`);
    await p.evaluate(() => scrollTo(0, 1e7)); await espera(p, () => inmortal.estado.pausa === 'pausa35'); e = await est(p); ok(e.pausa === 'pausa35' && e.t === 34, `y luego en la primera pausa (${e.pausa}, t=${e.t})`);
    await p.evaluate(() => inmortal.abre());
    // Ida y vuelta por todas las paradas con scroll real; en cada una el tablero debe ser el del FEN
    for (const [q, d] of [['hacia abajo', 1], ['hacia arriba', -1]]) {
      const v = await p.evaluate(async (d) => { const { Chess } = await import('./js/partida.js'), I = inmortal, P = [...I.paradas]; if (d < 0) P.reverse(); const mal = [], vistos = [];
        for (const y of P) { scrollTo(0, y * I.estado.U); for (let k = 0; k < 400; k++) { await new Promise(requestAnimationFrame); const e = I.estado; if (Math.abs(e.y - y) < 0.012) break; }
          const e = I.estado, n = Math.round(e.t), a = I.tablero(), b = {}; for (const f of new Chess(I.PARTIDA.fen[n]).board()) for (const x of f) if (x) b[x.square] = x.color + x.type; vistos.push(n); if (JSON.stringify(Object.entries(a).sort()) !== JSON.stringify(Object.entries(b).sort()) || Math.abs(e.t - n) > 0.05) mal.push([y, e.t]); } return { mal, vistos: [...new Set(vistos)] }; }, d);
      ok(!v.mal.length && v.vistos.length === 46, `${q}: ${v.vistos.length} posiciones, todas iguales al FEN ${JSON.stringify(v.mal)}`); ok(v.vistos.every((n, k) => !k || (n - v.vistos[k - 1]) * d === 1), `${q}: en orden, de ${v.vistos[0]} a ${v.vistos.at(-1)}`);
    }
    // Parar a media jugada: la pieza acaba de posarse
    await p.evaluate(() => { const t = inmortal.TRAMOS.find((t) => t.id === 'j9'); inmortal.salta(t.y0 + t.largo * 0.55); }); ok(await espera(p, () => inmortal.estado.t > 8.95 && inmortal.estado.t < 9.01), 'si el scroll se para a media jugada, la pieza termina de posarse');
  },
  async pausas(abre) {
    const p = await abre({ hasTouch: true, isMobile: true }), c = await p.context().newCDPSession(p);
    const dedo = async (a, b, medio) => { const A = await p.evaluate((q) => inmortal.pantalla(q), a), B = await p.evaluate((q) => inmortal.pantalla(q), b); await c.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: A[0], y: A[1] }] }); for (let k = 1; k <= 6; k++) { await c.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: A[0] + (B[0] - A[0]) * k / 6, y: A[1] + (B[1] - A[1]) * k / 6 + (k ? 46 : 0) - (k === 6 ? 6 : 0) }] }); await p.waitForTimeout(30); } if (medio) await medio(); await c.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); };
    await p.evaluate(() => inmortal.salta(inmortal.TRAMOS.find((t) => t.id === 'pausa35').y1 - 0.02)); ok(await espera(p, () => inmortal.estado.pausa === 'pausa35'), 'se abre la primera pausa'); await p.waitForTimeout(500);
    const y0 = await p.evaluate(() => scrollY), f = () => p.textContent('#frase');
    await dedo('f4', 'f6'); await p.waitForTimeout(400); ok(/Así no se mueve el alfil/.test(await f()), 'movimiento ilegal: ' + await f()); ok(await p.evaluate(() => scrollY) === y0, 'arrastrar una pieza no mueve la página');
    await espera(p, () => !inmortal.estado.mano); await dedo('f4', 'e3'); await espera(p, () => /torres/.test(document.querySelector('#frase').textContent)); ok(/torres/.test(await f()), 'fallo legal: pista «' + await f() + '»'); await espera(p, () => !inmortal.estado.mano); ok(await cuadra(p) === 'si', 'la pieza vuelve a su sitio tras fallar');
    await dedo('f4', 'd6'); ok(await espera(p, () => inmortal.estado.t > 34.9 && !inmortal.estado.viaje), 'acertar 18.Ad6 continúa la partida'); ok(await cuadra(p) === 'si', 'y el tablero queda bien: ' + await f());
    await p.evaluate(() => inmortal.salta(1e3)); await espera(p, () => inmortal.estado.pausa === 'pausa43'); await p.tap('#bPista'); const p1 = await f(); await p.tap('#bPista'); const p2 = await f(); ok(p1 !== p2 && /g8/.test(p1), `pistas: «${p1}» y «${p2}»`); await p.tap('#bSaltar'); ok(await espera(p, () => inmortal.estado.t > 42.9 && !inmortal.estado.viaje), 'se puede saltar 22.Df6+');
    // La última, tocando pieza y casilla
    await p.evaluate(() => inmortal.salta(1e3)); await espera(p, () => inmortal.estado.pausa === 'pausa45'); await p.waitForTimeout(500); for (const q of ['d6', 'e7']) { const [x, y] = await p.evaluate((q) => inmortal.pantalla(q), q); await p.touchscreen.tap(x, y); await p.waitForTimeout(250); }
    ok(await espera(p, () => inmortal.estado.t > 44.9 && !inmortal.estado.viaje), 'mate con dos toques'); ok(await cuadra(p) === 'si', 'mate en el tablero: ' + await p.textContent('#nota')); ok(await p.evaluate(() => inmortal.resueltas.size) === 3, 'las tres pausas resueltas');
    const s0 = await p.evaluate(() => scrollY); await c.send('Input.synthesizeScrollGesture', { x: 90, y: 120, yDistance: 500, speed: 3000 }).catch(() => {}); ok(await espera(p, (s) => scrollY < s - 200, s0, 8000), 'el dedo desliza la página hacia atrás sobre el tablero');
  },
  async teclado(abre) {
    const p = await abre(); await p.keyboard.press('ArrowDown'); await espera(p, () => !inmortal.estado.viaje); for (let k = 0; k < 3; k++) { await p.keyboard.press('ArrowDown'); await espera(p, (k) => !inmortal.estado.viaje && inmortal.estado.t > k + 0.9, k); }
    ok(await cuadra(p) === 'si' && Math.round((await est(p)).t) === 3, 'tres flechas, tres jugadas: ' + await p.textContent('#nota')); await p.keyboard.press('ArrowUp'); ok(await espera(p, () => !inmortal.estado.viaje && inmortal.estado.t < 2.1), 'flecha arriba deshace una');
    await p.keyboard.press('End'); ok(await espera(p, () => inmortal.estado.pausa === 'pausa35'), 'Fin lleva a la pausa'); await espera(p, () => !inmortal.estado.viaje); ok(await p.evaluate(() => document.activeElement.id) === 'c', 'el foco pasa al tablero');
    // de d4 a f4, coger, ir a d6 y soltar
    for (const k of ['ArrowRight', 'ArrowRight', 'Enter', 'ArrowLeft', 'ArrowLeft', 'ArrowUp', 'ArrowUp', 'Enter']) await p.keyboard.press(k); ok(await espera(p, () => inmortal.estado.t > 34.9 && !inmortal.estado.viaje), 'la pausa se resuelve con el teclado');
  },
  async final(abre) {
    const p = await abre({ viewport: { width: 360, height: 640 } }); await p.click('#bLibre'); ok(await espera(p, () => inmortal.estado.enFinal), 'el tablero libre se abre desde la portada'); await p.waitForTimeout(400); ok(/28 casillas/.test(await p.textContent('#lectura')), await p.textContent('#lectura'));
    ok(await p.evaluate(async () => { const { control } = await import('./js/partida.js'), c = control(inmortal.PARTIDA.fen[45]); return c.w.filter(Boolean).length === 28 && c.b.filter(Boolean).length === 39; }), 'los recuentos coinciden con chess.js');
    await p.fill('#rJugada', '0'); ok(await espera(p, () => inmortal.estado.t === 0), 'el deslizador lleva al principio'); ok(await cuadra(p) === 'si', 'posición inicial');
    const arrastra = async (a, b) => { const A = await p.evaluate((q) => inmortal.pantalla(q, 0.75), a), B = await p.evaluate((q) => inmortal.pantalla(q, 0.5), b); await p.mouse.move(...A); await p.mouse.down(); await p.mouse.move((A[0] + B[0]) / 2, (A[1] + B[1]) / 2, { steps: 3 }); await p.mouse.move(...B, { steps: 3 }); await p.mouse.up(); };
    await arrastra('d2', 'd4'); ok(await espera(p, () => inmortal.estado.t === 1 && inmortal.estado.linea.sans.join() === 'd4'), 'mover d4 abre una variante'); await arrastra('d7', 'd5'); await espera(p, () => inmortal.estado.t === 2); await arrastra('c2', 'c4'); await espera(p, () => inmortal.estado.t === 3); await arrastra('d5', 'c4'); ok(await espera(p, () => inmortal.estado.t === 4 && inmortal.estado.linea.sans.join() === 'd4,d5,c4,dxc4'), 'variante con captura'); ok(await cuadra(p) === 'si', 'y el tablero cuadra');
    await p.click('#bPartida'); ok(await espera(p, () => inmortal.estado.linea.sans.length === 45 && inmortal.estado.t === 0), 'deshacer la variante'); for (const v of ['w', 'b', '', 'wb']) await p.check(`input[value="${v}"]`, { force: true });
    await p.click('#bVolver'); ok(await espera(p, () => !inmortal.estado.enFinal && !inmortal.estado.viaje && Math.abs(inmortal.estado.t - 45) < 0.05), 'volver a la partida'); ok(await cuadra(p) === 'si', 'con el mate en su sitio');
    ok(await p.getAttribute('#bSonido', 'aria-pressed') === 'true', 'el sonido viene puesto'); await p.click('#bSonido'); await p.waitForTimeout(300); ok(await p.getAttribute('#bSonido', 'aria-pressed') === 'false', 'y se quita con el botón');
  },
  async sonido(abre) {
    const p = await abre(); ok(await p.evaluate(() => inmortal.S.nivel()) === 0, 'en silencio hasta que se pide'); await p.evaluate(() => inmortal.abre()); await p.keyboard.press('Shift');   // viene puesto: basta la primera tecla
    const oye = (id, u0, u1) => p.evaluate(async ([id, u0, u1]) => { const I = inmortal, t = I.TRAMOS.find((t) => t.id === id); I.salta(t.y0 + t.largo * u0); let m = 0; const f = performance.now() + 2600; await new Promise((r) => setTimeout(r, 700)); if (u1) scrollTo(0, (t.y0 + t.largo * u1) * I.estado.U); while (performance.now() < f) { await new Promise((r) => setTimeout(r, 25)); m = Math.max(m, I.S.nivel()); } return +m.toFixed(3); }, [id, u0, u1]);
    const fondo = await oye('j3', 0.02), tenso = await oye('j42', 0.97), mueve = await oye('j3', 0.1, 0.97), capta = await oye('j36', 0.1, 0.97), quieto = await oye('mate2', 0.9); console.log('      picos:', { fondo, tenso, mueve, capta, quieto });
    ok(tenso > fondo * 1.5, 'el ambiente crece con la tensión'); ok(mueve > fondo * 1.5, 'mover suena a madera'); ok(capta > mueve, 'capturar golpea más fuerte'); ok(quieto < tenso, 'en el mate se calla casi todo'); ok(Math.max(tenso, mueve, capta) < 1, 'sin saturar');
  },
  async calma(abre) {
    const p = await abre({ reducedMotion: 'reduce' }); await p.evaluate(() => inmortal.abre()); const v = await p.evaluate(async () => { const I = inmortal, r = new Set(); for (let y = 1.9; y < 9; y += 0.11) { scrollTo(0, y * I.estado.U); await new Promise(requestAnimationFrame); await new Promise(requestAnimationFrame); r.add(+(I.estado.t % 1).toFixed(2)); } return [...r]; }); ok(v.every((x) => x < 0.05 || x > 0.95), 'con movimiento reducido no hay piezas a medio camino: ' + v);
    const m = await p.evaluate(async () => { inmortal.salta(inmortal.paradas.at(-2)); for (let k = 0; k < 6; k++) await new Promise(requestAnimationFrame); return inmortal.estado.t; }); ok(m === 45, 'y se llega al mate');
  },
};
(async () => {
  const s = http.createServer((q, r) => { let f = path.join(raiz, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith('/')) f += 'index.html'; fs.readFile(f, (e, b) => { r.writeHead(e ? 404 : 200, { 'content-type': tipos[path.extname(f)] || 'application/octet-stream' }); r.end(e ? '' : b); }); }); await new Promise((f) => s.listen(0, f));
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const abre = async (o = {}) => { const c = await b.newContext({ viewport: { width: 220, height: 440 }, ...o }), p = await c.newPage(); p.on('pageerror', (e) => ok(false, 'error en la página: ' + e.message)); p.on('console', (m) => { if (m.type() === 'error' && !/ERR_FAILED/.test(m.text())) ok(false, 'consola: ' + m.text().slice(0, 300)); }); await p.route(/goatcounter|gc\.zgo\.at|siguiente\.js/, (r) => r.abort()); await p.goto(`http://localhost:${s.address().port}/inmortal/?calidad=0`); await espera(p, () => window.inmortal && !document.body.classList.contains('cargando')); return p; };
  for (const [n, f] of Object.entries(PRUEBAS)) if (cual === 'todo' || cual === n) { console.log('— ' + n); await f(abre); }
  await b.close(); s.close(); console.log(mal ? `${mal} fallos` : 'Todo bien');
})();
