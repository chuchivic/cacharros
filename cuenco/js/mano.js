// De los 21 puntos de la mano a un volumen sólido: 48 cápsulas cónicas (dos radios) en centímetros.
// La palma es un cuenco: los bordes (base del pulgar, canto y almohadillas) sobresalen y el centro se hunde,
// más cuanto más se cierra la mano. El agua, el dibujo y ?debug usan estas mismas cápsulas.
import { clamp, mix, suave, mas, menos, por, dot, cruz, largo, unit, entre } from './util.js';

export const NCAP = 48;
const DEDOS = [[1, 2, 3, 4], [5, 6, 7, 8], [9, 10, 11, 12], [13, 14, 15, 16], [17, 18, 19, 20]];
// Radio (cm) de cada articulación en una mano adulta media
export const RADIO = [1.3, 1.33, 1.11, 1.01, .83, 1.01, .93, .83, .72, 1.01, .93, .84, .74, .99, .89, .8, .71, .93, .8, .7, .61];

// ¿Hacia dónde mira la palma? Los dedos solo se doblan hacia ella: eso manda. Con la mano plana decide izquierda/derecha.
export function normalPalma(J, chir) {
  const a = por(mas(mas(J[5], J[9]), mas(J[13], J[17])), .25), largoP = largo(menos(a, J[0])) || 1, y = unit(menos(a, J[0]));
  let x = menos(J[17], J[5]); x = unit(mas(x, y, -dot(x, y)));
  const n = unit(cruz(y, x)); let doblez = 0;
  for (let i = 1; i < 5; i++) { let u = y; for (let k = 0; k < 3; k++) { const v = unit(menos(J[DEDOS[i][k + 1]], J[DEDOS[i][k]])); doblez -= dot(cruz(u, v), x) * .5; u = v; } }     // sentido de giro de cada articulación
  return { n, x, y, largoP, doblez, chir };
}

// ¿Van los dedos juntos? 1 = sin huecos, 0 = separados. Se mide el hueco en el plano de la palma, que es lo que la cámara ve bien.
export function juntos(J, m) {
  const P = J.map(p => { const d = menos(p, J[0]); return [dot(d, m.x), dot(d, m.y)]; }), esc = largo(menos(J[9], J[0])) / 9.2; let peor = 0; const H = [];
  for (let i = 1; i < 4; i++) { let g = 9; const A = DEDOS[i], B = DEDOS[i + 1]; for (const [U, V] of [[A, B], [B, A]]) { const p = P[U[3]]; let d = 9; for (let k = 0; k < 3; k++) { const a = P[V[k]], b = P[V[k + 1]], ux = b[0] - a[0], uy = b[1] - a[1], t = clamp(((p[0] - a[0]) * ux + (p[1] - a[1]) * uy) / (ux * ux + uy * uy + 1e-6)); d = Math.min(d, Math.hypot(a[0] + ux * t - p[0], a[1] + uy * t - p[1])); } g = Math.min(g, d); } H.push(g / esc); peor = Math.max(peor, g / esc); }
  return { j: 1 - suave(2.05, 2.6, .6 * peor + .4 * (H[0] + H[1] + H[2]) / 3), H };
}

