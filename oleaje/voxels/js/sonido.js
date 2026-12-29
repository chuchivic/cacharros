// Relámpagos y sonido de ../../oleaje.js, sin cambios: Web Audio, sin archivos.
// ----------------------- rayos -----------------------
// Con la tormenta, cada 3 a 9 s cae un relámpago en un punto del cielo cercano a lo que mira la cámara: destello doble que ilumina nubes,
// agua y espuma (uFlash) y, casi siempre, un rayo ramificado (uBolt = acimut, semilla, hay rayo)
const FL = { t: -1, next: 3, hold: false };
function flashStart() {
  const c = camera.position, az = Math.atan2(cam.look.x - c.x, cam.look.z - c.z) + (Math.random() - 0.5) * 0.9;
  U.uBolt.value.set(az, Math.random() * 50, Math.random() < 0.8 ? 1 : 0); FL.t = 0;
  sndThunder(Math.random());
}
function flashStep(dt) {
  if (U.uStorm.value < 0.5) { U.uFlash.value = 0; FL.t = -1; return; }
  if (FL.t < 0) { FL.next -= dt; if (FL.next <= 0) flashStart(); }
  else { FL.t += dt; if (FL.t > 1.3) { FL.t = -1; FL.next = 3 + Math.random() * 6; } }
  const t = FL.t;
  U.uFlash.value = FL.hold ? 1 : t < 0 ? 0 : Math.min(1, Math.exp(-t * 9) + 0.7 * Math.exp(-Math.pow((t - 0.17) * 9, 2))) * 0.95;
}
// ----------------------- sonido -----------------------
// Todo se sintetiza con Web Audio (sin archivos). Cada escena tiene su ambiente:
//  - mar: marejada que llega y se retira (la altura y el ritmo siguen al oleaje y al viento), rumor grave, viento y gaviotas
//  - rocas: lo mismo con más cuerpo y, cuando una ola choca contra la roca, un estruendo con su espuma (lo dispara el detector de choques)
//  - piscina: agua que lame y chapotea según lo agitado que esté el vaso (movimiento, inclinación, sacudida y choques con las paredes), pájaros de día y grillos al atardecer
//  - en todas: viento según el slider, chapoteo al tocar el agua, ola gigante, lluvia y truenos
// La lluvia es un manto suave con miles de gotas encima, y cada gota es un granito de ruido. En el agua no hay ningún tono (senos): sonaban a campanillas y a glu-glu.
// El navegador no deja sonar hasta el primer gesto del usuario.
const SND = { ctx: null, m: null, g: {}, wf: null, pk: null, br: null, n: 0, t: 0, ag: 0, nWave: 0, nGull: 0, nBird: 0, nSlosh: 0, tImp: 0, tCrash: 0, tSplash: 0, mano: 0, tMano: -9, pMano: null };
const sndRnd = (a, b) => a + Math.random() * (b - a);
function sndBuf(ctx, secs, fn) { // buffer estéreo con los dos canales distintos
  const n = Math.floor(ctx.sampleRate * secs), b = ctx.createBuffer(2, n, ctx.sampleRate);
  for (let c = 0; c < 2; c++) fn(b.getChannelData(c), n);
  return b;
}
function sndLoop(ctx, buf, node) {
  const s = ctx.createBufferSource(); s.buffer = buf; s.loop = true; s.connect(node); s.start(0, Math.random() * buf.duration); return s;
}
function sndPinkFn(d, n) { // ruido rosa (Paul Kellet): más grave y natural que el blanco
  let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
  for (let i = 0; i < n; i++) {
    const w = Math.random() * 2 - 1;
    b0 = 0.99886 * b0 + w * 0.0555179; b1 = 0.99332 * b1 + w * 0.0750759; b2 = 0.969 * b2 + w * 0.153852; b3 = 0.8665 * b3 + w * 0.3104856; b4 = 0.55 * b4 + w * 0.5329522; b5 = -0.7616 * b5 - w * 0.016898;
    d[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.11; b6 = w * 0.115926;
  }
}
function sndBrownFn(d, n) { let l = 0; for (let i = 0; i < n; i++) { l = (l + 0.02 * (Math.random() * 2 - 1)) / 1.02; d[i] = l * 3.5; } }
// gotas: granos de ruido muy cortos, cada uno con su fuerza, su brillo y su sitio entre los dos oídos. Sin ningún tono: un tono por gota suena a campanilla.
// porS gotas por segundo; dura [mín, máx] en segundos; brillo [mín, máx] en Hz. La densidad sube y baja despacio (rachas) y casa al cerrar el bucle.
function sndGotas(ctx, secs, porS, dura, brillo) {
  const sr = ctx.sampleRate, n = Math.floor(sr * secs), b = ctx.createBuffer(2, n, sr), L = b.getChannelData(0), R = b.getChannelData(1), p1 = sndRnd(0, 6.28), p2 = sndRnd(0, 6.28);
  for (let k = 0, m = secs * porS; k < m; k++) {
    const p = Math.floor(Math.random() * n), t = p / n * 6.2832; if (Math.random() > 0.72 + 0.18 * Math.sin(2 * t + p1) + 0.1 * Math.sin(5 * t + p2)) continue;
    const u = Math.random(), a = 0.12 + 0.88 * u * u * u, d = sndRnd(dura[0], dura[1]) * sr, sube = d * 0.12, c = 1 - Math.exp(-6.2832 * brillo[0] * Math.pow(brillo[1] / brillo[0], Math.random()) / sr);
    const lado = Math.random() * 1.5708, gl = a * Math.cos(lado), gr = a * Math.sin(lado); let y = 0, z = 0;
    for (let q = 0; q < d; q++) { y += c * (Math.random() * 2 - 1 - y); z += c * (y - z); const v = z * Math.min(1, q / sube) * Math.exp(-4 * q / d) * (1 - q / d) / Math.sqrt(c), i = (p + q) % n; L[i] += v * gl; R[i] += v * gr; }
  }
  return b;
}
function sndCricketFn(sr) { // tres grillos, cada uno con su tono y su ritmo (periodos que dividen la duración para que el bucle no se note)
  return (d, n) => {
    for (const [f, per, ph0] of [[4150, 8 / 13, 0.1], [4480, 8 / 11, 0.35], [4820, 0.8, 0.6]]) {
      for (let c = 0; c * per < n / sr; c++) for (let k = 0; k < 4; k++) {
        const t0 = (c * per + ph0 * 0.3 + k * 0.047) * sr, len = Math.floor(sr * 0.024);
        for (let j = 0; j < len; j++) { const i = Math.floor(t0 + j); if (i < n) d[i] += Math.sin(6.2832 * f * j / sr) * Math.sin(Math.PI * j / len) * 0.3; }
      }
    }
  };
}
function sndInit() {
  if (SND.ctx || !(window.AudioContext || window.webkitAudioContext)) return;
  let ctx; try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; }
  SND.ctx = ctx; SND.t = ctx.currentTime;
  const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 5; comp.attack.value = 0.003; comp.release.value = 0.3;
  const m = SND.m = ctx.createGain(); m.gain.value = 0; m.connect(comp); comp.connect(ctx.destination);
  const an = SND.an = ctx.createAnalyser(); an.fftSize = 2048; comp.connect(an); // sólo para medir en las pruebas
  const sr = ctx.sampleRate;
  const white = SND.wf = sndBuf(ctx, 4, d => { for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; });
  SND.pk = sndBuf(ctx, 8, sndPinkFn); SND.br = sndBuf(ctx, 8, sndBrownFn);
  const mk = (name, filters) => { // cadena de filtros -> ganancia propia -> maestro
    const g = ctx.createGain(); g.gain.value = 0; g.connect(m); SND.g[name] = g;
    let out = g; for (let i = filters.length - 1; i >= 0; i--) { const f = ctx.createBiquadFilter(); f.type = filters[i][0]; f.frequency.value = filters[i][1]; f.Q.value = filters[i][2] || 0.7; f.connect(out); out = f; }
    return out;
  };
  // lluvia: un manto suave, gotas finas muy seguidas que le dan grano y, por encima, alguna más gorda y sorda
  sndLoop(ctx, SND.pk, mk('body', [['highpass', 300], ['lowpass', 3800]]));
  sndLoop(ctx, sndGotas(ctx, 9, 1100, [0.002, 0.006], [2500, 8000]), mk('rfine', [['highpass', 900], ['lowpass', 7000]]));
  SND.gt = sndGotas(ctx, 11, 60, [0.008, 0.022], [500, 1800]);
  sndLoop(ctx, SND.gt, mk('rmid', [['highpass', 250], ['lowpass', 3200]]));
  // la mano que se arrastra por el agua: un roce continuo que sigue al dedo (SND.mano), no un golpe por cada paso
  sndLoop(ctx, sndBuf(ctx, 7, (d, n) => { let e = 0, y = 0; for (let i = 0; i < n; i++) { e += (Math.random() * 2 - 1 - e) * 0.0012; y += 0.25 * (Math.random() * 2 - 1 - y); d[i] = y * (0.35 + Math.min(1, Math.abs(e) * 45)); } }), mk('mano', [['bandpass', 1000, 0.5], ['lowpass', 3500]]));
  // viento: ruido grave que sube y baja, con un silbido más fino
  const wl = mk('wind', [['lowpass', 380, 1.2]]); sndLoop(ctx, white, wl);
  const lfo = ctx.createOscillator(), lg = ctx.createGain(); lfo.frequency.value = 0.13; lg.gain.value = 170;
  lfo.connect(lg); lg.connect(wl.frequency); lfo.start();
  const wh = mk('whistle', [['bandpass', 700, 5]]); sndLoop(ctx, white, wh);
  const l2 = ctx.createOscillator(), g2 = ctx.createGain(); l2.frequency.value = 0.07; g2.gain.value = 260; l2.connect(g2); g2.connect(wh.frequency); l2.start();
  // mar y rocas: rumor grave continuo (las olas que llegan se programan aparte)
  sndLoop(ctx, SND.br, mk('sea', [['lowpass', 240, 0.7]]));
  // piscina: agua que lame (ruido rosa con fluctuaciones lentas) y grillos
  sndLoop(ctx, sndBuf(ctx, 9, (d, n) => { let e = 0; for (let i = 0; i < n; i++) { e += (Math.random() * 2 - 1 - e) * 0.0007; d[i] = (Math.random() * 2 - 1) * Math.min(1, Math.abs(e) * 60); } }), mk('lap', [['bandpass', 600, 1.1], ['lowpass', 2400]]));
  sndLoop(ctx, sndBuf(ctx, 8, sndCricketFn(sr)), mk('crick', [['highpass', 3200]]));
}
// ruido filtrado con envolvente: filt = [tipo, f0, f1, q, campana]; la frecuencia va de f0 a f1 (y vuelve a f0 si es campana); env = [[segundo, ganancia], ...]
function sndBurst(src, t0, dur, filt, env, pan, level) {
  const ctx = SND.ctx; if (SND.n > 30) return; SND.n++;
  const s = ctx.createBufferSource(); s.buffer = src; s.loop = true;
  const g = ctx.createGain(); g.gain.setValueAtTime(0, t0);
  for (const [t, v] of env) g.gain.linearRampToValueAtTime(v * level, t0 + t);
  let node = s;
  for (const [type, f0, f1, q, bell] of filt) {
    const f = ctx.createBiquadFilter(); f.type = type; f.Q.value = q || 0.7; f.frequency.setValueAtTime(f0, t0);
    if (f1) { if (bell) { f.frequency.exponentialRampToValueAtTime(f1, t0 + dur * 0.4); f.frequency.exponentialRampToValueAtTime(f0, t0 + dur); } else f.frequency.exponentialRampToValueAtTime(f1, t0 + dur); }
    node.connect(f); node = f;
  }
  node.connect(g); let out = g;
  if (pan && ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = pan; g.connect(p); out = p; }
  out.connect(SND.m);
  s.onended = () => { SND.n--; try { out.disconnect(); } catch (e) {} };
  s.start(t0, Math.random() * (src.duration - 1)); s.stop(t0 + dur + 0.1);
}
// tono con barrido (burbuja, trino, graznido): type sine/sawtooth, de f0 a f1 en dur; vib = [hz, profundidad en Hz] opcional; bp = pasa-banda opcional
function sndTone(t0, type, f0, f1, dur, level, pan, vib, bp) {
  const ctx = SND.ctx; if (SND.n > 30) return; SND.n++;
  const o = ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(f0, t0); o.frequency.exponentialRampToValueAtTime(f1, t0 + dur);
  const g = ctx.createGain(); g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(level, t0 + Math.min(0.006, dur * 0.2)); g.gain.exponentialRampToValueAtTime(level * 0.02, t0 + dur); g.gain.linearRampToValueAtTime(0, t0 + dur + 0.02);
  let node = o, lf = null;
  if (vib) { lf = ctx.createOscillator(); const lgn = ctx.createGain(); lf.frequency.value = vib[0]; lgn.gain.value = vib[1]; lf.connect(lgn); lgn.connect(o.frequency); lf.start(t0); lf.stop(t0 + dur + 0.05); }
  if (bp) { const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = bp[0]; f.Q.value = bp[1]; o.connect(f); node = f; }
  node.connect(g); let out = g;
  if (pan && ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = pan; g.connect(p); out = p; }
  out.connect(SND.m);
  o.onended = () => { SND.n--; try { out.disconnect(); } catch (e) {} };
  o.start(t0); o.stop(t0 + dur + 0.05);
}
const sndNow = () => (SND.ctx && SND.ctx.state == 'running' && S.sound) ? SND.ctx.currentTime : -1;
// marejada que llega y se retira: rugido que se abre y se cierra, con el siseo de la espuma al retirarse
function sndRoll(t0, amp, dur, pan) {
  sndBurst(SND.pk, t0, dur, [['highpass', 50], ['lowpass', 180, 1300, 0.8, true]], [[0, 0], [dur * 0.4, 1], [dur * 0.58, 0.75], [dur, 0]], pan, amp * 0.4);
  const d2 = dur * 0.65; sndBurst(SND.wf, t0 + dur * 0.3, d2, [['bandpass', 3200, 0, 0.45]], [[0, 0], [d2 * 0.35, 0.3], [d2, 0]], pan, amp * 0.05);
}
// choque contra la roca: golpe grave, cuerpo de agua, espuma que se deshace y gotas que caen
function sndCrash(t0, amp, pan) {
  sndBurst(SND.br, t0, 2.4, [['lowpass', 520, 80, 0.8]], [[0, 0], [0.03, 1], [0.35, 0.5], [2.4, 0]], pan, amp * 1.4);
  sndBurst(SND.pk, t0, 3.2, [['bandpass', 1300, 280, 0.6]], [[0, 0], [0.05, 1], [0.5, 0.45], [3.2, 0]], pan, amp * 0.5);
  sndBurst(SND.wf, t0 + 0.08, 3.4, [['highpass', 2400], ['lowpass', 7500, 2800]], [[0, 0], [0.18, 0.5], [3.4, 0]], pan, amp * 0.14);
  sndBurst(SND.gt, t0 + 0.3, 2.6, [['highpass', 500]], [[0, 0], [0.4, 1], [2.6, 0]], pan, amp * 0.35);
}
// chapoteo del agua de la piscina contra un lado: un bulto de agua que sube y se retira, sin glu-glu
function sndSlosh(amp, pan) {
  const t = SND.ctx.currentTime + 0.02;
  sndBurst(SND.pk, t, 1.1, [['bandpass', 320, 750, 0.7]], [[0, 0], [0.18, 1], [0.5, 0.4], [1.1, 0]], pan, amp * 0.4);
  sndBurst(SND.wf, t + 0.05, 0.8, [['bandpass', 2000, 1000, 0.6]], [[0, 0], [0.12, 1], [0.8, 0]], pan, amp * 0.06);
}
// la mano en el agua. Al meterla (strong), el agua se abre: ruido que entra suave y se apaga, y las gotas que vuelven a caer; ni golpe grave ni tonos.
// Al arrastrarla, sube el roce continuo (SND.mano, lo apaga sndStep) y de vez en cuando caen unas gotas. La piscina suena más clara y el mar más grave.
function sndSplash(strong, pan) {
  const t = sndNow(); if (t < 0) return;
  const k = S.scene == 'piscina' ? 1.25 : S.scene == 'mar' ? 0.8 : 1;
  if (!strong) SND.mano = Math.min(1, SND.mano + 0.3);
  if (t - SND.tSplash < (strong ? 0.12 : 0.35)) return; SND.tSplash = t;
  if (strong) {
    sndBurst(SND.pk, t, 0.7, [['highpass', 280], ['lowpass', 2600 * k, 900 * k]], [[0, 0], [0.05, 1], [0.2, 0.45], [0.7, 0]], pan, 0.46);
    sndBurst(SND.wf, t + 0.02, 0.6, [['highpass', 900], ['lowpass', 5000 * k, 1800 * k]], [[0, 0], [0.06, 1], [0.22, 0.35], [0.6, 0]], pan, 0.12);
  }
  sndBurst(SND.gt, t + 0.1, strong ? 1 : 0.5, [['highpass', 600 * k]], [[0, 0], [0.12, 1], [strong ? 1 : 0.5, 0]], pan, strong ? 0.55 : 0.2);
}
// gaviota: dos a cuatro graznidos con vibrato, el tono sube y cae
function sndGull(t0, amp, pan) {
  for (let k = 0, n = 2 + Math.floor(Math.random() * 3), t = t0; k < n; k++) {
    const f = sndRnd(1500, 2100), d = sndRnd(0.22, 0.4);
    sndTone(t, 'sawtooth', f * 0.8, f * 1.35, d * 0.35, amp, pan, [sndRnd(7, 12), 35], [2300, 1.2]);
    sndTone(t + d * 0.35, 'sawtooth', f * 1.35, f * 0.65, d * 0.65, amp, pan, [sndRnd(7, 12), 35], [2300, 1.2]);
    t += d + sndRnd(0.1, 0.22);
  }
}
// pájaro: una ristra de trinos cortos
function sndBird(t0, amp, pan) {
  const f = sndRnd(3000, 4800);
  for (let k = 0, n = 3 + Math.floor(Math.random() * 5), t = t0; k < n; k++) { const g = f * sndRnd(0.85, 1.2); sndTone(t, 'sine', g, g * sndRnd(0.6, 1.5), sndRnd(0.04, 0.09), amp, pan); t += sndRnd(0.08, 0.14); }
}
// posición del suceso en pantalla (-1 izquierda, 1 derecha) y atenuación por la distancia a la cámara; p en coordenadas del mundo (en la piscina, del vaso: sin pan)
const _sr = new V3(), _sd = new V3();
function sndWhere(p) {
  if (!p || S.scene == 'piscina') return { pan: 0, att: 1 };
  _sr.setFromMatrixColumn(camera.matrixWorld, 0); _sd.copy(p).sub(camera.position);
  const d = _sd.length() + 1e-3; return { pan: Math.max(-0.9, Math.min(0.9, _sd.dot(_sr) / d * 1.1)), att: Math.min(1, 14 / (d + 4)) };
}
// choque detectado en la simulación (imp en m/s, p en el mundo)
function sndImpact(imp, p) {
  const t = sndNow(); if (t < 0) return;
  const sc = S.scene, a = Math.min(1, imp / 4), w = sndWhere(p);
  if (p && SND.pMano && t - SND.tMano < 0.9 && p.distanceTo(SND.pMano) < (sc == 'piscina' ? 1.2 : 4)) return; // lo ha levantado la mano, que ya suena por su lado
  if (sc == 'rocas') { if (t - SND.tCrash < 0.45) return; SND.tCrash = t; SND.tImp = t; sndCrash(t + 0.03, (0.3 + 0.7 * a) * w.att, w.pan); }
  else if (sc == 'piscina') { if (t - SND.tImp < 0.2) return; SND.tImp = t; SND.ag = Math.max(SND.ag, 0.35 + 0.4 * a); sndSlosh(0.3 + 0.7 * a, 0); }
  else { if (t - SND.tImp < 0.25) return; SND.tImp = t; sndBurst(SND.wf, t, 0.5, [['highpass', 400], ['lowpass', 4200, 900]], [[0, 0], [0.08, 1], [0.5, 0]], w.pan, 0.16 * (0.4 + a) * w.att); }
}
// tocar el agua
function sndTouch(p, strong) { const w = sndWhere(p); SND.pMano = p.clone(); SND.tMano = SND.t; sndSplash(strong, w.pan); }
// ola gigante / sacudida
function sndBig() {
  const t = sndNow(); if (t < 0) return;
  if (S.scene == 'mar') { sndRoll(t + 0.1, 1.2, 11, 0); sndBurst(SND.br, t + 3, 4, [['lowpass', 300, 90]], [[0, 0], [1.2, 1], [4, 0]], 0, 0.9); }
  else if (S.scene == 'rocas') { sndRoll(t + 0.1, 1.1, 9, 0); sndCrash(t + 3.6, 1, 0); }
  else { SND.ag = 1; sndSlosh(1, -0.3); setTimeout(() => { if (sndNow() >= 0) sndSlosh(0.9, 0.3); }, 650); }
}
function sndShake() { const t = sndNow(); if (t < 0) return; SND.ag = Math.max(SND.ag, 0.8); sndSlosh(0.7, 0); }
// trueno: chasquido seco + retumbo que baja de tono con varios golpes. dist 0 (encima) a 1 (lejos)
function sndThunder(dist) {
  const ctx = SND.ctx; if (!ctx || ctx.state != 'running' || !S.sound) return;
  const t0 = ctx.currentTime + 0.12 + dist * 3.6, vol = 1 - 0.65 * dist, dur = 3.6 + Math.random() * 2.4 + (1 - dist) * 1.5;
  const out = ctx.createGain(); out.gain.value = 1;
  let tail = out;
  if (ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = (Math.random() - 0.5) * 1.4; out.connect(p); tail = p; }
  tail.connect(SND.m);
  const src = (lp, hp, q) => { // ruido -> pasa-bajos que se cierra -> ganancia
    const s = ctx.createBufferSource(); s.buffer = SND.wf; s.loop = true;
    const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.Q.value = q || 0.8;
    const h = ctx.createBiquadFilter(); h.type = 'highpass'; h.frequency.value = hp;
    const g = ctx.createGain(); g.gain.value = 0;
    s.connect(f); f.connect(h); h.connect(g); g.connect(out);
    s.start(t0, Math.random() * 3); s.stop(t0 + dur + 1);
    return { f, g };
  };
  const hi0 = 500 + (1 - dist) * 2200;
  { // chasquido: sólo si cae cerca
    const c = src(0, 700, 0.5); c.f.frequency.setValueAtTime(5000, t0); c.f.frequency.exponentialRampToValueAtTime(900, t0 + 0.35);
    c.g.gain.setValueAtTime(0, t0); c.g.gain.linearRampToValueAtTime(0.9 * vol * vol * 1.2, t0 + 0.006); c.g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.12 + (1 - dist) * 0.3);
  }
  { // retumbo medio
    const r = src(0, 60, 1); r.f.frequency.setValueAtTime(hi0, t0); r.f.frequency.exponentialRampToValueAtTime(120, t0 + dur);
    const g = r.g.gain; g.setValueAtTime(0, t0); g.linearRampToValueAtTime(1.4 * vol, t0 + 0.05);
    for (let t = 0.3, k = 0; t < dur * 0.8; k++) { g.setTargetAtTime((0.25 + Math.random() * 0.75) * vol * (1 - t / dur) * 1.4, t0 + t, 0.12); t += 0.25 + Math.random() * 0.7; }
    g.setTargetAtTime(0, t0 + dur * 0.78, 0.5);
  }
  { // grave: lo que se siente en el pecho
    const r = src(0, 25, 1.4); r.f.frequency.setValueAtTime(220, t0); r.f.frequency.exponentialRampToValueAtTime(55, t0 + dur);
    const g = r.g.gain; g.setValueAtTime(0, t0); g.linearRampToValueAtTime(2.2 * vol, t0 + 0.12);
    for (let t = 0.5; t < dur * 0.75; t += 0.5 + Math.random() * 0.9) g.setTargetAtTime((0.35 + Math.random() * 0.65) * vol * 1.9 * (1 - t / dur), t0 + t, 0.2);
    g.setTargetAtTime(0, t0 + dur * 0.75, 0.6);
  }
  setTimeout(() => { try { out.disconnect(); } catch (e) {} }, (t0 - ctx.currentTime + dur + 2) * 1000);
}
// cada fotograma: niveles de los ambientes según escena, luz, viento y lluvia, y los sucesos que se programan solos (olas, gaviotas, pájaros, chapoteos)
function sndStep() {
  const ctx = SND.ctx; if (!ctx) return;
  const now = ctx.currentTime, dt = Math.min(0.1, Math.max(0, now - SND.t)); SND.t = now;
  const rain = waterU.uRain.value, storm = U.uStorm.value, w = Math.min(1, S.wind / 1.6), sc = S.scene, mar = sc == 'mar', roc = sc == 'rocas', pool = sc == 'piscina';
  const set = (n, v) => SND.g[n].gain.setTargetAtTime(v, now, 0.4);
  // lluvia: en la terraza de la piscina se oyen algo más las gotas gordas
  set('body', rain * (0.12 + 0.13 * storm)); set('rfine', rain * (0.38 + 0.36 * storm)); set('rmid', rain * (0.16 + 0.16 * storm) * (pool ? 1.3 : 1));
  SND.mano *= Math.exp(-dt / 0.2); SND.g.mano.gain.setTargetAtTime(SND.mano * 0.26, now, 0.07);
  // viento: con el slider, en todas las escenas (en la terraza resguardada, menos); con tormenta, más
  set('wind', (pool ? 0.4 : 1) * (0.012 + 0.2 * w * w) + storm * (0.12 + 0.12 * w)); set('whistle', (pool ? 0.4 : 1) * 0.02 * w * w * w + storm * (0.01 + 0.03 * w));
  set('sea', mar ? 0.02 + 0.03 * Math.min(1, S.swell) + 0.02 * w : roc ? 0.04 + 0.04 * Math.min(1, S.swell) + 0.03 * w : 0);
  // piscina: agitación del vaso (movimiento, inclinación, sacudida), que decae despacio
  if (pool) SND.ag = Math.max(SND.ag * Math.exp(-dt / 1.6), Math.min(1, T.v.length() * 0.3 + T.angV.length() * 1.1 + (T.shake > 0 ? 0.5 * Math.min(1, T.shake / 0.5) : 0))); else SND.ag = 0;
  set('lap', pool ? 0.02 + 0.07 * SND.ag : 0);
  set('crick', pool && S.light == 'ocaso' && rain < 0.3 ? 0.05 : 0);
  SND.m.gain.setTargetAtTime(S.sound ? 0.85 : 0, now, 0.2);
  if (ctx.state != 'running' || !S.sound) return;
  const calm = S.light != 'tormenta' && rain < 0.3;
  if (mar || roc) {
    if (now > SND.nWave) { // llega una marejada: más grande y más seguida con más oleaje y viento
      const sw = Math.min(1.3, S.swell), amp = 0.25 + 0.4 * sw + 0.3 * w + (roc ? 0.1 : 0) + (S.light == 'tormenta' ? 0.25 : 0), dur = sndRnd(6.5, 10) / (0.75 + 0.35 * sw);
      sndRoll(now + 0.05, amp, dur, sndRnd(-0.4, 0.4));
      if (roc && now - SND.tCrash > 9) { SND.tCrash = now + dur * 0.4; sndCrash(now + dur * 0.4, 0.4 + 0.3 * sw, sndRnd(-0.5, 0.5)); } // sin detector de choques (Ligera) o sin choques recientes
      SND.nWave = now + dur * sndRnd(0.55, 0.8) * (roc && ROCK.surge > 0 ? 0.55 : 1);
    }
    if (calm && w < 0.75 && now > SND.nGull) { sndGull(now + 0.05, sndRnd(0.03, 0.06), sndRnd(-0.8, 0.8)); SND.nGull = now + sndRnd(8, 20) * (roc ? 0.7 : 1) * (S.light == 'ocaso' ? 1.7 : 1); }
    else if (!calm && now > SND.nGull) SND.nGull = now + 5;
  } else {
    if (SND.ag > 0.1 && now > SND.nSlosh) { sndSlosh(Math.min(1, SND.ag) * 0.7, sndRnd(-0.5, 0.5)); SND.nSlosh = now + sndRnd(0.4, 1.0) / (0.3 + SND.ag); }
    if (calm && S.light != 'ocaso' && now > SND.nBird) { sndBird(now + 0.05, sndRnd(0.02, 0.04), sndRnd(-0.8, 0.8)); SND.nBird = now + sndRnd(3, 9); }
    else if (!(calm && S.light != 'ocaso') && now > SND.nBird) SND.nBird = now + 4;
  }
}
// el primer gesto del usuario despierta el audio (el navegador lo exige); mientras suene o no, el botón sólo conmuta S.sound
function sndWake() { if (!S.sound) return; sndInit(); if (SND.ctx && SND.ctx.state == 'suspended') SND.ctx.resume(); }
['pointerdown', 'keydown', 'touchend'].forEach(ev => addEventListener(ev, sndWake, { passive: true }));
// con la pestaña oculta se calla todo; al volver sigue donde estaba
document.addEventListener('visibilitychange', () => { if (!SND.ctx) return; if (document.hidden) SND.ctx.suspend(); else if (S.sound) SND.ctx.resume(); });
