// Cámara frontal → dónde está tu boca y a qué distancia. Todo ocurre en el aparato: aquí no hay ni una petición de red
// salvo la del propio modelo, que está en ../vendor/mediapipe.
import { esIOS } from './sensor.js';
const cola = (l, v, n = 90) => { l.push(v); if (l.length > n) l.shift(); }, media = (l, q = .5) => { if (!l.length) return 0; const s = [...l].sort((a, b) => a - b); return s[Math.min(s.length - 1, Math.floor(s.length * q))]; };
const IRIS = 1.17;                                                    // cm: el iris mide lo mismo en casi todos los adultos

export class Boca {
  constructor() {
    const v = this.video = document.createElement('video'); Object.assign(v, { muted: true, playsInline: true, autoplay: true }); v.setAttribute('playsinline', ''); v.style.cssText = 'position:fixed;left:0;top:0;width:2px;height:2px;opacity:.01;pointer-events:none;z-index:-1'; document.body.append(v);
    this.estado = 'parada'; this.hay = false; this.dist = 60; this.x = 0; this.abierta = 0; this.tCara = -1e9; this.datos = { retardo: [], proceso: [], intervalo: [], dist: [] }; this.gen = 0; this.cerca = false; this.modo = '';
  }
  preparar() { return this.listo ||= this.cargar().catch(e => { this.listo = null; throw e; }); }
  async cargar() {
    const url = new URL('./rastreador.worker.js', import.meta.url), par = new URLSearchParams(location.search);
    if (!par.has('sinworker')) try {
      // Nace de un blob para heredar la política de seguridad de la página: así tampoco el Worker puede conectar con otros servidores.
      const w = new Worker(URL.createObjectURL(new Blob([`self.__base=${JSON.stringify(url.href)};importScripts(self.__base);`], { type: 'text/javascript' })));
      await new Promise((ok, mal) => { w.onmessage = ({ data }) => data.tipo === 'listo' ? ok() : mal(Error(data.mensaje)); w.onerror = e => mal(Error(e.message || 'worker')); w.postMessage({ tipo: 'iniciar', delegado: 'CPU' }); });
      w.onmessage = ({ data }) => this.respuesta(data); this.worker = w; this.modo = 'Worker'; return;
    } catch (e) { console.warn('Trago: seguimiento en el hilo principal.', e.message); }
    window.exports = {}; for (const s of ['../vendor/mediapipe/vision_bundle.js', './rastreador.worker.js']) await new Promise((ok, mal) => { const e = document.createElement('script'); e.src = new URL(s, import.meta.url); e.onload = ok; e.onerror = () => mal(Error('no se pudo cargar ' + s)); document.head.append(e); });
    this.local = new window.TragoRastreador(); try { await this.local.iniciar(esIOS ? 'GPU' : 'CPU'); } catch { await this.local.iniciar('CPU'); } this.modo = 'página';
  }
  async abrir() {
    if (!navigator.mediaDevices?.getUserMedia) throw Object.assign(Error('sin cámara'), { name: 'NotFoundError' });
    this.flujo = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 }, frameRate: { ideal: 30 } } });
    this.flujo.getVideoTracks()[0].addEventListener('ended', () => this.parar()); this.video.srcObject = this.flujo; await this.video.play().catch(() => {}); this.estado = 'cargando';
    await this.preparar(); if (!this.flujo) return; this.estado = 'activa'; this.bombear(++this.gen);
  }
  parar() { this.gen++; this.estado = 'parada'; this.flujo?.getTracks().forEach(t => t.stop()); this.flujo = null; this.video.srcObject = null; this.hay = this.cerca = false; this.alParar?.(); }
  get imagen() { return this.estado !== 'parada' && this.video.readyState >= 2 && this.video.videoWidth ? this.video : null; }
  bombear(gen) {
    const v = this.video; let ult = -1; const sig = v.requestVideoFrameCallback ? () => v.requestVideoFrameCallback(cuadro) : () => requestAnimationFrame(a => { if (v.currentTime !== ult) { ult = v.currentTime; cuadro(a); } else if (gen === this.gen) sig(); });
    const cuadro = (ahora, meta) => {
      if (gen !== this.gen) return; sig(); const t1 = performance.now(); if (this.tU) cola(this.datos.intervalo, t1 - this.tU, 60); this.tU = t1;
      if (this.ocupado || !v.videoWidth || document.hidden || (this.par = !this.par)) return;     // con 15 por segundo sobra para saber si te acercas
      const est = t1 - 45; let t = meta?.captureTime; if (!(t > est - 250 && t <= t1)) t = est; this.enviar(t);
    }; sig();
  }
  async enviar(t) {
    this.ocupado = true; try { const v = this.video; if (this.worker) { const img = await createImageBitmap(v); this.worker.postMessage({ tipo: 'cuadro', img, t }, [img]); } else { const t0 = performance.now(), p = this.local.detectar(v, t); this.respuesta({ tipo: 'cara', t, w: v.videoWidth, h: v.videoHeight, p, ms: performance.now() - t0 }); } } catch (e) { this.ocupado = false; this.fallo = String(e.message || e); }
  }
  respuesta(d) {
    this.ocupado = false; if (d.tipo === 'error') { this.fallo = d.mensaje; return; } if (d.tipo !== 'cara' || this.estado !== 'activa') return; const ahora = performance.now(); cola(this.datos.retardo, ahora - d.t); cola(this.datos.proceso, d.ms); this.puntos = d.p;
    if (d.p) {
      const p = d.p, X = i => p[i * 3] * d.w, Y = i => p[i * 3 + 1] * d.h, D = (a, b) => Math.hypot(X(a) - X(b), Y(a) - Y(b)), iris = Math.max(D(469, 471), D(474, 476)), cara = Math.max(D(127, 356), D(10, 152) * .8), foc = .8 * Math.max(d.w, d.h);
      const k = iris / cara; if (k > .04 && k < .2) this.k = this.k ? this.k + (k - this.k) * .04 : k; const dist = foc * IRIS / (cara * (this.k || k)); cola(this.datos.dist, dist, 40);
      const dt = Math.min(.3, (ahora - this.tCara) / 1000), al = dt > .25 ? 1 : 1 - Math.exp(-dt / .07); this.vd = al === 1 ? 0 : (dist - this.dist) / dt; this.dist += (dist - this.dist) * al; const x = -((X(13) + X(14)) / 2 - d.w / 2) / foc * dist; this.x += (x - this.x) * al; this.abierta += (D(13, 14) / D(61, 291) - this.abierta) * al; this.tCara = ahora; this.min = Math.min(this.dist, (this.min || 99) + dt * 12);
    }
  }
  // Al beber, la boca queda tan cerca que la cámara deja de ver una cara. Si la última vez estabas llegando, sigues ahí.
  actualizar(ahora) {
    const v = ahora - this.tCara; this.hay = this.estado === 'activa' && v < 400; if (this.estado !== 'activa') return this.cerca = false;
    if (this.hay) this.cerca = this.dist < (this.cerca ? 29 : 24); else if (this.min < 30 && v < 9000) this.cerca = true; else this.cerca = false; return this.cerca;
  }
  resumen() { const d = this.datos, l = d.dist; let s = 0; for (let i = 1; i < l.length - 1; i++) s += (l[i] - (l[i - 1] + l[i + 1]) / 2) ** 2; return { retardo: media(d.retardo), retardo95: media(d.retardo, .95), proceso: media(d.proceso), fps: 1000 / (media(d.intervalo) || 1e9), temblor: Math.sqrt(s / Math.max(1, l.length - 2) / 1.5) * 10 }; }
}
