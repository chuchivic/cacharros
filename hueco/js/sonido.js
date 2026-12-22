// Todo el sonido se genera aquí, sin archivos. Quien escucha está donde tus ojos: al asomarte cambian el lado,
// la distancia y el color del sonido, y el escondite de cada mundo se oye mejor cuanto más te acercas a verlo.
const lim = (x, a, b) => Math.min(b, Math.max(a, x)), paso = (a, b, x) => { x = lim((x-a)/(b-a), 0, 1); return x*x*(3-2*x); }, R = Math.random;
const nota = n => 440 * Math.pow(2, (n - 69) / 12);

export class Sonido {
  constructor() { this.mudo = false; this.fu = {}; }
  abrir() {
    if (this.ac) return; const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    try { const ac = this.ac = new AC({ latencyHint: 'interactive' }); ac.resume();
      this.sal = ac.createGain(); this.sal.gain.value = 0; const comp = ac.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 5; this.sal.connect(comp).connect(ac.destination); this.sal.gain.linearRampToValueAtTime(.85, ac.currentTime + 1.5);
      // lo de dentro pasa por un filtro: de lejos suena a caja cerrada; al asomarte se abre
      this.boca = ac.createBiquadFilter(); this.boca.type = 'lowpass'; this.boca.frequency.value = 2500; this.boca.connect(this.sal);
      const n = ac.sampleRate * 3, b = this.ruido = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0); let l = 0; for (let i = 0; i < n; i++) { const w = R()*2 - 1; l = .97*l + .03*w; d[i] = w*.35 + l*3; }
      if (this.pend) this.mundo(...this.pend);
    } catch (e) { this.ac = null; console.warn('Hueco: sin sonido', e); }
  }
  pausar() { this.ac?.suspend?.().catch?.(() => {}); } reanudar() { this.ac?.resume?.().catch?.(() => {}); }
  alternar() { this.mudo = !this.mudo; if (this.ac) { this.ac.resume(); this.sal.gain.setTargetAtTime(this.mudo ? 0 : .85, this.ac.currentTime, .08); } return !this.mudo; }

  #ir(seg, brillo, caida) { const ac = this.ac, n = Math.floor(ac.sampleRate*seg), b = ac.createBuffer(2, n, ac.sampleRate); for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); let l = 0; for (let i = 0; i < n; i++) { const k = i/n; l += (R()*2 - 1 - l) * (brillo*(1 - k*.8)); d[i] = l * Math.pow(1 - k, caida); } } return b; }
  // Cambia el decorado sonoro: se funde el anterior y se levanta el nuevo
  mundo(id, fuentes) {
    this.pend = [id, fuentes]; const ac = this.ac; if (!ac) return; const t = ac.currentTime;
    if (this.esc) { const v = this.esc; v.bus.gain.cancelScheduledValues(t); v.bus.gain.setTargetAtTime(0, t, .15); clearInterval(v.reloj); setTimeout(() => { v.vivos.forEach(o => { try { o.stop(); } catch {} }); v.bus.disconnect(); v.rev.disconnect(); }, 900); }
    const e = this.esc = { id, bus: ac.createGain(), rev: ac.createConvolver(), vivos: [], p: {}, fuentes, m: {}, paso: 0 }; e.bus.gain.value = 0; e.bus.gain.setTargetAtTime(1, t + .1, .5); e.bus.connect(this.boca);
    const [seg, br, ca, hum] = { caja: [.5, .5, 3, .35], teatrillo: [1.1, .35, 3, .3], acuario: [2.2, .10, 2.4, .9], pozo: [5, .22, 2.2, 1.2] }[id]; e.rev.buffer = this.#ir(seg, br, ca); const h = ac.createGain(); h.gain.value = hum; e.rev.connect(h).connect(e.bus);
    for (const k in fuentes) { const q = e.p[k] = ac.createPanner(); q.panningModel = 'equalpower'; q.distanceModel = 'inverse'; q.refDistance = 22; q.rolloffFactor = 1.4; const g = ac.createGain(); if (k === 'secreto') { g.gain.value = 0; e.sec = g; } q.connect(g); g.connect(e.bus); g.connect(e.rev); }
    this['_' + id](e); e.reloj = setInterval(() => { if (ac.state === 'running' && !document.hidden) this['_' + id + 'Pulso']?.(e); }, 120);
  }
  #osc(e, tipo, f, g, a, det = 0) { const o = this.ac.createOscillator(), q = this.ac.createGain(); o.type = tipo; o.frequency.value = f; o.detune.value = det; q.gain.value = g; o.connect(q).connect(a); o.start(); e.vivos.push(o); return { o, g: q.gain, f: o.frequency }; }
  #aire(e, tipo, f, Q, g, a) { const s = this.ac.createBufferSource(), b = this.ac.createBiquadFilter(), q = this.ac.createGain(); s.buffer = this.ruido; s.loop = true; s.playbackRate.value = .9 + R()*.2; b.type = tipo; b.frequency.value = f; b.Q.value = Q; q.gain.value = g; s.connect(b).connect(q).connect(a); s.start(0, R()*2); e.vivos.push(s); return { f: b.frequency, g: q.gain, q: b.Q }; }
  #lfo(e, f, amp, par) { const o = this.ac.createOscillator(), a = this.ac.createGain(); o.frequency.value = f; a.gain.value = amp; o.connect(a).connect(par); o.start(); e.vivos.push(o); }

  // sonidos sueltos
  #golpe(a, f, dur, vol, { tipo = 'sine', cae = 1, t = 0, at = .003 } = {}) { const ac = this.ac, o = ac.createOscillator(), g = ac.createGain(), t0 = ac.currentTime + t; o.type = tipo; o.frequency.setValueAtTime(f, t0); if (cae !== 1) o.frequency.exponentialRampToValueAtTime(Math.max(20, f*cae), t0 + dur*.8); g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(vol, t0 + at); g.gain.exponentialRampToValueAtTime(.0001, t0 + dur); o.connect(g).connect(a); o.start(t0); o.stop(t0 + dur + .05); o.onended = () => g.disconnect(); }
  #soplo(a, f0, f1, dur, vol, { tipo = 'bandpass', Q = 1, t = 0, at = .01 } = {}) { const ac = this.ac, s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(), t0 = ac.currentTime + t; s.buffer = this.ruido; b.type = tipo; b.Q.value = Q; b.frequency.setValueAtTime(f0, t0); b.frequency.exponentialRampToValueAtTime(f1, t0 + dur); g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(vol, t0 + at); g.gain.exponentialRampToValueAtTime(.0001, t0 + dur); s.connect(b).connect(g).connect(a); s.start(t0, R()*1.5, dur + .1); s.onended = () => g.disconnect(); }
  #cajita(a, n, vol, t = 0, dur = 1.4) { const f = nota(n); this.#golpe(a, f, dur, vol, { t }); this.#golpe(a, f*3.01, dur*.35, vol*.28, { t }); this.#golpe(a, f*5.4, dur*.12, vol*.18, { t }); }
  suena(tipo, { fuente, fuerza = 1, n = 0, corto } = {}) {
    const ac = this.ac, e = this.esc; if (!ac || this.mudo || ac.state !== 'running' || document.hidden) return; const a = e?.p[fuente] || e?.bus || this.sal, s = tipo;
    if (s === 'tic') { this.#golpe(a, 1150 + R()*60, .07, .16*fuerza, { cae: .6, tipo: 'triangle' }); this.#golpe(a, 420, .09, .16*fuerza, { cae: .7 }); }
    else if (s === 'madera') { for (const [f, t] of [[310, 0], [260, .13]]) { this.#golpe(a, f, .16, .4, { cae: .8, t, tipo: 'triangle' }); this.#soplo(a, 900, 300, .05, .25, { t }); } }
    else if (s === 'hallazgo') { const d = this.sal; [76, 81, 83, 88].forEach((q, i) => this.#cajita(d, q, .10, i*.09, 1.1)); for (const t of [.05, .2]) this.#golpe(a, 2300, .09, .22, { cae: 1.5, t }); }
    else if (s === 'tabique') { this.#soplo(this.sal, 160, 420, .7, .5, { Q: .7, at: .15 }); this.#soplo(this.sal, 2200, 900, .55, .06, { Q: 2, at: .2 }); this.#golpe(this.sal, 70, .3, .5, { cae: .6, t: .42 }); }
    else if (s === 'acto') { e.acto = n; }
    else if (s === 'aplauso') { const k = corto ? 34 : 110, d = corto ? 1.3 : 3.6; for (let i = 0; i < k; i++) { const t = R()*d; this.#soplo(a, 900 + R()*1500, 800, .035, .11*(1 - t/d*.8), { Q: 1.6, t, at: .002 }); } }
    else if (s === 'trueno') { this.#soplo(a, 1400, 90, .5, .8, { Q: .5 }); this.#soplo(a, 180, 45, 3.2, 1.3, { tipo: 'lowpass', t: .12, at: .08 }); this.#golpe(a, 62, 2.2, .5, { cae: .5, t: .1 }); }
    else if (s === 'gaviota') { for (let i = 0; i < 3; i++) this.#golpe(a, 1250 - i*60, .26, .045, { cae: .66, t: i*.33, tipo: 'sawtooth', at: .04 }); }
    else if (s === 'chorro') this.#soplo(a, 700, 3600, 3.4, .3, { Q: .6, at: .5 });
    else if (s === 'carraca') { this.#golpe(a, 1700 + R()*500, .025, .12*fuerza, { tipo: 'square' }); }
    else if (s === 'burbuja') { const k = 1 + Math.floor(R()*4); for (let i = 0; i < k; i++) { const f = 380 + R()*700; this.#golpe(a, f, .09, .14*fuerza, { cae: 1.9, t: i*.07*R()*3 }); } }
    else if (s === 'plop') this.#golpe(this.sal, 620, .08, .2, { cae: 2.3 });
    else if (s === 'susto') { this.#soplo(a, 300, 1400, .3, .5, { Q: .8 }); for (let i = 0; i < 6; i++) this.#golpe(a, 400 + R()*900, .08, .1, { cae: 1.8, t: R()*.4 }); }
    else if (s === 'cristal') { this.#golpe(this.sal, 1900, .16, .14); this.#golpe(this.sal, 2870, .10, .09); this.#golpe(a, 190, .3, .35, { cae: .7 }); }
    else if (s === 'gota') { const f = 900 + R()*500; this.#golpe(a, f, .11, .5, { cae: 1.7 }); this.#golpe(a, f*.5, .2, .2, { cae: 1.3, t: .01 }); }
    else if (s === 'chapoteo') { this.#soplo(a, 1200, 260, .6, 1.1, { Q: .6 }); this.#golpe(a, 170, .5, .9, { cae: 1.6 }); this.#golpe(a, 520, .15, .4, { cae: 1.8, t: .14 }); }
    else if (s === 'bicho') { this.#golpe(a, 74, 3.4, 1.1, { cae: .72, tipo: 'triangle', at: .9 }); this.#golpe(a, 111, 3.0, .5, { cae: .7, at: 1.1 }); this.#soplo(a, 180, 90, 3.2, .7, { Q: 3, at: 1 }); }
  }

  _caja(e) { e.m.aire = this.#aire(e, 'lowpass', 190, .5, .22, e.bus); this.#lfo(e, .07, .05, e.m.aire.g); e.radio = [72, 76, 79, 76, 74, 77, 81, 77, 72, 76, 79, 84, 83, 79, 76, 74]; }
  _cajaPulso(e) { e.paso++; if (e.paso % 3 === 0 && e.k > .02) { const n = e.radio[(e.paso/3) % 16 | 0]; this.#golpe(e.p.secreto, nota(n), .34, .30, { tipo: 'triangle', at: .02 }); if (e.paso % 12 === 0) this.#golpe(e.p.secreto, nota(n - 24), .5, .3, { at: .02 }); } if (R() < .004) { const f = 140 + R()*160; for (let i = 0; i < 7; i++) this.#golpe(e.bus, f*(1 + i*.03), .05, .05, { t: i*.045, tipo: 'sawtooth' }); } }
  _teatrillo(e) { const m = e.m; m.mar = this.#aire(e, 'lowpass', 520, .4, .30, e.p.mar); this.#lfo(e, .13, .14, m.mar.g); this.#lfo(e, .13, 240, m.mar.f); m.viento = this.#aire(e, 'bandpass', 480, 5, 0, e.p.trueno); this.#lfo(e, .31, 190, m.viento.f); e.acto = 0; }
  _teatrilloPulso(e) {   // un vals de caja de música que cambia con el acto
    const i = e.paso++, A = e.acto, div = A === 3 ? 2 : A === 4 ? 4 : 3; this.esc.m.viento.g.setTargetAtTime(A === 3 ? .6 : 0, this.ac.currentTime, 1.2); this.esc.m.mar.g.setTargetAtTime(A === 3 ? .55 : .28, this.ac.currentTime, 1.5); if (i % div) return; const p = i / div;
    const acordes = A === 3 ? [[45, 57, 60], [44, 56, 62], [45, 57, 64], [41, 56, 60]] : A === 4 ? [[48, 64, 67], [45, 60, 64], [53, 65, 69], [55, 62, 67]] : [[48, 64, 67], [55, 62, 65], [48, 64, 72], [53, 65, 69]], c = acordes[Math.floor(p/6) % 4], esca = A === 3 ? [69, 71, 72, 76, 77, 80] : A === 4 ? [72, 74, 76, 79, 81, 84] : [72, 74, 76, 77, 79, 81, 84], a = e.p.musica, b = p % 3, dormida = A === 0 && this.esc.paso < 25; if (dormida) return;
    if (!b) this.#cajita(a, c[0] + 12, .16); else if (A !== 4 || b === 1) { this.#cajita(a, c[1], .07); this.#cajita(a, c[2], .06, .01); } e.mel = lim((e.mel ?? 3) + Math.floor(R()*3) - 1 + (R() < .15 ? 2 : 0), 0, esca.length - 1); if (R() < (A === 4 ? .5 : .68)) this.#cajita(a, esca[e.mel], .15, 0, 1.8);
  }
  _acuario(e) { const m = e.m; m.agua = this.#aire(e, 'lowpass', 240, .7, .13, e.bus); this.#lfo(e, .09, 90, m.agua.f); m.filtro = this.#aire(e, 'bandpass', 900, 1.2, .03, e.p.filtro); this.#lfo(e, 7.3, .01, m.filtro.g); [[45, .018], [52, .013], [57, .010], [64, .006]].forEach(([n, g], i) => { const o = this.#osc(e, 'sine', nota(n), g, e.rev, i*5 - 7); this.#lfo(e, .05 + i*.017, g*.7, o.g); }); this.#osc(e, 'sine', 55, .03, e.bus); }
  _acuarioPulso(e) { if (R() < .035) this.suena('burbuja', { fuente: 'burbujas', fuerza: .5 }); if (R() < .012) this.#golpe(e.rev, nota([69, 72, 76, 79, 81][Math.floor(R()*5)]), 3, .02, { at: .8 }); }
  _pozo(e) { const m = e.m; m.boca = this.#aire(e, 'bandpass', 105, 14, 2.6, e.p.fondo); this.#lfo(e, .06, 9, m.boca.f); m.boca2 = this.#aire(e, 'bandpass', 212, 18, .7, e.p.fondo); this.#lfo(e, .043, .35, m.boca2.g); m.aire = this.#aire(e, 'lowpass', 260, .4, .10, e.bus); this.#osc(e, 'sine', 41, .10, e.p.fondo); }
  _pozoPulso(e) { e.paso++; if (R() < .022) this.#golpe(e.p.goteo, 800 + R()*900, .10, .22, { cae: 1.6 }); if (e.k > .02 && e.paso % 9 === 0) { const n = [67, 69, 71, 74, 76, 74, 71, 69][(e.paso/9 | 0) % 8]; if (R() < .8) this.#golpe(e.p.secreto, nota(n + 12), .5, .12, { at: .06 }); } }

  // cada fotograma: dónde están tus oídos
  escuchar(o, v, dt) {
    const ac = this.ac, e = this.esc; if (!ac || !e) return; this.ac10 = (this.ac10 || 0) + dt; if (this.ac10 < .045) return; this.ac10 = 0; const t = ac.currentTime, l = ac.listener, x = o.x*1.5, y = o.y*1.5, z = Math.min(o.z, 45)*.7;
    if (l.positionX) { l.positionX.setTargetAtTime(x, t, .04); l.positionY.setTargetAtTime(y, t, .04); l.positionZ.setTargetAtTime(z, t, .04); } else l.setPosition(x, y, z);
    for (const k in e.fuentes) { const p = e.p[k], f = e.fuentes[k]; if (p.positionX) { p.positionX.setTargetAtTime(f.x, t, .05); p.positionY.setTargetAtTime(f.y, t, .05); p.positionZ.setTargetAtTime(f.z, t, .05); } else p.setPosition(f.x, f.y, f.z); }
    const lad = Math.hypot(o.x, o.y)/o.z, cerca = lim(38/o.z/ (v.W > v.H ? 1.4 : 1) - .4, 0, 1.4); this.boca.frequency.setTargetAtTime(lim(1500 + 5200*paso(.05, .6, lad) + 4200*cerca, 900, 14000), t, .08); e.bus.gain.setTargetAtTime(.72 + .35*Math.min(1, cerca), t, .3);
    const s = e.fuentes.secreto, d = Math.hypot(s.x/v.W, s.y/v.H) || 1, hacia = -(o.x*s.x/v.W + o.y*s.y/v.H)/d/o.z; e.k = paso(.08, .42, hacia); e.sec.gain.setTargetAtTime(.03 + 1.6*e.k, t, .1);
    if (e.id === 'pozo') { e.m.boca.f.setTargetAtTime(96 + 26*Math.min(1, cerca) + 14*lad, t, .25); e.m.boca2.f.setTargetAtTime(200 + 50*Math.min(1, cerca) + 40*lad, t, .25); }
  }
}
