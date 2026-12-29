// El animal: su forma, su piel y cómo se mueve. Medidas en metros; el cuerpo va de x = 0 (morro) a x = L (cola),
// con +y hacia el lomo y +z hacia su derecha. README.md explica el conjunto.
import { dado } from './mundo.js';
export const L = 165, K = 33;                       // largo, y vértebras
const S = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); }, mez = (a, b, t) => a + (b - a) * t, corta = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));

/* ---------- el perfil: lomo, vientre y medio ancho, en partes del largo ---------- */
const PERFIL = [ // s, lomo, vientre, medio ancho
  [0, .001, -.010, .004], [.006, .007, -.021, .016], [.02, .013, -.033, .029], [.05, .020, -.050, .044], [.10, .029, -.067, .058], [.15, .038, -.079, .067], [.20, .046, -.087, .073], [.27, .056, -.093, .079], [.35, .063, -.093, .081], [.45, .065, -.086, .077],
  [.55, .061, -.073, .067], [.65, .053, -.057, .052], [.75, .042, -.041, .035], [.84, .031, -.028, .020], [.91, .021, -.019, .0115], [.96, .012, -.011, .0085], [1, .004, -.004, .005]];
function perfil(s) { // cúbica monótona a trozos: sin bultos entre medidas
  let i = 0; while (i < PERFIL.length - 2 && s > PERFIL[i + 1][0]) i++; const a = PERFIL[Math.max(0, i - 1)], b = PERFIL[i], c = PERFIL[i + 1], d = PERFIL[Math.min(PERFIL.length - 1, i + 2)], h = c[0] - b[0], t = corta((s - b[0]) / h), o = [];
  for (let k = 1; k < 4; k++) { const m1 = i ? (c[k] - a[k]) / (c[0] - a[0]) : (c[k] - b[k]) / h * 1.8, m2 = (d[k] - b[k]) / (d[0] - b[0]), t2 = t * t, t3 = t2 * t; o.push((2 * t3 - 3 * t2 + 1) * b[k] + (t3 - 2 * t2 + t) * h * m1 + (3 * t2 - 2 * t3) * c[k] + (t3 - t2) * h * m2); }
  return o; }
// La boca: sale del morro, sube un poco y cae detrás, justo debajo del ojo
export const boca = s => -.004 + .010 * S(0, .09, s) - .034 * S(.105, .205, s);
export const OJO = [.212, -.0175], OJOR = 1.9;
function piel(s, a) { // a = 0 en el vientre, π en el lomo
  const [top, bot, w] = perfil(s), c = -Math.cos(a), z0 = Math.sin(a), yw = mez(bot, top, .46 + .1 * S(.2, 0, s)), chato = mez(1.75, 1, S(.02, .24, s));
  let y = yw + (c > 0 ? (top - yw) * Math.pow(c, chato) : (yw - bot) * c), z = w * Math.sign(z0) * Math.pow(Math.abs(z0), mez(.82, .94, S(.05, .4, s))), n = Math.abs(z0);
  const m = boca(s), dm = y - m, hay = S(.215, .19, s) * S(.0, .012, s);
  // el labio de abajo abraza al de arriba, y entre los dos queda un surco
  const labio = hay * S(-.045, -.004, dm) * S(.003, -.002, dm) * .0052, surco = hay * Math.exp(-((dm / .0019) ** 2)) * .0036; z += Math.sign(z0) * (labio - surco) * n; y -= labio * .3;
  // la cuenca del ojo, un poco salida, como en las de verdad
  { const q = Math.hypot(s - OJO[0], (y - OJO[1])); z += Math.sign(z0) * (.0062 * Math.exp(-((q / .021) ** 2)) - .0050 * Math.exp(-((q / .0088) ** 2))); }
  // quilla de la cola, con sus nudos
  if (c > .5) { const f = Math.pow((c - .5) * 2, 8), k = S(.70, .76, s) * S(.965, .90, s); y += f * k * (.0022 + .0030 * Math.pow(.5 + .5 * Math.cos((s - .72) / .0245 * 6.283), 1.5)); y += Math.pow((c - .5) * 2, 3) * .010 * Math.exp(-(((s - .625) / .032) ** 2)); }
  // los orificios, en su cresta
  if (c > .5) y += Math.pow((c - .5) * 2, 14) * .0052 * Math.exp(-(((s - .165) / .016) ** 2));
  return [s * L, y * L, z * L]; }

