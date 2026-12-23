// Gestos de prueba: t (s) → postura exacta de la mano 3D. Cada guion dice cuánto dura.
export const TOPE = [[28, 45, 60], [80, 95, 50], [80, 95, 50], [80, 95, 50], [80, 95, 50]], REPOSO = [[0, 5, 5], [8, 10, 6], [8, 10, 6], [8, 10, 6], [8, 10, 6]];
export const flex = c => c.map((v, f) => TOPE[f].map((m, k) => REPOSO[f][k] + (m - REPOSO[f][k]) * v));
const sua = x => (x = Math.max(0, Math.min(1, x)), x * x * (3 - 2 * x)), pulso = (t, a, sube, alto, baja) => sua((t - a) / sube) * (1 - sua((t - a - sube - alto) / baja));
const solo = (f, v) => [0, 1, 2, 3, 4].map(i => i === f ? v : 0);
// arrastre anatómico supuesto: al doblar el dedo f, cuánto se van con él los demás
export const ARRASTRE = [[1, .03, 0, 0, 0], [.03, 1, .15, .05, .02], [0, .15, 1, .3, .12], [0, .06, .3, 1, .55], [0, .02, .12, .6, 1]];
export const arrastra = c => c.map((_, i) => Math.min(1, c.reduce((s, v, f) => Math.max(s, v * ARRASTRE[f][i]), 0)));
const uno = (t, p = 1.6) => { const f = Math.min(4, t / p | 0); return solo(f, pulso(t - f * p, .15, .5, .15, .5)); };
export const GUION = {
  quieta: [5, () => ({ c: [0, 0, 0, 0, 0] })],
  mediaquieta: [4, () => ({ c: [.3, .5, .2, .5, .3] })],
  uno: [8, t => ({ c: uno(t) })],
  uno_arrastre: [8, t => ({ c: arrastra(uno(t)) })],
  uno_cab25: [8, t => ({ c: uno(t), cab: 25 })], uno_cabm25: [8, t => ({ c: uno(t), cab: -25 })],
  uno_gui30: [8, t => ({ c: uno(t), gui: 30 })], uno_guim30: [8, t => ({ c: uno(t), gui: -30 })], uno_ali25: [8, t => ({ c: uno(t), ali: 25 })],
  uno_izq: [8, t => ({ c: uno(t), izq: true })],
  puno: [5, t => ({ c: Array(5).fill(pulso(t, .8, .7, .8, .7) + pulso(t, 3.4, .25, .3, .25)) })],
  calibra: [5, t => ({ c: Array(5).fill(sua((t - 2.4) / .5)) })],
  giros: [9, t => ({ c: [0, 0, 0, 0, 0], cab: t < 3 ? 28 * Math.sin(t * 2.09) : 0, gui: t >= 3 && t < 6 ? 40 * Math.sin(t * 2.09) : 0, ali: t >= 6 ? 35 * Math.sin(t * 2.09) : 0 })],
  rapido: [5, t => { const q = t * 2.6, v = Math.abs(Math.sin(q * Math.PI)); return { c: [0, q % 2 < 1 ? v : 0, 0, q % 2 < 1 ? 0 : v, 0], pos: [7 * Math.sin(t * 1.5), 4, -50] }; }],
  andar: [8, t => { const q = t * 1.3, v = sua(Math.abs(Math.sin(q * Math.PI)) * 1.3); return { c: arrastra([0, q % 2 < 1 ? v : 0, 0, q % 2 < 1 ? 0 : v, 0]), pos: [9 * Math.sin(t * .8), 4, -50] }; }],
  tapado: [5, t => ({ c: solo(1, .8 * pulso(t, .3, .4, 4, .3)), tapa: t > 1.5 && t < 3.2 ? 8 : null })],
  tapado2: [4, t => ({ c: [0, 0, 0, 0, 0], tapa: t > 1 && t < 2.6 ? 8 : null })],
  sale: [4, t => ({ c: [0, 0, .5, 0, 0], pos: [0, 4 - 9 * sua((t - .8) / .8) * (1 - sua((t - 2.4) / .8)), -50] })],
  escalon: [4, t => ({ c: solo(1, t % 1 > .5 ? 1 : 0) })],
};
// pares de dedos a la vez, alturas intermedias: para ver si medio doblado es medio hilo
for (let f = 0; f < 5; f++) GUION['rampa' + f] = [4, t => ({ c: solo(f, t < 2 ? t / 2 : 2 - t / 2) })];
export const pose = (n, t) => { const { c, ...r } = GUION[n][1](t); return { ...r, flex: flex(c), c }; };
