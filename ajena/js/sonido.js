// Sonido hecho en el momento, a partir de lo que gira cada articulación. Cada una acumula giro y, al pasar de una muesca, suelta un grano:
// diente de engranaje en el latón, roce seco en el hueso, crujido en la madera. Si no te mueves, no suena nada.
import { clamp, mix } from './util.js';
const G = 180 / Math.PI, EJES = [7, 10, 12, 13, 15, 16, 17, 19, 20, 21, 23, 24, 25, 27, 28];
//            muesca en grados (mín, máx), frecuencias, duración, volumen
const VOZ = { relojeria: { m: [5, 6], f: [3100, 5400], d: .018, v: .34, q: 14 }, hueso: { m: [13, 30], f: [900, 1700], d: .03, v: .5, q: 5 }, madera: { m: [5, 19], f: [240, 720], d: .06, v: .62, q: 9 } };
export class Sonido {
  constructor() { this.mudo = false; this.est = new WeakMap(); }
  arranca() { try { const C = window.AudioContext || window.webkitAudioContext; if (!C) return; if (!this.c) { const c = this.c = new C(), n = c.sampleRate, b = this.b = c.createBuffer(1, n, n), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; this.sal = c.createGain(); const l = c.createDynamicsCompressor(); this.sal.connect(l); l.connect(c.destination); } this.c.resume(); this.sal.gain.value = this.mudo ? 0 : .9; } catch (e) {} }
  calla(v) { this.mudo = v; if (this.sal) this.sal.gain.setTargetAtTime(v ? 0 : .9, this.c.currentTime, .03); }
  // th: ángulos ya filtrados; x: -1..1, dónde está la mano
  mueve(quien, th, tipo, x, dt) {
    if (!this.c || this.mudo || this.c.state !== 'running') return; let e = this.est.get(quien); if (!e) { this.est.set(quien, { th: Float64Array.from(th), a: new Float64Array(29), m: new Float64Array(29).fill(8), v: new Float64Array(29) }); return; } const V = VOZ[tipo]; let n = 0;
    for (const k of EJES) { const d = Math.abs(th[k] - e.th[k]) * G, v = d / Math.max(dt, .008); e.th[k] = th[k]; e.v[k] = mix(e.v[k], v, .5); if (e.v[k] < 22) { e.a[k] *= .9; continue; } e.a[k] += d; if (e.a[k] < e.m[k]) continue; e.a[k] = 0; e.m[k] = mix(...V.m, Math.random()); if (n++ < 4) this.grano(tipo, V, clamp((e.v[k] - 22) / 500), x, k, Math.random() * dt * .9); }
  }
  grano(tipo, V, fza, x, k, tras) {
    const c = this.c, t = c.currentTime + .004 + tras, g = c.createGain(), p = c.createStereoPanner?.(), pico = V.v * (.25 + .75 * Math.sqrt(fza)) * (.6 + .6 * Math.random()), tam = 1 + (k % 4) * .09, sal = p || g; if (p) { p.pan.value = clamp(x, -1, 1) * .6; g.connect(p); } sal.connect(this.sal);
    // el crujido es una ristra de tirones cada vez más juntos; el diente y el hueso, un solo golpe
    const golpes = tipo === 'madera' ? 3 + (Math.random() * 6 | 0) : 1; let u = t, paso = .012 + .012 * Math.random(); g.gain.setValueAtTime(0, t); for (let i = 0; i < golpes; i++) { const a = pico * (golpes > 1 ? .5 + .5 * Math.sin((i + 1) / (golpes + 1) * 3.14) : 1); g.gain.setValueAtTime(a, u); g.gain.exponentialRampToValueAtTime(a * .06, u + Math.min(paso * .9, V.d)); u += paso; paso *= .86 + .1 * Math.random(); } const fin = Math.max(u, t + V.d); g.gain.linearRampToValueAtTime(0, fin + .02);
    const s = c.createBufferSource(); s.buffer = this.b; const f0 = mix(...V.f, Math.random()) / tam; for (const [m, q] of tipo === 'hueso' ? [[1, 1], [2.7, .5]] : tipo === 'madera' ? [[1, 1], [2.3, .6], [4.1, .25]] : [[1, 1], [1.52, .6]]) { const f = c.createBiquadFilter(), h = c.createGain(); f.type = 'bandpass'; f.frequency.value = Math.min(12000, f0 * m); f.Q.value = V.q; h.gain.value = q * Math.sqrt(V.q) * 1.4; s.connect(f); f.connect(h); h.connect(g); } s.start(t, Math.random() * .8, fin - t + .05); s.onended = () => sal.disconnect();
  }
  // el cambio de mano: una ristra que sube de la muñeca a las yemas
  cambia(tipo, x, seg) { if (!this.c || this.mudo) return; const V = VOZ[tipo]; for (let i = 0; i < 26; i++) this.grano(tipo, V, .1 + .4 * Math.random(), x, i, seg * (i + Math.random()) / 26); }
}
