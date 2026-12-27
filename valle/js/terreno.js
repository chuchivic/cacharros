// El relieve del valle. x a la derecha, y arriba, -z hacia el fondo; metros; el agua está hacia y = 0.
// Está compuesto como un cuadro visto desde OJO: árbol a la izquierda, río en S, cabaña al otro lado y un horizonte con tres
// collados, uno para cada puesta de sol (invierno a la izquierda, equinoccios en el centro, verano a la derecha).
import { ruido, fbm, cresta } from './azar.js';

export const OJO = [0, 10.4, 0];                                // la cámara en reposo: desde aquí se ha pintado todo
export const ARBOL = [-8.4, -25.5], CABANA = [21, -71], PUENTE = { x: 6.3, z: -55.6, largo: 12.4 };
const { sqrt, abs, min, max, exp, tan, atan2, PI, log, floor, hypot } = Math, RAD = PI / 180;
const lim = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x), sm = (a, b, x) => { const t = lim((x - a) / (b - a)); return t * t * (3 - 2 * t); }, mez = (a, b, t) => a + (b - a) * t;

/** Curva abierta por puntos [t, a, b…], con tangentes de Catmull-Rom. Devuelve [a, b…, da/dt]. */
function hilo(P) {
  P = [...P].sort((a, b) => a[0] - b[0]); const n = P.length, k = P[0].length - 1;
  const T = P.map((p, i) => { const a = P[max(0, i - 1)], b = P[min(n - 1, i + 1)]; return Array.from({ length: k }, (_, q) => (b[q + 1] - a[q + 1]) / (b[0] - a[0])); });
  return (t) => {
    t = lim(t, P[0][0], P[n - 1][0]); let a = 0, b = n - 1; while (b - a > 1) { const m = (a + b) >> 1; if (P[m][0] <= t) a = m; else b = m; }
    const h = P[b][0] - P[a][0], u = (t - P[a][0]) / h, u2 = u * u, u3 = u2 * u, r = [];
    for (let q = 0; q < k; q++) r.push((2 * u3 - 3 * u2 + 1) * P[a][q + 1] + (u3 - 2 * u2 + u) * h * T[a][q] + (3 * u2 - 2 * u3) * P[b][q + 1] + (u3 - u2) * h * T[b][q]);
    r.push(((6 * u2 - 6 * u) * P[a][1] + (3 * u2 - 4 * u + 1) * h * T[a][0] + (6 * u - 6 * u2) * P[b][1] + (3 * u2 - 2 * u) * h * T[b][0]) / h); return r;
  };
}

// ---------- El río ---------- [z, x del centro, semiancho]
const cauce = hilo([[70, 33, 8], [30, 26.5, 7.2], [8, 21.8, 6.4], [-12, 16.8, 5.7], [-28, 13.8, 5.3], [-42, 9.8, 4.7], [-54, 6.4, 4.2], [-66, 6.6, 4.2], [-82, 11.6, 4.6], [-104, 21.5, 5], [-132, 29, 5.4], [-160, 25.5, 5.8], [-195, 11, 6.2],
  [-240, -5, 6.8], [-300, -6, 7.5], [-380, 13, 8.5], [-480, 30, 9.5], [-620, 28, 11], [-820, 10, 13], [-1100, 22, 16], [-1600, 60, 20], [-9500, 330, 30]]);
/** Centro, semiancho y pendiente del río a la altura z. */
export const rio = (z) => cauce(z);
const curva = (z) => (cauce(z + 6)[0] - 2 * cauce(z)[0] + cauce(z - 6)[0]) / 36;
/** Distancia a la orilla: negativa dentro del cauce. El segundo valor dice qué orilla es (-1 izquierda, 1 derecha). */
export function orilla(x, z) { const [c, w, m] = cauce(z), d = x - c; return [abs(d) / sqrt(1 + m * m) - w, d < 0 ? -1 : 1, w]; }

