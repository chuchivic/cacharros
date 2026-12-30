// Lo que se aplasta: cinco formas y, de cada una, tres versiones que por fuera casi no se distinguen. Al tocarlas, sí.
const { sin, cos, PI, hypot, max, min, abs, sqrt } = Math;

// fin: lo que acaba pasando. fondo: hasta dónde baja la prensa. revienta: cuánto hay que chafarla (0 a 1) para que estalle.
// peso, forma (memoria), estira y dobla (cuanto más, más blando), cede y aguanta (se abolla), dentro (aire o agua), pito (se escapa el aire), olvida (plastilina)
// vel: lo deprisa que se deja aplastar. Con una fuerza mide, la aguja llega a marca. blanda: se queda la marca del dedo. baila: al tocarla gira, y cuánto le cuesta; tumbo: cuánto se tambalea
// rompe: en cuántos trozos (n), de qué grosor, de qué color son las migas o el líquido (jugo) y si es seco. gana: la prensa no puede con ella
const DURA = { forma: 3e6, estira: 1e-6, dobla: 1e-6 };
export const VERSIONES = {
  vacia: { cosa: 'lata', nombre: 'Vacía', fin: 'aplasta', dice: 'Estaba vacía.', fondo: .4, peso: .5, forma: 25, olvida: 6, aguantaForma: .02, estira: 2e-7, dobla: 4e-7, cede: .3, aguanta: .03, chapa: .019, roce: .7, freno: 3, vel: 5, mide: 90, marca: .1 },
  llena: { cosa: 'lata', nombre: 'Llena', fin: 'estalla', dice: 'Estaba llena.', fondo: .4, revienta: .12, peso: 5, forma: 25, olvida: 6, aguantaForma: .02, estira: 6e-7, dobla: 4e-7, cede: .3, aguanta: .012, chapa: .019, roce: .7, freno: 5, dentro: 'agua', vel: 2.4, mide: 600, marca: .55 },
  broma: { cosa: 'lata', nombre: 'De broma', fin: 'aguanta', dice: 'Era de broma.', fondo: .8, peso: .8, forma: 4000, estira: 4e-5, dobla: 4e-5, chapa: .019, roce: .7, freno: 2.5, vel: 3.4, mide: 400, marca: .25 },
  sandia: { cosa: 'sandia', nombre: 'De verdad', fin: 'estalla', dice: 'Era de verdad.', fondo: .3, revienta: .34, peso: 9, forma: 1500, estira: 5e-6, dobla: 1e-5, roce: .8, freno: 7, dentro: 'agua', centra: 3, vel: 1.5, mide: 1700, marca: .72, rompe: { n: 24, jugo: 0 } },
  playa: { cosa: 'sandia', nombre: 'De playa', fin: 'aguanta', dice: 'Era de playa.', fondo: .42, peso: .35, forma: 600, estira: 1.5e-6, dobla: 4e-5, roce: .5, freno: 1.2, dentro: 'aire', duro: 1600, hincha: 1.06, centra: 5, vel: 4.2, mide: 110, marca: .22 },
  modelada: { cosa: 'sandia', nombre: 'Plastilina', fin: 'aplasta', dice: 'Era de plastilina.', fondo: .62, peso: 9, forma: 900, olvida: 45, blanda: true, aguantaForma: .012, estira: 2e-6, dobla: 1e-5, cede: .5, aguanta: .01, roce: .8, freno: 12, dentro: 'agua', centra: 2, vel: 2, mide: 7000, marca: .4 },
  goma: { cosa: 'pato', nombre: 'De goma', fin: 'aguanta', dice: 'Era de goma.', fondo: .42, peso: .9, forma: 3400, estira: 1.2e-5, dobla: 4e-5, roce: .75, freno: 3.5, dentro: 'aire', duro: 160, pito: 9, tieso: 70, centra: 3, vel: 4, mide: 230, marca: .3 },
  plastilina: { cosa: 'pato', nombre: 'Plastilina', fin: 'aplasta', dice: 'Era de plastilina.', fondo: .34, peso: 7, forma: 900, olvida: 45, blanda: true, aguantaForma: .012, estira: 2e-6, dobla: 1e-5, cede: .5, aguanta: .01, roce: .8, freno: 12, dentro: 'agua', vel: 2, mide: 7000, marca: .4 },
  porcelana: { cosa: 'pato', nombre: 'Porcelana', fin: 'estalla', dice: 'Era de porcelana.', fondo: .2, revienta: .05, peso: 3, ...DURA, roce: .8, freno: 2, vel: .22, mide: 900, marca: .35, rompe: { n: 46, grosor: .06, jugo: 5, seco: true } },
  crudo: { cosa: 'huevo', nombre: 'Crudo', fin: 'estalla', dice: 'Estaba crudo.', fondo: .12, revienta: .06, peso: 2, ...DURA, roce: .5, freno: 2, centra: 12, baila: 2.6, tumbo: .5, vel: .25, mide: 900, marca: .12, rompe: { n: 20, grosor: .035, jugo: 4 } },
  duro: { cosa: 'huevo', nombre: 'Duro', fin: 'aplasta', dice: 'Estaba duro.', fondo: .5, peso: 2, forma: 6000, olvida: 30, aguantaForma: .08, estira: 2e-6, dobla: 1e-5, cede: .5, aguanta: .02, roce: .7, freno: 6, dentro: 'agua', centra: 12, baila: .55, tumbo: 0, vel: 1.6, mide: 3000, marca: .3 },
  madera: { cosa: 'huevo', nombre: 'De madera', fin: 'aguanta', dice: 'Era de madera.', gana: 'Con este no puede.', fondo: 1.62, peso: 2, ...DURA, roce: .5, freno: 2, centra: 12, baila: .4, tumbo: 0, vel: .6, mide: 3000, marca: .7 },
  hierro: { cosa: 'yunque', nombre: 'De hierro', fin: 'aguanta', dice: 'Era de hierro.', gana: 'La prensa no puede más.', fondo: 1.86, peso: 60, ...DURA, roce: .9, freno: 4, vel: .5, mide: 3000, marca: .8 },
  carton: { cosa: 'yunque', nombre: 'De cartón', fin: 'aplasta', dice: 'Era de cartón.', fondo: .4, peso: .4, forma: 1500, olvida: 8, aguantaForma: .06, estira: 2e-7, dobla: 1e-6, cede: .3, aguanta: .06, chapa: .02, roce: .7, freno: 4, vel: 4, mide: 90, marca: .08 },
  chocolate: { cosa: 'yunque', nombre: 'Chocolate', fin: 'estalla', dice: 'Era de chocolate.', fondo: .25, revienta: .06, peso: 4, ...DURA, roce: .8, freno: 3, vel: .25, mide: 900, marca: .3, rompe: { n: 34, grosor: .13, jugo: 6, seco: true } },
};
export const COSAS = {}; for (const k in VERSIONES) (COSAS[VERSIONES[k].cosa] ||= []).push(k);
export const LATA = { r: .68, h: 2.3 };

