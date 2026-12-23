// Motor: búferes, pasadas y lectura asíncrona. Una celda mide h cm; el mundo llega ya en ejes con la gravedad hacia −y.
import { FLUIDO } from './fluido.wgsl.js';
import { NCAP } from './mano.js';
import { COLGAR } from './gotas.js';
export const G = 981;
export const PASO_B = 128 + NCAP * 2 * 64, MAXPASOS = 8;
const CAJA = [21, 15.5, 21];      // cm: la mano justa. Lo que sale sigue cayendo sin rejilla
// Niveles de detalle: tamaño de celda, agua máxima viva (ml) y tandas de presión
export const NIVELES = [{ h: .50, ml: 170, td: 5 }, { h: .43, ml: 180, td: 5 }, { h: .37, ml: 190, td: 6 }, { h: .32, ml: 200, td: 7 }, { h: .28, ml: 210, td: 8 }];
export const PPC = 8;

let modulo = null, tubos = null, deDisp = null;
async function prepara(dev, err) {
  if (deDisp === dev) return; deDisp = dev;
  modulo = dev.createShaderModule({ code: FLUIDO, label: 'fluido' }); const i = await modulo.getCompilationInfo(); i.messages.forEach(m => m.type === 'error' && err(`WGSL fluido:${m.lineNum} ${m.message}`));
  const cp = (k, constants) => { const entryPoint = k.replace(/[01]$/, ''); return dev.createComputePipelineAsync({ layout: 'auto', compute: { module: modulo, entryPoint, ...(constants ? { constants } : {}) } }); };
  const n = ['p2g', 'criba', 'solidos', 'grid_update', 'divergence', 'press_tile', 'press_color0', 'press_color1', 'project', 'g2p'], r = await Promise.all(n.map(k => cp(k, k === 'press_tile' ? { TK: 4 } : k.startsWith('press_color') ? { COL: +k.at(-1) } : null)));
  tubos = Object.fromEntries(n.map((k, i) => [k, r[i]]));
}

