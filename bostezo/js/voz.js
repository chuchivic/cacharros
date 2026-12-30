// La voz de un bostezo, calculada muestra a muestra a partir del mismo plan que mueve la cara. No sabe nada de Web Audio.
// Aire (ruido) y cuerdas vocales (pulsos) pasan por cinco resonancias que siguen a la boca: por eso el «aaah» se abre y se cierra a la vez que ella.
import { lim, mez, suave, pista } from './gesto.js';
const { sin, cos, PI, exp, max, min, abs, floor } = Math;
// talla: lo pequeño que es el tubo (1, el de una persona) · f0: tono · soplo: aire en la voz · toma: lo que suena al coger aire · ronca: aspereza · canta: forma del tono al soltarlo
export const VOCES = {
  bicho: { talla: 1.02, f0: 158, soplo: .5, toma: 1, ronca: .12, vol: 1, canta: [1.12, 1.42, 1.02, .74], chas: 1 },
  // Casi no suena al coger aire; al soltarlo, un maullido que no llega a salir
  gato: { talla: 1.75, f0: 560, soplo: .35, toma: .24, gime: .2, ronca: .08, vol: .62, canta: [1.0, 1.32, .98, .62], chas: .9 },
  // Un portón: ronco de principio a fin
  hipo: { talla: .56, f0: 66, soplo: .8, toma: 1.25, gime: 5, ronca: .55, vol: 1.15, canta: [.95, 1.28, 1.0, .62], chas: 1.4 },
  // Coge aire a tirones y suelta un gorjeo
  bebe: { talla: 1.42, f0: 385, soplo: .45, toma: .5, gime: .8, ronca: .05, vol: .66, canta: [1.0, 1.36, 1.12, .82], chas: .8, tirones: 1 },
  // El gañido sube antes de cerrar la boca de golpe
  perro: { talla: 1.22, f0: 430, soplo: .3, toma: .4, silba: 1, ronca: .1, vol: .64, canta: [1.55, 1.95, 1.1, .7], chas: 1.3, extra: o => { o.toc(o.B - .02, 520, .10, .012, .4); o.soplo(o.B - .02, 1500, 1200, .3, .002, .01); } },
};
const res = () => ({ a: 0, b: 0, c: 0, y1: 0, y2: 0 }), pon = (r, f, bw, sr) => { f = min(f, sr * .46); r.c = -exp(-2 * PI * bw / sr); r.b = 2 * exp(-PI * bw / sr) * cos(2 * PI * f / sr); r.a = 1 - r.b - r.c; }, pasa = (r, x) => { const y = r.a * x + r.b * r.y1 + r.c * r.y2; r.y2 = r.y1; r.y1 = y; return y; };

