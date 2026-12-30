// El agua dentro de la tubería, sin pantalla. En metros, segundos y grados.
// No hay ningún temporizador: la tubería son trozos de agua en fila, cada uno con su temperatura, que avanzan a la velocidad del caudal.
// Lo que sale por la alcachofa es lo que entró por el grifo hace unos segundos.
import { LARGO } from './tuberia.js';
const { PI, min, max } = Math;
export const FRIA = 12, CALIENTE = 60, GUSTO = [35.5, 40.5], IDEAL = 38;
const DIAM = .013, AREA = PI * DIAM ** 2 / 4, CAUDAL = .2e-3; // 13 mm por dentro y 12 litros por minuto
export const VELOCIDAD = CAUDAL / AREA; // 1,5 m/s
const N = 256, DX = LARGO / N;
// el cobre también se calienta y se enfría: le roba el frente a la ola de agua caliente y la retrasa un poco más
const ROCE = 7000 * PI * DIAM, AGUA = 4.186e6 * AREA, COBRE = 8940 * 385 * PI * (.0075 ** 2 - .0065 ** 2), MEZCLA = .005;
const FUERZA = 2; // la caliente viene con más presión que la fría: por eso el punto bueno no cae en el centro del mando
const PIEL = .45;  // lo que tarda la piel en enterarse
export const buena = T => T >= GUSTO[0] && T <= GUSTO[1];
// Grados que salen del grifo con el mando en p (0 azul, 1 rojo). `fria` es la presión de la fría: baja si alguien tira de la cadena
export const mezcla = (p, fria = 1) => { const c = p * FUERZA, f = (1 - p) * fria; return FRIA + (CALIENTE - FRIA) * c / (c + f); };
export const mandoPara = T => { const f = (T - FRIA) / (CALIENTE - FRIA); return f / (FUERZA - f * (FUERZA - 1)); };

export class Ducha {
  constructor(p = .06) { this.N = N; this.p = p; this.fria = 1; this.t = 0; this.resto = 0; this.agua = new Float32Array(N).fill(mezcla(p)); this.cobre = this.agua.slice(); this.otra = this.agua.slice(); this.piel = this.salida; this.corrido = 0; }
  get entrada() { return mezcla(this.p, this.fria); }
  get salida() { return this.agua[N - 1]; }
  get caudal() { const c = this.p * FUERZA, f = 1 - this.p; return (c + f * this.fria) / (c + f); }
  get v() { return VELOCIDAD * this.caudal; }
  get llena() { return this.agua.every(buena); } // toda el agua que falta por llegar está bien
  get lista() { return buena(this.piel) && buena(this.entrada) && this.llena; }
  // Cada paso es justo lo que tarda el agua en avanzar un trozo: así las franjas no se emborronan solas por redondeo
  paso(dt) { this.resto += dt; for (let d; (d = DX / this.v) <= this.resto; this.resto -= d) this.micro(d); }
  micro(d) {
    const { agua: a, cobre: c, otra: o } = this; a.copyWithin(1, 0, N - 1); a[0] = this.entrada; o.set(a); const m = MEZCLA * d / DX ** 2, ka = ROCE / AGUA * d, kc = ROCE / COBRE * d;
    for (let i = 1; i < N; i++) { const q = c[i] - o[i]; a[i] += m * (o[i - 1] - 2 * o[i] + o[min(N - 1, i + 1)]) + ka * q; c[i] -= kc * q; } c[0] += kc * (a[0] - c[0]);
    this.piel += (this.salida - this.piel) * min(1, d / PIEL); this.t += d; this.corrido += DX;
  }
}
// Segundos desde que se gira el grifo hasta que ha llegado la mitad del cambio
export function tarda() { const d = new Ducha, a = d.salida; d.p = mandoPara(IDEAL); const m = (a + IDEAL) / 2; while (d.salida < m && d.t < 60) d.paso(.01); return d.t; }
export const lim = (v, a, b) => max(a, min(b, v));
