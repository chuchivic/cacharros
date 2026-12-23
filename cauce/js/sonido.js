// Todo el sonido se fabrica aquí: ruido filtrado, burbujas y poco más. Ni una grabación.
const N = 256;
export class Sonido {
  constructor() { this.ctx = null; this.si = true; this.n = { arroyo: 0, rio: 0, salto: 0, lluvia: 0, viento: 0 }; this.burbuja = 0; }

  arranca() {
    if (this.ctx) { if (this.ctx.state === 'suspended' && this.si) this.ctx.resume(); return; }
    const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
    const c = this.ctx = new C(); this.sal = c.createGain(); this.sal.gain.value = 0;
    const lim = c.createDynamicsCompressor(); lim.threshold.value = -16; lim.ratio.value = 5; this.sal.connect(lim); lim.connect(c.destination);
    // Ruido rosa de 6 s, sin costura
    const L = c.sampleRate * 6, b = c.createBuffer(2, L, c.sampleRate);
    for (let k = 0; k < 2; k++) {
      const d = b.getChannelData(k); let p = [0, 0, 0, 0, 0, 0, 0];
      for (let i = 0; i < L; i++) { const w = Math.random() * 2 - 1; p[0] = 0.99886 * p[0] + w * 0.0555179; p[1] = 0.99332 * p[1] + w * 0.0750759; p[2] = 0.969 * p[2] + w * 0.153852; p[3] = 0.8665 * p[3] + w * 0.3104856; p[4] = 0.55 * p[4] + w * 0.5329522; p[5] = -0.7616 * p[5] - w * 0.016898; d[i] = (p[0] + p[1] + p[2] + p[3] + p[4] + p[5] + p[6] + w * 0.5362) * 0.11; p[6] = w * 0.115926; }
      const m = c.sampleRate * 0.1 | 0; for (let i = 0; i < m; i++) { const t = i / m; d[i] = d[i] * t + d[L - m + i] * (1 - t); }
    }
    this.ruido = b;
    this.pan = c.createStereoPanner ? c.createStereoPanner() : c.createGain(); this.pan.connect(this.sal);
    const banda = (tipo, f, q, vel, dst = this.pan) => { const s = c.createBufferSource(), fi = c.createBiquadFilter(), g = c.createGain(); s.buffer = b; s.loop = true; s.playbackRate.value = vel; fi.type = tipo; fi.frequency.value = f; fi.Q.value = q; g.gain.value = 0; s.connect(fi); fi.connect(g); g.connect(dst); s.start(0, Math.random() * 5); return { fi, g }; };
    this.b = { a1: banda('bandpass', 720, 1.1, 1), a2: banda('bandpass', 1650, 1.6, 1.13), a3: banda('bandpass', 3400, 1.2, 0.9), r1: banda('lowpass', 260, 0.4, 0.7), r2: banda('bandpass', 430, 0.7, 0.8), s1: banda('highpass', 900, 0.3, 1.05), s2: banda('lowpass', 160, 0.7, 0.5), ll: banda('highpass', 2600, 0.2, 1.2, this.sal), vi: banda('bandpass', 260, 0.9, 0.35, this.sal), tr: banda('lowpass', 95, 0.8, 0.4, this.sal) };
    this.sal.gain.setTargetAtTime(this.si ? 0.9 : 0, c.currentTime, 0.6);
    this.reloj = setInterval(() => this.gotas(), 45);
  }
  pon(si) { this.si = si; if (!this.ctx) { if (si) this.arranca(); return; } if (si) this.ctx.resume(); this.sal.gain.setTargetAtTime(si ? 0.9 : 0, this.ctx.currentTime, 0.15); if (!si) setTimeout(() => { if (!this.si) this.ctx.suspend(); }, 800); }

