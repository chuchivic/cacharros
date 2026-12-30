// El motor del pelo: mechones guía con peso, rigidez, choque contra el cuerpo y agua. No sabe nada de la pantalla.
// Cada mechón es una cadena de K nudos que nace en la piel. Explicado en ../README.md, «La física».
const { min, max, sqrt, hypot, ceil, exp } = Math, lim = (v, a, b) => v < a ? a : v > b ? b : v;
export const K = 8, GRAV = 19.6; // la unidad es medio metro

export class Pelo {
  // bulto: ver bulto.js. guias: [{ p, n, cae, L, g, mulle }] en reposo; «cae» es hacia dónde se peina solo y «mulle», cuánto se puede ahuecar
  constructor(bulto, guias) {
    const n = this.n = guias.length, b = this.b = bulto, F = k => new Float32Array(n * k);
    this.P0 = F(3); this.N0 = F(3); this.T0 = F(3); this.L = F(1); this.R = F(3); this.Rv = F(3); this.N = F(3); this.Nv = F(3); this.T = F(3); this.Tv = F(3); this.H = new Uint8Array(n * 4); this.W = F(4);
    this.X = F(3 * K); this.V = F(3 * K); this.Va = F(3 * K); this.A = F(3 * K); this.agua = F(K); this.gota = F(1); this.mojado = F(1); this.barro = F(1); this.blando = F(1); this.hueco = F(1); this.sucia = F(1); this.margen = F(1); this.mulle = F(1);
    this.vec = new Int8Array(n * 4).fill(-1); this.vk = F(4); this.abajo = new Int32Array(n).fill(-1); this.grupo = new Uint8Array(n); this.puede = new Int32Array(n); this.turno = 0;
    guias.forEach((q, g) => { this.P0.set(q.p, g * 3); this.N0.set(q.n, g * 3); this.T0.set(tangente(q.cae, q.n), g * 3); this.L[g] = q.L; this.mulle[g] = q.mulle ?? 1; this.grupo[g] = q.g; this.margen[g] = .012 + .03 * (g * .618 % 1); const w = b.pesos(...q.p, q.g); this.H.set(w.h, g * 4); this.W.set(w.w, g * 4); this.puede[g] = b.puede(...q.p, q.g); });
    // el agua que gotea baja al mechón de debajo: a cada uno le toca uno fijo
    for (let g = 0; g < n; g++) { let m = -1, mejor = 1e9; for (let o = 0; o < n; o++) { const dy = this.P0[g * 3 + 1] - this.P0[o * 3 + 1]; if (dy < .05 || dy > .4) continue; const d = hypot(this.P0[g * 3] - this.P0[o * 3], this.P0[g * 3 + 2] - this.P0[o * 3 + 2]) * 1.6 + dy; if (d < mejor && d < .5) { mejor = d; m = o; } } this.abajo[g] = m; }
    this.salen = []; this.entra = 0; this.sale = 0; this.seca = 0; this.dedo = null; this.viento = [0, 0, 0]; this.dx = new Float32Array(K * 3 + 3); this.largo = 1; this.ritmo = 120; // pasos por segundo; en la sacudida hacen falta 230
    this.sigue(); this.Rv.set(this.R); this.Nv.set(this.N); this.Tv.set(this.T); this.estira(); this.elige(0, 1); for (let i = 0; i < 12; i++) this.paso(1 / 60); this.V.fill(0);
  }
  // Las raíces siguen a los huesos
  sigue() {
    const { M } = this.b, { H, W, P0, N0, T0 } = this; this.Rv.set(this.R); this.Nv.set(this.N); this.Tv.set(this.T); const m = new Float32Array(12);
    for (let g = 0; g < this.n; g++) {
      m.fill(0); for (let k = 0; k < 4; k++) { const w = W[g * 4 + k]; if (w > 0) for (let f = 0, h = H[g * 4 + k] * 12; f < 12; f++) m[f] += M[h + f] * w; }
      const o = g * 3; for (let f = 0; f < 3; f++) { const a = m[f * 4], b = m[f * 4 + 1], c = m[f * 4 + 2]; this.R[o + f] = a * P0[o] + b * P0[o + 1] + c * P0[o + 2] + m[f * 4 + 3]; this.N[o + f] = a * N0[o] + b * N0[o + 1] + c * N0[o + 2]; this.T[o + f] = a * T0[o] + b * T0[o + 1] + c * T0[o + 2]; } unidad(this.N, o); unidad(this.T, o);
    }
  }
  estira() { for (let g = 0; g < this.n; g++) for (let i = 0; i < K; i++) for (let f = 0; f < 3; f++) this.X[(g * K + i) * 3 + f] = this.R[g * 3 + f] + this.N[g * 3 + f] * this.L[g] * i / (K - 1); this.V.fill(0); }
  // Un cuadro: antes hay que haber puesto las matrices en b.M y llamado a b.pon()
  paso(dt) {
    if (!(dt > 0)) return; const n = max(1, ceil(dt * this.ritmo - .01)), h = dt / n; this.sigue(); this.Va.set(this.V); this.elige(this.turno ^= 1, 2);
    for (let s = 1; s <= n; s++) { this.b.entre(s / n); this.dinamica(h, s / n, 1 / dt); } this.riega(dt);
  }
  // Las cuatro cápsulas que cada mechón tiene más a mano ahora, las de su grupo primero. La mitad de los mechones cada vez
  elige(de, salto) {
    const { X, vec, vk, puede, grupo } = this, { C, caps, n: N } = this.b, D = [0, 0, 0, 0], Q = [0, 0, 0, 0];
    for (let g = de; g < this.n; g += salto) {
      let n = 0; const o = g * K * 3, x1 = X[o + 6], y1 = X[o + 7], z1 = X[o + 8], x2 = X[o + 18], y2 = X[o + 19], z2 = X[o + 20];
      for (let c = 0; c < N; c++) { if (!(puede[g] >> c & 1)) continue; const k = c * 9, bx = C[k + 3], by = C[k + 4], bz = C[k + 5], ib = C[k + 8]; let px = x1 - C[k], py = y1 - C[k + 1], pz = z1 - C[k + 2], t = (px * bx + py * by + pz * bz) * ib; t = t < 0 ? 0 : t > 1 ? 1 : t; px -= bx * t; py -= by * t; pz -= bz * t; const d1 = sqrt(px * px + py * py + pz * pz) - C[k + 6] - C[k + 7] * t; px = x2 - C[k]; py = y2 - C[k + 1]; pz = z2 - C[k + 2]; t = (px * bx + py * by + pz * bz) * ib; t = t < 0 ? 0 : t > 1 ? 1 : t; px -= bx * t; py -= by * t; pz -= bz * t; const d2 = sqrt(px * px + py * py + pz * pz) - C[k + 6] - C[k + 7] * t, d = d1 < d2 ? d1 : d2; if (d > .3 || n == 4 && d >= D[3]) continue; let i = n < 4 ? n++ : 3; while (i && D[i - 1] > d) { D[i] = D[i - 1]; Q[i] = Q[i - 1]; i--; } D[i] = d; Q[i] = c; }
      let k = g * 4; const G = grupo[g]; for (let i = 0; i < n; i++) if (caps[Q[i]].g == G) { vec[k] = Q[i]; vk[k++] = this.b.k; } for (let i = 0; i < n; i++) if (caps[Q[i]].g != G) { vec[k] = Q[i]; vk[k++] = 1e-5; } while (k < g * 4 + 4) vec[k++] = -1;
    }
  }
  dinamica(h, u, id) {
    const { X, V, R, Rv, N, Nv, T, Tv, L, agua, vec, vk, hueco, mojado, mulle, dx } = this, C = this.b.C, D = this.dedo, gh = GRAV * h * h, [vx, vy, vz] = this.viento;
    for (let g = 0; g < this.n; g++) {
      const r = g * 3, o = g * K * 3, w = mojado[g], q = hueco[g] * (1 - w) * mulle[g], l = L[g] * (1 + (this.largo - 1) * mulle[g]) * (1 + .8 * q) * (1 - .06 * w) / (K - 1), mg = this.margen[g];
      let nx = Nv[r] + (N[r] - Nv[r]) * u, ny = Nv[r + 1] + (N[r + 1] - Nv[r + 1]) * u, nz = Nv[r + 2] + (N[r + 2] - Nv[r + 2]) * u; const tx = Tv[r] + (T[r] - Tv[r]) * u, ty = Tv[r + 1] + (T[r + 1] - Tv[r + 1]) * u, tz = Tv[r + 2] + (T[r + 2] - Tv[r + 2]) * u;
      let px = X[o] = Rv[r] + (R[r] - Rv[r]) * u, py = X[o + 1] = Rv[r + 1] + (R[r + 1] - Rv[r + 1]) * u, pz = X[o + 2] = Rv[r + 2] + (R[r + 2] - Rv[r + 2]) * u; V[o] = (R[r] - Rv[r]) * id; V[o + 1] = (R[r + 1] - Rv[r + 1]) * id; V[o + 2] = (R[r + 2] - Rv[r + 2]) * id; const pega = 1 - exp(-h * (12 + 16 * w)); // cada nudo se frena con el de antes: sin eso, la cadena entera resuena
      const alza = .66 + .34 * q - .56 * w, rig = 1700 * (1 + 1.2 * q) * (1 - .62 * w);
      for (let i = 1; i < K; i++) {
        const k = o + i * 3; V[k] += (V[k - 3] - V[k]) * pega; V[k + 1] += (V[k - 2] - V[k + 1]) * pega; V[k + 2] += (V[k - 1] - V[k + 2]) * pega; const s = i / (K - 1), m = 1 + 2.6 * agua[g * K + i], roza = exp(-h * (3.2 / m + 1.5 + 3.5 * w)), e = max(.04, alza * (1 - (.5 - .42 * q) * s)); let ex = nx * e + tx * (1 - e), ey = ny * e + ty * (1 - e), ez = nz * e + tz * (1 - e); const el = l / sqrt(ex * ex + ey * ey + ez * ez);
        const ka = rig * (1 - .8 * s) * h * h / m, z = 1 / (1 + ka), x0 = X[k], y0 = X[k + 1], z0 = X[k + 2]; // el muelle, implícito: por rígido que sea no estalla
        let x = (x0 + V[k] * h * roza + vx * h * h / m + ka * (px + ex * el)) * z, y = (y0 + V[k + 1] * h * roza - gh + vy * h * h / m + ka * (py + ey * el)) * z, w3 = (z0 + V[k + 2] * h * roza + vz * h * h / m + ka * (pz + ez * el)) * z;
        if (D) { // el dedo aparta el pelo y se lo lleva
          const ax = x - D.x, ay = y - D.y, az = w3 - D.z, d2 = ax * ax + ay * ay + az * az; if (d2 < D.r * D.r) { const d = sqrt(d2) || 1e-6, f = 1 - d / D.r, j = min(1, f * 2) * .8 * h; x += D.vx * j; y += D.vy * j; w3 += D.vz * j; } }
        const lx = x, ly = y, lz = w3; let ax = x - px, ay = y - py, az = w3 - pz, d = l / (sqrt(ax * ax + ay * ay + az * az) || 1e-6); x = px + ax * d; y = py + ay * d; w3 = pz + az * d; // no se estira
        if (d < 1) { dx[i * 3] = x - lx; dx[i * 3 + 1] = y - ly; dx[i * 3 + 2] = w3 - lz; } else dx[i * 3] = dx[i * 3 + 1] = dx[i * 3 + 2] = 0;
        let S = 1e9, cx = 0, cy = 1, cz = 0; for (let v = g * 4, fin = v + 4; v < fin; v++) { // contra las cápsulas de su zona, fundidas como la piel
          const c = vec[v] * 9; if (c < 0) break; const qx = x - C[c], qy = y - C[c + 1], qz = w3 - C[c + 2]; let t = (qx * C[c + 3] + qy * C[c + 4] + qz * C[c + 5]) * C[c + 8]; t = t < 0 ? 0 : t > 1 ? 1 : t; const jx = qx - C[c + 3] * t, jy = qy - C[c + 4] * t, jz = qz - C[c + 5] * t, jl = sqrt(jx * jx + jy * jy + jz * jz) || 1e-6, jd = jl - C[c + 6] - C[c + 7] * t;
          if (S > 1e8) { S = jd; cx = jx / jl; cy = jy / jl; cz = jz / jl; } else { let H = .5 + .5 * (S - jd) / vk[v]; H = H < 0 ? 0 : H > 1 ? 1 : H; cx += (jx / jl - cx) * H; cy += (jy / jl - cy) * H; cz += (jz / jl - cz) * H; S += (jd - S) * H - vk[v] * H * (1 - H); } }
        const hondo = min(mg * s * 2, mg) - S; let choca = 0; if (hondo > 0) { const cl = hondo / (sqrt(cx * cx + cy * cy + cz * cz) || 1); x += cx * cl; y += cy * cl; w3 += cz * cl; choca = 1; } if (y < .012) y = .012; // el suelo
        const ih = 1 / h; V[k] = (x - x0) * ih; V[k + 1] = (y - y0) * ih; V[k + 2] = (w3 - z0) * ih; if (choca) { V[k] *= .9; V[k + 1] *= .9; V[k + 2] *= .9; }
        X[k] = x; X[k + 1] = y; X[k + 2] = w3; px = x; py = y; pz = w3;
      }
      const fin = o + (K - 1) * 3, v2 = (V[fin] ** 2 + V[fin + 1] ** 2 + V[fin + 2] ** 2) / 9; if (v2 > 1) for (let i = 1, c = .85 * min(1, v2 - 1) / h; i < K - 1; i++) { const k = o + i * 3, j = i * 3 + 3; V[k] -= dx[j] * c; V[k + 1] -= dx[j + 1] * c; V[k + 2] -= dx[j + 2] * c; } // lo que tira el nudo de abajo, para que no gane energía. En reposo no hace falta, y ahí hacía temblar
    }
  }
  // El agua: baja por el mechón y se suelta de la punta. Todo sale de la aceleración que nota cada nudo, sea el peso o el giro
  riega(dt) {
    const { X, V, Va, A, agua, gota, n, mojado, barro, blando, sucia } = this, f = 1 - exp(-dt / .012), id = 1 / dt; this.salen.length = 0; let evap = .004 * dt;
    for (let g = 0; g < n; g++) {
      let suma = 0; const lleva = gota[g] > 0;
      for (let i = K - 1; i >= 0; i--) {
        const k = (g * K + i) * 3, a = g * K + i; if (i) { A[k] += (-(V[k] - Va[k]) * id - A[k]) * f; A[k + 1] += (-(V[k + 1] - Va[k + 1]) * id - A[k + 1]) * f; A[k + 2] += (-(V[k + 2] - Va[k + 2]) * id - A[k + 2]) * f; }
        let w = agua[a]; if (w <= 0) continue; const j = i < K - 1 ? k : k - 3; let dx = X[j + 3] - X[j], dy = X[j + 4] - X[j + 1], dz = X[j + 5] - X[j + 2]; const l = sqrt(dx * dx + dy * dy + dz * dz) || 1, q = i ? k : k + 3, ax = A[q], ay = A[q + 1] - GRAV, az = A[q + 2], fuerza = sqrt(ax * ax + ay * ay + az * az) / GRAV, tira = (ax * dx + ay * dy + az * dz) / l / GRAV;
        const queda = .5 / (1 + .4 * max(0, fuerza - 1)), libre = w - queda; // lo que aguanta pegado: cuanta más fuerza, menos
        if (libre > 0 && tira > 0) { const s = libre * min(.7, tira * 5 * dt); w -= s; if (i < K - 1) agua[a + 1] += s; else gota[g] += s; } const e = min(w, evap); w -= e; this.seca += e; agua[a] = w; suma += w;
        if (i == K - 1) { const cabe = max(.16, .55 / max(1, fuerza)); if (gota[g] > cabe) this.suelta(g, k, fuerza); } // una gota colgada aguanta menos cuanto más tira (ley de Tate)
      }
      const w = min(1, suma / K * 1.25); mojado[g] += (w - mojado[g]) * min(1, dt * 9); if (barro[g] > 0) blando[g] = min(1, blando[g] + w * dt * 1.5);
    }
  }
  suelta(g, k, fuerza) {
    const { X, V, gota } = this, m = gota[g], o = this.abajo[g]; gota[g] = 0; if (fuerza < 2 && o >= 0 && this.mojado[o] < .9) { for (let i = 1; i < K; i++) this.agua[o * K + i] += m / (K - 1); return; } // sin sacudida, casi todo resbala al mechón de debajo
    this.sale += m; this.salen.push({ x: X[k], y: X[k + 1], z: X[k + 2], vx: V[k], vy: V[k + 1], vz: V[k + 2], m, barro: this.barro[g] * this.blando[g], fuerza }); if (this.barro[g] > 0 && fuerza > 4) this.barro[g] = max(0, this.barro[g] - this.blando[g] * m * .035);
  }
  total() { let s = 0; for (const v of this.agua) s += v; for (const v of this.gota) s += v; return s; }
  // Cae agua en un sitio: la que coge el pelo se queda y empuja; devuelve la que ha rebotado
  moja(x, y, z, r, m, vx = 0, vy = 0, vz = 0) {
    const { R, X, agua } = this, l = []; let S = 0; for (let g = 0; g < this.n; g++) { const o = g * 3, k = (g * K + 4) * 3, d = min((R[o] - x) ** 2 + (R[o + 1] - y) ** 2 + (R[o + 2] - z) ** 2, (X[k] - x) ** 2 + (X[k + 1] - y) ** 2 + (X[k + 2] - z) ** 2); if (d < r * r) { const w = 1 - sqrt(d) / r; l.push(g, w); S += w; } }
    let coge = 0; for (let q = 0; q < l.length; q += 2) { const g = l[q], w = l[q + 1] / S, por = m * w / K; for (let i = 0; i < K; i++) { const e = min(por, max(0, 1.15 - agua[g * K + i])); agua[g * K + i] += e; coge += e; if (!i && this.barro[g] > 0) this.barro[g] = max(0, this.barro[g] - this.blando[g] * por * .12); /* el chorro también aclara */ if (i) { const k = (g * K + i) * 3, f = l[q + 1] * .16 * i / K; V3(this.V, k, vx * f, vy * f, vz * f); } } } this.entra += coge; return m - coge;
  }
  // El dedo frota: peina, se lleva el barro blando, escurre y, si ya está casi seco, ahueca. Devuelve lo que ha pasado
  frota(x, y, z, r, vx, vy, vz, dt) {
    const v = hypot(vx, vy, vz), s = { barro: 0, duro: 0, agua: 0, n: 0, moj: 0 }; if (v < .05) return s; const { R, X, agua, barro, blando, hueco, T0, N0, H, W } = this, M = this.b.M, fza = min(1, v / 5);
    for (let g = 0; g < this.n; g++) {
      const o = g * 3, k = (g * K + 4) * 3, d = sqrt(min((R[o] - x) ** 2 + (R[o + 1] - y) ** 2 + (R[o + 2] - z) ** 2, (X[k] - x) ** 2 + (X[k + 1] - y) ** 2 + (X[k + 2] - z) ** 2)); if (d > r) continue; const w = min(1, (1 - d / r) * 1.8) * fza; s.n++; s.moj += this.mojado[g];
      const h = H[g * 4] * 12, a = min(1, w * dt * 9), c = [0, 1, 2].map(f => (M[h + f] * vx + M[h + 4 + f] * vy + M[h + 8 + f] * vz) / v), n = [N0[o], N0[o + 1], N0[o + 2]], t = tangente(c, n); for (let f = 0; f < 3; f++) T0[o + f] += (t[f] - T0[o + f]) * a; const t2 = tangente([T0[o], T0[o + 1], T0[o + 2]], n); T0.set(t2, o);
      if (barro[g] > 0) { const q = min(barro[g], w * dt * (.04 + 5 * blando[g] ** 1.5)); barro[g] -= q; s.barro += q; if (barro[g] < .03) barro[g] = 0; if (blando[g] < .3) s.duro += w; }
      const lim = barro[g] > .15 ? .5 : .05; let sac = 0; for (let i = 0; i < K; i++) { const q = max(0, agua[g * K + i] - lim) * min(.6, w * dt * 2.6); agua[g * K + i] -= q; sac += q; } this.gota[g] += sac; s.agua += sac;
      if (this.mojado[g] < .3 && barro[g] < .2) hueco[g] = min(1, hueco[g] + w * dt * 1.3 * (1 - this.mojado[g] * 3));
    } return s;
  }
  // Lo más metido que está un nudo en la piel de su trozo (negativo: ninguno la toca). Para las pruebas
  hondura() { let m = -1e9; for (let g = 0; g < this.n; g++) for (let i = 1; i < K; i++) { const k = (g * K + i) * 3, d = -this.b.dist(this.X[k], this.X[k + 1], this.X[k + 2], this.grupo[g]); if (d > m) { m = d; this.peor = [g, i]; } } return m; }
}
const unidad = (a, o) => { const l = hypot(a[o], a[o + 1], a[o + 2]) || 1; a[o] /= l; a[o + 1] /= l; a[o + 2] /= l; }, V3 = (a, k, x, y, z) => { a[k] += x; a[k + 1] += y; a[k + 2] += z; };
function tangente(v, n) { const d = v[0] * n[0] + v[1] * n[1] + v[2] * n[2]; let t = [v[0] - n[0] * d, v[1] - n[1] * d, v[2] - n[2] * d], l = hypot(...t); if (l < .08) { t = Math.abs(n[1]) < .9 ? [n[1] * n[0], n[1] * n[1] - 1, n[1] * n[2]] : [1 - n[0] * n[0], -n[0] * n[1], -n[0] * n[2]]; l = hypot(...t) || 1; } return t.map(a => a / l); }
