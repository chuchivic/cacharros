// El armario como función pura de dos números: el paso del espectáculo p (0 cerrado … 6 todo enseñado, 7 lo que Mälzel
// no hacía) y el cierre c (0..1). El orden de las puertas es el que contó Poe en 1836. También dónde está la persona.
const lim = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), s = (a, b, x) => { const t = lim((x - a) / (b - a)); return t * t * (3 - 2 * t); };

// Medidas de Poe: 3 pies 6 pulgadas de largo, 2 pies 4 de fondo y 2 pies 6 de alto. Una casilla son 2¼ pulgadas
export const LARGO = 42 / 2.25, FONDO = 28 / 2.25, ALTO = 30 / 2.25;
// El tablero (8×8) queda centrado en x y un poco hacia delante: el Turco se sienta detrás, en z negativo
export const X0 = -LARGO / 2, X1 = LARGO / 2, Z0 = -5.1, Z1 = Z0 + FONDO, Y0 = -ALTO, TAPA = 0.32;
/** Una puerta de cada tres de frente; la 1 es la de la izquierda del público. Debajo, el cajón a lo largo. */
export const PUERTA = (X1 - X0) / 3, CAJON = 2.9, RUEDAS = 1.4;

/** Los pasos del espectáculo, con lo que se ve y lo que pasa de verdad. */
export const PASOS = [
  { boton: 'Abre la puerta 1', ve: 'Engranajes y palancas hasta el fondo.', dentro: 'Él está justo detrás, encogido, con las piernas en el compartimento grande.' },
  { boton: 'Pon una vela detrás', ve: 'La luz pasa entre las ruedas. No hay nadie.', dentro: 'Al oír la llave en la puerta de atrás se ha echado hacia el compartimento grande.' },
  { boton: 'Saca el cajón', ve: 'Las piezas del Turco y su cojín.', dentro: 'Con la puerta de atrás cerrada vuelve detrás de las ruedas. Las piernas, detrás del cajón, que es más corto que el armario.' },
  { boton: 'Abre el compartimento grande', ve: 'Tela oscura y casi nada.', dentro: 'Para ver el compartimento grande vacío, él tiene que estar en el pequeño.' },
  { boton: 'Pon la vela dentro', ve: 'Vacío.', dentro: 'La tela oscura se traga los bordes y la maquinaria falsa tapa el resto.' },
  { boton: 'Dale la vuelta', ve: 'Por detrás, y bajo la túnica, más maquinaria.', dentro: 'Nunca se abre todo a la vez: siempre queda un sitio cerrado donde estar.' },
  { boton: 'Saca el cajón entero', ve: 'Lo que Mälzel no hacía nunca: sacar el cajón entero y quitar la maquinaria de delante.', dentro: '' },
];
export const ULTIMO = PASOS.length;

/** Estado del armario: ángulos de 0 a 1 de cada puerta, cajón (1 abierto, 2 fuera), giro, túnica, vela y la persona. */
export function armario(p, c = 0, juega = 0) {
  const e = {
    d1: s(0.08, 0.9, p), b1: s(1.05, 1.4, p) * (1 - s(2.0, 2.25, p)), cajon: s(2.3, 2.9, p) + s(6.25, 6.6, p), d23: s(3.08, 3.9, p),
    b2: s(4.08, 4.5, p) * (1 - s(5.0, 5.2, p)), giro: s(5.18, 5.58, p) * (1 - s(6.0, 6.25, p)), tunica: s(5.55, 5.75, p) * (1 - s(6.0, 6.1, p)), tronco: s(5.72, 5.95, p) * (1 - s(6.0, 6.1, p)),
    falsa: s(6.6, 6.95, p), vela: null, suya: s(6.75, 6.95, p),
  };
  // La vela: detrás de la puerta 1 en el paso 2, dentro del compartimento grande en el 5
  const v1 = s(1.25, 1.5, p) * (1 - s(1.95, 2.15, p)), v2 = s(4.35, 4.6, p) * (1 - s(4.95, 5.12, p));
  if (v1 > 0.01) e.vela = { x: X0 + PUERTA / 2, y: Y0 + CAJON + 4, z: Z0 - 1.6, luz: v1 };
  else if (v2 > 0.01) e.vela = { x: X0 + PUERTA * 2, y: Y0 + CAJON + 3.5, z: Z0 + 1.2, luz: v2 };
  // El cierre: túnica y giro primero, luego las puertas grandes, siempre antes que el cajón (Poe), y la puerta 1
  if (c > 0) { const k = (a, b) => 1 - s(a, b, c); e.tronco *= k(0, 0.12); e.tunica *= k(0.05, 0.18); e.giro *= k(0.1, 0.3); e.b2 *= k(0, 0.1); e.d23 *= k(0.3, 0.55); e.cajon *= k(0.55, 0.75); e.d1 *= k(0.75, 0.95); }
  // Dónde está: 0 detrás de las ruedas del 1, 1 echado en el compartimento grande; las piernas, detrás del cajón desde el paso 3
  e.echado = s(0.95, 1.12, p) * (1 - s(2.25, 2.45, p));
  e.piernas = s(2.1, 2.5, p);
  e.juega = juega;
  return e;
}

/** Las piezas que se tocan cuando el armario está abierto de verdad: qué hacen y a quién engañan. */
export const PARTES = {
  discos: 'Un disco de hierro cuelga bajo cada casilla. La pieza de arriba lleva un imán: cuando la levantan, el disco cae; cuando la posan, sube. Así veía la partida.',
  clavijas: 'Un tablero pequeño de clavijas. Aquí copiaba cada jugada antes de hacerla.',
  pantografo: 'El pantógrafo: lo que su mano hacía en el tablero pequeño, el brazo del Turco lo hacía en grande, arriba.',
  palanca: 'Una palanca abría y cerraba la mano del Turco para coger la pieza.',
  asiento: 'El asiento corría sobre unos carriles. Con él se apartaba de cada puerta que se abría.',
  falsa: 'Maquinaria de adorno. Desde delante parece llenar el armario; solo ocupa una franja.',
  vela: 'Su vela. El humo tenía una salida, pero no se sabe por dónde.',
  llave: 'La llave de la cuerda. Su eje no llega a ningún muelle: la cuerda solo hacía ruido.',
  persona: 'En 1809, seguramente Johann Allgaier. Nadie lo dejó escrito entonces.',
};
