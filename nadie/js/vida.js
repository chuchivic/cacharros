// El tiempo: une los datos de la cámara (30 por segundo, con huecos) con el dibujo (60) y pone lo que un cuerpo hace solo:
// respirar, tragar, parpadear, los microsaltos de la mirada, la pupila… y buscarte cuando te pierde.
import { FORMAS, CONTROL, matriz, mulq, conj } from './gesto.js'; import { Giro } from './giro.js';
const lim = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, suave = (a, b, x) => { x = lim((x - a) / (b - a)); return x * x * (3 - 2 * x); }, RAD = Math.PI / 180;
const normal = () => { let s = 0; for (let i = 0; i < 6; i++) s += Math.random(); return (s - 3) / .707; };
const entre = (a, b) => a + Math.random() * (b - a), k = (dt, tau) => 1 - Math.exp(-dt / tau);
const nlerp = (a, b, t) => { const s = a[0]*b[0]+a[1]*b[1]+a[2]*b[2]+a[3]*b[3] < 0 ? -1 : 1, q = a.map((x, i) => x + (b[i]*s - x)*t), l = Math.hypot(...q); return q.map(x => x/l); };
const deAngulos = (yaw, pit, lad = 0) => { const a = yaw/2, b = -pit/2, c = lad/2; return mulq(mulq([Math.cos(a), 0, Math.sin(a), 0], [Math.cos(b), Math.sin(b), 0, 0]), [Math.cos(c), 0, 0, Math.sin(c)]); };

