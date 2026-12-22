// La máquina. Sin animaciones: cada pieza tiene su inercia y solo se mueve por el par que le llega.
// Unidades SI (kg·m², N·m, s, rad). Los ángulos de los ejes parten de 0 en el montaje.
import { TAU } from './perfiles.js';
import { ESC, TABLA } from './escape.js';
import { REL, PALANCA, S_VUELTA_ESCAPE, VUELTAS_CUERDA, DIENTES } from './calibre.js';

const G = Math.PI / 180;
export const F = {
  Ib: 1.2e-9,                              // inercia del volante
  Q: 175,                                  // factor de calidad (aire y pivotes)
  If: 6e-12,                               // áncora
  I: [1.8e-8, 9e-10, 2e-10, 1.5e-10, 2.0e-11],   // barrilete, centro (con minutero), tercera, segundos, escape
  c: [2.4e-4, 6e-6, 1e-7, 1.5e-9, 1.1e-11],  // rozamiento viscoso de cada eje: fija la velocidad si nada frena
  Mmax: 8.4e-3,                            // par del muelle a tope de cuerda
  rend: 0.965,                             // rendimiento de cada engrane
  thE: 27.5 * G,                           // giro del volante al que la elipse entra en la horquilla
  holgura: 0.12 * G,                       // juego elipse-horquilla, en giro del áncora
  cuerno: 38 * G,                          // la elipse choca con el cuerno por fuera
  h: 2e-5,
};
// Longitud de la espiral puesta a punto en el taller (pruebas/marcha): compensa el error propio del escape
export const KCAL = 1 - 2 * 4.9 / 86400;
// Amplitud de régimen según la cuerda, medida con esta misma simulación
export const AMPL = [[0, 0], [0.02, 0], [0.025, 47], [0.045, 70], [0.07, 93], [0.09, 108], [0.15, 140], [0.25, 175], [0.35, 195], [0.5, 212], [0.7, 222], [1, 229], [1.5, 234], [2.5, 243], [3.5, 251], [4.6, 267], [5.5, 279], [6.4, 290]];
export const amplRegimen = w => { for (let i = 1; i < AMPL.length; i++) if (w <= AMPL[i][0]) { const [a, b] = AMPL[i - 1], [c, d] = AMPL[i]; return b + (d - b) * (w - a) / (c - a); } return 290; };
const w0 = TAU * 3;                        // 21.600 alternancias/h son 3 Hz
F.k0 = F.Ib * w0 * w0;
F.cb = F.Ib * w0 / F.Q;
// r de la elipse: a 26° de volante, 5° de áncora
export const R_ELIPSE = PALANCA / (Math.cos(26 * G) + Math.sin(26 * G) / Math.tan(ESC.fb));
const RD = R_ELIPSE / PALANCA;
const phiS = t => Math.atan2(RD * Math.sin(t), 1 - RD * Math.cos(t));
const dphiS = t => { const c = Math.cos(t); return (RD * c - RD * RD) / (1 - 2 * RD * c + RD * RD); };

// Par del muelle según vueltas de cuerda: meseta larga, subida al final y caída brusca al vaciarse
export const parMuelle = v => v <= 0 ? 0 : F.Mmax * (1 - Math.exp(-v / 0.22)) * (0.66 + 0.34 * Math.pow(Math.min(v, VUELTAS_CUERDA) / VUELTAS_CUERDA, 1.6));

export const PIEZAS_TREN = ['barrilete', 'centro', 'tercera', 'segundos', 'escape'];
const RA = [1, 1, 1, 1, 1];                // giro de cada eje por giro del eje de escape (con signo)
for (let i = 3; i >= 0; i--) RA[i] = -RA[i + 1] / REL[i];
export { RA as POR_ESCAPE };

export class Reloj {
  constructor() {
    this.t = 0;
    this.hay = {};                         // piezas engranadas
    for (const p of ['corona', 'ruedaCorona', 'rochete', 'trinquete', 'muelle', ...PIEZAS_TREN, 'ancora', 'volante', 'espiral', 'canon', 'minuteria', 'horas']) this.hay[p] = true;
    this.a = [0, 0, 0, 0, 0]; this.v = [0, 0, 0, 0, 0];   // ángulos y velocidades del rodaje
    this.psi0 = TABLA.S.C[TABLA.n - 1 - Math.round((TABLA.max - ESC.fb) / TABLA.paso)];
    this.th = 0; this.om = 0;              // volante
    this.f = ESC.fb; this.vf = 0;          // áncora
    this.arbol = 0; this.vArbol = 0;       // árbol del barrilete (rochete)
    this.w0 = 4.6;                         // vueltas de cuerda con árbol y tambor a cero
    this.canon = 0; this.min = 0; this.hor = 0;      // minutería
    this.corona = 0; this.rCorona = 0;
    this.reg = 0;                          // regulación: variación relativa de rigidez de la espiral
    this.kcal = KCAL;
    this.dormido = false;
    this.eventos = [];
    this.fase = 'libre'; this.alternancias = 0; this.tGolpe = -9; this.ampl = 0; this.pico = 0;
    this.nEsc = 0;
    this.recalcular();
  }
  get cuerda() { return Math.max(0, this.w0 + (this.arbol - this.a[0]) / TAU); }
  get marchando() { return this.t - this.tGolpe < 0.3 && this.hay.ancora && this.hay.escape; }

