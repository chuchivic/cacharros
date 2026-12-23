// node cuenco/pruebas/banco.cjs salida.json '[["cuenco",{"nivel":1}],…]'   Cuánta agua retiene la mano sintética. Necesita python3 -m http.server 8123 en la raíz.
// Por software (sin GPU) tarda alrededor de un minuto por caso; va escribiendo cada medida.
const { chromium } = require('playwright'), fs = require('fs');
(async () => {
  const [, , sal, lista] = process.argv, casos = JSON.parse(lista || '[["cuenco",{}],["plana",{}],["garra",{}],["separa",{}],["gira",{}],["sacude",{}],["levanta",{}]]'), b = await chromium.launch({ args: ['--enable-unsafe-webgpu', '--use-webgpu-adapter=swiftshader', '--enable-features=Vulkan'] }), p = await b.newPage(), todo = [];
  p.on('console', m => m.type() === 'error' && console.log('consola:', m.text())); p.on('pageerror', e => console.log('error:', e.message)); await p.goto('http://localhost:8123/cuenco/pruebas/banco.html'); await p.waitForFunction(() => window.listo, null, { timeout: 60000 });
  for (const [g, o] of casos) {
    const t0 = Date.now(); console.log(`\n${g} ${JSON.stringify(o)}`); await p.evaluate(([g, o]) => { window.R = null; window.serie = []; caso(g, o).then(r => window.R = r, e => window.R = { mal: String(e), serie: [] }); }, [g, o]);
    for (let n = 0, r = null; !r;) { await new Promise(r => setTimeout(r, 1500)); const [s, fin] = await p.evaluate(() => [window.serie || [], window.R]); for (; n < s.length; n++) process.stdout.write(`${s[n].t}s ${s[n].ml}ml v${s[n].vrms}/${s[n].vmax}${s[n].nan ? ' NaN' + s[n].nan : ''} | `); if (fin) { r = fin; r.op = o; todo.push(r); console.log(`\n  h=${r.h} rejilla=${r.g} partículas=${r.n} · ${((Date.now() - t0) / 1000).toFixed(0)} s ${r.mal || ''} ${(r.err || []).slice(0, 3).join('\n')}`); } }
    if (sal) fs.writeFileSync(sal, JSON.stringify(todo));
  }
  await b.close();
})();
