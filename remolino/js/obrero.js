// La pintura en un hilo aparte: así una pincelada cara no quita fotogramas. Contesta a cada encargo con los trozos que han cambiado.
import { Pasta } from './pasta.js';
const P = new Pasta(); let hecho = false, ult = 0, luego = 0;
/** La hoja se manda como mucho 30 veces por segundo: es cara de vestir y a la vista basta. Lo último siempre llega. */
const hojas = () => { const t = performance.now(); if (t - ult < 32) { luego ||= setTimeout(() => { luego = 0; ult = performance.now(); const h = [P.hoja(0), P.hoja(1)]; if (h[0] || h[1]) postMessage({ solo: true, L: [], hilos: [], hojas: h }); }, 34); return [null, null]; } ult = t; return [P.hoja(0), P.hoja(1)]; };
onmessage = ({ data }) => {
  const t = performance.now(), hilos = []; if (!hecho) { hecho = true; P.toca(0, 0, 1024, 768); P.empieza(); }
  for (const o of data) { if (o.que === 'arrastra') P.arrastra(o.ax, o.ay, o.bx, o.by, o); else if (o.que === 'chorro') P.chorro(o.x, o.y, o.r, o.color, o.mm); else if (o.que === 'saca') { const r = P.saca(o); if (r) hilos.push(r); } else if (o.que === 'tira') P.tira(o); else if (o.que === 'cae') P.cae(o); else if (o.que === 'limpia') P.limpia(); else if (o.que === 'nueva') { P.limpia(); P.antes = null; P.empieza(); } else if (o.que === 'recupera') P.recupera(); else if (o.que === 'seca') P.seca(o.id); else if (o.que === 'dureza') { const baja = o.v < P.dureza - 0.01; P.dureza = o.v; if (baja) P.asienta(); } }
  const L = P.recoge(), ms = performance.now() - t; P.prisa = Math.min(2.4, Math.max(1, P.prisa * (ms > 16 ? 1.25 : ms < 9 ? 0.93 : 1))); postMessage({ L, hilos, hojas: hojas(), ms: performance.now() - t }, L.flatMap((r) => [r.rgb.buffer, r.alto.buffer]));
};
