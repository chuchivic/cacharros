// El guion del eclipse, sin gráficos: se mide desde Node (node totalidad/pruebas/viaje.mjs).
// s son los segundos que pasan para quien mira; E, los segundos de eclipse de verdad contados desde el 2.º contacto (10:45:11).
// Las parciales se comprimen; alrededor de los contactos y de la sombra el reloj va a su paso, y la totalidad, según el modo.

// Tarifa, 2 de agosto de 2027, hora oficial peninsular (UTC+2). Instituto Geográfico Nacional, tabla por municipios.
export const IGN = { c1: '09:40:54', c2: '10:45:11', max: '10:47:29', c3: '10:49:49', c4: '12:00:47', magnitud: 1.07, altura: 38, acimut: 95 };
const seg = (h) => { const [a, b, c] = h.split(':').map(Number); return a * 3600 + b * 60 + c; };
const H2 = seg(IGN.c2);
export const C1 = seg(IGN.c1) - H2, C2 = 0, MAX = seg(IGN.max) - H2, C3 = seg(IGN.c3) - H2, C4 = seg(IGN.c4) - H2; // -3857, 0, 138, 278, 4536
export const DURA = C3 - C2; // 278 s: 4 min 38 s

// el sol, quieto en el cielo durante todo el viaje (en esos 40 minutos subiría unos 8°)
export const SOL = { az: 95.3, alt: 38.2 }; // grados, acimut desde el norte
export const FRENTE = 150; // hacia dónde mira quien llega: al sur-sureste, África delante y el sol arriba a la izquierda
export const AUMENTO = 3; // el sol y la Luna se dibujan 3 veces más grandes que de verdad (0,263° de radio), para que quepan las perlas
export const RADIO = 0.2626 * AUMENTO; // grados

// la Luna sobre el sol, en radios solares: entra por arriba, algo a la derecha, y sale por abajo. Su radio, K
export const K = 1.075, D = 0.022; // cuánto se desvía del centro en el máximo: a 60 km de la línea central
const X2 = Math.sqrt((K - 1) ** 2 - D * D), X1 = Math.sqrt((1 + K) ** 2 - D * D);
export const U = [-0.239, -0.971], P = [0.971, -0.239]; // hacia dónde avanza, en el cielo (derecha, arriba), y su perpendicular
/** Dónde está a lo largo de su camino: -X1 al tocar el sol, -X2 al taparlo, X2 al destaparlo y X1 al irse. */
export function avance(E) {
  if (E < C2) return -X2 - (X1 - X2) * (C2 - E) / (C2 - C1);
  if (E < C3) return -X2 + 2 * X2 * (E - C2) / (C3 - C2);
  return X2 + (X1 - X2) * (E - C3) / (C4 - C3);
}
/** El centro de la Luna respecto al del sol, en radios solares: [derecha, arriba]. */
export function luna(E, o = [0, 0]) { const x = avance(E); o[0] = x * U[0] + D * P[0]; o[1] = x * U[1] + D * P[1]; return o; }

/** Lo que queda del sol a la vista (0 a 1): el disco de radio 1 menos el de la Luna, de radio K, a distancia d. */
export function queda(d) {
  if (d >= 1 + K) return 1; if (d <= K - 1) return 0;
  const a = Math.acos((d * d + 1 - K * K) / (2 * d)), b = Math.acos((d * d + K * K - 1) / (2 * d * K));
  const tapa = a + K * K * b - 0.5 * Math.sqrt(Math.max(0, (-d + 1 + K) * (d + 1 - K) * (d - 1 + K) * (d + 1 + K)));
  return Math.max(0, 1 - tapa / Math.PI);
}
/** La luz del sol que llega, de 0 a 1. El borde del disco es más oscuro que el centro: lo último que queda luce la mitad. */
export const lumen = (v) => v * (0.5 + 0.5 * Math.sqrt(v));

