// Todo el sonido, sintetizado y puesto en su sitio (PannerNode HRTF). No hay grabaciones. Vale también con un OfflineAudioContext (pruebas).
// Lo de fuera pasa por un filtro que hace de muro y cristal; ventana(1) lo abre.
import { TAZA, CUADERNO, RADIO, LAMPARA } from './sala.js';
import { PORTADORAS } from './radio.js';

const GR = RADIO.giro, ALTAVOZ = [RADIO.lugar[0] - 0.082 * Math.cos(GR) + 0.1 * Math.sin(GR), RADIO.lugar[1] + 0.13, RADIO.lugar[2] + 0.082 * Math.sin(GR) + 0.1 * Math.cos(GR)];
const SITIO = { marO: [-13, -9, -11], marE: [13, -9, -10], marS: [2, -9, 15], muro: [0.2, 0.5, -1.55], taza: [TAZA[0], 0.79, TAZA[2]], radio: ALTAVOZ, quinque: [LAMPARA.gancho[0], 1.32, LAMPARA.gancho[2]], roce: [0.4, 1.1, -1.6], cristalN: [0.4, 1.2, -1.65], cristalE: [1.65, 1.35, -0.55], cristalO: [-1.65, 1.35, 0], rendija: [0.62, 1.1, -1.64], mecanismo: [-0.42, 0.85, -1.0], techo: [-0.3, 2.3, 0.4], lampara: [1.09, 2.1, -0.46], viento: [-4, 3, -9], golpe0: [0, -6, -15], golpe1: [0, -6, -15], trueno0: [0, 10, -30], trueno1: [0, 10, -30], aguacero: [2, 1, -9], hueco: [0.8, 1.25, -1.6], hoja: [0.7, 1.0, -1.55], cuaderno: [CUADERNO.lugar[0], 0.78, CUADERNO.lugar[2]] }, AFUERA = ['marO', 'marE', 'marS', 'viento', 'golpe0', 'golpe1', 'trueno0', 'trueno1', 'aguacero'];
export const PREPARA = 0.35; // segundos de antelación con que conviene avisar de un golpe: son decenas de nodos, y se crean repartidos entre fotogramas
const PARED = [650, 14000]; // corte de lo que viene de fuera, con la ventana cerrada y abierta

