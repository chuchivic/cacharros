// El sonido del valle, hecho entero aquí: viento, agua, pájaros, grillos, lluvia, truenos y el silencio de la nieve.
// Escucha lo mismo que se ve: las rachas son las que mueven la hierba y el río suena lo que lleva.
import { RUMBO } from './mundo.js';
import { ARBOL } from './terreno.js';
import { dado } from './azar.js';
import { f, ventana, mod, ANIO } from './tiempo.js';

const TAU = Math.PI * 2, lim = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x), sm = (a, b, x) => { const t = lim((x - a) / (b - a)); return t * t * (3 - 2 * t); };

/** La racha en un punto: la misma cuenta que hace viento() en la tarjeta gráfica. */
export function racha(ru, e, reloj, x, z) {
  const px = x - reloj.racha[0], pz = z - reloj.racha[1], a = px * RUMBO[0] + pz * RUMBO[1], b = -px * RUMBO[1] + pz * RUMBO[0], N = ru.N;
  const lee = (u, v, c) => { u = mod(u, 1) * N - .5; v = mod(v, 1) * N - .5; const i = Math.floor(u), j = Math.floor(v), s = u - i, t = v - j, q = (p, r) => ru.d[(mod(r, N) * N + mod(p, N)) * 4 + c]; return (q(i, j) * (1 - s) + q(i + 1, j) * s) * (1 - t) + (q(i, j + 1) * (1 - s) + q(i + 1, j + 1) * s) * t; };
  return sm(.40, .92, lee(a / 150, b / 330, 0) * .68 + lee(a / 52 + .37, b / 96 + .37, 1) * .42);
}

export class Sonido {
  constructor(ru) { this.ru = ru; this.vivo = false; this.volumen = 1; this.r = dado(Math.floor(Math.random() * 1e9)); this.prox = { ave: 0, buho: 0, grulla: 0, cuco: 0 }; }

  /** Monta la mesa de mezclas. Hay que llamarlo desde un toque. */
  enciende(ctx) {
    if (this.vivo) { this.ctx.resume?.(); return; } const c = (this.ctx = ctx ?? new (window.AudioContext || window.webkitAudioContext)()); this.vivo = true; if (!ctx) c.resume();
    this.salida = c.createGain(); this.salida.gain.value = 0; const comp = c.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 3; comp.knee.value = 18; this.salida.connect(comp).connect(c.destination); this.salida.gain.setTargetAtTime(this.volumen * .9, c.currentTime + .05, 1.1);
    this.tapa = c.createBiquadFilter(); this.tapa.type = 'lowpass'; this.tapa.frequency.value = 16000; this.tapa.Q.value = .3; this.tapa.connect(this.salida);        // la nieve se come los agudos
    this.eco = c.createConvolver(); this.eco.buffer = this.sala(2.4); this.ecoG = c.createGain(); this.ecoG.gain.value = .5; this.eco.connect(this.ecoG).connect(this.tapa);
    const b = this.buf = { blanco: this.ruido(6, 0), pardo: this.ruido(9, 1), remanso: this.remanso(11), burbujas: this.burbujas(17), lluvia: this.gotas(6), grillos: this.grillos(7), cigarras: this.cigarras(5) }, p = (this.pista = {});
    const via = (n, buf, ...filtros) => { const s = c.createBufferSource(); s.buffer = buf; s.loop = true; s.loopEnd = buf.duration; const g = c.createGain(); g.gain.value = 0; let u = s; for (const [tipo, fr, q] of filtros) { const fi = c.createBiquadFilter(); fi.type = tipo; fi.frequency.value = fr; fi.Q.value = q; u = u.connect(fi); (p[n + 'F'] ||= []).push(fi); } u.connect(g).connect(this.tapa); s.start(0, Math.random() * buf.duration); p[n] = g.gain; };
    via('viento', b.pardo, ['lowpass', 520, .4], ['highpass', 70, .4]); via('aire', b.blanco, ['bandpass', 760, .55]); via('hojas', b.blanco, ['bandpass', 3600, .55]); via('silbo', b.blanco, ['bandpass', 560, 9]);
    via('agua', b.remanso, ['lowpass', 1900, .3], ['highpass', 190, .3]); via('burbujas', b.burbujas, ['lowpass', 3200, .3]); via('crecida', b.pardo, ['bandpass', 340, .5]); via('lluvia', b.lluvia, ['highpass', 500, .3]); via('chaparron', b.blanco, ['bandpass', 1500, .35]); via('grillos', b.grillos); via('cigarras', b.cigarras);
  }
  silencia(si) { this.volumen = si ? 0 : 1; if (this.vivo) { this.salida.gain.cancelScheduledValues(this.ctx.currentTime); this.salida.gain.setTargetAtTime(this.volumen * .9, this.ctx.currentTime, .35); } }
  duerme(si) { if (this.vivo) si ? this.ctx.suspend() : this.ctx.resume(); }

