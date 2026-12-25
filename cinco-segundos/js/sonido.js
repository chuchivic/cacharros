// Dos ruidos sintetizados: el obturador y la pieza al posarse. No existe el contexto de audio hasta que se pide.
export function crearSonido() {
  let c = null, sale, oido, ruido, puesto = false;
  function monta() {
    c = new (window.AudioContext || window.webkitAudioContext)(); sale = c.createGain(); sale.gain.value = 0.7; oido = c.createAnalyser(); oido.fftSize = 32768; sale.connect(oido).connect(c.destination);
    const n = c.sampleRate; ruido = c.createBuffer(1, n, n); const d = ruido.getChannelData(0); for (let k = 0; k < n; k++) d[k] = Math.random() * 2 - 1;
  }
  const env = (t, dur, g) => { const e = c.createGain(); e.gain.setValueAtTime(0.0001, t); e.gain.exponentialRampToValueAtTime(g, t + 0.0015); e.gain.exponentialRampToValueAtTime(0.0001, t + dur); e.connect(sale); return e; };
  const golpe = (t, dur, fr, Q, g) => { const s = c.createBufferSource(), f = c.createBiquadFilter(); s.buffer = ruido; f.type = 'bandpass'; f.frequency.value = fr; f.Q.value = Q; s.connect(f).connect(env(t, dur, g)); s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.02); };
  const tono = (t, dur, fr, g) => { const o = c.createOscillator(); o.frequency.setValueAtTime(fr * 1.05, t); o.frequency.exponentialRampToValueAtTime(fr, t + 0.02); o.connect(env(t, dur, g)); o.start(t); o.stop(t + dur + 0.02); };
  const va = (f) => (...a) => { if (puesto && c && c.state === 'running') f(c.currentTime, ...a); };
  return {
    nivel() { if (!c) return 0; const b = new Float32Array(32768); oido.getFloatTimeDomainData(b); return b.reduce((m, x) => Math.max(m, Math.abs(x)), 0); },
    async cambia(si) { puesto = si; if (si && !c) monta(); if (c) await (si ? c.resume() : c.suspend()); },
    /** Lámina metálica: chasquido, y el rebote del muelle unas centésimas después. */
    obturador: va((t, abre) => { golpe(t, 0.03, 3600, 1.2, 0.5); tono(t, 0.05, abre ? 210 : 165, 0.28); golpe(t + 0.034, 0.022, 5200, 2, 0.22); tono(t + 0.034, 0.12, 1480, 0.03); }),
    posa: va((t, p = 'p') => { const b = { p: 1, n: 0.92, b: 0.92, r: 0.84, q: 0.78, k: 0.72 }[p]; golpe(t, 0.025, 1700 * b, 0.8, 0.3); tono(t, 0.07, 330 * b, 0.26); tono(t, 0.1, 118 * b, 0.2); }),
    quita: va((t) => { golpe(t, 0.04, 2600, 0.9, 0.09); }),
  };
}
