// El caramelo: un líquido espeso. No sabe nada de la pantalla. Tres estados, y lo que sale de uno entra en otro:
// una película que corre por la piel de cada postre, gotas en el aire y un charco sobre la mesa. El volumen total no cambia.
import { G, NV, PLATO, altura, radio, busca, hallado, cp, cercano } from './fisica.js';
const { sqrt, min, max, abs, exp, PI, cos, sin, atan2, hypot } = Math, lim = (v, a, b) => v < a ? a : v > b ? b : v;
export const NP = 64, NC = 96, LADO = 4; // celdas de la película, del charco, y medio lado del charco
const MOVIL = 9, SECO = .0095, MOJA = .036, TRAMOS = 36, POR = 19, COLGAJO = .125; // lo suelto que corre · lo que se queda pegado · lo que hace falta para avanzar por lo seco · COLGAJO: lo que aguanta colgando

// La piel del postre estirada en un disco: en el centro la tapa y alrededor la falda, casi sin deformarse
const mapas = new Map;
export function mapa(c) {
  const k = c.tipo; if (mapas.has(k)) return mapas.get(k); const P = c.P, Rt = radio(P, 1), L = hypot(P.abajo - P.arriba, P.alto), S = Rt + L, n = NP * NP, M = { S, Rt, L, H: P.alto, P, dx: 2 * S / NP, dentro: new Uint8Array(n), area: new Float32Array(n), tu: new Float32Array(n * 3), tv: new Float32Array(n * 3), no: new Float32Array(n * 3), ve: new Uint8Array(n * 3), pe: new Float32Array(n * 3), re: new Float32Array(n * 3), tramo: new Uint8Array(n), azar: new Float32Array(n) };
  const X = c.X, t = c.tam;
  for (let j = 0, q = 0; j < NP; j++) for (let i = 0; i < NP; i++, q++) {
    const u = (i + .5) / NP * 2 - 1, v = (j + .5) / NP * 2 - 1, r = hypot(u, v); if (r > 1) continue; M.dentro[q] = 1; const a = atan2(v, u), s = r * S, tapa = s < Rt, y = tapa ? 1 : 1 - (s - Rt) / L, R = tapa ? s : radio(P, y), ca = cos(a), sa = sin(a), fx = (P.abajo - P.arriba) / L, fy = -P.alto / L, er = tapa ? [ca, 0, sa] : [ca * fx, fy, sa * fx], et = [-sa, 0, ca], no = tapa ? [0, 1, 0] : [-ca * fy, fx, -sa * fy];
    M.area[q] = M.dx * M.dx * (tapa ? 1 : R / s); for (let d = 0; d < 3; d++) { M.tu[q * 3 + d] = ca * er[d] - sa * et[d]; M.tv[q * 3 + d] = sa * er[d] + ca * et[d]; M.no[q * 3 + d] = no[d]; } M.tramo[q] = ((a / 2 / PI + 1) % 1) * TRAMOS | 0;
    M.azar[q] = .5 + .5 * sin(a * 7 + 1.3) * sin(a * 3 + .4) + .35 * sin(a * 17 + s * 2); // por dónde se abre paso primero
    const p = [ca * R, y * P.alto, sa * R], d = []; M.re.set(p, q * 3); for (let i = 0; i < NV; i++) d.push([(X[i * 3] / t - p[0]) ** 2 + (X[i * 3 + 1] / t - p[1]) ** 2 + (X[i * 3 + 2] / t - p[2]) ** 2, i]); d.sort((a, b) => a[0] - b[0]); const w = [0, 1, 2].map(k => 1 / (d[k][0] + .004)), W = w[0] + w[1] + w[2]; for (let k = 0; k < 3; k++) { M.ve[q * 3 + k] = d[k][1]; M.pe[q * 3 + k] = w[k] / W; }
  }
  mapas.set(k, M); return M;
}
// De un punto del postre en reposo a su sitio en el disco (u, v de -1 a 1); null si es la base
export function enDisco(M, x, y, z, tam) { x /= tam; y /= tam; z /= tam; const r = hypot(x, z), a = atan2(z, x); if (y < .03 * M.H && r < radio(M.P, 0) * .93) return null; const s = y > M.H * .985 && r < M.Rt * 1.01 ? r : M.Rt + M.L * lim(1 - y / M.H, 0, 1), k = s / M.S; return [cos(a) * k, sin(a) * k]; }

