// node vidrio/pruebas/fotos.cjs CARPETA [cuáles, como «cae|fria»] — momentos de una pieza, en móvil y en ordenador, y una partida con gestos de verdad
// (servidor en :8000 desde la raíz del repositorio)
const { chromium } = require('playwright'), dir = process.argv[2] || '.', solo = new RegExp(process.argv[3] || '.'), U = 'http://localhost:8000/vidrio/';
(async () => {
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), oye = pg => { pg.on('console', m => m.type() == 'error' && console.log(m.text())); pg.on('pageerror', e => console.log(String(e))); };
  const G = 'w:4', pasos = { cuelga: [['haz(3)', 'haz(5,()=>({w:0}))'], 0, 0], cae: [['haz(3)', 'haz(CAE,()=>({w:0,meta:.9}))'], 3, 1], bola: [[`haz(3,()=>({${G}}))`], 1, 3], soplada: [[`haz(6,()=>({${G},soplo:1}))`], 0, 0], horno: [[`haz(4,()=>({${G},soplo:1}))`, `haz(4,()=>({${G},meta:1.18}))`], 4, 2], tibia: [[`haz(5,()=>({${G},soplo:1}))`, `haz(8,()=>({${G}}))`], 3, 1] };
  for (let c = 0; c < 6; c++) pasos['fria' + c] = [[`haz(${3 + c % 3 * 1.5},()=>({w:${c == 4 ? 0 : 4},soplo:1}))`, `haz(34,()=>({${G}}))`], c, c % 5];
  pasos.revienta = [[`haz(9,(t,v)=>({${G},soplo:1,meta:t<2.5?1.18:0}))`], 2, 0];
  const cola = [], foto = async (n, viewport, f) => {
    const pg = await b.newPage({ viewport }); oye(pg); await pg.goto(U + '?para'); await pg.waitForFunction(() => window.vidrio); const [js, c, h] = pasos[f]; await pg.evaluate(([c, h]) => vidrio.color(c, h), [c, h]); let r; for (const j of js) if (j.includes('CAE')) { for (let i = 0; i < 300 && r.estado != 'roto'; i++) r = await pg.evaluate('vidrio.haz(.1,()=>({w:0,meta:.9}))'); r = await pg.evaluate('vidrio.haz(.35)'); } else r = await pg.evaluate('vidrio.' + j);
    if (f == 'revienta') for (let i = 0; i < 200 && r.estado != 'roto'; i++) r = await pg.evaluate('vidrio.haz(.1,()=>({w:4,soplo:1,meta:.8}))'); if (f == 'revienta') r = await pg.evaluate('vidrio.haz(.12)');
    await pg.waitForTimeout(1300); await pg.evaluate('vidrio.haz(.02)'); console.log(n, f, JSON.stringify(r)); await pg.screenshot({ path: `${dir}/${n}-${f}.png` }); await pg.close();
  };
  for (const [n, viewport] of [['movil', { width: 390, height: 760 }], ['pc', { width: 1100, height: 680 }]]) for (const f in pasos) {
    if (n == 'pc' && !/soplada|fria[03]|cuelga/.test(f)) continue;
    if (solo.test(f)) cola.push([n, viewport, f]);
  }
  await Promise.all([0, 1, 2].map(async () => { while (cola.length) await foto(...cola.shift()); })); // de tres en tres
  if (process.argv[3]) return b.close();
  // con ratón: girar, empujar, soplar, y que el botón no se quede pulsado
  const pg = await b.newPage({ viewport: { width: 390, height: 760 } }); oye(pg); await pg.goto(U + '?q=0'); await pg.waitForFunction(() => window.vidrio?.estado == 'juega', null, { timeout: 60000 });
  await pg.mouse.move(180, 330); await pg.mouse.down(); await pg.mouse.move(182, 500, { steps: 8 }); await pg.mouse.up(); const a = await pg.evaluate('vidrio.haz(.02)'); await pg.mouse.move(150, 400); await pg.mouse.down(); await pg.mouse.move(380, 402, { steps: 8 }); await pg.mouse.up(); await pg.waitForTimeout(900); const c = await pg.evaluate('vidrio.haz(.02)');
  const s = await pg.locator('#sopla').boundingBox(); await pg.mouse.move(s.x + 40, s.y + 20); await pg.mouse.down(); await pg.waitForTimeout(2500); const lleno = await pg.locator('#sopla.llena').count(); await pg.mouse.up(); const d = await pg.evaluate('vidrio.haz(.02)'); await pg.locator('#ajustes').click(); await pg.waitForTimeout(400); await pg.screenshot({ path: `${dir}/movil-ajustes.png` });
  console.log('empuja', a.p.toFixed(2), '→', c.p.toFixed(2), '· sopla', c.R.toFixed(3), '→', d.R.toFixed(3), lleno ? 'marcado' : 'SIN MARCAR', '· suelta', await pg.locator('#sopla.llena').count() ? 'SE QUEDA' : 'bien', '· frase:', await pg.locator('#frase').textContent());
  await b.close();
})();
