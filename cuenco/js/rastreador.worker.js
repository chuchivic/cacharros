// Seguimiento de manos en su propio hilo. Todo se carga de esta misma carpeta;
// las imágenes que llegan aquí se analizan y se tiran.
// En navegadores sin WebGL en hilos (iOS 16) esta misma página lo carga como script normal.
const HILO = typeof importScripts === 'function';
const BASE = new URL('../vendor/mediapipe/', HILO ? self.location.href : document.currentScript.src).href;
let hl = null, last = 0;

async function grab(url, total, tick){
  const r = await fetch(url); if(!r.ok) throw new Error('No se pudo leer '+url+' ('+r.status+')');
  if(!r.body) { const b = new Uint8Array(await r.arrayBuffer()); tick(b.length); return b; }
  const rd = r.body.getReader(), parts = []; let n = 0;
  for(;;){ const {done,value} = await rd.read(); if(done) break; parts.push(value); n += value.length; tick(value.length); }
  const out = new Uint8Array(n); let q = 0; for(const p of parts){ out.set(p,q); q += p.length; } return out;
}
async function init({sample, n = 2}, post){
  self.exports = {};
  if(HILO) importScripts(BASE+'vision_bundle.js'); else await new Promise((ok,ko)=>{ const e=document.createElement('script'); e.src=BASE+'vision_bundle.js'; e.onload=ok; e.onerror=()=>ko(new Error('No carga la librería')); document.head.append(e); });
  const { HandLandmarker } = self.exports, total = 17393137; let got = 0;
  const tick = n => { got += n; post({type:'progress', p:Math.min(1,got/total)}); };
  const [wasm, model] = await Promise.all([grab(BASE+'vision_wasm_internal.wasm',0,tick), grab(BASE+'hand_landmarker.task',0,tick)]);
  const files = { wasmLoaderPath:BASE+'vision_wasm_internal.js', wasmBinaryPath:URL.createObjectURL(new Blob([wasm],{type:'application/wasm'})) };
  const make = async delegate => {
    const canvas = HILO ? new OffscreenCanvas(1,1) : document.createElement('canvas');
    const h = await HandLandmarker.createFromOptions(files,{ baseOptions:{modelAssetBuffer:model.slice(),delegate}, canvas, runningMode:'VIDEO', numHands:n, minHandDetectionConfidence:.5, minHandPresenceConfidence:.5, minTrackingConfidence:.5 });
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
  hl = ok.h; post({type:'ready', delegate:ok.delegate, ms:ok.ms, seen:ok.seen});
}
const run = (m, post) => {
  const t = performance.now(); last = Math.max(last+1, Math.round(m.ts)); let r = null, error;
  try { r = hl.detectForVideo(m.bmp, last); } catch(e){ error = String(e&&e.message||e); }
  m.bmp.close && m.bmp.close();
  post({type:'result', id:m.id, ms:performance.now()-t, error, hands: r ? r.landmarks.map((l,i)=>({ l:l.map(p=>[p.x,p.y,p.z]), w:r.worldLandmarks[i].map(p=>[p.x,p.y,p.z]), left:r.handedness[i][0].categoryName==='Left', score:r.handedness[i][0].score })) : []});
};
if(!HILO) self.cuencoRastreo = {init,run,manos:n=>hl.setOptions({numHands:n})}; else self.onmessage = async e => { const m = e.data, post = o => self.postMessage(o);
  try { if(m.type==='init') await init(m,post); else if(m.type==='manos') await hl.setOptions({numHands:m.n}); else if(m.type==='frame') run(m,post); } catch(x){ post({type:'error', error:String(x&&x.message||x)}); } };