  /* Tramos: el rodaje se parte donde falte una rueda; cada tramo es un grado de libertad. */
  recalcular() {
    const hay = PIEZAS_TREN.map(p => this.hay[p]);
    this.tramos = [];
    let t = null;
    for (let i = 0; i < 5; i++) {
      if (!hay[i]) { t = null; continue; }
      if (!t) this.tramos.push(t = { ini: i, fin: i });
      t.fin = i;
    }
    for (const t of this.tramos) {         // inercia y rozamiento reducidos al último eje del tramo
      let I = 0, c = 0, q = 1, rend = 1;
      for (let i = t.fin; i >= t.ini; i--) { I += F.I[i] * q * q; c += F.c[i] * q * q; if (i > t.ini) { q /= -REL[i - 1]; rend *= F.rend; } }
      t.I = I; t.c = c; t.q = q; t.rend = rend;
      t.motor = t.ini === 0 && this.hay.muelle;
    }
    this.tEsc = this.tramos.find(t => t.fin === 4) || null;
    this.dormido = false;
  }
  quitar(p) {
    if (!this.hay[p]) return; this.hay[p] = false;
    if (p === 'ancora') { this.vf = 0; }
    if (p === 'volante') { this.th = this.om = 0; }
    if (p === 'muelle') { this.w0 = -(this.arbol - this.a[0]) / TAU; }
    const i = PIEZAS_TREN.indexOf(p); if (i >= 0) this.v[i] = 0;
    this.recalcular();
  }
  poner(p) {
    if (this.hay[p]) return; this.hay[p] = true;
    const i = PIEZAS_TREN.indexOf(p);
    if (i >= 0) {                          // al volver, cada eje se gira lo justo para que los dientes encajen
      for (let j = 3; j >= 0; j--) if (this.hay[PIEZAS_TREN[j]] && this.hay[PIEZAS_TREN[j + 1]]) {
        const paso = TAU * REL[j] / [84, 80, 75, 84][j];     // un diente, medido en el eje siguiente
        let e = this.a[j] * REL[j] + this.a[j + 1]; e -= paso * Math.round(e / paso);
        const d = -e / REL[j]; this.a[j] += d; if (j === 0) this.arbol += d;
      }
      for (const j of PIEZAS_TREN.keys()) this.v[j] = 0;
    }
    if (p === 'ancora' || p === 'escape') {  // el áncora entra en un reposo, con el diente apoyado
      this.f = ESC.fb * (this.f < 0 ? -1 : 1); this.vf = 0; this.v[4] = 0;
      const T = this.f > 0 ? TABLA.S : TABLA.E, i = Math.round((this.f + TABLA.max) / TABLA.paso);
      const psi = this.a[4] + this.psi0, k = Math.round((psi - T.C[i]) / ESC.paso);
      this.sincroniza(T.C[i] + k * ESC.paso - 2 * G - this.psi0);
      this.om = 0; this.th = this.hay.volante ? Math.sign(this.f) * Math.max(Math.abs(this.th), F.thE * 1.02) : 0;
    }
    if (p === 'volante') { this.th = this.hay.ancora ? Math.sign(this.f) * F.thE * 1.05 : 0; this.om = 0; }
    this.recalcular();
  }
  sincroniza(aEsc) {                       // mueve todo el tramo del escape
    const d = aEsc - this.a[4], t = this.tEsc || { ini: 4, fin: 4 };
    for (let i = t.ini; i <= 4; i++) this.a[i] += d * RA[i];
    if (t.ini === 0) this.arbol += d * RA[0];
  }

  /* ---------- Integración ---------- */
  avanzar(dt) {
    const fin = this.t + dt;
    let guarda = 0;
    while (fin - this.t > 1e-12 && guarda++ < 4e6) {
      const r = fin - this.t;
      if (this.dormido) this.libre(r); else this.paso(Math.min(F.h, r));
    }
    this.arrastres(dt);
  }

