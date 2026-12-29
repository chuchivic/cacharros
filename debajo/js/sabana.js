// La sábana: la tela de Tela (../../tela/js/fisica.js, sin tocar) que además choca con formas de verdad.
// Cada cuerpo trae su campo de distancias: una rejilla que dice a cuánto está la superficie y hacia dónde.
import { Tela, H } from '../../tela/js/fisica.js';

export const HOLGURA = .007;   // lo que queda entre los puntos de la tela y la cosa
const CEDE = 1;
export const PESO = [0, -7, 0]; // cae un poco más despacio que de verdad
export const MESA = { r: .35, y: .74, g: .03, canto: .013 };
// Un satén de algodón que cede un poco: marca los bultos y brilla de lado
export const SATEN = { peso: .17, hilo: .9, encoge: .3, sesgo: .05, dobla: .012, cede: 1.05, roce: .95, aguanta: 1e6, memoria: .98 };

// Distancia a un cuerpo y hacia dónde crece; lo deja en S para no crear nada en cada punto
export const S = { d: 0, x: 0, y: 0, z: 0 };
export function mira(B, X, Y, Z, rapido) {
  const { o, n, vox, d } = B.campo, M = B.M, p = B.p; X -= p[0]; Y -= p[1]; Z -= p[2];
  let a = (M[0] * X + M[3] * Y + M[6] * Z - o[0]) / vox, b = (M[1] * X + M[4] * Y + M[7] * Z - o[1]) / vox, c = (M[2] * X + M[5] * Y + M[8] * Z - o[2]) / vox;
  if (rapido && (a < 0 || b < 0 || c < 0 || a > n[0] - 1.001 || b > n[1] - 1.001 || c > n[2] - 1.001)) return S.d = 9; // para chocar no hace falta saber más
  const A = Math.max(0, Math.min(n[0] - 1.001, a)), E = Math.max(0, Math.min(n[1] - 1.001, b)), C = Math.max(0, Math.min(n[2] - 1.001, c)), i = A | 0, j = E | 0, k = C | 0, u = A - i, v = E - j, w = C - k;
  const q = i + n[0] * (j + n[1] * k), sy = n[0], sz = n[0] * n[1], d0 = d[q], d1 = d[q + 1], d2 = d[q + sy], d3 = d[q + sy + 1], d4 = d[q + sz], d5 = d[q + sz + 1], d6 = d[q + sz + sy], d7 = d[q + sz + sy + 1];
  const e0 = d0 + (d1 - d0) * u, e1 = d2 + (d3 - d2) * u, e2 = d4 + (d5 - d4) * u, e3 = d6 + (d7 - d6) * u, f0 = e0 + (e1 - e0) * v, f1 = e2 + (e3 - e2) * v;
  let gx = ((d1 - d0) * (1 - v) + (d3 - d2) * v) * (1 - w) + ((d5 - d4) * (1 - v) + (d7 - d6) * v) * w, gy = (e1 - e0) * (1 - w) + (e3 - e2) * w, gz = f1 - f0, D = f0 + gz * w;
  a -= A; b -= E; c -= C; const f = Math.sqrt(a * a + b * b + c * c) * vox; // fuera de la rejilla: lo que falta hasta ella
  if (f > 1e-6) { gx = gx * Math.max(D, 0) + a * vox; gy = gy * Math.max(D, 0) + b * vox; gz = gz * Math.max(D, 0) + c * vox; D = Math.max(D, 0) + f; }
  const l = 1 / (Math.sqrt(gx * gx + gy * gy + gz * gz) + 1e-9); gx *= l; gy *= l; gz *= l;
  S.d = D; S.x = M[0] * gx + M[1] * gy + M[2] * gz; S.y = M[3] * gx + M[4] * gy + M[5] * gz; S.z = M[6] * gx + M[7] * gy + M[8] * gz; return D;
}
export function miraMesa(X, Y, Z, rapido) { // el tablero redondo, con el canto romo
  if (rapido && (Y > MESA.y + .01 || Y < MESA.y - MESA.g - .01 || X * X + Z * Z > (MESA.r + .01) ** 2)) return S.d = 9;
  const { r, y, g, canto } = MESA, h = Math.sqrt(X * X + Z * Z), a = h - r + canto, t = Y - y + g / 2, b = Math.abs(t) - g / 2 + canto, s = t < 0 ? -1 : 1, ih = h > 1e-6 ? 1 / h : 0;
  if (a > 0 && b > 0) { const l = Math.sqrt(a * a + b * b); S.d = l - canto; S.x = X * ih * a / l; S.z = Z * ih * a / l; S.y = s * b / l; }
  else if (a > b) { S.d = a - canto; S.x = X * ih; S.z = Z * ih; S.y = 0; } else { S.d = b - canto; S.x = S.z = 0; S.y = s; }
  return S.d;
}
// Lo más cercano entre la mesa y todos los cuerpos
export function miraTodo(cuerpos, X, Y, Z) { let d = miraMesa(X, Y, Z), x = S.x, y = S.y, z = S.z, q = null; for (const B of cuerpos) { if (B.fuera) continue; if (mira(B, X, Y, Z) < d) { d = S.d; x = S.x; y = S.y; z = S.z; q = B; } } S.d = d; S.x = x; S.y = y; S.z = z; return q; }

