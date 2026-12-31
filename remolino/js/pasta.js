// La pasta: el óleo de Aprender a mirar (la copia de Mancha, sin tocar) con otra manera de moverlo.
// Los pigmentos, la mezcla (Kubelka-Munk, ocho bandas) y el color de una capa fina son los del motor. Su pincel no sirve para remover:
// cada cerda tiene un tope de carga y en un pegote gordo se perdería pintura. Aquí la espátula arrastra la pasta con un flujo sin divergencia,
// carga un poco en el filo y empuja el resto por delante; la cantidad total no cambia. Sin three ni DOM: corre en un obrero y en las pruebas de Node.
import './ventana.js';
import '../../mancha/js/pintura.js';
import { W, H, MM, COL, FIL } from './pasta-medidas.js';
const { PIG, Superficie, azar, lim } = globalThis.Pintura, C = 9, B = 8;

const LX = W / 32, LY = H / 32, FINA = 1e-4, AREA = 2.7; // puntos de losa que ocupa cada casilla de la hoja
const nada = { getContext: () => null, addEventListener() {} };
const RAYAS = (() => { const r = azar(23), a = Float32Array.from({ length: 256 }, () => r()); return (x) => { const i = Math.floor(x), t = x - i; return a[i & 255] * (1 - t) + a[(i + 1) & 255] * t; }; })();

/** El montón de la hoja no sube liso: bultos fijos, y nada en los bordes. */
const MONTE = Float32Array.from({ length: COL * FIL }, (_, n) => { const i = n % COL, j = n / COL | 0, p = (i + 0.5) / COL * 2 - 1; return (0.75 + 0.5 * RAYAS(i * 0.23 + 9 + j * 0.11)) * (1 - p ** 4); });

