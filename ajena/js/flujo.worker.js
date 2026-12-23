// Lee la copia pequeña de cada fotograma y mide su movimiento mientras el otro hilo busca la mano
import { Flujo } from './flujo.js';
let f = new Flujo(), g = null;
self.onmessage = e => { const m = e.data; if (m.caps) { f.caps = m.caps; f.n = m.n; return; } if (m.nuevo) { f = new Flujo(); return; }
  let r = { id: m.id }; try { const w = m.bmp.width, h = m.bmp.height; if (!g || g.canvas.width !== w || g.canvas.height !== h) g = new OffscreenCanvas(w, h).getContext('2d', { alpha: false, willReadFrequently: true }); g.drawImage(m.bmp, 0, 0); m.bmp.close(); const t = performance.now(), d = g.getImageData(0, 0, w, h).data; r = { id: m.id, px: { w, h, d }, fl: f.mira(d, w, h), ms: performance.now() - t }; } catch (x) { r.error = String(x?.message || x); }
  self.postMessage(r, r.px ? [r.px.d.buffer, r.fl.D.buffer, r.fl.F.buffer] : []); };
