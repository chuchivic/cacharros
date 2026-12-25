// La orquesta: una cavatina original en fa mayor, en compás de 12/8, que se repite cada ocho compases.
// Cada pieza blanca que se mueve por primera vez añade un instrumento; la dama es la soprano. Todo se sintetiza,
// y no existe el contexto de audio hasta que el visitante lo pide.
const Hz = (m) => 440 * 2 ** ((m - 69) / 12);
const CORCHEA = 0.232;
// Por compás: bajo y acorde de cada mitad
const ARMONIA = [[[41, [57, 60, 65]], [48, [57, 60, 65]]], [[41, [57, 60, 65]], [41, [57, 60, 65]]], [[48, [55, 58, 64]], [43, [55, 58, 64]]], [[41, [57, 60, 65]], [45, [57, 60, 65]]], [[38, [57, 62, 65]], [45, [57, 62, 65]]], [[43, [58, 62, 67]], [46, [58, 62, 67]]], [[48, [57, 60, 65]], [48, [55, 58, 64]]], [[41, [57, 60, 65]], [41, [57, 60, 65]]]];
// Notas como [corchea, duración, altura MIDI]
const CANTO = [[[0, 5, 69], [5, 1, 70], [6, 3, 72], [9, 3, 72]], [[0, 4, 74], [4, 1, 72], [5, 1, 70], [6, 5, 69]], [[0, 5, 67], [5, 1, 69], [6, 2, 70], [8, 1, 72], [9, 2, 74], [11, 1, 70]], [[0, 7, 69]], [[0, 5, 74], [5, 1, 76], [6, 3, 77], [9, 2, 76], [11, 1, 74]], [[0, 5, 79], [5, 1, 77], [6, 3, 74], [9, 3, 70]], [[0, 4, 72], [4, 1, 77], [5, 1, 76], [6, 3, 76], [9, 1, 74], [10, 1, 72], [11, 1, 70]], [[0, 1, 67], [1, 7, 65]]];
const CHELO = [[57, 53], [57, 60], [52, 55], [57, 60], [53, 57], [55, 58], [57, 55], [53, 53]];
const FLAUTA = { 1: [84, 82, 81, 79, 77], 3: [79, 81, 82, 84, 86], 5: [86, 84, 82, 81, 79], 7: [77, 81, 84, 89, 84] };