export function forma(cosa) { return { lata, sandia, pato, huevo, yunque }[cosa](); }

// La lata: dos tapas hundidas y una pared de anillos. col son las columnas de la pared, para que no se atraviese al plegarse
function lata(T = 28, A = 19) {
  const { r, h } = LATA, x = [], tri = [], col = Array.from({ length: T }, () => []), R = [], anillo = (rad, y, ru = 0) => { const k = x.length / 3; for (let j = 0; j < T; j++) { const a = (j + (R.length % 2) * .5) / T * 2 * PI, q = rad * (1 + (Math.random() - .5) * ru); x.push(cos(a) * q, y, sin(a) * q); } R.push(k); return k; };
  const punta = y => { x.push(0, y, 0); return x.length / 3 - 1; }, abajo = punta(.1); anillo(r * .4, .1); anillo(r * .72, 0);
  for (let i = 0; i < A; i++) { const t = i / (A - 1), y = .1 + (h - .2) * t, cuello = min(1, min(t, 1 - t) * 9); anillo(r * (.86 + .14 * sin(cuello * PI / 2)), y, i && i < A - 1 ? .012 : 0); for (let j = 0; j < T; j++) col[j].push(R.at(-1) + j); }
  anillo(r * .78, h); anillo(r * .68, h - .1); anillo(r * .35, h - .1); const arriba = punta(h - .1);
  for (let j = 0; j < T; j++) tri.push(abajo, R[0] + j, R[0] + (j + 1) % T);
  for (let i = 1; i < R.length; i++) for (let j = 0; j < T; j++) { const a = R[i - 1], b = R[i], k = (j + 1) % T; if (i % 2) tri.push(a + j, b + j, a + k, a + k, b + j, b + k); else tri.push(a + j, b + j, b + k, a + j, b + k, a + k); }
  for (let j = 0; j < T; j++) tri.push(arriba, R.at(-1) + (j + 1) % T, R.at(-1) + j);
  return { x, tri: Uint16Array.from(tri), col, tapa: [abajo, R[0], R[1], R.at(-3), R.at(-2), R.at(-1), arriba] };
}
// Una esfera de triángulos iguales, para darle forma
export function esfera(niv = 3) {
  const f = (1 + sqrt(5)) / 2; let P = [[-1, f, 0], [1, f, 0], [-1, -f, 0], [1, -f, 0], [0, -1, f], [0, 1, f], [0, -1, -f], [0, 1, -f], [f, 0, -1], [f, 0, 1], [-f, 0, -1], [-f, 0, 1]].map(uno), t = [0, 11, 5, 0, 5, 1, 0, 1, 7, 0, 7, 10, 0, 10, 11, 1, 5, 9, 5, 11, 4, 11, 10, 2, 10, 7, 6, 7, 1, 8, 3, 9, 4, 3, 4, 2, 3, 2, 6, 3, 6, 8, 3, 8, 9, 4, 9, 5, 2, 4, 11, 6, 2, 10, 8, 6, 7, 9, 8, 1];
  for (let n = 0; n < niv; n++) { const M = new Map, m = (a, b) => { const c = min(a, b) * 65536 + max(a, b); if (!M.has(c)) { M.set(c, P.length); P.push(uno(P[a].map((v, i) => v + P[b][i]))); } return M.get(c); }, s = []; for (let i = 0; i < t.length; i += 3) { const [a, b, c] = [t[i], t[i + 1], t[i + 2]], d = m(a, b), e = m(b, c), g = m(c, a); s.push(a, d, g, b, e, d, c, g, e, d, e, g); } t = s; }
  return { P, tri: Uint16Array.from(t) };
}
const uno = v => { const l = hypot(...v); return v.map(a => a / l); };
export const SANDIA = [1.22, 1.02, 1.02];
function sandia() { const { P, tri } = esfera(); return { x: P.flatMap(p => [p[0] * SANDIA[0], p[1] * SANDIA[1] + SANDIA[1], p[2] * SANDIA[2]]), tri }; }

