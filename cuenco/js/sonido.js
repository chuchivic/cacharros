// Todo el sonido se fabrica aquí a partir de lo que hace el agua. No hay grabaciones. Las burbujas vienen de Trago.
import { clamp } from './util.js';
const az = (a, b) => a + Math.random() * (b - a);
export class Sonido {
  constructor() { this.on = true; this.voces = 0; this.f = { choque: 0, derrame: 0, ml: 0, caidas: 0, cae: 0, vm: 0 }; }
  empezar() {      // dentro de un toque
    if (this.ctx) { if (this.on) this.ctx.resume?.(); return; } const C = window.AudioContext || window.webkitAudioContext; if (!C) return; try { if (navigator.audioSession) navigator.audioSession.type = 'ambient'; } catch {}
    const c = this.ctx = new C({ latencyHint: 'interactive' }), com = c.createDynamicsCompressor(); com.threshold.value = -16; com.ratio.value = 4; com.attack.value = .004; com.release.value = .18;
    this.sal = c.createGain(); this.sal.gain.value = this.on ? .8 : 0; this.sal.connect(com); com.connect(c.destination); this.com = com;
    const n = c.sampleRate * 2, b = this.ruido = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0), b2 = c.createBuffer(1, n, c.sampleRate), d2 = b2.getChannelData(0); let m = 0; for (let i = 0; i < n; i++) { d[i] = Math.random() * 2 - 1; m = (m + .02 * d[i]) / 1.02; d2[i] = m * 3.5; }
    const capa = (buf, tipo, f, q) => { const s = c.createBufferSource(), fl = c.createBiquadFilter(), g = c.createGain(); s.buffer = buf; s.loop = true; fl.type = tipo; fl.frequency.value = f; fl.Q.value = q; g.gain.value = 0; s.connect(fl); fl.connect(g); g.connect(this.sal); s.start(0, Math.random()); return { f: fl.frequency, g: g.gain }; };
    this.chorro = capa(b, 'bandpass', 1500, .6); this.cuerpo = capa(b2, 'lowpass', 420, .5); this.lluvia = capa(b, 'highpass', 4200, .4); this.mueve = capa(b, 'bandpass', 700, .9);
  }
  poner(on) { this.on = on; if (on) this.empezar(); if (this.ctx) { this.sal.gain.setTargetAtTime(on ? .8 : 0, this.ctx.currentTime, .04); } }
  salida() { if (!this.ctx) return null; if (!this.des) { this.des = this.ctx.createMediaStreamDestination(); this.com.connect(this.des); } return this.des.stream; }
  // Una burbuja suena a la frecuencia de Minnaert (cuanto más pequeña, más aguda) y sube al llegar arriba
  gota(mm, vol, cuando = 0) {
    const c = this.ctx; if (!c || !this.on || this.voces > 26 || vol < .002) return; const f = clamp(3260 / mm, 160, 4800), dur = clamp(.9 / Math.sqrt(f), .018, .13), t = c.currentTime + cuando, o = c.createOscillator(), g = c.createGain(); o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * az(1.15, 1.75), t + dur * .7);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .003); g.gain.exponentialRampToValueAtTime(.0004, t + dur); o.connect(g); g.connect(this.sal); this.voces++; o.onended = () => { this.voces--; g.disconnect(); }; o.start(t); o.stop(t + dur + .02);
  }
  chas(vol, f, dur, cuando = 0) {
    const c = this.ctx; if (!c || !this.on || this.voces > 26 || vol < .003) return; const t = c.currentTime + cuando, s = c.createBufferSource(), b = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.ruido; b.type = 'bandpass'; b.Q.value = .8; b.frequency.setValueAtTime(f, t); b.frequency.exponentialRampToValueAtTime(f * .45, t + dur);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .006); g.gain.exponentialRampToValueAtTime(.0004, t + dur); s.connect(b); b.connect(g); g.connect(this.sal); this.voces++; s.onended = () => { this.voces--; g.disconnect(); }; s.start(t, Math.random()); s.stop(t + dur + .02);
  }
  // caudal en ml/s, ml en la mano, vm = velocidad de la mano (cm/s), caidas = gotas descolgadas hasta ahora, cae = > 0 mientras cae la gota gigante
  paso(dt, { caudal, fuente, ml, vm, caidas, cae, hay }) {
    const c = this.ctx, F = this.f; if (!c || c.state !== 'running') { F.caidas = caidas; return; } const t = c.currentTime, pon = (p, v, k = .05) => p.setTargetAtTime(v, t, k), q = hay && fuente !== 3 ? clamp(caudal / 95, 0, 1.4) : 0, dm = (ml - F.ml) / Math.max(dt, .008); F.ml = ml;
    F.choque += (q - F.choque) * Math.min(1, dt * 7); const x = F.choque, charco = clamp(ml / 25, 0, 1); F.derrame += (clamp((q * 95 - dm) / 80, 0, 1.2) * (ml > 1 || q ? 1 : 0) - F.derrame) * Math.min(1, dt * 4); if (ml < .5 && !q) F.derrame *= .9;
    const ll = fuente === 1; pon(this.chorro.g, x ** .7 * (ll ? .03 : .11)); pon(this.chorro.f, 2100 - 900 * charco); pon(this.cuerpo.g, x * (.25 + .75 * charco) * (fuente === 2 ? .5 : .28)); pon(this.lluvia.g, ll ? x ** .6 * .07 : 0);
    const agita = clamp((vm - 35) / 160, 0, 1) * clamp(ml / 6, 0, 1); pon(this.mueve.g, agita * .22); pon(this.mueve.f, 500 + 900 * agita); if (agita > .5 && F.vm <= .5) this.chas(.12 + .25 * agita, 1800, .28); F.vm = agita;
    let k = dt * (x * (ll ? 26 : 20) * (.4 + .6 * charco) + agita * 30); while (k > Math.random()) { k--; this.gota(az(1.2, 6) * (.8 + .7 * charco), az(.02, .08), az(0, .03)); }
    k = dt * F.derrame * 9; while (k > Math.random()) { k--; const v = az(.02, .055); this.gota(az(1.4, 4), v, az(.2, .3)); this.chas(v * .5, az(2200, 4200), .03, .2); }      // lo que se derrama llega al suelo un poco después
    for (; F.caidas < caidas; F.caidas++) { this.gota(az(1.6, 2.6), .12, .28); this.gota(az(3, 4.5), .05, .31); }
    if (F.cae > 0 && cae <= 0) { this.chas(.4, 1100, .5); for (let i = 0; i < 14; i++) this.gota(az(2, 14), az(.05, .16), i * .022 + az(0, .03)); } F.cae = cae;
  }
}
