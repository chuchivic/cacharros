// Todo sintetizado: viento, campana, cencerros, un perro y los pájaros del amanecer. Lo de abajo suena tapado hasta que se abre la niebla.
export function sonido(quiere) {
  let C, gen, valle, filtro, viento, pajaros = 0, abre = 0, hora = 0, sig = { campana: 5, perro: 11, cencerro: 3, pajaro: 6 }; const az = (a, b) => a + Math.random() * (b - a);
  const arranca = () => { if (C) { if (C.state !== 'running') C.resume(); return; } const A = window.AudioContext || window.webkitAudioContext; if (!A) return; C = new A(); C.resume();
    gen = C.createGain(); gen.gain.value = 0; gen.gain.setTargetAtTime(quiere.si ? .9 : 0, C.currentTime, .8); gen.connect(C.destination);
    const n = C.sampleRate * 3.2 | 0, ir = C.createBuffer(2, n, C.sampleRate); for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); let y = 0; for (let i = 0; i < n; i++) { y += (.35 - .28 * i / n) * (Math.random() * 2 - 1 - y); d[i] = y * Math.pow(1 - i / n, 2.6); } }
    const eco = C.createConvolver(); eco.buffer = ir; valle = C.createGain(); filtro = C.createBiquadFilter(); filtro.type = 'lowpass'; filtro.frequency.value = 480; const s = C.createGain(), m = C.createGain(); s.gain.value = .5; m.gain.value = .9; valle.connect(filtro); filtro.connect(s).connect(gen); filtro.connect(eco).connect(m).connect(gen);
    const r = C.createBuffer(1, C.sampleRate * 6, C.sampleRate), d = r.getChannelData(0); let y = 0; for (let i = 0; i < d.length; i++) { y = .985 * y + .015 * (Math.random() * 2 - 1); d[i] = y * 5; } for (let i = 0; i < 4000; i++) d[i] = d[i] * i / 4000 + d[d.length - 4000 + i] * (1 - i / 4000);
    const f = C.createBufferSource(); f.buffer = r; f.loop = true; f.loopEnd = 6 - 4000 / C.sampleRate; const b = C.createBiquadFilter(); b.type = 'bandpass'; b.frequency.value = 420; b.Q.value = .5; viento = { g: C.createGain(), b }; viento.g.gain.value = .1; f.connect(b).connect(viento.g).connect(gen); f.start(); };
  const nota = (fr, t, dura, g, tipo = 'sine', a = .004) => { const o = C.createOscillator(), v = C.createGain(); o.type = tipo; o.frequency.value = fr; v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(g, t + a); v.gain.exponentialRampToValueAtTime(1e-4, t + dura); o.connect(v).connect(valle); o.start(t); o.stop(t + dura + .05); return o; };
  const campana = t => { for (const [k, g, d] of [[.5, .20, 7], [1, .26, 5], [1.19, .16, 4], [1.5, .10, 3], [2, .17, 2.6], [2.52, .07, 1.6], [3.01, .06, 1.1], [4.1, .04, .7]]) nota(262 * k * (1 + az(-.001, .001)), t, d, g); };
  const cencerro = t => { const f = az(620, 980); for (const [k, g] of [[1, .035], [1.51, .025], [2.63, .02], [3.9, .012]]) nota(f * k, t, .35, g, 'triangle', .001); };
  const ladra = t => { const o = nota(430, t, .17, .13, 'sawtooth', .012); o.frequency.setValueAtTime(300, t); o.frequency.linearRampToValueAtTime(560, t + .04); o.frequency.exponentialRampToValueAtTime(230, t + .16); };
  const pia = t => { const f = az(2600, 4300), n = 2 + Math.random() * 5 | 0; for (let i = 0; i < n; i++) { const u = t + i * az(.09, .14), o = C.createOscillator(), g = C.createGain(), p = C.createStereoPanner(); p.pan.value = pajaros = -pajaros || .6; o.frequency.setValueAtTime(f * az(.9, 1.1), u); o.frequency.exponentialRampToValueAtTime(f * az(.75, 1.3), u + .07); g.gain.setValueAtTime(0, u); g.gain.linearRampToValueAtTime(.012, u + .012); g.gain.exponentialRampToValueAtTime(1e-4, u + .08); o.connect(g).connect(p).connect(gen); o.start(u); o.stop(u + .1); } };
  addEventListener('visibilitychange', () => C && (document.hidden ? C.suspend() : C.resume()));
  return { arranca,
    pon() { if (gen) gen.gain.setTargetAtTime(quiere.si ? .9 : 0, C.currentTime, .15); },
    paso(dt, abierto, h, sopla) { if (!C || C.state !== 'running') return; abre += (abierto - abre) * Math.min(1, dt * 2.5); hora = h; const t = C.currentTime; filtro.frequency.setTargetAtTime(430 * Math.pow(15, abre), t, .2); valle.gain.setTargetAtTime(.55 + .6 * abre, t, .2); viento.g.gain.setTargetAtTime(.07 + .05 * Math.sin(t * .23) + sopla * .16, t, .25); viento.b.frequency.setTargetAtTime(380 + 90 * Math.sin(t * .17) + sopla * 420, t, .25);
      for (const k in sig) sig[k] -= dt; const u = t + .03;
      if (sig.campana < 0) { sig.campana = az(34, 48); const n = 3 + Math.random() * 3 | 0; for (let i = 0; i < n; i++) campana(u + i * 2.3); }
      if (sig.cencerro < 0) { sig.cencerro = az(.5, 3.2); const n = 1 + Math.random() * 3 | 0; for (let i = 0; i < n; i++) cencerro(u + i * az(.12, .3)); }
      if (sig.perro < 0) { sig.perro = az(14, 30); const n = 2 + Math.random() * 3 | 0; for (let i = 0; i < n; i++) ladra(u + i * .36); }
      if (sig.pajaro < 0) { sig.pajaro = az(1.2, 5) * (2.2 - 1.6 * hora); pia(u); } } };
}
