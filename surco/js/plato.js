// El plato: corre en el hilo del sonido (AudioWorklet) y es el único que decide en qué instante del surco se está.
// Lee la canción a la velocidad del disco, que baja con el freno, vuelve a subir con el motor y se pasa de vueltas con el acelerón; por eso cambia también el tono.
// Cada pocos bloques dice { t: hora del sonido, p: segundo de surco, r: velocidad }. La imagen se coloca con eso (js/reloj.js).
const TAU = Math.PI * 2;
class Plato extends AudioWorkletProcessor {
  constructor() {
    super(); this.p = 0; this.r = 0; this.motor = 0; this.freno = 0; this.prisa = 0; this.g = this.g1 = 0; this.anda = false; this.L = null; this.n = 0; this.gen = 0; this.voces = []; this.aire = 0; this.ya = 0; this.yb = 0;
    let q = 5; const azar = () => { q = (Math.imul(q, 1664525) + 1013904223) | 0; return q / 2147483648; };
    // el crujido: tres vueltas de disco viejo, con sus chasquidos
    const N = Math.round(sampleRate * 1.8) * 3, c = this.polvo = new Float32Array(N); let a = 0, b = 0;
    for (let i = 0; i < N; i++) { const x = azar(); a += (x - a) * 0.35; b += (a - b) * 0.004; c[i] = (a - b) * 0.035 + b * 0.5; }
    for (let k = 0; k < 95; k++) { const i0 = Math.floor((azar() * 0.5 + 0.5) * (N - 700)), f = 1200 + 2600 * (azar() * 0.5 + 0.5), v = 0.10 + 0.55 * (azar() * 0.5 + 0.5) ** 5, d = 0.0012 + 0.002 * Math.abs(azar()); for (let i = 0; i < 700; i++) c[i0 + i] += v * Math.sin(TAU * f * i / sampleRate) * Math.exp(-i / sampleRate / d); }
    const hace = (dura, fn) => { const x = new Float32Array(Math.round(dura * sampleRate)); for (let i = 0; i < x.length; i++) x[i] = fn(i / sampleRate) * Math.min(1, (x.length - i) / 400); return x; };
    let g = 0, m = 0, u = 0, w = 0; this.ruidos = {
      toca: hace(0.7, (t) => { g += (azar() - g) * 0.25; return 0.8 * Math.sin(TAU * (62 * t + 1.6 * (1 - Math.exp(-t * 30)))) * Math.exp(-t * 11) + g * 1.3 * Math.exp(-t * 9) + (t < 0.004 ? azar() * 0.6 : 0); }),
      cae: hace(0.6, (t) => { m += (azar() - m) * 0.12; return 0.75 * Math.sin(TAU * (40 * t + 2.2 * (1 - Math.exp(-t * 22)))) * Math.exp(-t * 7) + m * 1.1 * Math.exp(-t * 14); }),
      raya: hace(1.7, (t) => { u += (azar() - u) * 0.45; w += (u - w) * 0.06; return (u - w) * (0.45 + 0.55 * Math.sin(TAU * (31 * t + 9 * t * t)) ** 2) * (1.5 * Math.exp(-t * 9) + 0.75 * Math.exp(-t * 1.5)) * Math.min(1, t / 0.002); }), // rasga encima de la canción, que no se corta
      clic: hace(0.09, (t) => 0.42 * Math.sin(TAU * 2100 * t) * Math.exp(-t * 700) + 0.34 * Math.sin(TAU * 170 * t) * Math.exp(-t * 60)),
    };
    this.port.onmessage = ({ data: d }) => {
      if (d.que === 'disco') { if (d.L) { this.L = d.L; this.R = d.R; } this.ini = Math.round(d.ini * sampleRate); this.contacto = d.contacto; this.fin = d.fin; this.bucle = d.bucle; this.vuelta = d.vuelta; this.tope = d.tope; this.hz = d.hz; this.saltos = d.saltos; this.marcas = [[d.contacto, 'toca', 0.9], ...d.saltos.map((s) => [s[1], 'cae', 0.55]), ...(d.raya ? [[d.raya[0], 'raya', 0.5], [d.raya[1], 'cae', 0.35]] : [])].sort((a, b) => a[0] - b[0]); this.#ve(d.en ?? 0, d.gen); }
      else if (d.que === 've') this.#ve(d.en, d.gen); else if (d.que === 'freno') this.freno = d.v; else if (d.que === 'prisa') this.prisa = d.v; else if (d.que === 'anda') this.anda = d.v;
    };
  }
  #ve(T, gen) { this.p = T * sampleRate; this.gen = gen; this.voces.length = 0; this.i = this.marcas.findIndex((m) => m[0] > T); if (this.i < 0) this.i = this.marcas.length; this.clics = Math.max(0, Math.floor((T - this.bucle) / this.vuelta) + 1); this.r = this.motor = this.anda ? 1 : 0; this.g = this.g1 = 0; this.aire = 0; this.freno = 0; }
  /** Cuántas veces más deprisa se puede ir aquí (js/surco.js, limita). */
  #tope() { const x = Math.min(this.tope.length - 1.001, Math.max(0, this.p / sampleRate * this.hz)), i = Math.floor(x); return this.tope[i] + (this.tope[i + 1] - this.tope[i]) * (x - i); }
  process(_, [sal]) {
    const A = sal[0], B = sal[1] ?? sal[0]; if (!this.L) return true;
    if (this.n++ % 3 === 0) this.port.postMessage({ t: currentTime, p: this.p / sampleRate, r: this.r, gen: this.gen });
    // el dedo frena más deprisa de lo que arranca el motor
    const quiere = this.anda ? 1 - this.freno : 0, k = quiere < this.motor ? 9 : 3.2, r0 = this.r, dt = A.length / sampleRate; this.motor += (quiere - this.motor) * (1 - Math.exp(-dt * k)); if (this.motor < 0.004 && quiere < 0.004) this.motor = 0;
    // el acelerón entra y sale sin tirón (dos retardos seguidos), y sale más despacio. El freno lo quita enseguida
    const pisa = this.freno > 0 ? 0 : this.prisa, e = 1 - Math.exp(-dt * (this.freno > 0 ? 9 : pisa > this.g ? 3 : 2)); this.g1 += (pisa - this.g1) * e; this.g += (this.g1 - this.g) * e; this.r = this.motor * (1 + this.g * (this.#tope() - 1));
    const L = this.L, R = this.R, n = L.length, C = this.polvo, T = this.p / sampleRate, dr = (this.r - r0) / A.length, K = 1 / 32768;
    const vuela = this.saltos.some((s) => T > s[0] && T < s[1]), nivel = T < this.contacto ? 0 : T < this.fin - 1 && T > this.contacto + 3 ? 0.35 : 1; let p = this.p, r = r0;
    for (let i = 0; i < A.length; i++) {
      r += dr; p += r; let a = 0, b = 0; const x = p - this.ini, j = Math.floor(x);
      if (j >= 1 && j < n - 2) { const f = x - j; // cúbica de cuatro puntos: al frenar no chirría
        for (let c = 0; c < 2; c++) { const S = c ? R : L, s0 = S[j - 1], s1 = S[j], s2 = S[j + 1], s3 = S[j + 2], v = s1 + 0.5 * f * (s2 - s0 + f * (2 * s0 - 5 * s1 + 4 * s2 - s3 + f * (3 * (s1 - s2) + s3 - s0))); if (c) b = v * K; else a = v * K; } }
      // en el aire la aguja apenas roza: se van los agudos, y vuelven de golpe al caer
      this.aire = vuela ? this.aire + (1 - this.aire) * 0.00012 : this.aire * 0.99; this.ya += (a - this.ya) * 0.16; this.yb += (b - this.yb) * 0.16; const e = 0.8 * this.aire; a += (this.ya - a) * e; b += (this.yb - b) * e;
      this.cr = (this.cr ?? 0) + ((vuela ? 0 : nivel) - (this.cr ?? 0)) * 0.001; const q = p % C.length, qi = Math.floor(q), pol = (C[qi] + ((C[qi + 1] ?? 0) - C[qi]) * (q - qi)) * this.cr; a += pol; b += pol;
      const t = p / sampleRate; while (this.i < this.marcas.length && this.marcas[this.i][0] <= t) { const m = this.marcas[this.i++]; this.voces.push({ x: this.ruidos[m[1]], j: 0, v: m[2] }); }
      if (t > this.bucle + this.clics * this.vuelta) { this.clics++; this.voces.push({ x: this.ruidos.clic, j: 0, v: 0.8 }); }
      for (const v of this.voces) { const y = (v.x[Math.floor(v.j)] ?? 0) * v.v; v.j += r; a += y; b += y; }
      const g = Math.min(1, r * 7); A[i] = Math.tanh(a * g * 0.95); B[i] = Math.tanh(b * g * 0.95); // una aguja parada no suena
    }
    this.p = p; if (this.voces.length) this.voces = this.voces.filter((v) => v.j < v.x.length); return true;
  }
}
registerProcessor('plato', Plato);