// la sombra de la Luna en el suelo: una elipse de 236 km de ancho que llega del oeste a 1,29 km/s (unos 4.600 km/h)
export const SOMBRA = { vel: 1.29, ancho: 236, largo: 416, rumbo: 87.7, lejos: 60 }; // km/s, km, km, grados, km al sur de aquí va el centro
/** El centro de la sombra respecto a quien mira, en km [este, norte]. */
export function sombra(E, o = [0, 0]) {
  const r = SOMBRA.rumbo * Math.PI / 180, h = [Math.sin(r), Math.cos(r)], n = [-h[1], h[0]], a = SOMBRA.vel * (E - MAX);
  o[0] = h[0] * a - n[0] * SOMBRA.lejos; o[1] = h[1] * a - n[1] * SOMBRA.lejos; return o;
}
/** ¿Está dentro de la sombra el punto [este, norte] (km)? Devuelve cuánto: >1 fuera. */
export function enSombra(E, p) {
  const c = sombra(E), r = SOMBRA.rumbo * Math.PI / 180, h = [Math.sin(r), Math.cos(r)], n = [-h[1], h[0]], x = p[0] - c[0], y = p[1] - c[1];
  return Math.hypot((x * h[0] + y * h[1]) / (SOMBRA.largo / 2), (x * n[0] + y * n[1]) / (SOMBRA.ancho / 2));
}

export const acota = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const suave = (a, b, x) => { const t = acota((x - a) / (b - a)); return t * t * (3 - 2 * t); };

// cuánto eclipse pasa por cada segundo de quien mira: [s, E]. Entre puntos, una curva sin tirones que nunca vuelve atrás
const ANTES = [[0, -2400], [24, -700], [44, -170], [58, -60], [78, -40], [98, -20], [118, 0], [126, 8]]; // del minuto antes de la sombra al 2.º contacto, a su paso
const DESPUES = (t) => [[t, 286], [t + 5, 291], [t + 26, 900], [t + 40, 1500]];
export const MODO = {
  corta: { nombre: 'Corta', puntos: [...ANTES, [134, 16], [181, DURA - 16], [197, DURA], ...DESPUES(205)] },
  entera: { nombre: 'Entera', puntos: [...ANTES, [126 + DURA - 24, DURA - 16], [126 + DURA - 8, DURA], ...DESPUES(126 + DURA)] },
};
for (const m of Object.values(MODO)) { m.fin = m.puntos.at(-1)[0]; m.curva = monotona(m.puntos); }
/** Interpolación de Fritsch y Carlson: pasa por todos los puntos, suave y sin volver atrás. Devuelve f(s) = [E, dE/ds]. */
function monotona(pt) {
  const n = pt.length, x = pt.map((p) => p[0]), y = pt.map((p) => p[1]), d = [], m = [];
  for (let i = 0; i < n - 1; i++) d.push((y[i + 1] - y[i]) / (x[i + 1] - x[i]));
  m[0] = d[0]; m[n - 1] = d[n - 2]; for (let i = 1; i < n - 1; i++) m[i] = d[i - 1] * d[i] <= 0 ? 0 : (d[i - 1] + d[i]) / 2;
  for (let i = 0; i < n - 1; i++) { const a = m[i] / d[i], b = m[i + 1] / d[i], h = a * a + b * b; if (h > 9) { const t = 3 / Math.sqrt(h); m[i] = t * a * d[i]; m[i + 1] = t * b * d[i]; } }
  return (s) => {
    if (s <= x[0]) return [y[0] + m[0] * (s - x[0]), m[0]]; if (s >= x[n - 1]) return [y[n - 1] + m[n - 1] * (s - x[n - 1]), m[n - 1]];
    let i = 0; while (s > x[i + 1]) i++; const h = x[i + 1] - x[i], t = (s - x[i]) / h, t2 = t * t, t3 = t2 * t;
    const e = (2 * t3 - 3 * t2 + 1) * y[i] + (t3 - 2 * t2 + t) * h * m[i] + (-2 * t3 + 3 * t2) * y[i + 1] + (t3 - t2) * h * m[i + 1];
    const de = ((6 * t2 - 6 * t) * y[i] + (3 * t2 - 4 * t + 1) * h * m[i] + (-6 * t2 + 6 * t) * y[i + 1] + (3 * t2 - 2 * t) * h * m[i + 1]) / h; return [e, de];
  };
}

const dd = (x) => String(x).padStart(2, '0');
/** La hora oficial a los E segundos del 2.º contacto. */
export const hora = (E, conSeg = true) => { const t = Math.round(H2 + E), h = Math.floor(t / 3600), m = Math.floor(t / 60) % 60; return conSeg ? `${dd(h)}:${dd(m)}:${dd(t % 60)}` : `${dd(h)}:${dd(m)}`; };

