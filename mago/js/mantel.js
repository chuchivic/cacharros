// El mantel: la tela de Tela (../../tela/js/fisica.js, sin tocar) entre una mesa y lo que tiene encima.
// El rozamiento va en los dos sentidos. Donde un cuerpo pisa la mesa se pregunta si hay tela en medio (cubre):
// si la hay, el suelo de ese cuerpo se mueve a la velocidad de la tela; y lo que el cuerpo frena se le devuelve a ella (arrastra).
import { Tela, H } from '../../tela/js/fisica.js';
import { S, MESA, BATIDERO, mira } from './solidos.js';
const { sqrt, abs, min, max, floor, hypot, sin } = Math;

export const MEDIDA = { ancho: 1.44, alto: .97, atras: .045 }; // lo que cuelga: 29 cm a los lados, 34 delante y 4 detrás
export const RASO = { peso: .19, hilo: 1, encoge: .5, sesgo: .09, dobla: .02, cede: 1.015, roce: .28, aguanta: 1e6, memoria: .985 };
const CEL = .024, NX = 48, NZ = 36, X0 = -NX * CEL / 2, Z0 = -NZ * CEL / 2;
const q0 = { c: 0, x: 0, z: 0 };

export class Mantel extends Tela {
  constructor(o) { super(o); this.mundo = null; this.grosor = .0022; this.cb = new Int32Array(NX * NZ).fill(-1); this.sg = new Int32Array(this.cap); this.carga = new Float32Array(this.cap); this.fx = new Float32Array(this.cap); this.fz = new Float32Array(this.cap); this.puesto = 0; this.tira = false; }
  // casillas con los puntos que están planos sobre la mesa
  reparte() {
    const { x, n, cb, sg } = this, Y = MESA.y + .013; cb.fill(-1); let m = 0;
    for (let k = 0, p = 0; k < n; k++, p += 3) { if (x[p + 1] > Y || x[p + 1] < MESA.y - .01) continue; const i = floor((x[p] - X0) / CEL), j = floor((x[p + 2] - Z0) / CEL); if (i < 0 || j < 0 || i >= NX || j >= NZ) continue; const c = j * NX + i; sg[k] = cb[c]; cb[c] = k; m++; }
    this.encima = m;
  }
  cubre(X, Z) { // ¿hay tela aquí? cuánta y a qué velocidad va
    const { x, v, cb, sg } = this, i = floor((X - X0) / CEL), j = floor((Z - Z0) / CEL), R2 = .026 * .026; let s = 0, a = 0, b = 0;
    for (let J = max(0, j - 1); J <= min(NZ - 1, j + 1); J++) for (let I = max(0, i - 1); I <= min(NX - 1, i + 1); I++) for (let k = cb[J * NX + I]; k >= 0; k = sg[k]) { const p = k * 3, dx = x[p] - X, dz = x[p + 2] - Z, w = 1 - (dx * dx + dz * dz) / R2; if (w <= 0) continue; s += w; a += w * v[p]; b += w * v[p + 2]; }
    if (s < .12) return null; a /= s; b /= s; const l = sqrt(a * a + b * b), k = l < .012 ? 0 : 1; q0.c = min(1, s / .7); q0.x = a * k; q0.z = b * k; return q0;
  }
  arrastra(X, Z, jx, jz, jn) { // lo que un cuerpo frena o pesa sobre la tela que pisa
    const { x, cb, sg, carga, fx, fz } = this, i = floor((X - X0) / CEL), j = floor((Z - Z0) / CEL), R2 = .026 * .026; let s = 0;
    for (let t = 0; t < 2; t++) for (let J = max(0, j - 1); J <= min(NZ - 1, j + 1); J++) for (let I = max(0, i - 1); I <= min(NX - 1, i + 1); I++) for (let k = cb[J * NX + I]; k >= 0; k = sg[k]) { const p = k * 3, dx = x[p] - X, dz = x[p + 2] - Z, w = 1 - (dx * dx + dz * dz) / R2; if (w <= 0) continue; if (!t) s += w; else { fx[k] += jx * w / s; fz[k] += jz * w / s; carga[k] += jn * w / s; } }
  }
  pasito(f, s) {
    const { v, fx, fz, carga, n, we } = this, m = 1 / .004; // lo que pesa cada punto a efectos de frenarlo: va tirante, no suelto
    for (let k = 0, p = 0; k < n; k++, p += 3) if (carga[k]) { if (we[k]) { let a = fx[k] * m, b = fz[k] * m; const l = sqrt(a * a + b * b), t = .35 * sqrt(v[p] * v[p] + v[p + 2] * v[p + 2]) + .01, c = l > t ? t / l : 1; v[p] += a * c; v[p + 2] += b * c; } this.fx[k] = this.fz[k] = 0; }
    super.pasito(f, s);
    this.reparte(); carga.fill(0, 0, n); this.mundo?.paso(H);
  }
  choques(f, M) {
    super.choques(f, M);
    const { x, ant, we, n, carga } = this, { x: A, z: B, y: Y, canto: c } = MESA, g = .0016, pega = this.agarres.has('mano') ? 4 : 14; // quieto, agarra mucho más que en marcha: si no, lo que cuelga delante se lo llevaría
    for (let k = 0, p = 0; k < n; k++, p += 3) {
      if (!we[k]) continue;
      if (x[p + 1] < .003 && x[p + 2] < BATIDERO + .17 && x[p + 1] > -.08) { const e = .003 - x[p + 1]; x[p + 1] = .003; const dx = x[p] - ant[p], dz = x[p + 2] - ant[p + 2], q = sqrt(dx * dx + dz * dz), r = min(1, 1.2 * e / (q + 1e-9)); x[p] -= dx * r; x[p + 2] -= dz * r; continue; } // las tablas; más allá, el mantel cae al foso
      const ay = x[p + 1] - Y + c; if (ay > c + g) continue; const ax = abs(x[p]) - A + c, az = abs(x[p + 2]) - B + c; if (ax > c + g || az > c + g) continue;
      let nx = 0, ny = 0, nz = 0, d; const u = max(ax, 0), w = max(ay, 0), t = max(az, 0), l = sqrt(u * u + w * w + t * t);
      if (l > 0) { d = l - c; nx = (x[p] < 0 ? -u : u) / l; ny = w / l; nz = (x[p + 2] < 0 ? -t : t) / l; } else { const o = max(ax, ay, az); d = o - c; if (o == ay) ny = 1; else if (o == ax) nx = x[p] < 0 ? -1 : 1; else nz = x[p + 2] < 0 ? -1 : 1; }
      const e = g - d; if (e <= 0) continue; x[p] += nx * e; x[p + 1] += ny * e; x[p + 2] += nz * e;
      const dx = x[p] - ant[p], dy = x[p + 1] - ant[p + 1], dz = x[p + 2] - ant[p + 2], dn = dx * nx + dy * ny + dz * nz, tx = dx - dn * nx, ty = dy - dn * ny, tz = dz - dn * nz, q = sqrt(tx * tx + ty * ty + tz * tz); if (q < 1e-12) continue;
      const r = min(1, ((q < 2e-4 ? pega : 1) * M.roce * min(e, 3e-4) + (carga[k] ? 2e-5 : 0)) / q); x[p] -= tx * r; x[p + 1] -= ty * r; x[p + 2] -= tz * r;
    }
    if (this.mundo) this.empuja();
  }
  // la tela que no está plana choca con los cuerpos: si se levanta, los levanta; si cae encima, los tapa
  empuja() {
    const { x, ant, we, n } = this, L = this.mundo.cuerpos, piso = MESA.y + .004, hol = .003, mano = this.agarres.get('mano'), alza = mano && mano.pos[1] > MESA.y;
    for (const B of L) {
      if (B.quieto) continue; const p0 = B.p, R = B.f.radio + hol, R2 = R * R, M = B.M, f = B.f, sobre = p0[1] > MESA.y;
      for (let k = 0, p = 0; k < n; k++, p += 3) {
        const X = x[p] - p0[0]; if (X > R || X < -R) continue; const Z = x[p + 2] - p0[2]; if (Z > R || Z < -R) continue; const Y = x[p + 1] - p0[1]; if (X * X + Y * Y + Z * Z > R2 || sobre && x[p + 1] < piso && x[p + 1] > MESA.y - .002) continue;
        const lx = M[0] * X + M[3] * Y + M[6] * Z, ly = M[1] * X + M[4] * Y + M[7] * Z, lz = M[2] * X + M[5] * Y + M[8] * Z; let d;
        if (f.pie && ly < f.y0 + .022 && lx * lx + lz * lz < f.pie * f.pie) { d = f.y0 - ly; S.x = S.z = 0; S.y = -1; } // venía de debajo: un pie fino no lo para el campo, porque la tela lo cruza en un paso
        else d = mira(f, lx, ly, lz); if (d > hol) continue; const e = min(.006, hol - d);
        const mc = alza && S.y < -.8 && X * (mano.pos[0] - p0[0]) + Z * (mano.pos[2] - p0[2]) > 0 ? .03 : 5e-5; // por debajo y del lado de la mano, la tela tirante levanta si la mano está más alta que la mesa; la cola que pasa apenas pesa
        const nx = M[0] * S.x + M[1] * S.y + M[2] * S.z, ny = M[3] * S.x + M[4] * S.y + M[5] * S.z, nz = M[6] * S.x + M[7] * S.y + M[8] * S.z, w = B.w, v = B.v;
        const bx = v[0] + w[1] * Z - w[2] * Y, by = v[1] + w[2] * X - w[0] * Z, bz = v[2] + w[0] * Y - w[1] * X, tx = (x[p] - ant[p]) / H - bx, ty = (x[p + 1] - ant[p + 1]) / H - by, tz = (x[p + 2] - ant[p + 2]) / H - bz, vn = tx * nx + ty * ny + tz * nz;
        if (vn < 0) { const im = this.mundo.inercia(B, X, Y, Z, nx, ny, nz), j = min(.02, -vn / (1 / mc + im)), a = tx - vn * nx, b = ty - vn * ny, c = tz - vn * nz, l = sqrt(a * a + b * b + c * c) + 1e-9, t = min(B.muTela * j, l * mc) / l; this.mundo.impulso(B, X, Y, Z, -nx * j + a * t, -ny * j + b * t, -nz * j + c * t); }
        if (we[k]) { x[p] += nx * e; x[p + 1] += ny * e; x[p + 2] += nz * e; }
      }
    }
  }
}

