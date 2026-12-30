// Lo que se aplasta: tres formas y, de cada una, dos versiones que por fuera casi no se distinguen. Al tocarlas, sí.
const { sin, cos, PI, hypot, max, min, abs, sqrt } = Math;

// fin: lo que acaba pasando. fondo: hasta dónde baja la prensa. revienta: cuánto hay que chafarla (0 a 1) para que estalle.
// peso, forma (memoria), estira y dobla (cuanto más, más blando), cede y aguanta (se abolla), dentro (aire o agua), pito (se escapa el aire), olvida (plastilina)
// vel: lo deprisa que se deja aplastar. Con una fuerza mide, la aguja llega a marca
export const VERSIONES = {
  vacia: { cosa: 'lata', nombre: 'Lata vacía', fin: 'aplasta', dice: 'Estaba vacía.', fondo: .4, peso: .5, forma: 25, olvida: 6, aguantaForma: .02, estira: 2e-7, dobla: 4e-7, cede: .3, aguanta: .03, chapa: .019, roce: .7, freno: 3, vel: 5, mide: 90, marca: .1 },
  llena: { cosa: 'lata', nombre: 'Lata llena', fin: 'estalla', dice: 'Estaba llena.', fondo: .4, revienta: .12, peso: 5, forma: 25, olvida: 6, aguantaForma: .02, estira: 6e-7, dobla: 4e-7, cede: .3, aguanta: .012, chapa: .019, roce: .7, freno: 5, dentro: 'agua', vel: 2.4, mide: 600, marca: .55 },
  sandia: { cosa: 'sandia', nombre: 'Sandía', fin: 'estalla', dice: 'Era de verdad.', fondo: .3, revienta: .34, peso: 9, forma: 1500, estira: 5e-6, dobla: 1e-5, roce: .8, freno: 7, dentro: 'agua', centra: 3, vel: 1.5, mide: 1700, marca: .72 },
  playa: { cosa: 'sandia', nombre: 'De playa', fin: 'aguanta', dice: 'Era de playa.', fondo: .42, peso: .35, forma: 600, estira: 1.5e-6, dobla: 4e-5, roce: .5, freno: 1.2, dentro: 'aire', duro: 1600, hincha: 1.06, centra: 5, vel: 4.2, mide: 110, marca: .22 },
  goma: { cosa: 'pato', nombre: 'Pato de goma', fin: 'aguanta', dice: 'Era de goma.', fondo: .42, peso: .9, forma: 3400, estira: 1.2e-5, dobla: 4e-5, roce: .75, freno: 3.5, dentro: 'aire', duro: 160, pito: 9, tieso: 70, centra: 3, vel: 4, mide: 230, marca: .3 },
  plastilina: { cosa: 'pato', nombre: 'De plastilina', fin: 'aplasta', dice: 'Era de plastilina.', fondo: .34, peso: 7, forma: 900, olvida: 45, aguantaForma: .012, estira: 2e-6, dobla: 1e-5, cede: .5, aguanta: .01, roce: .8, freno: 12, dentro: 'agua', vel: 2, mide: 7000, marca: .4 },
};
export const COSAS = { lata: ['vacia', 'llena'], sandia: ['sandia', 'playa'], pato: ['goma', 'plastilina'] }, LATA = { r: .68, h: 2.3 };

export function forma(cosa) { return cosa == 'lata' ? lata() : cosa == 'pato' ? pato() : sandia(); }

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
