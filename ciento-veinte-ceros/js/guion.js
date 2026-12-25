// El recorrido del zoom. Todo es función de t (pantallas de scroll): hacia atrás se ve lo mismo que hacia delante.
const lim = (a) => Math.min(1, Math.max(0, a)), suave = (a) => { a = lim(a); return a * a * (3 - 2 * a); };
export const ACERCA = 46;              // aumento con el que se empieza, sobre el árbol entero
export const ENTERO = 2.6, SALE = 3.4, NEGRO = 9.6, TOTAL = 10.6;
export const HONDO = 1.75, VAIVEN = 0.24;   // ancho del frente (del primer trazo al negro) y ondulación de su borde, en logaritmo del radio

/** Aumento, frente (logaritmo del radio, en radios del árbol) y mirada (1 = tu partida, 0 = la raíz) en el instante t. `esquina`: distancia a la esquina, en radios. */
export function vista(t, esquina) {
  const a = 1 - suave(t / ENTERO), b = lim((t - SALE) / (NEGRO - SALE)), k = b * b * (3 - 2 * b) * 0.45 + b * 0.55 * Math.min(1, b * 6 + 0.0001);
  const z = 4.9 * k, fin = z + Math.log(esquina) + HONDO + VAIVEN + 0.12;
  const cerca = Math.pow(ACERCA, a), aumento = cerca * Math.exp(-z);
  return { aumento, frente: -VAIVEN - 0.05 + (fin + VAIVEN + 0.05) * Math.pow(k, 0.9), mira: (1 - 1 / cerca) / (1 - 1 / ACERCA) };
}
/** Una frase por pantalla: [desde, hasta, texto, clara]. La voz usa `jugadas entre los dos` porque cuenta medias jugadas. */
export const FRASES = (n, total) => [
  [-1, 0.62, `Esta es tu partida: la ${n} de ${total}.`],
  [2.2, 3.35, 'Aquí están todas las que caben en dos jugadas de cada uno.'],
  [3.5, 4.5, 'Desde la quinta jugada, cada trazo representa muchas partidas.'],
  [4.75, 5.75, 'Con trece jugadas entre los dos hay más partidas que segundos desde el Big Bang.', 'halo'],
  [6, 6.9, 'Con catorce, más que granos de arena en las playas.', 'halo'],
  [8.85, 9.6, 'Con unas cincuenta y tres, más que átomos en el universo observable.', 'clara'],
  [9.75, 99, 'Ya no queda papel.', 'sola'],
];