// Generador: va calculando a ratos, para no parar la animación. Al acabar devuelve las muestras
export function* sintetiza(p, sr = 32000) {
  const Q = VOCES[p.quien], n = Math.ceil((p.dura + .5) * sr), s = new Float32Array(n), BL = 64; let z = (p.semilla * 7919 + 13) >>> 0; const r = () => (z = (z * 1664525 + 1013904223) >>> 0) / 4294967296, v = k => 1 + (r() * 2 - 1) * k;
  const A = p.ti + p.tp, B = A + p.te, am = p.amago, F = [res(), res(), res(), res(), res()], N = [res(), res()], hf = res(), nar = res(), c = Q.canta, f0 = Q.f0 * v(.07);
  // Cuánta voz hay y a qué tono
  const voz = am ? pista([[A + .05, 0], [A + .16, .22 * am], [A + p.te, 0]]) : pista([[A - .04, 0], [A + .07, .45], [A + p.te * .16, 1], [A + p.te * .42, .72], [A + p.te * .7, .34], [A + p.te * .93, .1], [B + .05, 0]]);
  const tono = am ? pista([[A, 1.1], [A + p.te, .8]]) : pista([[0, c[0] * .9], [p.ti, c[0] * 1.25], [A, c[0] * v(.05)], [A + p.te * .2, c[1] * v(.08)], [A + p.te * .55, c[2] * v(.08)], [B, c[3] * v(.06)]]);
  const tenso = am ? () => 0 : Q.silba ? pista([[p.ti * .45, 0], [p.ti * .9, .07], [p.ti + p.tp * .6, .20], [A - .06, .34], [A + .02, 0]]) : pista([[p.ti * .8, 0], [p.ti * 1.02, .05 * (Q.gime ?? 1)], [p.ti + p.tp * .3, .012], [A - .12, .010], [A - .03, 0]]);      // el quejido flojito de cuando ya no cabe más aire
  let ph = 0, ant = 0, lp = 0, jit = 1, ap = 0, av = 0, ah = 0, agr = 0, ro = 0, y1 = 0, dc = 0, pul = 0;
  for (let i = 0; i < n; i += BL) {
    const t = i / sr, a = lim(p.abre(t), 0, 1.1), re = p.redondo(t), k = Q.talla, d = .03, fl = (p.pecho(t + d) - p.pecho(t - d)) / (2 * d), dentro = max(0, fl), fuera = max(0, -fl), tm = p.tiembla(t), osc = 1 + tm * .5 * sin(2 * PI * 8.5 * t) * (1 - suave(A, B, t) * .5), ab = a ** .75, cerrada = 1 - suave(.0, .09, a);
    // Al coger aire la garganta se ensancha: la primera resonancia sube más que al hablar
    pon(F[0], (270 + 590 * ab + (t < A ? 70 * a : 0)) * k * (1 - .10 * re), (t < A ? 190 : 95 + 90 * a), sr); pon(F[1], (1020 + 300 * ab - 260 * re) * k, t < A ? 230 : 130, sr); pon(F[2], (2480 - 160 * re + 120 * a) * k, 220, sr); pon(F[3], 3500 * k, 330, sr); pon(F[4], 4600 * k, 480, sr); pon(hf, min(9000, 5200 + 2600 * a), 4200, sr); pon(nar, 420 * k, 160, sr);
    const V = voz(t) * (am ? 1 : 1), Te = tenso(t), mAp = (Q.toma * .60 * min(1.4, dentro * 2.2) ** 1.5 * (.4 + .6 * a) + .34 * min(1.6, fuera * 1.4) ** 1.2 * (.35 + Q.soplo) * (1 - .85 * cerrada)) * osc * (Q.tirones && t < p.ti ? .55 + .45 * sin(2 * PI * 5.2 * t) * suave(.2, .7, t / p.ti) + .2 : 1) + .012 * tm, mAv = (V * .9 + Te) * osc, mAh = (.050 * Q.toma * min(1.3, dentro * 2.2) ** 1.6 * a + .02 * fuera * a), g = tono(t) * f0 * (1 + .035 * tm * sin(2 * PI * 6.7 * t)); const f = g * jit; jit = 1 + (jit - 1) * .8 + (r() - .5) * (.012 + .05 * Q.ronca + (V > 0 && V < .3 && t > A ? .03 : 0));
    for (let j = 0; j < BL && i + j < n; j++) {
      const u = 1 / 200; ap += (mAp - ap) * u; av += (mAv - av) * u; ah += (mAh - ah) * u; ph += f / sr; if (ph >= 1) { ph -= 1; pul = 1 + (r() - .5) * Q.ronca * 1.6; agr = 1 - agr; }
      const oq = .66, x = ph / oq, gl = x < 1 ? 6.75 * x * x * (1 - x) * pul * (1 - Q.ronca * .55 * agr) : 0, dg = (gl - ant) * sr / f * .055; ant = gl; lp += (dg - lp) * .42; const rui = r() * 2 - 1; ro += (rui - ro) * .72;
      let e = lp * av * .72 + ro * (ap * 1.25 * (.62 + (av > .02 ? .5 * gl : .38)) + av * Q.soplo * .16 * (.3 + gl)) * .55; const nas = pasa(nar, e) * .55; for (let m = 4; m >= 0; m--) e = pasa(F[m], e); e = mez(e, nas, cerrada * .9); e += pasa(hf, rui) * ah * 3; s[i + j] += e;
    }
    if (i % 8192 == 0) yield;
  }
  // Un golpe que resuena y se apaga: sirve para despegar los labios, tragar y las burbujitas
  const toc = (t, f, amp, dur, baja = 0) => { const i0 = floor(t * sr), m = floor(dur * 7 * sr); let fa = r() * 6; for (let i = 0; i < m && i0 + i < n; i++) { const x = i / sr; fa += 2 * PI * (f * (1 - baja * min(1, x / dur / 3))) / sr; if (i0 + i >= 0) s[i0 + i] += sin(fa) * amp * exp(-x / dur) * min(1, i / 12); } }, soplo = (t, f, bw, amp, sube, baja) => { const q = res(), i0 = floor(t * sr), m = floor((sube + baja * 5) * sr); pon(q, f, bw, sr); for (let i = 0; i < m; i++) { const x = i / sr, w = pasa(q, r() * 2 - 1) * amp * (x < sube ? (x / sube) ** 2 : exp(-(x - sube) / baja)); if (i0 + i >= 0 && i0 + i < n) s[i0 + i] += w; } };
  for (const [i, t] of p.chas.entries()) { const w = Q.chas * (i == 0 ? .75 : 1) * v(.3) * (am ? .5 : 1), k = Q.talla ** .6; soplo(t - .035, 1500 * k, 900, .16 * w, .03, .006); toc(t, 820 * k * v(.15), .15 * w, .007, .3); toc(t + .002, 1750 * k * v(.15), .12 * w, .0045); toc(t + .009, 1250 * k * v(.2), .08 * w, .006); soplo(t, 3400 * k, 2600, .55 * w, .001, .005); for (let q = 0; q < 6; q++) { const h = t + .012 + r() * .10; toc(h, (1500 + r() * 2600) * k, .035 * w * r(), .003); } }
  if (p.traga) { const k = Q.talla ** .5, t = p.traga; toc(t, 420 * k, .07 * Q.chas, .022, .55); toc(t + .075, 300 * k, .09 * Q.chas, .026, -.5); soplo(t, 900 * k, 500, .12 * Q.chas, .02, .02); soplo(t + .30, 620 * k, 700, .085, .16, .13); }
  Q.extra?.({ s, p, sr, toc, soplo, r, v, A, B }); yield;
  for (let i = 0; i < n; i++) { dc += (s[i] - dc) * .004; const x = (s[i] - dc) * 1.5 * Q.vol * min(1, (n - i) / 900); s[i] = Math.tanh(x); }
  return s;
}
export const deUnaVez = (p, sr) => { const g = sintetiza(p, sr); let x; do x = g.next(); while (!x.done); return x.value; };
