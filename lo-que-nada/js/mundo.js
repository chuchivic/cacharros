// El valle, hecho con números: relieve, campos, pueblo, bosque y lo que se mueve. Aquí no se dibuja nada.
// Metros. El pueblo está en el origen, la cámara mira hacia -z y +y es arriba.
export const LADO = 2000, X0 = -1000, Z0 = -1440;   // el cuadrado donde la niebla se puede tocar
const S = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); }, mez = (a, b, t) => a + (b - a) * t;
export const dado = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const P = new Float32Array(65536); { const r = dado(77); for (let i = 0; i < 65536; i++) P[i] = r(); }
const h2 = (x, y) => P[((x & 255) + (y & 255) * 256)];
function ruido(x, y) { const i = Math.floor(x), j = Math.floor(y); let f = x - i, k = y - j; f = f * f * f * (f * (f * 6 - 15) + 10); k = k * k * k * (k * (k * 6 - 15) + 10); const a = h2(i, j), b = h2(i + 1, j), c = h2(i, j + 1), d = h2(i + 1, j + 1); return a + (b - a) * f + (c - a) * k + (a - b - c + d) * f * k; }
export function fbm(x, y, n = 5) { let s = 0, a = .5, t = 0; for (let i = 0; i < n; i++) { s += a * ruido(x, y); t += a; a *= .5; const q = x * 1.6 - y * 1.2 + 17.3; y = x * 1.2 + y * 1.6 + 9.1; x = q; } return s / t; }
const cresta = (x, y, n) => { let s = 0, a = .5, t = 0, w = 1; for (let i = 0; i < n; i++) { let v = 1 - Math.abs(2 * ruido(x, y) - 1); v *= v; s += a * v * w; w = Math.min(1, v * 1.6); t += a; a *= .5; const q = x * 1.6 - y * 1.2 + 5.7; y = x * 1.2 + y * 1.6 + 31.1; x = q; } return s / t; };

export const eje = z => 60 * Math.sin(z / 330 + .5) + 26 * Math.sin(z / 150 + 1) - 50;
const ancho = z => 135 + 30 * Math.sin(z / 230 + 2);
export const rio = z => eje(z) - 78 + 13 * Math.sin(z / 47) + 7 * Math.sin(z / 21);
export const OTEROS = [[-215, -330, 74, 88], [190, -640, 62, 95], [-70, -960, 58, 90]];
export function altura(x, z) {
  const ad = Math.abs(x - eje(z)), an = ancho(z), lejos = S(1100, 2600, Math.hypot(x, z + 200));
  let h = 0;
  if (lejos < 1) {
    const s = S(an, an + 420, ad), n = fbm(x / 420 + 3, z / 420 + 8, 6);
    h = 2.5 * fbm(x / 90, z / 90, 4) + .03 * ad;
    h += s * (70 + 260 * n) * mez(1, .62, S(-500, -1300, z)) + s * (1 - s) * 60 * (fbm(x / 130, z / 130, 4) - .5);
    h += 116 * S(120, 400, z + 40 * (n - .5)) * (1 - .8 * s);                    // el risco desde el que se mira
    h += 9 * Math.exp(-(x * x + z * z) / 5200);                                  // el pueblo está un poco en alto
    for (const [a, b, c, r] of OTEROS) { const d2 = ((x - a) ** 2 + (z - b) ** 2) / (r * r); if (d2 < 6) h += c * Math.exp(-d2 * (1.05 + .5 * (n - .5))) * (1 + .22 * (fbm(x / 40, z / 40, 4) - .5)); }
    if (z < 170) { const r = Math.abs(x - rio(z)); if (r < 14) h -= 2.4 * (1 - S(3, 14, r)); }
  }
  if (lejos > 0) { const c = cresta(x / 3600 + 1.37, z / 3600 + .62, 7), m = S(1500, 9000, Math.hypot(x, z)); h = mez(h, -95 + (330 + 520 * m) * c * c * 1.25, lejos); }
  return h;
}
const pend = (x, z, e = 6) => Math.hypot(altura(x + e, z) - altura(x - e, z), altura(x, z + e) - altura(x, z - e)) / (2 * e);

/* ---------- caminos ---------- */
function curva(pts, paso = 3) { // Catmull-Rom, a pasos iguales
  const o = []; for (let i = 0; i < pts.length - 1; i++) { const a = pts[Math.max(0, i - 1)], b = pts[i], c = pts[i + 1], d = pts[Math.min(pts.length - 1, i + 2)], n = Math.ceil(Math.hypot(c[0] - b[0], c[1] - b[1]) / paso);
    for (let k = 0; k < n; k++) { const t = k / n, f = j => .5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t); o.push([f(0), f(1)]); } }
  return o; }