// ---------- El camino: de la colina al puente y a la puerta ----------
const SENDA = [[-1.2, 4], [-.6, -8], [-1.6, -17], [-3.2, -27], [-4.4, -37], [-3, -47], [-.4, -54.5], [.6, -55.6], [6.3, -55.6], [12, -55.6], [14.6, -58], [17, -63], [19.4, -66.8]];
export function camino(x, z) {
  let m = 1e9; if (z < -70 || z > 6) return m;
  for (let i = 0; i < SENDA.length - 1; i++) { const [ax, az] = SENDA[i], [bx, bz] = SENDA[i + 1], dx = bx - ax, dz = bz - az, t = lim(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)); m = min(m, hypot(x - ax - dx * t, z - az - dz * t)); }
  return m;
}

// ---------- Las sierras ---------- perfil de cada una en grados sobre el horizonte, visto desde OJO
const perfil = (P) => { const h = hilo(P); return (g) => h(g)[0]; };
const SIERRAS = [
  { D: 1950, front: 1150, detras: 900, rug: .36, esc: 520, sem: 3, s: perfil([[-70, 9.5], [-40, 8], [-31, 6.6], [-22, 4.6], [-14, 3.1], [-7, 1.5], [-1, .5], [5, .6], [10, 1.9], [16, 3.4], [22, 3.7], [30, 5.8], [40, 7.6], [70, 9.5]]) },
  { D: 4300, front: 2150, detras: 1500, rug: .34, esc: 1050, sem: 11, s: perfil([[-70, 9], [-40, 9.4], [-32, 10.2], [-25, 7.2], [-18, 8.6], [-12, 10], [-7, 7.4], [-2, 4.2], [2, 3.5], [5, 5.6], [7.6, 8.3], [10, 10.4], [12.2, 13.3], [13.4, 13.6], [15.2, 11.9], [17.4, 11.3], [20, 9.0], [23, 7.3], [27, 8.4], [32, 10.6], [40, 9.6], [70, 9]]) },
  { D: 7900, front: 2300, detras: 1400, rug: .3, esc: 1700, sem: 23, s: perfil([[-70, 5.4], [-14, 5.2], [-6, 5.9], [-1, 5.0], [2, 4.7], [6, 5.8], [13, 6.2], [70, 5.4]]) },
];
function sierras(x, z) {
  const r = hypot(x, z); if (r < 700) return 0; const g = atan2(x, -z) / RAD; let y = 0;
  for (const S of SIERRAS) {
    const D = S.D * (1 + .07 * ruido(g * .16 + S.sem, S.sem * 1.7)), t = r < D ? (r - (D - S.front)) / S.front : 1 - (r - D) / S.detras; if (t <= 0) continue;
    const mella = S.s(g) * (.10 * (cresta(g * .30 + S.sem * 2.3, S.sem, 4) - .5) + .035 * ruido(g * 1.9 + S.sem, S.sem * 3.1)), c = D * tan((S.s(g) + mella) * RAD) + OJO[1];
    // espolones: crestas alargadas que bajan hacia nosotros, torcidas para que no parezcan hechas a regla
    const wx = x + S.esc * .35 * ruido(x / S.esc + S.sem, z / S.esc), wz = z + S.esc * .35 * ruido(x / S.esc, z / S.esc + S.sem + 9);
    const u = (atan2(wx, -wz) * D) / S.esc, v = hypot(wx, wz) / (S.esc * 2.1), k = cresta(u + S.sem * 3.1, v, 6);
    const p = t * t * (1.6 - .6 * t), q = sm(0, .22, t);
    y = max(y, c * p * (1 - S.rug * (1 - k) * 1.35 * q * (1 - .72 * t * t * t)) + c * .16 * (k - .5) * t);
  }
  return y;
}

