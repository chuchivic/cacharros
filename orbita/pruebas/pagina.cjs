// Prueba la página de verdad con Playwright: node pruebas/pagina.cjs [scroll|pausas|salta|camara|teclado|final|sonido|calma|todo]
// Va con una ventana pequeña y calidad 0 para que el dibujo por software no mande.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const raiz = path.resolve(__dirname, '../..'), cual = process.argv[2] || 'todo', tipos = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.webp': 'image/webp', '.jpg': 'image/jpeg' };
let mal = 0; const ok = (c, t) => { console.log(c ? 'bien ' : 'MAL  ', t); if (!c) { mal++; process.exitCode = 1; } };
const espera = (p, f, a, ms = 45000) => p.waitForFunction(f, a, { timeout: ms, polling: 60 }).then(() => true, () => false);
const est = (p) => p.evaluate(() => { const e = orbita.estado; return { ...e, linea: e.linea.sans.length, igual: 0 }; });
/** ¿El tablero que se ve es el de la posición FEN de ese instante? */
const cuadra = (p) => p.evaluate(async () => { const { Chess } = await import('./js/partida.js'), t = orbita.estado.t, k = Math.round(t); if (Math.abs(t - k) > 0.06) return 'a medias ' + t; const a = orbita.tablero(), b = {}; for (const f of new Chess(orbita.estado.linea.fen[k]).board()) for (const x of f) if (x) b[x.square] = x.color + x.type; return JSON.stringify(Object.entries(a).sort()) === JSON.stringify(Object.entries(b).sort()) ? 'si' : 'distinto en ' + k; });

