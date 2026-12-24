window.W ||= {};
W.beat = 60 / 80;
W.full = (id, label) => ({ id, label, kind: 'figure', at: [960, 540, 1920, 1080], color: 'main', depth: 0 });
W.plan = { v: 1,
  palette: ['ground', 'main', 'second', 'accent', 'dusk', 'haze', 'lamp'],
  scenes: [
    { id: 'azotea', set: 'azotea', note: 'El niño corre hasta el telescopio y se asoma', cam: { zoom: 1 }, things: [
      { id: 'luna', label: 'Luna', kind: 'circle', at: [1610, 262, 170, 170], color: 'second', depth: 0 }, W.full('nino', 'Niño y telescopio') ] },
    { id: 'mira', set: 'azotea', note: 'Plano medio: ajusta el enfoque y se pone de puntillas', cam: { zoom: 1 }, things: [ W.full('nino', 'Niño y telescopio') ] },
    { id: 'sube', set: 'viaje', note: 'La vista se aleja del niño, cruza las nubes y aparece la Tierra', cam: { zoom: 1 }, things: [ W.full('viaje', 'Viaje') ] },
    ...['satelites', 'luna', 'planetas', 'nebulosa', 'agujero', 'galaxias', 'red'].map(id => ({ id, set: 'viaje', cam: { zoom: 1 }, things: [ W.full('viaje', 'Viaje') ] })),
    { id: 'ojo', set: 'ojo', note: 'El negro es la pupila; el ojo sonríe', cam: { zoom: 1 }, things: [
      { id: 'ojo', label: 'Ojo', kind: 'circle', at: [960, 540, 1920, 1080], color: 'accent', depth: 0 } ] } ] };
