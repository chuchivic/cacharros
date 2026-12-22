// Cámara → puntos de la cara → posición de los ojos (cm), con filtro y predicción.
import { medirCara, EscalaCara } from './cara.js';
import { FiltroOjo } from './filtro.js';
import { esIOS } from './ventana.js';

const media = (l, q = .5) => { if (!l.length) return 0; const s = [...l].sort((a, b) => a - b); return s[Math.min(s.length - 1, Math.floor(s.length * q))]; };
const cola = (l, v, n = 120) => { l.push(v); if (l.length > n) l.shift(); };

export class Seguimiento extends EventTarget {
  constructor(ventana) {
    super();
    this.ventana = ventana; this.filtro = new FiltroOjo(); this.escala = new EscalaCara();
    this.video = document.createElement('video'); Object.assign(this.video, { muted: true, playsInline: true, autoplay: true });
    this.video.setAttribute('playsinline', ''); this.video.style.cssText = 'position:fixed;left:0;top:0;width:2px;height:2px;opacity:.01;pointer-events:none;z-index:-1'; document.body.append(this.video);   // Safari no da imágenes de un vídeo suelto
    this.ocupado = false; this.ultimaCara = -1e9; this.puntos = null; this.cruda = null; this.medida = null;
    this.ojoAbierto = 0; this.mezclaOjo = 0; this.cierre = 0;      // -1 solo ojo izquierdo de la imagen, 1 solo el derecho, 0 los dos
    this.grabar = null;                                            // {x,y,z}: objetivo del otro móvil respecto a los ojos, en ejes de la cabeza
    this.ejes = null; this.estado = 'parado';
    this.datos = { retardo: [], proceso: [], intervalo: [], delegado: '', dentroDeWorker: false };
  }

  // El modelo se puede ir cargando antes de tener cámara.
  preparar() { return this.listo ||= this.#cargar(); }
  async #cargar() {
    const url = new URL('./rastreador.worker.js', import.meta.url), del = new URLSearchParams(location.search).has('gpu') ? 'GPU' : 'CPU';
    if (!new URLSearchParams(location.search).has('sinworker')) try {
      // El Worker nace de un blob para que herede la política de seguridad de la página (index.html):
      // así tampoco él puede conectar con otro servidor. Cargado por URL no la heredaría.
      const w = this.probarWorker = new Worker(URL.createObjectURL(new Blob([`self.__base=${JSON.stringify(url.href)};importScripts(self.__base);`], { type: 'text/javascript' })));
      await new Promise((ok, mal) => {
        w.onmessage = ({ data }) => data.tipo === 'listo' ? ok() : mal(Error(data.mensaje));
        w.onerror = e => mal(Error(e.message || 'worker'));
        w.postMessage({ tipo: 'iniciar', delegado: del });
      });
      w.onmessage = ({ data }) => this.#respuesta(data);
      this.worker = w; this.datos.dentroDeWorker = true; this.datos.delegado = del;
      return;
    } catch (e) { console.warn('Hueco: rastreo en el hilo principal.', e.message); }
    window.exports = {};
    for (const s of ['../vendor/mediapipe/vision_bundle.js', './rastreador.worker.js'])
      await new Promise((ok, mal) => { const e = document.createElement('script'); e.src = new URL(s, import.meta.url); e.onload = ok; e.onerror = () => mal(Error('no se pudo cargar ' + s)); document.head.append(e); });
    this.local = new window.HuecoRastreador();
    try { await this.local.iniciar(del === 'GPU' || esIOS ? 'GPU' : 'CPU'); } catch { await this.local.iniciar('CPU'); }
    this.datos.delegado = this.local.delegado;
  }