export class Pelicula {
  constructor(c, carga = 0) { // carga: grosor medio que trae la tapa
    this.c = c; this.M = mapa(c); const n = NP * NP; this.h = new Float32Array(n); this.fu = new Float32Array(n); this.fv = new Float32Array(n); this.sale = new Float64Array(TRAMOS); this.activa = carga > 0; this.quieta = 0; this.version = 0; this.g = new Float32Array(NV * 3); this.va = new Float64Array(NV * 3); this.edad = 0; this.dt = 0;
    if (carga) for (let q = 0; q < n; q++) if (this.M.dentro[q]) { const i = q % NP, j = q / NP | 0, s = hypot((i + .5) / NP * 2 - 1, (j + .5) / NP * 2 - 1) * this.M.S; this.h[q] = s < this.M.Rt * 1.02 ? carga * (1 + .3 * this.M.azar[q] * max(0, s / this.M.Rt - .55)) : 0; }
  }
  volumen() { let V = 0; const { h, M } = this; for (let q = 0; q < h.length; q++) V += h[q] * M.area[q]; for (const s of this.sale) V += s; return V * this.c.tam ** 2; }
  echa(u, v, V, r = 2.2) { // un pegote en un sitio
    const { h, M } = this, x = (u + 1) / 2 * NP - .5, y = (v + 1) / 2 * NP - .5, R = Math.ceil(r * 2), cel = []; let W = 0; for (let j = max(0, (y | 0) - R); j <= min(NP - 1, (y | 0) + R + 1); j++) for (let i = max(0, (x | 0) - R); i <= min(NP - 1, (x | 0) + R + 1); i++) { const q = j * NP + i; if (!M.dentro[q]) continue; const w = exp(-((i - x) ** 2 + (j - y) ** 2) / r / r); if (w < .02) continue; cel.push(q, w); W += w * M.area[q]; }
    if (!W) return false; const k = V / this.c.tam ** 2 / W; for (let i = 0; i < cel.length; i += 2) h[cel[i]] += k * cel[i + 1]; this.activa = true; this.quieta = 0; return true;
  }
  // La gravedad que siente cada punto de la piel, vista desde el postre: lleva dentro el tirón del temblor
  peso(dt, I) { const { c, g, va } = this, F = c.F, v = c.v; for (let i = 0; i < NV; i++) { const q = i * 3, f = i * 9, ax = lim((v[q] - va[q]) / dt, -70, 70) * .55 - I[0], ay = lim((v[q + 1] - va[q + 1]) / dt, -70, 70) * .55 + G - I[1], az = lim((v[q + 2] - va[q + 2]) / dt, -70, 70) * .55 - I[2]; va[q] = v[q]; va[q + 1] = v[q + 1]; va[q + 2] = v[q + 2]; for (let j = 0; j < 3; j++) g[q + j] += (-(ax * F[f + j] + ay * F[f + 3 + j] + az * F[f + 6 + j]) - g[q + j]) * .6; } }
  corre(dt) {
    const { h, fu, fv, g, M } = this, { dentro, tu, tv, no, ve, pe, area, dx, azar } = M, n = NP * NP, K = MOVIL * dt * dx / this.c.tam ** 0; let mov = 0; fu.fill(0); fv.fill(0);
    for (let j = 0, q = 0; j < NP; j++) for (let i = 0; i < NP; i++, q++) {
      if (!dentro[q]) continue; const a = h[q], b = i + 1 < NP && dentro[q + 1] ? h[q + 1] : -1, d = j + 1 < NP && dentro[q + NP] ? h[q + NP] : -1; if (a < SECO && b < SECO && d < SECO) continue; const t = q * 3, v0 = ve[t] * 3, v1 = ve[t + 1] * 3, v2 = ve[t + 2] * 3, p0 = pe[t], p1 = pe[t + 1], p2 = pe[t + 2];
      const gx = g[v0] * p0 + g[v1] * p1 + g[v2] * p2, gy = g[v0 + 1] * p0 + g[v1 + 1] * p1 + g[v2 + 1] * p2, gz = g[v0 + 2] * p0 + g[v1 + 2] * p1 + g[v2 + 2] * p2, gn = max(4, -(gx * no[t] + gy * no[t + 1] + gz * no[t + 2]));
      for (let e = 0; e < 2; e++) { // hacia la derecha y hacia abajo del disco
        const T = e ? tv : tu, o = e ? d : b, r = gx * T[t] + gy * T[t + 1] + gz * T[t + 2], fuera = o < 0, s = r - gn * (fuera ? 0 : (o - a) / dx * 1.6), de = s > 0 ? a : o; // lo que empuja, y quién lo da
        if (fuera && s <= 0 || de <= SECO) continue; const a2 = s > 0 ? o : a; if (!fuera && a2 < SECO * .5 && de < MOJA * (1.7 - 1.1 * azar[q])) continue; const m = de - SECO * .75; let f = K * m * m * m * s, A = area[s > 0 ? q : e ? q + NP : q + 1] * m * .2; f = lim(f, -A, A); if (e) fv[q] = f; else fu[q] = f; mov += abs(f);
      }
      // por la izquierda y por arriba solo puede salirse del disco
      for (let e = 0; e < 2; e++) { const o = e ? q - NP : q - 1; if ((e ? j > 0 : i > 0) && dentro[o] || a <= SECO) continue; const T = e ? tv : tu, s = -(gx * T[t] + gy * T[t + 1] + gz * T[t + 2]); if (s <= 0) continue; const m = a - SECO * .75, f = min(K * m * m * m * s, area[q] * m * .2); h[q] -= f / area[q]; this.sale[M.tramo[q]] += f; mov += f; }
    }
    for (let j = 0, q = 0; j < NP; j++) for (let i = 0; i < NP; i++, q++) {
      const a = fu[q], b = fv[q]; if (a) { h[q] -= a / area[q]; if (i + 1 < NP && dentro[q + 1]) h[q + 1] += a / area[q + 1]; else this.sale[M.tramo[q]] += a; } if (b) { h[q] -= b / area[q]; if (j + 1 < NP && dentro[q + NP]) h[q + NP] += b / area[q + NP]; else this.sale[M.tramo[q]] += b; }
    }
    this.version++; this.quieta = mov < 2e-6 ? this.quieta + dt : 0; if (this.quieta > 1) this.activa = false;
  }
}

