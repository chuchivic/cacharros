// El bostezo, sin pantalla ni sonido: cuánto dura cada parte y cómo está la cara en cada instante.
// planea() decide un bostezo entero antes de que empiece, siempre distinto. La cara (cabeza.js) y la voz (voz.js) leen el mismo plan, así que casan.
// Tiempos: coge aire (ti) → tope (tp) → lo suelta (te) → chasquea y vuelve en sí (ta).
const { min, max, sin, PI, exp } = Math;
export const lim = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, mez = (a, b, t) => a + (b - a) * t, suave = (a, b, x) => { x = lim((x - a) / (b - a)); return x * x * (3 - 2 * x); };

// Una pista: puntos [tiempo, valor] unidos sin pasarse de largo (Hermite monótona)
export function pista(p) {
  const n = p.length, d = [], m = []; for (let i = 0; i < n - 1; i++) d[i] = (p[i + 1][1] - p[i][1]) / max(1e-4, p[i + 1][0] - p[i][0]);
  for (let i = 0; i < n; i++) m[i] = i == 0 || i == n - 1 || d[i - 1] * d[i] <= 0 ? 0 : 2 / (1 / d[i - 1] + 1 / d[i]);
  return t => { if (t <= p[0][0]) return p[0][1]; if (t >= p[n - 1][0]) return p[n - 1][1]; let i = 0; while (t > p[i + 1][0]) i++; const h = p[i + 1][0] - p[i][0], u = (t - p[i][0]) / h, v = 1 - u; return (1 + 2 * u) * v * v * p[i][1] + u * v * v * h * m[i] + u * u * (3 - 2 * u) * p[i + 1][1] - u * u * v * h * m[i + 1]; };
}

// Lo que distingue a cada uno: segundos de cada parte, cuánto abre, y sus manías
export const MODOS = {
  bicho: { ti: 3.7, tp: 1.7, te: 2.3, abre: 1, ladea: .10, tiembla: 1, hz: 8.5, riza: .25, chasca: 3, lagrima: 1 },
  gato: { ti: 1.9, tp: 1.05, te: .95, abre: 1, ladea: .16, tiembla: .8, hz: 11, riza: 1, chasca: 2, lagrima: .6 },
  hipo: { ti: 3.5, tp: 2.1, te: 2.5, abre: 1, ladea: .05, tiembla: 1, hz: 5.2, riza: .1, chasca: 1, lagrima: 1 },
  bebe: { ti: 2.5, tp: 1.3, te: 1.6, abre: 1, ladea: .20, tiembla: 1.25, hz: 9.6, riza: .35, chasca: 3, lagrima: 1 },
  perro: { ti: 2.1, tp: 1.15, te: .8, abre: 1, ladea: .12, tiembla: .8, hz: 9, riza: .8, chasca: 2, lagrima: .7 },
};