/* ---------- mallas: posición 3, normal 3, uv 2, parte 1 ----------
   Partes: 0 cuerpo, 1 y 2 aletas (derecha e izquierda, en sus propias medidas), 3 aleta del lomo y cola. */
export function malla(fina = 1) { // fina: menos triángulos en el móvil
  const V = [], I = []; let base = 0;
  const rejilla = (n0, m0, f, parte, uv, cierra) => { const n = Math.round(n0 * fina), m = 2 * Math.round(m0 * fina / 2); // f(i, j) da el punto; las normales se sacan de los vecinos
    const p = []; for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) p.push(f(i / n, j / m)); const q = (i, j) => p[corta(i, 0, n) * (m + 1) + (cierra ? (j + m) % m : corta(j, 0, m))];
    let hacia = 0; { const i = n >> 1; const me = [0, 1, 2].map(k => { let s = 0; for (let j = 0; j < m; j++) s += q(i, j)[k]; return s / m; }); for (let j = 0; j < m; j++) { const o = q(i, j), a = q(i + 1, j), b = q(i - 1, j), c = q(i, j + 1), d = q(i, j - 1), u = [a[0] - b[0], a[1] - b[1], a[2] - b[2]], v = [c[0] - d[0], c[1] - d[1], c[2] - d[2]]; hacia += (u[1] * v[2] - u[2] * v[1]) * (o[0] - me[0]) + (u[2] * v[0] - u[0] * v[2]) * (o[1] - me[1]) + (u[0] * v[1] - u[1] * v[0]) * (o[2] - me[2]); } hacia = Math.sign(hacia) || 1; }
    for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) { const a = q(i + 1, j), b = q(i - 1, j), c = q(i, j + 1), d = q(i, j - 1), u = [a[0] - b[0], a[1] - b[1], a[2] - b[2]], v = [c[0] - d[0], c[1] - d[1], c[2] - d[2]], k = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = (Math.hypot(...k) || 1) * hacia; V.push(...p[i * (m + 1) + j], k[0] / l, k[1] / l, k[2] / l, ...uv(i / n, j / m), parte); }
    for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = base + i * (m + 1) + j, b = a + m + 1; I.push(a, b, a + 1, a + 1, b, b + 1); } base += (n + 1) * (m + 1); };
  const sen = i => mez(i * i * (1.6 - .6 * i), i, .55);
  rejilla(300, 128, (i, j) => piel(sen(i), j * 6.283185), 0, (i, j) => [sen(i), j], true);
  // Perfil de ala, de borde de ataque a borde de salida y vuelta
  const gordo = c => 5 * (.2969 * Math.sqrt(c) - .126 * c - .3516 * c * c + .2843 * c ** 3 - .1036 * c ** 4), vuelta = j => { const a = j * 6.283185, c = .5 - .5 * Math.cos(a); return [c, Math.sin(a) >= 0 ? 1 : -1]; };
  // Aletas del pecho: larguísimas, con nudos en el borde de ataque
  const LA = L * .285, r = dado(9), nudos = Array.from({ length: 11 }, (_, i) => [(i + .7 + r() * .5) / 12, .5 + r() * .7, .016 + .012 * r()]);
  for (const l of [1, -1]) rejilla(96, 40, (i, j) => { const t = i, a = t * LA, [c, k] = vuelta(j); let ch = L * (.066 * Math.pow(1 - t, .38) * (1 - .22 * t) + .004) * (t > .985 ? Math.sqrt(Math.max(0, (1 - t) / .015)) : 1), del = -.38 * ch - L * .010 * Math.sin(t * 3.1); for (const n of nudos) del -= L * .0062 * n[1] * Math.exp(-(((t - n[0]) / n[2]) ** 2)) * S(.05, .15, t); const det = .62 * ch - L * .012 * Math.sin(t * 3.1) + L * .0016 * Math.sin(t * 34 + 1) * S(.2, .4, t), f = Math.exp(-a / 3.2);
    const x = mez(del - 2.4 * f, det + 4.2 * f, c); return [a, k * gordo(c) * (det - del) * (.17 + .05 * t) * (1 + .9 * f), x * l]; }, l > 0 ? 1 : 2, (i, j) => [i, j], true);
  // Lomo: una aleta pequeña y echada hacia atrás
  rejilla(24, 28, (i, j) => { const h = i * L * .024, [c, k] = vuelta(j), del = L * .628 + h * 1.45 + 1.6 * i * i, det = L * .682 + h * .72 - 1.8 * Math.sin(i * 2.6) + 1.7 * i * i * i, x = mez(del, Math.max(del + .15, det), c), y0 = L * .0505; return [x, y0 + h * (1 - .04 * i), k * gordo(c) * (det - del + 1) * .13 * (1 - i * .75) * (1 + 1.2 * Math.exp(-h / .8))]; }, 3, (i, j) => [.5 + .2 * i, j], true);
  // La cola: dos palas en una sola pieza, con su muesca
  const EN = L * .165; for (const l of [1, -1]) rejilla(72, 36, (i, j) => { const t = i, [c, k] = vuelta(j), z = EN * Math.sin(t * 1.5708) * (1 - .02 * t), u = z / EN, del = L * (.925 + .012 * u + .078 * Math.pow(u, 1.55) + .012 * u ** 6), det = L * (1.004 - .010 * Math.exp(-u * 14) + .024 * Math.sin(u * 2.7) - .006 * u + .0014 * Math.sin(u * 40 + 1) * S(.05, .2, u) * (1 - u)), ch = Math.max(.12, det - del); return [del + ch * c, k * gordo(c) * Math.min(ch, L * .06) * mez(.17, .06, S(0, .3, u)) * (1 - .6 * u) + .0, z * l + (l * k * 0)]; }, 3, (i, j) => [.3 + .5 * i, j], true);
  // Los ojos: bastante más grandes de lo que les tocaría, para que se note que miran. OJOR es el radio
  for (const l of [1, -1]) { const s = OJO[0], a0 = (() => { let a = 1.2, b = 2.6; for (let i = 0; i < 30; i++) { const m = (a + b) / 2; piel(s, m)[1] / L < OJO[1] ? a = m : b = m; } return a; })(), o = piel(s, a0); rejilla(30, 40, (i, j) => { const a = i * 3.1416, b = j * 6.283185, R = OJOR; return [o[0] + R * Math.sin(a) * Math.cos(b), o[1] + R * Math.sin(a) * Math.sin(b), l * (o[2] - .95 + R * Math.cos(a))]; }, 4, (i, j) => { const a = i * 3.1416, b = j * 6.283185; return [Math.sin(a) * Math.cos(b), Math.sin(a) * Math.sin(b)]; }, true); }
  return { v: new Float32Array(V), i: new Uint32Array(I) };
}

