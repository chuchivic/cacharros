/* Sonido de Jardín de la tortuga. Todo se genera aquí con Web Audio, sin grabaciones.
   Un colchón de acordes lentos, el aire, la cascada, gotas en el estanque, campanillas, un cuenco,
   el canto de la tortuga, su brazada (que respira con las aletas), pájaros de día y grillos de noche.
   Cambia con la hora, el viento y lo cerca que esté la cámara. */
'use strict';
function crearSonido(ac) {
  const rnd = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.random() * a.length | 0];
  const clamp = v => Math.max(0, Math.min(1, v)), sstep = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
  const G = (v, to) => { const g = ac.createGain(); g.gain.value = v; if (to) g.connect(to); return g; };
  const F = (type, f, q, to) => { const n = ac.createBiquadFilter(); n.type = type; n.frequency.value = f; n.Q.value = q; if (to) n.connect(to); return n; };
  const pan = (p, to) => { if (!ac.createStereoPanner) return G(1, to); const n = ac.createStereoPanner(); n.pan.value = p; n.connect(to); return n; };

  /* salida: volumen general, compresor suave y una sala grande */
  const comp = ac.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 3; comp.attack.value = .02; comp.release.value = .4; comp.connect(ac.destination);
  const master = G(0, comp), dry = G(1, master), sala = ac.createConvolver(), wet = G(.9, master), rev = G(1, sala); sala.connect(wet);
  { const n = ac.sampleRate * 4.5 | 0, ir = ac.createBuffer(2, n, ac.sampleRate);
    for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); let y = 0; for (let i = 0; i < n; i++) { const k = i / n; y += (rnd(-1, 1) - y) * (.6 - .45 * k); d[i] = y * Math.pow(1 - k, 3.2) * Math.min(1, i / 600) * .42; } }
    sala.buffer = ir; }
  const envio = (a, b) => { const g = G(1); g.connect(G(a, dry)); g.connect(G(b, rev)); return g; };

  /* ruidos en bucle: claro (agua) y grave (aire) */
  const bucle = grave => { const n = ac.sampleRate * 7 | 0, b = ac.createBuffer(2, n, ac.sampleRate);
    for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); let y = 0; for (let i = 0; i < n; i++) { const w = rnd(-1, 1); y = grave ? (y + .02 * w) / 1.02 : w; d[i] = grave ? y * 3.2 : y * .5; }
      const f = ac.sampleRate / 10 | 0; for (let i = 0; i < f; i++) { const k = i / f; d[i] = d[i] * Math.sqrt(k) + d[n - f + i] * Math.sqrt(1 - k); } }  // sin salto al repetir
    const s = ac.createBufferSource(); s.buffer = b; s.loop = true; s.loopEnd = (n - (ac.sampleRate / 10 | 0)) / ac.sampleRate; s.start(); return s; };
  const claro = bucle(false), grave = bucle(true);
  const capa = (src, filtros, a, b) => { const g = G(0); g.connect(envio(a, b)); let to = g; for (const [t, f, q] of filtros.slice().reverse()) to = F(t, f, q, to); src.connect(to); return { g, f: to }; };
  const aire = capa(grave, [['lowpass', 520, .6]], 1, .25);
  const silbo = capa(claro, [['bandpass', 640, 3]], .7, .6);
  const agua = capa(claro, [['highpass', 500, .5], ['lowpass', 2600, .4]], 1, .2);
  const brazada = capa(grave, [['lowpass', 260, .9]], 1, .5);

  /* colchón: acordes que se funden unos en otros */
  const ACORDES = [[73.42, 146.83, 220, 277.18, 329.63], [61.74, 123.47, 185, 220, 293.66], [49, 146.83, 196, 246.94, 370], [55, 164.81, 220, 246.94, 329.63]];
  const colchon = envio(.55, .6), tono = F('lowpass', 900, .3, colchon);
  let acorde = 0, sigAcorde = 0;
  const tocaAcorde = t => {
    ACORDES[acorde++ % ACORDES.length].forEach((f, i) => {
      const g = G(0, pan((i % 2 ? 1 : -1) * i * .14, tono)), v = i ? .034 : .07;
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 7); g.gain.setValueAtTime(v, t + 15); g.gain.linearRampToValueAtTime(0, t + 24);
      for (const [tipo, d] of i ? [['sine', -3], ['triangle', 4]] : [['sine', 0], ['sine', 3]]) { const o = ac.createOscillator(); o.type = tipo; o.frequency.value = f; o.detune.value = d + rnd(-1.5, 1.5); o.connect(g); o.start(t); o.stop(t + 24.1); }
    });
  };

  /* un golpe: oscilador con ataque corto y caída larga */
  const nota = (to, f, t, v, ataque, dura, f2) => {
    const o = ac.createOscillator(), g = G(0, to); o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dura * .7);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + ataque); g.gain.exponentialRampToValueAtTime(.0001, t + dura); o.connect(g); o.start(t); o.stop(t + dura + .05);
  };
  const PENTA = [587.33, 659.25, 739.99, 880, 987.77, 1174.66, 1318.51, 1479.98];  // re pentatónica
  const campanillas = (t, n) => { const to = pan(rnd(-.7, .7), envio(.35, .8)); let i = Math.random() * PENTA.length | 0;
    for (let k = 0; k < n; k++) { const f = PENTA[i], u = t + k * rnd(.14, .5), v = rnd(.018, .042); nota(to, f, u, v, .004, 3.2); nota(to, f * 2.76, u, v * .28, .002, 1.1); nota(to, f * 5.4, u, v * .1, .002, .4);
      i = Math.max(0, Math.min(PENTA.length - 1, i + pick([-2, -1, 1, 1, 2]))); } };
  const cuenco = t => { const to = envio(.6, .7), f = pick([146.83, 164.81, 220]); for (const [m, v, d] of [[1, .085, 14], [1.004, .06, 14], [2.71, .028, 9], [5.12, .009, 5]]) nota(to, f * m, t, v, .03, d); };
  const gota = (t, v) => { const f = rnd(380, 900); nota(pan(rnd(-.5, .5), envio(.8, .5)), f, t, v, .004, .22, f * rnd(1.7, 2.4)); };
  /* la tortuga: un canto grave, lento, que resbala entre dos notas */
  const canto = t => {
    const to = pan(rnd(-.3, .3), envio(.3, 1)), o = ac.createOscillator(), o2 = ac.createOscillator(), g = G(0, to), vib = ac.createOscillator(), vg = G(0), n = [110, 146.83, 164.81, 220, 246.94];
    const a = pick(n), b = pick(n.filter(x => x !== a)), c = pick([a, 146.83, 110]), d = rnd(5.5, 7.5);
    for (const [osc, m] of [[o, 1], [o2, 2]]) { osc.frequency.setValueAtTime(a * m * .94, t); osc.frequency.exponentialRampToValueAtTime(a * m, t + 1); osc.frequency.setTargetAtTime(b * m, t + d * .3, .5); osc.frequency.setTargetAtTime(c * m, t + d * .68, .6); }
    vib.frequency.value = 4.3; vg.gain.setValueAtTime(0, t); vg.gain.linearRampToValueAtTime(a * .012, t + d * .6); vib.connect(vg); vg.connect(o.frequency); vg.connect(o2.frequency);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.075, t + 1.8); g.gain.linearRampToValueAtTime(.05, t + d * .7); g.gain.linearRampToValueAtTime(0, t + d);
    o.connect(g); o2.connect(G(.12, g)); for (const x of [o, o2, vib]) { x.start(t); x.stop(t + d + .1); }
  };
  const pajaro = (t, v) => { const to = pan(rnd(-.8, .8), envio(.45, .7)), f = rnd(2100, 3400);
    if (Math.random() < .3) { nota(to, f * .62, t, v, .12, .75, f * .66); [1, .84, 1.12].forEach((m, i) => nota(to, f * .75 * m, t + .85 + i * .13, v * .9, .015, .16, f * .75 * m * 1.18)); }  // silbido y remate
    else { const sube = pick([1.35, .72, 1.18]); for (let k = 0, n = 2 + Math.random() * 4 | 0, p = rnd(.09, .17); k < n; k++) nota(to, f * rnd(.97, 1.03), t + k * p, v * rnd(.6, 1), .012, .085, f * sube); } };
  const grillo = t => { const to = pan(rnd(-.9, .9), envio(.6, .35)), f = rnd(4100, 4700), v = rnd(.004, .01);
    for (let k = 0; k < 4; k++) for (let j = 0; j < 3; j++) nota(to, f, t + k * .42 + j * .034, v, .006, .028); };

  const sig = {};
  const cada = (k, t, a, b, fn) => { if (!(k in sig)) sig[k] = t + rnd(0, a); if (t >= sig[k]) { fn(t + .05); sig[k] = t + rnd(a, b); } };

  return {
    master,
    /* v: { hora, viento, cerca (0 lejos, 1 encima), fase (la de las aletas) } */
    tick(v) {
      const t = ac.currentTime, h = v.hora, noche = 1 - sstep(4.9, 5.8, h) * (1 - sstep(18.6, 19.6, h));
      const alba = sstep(5, 5.7, h) * (1 - sstep(8, 10, h)), tarde = sstep(16.5, 17.5, h) * (1 - sstep(18.8, 19.5, h));
      const viento = Math.min(2.5, v.viento), racha = .7 + .3 * Math.sin(t * .23) * Math.sin(t * .071 + 1), cerca = clamp(v.cerca);
      const a = (p, x, k = .6) => p.setTargetAtTime(x, t, k);
      a(aire.g.gain, (.07 + .13 * viento * racha) * (1.15 - .45 * cerca), 1.2);
      a(silbo.g.gain, .012 * viento * viento * racha * racha, 1.5); a(silbo.f.frequency, 460 + 420 * racha, 1.5);
      a(agua.g.gain, .012 + .085 * cerca * cerca);
      a(brazada.g.gain, .04 + .5 * Math.pow(Math.max(0, Math.sin(v.fase - .9)), 2), .35); a(brazada.f.frequency, 170 + 170 * Math.max(0, Math.sin(v.fase - .9)), .35);
      a(tono.frequency, 1500 - 850 * noche + 300 * tarde, 3);
      while (sigAcorde < t + 1) { tocaAcorde(Math.max(sigAcorde, t + .05)); sigAcorde = Math.max(sigAcorde, t + .05) + 15; }
      cada('campanas', t, 5 / (.3 + viento), 16 / (.3 + viento), u => campanillas(u, 1 + Math.random() * 4 | 0));
      cada('cuenco', t, 28, 55, cuenco);
      cada('canto', t, 22, 48, canto);
      cada('gota', t, .5, 4.5 - 3 * cerca, u => gota(u, .012 + .035 * cerca));
      cada('pajaro', t, 1.2, 4, u => { if (Math.random() < Math.max(alba, tarde * .4, (1 - noche) * .2)) pajaro(u, (.012 + .02 * cerca)); });
      cada('grillo', t, .5, 1.8, u => { if (Math.random() < noche) grillo(u); });
    }
  };
}

