// El líquido suena: todo sintetizado aquí, sin muestras.
export class Sonido {
  constructor(ctx) {
    this.c = ctx; const g = this.sal = ctx.createGain(); g.gain.value = 0;
    const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 5; comp.attack.value = .002; comp.release.value = .18;
    g.connect(comp).connect(ctx.destination);
    const N = ctx.sampleRate * 3, b = this.pardo = ctx.createBuffer(1, N, ctx.sampleRate), d = b.getChannelData(0); let y = 0;
    for (let i = 0; i < N; i++) { y = y * .985 + (Math.random() * 2 - 1) * .12; d[i] = y; } for (let i = 0; i < 4000; i++) { const k = i / 4000; d[N - 4000 + i] = d[N - 4000 + i] * (1 - k) + d[i] * k; }
    const w = this.blanco = ctx.createBuffer(1, ctx.sampleRate >> 2, ctx.sampleRate), e = w.getChannelData(0); for (let i = 0; i < e.length; i++) e[i] = Math.random() * 2 - 1;
    // sala pequeña
    const ir = ctx.createBuffer(2, ctx.sampleRate * .9, ctx.sampleRate); for (let k = 0; k < 2; k++) { const a = ir.getChannelData(k); for (let i = 0; i < a.length; i++) a[i] = (Math.random() * 2 - 1) * Math.exp(-i / ctx.sampleRate * 9) * .5; }
    this.rev = ctx.createConvolver(); this.rev.buffer = ir; const rg = ctx.createGain(); rg.gain.value = .22; this.rev.connect(rg).connect(g);
    // cuerpo viscoso: ruido grave por un filtro resonante que sigue al movimiento
    const s = ctx.createBufferSource(); s.buffer = b; s.loop = true; this.f1 = ctx.createBiquadFilter(); this.f1.type = 'lowpass'; this.f1.frequency.value = 90; this.f1.Q.value = 5; this.g1 = ctx.createGain(); this.g1.gain.value = 0; s.connect(this.f1).connect(this.g1).connect(g); s.start();
    this.f2 = ctx.createBiquadFilter(); this.f2.type = 'bandpass'; this.f2.frequency.value = 300; this.f2.Q.value = 7; this.g2 = ctx.createGain(); this.g2.gain.value = 0; s.connect(this.f2).connect(this.g2).connect(g); this.g2.connect(this.rev);
    // zumbido del campo
    this.gz = ctx.createGain(); this.gz.gain.value = 0; const lp = this.lz = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 130; this.gz.connect(lp).connect(g);
    this.osc = [41, 41.6, 82.4].map((f, i) => { const o = ctx.createOscillator(); o.type = i === 2 ? 'triangle' : 'sawtooth'; o.frequency.value = f; const q = ctx.createGain(); q.gain.value = [.5, .5, .22][i]; o.connect(q).connect(this.gz); o.start(); return o; });
    this.e = 0; this.ult = 0;
  }
  activa(v) { this.on = v; this.sal.gain.setTargetAtTime(v ? .9 : 0, this.c.currentTime, .12); }
  // Chasquido de una púa al nacer: golpe seco + burbuja que se cierra
  chasca(x, h, cuando, fuerte) {
    const c = this.c, t = c.currentTime + cuando, s = c.createBufferSource(); s.buffer = this.blanco; s.playbackRate.value = .8 + Math.random() * .6;
    const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 700 + 2600 * Math.random() ** 1.6; f.Q.value = 9; const g = c.createGain(), d = .006 + Math.random() * .014; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(1.5 * fuerte, t + .0012); g.gain.exponentialRampToValueAtTime(1e-4, t + d + .02);
    const p = c.createStereoPanner(); p.pan.value = (x - .5) * 1.3; s.connect(f).connect(g).connect(p); p.connect(this.sal); p.connect(this.rev); s.start(t, Math.random() * .1, .06);
    const o = c.createOscillator(), q = c.createGain(), f0 = 210 - Math.min(110, h * 9) + Math.random() * 50; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f0 * 2.1, t + .045); q.gain.setValueAtTime(0, t); q.gain.linearRampToValueAtTime(.16 * fuerte, t + .004); q.gain.exponentialRampToValueAtTime(1e-4, t + .07); o.connect(q).connect(p); o.start(t); o.stop(t + .08);
  }
  golpe(k) { const c = this.c, t = c.currentTime, o = c.createOscillator(), g = c.createGain(); o.frequency.setValueAtTime(120, t); o.frequency.exponentialRampToValueAtTime(46, t + .12); g.gain.setValueAtTime(.5 * k, t); g.gain.exponentialRampToValueAtTime(1e-4, t + .2); o.connect(g).connect(this.sal); o.start(t); o.stop(t + .22); }
  sigue(m, campo) {
    if (!this.on) return; const t = this.c.currentTime, v = Math.min(1, m.energia / 1.6); this.e += (v - this.e) * .25; const e = this.e;
    this.g1.gain.setTargetAtTime(.25 + 1.6 * e, t, .05); this.f1.frequency.setTargetAtTime(70 + 330 * e, t, .06);
    this.g2.gain.setTargetAtTime(1.1 * e * e, t, .05); this.f2.frequency.setTargetAtTime(210 + 620 * e + 60 * Math.sin(t * 5.3), t, .05);
    this.gz.gain.setTargetAtTime(.05 + .16 * campo, t, .08); this.lz.frequency.setTargetAtTime(80 + 260 * campo, t, .08); this.osc[1].detune.setTargetAtTime(18 + 60 * campo, t, .1);
    const n = Math.min(9, m.nac.length / 3); for (let i = 0; i < n; i++) this.chasca(m.nac[i * 3], m.nac[i * 3 + 2], .002 + Math.random() * .03, .75 / Math.sqrt(n));
    if (m.golpes) this.golpe(Math.min(1, m.golpes * .5));
  }
}
