// Las maletas que vienen de frente: cómo se acercan, el manotazo y el rebote. Sin three ni DOM.
// Cada una tiene su sitio en la cinta: s y x como todo lo demás, y h, metros por encima.
import { MALETAS, FRENESI, SEGUNDA, VISTA, SALTOS, medio, punto, acota } from './pista.js';

export const TAMAÑOS = [{ an: 0.44, al: 0.95, fo: 0.28 }, { an: 0.50, al: 1.05, fo: 0.32 }, { an: 0.40, al: 0.84, fo: 0.26 }];
const LADO = 0.52, CUERPO = 0.34, SIGUE = 4.5, ESTELA = 0.22, GOLPE = 0.8; // m a los que pasa del cuerpo, y lo menos; m/s con que se te arrima; s que se recuerda la mano; m/s de mano que cuentan como golpe
const G = 9.8;

export class Maletas {
  constructor() { this.mas = false; this.ritmo = () => 1; this.reinicia(); } // mas: también las del modo frenético · ritmo(s): por cuánto se multiplica la velocidad
  reinicia() { this.cuenta = { apartadas: 0, rebotadas: 0, esquivadas: 0 }; this.vuelta(1); }
  /** Saca las maletas de esa vuelta; la cuenta sigue. Nunca se acercan a más de 1,4 veces lo normal, por deprisa que se vaya. */
  vuelta(n) {
    this.lista = [...MALETAS, ...(this.mas ? FRENESI : []), ...(n > 1 ? SEGUNDA : [])].map((q) => ({ ...q, c: q.c * Math.min(1, 1.4 / this.ritmo(q.s)), m: TAMAÑOS[q.tam], e: 'lejos', g: VISTA, sm: 0, x: q.lado * medio(q.s) * 0.55, h: 0, giro: [0, 0, 0], v: null, w: null, t: 0, esc: 0 }));
    this.estela = [];
  }
  /** Al empezar a media pista: las que ya quedaron atrás no cuentan. */
  desde(s) { for (const q of this.lista) if (q.s < s + 6) q.e = 'fuera'; }

  /** V: el viaje. manos: [{ lado, x, y, z, vx, v }], respecto al carrito. al: a quién se avisa. */
  actualiza(dt, V, manos, al) {
    for (const p of this.estela) p.edad += dt; this.estela = this.estela.filter((p) => p.edad < ESTELA); for (const m of manos ?? []) this.estela.push({ ...m, edad: 0 });
    for (const q of this.lista) {
      if (q.e === 'fuera') continue; if (q.e === 'vuela') { this.#vuela(q, dt, V); continue; }
      q.g = q.c * (q.s - V.s); q.sm = V.s + q.g; if (q.g > VISTA) continue;
      const suelo = SALTOS.find((S) => q.s > S.s1 && q.s - S.s1 < 400); if (q.e === 'lejos') { if (suelo && q.sm < suelo.s1 + 1) continue; q.e = 'viene'; }
      if (q.e === 'pasa') { if (q.g < -25) q.e = 'fuera'; continue; }
      q.esc = Math.min(1, q.esc + dt * 4);
      // se arrima a tu lado, pero sin prisa: apartarse a tiempo también vale
      const quiere = V.x + q.lado * LADO, d = quiere - q.x, tope = medio(q.sm) - q.m.an / 2; q.x = acota(q.x + acota((d * 4 + V.vx * 0.6) * dt, -SIGUE * dt, SIGUE * dt), -tope, tope);
      const hueco = (q.x - V.x) * q.lado; if (q.g < 14 && hueco < CUERPO && hueco > -0.3) q.x = V.x + q.lado * CUERPO; // nunca de frente al pecho: siempre al alcance de la mano de su lado
      const u = q.cae ? acota((q.g - 20) / 30, 0, 1) : 0; q.lat = q.lado * 9 * u * u; q.h = u > 0 ? 7 * (1 - (1 - u) ** 2) : q.cae && q.g > 8 ? 0.7 * Math.sin((20 - q.g) / 12 * Math.PI) : 0; q.giro[2] = -q.lado * u * 2.4;
      this.#toca(q, V, al);
    }
  }
  #toca(q, V, al) {
    const cerca = q.c * Math.max(V.v, 1), dx = q.x - V.x; if (q.g > 0.85 + cerca * 0.03) return;
    if (Math.abs(dx) < 1.1) for (const p of this.estela) if (p.v > GOLPE && Math.abs(p.x - dx) < q.m.an / 2 + 0.22 && p.y > q.h + 0.05 && p.y < q.h + q.m.al + 0.28 && p.z < 0.25) {
      const f = Math.min(p.v, 5); q.e = 'vuela'; q.t = 0; q.v = [q.lado * (4.5 + 1.6 * f), 2.6 + 0.5 * f, cerca * 0.35 + 3]; q.w = [4, -q.lado * 5, -q.lado * 7]; this.cuenta.apartadas++; al('manotazo', { q, lado: p.lado, fuerza: f / 5 }); return;
    }
    if (q.g > -0.1) return;
    if (Math.abs(dx) < 0.74) { q.e = 'vuela'; q.t = 0; q.v = [q.lado * 3.4, 3.4, 3.5]; q.w = [-5, q.lado * 2, -q.lado * 4]; this.cuenta.rebotadas++; al('rebote', { q }); }
    else { q.e = 'pasa'; this.cuenta.esquivadas++; }
  }
  /** Apartada o rebotada: vuela hacia fuera, cae a la cinta o se pierde por el borde. v: [de lado, hacia arriba, hacia delante] respecto al carrito. */
  #vuela(q, dt, V) {
    q.t += dt; q.v[1] -= G * dt; q.g += q.v[2] * dt; q.x += q.v[0] * dt; q.h += q.v[1] * dt; q.v[2] -= 6 * dt; q.sm = V.s + q.g; for (let i = 0; i < 3; i++) q.giro[i] += q.w[i] * dt;
    if (q.h < 0 && q.v[1] < 0 && Math.abs(q.x) < medio(q.sm) && !punto(q.sm).aire) { q.h = 0; q.v[1] *= -0.45; } if (q.t > 3) q.e = 'fuera';
  }
}
