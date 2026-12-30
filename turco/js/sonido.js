// Todo se sintetiza: la madera de las piezas, la llave dando cuerda, el carraspeo de la maquinaria cada vez que el Turco
// se mueve, sus golpes en la caja, las bisagras, el cajón, el murmullo del salón y las velas. Desde dentro, todo
// amortiguado y una respiración. No existe el contexto de audio hasta que el visitante lo pide.
export function crearSonido() {
  let c = null, sale, sala, tapa, ruido, puesto = false, prox = 0, voces = 0, chis = 0; const n = {};
  const ahora = () => c.currentTime;
  function monta() {
    c = new (window.AudioContext || window.webkitAudioContext)(); sale = c.createGain(); sale.gain.value = 0; const co = c.createDynamicsCompressor(); co.threshold.value = -16; co.ratio.value = 4; tapa = c.createBiquadFilter(); tapa.type = 'lowpass'; tapa.frequency.value = 18000; sale.connect(tapa).connect(co).connect(c.destination); n.oido = c.createAnalyser(); n.oido.fftSize = 32768; co.connect(n.oido);
    const N = c.sampleRate * 2; ruido = c.createBuffer(1, N, c.sampleRate); const d = ruido.getChannelData(0); for (let k = 0; k < N; k++) d[k] = Math.random() * 2 - 1;
    // Un salón grande de palacio: cola larga
    const L = c.sampleRate * 2.4 | 0, ir = c.createBuffer(2, L, c.sampleRate); for (let q = 0; q < 2; q++) { const b = ir.getChannelData(q); let p = 0; for (let k = 0; k < L; k++) { const t = k / c.sampleRate; p += ((Math.random() * 2 - 1) - p) * (0.5 - 0.35 * Math.min(1, t)); b[k] = p * Math.exp(-t * 2.6) * (k < 400 ? 0 : 1); } }
    sala = c.createGain(); sala.gain.value = 0.36; const cv = c.createConvolver(); cv.buffer = ir; sala.connect(cv).connect(sale);
    // Aire y murmullo del público: ruido rosa y voces sin palabras que van y vienen
    const a = c.createBufferSource(); a.buffer = ruido; a.loop = true; const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 340; n.aire = c.createGain(); n.aire.gain.value = 0; a.connect(f).connect(n.aire).connect(sale); a.start();
    const v = c.createBufferSource(); v.buffer = ruido; v.loop = true; const fv = c.createBiquadFilter(); fv.type = 'bandpass'; fv.frequency.value = 520; fv.Q.value = 0.9; n.murmullo = c.createGain(); n.murmullo.gain.value = 0; v.connect(fv).connect(n.murmullo); n.murmullo.connect(sala); n.murmullo.connect(sale); v.start(); n.fv = fv;
    // La maquinaria: un zumbido de ruedas con su carraca
    const m = c.createBufferSource(); m.buffer = ruido; m.loop = true; const fm = c.createBiquadFilter(); fm.type = 'bandpass'; fm.frequency.value = 900; fm.Q.value = 3; n.maquina = c.createGain(); n.maquina.gain.value = 0; m.connect(fm).connect(n.maquina); n.maquina.connect(sale); n.maquina.connect(sala); m.start();
    // Respiración, solo desde dentro
    const r = c.createBufferSource(); r.buffer = ruido; r.loop = true; const fr = c.createBiquadFilter(); fr.type = 'bandpass'; fr.frequency.value = 700; fr.Q.value = 0.7; n.respira = c.createGain(); n.respira.gain.value = 0; r.connect(fr).connect(n.respira).connect(sale); r.start();
  }
  const soplo = (t, dur, fr, Q, g, tipo = 'bandpass', at = 0.001, seco = false) => { const s = c.createBufferSource(), f = c.createBiquadFilter(), e = c.createGain(); s.buffer = ruido; s.loop = true; f.type = tipo; f.frequency.value = fr; f.Q.value = Q; e.gain.setValueAtTime(0.0001, t); e.gain.exponentialRampToValueAtTime(g, t + at); e.gain.exponentialRampToValueAtTime(0.0001, t + dur); s.connect(f).connect(e); e.connect(sale); if (!seco) e.connect(sala); s.start(t, Math.random()); s.stop(t + dur + 0.02); };
  const modo = (t, fr, dur, g, fin = fr) => { const o = c.createOscillator(), e = c.createGain(); o.frequency.setValueAtTime(fr * 1.03, t); o.frequency.exponentialRampToValueAtTime(fin, t + Math.min(0.02, dur)); e.gain.setValueAtTime(0.0001, t); e.gain.exponentialRampToValueAtTime(g, t + 0.0015); e.gain.exponentialRampToValueAtTime(0.0001, t + dur); o.connect(e); e.connect(sale); e.connect(sala); o.start(t); o.stop(t + dur + 0.02); };
  const vale = () => puesto && c && c.state === 'running';
  let ultimoCric = 0;
  return {
    get puesto() { return puesto; },
    nivel() { if (!c) return 0; const b = new Float32Array(32768); n.oido.getFloatTimeDomainData(b); return b.reduce((m, x) => Math.max(m, Math.abs(x)), 0); },
    async cambia(si) { puesto = si; if (si && !c) monta(); if (!c) return; if (si) await c.resume(); sale.gain.setTargetAtTime(si ? 0.9 : 0, ahora(), 0.12); if (!si) setTimeout(() => { if (!puesto) c.suspend(); }, 700); },
    /** Una pieza de marfil se posa sobre la madera. peso 0..1, de peón a rey. */
    posa(peso = 0.4, suave = 1) { if (!vale()) return; const t = ahora(), v = suave * (0.85 + Math.random() * 0.3), b = 1 - peso * 0.4, d = 1 + (Math.random() - 0.5) * 0.08; soplo(t, 0.025, 3200 * b, 0.8, 0.3 * v); modo(t, 520 * b * d, 0.08, 0.3 * v); modo(t, 1150 * b * d, 0.04, 0.14 * v); modo(t, 2300 * b * d, 0.025, 0.06 * v); modo(t, 150 * d, 0.12, 0.22 * v); },
    captura(peso = 0.4) { if (!vale()) return; const t = ahora(), b = 1 - peso * 0.35; soplo(t, 0.05, 1700 * b, 0.6, 0.7); modo(t, 330 * b, 0.12, 0.5); modo(t, 760 * b, 0.07, 0.25); for (const [d, g] of [[0.24, 0.35], [0.33, 0.2], [0.39, 0.1]]) { soplo(t + d, 0.03, 2100, 1, 0.28 * g); modo(t + d, 600 * b, 0.05, 0.38 * g); } },
    /** Una pieza que cae al suelo de parqué, más lejos y más grave. */
    alSuelo(k = 0) { if (!vale()) return; const t = ahora() + k * 0.018, b = 0.8 + Math.random() * 0.4; soplo(t, 0.04, 1300 * b, 0.7, 0.35); modo(t, 240 * b, 0.1, 0.32); for (const [d, g] of [[0.12, 0.3], [0.19, 0.15], [0.23, 0.07]]) modo(t + d * b, 380 * b, 0.05, g * 0.5); },
    /** El Turco golpea la caja con los nudillos. */
    golpe() { if (!vale()) return; const t = ahora(); soplo(t, 0.05, 700, 1.2, 0.8); modo(t, 118, 0.22, 0.7, 92); modo(t, 236, 0.09, 0.3); },
    /** Una bisagra que se abre (o se cierra) y la puerta que topa. */
    bisagra(abre = 1) { if (!vale()) return; const t = ahora(), o = c.createOscillator(), e = c.createGain(), f = c.createBiquadFilter(); o.type = 'sawtooth'; const a = abre ? 620 : 900; o.frequency.setValueAtTime(a, t); o.frequency.linearRampToValueAtTime(abre ? 980 : 560, t + 0.35); f.type = 'bandpass'; f.frequency.value = 1400; f.Q.value = 6; e.gain.setValueAtTime(0.0001, t); e.gain.exponentialRampToValueAtTime(0.03, t + 0.05); e.gain.exponentialRampToValueAtTime(0.0001, t + 0.42); o.connect(f).connect(e); e.connect(sale); e.connect(sala); o.start(t); o.stop(t + 0.45); if (!abre) { soplo(t + 0.36, 0.05, 500, 1, 0.4); modo(t + 0.36, 140, 0.16, 0.4); } },
    /** El cajón que corre por sus guías. */
    cajon(abre = 1) { if (!vale()) return; const t = ahora(); soplo(t, 0.5, abre ? 380 : 300, 0.6, 0.12, 'bandpass', 0.08); for (let k = 0; k < 7; k++) soplo(t + k * 0.06 + Math.random() * 0.02, 0.02, 1500, 2, 0.05); if (!abre) { soplo(t + 0.5, 0.05, 420, 1, 0.45); modo(t + 0.5, 110, 0.2, 0.4); } },
    /** Un clic de la llave dando cuerda: cada vez más agudo, como un muelle que se tensa. */
    cric(tension = 0) { if (!vale()) return; const t = ahora(); if (t - ultimoCric < 0.035) return; ultimoCric = t; soplo(t, 0.012, 3600 + tension * 1600, 3, 0.22); modo(t, 2200 + tension * 900, 0.03, 0.06); },
    /** Las ruedas del armario sobre el parqué. */
    ruedas() { if (!vale()) return; const t = ahora(); soplo(t, 1.3, 160, 0.5, 0.22, 'lowpass', 0.3); for (let k = 0; k < 10; k++) soplo(t + 0.1 + k * 0.11, 0.04, 600, 1.5, 0.06); },
    /** Todas las piezas al suelo. */
    barre() { if (!vale()) return; const t = ahora(); soplo(t, 0.25, 900, 0.5, 0.3, 'bandpass', 0.02); for (let k = 0; k < 22; k++) { const d = 0.04 + k * 0.03 + Math.random() * 0.05, b = 0.7 + Math.random() * 0.6; soplo(t + d, 0.03, 2400 * b, 0.8, 0.25); modo(t + d, 500 * b, 0.07, 0.18); } for (let k = 0; k < 18; k++) { const d = 0.45 + Math.random() * 0.6, b = 0.7 + Math.random() * 0.5; modo(t + d, 230 * b, 0.1, 0.14); soplo(t + d, 0.03, 1200 * b, 0.8, 0.12); } n.murmullo && n.murmullo.gain.setTargetAtTime(0.2, t + 0.5, 0.2); },
    /** El público se ríe un poco: una ráfaga del murmullo. */
    risa() { if (!vale()) return; const t = ahora(); n.murmullo.gain.setTargetAtTime(0.16, t, 0.15); n.murmullo.gain.setTargetAtTime(0.03, t + 1.4, 0.6); },
    /** Cada fotograma: si gira la maquinaria (0..1), cuánto se oye el salón y cuánto se está dentro (0..1). */
    aire(gira, salon, dentro, reloj) {
      if (!vale()) return; const t = ahora();
      tapa.frequency.setTargetAtTime(dentro > 0.5 ? 900 : 18000, t, 0.4); sala.gain.setTargetAtTime(0.36 * (1 - dentro * 0.7), t, 0.4);
      n.aire.gain.setTargetAtTime(0.05 * salon + 0.02, t, 0.4); n.maquina.gain.setTargetAtTime(gira * (dentro > 0.5 ? 0.14 : 0.07), t, 0.05);
      if (gira > 0.1 && t > prox) { const g = 0.05 + 0.05 * gira; soplo(t, 0.012, 2600 + Math.random() * 800, 4, g * 1.8, 'bandpass', 0.001, true); modo(t, 1400 + Math.random() * 400, 0.02, g * 0.5); prox = t + 0.07 + Math.random() * 0.05; }
      // El murmullo sube y baja solo; una vela chisporrotea de vez en cuando
      if (t > voces) { n.murmullo.gain.setTargetAtTime(salon * (0.02 + Math.random() * 0.035), t, 0.8); n.fv.frequency.setTargetAtTime(420 + Math.random() * 260, t, 0.5); voces = t + 1.5 + Math.random() * 2.5; }
      if (t > chis) { soplo(t, 0.008, 5200, 2, 0.05 + 0.08 * Math.random(), 'highpass', 0.001, true); chis = t + 0.6 + Math.random() * 3.5; }
      n.respira.gain.setTargetAtTime(dentro * 0.05 * (0.5 + 0.5 * Math.sin(reloj * 1.6)) ** 3, t, 0.15);
    },
  };
}
