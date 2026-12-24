// Foto y vídeo de lo que se ve. Se quedan en la memoria de la página hasta que decidas enviarlos o guardarlos.
const $ = id => document.getElementById(id);
const TIPO = ['video/mp4;codecs=avc1.42E01E,mp4a.40.2', 'video/mp4;codecs=avc1.4D401F,mp4a.40.2', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm'];
export const hayVideo = () => !!window.MediaRecorder && !!HTMLCanvasElement.prototype.captureStream;
export class Toma {
  constructor(can) { this.can = can; this.g = null; this.url = null; $('tcierra').onclick = () => this.cierra(); $('tenvia').onclick = () => this.envia(); addEventListener('keydown', e => { if (e.key === 'Escape' && !$('toma').hidden) this.cierra(); }); }
  // justo después de dibujar: el lienzo aún tiene la imagen
  foto() { return new Promise(ok => this.can.toBlob(b => { if (b) this.enseña(b, 'ajena.jpg'); ok(!!b); }, 'image/jpeg', .93)); }
  graba(son) {
    if (!hayVideo() || this.g) return false; const a = this.can.width, b = this.can.height, k = Math.min(1, 1280 / Math.max(a, b)), c = document.createElement('canvas'); c.width = Math.round(a * k / 2) * 2; c.height = Math.round(b * k / 2) * 2; const x = c.getContext('2d', { alpha: false }); x.fillRect(0, 0, 2, 2);
    const fl = c.captureStream(30), au = son?.flujo(); au?.getAudioTracks().forEach(t => fl.addTrack(t)); const mime = TIPO.find(t => MediaRecorder.isTypeSupported?.(t)) || ''; let r; try { r = new MediaRecorder(fl, { ...(mime && { mimeType: mime }), videoBitsPerSecond: 7e6 }); } catch (e) { console.warn(e); fl.getTracks().forEach(t => t.stop()); return false; }
    const T = []; r.ondataavailable = e => { if (e.data.size) T.push(e.data); }; r.onstop = () => { fl.getTracks().forEach(t => t.stop()); son?.suelta(); const m = (r.mimeType || mime || 'video/webm').split(';')[0], B = new Blob(T, { type: m }); if (!g.tira && B.size) this.enseña(B, m.includes('mp4') ? 'ajena.mp4' : 'ajena.webm'); }; const g = this.g = { r, c, x, t0: performance.now(), tira: false }; this.copia(); r.start(500); return true;
  }
  copia() { const g = this.g; if (g) g.x.drawImage(this.can, 0, 0, g.c.width, g.c.height); }
  get lleva() { return this.g ? (performance.now() - this.g.t0) / 1000 : 0; }
  para(tira = false) { const g = this.g; if (!g) return; this.g = null; g.tira = tira; if (g.r.state !== 'inactive') g.r.stop(); }
  enseña(blob, nombre) {
    this.cierra(); const v = blob.type.startsWith('video'), u = this.url = URL.createObjectURL(blob), e = document.createElement(v ? 'video' : 'img'); e.src = u; if (v) { e.loop = e.muted = e.autoplay = e.controls = true; e.playsInline = true; } else e.alt = 'La foto que acabas de hacer'; $('tmedio').replaceChildren(e); this.file = new File([blob], nombre, { type: blob.type }); const gu = $('tguarda'); gu.href = u; gu.download = nombre; let p = false; try { p = !!navigator.canShare?.({ files: [this.file] }); } catch (e) {} $('tenvia').hidden = !p; gu.classList.toggle('fuerte', !p); $('toma').hidden = false; (p ? $('tenvia') : gu).focus({ preventScroll: true });
  }
  async envia() { try { await navigator.share({ files: [this.file] }); } catch (e) { if (e.name !== 'AbortError') { $('tenvia').hidden = true; $('tguarda').classList.add('fuerte'); } } }
  cierra() { $('toma').hidden = true; $('tmedio').replaceChildren(); if (this.url) URL.revokeObjectURL(this.url); this.url = null; this.file = null; }
}