/** Altura del suelo, sin nieve ni malla: exacta y lenta. */
export function altura(x, z) {
  const [d, lado, w] = orilla(x, z), k = lim(curva(z) * lado * 26, -1, 1), dentro = max(0, k), fuera = max(0, -k);
  let y;
  if (d < 0) { const t = 1 + d / w; y = -(1.55 + .35 * fuera) * (1 - t * t * (.55 + .45 * t)); } else y = (1.15 + .5 * fuera - .35 * dentro) * (1 - exp(-d / mez(6.5, 3, fuera))) + .011 * min(d, 220);
  y += .42 * dentro * exp(-(((d + 1.4) / 2.6) ** 2));           // playa de grava en el lado de dentro de la curva
  const tierra = sm(.5, 14, d);
  if (tierra > 0) y += tierra * (.75 * fbm(x / 34 + 5.1, z / 34, 3) + .16 * ruido(x / 6.3, z / 6.3));
  if (z > -110) {
    const e = ((x + 15) / 25) ** 2 + ((z + 12) / 25) ** 2; y += 5.9 * exp(-(e ** 1.15)) * sm(1, 15, d) * (lado < 0 ? 1 : 0);
    const a = hypot(x - ARBOL[0], z - ARBOL[1]); y += .75 * exp(-((a / 4.6) ** 2));                       // el árbol, sobre su propio lomo
    const s = camino(x, z); if (s < 4) y -= .13 * (1 - sm(.5, 1.6, s)) * tierra;
  }
  const ax = 9 + 9 * Math.sin(z / 170), B = 44 + .17 * abs(z), D = abs(x - ax) - B;
  if (D > 0) { const n = .5 + .5 * fbm(x / 210 + 3, z / 210 - 8, 4), h = 1 - exp(-((D / 210) ** 1.45)); y += h * (92 + 118 * n) * (1 - .35 * (1 - cresta(x / 170, z / 230, 4)) * sm(0, 90, D)); }
  y = max(y, sierras(x, z) * sm(700, 1300, hypot(x, z)) + min(y, 6));
  const c = hypot((x - CABANA[0]) / 1.15, z - CABANA[1]); if (c < 15) y = mez(2.15, y, sm(6, 15, c));     // la era de la cabaña, llana
  return y;
}

/** Cuánto bosque hay en un sitio, de 0 a 1. */
export function bosque(x, z, y = altura(x, z)) {
  const r = hypot(x, z), [d, lado] = orilla(x, z); if (d < 5 && z > -1300) return 0;
  const ax = 9 + 9 * Math.sin(z / 170), D = abs(x - ax) - (44 + .17 * abs(z));
  const lejos = sm(620, 1500, r), valle = .52 * sm(-14, 30, D) - .5 * (1 - sm(-46, -8, D));
  let b = .5 + .95 * fbm(x / 95 + 40, z / 95 + 12, 4) * (1 - .55 * lejos) + mez(valle, lejos ? .22 + 1.35 * fbm(x / 640 + 9.3, z / 640 + 2.1, 4) : 0, lejos);
  if (r < 130) b -= .9 * (1 - sm(13, 24, hypot(x - CABANA[0] + 1, z - CABANA[1] - 3))) + .8 * (1 - sm(4, 9, camino(x, z)));
  if (z > -78 && lado < 0) b -= 1.6 * (1 - sm(26, 40, hypot(x + 6, z + 14)));
  if (r > 260) b += .16; b -= sm(330, 620, y + 90 * fbm(x / 260, z / 260, 3)) * 2.4;
  return sm(.42, .62, b);
}

// ---------- La malla: un abanico desde la cámara, con más filas donde la ladera mira hacia nosotros ----------
export const ABANICO = { r0: 7, r1: 9500, giro: 64 };
const TRAMOS = [[7, 40, 84], [40, 150, 116], [150, 720, 112], [720, 1980, 128], [1980, 2500, 10], [2500, 4500, 118], [4500, 5700, 6], [5700, 8100, 56], [8100, 9500, 3]];

