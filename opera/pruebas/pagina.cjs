// Prueba la página de verdad con Playwright: node pruebas/pagina.cjs [scroll|pausas|salta|teclado|final|sonido|calma|todo]
// Va con una ventana pequeña y calidad 0 para que el dibujo por software no mande.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const raiz = path.resolve(__dirname, '../..'), cual = process.argv[2] || 'todo', tipos = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2' };
let mal = 0; const ok = (c, t) => { console.log(c ? 'bien ' : 'MAL  ', t); if (!c) { mal++; process.exitCode = 1; } };
const espera = (p, f, a, ms = 45000) => p.waitForFunction(f, a, { timeout: ms, polling: 60 }).then(() => true, () => false);
const est = (p) => p.evaluate(() => { const e = opera.estado; return { ...e, linea: e.linea.sans.length, igual: 0 }; });
/** ¿El tablero que se ve es el de la posición FEN de ese instante? */
const cuadra = (p) => p.evaluate(async () => { const { Chess } = await import('./js/partida.js'), t = opera.estado.t, k = Math.round(t); if (Math.abs(t - k) > 0.06) return 'a medias ' + t; const a = opera.tablero(), b = {}; for (const f of new Chess(opera.estado.linea.fen[k]).board()) for (const x of f) if (x) b[x.square] = x.color + x.type; return JSON.stringify(Object.entries(a).sort()) === JSON.stringify(Object.entries(b).sort()) ? 'si' : 'distinto en ' + k; });

