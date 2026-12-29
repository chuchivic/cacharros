// Los postres: cuerpos blandos de tetraedros con XPBD. No sabe nada de la pantalla. Cómo funciona, en el README.
// Medidas en «palmos»: un flan mide 1 de alto. La gravedad es más floja que la de verdad, para que parezcan grandes y dé tiempo a verlos.
export const G = 30, NV = 114, SECTOR = 12, PISOS = 6, TOPE = 9, VAIVEN = 1.6, AGARRE = 6;
const DISCO = [[0, 1], [.55, 6], [1, SECTOR]], POR = 19, { sqrt, min, max, abs, exp, PI, cos, sin, hypot } = Math, lim = (v, a, b) => v < a ? a : v > b ? b : v;

// mu: dureza (manda en la frecuencia) · la: resistencia local a cambiar de volumen · freno: a qué ritmo se apaga el temblor · rho: lo que pesa · toque: cuánto se nota el dedo
export const POSTRES = {
  flan: { alto: .92, abajo: .95, arriba: .78, panza: .03, rho: 1, mu: 300, la: 1800, freno: 2.1, pega: 3, roza: .75, toque: 5 },
  gelatina: { alto: .9, abajo: .92, arriba: .76, panza: .07, rho: .9, mu: 620, la: 3600, freno: 0, pega: 3.5, roza: .65, toque: 7 },
  pudin: { alto: .8, abajo: 1, arriba: .88, panza: .05, rho: 2.1, mu: 1500, la: 7000, freno: 10, pega: 3, roza: .9, toque: 2 }
};
// Radio a cada altura (y de 0 a 1), como sale del molde: ancho abajo
export const radio = (P, y) => P.abajo + (P.arriba - P.abajo) * y + P.panza * 4 * y * (1 - y);

// ---------- la malla: seis pisos de 19 puntos, unidos en tetraedros ----------
const TRI = [], ini = [0, 1, 7];
for (let i = 0; i < 6; i++) { const a = 1 + i, b = 1 + (i + 1) % 6, c = 7 + i * 2, d = 7 + (i * 2 + 1) % 12, e = 7 + (i * 2 + 2) % 12; TRI.push([0, a, b], [a, c, d], [a, d, b], [b, d, e]); }
export const TETS = [], PIEL = [];
for (let k = 0; k < PISOS - 1; k++) for (const t of TRI) { // los prismas se parten siempre por el índice, y al revés cada piso: así casan y no se tuercen
  const [a, b, c] = [...t].sort((p, q) => k % 2 ? q - p : p - q), o = k * POR, u = o + POR;
  TETS.push([o + a, o + b, o + c, u + c], [o + a, o + b, u + b, u + c], [o + a, u + a, u + b, u + c]);
}
for (const [a, b, c] of TRI) { const u = (PISOS - 1) * POR; PIEL.push([a, b, c], [u + a, u + c, u + b]); }
for (let k = 0; k < PISOS - 1; k++) for (let i = 0; i < SECTOR; i++) { const a = k * POR + 7 + i, b = k * POR + 7 + (i + 1) % SECTOR; PIEL.push(...((i + k) % 2 ? [[a, a + POR, b], [b, a + POR, b + POR]] : [[a, b + POR, b], [a, a + POR, b + POR]])); }
export const FUERA = [...new Set(PIEL.flat())].sort((a, b) => a - b); // los puntos de la superficie

function reposo(P, tam) {
  const X = new Float64Array(NV * 3); let q = 0;
  for (let k = 0; k < PISOS; k++) { const y = k / (PISOS - 1), R = radio(P, y) * tam; for (const [r, n] of DISCO) for (let i = 0; i < n; i++) { const a = i / n * 2 * PI; X[q++] = cos(a) * r * R; X[q++] = y * P.alto * tam; X[q++] = sin(a) * r * R; } }
  return X;
}
const det = (X, a, b, c, d) => { const x = i => X[b * 3 + i] - X[a * 3 + i], y = i => X[c * 3 + i] - X[a * 3 + i], z = i => X[d * 3 + i] - X[a * 3 + i]; return x(0) * (y(1) * z(2) - y(2) * z(1)) - x(1) * (y(0) * z(2) - y(2) * z(0)) + x(2) * (y(0) * z(1) - y(1) * z(0)); };