export class Caramelo {
  constructor(mundo) { this.m = mundo; this.peliculas = new Map; this.gotas = []; const n = NC * NC; this.h = new Float32Array(n); this.mancha = new Float32Array(n); this.suelo = new Float32Array(n); this.pisa = new Uint8Array(n); this.fx = new Float32Array(n); this.fz = new Float32Array(n); this.dx = 2 * LADO / NC; this.version = 0; this.activo = false; this.quieto = 0; this.t = 0; this.turno = 0; this.sucesos = []; this.perdido = 0; this.caidas = []; // con el camarero, lo que acaba en el suelo: cuánto y dónde
    for (let j = 0, q = 0; j < NC; j++) for (let i = 0; i < NC; i++, q++) { const x = (i + .5) * this.dx - LADO, z = (j + .5) * this.dx - LADO; this.suelo[q] = altura(x, z); } }
  pon(c, carga) { const p = new Pelicula(c, carga); this.peliculas.set(c, p); return p; }
  quita(c) { this.peliculas.delete(c); }
  volumen() { let V = 0; for (const p of this.peliculas.values()) V += p.volumen(); for (const g of this.gotas) V += g.V; V += this.perdido; const a = this.dx ** 2; for (let q = 0; q < this.h.length; q++) V += (this.h[q] + this.mancha[q]) * a; return V; }
  charco(x, z, V, r = 1.6) { // cae en la mesa
    if (this.m.piso && hypot(x, z) > PLATO.r) return this.pierde(x, z, V);
    x = (x - this.m.mesa.x + LADO) / this.dx - .5; z = (z - this.m.mesa.z + LADO) / this.dx - .5; x = lim(x, 0, NC - 1); z = lim(z, 0, NC - 1); const R = Math.ceil(r * 2), c = []; let W = 0; for (let j = max(0, (z | 0) - R); j <= min(NC - 1, (z | 0) + R + 1); j++) for (let i = max(0, (x | 0) - R); i <= min(NC - 1, (x | 0) + R + 1); i++) { const w = exp(-((i - x) ** 2 + (j - z) ** 2) / r / r); if (w > .02) { c.push(j * NC + i, w); W += w; } } for (let i = 0; i < c.length; i += 2) this.h[c[i]] += V * c[i + 1] / W / this.dx ** 2; this.activo = true; this.quieto = 0;
  }
  pierde(x, z, V) { this.perdido += V; this.caidas.push([x, z, V]); }
  gota(x, y, z, V, v = [0, 0, 0]) { if (this.gotas.length > 70) return this.charco(x, z, V); this.gotas.push({ x: [x, y, z], v: [...v], V, r: Math.cbrt(V * .239), t: 0 }); }
  // El punto del borde de la base que toca a cada tramo
  borde(c, k) { const a = (k + .5) / TRAMOS * 12, i = a | 0, f = a - i, p = (7 + i % 12) * 3, q = (7 + (i + 1) % 12) * 3, x = c.x; return [x[p] * (1 - f) + x[q] * f, x[p + 1] * (1 - f) + x[q + 1] * f, x[p + 2] * (1 - f) + x[q + 2] * f, p, q]; }
  enPostre(B, x, y, z, V, r) { busca(B, x, y, z, .5); if (hallado.k < 0) return false; const k = hallado.k, a = B.piel[k] * 3, b = B.piel[k + 1] * 3, c = B.piel[k + 2] * 3, X = B.X; cercano(B.x, a, b, c, x, y, z); const d = enDisco(mapa(B), ...[0, 1, 2].map(j => X[a + j] * cp[3] + X[b + j] * cp[4] + X[c + j] * cp[5]), B.tam), p = d && this.peliculas.get(B); return !!p && p.echa(d[0], d[1], V, r); }

