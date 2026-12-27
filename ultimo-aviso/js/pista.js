// El trazado. Se escribe como un guion en segundos (cuánto dura cada tramo, a qué velocidad y con qué pendiente acaba) y de ahí
// salen los metros. Todo lo demás se coloca por s, metros recorridos desde el mostrador. Se avanza siempre hacia -Z y nunca se
// gira: las curvas son desplazamientos laterales. Sin three ni DOM, para poder medir el viaje desde Node.

export const PASO = 0.1, G_AIRE = 8, SALIDA = 14; // m entre muestras; gravedad de los saltos; hora (s) a la que la cinta te lleva
const RAD = Math.PI / 180, KMH = 1 / 3.6, V0 = 0.35;

// e: escena · dura: segundos «a tope» · v: km/h al acabar · a: grados de bajada al acabar. Los saltos salen de su parábola.
const TRAMOS = [
  { e: 'boca', dura: 4, v: 30, a: 0 },
  { e: 'rayos', dura: 6, v: 45, a: 0 },
  { e: 'tobogan', dura: 2.4, v: 60, a: 35 },
  { e: 'tobogan', dura: 4.4, v: 130, a: 35 },
  { e: 'tobogan', dura: 3.2, v: 160, a: 6 },
  { e: 'catedral', dura: 4, v: 200, a: 2 },
  { e: 'catedral', dura: 3.2, v: 200, a: 7 },
  { e: 'catedral', dura: 3.4, v: 200, a: 2 },
  { e: 'catedral', dura: 3.4, v: 200, a: -9 },
  { e: 'salto', aire: true, a: 23 },
  { e: 'clasificador', dura: 3, v: 200, a: 3 },
  { e: 'clasificador', dura: 5, v: 200, a: 2 },
  { e: 'trampilla', dura: 2.6, v: 200, a: -15 },
  { e: 'trampilla', aire: true, a: 22 },
  { e: 'pista', dura: 3.2, v: 255, a: 0 },
  { e: 'pista', dura: 1.4, v: 270, a: 0 },
  { e: 'pista', dura: 1.2, v: 270, a: 0 },
  { e: 'pista', dura: 14, v: 9, a: 0 },
  { e: 'puerta', dura: 1.6, v: 9, a: -20 },
  { e: 'puerta', dura: 4, v: 9, a: -20 },
  { e: 'puerta', dura: 1.6, v: 7, a: 0 },
  { e: 'puerta', dura: 3.4, v: 0, a: 0 },
];

