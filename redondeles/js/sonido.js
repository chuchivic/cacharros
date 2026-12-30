// Todo el sonido, calculado: el aire en las hojas, los pájaros, los grillos que cantan cuando se hace de noche y las tijeras.
const { random, max } = Math;
export class Sonido {
  constructor() { this.on = true; this.pio = 1; this.grillo = 0; }
  abre() { if (this.c) { if (this.c.state != 'running' && !document.hidden) this.c.resume(); return; } const A = window.AudioContext || window.webkitAudioContext; if (!A) return;
    const c = this.c = new A, m = this.m = c.createGain(); m.gain.value = this.on ? .9 : 0; m.connect(c.createDynamicsCompressor()).connect(c.destination); const n = c.sampleRate * 3, b = this.b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = random() * 2 - 1;
    const r = c.createBufferSource(), f = this.f = c.createBiquadFilter(), h = c.createBiquadFilter(), g = this.g = c.createGain(); r.buffer = b; r.loop = true; f.type = 'lowpass'; f.frequency.value = 1500; h.type = 'highpass'; h.frequency.value = 320; g.gain.value = 0; r.connect(f).connect(h).connect(g).connect(m); r.start();
    // La nota que baja cuando la Luna tapa el Sol
    const o = c.createOscillator(), v = this.v = c.createGain(), l = c.createBiquadFilter(); o.type = 'triangle'; o.frequency.value = 98; l.type = 'lowpass'; l.frequency.value = 300; v.gain.value = 0; o.connect(l).connect(v).connect(m); o.start(); this.o = o; }
  calla() { this.on = !this.on; this.m?.gain.setTargetAtTime(this.on ? .9 : 0, this.c.currentTime, .02); return this.on; }
  tono(f0, f1, a, d, cu = 0, tipo = 'sine') { const c = this.c; if (!c) return; const t = c.currentTime + cu, o = c.createOscillator(), g = c.createGain(); o.type = tipo; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(max(20, f1), t + d); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(a, t + .008); g.gain.exponentialRampToValueAtTime(1e-4, t + d); o.connect(g).connect(this.m); o.start(t); o.stop(t + d + .05); }
  aire(f0, a, d, cu = 0, q = 2) { const c = this.c; if (!c) return; const t = c.currentTime + cu, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.b; f.type = 'bandpass'; f.Q.value = q; f.frequency.value = f0; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(a, t + .006); g.gain.exponentialRampToValueAtTime(1e-4, t + d); s.connect(f).connect(g).connect(this.m); s.start(t, random() * 2); s.stop(t + d + .05); }
  // En cada cuadro: dt; soplo, el aire que hace; noche, de 0 a 1
  sigue(dt, soplo, noche) { const c = this.c; if (!c) return; const t = c.currentTime; this.g.gain.setTargetAtTime(.02 + .05 * soplo, t, .25); this.f.frequency.setTargetAtTime(900 + 1300 * soplo, t, .25); this.v.gain.setTargetAtTime(.09 * noche * noche, t, .3); this.o.frequency.setTargetAtTime(110 - 28 * noche, t, .3);
    this.pio -= dt * (1 - noche * 1.6); if (this.pio < 0) { this.pio = .8 + random() * 3.2; const f = 2600 + random() * 2200, n = 2 + random() * 5 | 0, a = .012 + random() * .022, s = .8 + random() * .6; for (let i = 0; i < n; i++) this.tono(f * (i % 2 ? 1.12 : 1), f * s, a, .07 + random() * .05, i * .12); }
    this.grillo -= dt; if (noche > .45 && this.grillo < 0) { this.grillo = .75 + random() * .3; for (let i = 0; i < 4; i++) this.tono(4300, 4250, .03 * (noche - .4), .045, i * .055); } }
  tijera() { this.aire(3200, .12, .06); this.aire(5200, .07, .05, .03); }
  cae() { this.aire(700, .25, .12, .16, 1); this.aire(1900, .12, .07, .2); }
  hoja() { this.aire(1200, .1, .3, 0, .8); }
  campana(k = 0) { [0, 7, 12, 16].forEach((s, i) => this.tono(330 * 2 ** ((s + k) / 12), 330 * 2 ** ((s + k) / 12), .07, 1.5, i * .1, 'triangle')); }
}
