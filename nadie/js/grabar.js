// Graba el avatar con tu voz. El micrófono se abre al empezar y se cierra al acabar; el vídeo se queda en el aparato hasta que tú lo compartas.
const TIPOS = ['video/mp4;codecs=avc1.42E01F,mp4a.40.2', 'video/mp4;codecs=avc1,opus', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm'];
export const MAXIMO = 30;
export class Grabadora {
  constructor(lienzo) { this.de = lienzo; this.c = document.createElement('canvas'); this.x = this.c.getContext('2d', { alpha: false }); }
  static puede() { return typeof MediaRecorder !== 'undefined' && !!HTMLCanvasElement.prototype.captureStream; }
  get activa() { return this.r?.state === 'recording'; }
  // retardo: lo que tarda la cara en llegar al dibujo. La voz espera lo mismo, para que los labios casen
  async empezar(retardo = 0) {
    let voz = null; try { this.mic = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: true, autoGainControl: true } }); } catch (e) { this.mic = null; }
    const { width: W, height: H } = this.de, k = 1280 / Math.max(W, H), par = v => Math.max(2, Math.round(v*k/2)*2); this.c.width = par(W); this.c.height = par(H); this.cuadro();
    if (this.mic) { this.ac = new (window.AudioContext || webkitAudioContext)(); this.ac.resume?.(); const s = this.ac.createMediaStreamSource(this.mic), d = this.ac.createDelay(1), o = this.ac.createMediaStreamDestination(); d.delayTime.value = Math.min(.6, Math.max(0, retardo / 1000)); s.connect(d).connect(o); voz = o.stream.getAudioTracks()[0]; }
    const flujo = this.c.captureStream(30); if (voz) flujo.addTrack(voz); this.flujo = flujo; let fallo; this.r = null;
    for (const t of TIPOS) { if (!MediaRecorder.isTypeSupported(t)) continue; try { const r = new MediaRecorder(flujo, { mimeType: t, videoBitsPerSecond: 6e6, audioBitsPerSecond: 128e3 }); this.trozos = []; r.ondataavailable = e => e.data.size && this.trozos.push(e.data); r.start(500); this.r = r; this.tipo = t; break; } catch (e) { fallo = e; } }
    if (!this.r) { this.#cierra(); throw fallo || Error('sin formato'); } this.t0 = performance.now(); return !!this.mic;
  }
  cuadro() { this.x.drawImage(this.de, 0, 0, this.c.width, this.c.height); }
  get segundos() { return (performance.now() - this.t0) / 1000; }
  #cierra() { this.mic?.getTracks().forEach(t => t.stop()); this.flujo?.getTracks().forEach(t => t.stop()); this.ac?.close().catch(() => {}); this.mic = this.ac = this.flujo = null; }
  parar() { const r = this.r; if (!r) return Promise.resolve(null); this.r = null; return new Promise(ok => { const fin = () => { this.#cierra(); const mp4 = this.tipo.includes('mp4'), t = this.tipo.split(';')[0]; ok(this.trozos.length ? new File(this.trozos, 'nadie.' + (mp4 ? 'mp4' : 'webm'), { type: t }) : null); }; r.onstop = fin; r.onerror = fin; try { r.stop(); } catch { fin(); } }); }
}
