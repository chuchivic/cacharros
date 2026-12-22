// Une todos los pasos. Corre en un Worker; las pruebas lo llaman directamente.
import { reduce, buscaHoja, endereza, limpia } from './hoja.js';
import { separa, silueta, analiza, huesos, malla, texturas } from './forma.js';
let ultimo = null;
export function miraHoja(img, previa) { const r = reduce(img.d, img.w, img.h, 240), k = img.w / r.w, b = buscaHoja(r, previa?.map(p => p.map(v => (v / k) - .5))); return b && { ...b, q: b.q.map(p => p.map(v => (v + .5) * k)) }; }
export function lee(img, op = {}) {
  const t0 = performance.now(); let hoja = op.quad ? { q: op.quad, nota: 1, dada: true } : miraHoja(img), sinHoja = !hoja || hoja.nota < .6; if (sinHoja) hoja = { q: [[0, 0], [img.w, 0], [img.w, img.h], [0, img.h]], nota: hoja?.nota || 0, llena: true };
  const t1 = performance.now(), r = endereza(img, hoja.q), t2 = performance.now(), l = limpia(r), t3 = performance.now(), im = { d: l.limpio, w: r.w, h: r.h }, D = separa(l).map(silueta).filter(d => d.S.length); D.forEach(d => { analiza(d, im); }); ultimo = { D, l, r, im }; const t4 = performance.now();
  const dib = D.map((d, i) => ({ ...monta(d, d.puntos), ...texturas(d, im, l.L, l.papel), i })), t5 = performance.now();
  return { hoja: { ...hoja, sinHoja }, M: r.M, w: r.w, h: r.h, papel: l.papel, trama: l.trama, oscuro: l.oscuro, dib, ms: { hoja: t1 - t0, endereza: t2 - t1, limpia: t3 - t2, forma: t4 - t3, malla: t5 - t4, total: t5 - t0 } };
}
function monta(d, puntos) { const R = huesos(d, puntos); return { x0: d.x0, y0: d.y0, w: d.w, h: d.h, puntos, ...R, malla: malla(d, R), ruedas: d.ruedas, boca: d.boca, rasgos: d.rasgos, tipo: d.tipo, modo: d.modo, duda: d.duda, color: d.color, grueso: d.grueso, marg: d.marg, fantasma: !!d.fantasma }; }
export function rehaz(i, puntos, modo) { const d = ultimo.D[i]; if (modo) d.modo = modo; const r = monta(d, puntos); r.rasgos = { ...r.rasgos, patas: puntos.filter(p => p.t === 'pie').length }; return r; }
