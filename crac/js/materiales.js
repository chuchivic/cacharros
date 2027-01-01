// Cada material es una fila de números. Largo 1 = 25 cm de espagueti; el tiempo va en segundos de verdad.
//   L, N, r     largo, tramos y grosor que se ve (más gordo que el real, para que se vea en un móvil)
//   c           rapidez con que corre una onda al doblar (raíz de rigidez entre masa)
//   kRota       curvatura a la que se parte en seco, y dispersión de un punto a otro
//   tarda       lo que hay que pasarse de kRota, y cuánto rato, para que salte
//   kCede       curvatura a la que ya no vuelve; dura y acritud: cuánto se endurece y cómo de pronto; aguante: lo que se puede doblar un punto en total
//   ablanda, tiron, hilo   cuánto cede de más lo ya estirado, a qué estirón salta en seco y lo fino que se parte el hilo
//   E, tau      elasticidad y memoria de lo que fluye: antes de tau es un sólido, después un líquido
//   fuego       qué le hace el mechero: lo recuece, lo funde o le hace recordar; guarda: segundos que tarda en enfriarse
//   forma       si no es redondo: ancho(s) y hondo(s), y cuánto cambian el grueso y la rigidez a lo largo
//   giro        cuánto se ladea la cámara; eje: hasta dónde llega el doblez en su gráfica (radianes o veces estirada)
//   amago       lo que cede solo al principio, como pista
const { exp, max, sqrt } = Math, pala = s => sqrt(max(0, 1 - ((s - .845) / .158) ** 2)), mango = s => .019 - .006 * s, raya = s => s > .05 && s < .95 ? exp(-((((s * 6 + .5) % 1 - .5) / .11) ** 2)) : 0;
export const MATERIALES = {
  espagueti: { nombre: 'Espagueti', un: 'Un espagueti', otro: 'Otro', L: 1, N: 40, r: .011, c: 10.8, cMano: 5, kRota: 2.6, tarda: 5e-5, dispersion: .08, agarre: 'arco', amortigua: 7, eje: 2.9, amago: .2 },
  clip: { nombre: 'Clip', un: 'Un clip', otro: 'Otro', L: .62, N: 24, r: .0135, c: 7, kCede: 1.5, dura: .5, aguante: 11, agarre: 'punto', amortigua: 5, eje: 2.4, amago: .12 },
  cobre: { nombre: 'Cobre', un: 'Un alambre de cobre', otro: 'Otro', L: .74, N: 28, r: .017, c: 5.5, kCede: .55, dura: 2.6, acritud: 130, aguante: 60, agarre: 'punto', amortigua: 6, fuego: 'recuece', guarda: 3.5, eje: 2.4, amago: .05 },
  plastilina: { nombre: 'Plastilina de silicona', un: 'Un rollo de plastilina de silicona', otro: 'Otra', L: .42, N: 40, r: .095, E: 420, tau: .3, ablanda: .02, tiron: .6, hilo: .014, agarre: 'pellizco', amortigua: 2, eje: 3.6, amago: .1 },
  chocolate: { nombre: 'Chocolate', un: 'Una barrita de chocolate', otro: 'Otra', L: .72, N: 30, r: .036, c: 4, kRota: .85, tarda: 5e-5, agarre: 'punto', amortigua: 8, fuego: 'funde', guarda: 14, giro: .5, eje: 2, amago: .04,
    forma: { codo: 5, ancho: s => .105 - .012 * raya(s), hondo: () => 0, grueso: s => 1 - .5 * raya(s), limite: s => s < .09 ? 2 : 1 - .32 * raya(s) } },
  nitinol: { nombre: 'Nitinol', un: 'Una cuchara de nitinol', otro: 'Otra', L: .86, N: 32, r: .0115, c: 5.5, kCede: .6, dura: 1.5, acritud: 45, aguante: 60, agarre: 'punto', amortigua: 5, fuego: 'recuerda', guarda: 4, giro: .62, eje: 2.4, amago: .05,
    forma: { codo: 2, recta: 1, ancho: s => max(mango(s), .088 * pala(s)), hondo: s => .036 * pala(s) ** 2, grueso: s => 1 - .35 * pala(s), limite: s => 1 + 5 * pala(s) } },
};
