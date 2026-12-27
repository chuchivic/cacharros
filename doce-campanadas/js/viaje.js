// El viaje: en qué momento está la noche. Sin three ni DOM.
// Avisa de lo que pasa con this.al(que, dato): 'cuarto', 'mecha', 'sale', 'campanada', 'uva', 'balcon', 'guirnalda', 'arco', 'salon', 'plaza',
// 'revienta', 'mesa', 'brindis', 'fin'.
import { GUION, MODO, CAMPANADAS, SUBIDA, REVIENTA, LLEGA, BRINDIS, toque, reloj, suave } from './ritmo.js';
import { punto, morro, SALON, PLAZA, FRENTE } from './pista.js';
import { BALCONES, GUIRNALDAS, ARCOS } from './plano.js';

const HITOS = [...BALCONES.map((b) => [b.u, 'balcon', b.lado]), ...GUIRNALDAS.map((g) => [g.u, 'guirnalda', g.k]), ...ARCOS.map((a) => [a.u, 'arco', a.k]), ...Array.from({ length: CAMPANADAS }, (_, i) => [toque(i + 1), 'campanada', i + 1]), [SALON.u0, 'salon', true], [SALON.u1, 'salon', false], [PLAZA.u0, 'plaza', true], [PLAZA.u1, 'plaza', false], [REVIENTA, 'revienta'], [LLEGA, 'mesa']].sort((a, b) => a[0] - b[0]);

export class Viaje {
  constructor() { this.al = () => {}; this.modo = 'tope'; this.reinicia(); }
  reinicia() { this.t = 0; this.u = 0; this.fase = 'azotea'; this.p = punto(0); this.v = 0; this.k = 0; this.uvas = 0; this.i = 0; this.j = 0; this.mecha = 0; this.frente = 6; this.enSalon = this.enPlaza = false; this.sentado = 0; this.sonada = -9; this.vz = this.vy = 0; }
  /** Segundos de reloj: 0 son las doce en punto. */
  get hora() { return this.hora0 ?? reloj(this.t, this.modo); }
  get ritmo() { const r = MODO[this.modo].ritmo; return r + (1 - r) * suave(REVIENTA, REVIENTA + 1.2, this.u); } // la caída ya es lenta: va igual en los dos modos
  /** Uvas que ya se pueden comer. Después del reventón se acabó. */
  get pendientes() { return this.fase === 'vuelo' ? this.k - this.uvas : 0; }
  come() { if (this.pendientes <= 0) return false; this.uvas++; this.al('uva', this.uvas); return true; }
  actualiza(dt) {
    this.t += dt; const t = this.t;
    if (this.fase === 'azotea') {
      while (this.j < 4 && t >= GUION.cuartos[this.j]) this.al('cuarto', this.j++); if (t >= GUION.mecha && this.mecha === 0) this.al('mecha'); this.mecha = Math.max(0, Math.min(1, (t - GUION.mecha) / (GUION.sale - GUION.mecha)));
      if (t >= GUION.sale) { this.fase = 'vuelo'; this.al('sale'); }
    } else if (this.fase !== 'mesa') {
      this.u = Math.min(LLEGA, this.u + dt * this.ritmo);
      while (this.i < HITOS.length && HITOS[this.i][0] <= this.u) { const [, q, d] = HITOS[this.i++]; if (q === 'campanada') { this.k = d; this.sonada = t; } if (q === 'salon') this.enSalon = d; if (q === 'plaza') this.enPlaza = d; if (q === 'revienta') this.fase = 'caida'; if (q === 'mesa') this.fase = 'mesa'; this.al(q, d); }
    } else { const a = this.sentado; this.sentado += dt; if (a < 1.6 && this.sentado >= 1.6) this.al('brindis'); if (a < BRINDIS && this.sentado >= BRINDIS) this.al('fin'); }
    const p = punto(this.u, this.p), r = this.fase === 'vuelo' || this.fase === 'caida' ? this.ritmo : 0; this.vz = p.vz * r; this.vy = p.vy * r; this.v = Math.hypot(this.vz, this.vy); this.morro = morro(this.u);
    const f0 = this.k ? FRENTE[this.k - 1] : 6, f1 = this.k ? FRENTE[this.k] : 6, e = t - this.sonada; this.frente = this.k === CAMPANADAS ? f0 + (1500 - f0) * suave(0, 5, e) + 4500 * suave(4, 7, e) : f0 + (f1 - f0) * suave(0, 0.9 / MODO[this.modo].ritmo, e); // cada campanada corre la luz calle adelante
    return p;
  }
  get acabado() { return this.fase === 'mesa' && this.sentado >= BRINDIS; }
}
export { SUBIDA, REVIENTA, LLEGA };