export class Cuerpo {
  constructor(tipo, tam = 1, x = 0, y = 0, z = 0) {
    const P = this.P = POSTRES[tipo]; this.tipo = tipo; this.tam = tam; const X = this.X = reposo(P, tam), n = NV * 3, nt = TETS.length;
    this.x = new Float64Array(n); this.p = new Float64Array(n); this.v = new Float64Array(n); this.w0 = new Float64Array(NV); this.w = new Float64Array(NV); this.m = new Float64Array(NV); this.toca = new Uint8Array(NV);
    this.t = new Uint16Array(nt * 4); this.iD = new Float64Array(nt * 9); this.vt = new Float64Array(nt); this.piel = new Uint16Array(PIEL.length * 3); this.F = new Float64Array(NV * 9); this.nu = new Float64Array(n);
    TETS.forEach((t, k) => { let [a, b, c, d] = t; if (det(X, a, b, c, d) > 0) [b, c] = [c, b]; this.t.set([a, b, c, d], k * 4);
      const V = this.vt[k] = -det(X, a, b, c, d) / 6, e = (i, j) => X[[a, b, c][j] * 3 + i] - X[d * 3 + i], m = [e(0, 0), e(0, 1), e(0, 2), e(1, 0), e(1, 1), e(1, 2), e(2, 0), e(2, 1), e(2, 2)], D = 1 / (m[0] * (m[4] * m[8] - m[5] * m[7]) - m[1] * (m[3] * m[8] - m[5] * m[6]) + m[2] * (m[3] * m[7] - m[4] * m[6]));
      this.iD.set([(m[4] * m[8] - m[5] * m[7]) * D, (m[2] * m[7] - m[1] * m[8]) * D, (m[1] * m[5] - m[2] * m[4]) * D, (m[5] * m[6] - m[3] * m[8]) * D, (m[0] * m[8] - m[2] * m[6]) * D, (m[2] * m[3] - m[0] * m[5]) * D, (m[3] * m[7] - m[4] * m[6]) * D, (m[1] * m[6] - m[0] * m[7]) * D, (m[0] * m[4] - m[1] * m[3]) * D], k * 9);
      for (const i of [a, b, c, d]) this.m[i] += P.rho * V / 4; });
    // los triángulos de fuera, con la cara hacia fuera: la del centro del postre queda detrás
    PIEL.forEach((t, k) => { let [a, b, c] = t; const O = P.alto * tam / 2, s = X[a * 3] * ((X[b * 3 + 1] - O) * X[c * 3 + 2] - X[b * 3 + 2] * (X[c * 3 + 1] - O)) - (X[a * 3 + 1] - O) * (X[b * 3] * X[c * 3 + 2] - X[b * 3 + 2] * X[c * 3]) + X[a * 3 + 2] * (X[b * 3] * (X[c * 3 + 1] - O) - (X[b * 3 + 1] - O) * X[c * 3]); if (s < 0) [b, c] = [c, b]; this.piel.set([a, b, c], k * 3); });
    this.masa = 0; for (let i = 0; i < NV; i++) { this.w[i] = this.w0[i] = 1 / this.m[i]; this.masa += this.m[i]; }
    for (let i = 0; i < NV; i++) { this.x[i * 3] = X[i * 3] + x; this.x[i * 3 + 1] = X[i * 3 + 1] + y; this.x[i * 3 + 2] = X[i * 3 + 2] + z; } this.p.set(this.x);
    this.V0 = this.volumen(); this.caja = new Float64Array(6); this.peso = 1; this.nivel = 0; this.dormido = false; this.quieto = 0; this.apoyo = 0; this.golpe = 0; this.golpeEn = ''; this.vMax = 0; this.c = [0, 0, 0]; this.vc = [0, 0, 0]; this.om = [0, 0, 0]; this.mide();
  }
  volumen() { const { x, piel } = this; let V = 0; for (let k = 0; k < piel.length; k += 3) { const a = piel[k] * 3, b = piel[k + 1] * 3, c = piel[k + 2] * 3; V += x[a] * (x[b + 1] * x[c + 2] - x[b + 2] * x[c + 1]) - x[a + 1] * (x[b] * x[c + 2] - x[b + 2] * x[c]) + x[a + 2] * (x[b] * x[c + 1] - x[b + 1] * x[c]); } return V / 6; }
  mide() { const { x, m, caja, c } = this; let X = 0, Y = 0, Z = 0; caja[0] = caja[1] = caja[2] = 1e9; caja[3] = caja[4] = caja[5] = -1e9; for (let i = 0, q = 0; i < NV; i++, q += 3) { const a = x[q], b = x[q + 1], d = x[q + 2]; X += a * m[i]; Y += b * m[i]; Z += d * m[i]; if (a < caja[0]) caja[0] = a; if (b < caja[1]) caja[1] = b; if (d < caja[2]) caja[2] = d; if (a > caja[3]) caja[3] = a; if (b > caja[4]) caja[4] = b; if (d > caja[5]) caja[5] = d; } c[0] = X / this.masa; c[1] = Y / this.masa; c[2] = Z / this.masa; }
  // Hacia dónde mira su eje: del centro de abajo al de arriba
  eje() { const { x } = this, u = (PISOS - 1) * POR * 3, a = [x[u] - x[0], x[u + 1] - x[1], x[u + 2] - x[2]], l = hypot(...a) || 1; return a.map(v => v / l); }
  despierta() { this.dormido = false; this.quieto = 0; }
  empuja(a, b, c) { for (let q = 0; q < NV * 3; q += 3) { this.v[q] += a; this.v[q + 1] += b; this.v[q + 2] += c; } this.despierta(); }
  // Cuánto pesa cada punto alrededor de un sitio: con esto se toca y se coge
  cerca(o, r) { const s = new Float64Array(NV); for (let i = 0; i < NV; i++) { const q = i * 3, d = (this.x[q] - o[0]) ** 2 + (this.x[q + 1] - o[1]) ** 2 + (this.x[q + 2] - o[2]) ** 2; s[i] = exp(-d / r / r); } return s; }
  // La deformación en cada punto, media de sus tetraedros: la usan el dibujo y el caramelo
  deforma() {
    const { F, t, iD, x, vt } = this, s = this.sF ??= new Float64Array(NV); F.fill(0); s.fill(0);
    for (let k = 0, q = 0, r = 0; k < vt.length; k++, q += 4, r += 9) {
      const a = t[q] * 3, b = t[q + 1] * 3, c = t[q + 2] * 3, d = t[q + 3] * 3, V = vt[k];
      for (let i = 0; i < 3; i++) { const e = x[a + i] - x[d + i], f = x[b + i] - x[d + i], g = x[c + i] - x[d + i]; for (let j = 0; j < 3; j++) { const u = (e * iD[r + j] + f * iD[r + 3 + j] + g * iD[r + 6 + j]) * V; F[t[q] * 9 + i * 3 + j] += u; F[t[q + 1] * 9 + i * 3 + j] += u; F[t[q + 2] * 9 + i * 3 + j] += u; F[t[q + 3] * 9 + i * 3 + j] += u; } }
      for (let j = 0; j < 4; j++) s[t[q + j]] += V;
    }
    for (let i = 0; i < NV; i++) for (let j = 0; j < 9; j++) F[i * 9 + j] /= s[i];
  }
  // Dónde le da un rayo: { d, p, k (triángulo), b (pesos), n }
  rayo(o, d) {
    const { x, piel } = this; let mejor = null, D = 1e9;
    for (let k = 0; k < piel.length; k += 3) {
      const a = piel[k] * 3, b = piel[k + 1] * 3, c = piel[k + 2] * 3, e = [x[b] - x[a], x[b + 1] - x[a + 1], x[b + 2] - x[a + 2]], f = [x[c] - x[a], x[c + 1] - x[a + 1], x[c + 2] - x[a + 2]], n = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]], nd = n[0] * d[0] + n[1] * d[1] + n[2] * d[2]; if (nd >= 0) continue;
      const s = [o[0] - x[a], o[1] - x[a + 1], o[2] - x[a + 2]], l = -(s[0] * n[0] + s[1] * n[1] + s[2] * n[2]) / nd; if (l < 0 || l > D) continue;
      const q = [s[1] * d[2] - s[2] * d[1], s[2] * d[0] - s[0] * d[2], s[0] * d[1] - s[1] * d[0]], U = (f[0] * q[0] + f[1] * q[1] + f[2] * q[2]) / -nd, W = (e[0] * q[0] + e[1] * q[1] + e[2] * q[2]) / nd;
      if (U < -1e-6 || W < -1e-6 || U + W > 1 + 1e-6) continue; D = l; const N = hypot(...n); mejor = { d: l, p: [o[0] + d[0] * l, o[1] + d[1] * l, o[2] + d[2] * l], k: k / 3, b: [1 - U - W, U, W], n: n.map(v => v / N) };
    }
    return mejor;
  }
  energia(g = G) { let E = 0; const { x, v, m, t, iD, vt, P } = this; for (let i = 0, q = 0; i < NV; i++, q += 3) E += m[i] * (.5 * (v[q] ** 2 + v[q + 1] ** 2 + v[q + 2] ** 2) + g * x[q + 1]); // movimiento y altura
    for (let k = 0; k < vt.length; k++) { let s = 0; const r = k * 9, M = []; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) { let f = 0; for (let l = 0; l < 3; l++) f += (x[t[k * 4 + l] * 3 + i] - x[t[k * 4 + 3] * 3 + i]) * iD[r + l * 3 + j]; M.push(f); s += f * f; } const J = M[0] * (M[4] * M[8] - M[5] * M[7]) - M[1] * (M[3] * M[8] - M[5] * M[6]) + M[2] * (M[3] * M[7] - M[4] * M[6]); E += vt[k] * .5 * (P.mu * (s - 3) + P.la * ((J - 1 - P.mu / P.la) ** 2 - (P.mu / P.la) ** 2)); } return E; }
}