// Un cuerpo puesto en la escena. p: dónde; yaw: hacia dónde mira; ang: cuánto se balancea sobre su propio eje z
export function pon(campo, { p = [0, MESA.y, 0], yaw = 0 } = {}) { const B = { campo, p: [...p], v: [0, 0, 0], yaw, ang: 0, va: 0, M: null }; gira(B); return B; }
export function gira(B) { const a = Math.cos(B.yaw), b = Math.sin(B.yaw), c = Math.cos(B.ang), s = Math.sin(B.ang); B.M = [a * c, -a * s, b, s, c, 0, -b * c, b * s, a]; }

export class Sabana extends Tela {
  constructor(o) { super(o); this.cuerpos = []; this.aprieto = new Float32Array(this.cap); this.afloja = new Float32Array(this.cap); this.cine = new Float32Array(this.cap); this.hacia = new Float32Array(this.cap * 3); this.casa = null; this.edad = 0; this.libre = false; this.mesa = true; this.roce = 2.5; this.centra = 140; this.medio = []; for (let k = 0; k < this.N; k++) if (Math.hypot(this.uv[k * 2] - this.ancho / 2, this.uv[k * 2 + 1] - this.alto / 2) < this.ancho * .26) this.medio.push(k); }

  // Palpar: los puntos cerca de c (radio r) se ciñen a lo que tienen debajo. Lo demás se afloja poco a poco:
  // cada punto recuerda dónde descansaba (casa) y un tirón muy flojo lo devuelve allí, así la sábana no se escurre de tanto tocarla.
  avanza(f) {
    const e = ++this.edad; if (this.mesa && !this.libre) { if (e == 72) { this.centra = 0; this.casa = this.x.slice(0, this.n * 3); this.palpa(null, 0); } else if (e > 72 && e < 170) { const q = .02 * (1 - (e - 72) / 98); for (let i = 0; i < this.casa.length; i++) this.casa[i] += (this.x[i] - this.casa[i]) * q; } }
    super.avanza(f);
    const { x, n, we, cuerpos } = this; for (let k = 0, p = 0; k < n; k++, p += 3) { // y al acabar, nadie dentro: a los tirones los hilos pueden más que el choque
      if (!we[k]) continue; if (this.mesa && miraMesa(x[p], x[p + 1], x[p + 2], true) < .002) { const g = .002 - S.d; x[p] += S.x * g; x[p + 1] += S.y * g; x[p + 2] += S.z * g; } for (let i = 0; i < 3; i++) for (const B of cuerpos) if (!B.fuera && mira(B, x[p], x[p + 1], x[p + 2], true) < .003) { const g = .003 - S.d; x[p] += S.x * g; x[p + 1] += S.y * g; x[p + 2] += S.z * g; }
    }
  }
  libera() { this.libre = true; this.w.fill(1); this.we.fill(1); this.casa = null; if (this.lar0) this.lar.set(this.lar0); this.centra = 0; this.hacia.fill(0); this.afloja.fill(0); this.aprieto.fill(0); } // ya se puede tirar de ella
  palpa(dedo, dt) {
    const { x, n, aprieto, afloja, cine, hacia, cuerpos, casa } = this, olvida = Math.exp(-dt / 2.2); let algo = 0;
    for (let k = 0, p = 0; k < n; k++, p += 3) {
      let a = aprieto[k] * olvida;
      if (dedo) { const dx = x[p] - dedo.c[0], dy = x[p + 1] - dedo.c[1], dz = x[p + 2] - dedo.c[2], q = (dx * dx + dy * dy + dz * dz) / (dedo.r * dedo.r); if (q < 1) { const w = Math.min(1, 1.7 * (1 - q)); if (w > a) a += (w - a) * Math.min(1, dt * 14); } }
      if (casa && x[p + 1] < MESA.y - .012) a = 0; // lo que cuelga no se ciñe a nada
      if (casa) this.w[k] = this.we[k] = 1 - .9 * Math.min(1, Math.max(0, (MESA.y - .002 - x[p + 1]) / .06)); // y cuesta más moverlo (sin que pese más), para que al ceñir lo de arriba no suba el borde
      aprieto[k] = a < .004 ? 0 : a; afloja[k] = Math.max(a, afloja[k] * Math.exp(-dt / 1.6)); let hx = 0, hy = 0, hz = 0, B = null; if (a >= .004) { B = miraTodo(cuerpos, x[p], x[p + 1], x[p + 2]); } cine[k] = B ? a : 0;
      if (casa) { const e = 220 * (1 - (B ? a : a * .75)) ** 2, m = x[p + 1] < MESA.y ? 45 : 18, l = v => v > m ? m : v < -m ? -m : v; hx = l((casa[p] - x[p]) * e); hy = l((casa[p + 1] - x[p + 1]) * e); hz = l((casa[p + 2] - x[p + 2]) * e); 
        if (B) { const cx = casa[p] - x[p], cy = casa[p + 1] - x[p + 1], cz = casa[p + 2] - x[p + 2], c = cx * S.x + cy * S.y + cz * S.z, g = 160 * a; hx += (cx - c * S.x) * g; hy += (cy - c * S.y) * g; hz += (cz - c * S.z) * g; } } // ceñida, puede acercarse a la cosa pero no resbalar por ella: si no, se amontona arriba
      hy -= PESO[1] * (1 - this.w[k]);
      if (a >= .004) { const f = a * 300 * Math.min(1, Math.max(0, S.d - HOLGURA) / .012); hx -= S.x * f; hy -= S.y * f; hz -= S.z * f; if (dedo && a > .3) { hx += dedo.d[0] * 9 * a; hy += dedo.d[1] * 9 * a; hz += dedo.d[2] * 9 * a; } }
      hacia[p] = hx; hacia[p + 1] = hy; hacia[p + 2] = hz; if (a > algo) algo = a;
    }
    // donde aprietas, el tejido da de sí; al aflojarse vuelve a su medida
    if (this.vLar != this.version) { this.vLar = this.version; this.lar0 = this.lar.slice(0, this.m3); }
    if (algo > .01 || this.cedido) { const { ia, ib, lar, lar0, m3 } = this; for (let e = 0; e < m3; e++) { // cada hilo busca quedar un pelo más corto que lo que mide ahora: así se tensa sobre la forma y no quedan pliegues
        const a = Math.max(aprieto[ia[e]], aprieto[ib[e]]), L = lar0[e]; if (a < .01) { lar[e] = L; continue; } const p = ia[e] * 3, q = ib[e] * 3, d = Math.sqrt((x[p] - x[q]) ** 2 + (x[p + 1] - x[q + 1]) ** 2 + (x[p + 2] - x[q + 2]) ** 2) * .97, w = Math.min(1, a * 1.6), z = Math.min(1, 1.6 * (cine[ia[e]] + cine[ib[e]]) / 2); lar[e] = Math.max(L * (1 - .45 * z), Math.min(d, L * (1 + CEDE * w))); }
      this.cedido = algo > .01; }
  }
  pasito(f, s) {
    const { v, n, hacia, afloja, casa, we } = this;
    for (let k = 0, p = 0; k < n; k++, p += 3) if ((casa || afloja[k] > .01) && we[k]) { v[p] += hacia[p] * H; v[p + 1] += hacia[p + 1] * H; v[p + 2] += hacia[p + 2] * H; }
    for (const B of this.cuerpos) if (B.va || B.v[0] || B.v[1] || B.v[2]) { for (let d = 0; d < 3; d++) B.p[d] += B.v[d] * H; if (B.va) { B.ang += B.va * H; gira(B); } }
    if (casa) { const q = 1 - 5 * H; for (let i = 0; i < n * 3; i++) v[i] *= q; }
    if (this.centra) { // al caer, el centro de la sábana va derecho al centro de la mesa
      const { x, uv, ancho } = this, e = this.centra * H, m = ancho / 2; for (const k of this.medio) { const p = k * 3; v[p] += ((uv[k * 2] - m) * .93 - x[p]) * e - v[p] * .02; v[p + 2] += ((uv[k * 2 + 1] - m) * .93 - x[p + 2]) * e - v[p + 2] * .02; }
    }
    super.pasito(f, s);
  }
  hilos(k) { // otra pasada a los hilos: sin nada que la cuelgue, todo el peso tira de las cuatro puntas en que se apoya
    const { x, we, ia, ib, lar } = this; for (let i = 0, m = this.m1; i < m; i++) { const e = k ? m - 1 - i : i, p = ia[e] * 3, q = ib[e] * 3, wa = we[ia[e]], wb = we[ib[e]], W = wa + wb; if (!W) continue; const dx = x[q] - x[p], dy = x[q + 1] - x[p + 1], dz = x[q + 2] - x[p + 2], d2 = dx * dx + dy * dy + dz * dz, L = lar[e]; if (d2 < L * L) continue; const d = Math.sqrt(d2), c = (d - L) / (d * W), a = c * wa, b = c * wb; x[p] += dx * a; x[p + 1] += dy * a; x[p + 2] += dz * a; x[q] -= dx * b; x[q + 1] -= dy * b; x[q + 2] -= dz * b; }
  }
  choques(f, M) {
    this.par = !this.par; this.hilos(this.par); this.hilos(!this.par);
    super.choques(f, M); if (f.choque && this.edad > 30) this.apartaPares(M);
    const { x, ant, we, n, aprieto, cuerpos, esq, nq } = this, mu = M.roce * this.roce;
    for (let k = 0, p = 0; k < n; k++, p += 3) {
      if (we[k] == 0) continue;
      for (let b = -1; b < cuerpos.length; b++) {
        const B = b < 0 ? null : cuerpos[b]; if (b < 0 && !this.mesa) continue; if (B ? B.fuera || mira(B, x[p], x[p + 1], x[p + 2], true) >= HOLGURA : miraMesa(x[p], x[p + 1], x[p + 2], true) >= HOLGURA) continue;
        const e = Math.min(.02, HOLGURA - S.d), nx = S.x, ny = S.y, nz = S.z; x[p] += nx * e; x[p + 1] += ny * e; x[p + 2] += nz * e;
        // rozamiento, respecto a lo que se mueva el cuerpo
        const dx = x[p] - ant[p] - (B ? B.v[0] * H : 0), dy = x[p + 1] - ant[p + 1] - (B ? B.v[1] * H : 0), dz = x[p + 2] - ant[p + 2] - (B ? B.v[2] * H : 0), dn = dx * nx + dy * ny + dz * nz, tx = dx - dn * nx, ty = dy - dn * ny, tz = dz - dn * nz, t = Math.sqrt(tx * tx + ty * ty + tz * tz);
        if (t > 1e-12) { const c = Math.min(1, mu * (e + 2e-5 * aprieto[k]) / t); x[p] -= tx * c; x[p + 1] -= ty * c; x[p + 2] -= tz * c; }
      }
    }
    // el centro de cada celda también choca: así un asa fina no se cuela entre los hilos
    for (let q = 0; q < nq * 4; q += 4) {
      const a = esq[q] * 3, b = esq[q + 1] * 3, c = esq[q + 2] * 3, d = esq[q + 3] * 3, X = (x[a] + x[b] + x[c] + x[d]) / 4, Y = (x[a + 1] + x[b + 1] + x[c + 1] + x[d + 1]) / 4, Z = (x[a + 2] + x[b + 2] + x[c + 2] + x[d + 2]) / 4;
      for (let i = -1; i < cuerpos.length; i++) {
        const B = i < 0 ? null : cuerpos[i]; if (i < 0 && !this.mesa) continue; if (B ? B.fuera || mira(B, X, Y, Z, true) >= HOLGURA : miraMesa(X, Y, Z, true) >= HOLGURA) continue; const e = Math.min(.012, HOLGURA - S.d);
        for (const p of [a, b, c, d]) if (we[p / 3]) { x[p] += S.x * e; x[p + 1] += S.y * e; x[p + 2] += S.z * e; }
      }
    }
  }
}

