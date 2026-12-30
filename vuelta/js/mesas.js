// Las cuatro tortillas, en orden. En metros, kilos, pascales y newtons.
// R y grueso: la tortilla. E: dureza en el borde y en el centro (Young). rompe: lo que estira antes de partirse, borde y centro.
// cuaje: lo cuajado del centro (1, como el borde; 0, crudo). fondo: lo crudo que está el centro por abajo, comparado con arriba. jugo: gotas que puede soltar. pega: lo que aguanta pegada a la sartén, en veces su peso, en general y en la zona más pegada. corte: lo que aguanta de lado, en veces su peso. arranca: lo deprisa (m/s) que hay que apartarla de la sartén para arrancar lo pegado de un tirón; sin él, solo se despega a fuerza. escapa: lo deprisa que puede girar la muñeca (rad/s) sin que se escape el plato.
// sarten: radio del fondo y del borde y altura. plato: radio y masa. quema: segundos hasta que se quema (solo la última).
export const MESAS = [
  { id: 'cuajada', R: .11, grueso: .03, E: [180e3, 110e3], rompe: [.6, .45], cuaje: .75, fondo: .4, jugo: 4, pega: [.25, 1.3], corte: 1.2, freno: 12, escapa: 26, sarten: { Rb: .1, Rr: .132, H: .046 }, plato: { R: .155, m: .45 } },
  { id: 'jugosa', R: .11, grueso: .032, E: [110e3, 8e3], rompe: [.5, .2], cuaje: 0, fondo: .6, jugo: 70, arranca: .2, pega: [.3, 20], corte: 2.6, freno: 9, escapa: 22, sarten: { Rb: .1, Rr: .132, H: .046 }, plato: { R: .155, m: .45 } },
  { id: 'doce', R: .14, grueso: .045, E: [150e3, 30e3], rompe: [.5, .22], cuaje: .3, fondo: .6, jugo: 35, arranca: .2, pega: [.3, 20], corte: 1.8, freno: 10, escapa: 18, sarten: { Rb: .13, Rr: .165, H: .056 }, plato: { R: .185, m: .62 } },
  { id: 'ardiendo', R: .11, grueso: .032, E: [120e3, 14e3], rompe: [.45, .16], cuaje: .15, fondo: .6, jugo: 50, arranca: .24, pega: [.3, 18], corte: 2.2, freno: 9, escapa: 20, sarten: { Rb: .1, Rr: .132, H: .046 }, plato: { R: .155, m: .45 }, quema: 9 }
];
export const RHO = 950; // kg/m³ de tortilla
