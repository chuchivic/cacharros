// El tic se sintetiza en cada paso: un golpe seco de plástico y acero, y el cuerpo de la caja.
export class Sonido {
  constructor() { this.on = true; }
  despierta() { if (this.c) { if (this.c.state === 'suspended') this.c.resume().catch(() => { }); return; } const A = window.AudioContext || window.webkitAudioContext; if (!A) return; const c = this.c = new A(); this.sal = c.createGain(); this.sal.gain.value = 0.5; this.sal.connect(c.destination); const b = this.ruido = c.createBuffer(1, c.sampleRate * 0.1, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
  golpe(f, q, g, dura, t = 0) { const { c } = this, T = c.currentTime + t, s = c.createBufferSource(), k = c.createBiquadFilter(), v = c.createGain(); s.buffer = this.ruido; k.type = 'bandpass'; k.frequency.value = f; k.Q.value = q; v.gain.setValueAtTime(0, T); v.gain.linearRampToValueAtTime(g, T + 0.0008); v.gain.exponentialRampToValueAtTime(1e-4, T + dura); s.connect(k).connect(v).connect(this.sal); s.start(T); s.stop(T + dura + 0.02); }
  listo() { return this.on && this.c && this.c.state === 'running' && !document.hidden; }
  tic(f = 1) { if (!this.listo()) return; this.golpe(3300 * f, 5, 0.5, 0.012); this.golpe(1250 * f, 7, 0.34, 0.03, 0.001); this.golpe(4100 * f, 9, 0.14, 0.012, 0.009); }
  tiembla() { if (this.listo()) this.golpe(1900, 6, 0.12, 0.014); }
  salto() { if (!this.listo()) return; this.golpe(900, 5, 0.5, 0.03); this.golpe(2400, 8, 0.3, 0.02, 0.002); }
  diente() { if (this.listo()) this.golpe(2700, 9, 0.12, 0.01); }
}