export function crearSonido() {
  let c = null, sale, sala, teatro, ruido, puesto = false, paso = 0, prox = 0, calla = true; const n = {}, voces = {};
  const ahora = () => c.currentTime, gana = (v, a) => { const g = c.createGain(); g.gain.value = v; g.connect(a); return g; };
  const eco = (dur, cae, brillo) => { const L = c.sampleRate * dur | 0, ir = c.createBuffer(2, L, c.sampleRate); for (let q = 0; q < 2; q++) { const b = ir.getChannelData(q); let p = 0; for (let k = 0; k < L; k++) { const t = k / c.sampleRate; p += ((Math.random() * 2 - 1) - p) * (brillo - brillo * 0.7 * Math.min(1, t)); b[k] = p * Math.exp(-t * cae) * (k < 200 ? 0 : 1); } } const v = c.createConvolver(); v.buffer = ir; return v; };
  function monta() {
    c = new (window.AudioContext || window.webkitAudioContext)(); sale = c.createGain(); sale.gain.value = 0; const co = c.createDynamicsCompressor(); co.threshold.value = -16; co.ratio.value = 4; sale.connect(co).connect(c.destination); n.oido = c.createAnalyser(); n.oido.fftSize = 32768; co.connect(n.oido);
    const N = c.sampleRate * 2; ruido = c.createBuffer(1, N, c.sampleRate); const d = ruido.getChannelData(0); for (let k = 0; k < N; k++) d[k] = Math.random() * 2 - 1;
    // El palco, cerca y con telas; el teatro, lejos y grande
    sala = c.createGain(); sala.gain.value = 0.3; sala.connect(eco(0.7, 9, 0.5)).connect(sale);
    teatro = c.createGain(); teatro.gain.value = 0; const lejos = c.createBiquadFilter(); lejos.type = 'lowpass'; lejos.frequency.value = 4200; teatro.connect(lejos).connect(sale);
    const nave = eco(2.3, 2.7, 0.62); nave.connect(sale); n.eco = gana(0.75, nave); lejos.connect(n.eco);
    for (const k of ['base', 'g1', 'd1', 'f1', 'b1', 'c1', 'a1', 'h1']) voces[k] = gana(0, teatro);
    // La orquesta afinando detrás del telón
    n.afina = gana(0, sale); const fa = c.createBiquadFilter(); fa.type = 'lowpass'; fa.frequency.value = 1500; fa.connect(n.afina); n.afina.connect(gana(0.5, n.eco));
    for (const [fr, g, v] of [[220, 0.13, 0.13], [440, 0.12, 0.21], [293.66, 0.07, 0.09], [659.3, 0.05, 0.17], [196, 0.05, 0.11], [880, 0.03, 0.26]]) { const o = c.createOscillator(), q = gana(g, fa), l = c.createOscillator(), a = gana(g * 0.9, q.gain), w = gana(9, o.detune); o.type = 'sawtooth'; o.frequency.value = fr; l.frequency.value = v; l.connect(a); l.connect(w); o.connect(q); o.start(); l.start(); }
    // Murmullo y aplausos
    const bucle = (b, tipo, fr, Q) => { const s = c.createBufferSource(), f = c.createBiquadFilter(), g = gana(0, sale); s.buffer = b; s.loop = true; f.type = tipo; f.frequency.value = fr; f.Q.value = Q; s.connect(f).connect(g); s.start(); return g; };
    n.murmullo = bucle(ruido, 'bandpass', 340, 0.8); const A = c.sampleRate * 5, pa = c.createBuffer(1, A, c.sampleRate), x = pa.getChannelData(0); for (let k = 0; k < 1500; k++) { const i = Math.random() * A | 0, g = 0.25 + Math.random() ** 3, l = 260 + Math.random() * 380; for (let m = 0; m < l; m++) x[(i + m) % A] += (Math.random() * 2 - 1) * g * Math.exp(-m / l * 5) * 0.5; } n.aplauso = bucle(pa, 'bandpass', 1350, 0.6);
  }
  const soplo = (t, dur, fr, Q, g, tipo = 'bandpass', at = 0.001, a = sale) => { const s = c.createBufferSource(), f = c.createBiquadFilter(), e = c.createGain(); s.buffer = ruido; s.loop = true; f.type = tipo; f.frequency.value = fr; f.Q.value = Q; e.gain.setValueAtTime(0.0001, t); e.gain.exponentialRampToValueAtTime(g, t + at); e.gain.exponentialRampToValueAtTime(0.0001, t + dur); s.connect(f).connect(e); e.connect(a); if (a === sale) e.connect(sala); s.start(t, Math.random()); s.stop(t + dur + 0.02); };
  const modo = (t, fr, dur, g, a = sale) => { const o = c.createOscillator(), e = c.createGain(); o.frequency.setValueAtTime(fr * 1.04, t); o.frequency.exponentialRampToValueAtTime(fr, t + 0.02); e.gain.setValueAtTime(0.0001, t); e.gain.exponentialRampToValueAtTime(g, t + 0.0015); e.gain.exponentialRampToValueAtTime(0.0001, t + dur); o.connect(e); e.connect(a); if (a === sale) e.connect(sala); o.start(t); o.stop(t + dur + 0.02); };

  // ---------- instrumentos ----------
  /** Nota sostenida: onda, filtro, ataque y vibrato. */
  function nota(a, t, m, dur, g, { onda = 'sawtooth', corte = 1800, at = 0.07, cae = 0.14, vib = 0, des = [0], Q = 0.4 } = {}) {
    const f = c.createBiquadFilter(), e = c.createGain(); f.type = 'lowpass'; f.frequency.value = corte; f.Q.value = Q; e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(g, t + at); e.gain.setTargetAtTime(g * 0.8, t + at, 0.3); e.gain.setTargetAtTime(0, t + Math.max(at, dur - cae * 0.4), cae * 0.6); f.connect(e).connect(a);
    let l; if (vib) { l = c.createOscillator(); l.frequency.value = 5.3 + Math.random() * 0.5; l.start(t); l.stop(t + dur + cae * 4); }
    for (const d of des) { const o = c.createOscillator(); o.type = onda; o.frequency.value = Hz(m); o.detune.value = d; if (l) { const w = c.createGain(); w.gain.setValueAtTime(0, t); w.gain.linearRampToValueAtTime(vib, t + Math.min(0.5, dur * 0.7)); l.connect(w).connect(o.detune); } o.connect(f); o.start(t); o.stop(t + dur + cae * 4); }
  }
  const pulsa = (a, t, m, g, dur = 0.5, onda = 'triangle') => { const o = c.createOscillator(), e = c.createGain(); o.type = onda; o.frequency.value = Hz(m); e.gain.setValueAtTime(0.0001, t); e.gain.exponentialRampToValueAtTime(g, t + 0.006); e.gain.exponentialRampToValueAtTime(0.0001, t + dur); o.connect(e).connect(a); o.start(t); o.stop(t + dur + 0.02); };
  /** La soprano: una «a» hecha con tres formantes. */
  function canta(a, t, m, dur, g) {
    const o = c.createOscillator(), l = c.createOscillator(), w = c.createGain(), e = c.createGain(); o.type = 'sawtooth'; const f0 = Hz(m); o.frequency.setValueAtTime(f0 * 0.985, t); o.frequency.exponentialRampToValueAtTime(f0, t + 0.07); l.frequency.value = 5.6; w.gain.setValueAtTime(4, t); w.gain.linearRampToValueAtTime(dur > 0.5 ? 34 : 14, t + Math.min(0.55, dur)); l.connect(w).connect(o.detune);
    for (const [fr, Q, k] of [[Math.max(780, f0 * 1.02), 5, 1], [1220, 7, 0.55], [2950, 9, 0.3], [f0, 1.2, 0.5]]) { const b = c.createBiquadFilter(); b.type = 'bandpass'; b.frequency.value = fr; b.Q.value = Q; const q = c.createGain(); q.gain.value = k; o.connect(b).connect(q).connect(e); }
    e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(g * 0.8, t + 0.07); e.gain.linearRampToValueAtTime(g, t + dur * 0.55); e.gain.setTargetAtTime(0, t + dur - 0.05, 0.05); e.connect(a); for (const q of [o, l]) { q.start(t); q.stop(t + dur + 0.35); }
  }
  const timbal = (a, t, m, g) => { const o = c.createOscillator(), e = c.createGain(); o.frequency.setValueAtTime(Hz(m) * 1.12, t); o.frequency.exponentialRampToValueAtTime(Hz(m), t + 0.06); e.gain.setValueAtTime(0.0001, t); e.gain.exponentialRampToValueAtTime(g, t + 0.004); e.gain.exponentialRampToValueAtTime(0.0001, t + 0.9); o.connect(e).connect(a); o.start(t); o.stop(t + 1); soplo(t, 0.05, 260, 0.8, g * 0.6, 'lowpass', 0.001, a); };

  /** Programa la corchea k para el instante t con los instrumentos que hayan entrado. */
  function corchea(k, t, s) {
    const co = (k / 12 | 0) % 8, q = k % 12, mitad = q < 6 ? 0 : 1, [bajo, ac] = ARMONIA[co][mitad], C = CORCHEA, hum = () => (Math.random() - 0.5) * 0.012, V = voces;
    if (q % 6 === 0) { pulsa(V.base, t, bajo, 0.42, 0.75); pulsa(V.base, t, bajo + 12, 0.12, 0.4); } else if (q % 3) for (const m of ac) pulsa(V.base, t + hum(), m, 0.075, 0.26);
    if (s[0]) { const r = [...ac, ac[0] + 12, ac[1] + 12, ac[2] + 12], o = [0, 1, 2, 3, 4, 5][q % 6]; pulsa(V.g1, t + hum(), r[mitad ? 5 - o : o] + 12, 0.13, 0.9); }
    if (s[1]) for (const [a, d, m] of CANTO[co]) if (a === q) canta(V.d1, t, m, d * C * 0.97, 0.5);
    if (s[2] && q % 6 === 0) nota(V.f1, t, CHELO[co][mitad], C * 6, 0.16, { corte: 900, vib: 14, des: [-4, 4], at: 0.12 });
    if (s[3] && FLAUTA[co] && q >= 7) nota(V.b1, t, FLAUTA[co][q - 7], C * 0.95, 0.12, { onda: 'triangle', corte: 3200, at: 0.025, vib: 10 });
    if (s[4] && q % 6 === 0) for (const m of [ac[0], ac[2]]) nota(V.c1, t, m, C * 5.6, 0.075, { corte: 620, at: 0.1, des: [-3, 3] });
    if (s[5]) { if (q === 0) timbal(V.a1, t, bajo > 45 ? bajo - 12 : bajo, 0.42); if (co === 6 && q > 5) { timbal(V.a1, t, 36, 0.09 + (q - 5) * 0.03); timbal(V.a1, t + C / 2, 36, 0.09 + (q - 5) * 0.03); } if (q === 6) pulsa(V.a1, t, 101, 0.025, 0.8, 'sine'); }
    if (s[6]) for (const [a, d, m] of CANTO[co]) if (a === q) nota(V.h1, t, m + 12, d * C, 0.085, { corte: 3400, vib: 18, des: [-6, 0, 7], at: d > 2 ? 0.09 : 0.03 });
  }
  const vale = () => puesto && c && c.state === 'running';
  return {
    get puesto() { return puesto; },
    /** Pico de lo que está sonando, para las pruebas. */
    nivel() { if (!c) return 0; const b = new Float32Array(32768); n.oido.getFloatTimeDomainData(b); return b.reduce((m, x) => Math.max(m, Math.abs(x)), 0); },
    async cambia(si) { puesto = si; if (si && !c) monta(); if (!c) return; if (si) await c.resume(); sale.gain.setTargetAtTime(si ? 0.9 : 0, ahora(), 0.12); if (!si) setTimeout(() => { if (!puesto) c.suspend(); }, 700); },
    /** Una pieza se posa. peso 0..1, de peón a rey. */
    posa(peso = 0.4, suave = 1) { if (!vale()) return; const t = ahora(), v = suave * (0.85 + Math.random() * 0.3), b = 1 - peso * 0.42, d = 1 + (Math.random() - 0.5) * 0.08; soplo(t, 0.03, 2600 * b, 0.7, 0.32 * v); modo(t, 420 * b * d, 0.09, 0.34 * v); modo(t, 905 * b * d, 0.05, 0.16 * v); modo(t, 1630 * b * d, 0.03, 0.07 * v); modo(t, 128 * d, 0.13, 0.26 * v); },
    /** Golpe seco de la captura; la pieza cae en el terciopelo y casi no suena. */
    captura(peso = 0.4) { if (!vale()) return; const t = ahora(), b = 1 - peso * 0.35; soplo(t, 0.05, 1500 * b, 0.6, 0.85); soplo(t, 0.12, 300, 0.8, 0.8); modo(t, 300 * b, 0.13, 0.6); modo(t, 690 * b, 0.07, 0.3); modo(t, 78, 0.24, 0.72); for (const [d, g] of [[0.3, 0.4], [0.42, 0.18]]) { soplo(t + d, 0.09, 420, 0.7, 0.5 * g); modo(t + d, 110, 0.11, 0.6 * g); } },
    coge() { if (!vale()) return; const t = ahora(); soplo(t, 0.09, 3400, 0.8, 0.05, 'bandpass', 0.02); modo(t, 640, 0.03, 0.05); },
    jaque() { if (!vale()) return; const t = ahora() + 0.05; for (const [f, g, d] of [[1396.9, 0.05, 1.6], [2793.8, 0.02, 0.8], [4190, 0.009, 0.5]]) modo(t, f, d, g); },
    no() { if (!vale()) return; const t = ahora(); modo(t, 165, 0.16, 0.24); modo(t + 0.09, 139, 0.22, 0.24); soplo(t, 0.05, 500, 1, 0.15); },
    /** El acorde final, tras un respiro. */
    mate() { if (!vale()) return; const t = ahora() + 0.55, a = n.eco; for (const [d, l] of [[0, 0.5], [0.62, 0.5], [1.24, 3.2]]) { for (const m of [41, 53, 57, 60, 65, 69, 72, 77]) nota(a, t + d, m, l, 0.05, { corte: 2600, at: 0.02, vib: 8, des: [-6, 6], cae: 0.3 }); timbal(a, t + d, 41, 0.5); } for (let k = 0; k < 16; k++) timbal(a, t + 1.3 + k * 0.085, 41, 0.3 * (1 - k / 20)); },
    /** e: { escena: siete booleanos, musica, afina, murmullo, aplauso, tension }, cada fotograma. */
    aire(e) {
      if (!vale()) return; const t = ahora(), G = (g, v, k = 0.4) => g.gain.setTargetAtTime(v, t, k), suena = e.musica > 0.02;
      // Al callar, calla de golpe; al volver, empieza la frase desde el principio
      G(teatro, e.musica * (0.36 + 0.22 * e.tension), suena ? 0.5 : 0.07); G(voces.base, 1); ['g1', 'd1', 'f1', 'b1', 'c1', 'a1', 'h1'].forEach((k, i) => G(voces[k], e.escena[i] ? 1 : 0, e.escena[i] ? 0.25 : 0.15));
      G(n.afina, e.afina * 0.2, 0.5); G(n.murmullo, e.murmullo * 0.07, 0.6); G(n.aplauso, e.aplauso * 1.1, e.aplauso > 0.1 ? 0.7 : 0.5);
      if (!suena) { calla = true; return; } if (calla) { calla = false; paso = 0; prox = t + 0.1; } if (prox < t - 0.3) prox = t + 0.05;
      while (prox < t + 0.28) { corchea(paso, prox, e.escena); paso = (paso + 1) % 96; prox += CORCHEA * (1 - 0.1 * e.tension); }
    },
  };
}
