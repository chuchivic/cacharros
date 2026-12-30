// Calcula el reventón en otro hilo y manda cada cuadro en cuanto lo tiene.
import { graba, FIN } from './rompe.js';
export function trabaja(o, manda) { let g = 0; graba(o, (b, t, r) => { const G = r.gotas ? r.gotas.slice(g) : []; g += G.length; const m = { id: o.id, b, t, n: r.agua.n, gotas: G, apaga: [...r.apaga], k: [...r.k] }; if (!t) { m.corte = r.corte; m.pincho = r.pincho; m.c = r.c; m.M = r.M; m.wz = r.wz; m.sup = r.x.slice(); } manda(m); }); manda({ id: o.id, fin: true, t: FIN }); }
if (typeof document == 'undefined' && typeof self != 'undefined') self.onmessage = e => trabaja(e.data, m => self.postMessage(m, m.b ? [m.b.buffer] : []));
