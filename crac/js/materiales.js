// Cada material es una fila de números. Largo 1 = 25 cm de espagueti; el tiempo va en segundos de verdad.
//   L, N, r     largo, tramos y grosor que se ve (más gordo que el real, para que se vea en un móvil)
//   c           rapidez con que corre una onda al doblar (raíz de rigidez entre masa)
//   kRota       curvatura a la que se parte en seco, y dispersión de un punto a otro
//   tarda       lo que hay que pasarse de kRota, y cuánto rato, para que salte
//   kCede       curvatura a la que ya no vuelve; dura: cuánto se endurece; aguante: lo que se puede doblar un punto en total
//   ablanda, tiron, hilo   cuánto cede de más lo ya estirado, a qué estirón salta en seco y lo fino que se parte el hilo
//   E, tau      elasticidad y memoria de lo que fluye: antes de tau es un sólido, después un líquido
export const MATERIALES = {
  espagueti: { nombre: 'Espagueti', otro: 'Otro espagueti', L: 1, N: 40, r: .011, c: 10.8, cMano: 5, kRota: 2.6, tarda: 5e-5, dispersion: .08, agarre: 'arco', amortigua: 7 },
  clip: { nombre: 'Clip', otro: 'Otro clip', L: .62, N: 24, r: .0135, c: 7, kCede: 1.5, dura: .5, aguante: 11, agarre: 'punto', amortigua: 5 },
  plastilina: { nombre: 'Plastilina', otro: 'Otra plastilina', L: .42, N: 40, r: .095, E: 420, tau: .3, ablanda: .02, tiron: .6, hilo: .014, agarre: 'pellizco', amortigua: 2 },
};
