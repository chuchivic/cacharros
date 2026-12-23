// Seguimiento de manos en su propio hilo. Todo se carga de esta misma carpeta;
// las imágenes que llegan aquí se analizan y se tiran.
// En navegadores sin WebGL en hilos (iOS 16) esta misma página lo carga como script normal.
const HILO = typeof importScripts === 'function';
const BASE = new URL('../vendor/mediapipe/', HILO ? self.location.href : document.currentScript.src).href;
let hl = null, h2 = null, last = 0, dos = false, mirado = 0, solo = 0, ant = null, paso = 9, lee = null;

async function grab(url, total, tick){
  const r = await fetch(url); if(!r.ok) throw new Error('No se pudo leer '+url+' ('+r.status+')');
  if(!r.body) { const b = new Uint8Array(await r.arrayBuffer()); tick(b.length); return b; }
  const rd = r.body.getReader(), parts = []; let n = 0;
  for(;;){ const {done,value} = await rd.read(); if(done) break; parts.push(value); n += value.length; tick(value.length); }
  const out = new Uint8Array(n); let q = 0; for(const p of parts){ out.set(p,q); q += p.length; } return out;
}
async function init({sample}, post){
  self.exports = {};
  if(HILO) importScripts(BASE+'vision_bundle.js'); else await new Promise((ok,ko)=>{ const e=document.createElement('script'); e.src=BASE+'vision_bundle.js'; e.onload=ok; e.onerror=()=>ko(new Error('No carga la librería')); document.head.append(e); });
  const { HandLandmarker } = self.exports, total = 17393137; let got = 0;
  const tick = n => { got += n; post({type:'progress', p:Math.min(1,got/total)}); };
  const [wasm, model] = await Promise.all([grab(BASE+'vision_wasm_internal.wasm',0,tick), grab(BASE+'hand_landmarker.task',0,tick)]);
  const files = { wasmLoaderPath:BASE+'vision_wasm_internal.js', wasmBinaryPath:URL.createObjectURL(new Blob([wasm],{type:'application/wasm'})) };
  const make = async (delegate, numHands = 1) => {
    const canvas = HILO ? new OffscreenCanvas(1,1) : document.createElement('canvas');
    const h = await HandLandmarker.createFromOptions(files,{ baseOptions:{modelAssetBuffer:model.slice(),delegate}, canvas, runningMode:'VIDEO', numHands, minHandDetectionConfidence:.5, minHandPresenceConfidence:.5, minTrackingConfidence:.5 });
    // Prueba con una mano conocida: comprueba que ve de verdad y mide lo que tarda
    let seen = 0, ms = 1e9; for(let i=0;i<6;i++){ const t = performance.now(); const r = h.detectForVideo(sample, last += 33); const d = performance.now()-t; if(i>1) ms = Math.min(ms,d); if(r.landmarks.length) seen++; }
    return { h, ms, seen, delegate };
  };
  let gpu = null, cpu = null, err = '';
  try { gpu = await make('GPU'); } catch(e){ err = String(e&&e.message||e); }
  if(!gpu || !gpu.seen || gpu.ms>38) try { cpu = await make('CPU'); } catch(e){ err += ' '+String(e&&e.message||e); }
  const ok = [gpu,cpu].filter(x=>x&&x.seen).sort((a,b)=>a.ms-b.ms)[0] || gpu || cpu;
  if(!ok) throw new Error('El seguimiento no arranca: '+err);
  for(const x of [gpu,cpu]) if(x && x!==ok) x.h.close();
  // Buscar una segunda mano en cada fotograma cuesta tanto como seguir la primera. Por eso hay dos: uno sigue una mano, y otro mira de vez en cuando si hay dos
  hl = ok.h; try { h2 = (await make(ok.delegate, 2)).h; } catch(e){} post({type:'ready', delegate:ok.delegate, ms:ok.ms, seen:ok.seen});
}
const run = (m, post) => {
  const t = performance.now(); last = Math.max(last+1, Math.round(m.ts)); let r = null, error;
  const con = h => { last++; return h.detectForVideo(m.bmp, last); }, n = () => r ? r.landmarks.length : 0;
  try { if(dos){ r = con(h2); mirado = m.ts; if(n()>1) solo = 0; else { if(++solo>9) con(hl); if(solo>12) dos = false; } } else { r = con(hl); if(!n() && ant && h2){ r = con(h2); mirado = m.ts; } } } catch(e){ error = String(e&&e.message||e); }
  // cuánto se ha movido la mano desde la medida anterior, en palmas
  const l0 = n() ? r.landmarks[0] : null; paso = l0 && ant ? [0,5,8,12,17,20].reduce((s,i)=>s+Math.hypot(l0[i].x-ant[i].x,l0[i].y-ant[i].y),0)/6/(Math.hypot(l0[9].x-l0[0].x,l0[9].y-l0[0].y)+1e-6) : 0; ant = l0;
  const ms = performance.now()-t; let px = null; try { const w = m.bmp.width, h = m.bmp.height; if(!lee || lee.canvas.width!==w || lee.canvas.height!==h){ const c = HILO ? new OffscreenCanvas(w,h) : document.createElement('canvas'); c.width = w; c.height = h; lee = c.getContext('2d',{alpha:false,willReadFrequently:true}); } lee.drawImage(m.bmp,0,0); px = { w, h, buf:lee.getImageData(0,0,w,h).data.buffer }; } catch(e){}
  const hands = r ? r.landmarks.map((l,i)=>({ l:l.map(p=>[p.x,p.y,p.z]), w:r.worldLandmarks[i].map(p=>[p.x,p.y,p.z]), left:r.handedness[i][0].categoryName==='Left', score:r.handedness[i][0].score })) : [];
  post({type:'result', id:m.id, ts:m.ts, ms, tl:performance.now()-t-ms, dos, error, hands, px}, px ? [px.buf] : []);
  // ¿hay otra mano? Se mira con la medida ya entregada y, si se puede, con la mano tranquila. Lo que diga de la primera no se usa: parte de un sitio viejo y daría un tirón
  if(h2 && !dos && m.ts-mirado>(paso<.04 ? 1000 : 3500)) try { mirado = m.ts; if(con(h2).landmarks.length>1){ dos = true; solo = 0; } } catch(e){}
  m.bmp.close && m.bmp.close();
};
if(!HILO) self.ajenaRastreo = {init,run}; else self.onmessage = async e => { const m = e.data, post = (o,tr) => self.postMessage(o,tr||[]);
  try { if(m.type==='init') await init(m,post); else if(m.type==='frame') run(m,post); } catch(x){ post({type:'error', error:String(x&&x.message||x)}); } };