export function haz(semilla) {
  const r = dado(semilla), az = (a, b) => a + (b - a) * r();
  const via = []; for (let z = -1400; z <= -120; z += 90) via.push([eje(z) + 42 + 14 * Math.sin(z / 120), z]);
  via.push([28, -60], [24, 0], [6, 48], [-60, 78], [-150, 70], [-230, 98], [-330, 90], [-460, 120]);
  const carretera = curva(via), calle = curva([[24, -6], [-6, -16], [-44, -12], [-86, -34], [rio(-52) - 6, -52], [-190, -110], [-240, -200], [-262, -290], [-222, -322]]), sendero = curva([[-60, 74], [-50, 20], [-52, -60], [eje(-150) - 48, -150], [eje(-260) - 52, -260], [eje(-380) - 40, -380]]);
  const cerca = (c, x, z) => { let m = 1e9; for (let i = 0; i < c.length; i += 2) { const d = (c[i][0] - x) ** 2 + (c[i][1] - z) ** 2; if (d < m) m = d; } return Math.sqrt(m); };

  /* ---------- casas ---------- */
  const V = [];   // posición 3, normal 3, uv 2, color 3, material 1
  const cara = (a, b, c, d, col, m, uv = [0, 0, 1, 0, 1, 1, 0, 1]) => { const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [d[0] - a[0], d[1] - a[1], d[2] - a[2]]; let n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; const l = Math.hypot(...n) || 1; n = n.map(q => q / l);
    const q = [a, b, c, d]; for (const i of [0, 1, 2, 0, 2, 3]) V.push(...q[i], ...n, uv[i * 2], uv[i * 2 + 1], ...col, m); };
  const local = (x, y, z, ang) => { const c = Math.cos(ang), s = Math.sin(ang); return (a, b, d) => [x + a * c + d * s, y + b, z - a * s + d * c]; };
  const caja = (T, x, y, z, w, h, d, col, m = 2, uw = 1, uh = 1) => { const a = w / 2, b = d / 2, p = (i, j, k) => T(x + i * a, y + j * h, z + k * b), uv = [0, 0, uw, 0, uw, uh, 0, uh];
    cara(p(-1, 0, 1), p(1, 0, 1), p(1, 1, 1), p(-1, 1, 1), col, m, uv); cara(p(1, 0, -1), p(-1, 0, -1), p(-1, 1, -1), p(1, 1, -1), col, m, uv); cara(p(1, 0, 1), p(1, 0, -1), p(1, 1, -1), p(1, 1, 1), col, m, uv); cara(p(-1, 0, -1), p(-1, 0, 1), p(-1, 1, 1), p(-1, 1, -1), col, m, uv); cara(p(-1, 1, 1), p(1, 1, 1), p(1, 1, -1), p(-1, 1, -1), col, 2); };
  const barra = (a, b, g, col) => { const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = Math.abs(d[1]) > Math.hypot(d[0], d[2]) * 2 ? [[g, 0, 0], [0, 0, g]] : [[0, g, 0], [-d[2], 0, d[0]].map(q => q * g / Math.hypot(d[0], d[2]))];
    for (const w of v) cara([a[0] - w[0], a[1] - w[1], a[2] - w[2]], [b[0] - w[0], b[1] - w[1], b[2] - w[2]], [b[0] + w[0], b[1] + w[1], b[2] + w[2]], [a[0] + w[0], a[1] + w[1], a[2] + w[2]], col, 3); };
  const TEJA = [[.36, .15, .085], [.31, .135, .085], [.40, .18, .10], [.27, .125, .09]], PARED = [[.62, .58, .50], [.70, .67, .60], [.50, .44, .36], [.42, .38, .33], [.66, .56, .42], [.74, .72, .68]];
  const una = (x, z, ang, w, d, pisos, o = {}) => {
    let y = 1e9, y2 = -1e9; const T0 = local(x, 0, z, ang); for (const i of [-1, 1]) for (const k of [-1, 1]) { const p = T0(i * w / 2, 0, k * d / 2), q = altura(p[0], p[2]); y = Math.min(y, q); y2 = Math.max(y2, q); }
    const luzp = az(.62, .92), T = local(x, y2, z, ang), h = pisos * 2.75 + .4, pared = o.pared || PARED[r() * PARED.length | 0].map(q => q * luzp), teja = o.teja || TEJA[r() * TEJA.length | 0], al = d / 2 * (o.pico || az(.52, .68)), a = w / 2, b = d / 2, m = o.ciega ? 2 : 0, id = Math.floor(r() * 90) * 10, nx = Math.max(1, Math.round((w - .6) / 2.7)), nz = Math.max(1, Math.round((d - .6) / 3.1));
    caja(T, 0, y - y2 - 1, 0, w + .16, 1.35 + y2 - y, d + .16, [.33, .31, .28]);
    const uv = n => [id, 0, id + n, 0, id + n, pisos, id, pisos], p = (i, j, k) => T(i * a, j, k * b);
    cara(p(-1, 0, 1), p(1, 0, 1), p(1, h, 1), p(-1, h, 1), pared, m, uv(nx)); cara(p(1, 0, -1), p(-1, 0, -1), p(-1, h, -1), p(1, h, -1), pared, m, uv(nx));
    cara(p(1, 0, 1), p(1, 0, -1), p(1, h, -1), p(1, h, 1), pared, m, uv(nz)); cara(p(-1, 0, -1), p(-1, 0, 1), p(-1, h, 1), p(-1, h, -1), pared, m, uv(nz));
    for (const i of [-1, 1]) cara(p(i, h, i), p(i, h, -i), p(i, h + al, 0), p(i, h + al, 0), pared, 2);
    const e = .5, s = al / b, v = (i, k) => T(i * (a + .4), h - e * s, k * (b + e)), c = i => T(i * (a + .4), h + al, 0), g = .22, sube = q => [q[0], q[1] + g, q[2]];
    for (const k of [1, -1]) { cara(sube(v(-k, k)), sube(v(k, k)), sube(c(k)), sube(c(-k)), teja, 1, [0, 0, w, 0, w, d / 2 + 1, 0, d / 2 + 1]); cara(v(-k, k), v(k, k), sube(v(k, k)), sube(v(-k, k)), teja, 2);
      for (const i of [-1, 1]) cara(v(i, k), c(i), sube(c(i)), sube(v(i, k)), teja, 2); }
    if (!o.ciega) { const q = az(-.32, .32) * w, k = az(-.3, .3) * d; caja(T, q, h + al * (1 - Math.abs(k) / b) - .6, k, .9, 1.9, .7, pared.map(q => q * .8)); caja(T, q, h + al * (1 - Math.abs(k) / b) + 1.3, k, 1.1, .16, .9, [.25, .13, .09]); }
    return y2 + h + al; };
  const sitio = [{ x: -24, z: -40, r: 24 }], libre = (x, z, R) => sitio.every(s => Math.hypot(s.x - x, s.z - z) > s.r + R);
  // La iglesia, con la torre lo bastante alta para asomar de la niebla
  const PI = [.50, .44, .35], ix = -24, iz = -40, ia = .42; una(ix, iz, ia, 25, 11, 3, { ciega: 1, pared: PI, pico: .8 });
  const IT = local(ix, altura(ix, iz) - .5, iz, ia); caja(IT, -15.5, -3, 0, 7.4, 31, 7.4, PI, 4); caja(IT, -15.5, 28, 0, 8.2, .7, 8.2, [.42, .37, .3]);
  { const y = 28.7, q = 4, c = IT(-15.5, y + 13.5, 0), p = [[-1, 1], [1, 1], [1, -1], [-1, -1]].map(([i, k]) => IT(-15.5 + i * q, y, k * q)); for (let i = 0; i < 4; i++) cara(p[i], p[(i + 1) % 4], c, c, [.17, .175, .19], 5); barra([c[0], c[1] - .3, c[2]], [c[0], c[1] + 2.6, c[2]], .09, [.1, .1, .1]); barra([c[0] - .8, c[1] + 1.7, c[2]], [c[0] + .8, c[1] + 1.7, c[2]], .09, [.1, .1, .1]); }
  caja(IT, 4, 0, 8.6, 11, 4.2, 6, PI); // la sacristía
  const torre = IT(-15.5, 30, 0);
  // Casas a los lados de la carretera y de la calle, y luego sueltas hacia fuera
  const pon = (x, z, ang, o) => { const w = az(8, 13.5), d = az(7, 9.5), R = Math.hypot(w, d) / 2 - .6; if (!libre(x, z, R) || cerca(carretera, x, z) < d / 2 + 3 || cerca(calle, x, z) < d / 2 + 2 || Math.abs(x - rio(z)) < 16 || pend(x, z) > .3) return false; sitio.push({ x, z, r: R }); una(x, z, ang, w, d, r() < .3 ? 3 : 2, o); return true; };
  for (const [c, a, b] of [[carretera, -210, 90], [calle, -70, 20]]) for (let i = 2; i < c.length - 2; i++) { const [x, z] = c[i]; if (z < a || z > b || x < -150 || Math.hypot(x, z) > 175 || r() < .25) continue; const t = Math.atan2(c[i + 1][0] - c[i - 1][0], c[i + 1][1] - c[i - 1][1]), l = r() < .5 ? 1 : -1, s = az(8.5, 11); pon(x + Math.cos(t) * s * l, z - Math.sin(t) * s * l, t - Math.PI / 2 + az(-.05, .05)); }
  for (let i = 0; i < 520 && sitio.length < 62; i++) { const a = r() * 6.283, d = 26 + 95 * Math.sqrt(r()); pon(Math.cos(a) * d * 1.05 - 4, Math.sin(a) * d - 25, Math.round(a / 1.57) * 1.57 + az(-.35, .35)); }
  for (const [x, z] of [[120, -290], [128, -304], [-140, -210], [80, -520], [-120, -600], [150, -160], [-250, 20], [-262, 34], [10, -760]]) { const w = az(9, 15); sitio.push({ x, z, r: 9 }); una(x, z, r() * 3, w, az(7, 9), r() < .5 ? 1 : 2, r() < .35 ? { ciega: 1, pared: PARED[3] } : {}); }
  // La ermita del otero
  const [ox, oz] = OTEROS[0]; una(ox, oz, .3, 13, 7, 2, { ciega: 1, pared: [.6, .56, .48], teja: TEJA[0] }); const ET = local(ox, altura(ox, oz), oz, .3); caja(ET, -6.6, 0, 0, 1.4, 10.6, 5, [.6, .56, .48], 6); sitio.push({ x: ox, z: oz, r: 14 });
  // El cementerio y la valla
  for (const [a, b, w, d] of [[52, -98, 26, .6], [52, -122, 26, .6], [39, -110, .6, 24], [65, -110, .6, 24]]) caja(local(a, altura(a, b), b, 0), 0, -1.5, 0, w, 3.6, d, [.55, .52, .46]);
  for (let i = 0; i < 26; i++) { const x = 43 + (i % 7) * 3, z = -118 + (i / 7 | 0) * 5; caja(local(x, altura(x, z), z, 0), 0, -.2, 0, .9, 1.5, .25, [.62, .61, .58]); } sitio.push({ x: 52, z: -110, r: 19 });
  // El campo de fútbol, algo torcido, como todos
  const CF = { x: eje(-215) + 88, z: -222, a: .24, w: 62, d: 40 }; sitio.push({ x: CF.x, z: CF.z, r: 38 }); { const T = local(CF.x, 0, CF.z, CF.a), B = [.8, .8, .78]; for (const s of [-1, 1]) { const p = [-3.6, 3.6].map(k => { const q = T(s * CF.w / 2, 0, k); q[1] = altura(q[0], q[2]); return q; }), q = p.map(k => [k[0], k[1] + 2.5, k[2]]); barra(p[0], q[0], .08, B); barra(p[1], q[1], .08, B); barra(q[0], q[1], .08, B); } }
  // El puente de la calle sobre el río
  { const x = rio(-52), z = -52; caja(local(x, altura(x + 14, z) - .3, z, .15), 0, 0, 0, 26, .6, 5, [.45, .42, .37]); for (const k of [-2.4, 2.4]) caja(local(x, altura(x + 14, z), z, .15), 0, 0, k, 26, 1.1, .4, [.48, .45, .39]); }
  // Ovejas
  const PR = [eje(-330) + 62, -345]; for (let i = 0; i < 34; i++) { const a = r() * 6.28, d = 24 * Math.sqrt(r()), x = PR[0] + Math.cos(a) * d * 1.4, z = PR[1] + Math.sin(a) * d, T = local(x, altura(x, z), z, r() * 6.28), L = az(.66, .8); caja(T, 0, .45, 0, 1.15, .62, .62, [L, L * .96, L * .87]); caja(T, 0, .55, 0, .9, .62, .5, [L, L * .96, L * .87]); caja(T, .68, .75, 0, .34, .3, .26, [.12, .11, .1]); for (const s of [-.35, .35]) caja(T, s, 0, 0, .1, .5, .4, [.14, .13, .12]); }
  // Torres eléctricas: cruzan el valle de lado a lado
  const cables = [], AC = [.20, .21, .22], tp = [[-520, -300], [-318, -455], [-60, -640], [120, -770], [380, -950], [600, -1110]], br = [];
  tp.forEach(([x, z], i) => { const y = altura(x, z), a = Math.atan2(tp[Math.min(5, i + 1)][0] - tp[Math.max(0, i - 1)][0], tp[Math.min(5, i + 1)][1] - tp[Math.max(0, i - 1)][1]), T = local(x, y, z, a), H = 46, an = t => 4 * (1 - t) ** 1.5 + .55, n = 9, e = [[-1, -1], [1, -1], [1, 1], [-1, 1]], q = (k, t) => T(e[k % 4][0] * an(t), t * H, e[k % 4][1] * an(t));
    for (let j = 0; j < n; j++) for (let k = 0; k < 4; k++) { const t = j / n, u = (j + 1) / n; barra(q(k, t), q(k, u), .15, AC); barra(q(k, t), q(k + 1, u), .08, AC); barra(q(k + 1, t), q(k, u), .08, AC); }
    const b = []; for (const [t, L] of [[.70, 7.5], [.82, 9], [.94, 6.5]]) for (const s of [-1, 1]) { const f = T(s * L, t * H, 0); barra(T(0, t * H + 1.6, 0), f, .1, AC); barra(T(0, t * H - .4, 0), f, .1, AC); b.push([f[0], f[1] - 1.6, f[2]]); } b.push(T(0, H, 0)); br.push(b); sitio.push({ x, z, r: 9 }); });
  for (let i = 0; i < br.length - 1; i++) for (let k = 0; k < 7; k++) { const a = br[i][k], b = br[i + 1][k], N = 24, f = Math.hypot(a[0] - b[0], a[2] - b[2]) * .035, p = j => { const t = j / N; return [mez(a[0], b[0], t), mez(a[1], b[1], t) - f * 4 * t * (1 - t), mez(a[2], b[2], t)]; }; for (let j = 0; j < N; j++) for (const q of [p(j), p(j + 1)]) cables.push(...q, 0, 1, 0, 0, 0, .1, .1, .11, 3); }
  // Farolas
  const farolas = []; for (const [c, paso] of [[carretera, 8], [calle, 8]]) for (let i = 4; i < c.length - 1; i += paso) { const [x, z] = c[i]; if (Math.hypot(x, z + 15) > 128) continue; const t = Math.atan2(c[i + 1][0] - c[i][0], c[i + 1][1] - c[i][1]), a = x + Math.cos(t) * 3.7, b = z - Math.sin(t) * 3.7, y = altura(a, b); farolas.push([a, y + 5.4, b]); barra([a, y - .5, b], [a, y + 5.6, b], .07, [.12, .13, .13]); }

  /* ---------- pintura del suelo: un color por punto ---------- */
  const lz = document.createElement('canvas'); lz.width = lz.height = 2048; const c = lz.getContext('2d'), M = 1024, chico = document.createElement('canvas'); chico.width = chico.height = M; const cc = chico.getContext('2d'), im = cc.createImageData(M, M), setos = [];
  const CAMPO = [[74, 82, 34], [92, 92, 44], [62, 76, 32], [104, 84, 54], [84, 66, 44], [118, 104, 62], [70, 88, 38], [96, 98, 52]], giro = .35, cg = Math.cos(giro), sg = Math.sin(giro), E = LADO / M;
  const H = new Float32Array(M * M); for (let j = 0; j < M; j += 2) for (let i = 0; i < M; i += 2) { const v = altura(X0 + (i + 1) * E, Z0 + (j + 1) * E); H[j * M + i] = H[j * M + i + 1] = H[(j + 1) * M + i] = H[(j + 1) * M + i + 1] = v; }
  for (let j = 0; j < M; j++) for (let i = 0; i < M; i++) {
    const x = X0 + (i + .5) * E, z = Z0 + (j + .5) * E, a = Math.min(M - 3, i), b = Math.min(M - 3, j), s = Math.hypot(H[b * M + a + 2] - H[b * M + a], H[(b + 2) * M + a] - H[b * M + a]) / (2 * E), ad = Math.abs(x - eje(z));
    const n = fbm(x / 60, z / 60, 3), f = ruido(x / 9, z / 9), sl = (1 - S(.16, .26, s)) * (1 - S(ancho(z) + 50, ancho(z) + 95, ad)) * (1 - S(150, 190, z));
    let R = mez(62, 78, n) + 10 * f, G = mez(66, 72, n) + 9 * f, B = mez(32, 36, n) + 5 * f;                      // pasto y monte
    { const bo = S(.34, .44, fbm(x / 150 + 40, z / 150, 4)) * S(ancho(z) + 30, ancho(z) + 60, ad); R = mez(R, 40, bo * .75); G = mez(G, 42, bo * .75); B = mez(B, 22, bo * .75); }
    const ro = S(.55, .85, s + .25 * (n - .5)); R = mez(R, 104, ro); G = mez(G, 98, ro); B = mez(B, 90, ro);
    if (sl > .02) { let u = (x * cg + z * sg) + 9 * (n - .5), v = (-x * sg + z * cg) + 9 * (f - .5) * .4; const fj = Math.floor(v / 46); u += h2(fj, 3) * 80; const an = 52 + 40 * h2(fj, 9), fi = Math.floor(u / an), q = h2(fi + 40, fj + 90), K = CAMPO[q * 8 | 0], bu = Math.min(u - fi * an, (fi + 1) * an - u), bv = Math.min(v - fj * 46, (fj + 1) * 46 - v), bo = Math.min(bu, bv), surco = q * 8 % 1 < .4 ? .9 + .1 * Math.sin(v * 2.6) : 1, l = (.86 + .3 * f * n * 2) * surco, se = 1 - S(.8, 2.4, bo);
      R = mez(R, mez(K[0] * l, 52, se), sl); G = mez(G, mez(K[1] * l, 50, se), sl); B = mez(B, mez(K[2] * l, 28, se), sl);
      if (bo < 1.3 && sl > .7 && P[(i * 7 + j * 131) & 65535] < .05) setos.push([x, z]); }
    const k = (j * M + i) * 4; im.data[k] = R; im.data[k + 1] = G; im.data[k + 2] = B; im.data[k + 3] = 255; }
  cc.putImageData(im, 0, 0); c.imageSmoothingQuality = 'high'; c.drawImage(chico, 0, 0, 2048, 2048);
  const e = 2048 / LADO, px = (x, z) => [(x - X0) * e, (z - Z0) * e], raya = (q, w, col, d = []) => { c.beginPath(); q.forEach((p, i) => c[i ? 'lineTo' : 'moveTo'](...px(...p))); c.lineWidth = w * e; c.strokeStyle = col; c.setLineDash(d); c.lineJoin = c.lineCap = 'round'; c.stroke(); c.setLineDash([]); };
  { const [a, b] = px(-5, -28), g = c.createRadialGradient(a, b, 20, a, b, 105 * e); g.addColorStop(0, 'rgba(122,112,96,.95)'); g.addColorStop(.55, 'rgba(112,104,82,.6)'); g.addColorStop(1, 'rgba(100,96,60,0)'); c.fillStyle = g; c.fillRect(a - 130, b - 130, 260, 260); }
  const agua = []; for (let z = 168; z > -1420; z -= 6) agua.push([rio(z), z]); raya(agua, 9, 'rgb(84,80,60)'); raya(agua, 5.4, 'rgb(118,130,136)');
  raya(sendero, 2, 'rgba(140,124,96,.8)'); raya(calle, 5, 'rgb(112,106,96)'); raya(carretera, 8, 'rgb(98,94,76)'); raya(carretera, 6, 'rgb(74,74,76)'); raya(carretera, .3, 'rgba(210,208,196,.6)', [4, 7]);
  c.save(); c.translate(...px(CF.x, CF.z)); c.rotate(-CF.a); c.scale(e, e); c.fillStyle = 'rgb(76,96,44)'; c.fillRect(-34, -23, 68, 46); c.strokeStyle = 'rgba(214,218,204,.8)'; c.lineWidth = .7; c.strokeRect(-31, -20, 62, 40); c.beginPath(); c.moveTo(0, -20); c.lineTo(0, 20); c.moveTo(6, 0); c.arc(0, 0, 6, 0, 7); c.stroke(); for (const s of [-1, 1]) c.strokeRect(s * 31 - (s > 0 ? 9 : 0), -10, 9, 20); c.restore();

  /* ---------- la cámara y el bosque ---------- */
  const cam = [34, 124, 326];
  const A = [], planta = (x, z, y, h, tipo) => A.push(x, y, z, h, tipo, r());
  const tapa = (x, z, alto) => { const dx = x - cam[0], dz = z - cam[2], d = Math.hypot(dx, dz); if (d < 24) return true; if (dz > 30 || d > 420) return false; const az = Math.atan2(dx + dz * -.08, -dz); return Math.abs(az) < .44 && (alto - cam[1]) / d > -.47 + .07 * Math.min(1, d / 300); };
  for (let i = 0; i < 190000 && A.length / 6 < 46000; i++) {
    const cer = i < 125000, x = cer ? X0 + r() * LADO : cam[0] + (r() - .5) * 5200, z = cer ? Z0 + r() * LADO : -700 - r() * 3600; if (!cer && x > X0 && x < -X0 && z > Z0) continue;
    const n = fbm(x / 150 + 40, z / 150, 4), ad = Math.abs(x - eje(z)), valle = cer && ad < ancho(z) + 46 && OTEROS.every(o => Math.hypot(x - o[0], z - o[1]) > o[3] * 1.2); if (valle && z < 130) continue; if (n < .33 + .14 * r()) continue;
    const s = pend(x, z); if (s > .95) continue; const y = altura(x, z), hh = az(9, 25) * (.72 + .55 * n); if (y < -40 || !libre(x, z, 7) || cer && (cerca(carretera, x, z) < 7 || cerca(calle, x, z) < 6) || tapa(x, z, y + hh)) continue;
    r() < .13 ? planta(x, z, y - .4, hh * .72, 4 + (r() * 2 | 0)) : planta(x, z, y - .5, hh, r() * 4 | 0); }
  for (let z = 150; z > -1400; z -= az(5, 13)) for (const l of [-1, 1]) if (r() < .62) { const x = rio(z) + l * az(7, 12); if (libre(x, z, 4) && cerca(calle, x, z) > 6 && cerca(carretera, x, z) > 6) planta(x, z, altura(x, z) - .4, az(9, 19), 4 + (r() * 2 | 0)); }
  for (const [x, z] of setos) if (libre(x, z, 3) && cerca(carretera, x, z) > 5 && cerca(calle, x, z) > 4 && Math.hypot(x, z) > 60) r() < .12 ? planta(x, z, altura(x, z) - .3, az(7, 12), 4 + (r() * 2 | 0)) : planta(x, z, altura(x, z) - .3, az(1.6, 3.4), 6 + (r() * 2 | 0));
  for (let i = 0; i < 240; i++) { const a = r() * 6.28, d = 20 + 110 * r(), x = Math.cos(a) * d, z = Math.sin(a) * d - 20; if (libre(x, z, 2.5) && cerca(carretera, x, z) > 5 && cerca(calle, x, z) > 4) r() < .45 ? planta(x, z, altura(x, z) - .3, az(6, 11), 4 + (r() * 2 | 0)) : planta(x, z, altura(x, z) - .2, az(1.5, 3), 6 + (r() * 2 | 0)); }
  return { malla: new Float32Array(V), cables: new Float32Array(cables), arboles: new Float32Array(A), suelo: lz, farolas, carretera, sendero, torre, cam, V: [0, 0] };
}

