// El recorrido: por dónde pasa el centro de la canica, de qué está hecha cada pieza y dónde está cada cosa. Sin three ni DOM.
// Todo va a escala 1:100: un metro de aquí es un centímetro de la casa. Se avanza siempre hacia -Z, y la vista no gira nunca.
export const acota = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), suave = (a, b, x) => { const t = acota((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const RADIO = 1.2, HUECO = 5, BRAZO = HUECO - RADIO, LABIO = 0.70; // la canica; el canal por dentro; de su eje al centro de la canica; medio ancho del canal, en radianes
export const ARRIBA = 280, MESA = 355, BALDA = 428, ENCIMERA = 86; // alturas: el suelo de arriba, el escritorio, la estantería y la encimera

/** Embudos: centro, radio por el que se entra, altura de ahí y de la boca, vueltas. */
export const EMBUDOS = [
  { x: -30, z: -376, R: 18, y: 356, boca: 343, vueltas: 2, a: 5 },
  { x: 36, z: -1340, R: 37, y: 121, boca: 95, vueltas: 3, a: 5.4 },
];
export const hondo = (E, r) => E.boca + (E.y - E.boca) * acota((r - E.a) / (E.R - E.a), 0, 1.3) ** 0.72;

// ---- puntos de control: x, y, z y, si cambia, de qué es la pieza ----
const P = []; const va = (x, y, z, tipo) => P.push([x, y, z, tipo]);
function embudo(E) { // se entra por la izquierda, hacia -Z, por encima del borde, y se cae a la pared ya girando a la derecha
  const n = Math.round(E.vueltas * 16), k = 3 / (2 + Math.cos(Math.PI / 8)), paso = E.R * Math.PI / 8, x = E.x - E.R * k;
  va(x, E.y + 5.0, E.z + paso + 32); va(x, E.y + 4.7, E.z + paso + 22); va(x, E.y + 4.3, E.z + paso + 12, 'embudo'); va(x, E.y + 2.9, E.z + paso);
  for (let i = 0; i <= n; i++) { const f = i / n, r = E.R + (E.a - E.R) * f ** 0.85, a = i * Math.PI / 8; va(E.x - r * k * Math.cos(a), hondo(E, r) + ([0.9, 0.15][i] ?? 0), E.z - r * k * Math.sin(a)); }
  va(E.x - 4.6, E.boca - 2.2, E.z - 3.6, 'cano'); va(E.x - 3, E.boca - 5.8, E.z - 7.8); va(E.x - 1.2, E.boca - 9.6, E.z - 13); va(E.x, E.boca - 12, E.z - 20);
}
// el dormitorio
va(0, 430.2, 32); va(0, 430.2, 24, 'madera'); va(0, 430.2, 16); va(0, 430.1, 8); va(0, 429.8, 0); va(0, 427.5, -10); va(1, 420, -26); va(3, 409, -46); va(7, 396, -70); va(12, 384, -94); va(17, 375, -120); va(20, 369.5, -148);
va(17, 367.6, -174, 'carton'); va(10, 366.6, -200); va(1, 365.8, -226, 'plastico'); va(-5, 364.6, -250); va(-17, 363.4, -274); va(-31, 362.4, -298); va(-43, 361.6, -320);
embudo(EMBUDOS[0]);
va(-31, 328.6, -412, 'plastico'); va(-34, 323.6, -432); va(-34, 318, -452); va(-29, 312.6, -474); va(-20, 307.6, -498); va(-10, 303, -523); va(-3, 299, -548); va(0, 295.4, -574); va(0, 292.8, -600); va(0, 290.4, -626);
// la escalera, que es un xilófono
va(0, 287, -650, 'xilofono'); va(0, 280, -674); va(1, 270, -700); va(5, 257, -728); va(11, 243, -757); va(15, 229, -786); va(14, 214.5, -815); va(8, 200.5, -844); va(0, 187, -873); va(-7, 174, -902); va(-9, 162, -931); va(-6, 151.5, -960); va(-2, 143.6, -988); va(0, 139.5, -1014); va(0, 138.6, -1034);
// el salto, por el pasaplatos
va(0, 137, -1052, 'aire'); va(0, 133.4, -1070); va(0, 128.4, -1088); va(0, 122.8, -1108); va(0, 118.6, -1130, 'metal'); va(3, 116.8, -1152); va(8, 117.4, -1175); va(11, 119, -1200); va(9, 121, -1224); va(4, 123, -1248); va(0, 125, -1270);
embudo(EMBUDOS[1]);
va(35, 77, -1378, 'manguera'); va(32, 70, -1396); va(28, 61, -1418); va(23, 50.6, -1442); va(18, 40, -1466); va(11, 29.6, -1496); va(3, 20.4, -1527); va(-4, 14.2, -1552); va(-8, 10, -1577); va(-5, 7.2, -1604, 'madera'); va(0, 5, -1632); va(2, 3.4, -1660); va(1, 2.4, -1686);
// la alfombra y debajo del sofá
for (let z = -1710; z > -1880; z -= 24) va(0, 1.9, z, z === -1710 ? 'alfombra' : undefined);

// ---- la curva (B-spline cúbica: sin tirones), medida en metros ----
const PASO = 0.5, N = 40; const crudo = [], marcas = [];
for (let i = 0; i + 3 < P.length; i++) { if (P[i + 1][3]) marcas.push([crudo.length, P[i + 1][3]]); for (let j = 0; j < N; j++) { const t = j / N, a = (1 - t) ** 3 / 6, b = (3 * t ** 3 - 6 * t * t + 4) / 6, c = (-3 * t ** 3 + 3 * t * t + 3 * t + 1) / 6, d = t ** 3 / 6; crudo.push([0, 1, 2].map((k) => a * P[i][k] + b * P[i + 1][k] + c * P[i + 2][k] + d * P[i + 3][k])); } }
const largos = [0]; for (let i = 1; i < crudo.length; i++) largos.push(largos[i - 1] + Math.hypot(...[0, 1, 2].map((k) => crudo[i][k] - crudo[i - 1][k])));
export const LARGO = Math.floor(largos.at(-1)) - 1, M = Math.floor(LARGO / PASO) + 2;
const T = { x: new Float64Array(M), y: new Float64Array(M), z: new Float64Array(M), tx: new Float64Array(M), ty: new Float64Array(M), tz: new Float64Array(M), kh: new Float64Array(M), kv: new Float64Array(M), rumbo: new Float64Array(M), ladeo: new Float64Array(M), ref: new Float64Array(M) };
{ let j = 0; for (let i = 0; i < M; i++) { const s = i * PASO; while (j < largos.length - 2 && largos[j + 1] < s) j++; const f = (s - largos[j]) / (largos[j + 1] - largos[j]); ['x', 'y', 'z'].forEach((e, k) => { T[e][i] = crudo[j][k] + (crudo[j + 1][k] - crudo[j][k]) * f; }); } }
for (let i = 0; i < M; i++) { const a = Math.max(0, i - 1), b = Math.min(M - 1, i + 1), d = [T.x[b] - T.x[a], T.y[b] - T.y[a], T.z[b] - T.z[a]], l = Math.hypot(...d); T.tx[i] = d[0] / l; T.ty[i] = d[1] / l; T.tz[i] = d[2] / l; }
for (let i = 0; i < M; i++) { let r = Math.atan2(T.tx[i], -T.tz[i]); if (i) { while (r - T.rumbo[i - 1] > Math.PI) r -= 2 * Math.PI; while (r - T.rumbo[i - 1] < -Math.PI) r += 2 * Math.PI; } T.rumbo[i] = r; } // 0 es -Z; positivo, a la derecha
for (let i = 0; i < M; i++) { const a = Math.max(0, i - 3), b = Math.min(M - 1, i + 3), h = (b - a) * PASO; T.kh[i] = (T.rumbo[b] - T.rumbo[a]) / h; T.kv[i] = (Math.asin(T.ty[b]) - Math.asin(T.ty[a])) / h; }
/** Un dato de la tabla en el metro s. */
export function en(k, s) { const f = acota(s / PASO, 0, M - 1.001), i = Math.floor(f), t = T[k]; return t[i] + (t[i + 1] - t[i]) * (f - i); }

export const PIEZAS = marcas.map(([i, tipo], n) => ({ tipo, s0: largos[i], s1: n + 1 < marcas.length ? largos[marcas[n + 1][0]] : LARGO }));
export const pieza = (s) => { let i = PIEZAS.length - 1; while (i > 0 && PIEZAS[i].s0 > s) i--; return PIEZAS[i]; };
/** El metro del recorrido en que se pasa por esa z (la última vez, o la primera). */
export const enZ = (z, primera = true) => { if (primera) { for (let i = 0; i < M; i++) if (T.z[i] <= z) return i * PASO; } else for (let i = M - 1; i >= 0; i--) if (T.z[i] >= z) return i * PASO; return LARGO; };
const primera = (t) => PIEZAS.find((p) => p.tipo === t), SALE = 12;
export const META = { sale: SALE, llega: enZ(-1846), aire: primera('aire'), xilo: primera('xilofono') };

// ---- la física de ir hacia delante ----
export const G = 9.8, FRENA = 0.0021; // gravedad; rozamiento con el cuadrado de la velocidad
const RUEDA = { madera: 0.05, carton: 0.12, plastico: 0.03, embudo: 0, cano: 0, xilofono: 0.05, aire: 0, metal: 0.02, manguera: 0.03, alfombra: 0.35 };
export function empuje(s, v) {
  const q = pieza(s); let a = -G * en('ty', s) - RUEDA[q.tipo] - (q.tipo === 'aire' ? 0 : FRENA * v * v);
  if (q.tipo === 'embudo' || q.tipo === 'cano') { const t = q.tipo === 'cano' ? 13 : acota(Math.sqrt(13 / Math.max(0.02, Math.hypot(en('kh', s), en('kv', s)))), 5.5, 17); if (v > t) a -= (v * v - t * t) * 0.075; }
  if (v < 5 && s < META.llega - 12) a = Math.max(a, 2.4); // nadie se queda parado
  return a;
}
/** Velocidad máxima para llegar parado al final. */
export const llegando = (s) => Math.sqrt(2 * 2.6 * Math.max(0, META.llega - s));
{ let v = 3, s = SALE; T.ref.fill(3); while (s < META.llega - 0.05) { v = Math.max(0.3, Math.min(v + empuje(s, v) / 120, llegando(s) + 0.05)); s += v / 120; T.ref[Math.min(M - 1, Math.ceil(s / PASO))] = v; } } // a qué velocidad se pasa por cada sitio
for (let i = 1; i < M; i++) if (T.ref[i] === 3 && i > SALE / PASO + 3) T.ref[i] = T.ref[i - 1];
{ const b = new Float64Array(M), n = 24; for (let i = 0; i < M; i++) b[i] = pieza(i * PASO).tipo === 'embudo' ? 0 : -acota(Math.atan(T.ref[i] ** 2 * T.kh[i] / G) * 0.7, -0.42, 0.42); for (let i = 0; i < M; i++) { let q = 0, w = 0; for (let j = -n; j <= n; j++) { const k = acota(i + j, 0, M - 1), p = 1 + Math.cos(j / n * Math.PI); q += b[k] * p; w += p; } T.ladeo[i] = q / w; } } // cuánto se peralta el canal

/** Una coordenada en el metro s, con la curva entera: a trozos rectos se notarían las esquinas. */
export function lugar(e, s) { const f = acota(s / PASO, 0, M - 1.001), i = Math.floor(f), t = f - i, a = T[e], b = T['t' + e], u = t * t, w = u * t; return a[i] * (2 * w - 3 * u + 1) + b[i] * PASO * (w - 2 * u + t) + a[i + 1] * (3 * u - 2 * w) + b[i + 1] * PASO * (w - u); }
/** Dónde está el centro de la canica en el metro s, subida a psi radianes por el lado. */
export function punto(s, psi = 0, o = {}) { const r = en('rumbo', s), k = BRAZO * Math.sin(psi); o.x = lugar('x', s) + Math.cos(r) * k; o.y = lugar('y', s) + BRAZO * (1 - Math.cos(psi)); o.z = lugar('z', s) + Math.sin(r) * k; o.rumbo = r; return o; }

/** De 0 a 1: cuánto se ha bajado del embudo en el que se está. */
export const hondura = (s) => { const q = pieza(s); return q.tipo === 'embudo' ? acota((s - q.s0) / (q.s1 - q.s0)) : q.tipo === 'cano' ? 1 : 0; };

// ---- lo que hay por el camino ----
const de = (t, n = 0) => PIEZAS.filter((p) => p.tipo === t)[n].s0;
export const LUGARES = [[0, 'la estantería'], [enZ(-140), 'el escritorio'], [de('embudo'), 'el embudo'], [de('plastico', 1), 'el cuarto'], [META.xilo.s0, 'la escalera'], [META.aire.s0, '¡salto!'], [META.aire.s1, 'la cocina'], [de('embudo', 1), 'el embudo'], [de('manguera'), 'la manguera'], [de('madera', 1), 'el salón'], [enZ(-1790), 'bajo el sofá']];
/** Himno a la alegría, de Beethoven: una lámina por nota. */
const HIMNO = [4, 4, 5, 7, 7, 5, 4, 2, 0, 0, 2, 4, 4, 2, 2, 4, 4, 5, 7, 7, 5, 4, 2, 0, 0, 2, 4, 2, 0, 0], COMPAS = [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1.5, 0.5, 2, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1.5, 0.5, 2];
export const LAMINAS = (() => { const t = COMPAS.reduce((a, b) => a + b, 0), a = META.xilo.s0 + 14, b = META.xilo.s1 - 22; let k = 0; return HIMNO.map((n, i) => { const s = a + (b - a) * k / t; k += COMPAS[i]; return { s, n }; }); })();
/** Canicas pegadas con plastilina a los lados: hay que subirse para soltarlas. */
export const CANICAS = [[-20, 1], [-44, -1], [-74, 1], [-104, -1], [-162, 1], [-238, 1], [-262, -1], [-290, 1], [-440, 1], [-474, -1], [-520, 1], [-556, -1], [-588, 1], [-690, -1], [-745, 1], [-800, -1], [-856, 1], [-915, -1], [-965, 1], [-1150, -1], [-1186, 1], [-1226, -1], [-1262, 1], [-1400, 1], [-1436, -1], [-1476, 1], [-1516, -1], [-1560, 1], [-1622, -1], [-1664, 1]].map(([z, lado], i) => { const s = enZ(z, z < -1330 || (z < -400 && z > -1100)); return { s, psi: en('ladeo', s) + lado * 0.52, lado, i }; });
