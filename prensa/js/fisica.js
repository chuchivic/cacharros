// La física: una cáscara cerrada de triángulos entre dos planchas. No sabe nada de la pantalla. Cómo funciona, en el README.
// Una lata mide 2,3 de alto. Se resuelve por posiciones (XPBD), con muchos pasos pequeños.
export const G = 26, PASOS = 10, MESA = -.62, YUNQUE = { x: 2.15, z: 1.55 }, PLANCHA = { x: 1.9, z: 1.4 };
const { min, max, abs, hypot, sqrt } = Math;

export class Cuerpo {
  // forma: { x: posiciones, tri, col? }   m: cómo es por dentro (ver VERSIONES, en cosas.js)
  constructor(forma, m) {
    this.m = m; this.tri = forma.tri; this.col = forma.col; const n = this.n = forma.x.length / 3;
    this.x = Float64Array.from(forma.x); this.p = Float64Array.from(forma.x); this.v = new Float64Array(n * 3); this.g = new Float64Array(n * 3);
    const { ar, do: dob } = aristas(this.tri); this.ar = ar; this.dob = dob; this.L = largos(this.x, ar); this.D = largos(this.x, dob); this.D0 = this.D.slice();
    this.c = [0, 0, 0]; this.q = [0, 0, 0, 1]; this.R = [1, 0, 0, 0, 1, 0, 0, 0, 1]; this.centro(); this.r = new Float64Array(n * 3); for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) this.r[i * 3 + k] = this.x[i * 3 + k] - this.c[k];
    this.V0 = this.V = this.volumen(); this.aire = this.V0 * (m.hincha || 1); this.alto0 = this.alto(); this.fuerza = 0; this.flujo = 0; this.arruga = 0; this.dano = 0; this.roto = false; this.sale = 0; this.presion = 0; this.toca = false; this.suelo = false; this.w = 0; this.tw = 0;
  }
  alto() { let a = -1e9, b = 1e9; for (let i = 1; i < this.x.length; i += 3) { a = max(a, this.x[i]); b = min(b, this.x[i]); } return a - b; }
  cima() { let a = -1e9; for (let i = 1; i < this.x.length; i += 3) a = max(a, this.x[i]); return a; }
  centro() { const { x, c, n } = this; c[0] = c[1] = c[2] = 0; for (let i = 0; i < n * 3; i += 3) { c[0] += x[i]; c[1] += x[i + 1]; c[2] += x[i + 2]; } c[0] /= n; c[1] /= n; c[2] /= n; }
  mueve(dx, dy, dz) { for (let i = 0; i < this.n * 3; i += 3) { this.x[i] += dx; this.x[i + 1] += dy; this.x[i + 2] += dz; } this.p.set(this.x); }
  volumen() {
    const { x, g, tri } = this; g.fill(0); let V = 0;
    for (let t = 0; t < tri.length; t += 3) {
      const a = tri[t] * 3, b = tri[t + 1] * 3, c = tri[t + 2] * 3, ax = x[a], ay = x[a + 1], az = x[a + 2], bx = x[b], by = x[b + 1], bz = x[b + 2], cx = x[c], cy = x[c + 1], cz = x[c + 2];
      const nx = by * cz - bz * cy, ny = bz * cx - bx * cz, nz = bx * cy - by * cx; V += (ax * nx + ay * ny + az * nz) / 6; g[a] += nx / 6; g[a + 1] += ny / 6; g[a + 2] += nz / 6;
      g[b] += (cy * az - cz * ay) / 6; g[b + 1] += (cz * ax - cx * az) / 6; g[b + 2] += (cx * ay - cy * ax) / 6; g[c] += (ay * bz - az * by) / 6; g[c + 1] += (az * bx - ax * bz) / 6; g[c + 2] += (ax * by - ay * bx) / 6;
    } return V;
  }
  // plancha: { y, vy } la prensa; barre: x por la que va el cepillo, o null
  // En cuadros largos da más pasos, no más grandes: con pasos grandes la lata vacía se arrugaba sola al caer
  paso(dt, plancha, barre) {
    // la chapa fina no para de temblar y se arruga sola: quieta un momento, se duerme hasta que algo la toca
    if (this.m.chapa) { if (!this.suelo || this.toca || this.sale || barre != null || plancha.y < this.cima() + .15) this.vela = .7; else if ((this.vela -= dt) < 0) { this.v.fill(0); this.toca = false; const k = 1 - min(1, dt * 18); this.fuerza *= k; this.flujo *= k; this.arruga *= k; return; } }
    const S = max(PASOS, Math.ceil(dt * 60 * PASOS - .5));
    const { x, p, v, m, n, ar, L, dob, D, g, r, c, R } = this, h = dt / S, h2 = h * h, N = n * 3, roce = this.w ? .03 : m.roce ?? .6, freno = Math.exp(-(m.freno ?? 1) * h); let F = 0, plast = 0, sopla = 0; this.toca = false; this.suelo = false;
    for (let s = 0; s < S; s++) {
      const Y = plancha.y + plancha.vy * h * (s + 1);
      for (let i = 0; i < N; i += 3) { v[i + 1] -= G * h; p[i] = x[i]; p[i + 1] = x[i + 1]; p[i + 2] = x[i + 2]; x[i] += v[i] * h; x[i + 1] += v[i + 1] * h; x[i + 2] += v[i + 2] * h; }
      // la piel: largos de las aristas y de lo que hay a cada lado de ellas (doblarse)
      tira(x, ar, L, (m.estira ?? 1e-7) / h2, 0, 0); plast += tira(x, dob, D, (m.dobla ?? 1e-5) / h2, m.cede || 0, m.aguanta || 0);
      // lo de dentro: agua (no cabe en menos sitio) o aire (se aprieta, y puede escaparse por el pito)
      if (m.dentro && !this.vacio) {
        const V = this.V = this.volumen(); let S = 0; for (let i = 0; i < N; i++) S += g[i] * g[i]; const al = m.dentro == 'aire' ? max(.08, V / this.V0) ** 1.4 / (m.duro || 1) : m.cabe || 1e-6, C = V - this.aire, l = -C / (S + al / h2); this.presion = l / h2;
        if (this.sale && C > 0) this.vacio = this.aire < this.V0 * .3; else for (let i = 0; i < N; i++) x[i] += l * g[i];
        if (m.pito) { const q = C / this.V0 * m.pito * h; this.aire += q * this.V0; sopla += q; } if (this.sale) this.aire = max(0, this.aire - this.V0 * this.sale * h);
      } else if (s == 0) this.V = this.volumen();
      // la memoria de la forma: tira hacia la de reposo, girada como esté; la plastilina la va olvidando
      this.centro(); this.gira(); const k = m.forma * h2 / (1 + m.forma * h2), ol = 1 - Math.exp(-(m.olvida || 0) * h), lim = m.aguantaForma || 0;
      for (let i = 0; i < N; i += 3) {
        const a = r[i], b = r[i + 1], d = r[i + 2], gx = R[0] * a + R[1] * b + R[2] * d + c[0] - x[i], gy = R[3] * a + R[4] * b + R[5] * d + c[1] - x[i + 1], gz = R[6] * a + R[7] * b + R[8] * d + c[2] - x[i + 2];
        x[i] += gx * k; x[i + 1] += gy * k; x[i + 2] += gz * k;
        if (ol && gx * gx + gy * gy + gz * gz > lim * lim) { r[i] -= (R[0] * gx + R[3] * gy + R[6] * gz) * ol; r[i + 1] -= (R[1] * gx + R[4] * gy + R[7] * gz) * ol; r[i + 2] -= (R[2] * gx + R[5] * gy + R[8] * gz) * ol; }
      }
      if (m.olvida && s == 0) for (let e = 0, i = 0; e < ar.length; e += 2, i++) { const a = ar[e] * 3, b = ar[e + 1] * 3, l = hypot(x[a] - x[b], x[a + 1] - x[b + 1], x[a + 2] - x[b + 2]); if (abs(l - L[i]) > L[i] * .04) L[i] += (l - L[i]) * min(1, m.olvida * dt); }
      if (this.col) for (const C of this.col) for (let i = 1; i < C.length; i++) { const a = C[i - 1] * 3 + 1, b = C[i] * 3 + 1, d = m.chapa - (x[b] - x[a]); if (d > 0) { x[a] -= d / 2; x[b] += d / 2; } } // la chapa no se atraviesa: en cada columna, cada anillo va encima del anterior
      for (let i = 0; i < N; i += 3) {
        const dentro = abs(x[i]) < YUNQUE.x && abs(x[i + 2]) < YUNQUE.z, piso = dentro ? 0 : MESA; let pega = false;
        if (x[i + 1] > Y && abs(x[i]) < PLANCHA.x && abs(x[i + 2]) < PLANCHA.z && p[i + 1] < Y + .5) { F += x[i + 1] - Y; x[i + 1] = Y; pega = true; this.toca = true; }
        if (x[i + 1] < piso) { if (piso - x[i + 1] < .4 || !dentro) { x[i + 1] = piso; pega = true; this.suelo = true; } else x[i] = Math.sign(x[i]) * YUNQUE.x; }
        if (pega) { x[i] -= (x[i] - p[i]) * roce; x[i + 2] -= (x[i + 2] - p[i + 2]) * roce; } if (barre != null && x[i] < barre) x[i] = barre;
      }
      for (let i = 0; i < N; i++) v[i] = (x[i] - p[i]) / h * freno;
    }
    // al olvidar, el centro de la memoria se corre y tiraría de todo hacia un lado (o hacia arriba): se devuelve a su sitio
    if (m.olvida) { let a = 0, b = 0, d = 0; for (let i = 0; i < N; i += 3) { a += r[i]; b += r[i + 1]; d += r[i + 2]; } a /= n; b /= n; d /= n; for (let i = 0; i < N; i += 3) { r[i] -= a; r[i + 1] -= b; r[i + 2] -= d; } }
    // el tentetieso: suelto, el pato de goma se pone de pie y mira a donde miraba
    if (m.tieso && barre == null && !this.toca && this.suelo) { const R = this.R, k = m.tieso * dt, wx = -R[7] * k, wz = R[1] * k, wy = R[6] * k * .6; for (let i = 0; i < N; i += 3) { const a = x[i] - c[0], b = x[i + 1] - c[1], e = x[i + 2] - c[2]; v[i] += wy * e - wz * b; v[i + 1] += wz * a - wx * e; v[i + 2] += wx * b - wy * a; } }
    // el baile: tras un toque gira como una peonza hasta que se cansa; con líquido dentro, dando tumbos
    if (this.w) { this.w *= Math.exp(-m.baila * dt); this.tw += dt; if (abs(this.w) < .5 || this.toca || barre != null) this.w = 0; else { const w = this.w * (1 + m.tumbo * Math.sin(this.tw * 13)), b = m.tumbo * this.w * .22 * Math.sin(this.tw * 9), ax = R[0], az = R[6]; for (let i = 0; i < N; i += 3) { const a = x[i] - c[0], e = x[i + 2] - c[2]; v[i] = w * e; v[i + 1] += (a * ax + e * az) * b; v[i + 2] = -w * a; } } }
    if (m.centra && barre == null) for (let i = 0; i < N; i += 3) { v[i] -= c[0] * m.centra * dt; v[i + 2] -= c[2] * m.centra * dt; }
    this.fuerza += (F / S / h2 / n * m.peso - this.fuerza) * min(1, dt * 18); this.flujo += (sopla / dt - this.flujo) * min(1, dt * 40); this.arruga += (plast / dt / dob.length - this.arruga) * min(1, dt * 30); this.dano = min(1, this.dano + plast / dob.length * 40);
  }
  // Un golpecito en un punto: lo ligero sale dando botes, lo pesado ni se entera, y la plastilina se queda con el dedo marcado
  toque(P, d, f = 1) {
    this.vela = 1.2; const { x, v, m, n } = this; for (let i = 0; i < n * 3; i += 3) { const l = hypot(x[i] - P[0], x[i + 1] - P[1], x[i + 2] - P[2]), k = Math.exp(-l * l / .12), a = k * f * 9 / m.peso + f * .55 / m.peso; v[i] += d[0] * a; v[i + 1] += (d[1] * .3 + .25 / max(1, m.peso)) * a; v[i + 2] += d[2] * a; if (m.blanda) for (let j = 0; j < 3; j++) x[i + j] += d[j] * k * .13; }
    if (m.baila && !this.toca) { this.w = (P[2] * d[0] - (P[0] - this.c[0]) * d[2] < 0 ? -1 : 1) * 15; this.tw = 0; }
    if (m.blanda) { this.centro(); this.gira(); const { r, c, R } = this; for (let i = 0; i < n * 3; i += 3) { const a = x[i] - c[0], b = x[i + 1] - c[1], e = x[i + 2] - c[2]; for (let j = 0; j < 3; j++) r[i + j] = R[j] * a + R[3 + j] * b + R[6 + j] * e; } this.L = largos(x, this.ar); this.D = largos(x, this.dob); this.aire = this.volumen(); this.p.set(x); }
  }
  // Cuánto ha girado la forma: la rotación que mejor lleva r a x (Müller, 2016), partiendo de la del paso anterior
  gira() {
    const { x, r, c, n, q, R } = this; let a0 = 0, a1 = 0, a2 = 0, a3 = 0, a4 = 0, a5 = 0, a6 = 0, a7 = 0, a8 = 0;
    for (let i = 0; i < n * 3; i += 3) { const X = x[i] - c[0], Y = x[i + 1] - c[1], Z = x[i + 2] - c[2], a = r[i], b = r[i + 1], d = r[i + 2]; a0 += X * a; a1 += X * b; a2 += X * d; a3 += Y * a; a4 += Y * b; a5 += Y * d; a6 += Z * a; a7 += Z * b; a8 += Z * d; }
    for (let k = 0; k < 3; k++) {
      const wx = R[3] * a6 - R[6] * a3 + R[4] * a7 - R[7] * a4 + R[5] * a8 - R[8] * a5, wy = R[6] * a0 - R[0] * a6 + R[7] * a1 - R[1] * a7 + R[8] * a2 - R[2] * a8, wz = R[0] * a3 - R[3] * a0 + R[1] * a4 - R[4] * a1 + R[2] * a5 - R[5] * a2, e = 1 / (abs(R[0] * a0 + R[3] * a3 + R[6] * a6 + R[1] * a1 + R[4] * a4 + R[7] * a7 + R[2] * a2 + R[5] * a5 + R[8] * a8) + 1e-9);
      const ox = wx * e, oy = wy * e, oz = wz * e, w = hypot(ox, oy, oz); if (w < 1e-7) break; const s = Math.sin(w / 2) / w, x1 = ox * s, y1 = oy * s, z1 = oz * s, w1 = Math.cos(w / 2), [x2, y2, z2, w2] = q;
      let A = w1 * x2 + x1 * w2 + y1 * z2 - z1 * y2, B = w1 * y2 - x1 * z2 + y1 * w2 + z1 * x2, C = w1 * z2 + x1 * y2 - y1 * x2 + z1 * w2, W = w1 * w2 - x1 * x2 - y1 * y2 - z1 * z2; const l = 1 / hypot(A, B, C, W); q[0] = A *= l; q[1] = B *= l; q[2] = C *= l; q[3] = W *= l;
      R[0] = 1 - 2 * (B * B + C * C); R[1] = 2 * (A * B - C * W); R[2] = 2 * (A * C + B * W); R[3] = 2 * (A * B + C * W); R[4] = 1 - 2 * (A * A + C * C); R[5] = 2 * (B * C - A * W); R[6] = 2 * (A * C - B * W); R[7] = 2 * (B * C + A * W); R[8] = 1 - 2 * (A * A + B * B);
    }
  }
  // Dónde toca un rayo (origen y dirección), o null
  rayo(o, d) {
    const { x, tri } = this; let T = 1e9;
    for (let t = 0; t < tri.length; t += 3) { const a = tri[t] * 3, b = tri[t + 1] * 3, c = tri[t + 2] * 3, ux = x[b] - x[a], uy = x[b + 1] - x[a + 1], uz = x[b + 2] - x[a + 2], wx = x[c] - x[a], wy = x[c + 1] - x[a + 1], wz = x[c + 2] - x[a + 2], hx = d[1] * wz - d[2] * wy, hy = d[2] * wx - d[0] * wz, hz = d[0] * wy - d[1] * wx, e = ux * hx + uy * hy + uz * hz; if (abs(e) < 1e-9) continue; const f = 1 / e, sx = o[0] - x[a], sy = o[1] - x[a + 1], sz = o[2] - x[a + 2], u = f * (sx * hx + sy * hy + sz * hz); if (u < 0 || u > 1) continue; const qx = sy * uz - sz * uy, qy = sz * ux - sx * uz, qz = sx * uy - sy * ux, w = f * (d[0] * qx + d[1] * qy + d[2] * qz); if (w < 0 || u + w > 1) continue; const l = f * (wx * qx + wy * qy + wz * qz); if (l > 0 && l < T) T = l; }
    return T < 1e9 ? [o[0] + d[0] * T, o[1] + d[1] * T, o[2] + d[2] * T] : null;
  }
}
// Lleva cada pareja a su largo. Si cede, lo que pasa de aguanta se queda para siempre: así se arruga la chapa
function tira(x, ar, L, al, cede, aguanta) {
  let P = 0; for (let e = 0, i = 0; e < ar.length; e += 2, i++) { const a = ar[e] * 3, b = ar[e + 1] * 3, dx = x[a] - x[b], dy = x[a + 1] - x[b + 1], dz = x[a + 2] - x[b + 2], l = sqrt(dx * dx + dy * dy + dz * dz) || 1e-9, C = l - L[i], k = C / (2 + al) / l; x[a] -= dx * k; x[a + 1] -= dy * k; x[a + 2] -= dz * k; x[b] += dx * k; x[b + 1] += dy * k; x[b + 2] += dz * k; if (cede) { const s = abs(C) - aguanta * L[i]; if (s > 0) { const u = s * cede; L[i] += C > 0 ? u : -u; P += u; } } } return P;
}
const largos = (x, ar) => { const L = new Float64Array(ar.length / 2); for (let i = 0; i < L.length; i++) { const a = ar[i * 2] * 3, b = ar[i * 2 + 1] * 3; L[i] = hypot(x[a] - x[b], x[a + 1] - x[b + 1], x[a + 2] - x[b + 2]); } return L; };
export function aristas(tri) { const M = new Map, ar = [], dob = []; for (let t = 0; t < tri.length; t += 3) for (let k = 0; k < 3; k++) { const a = tri[t + k], b = tri[t + (k + 1) % 3], o = tri[t + (k + 2) % 3], c = a < b ? a * 65536 + b : b * 65536 + a, y = M.get(c); if (y == null) { M.set(c, o); ar.push(a, b); } else dob.push(y, o); } return { ar: Uint16Array.from(ar), do: Uint16Array.from(dob) }; }
