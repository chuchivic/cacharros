// El sonido: el plato (la canción, el crujido, los golpes de la aguja) y, aparte, el viento y el roce de la mano.
import { FS, HZ } from './analisis.js'; import { Reloj } from './reloj.js'; import { MUSICA, CONTACTO, VUELTA } from './surco.js'; import { acota } from './util.js';

export class Sonido {
  constructor() { this.ctx = new AudioContext({ latencyHint: 'interactive', sampleRate: FS }); this.reloj = new Reloj(this.ctx); this.sale = this.#g(1, this.ctx.destination); this.ultimo = 0; this.pisa = 0; }
  #g(v, a) { const g = this.ctx.createGain(); g.gain.value = v; if (a) g.connect(a); return g; }
  /** Prepara el plato. Hay que esperarlo antes de poner un disco. */
  async monta() {
    const C = this.ctx; await C.audioWorklet.addModule(new URL('./plato.js', import.meta.url));
    this.plato = new AudioWorkletNode(C, 'plato', { numberOfInputs: 0, outputChannelCount: [2] }); this.plato.port.onmessage = (e) => this.reloj.apunta(e.data); this.plato.connect(this.sale);
    const n = C.sampleRate * 3, b = C.createBuffer(1, n, C.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    const ruido = (tipo, f, q, pan) => { const s = C.createBufferSource(), F = C.createBiquadFilter(), g = this.#g(0), p = C.createStereoPanner(); s.buffer = b; s.loop = true; F.type = tipo; F.frequency.value = f; F.Q.value = q; p.pan.value = pan; s.connect(F).connect(g).connect(p).connect(this.sale); s.start(0, Math.random() * 2); return { F, g, p }; };
    this.viento = [-0.8, 0.8].map((p) => ruido('bandpass', 300, 0.6, p)); this.roce = ruido('bandpass', 1800, 2.2, 0);
  }
  /** disco: { L, R } con la canción; surco: su trazado. Las muestras se entregan una vez al hilo del sonido y allí se quedan. */
  pon(disco, surco) {
    this.reloj.gen++; this.reloj.vacia(0); const m = { que: 'disco', gen: this.reloj.gen, ini: MUSICA, contacto: CONTACTO, fin: surco.fin, bucle: surco.bucle, vuelta: VUELTA, tope: surco.tope, hz: HZ, saltos: surco.saltos.map((q) => [q.T0, q.T1]), raya: surco.raya && [surco.raya.T0, surco.raya.T1] }; if (this.puesto === disco) this.plato.port.postMessage(m); else { this.puesto = disco; this.plato.port.postMessage({ ...m, L: disco.L, R: disco.R }, [disco.L.buffer, disco.R.buffer]); }
  }
  ve(T) { this.reloj.gen++; this.reloj.vacia(T); this.plato.port.postMessage({ que: 've', en: T, gen: this.reloj.gen }); }
  anda(v) { this.plato.port.postMessage({ que: 'anda', v }); }
  freno(f) { if (Math.abs(f - this.ultimo) > 0.01 || (f === 0 && this.ultimo)) { this.ultimo = f; this.plato.port.postMessage({ que: 'freno', v: f }); } }
  acelera(v) { if (v !== this.pisa) { this.pisa = v; this.plato.port.postMessage({ que: 'prisa', v }); } }
  /** v: m/s de verdad (con el freno y el acelerón incluidos) · aire: 0..1 · roza: 0..1 la mano en la pared · lado: -1..1 */
  actualiza(v, aire, roza, lado) {
    const T = this.ctx.currentTime, e = acota(v / 70), pon = (p, x, k = 0.08) => p.setTargetAtTime(x, T, k);
    for (const [i, o] of this.viento.entries()) { pon(o.g.gain, 0.05 * e * e + 0.16 * aire * e); pon(o.F.frequency, 240 + 700 * e + 500 * aire + 90 * Math.sin(T * 1.7 + i * 2)); }
    pon(this.roce.g.gain, 0.22 * roza * acota(v / 12), 0.03); pon(this.roce.F.frequency, 300 + 2600 * e, 0.05); pon(this.roce.p.pan, lado * 0.8);
  }
}