// ---------- la mesa: un plato con el borde levantado sobre un mantel ----------
export const PLATO = { r: 2.5, fondo: .1, hondo: 2, borde: .28 };
export function altura(x, z) { const r = hypot(x, z), { r: R, fondo, hondo, borde } = PLATO; if (r > R) return max(0, borde - (r - R) * 9); if (r < hondo) return fondo; const u = (r - hondo) / (R - hondo); return fondo + (borde - fondo) * u * u * (3 - 2 * u) * (.55 + .45 * u); }

const cp = new Float64Array(8); // el punto más cercano de un triángulo: x y z, pesos, distancia²
function cercano(x, a, b, c, px, py, pz) {
  const ax = x[a], ay = x[a + 1], az = x[a + 2], ux = x[b] - ax, uy = x[b + 1] - ay, uz = x[b + 2] - az, vx = x[c] - ax, vy = x[c + 1] - ay, vz = x[c + 2] - az, wx = px - ax, wy = py - ay, wz = pz - az;
  const d1 = ux * wx + uy * wy + uz * wz, d2 = vx * wx + vy * wy + vz * wz; let s, t;
  if (d1 <= 0 && d2 <= 0) s = t = 0; else {
    const uu = ux * ux + uy * uy + uz * uz, uv = ux * vx + uy * vy + uz * vz, vv = vx * vx + vy * vy + vz * vz, D = uu * vv - uv * uv; s = (vv * d1 - uv * d2) / D; t = (uu * d2 - uv * d1) / D;
    if (s < 0 || t < 0 || s + t > 1) { // fuera: el mejor de los tres lados
      const s1 = lim(d1 / uu, 0, 1), t2 = lim(d2 / vv, 0, 1), k = lim((d2 - d1 + uu - uv) / (uu - 2 * uv + vv), 0, 1), q = (s, t) => (ux * s + vx * t - wx) ** 2 + (uy * s + vy * t - wy) ** 2 + (uz * s + vz * t - wz) ** 2, A = q(s1, 0), B = q(0, t2), C = q(1 - k, k);
      if (A <= B && A <= C) { s = s1; t = 0; } else if (B <= C) { s = 0; t = t2; } else { s = 1 - k; t = k; }
    }
  }
  cp[0] = ax + ux * s + vx * t; cp[1] = ay + uy * s + vy * t; cp[2] = az + uz * s + vz * t; cp[3] = 1 - s - t; cp[4] = s; cp[5] = t; cp[6] = (px - cp[0]) ** 2 + (py - cp[1]) ** 2 + (pz - cp[2]) ** 2;
}
// El trozo de piel más cercano a un punto. Devuelve la distancia con signo (dentro, negativa) y el triángulo
const hallado = { d: 0, k: -1 };
function busca(B, px, py, pz, tope) {
  const { x, piel } = B; let D = tope * tope, K = -1, S = 0;
  for (let k = 0; k < piel.length; k += 3) {
    const a = piel[k] * 3, b = piel[k + 1] * 3, c = piel[k + 2] * 3, gx = (x[a] + x[b] + x[c]) / 3 - px, gy = (x[a + 1] + x[b + 1] + x[c + 1]) / 3 - py, gz = (x[a + 2] + x[b + 2] + x[c + 2]) / 3 - pz, g = gx * gx + gy * gy + gz * gz, r = .5 * B.tam + sqrt(D); if (g > r * r) continue;
    cercano(x, a, b, c, px, py, pz); if (cp[6] > D + 1e-9) continue;
    const ux = x[b] - x[a], uy = x[b + 1] - x[a + 1], uz = x[b + 2] - x[a + 2], vx = x[c] - x[a], vy = x[c + 1] - x[a + 1], vz = x[c + 2] - x[a + 2], nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, s = ((px - cp[0]) * nx + (py - cp[1]) * ny + (pz - cp[2]) * nz) / hypot(nx, ny, nz);
    if (cp[6] < D - 1e-9 || abs(s) > abs(S)) { D = min(D, cp[6]); K = k; S = s; }
  }
  hallado.k = K; hallado.d = K < 0 ? tope : S < 0 ? -sqrt(D) : sqrt(D); return hallado;
}

export class Mundo {
  constructor({ pasos = 8 } = {}) {
    this.pasos = pasos; this.cuerpos = []; this.bolas = []; this.contactos = new Float64Array(6000); this.nc = 0; this.sucesos = []; this.dureza = 1; this.paredes = { x: 3.6, z0: -2.6, z1: 2.6 };
    this.mesa = { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0 }; this.mov = [0, 0, 0]; this.inercia = [0, 0, 0]; // lo que sacude el móvil
    this.piso = null; this.resbala = this.pringue = 1; // para el camarero: el suelo que hay más abajo, { en(x): altura, v: [x, y, z] }, y cuánto rozan y cuánto se pegan a la bandeja
    this.presion = null; this.mano = null; this.moldes = []; this.pares = new Map(); this.t = 0;
  }
  pon(c) { this.cuerpos.push(c); return c; }
  quita(c) { this.cuerpos = this.cuerpos.filter(b => b != c); if (this.mano?.c == c) this.mano = null; if (this.presion?.c == c) this.presion = null; this.moldes = this.moldes.filter(m => m.c != c); for (const b of this.cuerpos) b.despierta(); }

  // ---------- lo que hace el dedo ----------
  toca(c, o, d, f = 1) { this.presion = { c, d, f, s: c.cerca(o, .46 * c.tam), t: 0 }; c.despierta(); this.despiertaVecinos(c); if (c.pegado > .3) { c.pegado = AGARRE; for (const p of this.pares.values()) if (p.a == c || p.b == c) p.a.pegado = p.b.pegado = AGARRE; } } // al tocarlo se agarra a lo que pisa: así tiembla en vez de resbalar
  coge(c, o) { c.pegado = min(1, c.pegado || 0); this.mano = { c, s: c.cerca(o, .4 * c.tam), o: [...o], v: [0, 0, 0], meta: [...o] }; let S = 0; for (let i = 0; i < NV; i++) S += this.mano.s[i] += .06; this.mano.S = S; const m = [0, 0, 0]; for (let i = 0; i < NV; i++) for (let j = 0; j < 3; j++) m[j] += c.x[i * 3 + j] * this.mano.s[i] / S; this.mano.off = m.map((v, j) => o[j] - v); this.mano.o = m; c.despierta(); this.despiertaVecinos(c); }
  suelta() { const c = this.mano?.c; this.mano = null; if (c) { const v = c.vc, l = hypot(...v); if (l > 13) { const k = 13 / l - 1; c.empuja(v[0] * k, v[1] * k, v[2] * k); } } return c; }
  // El molde lo sujeta y lo va soltando. m: { c, y, vy, agarre }
  enmolda(c, y) { const m = { c, x: c.c[0], z: c.c[2], y, vy: 0, agarre: 1 }; this.moldes.push(m); return m; }
  despiertaVecinos(c) { const cola = [c]; while (cola.length) { const a = cola.pop(); for (const p of this.pares.values()) { const o = p.a == a ? p.b : p.b == a ? p.a : null; if (o && o.dormido) { o.despierta(); cola.push(o); } } } }