// El huevo, tumbado: así se puede hacer girar
export const HUEVO = [1.12, .84];
function huevo() { const { P, tri } = esfera(); return { x: P.flatMap(p => { const g = HUEVO[1] * (1 - .16 * p[0]); return [p[0] * HUEVO[0], p[1] * g + HUEVO[1], p[2] * g]; }), tri }; }

// El yunque: el contorno visto desde arriba, a cada altura, y dos tapas. Los puntos se juntan en las esquinas para que queden vivas
// Cada nivel: altura, lo que sale por el talón, por el lado del cuerno, medio fondo, largo del cuerno
const NIVEL = [[0, .92, .92, .6, 0], [.05, 1, 1, .68, 0], [.2, 1, 1, .68, 0], [.26, .95, .95, .63, 0], [.36, .72, .72, .51, 0], [.54, .55, .55, .44, 0], [.8, .5, .5, .41, 0], [1, .56, .54, .43, 0], [1.13, .8, .62, .5, .1], [1.18, 1.05, .66, .54, .3], [1.25, 1.12, .68, .56, .5], [1.42, 1.14, .68, .57, .82], [1.58, 1.14, .68, .57, 1], [1.7, 1.14, .68, .57, 1.05], [1.75, 1.1, .66, .54, .99]];
export const ALTO = 1.9;
function yunque() {
  const e = ALTO / 1.75, x = [], tri = [], N = [3, 9, 2, 6, 6, 2, 9, 3], T = N.reduce((a, b) => a + b), R = [], pon = (a, y, b) => { x.push(a * e, y * e, b * e); return x.length / 3 - 1; };
  const borde = ([, X, L, Z, h]) => { const q = min(Z * .8, .42), E = [[X, 0], [X, Z], [-L, Z], [-L, q], [-L - h, 0], [-L, -q], [-L, -Z], [X, -Z], [X, 0]], o = []; N.forEach((n, i) => { for (let k = 0; k < n; k++) { const t = (1 - cos(k / n * PI)) / 2, a = E[i], b = E[i + 1]; o.push([a[0] + (b[0] - a[0]) * t + .25, a[1] + (b[1] - a[1]) * t]); } }); return o; };
  const anillo = (P, y, f = 1) => { R.push(x.length / 3); for (const p of P) pon(.25 + (p[0] - .25) * f, y, p[1] * f); }, base = borde(NIVEL[0]), cara = borde(NIVEL.at(-1)), abajo = pon(.25, 0, 0); for (const f of [.35, .7]) anillo(base, 0, f);
  const col = Array.from({ length: T }, () => []); for (const n of NIVEL) { anillo(borde(n), n[0]); for (let j = 0; j < T; j++) col[j].push(R.at(-1) + j); } for (const f of [.85, .55, .25]) anillo(cara, 1.75, f); const arriba = pon(.25, 1.75, 0);
  for (let j = 0; j < T; j++) tri.push(abajo, R[0] + j, R[0] + (j + 1) % T); for (let i = 1; i < R.length; i++) for (let j = 0; j < T; j++) { const a = R[i - 1], b = R[i], k = (j + 1) % T; if ((i + j) % 2) tri.push(a + j, b + j, a + k, a + k, b + j, b + k); else tri.push(a + j, b + j, b + k, a + j, b + k, a + k); } for (let j = 0; j < T; j++) tri.push(arriba, R.at(-1) + (j + 1) % T, R.at(-1) + j);
  return { x, tri: Uint16Array.from(tri), col };
}

