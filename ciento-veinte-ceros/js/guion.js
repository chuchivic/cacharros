// El recorrido. Todo es función de t (pantallas de scroll): hacia atrás se ve lo mismo que hacia delante.
const lim = (a) => Math.min(1, Math.max(0, a)), suave = (a) => { a = lim(a); return a * a * (3 - 2 * a); };
export const ACERCA = 46;              // aumento con el que se empieza, sobre el árbol entero
export const ENTERO = 2.6, SALE = 3.4, NEGRO = 9.6, VUELVE = 16.6, LLEGA = 19.9, TOTAL = 20.6;
export const HONDO = 1.75, VAIVEN = 0.24;   // ancho del frente (del primer trazo al negro) y ondulación de su borde, en logaritmo del radio

/** Punto del zoom en cada pantalla de scroll: va hasta el negro, se queda, y vuelve por el mismo camino hasta el tablero. */
export const punto = (t) => (t < VUELVE ? Math.min(t, NEGRO) : NEGRO * (1 - suave((t - VUELVE) / (LLEGA - VUELVE))));

/** Aumento, frente (logaritmo del radio, en radios del árbol) y mirada (1 = tu partida, 0 = la raíz) en el punto p. `esquina`: distancia a la esquina, en radios. */
export function vista(p, esquina) {
  const a = 1 - suave(p / ENTERO), b = lim((p - SALE) / (NEGRO - SALE)), k = b * b * (3 - 2 * b) * 0.45 + b * 0.55 * Math.min(1, b * 6 + 0.0001);
  const z = 4.9 * k, fin = z + Math.log(esquina) + HONDO + VAIVEN + 0.12;
  const cerca = Math.pow(ACERCA, a), aumento = cerca * Math.exp(-z);
  return { aumento, frente: -VAIVEN - 0.05 + (fin + VAIVEN + 0.05) * Math.pow(k, 0.9), mira: (1 - 1 / cerca) / (1 - 1 / ACERCA) };
}
/** Los átomos, sobre el negro: cuántas estrellas hay (0..1) y tamaño de la única que queda al final. */
export const estrellas = (t) => ({ cuantas: suave((t - 11.6) / 1.1) * (1 - lim((t - 14.25) / 0.4)), una: lim((t - 11.7) / 0.3) * (1 + 0.6 * suave((t - 14.4) / 0.6)) * (1 - lim((t - 15.4) / 0.25)), deriva: lim((t - 11.6) / 4) });

/** Mientras se juega, una frase por jugada. Las jugadas se cuentan entre los dos bandos. */
export const JUEGO = [
  () => 'Mueve por los dos: dos jugadas blancas y dos negras.',
  (n) => `Hay 20 jugadas posibles, y la tuya es la ${n}.`,
  (n) => `Con la respuesta ya son 400 partidas, y la tuya es la ${n}.`,
  (n) => `Ahora son 8.902, y la tuya es la ${n}.`,
  (n) => `Y ahora, 197.281: la tuya es la ${n}.`,
];
/** Una frase por pantalla: [desde, hasta, texto, tono]. */
export const FRASES = (n, total, mate) => [
  [-1, 0.62, `Esta es tu partida: la ${n} de ${total}${mate ? ', y ya acaba en mate' : ''}.`],
  [2.2, 3.35, 'Aquí están todas las que caben en dos jugadas de cada uno.'],
  [3.5, 4.5, 'Desde la quinta jugada, cada trazo representa muchas partidas.'],
  [4.75, 5.75, 'Con trece jugadas entre los dos hay más partidas que segundos desde el Big Bang.', 'halo'],
  [6, 6.9, 'Con quince, más que granos de arena en las playas.', 'halo'],
  [8.85, 9.6, 'Con unas cincuenta y tres, más que átomos en el universo observable.', 'clara'],
  [9.75, 10.4, 'Ya no queda papel.', 'sola'],
  [10.6, 11.55, 'Shannon calculó en 1950 el orden de magnitud: un uno con ciento veinte ceros.', 'sola'],
  [11.8, 12.95, 'Cada estrella son muchísimos átomos, y aun así no bastan.', 'clara'],
  [13.15, 14.15, 'Si cada átomo hubiera jugado un billón de partidas por segundo desde el Big Bang…', 'clara'],
  [14.35, 15.35, '…habrían jugado más o menos una de cada 23.000 millones.', 'clara'],
  [15.6, 16.6, 'Nadie verá todas las partidas.', 'sola'],
  [19.75, 99, 'Pero esta la has jugado tú.', 'halo'],
];
