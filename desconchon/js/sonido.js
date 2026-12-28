// Todo sintetizado: la gota, remover, la brocha en la pared, el interruptor y un final corto.
let ctx, sale, ruido, roce, quiere = true;
export function despierta() {
  if (!quiere) return;
  if (!ctx) { const C = window.AudioContext || window.webkitAudioContext; if (!C) return; ctx = new C(); sale = ctx.createGain(); sale.gain.value = .8; sale.connect(ctx.destination);
    ruido = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate); const d = ruido.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = ruido; s.loop = true; f.type = 'bandpass'; f.Q.value = 1.4; g.gain.value = 0; s.connect(f).connect(g).connect(sale); s.start(); roce = { f, g }; }
  if (ctx.state !== 'running' && !document.hidden) ctx.resume();
}
export const activa = si => { quiere = si; if (si) despierta(); else ctx?.suspend(); };
document.addEventListener('visibilitychange', () => { if (document.hidden) ctx?.suspend(); else if (quiere) ctx?.resume(); });
const listo = () => { despierta(); return ctx && quiere; };
const nota = (hz, t, dura, vol, baja = 1, sube = .006) => { const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.setValueAtTime(hz, t); o.frequency.exponentialRampToValueAtTime(hz * baja, t + dura); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + sube); g.gain.exponentialRampToValueAtTime(.0001, t + dura); o.connect(g).connect(sale); o.start(t); o.stop(t + dura + .02); };
export function gota() { if (!listo()) return; const t = ctx.currentTime + .005, k = .9 + Math.random() * .25; nota(210 * k, t, .09, .22, .55); nota(520 * k, t + .04, .06, .07, 1.7, .003); }
export function frota(d, seca) { if (!listo()) return; const t = ctx.currentTime, v = Math.min(1, d / 22); roce.f.frequency.setTargetAtTime(seca ? 1500 + 900 * v : 420 + 380 * v, t, .03); roce.g.gain.setTargetAtTime((seca ? .11 : .2) * v * (.7 + .5 * Math.random()), t, .02); roce.g.gain.setTargetAtTime(0, t + .07, .05); }
export function clic() { if (!listo()) return; const t = ctx.currentTime + .005; nota(1900, t, .025, .16, .5, .001); nota(300, t, .05, .2, .6, .001); nota(1300, t + .045, .03, .1, .5, .001); }
export function bien() { if (!listo()) return; const t = ctx.currentTime; nota(294, t, .9, .09, 1, .03); nota(440, t + .12, 1.1, .08, 1, .03); }
export function mal() { if (!listo()) return; const t = ctx.currentTime; nota(196, t, .35, .09, .94, .02); }
export function final() { if (!listo()) return; const t = ctx.currentTime; [220, 277, 330, 440].forEach((h, i) => { nota(h, t + i * .16, 2, .09, 1, .05); nota(h * 2.004, t + i * .16, 1.2, .02, 1, .05); }); }
