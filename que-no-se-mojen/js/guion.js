// Los tres minutos: se nubla, llueve cada vez más, afloja, escampa y el pueblo te da las gracias. El tiempo pasa solo; si acabas antes, escampa antes.
const lim = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), suave = (a, b, x) => { const t = lim((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const LLUVIA = [[0, 0], [3.6, 0], [4, 0.03], [6.2, 0.06], [9, 0.5], [28, 0.62], [62, 0.66], [78, 1], [112, 1], [132, 0.6], [146, 0.38], [152, 0]]; export const ESCAMPA = 146, ESPERA = 26, PAZ = 45; // s
export class Guion {
  constructor(vecinos) { this.v = vecinos; this.reinicia(); }
  reinicia() { this.t = 0; this.lluvia = 0; this.gris = 0; this.nubes = 0; this.oro = 0; this.fase = 'dia'; this.tf = 0; this.aguanta = 0; this.tiempoOro = this.paz = 0; }
  /** Se vuelve a nublar: el sol se va poco a poco. */
  otra() { const o = this.oro; this.reinicia(); this.oro = o; }
  #fase(f) { this.fase = f; this.tf = 0; }
  actualiza(dt) {
    const v = this.v; this.tf += dt; let paso = dt; if (this.fase === 'dia' || this.fase === 'llueve') {
      this.oro = Math.max(0, this.oro - dt / 5);
      if (this.t > ESPERA && !v.supo && this.aguanta < 40) { this.aguanta += dt; paso = 0; } // hasta que alguien se refugie, el cielo espera un poco
      this.t += paso; if (this.fase === 'dia' && this.t > 4) this.#fase('llueve'); if (this.t < ESCAMPA && v.enCasa === v.lista.length) this.t = ESCAMPA; // todos en casa: escampa ya
      let i = 0; while (i < LLUVIA.length - 2 && this.t > LLUVIA[i + 1][0]) i++; const [a, x] = LLUVIA[i], [b, y] = LLUVIA[i + 1]; this.lluvia = x + (y - x) * suave(a, b, this.t); this.nubes = suave(0.4, 5.5, this.t); this.gris = suave(1, 8, this.t);
      if (this.t > ESCAMPA + 4) { this.#fase('gracias'); this.tiempoOro = this.paz = 0; v.alSol(); }
    } else {
      this.lluvia = Math.max(0, this.lluvia - dt / 3); this.oro = suave(0, 8, this.tiempoOro += dt); this.nubes = 1 - suave(0, 7, this.tiempoOro);
      if (this.fase === 'gracias') { if (this.tf > 2.5) v.pasaASalir(); if (v.secado) { this.paz += dt; if (this.paz > 9) { this.paz = 0; this.#fase('paz'); v.sueltos(); } } }
      else if (this.fase === 'paz' && this.tf > PAZ) return true; // se vuelve a nublar: otra vez
    } return false;
  }
}
