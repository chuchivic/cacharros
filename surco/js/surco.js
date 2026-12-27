// El trazado: convierte lo analizado en un surco. Sin three ni DOM.
// Todo depende de una sola cosa, el «tiempo de surco» T: segundos de disco que han pasado bajo la aguja. Lo da el sonido (js/reloj.js).
//   T = 0 la aguja está arriba · CONTACTO toca · MUSICA empieza la canción · fin acaba · bucle empieza el surco final, que se repite.
// De T salen los metros recorridos (s), la altura de quien va montado (y) y el relieve. y = 0 es la cara del disco; el fondo es negativo.
import { HZ, VUELO, HZ_ONDA } from './analisis.js';
import { acota, suave, mezcla, suaviza, azar } from './util.js';

export const CONTACTO = 7, MUSICA = 10.2, SALIDA = 6, VUELTA = 1.8; // s. Una vuelta a 33 1/3 dura 1,8 s
export const CALLE = 26, V_FINAL = 14, ARRIBA = 27; // m entre surcos; m/s en el surco final; altura desde la que baja la aguja
export const LABIO = -1; // a esta altura, como mucho, acaba un trampolín
// El arañazo: el surco se vuelve somero, la aguja se sale por una raya hasta el surco de dentro (a la izquierda) y allí se vuelve a ahondar.
export const RAYA = { somero: -0.3, canal: 0.04, vista: 0.05, lejos: 1.2 }; // m: fondo a los lados de la raya, fondo de la raya y altura de quien va montado, fija mientras cruza · s entre su cuesta y la rampa de un salto
export const MODO = {
  gas: { v0: 24, v1: 70, salto: 1, colina: 1, viñeta: 0, raya: 2.0, cuesta: 2.3, prisa: 1.35, lado: 38 },
  calma: { v0: 13, v1: 34, salto: 0.6, colina: 0.5, viñeta: 1, raya: 3.2, cuesta: 3.2, prisa: 1.15, lado: 16 },
}; // prisa: lo más que gira el disco al acelerar, en veces · lado: m/s² que aguanta la vista de lado
const AGUANTA = { suelo: 13.8, rampa: 31.8 }, PISA = 1.11; // m/s² en vertical, en marcha y en rampas (los límites son 14 y 32) · lo más deprisa que entra el acelerón, por segundo (js/plato.js)

// ---- sección del surco (la misma cuenta está en GLSL_SURCO, js/canon.js: si se toca una, tocar la otra) ----
/** Media anchura a h metros del fondo, sin relieve. Abajo es estrecho: la pared queda a mano. */
export const ancho = (h) => (h < 1.2 ? 0.45 + 0.55 * h : 1.11 + 0.95 * (h - 1.2));
/** Cuánto sale la pared hacia dentro con el relieve a tope. Nunca a la altura de quien va sentado. */
export const bulto = (h) => 2.1 * suave(1.0, 4.4, h);
/** Vaivén lateral del surco. */
export const eje = (s) => 2.6 * Math.sin(s / 70) + 1.4 * Math.sin(s / 31 + 1);

/** Un golpe es una colina corta con la cima justo en el golpe: sube antes, para que se vea venir, y cae después. */
const ANTES = 0.10, DESPUES = 0.26;
const loma = (d) => (d < 0 ? 0.5 + 0.5 * Math.cos(Math.PI * Math.min(1, -d / ANTES)) : 0.5 + 0.5 * Math.cos(Math.PI * Math.min(1, d / DESPUES)));
const hermite = (y0, v0, y1, v1, T, t) => { const u = t / T, a = u * u, b = a * u; return (2 * b - 3 * a + 1) * y0 + (b - 2 * a + u) * T * v0 + (3 * a - 2 * b) * y1 + (b - a) * T * v1; };

