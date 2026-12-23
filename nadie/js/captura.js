// Cámara → puntos de la cara. La imagen vive en este aparato y se descarta en cuanto se han leído los puntos.
const med = (l, q = .5) => { if (!l.length) return 0; const s = [...l].sort((a, b) => a - b); return s[Math.min(s.length - 1, Math.floor(s.length * q))]; }, cola = (l, v, n = 90) => { l.push(v); if (l.length > n) l.shift(); };
const op = new URLSearchParams(location.search);

export class Captura extends EventTarget {
  constructor() {
    super(); const v = this.video = document.createElement('video'); Object.assign(v, { muted: true, playsInline: true, autoplay: true }); v.setAttribute('playsinline', ''); v.style.cssText = 'position:fixed;left:0;top:0;width:2px;height:2px;opacity:.01;pointer-events:none;z-index:-1'; document.body.append(v);   // Safari no entrega imágenes de un vídeo suelto
    this.d = { retardo: [], proceso: [], intervalo: [] }; this.cx = this.cy = .5; this.estado = 'parado'; this.gen = 0; this.ocupado = false;
  }
  preparar() { return this.listo ||= this.#cargar().catch(e => { this.listo = null; throw e; }); }
  async #cargar() {
    const url = new URL('./rastreador.worker.js', import.meta.url), del = op.has('gpu') ? 'GPU' : 'CPU';
    if (!op.has('sinworker')) try {
      // desde un blob: así hereda la política de seguridad de index.html y tampoco puede conectar con nadie
      const w = new Worker(URL.createObjectURL(new Blob([`self.__base=${JSON.stringify(url.href)};importScripts(self.__base);`], { type: 'text/javascript' })));
      await new Promise((ok, mal) => { w.onmessage = ({ data }) => data.tipo === 'listo' ? ok() : mal(Error(data.mensaje)); w.onerror = e => mal(Error(e.message || 'worker')); w.postMessage({ tipo: 'iniciar', delegado: del }); });
      w.onmessage = ({ data }) => this.#respuesta(data); this.worker = w; this.modo = del + ' · worker'; return;
    } catch (e) { console.warn('Nadie: rastreo en el hilo principal.', e.message); }
    window.exports = {}; for (const s of ['../vendor/mediapipe/vision_bundle.js', './rastreador.worker.js']) await new Promise((ok, mal) => { const e = document.createElement('script'); e.src = new URL(s, import.meta.url); e.onload = ok; e.onerror = () => mal(Error('no se pudo cargar ' + s)); document.head.append(e); });
    this.local = new window.NadieRastreador(); try { await this.local.iniciar('GPU'); } catch { await this.local.iniciar('CPU'); } this.modo = this.local.delegado + ' · principal';
  }
  async abrir() {
    if (!navigator.mediaDevices?.getUserMedia) throw Object.assign(Error('sin cámara'), { name: 'NotFoundError' });
    this.flujo = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 }, frameRate: { ideal: 60 } } });
    this.flujo.getVideoTracks()[0].addEventListener('ended', () => { this.cerrar(); this.dispatchEvent(new Event('fin')); }); this.video.srcObject = this.flujo; await this.video.play().catch(() => {});
  }
  async empezar() { await this.preparar(); this.estado = 'activo'; this.ocupado = false; this.#bombear(++this.gen); }
  cerrar() { this.gen++; this.estado = 'parado'; this.flujo?.getTracks().forEach(t => t.stop()); this.flujo = null; this.video.srcObject = null; }
  #bombear(gen) {
    const v = this.video, cuadro = (_, meta) => {
      if (gen !== this.gen) return; sig(); if (this.ocupado || !v.videoWidth || document.hidden) return; const ya = performance.now();
      const per = med(this.d.intervalo) || 33; let t = meta?.captureTime; const est = ya - Math.min(50, per * 1.5); if (!(t > est - 250 && t <= ya)) t = est; if (this.tUlt) cola(this.d.intervalo, ya - this.tUlt, 60); this.tUlt = ya; this.#enviar(t);
    }; let ult = -1; const sig = v.requestVideoFrameCallback ? () => v.requestVideoFrameCallback(cuadro) : () => requestAnimationFrame(a => { if (gen !== this.gen) return; if (v.currentTime !== ult) { ult = v.currentTime; cuadro(a); } else sig(); }); sig();
  }
  async #enviar(t) {
    this.ocupado = true; try {
      const v = this.video, W = v.videoWidth, H = v.videoHeight, l = Math.min(W, H), ox = Math.round(Math.max(0, Math.min(W - l, this.cx*W - l/2))), oy = Math.round(Math.max(0, Math.min(H - l, this.cy*H - l/2))), rec = { ox, oy, l, W, H };
      if (this.worker) { const img = await createImageBitmap(v, ox, oy, l, l); this.worker.postMessage({ tipo: 'cuadro', img, t, rec }, [img]); }
      else { const c = this.lz ||= document.createElement('canvas'); if (c.width !== l) c.width = c.height = l; c.getContext('2d').drawImage(v, ox, oy, l, l, 0, 0, l, l); const t0 = performance.now(), d = this.local.detectar(c, t, rec); this.#respuesta({ tipo: 'cara', t, rec, p: d?.p || null, bs: d?.bs, ms: performance.now() - t0 }); }
    } catch (e) { this.ocupado = false; this.fallo = String(e.message || e); }
  }
  #respuesta(d) {
    this.ocupado = false; if (d.tipo === 'error') { this.fallo = d.mensaje; return; } if (d.tipo !== 'cara' || this.estado !== 'activo') return; const ya = performance.now(); cola(this.d.retardo, ya - d.t); cola(this.d.proceso, d.ms);
    if (!d.p) { this.cx += (.5 - this.cx)*.05; this.cy += (.5 - this.cy)*.05; this.puntos = null; return; } this.cx += (d.p[3] - this.cx)*.25; this.cy += (d.p[4] - this.cy)*.25; this.puntos = d.p; this.dims = [d.rec.W, d.rec.H];
    this.dispatchEvent(new CustomEvent('cara', { detail: { L: d.p, w: d.rec.W, h: d.rec.H, bs: d.bs, t: d.t } }));
  }
  resumen() { const d = this.d; return { retardo: med(d.retardo), retardo95: med(d.retardo, .95), proceso: med(d.proceso), fps: 1000 / (med(d.intervalo) || 1e9), modo: this.modo }; }
}
