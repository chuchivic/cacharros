// Todo lo que se oye, hecho en el momento. Tres mesas: el sitio (murmullo, zumbidos, motores), lo que pasa (golpes, lamas, bandejas) y la
// música. Los bucles se calculan una vez al empezar; después sólo se suben y se bajan, siempre poco a poco. El eco son dos retardos
// cruzados, que en las gafas cuestan mucho menos que una reverberación de verdad.
import { ALA, BOCA, RAYOS, SALA_NAVE, PUERTA_SOL, FACHADA, ESCENAS, azar, acota, suave } from './pista.js';

const HZ = 24000, VOCALES = [[720, 1240], [430, 1950], [310, 2300], [460, 880], [340, 720]];
/** Alguien que habla sin decir nada: un zumbido por dos resonancias que cambian con cada sílaba. */
function voz(dura, tono, semilla, pausa = 0.22) {
  const n = Math.round(dura * HZ), d = new Float32Array(n); let i = 0, k = semilla * 100, fase = 0; const y = [0, 0, 0, 0];
  while (i < n) {
    const m = Math.round((0.11 + 0.15 * azar(k)) * HZ), calla = azar(k + 7) < pausa, [f1, f2] = VOCALES[Math.floor(azar(k + 13) * 5)], t = tono * (0.88 + 0.28 * azar(k + 19)), r = 0.975, a1 = 2 * r * Math.cos(6.2832 * f1 / HZ), a2 = 2 * r * Math.cos(6.2832 * f2 / HZ); k += 29;
    for (let j = 0; j < m && i < n; j++, i++) { fase = (fase + t * (1 - 0.1 * j / m) / HZ) % 1; const x = calla ? 0 : (1 - 2 * fase) * Math.sin(Math.PI * j / m) ** 0.7, p = x + a1 * y[0] - r * r * y[1], q = x + a2 * y[2] - r * r * y[3]; y[1] = y[0]; y[0] = p; y[3] = y[2]; y[2] = q; d[i] = p + 0.6 * q; }
  } return d;
}
/** Deja el pico en 1. gira: cose el final con el principio, para que dé vueltas sin que se oiga. */
function lista(d, gira = 0) { const g = Math.round(gira * HZ), n = d.length - g; if (g) { for (let i = 0; i < g; i++) { const u = i / g; d[i] = d[i] * Math.sqrt(u) + d[n + i] * Math.sqrt(1 - u); } d = d.subarray(0, n); } let m = 1e-6; for (const x of d) m = Math.max(m, Math.abs(x)); return d.map((x) => x / m); }
const ruido = (i) => azar(i) * 2 - 1, midi = (n) => 440 * 2 ** ((n - 69) / 12);
function bucles() {
  const corro = (voces, dura, base) => { const d = new Float32Array(Math.round((dura + 0.5) * HZ)); for (let v = 0; v < voces; v++) { const w = voz(dura + 0.5, [98, 124, 178, 205, 112, 192, 230, 140][v % 8], base + v, 0.35), g = 0.4 + 0.6 * azar(base + v); for (let i = 0; i < d.length; i++) d[i] += w[i] * g; } return lista(d, 0.5); };
  const de = (dura, f) => { const d = new Float32Array(Math.round(dura * HZ)); for (let i = 0; i < d.length; i++) d[i] = f(i / HZ, i); return d; }, S = (f, t) => Math.sin(6.2832 * f * t);
  // el panel: cada letra da de tres a seis golpecitos, con los mismos retrasos con que se ven girar
  const lamas = new Float32Array(Math.round(2.4 * HZ)); for (let c = 0; c < 17; c++) for (let v = 0; v < 3 + (c * 5) % 4; v++) { const a = Math.round((c * 0.045 + (c * 7 % 5) * 0.04 + (v + 1) / 6) * HZ), f = 1500 + 900 * azar(c * 9 + v); for (let i = 0; i < 420 && a + i < lamas.length; i++) lamas[a + i] += (0.6 * ruido(c * 5000 + i) + S(f, i / HZ)) * Math.min(1, i / 24) * Math.exp(-i / 85) * (0.6 + 0.4 * azar(c + v * 31)); }
  return {
    corro: corro(8, 7, 3), habla: lista(voz(3.4, 196, 41, 0.12)), lamas: lista(lamas), rayos: lista(de(2, (t) => S(100, t) + 0.5 * S(200, t) + 0.35 * S(300, t) * (1 + 0.4 * S(2, t)) + 0.14 * S(1180, t) * (0.5 + 0.5 * S(1, t)) + 0.10 * S(1187, t))),
    cintas: lista(de(4, (t) => (S(46, t) + 0.6 * S(69, t) + 0.4 * S(92, t) * (1 + 0.5 * S(1.5, t)) + 0.25 * S(138, t) * (1 + 0.6 * S(2.25, t))))), turbina: lista(de(2, (t) => S(620, t) + 0.6 * S(933, t) + 0.35 * S(1247, t) * (1 + 0.3 * S(4, t)) + 0.5 * S(155, t))),
    bombo: lista(de(0.26, (t) => Math.sin(6.2832 * (46 * t + 3.2 * (1 - Math.exp(-t * 26)))) * Math.min(1, t * 260) * Math.exp(-t * 13))), plato: lista(de(0.07, (t, i) => (ruido(i + 90000) - ruido(i + 89999)) * Math.min(1, t * 700) * Math.exp(-t * 60))), palma: lista(de(0.16, (t, i) => (ruido(i + 70000) + 0.5 * S(210, t)) * Math.min(1, t * 400) * Math.exp(-t * 24))),
  };
}
let hechos = null; // los mismos para todas las partidas

