// Pasa la mano 3D (y una carpeta de imágenes reales) por el modelo y guarda lo que ve junto a la verdad.
// node graba.cjs salida [guion…]            → salida/guion.json + salida/guion/0000.jpg
// node graba.cjs salida --real carpeta fps  → salida/real.json (fps 0: fotos sueltas)
const { abre } = require('../../hilos/pruebas/nav.cjs'), fs = require('fs'), path = require('path');
(async () => {
  const [, , dir, ...L] = process.argv; fs.mkdirSync(dir, { recursive: true }); const real = L[0] === '--real' ? path.resolve(L[1]) : null;
  const n = await abre({ extra: real ? { '/real/': real + '/' } : {} }), { p, s } = n; await p.goto(s.url + '/ajena/pruebas/banco.html?' + (process.env.Q || '')); await p.waitForFunction(() => document.body.dataset.listo, null, { timeout: 60000 }); await p.evaluate(() => banco.det());
  if (real) {
    const fps = +L[2], F = fs.readdirSync(real).filter(f => /jpg$/.test(f)).sort(), r = await p.evaluate(async ([F, fps]) => { await banco.nuevo(fps ? 'VIDEO' : 'IMAGE'); const out = []; for (const [i, f] of F.entries()) { const im = new Image(); im.src = '/real/' + f; await im.decode(); const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; c.getContext('2d').drawImage(im, 0, 0); out.push({ f, t: fps ? i / fps : 0, W: im.width, H: im.height, h: banco.ve(c, 1000 / (fps || 1)) }); } return out; }, [F, fps]);
    fs.writeFileSync(`${dir}/${path.basename(real)}.json`, JSON.stringify(r)); console.log(r.length, 'imágenes,', r.filter(x => !x.h.length).length, 'sin mano');
  } else for (const g of L.length ? L : await p.evaluate(() => Object.keys(banco.G.GUION))) {
    const d = `${dir}/${g}`; fs.mkdirSync(d, { recursive: true }); await p.evaluate(() => banco.nuevo('VIDEO')); const N = await p.evaluate(g => Math.round(banco.G.GUION[g][0] * 30), g), out = [];
    for (let i = 0; i < N; i++) { const r = await p.evaluate(([g, i]) => { const t = i / 30, ex = .014, P = t => banco.G.pose(g, Math.max(0, t)), fo = banco.detras(t)?.toDataURL('image/jpeg', .92).split(',')[1], im = banco.foto([t - ex, t - ex / 2, t].map(P)), h = banco.ve(im); return { fo, t, W: banco.W, H: banco.H, v: banco.verdad(banco.pon(P(t - ex / 2))), h, j: im.toDataURL('image/jpeg', .92).split(',')[1] }; }, [g, i]); fs.writeFileSync(`${d}/${String(i).padStart(4, '0')}.jpg`, Buffer.from(r.j, 'base64')); delete r.j; if (r.fo) { fs.mkdirSync(d + '_fondo', { recursive: true }); fs.writeFileSync(`${d}_fondo/${String(i).padStart(4, '0')}.jpg`, Buffer.from(r.fo, 'base64')); } delete r.fo; out.push(r); }
    fs.writeFileSync(`${dir}/${g}.json`, JSON.stringify(out)); console.log(g, N, 'fot.', out.filter(x => !x.h.length).length, 'sin mano');
  }
  await n.cierra();
})();