/** Lo que pasa en cada momento. al(que) avisa de lo que ocurre, una vez. */
export class Viaje {
  constructor() { this.modo = 'corta'; this.al = () => {}; this.l = [0, 0]; this.reinicia(); }
  reinicia() { this.s = 0; this.paso = undefined; this.avisado = new Set(); this.acabado = false; this.mide(); }
  get fin() { return MODO[this.modo].fin; }
  actualiza(dt) { this.s += dt; this.mide(); return this; }
  avisa(que, si) { if (si && !this.avisado.has(que)) { this.avisado.add(que); this.al(que); } }
  /** Pone el viaje en el segundo E de eclipse (para probar): busca el s que le toca. */
  ve(E) { let a = 0, b = this.fin; for (let i = 0; i < 60; i++) { const m = (a + b) / 2; if (MODO[this.modo].curva(m)[0] < E) a = m; else b = m; } this.s = (a + b) / 2; this.mide(); }
  mide() {
    const [E, ritmo] = MODO[this.modo].curva(this.s); this.E = E; this.ritmo = ritmo;
    luna(E, this.l); this.d = Math.hypot(this.l[0], this.l[1]); this.vis = queda(this.d); this.lum = lumen(this.vis);
    this.total = E >= C2 && E < C3; this.tapado = 1 - this.vis;
    this.fase = E < -600 ? 'parcial' : E < -90 ? 'apaga' : E < C2 ? 'sombra' : E < C3 ? 'total' : 'vuelve';
    // la luz que se ve: el ojo se acostumbra y hasta el 90 % apenas se nota; luego se va de golpe y se vuelve plateada
    this.luz = Math.pow(this.lum, 0.17); this.plata = suave(0.2, 0.004, this.lum);
    // la noche en la sombra: cuánto se ha oscurecido el cielo de quien mira, de 0 (día) a 1 (totalidad)
    this.noche = this.total ? 1 : suave(0.06, 0, this.lum);
    // el temblor de las bandas de sombra: el último minuto antes y el primero después
    this.bandas = suave(-75, -30, E) * (1 - suave(-2, 0, E)) + suave(C3, C3 + 2, E) * (1 - suave(C3 + 25, C3 + 55, E));
    // la temperatura: baja con retraso, unos 4 grados, y sigue bajando un rato después del máximo
    const atras = lumen(queda(Math.hypot(...luna(E - 240, [0, 0]))));
    this.grados = 26.8 + 0.0004 * (E + 2400) - 4.8 * Math.pow(1 - atras, 3);
    // los bichos: pájaros y chicharras mientras hay sol; los grillos, con la sombra
    this.pajaros = suave(0.02, 0.3, this.lum); this.chicharras = suave(0.05, 0.45, this.lum); this.grillos = E < C3 ? (this.total ? 1 : suave(0.01, 0.0003, this.lum)) : suave(C3 + 100, C3 + 30, E); // tras la sombra, siguen un poco
    // la sombra, por el horizonte del oeste: a qué distancia está su borde (km), positivo si aún no ha llegado
    this.borde = (enSombra(E, [0, 0]) - 1) * SOMBRA.largo / 2;
    const fin = this.s >= this.fin;
    this.avisa('empieza', true); this.avisa('gafas', this.s > 3); this.avisa('olivo', E > -1500); this.avisa('plata', E > -600);
    this.avisa('bandas', E > -75); this.avisa('sombra', E > -55); this.avisa('alsol', E > -18); this.avisa('perlas', E > -6); this.avisa('c2', E >= C2); this.avisa('corona', E > 12); this.avisa('medio', E >= MAX); this.avisa('horizonte', E > 70);
    this.avisa('diamante', E > C3 - 10); this.avisa('c3', E >= C3); this.avisa('vuelve', E > C3 + 150); this.avisa('pajaros', E > C3 + 400);
    if (fin && !this.acabado) { this.acabado = true; this.al('fin'); }
    // cada diez por ciento tapado, un toque suave
    const paso = Math.floor(this.tapado * 10); if (E < C2 && paso > (this.paso ?? 99)) this.al('paso'); this.paso = E < C2 ? paso : 99;
  }
}
