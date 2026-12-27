// El viaje: por dónde va la persona y qué pasa en cada momento. Sin three ni DOM. No tiene física propia: el avance lo pone el reloj del sonido.
// Avisa con this.al(que, datos): 'toca', 'golpe', 'sale', 'cae', 'pelusa', 'raya' (empieza el arañazo), 'cruza' (llega al otro surco), 'vuelta'.
import { CONTACTO, VUELTA } from './surco.js'; import { acota } from './util.js';

export class Viaje {
  constructor(surco) { this.al = () => {}; this.surco = surco; this.pon(0); }
  pon(T) {
    const S = this.surco; this.T = T; this.x = 0; this.lado = 0; this.p = S.en(T, this.p); const tras = (l, k) => { const i = l.findIndex((q) => q[k] > T); return i < 0 ? l.length : i; };
    this.iG = tras(S.golpes, 'T'); this.iS = tras(S.saltos, 'T0'); this.iC = tras(S.saltos, 'T1'); this.iP = tras(S.pelusas, 'T'); this.vueltas = Math.max(0, Math.floor((T - S.bucle) / VUELTA) + 1); this.tocado = T >= CONTACTO; this.iR = S.raya ? (T >= S.raya.T0) + (T >= S.raya.T1) : 2; this.rapidez = 0;
  }
  get vuelo() { const q = this.surco.saltos[this.iC]; return q && this.T > q.T0 && this.T < q.T1 ? q : null; }
  get rayando() { return this.iR === 1; }
  get acabado() { return this.T > this.surco.fin + 3; }
  /** T: el instante que se oye. pide.gira: -1..1, el cuerpo hacia los lados. */
  avanza(T, dt, pide) {
    const S = this.surco, antes = this.p.s; this.T = T; S.en(T, this.p); this.rapidez = dt > 0 ? (this.p.s - antes) / dt : 0; // m/s de verdad: con el freno, menos; acelerando, más
    if (!this.tocado && T >= CONTACTO) { this.tocado = true; this.al('toca'); }
    while (this.iS < S.saltos.length && S.saltos[this.iS].T0 <= T) this.al('sale', S.saltos[this.iS++]);
    while (this.iC < S.saltos.length && S.saltos[this.iC].T1 <= T) this.al('cae', S.saltos[this.iC++]);
    while (this.iG < S.golpes.length && S.golpes[this.iG].T <= T) this.al('golpe', S.golpes[this.iG++]);
    while (this.iP < S.pelusas.length && S.pelusas[this.iP].T <= T) this.al('pelusa', S.pelusas[this.iP++]);
    while (this.iR < 2 && T >= (this.iR ? S.raya.T1 : S.raya.T0)) this.al(this.iR++ ? 'cruza' : 'raya', S.raya);
    while (T > S.bucle + this.vueltas * VUELTA) { this.vueltas++; this.al('vuelta'); }
    // en el surco apenas se balancea; en el aire se puede ir a los lados, y se vuelve al centro para caer dentro
    this.lado += (pide.gira - this.lado) * Math.min(1, dt * 4); const q = this.vuelo, u = q ? (T - q.T0) / (q.T1 - q.T0) : 0, m = q ? 0.12 + 5.5 * Math.sin(Math.PI * u) ** 2 : 0.12; this.x = acota(this.lado, -1, 1) * m;
  }
}
