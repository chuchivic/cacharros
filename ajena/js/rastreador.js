// Cámara y seguimiento. El modelo corre en su propio hilo y siempre recibe el fotograma más nuevo. El fotograma analizado se guarda:
// es el mismo que luego se enseña, así que mano e imagen no pueden separarse.
import { mediana } from './util.js';
import { Flujo } from './flujo.js';
const lienzo = () => { const c = document.createElement('canvas'); return { c, g: c.getContext('2d', { alpha: false }) }; };
export class Rastreador {
  constructor() { this.listo = false; this.ocupado = false; this.est = { ms: 0, mov: 0, modo: '—', donde: '', fps: 0, cam: 0, n: 0, total: 0 }; this.dos = [lienzo(), lienzo()]; this.cual = 0; this.chico = lienzo(); this.T = []; this.Tc = []; this.L = []; this.maxLado = 1280; this.video = null; this.aqui = new Flujo(); }
  async muestra() { const i = new Image(); i.src = new URL('./mano.jpg', import.meta.url).href; await i.decode(); return createImageBitmap(i); }
  llega(m, prog, ok, ko) { if (m.type === 'progress') prog?.(m.p); else if (m.type === 'ready') { this.listo = true; Object.assign(this.est, { modo: m.delegate, ms: m.ms, donde: this.w ? 'hilo aparte' : 'página' }); ok(m); this.envia(); } else if (m.type === 'error') ko?.(new Error(m.error)); else if (m.type === 'result') this.resultado(m); }
  // movimiento de cada zona, en otro hilo y a la vez que se busca la mano. Donde no se pueda, aquí mismo
  ojeador() { if (this.fw !== undefined) return; this.fw = null; this.aqui = new Flujo(); if (!this.w || typeof OffscreenCanvas === 'undefined') return; try { const w = new Worker(new URL('./flujo.worker.js', import.meta.url), { type: 'module' }); w.onmessage = e => { const r = e.data; if (r.error) return this.sinHilo(); this.est.mov += (r.ms - this.est.mov) * .1; this.fl = r; if (this.pen && this.pen.m.id <= r.id) this.junta(); }; w.onerror = () => this.sinHilo(); this.fw = w; } catch (e) {} }
  sinHilo() { this.fw?.terminate(); this.fw = null; if (this.pen) this.junta(); }
  lee(c, w, h) { const g = this.lz ||= document.createElement('canvas').getContext('2d', { alpha: false, willReadFrequently: true }); if (g.canvas.width !== w || g.canvas.height !== h) { g.canvas.width = w; g.canvas.height = h; } g.drawImage(c, 0, 0, w, h); const d = g.getImageData(0, 0, w, h).data; return { px: { w, h, d }, fl: this.aqui.mira(d, w, h) }; }
  tapado(caps, n) { this.aqui.caps = caps.slice(0, n * 8); this.aqui.n = n; this.fw?.postMessage({ caps: this.aqui.caps, n }); }
  olvida() { this.aqui = new Flujo(); this.fw?.postMessage({ nuevo: true }); }
  async carga(prog) {
    const url = new URL('./rastreador.worker.js', import.meta.url).href;
    try { const s = await this.muestra(); await new Promise((ok, ko) => { this.w = new Worker(url); this.w.onerror = e => ko(new Error(e.message || 'no arranca el hilo de seguimiento')); this.w.onmessage = e => this.llega(e.data, prog, ok, ko); this.w.postMessage({ type: 'init', sample: s }, [s]); }); }
    catch (e) { console.warn('Seguimiento en la página:', e.message); this.w?.terminate(); this.w = null;      // navegadores sin WebGL en hilos
      await new Promise((ok, ko) => { const t = document.createElement('script'); t.src = url; t.onload = ok; t.onerror = () => ko(new Error('No se pudo cargar el seguimiento')); document.head.append(t); }); const sample = await this.muestra(); await new Promise((ok, ko) => self.ajenaRastreo.init({ sample }, m => this.llega(m, prog, ok, ko)).catch(ko)); }
  }
  async camara(video, trasera) {
    if (!navigator.mediaDevices?.getUserMedia) throw new DOMException('', 'NoSoportada'); this.apaga(); const q = { width: { ideal: this.maxLado }, height: { ideal: Math.round(this.maxLado * 9 / 16) }, frameRate: { ideal: 60, min: 24 }, facingMode: trasera ? { ideal: 'environment' } : 'user' };
    let s; try { s = await navigator.mediaDevices.getUserMedia({ video: q, audio: false }); } catch (e) { if (e.name !== 'OverconstrainedError') throw e; delete q.frameRate; s = await navigator.mediaDevices.getUserMedia({ video: q, audio: false }); }
    this.flujo = s; this.video = video; video.srcObject = s; await video.play(); const t = s.getVideoTracks()[0], c = t.getSettings?.() || {}; this.trasera = c.facingMode ? c.facingMode === 'environment' : trasera; this.vivo = true; t.onended = () => { if (this.vivo) this.alFin?.(); }; this.bucle();
  }
  apaga() { this.vivo = false; this.pen = null; this.fl = null; this.ocupado = false; this.flujo?.getTracks().forEach(t => t.stop()); this.flujo = null; if (this.video) this.video.srcObject = null; this.hay = null; }
  bucle() {
    const v = this.video, id = this.id = {}, sigue = (t, meta) => { if (this.id !== id || !this.vivo) return; pide(); this.hay = { t: meta?.captureTime ?? t, vis: t, real: meta?.captureTime !== undefined }; this.Tc.push(t); while (this.Tc.length && t - this.Tc[0] > 1000) this.Tc.shift(); this.est.cam = this.Tc.length; this.envia(); };
    let ult = -1; const pide = () => v.requestVideoFrameCallback ? v.requestVideoFrameCallback(sigue) : requestAnimationFrame(t => { if (v.currentTime !== ult) { ult = v.currentTime; sigue(t); } else if (this.id === id && this.vivo) pide(); }); pide();
  }
  async envia() {
    if (this.ocupado || !this.hay || !this.vivo) return; const v = this.video, h = this.hay; if (!v.videoWidth) return; this.hay = null; this.ocupado = true; const e = Math.min(1, this.maxLado / Math.max(v.videoWidth, v.videoHeight)), W = Math.round(v.videoWidth * e), H = Math.round(v.videoHeight * e), { c, g } = this.dos[this.cual ^= 1]; if (c.width !== W || c.height !== H) { c.width = W; c.height = H; } g.drawImage(v, 0, 0, W, H);
    let ts = h.t; const ya = performance.now(); if (!(ts > ya - 400 && ts <= ya)) ts = h.vis; const cu = { c, ts, W, H, envio: ya };
    const k = Math.min(1, 640 / Math.max(W, H)), w2 = Math.round(W * k), h2 = Math.round(H * k); if (!this.listo) { Object.assign(cu, this.lee(c, w2, h2)); this.al?.({ hands: [], previo: true }, cu); this.ocupado = false; return; }      // mientras carga el modelo ya se ve la cámara, y se va aprendiendo el fondo
    this.ojeador(); const s = this.chico; if (s.c.width !== w2 || s.c.height !== h2) { s.c.width = w2; s.c.height = h2; } s.g.drawImage(c, 0, 0, w2, h2); this.cu = cu;
    try { const [b, b2] = await Promise.all([createImageBitmap(s.c), this.fw ? createImageBitmap(s.c) : null]), m = { type: 'frame', bmp: b, ts, id: ++this.est.n }; if (b2 && this.fw) this.fw.postMessage({ id: m.id, bmp: b2 }, [b2]); else Object.assign(cu, this.lee(s.c, w2, h2)); if (this.w) this.w.postMessage(m, [b]); else setTimeout(() => self.ajenaRastreo.run(m, r => this.llega(r)), 0); } catch (x) { this.ocupado = false; }
  }
  resultado(m) { const ya = performance.now(); this.est.ms += (m.ms - this.est.ms) * .1; this.T.push(ya); while (this.T.length && ya - this.T[0] > 1000) this.T.shift(); this.est.fps = this.T.length; if (m.error) this.est.error = m.error; this.est.dos = m.dos; const cu = this.cu; this.ocupado = false; if (!this.vivo || !cu) return; if (this.pen) this.junta(); this.pen = { m, cu }; if (cu.px || !this.fw || this.fl?.id >= m.id) this.junta(); this.envia(); }
  // mano y movimiento del mismo fotograma, juntos a la página
  junta() { const { m, cu } = this.pen, r = this.fl; this.pen = null; if (!this.vivo) return; if (!cu.px) { if (r && r.id === m.id) { cu.px = r.px; cu.fl = r.fl; } else Object.assign(cu, this.lee(cu.c, this.chico.c.width, this.chico.c.height)); } this.al?.(m, cu); }
  // lo llama la página cuando el fotograma ya está en pantalla
  pintado(ts) { this.L.push(performance.now() - ts); if (this.L.length > 60) this.L.shift(); this.est.total = mediana(this.L); }
}
