// Hace una cosa: sus campos (para la tela) y sus mallas (para la vista). Va en un hilo aparte para que no se note.
import { cuerpo, campo, mallas } from './formas.js';
import { COSAS, partesDe } from './cosas.js';
export const prepara = (id, soloVer) => partesDe(id).map(p => { const c = cuerpo(p); return { campo: soloVer ? null : campo(c, COSAS[id].vox), mallas: mallas(c), alto: c.caja[4] }; });
if (typeof WorkerGlobalScope != 'undefined' && self instanceof WorkerGlobalScope) onmessage = e => { const L = prepara(e.data.id, e.data.soloVer); postMessage({ n: e.data.n, L }, L.flatMap(l => [...(l.campo ? [l.campo.d.buffer] : []), ...l.mallas.flatMap(g => [g.v.buffer, g.n.buffer, g.c.buffer, g.ix.buffer])])); };
