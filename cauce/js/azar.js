// Azar con semilla: el mismo número da siempre el mismo valle, en cualquier aparato.
export function azar(semilla) {
  let a = semilla >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function hash2(x, y, s) {
  let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(s | 0, 2147483647 - 1640531527);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}

function suave(t) { return t * t * t * (t * (t * 6 - 15) + 10); }

/** Ruido de gradiente (Perlin), en [-1, 1] más o menos. */
export function ruido(x, y, s) {
  const xi = Math.floor(x), yi = Math.floor(y), px = x - xi, py = y - yi;
  const g = (i, j) => {
    const a = hash2(xi + i, yi + j, s) * 6.283185307179586;
    return Math.cos(a) * (px - i) + Math.sin(a) * (py - j);
  };
  const fx = suave(px), fy = suave(py);
  const a = g(0, 0), b = g(1, 0), c = g(0, 1), d = g(1, 1);
  return (a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy) * 1.5;
}

/** Suma de octavas giradas, para que no se note la cuadrícula. */
export function fbm(x, y, s, octavas = 5, ganancia = 0.5) {
  let v = 0, a = 1, t = 0;
  { const X = 0.83 * x + 0.56 * y; y = -0.56 * x + 0.83 * y; x = X; }
  for (let o = 0; o < octavas; o++) {
    v += a * ruido(x, y, s + o * 101);
    t += a;
    a *= ganancia;
    const nx = 1.62 * x + 1.17 * y + 13.7;
    y = -1.17 * x + 1.62 * y + 5.3;
    x = nx;
  }
  return v / t;
}

/** Crestas: 1 en la cumbre, 0 en el fondo. */
export function crestas(x, y, s, octavas = 5) {
  let v = 0, a = 0.55, w = 1;
  { const X = 0.8 * x - 0.6 * y; y = 0.6 * x + 0.8 * y; x = X; }
  for (let o = 0; o < octavas; o++) {
    let r = 1 - Math.abs(ruido(x, y, s + o * 77));
    r *= r * w;
    w = Math.min(1, r * 1.8);
    v += r * a;
    a *= 0.48;
    const nx = 1.7 * x + 1.05 * y + 3.1;
    y = -1.05 * x + 1.7 * y + 9.2;
    x = nx;
  }
  return v;
}
