// ---- Vida artificial: partículas con reglas de atracción/rechazo entre especies ----
class Life {
  constructor() {
    this.n = 0; this.K = 4; this.Wu = 1.6; this.Hu = 1;
    this.Af = new Float32Array(49);
    this.cnt = new Int32Array(1); this.off = new Int32Array(1);
  }
  setWorld(Wu, Hu) {
    if (this.n && this.Wu) {
      const sx = Wu / this.Wu, sy = Hu / this.Hu;
      for (let i = 0; i < this.n; i++) { this.x[i] *= sx; this.y[i] *= sy; }
    }
    this.Wu = Wu; this.Hu = Hu;
  }
  setMatrix(A) { // A: array K×K
    this.K = A.length;
    for (let i = 0; i < this.K; i++) for (let j = 0; j < this.K; j++) this.Af[i * this.K + j] = A[i][j];
  }
  init(N, K) {
    this.n = N;
    const F = () => new Float32Array(N);
    this.x = F(); this.y = F(); this.vx = F(); this.vy = F(); this.ax = F(); this.ay = F();
    this.s = new Uint8Array(N); this.cell = new Int32Array(N); this.ids = new Int32Array(N);
    for (let i = 0; i < N; i++) { this.x[i] = Math.random() * this.Wu; this.y[i] = Math.random() * this.Hu; this.s[i] = i % K; }
  }
  respecies(K) { for (let i = 0; i < this.n; i++) this.s[i] = Math.floor(Math.random() * K); }
  step(dt, P) {
    const n = this.n, x = this.x, y = this.y, vx = this.vx, vy = this.vy, s = this.s, ax = this.ax, ay = this.ay;
    const Wu = this.Wu, Hu = this.Hu, rmax = P.rmax, beta = P.beta, F = P.force * rmax, A = this.Af, K = this.K;
    const gx = Math.max(3, Math.floor(Wu / rmax)), gy = Math.max(3, Math.floor(Hu / rmax)), cw = Wu / gx, ch = Hu / gy, G = gx * gy;
    if (this.cnt.length < G + 1) { this.cnt = new Int32Array(G + 1); this.off = new Int32Array(G + 1); }
    const cnt = this.cnt, off = this.off, cell = this.cell, ids = this.ids;
    cnt.fill(0, 0, G + 1);
    for (let i = 0; i < n; i++) {
      let cx = (x[i] / cw) | 0, cy = (y[i] / ch) | 0;
      if (cx >= gx) cx = gx - 1; else if (cx < 0) cx = 0;
      if (cy >= gy) cy = gy - 1; else if (cy < 0) cy = 0;
      const c = cx + gx * cy; cell[i] = c; cnt[c + 1]++;
    }
    for (let c = 0; c < G; c++) cnt[c + 1] += cnt[c];
    off.set(cnt.subarray(0, G + 1));
    for (let i = 0; i < n; i++) ids[off[cell[i]]++] = i;
    const r2 = rmax * rmax, inv = 1 / rmax, hw = Wu / 2, hh = Hu / 2, ib = 1 / beta, i1b = 1 / (1 - beta);
    for (let i = 0; i < n; i++) {
      const xi = x[i], yi = y[i], row = s[i] * K, c = cell[i], cx = c % gx, cy = (c / gx) | 0;
      let fx = 0, fy = 0;
      for (let oy = -1; oy <= 1; oy++) {
        let yy = cy + oy; if (yy < 0) yy += gy; else if (yy >= gy) yy -= gy;
        for (let ox = -1; ox <= 1; ox++) {
          let xx = cx + ox; if (xx < 0) xx += gx; else if (xx >= gx) xx -= gx;
          const cc = xx + gx * yy, e = cnt[cc + 1];
          for (let q = cnt[cc]; q < e; q++) {
            const j = ids[q]; if (j === i) continue;
            let dx = x[j] - xi, dy = y[j] - yi;
            if (dx > hw) dx -= Wu; else if (dx < -hw) dx += Wu;
            if (dy > hh) dy -= Hu; else if (dy < -hh) dy += Hu;
            const d2 = dx * dx + dy * dy;
            if (d2 >= r2 || d2 === 0) continue;
            const d = Math.sqrt(d2), rel = d * inv;
            let f;
            if (rel < beta) f = (rel * ib - 1) * 2.5;
            else { const t = 2 * rel - 1 - beta; f = A[row + s[j]] * (1 - (t < 0 ? -t : t) * i1b); }
            f /= d; fx += dx * f; fy += dy * f;
          }
        }
      }
      ax[i] = fx * F; ay[i] = fy * F;
    }
    // el puntero: remueve (arrastra hacia su movimiento y atrae) o repele
    const p = P.ptr;
    if (p && p.on) {
      const R = p.r, R2 = R * R;
      for (let i = 0; i < n; i++) {
        let dx = x[i] - p.x, dy = y[i] - p.y;
        if (dx > hw) dx -= Wu; else if (dx < -hw) dx += Wu;
        if (dy > hh) dy -= Hu; else if (dy < -hh) dy += Hu;
        const d2 = dx * dx + dy * dy; if (d2 > R2) continue;
        const d = Math.sqrt(d2) + 1e-4, w = 1 - d / R;
        if (p.mode == 'repel') { ax[i] += dx / d * 14 * w; ay[i] += dy / d * 14 * w; }
        else { ax[i] += (p.vx - vx[i]) * 18 * w - dx / d * 3 * w; ay[i] += (p.vy - vy[i]) * 18 * w - dy / d * 3 * w; }
      }
    }
    const fr = Math.pow(0.5, dt / P.half);
    for (let i = 0; i < n; i++) {
      let a = vx[i] * fr + ax[i] * dt, b = vy[i] * fr + ay[i] * dt;
      vx[i] = a; vy[i] = b;
      let X = x[i] + a * dt, Y = y[i] + b * dt;
      if (X < 0) X += Wu; else if (X >= Wu) X -= Wu;
      if (Y < 0) Y += Hu; else if (Y >= Hu) Y -= Hu;
      if (!(X >= 0 && X < Wu)) X = Math.random() * Wu;
      if (!(Y >= 0 && Y < Hu)) Y = Math.random() * Hu;
      x[i] = X; y[i] = Y;
    }
  }
}

