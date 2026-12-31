// El techo: la mano calcada desde arriba en una rejilla. Cada casilla sabe a qué altura le para la lluvia y a qué altura acaba por debajo.
// De aquí sale todo lo que hace la mano: qué gotas corta, dónde se está a cubierto, su sombra y lo que se seca. Sin gráficos: se prueba con Node.
export const X0 = -0.5, Z0 = -0.36, CASILLA = 0.004, NX = 250, NZ = 180, TOPE = 0.5; // m; TOPE: la altura que vale 255 en la textura

export class Techo {
  constructor() {
    const n = NX * NZ; this.alto = new Float32Array(n); this.bajo = new Float32Array(n).fill(9); this.de = new Uint8Array(n); // de quién es: la mano 0 o la 1
    this.tex = new Uint8Array(n * 2); // sombra y altura, para los sombreadores
    this.sucio = null; this.cambia = false;
  }
  limpia() {
    const s = this.sucio; if (!s) return; this.cambia = true;
    for (let k = s[2]; k <= s[3]; k++) { const a = k * NX + s[0], b = k * NX + s[1] + 1; this.alto.fill(0, a, b); this.bajo.fill(9, a, b); this.tex.fill(0, a * 2, b * 2); } this.sucio = null;
  }
  /** Un hueso con su grosor, de a a b. difumina: cuánto se ablanda el borde de la sombra. */
  capsula(ax, ay, az, ra, bx, by, bz, rb, de = 0, difumina = 0.006, fuerza = 1) {
    const m = Math.max(ra, rb) + difumina, i0 = Math.max(1, Math.floor((Math.min(ax, bx) - m - X0) / CASILLA)), i1 = Math.min(NX - 2, Math.ceil((Math.max(ax, bx) + m - X0) / CASILLA)), k0 = Math.max(1, Math.floor((Math.min(az, bz) - m - Z0) / CASILLA)), k1 = Math.min(NZ - 2, Math.ceil((Math.max(az, bz) + m - Z0) / CASILLA)); if (i0 > i1 || k0 > k1) return;
    const s = this.sucio; if (s) { s[0] = Math.min(s[0], i0); s[1] = Math.max(s[1], i1); s[2] = Math.min(s[2], k0); s[3] = Math.max(s[3], k1); } else this.sucio = [i0, i1, k0, k1]; this.cambia = true;
    const dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz || 1e-9, { alto, bajo, tex } = this;
    for (let k = k0; k <= k1; k++) {
      const z = Z0 + (k + 0.5) * CASILLA - az; for (let i = i0; i <= i1; i++) {
        const x = X0 + (i + 0.5) * CASILLA - ax; let t = (x * dx + z * dz) / l2; t = t < 0 ? 0 : t > 1 ? 1 : t; const ex = x - dx * t, ez = z - dz * t, d2 = ex * ex + ez * ez, r = ra + (rb - ra) * t, R = r + difumina; if (d2 >= R * R) continue;
        const c = k * NX + i, y = ay + (by - ay) * t; if (d2 < r * r) { const h = Math.sqrt(r * r - d2); if (y + h > alto[c]) { alto[c] = y + h; this.de[c] = de; } if (y - h < bajo[c]) bajo[c] = y - h; }
        const d = Math.sqrt(d2), q = Math.min(1, (R - d) / (2 * difumina)), w = q * q * (3 - 2 * q) * 255 * fuerza, j = c * 2; if (w > tex[j]) tex[j] = w; const g = Math.min(255, Math.max(1, y / TOPE * 255)); if (g > tex[j + 1]) tex[j + 1] = g;
      }
    }
  }
  casilla(x, z) { const i = Math.floor((x - X0) / CASILLA), k = Math.floor((z - Z0) / CASILLA); return i < 0 || k < 0 || i >= NX || k >= NZ ? -1 : k * NX + i; }
  /** Por debajo de qué altura se está a cubierto en ese punto, o 9 si llueve. */
  debajo(x, z) { const c = this.casilla(x, z); return c < 0 || !this.alto[c] ? 9 : this.bajo[c]; }
  /** De 0 a 1, cuánto techo hay sobre quien ocupa un corro de radio r y mide h. */
  cubre(x, z, h = 0.03, r = 0.007) { let n = 0; for (let i = 0; i < 5; i++) { const y = this.debajo(x + (i === 1 ? r : i === 2 ? -r : 0), z + (i === 3 ? r : i === 4 ? -r : 0)); if (y < 9 && y > h) n++; } return n / 5; }
}

const CORRO = [0, 1, 1, 0.8, -1, 0.8, NX, 0.8, -NX, 0.8, NX + 1, 0.55, NX - 1, 0.55, -NX + 1, 0.55, -NX - 1, 0.55, 2, 0.3, -2, 0.3, NX * 2, 0.3, -NX * 2, 0.3]; // la mancha de una gota
/** Lo mojado que está el suelo. Se moja donde caen gotas y se seca donde no: la mano deja su silueta. */
export class Piso {
  constructor() { this.w = new Float32Array(NX * NZ); this.tex = new Uint8Array(NX * NZ); this.turno = 0; this.media = 0; }
  gota(c, f = 0.7) { const { w } = this; if (c < NX * 2 + 2 || c >= w.length - NX * 2 - 2) return; for (let k = 0; k < CORRO.length; k += 2) { const i = c + CORRO[k], v = w[i] + f * CORRO[k + 1]; w[i] = v > 1.3 ? 1.3 : v; } }
  /** Un cuarto del suelo por fotograma. seca: cuánto pierde por segundo. */
  seca(dt, seca) { const { w, tex } = this, q = this.turno = (this.turno + 1) % 4, a = Math.floor(NZ / 4) * q * NX, b = Math.floor(NZ / 4) * (q + 1) * NX, k = dt * 4 * seca; let s = 0; for (let i = a; i < b; i++) { const v = w[i] > k ? w[i] - k : 0; w[i] = v; tex[i] = v > 1 ? 255 : v * 255; s += v; } this.media += (s / (b - a) - this.media) * 0.1; return q === 3; }
  vacia() { this.w.fill(0); this.tex.fill(0); }
}