/* ---------- mallas del relieve ---------- */
export function relieve() {
  const N = 400, v = new Float32Array((N + 1) ** 2 * 6), h = new Float32Array((N + 3) ** 2), e = LADO / N; for (let j = 0; j < N + 3; j++) for (let i = 0; i < N + 3; i++) h[j * (N + 3) + i] = altura(X0 + (i - 1) * e, Z0 + (j - 1) * e);
  for (let j = 0, k = 0; j <= N; j++) for (let i = 0; i <= N; i++) { const q = (j + 1) * (N + 3) + i + 1, nx = h[q - 1] - h[q + 1], nz = h[q - N - 3] - h[q + N + 3], l = Math.hypot(nx, 2 * e, nz); v[k++] = X0 + i * e; v[k++] = h[q]; v[k++] = Z0 + j * e; v[k++] = nx / l; v[k++] = 2 * e / l; v[k++] = nz / l; }
  return { v, i: tira(N, N) };
}
export function lejania(cam) { // en abanico: anillos cada vez más anchos
  const A = 420, R = 170, v = new Float32Array((A + 1) * (R + 1) * 6); let k = 0;
  for (let j = 0; j <= R; j++) { const r = 520 * Math.pow(34, j / R); for (let i = 0; i <= A; i++) { const a = (i / A - .5) * 2.7, x = cam[0] + Math.sin(a) * r, z = cam[2] - Math.cos(a) * r, e = r * .008, h = altura(x, z), nx = altura(x - e, z) - altura(x + e, z), nz = altura(x, z - e) - altura(x, z + e), l = Math.hypot(nx, 2 * e, nz); v[k++] = x; v[k++] = h - r * r / 1.27e7; v[k++] = z; v[k++] = nx / l; v[k++] = 2 * e / l; v[k++] = nz / l; } }
  return { v, i: tira(A, R) };
}
function tira(a, b) { const o = new Uint32Array(a * b * 6); let k = 0; for (let j = 0; j < b; j++) for (let i = 0; i < a; i++) { const p = j * (a + 1) + i; o[k++] = p; o[k++] = p + a + 1; o[k++] = p + 1; o[k++] = p + 1; o[k++] = p + a + 1; o[k++] = p + a + 2; } return o; }