// El pato sale de sumar bultos redondeados; una esfera se encoge hasta su superficie y se reparte por ella
const elip = (p, c, r) => { const a = (p[0] - c[0]) / r[0], b = (p[1] - c[1]) / r[1], d = (p[2] - c[2]) / r[2], k = hypot(a, b, d), g = hypot(a / r[0], b / r[1], d / r[2]) || 1; return k * (k - 1) / g; };
const junta = (a, b, k) => { const h = max(k - abs(a - b), 0) / k; return min(a, b) - h * h * k / 4; };
export const OJO = [.82, 1.8, .3], PICO = [1.08, 1.56, 0], GIRO = .72;
export function bulto(p) {
  const z = abs(p[2]); let d = elip(p, [0, .7, 0], [1.02, .74, .8]); d = junta(d, elip(p, [-.92, 1.05, 0], [.42, .3, .3]), .4); d = junta(d, elip([p[0], p[1], z], [-.12, .82, .66], [.6, .36, .26]), .16); d = junta(d, elip(p, [.5, 1.68, 0], [.52, .52, .5]), .3);
  d = junta(d, elip(p, PICO, [.36, .13, .3]), .1); d = junta(d, elip([p[0], p[1], z], OJO, [.13, .16, .13]), .05); return max(d, -p[1]);
}
let guardado; function pato() {
  if (!guardado) {
    const { P, tri } = esfera(), c = [.15, 1, 0], X = P.map(p => { let t = 3; for (let i = 0; i < 90; i++) { const d = bulto([c[0] + p[0] * t, c[1] + p[1] * t, c[2] + p[2] * t]); if (d < .002 || t < .05) break; t -= d * .5; } return [c[0] + p[0] * t, c[1] + p[1] * t, c[2] + p[2] * t]; }), V = X.map(() => new Set); for (let i = 0; i < tri.length; i += 3) for (let k = 0; k < 3; k++) { V[tri[i + k]].add(tri[i + (k + 1) % 3]); V[tri[i + k]].add(tri[i + (k + 2) % 3]); }
    const cae = p => { for (let k = 0; k < 3; k++) { const e = .004, d = bulto(p), g = uno([0, 1, 2].map(j => { const q = [...p]; q[j] += e; return bulto(q) - d; })); for (let j = 0; j < 3; j++) p[j] -= g[j] * d * .8; } };
    for (let v = 0; v < 60; v++) { const Y = X.map((p, i) => { const m = [0, 0, 0]; for (const j of V[i]) for (let k = 0; k < 3; k++) m[k] += X[j][k] / V[i].size; return p.map((a, k) => a + (m[k] - a) * .5); }); Y.forEach((p, i) => { cae(p); X[i] = p; }); }
    const s = sin(GIRO), o = cos(GIRO); guardado = { quieto: X.flat(), x: X.flatMap(p => [p[0] * o - p[2] * s - .15, max(0, p[1]), p[0] * s + p[2] * o]), tri };
  }
  return guardado;
}
