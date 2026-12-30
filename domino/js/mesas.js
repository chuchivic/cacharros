// Las mesas. Medidas en centímetros; hacia delante es -z. giro: hacia dónde mira la fila (PI, hacia el fondo).
// zona: donde se puede plantar y lo que enseña la cámara. cosas: lo que hay encima. campanas: lo que hay que hacer sonar.
const PI = Math.PI;
export const MESAS = [
  { nombre: 'La curva', idea: 'Sigue la fila hasta la campana.', fichas: 20, mesa: [-32, 32, -38, 36], zona: [-17, 17, -24, 24], fila: { x: -8, z: 20, giro: PI, n: 6 },
    cosas: [{ q: 'taza', x: -7, z: -5, r: 4.4, alto: 8.4 }], campanas: [{ x: 9, z: -18 }] },
  { nombre: 'El salto', idea: 'Sube a los libros y salta por lo estrecho.', fichas: 30, mesa: [-34, 34, -40, 36], zona: [-17, 17, -25, 25], fila: { x: -10, z: 23.5, giro: PI, n: 4 },
    cosas: [{ q: 'libro', x: 0, z: 6, ancho: 31, fondo: 18, alto: 1.3, giro: 0, color: '#1f5a5c' }, { q: 'libro', x: .5, z: 3.5, ancho: 29, fondo: 12.6, y: 1.3, alto: 1.3, giro: 0, color: '#a63a22' }, { q: 'libro', x: 0, z: -15, ancho: 30, fondo: 15, alto: 2.6, giro: -.2, color: '#27406e' }], campanas: [{ x: -9, z: -13 }] },
  { nombre: 'Dos campanas', idea: 'Dos campanas y un solo toque: saca una rama.', fichas: 30, mesa: [-32, 32, -38, 36], zona: [-17, 17, -24, 24], fila: { x: 0, z: 21.5, giro: PI, n: 5 },
    cosas: [{ q: 'lapices', x: 0, z: -9, r: 3.6, alto: 8 }], campanas: [{ x: -11, z: -18 }, { x: 11, z: -18 }] },
  { nombre: 'La grande', idea: 'Llega a la primera grande. Lo demás viene solo.', fichas: 16, mesa: [-105, 117, -520, 34], zona: [-17, 17, -14, 25], fila: { x: -9, z: 21, giro: PI, n: 5 }, lado: .75,
    cosas: [{ q: 'taza', x: -9, z: -3, r: 4.4, alto: 8.4 }], crece: { x: 6, z: -9, giro: PI, n: 9 }, campanas: [{ x: 45, tras: .9, k: 8 }] },
  { nombre: 'Mesa libre', idea: 'Seiscientas fichas y ninguna campana.', libre: true, fichas: 600, mesa: [-36, 36, -52, 50], zona: [-27, 27, -40, 40], fila: { x: 0, z: 36, giro: PI, n: 6 }, cosas: [], campanas: [] }
];