  // Todo quieto salvo el volante: solución exacta del oscilador amortiguado hasta que la elipse llega al áncora
  libre(dt) {
    const k = this.hay.espiral ? F.k0 * this.kcal * (1 + this.reg) : 0;
    if (!this.hay.volante) { this.t += dt; return; }
    const g2 = F.cb / F.Ib / 2, s0 = Math.sign(this.th);
    let t = dt, choca = false;
    const conAncora = this.hay.ancora;
    if (k > 0) {
      const wd = Math.sqrt(k / F.Ib - g2 * g2), A = this.th, B = (this.om + g2 * this.th) / wd;
      const pos = x => Math.exp(-g2 * x) * (A * Math.cos(wd * x) + B * Math.sin(wd * x));
      if (conAncora) {
        // instante en que |θ| baja a thE, viniendo de fuera
        const R = Math.hypot(A, B), ph = Math.atan2(B, A);   // θ = e^-gt R cos(wt - ph)
        let x = (ph + s0 * Math.acos(Math.min(1, F.thE / R)) + (s0 < 0 ? Math.PI : 0)) / wd;
        if (s0 < 0) x = (ph + Math.PI + Math.acos(Math.min(1, F.thE / R))) / wd; else x = (ph + Math.acos(Math.min(1, F.thE / R))) / wd;
        const T = TAU / wd; while (x < 1e-9) x += T; while (x > T + 1e-9) x -= T;
        for (let i = 0; i < 6; i++) { const e = pos(x) - s0 * F.thE, d = (pos(x + 1e-7) - pos(x - 1e-7)) / 2e-7; x -= e / d; }
        if (x > 0 && x <= dt) { t = x; choca = true; }
      }
      const e = Math.exp(-g2 * t), c = Math.cos(wd * t), s = Math.sin(wd * t), n = e * (A * c + B * s);
      const v = -g2 * n + e * wd * (B * c - A * s);
      // cada extremo de la oscilación da la amplitud
      if (Math.sign(v) !== Math.sign(this.om) && this.om) { this.pico = R0(A, B, e); this.ampl = this.pico; }
      this.th = n; this.om = v; this.sOm = Math.sign(v);
    } else {
      // sin espiral no hay fuerza que lo devuelva: gira hasta que el rozamiento lo para o choca con el cuerno
      const roz = 2.6; t = Math.min(dt, 5e-4);
      const v = this.om - Math.sign(this.om) * Math.min(Math.abs(this.om), roz * t);
      this.om = v * Math.exp(-2 * g2 * t); this.th += this.om * t;
      if (conAncora) {
        const lim = TAU - F.cuerno;
        if (Math.abs(this.th) > lim && this.om * this.th > 0) {
          this.golpe('cuerno', 0.5 * F.Ib * this.om * this.om); this.th = Math.sign(this.th) * lim; this.om *= -0.06;
        }
        if (Math.abs(this.th) < F.thE && this.om * s0 < 0) choca = true;
      }
    }
    this.t += t;
    if (choca) { this.dormido = false; this.nuevoCiclo = true; }
  }

  golpe(tipo, E) { this.eventos.push({ t: this.t, tipo, E, lado: this.ultima }); if (this.eventos.length > 4000) this.eventos.splice(0, 2000); }