export class Pasta {
  constructor() {
    this.S = new Superficie({ ...nada, getContext: (t) => (t === '2d' ? {} : null) }, W, H, { fondo: PIG.blanco }); this.marmol();
    this.losetas = new Uint8Array(LX * LY); this.psi = new Float32Array(0); this.nh = new Float32Array(0); this.nk = new Float32Array(0); this.fila = new Float32Array(FIL); this.utiles = {}; this.aire = {}; this.dureza = 0.6; this.prisa = 1; this.sem = 7;
  }
  /** Mármol oscuro con vetas claras, para que el blanco destaque. Va en el fondo: así se ve también debajo de las capas finas. */
  marmol() {
    const r = azar(4), G = 64, a = Float32Array.from({ length: G * G }, () => r()), n = (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, s = u * u * (3 - 2 * u), t = v * v * (3 - 2 * v), q = (p, o) => a[((o % G + G) % G) * G + (p % G + G) % G]; return (q(i, j) * (1 - s) + q(i + 1, j) * s) * (1 - t) + (q(i, j + 1) * (1 - s) + q(i + 1, j + 1) * s) * t; };
    const f = (x, y) => n(x, y) * 0.5 + n(x * 2.1, y * 2.1) * 0.27 + n(x * 4.3, y * 4.3) * 0.15 + n(x * 9, y * 9) * 0.08, { sec } = this.S;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const u = x / 190, v = y / 190, c = f(u + 9, v + 3), d = Math.abs(f(u * 0.8 + c * 1.6, v * 0.8 + c * 1.1) - 0.5), e = Math.abs(f(u * 1.7 + 30 + c, v * 1.7 + 11) - 0.5);
      const g = 0.085 + 0.05 * c + 0.30 * Math.exp(-d * 60) * c * c * 1.8 + 0.05 * Math.exp(-e * 90);
      for (let b = 0; b < B; b++) sec[(y * W + x) * B + b] = Math.round(255 * Math.sqrt(lim(g * (1.04 - 0.012 * b), 0.03, 0.9)));
    }
  }
  /** 0 cremoso, 1 espeso. Lo cremoso arrastra la pasta de alrededor y se asienta; lo espeso solo se mueve donde se toca y aguanta cuestas de unos 70 grados. */
  set dureza(d) { this.dur = lim(d, 0, 1); this.CEDE = 0.45 + 1.25 * this.dur; this.flujo = 0.5 - this.dur; }
  get dureza() { return this.dur; }
  /** Al ablandarla, lo que ya hay en la losa se asienta. */
  asienta() { this.cede(0, 0, W, H, 3); this.toca(0, 0, W, H); }
  /** Se apunta por losetas de 32 × 32: una pasada larga en diagonal no obliga a rehacer todo el rectángulo que la contiene. */
  toca(x0, y0, x1, y1) { const a = Math.max(0, x0 >> 5), b = Math.min(LX - 1, Math.ceil(x1) - 1 >> 5), c = Math.max(0, y0 >> 5), d = Math.min(LY - 1, Math.ceil(y1) - 1 >> 5); for (let j = c; j <= d; j++) for (let i = a; i <= b; i++) this.losetas[j * LX + i] = 1; }
  get rects() { const R = [], { losetas: l } = this; for (let j = 0; j < LY; j++) for (let i = 0; i < LX; i++) if (l[j * LX + i]) { const a = i; while (i < LX && l[j * LX + i]) i++; const u = R.find((r) => r[3] === j * 32 && r[0] === a * 32 && r[2] === i * 32); if (u) u[3] += 32; else R.push([a * 32, j * 32, i * 32, j * 32 + 32]); } return R; }
  /** Lo que ha cambiado, ya en color: [{ x, y, w, h, rgb, alto }]. */
  recoge() {
    const { S } = this, L = this.rects.map(([x, y, X, Y]) => {
      this.colorea(x, y, X, Y); const w = X - x, h = Y - y, rgb = new Uint8Array(w * h * 4), alto = new Float32Array(w * h);
      for (let j = 0; j < h; j++) { const p = (y + j) * W + x; rgb.set(S.rgb.subarray(p * 4, (p + w) * 4), j * w * 4); alto.set(S.h.subarray(p, p + w), j * w); } return { x, y, w, h, rgb, alto };
    }); this.losetas.fill(0); return L;
  }
  seca(id) { const U = this.utiles[id]; if (U) { U.v.fill(0); U.total = 0; U.nuevo = true; } }
  /** El color del motor, salvo donde no hay pintura: ahí el mármol no cambia y se copia. */
  colorea(x0, y0, x1, y1) {
    const { S } = this, { h, rgb } = S; if (!this.pelada) { S.colorea(0, 0, W, H); this.pelada = new Uint32Array(rgb.slice().buffer); if (h.some((v) => v > 0)) { const q = S.h; S.h = new Float32Array(W * H); S.colorea(0, 0, W, H); this.pelada = new Uint32Array(rgb.slice().buffer); S.h = q; } }
    const T = new Uint32Array(rgb.buffer); for (let y = y0; y < y1; y++) for (let x = x0; x < x1;) { const n = y * W + x; if (h[n] <= 0.002) { T[n] = this.pelada[n]; x++; continue; } let e = x + 1; while (e < x1 && h[y * W + e] > 0.002) e++; S.colorea(x, y, e, y + 1); x = e; }
  }
  /** Lo limpiado se guarda, por si ha sido sin querer. */
  recupera() { const a = this.antes; if (!a) return false; this.S.h.set(a.h); this.S.k.set(a.k); this.antes = null; this.aire = {}; this.toca(0, 0, W, H); return true; }
  limpia() { if (this.S.h.some((v) => v > 0.002)) this.antes = { h: this.S.h.slice(), k: this.S.k.slice() }; this.S.h.fill(0); this.aire = {}; this.toca(0, 0, W, H); }

  /** Lo que lleva la hoja, si ha cambiado: altura en mm y color sRGB lineal de cada casilla. */
  hoja(id) { const U = this.utiles[id]; if (!U?.nuevo) return null; U.nuevo = false; const c = new Float32Array(COL * FIL * 3), { q } = U; let s = 0; for (let n = 0; n < COL * FIL; n++) { s += U.v[n]; if (U.v[n] > 0.02) c.set(globalThis.Pintura.lineal(U.q.subarray(n * C, n * C + C)), n * 3); } return { v: U.v.slice(), c, lleva: s / (COL * FIL) }; }

  /** Un trozo de chorro: `mm` de altura en el centro. Cae encima, así que tapa el color que hubiera. */
  chorro(x, y, r, color, mm) {
    const { h, k } = this.S, q = PIG[color], x0 = Math.max(0, Math.ceil(x - r)), x1 = Math.min(W - 1, Math.floor(x + r)), y0 = Math.max(0, Math.ceil(y - r)), y1 = Math.min(H - 1, Math.floor(y + r));
    for (let j = y0; j <= y1; j++) for (let i = x0; i <= x1; i++) { const d = ((i - x) ** 2 + (j - y) ** 2) / (r * r); if (d >= 1) continue; const n = j * W + i, m = mm * Math.sqrt(1 - d), t = m / (m + Math.min(h[n], 0.34) * 0.55 + 1e-5); for (let b = 0; b < C; b++) k[n * C + b] += (q[b] - k[n * C + b]) * t; h[n] += m; }
    this.cede(x - r * 2, y - r * 2, x + r * 2, y + r * 2, 2); this.toca(x - r * 2, y - r * 2, x + r * 2, y + r * 2);
  }

  azar() { this.sem = Math.imul(this.sem, 1664525) + 1013904223 | 0; return (this.sem >>> 8) / 16777216; }
  /** De (ax, ay) a (bx, by). o: ancho y largo del filo (en puntos, la mitad), giro del filo, aprieta (0..1) y, si es una hoja, `alza` y `sube` (ver `postura`). */
  arrastra(ax, ay, bx, by, o) {
    const l = Math.hypot(bx - ax, by - ay); if (l < 0.05) return;
    // despacio, pasos cortos y finos; deprisa, o si el obrero va apurado (`prisa`), más largos: así un gesto rápido no cuesta mucho más que uno lento
    const sub = lim(l / 8, 1.5, 4) * this.prisa * Math.min(1, o.largo / 11), n = Math.max(1, Math.ceil(l / Math.max(4.6, sub * 2))), m = Math.max(1, Math.round(l / n / sub));
    for (let i = 0; i < n; i++) this.paso(ax + (bx - ax) * i / n, ay + (by - ay) * i / n, (bx - ax) / n, (by - ay) / n, o, m);
  }
  paso(x, y, dx, dy, o, m = 3) {
    o = this.postura(o, dx, dy); const { ancho, largo } = o, { h } = this.S, fluido = this.flujo > 0.01, C1 = Math.abs(Math.cos(o.giro)), S1 = Math.abs(Math.sin(o.giro)), E = Math.max(ancho, largo) * 2.1 + 3, Ex = fluido ? E : C1 * ancho + S1 * largo + 10, Ey = fluido ? E : S1 * ancho + C1 * largo + 10, x0 = Math.max(0, Math.floor(x - Ex)), y0 = Math.max(0, Math.floor(y - Ey)), x1 = Math.min(W - 1, Math.ceil(x + Ex)), y1 = Math.min(H - 1, Math.ceil(y + Ey)), w = x1 - x0 + 1, a = y1 - y0 + 1, n = w * a;
    if (w < 3 || a < 3) return; if (this.nh.length < n) { this.psi = new Float32Array(n * 2); this.nh = new Float32Array(n * 2); this.nk = new Float32Array(n * 2 * C); }
    let hay = 0; for (let j = y0; j <= y1; j++) for (let i = x0, p = j * W + x0; i <= x1; i++, p++) if (h[p] > hay) hay = h[p]; if (hay < 0.004 && !this.utiles[o.id ?? 0]) return;
    if (o.puas) { if (hay < 0.004) return; for (let t = 1; t <= m; t++) this.peina(x + dx * t / m, y + dy * t / m, dx / m, dy / m, o); this.cede(x0, y0, x1, y1, 1); this.sinGrano(x0, y0, x1, y1); this.toca(x0, y0, x1 + 1, y1 + 1); return; }
    if (fluido) this.fluye(x, y, dx, dy, o, x0, y0, w, a);
    for (let t = 1; t <= m; t++) this.raspa(x + dx * t / m, y + dy * t / m, dx / m, dy / m, o); { const U = this.utiles[o.id ?? 0]; this.acomoda(U, Math.min(1, Math.hypot(dx, dy) / largo), o.plano, o.cabe ?? 11); U.nuevo = true; } this.cede(x0, y0, x1, y1, 1); this.sinGrano(x0, y0, x1, y1); this.toca(x0, y0, x1 + 1, y1 + 1);
  }
  /** Cómo trabaja la hoja en este paso. `alza`: lo que se levanta de la losa, en radianes; `sube`: hacia dónde sube, en ángulo.
      Contra la cuesta es una pala: el filo entra por debajo y carga. A favor pisa la pasta: apenas carga, y extiende. Sin `alza` (el dedo) da igual hacia dónde se vaya. */
  postura(o, dx, dy) {
    const { alza, sube } = o; if (alza == null) return { ...o, plano: o.plano ?? 0.4, carga: 1 - 0.5 * (o.plano ?? 0.4), cuna: 0 };
    const s = (a, b, v) => { const t = lim((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, gx = Math.cos(sube), gy = Math.sin(sube), favor = (dx * gx + dy * gy) / Math.hypot(dx, dy), tumbada = 1 - s(0.1, 0.35, alza);
    return { ...o, gx, gy, plano: Math.max(tumbada, 0.85 * s(-0.1, 0.8, favor) * (1 - 0.6 * s(0.8, 1.4, alza))), carga: 1.25 * s(0.05, 0.35, alza) * (1 - 0.5 * s(0.9, 1.45, alza)) * lim(0.4 - 0.6 * favor, 0.04, 1), cuna: Math.max(0, favor) * Math.tan(Math.min(alza, 0.9)) * MM };
  }
  fluye(x, y, dx, dy, { ancho, largo, giro }, x0, y0, w, a) {
    const { h, k } = this.S, c = Math.cos(giro), s = Math.sin(giro), { psi, nh, nk } = this;
    // el flujo sale de una función de corriente: por eso ni crea ni pierde pasta. Junto al canto de la losa se apaga y nada se sale.
    for (let j = 0; j < a; j++) for (let i = 0; i < w; i++) { const X = x0 + i, Y = y0 + j, u = X - x, v = Y - y, p = (u * c + v * s) / ancho, q = (-u * s + v * c) / largo, m = Math.min(X, W - 1 - X, Y, H - 1 - Y) / 10, z = p * p + q * q; psi[j * w + i] = z > 5 ? 0 : this.flujo * (dx * v - dy * u) * Math.exp(-z * Math.sqrt(Math.sqrt(z)) * 0.8) * (m < 1 ? m * m * (3 - 2 * m) : 1); }
    for (let j = 0; j < a; j++) for (let i = 0; i < w; i++) {
      const n0 = j * w + i, p0 = (y0 + j) * W + x0 + i; let vx = 0, vy = 0; if (i && j && i < w - 1 && j < a - 1) { vx = (psi[n0 + w] - psi[n0 - w]) / 2; vy = -(psi[n0 + 1] - psi[n0 - 1]) / 2; }
      if (vx * vx + vy * vy < 4e-4) { nh[n0] = h[p0]; for (let b = 0; b < C; b++) nk[n0 * C + b] = k[p0 * C + b]; continue; }
      const X = lim(i - vx, 0, w - 1.001), Y = lim(j - vy, 0, a - 1.001), I = X | 0, J = Y | 0, fx = X - I, fy = Y - J, q = (y0 + J) * W + x0 + I, h0 = h[q] * (1 - fx) * (1 - fy), h1 = h[q + 1] * fx * (1 - fy), h2 = h[q + W] * (1 - fx) * fy, h3 = h[q + W + 1] * fx * fy, T = h0 + h1 + h2 + h3; nh[n0] = T;
      if (T > FINA) { const Z = 1 / T, Q = q * C, V = (q + W) * C; for (let b = 0; b < C; b++) nk[n0 * C + b] = (k[Q + b] * h0 + k[Q + C + b] * h1 + k[V + b] * h2 + k[V + C + b] * h3) * Z; } else for (let b = 0; b < C; b++) nk[n0 * C + b] = k[p0 * C + b];
    }
    // lo poco que se gana o se pierde al interpolar se devuelve, para que la cuenta salga siempre
    let antes = 0, luego = 0; for (let j = 0; j < a; j++) for (let i = 0, p = (y0 + j) * W + x0, q = j * w; i < w; i++) { antes += h[p + i]; luego += nh[q + i]; } const aj = luego > FINA ? antes / luego : 1;
    for (let j = 0; j < a; j++) { const p = (y0 + j) * W + x0, q = j * w; for (let i = 0; i < w; i++) h[p + i] = nh[q + i] * aj; k.set(nk.subarray(q * C, (q + w) * C), p * C); }
  }
  /** La hoja lleva pasta encima, en una rejilla de COL × FIL casillas (la fila 0 es la punta), con altura en mm y color.
      `plano`: 1 apoyada plana, que extiende; 0 de canto, que rasca y carga. Debajo del filo cabe una capa: lo que sobra sube a la hoja hasta llenarla
      y el resto se empuja por delante; donde falta, la hoja lo pone. El filo tiene mellas, que dejan surcos. */
  raspa(x, y, dx, dy, o) {
    const { h, k } = this.S, { ancho, largo, giro, aprieta, plano, carga, cuna, gx, gy, cabe = 11 } = o, c = Math.cos(giro), s = Math.sin(giro), U = this.utiles[o.id ?? 0] ??= { v: new Float32Array(COL * FIL), q: new Float32Array(COL * FIL * C) }, d = Math.hypot(dx, dy), ux = dx / d, uy = dy / d, f = Math.min(1, d / largo), dur = this.dur, Ex = Math.abs(c) * ancho + Math.abs(s) * largo, Ey = Math.abs(s) * ancho + Math.abs(c) * largo, T = U.total ?? 0, lleno = Math.min(1, T / (COL * FIL * cabe * 0.42));
    const hueco = (5 * (1 - aprieta) ** 2 + 0.22) * (0.55 + 1.5 * plano), sube = carga * 0.45 * (1 - lleno), pone = 0.1 + 0.9 * plano, poco = 0.12 + 0.88 * plano, ul = (ux * c + uy * s) / ancho, vl = (-ux * s + uy * c) / largo, A = ul * ul + vl * vl;
    for (let j = Math.max(1, Math.floor(y - Ey)); j <= Math.min(H - 2, y + Ey); j++) for (let i = Math.max(1, Math.floor(x - Ex)); i <= Math.min(W - 2, x + Ex); i++) {
      const u = i - x, v = j - y, p = (u * c + v * s) / ancho, q = (-u * s + v * c) / largo, z = p * p + q * q; if (z >= 1) continue;
      const n = j * W + i, K = n * C, m = Math.min(COL - 1, (p * 0.5 + 0.5) * COL | 0), M = Math.min(2, (q * 0.5 + 0.5) * 3 | 0) * COL + m, surco = RAYAS(p * ancho * 0.36 + 60), tope = hueco * (0.35 + 1.3 * surco * (0.6 + 0.6 * dur)) * (1 + 0.5 * z) + (cuna && Math.max(0, u * gx + v * gy) * cuna), g = f * (1 - z * z);
      if (h[n] > tope) {
        let sobra = (h[n] - tope) * Math.min(0.85, 2.4 * g); const coge = Math.min(sobra * sube, Math.max(0, cabe * 0.42 * (1 - p ** 4) - U.v[M]) * 0.5 * AREA);
        if (coge > 1e-5) { this.sumaHoja(U, M, coge / AREA, k, K); h[n] -= coge; sobra -= coge; }
        if (sobra > 1e-4) { // hasta el canto de delante y un poco más, abriéndose algo hacia los lados
          const B2 = p * ul + q * vl, l = (-B2 + Math.sqrt(Math.max(0, B2 * B2 - A * (z - 1)))) / A + 1 + 4 * surco, abre = p * ancho * 0.16, X = i + ux * l + c * abre, Y = j + uy * l + s * abre;
          if (X >= 1 && Y >= 1 && X < W - 3 && Y < H - 3) { /* a un solo punto, al azar entre los cuatro vecinos: repartirlo costaba el cuádruple */ const D = (Y + this.azar() | 0) * W + (X + this.azar() | 0); h[n] -= sobra; this.suma(D, sobra, n, h, k); }
        }
      } else if (U.v[M] > 0.03 && h[n] < tope * poco) { const deja = Math.min((tope * poco - h[n]) * Math.min(0.85, 2 * g), (U.v[M] - 0.03) * AREA * pone * 0.3); if (deja > 1e-5) { const t = deja / (h[n] + deja); for (let b = 0; b < C; b++) k[K + b] += (U.q[M * C + b] - k[K + b]) * t; h[n] += deja; U.v[M] -= deja / AREA; } }
      const lleva = U.v[M] * AREA, e = Math.min(h[n] * 0.3, lleva * 0.12) * g; if (e > 1e-5) { const t1 = e / h[n], t2 = e / lleva; for (let b = 0; b < C; b++) { const D = U.q[M * C + b] - k[K + b]; k[K + b] += D * t1; U.q[M * C + b] -= D * t2; } }
    }
  }
  /** Un peine: `puas` es lo que hay de una púa a otra y `diente` lo que mide cada una, en puntos. Ni carga ni pone: cada púa abre un surco y lo que sobra
      se aparta a los huecos de los lados, un poco hacia delante. Por eso los colores se estiran en rayas sin mezclarse del todo. */
  peina(x, y, dx, dy, { ancho, largo, giro, aprieta, puas, diente }) {
    const { h, k } = this.S, c = Math.cos(giro), s = Math.sin(giro), d = Math.hypot(dx, dy), ux = dx / d, uy = dy / d, f = Math.min(0.85, 2.4 * d / largo), fondo = 0.1 + 1.2 * (1 - aprieta) ** 2, med = diente / 2, Ex = Math.abs(c) * ancho + Math.abs(s) * largo, Ey = Math.abs(s) * ancho + Math.abs(c) * largo;
    for (let j = Math.max(1, Math.floor(y - Ey)); j <= Math.min(H - 2, y + Ey); j++) for (let i = Math.max(1, Math.floor(x - Ex)); i <= Math.min(W - 2, x + Ex); i++) {
      const u = i - x, v = j - y, a = u * c + v * s; if (Math.abs(a) >= ancho || Math.abs(-u * s + v * c) >= largo) continue; const t = (a + ancho) % puas - puas / 2; if (Math.abs(t) >= med) continue;
      const n = j * W + i, tope = fondo + 0.5 * (t / med) ** 2; if (h[n] <= tope) continue;
      const a2 = (t + (this.azar() - 0.5) < 0 ? -1 : 1) * (med + 0.5 + this.azar() * (puas / 2 - med)) - t, va = 1 + 3 * this.azar(), X = Math.round(i + c * a2 + ux * va), Y = Math.round(j + s * a2 + uy * va); if (X < 1 || Y < 1 || X > W - 2 || Y > H - 2) continue;
      const q = (h[n] - tope) * f; h[n] -= q; this.suma(Y * W + X, q, n, h, k);
    }
  }
  sumaHoja(U, m, v, k, K) { const t = v / (U.v[m] + v), M = m * C; for (let b = 0; b < C; b++) U.q[M + b] += (k[K + b] - U.q[M + b]) * t; U.v[m] += v; }
  /** En la hoja: lo que entra por la punta empuja hacia el mango, y al extender el montón baja hacia la punta. */
  acomoda(U, f, plano, cabe) {
    const { v, q } = U, pasa = (a, b, x) => { if (x <= 1e-5) return; this.sumaHoja(U, b, x, q, a * C); v[a] -= x; }, cuesta = 0.45 + 0.75 * this.dur;
    let T = 0; for (let n = 0; n < v.length; n++) T += v[n]; U.total = T; const g = Math.cbrt(Math.min(1, T / (COL * FIL * cabe * 0.42))), largo = (0.3 + 0.7 * g) * (FIL - 1), alto = cabe * (0.12 + 1.0 * g);
    const F = MONTE, R = this.fila; for (let j = 0; j < FIL; j++) { const r = j / largo; R[j] = r < 1 ? alto * (0.2 + 2 * r) * (1 - r ** 1.6) : 0; }
    for (let j = FIL - 2; j >= 0; j--) for (let i = 0; i < COL; i++) { const a = j * COL + i, b = a + COL; if (v[a] > 0.3) pasa(a, b, Math.min(v[a] - R[j] * F[a], R[j + 1] * F[b] * 1.5 - v[b]) * Math.min(0.6, f * 1.4)); }
    for (let j = 0; j < FIL - 1; j++) for (let i = 0; i < COL; i++) { const a = j * COL + i, b = a + COL; if (v[b] > 0.12) pasa(b, a, Math.min(v[b] - 0.12, Math.max(0, v[b] * 1.1 - v[a])) * 0.3 * plano * f); }
    for (let j = 0; j < FIL; j++) for (let i = 0; i < COL; i++) { const a = j * COL + i; if (i < COL - 1) { const d = v[a] - v[a + 1]; if (d > cuesta) pasa(a, a + 1, (d - cuesta) * 0.3); else if (d < -cuesta) pasa(a + 1, a, (-d - cuesta) * 0.3); } if (j < FIL - 1) { const d = v[a] - v[a + COL], l = cuesta * 2; if (d > l) pasa(a, a + COL, (d - l) * 0.3); else if (d < -l) pasa(a + COL, a, (-d - l) * 0.3); } }
  }
  suma(m, v, n, h, k) { if (v <= 0) return; const t = v / (h[m] + v), M = m * C, N = n * C; for (let b = 0; b < C; b++) k[M + b] += (k[N + b] - k[M + b]) * t; h[m] += v; }
  /** Quita granos y hoyos sueltos (un punto más alto o más bajo que sus cuatro vecinos). Los surcos y las crestas, que son líneas, no los toca. */
  sinGrano(x0, y0, x1, y1) {
    const { h, k } = this.S; x0 = Math.max(1, x0); y0 = Math.max(1, y0); x1 = Math.min(W - 2, x1); y1 = Math.min(H - 2, y1);
    for (let j = y0; j <= y1; j++) for (let i = x0, n = j * W + x0; i <= x1; i++, n++) { const v = h[n], a = h[n - 1], b = h[n + 1], c = h[n - W], d = h[n + W]; if (v > a && v > b && v > c && v > d) { const lo = Math.min(a, b, c, d), m = a === lo ? n - 1 : b === lo ? n + 1 : c === lo ? n - W : n + W, q = (v - Math.max(a, b, c, d)) * 0.8 + 0.02; if (v > q) { h[n] -= q; this.suma(m, q, n, h, k); } } else if (v < a && v < b && v < c && v < d) { const hi = Math.max(a, b, c, d), m = a === hi ? n - 1 : b === hi ? n + 1 : c === hi ? n - W : n + W, q = (Math.min(a, b, c, d) - v) * 0.8; h[m] -= q; this.suma(n, q, m, h, k); } }
  }
  /** El óleo aguanta una cuesta; a partir de ahí, cae al punto de al lado. */
  cede(x0, y0, x1, y1, veces) {
    const { h, k } = this.S, { CEDE } = this; x0 = Math.max(0, Math.floor(x0)); y0 = Math.max(0, Math.floor(y0)); x1 = Math.min(W - 2, Math.ceil(x1)); y1 = Math.min(H - 2, Math.ceil(y1));
    for (let v = 0, peor = 0; v < veces || (peor > 3 * CEDE && v < veces + 3); v++) { peor = 0; for (let j = y0; j <= y1; j++) for (let i = x0; i <= x1; i++) { const n = j * W + i; for (const m of [n + 1, n + W]) { const d = h[n] - h[m]; if (d > peor) peor = d; else if (-d > peor) peor = -d; if (d > CEDE) { const q = (d - CEDE) * 0.3; h[n] -= q; this.suma(m, q, n, h, k); } else if (d < -CEDE) { const q = (-d - CEDE) * 0.3; h[m] -= q; this.suma(n, q, m, h, k); } } } }
  }
  /** Nace un hilo: se lleva pintura de alrededor de (x, y) y de la columna `col` de la hoja. Devuelve cuánta y de qué color es cada punta. */
  saca({ id, x, y, util, col, v }) {
    const { h, k } = this.S, A = this.aire[id] = { v: 0, q: new Float32Array(C) }, r = 8, U = this.utiles[util], L = []; let hay = 0; const suma = (q, K, m) => { const t = m / (A.v + m); for (let b = 0; b < C; b++) A.q[b] += (q[K + b] - A.q[b]) * t; A.v += m; };
    this.disco(x, y, r, (n, d) => { const m = h[n] * (1 - d * d); if (m > 0) { hay += m; L.push([n, m]); } }); const f = hay ? Math.min(0.3, v * 0.6 / hay) : 0; for (const [n, m] of L) { suma(k, n * C, m * f); h[n] -= m * f; }
    const lineal = globalThis.Pintura.lineal, abajo = A.v > 0 ? lineal(A.q) : null; let arriba = null; if (U) for (let j = 0; j < 5; j++) { const M = j * COL + col, m = Math.min(U.v[M] * 0.4 * AREA, v * 0.08); if (m > 0.01) { arriba ??= lineal(U.q.subarray(M * C, M * C + C)); suma(U.q, M * C, m); U.v[M] -= m / AREA; U.nuevo = true; } }
    this.toca(x - r, y - r, x + r + 1, y + r + 1); return A.v > 2 ? { id, v: A.v, abajo: abajo ?? arriba, arriba: arriba ?? abajo } : null;
  }
  /** El tirón: sube un pico de `mm` con la pasta del anillo de alrededor. */
  tira({ x, y, mm, r }) {
    const { h, k } = this.S, E = r * 2.3, Q = new Float32Array(C), P = [], R = []; let falta = 0, hay = 0; this.disco(x, y, E, (n, d) => { const t = d * 2.3; if (t < 1) { const a = mm * (1 - t) ** 1.4; falta += a; P.push([n, a]); } else if (h[n] > 0.05) { const a = (h[n] - 0.05) * 0.65 * (1 - (d - 0.435) / 0.565); if (a > 0) { hay += a; R.push([n, a]); } } }); if (hay < 0.01 || !falta) return;
    const g = Math.min(1, hay / falta), f = falta * g / hay; for (const [n, a] of R) { for (let b = 0; b < C; b++) Q[b] += k[n * C + b] * a / hay; h[n] -= a * f; }
    for (const [n, a] of P) { const m = a * g, t = m / (h[n] + m); for (let b = 0; b < C; b++) k[n * C + b] += (Q[b] - k[n * C + b]) * t; h[n] += m; } this.cede(x - E, y - E, x + E, y + E, 1); this.toca(x - E, y - E, x + E + 1, y + E + 1);
  }
  /** Se rompió: `parte` cae en la losa, de (x, y) hacia (x2, y2), y el resto se queda en la hoja. */
  cae({ id, x, y, x2, y2, parte, util, col }) {
    const A = this.aire[id]; if (!A) return; delete this.aire[id]; if (A.v < 1e-4) return; const U = this.utiles[util], { h, k } = this.S; let baja = U ? A.v * parte : A.v; const sube = A.v - baja; if (sube > 0) for (let j = 0; j < 3; j++) this.sumaHoja(U, (j + 1) * COL + col, sube / 3 / AREA, A.q, 0), U.nuevo = true;
    const l = Math.hypot(x2 - x, y2 - y), n = Math.max(1, Math.ceil(l / 1.2)), pesos = Array.from({ length: n }, (_, i) => 1 + 3 * Math.exp(-i / n * 4) + (i === n - 1 ? 1.5 : 0)), T = pesos.reduce((a, b) => a + b); 
    pesos.forEach((w, i) => { const X = Math.min(W - 6, Math.max(5, x + (x2 - x) * i / n)), Y = Math.min(H - 6, Math.max(5, y + (y2 - y) * i / n)), L = []; let s = 0; this.disco(X, Y, 2.4, (m, d) => { const a = 1 - d * d; s += a; L.push([m, a]); }); for (const [m, a] of L) { const q = baja * w / T * a / s, t = q / (h[m] + q); for (let b = 0; b < C; b++) k[m * C + b] += (A.q[b] - k[m * C + b]) * t; h[m] += q; } });
    const a = Math.min(x, x2) - 8, b = Math.min(y, y2) - 8, c = Math.max(x, x2) + 8, d = Math.max(y, y2) + 8; this.cede(a, b, c, d, 1); this.toca(a, b, c, d);
  }
  disco(x, y, r, f) { for (let j = Math.max(1, Math.ceil(y - r)); j <= Math.min(H - 2, y + r); j++) for (let i = Math.max(1, Math.ceil(x - r)); i <= Math.min(W - 2, x + r); i++) { const d = Math.hypot(i - x, j - y) / r; if (d < 1) f(j * W + i, d); } }
  /** Con lo que se empieza: cuatro chorros en zigzag alrededor del centro; el rojo, más largo y más gordo. */
  empieza() {
    const L = [['ultramar', 330, 300, -0.5], ['amarillo', 512, 440, 0.15], ['blanco', 690, 300, 0.5], ['bermellon', 512, 140, 0, 300, 22]];
    for (const [q, x, y, g, largo = 210, r = 15] of L) for (let t = 0; t <= 1; t += 0.003) { const u = (t - 0.5) * largo, v = Math.sin(t * 21) * 62 * (1 - 0.25 * t); this.chorro(x + u * Math.cos(g) - v * Math.sin(g), y + u * Math.sin(g) + v * Math.cos(g), r, q, 0.53); }
  }
  get cantidad() { let s = 0; for (const v of this.S.h) s += v; for (const i in this.utiles) for (const v of this.utiles[i].v) s += v * AREA; for (const i in this.aire) s += this.aire[i].v; return s; }
}