// ---- la canción: cuatro compases que dan vueltas. En la terminal es el hilo musical; con la velocidad se le van sumando cosas ----
const ACORDES = [[38, [62, 65, 69]], [34, [62, 65, 70]], [41, [60, 65, 69]], [36, [60, 64, 67]]], BAJO = { 0: 0, 3: 0, 6: 12, 8: 0, 11: 7, 14: 12 }, BPM = { calma: 96, tope: 124, frenetico: 144 }, LENTO = 88;
const AIRE = [[0, 74, 3], [3, 77, 3], [6, 76, 2], [8, 74, 4], [12, 69, 4], [16, 70, 3], [19, 74, 3], [22, 72, 2], [24, 70, 7], [32, 69, 3], [35, 72, 3], [38, 77, 2], [40, 76, 4], [44, 72, 4], [48, 67, 3], [51, 72, 3], [54, 76, 2], [56, 79, 4], [60, 76, 4]], TONADA = new Map(AIRE.map(([p, n, l]) => [p, [n, l]])), ESCALA = [0, 3, 5, 7, 10, 12, 15, 17, 19];

export class Sonido {
  constructor(ctx) {
    this.ctx = ctx; const C = ctx, B = (d) => { const b = C.createBuffer(1, d.length, HZ); b.getChannelData(0).set(d); return b; }; hechos ??= bucles(); this.b = Object.fromEntries(Object.entries(hechos).map(([k, d]) => [k, B(d)]));
    const comp = C.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 8; comp.knee.value = 12; comp.attack.value = 0.004; comp.release.value = 0.22; const fin = this.#g(0.62, C.destination); comp.connect(fin); this.sale = this.#g(1, comp);
    this.fx = this.#g(0.85, this.sale); this.sitio = this.#g(0.8, this.sale); this.filtro = this.#f('lowpass', 9000, 0.5); this.filtro.connect(this.sale); this.mus = this.#g(0, this.filtro);
    const tubo = this.#f('bandpass', 1100, 0.5); this.hilo = this.#g(0, tubo); tubo.connect(this.sale); // la música de la terminal sale de un altavoz del techo
    { const e = this.#g(1), D = [0.29, 0.41].map((t, i) => { const d = C.createDelay(0.6), f = this.#f('lowpass', 2100, 0.5), g = this.#g(0.52), p = this.#p(i ? 0.8 : -0.8); d.delayTime.value = t; d.connect(f).connect(g); f.connect(p).connect(this.sale); return { d, g }; }); e.connect(D[0].d); D[0].g.connect(D[1].d); D[1].g.connect(D[0].d); this.eco = this.#g(0, e); this.fx.connect(this.eco); } // el eco de la nave
    const n = HZ * 3, r = new Float32Array(n); for (let i = 0, x = 1; i < n; i++) { x = (Math.imul(x, 1664525) + 1013904223) | 0; r[i] = x / 2147483648; } this.ruido = B(r);
    const capa = (buf, t, f0, q, pan = 0) => { const s = this.#bucle(buf), g = this.#g(0), p = pan ? this.#p(pan) : null, f = t ? this.#f(t, f0, q) : null; let x = s; if (f) x = x.connect(f); x = x.connect(g); (p ? x.connect(p) : x).connect(this.sitio); return { s, f, g }; }; // siempre en marcha; sólo cambia el volumen
    this.viento = [-1, 1].map((l) => { const c = capa(this.ruido, 'bandpass', 300, 0.6, l * 0.8); c.s.playbackRate.value = l < 0 ? 1 : 0.93; return c; });
    this.rueda = capa(this.ruido, 'bandpass', 500, 1.2); this.freno = capa(this.ruido, 'bandpass', 2400, 7); this.gente = capa(this.b.corro, 'bandpass', 700, 0.5); this.zumba = capa(this.b.rayos); this.cintas = capa(this.b.cintas); this.motor = capa(this.ruido, 'lowpass', 230, 0.7); this.turbina = capa(this.b.turbina, 'lowpass', 1500, 0.5);
    this.reinicia();
  }
  reinicia() { this.racha = 0; this.paso = 0; this.sig = 0; this.espera = 0; this.calla = 0; this.clanc = 0; this.acum = 1; this.tJunta = -9; }
  #g(v, a) { const g = this.ctx.createGain(); g.gain.value = v; if (a) g.connect(a); return g; }
  #f(t, f, q) { const b = this.ctx.createBiquadFilter(); b.type = t; b.frequency.value = f; b.Q.value = q; return b; }
  #p(x) { const p = this.ctx.createStereoPanner(); p.pan.value = acota(x, -1, 1); return p; }
  #bucle(buf) { const s = this.ctx.createBufferSource(); s.buffer = buf; s.loop = true; s.start(this.ctx.currentTime, azar(this.semilla = (this.semilla ?? 0) + 1) * buf.duration); return s; }
  /** Un sonido ya hecho, una vez. */
  #suelta(t, buf, v, { a = this.fx, pan = 0, tono = 1 } = {}) { const s = this.ctx.createBufferSource(), g = this.#g(v); s.buffer = buf; s.playbackRate.value = tono; s.connect(g); (pan ? g.connect(this.#p(pan)) : g).connect(a); s.start(t); }
  #sopla(t, { f0, f1, q = 1, v, dura, sube = 0.01, pan = 0, tipo = 'bandpass', a = this.fx }) { const s = this.ctx.createBufferSource(), f = this.#f(tipo, f0, q), g = this.#g(0); s.buffer = this.ruido; s.loop = true; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + dura); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + sube); g.gain.exponentialRampToValueAtTime(0.0005, t + dura); s.connect(f).connect(g).connect(this.#p(pan)).connect(a); s.start(t, Math.random() * 2); s.stop(t + dura + 0.02); }
  #nota(t, f, { tipo = 'triangle', v = 0.1, dura = 0.3, f1 = null, sube = 0.008, pan = 0, a = this.fx }) { const o = this.ctx.createOscillator(), g = this.#g(0); o.type = tipo; o.frequency.setValueAtTime(f, t); if (f1) o.frequency.exponentialRampToValueAtTime(f1, t + dura * 0.6); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + sube); g.gain.exponentialRampToValueAtTime(0.0005, t + dura); o.connect(g); (pan ? g.connect(this.#p(pan)) : g).connect(a); o.start(t); o.stop(t + dura + 0.03); }
  get t() { return this.ctx.currentTime + 0.006; }

  /** Lo que pasa en el viaje. d: los datos del aviso; V: el viaje. */
  pasa(que, d, V) {
    const t = this.t, e = acota(V.v / 65, 0, 1); ({
      // tres campanadas, las lamas, y la megafonía, que como siempre no se entiende
      aviso: () => { [659, 523, 784].forEach((f, i) => this.#nota(t + i * 0.30, f, { tipo: 'sine', v: 0.11, dura: 1.1, sube: 0.025, a: this.sitio })); this.#suelta(t + 0.1, this.b.lamas, 0.20, { pan: 0.1 }); this.#habla(t + 1.4); },
      rueda: () => this.#sopla(t, { f0: 300, f1: 900, q: 1.5, v: 0.10, dura: 0.9, sube: 0.3 }),
      // la cortina: varias tiras que rozan, una detrás de otra
      boca: () => { for (let i = 0; i < 7; i++) this.#sopla(t + i * 0.085, { f0: 900 - 60 * i, f1: 240, q: 1.6, v: 0.20 - 0.012 * i, dura: 0.32, sube: 0.05, pan: (i % 2 ? 1 : -1) * 0.5 }); this.#nota(t + 0.1, 96, { tipo: 'sine', v: 0.18, dura: 0.6, f1: 60, sube: 0.08 }); },
      junta: () => { if (t - this.tJunta < 0.11) return; this.tJunta = t; const u = (1 - 0.85 * e) * (0.4 + 0.6 * suave(2, 9, V.v)); this.#nota(t, 118 + 60 * e, { tipo: 'sine', v: 0.17 * u, dura: 0.07, f1: 70 }); this.#sopla(t, { f0: 520 + 500 * e, f1: 190, q: 2, v: 0.13 * u, dura: 0.05, sube: 0.006 }); },
      marco: () => this.#sopla(t, { f0: 700 + 700 * e, f1: 170, q: 0.8, v: 0.05 + 0.18 * e, dura: 0.46 - 0.16 * e, sube: 0.09 - 0.05 * e }), cruce: () => this.#sopla(t, { f0: 1100, f1: 260, q: 1, v: 0.10 + 0.14 * e, dura: 0.4, sube: 0.04 }),
      // cada manotazo seguido sube una nota de la canción; el rebote vuelve a empezar
      manotazo: () => { const p = d.q.lado * 0.6, n = 62 + this.tono(V) + ESCALA[Math.min(this.racha++, ESCALA.length - 1)]; this.#sopla(t, { f0: 1700, f1: 520, q: 0.9, v: 0.24 + 0.14 * d.fuerza, dura: 0.12, sube: 0.006, pan: p }); this.#nota(t, 180, { tipo: 'sine', v: 0.34, dura: 0.2, f1: 75, pan: p }); this.#nota(t + 0.02, midi(n), { v: 0.13, dura: 0.4, pan: p }); this.#nota(t + 0.02, midi(n + 12), { tipo: 'sine', v: 0.06, dura: 0.5, pan: p }); },
      rebote: () => { this.racha = 0; const p = d.q.lado * 0.5; this.#nota(t, 135, { tipo: 'sine', v: 0.42, dura: 0.34, f1: 58, pan: p, sube: 0.012 }); this.#nota(t + 0.03, 330, { v: 0.09, dura: 0.3, f1: 190, pan: p }); this.#sopla(t, { f0: 560, f1: 170, q: 0.8, v: 0.24, dura: 0.26, sube: 0.012, pan: p }); },
      // chapa que se dobla y vuelve
      bandeja: () => { const p = d.lado * 0.6; [233, 351, 517, 688].forEach((f, i) => this.#nota(t + 0.012 * i, f, { tipo: i ? 'sine' : 'triangle', v: 0.11 - 0.018 * i, dura: 0.7 - 0.1 * i, f1: f * 0.96, pan: p, sube: 0.012 })); for (let i = 0; i < 4; i++) this.#sopla(t + i * 0.07, { f0: 1500 - 200 * i, f1: 500, q: 1.4, v: 0.20 - 0.04 * i, dura: 0.09, pan: p }); },
      salto: () => this.#sopla(t, { f0: 260, f1: 900, q: 0.7, v: 0.16, dura: 1.3, sube: 0.6 }),
      aterriza: () => { this.#nota(t, 105, { tipo: 'sine', v: 0.19, dura: 0.65, f1: 42, sube: 0.06 }); this.#sopla(t, { f0: 640, f1: 150, q: 0.6, v: 0.10, dura: 0.6, sube: 0.08 }); this.#sopla(t, { f0: 6500, f1: 3500, q: 0.4, v: 0.07, dura: 1.6, sube: 0.03, a: this.mus }); },
      // las dos hojas ceden: un golpe grave con su chirrido, y entra el aire
      portazo: () => { for (const [i, p] of [[0, -0.5], [1, 0.5]]) { this.#nota(t + i * 0.09, 92 - 12 * i, { tipo: 'sine', v: 0.36, dura: 0.8, f1: 40, sube: 0.02, pan: p }); this.#nota(t + i * 0.09, 480 + 90 * i, { v: 0.045, dura: 0.7, f1: 700, sube: 0.15, pan: p }); } this.#sopla(t, { f0: 1300, f1: 260, q: 0.5, v: 0.26, dura: 0.9, sube: 0.03 }); },
      vuelta: () => { this.#nota(t, 55, { tipo: 'sine', v: 0.26, dura: 1.6, f1: 110, sube: 0.5 }); this.#sopla(t, { f0: 200, f1: 2400, q: 1.2, v: 0.20, dura: 1.4, sube: 1.0 }); [74, 77, 81].forEach((n, i) => this.#nota(t + 1.0 + i * 0.12, midi(n + 2), { v: 0.08, dura: 0.5 })); },
      sala: () => { this.racha = 0; [62, 69, 74, 77].forEach((n, i) => this.#nota(t + i * 0.10, midi(n), { tipo: 'sine', v: 0.045, dura: 1.8, sube: 0.09, a: this.sitio })); },
      // el remate: se corta el hilo musical, giran las lamas y un trombón (el de los rayos X) lo dice todo
      retraso: () => { this.calla = t + 5.6; this.#suelta(t, this.b.lamas, 0.24, { pan: 0.1 }); [58, 57, 56, 55].forEach((n, i) => this.#trombon(t + 1.7 + i * 0.52, n, i === 3 ? 1.7 : 0.46, i === 3)); },
      maleta: () => { this.#suelta(t, this.b.lamas, 0.20, { pan: 0.1 }); [784, 659].forEach((f, i) => this.#nota(t + 0.9 + i * 0.3, f, { tipo: 'sine', v: 0.07, dura: 0.9, sube: 0.025, a: this.sitio })); this.#habla(t + 1.7); },
    })[que]?.();
  }
  #habla(t) { for (const [d, v] of [[0, 0.13], [0.19, 0.05], [0.37, 0.025]]) this.#suelta(t + d, this.b.habla, v, { a: this.sitio, pan: d * 2 - 0.3 }); }
  #trombon(t, n, dura, tiembla) { const o = this.ctx.createOscillator(), f = this.#f('lowpass', 500, 2), g = this.#g(0), h = midi(n); o.type = 'sawtooth'; o.frequency.setValueAtTime(h * 0.97, t); o.frequency.linearRampToValueAtTime(h, t + 0.07); if (tiembla) for (let k = 0.3; k < dura; k += 0.1) o.frequency.linearRampToValueAtTime(h * (1 - 0.02 * k + (Math.round(k * 10) % 2 ? 0.018 : -0.018)), t + k); f.frequency.setValueAtTime(320, t); f.frequency.linearRampToValueAtTime(1150, t + 0.12); f.frequency.linearRampToValueAtTime(420, t + dura); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.15, t + 0.05); g.gain.setValueAtTime(0.15, t + dura * 0.7); g.gain.linearRampToValueAtTime(0, t + dura); o.connect(f).connect(g).connect(this.fx); o.start(t); o.stop(t + dura + 0.03); }

  /** La segunda vuelta va un tono más arriba. */
  tono(V) { return V.vuelta > 1 && V.s < ALA + 200 ? 2 : 0; }
  /** Cuántas cosas suenan en la música, de 0 (sólo el hilo) a 5. */
  fuerza(V) {
    if (V.fase !== 'rueda') return 0; const s = V.s; if (s > ALA + 60) return V.v > 45 ? 4 : V.v > 25 ? 3 : V.v > 10 ? 2 : s < FACHADA ? 1 : 0;
    return s < RAYOS[0] ? 0 : s < RAYOS[1] ? 1 : V.vuelta > 1 ? 5 : s < SALA_NAVE ? 2 : s < 640 ? 3 : 4;
  }
  #musica(T, V) {
    const n = this.fuerza(V), base = BPM[V.modo] * (V.vuelta > 1 ? 1.09 : 1), bpm = V.fase !== 'rueda' ? LENTO : LENTO + (base - LENTO) * suave(BOCA, RAYOS[1], V.s) * (V.s > ALA ? suave(4, 45, V.v) : 1), dt = 15 / bpm;
    if (this.sig < T - 0.1) this.sig = T + 0.03; // al volver de una pausa
    while (this.sig < T + 0.2) { this.#toca(this.sig, this.paso, n, this.tono(V), dt, V.enAire || V.negro > 0.9); this.paso = (this.paso + 1) % 64; this.sig += dt; }
  }
  #toca(t, p, n, tr, dt, mudo) {
    const [bajo, ac] = ACORDES[p >> 4], k = p & 15, mel = TONADA.get(p), M = { a: this.mus }, H = { a: this.hilo };
    if (n < 2 && t > this.calla) { if (mel) this.#nota(t, midi(mel[0]), { ...H, tipo: 'sine', v: 0.30, dura: mel[1] * dt * 1.5, sube: 0.015 }); if (k === 0 || k === 6 || k === 10) for (const m of ac) this.#nota(t, midi(m), { ...H, v: 0.09, dura: 0.42, sube: 0.012 }); if (k % 8 === 0) this.#nota(t, midi(bajo + (k ? 7 : 0) + 12), { ...H, tipo: 'sine', v: 0.24, dura: 0.6, sube: 0.015 }); }
    if (mudo || !n) return;
    if (k in BAJO && (n > 1 || k % 8 === 0)) this.#nota(t, midi(bajo + tr + BAJO[k]), { ...M, tipo: n > 2 ? 'sawtooth' : 'triangle', v: n > 2 ? 0.13 : n > 1 ? 0.17 : 0.10, dura: dt * 2.2, sube: n > 2 ? 0.01 : n > 1 ? 0.03 : 0.07 }); if (n >= 2 && k % (n > 2 ? 2 : 4) === 0) this.#suelta(t, this.b.plato, k % 4 === 2 ? 0.10 : 0.05, M);
    if (n >= 2) { const m = ac[(k * 2 + (k >> 2)) % 3] + (k % 4 === 3 ? 12 : 0); if (n > 3 || k % 2 === 0) this.#nota(t, midi(m + tr), { ...M, tipo: 'triangle', v: 0.075, dura: dt * 1.6, pan: k % 2 ? 0.4 : -0.4 }); }
    if (n >= 3) { if (k % 4 === 0) this.#suelta(t, this.b.bombo, 0.42, M); if (k % 8 === 4) this.#suelta(t, this.b.palma, 0.13, M); if (k === 2 || k === 10) for (const m of ac) this.#nota(t, midi(m + tr), { ...M, tipo: 'sawtooth', v: 0.028, dura: dt * 2.4, sube: 0.012 }); }
    if (n >= 4 && mel) { this.#nota(t, midi(mel[0] + tr), { ...M, tipo: 'square', v: 0.045, dura: mel[1] * dt * 1.2, sube: 0.012 }); if (n > 4) this.#nota(t, midi(mel[0] + tr + 12), { ...M, tipo: 'triangle', v: 0.05, dura: mel[1] * dt, pan: 0.3 }); }
    if (n >= 5 && k % 4 === 2) this.#suelta(t, this.b.plato, 0.12, { ...M, tono: 0.7 });
  }

  /** V: el viaje. mira: hacia qué lado se mira (-1..1). */
  actualiza(dt, V, mira = 0) {
    const T = this.ctx.currentTime; this.#musica(T, V); this.acum += dt; if (this.acum < 0.035) return; this.acum = 0;
    const s = V.s, aire = V.enAire, anda = V.fase === 'rueda', e = acota(V.v / 80, 0, 1), luz = 1 - V.negro, pon = (p, x, k = 0.12) => p.setTargetAtTime(x, T, k), calma = 1 - 0.8 * +aire;
    const terminal = 1 - suave(BOCA - 1.5, BOCA + 7, s), sala = V.fase === 'sala' ? 1 : suave(FACHADA - 4, FACHADA + 4, s), rayos = suave(RAYOS[0] - 4, RAYOS[0] + 3, s) * (1 - suave(RAYOS[1] - 3, RAYOS[1] + 8, s)), nave = suave(SALA_NAVE - 40, SALA_NAVE + 30, s) * (1 - suave(PUERTA_SOL - 10, PUERTA_SOL + 40, s)) * luz, sol = suave(PUERTA_SOL - 45, PUERTA_SOL + 20, s) * (1 - sala) * +!V.repite;
    // el sitio
    pon(this.gente.g.gain, 0.17 * terminal + 0.10 * sala, 0.25); pon(this.gente.f.frequency, sala > 0.5 ? 480 : 700, 0.4); pon(this.zumba.g.gain, 0.085 * rayos, 0.15); pon(this.cintas.g.gain, 0.17 * nave * calma, 0.2); pon(this.eco.gain, 0.42 * nave + 0.12 * suave(RAYOS[1], RAYOS[1] + 20, s) * +(s < SALA_NAVE), 0.2);
    if (nave > 0.8 && !aire && T > this.clanc) { this.clanc = T + 0.7 + 1.6 * Math.random(); const p = Math.random() * 1.8 - 0.9, f = 280 + 500 * Math.random(); this.#nota(this.t, f, { tipo: 'sine', v: 0.035, dura: 0.5, f1: f * 0.97, sube: 0.02, pan: p }); this.#nota(this.t, f * 2.76, { tipo: 'sine', v: 0.014, dura: 0.3, sube: 0.02, pan: p }); } // chapas a lo lejos
    // el aire y las ruedas, con la velocidad; en los saltos sólo queda el aire
    const w = e ** 1.5 * (aire ? 0.30 : 0.36) * (1 - 0.25 * V.planea) * (1 + 0.25 * sol); this.viento.forEach((o, i) => { const l = i ? 1 : -1; pon(o.g.gain, w * (1 + 0.4 * l * mira)); pon(o.f.frequency, 240 + 1150 * e * (aire ? 0.55 : 1) + 110 * Math.sin(T * 1.7 + i * 2)); });
    pon(this.rueda.g.gain, anda && !aire ? 0.05 * acota(V.v, 0, 1) + 0.17 * e : 0, 0.05); pon(this.rueda.f.frequency, 240 + 1050 * e); pon(this.freno.g.gain, 0.16 * V.freno * acota(V.v / 30, 0, 1), 0.08); pon(this.freno.f.frequency, 1500 + 1300 * e);
    // el avión: cada vez más cerca, te pasa por encima, y el tono baja al dejarlo atrás
    const d = Math.abs(ALA - s), cerca = sol * calma / (1 + (d / 60) ** 2); pon(this.motor.g.gain, 0.10 * sol * calma + 0.85 * cerca, 0.15); pon(this.turbina.g.gain, 0.012 * sol * calma + 0.10 * cerca, 0.15); pon(this.turbina.s.playbackRate, s < ALA ? 1.12 : 0.84, 0.35);
    // la música: se calla en los saltos y se ahoga en el túnel de vuelta
    pon(this.mus.gain, aire || !anda ? 0 : 0.62 * (1 - 0.75 * V.negro) * suave(RAYOS[0] - 4, RAYOS[0] + 10, s), aire ? 0.09 : V.negro > 0 ? 0.14 : 0.45); pon(this.filtro.frequency, 500 + 8500 * luz * (s < SALA_NAVE && V.vuelta === 1 ? 0.10 + 0.25 * suave(RAYOS[1], SALA_NAVE, s) : 1), 0.12); pon(this.hilo.gain, T < this.calla ? 0 : 0.40 * terminal + 0.34 * +(V.fase === 'sala'), T < this.calla ? 0.05 : 0.5);
  }
}