export const azar = s => () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296;
// amago: 0, un bostezo entero; de 0 a 1, hasta dónde llega antes de arrepentirse
export function planea(quien, r = Math.random, amago = 0, prisa = 1) {
  const M = MODOS[quien], v = k => 1 + (r() * 2 - 1) * k, lado = r() < .5 ? -1 : 1, p = { quien, amago, lado, semilla: r() * 1e6 | 0 };
  if (amago) {
    const s = p.ti = (1.1 + 1.5 * amago) * v(.15), a = amago * v(.1), g = .35 + .35 * r(), f = s + g; p.tp = g; p.te = .5 + .3 * r(); p.ta = 1.1; const e = f + p.te; p.chas = [e + .35]; p.dura = e + p.ta;
    p.abre = pista([[0, 0], [s * .45, a * .3], [s, a], [s + g * .55, a * .93], [f + p.te * .5, a * .2], [e, 0]]); p.ojos = pista([[0, 0], [s, a * 1.1], [f, a * .9], [f + .25, 0], [p.dura, 0]]); p.pecho = pista([[0, 0], [s, a * .7], [f, a * .7], [e + .5, 0]]); p.tiembla = () => 0; p.moja = () => 0; p.mira = f + .2;
    p.aprieta = pista([[0, 0], [s, a * .35], [f, 0]]); p.lengua = pista([[0, 0], [s, a * .5], [e, 0]]); p.ceja = pista([[0, 0], [s, a * .9], [f, a * .7], [f + .3, 1.1 * a], [p.dura, 0]]); p.cabeza = pista([[0, 0], [s, a * .55], [e, 0]]); p.ladeo = () => 0; p.redondo = pista([[0, 0], [s * .4, .5], [s, .15], [e, 0]]); p.riza = () => 0;
    return p;
  }
  const ti = p.ti = M.ti * v(.16) * prisa, tp = p.tp = M.tp * v(.22) * prisa, te = p.te = M.te * v(.2) * prisa, A = ti + tp, B = A + te, tope = M.abre * (.95 + .1 * r()), dos = r() < .35, falsa = r() < .4;
  // La boca: despacio al principio, un par de dudas, y el último estirón cuando ya parecía que no daba más
  p.abre = pista([[0, 0], [ti * .16, .05], [ti * (falsa ? .3 : .34), .2 * v(.2)], [ti * .46, (falsa ? .19 : .33) * v(.1)], [ti * .78, .66 * v(.07)], [ti, .84 * tope], ...(dos ? [[ti + tp * .3, .8 * tope]] : []), [ti + tp * .62, tope], [A, .985 * tope], [A + te * .16, .8 * tope], [A + te * .42, .42 * v(.15)], [A + te * .72, .15], [B, 0]]);
  // Los labios se redondean al empezar y al cerrar
  p.redondo = pista([[0, 0], [ti * .25, .55], [ti * .6, .2], [A, 0], [A + te * .5, .5 * v(.3)], [B, .15], [B + .4, 0]]);
  p.ojos = pista([[0, 0], [ti * .28, .12], [ti * .62, .7 * v(.12)], [ti * .82, 1], [A + te * .55, 1], [B, .8], [B + .35, .55], [B + .5, 1], [B + .7, .35], [B + .95, .95], [B + 1.2, .15], [B + 2, 0]]);
  p.aprieta = pista([[0, 0], [ti * .62, 0], [ti, .55], [ti + tp * .6, 1], [A, 1], [A + te * .4, .35], [B, 0]]);
  p.tiembla = pista([[0, 0], [ti + tp * .22, 0], [ti + tp * .62, .7 * M.tiembla], [A - .05, M.tiembla * v(.15)], [A + te * .14, 0]]);
  p.lengua = pista([[0, 0], [ti * .3, .1], [ti * .8, .55], [ti + tp * .6, 1], [A, .95], [A + te * .5, .3], [B, 0]]);
  p.riza = pista([[0, 0], [ti * .75, 0], [ti + tp * .6, M.riza * v(.3)], [A, M.riza], [A + te * .35, 0]]);
  p.ceja = pista([[0, 0], [ti * .5, .8], [ti, 1 * v(.15)], [ti + tp * .6, .55], [A, .5], [A + te * .5, .7], [B, .25], [B + 1, 0]]);
  p.pecho = pista([[0, 0], [ti * .3, .16], [ti, .9], [ti + tp * .5, 1], [A, 1], [A + te * .35, .45], [B, .04], [B + .8, 0]]);
  p.cabeza = pista([[0, 0], [ti * .15, -.12], [ti * .6, .45], [ti + tp * .55, 1], [A, 1 * v(.08)], [A + te * .6, .1], [B + .15, -.3], [B + 1.1, 0]]);
  const lad = lado * M.ladea * (r() < .3 ? 2.2 : v(.6)); p.ladeo = pista([[0, 0], [ti * .5, .2 * lad], [ti + tp * .6, lad], [A, lad * .9], [B, .1 * lad], [B + 1.2, 0]]);
  p.moja = pista([[0, 0], [ti, 0], [A, .5 * M.lagrima], [B, 1 * M.lagrima], [B + 1.6, .8 * M.lagrima], [B + 5, 0]]);
  // De vez en cuando, en pleno tope, abre un ojo para ver si has caído
  p.guino = r() < .28 ? pista([[0, 0], [ti + tp * .25, 0], [ti + tp * .45, .55], [ti + tp * .85, .5], [A + te * .05, 0]]) : null;
  // Chasquidos: dos o tres, cada uno a su distancia
  p.chas = []; let t = B + .38 * v(.25); for (let k = 0, n = max(1, M.chasca - (r() < .4 ? 1 : 0)); k < n; k++) { p.chas.push(t); t += .27 * v(.25); } p.traga = t + .12; p.ta = t + .9 - B; p.dura = B + p.ta; p.mira = B + 1.1; return p;
}

// Cómo está la cara a los t segundos del plan
export function cara(p, t, o = {}) {
  o.abre = p.abre(t); o.redondo = p.redondo(t); o.ojos = p.ojos(t); o.aprieta = p.aprieta(t); o.lengua = p.lengua(t); o.riza = p.riza(t); o.ceja = p.ceja(t); o.pecho = p.pecho(t); o.cabeza = p.cabeza(t); o.ladeo = p.ladeo(t); o.moja = p.moja(t); o.guino = p.guino?.(t) ?? 0; o.lado = p.lado;
  // El temblor no es un seno limpio: dos frecuencias que baten, más la que pone cada músculo
  const h = MODOS[p.quien].hz * 2 * PI, k = p.tiembla(t), s = p.semilla % 7; o.tiembla = k; o.t1 = k * (sin(h * t + s) * .65 + sin(h * 1.37 * t + s * 2) * .35); o.t2 = k * (sin(h * 1.13 * t + 1 + s) * .6 + sin(h * .71 * t) * .4);
  // Al chasquear, los labios se despegan un instante y la lengua va detrás
  o.chas = 0; for (const c of p.chas) { const d = t - c; o.chas += d < -.12 || d > .2 ? 0 : d < 0 ? -suave(-.12, 0, d) * .5 : (1 - suave(.03, .2, d)) * suave(0, .025, d); }
  return o;
}
export const respira = t => { const u = (t / 4.6) % 1; return u < .4 ? suave(0, .4, u) : 1 - suave(.42, .95, u); };
