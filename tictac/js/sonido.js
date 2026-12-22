// Todo el sonido se sintetiza aquí. No hay bucles: cada golpe del escape dispara el suyo, en su instante.
export class Sonido {
  constructor() { this.on = true; this.ctx = null; }
  arrancar() {
    if (this.ctx) { if (this.ctx.state === 'suspended' && this.on) this.ctx.resume(); return; }
    const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
    const c = this.ctx = new C({ latencyHint: 'interactive' }), sr = c.sampleRate;
    this.sal = c.createGain(); this.sal.gain.value = this.on ? 0.9 : 0;
    const comp = c.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 4; comp.attack.value = 0.001; comp.release.value = 0.06;
    // la caja y la mesa: una cola corta
    const ir = c.createBuffer(2, sr * 0.16, sr); for (let k = 0; k < 2; k++) { const d = ir.getChannelData(k); let y = 0; for (let i = 0; i < d.length; i++) { y += 0.35 * ((Math.random() * 2 - 1) - y); d[i] = y * Math.exp(-i / sr / 0.028); } }
    const cv = c.createConvolver(); cv.buffer = ir; const hum = c.createGain(); hum.gain.value = 0.22;
    this.bus = c.createGain(); this.bus.connect(comp); this.bus.connect(cv); cv.connect(hum); hum.connect(comp); comp.connect(this.sal); this.sal.connect(c.destination);
    const modal = (dur, modos, ruido, rd) => { const b = c.createBuffer(1, Math.ceil(sr * dur), sr), d = b.getChannelData(0); let m = 0; for (let i = 0; i < d.length; i++) { const t = i / sr; let v = ruido * (Math.random() * 2 - 1) * Math.exp(-t / rd); for (const [f, a, q] of modos) v += a * Math.sin(6.28318 * f * t) * Math.exp(-t / q); d[i] = v * Math.min(1, i / 6); m = Math.max(m, Math.abs(d[i])); } for (let i = 0; i < d.length; i++) d[i] /= m; return b; };
    this.b = {
      caida0: modal(0.09, [[1240, .35, .011], [2870, .8, .007], [4630, 1, .0052], [7150, .6, .0035], [9800, .3, .002]], 0.8, 0.0012),
      caida1: modal(0.09, [[1130, .4, .012], [2610, .85, .0075], [4320, 1, .0055], [6600, .55, .0036], [9100, .25, .002]], 0.8, 0.0012),
      desbloqueo: modal(0.05, [[3300, .7, .004], [5900, 1, .003], [8400, .7, .002]], 0.9, 0.0009),
      tope: modal(0.07, [[1650, .7, .008], [3500, 1, .005], [5200, .5, .003]], 0.5, 0.001),
      cuerno: modal(0.12, [[900, 1, .02], [2100, .8, .012], [3900, .6, .007]], 0.5, 0.002),
      trinquete: modal(0.12, [[620, .5, .016], [1480, 1, .013], [2730, .9, .009], [4400, .5, .005]], 1, 0.0025),
      pieza: modal(0.6, [[2093, 1, .10], [3340, .55, .075], [5620, .5, .05], [8110, .25, .03]], 0.35, 0.004),
      grave: modal(0.3, [[310, 1, .05], [740, .7, .035], [1520, .4, .02]], 0.5, 0.006),
    };
    // zumbido del tren desbocado: ruido filtrado a la frecuencia de paso de los dientes
    const n = c.createBuffer(1, sr, sr), nd = n.getChannelData(0); for (let i = 0; i < sr; i++) nd[i] = Math.random() * 2 - 1;
    const ns = c.createBufferSource(); ns.buffer = n; ns.loop = true; this.zf = c.createBiquadFilter(); this.zf.type = 'bandpass'; this.zf.Q.value = 5; this.zo = c.createOscillator(); this.zo.type = 'sawtooth'; const og = c.createGain(); og.gain.value = 0.10;
    this.zg = c.createGain(); this.zg.gain.value = 0; ns.connect(this.zf); this.zo.connect(og); og.connect(this.zf); this.zf.connect(this.zg); this.zg.connect(this.bus); ns.start(); this.zo.start();
  }
  poner(on) { this.on = on; if (on) this.arrancar(); if (this.ctx) this.sal.gain.setTargetAtTime(on ? 0.9 : 0, this.ctx.currentTime, 0.02); }
  toca(b, gan, cuando = 0, ritmo = 1, pan = 0) {
    if (!this.ctx || !this.on || this.ctx.state !== 'running' || gan < 0.004) return;
    const c = this.ctx, s = c.createBufferSource(), g = c.createGain(); s.buffer = this.b[b]; s.playbackRate.value = ritmo; g.gain.value = Math.min(1, gan);
    s.connect(g); if (c.createStereoPanner) { const p = c.createStereoPanner(); p.pan.value = pan; g.connect(p); p.connect(this.bus); } else g.connect(this.bus);
    s.start(c.currentTime + 0.012 + Math.max(0, cuando));
  }
  // la ganancia sale de la energía del choque simulado; a cámara lenta baja el tono, como una cinta frenada
  golpe(e, cuando, lento, cerca) {
    const r = lento < 1 ? Math.max(0.16, Math.pow(lento, 0.28)) : 1, v = 0.35 + 0.65 * cerca;
    if (e.tipo === 'caida') this.toca('caida' + (e.lado ? 1 : 0), Math.min(0.62, Math.sqrt(e.E / 9e-9) * 0.5) * v, cuando, r, -0.12);
    else if (e.tipo === 'desbloqueo') this.toca('desbloqueo', Math.min(0.4, Math.sqrt(e.E / 1.2e-9) * 0.2) * v, cuando, r, -0.15);
    else if (e.tipo === 'tope') this.toca('tope', Math.min(0.4, Math.sqrt(e.E / 8e-10) * 0.2) * v, cuando, r, -0.1);
    else if (e.tipo === 'cuerno') this.toca('cuerno', Math.min(0.9, Math.sqrt(e.E / 1e-6) * 0.6), cuando, r);
  }
  zumbido(hz) {
    if (!this.ctx) return; const t = this.ctx.currentTime, k = Math.min(1, hz / 3000);
    this.zg.gain.setTargetAtTime(hz > 25 ? 0.04 + 0.32 * k : 0, t, 0.05); const f = Math.max(60, Math.min(5200, hz * 0.5)); this.zf.frequency.setTargetAtTime(Math.max(300, f * 1.6), t, 0.04); this.zo.frequency.setTargetAtTime(f, t, 0.04);
  }
}