export class Surco {
  constructor(A, modo = 'gas') {
    const M = this.modo = MODO[modo] ?? MODO.gas; this.a = A; this.fin = MUSICA + A.dura; this.bucle = this.fin + SALIDA;
    const N = this.n = Math.ceil((this.bucle + VUELTA) * HZ) + 2, i0 = Math.round(MUSICA * HZ), nuevo = () => new Float32Array(N);
    const de = (a) => { const x = nuevo(); x.set(a.subarray(0, Math.min(a.length, N - i0)), i0); return x; };
    this.golpes = A.golpes.map((g) => ({ T: g.t + MUSICA, f: g.f })); this.platillos = A.platillos.map((g) => ({ T: g.t + MUSICA, f: g.f }));

    // ---- velocidad: la energía de la canción ----
    const E = suaviza(de(A.energia), HZ * 0.5), v = nuevo();
    for (let i = 0; i < N; i++) { const T = i / HZ, dentro = suave(MUSICA - 2.4, MUSICA + 0.6, T) * (1 - suave(this.fin - 1.5, this.fin + 2.5, T)); v[i] = mezcla(mezcla(5, V_FINAL, suave(0, CONTACTO, T)), M.v0 + (M.v1 - M.v0) * E[i] ** 1.2, dentro); }
    this.v = v; this.s = new Float64Array(N); for (let i = 1; i < N; i++) this.s[i] = this.s[i - 1] + (v[i] + v[i - 1]) / 2 / HZ;

    // ---- relieve ----
    const gol = this.gol = nuevo();
    for (const g of this.golpes) for (let i = Math.max(0, Math.ceil((g.T - ANTES) * HZ)); i < Math.min(N, (g.T + DESPUES) * HZ); i++) gol[i] = Math.max(gol[i], loma(i / HZ - g.T) * (0.45 + 0.55 * g.f));
    const bL = de(A.bajoL), bR = de(A.bajoR), mL = de(A.medL), mR = de(A.medR); this.med = suaviza(mL.map((x, i) => (x + mR[i]) / 2), 6);
    const pared = (b, m) => b.map((x, i) => Math.min(1.15, 0.72 * gol[i] + 0.16 * x + 0.34 * m[i]));
    this.izq = pared(bL, mL); this.der = pared(bR, mR); this.alto = de(A.alto);

    // ---- altura: colinas lentas de grave, trampolines y vuelos ----
    const col = de(A.colina), media = suaviza(col, HZ * 2.5), y = nuevo(), piso = nuevo();
    let c = nuevo(); for (let i = 0; i < N; i++) { const T = i / HZ, d = suave(MUSICA, MUSICA + 2, T) * (1 - suave(this.fin - 2, this.fin, T)); c[i] = acota((col[i] - media[i]) * 8, -2.1, 2.1) * d * M.colina - 5 - 1.2 * d; }
    // el cañón se ahonda antes y después de cada salto: así la rampa es larga y no hace falta un tirón
    for (const q of A.saltos) { const a = q.t0 + MUSICA, b = q.t1 + MUSICA; for (let i = Math.max(0, Math.floor((a - 3) * HZ)); i < Math.min(N, (b + 3) * HZ); i++) { const T = i / HZ, w = suave(a - 2.6, a - 0.9, T) * (1 - suave(b + 0.9, b + 2.6, T)); c[i] = mezcla(c[i], -7.6, w); } }
    c = suaviza(c, HZ * 0.2); y.set(c); piso.set(c); const raya = this.raya = this.elige(A, M), somero = nuevo();
    if (raya) for (let i = Math.floor(raya.Ta * HZ); i <= raya.Tb * HZ; i++) { // mientras cruza, la altura no cambia: la vista sólo va de lado
      const T = i / HZ, w = somero[i] = suave(raya.Ta, raya.T0 - 0.05, T) * (1 - suave(raya.T1 + 0.05, raya.Tb, T)); y[i] = mezcla(c[i], RAYA.vista, w); piso[i] = mezcla(c[i], RAYA.somero, w) + (RAYA.canal - RAYA.somero) * suave(raya.T0, raya.T0 + 0.2, T) * (1 - suave(raya.T1 - 0.2, raya.T1, T));
    }
    const D = (i) => (c[acota(i + 1, 0, N - 1)] - c[acota(i - 1, 0, N - 1)]) * HZ / 2;
    this.saltos = A.saltos.map((q) => ({ T0: q.t0 + MUSICA, T1: q.t1 + MUSICA }));
    for (const q of this.saltos) {
      const T = q.T1 - q.T0, r = VUELO.rampa, a = Math.round((q.T0 - r) * HZ), b = Math.round((q.T1 + r) * HZ), ta = a / HZ, tb = b / HZ;
      const vy = Math.min(7.3 * T, 15) * M.salto, y0 = Math.min(LABIO, c[a] + vy * r * 0.5), y1 = Math.min(LABIO, c[b] + vy * r * 0.5); // rampas de curvatura pareja
      const g = 2 * (vy * T - (y1 - y0)) / (T * T), cae = vy - g * T; q.alto = vy * vy / (2 * g) + y0; // metros sobre la cara del disco
      for (let i = a; i <= b; i++) {
        const t = i / HZ;
        if (t < q.T0) piso[i] = y[i] = hermite(c[a], D(a), y0, vy, q.T0 - ta, t - ta);
        else if (t > q.T1) piso[i] = y[i] = hermite(y1, cae, c[b], D(b), tb - q.T1, t - q.T1);
        else { const u = t - q.T0; y[i] = y0 + vy * u - g * u * u / 2; piso[i] = mezcla(u < T / 2 ? y0 : y1, -9.5, suave(0, 0.2, u) * suave(0, 0.2, T - u)); }
      }
    }
    for (let i = 0; i < N; i++) { const T = i / HZ; if (T < CONTACTO) y[i] = piso[i] + ARRIBA * (1 - suave(1.2, CONTACTO, T)); }
    this.y = y; this.yp = piso; // yp: el fondo sin los golpes, que es por donde va la persona
    const vuela = (T) => this.saltos.some((q) => T > q.T0 && T < q.T1); this.fondo = piso.map((h, i) => h + 0.3 * gol[i] * (vuela(i / HZ) ? 0 : 1 - somero[i])); // lo que se ve y lo que pisa el diamante

    // el surco final se repite: una vuelta y otra
    this.sBucle = this.lee(this.s, this.bucle); this.largoVuelta = V_FINAL * VUELTA;

    if (raya) for (const [m, t] of [['sa', 'Ta'], ['s0', 'T0'], ['s1', 'T1'], ['sb', 'Tb']]) raya[m] = this.metros(raya[t]);
    // ---- pelusas en mitad del camino: en golpes fuertes, lejos de los saltos ----
    this.pelusas = []; let ult = CONTACTO; for (const g of this.golpes) if (g.f > 0.5 && g.T - ult > 5.5 && this.saltos.every((q) => g.T < q.T0 - 1.6 || g.T > q.T1 + 1.4) && !(raya && g.T > raya.Ta && g.T < raya.Tb + 0.5)) { this.pelusas.push({ T: g.T, s: this.metros(g.T) }); ult = g.T; }
    for (const q of this.saltos) { q.s0 = this.metros(q.T0); q.s1 = this.metros(q.T1); }
    this.tope = this.limita(M);
    // ---- gravilla: cada platillo suelta la suya, a los dos lados (en lo somero no: daría en las piernas) ----
    this.grava = []; this.platillos.forEach((p, i) => { if (this.lee(somero, p.T) > 0.4) return; const s = this.metros(p.T), n = 2 + Math.round(4 * p.f); for (let k = 0; k < n; k++) { const h = i * 16 + k; this.grava.push({ s: s + (azar(h) - 0.5) * 1.6, lado: (k + i) % 2 ? 1 : -1, q: 0.1 + 0.85 * azar(h + 9001) ** 1.3, tam: (0.05 + 0.13 * azar(h + 17001)) * (0.6 + 0.8 * p.f), T: p.T }); } }); this.grava.sort((a, b) => a.s - b.s);
  }
  /** Dónde va el arañazo, uno por canción: en un golpe fuerte y lejos de los saltos. null si no cabe. Ta y Tb: donde empieza y acaba lo somero. */
  elige(A, M) {
    let mejor = null, nota = 0; for (const g of this.golpes) {
      if (g.f < 0.5) continue; const fin = this.golpes.find((o) => o.T >= g.T + M.raya && o.T <= g.T + M.raya * 1.25), T0 = g.T, T1 = fin ? fin.T : T0 + M.raya, Ta = T0 - M.cuesta, Tb = T1 + M.cuesta; if (Ta < MUSICA + 2 || Tb > this.fin - 2) continue;
      const aire = Math.min(9, ...A.saltos.map((q) => (q.t0 + MUSICA > T0 ? q.t0 + MUSICA - VUELO.rampa - Tb : Ta - q.t1 - MUSICA - VUELO.rampa))); if (aire < RAYA.lejos - VUELO.rampa) continue;
      const p = g.f * (0.4 + 0.6 * this.lee(this.v, T0) / M.v1) * (0.4 + 0.6 * suave(0, 4, aire)); if (p > nota) { nota = p; mejor = { T0, T1, Ta, Tb }; }
    } return mejor;
  }
  /** Cuántas veces más deprisa puede girar el disco en cada T sin que la vista pase de lo que aguanta: a 1,35 de velocidad, 1,35² de aceleración.
   *  Cada salto y el arañazo llevan un solo valor de punta a punta, para que el disco no cabecee, y se llega a él poco a poco y antes de tiempo. */
  limita(M) {
    const N = this.n, d = 4, h = d / HZ, X = Float64Array.from(this.s, (s) => this.eje(s)), P = M.prisa; let c = new Float32Array(N).fill(P);
    const cabe = (l, i, max) => { const a = Math.abs(l[i + d] - 2 * l[i] + l[i - d]) / (h * h), b = PISA * Math.abs(l[i + d] - l[i - d]) / (2 * h); return a * P * P + b * (P - 1) <= max ? P : Math.max(1, (Math.sqrt(b * b + 4 * a * (max + b)) - b) / (2 * a)); };
    for (let i = d; i < N - d; i++) { const T = i / HZ; if (Math.abs(T - CONTACTO) > 0.1) c[i] = Math.min(cabe(this.y, i, this.saltos.some((q) => T > q.T0 - 0.85 && T < q.T1 + 0.85) ? AGUANTA.rampa : AGUANTA.suelo), cabe(X, i, M.lado - 0.2)); }
    for (const [a, b] of [...this.saltos.map((q) => [q.T0 - VUELO.rampa, q.T1 + VUELO.rampa]), ...(this.raya ? [[this.raya.T0, this.raya.T1]] : [])]) { const i = Math.max(0, Math.floor(a * HZ)), j = Math.min(N, Math.ceil(b * HZ) + 1); c.fill(c.subarray(i, j).reduce((x, y) => Math.min(x, y)), i, j); }
    const sigma = 0.33 * HZ, R = 3 * sigma; for (let v = 0; v < R;) { const k = Math.min(2 * v + 1, R - v), x = c; c = x.map((y, i) => Math.min(y, x[Math.max(0, i - k)], x[Math.min(N - 1, i + k)])); v += k; } // el mínimo de alrededor: así, al suavizar, nunca se pasa
    return suaviza(c, sigma);
  }
  /** Metros que el arañazo ha llevado el surco hacia un lado en el metro s: de 0 a -CALLE. Es función del metro, así que va con T, también frenando. */
  cruce(s) { const r = this.raya; return r ? -CALLE * (0.5 - 0.5 * Math.cos(Math.PI * acota((s - r.s0) / (r.s1 - r.s0)))) : 0; }
  /** Por dónde va el centro del surco: el vaivén y el arañazo. */
  eje(s) { return eje(s) + this.cruce(s); }
  /** Rehace un surco que viene del obrero: allí se calcula, para no parar la página. */
  static de(datos, A) { return Object.assign(Object.create(Surco.prototype), datos, { a: A }); }
  /** Lee una tabla en T, con interpolación. */
  lee(a, T) { const x = acota(T * HZ, 0, this.n - 1.001), i = Math.floor(x); return a[i] + (a[i + 1] - a[i]) * (x - i); }
  /** Dentro de las tablas: el surco final vuelve siempre sobre sí mismo. */
  pliega(T) { return T > this.bucle ? this.bucle + (T - this.bucle) % VUELTA : T; }
  metros(T) { return T > this.bucle ? this.sBucle + (T - this.bucle) * V_FINAL : this.lee(this.s, T); }
  /** La cuenta contraria: en qué instante pasa la aguja por el metro s. */
  instante(s) {
    if (s <= 0) return s / this.v[0]; if (this.sBucle && s > this.sBucle) return this.bucle + (s - this.sBucle) / V_FINAL;
    let a = 0, b = this.n - 1; while (b - a > 1) { const m = (a + b) >> 1; if (this.s[m] <= s) a = m; else b = m; } return (a + (s - this.s[a]) / (this.s[b] - this.s[a])) / HZ;
  }
  /** Por dónde va la persona en T. */
  en(T, o = {}) { const q = this.pliega(Math.max(0, T)); o.s = this.metros(Math.max(0, T)); o.v = this.lee(this.v, q); o.y = this.lee(this.y, q); o.vy = (this.lee(this.y, q + 0.01) - this.lee(this.y, q - 0.01)) / 0.02; o.fondo = this.lee(this.fondo, q); o.gol = this.lee(this.gol, q); return o; }
  /** El relieve en el metro s, que es lo que se manda a la tarjeta gráfica. */
  relieve(s, o = {}) {
    const T = this.instante(s), q = Math.max(0, this.pliega(T)); o.T = T; o.fondo = this.lee(this.fondo, q); o.izq = this.lee(this.izq, q); o.der = this.lee(this.der, q); o.alto = this.lee(this.alto, q); o.med = this.lee(this.med, q); o.gol = this.lee(this.gol, q);
    o.marca = T > this.bucle - 0.05 ? Math.max(0, 1 - Math.abs(((s - this.sBucle + this.largoVuelta / 2) % this.largoVuelta) - this.largoVuelta / 2) / 0.6) : 0; return o;
  }
  /** Media anchura real de la pared (lado -1 izquierda, 1 derecha) en el metro s, a la altura y respecto a la cara del disco. */
  pared(s, y, lado) { const r = this.relieve(s, this.tmp ??= {}), h = y - r.fondo; return y > 0 || h < 0 ? Infinity : ancho(h) - bulto(h) * (lado < 0 ? r.izq : r.der); }
  /** La onda de verdad (-1..1) en T: lo que la pared lleva grabado. */
  onda(T, lado) { const a = lado < 0 ? this.a.ondaL : this.a.ondaR; return (a[Math.round((T - MUSICA) * HZ_ONDA)] ?? 0) / 127; }
}
