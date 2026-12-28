// El paño: cómo se dobla, qué queda apretado y por dónde entra el tinte. No sabe nada de pantallas ni de agua.
//
// Dos sistemas: el paño abierto (u, v entre 0 y 1) y el paquete, que es donde cae cada punto después de doblar.
// Un paquete es una lista de trozos convexos, de abajo arriba. Cada trozo recuerda qué parte del paño es (t) y dónde está (p).
export const N = 512, R = 192, MAX_ATADOS = 12;
const MAX_TROZOS = 96, MAX_CAPAS = 40, RR = R * R;
const corta = (x, a, b) => x < a ? a : x > b ? b : x, suave = (a, b, x) => { x = corta((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
const TABLA = Float32Array.from({ length: 4096 }, (_, i) => { const s = Math.sin(i * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); });
const azar = (i, j) => TABLA[(i * 73 + j * 1259 + ((i * j) & 255) * 17) & 4095];
export const ruido = (x, y) => { const i = Math.floor(x), j = Math.floor(y); let a = x - i, b = y - j; a = a * a * (3 - 2 * a); b = b * b * (3 - 2 * b); return (azar(i, j) * (1 - a) + azar(i + 1, j) * a) * (1 - b) + (azar(i, j + 1) * (1 - a) + azar(i + 1, j + 1) * a) * b; };

const entero = () => [{ p: [-.5, -.5, .5, -.5, .5, .5, -.5, .5], t: [0, 0, 1, 0, 1, 1, 0, 1], m: [1, 0, 0, 1, -.5, -.5], cara: 1 }];
const area = p => { let s = 0; for (let i = 0, n = p.length; i < n; i += 2) { const j = (i + 2) % n; s += p[i] * p[j + 1] - p[j] * p[i + 1]; } return Math.abs(s) / 2; };
// La parte de un trozo que queda a un lado de la recta n·x = c
function parte(z, nx, ny, c, lado) {
  const p = [], t = [], corte = [], P = z.p, T = z.t, n = P.length;
  for (let i = 0; i < n; i += 2) {
    const j = (i + 2) % n, a = (P[i] * nx + P[i + 1] * ny - c) * lado, b = (P[j] * nx + P[j + 1] * ny - c) * lado;
    if (a >= 0) { p.push(P[i], P[i + 1]); t.push(T[i], T[i + 1]); }
    if (a > 0 && b < 0 || a < 0 && b > 0) { const k = a / (a - b), u = T[i] + (T[j] - T[i]) * k, v = T[i + 1] + (T[j + 1] - T[i + 1]) * k; p.push(P[i] + (P[j] - P[i]) * k, P[i + 1] + (P[j + 1] - P[i + 1]) * k); t.push(u, v); corte.push(u, v); }
  }
  return p.length >= 6 && area(p) > 2e-5 ? { p, t, m: z.m, cara: z.cara, corte } : null;
}
function espejo(z, nx, ny, c) {
  const p = z.p.slice(); for (let i = 0; i < p.length; i += 2) { const d = 2 * (p[i] * nx + p[i + 1] * ny - c); p[i] -= nx * d; p[i + 1] -= ny * d; }
  const [a, b, q, d, e, f] = z.m, ka = 2 * (nx * a + ny * q), kb = 2 * (nx * b + ny * d), ke = 2 * (nx * e + ny * f - c);
  return { p, t: z.t, m: [a - nx * ka, b - nx * kb, q - ny * ka, d - ny * kb, e - nx * ke, f - ny * ke], cara: -z.cara };
}
export const dentro = (z, x, y) => { const p = z.p, n = p.length; let s = 0; for (let i = 0; i < n; i += 2) { const j = (i + 2) % n, q = (p[j] - p[i]) * (y - p[i + 1]) - (p[j + 1] - p[i + 1]) * (x - p[i]); if (q > 1e-9) { if (s < 0) return false; s = 1; } else if (q < -1e-9) { if (s > 0) return false; s = -1; } } return true; };
export const caja = l => { let a = 9, b = 9, c = -9, d = -9; for (const z of l) for (let i = 0; i < z.p.length; i += 2) { a = Math.min(a, z.p[i]); c = Math.max(c, z.p[i]); b = Math.min(b, z.p[i + 1]); d = Math.max(d, z.p[i + 1]); } return { x: (a + c) / 2, y: (b + d) / 2, w: c - a, h: d - b }; };

export class Pano {
  constructor() {
    const f = () => new Float32Array(N * N);
    this.azul = f(); this.verde = f(); this.llega = f(); this.bytes = new Uint8Array(N * N * 4); this.celda = new Int32Array(N * N); this.fondo = new Uint8Array(N * N); this.gana = f();
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) this.gana[j * N + i] = .55 * ruido(i / 34, j / 34) + .3 * ruido(i / 11 + 9, j / 11) + .15 * ruido(i / 3.1, j / 3.1 + 5);
    this.expo = new Float32Array(RR); this.sub = new Float32Array(RR); this.pliegues = new Uint8Array(N * N); this.surcos = []; this.nuevo();
  }
  nuevo() { this.azul.fill(0); this.verde.fill(0); this.pliegues.fill(0); this.surcos = []; this.banos = 0; this.volverAtar(); this.pintar(); }
  // El mismo paño, con lo que ya lleve teñido, listo para doblarlo otra vez
  volverAtar() { this.trozos = entero(); this.pasos = []; this.atados = []; this.expo.fill(0); this.sub.fill(0); this.listo = false; this.segundos = 0; this.fila = 0; }

  // Dobla por la recta n·x = c lo que quede del lado de n. No cambia nada: devuelve cómo quedaría, o por qué no se puede.
  prueba(nx, ny, c) {
    const quieto = [], mueve = [], surco = [];
    for (const z of this.trozos) { const a = parte(z, nx, ny, c, -1), b = parte(z, nx, ny, c, 1); if (a) quieto.push(a); if (b) mueve.push(b); if (a && b && a.corte.length === 4) surco.push(a.corte); }
    if (!mueve.length || !quieto.length) return { no: 'nada' };
    const trozos = [...quieto, ...mueve.map(z => espejo(z, nx, ny, c)).reverse()], b = caja(trozos);
    if (trozos.length > MAX_TROZOS || this.capasDe(trozos) > MAX_CAPAS || Math.min(b.w, b.h) < .1) return { no: 'gordo', trozos: null };
    return { trozos, quieto, mueve, surco, nx, ny, c };
  }
  capasDe(l) { let m = 0; for (const z of l) { let x = 0, y = 0; const n = z.p.length / 2; for (let i = 0; i < n; i++) { x += z.p[i * 2] / n; y += z.p[i * 2 + 1] / n; } let k = 0; for (const q of l) if (dentro(q, x, y)) k++; m = Math.max(m, k); } return m; }
  doblar(q) { this.pasos.push({ ...q, antes: this.trozos }); this.trozos = q.trozos; this.listo = false; }
  deshacer() { if (this.atados.length) { this.atados.pop(); this.listo = false; return 'atado'; } const p = this.pasos.pop(); if (p) { this.trozos = p.antes; this.listo = false; return 'doblez'; } return null; }
  tapa(x, y) { for (const z of this.trozos) if (dentro(z, x, y)) return true; return false; }

  // El punto del borde del paquete más cercano, y hacia dónde queda la tela
  borde(x, y) {
    let m = null, dm = 9; for (const z of this.trozos) { const p = z.p, n = p.length, g = caja([z]); let cx = 0, cy = 0; for (let i = 0; i < n; i += 2) { cx += p[i] * 2 / n; cy += p[i + 1] * 2 / n; }
      for (let i = 0; i < n; i += 2) { const j = (i + 2) % n, ax = p[j] - p[i], ay = p[j + 1] - p[i + 1], L = Math.hypot(ax, ay); if (L < .02) continue; const k = corta(((x - p[i]) * ax + (y - p[i + 1]) * ay) / (L * L), .02, .98), qx = p[i] + ax * k, qy = p[i + 1] + ay * k, d = Math.hypot(qx - x, qy - y); if (d >= dm) continue; let nx = -ay / L, ny = ax / L; if ((cx - qx) * nx + (cy - qy) * ny < 0) { nx = -nx; ny = -ny; } if (this.tapa(qx - nx * .006, qy - ny * .006)) continue; dm = d; m = { x: qx, y: qy, dx: nx, dy: ny, d }; } }
    return m;
  }
  // Una goma da la vuelta entera: se mide hasta dónde llega la tela por esa recta
  goma(x, y, dx, dy) { let a = 9, b = -9; for (let t = -1.5; t <= 1.5; t += .004) if (this.tapa(x + dx * t, y + dy * t)) { a = Math.min(a, t); b = Math.max(b, t); } return b - a < .03 ? null : { tipo: 'goma', x: x + dx * (a + b) / 2, y: y + dy * (a + b) / 2, dx, dy, l: (b - a) / 2, s: Math.random() * 60 }; }

  // Dónde aprieta cada atado. x, y en el paquete; capa, cuántas telas hay debajo. Deja en this.ap lo cerrado que está y cuánto tarda de más.
  aprieta(x, y, capa) {
    let cierra = 0, tarda = 0;
    for (const a of this.atados) {
      const rx = x - a.x, ry = y - a.y;
      if (a.tipo === 'goma') {
        const s = rx * -a.dy + ry * a.dx, t = rx * a.dx + ry * a.dy, q = Math.abs(s); if (q > .16) continue; const k = t / a.l;
        const vuelta = Math.abs(q - .007 * Math.sign(s) * (ruido(t * 9 + a.s, capa) - .5)), hilo = .009 + .007 * ruido(t * 46 + a.s, capa * 1.7);
        cierra = Math.max(cierra, 1 - suave(hilo, hilo + .007, vuelta));
        const frunce = Math.pow(ruido(t * 62 + a.s + s * 9 * (ruido(t * 11, 3) - .5), capa * 2.3 + (s > 0 ? 40 : 0)), 1.6); cierra = Math.max(cierra, 1.25 * frunce * Math.exp(-q / .034)); tarda += 7 * Math.max(0, 1 - k * k) * Math.exp(-q / .045);
      } else if (a.tipo === 'pinza') {
        const h = rx * a.dx + ry * a.dy, w = Math.abs(rx * -a.dy + ry * a.dx), qx = w - .021, qy = Math.abs(h - .05) - .055, d = Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0); cierra = Math.max(cierra, 1 - suave(-.001, .007 + .004 * ruido(x * 90, y * 90), d));
      } else {
        const d = Math.hypot(rx, ry), r = a.r * (1 + .025 * capa); if (d > r * 5) continue; const an = Math.atan2(ry, rx) * 3.2 + 12, f = ruido(an * 3.1 + a.s, capa * 1.3), g = ruido(an * 6.3 + a.s, d * 30);
        const aro = r * 1.15 + .010 * (f - .5); cierra = Math.max(cierra, 1 - suave(.007 + .006 * g, .015 + .006 * g, Math.abs(d - aro))); if (d > aro) cierra = Math.max(cierra, 1.35 * Math.pow(f * .6 + g * .4, 1.5) * Math.exp(-(d - aro) / (r * .9))); else cierra = Math.max(cierra, .85 * Math.pow(g, 2.2) * suave(.1, 1, d / aro));
      }
    }
    this.cierra = cierra; this.tarda = tarda;
  }

  // Antes de mojarlo se calcula cuánto tarda el tinte en llegar a cada punto: por las caras, capa a capa, y por los bordes, hacia dentro.
  preparar() {
    if (this.listo) return; const { trozos } = this, b = caja(trozos), L = this.lado = Math.max(b.w, b.h) + .06, ox = this.ox = b.x - L / 2, oy = this.oy = b.y - L / 2, e = R / L;
    const cuenta = new Uint8Array(RR), debajo = trozos.map(() => new Uint8Array(RR));
    trozos.forEach((z, q) => { const g = caja([z]), i0 = Math.max(0, (g.x - g.w / 2 - ox) * e - 1 | 0), i1 = Math.min(R - 1, (g.x + g.w / 2 - ox) * e + 1 | 0), j0 = Math.max(0, (g.y - g.h / 2 - oy) * e - 1 | 0), j1 = Math.min(R - 1, (g.y + g.h / 2 - oy) * e + 1 | 0); debajo[q].set(cuenta); for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) if (dentro(z, ox + (i + .5) / e, oy + (j + .5) / e)) cuenta[j * R + i]++; });
    // distancia al borde del paquete
    const D = new Float32Array(RR); for (let k = 0; k < RR; k++) D[k] = cuenta[k] ? 1e3 : 0; const w = Math.SQRT2;
    for (let j = 1; j < R - 1; j++) for (let i = 1; i < R - 1; i++) { const k = j * R + i; D[k] = Math.min(D[k], D[k - 1] + 1, D[k - R] + 1, D[k - R - 1] + w, D[k - R + 1] + w); }
    for (let j = R - 2; j > 0; j--) for (let i = R - 2; i > 0; i--) { const k = j * R + i; D[k] = Math.min(D[k], D[k + 1] + 1, D[k + R] + 1, D[k + R + 1] + w, D[k + R - 1] + w); }
    const lee = (x, y) => { x = corta(x - .5, 0, R - 2); y = corta(y - .5, 0, R - 2); const i = x | 0, j = y | 0, a = x - i, c = y - j, k = j * R + i; return (D[k] * (1 - a) + D[k + 1] * a) * (1 - c) + (D[k + R] * (1 - a) + D[k + R + 1] * a) * c; };
    trozos.forEach((z, q) => {
      const T = { p: z.t }, g = caja([T]), i0 = Math.max(0, (g.x - g.w / 2) * N - 1 | 0), i1 = Math.min(N - 1, (g.x + g.w / 2) * N + 1 | 0), j0 = Math.max(0, (g.y - g.h / 2) * N - 1 | 0), j1 = Math.min(N - 1, (g.y + g.h / 2) * N + 1 | 0), [a, b2, c, d, ee, ff] = z.m, deb = debajo[q];
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
        const u = (i + .5) / N, v = (j + .5) / N; if (!dentro(T, u, v)) continue; const x = a * u + b2 * v + ee, y = c * u + d * v + ff, X = (x - ox) * e, Y = (y - oy) * e, k = corta(Y | 0, 0, R - 1) * R + corta(X | 0, 0, R - 1), n = Math.max(1, cuenta[k]), bajo = Math.min(deb[k], n - 1), hondo = Math.min(bajo, n - 1 - bajo), K = j * N + i, gr = this.gana[K];
        this.aprieta(x, y, bajo); const cara = 2.2 * hondo ** .75, canto = lee(X, Y) / e / .016; this.celda[K] = k; this.fondo[K] = hondo;
        this.llega[K] = Math.min(cara, canto) * (.5 + gr) + this.tarda * (.4 + hondo * .12) + 70 * Math.min(1, this.cierra) ** 1.5 + gr * .5;
      }
    });
    this.arrugar(); this.listo = true;
  }
  // La marca que deja cada doblez
  arrugar() { if (!this.pasos.length || typeof document === 'undefined') return; const c = this.cv ||= Object.assign(document.createElement('canvas'), { width: N, height: N }), x = c.getContext('2d', { willReadFrequently: true }); for (const p of this.pasos) if (!p.anotado) { p.anotado = true; this.surcos.push(...p.surco); }
    x.fillStyle = '#000'; x.fillRect(0, 0, N, N); x.lineCap = 'round'; for (const [w, a] of [[7, .16], [3.5, .3], [1.4, .7]]) { x.lineWidth = w; x.strokeStyle = `rgba(255,255,255,${a})`; x.beginPath(); for (const s of this.surcos) { x.moveTo(s[0] * N, s[1] * N); x.lineTo(s[2] * N, s[3] * N); } x.stroke(); }
    const d = x.getImageData(0, 0, N, N).data; for (let k = 0; k < N * N; k++) this.pliegues[k] = d[k * 4]; }

  // Un letrero de reserva: lo que tapa la pasta no se tiñe. Es el título de la portada.
  letrero(txt, fuente) {
    this.nuevo(); this.lado = 1.06; this.ox = this.oy = -.53; const c = document.createElement('canvas'); c.width = c.height = N; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.textAlign = 'center'; x.font = `100px ${fuente}`; const t = 100 * N * .84 / x.measureText(txt).width; x.font = `${t}px ${fuente}`; const m = x.measureText(txt); x.fillText(txt, N / 2, N / 2 + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2);
    const d = x.getImageData(0, 0, N, N).data; for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const k = j * N + i, q = ((N - 1 - j) * N + i) * 4 + 3; this.fondo[k] = 0; this.celda[k] = Math.min(R - 1, ((j + .5) / N + .03) / 1.06 * R | 0) * R + Math.min(R - 1, ((i + .5) / N + .03) / 1.06 * R | 0); this.llega[k] = 300 * d[q] / 255 + this.gana[k] * .6; const s = d[q] / 255, g = this.gana[k]; this.verde[k] = .62 * (1 - s) * (.8 + .4 * g); this.azul[k] = .16 * (1 - s) * (.7 + .6 * g); }
    this.listo = true; this.pintar();
  }

  // Avanza el tinte. this.sub dice qué parte del paquete está bajo el líquido (0…1); abierto, que le da el aire por dentro.
  // Va por tandas de filas para no gastar de más: `tandas` fotogramas para dar la vuelta entera.
  paso(dt, abierto, tandas = 2) {
    const { sub, expo, celda, llega, verde, azul, fondo, gana, bytes, pliegues } = this; let hay = 0;
    for (let k = 0; k < RR; k++) if (sub[k] > 0) { expo[k] += sub[k] * dt; hay = 1; } if (hay) this.segundos += dt;
    const f = this.fila = (this.fila + 1) % tandas, D = dt * tandas, alto = Math.ceil(N / tandas), j1 = Math.min(N, (f + 1) * alto), entra = 1 - Math.exp(-D * .42), aire = [1, .10, .03, .01].map(q => q * .62 * D);
    for (let k = f * alto * N; k < j1 * N; k++) {
      const c = celda[k], s = sub[c]; let v = verde[k], a = azul[k];
      if (s > 0) { const e = expo[c] - llega[k]; if (e > 0) { const tope = .40 + .12 * gana[k]; if (v < tope) v += s * entra * (e < 2.5 ? e / 2.5 : 1) * (tope - v); } }
      if (v > 0 && (abierto || s < .5)) { const h = fondo[k], q = v * Math.min(.5, (abierto ? aire[0] : aire[h > 3 ? 3 : h]) * (.35 + 1.3 * gana[k])); v -= q; a += q * (1 - a) * .92; if (v < .002) v = 0; }
      verde[k] = v; azul[k] = a; const b = k * 4; bytes[b] = a * 255 + .5; bytes[b + 1] = v * 400; bytes[b + 2] = pliegues[k];
    }
  }
  pintar() { for (let k = 0; k < N * N; k++) { const b = k * 4; this.bytes[b] = this.azul[k] * 255; this.bytes[b + 1] = this.verde[k] * 400; this.bytes[b + 2] = this.pliegues[k]; this.bytes[b + 3] = 255; } }
  // Medias para saber qué decir: tono de lo más teñido y cuánto verde queda por volverse azul
  medida() { let v = 0; const h = new Uint32Array(101), { azul, verde } = this; let n = 0; for (let k = 7; k < N * N; k += 37) { v += verde[k]; h[Math.min(100, (azul[k] + verde[k] * .9) * 100 | 0)]++; n++; } let q = 0, i = 100; for (; i > 0 && q < n * .12; i--) q += h[i]; return { verde: v / n, tono: i / 100 }; }
}
