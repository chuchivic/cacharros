/* El sonido, sintetizado y puesto al entrar. Va con el tiempo: al frenar baja de tono y se hunde; en el contacto cruje la goma, más grave cuanto más despacio gira la pelota;
   y en el instante en que no gira, nada. */
const sua = (a, b, v) => { v = Math.max(0, Math.min(1, (v - a) / (b - a))); return v * v * (3 - 2 * v) };
export function Sonido(boton, { CON, PARA, golpes }) {
  let c = null, ruido, sala, fin, aire, silba, cruje, grano, bajo, antes = null;
  const lazo = (tipo, q) => { const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = ruido; s.loop = true; f.type = tipo; f.Q.value = q; g.gain.value = 0; s.connect(f).connect(g).connect(fin); s.start(0, Math.random()); return { s, f, g } };
  const toque = (f, q, v, d) => { const s = c.createBufferSource(), i = c.createBiquadFilter(), g = c.createGain(), t = c.currentTime; s.buffer = ruido; i.type = 'bandpass'; i.frequency.value = f; i.Q.value = q; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0005, t + d); s.connect(i).connect(g); g.connect(fin); g.connect(sala); s.start(t, Math.random()); s.stop(t + d + .05) };
  const bombo = (a, b, v, d) => { const o = c.createOscillator(), g = c.createGain(), t = c.currentTime; o.frequency.setValueAtTime(a, t); o.frequency.exponentialRampToValueAtTime(b, t + d); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(v, t + .012); g.gain.exponentialRampToValueAtTime(.0004, t + d); o.connect(g); g.connect(fin); g.connect(sala); o.start(t); o.stop(t + d + .05) };
  /* el chirrido de una zapatilla, y el tiempo que se frena */
  const chirria = v => { const s = c.createBufferSource(), i = c.createBiquadFilter(), g = c.createGain(), t = c.currentTime, f = 2300 + Math.random() * 700; s.buffer = ruido; i.type = 'bandpass'; i.Q.value = 22; i.frequency.setValueAtTime(f, t); i.frequency.linearRampToValueAtTime(f * 1.22, t + .09); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + .02); g.gain.exponentialRampToValueAtTime(.0004, t + .12); s.connect(i).connect(g); g.connect(fin); g.connect(sala); s.start(t, Math.random()); s.stop(t + .15) };
  const frena = () => { const o = c.createOscillator(), i = c.createBiquadFilter(), g = c.createGain(), t = c.currentTime; o.type = 'sawtooth'; o.frequency.setValueAtTime(230, t); o.frequency.exponentialRampToValueAtTime(29, t + 2.4); i.type = 'lowpass'; i.frequency.setValueAtTime(900, t); i.frequency.exponentialRampToValueAtTime(70, t + 2.4); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.30, t + .12); g.gain.exponentialRampToValueAtTime(.0005, t + 2.6); o.connect(i).connect(g); g.connect(fin); g.connect(sala); o.start(t); o.stop(t + 2.7) };
  /* el remolino que prende: un golpe hondo y una llamarada que se abre */
  const prende = () => { const s = c.createBufferSource(), i = c.createBiquadFilter(), g = c.createGain(), t = c.currentTime; s.buffer = ruido; s.loop = true; i.type = 'bandpass'; i.Q.value = .8; i.frequency.setValueAtTime(110, t); i.frequency.exponentialRampToValueAtTime(1500, t + 1.5); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.55, t + .5); g.gain.exponentialRampToValueAtTime(.0005, t + 2.8); s.connect(i).connect(g); g.connect(fin); g.connect(sala); s.start(t, Math.random()); s.stop(t + 2.9); bombo(66, 31, .8, 2) };
  /* la pelota en llamas que se va, y la lámpara: chispazo y zumbido */
  const vuela = () => { const s = c.createBufferSource(), i = c.createBiquadFilter(), g = c.createGain(), t = c.currentTime; s.buffer = ruido; s.loop = true; i.type = 'bandpass'; i.Q.value = 1.1; i.frequency.setValueAtTime(1700, t); i.frequency.exponentialRampToValueAtTime(130, t + 3.6); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.24, t + .35); g.gain.exponentialRampToValueAtTime(.0005, t + 3.9); s.connect(i).connect(g); g.connect(fin); g.connect(sala); s.start(t, Math.random()); s.stop(t + 4) };
  const zumba = (v, d) => { const o = c.createOscillator(), i = c.createBiquadFilter(), g = c.createGain(), t = c.currentTime; o.type = 'sawtooth'; o.frequency.value = 100; i.type = 'bandpass'; i.frequency.value = 900; i.Q.value = .8; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0004, t + d); o.connect(i).connect(g); g.connect(fin); o.start(t); o.stop(t + d + .05); toque(4200, 9, .5, .02) };
  const pega = f => { toque(f, 6, 1.7, .06); toque(f * 2.4, 4, .6, .03); bombo(230, 130, .30, .07) };
  const SUENA = { mesa: () => { toque(1150, 5, 1.6, .07); toque(420, 3, .8, .09) }, suelo: () => { toque(720, 4, .9, .07); toque(250, 2, .6, .08) }, pim: () => pega(980), suela: () => chirria(.22), frena, prende: r => r < .5 && prende(), cometa: r => r < .5 && vuela(), pam: () => pega(820), chispa: () => zumba(.10, .12), lampara: () => { zumba(.12, 1.1); bombo(70, 48, .25, .4) }, entra: r => r > .5 ? pega(820) : bombo(92, 30, .8, 2.6), sale: r => { if (r <= .5) { bombo(48, 74, .45, 1.5); toque(260, 1.5, .5, .9) } } };
  function abre() {
    c = new AudioContext; const n = c.sampleRate; ruido = c.createBuffer(1, n * 2, n); const d = ruido.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const tope = c.createDynamicsCompressor(); fin = c.createGain(); fin.connect(tope).connect(c.destination);
    const im = c.createBuffer(2, n * 2, n); for (let k = 0; k < 2; k++) { const a = im.getChannelData(k); let v = 0; for (let i = 0; i < a.length; i++) { v += (Math.random() * 2 - 1 - v) * .4; a[i] = v * (1 - i / a.length) ** 3.5 } } sala = c.createConvolver(); sala.buffer = im; const gs = c.createGain(); gs.gain.value = .5; sala.connect(gs).connect(fin);
    aire = lazo('lowpass', .7); silba = lazo('bandpass', 1.4); cruje = lazo('bandpass', 5); grano = c.createOscillator(); grano.type = 'sawtooth'; const gg = c.createGain(); gg.gain.value = 0; grano.connect(gg).connect(cruje.g.gain); grano.g = gg; grano.start();
    bajo = c.createOscillator(); bajo.type = 'triangle'; bajo.g = c.createGain(); bajo.g.gain.value = 0; bajo.connect(bajo.g).connect(fin); bajo.start(); antes = null;
  }
  /* en cada cuadro: el instante, cuánto corre el tiempo, las vueltas por segundo, si está en marcha y cuánto remolino hay */
  function sigue(t, r, giro, anda, remo = 0, fuego = 0) {
    if (!c) return; const ya = c.currentTime, a = (p, v, k = .05) => p.setTargetAtTime(v, ya, k), v = anda ? 1 : 0, g = Math.min(1, Math.abs(giro) / 50), len = Math.min(1, -Math.log(r) / 9.4), dentro = t > 0 && t < CON ? Math.sin(Math.PI * t / CON) ** .5 : 0;
    a(fin.gain, 1 - Math.exp(-(((t - PARA) / .00005) ** 2)), .03);
    a(aire.f.frequency, 60 + 620 * (1 - len) ** 1.6); a(aire.g.gain, v * (.05 + .10 * len));
    a(silba.f.frequency, 90 + 1500 * r ** .35 + 420 * remo * g); a(silba.g.gain, v * ((1 - dentro) * .10 * Math.exp(-Math.abs(t) / .05) + .16 * remo * g + .05 * fuego));
    a(cruje.f.frequency, 70 + 230 * g); a(cruje.g.gain, v * dentro * .42 * g); a(grano.g.gain, v * dentro * .38 * g); a(grano.frequency, 3 + 24 * g);
    a(bajo.frequency, 30 + 26 * g); a(bajo.g.gain, v * (.20 * dentro * g + .07 * len * (1 - dentro)));
    if (anda && antes !== null && t > antes) for (const [x, tipo] of golpes) if (antes < x && t >= x && t - antes < .3) { if (tipo === 'frena' && r > .95) continue; SUENA[tipo](r); api.suena.push(tipo); if (api.suena.length > 40) api.suena.shift() }
    antes = t;
  }
  boton.onclick = () => { if (c) { c.close(); c = null } else try { abre() } catch { c = null } boton.setAttribute('aria-pressed', !!c) };
  // El sonido viene puesto: arranca con el primer toque o tecla, que es cuando el navegador deja.
  for (const t of ['pointerup', 'touchend', 'keydown']) addEventListener(t, () => { if (boton.getAttribute('aria-pressed') !== 'true') return; if (c) { if (!document.hidden) c.resume() } else try { abre() } catch { c = null; boton.setAttribute('aria-pressed', false) } }, true);
  document.addEventListener('visibilitychange', () => { if (c) document.hidden ? c.suspend() : c.resume() });
  const api = { suena: [], sigue, toca(x) { if (c) { SUENA[x](1); api.suena.push(x) } }, get nivel() { return c && { fin: fin.gain.value, cruje: cruje.g.gain.value, aire: aire.f.frequency.value } } };
  return api;
}