/* ---------- los árboles, dibujados rama a rama ----------
   Cada uno es una lámina que mira a la cámara. No guarda colores: rojo y verde dicen hacia dónde mira cada ramita y el azul, lo tapada que está. */
export const CW = 320, CH = 640;
export function laminas() {
  const lz = document.createElement('canvas'); lz.width = CW * 8; lz.height = CH; const c = lz.getContext('2d', { willReadFrequently: true }), r = dado(5), az = (a, b) => a + (b - a) * r(); c.lineCap = 'round';
  const col = (nx, ny, s) => `rgb(${(nx * .5 + .5) * 255 | 0},${(ny * .5 + .5) * 255 | 0},${Math.max(0, Math.min(1, s)) * 255 | 0})`;
  const trazo = (x, y, X, Y, w) => { c.lineWidth = w; c.beginPath(); c.moveTo(x, y); c.lineTo(X, Y); c.stroke(); };
  for (let t = 0; t < 8; t++) {
    c.save(); c.beginPath(); c.rect(t * CW, 0, CW, CH); c.clip(); c.translate(t * CW + CW / 2, CH - 4); const H = CH - 14;
    if (t < 4) { // abeto
      c.strokeStyle = col(0, 0, .25); trazo(0, 0, 0, -H * .5, 7); trazo(0, -H * .5, 0, -H * .97, 3);
      const ra = [], R = [112, 96, 124, 104][t], des = [.05, .1, .04, .16][t];
      for (let y = des; y < .985; y += .012 + .012 * (1 - y)) { const n = 5 + r() * 4 | 0, f0 = r() * 6.28; for (let k = 0; k < n; k++) { const f = f0 + k / n * 6.28 + az(-.3, .3); ra.push([y, f, R * Math.pow(1 - y, .8) * az(.62, 1.12) + 4]); } }
      ra.sort((a, b) => Math.sin(a[1]) - Math.sin(b[1]) || b[0] - a[0]);
      for (const [y, f, L] of ra) { const cx = Math.cos(f), sz = Math.sin(f), Y = -y * H, n = Math.max(4, L * .3 | 0), cae = .2 + .28 * (1 - y); let px = 0, py = Y;
        for (let i = 1; i <= n; i++) { const u = i / n, X = cx * L * u, q = Y + L * (cae * u - .24 * u * u * (1 + y)) + sz * L * .13 * u, s = (.22 + .6 * u) * (.72 + .28 * sz) + .12 * r(); c.strokeStyle = col(cx * .75, .42, s * .8); trazo(px, py, X, q, 1.5);
          const g = (1.05 - u) * L * .24 + 3.4; for (const l of [-1, 1]) { c.strokeStyle = col(cx * .7 + l * .16, .3 + .35 * r(), s); trazo(X, q, X + cx * g * .55 + l * g * .42 * Math.abs(sz) + az(-1.5, 1.5), q + g * az(.12, .62), 1.35 + r()); }
          px = X; py = q; } }
    } else if (t < 6) { // caduco: ramas y las hojas que le quedan
      const hojas = [], rama = (x, y, a, L, w, n) => { const X = x + Math.sin(a) * L, Y = y - Math.cos(a) * L; c.strokeStyle = col(Math.sin(a) * .4, .1, .16); trazo(x, y, X, Y, w); if (n < 5) hojas.push([X, Y, L]); if (!n) return; const k = n > 5 ? 3 : 2 + (r() < .5); for (let i = 0; i < k; i++) rama(X, Y, a * .86 + az(-.56, .56) * (t === 5 ? .72 : 1), L * az(.66, .86), w * .64, n - 1); };
      rama(0, 0, 0, H * .19, 11, 7); const cy = -H * .56; for (const [x, y] of hojas) for (let i = 0; i < 3; i++) { const X = x + az(-11, 11), Y = y + az(-10, 10); c.fillStyle = col(X / 150 + az(-.25, .25), (cy - Y) / 260 + az(-.1, .35), .45 + (cy - Y) / 620 + X * .0006 + az(-.22, .25)); c.globalAlpha = .95; c.beginPath(); c.ellipse(X, Y, az(1.6, 3.8), az(1.4, 2.8), r() * 3, 0, 7); c.fill(); } c.globalAlpha = 1;
    } else for (let i = 0; i < 5200; i++) { const a = r() * 6.28, d = Math.sqrt(r()), X = Math.cos(a) * d * 132 * (.86 + .14 * Math.sin(a * 5 + t)), Y = -118 - Math.sin(a) * d * 112; if (i < 60) { c.strokeStyle = col(0, 0, .1); trazo(X * .1, 0, X, Y, 2); } c.fillStyle = col(X / 150, .2 + (-118 - Y) / 160, .3 + d * .2 + (-118 - Y) / 300 + r() * .28); c.beginPath(); c.ellipse(X, Y, az(2, 5), az(2, 4), r() * 3, 0, 7); c.fill(); }
    c.restore();
  }
  // fuera del dibujo, un tono neutro: así el borde no se oscurece al alejarse
  const im = c.getImageData(0, 0, lz.width, lz.height), d = im.data; for (let i = 0; i < d.length; i += 4) if (d[i + 3] < 8) { d[i] = 128; d[i + 1] = 160; d[i + 2] = 110; d[i + 3] = 0; }
  return new Uint8Array(d.buffer);
}
