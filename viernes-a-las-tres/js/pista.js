// El trazado: un perfil en el plano vertical (ángulo de bajada en función de lo recorrido) y una sección cóncava.
// Todo se mide en s, metros recorridos desde la mesa. Se avanza siempre hacia -Z y nunca se gira: es lo que evita el mareo.
// Sin three ni DOM, para poder medir el viaje desde Node.

export const PASO = 0.5, MEDIA = 11, PLANO = 4, G_AIRE = 13; // m entre muestras; media anchura; parte plana; gravedad de los saltos
export const OFICINA = { desde: -5.5, hasta: 5.6, ancho: 9, alto: 3, inclina: 9 }; // la ventana está en `hasta`
const RAD = Math.PI / 180;

// tipo, largo y ángulo final de bajada en grados (se llega a él con suavidad). Un salto no lleva largo: sale de su parábola.
const TRAMOS = [
  { tipo: 'torre', n: 'A', largo: 6.5, a: OFICINA.inclina, de: OFICINA.inclina },
  { tipo: 'torre', n: 'A', largo: 34, a: 50 },   // el borde: hasta aquí no se ve lo que hay debajo
  { tipo: 'torre', n: 'A', largo: 90, a: 50 },
  { tipo: 'torre', n: 'A', largo: 130, a: 29 },
  { tipo: 'torre', n: 'A', largo: 230, a: 29 },
  { tipo: 'torre', n: 'A', largo: 70, a: 43 },
  { tipo: 'torre', n: 'A', largo: 130, a: 43 },
  { tipo: 'torre', n: 'A', largo: 90, a: 30 },
  { tipo: 'torre', n: 'A', largo: 190, a: -7 },  // el trampolín
  { tipo: 'aire', v: 68, a: 37 },
  { tipo: 'torre', n: 'B', largo: 110, a: 34 },
  { tipo: 'torre', n: 'B', largo: 120, a: 27 },
  { tipo: 'torre', n: 'B', largo: 200, a: 27 },  // aquí dentro, la planta de reuniones
  { tipo: 'torre', n: 'B', largo: 80, a: 46 },
  { tipo: 'torre', n: 'B', largo: 130, a: 46 },
  { tipo: 'torre', n: 'B', largo: 210, a: -13 },
  { tipo: 'aire', v: 76, a: 24 },
  { tipo: 'agua', largo: 50, a: 0 },
  { tipo: 'agua', largo: 260, a: 0 },
];

function construye() {
  const ang = [], tramo = [], marcas = []; let a0 = TRAMOS[0].de * RAD;
  for (const T of TRAMOS) {
    const i0 = ang.length, a1 = T.a * RAD;
    if (T.tipo === 'aire') { // parábola: la tangente crece en línea recta con el tiempo
      const vx = T.v * Math.cos(a0); let vy = T.v * Math.sin(a0), sobra = 0; const h = 0.002; T.dura = 0;
      while (Math.atan2(vy, vx) < a1) { sobra += Math.hypot(vx, vy) * h; vy += G_AIRE * h; T.dura += h; if (sobra >= PASO) { sobra -= PASO; ang.push(Math.atan2(vy, vx)); tramo.push(T); } }
    } else { const n = Math.round(T.largo / PASO); for (let i = 0; i < n; i++) { const u = (i + 1) / n; ang.push(a0 + (a1 - a0) * u * u * (3 - 2 * u)); tramo.push(T); } }
    marcas.push({ ...T, s0: i0 * PASO, s1: ang.length * PASO }); a0 = a1;
  }
  const N = ang.length + 1, y = new Float64Array(N), d = new Float64Array(N), a = new Float64Array(N); a[0] = TRAMOS[0].de * RAD; a.set(ang, 1);
  for (let i = 1; i < N; i++) { const m = (a[i] + a[i - 1]) / 2; y[i] = y[i - 1] - Math.sin(m) * PASO; d[i] = d[i - 1] + Math.cos(m) * PASO; }
  const fondo = y[N - 1]; for (let i = 0; i < N; i++) y[i] -= fondo; // el agua queda en y = 0
  return { N, y, d, a, tramo, marcas, largo: (N - 1) * PASO };
}
export const PISTA = construye();

const de = (que) => PISTA.marcas.filter((m) => (m.n ?? m.tipo) === que);
const junta = (que) => { const m = de(que); return { s0: m[0].s0, s1: m.at(-1).s1 }; };
export const TORRES = { A: junta('A'), B: junta('B') }, SALTOS = de('aire').map(({ s0, s1, dura }) => ({ s0, s1, dura })), AGUA = junta('agua');
export const TUNEL = { s0: TORRES.B.s0 + 245, s1: TORRES.B.s0 + 415, medio: 5.6, alto: 4.2 };

