// La ladera y el pueblo en números. Aquí no se dibuja ni se mueve nada: lo usan la física, el dibujo y la prueba de node.
// Metros. +x a la derecha, +y arriba y la cámara mira hacia -z: el pueblo está en z = 0 y la cumbre, en z = -200.
export const NX = 256, NZ = 320, D = .625, X0 = -80, LX = NX * D, LZ = NZ * D;   // la rejilla del manto
export const xDe = i => X0 + (i + .5) * D, zDe = j => -(j + .5) * D;
export const S = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); }, mez = (a, b, t) => a + (b - a) * t;
export const dado = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const P = new Float32Array(65536); { const r = dado(77); for (let i = 0; i < 65536; i++) P[i] = r(); }
const h2 = (x, y) => P[(x & 255) + (y & 255) * 256];
export function ruido(x, y) { const i = Math.floor(x), j = Math.floor(y); let f = x - i, k = y - j; f = f * f * f * (f * (f * 6 - 15) + 10); k = k * k * k * (k * (k * 6 - 15) + 10); const a = h2(i, j), b = h2(i + 1, j), c = h2(i, j + 1), d = h2(i + 1, j + 1); return a + (b - a) * f + (c - a) * k + (a - b - c + d) * f * k; }
export function fbm(x, y, n = 4) { let s = 0, a = .5, t = 0; for (let i = 0; i < n; i++) { s += a * ruido(x, y); t += a; a *= .5; const q = x * 1.6 - y * 1.2 + 17.3; y = x * 1.2 + y * 1.6 + 9.1; x = q; } return s / t; }

/* ---------- el perfil: la inclinación, en grados, según se sube ---------- */
const GRADOS = [[-400, 5], [-40, 5], [0, 2], [38, 2.5], [54, 9], [70, 19], [88, 27], [122, 30], [136, 36], [176, 38], [186, 25], [195, 4], [204, -14], [230, -24], [500, -20]];
const PERF = new Float32Array(1801);   // de -400 a 500, cada medio metro
{ let y = 0; const g = u => { let i = 0; while (i < GRADOS.length - 2 && GRADOS[i + 1][0] < u) i++; const [a, b] = GRADOS[i], [c, d] = GRADOS[i + 1]; return Math.tan(mez(b, d, S(a, c, u)) * Math.PI / 180); };
  for (let i = 801; i < 1801; i++) { y += g(-400 + (i - .5) * .5) * .5; PERF[i] = y; } y = 0; for (let i = 799; i >= 0; i--) { y -= g(-400 + (i + .5) * .5) * .5; PERF[i] = y; } }
const perfil = u => { const q = Math.min(1799.99, Math.max(0, (u + 400) * 2)), i = q | 0; return PERF[i] + (PERF[i + 1] - PERF[i]) * (q - i); };
// La tierra, sin nieve. Vale en cualquier punto, también fuera de la rejilla
export function tierra(x, z) {
  const u = -z, a = Math.abs(x + 5 * Math.sin(u / 50)), sube = S(48, 120, u);
  return perfil(u + 9 * (ruido(x / 38 + 4, 2.5) - .5) * S(90, 190, u)) + sube * (15 * S(42, 92, a) + 9 * S(80, 200, a)) + S(52, 90, a) * 5 * (1 - sube) + S(160, 200, u) * 12 * (ruido(x / 41 + 2.3, 9.5) * .75 + ruido(x / 15 + 1, 4.5) * .25 - .5)
    + (fbm(x / 34, z / 34, 3) - .5) * mez(.5, 5, S(45, 130, u)) + 1.7 * Math.exp(-((x - 9) ** 2 + (u - 104) ** 2) / 170) - 1.2 * S(20, 0, Math.abs(x + 4)) * S(60, 100, u) * S(180, 140, u);
}