const PRUEBAS = {
  async scroll(abre) {
    const p = await abre(); const alto = await p.evaluate(() => ({ h: document.documentElement.scrollWidth > innerWidth, t: document.documentElement.scrollHeight })); ok(!alto.h, 'sin desplazamiento horizontal');
    await p.evaluate(() => scrollTo(0, 1e7)); await espera(p, () => orbita.estado.pausa === 'pausa61'); let e = await est(p); ok(e.pausa === 'pausa61' && e.t === 60, `bajar del tirón se detiene en la primera pausa (${e.pausa}, t=${e.t})`);
    await p.evaluate(() => orbita.abre());
    // Ida y vuelta por todas las paradas con scroll real; en cada una el tablero debe ser el del FEN
    for (const [q, d] of [['hacia abajo', 1], ['hacia arriba', -1]]) {
      const v = await p.evaluate(async (d) => { const { Chess } = await import('./js/partida.js'), I = orbita, P = [...I.paradas]; if (d < 0) P.reverse(); const mal = [], vistos = [];
        for (const y of P) { scrollTo(0, y * I.estado.U); for (let k = 0; k < 400; k++) { await new Promise(requestAnimationFrame); const e = I.estado; if (Math.abs(e.y - y) < 0.012) break; }
          const e = I.estado, n = Math.round(e.t), a = I.tablero(), b = {}; for (const f of new Chess(I.PARTIDA.fen[n]).board()) for (const x of f) if (x) b[x.square] = x.color + x.type; vistos.push(n); if (JSON.stringify(Object.entries(a).sort()) !== JSON.stringify(Object.entries(b).sort()) || Math.abs(e.t - n) > 0.12) mal.push([y, e.t]); } return { mal, vistos: [...new Set(vistos)] }; }, d);
      ok(!v.mal.length && v.vistos.length === 71, `${q}: ${v.vistos.length} posiciones, todas iguales al FEN ${JSON.stringify(v.mal)}`); ok(v.vistos.every((n, k) => !k || (n - v.vistos[k - 1]) * d === 1), `${q}: en orden, de ${v.vistos[0]} a ${v.vistos.at(-1)}`);
    }
    // Parar a media jugada: la pieza acaba de posarse
    await p.evaluate(() => { const t = orbita.TRAMOS.find((t) => t.id === 'j9'); orbita.salta(t.y0 + t.largo * 0.32); }); ok(await espera(p, () => Math.abs(orbita.estado.t - 17) < 0.05), 'si el scroll se para a media jugada, la pieza termina de posarse');
  },
  async pausas(abre) {
    const p = await abre({ hasTouch: true, isMobile: true }), c = await p.context().newCDPSession(p);
    const dedo = async (a, b) => { const A = await p.evaluate((q) => orbita.pantalla(q), a), B = await p.evaluate((q) => orbita.pantalla(q), b); await c.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: A[0], y: A[1] }] }); for (let k = 1; k <= 6; k++) { await c.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: A[0] + (B[0] - A[0]) * k / 6, y: A[1] + (B[1] - A[1]) * k / 6 + (k ? 46 : 0) - (k === 6 ? 6 : 0) }] }); await p.waitForTimeout(30); } await c.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); };
    await p.evaluate(() => orbita.salta(orbita.TRAMOS.find((t) => t.id === 'pausa61').y1 - 0.02)); ok(await espera(p, () => orbita.estado.pausa === 'pausa61'), 'se abre la primera pausa'); await p.waitForTimeout(500);
    const y0 = await p.evaluate(() => scrollY), f = () => p.textContent('#frase');
    await dedo('f4', 'f6'); await p.waitForTimeout(400); ok(/Así no se mueve el alfil/.test(await f()), 'movimiento ilegal: ' + await f()); ok(await p.evaluate(() => scrollY) === y0, 'arrastrar una pieza no mueve la página');
    await espera(p, () => !orbita.estado.mano); await dedo('f4', 'd6'); ok(await espera(p, () => /diagonal/.test(document.querySelector('#frase').textContent)), 'fallo legal: pista «' + await f() + '»'); await espera(p, () => !orbita.estado.mano); ok(await cuadra(p) === 'si', 'la pieza vuelve a su sitio tras fallar');
    await dedo('f4', 'e5'); ok(await espera(p, () => orbita.estado.t > 60.9 && !orbita.estado.viaje), 'acertar 31.Ae5+ continúa la partida'); ok(await cuadra(p) === 'si', 'y el tablero queda bien: ' + await f());
    await p.evaluate(() => orbita.salta(1e3)); await espera(p, () => orbita.estado.pausa === 'pausa67'); await p.tap('#bPista'); const p1 = await f(); await p.tap('#bPista'); const p2 = await f(); ok(p1 !== p2 && /distraerla/.test(p1), `pistas: «${p1}» y «${p2}»`); await p.waitForTimeout(400);
    // La última, tocando pieza y casilla
    for (const q of ['e1', 'e8']) { const [x, y] = await p.evaluate((q) => orbita.pantalla(q), q); await p.touchscreen.tap(x, y); await p.waitForTimeout(250); }
    ok(await espera(p, () => orbita.estado.t > 66.9 && !orbita.estado.viaje), 'la torre, con dos toques'); ok(await cuadra(p) === 'si', 'jaque en el tablero: ' + await p.textContent('#nota')); ok(await p.evaluate(() => orbita.resueltas.size) === 2, 'las dos pausas resueltas');
    const s0 = await p.evaluate(() => scrollY); await c.send('Input.synthesizeScrollGesture', { x: 90, y: 120, yDistance: 500, speed: 3000 }).catch(() => {}); ok(await espera(p, (s) => scrollY < s - 200, s0, 8000), 'el dedo desliza la página hacia atrás sobre el tablero');
  },
  async salta(abre) {
    const p = await abre(); await p.evaluate(() => orbita.salta(1e3)); await espera(p, () => orbita.estado.pausa === 'pausa61'); await p.click('#bSaltar'); ok(await espera(p, () => orbita.estado.t > 60.9 && !orbita.estado.viaje), 'se puede saltar 31.Ae5+');
    const e = async (id, u) => { await p.evaluate(([id, u]) => { orbita.abre(); const t = orbita.TRAMOS.find((t) => t.id === id); orbita.salta(t.y0 + t.largo * u); }, [id, u]); await p.waitForTimeout(350); return est(p); };
    let q = await e('apertura', 0); ok(q.modo === 'fuera' && q.senal === 0, 'al empezar se ve la nave desde fuera'); q = await e('j5', 0.4); ok(q.modo === 'dentro' && q.senal === 1, 'con jugadas, dentro y con radio'); q = await e('s2b', 0.4); ok(q.senal === 0 && await p.textContent('#vuelo span') === 'Sin radio', 'al otro lado, sin radio'); q = await e('salida', 0.95); ok(q.modo === 'fuera', 'y al acabar se sale otra vez');
    // Todas las respuestas de la Tierra tienen una estación a la vista desde la que salir
    const sin = await p.evaluate(async () => { const I = orbita, mal = []; for (const t of I.TRAMOS.filter((t) => t.tipo === 'jugada' && t.n % 2 === 0)) { I.salta(t.y0 + t.largo * (t.n - t.de === 2 ? 0.55 : 0.2)); for (let k = 0; k < 3; k++) await new Promise(requestAnimationFrame); const e = I.estado; if (!e.estacion || !e.onda) mal.push(t.id); } return mal; }); ok(!sin.length, 'las 35 respuestas salen de una estación visible ' + sin);
  },
  async camara(abre) {
    const p = await abre({ viewport: { width: 160, height: 320 } }); const v = await p.evaluate(async () => { const I = orbita; I.abre(); let ant = null, max = 0, donde = '', roto = []; for (let y = 0; y < I.TOTAL - 0.5; y += 0.04) { I.salta(y); await new Promise(requestAnimationFrame); const e = I.estado, c = e.modo === 'dentro' ? ['d4', 'e6', 'c2'].map((q) => I.pantalla(q)) : null; if (c && !c.flat().every(isFinite)) roto.push(e.tramo); else if (c && ant) { const d = Math.max(...c.map((q, k) => Math.hypot(q[0] - ant[k][0], q[1] - ant[k][1]))) / 320; if (d > max) { max = d; donde = e.tramo; } } ant = c; } return { max, donde, roto: [...new Set(roto)] }; });
    ok(!v.roto.length, 'la cámara está definida en todo el recorrido ' + v.roto); ok(v.max < 0.2, `y no da saltos: como mucho ${(v.max * 100).toFixed(0)} % de la pantalla cada 4 centésimas de scroll (${v.donde})`);
  },
  async teclado(abre) {
    const p = await abre(); await p.keyboard.press('ArrowDown'); await espera(p, () => !orbita.estado.viaje); for (let k = 0; k < 3; k++) { await p.keyboard.press('ArrowDown'); await espera(p, (k) => !orbita.estado.viaje && orbita.estado.t > k + 0.9, k); }
    ok(await cuadra(p) === 'si' && Math.round((await est(p)).t) === 3, 'tres flechas, tres jugadas: ' + await p.textContent('#nota')); await p.keyboard.press('ArrowUp'); ok(await espera(p, () => !orbita.estado.viaje && orbita.estado.t < 2.1), 'flecha arriba deshace una');
    await p.keyboard.press('End'); ok(await espera(p, () => orbita.estado.pausa === 'pausa61'), 'Fin lleva a la pausa'); await espera(p, () => !orbita.estado.viaje); ok(await p.evaluate(() => document.activeElement.id) === 'c', 'el foco pasa al tablero');
    // de d4 a f4, coger, ir a e5 y soltar
    for (const k of ['ArrowRight', 'ArrowRight', 'Enter', 'ArrowLeft', 'ArrowUp', 'Enter']) await p.keyboard.press(k); ok(await espera(p, () => orbita.estado.t > 60.9 && !orbita.estado.viaje), 'la pausa se resuelve con el teclado');
  },
  async final(abre) {
    const p = await abre({ viewport: { width: 360, height: 640 } }); await p.click('#bLibre'); ok(await espera(p, () => orbita.estado.enFinal), 'el tablero libre se abre desde la portada'); await p.waitForTimeout(400); ok(/28 casillas/.test(await p.textContent('#lectura')), await p.textContent('#lectura'));
    ok(await p.evaluate(async () => { const { control } = await import('./js/partida.js'), c = control(orbita.PARTIDA.fen[70]); return c.w.filter(Boolean).length === 28 && c.b.filter(Boolean).length === 28; }), 'los recuentos coinciden con chess.js');
    await p.fill('#rJugada', '0'); ok(await espera(p, () => orbita.estado.t === 0), 'el deslizador lleva al principio'); ok(await cuadra(p) === 'si', 'posición inicial');
    const arrastra = async (a, b) => { const A = await p.evaluate((q) => orbita.pantalla(q, 0.75), a), B = await p.evaluate((q) => orbita.pantalla(q, 0.5), b); await p.mouse.move(...A); await p.mouse.down(); await p.mouse.move((A[0] + B[0]) / 2, (A[1] + B[1]) / 2, { steps: 3 }); await p.mouse.move(...B, { steps: 3 }); await p.mouse.up(); };
    await arrastra('e2', 'e4'); ok(await espera(p, () => orbita.estado.t === 1 && orbita.estado.linea.sans.join() === 'e4'), 'mover e4 abre una variante'); await arrastra('d7', 'd5'); await espera(p, () => orbita.estado.t === 2); await arrastra('g1', 'f3'); await espera(p, () => orbita.estado.t === 3); await arrastra('d5', 'e4'); ok(await espera(p, () => orbita.estado.t === 4 && orbita.estado.linea.sans.join() === 'e4,d5,Nf3,dxe4'), 'variante con captura'); ok(await cuadra(p) === 'si', 'y el tablero cuadra');
    await p.click('#bPartida'); ok(await espera(p, () => orbita.estado.linea.sans.length === 70 && orbita.estado.t === 0), 'deshacer la variante'); for (const v of ['w', 'b', '', 'wb']) await p.check(`input[value="${v}"]`, { force: true });
    await p.click('#bVolver'); ok(await espera(p, () => !orbita.estado.enFinal && !orbita.estado.viaje && Math.abs(orbita.estado.t - 70) < 0.05), 'volver a la partida'); ok(await cuadra(p) === 'si', 'con las tablas en su sitio');
    ok(await p.getAttribute('#bSonido', 'aria-pressed') === 'true', 'el sonido viene puesto'); await p.click('#bSonido'); await p.waitForTimeout(300); ok(await p.getAttribute('#bSonido', 'aria-pressed') === 'false', 'y se quita con el botón');
  },
  async sonido(abre) {
    const p = await abre(); ok(await p.evaluate(() => orbita.S.nivel()) === 0, 'en silencio hasta que se pide'); await p.evaluate(() => orbita.abre()); await p.keyboard.press('Shift');   // viene puesto: basta la primera tecla
    const oye = (id, u0, u1, calma = 700) => p.evaluate(async ([id, u0, u1, calma]) => { const I = orbita, t = I.TRAMOS.find((t) => t.id === id); I.salta(t.y0 + t.largo * u0); let m = 0; const f = performance.now() + 1900 + calma; await new Promise((r) => setTimeout(r, calma)); if (u1) scrollTo(0, (t.y0 + t.largo * u1) * I.estado.U); while (performance.now() < f) { await new Promise((r) => setTimeout(r, 25)); m = Math.max(m, I.S.nivel()); } return +m.toFixed(3); }, [id, u0, u1, calma]);
    const radio = await oye('j2', 0.97, null, 2500), habla = await oye('j2', 0.05, 0.97), mudo = await oye('s1b', 0.3, null, 3500), clic = await oye('m63', 0.1, 0.97, 2500); console.log('      picos:', { radio, habla, mudo, clic });
    ok(radio > 0.004, 'con señal hay ruido de radio'); ok(habla > radio * 2, 'las jugadas se oyen dictadas y colocadas'); ok(mudo > 0.001 && mudo < radio, 'sin señal se oye menos que con ella: solo la cabina y un coro lejano'); ok(Math.max(habla, clic, mudo) < 1, 'sin saturar');
  },
  async calma(abre) {
    const p = await abre({ reducedMotion: 'reduce' }); await p.evaluate(() => orbita.abre()); const v = await p.evaluate(async () => { const I = orbita, r = new Set(); for (let y = 2.5; y < 9; y += 0.11) { scrollTo(0, y * I.estado.U); await new Promise(requestAnimationFrame); await new Promise(requestAnimationFrame); r.add(+(I.estado.t % 1).toFixed(2)); } return [...r]; }); ok(v.every((x) => x < 0.07 || x > 0.93), 'con movimiento reducido no hay piezas a medio camino: ' + v);
    const m = await p.evaluate(async () => { orbita.salta(orbita.paradas.at(-2)); for (let k = 0; k < 6; k++) await new Promise(requestAnimationFrame); return orbita.estado.t; }); ok(m === 70, 'y se llega a las tablas');
  },
};
(async () => {
  const s = http.createServer((q, r) => { let f = path.join(raiz, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith('/')) f += 'index.html'; fs.readFile(f, (e, b) => { r.writeHead(e ? 404 : 200, { 'content-type': tipos[path.extname(f)] || 'application/octet-stream' }); r.end(e ? '' : b); }); }); await new Promise((f) => s.listen(0, f));
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const abre = async (o = {}) => { const c = await b.newContext({ viewport: { width: 220, height: 440 }, ...o }), p = await c.newPage(); p.on('pageerror', (e) => ok(false, 'error en la página: ' + e.message)); p.on('console', (m) => { if (m.type() === 'error' && !/ERR_FAILED/.test(m.text())) ok(false, 'consola: ' + m.text().slice(0, 300)); }); await p.route(/goatcounter|gc\.zgo\.at|siguiente\.js/, (r) => r.abort()); await p.goto(`http://localhost:${s.address().port}/orbita/?calidad=0`); await espera(p, () => window.orbita && !document.body.classList.contains('cargando')); return p; };
  for (const [n, f] of Object.entries(PRUEBAS)) if (cual === 'todo' || cual === n) { console.log('— ' + n); await f(abre); }
  await b.close(); s.close(); console.log(mal ? `${mal} fallos` : 'Todo bien');
})();
