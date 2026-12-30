// Todo calculado: el aceite que chisporrotea, la loza, los golpes de la tortilla según dónde caiga, el plato roto, el perro y la alarma del humo.
const { random, min, max } = Math;
export class Sonido {
  constructor() { this.on = true; this.chis = 0; }
  abre() {
    if (this.c) { if (this.c.state == 'suspended') this.c.resume(); return; } const C = window.AudioContext || window.webkitAudioContext; if (!C) return; const c = this.c = new C(); this.m = c.createGain(); this.m.gain.value = this.on ? .85 : 0; const k = c.createDynamicsCompressor(); k.threshold.value = -16; this.m.connect(k); k.connect(c.destination);
    const n = c.sampleRate * 2, b = this.ruido = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = random() * 2 - 1;
    const lazo = (tipo, f, q) => { const s = c.createBufferSource(), F = c.createBiquadFilter(), g = c.createGain(); s.buffer = b; s.loop = true; F.type = tipo; F.frequency.value = f; F.Q.value = q; g.gain.value = 0; s.connect(F).connect(g).connect(this.m); s.start(0, random()); return { g: g.gain, f: F.frequency }; };
    this.fritura = lazo('highpass', 3200, .7); this.viento = lazo('bandpass', 380, 1.2); this.llama = lazo('lowpass', 260, .8);
  }
  calla() { this.on = !this.on; if (this.c) this.m.gain.setTargetAtTime(this.on ? .85 : 0, this.c.currentTime, .03); return this.on; }
  tono(f0, f1, v, d, { cu = 0, sube = .003, tipo = 'sine' } = {}) { const c = this.c; if (!c) return; const T = c.currentTime + cu, o = c.createOscillator(), g = c.createGain(); o.type = tipo; o.frequency.setValueAtTime(f0, T); o.frequency.exponentialRampToValueAtTime(f1, T + d * .6); g.gain.setValueAtTime(0, T); g.gain.linearRampToValueAtTime(v, T + sube); g.gain.exponentialRampToValueAtTime(1e-4, T + d); o.connect(g).connect(this.m); o.start(T); o.stop(T + d + .05); }
  aire(tipo, f0, f1, q, v, d, { cu = 0, sube = .003 } = {}) { const c = this.c; if (!c) return; const T = c.currentTime + cu, s = c.createBufferSource(), F = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.ruido; F.type = tipo; F.Q.value = q; F.frequency.setValueAtTime(f0, T); F.frequency.exponentialRampToValueAtTime(f1, T + d); g.gain.setValueAtTime(0, T); g.gain.linearRampToValueAtTime(v, T + sube); g.gain.exponentialRampToValueAtTime(1e-4, T + d); s.connect(F).connect(g).connect(this.m); s.start(T, random() * 1.5); s.stop(T + d + .05); }
  // cada cuadro: calor del aceite (0 a 1, más si la tortilla está dentro), lo rápido que gira la muñeca y si arde
  sigue(dt, calor, giro, arde) {
    const c = this.c; if (!c) return; const T = c.currentTime; this.chis = max(0, this.chis - dt * .8); const k = min(1, calor + this.chis);
    this.fritura.g.setTargetAtTime(.05 * k, T, .08); this.viento.g.setTargetAtTime(min(.35, giro * .018), T, .03); this.viento.f.setTargetAtTime(300 + giro * 25, T, .03); this.llama.g.setTargetAtTime(.5 * arde, T, .2);
    // el chisporroteo: estallidos sueltos, más seguidos cuanto más calor
    let n = k * dt * (26 + 30 * arde); while (random() < n) { n--; const f = 2200 + random() * 5000; this.aire('bandpass', f, f * .8, 2 + random() * 3, (.04 + random() * .1) * k, .008 + random() * .02, { cu: random() * dt, sube: .001 }); }
  }
  sisea(f = 1) { this.chis = min(1.6, this.chis + f); this.aire('highpass', 2000, 4500, .6, .22 * f, .7, { sube: .02 }); }
  // la loza contra la sartén y contra la piedra
  clac() { this.tono(2350, 2300, .1, .25, { sube: .001 }); this.tono(3460, 3400, .05, .18, { sube: .001 }); this.aire('bandpass', 1800, 1200, 2, .25, .03); this.tono(240, 160, .2, .05); }
  posa() { this.tono(1900, 1850, .06, .12, { sube: .001 }); this.aire('bandpass', 1000, 600, 1.5, .25, .05); this.tono(180, 110, .25, .07); }
  // la tortilla cae en algo: f es lo rápido que llega, m lo que pesa lo que llega
  golpe(en, f, m) {
    const v = min(1, (.2 + f * .25) * min(1.4, .4 + m * 3));
    if (en == 'plato') { this.tono(170, 70, .6 * v, .12); this.aire('lowpass', 900, 200, 1, .4 * v, .09); this.tono(2300, 2250, .03 * v, .15, { sube: .001 }); }
    else if (en == 'sarten') { this.tono(130, 60, .7 * v, .14); this.aire('lowpass', 700, 180, 1, .5 * v, .1); this.sisea(.5 + v); }
    else if (en == 'suelo') { this.plof(v * 1.2); }
    else if (en == 'encimera') { this.plof(v); this.tono(400, 200, .15 * v, .04); }
    else if (en == 'campana') { this.plof(v * .8); this.tono(620, 600, .2 * v, .5); this.tono(1340, 1320, .1 * v, .4); }
    else if (en == 'techo') { this.plof(v * .9); }
    else if (en == 'nevera') { this.plof(v); this.tono(190, 120, .35 * v, .3); this.tono(760, 740, .06 * v, .5); }
    else if (en == 'loza') { this.tono(2100, 2000, .12 * v, .2, { sube: .001 }); this.tono(300, 180, .25 * v, .05); }
  }
  plof(v) { this.tono(160, 45, .8 * v, .2); this.aire('lowpass', 1100, 150, 1.2, .7 * v, .16); this.aire('bandpass', 500, 1700, 5, .3 * v, .14, { cu: .03, sube: .03 }); }
  rompe(f) { const v = min(1, .5 + f * .1); this.tono(260, 140, .4 * v, .06); for (let k = 0; k < 14; k++) { const fr = 2500 + random() * 6000; this.aire('bandpass', fr, fr * .9, 6, v * (.1 + random() * .25), .02 + random() * .1, { cu: k * .018 + random() * .03, sube: .001 }); this.tono(fr * .7, fr * .69, .03 * v, .15, { cu: k * .02 }); } }
  // el plato se va de la mano
  escapa() { this.aire('bandpass', 900, 2600, 1.5, .18, .16, { sube: .02 }); }
  // el perro: un ladrido, y luego a masticar
  guau(cu = 0) { for (const [d, f] of [[0, 1], [.24, 1.08]]) { this.tono(520 * f, 330 * f, .28, .14, { cu: cu + d, sube: .01, tipo: 'sawtooth' }); this.aire('bandpass', 1200 * f, 700, 3, .25, .12, { cu: cu + d, sube: .01 }); } }
  nam() { for (let k = 0; k < 5; k++) { this.aire('lowpass', 700, 250, 1.5, .28, .07, { cu: .12 + k * .19 }); this.tono(140, 90, .18, .06, { cu: .12 + k * .19 }); } this.tono(900, 1300, .06, .35, { cu: 1.1, sube: .05, tipo: 'triangle' }); }
  // ya está dentro y entera
  premio() { [0, 4, 7, 12].forEach((s, i) => { const f = 523 * 2 ** (s / 12); this.tono(f, f, .1, .5, { cu: .25 + i * .08, tipo: 'triangle' }); }); }
  // la alarma del humo, que siempre salta tarde
  alarma() { for (let k = 0; k < 9; k++) this.tono(3150, 3150, .1, .16, { cu: .4 + k * .26, sube: .005, tipo: 'square' }); }
  gota() { const f = 3000 + random() * 3000; this.aire('bandpass', f, f, 3, .05, .03, { sube: .001 }); }
}