  // ---------- quién puede tocarse con quién ----------
  prepara(dt) {
    const L = this.contactos, C = this.cuerpos; let n = 0; const hay = new Set;
    for (let i = 0; i < C.length; i++) for (let j = 0; j < C.length; j++) {
      if (i == j) continue; const A = C[i], B = C[j]; if (A.dormido && B.dormido) continue; const a = A.caja, b = B.caja, M = .1 + dt * (A.vMax + B.vMax); if (a[0] > b[3] + M || a[3] < b[0] - M || a[1] > b[4] + M || a[4] < b[1] - M || a[2] > b[5] + M || a[5] < b[2] - M) continue;
      for (const v of FUERA) { const q = v * 3, x = A.x[q], y = A.x[q + 1], z = A.x[q + 2]; if (x < b[0] - M || x > b[3] + M || y < b[1] - M || y > b[4] + M || z < b[2] - M || z > b[5] + M) continue; busca(B, x, y, z, max(M, .6)); if (hallado.k < 0 || hallado.d > M || n > L.length - 5) continue; L[n++] = i; L[n++] = v; L[n++] = j; L[n++] = hallado.k; L[n++] = 0; }
    }
    this.nc = n;
    for (const o of this.bolas) { o.cerca = []; for (const B of C) { const b = B.caja, M = o.r + .12 + dt * (o.vMax + B.vMax); if (o.x[0] < b[0] - M || o.x[0] > b[3] + M || o.x[1] < b[1] - M || o.x[1] > b[4] + M || o.x[2] < b[2] - M || o.x[2] > b[5] + M) continue; busca(B, ...o.x, M + .4); if (hallado.k >= 0 && hallado.d < M) o.cerca.push([B, hallado.k]); } }
  }

  // Los tetraedros: uno que guarda la forma y otro el volumen de cada trozo (Neo-Hooke, Macklin y Müller 2021)
  elastico(B, h) {
    const { x, w, t, iD, vt } = B, mu = B.P.mu * this.dureza * h * h, la = B.P.la * this.dureza * h * h, gama = 1 + mu / la, n = vt.length;
    for (let e = 0; e < n; e++) {
      const k = e, q = k * 4, r = k * 9, a = t[q] * 3, b = t[q + 1] * 3, c = t[q + 2] * 3, d = t[q + 3] * 3, wa = w[t[q]], wb = w[t[q + 1]], wc = w[t[q + 2]], wd = w[t[q + 3]];
      const i0 = iD[r], i1 = iD[r + 1], i2 = iD[r + 2], i3 = iD[r + 3], i4 = iD[r + 4], i5 = iD[r + 5], i6 = iD[r + 6], i7 = iD[r + 7], i8 = iD[r + 8];
      let dx = x[d], dy = x[d + 1], dz = x[d + 2], ax = x[a] - dx, ay = x[a + 1] - dy, az = x[a + 2] - dz, bx = x[b] - dx, by = x[b + 1] - dy, bz = x[b + 2] - dz, cx = x[c] - dx, cy = x[c + 1] - dy, cz = x[c + 2] - dz;
      // la forma
      let f0 = ax * i0 + bx * i3 + cx * i6, f1 = ax * i1 + bx * i4 + cx * i7, f2 = ax * i2 + bx * i5 + cx * i8, f3 = ay * i0 + by * i3 + cy * i6, f4 = ay * i1 + by * i4 + cy * i7, f5 = ay * i2 + by * i5 + cy * i8, f6 = az * i0 + bz * i3 + cz * i6, f7 = az * i1 + bz * i4 + cz * i7, f8 = az * i2 + bz * i5 + cz * i8;
      const s2 = f0 * f0 + f1 * f1 + f2 * f2 + f3 * f3 + f4 * f4 + f5 * f5 + f6 * f6 + f7 * f7 + f8 * f8;
      let gax = f0 * i0 + f1 * i1 + f2 * i2, gay = f3 * i0 + f4 * i1 + f5 * i2, gaz = f6 * i0 + f7 * i1 + f8 * i2, gbx = f0 * i3 + f1 * i4 + f2 * i5, gby = f3 * i3 + f4 * i4 + f5 * i5, gbz = f6 * i3 + f7 * i4 + f8 * i5, gcx = f0 * i6 + f1 * i7 + f2 * i8, gcy = f3 * i6 + f4 * i7 + f5 * i8, gcz = f6 * i6 + f7 * i7 + f8 * i8, gdx = -gax - gbx - gcx, gdy = -gay - gby - gcy, gdz = -gaz - gbz - gcz;
      let W = wa * (gax * gax + gay * gay + gaz * gaz) + wb * (gbx * gbx + gby * gby + gbz * gbz) + wc * (gcx * gcx + gcy * gcy + gcz * gcz) + wd * (gdx * gdx + gdy * gdy + gdz * gdz), l = -s2 / (W + s2 / (mu * vt[k])); // C = |F|, con el gradiente sin dividir por |F|
      let la1 = l * wa, lb = l * wb, lc = l * wc, ld = l * wd;
      x[a] += la1 * gax; x[a + 1] += la1 * gay; x[a + 2] += la1 * gaz; x[b] += lb * gbx; x[b + 1] += lb * gby; x[b + 2] += lb * gbz; x[c] += lc * gcx; x[c + 1] += lc * gcy; x[c + 2] += lc * gcz; x[d] += ld * gdx; x[d + 1] += ld * gdy; x[d + 2] += ld * gdz;
      // el volumen
      dx = x[d]; dy = x[d + 1]; dz = x[d + 2]; ax = x[a] - dx; ay = x[a + 1] - dy; az = x[a + 2] - dz; bx = x[b] - dx; by = x[b + 1] - dy; bz = x[b + 2] - dz; cx = x[c] - dx; cy = x[c + 1] - dy; cz = x[c + 2] - dz;
      const iV = 1 / (6 * vt[k]); gax = (by * cz - bz * cy) * iV; gay = (bz * cx - bx * cz) * iV; gaz = (bx * cy - by * cx) * iV; gbx = (cy * az - cz * ay) * iV; gby = (cz * ax - cx * az) * iV; gbz = (cx * ay - cy * ax) * iV; gcx = (ay * bz - az * by) * iV; gcy = (az * bx - ax * bz) * iV; gcz = (ax * by - ay * bx) * iV; gdx = -gax - gbx - gcx; gdy = -gay - gby - gcy; gdz = -gaz - gbz - gcz;
      W = wa * (gax * gax + gay * gay + gaz * gaz) + wb * (gbx * gbx + gby * gby + gbz * gbz) + wc * (gcx * gcx + gcy * gcy + gcz * gcz) + wd * (gdx * gdx + gdy * gdy + gdz * gdz); l = -(ax * gax + ay * gay + az * gaz - gama) / (W + 1 / (la * vt[k]));
      la1 = l * wa; lb = l * wb; lc = l * wc; ld = l * wd;
      x[a] += la1 * gax; x[a + 1] += la1 * gay; x[a + 2] += la1 * gaz; x[b] += lb * gbx; x[b + 1] += lb * gby; x[b + 2] += lb * gbz; x[c] += lc * gcx; x[c + 1] += lc * gcy; x[c + 2] += lc * gcz; x[d] += ld * gdx; x[d + 1] += ld * gdy; x[d + 2] += ld * gdz;
    }
  }
  // El volumen del postre entero, exacto: lo que se hunde por un lado sale por otro
  entero(B, sueltos) { // sueltos: sin mover lo que está apoyado, para arreglar lo que deja un golpe si pasa del 1,9 %
    const { x, w, piel, c, toca } = B, g = this.gr ??= new Float64Array(NV * 3); g.fill(0); let V = 0; const ox = c[0], oy = c[1], oz = c[2];
    for (let k = 0; k < piel.length; k += 3) {
      const a = piel[k] * 3, b = piel[k + 1] * 3, d = piel[k + 2] * 3, ax = x[a] - ox, ay = x[a + 1] - oy, az = x[a + 2] - oz, bx = x[b] - ox, by = x[b + 1] - oy, bz = x[b + 2] - oz, cx = x[d] - ox, cy = x[d + 1] - oy, cz = x[d + 2] - oz;
      const p = by * cz - bz * cy, q = bz * cx - bx * cz, r = bx * cy - by * cx; V += ax * p + ay * q + az * r; g[a] += p; g[a + 1] += q; g[a + 2] += r; g[b] += cy * az - cz * ay; g[b + 1] += cz * ax - cx * az; g[b + 2] += cx * ay - cy * ax; g[d] += ay * bz - az * by; g[d + 1] += az * bx - ax * bz; g[d + 2] += ax * by - ay * bx;
    }
    let W = 0; const e = V - 6 * B.V0, mal = sueltos ? Math.sign(e) * max(0, abs(e) - .114 * B.V0) : e; if (sueltos && !mal) return; for (const i of FUERA) { if (sueltos && toca[i]) continue; const q = i * 3; W += w[i] * (g[q] * g[q] + g[q + 1] * g[q + 1] + g[q + 2] * g[q + 2]); } const l = -mal / W; for (const i of FUERA) { if (sueltos && toca[i]) continue; const q = i * 3, k = l * w[i]; x[q] += k * g[q]; x[q + 1] += k * g[q + 1]; x[q + 2] += k * g[q + 2]; } return true;
  }

