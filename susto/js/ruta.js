// El recorrido por dentro del cuerpo: hacia dónde tuerce, a qué velocidad y cómo es de ancho en cada punto. Sin three ni DOM.
// Se escribe por claves (dirección, velocidad, radio) y los tiempos se ajustan solos: cada curva dura lo justo para no pasar de LATERAL.
export const acota = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const suave = (a, b, x) => { const t = acota((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const azar = (n) => { let v = Math.imul((n | 0) + 1, 374761393) ^ 0x5bd1e995; v = Math.imul(v ^ (v >>> 13), 1274126177); v = Math.imul(v ^ (v >>> 15), 1103515245); return ((v ^ (v >>> 16)) >>> 0) / 4294967296; };

export const LATERAL = 8.9; // m/s² que gastan las curvas a tope; el resto, hasta 12, es para los latidos y para inclinarse
export const DESVIO = 40;   // grados que se aparta como mucho de -Z

// ---- claves: k(nombre, segundos como mínimo, giro°, cabeceo°, m/s, radio, lo demás). Giro a la derecha y cabeceo hacia arriba, positivos.
// Lo demás se arrastra de una clave a otra: lat, pulsaciones por minuto; ox, oxígeno (de granate a rojo); cor, pul y cap, cuánto hay
// de corazón, de pulmón y de capilar; luz, la que entra por las paredes.
const CLAVES = [], k = (n, dt, g, c, v, r, m = {}) => CLAVES.push({ n, dt, g, c, v, r, ...m });
k('vena', 0, 0, 0, 5, 3.5, { lat: 60, ox: 0, cor: 0, pul: 0, cap: 0, luz: 0.55 });
k('', 2.2, -20, 11, 6.5, 3.5); k('', 2.4, 20, -14, 7.5, 3.4); k('', 2.3, -20, 14, 7.5, 3.3); k('mira', 2.1, 8, -10, 6, 3.3, { lat: 62 });
k('calla', 1.2, 17, 6, 4.2, 3.3, { lat: 34 }); k('susto', 1.0, 2, 12, 7, 3.4, { lat: 110, luz: 1 }); // el corazón se salta un latido… y arranca
k('cava', 1.3, 0, -22, 15, 3.2, { lat: 180, luz: 0.8 }); k('', 1, 6, -39, 18, 3.1); // la primera caída
k('', 1, 32, 6, 17, 3.0); k('', 1, 10, 38, 16, 3.0); k('', 1, -30, 14, 16.5, 3.0); k('', 1, -30, -22, 17, 3.0); k('', 1, 4, -38, 17.5, 3.0);
k('', 1, 37, -4, 16.5, 2.9); k('', 1, 12, 37, 16, 2.9); k('', 1, -34, 12, 16, 3.0); k('', 1, -10, -30, 16.5, 3.2);
k('auricula', 1.2, 14, -20, 15, 4.6, { cor: 0.7, luz: 0.8 }); k('', 1.0, -8, -2, 14, 12, { cor: 1, luz: 1 }); k('tricuspide', 1.2, -12, -20, 14.5, 5.2);
k('ventriculo', 1.2, 8, -12, 13, 13.5); k('', 0.9, 8, 10, 14, 11); k('pulmonar', 1.0, -4, 28, 19, 4.6, { cor: 0.5 });
k('pulmon', 1.3, 20, 30, 17, 3.3, { cor: 0, pul: 1, luz: 1, ox: 0.02 }); // la espiral: la dirección da vueltas alrededor de -Z
k('', 1, 36, 0, 16, 3.1, { ox: 0.1 }); k('', 1, 0, -36, 16, 3.1, { ox: 0.28 }); k('', 1, -36, 0, 16, 3.1, { ox: 0.5 }); k('', 1, 0, 36, 16, 3.1, { ox: 0.72 }); k('', 1, 36, 0, 16, 3.1, { ox: 0.9 }); k('', 1, 0, -36, 16.5, 3.2, { ox: 1 });
k('venas', 1.1, -16, -8, 16, 3.8, { pul: 0.2 });
k('auricula2', 1, -4, 8, 14, 11, { cor: 1, pul: 0 }); k('mitral', 1.1, 10, -14, 14, 5.4); k('ventriculo2', 1.2, -8, -14, 12, 13.5); k('', 0.8, 0, 2, 11, 11.5);
k('aortica', 0.9, 0, 12, 21, 5.6, { cor: 0.6 }); // el empujón más fuerte
k('aorta', 1.0, 0, 30, 28, 6.0, { cor: 0 }); k('', 1, 4, 39, 27, 6.2); k('arco', 1, -14, 6, 25, 6.2); k('', 1, -12, -38, 24, 5.6); // el arco: arriba, por encima y abajo
k('cuello', 1, 12, 4, 20, 3.8); k('', 1, 20, 34, 18, 3.0); k('', 1, -20, 34, 17, 2.8); k('', 1, -34, 0, 16, 2.7); k('', 1, 6, 38, 15, 2.6);
k('capilares', 1, 36, 6, 13, 2.4, { cap: 0.5, lat: 170 }); k('', 1, 4, -37, 12, 2.3, { cap: 0.8 }); k('', 1, -36, 2, 11, 2.2, { cap: 1 }); k('', 1, 0, 37, 9.5, 2.1, { lat: 155 });
k('', 1, 34, -8, 8, 2.0); k('', 1.2, -16, -30, 6.5, 1.95, { lat: 140 }); k('', 1.3, -24, 16, 5, 1.9); k('', 1.5, 8, 10, 3.8, 1.95, { lat: 125, luz: 1 });
k('piel', 1.8, 0, 0, 2.6, 2.3, { lat: 112 }); k('fin', 2.6, 0, 0, 0.9, 6.8, { lat: 100, cap: 0.7 });

const CANALES = ['g', 'c', 'v', 'r', 'lat', 'ox', 'cor', 'pul', 'cap', 'luz'];
for (let i = 1; i < CLAVES.length; i++) for (const c of CANALES) CLAVES[i][c] ??= CLAVES[i - 1][c];

/** Curva que pasa por todas las claves sin irse de ninguna (PCHIP): en los extremos se para y a media cuesta sigue. */
function curva(T, Y) {
  const n = T.length, h = [], m = [], d = new Array(n).fill(0); for (let i = 0; i < n - 1; i++) { h[i] = T[i + 1] - T[i]; m[i] = (Y[i + 1] - Y[i]) / h[i]; }
  for (let i = 1; i < n - 1; i++) if (m[i - 1] * m[i] > 0) { const a = 2 * h[i] + h[i - 1], b = h[i] + 2 * h[i - 1]; d[i] = (a + b) / (a / m[i - 1] + b / m[i]); }
  return (i, t) => { const u = (t - T[i]) / h[i], w = u * u, z = w * u; return (2 * z - 3 * w + 1) * Y[i] + (z - 2 * w + u) * h[i] * d[i] + (3 * w - 2 * z) * Y[i + 1] + (z - w) * h[i] * d[i + 1]; };
}
const RAD = Math.PI / 180, rumbo = (g, c, v, o) => { const cc = Math.cos(c * RAD); o[0] = v * Math.sin(g * RAD) * cc; o[1] = v * Math.sin(c * RAD); o[2] = -v * Math.cos(g * RAD) * cc; return o; };

// ---- los tiempos: se estira o se encoge cada tramo hasta que su aceleración lateral queda en LATERAL ----
const TIEMPOS = (() => {
  const n = CLAVES.length, D = CLAVES.map((x) => x.dt), T = new Array(n), a = [0, 0, 0], b = [0, 0, 0], e = 0.02;
  const suma = () => { T[0] = 0; for (let i = 1; i < n; i++) T[i] = T[i - 1] + D[i]; };
  for (let vez = 0; vez < 40; vez++) {
    suma(); const [G, C, V] = ['g', 'c', 'v'].map((c) => curva(T, CLAVES.map((x) => x[c])));
    for (let i = 0; i < n - 1; i++) {
      let pico = 0; const q = 16; for (let j = 0; j < q; j++) { const t = T[i] + D[i + 1] * (j + 0.5) / q; rumbo(G(i, t - e), C(i, t - e), V(i, t - e), a); rumbo(G(i, t + e), C(i, t + e), V(i, t + e), b); pico = Math.max(pico, Math.hypot(b[0] - a[0], b[1] - a[1]) / (2 * e)); }
      D[i + 1] = Math.max(CLAVES[i + 1].dt, D[i + 1] * acota(pico / LATERAL, 0.85, 1.25));
    }
  }
  suma(); return T;
})();
export const FIN = TIEMPOS.at(-1);
/** Segundo del viaje (a tope y sin inclinarse) en que empieza cada sitio. */
export const T = Object.fromEntries(CLAVES.map((x, i) => [x.n, TIEMPOS[i]]).filter(([n]) => n));

const PASO = 0.25;
/** El trazado, por metros. `f` multiplica los giros a los lados: 1 si la vista no gira y más de 1 en la montaña rusa. */
export class Trazado {
  constructor(f = 1) {
    this.f = f; const E = 0.005, n = Math.ceil(FIN / E), K = Object.fromEntries(CANALES.map((c) => [c, curva(TIEMPOS, CLAVES.map((x) => x[c]))])), F = [], a = [0, 0, 0]; let i = 0, s = 0, x = 0, y = 0, z = 0, va = null, sig = 0;
    for (let j = 0; j <= n; j++) {
      const t = Math.min(j * E, FIN); while (i < CLAVES.length - 2 && TIEMPOS[i + 1] <= t) i++; const o = { t }; for (const c of CANALES) o[c] = K[c](i, t); o.g *= f; rumbo(o.g, o.c, o.v, a);
      if (va) { const h = t - va.t; x += (a[0] + va.a[0]) / 2 * h; y += (a[1] + va.a[1]) / 2 * h; z += (a[2] + va.a[2]) / 2 * h; const s1 = s + (o.v + va.v) / 2 * h; o.x = x; o.y = y; o.z = z; while (sig * PASO <= s1) { const u = (sig * PASO - s) / Math.max(1e-9, s1 - s), p = {}; for (const c of ['t', 'x', 'y', 'z', ...CANALES]) p[c] = va[c] + (o[c] - va[c]) * u; F.push(p); sig++; } s = s1; }
      else { o.x = o.y = o.z = 0; F.push({ ...o }); sig = 1; } o.a = [...a]; va = o;
    }
    this.n = F.length; this.largo = (this.n - 1) * PASO; for (const c of ['t', 'x', 'y', 'z', ...CANALES]) this[c] = Float64Array.from(F, (p) => p[c]);
    this.dx = new Float64Array(this.n); this.dy = new Float64Array(this.n); this.dz = new Float64Array(this.n); for (let q = 0; q < this.n; q++) { rumbo(this.g[q], this.c[q], 1, a); this.dx[q] = a[0]; this.dy[q] = a[1]; this.dz[q] = a[2]; }
    // hacia dónde mira la montaña rusa: el giro del tubo, promediado un poco por delante
    this.mira = new Float64Array(this.n); if (f !== 1) { const S = [0]; for (let q = 0; q < this.n; q++) S.push(S[q] + this.g[q] * RAD); for (let q = 0; q < this.n; q++) { const h = 2 + this.v[q] * 0.35, p = Math.max(0, Math.round(q - h * 0.55 / PASO)), u = Math.min(this.n - 1, Math.round(q + h * 1.45 / PASO)); this.mira[q] = (S[u + 1] - S[p]) / (u + 1 - p); } for (let v = 0; v < 2; v++) { const M = Float64Array.from(this.mira), w = 8; let ac = 0; const P = [0]; for (const m of M) P.push(ac += m); for (let q = 0; q < this.n; q++) { const p = Math.max(0, q - w), u = Math.min(this.n - 1, q + w); this.mira[q] = (P[u + 1] - P[p]) / (u + 1 - p); } } }
  }
  /** Valor de un canal en el metro s. */
  en(c, s) { const u = acota(s / PASO, 0, this.n - 1.0001), i = Math.floor(u), A = this[c]; return A[i] + (A[i + 1] - A[i]) * (u - i); }
  /** Sitio del eje en el metro s; antes del principio y después del final sigue recto. */
  punto(s, o) {
    const u = s / PASO; let i = Math.floor(u); if (i < 0 || i >= this.n - 1) { i = i < 0 ? 0 : this.n - 1; const d = s - i * PASO; o.x = this.x[i] + this.dx[i] * d; o.y = this.y[i] + this.dy[i] * d; o.z = this.z[i] + this.dz[i] * d; return o; }
    const w = u - i, w2 = w * w, w3 = w2 * w, a = 2 * w3 - 3 * w2 + 1, b = (w3 - 2 * w2 + w) * PASO, c = 3 * w2 - 2 * w3, d = (w3 - w2) * PASO, j = i + 1;
    o.x = a * this.x[i] + b * this.dx[i] + c * this.x[j] + d * this.dx[j]; o.y = a * this.y[i] + b * this.dy[i] + c * this.y[j] + d * this.dy[j]; o.z = a * this.z[i] + b * this.dz[i] + c * this.z[j] + d * this.dz[j]; return o;
  }
  /** Metro por el que se va en el segundo t del viaje previsto. */
  metro(t) { let a = 0, b = this.n - 1; while (b - a > 1) { const m = (a + b) >> 1; this.t[m] <= t ? a = m : b = m; } return (a + acota((t - this.t[a]) / Math.max(1e-9, this.t[b] - this.t[a]))) * PASO; }
}
export const RECTO = new Trazado(1), GIRO_RUSA = 1.5;
let rusa = null; /** El trazado de cada modo: el de la montaña rusa tuerce más, porque ahí la vista acompaña. */
export const trazado = (gira) => (gira ? rusa ??= new Trazado(GIRO_RUSA) : RECTO);
export const LARGO = RECTO.largo;
export const S = Object.fromEntries(Object.entries(T).map(([n, t]) => [n, RECTO.metro(t)]));
export const PIEL = LARGO + 6; // metro en que está la piel, por dentro

/** Lo que se puede apartar uno del eje del tubo sin rozar la pared, en metros. */
const HUECO = (() => { let A = Array.from({ length: Math.ceil(LARGO) + 2 }, (_, s) => 2.1 * (1 - Math.exp((1.70 - Math.min(RECTO.en('r', s - 4), RECTO.en('r', s), RECTO.en('r', s + 4))) / 1.7))); const w = 7; for (let vez = 0; vez < 2; vez++) A = A.map((_, i) => { let q = 0; for (let j = -w; j <= w; j++) q += A[acota(i + j, 0, A.length - 1)]; return q / (2 * w + 1); }); return A; })();
export const hueco = (s) => { const u = acota(s, 0, HUECO.length - 1.001), i = Math.floor(u); return HUECO[i] + (HUECO[i + 1] - HUECO[i]) * (u - i); };

export const VALVULAS = [['tricuspide', 3], ['pulmonar', 3], ['mitral', 2], ['aortica', 3]].map(([n, hojas]) => ({ n, hojas, s: S[n], r: RECTO.en('r', S[n]) }));
export const SITIOS = [[0, 'vena del brazo'], [S.susto, '¡ay!'], [S.cava, 'vena cava'], [S.auricula, 'aurícula der.'], [S.tricuspide, 'ventrículo der.'], [S.pulmonar, 'pulmones'], [S.venas, 'aurícula izq.'], [S.mitral, 'ventrículo izq.'], [S.aortica, 'aorta'], [S.cuello, 'cuello'], [S.capilares, 'mejilla'], [S.piel, 'la piel']];

/** Hacia qué lado tuerce el tubo en el metro s (derecha, arriba), de 0 a 1 según lo cerrada que sea la curva. */
export function dentroDe(s, o, z = RECTO) { const e = 2, a = acota(s - e, 0, LARGO), b = acota(s + e, 0, LARGO), h = Math.max(0.5, b - a); o.x = acota((z.en('g', b) - z.en('g', a)) * RAD / h * 16, -1, 1); o.y = acota((z.en('c', b) - z.en('c', a)) * RAD / h * 16, -1, 1); return o; }

// ---- con quién se cruza uno. Van a la mitad de deprisa que tú, así que se ven venir. Se colocan por tiempo: nunca más de 3 por segundo ----
const libre = (t) => ![S.tricuspide, S.pulmonar, S.mitral, S.aortica].some((s) => Math.abs(RECTO.metro(t) - s) < 9);
/** Glóbulos blancos: el que está por dentro de la curva estorba a quien ataja, y uno de cada tres va por el medio. */
export const BLANCOS = (() => { const L = [], o = {}; let n = 0; for (let t = 4.6; t < T.capilares - 0.6; t += t < T.cava ? 3.4 : 2.05) { if (!libre(t) || (t > T.calla - 0.4 && t < T.cava + 0.8)) continue; const s = RECTO.metro(t), r = RECTO.en('r', s), tam = 0.62 + 0.2 * azar(n + 40); dentroDe(s, o); let a = Math.atan2(o.y, o.x); if (Math.hypot(o.x, o.y) < 0.15) a = azar(n) * 6.283; const lejos = n % 3 === 1 ? 0.95 : Math.min(r - tam - 0.15, 2.05 + 0.3 * azar(n + 9)); if (n % 3 === 1) a += Math.PI; L.push({ s, x: Math.cos(a) * lejos, y: Math.sin(a) * lejos, tam }); n++; } return L; })();
/** Plaquetas: pequeñas y doradas, en grupos de tres. */
export const PLAQUETAS = (() => { const L = []; let n = 0; for (let t = 7.2; t < T.capilares; t += 2.9) { if (!libre(t) || (t > T.calla - 0.4 && t < T.cava + 0.8)) continue; const s = RECTO.metro(t), r = Math.min(4, RECTO.en('r', s)), a = azar(n + 70) * 6.283; for (let j = 0; j < 3; j++) L.push({ s: s + (j - 1) * 1.3, x: Math.cos(a + j * 0.7) * (r * 0.42 + 0.35 * j), y: Math.sin(a + j * 0.7) * (r * 0.42 + 0.2 * j), tam: 0.17 + 0.08 * azar(n * 3 + j), grupo: n }); n++; } return L; })();
