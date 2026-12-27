// El recorrido: a qué velocidad pasa el mundo en cada segundo, y qué hay en cada metro. Sin three ni DOM.
// Se escribe en segundos (CLAVES) y de ahí salen los metros: sitio(t). El suelo del sillón es y = 0; el de fuera, base(s).
export const acota = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const suave = (a, b, x) => { const t = acota((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const azar = (n) => { let v = Math.imul((n | 0) + 1, 374761393) ^ 0x5bd1e995; v = Math.imul(v ^ (v >>> 13), 1274126177); v = Math.imul(v ^ (v >>> 15), 1103515245); return ((v ^ (v >>> 16)) >>> 0) / 4294967296; };

export const SONIDO = 340.3; // m/s a 15 °C. El suelo, a la altura de Valladolid, va a 347: algo más deprisa
// [segundo, m/s]. Entre claves, una curva que no se pasa de ninguna de las dos (PCHIP)
const CLAVES = [[0, 0], [4, 1.2], [9, 4.5], [14, 10], [18, 25], [22, 52], [28, 116], [33, 173], [38, 240], [43, 318], [46, 347], [49, 338], [54, 288], [57, 286], [61, 316], [65, 347], [70, 338], [74, 292], [78, 258], [82, 226], [86, 194], [90, 154], [95, 103], [101, 48], [107, 14], [113, 2.2], [116, 0]];
export const FIN = CLAVES.at(-1)[0], DT = 0.01;
const D = (() => { const n = CLAVES.length, h = [], m = [], d = new Array(n).fill(0); for (let i = 0; i < n - 1; i++) { h[i] = CLAVES[i + 1][0] - CLAVES[i][0]; m[i] = (CLAVES[i + 1][1] - CLAVES[i][1]) / h[i]; } for (let i = 1; i < n - 1; i++) if (m[i - 1] * m[i] > 0) { const a = 2 * h[i] + h[i - 1], b = h[i] + 2 * h[i - 1]; d[i] = (a + b) / (a / m[i - 1] + b / m[i]); } return d; })();
/** Velocidad prevista en el segundo t, en m/s. */
export function vel(t) { t = acota(t, 0, FIN); let i = 0; while (i < CLAVES.length - 2 && CLAVES[i + 1][0] < t) i++; const [a, p] = CLAVES[i], [b, q] = CLAVES[i + 1], h = b - a, u = (t - a) / h, w = u * u, z = w * u; return (2 * z - 3 * w + 1) * p + (z - 2 * w + u) * h * D[i] + (3 * w - 2 * z) * q + (z - w) * h * D[i + 1]; }
const S = (() => { const n = Math.round(FIN / DT), a = new Float64Array(n + 1); for (let i = 1; i <= n; i++) a[i] = a[i - 1] + (vel((i - 1) * DT) + vel(i * DT)) / 2 * DT; return a; })();
/** Metro por el que se va en el segundo t. */
export const sitio = (t) => { const x = acota(t, 0, FIN) / DT, i = Math.min(Math.floor(x), S.length - 2); return S[i] + (S[i + 1] - S[i]) * (x - i); };
export const LARGO = S.at(-1);
/** Metros repartidos por tiempo: hz veces por segundo entre los segundos a y b. */
export const cada = (a, b, hz) => { const r = []; for (let t = a; t <= b; t += 1 / hz) r.push(sitio(t)); return r; };

// ---- zonas: metro en que empieza cada una ----
const z = (t) => Math.round(sitio(t));
export const Z = { campo: z(22), cerro: z(28.5), costa: z(33.5), mar: z(36), barco: z(41), ny: z(50), canon: z(57), pacifico: z(64), fecha: z(67.5), muralla: z(71), samarcanda: z(76), estambul: z(81), roma: z(85), campo2: z(89), ciudad2: z(97.5) };
export const SITIOS = [[0, 'tu casa'], [2.6, 'vecinos'], [98, 'Valladolid'], [Z.campo, 'Castilla'], [Z.costa, 'Portugal'], [Z.mar, 'Atlántico'], [Z.ny, 'Nueva York'], [Z.canon, 'Utah'], [Z.pacifico, 'Pacífico'], [Z.fecha, 'mañana'], [Z.muralla, 'China'], [Z.samarcanda, 'Samarcanda'], [Z.estambul, 'Estambul'], [Z.roma, 'Roma'], [Z.campo2, 'Zaragoza'], [Z.ciudad2, 'Valladolid'], [LARGO - 54, 'vecinos'], [LARGO - 3, 'tu casa']];

// ---- suelo: suma de escalones suaves [desde, hasta, metros]. El sombreador del terreno se genera con esta misma lista ----
export const SUELO0 = -9;
export const SUELO = [[z(23), z(32), 6.5], [Z.ny + 50, Z.ny + 520, -4.5], [Z.canon - 20, Z.canon + 520, -13], [Z.pacifico - 700, Z.pacifico - 70, 17.5], [Z.muralla + 40, Z.muralla + 330, -6.5], [Z.samarcanda - 160, Z.samarcanda + 160, 4], [Z.estambul - 220, Z.estambul - 30, 2.5], [Z.roma + 20, Z.roma + 190, -3], [z(90), z(94), -3.5]];
export const COLINAS = [[Z.campo, Z.campo + 400, 55], [Z.costa - 200, Z.mar - 60, -55], [Z.muralla + 60, Z.muralla + 420, 210], [Z.samarcanda - 260, Z.samarcanda + 160, -175], [Z.estambul - 100, Z.estambul + 60, 45], [Z.roma - 80, Z.roma + 100, -40], [Z.campo2, Z.campo2 + 200, 20], [Z.ciudad2 - 250, Z.ciudad2 + 50, -60]];
const suma = (L, s, a = 0) => L.reduce((r, [p, q, d]) => r + d * suave(p, q, s), a);
export const base = (s) => suma(SUELO, s, SUELO0);
export const CERRO = { s: Z.cerro, ancho: 95, alto: 30, radio: 3.4 };

// ---- casas: módulos iguales de 5,6 m. El 0 es la tuya; se sale por el lado de los positivos y se vuelve por el de los negativos ----
export const HONDO = 5.6, MEDIO = 3, ALTO = 2.7, FRENTE = 2.6;
export const pared = (i) => FRENTE + HONDO * i; // metro de la pared que cierra el módulo i por delante
export const VECINOS = 9, GRANDES = [[14, 2], [16, 2]]; // las estancias grandes del edificio de enfrente: módulo y cuántos ocupa
export const PAREDES = [...Array(VECINOS + 1).keys()].map(pared).concat(pared(13), ...GRANDES.map(([i, n]) => pared(i + n - 1)), [...Array(VECINOS + 1).keys()].map((k) => LARGO + pared(k - VECINOS - 1))).sort((a, b) => a - b);

// ---- lo que se cruza por dentro ----
export const ARCOS_ROCA = [sitio(59), sitio(61.6)], TORRES_MURALLA = cada(72, 75.8, 1.6), PUENTE = [sitio(49.7), sitio(51)], IWAN = [sitio(77.6), sitio(79.6)], COLISEO = { s: sitio(87.1), a: 58, b: 46 };
export const PUERTAS = [...PUENTE, ...ARCOS_ROCA, Z.fecha, ...TORRES_MURALLA, ...IWAN, COLISEO.s - COLISEO.b, COLISEO.s + COLISEO.b].sort((a, b) => a - b);
export const TUNELES = [[Z.cerro - 82, Z.cerro + 82, 'cerro'], [Z.barco - 95, Z.barco + 95, 'barco']];
