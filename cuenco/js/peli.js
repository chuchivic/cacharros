// Guarda unos segundos de lo que se ve en un vídeo. Se hace en el propio aparato y no sale de él salvo que lo compartas.
export const sePuede = () => !!(window.MediaRecorder && HTMLCanvasElement.prototype.captureStream);
export class Peli {
  // lz: lienzo; audio: pista del sonido o null; di(segundos que quedan). Hay que llamar a copia() justo después de cada dibujo
  constructor(lz, audio, dur, di) {
    this.lz = lz; const k = Math.min(1, 1280 / Math.max(lz.width, lz.height)), c = this.c = document.createElement('canvas'); c.width = Math.round(lz.width * k / 2) * 2; c.height = Math.round(lz.height * k / 2) * 2; this.x = c.getContext('2d', { alpha: false }); this.di = di; this.dur = dur; this.t0 = 0;
    const con = audio ? ['video/mp4;codecs=avc1.42E01E,mp4a.40.2', 'video/mp4;codecs=avc1,mp4a.40.2', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm'] : ['video/mp4;codecs=avc1.42E01E', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm']; this.tipo = con.find(t => MediaRecorder.isTypeSupported(t)); if (!this.tipo) throw new Error('sin formato de vídeo');
    this.copia(); const s = c.captureStream(30); if (audio) audio.getAudioTracks().forEach(t => s.addTrack(t)); const r = this.r = new MediaRecorder(s, { mimeType: this.tipo, videoBitsPerSecond: 9e6 }), T = [];
    this.fin = new Promise((ok, ko) => { r.ondataavailable = e => e.data.size && T.push(e.data); r.onerror = e => ko(e.error || new Error('grabación')); r.onstop = () => { s.getVideoTracks().forEach(t => t.stop()); T.length ? ok(new File([new Blob(T)], 'cuenco.' + (/mp4/.test(this.tipo) ? 'mp4' : 'webm'), { type: this.tipo.split(';')[0] })) : ko(new Error('vídeo vacío')); }; }); r.start(500); this.t0 = performance.now();
  }
  copia() { this.x.drawImage(this.lz, 0, 0, this.c.width, this.c.height); if (!this.t0) return; const q = this.dur - (performance.now() - this.t0) / 1000; this.di(Math.max(0, Math.ceil(q))); if (q <= 0) this.para(); }
  para() { if (this.r.state !== 'inactive') this.r.stop(); this.t0 = 0; }
}
export function descarga(f) { const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = f.name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 20000); }