  /**
   * Escucha desde el punto que se mira: suma el agua en movimiento de alrededor,
   * con más peso cuanto más cerca. `A` = suelo, calado y velocidad por celda.
   */
  escucha(A, x, y, dist, der, lluvia, quieto) {
    if (!this.ctx || !this.si || !A) return;
    const R = Math.min(70, 14 + dist * 0.42), paso = R > 34 ? 2 : 1; let ar = 0, ri = 0, sa = 0, px = 0, pt = 1e-6;
    for (let j = Math.max(1, y - R | 0); j < Math.min(N - 1, y + R); j += paso) for (let i = Math.max(1, x - R | 0); i < Math.min(N - 1, x + R); i += paso) {
      const k = (j * N + i) * 4, h = A[k + 1]; if (h < 0.03) continue;
      const v = Math.hypot(A[k + 2], A[k + 3]); if (v < 0.2) continue;
      const d2 = (i - x) ** 2 + (j - y) ** 2, w = paso * paso / (d2 + 9 + dist * dist * 0.055), q = h * v;
      const cae = Math.abs(A[k] + h - A[k + 4] - A[k + 5]) + Math.abs(A[k] + h - A[k + 4 * N] - A[k + 4 * N + 1]);
      const e1 = w * Math.min(1, v * 0.5) * Math.min(1, h * 5), e2 = w * Math.min(3, q), e3 = w * q * Math.max(0, cae - 0.7);
      ar += e1; ri += e2; sa += e3; const e = e1 + e2 + e3; px += e * ((i - x) * der[0] + (j - y) * der[1]) / (Math.sqrt(d2) + 4); pt += e;
    }
    const f = quieto ? 0 : 1, m = this.n, sua = (a, b) => a + (b - a) * 0.25;
    m.arroyo = sua(m.arroyo, f * Math.min(1, ar * 0.55)); m.rio = sua(m.rio, f * Math.min(1, ri * 0.24)); m.salto = sua(m.salto, f * Math.min(1, sa * 0.12)); m.lluvia = sua(m.lluvia, f * lluvia); m.viento = sua(m.viento, f * Math.min(1, dist / 420));
    const t = this.ctx.currentTime, g = (b, v) => b.g.gain.setTargetAtTime(v, t, 0.18), az = () => 0.75 + 0.5 * Math.random(), b = this.b;
    g(b.a1, m.arroyo * 0.55 * az()); g(b.a2, m.arroyo * 0.42 * az()); g(b.a3, m.arroyo * 0.2 * az());
    b.a1.fi.frequency.setTargetAtTime(560 + 420 * Math.random(), t, 0.25); b.a2.fi.frequency.setTargetAtTime(1300 + 900 * Math.random(), t, 0.2);
    g(b.r1, m.rio * 1.5); g(b.r2, m.rio * 0.7 * az()); g(b.s1, m.salto * 0.5); g(b.s2, m.salto * 1.6);
    g(b.ll, m.lluvia * 0.42); g(b.vi, 0.05 + m.viento * 0.22 * az()); b.vi.fi.frequency.setTargetAtTime(170 + 190 * Math.random(), t, 1.5);
    if (this.pan.pan) this.pan.pan.setTargetAtTime(Math.max(-0.75, Math.min(0.75, px / pt)), t, 0.2);
  }
  /** Las burbujas son lo que hace que el agua suene a agua: un pitido corto que sube (Minnaert). */
  gotas() {
    if (!this.si || this.ctx.state !== 'running') return; const c = this.ctx, n = this.n;
    let k = n.arroyo * 3.2 + n.rio * 1.2 + n.lluvia * 1.6;
    while (k > 0) { if (Math.random() < k) this.una(420 + Math.random() ** 2 * 2100, 0.018 + 0.05 * (n.arroyo + n.lluvia * 0.3) * Math.random(), 0.02 + Math.random() * 0.06, c.currentTime + Math.random() * 0.045); k--; }
  }
  una(f, v, d, t) { const c = this.ctx, o = c.createOscillator(), g = c.createGain(); o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * (1.15 + Math.random() * 0.5), t + d); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 0.003); g.gain.exponentialRampToValueAtTime(1e-4, t + d); o.connect(g); g.connect(this.pan); o.start(t); o.stop(t + d + 0.02); }
  trueno(f = 1) { if (!this.ctx || !this.si) return; const t = this.ctx.currentTime, g = this.b.tr.g.gain; g.cancelScheduledValues(t); g.setValueAtTime(0, t); g.linearRampToValueAtTime(4 * f, t + 0.06); g.exponentialRampToValueAtTime(1.2 * f, t + 0.7); g.exponentialRampToValueAtTime(0.001, t + 3.6); }
  campana() { if (!this.ctx || !this.si) return; const c = this.ctx, t = c.currentTime + 0.05; for (const [f, v, d] of [[523, 0.05, 2.6], [1046, 0.03, 1.7], [1254, 0.024, 1.3], [1570, 0.015, 0.9], [262, 0.03, 3]]) { const o = c.createOscillator(), g = c.createGain(); o.frequency.value = f; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(1e-4, t + d); o.connect(g); g.connect(this.sal); o.start(t); o.stop(t + d); } }
}