export class Vida {
  constructor(m, carne) {
    this.m = m; this.carne = carne; const nR = CONTROL.length * 3;
    this.w = new Float64Array(FORMAS.length); this.r = new Float32Array(nR); this.h = Array(7).fill(0); this.c = [0,0,0,0]; this.ab = { I: 1, D: 1 }; this.abV = { I: 1, D: 1 }; this.bajo = { I: 0, D: 0 }; this.q = [1,0,0,0]; this.t = [0,0,0]; this.g = [0,0];
    this.cen = [0, 0]; this.fijo = [0, 0]; this.obj = null; this.tDato = -1e9; this.perdida = 1; this.modo = 'espera'; this.forzado = null; this.micro = [0,0]; this.microO = [0,0]; this.tMicro = 0; this.paseo = [0,0]; this.tPaseo = 0; this.cabQ = [0,0]; this.tParp = entre(1500, 4000); this.parp = 0; this.pup = .34; this.tTrago = 14000; this.trago = 0; this.cerradoHasta = { I: 0, D: 0 }; this.fase = 0; this.aten = 0; this.giro = new Giro(); this.w2 = new Float64Array(FORMAS.length); this.r2 = new Float32Array(nR);
  }
  // Un resultado nuevo de Gesto.procesar
  dato(s, ahora) {
    const o = { w: Float64Array.from(s.w), r: Float32Array.from(s.retoque), h: s.hueco.slice(), c: s.comisura ? s.comisura.slice() : null, ab: { I: s.ojos.I.ab, D: s.ojos.D.ab }, bajo: { I: s.ojos.I.bajo, D: s.ojos.D.bajo }, g: s.ojos.mirada.slice(), q: s.q.slice(), t: [lim(s.pos[0]*.6, -5.5, 5.5), lim(s.pos[1]*.5, -3, 3), lim(s.pos[2]*34, -12, 10)] };
    const a = this.obj, dt = Math.max(8, ahora - this.tDato);
    if (a && dt < 120) {
      // un parpadeo dura dos o tres imágenes: si cae de golpe, se completa aunque la cámara no haya visto el cierre entero
      for (const e of 'ID') { const v = (a.crudo[e] - o.ab[e]) / dt * 33; o.crudo ||= {}; o.crudo[e] = o.ab[e]; if (a.crudo[e] > .6 && v > .33 && o.ab[e] < .55) o.ab[e] = 0; if (o.ab[e] < .2) { o.ab[e] = 0; this.cerradoHasta[e] = ahora + 40; } }
      o.vq = mulq(o.q, conj(a.q)); const f = 33 / dt; o.vq = nlerp([1,0,0,0], o.vq, lim(f, .3, 2)); o.vt = o.t.map((x, i) => (x - a.t[i]) * f);
    } else { o.crudo = { ...o.ab }; o.vq = [1,0,0,0]; o.vt = [0,0,0]; }
    this.#mirar(o, Math.min(dt, 200) / 1000, ahora); this.obj = o; this.tDato = ahora;
  }
  // Los puntos del iris tiemblan varios grados, sobre todo en vertical. En vez de seguirlos sin más, se decide: o te mira, o mira a un sitio concreto.
  #mirar(o, dt, ahora) {
    const M = matriz(o.q), g = o.g, v = [Math.sin(g[0])*Math.cos(g[1]), Math.sin(g[1]), Math.cos(g[0])*Math.cos(g[1])], W = [M[0]*v[0]+M[1]*v[1]+M[2]*v[2], M[3]*v[0]+M[4]*v[1]+M[5]*v[2], M[6]*v[0]+M[7]*v[1]+M[8]*v[2]], c = this.cen, parp = Math.min(o.ab.I, o.ab.D) < .45;
    if (parp) return;                                                     // con el ojo medio cerrado el iris no se ve: se queda donde estaba
    // ¿Te mira? Cuando giras la cabeza sin dejar de mirarme, el ojo gira al revés; pero la cámara solo ve un 60 % de ese giro, y un tercio al agachar la cabeza.
    // Se compara con eso, no con el ángulo ideal. Con la barbilla en alto el iris no dice nada fiable: se supone que me sigues mirando
    const giro = 2*Math.asin(lim(o.q[2], -1, 1)), cab = 2*Math.asin(lim(o.q[1], -1, 1)), alta = suave(4, 12, -cab/RAD); let mx = g[0] + .6*giro, my = g[1] - .35*Math.max(0, cab); my += (c[1] - my)*alta; mx = c[0] + (mx - c[0])*(1 - .6*alta);
    const y = mx - c[0], p = my - c[1], lej = Math.hypot(y / (9.5*RAD), p / ((p > 0 ? 19 : 15 - 5*suave(8, 15, cab/RAD))*RAD)); this.lej = lej; this.tMira = (this.tMira || 0) + dt;
    if (this.fuera ? lej < .7 : lej < 1) { this.fuera = false; this.sal = 0; this.fijo = [0, 0]; const q = k(dt, this.tMira < 4 ? .8 : 3); c[0] = lim(c[0] + y*q, -7*RAD, 7*RAD); c[1] = lim(c[1] + p*q, -14*RAD, 14*RAD); return; }
    this.sal = (this.sal || 0) + dt; if (!this.fuera && this.sal < (lej > 1.6 ? .03 : .11)) return;        // una sola medida dudosa no basta
    if (this.fuera && Math.abs(y) < 6*RAD && Math.abs(cab) < 12*RAD) c[1] = lim(c[1] + p*k(dt, 1.2), -16*RAD, 16*RAD);   // solo arriba o abajo y con la cabeza quieta: casi siempre es una deriva de la medida, así que vuelve pronto
    // fuera: fijaciones y saltos, como un ojo de verdad. Si te quedas mucho rato mirando a un sitio, no se toma por el centro
    const wy = Math.atan2(W[0], W[2]) - c[0], wp = (Math.asin(lim(W[1], -1, 1)) - c[1]) * (1 - alta) * .85; if (!this.fuera || Math.hypot(wy - this.fijo[0], wp - this.fijo[1]) > 5*RAD) this.fijo = [wy, wp]; this.fuera = true;
  }
  olvidar() { this.tMira = 0; this.cen = [0, 0]; this.fijo = [0, 0]; this.fuera = false; this.obj = null; this.tDato = -1e9; }
  get viendo() { return this.perdida < .5; }

  paso(ahora, dt, cam, luz) {
    dt = Math.min(dt, .1); const edad = ahora - this.tDato, F = this.forzado, o = F ? null : this.obj, hay = o && edad < 320; this.perdida = lim(this.perdida + (hay ? -dt/.28 : dt/.55)); const P = this.perdida;
    // ── gesto ──
    const kw = k(dt, .013), ks = k(dt, .42); for (let i = 0; i < this.w.length; i++) { let x = F ? F.w[i] : hay ? o.w[i] : 0; this.w[i] += (x - this.w[i]) * (hay || F ? (F ? k(dt, .12) : kw) : ks); }
    for (let i = 0; i < this.r.length; i++) this.r[i] += ((hay && !F ? o.r[i] : 0) - this.r[i]) * (hay && !F ? kw : k(dt, .25)); for (let i = 0; i < 7; i++) this.h[i] += ((F ? F.h[i] : hay ? o.h[i] : 0) - this.h[i]) * (F ? k(dt, .12) : hay ? k(dt, .009) : k(dt, .2));
    for (let i = 0; i < 4; i++) this.c[i] += ((hay ? o.c?.[i] ?? 0 : 0) - this.c[i]) * (hay ? kw : ks); this.pc = lim((this.pc || 0) + (hay && o.c ? dt/.15 : -dt/.3));
    const G = this.giro; G.paso(dt, hay && !F ? o : null, this.fuera); let W = this.w, R = this.r, C = this.c; if (G.son || G.asomo) { W = this.w2; R = this.r2; W.set(this.w); R.set(this.r); C = [...this.c]; G.boca(W, R, C, this.carne.deBoca); }
    // ── postura ── con un pequeño adelanto para tapar el retardo
    const ad = lim((edad + 10) / 33, 0, 1.1) * .55; let q = hay ? mulq(nlerp([1,0,0,0], o.vq, ad), o.q) : null, t = hay ? o.t.map((x, i) => x + o.vt[i]*ad) : [0,0,0];
    // ── mirada ── «te mira a los ojos» es el estado natural; solo se va cuando es seguro que tú te has ido
    let dy = 0, dp = 0; if (hay) { dy = this.fijo[0] * (1 - G.mira); dp = this.fijo[1] * (1 - G.mira); }
    // sin ti: te busca. Fijaciones cortas, vuelve a mirar al frente, la cabeza acompaña tarde
    if (F) { dy = dp = 0; this.paseo = [0, 0]; } else if (!hay) { if (ahora > this.tPaseo) { const esp = this.modo === 'espera', cen = Math.random() < (esp ? .72 : .3); this.paseo = cen ? [normal()*.5*RAD, normal()*.4*RAD] : [entre(-1, 1)*(esp ? 9 : 24)*RAD, entre(-.7, 1)*(esp ? 4 : 9)*RAD]; this.tPaseo = ahora + (cen ? entre(900, esp ? 4200 : 1500) : entre(280, 950)); if (Math.hypot(this.paseo[0]-this.g[0], this.paseo[1]-this.g[1]) > 14*RAD && Math.random() < .5) this.parp ||= ahora; } dy = this.paseo[0]; dp = this.paseo[1]; }
    for (let i = 0; i < 2; i++) this.cabQ[i] += ((hay ? 0 : [dy, dp][i]*.38) - this.cabQ[i]) * k(dt, .55);
    const lento = ahora/1000, ocio = deAngulos(this.cabQ[0] + .008*Math.sin(lento*.53) + .005*Math.sin(lento*.91+1), this.cabQ[1] + .006*Math.sin(lento*.67+2), .007*Math.sin(lento*.41)); if (!q) q = ocio;
    this.q = nlerp(this.q, q, hay ? k(dt, .016 + P*.25) : k(dt, .35)); for (let i = 0; i < 3; i++) this.t[i] += (t[i] - this.t[i]) * (hay ? k(dt, .02 + P*.25) : k(dt, .7));
    // microsaltos: décimas de grado, varias veces por segundo; sin ellos la mirada parece de cristal
    if (ahora > this.tMicro) { this.tMicro = ahora + entre(260, 1250); this.microO = [normal()*.20*RAD + (Math.random() < .3 ? entre(-1, 1)*.9*RAD : 0), normal()*.14*RAD]; } for (let i = 0; i < 2; i++) this.micro[i] += (this.microO[i] - this.micro[i]) * k(dt, .008);
    // ── párpados ──
    if (!hay && !this.parp && ahora > this.tParp) this.parp = ahora; let solo = 1; if (this.parp) { const x = ahora - this.parp; solo = x < 70 ? 1 - suave(0, 70, x) : x < 105 ? 0 : suave(105, 270, x); if (x > 270) { this.parp = 0; this.tParp = ahora + (Math.random() < .15 ? 180 : entre(1700, 5200)); } }
    for (const e of 'ID') { let a = F?.ab != null ? F.ab : hay ? o.ab[e] : 1; if (hay && !F && ahora < this.cerradoHasta[e]) a = 0; a = Math.min(a, solo); const x = this.abV[e]; this.abV[e] += (a - x) * k(dt, !hay ? .012 : a < x ? .006 : .014); if (this.abV[e] < .02) this.abV[e] = 0; this.bajo[e] += ((hay && !F ? o.bajo[e] : 0) - this.bajo[e]) * k(dt, .02); }
    // ── cuerpo ──
    this.fase += dt / 4.3 * (1 - G.mira); const f = this.fase % 1, aire = f < .4 ? suave(0, .4, f) : 1 - suave(.4, .95, f); const cerrada = this.h[0] < .15; if (ahora > this.tTrago && cerrada) { this.trago = ahora; this.tTrago = ahora + entre(24000, 52000); } const xt = (ahora - this.trago) / 850, tr = xt > 0 && xt < 1 ? Math.sin(Math.PI * xt**.75)**1.5 : 0;
    // pupila: se cierra deprisa con la luz de cara y se abre despacio; nunca está quieta
    const fr = lim(luz.uCajaN.value.z * -1.15), meta = .47 - .21*fr + .012*Math.sin(lento*1.9) + .009*Math.sin(lento*3.3+1) + this.aten*.05; this.pup += (meta - this.pup) * k(dt, meta < this.pup ? .22 : .9);
    const e = this.e ||= { ojos: {}, pupila: {}, ab: {}, bajo: {} }; e.w = W; e.retoque = R; e.hueco = this.h; e.comisura = C; e.pcom = this.pc; e.q = this.q; e.t = this.t; e.aire = aire; e.trago = tr; e.mira = this.gs || [0, 0]; e.toques = G.toques; Object.assign(e.ab, this.abV); Object.assign(e.bajo, this.bajo); e.pupila.I = this.pup; e.pupila.D = this.pup*1.015; e.abre = Math.max(0, ...this.h);
    // cada ojo converge en la cámara: te mira a ti desde cualquier ángulo
    const M = matriz(this.q), S = this.gs ||= [0,0]; S[0] += (dy - S[0]) * k(dt, hay ? .010 : .012); S[1] += (dp - S[1]) * k(dt, hay ? .010 : .012);
    for (const j of 'ID') { const c = this.carne.cab ? this.carne.punto(this.m.ojos[j].c) : this.m.ojos[j].c, v = [cam.x-c[0], cam.y-c[1], cam.z-c[2]], yy = Math.atan2(v[0], v[2]) + S[0] + this.micro[0], pp = Math.atan2(v[1], Math.hypot(v[0], v[2])) + S[1] + this.micro[1], W = [Math.sin(yy)*Math.cos(pp), Math.sin(pp), Math.cos(yy)*Math.cos(pp)], H = [M[0]*W[0]+M[3]*W[1]+M[6]*W[2], M[1]*W[0]+M[4]*W[1]+M[7]*W[2], M[2]*W[0]+M[5]*W[1]+M[8]*W[2]]; e.ojos[j] = [lim(Math.atan2(H[0], H[2]), -.78, .78), lim(Math.asin(lim(H[1], -1, 1)), -.62, .55)]; }
    return e;
  }
}