export function creaTerreno(fino = 1) {
  const R = [7]; for (const [a, b, n] of TRAMOS) { const q = max(2, Math.round(n * fino)); for (let i = 1; i <= q; i++) R.push(a * (b / a) ** (i / q)); }
  const nf = R.length, nc = Math.round(560 * fino) + 1, N = nf * nc, pos = new Float32Array(N * 3), nor = new Int8Array(N * 4), mas = new Uint8Array(N * 4), A = new Float32Array(N);
  const S = new Float32Array(nc), C = new Float32Array(nc); for (let j = 0; j < nc; j++) { const g = mez(-ABANICO.giro, ABANICO.giro, j / (nc - 1)) * RAD; S[j] = Math.sin(g); C[j] = -Math.cos(g); }
  for (let i = 0, q = 0; i < nf; i++) for (let j = 0; j < nc; j++, q++) { const x = R[i] * S[j], z = R[i] * C[j]; pos[q * 3] = x; pos[q * 3 + 2] = z; A[q] = pos[q * 3 + 1] = altura(x, z); }
  for (let i = 0, q = 0; i < nf; i++) for (let j = 0; j < nc; j++, q++) {
    const a = i ? q - nc : q, b = i < nf - 1 ? q + nc : q, c = j ? q - 1 : q, d = j < nc - 1 ? q + 1 : q;
    const ux = pos[b * 3] - pos[a * 3], uy = A[b] - A[a], uz = pos[b * 3 + 2] - pos[a * 3 + 2], vx = pos[d * 3] - pos[c * 3], vy = A[d] - A[c], vz = pos[d * 3 + 2] - pos[c * 3 + 2];
    let nx = vy * uz - vz * uy, ny = vz * ux - vx * uz, nz = vx * uy - vy * ux; const l = hypot(nx, ny, nz) * (ny < 0 ? -1 : 1); nx /= l; ny /= l; nz /= l;
    nor[q * 4] = nx * 127; nor[q * 4 + 1] = ny * 127; nor[q * 4 + 2] = nz * 127;
    const x = pos[q * 3], z = pos[q * 3 + 2], r = R[i];
    mas[q * 4] = r < 90 ? 255 * (1 - sm(.35, 1.25, camino(x, z) + .35 * ruido(x * .9, z * .9))) : 0;
    mas[q * 4 + 1] = 255 * bosque(x, z, A[q]);
    mas[q * 4 + 2] = 255 * (1 - sm(0, 26, orilla(x, z)[0])) * sm(-1500, -900, z);    // ribera: cerca del agua la hierba está más verde
    mas[q * 4 + 3] = 255 * (.5 + .5 * fbm(x / 60, z / 60, 3));
  }
  const idx = new Uint32Array((nf - 1) * (nc - 1) * 6); let k = 0;
  for (let i = 0; i < nf - 1; i++) for (let j = 0; j < nc - 1; j++) { const a = i * nc + j, b = a + nc; idx[k++] = a; idx[k++] = a + 1; idx[k++] = b; idx[k++] = b; idx[k++] = a + 1; idx[k++] = b + 1; }
  const pie = creaPie();
  // altura rápida, leída de la malla
  const LR = R.map((r) => log(r)), fila = new Uint16Array(2048), l0 = LR[0], l1 = LR[nf - 1];
  for (let i = 0, q = 0; i < 2048; i++) { const l = mez(l0, l1, i / 2047); while (q < nf - 2 && LR[q + 1] < l) q++; fila[i] = q; }
  const rapida = (x, z) => {
    const r = hypot(x, z), g = atan2(x, -z) / RAD, u = ((g + ABANICO.giro) / (2 * ABANICO.giro)) * (nc - 1); if (u < 0 || u > nc - 1 || r > ABANICO.r1) return -50;
    const l = lim(log(r), l0, l1 - 1e-6); let i = fila[floor(((l - l0) / (l1 - l0)) * 2047)]; while (i < nf - 2 && LR[i + 1] < l) i++;
    const v = lim((r - R[i]) / (R[i + 1] - R[i])), j = min(nc - 2, floor(u)), s = u - j, a = i * nc + j;
    return mez(mez(A[a], A[a + 1], s), mez(A[a + nc], A[a + nc + 1], s), v);
  };
  return { pos, nor, mas, idx, nf, nc, rapida, pie };
}

