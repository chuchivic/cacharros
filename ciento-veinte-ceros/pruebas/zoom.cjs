// El zoom en Chromium: node pruebas/zoom.cjs [vertical|horizontal|calma]   (necesita Playwright; sin argumento, todo)
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const raiz = path.resolve(__dirname, '../..'), tipos = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2' };
let mal = 0; const ok = (c, t) => { console.log(c ? 'bien ' : 'MAL  ', t); if (!c) { mal++; process.exitCode = 1; } };
/** Dibuja en t y lee el lienzo: huella exacta y parte del papel con tinta. */
const foto = (p, t) => p.evaluate((t) => { ceros.fijo = t; ceros.dibuja(t); const g = ceros.L.gl, w = g.drawingBufferWidth, h = g.drawingBufferHeight, b = new Uint8Array(w * h * 4); g.readPixels(0, 0, w, h, g.RGBA, g.UNSIGNED_BYTE, b); let s = 0, n = 0, papel = 0, rojo = 0; for (let i = 0; i < b.length; i += 4) { s = (Math.imul(s, 31) + b[i] + b[i + 1] * 7 + b[i + 2] * 13) | 0; if (b[i] < 128 && b[i + 1] < 110) n++; if (b[i + 1] > 20) papel++; if (b[i] > b[i + 1] * 2.5 + 30) rojo++; } return { s, tinta: n / w / h, papel: papel - 0, rojo }; }, t);
const CASOS = {
  async vertical(abre) { await zoom(await abre({ width: 390, height: 844 }), 'vertical'); },
  async horizontal(abre) { await zoom(await abre({ width: 900, height: 560 }), 'horizontal'); },
  async calma(abre) {
    const p = await abre({ width: 390, height: 844 }, { reducedMotion: 'reduce' }), v = new Set(); for (let t = 0; t <= 10.6; t += 0.2) { await p.evaluate((t) => { ceros.fijo = t; }, t); await p.waitForTimeout(60); v.add(await p.evaluate(() => ceros.t.toFixed(3))); } ok(v.size === 7, `con movimiento reducido no hay viaje, solo ${v.size} paradas`);
    const q = await abre({ width: 390, height: 844 }), a = await q.evaluate(() => scrollY); await q.keyboard.press('ArrowDown'); await q.waitForTimeout(400); const b = await q.evaluate(() => scrollY); await q.keyboard.press('ArrowUp'); await q.waitForTimeout(400); ok(b > a && await q.evaluate(() => scrollY) === a, 'las flechas bajan y suben'); await q.keyboard.press('End'); await q.waitForFunction(() => ceros.t > 9.6, null, { timeout: 30000 }); ok((await q.evaluate(() => document.getElementById('frase').textContent)).length > 0, 'Fin llega a la página negra');
  },
};
async function zoom(p, n) {
  ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), n + ': sin desplazamiento horizontal');
  const T = [0, 1, 2, 2.8, 3.8, 4.6, 5.4, 6.2, 7, 7.8, 8.6, 9.2, 10.2], ida = []; for (const t of T) ida.push(await foto(p, t)); let igual = true; for (let i = T.length - 1; i >= 0; i--) if ((await foto(p, T[i])).s !== ida[i].s) igual = false;
  ok(igual, n + ': hacia atrás se ven exactamente los mismos píxeles'); console.log('      tinta: ' + ida.map((f, i) => `${T[i]}→${(f.tinta * 100).toFixed(1)}%`).join(' ')); ok(ida.slice(6).every((f, i, a) => !i || f.tinta >= a[i - 1].tinta), n + ': la tinta solo sube mientras avanza el frente');
  const f = ida[12]; ok(f.papel === f.rojo || f.papel - f.rojo < 12, `${n}: al final no queda papel (${f.papel} píxeles que no son tinta, ${f.rojo} del punto rojo)`); ok(f.rojo > 0, n + ': queda el punto rojo');
  await p.evaluate(() => { ceros.fijo = 2.8; ceros.dibuja(2.8); }); ok(await p.evaluate(() => ceros.L.info.trazos) === 206603 + 4, n + ': con el árbol entero se dibujan las 206.603 ramas, más el hilo rojo');
}
(async () => {
  const s = http.createServer((q, r) => { const f = path.join(raiz, decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/index.html')); if (!fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': tipos[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); }); await new Promise((k) => s.listen(0, k));
  const b = await chromium.launch(), abre = async (v, o = {}) => { const p = await (await b.newContext({ viewport: v, ...o })).newPage(); p.on('pageerror', (e) => ok(false, 'error en la página: ' + e.message)); p.on('requestfailed', (r) => ok(false, 'no carga ' + r.url())); await p.goto(`http://localhost:${s.address().port}/ciento-veinte-ceros/?dpr=1`); await p.waitForFunction(() => window.ceros, null, { timeout: 60000 }); return p; };
  try { for (const [n, f] of Object.entries(CASOS)) if (!process.argv[2] || process.argv[2] === n) await f(abre); } catch (e) { ok(false, e.message); } await b.close(); s.close(); console.log(mal ? `\n${mal} fallos` : '\nTodo bien');
})();
