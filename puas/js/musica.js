// Escucha: separa graves y agudos con filtros (no con una FFT larga) para reaccionar en milisegundos.
export const RESPUESTA = .10;   // s que tarda el líquido en levantar la púa tras un golpe (medido en pruebas/)
export class Musica {
  constructor(ctx) {
    this.c = ctx; this.en = ctx.createGain(); this.modo = null; this.g = this.a = this.m = 0; this.v = { on: 0, g: 0, m: 0, a: 0 };
    const rama = (tipo, f, n, q = .7) => { const a = ctx.createBiquadFilter(), b = ctx.createBiquadFilter(), z = ctx.createAnalyser(); for (const k of [a, b]) { k.type = tipo; k.frequency.value = f; k.Q.value = q; } z.fftSize = n; z.smoothingTimeConstant = 0; this.en.connect(a).connect(b).connect(z); return { z, d: new Float32Array(n), max: .02, med: 0, r: 0 }; };
    this.B = rama('lowpass', 150, 1024); this.M = rama('bandpass', 900, 512); this.A = rama('highpass', 4200, 512);
    this.ret = ctx.createDelay(.5); this.ret.connect(ctx.destination);
  }
  async micro() {
    this.para(); const s = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false, latency: 0 } });
    this.flujo = s; this.src = this.c.createMediaStreamSource(s); this.src.connect(this.en); this.modo = 'micro'; this._cero();
  }
  async archivo(f) {
    this.para(); const a = this.el = new Audio(); a.src = this.url = URL.createObjectURL(f); a.loop = true; this.src = this.c.createMediaElementSource(a); this.src.connect(this.en); this.src.connect(this.ret);
    // el líquido oye la canción un poco antes que tú: así la púa llega arriba justo en el golpe
    this.ret.delayTime.value = Math.max(0, RESPUESTA - (this.c.outputLatency || this.c.baseLatency || .01)); this.modo = 'archivo'; this._cero(); await a.play();
  }
  _cero() { for (const r of [this.B, this.M, this.A]) { r.max = .02; r.med = 0; r.r = 0; } }
  para() { this.src?.disconnect(); this.flujo?.getTracks().forEach(t => t.stop()); this.el?.pause(); if (this.url) URL.revokeObjectURL(this.url); this.src = this.flujo = this.el = this.url = null; this.modo = null; }
  // nivel actual de una banda, 0–1, con ganancia automática y realce del golpe
  _nivel(R, dt, realce) {
    R.z.getFloatTimeDomainData(R.d); const d = R.d, n = d.length; let s = 0, w = 0; for (let i = n >> 1; i < n; i++) { const k = (i - n / 2) / (n / 2); s += d[i] * d[i] * k; w += k; }
    const v = Math.sqrt(s / w); R.max = Math.max(v, R.max * Math.exp(-dt / 7), .004); R.med += (v - R.med) * (1 - Math.exp(-dt / .9));
    const x = v / R.max, golpe = Math.max(0, v - R.med) / R.max; return Math.min(1, (x * (1 - realce) + golpe * realce * 1.8) * Math.min(1, R.max / .012));
  }
  lee(dt) {
    const v = this.v; if (!this.modo || (this.el && this.el.paused)) { v.on = 0; v.g = v.m = v.a = 0; return v; }
    v.on = 1; v.g = this._nivel(this.B, dt, .55); v.m = this._nivel(this.M, dt, .4); v.a = this._nivel(this.A, dt, .5); return v;
  }
}
