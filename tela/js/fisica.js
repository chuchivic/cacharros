// La tela: una rejilla de puntos unidos por hilos (XPBD con pasos muy pequeños).
// Rasgar y cortar no borran celdas: marcan aristas de la rejilla como abiertas y
// los puntos que las tocan se parten en dos. Por eso los rotos siguen el hilo.

export const H = 1 / 600; // segundos por paso

// lados de una celda: 0 arriba, 1 abajo, 2 izquierda, 3 derecha
// esquinas de una celda: 0 arriba-izq, 1 arriba-der, 2 abajo-izq, 3 abajo-der
export const CORTE = 1, ROTO = 2, ORILLO = 3;

export class Tela {
  // coloca(u, v) recibe metros de tela y devuelve [x, y, z]
  constructor({ cols, rows, ancho, alto, coloca, extra = 0, abierta = -1 }) {
    const N = cols * rows;
    Object.assign(this, { cols, rows, ancho, alto, N, abierta });
    this.paso = ancho / (cols - 1);
    this.cap = Math.floor(N * 2.3) + extra + 64;
    const c = this.cap;
    this.x = new Float32Array(c * 3); this.ant = new Float32Array(c * 3); this.v = new Float32Array(c * 3);
    this.nor = new Float32Array(c * 3); this.aire = new Float32Array(c * 3);
    this.uv = new Float32Array(c * 2); this.nodo = new Int32Array(c).fill(-1);
    this.w = new Float32Array(c); this.we = new Float32Array(c); // peso inverso: propio y efectivo (0 si está sujeto)
    this.guia = new Uint8Array(c);        // 1: anilla que corre por la barra
    this.pelo = new Float32Array(c * 2);  // hacia dónde está peinado
    this.arruga = new Float32Array(c * 2); this.hueco = new Float32Array(c);
    this.n = N;
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
      const k = j * cols + i, u = i * ancho / (cols - 1), v = j * alto / (rows - 1), p = coloca(u, v);
      this.x.set(p, k * 3); this.uv[k * 2] = u; this.uv[k * 2 + 1] = v; this.w[k] = 1; this.nodo[k] = k;
    }
    this.ant.set(this.x);
    const nq = this.nq = (cols - 1) * (rows - 1);
    this.esq = new Int32Array(nq * 4);
    for (let j = 0; j < rows - 1; j++) for (let i = 0; i < cols - 1; i++) {
      const q = (j * (cols - 1) + i) * 4, a = j * cols + i;
      this.esq[q] = a; this.esq[q + 1] = a + 1; this.esq[q + 2] = a + cols; this.esq[q + 3] = a + cols + 1;
    }
    this.hc = new Uint8Array((cols - 1) * rows);   // aristas horizontales abiertas
    this.vc = new Uint8Array(cols * (rows - 1));   // verticales
    this.movido = new Uint8Array(N);
    this.lados = new Uint8Array(nq * 4);
    const m = 2 * (this.hc.length + this.vc.length) + nq * 2 + 4 * N;
    this.ia = new Int32Array(m); this.ib = new Int32Array(m); this.lar = new Float32Array(m);
    this.arista = new Int32Array(2 * (this.hc.length + this.vc.length));
    this.dano = new Float32Array(this.hc.length + this.vc.length);
    this.extra = [];     // uniones sueltas: [a, b, largo, k]
    this.agarres = new Map();
    this.ancla = new Int32Array(c).fill(-1); this.tope = new Float32Array(c);
    this.pares = new Int32Array(60000); this.np = 0;
    this.cab = new Int32Array(8192); this.sig = new Int32Array(c);
    this.rotos = 0; this.sucio = true; this.version = 0;
    if (abierta > 0) for (let j = 0; j < rows - 1; j++) this.vc[j * cols + abierta] = ORILLO;
    if (abierta > 0) for (let j = 0; j < rows; j++) this.parte(j * cols + abierta);
    this.rehaz();
  }

  suelto(x, y, z, w) { // un punto que no es de tela (la cuerda)
    const k = this.n++; this.x.set([x, y, z], k * 3); this.ant.set([x, y, z], k * 3); this.w[k] = w; return k;
  }

  // ---------- topología ----------
  // reparte las celdas que rodean un nodo entre tantos puntos como trozos queden
  parte(nodo) {
    const { cols, rows, esq, hc, vc } = this, i = nodo % cols, j = (nodo / cols) | 0;
    const L = i > 0, R = i < cols - 1, U = j > 0, D = j < rows - 1, cq = cols - 1;
    const Q = [L && U ? (j - 1) * cq + i - 1 : -1, R && U ? (j - 1) * cq + i : -1, R && D ? j * cq + i : -1, L && D ? j * cq + i - 1 : -1];
    const esquina = [3, 2, 0, 1];
    // radio entre Q[k] y Q[k+1]: arriba, derecha, abajo, izquierda
    const radio = [U ? vc[(j - 1) * cols + i] : 1, R ? hc[j * cq + i] : 1, D ? vc[j * cols + i] : 1, L ? hc[j * cq + i - 1] : 1];
    const g = [-1, -1, -1, -1]; let ng = 0;
    for (let k = 0; k < 4; k++) {
      if (Q[k] < 0 || g[k] >= 0) continue;
      const pila = [k]; g[k] = ng;
      while (pila.length) {
        const a = pila.pop(), s = (a + 1) & 3, p = (a + 3) & 3;
        if (Q[s] >= 0 && g[s] < 0 && !radio[a]) { g[s] = ng; pila.push(s); }
        if (Q[p] >= 0 && g[p] < 0 && !radio[p]) { g[p] = ng; pila.push(p); }
      }
      ng++;
    }
    const usados = new Set(); let hubo = false;
    for (let c = 0; c < ng; c++) {
      let id = -1; const suyas = [];
      for (let k = 0; k < 4; k++) if (g[k] == c) { suyas.push(k); id = esq[Q[k] * 4 + esquina[k]]; }
      if (usados.has(id)) {
        if (this.n >= this.cap) return hubo;
        id = this.copia(id); hubo = true;
        for (const k of suyas) esq[Q[k] * 4 + esquina[k]] = id;
      }
      usados.add(id);
    }
    this.sucio = true;
    return hubo;
  }
  copia(p) {
    const k = this.n++;
    for (const A of [this.x, this.ant, this.v, this.nor, this.aire]) for (let d = 0; d < 3; d++) A[k * 3 + d] = A[p * 3 + d];
    for (const A of [this.uv, this.pelo, this.arruga]) { A[k * 2] = A[p * 2]; A[k * 2 + 1] = A[p * 2 + 1]; }
    this.w[k] = 1; this.nodo[k] = this.nodo[p]; this.guia[k] = 0;
    return k;
  }
  nodosDe(e) { // extremos de una arista de la rejilla (las verticales van detrás de las horizontales)
    const c = this.cols;
    if (e < this.hc.length) { const j = (e / (c - 1)) | 0, a = j * c + e % (c - 1); return [a, a + 1]; }
    const a = e - this.hc.length; return [a, a + c];
  }
  abre(a, b, tipo) { // abre la arista entre dos nodos vecinos
    if (a > b) [a, b] = [b, a];
    const c = this.cols, i = a % c, j = (a / c) | 0;
    if (b == a + 1 && i < c - 1) { if (j == 0 || j == this.rows - 1) return false; const e = j * (c - 1) + i; if (this.hc[e]) return false; this.hc[e] = tipo; }
    else if (b == a + c) { if (i == 0 || i == c - 1) return false; if (this.vc[a]) return false; this.vc[a] = tipo; }
    else return false;
    this.parte(a); this.parte(b); this.rotos++; this.sucio = true;
    return true;
  }

  // ---------- uniones ----------
  rehaz() {
    const { cols, rows, esq, uv, ia, ib, lar } = this, cq = cols - 1;
    let m = 0;
    const une = (a, b, f = 1) => { ia[m] = a; ib[m] = b; lar[m] = f * Math.hypot(uv[a * 2] - uv[b * 2], uv[a * 2 + 1] - uv[b * 2 + 1]); m++; };
    // hilos, de arriba abajo para que el tirón viaje deprisa
    const nh = this.hc.length;
    for (let j = 0; j < rows; j++) {
      for (let i = 0; i < cols - 1; i++) {
        const e = j * cq + i, ab = j > 0 ? (e - cq) * 4 : -1, de = j < rows - 1 ? e * 4 : -1;
        if (de >= 0) { this.arista[m] = e; une(esq[de], esq[de + 1]); }
        if (ab >= 0 && (de < 0 || esq[ab + 2] != esq[de] || esq[ab + 3] != esq[de + 1])) { this.arista[m] = e; une(esq[ab + 2], esq[ab + 3]); }
      }
      if (j < rows - 1) for (let i = 0; i < cols; i++) {
        const e = nh + j * cols + i, iz = i > 0 ? (j * cq + i - 1) * 4 : -1, de = i < cols - 1 ? (j * cq + i) * 4 : -1;
        if (de >= 0) { this.arista[m] = e; une(esq[de], esq[de + 2]); }
        if (iz >= 0 && (de < 0 || esq[iz + 1] != esq[de] || esq[iz + 3] != esq[de + 2])) { this.arista[m] = e; une(esq[iz + 1], esq[iz + 3]); }
      }
    }
    this.m1 = m;
    for (let q = 0; q < this.nq * 4; q += 4) { une(esq[q], esq[q + 3]); une(esq[q + 1], esq[q + 2]); }
    this.m2 = m;
    // flexión: de dos en dos, solo si la tela sigue entera por el medio
    for (let j = 0; j < rows - 1; j++) for (let i = 0; i < cols - 2; i++) {
      const a = (j * cq + i) * 4, b = a + 4;
      if (esq[a + 1] == esq[b]) une(esq[a], esq[b + 1]);
      if (j == rows - 2 && esq[a + 3] == esq[b + 2]) une(esq[a + 2], esq[b + 3]);
    }
    for (let j = 0; j < rows - 2; j++) for (let i = 0; i < cols - 1; i++) {
      const a = (j * cq + i) * 4, b = a + cq * 4;
      if (esq[a + 2] == esq[b]) une(esq[a], esq[b + 2]);
      if (i == cols - 2 && esq[a + 3] == esq[b + 1]) une(esq[a + 1], esq[b + 3]);
    }
    this.m3 = m;
    for (let j = 0; j < rows - 1; j++) for (let i = 0; i < cols - 1; i++) {
      const q = (j * cq + i), L = this.lados;
      L[q * 4] = this.hc[q]; L[q * 4 + 1] = this.hc[q + cq]; L[q * 4 + 2] = this.vc[j * cols + i]; L[q * 4 + 3] = this.vc[j * cols + i + 1];
    }
    this.anclas();
    this.sucio = false; this.version++;
  }

  // Cada punto sabe cuánta tela le separa de lo que lo sujeta y no puede alejarse más.
  // Así una tela pesada no se estira como un chicle.
  anclas() {
    const { n, ancla, tope, uv } = this;
    ancla.fill(-1); tope.fill(1e9);
    const ini = [];
    for (let k = 0; k < n; k++) if (this.nodo[k] >= 0 && (this.w[k] == 0 || this.guia[k])) { ancla[k] = k; tope[k] = 0; ini.push(k); }
    for (const [a, b, , , pinza] of this.extra) if (pinza && this.nodo[b] >= 0) { ancla[b] = a; tope[b] = 0; ini.push(b); }
    // la mano también sujeta: lo que cuelga de ella tampoco se estira
    for (const G of this.agarres.values()) for (const k of G.ids) if (tope[k] > 0) { ancla[k] = k; tope[k] = 0; ini.push(k); }
    if (!ini.length) return;
    // vecinos a partir de hilos y diagonales
    const g = new Int32Array(n + 1), m = this.m2, { ia, ib, lar } = this;
    for (let e = 0; e < m; e++) { g[ia[e] + 1]++; g[ib[e] + 1]++; }
    for (let k = 0; k < n; k++) g[k + 1] += g[k];
    const pos = g.slice(), ve = new Int32Array(2 * m), le = new Float32Array(2 * m);
    for (let e = 0; e < m; e++) { const a = ia[e], b = ib[e]; ve[pos[a]] = b; le[pos[a]++] = lar[e]; ve[pos[b]] = a; le[pos[b]++] = lar[e]; }
    // cola circular (Bellman-Ford con cola: de sobra para una rejilla)
    const enc = new Uint8Array(n), cola = ini; let h = 0;
    while (h < cola.length) {
      const a = cola[h++]; enc[a] = 0;
      for (let e = g[a]; e < g[a + 1]; e++) {
        const b = ve[e], d = tope[a] + le[e];
        if (d < tope[b] - 1e-6) { tope[b] = d; ancla[b] = ancla[a]; if (!enc[b]) { enc[b] = 1; cola.push(b); } }
      }
      if (h > 400000) break;
    }
  }

  // ---------- manos ----------
  agarra(id, centro, radio, k0) { // coge un pellizco alrededor de k0
    const ids = [], off = [], { x, uv } = this, cu = uv[k0 * 2], cv = uv[k0 * 2 + 1];
    for (let k = 0; k < this.n; k++) {
      if (this.nodo[k] < 0 || this.w[k] == 0) continue;
      const du = uv[k * 2] - cu, dv = uv[k * 2 + 1] - cv, d = Math.hypot(du, dv);
      const dx = x[k * 3] - x[k0 * 3], dy = x[k * 3 + 1] - x[k0 * 3 + 1], dz = x[k * 3 + 2] - x[k0 * 3 + 2];
      if (k == k0 || (d <= radio && Math.hypot(dx, dy, dz) < radio * 1.3)) { ids.push(k); off.push(x[k * 3] - centro[0], x[k * 3 + 1] - centro[1], x[k * 3 + 2] - centro[2]); }
    }
    this.agarres.set(id, { ids, off, meta: [...centro], pos: [...centro] });
    if (this.sucio) this.rehaz(); else this.anclas();
  }
  suelta(id) { if (this.agarres.delete(id)) this.anclas(); }

  // ---------- un fotograma ----------
  // f: { n (pasos), g:[x,y,z], mat, plano:{n,d}|null, bola:{c,r,mu}|null, poste, dedos:[{c,r}], barra:{y,z,x0,x1}|null, choque:boolean, vmax }
  avanza(f) {
    if (this.sucio) this.rehaz();
    const { we, w, n } = this;
    we.set(w.subarray(0, n));
    for (const G of this.agarres.values()) for (const k of G.ids) we[k] = 0;
    if (f.choque) this.vecinos(); else this.np = 0;
    for (let s = 0; s < f.n; s++) this.pasito(f, s);
    this.normales();
    this.estado(f);
  }

  pasito(f, s) {
    const { x, ant, v, nor, aire, we, n, ia, ib, lar } = this, M = f.mat, h = H;
    const [gx, gy, gz] = f.g, fr = 1 - 0.25 * h, ka = 0.72 * h / (M.peso + 0.09), kt = 0.02 * h / (M.peso + 0.09);
    for (let k = 0, p = 0; k < n; k++, p += 3) {
      ant[p] = x[p]; ant[p + 1] = x[p + 1]; ant[p + 2] = x[p + 2];
      if (we[k] == 0) continue;
      let vx = v[p] * fr, vy = v[p + 1] * fr, vz = v[p + 2] * fr;
      // aire: empuja de cara y resbala de lado
      const rx = aire[p] - vx, ry = aire[p + 1] - vy, rz = aire[p + 2] - vz, nx = nor[p], ny = nor[p + 1], nz = nor[p + 2];
      const vn = rx * nx + ry * ny + rz * nz; let c = ka * (Math.abs(vn) + 0.35); if (c > 0.5) c = 0.5; c *= vn;
      vx += gx * h + nx * c + rx * kt; vy += gy * h + ny * c + ry * kt; vz += gz * h + nz * c + rz * kt;
      const vv = vx * vx + vy * vy + vz * vz; if (vv > 144) { const q = 12 / Math.sqrt(vv); vx *= q; vy *= q; vz *= q; }
      x[p] += vx * h; x[p + 1] += vy * h; x[p + 2] += vz * h;
    }
    // los dedos llevan su pellizco, con una velocidad máxima
    for (const G of this.agarres.values()) {
      const m = G.meta, c = G.pos; let dx = m[0] - c[0], dy = m[1] - c[1], dz = m[2] - c[2];
      const d = Math.hypot(dx, dy, dz), q = Math.min(0.12, (f.vmax || 5) * h / (d || 1));
      c[0] += dx * q; c[1] += dy * q; c[2] += dz * q;
      for (let i = 0; i < G.ids.length; i++) { const p = G.ids[i] * 3; x[p] = c[0] + G.off[i * 3]; x[p + 1] = c[1] + G.off[i * 3 + 1]; x[p + 2] = c[2] + G.off[i * 3 + 2]; }
    }
    if (f.cuerda) for (const c of f.cuerda) if (we[c.k]) for (let d = 0; d < 3; d++) x[c.k * 3 + d] += (c.p[d] - x[c.k * 3 + d]) * 0.02; // la cuerda está tensa
    for (const [a, b, L, k] of this.extra) this.tira(a, b, L, k);

    // hilos: no se estiran, pero ceden algo al encogerse (ahí nacen las arrugas finas)
    const kS = M.hilo, kC = M.encoge;
    const alreves = s & 1;
    for (let i = 0, m = this.m1; i < m; i++) {
      const e = alreves ? m - 1 - i : i, a = ia[e], b = ib[e], wa = we[a], wb = we[b], W = wa + wb; if (W == 0) continue;
      const p = a * 3, q = b * 3, dx = x[q] - x[p], dy = x[q + 1] - x[p + 1], dz = x[q + 2] - x[p + 2];
      const d = Math.sqrt(dx * dx + dy * dy + dz * dz) + 1e-9, C = d - lar[e], c = (C > 0 ? kS : kC) * C / (d * W);
      const ca = c * wa, cb = c * wb;
      x[p] += dx * ca; x[p + 1] += dy * ca; x[p + 2] += dz * ca; x[q] -= dx * cb; x[q + 1] -= dy * cb; x[q + 2] -= dz * cb;
    }
    // sesgo y flexión
    for (let t = 0; t < 2; t++) {
      const kk = t ? M.dobla : M.sesgo;
      for (let e = t ? this.m2 : this.m1, m = t ? this.m3 : this.m2; e < m; e++) {
        const a = ia[e], b = ib[e], wa = we[a], wb = we[b], W = wa + wb; if (W == 0) continue;
        const p = a * 3, q = b * 3, dx = x[q] - x[p], dy = x[q + 1] - x[p + 1], dz = x[q + 2] - x[p + 2];
        const d = Math.sqrt(dx * dx + dy * dy + dz * dz) + 1e-9, c = kk * (d - lar[e]) / (d * W), ca = c * wa, cb = c * wb;
        x[p] += dx * ca; x[p + 1] += dy * ca; x[p + 2] += dz * ca; x[q] -= dx * cb; x[q + 1] -= dy * cb; x[q + 2] -= dz * cb;
      }
    }
    // tope de estirado respecto a lo que la sujeta
    const { ancla, tope } = this, es = M.cede;
    for (let k = 0; k < n; k++) {
      const a = ancla[k]; if (a < 0 || a == k || we[k] == 0) continue;
      const p = k * 3, q = a * 3, dx = x[p] - x[q], dy = x[p + 1] - x[q + 1], dz = x[p + 2] - x[q + 2], L = tope[k] * es + 0.002;
      const d2 = dx * dx + dy * dy + dz * dz; if (d2 <= L * L) continue;
      const c = 0.6 * (L / Math.sqrt(d2) - 1); x[p] += dx * c; x[p + 1] += dy * c; x[p + 2] += dz * c;
    }
    if (this.np && (s & 1)) this.apartaPares(M);
    this.choques(f, M);
    if (f.barra) this.anillas(f.barra);
    const ih = 1 / h;
    for (let p = 0, m = n * 3; p < m; p++) v[p] = (x[p] - ant[p]) * ih;
  }

  tira(a, b, L, k) {
    const { x, we } = this, W = we[a] + we[b]; if (!W) return;
    const p = a * 3, q = b * 3, dx = x[q] - x[p], dy = x[q + 1] - x[p + 1], dz = x[q + 2] - x[p + 2], d = Math.hypot(dx, dy, dz) + 1e-9;
    const c = k * (d - L) / (d * W), ca = c * we[a], cb = c * we[b];
    x[p] += dx * ca; x[p + 1] += dy * ca; x[p + 2] += dz * ca; x[q] -= dx * cb; x[q + 1] -= dy * cb; x[q + 2] -= dz * cb;
  }

  choques(f, M) {
    const { x, ant, we, n } = this, gr = 0.004;
    const roza = (p, nx, ny, nz, pen, mu) => { // rozamiento de Coulomb sobre lo que se ha movido en este paso
      const dx = x[p] - ant[p], dy = x[p + 1] - ant[p + 1], dz = x[p + 2] - ant[p + 2], dn = dx * nx + dy * ny + dz * nz;
      const tx = dx - dn * nx, ty = dy - dn * ny, tz = dz - dn * nz, t = Math.sqrt(tx * tx + ty * ty + tz * tz); if (t < 1e-12) return;
      const c = Math.min(1, mu * pen / t); x[p] -= tx * c; x[p + 1] -= ty * c; x[p + 2] -= tz * c;
    };
    if (f.plano) {
      const [nx, ny, nz] = f.plano.n, D = f.plano.d + gr, mu = M.roce * (f.plano.mu || 1), pp = f.presion || 0;
      for (let k = 0, p = 0; k < n; k++, p += 3) {
        if (we[k] == 0) continue;
        const d = x[p] * nx + x[p + 1] * ny + x[p + 2] * nz - D; if (d >= 0) continue;
        x[p] -= d * nx; x[p + 1] -= d * ny; x[p + 2] -= d * nz; roza(p, nx, ny, nz, -d + pp, mu);
      }
    }
    if (f.bola) {
      const [cx, cy, cz] = f.bola.c, r = f.bola.r + 0.008, mu = M.roce, rp = f.bola.poste;
      for (let k = 0, p = 0; k < n; k++, p += 3) {
        if (we[k] == 0) continue;
        const dx = x[p] - cx, dy = x[p + 1] - cy, dz = x[p + 2] - cz, d2 = dx * dx + dy * dy + dz * dz;
        if (d2 < r * r) { const d = Math.sqrt(d2) + 1e-9, q = (r - d) / d; x[p] += dx * q; x[p + 1] += dy * q; x[p + 2] += dz * q; roza(p, dx / d, dy / d, dz / d, r - d, mu); }
        else if (rp && x[p + 1] < cy && dx * dx + dz * dz < rp * rp) { const d = Math.sqrt(dx * dx + dz * dz) + 1e-9, q = (rp - d) / d; x[p] += dx * q; x[p + 2] += dz * q; }
      }
    }
    if (f.muro != null) for (let k = 0, p = 2; k < n; k++, p += 3) if (we[k] && x[p] < f.muro) x[p] = f.muro;
    for (const B of f.dedos) { // el dedo que acaricia: una bola que se hunde en la tela
      const [cx, cy, cz] = B.c, r = B.r;
      for (let k = 0, p = 0; k < n; k++, p += 3) {
        if (we[k] == 0) continue;
        const dx = x[p] - cx, dy = x[p + 1] - cy, dz = x[p + 2] - cz, d2 = dx * dx + dy * dy + dz * dz;
        if (d2 < r * r) { const d = Math.sqrt(d2) + 1e-9, q = Math.min(r - d, 0.006) / d; x[p] += dx * q; x[p + 1] += dy * q; x[p + 2] += dz * q; }
      }
    }
  }

  anillas(B) {
    const { x, ant, guia, we } = this, orden = this.ordenAnillas;
    for (const k of orden) {
      if (!guia[k]) continue;
      const p = k * 3; x[p + 1] = B.y; x[p + 2] = B.z;
      let d = x[p] - ant[p]; const fijo = 3.5e-4; // la anilla no corre hasta que se tira de verdad
      d = Math.abs(d) < fijo ? 0 : (d - Math.sign(d) * fijo) * 0.985; if (we[k]) x[p] = ant[p] + d;
    }
    for (let i = 1; i < orden.length; i++) { const a = orden[i - 1] * 3, b = orden[i] * 3, f = B.junta - (x[b] - x[a]); if (f > 0) { x[a] -= f / 2; x[b] += f / 2; } }
    for (const k of orden) { const p = k * 3; if (x[p] < B.x0) x[p] = B.x0; if (x[p] > B.x1) x[p] = B.x1; }
  }

  // ---------- la tela no se atraviesa a sí misma ----------
  vecinos() {
    const { x, n, cab, sig, pares, uv, nodo } = this, r = this.paso * 0.62, R = r * 1.5, iR = 1 / R, R2 = R * R, pas = this.paso * 1.6;
    cab.fill(-1); let np = 0; const lim = pares.length - 2;
    for (let k = 0, p = 0; k < n; k++, p += 3) {
      if (nodo[k] < 0) continue;
      const X = x[p], Y = x[p + 1], Z = x[p + 2], a = Math.floor(X * iR), b = Math.floor(Y * iR), c = Math.floor(Z * iR);
      for (let i = a - 1; i <= a + 1; i++) for (let j = b - 1; j <= b + 1; j++) for (let l = c - 1; l <= c + 1; l++) {
        for (let q = cab[((i * 73856093) ^ (j * 19349663) ^ (l * 83492791)) & 8191]; q >= 0; q = sig[q]) {
          const s = q * 3, dx = x[s] - X, dy = x[s + 1] - Y, dz = x[s + 2] - Z;
          if (dx * dx + dy * dy + dz * dz > R2) continue;
          if (Math.abs(uv[q * 2] - uv[k * 2]) < pas && Math.abs(uv[q * 2 + 1] - uv[k * 2 + 1]) < pas) continue;
          if (np < lim) { pares[np++] = k; pares[np++] = q; }
        }
      }
      const h = ((a * 73856093) ^ (b * 19349663) ^ (c * 83492791)) & 8191; sig[k] = cab[h]; cab[h] = k;
    }
    this.np = np;
  }
  apartaPares(M) {
    const { x, ant, we, pares, np } = this, r = this.paso * 0.62, r2 = r * r, fr = 0.12 * M.roce;
    for (let i = 0; i < np; i += 2) {
      const a = pares[i], b = pares[i + 1], W = we[a] + we[b]; if (!W) continue;
      const p = a * 3, q = b * 3, dx = x[q] - x[p], dy = x[q + 1] - x[p + 1], dz = x[q + 2] - x[p + 2], d2 = dx * dx + dy * dy + dz * dz;
      if (d2 >= r2 || d2 < 1e-12) continue;
      const d = Math.sqrt(d2), c = 0.5 * Math.min(r - d, 0.002) / (d * W), ca = c * we[a], cb = c * we[b];
      x[p] -= dx * ca; x[p + 1] -= dy * ca; x[p + 2] -= dz * ca; x[q] += dx * cb; x[q + 1] += dy * cb; x[q + 2] += dz * cb;
      for (let t = 0; t < 3; t++) { const u = (x[q + t] - ant[q + t]) - (x[p + t] - ant[p + t]); x[p + t] += u * fr * we[a]; x[q + t] -= u * fr * we[b]; }
    }
  }

  // ---------- para el viento y el dibujo ----------
  normales() {
    const { x, nor, esq, nq, n } = this;
    nor.fill(0, 0, n * 3);
    for (let q = 0; q < nq * 4; q += 4) {
      const a = esq[q] * 3, b = esq[q + 1] * 3, c = esq[q + 2] * 3, d = esq[q + 3] * 3;
      const ux = x[c + 0] - x[b], uy = x[c + 1] - x[b + 1], uz = x[c + 2] - x[b + 2], wx = x[d] - x[a], wy = x[d + 1] - x[a + 1], wz = x[d + 2] - x[a + 2];
      const nx = uy * wz - uz * wy, ny = uz * wx - ux * wz, nz = ux * wy - uy * wx;
      nor[a] += nx; nor[a + 1] += ny; nor[a + 2] += nz; nor[b] += nx; nor[b + 1] += ny; nor[b + 2] += nz;
      nor[c] += nx; nor[c + 1] += ny; nor[c + 2] += nz; nor[d] += nx; nor[d + 1] += ny; nor[d + 2] += nz;
    }
    for (let p = 0; p < n * 3; p += 3) { const l = 1 / (Math.sqrt(nor[p] * nor[p] + nor[p + 1] * nor[p + 1] + nor[p + 2] * nor[p + 2]) + 1e-12); nor[p] *= l; nor[p + 1] *= l; nor[p + 2] *= l; }
  }

  // arrugas finas, hondura de los pliegues y daño de los hilos
  estado(f) {
    const { x, nor, ia, ib, lar, arruga, hueco, n, m1, arista, dano, cols, rows, N, nodo } = this, nh = this.hc.length, M = f.mat;
    const olvida = Math.pow(M.memoria, f.n / 10);
    for (let k = 0; k < n * 2; k++) arruga[k] *= olvida;
    const lim = this.agarres.size ? 1 + (M.aguanta - 1) * f.fuerza : 1e9; /* el viento solo no la rompe */ let peor = 0; const cand = [];
    this.tension = 0;
    for (let e = 0; e < m1; e++) {
      const a = ia[e] * 3, b = ib[e] * 3, dx = x[b] - x[a], dy = x[b + 1] - x[a + 1], dz = x[b + 2] - x[a + 2], r = Math.sqrt(dx * dx + dy * dy + dz * dz) / lar[e], g = arista[e];
      if (r < 0.985) {
        const c = Math.min(1, (0.985 - r) * 6), t = g < nh ? 0 : 1, p = ia[e] * 2 + t, q = ib[e] * 2 + t;
        if (c > arruga[p]) arruga[p] += (c - arruga[p]) * 0.2; if (c > arruga[q]) arruga[q] += (c - arruga[q]) * 0.2;
      }
      if (r > peor) peor = r;
      if (r > lim) { dano[g] += (r - lim) * 2.2 + 0.06; if (dano[g] > 1) cand.push([r, g]); } else if (dano[g] > 0) dano[g] = Math.max(0, dano[g] - 0.12);
    }
    this.tension = Math.max(0, Math.min(1, (peor - 1) / (M.aguanta - 1)));
    this.nuevos = [];
    if (cand.length) { cand.sort((a, b) => b[0] - a[0]); for (let i = 0; i < Math.min(f.maxRotos || 5, cand.length); i++) this.rasga(cand[i][1]); }
    // cuánto se hunde cada punto respecto a sus vecinos (sirve de sombra en el fondo del pliegue)
    const s1 = Math.max(1, Math.round(0.035 / this.paso)), s2 = Math.max(2, Math.round(0.09 / this.paso));
    for (let k = 0; k < n; k++) {
      const nd = nodo[k]; if (nd < 0) continue; const i = nd % cols, j = (nd / cols) | 0, p = k * 3; let c = 0;
      for (let t = 0; t < 2; t++) {
        const s = t ? s2 : s1, i0 = i >= s ? nd - s : nd, i1 = i + s < cols ? nd + s : nd, j0 = j >= s ? nd - s * cols : nd, j1 = j + s < rows ? nd + s * cols : nd;
        let ax = 0, ay = 0, az = 0, m = 0;
        for (const o of [i0, i1, j0, j1]) { const q = o * 3, dx = x[q] - x[p], dy = x[q + 1] - x[p + 1], dz = x[q + 2] - x[p + 2]; if (o == nd || dx * dx + dy * dy + dz * dz > 0.05) continue; ax += dx; ay += dy; az += dz; m++; }
        if (m) c += (ax * nor[p] + ay * nor[p + 1] + az * nor[p + 2]) / (m * s * this.paso);
      }
      hueco[k] += (c * 0.5 - hueco[k]) * 0.5;
    }
  }

  // Un hilo ha cedido: la tela se abre en perpendicular a él.
  rasga(g) {
    const { cols, rows } = this, [a, b] = this.nodosDe(g), horiz = g < this.hc.length, s = horiz ? cols : 1;
    this.dano[g] = 0;
    const radios = k => { // los dos hilos cruzados que pasan por el nodo: null si no hay
      const i = k % cols, j = (k / cols) | 0;
      return horiz ? [j > 0 ? this.vc[k - cols] : 9, j < rows - 1 ? this.vc[k] : 9] : [i > 0 ? this.hc[j * (cols - 1) + i - 1] : 9, i < cols - 1 ? this.hc[j * (cols - 1) + i] : 9];
    };
    const nota = k => { const r = radios(k), i = k % cols, j = (k / cols) | 0; if (horiz ? i == 0 || i == cols - 1 : j == 0 || j == rows - 1) return -1; if (r[0] && r[1]) return -1; return (r[0] ? 1 : 0) + (r[1] ? 1 : 0) + Math.random() * 0.5; };
    const na = nota(a), nb = nota(b); if (na < 0 && nb < 0) return;
    const k = na >= nb ? a : b, r = radios(k); let ok = false;
    if (!r[0]) ok = this.abre(k - s, k, ROTO) || ok;
    if (!r[1]) ok = this.abre(k, k + s, ROTO) || ok;
    if (ok) this.nuevos.push(k);
  }

  // Punto de la tela bajo unas coordenadas de pantalla. pan: Float32Array [sx, sy, prof] por punto.
  apunta(pan, sx, sy) {
    const { esq, nq } = this; let mejor = null, z = 1e9;
    for (let q = 0; q < nq; q++) {
      const a = esq[q * 4] * 3, b = esq[q * 4 + 1] * 3, c = esq[q * 4 + 2] * 3, d = esq[q * 4 + 3] * 3;
      const x0 = pan[a], x1 = pan[b], x2 = pan[c], x3 = pan[d];
      if ((x0 < sx && x1 < sx && x2 < sx && x3 < sx) || (x0 > sx && x1 > sx && x2 > sx && x3 > sx)) continue;
      const y0 = pan[a + 1], y1 = pan[b + 1], y2 = pan[c + 1], y3 = pan[d + 1];
      if ((y0 < sy && y1 < sy && y2 < sy && y3 < sy) || (y0 > sy && y1 > sy && y2 > sy && y3 > sy)) continue;
      for (let t = 0; t < 2; t++) {
        const i = t ? d : a, ax = t ? x3 : x0, ay = t ? y3 : y0, D = (x1 - ax) * (y2 - ay) - (x2 - ax) * (y1 - ay); if (Math.abs(D) < 1e-9) continue;
        const u = ((sx - ax) * (y2 - ay) - (x2 - ax) * (sy - ay)) / D, w = ((x1 - ax) * (sy - ay) - (sx - ax) * (y1 - ay)) / D;
        if (u < 0 || w < 0 || u + w > 1) continue;
        const pz = pan[i + 2] * (1 - u - w) + pan[b + 2] * u + pan[c + 2] * w; if (pz >= z) continue;
        z = pz; mejor = { q, ids: [i / 3, b / 3, c / 3], pesos: [1 - u - w, u, w], z: pz };
      }
    }
    if (mejor) {
      const { ids, pesos } = mejor, P = [0, 0, 0], U = [0, 0], Nn = [0, 0, 0];
      for (let i = 0; i < 3; i++) { for (let d = 0; d < 3; d++) { P[d] += this.x[ids[i] * 3 + d] * pesos[i]; Nn[d] += this.nor[ids[i] * 3 + d] * pesos[i]; } U[0] += this.uv[ids[i] * 2] * pesos[i]; U[1] += this.uv[ids[i] * 2 + 1] * pesos[i]; }
      mejor.p = P; mejor.uv = U; mejor.nor = Nn; mejor.k = ids[pesos.indexOf(Math.max(...pesos))];
    }
    return mejor;
  }
}