export class Sonido {
  constructor(ctx, azar = Math.random) {
    this.ctx = ctx; this.azar = azar; this.fuera = []; this.tareas = []; this.aplaza = false; this.turno = 0; this.turnoT = 0; this.x = 0; this.lento = 0; this.tic = null; this.posada = true; this.quieta = 9; this.sig = { racha: 0, chispa: 0, cruje: 6 + 10 * azar(), gota: 0, papel: 0 };
    this.sale = ctx.createGain(); this.sale.gain.value = 0.8; const lim = ctx.createDynamicsCompressor(); lim.threshold.value = -9; lim.knee.value = 6; lim.ratio.value = 14; lim.attack.value = 0.002; lim.release.value = 0.22; this.final = ctx.createGain(); this.final.gain.value = 0.62; // el compresor del navegador sube el nivel por su cuenta
    this.sale.connect(lim).connect(this.final).connect(ctx.destination);
    this.blanco = this.#ruido(3.1, (z) => z() * 2 - 1); let b = [0, 0, 0]; this.rosa = this.#ruido(7.3, (z) => { const w = z() * 2 - 1; b[0] = 0.99765 * b[0] + w * 0.099046; b[1] = 0.963 * b[1] + w * 0.2965164; b[2] = 0.57 * b[2] + w * 1.0526913; return (b[0] + b[1] + b[2] + w * 0.1848) * 0.2; }); let m = 0; this.marron = this.#ruido(11.7, (z) => { m = (m + 0.02 * (z() * 2 - 1)) / 1.02; return m * 3.5; });
    this.repique = this.#gotas(9.1, 34); this.repique2 = this.#gotas(12.7, 34); // dos largos que no casan: el conjunto no se repite
    // la sala: pequeña, de cal y madera
    const n = Math.floor(ctx.sampleRate * 0.42), ir = ctx.createBuffer(2, n, ctx.sampleRate); for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); let y = 0; for (let i = 0; i < n; i++) { const u = i / n; y += (azar() * 2 - 1 - y) * (0.75 - 0.6 * u); d[i] = i < 90 ? 0 : y * Math.exp(-u * 6.2); } }
    this.eco = ctx.createConvolver(); this.eco.buffer = ir; const e = ctx.createGain(); e.gain.value = 0.3; this.eco.connect(e).connect(this.sale);
    this.en = {}; for (const [k, p] of Object.entries(SITIO)) this.en[k] = this.#emisor(p, AFUERA.includes(k));
    this.#lecho();
  }
  #ruido(s, fn) { // el final se funde con el principio: el bucle no hace costura
    const R = this.ctx.sampleRate, n = Math.floor(s * R), x = Math.floor(0.4 * R), a = new Float32Array(n + x); for (let i = 0; i < n + x; i++) a[i] = fn(this.azar);
    const b = this.ctx.createBuffer(1, n, R), d = b.getChannelData(0); for (let i = 0; i < n; i++) { const u = i / x; d[i] = i < x ? a[i] * Math.sqrt(u) + a[n + i] * Math.sqrt(1 - u) : a[i]; } return b;
  }
  /** Lluvia en un vidrio, gota a gota: un chasquido corto cada una, y las gordas con el cuerpo del cristal. Las del final siguen al principio. */
  #gotas(s, cadencia) {
    const R = this.ctx.sampleRate, n = Math.floor(s * R), b = this.ctx.createBuffer(1, n, R), d = b.getChannelData(0), z = this.azar;
    for (let k = 0; k < s * cadencia; k++) { const i0 = Math.floor(z() * n), a = 0.06 + 0.5 * Math.pow(z(), 4), f1 = 1900 + 3800 * z(), f2 = 480 + 620 * z(), t1 = 0.0012 + 0.0028 * z(), t2 = 0.006 + 0.008 * a, m = Math.floor(R * 0.045); for (let i = 0; i < m; i++) { const q = i / R, e = Math.min(1, q / 0.0004); d[(i0 + i) % n] += a * e * (Math.exp(-q / t1) * (0.6 * Math.sin(6.2832 * f1 * q) + 0.5 * (z() * 2 - 1)) + 0.55 * a * Math.exp(-q / t2) * Math.sin(6.2832 * f2 * q)); } } return b;
  }
  #emisor(p, fuera) {
    const c = this.ctx, g = c.createGain(), pan = c.createPanner(); pan.panningModel = 'HRTF'; pan.distanceModel = 'inverse'; pan.refDistance = fuera ? 1 : 0.8; pan.rolloffFactor = fuera ? 0 : 0.7; pan.positionX.value = p[0]; pan.positionY.value = p[1]; pan.positionZ.value = p[2];
    if (fuera) { const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = PARED[0]; f.Q.value = 0.3; f.entra = g; this.fuera.push(f); g.connect(f).connect(pan); } else g.connect(pan);
    pan.connect(this.sale); pan.connect(this.eco); g.sitio = pan; return g;
  }
  #bucle(buf, vel, destino, nivel, ...filtros) {
    const c = this.ctx, s = c.createBufferSource(), g = c.createGain(); s.buffer = buf; s.loop = true; s.playbackRate.value = vel; g.gain.value = nivel; let n = s; for (const [tipo, fr, q] of filtros) { const f = c.createBiquadFilter(); f.type = tipo; f.frequency.value = fr; f.Q.value = q ?? 0.7; n.connect(f); n = f; g.filtro = f; }
    n.connect(g).connect(destino); s.start(0, this.azar() * buf.duration); return g;
  }
  #lecho() {
    const E = this.en; this.mares = [[E.marO, 0.93, 0.1], [E.marE, 1.07, 0.1], [E.marS, 0.81, 0.08]].map(([d, v, n]) => ({ n, g: this.#bucle(this.marron, v, d, n, ['highpass', 60]), r: this.#bucle(this.rosa, v * 0.9, d, n * 0.5, ['bandpass', 420, 0.5]) }));
    this.vien = [this.#bucle(this.rosa, 0.71, E.viento, 0.1, ['bandpass', 260, 0.6]), this.#bruma(E.rendija)];
    this.#bucle(this.marron, 1.6, E.mecanismo, 0.09, ['bandpass', 170, 1.2]);
    this.agua = [[this.repique, 1, E.cristalN, 0.2], [this.repique2, 1.09, E.cristalN, 0.15], [this.repique2, 0.9, E.cristalE, 0.13], [this.repique, 0.84, E.cristalO, 0.12]].map(([b, v, d, n]) => ({ n, g: this.#bucle(b, v, d, n, ['highpass', 260]) })); this.fina = this.#bucle(this.blanco, 0.9, E.cristalN, 0.006, ['bandpass', 3600, 0.6]); this.aguacero = this.#bucle(this.blanco, 0.7, E.aguacero, 0.05, ['lowpass', 5200]);
    this.mano = this.#bucle(this.rosa, 1.37, E.roce, 0, ['bandpass', 1500, 1.6]); this.#receptor();
    this.entra = [this.#bucle(this.rosa, 0.83, E.hueco, 0, ['lowpass', 1000]), this.#bucle(this.blanco, 0.61, E.hueco, 0, ['bandpass', 1700, 0.5])];
  }
  #bruma(d) { return this.#bucle(this.rosa, 1.13, d, 0.05, ['bandpass', 520, 7]); }

  /** Lo que hay entre la antena y el altavoz. Todo pasa por una caja pequeña: ni graves ni agudos. */
  #receptor() {
    const c = this.ctx, nodo = (tipo, fr, q, g = 0) => { const f = c.createBiquadFilter(); f.type = tipo; f.frequency.value = fr; f.Q.value = q; f.gain.value = g; return f; }, entra = nodo('highpass', 330, 0.8), sale = c.createGain(); sale.gain.value = 0; entra.connect(nodo('peaking', 1150, 1.1, 7)).connect(nodo('lowpass', 2900, 0.9)).connect(sale).connect(this.en.radio);
    const silba = c.createOscillator(), gs = c.createGain(), voz = c.createGain(); silba.frequency.value = 800; gs.gain.value = 0; voz.gain.value = 0; silba.connect(gs).connect(entra); silba.start(); voz.connect(entra);
    this.rx = { entra, sale, est: this.#bucle(this.blanco, 0.83, entra, 0.3, ['bandpass', 1500, 0.5]), fondo: this.#bucle(this.rosa, 1.21, entra, 0.2, ['bandpass', 640, 0.7]), silba, gs, voz };
  }
  /** Una voz que no dice nada: pulsos de garganta por tres resonancias que saltan de vocal en vocal. dura: segundos. */
  habla({ dura }, t = this.ctx.currentTime + 0.05) {
    const c = this.ctx, z = this.azar, VOC = [[730, 1190, 2440], [480, 1840, 2480], [290, 2200, 2900], [540, 880, 2410], [330, 900, 2240]], garganta = c.createOscillator(), aire = c.createBufferSource(), g = c.createGain(), ga = c.createGain(), sale = c.createGain(), fa = c.createBiquadFilter(); garganta.type = 'sawtooth'; aire.buffer = this.blanco; aire.loop = true; fa.type = 'bandpass'; fa.frequency.value = 2300; fa.Q.value = 0.9; g.gain.value = ga.gain.value = 0;
    const F = [1, 0.6, 0.3].map((n) => { const f = c.createBiquadFilter(), k = c.createGain(); f.type = 'bandpass'; f.Q.value = 9; k.gain.value = n * 3; garganta.connect(f); f.connect(k).connect(g); return f; }); aire.connect(fa).connect(ga).connect(sale); g.connect(sale); sale.connect(this.rx.voz); const base = 98 + 34 * z(); garganta.frequency.setValueAtTime(base, t);
    for (let q = 0.1; q < dura - 0.3;) { // frases sueltas, con sus pausas
      const m = 3 + Math.floor(6 * z()), cae = 0.82 + 0.1 * z();
      for (let i = 0; i < m && q < dura - 0.2; i++) { const d = 0.11 + 0.12 * z(), a = t + q, v = VOC[Math.floor(z() * 5)], n = 0.55 + 0.45 * z(); if (z() < 0.55) { ga.gain.setTargetAtTime(0.16 * n, a - 0.045, 0.008); ga.gain.setTargetAtTime(0, a - 0.005, 0.012); } F.forEach((f, k) => f.frequency.setTargetAtTime(v[k] * (0.94 + 0.12 * z()), a, 0.028)); garganta.frequency.setTargetAtTime(base * (1.18 - (1.18 - cae) * i / m + 0.1 * (z() - 0.5)), a, 0.05); g.gain.setTargetAtTime(n, a, 0.018); g.gain.setTargetAtTime(0.1 * n, a + d * 0.72, 0.022); q += d; }
      g.gain.setTargetAtTime(0, t + q, 0.03); q += 0.25 + 0.7 * z();
    }
    garganta.start(t); aire.start(t, z() * 2); garganta.stop(t + dura + 0.3); aire.stop(t + dura + 0.3); garganta.onended = () => sale.disconnect();
  }
  /** El chasquido que deja un rayo en la onda media: llega con el destello, mucho antes que el trueno. */
  chasca(f) { const t = this.ctx.currentTime + 0.01, z = this.azar; for (let i = 0, n = 2 + Math.round(4 * f); i < n; i++) this.#golpeDe(this.blanco, t + i * (0.03 + 0.06 * z()), 0.05 + 0.16 * z(), this.rx.entra, (0.5 + 0.9 * f) * (0.5 + 0.5 * z()), 0.004, 'bandpass', 1300, 0.5); }
  /** Los mandos de la radio: 'diente' (el dial), 'toca' o 'clic' (el interruptor). */
  perilla(que, f) { const t = this.ctx.currentTime + 0.004, d = this.en.radio, B = this.blanco; if (que === 'clic') { this.#golpeDe(B, t, 0.035, d, 0.5, 0.001, 'bandpass', 1900, 3); this.#tono(t, 0.05, d, 0.08, 420, 380); } else this.#golpeDe(B, t, 0.012, d, 0.1 * f, 0.001, 'bandpass', 2600, 2); }
  quinque(que) {
    const t = this.ctx.currentTime + 0.004, d = this.en.quinque, B = this.blanco; for (let i = 0; i < 3; i++) this.#golpeDe(B, t + i * 0.035, 0.02, d, 0.12, 0.001, 'bandpass', 3100, 4); // la ruedecilla
    if (que === 'apaga') this.#golpeDe(B, t + 0.08, 0.35, d, 0.5, 0.02, 'bandpass', 1100, 0.7, 300); else { this.#golpeDe(B, t + 0.09, 0.09, d, 0.2, 0.004, 'highpass', 2600, 0.7); this.#golpeDe(this.rosa, t + 0.13, 0.5, d, 0.5, 0.05, 'lowpass', 420, 0.7, 160); }
  }
  /** La taza: 'coge', 'posa' (f: fuerza), 'sorbo' o 'derrama'. */
  taza(que, f = 1) {
    const t = this.ctx.currentTime + 0.004, d = this.en.taza, z = this.azar; if (que === 'coge') { this.#loza(t, 0.07); this.#golpeDe(this.blanco, t, 0.05, d, 0.12, 0.004, 'bandpass', 900, 1.5); } if (que === 'posa') { this.#loza(t, 0.05 + 0.3 * f * f); this.#golpeDe(this.marron, t, 0.07, d, 0.35 + 1.1 * f, 0.002, 'bandpass', 240, 1); }
    if (que === 'sorbo') { this.#golpeDe(this.blanco, t, 0.4, d, 0.1, 0.12, 'bandpass', 1500, 2, 2600); this.#tono(t + 0.5, 0.09, d, 0.05, 190, 120, 0.02); } if (que === 'derrama') for (let i = 0; i < 6; i++) this.#golpeDe(this.blanco, t + 0.1 + i * 0.05 * (0.6 + z()), 0.05, d, 0.12, 0.003, 'bandpass', 700 + 900 * z(), 3);
  }
  cuaderno(que, f = 1) { const t = this.ctx.currentTime + 0.004, d = this.en.cuaderno; if (que === 'coge') this.#golpeDe(this.blanco, t, 0.09, d, 0.07, 0.01, 'bandpass', 2100, 0.8); else { this.#golpeDe(this.marron, t, 0.11, d, 0.4 + 0.9 * f, 0.003, 'bandpass', 190, 0.9); this.#golpeDe(this.blanco, t, 0.07, d, 0.1, 0.004, 'bandpass', 1400, 0.8); } }
  situa(que, p) { const P = this.en[que].sitio; P.positionX.value = p.x; P.positionY.value = p.y + 0.04; P.positionZ.value = p.z; }

  // ---- piezas sueltas ----
  #luego(t, fn) { this.tareas.push({ t, fn }); }
  #reparte(ms) { const T = this.tareas, t0 = performance.now(); while (T.length && performance.now() - t0 < ms) T.shift().fn(); }
  #golpeDe(buf, t, d, destino, nivel, sube, tipo, fr, q = 0.7, fin = fr) {
    if (this.aplaza) return this.#luego(t, () => this.#golpeDe(buf, t, d, destino, nivel, sube, tipo, fr, q, fin));
    const c = this.ctx, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = buf; f.type = tipo; f.Q.value = q; f.frequency.setValueAtTime(fr, t); if (fin !== fr) f.frequency.exponentialRampToValueAtTime(fin, t + d);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(nivel, 0.0002), t + sube); g.gain.exponentialRampToValueAtTime(0.0001, t + d); s.connect(f).connect(g).connect(destino); s.start(t, this.azar() * Math.max(0, buf.duration - d - 0.1)); s.stop(t + d + 0.02); return g;
  }
  #tono(t, d, destino, nivel, f0, f1 = f0, sube = 0.003) {
    if (this.aplaza) return this.#luego(t, () => this.#tono(t, d, destino, nivel, f0, f1, sube));
    const o = this.ctx.createOscillator(), g = this.ctx.createGain(); o.frequency.setValueAtTime(f0, t); if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t + d);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(nivel, 0.0002), t + sube); g.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(g).connect(destino); o.start(t); o.stop(t + d + 0.02);
  }
  #loza(t, n) { const z = this.azar, k = 0.97 + 0.06 * z(); for (const [f, a, d] of [[2310, 1, 0.13], [3870, 0.55, 0.09], [5640, 0.28, 0.05]]) this.#tono(t, d, this.en.taza, n * a, f * k, f * k, 0.001); }
  #cruje(t, destino, n, veces) { const z = this.azar, f = 380 + 420 * z(); let q = t; for (let i = 0; i < veces; i++) { this.#golpeDe(this.blanco, q, 0.028, destino, n * (0.4 + 0.6 * z()), 0.002, 'bandpass', f * (1 + 0.25 * i / veces), 9); q += 0.018 + 0.05 * z() * (1 - 0.5 * i / veces); } }

  /** Un golpe de mar que ha de sonar en el instante t del audio. ev.f de 0 a 1. */
  golpe(ev, t = this.ctx.currentTime + 0.005) {
    const { f } = ev, z = this.azar, E = this.en, n = Math.pow(f, 1.15), c = this.ctx, sitio = E['golpe' + (this.turno ^= 1)], P = sitio.sitio; P.positionX.value = ev.x; P.positionY.value = ev.y; P.positionZ.value = ev.z; this.aplaza = true; // de donde rompe
    // el golpe en la piedra: se oye a través del muro. Lo grave de verdad casi no sale por los altavoces de las gafas, así que lleva cuerpo en 90-250 Hz
    this.#tono(t, 0.7 + 0.5 * f, E.muro, 1.15 * n, 62, 34, 0.012); this.#tono(t, 0.32 + 0.2 * f, E.muro, 0.75 * n, 138, 74, 0.006);
    this.#golpeDe(this.marron, t, 0.45 + 0.5 * f, E.muro, 2.3 * n, 0.012, 'bandpass', 170, 0.8, 95);
    // el agua: estruendo, y lo que vuelve a caer
    this.#golpeDe(this.rosa, t, 1.3 + 2.2 * f, sitio, 2.4 * n, 0.07, 'lowpass', 2600, 0.5, 500); this.#golpeDe(this.blanco, t + 0.35 + 0.35 * f, 1.4 + 1.6 * f, sitio, 0.75 * n, 0.4, 'highpass', 900, 0.5);
    if (f > 0.45) for (let i = 0, m = 10 + 34 * (f - 0.45); i < m; i++) this.#golpeDe(this.blanco, t + 0.75 + 0.9 * z() * z() + 0.02 * i, 0.02 + 0.03 * z(), i % 3 ? E.cristalN : E.cristalE, 0.22 * n * (0.3 + z()), 0.001, 'bandpass', 1800 + 3000 * z(), 1.5); // la rociada llega al cristal
    // la taza contra la mesa
    if (f > 0.14 && this.posada) { let q = t + 0.03, p = 0.085; for (let i = 0, m = 2 + Math.round(8 * f); i < m; i++) { this.#loza(q, 0.17 * n * Math.exp(-i * 0.26) * (0.7 + 0.5 * z())); q += p * (0.8 + 0.4 * z()); p *= 0.88; } }
    // los vidrios sueltos en el plomo
    if (f > 0.1) for (const [d, k, r] of [[E.cristalN, 1, 27], [E.cristalE, 0.6, 31], [E.cristalO, 0.45, 29]]) this.#luego(t + 0.015, () => {
      const g = this.#golpeDe(this.blanco, t + 0.015, 0.35 + 0.75 * f, d, 0.5 * n * k, 0.02, 'bandpass', 1050 + 300 * z(), 3), am = c.createOscillator(), h = c.createGain(), v = c.createGain(); am.type = 'sawtooth'; am.frequency.value = r; h.gain.value = 0.5; v.gain.value = 0.5; am.connect(h).connect(v.gain); g.disconnect(); g.connect(v).connect(d); am.start(t); am.stop(t + 1.3);
    });
    if (f > 0.28) { this.#cruje(t + 0.18 + 0.2 * z(), E.techo, 0.5 * n, 5 + Math.round(6 * f)); for (let i = 0; i < 2 + 3 * f; i++) { const q = t + 0.45 + i * 0.94 + 0.05 * z(), a = 0.022 * n * Math.exp(-i * 0.5); this.#tono(q, 0.2, E.lampara, a, 1720, 1610, 0.05); this.#tono(q + 0.02, 0.16, E.lampara, a * 0.5, 2590, 2470, 0.05); } } // techo y cadena, al vaivén de la lámpara
    this.aplaza = false; this.tareas.sort((a, b) => a.t - b.t); if (!(c instanceof AudioContext)) this.#reparte(Infinity);
  }

  /** El trueno, que ha de empezar a sonar en el instante t. Lejos sólo llega lo grave y rueda más; cerca, además, se rasga. Nunca es un estampido: no hay sustos. */
  trueno(r, t = this.ctx.currentTime + 0.005) {
    const c = this.ctx, z = this.azar, { f, d, dura } = r, k = 'trueno' + (this.turnoT ^= 1), E = this.en[k], P = E.sitio, n = 0.09 + 0.76 * Math.pow(f, 1.3), sube = 0.06 + 0.5 * (1 - f); P.positionX.value = r.x * 30; P.positionY.value = 11; P.positionZ.value = r.z * 30;
    const capa = (buf, vel, nivel, tipo, f0, f1, q, bultos, tau) => { const s = c.createBufferSource(), fi = c.createBiquadFilter(), g = c.createGain(), G = g.gain; s.buffer = buf; s.loop = true; s.playbackRate.value = vel; fi.type = tipo; fi.Q.value = q; fi.frequency.setValueAtTime(f0, t); fi.frequency.exponentialRampToValueAtTime(f1, t + dura); G.setValueAtTime(0, t); G.linearRampToValueAtTime(nivel * n, t + sube);
      for (let q = sube + 0.25; q < dura * 0.8; q += bultos * (0.5 + z())) G.setTargetAtTime(nivel * n * (0.25 + 0.75 * z()) * Math.pow(1 - q / dura, 1.1), t + q, tau); G.setTargetAtTime(0, t + dura * 0.8, dura * 0.06); s.connect(fi).connect(g).connect(E); s.start(t, z() * buf.duration); s.stop(t + dura * 1.2); };
    capa(this.marron, 1, 2.6, 'bandpass', 170, 95, 0.7, 0.75, 0.22); capa(this.rosa, 0.8, 1.25, 'lowpass', 380 + 1500 * f * f, 130, 0.6, 0.5, 0.13);
    if (d < 2.2) { const a = 1 - d / 2.2; for (let i = 0; i < 5; i++) this.#golpeDe(this.blanco, t + 0.03 + i * (0.07 + 0.08 * z()), 0.25 + 0.3 * z(), E, 0.5 * a * (1 - i * 0.14), 0.03, 'bandpass', 1700, 0.5, 500); }
    if (f > 0.4) for (const [q, m] of [[this.en.cristalN, 1], [this.en.cristalE, 0.6]]) this.#golpeDe(this.blanco, t + sube, 0.7 + 0.6 * f, q, 0.1 * f * m, 0.15, 'bandpass', 210, 6); // los vidrios zumban
  }
  /** La hoja de la ventana: 'manilla', 'cierra', 'tope' o 'cruje'. */
  hoja(que, f = 1) {
    const t = this.ctx.currentTime + 0.004, z = this.azar, d = this.en.hoja, B = this.blanco, M = this.marron;
    if (que === 'manilla') { this.#golpeDe(B, t, 0.04, d, 0.3, 0.001, 'bandpass', 1500, 4); this.#golpeDe(B, t + 0.07, 0.06, d, 0.42, 0.001, 'bandpass', 900, 3); this.#tono(t + 0.07, 0.12, d, 0.05, 640, 600); }
    if (que === 'cierra') { this.#golpeDe(M, t, 0.16, d, 1.3, 0.003, 'bandpass', 210, 1); this.#golpeDe(B, t, 0.05, d, 0.4, 0.001, 'bandpass', 700, 2); this.#golpeDe(B, t + 0.09, 0.05, d, 0.35, 0.001, 'bandpass', 1250, 4); this.#tono(t + 0.09, 0.1, d, 0.05, 590, 560); }
    if (que === 'tope') this.#golpeDe(M, t, 0.14, d, 0.8 * f, 0.004, 'bandpass', 190, 1);
    if (que === 'cruje') this.#cruje(t, d, 0.1 + 0.2 * f, 2 + Math.floor(3 * z()));
  }

  /** t: reloj del mundo (marca el tictac, el mismo que siente la mano); h: altura de la ola junto a la roca. En tiempo, de 0 a 1: racha de viento, lluvia, cuánto está abierta la ventana, aire que entra, ruido de papel, y clima y mar (0 calma, 1 temporal); radio: js/radio.js; roce: la mano en el cristal. */
  actualiza(t, h, dt, { racha = 0.4, lluvia = 1, abierta = 0, aire = 0, papel = 0, clima = 1, mar = 1, radio = null, roce = null } = {}) {
    const c = this.ctx, a = c.currentTime, z = this.azar, E = this.en; this.#reparte(1.2); if (!dt) return;
    const bravo = 0.3 + 0.7 * mar, sube = Math.max(0, Math.min(1.6, 0.8 + h * 0.2)) * bravo; this.mares.forEach((m, i) => { const k = i === 2 ? 0.8 * bravo : sube; m.g.gain.setTargetAtTime(m.n * (0.55 * (0.45 + 0.55 * mar) + 0.45 * k), a, 0.35); m.r.gain.setTargetAtTime(m.n * 0.5 * (0.35 + 0.75 * k * k), a, 0.3); });
    if (Math.abs(abierta - this.x) > 0.004 || (abierta === 0 && this.x)) this.ventana(abierta);
    if ((this.lento -= dt) <= 0) { // diez veces por segundo basta: todo va con rampas
      this.lento = 0.1; const f = racha, x = abierta, silba = (1 + 3.5 * Math.exp(-(((x - 0.22) / 0.14) ** 2))) * (1 - 0.85 * x), T = 0.16, pon = (g, v, tau = T) => g.gain.setTargetAtTime(v, a, tau); // por una rendija el viento silba; de par en par, ruge
      const v = 0.25 + 0.75 * clima; pon(this.vien[0], 0.05 * v + 0.12 * f); this.vien[0].filtro.frequency.setTargetAtTime(190 + 230 * f, a, T); pon(this.vien[1], (0.02 * v + 0.13 * f * f) * silba); this.vien[1].filtro.frequency.setTargetAtTime(430 + 420 * f + 260 * x, a, T);
      pon(this.entra[0], 0.62 * x * (0.35 + 0.65 * f), 0.07); this.entra[0].filtro.frequency.setTargetAtTime(520 + 900 * f, a, T); pon(this.entra[1], 0.05 * x * (0.4 + 0.6 * f), 0.07);
      const azota = lluvia * (0.5 + 0.8 * f); this.agua.forEach((o, i) => pon(o.g, o.n * azota * (i < 2 ? 1 - 0.45 * x : 1))); pon(this.fina, 0.006 * azota); pon(this.aguacero, 0.05 * lluvia);
      if (radio) this.#sintoniza(radio, clima, a, t);
    }
    this.mano.gain.setTargetAtTime(roce ? 0.32 * roce.f : 0, a, 0.03); if (roce) { this.situa('roce', roce.p); this.mano.filtro.frequency.setTargetAtTime(900 + 1500 * roce.f, a, 0.05); }
    if (lluvia > 0.05 && t > this.sig.gota || t < this.sig.gota - 5) { this.sig.gota = t + (0.12 + 0.7 * z()) / (0.5 + racha) / Math.max(lluvia, 0.1); const q = z(); this.#golpeDe(this.blanco, a + 0.01, 0.03, q < 0.6 ? E.cristalN : q < 0.8 ? E.cristalE : E.cristalO, 0.09 + 0.12 * z(), 0.001, 'bandpass', 700 + 900 * z(), 2.5); } // goterones sueltos
    if (papel > 0.05 && t > this.sig.papel || t < this.sig.papel - 5) { this.sig.papel = t + 0.05 + 0.09 * z(); this.#golpeDe(this.blanco, a + 0.01, 0.05 + 0.07 * z(), E.cuaderno, 0.2 * papel * (0.4 + 0.6 * z()), 0.012, 'bandpass', 2200 + 2400 * z(), 0.9); }
    if (t > this.sig.cruje || t < this.sig.cruje - 60) { this.sig.cruje = t + (9 + 22 * z()) * (2 - clima); this.#cruje(a + 0.02, z() < 0.6 ? E.techo : E.muro, 0.1 + 0.12 * z(), 3 + Math.floor(5 * z())); }
    const k = Math.ceil((t + 0.02) * 2); if (this.tic === null || Math.abs(k - this.tic) > 2) this.tic = k - 1; while (this.tic < k && k / 2 - t < 0.1) { this.tic++; this.#tictac(a + Math.max(0, this.tic / 2 - t), this.tic % 2); }
  }
  #sintoniza(r, clima, a, t) {
    const R = this.rx, z = this.azar, x = r.pos, d = PORTADORAS.reduce((m, p) => (Math.abs(x - p) < Math.abs(m) ? x - p : m), 1), pon = (g, v, tau = 0.08) => g.setTargetAtTime(v, a, tau); this.quieta = Math.abs(x - (this.antes ?? x)) > 1e-4 ? 0 : this.quieta + 0.1; this.antes = x;
    pon(R.sale.gain, 0.5 * r.luz * Math.pow(r.vol, 1.4), r.encendida ? 0.25 : 0.03); const va = 0.75 + 0.25 * Math.sin(t * 0.37 + 5 * Math.sin(t * 0.11)), cerca = Math.exp(-((d / 0.03) ** 2)); pon(R.est.gain, 0.3 * va * (0.7 + 0.3 * clima) * (1 - 0.45 * cerca)); R.est.filtro.frequency.setTargetAtTime(1500 + 520 * Math.sin(x * 41) + 330 * Math.sin(x * 97 + 1), a, 0.1); pon(R.fondo.gain, 0.2 + 0.12 * Math.sin(x * 63 + 2));
    const pita = Math.abs(d) * 21000; R.silba.frequency.setTargetAtTime(Math.max(30, pita), a, 0.05); pon(R.gs.gain, pita < 45 ? 0 : 0.045 * Math.exp(-((d / 0.045) ** 2)) * Math.max(0.06, Math.exp(-this.quieta / 2.5))); // el silbido se va si el dial se queda quieto
    pon(R.voz.gain, r.claridad * 1.1 * (0.55 + 0.45 * Math.sin(t * 1.9) * Math.sin(t * 0.7 + 1))); // va y viene
    if (r.encendida && t > this.sig.chispa || t < this.sig.chispa - 5) { this.sig.chispa = t + (0.05 + 0.9 * z() * z()) * (2.2 - 1.2 * clima); this.#golpeDe(this.blanco, a + 0.01, 0.008 + 0.03 * z(), R.entra, 0.25 + 0.7 * z() * z(), 0.001, 'bandpass', 1000 + 1500 * z(), 0.8); }
  }
  #tictac(t, par) { const d = this.en.mecanismo; this.#golpeDe(this.blanco, t, 0.03, d, 0.3, 0.001, 'bandpass', par ? 2300 : 1850, 5); this.#tono(t, 0.07, d, 0.045, par ? 930 : 790); this.#tono(t, 0.05, d, 0.09, par ? 215 : 190); }

  /** 0 cerrada, 1 abierta de par en par. */
  ventana(x) { this.x = x; const f = PARED[0] * Math.pow(PARED[1] / PARED[0], x), a = this.ctx.currentTime; for (const n of this.fuera) { n.frequency.setTargetAtTime(f, a, 0.07); n.entra.gain.setTargetAtTime(1 + 1.1 * x, a, 0.07); } }
  oye(p, frente, arriba) { const L = this.ctx.listener; if (L.positionX) { L.positionX.value = p.x; L.positionY.value = p.y; L.positionZ.value = p.z; L.forwardX.value = frente.x; L.forwardY.value = frente.y; L.forwardZ.value = frente.z; L.upX.value = arriba.x; L.upY.value = arriba.y; L.upZ.value = arriba.z; } else { L.setPosition(p.x, p.y, p.z); L.setOrientation(frente.x, frente.y, frente.z, arriba.x, arriba.y, arriba.z); } }
  /** Lo que tarda en oírse algo desde que se pide. */
  get tarda() { return Math.min(0.15, (this.ctx.outputLatency || this.ctx.baseLatency || 0.03) + 0.005); }
}