  paso(h) {
    const { hay } = this, conF = hay.ancora, conB = hay.volante, conW = hay.escape;
    // par sobre el árbol del barrilete si nada lo sujeta (sin trinquete)
    const sujeto = hay.rochete && hay.trinquete;
    const M = hay.muelle ? parMuelle(this.cuerda) : 0;
    if (!sujeto && hay.muelle) {
      const I = 6e-8, c = 3.2e-4; this.vArbol = (this.vArbol - h * M / I) / (1 + h * c / I); this.arbol += this.vArbol * h;
      if (hay.rochete) this.dRoc = (this.dRoc || 0) + this.vArbol * h;
    } else this.vArbol = 0;
    // rodaje
    for (const t of this.tramos) {
      const tau = t.motor && M > 0 ? M * t.rend * t.q : 0;
      let v = this.v[t.fin]; v = (v + h * tau / t.I) / (1 + h * t.c / t.I);
      this.v[t.fin] = v;
    }
    // volante
    if (conB) {
      const k = hay.espiral ? F.k0 * this.kcal * (1 + this.reg) : 0;
      this.om = (this.om - h * k * this.th / F.Ib) * (1 - h * F.cb / F.Ib);
      if (!k) this.om -= Math.sign(this.om) * Math.min(Math.abs(this.om), 2.6 * h);
    }
    let fase = 'libre', enElipse = false;
    if (conF) {
      this.vf *= 1 - h * 60;
      const tE = this.tEsc;
      const Iw = tE ? tE.I : 1;
      for (let it = 0; it < 5; it++) {
        // elipse contra la horquilla
        if (conB && Math.abs(this.th) < F.thE) {
          const s = phiS(this.th), ds = dphiS(this.th), lado = this.f > s + F.holgura - 1e-7 ? 1 : this.f < s - F.holgura + 1e-7 ? -1 : 0;
          if (lado) {
            const vr = (this.vf - ds * this.om) * lado;
            if (vr > 0) {
              const l = vr / (1 / F.If + ds * ds / F.Ib);
              if (this.nuevoCiclo) { this.golpe('desbloqueo', 0.5 * F.If * vr * vr); this.nuevoCiclo = false; }
              this.vf -= lado * l / F.If; this.om += lado * ds * l / F.Ib;
            }
            enElipse = true;
          }
        }
        // diente contra piedra
        if (conW && tE) {
          const psi = this.a[4] + this.psi0, x = (this.f + TABLA.max) / TABLA.paso, i = Math.max(0, Math.min(TABLA.n - 2, Math.floor(x))), u = x - i;
          for (let q = 0; q < 2; q++) {
            const T = q ? TABLA.S : TABLA.E, C0 = T.C[i], C1 = T.C[i + 1];
            if (C0 === Infinity || C1 === Infinity) continue;
            const C = C0 + (C1 - C0) * u, kk = Math.ceil((psi - C - 0.35 * G) / ESC.paso), e = psi - (C + kk * ESC.paso);
            if (e < -2e-5) continue;
            const j = u < 0.5 ? i : i + 1;
            const Jf = T.Jfn[j], Jw = T.Jwn[j], w = this.v[4];
            const vn = w * Jw - this.vf * Jf;
            if (vn > 0) {
              const vt = w * T.Jwt[j] - this.vf * T.Jft[j], s = Math.abs(vt) < 1e-3 ? 0 : Math.sign(vt);
              const aw = Jw + ESC.mu * s * T.Jwt[j], af = Jf + ESC.mu * s * T.Jft[j];
              const rest = vn > 12 ? 1.12 : 1;
              const l = rest * vn / (Jw * aw / Iw + Jf * af / F.If);
              this.v[4] -= l * aw / Iw; this.vf += l * af / F.If;
              if (vn > 6 && this.enCaida && q !== this.ultima) { this.ultima = q; this.topeHecho = false; this.alternancia(0.5 * Iw * w * w); this.enCaida = false; }
            }
            fase = ['reposo', 'piedra', 'diente'][T.T[j]]; this.piedra = q ? 'salida' : 'entrada';
          }
        }
        // pasadores de limitación
        if (Math.abs(this.f) >= ESC.fb - 1e-7 && this.vf * this.f > 0) {
          const E = 0.5 * F.If * this.vf * this.vf; if (E > 2e-11 && !this.topeHecho) { this.topeHecho = true; this.golpe('tope', E); }
          this.vf *= Math.abs(this.vf) > 0.5 ? -0.12 : 0;
        }
      }
    }
    // posiciones
    if (conB) {
      const o = this.om; this.th += this.om * h;
      if (Math.sign(o) !== this.sOm) { this.sOm = Math.sign(o); this.ampl = Math.abs(this.th); }
    }
    for (const t of this.tramos) {
      let d = this.v[t.fin] * h;
      if (t.motor && t.ini === 0) {        // el muelle no da más de sí que su cuerda
        const max = Math.max(0, this.cuerda) * TAU / Math.abs(t.q); if (Math.abs(d) > max) { d = Math.sign(d) * max; this.v[t.fin] = 0; }
      }
      for (let i = t.fin, q = 1; i >= t.ini; i--) { this.a[i] += d * q; if (i > t.ini) q /= -REL[i - 1]; }
    }
    if (conF) {
      this.f += this.vf * h;
      if (conB && Math.abs(this.th) < F.thE) {
        const s = phiS(this.th); this.f = Math.max(s - F.holgura, Math.min(s + F.holgura, this.f));
      }
      this.f = Math.max(-ESC.fb, Math.min(ESC.fb, this.f));
      if (conW) {                          // el diente no puede entrar en la piedra
        const psi = this.a[4] + this.psi0, x = (this.f + TABLA.max) / TABLA.paso, i = Math.min(TABLA.n - 2, Math.floor(x)), u = x - i;
        let tocando = false;
        for (let q = 0; q < 2; q++) {
          const T = q ? TABLA.S : TABLA.E, C0 = T.C[i], C1 = T.C[i + 1]; if (C0 === Infinity || C1 === Infinity) continue;
          const C = C0 + (C1 - C0) * u, kk = Math.ceil((psi - C - 0.35 * G) / ESC.paso), e = psi - (C + kk * ESC.paso);
          if (e > -2e-5) { tocando = true; if (e > 0) this.empuja(-e); }
        }
        if (!tocando) { fase = 'caida'; if (this.v[4] > 3) this.enCaida = true; }
      }
      // reposo completo: el áncora contra el tope, el diente contra la piedra y la elipse fuera
      const topada = Math.abs(this.f) >= ESC.fb - 1e-6 && Math.abs(this.vf) < 1e-3;
      const quieta = !conW || !this.tEsc || (fase === 'reposo' && Math.abs(this.v[4]) < 5e-2);
      if ((topada || !conW) && quieta && (!conB || Math.abs(this.th) >= F.thE) && sujeto && this.tramos.every(t => t === this.tEsc || (Math.abs(this.v[t.fin]) < 1e-3 && !(t.motor && M > 0)))) {
        this.dormido = true; this.vf = 0; this.v[4] = 0; for (const t of this.tramos) this.v[t.fin] = 0;
      }
    }
    if (fase === 'reposo') this.fase = enElipse && this.th * this.om < 0 ? 'desbloqueo' : Math.abs(this.f) < ESC.fb - 1e-4 ? 'tiro' : 'reposo'; else this.fase = fase;
    this.t += h;
  }
  empuja(d) { const t = this.tEsc; for (let i = t.ini; i <= 4; i++) this.a[i] += d * RA[i]; }
  alternancia(E) { this.alternancias++; this.tGolpe = this.t; this.golpe('caida', E); }