/* ---------- la piel, dibujada una vez ----------
   A lo largo, del morro a la cola; a lo ancho, una vuelta entera desde el vientre.
   Rojo: relieve (128 es liso). Verde: marcas claras. Azul: percebes. */
export function dibujaPiel(TW = 2048, TH = 1024) {
  const z = document.createElement('canvas'); z.width = TW; z.height = TH; const c = z.getContext('2d'), r = dado(31), az = (a, b) => a + (b - a) * r(); c.fillStyle = 'rgb(128,0,0)'; c.fillRect(0, 0, TW, TH); c.lineCap = 'round';
  const mancha = (x, y, R, col, al, ry = R) => { for (const oy of [-TH, 0, TH]) { if (y + oy < -R * 2 || y + oy > TH + R * 2) continue; c.save(); c.translate(x, y + oy); c.scale(1, ry / R); const g = c.createRadialGradient(0, 0, 0, 0, 0, R); g.addColorStop(0, `rgba(${col},${al})`); g.addColorStop(.6, `rgba(${col},${al * .6})`); g.addColorStop(1, `rgba(${col},0)`); c.fillStyle = g; c.fillRect(-R, -R, 2 * R, 2 * R); c.restore(); } };
  const px = TW / L;
  // hoyos y bultos anchos: nada en un animal es liso
  for (let i = 0; i < 900; i++) mancha(r() * TW, r() * TH, az(10, 60), r() < .5 ? '96,0,0' : '160,0,0', .16, az(8, 40));
  // arañazos: casi todos a lo largo, unos pocos cruzados
  for (let i = 0; i < 620; i++) { const x = r() * TW, y = r() * TH, l = Math.pow(r(), 2.4) * 15 * px + 10, a = (r() < .82 ? az(-.22, .22) : az(-1.4, 1.4)), b = az(-.25, .25) * l, cl = Math.pow(r(), 1.8); c.strokeStyle = `rgba(${108 + 10 * r() | 0},${120 + 120 * cl | 0},0,${.16 + .5 * cl})`; c.lineWidth = az(.6, 1.2 + 1.8 * cl); for (const oy of [-TH, 0, TH]) { c.beginPath(); c.moveTo(x, y + oy); c.quadraticCurveTo(x + Math.cos(a) * l * .5 - Math.sin(a) * b * .3, y + oy + Math.sin(a) * l * .5 + b * .3, x + Math.cos(a) * l, y + oy + Math.sin(a) * l); c.stroke(); } }
  // dentelladas: varias rayas a la vez
  for (let i = 0; i < 26; i++) { const x = r() * TW, y = r() * TH, a = az(-1.2, 1.2), l = az(20, 70), n = 4 + r() * 4 | 0; c.strokeStyle = `rgba(112,190,0,${az(.25, .5)})`; c.lineWidth = 1; for (let k = 0; k < n; k++) { const X = x - Math.sin(a) * k * 5, Y = y + Math.cos(a) * k * 5; c.beginPath(); c.moveTo(X, Y); c.quadraticCurveTo(X + Math.cos(a) * l * .5 + 4, Y + Math.sin(a) * l * .5 + 5, X + Math.cos(a) * l, Y + Math.sin(a) * l); c.stroke(); } }
  // mordiscos redondos ya cerrados
  for (let i = 0; i < 260; i++) { const x = az(.2, 1) * TW, y = r() * TH, R = az(2, 5.5), cl = r(); mancha(x, y, R, `118,${90 + 130 * cl | 0},0`, .7, R * 1.25); }
  // tubérculos del morro y de la mandíbula
  for (const [s0, s1, a, n] of [[.02, .15, .5, 9], [.03, .14, .455, 7], [.03, .14, .545, 7], [.03, .13, .32, 8], [.03, .13, .68, 8], [.03, .17, .25, 9], [.03, .17, .75, 9]]) for (let i = 0; i < n; i++) { const x = mez(s0, s1, (i + az(.2, .8)) / n) * TW; mancha(x, (a + az(-.01, .01)) * TH, 8, '255,20,30', .95, 14); }
  // percebes, en corros: barbilla, boca, garganta y alguno suelto
  const corro = (s, a, R, n) => { for (let i = 0; i < n; i++) { const f = r() * 6.283, d = Math.sqrt(-Math.log(1 - r() * .95)) * R * .6, x = s * TW + Math.cos(f) * d, y = a * TH + Math.sin(f) * d * 1.3, q = az(1.6, 4.4); mancha(x, y, q, '235,190,255', .95, q * 1.2); mancha(x, y, q * .38, '60,40,200', .9); } };
  corro(.018, .02, 34, 90); corro(.03, .97, 28, 60); for (const l of [1, -1]) { const v = a => l > 0 ? a : 1 - a; corro(.06, v(.24), 18, 36); corro(.20, v(.27), 24, 44); corro(.12, v(.10), 26, 40); corro(.31, v(.20), 34, 50); corro(.24, v(.33), 12, 14); corro(.52, v(.05), 20, 22); corro(.88, v(.3), 16, 16); } for (let i = 0; i < 26; i++) corro(r(), r(), 9, 4);
  // pliegues de detrás del ojo y de la comisura
  for (const l of [1, -1]) for (let i = 0; i < 7; i++) { const y = (l > 0 ? .345 : .655) * TH + l * -(i - 3) * 5; c.strokeStyle = 'rgba(70,0,0,.5)'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(.219 * TW, y); c.quadraticCurveTo(.232 * TW, y + (i - 3) * -l * 2, (.24 + .012 * r()) * TW, y + (i - 3) * -l * 6); c.stroke(); }
  // los orificios
  for (const k of [-1, 1]) { c.strokeStyle = 'rgba(0,0,0,.9)'; c.lineWidth = 4; c.beginPath(); c.moveTo(.158 * TW, (.5 + k * .004) * TH); c.quadraticCurveTo(.166 * TW, (.5 + k * .014) * TH, .174 * TW, (.5 + k * .017) * TH); c.stroke(); }
  return z;
}

