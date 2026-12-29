// ---- Sonido: ruido filtrado y osciladores, nada grabado. Arranca con el primer toque ----
const Ruido = {
  on: true, c: null, ult: 0, voces: 0, yes: 0,
  abre() {
    if (this.c) { if (this.c.state != 'running') this.c.resume(); return; }
    const A = window.AudioContext || window.webkitAudioContext; if (!A) return;
    const c = this.c = new A(), n = c.sampleRate * 2; c.resume();
    this.sal = c.createGain(); this.sal.gain.value = this.on ? 0.8 : 0; const lim = c.createDynamicsCompressor(); this.sal.connect(lim); lim.connect(c.destination);
    const b = this.b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
  },
  calla(si) { this.on = !si; if (this.c) this.sal.gain.setTargetAtTime(si ? 0 : 0.8, this.c.currentTime, 0.05); },
  // f: frecuencia del filtro, q: lo afinado que suena, s: segundos, v: volumen, cu: cuándo, fin: adónde baja
  soplo(f, q, s, v, cu = 0, tipo = 'bandpass', fin = f) { const c = this.c; if (!c || !this.on) return; const t = c.currentTime + cu, a = c.createBufferSource(), F = c.createBiquadFilter(), g = c.createGain(); a.buffer = this.b; F.type = tipo; F.Q.value = q; F.frequency.setValueAtTime(f, t); if (fin != f) F.frequency.exponentialRampToValueAtTime(fin, t + s); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0006, t + s); a.connect(F); F.connect(g); g.connect(this.sal); a.start(t, Math.random(), s + 0.05); },
  tono(f, s, v, fin = f, tipo = 'sine') { const c = this.c; if (!c || !this.on) return; const t = c.currentTime, o = c.createOscillator(), g = c.createGain(); o.type = tipo; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(fin, t + s); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0006, t + s); o.connect(g); g.connect(this.sal); o.start(t); o.stop(t + s + 0.03); },
  // un choque suena según lo que choca y lo fuerte que va; como mucho, ocho por décima de segundo
  golpe(A, B, rv) {
    if (!this.c || rv < 5.5) return; const t = this.c.currentTime; if (t - this.ult > 0.1) { this.ult = t; this.voces = 0; } if (this.voces++ > 7) return;
    const m = b => b.plugin?.mueble ? 'mueble' : b.plugin?.mat, a = m(A) || m(B), b = m(B) || a, v = Math.min(0.5, rv * 0.016), k = 0.85 + Math.random() * 0.3;
    if (A.plugin?.ball || B.plugin?.ball) { this.tono(92 * k, 0.3, v * 1.3, 38); this.soplo(420 * k, 0.8, 0.16, v); }
    else if (a == 'mueble' || b == 'mueble') { this.soplo(900 * k, 3, 0.12, v); if (Math.random() < 0.3) this.tono(1900 * k, 0.12, v * 0.2, 1500, 'triangle'); }
    else if (a == 'madera' && b == 'madera') { this.tono(260 * k, 0.09, v * 0.7, 170, 'triangle'); this.soplo(700 * k, 4, 0.08, v); }
    else if (a == 'ladrillo' || b == 'ladrillo') { this.soplo(1250 * k, 2.2, 0.09, v * 0.9); this.tono(150 * k, 0.09, v * 0.5, 90); }
    else { this.soplo(330 * k, 1, 0.22, v * 1.1); this.tono(74 * k, 0.2, v, 40); }
  },
  yeso() { if (!this.c || this.c.currentTime - this.yes < 0.07) return; this.yes = this.c.currentTime; this.soplo(2400, 0.7, 0.35, 0.09, 0, 'bandpass', 700); },
  bum(p) { this.tono(120, 0.9, 0.9, 26); this.soplo(1800, 0.4, 1.5 * Math.sqrt(p), 0.9, 0, 'lowpass', 90); this.soplo(3000, 0.6, 0.12, 0.5); for (let i = 0; i < 9; i++) this.soplo(600 + Math.random() * 1500, 3, 0.07, 0.07, 0.5 + Math.random() * 1.4); },
  canon() { this.tono(150, 0.35, 0.7, 40); this.soplo(900, 0.5, 0.4, 0.5, 0, 'lowpass', 140); },
  mecha() { this.soplo(5200, 1.2, 1.1, 0.09, 0, 'bandpass', 6800); }
};
