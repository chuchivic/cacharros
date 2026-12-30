// Todo calculado: las cigarras de la siesta, los grillos de la noche, la corriente del zaguán, el gorgoteo al llenarlo, el chorro y los tragos.
const { random, min, max, exp } = Math;
export class Sonido {
  constructor() { this.on = true; this.tCig = 0; this.tGri = 0; this.tGlu = 0; }
  abre() {
    if (this.c) { if (this.c.state == 'suspended') this.c.resume(); return; } const C = window.AudioContext || window.webkitAudioContext; if (!C) return; const c = this.c = new C(); this.m = c.createGain(); this.m.gain.value = this.on ? .85 : 0; const k = c.createDynamicsCompressor(); k.threshold.value = -16; this.m.connect(k); k.connect(c.destination);
    const n = c.sampleRate * 2, b = this.ruido = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = random() * 2 - 1;
    const lazo = (tipo, f, q) => { const s = c.createBufferSource(), F = c.createBiquadFilter(), g = c.createGain(); s.buffer = b; s.loop = true; F.type = tipo; F.frequency.value = f; F.Q.value = q; g.gain.value = 0; s.connect(F).connect(g).connect(this.m); s.start(0, random() * 2); return { g: g.gain, f: F.frequency }; };
    this.viento = lazo('lowpass', 380, .6); this.chorro = lazo('bandpass', 1300, .9); this.aire = lazo('bandpass', 700, .5);
    // cigarras: ruido agudo cortado a golpes muy rápidos (el timbal), que crece y se apaga a oleadas
    const s = c.createBufferSource(), F = c.createBiquadFilter(), F2 = c.createBiquadFilter(), am = c.createGain(), g = c.createGain(), o = c.createOscillator(), og = c.createGain();
    s.buffer = b; s.loop = true; F.type = 'bandpass'; F.frequency.value = 5200; F.Q.value = 3; F2.type = 'peaking'; F2.frequency.value = 7400; F2.gain.value = 8; F2.Q.value = 4;
    o.type = 'square'; o.frequency.value = 230; og.gain.value = .5; am.gain.value = .5; o.connect(og).connect(am.gain); s.connect(F).connect(F2).connect(am).connect(g).connect(this.m); g.gain.value = 0; s.start(); o.start(); this.cig = { g: g.gain, o: o.frequency };
  }
  calla() { this.on = !this.on; if (this.c) this.m.gain.setTargetAtTime(this.on ? .85 : 0, this.c.currentTime, .03); return this.on; }
  tono(f0, f1, v, d, { cu = 0, sube = .003, tipo = 'sine' } = {}) { const c = this.c; if (!c) return; const T = c.currentTime + cu, o = c.createOscillator(), g = c.createGain(); o.type = tipo; o.frequency.setValueAtTime(f0, T); o.frequency.exponentialRampToValueAtTime(f1, T + d * .7); g.gain.setValueAtTime(0, T); g.gain.linearRampToValueAtTime(v, T + sube); g.gain.exponentialRampToValueAtTime(1e-4, T + d); o.connect(g).connect(this.m); o.start(T); o.stop(T + d + .05); }
  ruidito(tipo, f0, f1, q, v, d, { cu = 0, sube = .003 } = {}) { const c = this.c; if (!c) return; const T = c.currentTime + cu, s = c.createBufferSource(), F = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.ruido; s.loop = true; F.type = tipo; F.Q.value = q; F.frequency.setValueAtTime(f0, T); F.frequency.exponentialRampToValueAtTime(f1, T + d); g.gain.setValueAtTime(0, T); g.gain.linearRampToValueAtTime(v, T + sube); g.gain.exponentialRampToValueAtTime(1e-4, T + d); s.connect(F).connect(g).connect(this.m); s.start(T, random()); s.stop(T + d + .05); }
  // En cada cuadro. calor: 0 a 1 (las cigarras cantan más cuanto más aprieta); noche: 0 a 1; corriente: 0 a 1; echa: llenando (0 a 1, lo lleno que va); bebe: chorro saliendo
  sigue(dt, { calor, noche, corriente, echa, lleno, bebe, sur }) {
    const c = this.c; if (!c) return; const T = c.currentTime;
    // las cigarras van a oleadas de unos segundos; en Bilbao casi no hay
    this.tCig += dt; const ola = .55 + .45 * Math.sin(this.tCig * .7) * Math.sin(this.tCig * .23 + 1), cig = (1 - noche) * calor * (sur ? 1 : .18);
    this.cig.g.setTargetAtTime(.05 * cig * ola, T, .3); this.cig.o.setTargetAtTime(200 + calor * 60, T, .5);
    this.viento.g.setTargetAtTime(.16 * corriente, T, .4); this.viento.f.setTargetAtTime(300 + 260 * corriente * (.8 + .4 * random()), T, .3); this.aire.g.setTargetAtTime(.012 + .02 * corriente, T, .5);
    this.chorro.g.setTargetAtTime(bebe ? .2 : echa ? .1 : 0, T, .05); this.chorro.f.setTargetAtTime(echa ? 600 + lleno * 900 : 1500 + random() * 300, T, .05);
    // los grillos: tres chirridos cada tanto
    if (noche > .6) { this.tGri -= dt; if (this.tGri < 0) { this.tGri = .7 + random() * .5; for (let i = 0; i < 3; i++) this.tono(4300, 4250, .025 * noche, .045, { cu: i * .07, tipo: 'triangle' }); } }
    // el gorgoteo: el aire que sale a borbotones mientras entra el agua; más agudo cuanto más lleno, porque queda menos hueco
    if (echa) { this.tGlu -= dt; if (this.tGlu < 0) { this.tGlu = .09 + random() * .12; const f = 160 + lleno * lleno * 520 + random() * 60; this.tono(f, f * 1.7, .22, .09, { sube: .008 }); } }
    if (bebe) { this.tGlu -= dt; if (this.tGlu < 0) { this.tGlu = .42 + random() * .15; this.trago(); } }
  }
  trago() { this.tono(150, 80, .32, .13, { sube: .02 }); this.ruidito('lowpass', 500, 180, .8, .18, .1, { cu: .03 }); }
  coge() { this.tono(240, 170, .2, .07); this.ruidito('bandpass', 1400, 900, 2, .12, .05); }
  posa() { this.tono(180, 110, .3, .09); this.ruidito('bandpass', 900, 500, 1.4, .25, .07); }
  puerta(abre) { this.ruidito('bandpass', abre ? 600 : 900, abre ? 1300 : 500, 6, .18, .45, { sube: .1 }); if (!abre) this.tono(120, 70, .5, .14, { cu: .32 }); }
  ciudad() { this.ruidito('bandpass', 3000, 700, 1, .25, .7, { sube: .2 }); }
  gota() { this.tono(1900 + random() * 900, 2600, .025, .05); }
  bien() { [0, 4, 7].forEach((s, i) => { const f = 660 * 2 ** (s / 12); this.tono(f, f, .08, .5, { cu: i * .08, tipo: 'triangle' }); }); }
}