/* ---------- postura: vértebras con su sitio y sus ejes ---------- */
const cr = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], un = a => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
export const cuerpo = () => ({ P: new Float32Array(K * 4), U: new Float32Array(K * 4), R: new Float32Array(K * 4), al: new Float32Array(8), cola: 0 });
const LV = L / (K - 1);
const guarda = (o, i, p, u, r) => { for (let k = 0; k < 3; k++) { o.P[i * 4 + k] = p[k]; o.U[i * 4 + k] = u[k]; o.R[i * 4 + k] = r[k]; } };
// Camino: una curva medida por su largo. El cuerpo entero pasa por donde ha pasado la cabeza.
export function camino(pts) { const o = []; let s = 0, a = null; for (let i = 0; i < pts.length - 1; i++) { const q = [pts[Math.max(0, i - 1)], pts[i], pts[i + 1], pts[Math.min(pts.length - 1, i + 2)]]; for (let k = 0; k < 40; k++) { const t = k / 40, p = [0, 1, 2].map(j => .5 * (2 * q[1][j] + (q[2][j] - q[0][j]) * t + (2 * q[0][j] - 5 * q[1][j] + 4 * q[2][j] - q[3][j]) * t * t + (3 * q[1][j] - q[0][j] - 3 * q[2][j] + q[3][j]) * t ** 3)); if (a) s += Math.hypot(p[0] - a[0], p[1] - a[1], p[2] - a[2]); o.push([s, ...p]); a = p; } }
  return { largo: s, marca: i => o[Math.min(o.length - 1, i * 40)][0], en(d) { d = corta(d, 0, s - .01); let a = 0, b = o.length - 1; while (b - a > 1) { const m = a + b >> 1; o[m][0] <= d ? a = m : b = m; } const f = (d - o[a][0]) / (o[b][0] - o[a][0]); return [1, 2, 3].map(k => mez(o[a][k], o[b][k], f)); } }; }
