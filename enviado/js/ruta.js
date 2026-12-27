// El recorrido: a qué velocidad se va en cada segundo, por dónde tuerce, dónde se bifurca y qué se cruza. Sin three ni DOM.
// Se escribe en segundos (CLAVES, GIROS, CRUCES) y de ahí salen los metros: sitio(t). El asiento es (0, 0); eje(s) dice dónde está en el mundo.
export const acota = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const suave = (a, b, x) => { const t = acota((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const azar = (n) => { let v = Math.imul((n | 0) + 1, 374761393) ^ 0x5bd1e995; v = Math.imul(v ^ (v >>> 13), 1274126177); v = Math.imul(v ^ (v >>> 15), 1103515245); return ((v ^ (v >>> 16)) >>> 0) / 4294967296; };

// [segundo, m/s]. Entre claves, una curva que no se pasa de ninguna de las dos (PCHIP)
const CLAVES = [[0, 0], [0.5, 5], [1.8, 28], [3.2, 40], [8, 46], [13, 52], [16.5, 72], [19, 92], [23, 98], [27, 128], [30, 185], [34, 215], [38.5, 215], [41, 150], [44, 84], [50, 80], [52.5, 105], [56, 170], [61, 200], [64, 252], [67.4, 330], [69, 330], [71, 252], [73, 156], [75, 66], [76.4, 20], [77.5, 0]];
export const FIN = CLAVES.at(-1)[0], DT = 0.01;
const D = (() => { const n = CLAVES.length, h = [], m = [], d = new Array(n).fill(0); for (let i = 0; i < n - 1; i++) { h[i] = CLAVES[i + 1][0] - CLAVES[i][0]; m[i] = (CLAVES[i + 1][1] - CLAVES[i][1]) / h[i]; } for (let i = 1; i < n - 1; i++) if (m[i - 1] * m[i] > 0) { const a = 2 * h[i] + h[i - 1], b = h[i] + 2 * h[i - 1]; d[i] = (a + b) / (a / m[i - 1] + b / m[i]); } return d; })();
/** Velocidad prevista en el segundo t, en m/s. */
export function vel(t) { t = acota(t, 0, FIN); let i = 0; while (i < CLAVES.length - 2 && CLAVES[i + 1][0] < t) i++; const [a, p] = CLAVES[i], [b, q] = CLAVES[i + 1], h = b - a, u = (t - a) / h, w = u * u, z = w * u; return (2 * z - 3 * w + 1) * p + (z - 2 * w + u) * h * D[i] + (3 * w - 2 * z) * q + (z - w) * h * D[i + 1]; }
const S = (() => { const n = Math.round(FIN / DT), a = new Float64Array(n + 1); for (let i = 1; i <= n; i++) a[i] = a[i - 1] + (vel((i - 1) * DT) + vel(i * DT)) / 2 * DT; return a; })();
/** Metro por el que se va en el segundo t. */
export const sitio = (t) => { const x = acota(t, 0, FIN) / DT, i = Math.min(Math.floor(x), S.length - 2); return S[i] + (S[i + 1] - S[i]) * (x - i); };
export const LARGO = S.at(-1);
/** El segundo en que se pasa por el metro s. */
export const hora = (s) => { let a = 0, b = S.length - 1; if (s <= 0) return 0; if (s >= LARGO) return FIN; while (b - a > 1) { const m = (a + b) >> 1; S[m] <= s ? a = m : b = m; } return (a + (s - S[a]) / (S[b] - S[a])) * DT; };
/** Metros repartidos por tiempo: hz veces por segundo entre los segundos a y b. */
export const cada = (a, b, hz) => { const r = []; for (let t = a; t <= b; t += 1 / hz) r.push(sitio(t)); return r; };

// ---- zonas ----
const z = (t) => Math.round(sitio(t));
export const TZ = { circuito: 1.2, aire: 16.5, fibra: 27, mar: 41.6, datos: 54, espacio: 64, casa: 72.6 };
export const Z = Object.fromEntries(Object.entries(TZ).map(([k, t]) => [k, z(t)]));
export const SITIOS = [[0, 'pantalla'], [Z.circuito, 'circuitos'], [Z.aire, 'aire'], [Z.fibra, 'fibra óptica'], [Z.mar, 'fondo del mar'], [Z.datos, 'centro de datos'], [Z.espacio, 'satélite'], [Z.casa, 'otro móvil']];
// Velocidad de la señal, en km/s, y milisegundos de verdad que se llevan al llegar a cada segundo del viaje (la cuenta, en el README)
const SENAL = [[0, 150000], [TZ.aire, 300000], [TZ.fibra, 200000], [TZ.espacio, 300000], [TZ.casa + 2.2, 150000]];
const REAL = [[0, 0], [TZ.aire, 8], [TZ.fibra, 19], [TZ.mar, 22], [TZ.datos, 55], [TZ.espacio, 57], [TZ.casa, 84], [FIN, 92]];
export const senal = (t) => SENAL.findLast(([a]) => a <= t)[1];
export const real = (t) => { let i = 0; while (i < REAL.length - 2 && REAL[i + 1][0] < t) i++; const [a, p] = REAL[i], [b, q] = REAL[i + 1]; return p + (q - p) * acota((t - a) / (b - a)); };

// ---- giros: desplazamientos con las esquinas redondeadas. Entre curva y curva se va recto, en diagonal ----
const K = 0.4; // parte del giro que se lleva cada esquina
export const rampa = (u) => { u = acota(u); const v = 1 / (1 - K); return u < K ? v * u * u / (2 * K) : u > 1 - K ? 1 - v * (1 - u) ** 2 / (2 * K) : v * (u - K / 2); };
// [desde, hasta, metros a la derecha, metros hacia arriba]
const GIROS = [[1.0, 3.0, 0, -16], [4.0, 5.9, 15, 0], [6.4, 8.4, -17, 0], [13.6, 15.4, 14, 0], [16.3, 20.4, 0, 62], [18.5, 21.5, -26, 0], [23.0, 27.2, 14, -50],
  [29.5, 32.5, 24, 0], [33, 36, -30, 12], [36.8, 39.6, 20, -16], [41.5, 44.5, 0, -14], [54.6, 56.4, 14, 6], [62.3, 66.4, 0, 86], [66.5, 69.1, 22, 0], [69.4, 73.6, -20, -84]];
// En cada cruce el camino se parte en dos, se separa `ancho` metros a cada lado y se vuelve a juntar. Se elige con el cuerpo hasta `a`.
export const CRUCES = [
  { id: 'circuito', a: 9.0, b: 13.4, abre: 1.7, ancho: 13, lados: ['batería', 'galería'] },
  { id: 'mar', a: 45.4, b: 52.4, abre: 2.0, ancho: 20, lados: ['ballenas', 'naufragio'] },
  { id: 'datos', a: 57.2, b: 62.0, abre: 1.8, ancho: 17, lados: ['urgente', 'luego lo leo'] },
].map((c) => ({ ...c, s0: sitio(c.a), s1: sitio(c.b), p0: sitio(c.a + c.abre), p1: sitio(c.b - c.abre), aviso: c.a - 3.2 }));
/** Metros que se separa cada rama del centro, en el metro s. */
export const separa = (c, s) => { const t = hora(s); return c.ancho * rampa((t - c.a) / c.abre) * (1 - rampa((t - c.b + c.abre) / c.abre)); };
/** El camino sin contar las ramas. */
export function centro(s) { const t = hora(s); let x = 0, y = 0; for (const [a, b, dx, dy] of GIROS) { const r = rampa((t - a) / (b - a)); x += r * dx; y += r * dy; } return { x, y }; }
/** El camino por las ramas elegidas: -1 izquierda, 1 derecha, 0 sin elegir. */
export function eje(s, ramas = [0, 0, 0]) { const p = centro(s); CRUCES.forEach((c, i) => { if (ramas[i] && s > c.s0 && s < c.s1) p.x += ramas[i] * separa(c, s); }); return p; }

// ---- lo grande que se cruza, por tiempo: nunca más de tres por segundo ----
export const ALTURA_MOVIL = -16; // la placa del móvil, a esta altura; se va a ras
export const PORTICOS = [...cada(3.6, 8.2, 0.9), ...cada(13.9, 15.9, 1)]; // arcos de los circuitos
export const RAMA = { bateria: cada(10.4, 12.4, 1.3), galeria: cada(10.4, 12.4, 1) };
export const ONDAS = cada(19.6, 26, 1.1);
export const COMPUERTAS = [...cada(54.9, 56.8, 1.6), ...cada(58.6, 61, 1.6), ...cada(62.2, 63.2, 1.6)];
export const SUBIDA = cada(63.9, 66.2, 1.6); // aros de luz desde el centro de datos hasta el cielo
export const SATELITES = [sitio(67.1), sitio(69.2)];
export const REJILLAS = [sitio(75.0), sitio(75.6), sitio(76.2)];
export const MUROS = [sitio(16.5), Z.fibra, Z.datos, sitio(73.9)]; // paso de un sitio a otro
export const PUERTAS = [...PORTICOS, ...ONDAS, ...COMPUERTAS, ...SUBIDA, ...SATELITES, ...REJILLAS, ...MUROS].sort((a, b) => a - b);

// ---- mensajes que se pueden leer: [segundo en que pasan a tu lado, x, y, m/s a los que los adelantas (negativo: te adelantan), qué, alto] ----
// x, y: metros desde tu asiento. `que` es una clave de TEXTOS (js/pintura.js).
export const MENSAJES = [
  [4.6, -3.4, 1.6, 7, 'voy', 1.0], [5.6, 3.6, 2.0, 8, 'quien', 1.0], [6.7, -3.6, 2.2, 7, 'jaja', 1.0], [7.9, 3.2, 1.3, 6, 'jajano', 1.0], [9.0, -4.2, 3.0, 9, 'pan', 1.0], [13.0, 3.4, 2.7, 7, 'visto', 0.9], [14.4, 3.5, 1.7, 7, 'emoji', 1.0], [15.5, -3.5, 2.2, 8, 'prisa', 1.0],
  [18.6, 4.2, 2.6, 8, 'oyes', 1.1], [20.2, -4.2, 1.8, 8, 'fatal', 1.1], [21.9, 4.4, 1.4, 8, 'tunel', 1.1], [23.6, -4.0, 2.8, 8, 'ahora', 1.1], [25.2, 4.0, 2.4, 9, 'vuelo', 1.1],
  [28.6, -3.4, 2.6, 8, 'gato1', 2.3], [29.8, 3.5, 1.2, 13, 'yallego', 1.15], [31.0, -3.6, 0.4, 7, 'equivoco', 1.0], [32.0, 3.6, 2.6, 8, 'gato2', 2.3], [33.6, -3.3, 2.4, 6, 'borra', 1.0],
  [38.1, 3.6, 2.7, 7, 'gato3', 2.3], [39.3, -3.6, 1.2, 7, 'perdona', 1.0], [40.2, 3.6, 2.4, 7, 'escribiendo', 1.0], [41.3, -3.4, 1.6, 8, 'manana', 1.0],
  [44.0, -3.2, 2.5, 6, 'cobertura', 1.0], [46.0, 3.3, 2.6, 6, 'playa', 1.0], [50.4, -3.2, 0.6, 6, 'glub', 1.0], [53.0, 3.4, 2.4, 8, 'gato4', 2.2],
  [55.6, -3.8, 1.6, 8, 'segun', 1.0], [57.0, 3.8, 2.4, 9, 'adjunto', 1.0], [62.9, -3.6, 2.0, 8, 'clasificado', 1.0],
  [65.6, 4.0, 1.8, 9, 'vistas', 1.1], [68.2, -4.2, 2.4, 9, 'japon', 1.1], [70.2, 4.2, 1.4, 9, 'yase', 1.1], [72.2, -3.8, 2.2, 9, 'casi', 1.0],
];
// los que sólo salen por una rama: [cruce, lado, ...lo mismo]
export const DE_RAMA = [
  [0, -1, 10.7, -3.4, 2.2, 7, 'bateria1', 1.0], [0, -1, 11.6, 3.4, 1.4, 7, 'bateria2', 1.0], [0, 1, 10.7, 3.4, 2.4, 7, 'foto1', 1.0], [0, 1, 11.9, -3.6, 1.6, 7, 'foto2', 1.0],
  [1, -1, 48.4, 3.3, 2.4, 6, 'cante', 1.0], [1, 1, 48.4, -3.3, 2.4, 6, 'tesoro', 1.0],
  [2, -1, 58.9, -3.6, 2.0, 7, 'contesta', 1.0], [2, -1, 59.6, 3.6, 2.6, 7, 'contestaa', 1.1], [2, -1, 60.3, -3.6, 1.2, 7, 'interroga', 1.2], [2, -1, 61.1, 3.6, 1.8, 7, 'pizza', 1.0],
  [2, 1, 58.9, -3.6, 2.0, 7, 'feliz', 1.0], [2, 1, 59.7, 3.6, 2.6, 7, 'cenas', 1.0], [2, 1, 60.5, -3.6, 1.2, 7, 'vivo', 1.0], [2, 1, 61.3, 3.6, 1.8, 7, 'enhorabuena', 1.0],
];
export const AUDIO = { a: 34.0, b: 38.4, largo: 62, x: -4.4, y: 1.4, alto: 3.4 }; // el audio de siete minutos: segundo en que llega su morro y en que se va su cola
export const CADENA = { t: 36.2, fin: 41.2, paso: 0.8, copias: 32 }; // se dobla cada `paso` segundos
export const HABLAR = { t: 32.8, v: 13, desde: 30.0 }; // «tenemos que hablar»: viene de frente y se aparta todo el mundo
/** Lo que te apartas tú solo para no chocar con él. */
export const esquiva = (t) => 2.7 * suave(HABLAR.t - 1.9, HABLAR.t - 0.4, t) * (1 - suave(HABLAR.t + 0.4, HABLAR.t + 1.9, t));