  // Lo que se ha caído de la bandeja, contra el suelo, que se mueve
  alPiso(B, i, h) {
    const { x, p, w, toca } = B, q = i * 3, V = this.piso.v, d = x[q + 1] - this.piso.en(x[q]); if (d > 0) { toca[i] &= ~1; return 0; }
    if (!(toca[i] & 1)) { const vn = V[1] - B.v[q + 1]; if (vn > .3) { B.golpe += vn * B.m[i]; B.golpeEn = 'suelo'; B.chof = 1; } toca[i] |= 1; }
    x[q + 1] -= d; const tx = x[q] - p[q] - V[0] * h, tz = x[q + 2] - p[q + 2] - V[2] * h, t = hypot(tx, tz), f = t > 1e-12 ? min(1, B.P.roza * 1.1 * -d / t) : 0; x[q] -= tx * f; x[q + 2] -= tz * f; B.apoyos++; return -d;
  }
  // Un punto contra la mesa. Devuelve lo que se ha hundido
  suelo(B, i, h) {
    const { x, p, w, toca } = B, q = i * 3, M = this.mesa, X = x[q] - M.x, Z = x[q + 2] - M.z, y = x[q + 1] - M.y; if (this.piso && (y < -.3 || B.c[1] < -.05 || hypot(X, Z) > PLATO.r + .03)) return this.alPiso(B, i, h); if (y > PLATO.borde + .06) { if (toca[i] & 1) toca[i] &= ~1; return 0; }
    const a = altura(X, Z), e = .01; let nx = 0, ny = 1, nz = 0; if (a > 0 && a != PLATO.fondo) { nx = -(altura(X + e, Z) - altura(X - e, Z)) / (2 * e); nz = -(altura(X, Z + e) - altura(X, Z - e)) / (2 * e); const l = 1 / hypot(nx, 1, nz); nx *= l; ny = l; nz *= l; }
    let d = (y - a) * ny; if (d < 0 && a > 0) { const r = hypot(X, Z), R = PLATO.r; if (r < R && r > R - .25 && a - y > R - r + .002) { nx = X / r; ny = 0; nz = Z / r; d = r - R; } } // al borde del plato, si se llega de lado, se le sale por el lado
    if (d > 0) { if (!(toca[i] & 1)) return 0; if (d > .07 * B.tam) { toca[i] &= ~1; return 0; } const f = min(d, B.P.pega * B.pegado * G * B.masa / 24 * w[i] * h * h); x[q] -= f * nx; x[q + 1] -= f * ny; x[q + 2] -= f * nz; return 0; } // se despega a regañadientes
    if (!(toca[i] & 1)) { const vn = -(B.v[q] * nx + (B.v[q + 1] - M.vy) * ny + B.v[q + 2] * nz); if (vn > .3) { B.golpe += vn * B.m[i]; B.golpeEn = a > 0 ? 'plato' : 'mantel'; } toca[i] |= 1; }
    x[q] -= d * nx; x[q + 1] -= d * ny; x[q + 2] -= d * nz; let tx = x[q] - p[q] - M.vx * h, ty = x[q + 1] - p[q + 1] - M.vy * h, tz = x[q + 2] - p[q + 2] - M.vz * h; const n = tx * nx + ty * ny + tz * nz; tx -= n * nx; ty -= n * ny; tz -= n * nz;
    const t = sqrt(tx * tx + ty * ty + tz * tz), f = t > 1e-12 ? min(1, (this.resbala * B.P.roza * (a > 0 ? .85 : 1.1) * -d + this.pringue * 2.2 * B.P.pega * B.pegado * G * B.masa / 24 * w[i] * h * h) / t) : 0; x[q] -= tx * f; x[q + 1] -= ty * f; x[q + 2] -= tz * f; B.apoyos++; return -d;
  }
  // Blando contra blando: un punto de A y un triángulo de B
  choca(h) {
    const L = this.contactos, C = this.cuerpos;
    for (let n = 0; n < this.nc; n += 5) {
      const A = C[L[n]], B = C[L[n + 2]]; if (!A || !B) continue; const i = L[n + 1], q = i * 3, k = L[n + 3], x = A.x, y = B.x, ia = B.piel[k], ib = B.piel[k + 1], ic = B.piel[k + 2], a = ia * 3, b = ib * 3, c = ic * 3;
      const ux = y[b] - y[a], uy = y[b + 1] - y[a + 1], uz = y[b + 2] - y[a + 2], vx = y[c] - y[a], vy = y[c + 1] - y[a + 1], vz = y[c + 2] - y[a + 2]; let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = 1 / sqrt(nx * nx + ny * ny + nz * nz); nx *= l; ny *= l; nz *= l;
      const d = (x[q] - y[a]) * nx + (x[q + 1] - y[a + 1]) * ny + (x[q + 2] - y[a + 2]) * nz, pegado = L[n + 4]; if (d > .07 || d >= 0 && !pegado) { L[n + 4] = 0; continue; }
      cercano(y, a, b, c, x[q], x[q + 1], x[q + 2]); const lado = sqrt(max(0, cp[6] - d * d)); if (lado > .09 || lado > .004 && d < -.05) continue;
      const b0 = cp[3], b1 = cp[4], b2 = cp[5], wp = A.w[i], w0 = B.w[ia], w1 = B.w[ib], w2 = B.w[ic], W = wp + b0 * b0 * w0 + b1 * b1 * w1 + b2 * b2 * w2;
      let gx, gy, gz;
      if (d > 0) { const f = min(d, .5 * min(A.pegado, B.pegado) * G * min(A.masa, B.masa) / 24 * W * h * h); gx = -nx * f; gy = -ny * f; gz = -nz * f; } else {
        if (!pegado) { L[n + 4] = 1; if (!(A.toca[i] & 2)) { const vn = -((A.v[q] - B.v[a]) * nx + (A.v[q + 1] - B.v[a + 1]) * ny + (A.v[q + 2] - B.v[a + 2]) * nz); if (vn > .5) { A.golpe += vn * A.m[i] * .7; A.golpeEn ||= 'postre'; } } } A.toca[i] |= 6; // 2: tocándose ahora; 4: en este cuadro
        const P = A.p, Q = B.p; let tx = x[q] - P[q] - b0 * (y[a] - Q[a]) - b1 * (y[b] - Q[b]) - b2 * (y[c] - Q[c]), ty = x[q + 1] - P[q + 1] - b0 * (y[a + 1] - Q[a + 1]) - b1 * (y[b + 1] - Q[b + 1]) - b2 * (y[c + 1] - Q[c + 1]), tz = x[q + 2] - P[q + 2] - b0 * (y[a + 2] - Q[a + 2]) - b1 * (y[b + 2] - Q[b + 2]) - b2 * (y[c + 2] - Q[c + 2]);
        const tn = tx * nx + ty * ny + tz * nz; tx -= tn * nx; ty -= tn * ny; tz -= tn * nz; const t = sqrt(tx * tx + ty * ty + tz * tz), f = t > 1e-12 ? min(1, (.5 * (A.P.roza + B.P.roza) * -d + min(A.pegado, B.pegado) * G * min(A.masa, B.masa) / 24 * W * h * h) / t) : 0; gx = -d * nx - tx * f; gy = -d * ny - ty * f; gz = -d * nz - tz * f;
        const id = L[n] < L[n + 2] ? L[n] * 16 + L[n + 2] : L[n + 2] * 16 + L[n], par = this.pares.get(id); if (par) { par.n++; par.y += ny * (A.c[1] > B.c[1] ? 1 : -1); } else this.pares.set(id, { a: C[id >> 4], b: C[id & 15], n: 1, y: ny * (A.c[1] > B.c[1] ? 1 : -1) * (L[n] == id >> 4 ? 1 : 1) });
      }
      const s = 1 / W, sp = s * wp; x[q] += gx * sp; x[q + 1] += gy * sp; x[q + 2] += gz * sp; let r = -s * b0 * w0; y[a] += gx * r; y[a + 1] += gy * r; y[a + 2] += gz * r; r = -s * b1 * w1; y[b] += gx * r; y[b + 1] += gy * r; y[b + 2] += gz * r; r = -s * b2 * w2; y[c] += gx * r; y[c + 1] += gy * r; y[c + 2] += gz * r;
    }
  }
  // La velocidad se separa en la del conjunto (avanzar y girar) y la del temblor; solo se frena el temblor
  calma(B, h) {
    const { x, v, m, c, vc, om } = B; let X = 0, Y = 0, Z = 0, a = 0, b = 0, d = 0; const M = 1 / B.masa;
    for (let i = 0, q = 0; i < NV; i++, q += 3) { const w = m[i]; X += w * x[q]; Y += w * x[q + 1]; Z += w * x[q + 2]; a += w * v[q]; b += w * v[q + 1]; d += w * v[q + 2]; } X *= M; Y *= M; Z *= M; a *= M; b *= M; d *= M; c[0] = X; c[1] = Y; c[2] = Z; vc[0] = a; vc[1] = b; vc[2] = d;
    let lx = 0, ly = 0, lz = 0, xx = 0, yy = 0, zz = 0, xy = 0, xz = 0, yz = 0; for (let i = 0, q = 0; i < NV; i++, q += 3) { const w = m[i], rx = x[q] - X, ry = x[q + 1] - Y, rz = x[q + 2] - Z, ux = v[q], uy = v[q + 1], uz = v[q + 2]; lx += w * (ry * uz - rz * uy); ly += w * (rz * ux - rx * uz); lz += w * (rx * uy - ry * ux); xx += w * (ry * ry + rz * rz); yy += w * (rx * rx + rz * rz); zz += w * (rx * rx + ry * ry); xy -= w * rx * ry; xz -= w * rx * rz; yz -= w * ry * rz; }
    const A = yy * zz - yz * yz, Bq = xz * yz - xy * zz, Cq = xy * yz - xz * yy, D = 1 / (xx * A + xy * Bq + xz * Cq), ox = (A * lx + Bq * ly + Cq * lz) * D, oy = (Bq * lx + (xx * zz - xz * xz) * ly + (xy * xz - xx * yz) * lz) * D, oz = (Cq * lx + (xy * xz - xx * yz) * ly + (xx * yy - xy * xy) * lz) * D; om[0] = ox; om[1] = oy; om[2] = oz;
    if (B.chof > 0) B.chof -= h * 1.6; const k = 1 - exp(-(B.P.freno + (B.chof > 0 ? 45 : 0)) * h), /* chof: recién caído al suelo se espachurra en vez de botar */ r = 1 - exp(-(B.apoyado ? .4 + .4 * B.P.freno + (B.nivel > 1 ? VAIVEN : 0) : .15) * h), l = B.nivel > 1 && B.apoyado ? 1 - exp(-VAIVEN * h) : 0, la = a * l, ld = d * l; let top = 0; // en una torre, además, se frena el vaivén lento
    for (let i = 0, q = 0; i < NV; i++, q += 3) { const rx = x[q] - X, ry = x[q + 1] - Y, rz = x[q + 2] - Z, ex = oy * rz - oz * ry, ey = oz * rx - ox * rz, ez = ox * ry - oy * rx; v[q] += (a + ex - v[q]) * k - ex * r - la; v[q + 1] += (b + ey - v[q + 1]) * k - ey * r; v[q + 2] += (d + ez - v[q + 2]) * k - ez * r - ld; const s = v[q] ** 2 + v[q + 1] ** 2 + v[q + 2] ** 2; if (s > top) top = s; }
    B.vMax = sqrt(top);
  }

