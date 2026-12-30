// Mide los planos sin navegador: node pruebas/planos.mjs
// En cada jugada se ven la casilla de salida y la de llegada; en las jugadas clave, las 64 casillas, en vertical y en horizontal.
import { PRE, paso, PIEZAS, PARTIDA, xz } from '../js/partida.js';
import { TRAMOS } from '../js/guion.js';
import { PerspectiveCamera, Vector3 } from '../lib/three.min.js';
import { encuadre, deForma } from '../js/camara.js';
let mal = 0; const pero = (t) => { mal++; process.exitCode = 1; console.log('MAL   ' + t); };
const TAM = [[360, 640], [390, 844], [820, 1180], [1280, 720], [1440, 900]], pt = new Vector3();
const camara = (f, W, H) => { const c = new PerspectiveCamera(34, W / H, 0.2, 600); encuadre(c, W, H, deForma(f, W, H)); return c; };
// Abajo queda el texto: un tercio de la pantalla en vertical, una quinta parte en horizontal
const seVe = (c, W, H, x, z) => { pt.set(x, 0.3, z).project(c); const px = (pt.x + 1) / 2 * W, py = (1 - pt.y) / 2 * H; return px > 6 && px < W - 6 && py > 56 && py < H * (W / H < 0.8 ? 0.68 : 0.8) && pt.z < 1; };
// La casilla de salida y la de llegada de cada paso que se mueve
const casillas = (k) => {
  const p = paso(k); if (!p || p.id < 0 || p.que === 'barre' || p.que === 'recoloca') return [];
  if (k >= PRE) { const j = PARTIDA.jugadas[k - PRE]; return [j.de, j.a]; }
  return [PIEZAS[p.id].casa];
};
let vistas = 0;
for (const t of TRAMOS.filter((t) => t.tipo === 'jugada')) for (let k = t.de; k < t.n; k++) for (const [W, H] of TAM) {
  const c = camara(t.foto, W, H);
  for (const s of casillas(k)) { const [x, z] = xz(s); if (seVe(c, W, H, x, z)) vistas++; else if (k >= PRE) pero(`${t.id}: la casilla ${'abcdefgh'[s & 7]}${8 - (s >> 3)} no se ve en ${W}×${H}`); }
}
if (!mal) console.log(`bien  en cada jugada se ven la salida y la llegada (${vistas} comprobaciones)`);
const antes = mal;
for (const t of TRAMOS.filter((t) => t.foto?.todo)) for (const [W, H] of TAM) {
  const c = camara(t.foto, W, H); let n = 0; for (let k = 0; k < 64; k++) { const [x, z] = xz(k); pt.set(x, 0.05, z).project(c); const px = (pt.x + 1) / 2 * W, py = (1 - pt.y) / 2 * H; if (px > 4 && px < W - 4 && py > 50 && py < H - 4) n++; }
  if (n < 64) pero(`${t.id} enseña ${n} casillas en ${W}×${H}`);
}
if (mal === antes) console.log('bien  en las jugadas clave se ven las 64 casillas');
// La cámara no gira de golpe entre dos jugadas seguidas
TRAMOS.forEach((t, i) => { const a = TRAMOS[i - 1]; if (t.tipo === 'jugada' && a?.tipo === 'jugada' && Math.abs(t.foto.az - a.foto.az) > 30) pero(`${t.id} gira ${Math.abs(t.foto.az - a.foto.az)}°`); });
console.log(mal ? `${mal} fallos` : 'Todo bien');
