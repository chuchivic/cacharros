// La lámina: el árbol entero con su hilo rojo, el diagrama y las jugadas, a 2400 × 3200.
import { dibujo } from './tablero.js';
const W = 2400, H = 3200, FUENTE = '"Old Standard TT", Georgia, serif';
export async function lamina(L, { chess, ultima, notacion, numero, total, mate }) {
  const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'); await document.fonts.load(`100px ${FUENTE}`).catch(() => {});
  // El papel y el árbol, de una vez: la raíz queda por encima del centro
  L.aparte(W / 3, H / 3, 3, () => { L.pinta({ x: 0, y: -(H / 2 - 1240) / 1130, radio: 1130, frente: -1 }); x.drawImage(L.gl.canvas, 0, 0, W, H); });
  const im = new Image(); im.src = 'data:image/svg+xml,' + encodeURIComponent(dibujo(chess, { ultima, tam: 660 })); await im.decode(); x.drawImage(im, 170, 2370, 660, 660);
  x.fillStyle = '#110e0d'; x.textBaseline = 'alphabetic'; let t = 118; do x.font = `${t -= 2}px ${FUENTE}`; while (x.measureText(notacion).width > 1330); x.fillText(notacion, 920, 2505);
  x.font = `62px ${FUENTE}`; let y = 2625, l = ''; for (const p of `Es la partida ${numero} de las ${total} posibles con dos jugadas de cada uno${mate ? ', y acaba en mate' : ''}. Aquí están todas.`.split(' ')) { if (x.measureText(l + p).width > 1280) { x.fillText(l, 920, y); y += 80; l = ''; } l += p + ' '; } x.fillText(l, 920, y);
  x.font = `50px ${FUENTE}`; x.fillText('Ciento veinte ceros', 920, 3018);
  return new Promise((r) => c.toBlob(r, 'image/png'));
}