export class Mano {
  constructor() { this.J = Array.from({ length: 21 }, () => [0, 0, -40]); this.caps = new Float32Array(NCAP * 8); this.grupo = new Uint8Array(NCAP); this.lado = 0; this.voto = 0; this.on = false; this.brazo = 7; this.tumba = 1; }
  // J en cm (cámara); chir = +1/−1 según qué mano dice el modelo; esc = tamaño respecto a una mano media; vida 0..1 hace crecer el volumen al aparecer
  pon(J, chir, esc = 1, vida = 1, sep = null) {
    this.J = J; this.esc = esc;
    const m = normalPalma(J, chir), ev = clamp(m.doblez * chir * 1.2, -1, 1) * 2 + 1;     // > 0: la palma mira hacia chir·n
    this.voto = clamp((this.voto || 0) * .9 + ev * .1, -1, 1); if (!this.lado) this.lado = Math.sign(ev) || 1; else if (this.voto * this.lado < -.35) this.lado = -this.lado;
    const n = por(m.n, chir * this.lado), { x, y } = m; this.n = n; this.x = x; this.y = y;
    // cuánto se ahueca: dedos doblados pero sin llegar a puño
    let dob = 0; for (let i = 1; i < 5; i++) { const f = DEDOS[i]; dob += 1 - dot(unit(menos(J[f[1]], J[f[0]])), unit(menos(J[f[3]], J[f[2]]))); } dob /= 4;
    const jt = sep || juntos(J, m); this.junta = jt.j; this.sep = jt.H; const hueco = this.hueco = Math.max(suave(.05, .5, dob) * (.2 + .8 * jt.j), .9 * jt.j); this.puno = suave(1.35, 1.8, dob);
    const s = esc, k = s * vida, C = this.caps, G = this.grupo; let c = 0;
    const cap = (a, b, ra, rb, g) => { C.set([a[0], a[1], a[2], ra * k, b[0], b[1], b[2], rb * k], c * 8); G[c++] = g; };
    const off = (p, dn, dx = 0, dy = 0) => mas(mas(mas(p, n, dn * s), x, dx * s), y, dy * s);
    // dedos
    DEDOS.forEach((f, g) => { for (let i = 0; i < 3; i++) cap(J[f[i]], J[f[i + 1]], RADIO[f[i]], RADIO[f[i + 1]], g + 1); });
    // palma (21 cápsulas). x va del índice al meñique
    const W = J[0], fondo = .3 - .6 * jt.j - .75 * hueco, talon = .55 * hueco;      // al ahuecar, el centro baja y el talón se levanta; con los dedos separados la palma queda tensa y algo abombada
    cap(off(W, talon, -.7), off(J[1], .15 + talon * .7), 1.3, 1.3, 0);
    cap(off(J[1], .15 + talon * .7), off(entre(J[1], J[2], .55), .4), 1.3, 1.45, 0);                         // base del pulgar
    cap(off(entre(J[1], J[2], .55), .4), J[2], 1.45, 1.05, 0);
    const H = off(entre(W, J[17], .42), .05 + .25 * jt.j, .8); cap(off(W, .05 + talon, 1), H, 1.3, 1.4, 0); cap(H, J[17], 1.4, .95, 0);     // canto de la mano
    const I = off(entre(W, J[5], .5), fondo * .7); cap(off(W, talon * .5), I, 1.25, 1.05, 0); cap(I, J[5], 1.05, .95, 0);
    for (const q of [9, 13]) { const M = off(entre(W, J[q], .55), fondo); cap(off(W, talon * .8), M, 1.2, .95, 0); cap(M, J[q], .95, .95, 0); }
    cap(J[5], J[9], .95, .95, 0); cap(J[9], J[13], .95, .93, 0); cap(J[13], J[17], .93, .9, 0);
    cap(off(J[2], -.1), off(entre(J[5], W, .15), -.1), .75, .75, 0); cap(entre(J[1], J[2], .6), off(entre(J[5], W, .42), fondo * .3), 1.1, .95, 0);      // piel entre pulgar e índice, sin huecos hasta la palma
    cap(off(W, talon, -.7), off(W, talon, .9), 1.25, 1.25, 0);                                     // talón
    cap(I, off(entre(W, J[9], .55), fondo), 1, .95, 0); cap(off(entre(W, J[13], .55), fondo), off(entre(W, J[17], .6), -.1), .95, 1, 0);      // cierra la palma de lado a lado
    // borde del cuenco: el canto y la membrana del pulgar se levantan al ahuecar
    { const R = off(H, .8 * hueco); cap(off(W, .2 + talon, 1.1), R, 1.15, 1.2, 0); cap(R, off(J[17], .3 * hueco), 1.2, .95, 0); cap(off(entre(J[1], J[2], .8), 1.05 * hueco), off(entre(J[5], W, .08), 1.1 * hueco), 1.15, 1.05, 0); }
    // dorso: tapa las rendijas entre los huesos de la palma
    for (const [a, b] of [[5, 9], [9, 13], [13, 17]]) { const e = entre(J[a], J[b], .5); cap(off(entre(W, e, .28), fondo - .1), off(entre(W, e, .92), fondo * .5 - .2), 1.1, .95, 0); }
    // con dos dedos pegados no hay hueco entre ellos: la carne se aplasta y cierra. Al separarlos, esta junta desaparece
    for (let i = 1; i < 4; i++) { const A = DEDOS[i], B = DEDOS[i + 1], z = 1 - suave(1.95, 2.35, jt.H[i - 1]), h = .85 * z, P = [0, 1, 2].map(q => off(entre(J[A[q]], J[B[q]], .5), -.12)), F = entre(W, J[9], .6); for (let q = 0; q < 2; q++) z > .02 ? cap(P[q], P[q + 1], h, h * .92, 0) : cap(F, F, .2, .2, 0); }
    // antebrazo: sigue la dirección de la palma. No hay puntos que digan dónde está: con cámara (tumba < 1) es corto y se acerca menos al objetivo
    const ab = Math.max(0, this.brazo - 7) * .03, yb = this.tumba < 1 ? unit([y[0], y[1], y[2] * this.tumba]) : y;
    cap(off(W, 0, -.85), mas(off(W, -.2, -1.0 - ab), yb, -this.brazo), 1.55, 1.6 + ab, 0); cap(off(W, 0, .85), mas(off(W, -.2, 1.0 + ab), yb, -this.brazo), 1.5, 1.6 + ab, 0);
    // centro entre la muñeca y la punta del corazón: ahí se coloca la rejilla
    this.c = off(entre(W, J[9], .98), .8); this.p = off(entre(W, J[9], .62), .8);      // centro de la rejilla y sitio donde cae el chorro
    this.on = true; return this;
  }
}

// Distancia a la mano en JS (la misma cuenta que hace la GPU; para pruebas y medidas)
export function distancia(caps, n, p) {
  let d = 1e9; for (let i = 0; i < n; i++) { const o = i * 8, ax = caps[o], ay = caps[o + 1], az = caps[o + 2], bx = caps[o + 4] - ax, by = caps[o + 5] - ay, bz = caps[o + 6] - az, px = p[0] - ax, py = p[1] - ay, pz = p[2] - az;
    const t = clamp((px * bx + py * by + pz * bz) / (bx * bx + by * by + bz * bz + 1e-9)); d = Math.min(d, Math.hypot(px - bx * t, py - by * t, pz - bz * t) - mix(caps[o + 3], caps[o + 7], t)); } return d;
}
