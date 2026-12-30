// Todo el sonido se fabrica aquí: el levante, los pájaros, una gaviota y las chicharras de agosto, que se callan cuando se va la
// luz; los grillos, que salen con la sombra; un grave que crece mientras llega la pared, el golpe al llegar, un acorde quieto
// en la totalidad, campanillas en el anillo de diamante y el roce del cartón de las gafas. Nada se descarga.
import { suave, DURA } from './viaje.js';

export class Sonido {
  constructor(ctx) {
    this.ctx = ctx; const c = ctx, t0 = c.currentTime; this.sale = c.createGain(); this.sale.gain.value = 0.8; this._con = true;
    this.mezcla = c.createGain(); const comp = c.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 4; this.mezcla.connect(comp); comp.connect(this.sale); this.sale.connect(c.destination);
    const ruido = (seg, marron) => { const b = c.createBuffer(1, c.sampleRate * seg, c.sampleRate), d = b.getChannelData(0); let u = 0; for (let i = 0; i < d.length; i++) { const w = Math.random() * 2 - 1; if (marron) { u = (u + 0.02 * w) / 1.02; d[i] = u * 3.5; } else d[i] = w; } return b; };
    this.blanco = ruido(2, false); const marron = ruido(4, true);
    const bucle = (b) => { const s = c.createBufferSource(); s.buffer = b; s.loop = true; s.start(t0, Math.random() * 1.5); return s; }, gana = (v = 0) => { const g = c.createGain(); g.gain.value = v; return g; }, lfo = (f, a, destino) => { const o = c.createOscillator(), g = gana(a); o.frequency.value = f; o.connect(g); g.connect(destino); o.start(t0); return o; };
    this.gana = gana;
    // el levante, a rachas
    this.viento = gana(); const vb = c.createBiquadFilter(); vb.type = 'bandpass'; vb.frequency.value = 380; vb.Q.value = 0.45; bucle(marron).connect(vb); vb.connect(this.viento); this.viento.connect(this.mezcla); lfo(0.07, 160, vb.frequency); this.racha = gana(1); lfo(0.11, 0.35, this.racha.gain); this.viento.disconnect(); this.viento.connect(this.racha); this.racha.connect(this.mezcla);
    // las chicharras: ruido agudo que late deprisa, dos a los lados, con sus subidas y bajadas
    this.chich = gana(); this.chich.connect(this.mezcla);
    for (const [pan, f, am, ola] of [[-0.6, 5200, 48, 0.09], [0.7, 4700, 41, 0.06]]) { const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = f; bp.Q.value = 2.5; const g = gana(0.5), p = c.createStereoPanner(); p.pan.value = pan; bucle(this.blanco).connect(bp); bp.connect(g); g.connect(p); p.connect(this.chich); lfo(am, 0.5, g.gain); const sube = gana(0.6); g.disconnect(); g.connect(sube); sube.connect(p); lfo(ola, 0.4, sube.gain); }
    // los grillos: tres, con su cri-cri
    this.grillos = [[-0.7, 4480, 0.78], [0.55, 4210, 1.05], [0.1, 4650, 0.66]].map(([pan, f, cada]) => { const o = c.createOscillator(), g = gana(0), p = c.createStereoPanner(); o.frequency.value = f; p.pan.value = pan; o.connect(g); g.connect(p); p.connect(this.mezcla); o.start(t0); return { g, cada, prox: Math.random() }; });
    // el grave de la sombra: dos sierras muy filtradas que se abren al acercarse
    this.grave = gana(); this.glp = c.createBiquadFilter(); this.glp.type = 'lowpass'; this.glp.frequency.value = 90; this.glp.Q.value = 0.7; this.glp.connect(this.grave); this.grave.connect(this.mezcla);
    for (const [f, v] of [[41.2, 0.5], [61.7, 0.35], [82.4, 0.2]]) for (const d of [-6, 6]) { const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; o.detune.value = d; const g = gana(v * 0.3); o.connect(g); g.connect(this.glp); o.start(t0); }
    // el acorde de la totalidad: la menor con novena, muy quieto
    this.pad = gana(); const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1100; lp.Q.value = 0.3; lp.connect(this.pad); this.pad.connect(this.mezcla); lfo(0.05, 300, lp.frequency);
    for (const [f, v] of [[110, 0.5], [164.81, 0.32], [220, 0.25], [246.94, 0.14], [329.63, 0.1], [493.88, 0.05]]) for (const d of [-4, 4]) { const o = c.createOscillator(); o.type = 'triangle'; o.frequency.value = f; o.detune.value = d; const g = gana(v * 0.1); o.connect(g); g.connect(lp); o.start(t0); }
    this.pio = 0.5; this.gav = 8;
  }
  get con() { return this._con; }
  set con(v) { this._con = v; this.sale.gain.setTargetAtTime(v ? 0.8 : 0, this.ctx.currentTime, 0.05); }
  /** Un golpe de ruido filtrado. */
  golpe(f, q, dur, v, pan = 0) { const c = this.ctx, t = c.currentTime, s = c.createBufferSource(), b = c.createBiquadFilter(), g = c.createGain(), p = c.createStereoPanner(); s.buffer = this.blanco; b.type = 'bandpass'; b.frequency.value = f; b.Q.value = q; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); p.pan.value = pan; s.connect(b); b.connect(g); g.connect(p); p.connect(this.mezcla); s.start(t, Math.random() * 1.5, dur + 0.05); }
  /** Campanilla: tres senos que se apagan despacio. */
  campana(f = 1318.5, v = 0.14, cuando = 0) { const c = this.ctx, t = c.currentTime + cuando; for (const [k, a] of [[1, 1], [2.76, 0.4], [5.4, 0.15]]) { const o = c.createOscillator(), g = c.createGain(); o.frequency.value = f * k; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v * a, t + 0.005); g.gain.exponentialRampToValueAtTime(0.0001, t + 2.6 / k); o.connect(g); g.connect(this.mezcla); o.start(t); o.stop(t + 2.8); } }
  /** Un soplo que sube o baja. */
  soplo(f0, f1, dur, v) { const c = this.ctx, t = c.currentTime, s = c.createBufferSource(), b = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.blanco; s.loop = true; b.type = 'bandpass'; b.Q.value = 1.2; b.frequency.setValueAtTime(f0, t); b.frequency.exponentialRampToValueAtTime(f1, t + dur); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + dur * 0.6); g.gain.linearRampToValueAtTime(0, t + dur); s.connect(b); b.connect(g); g.connect(this.mezcla); s.start(t); s.stop(t + dur + 0.1); }
  /** Un golpe grave, como un bombo lejano. */
  bombo(v = 0.5) { const c = this.ctx, t = c.currentTime, o = c.createOscillator(), g = c.createGain(); o.frequency.setValueAtTime(70, t); o.frequency.exponentialRampToValueAtTime(32, t + 1.8); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 0.04); g.gain.exponentialRampToValueAtTime(0.0001, t + 2.4); o.connect(g); g.connect(this.mezcla); o.start(t); o.stop(t + 2.5); }
  /** Un pájaro: unas notas que suben y bajan deprisa. */
  pajaro(v) { const c = this.ctx, t = c.currentTime, n = 2 + Math.floor(Math.random() * 5), f = 2600 + Math.random() * 2400, p = c.createStereoPanner(); p.pan.value = Math.random() * 1.6 - 0.8; p.connect(this.mezcla);
    for (let i = 0; i < n; i++) { const a = t + i * (0.07 + Math.random() * 0.05), o = c.createOscillator(), g = c.createGain(), k = f * (0.85 + Math.random() * 0.4); o.frequency.setValueAtTime(k, a); o.frequency.exponentialRampToValueAtTime(k * (Math.random() < 0.5 ? 1.35 : 0.7), a + 0.05); g.gain.setValueAtTime(0, a); g.gain.linearRampToValueAtTime(v, a + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, a + 0.06); o.connect(g); g.connect(p); o.start(a); o.stop(a + 0.08); } }
  /** Una gaviota lejana: dos o tres quejidos que bajan. */
  gaviota(v) { const c = this.ctx, t = c.currentTime, p = c.createStereoPanner(); p.pan.value = Math.random() * 1.4 - 0.7; p.connect(this.mezcla);
    for (let i = 0; i < 2 + Math.floor(Math.random() * 2); i++) { const a = t + i * 0.42, o = c.createOscillator(), b = c.createBiquadFilter(), g = c.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(1150, a); o.frequency.exponentialRampToValueAtTime(720, a + 0.32); b.type = 'bandpass'; b.frequency.value = 1500; b.Q.value = 2; g.gain.setValueAtTime(0, a); g.gain.linearRampToValueAtTime(v, a + 0.04); g.gain.exponentialRampToValueAtTime(0.0001, a + 0.36); o.connect(b); b.connect(g); g.connect(p); o.start(a); o.stop(a + 0.4); } }
  pasa(que) {
    if (que === 'gafas') this.golpe(1400, 1.2, 0.09, 0.12); // el roce del cartón
    if (que === 'aviso') { this.campana(880, 0.05); this.campana(660, 0.05, 0.18); }
    if (que === 'sombra') this.soplo(180, 900, 6, 0.08);
    if (que === 'c2') { this.bombo(0.55); this.soplo(2400, 200, 3, 0.12); this.campana(1760, 0.08); this.campana(2637, 0.05, 0.12); }
    if (que === 'diamante') this.campana(1318.5, 0.06);
    if (que === 'c3') { this.campana(2093, 0.1); this.campana(2637, 0.07, 0.1); this.soplo(300, 2000, 2.5, 0.06); }
  }
  /** v: el viaje. Cada cosa sigue lo que dice: los bichos, la sombra que se acerca y la totalidad. */
  actualiza(dt, v) {
    const c = this.ctx, t = c.currentTime, k = 0.4;
    const llega = v.total ? 1 - suave(0, 25, v.E) : suave(90, 0, v.borde) * (v.E < 0 ? 1 : 0); // de 90 km al borde a cero
    this.grave.gain.setTargetAtTime(llega * 0.8, t, 0.3); this.glp.frequency.setTargetAtTime(70 + 380 * llega * llega, t, 0.3);
    this.pad.gain.setTargetAtTime(v.total ? 0.9 * suave(0, 8, v.E) * (1 - suave(DURA - 12, DURA, v.E)) : 0, t, 1.2);
    this.viento.gain.setTargetAtTime(0.05 + 0.05 * llega, t, 0.8);
    this.chich.gain.setTargetAtTime(0.035 * v.chicharras, t, k * 3);
    // pájaros, más espaciados según se van callando; alguna gaviota
    this.pio -= dt; if (this.pio <= 0) { this.pio = (0.25 + Math.random() * 1.6) / Math.max(0.15, v.pajaros); if (v.pajaros > 0.05) this.pajaro(0.03 * v.pajaros); }
    this.gav -= dt; if (this.gav <= 0) { this.gav = 9 + Math.random() * 14; if (v.pajaros > 0.3) this.gaviota(0.025 * v.pajaros); }
    if (v.grillos > 0) for (const G of this.grillos) { G.prox -= dt; if (G.prox <= 0) { G.prox = G.cada * (0.9 + Math.random() * 0.2); for (let i = 0; i < 3; i++) { const a = t + 0.03 + i * 0.045; G.g.gain.setValueAtTime(0, a); G.g.gain.linearRampToValueAtTime(0.02 * v.grillos, a + 0.008); G.g.gain.linearRampToValueAtTime(0, a + 0.03); } } }
  }
}
