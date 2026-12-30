// Todo calculado: la lluvia, el grifo que chirría, los azulejos, los quejidos, los dientes, el gorro que pita y la canción.
const { random, min, max } = Math;
export class Sonido {
  constructor() { this.on = true; }
  abre() {
    if (this.c) { if (this.c.state == 'suspended') this.c.resume(); return; } const C = window.AudioContext || window.webkitAudioContext; if (!C) return; const c = this.c = new C(); this.m = c.createGain(); this.m.gain.value = this.on ? .85 : 0; const k = c.createDynamicsCompressor(); k.threshold.value = -16; this.m.connect(k); k.connect(c.destination);
    const n = c.sampleRate * 2, b = this.ruido = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = random() * 2 - 1;
    const lazo = (tipo, f, q) => { const s = c.createBufferSource(), F = c.createBiquadFilter(), g = c.createGain(); s.buffer = b; s.loop = true; F.type = tipo; F.frequency.value = f; F.Q.value = q; g.gain.value = 0; s.connect(F).connect(g).connect(this.m); s.start(0, random()); return { g: g.gain, f: F.frequency }; }; this.lluvia = lazo('bandpass', 2600, .5); this.fondo = lazo('lowpass', 420, .4); this.vapor = lazo('highpass', 5200, .6);
    const o = c.createOscillator(), g = c.createGain(); o.frequency.value = 1900; g.gain.value = 0; o.connect(g).connect(this.m); o.start(); this.pito = { g: g.gain, f: o.frequency };
  }
  calla() { this.on = !this.on; if (this.c) this.m.gain.setTargetAtTime(this.on ? .85 : 0, this.c.currentTime, .03); return this.on; }
  // en cada cuadro: caudal, calor (0 a 1) y cuánto levanta el gorro
  sigue(caudal, calor, pita) { const c = this.c; if (!c) return; const T = c.currentTime; this.lluvia.g.setTargetAtTime(.075 * caudal, T, .2); this.fondo.g.setTargetAtTime(.1 * caudal, T, .2); this.vapor.g.setTargetAtTime(.05 * calor, T, .2); this.pito.g.setTargetAtTime(.045 * pita, T, .12); this.pito.f.setTargetAtTime(1500 + 900 * pita, T, .15); }
  tono(f0, f1, v, d, { cu = 0, sube = .003, tipo = 'sine' } = {}) { const c = this.c; if (!c) return; const T = c.currentTime + cu, o = c.createOscillator(), g = c.createGain(); o.type = tipo; o.frequency.setValueAtTime(f0, T); o.frequency.exponentialRampToValueAtTime(f1, T + d * .6); g.gain.setValueAtTime(0, T); g.gain.linearRampToValueAtTime(v, T + sube); g.gain.exponentialRampToValueAtTime(1e-4, T + d); o.connect(g).connect(this.m); o.start(T); o.stop(T + d + .05); }
  aire(tipo, f0, f1, q, v, d, { cu = 0, sube = .003 } = {}) { const c = this.c; if (!c) return; const T = c.currentTime + cu, s = c.createBufferSource(), F = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.ruido; s.loop = true; F.type = tipo; F.Q.value = q; F.frequency.setValueAtTime(f0, T); F.frequency.exponentialRampToValueAtTime(f1, T + d); g.gain.setValueAtTime(0, T); g.gain.linearRampToValueAtTime(v, T + sube); g.gain.exponentialRampToValueAtTime(1e-4, T + d); s.connect(F).connect(g).connect(this.m); s.start(T, random()); s.stop(T + d + .05); }
  // una garganta: diente de sierra por dos formantes. f son [segundo, tono]
  voz(f, v, d, [a, b] = [760, 1200], { cu = 0, tiembla = 5.5, hondo = .012 } = {}) { const c = this.c; if (!c) return; const T = c.currentTime + cu, o = c.createOscillator(), l = c.createOscillator(), lg = c.createGain(), g = c.createGain(); o.type = 'sawtooth'; f.forEach(([t, h], i) => i ? o.frequency.exponentialRampToValueAtTime(h, T + t) : o.frequency.setValueAtTime(h, T)); l.frequency.value = tiembla; lg.gain.value = f[0][1] * hondo; l.connect(lg).connect(o.frequency); g.gain.setValueAtTime(0, T); v *= 2.6; g.gain.linearRampToValueAtTime(v, T + .03); g.gain.setValueAtTime(v, T + max(.04, d - .08)); g.gain.linearRampToValueAtTime(0, T + d); for (const [F, k] of [[a, 1], [b, .55], [2600, .18]]) { const B = c.createBiquadFilter(), G = c.createGain(); B.type = 'bandpass'; B.frequency.value = F; B.Q.value = 7; G.gain.value = k; o.connect(B).connect(G).connect(g); } g.connect(this.m); o.start(T); l.start(T); o.stop(T + d + .05); l.stop(T + d + .05); }
  chirria(p) { this.tono(620 + p * 500, 700 + p * 520, .06, .06, { tipo: 'triangle', sube: .01 }); this.aire('bandpass', 3000, 2400, 3, .1, .03); }
  ay() { const k = .92 + random() * .16; this.voz([[0, 260 * k], [.1, 430 * k], [.42, 250 * k]], .5, .44, [820, 1500]); }
  brr() { this.voz([[0, 150], [.6, 128]], .34, .62, [420, 1000], { tiembla: 23, hondo: .22 }); }
  dientes() { this.aire('bandpass', 3400, 3000, 3, .5, .022); }
  suelta() { this.aire('bandpass', 1900 + random() * 900, 1500, 2, .4, .06); this.tono(880 + random() * 500, 800, .04, .09); }
  rompe() { const f = 1300 + random() * 1700; this.tono(f, f * .97, .13, .16, { sube: .001 }); this.tono(f * 1.52, f * 1.5, .07, .11, { sube: .001 }); this.aire('highpass', 2600, 3200, .8, .22, .05); }
  // «La donna è mobile», de Verdi (1851): lo que canta cualquiera en la ducha
  canta() { const n = [[4, 1], [4, 1], [4, 1], [7, 1.5], [5, .5], [2, 2], [2, 1], [2, 1], [2, 1], [5, 1.5], [4, .5], [0, 2]]; let t = 0; const b = .23, vo = [[760, 1150], [480, 900], [720, 1200]]; n.forEach(([s, d], i) => { const f = 196 * 2 ** (s / 12); this.voz([[0, f * .97], [.05, f]], .3, d * b * .94, vo[i % 3], { cu: t, hondo: .02 }); t += d * b; }); return t; }
  premio() { [0, 4, 7, 12].forEach((s, i) => { const f = 523 * 2 ** (s / 12); this.tono(f, f, .1, .6, { cu: i * .09, tipo: 'triangle' }); }); }
  cadena() { this.tono(240, 150, .2, .09); this.aire('bandpass', 1400, 1100, 3, .2, .05, { cu: .05 }); this.aire('lowpass', 1500, 260, .8, .55, 3.4, { cu: .16, sube: .25 }); this.tono(90, 60, .16, 2.4, { cu: .3, sube: .4 }); }
}