const acota = (x, a, b) => Math.min(b, Math.max(a, x)), suave = (a, b, x) => { const t = acota((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
/** Deriva lateral de la torre: se mueve de lado, sin girar. */
export function eje(s) { const u = (s - 330) / 420, w = (s - TORRES.B.s0 - 60) / (TORRES.B.s1 - TORRES.B.s0 - 200); return (u > 0 && u < 1 ? 15 * Math.sin(Math.PI * u) ** 2 : 0) - (w > 0 && w < 1 ? 13 * Math.sin(Math.PI * w) ** 2 : 0); }
/** Altura de la sección a x metros del centro, su pendiente, y el arco recorrido. En el mar no hay sección. */
export const seccion = (x) => { const e = Math.max(0, Math.abs(x) - PLANO); return 0.07 * e * e; };
export const seccionD = (x) => { const e = Math.max(0, Math.abs(x) - PLANO); return 0.14 * e * Math.sign(x); };
export const arco = (x) => { const e = Math.max(0, Math.abs(x) - PLANO), k = 0.14 * e; return Math.sign(x) * (Math.min(Math.abs(x), PLANO) + (e ? (k * Math.sqrt(1 + k * k) + Math.asinh(k)) / 0.28 : 0)); };

/** Punto de la línea central: { y, z, x, a (ángulo de bajada, rad), tipo }. */
export function punto(s, o = {}) {
  const { N, y, d, a, tramo } = PISTA;
  if (s < 0) { const c = a[0]; o.y = y[0] - s * Math.sin(c); o.z = -s * Math.cos(c); o.a = c; o.tipo = 'torre'; o.x = 0; return o; }
  const q = Math.min(s / PASO, N - 1.000001), i = Math.floor(q), f = q - i; o.y = y[i] + (y[i + 1] - y[i]) * f; o.z = -(d[i] + (d[i + 1] - d[i]) * f); o.a = a[i] + (a[i + 1] - a[i]) * f; o.tipo = tramo[Math.min(i, tramo.length - 1)].tipo; o.x = eje(s); return o;
}
/** Punto de la superficie a x metros del centro: posición, tangente (t) y normal (n). */
export function superficie(s, x, o = {}) {
  const p = punto(s, o), c = Math.cos(p.a), e = Math.sin(p.a), liso = p.tipo === 'agua' ? 0 : 1, h = seccion(x) * liso, k = seccionD(x) * liso, m = 1 / Math.hypot(1, k);
  // normal de la línea central: (0, cos, -sen); tangente: (0, -sen, -cos)
  o.px = p.x + x; o.py = p.y + h * c; o.pz = p.z - h * e; o.t = [0, -e, -c]; o.n = [-k * m, c * m, -e * m]; return o;
}

// ---- lo que hay por el camino ----
const azar = (i) => { let x = Math.imul(i ^ 0x9e3779b9, 0x85ebca6b); x ^= x >>> 13; x = Math.imul(x, 0xc2b2ae35); return ((x ^ (x >>> 16)) >>> 0) / 4294967296; };
/** Pórticos: pasan a poco más de dos metros de la cabeza. */
export const ARCOS = [], MONTONES = [], GONDOLAS = [];
{
  const enTunel = (s, m = 25) => s > TUNEL.s0 - m && s < TUNEL.s1 + m;
  for (const [T, desde, hasta] of [[TORRES.A, 150, 90], [TORRES.B, 120, 130]]) for (let s = T.s0 + desde, k = 0; s < T.s1 - hasta; s += 62 + 40 * azar(k++ + T.s0)) if (!enTunel(s)) ARCOS.push(s);
  // Archivadores de papeles: dibujan la buena trazada, un eslalon amplio
  for (const [T, desde, hasta] of [[TORRES.A, 175, 130], [TORRES.B, 70, 230]]) for (let s = T.s0 + desde, k = 0; s < T.s1 - hasta; s += 27, k++) { const dentro = enTunel(s, 5); MONTONES.push({ s, x: (dentro ? 2.6 : 5.4) * Math.sin(k * 0.62 + (T.s0 ? 1 : 0)), giro: azar(k + 77) * 6 }); }
  // Góndolas de limpiar cristales, al lado contrario de la trazada
  for (const [T, desde, hasta] of [[TORRES.A, 240, 200], [TORRES.B, 130, 260]]) for (let s = T.s0 + desde, k = 0; s < T.s1 - hasta; s += 88, k++) if (!enTunel(s)) { const m = MONTONES.reduce((a, b) => (Math.abs(b.s - s) < Math.abs(a.s - s) ? b : a)); GONDOLAS.push({ s, x: m.x > 0 ? -7.4 : 7.4 }); }
}
export { azar, acota, suave };
