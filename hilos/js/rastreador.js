// Cámara y seguimiento. El modelo corre en su propio hilo; siempre se le da el fotograma más nuevo, nunca se hace cola.
import { mediana } from './util.js';
export class Rastreador {
  constructor() { this.listo = false; this.ocupado = false; this.est = { ms: 0, modo: '—', donde: '', fps: 0, espera: 0, n: 0 }; this.al = null; this.cinta = document.createElement('canvas'); this.g = this.cinta.getContext('2d', { alpha: false }); this.video = null; this.T = []; this.maxLado = 640; this.pausa = false; }
  async muestra() { const i = new Image(); i.src = new URL('./mano.jpg', import.meta.url).href; await i.decode(); return createImageBitmap(i); }
  llega(m, prog, ok, ko) { if (m.type === 'progress') prog?.(m.p); else if (m.type === 'ready') { this.listo = true; Object.assign(this.est, { modo: m.delegate, ms: m.ms, donde: this.w ? 'hilo aparte' : 'página' }); ok(m); } else if (m.type === 'error') ko?.(new Error(m.error)); else if (m.type === 'result') this.resultado(m); }
  async carga(prog) {
    const url = new URL('./rastreador.worker.js', import.meta.url).href;
    try { const s = await this.muestra(); await new Promise((ok, ko) => { this.w = new Worker(url); this.w.onerror = e => ko(new Error(e.message || 'no arranca el hilo de seguimiento')); this.w.onmessage = e => this.llega(e.data, prog, ok, ko); this.w.postMessage({ type: 'init', sample: s }, [s]); }); }
    catch (e) { console.warn('Seguimiento en la página:', e.message); this.w?.terminate(); this.w = null;      // navegadores sin WebGL en hilos
      await new Promise((ok, ko) => { const t = document.createElement('script'); t.src = url; t.onload = ok; t.onerror = () => ko(new Error('No se pudo cargar el seguimiento')); document.head.append(t); });
      const sample = await this.muestra(); await new Promise((ok, ko) => self.hilosRastreo.init({ sample }, m => this.llega(m, prog, ok, ko)).catch(ko)); }
  }
  async camara(video) {
    if (!navigator.mediaDevices?.getUserMedia) throw new DOMException('', 'NoSoportada'); this.apaga();
    const q = { width: { ideal: 640 }, height: { ideal: 480 }, frameRate: { ideal: 60 }, facingMode: 'user' }; let s; try { s = await navigator.mediaDevices.getUserMedia({ video: q, audio: false }); } catch (e) { if (e.name !== 'OverconstrainedError') throw e; s = await navigator.mediaDevices.getUserMedia({ video: true, audio: false }); }
    this.flujo = s; this.video = video; video.srcObject = s; await video.play(); this.vivo = true; s.getVideoTracks()[0].onended = () => { if (this.vivo) this.alFin?.(); }; this.bucle();
  }
  apaga() { this.vivo = false; this.flujo?.getTracks().forEach(t => t.stop()); this.flujo = null; if (this.video) this.video.srcObject = null; }
  bucle() {
    const v = this.video, id = this.id = {}, sigue = (t, meta) => { if (this.id !== id || !this.vivo) return; pide(); this.hay = { t: meta?.captureTime ?? t, vis: t }; this.envia(); };
    let ult = -1; const pide = () => v.requestVideoFrameCallback ? v.requestVideoFrameCallback(sigue) : requestAnimationFrame(t => { if (v.currentTime !== ult) { ult = v.currentTime; sigue(t); } else if (this.id === id && this.vivo) pide(); }); pide();
  }
  async envia() {
    if (this.ocupado || !this.hay || !this.listo || this.pausa) return; const v = this.video, h = this.hay; this.hay = null; if (!v.videoWidth) return; this.ocupado = true;
    const e = Math.min(1, this.maxLado / Math.max(v.videoWidth, v.videoHeight)), W = Math.round(v.videoWidth * e), H = Math.round(v.videoHeight * e), c = this.cinta; if (c.width !== W || c.height !== H) { c.width = W; c.height = H; } this.g.drawImage(v, 0, 0, W, H);      // esta copia es la que luego se recorta: imagen y puntos casan siempre
    let ts = h.t; const ya = performance.now(); if (!(ts > ya - 400 && ts <= ya)) ts = h.vis; this.capt = ts; this.envio = ya;
    try { const b = await createImageBitmap(c); const m = { type: 'frame', bmp: b, ts, id: ++this.est.n }; if (this.w) this.w.postMessage(m, [b]); else setTimeout(() => self.hilosRastreo.run(m, r => this.llega(r)), 0); } catch (x) { this.ocupado = false; }
  }
  resultado(m) {
    const ya = performance.now(); this.est.ms += (m.ms - this.est.ms) * .1; this.est.ultimo = ya - this.capt; this.T.push(ya); while (this.T.length && ya - this.T[0] > 1000) this.T.shift(); this.est.fps = this.T.length; (this.L ||= []).push(ya - this.capt); if (this.L.length > 60) this.L.shift(); this.est.espera = mediana(this.L); if (m.error) this.est.error = m.error;
    this.al?.(m, this.capt, this.cinta); this.ocupado = false; this.envia();
  }
}
