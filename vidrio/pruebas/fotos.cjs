// node vidrio/pruebas/fotos.cjs CARPETA [cuáles, como «cae|estante»] — momentos de una pieza y de la estantería, en móvil y en ordenador
// (servidor en :8000 desde la raíz del repositorio)
const { chromium } = require('playwright'), dir = process.argv[2] || '.', solo = new RegExp(process.argv[3] || '.'), U = 'http://localhost:8000/vidrio/';
const FORMAS = `(k,c,h)=>{ // piezas distintas, hechas con la física de verdad
  const V=vidrio.v.constructor,v=new V;let th=0;const s=(t,o)=>{for(let i=0;i<t*60&&!v.roto;i++){const w=o.w??4;th+=w/60;if(o.pin&&!v.pin)v.agarra(o.pin[0],o.pin[0]=='paleta'?80:v.x.findIndex(x=>x>o.pin[1]));if(v.pin)v.pin.d=o.pin?.[2]||0;v.paso(1/60,{th,w,soplo:o.soplo||0,p:o.p||0})}v.suelta()};
  [()=>{s(3,{soplo:1});s(2.5,{pin:['pinza',.2]});s(2,{pin:['paleta']})},()=>{s(2,{soplo:1});s(2,{pin:['pinza',.25]});s(2,{pin:['pinza',.25,.3]});s(2,{pin:['paleta']})},()=>{s(4.5,{soplo:1});s(2,{pin:['paleta']})},()=>{s(2,{soplo:1});s(2,{pin:['pinza',.4]});s(1.5,{soplo:1});s(1.5,{pin:['paleta']})},()=>{s(2.5,{soplo:1,w:0})},()=>{s(3,{soplo:1});s(2,{pin:['pinza',.35],w:0});s(1.5,{pin:['paleta']})},()=>{s(6,{w:15,p:1});s(2,{soplo:1})}][k%7]();
  s(30,{});return v.roto||vidrio.estante.mete(v,c,h)}`;
(async () => {
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), oye = pg => { pg.on('console', m => m.type() == 'error' && console.log(m.text())); pg.on('pageerror', e => console.log(String(e))); };
  const G = 'w:4', S = n => `haz(${n},()=>({${G},soplo:1}))`, pasos = {
    cuelga: [['haz(3)', 'haz(5,()=>({w:0}))'], 0, 0], cae: [['haz(3)', 'CAE'], 3, 1], soplada: [[S(6)], 0, 0], horno: [[S(4), `haz(4,()=>({${G},meta:1.18}))`], 4, 2], revienta: [['haz(3)', 'REVIENTA'], 2, 0],
    pinza: [[S(5), `haz(2.2,()=>({${G},pin:['pinza',.2]}))`], 4, 0], tira: [[S(4.5), `haz(1.6,()=>({${G},pin:['pinza',.25]}))`, `haz(2,()=>({${G},pin:['pinza',.25,.3]}))`], 1, 1], paleta: [[S(5), `haz(2,()=>({${G},pin:['paleta']}))`], 2, 3], aplasta: [[S(5), `haz(1.5,()=>({w:0,pin:['pinza',.35]}))`], 5, 0],
    fria: [[S(5), `haz(2.2,()=>({${G},pin:['pinza',.2]}))`, `haz(2,()=>({${G},pin:['paleta']}))`, `haz(30,()=>({${G}}))`], 0, 1], estante: [['ESTANTE 12 -.5'], 0, 0], tarde: [['ESTANTE 5 .8'], 0, 0] };
  const foto = async (n, viewport, f) => {
    const pg = await b.newPage({ viewport }); oye(pg); await pg.goto(U + '?para'); await pg.waitForFunction(() => window.vidrio); const [js, c, h] = pasos[f]; await pg.evaluate(([c, h]) => vidrio.color(c, h), [c, h]); let r;
    const hasta = async paso => { for (let i = 0; i < 300 && r?.estado != 'roto'; i++) r = await pg.evaluate(`vidrio.haz(.1,${paso})`); r = await pg.evaluate('vidrio.haz(.3)'); };
    for (const j of js) if (j == 'CAE') await hasta('()=>({w:0,meta:.9})'); else if (j == 'REVIENTA') await hasta('()=>({w:4,soplo:1,meta:.8})');
      else if (j.startsWith('ESTANTE')) { const [, n, s] = j.split(' '); console.log('piezas', JSON.stringify(await pg.evaluate(`[...Array(${n}).keys()].map(k=>(${FORMAS})(k,k%6,(k*2)%5))`)), await pg.evaluate(`vidrio.sol(${s}),vidrio.haz(.1),document.querySelector('#ver').click(),localStorage.getItem('cacharros.vidrio').length+' letras'`)); r = await pg.evaluate('vidrio.haz(1.2)'); }
      else r = await pg.evaluate('vidrio.' + j);
    await pg.waitForTimeout(1300); await pg.evaluate('vidrio.haz(.02)'); console.log(n, f, JSON.stringify(r)); await pg.screenshot({ path: `${dir}/${n}-${f}.png` }); await pg.close();
  };
  const cola = []; for (const [n, viewport] of [['movil', { width: 390, height: 760 }], ['pc', { width: 1100, height: 680 }]]) for (const f in pasos) if (solo.test(f) && (n != 'pc' || /soplada|pinza|paleta|fria|estante/.test(f))) cola.push([n, viewport, f]);
  await Promise.all([0, 1, 2].map(async () => { while (cola.length) await foto(...cola.shift()); })); // de tres en tres
  await b.close();
})();
