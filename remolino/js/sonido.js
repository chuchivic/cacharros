// Todo sintetizado: la pasta al removerla (ruido grave con burbujas), el filo contra el mármol y el tubo al apretar.
export class Sonido {
  constructor() {
    const c = this.ctx = new AudioContext(), n = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), d = n.getChannelData(0); let b = 0; for (let i = 0; i < d.length; i++) { b = b * 0.92 + (Math.random() * 2 - 1) * 0.3; d[i] = b; }
    this.sale = c.createGain(); this.sale.gain.value = 0.9; this.activo = true; this.sale.connect(c.destination);
    const via = (tipo, f, q) => { const s = c.createBufferSource(), y = c.createBiquadFilter(), g = c.createGain(); s.buffer = n; s.loop = true; y.type = tipo; y.frequency.value = f; y.Q.value = q; g.gain.value = 0; s.connect(y).connect(g).connect(this.sale); s.start(0, Math.random()); return { y, g }; };
    this.pasta = via('bandpass', 320, 1.6); this.filo = via('highpass', 2600, 0.7); this.tubo = via('bandpass', 700, 5); this.fase = 0;
  }
  /** v: m/s del filo · gordo: 0..1 · seco: roza el mármol · chorro: 0..1 */
  actualiza(dt, v, gordo, seco, chorro) {
    const t = this.ctx.currentTime, a = (p, x, k = 0.04) => p.setTargetAtTime(x, t, k), r = Math.min(1, v / 0.45); this.fase += dt * (7 + 16 * r); const glu = 0.62 + 0.38 * Math.sin(this.fase * 2.1 + Math.sin(this.fase * 0.7) * 2.4);
    a(this.pasta.g.gain, r ** 0.7 * gordo * glu * 0.85); a(this.pasta.y.frequency, 210 + 520 * r * glu); a(this.filo.g.gain, r * seco * 0.11); a(this.filo.y.frequency, 2200 + 1800 * r); a(this.tubo.g.gain, chorro * (0.3 + 0.2 * Math.random())); a(this.tubo.y.frequency, 520 + 420 * Math.random(), 0.08);
  }
  /** De golpe no: medio segundo hasta callarse o volver. */
  volumen(v, k = 0.12) { this.sale.gain.setTargetAtTime(v, this.ctx.currentTime, k); }
  toque(f = 190, g = 0.16) { const c = this.ctx, o = c.createOscillator(), a = c.createGain(), t = c.currentTime; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * 0.6, t + 0.09); a.gain.setValueAtTime(g, t); a.gain.exponentialRampToValueAtTime(0.0005, t + 0.14); o.connect(a).connect(this.sale); o.start(t); o.stop(t + 0.15); }
}
