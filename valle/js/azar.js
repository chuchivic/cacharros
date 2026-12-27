// Azar con semilla y ruido. El valle se genera siempre igual, en cualquier máquina.
export function dado(semilla) {
  let s = semilla >>> 0;
  const d = () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  d.entre = (a, b) => a + (b - a) * d();
  d.gauss = () => { let u = 0; for (let i = 0; i < 6; i++) u += d(); return (u - 3) / .707; };   // media 0, desviación ~1
  d.esfera = () => { const z = d() * 2 - 1, a = d() * Math.PI * 2, r = Math.sqrt(1 - z * z); return [r * Math.cos(a), z, r * Math.sin(a)]; };
  d.baraja = (L) => { for (let i = L.length - 1; i > 0; i--) { const j = (d() * (i + 1)) | 0, t = L[i]; L[i] = L[j]; L[j] = t; } return L; };
  return d;
}

const P = new Uint8Array(512), GX = new Float32Array(256), GY = new Float32Array(256);
{ const d = dado(1851), t = d.baraja([...Array(256).keys()]); for (let i = 0; i < 512; i++) P[i] = t[i & 255]; for (let i = 0; i < 256; i++) { const a = (i / 256) * Math.PI * 2; GX[i] = Math.cos(a) * 1.5; GY[i] = Math.sin(a) * 1.5; } }

/** Ruido de gradiente en el plano, de -1 a 1. Con m, se repite cada m celdas. */
export function ruido(x, y, m = 256) {
  let i = Math.floor(x), j = Math.floor(y); const u = x - i, v = y - j;
  const i0 = (((i % m) + m) % m) & 255, j0 = (((j % m) + m) % m) & 255, i1 = ((i0 + 1) % m) & 255, j1 = ((j0 + 1) % m) & 255;
  const a = P[P[i0] + j0], b = P[P[i1] + j0], c = P[P[i0] + j1], d = P[P[i1] + j1];
  const fu = u * u * u * (u * (u * 6 - 15) + 10), fv = v * v * v * (v * (v * 6 - 15) + 10);
  const p = GX[a] * u + GY[a] * v, q = GX[b] * (u - 1) + GY[b] * v, r = GX[c] * u + GY[c] * (v - 1), s = GX[d] * (u - 1) + GY[d] * (v - 1);
  const t = p + fu * (q - p); return t + fv * (r + fu * (s - r) - t);
}
/** Suma de octavas, de -1 a 1 más o menos. */
export function fbm(x, y, n = 4, m = 256) { let s = 0, a = .5, t = 0; for (let i = 0; i < n; i++) { s += a * ruido(x + i * 17.3, y - i * 9.1, m); t += a; a *= .5; x *= 2; y *= 2; m = Math.min(256, m * 2); } return s / t; }
/** Crestas: 1 en el filo, baja a los lados. Cada octava se apoya en la anterior, como los espolones de una montaña. */
export function cresta(x, y, n = 5) {
  let s = 0, a = .5, w = 1, t = 0;
  for (let i = 0; i < n; i++) { let r = 1 - Math.abs(ruido(x + i * 31.7, y + i * 13.9)); r *= r; r *= w; w = Math.min(1, r * 1.9); s += r * a; t += a; a *= .5; x *= 2.03; y *= 2.03; }
  return s / t;
}