export class Fluido {
  static async crea(dev, nivel, op = {}, err = console.error) { await prepara(dev, err); return new Fluido(dev, nivel, op); }
  constructor(dev, nivel, op) {
    const CJ = op.caja || CAJA, N = { ...NIVELES[nivel], ...op }, h = this.h = N.h; this.dev = dev; this.nivel = nivel; this.dt = op.dt || 1 / 120; this.td = N.td; this.cpu = !!op.cpu;
    const g = this.g = [Math.ceil((CJ[0] / h + 1) / 8) * 8 - 1, Math.ceil((CJ[1] / h + 1) / 8) * 8 - 1, Math.ceil((CJ[2] / h + 1) / 4) * 4 - 1], D = this.D = g.map(v => v + 1), N3 = this.N3 = D[0] * D[1] * D[2]; this.nt = N3 / 256;
    this.n = Math.ceil(N.ml / h ** 3 * PPC / 64) * 64; this.mlParte = h ** 3 / PPC; this.semilla = 1; this.res = []; this.pasos = 0;
    const U = GPUBufferUsage, mk = (size, usage = U.STORAGE | U.COPY_DST | U.COPY_SRC) => { const b = dev.createBuffer({ size, usage }); this.res.push(b); return b; };
    const B = this.B = { parts: mk((this.n + COLGAR) * 80), acc: mk(N3 * 24), marker: mk(N3 * 4), grid: mk(N3 * 16), gridOld: mk(N3 * 16), ctype: mk(N3 * 4), pr: mk(N3 * 4), coef: mk(N3 * 8), sol: mk(N3 * 16), cri: mk(this.nt * 16), surf: mk(this.n * 4), tes: mk(16 + this.nt * 8, U.STORAGE | U.INDIRECT | U.COPY_DST | U.COPY_SRC), ind: mk(80, U.STORAGE | U.INDIRECT | U.COPY_DST | U.COPY_SRC), par: mk(80, U.UNIFORM | U.COPY_DST), paso: mk(PASO_B, U.UNIFORM | U.COPY_DST), etapa: mk(PASO_B * MAXPASOS, U.COPY_SRC | U.COPY_DST) };
    this.par = { kd: op.kd ?? 14, flip: op.flip ?? .95, adh: op.adh ?? 1.3, peli: op.peli ?? 38, roce: op.roce ?? 1.2, coh: op.coh ?? .5, une: op.une ?? .3 }; this.escribePar();
    this.lee = Array.from({ length: 3 }, () => ({ b: mk(80, U.COPY_DST | U.MAP_READ), libre: true })); this.est = { vivas: 0, mano: 0, surf: 0, yemas: new Array(10).fill(0) };
    this.st = new ArrayBuffer(PASO_B * MAXPASOS); this.vacia();
    const bg = (k, m) => dev.createBindGroup({ layout: tubos[k].getBindGroupLayout(0), entries: Object.entries(m).map(([b, buffer]) => ({ binding: +b, resource: { buffer } })) });
    this.bg = {
      p2g: bg('p2g', { 0: B.par, 1: B.parts, 2: B.acc, 3: B.marker }), solidos: bg('solidos', { 0: B.par, 3: B.marker, 6: B.ctype, 19: B.sol, 20: B.paso, 21: B.tes, 23: B.cri }), criba: bg('criba', { 0: B.par, 20: B.paso, 23: B.cri }),
      grid_update: bg('grid_update', { 0: B.par, 2: B.acc, 4: B.grid, 5: B.gridOld, 6: B.ctype, 19: B.sol, 20: B.paso }), divergence: bg('divergence', { 0: B.par, 4: B.grid, 5: B.gridOld, 6: B.ctype, 8: B.pr, 11: B.coef, 21: B.tes }),
      ...Object.fromEntries(['press_tile', 'press_color0', 'press_color1'].map(k => [k, bg(k, { 0: B.par, 8: B.pr, 11: B.coef, 22: B.tes })])), project: bg('project', { 0: B.par, 4: B.grid, 6: B.ctype, 8: B.pr }),
      g2p: bg('g2p', { 0: B.par, 1: B.parts, 4: B.grid, 5: B.gridOld, 6: B.ctype, 13: B.ind, 14: B.surf, 19: B.sol, 20: B.paso }),
    };
  }
  escribePar() { const { h, g, D } = this, p = this.par, b = new ArrayBuffer(80), u = new Uint32Array(b), f = new Float32Array(b), gc = G / h; u.set([...g, this.n, ...D, this.N3]); f.set([this.dt, p.kd, p.flip, 4.5 / this.dt, PPC, p.adh * gc, p.peli, p.roce, p.coh * gc, p.une / h, 4 / h, 0], 8); this.dev.queue.writeBuffer(this.B.par, 0, b); }
  vacia() { const F = new Float32Array(this.n * 20); for (let i = 0; i < this.n; i++) F[i * 20 + 3] = -1; this.dev.queue.writeBuffer(this.B.parts, 0, F); this.dev.queue.writeBuffer(this.B.ind, 0, new Uint32Array([4, 0, 0, 0, 0, 0, 0, 0])); }
  // Gotas colgantes: van detrás de las demás partículas, solo para dibujarlas. L: [x, y, z, radio] en cm, mundo
  cuelga(L, o) { const f = new Float32Array(COLGAR * 20), h = this.h; for (let i = 0; i < COLGAR; i++) { const g = L[i]; f.set(g ? [(g[0] - o[0]) / h, (g[1] - o[1]) / h, (g[2] - o[2]) / h, 0, 0, 0, 0, g[3] / h / .74] : [0, 0, 0, -1], i * 20); } this.dev.queue.writeBuffer(this.B.parts, this.n * 80, f); }
  // Prepara el subpaso k. o = esquina de la rejilla (cm, mundo). manos = [{caps, vel, grupo, c, r}] en cm y cm/s.
  paso(k, { g = [0, -G, 0], o, despl = [0, 0, 0], nacen = 0, tipo = 0, src = [0, 0, 0], rad = .6, vsrc = [0, -60, 0], ymin = -60, ymax = 60, ancho = 60, yMano = 0, manos = [] }) {
    const h = this.h, f = new Float32Array(this.st, k * PASO_B, PASO_B / 4), u = new Uint32Array(this.st, k * PASO_B, PASO_B / 4), R = (v, i, n) => (v - o[n]) / h;
    f.set([g[0] / h, g[1] / h, g[2] / h, 0, despl[0] / h, despl[1] / h, despl[2] / h, 0]); u.set([nacen, this.semilla++, tipo, manos.length], 8);
    f.set([R(src[0], 0, 0), R(src[1], 0, 1), R(src[2], 0, 2), rad / h, vsrc[0] / h, vsrc[1] / h, vsrc[2] / h, 0, R(ymin, 0, 1), R(ymax, 0, 1), ancho / h, R(yMano, 0, 1)], 12);
    manos.forEach((M, m) => { let q = 32 + m * NCAP * 16; const C = M.caps, V = M.vel;
      for (let i = 0; i < NCAP; i++, q += 16) { const c = i * 8; for (let e = 0; e < 2; e++) { const s = c + e * 4, d = q + e * 4; f[d] = (C[s] - o[0]) / h; f[d + 1] = (C[s + 1] - o[1]) / h; f[d + 2] = (C[s + 2] - o[2]) / h; f[d + 3] = C[s + 3] / h; f[d + 8] = V[s] / h; f[d + 9] = V[s + 1] / h; f[d + 10] = V[s + 2] / h; f[d + 11] = e ? 0 : M.grupo[i]; } } });
  }
  codifica(enc, n, tw) {
    this.dev.queue.writeBuffer(this.B.etapa, 0, this.st, 0, PASO_B * n); const D = this.D, dg = [Math.ceil(D[0] / 8), Math.ceil(D[1] / 4), Math.ceil(D[2] / 2)], dp = [Math.ceil(this.n / 64)];
    for (let i = 0; i < n; i++) {
      enc.copyBufferToBuffer(this.B.etapa, i * PASO_B, this.B.paso, 0, PASO_B); enc.clearBuffer(this.B.ind, 4, 4); enc.clearBuffer(this.B.ind, 16, 64);
      const w = tw && { querySet: tw, ...(i === 0 ? { beginningOfPassWriteIndex: 0 } : {}), ...(i === n - 1 ? { endOfPassWriteIndex: 1 } : {}) }, p = enc.beginComputePass(w && (i === 0 || i === n - 1) ? { timestampWrites: w } : {});
      const c = (k, d) => { p.setPipeline(tubos[k]); p.setBindGroup(0, this.bg[k]); p.dispatchWorkgroups(...d); };
      c('p2g', dp); c('criba', [Math.ceil(this.nt / 64)]); c('solidos', dg); c('grid_update', dg); c('divergence', dg); const ci = k => { p.setPipeline(tubos[k]); p.setBindGroup(0, this.bg[k]); p.dispatchWorkgroupsIndirect(this.B.tes, 0); }; if (this.cpu) for (let t = 0; t < this.td * 4; t++) { ci('press_color0'); ci('press_color1'); } else for (let t = 0; t < this.td; t++) ci('press_tile'); c('project', dg); c('g2p', dp); p.end(); this.pasos++;
    }
    const L = this.lee.find(l => l.libre); if (L && n) { L.libre = false; enc.copyBufferToBuffer(this.B.ind, 0, L.b, 0, 80); this.pend = L; }
  }
  // tras enviar: recoge los contadores sin parar a la GPU
  recoge() { const L = this.pend; this.pend = null; if (L) L.b.mapAsync(GPUMapMode.READ).then(() => { const u = new Uint32Array(L.b.getMappedRange()); this.est = { surf: u[1], vivas: u[5], mano: u[6], mlMano: u[6] * this.mlParte, mlVivas: u[5] * this.mlParte, yemas: [...u.subarray(8, 18)] }; L.b.unmap(); L.libre = true; }).catch(() => {}); }
  async leeTodo(buf, size) { const s = this.dev.createBuffer({ size, usage: GPUBufferUsage.COPY_DST | GPUBufferUsage.MAP_READ }), e = this.dev.createCommandEncoder(); e.copyBufferToBuffer(buf, 0, s, 0, size); this.dev.queue.submit([e.finish()]); await s.mapAsync(GPUMapMode.READ); const r = s.getMappedRange().slice(0); s.unmap(); s.destroy(); return r; }
  tubos() { return tubos; }
  destruye() { this.res.forEach(b => b.destroy()); }
}