// Una sábana nueva, en el aire y en pendiente: el borde de delante ya cuelga y el resto cae hacia atrás, tapando la vista
export const ladoDe = alto => 1.06 + alto * .9; // que tape siempre el borde de la mesa y no llegue al suelo
export function tiende(puntos, alto = .4) {
  const lado = ladoDe(alto), m = Math.round(Math.sqrt(puntos)), h = lado / 2, y0 = MESA.y + alto + .1;
  return new Sabana({ cols: m, rows: m, ancho: lado, alto: lado, coloca: (u, v) => { const s = v / lado, x = (u - h) * .985; return [x, y0 + .1 + .008 * Math.sin(x * 7 + s * 3) + .006 * Math.sin(s * 14), (v - h) * .99]; } });
}

// La malla que se ve: la rejilla de la física, redondeada (Catmull-Rom) y con más puntos. Lo que roce la cosa se aparta
export function afina(t, F, k = 2) {
  const c = t.cols, r = t.rows, C = (c - 1) * k + 1, L = (r - 1) * k + 1, { x } = t; if (!F.x || F.C != C) { F.C = C; F.L = L; F.x = new Float32Array(C * L * 3); F.n = new Float32Array(C * L * 3); F.t = new Float32Array(C * r * 3); F.a = new Float32Array(C * L); }
  const P = []; for (let i = 0; i < k; i++) { const u = i / k; P.push([.5 * (-u + 2 * u * u - u ** 3), .5 * (2 - 5 * u * u + 3 * u ** 3), .5 * (u + 4 * u * u - 3 * u ** 3), .5 * (u ** 3 - u * u)]); }
  const T = F.t, X = F.x;
  for (let j = 0; j < r; j++) for (let i = 0; i < C; i++) { const a = (i / k) | 0, w = P[i - a * k], q = (j * C + i) * 3, b = j * c, i0 = (b + Math.max(0, a - 1)) * 3, i1 = (b + a) * 3, i2 = (b + Math.min(c - 1, a + 1)) * 3, i3 = (b + Math.min(c - 1, a + 2)) * 3; for (let d = 0; d < 3; d++) T[q + d] = w[0] * x[i0 + d] + w[1] * x[i1 + d] + w[2] * x[i2 + d] + w[3] * x[i3 + d]; }
  for (let j = 0; j < L; j++) { const a = (j / k) | 0, w = P[j - a * k], s = C * 3, i0 = Math.max(0, a - 1) * s, i1 = a * s, i2 = Math.min(r - 1, a + 1) * s, i3 = Math.min(r - 1, a + 2) * s; for (let i = 0, q = j * s; i < s; i++, q++) X[q] = w[0] * T[i0 + i] + w[1] * T[i1 + i] + w[2] * T[i2 + i] + w[3] * T[i3 + i]; }
  const g = .003; for (let p = 0; p < X.length; p += 3) { for (let i = 0; i < 4; i++) for (const B of t.cuerpos) if (!B.fuera && mira(B, X[p], X[p + 1], X[p + 2], true) < g) { const e = Math.min(.02, g - S.d); X[p] += S.x * e; X[p + 1] += S.y * e; X[p + 2] += S.z * e; } if (miraMesa(X[p], X[p + 1], X[p + 2], true) < g) { const e = g - S.d; X[p] += S.x * e; X[p + 1] += S.y * e; X[p + 2] += S.z * e; } }
  const N = F.n; for (let j = 0, q = 0; j < L; j++) for (let i = 0; i < C; i++, q += 3) { const a = i ? q - 3 : q, b = i < C - 1 ? q + 3 : q, e = j ? q - C * 3 : q, f = j < L - 1 ? q + C * 3 : q, ux = X[b] - X[a], uy = X[b + 1] - X[a + 1], uz = X[b + 2] - X[a + 2], vx = X[f] - X[e], vy = X[f + 1] - X[e + 1], vz = X[f + 2] - X[e + 2], nx = vy * uz - vz * uy, ny = vz * ux - vx * uz, nz = vx * uy - vy * ux, l = 1 / (Math.sqrt(nx * nx + ny * ny + nz * nz) + 1e-12); N[q] = nx * l; N[q + 1] = ny * l; N[q + 2] = nz * l; }
  // lo hundido recibe menos claridad: compara cada punto con los que tiene a dos y a cinco pasos
  const A = F.a; for (let j = 0, q = 0, p = 0; j < L; j++) for (let i = 0; i < C; i++, q++, p += 3) { let h = 0; for (const s of [3, 8]) { const a = (i - Math.max(0, i - s)) * 3, b = (Math.min(C - 1, i + s) - i) * 3, e = (j - Math.max(0, j - s)) * C * 3, f = (Math.min(L - 1, j + s) - j) * C * 3; let c = 0; for (let d = 0; d < 3; d++) c += (X[p - a + d] + X[p + b + d] + X[p - e + d] + X[p + f + d] - 4 * X[p + d]) * N[p + d]; h += c / s; } A[q] = h / (4 * t.paso / k); }
  return F;
}
