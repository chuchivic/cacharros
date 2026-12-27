// La canción de demostración, sintetizada muestra a muestra. Sin three ni DOM: la usan el obrero (js/obrero.js) y las pruebas.
// Devuelve también a qué hora suena de verdad cada bombo y cada platillo, para poder medir si el análisis acierta.
const BPM = 118, PULSO = 60 / BPM, COMPAS = PULSO * 4, SEMI = PULSO / 4;
const hz = (n) => 440 * 2 ** ((n - 69) / 12), TAU = Math.PI * 2;
export const NOMBRE = 'Polvo de domingo';

// fa, sol, mi menor, la menor · y para acabar, do
const ACORDES = { F: [41, 57, 60, 64, 67], G: [43, 55, 59, 62, 67], E: [40, 55, 59, 62, 64], A: [45, 57, 60, 64, 69], C: [36, 55, 60, 64, 67] };
// compás a compás: [acorde, parte]
const PARTITURA = [
  ['F', 'intro'], ['G', 'intro'], ['E', 'intro'], ['A', 'intro'], ['F', 'estrofa'], ['G', 'estrofa'], ['E', 'estrofa'], ['A', 'estrofa'],
  ['F', 'sube'], ['G', 'sube'], ['G', 'hueco'], ['F', 'estribillo'], ['G', 'estribillo'], ['E', 'estribillo'], ['A', 'estribillo'], ['F', 'estribillo'], ['G', 'estribillo'],
  ['A', 'puente'], ['E', 'puente'], ['G', 'hueco'], ['F', 'estribillo'], ['G', 'estribillo'], ['C', 'fin'],
];
// melodía del estribillo: [semicorchea dentro de dos compases, nota, duración en semicorcheas]
const MELODIA = [[0, 76, 3], [3, 79, 3], [6, 81, 4], [12, 79, 2], [14, 76, 2], [16, 74, 3], [19, 76, 3], [22, 79, 6], [28, 74, 2], [30, 76, 2]];
const MELODIA2 = [[0, 79, 3], [3, 83, 3], [6, 84, 4], [12, 83, 2], [14, 79, 2], [16, 76, 3], [19, 79, 3], [22, 81, 8]];