  paso(dt) {
    const n = this.pasos, h = dt / n, C = this.cuerpos, M = this.mesa, I = this.inercia; this.t += dt; this.pares.clear();
    const sacudida = hypot(M.vx, M.vy, M.vz) > .05 || hypot(...I) > 2.5;
    for (const B of C) { B.golpe = 0; B.golpeEn = ''; B.apoyos = 0; B.pegado = B.pegado ?? 0; if (sacudida) B.despierta(); for (let i = 0; i < NV; i++) { const t = B.toca[i]; B.toca[i] = t & 1 | (t & 4 ? 2 : 0); } }
    const mano = this.mano, pres = this.presion; if (pres) { pres.t += dt; pres.c.quieto = 0; }
    for (let s = 0; s < n; s++) {
      if (s == 0 || s == n >> 1) { for (const B of C) if (!B.dormido) B.mide(); this.prepara(dt); }
      M.x += M.vx * h; M.y += M.vy * h; M.z += M.vz * h;
      for (const B of C) {
        if (B.dormido) continue; const { x, p, v } = B, cogido = mano?.c == B, g = -G * (cogido ? .85 : 1), gx = I[0] * h, gy = (g + I[1]) * h, gz = I[2] * h, molde = this.moldes.find(m => m.c == B);
        for (let q = 0; q < NV * 3; q += 3) { v[q] += gx; v[q + 1] += gy; v[q + 2] += gz; }
        if (pres?.c == B) { const f = 200 * pres.f * B.P.toque * (pres.t < .09 ? 1 : .14 + .86 * exp((.09 - pres.t) * 14)) * h * (this.dureza * B.P.mu / 250) ** .3, S = pres.s; let m = 0; for (let i = 0; i < NV; i++) m += S[i] * B.m[i]; m *= .55 / B.masa; for (let i = 0, q = 0; i < NV; i++, q += 3) { const k = f * (S[i] - m) * 2.4; v[q] += pres.d[0] * k; v[q + 1] += pres.d[1] * k; v[q + 2] += pres.d[2] * k; } }
        if (cogido) { // un muelle entre el dedo y lo que coge, y algo que lo endereza
          let a = 0, b = 0, c = 0, va = 0, vb = 0, vc = 0; const S = mano.s, K = 1 / mano.S; for (let i = 0, q = 0; i < NV; i++, q += 3) { const k = S[i] * K; a += x[q] * k; b += x[q + 1] * k; c += x[q + 2] * k; va += v[q] * k; vb += v[q + 1] * k; vc += v[q + 2] * k; }
          for (let j = 0; j < 3; j++) { const d = mano.meta[j] - mano.off[j] - mano.o[j]; mano.v[j] += (d * 34 - mano.v[j]) * min(1, h * 40); } const lv = hypot(...mano.v); if (lv > 15) for (let j = 0; j < 3; j++) mano.v[j] *= 15 / lv; for (let j = 0; j < 3; j++) mano.o[j] += mano.v[j] * h;
          let fx = (mano.o[0] - a) * 1500 + (mano.v[0] - va) * 42, fy = (mano.o[1] - b) * 1500 + (mano.v[1] - vb) * 42, fz = (mano.o[2] - c) * 1500 + (mano.v[2] - vc) * 42; const l = hypot(fx, fy, fz), T = 900; if (l > T) { fx *= T / l; fy *= T / l; fz *= T / l; }
          const e = B.eje(), k = 200 * h, d = 5 * h, om = B.om, rx = -e[2] * k - om[0] * d, ry = -om[1] * d, rz = e[0] * k - om[2] * d; // gira hacia la vertical y se frena
          for (let i = 0, q = 0; i < NV; i++, q += 3) { const r = S[i] * h, ax = x[q] - B.c[0], ay = x[q + 1] - B.c[1], az = x[q + 2] - B.c[2]; v[q] += fx * r + ry * az - rz * ay; v[q + 1] += fy * r + rz * ax - rx * az; v[q + 2] += fz * r + rx * ay - ry * ax; }
        }
        if (molde) { const k = molde.agarre >= 1 ? 1 : 1 - exp(-h * 60 * molde.agarre); for (let i = 0, q = 0; i < NV; i++, q += 3) if (x[q + 1] > molde.y) { v[q] -= v[q] * k; v[q + 1] += (molde.vy - v[q + 1]) * k; v[q + 2] -= v[q + 2] * k; } }
        for (let q = 0; q < NV * 3; q++) { p[q] = x[q]; x[q] += v[q] * h; }
      }
      for (const m of this.moldes) m.y += m.vy * h;
      for (const o of this.bolas) this.bolaCae(o, h);
      for (const B of C) if (!B.dormido) { this.elastico(B, h); this.entero(B); }
      this.choca(h);
      for (const B of C) if (!B.dormido) {
        if (B.caja[1] < .8 + dt * B.vMax) for (const i of FUERA) this.suelo(B, i, h);
        const { x, p, v } = B, D = this.paredes; if (D && (B.caja[0] < -D.x + 1.4 || B.caja[3] > D.x - 1.4 || B.caja[2] < D.z0 + .4 || B.caja[5] > D.z1 - .4)) for (const i of FUERA) { const q = i * 3, X = D.x * (1 - (D.k || 0) * max(0, x[q + 2])); if (x[q] < -X) x[q] += (-X - x[q]) * .3; else if (x[q] > X) x[q] += (X - x[q]) * .3; if (x[q + 2] < D.z0) x[q + 2] += (D.z0 - x[q + 2]) * .3; else if (x[q + 2] > D.z1) x[q + 2] += (D.z1 - x[q + 2]) * .3; }
        if (this.entero(B, true)) for (const i of FUERA) if (x[i * 3 + 1] < .5) this.suelo(B, i, h); const k = 1 / h; for (let q = 0; q < NV * 3; q++) v[q] = (x[q] - p[q]) * k; this.calma(B, h);
      }
      for (const o of this.bolas) this.bolaChoca(o, h);
    }
    this.cuenta(dt);
  }

