// La radio, la cabina y un coro lejano que solo aparece cuando no hay señal. Todo se sintetiza, y no existe el contexto de
// audio hasta que el visitante lo pide.
export function crearSonido() {
  let c = null, sale, sala, onda, ruido, puesto = false; const n = {};
  const ahora = () => c.currentTime, gana = (v, a) => { const g = c.createGain(); g.gain.value = v; g.connect(a); return g; };
  const filtro = (tipo, fr, Q, a) => { const f = c.createBiquadFilter(); f.type = tipo; f.frequency.value = fr; f.Q.value = Q; f.connect(a); return f; };
  const eco = (dur, cae, brillo) => { const L = c.sampleRate * dur | 0, ir = c.createBuffer(2, L, c.sampleRate); for (let q = 0; q < 2; q++) { const b = ir.getChannelData(q); let p = 0; for (let k = 0; k < L; k++) { p += ((Math.random() * 2 - 1) - p) * brillo; b[k] = p * Math.exp(-k / c.sampleRate * cae); } } const v = c.createConvolver(); v.buffer = ir; return v; };
  function monta() {
    c = new (window.AudioContext || window.webkitAudioContext)(); sale = c.createGain(); sale.gain.value = 0; const co = c.createDynamicsCompressor(); co.threshold.value = -16; co.ratio.value = 4; sale.connect(co).connect(c.destination); n.oido = c.createAnalyser(); n.oido.fftSize = 32768; co.connect(n.oido);
    const N = c.sampleRate * 3; ruido = c.createBuffer(1, N, c.sampleRate); const d = ruido.getChannelData(0); for (let k = 0; k < N; k++) d[k] = Math.random() * 2 - 1;
    sala = gana(0.35, sale); { const e = eco(0.35, 16, 0.4), g = gana(0.5, sale); e.connect(g); sala.disconnect(); sala.connect(e); }
    const lejos = eco(5, 0.9, 0.35); lejos.connect(gana(0.9, sale));
    const bucle = (a) => { const s = c.createBufferSource(); s.buffer = ruido; s.loop = true; s.connect(a); s.start(0, Math.random() * 2); };
    // Radio: todo lo que llega de abajo pasa por una banda estrecha
    onda = filtro('bandpass', 1500, 0.9, gana(0.9, sale)); n.estatica = gana(0, onda); bucle(n.estatica); { const l = c.createOscillator(), g = gana(0.012, n.estatica.gain); l.frequency.value = 0.23; l.connect(g); l.start(); }
    n.silbo = gana(0, onda); { const o = c.createOscillator(), l = c.createOscillator(), g = c.createGain(); o.frequency.value = 1180; l.frequency.value = 0.11; g.gain.value = 260; l.connect(g).connect(o.frequency); o.connect(n.silbo); o.start(); l.start(); }
    // Cabina: ventilador y zumbido
    n.cabina = gana(0, sale); bucle(filtro('lowpass', 210, 0.7, n.cabina)); { const o = c.createOscillator(); o.type = 'triangle'; o.frequency.value = 98; o.connect(gana(0.05, n.cabina)); o.start(); }
    // Coro: un acorde abierto de voces que respiran a distinto paso
    n.coro = gana(0, sale); const cf = filtro('lowpass', 1300, 0.3, n.coro); n.coro.connect(lejos);
    [[110, 0.2], [164.81, 0.16], [220, 0.15], [277.18, 0.1], [329.63, 0.1], [493.88, 0.055], [659.26, 0.035]].forEach(([fr, g], k) => { const q = gana(g, cf); for (const d of [-5, 6]) { const o = c.createOscillator(); o.type = k < 3 ? 'triangle' : 'sine'; o.frequency.value = fr; o.detune.value = d; o.connect(q); o.start(); } const l = c.createOscillator(), a = gana(g * 0.6, q.gain); l.frequency.value = 0.05 + k * 0.017; l.connect(a); l.start(); });
  }
  const soplo = (t, dur, fr, Q, g, tipo = 'bandpass', at = 0.001, a = sale) => { const s = c.createBufferSource(), e = c.createGain(), f = filtro(tipo, fr, Q, e); s.buffer = ruido; s.loop = true; e.gain.setValueAtTime(0.0001, t); e.gain.exponentialRampToValueAtTime(g, t + at); e.gain.exponentialRampToValueAtTime(0.0001, t + dur); s.connect(f); e.connect(a); if (a === sale) e.connect(sala); s.start(t, Math.random() * 2); s.stop(t + dur + 0.02); };
  const modo = (t, fr, dur, g, a = sale) => { const o = c.createOscillator(), e = c.createGain(); o.frequency.value = fr; e.gain.setValueAtTime(0.0001, t); e.gain.exponentialRampToValueAtTime(g, t + 0.0015); e.gain.exponentialRampToValueAtTime(0.0001, t + dur); o.connect(e).connect(a); if (a === sale) e.connect(sala); o.start(t); o.stop(t + dur + 0.02); };
  const pitido = (t, fr, dur, g, a = onda) => { const o = c.createOscillator(), e = c.createGain(); o.frequency.value = fr; e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(g, t + 0.008); e.gain.setValueAtTime(g, t + dur - 0.01); e.gain.linearRampToValueAtTime(0, t + dur); o.connect(e).connect(a); o.start(t); o.stop(t + dur + 0.02); };
  /** Voz sin palabras: sílabas con dos formantes. No dice nada, solo suena a alguien que dicta una jugada. */
  function voz(t, silabas, f0, g, a) {
    const V = [[700, 1200], [450, 1900], [320, 2200], [480, 900], [350, 750]]; for (let k = 0; k < silabas; k++) {
      const d = 0.12 + Math.random() * 0.07, o = c.createOscillator(), e = c.createGain(), [a1, a2] = V[Math.random() * 5 | 0]; o.type = 'sawtooth'; const f = f0 * (1.08 - 0.16 * k / silabas + (Math.random() - 0.5) * 0.1); o.frequency.setValueAtTime(f, t); o.frequency.linearRampToValueAtTime(f * 0.93, t + d);
      for (const [fr, q] of [[a1, 1], [a2, 0.5]]) { const h = gana(q, e), b = filtro('bandpass', fr, 7, h); o.connect(b); } e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(g, t + 0.025); e.gain.setTargetAtTime(0, t + d * 0.6, 0.03); e.connect(a); o.start(t); o.stop(t + d + 0.15); soplo(t - 0.0 + d * 0.95, 0.04, 2600, 1, g * 0.12, 'bandpass', 0.005, a); t += d + 0.03 + (k % 3 === 2 ? 0.09 : 0);
    } return t;
  }
  const vale = () => puesto && c && c.state === 'running'; let habla = 0;
  return {
    get puesto() { return puesto; },
    /** Pico de lo que está sonando, para las pruebas. */
    nivel() { if (!c) return 0; const b = new Float32Array(32768); n.oido.getFloatTimeDomainData(b); return b.reduce((m, x) => Math.max(m, Math.abs(x)), 0); },
    async cambia(si) { puesto = si; if (si && !c) monta(); if (!c) return; if (si) await c.resume(); sale.gain.setTargetAtTime(si ? 0.9 : 0, ahora(), 0.12); if (!si) setTimeout(() => { if (!puesto) c.suspend(); }, 700); },
    /** La espiga entra en la ranura: un clic de plástico con cuerpo de aluminio. */
    posa(peso = 0.4, suave = 1) { if (!vale()) return; const t = ahora(), v = suave * (0.85 + Math.random() * 0.3), b = 1 - peso * 0.3; soplo(t, 0.018, 3600 * b, 0.9, 0.3 * v); soplo(t + 0.055, 0.03, 1900 * b, 1.2, 0.42 * v); modo(t + 0.055, 730 * b, 0.05, 0.22 * v); modo(t + 0.055, 1710 * b, 0.12, 0.05 * v); modo(t + 0.055, 210, 0.07, 0.22 * v); },
    /** La pieza capturada sale de su ranura y se queda flotando: nada que caiga. */
    captura(peso = 0.4) { if (!vale()) return; const t = ahora(); soplo(t, 0.03, 1300, 0.8, 0.5); modo(t, 420, 0.06, 0.3); modo(t, 1240, 0.22, 0.05); this.posa(peso, 1.1); soplo(t + 0.08, 0.5, 700, 0.5, 0.05, 'bandpass', 0.12); },
    coge() { if (!vale()) return; const t = ahora(); soplo(t, 0.03, 2800, 1, 0.12); modo(t, 980, 0.03, 0.05); },
    jaque() { if (!vale()) return; const t = ahora() + 0.12; pitido(t, 880, 0.09, 0.1, sale); pitido(t + 0.13, 1318, 0.16, 0.1, sale); },
    no() { if (!vale()) return; const t = ahora(); pitido(t, 220, 0.09, 0.12, sale); pitido(t + 0.12, 185, 0.14, 0.12, sale); },
    /** El espacio dicta su jugada: voz cercana y el pitido que cierra. */
    transmite(l = 3) { if (!vale() || ahora() < habla) return; const t = ahora() + 0.12, f = voz(t, 2 + l, 128, 0.085, sale); pitido(f + 0.05, 2525, 0.12, 0.11); habla = f; },
    /** Contesta la Tierra, con la voz metida en la banda de la radio. */
    responde(l = 3) { if (!vale()) return; const t = Math.max(ahora(), Math.min(habla, ahora() + 0.35)); soplo(t, 0.09, 1700, 0.6, 0.5, 'bandpass', 0.004, onda); const f = voz(t + 0.09, 2 + l, 104, 0.5, onda); soplo(f, 0.14, 1700, 0.6, 0.4, 'bandpass', 0.004, onda); pitido(f + 0.03, 2475, 0.1, 0.1); habla = f; },
    /** e: { radio, dentro, coro } de 0 a 1, cada fotograma. */
    aire(e) { if (!vale()) return; const t = ahora(), G = (g, v, k) => g.gain.setTargetAtTime(v, t, k), borde = 4 * e.radio * (1 - e.radio); G(n.estatica, e.radio * 0.08 + borde * 0.12, 0.15); G(n.silbo, borde * 0.09, 0.12); G(n.cabina, e.dentro * 0.07, 0.4); G(n.coro, e.coro * 0.028, 1.4); },
  };
}
