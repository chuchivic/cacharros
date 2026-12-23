// La mano de mentira de la portada: se ahueca, se llena, abre los dedos y vuelve a empezar.
import { puntos, POSTURA, mezcla, giro, coloca, pose } from './sintetica.js';
import { suave, mas } from './util.js';
export function demo(t, guion = null) {
  if (guion) return { J: pose(guion, t, { incl: 0 }) };
  const u = t % 9, ab = suave(6.4, 7.1, u) * (1 - suave(8.2, 8.9, u)), r = Math.sin(t * .9) * 1.6, P = mezcla(POSTURA.cuenco, POSTURA.garra, ab);
  let J = coloca(puntos(P), giro(-90, 0, 0), [0, 0, 0]).map(p => mas(p, [0, 0, 7])); return { J: coloca(J, giro(-3 + r * .5, 8 + r, r * .6), [Math.sin(t * .7) * .3, Math.sin(t * 1.1) * .25, 0]) };
}
