// La red de trazos de la quinta jugada en adelante, tal como la deja herramientas/red.mjs.
export const LADO = 2048, CORRE = 768, HIJAS = 5200;   // téxeles del mosaico, y cuánto se corre en ángulo cada vez que se repite hacia fuera
/** Grosor del trazo i en téxeles: las ramas madre, las que se abren de ellas, las menudas y las que tapan huecos. */
export const grosor = (i) => (i < 1648 ? 4.2 : i < HIJAS ? 3.4 : i < 74000 ? 2.6 : 4.6);
const corto = (a) => a - LADO * Math.round(a / LADO);

/** Trazos como [ax, ay, dx, dy, espera al empezar, espera al acabar (0..1), grosor]. La espera es cuándo le llega la tinta detrás del frente. */
export function leeRed(buf) {
  const n = new DataView(buf).getUint32(0, true), X = new Uint16Array(buf, 4, n), Y = new Uint16Array(buf, 4 + n * 2, n), p8 = new Uint8Array(buf, 4 + n * 4);
  const crudo = new Float32Array(n), r = new Float32Array(n * 7), area = new Float32Array(n);
  let max = 0; for (let i = 0; i < n; i++) {
    const p = p8[i * 3] | p8[i * 3 + 1] << 8 | p8[i * 3 + 2] << 16, o = i * 7, ax = X[p] / 16, ay = Y[p] / 16, v = Math.round((Y[i] / 16 - ay) / LADO), dx = corto(X[i] / 16 - v * CORRE - ax), dy = Y[i] / 16 - v * LADO - ay;
    // Las madres no esperan; las demás llegan después que su rama, y más tarde cuanto más se apartan de la dirección de fuera
    const l = Math.hypot(dx, dy); crudo[i] = i < 1648 ? 0 : i < HIJAS ? crudo[p] + l * 0.5 : crudo[p] + l * 1.6 - dy + 0.00045 * i; if (i >= 74000) crudo[i] = crudo[p] + l * 3 + 90;
    r[o] = ax; r[o + 1] = ay; r[o + 2] = dx; r[o + 3] = dy; r[o + 4] = p; r[o + 6] = grosor(i); area[i] = l * grosor(i); max = Math.max(max, crudo[i]);
  }
  // Se reparte la espera según la tinta puesta, para que la densidad suba pareja desde el frente hasta el negro
  const B = 4096, h = new Float64Array(B + 1); let tot = 0; for (let i = 1648; i < n; i++) { h[1 + Math.min(B - 1, crudo[i] / max * B | 0)] += area[i]; tot += area[i]; }
  for (let k = 1; k <= B; k++) h[k] += h[k - 1]; const espera = (c) => { const f = Math.min(B - 1e-3, c / max * B), k = f | 0; return Math.pow((h[k] + (h[k + 1] - h[k]) * (f - k)) / tot, 0.55); };
  for (let i = 0; i < n; i++) { const o = i * 7; r[o + 4] = espera(crudo[r[o + 4]]); r[o + 5] = espera(crudo[i]); }
  return { n, trazos: r };
}
