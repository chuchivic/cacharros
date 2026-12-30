// Los números de verdad. Una unidad es una Tierra de lado a lado: 12.742 km.
export const TIERRA = 12742, RADIO_T = .5, LUNA_KM = 384400, RADIO_L = 1737.4 / TIERRA, REAL = LUNA_KM / TIERRA, HUECO = RADIO_T + RADIO_L, LUZ = 299792.458 / TIERRA;
export const ROCHE = 2.44 * .5 * (5.513 / 3.344) ** (1 / 3); // más cerca de esto, la Tierra deshace la Luna
export const caben = d => Math.max(0, d - HUECO);             // Tierras que caben entre las dos
export const angulo = d => 2 * Math.asin(Math.min(1, RADIO_L / Math.max(RADIO_L, d - RADIO_T))); // lo grande que se ve desde el suelo, en radianes
export const grande = d => angulo(d) / angulo(REAL);
export const marea = d => (REAL / d) ** 3;                    // cuántas veces más tira que la de verdad
export const sube = d => .27 * marea(d);                      // metros que sube el mar abierto con la marea alta, si la costa no la empeora
export const luz = () => caben(REAL) / LUZ;                   // segundos que tarda la luz de una a otra
