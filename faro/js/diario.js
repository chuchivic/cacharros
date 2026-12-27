// Lo que hay escrito en el cuaderno de guardia. Doce páginas en el orden en que se leen; cada entrada: [fecha, texto].
// Las entradas se acortan según pasan los días. La última página está en blanco.
import * as THREE from 'three';

export const PAGINAS = [
  [['3 de octubre', 'Relevo hecho a mediodía. El bote se fue antes de que subiera la mar. Traigo harina, café, petróleo para todo el invierno y dos libros que ya he leído. Doy cuerda al mecanismo a las ocho, a las doce y a las cuatro. Desde aquí arriba no se ve tierra ni en los días claros. Lo había olvidado.']],
  [['9 de octubre', 'Viento del noroeste, fuerza 6. Barómetro en 1004 y bajando. He limpiado la óptica pieza a pieza; se va la mañana entera. A las siete, el parte por la radio. Contesté como siempre: aquí, sin novedad. Al anochecer pasó un carguero, muy lejos. Le miré las luces hasta que se fue.']],
  [['17 de octubre', 'Primer temporal del otoño. La espuma llega al cristal y la taza anda sola por la mesa. Dormí a ratos. De oído se aprende a contar: siete olas y viene la grande. No siempre son siete. La luz, sin falta.']],
  [['24 de octubre', 'Amainó de madrugada. Qué raro es el silencio después. Estuve un rato con la ventana abierta, sin hacer nada. Se oía el mecanismo en toda la torre.'], ['29 de octubre', 'Engrasé la manilla. Hice pan. La luz, sin falta.']],
  [['6 de noviembre', 'Hoy tocaba el bote con el correo. No ha salido. Con esta mar no puede. El parte de las siete llegó a trozos. Contesté igual.']],
  [['13 de noviembre', 'Tampoco hoy. Queda café para un mes si lo hago flojo. En la radio, ruido. A veces parece que hay alguien debajo del ruido.']],
  [['21 de noviembre', 'Norte, fuerza 9. No hay parte desde el martes. Doy la novedad a las siete de todas formas.'], ['25 de noviembre', 'Un barco. Hice señas con el quinqué. Siguió su rumbo.']],
  [['2 de diciembre', 'Temporal. El bote, no.'], ['5 de diciembre', 'Calma. Nada en el horizonte.'], ['8 de diciembre', 'La luz, sin falta.']],
  [['11 de diciembre', 'Temporal.'], ['14 de diciembre', 'Cuerda. Café.']],
  [['19 de diciembre', 'Viento.'], ['20', 'Viento.']],
  [['', 'Sigo aquí.']],
  [],
];
export const HOJA_PX = [512, 682], COLUMNAS = 4, FILAS = 3;
const LETRA = 38, RENGLON = 41, X0 = 44, X1 = 482, Y0 = 74;

/** Reparte un texto en renglones. */
function parte(c, texto, x, ancho) { const r = []; let l = ''; for (const p of texto.split(' ')) { const q = l ? l + ' ' + p : p; if (c.measureText(q).width > ancho - (r.length ? 0 : x) && l) { r.push(l); l = p; } else l = q; } r.push(l); return r; }

/** Escribe todas las páginas en un lienzo: blanco el papel, oscura la tinta. Devuelve la textura y cuántos renglones ocupa cada página. */
export async function pintaDiario(url = 'vendor/fuentes/LaBelleAurore.ttf') {
  try { const f = new FontFace('Guardia', `url(${url})`); document.fonts.add(await f.load()); } catch (e) { console.error('No se ha podido cargar la letra del cuaderno', e); }
  const [W, H] = HOJA_PX, lienzo = Object.assign(document.createElement('canvas'), { width: W * COLUMNAS, height: 2048 }), c = lienzo.getContext('2d'); c.fillStyle = '#fff'; c.fillRect(0, 0, lienzo.width, lienzo.height); let s = 5; const z = () => (s = (s * 16807) % 2147483647) / 2147483647, ocupa = [];
  PAGINAS.forEach((entradas, k) => {
    const ox = (k % COLUMNAS) * W, oy = Math.floor(k / COLUMNAS) * H; c.strokeStyle = '#dcdcdc'; c.lineWidth = 1.5; for (let y = Y0 + 9; y < H - 24; y += RENGLON) { c.beginPath(); c.moveTo(ox + 26, oy + y); c.lineTo(ox + W - 26, oy + y); c.stroke(); } // papel rayado
    c.font = `${LETRA}px Guardia, cursive`; c.fillStyle = c.strokeStyle = '#000'; let n = entradas.length === 1 && !entradas[0][0] ? 5 : 0;
    const linea = (t, x, grosor) => { c.save(); c.translate(ox + x + z() * 4, oy + Y0 + n * RENGLON + (z() - 0.5) * 3); c.rotate((z() - 0.6) * 0.012); c.globalAlpha = 0.84 + 0.16 * z(); c.fillText(t, 0, 0); c.lineWidth = grosor; c.strokeText(t, 0, 0); c.restore(); n++; };
    entradas.forEach(([fecha, texto], i) => { if (i) n++; if (fecha) linea(fecha, X0, 1.5); parte(c, texto, 26, X1 - X0).forEach((l, j) => linea(l, X0 + (j ? 0 : 26), 0.7)); }); ocupa.push(n);
  });
  const t = new THREE.CanvasTexture(lienzo); t.flipY = false; t.format = THREE.RedFormat; t.anisotropy = 4; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; return { textura: t, ocupa, caben: Math.floor((H - 24 - Y0) / RENGLON) + 1 };
}
