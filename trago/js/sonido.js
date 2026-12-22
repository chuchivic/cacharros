// Todo el sonido se fabrica aquí, a partir de lo que pasa en el fluido. No hay grabaciones.
const az = (a, b) => a + Math.random() * (b - a), cl = (x, a, b) => x < a ? a : x > b ? b : x;
// tono: altura de las burbujas · cuerpo: peso del golpe · brillo: filtro del chapoteo · vivo: cuánto gorgotea
const VOZ = [{ tono: 1, cuerpo: 1, brillo: 1, vivo: 1 }, { tono: .92, cuerpo: 1, brillo: .8, vivo: .8, gas: 1 }, { tono: .34, cuerpo: .5, brillo: .16, vivo: .10 }, { tono: 1.5, cuerpo: 2.6, brillo: .55, vivo: .5, metal: 1 }, { tono: .28, cuerpo: 1.4, brillo: .10, vivo: .12, fuego: 1 }, { tono: .8, cuerpo: 1, brillo: .6, vivo: .8 }];
export class Sonido {
  constructor() { this.on = true; this.ti = []; this.voz = VOZ[0]; this.ult = 0; this.e = 0; this.gl = 0; this.voces = 0; }
  empezar() {
    if (this.ctx) { this.ctx.resume?.(); return; } const C = window.AudioContext || window.webkitAudioContext; if (!C) return; try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch { }
    const c = this.ctx = new C({ latencyHint: 'interactive' }), com = c.createDynamicsCompressor(); com.threshold.value = -14; com.ratio.value = 5; com.attack.value = .003; com.release.value = .16; this.sal = c.createGain(); this.sal.gain.value = this.on ? .9 : 0; this.sal.connect(com); com.connect(c.destination);
    // el vaso resuena un poco
    this.res = c.createBiquadFilter(); this.res.type = 'peaking'; this.res.frequency.value = 900; this.res.Q.value = 2.5; this.res.gain.value = 5; this.res.connect(this.sal);
    const n = c.sampleRate * 2, b = this.ruido = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0); let m = 0; for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; const b2 = this.marron = c.createBuffer(1, n, c.sampleRate), d2 = b2.getChannelData(0); for (let i = 0; i < n; i++) { m = (m + .02 * (Math.random() * 2 - 1)) / 1.02; d2[i] = m * 3.5; }
    const capa = (buf, tipo, f, q) => { const s = c.createBufferSource(); s.buffer = buf; s.loop = true; const fl = c.createBiquadFilter(); fl.type = tipo; fl.frequency.value = f; fl.Q.value = q; const g = c.createGain(); g.gain.value = 0; s.connect(fl); fl.connect(g); g.connect(this.res); s.start(0, Math.random()); return { fl, g }; };
    this.agua = capa(b, 'bandpass', 700, .7); this.cuerpo = capa(b2, 'lowpass', 170, .6); this.gas = capa(b, 'highpass', 6500, .5); this.caer = capa(b, 'bandpass', 900, 2.2); this.fuego = capa(b2, 'lowpass', 75, .8);
  }
  silenciar(on) { this.on = on; this.empezar(); if (this.ctx) this.sal.gain.setTargetAtTime(on ? .9 : 0, this.ctx.currentTime, .03); }
  nota(f0, f1, dur, vol, tipo = 'sine', x = .5, cuando = 0, sube = .6) {
    const c = this.ctx; if (!c || this.voces > 34 || vol < .002) return; const t = c.currentTime + cuando, o = c.createOscillator(), g = c.createGain(); o.type = tipo; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur * sube); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + Math.min(.004, dur * .2)); g.gain.exponentialRampToValueAtTime(.0004, t + dur); o.connect(g); let f = g; if (c.createStereoPanner) { f = c.createStereoPanner(); f.pan.value = cl((x - .5) * 1.4, -1, 1); g.connect(f); } f.connect(this.res); this.voces++; o.onended = () => { this.voces--; f.disconnect(); }; o.start(t); o.stop(t + dur + .02);
  }
  // Una burbuja suena a la frecuencia de Minnaert: cuanto más pequeña, más aguda. Y sube al llegar arriba.
  gota(mm, vol, x, cuando = 0) { const f = cl(3260 / mm, 90, 5200) * this.voz.tono; this.nota(f, f * az(1.15, 1.7), cl(.5 / Math.sqrt(f), .012, .09) * 1.8, vol, 'sine', x, cuando); }
  tilin(v, x, tam, cristal) { const a = cl(v / 60, .02, 1) ** 1.2 * .34, f = (cristal ? az(2350, 2900) : az(1500, 2050)) * (.14 / Math.max(.05, tam)) ** .55; for (const [k, g, d] of [[1, 1, .10], [2.32, .6, .075], [3.87, .4, .05], [5.6, .2, .03]]) this.nota(f * k * az(.985, 1.015), f * k * .997, d * (cristal ? 1.7 : 1), a * g, 'sine', x); this.chasca(a * .5, 5200, .012, x); }
  chasca(vol, f, dur, x = .5, cuando = 0) { const c = this.ctx; if (!c || this.voces > 34 || vol < .002) return; const t = c.currentTime + cuando, s = c.createBufferSource(); s.buffer = this.ruido; const b = c.createBiquadFilter(); b.type = 'bandpass'; b.frequency.value = f; b.Q.value = 1.1; const g = c.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0004, t + dur); s.connect(b); b.connect(g); g.connect(this.res); this.voces++; s.onended = () => { this.voces--; g.disconnect(); }; s.start(t, Math.random() * 1.8, dur + .02); }
  // ev: sucesos del fluido en este fotograma · nivel 0…1
  paso(ev, dt, L, nivel, hayEspuma) {
    const c = this.ctx; if (!c || !this.on) return; const z = this.voz = VOZ[L.tipo], t = c.currentTime, pon = (p, v, k = .03) => { if (v === v) p.setTargetAtTime(v, t, k); };
    const e = Math.sqrt(ev.energia || 0), sube = Math.max(0, e - this.e); this.e += (e - this.e) * Math.min(1, dt * (e > this.e ? 14 : 5)); const mov = cl((this.e - 4) / 42, 0, 1), gol = cl(ev.golpe / 1.1, 0, 1);
    pon(this.agua.g.gain, (mov ** 1.5 * .34 + gol * .20) * (.25 + .75 * z.brillo)); pon(this.agua.fl.frequency, 260 + (420 + 1500 * mov) * z.brillo); pon(this.cuerpo.g.gain, (mov * .5 + gol * .9) * z.cuerpo * .55); pon(this.cuerpo.fl.frequency, 110 + 160 * mov);
    let k = (ev.rompe * .22 + sube * .10 + mov * mov * 1.4) * z.vivo * dt * 60; while (k > Math.random()) { k--; this.gota(az(1.1, 6.5) * (1.25 - .5 * mov), az(.02, .11) * (.35 + mov), Math.random(), az(0, .03)); }
    if (z.metal && gol > .15 && Math.random() < .5) this.nota(az(3100, 4600), az(2900, 4300), .05, gol * .035, 'sine', Math.random());
    for (const h of ev.hielo.sort((a, b) => b.v - a.v).slice(0, 3)) { const k = Math.round(h.x * 6); if (t - (this.ti?.[k] || 0) < .05) continue; (this.ti ||= [])[k] = t; this.tilin(h.v, h.x, h.tam, h.cristal); }
    pon(this.gas.g.gain, z.gas ? cl(ev.burbujas / 40, 0, 1) * .05 + (nivel > .03 ? .0045 : 0) + (hayEspuma || 0) * .03 : 0, .12); if (z.gas && ev.burbujas && Math.random() < .35) this.chasca(az(.004, .016), az(5000, 9500), .006, Math.random());
    // llenar: el aire que queda en el vaso resuena como un tubo, cada vez más corto y más agudo
    if (ev.chorro) { const f = cl(34000 / (4 * 17 * (1.06 - nivel)), 380, 3600) * (z.brillo < .3 ? .4 : 1); pon(this.caer.fl.frequency, f); pon(this.caer.g.gain, .42 * (.2 + .8 * z.brillo)); if (Math.random() < .55 * z.vivo) this.gota(az(1.5, 6), az(.03, .10), .5); } else pon(this.caer.g.gain, 0, .04);
    // beber: glup
    if (ev.trago) { this.gl -= dt; if (this.gl <= 0) { this.gl = az(.30, .40) * (z.vivo < .2 ? 1.9 : 1); const f = az(165, 205) * (z.tono < .5 ? .75 : 1); this.nota(f, f * 2.5, .13, .5, 'sine', .5); this.nota(f * .52, f * .4, .16, .55, 'sine', .5, .09); this.nota(f * 1.9, f * 3.4, .07, .14, 'triangle', .5, .02); this.chasca(.07, 750, .06, .5, .01); } } else this.gl = Math.min(this.gl, .08);
    // lo derramado cae al suelo un instante después
    if (ev.derrame) { const q = cl(ev.derrame / 60, 0, 1); let k = .3 + q * 3; while (k > Math.random()) { k--; this.gota(az(1.4, 5), az(.03, .10) * (.5 + q), Math.random(), az(.16, .34)); this.chasca(.03 + .06 * q, az(900, 2600) * z.brillo + 200, .04, Math.random(), az(.16, .34)); } }
    if (z.fuego) { pon(this.fuego.g.gain, .28 + mov * .8, .1); let k = cl(ev.grieta * 26, 0, 2.2) + (Math.random() < dt * 1.4 ? 1 : 0); while (k > Math.random()) { k--; this.chasca(az(.03, .17), az(900, 4200), az(.008, .03), Math.random()); } } else pon(this.fuego.g.gain, 0, .1);
    if (ev.estela > 25) pon(this.agua.g.gain, .05 * cl(ev.estela / 80, 0, 1) * (.3 + z.brillo) + mov * .2);
  }
}