/** El suelo que el abanico no cubre, a los pies de la cámara: sólo asoma en las pantallas de pie. */
function creaPie() {
  const e = .5, x0 = -34, z0 = -16, nx = 137, nz = 53, N = nx * nz, pos = new Float32Array(N * 3), nor = new Int8Array(N * 4), mas = new Uint8Array(N * 4), idx = [];
  const fuera = (x, z) => hypot(x, z) < ABANICO.r0 + .6 || abs(atan2(x, -z)) > (ABANICO.giro - 1.5) * RAD;
  for (let j = 0, q = 0; j < nz; j++) for (let i = 0; i < nx; i++, q++) {
    const x = x0 + i * e, z = z0 + j * e, y = altura(x, z), a = altura(x - e, z) - altura(x + e, z), b = altura(x, z - e) - altura(x, z + e), l = hypot(a, 2 * e, b);
    pos.set([x, y - .04, z], q * 3); nor.set([(a / l) * 127, ((2 * e) / l) * 127, (b / l) * 127, 0], q * 4); mas.set([255 * (1 - sm(.35, 1.25, camino(x, z) + .35 * ruido(x * .9, z * .9))), 0, 255 * (1 - sm(0, 26, orilla(x, z)[0])), 255 * (.5 + .5 * fbm(x / 60, z / 60, 3))], q * 4);
    if (i < nx - 1 && j < nz - 1 && (fuera(x, z) || fuera(x + e, z + e) || fuera(x + e, z) || fuera(x, z + e))) idx.push(q, q + nx, q + 1, q + 1, q + nx, q + nx + 1);
  }
  return { pos, nor, mas, idx: new Uint32Array(idx) };
}

/** Mapa de horizontes: para cada punto del suelo, a qué altura tapa el relieve el cielo en 16 direcciones (0..1 = 0..60°).
    Con él se sabe si una montaña quita el sol sin tener que preguntar nada más. La última capa guarda el cielo que se ve y la solana. */
export function creaHorizontes(rapida, w = 160, h = 144) {
  const D = 16, d = new Uint8Array(w * h * 4 * 5), L = log(ABANICO.r1 / ABANICO.r0);
  for (let j = 0, q = 0; j < h; j++) for (let i = 0; i < w; i++, q++) {
    const r = ABANICO.r0 * exp((L * (j + .5)) / h), g = mez(-ABANICO.giro, ABANICO.giro, (i + .5) / w) * RAD, x = r * Math.sin(g), z = -r * Math.cos(g), y = rapida(x, z) + .4 + r * .0015; let cielo = 0, sol = 0;
    for (let k = 0; k < D; k++) {
      const a = (k / D) * 2 * PI, sx = Math.sin(a), sz = -Math.cos(a); let m = 0;
      for (let s = 0, t = 3 + r * .02; s < 22 && t < 6500; s++, t *= 1.42) { const e = (rapida(x + sx * t, z + sz * t) - y) / t; if (e > m) m = e; }
      const e = lim(Math.atan(m) / (60 * RAD)); d[(((k >> 2) * h + j) * w + i) * 4 + (k & 3)] = 255 * e; cielo += Math.cos(e * 60 * RAD) ** 2;
      // solana: lo que da el sol bajo de invierno, que viene de la izquierda (de -100° a -10°)
      const az = ((a / RAD + 180) % 360) - 180; if (az > -105 && az < 0) sol += 1 - sm(8, 20, e * 60);
    }
    d[((4 * h + j) * w + i) * 4] = (255 * cielo) / D; d[((4 * h + j) * w + i) * 4 + 1] = (255 * sol) / 5; d[((4 * h + j) * w + i) * 4 + 3] = 255;
  }
  return { d, w, h, capas: 5 };
}

/** Alturas del primer término, para que las hojas sepan dónde caer y el agua cuánto cubre. */
export const CERCA = { x0: -70, z0: -134, lado: 144 };
export function creaAlturas(n = 512) { const d = new Float32Array(n * n); for (let j = 0, q = 0; j < n; j++) for (let i = 0; i < n; i++, q++) d[q] = altura(CERCA.x0 + ((i + .5) / n) * CERCA.lado, CERCA.z0 + ((j + .5) / n) * CERCA.lado); return { d, n }; }
