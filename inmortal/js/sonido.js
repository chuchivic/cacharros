// Todo se sintetiza: madera, golpe seco, reloj de pared, chisporroteo y una nota grave que crece con la tensión.
// No existe el contexto de audio hasta que el visitante lo pide.
export function crearSonido() {
  let c = null, sale, sala, ruido, puesto = false, prox = 0, tac = 0, cris = 0; const n = {};
  const ahora = () => c.currentTime;
  function monta() {
    c = new (window.AudioContext || window.webkitAudioContext)(); sale = c.createGain(); sale.gain.value = 0; const co = c.createDynamicsCompressor(); co.threshold.value = -16; co.ratio.value = 4; sale.connect(co).connect(c.destination); n.oido = c.createAnalyser(); n.oido.fftSize = 32768; co.connect(n.oido);
    const N = c.sampleRate * 2; ruido = c.createBuffer(1, N, c.sampleRate); const d = ruido.getChannelData(0); for (let k = 0; k < N; k++) d[k] = Math.random() * 2 - 1;
    // Sala pequeña, con paredes de madera
    const L = c.sampleRate * 1.1 | 0, ir = c.createBuffer(2, L, c.sampleRate); for (let q = 0; q < 2; q++) { const b = ir.getChannelData(q); let p = 0; for (let k = 0; k < L; k++) { const t = k / c.sampleRate; p += ((Math.random() * 2 - 1) - p) * (0.55 - 0.4 * Math.min(1, t)); b[k] = p * Math.exp(-t * 6.5) * (k < 200 ? 0 : 1); } }
    sala = c.createGain(); sala.gain.value = 0.42; const cv = c.createConvolver(); cv.buffer = ir; sala.connect(cv).connect(sale);
    // Aire del local
    const a = c.createBufferSource(); a.buffer = ruido; a.loop = true; const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 260; n.aire = c.createGain(); n.aire.gain.value = 0; a.connect(f).connect(n.aire).connect(sale); a.start();
    // Bordón: re y la grave, y un semitono que roza cuando aprieta
    n.bordon = c.createGain(); n.bordon.gain.value = 0; n.filtro = c.createBiquadFilter(); n.filtro.type = 'lowpass'; n.filtro.frequency.value = 120; n.filtro.Q.value = 0.8; n.bordon.connect(n.filtro).connect(sale); n.filtro.connect(sala);
    n.roce = c.createGain(); n.roce.gain.value = 0; n.roce.connect(n.bordon);
    for (const [fr, g, de, r] of [[73.42, 0.3, -4], [73.42, 0.3, 5], [110, 0.17, 3], [146.83, 0.1, -6], [77.78, 0.24, 0, 1], [155.56, 0.1, 4, 1]]) { const o = c.createOscillator(), q = c.createGain(); o.type = 'sawtooth'; o.frequency.value = fr; o.detune.value = de; q.gain.value = g; o.connect(q).connect(r ? n.roce : n.bordon); o.start(); }
    // Acorde del mate
    n.acorde = c.createGain(); n.acorde.gain.value = 0; n.acorde.connect(sale); n.acorde.connect(sala); for (const [fr, g] of [[146.83, 0.2], [220, 0.13], [369.99, 0.07], [440, 0.05]]) for (const de of [-3, 3]) { const o = c.createOscillator(), q = c.createGain(); o.type = 'sine'; o.frequency.value = fr; o.detune.value = de; q.gain.value = g; o.connect(q).connect(n.acorde); o.start(); }
  }
  const soplo = (t, dur, fr, Q, g, tipo = 'bandpass', at = 0.001) => { const s = c.createBufferSource(), f = c.createBiquadFilter(), e = c.createGain(); s.buffer = ruido; s.loop = true; f.type = tipo; f.frequency.value = fr; f.Q.value = Q; e.gain.setValueAtTime(0.0001, t); e.gain.exponentialRampToValueAtTime(g, t + at); e.gain.exponentialRampToValueAtTime(0.0001, t + dur); s.connect(f).connect(e); e.connect(sale); e.connect(sala); s.start(t, Math.random()); s.stop(t + dur + 0.02); };
  const modo = (t, fr, dur, g) => { const o = c.createOscillator(), e = c.createGain(); o.frequency.setValueAtTime(fr * 1.04, t); o.frequency.exponentialRampToValueAtTime(fr, t + 0.02); e.gain.setValueAtTime(0.0001, t); e.gain.exponentialRampToValueAtTime(g, t + 0.0015); e.gain.exponentialRampToValueAtTime(0.0001, t + dur); o.connect(e); e.connect(sale); e.connect(sala); o.start(t); o.stop(t + dur + 0.02); };
  const vale = () => puesto && c && c.state === 'running';
  return {
    get puesto() { return puesto; },
    /** Pico de lo que está sonando, para las pruebas. */
    nivel() { if (!c) return 0; const b = new Float32Array(32768); n.oido.getFloatTimeDomainData(b); return b.reduce((m, x) => Math.max(m, Math.abs(x)), 0); },
    async cambia(si) { puesto = si; if (si && !c) monta(); if (!c) return; if (si) await c.resume(); sale.gain.setTargetAtTime(si ? 0.9 : 0, ahora(), 0.12); if (!si) setTimeout(() => { if (!puesto) c.suspend(); }, 700); },
    /** Una pieza se posa. peso 0..1, de peón a rey. */
    posa(peso = 0.4, suave = 1) { if (!vale()) return; const t = ahora(), v = suave * (0.85 + Math.random() * 0.3), b = 1 - peso * 0.42, d = 1 + (Math.random() - 0.5) * 0.08; soplo(t, 0.03, 2600 * b, 0.7, 0.32 * v); modo(t, 420 * b * d, 0.09, 0.34 * v); modo(t, 905 * b * d, 0.05, 0.16 * v); modo(t, 1630 * b * d, 0.03, 0.07 * v); modo(t, 128 * d, 0.13, 0.26 * v); },
    /** Golpe seco de la captura y la pieza que rueda sobre la mesa. */
    captura(peso = 0.4) { if (!vale()) return; const t = ahora(), b = 1 - peso * 0.35; soplo(t, 0.05, 1500 * b, 0.6, 0.85); soplo(t, 0.12, 300, 0.8, 0.8); modo(t, 300 * b, 0.13, 0.6); modo(t, 690 * b, 0.07, 0.3); modo(t, 78, 0.24, 0.72); for (const [d, g] of [[0.26, 0.4], [0.35, 0.24], [0.415, 0.13], [0.46, 0.07]]) { soplo(t + d, 0.03, 1900, 1, 0.3 * g); modo(t + d, 520 * b, 0.06, 0.42 * g); modo(t + d, 240, 0.09, 0.4 * g); } },
    coge() { if (!vale()) return; const t = ahora(); soplo(t, 0.09, 3400, 0.8, 0.05, 'bandpass', 0.02); modo(t, 640, 0.03, 0.05); },
    jaque() { if (!vale()) return; const t = ahora() + 0.05; for (const [f, g, d] of [[1174.7, 0.05, 1.6], [2637, 0.02, 0.8], [3951, 0.009, 0.5]]) modo(t, f, d, g); },
    no() { if (!vale()) return; const t = ahora(); modo(t, 165, 0.16, 0.24); modo(t + 0.09, 139, 0.22, 0.24); soplo(t, 0.05, 500, 1, 0.15); },
    mate() { if (!vale()) return; const t = ahora(); modo(t, 55, 1.8, 0.8); modo(t, 110, 1.1, 0.3); soplo(t, 0.3, 180, 0.7, 0.6); },
    apaga() { if (!vale()) return; soplo(ahora(), 0.9, 1100, 0.5, 0.12, 'bandpass', 0.12); },
    /** Cada fotograma: tensión 0..1 y cuánto está parado el tiempo. */
    aire(tension, congela, luz) {
      if (!vale()) return; const t = ahora(), v = 1 - congela;
      n.aire.gain.setTargetAtTime(0.05 * v * luz, t, 0.2); n.bordon.gain.setTargetAtTime((0.03 + 0.3 * tension ** 1.6) * v * luz, t, 0.35); n.filtro.frequency.setTargetAtTime(100 + 520 * tension ** 2, t, 0.4); n.roce.gain.setTargetAtTime(Math.max(0, tension - 0.55) * 1.7, t, 0.5); n.acorde.gain.setTargetAtTime(congela * 0.15, t, congela > 0.5 ? 0.9 : 0.4);
      // El reloj de pared se oye más y late más deprisa; en el mate se para
      if (congela > 0.3) { prox = t + 0.5; return; }
      if (t > prox) { const g = (0.018 + 0.1 * tension) * luz; if (g > 0.002) { soplo(t, 0.018, tac ? 2100 : 2700, 3, g * 2.4); modo(t, tac ? 510 : 660, 0.05, g); if (tension > 0.68) modo(t, 52, 0.22, (tension - 0.68) * 1.5); } tac ^= 1; prox = t + 1 - 0.46 * Math.max(0, tension - 0.35); }
      if (luz > 0.5 && t > cris) { for (let k = 0; k < 1 + Math.random() * 3; k++) soplo(t + Math.random() * 0.12, 0.006 + Math.random() * 0.01, 3000 + Math.random() * 4000, 1.5, 0.025 + Math.random() * 0.04); cris = t + 0.5 + Math.random() * 3.5; }
    },
  };
}
