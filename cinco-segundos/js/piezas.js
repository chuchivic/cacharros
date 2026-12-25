// Las seis piezas, dibujadas para esta demo en una caja de 100 × 100. Cada una es un contorno y unas líneas interiores;
// los mismos trazos sirven para el SVG de la página y para el lienzo de la imagen que se comparte.
const bola = (x, y, r) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`;
export const DIBUJO = {
  p: { c: 'M50 17a15 15 0 0 1 9 27l8 6v6h-8c1 11 6 17 13 23l2 3v8H26v-8l2-3c7-6 12-12 13-23h-8v-6l8-6a15 15 0 0 1 9-27Z', l: 'M29 80h42' },
  r: { c: 'M24 15h13v8h7v-8h12v8h7v-8h13v22l-9 7v25l10 11v10H23V80l10-11V44l-9-7Z', l: 'M33 44h34M33 69h34M24 80h52' },
  b: { c: bola(50, 13, 6) + 'M50 19c14 9 21 19 21 30 0 8-4 13-10 16l3 8c8 2 14 4 14 9v8H22v-8c0-5 6-7 14-9l3-8c-6-3-10-8-10-16 0-11 7-21 21-30Z', l: 'M50 32v20M40 42h20M39 65h22M36 73h28' },
  n: { c: 'M46 12l8 9c17 4 25 21 25 44 0 9-2 12-2 17v8H29v-8c1-14 17-19 19-34-5 5-11 6-16 8l-7 8c-4 3-9 0-11-4-1-3 0-6 2-9 7-9 10-21 18-28 4-4 9-5 12-11Z', l: 'M60 30c8 8 11 20 10 38M30 80h47' + bola(39, 34, 2.4) },
  q: { c: bola(13, 27, 6) + bola(31, 17, 6) + bola(50, 13, 6) + bola(69, 17, 6) + bola(87, 27, 6) + 'M14 32l15 20 3-29 12 26 6-30 6 30 12-26 3 29 15-20-10 38c-1 4-1 6 3 10v10H21V80c4-4 4-6 3-10Z', l: 'M25 69c16-4 34-4 50 0M23 80h54' },
  k: { c: 'M46 7h8v7h8v8h-8v14c4-3 9-5 15-5 13 0 21 9 21 19 0 9-7 14-14 21l1 9v10H23V80l1-9c-7-7-14-12-14-21 0-10 8-19 21-19 6 0 11 2 15 5V22h-8v-8h8Z', l: 'M50 38v26M25 70c16-5 34-5 50 0M23 80h54' },
};
export const COLOR = { w: { relleno: '#fdfdf4', borde: '#14261f', linea: '#14261f' }, b: { relleno: '#14261f', borde: '#14261f', linea: '#c3d6c6' } };
/** Mete los símbolos en la página una sola vez. */
export function montaPiezas() {
  const s = document.createElement('div'); s.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden'; s.setAttribute('aria-hidden', 'true');
  s.innerHTML = '<svg width="0" height="0">' + Object.entries(DIBUJO).flatMap(([t, d]) => Object.entries(COLOR).map(([c, k]) => `<symbol id="${c + t}" viewBox="0 0 100 100"><path d="${d.c}" fill="${k.relleno}" stroke="${k.borde}" stroke-width="4" stroke-linejoin="round"/><path d="${d.l}" fill="none" stroke="${k.linea}" stroke-width="3.4" stroke-linecap="round"/></symbol>`)).join('') + '</svg>';
  document.body.prepend(s);
}
export const svgPieza = (p, clase = '') => `<svg class="pieza ${clase}" viewBox="0 0 100 100" aria-hidden="true"><use href="#${p}"/></svg>`;
/** Dibuja una pieza en un lienzo, en la caja x, y, lado. */
export function pintaPieza(g, p, x, y, lado) {
  const d = DIBUJO[p[1]], k = COLOR[p[0]]; g.save(); g.translate(x, y); g.scale(lado / 100, lado / 100); g.lineJoin = g.lineCap = 'round';
  const c = new Path2D(d.c); g.fillStyle = k.relleno; g.fill(c); g.strokeStyle = k.borde; g.lineWidth = 4; g.stroke(c); g.strokeStyle = k.linea; g.lineWidth = 3.4; g.stroke(new Path2D(d.l)); g.restore();
}