  // ---------- grabaciones que se fabrican al encender; todas dan la vuelta sin costura ----------
  lazo(seg, hace, canales = 2) { const c = this.ctx, n = Math.floor(seg * c.sampleRate), b = c.createBuffer(canales, n, c.sampleRate); for (let k = 0; k < canales; k++) hace(b.getChannelData(k), n, c.sampleRate, k, dado(11 + k * 7 + n)); return b; }
  /** Un ruido sin fin: lo que seguiría sonando tras el final se funde con el principio, y así la vuelta no da un chasquido. */
  tela(seg, crea) { return this.lazo(seg, (d, n, F, k, r) => { const da = crea(r), m = Math.floor(F * .5); for (let i = 0; i < n; i++) d[i] = da(); for (let i = 0; i < m; i++) d[i] = d[i] * Math.sqrt(i / m) + da() * Math.sqrt(1 - i / m); }); }
  ruido(seg, pardo) { return this.tela(seg, (r) => { let y = 0; return pardo ? () => (y = y * .985 + (r() * 2 - 1) * .115) : () => (r() * 2 - 1) * .5; }); }
  /** El fondo del río: ruido rosa, que reparte por igual graves y agudos, con un vaivén lento distinto en cada oído. */
  remanso(seg) {
    const b = this.tela(seg, (r) => { let x = 0, y = 0, z = 0; return () => { const w = r() * 2 - 1; x = .99765 * x + w * .099; y = .963 * y + w * .2965; z = .57 * z + w * 1.0527; return (x + y + z + w * .1848) * .2; }; });
    for (let k = 0; k < 2; k++) { const d = b.getChannelData(k), n = d.length; for (let i = 0; i < n; i++) { const a = (TAU * i) / n; d[i] *= 1 + .16 * Math.sin(2 * a + k * 1.1) + .10 * Math.sin(5 * a + 2 + k * 1.7); } } return b;
  }
  /** Gorgoteos: grupos de burbujas cortas y redondas. Cada una apenas sube de tono y llega a los dos oídos, a uno un pelo antes. */
  burbujas(seg) {
    const c = this.ctx, F = c.sampleRate, n = Math.floor(seg * F), b = c.createBuffer(2, n, F), oidos = [b.getChannelData(0), b.getChannelData(1)], r = dado(29);
    const una = (t0, fr, dura, v, pan) => { const l = Math.floor(dura * 6 * F), sube = .03 + .08 * r(), ataque = F * (.0015 + .8 / fr), i0 = Math.floor(t0 * F); oidos.forEach((d, k) => { const lado = k ? pan : -pan, g = v * Math.sqrt((1 + lado * .7) / 2), tarde = Math.floor(F * .0005 * Math.max(0, -lado)); let fa = 0; for (let i = 0; i < l; i++) { const t = i / (dura * F); fa += (TAU * fr * (1 + sube * Math.min(1, t * .4))) / F; d[(i0 + tarde + i) % n] += Math.sin(fa) * g * Math.exp(-t) * (i < ataque ? .5 - .5 * Math.cos((Math.PI * i) / ataque) : 1); } }); };
    for (let q = 0; q < seg * 13; q++) { const t0 = r() * seg, f0 = 480 * 2 ** (1.6 * r()), pan = r.entre(-.8, .8), v = .05 + .10 * r() * r(), cuantas = 3 + ((r() * 9) | 0), largo = r.entre(.10, .50); for (let i = 0; i < cuantas; i++) { const fr = f0 * 2 ** r.entre(-.45, .45); una(t0 + largo * r(), fr, .011 * (700 / fr) ** .8 * r.entre(.7, 1.5), v * r.entre(.3, 1), pan + r.entre(-.2, .2)); } }
    for (let q = 0; q < seg * .8; q++) una(r() * seg, r.entre(270, 420), r.entre(.018, .030), r.entre(.05, .10), r.entre(-.5, .5));                // y de vez en cuando, una gorda
    return b;
  }
  gotas(seg) { return this.lazo(seg, (d, n, F, k, r) => { for (let b = 0; b < 5200; b++) { const i0 = Math.floor(r() * n), l = Math.floor(F * (.0009 + .004 * r())), v = .03 + .22 * r() ** 5, fr = 1400 + 5200 * r(); for (let i = 0; i < l * 4; i++) d[(i0 + i) % n] += Math.sin((TAU * fr * i) / F) * v * Math.exp(-i / l) * (r() * .6 + .6); } }); }
  grillos(seg) {                                                // cinco grillos, cada uno con su nota y su compás
    const G = [[4250, .62, 3, -.7, 1], [4480, .55, 3, .5, .7], [3980, .74, 4, .1, .5], [4720, .48, 3, .85, .38], [4120, .9, 4, -.3, .32]];
    return this.lazo(seg, (d, n, F, k) => { G.forEach(([fr, cada, pul, pan, v], g) => { const veces = Math.round(seg / cada), g0 = v * (k ? Math.sqrt((1 + pan) / 2) : Math.sqrt((1 - pan) / 2)) * .16; for (let q = 0; q < veces; q++) { if ((q * 7 + g * 3) % 11 === 0) continue; const t0 = (q / veces) * seg + g * .13; for (let u = 0; u < pul; u++) { const i0 = Math.floor((t0 + u * .036) * F), l = Math.floor(.021 * F); for (let i = 0; i < l; i++) { const e = Math.sin((Math.PI * i) / l) ** 1.5, fa = (TAU * fr * i) / F; d[(i0 + i) % n] += (Math.sin(fa) + .22 * Math.sin(2 * fa)) * e * g0 * (.7 + .3 * u); } } } }); });
  }
  cigarras(seg) { return this.lazo(seg, (d, n, F, k, r) => { let y = 0, w = 0; for (let i = 0; i < n; i++) { const t = i / F, x = r() * 2 - 1; y += (x - y) * .75; w += (y - w) * .35; const am = Math.max(0, Math.sin(TAU * 92 * t)) ** 2 * (.55 + .45 * Math.sin((TAU * 2 * i) / n + k * .7)) + .5 * Math.max(0, Math.sin(TAU * 117 * t + 1)) ** 2 * (.5 + .5 * Math.sin((TAU * 3 * i) / n + 2)); d[i] = (y - w) * am * .30; } }); }
  sala(seg) { return this.lazo(seg, (d, n, F, k, r) => { let y = 0; for (let i = 0; i < n; i++) { const t = i / n; y += ((r() * 2 - 1) - y) * (.65 - .5 * t); d[i] = y * Math.pow(1 - t, 3.2) * (i < F * .012 ? i / (F * .012) : 1) * .5; } }); }