export const acota = (x, a, b) => Math.min(b, Math.max(a, x));
export const suave = (a, b, x) => { const t = acota((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
/** Más suave todavía: arranca y acaba sin aceleración. */
export const seda = (a, b, x) => { const t = acota((x - a) / (b - a), 0, 1); return t * t * t * (t * (6 * t - 15) + 10); };
/** De 0 a 1 con aceleración casi constante: sube, se mantiene y baja, sin picos. */
const parejo = (u, m = 0.22) => { const p = 1 / (1 - m); return u < m ? p * u * u / (2 * m) : u < 1 - m ? p * (u - m / 2) : 1 - p * (1 - u) ** 2 / (2 * m); };
export const azar = (i) => { let x = Math.imul(i ^ 0x9e3779b9, 0x85ebca6b); x ^= x >>> 13; x = Math.imul(x, 0xc2b2ae35); return ((x ^ (x >>> 16)) >>> 0) / 4294967296; };

function construye() {
  const ang = [0], vel = [V0], hora = [SALIDA], cual = [0], marcas = [], H = 1 / 4000;
  let t = SALIDA, s = 0, a = 0, v = V0, sig = PASO;
  TRAMOS.forEach((T, k) => {
    const t0 = t, s0 = s, aa = a, va = v, a1 = T.a * RAD, vx = va * Math.cos(aa), vy = va * Math.sin(aa);
    const dura = T.aire ? (vx * Math.tan(a1) - vy) / G_AIRE : T.dura, n = Math.round(dura / H), h = dura / n;
    for (let i = 1; i <= n; i++) {
      const u = i / n;
      if (T.aire) { const w = vy + G_AIRE * dura * u; a = Math.atan2(w, vx); v = Math.hypot(vx, w); }
      else { a = aa + (a1 - aa) * u * u * (3 - 2 * u); v = va + (T.v * KMH - va) * parejo(u); }
      s += v * h; t += h;
      while (s >= sig) { ang.push(a); vel.push(v); hora.push(t); cual.push(k); sig += PASO; }
    }
    marcas.push({ e: T.e, aire: !!T.aire, dura, s0, s1: s, t0, t1: t });
  });
  const N = ang.length, y = new Float64Array(N), d = new Float64Array(N);
  for (let i = 1; i < N; i++) { const m = (ang[i] + ang[i - 1]) / 2; y[i] = y[i - 1] - Math.sin(m) * PASO; d[i] = d[i - 1] + Math.cos(m) * PASO; }
  const llano = marcas.filter((m) => m.e === 'pista').at(-1), fondo = y[Math.floor(llano.s0 / PASO)];
  for (let i = 0; i < N; i++) y[i] -= fondo; // el asfalto queda en y = 0
  return { N, y, d, ang: Float64Array.from(ang), vel: Float64Array.from(vel), hora: Float64Array.from(hora), cual: Uint8Array.from(cual), marcas, largo: (N - 1) * PASO };
}
export const PISTA = construye();

const lee = (A, s) => { const q = acota(s / PASO, 0, PISTA.N - 1.000001), i = Math.floor(q); return A[i] + (A[i + 1] - A[i]) * (q - i); };
const busca = (A, x, signo = 1) => { let a = 0, b = PISTA.N - 1; while (b - a > 1) { const m = (a + b) >> 1; if (A[m] * signo < x * signo) a = m; else b = m; } return a * PASO; };
/** Velocidad prevista (m/s) y hora prevista (s) en el metro s, yendo «a tope» y sin tropiezos. */
export const velocidad = (s) => lee(PISTA.vel, s), hora = (s) => lee(PISTA.hora, s);
/** El metro que toca a una hora, y el que queda a una distancia d = -z. */
export const enT = (t) => busca(PISTA.hora, t), enD = (d) => busca(PISTA.d, d);

/** Cada escena, de dónde a dónde. */
export const ESCENAS = {}; for (const m of PISTA.marcas) { const E = ESCENAS[m.e] ??= { s0: m.s0, t0: m.t0 }; E.s1 = m.s1; E.t1 = m.t1; }
export const SALTOS = PISTA.marcas.filter((m) => m.aire).map(({ s0, s1, dura }) => ({ s0, s1, dura }));
const tras = (e, seg) => ESCENAS[e].t0 + seg, sitio = (e, seg) => enT(tras(e, seg));

// ---- a los lados: desplazamientos [escena, desde, hasta (s), metros] y media anchura de la cinta [escena, segundo, metros] ----
const DERIVA = [['tobogan', 4.5, 9, -6], ['catedral', 0.6, 5, 13], ['catedral', 5.2, 10, -19], ['catedral', 10.2, 13.6, 7], ['clasificador', 1, 5.5, 11], ['clasificador', 5.6, 9.4, -7]].map(([e, a, b, x]) => [tras(e, a), tras(e, b), x]);
const ANCHO = [['boca', 0, 0.75], ['tobogan', 3.2, 0.75], ['tobogan', 6.5, 3], ['catedral', 2, 4.2], ['catedral', 13, 4.2], ['salto', 1, 5.2], ['clasificador', 5, 5.2], ['trampilla', 0, 3.7], ['trampilla', 2.6, 3.7], ['trampilla', 5, 8], ['pista', 2.6, 8], ['pista', 5, 4.6], ['pista', 9, 4.6], ['pista', 15, 0.75], ['puerta', 0, 0.75]].map(([e, t, m]) => [tras(e, t), m]);
const EJE = new Float64Array(PISTA.N), MEDIO = new Float64Array(PISTA.N);
for (let i = 0; i < PISTA.N; i++) {
  const t = PISTA.hora[i]; for (const [a, b, x] of DERIVA) EJE[i] += x * seda(a, b, t);
  let k = 0; while (k < ANCHO.length - 1 && ANCHO[k + 1][0] <= t) k++; const A = ANCHO[k], B = ANCHO[k + 1]; MEDIO[i] = B ? A[1] + (B[1] - A[1]) * seda(A[0], B[0], t) : A[1];
}
export const eje = (s) => lee(EJE, s), medio = (s) => lee(MEDIO, s);
/** Hasta dónde puede llegar el carrito, a cada lado. */
export const holgura = (s) => Math.max(0, medio(s) - 0.8);

/** Punto de la línea central: { x, y, z, a (ángulo de bajada, rad), aire, e (escena) }. Fuera de la cinta sigue recto. */
export function punto(s, o = {}) {
  const f = s < 0 ? s : 0, m = PISTA.marcas[PISTA.cual[acota(Math.round(s / PASO), 0, PISTA.N - 1)]];
  o.a = lee(PISTA.ang, s); o.y = lee(PISTA.y, s) - f * Math.sin(o.a); o.z = -lee(PISTA.d, s) - f * Math.cos(o.a); o.x = eje(s); o.aire = m.aire; o.e = m.e; return o;
}
/** Punto de la superficie a x metros del centro: posición, tangente (t) y normal (n). */
export function superficie(s, x, o = {}) { const p = punto(s, o), c = Math.cos(p.a), e = Math.sin(p.a); p.px = p.x + x; p.py = p.y; p.pz = p.z; p.t = [0, -e, -c]; p.n = [0, c, -e]; return p; }

// ---- lo que hay por el camino ----
export const MOSTRADOR = { x: -2.3, y: -0.35, z: 1.7 }; // dónde espera el carrito, respecto al principio de la cinta
export const BOCA = 11, SALA_NAVE = sitio('tobogan', 5.2), PUERTA_SOL = SALTOS[1].s0; // cortina de goma; donde el tobogán sale a la nave; la trampilla
export const FIN_ASFALTO = ESCENAS.puerta.s0, FACHADA = sitio('puerta', 5); // donde empieza la cinta de carga; la pared de la sala de embarque
export const VIGILANTE = sitio('rayos', 3.6), RAYOS = [19.5, 78], enRayos = (s) => s > RAYOS[0] && s < RAYOS[1]; // el puesto, y de dónde a dónde se ve todo como en el monitor

const cada = (e, desde, hasta, paso) => { const r = []; for (let t = tras(e, desde); t < tras(e, hasta); t += paso) r.push(enT(t)); return r; };
/** Marcos y pórticos que se repiten. Van por tiempo, no por metros: nunca pasan más de tres por segundo. */
export const MARCOS = [...cada('rayos', 0.6, 5.9, 0.9), ...cada('tobogan', 0.5, 4.9, 0.55)], PORTICOS = [...cada('catedral', 1, 13.4, 1.55), ...cada('clasificador', 1.2, 7.4, 1.45)];
/** Cintas que cruzan a ras: las maletas pasan de lado, sueltas y por delante. */
export const CRUCES = [[3.4, 1], [7.4, -1], [11, 1]].map(([t, lado]) => ({ s: sitio('catedral', t), lado, piezas: [26, 50, 78] }));
/** Bandejas del clasificador: ocupan medio lado y dejan libre el otro. */
export const BANDEJAS = [2, 3.05, 4.1, 5.15, 6.2, 7.2].map((t, k) => ({ s: sitio('clasificador', t), lado: k % 2 ? 1 : -1, dentro: 0.1 }));

// Maletas que vienen de frente. Ruedan por la misma cinta que tú, algo más despacio: por eso se acercan a un ritmo que da tiempo a
// ver y no a la velocidad del carrito. t: segundo de la escena en que llegan · lado · cae: bajan rebotando de una cinta de arriba.
const LLEGAN = [
  ['catedral', 2.8, 1], ['catedral', 4.4, -1], ['catedral', 5.8, 1], ['catedral', 7.1, -1, 1], ['catedral', 8.4, 1, 1], ['catedral', 9.6, -1], ['catedral', 9.6, 1], ['catedral', 11.2, 1, 1], ['catedral', 12.3, -1],
  ['clasificador', 2.6, -1], ['clasificador', 3.65, 1], ['clasificador', 4.7, -1], ['clasificador', 5.75, 1], // por el lado al que vas, entre bandeja y bandeja
];
// Y las que se añaden en el modo frenético, en los huecos que dejan esas.
const DE_MAS = [
  ['tobogan', 9.1, 1], ['catedral', 0.4, -1], ['catedral', 1.6, 1], ['catedral', 2.8, -1], ['catedral', 3.6, 1], ['catedral', 5.1, -1], ['catedral', 5.8, -1], ['catedral', 6.5, 1], ['catedral', 7.8, -1, 1], ['catedral', 9.0, 1], ['catedral', 10.4, -1, 1], ['catedral', 11.2, -1], ['catedral', 12.3, 1],
  ['clasificador', 1.3, 1], ['clasificador', 6.75, -1],
];
export const ACERCA = 14, VISTA = 95; // m/s a los que se acercan; m a los que aparecen
const viene = ([e, t, lado, cae = 0], k) => { const s = sitio(e, t); return { s, lado, cae: !!cae, c: acota(ACERCA / velocidad(s), 0.15, 1), tam: k % 3, tinte: k % 4 }; };
/** Y en la segunda vuelta, además, éstas: casi siempre hacen pareja con otra, una para cada mano. */
const OTRA_VEZ = [['tobogan', 8.3, -1], ['tobogan', 9.1, -1], ['catedral', 0.4, 1], ['catedral', 1.6, -1], ['catedral', 3.6, -1], ['catedral', 7.8, 1], ['catedral', 10.4, 1], ['clasificador', 1.3, -1]];
export const MALETAS = LLEGAN.map(viene), FRENESI = DE_MAS.map(viene), SEGUNDA = OTRA_VEZ.map(viene);

// ---- el avión rueda por delante, en tu misma dirección; su sitio depende del tuyo, así que siempre se adelanta en el mismo punto ----
export const ALA = sitio('pista', 6.2), SENALERO = sitio('pista', 11), PARADA = FACHADA - 26; // te pasa el ala por encima; el señalero; donde se detiene
const NODOS = [[SALTOS[1].s0, ALA - 200, 0.2], [ALA, ALA, 0.62], [ALA + 150, ALA + 126, 0.98], [FIN_ASFALTO - 4, PARADA, 0]];
/** Metro de la pista en el que está el ala del avión cuando tú vas por s. */
export function avion(s) {
  if (s <= NODOS[0][0]) return NODOS[0][1] + (s - NODOS[0][0]) * NODOS[0][2]; if (s >= NODOS.at(-1)[0]) return PARADA;
  const k = NODOS.findIndex((n) => n[0] > s) - 1, [s0, p0, m0] = NODOS[k], [s1, p1, m1] = NODOS[k + 1], L = s1 - s0, u = (s - s0) / L, u2 = u * u, u3 = u2 * u;
  return p0 * (2 * u3 - 3 * u2 + 1) + m0 * L * (u3 - 2 * u2 + u) + p1 * (3 * u2 - 2 * u3) + m1 * L * (u3 - u2);
}