export function sigue(o, cam, d, t, { brio = 1, ladeo = 0, desvia } = {}) {
  const p = []; for (let i = 0; i < K; i++) { const s = i / (K - 1), q = cam.en(d - s * L), A = brio * (.35 + 6.2 * Math.pow(s, 2.3)); q[1] += A * Math.sin(t * 1.55 - s * 4.6); desvia?.(i, q); p.push(q); }
  for (let i = 0; i < K; i++) { const a = p[Math.max(0, i - 1)], b = p[Math.min(K - 1, i + 1)], f = un([a[0] - b[0], a[1] - b[1], a[2] - b[2]]), h = Math.hypot(f[0], f[2]) || 1, y = Math.atan2(f[1], h); // hacia dónde es arriba, sin volverse loco al ir en vertical
    const lx = f[0] / h, lz = f[2] / h; let u = [-lx * Math.sin(y), Math.cos(y), -lz * Math.sin(y)], r = cr(f, u); const c = Math.cos(ladeo), s = Math.sin(ladeo); const u2 = u.map((q, k) => q * c + r[k] * s); r = cr(f, u2); guarda(o, i, p[i], u2, r); }
  o.cola = .10 * Math.cos(t * 1.55 - 4.6) * brio; }
// En el aire manda la inercia: un cuerpo casi rígido que gira, con el espinazo arqueado
export function vuela(o, { p, cabeceo, rumbo, giro, arco, comba = 0, retuerce = 0 }) {
  const eje = s => { const c = cabeceo + arco * (.42 - s) * (1 + .6 * Math.max(0, s - .5)), h = rumbo + comba * (.42 - s); return [Math.cos(h) * Math.cos(c), Math.sin(c), Math.sin(h) * Math.cos(c), c, h]; };
  const i0 = Math.round(.42 * (K - 1)), q = []; q[i0] = p; for (let i = i0; i < K - 1; i++) { const f = eje((i + .5) / (K - 1)); q[i + 1] = [0, 1, 2].map(k => q[i][k] - f[k] * LV); } for (let i = i0; i > 0; i--) { const f = eje((i - .5) / (K - 1)); q[i - 1] = [0, 1, 2].map(k => q[i][k] + f[k] * LV); }
  for (let i = 0; i < K; i++) { const s = i / (K - 1), e = eje(s), f = [e[0], e[1], e[2]], u = [-Math.cos(e[4]) * Math.sin(e[3]), Math.cos(e[3]), -Math.sin(e[4]) * Math.sin(e[3])], r = cr(f, u), g = giro + retuerce * (.42 - s), c = Math.cos(g), n = Math.sin(g), u2 = u.map((q, k) => q * c + r[k] * n); guarda(o, i, q[i], u2, cr(f, u2)); } }
