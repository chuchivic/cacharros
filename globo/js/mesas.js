// Las mesas: dónde va cada vela. x: a los lados; z: hacia quien mira; h: lo alta que es (las bajas se apagan con salpicaduras, las altas piden puntería).
const { cos, sin, PI } = Math, corro = (n, r, h, a = 0, cx = 0) => Array.from({ length: n }, (_, i) => ({ x: cx + r * cos(a + i / n * 2 * PI), z: r * sin(a + i / n * 2 * PI) * .85, h }));
export const MESAS = [
  { dice: 'Apaga las diez velas.', velas: corro(10, .15, .026, .3) },
  { dice: 'Están todas a un lado. Balancéalo.', velas: [...corro(6, .06, .03, .2, .25), { x: .25, z: 0, h: .05 }] },
  { dice: 'Unas a cada lado.', velas: [...corro(5, .05, .035, .3, -.24), ...corro(5, .05, .035, .3, .24)] },
  { dice: 'Las altas piden puntería.', velas: [-.3, -.18, -.06, .06, .18, .3].map((x, i) => ({ x, z: i % 2 ? .04 : -.04, h: .07 + (i % 3) * .035 })) },
  { dice: 'La azul no se puede apagar.', velas: [{ x: -.13, z: .03, h: .055, azul: true }, ...corro(6, .06, .03, .1, .2), { x: .1, z: -.1, h: .035 }, { x: .12, z: .11, h: .035 }] },
  { dice: 'Y ahora, todas.', velas: [...corro(6, .08, .045), ...corro(10, .19, .03, .2), ...corro(12, .32, .026, .1)] },
];