  // ---------- notas sueltas ----------
  /** Una nota de pájaro: de f0 a f1 en dur segundos. */
  nota(t, f0, f1, dur, vol, pan, { arm = .12, vib = 0, vibF = 28, tipo = 'sine', eco = .5, curva = 0 } = {}) {
    const c = this.ctx, o = c.createOscillator(), g = c.createGain(), p = c.createStereoPanner(), e = c.createGain(); o.type = tipo; o.frequency.setValueAtTime(f0, t); if (curva) o.frequency.exponentialRampToValueAtTime(Math.max(f0, f1) * (1 + curva), t + dur * .45); o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + Math.min(.022, dur * .3)); g.gain.setValueAtTime(vol, t + dur * .6); g.gain.exponentialRampToValueAtTime(vol * .002 + 1e-5, t + dur + .03); p.pan.value = pan; e.gain.value = eco; o.connect(g).connect(p).connect(this.tapa); p.connect(e).connect(this.eco); o.start(t); o.stop(t + dur + .06);
    if (arm) { const o2 = c.createOscillator(), g2 = c.createGain(); o2.frequency.setValueAtTime(f0 * 2, t); o2.frequency.exponentialRampToValueAtTime(f1 * 2, t + dur); g2.gain.value = arm; o2.connect(g2).connect(g); o2.start(t); o2.stop(t + dur + .06); }
    if (vib) { const l = c.createOscillator(), lg = c.createGain(); l.frequency.value = vibF; lg.gain.value = f0 * vib; l.connect(lg).connect(o.frequency); l.start(t); l.stop(t + dur + .06); }
  }
  ave(t, dia, sol) {
    const r = this.r, pan = r.entre(-.85, .85), v = r.entre(.012, .040) * (r() < .3 ? 1.5 : 1), q = r();
    if (q < .30) { let u = t; const n = 3 + ((r() * 4) | 0); for (let i = 0; i < n; i++) { const a = r.entre(1750, 2900), d = r.entre(.10, .30); this.nota(u, a, a * r.entre(.72, 1.35), d, v * 1.25, pan, { arm: .16, vib: r() < .3 ? .03 : 0, eco: .7, curva: r() < .5 ? .08 : 0 }); u += d + r.entre(.03, .16); } }              // mirlo
    else if (q < .52) { const a = r.entre(3700, 4500), n = 3 + ((r() * 3) | 0); for (let i = 0; i < n; i++) { this.nota(t + i * .31, a, a * .985, .10, v * .75, pan); this.nota(t + i * .31 + .135, a * .765, a * .75, .13, v * .75, pan); } }          // carbonero
    else if (q < .74) { let u = t; const n = 7 + ((r() * 9) | 0); for (let i = 0; i < n; i++) { const a = r.entre(3000, 5600), d = r.entre(.025, .07); this.nota(u, a, a * r.entre(.7, 1.4), d, v * .55, pan, { arm: .05 }); u += d + r.entre(.015, .05); } }                                                         // petirrojo
    else if (q < .9) { const a = r.entre(4300, 5200), n = 5 + ((r() * 7) | 0); for (let i = 0; i < n; i++) this.nota(t + i * .085, a * (1 - i * .035), a * (.9 - i * .035), .055, v * .6 * (1 - i * .04), pan, { arm: .04 }); }                                                                           // pinzón
    else for (let i = 0; i < 4; i++) this.nota(t + i * .12 + r() * .03, r.entre(2600, 3300), r.entre(4200, 5200), .06, v * .5, pan, { arm: .08 });
  }
  cuco(t) { const v = .032, pan = this.r.entre(-.9, .3), n = 3 + ((this.r() * 4) | 0); for (let i = 0; i < n; i++) { this.nota(t + i * 1.28, 700, 672, .17, v, pan, { arm: .10, eco: 1.1 }); this.nota(t + i * 1.28 + .36, 556, 540, .26, v, pan, { arm: .10, eco: 1.1 }); } }
  buho(t) { const pan = this.r.entre(-.8, .8), o = { arm: .05, eco: 1.3 }; this.nota(t, 392, 372, .75, .045, pan, o); this.nota(t + 2.1, 380, 372, .14, .024, pan, o); for (let i = 0; i < 4; i++) this.nota(t + 2.42 + i * .13, 384, 380, .09, .032, pan, o); this.nota(t + 2.96, 402, 356, 1.1, .046, pan, { ...o, vib: .012, vibF: 6 }); }
  grulla(t) { const p = this.r.entre(-.5, .9), n = 2 + ((this.r() * 3) | 0); for (let i = 0; i < n; i++) { const a = this.r.entre(760, 960); this.nota(t + i * this.r.entre(.3, .55), a * .84, a, .34, .016, p + this.r.gauss() * .15, { tipo: 'triangle', arm: .5, vib: .055, vibF: 27, eco: 1.2, curva: .06 }); } }
  soplo(t, dur, fr, q, vol, pan = 0, forma = null, tipo = 'bandpass', buf = 'blanco', eco = .15) {
    const c = this.ctx, s = c.createBufferSource(), b = c.createBiquadFilter(), g = c.createGain(), p = c.createStereoPanner(), e = c.createGain(); s.buffer = this.buf[buf]; s.loop = true; b.type = tipo; b.frequency.setValueAtTime(fr[0], t); b.frequency.exponentialRampToValueAtTime(fr[1], t + dur); b.Q.value = q;
    const F = forma ?? [0, 1, .6, .2, 0]; g.gain.setValueAtTime(0, t); F.forEach((v, i) => i && g.gain.linearRampToValueAtTime(vol * v, t + (dur * i) / (F.length - 1))); p.pan.value = pan; e.gain.value = eco; s.connect(b).connect(g).connect(p).connect(this.tapa); p.connect(e).connect(this.eco); s.start(t, Math.random() * 4); s.stop(t + dur + .05);
  }
  trueno(lejos) { if (!this.vivo) return; const t = this.ctx.currentTime + lim(lejos / 340, .3, 5), v = .85 * lim(1.15 - lejos / 9000, .22, 1), r = this.r; this.soplo(t, 5.5, [mezc(700, 260, lejos), 70], .3, v, r.entre(-.4, .4), [0, .5, .9, .55, .75, .4, .5, .28, .18, .1, .04, 0], 'lowpass', 'pardo', .8); this.soplo(t + .5, 4.2, [180, 48], .5, v * .9, r.entre(-.5, .5), [0, .7, .4, .6, .2, 0], 'lowpass', 'pardo', .5); }
  /** Sacudir el árbol: crujen las ramas y suena lo que lleve encima. */
  sacude(e) {
    if (!this.vivo) return; const t = this.ctx.currentTime, hojas = this.copa(e.dia), nieve = e.nieve.ramas; const olas = [0, 1, .35, .85, .3, .6, .2, .35, .1, .15, 0];
    if (hojas > .05) this.soplo(t, 2.4, [e.dia > f(9, 25) ? 4800 : 3000, 2400], .5, .16 * hojas, -.25, olas); if (nieve > .1) { this.soplo(t + .1, 1.8, [900, 380], .4, .20 * nieve, -.25, [0, .7, .5, 1, .6, .3, .1, 0], 'lowpass'); for (let i = 0; i < 6; i++) this.soplo(t + .5 + this.r() * 1.6, .22, [240, 90], .7, .20 * nieve, this.r.entre(-.6, .2), [0, 1, .3, 0], 'lowpass', 'pardo', .05); }
    for (let i = 0; i < 3; i++) this.nota(t + .05 + i * .33, 150 + 30 * this.r(), 92, .10, .028, -.25, { tipo: 'triangle', arm: .3, eco: .1 });
  }
  /** Cuánta hoja lleva el árbol, para saber cómo suena. */
  copa(dia) { return Math.max(ventana(dia, f(4, 16), f(5, 16), f(10, 14), f(11, 26)), .35 * ventana(dia, f(4, 8), f(4, 18), f(4, 26), f(5, 10))); }

  /** Unas diez veces por segundo: pone cada pista a la altura de lo que está pasando. */
  actualiza(e, reloj) {
    if (!this.vivo) return; const c = this.ctx, t = c.currentTime, p = this.pista, v = e.vida, pon = (n, x, T = .35) => p[n].setTargetAtTime(Math.max(0, x), t, T); if (t < (this.toca ?? 0)) return; this.toca = t + .09;
    const ra = racha(this.ru, e, reloj, ...ARBOL), k = e.viento.fuerza * (.42 + 1.15 * ra * e.viento.racha), manto = sm(8, -30, e.nieve.cota), hojas = this.copa(e.dia), seca = sm(f(9, 25), f(10, 25), e.dia) * (e.dia < 340 ? 1 : 0), callado = 1 - .68 * manto;
    pon('viento', .34 * k * callado, .25); pon('aire', .085 * k * k * callado, .25); pon('hojas', (.012 + .15 * k * k) * hojas * (1 + .5 * seca) * (1 - .4 * e.lluvia), .2); p.hojasF[0].frequency.setTargetAtTime(3000 + 1700 * seca, t, 1); pon('silbo', .05 * manto * k * sm(.35, 1, ra), .5); p.silboF[0].frequency.setTargetAtTime(480 + 210 * ra, t, .8);
    const rio = e.rio.caudal * (1 - .88 * e.rio.hielo); const corre = (.07 * (1 - .75 * e.rio.hielo) + .30 * Math.sqrt(rio) * (1 - .5 * e.rio.hielo)); pon('agua', .23 * corre * (1 + .6 * rio * rio)); pon('burbujas', 3.1 * corre * (1 - .25 * rio)); pon('crecida', .14 * rio * rio);
    p.aguaF[0].frequency.setTargetAtTime((1000 + 1100 * Math.sqrt(rio)) * (1 - .5 * e.rio.hielo), t, .8); p.burbujasF[0].frequency.setTargetAtTime(3200 * (1 - .6 * e.rio.hielo), t, .8);        // bajo el hielo, el río suena sordo
    pon('lluvia', .34 * e.lluvia); pon('chaparron', .15 * e.lluvia * e.lluvia); pon('grillos', .42 * v.grillos, .8); pon('cigarras', .085 * v.cigarras, .8);
    this.tapa.frequency.setTargetAtTime(16000 * Math.pow(.17, manto * (.75 + .25 * e.nevada)), t, .5); this.ecoG.gain.setTargetAtTime(.55 * (1 - .75 * manto), t, .5);
    // los que cantan de vez en cuando; al amanecer, casi todos a la vez
    const a = e.sol.alt, alba = Math.exp(-(((a - 2) / 9) ** 2)) * (e.hora < 12 ? 1 : .35), P = this.prox, r = this.r, luego = (n, media, hace) => { if (t >= P[n]) { if (P[n] > 0) hace(t + .02); P[n] = t + media * (.35 + 1.3 * r()); } };
    const canta = v.pajaros * ventana(e.dia, f(3, 10), f(4, 10), f(7, 10), f(8, 20)) + .30 * v.pajaros; if (canta > .02) luego('ave', 1.5 / (canta * (.55 + 1.9 * alba)), (u) => this.ave(u, e.dia, a)); else if (e.nieve.espesor > .02 && a > 4 && e.nevada < .1) luego('ave', 24, (u) => { const q = r.entre(5200, 6100), z = r.entre(-.7, .7); for (let i = 0; i < 3; i++) this.nota(u + i * .16, q, q * .97, .07, .010, z, { arm: 0 }); });
    if (ventana(e.dia, f(4, 12), f(4, 25), f(6, 10), f(6, 25)) > .3 && a > 0 && e.lluvia < .2) luego('cuco', 26, (u) => this.cuco(u)); if (e.noche > .8 && e.lluvia < .2 && ventana(e.dia, f(9, 10), f(10, 5), f(3, 15) + ANIO, f(4, 20) + ANIO) > .3) luego('buho', 30, (u) => this.buho(u)); if (v.grullas > .3) luego('grulla', 5.5, (u) => this.grulla(u));
  }
}
const mezc = (a, b, lejos) => a + (b - a) * lim(lejos / 7000);