/* ---------- el pueblo ---------- */
// x, z: el centro; a: hacia dónde mira la fachada (0, a la cámara); w, d: ancho y fondo; p: pisos
export const CASAS = [
  { x: -13.5, z: -9, a: .22, w: 9.5, d: 8, p: 2 }, { x: 11.5, z: -11.5, a: -.2, w: 10.5, d: 8.4, p: 2 }, { x: -34, z: -13, a: .4, w: 10, d: 8, p: 2 }, { x: 33.5, z: -10, a: -.42, w: 9.4, d: 8, p: 1 },
  { x: -23.5, z: -30, a: .16, w: 9, d: 7.6, p: 1 }, { x: 21, z: -31, a: -.12, w: 9.6, d: 8, p: 2 }, { x: 40.5, z: -33, a: -.5, w: 9, d: 8, p: 2 }, { x: -44, z: -36, a: .3, w: 10, d: 8.5, p: 2 }, { x: 55, z: -17, a: -.7, w: 9, d: 7.5, p: 1 }, { x: -57, z: -18, a: .8, w: 9, d: 7.5, p: 2 },
  { x: -1.5, z: -29.5, a: 0, w: 7.4, d: 13, p: 2, iglesia: 1 } ];
for (const c of CASAS) { c.s = Math.sin(c.a); c.c = Math.cos(c.a); c.y = Math.max(...[-1, 1].flatMap(i => [-1, 1].map(k => tierra(c.x + i * c.w / 2, c.z + k * c.d / 2)))); }
export const caminoZ = x => -41.5 + 1.6 * Math.sin(x / 17);   // la carretera, por detrás de las casas
export const COCHES = [{ x: -11.5, a: 1.5, c: [.42, .05, .04] }, { x: 9.5, a: 1.66, c: [.1, .16, .3] }, { x: 29, a: 1.48, c: [.5, .5, .5] }, { x: -33, a: 1.6, c: [.05, .2, .16] }].map(o => ({ ...o, z: caminoZ(o.x) + .6 }));
COCHES.push({ x: 2.6, z: -14.5, a: .15, c: [.55, .33, .06] });
// Vallas de madera: el prado, al pie de la ladera
export const VALLAS = [[[-47, -50], [-30, -51.5], [-12, -50], [-3, -51]], [[4, -51], [16, -50], [32, -51.5], [48, -49.5]], [[-3, -51], [-4, -62]], [[4, -51], [5.5, -61]], [[-6, -5], [-3.5, -17]], [[-22, -4], [-25, -19]], [[20, -4.5], [20.5, -17]]];
export const FAROLAS = [[-3, -21], [15.5, -39], [-17, -38.5], [27, -20]];
// Por dónde salen los vecinos con la pala: esquinas que dan a la carretera, a la vista
export const SALIDAS = [[14.8, -36, 5], [-17.6, -35, 4], [4.6, -35, 10], [-7.2, -35, 10], [-38, -38, 7], [33.5, -37, 6]];
export const MONTONES = [[-7, -72], [13, -84], [-19, -97], [3, -118], [25, -112], [-34, -80], [38, -92], [-9, -58], [-11, -146], [13, -138]];   // los dos últimos, sobre la placa
// Dónde hay placa: una mancha en lo alto, de borde irregular
export const enPlaca = (x, z) => { const u = -z, r = 7 * (ruido(x / 11, 40) - .5), l = 6 * (ruido(u / 9, 60) - .5); return u > 128 + r && u < 170 + r * 1.3 && Math.abs(x) < 52 + l; };
// Cuánta nieve hay en calma, en metros
export function calma(x, z) {
  const u = -z; let h = mez(.85, 1.65, S(44, 74, u)) + .5 * (fbm(x / 13 + 9, z / 13, 3) - .5);
  h += .32 * S(122, 138, u + 9 * (ruido(x / 11, 40) - .5)) * S(190, 172, u) * S(58, 44, Math.abs(x));          // la placa engorda poco a poco: no se nota dónde empieza
  h = mez(h, .3, S(3.4, 2.3, Math.abs(z - caminoZ(x))) * S(62, 56, Math.abs(x)));                       // la carretera, casi limpia
  h = mez(h, .32, S(2.6, .8, Math.abs(x - 1.8 - 1.2 * Math.sin(z / 7))) * S(-26, -16, z) * S(6, 2, z));   // la calle
  return h + .55 * S(43, 45, u) * S(47.5, 45.5, u) * S(60, 50, Math.abs(x));                             // el cordón que deja la quitanieves
}
export const casaEn = (c, x, z, m = 0) => { const a = x - c.x, b = z - c.z, p = a * c.c - b * c.s, q = a * c.s + b * c.c; return Math.abs(p) < c.w / 2 + m && Math.abs(q) < c.d / 2 + m; };