  // Quién está encima de quién, quién duerme, y lo que ha sonado
  cuenta(dt) {
    const C = this.cuerpos; for (const B of C) { if (B.dormido) continue; const antes = B.apoyado; B.enMesa = B.apoyos > 0 || B.toca.some(t => t & 1); B.apoyado = B.enMesa || B.toca.some(t => t & 6); B.sobre = []; }
    for (const { a, b, n, y } of this.pares.values()) { a.apoyado = b.apoyado = true; const [alto, bajo] = a.c[1] > b.c[1] ? [a, b] : [b, a]; if (alto.c[1] - bajo.c[1] > .5 * bajo.tam) { alto.sobre ??= []; if (!alto.sobre.includes(bajo)) alto.sobre.push(bajo); } }
    for (const B of C) B.nivel = B.enMesa ? 1 : 0; for (let k = 0; k < C.length; k++) for (const B of C) for (const o of B.sobre || []) if (o.nivel) B.nivel = max(B.nivel, min(TOPE, o.nivel + 1));
    for (const B of C) {
      if (B.dormido) continue; const cogido = this.mano?.c == B, K = 1 + .12 * max(0, (cogido ? 1 : B.nivel) - 1); if (abs(K - B.peso) > .001) { B.peso += (K - B.peso) * min(1, dt * 3); let M = 0; for (let i = 0; i < NV; i++) { const m = B.peso / B.w0[i]; B.m[i] = m; B.w[i] = 1 / m; M += m; } B.masa = M; } // cada piso pesa más
      if (B.golpe > .12 * B.masa) this.sucesos.push({ q: 'golpe', c: B, f: B.golpe / B.masa, m: B.masa, en: B.golpeEn });
      B.pegado = B.pegado > 1 && B.apoyado && !cogido ? max(1, B.pegado - dt * 7) : B.apoyado && B.vMax < 1.2 && !cogido ? min(1, B.pegado + dt * 2.5) : B.apoyado ? B.pegado : 0; if (B.fuePegado > .5 && !B.apoyado) this.sucesos.push({ q: 'despega', c: B, f: min(1, B.fuePegado) }); B.fuePegado = B.pegado;
      B.quieto = B.vMax < .045 && !cogido && !this.moldes.some(m => m.c == B) ? B.quieto + dt : 0;
    }
    // se duermen por grupos: los que se tocan, todos a la vez
    const g = new Map(C.map(B => [B, B])), raiz = B => { while (g.get(B) != B) B = g.get(B); return B; }; for (const B of C) for (const o of B.sobre || []) if (g.has(o)) g.set(raiz(B), raiz(o)); for (const { a, b } of this.pares.values()) g.set(raiz(a), raiz(b));
    const grupos = new Map; for (const B of C) { const r = raiz(B); (grupos.get(r) || grupos.set(r, []).get(r)).push(B); }
    for (const G of grupos.values()) { const todos = G.every(B => B.dormido || B.quieto > .4); for (const B of G) { if (todos) { if (!B.dormido) { B.dormido = true; B.v.fill(0); B.vMax = 0; } } else if (B.dormido) B.despierta(); } }
  }