  paso(dt) {
    const m = this.m, I = m.inercia; this.t += dt; let k = 0;
    for (const [c, p] of this.peliculas) { // cada postre, un cuadro sí y otro no
      p.dt += dt; if ((k++ + this.turno) % 2 || !p.activa && c.dormido) continue; if (!p.activa) { if (c.vMax > .8) p.activa = true; else { p.dt = 0; continue; } } const d = min(p.dt, .05); p.dt = 0; p.peso(max(d, .016), I); p.corre(d); this.reparte(c, p); this.gotea(c, p);
    } this.turno++;
    // las gotas
    for (const g of this.gotas) {
      g.t += dt; g.v[1] -= G * dt; if (m.piso) for (let j = 0; j < 3; j++) g.v[j] += I[j] * dt; for (let j = 0; j < 3; j++) g.x[j] += g.v[j] * dt; const [x, y, z] = g.x; let fin = false;
      for (const B of m.cuerpos) { const b = B.caja; if (g.de == B && g.t < .25 || x < b[0] || x > b[3] || y < b[1] || y > b[4] + .05 || z < b[2] || z > b[5]) continue; busca(B, x, y, z, .6); if (hallado.k >= 0 && hallado.d < .03 && this.enPostre(B, x, y, z, g.V, 1.5)) { fin = true; break; } }
      const M = m.mesa; if (m.piso && !fin && (y < -.2 || hypot(x, z) > PLATO.r)) { if (y < m.piso.en(x)) { this.pierde(x, z, g.V); g.fin = true; } continue; } if (!fin && y < altura(x - M.x, z - M.z) + M.y + g.r * .5) { this.charco(x, z, g.V); fin = true; if (g.v[1] < -5) this.sucesos.push({ q: 'gota', f: g.r }); } g.fin = fin;
    }
    this.gotas = this.gotas.filter(g => !g.fin); if (this.activo && this.turno % 2) this.extiende(min(.04, dt * 2));
  }
  // Volcado o de lado, el caramelo se junta en el canto más bajo; cuando pesa demasiado, cuelga y cae desde ahí
  gotea(c, p) {
    const { h, M, g } = p, { no, ve, pe, re, area } = M; let q = -1, H = COLGAJO; for (let i = 0; i < h.length; i++) if (h[i] > H) { const t = i * 3, a = ve[t] * 3; if (g[a] * no[t] + g[a + 1] * no[t + 1] + g[a + 2] * no[t + 2] > -9) { H = h[i]; q = i; } } if (q < 0) return;
    const y = [0, 0, 0], t2 = c.tam ** 2; for (let k = 0; k < 3; k++) { const n = ve[q * 3 + k], w = pe[q * 3 + k], r = [0, 1, 2].map(j => re[q * 3 + j] * c.tam - c.X[n * 3 + j]); for (let j = 0; j < 3; j++) y[j] += w * (c.x[n * 3 + j] + c.F[n * 9 + j * 3] * r[0] + c.F[n * 9 + j * 3 + 1] * r[1] + c.F[n * 9 + j * 3 + 2] * r[2]); }
    let V = 0; for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) { const k = q + j * NP + i; if (h[k] > COLGAJO * .6 && M.dentro[k]) { const f = (h[k] - COLGAJO * .6) * .6; h[k] -= f; V += f * area[k] * t2; } } if (V < 1e-7) return; p.version++;
    for (const B of c.sobre || []) { const b = B.caja; if (y[0] > b[0] && y[0] < b[3] && y[2] > b[2] && y[2] < b[5] && y[1] < b[4] + .2) { busca(B, ...y, .16); if (hallado.k >= 0 && this.enPostre(B, ...y, V, 2)) return; } }
    const m = this.m.mesa; if (y[1] - altura(y[0] - m.x, y[2] - m.z) - m.y < .12) this.charco(y[0], y[2], V, 1.6); else { this.gota(y[0], y[1] - .02, y[2], V, [...c.vc]); const u = this.gotas.at(-1); if (u) u.de = c; }
  }
  // Lo que rebosa por el borde de un postre: al de abajo, al charco o, si no hay nada cerca, una gota
  reparte(c, p) {
    const t2 = c.tam ** 2; for (let k = 0; k < TRAMOS; k++) {
      const V = p.sale[k] * t2; if (V < 2e-5) continue; const [x, y, z, a, b] = this.borde(c, k), M = this.m.mesa, s = altura(x - M.x, z - M.z) + M.y, dx = x - c.x[0], dz = z - c.x[2], l = hypot(dx, dz) || 1, ox = x + dx / l * .05, oz = z + dz / l * .05;
      if (y - s < .09) { this.charco(ox, oz, V, 1.2); p.sale[k] = 0; continue; }
      let ido = false; if (c.apoyado) for (const B of c.sobre || []) { const q = B.caja; if (ox < q[0] || ox > q[3] || oz < q[2] || oz > q[5] || y > q[4] + .2) continue; busca(B, ox, y, oz, .16); if (hallado.k >= 0 && this.enPostre(B, ox, y, oz, V, 1.3)) { ido = true; break; } } if (ido) { p.sale[k] = 0; continue; }
      if (V > .0011 * (1 + .6 * sin(k * 5.1))) { this.gota(x, y - .02, z, V, [(c.v[a] + c.v[b]) / 2, (c.v[a + 1] + c.v[b + 1]) / 2, (c.v[a + 2] + c.v[b + 2]) / 2]); this.gotas.at(-1).de = c; p.sale[k] = 0; }
    }
  }
  // El charco: se nivela sobre el plato, lo aparta quien se pone encima y lo que cae en el mantel se lo bebe la tela
  extiende(dt) {
    const { h, suelo, pisa, fx, fz, mancha, dx } = this, n = NC * NC, K = 26 * dt / dx / dx, M = this.m.mesa; pisa.fill(0); fx.fill(0); fz.fill(0); let mov = 0;
    for (const B of this.m.cuerpos) { if (!B.enMesa || abs(B.eje()[1]) < .8) continue; const b = B.eje()[1] > 0 ? 0 : (6 - 1) * POR, cx = B.x[b * 3] - M.x, cz = B.x[b * 3 + 2] - M.z; let R = 0; for (let i = 7; i < 19; i++) R += hypot(B.x[(b + i) * 3] - M.x - cx, B.x[(b + i) * 3 + 2] - M.z - cz) / 12; R -= dx * .3; const i0 = max(1, (cx - R + LADO) / dx | 0), i1 = min(NC - 2, (cx + R + LADO) / dx | 0), j0 = max(1, (cz - R + LADO) / dx | 0), j1 = min(NC - 2, (cz + R + LADO) / dx | 0);
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const x = (i + .5) * dx - LADO - cx, z = (j + .5) * dx - LADO - cz, r = hypot(x, z); if (r > R) continue; const q = j * NC + i; pisa[q] = 1; if (h[q] > 1e-6) { const s = abs(x) > abs(z) ? (x > 0 ? 1 : -1) : (z > 0 ? NC : -NC), f = h[q] * .5; h[q] -= f; h[q + s] += f; mov += f; } } }
    for (let j = 1, q = NC + 1; j < NC - 1; j++, q += 2) for (let i = 1; i < NC - 1; i++, q++) {
      const a = h[q], b = h[q + 1], d = h[q + NC]; if (a < 1e-5 && b < 1e-5 && d < 1e-5 || pisa[q]) continue; const e = suelo[q] + a;
      if (!pisa[q + 1]) { const s = e - suelo[q + 1] - b, m = (s > 0 ? a : b) - .004; if (m > 0 && !((s > 0 ? b : a) < .002 && m < .014)) { const f = lim(K * m * m * s * G * .1, -m * .22, m * .22); fx[q] = f; mov += abs(f); } }
      if (!pisa[q + NC]) { const s = e - suelo[q + NC] - d, m = (s > 0 ? a : d) - .004; if (m > 0 && !((s > 0 ? d : a) < .002 && m < .014)) { const f = lim(K * m * m * s * G * .1, -m * .22, m * .22); fz[q] = f; mov += abs(f); } }
    }
    const be = 1 - exp(-dt * 1.1); for (let q = NC; q < n - NC; q++) { const a = fx[q], b = fz[q]; if (a) { h[q] -= a; h[q + 1] += a; } if (b) { h[q] -= b; h[q + NC] += b; } if (h[q] > 0 && suelo[q] == 0) { const f = h[q] * be; h[q] -= f; mancha[q] += f; mov += f; } }
    this.version++; this.quieto = mov < 4e-4 ? this.quieto + dt : 0; if (this.quieto > 1) this.activo = false;
  }
  limpia(k) { for (let q = 0; q < this.h.length; q++) { this.h[q] *= k; this.mancha[q] *= k; } this.version++; }
}
