// ---- Sonido: ruido filtrado y osciladores, nada grabado. Arranca con el primer toque ----
const Ruido = {
  on: true, c: null,
  abre() {
    if (this.c) { if (this.c.state != 'running') this.c.resume(); return; }
    const A = window.AudioContext || window.webkitAudioContext; if (!A) return;
    const c = this.c = new A(), n = c.sampleRate * 2; c.resume();
    this.sal = c.createGain(); this.sal.gain.value = this.on ? 0.8 : 0; const lim = c.createDynamicsCompressor(); this.sal.connect(lim); lim.connect(c.destination);
    const b = this.b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    const bucle = (tipo, f, q) => { const s = c.createBufferSource(), F = c.createBiquadFilter(), g = c.createGain(); s.buffer = b; s.loop = true; F.type = tipo; F.frequency.value = f; F.Q.value = q; g.gain.value = 0; s.connect(F); F.connect(g); g.connect(this.sal); s.start(0, Math.random()); return { F, g }; };
    this.rugido = bucle('lowpass', 260, 0.7); this.aire = bucle('bandpass', 700, 0.9);
  },
  calla(si) { this.on = !si; if (this.c) this.sal.gain.setTargetAtTime(si ? 0 : 0.8, this.c.currentTime, 0.05); },
  soplo(f, q, s, v, tipo = 'bandpass', fin = f) { const c = this.c; if (!c || !this.on) return; const t = c.currentTime, a = c.createBufferSource(), F = c.createBiquadFilter(), g = c.createGain(); a.buffer = this.b; F.type = tipo; F.Q.value = q; F.frequency.setValueAtTime(f, t); if (fin != f) F.frequency.exponentialRampToValueAtTime(fin, t + s); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0006, t + s); a.connect(F); F.connect(g); g.connect(this.sal); a.start(t, Math.random(), s + 0.05); },
  tono(f, s, v, fin = f, tipo = 'sine') { const c = this.c; if (!c || !this.on) return; const t = c.currentTime, o = c.createOscillator(), g = c.createGain(); o.type = tipo; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(fin, t + s); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0006, t + s); o.connect(g); g.connect(this.sal); o.start(t); o.stop(t + s + 0.03); },
  // cada fotograma: el rugido sigue al calor que haya, y la leña chasquea
  fuego(calor, lena) {
    const c = this.c; if (!c || !this.on) return; this.rugido.g.gain.setTargetAtTime(Math.min(0.55, Math.sqrt(calor) * 1.7), c.currentTime, 0.12);
    if (lena && Math.random() < Math.min(0.16, calor * 4)) { const k = Math.random(); this.soplo(1200 + k * 3800, 7, 0.012 + Math.random() * 0.03, 0.08 + k * k * 0.5); if (k > 0.95) this.tono(180 + k * 100, 0.05, 0.12, 90, 'triangle'); }
  },
  viento(v) { const c = this.c; if (!c) return; const t = c.currentTime; this.aire.F.frequency.setTargetAtTime(350 + v * 900, t, 0.05); this.aire.g.gain.setTargetAtTime(v * 0.3, t, 0.05); this.aire.g.gain.setTargetAtTime(0, t + 0.12, 0.12); },
  bum() { this.tono(110, 1, 0.9, 24); this.soplo(1500, 0.4, 1.6, 0.9, 'lowpass', 80); this.soplo(3200, 0.6, 0.1, 0.5); },
  rasca() { this.soplo(3000, 1, 0.18, 0.4, 'bandpass', 6500); this.soplo(500, 0.5, 0.7, 0.35, 'lowpass', 1400); },
  olla(v) { this.tono(310, 0.6, 0.12 * v, 300, 'triangle'); this.tono(747, 0.35, 0.07 * v, 740); }
};
