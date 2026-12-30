// Todo el sonido se fabrica aquí: un acorde lejano en el espacio, el rugido y los chasquidos al arder, el silencio al apagarse y, en la
// era, grillos, un poco de viento y una campanilla por cada deseo. Nada se descarga.
import { suave, T } from './viaje.js';

export class Sonido {
  constructor(ctx) {
    this.ctx = ctx; const c = ctx, t0 = c.currentTime; this.sale = c.createGain(); this.sale.gain.value = 0.8; this.sale.connect(c.destination); this._con = true;
    this.mezcla = c.createGain(); this.mezcla.connect(this.sale); const comp = c.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 4; this.mezcla.disconnect(); this.mezcla.connect(comp); comp.connect(this.sale);
    const ruido = (seg, marron) => { const b = c.createBuffer(1, c.sampleRate * seg, c.sampleRate), d = b.getChannelData(0); let u = 0; for (let i = 0; i < d.length; i++) { const w = Math.random() * 2 - 1; if (marron) { u = (u + 0.02 * w) / 1.02; d[i] = u * 3.5; } else d[i] = w; } return b; };
    this.blanco = ruido(2, false); const marron = ruido(4, true);
    const bucle = (b) => { const s = c.createBufferSource(); s.buffer = b; s.loop = true; s.start(t0, Math.random() * 1.5); return s; }, gana = (v = 0) => { const g = c.createGain(); g.gain.value = v; return g; };
    // el acorde del espacio: re, la, mi, fa#, muy quietos, con un vaivén lento
    this.pad = gana(); const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 900; lp.Q.value = 0.3; lp.connect(this.pad); this.pad.connect(this.mezcla); this.notas = [];
    for (const [f, v] of [[73.42, 0.5], [110, 0.35], [164.81, 0.25], [220, 0.16], [277.18, 0.1], [329.63, 0.07]]) for (const d of [-3, 3]) { const o = c.createOscillator(); o.type = 'triangle'; o.frequency.value = f; o.detune.value = d; const g = gana(v * 0.12); o.connect(g); g.connect(lp); o.start(t0); this.notas.push(g); }
    const lfo = c.createOscillator(), lg = gana(260); lfo.frequency.value = 0.07; lfo.connect(lg); lg.connect(lp.frequency); lfo.start(t0);
    // el fuego: rugido grave, siseo y, aparte, chasquidos
    this.rugido = gana(); this.rlp = c.createBiquadFilter(); this.rlp.type = 'lowpass'; this.rlp.frequency.value = 120; bucle(marron).connect(this.rlp); this.rlp.connect(this.rugido); this.rugido.connect(this.mezcla);
    this.siseo = gana(); const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 2600; bp.Q.value = 0.7; bucle(this.blanco).connect(bp); bp.connect(this.siseo); this.siseo.connect(this.mezcla);
    // la era: viento suave y grillos
    this.viento = gana(); const vb = c.createBiquadFilter(); vb.type = 'bandpass'; vb.frequency.value = 420; vb.Q.value = 0.5; bucle(marron).connect(vb); vb.connect(this.viento); this.viento.connect(this.mezcla);
    const vl = c.createOscillator(), vg = gana(180); vl.frequency.value = 0.09; vl.connect(vg); vg.connect(vb.frequency); vl.start(t0);
    this.grillos = [[-0.7, 4480, 0.78], [0.55, 4210, 1.05], [0.1, 4650, 0.66]].map(([pan, f, cada]) => { const o = c.createOscillator(), g = gana(0), p = c.createStereoPanner(); o.frequency.value = f; p.pan.value = pan; o.connect(g); g.connect(p); p.connect(this.mezcla); o.start(t0); return { g, cada, prox: Math.random() }; });
    this.enEra = 0; this.crepita = 0;
  }
  get con() { return this._con; }
  set con(v) { this._con = v; this.sale.gain.setTargetAtTime(v ? 0.8 : 0, this.ctx.currentTime, 0.05); }
  /** Un golpe de ruido filtrado: chasquido, soplo o chispa. */
  golpe(f, q, dur, v, pan = 0, cuando = 0) { const c = this.ctx, t = c.currentTime + cuando, s = c.createBufferSource(), b = c.createBiquadFilter(), g = c.createGain(), p = c.createStereoPanner(); s.buffer = this.blanco; b.type = 'bandpass'; b.frequency.value = f; b.Q.value = q; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); p.pan.value = pan; s.connect(b); b.connect(g); g.connect(p); p.connect(this.mezcla); s.start(t, Math.random() * 1.5, dur + 0.05); }
  /** Campanilla: dos senos que se apagan despacio. */
  campana(f = 1318.5, v = 0.16) { const c = this.ctx, t = c.currentTime; for (const [k, a] of [[1, 1], [2.76, 0.4], [5.4, 0.15]]) { const o = c.createOscillator(), g = c.createGain(); o.frequency.value = f * k; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v * a, t + 0.005); g.gain.exponentialRampToValueAtTime(0.0001, t + 2.2 / k); o.connect(g); g.connect(this.mezcla); o.start(t); o.stop(t + 2.4); } }
  /** Un soplo que sube o baja. */
  soplo(f0, f1, dur, v) { const c = this.ctx, t = c.currentTime, s = c.createBufferSource(), b = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.blanco; s.loop = true; b.type = 'bandpass'; b.Q.value = 1.2; b.frequency.setValueAtTime(f0, t); b.frequency.exponentialRampToValueAtTime(f1, t + dur); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + dur * 0.6); g.gain.linearRampToValueAtTime(0, t + dur); s.connect(b); b.connect(g); g.connect(this.mezcla); s.start(t); s.stop(t + dur + 0.1); }
  pasa(que) {
    if (que === 'suelta') this.campana(880, 0.08); if (que === 'anos') this.soplo(300, 2400, 9, 0.05); if (que === 'tierra') this.campana(587.3, 0.07);
    if (que === 'apaga') { this.soplo(3000, 200, 1.4, 0.16); } if (que === 'deseo') { this.campana(1567.98, 0.14); setTimeout(() => this.campana(2093, 0.08), 110); }
  }
  actualiza(dt, v) {
    const c = this.ctx, t = c.currentTime, u = v.u, k = 0.15;
    const pad = (1 - suave(T.entra + 2, T.apaga - 4, u)) * suave(0, 3, u) + 0.6 * suave(T.era + 6, T.era + 20, u); this.pad.gain.setTargetAtTime(pad * 0.9, t, 0.6);
    const fuego = v.calor; this.rugido.gain.setTargetAtTime(fuego * (0.5 + 0.5 * v.blanco) * 0.9, t, k); this.rlp.frequency.setTargetAtTime(90 + 520 * fuego * v.blanco + 80 * fuego, t, k); this.siseo.gain.setTargetAtTime(fuego * fuego * 0.06, t, k);
    const era = v.fase === 'era' ? suave(T.era, T.era + 3, u) : 0; this.viento.gain.setTargetAtTime(era * 0.05, t, 0.5);
    // chasquidos, más cuanto más arde
    this.crepita += dt * (fuego * (4 + 26 * v.blanco)); while (this.crepita > 1) { this.crepita -= 1 + Math.random(); this.golpe(800 + Math.random() * 4000, 3, 0.03 + Math.random() * 0.06, 0.12 + 0.25 * Math.random() * v.blanco, Math.random() * 1.6 - 0.8); }
    // grillos: tres pulsos por cri-cri
    if (era > 0) for (const G of this.grillos) { G.prox -= dt; if (G.prox <= 0) { G.prox = G.cada * (0.9 + Math.random() * 0.2); for (let i = 0; i < 3; i++) { const a = t + 0.03 + i * 0.045; G.g.gain.setValueAtTime(0, a); G.g.gain.linearRampToValueAtTime(0.022 * era, a + 0.008); G.g.gain.linearRampToValueAtTime(0, a + 0.03); } } }
  }
}