  // ---------- la guinda: una bola dura y ligera ----------
  bola(x, y, z, r = .2) { const o = { x: [x, y, z], p: [x, y, z], v: [0, 0, 0], r, w: 1 / .05, cerca: [], vMax: 0, giro: [0, 0, 0, 1], golpe: 0 }; this.bolas.push(o); return o; }
  bolaCae(o, h) { o.v[1] -= G * h; for (let j = 0; j < 3; j++) { o.v[j] += this.inercia[j] * h; o.p[j] = o.x[j]; o.x[j] += o.v[j] * h; } }
  bolaChoca(o, h) {
    const { x, p, r } = o, M = this.mesa; let toca = false; const v0 = o.v[1], fuera = this.piso && (x[1] < -.3 || hypot(x[0] - M.x, x[2] - M.z) > PLATO.r);
    for (const [B, k] of o.cerca) {
      const y = B.x, ia = B.piel[k], ib = B.piel[k + 1], ic = B.piel[k + 2], a = ia * 3, b = ib * 3, c = ic * 3; cercano(y, a, b, c, ...x); const q = [...cp], e = [y[b] - y[a], y[b + 1] - y[a + 1], y[b + 2] - y[a + 2]], f = [y[c] - y[a], y[c + 1] - y[a + 1], y[c + 2] - y[a + 2]]; let N = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]]; const l = hypot(...N); N = N.map(v => v / l);
      let d = [x[0] - q[0], x[1] - q[1], x[2] - q[2]], D = hypot(...d), s = d[0] * N[0] + d[1] * N[1] + d[2] * N[2]; if (s > 0 && D > 1e-6) N = d.map(v => v / D); else D = s; if (D >= r) continue; toca = true;
      const W = o.w + q[3] ** 2 * B.w[ia] + q[4] ** 2 * B.w[ib] + q[5] ** 2 * B.w[ic], u = (r - D) / W, t = [0, 1, 2].map(j => x[j] - p[j] - q[3] * (y[a + j] - B.p[a + j]) - q[4] * (y[b + j] - B.p[b + j]) - q[5] * (y[c + j] - B.p[c + j])), tn = t[0] * N[0] + t[1] * N[1] + t[2] * N[2];
      for (let j = 0; j < 3; j++) { x[j] += N[j] * u * o.w - (t[j] - tn * N[j]) * .12; if (B.dormido) continue; const z = N[j] * u; y[a + j] -= z * q[3] * B.w[ia]; y[b + j] -= z * q[4] * B.w[ib]; y[c + j] -= z * q[5] * B.w[ic]; B.v[a + j] -= z * q[3] * B.w[ia] / h * .5; B.v[b + j] -= z * q[4] * B.w[ib] / h * .5; B.v[c + j] -= z * q[5] * B.w[ic] / h * .5; }
    }
    const X = x[0] - M.x, Z = x[2] - M.z, a = altura(X, Z) + M.y; if (fuera) { const y = this.piso.en(x[0]) + r; if (x[1] < y) { x[1] = y; toca = true; const k = min(1, h * 4), V = this.piso.v; for (const j of [0, 2]) p[j] = p[j] + ((x[j] - V[j] * h) - p[j]) * k; } } else if (x[1] < a + r) { const e = .02, nx = -(altura(X + e, Z) - altura(X - e, Z)) / (2 * e), nz = -(altura(X, Z + e) - altura(X, Z - e)) / (2 * e), l = 1 / hypot(nx, 1, nz), d = a + r - x[1]; x[0] += d * nx * l * l; x[1] += d * (nx || nz ? l * l + .2 : 1); x[2] += d * nz * l * l; toca = true; o.suelo = a > .02 ? 'plato' : 'mantel'; }
    const D = this.paredes; if (D) { const X = D.x * (1 - (D.k || 0) * max(0, x[2])); x[0] = lim(x[0], r - X, X - r); x[2] = lim(x[2], D.z0 + r, D.z1 - r); }
    for (let j = 0; j < 3; j++) o.v[j] = (x[j] - p[j]) / h; if (toca) { const k = exp(-h * 1.4); o.v[0] *= k; o.v[2] *= k; if (v0 < -1.5 && o.v[1] < -v0 * .32) { o.v[1] = -v0 * .32; o.golpe = -v0; } }
    // rueda: gira lo que avanza
    const s = [o.v[2] / r * h, 0, -o.v[0] / r * h], g = o.giro, [i, , k, w] = g, jj = g[1], A = s[0] / 2, Cc = s[2] / 2; g[0] = i + A * w - Cc * jj; g[1] = jj + Cc * i - A * k; g[2] = k + A * jj + Cc * w; g[3] = w - A * i - Cc * k; const L = hypot(...g); for (let j = 0; j < 4; j++) g[j] /= L; o.vMax = hypot(...o.v);
  }

  // ---------- para saber ----------
  energia() { return this.cuerpos.reduce((s, B) => s + B.energia(), 0); }
  // Lo más hundido que está un punto en otro postre o en la mesa
  hundido() { let H = 0; for (const A of this.cuerpos) { A.mide(); for (const i of FUERA) { const q = i * 3, x = A.x[q], y = A.x[q + 1], z = A.x[q + 2]; { const X = x - this.mesa.x, Z = z - this.mesa.z, r = hypot(X, Z), a = altura(X, Z), f = a + this.mesa.y - y; H = max(H, a > 0 && r > PLATO.r - .25 ? min(f, max(0, PLATO.r + .03 - r)) : f); } for (const B of this.cuerpos) if (B != A) { const b = B.caja; if (x < b[0] || x > b[3] || y < b[1] || y > b[4] || z < b[2] || z > b[5]) continue; busca(B, x, y, z, 2); if (hallado.d < 0) H = max(H, -hallado.d); } } } return H; }
  // La torre más alta que no está en la mano: { n, c: el de arriba }
  torre() { let n = 0, c = null; for (const B of this.cuerpos) if (B.nivel > n && this.mano?.c != B && !this.moldes.some(m => m.c == B) && B.eje()[1] > .55) { n = B.nivel; c = B; } return { n, c }; }
}
export { cercano, busca, hallado, cp };
