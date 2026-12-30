// El guion del viaje, sin gráficos: se mide desde Node. u son los segundos de viaje a tope; con calma, el reloj va más despacio
// en la aproximación y la entrada. Distancias en radios terrestres dentro del sombreador; aquí, en km.
export const R = 6371; // km
export const VEL = 59; // km/s: lo que se acercan las Perseidas a la Tierra
export const MODO = { tope: { paso: 1, viñeta: 0.25 }, calma: { paso: 0.6, viñeta: 0.8 } };

// la línea por la que se va: baja 19° hacia delante (-Z) y acaba sobre el punto I, encima del pueblo
export const BAJA = 19 * Math.PI / 180, D = [0, -Math.sin(BAJA), -Math.cos(BAJA)];
export const ALTO_FIN = 76; // km: aquí no queda nada de la piedra

// u en el que empieza cada cosa
export const T = { suelta: 0, anos: 5, tierra: 15, entra: 34, arde: 39.5, apaga: 52, era: 55.5, fin: 112 };
const AÑO0 = 1479, AÑO1 = 2026;
// distancia que queda por recorrer hasta I, en km: a velocidad fija al final, y al acercarse la Tierra dobla su tamaño cada segundo
const LENTO = 8.6, K = 0.6, A = 60;
export const queda = (u) => Math.max(0, LENTO * (T.apaga - u) + A * Math.exp(K * (T.entra - u)) - A * Math.exp(K * (T.entra - T.apaga)));

export const acota = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const suave = (a, b, x) => { const t = acota((x - a) / (b - a)); return t * t * (3 - 2 * t); };

/** Dónde está quien va dentro respecto al centro de la Tierra, en km: I - D·L. */
export function posicion(L, p = [0, 0, 0]) { const r = R + ALTO_FIN; p[0] = -D[0] * L; p[1] = r - D[1] * L; p[2] = -D[2] * L; return p; }
export const altura = (L) => { const p = posicion(L); return Math.hypot(p[0], p[1], p[2]) - R; };

/** Lo que pasa en cada momento: fase, año, altura, calor y lo que queda de piedra. al(que, dato) avisa de lo que ocurre. */
export class Viaje {
  constructor() { this.modo = 'tope'; this.al = () => {}; this.reinicia(); }
  reinicia() { this.u = 0; this.t = 0; this.fase = 'cometa'; this.avisado = new Set(); this.deseos = 0; this.acabado = false; this.p = [0, 0, 0]; this.mide(); }
  get lento() { return this.u > T.tierra && this.u < T.era ? MODO[this.modo].paso : 1; }
  actualiza(dt) { this.t += dt; this.u += dt * this.lento; this.mide(); return this; }
  avisa(que, cuando, dato) { if (this.u >= cuando && !this.avisado.has(que)) { this.avisado.add(que); this.al(que, dato); } }
  mide() {
    const u = this.u; this.L = queda(u); posicion(this.L, this.p); this.alto = altura(this.L);
    this.fase = u < T.anos ? 'cometa' : u < T.tierra ? 'anos' : u < T.entra ? 'tierra' : u < T.apaga ? 'entra' : u < T.era ? 'apaga' : 'era';
    // los años corren deprisa por el medio y se paran en agosto de 2026
    this.año = Math.round(AÑO0 + (AÑO1 - AÑO0) * suave(T.anos, T.tierra - 1, u));
    // arde de 112 a 80 km: pronto un brillo, luego al rojo, y la piedra se gasta
    const h = this.alto; this.calor = u < T.entra ? 0 : suave(116, 100, h) * (u < T.apaga ? 1 : 1 - suave(T.apaga, T.apaga + 0.8, u)); this.blanco = suave(100, 86, h) * this.calor;
    this.masa = u < T.arde ? 1 : 1 - Math.pow(suave(T.arde, T.apaga, u), 1.6); if (u >= T.apaga) this.masa = 0;
    this.velo = suave(T.apaga - 0.4, T.apaga + 1.3, u) * (1 - suave(T.era, T.era + 2.4, u)); // a negro al apagarse y vuelta en la era
    this.ve = u < T.tierra - 3 ? 0 : 1; // la Tierra, desde un puntito
    this.cometa = 1 - suave(T.anos, T.tierra, u);
    this.real = acota((u - T.arde) / (T.apaga - T.arde)) * 1.55; // s de verdad que ha brillado: de 112 a 80 km a 59 km/s
    this.avisa('suelta', 0.4); this.avisa('anos', T.anos); this.avisa('tierra', T.tierra); this.avisa('entra', T.entra); this.avisa('arde', T.arde); this.avisa('apaga', T.apaga); this.avisa('era', T.era);
    if (u >= T.fin && !this.acabado) { this.acabado = true; this.al('fin'); }
  }
  /** En la era, cada estrella señalada. */
  desea() { this.deseos++; if (this.deseos >= 5 && !this.acabado && this.u > T.era + 12) { this.acabado = true; this.al('fin'); } }
}
