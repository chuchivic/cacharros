// La plumilla: un rasguido de ruido filtrado. Sumado miles de veces suena a lluvia, y al llegar al negro se corta.
import { SALE, NEGRO, VUELVE } from './guion.js';
let ctx, master, capas = [], sueltos = [], corte, antes = 0, brio = 0, ultimo = -1, mudo = true;
const az = Math.random;
/** Un trazo: aire de papel, vibración de la punta y dos chasquidos, al apoyar y al levantar. */
function rasgo(n, sr, brillo) { const o = new Float32Array(n), f0 = 1500 + brillo * 2600, w = 2 * Math.PI * f0 / sr, r = 0.86, a1 = 2 * r * Math.cos(w), a2 = -r * r; let y1 = 0, y2 = 0, g = 0, tm = 0; for (let i = 0; i < n; i++) { const u = i / n; if (--tm < 0) { tm = sr / (90 + 260 * az()); g = 0.35 + 0.65 * az(); } const x = (az() * 2 - 1) * g, y = x + a1 * y1 + a2 * y2; y2 = y1; y1 = y; o[i] = y * 0.16 * Math.min(1, u * 14) * Math.pow(1 - u, 0.7) * (0.65 + 0.35 * Math.sin(u * 9 + brillo * 6)); } return o; }
function prepara() {
  ctx = new (window.AudioContext || window.webkitAudioContext)(); const sr = ctx.sampleRate; master = ctx.createGain(); master.gain.value = 0; corte = ctx.createGain(); const lim = ctx.createDynamicsCompressor(); lim.threshold.value = -14; corte.connect(master); master.connect(lim); lim.connect(ctx.destination);
  const R = Array.from({ length: 14 }, (_, i) => rasgo((0.05 + 0.24 * az()) * sr | 0, sr, i / 14));
  sueltos = Array.from({ length: 5 }, (_, i) => { const d = rasgo((0.26 + i * 0.09) * sr | 0, sr, 0.25 + i * 0.12), b = ctx.createBuffer(1, d.length, sr); b.copyToChannel(d, 0); return b; });
  // Tres capas en bucle: unas pocas plumas, cientos y miles por segundo
  capas = [[5, 9, 0.8], [4, 130, 0.3], [3.1, 2300, 0.085]].map(([seg, dens, vol]) => { const n = seg * sr | 0, b = ctx.createBuffer(2, n, sr); for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); for (let k = seg * dens | 0; k--;) { const g = R[az() * 14 | 0], o = az() * n | 0, v = vol * (0.3 + az()), m = dens > 1000 ? Math.min(g.length, 1800) : g.length; for (let i = 0; i < m; i++) d[(o + i) % n] += g[i] * v; } } const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = b; s.loop = true; g.gain.value = 0; s.connect(g); g.connect(corte); s.start(); return g; });
}
export const sonido = {
  get mudo() { return mudo; },
  enciende() { if (mudo) this.cambia(); else if (!document.hidden) ctx.resume(); },
  cambia() { mudo = !mudo; if (!ctx) prepara(); if (!mudo) ctx.resume(); master.gain.setTargetAtTime(mudo ? 0 : 0.9, ctx.currentTime, 0.05); return !mudo; },
  /** Un trazo suelto. */
  raya(v = 1, cuando = 0) { if (mudo || !ctx) return; const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = sueltos[az() * sueltos.length | 0]; s.playbackRate.value = 0.85 + az() * 0.35; g.gain.value = v; s.connect(g); g.connect(master); s.start(ctx.currentTime + cuando); },
  /** Una jugada: la suya, larga, y detrás todas las demás. */
  jugada(k) { this.raya(1.1); if (!mudo && ctx) { const c = capas[Math.min(2, k >> 1)], t = ctx.currentTime; corte.gain.setValueAtTime(1, t); for (let i = 0; i < 6; i++) this.raya(0.4, 0.12 + az() * 0.7); if (k) { c.gain.cancelScheduledValues(t); c.gain.setTargetAtTime(0.75, t + 0.15, 0.12); c.gain.setTargetAtTime(0, t + 0.7 + k * 0.35, 0.3); } } },
  /** En cada fotograma del recorrido. Pasado el negro no hay nada, ni a la vuelta. */
  sigue(t, dt) {
    if (!ctx || mudo) { antes = t; return; } const v = Math.abs(t - antes) / Math.max(1, dt) * 1000; antes = t; brio += (Math.min(1, v * 1.6) - brio) * (1 - Math.exp(-dt / (v * 1.6 > brio ? 60 : 500)));
    const negro = t >= NEGRO, u = Math.min(1, Math.max(0, (t - 0.1) / (NEGRO - 0.6))), T = ctx.currentTime;
    if (negro !== ultimo) { ultimo = negro; corte.gain.cancelScheduledValues(T); corte.gain.setTargetAtTime(negro ? 0 : 1, T, 0.002); }
    const lleva = negro ? 0 : (t > SALE ? 0.3 + 0.7 * brio : brio), a = [Math.max(0, 1 - u * 2.2) * Math.min(1, u * 30), Math.max(0, 1 - Math.abs(u - 0.42) * 2.6), Math.max(0, (u - 0.38) / 0.62) ** 1.4]; capas.forEach((g, i) => g.gain.setTargetAtTime(a[i] * lleva * [0.8, 0.9, 1.25][i], T, negro ? 0.002 : 0.08));
  },
  calla(q) { if (ctx) { if (q) ctx.suspend(); else if (!mudo) ctx.resume(); } },
  /** Para las pruebas: volumen de cada capa y del corte. */
  get niveles() { return ctx ? { capas: capas.map((g) => g.gain.value), corte: corte.gain.value } : null; },
};