/* El botón. El sonido viene puesto, pero el navegador no deja sonar hasta el primer toque o tecla. */
(() => {
  const boton = document.getElementById('sonido'), AC = window.AudioContext || window.webkitAudioContext;
  if (!boton) return;
  if (!AC) { boton.hidden = true; return; }
  let ac, son, reloj, apagado, puesto = false;
  const estado = () => { const j = window.jardin; if (!j) return { hora: 6.9, viento: 1, cerca: .3, fase: 0 };
    const p = j.camera.position, d = Math.hypot(p.x - 46, p.y - 18, p.z - 16);   // hasta la cascada
    return { hora: j.S.hour, viento: j.S.wind, cerca: (230 - d) / 190, fase: j.anim * .62 }; };
  const tick = () => { if (ac.state === 'running') son.tick(estado()); };
  const poner = o => {
    puesto = o; boton.setAttribute('aria-pressed', o); boton.querySelector('span').textContent = o ? 'Quitar sonido' : 'Poner sonido';
    clearTimeout(apagado);
    if (o) {
      if (!ac) { if (navigator.audioSession) navigator.audioSession.type = 'playback'; ac = new AC(); son = crearSonido(ac); }   // en iPhone, suena aunque esté en silencio
      ac.resume(); clearInterval(reloj); reloj = setInterval(tick, 100);
      son.master.gain.cancelScheduledValues(ac.currentTime); son.master.gain.setTargetAtTime(.9, ac.currentTime, 1.2);
    } else if (ac) {
      son.master.gain.cancelScheduledValues(ac.currentTime); son.master.gain.setTargetAtTime(0, ac.currentTime, .25);
      apagado = setTimeout(() => { clearInterval(reloj); ac.suspend(); }, 1200);
    }
  };
  boton.onclick = () => poner(!puesto);
  for (const t of ['pointerup', 'touchend', 'keydown']) addEventListener(t, () => { if (boton.getAttribute('aria-pressed') === 'true' && !document.hidden) poner(true); }, true);
  addEventListener('keydown', e => { if ((e.key === 'm' || e.key === 'M') && !e.metaKey && !e.ctrlKey && !e.target.closest?.('input,select')) poner(!puesto); });
  document.addEventListener('visibilitychange', () => { if (puesto) document.hidden ? ac.suspend() : ac.resume(); });
})();