export function demo(fs = 48000) {
  const largo = Math.ceil((PARTITURA.length * COMPAS + 1.6) * fs), L = new Float32Array(largo), R = new Float32Array(largo); // música, que se agacha con el bombo
  const Lp = new Float32Array(largo), Rp = new Float32Array(largo), agacha = new Float32Array(largo).fill(1); // percusión
  const bombos = [], platillos = []; let semilla = 7; const ruido = () => { semilla = (Math.imul(semilla, 1664525) + 1013904223) | 0; return semilla / 2147483648; };
  /** Escribe una voz: fn(t) da la muestra a los t segundos de empezar. */
  const pon = (A, B, t0, dura, pan, fn) => {
    const i0 = Math.round(t0 * fs), n = Math.min(largo - i0, Math.round(dura * fs)), l = Math.cos((pan + 1) * Math.PI / 4), r = Math.sin((pan + 1) * Math.PI / 4);
    for (let i = 0; i < n; i++) { const x = fn(i / fs); A[i0 + i] += x * l; B[i0 + i] += x * r; }
  };
  /** Lo mismo a media frecuencia, para voces sin agudos: la mitad de cuentas. fn(t, dt) */
  const ponLento = (A, B, t0, dura, pan, fn) => {
    const i0 = Math.round(t0 * fs), n = Math.min(largo - i0 - 1, Math.round(dura * fs)), l = Math.cos((pan + 1) * Math.PI / 4), r = Math.sin((pan + 1) * Math.PI / 4), dt = 2 / fs; let a = 0;
    for (let i = 0; i < n; i += 2) { const x = fn(i / fs, dt), m = (a + x) / 2; A[i0 + i] += m * l; B[i0 + i] += m * r; A[i0 + i + 1] += x * l; B[i0 + i + 1] += x * r; a = x; }
  };
  const cae = (t, dura, sube = 0.003) => Math.min(1, t / sube) * Math.min(1, Math.max(0, (dura - t) / 0.012));

  const bombo = (t, v = 1) => {
    bombos.push(t); let f = 0; pon(Lp, Rp, t, 0.32, 0, (x) => { f += (46 + 125 * Math.exp(-x * 34)) / fs; return v * (Math.sin(TAU * f) * Math.exp(-x * 9) * 1.05 + ruido() * Math.exp(-x * 420) * 0.35) * cae(x, 0.32, 0.0008); });
    const i0 = Math.round(t * fs), n = Math.round(0.24 * fs); for (let i = 0; i < n && i0 + i < largo; i++) agacha[i0 + i] = Math.min(agacha[i0 + i], 1 - 0.55 * v * (1 - i / n) ** 1.5);
  };
  const palma = (t, v = 0.5) => { let a = 0, b = 0; pon(Lp, Rp, t, 0.22, 0.12, (x) => { const n = ruido(); a += (n - a) * 0.42; b += (a - b) * 0.09; const e = Math.exp(-x * 24) + 0.5 * Math.exp(-Math.abs(x - 0.011) * 500) * (x > 0.004 ? 1 : 0); return (a - b) * e * v * 1.5; }); };
  const platillo = (t, v = 0.2, dura = 0.05, pan = 0.25) => { platillos.push(t); let a = 0, b = 0; pon(Lp, Rp, t, dura * 2.4, pan, (x) => { const n = ruido(), h = n - a; a += h * 0.62; const q = h - b; b += q * 0.62; return q * v * 2 * Math.exp(-x * 2.6 / dura); }); };
  const plato = (t, v = 0.3) => { for (const p of [-0.7, 0.7]) { let a = 0; pon(Lp, Rp, t, 1.9, p, (x) => { const h = ruido() - a; a += h * 0.5; return h * v * Math.exp(-x * 2.4); }); } };
  const redoble = (t, v) => { let a = 0, f = 0; pon(Lp, Rp, t, 0.12, -0.1, (x) => { a += (ruido() - a) * 0.5; f += 190 / fs; return (a * 0.9 + Math.sin(TAU * f) * 0.4) * v * Math.exp(-x * 26); }); };
  const bajo = (t, n, dura, v = 0.5) => { let f = 0, y = 0, z = 0; const w = hz(n) * 2 / fs; ponLento(L, R, t, dura, 0, (x) => { f += w; const s = 2 * (f % 1) - 1, c = 0.04 + 0.19 * Math.exp(-x * 13); y += (s - y) * c; z += (y - z) * c; return (z * 1.15 + Math.sin(TAU * f) * 0.55) * v * cae(x, dura) * Math.exp(-x * 1.6); }); };
  const tecla = (t, n, dura, v = 0.12, pan = 0) => { let f = 0; const w = hz(n) / fs; pon(L, R, t, dura + 0.25, pan, (x) => { f += w; const e = Math.exp(-x * 2.4) * (x > dura ? Math.exp(-(x - dura) * 22) : 1); return Math.sin(TAU * f + Math.sin(TAU * f) * 1.5 * Math.exp(-x * 7) + Math.sin(TAU * f * 14) * 0.16 * Math.exp(-x * 26)) * v * e * Math.min(1, x / 0.002); }); };
  const cuerda = (t, n, dura, v = 0.05) => { for (const [d, p] of [[-0.0035, -0.8], [0.004, 0.8], [0.0008, 0]]) { let f = n * 0.37 + d * 90, y = 0, z = 0; const w = hz(n) * (1 + d) * 2 / fs; ponLento(L, R, t, dura, p, (x) => { f += w; y += (2 * (f % 1) - 1 - y) * 0.39; z += (y - z) * 0.39; return z * v * Math.min(1, x / 0.05) * Math.min(1, Math.max(0, (dura - x) / 0.08)); }); } };
  const eco = new Float32Array(largo), nada = new Float32Array(largo);
  const voz = (t, n, dura, v = 0.17) => { let f = 0, y = 0; const w = hz(n) * 2 / fs; ponLento(eco, nada, t, dura + 0.09, -1, (x) => { f += w * (1 + 0.006 * Math.sin(TAU * 5.6 * x) * Math.min(1, x * 5)); const q = f % 1, s = (q < 0.32 ? 1 : -0.47) * 0.7 + Math.sin(TAU * f) * 0.5; y += (s - y) * 0.31; return y * v * Math.min(1, x / 0.008) * (x > dura ? Math.max(0, 1 - (x - dura) / 0.09) : 1) * (0.72 + 0.28 * Math.exp(-x * 6)); }); };
  const pizca = (t, n, pan, v = 0.13) => { let f = 0, y = 0; const w = hz(n) / fs; pon(L, R, t, 0.3, pan, (x) => { f += w; const q = f % 1; y += ((q < 0.5 ? 4 * q - 1 : 3 - 4 * q) * 1.3 + (q < 0.5 ? 0.35 : -0.35) - y) * (0.08 + 0.4 * Math.exp(-x * 20)); return y * v * Math.exp(-x * 13) * Math.min(1, x / 0.002); }); };
  const soplo = (t, dura, v) => { let a = 0, b = 0; pon(L, R, t, dura, 0, (x) => { const k = x / dura, n = ruido(), c = 0.02 + 0.5 * k * k; a += (n - a) * c; b += (a - b) * c * 0.35; return (a - b) * v * k * k; }); };

  PARTITURA.forEach(([ac, parte], c) => {
    const t = c * COMPAS, A = ACORDES[ac], x = (n) => t + n * SEMI + (n % 2 ? SEMI * 0.12 : 0); // las semicorcheas impares, un pelo tarde
    if (parte === 'fin') { bombo(t); plato(t, 0.36); bajo(t, A[0], 2.2, 0.6); for (const [i, n] of A.slice(1).entries()) { tecla(t + i * 0.03, n + 12, 2.6, 0.12, i * 0.4 - 0.6); cuerda(t, n, 2.2, 0.05); } voz(t, 84, 1.3, 0.15); return; }
    if (parte === 'hueco') { bombo(t); palma(t, 0.4); bajo(t, A[0], 0.5, 0.6); for (const [i, n] of A.slice(1).entries()) tecla(t, n + 12, 0.35, 0.13, i * 0.4 - 0.6); soplo(t + PULSO, COMPAS - PULSO, 0.5); for (const [i, n] of [[12, 72], [13, 74], [14, 76], [15, 79]]) pizca(x(i), n, i % 2 ? 0.7 : -0.7, 0.2); return; }
    const fuerte = parte === 'estribillo';
    // batería
    if (parte === 'intro') { bombo(x(0), 0.75); if (c > 0) bombo(x(8), 0.75); if (c > 1) for (let k = 2; k < 16; k += 4) platillo(x(k), 0.14, 0.05, 0.3); }
    if (parte === 'estrofa' || fuerte) { for (let k = 0; k < 16; k += 4) bombo(x(k), fuerte ? 1 : 0.88); palma(x(4), fuerte ? 0.62 : 0.42); palma(x(12), fuerte ? 0.62 : 0.42); for (let k = 0; k < 16; k += fuerte ? 1 : 2) if (k % 4 === 2) platillo(x(k), fuerte ? 0.26 : 0.18, 0.11, 0.3); else if (k % 4) platillo(x(k), fuerte ? 0.10 : 0.08, 0.035, k % 2 ? -0.35 : 0.3); }
    if (parte === 'puente') { bombo(x(0), 0.6); for (let k = 4; k < 16; k += 4) platillo(x(k), 0.09, 0.05, 0.3); }
    if (parte === 'sube') { const ult = c % 2; for (let k = 0; k < 16; k += 4) bombo(x(k), 0.8); for (let k = 0; k < 16; k += ult ? (k > 7 ? 1 : 2) : 4) redoble(x(k), 0.16 + 0.018 * (k + ult * 12)); if (!ult) soplo(t, COMPAS * 2, 0.42); }
    if (fuerte && (c === 11 || c === 20)) plato(t, 0.34);
    // bajo: medio compás tira y medio respira, que es lo que hace colinas
    if (parte === 'intro' || parte === 'estrofa') for (const [k, n, d, v] of [[0, 0, 3, 1], [3, 12, 1, 0.7], [6, 0, 2, 0.9], [10, 7, 1, 0.5], [14, 12, 1, 0.55]]) bajo(x(k), A[0] + n, d * SEMI * 0.92, v * (parte === 'intro' ? 0.45 : 0.55));
    if (fuerte) for (let k = 0; k < 16; k += 2) bajo(x(k), A[0] + (k % 4 ? 12 : 0), SEMI * 1.7, k < 8 ? 0.62 : 0.46);
    if (parte === 'puente') bajo(x(0), A[0], COMPAS * 0.9, 0.42);
    // acordes
    const T = parte === 'puente' ? [[0, 14]] : parte === 'sube' ? [[0, 2], [4, 2], [8, 2], [12, 2]] : [[0, 3], [6, 2], [11, 3]];
    for (const [k, d] of T) A.slice(1).forEach((n, i) => tecla(x(k) + i * 0.004, n + (parte === 'sube' ? 12 : 0), d * SEMI, fuerte ? 0.085 : 0.105, i * 0.5 - 0.75));
    if (fuerte) { for (const n of A.slice(1)) cuerda(t, n + 12, COMPAS * 0.98, 0.05); const M = (c % 4 === 3 || c % 4 === 0) && c < 20 ? MELODIA : (c < 20 ? MELODIA2 : MELODIA), par = c < 20 ? (c - 11) % 2 : (c - 20) % 2; for (const [k, n, d] of M) if (Math.floor(k / 16) === par) voz(x(k % 16), n, d * SEMI * 0.9); }
    if (parte === 'puente') { for (const n of A.slice(1)) cuerda(t, n, COMPAS * 0.98, 0.028); voz(x(8), c % 2 ? 71 : 76, SEMI * 6, 0.07); }
    // pizcas de un lado a otro: una pared responde a la otra
    if (parte === 'estrofa' || (parte === 'intro' && c > 1)) for (const [i, k] of [2, 5, 7, 10, 13, 15].entries()) pizca(x(k), A[1 + (i * 3 + c) % 4] + 24, i % 2 ? 0.95 : -0.95, parte === 'intro' ? 0.10 : 0.16);
  });
  { const d = Math.round(PULSO * 0.75 * fs); for (let i = 0; i < largo; i++) { const x = eco[i], y = i >= d ? eco[i - d] : 0, z = i >= 2 * d ? eco[i - 2 * d] : 0; L[i] += x * 0.68 + y * 0.29 + z * 0.03; R[i] += x * 0.74 + y * 0.07 + z * 0.13; } } // la voz, y sus ecos a los lados
  let pico = 0; for (let i = 0; i < largo; i++) { const a = agacha[i]; L[i] = Math.tanh((L[i] * a + Lp[i] * 0.8) * 1.15); R[i] = Math.tanh((R[i] * a + Rp[i] * 0.8) * 1.15); pico = Math.max(pico, Math.abs(L[i]), Math.abs(R[i])); }
  for (let i = 0; i < largo; i++) { L[i] *= 0.92 / pico; R[i] *= 0.92 / pico; }
  return { L, R, fs, dura: largo / fs, nombre: NOMBRE, bombos: bombos.sort((a, b) => a - b), platillos: platillos.sort((a, b) => a - b), caidas: [11 * COMPAS, 20 * COMPAS] };
}
export const aEnteros = (x) => { const y = new Int16Array(x.length); for (let i = 0; i < x.length; i++) y[i] = Math.max(-1, Math.min(1, x[i])) * 32767; return y; };