// ---------- montar y tirar ----------
export function malla(puntos) { const { ancho, alto } = MEDIDA, c = sqrt(ancho * alto / puntos); return { cols: Math.round(ancho / c) + 1, rows: Math.round(alto / c) + 1, ancho, alto }; }
// ya extendido un poco por encima de la mesa; v va de atrás adelante
export function extendido(puntos) { const { ancho, atras } = MEDIDA; return new Mantel({ ...malla(puntos), coloca: (u, v) => { const X = u - ancho / 2, Z = v - MESA.z - atras; return [X, MESA.y + .006 + .002 * sin(X * 9 + Z * 5), Z]; } }); }

// Coge el borde por donde esté más cerca de k, con las dos manos: un trozo ancho, no un pellizco
export const MANOS = .24;
export function coge(t, k, id = 'mano') {
  const { cols, rows, ancho, alto, uv, x } = t, u = uv[k * 2], v = uv[k * 2 + 1], l = u, r = ancho - u, d = alto - v, lado = d <= l + .06 && d <= r + .06 || min(l, r) > .3 ? 'delante' : l < r ? 'izquierda' : 'derecha';
  const c = lado == 'delante' ? max(MANOS, min(ancho - MANOS, u)) : max(MANOS * .8, min(alto - MANOS * .8, v)), ids = [], off = [], m = [0, 0, 0];
  for (let i = 0; i < t.N; i++) { const U = uv[i * 2], V = uv[i * 2 + 1]; if (lado == 'delante' ? V > alto - .03 && abs(U - c) < MANOS : (lado == 'derecha' ? U > ancho - .03 : U < .03) && abs(V - c) < MANOS * .8) ids.push(i); }
  for (const i of ids) for (let e = 0; e < 3; e++) m[e] += x[i * 3 + e] / ids.length; for (const i of ids) for (let e = 0; e < 3; e++) off.push(x[i * 3 + e] - m[e]);
  t.agarres.set(id, { ids, off, meta: [...m], pos: [...m] }); t.anclas(); return { lado, p: m };
}