const M = (K, f) => Array.from({ length: K }, (_, i) => Array.from({ length: K }, (_, j) => f(i, j)));
const rndM = K => M(K, () => Math.round((Math.random() * 2 - 1) * 20) / 20);
const PRESETS = {
  celulas: { name: 'Células', la: 'células', K: 4, half: 0.04, rmax: 0.1, info: 'Cada especie se agrupa consigo misma y abraza a la siguiente: salen células con núcleo y membrana que se dividen y chocan.',
    A: K => M(K, (i, j) => i == j ? 0.25 : j == (i + 1) % K ? 0.4 : -0.15) },
  serpientes: { name: 'Serpientes', la: 'serpientes', K: 6, half: 0.05, rmax: 0.09, info: 'Cada color persigue al siguiente de la cadena: se forman gusanos de colores que reptan por la pantalla.',
    A: K => M(K, (i, j) => i == j ? 0.4 : j == (i + 1) % K ? 0.3 : j == (i + K - 1) % K ? -0.05 : -0.12) },
  depredador: { name: 'Depredador y presa', corto: 'Caza', la: 'caza', K: 3, half: 0.04, rmax: 0.11, info: 'Cada especie caza a la siguiente y huye de la anterior: persecuciones sin fin en círculo.',
    A: K => M(K, (i, j) => i == j ? 0.35 : j == (i + 1) % K ? 0.9 : j == (i + K - 1) % K ? -0.9 : 0) },
  galaxias: { name: 'Galaxias', la: 'galaxias', K: 5, half: 0.06, rmax: 0.12, info: 'Las atracciones no son recíprocas: los grupos giran sobre sí mismos como pequeños remolinos.',
    A: K => M(K, (i, j) => i == j ? 0.45 : j == (i + 1) % K ? 0.6 : j == (i + K - 1) % K ? -0.4 : -0.1) },
  simbiosis: { name: 'Simbiosis', la: 'simbiosis', K: 4, half: 0.04, rmax: 0.1, info: 'Las especies se emparejan: cada una necesita a su pareja y evita a las demás.',
    A: K => M(K, (i, j) => i == j ? -0.2 : (i ^ 1) == j ? 0.85 : -0.15) },
  aleatorio: { name: 'Aleatorio', la: 'al azar', K: 5, half: 0.04, rmax: 0.1, info: 'Reglas al azar. «Que muten» las cambia un poco, a ver qué sale.', A: rndM }
};
function mutate(A) {
  const K = A.length;
  return M(K, (i, j) => Math.max(-1, Math.min(1, Math.round((A[i][j] + (Math.random() - 0.5) * 0.5) * 20) / 20)));
}
function resizeMatrix(A, K) { return M(K, (i, j) => (A[i] && A[i][j] !== undefined) ? A[i][j] : Math.round((Math.random() * 2 - 1) * 20) / 20); }