// Un punto del cuerpo (x hacia la cola, y, z) llevado al mundo
export function punto(o, x, y, z) { const q = corta(x / LV, 0, K - 1.001), i = q | 0, f = q - i, e = Math.max(0, x - L), g = []; for (let k = 0; k < 3; k++) { const a = i * 4 + k, m = v => v[a] + (v[a + 4] - v[a]) * f; g.push(m(o.P) + y * m(o.U) + z * m(o.R) + e * (o.P[(K - 1) * 4 + k] - o.P[(K - 2) * 4 + k]) / LV); } return g; }
export const RAIZ = [.292 * L, -.034 * L, .066 * L], LALETA = L * .285;
// Los ángulos de cada aleta: cuánto sube, cuánto se comba, cuánto se echa atrás y cuánto se tuerce
export function aleta(o, l, a) { const q = (l > 0 ? 0 : 4), [f, b, e] = [o.al[q], o.al[q + 1], o.al[q + 2]], D = [Math.sin(e) * Math.cos(f), Math.sin(f), l * Math.cos(e) * Math.cos(f)], N = [-Math.sin(e) * Math.sin(f), Math.cos(f), -l * Math.cos(e) * Math.sin(f)], c = .5 * b * a * a / LALETA; return punto(o, RAIZ[0] + D[0] * a + N[0] * c, RAIZ[1] + D[1] * a + N[1] * c, l * RAIZ[2] + D[2] * a + N[2] * c); }
// Lo que nota la niebla: el cuerpo como unas cuantas salchichas (punto, radio)
export function bultos(o) { const g = []; const pon = (a, ra, b, rb) => g.push([...a, ra, ...b, rb]);
  const N = 14; let a = null, ra; for (let i = 0; i <= N; i++) { const s = .012 + i / N * .95, [t, v, w] = perfil(s), q = punto(o, s * L, (t + v) / 2 * L, 0), R = L * ((t - v) / 2 * .5 + w * .5); if (a) pon(a, ra, q, R); a = q; ra = R; }
  for (const l of [1, -1]) { const m = aleta(o, l, LALETA * .5); pon(aleta(o, l, 0), 3, m, 2.6); pon(m, 2.6, aleta(o, l, LALETA), 1.4); pon(punto(o, L * .965, 0, 0), 2.2, punto(o, L * 1.0, 0, l * L * .15), 1.6); }
  return g; }
