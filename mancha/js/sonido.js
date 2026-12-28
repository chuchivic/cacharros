// Pintura húmeda, sintetizada: ruido con burbujas que se pegan y se sueltan, y un fondo grave. Cuanto más se traga la mancha, más grave y más largo.
let ctx, sale, ruido, quiere = true;
export function despierta() {
  if (!quiere) return;
  if (!ctx) {
    const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
    ctx = new C(); sale = ctx.createGain(); sale.gain.value = .8; sale.connect(ctx.destination);
    ruido = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate); const d = ruido.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  if (ctx.state !== 'running' && !document.hidden) ctx.resume();
}
export const activa = si => { quiere = si; if (si) despierta(); else ctx?.suspend(); };
document.addEventListener('visibilitychange', () => { if (document.hidden) ctx?.suspend(); else if (quiere) ctx?.resume(); });
const listo = () => { despierta(); return ctx && quiere; };
const nota = (hz, t, dura, vol, baja = 1, sube = .008) => { const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.setValueAtTime(hz, t); o.frequency.exponentialRampToValueAtTime(hz * baja, t + dura);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + sube); g.gain.exponentialRampToValueAtTime(.0001, t + dura); o.connect(g).connect(sale); o.start(t); o.stop(t + dura + .02); };

// Un soplo de ruido filtrado: la base del tubo que respira, de la tela y de la brocha
const soplo = (t, dura, de, a, vol, q = 1.5, tipo = 'bandpass') => { const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = ruido; f.type = tipo; f.Q.value = q;
  f.frequency.setValueAtTime(de, t); f.frequency.exponentialRampToValueAtTime(a, t + dura); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + dura * .3); g.gain.linearRampToValueAtTime(0, t + dura); s.connect(f).connect(g).connect(sale); s.start(t, Math.random()); s.stop(t + dura + .02); };
export function hueco() { if (!listo()) return; const t = ctx.currentTime + .01; soplo(t, .2, 1900, 900, .1, 4); nota(110, t, .14, .1, .7); }   // apretar y que solo salga aire
export function lienzo() { if (!listo()) return; const t = ctx.currentTime + .01; nota(92, t, .16, .18, .6, .004); soplo(t, .08, 500, 260, .12); }   // un dedo en la tela
export function barrido() { if (!ctx || !quiere) return; const t = ctx.currentTime + .02; for (let i = 0; i < 4; i++) soplo(t + i * .2, .34, i % 2 ? 2100 : 800, i % 2 ? 800 : 2100, .07, .9); }   // la brocha al poner el tablero
export function poco(n) { if (!listo()) return; const t = ctx.currentTime + .45; nota(n === 1 ? 392 : 330, t, .22, .07, .97, .006); if (n === 1) nota(392, t + .16, .3, .07, .97, .006); }
export function pasta(comidas, destapa) {
  if (!listo()) return;
  if (destapa) { const c = ctx.currentTime + .005; nota(1500, c, .035, .07, .5, .002); nota(620, c + .05, .05, .06, .6, .002); }   // el tapón
  const t = ctx.currentTime + .01, k = Math.min(1, Math.sqrt(comidas / 22)), dura = .28 + .6 * k, hz = 1250 - 780 * k;
  const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = ruido; f.type = 'bandpass'; f.Q.value = 2.6;
  f.frequency.setValueAtTime(hz * .6, t); f.frequency.exponentialRampToValueAtTime(hz * 1.5, t + dura * .35); f.frequency.exponentialRampToValueAtTime(hz * .5, t + dura);
  g.gain.setValueAtTime(0, t); const pasos = Math.ceil(dura / .032);
  for (let i = 1; i <= pasos; i++) { const u = i / pasos; g.gain.linearRampToValueAtTime((.12 + .2 * Math.random()) * Math.sin(Math.PI * Math.min(1, u * .9 + .1)) * (.6 + .4 * k), t + u * dura); }
  g.gain.linearRampToValueAtTime(0, t + dura + .05); s.connect(f).connect(g).connect(sale); s.start(t, Math.random()); s.stop(t + dura + .1);
  if (comidas) { nota(150 - 70 * k, t, .16 + .3 * k, .16 + .2 * k, .6);
    for (let i = Math.min(9, comidas); i--;) nota((300 + 420 * Math.random()) * (1 - .4 * k), t + Math.random() * dura, .05, .05, 1.9, .004); }   // burbujas: suben de tono al romper
}
export function remate() { if (!listo()) return; const t = ctx.currentTime + .75; [196, 247, 294, 392].forEach((h, i) => { nota(h, t + i * .13, 1.7, .1, 1, .05); nota(h * 2.003, t + i * .13, 1.1, .025, 1, .05); }); }
export function seco() { if (!listo()) return; const t = ctx.currentTime + .6; nota(165, t, .5, .16, .8, .02); nota(131, t + .2, .8, .16, .85, .02); }