  // Lo que va arrastrado por el eje de centro: minutería y agujas
  arrastres() {
    const c = this.hay.centro ? this.a[1] : this.aCentroPrev ?? this.a[1];
    const d = c - (this.aCentroPrev ?? c); this.aCentroPrev = c;
    this.girarMinuteria(d);
  }
  girarMinuteria(d) {
    if (!this.hay.canon) return; this.canon += d;
    if (!this.hay.minuteria) return; this.min -= d * DIENTES.canon / DIENTES.minuteria;
    if (!this.hay.horas) return; this.hor += d * DIENTES.canon / DIENTES.minuteria * DIENTES.pMinuteria / DIENTES.horas;
  }

  /* Tiempo acelerado: se saltan pares de alternancias completas. El escape queda en la misma
     fase, el rodaje gira lo que le toca y el muelle pierde la cuerda correspondiente. */
  saltar(dientes) {
    if (!this.tEsc || dientes <= 0) return 0;
    const max = Math.floor((this.cuerda - 0.015) * TAU / (Math.abs(RA[0]) * ESC.paso)), n = Math.min(dientes, Math.max(0, max));
    if (this.tEsc.ini === 0) this.empuja(n * ESC.paso); else return 0;
    this.arrastres(); return n;
  }
  // Segundos que marcan las agujas desde las 12 (sin contar correcciones de puesta en hora)
  get segundos() { return this.a[4] / TAU * S_VUELTA_ESCAPE; }
  ponerSegundos(s) { const k = Math.round(s / S_VUELTA_ESCAPE * ESC.N); this.sincroniza(k * ESC.paso); this.aCentroPrev = this.a[1]; }

  /* Cuerda: la corona gira el rochete; el trinquete no lo deja volver. Devuelve true si llegó al tope */
  darCuerda(dCorona) {
    const { hay } = this, D = DIENTES;
    if (!hay.corona) return false;
    if (dCorona <= 0 || !hay.ruedaCorona) { this.corona += dCorona; return false; }
    let dR = dCorona * D.piñonCorona / D.rochete, tope = false;
    if (hay.rochete && hay.muelle && hay.barrilete) {
      const resta = (VUELTAS_CUERDA - this.cuerda) * TAU; if (dR >= resta) { dR = Math.max(0, resta); tope = true; }
    }
    const dc = dR * D.rochete / D.piñonCorona; this.corona += dc; this.rCorona -= dc * D.piñonCorona / D.ruedaCorona;
    if (hay.rochete) { this.arbol += dR; this.dormido = this.dormido && true; }
    return tope;
  }
}
const R0 = (A, B, e) => Math.hypot(A, B) * Math.sqrt(e);
