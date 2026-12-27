// Obrero (Worker de módulo): sintetiza la canción de demostración o recibe la tuya por trozos, y la analiza sin parar la página.
// Entra: { que: 'demo' } · { que: 'empieza', n } · { que: 'trozo', en, L, R } · { que: 'analiza' }
// Sale: { que: 'va', cuanto } · { que: 'hecho', L, R, A, S: { gas, calma } }: la canción, lo oído y su trazado en los dos modos
import { demo, aEnteros } from './demo.js'; import { analiza } from './analisis.js'; import { Surco } from './surco.js';

let L = null, R = null;
const va = (cuanto) => postMessage({ que: 'va', cuanto });
function acaba(desde) {
  const A = analiza(L, R, (x) => va(desde + (0.95 - desde) * x)), S = {}, pasa = [L.buffer, R.buffer]; for (const m of ['gas', 'calma']) { const s = S[m] = { ...new Surco(A, m) }; delete s.a; }
  for (const o of [A, S.gas, S.calma]) for (const k in o) if (ArrayBuffer.isView(o[k])) pasa.push(o[k].buffer);
  postMessage({ que: 'hecho', L, R, A, S }, pasa); L = R = null; // se entregan, no se copian
}
onmessage = ({ data: d }) => {
  try {
    if (d.que === 'demo') { va(0.05); const c = demo(); va(0.8); L = aEnteros(c.L); R = aEnteros(c.R); acaba(0.8); }
    else if (d.que === 'empieza') { L = new Int16Array(d.n); R = new Int16Array(d.n); }
    else if (d.que === 'trozo') { for (let i = 0; i < d.L.length; i++) { L[d.en + i] = Math.max(-1, Math.min(1, d.L[i])) * 32767; R[d.en + i] = Math.max(-1, Math.min(1, d.R[i])) * 32767; } va(0.3 * (d.en + d.L.length) / L.length); }
    else if (d.que === 'analiza') acaba(0.3);
  } catch (e) { postMessage({ que: 'mal', texto: e.message }); }
};