  async abrirCamara() {
    if (!navigator.mediaDevices?.getUserMedia) throw Object.assign(Error('sin cámara'), { name: 'NotFoundError' });
    this.flujo = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 }, frameRate: { ideal: 60 } } });
    this.flujo.getVideoTracks()[0].addEventListener('ended', () => { this.estado = 'parado'; this.dispatchEvent(new Event('fin')); });
    this.video.srcObject = this.flujo;
    await this.video.play().catch(() => {});
  }
  async empezar() { await this.preparar(); this.estado = 'activo'; this.gen = (this.gen || 0) + 1; this.#bombear(this.gen); }
  parar() { this.gen = (this.gen || 0) + 1; this.estado = 'parado'; this.flujo?.getTracks().forEach(t => t.stop()); this.flujo = null; this.video.srcObject = null; this.filtro.reiniciar(); }

  #bombear(gen) {
    const v = this.video;
    const cuadro = (ahora, meta) => {
      if (gen !== this.gen) return;
      siguiente();
      if (this.ocupado || !v.videoWidth || document.hidden) return;
      // Momento real en que se capturó la imagen. Chrome lo da; donde no, se estima un fotograma y medio de cámara.
      const per = media(this.datos.intervalo) || 33;
      let t = meta?.captureTime; const est = performance.now() - Math.min(50, per * 1.5);
      if (!(t > est - 250 && t <= performance.now())) t = est;
      if (this.tUlt) cola(this.datos.intervalo, performance.now() - this.tUlt, 60); this.tUlt = performance.now();
      this.#enviar(t);
    };
    let ult = -1;
    const siguiente = v.requestVideoFrameCallback
      ? () => v.requestVideoFrameCallback(cuadro)
      : () => requestAnimationFrame(a => { if (v.currentTime !== ult) { ult = v.currentTime; cuadro(a); } else if (gen === this.gen) siguiente(); });
    siguiente();
  }
  async #enviar(t) {
    this.ocupado = true;
    try {
      if (this.worker) {
        const img = await createImageBitmap(this.video);
        this.worker.postMessage({ tipo: 'cuadro', img, t }, [img]);
      } else {
        const t0 = performance.now(), v = this.video, p = this.local.detectar(v, t);
        this.#respuesta({ tipo: 'cara', t, w: v.videoWidth, h: v.videoHeight, p, ms: performance.now() - t0 });
      }
    } catch (e) { this.ocupado = false; this.fallo = String(e.message || e); }
  }

  #respuesta(d) {
    this.ocupado = false;
    if (d.tipo === 'error') { this.fallo = d.mensaje; return; }
    if (d.tipo !== 'cara' || this.estado !== 'activo') return;
    const ahora = performance.now();
    cola(this.datos.retardo, ahora - d.t); cola(this.datos.proceso, d.ms);
    this.puntos = d.p; this.dims = [d.w, d.h];
    if (!d.p) return;
    if (ahora - this.ultimaCara > 700) { this.filtro.reiniciar(); this.ejes = null; }
    this.ultimaCara = ahora;
    this.cruda = this.posicion(d.p, d.w, d.h, d.t);
    this.filtro.medir(this.cruda, d.t);
    this.dispatchEvent(new Event('medida'));
  }

  // Posición (cm) del punto de vista respecto al centro de la pantalla.
  posicion(p, w, h, t) {
    const m = this.medida = medirCara(p, w, h), f = this.focalPx = this.ventana.focal * Math.max(w, h), c = this.ventana.camara;
    const z = this.escala.distancia(m, f);
    // ¿un ojo cerrado? Entonces el punto de vista es el otro. Guiñar mejora mucho la ilusión.
    const a = m.abreDer, b = m.abreIzq, quiere = m.giro < .35 && Math.min(a, b) < .16 && Math.max(a, b) > .19 && Math.max(a, b) / Math.min(a, b) > 1.6 ? (a > b ? -1 : 1) : 0;
    const dt = Math.min(.1, (t - (this.tPos || t)) / 1000); this.tPos = t;
    this.cierre += (quiere - this.cierre) * (1 - Math.exp(-dt / .18));
    if (Math.abs(this.cierre) > .6) this.ojoAbierto = Math.sign(this.cierre); else if (Math.abs(this.cierre) < .3) this.ojoAbierto = 0;
    this.mezclaOjo += (this.ojoAbierto - this.mezclaOjo) * (1 - Math.exp(-dt / .15));
    const q = this.grabar ? 0 : this.mezclaOjo, u = (m.der.x + m.izq.x)/2 + q * (m.izq.x - m.der.x)/2, v = (m.der.y + m.izq.y)/2 + q * (m.izq.y - m.der.y)/2;
    const pos = [c.x - (u - w/2) / f * z, c.y - (v - h/2) / f * z, z];
    if (this.grabar) {
      const r = [m.ejeX[0], m.ejeX[1], -m.ejeX[2]], a = [-m.ejeY[0], -m.ejeY[1], m.ejeY[2]];   // derecha y arriba de la cabeza, vistos desde la pantalla
      const k = this.ejes ? 1 - Math.exp(-dt / .16) : 1; this.ejes ||= { r, a };
      for (let i = 0; i < 3; i++) { this.ejes.r[i] += (r[i] - this.ejes.r[i]) * k; this.ejes.a[i] += (a[i] - this.ejes.a[i]) * k; }
      const R = this.ejes.r, A = this.ejes.a, F = [-(R[1]*A[2]-R[2]*A[1]), -(R[2]*A[0]-R[0]*A[2]), -(R[0]*A[1]-R[1]*A[0])], o = this.grabar;
      for (let i = 0; i < 3; i++) pos[i] += o.x * R[i] + o.y * A[i] + o.z * F[i];
    }
    return pos;
  }

  get hayCara() { return this.estado === 'activo' && performance.now() - this.ultimaCara < 350 && this.filtro.activo; }
  // Ojo estimado para el instante en que se verá la imagen que se va a dibujar ahora.
  leer(ahora, pantalla = 22) { this.horizonte = ahora + pantalla - this.filtro.ejes[0].t; return this.filtro.leer(ahora + pantalla); }
  resumen() { const d = this.datos; return { retardo: media(d.retardo), retardo95: media(d.retardo, .95), proceso: media(d.proceso), proceso95: media(d.proceso, .95), camFps: 1000 / (media(d.intervalo) || 1e9), delegado: d.delegado, worker: d.dentroDeWorker }; }
}