const PRUEBAS = {
  async scroll(abre) {
    const p = await abre(); const alto = await p.evaluate(() => ({ h: document.documentElement.scrollWidth > innerWidth, t: document.documentElement.scrollHeight })); ok(!alto.h, 'sin desplazamiento horizontal');
    // Un gesto largo muere en cada jugada clave; insistiendo se llega a la primera pausa
    let paradas = 0; for (let k = 0; k < 6; k++) { await p.evaluate(() => scrollTo(0, 1e7)); const q = await espera(p, () => opera.estado.pausa === 'pausa31', null, 4000); if (q) break; paradas++; } ok(paradas > 0, `antes de la primera pausa hay ${paradas} paradas`); await espera(p, () => opera.estado.pausa === 'pausa31'); let e = await est(p); ok(e.pausa === 'pausa31' && e.t === 30, `bajar del tirón se detiene en la primera pausa (${e.pausa}, t=${e.t})`);
    await p.evaluate(() => opera.abre());
    // Ida y vuelta por todas las paradas con scroll real; en cada una el tablero debe ser el del FEN
    for (const [q, d] of [['hacia abajo', 1], ['hacia arriba', -1]]) {
      const v = await p.evaluate(async (d) => { const { Chess } = await import('./js/partida.js'), I = opera, P = [...I.paradas]; if (d < 0) P.reverse(); const mal = [], vistos = [];
        for (const y of P) { scrollTo(0, y * I.estado.U); for (let k = 0; k < 400; k++) { await new Promise(requestAnimationFrame); const e = I.estado; if (Math.abs(e.y - y) < 0.012) break; }
          const e = I.estado, n = Math.round(e.t), a = I.tablero(), b = {}; for (const f of new Chess(I.PARTIDA.fen[n]).board()) for (const x of f) if (x) b[x.square] = x.color + x.type; vistos.push(n); if (JSON.stringify(Object.entries(a).sort()) !== JSON.stringify(Object.entries(b).sort()) || Math.abs(e.t - n) > 0.05) mal.push([y, e.t]); } return { mal, vistos: [...new Set(vistos)] }; }, d);
      ok(!v.mal.length && v.vistos.length === 34, `${q}: ${v.vistos.length} posiciones, todas iguales al FEN ${JSON.stringify(v.mal)}`); ok(v.vistos.every((n, k) => !k || (n - v.vistos[k - 1]) * d === 1), `${q}: en orden, de ${v.vistos[0]} a ${v.vistos.at(-1)}`);
    }
    // Parar a media jugada: la pieza acaba de posarse
    await p.evaluate(() => { const t = opera.TRAMOS.find((t) => t.id === 'j9'); opera.salta(t.y0 + t.largo * 0.55); }); ok(await espera(p, () => opera.estado.t > 8.95 && opera.estado.t < 9.01), 'si el scroll se para a media jugada, la pieza termina de posarse');
  },
  async pausas(abre) {
    const p = await abre({ hasTouch: true, isMobile: true }), c = await p.context().newCDPSession(p);
    const dedo = async (a, b) => { const A = await p.evaluate((q) => opera.pantalla(q), a), B = await p.evaluate((q) => opera.pantalla(q), b); await c.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: A[0], y: A[1] }] }); for (let k = 1; k <= 6; k++) { await c.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: A[0] + (B[0] - A[0]) * k / 6, y: A[1] + (B[1] - A[1]) * k / 6 + (k ? 46 : 0) - (k === 6 ? 6 : 0) }] }); await p.waitForTimeout(30); } await c.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); };
    await p.evaluate(() => opera.salta(opera.TRAMOS.find((t) => t.id === 'pausa31').y1 - 0.02)); ok(await espera(p, () => opera.estado.pausa === 'pausa31'), 'se abre la primera pausa'); await p.waitForTimeout(500);
    const y0 = await p.evaluate(() => scrollY), f = () => p.textContent('#frase');
    await dedo('b3', 'c5'); await p.waitForTimeout(400); ok(/Así no se mueve la dama/.test(await f()), 'movimiento ilegal: ' + await f()); ok(await p.evaluate(() => scrollY) === y0, 'arrastrar una pieza no mueve la página');
    await espera(p, () => !opera.estado.mano); await dedo('b3', 'b5'); ok(await espera(p, () => /tapa la columna/.test(document.querySelector('#frase').textContent)), 'fallo legal: pista «' + await f() + '»'); await espera(p, () => !opera.estado.mano); ok(await cuadra(p) === 'si', 'la pieza vuelve a su sitio tras fallar');
    await dedo('b3', 'b8'); ok(await espera(p, () => opera.estado.t > 30.9 && !opera.estado.viaje), 'acertar 16.Db8+ continúa la partida'); ok(await cuadra(p) === 'si', 'y el tablero queda bien: ' + await f());
    await p.evaluate(() => opera.salta(1e3)); await espera(p, () => opera.estado.pausa === 'pausa33'); await p.tap('#bPista'); const p1 = await f(); await p.tap('#bPista'); const p2 = await f(); ok(p1 !== p2 && /columna/.test(p1), `pistas: «${p1}» y «${p2}»`); await p.waitForTimeout(400);
    // La última, tocando pieza y casilla
    for (const q of ['d1', 'd8']) { const [x, y] = await p.evaluate((q) => opera.pantalla(q), q); await p.touchscreen.tap(x, y); await p.waitForTimeout(250); }
    ok(await espera(p, () => opera.estado.t > 32.9 && !opera.estado.viaje), 'mate con dos toques'); ok(await cuadra(p) === 'si', 'mate en el tablero: ' + await p.textContent('#nota')); ok(await p.evaluate(() => opera.resueltas.size) === 2, 'las dos pausas resueltas');
    const s0 = await p.evaluate(() => scrollY); await c.send('Input.synthesizeScrollGesture', { x: 90, y: 120, yDistance: 500, speed: 3000 }).catch(() => {}); ok(await espera(p, (s) => scrollY < s - 200, s0, 8000), 'el dedo desliza la página hacia atrás sobre el tablero');
  },
  async salta(abre) {
    const p = await abre(); await p.evaluate(() => opera.salta(1e3)); await espera(p, () => opera.estado.pausa === 'pausa31'); await p.click('#bSaltar'); ok(await espera(p, () => opera.estado.t > 30.9 && !opera.estado.viaje), 'se puede saltar 16.Db8+');
    const e = async (id, u) => { await p.evaluate(([id, u]) => { opera.abre(); const t = opera.TRAMOS.find((t) => t.id === id); opera.salta(t.y0 + t.largo * u); }, [id, u]); await p.waitForTimeout(350); return est(p); };
    let q = await e('apertura', 0); ok(q.telon === 1 && q.luces.join() === '0,0', 'al empezar, telón echado y candilejas apagadas'); q = await e('j20', 0.97); ok(q.telon === 0 && q.luces.join() === '5,3', `a mitad, telón abierto y ${q.luces} piezas en escena`); q = await e('mate4', 0.97); ok(q.telon === 1 && q.luces.join() === '7,5', `en el mate, telón echado y ${q.luces} piezas en escena`); q = await e('j3', 0.97); ok(q.telon === 0 && q.luces.join() === '1,0', 'y al volver atrás todo se deshace');
  },
  async teclado(abre) {
    const p = await abre(); await p.keyboard.press('ArrowDown'); await espera(p, () => !opera.estado.viaje); for (let k = 0; k < 3; k++) { await p.keyboard.press('ArrowDown'); await espera(p, (k) => !opera.estado.viaje && opera.estado.t > k + 0.9, k); }
    ok(await cuadra(p) === 'si' && Math.round((await est(p)).t) === 3, 'tres flechas, tres jugadas: ' + await p.textContent('#nota')); await p.keyboard.press('ArrowUp'); ok(await espera(p, () => !opera.estado.viaje && opera.estado.t < 2.1), 'flecha arriba deshace una');
    await p.keyboard.press('End'); ok(await espera(p, () => opera.estado.pausa === 'pausa31'), 'Fin lleva a la pausa'); await espera(p, () => !opera.estado.viaje); ok(await p.evaluate(() => document.activeElement.id) === 'c', 'el foco pasa al tablero');
    // de d4 a b3, coger, ir a b8 y soltar (se ve desde las negras: las flechas van según la pantalla)
    for (const k of ['ArrowRight', 'ArrowRight', 'ArrowUp', 'Enter', 'ArrowDown', 'ArrowDown', 'ArrowDown', 'ArrowDown', 'ArrowDown', 'Enter']) await p.keyboard.press(k); ok(await espera(p, () => opera.estado.t > 30.9 && !opera.estado.viaje), 'la pausa se resuelve con el teclado');
  },
  async final(abre) {
    const p = await abre({ viewport: { width: 360, height: 640 } }); await p.click('#bLibre'); ok(await espera(p, () => opera.estado.enFinal), 'el tablero libre se abre desde la portada'); await p.waitForTimeout(400); ok(/28 casillas/.test(await p.textContent('#lectura')), await p.textContent('#lectura'));
    ok(await p.evaluate(async () => { const { control } = await import('./js/partida.js'), c = control(opera.PARTIDA.fen[33]); return c.w.filter(Boolean).length === 28 && c.b.filter(Boolean).length === 31; }), 'los recuentos coinciden con chess.js');
    await p.fill('#rJugada', '0'); ok(await espera(p, () => opera.estado.t === 0), 'el deslizador lleva al principio'); ok(await cuadra(p) === 'si', 'posición inicial');
    const arrastra = async (a, b) => { const A = await p.evaluate((q) => opera.pantalla(q, 0.75), a), B = await p.evaluate((q) => opera.pantalla(q, 0.5), b); await p.mouse.move(...A); await p.mouse.down(); await p.mouse.move((A[0] + B[0]) / 2, (A[1] + B[1]) / 2, { steps: 3 }); await p.mouse.move(...B, { steps: 3 }); await p.mouse.up(); };
    await arrastra('d2', 'd4'); ok(await espera(p, () => opera.estado.t === 1 && opera.estado.linea.sans.join() === 'd4'), 'mover d4 abre una variante'); await arrastra('d7', 'd5'); await espera(p, () => opera.estado.t === 2); await arrastra('c2', 'c4'); await espera(p, () => opera.estado.t === 3); await arrastra('d5', 'c4'); ok(await espera(p, () => opera.estado.t === 4 && opera.estado.linea.sans.join() === 'd4,d5,c4,dxc4'), 'variante con captura'); ok(await cuadra(p) === 'si', 'y el tablero cuadra');
    await p.click('#bPartida'); ok(await espera(p, () => opera.estado.linea.sans.length === 33 && opera.estado.t === 0), 'deshacer la variante'); for (const v of ['w', 'b', '', 'wb']) await p.check(`input[value="${v}"]`, { force: true });
    await p.click('#bVolver'); ok(await espera(p, () => !opera.estado.enFinal && !opera.estado.viaje && Math.abs(opera.estado.t - 33) < 0.05), 'volver a la partida'); ok(await cuadra(p) === 'si', 'con el mate en su sitio');
    ok(await p.getAttribute('#bSonido', 'aria-pressed') === 'true', 'el sonido viene puesto'); await p.click('#bSonido'); await p.waitForTimeout(300); ok(await p.getAttribute('#bSonido', 'aria-pressed') === 'false', 'y se quita con el botón');
  },
  async sonido(abre) {
    const p = await abre(); ok(await p.evaluate(() => opera.S.nivel()) === 0, 'en silencio hasta que se pide'); await p.evaluate(() => opera.abre()); await p.keyboard.press('Shift');   // viene puesto: basta la primera tecla
    const oye = (id, u0, u1, calma = 700) => p.evaluate(async ([id, u0, u1, calma]) => { const I = opera, t = I.TRAMOS.find((t) => t.id === id); I.salta(t.y0 + t.largo * u0); let m = 0; const f = performance.now() + 1900 + calma; await new Promise((r) => setTimeout(r, calma)); if (u1) scrollTo(0, (t.y0 + t.largo * u1) * I.estado.U); while (performance.now() < f) { await new Promise((r) => setTimeout(r, 25)); m = Math.max(m, I.S.nivel()); } return +m.toFixed(3); }, [id, u0, u1, calma]);
    const uno = await oye('j2', 0.97), tutti = await oye('j28', 0.97), mueve = await oye('j2', 0.1, 0.97), capta = await oye('j29', 0.1, 0.97), calla = await oye('j31', 0.97, null, 3400), aplauso = await oye('mate4', 0.97); console.log('      picos:', { uno, tutti, mueve, capta, calla, aplauso });
    ok(uno > 0.01, 'la orquesta suena desde la primera jugada'); ok(tutti > uno * 1.4, 'y crece con cada instrumento'); ok(calla < uno * 0.5, 'al entregar la dama se calla'); ok(aplauso > calla * 2, 'y con el mate llegan los aplausos'); ok(mueve > uno, 'las piezas se oyen por encima'); ok(Math.max(tutti, mueve, capta, aplauso) < 1, 'sin saturar');
  },
  async calma(abre) {
    const p = await abre({ reducedMotion: 'reduce' }); await p.evaluate(() => opera.abre()); const v = await p.evaluate(async () => { const I = opera, r = new Set(); for (let y = 1.9; y < 9; y += 0.11) { scrollTo(0, y * I.estado.U); await new Promise(requestAnimationFrame); await new Promise(requestAnimationFrame); r.add(+(I.estado.t % 1).toFixed(2)); } return [...r]; }); ok(v.every((x) => x < 0.05 || x > 0.95), 'con movimiento reducido no hay piezas a medio camino: ' + v);
    const m = await p.evaluate(async () => { opera.salta(opera.paradas.at(-2)); for (let k = 0; k < 6; k++) await new Promise(requestAnimationFrame); return opera.estado.t; }); ok(m === 33, 'y se llega al mate');
  },
};
(async () => {
  const s = http.createServer((q, r) => { let f = path.join(raiz, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith('/')) f += 'index.html'; fs.readFile(f, (e, b) => { r.writeHead(e ? 404 : 200, { 'content-type': tipos[path.extname(f)] || 'application/octet-stream' }); r.end(e ? '' : b); }); }); await new Promise((f) => s.listen(0, f));
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const abre = async (o = {}) => { const c = await b.newContext({ viewport: { width: 220, height: 440 }, ...o }), p = await c.newPage(); p.on('pageerror', (e) => ok(false, 'error en la página: ' + e.message)); p.on('console', (m) => { if (m.type() === 'error' && !/ERR_FAILED/.test(m.text())) ok(false, 'consola: ' + m.text().slice(0, 300)); }); await p.route(/goatcounter|gc\.zgo\.at|siguiente\.js/, (r) => r.abort()); await p.goto(`http://localhost:${s.address().port}/opera/?calidad=0`); await espera(p, () => window.opera && !document.body.classList.contains('cargando')); return p; };
  for (const [n, f] of Object.entries(PRUEBAS)) if (cual === 'todo' || cual === n) { console.log('— ' + n); await f(abre); }
  await b.close(); s.close(); console.log(mal ? `${mal} fallos` : 'Todo bien');
})();
