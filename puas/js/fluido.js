// Envoltorio fino del núcleo físico (fisica/fluido.c → WebAssembly). Vale en Worker y en Node.
export const NC = 64, G = 4, NM = 256, ST = NM + 2 * G;
const CC2 = (NC + 3) * (NC + 3);
const CAMPOS = ['h', 'ux', 'uy', 'b', 'W', 'P', 'il', 'fz', 'lam', 'K', 'cW', 'cP', 'cI', 'cGx', 'cGy', 'pk', 'cH', 'p'];
const PRM = ['g', 'chi', 'sm', 'S', 'delta', 'gam0', 'gam1', 'hm', 'noise', 'gx', 'gy', 'w0'];
export const POR_DEFECTO = { g: 1, chi: 5, sm: 1.75, S: 1.5, delta: .8, gam0: .25, gam1: 1.1, hm: 3, noise: .0005, gx: 0, gy: 0, w0: .6 };

export class Fluido {
  constructor(modulo, n, L, prm) {
    this.w = new WebAssembly.Instance(modulo).exports;
    this.n = n; this.L = L; this.dx = L / n;
    this.w.init(n, L);
    const buf = this.w.memory.buffer;
    const largo = { K: 16, cW: CC2, cP: CC2, cI: CC2, cGx: NC * NC, cGy: NC * NC, cH: NC * NC, pk: 4096 * 4 };
    CAMPOS.forEach((c, i) => { this[c] = new Float32Array(buf, this.w.ptr(i), largo[c] || ST * (NM + 2)); });
    this.ajustar({ ...POR_DEFECTO, ...prm });
  }
  ajustar(prm) { PRM.forEach((k, i) => { if (k in prm) this.K[i] = prm[k]; }); }
  i(x, y) { return (y + 1) * ST + G + x; }
  // recorre las celdas: f(índice, x, y) con x,y en unidades físicas
  celdas(f) { const { n, dx } = this; for (let y = 0; y < n; y++) for (let x = 0, i = this.i(0, y); x < n; x++, i++) f(i, (x + .5) * dx, (y + .5) * dx); }
  copiar(campo, destino) { const { n } = this, a = this[campo]; for (let y = 0; y < n; y++) { const o = this.i(0, y); destino.set(a.subarray(o, o + n), y * n); } return destino; }
}
