// Sonido hecho en el momento, a partir de lo que gira cada articulación. Cada una acumula giro y, al pasar de una muesca, suelta un grano:
// diente de engranaje en el latón, roce seco en el hueso, crujido en la madera. Si no te mueves, no suena nada.
import { clamp, mix } from './util.js';
const G = 180 / Math.PI, EJES = [7, 10, 12, 13, 15, 16, 17, 19, 20, 21, 23, 24, 25, 27, 28];
//            muesca en grados (mín, máx), frecuencias, duración, volumen
const VOZ = { relojeria: { m: [5, 6], f: [3100, 5400], d: .018, v: .34, q: 14 }, hueso: { m: [13, 30], f: [900, 1700], d: .03, v: .5, q: 5 }, madera: { m: [5, 19], f: [240, 720], d: .06, v: .62, q: 9 }, porcelana: { m: [11, 26], f: [2100, 4700], d: .05, v: .30, q: 26 }, raices: { m: [8, 24], f: [130, 430], d: .08, v: .52, q: 6 } };
// las notas: una por yema, con el cuerpo de cada material. [cuántas veces la fundamental, fuerza, cuánto dura]
const NOTA = [[523.25, 659.26, 783.99, 880], [329.63, 392, 440, 587.33]], CUERPO = { relojeria: { o: 2, p: [[1, 1, 1.5], [2, .2, .8], [6.27, .2, .2]], g: .05 }, hueso: { v: 2.1, o: 2, p: [[1, 1, .26], [3, .42, .11], [6.1, .2, .05]], g: .5 }, madera: { o: .5, p: [[1, 1, .75], [3.93, .30, .16], [9.2, .08, .05]], g: .28 }, porcelana: { o: 1, p: [[1, .9, 1.7], [1.004, .5, 1.5], [2.71, .45, .8], [5.2, .26, .4], [8.4, .1, .15]], g: .10 }, raices: { o: .5, p: [[1, 1, 1.0], [2, .34, .5], [3.01, .12, .3], [5.4, .14, .08]], g: .22 } };
export class Sonido {
  constructor() { this.lento = 1; this.mudo = false; this.est = new WeakMap(); }
  arranca() { try { const C = window.AudioContext || window.webkitAudioContext; if (!C) return; if (!this.c) { const c = this.c = new C(), n = c.sampleRate, b = this.b = c.createBuffer(1, n, n), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; this.sal = c.createGain(); const l = c.createDynamicsCompressor(); this.sal.connect(l); l.connect(c.destination); this.fin = l; } this.c.resume(); this.sal.gain.value = this.mudo ? 0 : .9; } catch (e) {} }
  calla(v) { this.mudo = v; if (this.sal) this.sal.gain.setTargetAtTime(v ? 0 : .9, this.c.currentTime, .03); }
  // th: ángulos ya filtrados; x: -1..1, dónde está la mano
  mueve(quien, th, tipo, x, dt) {
    if (!this.c || this.mudo || this.c.state !== 'running') return; let e = this.est.get(quien); if (!e) { this.est.set(quien, { th: Float64Array.from(th), a: new Float64Array(29), m: new Float64Array(29).fill(8), v: new Float64Array(29) }); return; } const V = VOZ[tipo]; let n = 0;
    for (const k of EJES) { const d = Math.abs(th[k] - e.th[k]) * G, v = d / Math.max(dt, .008); e.th[k] = th[k]; e.v[k] = mix(e.v[k], v, .5); if (e.v[k] < 22) { e.a[k] *= .9; continue; } e.a[k] += d; if (e.a[k] < e.m[k]) continue; e.a[k] = 0; e.m[k] = mix(...V.m, Math.random()); if (n++ < 4) this.grano(tipo, V, clamp((e.v[k] - 22) / 500), x, k, Math.random() * dt * .9); }
  }
  grano(tipo, V, fza, x, k, tras) {
    const c = this.c, t = c.currentTime + .004 + tras, g = c.createGain(), p = c.createStereoPanner?.(), pico = V.v * (.25 + .75 * Math.sqrt(fza)) * (.6 + .6 * Math.random()), tam = 1 + (k % 4) * .09, sal = p || g; if (p) { p.pan.value = clamp(x, -1, 1) * .6; g.connect(p); } sal.connect(this.sal);
    // el crujido es una ristra de tirones cada vez más juntos; el diente y el hueso, un solo golpe
    const golpes = tipo === 'madera' || tipo === 'raices' ? 3 + (Math.random() * 6 | 0) : 1; let u = t, paso = .012 + .012 * Math.random(); g.gain.setValueAtTime(0, t); for (let i = 0; i < golpes; i++) { const a = pico * (golpes > 1 ? .5 + .5 * Math.sin((i + 1) / (golpes + 1) * 3.14) : 1); g.gain.setValueAtTime(a, u); g.gain.exponentialRampToValueAtTime(a * .06, u + Math.min(paso * .9, V.d)); u += paso; paso *= .86 + .1 * Math.random(); } const fin = Math.max(u, t + V.d); g.gain.linearRampToValueAtTime(0, fin + .02);
    const s = c.createBufferSource(); s.buffer = this.b; const f0 = mix(...V.f, Math.random()) / tam * this.lento; for (const [m, q] of tipo === 'hueso' ? [[1, 1], [2.7, .5]] : tipo === 'madera' ? [[1, 1], [2.3, .6], [4.1, .25]] : tipo === 'raices' ? [[1, 1], [1.9, .7], [7.3, .22]] : tipo === 'porcelana' ? [[1, 1], [1.83, .5], [2.9, .3]] : [[1, 1], [1.52, .6]]) { const f = c.createBiquadFilter(), h = c.createGain(); f.type = 'bandpass'; f.frequency.value = Math.min(12000, f0 * m); f.Q.value = V.q; h.gain.value = q * Math.sqrt(V.q) * 1.4; s.connect(f); f.connect(h); h.connect(g); } s.start(t, Math.random() * .8, fin - t + .05); s.onended = () => sal.disconnect();
  }
  get va() { return this.c && !this.mudo && this.c.state === 'running'; }
  // yema con yema
  nota(tipo, i, lado, x, fza = .8) {
    if (!this.va) return; const c = this.c, t = c.currentTime + .004, C = CUERPO[tipo], f0 = NOTA[lado ? 1 : 0][i] * C.o * this.lento, g = c.createGain(), p = c.createStereoPanner?.(), sal = p || g, dur = 1 / this.lento; g.gain.value = .26 * fza * (C.v || 1); if (p) { p.pan.value = clamp(x, -1, 1) * .5; g.connect(p); } sal.connect(this.sal); let fin = 0;
    for (const [m, a, d] of C.p) { const o = c.createOscillator(), h = c.createGain(), T = d * dur * (1.15 - .12 * i); o.type = tipo === 'raices' && m === 1 ? 'triangle' : 'sine'; o.frequency.value = f0 * m; h.gain.setValueAtTime(0, t); h.gain.linearRampToValueAtTime(a, t + .0025); h.gain.exponentialRampToValueAtTime(a * .001, t + T * 1.9); o.connect(h); h.connect(g); o.start(t); o.stop(t + T * 2); fin = Math.max(fin, T * 2); }
    this.golpe(C.g * fza, Math.min(7000, f0 * 3.2), 1.2, .02, x); setTimeout(() => sal.disconnect(), fin * 1000 + 200);
  }
  golpe(v, f0, q, d, x, tras = 0) { const c = this.c, t = c.currentTime + .004 + tras, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(), p = c.createStereoPanner?.(), sal = p || g; s.buffer = this.b; f.type = 'bandpass'; f.frequency.value = f0 * this.lento; f.Q.value = q; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .0012); g.gain.exponentialRampToValueAtTime(v * .002, t + d); s.connect(f); f.connect(g); if (p) { p.pan.value = clamp(x, -1, 1) * .5; g.connect(p); } sal.connect(this.sal); s.start(t, Math.random() * .7, d + .05); s.onended = () => sal.disconnect(); }
  // chasquido o palmada, y lo que salta detrás
  estalla(tipo, x, palma, fza = 1) {
    if (!this.va) return; const V = VOZ[tipo]; if (palma) { this.golpe(2.6 * fza, 1050, .8, .11, x); this.golpe(1.6 * fza, 2600, .9, .05, x); } else { this.golpe(3 * fza, 2100, 3.2, .035, x); this.golpe(1.3 * fza, 4300, 2, .015, x); } const n = palma ? 34 : 20, T = tipo === 'raices' ? .9 : .5; for (let i = 0; i < n; i++) { const u = Math.random() ** 2 * T + .02; tipo === 'raices' && i % 2 ? this.golpe(.13 * fza, 5200 + 2600 * Math.random(), 1.1, .05 + .06 * Math.random(), x + Math.random() - .5, u) : this.grano(tipo, V, .5 * fza * (1 - u / T * .8) * Math.random(), x, i, u); }
  }
  // la porcelana al abrirse una grieta
  raja(x, f) { if (!this.va) return; const n = 2 + 4 * f | 0; for (let i = 0; i < n; i++) this.golpe((.5 + .7 * f) / (1 + i), 2600 + 3800 * Math.random(), 7, .012 + .03 * Math.random(), x, i * .012 + Math.random() * .02); }
  abre(tipo, x) { if (!this.va) return; for (let i = 0; i < 16; i++) this.grano(tipo, VOZ[tipo], .08 + .3 * Math.random(), x, i, Math.random() ** 1.5 * .35); }
  // para grabar lo que suena junto con la imagen
  flujo() { if (!this.c) return null; this.des = this.c.createMediaStreamDestination(); this.fin.connect(this.des); return this.des.stream; }
  suelta() { if (this.des) { try { this.fin.disconnect(this.des); } catch (e) {} this.des = null; } }
  // el cambio de mano: una ristra que sube de la muñeca a las yemas
  cambia(tipo, x, seg) { if (!this.c || this.mudo) return; const V = VOZ[tipo]; for (let i = 0; i < 26; i++) this.grano(tipo, V, .1 + .4 * Math.random(), x, i, seg * (i + Math.random()) / 26); }
}
