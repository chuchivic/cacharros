// Maneja la página como lo haría una persona, con ratón y con dedos, y comprueba lo que pasa en el valle.
//   python3 -m http.server 8123   (en la raíz del repo)   y luego   node cauce/pruebas/pagina.cjs [raton|tiempo|dedos|sonido|mundos]
const { chromium } = require('playwright');
const cual = process.argv[2], URL = process.env.URL || 'http://localhost:8123/cauce/';
let mal = 0; const ok = (c, t) => { console.log(c ? 'bien ' : 'MAL  ', t); if (!c) mal++; };
async function abre(b, opc, hash) {
  const p = await (await b.newContext(opc)).newPage(), errores = [];
  p.on('console', (m) => { if (m.type() === 'error' || (m.type() === 'warning' && !/GPU stall|swiftshader|software/i.test(m.text()))) errores.push(m.text().slice(0, 300)); }); p.on('pageerror', (e) => errores.push(e.message));
  const fuera = []; p.on('request', (r) => { if (!r.url().startsWith(new (globalThis.URL)(URL).origin) && !/^((data|blob):|https?:\/\/gc\.zgo\.at\/count\.js$)/.test(r.url())) fuera.push(r.url()); });
  await p.goto(URL + '?calidad=0' + hash); await p.waitForFunction(() => window.__cauce?.E.listo, null, { timeout: 60000 });
  p.errores = errores; p.fuera = fuera; p.E = (f, a) => p.evaluate(f, a);
  /** Píxel de la pantalla donde cae una celda del terreno. */
  p.px = (x, z) => p.evaluate(([x, z]) => { const { cam, E } = __cauce, i = (Math.min(255, Math.round(z)) * 256 + Math.min(255, Math.round(x))) * 4, y = E.A[i], m = cam.vp, w = m[3] * x + m[7] * y + m[11] * z + m[15]; return { x: ((m[0] * x + m[4] * y + m[8] * z + m[12]) / w * 0.5 + 0.5) * innerWidth, y: (0.5 - (m[1] * x + m[5] * y + m[9] * z + m[13]) / w * 0.5) * innerHeight }; }, [x, z]);
  return p;
}
const PRUEBAS = {
  async raton(b) {
    const p = await abre(b, { viewport: { width: 760, height: 480 } }, '#montana-7'), alto = (x, z) => p.E(([x, z]) => __cauce.E.A[(z * 256 + x) * 4], [x, z]);
    const g0 = await p.E(() => __cauce.cam.G); await p.mouse.move(400, 300); await p.mouse.down(); await p.mouse.move(480, 320, { steps: 4 }); await p.mouse.up(); ok(await p.E(() => __cauce.cam.G) !== g0, 'arrastrar gira la maqueta');
    const d0 = await p.E(() => __cauce.cam.D); await p.mouse.move(380, 200); await p.mouse.wheel(0, -300); await p.waitForTimeout(200); ok(await p.E(() => __cauce.cam.D) < d0, 'la rueda acerca'); await p.mouse.wheel(0, 400); await p.waitForTimeout(900);
    // Levantar
    const q = await p.E(() => { return [150, 120]; }), a0 = await alto(...q); await p.click('[data-h=sube]'); let k = await p.px(q[0] + 0.5, q[1] + 0.5); await p.mouse.move(k.x, k.y); await p.mouse.down(); for (let i = 0; i < 6; i++) { await p.waitForTimeout(150); await p.mouse.move(k.x + (i % 2), k.y); } await p.mouse.up(); await p.waitForTimeout(400); const a1 = await alto(...q); ok(a1 > a0 + 0.5, `levantar sube el terreno (${a0.toFixed(1)} → ${a1.toFixed(1)})`);
    // Presa de orilla a orilla, llenarla y reventarla
    await p.click('#ritmos button:nth-child(3)');
    const r = await p.E(() => { const { E } = __cauce, c = E.m.camino, A = E.A; let m = null; for (let k = Math.floor(c.length * 0.35); k < c.length * 0.75; k++) { const i = c[k], a = c[k - 2], d = c[k + 2], x = i % 256, y = i / 256 | 0, dx = d % 256 - a % 256, dy = (d / 256 | 0) - (a / 256 | 0), l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l, z = A[i * 4] + 8; const lado = (s) => { for (let r = 1; r < 32; r++) { const X = Math.round(x + nx * r * s), Y = Math.round(y + ny * r * s); if (X < 3 || Y < 3 || X > 252 || Y > 252) return 99; if (A[(Y * 256 + X) * 4] > z) return r; } return 99; }; const p = lado(1), q = lado(-1); if (p + q < (m?.l ?? 64)) m = { l: p + q, i, k, a: [x + nx * p, y + ny * p], b: [x - nx * q, y - ny * q], x, y }; } return m; });
    if (r) {
      await p.E((r) => { __cauce.vuela(r.x, r.y, 150); __cauce.cam.I = 1.2; }, r); await p.waitForTimeout(1800); await p.click('[data-h=presa]'); const A = await p.px(r.a[0] + 0.5, r.a[1] + 0.5), B = await p.px(r.b[0] + 0.5, r.b[1] + 0.5);
      await p.mouse.move(A.x, A.y); await p.mouse.down(); await p.mouse.move((A.x + B.x) / 2, (A.y + B.y) / 2); await p.waitForTimeout(150); await p.mouse.move(B.x, B.y); await p.waitForTimeout(150); await p.mouse.up(); await p.waitForTimeout(700);
      ok(await p.E(() => __cauce.E.m.presas.length === 1), 'arrastrar de orilla a orilla levanta una presa'); const v0 = await p.E(() => { let s = 0; for (let i = 1; i < 262144; i += 4) s += __cauce.E.A[i]; return s; }); await p.waitForTimeout(7000); const v1 = await p.E(() => { let s = 0; for (let i = 1; i < 262144; i += 4) s += __cauce.E.A[i]; return s; }); ok(v1 > v0 * 1.2, `la presa retiene agua (${v0 | 0} → ${v1 | 0})`);
      await p.click('[data-h=revienta]'); const m = await p.E(() => { const q = __cauce.E.m.presas[0]; return [(q.x0 + q.x1) / 2, (q.y0 + q.y1) / 2]; }), M = await p.px(m[0] + 0.5, m[1] + 0.5); await p.mouse.click(M.x, M.y); await p.waitForTimeout(900); ok(await p.E(() => __cauce.E.m.presas[0].entera === 0), 'tocarla la revienta'); ok(await p.E(() => __cauce.E.ritmo === 1 || __cauce.E.ritmo === 0), 'y el tiempo frena para verlo');
    } else ok(false, 'no hay sitio para la presa');
    return p;
  },
  async tiempo(b) {
    const p = await abre(b, { viewport: { width: 760, height: 480 } }, '#montana-7'); await p.E(() => __cauce.manda('salta', { anios: 60 })); await p.waitForFunction(() => __cauce.E.saltado, null, { timeout: 60000 });
    await p.keyboard.press('5'); await p.waitForTimeout(1500); const L = await p.locator('#linea').boundingBox(); await p.mouse.click(L.x + L.width * 0.4, L.y + L.height / 2); await p.waitForTimeout(700); ok(await p.E(() => __cauce.E.viendo !== null && __cauce.E.m.viendo), `la línea de tiempo rebobina (año ${await p.textContent('#anio')})`);
    await p.click('#repite'); await p.waitForTimeout(1500); const y1 = await p.E(() => __cauce.E.viendo); await p.waitForTimeout(700); ok(await p.E(() => __cauce.E.viendo) > y1, 'y se ve en cámara rápida'); await p.click('#vuelve'); await p.waitForTimeout(500); ok(await p.E(() => __cauce.E.viendo === null && !__cauce.E.m.viendo), 'volver al presente');
    const f0 = await p.E(() => __cauce.E.m.hasta); await p.mouse.click(L.x + L.width * 0.3, L.y + L.height / 2); await p.waitForTimeout(600); await p.click('#sigue'); await p.waitForTimeout(900); ok(await p.E((f) => __cauce.E.viendo === null && __cauce.E.m.hasta < f * 0.9, f0), 'seguir desde un año del pasado');
    await p.keyboard.press('m'); await p.waitForTimeout(2500); ok(await p.E(() => __cauce.E.mapa > 0.9), 'M abre el mapa'); await p.keyboard.press('c'); await p.waitForFunction(() => __cauce.E.separa > 0.8, null, { timeout: 25000 }).catch(() => {}); ok(await p.E(() => __cauce.E.separa > 0.8), 'C corta la tarta'); await p.keyboard.press('Escape');
    await p.click('#bCronica'); await p.waitForTimeout(500); const cu = await p.textContent('#cuentas'); ok(/no cuadra/.test(cu) && await p.locator('#listaCronica li').count() > 0, 'crónica y cuentas'); console.log('     ', cu.replace(/([a-z])([\d−-])/g, '$1 $2')); await p.click('#cronica .cierra');
    return p;
  },
  async dedos(b) {
    const p = await abre(b, { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }, '#meseta-3'), s = await p.context().newCDPSession(p), T = (type, l) => s.send('Input.dispatchTouchEvent', { type, touchPoints: l.map(([x, y], id) => ({ x, y, id })) });
    const d0 = await p.E(() => ({ D: __cauce.cam.D, G: __cauce.cam.G })); await T('touchStart', [[150, 400], [240, 400]]); for (let i = 1; i < 8; i++) { await T('touchMove', [[150 - i * 10, 400 - i * 4], [240 + i * 10, 400 + i * 4]]); await p.waitForTimeout(40); } await T('touchEnd', []); await p.waitForTimeout(300);
    const d1 = await p.E(() => ({ D: __cauce.cam.D, G: __cauce.cam.G })); ok(d1.D < d0.D * 0.7, `pellizcar acerca (${d0.D | 0} → ${d1.D | 0})`); ok(Math.abs(d1.G - d0.G) > 0.1, 'girar los dos dedos gira la maqueta');
    await T('touchStart', [[200, 300]]); for (let i = 1; i < 6; i++) await T('touchMove', [[200 + i * 12, 300]]); await T('touchEnd', []); ok(await p.E(() => __cauce.cam.G) !== d1.G, 'un dedo gira');
    await p.waitForTimeout(1200); await p.tap('[data-h=baja]'); const q = await p.E(() => [Math.round(__cauce.cam.X), Math.round(__cauce.cam.Z)]), z = () => p.E(([x, y]) => __cauce.E.A[(y * 256 + x) * 4], q), z0 = await z(), k = await p.px(q[0] + 0.5, q[1] + 0.5); await T('touchStart', [[k.x, k.y]]); for (let i = 0; i < 6; i++) { await p.waitForTimeout(140); await T('touchMove', [[k.x + i % 2, k.y]]); } await T('touchEnd', []); await p.waitForTimeout(400); const z1 = await z(); ok(z1 < z0 - 0.4, `hundir con el dedo (${z0.toFixed(1)} → ${z1.toFixed(1)})`);
    await p.E(() => document.querySelector('[data-c=tormenta]').scrollIntoView({ inline: 'center' })); await p.tap('[data-c=tormenta]'); await p.waitForTimeout(900); ok(await p.E(() => __cauce.E.m.clima === 'tormenta' && __cauce.E.tormenta > 0.2), 'la tormenta llega'); ok(await p.E(() => document.documentElement.scrollWidth <= innerWidth), 'nada se sale de la pantalla');
    return p;
  },
  async sonido(b) {
    const p = await abre(b, { viewport: { width: 500, height: 360 } }, '#montana-7'); await p.waitForTimeout(1500); await p.mouse.click(250, 180); await p.waitForFunction(() => __cauce.son.ctx?.state === 'running', null, { timeout: 8000 });
    await p.E(() => { const s = __cauce.son, a = window.an = s.ctx.createAnalyser(); a.fftSize = 8192; s.sal.connect(a); window.mide = async (n = 14) => { let t = 0; for (let k = 0; k < n; k++) { await new Promise((r) => setTimeout(r, 120)); const d = new Float32Array(8192); a.getFloatTimeDomainData(d); t += d.reduce((x, y) => x + y * y, 0) / 8192; } return 10 * Math.log10(t / n + 1e-12); }; });
    const oye = async (js) => { await p.E(js); await p.waitForTimeout(3500); return p.E(() => mide()); };
    const lejos = await oye(() => { __cauce.ritmo(1); __cauce.cam.D = 640; }), cerca = await oye(() => { const c = __cauce.E.m.camino, i = c[Math.floor(c.length * 0.5)]; Object.assign(__cauce.cam, { X: i % 256, Z: i / 256 | 0, D: 24 }); }), monte = await oye(() => { const A = __cauce.E.A; let m = 0; for (let i = 0; i < 65536; i++) if (A[i * 4] > A[m * 4]) m = i; Object.assign(__cauce.cam, { X: m % 256, Z: m / 256 | 0, D: 24 }); }), mudo = await oye(() => __cauce.manda('pausa', { si: true }) || (__cauce.son.pon(false)));
    console.log(`      lejos ${lejos.toFixed(0)} dB, junto al río ${cerca.toFixed(0)} dB, en la cumbre ${monte.toFixed(0)} dB, apagado ${mudo.toFixed(0)} dB`); ok(cerca > lejos + 6 && cerca > monte + 6, 'el arroyo se oye al acercarse'); ok(mudo < -60, 'y se calla al apagarlo'); return p;
  },
  async mundos(b) {
    const p = await abre(b, { viewport: { width: 700, height: 460 } }, '#isla-12'); const suma = () => p.E(() => { const { E } = __cauce; let s = 0; for (let i = 0; i < 262144; i += 4) s += Math.round(E.A[i] * 100); return [E.tipo, E.semilla, E.nombres.valle, s]; });
    ok((await suma()).slice(0, 2).join() === 'isla,12', 'el enlace compartido abre ese mundo'); await p.click('#abreMundos'); await p.fill('#semilla', '31'); await p.click('#listaMundos [data-m=volcan]'); await p.waitForFunction(() => __cauce.E.tipo === 'volcan' && __cauce.E.listo, null, { timeout: 40000 }); await p.E(() => __cauce.manda('pausa', { si: true })); ok(p.url().endsWith('#volcan-31'), 'cambiar de mundo cambia el enlace');
    const n = (await suma())[2]; const o = await abre(b, { viewport: { width: 500, height: 400 } }, '#volcan-31'); ok(await o.E(() => __cauce.E.nombres.valle) === n, `la misma semilla da el mismo valle (${n})`);
    return p;
  },
};
(async () => {
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=user-gesture-required'] });
  for (const k of cual ? [cual] : Object.keys(PRUEBAS)) { console.log('·', k); const p = await PRUEBAS[k](b); ok(!p.errores.length, 'sin errores en la consola ' + p.errores.join(' | ')); ok(!p.fuera.length, 'ni una petición fuera ' + p.fuera.join(' ')); await p.context().close(); }
  await b.close(); process.exit(mal ? 1 : 0);
})().catch((e) => { console.log('MAL   se ha parado:', e.message.slice(0, 700)); process.exit(1); });