// Tijeras: siguen el trazo y arrastran los nodos cercanos hasta la línea,
// para que el corte salga liso y no a escalones.
export class Tijera {
  constructor(t) { this.t = t; this.act = -1; }
  pasa(imp) { // imp: resultado de apunta(), o null si va por el aire
    const t = this.t; if (!imp) return 0; // un hueco pequeño no interrumpe el corte
    let k = -1, bd = 1e9;
    for (let i = 0; i < 4; i++) { const e = t.esq[imp.q * 4 + i], du = t.uv[e * 2] - imp.uv[0], dv = t.uv[e * 2 + 1] - imp.uv[1], d = du * du + dv * dv; if (d < bd) { bd = d; k = e; } }
    const nd = t.nodo[k];
    if (nd == this.act) { if (bd < this.bd) { this.bd = bd; this.uv = imp.uv; this.p = imp.p; } return 0; }
    let r = 0;
    if (this.act >= 0) { this.ajusta(this.act, this.uv, this.p); r = this.une(this.act, nd, imp); }
    this.act = nd; this.bd = bd; this.uv = imp.uv; this.p = imp.p;
    return r;
  }
  acaba() { if (this.act >= 0) this.ajusta(this.act, this.uv, this.p); this.act = -1; }
  ajusta(nd, uv, p) { // lleva un nodo hasta la línea de corte
    const t = this.t; if (t.movido[nd]) return; t.movido[nd] = 1;
    const i = nd % t.cols, j = (nd / t.cols) | 0, u0 = i * t.ancho / (t.cols - 1), v0 = j * t.alto / (t.rows - 1), L = t.paso * 0.5;
    const cl = (a, b) => Math.max(-L, Math.min(L, a - b));
    const bu = i == 0 || i == t.cols - 1 || i == t.abierta, bv = j == 0 || j == t.rows - 1, du = bu ? 0 : cl(uv[0], u0), dv = bv ? 0 : cl(uv[1], v0);
    for (let k = 0; k < t.n; k++) if (t.nodo[k] == nd && t.w[k] && !t.guia[k]) {
      t.uv[k * 2] = u0 + du; t.uv[k * 2 + 1] = v0 + dv;
      if (!bu && !bv) for (let d = 0; d < 3; d++) { const m = Math.max(-t.paso, Math.min(t.paso, (p[d] - t.x[k * 3 + d]) * 0.8)); t.x[k * 3 + d] += m; t.ant[k * 3 + d] += m; }
    }
    t.sucio = true;
  }
  une(a, b, imp) {
    const t = this.t, c = t.cols, di = b % c - a % c, dj = ((b / c) | 0) - ((a / c) | 0), U = this.uv, P = this.p, V = imp.uv, Q = imp.p;
    if (Math.abs(di) > 6 || Math.abs(dj) > 6) return 0;
    // camina de a hasta b por las aristas, pegado a la recta; los nodos de paso también se ajustan a ella
    let i = a % c, j = (a / c) | 0, r = 0; const i0 = i, j0 = j, i1 = b % c, j1 = (b / c) | 0, si = Math.sign(di), sj = Math.sign(dj), l2 = (V[0] - U[0]) ** 2 + (V[1] - U[1]) ** 2 + 1e-12; let k = a;
    while (i != i1 || j != j1) {
      const ei = i != i1 ? Math.abs((i + si - i0) * dj - (j - j0) * di) : 1e9, ej = j != j1 ? Math.abs((i - i0) * dj - (j + sj - j0) * di) : 1e9;
      if (ei <= ej) i += si; else j += sj;
      const q = j * c + i; if (t.abre(k, q, CORTE)) r++;
      if (q != b) { const m = Math.max(0, Math.min(1, ((i * t.paso - U[0]) * (V[0] - U[0]) + (j * t.alto / (t.rows - 1) - U[1]) * (V[1] - U[1])) / l2)); this.ajusta(q, [U[0] + (V[0] - U[0]) * m, U[1] + (V[1] - U[1]) * m], P.map((w, d) => w + (Q[d] - w) * m)); }
      k = q;
    }
    return r;
  }
}
