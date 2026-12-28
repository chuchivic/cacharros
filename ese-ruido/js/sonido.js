// El ruido (una gota en un cazo), el arañazo de la llave y dos avisos. Todo sintetizado.
let ctx, sale, quiere = true, aranazo;
const listo = () => ctx && quiere && ctx.state === 'running';
export function despierta() {
  if (!quiere) return;
  if (!ctx) {
    const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
    ctx = new C(); sale = ctx.createGain(); sale.gain.value = .8; sale.connect(ctx.destination);
    // Un poco de casa vacía
    const eco = ctx.createConvolver(), n = ctx.sampleRate * .9 | 0, b = ctx.createBuffer(2, n, ctx.sampleRate);
    for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 4; }
    eco.buffer = b; const g = ctx.createGain(); g.gain.value = .16; sale.connect(eco).connect(g).connect(ctx.destination);
    const r = ctx.createBufferSource(), rb = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate), d = rb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    r.buffer = rb; r.loop = true; const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 1.2; const v = ctx.createGain(); v.gain.value = 0; r.connect(f).connect(v).connect(sale); r.start(); aranazo = { f, v };
  }
  if (ctx.state !== 'running' && !document.hidden) ctx.resume();
}
export const activa = si => { quiere = si; if (si) despierta(); else ctx?.suspend(); };
document.addEventListener('visibilitychange', () => { if (document.hidden) ctx?.suspend(); else if (quiere) ctx?.resume(); });
const nota = (hz, t, dura, vol, baja = 1) => { const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.setValueAtTime(hz, t); o.frequency.exponentialRampToValueAtTime(hz * baja, t + dura);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .003); g.gain.exponentialRampToValueAtTime(.0001, t + dura); o.connect(g).connect(sale); o.start(t); o.stop(t + dura + .02); };
export function toc(vol = 1) { if (!listo()) return; const t = ctx.currentTime + .01, k = .97 + Math.random() * .06;
  nota(190 * k, t, .12, .5 * vol, .6); nota(640 * k, t, .3, .22 * vol, .97); nota(1490 * k, t, .2, .1 * vol); nota(2570 * k, t, .1, .05 * vol); }
export function rompe() { if (!listo()) return; const t = ctx.currentTime; [2300, 3100, 1700, 2700].forEach((h, i) => nota(h, t + i * .035, .16, .07)); }
export function acierto() { if (!listo()) return; const t = ctx.currentTime; [392, 494, 587].forEach((h, i) => nota(h, t + i * .09, .55, .13)); }
export function araña(v, tono) { if (!listo()) return; const t = ctx.currentTime; aranazo.f.frequency.setTargetAtTime(tono, t, .02); aranazo.v.gain.setTargetAtTime(v, t, .015); aranazo.v.gain.setTargetAtTime(0, t + .06, .04); }
