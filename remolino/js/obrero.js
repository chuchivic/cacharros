// La pintura en un hilo aparte: así una pincelada cara no quita fotogramas. Contesta a cada encargo con los trozos que han cambiado.
import { Pasta } from './pasta.js';
const P = new Pasta(); let hecho = false;
onmessage = ({ data }) => {
  const t = performance.now(); if (!hecho) { hecho = true; P.toca(0, 0, 1024, 768); P.empieza(); }
  for (const o of data) { if (o.que === 'arrastra') P.arrastra(o.ax, o.ay, o.bx, o.by, o); else if (o.que === 'chorro') P.chorro(o.x, o.y, o.r, o.color, o.mm); else if (o.que === 'limpia') P.limpia(); else if (o.que === 'seca') P.seca(o.id); else if (o.que === 'dureza') { const baja = o.v < P.dureza - 0.01; P.dureza = o.v; if (baja) P.asienta(); } }
  const L = P.recoge(); postMessage({ L, hojas: [P.hoja(0), P.hoja(1)], ms: performance.now() - t }, L.flatMap((r) => [r.rgb.buffer, r.alto.buffer]));
};
